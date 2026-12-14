// Phone push notifications for the student mobile app, sent through Firebase Cloud Messaging (FCM HTTP v1).
// Uses Node's built-in crypto and fetch, so there is no firebase-admin dependency to load on Vercel.
//
// Credentials (either one):
//   FIREBASE_SERVICE_ACCOUNT_JSON  the service account key file, as raw JSON or base64
//   FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY
// Without them, isFcmConfigured() is false and sending is skipped; in-app notifications are unaffected.
//
// Tables: device_push_tokens and notification_preferences, created by migrateMobileSupport in config/db.js.

const crypto = require('crypto');
const { pool } = require('../config/db');

const DEFAULT_PREFERENCES = {
  push_enabled: true,
  scholarship_updates: true,
  application_updates: true,
  document_reminders: true,
  announcements: true,
  support_messages: true,
  sound_enabled: true,
  vibration_enabled: true,
};
const PREFERENCE_KEYS = Object.keys(DEFAULT_PREFERENCES);

// Android notification channels the app creates, by notification category.
const CHANNEL_BY_PREFERENCE = {
  document_reminders: 'eduscholar_documents',
  support_messages: 'eduscholar_support',
  announcements: 'eduscholar_announcements',
  scholarship_updates: 'eduscholar_opportunities',
  application_updates: 'eduscholar_applications',
};

// Screens in the app a push may open.
const APP_ROUTES = [
  '/home', '/applications', '/tracker', '/vault', '/opportunities', '/scholar-id', '/notifications',
  '/announcements', '/messages', '/renewal', '/schedule', '/history', '/settings', '/profile',
];

// Sending for one request stops waiting after this long, so a slow FCM call cannot hold up the response.
const SEND_BUDGET_MS = 6000;
const DEDUP_WINDOW_MS = 60_000;
const recentPushes = new Map();

let cachedAccessToken = null;
let cachedAccessTokenExpiresAt = 0;

function parseServiceAccount() {
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (rawJson && rawJson.trim()) {
    try {
      const trimmed = rawJson.trim();
      const parsed = JSON.parse(trimmed.startsWith('{') ? trimmed : Buffer.from(trimmed, 'base64').toString('utf8'));
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        return {
          projectId: String(parsed.project_id),
          clientEmail: String(parsed.client_email),
          privateKey: String(parsed.private_key).replace(/\\n/g, '\n'),
        };
      }
    } catch (err) {
      console.warn('[pushService] FIREBASE_SERVICE_ACCOUNT_JSON could not be read:', err.message);
    }
  }
  const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env;
  if (FIREBASE_PROJECT_ID && FIREBASE_CLIENT_EMAIL && FIREBASE_PRIVATE_KEY) {
    return {
      projectId: FIREBASE_PROJECT_ID.trim(),
      clientEmail: FIREBASE_CLIENT_EMAIL.trim(),
      privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    };
  }
  return null;
}

const isFcmConfigured = () => Boolean(parseServiceAccount());

function normalizePreferences(row) {
  const prefs = { ...DEFAULT_PREFERENCES };
  if (row) for (const key of PREFERENCE_KEYS) prefs[key] = row[key] !== false;
  return prefs;
}

async function getUserNotificationPreferences(userId) {
  const res = await pool.query(
    `SELECT ${PREFERENCE_KEYS.join(', ')} FROM notification_preferences WHERE user_id = $1`,
    [userId]
  );
  return normalizePreferences(res.rows[0]);
}

// Saves only the boolean fields given; the rest keep their current value.
async function saveUserNotificationPreferences(userId, patch = {}) {
  const current = await getUserNotificationPreferences(userId);
  const next = { ...current };
  for (const key of PREFERENCE_KEYS) if (typeof patch[key] === 'boolean') next[key] = patch[key];

  await pool.query(
    `INSERT INTO notification_preferences (user_id, ${PREFERENCE_KEYS.join(', ')}, updated_at)
     VALUES ($1, ${PREFERENCE_KEYS.map((_, i) => `$${i + 2}`).join(', ')}, NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       ${PREFERENCE_KEYS.map((k) => `${k} = EXCLUDED.${k}`).join(', ')}, updated_at = NOW()`,
    [userId, ...PREFERENCE_KEYS.map((k) => next[k])]
  );
  return next;
}

// A token belongs to whichever student registered it last, so switching accounts on a phone moves it.
async function registerDeviceToken(userId, { token, platform = 'android', deviceId = null, deviceName = null }) {
  const cleanToken = String(token || '').trim();
  if (cleanToken.length < 20 || cleanToken.length > 4096) throw new Error('Invalid push registration token.');
  const cleanPlatform = ['android', 'ios', 'web'].includes(String(platform).toLowerCase()) ? String(platform).toLowerCase() : 'android';

  const result = await pool.query(
    `INSERT INTO device_push_tokens (user_id, token, platform, device_id, device_name, is_active, last_seen_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, true, NOW(), NOW())
     ON CONFLICT (token) DO UPDATE SET
       user_id = EXCLUDED.user_id,
       platform = EXCLUDED.platform,
       device_id = COALESCE(EXCLUDED.device_id, device_push_tokens.device_id),
       device_name = COALESCE(EXCLUDED.device_name, device_push_tokens.device_name),
       is_active = true, last_seen_at = NOW(), updated_at = NOW()
     RETURNING id, platform, device_id, device_name, is_active, updated_at`,
    [userId, cleanToken, cleanPlatform, deviceId ? String(deviceId).slice(0, 120) : null, deviceName ? String(deviceName).slice(0, 160) : null]
  );
  return result.rows[0];
}

// With a token, turns off that device; without one, turns off all of the student's devices (used on logout).
async function unregisterDeviceToken(userId, token) {
  const cleanToken = String(token || '').trim();
  const res = cleanToken
    ? await pool.query('UPDATE device_push_tokens SET is_active = false, updated_at = NOW() WHERE user_id = $1 AND token = $2', [userId, cleanToken])
    : await pool.query('UPDATE device_push_tokens SET is_active = false, updated_at = NOW() WHERE user_id = $1 AND is_active = true', [userId]);
  return res.rowCount || 0;
}

async function getActiveDeviceCount(userId) {
  const res = await pool.query('SELECT COUNT(*)::int AS count FROM device_push_tokens WHERE user_id = $1 AND is_active = true', [userId]);
  return res.rows[0].count;
}

// Which preference switch a notification falls under.
function classifyPreferenceKey(category, title = '') {
  const hay = `${category || ''} ${title || ''}`.toLowerCase();
  if (/(document|vault|resubmit|\bcor\b|\bcog\b|\btor\b|grades|id verification)/.test(hay)) return 'document_reminders';
  if (/(support|ticket|message|chat|reply|help desk)/.test(hay)) return 'support_messages';
  if (/(announce|advisory|memo|bulletin|calendar)/.test(hay)) return 'announcements';
  if (/(opportunit|bursary|work.?study|renewal|deadline|new scholarship)/.test(hay)) return 'scholarship_updates';
  return 'application_updates';
}

// The app screen a push opens: the notification's own link if it is an app screen, otherwise one matching its kind.
function resolveStudentRoute(link, category, title = '') {
  const rawLink = String(link || '').trim();
  if (rawLink && APP_ROUTES.some((r) => rawLink === r || rawLink.startsWith(`${r}?`))) return rawLink;
  const key = classifyPreferenceKey(category, title);
  if (key === 'document_reminders') return '/vault';
  if (key === 'support_messages') return '/messages';
  if (key === 'announcements') return '/announcements';
  if (key === 'scholarship_updates') return /renewal/i.test(`${category || ''} ${title || ''}`) ? '/renewal' : '/opportunities';
  return '/tracker';
}

// Lock-screen previews: hide emails and phone numbers, collapse whitespace, cap the length.
function sanitizePreviewText(raw, maxLen = 140) {
  const cleaned = String(raw || '')
    .replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, '[email hidden]')
    .replace(/\b09\d{9}\b|\+639\d{9}\b/g, '[number hidden]')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length <= maxLen ? cleaned : `${cleaned.slice(0, maxLen - 1)}…`;
}

const base64Url = (input) => Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

async function getFcmAccessToken(sa) {
  const now = Date.now();
  if (cachedAccessToken && cachedAccessTokenExpiresAt - 60_000 > now) return cachedAccessToken;

  const iat = Math.floor(now / 1000);
  const unsigned = `${base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${base64Url(JSON.stringify({
    iss: sa.clientEmail,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat,
    exp: iat + 3600,
  }))}`;
  const signature = crypto.createSign('RSA-SHA256').update(unsigned).sign(sa.privateKey, 'base64')
    .replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${signature}` }),
  });
  if (!resp.ok) throw new Error(`FCM OAuth token exchange failed (${resp.status}): ${(await resp.text().catch(() => '')).slice(0, 180)}`);
  const data = await resp.json();
  cachedAccessToken = data.access_token;
  cachedAccessTokenExpiresAt = now + Number(data.expires_in || 3600) * 1000;
  return cachedAccessToken;
}

function isDuplicatePush(key) {
  const now = Date.now();
  for (const [k, expires] of recentPushes) if (expires <= now) recentPushes.delete(k);
  if (recentPushes.has(key)) return true;
  recentPushes.set(key, now + DEDUP_WINDOW_MS);
  return false;
}

async function sendToTokens(sa, tokens, message) {
  const accessToken = await getFcmAccessToken(sa);
  const endpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(sa.projectId)}/messages:send`;
  let sent = 0;
  const stale = [];
  for (const row of tokens) {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: { ...message, token: row.token } }),
    });
    if (resp.ok) {
      sent += 1;
    } else {
      const err = await resp.json().catch(() => ({}));
      const code = err?.error?.details?.[0]?.errorCode || err?.error?.status || '';
      if (code === 'UNREGISTERED' || code === 'INVALID_ARGUMENT' || resp.status === 404) stale.push(row.id);
    }
  }
  if (stale.length) {
    await pool.query('UPDATE device_push_tokens SET is_active = false, updated_at = NOW() WHERE id = ANY($1::int[])', [stale]).catch(() => {});
  }
  return sent;
}

// Sends one push to every active device of a student, honouring their preferences.
async function sendPushToUser(userId, payload = {}) {
  try {
    const sa = parseServiceAccount();
    if (!sa) return { sent: 0, skippedReason: 'fcm_not_configured' };

    const title = sanitizePreviewText(payload.title || 'EduScholar update', 80);
    const body = sanitizePreviewText(payload.message || 'Open EduScholar to see your latest update.', 140);
    const category = String(payload.category || 'general');
    const route = resolveStudentRoute(payload.link, category, title);
    const prefKey = classifyPreferenceKey(category, title);
    const dedupKey = String(payload.dedupKey || `${userId}:${category}:${title}`);
    if (isDuplicatePush(dedupKey)) return { sent: 0, skippedReason: 'duplicate' };

    const prefs = await getUserNotificationPreferences(userId);
    if (!prefs.push_enabled) return { sent: 0, skippedReason: 'push_disabled' };
    if (!prefs[prefKey]) return { sent: 0, skippedReason: `category_disabled:${prefKey}` };

    const tokens = (await pool.query(
      'SELECT id, token FROM device_push_tokens WHERE user_id = $1 AND is_active = true ORDER BY last_seen_at DESC LIMIT 10',
      [userId]
    )).rows;
    if (!tokens.length) return { sent: 0, skippedReason: 'no_devices' };

    const channelId = CHANNEL_BY_PREFERENCE[prefKey];
    const sent = await sendToTokens(sa, tokens, {
      notification: { title, body },
      data: { route, category, notificationId: String(payload.notificationId || ''), dedupKey: dedupKey.slice(0, 80) },
      android: {
        priority: prefKey === 'application_updates' || prefKey === 'document_reminders' ? 'HIGH' : 'NORMAL',
        collapse_key: category.slice(0, 48),
        notification: {
          channel_id: channelId,
          color: '#1D4ED8',
          visibility: 'PRIVATE',
          default_sound: prefs.sound_enabled,
          default_vibrate_timings: prefs.vibration_enabled,
          notification_priority: 'PRIORITY_HIGH',
        },
      },
    });
    return { sent };
  } catch (err) {
    console.warn('[pushService] sendPushToUser:', err.message);
    return { sent: 0, error: err.message };
  }
}

// Sends pushes for notification rows that were just inserted (rows from RETURNING id, user_id, title,
// message, category, link). Only users with an active device are looked at, so a broadcast to every
// student costs one query when few have the app. Never throws, and returns within SEND_BUDGET_MS.
async function pushNotificationRows(rows) {
  try {
    const list = (Array.isArray(rows) ? rows : [rows]).filter((r) => r && r.user_id);
    if (!list.length || !isFcmConfigured()) return;

    const userIds = [...new Set(list.map((r) => Number(r.user_id)))];
    const withDevices = new Set((await pool.query(
      'SELECT DISTINCT user_id FROM device_push_tokens WHERE is_active = true AND user_id = ANY($1::int[])',
      [userIds]
    )).rows.map((r) => Number(r.user_id)));
    const targets = list.filter((r) => withDevices.has(Number(r.user_id)));
    if (!targets.length) return;

    const sends = targets.map((r) => sendPushToUser(r.user_id, {
      notificationId: r.id,
      title: r.title,
      message: r.message,
      category: r.category,
      link: r.link,
      dedupKey: r.id ? `notification:${r.id}` : undefined,
    }));
    let timer;
    await Promise.race([
      Promise.allSettled(sends),
      new Promise((resolve) => { timer = setTimeout(resolve, SEND_BUDGET_MS); }),
    ]);
    clearTimeout(timer);
  } catch (err) {
    console.warn('[pushService] pushNotificationRows:', err.message);
  }
}

module.exports = {
  DEFAULT_PREFERENCES,
  isFcmConfigured,
  getUserNotificationPreferences,
  saveUserNotificationPreferences,
  registerDeviceToken,
  unregisterDeviceToken,
  getActiveDeviceCount,
  classifyPreferenceKey,
  resolveStudentRoute,
  sanitizePreviewText,
  sendPushToUser,
  pushNotificationRows,
};
