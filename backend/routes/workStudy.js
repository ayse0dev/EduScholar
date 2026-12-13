const express = require('express');
const router = express.Router();
const workStudyController = require('../controllers/workStudyController');
const authMiddleware = require('../middleware/auth');
const { requireRole, ROLES } = authMiddleware;

router.get('/admin/overview', authMiddleware, requireRole(ROLES.ADMINS), workStudyController.getOverview);
router.get('/admin/supervisors', authMiddleware, requireRole(ROLES.ADMINS), workStudyController.getSupervisorAccounts);
router.get('/applicants/:id', authMiddleware, requireRole(['supervisor', 'admin']), workStudyController.getApplicantReview);
router.get('/supervisor/overview', authMiddleware, requireRole(['supervisor']), workStudyController.getSupervisorOverview);
router.get('/jobs', authMiddleware.optional, workStudyController.getJobs);
router.get('/jobs/:id', authMiddleware.optional, workStudyController.getJobById);
router.post('/jobs', authMiddleware, requireRole(ROLES.ADMINS), workStudyController.createJob);
router.put('/jobs/:id', authMiddleware, requireRole(ROLES.ADMINS), workStudyController.updateJob);

router.get('/logs', authMiddleware, workStudyController.getLogs);
router.post('/logs', authMiddleware, workStudyController.logHours);
router.put('/logs/:id/status', authMiddleware, requireRole(['supervisor']), workStudyController.updateLogStatus);

module.exports = router;
