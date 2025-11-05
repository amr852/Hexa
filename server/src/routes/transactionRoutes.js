import express from 'express';
import { getTransactions } from '../controllers/transactionController.js';
import { authMiddleware } from '../middleware/auth.js';

const router = express.Router();

router.route('/').get(authMiddleware, getTransactions);

export default router;