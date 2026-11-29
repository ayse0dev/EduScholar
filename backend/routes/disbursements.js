// backend/routes/disbursements.js
// Payout ledger API (finance roles only). Money-moving steps enforce two-person approval and vault balance.
const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { requireRole, ROLES } = authMiddleware;
const service = require('../services/disbursementService');

router.use(authMiddleware, requireRole(ROLES.FINANCE));

const fail = (res, error, label) => {
  console.error(`[disbursements] ${label} error:`, error);
  res.status(error.status || 500).json({ message: error.status ? error.message : `Failed to ${label}` });
};

// GET /api/disbursements?status=&type=&search=
router.get('/', async (req, res) => {
  try {
    res.json(await service.list(req.query));
  } catch (error) {
    fail(res, error, 'load payouts');
  }
});

// GET /api/disbursements/work-study/pending - approved, unpaid hours grouped per student
router.get('/work-study/pending', async (req, res) => {
  try {
    res.json(await service.pendingWorkStudyHours());
  } catch (error) {
    fail(res, error, 'load pending work-study hours');
  }
});

// POST /api/disbursements/work-study/payroll - create one PENDING payout per student with approved hours
router.post('/work-study/payroll', async (req, res) => {
  try {
    const created = await service.generateWorkStudyPayroll(req.user);
    res.status(201).json({ success: true, count: created.length, data: created });
  } catch (error) {
    fail(res, error, 'generate work-study payroll');
  }
});

// PATCH /api/disbursements/:id/approve - second person approves (initiator cannot)
router.patch('/:id/approve', async (req, res) => {
  try {
    res.json(await service.approve(req.params.id, req.user, req.body?.notes));
  } catch (error) {
    fail(res, error, 'approve payout');
  }
});

// PATCH /api/disbursements/:id/status  { status: PROCESSING|RELEASED|RECONCILED|ON_HOLD|SCHEDULED|CANCELLED, notes?, bankReference? }
router.patch('/:id/status', async (req, res) => {
  try {
    const status = String(req.body?.status || '').toUpperCase();
    if (!status) return res.status(400).json({ message: 'status is required' });
    res.json(await service.transition(req.params.id, status, req.user, { notes: req.body.notes, bankReference: req.body.bankReference }));
  } catch (error) {
    fail(res, error, 'update payout');
  }
});

module.exports = router;
