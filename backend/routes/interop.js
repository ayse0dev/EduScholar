const express = require('express');
const router = express.Router();
const interopController = require('../controllers/interopController');
const authMiddleware = require('../middleware/auth');
const { requireRole, ROLES } = authMiddleware;

const allowInteropKeyOrAdmin = (req, res, next) => {
  const expected = process.env.INTEROP_API_KEY;
  if (expected && req.headers['x-interop-key'] === expected) return next();
  return authMiddleware(req, res, (err) => (err ? next(err) : requireRole(ROLES.ADMINS)(req, res, next)));
};


router.get('/catalog', authMiddleware, interopController.getCatalog);

router.get('/logs', authMiddleware, requireRole(ROLES.ADMINS), interopController.getLogs);

router.get('/citizen/:qcitizenId', authMiddleware, requireRole(ROLES.ALL_STAFF), interopController.verifyCitizenRecord);
router.post('/citizen/verify', authMiddleware, requireRole(ROLES.ALL_STAFF), interopController.verifyCitizenRecord);

router.post('/social-welfare/check', authMiddleware, requireRole(ROLES.ALL_STAFF), interopController.checkSocialWelfare);

router.post('/treasury/reconcile', authMiddleware, requireRole(ROLES.FINANCE), interopController.reconcileTreasury);

router.post('/drrm/calamity-alert', allowInteropKeyOrAdmin, interopController.ingestDrrmAlert);

router.post('/webhook', allowInteropKeyOrAdmin, interopController.receiveWebhook);

router.post('/simulate', authMiddleware, requireRole(ROLES.ADMINS), interopController.simulateIntegration);

module.exports = router;
