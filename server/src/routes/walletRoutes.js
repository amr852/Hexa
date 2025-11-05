import express from 'express';
import { getWallet, topUpWallet } from '../controllers/walletController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

// @route   GET /api/wallet
// @desc    Get the current user's wallet
router.get('/', authMiddleware, getWallet);

// @route   POST /api/wallet/top-up
// @desc    Top up the current user's wallet
router.post('/top-up', authMiddleware, topUpWallet);

export default router;
