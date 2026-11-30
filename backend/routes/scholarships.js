const express = require('express');
const router = express.Router();
const scholarshipController = require('../controllers/scholarshipController');
const authMiddleware = require('../middleware/auth');
const { requireRole, ROLES } = authMiddleware;

router.get('/public-stats', scholarshipController.getPublicStats);
router.get('/', scholarshipController.getScholarships);
router.get('/:id', scholarshipController.getScholarship);
router.post('/', authMiddleware, requireRole(ROLES.ADMINS), scholarshipController.createScholarship);
router.patch('/:id/status', authMiddleware, requireRole(ROLES.ADMINS), scholarshipController.updateStatus);
router.put('/:id/status', authMiddleware, requireRole(ROLES.ADMINS), scholarshipController.updateStatus);

module.exports = router;
