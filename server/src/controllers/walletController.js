import Wallet from '../models/Wallet.js';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import asyncHandler from 'express-async-handler';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const ALLOWED_ROLES_FOR_WALLET = ['student', 'staff', 'ta', 'professor', 'vendor'];

/**
 * @desc    Get user's wallet
 * @route   GET /api/wallet
 * @access  Private
 */
export const getWallet = asyncHandler(async (req, res) => {
  if (!ALLOWED_ROLES_FOR_WALLET.includes(req.user.role)) {
    return res.status(403).json({ 
      message: 'Access denied. Your role does not support wallet functionality.' 
    });
  }

  const userId = req.user._id;
  const wallet = await Wallet.findOne({ user: userId });

  if (!wallet) {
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
 * @desc    Old manual top-up (still works if you want to skip Stripe)
 * @route   POST /api/wallet/top-up
 */
export const topUpWallet = asyncHandler(async (req, res) => {
  if (!ALLOWED_ROLES_FOR_WALLET.includes(req.user.role)) {
    return res.status(403).json({ 
      message: 'Access denied. Your role does not support wallet functionality.' 
    });
  }

  const userId = req.user._id;
  const { amount } = req.body;

  if (!amount || isNaN(amount) || Number(amount) <= 0) {
    return res.status(400).json({ message: 'A valid positive amount is required.' });
  }

  const numericAmount = Number(amount);
  const wallet = await Wallet.findOne({ user: userId });
  if (!wallet) {
    return res.status(404).json({ message: 'Wallet not found.' });
  }

  await Transaction.create({
    wallet: wallet._id,
    amount: numericAmount,
    type: 'deposit',
    status: 'completed',
    description: 'Manual Wallet Top-up',
  });

  wallet.balance += numericAmount;
  await wallet.save();

  res.status(200).json({ message: 'Wallet topped up successfully.', balance: wallet.balance });
});

/**
 * @desc    Create Stripe PaymentIntent for wallet top-up
 * @route   POST /api/wallet/create-payment-intent
 * @access  Private
 */
export const createPaymentIntent = asyncHandler(async (req, res) => {
  const { amount } = req.body;
  const userId = req.user._id;

  if (!amount || isNaN(amount) || amount <= 0) {
    return res.status(400).json({ message: 'Invalid top-up amount.' });
  }

  const amountInCents = Math.round(amount * 100);

  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountInCents,
    currency: 'egp',
    metadata: { userId: userId.toString() },
  });

  res.status(200).json({ clientSecret: paymentIntent.client_secret });
});

/**
 * @desc    Confirm wallet top-up after Stripe payment success
 * @route   POST /api/wallet/confirm-top-up
 * @access  Private
 */
export const confirmTopUp = asyncHandler(async (req, res) => {
  const { amount, paymentIntentId } = req.body;
  const userId = req.user._id;

  if (!amount || !paymentIntentId) {
    return res.status(400).json({ message: 'Missing payment details.' });
  }

  const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
  if (paymentIntent.status !== 'succeeded') {
    return res.status(400).json({ message: 'Payment not completed.' });
  }

  const wallet = await Wallet.findOne({ user: userId });
  if (!wallet) {
    return res.status(404).json({ message: 'Wallet not found.' });
  }

  await Transaction.create({
    wallet: wallet._id,
    amount: Number(amount),
    type: 'deposit',
    status: 'completed',
    description: 'Stripe Wallet Top-up',
  });

  wallet.balance += Number(amount);
  await wallet.save();

  res.status(200).json({ message: 'Wallet updated successfully', balance: wallet.balance });
});
