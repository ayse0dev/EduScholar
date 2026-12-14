const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { requireRole } = authMiddleware;
const { REVIEW_STATUSES, AWARDED_STATUSES, QUIET_AUDIT_ACTIONS, safeRows, safeCount, lastSevenDays } = require('../utils/dashboardQueries');

const myActivity = (user, extraWhere = 'FALSE', params = []) =>
  safeRows(
    `SELECT id, action, rationale, actor_id, actor_role, entity_type, timestamp
       FROM audit_logs
      WHERE action <> ALL($1)
        AND (actor_id = ANY($2) OR ${extraWhere})
      ORDER BY timestamp DESC LIMIT 6`,
    [QUIET_AUDIT_ACTIONS, [String(user.email || ''), String(user.id)], ...params]
  );

async function treasury(user) {
  const [toAuthorize, toRelease, toReconcile, onHold, warrants, readyDrawdowns, earlyDrawdowns, hoursForPayroll, funds, releasedMonth, reconciled, daily, activity] =
    await Promise.all([
      safeCount("SELECT COUNT(*)::int AS count FROM disbursements WHERE LOWER(status) IN ('pending', 'eligible')"),
      safeCount("SELECT COUNT(*)::int AS count FROM disbursements WHERE LOWER(status) IN ('scheduled', 'processing')"),
      safeCount("SELECT COUNT(*)::int AS count FROM disbursements WHERE LOWER(status) IN ('disbursed', 'released')"),
      safeCount("SELECT COUNT(*)::int AS count FROM disbursements WHERE LOWER(status) IN ('on_hold', 'on-hold')"),
      safeCount("SELECT COUNT(*)::int AS count FROM treasury_drawdown_requests WHERE status = 'Pending Treasury Warrant'"),
      safeCount("SELECT COUNT(*)::int AS count FROM treasury_drawdown_requests WHERE status = 'Ready for Disbursement'"),
      safeCount("SELECT COUNT(*)::int AS count FROM treasury_drawdown_requests WHERE status IN ('Submitted to Funder Treasury', 'Pending Accountant Pre-Audit')"),
      safeCount("SELECT COUNT(*)::int AS count FROM work_study_logs WHERE status = 'Approved' AND disbursement_id IS NULL"),
      safeRows(
        `SELECT COUNT(*)::int AS pools,
                COALESCE(SUM(total_budget), 0)::float AS budget,
                COALESCE(SUM(GREATEST(total_budget - COALESCE(disbursed_amount, 0) - COALESCE(committed_amount, 0), 0)), 0)::float AS available
           FROM treasury_fund_pools WHERE COALESCE(status, 'Active') = 'Active'`
      ),
      safeRows(
        `SELECT COUNT(*)::int AS count, COALESCE(SUM(amount), 0)::float AS amount
           FROM disbursements
          WHERE LOWER(status) IN ('disbursed', 'released', 'reconciled')
            AND date_trunc('month', COALESCE(released_at, initiated_at) AT TIME ZONE 'Asia/Manila') = date_trunc('month', NOW() AT TIME ZONE 'Asia/Manila')`
      ),
      safeCount("SELECT COUNT(*)::int AS count FROM disbursements WHERE LOWER(status) = 'reconciled'"),
      lastSevenDays(
        `LEFT JOIN disbursements x ON (x.released_at AT TIME ZONE 'Asia/Manila')::date = d.day::date AND LOWER(x.status) IN ('disbursed', 'released', 'reconciled')`
      ),
      myActivity(user, "actor_role = 'treasury' OR entity_type ILIKE ANY(ARRAY['%disburse%', '%fund%', '%drawdown%', '%payout%'])"),
    ]);
  const f = funds[0] || { pools: 0, budget: 0, available: 0 };
  const month = releasedMonth[0] || { count: 0, amount: 0 };
  return {
    counts: { toAuthorize, toRelease, toReconcile, onHold, warrants, readyDrawdowns, earlyDrawdowns, hoursForPayroll, reconciled },
    funds: f,
    releasedThisMonth: month,
    daily,
    activity,
  };
}

async function supervisor(user) {
  const jobFilter = 'j.supervisor_user_id = $1';
  const [jobs, toReview, waitlisted, assistants, hoursToApprove, hoursWeek, daily, activity] = await Promise.all([
    safeRows(
      `SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE j.status = 'Open')::int AS open,
              COALESCE(SUM(GREATEST(COALESCE(j.slots_available, 0) - COALESCE(j.slots_filled, 0), 0)), 0)::int AS open_slots
         FROM work_study_jobs j WHERE ${jobFilter}`,
      [user.id]
    ),
    safeCount(
      `SELECT COUNT(*)::int AS count FROM applications a JOIN work_study_jobs j ON j.id = a.job_id
        WHERE ${jobFilter} AND LOWER(a.status) = ANY($2)`,
      [user.id, REVIEW_STATUSES]
    ),
    safeCount(
      `SELECT COUNT(*)::int AS count FROM applications a JOIN work_study_jobs j ON j.id = a.job_id
        WHERE ${jobFilter} AND LOWER(a.status) = 'waitlisted'`,
      [user.id]
    ),
    safeCount(
      `SELECT COUNT(DISTINCT a.user_id)::int AS count FROM applications a JOIN work_study_jobs j ON j.id = a.job_id
        WHERE ${jobFilter} AND LOWER(a.status) = ANY($2)`,
      [user.id, AWARDED_STATUSES]
    ),
    safeCount(
      `SELECT COUNT(*)::int AS count FROM work_study_logs l JOIN work_study_jobs j ON j.id = l.job_id
        WHERE ${jobFilter} AND l.status = 'Pending Approval'`,
      [user.id]
    ),
    safeRows(
      `SELECT COALESCE(SUM(l.hours_logged), 0)::float AS hours FROM work_study_logs l JOIN work_study_jobs j ON j.id = l.job_id
        WHERE ${jobFilter} AND l.status = 'Approved' AND l.work_date >= (NOW() AT TIME ZONE 'Asia/Manila')::date - 6`,
      [user.id]
    ),
    lastSevenDays(
      `LEFT JOIN (SELECT l.* FROM work_study_logs l JOIN work_study_jobs j ON j.id = l.job_id WHERE ${jobFilter}) x
         ON x.work_date::date = d.day::date`,
      'SUM(x.hours_logged)',
      [user.id]
    ),
    myActivity(user),
  ]);
  return {
    counts: { toReview, waitlisted, assistants, hoursToApprove },
    jobs: jobs[0] || { total: 0, open: 0, open_slots: 0 },
    hoursApprovedThisWeek: Number(hoursWeek[0]?.hours || 0),
    daily,
    activity,
  };
}

async function schoolCoordinator(user) {
  const scholarshipTypes = "REGEXP_REPLACE(LOWER(COALESCE(type, 'scholarship')), '[[:space:]_]+', '-', 'g') IN ('scholarship', 'renewal')";
  const notEndorsed = "LOWER(status) NOT IN ('school endorsed', 'endorsed')";
  const onHoldSql = "COALESCE(remarks, '') ILIKE '%hold%'";
  const [toEndorse, onHold, endorsed, scholars, atRisk, partners, daily, activity] = await Promise.all([
    safeCount(
      `SELECT COUNT(*)::int AS count FROM applications WHERE ${scholarshipTypes} AND LOWER(status) = ANY($1) AND ${notEndorsed} AND NOT (${onHoldSql})`,
      [REVIEW_STATUSES]
    ),
    safeCount(`SELECT COUNT(*)::int AS count FROM applications WHERE ${scholarshipTypes} AND ${notEndorsed} AND ${onHoldSql}`),
    safeCount(`SELECT COUNT(*)::int AS count FROM applications WHERE LOWER(status) IN ('school endorsed', 'endorsed')`),
    safeCount('SELECT COUNT(*)::int AS count FROM student_registry'),
    safeCount('SELECT COUNT(*)::int AS count FROM student_registry WHERE gwa IS NOT NULL AND gwa > 2.5'),
    safeCount('SELECT COUNT(*)::int AS count FROM partner_schools'),
    lastSevenDays(
      `LEFT JOIN applications x ON (x.created_at AT TIME ZONE 'Asia/Manila')::date = d.day::date
         AND REGEXP_REPLACE(LOWER(COALESCE(x.type, 'scholarship')), '[[:space:]_]+', '-', 'g') IN ('scholarship', 'renewal')`
    ),
    myActivity(user, "actor_role = 'school_coordinator'"),
  ]);
  return { counts: { toEndorse, onHold, endorsed, scholars, atRisk, partners }, daily, activity };
}

const BUILDERS = { treasury, supervisor, school_coordinator: schoolCoordinator };

router.get('/', authMiddleware, requireRole(Object.keys(BUILDERS)), async (req, res) => {
  const build = BUILDERS[req.user.role];
  const data = await build(req.user);
  res.json({ success: true, role: req.user.role, ...data, generatedAt: new Date().toISOString() });
});

module.exports = router;
