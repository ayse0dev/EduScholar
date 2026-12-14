
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userModel = require('../models/userModel');
const otpModel = require('../models/otpModel');
const emailService = require('../services/emailService');
const { validateStandardPassword } = require('../utils/passwordValidator');

const { JWT_SECRET } = require('../config/jwt');
const { resolveClientUrl } = require('../utils/clientUrl');
const { isStudentAppRequest, isStudentRole, STUDENT_APP_ONLY_MESSAGE } = require('../middleware/auth');

// Staff and admin accounts are web-only: refuse them when the request comes from the student app.
const refuseStaffOnStudentApp = (req, res, user) => {
  if (!isStudentAppRequest(req) || isStudentRole(user.role)) return false;
  res.status(403).json({ message: STUDENT_APP_ONLY_MESSAGE, webOnlyAccount: true });
  return true;
};

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
};

const formatUserResponse = (user) => {
  const appId =
    user.application_code ||
    user.reference_id ||
    (user.application_id
      ? `APP-2026-${String(user.application_id).padStart(4, '0')}`
      : user.role === 'student' && user.id
      ? `APP-2026-${String(user.id).padStart(4, '0')}`
      : null);

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    student_id: user.student_id,
    studentId: user.student_id,
    application_code: user.application_code,
    reference_id: user.reference_id,
    application_id: appId,
    applicationId: appId,
    department: user.department,
    major: user.major,
    gpa: user.gpa ? Number(user.gpa) : null,
    financialAidYear: user.financial_aid_year,
    avatar: user.avatar,
    phone: user.phone,
    address: user.address,
    barangay: user.barangay,
    city: user.city,
    province: user.province,
    zipCode: user.zip_code,
    isPwd: user.is_pwd,
    isSoloParent: user.is_solo_parent,
    isIndigenous: user.is_indigenous,
    is4ps: user.is_4ps,
    isKasambahayOrToda: user.is_kasambahay_or_toda,
    status: user.status,
    hasCompletedBasicForm: true,
    mpinEnabled: Boolean(user.mpin_enabled),
  };
};

const { validateRealEmail } = require('../utils/emailValidator');

const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }

    const emailCheck = await validateRealEmail(email);
    if (!emailCheck.isValid) {
      return res.status(400).json({ message: emailCheck.message });
    }

    const pwdValidation = validateStandardPassword(password, { name, email });
    if (!pwdValidation.isValid) {
      return res.status(400).json({ message: pwdValidation.message });
    }

    const normalizedEmail = emailCheck.normalizedEmail;
    const existing = await userModel.findByEmail(normalizedEmail);
    if (existing) {
      if (existing.is_email_verified || existing.status === 'active') {
        return res.status(409).json({
          message: 'This email address is already registered. Each email address can only be used once in the system. Please sign in to your account.',
        });
      } else {
        return res.status(409).json({
          message: 'This email address is already registered and currently awaiting email authorization. Please verify your email or sign in.',
          requireEmailVerification: true,
          email: existing.email,
        });
      }
    }


    const assignedRole = 'student';

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await userModel.create({ name, email, hashedPassword, role: assignedRole });


    const tokenRecord = await otpModel.createVerificationToken({
      email: user.email,
      expiresInMinutes: 60,
    });

    const clientUrl = resolveClientUrl(req);
    const verifyUrl = `${clientUrl}/verify-email?token=${tokenRecord.otp_code}&email=${encodeURIComponent(user.email)}`;


    try {
      await emailService.sendVerificationLinkEmail({
        to: user.email,
        name: user.name,
        verifyUrl,
        expiresInMinutes: 60,
      });
    } catch (emailErr) {
      console.warn('[authController] Email verification dispatch warning:', emailErr.message);
    }

    try {
      const { triggerSyncNow } = require('../services/autoSyncService');
      triggerSyncNow();
    } catch (_) {}

    res.status(201).json({
      success: true,
      requireEmailVerification: true,
      email: user.email,
      message: 'Account created! Please check your email and click the verification button to verify your account.',
    });
  } catch (error) {
    console.error('[authController] register error:', error);
    res.status(500).json({ message: 'Server error during registration: ' + error.message });
  }
};


const verifyEmail = async (req, res) => {
  try {
    const { email, token, code } = req.body;
    const verificationToken = token || code;

    if (!verificationToken) {
      return res.status(400).json({ message: 'Verification token is required.' });
    }


    const verification = await otpModel.verifyToken({
      email,
      token: verificationToken,
    });

    if (!verification.valid) {
      return res.status(400).json({ message: verification.message });
    }

    const verifiedEmail = verification.email;
    const user = await userModel.findByEmail(verifiedEmail);
    if (!user) {
      return res.status(404).json({ message: 'User account not found.' });
    }


    await userModel.verifyEmail(user.email);

    try {
      const { triggerSyncNow } = require('../services/autoSyncService');
      triggerSyncNow();
    } catch (_) {}

    res.json({
      success: true,
      message: 'Your email address has been successfully verified! You may now sign in.',
      email: user.email,
    });
  } catch (error) {
    console.error('[authController] verifyEmail error:', error);
    res.status(500).json({ message: 'Server error verifying email: ' + error.message });
  }
};

const resendVerification = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email is required.' });
    }

    const user = await userModel.findByEmail(email);
    if (!user) {
      return res.status(404).json({ message: 'No account associated with this email.' });
    }

    if (user.is_email_verified) {
      return res.json({ success: true, message: 'Your email address is already verified. You can sign in.' });
    }

    const tokenRecord = await otpModel.createVerificationToken({
      email: user.email,
      expiresInMinutes: 60,
    });

    const clientUrl = resolveClientUrl(req);
    const verifyUrl = `${clientUrl}/verify-email?token=${tokenRecord.otp_code}&email=${encodeURIComponent(user.email)}`;

    try {
      await emailService.sendVerificationLinkEmail({
        to: user.email,
        name: user.name,
        verifyUrl,
        expiresInMinutes: 60,
      });
    } catch (err) {
      console.warn('[authController] Email verification dispatch warning:', err.message);
    }

    res.json({
      success: true,
      message: 'A fresh verification link has been dispatched to your email.',
    });
  } catch (error) {
    console.error('[authController] resendVerification error:', error);
    res.status(500).json({ message: 'Server error resending verification: ' + error.message });
  }
};

const MAX_LOGIN_ATTEMPTS = 3;
const LOCKOUT_DURATION_MS = 2 * 60 * 1000;
const loginAttempts = new Map();

const checkAccountLockout = (email) => {
  const normalized = (email || '').toLowerCase().trim();
  const record = loginAttempts.get(normalized);
  if (record && record.lockedUntil) {
    const now = Date.now();
    if (now < record.lockedUntil) {
      const remainingSecs = Math.ceil((record.lockedUntil - now) / 1000);
      return { isLocked: true, remainingSecs, lockedUntil: record.lockedUntil };
    } else {
      loginAttempts.delete(normalized);
    }
  }
  return { isLocked: false, remainingSecs: 0, lockedUntil: null };
};

const recordFailedAttempt = (email) => {
  const normalized = (email || '').toLowerCase().trim();
  const record = loginAttempts.get(normalized) || { count: 0, lockedUntil: null };
  record.count += 1;
  if (record.count >= MAX_LOGIN_ATTEMPTS) {
    record.lockedUntil = Date.now() + LOCKOUT_DURATION_MS;
    loginAttempts.set(normalized, record);
    return { isLocked: true, remainingSecs: 120, lockedUntil: record.lockedUntil, remainingAttempts: 0 };
  }
  loginAttempts.set(normalized, record);
  return { isLocked: false, remainingSecs: 0, lockedUntil: null, remainingAttempts: MAX_LOGIN_ATTEMPTS - record.count };
};

const clearFailedAttempts = (email) => {
  const normalized = (email || '').toLowerCase().trim();
  loginAttempts.delete(normalized);
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const normalizedEmail = (email || '').toLowerCase().trim();

    const lockStatus = checkAccountLockout(normalizedEmail);
    if (lockStatus.isLocked) {
      return res.status(423).json({
        message: `Too many failed login attempts. This account is temporarily locked for 2 minutes for security. Please wait ${lockStatus.remainingSecs} second${lockStatus.remainingSecs !== 1 ? 's' : ''} before trying again.`,
        isLocked: true,
        lockedUntil: lockStatus.lockedUntil,
        remainingSeconds: lockStatus.remainingSecs,
      });
    }

    let user;
    try {
      user = await userModel.findByEmail(normalizedEmail);
    } catch (err) {
      console.error('[authController] login lookup failed:', err.message);
      return res.status(503).json({
        message: 'Sign-in is temporarily unavailable. Please try again in a moment.',
      });
    }

    if (!user) {
      return res.status(404).json({
        message: 'No account associated with this email address exists in the system. Please check your email spelling or click Create Account to register.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password).catch(() => false);
    const isPlainMatch = !isMatch && user.password === password;
    
    if (!isMatch && !isPlainMatch) {
      const failStatus = recordFailedAttempt(normalizedEmail);
      if (failStatus.isLocked) {
        return res.status(423).json({
          message: 'Too many failed login attempts (3 consecutive attempts). Your account has been temporarily locked for 2 minutes. Please try again later.',
          isLocked: true,
          lockedUntil: failStatus.lockedUntil,
          remainingSeconds: failStatus.remainingSecs,
        });
      }
      return res.status(401).json({
        message: `Incorrect password entered for this account. (${failStatus.remainingAttempts} attempt${failStatus.remainingAttempts !== 1 ? 's' : ''} remaining before a 2-minute lockout)`,
        remainingAttempts: failStatus.remainingAttempts,
      });
    }

    // Checked after the password so a wrong guess can't reveal which emails are staff.
    if (refuseStaffOnStudentApp(req, res, user)) return;

    if (!user.is_email_verified && user.status !== 'blocked') {
      await userModel.verifyEmail(user.email);
      user.is_email_verified = true;
      user.status = 'active';
    }

    if (String(process.env.DISABLE_OTP).toLowerCase() === 'true') {
      clearFailedAttempts(user.email);
      return res.json({
        success: true,
        message: 'Authentication successful (OTP disabled for testing)',
        requireOtp: false,
        email: user.email,
        token: generateToken(user),
        user: formatUserResponse(user),
      });
    }

    const otpRecord = await otpModel.createOtp({
      email: user.email,
      purpose: 'login',
      expiresInMinutes: 1,
    });

    try {
      await emailService.sendOtpEmail({
        to: user.email,
        name: user.name,
        otpCode: otpRecord.otp_code,
        purpose: 'login',
        expiresInMinutes: 1,
      });
    } catch (dispatchErr) {
      console.warn('[authController] Login OTP email dispatch warning:', dispatchErr.message);
    }

    return res.json({
      success: true,
      message: 'Credentials verified. Verification code dispatched to your email.',
      requireOtp: true,
      email: user.email,
      user: formatUserResponse(user),
    });
  } catch (error) {
    console.error('[authController] login error:', error);
    res.status(500).json({ message: 'Server error during login: ' + error.message });
  }
};

const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and verification code are required' });
    }

    const normalizedEmail = (email || '').toLowerCase().trim();

    const lockStatus = checkAccountLockout(normalizedEmail);
    if (lockStatus.isLocked) {
      return res.status(423).json({
        message: `Too many failed attempts. This account is temporarily locked for 2 minutes for security. Please wait ${lockStatus.remainingSecs} second${lockStatus.remainingSecs !== 1 ? 's' : ''} before trying again.`,
        isLocked: true,
        lockedUntil: lockStatus.lockedUntil,
        remainingSeconds: lockStatus.remainingSecs,
      });
    }

    const user = await userModel.findByEmail(normalizedEmail);
    if (!user) {
      return res.status(404).json({ message: 'User account not found' });
    }
    if (refuseStaffOnStudentApp(req, res, user)) return;

    const verification = await otpModel.verifyOtp({
      email: user.email,
      otpCode: otp,
      purpose: 'login',
    });

    if (!verification.valid) {
      const failStatus = recordFailedAttempt(user.email);
      if (failStatus.isLocked) {
        return res.status(423).json({
          message: 'Too many invalid verification code attempts (3 consecutive attempts). Your account has been temporarily locked for 2 minutes. Please try again later.',
          isLocked: true,
          lockedUntil: failStatus.lockedUntil,
          remainingSeconds: failStatus.remainingSecs,
        });
      }
      return res.status(400).json({
        message: `${verification.message} (${failStatus.remainingAttempts} attempt${failStatus.remainingAttempts !== 1 ? 's' : ''} remaining before a 2-minute lockout)`,
        remainingAttempts: failStatus.remainingAttempts,
      });
    }

    clearFailedAttempts(user.email);

    try {
      const auditLogModel = require('../models/auditLogModel');
      await auditLogModel.recordAuditLog({
        actorId: user.email,
        actorRole: user.role || 'user',
        action: 'USER_LOGIN_SUCCESS',
        newState: 'Authenticated',
        entityType: 'auth',
        entityId: String(user.id || user.student_id || user.email),
        rationale: `User ${user.name} (${user.email}) successfully authenticated via 2FA/OTP`,
        ipAddress: req.ip || req.headers['x-forwarded-for'],
        userAgent: req.headers['user-agent'],
      });
    } catch (auditErr) {
      console.warn('[authController] Login audit log record note:', auditErr.message);
    }

    const token = generateToken(user);
    res.json({
      message: 'Authentication successful',
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    console.error('[authController] verifyOtp error:', error);
    res.status(500).json({ message: 'Server error verifying OTP: ' + error.message });
  }
};

const resendOtp = async (req, res) => {
  try {
    const { email, purpose = 'login' } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required to resend verification code' });
    }

    const normalizedEmail = (email || '').toLowerCase().trim();

    const lockStatus = checkAccountLockout(normalizedEmail);
    if (lockStatus.isLocked) {
      return res.status(423).json({
        message: `Too many failed attempts. This account is temporarily locked for 2 minutes for security. Please wait ${lockStatus.remainingSecs} second${lockStatus.remainingSecs !== 1 ? 's' : ''} before trying again.`,
        isLocked: true,
        lockedUntil: lockStatus.lockedUntil,
        remainingSeconds: lockStatus.remainingSecs,
      });
    }

    const user = await userModel.findByEmail(normalizedEmail);
    if (!user) {
      return res.status(404).json({ message: 'No account associated with this email address' });
    }
    if (refuseStaffOnStudentApp(req, res, user)) return;

    const otp = await otpModel.createOtp({
      email: user.email,
      purpose,
      expiresInMinutes: 1,
    });

    try {
      await emailService.sendOtpEmail({
        to: user.email,
        name: user.name,
        otpCode: otp.otp_code,
        purpose,
        expiresInMinutes: 1,
      });
    } catch (dispatchErr) {
      console.warn('[authController] Resend OTP email dispatch warning:', dispatchErr.message);
    }

    res.json({
      success: true,
      message: 'A fresh verification code has been dispatched to your email.',
    });
  } catch (error) {
    console.error('[authController] resendOtp error:', error);
    res.status(500).json({ message: 'Server error resending OTP: ' + error.message });
  }
};

const me = async (req, res) => {
  try {
    const user = await userModel.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({ user: formatUserResponse(user) });
  } catch (error) {
    console.error('[authController] me error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

const updateProfile = async (req, res) => {
  if (req.user?.role !== 'student') {
    return res.status(403).json({
      code: 'STAFF_PROFILE_LOCKED',
      message: 'Staff account details are fixed once the account is created.',
    });
  }
  try {
    const updated = await userModel.updateProfile(req.user.id, req.body);
    res.json({
      message: 'Profile updated successfully',
      user: formatUserResponse(updated),
    });
  } catch (error) {
    console.error('[authController] updateProfile error:', error);
    res.status(500).json({ message: 'Failed to update profile' });
  }
};

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email address is required' });
    }

    const user = await userModel.findByEmail(email);
    if (!user) {
      return res.json({
        success: true,
        message: 'If an account exists with this email address, a password reset verification link has been sent.',
      });
    }

    const tokenRecord = await otpModel.createPasswordResetToken({
      email: user.email,
      expiresInMinutes: 30,
    });

    const clientUrl = resolveClientUrl(req);
    const resetUrl = `${clientUrl}/login?view=reset-password&token=${tokenRecord.otp_code}&email=${encodeURIComponent(user.email)}`;

    try {
      await emailService.sendPasswordResetEmail({
        to: user.email,
        name: user.name,
        resetUrl,
        expiresInMinutes: 30,
      });
    } catch (err) {
      console.warn('[authController] Password reset email dispatch error:', err.message);
    }

    res.json({
      success: true,
      message: 'If an account exists with this email address, a password reset verification link has been sent.',
    });
  } catch (error) {
    console.error('[authController] forgotPassword error:', error);
    res.status(500).json({ message: 'Server error processing password reset request: ' + error.message });
  }
};

const resetPassword = async (req, res) => {
  try {
    const { token, email, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ message: 'Verification token and new password are required' });
    }

    const pwdValidation = validateStandardPassword(newPassword, { email });
    if (!pwdValidation.isValid) {
      return res.status(400).json({ message: pwdValidation.message });
    }

    const verification = await otpModel.verifyPasswordResetToken({
      email,
      token,
    });

    if (!verification.valid) {
      return res.status(400).json({ message: verification.message });
    }

    const targetEmail = verification.email;
    const user = await userModel.findByEmail(targetEmail);
    if (!user) {
      return res.status(404).json({ message: 'User account not found' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await userModel.updatePassword(targetEmail, hashedPassword);

    const authToken = generateToken(user);

    res.json({
      success: true,
      message: 'Your password has been successfully reset. You can now sign in with your new password.',
      token: authToken,
      user: formatUserResponse(user),
    });
  } catch (error) {
    console.error('[authController] resetPassword error:', error);
    res.status(500).json({ message: 'Server error resetting password: ' + error.message });
  }
};

const updateLegacyPassword = async (req, res) => {
  try {
    const { email, currentPassword, newPassword } = req.body;

    if (!email || !currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Email, current password, and new password are required.' });
    }

    const user = await userModel.findByEmail(email);
    if (!user) {
      return res.status(404).json({ message: 'User account not found.' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password).catch(() => false);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password verification failed.' });
    }

    const pwdValidation = validateStandardPassword(newPassword, { name: user.name, email: user.email });
    if (!pwdValidation.isValid) {
      return res.status(400).json({ message: pwdValidation.message });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await userModel.updatePassword(user.email, hashedPassword);

    const token = generateToken(user);
    res.json({
      success: true,
      message: 'Your password has been successfully updated to the new standard security format! Welcome back.',
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    console.error('[authController] updateLegacyPassword error:', error);
    res.status(500).json({ message: 'Server error updating password: ' + error.message });
  }
};

const registerFcmToken = async (req, res) => {
  try {
    const { fcmToken } = req.body;
    if (!fcmToken) {
      return res.status(400).json({ message: 'fcmToken is required.' });
    }
    await userModel.saveFcmToken(req.user.id, fcmToken);
    res.json({ success: true, message: 'Device push notification token registered successfully.' });
  } catch (error) {
    console.error('[authController] registerFcmToken error:', error);
    res.status(500).json({ message: 'Failed to register push token: ' + error.message });
  }
};

// ---- MPIN quick unlock (student mobile app) ----
// Setup gives the phone a random 256-bit device token. Unlocking needs that token AND the 4-digit PIN,
// so the PIN alone (or the email alone) is useless from another device. Wrong PINs only count once the
// device token matches, so someone who only knows the email cannot lock the student out.

const WEAK_MPINS = new Set(['0000', '1111', '2222', '3333', '4444', '5555', '6666', '7777', '8888', '9999', '1234', '4321', '0123', '2580']);
const MPIN_MAX_ATTEMPTS = 5;
const MPIN_LOCK_MINUTES = 5;

const hashDeviceToken = (raw) => crypto.createHash('sha256').update(String(raw || '')).digest('hex');

const sameHex = (a, b) => {
  const bufA = Buffer.from(String(a || ''), 'hex');
  const bufB = Buffer.from(String(b || ''), 'hex');
  return bufA.length > 0 && bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
};

const auditMpin = async (req, user, action, rationale) => {
  try {
    await require('../models/auditLogModel').recordAuditLog({
      actorId: user.email,
      actorRole: user.role || 'student',
      action,
      entityType: 'auth',
      entityId: String(user.id),
      rationale,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
  } catch (err) {
    console.warn('[authController] MPIN audit note:', err.message);
  }
};

const setupMpin = async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ message: 'MPIN quick unlock is only available for student accounts.' });
    }
    const mpin = String(req.body?.mpin ?? '').trim();
    if (!/^\d{4}$/.test(mpin)) return res.status(400).json({ message: 'MPIN must be exactly 4 digits.' });
    if (WEAK_MPINS.has(mpin)) {
      return res.status(400).json({ message: 'Choose a stronger MPIN (avoid repeated or sequential digits like 1234).' });
    }

    const deviceToken = crypto.randomBytes(32).toString('hex');
    await userModel.setMpin(req.user.id, { mpinHash: await bcrypt.hash(mpin, 10), deviceTokenHash: hashDeviceToken(deviceToken) });
    await auditMpin(req, req.user, 'USER_MPIN_CONFIGURED', 'MPIN quick unlock set up on a phone');

    return res.json({
      success: true,
      mpinEnabled: true,
      deviceToken,
      email: req.user.email,
      message: 'Your MPIN quick unlock is now active on this phone.',
    });
  } catch (error) {
    console.error('[authController] setupMpin error:', error);
    return res.status(500).json({ message: 'Could not set up your MPIN.' });
  }
};

const disableMpin = async (req, res) => {
  try {
    await userModel.clearMpin(req.user.id);
    await auditMpin(req, req.user, 'USER_MPIN_REMOVED', 'MPIN quick unlock turned off');
    return res.json({ success: true, mpinEnabled: false, message: 'MPIN quick unlock removed.' });
  } catch (error) {
    console.error('[authController] disableMpin error:', error);
    return res.status(500).json({ message: 'Could not remove your MPIN.' });
  }
};

const loginWithMpin = async (req, res) => {
  try {
    const email = String(req.body?.email || '').toLowerCase().trim();
    const mpin = String(req.body?.mpin ?? '').trim();
    const deviceToken = String(req.body?.deviceToken || '').trim();
    if (!email || !/^\d{4}$/.test(mpin) || !deviceToken) {
      return res.status(400).json({ message: 'Email, 4-digit MPIN and the paired device token are required.' });
    }

    const user = await userModel.findByEmail(email);
    if (!user || user.role !== 'student' || ['suspended', 'inactive'].includes(user.status)) {
      return res.status(401).json({ requiresReEnroll: true, message: 'MPIN unlock is not available for this account. Please sign in with your password.' });
    }

    if (user.mpin_locked_until && new Date(user.mpin_locked_until) > new Date()) {
      const remainingSeconds = Math.max(1, Math.ceil((new Date(user.mpin_locked_until).getTime() - Date.now()) / 1000));
      return res.status(423).json({
        isLocked: true,
        requiresReEnroll: !user.mpin_device_token_hash,
        remainingSeconds,
        message: `Too many wrong MPIN attempts. Wait ${remainingSeconds}s or sign in with your password.`,
      });
    }

    if (!user.mpin_enabled || !user.mpin_hash || !sameHex(hashDeviceToken(deviceToken), user.mpin_device_token_hash)) {
      return res.status(401).json({ requiresReEnroll: true, message: 'This phone is not paired for MPIN. Please sign in with your password first.' });
    }

    if (!(await bcrypt.compare(mpin, user.mpin_hash).catch(() => false))) {
      const state = await userModel.recordMpinFailure(user.id, { maxAttempts: MPIN_MAX_ATTEMPTS, lockMinutes: MPIN_LOCK_MINUTES });
      const attempts = Number(state?.mpin_failed_attempts || 1);
      if (attempts >= MPIN_MAX_ATTEMPTS) {
        await auditMpin(req, user, 'USER_MPIN_LOCKED', `MPIN locked after ${MPIN_MAX_ATTEMPTS} wrong attempts; phone unpaired`);
        return res.status(423).json({
          isLocked: true,
          requiresReEnroll: true,
          remainingAttempts: 0,
          remainingSeconds: MPIN_LOCK_MINUTES * 60,
          message: `MPIN locked after ${MPIN_MAX_ATTEMPTS} wrong tries. Sign in with your password and email code.`,
        });
      }
      const left = MPIN_MAX_ATTEMPTS - attempts;
      return res.status(401).json({ remainingAttempts: left, message: `Incorrect MPIN. ${left} attempt${left === 1 ? '' : 's'} left.` });
    }

    await userModel.resetMpinFailures(user.id);
    await auditMpin(req, user, 'USER_MPIN_LOGIN_SUCCESS', 'Signed in with MPIN on a paired phone');
    return res.json({ success: true, message: 'MPIN verified', token: generateToken(user), user: formatUserResponse(user) });
  } catch (error) {
    console.error('[authController] loginWithMpin error:', error);
    return res.status(500).json({ message: 'Server error verifying your MPIN.' });
  }
};

module.exports = {
  setupMpin,
  disableMpin,
  loginWithMpin,
  register,
  verifyEmail,
  resendVerification,
  login,
  verifyOtp,
  resendOtp,
  forgotPassword,
  resetPassword,
  updateLegacyPassword,
  me,
  updateProfile,
  registerFcmToken,
  // Shared with the QR/fingerprint and passkey sign-in controllers so every session looks the same.
  generateToken,
  formatUserResponse,
};
