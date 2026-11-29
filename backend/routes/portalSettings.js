// backend/routes/portalSettings.js
const express = require('express');
const router = express.Router();
const portalSettingsController = require('../controllers/portalSettingsController');
const authMiddleware = require('../middleware/auth');
const { requireRole, ROLES } = authMiddleware;

// Public/authenticated portal intake status
router.get('/', portalSettingsController.getSettings);

// Admin-only toggle & config
router.patch('/', authMiddleware, requireRole(ROLES.ADMINS), portalSettingsController.updateSettings);

module.exports = router;
