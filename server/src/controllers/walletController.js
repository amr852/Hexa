import Wallet from '../models/Wallet.js';
import User from '../models/User.js';
import Transaction from '../models/Transaction.js';
import asyncHandler from 'express-async-handler';
import Stripe from 'stripe';
import { getIo, getReceiverSocketId } from "../socket.js";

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

/**
 * @desc    Transfer funds from one user to another
 * @route   POST /api/wallet/transfer
 * @access  Private
 */
export const transferFunds = asyncHandler(async (req, res, next) => {
  const { receiverId, amount } = req.body;
  const senderId = req.user._id;
  const numericAmount = Number(amount);

  // --- Validation ---
  if (!receiverId || !amount) {
    return res.status(400).json({ message: "Receiver ID and amount are required." });
  }
  if (isNaN(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({ message: "Invalid amount specified." });
  }
  if (senderId.toString() === receiverId.toString()) {
    return res.status(400).json({ message: "You cannot send money to yourself." });
  }

  // --- Fetch user details for descriptions ---
  const receiver = await User.findById(receiverId).select('firstName lastName vendorProfile.companyName role');
  if (!receiver) {
    return res.status(404).json({ message: "Receiver not found." });
  }

  // --- Role Validation: Ensure sender and receiver have the same role ---
  if (req.user.role !== receiver.role) {
    return res.status(403).json({ 
      message: `You can only send money to users with the same role. Your role is '${req.user.role}' but the receiver's role is '${receiver.role}'.` 
    });
  }

  const senderName = req.user.vendorProfile?.companyName || `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim();
  const receiverName = receiver.vendorProfile?.companyName || `${receiver.firstName || ''} ${receiver.lastName || ''}`.trim();


  // --- Find Wallets ---
  const senderWallet = await Wallet.findOne({ user: senderId });
  let receiverWallet = await Wallet.findOne({ user: receiverId });

  if (!senderWallet || senderWallet.balance < numericAmount) {
    return res.status(400).json({ message: "Insufficient funds." });
  }

  // Create a wallet for the receiver if they don't have one
  if (!receiverWallet) {
    receiverWallet = await Wallet.create({ user: receiverId, balance: 0 });
  }

  // --- Perform Transfer ---
  senderWallet.balance -= numericAmount;
  receiverWallet.balance += numericAmount;

  // --- Create Transactions ---
  const senderTransaction = Transaction.create({
    wallet: senderWallet._id,
    amount: numericAmount,
    type: 'transfer',
    status: 'completed',
    description: `Sent to ${receiverName || receiverId}`,
  });

  const receiverTransaction = Transaction.create({
    wallet: receiverWallet._id,
    amount: numericAmount,
    type: 'deposit',
    status: 'completed',
    description: `Received from ${senderName || senderId}`,
  });

  await Promise.all([
    senderWallet.save(),
    receiverWallet.save(),
    senderTransaction,
    receiverTransaction,
  ]);

  // --- Notify clients via Socket.IO ---
  const senderSocketId = getReceiverSocketId(senderId.toString());
  const receiverSocketId = getReceiverSocketId(receiverId.toString());

  if (senderSocketId) getIo().to(senderSocketId).emit("walletUpdate");
  if (receiverSocketId) getIo().to(receiverSocketId).emit("walletUpdate");

  // If 'next' is a function, it means this is being called from another controller.
  // We'll call it and let the original controller send the final response.
  if (typeof next === 'function') {
    return next();
  }

  // Otherwise, send the default response for direct /api/wallet/transfer calls.
  return res.status(200).json({
    message: `Successfully transferred EGP ${numericAmount.toFixed(2)}.`,
    newBalance: senderWallet.balance,
  });
});
