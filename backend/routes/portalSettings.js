const express = require('express');
const router = express.Router();
const portalSettingsController = require('../controllers/portalSettingsController');
const authMiddleware = require('../middleware/auth');
const { requireRole, ROLES } = authMiddleware;

router.get('/', portalSettingsController.getSettings);

router.patch('/', authMiddleware, requireRole(ROLES.ADMINS), portalSettingsController.updateSettings);

module.exports = router;
