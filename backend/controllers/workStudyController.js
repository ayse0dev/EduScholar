const workStudyModel = require('../models/workStudyModel');
const { pool } = require('../config/db');
const { pushNotificationRows } = require('../services/pushNotificationService');

const JOB_STATUSES = ['Open', 'Closed', 'Filled'];
const AWARDED = ['approved', 'granted', 'awarded', 'disbursed', 'released', 'paid'];

const validateJob = (j, partial = false) => {
  if (!partial || j.title !== undefined) {
    if (!String(j.title || '').trim()) return 'Job title is required.';
  }
  if (!partial || j.department !== undefined) {
    if (!String(j.department || '').trim()) return 'Department is required.';
  }
  if (!partial || j.description !== undefined) {
    if (!String(j.description || '').trim()) return 'Description is required.';
  }
  if (j.hourly_rate !== undefined && !(Number(j.hourly_rate) > 0)) return 'Hourly rate must be greater than zero.';
  if (j.max_hours_per_week !== undefined && !(Number(j.max_hours_per_week) > 0 && Number(j.max_hours_per_week) <= 40)) {
    return 'Max hours per week must be between 1 and 40.';
  }
  if (j.slots_available !== undefined && !(Number.isInteger(Number(j.slots_available)) && Number(j.slots_available) >= 0)) {
    return 'Slots must be a whole number, zero or more.';
  }
  if (j.status !== undefined && !JOB_STATUSES.includes(j.status)) return `Status must be one of: ${JOB_STATUSES.join(', ')}.`;
  return null;
};

const applySupervisor = async (body) => {
  if (body.supervisor_user_id === undefined) return null;
  if (body.supervisor_user_id === null || body.supervisor_user_id === '') {
    body.supervisor_user_id = null;
    return null;
  }
  const found = await pool.query("SELECT id, name, email FROM users WHERE id = $1 AND role = 'supervisor'", [Number(body.supervisor_user_id) || 0]);
  if (!found.rows[0]) return 'Choose a supervisor account for this job.';
  body.supervisor_user_id = found.rows[0].id;
  body.supervisor_name = found.rows[0].name;
  body.supervisor_email = found.rows[0].email;
  return null;
};

const notifyUser = async (userId, title, message, link) => {
  if (!userId) return;
  try {
    const notice = await pool.query(
      `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
       VALUES ($1, $2, $3, 'info', false, 'work_study', $4)
       RETURNING id, user_id, title, message, category, link`,
      [userId, title, message, link]
    );
    await pushNotificationRows(notice.rows);
  } catch (err) {
    console.warn('[workStudyController] notification note:', err.message);
  }
};

const announceOpenSlots = async (job) => {
  try {
    const counts = (await pool.query(
      `SELECT
         (SELECT COUNT(*)::int FROM applications WHERE job_id = $1 AND LOWER(type) = 'work-study' AND LOWER(status) = ANY($2::text[])) AS hired,
         (SELECT COUNT(*)::int FROM applications WHERE job_id = $1 AND LOWER(type) = 'work-study' AND LOWER(status) = 'waitlisted') AS waitlisted`,
      [job.id, AWARDED]
    )).rows[0];
    const open = Number(job.slots_available || 0) - counts.hired;
    if (open <= 0 || counts.waitlisted === 0 || job.status !== 'Open') return;
    await notifyUser(
      job.supervisor_user_id,
      `A slot opened: ${job.title}`,
      `${job.title} now has ${open} open slot${open === 1 ? '' : 's'}, and ${counts.waitlisted} applicant${counts.waitlisted === 1 ? ' is' : 's are'} on the waitlist. Review them on your work-study page.`,
      '/supervisor/work-study'
    );
    const waiting = await pool.query(
      `SELECT user_id FROM applications WHERE job_id = $1 AND LOWER(type) = 'work-study' AND LOWER(status) = 'waitlisted'`,
      [job.id]
    );
    for (const row of waiting.rows) {
      await notifyUser(
        row.user_id,
        `A slot opened: ${job.title}`,
        `A slot opened in ${job.title}. The supervisor will review the waitlist and let you know.`,
        '/applications'
      );
    }
  } catch (err) {
    console.warn('[workStudyController] open slot notice:', err.message);
  }
};

const forViewer = (req, job) => {
  if (req.user) return job;
  const { supervisor_email, ...rest } = job;
  return rest;
};

const getJobs = async (req, res) => {
  try {
    const filters = {
      department: req.query.department,
      status: req.query.status,
      search: req.query.search,
    };
    const jobs = await workStudyModel.getJobs(filters);
    const visible = req.user ? jobs : jobs.filter((j) => j.status === 'Open');
    res.json(visible.map((j) => forViewer(req, j)));
  } catch (error) {
    console.error('[workStudyController] getJobs error:', error);
    res.status(500).json({ message: 'Failed to fetch work-study opportunities' });
  }
};

const getJobById = async (req, res) => {
  try {
    const job = await workStudyModel.getJobById(req.params.id);
    if (!job || (!req.user && job.status !== 'Open')) return res.status(404).json({ message: 'Work-study opportunity not found' });
    res.json(forViewer(req, job));
  } catch (error) {
    console.error('[workStudyController] getJobById error:', error);
    res.status(500).json({ message: 'Failed to fetch work-study opportunity' });
  }
};

const createJob = async (req, res) => {
  try {
    const problem = validateJob(req.body) || await applySupervisor(req.body);
    if (problem) return res.status(400).json({ message: problem });
    const job = await workStudyModel.createJob(req.body);
    res.status(201).json(job);
  } catch (error) {
    console.error('[workStudyController] createJob error:', error);
    res.status(500).json({ message: 'Failed to create work-study opportunity' });
  }
};

const updateJob = async (req, res) => {
  try {
    if (!/^\d+$/.test(String(req.params.id))) return res.status(404).json({ message: 'Work-study opportunity not found' });
    const problem = validateJob(req.body, true) || await applySupervisor(req.body);
    if (problem) return res.status(400).json({ message: problem });
    const existing = await pool.query('SELECT id, slots_filled, slots_available, status FROM work_study_jobs WHERE id = $1', [req.params.id]);
    if (!existing.rows[0]) return res.status(404).json({ message: 'Work-study opportunity not found' });
    const filled = await pool.query(
      `SELECT COUNT(*)::int AS n FROM applications
       WHERE job_id = $1 AND LOWER(status) = ANY($2::text[])`,
      [req.params.id, AWARDED]
    );
    if (req.body.slots_available !== undefined && Number(req.body.slots_available) < filled.rows[0].n) {
      return res.status(409).json({ message: `${filled.rows[0].n} student(s) are already awarded this job, so slots cannot go below ${filled.rows[0].n}.` });
    }
    const updated = await workStudyModel.updateJob(req.params.id, req.body);
    const before = existing.rows[0];
    const moreSlots = Number(updated?.slots_available) > Number(before.slots_available);
    const reopened = before.status !== 'Open' && updated?.status === 'Open';
    if (updated && (moreSlots || reopened)) await announceOpenSlots(updated);
    res.json(updated);
  } catch (error) {
    console.error('[workStudyController] updateJob error:', error);
    res.status(500).json({ message: 'Failed to update work-study opportunity' });
  }
};

const getOverview = async (req, res) => {
  try {
    const jobs = await pool.query(
      `SELECT j.*,
         (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND LOWER(a.status) NOT IN ('draft','cancelled')) AS applicants,
         (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND LOWER(a.status) IN ('under review','pending','submitted','pending review')) AS to_review,
         (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND LOWER(a.status) = 'waitlisted') AS waitlisted,
         (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND LOWER(a.status) = ANY($1::text[])) AS awarded_count,
         (SELECT COUNT(*) FROM work_study_logs l WHERE l.job_id = j.id AND l.status = 'Pending Approval') AS pending_logs,
         (SELECT COALESCE(SUM(l.hours_logged), 0) FROM work_study_logs l WHERE l.job_id = j.id AND l.status = 'Approved' AND l.disbursement_id IS NULL) AS unpaid_hours
       FROM work_study_jobs j ORDER BY j.id ASC`,
      [AWARDED]
    );
    const pools = await pool.query(
      `SELECT id, name, total_budget, disbursed_amount, committed_amount, paid_out_amount
       FROM treasury_fund_pools WHERE purpose = 'work_study' ORDER BY id`
    );
    res.json({ jobs: jobs.rows, fundPools: pools.rows });
  } catch (error) {
    console.error('[workStudyController] overview error:', error);
    res.status(500).json({ message: 'Failed to load work-study overview' });
  }
};

const logHours = async (req, res) => {
  try {
    const { job_id, work_date, clock_in, clock_out, hours_logged, tasks_completed, application_id } = req.body;
    if (!job_id || !clock_in || !clock_out || !hours_logged || !tasks_completed) {
      return res.status(400).json({ message: 'Job, time, hours logged, and tasks completed are required.' });
    }

    const hours = Number(hours_logged);
    if (!Number.isFinite(hours) || hours <= 0 || hours > 24) {
      return res.status(400).json({ message: 'Hours logged must be more than 0 and at most 24.' });
    }

    const userId = req.user ? req.user.id : (req.body.user_id || 1);
    let applicationId = application_id || null;
    if (req.user && req.user.role === 'student') {
      const hired = await pool.query(
        `SELECT id FROM applications
         WHERE user_id = $1 AND LOWER(type) = 'work-study' AND job_id::text = $2::text AND LOWER(status) = ANY($3::text[])
         ORDER BY id DESC LIMIT 1`,
        [req.user.id, String(job_id), AWARDED]
      );
      if (!hired.rows[0]) {
        return res.status(403).json({ message: 'You can only log hours for a work-study job you were hired for.' });
      }
      applicationId = hired.rows[0].id;
    }
    const newLog = await workStudyModel.logHours({
      application_id: applicationId,
      user_id: userId,
      job_id,
      work_date,
      clock_in,
      clock_out,
      hours_logged: hours,
      tasks_completed,
    });
    const job = await pool.query('SELECT title, supervisor_user_id FROM work_study_jobs WHERE id = $1', [job_id]).catch(() => ({ rows: [] }));
    if (job.rows[0]?.supervisor_user_id) {
      await notifyUser(
        job.rows[0].supervisor_user_id,
        `Hours to approve: ${job.rows[0].title}`,
        `${req.user?.name || 'A student'} logged ${hours} hour${hours === 1 ? '' : 's'} for ${job.rows[0].title}. Approve or reject them on your work-study page.`,
        '/supervisor/work-study?tab=hours'
      );
    }
    res.status(201).json(newLog);
  } catch (error) {
    console.error('[workStudyController] logHours error:', error);
    res.status(500).json({ message: 'Failed to record work-study log' });
  }
};

const getLogs = async (req, res) => {
  try {
    const filters = {
      user_id: req.query.user_id,
      job_id: req.query.job_id,
      status: req.query.status,
    };
    if (req.user && req.user.role === 'student') {
      filters.user_id = req.user.id;
    }
    if (req.user && req.user.role === 'supervisor') {
      filters.supervisor_user_id = req.user.id;
    }
    const logs = await workStudyModel.getLogs(filters);
    res.json(logs);
  } catch (error) {
    console.error('[workStudyController] getLogs error:', error);
    res.status(500).json({ message: 'Failed to fetch work-study logs' });
  }
};

const updateLogStatus = async (req, res) => {
  try {
    const { status, supervisor_remarks } = req.body;
    if (!status || !['Approved', 'Rejected', 'Pending Approval'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status provided.' });
    }

    const owner = await pool.query(
      `SELECT j.supervisor_user_id FROM work_study_logs l JOIN work_study_jobs j ON j.id = l.job_id WHERE l.id = $1`,
      [req.params.id]
    );
    if (!owner.rows[0]) return res.status(404).json({ message: 'Time log entry not found.' });
    if (req.user?.role !== 'supervisor' || Number(owner.rows[0].supervisor_user_id) !== Number(req.user.id)) {
      return res.status(403).json({ message: "Only this job's supervisor can approve or reject its hours." });
    }

    const approvedBy = req.user ? req.user.id : null;
    const updatedLog = await workStudyModel.updateLogStatus(req.params.id, status, supervisor_remarks, approvedBy);
    if (!updatedLog) return res.status(404).json({ message: 'Time log entry not found.' });

    res.json(updatedLog);
  } catch (error) {
    console.error('[workStudyController] updateLogStatus error:', error);
    res.status(500).json({ message: 'Failed to update time log status' });
  }
};

const getSupervisorAccounts = async (req, res) => {
  try {
    const result = await pool.query("SELECT id, name, email FROM users WHERE role = 'supervisor' ORDER BY name");
    res.json(result.rows);
  } catch (error) {
    console.error('[workStudyController] supervisors error:', error);
    res.status(500).json({ message: 'Failed to load supervisor accounts' });
  }
};

const getSupervisorOverview = async (req, res) => {
  try {
    const jobs = await pool.query(
      `SELECT j.*,
         (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND LOWER(a.status) NOT IN ('draft','cancelled')) AS applicants,
         (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND LOWER(a.status) IN ('under review','pending','submitted','pending review')) AS to_review,
         (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND LOWER(a.status) = 'waitlisted') AS waitlisted,
         (SELECT COUNT(*) FROM applications a WHERE a.job_id = j.id AND LOWER(a.status) = ANY($2::text[])) AS awarded_count,
         (SELECT COUNT(*) FROM work_study_logs l WHERE l.job_id = j.id AND l.status = 'Pending Approval') AS pending_logs
       FROM work_study_jobs j WHERE j.supervisor_user_id = $1 ORDER BY j.id ASC`,
      [req.user.id, AWARDED]
    );
    const ids = jobs.rows.map((j) => j.id);
    const applicants = ids.length
      ? await pool.query(
          `SELECT a.*, u.name AS applicant_name, u.email AS applicant_email, u.student_id
           FROM applications a LEFT JOIN users u ON u.id = a.user_id
           WHERE LOWER(a.type) = 'work-study' AND a.job_id = ANY($1::int[]) AND LOWER(a.status) NOT IN ('draft','cancelled')
           ORDER BY a.created_at DESC`,
          [ids]
        )
      : { rows: [] };
    res.json({ jobs: jobs.rows, applicants: applicants.rows });
  } catch (error) {
    console.error('[workStudyController] supervisor overview error:', error);
    res.status(500).json({ message: 'Failed to load your work-study jobs' });
  }
};

const getApplicantReview = async (req, res) => {
  try {
    if (!/^\d+$/.test(String(req.params.id))) return res.status(404).json({ message: 'Application not found' });
    const appRes = await pool.query(
      `SELECT a.id, a.user_id, a.type, a.status, a.title, a.program_name, a.job_id, a.notes, a.form_data,
              a.submission_date, a.created_at, a.updated_at,
              j.title AS job_title, j.department AS job_department, j.hourly_rate, j.max_hours_per_week,
              j.slots_available, j.supervisor_name, j.supervisor_user_id
         FROM applications a
         LEFT JOIN work_study_jobs j ON j.id = a.job_id
        WHERE a.id = $1 AND LOWER(a.type) = 'work-study'`,
      [req.params.id]
    );
    const app = appRes.rows[0];
    if (!app) return res.status(404).json({ message: 'Application not found' });
    const isAdmin = ['admin', 'system_admin'].includes(req.user.role);
    const isJobSupervisor = req.user.role === 'supervisor' && Number(app.supervisor_user_id) === Number(req.user.id);
    if (!isAdmin && !isJobSupervisor) return res.status(403).json({ message: 'You can only review applicants for jobs you supervise.' });

    const student = (await pool.query(
      `SELECT id, name, email, student_id, department, major, gpa, phone, barangay, district, city
         FROM users WHERE id = $1`,
      [app.user_id]
    )).rows[0] || null;
    const documents = (await pool.query(
      `SELECT id, name, category, status, upload_date, size, mime_type,
              (file_data IS NOT NULL AND file_data <> '') AS has_file
         FROM documents
        WHERE user_id = $1 AND category <> 'award_certificate'
        ORDER BY upload_date DESC, id DESC`,
      [app.user_id]
    )).rows;
    const hired = (await pool.query(
      `SELECT COUNT(*)::int AS n FROM applications WHERE job_id = $1 AND LOWER(type) = 'work-study' AND LOWER(status) = ANY($2::text[])`,
      [app.job_id, AWARDED]
    )).rows[0].n;

    res.json({ application: { ...app, hired_count: hired }, student, documents, canDecide: isJobSupervisor });
  } catch (error) {
    console.error('[workStudyController] applicant review error:', error);
    res.status(500).json({ message: 'Failed to load this application' });
  }
};

module.exports = {
  getApplicantReview,
  getSupervisorAccounts,
  getSupervisorOverview,
  notifyUser,
  getJobs,
  getJobById,
  createJob,
  updateJob,
  getOverview,
  logHours,
  getLogs,
  updateLogStatus,
};
