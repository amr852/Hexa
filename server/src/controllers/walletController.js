import Wallet from '../models/Wallet.js';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import asyncHandler from 'express-async-handler';

const ALLOWED_ROLES_FOR_WALLET = ['student', 'staff', 'ta', 'professor', 'vendor'];

/**
 * @desc    Get user's wallet
 * @route   GET /api/wallet
 * @access  Private
 */
export const getWallet = asyncHandler(async (req, res) => {
  // 1. Check if the user's role is permitted to have a wallet
  if (!ALLOWED_ROLES_FOR_WALLET.includes(req.user.role)) {
    return res.status(403).json({ 
      message: 'Access denied. Your role does not support wallet functionality.' 
    });
  }

  // The user's ID is attached to the request by the auth middleware
  const userId = req.user._id;

  // Find the wallet associated with the user
  const wallet = await Wallet.findOne({ user: userId });

  if (!wallet) {
    // If no wallet exists, create one for the user with a default balance of 0
    const newWallet = await Wallet.create({ user: userId, balance: 0 });
    return res.status(201).json({
      message: 'Wallet created.',
      balance: newWallet.balance,
      walletId: newWallet._id,
    });
  }

  res.status(200).json({
    balance: wallet.balance,
    walletId: wallet._id,
  });
});

/**
 * @desc    Top up user's wallet
 * @route   POST /api/wallet/top-up
 * @access  Private
 */
export const topUpWallet = asyncHandler(async (req, res) => {
  // 1. Check if the user's role is permitted to have a wallet
  if (!ALLOWED_ROLES_FOR_WALLET.includes(req.user.role)) {
    return res.status(403).json({ 
      message: 'Access denied. Your role does not support wallet functionality.' 
    });
  }

  const userId = req.user._id;
  const { amount } = req.body;

  // 1. Validate amount
  if (!amount || isNaN(amount) || Number(amount) <= 0) {
    return res.status(400).json({ message: 'A valid positive amount is required.' });
  }

  const numericAmount = Number(amount);

  // 2. Find the user's wallet
  const wallet = await Wallet.findOne({ user: userId });
  if (!wallet) {
    return res.status(404).json({ message: 'Wallet not found.' });
  }

  // 3. Create a deposit transaction
  await Transaction.create({
    wallet: wallet._id,
    amount: numericAmount,
    type: 'deposit',
    status: 'completed',
    description: 'Wallet top-up',
  });

  // 4. Update wallet balance
  wallet.balance += numericAmount;
  await wallet.save();

  res.status(200).json({ message: 'Wallet topped up successfully.', balance: wallet.balance });
});
