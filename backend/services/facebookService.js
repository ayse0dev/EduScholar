const { PUBLIC_APP_URL } = require('../utils/clientUrl');

const GRAPH = (process.env.FACEBOOK_GRAPH_URL || 'https://graph.facebook.com/v21.0').replace(/\/$/, '');
const PAGE_ID = process.env.FACEBOOK_PAGE_ID || '';
const PAGE_TOKEN = process.env.FACEBOOK_PAGE_ACCESS_TOKEN || '';
const TIMEOUT_MS = 20000;

const isEnabled = () => Boolean(PAGE_ID && PAGE_TOKEN);

async function call(path, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${GRAPH}/${path}`, { method: 'POST', body, signal: controller.signal });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) {
      const err = new Error(data?.error?.message || `Facebook returned status ${res.status}`);
      err.code = 'FACEBOOK_ERROR';
      throw err;
    }
    return data.post_id || data.id || null;
  } catch (err) {
    if (err.name === 'AbortError') {
      const e = new Error('Facebook did not answer in time');
      e.code = 'FACEBOOK_ERROR';
      throw e;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function publish({ message, link, image, imageUrl }) {
  if (!isEnabled()) {
    const err = new Error('Facebook posting is not set up');
    err.code = 'FACEBOOK_DISABLED';
    throw err;
  }
  if (image && image.data) {
    const form = new FormData();
    form.append('access_token', PAGE_TOKEN);
    form.append('message', message);
    form.append('source', new Blob([image.data], { type: image.type || 'image/jpeg' }), 'photo');
    return call(`${PAGE_ID}/photos`, form);
  }
  if (imageUrl) {
    const form = new URLSearchParams({ access_token: PAGE_TOKEN, message, url: imageUrl });
    return call(`${PAGE_ID}/photos`, form);
  }
  const form = new URLSearchParams({ access_token: PAGE_TOKEN, message });
  if (link) form.append('link', link);
  return call(`${PAGE_ID}/feed`, form);
}

const absoluteUrl = (path) => (path && path.startsWith('/') ? `${PUBLIC_APP_URL}${path}` : path || null);

module.exports = { isEnabled, publish, absoluteUrl, PUBLIC_APP_URL };
