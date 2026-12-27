// Scholar ID QR sign-in and fingerprint sign-in for the student mobile app (ported from the APK repo).
//
// A Scholar ID QR is only an identifier, never a credential. Scanning it opens a 2-minute, single-use
// challenge, which is then proven one of two ways:
//   - biometric_device: the phone was enrolled earlier and signs the challenge with an Ed25519 key that
//     the app keeps behind Android's fingerprint/face prompt. This is how "Sign in with Fingerprint" works.
//   - email_otp: an unknown phone gets a 6-digit code at the student's registered email.
// Students only: staff and admin accounts are web-only.

const crypto = require('crypto');
const { pool } = require('../config/db');
const otpModel = require('../models/otpModel');
const emailService = require('../services/emailService');
const { generateToken, formatUserResponse } = require('./authController');

const CHALLENGE_TTL_SECONDS = 120;
const MAX_VERIFY_ATTEMPTS = 5;
const BLOCKED_STATUSES = new Set(['suspended', 'inactive', 'blocked']);

// Ed25519 SPKI DER prefix (RFC 8410) for raw 32-byte public keys
const ED25519_SPKI_PREFIX = Buffer.from('302a300506032b6570032100', 'hex');
const DEVICE_ID_PATTERN = /^[A-Za-z0-9_-]{8,128}$/;

const isUsableStudent = (user) =>
  Boolean(user) && user.role === 'student' && !BLOCKED_STATUSES.has(String(user.status || '').toLowerCase());

function maskEmail(email) {
  const parts = String(email || '').split('@');
  if (parts.length !== 2) return '***@***';
  const local = parts[0];
  const visible = local.length <= 2 ? local[0] || '*' : local.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(3, local.length - visible.length))}@${parts[1]}`;
}

function maskName(name) {
  const words = String(name || 'Scholar').trim().split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((w) => (w.length <= 2 ? `${w[0]}*` : `${w.slice(0, 2)}***`))
    .join(' ');
}

/**
 * Reads only the student ID out of an official Scholar ID QR. Name, school and status in the QR are
 * never trusted. Accepts the JSON card payload ({ system: 'EduScholar…', studentId }) and the
 * verification URL form.
 */
function parseScholarIdFromQr(rawPayload) {
  if (typeof rawPayload !== 'string') return null;
  const trimmed = rawPayload.trim();
  if (!trimmed || trimmed.length > 2048) return null;

  let candidateId = null;
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed.system === 'string' && /^EduScholar/i.test(parsed.system) && typeof parsed.studentId === 'string') {
        candidateId = parsed.studentId.trim();
      }
    } catch {
      return null;
    }
  } else if (/^https:\/\/eduscholar\.qc\.gov\.ph\/verify/i.test(trimmed)) {
    try {
      candidateId = (new URL(trimmed).searchParams.get('id') || '').trim();
    } catch {
      return null;
    }
  }

  if (!candidateId || !/^[A-Za-z0-9_-]{4,40}$/.test(candidateId)) return null;
  return candidateId;
}

async function findUserByScholarId(studentId) {
  const direct = await pool.query(`SELECT * FROM users WHERE LOWER(student_id) = LOWER($1) LIMIT 1`, [studentId]);
  if (direct.rows[0]) return direct.rows[0];
  const viaRegistry = await pool.query(
    `SELECT u.* FROM student_registry sr
     JOIN users u ON (u.id = sr.user_id OR LOWER(u.email) = LOWER(sr.email))
     WHERE LOWER(sr.student_id) = LOWER($1)
     LIMIT 1`,
    [studentId]
  );
  return viaRegistry.rows[0] || null;
}

function verifyEd25519Signature({ publicKeyHex, message, signatureHex }) {
  try {
    if (!/^[0-9a-f]{64}$/i.test(publicKeyHex)) return false;
    if (!/^[0-9a-f]{128}$/i.test(signatureHex)) return false;
    const keyObj = crypto.createPublicKey({
      key: Buffer.concat([ED25519_SPKI_PREFIX, Buffer.from(publicKeyHex, 'hex')]),
      format: 'der',
      type: 'spki',
    });
    return crypto.verify(null, Buffer.from(message, 'utf8'), keyObj, Buffer.from(signatureHex, 'hex'));
  } catch {
    return false;
  }
}

async function recordAudit({ user, action, rationale, req }) {
  try {
    await require('../models/auditLogModel').recordAuditLog({
      actorId: user.email,
      actorRole: user.role || 'student',
      action,
      newState: 'Authenticated',
      entityType: 'auth',
      entityId: String(user.id),
      rationale,
      ipAddress: req.ip || req.headers['x-forwarded-for'],
      userAgent: req.headers['user-agent'],
    });
  } catch (err) {
    console.warn('[qrLogin] audit log warning:', err.message);
  }
}

const sendLoginOtp = async (user) => {
  const otpRecord = await otpModel.createOtp({ email: user.email, purpose: 'login', expiresInMinutes: 2 });
  await emailService
    .sendOtpEmail({ to: user.email, name: user.name, otpCode: otpRecord.otp_code, purpose: 'login', expiresInMinutes: 2 })
    .catch((err) => console.warn('[qrLogin] OTP dispatch warning:', err.message));
};

// Loads a challenge and refuses it when missing, used, expired or out of tries.
async function loadOpenChallenge(challengeId, res) {
  const ch = (await pool.query(`SELECT * FROM qr_login_challenges WHERE challenge_id = $1 LIMIT 1`, [String(challengeId)])).rows[0];
  if (!ch) {
    res.status(404).json({ success: false, code: 'CHALLENGE_NOT_FOUND', message: 'Sign-in request not found. Please try again.' });
    return null;
  }
  if (ch.consumed) {
    res.status(409).json({ success: false, code: 'CHALLENGE_USED', message: 'This sign-in request was already used. Please try again.' });
    return null;
  }
  if (new Date(ch.expires_at).getTime() < Date.now()) {
    res.status(410).json({ success: false, code: 'CHALLENGE_EXPIRED', message: 'This sign-in request expired. Please try again.' });
    return null;
  }
  if (ch.attempts >= MAX_VERIFY_ATTEMPTS) {
    await pool.query(`UPDATE qr_login_challenges SET consumed = TRUE, consumed_at = NOW() WHERE challenge_id = $1`, [ch.challenge_id]);
    res.status(429).json({ success: false, code: 'TOO_MANY_ATTEMPTS', message: 'Too many failed attempts. Please start again.' });
    return null;
  }
  return ch;
}

// Single-use: only one request can ever flip consumed from false to true.
const consumeChallenge = async (challengeId) =>
  (await pool.query(
    `UPDATE qr_login_challenges SET consumed = TRUE, consumed_at = NOW()
     WHERE challenge_id = $1 AND consumed = FALSE AND expires_at > NOW()
     RETURNING user_id`,
    [challengeId]
  )).rows.length === 1;

// POST /api/auth/qr-login/challenge
const createChallenge = async (req, res) => {
  try {
    const { qrPayload, deviceId } = req.body || {};
    const studentId = parseScholarIdFromQr(qrPayload);
    if (!studentId) {
      return res.status(400).json({ success: false, code: 'INVALID_QR', message: 'This QR code is not a valid official EduScholar Scholar ID.' });
    }

    const user = await findUserByScholarId(studentId);
    if (!user) {
      return res.status(404).json({ success: false, code: 'ACCOUNT_NOT_FOUND', message: 'No active EduScholar student account matches this Scholar ID.' });
    }
    if (user.role !== 'student') {
      return res.status(403).json({ success: false, code: 'STUDENT_ONLY', message: 'QR and fingerprint sign-in are only for student accounts.' });
    }
    if (!isUsableStudent(user)) {
      return res.status(403).json({ success: false, code: 'ACCOUNT_INACTIVE', message: 'This student account is currently inactive. Please contact the QCYDO Help Desk.' });
    }

    const cleanDeviceId = typeof deviceId === 'string' && DEVICE_ID_PATTERN.test(deviceId.trim()) ? deviceId.trim() : null;
    let trustedDevice = null;
    if (cleanDeviceId) {
      trustedDevice = (await pool.query(
        `SELECT device_id, device_name FROM trusted_student_devices
         WHERE user_id = $1 AND device_id = $2 AND revoked_at IS NULL LIMIT 1`,
        [user.id, cleanDeviceId]
      )).rows[0] || null;
    }

    const verificationMethod = trustedDevice ? 'biometric_device' : 'email_otp';
    const challengeId = crypto.randomUUID();
    const nonce = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + CHALLENGE_TTL_SECONDS * 1000);
    const ipAddress = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket?.remoteAddress || null;

    await pool.query(`DELETE FROM qr_login_challenges WHERE expires_at < NOW() - INTERVAL '1 hour'`).catch(() => {});
    await pool.query(
      `INSERT INTO qr_login_challenges
       (challenge_id, user_id, student_id, nonce, verification_method, device_id, expires_at, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [challengeId, user.id, studentId, nonce, verificationMethod, cleanDeviceId, expiresAt, ipAddress]
    );

    if (verificationMethod === 'email_otp') await sendLoginOtp(user);

    // Nothing private is returned before the student proves who they are.
    return res.json({
      success: true,
      challengeId,
      nonce,
      expiresAt: expiresAt.toISOString(),
      expiresInSeconds: CHALLENGE_TTL_SECONDS,
      verificationMethod,
      trustedDeviceName: trustedDevice ? trustedDevice.device_name : null,
      maskedName: maskName(user.name),
      maskedEmail: maskEmail(user.email),
      message:
        verificationMethod === 'biometric_device'
          ? 'Scholar ID validated. Confirm your identity with biometrics to sign in.'
          : 'New device detected. Enter the 6-digit verification code sent to your registered email.',
    });
  } catch (error) {
    console.error('[qrLogin] createChallenge error:', error);
    return res.status(500).json({ success: false, code: 'SERVER_ERROR', message: 'Could not validate Scholar ID right now. Please try again.' });
  }
};

// POST /api/auth/qr-login/verify-device  (fingerprint sign-in)
const verifyDeviceChallenge = async (req, res) => {
  try {
    const { challengeId, deviceId, signature } = req.body || {};
    if (!challengeId || !deviceId || !signature) {
      return res.status(400).json({ success: false, code: 'MISSING_FIELDS', message: 'Missing challenge verification parameters.' });
    }

    const ch = await loadOpenChallenge(challengeId, res);
    if (!ch) return undefined;

    if (ch.verification_method !== 'biometric_device' || ch.device_id !== String(deviceId)) {
      return res.status(403).json({ success: false, code: 'DEVICE_MISMATCH', message: 'This device is not authorized for this sign-in request.' });
    }

    const device = (await pool.query(
      `SELECT * FROM trusted_student_devices WHERE user_id = $1 AND device_id = $2 AND revoked_at IS NULL LIMIT 1`,
      [ch.user_id, ch.device_id]
    )).rows[0];
    if (!device) {
      return res.status(403).json({ success: false, code: 'DEVICE_NOT_TRUSTED', message: 'This device is no longer enrolled. Please sign in with email and password.' });
    }

    const signedMessage = `eduscholar-qr-login:${ch.challenge_id}:${ch.nonce}:${device.device_id}`;
    if (!verifyEd25519Signature({ publicKeyHex: device.public_key_hex, message: signedMessage, signatureHex: String(signature) })) {
      await pool.query(`UPDATE qr_login_challenges SET attempts = attempts + 1 WHERE challenge_id = $1`, [ch.challenge_id]);
      return res.status(401).json({ success: false, code: 'VERIFICATION_FAILED', message: 'Device verification failed. Please try again or use another sign-in method.' });
    }

    const user = (await pool.query(`SELECT * FROM users WHERE id = $1 LIMIT 1`, [ch.user_id])).rows[0];
    if (!isUsableStudent(user)) {
      return res.status(403).json({ success: false, code: 'ACCOUNT_INACTIVE', message: 'Student account is no longer active.' });
    }
    if (!(await consumeChallenge(ch.challenge_id))) {
      return res.status(409).json({ success: false, code: 'CHALLENGE_USED', message: 'This sign-in request has already been used or expired.' });
    }

    await pool.query(`UPDATE trusted_student_devices SET last_used_at = NOW() WHERE id = $1`, [device.id]);
    await recordAudit({ user, action: 'QR_BIOMETRIC_LOGIN_SUCCESS', rationale: `Student signed in with fingerprint on trusted device "${device.device_name}"`, req });

    return res.json({ success: true, message: 'Biometric sign-in verified.', token: generateToken(user), user: formatUserResponse(user) });
  } catch (error) {
    console.error('[qrLogin] verifyDeviceChallenge error:', error);
    return res.status(500).json({ success: false, code: 'SERVER_ERROR', message: 'Server error verifying device challenge.' });
  }
};

// POST /api/auth/qr-login/verify-otp  (unknown phone: email code)
const verifyOtpChallenge = async (req, res) => {
  try {
    const { challengeId, otp } = req.body || {};
    if (!challengeId || !otp) {
      return res.status(400).json({ success: false, code: 'MISSING_FIELDS', message: 'Challenge ID and 6-digit verification code are required.' });
    }

    const ch = await loadOpenChallenge(challengeId, res);
    if (!ch) return undefined;
    if (ch.verification_method !== 'email_otp') {
      return res.status(403).json({ success: false, code: 'WRONG_METHOD', message: 'This sign-in request needs your enrolled device.' });
    }

    const user = (await pool.query(`SELECT * FROM users WHERE id = $1 LIMIT 1`, [ch.user_id])).rows[0];
    if (!isUsableStudent(user)) {
      return res.status(403).json({ success: false, code: 'ACCOUNT_INACTIVE', message: 'Student account is unavailable.' });
    }

    const otpCheck = await otpModel.verifyOtp({ email: user.email, otpCode: String(otp).trim(), purpose: 'login' });
    if (!otpCheck.valid) {
      await pool.query(`UPDATE qr_login_challenges SET attempts = attempts + 1 WHERE challenge_id = $1`, [ch.challenge_id]);
      return res.status(400).json({ success: false, code: 'INVALID_OTP', message: otpCheck.message || 'Invalid or expired verification code.' });
    }
    if (!(await consumeChallenge(ch.challenge_id))) {
      return res.status(409).json({ success: false, code: 'CHALLENGE_USED', message: 'This sign-in request has already been used or expired.' });
    }

    await recordAudit({ user, action: 'QR_OTP_LOGIN_SUCCESS', rationale: 'Student signed in with Scholar ID QR and an email code on a new device', req });

    return res.json({ success: true, message: 'Identity confirmed. Signed in!', canEnrollDevice: true, token: generateToken(user), user: formatUserResponse(user) });
  } catch (error) {
    console.error('[qrLogin] verifyOtpChallenge error:', error);
    return res.status(500).json({ success: false, code: 'SERVER_ERROR', message: 'Server error confirming verification code.' });
  }
};

// POST /api/auth/qr-login/resend-otp
const resendOtpForChallenge = async (req, res) => {
  try {
    const { challengeId } = req.body || {};
    if (!challengeId) return res.status(400).json({ success: false, message: 'challengeId is required.' });

    const ch = (await pool.query(
      `SELECT * FROM qr_login_challenges
       WHERE challenge_id = $1 AND consumed = FALSE AND expires_at > NOW() AND verification_method = 'email_otp' LIMIT 1`,
      [String(challengeId)]
    )).rows[0];
    if (!ch) {
      return res.status(410).json({ success: false, code: 'CHALLENGE_EXPIRED', message: 'Sign-in request expired. Please scan your Scholar ID again.' });
    }
    const user = (await pool.query(`SELECT * FROM users WHERE id = $1 LIMIT 1`, [ch.user_id])).rows[0];
    if (!isUsableStudent(user)) return res.status(403).json({ success: false, message: 'Student account is unavailable.' });

    await sendLoginOtp(user);
    return res.json({ success: true, message: `A new 6-digit code was sent to ${maskEmail(user.email)}.` });
  } catch (error) {
    console.error('[qrLogin] resendOtpForChallenge error:', error);
    return res.status(500).json({ success: false, message: 'Could not resend verification code.' });
  }
};

// GET /api/auth/qr-login/devices  (student only, via requireStudent)
const listMyTrustedDevices = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT device_id, device_name, platform, biometric_type, last_used_at, created_at
       FROM trusted_student_devices WHERE user_id = $1 AND revoked_at IS NULL ORDER BY created_at DESC`,
      [req.user.id]
    );
    return res.json({ success: true, devices: result.rows });
  } catch (error) {
    console.error('[qrLogin] listMyTrustedDevices error:', error);
    return res.status(500).json({ success: false, message: 'Could not load trusted devices.' });
  }
};

// POST /api/auth/qr-login/devices  (turn on fingerprint sign-in for this phone)
const registerTrustedDevice = async (req, res) => {
  try {
    const { deviceId, deviceName, platform, publicKeyHex, biometricType } = req.body || {};
    if (!deviceId || !DEVICE_ID_PATTERN.test(String(deviceId))) {
      return res.status(400).json({ success: false, message: 'Invalid device identifier.' });
    }
    if (!publicKeyHex || !/^[0-9a-f]{64}$/i.test(String(publicKeyHex))) {
      return res.status(400).json({ success: false, message: 'Invalid Ed25519 device public key.' });
    }

    const safeName = String(deviceName || 'Android Smartphone').trim().slice(0, 140);
    const safePlatform = String(platform || 'android').trim().slice(0, 32);
    const safeBio = String(biometricType || 'biometric').trim().slice(0, 48);

    // A phone signs in for one student at a time: enrolling it for a new account moves it over.
    const saved = await pool.query(
      `INSERT INTO trusted_student_devices
       (user_id, device_id, device_name, platform, public_key_hex, biometric_type, revoked_at, last_used_at)
       VALUES ($1, $2, $3, $4, $5, $6, NULL, NOW())
       ON CONFLICT (device_id) DO UPDATE SET
         user_id = EXCLUDED.user_id,
         device_name = EXCLUDED.device_name,
         platform = EXCLUDED.platform,
         public_key_hex = EXCLUDED.public_key_hex,
         biometric_type = EXCLUDED.biometric_type,
         revoked_at = NULL,
         last_used_at = NOW()
       RETURNING device_id, device_name, platform, biometric_type, created_at`,
      [req.user.id, String(deviceId), safeName, safePlatform, String(publicKeyHex).toLowerCase(), safeBio]
    );

    await recordAudit({ user: req.user, action: 'TRUSTED_DEVICE_ENROLLED', rationale: `Student turned on fingerprint sign-in on "${safeName}"`, req });
    return res.status(201).json({ success: true, message: 'This device is now enrolled for fingerprint sign-in.', device: saved.rows[0] });
  } catch (error) {
    console.error('[qrLogin] registerTrustedDevice error:', error);
    return res.status(500).json({ success: false, message: 'Could not enroll trusted device.' });
  }
};

// DELETE /api/auth/qr-login/devices/:deviceId
const revokeTrustedDevice = async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE trusted_student_devices SET revoked_at = NOW()
       WHERE user_id = $1 AND device_id = $2 AND revoked_at IS NULL
       RETURNING device_id, device_name`,
      [req.user.id, String(req.params.deviceId)]
    );
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Trusted device not found.' });
    await recordAudit({ user: req.user, action: 'TRUSTED_DEVICE_REVOKED', rationale: `Student turned off fingerprint sign-in on "${result.rows[0].device_name}"`, req });
    return res.json({ success: true, message: 'Trusted device removed.' });
  } catch (error) {
    console.error('[qrLogin] revokeTrustedDevice error:', error);
    return res.status(500).json({ success: false, message: 'Could not revoke device.' });
  }
};

module.exports = {
  createChallenge,
  verifyDeviceChallenge,
  verifyOtpChallenge,
  resendOtpForChallenge,
  listMyTrustedDevices,
  registerTrustedDevice,
  revokeTrustedDevice,
  _internal: { parseScholarIdFromQr, verifyEd25519Signature },
};
