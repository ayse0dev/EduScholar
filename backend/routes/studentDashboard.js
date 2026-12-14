const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { requireRole } = authMiddleware;
const { REVIEW_STATUSES, AWARDED_STATUSES, safeRows, safeCount } = require('../utils/dashboardQueries');

router.get('/', authMiddleware, requireRole(['student']), async (req, res) => {
  const me = req.user.id;
  const [apps, latest, docs, docsToFix, payouts, nextPayout, hours, unread, events] = await Promise.all([
    safeRows(
      `SELECT COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE LOWER(status) = ANY($2) OR LOWER(status) IN ('school endorsed', 'endorsed'))::int AS in_progress,
              COUNT(*) FILTER (WHERE LOWER(status) = ANY($3))::int AS awarded,
              COUNT(*) FILTER (WHERE LOWER(status) = 'waitlisted')::int AS waitlisted,
              COUNT(*) FILTER (WHERE LOWER(status) IN ('draft', 'incomplete'))::int AS drafts
         FROM applications WHERE user_id = $1`,
      [me, REVIEW_STATUSES, AWARDED_STATUSES]
    ),
    safeRows(
      `SELECT id, COALESCE(NULLIF(title, ''), program_name) AS title, type, status, updated_at
         FROM applications WHERE user_id = $1 AND LOWER(status) NOT IN ('cancelled')
        ORDER BY updated_at DESC NULLS LAST LIMIT 1`,
      [me]
    ),
    safeRows(
      `SELECT COUNT(*) FILTER (WHERE status = 'verified')::int AS verified,
              COUNT(*) FILTER (WHERE status = 'pending')::int AS pending
         FROM documents WHERE user_id = $1`,
      [me]
    ),
    safeRows(
      `SELECT d.id, d.name, d.reviewer_feedback
         FROM documents d
        WHERE d.user_id = $1 AND d.status = 'rejected'
          AND NOT EXISTS (SELECT 1 FROM documents r WHERE r.resubmission_of_id = d.id)
        ORDER BY d.reviewed_at DESC NULLS LAST, d.id DESC`,
      [me]
    ),
    safeRows(
      `SELECT COALESCE(SUM(amount) FILTER (WHERE status IN ('RELEASED', 'RECONCILED')
                AND date_trunc('year', COALESCE(released_at, initiated_at) AT TIME ZONE 'Asia/Manila') = date_trunc('year', NOW() AT TIME ZONE 'Asia/Manila')), 0)::float AS received_this_year,
              COUNT(*) FILTER (WHERE status IN ('RELEASED', 'RECONCILED'))::int AS received_count,
              COUNT(*) FILTER (WHERE status = 'ON_HOLD')::int AS on_hold
         FROM disbursements WHERE user_id = $1`,
      [me]
    ),
    safeRows(
      `SELECT amount::float AS amount, status, type, term
         FROM disbursements WHERE user_id = $1 AND status IN ('PENDING', 'ELIGIBLE', 'SCHEDULED', 'PROCESSING')
        ORDER BY CASE status WHEN 'PROCESSING' THEN 0 WHEN 'SCHEDULED' THEN 1 ELSE 2 END, initiated_at ASC NULLS LAST LIMIT 1`,
      [me]
    ),
    safeRows(
      `SELECT COALESCE(SUM(hours_logged) FILTER (WHERE work_date >= (NOW() AT TIME ZONE 'Asia/Manila')::date - 6), 0)::float AS week,
              COUNT(*) FILTER (WHERE status = 'Pending Approval')::int AS pending,
              COUNT(*)::int AS total
         FROM work_study_logs WHERE user_id = $1`,
      [me]
    ),
    safeCount('SELECT COUNT(*)::int AS count FROM notifications WHERE user_id = $1 AND NOT COALESCE(is_read, FALSE)', [me]),
    safeRows(
      `SELECT id, title, to_char(event_date, 'YYYY-MM-DD') AS event_date, event_time, category
         FROM calendar_events
        WHERE event_date >= (NOW() AT TIME ZONE 'Asia/Manila')::date
          AND (target_audience IS NULL OR target_audience ILIKE ANY(ARRAY['%all%', '%student%', '%scholar%', '%applicant%', '%public%']))
        ORDER BY event_date ASC, event_time ASC NULLS LAST LIMIT 4`
    ),
  ]);

  res.json({
    success: true,
    applications: apps[0] || { total: 0, in_progress: 0, awarded: 0, waitlisted: 0, drafts: 0 },
    latest: latest[0] || null,
    documents: { ...(docs[0] || { verified: 0, pending: 0 }), to_fix: docsToFix.length, to_fix_names: docsToFix.slice(0, 3).map((d) => d.name) },
    payouts: { ...(payouts[0] || { received_this_year: 0, received_count: 0, on_hold: 0 }), next: nextPayout[0] || null },
    workStudy: hours[0] || { week: 0, pending: 0, total: 0 },
    unreadNotifications: unread,
    events,
    generatedAt: new Date().toISOString(),
  });
});

module.exports = router;
