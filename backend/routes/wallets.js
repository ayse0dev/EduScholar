const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const walletController = require('../controllers/walletController');

const { requireStudent, requireRole, ROLES } = authMiddleware;
const student = [authMiddleware, requireStudent];
// Treasury and admins review wallets and see full details when releasing a payout (web portal only).
const treasury = [authMiddleware, requireRole(ROLES.FINANCE)];

// Student app
router.get('/providers', student, walletController.getProviders);
router.get('/me', student, walletController.getMyWallets);
router.post('/link/start', student, walletController.startWalletLinking);
router.post('/link/callback', student, walletController.completeWalletLinking);
router.post('/link/cancel', student, walletController.cancelWalletLinking);
router.post('/fallback/submit', student, walletController.submitFallbackBeneficiary);
router.post('/:walletId/unlink', student, walletController.unlinkMyWallet);

// Scholarship office (web)
router.get('/review', treasury, walletController.listForReview);
router.post('/:walletId/review', treasury, walletController.reviewWallet);
router.get('/:walletId/details', treasury, walletController.revealWalletDetails);

module.exports = router;
