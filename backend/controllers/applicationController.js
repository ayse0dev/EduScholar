const applicationModel = require('../models/applicationModel');
const documentVerifyService = require('../services/documentVerifyService');
const { pool } = require('../config/db');
const { pushNotificationRows } = require('../services/pushNotificationService');

const applicantFactsFrom = (formData, user) => {
  const f = formData || {};
  const name = f.firstName && f.lastName
    ? [f.firstName, f.middleName, f.lastName, f.suffix && f.suffix !== 'NA' ? f.suffix : ''].filter(Boolean).join(' ')
    : (user && user.name) || '';
  const gwa = f.gwa ?? f.gpa;
  return {
    name,
    school: f.school || f.department || '',
    gwa: gwa === '' || gwa === undefined || gwa === null ? null : Number(gwa),
    barangay: f.barangay || '',
  };
};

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

const resolveBursary = async (...keys) => {
  for (const key of keys) {
    if (!/^\d+$/.test(String(key ?? '').trim())) continue;
    const result = await pool.query('SELECT * FROM bursaries WHERE id = $1 LIMIT 1', [Number(key)]);
    if (result.rows[0]) return result.rows[0];
  }
  return null;
};

const CONFLICTING_TYPES = {
  'Scholarship': ['Scholarship'],
  'Bursary': ['Bursary'],
  'Work-Study': ['Work-Study'],
  'Renewal': ['Renewal'],
};

const AWARDED_STATUSES = ['approved', 'granted', 'paid', 'awarded', 'disbursed', 'released'];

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

const AWARD_STATUSES = ['approved', 'granted', 'awarded'];

const checkPoolBudget = async (purpose, awardedType, amount, label) => {
  const pools = await pool.query(
    `SELECT COALESCE(SUM(total_budget), 0)::numeric AS budget, COUNT(*)::int AS n
     FROM treasury_fund_pools WHERE purpose = $1 AND COALESCE(status, 'Active') = 'Active'`,
    [purpose]
  );
  if (!pools.rows[0].n) return null;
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

const checkAwardCapacity = async (id, { assignedProgramId, assignedAmount }) => {
  const existing = await applicationModel.findById(id);
  if (!existing) return null;
  if (AWARDED_STATUSES.includes(String(existing.status || '').toLowerCase())) return null;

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

  if (type === 'Work-Study' && existing.job_id) {
    const job = await pool.query('SELECT title, slots_available FROM work_study_jobs WHERE id = $1', [existing.job_id]);
    const slots = Number(job.rows[0]?.slots_available);
    if (job.rows[0] && Number.isFinite(slots)) {
      const hired = await pool.query(
        `SELECT COUNT(*)::int AS cnt FROM applications
         WHERE LOWER(type) = 'work-study' AND job_id = $1 AND LOWER(status) = ANY($2::text[])`,
        [existing.job_id, AWARDED_STATUSES]
      );
      if (hired.rows[0].cnt >= slots) {
        return `All ${slots} slots for "${job.rows[0].title}" are filled. Waitlist this applicant instead, or add a slot to the job first.`;
      }
    }
  }

  return null;
};

// Supervisors handle work-study only: they see applications to the jobs they supervise.
const supervisedJobIds = async (userId) =>
  new Set((await pool.query('SELECT id FROM work_study_jobs WHERE supervisor_user_id = $1', [userId])).rows.map((r) => String(r.id)));
const isSupervisedWorkStudy = (app, jobIds) =>
  String(app?.type || '').toLowerCase() === 'work-study' && app.job_id != null && jobIds.has(String(app.job_id));

const getMyApplications = async (req, res) => {
  try {
    const filters = { status: req.query.status, type: req.query.type };
    if (req.user.role === 'supervisor') {
      const jobIds = await supervisedJobIds(req.user.id);
      const allApps = await applicationModel.findAll(filters);
      return res.json(allApps.filter((app) => isSupervisedWorkStudy(app, jobIds)));
    }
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

const getApplicationById = async (req, res) => {
  try {
    const application = await applicationModel.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }
    if (req.user.role === 'student' && application.user_id !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized access to application' });
    }
    if (req.user.role === 'supervisor' && !isSupervisedWorkStudy(application, await supervisedJobIds(req.user.id))) {
      return res.status(403).json({ message: 'Supervisors can only open applications to the work-study jobs they supervise.' });
    }
    res.json(application);
  } catch (error) {
    console.error('[applicationController] getApplicationById error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const createApplication = async (req, res) => {
  try {
    if (req.user?.role === 'supervisor') {
      return res.status(403).json({ message: 'Supervisors handle work-study only and cannot file applications.' });
    }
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
      requirements_count: Number.isFinite(Number(requirementsCount)) && requirementsCount !== null && requirementsCount !== undefined
        ? Number(requirementsCount)
        : (appType === 'Scholarship' ? 4 : 0),
      completed_requirements: Array.isArray(documentsSubmitted) ? documentsSubmitted.length : 0,
      job_id: resolvedJobId,
      district: req.body.district || formData?.district || null,
      barangay: req.body.barangay || formData?.barangay || null,
      address: req.body.address || formData?.address || null,
      form_data: formData || req.body,
      documents_submitted: Array.isArray(documentsSubmitted)
        ? documentsSubmitted.map(({ aiCheck, ...doc }) => doc)
        : [],
      remarks: remarks || 'Application submitted via student portal. Verification in progress.',
    });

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
             VALUES ($1, $2, $3, $4, CURRENT_DATE, 'pending', $5, $6, $7, $8)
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

    if (Array.isArray(documentsSubmitted) && req.user && req.user.id) {
      try {
        const applicant = applicantFactsFrom(formData, req.user);
        const checks = {};
        for (const doc of documentsSubmitted) {
          if (!doc || !doc.aiCheck || !doc.id) continue;
          const fileData = doc.fileData || doc.dataUrl;
          const result = documentVerifyService.readSignedCheck(doc.aiCheck, {
            userId: req.user.id,
            docId: doc.id,
            fileData,
            applicant,
          });
          const cleaned = result && cleanDocumentCheck(doc.id, result);
          if (cleaned) {
            checks[clip(doc.id, 80)] = {
              ...cleaned,
              checkedAt: clip(result.checkedAt, 40) || cleaned.checkedAt,
              checkedBy: 'ai-at-upload',
              studentOverride: doc.aiOverride === true && ['wrong_document', 'unreadable'].includes(cleaned.outcome),
            };
          }
        }
        if (Object.keys(checks).length) await applicationModel.saveDocumentChecks(application.id, checks);
      } catch (checkErr) {
        console.warn('[applicationController] Document check save note:', checkErr.message);
      }
    }

    try {
      if (req.user && req.user.id) {
        const notice = await pool.query(
          `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
           VALUES ($1, $2, $3, 'success', false, 'application_status', '/applications')
           RETURNING id, user_id, title, message, category, link`,
          [
            req.user.id,
            `Application Submitted: ${application.title || application.program_name}`,
            `Your application for ${application.program_name} (Ref: ${application.application_code || application.reference_id || 'QCSP'}) has been successfully submitted and queued for verification.`
          ]
        );
        await pushNotificationRows(notice.rows);
      }

      const staffUsers = await pool.query("SELECT id, role FROM users WHERE role IN ('system_admin', 'admin')");
      const typeKey = String(application.type || appType).toLowerCase();
      const staffLink = typeKey === 'work-study' ? '/admin/work-study' : typeKey === 'bursary' ? '/admin/bursaries' : '/admin/review-queue';

      for (const staff of staffUsers.rows) {
        const applicantDisplayName = formData?.firstName
          ? `${formData.firstName} ${formData.lastName || ''}`.trim()
          : req.user.name || 'Student';
        const notifTitle = `New Application Submitted: ${application.title || application.program_name}`;
        const notifMsg = `Applicant ${applicantDisplayName} (${req.user.email || 'student@qc.gov.ph'}) submitted an application for ${application.program_name} (Ref: ${application.application_code || application.reference_id || 'QCSP'}).`;
        const notifLink = staffLink;

        await pool.query(
          `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
           VALUES ($1, $2, $3, 'info', false, 'application_status', $4)`,
          [staff.id, notifTitle, notifMsg, notifLink]
        );
      }

      if (typeKey === 'work-study' && resolvedJobId) {
        const sup = await pool.query('SELECT supervisor_user_id, title FROM work_study_jobs WHERE id = $1', [resolvedJobId]);
        if (sup.rows[0]?.supervisor_user_id) {
          await require('./workStudyController').notifyUser(
            sup.rows[0].supervisor_user_id,
            `New applicant: ${sup.rows[0].title}`,
            `${req.user.name || 'A student'} applied for ${sup.rows[0].title}. Review the application on your work-study page.`,
            '/supervisor/work-study'
          );
        }
      }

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
      }
    } catch (notifErr) {
      console.warn('[applicationController] Notification error:', notifErr.message);
    }

    try {
      const { triggerSyncNow } = require('../services/autoSyncService');
      triggerSyncNow();
    } catch (syncErr) {
    }

    res.status(201).json(application);
  } catch (error) {
    console.error('[applicationController] createApplication error:', error);
    res.status(500).json({ message: 'Failed to submit application: ' + error.message });
  }
};

const updateStatus = async (req, res) => {
  try {
    const { status, notes, remarks, assignedProgramId, assignedProgramName, assignedAmount } = req.body;

    const target = await applicationModel.findById(req.params.id);
    if (!target) return res.status(404).json({ message: 'Application not found' });
    if (req.user.role === 'supervisor' && String(target.type || '').toLowerCase() !== 'work-study') {
      return res.status(403).json({ message: 'Supervisors handle work-study applications only.' });
    }
    if (String(target.type || '').toLowerCase() === 'work-study') {
      const job = target.job_id
        ? (await pool.query('SELECT supervisor_user_id FROM work_study_jobs WHERE id = $1', [target.job_id])).rows[0]
        : null;
      const isJobSupervisor = req.user.role === 'supervisor' && job && Number(job.supervisor_user_id) === Number(req.user.id);
      if (!isJobSupervisor) {
        return res.status(403).json({
          message: job && job.supervisor_user_id
            ? "Hiring for this job is done by its supervisor."
            : 'This job has no supervisor yet. An admin must assign one before applicants can be reviewed.',
        });
      }
    }

    let wsWaitlist = null;
    if (String(target.type || '').toLowerCase() === 'work-study' && String(status || '').toLowerCase() === 'waitlisted' && target.job_id) {
      const slotRes = await pool.query(
        `SELECT j.title, j.slots_available,
                (SELECT COUNT(*)::int FROM applications a
                  WHERE a.job_id = j.id AND a.id <> $2 AND LOWER(a.type) = 'work-study' AND LOWER(a.status) = ANY($3::text[])) AS hired
           FROM work_study_jobs j WHERE j.id = $1`,
        [target.job_id, target.id, AWARDED_STATUSES]
      );
      const job = slotRes.rows[0];
      if (job) {
        const open = Number(job.slots_available || 0) - Number(job.hired || 0);
        wsWaitlist = open > 0
          ? {
              title: `Still under consideration: ${job.title}`,
              message: `The supervisor for "${job.title}" is still considering your application and will decide soon. You do not need to do anything.`,
            }
          : {
              title: 'You are on the waitlist',
              message: `All slots for "${job.title}" are filled right now. You are on the waitlist and will be notified if a slot opens.`,
            };
      }
    }
    const finalNotes = wsWaitlist && !String(notes || '').trim() ? wsWaitlist.message : notes;
    const finalRemarks = wsWaitlist && !String(remarks || '').trim() ? wsWaitlist.message : remarks;

    if (AWARD_STATUSES.includes(String(status || '').toLowerCase())) {
      const capacityMessage = await checkAwardCapacity(req.params.id, { assignedProgramId, assignedAmount });
      if (capacityMessage) {
        return res.status(409).json({ success: false, budgetExhausted: true, message: capacityMessage });
      }
    }

    const application = await applicationModel.updateStatus(req.params.id, status, finalNotes, finalRemarks, {
      assignedProgramId,
      assignedProgramName,
      assignedAmount,
    });
    if (!application) return res.status(404).json({ message: 'Application not found' });

    // The staff decision on the application is what verifies (or rejects) its documents.
    try {
      const { pool } = require('../config/db');
      await require('../utils/documentStatus').syncDocumentsWithApplication(pool, application.id, status);
    } catch (docErr) {
      console.warn('[applicationController] Document status sync note:', docErr.message);
    }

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
    }

    try {
      const { triggerSyncNow } = require('../services/autoSyncService');
      triggerSyncNow();
    } catch (syncErr) {
    }

    if (String(status || '').toLowerCase() === 'waitlisted' && application.user_id) {
      try {
        const notice = await pool.query(
          `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
           VALUES ($1, $2, $3, 'info', false, 'application_status', '/applications')
           RETURNING id, user_id, title, message, category, link`,
          [
            application.user_id,
            wsWaitlist ? wsWaitlist.title : 'You are on the waitlist',
            wsWaitlist
              ? wsWaitlist.message
              : `Your application for "${application.program_name || application.title}" is qualified but all slots or funds are currently allocated. You will be notified if a slot opens.`,
          ]
        );
        await pushNotificationRows(notice.rows);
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

const resubmitDocument = async (req, res) => {
  try {
    const { pool } = require('../config/db');
    // A correction can need several files. The client sends them one per request (to stay
    // under the host's request size limit) with finalize: false, and finalize: true (or
    // omitted) on the last one. Only the last one re-queues the application and notifies staff.
    const { documentId, name, size, fileData, category, finalize, batchNames } = req.body;
    const isFinal = finalize !== false;
    const appId = req.params.id;

    const appRes = await pool.query('SELECT * FROM applications WHERE id = $1', [appId]);
    if (appRes.rows.length === 0) {
      return res.status(404).json({ message: 'Application not found' });
    }

    const application = appRes.rows[0];
    if (req.user.role === 'student' && application.user_id !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    if (req.user.role === 'supervisor') {
      return res.status(403).json({ message: "Supervisors cannot change an applicant's documents." });
    }

    let mimeType = 'application/pdf';
    const docName = name || 'Resubmitted_Document.pdf';
    if (docName.toLowerCase().endsWith('.png')) {
      mimeType = 'image/png';
    } else if (/\.(jfif|jpe?g)$/i.test(docName)) {
      mimeType = 'image/jpeg';
    } else if (docName.endsWith('.json')) {
      mimeType = 'application/json';
    }

    await pool.query(
      `INSERT INTO documents (user_id, application_id, name, category, upload_date, status, size, file_path, file_data, mime_type)
       VALUES ($1, $2, $3, $4, CURRENT_DATE, 'pending', $5, $6, $7, $8)`,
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

    if (!isFinal) {
      return res.json({ success: true, message: `Document "${docName}" uploaded.`, applicationId: appId, newStatus: application.status });
    }

    const names = Array.isArray(batchNames) && batchNames.length > 0 ? batchNames.map(String) : [docName];
    const updatedNotes = `${names.length === 1 ? 'Document' : 'Documents'} [${names.join(', ')}] resubmitted on ${new Date().toLocaleDateString('en-US')}. Re-queued for QCYDO Committee evaluation.`;
    await pool.query(
      `UPDATE applications
       SET status = 'Under Review',
           notes = $2,
           updated_at = NOW()
       WHERE id = $1`,
      [appId, updatedNotes]
    );

    try {
      const adminUsers = await pool.query("SELECT id FROM users WHERE role IN ('admin', 'system_admin', 'school_coordinator')");
      for (const admin of adminUsers.rows) {
        await pool.query(
          `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
           VALUES ($1, $2, $3, 'info', false, 'application_status', '/admin/review-queue')`,
          [
            admin.id,
            `📄 Amended Document Uploaded: ${application.title || application.program_name}`,
            `Applicant ${req.user.name || 'Student'} resubmitted ${names.join(', ')} for Application #${application.id}.`
          ]
        );
      }
    } catch (notifErr) {
      console.warn('[applicationController] Resubmission admin notification note:', notifErr.message);
    }

    res.json({
      success: true,
      message: `${names.length === 1 ? `Document "${docName}"` : `${names.length} documents`} successfully resubmitted! Your application status has been returned to "Under Review".`,
      newStatus: 'Under Review',
      applicationId: appId,
    });
  } catch (error) {
    console.error('[applicationController] resubmitDocument error:', error);
    res.status(500).json({ message: 'Server error resubmitting document' });
  }
};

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
    const { resolveClientUrl } = require('../utils/clientUrl');
    const verifyUrl = `${resolveClientUrl(req)}/verify-school/${token}`;

    const { sendSchoolVerificationRequest } = require('../services/brevoService');
    const dispatchResult = await sendSchoolVerificationRequest({
      schoolEmail,
      schoolName,
      studentName,
      studentId,
      course,
      referenceNumber,
      token,
      verifyUrl,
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

const CHECK_STATUSES = new Set(['pass', 'warn', 'fail', 'info']);
const CHECK_OUTCOMES = new Set(['clear', 'review', 'unreadable', 'unsupported', 'error', 'wrong_document']);
const CHECK_METHODS = new Set(['pdf-text', 'ocr', 'ai', 'none']);

const clip = (value, max) => String(value ?? '').slice(0, max);

const cleanDocumentCheck = (docId, raw) => {
  if (!raw || typeof raw !== 'object') return null;
  if (!CHECK_OUTCOMES.has(raw.outcome) || !CHECK_METHODS.has(raw.method)) return null;
  const items = Array.isArray(raw.items) ? raw.items.slice(0, 12) : [];
  const found = raw.found && typeof raw.found === 'object' ? raw.found : {};
  const gwa = Number(found.gwa);
  const confidence = Number(raw.confidence);
  return {
    version: Number(raw.version) || 1,
    docId: clip(docId, 80),
    fingerprint: clip(raw.fingerprint, 80),
    checkedAt: new Date().toISOString(),
    method: raw.method,
    confidence: raw.confidence === null || !Number.isFinite(confidence) ? null : Math.max(0, Math.min(100, confidence)),
    outcome: raw.outcome,
    items: items
      .filter((it) => it && CHECK_STATUSES.has(it.status))
      .map((it) => ({ key: clip(it.key, 30), label: clip(it.label, 60), status: it.status, detail: clip(it.detail, 300) })),
    detectedType: raw.detectedType ? clip(raw.detectedType, 80) : undefined,
    found: {
      gwa: found.gwa === null || !Number.isFinite(gwa) ? null : gwa,
      schoolYears: Array.isArray(found.schoolYears) ? found.schoolYears.slice(0, 6).map((y) => clip(y, 12)) : [],
      semester: found.semester ? clip(found.semester, 30) : null,
    },
  };
};

const saveDocumentChecks = async (req, res) => {
  try {
    const input = req.body && req.body.checks;
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      return res.status(400).json({ message: 'checks must be an object keyed by document id' });
    }
    const entries = Object.entries(input).slice(0, 30);
    const cleaned = {};
    for (const [docId, raw] of entries) {
      const result = cleanDocumentCheck(docId, raw);
      if (result) cleaned[clip(docId, 80)] = { ...result, checkedBy: req.user.id };
    }
    if (!Object.keys(cleaned).length) {
      return res.status(400).json({ message: 'No valid document checks to save' });
    }
    const application = await applicationModel.findById(req.params.id);
    if (!application) return res.status(404).json({ message: 'Application not found' });
    const saved = await applicationModel.saveDocumentChecks(application.id, cleaned);
    res.json({ success: true, documentChecks: saved ? saved.document_checks : cleaned });
  } catch (error) {
    console.error('[applicationController] saveDocumentChecks error:', error.message);
    res.status(500).json({ message: 'Server error saving document checks' });
  }
};

// The student's full record for the mobile history screen: first-time applications, renewals,
// the audit trail on them, and their registry entry if they are an active scholar.
const getApplicationHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const userEmail = req.user.email || '';

    const appsRes = await pool.query(
      'SELECT * FROM applications WHERE user_id = $1 ORDER BY created_at DESC, id DESC',
      [userId]
    );
    const allApps = appsRes.rows;
    const entityKeys = [...new Set(allApps.flatMap((a) => [a.id, a.application_code, a.reference_id]).filter(Boolean).map(String))];

    let timeline = [];
    try {
      const auditRes = await pool.query(
        `SELECT id, actor_role, action, previous_state, new_state, entity_type, entity_id, rationale, timestamp
           FROM audit_logs
          WHERE (entity_type IN ('application', 'renewal') AND entity_id = ANY($1::text[]))
             OR (LOWER(actor_id) = LOWER($2) AND entity_type IN ('application', 'renewal', 'document'))
          ORDER BY timestamp DESC
          LIMIT 60`,
        [entityKeys.length ? entityKeys : ['__none__'], userEmail]
      );
      timeline = auditRes.rows;
    } catch (auditErr) {
      console.warn('[applicationController] history audit note:', auditErr.message);
    }

    let registryRecord = null;
    try {
      const regRes = await pool.query(
        `SELECT student_id, program_id, program_name, current_term, scholarship_age, gwa, status, grant_amount, disbursement_status, updated_at
           FROM student_registry
          WHERE user_id = $1 OR LOWER(email) = LOWER($2)
          ORDER BY id DESC LIMIT 1`,
        [userId, userEmail]
      );
      registryRecord = regRes.rows[0] || null;
    } catch (regErr) {
      console.warn('[applicationController] history registry note:', regErr.message);
    }

    const isRenewal = (a) => String(a.type || '').toLowerCase() === 'renewal';
    res.json({
      success: true,
      totalRecords: allApps.length,
      applications: allApps.filter((a) => !isRenewal(a)),
      renewals: allApps.filter(isRenewal),
      allRecords: allApps,
      timeline,
      registryRecord,
    });
  } catch (error) {
    console.error('[applicationController] getApplicationHistory error:', error);
    res.status(500).json({ message: 'Server error loading scholarship history' });
  }
};

// Semestral renewal for a continuing scholar (Citizen's Charter Service 2). Only students who are
// in the registry or hold an awarded application can renew, and only one renewal can be open at a time.
const submitScholarshipRenewal = async (req, res) => {
  try {
    if (req.user?.role !== 'student') {
      return res.status(403).json({ success: false, message: 'Only student accounts can submit scholarship renewals.' });
    }

    const { targetTerm, currentGwa, unitsEnrolled, school, course, phone, barangay, confirmed, documentsSubmitted } = req.body || {};
    if (!confirmed) {
      return res.status(400).json({ success: false, message: 'Please confirm your continuing scholar declaration before submitting.' });
    }

    const regRes = await pool.query(
      `SELECT * FROM student_registry WHERE user_id = $1 OR LOWER(email) = LOWER($2) ORDER BY id DESC LIMIT 1`,
      [req.user.id, req.user.email || '']
    );
    const registry = regRes.rows[0] || null;

    const awardedRes = await pool.query(
      `SELECT * FROM applications
        WHERE user_id = $1 AND LOWER(COALESCE(type, '')) <> 'renewal' AND LOWER(status) = ANY($2::text[])
        ORDER BY id DESC LIMIT 1`,
      [req.user.id, AWARDED_STATUSES]
    );
    const awardedApp = awardedRes.rows[0] || null;

    if (!registry && !awardedApp) {
      return res.status(403).json({
        success: false,
        message: 'Scholarship renewal is only for active Quezon City scholars. Please submit a new scholarship application first.',
      });
    }

    const openRes = await pool.query(
      `SELECT id, application_code, status FROM applications
        WHERE user_id = $1 AND LOWER(COALESCE(type, '')) = 'renewal'
          AND LOWER(status) NOT IN ('rejected', 'denied', 'cancelled', 'withdrawn')
          AND NOT (LOWER(status) = ANY($2::text[]))
        LIMIT 1`,
      [req.user.id, AWARDED_STATUSES]
    );
    if (openRes.rows[0]) {
      const open = openRes.rows[0];
      return res.status(409).json({
        success: false,
        message: `You already have a renewal in progress (${open.application_code || `#${open.id}`}), currently ${open.status}.`,
        activeRenewal: open,
      });
    }

    const docs = (Array.isArray(documentsSubmitted) ? documentsSubmitted : []).filter((d) => d && d.fileData);
    if (docs.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please attach your latest Certificate of Registration (COR) and Certificate of Grades (COG).',
      });
    }

    const gwa = currentGwa !== undefined && currentGwa !== null && currentGwa !== '' ? Number(currentGwa) : Number(registry?.gwa);
    if (!Number.isFinite(gwa) || gwa < 1 || gwa > 5) {
      return res.status(400).json({ success: false, message: 'Please enter a valid GWA between 1.00 and 5.00.' });
    }

    const programId = registry?.program_id || awardedApp?.program_id || null;
    const programName = registry?.program_name || awardedApp?.program_name || 'Quezon City Scholarship Program';
    const termLabel = String(targetTerm || '').trim().slice(0, 80) || 'Next semester';
    const renewalCode = `REN-${new Date().getFullYear()}-${String(req.user.id).padStart(4, '0')}-${Date.now().toString().slice(-5)}`;
    const gwaNote = gwa <= 2.5
      ? `GWA ${gwa.toFixed(2)} meets the retention threshold (2.50 or better).`
      : `GWA ${gwa.toFixed(2)} is below the retention threshold and needs academic review.`;

    const application = await applicationModel.create({
      application_code: renewalCode,
      user_id: req.user.id,
      type: 'Renewal',
      program_id: programId,
      program_name: programName,
      title: `${programName} - Renewal (${termLabel})`,
      amount: Number(registry?.grant_amount || awardedApp?.amount || 0),
      status: 'Under Review',
      progress: 35,
      requirements_count: Math.max(2, docs.length),
      completed_requirements: docs.length,
      district: registry?.district || awardedApp?.district || null,
      barangay: barangay || awardedApp?.barangay || null,
      form_data: {
        renewal: true,
        targetTerm: termLabel,
        previousTerm: registry?.current_term || null,
        studentId: registry?.student_id || req.user.student_id || null,
        school: school || registry?.school || null,
        course: course || null,
        gwa,
        unitsEnrolled: unitsEnrolled ? Number(unitsEnrolled) : registry?.units_enrolled || null,
        phone: phone || null,
        barangay: barangay || null,
        renewedFromApplicationId: awardedApp?.id || null,
        confirmedAt: new Date().toISOString(),
      },
      documents_submitted: docs.map((d) => ({ name: d.name, category: d.category, size: d.size, mimeType: d.mimeType, status: 'pending' })),
      remarks: `Semestral renewal for ${termLabel}. ${gwaNote}`,
    });

    const documentModel = require('../models/documentModel');
    for (const d of docs) {
      await documentModel.create({
        user_id: req.user.id,
        application_id: application.id,
        name: String(d.name || 'Renewal_Document.pdf').slice(0, 240),
        category: String(d.category || 'Renewal Requirement').slice(0, 95),
        status: 'pending',
        size: d.size || null,
        file_data: d.fileData,
        mime_type: d.mimeType || 'application/pdf',
      });
    }

    try {
      await require('../models/auditLogModel').recordAuditLog({
        actorId: req.user.email || String(req.user.id),
        actorRole: 'student',
        action: 'SCHOLARSHIP_RENEWAL_SUBMITTED',
        previousState: registry?.status || 'Active Scholar',
        newState: 'Under Review',
        entityType: 'renewal',
        entityId: String(application.id),
        rationale: `Renewal submitted for ${termLabel} (GWA ${gwa.toFixed(2)})`,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      });
    } catch (auditErr) {
      console.warn('[applicationController] renewal audit note:', auditErr.message);
    }

    try {
      const notice = await pool.query(
        `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
         VALUES ($1, $2, $3, 'success', false, 'application_status', '/applications')
         RETURNING id, user_id, title, message, category, link`,
        [req.user.id, `Renewal submitted: ${termLabel}`, `Your ${programName} renewal (${renewalCode}) is in the review queue.`]
      );
      await pushNotificationRows(notice.rows);
    } catch (notifErr) {
      console.warn('[applicationController] renewal notification note:', notifErr.message);
    }

    res.status(201).json({ success: true, message: `Scholarship renewal submitted for ${termLabel}.`, application });
  } catch (error) {
    console.error('[applicationController] submitScholarshipRenewal error:', error);
    res.status(500).json({ success: false, message: 'Server error submitting scholarship renewal' });
  }
};

module.exports = {
  getApplicationHistory,
  submitScholarshipRenewal,
  saveDocumentChecks,
  getMyApplications,
  getApplicationById,
  createApplication,
  updateStatus,
  sendAwardCertificate,
  resubmitDocument,
  sendSchoolVerificationNotice,
};


