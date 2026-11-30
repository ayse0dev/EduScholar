const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { requireRole, ROLES } = authMiddleware;

router.use(authMiddleware, requireRole(ROLES.ALL_STAFF));
const schoolSyncService = require('../services/schoolSyncService');

router.get('/verify/:schoolCode/:studentId', async (req, res) => {
  try {
    const { schoolCode, studentId } = req.params;
    const result = await schoolSyncService.verifyStudentEnrollment(schoolCode, studentId);
    res.json(result);
  } catch (error) {
    console.error('[schools-sync] verify error:', error);
    res.status(500).json({ message: 'Failed to verify enrollment with partner school registrar' });
  }
});

router.get('/soa/:schoolCode/:studentId', async (req, res) => {
  try {
    const { schoolCode, studentId } = req.params;
    const result = await schoolSyncService.getStatementOfAccount(schoolCode, studentId);
    res.json(result);
  } catch (error) {
    console.error('[schools-sync] soa error:', error);
    res.status(500).json({ message: 'Failed to pull Statement of Account from school finance desk' });
  }
});

router.post('/remit', requireRole(ROLES.FINANCE), async (req, res) => {
  try {
    const result = await schoolSyncService.submitRemittanceVoucher(req.body);
    res.json(result);
  } catch (error) {
    console.error('[schools-sync] remit error:', error);
    res.status(500).json({ message: 'Failed to transmit remittance voucher to partner school' });
  }
});

module.exports = router;
