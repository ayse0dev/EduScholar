// backend/middleware/auth.js
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

const { JWT_SECRET } = require('../config/jwt');

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    return res.status(401).json({ message: 'No token provided' });
  }

  const token = authHeader.split(' ')[1]; // "Bearer <token>"
  if (!token) {
    return res.status(401).json({ message: 'Invalid token format' });
  }

  try {
    // Standard secure JWT verification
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

// Role groups used across the routes.
const ROLES = {
  ADMINS: ['admin', 'system_admin'],
  STAFF: ['admin', 'system_admin', 'school_coordinator', 'supervisor'],
  FINANCE: ['admin', 'system_admin', 'treasury'],
  ALL_STAFF: ['admin', 'system_admin', 'school_coordinator', 'supervisor', 'treasury'],
};

/**
 * Role guard. Use AFTER authMiddleware: router.post('/x', authMiddleware, requireRole(...ROLES.ADMINS), handler)
 * 'system_admin' is always allowed wherever 'admin' is allowed.
 */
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

authMiddleware.requireRole = requireRole;
authMiddleware.ROLES = ROLES;

module.exports = authMiddleware;