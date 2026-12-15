// GCash / Maya payout wallets for the student mobile app (ported from the APK repo).
//
// Students link one wallet from the app, either through the provider's own sign-in (OAuth + PKCE, which
// proves they own it) or by typing it in (always "pending" until a treasury officer verifies it).
// Money is not sent from here: releases stay in the treasury disbursement flow with its two-person rule.
// While one of the student's disbursements is approved or being sent, their wallet is locked.

const crypto = require('crypto');
const { pool } = require('../config/db');
const userModel = require('../models/userModel');
const wallets = require('../models/walletModel');
const walletCrypto = require('../services/walletCryptoService');
const providers = require('../services/walletProviderService');
const { matchStudentIdentity, MISMATCH_USER_MESSAGE } = require('../services/walletIdentityMatcher');
const { pushNotificationRows } = require('../services/pushNotificationService');

const PROVIDER_NAME = { gcash: 'GCash', maya: 'Maya' };
const LOCK_MESSAGE =
  'A scholarship payout to your wallet is being processed. Changing or unlinking your wallet needs scholarship office approval.';

function formatWallet(row) {
  if (!row) return null;
  return {
    id: row.id,
    studentId: row.user_id,
    applicationId: row.application_id,
    provider: row.provider,
    providerName: PROVIDER_NAME[row.provider] || row.provider,
    linkingMethod: row.linking_method,
    verificationStatus: row.verification_status,
    walletMobileMasked: row.wallet_mobile_masked,
    accountHolderMasked: row.account_holder_masked,
    identityMatchDetails: row.identity_match_details || {},
    consentGrantedAt: row.consent_granted_at,
    verifiedAt: row.verified_at,
    reviewNotes: row.review_notes || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const lockResponse = (d) =>
  d
    ? { locked: true, transactionReference: d.disbursement_id, status: d.status, amount: Number(d.amount), message: LOCK_MESSAGE }
    : { locked: false };

const encryptionMissing = (res) =>
  res.status(503).json({
    code: 'WALLET_ENCRYPTION_NOT_CONFIGURED',
    message: 'Payout wallets are not available yet. Please try again later or contact the scholarship office.',
  });

async function notifyStudent(userId, title, message) {
  try {
    const notice = await pool.query(
      `INSERT INTO notifications (user_id, title, message, type, is_read, category, link)
       VALUES ($1, $2, $3, 'info', false, 'payout_wallet', '/tracker')
       RETURNING id, user_id, title, message, category, link`,
      [userId, title, message]
    );
    await pushNotificationRows(notice.rows);
  } catch (err) {
    console.warn('[wallet] notify warning:', err.message);
  }
}

// ======================= student routes (requireStudent) =======================

// GET /api/wallets/providers
const getProviders = (req, res) =>
  res.json({
    providers: providers.getPublicProviderCapabilities(),
    privacyNotice:
      'EduScholar never asks for your GCash or Maya MPIN, password, or authentication OTP. Beneficiary details are encrypted at rest and used strictly to verify and disburse your scholarship allowance.',
  });

// GET /api/wallets/me
const getMyWallets = async (req, res) => {
  try {
    const [rows, moving, payouts] = await Promise.all([
      wallets.getUserWallets(req.user.id),
      wallets.findMoneyMovingDisbursement(req.user.id),
      wallets.getStudentPayouts(req.user.id),
    ]);
    const formatted = rows.map(formatWallet);
    const primaryWallet =
      formatted.find((w) => w.verificationStatus === 'verified') ||
      formatted.find((w) => w.verificationStatus === 'change_pending_review') ||
      formatted.find((w) => w.verificationStatus === 'pending') ||
      null;
    return res.json({ wallets: formatted, primaryWallet, activePayoutLock: lockResponse(moving), payouts });
  } catch (err) {
    console.error('[wallet] getMyWallets error:', err);
    return res.status(500).json({ message: 'Unable to load your payout wallet status right now.' });
  }
};

// POST /api/wallets/link/start
const startWalletLinking = async (req, res) => {
  try {
    const provider = String(req.body?.provider || '').toLowerCase().trim();
    if (!providers.VALID_PROVIDERS.has(provider)) {
      return res.status(400).json({ message: 'Select a supported wallet provider (GCash or Maya).' });
    }
    if (await wallets.findMoneyMovingDisbursement(req.user.id)) {
      return res.status(409).json({ code: 'ACTIVE_PAYOUT_LOCK', message: LOCK_MESSAGE });
    }
    const existing = await wallets.findActiveLinkingSession(req.user.id, provider);
    if (existing) {
      return res.status(409).json({
        code: 'DUPLICATE_LINKING_SESSION',
        sessionId: existing.session_id,
        message: 'A wallet linking session is already active for this provider. Complete or cancel it first.',
      });
    }

    const state = walletCrypto.generateOAuthState();
    const { codeVerifier, codeChallenge, codeChallengeMethod } = walletCrypto.generatePkcePair();
    let authInit;
    try {
      authInit = providers.buildAuthorizationUrl({ provider, state, codeChallenge, codeChallengeMethod, redirectUri: req.body?.redirectUri });
    } catch (cfgErr) {
      if (cfgErr.code === 'PROVIDER_NOT_CONFIGURED') {
        return res.status(424).json({ code: 'PROVIDER_NOT_CONFIGURED', provider, fallbackAvailable: true, message: cfgErr.message });
      }
      return res.status(400).json({ code: cfgErr.code || 'INVALID_CONFIG', message: cfgErr.message });
    }
    if (!walletCrypto.isEncryptionConfigured()) return encryptionMissing(res);

    const session = await wallets.createLinkingSession({
      sessionId: crypto.randomUUID(),
      userId: req.user.id,
      applicationId: Number(req.body?.applicationId) || null,
      provider,
      stateHash: walletCrypto.sha256Hex(state),
      pkceVerifierEncrypted: walletCrypto.encryptSecret(codeVerifier),
      redirectUri: authInit.redirectUri,
    });
    await wallets.audit({ actor: req.user, action: 'WALLET_LINK_STARTED', userId: req.user.id, provider, req });

    return res.status(201).json({
      sessionId: session.session_id,
      provider,
      environment: authInit.environment,
      authorizationUrl: authInit.authorizationUrl,
      state,
      expiresAt: session.expires_at,
    });
  } catch (err) {
    console.error('[wallet] startWalletLinking error:', err);
    return res.status(500).json({ message: 'Unable to start wallet linking session.' });
  }
};

const setSessionStatus = (sessionId, status) =>
  pool.query(`UPDATE wallet_linking_sessions SET status = $2 WHERE session_id = $1`, [sessionId, status]).catch(() => {});

// POST /api/wallets/link/callback
const completeWalletLinking = async (req, res) => {
  try {
    const userId = req.user.id;
    const provider = String(req.body?.provider || '').toLowerCase().trim();
    const state = String(req.body?.state || '').trim();
    const code = String(req.body?.code || '').trim();
    const errorParam = String(req.body?.error || '').trim();
    const redirectUri = req.body?.redirectUri ? String(req.body.redirectUri).trim() : undefined;

    if (!state) return res.status(400).json({ code: 'INVALID_STATE', message: 'Missing authorization state parameter.' });
    const session = await wallets.findLinkingSessionByStateHash(walletCrypto.sha256Hex(state));
    if (!session) {
      return res.status(400).json({ code: 'INVALID_STATE', message: 'Invalid or unrecognized wallet linking state. Please start linking again.' });
    }
    // The session must belong to the signed-in student (stops authorization-code substitution).
    if (Number(session.user_id) !== Number(userId)) {
      await wallets.audit({ actor: req.user, action: 'WALLET_LINK_OWNERSHIP_VIOLATION', userId, provider: session.provider, req });
      return res.status(403).json({ code: 'SESSION_OWNERSHIP_MISMATCH', message: 'This wallet linking session does not belong to your account.' });
    }
    if (provider && session.provider !== provider) {
      return res.status(400).json({ code: 'PROVIDER_MISMATCH', message: 'Authorization callback provider does not match the active linking session.' });
    }
    if (session.status !== 'created') {
      return res.status(409).json({ code: 'SESSION_ALREADY_USED', message: 'This wallet linking session has already been used or closed. Start a new session.' });
    }
    if (new Date(session.expires_at) <= new Date()) {
      await wallets.closeLinkingSession(session.session_id, 'expired');
      return res.status(400).json({ code: 'SESSION_EXPIRED', message: 'Your wallet linking session expired. Please try connecting again.' });
    }
    if (errorParam === 'access_denied' || errorParam === 'cancelled') {
      await wallets.closeLinkingSession(session.session_id, 'cancelled');
      return res.status(400).json({ code: 'USER_CANCELLED', message: 'Wallet linking was cancelled before authorization completed.' });
    }
    if (!code) {
      await wallets.closeLinkingSession(session.session_id, 'failed');
      return res.status(400).json({ code: 'INVALID_AUTHORIZATION_RESPONSE', message: 'Missing authorization code from wallet provider.' });
    }
    if (redirectUri && redirectUri !== session.redirect_uri) {
      await wallets.closeLinkingSession(session.session_id, 'failed');
      return res.status(400).json({ code: 'INVALID_REDIRECT_URI', message: 'Callback redirect URI does not match the linking session.' });
    }
    if (await wallets.findMoneyMovingDisbursement(userId)) {
      await wallets.closeLinkingSession(session.session_id, 'cancelled');
      return res.status(409).json({ code: 'ACTIVE_PAYOUT_LOCK', message: LOCK_MESSAGE });
    }

    // Claim the session before calling the provider, so two callbacks can never both link a wallet.
    const claimed = await wallets.closeLinkingSession(session.session_id, 'completed');
    if (!claimed) {
      return res.status(409).json({ code: 'SESSION_ALREADY_USED', message: 'This wallet linking session has already been used or closed. Start a new session.' });
    }

    let exchange;
    try {
      exchange = await providers.exchangeAuthorizationCode({
        provider: session.provider,
        code,
        codeVerifier: walletCrypto.decryptSecret(session.pkce_verifier_encrypted),
        redirectUri: session.redirect_uri,
      });
    } catch (exchangeErr) {
      await setSessionStatus(session.session_id, 'failed');
      await wallets.audit({ actor: req.user, action: 'WALLET_LINK_EXCHANGE_FAILED', userId, provider: session.provider, details: { code: exchangeErr.code || 'EXCHANGE_ERROR' }, req });
      return res.status(exchangeErr.statusCode || 400).json({
        code: exchangeErr.code || 'INVALID_AUTHORIZATION_RESPONSE',
        message: exchangeErr.message || 'Unable to verify authorization with wallet provider.',
      });
    }

    const profile = await userModel.findById(userId);
    if (!profile) {
      await setSessionStatus(session.session_id, 'failed');
      return res.status(404).json({ message: 'Verified student profile not found.' });
    }
    const identity = matchStudentIdentity(profile, exchange.identity);
    const mobile = walletCrypto.normalizePhMobile(exchange.identity.mobileNumber);
    const holder = exchange.identity.accountHolderName;

    if (!identity.matched) {
      await setSessionStatus(session.session_id, 'mismatch');
      // Kept for staff review only: never verified, and the student profile is never overwritten.
      await wallets.saveWalletRecord({
        userId,
        applicationId: session.application_id,
        provider: session.provider,
        linkingMethod: 'provider_oauth',
        verificationStatus: 'identity_mismatch',
        walletMobileEncrypted: mobile ? walletCrypto.encryptSecret(mobile) : null,
        walletMobileMasked: mobile ? walletCrypto.maskWalletMobile(mobile) : null,
        walletMobileHash: mobile ? walletCrypto.sha256Hex(mobile) : null,
        accountHolderEncrypted: walletCrypto.encryptSecret(holder),
        accountHolderMasked: walletCrypto.maskAccountHolder(holder),
        providerAccountId: exchange.providerAccountId,
        identityMatchDetails: { matched: false, discrepancies: identity.discrepancies, mobileStatus: identity.mobileStatus },
      });
      await wallets.audit({ actor: req.user, action: 'WALLET_LINK_IDENTITY_MISMATCH', userId, provider: session.provider, status: 'identity_mismatch', details: { discrepancies: identity.discrepancies }, req });
      return res.status(422).json({ code: 'IDENTITY_MISMATCH', message: MISMATCH_USER_MESSAGE, discrepancies: identity.discrepancies });
    }
    if (!mobile) {
      await setSessionStatus(session.session_id, 'failed');
      return res.status(422).json({ code: 'INVALID_BENEFICIARY_DATA', message: 'Wallet provider did not return a valid Philippine mobile wallet number.' });
    }

    const saved = await wallets.saveWalletRecord({
      userId,
      applicationId: session.application_id,
      provider: session.provider,
      linkingMethod: 'provider_oauth',
      verificationStatus: 'verified',
      walletMobileEncrypted: walletCrypto.encryptSecret(mobile),
      walletMobileMasked: walletCrypto.maskWalletMobile(mobile),
      walletMobileHash: walletCrypto.sha256Hex(mobile),
      accountHolderEncrypted: walletCrypto.encryptSecret(holder),
      accountHolderMasked: walletCrypto.maskAccountHolder(holder),
      providerAccountId: exchange.providerAccountId,
      providerAccessTokenEncrypted: walletCrypto.encryptSecret(exchange.accessToken),
      providerRefreshTokenEncrypted: walletCrypto.encryptSecret(exchange.refreshToken),
      identityMatchDetails: { matched: true, confidence: identity.confidence, mobileStatus: identity.mobileStatus, kycVerified: exchange.identity.kycVerified },
    });
    await wallets.audit({ actor: req.user, action: 'WALLET_LINKED_AND_VERIFIED', userId, walletId: saved.id, provider: session.provider, status: 'verified', details: { mobileMasked: saved.wallet_mobile_masked }, req });

    return res.json({ status: 'linked', wallet: formatWallet(saved) });
  } catch (err) {
    console.error('[wallet] completeWalletLinking error:', err);
    if (err.code === 'WALLET_ENCRYPTION_NOT_CONFIGURED') return encryptionMissing(res);
    return res.status(500).json({ message: 'Unable to complete wallet linking.' });
  }
};

// POST /api/wallets/link/cancel
const cancelWalletLinking = async (req, res) => {
  try {
    const provider = req.body?.provider ? String(req.body.provider).toLowerCase().trim() : null;
    await wallets.cancelActiveLinkingSessions(req.user.id, provider);
    return res.json({ cancelled: true });
  } catch (err) {
    console.error('[wallet] cancelWalletLinking error:', err);
    return res.status(500).json({ message: 'Unable to cancel wallet linking session.' });
  }
};

// POST /api/wallets/fallback/submit  (typed in by the student: always "pending" until staff verify it)
const submitFallbackBeneficiary = async (req, res) => {
  try {
    const body = req.body || {};
    if (body.pin || body.mpin || body.password || body.otp) {
      return res.status(400).json({ code: 'FORBIDDEN_CREDENTIAL_FIELDS', message: 'EduScholar never collects wallet PINs, passwords, or authentication OTPs.' });
    }
    const provider = String(body.provider || '').toLowerCase().trim();
    const holder = String(body.accountHolderName || '').trim().replace(/\s+/g, ' ').slice(0, 150);
    const mobile = walletCrypto.normalizePhMobile(body.mobileNumber);

    if (!providers.VALID_PROVIDERS.has(provider)) return res.status(400).json({ code: 'INVALID_BENEFICIARY_DATA', message: 'Select GCash or Maya.' });
    if (holder.length < 3 || !/[a-zA-Z]{2,}/.test(holder)) {
      return res.status(400).json({ code: 'INVALID_BENEFICIARY_DATA', message: 'Enter the full registered account holder name on your wallet.' });
    }
    if (!mobile) return res.status(400).json({ code: 'INVALID_BENEFICIARY_DATA', message: 'Enter a valid 11-digit Philippine mobile number starting with 09.' });
    if (await wallets.findMoneyMovingDisbursement(req.user.id)) {
      return res.status(409).json({ code: 'ACTIVE_PAYOUT_LOCK', message: LOCK_MESSAGE });
    }
    if (!walletCrypto.isEncryptionConfigured()) return encryptionMissing(res);

    const profile = await userModel.findById(req.user.id);
    const identity = profile
      ? matchStudentIdentity(profile, { accountHolderName: holder, mobileNumber: mobile })
      : { matched: false, discrepancies: ['Student profile unavailable'] };
    if (!identity.matched) {
      await wallets.audit({ actor: req.user, action: 'WALLET_FALLBACK_IDENTITY_MISMATCH', userId: req.user.id, provider, details: { discrepancies: identity.discrepancies }, req });
      return res.status(422).json({ code: 'IDENTITY_MISMATCH', message: MISMATCH_USER_MESSAGE, discrepancies: identity.discrepancies });
    }

    const saved = await wallets.saveWalletRecord({
      userId: req.user.id,
      applicationId: Number(body.applicationId) || null,
      provider,
      linkingMethod: 'manual_fallback',
      verificationStatus: 'pending',
      walletMobileEncrypted: walletCrypto.encryptSecret(mobile),
      walletMobileMasked: walletCrypto.maskWalletMobile(mobile),
      walletMobileHash: walletCrypto.sha256Hex(mobile),
      accountHolderEncrypted: walletCrypto.encryptSecret(holder),
      accountHolderMasked: walletCrypto.maskAccountHolder(holder),
      identityMatchDetails: { namePreCheckMatched: true, requiresProviderOrStaffVerification: true, mobileStatus: identity.mobileStatus },
    });
    await wallets.audit({ actor: req.user, action: 'WALLET_FALLBACK_SUBMITTED', userId: req.user.id, walletId: saved.id, provider, status: 'pending', details: { mobileMasked: saved.wallet_mobile_masked }, req });

    return res.status(201).json({
      verificationStatus: 'pending',
      message: 'Beneficiary details submitted for verification. Your wallet will remain Pending Verification until the scholarship office verifies it.',
      wallet: formatWallet(saved),
    });
  } catch (err) {
    console.error('[wallet] submitFallbackBeneficiary error:', err);
    if (err.code === 'WALLET_ENCRYPTION_NOT_CONFIGURED') return encryptionMissing(res);
    return res.status(500).json({ message: 'Unable to save beneficiary wallet details.' });
  }
};

// POST /api/wallets/:walletId/unlink
const unlinkMyWallet = async (req, res) => {
  try {
    const walletId = Number(req.params.walletId);
    const wallet = Number.isInteger(walletId) ? await wallets.getWalletById(walletId) : null;
    // Someone else's wallet looks exactly like a missing one.
    if (!wallet || Number(wallet.user_id) !== Number(req.user.id) || wallet.verification_status === 'unlinked') {
      return res.status(404).json({ message: 'Wallet record not found.' });
    }

    const moving = await wallets.findMoneyMovingDisbursement(req.user.id);
    if (moving && ['verified', 'change_pending_review'].includes(wallet.verification_status)) {
      const flagged = wallet.verification_status === 'verified' ? await wallets.flagWalletChangePendingReview(walletId, req.user.id) : wallet;
      await wallets.audit({ actor: req.user, action: 'WALLET_CHANGE_REQUESTED_DURING_PAYOUT', userId: req.user.id, walletId, provider: wallet.provider, status: 'change_pending_review', details: { disbursementId: moving.disbursement_id }, req });
      return res.status(409).json({
        code: 'STAFF_APPROVAL_REQUIRED',
        message: 'A payout is being sent to this wallet. Your change request has been sent to the scholarship office for approval.',
        wallet: formatWallet(flagged),
      });
    }

    const updated = await wallets.unlinkWallet(walletId, req.user.id);
    await wallets.audit({ actor: req.user, action: 'WALLET_UNLINKED', userId: req.user.id, walletId, provider: wallet.provider, status: 'unlinked', req });
    return res.json({ unlinked: true, wallet: formatWallet(updated) });
  } catch (err) {
    console.error('[wallet] unlinkMyWallet error:', err);
    return res.status(500).json({ message: 'Unable to unlink payout wallet.' });
  }
};

// ======================= treasury / admin routes (web only) =======================

// GET /api/wallets/review?status=pending|change_pending_review|all
const listForReview = async (req, res) => {
  try {
    const allowed = ['pending', 'change_pending_review', 'all'];
    const status = allowed.includes(req.query.status) ? req.query.status : null;
    const rows = await wallets.listWalletsForReview(status);
    return res.json({ wallets: rows.map((r) => ({ ...formatWallet(r), studentName: r.student_name, studentEmail: r.student_email, schoolStudentId: r.school_student_id })) });
  } catch (err) {
    console.error('[wallet] listForReview error:', err);
    return res.status(500).json({ message: 'Unable to load wallets for review.' });
  }
};

// POST /api/wallets/:walletId/review  { decision, notes }
//   pending wallet:             decision 'verify' or 'reject'
//   change_pending_review:      decision 'approve' (unlink it) or 'reject' (keep it verified)
const reviewWallet = async (req, res) => {
  try {
    const walletId = Number(req.params.walletId);
    const decision = String(req.body?.decision || '').toLowerCase();
    const notes = String(req.body?.notes || '').trim().slice(0, 500) || null;
    const wallet = Number.isInteger(walletId) ? await wallets.getWalletById(walletId) : null;
    if (!wallet) return res.status(404).json({ message: 'Wallet record not found.' });

    const name = PROVIDER_NAME[wallet.provider];
    let plan = null;
    if (wallet.verification_status === 'pending' && decision === 'verify') {
      plan = { fromStatuses: ['pending'], toStatus: 'verified', title: `${name} wallet verified`, message: `Your ${name} wallet ${wallet.wallet_mobile_masked} was verified. Scholarship payouts will be sent there.` };
    } else if (wallet.verification_status === 'pending' && decision === 'reject') {
      plan = { fromStatuses: ['pending'], toStatus: 'identity_mismatch', title: `${name} wallet not verified`, message: `The scholarship office could not verify your ${name} wallet ${wallet.wallet_mobile_masked}.${notes ? ` Reason: ${notes}` : ''} Please link a wallet registered in your own name.` };
    } else if (wallet.verification_status === 'change_pending_review' && decision === 'approve') {
      if (await wallets.findMoneyMovingDisbursement(wallet.user_id)) {
        return res.status(409).json({ code: 'ACTIVE_PAYOUT_LOCK', message: 'A payout to this wallet is still being processed. Release or hold it before approving the change.' });
      }
      plan = { fromStatuses: ['change_pending_review'], toStatus: 'unlinked', unlink: true, title: `${name} wallet removed`, message: `Your request to change your ${name} wallet was approved. You can now link a new wallet in the app.` };
    } else if (wallet.verification_status === 'change_pending_review' && decision === 'reject') {
      plan = { fromStatuses: ['change_pending_review'], toStatus: 'verified', title: `${name} wallet change declined`, message: `Your request to change your ${name} wallet was declined.${notes ? ` Reason: ${notes}` : ''} Payouts will still be sent to ${wallet.wallet_mobile_masked}.` };
    }
    if (!plan) {
      return res.status(409).json({ code: 'INVALID_REVIEW', message: `A wallet that is "${wallet.verification_status}" cannot be given the decision "${decision || 'none'}".` });
    }

    const updated = await wallets.setWalletReview(walletId, { ...plan, reviewerId: req.user.id, notes });
    if (!updated) return res.status(409).json({ code: 'ALREADY_REVIEWED', message: 'This wallet was already reviewed by someone else.' });

    await wallets.audit({ actor: req.user, action: `WALLET_REVIEW_${decision.toUpperCase()}`, userId: wallet.user_id, walletId, provider: wallet.provider, status: plan.toStatus, details: { from: wallet.verification_status, notes }, req });
    await notifyStudent(wallet.user_id, plan.title, plan.message);
    return res.json({ wallet: formatWallet(updated) });
  } catch (err) {
    console.error('[wallet] reviewWallet error:', err);
    return res.status(500).json({ message: 'Unable to review this wallet.' });
  }
};

// GET /api/wallets/:walletId/details  (full number and name; every view is audited)
// Allowed while the wallet is under review, or when it is verified and a payout to this student is approved.
const revealWalletDetails = async (req, res) => {
  try {
    const walletId = Number(req.params.walletId);
    const wallet = Number.isInteger(walletId) ? await wallets.getWalletById(walletId) : null;
    if (!wallet || wallet.verification_status === 'unlinked') return res.status(404).json({ message: 'Wallet record not found.' });

    const underReview = ['pending', 'change_pending_review'].includes(wallet.verification_status);
    const moving = await wallets.findMoneyMovingDisbursement(wallet.user_id);
    const payingOut = wallet.verification_status === 'verified' && Boolean(moving);
    if (!underReview && !payingOut) {
      return res.status(409).json({
        code: 'NO_REASON_TO_VIEW',
        message: 'Full wallet details are only shown while the wallet is under review or a payout to this student has been approved.',
      });
    }
    if (!walletCrypto.isEncryptionConfigured()) return encryptionMissing(res);

    const details = {
      walletId: wallet.id,
      provider: wallet.provider,
      providerName: PROVIDER_NAME[wallet.provider],
      verificationStatus: wallet.verification_status,
      linkingMethod: wallet.linking_method,
      walletMobile: walletCrypto.decryptSecret(wallet.wallet_mobile_encrypted),
      accountHolderName: walletCrypto.decryptSecret(wallet.account_holder_encrypted),
      disbursementId: moving ? moving.disbursement_id : null,
    };
    await wallets.audit({ actor: req.user, action: 'WALLET_DETAILS_VIEWED', userId: wallet.user_id, walletId, provider: wallet.provider, status: wallet.verification_status, details: { reason: payingOut ? `payout ${moving.disbursement_id}` : 'review' }, req });
    res.set('Cache-Control', 'no-store');
    return res.json(details);
  } catch (err) {
    console.error('[wallet] revealWalletDetails error:', err);
    return res.status(500).json({ message: 'Unable to load wallet details.' });
  }
};

module.exports = {
  getProviders,
  getMyWallets,
  startWalletLinking,
  completeWalletLinking,
  cancelWalletLinking,
  submitFallbackBeneficiary,
  unlinkMyWallet,
  listForReview,
  reviewWallet,
  revealWalletDetails,
};
