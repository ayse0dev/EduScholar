const express = require('express');
const router = express.Router();

const REPO = (process.env.MOBILE_APP_REPO || 'tabanginarjay-sketch/EduScholar-Student-APK').trim();
const CACHE_MS = 10 * 60 * 1000;
const FALLBACK = {
  version: 'v1.5.1',
  name: 'EduScholar Student Mobile v1.5.1',
  publishedAt: '2026-12-10T23:51:28Z',
  fileName: 'EduScholar-Student-v1.5.1.apk',
  size: 34981234,
  notes: [
    'Fixed a crash right after signing in on Android 7 to 12 phones',
    'Works on older Android System WebView versions',
    'Updates directly over v1.5.0 without uninstalling',
  ],
  assetUrl: `https://github.com/${REPO}/releases/download/v1.5.1/EduScholar-Student-v1.5.1.apk`,
};

let cache = { at: 0, release: null };

function cleanNotes(body) {
  return String(body || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => /^[-*]\s+/.test(line))
    .map((line) => line.replace(/^[-*]\s+/, '').replace(/[\u0000-\u001f\u007f]/g, '').replace(/[*_`]/g, '').trim())
    .filter(Boolean)
    .slice(0, 6);
}

async function latestRelease() {
  if (cache.release && Date.now() - cache.at < CACHE_MS) return cache.release;
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'EduScholar-Portal' },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
    const data = await res.json();
    const apk = (data.assets || []).find((a) => /\.apk$/i.test(a.name));
    if (!apk) throw new Error('The latest release has no APK file');
    const notes = cleanNotes(data.body);
    cache = {
      at: Date.now(),
      release: {
        version: data.tag_name,
        name: data.name || data.tag_name,
        publishedAt: data.published_at,
        fileName: apk.name,
        size: apk.size,
        notes: notes.length ? notes : FALLBACK.notes,
        assetUrl: apk.browser_download_url,
      },
    };
    return cache.release;
  } catch (err) {
    console.warn('[mobile-app] Using the saved release info:', err.message);
    return cache.release || FALLBACK;
  }
}

router.get('/', async (req, res) => {
  const r = await latestRelease();
  res.set('Cache-Control', 'public, max-age=300');
  res.json({
    success: true,
    version: r.version,
    name: r.name,
    publishedAt: r.publishedAt,
    fileName: r.fileName,
    size: r.size,
    notes: r.notes,
    minAndroid: 'Android 7.0',
    downloadPath: '/mobile-app/download',
  });
});

router.get('/download', async (req, res) => {
  const r = await latestRelease();
  res.set('Cache-Control', 'no-store');
  res.redirect(302, r.assetUrl);
});

module.exports = router;
