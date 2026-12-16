const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { requireRole, ROLES } = authMiddleware;

router.use(authMiddleware);
const qcIdService = require('../services/qcIdService');

router.get('/directory', requireRole(ROLES.ALL_STAFF), async (req, res) => {
  try {
    const { query } = req.query;
    const results = await qcIdService.searchResidents(query);
    res.json({
      success: true,
      count: results.length,
      data: results,
    });
  } catch (error) {
    console.error('[qcid] directory error:', error);
    res.status(500).json({ message: 'Failed to search citizen directory' });
  }
});

// Citizen records are for staff checking an applicant, never for students to browse.
router.get('/lookup/:idNumber', requireRole(ROLES.ALL_STAFF), async (req, res) => {
  try {
    const resident = await qcIdService.lookupById(req.params.idNumber);
    if (!resident) {
      return res.status(404).json({ success: false, message: 'Citizen record not found in QC registry' });
    }
    res.json({ success: true, data: resident });
  } catch (error) {
    console.error('[qcid] lookup error:', error);
    res.status(500).json({ message: 'Failed to lookup citizen record' });
  }
});

router.post('/verify', requireRole(ROLES.ALL_STAFF), async (req, res) => {
  try {
    const result = await qcIdService.verifyApplicant(req.body);
    res.json(result);
  } catch (error) {
    console.error('[qcid] verify error:', error);
    res.status(500).json({ message: 'Failed to verify applicant residency' });
  }
});

module.exports = router;
