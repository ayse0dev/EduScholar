// Student payout wallets (GCash / Maya), ported from the APK repo and fitted to this backend:
// - wallets belong to users.id (user_id), since student_id here is the school ID text
// - the "money is moving" lock reads the existing disbursements table instead of a separate payouts table
// - audit entries go to the shared audit_logs table (entity_type 'wallet')
const { pool } = require('../config/db');

// A disbursement in one of these states has been approved and is being sent, so the wallet must not change.
const MONEY_MOVING_STATUSES = ['SCHEDULED', 'PROCESSING'];
const ACTIVE_WALLET_STATUSES = ['verified', 'pending', 'change_pending_review'];

const WALLET_COLUMNS = `id, user_id, application_id, provider, linking_method, verification_status,
  wallet_mobile_masked, account_holder_masked, identity_match_details, consent_granted_at, verified_at,
  reviewed_by, reviewed_at, review_notes, created_at, updated_at`;

// newState is short (VARCHAR 100): it holds the wallet status; everything else goes in the rationale text.
async function audit({ actor, action, userId, walletId = null, provider = null, status = null, details = {}, req = null }) {
  try {
    await require('./auditLogModel').recordAuditLog({
      actorId: actor?.email || String(actor?.id || 'system'),
      actorRole: actor?.role || 'system',
      action,
      newState: status ? String(status).slice(0, 100) : null,
      entityType: 'wallet',
      entityId: String(userId),
      rationale: JSON.stringify({ walletId, provider, ...details }),
      ipAddress: req ? req.ip || req.headers['x-forwarded-for'] : null,
      userAgent: req ? req.headers['user-agent'] : null,
    });
  } catch (err) {
    console.warn('[walletModel] audit warning:', err.message);
  }
}

async function findActiveLinkingSession(userId, provider) {
  const res = await pool.query(
    `SELECT * FROM wallet_linking_sessions
     WHERE user_id = $1 AND provider = $2 AND status = 'created' AND expires_at > NOW()
     ORDER BY created_at DESC LIMIT 1`,
    [userId, provider]
  );
  return res.rows[0] || null;
}

async function createLinkingSession({ sessionId, userId, applicationId = null, provider, stateHash, pkceVerifierEncrypted, redirectUri, ttlSeconds = 600 }) {
  const res = await pool.query(
    `INSERT INTO wallet_linking_sessions
      (session_id, user_id, application_id, provider, state_hash, pkce_verifier_encrypted, redirect_uri, status, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'created', NOW() + ($8 * INTERVAL '1 second'))
     RETURNING *`,
    [sessionId, userId, applicationId, provider, stateHash, pkceVerifierEncrypted, redirectUri, Number(ttlSeconds)]
  );
  return res.rows[0];
}

async function findLinkingSessionByStateHash(stateHash) {
  const res = await pool.query(`SELECT * FROM wallet_linking_sessions WHERE state_hash = $1 LIMIT 1`, [stateHash]);
  return res.rows[0] || null;
}

// Closes an open session. Returns null if it was already closed, so a callback can only ever be used once.
async function closeLinkingSession(sessionId, status) {
  const res = await pool.query(
    `UPDATE wallet_linking_sessions SET status = $2, consumed_at = NOW()
     WHERE session_id = $1 AND status = 'created'
     RETURNING *`,
    [sessionId, status]
  );
  return res.rows[0] || null;
}

async function cancelActiveLinkingSessions(userId, provider = null) {
  await pool.query(
    `UPDATE wallet_linking_sessions SET status = 'cancelled', consumed_at = NOW()
     WHERE user_id = $1 AND status = 'created' AND ($2::text IS NULL OR provider = $2)`,
    [userId, provider]
  );
}

async function getUserWallets(userId) {
  const res = await pool.query(
    `SELECT ${WALLET_COLUMNS} FROM student_payout_wallets
     WHERE user_id = $1 AND verification_status <> 'unlinked'
     ORDER BY updated_at DESC`,
    [userId]
  );
  return res.rows;
}

async function getWalletById(walletId) {
  const res = await pool.query(`SELECT * FROM student_payout_wallets WHERE id = $1 LIMIT 1`, [walletId]);
  return res.rows[0] || null;
}

// Saves a newly linked wallet. A student has one active wallet at a time: the previous one is unlinked in the
// same transaction. A manually entered wallet can never be saved as verified.
async function saveWalletRecord(w) {
  const status = w.linkingMethod === 'manual_fallback' && w.verificationStatus === 'verified' ? 'pending' : w.verificationStatus;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (ACTIVE_WALLET_STATUSES.includes(status)) {
      await client.query(
        `UPDATE student_payout_wallets
         SET verification_status = 'unlinked', unlinked_at = NOW(), updated_at = NOW(),
             provider_access_token_encrypted = NULL, provider_refresh_token_encrypted = NULL
         WHERE user_id = $1 AND verification_status = ANY($2::text[])`,
        [w.userId, ACTIVE_WALLET_STATUSES]
      );
    }
    const res = await client.query(
      `INSERT INTO student_payout_wallets
        (user_id, application_id, provider, linking_method, verification_status,
         wallet_mobile_encrypted, wallet_mobile_masked, wallet_mobile_hash,
         account_holder_encrypted, account_holder_masked, provider_account_id,
         provider_access_token_encrypted, provider_refresh_token_encrypted,
         identity_match_details, consent_granted_at, verified_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb,NOW(),$15)
       RETURNING ${WALLET_COLUMNS}`,
      [
        w.userId,
        w.applicationId || null,
        w.provider,
        w.linkingMethod,
        status,
        w.walletMobileEncrypted || null,
        w.walletMobileMasked || null,
        w.walletMobileHash || null,
        w.accountHolderEncrypted || null,
        w.accountHolderMasked || null,
        w.providerAccountId || null,
        w.providerAccessTokenEncrypted || null,
        w.providerRefreshTokenEncrypted || null,
        JSON.stringify(w.identityMatchDetails || {}),
        status === 'verified' ? new Date() : null,
      ]
    );
    await client.query('COMMIT');
    return res.rows[0];
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

async function unlinkWallet(walletId, userId) {
  const res = await pool.query(
    `UPDATE student_payout_wallets
     SET verification_status = 'unlinked', unlinked_at = NOW(), updated_at = NOW(),
         provider_access_token_encrypted = NULL, provider_refresh_token_encrypted = NULL
     WHERE id = $1 AND user_id = $2 AND verification_status <> 'unlinked'
     RETURNING ${WALLET_COLUMNS}`,
    [walletId, userId]
  );
  return res.rows[0] || null;
}

async function flagWalletChangePendingReview(walletId, userId) {
  const res = await pool.query(
    `UPDATE student_payout_wallets SET verification_status = 'change_pending_review', updated_at = NOW()
     WHERE id = $1 AND user_id = $2 AND verification_status = 'verified'
     RETURNING ${WALLET_COLUMNS}`,
    [walletId, userId]
  );
  return res.rows[0] || null;
}

// The disbursement currently being sent to this student, if any.
async function findMoneyMovingDisbursement(userId) {
  const res = await pool.query(
    `SELECT disbursement_id, status, amount, type, term FROM disbursements
     WHERE user_id = $1 AND status = ANY($2::text[])
     ORDER BY id DESC LIMIT 1`,
    [userId, MONEY_MOVING_STATUSES]
  );
  return res.rows[0] || null;
}

// The student's disbursements, in the shape the app's payout list expects.
const PAYOUT_STATUS_LABEL = {
  PENDING: 'Pending Approval',
  ON_HOLD: 'Pending Approval',
  ELIGIBLE: 'Pending Approval',
  SCHEDULED: 'Awaiting Processing',
  PROCESSING: 'Processing',
  RELEASED: 'Successful',
  RECONCILED: 'Successful',
  CANCELLED: 'Failed',
};
async function getStudentPayouts(userId) {
  const res = await pool.query(
    `SELECT disbursement_id, application_id, amount, currency, status, bank_reference, initiated_at, released_at
     FROM disbursements WHERE user_id = $1 ORDER BY id DESC LIMIT 50`,
    [userId]
  );
  return res.rows.map((d) => ({
    transaction_reference: d.disbursement_id,
    application_id: d.application_id,
    provider: null,
    amount: Number(d.amount),
    currency: d.currency || 'PHP',
    status: PAYOUT_STATUS_LABEL[d.status] || 'Pending Approval',
    provider_transaction_reference: d.bank_reference || null,
    initiated_at: d.initiated_at,
    completed_at: d.released_at,
    failure_reason: d.status === 'CANCELLED' ? 'Cancelled by the scholarship office' : null,
  }));
}

// ---- staff review (treasury / admin, web only)

async function listWalletsForReview(status) {
  const statuses = status && status !== 'all' ? [status] : ['pending', 'change_pending_review'];
  const res = await pool.query(
    `SELECT w.id, w.user_id, w.provider, w.linking_method, w.verification_status, w.wallet_mobile_masked,
            w.account_holder_masked, w.identity_match_details, w.created_at, w.updated_at,
            u.name AS student_name, u.email AS student_email, u.student_id AS school_student_id
     FROM student_payout_wallets w JOIN users u ON u.id = w.user_id
     WHERE w.verification_status = ANY($1::text[])
     ORDER BY w.updated_at ASC LIMIT 500`,
    [statuses]
  );
  return res.rows;
}

async function setWalletReview(walletId, { fromStatuses, toStatus, reviewerId, notes, unlink = false }) {
  const res = await pool.query(
    `UPDATE student_payout_wallets
     SET verification_status = $2::varchar,
         verified_at = CASE WHEN $2::varchar = 'verified' THEN COALESCE(verified_at, NOW()) ELSE verified_at END,
         unlinked_at = CASE WHEN $6::boolean THEN NOW() ELSE unlinked_at END,
         provider_access_token_encrypted = CASE WHEN $6::boolean THEN NULL ELSE provider_access_token_encrypted END,
         provider_refresh_token_encrypted = CASE WHEN $6::boolean THEN NULL ELSE provider_refresh_token_encrypted END,
         reviewed_by = $3, reviewed_at = NOW(), review_notes = $4, updated_at = NOW()
     WHERE id = $1 AND verification_status = ANY($5::text[])
     RETURNING *`,
    [walletId, toStatus, String(reviewerId), notes || null, fromStatuses, unlink]
  );
  return res.rows[0] || null;
}

async function getVerifiedWalletForUser(userId) {
  const res = await pool.query(
    `SELECT * FROM student_payout_wallets
     WHERE user_id = $1 AND verification_status IN ('verified', 'change_pending_review')
     ORDER BY updated_at DESC LIMIT 1`,
    [userId]
  );
  return res.rows[0] || null;
}

module.exports = {
  MONEY_MOVING_STATUSES,
  WALLET_COLUMNS,
  audit,
  findActiveLinkingSession,
  createLinkingSession,
  findLinkingSessionByStateHash,
  closeLinkingSession,
  cancelActiveLinkingSessions,
  getUserWallets,
  getWalletById,
  saveWalletRecord,
  unlinkWallet,
  flagWalletChangePendingReview,
  findMoneyMovingDisbursement,
  getStudentPayouts,
  listWalletsForReview,
  setWalletReview,
  getVerifiedWalletForUser,
};
