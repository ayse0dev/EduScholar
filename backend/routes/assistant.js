const express = require('express');
const assistantService = require('../services/assistantService');

const router = express.Router();

const WINDOW_MS = 60 * 1000;
const MAX_PER_WINDOW = 15;
const MAX_MESSAGE_CHARS = 500;
const MAX_HISTORY = 10;
const hits = new Map();

function assistantLimiter(req, res, next) {
  const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const record = hits.get(ip);
  if (!record || now > record.resetAt) {
    hits.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    if (hits.size > 5000) {
      for (const [key, value] of hits) if (now > value.resetAt) hits.delete(key);
    }
    return next();
  }
  record.count += 1;
  if (record.count > MAX_PER_WINDOW) {
    return res.status(429).json({
      success: false,
      code: 'RATE_LIMITED',
      message: 'Too many questions in a short time. Please wait a minute and try again.',
    });
  }
  return next();
}

router.get('/status', (req, res) => {
  res.json({ success: true, enabled: assistantService.isEnabled() });
});

router.post('/chat', assistantLimiter, async (req, res) => {
  const { message, history, language } = req.body || {};

  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ success: false, code: 'BAD_REQUEST', message: 'Please type a question.' });
  }
  if (message.length > MAX_MESSAGE_CHARS) {
    return res.status(400).json({ success: false, code: 'BAD_REQUEST', message: `Please keep questions under ${MAX_MESSAGE_CHARS} characters.` });
  }

  const cleanHistory = (Array.isArray(history) ? history : [])
    .filter((h) => h && (h.sender === 'user' || h.sender === 'assistant') && typeof h.text === 'string' && h.text.trim())
    .slice(-MAX_HISTORY)
    .map((h) => ({ sender: h.sender, text: h.text.slice(0, 1500) }));

  while (cleanHistory.length && cleanHistory[0].sender !== 'user') cleanHistory.shift();

  try {
    const reply = await assistantService.chat({
      message: message.trim(),
      history: cleanHistory,
      language: language === 'tl' ? 'tl' : 'en',
    });
    return res.json({ success: true, reply });
  } catch (err) {
    if (err.code !== 'AI_DISABLED') {
      console.error('[assistant] chat failed:', err.message, err.detail || '');
    }
    return res.json({ success: false, code: err.code || 'AI_ERROR' });
  }
});

module.exports = router;
