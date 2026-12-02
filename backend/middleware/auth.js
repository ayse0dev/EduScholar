const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

const { JWT_SECRET } = require('../config/jwt');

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
    req.user = decoded;
    return next();
  } catch (error) {
    console.warn('[authMiddleware] Token validation warning:', error.message);
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};

const ROLES = {
  ADMINS: ['admin', 'system_admin'],
  STAFF: ['admin', 'system_admin', 'school_coordinator', 'supervisor'],
  FINANCE: ['admin', 'system_admin', 'treasury'],
  ALL_STAFF: ['admin', 'system_admin', 'school_coordinator', 'supervisor', 'treasury'],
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

authMiddleware.requireRole = requireRole;
authMiddleware.optional = optionalAuth;
authMiddleware.ROLES = ROLES;

module.exports = authMiddleware;