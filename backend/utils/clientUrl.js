const PUBLIC_APP_URL = (process.env.CLIENT_URL || process.env.FRONTEND_URL || 'https://eduscholar-app.vercel.app').replace(/\/$/, '');

const isSafeClientUrl = (urlStr) => {
  try {
    const parsed = new URL(urlStr);
    if (!['http:', 'https:'].includes(parsed.protocol)) return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === '169.254.169.254' ||
      host === 'metadata.google.internal' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('172.16.') ||
      host === '0.0.0.0'
    ) {
      return false;
    }
    return true;
  } catch (_) {
    return false;
  }
};

const resolveClientUrl = (req) => {
  if (req?.body?.clientUrl && typeof req.body.clientUrl === 'string' && isSafeClientUrl(req.body.clientUrl)) {
    const rawUrl = req.body.clientUrl.replace(/\/$/, '');
    if (!rawUrl.includes('localhost') || process.env.NODE_ENV !== 'production') {
      return rawUrl;
    }
  }
  if (req?.headers && req.headers['x-forwarded-host']) {
    const proto = req.headers['x-forwarded-proto'] || 'https';
    return `${proto}://${req.headers['x-forwarded-host']}`.replace(/\/$/, '');
  }
  if (req?.headers?.origin && req.headers.origin !== 'null' && req.headers.origin.startsWith('http')) {
    return req.headers.origin.replace(/\/$/, '');
  }
  if (req?.headers?.referer) {
    try {
      const u = new URL(req.headers.referer);
      return u.origin.replace(/\/$/, '');
    } catch (_) {}
  }
  if (req?.headers?.host && !req.headers.host.includes('localhost:5000')) {
    const proto = req.secure || (req.headers && req.headers['x-forwarded-proto'] === 'https') ? 'https' : 'https';
    return `${proto}://${req.headers.host}`.replace(/\/$/, '');
  }
  if (process.env.CLIENT_URL) {
    return process.env.CLIENT_URL.replace(/\/$/, '');
  }
  if (process.env.FRONTEND_URL) {
    return process.env.FRONTEND_URL.replace(/\/$/, '');
  }
  if (process.env.RAILWAY_PUBLIC_DOMAIN) {
    return `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`;
  }
  if (process.env.RAILWAY_STATIC_URL) {
    return `https://${process.env.RAILWAY_STATIC_URL}`;
  }
  if (process.env.NODE_ENV === 'production') {
    return PUBLIC_APP_URL;
  }
  return 'http://localhost:5173';
};

module.exports = { PUBLIC_APP_URL, isSafeClientUrl, resolveClientUrl };
