const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

const { JWT_SECRET } = require('../config/jwt');

// The student mobile app tags every request with this header. Staff and admin accounts are web-only,
// so any staff sign-in or staff token arriving through the app is refused.
const STUDENT_APP_HEADER = 'x-eduscholar-client';
const STUDENT_APP_ONLY_MESSAGE =
  'The EduScholar mobile app is for student accounts only. Staff and admin accounts must sign in on the web portal.';
const isStudentAppRequest = (req) =>
  String(req.headers[STUDENT_APP_HEADER] || '').toLowerCase() === 'student-mobile';
const isStudentRole = (role) => String(role || '').toLowerCase() === 'student';

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    return res.status(401).json({ message: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ message: 'Invalid token format' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (!decoded.name && decoded.id) {
      try {
        const uRes = await pool.query('SELECT name FROM users WHERE id = $1', [decoded.id]);
        if (uRes.rows[0]) {
          decoded.name = uRes.rows[0].name;
        }
      } catch (_) {}
    }
    if (isStudentAppRequest(req) && !isStudentRole(decoded.role)) {
      return res.status(403).json({ message: STUDENT_APP_ONLY_MESSAGE, webOnlyAccount: true });
    }
    req.user = decoded;
    return next();
  } catch (error) {
    console.warn('[authMiddleware] Token validation warning:', error.message);
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

// Supervisors handle work-study only, so they are in none of these groups. Their routes
// name them explicitly (work-study jobs, hours, and deciding applicants to their own jobs).
const ROLES = {
  ADMINS: ['admin', 'system_admin'],
  STAFF: ['admin', 'system_admin', 'school_coordinator'],
  FINANCE: ['admin', 'system_admin', 'treasury'],
  ALL_STAFF: ['admin', 'system_admin', 'school_coordinator', 'treasury'],
  SUPERVISOR: ['supervisor'],
};

const requireRole = (...allowed) => {
  const flat = allowed.flat().map((r) => String(r).toLowerCase());
  if (flat.includes('admin') && !flat.includes('system_admin')) flat.push('system_admin');
  return (req, res, next) => {
    const role = String(req.user?.role || '').toLowerCase();
    if (!role) return res.status(401).json({ message: 'Authentication required' });
    if (!flat.includes(role)) {
      return res.status(403).json({ message: 'You do not have permission to perform this action.' });
    }
    return next();
  };
};

const optionalAuth = (req, res, next) => {
  const token = String(req.headers.authorization || '').split(' ')[1];
  if (token) {
    try {
      req.user = jwt.verify(token, JWT_SECRET);
    } catch (_) {
      req.user = undefined;
    }
  }
  return next();
};

// For features that only exist in the student app (push devices, MPIN, notification preferences).
const requireStudent = (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: 'Authentication required' });
  if (!isStudentRole(req.user.role)) {
    return res.status(403).json({ message: STUDENT_APP_ONLY_MESSAGE, webOnlyAccount: true });
  }
  return next();
};

authMiddleware.requireRole = requireRole;
authMiddleware.requireStudent = requireStudent;
authMiddleware.isStudentAppRequest = isStudentAppRequest;
authMiddleware.isStudentRole = isStudentRole;
authMiddleware.STUDENT_APP_ONLY_MESSAGE = STUDENT_APP_ONLY_MESSAGE;
authMiddleware.optional = optionalAuth;
authMiddleware.ROLES = ROLES;

module.exports = authMiddleware;