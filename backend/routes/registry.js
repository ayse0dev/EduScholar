// backend/routes/registry.js
const express = require('express');
const router = express.Router();
const registryController = require('../controllers/registryController');
const authMiddleware = require('../middleware/auth');
const { requireRole, ROLES } = authMiddleware;

router.get('/me', authMiddleware, registryController.getMyScholarRecord);
router.get('/', authMiddleware, requireRole(ROLES.ALL_STAFF), registryController.getScholars);
router.post('/', authMiddleware, requireRole(ROLES.STAFF), registryController.addScholar);
router.patch('/:id/status', authMiddleware, requireRole(ROLES.ALL_STAFF), registryController.updateScholarStatus);

module.exports = router;
