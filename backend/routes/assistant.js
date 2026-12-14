const express = require('express');
const jwt = require('jsonwebtoken');
const assistantService = require('../services/assistantService');
const { pool } = require('../config/db');
const { JWT_SECRET } = require('../config/jwt');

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

function signedInStudentId(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    return decoded && decoded.id && String(decoded.role || '').toLowerCase() === 'student' ? decoded.id : null;
  } catch (_) {
    return null;
  }
}

const clean = (value, max = 80) => {
  const text = String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
  return text ? text.slice(0, max) : null;
};

async function loadStudentSummary(userId) {
  try {
    const userRes = await pool.query(
      'SELECT name, department, major, gpa, city, district FROM users WHERE id = $1 AND LOWER(role) = $2',
      [userId, 'student']
    );
    const user = userRes.rows[0];
    if (!user) return null;
    const appsRes = await pool.query(
      `SELECT type, COALESCE(program_name, title) AS program, status, submission_date, form_data
       FROM applications
       WHERE user_id = $1 AND LOWER(COALESCE(status, '')) NOT IN ('rejected', 'cancelled', 'withdrawn')
       ORDER BY submission_date DESC NULLS LAST, id DESC
       LIMIT 3`,
      [userId]
    );
    const form = (appsRes.rows[0] && appsRes.rows[0].form_data) || {};
    const parsedForm = typeof form === 'string' ? (() => { try { return JSON.parse(form); } catch (_) { return {}; } })() : form;
    const gwa = Number(user.gpa ?? parsedForm.gwa);
    return {
      firstName: clean(String(user.name || '').split(/\s+/)[0], 40),
      school: clean(user.department || parsedForm.school),
      course: clean(user.major || parsedForm.course),
      yearLevel: clean(parsedForm.yearLevel, 30),
      gwa: Number.isFinite(gwa) && gwa > 0 ? gwa : null,
      city: clean(user.city || parsedForm.city, 40),
      district: clean(user.district || parsedForm.district, 40),
      applications: appsRes.rows.map((a) => ({
        type: clean(a.type, 30) || 'Application',
        program: clean(a.program) || 'Unnamed program',
        status: clean(a.status, 40) || 'Unknown',
        submitted: a.submission_date ? new Date(a.submission_date).toISOString().slice(0, 10) : null,
      })),
    };
  } catch (err) {
    console.warn('[assistant] could not load student summary:', err.message);
    return null;
  }
}

router.get('/status', (req, res) => {
  res.json({ success: true, enabled: assistantService.isEnabled() });
});

// Checks the question and history and asks the model. Returns { reply } or { error: { status, body } }.
// history items are { sender: 'user' | 'assistant', text }.
async function answerQuestion(req, { message, history, language }) {
  if (typeof message !== 'string' || !message.trim()) {
    return { error: { status: 400, body: { success: false, code: 'BAD_REQUEST', message: 'Please type a question.' } } };
  }
  if (message.length > MAX_MESSAGE_CHARS) {
    return { error: { status: 400, body: { success: false, code: 'BAD_REQUEST', message: `Please keep questions under ${MAX_MESSAGE_CHARS} characters.` } } };
  }

  const cleanHistory = (Array.isArray(history) ? history : [])
    .filter((h) => h && (h.sender === 'user' || h.sender === 'assistant') && typeof h.text === 'string' && h.text.trim())
    .slice(-MAX_HISTORY)
    .map((h) => ({ sender: h.sender, text: h.text.slice(0, 1500) }));

  while (cleanHistory.length && cleanHistory[0].sender !== 'user') cleanHistory.shift();

  try {
    const studentId = signedInStudentId(req);
    const student = studentId ? await loadStudentSummary(studentId) : null;
    const { text: reply, language: detected } = await assistantService.chat({
      message: message.trim(),
      history: cleanHistory,
      language: Object.prototype.hasOwnProperty.call(assistantService.REPLY_LANGUAGES, language) ? language : 'en',
      student,
    });
    return { reply, detected };
  } catch (err) {
    if (err.code !== 'AI_DISABLED') {
      console.error('[assistant] chat failed:', err.message, err.detail || '');
    }
    return { failed: err.code || 'AI_ERROR' };
  }
}

router.post('/chat', assistantLimiter, async (req, res) => {
  const { message, history, language } = req.body || {};
  const result = await answerQuestion(req, { message, history, language });
  if (result.error) return res.status(result.error.status).json(result.error.body);
  if (result.failed) return res.json({ success: false, code: result.failed });
  return res.json({ success: true, reply: result.reply, language: result.detected || undefined });
});

// ---- Mobile app contract -------------------------------------------------------------
// The student app sends history as { role, content } and expects { reply, actions, suggestions, mode, timestamp }.

const MOBILE_SUGGESTIONS = [
  'What is my application status?',
  'What documents am I missing?',
  'How do I renew my scholarship?',
  'What scholarships can I apply for?',
];

router.get('/welcome', async (req, res) => {
  const studentId = signedInStudentId(req);
  const student = studentId ? await loadStudentSummary(studentId) : null;
  const latest = student && student.applications[0];
  const greeting = latest
    ? `Hi ${student.firstName || 'Scholar'}! Your ${latest.program} application is currently ${latest.status}. Ask me anything about your scholarship.`
    : `Hi ${(student && student.firstName) || 'Scholar'}! Ask me about Quezon City scholarships, requirements, your documents, or renewal.`;
  res.json({ greeting, suggestions: MOBILE_SUGGESTIONS, hasLiveAi: assistantService.isEnabled() });
});

router.post('/ask', assistantLimiter, async (req, res) => {
  const { message, history, language } = req.body || {};
  const converted = (Array.isArray(history) ? history : []).map((h) => ({
    sender: h && h.role === 'assistant' ? 'assistant' : 'user',
    text: h && typeof h.content === 'string' ? h.content : '',
  }));
  // The app includes the question it is asking as the last history item; drop it so it is not sent twice.
  const last = converted[converted.length - 1];
  if (last && last.sender === 'user' && typeof message === 'string' && last.text.trim() === message.trim()) converted.pop();

  const result = await answerQuestion(req, { message, history: converted, language });
  if (result.error) return res.status(result.error.status).json({ message: result.error.body.message });

  const reply = result.reply
    || 'The assistant is not available right now. You can check your application in the Tracker, or message the QCYDO help desk.';
  return res.json({
    reply,
    actions: result.reply ? [] : [
      { label: 'Application Tracker', route: '/tracker' },
      { label: 'QCYDO Help Desk', route: '/messages' },
    ],
    suggestions: MOBILE_SUGGESTIONS,
    mode: result.reply ? 'gemini-live' : 'live-govserve',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
