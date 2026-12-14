const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, notificationController.getMyNotifications);
// Phone push and its preferences exist only in the student mobile app.
const { requireStudent } = authMiddleware;
router.get('/push/status', authMiddleware, requireStudent, notificationController.getPushStatus);
router.post('/push/register', authMiddleware, requireStudent, notificationController.registerPushToken);
router.delete('/push/token', authMiddleware, requireStudent, notificationController.unregisterPushToken);
router.get('/preferences', authMiddleware, requireStudent, notificationController.getNotificationPreferences);
router.put('/preferences', authMiddleware, requireStudent, notificationController.updateNotificationPreferences);
router.patch('/read-all', authMiddleware, notificationController.markAllRead);
router.patch('/:id/read', authMiddleware, notificationController.markRead);

module.exports = router;
