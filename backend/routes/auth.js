const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');

router.post('/register', authLimiter, authController.register);
router.post('/verify-email', authLimiter, authController.verifyEmail);
router.post('/resend-verification', authLimiter, authController.resendVerification);
router.post('/login', authLimiter, authController.login);
router.post('/verify-otp', authLimiter, authController.verifyOtp);
router.post('/resend-otp', authLimiter, authController.resendOtp);
router.post('/forgot-password', authLimiter, authController.forgotPassword);
router.post('/reset-password', authLimiter, authController.resetPassword);
router.post('/update-legacy-password', authLimiter, authController.updateLegacyPassword);

router.get('/me', authMiddleware, authController.me);
router.put('/profile', authMiddleware, authController.updateProfile);
router.post('/fcm-token', authMiddleware, authController.registerFcmToken);

// MPIN quick unlock for the student mobile app
router.post('/mpin/login', authLimiter, authController.loginWithMpin);
router.post('/mpin/setup', authMiddleware, authMiddleware.requireStudent, authController.setupMpin);
router.delete('/mpin', authMiddleware, authMiddleware.requireStudent, authController.disableMpin);

module.exports = router;
