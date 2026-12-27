const express = require('express');
const router = express.Router();
const applicationController = require('../controllers/applicationController');
const authMiddleware = require('../middleware/auth');
const { requireRole, ROLES } = authMiddleware;

router.get('/', authMiddleware, applicationController.getMyApplications);
// These two must stay above '/:id' so "history" and "renewal" are not read as application ids.
router.get('/history', authMiddleware, applicationController.getApplicationHistory);
router.post('/renewal', authMiddleware, applicationController.submitScholarshipRenewal);
router.get('/:id', authMiddleware, applicationController.getApplicationById);
router.post('/', authMiddleware, applicationController.createApplication);
// Supervisors use this only to decide applicants to their own work-study jobs (checked in the controller).
router.patch('/:id/status', authMiddleware, requireRole([...ROLES.STAFF, ...ROLES.SUPERVISOR]), applicationController.updateStatus);
router.put('/:id/document-checks', authMiddleware, requireRole(ROLES.STAFF), applicationController.saveDocumentChecks);
router.post('/:id/send-certificate', authMiddleware, requireRole(ROLES.STAFF), applicationController.sendAwardCertificate);
router.post('/:id/resubmit-document', authMiddleware, applicationController.resubmitDocument);
router.post('/:id/send-school-verification', authMiddleware, requireRole(ROLES.STAFF), applicationController.sendSchoolVerificationNotice);

module.exports = router;
