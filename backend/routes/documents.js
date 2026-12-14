const express = require('express');
const router = express.Router();
const documentController = require('../controllers/documentController');
const authMiddleware = require('../middleware/auth');
const { requireRole, ROLES } = authMiddleware;
const documentVerifyService = require('../services/documentVerifyService');

const VERIFY_WINDOW_MS = 60 * 1000;
const VERIFY_MAX_PER_WINDOW = 12;
const MAX_FILE_CHARS = 14 * 1024 * 1024;
const verifyHits = new Map();

function verifyLimiter(req, res, next) {
  const key = String(req.user?.id || req.ip || 'unknown');
  const now = Date.now();
  const record = verifyHits.get(key);
  if (!record || now > record.resetAt) {
    verifyHits.set(key, { count: 1, resetAt: now + VERIFY_WINDOW_MS });
    if (verifyHits.size > 5000) {
      for (const [k, v] of verifyHits) if (now > v.resetAt) verifyHits.delete(k);
    }
    return next();
  }
  record.count += 1;
  if (record.count > VERIFY_MAX_PER_WINDOW) {
    return res.status(429).json({ success: false, code: 'RATE_LIMITED', message: 'Too many document checks. Please wait a minute.' });
  }
  return next();
}

const text = (value, max) => String(value ?? '').slice(0, max);

router.get('/verify/status', authMiddleware, (req, res) => {
  res.json({ success: true, enabled: documentVerifyService.isEnabled() });
});

router.post('/verify', authMiddleware, verifyLimiter, async (req, res) => {
  const { fileData, mimeType, name, slot, applicant } = req.body || {};
  if (typeof fileData !== 'string' || !fileData.startsWith('data:')) {
    return res.status(400).json({ success: false, code: 'BAD_REQUEST', message: 'fileData must be a data URL.' });
  }
  if (fileData.length > MAX_FILE_CHARS) {
    return res.status(413).json({ success: false, code: 'TOO_LARGE', message: 'File is too large to check (max about 10 MB).' });
  }
  if (!slot || typeof slot.id !== 'string' || !slot.id.trim()) {
    return res.status(400).json({ success: false, code: 'BAD_REQUEST', message: 'slot.id is required.' });
  }
  if (!documentVerifyService.isEnabled()) {
    return res.json({ success: false, code: 'AI_DISABLED' });
  }

  try {
    const { result, token } = await documentVerifyService.verifyDocument({
      fileData,
      mimeType: text(mimeType, 60),
      name: text(name, 200),
      slot: { id: text(slot.id, 80), label: text(slot.label, 160), description: text(slot.description, 400) },
      applicant: {
        name: text(applicant?.name, 160) || text(req.user?.name, 160),
        school: text(applicant?.school, 160),
        gwa: applicant?.gwa ?? null,
        barangay: text(applicant?.barangay, 80),
      },
      userId: req.user.id,
    });
    return res.json({ success: true, result, token });
  } catch (err) {
    console.error('[documents] verify failed:', err.message, err.detail || '');
    return res.json({ success: false, code: 'AI_ERROR' });
  }
});

router.get('/', authMiddleware, documentController.getMyDocuments);
router.post('/', authMiddleware, documentController.createDocument);
router.get('/:id/file', authMiddleware, documentController.getDocumentFile);
router.get('/:id/history', authMiddleware, documentController.getDocumentHistory);
router.get('/:id', authMiddleware, documentController.getDocumentById);
router.patch('/:id/category', authMiddleware, documentController.updateDocumentCategory);
router.patch('/:id/feedback', authMiddleware, requireRole(ROLES.STAFF), documentController.reviewDocumentFeedback);
router.post('/:id/resubmit', authMiddleware, documentController.resubmitVaultDocument);
router.delete('/:id', authMiddleware, documentController.deleteDocument);

module.exports = router;
