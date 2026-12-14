const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { pool } = require('../config/db');
const { resetDatabase } = require('../db/reset');
const authMiddleware = require('../middleware/auth');
const { requireRole, ROLES } = authMiddleware;

router.post('/reset-db', authMiddleware, requireRole(ROLES.ADMINS), async (req, res) => {
  try {
    await resetDatabase();
    res.json({
      success: true,
      message: 'Database has been successfully reset and re-seeded with authentic Quezon City scholarship records! 🎉'
    });
  } catch (error) {
    console.error('[admin] reset-db error:', error);
    res.status(500).json({ success: false, message: 'Database reset failed: ' + error.message });
  }
});

router.get('/users', authMiddleware, requireRole(ROLES.ADMINS), async (req, res) => {
  try {
    const checkCount = await pool.query('SELECT COUNT(*)::int as count FROM users');
    if (checkCount.rows[0].count < 7) {
      const defaultPassHash = await bcrypt.hash('January10', 10);
      const officialAccounts = [
        { name: 'ADMIN', email: 'support.edu2026@gmail.com', role: 'admin', dept: 'Quezon City Youth Development Office (QCYDO)' },
        { name: 'City Treasury Disbursing Officer', email: 'treasury.edu2026@gmail.com', role: 'treasury', dept: 'Quezon City Hall Treasury Office' },
        { name: 'John Steaven Balansag', email: 'sr.edu2026@gmail.com', role: 'school_coordinator', dept: 'Quezon City University & Partner Schools' },
        { name: 'Scholarship Program Supervisor', email: 'sv.edu2026@gmail.com', role: 'supervisor', dept: 'Quezon City Youth Development Office (QCYDO)' },
        { name: 'System Administrator', email: 'sysadmin.edu2026@gmail.com', role: 'system_admin', dept: 'Quezon City IT & System Services' },
        { name: 'Juan Dela Cruz (Student Scholar)', email: 'student.edu2026@gmail.com', role: 'student', dept: 'Quezon City University' },
        { name: 'Demo Student Account', email: 'student@gmail.com', role: 'student', dept: 'Quezon City University' },
      ];
      for (const u of officialAccounts) {
        await pool.query(`
          INSERT INTO users (name, email, password, role, department, status, is_email_verified)
          VALUES ($1, $2, $3, $4, $5, 'active', true)
          ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, role = EXCLUDED.role, is_email_verified = true, status = 'active'
        `, [u.name, u.email.toLowerCase().trim(), defaultPassHash, u.role, u.dept]);
      }
    }

    const result = await pool.query(
      'SELECT id, name, email, role, department, major, gpa, status, student_id, is_email_verified, created_at FROM users ORDER BY id ASC'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('[admin] users error:', error);
    res.status(500).json({ message: 'Failed to fetch users' });
  }
});

router.post('/users/sync-passwords', authMiddleware, requireRole(ROLES.ADMINS), async (req, res) => {
  try {
    const defaultPassHash = await bcrypt.hash('January10', 10);
    const officialAccounts = [
      { name: 'ADMIN', email: 'support.edu2026@gmail.com', role: 'admin', dept: 'Quezon City Youth Development Office (QCYDO)' },
      { name: 'City Treasury Disbursing Officer', email: 'treasury.edu2026@gmail.com', role: 'treasury', dept: 'Quezon City Hall Treasury Office' },
      { name: 'John Steaven Balansag', email: 'sr.edu2026@gmail.com', role: 'school_coordinator', dept: 'Quezon City University & Partner Schools' },
      { name: 'Scholarship Program Supervisor', email: 'sv.edu2026@gmail.com', role: 'supervisor', dept: 'Quezon City Youth Development Office (QCYDO)' },
      { name: 'System Administrator', email: 'sysadmin.edu2026@gmail.com', role: 'system_admin', dept: 'Quezon City IT & System Services' },
      { name: 'Juan Dela Cruz (Student Scholar)', email: 'student.edu2026@gmail.com', role: 'student', dept: 'Quezon City University' },
      { name: 'Demo Student Account', email: 'student@gmail.com', role: 'student', dept: 'Quezon City University' },
    ];

    for (const u of officialAccounts) {
      await pool.query(`
        INSERT INTO users (name, email, password, role, department, status, is_email_verified)
        VALUES ($1, $2, $3, $4, $5, 'active', true)
        ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password = $3, role = $4, is_email_verified = true, status = 'active'
      `, [u.name, u.email.toLowerCase().trim(), defaultPassHash, u.role, u.dept]);
    }

    res.json({
      success: true,
      message: 'All system role accounts (Admin, Treasury, Coordinator, Supervisor, SysAdmin, Student) have been synchronized with password "January10" and active status.',
    });
  } catch (error) {
    console.error('[admin] sync-passwords error:', error);
    res.status(500).json({ message: 'Failed to synchronize role passwords: ' + error.message });
  }
});

router.put('/users/:id/password', authMiddleware, requireRole(ROLES.ADMINS), async (req, res) => {
  try {
    const { newPassword } = req.body;
    const targetId = req.params.id;
    const passwordToSet = newPassword || 'January10';
    const hashedPassword = await bcrypt.hash(passwordToSet, 10);

    const result = await pool.query(
      `UPDATE users 
       SET password = $1, is_email_verified = true, status = 'active', updated_at = NOW() 
       WHERE id = $2 
       RETURNING id, name, email, role, status`,
      [hashedPassword, targetId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User account not found' });
    }

    res.json({
      success: true,
      message: `Password for ${result.rows[0].email} successfully updated to "${passwordToSet}".`,
      user: result.rows[0],
    });
  } catch (error) {
    console.error('[admin] update user password error:', error);
    res.status(500).json({ message: 'Failed to update user password: ' + error.message });
  }
});

router.get('/stats', authMiddleware, requireRole(ROLES.ADMINS), async (req, res) => {
  try {
    const userCount = await pool.query('SELECT COUNT(*)::int as count FROM users');
    const appCount = await pool.query('SELECT COUNT(*)::int as count FROM applications');
    const schCount = await pool.query('SELECT COUNT(*)::int as count FROM scholarships');
    const partnerCount = await pool.query('SELECT COUNT(*)::int as count FROM partner_schools');
    const distCount = await pool.query('SELECT COUNT(*)::int as count FROM school_aid_distributions');
    const regCount = await pool.query('SELECT COUNT(*)::int as count FROM student_registry');

    res.json({
      users: userCount.rows[0].count,
      applications: appCount.rows[0].count,
      scholarships: schCount.rows[0].count,
      partners: partnerCount.rows[0].count,
      distributions: distCount.rows[0].count,
      scholars: regCount.rows[0].count,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('[admin] stats error:', error);
    res.status(500).json({ message: 'Failed to fetch admin stats' });
  }
});

const REVIEW_STATUSES = ['submitted', 'under review', 'pending', 'for review', 'resubmitted'];
const AWARDED_STATUSES = ['approved', 'awarded', 'disbursed', 'active', 'hired', 'completed'];
const QUIET_AUDIT_ACTIONS = ['USER_LOGIN_SUCCESS', 'USER_LOGIN_FAILED', 'USER_LOGOUT', 'TOKEN_REFRESH'];

const safeRows = async (sql, params = []) => {
  try {
    return (await pool.query(sql, params)).rows;
  } catch (error) {
    console.warn('[admin] dashboard query skipped:', error.message);
    return [];
  }
};
const safeCount = async (sql, params = []) => Number((await safeRows(sql, params))[0]?.count || 0);

router.get('/dashboard', authMiddleware, requireRole(ROLES.ADMINS), async (req, res) => {
  const [
    toReview,
    docsPending,
    chatsWaiting,
    scholars,
    workLogsPending,
    drawdownsPending,
    ticketsOpen,
    partners,
    daily,
    byType,
    activity,
  ] = await Promise.all([
    safeCount('SELECT COUNT(*)::int AS count FROM applications WHERE LOWER(status) = ANY($1)', [REVIEW_STATUSES]),
    safeCount("SELECT COUNT(*)::int AS count FROM documents WHERE LOWER(status) = 'pending'"),
    safeCount("SELECT COUNT(*)::int AS count FROM live_chat_sessions WHERE status = 'Waiting'"),
    safeCount('SELECT COUNT(*)::int AS count FROM student_registry'),
    safeCount("SELECT COUNT(*)::int AS count FROM work_study_logs WHERE status = 'Pending Approval'"),
    safeCount("SELECT COUNT(*)::int AS count FROM treasury_drawdown_requests WHERE status ILIKE 'Pending%'"),
    safeCount("SELECT COUNT(*)::int AS count FROM support_tickets WHERE LOWER(status) IN ('open', 'pending', 'in progress')"),
    safeCount('SELECT COUNT(*)::int AS count FROM partner_schools'),
    safeRows(
      `SELECT to_char(d.day, 'YYYY-MM-DD') AS day, COUNT(a.id)::int AS count
         FROM generate_series((NOW() AT TIME ZONE 'Asia/Manila')::date - 6, (NOW() AT TIME ZONE 'Asia/Manila')::date, interval '1 day') AS d(day)
         LEFT JOIN applications a ON (a.created_at AT TIME ZONE 'Asia/Manila')::date = d.day::date
        GROUP BY d.day ORDER BY d.day`
    ),
    safeRows(
      `SELECT REGEXP_REPLACE(LOWER(COALESCE(type, 'scholarship')), '[[:space:]_]+', '-', 'g') AS type,
              COUNT(*)::int AS total,
              COUNT(*) FILTER (WHERE LOWER(status) = ANY($1))::int AS reviewing,
              COUNT(*) FILTER (WHERE LOWER(status) = ANY($2))::int AS awarded
         FROM applications GROUP BY 1`,
      [REVIEW_STATUSES, AWARDED_STATUSES]
    ),
    safeRows(
      `SELECT id, action, rationale, actor_id, actor_role, entity_type, timestamp
         FROM audit_logs WHERE action <> ALL($1)
        ORDER BY timestamp DESC LIMIT 6`,
      [QUIET_AUDIT_ACTIONS]
    ),
  ]);

  const programs = { scholarship: null, renewal: null, bursary: null, 'work-study': null };
  for (const row of byType) {
    const key = row.type === 'workstudy' ? 'work-study' : row.type;
    programs[key] = { total: row.total, reviewing: row.reviewing, awarded: row.awarded };
  }

  res.json({
    success: true,
    counts: { toReview, docsPending, chatsWaiting, scholars, workLogsPending, drawdownsPending, ticketsOpen, partners },
    daily,
    programs,
    activity,
    generatedAt: new Date().toISOString(),
  });
});

router.get('/audit-logs', authMiddleware, requireRole(ROLES.ADMINS), async (req, res) => {
  try {
    const { entityType, actorId, limit = 100, offset = 0 } = req.query;
    const auditLogModel = require('../models/auditLogModel');
    const logs = await auditLogModel.getAllAuditLogs({
      entityType: entityType ? String(entityType) : undefined,
      actorId: actorId ? String(actorId) : undefined,
      limit: Number(limit) || 100,
      offset: Number(offset) || 0,
    });
    res.json({ success: true, logs });
  } catch (error) {
    console.error('[admin] audit-logs error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch audit logs: ' + error.message });
  }
});

router.post('/users', authMiddleware, requireRole(ROLES.ADMINS), async (req, res) => {
  try {
    const { name, email, role, department, password } = req.body;
    if (!name || !email || !role) {
      return res.status(400).json({ message: 'Name, email, and role are required.' });
    }

    const defaultPass = password || 'January10';
    const hashedPassword = await bcrypt.hash(defaultPass, 10);
    const normalizedEmail = email.toLowerCase().trim();

    const insertRes = await pool.query(
      `INSERT INTO users (name, email, password, role, department, status, is_email_verified, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, 'active', true, NOW(), NOW())
       RETURNING id, name, email, role, department, status, created_at`,
      [name, normalizedEmail, hashedPassword, role.toLowerCase().replace(' ', '_'), department || 'Quezon City Youth Development Office']
    );

    const newUser = insertRes.rows[0];

    const auditLogModel = require('../models/auditLogModel');
    await auditLogModel.recordAuditLog({
      actorId: req.user?.email || 'admin',
      actorRole: req.user?.role || 'admin',
      action: 'USER_CREATED',
      newState: 'Active',
      entityType: 'user',
      entityId: String(newUser.id),
      rationale: `Created new ${newUser.role} user account for ${newUser.name} (${newUser.email})`,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.status(201).json({ success: true, user: newUser });
  } catch (error) {
    console.error('[admin] create user error:', error);
    res.status(500).json({ message: 'Failed to create user: ' + error.message });
  }
});

router.put('/users/:id/status', authMiddleware, requireRole(ROLES.ADMINS), async (req, res) => {
  try {
    const targetId = req.params.id;
    const { status, rationale } = req.body;

    const userCheck = await pool.query('SELECT id, name, email, role, status FROM users WHERE id = $1', [targetId]);
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    const previousStatus = userCheck.rows[0].status;
    const newStatus = status || (previousStatus === 'locked' ? 'active' : 'locked');

    const updateRes = await pool.query(
      'UPDATE users SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, name, email, role, status',
      [newStatus, targetId]
    );

    const auditLogModel = require('../models/auditLogModel');
    await auditLogModel.recordAuditLog({
      actorId: req.user?.email || 'admin',
      actorRole: req.user?.role || 'admin',
      action: newStatus === 'locked' ? 'USER_LOCKED' : 'USER_UNLOCKED',
      previousState: previousStatus,
      newState: newStatus,
      entityType: 'user',
      entityId: String(targetId),
      rationale: rationale || `Admin changed account status from ${previousStatus} to ${newStatus} for ${userCheck.rows[0].email}`,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.json({ success: true, user: updateRes.rows[0] });
  } catch (error) {
    console.error('[admin] update status error:', error);
    res.status(500).json({ message: 'Failed to update user status: ' + error.message });
  }
});

router.delete('/users/:id', authMiddleware, requireRole(ROLES.ADMINS), async (req, res) => {
  try {
    const targetId = req.params.id;
    const userCheck = await pool.query('SELECT id, name, email, role FROM users WHERE id = $1', [targetId]);
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }

    await pool.query('DELETE FROM users WHERE id = $1', [targetId]);

    const auditLogModel = require('../models/auditLogModel');
    await auditLogModel.recordAuditLog({
      actorId: req.user?.email || 'admin',
      actorRole: req.user?.role || 'admin',
      action: 'USER_DELETED',
      previousState: 'Active',
      newState: 'Deleted',
      entityType: 'user',
      entityId: String(targetId),
      rationale: `Permanently removed user account ${userCheck.rows[0].name} (${userCheck.rows[0].email})`,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    res.json({ success: true, message: `User account ${targetId} deleted successfully.` });
  } catch (error) {
    console.error('[admin] delete user error:', error);
    res.status(500).json({ message: 'Failed to delete user: ' + error.message });
  }
});

module.exports = router;

