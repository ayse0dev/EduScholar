const { pool } = require('../config/db');
const emailService = require('../services/emailService');
const { pushNotificationRows } = require('../services/pushNotificationService');

const findAll = async (filters = {}) => {
  try {
    const clauses = [];
    const values = [];
    let i = 1;

    if (filters.status && filters.status !== 'All') {
      clauses.push(`a.status = $${i++}`);
      values.push(filters.status);
    }
    if (filters.type && filters.type !== 'All') {
      clauses.push(`LOWER(a.type) = LOWER($${i++})`);
      values.push(filters.type);
    }

    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    const result = await pool.query(
      `SELECT a.*, u.name as applicant_name, u.email as applicant_email, u.student_id, u.gpa,
              COALESCE((
                SELECT json_agg(json_build_object(
                         'id', 'file-' || d.id, 'name', d.name, 'category', d.category, 'size', d.size,
                         'uploadedAt', d.upload_date, 'fileData', d.file_data, 'mimeType', d.mime_type
                       ) ORDER BY d.id)
                FROM documents d
                WHERE d.application_id = a.id
                  AND d.category <> 'award_certificate'
                  AND NOT COALESCE(
                    CASE WHEN jsonb_typeof(a.documents_submitted::jsonb) = 'array'
                         THEN a.documents_submitted::jsonb @> jsonb_build_array(jsonb_build_object('name', d.name)) END, false)
                  AND NOT COALESCE(
                    CASE WHEN jsonb_typeof(a.form_data::jsonb -> 'documentsSubmitted') = 'array'
                         THEN (a.form_data::jsonb -> 'documentsSubmitted') @> jsonb_build_array(jsonb_build_object('name', d.name)) END, false)
              ), '[]'::json) AS extra_documents
       FROM applications a
       LEFT JOIN users u ON a.user_id = u.id
       ${where}
       ORDER BY a.submission_date DESC, a.id DESC`,
      values
    );
    return result.rows;
  } catch (err) {
    console.error('[applicationModel] findAll query error:', err.message);
    return [];
  }
};

const findByUser = async (userId, filters = {}) => {
  try {
    const clauses = ['user_id = $1'];
    const values = [userId];
    let i = 2;

    if (filters.status && filters.status !== 'All') {
      clauses.push(`status = $${i++}`);
      values.push(filters.status);
    }
    if (filters.type && filters.type !== 'All') {
      clauses.push(`type = $${i++}`);
      values.push(filters.type);
    }

    const where = clauses.join(' AND ');
    const result = await pool.query(
      `SELECT applications.*,
              (SELECT COUNT(*)::int FROM documents d
                WHERE d.application_id = applications.id AND d.category <> 'award_certificate') AS document_count
       FROM applications WHERE ${where} ORDER BY submission_date DESC, id DESC`,
      values
    );
    return result.rows;
  } catch (err) {
    console.error('[applicationModel] findByUser query error:', err.message);
    return [];
  }
};

const findActiveByUserId = async (userId, types = null) => {
  try {
    const typeFilter = Array.isArray(types) && types.length > 0;
    const result = await pool.query(
      `SELECT * FROM applications
       WHERE user_id = $1
         AND LOWER(status) NOT IN ('rejected', 'cancelled')
         ${typeFilter ? 'AND LOWER(type) = ANY($2::text[])' : ''}
       ORDER BY submission_date DESC, id DESC
       LIMIT 1`,
      typeFilter ? [userId, types.map((t) => String(t).toLowerCase())] : [userId]
    );
    return result.rows[0] || null;
  } catch (err) {
    console.error('[applicationModel] findActiveByUserId query error:', err.message);
    return null;
  }
};

const findById = async (id) => {
  try {
    const isNum = !isNaN(Number(id)) && String(id).trim() !== '' && !String(id).includes('-');
    const whereClause = isNum ? `a.id = $1` : `(a.reference_id = $1 OR a.application_code = $1 OR a.id::text = $1)`;
    const result = await pool.query(
      `SELECT a.*, u.name as applicant_name, u.email as applicant_email, u.student_id
       FROM applications a
       LEFT JOIN users u ON a.user_id = u.id
       WHERE ${whereClause}`,
      [id]
    );
    return result.rows[0] || null;
  } catch (err) {
    console.error('[applicationModel] findById query error:', err.message);
    return null;
  }
};

const create = async (data) => {
  try {
    const applicationCode = data.application_code || `APP-QC-${Date.now()}`;
    const district = data.district || data.form_data?.district || null;
    const barangay = data.barangay || data.form_data?.barangay || null;
    const address = data.address || data.form_data?.address || null;
    const result = await pool.query(
      `INSERT INTO applications
         (application_code, user_id, type, program_id, program_name, reference_id, title, amount, status,
          submission_date, disbursement_date, progress, requirements_count, completed_requirements,
          job_id, notes, form_data, documents_submitted, remarks, district, barangay, address)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22)
       RETURNING *`,
      [
        applicationCode,
        data.user_id,
        data.type || 'Scholarship',
        data.program_id || null,
        data.program_name || 'Quezon City Scholarship Program',
        data.reference_id || applicationCode,
        data.title || data.program_name,
        data.amount || 0,
        data.status || 'Under Review',
        data.submission_date || new Date().toISOString().split('T')[0],
        data.disbursement_date || null,
        data.progress || 50,
        data.requirements_count ?? 4,
        data.completed_requirements ?? 0,
        data.job_id || null,
        data.notes || null,
        JSON.stringify(data.form_data || {}),
        JSON.stringify(data.documents_submitted || []),
        data.remarks || null,
        district,
        barangay,
        address,
      ]
    );
    return result.rows[0];
  } catch (err) {
    console.error('[applicationModel] create error:', err.message);
    throw err;
  }
};

const updateStatus = async (id, status, notes, remarks, extra = {}) => {
  try {
    const statusLower = String(status || '').toLowerCase().trim();
    let progress = 33;
    if (
      statusLower === 'paid' ||
      statusLower === 'disbursed' ||
      statusLower === 'completed' ||
      statusLower === 'released' ||
      statusLower === 'confirmed & disbursed' ||
      statusLower === 'transferred & credited'
    ) {
      progress = 100;
    } else if (
      statusLower === 'approved' ||
      statusLower === 'granted' ||
      statusLower === 'rejected' ||
      statusLower === 'disapproved' ||
      statusLower === 'denied'
    ) {
      progress = 83;
    } else if (
      statusLower === 'interview scheduled' ||
      statusLower === 'assessment' ||
      statusLower === 'assessment phase' ||
      statusLower === 'screening' ||
      statusLower === 'shortlisted' ||
      statusLower === 'evaluated' ||
      statusLower.includes('assess') ||
      statusLower.includes('evaluat') ||
      statusLower.includes('board scoring')
    ) {
      progress = 66;
    } else if (
      statusLower === 'eligibility' ||
      statusLower === 'eligible' ||
      statusLower === 'eligibility verified' ||
      statusLower === 'school endorsed' ||
      statusLower.includes('endorse') ||
      statusLower.includes('school')
    ) {
      progress = 50;
    } else if (
      statusLower === 'under review' ||
      statusLower === 'pending' ||
      statusLower === 'in review' ||
      statusLower === 'reviewing' ||
      statusLower === 'document review'
    ) {
      progress = 33;
    } else if (statusLower === 'submitted' || statusLower === 'encoded' || statusLower === 'draft') {
      progress = 16;
    }

    const { assignedProgramId, assignedProgramName, assignedAmount } = extra;
    const isNum = !isNaN(Number(id)) && String(id).trim() !== '' && !String(id).includes('-');
    const queryStr = isNum
      ? `UPDATE applications 
         SET status = $2, 
             notes = COALESCE($3, notes),
             remarks = COALESCE($4, remarks),
             progress = $5,
             program_id = COALESCE($6, program_id),
             title = COALESCE($7, title),
             program_name = COALESCE($7, program_name),
             amount = COALESCE($8, amount),
             updated_at = NOW() 
         WHERE id = $1 
         RETURNING *`
      : `UPDATE applications 
         SET status = $2, 
             notes = COALESCE($3, notes),
             remarks = COALESCE($4, remarks),
             progress = $5,
             program_id = COALESCE($6, program_id),
             title = COALESCE($7, title),
             program_name = COALESCE($7, program_name),
             amount = COALESCE($8, amount),
             updated_at = NOW() 
         WHERE reference_id = $1 OR application_code = $1 OR id::text = $1 
         RETURNING *`;

    const result = await pool.query(queryStr, [
      id,
      status,
      notes || null,
      remarks || null,
      progress,
      assignedProgramId || null,
      assignedProgramName || null,
      assignedAmount ? Number(assignedAmount) : null
    ]);

    const updatedApp = result.rows[0];
    const appType = String(updatedApp?.type || 'Scholarship').toLowerCase();
    const isScholarshipApp = appType === 'scholarship' || appType === 'renewal';

    if (updatedApp && statusLower.includes('endorse')) {
      try {
        const adminUsers = await pool.query("SELECT id FROM users WHERE role IN ('admin', 'system_admin')");
        for (const admin of adminUsers.rows) {
          await pool.query(
            `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
             VALUES ($1, $2, $3, 'info', false, 'application_status', '/admin/review-queue')`,
            [
              admin.id,
              `School Endorsement: ${updatedApp.title || updatedApp.program_name}`,
              `Application #${updatedApp.id} (${updatedApp.application_code || 'Ref'}) has been verified and endorsed by the School Coordinator. Ready for QCYDO approval.`
            ]
          );
        }
      } catch (notifErr) {
        console.warn('[applicationModel] Endorsement notification note:', notifErr.message);
      }
    }

    if (updatedApp && updatedApp.user_id && !isScholarshipApp && (statusLower === 'approved' || statusLower === 'granted')) {
      try {
        const programName = updatedApp.program_name || updatedApp.title || 'your application';
        const hired = appType === 'work-study';
        const notice = await pool.query(
          `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
           VALUES ($1, $2, $3, 'success', false, 'application_status', $4)
           RETURNING id, user_id, title, message, category, link`,
          [
            updatedApp.user_id,
            hired ? `You're hired: ${programName}` : `Bursary approved: ${programName}`,
            hired
              ? `Congratulations! You were hired for "${programName}". Log each shift you work on the Work-study page so your supervisor can approve your hours.`
              : `Your bursary application for "${programName}" was approved${Number(updatedApp.amount) > 0 ? ` for ₱${Number(updatedApp.amount).toLocaleString()}` : ''}. The scholarship office will tell you when the aid is released.`,
            hired ? '/work-study-programs' : '/applications',
          ]
        );
        await pushNotificationRows(notice.rows);
      } catch (notifErr) {
        console.warn('[applicationModel] Award notification note:', notifErr.message);
      }
    }

    if (updatedApp && isScholarshipApp && (statusLower === 'approved' || statusLower === 'granted')) {
      try {
        const userRes = await pool.query('SELECT * FROM users WHERE id = $1', [updatedApp.user_id]);
        const user = userRes.rows[0];
        if (user) {
          const formData = typeof updatedApp.form_data === 'string' ? JSON.parse(updatedApp.form_data) : (updatedApp.form_data || {});
          const studentId = user.student_id || formData.studentId || `2026-${String(user.id).padStart(5, '0')}`;
          const school = formData.school || user.department || 'Quezon City University (QCU)';
          const course = formData.course || user.major || 'B.S. Information Technology';
          const programId = updatedApp.program_id || 'tertiary-academic';
          const programName = updatedApp.title || updatedApp.program_name || 'Tertiary Academic Scholarship';
          const gwa = Number(formData.gpa || user.gpa || 1.75);
          const grantAmount = Number(updatedApp.amount) || 20000;
          const certNumber = `QCSP-AWARD-2026-${String(updatedApp.id).padStart(5, '0')}`;
          const issueDate = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

          await pool.query(
            `INSERT INTO student_registry (student_id, user_id, full_name, email, school, program_id, program_name, current_term, scholarship_age, gwa, units_enrolled, status, grant_amount, disbursement_status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, '1st Sem AY 2026-2027', 'Year 1 (1st Sem)', $8, 18, 'Active Good Standing', $9, 'Scheduled')
             ON CONFLICT (student_id) DO UPDATE SET 
               user_id = EXCLUDED.user_id,
               status = 'Active Good Standing',
               grant_amount = EXCLUDED.grant_amount`,
            [studentId, user.id, user.name, user.email, school, programId, programName, gwa, grantAmount]
          );

          await pool.query(
            `INSERT INTO education_monitoring_reports (audit_code, student_id, name, email, avatar, barangay, school, program, semester_aid_amount, current_term, current_gwa, units_enrolled, units_passed, incomplete_units, class_attendance_rate, community_service_hours, required_service_hours, retention_status, registrar_verified, remarks)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, '1st Sem AY 2026-2027', $10, 18, 18, 0, 98.5, 30, 30, 'Retention Cleared', true, 'Application approved and authenticated by QCYDO Secretariat.')
             ON CONFLICT (audit_code) DO NOTHING`,
            [`AUDIT-${studentId}`, studentId, user.name, user.email, user.avatar || null, formData.barangay || user.barangay || 'Barangay Central', school, programName, grantAmount, gwa]
          );

          await pool.query(
            `INSERT INTO documents (user_id, application_id, name, category, upload_date, status, size, file_path, mime_type)
             VALUES ($1, $2, $3, 'award_certificate', CURRENT_DATE, 'verified', '124.5 KB', $4, 'application/pdf')
             ON CONFLICT DO NOTHING`,
            [
              user.id,
              updatedApp.id,
              `Official_Scholar_Award_Certificate_${certNumber}.pdf`,
              `/certificates/${certNumber}.pdf`
            ]
          );

          try {
            await emailService.sendScholarshipAwardCertificateEmail({
              to: user.email,
              name: user.name,
              studentId,
              programTitle: programName,
              awardAmount: grantAmount,
              certificateNumber: certNumber,
              school,
              course,
              issueDate,
            });
          } catch (emailErr) {
            console.warn('[applicationModel] Email dispatch note:', emailErr.message);
          }

          try {
            const notice = await pool.query(
              `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
               VALUES ($1, $2, $3, 'success', false, 'scholarship_award', '/applications')
               RETURNING id, user_id, title, message, category, link`,
              [
                user.id,
                `🎓 Congratulations! Official Scholar Award Conferred`,
                `Your application for ${programName} has been approved. Your Official Certificate of Scholarship Award (${certNumber}) is ready to download.`
              ]
            );
            await pushNotificationRows(notice.rows);
          } catch (notifErr) {
            console.warn('[applicationModel] Student notification note:', notifErr.message);
          }
        }
      } catch (enrollErr) {
        console.error('[applicationModel] Auto-enrollment & Certificate error on approval:', enrollErr.message);
      }
    }

    if (updatedApp && updatedApp.user_id && (statusLower === 'needs revision' || statusLower === 'incomplete')) {
      try {
        const programName = updatedApp.program_name || updatedApp.title || 'your application';
        const reasonText = notes || remarks || 'The review office needs a corrected or missing document.';
        const notice = await pool.query(
          `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
           VALUES ($1, $2, $3, 'warning', false, 'application_status', '/applications')
           RETURNING id, user_id, title, message, category, link`,
          [
            updatedApp.user_id,
            `Action needed: ${programName}`,
            `${reasonText}\n\nOpen My applications and use "Resubmit Missing Document" to send the corrected file.`,
          ]
        );
        await pushNotificationRows(notice.rows);
      } catch (revisionErr) {
        console.warn('[applicationModel] Revision notification note:', revisionErr.message);
      }
    }

    if (updatedApp && (statusLower === 'rejected' || statusLower === 'disapproved' || statusLower === 'denied')) {
      try {
        const userRes = await pool.query('SELECT * FROM users WHERE id = $1', [updatedApp.user_id]);
        const user = userRes.rows[0];
        if (user) {
          const programName = updatedApp.title || updatedApp.program_name || 'Quezon City Scholarship Program';
          const appCode = updatedApp.application_code || updatedApp.reference_id || `APP-QC-${updatedApp.id}`;
          const reasonText = remarks || notes || 'Documentary requirements, residency verification, or academic threshold criteria were not met.';

          const notice = await pool.query(
            `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
             VALUES ($1, $2, $3, 'error', false, 'application_status', '/applications')
             RETURNING id, user_id, title, message, category, link`,
            [
              user.id,
              isScholarshipApp ? `Scholarship Application Status: ${programName}` : `Application update: ${programName}`,
              appType === 'work-study'
                ? `You were not selected for ${programName} (${appCode}). Remarks: ${reasonText}`
                : `Your application for ${programName} (${appCode}) was evaluated and not approved. Remarks: ${reasonText}`
            ]
          );
          await pushNotificationRows(notice.rows);

          if (isScholarshipApp) {
            try {
            await emailService.sendScholarshipRejectionEmail({
              to: user.email,
              name: user.name,
              applicationCode: appCode,
              programTitle: programName,
              remarks: reasonText,
              reviewDate: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
            });
          } catch (emailErr) {
            console.warn('[applicationModel] Rejection email dispatch note:', emailErr.message);
          }
          }
        }
      } catch (rejectErr) {
        console.error('[applicationModel] Rejection notification error:', rejectErr.message);
      }
    }

    return updatedApp || null;
  } catch (err) {
    console.error('[applicationModel] updateStatus error:', err.message);
    throw err;
  }
};

let documentChecksColumnReady = null;

const ensureDocumentChecksColumn = () => {
  if (!documentChecksColumnReady) {
    documentChecksColumnReady = pool
      .query("ALTER TABLE applications ADD COLUMN IF NOT EXISTS document_checks JSONB DEFAULT '{}'")
      .catch((err) => {
        documentChecksColumnReady = null;
        throw err;
      });
  }
  return documentChecksColumnReady;
};

const saveDocumentChecks = async (id, checks) => {
  await ensureDocumentChecksColumn();
  const result = await pool.query(
    `UPDATE applications
     SET document_checks = COALESCE(document_checks, '{}'::jsonb) || $2::jsonb
     WHERE id = $1
     RETURNING id, document_checks`,
    [id, JSON.stringify(checks)]
  );
  return result.rows[0] || null;
};

module.exports = { findAll, findByUser, findActiveByUserId, findById, create, updateStatus, saveDocumentChecks };
