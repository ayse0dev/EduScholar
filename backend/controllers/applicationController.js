// backend/controllers/applicationController.js
const applicationModel = require('../models/applicationModel');
const { pool } = require('../config/db');

// ---------------------------------------------------------------------------
// Server-side program validation (never trust program / amount sent by client)
// ---------------------------------------------------------------------------

// Find a scholarship in the catalog by program_code or numeric id.
const resolveScholarship = async (...keys) => {
  for (const key of keys) {
    if (key === undefined || key === null || String(key).trim() === '') continue;
    const k = String(key).trim();
    const result = /^\d+$/.test(k)
      ? await pool.query('SELECT * FROM scholarships WHERE program_code = $1 OR id = $2 LIMIT 1', [k, Number(k)])
      : await pool.query('SELECT * FROM scholarships WHERE program_code = $1 LIMIT 1', [k]);
    if (result.rows[0]) return result.rows[0];
  }
  return null;
};

// Find a bursary in the catalog by numeric id.
const resolveBursary = async (...keys) => {
  for (const key of keys) {
    if (!/^\d+$/.test(String(key ?? '').trim())) continue;
    const result = await pool.query('SELECT * FROM bursaries WHERE id = $1 LIMIT 1', [Number(key)]);
    if (result.rows[0]) return result.rows[0];
  }
  return null;
};

// Which application types block each other at APPLY time. Programs are independent: a student
// may pick any of them, so each type only blocks a second active application of its own type.
// Receiving both a scholarship and a bursary is handled at AWARD time instead (see
// findDoubleDippingWarning), so a student who is unsure about one program is never locked out of another.
const CONFLICTING_TYPES = {
  'Scholarship': ['Scholarship'],
  'Bursary': ['Bursary'],
  'Work-Study': ['Work-Study'],
  'Renewal': ['Renewal'],
};

const AWARDED_STATUSES = ['approved', 'granted', 'paid', 'awarded', 'disbursed', 'released'];

// When an admin awards a Scholarship or Bursary, warn if the same student already holds an awarded
// application of the other aid type. Returns a message or null. Advisory only: the admin decides.
const findDoubleDippingWarning = async (application) => {
  const type = String(application?.type || '');
  const other = type === 'Scholarship' ? 'Bursary' : type === 'Bursary' ? 'Scholarship' : null;
  if (!other || !application.user_id) return null;
  if (!AWARDED_STATUSES.includes(String(application.status || '').toLowerCase())) return null;
  const r = await pool.query(
    `SELECT program_name, status FROM applications
     WHERE user_id = $1 AND LOWER(type) = $2 AND id <> $3 AND LOWER(status) = ANY($4::text[]) LIMIT 1`,
    [application.user_id, other.toLowerCase(), application.id, AWARDED_STATUSES]
  );
  if (!r.rows[0]) return null;
  return `Double-dipping check: this student already holds an awarded ${other} ("${r.rows[0].program_name}", ${r.rows[0].status}). Confirm the combined aid is allowed before releasing funds.`;
};

const isPastDeadline = (deadline) => {
  const enforce = String(process.env.ENFORCE_PROGRAM_DEADLINE ?? 'true').toLowerCase() !== 'false';
  if (!enforce || !deadline) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(deadline) < today;
};

// Find a work-study job by numeric id or job_code.
const resolveWorkStudyJob = async (...keys) => {
  for (const key of keys) {
    if (key === undefined || key === null || String(key).trim() === '') continue;
    const k = String(key).trim();
    const result = /^\d+$/.test(k)
      ? await pool.query('SELECT * FROM work_study_jobs WHERE id = $1 OR job_code = $2 LIMIT 1', [Number(k), k])
      : await pool.query('SELECT * FROM work_study_jobs WHERE job_code = $1 LIMIT 1', [k]);
    if (result.rows[0]) return result.rows[0];
  }
  return null;
};

// Returns a human-readable rejection reason, or null when the student may apply.
// GWA scales in the catalog are mixed: values > 5 are percentages (higher is better),
// values <= 5 are the PH 1.0-5.0 scale (lower is better). When the student's GWA is
// on a different scale than the program (or missing) we skip the check and leave it
// to the human reviewer instead of wrongly rejecting.
const checkScholarshipEligibility = async (scholarship, studentGwa) => {
  if (!['Open', 'Ongoing'].includes(scholarship.status)) {
    return `"${scholarship.title}" is not accepting applications (status: ${scholarship.status}).`;
  }

  const enforceDeadline = String(process.env.ENFORCE_PROGRAM_DEADLINE ?? 'true').toLowerCase() !== 'false';
  if (enforceDeadline && scholarship.deadline) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (new Date(scholarship.deadline) < today) {
      return `The deadline for "${scholarship.title}" has passed (${new Date(scholarship.deadline).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })}).`;
    }
  }

  const gwa = Number(studentGwa);
  const minGwa = Number(scholarship.min_gwa_number);
  if (Number.isFinite(gwa) && gwa > 0 && Number.isFinite(minGwa) && minGwa > 0) {
    if (minGwa > 5 && gwa > 5 && gwa < minGwa) {
      return `Your GWA (${gwa}%) is below the minimum required for "${scholarship.title}" (${scholarship.min_gwa_text || minGwa + '%'}).`;
    }
    if (minGwa <= 5 && gwa <= 5 && gwa > minGwa) {
      return `Your GWA (${gwa}) does not meet the minimum required for "${scholarship.title}" (${scholarship.min_gwa_text || minGwa}).`;
    }
  }

  const usedSlots = await pool.query(
    `SELECT COUNT(*)::int AS cnt FROM applications
     WHERE program_id = $1 AND LOWER(status) NOT IN ('draft', 'rejected', 'cancelled')`,
    [scholarship.program_code]
  );
  if (scholarship.slots != null && usedSlots.rows[0].cnt >= Number(scholarship.slots)) {
    return `All ${scholarship.slots} slots for "${scholarship.title}" are already taken.`;
  }

  return null;
};

// ---------------------------------------------------------------------------
// Award capacity: how LGU programs really work. The budget is appropriated first and the number of
// slots is sized to fit it. Once a program's slots or the pool budget are used up, further qualified
// applicants are waitlisted instead of awarded.
// ---------------------------------------------------------------------------
const AWARD_STATUSES = ['approved', 'granted', 'awarded'];

// Sum of awarded money + remaining pool budget for a purpose ('scholarship' | 'bursary').
// Returns a rejection message, or null when there is room (or no pool is configured).
const checkPoolBudget = async (purpose, awardedType, amount, label) => {
  const pools = await pool.query(
    `SELECT COALESCE(SUM(total_budget), 0)::numeric AS budget, COUNT(*)::int AS n
     FROM treasury_fund_pools WHERE purpose = $1 AND COALESCE(status, 'Active') = 'Active'`,
    [purpose]
  );
  if (!pools.rows[0].n) return null; // no pool configured for this purpose: nothing to enforce
  const budget = Number(pools.rows[0].budget);
  const used = await pool.query(
    `SELECT COALESCE(SUM(amount), 0)::numeric AS total FROM applications
     WHERE LOWER(type) = $1 AND LOWER(status) = ANY($2::text[])`,
    [awardedType.toLowerCase(), AWARDED_STATUSES]
  );
  const awarded = Number(used.rows[0].total);
  if (awarded + amount > budget) {
    const left = Math.max(0, budget - awarded);
    return `The ${label} budget is used up: ₱${awarded.toLocaleString()} of ₱${budget.toLocaleString()} is already awarded and only ₱${left.toLocaleString()} remains (this award needs ₱${amount.toLocaleString()}). Set the application to "Waitlisted" instead, or ask Treasury to raise the fund.`;
  }
  return null;
};

// Returns a rejection message when the award would exceed the program's slots or the budget.
const checkAwardCapacity = async (id, { assignedProgramId, assignedAmount }) => {
  const existing = await applicationModel.findById(id);
  if (!existing) return null; // the model returns the 404
  if (AWARDED_STATUSES.includes(String(existing.status || '').toLowerCase())) return null; // already awarded: re-save

  const type = String(existing.type || '');
  const programId = assignedProgramId || existing.program_id;
  const amount = Number(assignedAmount ?? existing.amount) || 0;

  if (type === 'Scholarship') {
    const scholarship = await resolveScholarship(programId);
    if (scholarship && scholarship.slots != null) {
      const awarded = await pool.query(
        `SELECT COUNT(*)::int AS cnt FROM applications
         WHERE LOWER(type) = 'scholarship' AND program_id = $1 AND LOWER(status) = ANY($2::text[])`,
        [scholarship.program_code, AWARDED_STATUSES]
      );
      if (awarded.rows[0].cnt >= Number(scholarship.slots)) {
        return `All ${scholarship.slots} awards for "${scholarship.title}" have been granted. Set this application to "Waitlisted" instead.`;
      }
    }
    return checkPoolBudget('scholarship', 'Scholarship', amount, 'scholarship');
  }

  if (type === 'Bursary') {
    const bursary = await resolveBursary(String(programId || '').replace(/^bursary-/, ''));
    if (bursary && bursary.funds_available != null) {
      const used = await pool.query(
        `SELECT COALESCE(SUM(amount), 0)::numeric AS total FROM applications
         WHERE LOWER(type) = 'bursary' AND program_id = $1 AND LOWER(status) = ANY($2::text[])`,
        [`bursary-${bursary.id}`, AWARDED_STATUSES]
      );
      const awarded = Number(used.rows[0].total);
      if (awarded + amount > Number(bursary.funds_available)) {
        return `The funds for "${bursary.title}" are used up (₱${awarded.toLocaleString()} of ₱${Number(bursary.funds_available).toLocaleString()} awarded). Set this application to "Waitlisted" instead.`;
      }
    }
    return checkPoolBudget('bursary', 'Bursary', amount, 'bursary');
  }

  return null;
};

// @desc   Get applications (role-aware: student gets own, admin/staff get all)
// @route  GET /api/applications
const getMyApplications = async (req, res) => {
  try {
    const filters = { status: req.query.status, type: req.query.type };
    if (req.user.role !== 'student') {
      const allApps = await applicationModel.findAll(filters);
      return res.json(allApps);
    }
    const applications = await applicationModel.findByUser(req.user.id, filters);
    res.json(applications);
  } catch (error) {
    console.error('[applicationController] getMyApplications error:', error);
    res.status(500).json({ message: 'Server error fetching applications' });
  }
};

// @desc   Get single application details
// @route  GET /api/applications/:id
const getApplicationById = async (req, res) => {
  try {
    const application = await applicationModel.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }
    // Only owner or admin can view
    if (req.user.role === 'student' && application.user_id !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized access to application' });
    }
    res.json(application);
  } catch (error) {
    console.error('[applicationController] getApplicationById error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc   Submit a new scholarship/aid application
// @route  POST /api/applications
const createApplication = async (req, res) => {
  try {
    // Validate portal open status for student submissions
    if (req.user?.role === 'student') {
      const portalSettingsModel = require('../models/portalSettingsModel');
      const portalSettings = await portalSettingsModel.getPortalSettings();
      if (!portalSettings.isOpen) {
        return res.status(403).json({
          success: false,
          message: portalSettings.closedMessage || 'The Scholarship Application Portal is currently closed for new submissions.',
          portalSettings,
        });
      }

      // Enforce one active application per conflict group (Gap #31: Duplicate Detection).
      // A scholar may also hold a work-study job; merit scholarship and need-based bursary exclude each other.
      const requestedType = req.body.type || 'Scholarship';
      const conflictTypes = CONFLICTING_TYPES[requestedType] || [requestedType];
      const activeExisting = await applicationModel.findActiveByUserId(req.user.id, conflictTypes);
      if (activeExisting) {
        const sameType = String(activeExisting.type).toLowerCase() === String(requestedType).toLowerCase();
        return res.status(409).json({
          success: false,
          message: sameType
            ? `Duplicate Application Conflict Detected: You already have an active ${activeExisting.type} application on file. Applicants may only hold one active ${requestedType} submission per academic cycle.`
            : `Application Conflict Detected: You already have an active ${activeExisting.type} application ("${activeExisting.program_name || activeExisting.title}"). A ${requestedType} cannot be held together with a ${activeExisting.type}.`,
          activeApplication: {
            id: activeExisting.reference_id || activeExisting.application_code || activeExisting.id,
            programName: activeExisting.program_name || activeExisting.title,
            status: activeExisting.status,
            submissionDate: activeExisting.submission_date,
          },
        });
      }

      // Gap #34: Scholarship Conflict & Double-Dipping Prevention Check
      if (requestedType === 'Scholarship') {
        const registryCheck = await pool.query(
          `SELECT * FROM student_registry WHERE (user_id = $1 OR LOWER(email) = LOWER($2)) AND LOWER(status) LIKE '%active%'`,
          [req.user.id, req.user.email || '']
        );
        if (registryCheck.rows.length > 0) {
          const existingScholar = registryCheck.rows[0];
          return res.status(409).json({
            success: false,
            message: `Scholarship Conflict Detected: You are already an active scholar under "${existingScholar.program_name}". Simultaneous enrollment in multiple merit scholarship programs is disallowed.`,
            conflict: {
              activeProgram: existingScholar.program_name,
              school: existingScholar.school,
              gwa: existingScholar.gwa
            }
          });
        }
      }
    }

    const {
      type, programId, programName, referenceId, title, amount,
      progress, requirementsCount, completedRequirements, jobId, notes,
      formData, documentsSubmitted, remarks
    } = req.body;

    // Resolve program + amount from the catalog; the client-supplied amount is never trusted.
    const appType = type || 'Scholarship';
    const isStudentRequest = req.user?.role === 'student';
    let finalProgramId = programId || 'tertiary-academic';
    let finalProgramName = programName || title || 'Quezon City Scholarship Program (QCSP)';
    let finalAmount = isStudentRequest ? 0 : (Number(amount) || 0);
    let resolvedJobId = jobId || null;

    if (appType === 'Scholarship') {
      const scholarship = await resolveScholarship(programId, referenceId);
      if (scholarship) {
        if (isStudentRequest) {
          let studentGwa = formData?.gwa;
          if (!studentGwa) {
            const u = await pool.query('SELECT gpa FROM users WHERE id = $1', [req.user.id]);
            studentGwa = u.rows[0]?.gpa;
          }
          const rejection = await checkScholarshipEligibility(scholarship, studentGwa);
          if (rejection) {
            return res.status(422).json({ success: false, message: `Not eligible: ${rejection}`, programId: scholarship.program_code });
          }
        }
        finalProgramId = scholarship.program_code;
        finalProgramName = scholarship.title;
        finalAmount = Number(scholarship.amount) || 0;
      }
    } else if (appType === 'Bursary') {
      const bursary = await resolveBursary(programId, referenceId);
      if (bursary) {
        if (isStudentRequest) {
          if (bursary.status !== 'Ongoing') {
            return res.status(422).json({ success: false, message: `Not eligible: "${bursary.title}" is not accepting applications (status: ${bursary.status}).` });
          }
          if (isPastDeadline(bursary.deadline)) {
            return res.status(422).json({ success: false, message: `Not eligible: The deadline for "${bursary.title}" has passed.` });
          }
        }
        finalProgramId = `bursary-${bursary.id}`;
        finalProgramName = bursary.title;
        finalAmount = Number(bursary.amount) || 0;
      }
    } else if (appType === 'Work-Study') {
      // Work-study pays per approved hour, so the application itself carries no fixed amount.
      const job = await resolveWorkStudyJob(jobId, programId, referenceId);
      if (!job && isStudentRequest) {
        return res.status(400).json({ success: false, message: 'Please choose a valid work-study job to apply for.' });
      }
      if (job) {
        if (isStudentRequest) {
          if (job.status !== 'Open') {
            return res.status(422).json({ success: false, message: `Not eligible: "${job.title}" is ${job.status} and not accepting applicants.` });
          }
          if (Number(job.slots_filled) >= Number(job.slots_available)) {
            return res.status(409).json({ success: false, message: `All ${job.slots_available} work-study slots for "${job.title}" are already filled.` });
          }
          const sameJob = await pool.query(
            `SELECT 1 FROM applications WHERE user_id = $1 AND job_id = $2 AND LOWER(status) NOT IN ('rejected', 'cancelled') LIMIT 1`,
            [req.user.id, job.id]
          );
          if (sameJob.rows.length > 0) {
            return res.status(409).json({ success: false, message: `You have already applied for "${job.title}".` });
          }
        }
        finalProgramId = job.job_code;
        finalProgramName = job.title;
        finalAmount = 0;
        resolvedJobId = job.id;
      }
    }

    const application = await applicationModel.create({
      user_id: req.user.id,
      type: appType,
      program_id: finalProgramId,
      program_name: finalProgramName,
      reference_id: referenceId || null,
      title: title || programName || 'Scholarship Application',
      amount: finalAmount,
      status: 'Under Review',
      submission_date: new Date().toISOString().split('T')[0],
      progress: progress || 50,
      requirements_count: requirementsCount || 4,
      completed_requirements: completedRequirements || 4,
      job_id: resolvedJobId,
      district: req.body.district || formData?.district || null,
      barangay: req.body.barangay || formData?.barangay || null,
      address: req.body.address || formData?.address || null,
      form_data: formData || req.body,
      documents_submitted: documentsSubmitted || [],
      remarks: remarks || 'Application submitted via student portal. Verification in progress.',
    });

    // 1. Synchronize user profile fields with submitted form data
    if (formData && req.user && req.user.id) {
      try {
        const studentName = formData.firstName && formData.lastName
          ? `${formData.firstName} ${formData.middleName ? formData.middleName + ' ' : ''}${formData.lastName}${formData.suffix && formData.suffix !== 'NA' ? ' ' + formData.suffix : ''}`.trim()
          : null;

        await pool.query(
          `UPDATE users 
           SET name = COALESCE($1, name),
               student_id = COALESCE($2, student_id),
               department = COALESCE($3, department),
               major = COALESCE($4, major),
               gpa = COALESCE($5, gpa),
               phone = COALESCE($6, phone),
               address = COALESCE($7, address),
               barangay = COALESCE($8, barangay),
               city = COALESCE($9, city),
               district = COALESCE($10, district)
           WHERE id = $11`,
          [
            studentName,
            formData.studentId || null,
            formData.school || formData.department || null,
            formData.course || formData.major || null,
            formData.gpa ? Number(formData.gpa) : null,
            formData.mobileNumber || formData.phone || null,
            formData.address || null,
            formData.barangay || null,
            formData.city || null,
            formData.district || null,
            req.user.id
          ]
        );
      } catch (userUpdErr) {
        console.warn('[applicationController] User profile update note:', userUpdErr.message);
      }
    }

    // 2. Insert submitted attachments into documents database table
    if (Array.isArray(documentsSubmitted) && documentsSubmitted.length > 0 && req.user && req.user.id) {
      try {
        for (const doc of documentsSubmitted) {
          let mimeType = 'application/pdf';
          const docName = doc.name || 'Attachment.pdf';
          if (docName.endsWith('.jfif') || docName.endsWith('.jpg') || docName.endsWith('.jpeg') || docName.endsWith('.png')) {
            mimeType = 'image/jpeg';
          } else if (docName.endsWith('.json')) {
            mimeType = 'application/json';
          } else if (docName.endsWith('.md') || docName.endsWith('.txt')) {
            mimeType = 'text/plain';
          }

          await pool.query(
            `INSERT INTO documents (user_id, application_id, name, category, upload_date, status, size, file_path, file_data, mime_type)
             VALUES ($1, $2, $3, $4, CURRENT_DATE, 'verified', $5, $6, $7, $8)
             ON CONFLICT DO NOTHING`,
            [
              req.user.id,
              application.id,
              doc.name || 'Submitted_Attachment.pdf',
              doc.id || doc.category || 'application_attachment',
              doc.size || '1.0 MB',
              doc.filePath || `/uploads/${doc.name}`,
              doc.fileData || doc.dataUrl || null,
              mimeType
            ]
          );
        }
      } catch (docErr) {
        console.warn('[applicationController] Documents insert note:', docErr.message);
      }
    }

    // 3. Dispatch real-time notification to applicant and staff/admin users
    try {
      // 3a. Applicant notification
      if (req.user && req.user.id) {
        await pool.query(
          `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
           VALUES ($1, $2, $3, 'success', false, 'application_status', '/applications')`,
          [
            req.user.id,
            `Application Submitted: ${application.title || application.program_name}`,
            `Your application for ${application.program_name} (Ref: ${application.application_code || application.reference_id || 'QCSP'}) has been successfully submitted and queued for verification.`
          ]
        );
      }

      // 3b. System Admin & Admin notifications (Scoped ONLY to administrators)
      const staffUsers = await pool.query("SELECT id, role FROM users WHERE role IN ('system_admin', 'admin')");

      for (const staff of staffUsers.rows) {
        const applicantDisplayName = formData?.firstName
          ? `${formData.firstName} ${formData.lastName || ''}`.trim()
          : req.user.name || 'Student';
        const notifTitle = `New Application Submitted: ${application.title || application.program_name}`;
        const notifMsg = `Applicant ${applicantDisplayName} (${req.user.email || 'student@qc.gov.ph'}) submitted an application for ${application.program_name} (Ref: ${application.application_code || application.reference_id || 'QCSP'}).`;
        const notifLink = '/admin/review-queue';

        await pool.query(
          `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
           VALUES ($1, $2, $3, 'info', false, 'application_status', $4)`,
          [staff.id, notifTitle, notifMsg, notifLink]
        );
      }

      // 3c. WebSocket broadcast
      try {
        const { broadcast } = require('../realtime/socketServer');
        broadcast({
          type: 'DB_EVENT',
          channel: 'eduscholar_events',
          table: 'applications',
          action: 'INSERT',
          record: application,
          timestamp: new Date().toISOString(),
        });
      } catch (wsErr) {
        // ws optional
      }
    } catch (notifErr) {
      console.warn('[applicationController] Notification error:', notifErr.message);
    }

    // 4. Replicate transaction immediately to Railway/Localhost via AutoSync
    try {
      const { triggerSyncNow } = require('../services/autoSyncService');
      triggerSyncNow();
    } catch (syncErr) {
      // non-fatal
    }

    res.status(201).json(application);
  } catch (error) {
    console.error('[applicationController] createApplication error:', error);
    res.status(500).json({ message: 'Failed to submit application: ' + error.message });
  }
};

// @desc   Update application review status (staff/admin)
// @route  PATCH /api/applications/:id/status
const updateStatus = async (req, res) => {
  try {
    const { status, notes, remarks, assignedProgramId, assignedProgramName, assignedAmount } = req.body;

    // Block awards beyond the program's slots or the budget (waitlist instead)
    if (AWARD_STATUSES.includes(String(status || '').toLowerCase())) {
      const capacityMessage = await checkAwardCapacity(req.params.id, { assignedProgramId, assignedAmount });
      if (capacityMessage) {
        return res.status(409).json({ success: false, budgetExhausted: true, message: capacityMessage });
      }
    }

    const application = await applicationModel.updateStatus(req.params.id, status, notes, remarks, {
      assignedProgramId,
      assignedProgramName,
      assignedAmount,
    });
    if (!application) return res.status(404).json({ message: 'Application not found' });

    // Broadcast status change immediately to all connected clients
    try {
      const { broadcast } = require('../realtime/socketServer');
      broadcast({
        type: 'DB_EVENT',
        channel: 'eduscholar_events',
        table: 'applications',
        action: 'UPDATE',
        record: application,
        timestamp: new Date().toISOString(),
      });
    } catch (wsErr) {
      // non-fatal
    }

    try {
      const { triggerSyncNow } = require('../services/autoSyncService');
      triggerSyncNow();
    } catch (syncErr) {
      // non-fatal
    }

    if (String(status || '').toLowerCase() === 'waitlisted' && application.user_id) {
      try {
        await pool.query(
          `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
           VALUES ($1, $2, $3, 'info', false, 'application_status', '/applications')`,
          [
            application.user_id,
            'You are on the waitlist',
            `Your application for "${application.program_name || application.title}" is qualified but all slots or funds are currently allocated. You will be notified if a slot opens.`,
          ]
        );
      } catch (notifErr) {
        console.warn('[applicationController] waitlist notification note:', notifErr.message);
      }
    }

    if (AWARD_STATUSES.includes(String(status || '').toLowerCase()) && application.id && req.user?.id != null) {
      try {
        await pool.query('UPDATE applications SET awarded_by_user_id = $1 WHERE id = $2', [req.user.id, application.id]);
      } catch (awardErr) {
        console.warn('[applicationController] awarded_by note:', awardErr.message);
      }
    }

    let doubleDippingWarning = null;
    try {
      doubleDippingWarning = await findDoubleDippingWarning(application);
    } catch (warnErr) {
      console.warn('[applicationController] double-dipping check note:', warnErr.message);
    }

    res.json(doubleDippingWarning ? { ...application, doubleDippingWarning } : application);
  } catch (error) {
    console.error('[applicationController] updateStatus error:', error);
    res.status(500).json({ message: 'Server error updating application status' });
  }
};

// @desc   Forward/Send Official Award Certificate to Student Email
// @route  POST /api/applications/:id/send-certificate
const sendAwardCertificate = async (req, res) => {
  try {
    const emailService = require('../services/emailService');
    const { pool } = require('../config/db');

    const appRes = await pool.query(
      `SELECT a.*, u.name as user_name, u.email as user_email, u.student_id as user_student_id, u.department as user_dept, u.major as user_major
       FROM applications a
       JOIN users u ON a.user_id = u.id
       WHERE a.id = $1`,
      [req.params.id]
    );

    if (!appRes.rows || appRes.rows.length === 0) {
      return res.status(404).json({ message: 'Application or applicant not found' });
    }

    const app = appRes.rows[0];
    const formData = typeof app.form_data === 'string' ? JSON.parse(app.form_data) : (app.form_data || {});
    const studentName = app.user_name || `${formData.firstName || ''} ${formData.lastName || ''}`.trim() || 'Student';
    const studentEmail = app.user_email || formData.email;
    const studentId = app.user_student_id || formData.studentId || `2026-${String(app.user_id).padStart(5, '0')}`;
    const school = formData.school || app.user_dept || 'Quezon City University (QCU)';
    const course = formData.course || app.user_major || 'B.S. Information Technology';
    const programName = app.title || app.program_name || 'Quezon City Scholarship Program';
    const grantAmount = Number(app.amount) || 20000;
    const certNumber = `QCSP-AWARD-2026-${String(app.id).padStart(5, '0')}`;
    const issueDate = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

    const result = await emailService.sendScholarshipAwardCertificateEmail({
      to: studentEmail,
      name: studentName,
      studentId,
      programTitle: programName,
      awardAmount: grantAmount,
      certificateNumber: certNumber,
      school,
      course,
      issueDate,
    });

    res.json({
      success: true,
      message: `Official Award Certificate successfully sent to ${studentEmail}`,
      certificateNumber: certNumber,
      recipientEmail: studentEmail,
      method: result.method,
    });
  } catch (error) {
    console.error('[applicationController] sendAwardCertificate error:', error);
    res.status(500).json({ message: 'Failed to dispatch certificate email: ' + error.message });
  }
};

// @desc   Resubmit a specific requested missing/amended document (Phase 4 amendment flow)
// @route  POST /api/applications/:id/resubmit-document
const resubmitDocument = async (req, res) => {
  try {
    const { pool } = require('../config/db');
    const { documentId, name, size, fileData, category } = req.body;
    const appId = req.params.id;

    // Verify application belongs to user (or user is staff)
    const appRes = await pool.query('SELECT * FROM applications WHERE id = $1', [appId]);
    if (appRes.rows.length === 0) {
      return res.status(404).json({ message: 'Application not found' });
    }

    const application = appRes.rows[0];
    if (req.user.role === 'student' && application.user_id !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized' });
    }

    // Determine MIME type
    let mimeType = 'application/pdf';
    const docName = name || 'Resubmitted_Document.pdf';
    if (docName.endsWith('.jfif') || docName.endsWith('.jpg') || docName.endsWith('.jpeg') || docName.endsWith('.png')) {
      mimeType = 'image/jpeg';
    } else if (docName.endsWith('.json')) {
      mimeType = 'application/json';
    }

    // Insert or update document record
    await pool.query(
      `INSERT INTO documents (user_id, application_id, name, category, upload_date, status, size, file_path, file_data, mime_type)
       VALUES ($1, $2, $3, $4, CURRENT_DATE, 'verified', $5, $6, $7, $8)`,
      [
        req.user.id,
        appId,
        docName,
        category || documentId || 'amended_document',
        size || '1.2 MB',
        `/uploads/${docName}`,
        fileData || null,
        mimeType
      ]
    );

    // Update application status back to 'Under Review' and update notes
    const updatedNotes = `Document [${docName}] resubmitted on ${new Date().toLocaleDateString('en-US')}. Re-queued for QCYDO Committee evaluation.`;
    await pool.query(
      `UPDATE applications
       SET status = 'Under Review',
           notes = $2,
           updated_at = NOW()
       WHERE id = $1`,
      [appId, updatedNotes]
    );

    // Notify admins
    try {
      const adminUsers = await pool.query("SELECT id FROM users WHERE role IN ('admin', 'system_admin', 'school_coordinator')");
      for (const admin of adminUsers.rows) {
        await pool.query(
          `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
           VALUES ($1, $2, $3, 'info', false, 'application_status', '/admin/review-queue')`,
          [
            admin.id,
            `📄 Amended Document Uploaded: ${application.title || application.program_name}`,
            `Applicant ${req.user.name || 'Student'} resubmitted ${docName} for Application #${application.id}.`
          ]
        );
      }
    } catch (notifErr) {
      console.warn('[applicationController] Resubmission admin notification note:', notifErr.message);
    }

    res.json({
      success: true,
      message: `Document "${docName}" successfully resubmitted! Your application status has been returned to "Under Review".`,
      applicationId: appId,
    });
  } catch (error) {
    console.error('[applicationController] resubmitDocument error:', error);
    res.status(500).json({ message: 'Server error resubmitting document' });
  }
};

// @desc   Dispatch official school verification notice and token link to partner school registrar (Stage 3)
// @route  POST /api/applications/:id/send-school-verification
const sendSchoolVerificationNotice = async (req, res) => {
  try {
    const applicationId = req.params.id;
    const { pool } = require('../config/db');
    const appRes = await pool.query(
      `SELECT a.*, u.name as user_name, u.email as user_email, u.student_id as user_student_id, u.department as user_dept, u.major as user_major
       FROM applications a
       LEFT JOIN users u ON a.user_id = u.id
       WHERE a.id = $1`,
      [applicationId]
    );

    if (!appRes.rows || appRes.rows.length === 0) {
      return res.status(404).json({ message: 'Application not found' });
    }

    const application = appRes.rows[0];
    const formData = typeof application.form_data === 'string'
      ? JSON.parse(application.form_data)
      : (application.form_data || {});

    const studentName = application.user_name || application.applicant_name ||
      (formData.firstName ? `${formData.firstName} ${formData.lastName || ''}`.trim() : 'Applicant');
    const studentId = application.user_student_id || application.student_id || formData.studentId || `2024-QC-${application.id}`;
    const course = application.user_major || formData.course || formData.major || formData.program || 'Undergraduate Degree';
    const referenceNumber = application.application_code || application.reference_id || `APP-QC-2026-${application.id}`;

    // Determine partner school email & name
    const rawSchool = (formData.school || application.school || application.user_dept || formData.department || '').toLowerCase();
    let schoolEmail = 'bcp.edu67@gmail.com';
    let schoolName = 'Bestlink College of the Philippines (BCP)';
    if (rawSchool.includes('qcu') || rawSchool.includes('quezon city university')) {
      schoolEmail = 'qcu.edu67@gmail.com';
      schoolName = 'Quezon City University (QCU)';
    } else if (rawSchool.includes('st') || rawSchool.includes('claire') || rawSchool.includes('calocan')) {
      schoolEmail = 'stclaire.edu67@gmail.com';
      schoolName = 'St. Claire College of Caloocan';
    }

    const crypto = require('crypto');
    const token = crypto.randomBytes(16).toString('hex');
    const verifyUrl = `https://eduscholar.up.railway.app/verify-school/${token}`;

    const { sendSchoolVerificationRequest } = require('../services/brevoService');
    const dispatchResult = await sendSchoolVerificationRequest({
      schoolEmail,
      schoolName,
      studentName,
      studentId,
      course,
      referenceNumber,
      token,
      deadlineHours: 72,
    });

    try {
      await pool.query(
        `UPDATE applications 
         SET status = CASE WHEN status = 'submitted' THEN 'Awaiting School Response' ELSE status END,
             remarks = COALESCE(remarks, '') || ' • Notice sent to ' || $1 || ' (' || NOW()::date || ')'
         WHERE id = $2`,
        [schoolEmail, applicationId]
      );
    } catch (e) {
      // ignore
    }

    res.json({
      success: true,
      message: `Official verification request successfully dispatched to ${schoolName} Registrar (${schoolEmail})`,
      schoolEmail,
      schoolName,
      token,
      verifyUrl,
      messageId: dispatchResult.messageId || 'sent',
    });
  } catch (error) {
    console.error('[applicationController] sendSchoolVerificationNotice error:', error);
    res.status(500).json({ message: 'Failed to dispatch school verification notice: ' + error.message });
  }
};

module.exports = {
  getMyApplications,
  getApplicationById,
  createApplication,
  updateStatus,
  sendAwardCertificate,
  resubmitDocument,
  sendSchoolVerificationNotice,
};


