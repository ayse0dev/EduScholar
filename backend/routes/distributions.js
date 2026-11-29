// backend/routes/distributions.js
const express = require('express');
const router = express.Router();
const distributionController = require('../controllers/distributionController');
const authMiddleware = require('../middleware/auth');
const { requireRole, ROLES } = authMiddleware;

router.get('/', authMiddleware, distributionController.getDistributions);
router.post('/', authMiddleware, requireRole(ROLES.FINANCE), distributionController.createDistribution);
router.patch('/:id/status', authMiddleware, requireRole(ROLES.FINANCE), distributionController.updateDistributionStatus);

module.exports = router;
