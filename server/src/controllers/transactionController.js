import Transaction from '../models/Transaction.js';
import Wallet from '../models/Wallet.js';
import asyncHandler from 'express-async-handler';

/**
 * @desc    Get all transactions for the logged-in user's wallet
 * @route   GET /api/transactions
 * @access  Private
 */
export const getTransactions = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  // Find the user's wallet first
  const wallet = await Wallet.findOne({ user: userId });

  if (!wallet) {
    // No wallet means no transactions
    return res.status(200).json([]);
  }

  // Find all transactions linked to this wallet
  const transactions = await Transaction.find({ wallet: wallet._id })
    .populate('reference') // <--- THIS IS THE REQUIRED CHANGE
    .sort({ createdAt: -1 }) // Sort by most recent
    .limit(100); 

  res.status(200).json(transactions);
});