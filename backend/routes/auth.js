const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/auth');
const { authLimiter, quickLoginLimiter } = require('../middleware/rateLimiter');
const qrLoginController = require('../controllers/qrLoginController');
const passkeyController = require('../controllers/passkeyController');

const { requireStudent } = authMiddleware;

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
router.post('/mpin/setup', authMiddleware, requireStudent, authController.setupMpin);
router.delete('/mpin', authMiddleware, requireStudent, authController.disableMpin);

// Scholar ID QR sign-in, and fingerprint sign-in on the APK (a trusted phone signs a one-time challenge)
router.post('/qr-login/challenge', quickLoginLimiter, qrLoginController.createChallenge);
router.post('/qr-login/verify-device', quickLoginLimiter, qrLoginController.verifyDeviceChallenge);
router.post('/qr-login/verify-otp', quickLoginLimiter, qrLoginController.verifyOtpChallenge);
router.post('/qr-login/resend-otp', quickLoginLimiter, qrLoginController.resendOtpForChallenge);
router.get('/qr-login/devices', authMiddleware, requireStudent, qrLoginController.listMyTrustedDevices);
router.post('/qr-login/devices', authMiddleware, requireStudent, qrLoginController.registerTrustedDevice);
router.delete('/qr-login/devices/:deviceId', authMiddleware, requireStudent, qrLoginController.revokeTrustedDevice);

// Passkeys (Face ID / fingerprint / Windows Hello) when the student app runs in a browser
router.post('/passkey/register/options', authMiddleware, requireStudent, passkeyController.createRegistrationOptions);
router.post('/passkey/register/verify', authMiddleware, requireStudent, passkeyController.verifyRegistration);
router.post('/passkey/login/options', quickLoginLimiter, passkeyController.createAuthenticationOptions);
router.post('/passkey/login/verify', quickLoginLimiter, passkeyController.verifyAuthentication);
router.get('/passkey/list', authMiddleware, requireStudent, passkeyController.listMyPasskeys);
router.delete('/passkey/:id', authMiddleware, requireStudent, passkeyController.revokePasskey);

module.exports = router;
