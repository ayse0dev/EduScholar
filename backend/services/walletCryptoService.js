// Encryption and masking for student payout wallets (ported from the APK repo).
// Wallet numbers, account-holder names, provider tokens and PKCE verifiers are stored AES-256-GCM encrypted.
const crypto = require('crypto');

const ALGO = 'aes-256-gcm';
const IV_BYTES = 12;
const AUTH_TAG_BYTES = 16;

const isDeployed = () => Boolean(process.env.VERCEL) || process.env.NODE_ENV === 'production';

// The deployed server needs its own WALLET_ENCRYPTION_KEY (32+ characters). Local development falls back to
// a key derived from JWT_SECRET so the feature works without extra setup.
function isEncryptionConfigured() {
  const raw = String(process.env.WALLET_ENCRYPTION_KEY || '').trim();
  return raw.length >= 32 || !isDeployed();
}

function getEncryptionKey() {
  const raw = String(process.env.WALLET_ENCRYPTION_KEY || '').trim();
  if (raw.length >= 32) return crypto.createHash('sha256').update(raw).digest();
  if (isDeployed()) {
    const err = new Error('WALLET_ENCRYPTION_KEY (32+ characters) must be set on the server before wallets can be saved.');
    err.code = 'WALLET_ENCRYPTION_NOT_CONFIGURED';
    throw err;
  }
  return crypto.createHash('sha256').update(`wallet_enc:${process.env.JWT_SECRET || 'eduscholar-local-dev'}`).digest();
}

function encryptSecret(plaintext) {
  if (plaintext === null || plaintext === undefined || plaintext === '') return null;
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  const enc = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), enc]).toString('base64');
}

function decryptSecret(encoded) {
  if (!encoded) return null;
  const buf = Buffer.from(String(encoded), 'base64');
  if (buf.length < IV_BYTES + AUTH_TAG_BYTES + 1) throw new Error('Invalid encrypted payload');
  const decipher = crypto.createDecipheriv(ALGO, getEncryptionKey(), buf.subarray(0, IV_BYTES));
  decipher.setAuthTag(buf.subarray(IV_BYTES, IV_BYTES + AUTH_TAG_BYTES));
  return Buffer.concat([decipher.update(buf.subarray(IV_BYTES + AUTH_TAG_BYTES)), decipher.final()]).toString('utf8');
}

const sha256Hex = (value) => crypto.createHash('sha256').update(String(value || '')).digest('hex');

const generateOAuthState = () => crypto.randomBytes(32).toString('base64url');

function generatePkcePair() {
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
  return { codeVerifier, codeChallenge, codeChallengeMethod: 'S256' };
}

// Accepts 09XXXXXXXXX, 9XXXXXXXXX, 639XXXXXXXXX and +63 9XX XXX XXXX; returns 09XXXXXXXXX or ''.
function normalizePhMobile(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('63') && digits.length === 12 && digits[2] === '9') return `0${digits.slice(2)}`;
  if (digits.length === 10 && digits.startsWith('9')) return `0${digits}`;
  if (digits.length === 11 && digits.startsWith('09')) return digits;
  return '';
}

function maskWalletMobile(raw) {
  const normalized = normalizePhMobile(raw);
  if (!normalized) return '09•••••••••';
  return `${normalized.slice(0, 2)}••••••${normalized.slice(-4)}`;
}

function maskAccountHolder(rawName) {
  const clean = String(rawName || '').trim().replace(/\s+/g, ' ');
  if (!clean) return '••••';
  return clean
    .split(' ')
    .map((part) => (part.length <= 1 ? `${part}•••` : `${part[0].toUpperCase()}•••`))
    .join(' ');
}

module.exports = {
  isEncryptionConfigured,
  encryptSecret,
  decryptSecret,
  sha256Hex,
  generateOAuthState,
  generatePkcePair,
  normalizePhMobile,
  maskWalletMobile,
  maskAccountHolder,
};
