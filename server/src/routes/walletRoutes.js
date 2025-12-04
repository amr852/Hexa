import express from 'express';
import { getWallet, topUpWallet, transferFunds } from '../controllers/walletController.js';
import { authMiddleware } from '../middleware/auth.js';
import { createPaymentIntent, confirmTopUp } from "../controllers/walletController.js";

const router = express.Router();

// @route   GET /api/wallet
// @desc    Get the current user's wallet
router.get('/', authMiddleware, getWallet);

// @route   POST /api/wallet/top-up
// @desc    Top up the current user's wallet
router.post('/top-up', authMiddleware, topUpWallet);
router.post('/create-payment-intent', authMiddleware, createPaymentIntent);
router.post('/confirm-top-up', authMiddleware, confirmTopUp);
router.post('/transfer', authMiddleware, transferFunds);


export default router;
