// backend/routes/interop.js
const express = require('express');
const router = express.Router();
const interopController = require('../controllers/interopController');
const authMiddleware = require('../middleware/auth');
const { requireRole, ROLES } = authMiddleware;

// Machine-to-machine ingestion from other QC subsystems: accept either a shared key
// (set INTEROP_API_KEY in .env and send it as the x-interop-key header) or an admin JWT.
const allowInteropKeyOrAdmin = (req, res, next) => {
  const expected = process.env.INTEROP_API_KEY;
  if (expected && req.headers['x-interop-key'] === expected) return next();
  return authMiddleware(req, res, (err) => (err ? next(err) : requireRole(ROLES.ADMINS)(req, res, next)));
};


// 1. Catalog & Health of All 10 QC Government Subsystems
router.get('/catalog', authMiddleware, interopController.getCatalog);

// 2. Audit Trail of Interoperability Transactions
router.get('/logs', authMiddleware, requireRole(ROLES.ADMINS), interopController.getLogs);

// 3. Subsystem 1: Citizen Information & Engagement
router.get('/citizen/:qcitizenId', authMiddleware, requireRole(ROLES.ALL_STAFF), interopController.verifyCitizenRecord);
router.post('/citizen/verify', authMiddleware, requireRole(ROLES.ALL_STAFF), interopController.verifyCitizenRecord);

// 4. Subsystem 3: Social Services Management (AICS / PWD / Solo Parent)
router.post('/social-welfare/check', authMiddleware, requireRole(ROLES.ALL_STAFF), interopController.checkSocialWelfare);

// 5. Subsystem 8: Revenue Collection & Treasury Services
router.post('/treasury/reconcile', authMiddleware, requireRole(ROLES.FINANCE), interopController.reconcileTreasury);

// 6. Subsystem 6: Disaster Risk Reduction & Emergency Response (DRRM)
router.post('/drrm/calamity-alert', allowInteropKeyOrAdmin, interopController.ingestDrrmAlert);

// 7. General Webhook Ingestion from Other Subsystems
router.post('/webhook', allowInteropKeyOrAdmin, interopController.receiveWebhook);

// 8. Live Demonstration Simulator
router.post('/simulate', authMiddleware, requireRole(ROLES.ADMINS), interopController.simulateIntegration);

module.exports = router;
