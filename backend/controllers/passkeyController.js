// Passkey (WebAuthn / FIDO2) sign-in for the student app when it runs in a browser: Face ID / Touch ID,
// Android fingerprint in Chrome, Windows Hello. Ported from the APK repo.
// The installed Android APK does not use this: its fingerprint sign-in goes through qrLoginController.
// Students only: staff and admin accounts are web-only.

const crypto = require('crypto');
const {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} = require('@simplewebauthn/server');
const { pool } = require('../config/db');
const { generateToken, formatUserResponse } = require('./authController');

const RP_NAME = 'EduScholar Student';
const CHALLENGE_TTL_SECONDS = 120;
// ES256 (-7) and RS256 (-257) cover Face ID, Android biometrics, Windows Hello and Touch ID.
const SUPPORTED_ALG_IDS = [-7, -257];
const BLOCKED_STATUSES = new Set(['suspended', 'inactive', 'blocked']);

// Sites allowed to own a passkey. Add more with WEBAUTHN_ALLOWED_ORIGINS (comma-separated hosts or origins).
// No wildcard on *.vercel.app: anyone can register a lookalike project name there.
const DEFAULT_PASSKEY_HOSTS = ['eduscholar-app.vercel.app', 'eduscholar-mobile.vercel.app', 'eduscholar-student-app.vercel.app'];

function isAllowedWebAuthnOrigin(origin) {
  let parsed;
  try {
    parsed = new URL(String(origin || ''));
  } catch {
    return false;
  }
  const host = parsed.hostname.toLowerCase();

  // Local development only; never on the deployed server.
  if ((host === 'localhost' || host === '127.0.0.1') && !process.env.VERCEL) {
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  }
  if (parsed.protocol !== 'https:') return false;

  const allowed = [
    ...DEFAULT_PASSKEY_HOSTS,
    ...String(process.env.WEBAUTHN_ALLOWED_ORIGINS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
  ];
  return allowed.includes(host) || allowed.includes(parsed.origin.toLowerCase());
}

// The passkey belongs to the site the student is on (the browser's Origin), not to this API's host.
function resolveRpContext(req) {
  let origin = String(req.headers.origin || '').trim();
  if (!origin) {
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
    const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
    if (host) origin = `${proto}://${host}`;
  }
  if (!isAllowedWebAuthnOrigin(origin)) return null;
  const parsed = new URL(origin);
  return { expectedOrigin: parsed.origin, rpID: parsed.hostname.toLowerCase() };
}

async function audit(req, user, action, rationale) {
  try {
    await require('../models/auditLogModel').recordAuditLog({
      actorId: user.email || String(user.id),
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
    console.warn('[passkey] audit log warning:', err.message);
  }
}

const cleanupExpiredChallenges = () =>
  pool.query(`DELETE FROM passkey_challenges WHERE expires_at < NOW() - INTERVAL '10 minutes'`).catch(() => {});

const transportsOf = (row) => (Array.isArray(row.transports) && row.transports.length > 0 ? row.transports : ['internal']);

// POST /api/auth/passkey/register/options  (signed-in student)
exports.createRegistrationOptions = async (req, res) => {
  try {
    const rp = resolveRpContext(req);
    if (!rp) return res.status(400).json({ success: false, message: 'Passkeys require opening EduScholar over its official HTTPS link.' });

    const user = (await pool.query(`SELECT id, name, email, role FROM users WHERE id = $1 LIMIT 1`, [req.user.id])).rows[0];
    if (!user) return res.status(404).json({ success: false, message: 'Student account not found.' });

    const existing = await pool.query(`SELECT credential_id, transports FROM user_passkeys WHERE user_id = $1 AND revoked_at IS NULL`, [user.id]);

    const options = await generateRegistrationOptions({
      rpName: RP_NAME,
      rpID: rp.rpID,
      userName: user.email,
      userID: new Uint8Array(Buffer.from(`eduscholar-student-${user.id}`, 'utf8')),
      userDisplayName: user.name || user.email,
      timeout: 60000,
      attestationType: 'none',
      excludeCredentials: existing.rows.map((row) => ({ id: row.credential_id, transports: transportsOf(row) })),
      supportedAlgorithmIDs: SUPPORTED_ALG_IDS,
      preferredAuthenticatorType: 'localDevice',
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        residentKey: 'required',
        requireResidentKey: true,
        userVerification: 'required',
      },
    });

    const challengeId = `pkreg_${crypto.randomBytes(18).toString('hex')}`;
    await pool.query(
      `INSERT INTO passkey_challenges (challenge_id, user_id, challenge, purpose, rp_id, expected_origin, expires_at)
       VALUES ($1, $2, $3, 'registration', $4, $5, $6)`,
      [challengeId, user.id, options.challenge, rp.rpID, rp.expectedOrigin, new Date(Date.now() + CHALLENGE_TTL_SECONDS * 1000)]
    );
    void cleanupExpiredChallenges();

    return res.json({ success: true, challengeId, options });
  } catch (err) {
    console.error('[passkey] createRegistrationOptions error:', err);
    return res.status(500).json({ success: false, message: 'Could not start passkey setup right now. Please try again.' });
  }
};

// POST /api/auth/passkey/register/verify  (signed-in student)
exports.verifyRegistration = async (req, res) => {
  try {
    const { challengeId, credential, deviceName } = req.body || {};
    if (!challengeId || !credential) return res.status(400).json({ success: false, message: 'Missing passkey verification data.' });

    // Consumed atomically so a setup session can only be used once.
    const challengeRow = (await pool.query(
      `UPDATE passkey_challenges SET consumed = TRUE, consumed_at = NOW()
       WHERE challenge_id = $1 AND user_id = $2 AND purpose = 'registration' AND consumed = FALSE AND expires_at > NOW()
       RETURNING *`,
      [String(challengeId), req.user.id]
    )).rows[0];
    if (!challengeRow) return res.status(400).json({ success: false, message: 'This passkey setup session expired. Please try again.' });

    let verification;
    try {
      verification = await verifyRegistrationResponse({
        response: credential,
        expectedChallenge: challengeRow.challenge,
        expectedOrigin: challengeRow.expected_origin,
        expectedRPID: challengeRow.rp_id,
        requireUserVerification: true,
        supportedAlgorithmIDs: SUPPORTED_ALG_IDS,
      });
    } catch (verifyErr) {
      console.warn('[passkey] registration verify failed:', verifyErr?.message || verifyErr);
      return res.status(400).json({ success: false, message: 'Passkey verification failed. Please try enrolling again.' });
    }
    if (!verification.verified || !verification.registrationInfo) {
      return res.status(400).json({ success: false, message: 'Could not verify your biometric passkey.' });
    }

    const { credential: verifiedCred, credentialDeviceType, credentialBackedUp } = verification.registrationInfo;
    const cleanDeviceName = typeof deviceName === 'string' && deviceName.trim() ? deviceName.trim().slice(0, 140) : 'Biometric Passkey';

    // ON CONFLICT never changes the owner: a credential ID that belongs to another student is refused.
    const saved = await pool.query(
      `INSERT INTO user_passkeys (user_id, credential_id, public_key, counter, device_name, device_type, backed_up, transports)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (credential_id) DO UPDATE
       SET public_key = EXCLUDED.public_key, counter = EXCLUDED.counter, device_name = EXCLUDED.device_name,
           device_type = EXCLUDED.device_type, backed_up = EXCLUDED.backed_up, transports = EXCLUDED.transports, revoked_at = NULL
       WHERE user_passkeys.user_id = EXCLUDED.user_id
       RETURNING id, credential_id, device_name, device_type, backed_up, last_used_at, created_at`,
      [
        req.user.id,
        verifiedCred.id,
        Buffer.from(verifiedCred.publicKey).toString('base64url'),
        Number(verifiedCred.counter || 0),
        cleanDeviceName,
        credentialDeviceType || 'singleDevice',
        Boolean(credentialBackedUp),
        transportsOf(verifiedCred),
      ]
    );
    if (!saved.rows[0]) return res.status(409).json({ success: false, message: 'This passkey is already registered to another account.' });

    await audit(req, req.user, 'PASSKEY_REGISTERED', `Student enrolled passkey "${cleanDeviceName}"`);
    return res.status(201).json({ success: true, message: 'Biometric passkey enabled successfully!', passkey: saved.rows[0] });
  } catch (err) {
    console.error('[passkey] verifyRegistration error:', err);
    return res.status(500).json({ success: false, message: 'Could not save passkey right now. Please try again.' });
  }
};

// POST /api/auth/passkey/login/options  (public, rate-limited)
exports.createAuthenticationOptions = async (req, res) => {
  try {
    const rp = resolveRpContext(req);
    if (!rp) return res.status(400).json({ success: false, message: 'Passkeys require opening EduScholar over its official HTTPS link.' });

    // With an email, the prompt only offers that student's passkeys; without one, the phone picks.
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    let allowCredentials = [];
    if (email) {
      const creds = await pool.query(
        `SELECT p.credential_id, p.transports FROM user_passkeys p
         JOIN users u ON u.id = p.user_id
         WHERE LOWER(u.email) = $1 AND u.role = 'student' AND p.revoked_at IS NULL`,
        [email]
      );
      allowCredentials = creds.rows.map((row) => ({ id: row.credential_id, transports: transportsOf(row) }));
    }

    const options = await generateAuthenticationOptions({
      rpID: rp.rpID,
      timeout: 60000,
      userVerification: 'required',
      ...(allowCredentials.length > 0 ? { allowCredentials } : {}),
    });

    const challengeId = `pkauth_${crypto.randomBytes(18).toString('hex')}`;
    await pool.query(
      `INSERT INTO passkey_challenges (challenge_id, user_id, challenge, purpose, rp_id, expected_origin, expires_at)
       VALUES ($1, NULL, $2, 'authentication', $3, $4, $5)`,
      [challengeId, options.challenge, rp.rpID, rp.expectedOrigin, new Date(Date.now() + CHALLENGE_TTL_SECONDS * 1000)]
    );
    void cleanupExpiredChallenges();

    return res.json({ success: true, challengeId, options });
  } catch (err) {
    console.error('[passkey] createAuthenticationOptions error:', err);
    return res.status(500).json({ success: false, message: 'Could not start biometric sign-in right now. Please try again.' });
  }
};

// POST /api/auth/passkey/login/verify  (public, rate-limited)
exports.verifyAuthentication = async (req, res) => {
  try {
    const { challengeId, credential } = req.body || {};
    if (!challengeId || !credential || !credential.id) return res.status(400).json({ success: false, message: 'Invalid passkey sign-in request.' });

    const challengeRow = (await pool.query(
      `UPDATE passkey_challenges SET consumed = TRUE, consumed_at = NOW()
       WHERE challenge_id = $1 AND purpose = 'authentication' AND consumed = FALSE AND expires_at > NOW()
       RETURNING *`,
      [String(challengeId)]
    )).rows[0];
    if (!challengeRow) return res.status(400).json({ success: false, message: 'This biometric sign-in prompt expired. Please tap again.' });

    const record = (await pool.query(
      `SELECT p.id AS passkey_id, p.credential_id, p.public_key, p.counter, p.transports, p.device_name, u.*
       FROM user_passkeys p JOIN users u ON u.id = p.user_id
       WHERE p.credential_id = $1 AND p.revoked_at IS NULL LIMIT 1`,
      [String(credential.id)]
    )).rows[0];
    if (!record) {
      return res.status(401).json({ success: false, message: 'This passkey is no longer active. Please sign in with email and set up a new passkey in Settings.' });
    }
    if (record.role !== 'student') {
      return res.status(403).json({ success: false, message: 'This app is for EduScholar student accounts only.', webOnlyAccount: true });
    }
    if (BLOCKED_STATUSES.has(String(record.status || '').toLowerCase())) {
      return res.status(403).json({ success: false, message: 'Your student account is currently inactive. Please contact QCYDO Support.' });
    }

    let verification;
    try {
      verification = await verifyAuthenticationResponse({
        response: credential,
        expectedChallenge: challengeRow.challenge,
        expectedOrigin: challengeRow.expected_origin,
        expectedRPID: challengeRow.rp_id,
        requireUserVerification: true,
        credential: {
          id: record.credential_id,
          publicKey: new Uint8Array(Buffer.from(record.public_key, 'base64url')),
          counter: Number(record.counter || 0),
          transports: Array.isArray(record.transports) ? record.transports : undefined,
        },
      });
    } catch (verifyErr) {
      console.warn('[passkey] authentication verify failed:', verifyErr?.message || verifyErr);
      return res.status(401).json({ success: false, message: 'Biometric verification failed. Please try again or sign in with your email.' });
    }
    if (!verification.verified || !verification.authenticationInfo) {
      return res.status(401).json({ success: false, message: 'Biometric verification could not be confirmed.' });
    }

    const { newCounter, credentialDeviceType, credentialBackedUp } = verification.authenticationInfo;
    await pool.query(
      `UPDATE user_passkeys SET counter = $1, device_type = COALESCE($2, device_type), backed_up = COALESCE($3, backed_up), last_used_at = NOW()
       WHERE id = $4`,
      [Number(newCounter || 0), credentialDeviceType || null, Boolean(credentialBackedUp), record.passkey_id]
    );

    await audit(req, record, 'PASSKEY_LOGIN_SUCCESS', `Student signed in with passkey "${record.device_name}"`);
    return res.json({ success: true, token: generateToken(record), user: formatUserResponse(record), message: `Signed in with ${record.device_name}` });
  } catch (err) {
    console.error('[passkey] verifyAuthentication error:', err);
    return res.status(500).json({ success: false, message: 'Unable to complete biometric sign-in right now. Please try again.' });
  }
};

// GET /api/auth/passkey/list  (signed-in student)
exports.listMyPasskeys = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, credential_id, device_name, device_type, backed_up, last_used_at, created_at
       FROM user_passkeys WHERE user_id = $1 AND revoked_at IS NULL
       ORDER BY COALESCE(last_used_at, created_at) DESC`,
      [req.user.id]
    );
    return res.json({ success: true, passkeys: result.rows });
  } catch (err) {
    console.error('[passkey] listMyPasskeys error:', err);
    return res.status(500).json({ success: false, message: 'Could not load your saved passkeys right now.' });
  }
};

// DELETE /api/auth/passkey/:id  (signed-in student)
exports.revokePasskey = async (req, res) => {
  try {
    const passkeyId = Number(req.params.id);
    if (!Number.isInteger(passkeyId) || passkeyId <= 0) return res.status(400).json({ success: false, message: 'Invalid passkey ID.' });

    const result = await pool.query(
      `UPDATE user_passkeys SET revoked_at = NOW() WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL RETURNING id, device_name`,
      [passkeyId, req.user.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Passkey not found.' });

    await audit(req, req.user, 'PASSKEY_REVOKED', `Student removed passkey "${result.rows[0].device_name}"`);
    return res.json({ success: true, message: 'Passkey removed successfully.' });
  } catch (err) {
    console.error('[passkey] revokePasskey error:', err);
    return res.status(500).json({ success: false, message: 'Could not remove passkey right now.' });
  }
};

exports._internal = { isAllowedWebAuthnOrigin };
