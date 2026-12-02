const express = require('express');
const router = express.Router();
const bursaryController = require('../controllers/bursaryController');
const authMiddleware = require('../middleware/auth');
const { requireRole, ROLES } = authMiddleware;

router.get('/', authMiddleware.optional, bursaryController.getBursaries);
router.get('/admin/overview', authMiddleware, requireRole(ROLES.ADMINS), bursaryController.getOverview);
router.get('/:id', authMiddleware.optional, bursaryController.getBursary);
router.post('/', authMiddleware, requireRole(ROLES.ADMINS), bursaryController.createBursary);

router.put('/:id', authMiddleware, requireRole(ROLES.ADMINS), bursaryController.updateBursary);

module.exports = router;
