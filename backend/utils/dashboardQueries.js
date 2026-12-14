const { pool } = require('../config/db');

const REVIEW_STATUSES = ['submitted', 'under review', 'pending', 'pending review', 'for review', 'resubmitted'];
const AWARDED_STATUSES = ['approved', 'awarded', 'disbursed', 'active', 'hired', 'completed'];
const QUIET_AUDIT_ACTIONS = ['USER_LOGIN_SUCCESS', 'USER_LOGIN_FAILED', 'USER_LOGOUT', 'TOKEN_REFRESH'];

const safeRows = async (sql, params = []) => {
  try {
    return (await pool.query(sql, params)).rows;
  } catch (error) {
    console.warn('[dashboard] query skipped:', error.message);
    return [];
  }
};

const safeCount = async (sql, params = []) => Number((await safeRows(sql, params))[0]?.count || 0);

const lastSevenDays = (joinSql, valueSql = 'COUNT(x.*)', params = []) =>
  safeRows(
    `SELECT to_char(d.day, 'YYYY-MM-DD') AS day, COALESCE(${valueSql}, 0)::float AS count
       FROM generate_series((NOW() AT TIME ZONE 'Asia/Manila')::date - 6, (NOW() AT TIME ZONE 'Asia/Manila')::date, interval '1 day') AS d(day)
       ${joinSql}
      GROUP BY d.day ORDER BY d.day`,
    params
  );

module.exports = { REVIEW_STATUSES, AWARDED_STATUSES, QUIET_AUDIT_ACTIONS, safeRows, safeCount, lastSevenDays };
