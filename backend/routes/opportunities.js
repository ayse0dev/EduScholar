const express = require('express');
const router = express.Router();
const opportunityController = require('../controllers/opportunityController');
const authMiddleware = require('../middleware/auth');
const { requireRole, ROLES } = authMiddleware;

router.get('/', opportunityController.getOpportunities);
router.get('/:id', opportunityController.getOpportunity);
router.post('/', authMiddleware, requireRole(ROLES.ADMINS), opportunityController.createOpportunity);

module.exports = router;
