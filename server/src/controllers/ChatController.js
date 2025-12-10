import asyncHandler from "express-async-handler";
import mongoose from 'mongoose';
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js";
import User from "../models/User.js";
import { getIo, getReceiverSocketId } from "../socket.js";
import cloudinary from "../config/cloudinary.js";
import bcrypt from "bcryptjs"; // Import bcryptjs
import { getHukshaResponse } from './hukshaController.js'; // Import the bot's response logic
import { transferFunds as transferFundsFromWallet } from "./walletController.js";
import https from "https";

/**
 * @desc    Send a message to another user
 * @route   POST /api/chat/send/:receiverId
 * @access  Private
 */
export const sendMessage = asyncHandler(async (req, res, next) => {
  let { content, messageType } = req.body;
  const { receiverId } = req.params;
  const senderId = req.user._id;
  const isHukshaChat = receiverId === 'huksha-bot';

  // If a file is uploaded, content is not required
  if (!content && !req.file) {
    res.status(400);
    throw new Error("Message content or a file is required.");
  }

  // Resolve virtual ids (e.g. 'huksha-bot') to a real user id when possible.
  let targetReceiverId = receiverId;
  if (isHukshaChat) {
    // Try to resolve to the persistent Huksha user. If it doesn't exist,
    // attempt to create it (this mirrors the logic used in getConversations
    // so the bot becomes available on first use).
    let hukshaUser = await User.findOne({ email: 'huksha@system' });
    const randomPassword = Math.random().toString(36).slice(2);
    const hashedPassword = await bcrypt.hash(randomPassword, 10); // Hash the password
    if (!hukshaUser) {
      try {
        hukshaUser = await User.create({
          firstName: 'Huksha',
          lastName: '',
          email: 'huksha@system',
          passwordHash: hashedPassword, // Use passwordHash
          role: 'system',
        });
      } catch (err) {
        console.error('Failed to create Huksha user on-demand:', err.message || err);
        res.status(500);
        throw new Error('Huksha is not available right now.');
      }
    }

    if (hukshaUser) {
      targetReceiverId = hukshaUser._id;
    }
  }

  const receiver = await User.findById(targetReceiverId);
  if (!receiver) {
    res.status(404);
    throw new Error("Receiver not found.");
  }

  let conversation = await Conversation.findOne({
    participants: { $all: [senderId, receiver._id] },
  });

  if (!conversation) {
    conversation = await Conversation.create({
      participants: [senderId, receiver._id],
    });
  }

  const messageData = {
    sender: senderId,
    receiver: receiver._id,
    content: content || '', // Content can be empty if it's a file message
    messageType: messageType || 'text',
  };

  // Handle file upload if a file is present
  if (req.file) {
    // Check if the uploaded file is an image
    const isImage = req.file.mimetype.startsWith('image/');
    const isPdf = req.file.mimetype === 'application/pdf';

    if (!isImage && !isPdf) {
      res.status(400);
      throw new Error("Only images and PDF files are allowed.");
    }

    const fileBase64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
    
    const uploadResult = await cloudinary.uploader.upload(fileBase64, {
      folder: "chat_files",
      resource_type: 'auto', // Let Cloudinary detect the best resource type
      use_filename: true,    // Use the original filename for the URL
      unique_filename: false,// Don't append random characters to the filename
      overwrite: true,
    });

    messageData.file = {
      url: uploadResult.secure_url, // Use the secure_url directly from the result
      originalName: req.file.originalname,
      publicId: uploadResult.public_id,
    };

    messageData.messageType = isImage ? 'image' : 'file';
    if (!content) messageData.content = req.file.originalname; // Use filename as content if text is empty
  }

  const newMessage = new Message(messageData);

  if (newMessage) {
    conversation.messages.push(newMessage._id);
    conversation.lastMessage = newMessage._id; // Update last message
    await Promise.all([conversation.save(), newMessage.save()]);

    // ✅ Populate sender details for the new message before emitting
    const populatedMessage = await Message.findById(newMessage._id).populate("sender", "firstName lastName _id").lean();
 
    // --- HUKSHA BOT RESPONSE LOGIC ---
    if (isHukshaChat) {
      const botAnswer = getHukshaResponse(newMessage.content);
      const botMessage = new Message({
        sender: targetReceiverId,
        receiver: senderId,
        content: botAnswer,
        messageType: 'text',
      });

      // The bot's response doesn't need to be emitted via socket,
      // as the frontend handles it optimistically.
 
      conversation.messages.push(botMessage._id);
      conversation.lastMessage = botMessage._id;
      await Promise.all([conversation.save(), botMessage.save()]);
    }
    // --- END HUKSHA BOT RESPONSE LOGIC ---
 
    // ✅ REAL-TIME FIX: Emit the new message directly to both sender and receiver.
    // This is more efficient than telling them to refetch the entire conversation.
    const receiverSocketId = getReceiverSocketId(populatedMessage.receiver.toString());
    if (receiverSocketId) {
      getIo().to(receiverSocketId).emit("newMessage", populatedMessage);
    }
 
    // Return the populated message so the sender's optimistic update can be replaced with the real data.
    res.status(201).json(populatedMessage);
  } else {
    res.status(400);
    throw new Error("Failed to create message.");
  }
});

/**
 * @desc    Proxy and download a Cloudinary-hosted file
 * @route   GET /api/chat/download/:publicId
 * @access  Private
 */
export const downloadFile = asyncHandler(async (req, res) => {
  // This function is no longer needed for image-only uploads as they can be displayed directly.
  // However, it's kept for potential future use with other file types.
  // If you are certain only images will be handled, you can remove this controller and its route.
  res.status(404).json({ message: "File download is not supported for images. Please access the URL directly." });
});




/**
 * @desc    Get messages between two users
 * @route   GET /api/chat/messages/:otherUserId
 * @access  Private
 */
export const getMessages = asyncHandler(async (req, res) => {
  const { otherUserId } = req.params;
  const senderId = req.user._id;

  // If the provided otherUserId isn't a valid ObjectId (for example
  // the client used a virtual id like 'huksha-bot'), try to resolve
  // it to the persistent Huksha user (email: 'huksha@system'). If we
  // can't resolve, return a friendly welcome message so the client
  // doesn't receive a server error (this avoids Mongoose CastError).
  let targetUserId = otherUserId;
  if (!mongoose.Types.ObjectId.isValid(otherUserId)) {
    // Attempt to resolve the system bot user
    const hukshaUser = await User.findOne({ email: 'huksha@system' });
    if (hukshaUser) {
      targetUserId = hukshaUser._id;
    } else {
      const welcome = {
        _id: 'huksha-welcome',
        sender: null,
        receiver: senderId,
        content: "Hello! I'm Huksha. I can help you **navigate the portal**, **answer questions** about events and payments, or **create support tickets** for you. Just ask! For a full list of my abilities, type 'help'.",
        messageType: 'text',
        createdAt: new Date(),
      };
      return res.status(200).json([welcome]);
    }
  }

  // Find the conversation
  const conversation = await Conversation.findOne({
    participants: { $all: [senderId, targetUserId] },
  }).populate("messages");

  if (!conversation) {
    return res.status(200).json([]);
  }

  // Mark all messages in this conversation meant for the current user as read
  await Message.updateMany(
    { 
      _id: { $in: conversation.messages },
      receiver: senderId, 
      read: false 
    },
    { $set: { read: true } }
  );

  res.status(200).json(conversation.messages);
});

/**
 * @desc    Get all conversations for a user
 * @route   GET /api/chat/conversations
 * @access  Private
 */
export const getConversations = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  // Ensure a persistent Huksha bot user exists so every user has a conversation with the helper.
  // We use a reserved email 'huksha@system' for the bot.
  let hukshaUser = await User.findOne({ email: 'huksha@system' });
  const randomPassword = Math.random().toString(36).slice(2);
  const hashedPassword = await bcrypt.hash(randomPassword, 10); // Hash the password
  if (!hukshaUser) {
    try {
      hukshaUser = await User.create({
        firstName: 'Huksha',
        lastName: '',
        email: 'huksha@system',
        passwordHash: hashedPassword, // Use passwordHash
        role: 'system',
      });
    } catch (err) {
      // If creation fails (e.g., due to validations), ignore and continue — bot will be virtual.
      console.error('Failed to create Huksha user:', err.message || err);
    }
  }

  // If huksha exists, make sure there's a conversation between current user and Huksha
  if (hukshaUser) {
    const existing = await Conversation.findOne({ participants: { $all: [userId, hukshaUser._id] } });
    if (!existing) {
      // create a welcome system message from Huksha
      const welcomeText = "Hello! I'm Huksha. I can help you **navigate the portal**, **answer questions** about events and payments, or **create support tickets** for you. Just ask! For a full list of my abilities, type 'help'.";
      const welcomeMessage = new Message({
        sender: hukshaUser._id,
        receiver: userId,
        content: welcomeText,
        messageType: 'text',
      });
      await welcomeMessage.save();

      const convo = new Conversation({ participants: [userId, hukshaUser._id], messages: [welcomeMessage._id], lastMessage: welcomeMessage._id });
      await convo.save();
    }
  }

  let conversations = await Conversation.find({ participants: userId })
    .populate({
      path: "participants",
      select: "firstName lastName email", // Select fields you want to show for participants
    })
    .populate({
      path: "lastMessage",
      select: "content createdAt messageType",
    })
    .sort({ updatedAt: -1 })
    .lean(); // Use .lean() for better performance and to allow modification

  // For each conversation, calculate the unread message count for the current user
  for (let i = 0; i < conversations.length; i++) {
    const convo = conversations[i];
    const unreadCount = await Message.countDocuments({
      _id: { $in: convo.messages },
      receiver: userId,
      read: false,
    });
    // Add the count to the conversation object
    conversations[i].unreadCount = unreadCount;
  }

  res.status(200).json(conversations);
});

/**
 * @desc    Delete a message
 * @route   DELETE /api/chat/:messageId
 * @access  Private
 */
export const deleteMessage = asyncHandler(async (req, res) => {
  const { messageId } = req.params;
  const userId = req.user._id;

  const message = await Message.findById(messageId);

  if (!message) {
    res.status(404);
    throw new Error("Message not found.");
  }

  // Ensure the user deleting the message is the sender
  if (message.sender.toString() !== userId.toString()) {
    res.status(403);
    throw new Error("You are not authorized to delete this message.");
  }

  // If the message is an image, delete it from Cloudinary
  if (message.messageType === 'image' && message.file?.publicId) {
    try {
      await cloudinary.uploader.destroy(message.file.publicId);
    } catch (err) {
      // Log the error but don't block the message deletion process
      console.error("Failed to delete image from Cloudinary:", err);
    }
  }

  // Instead of deleting, update content to preserve chat flow
  message.content = "This message was deleted.";
  message.isDeleted = true; // A flag to handle UI differently if needed
  message.file = undefined; // Clear the file reference so it doesn't render
  message.messageType = 'text'; // Reset message type to text
  await message.save();

  // ✅ REAL-TIME FIX: Emit the updated message directly
  const receiverSocketId = getReceiverSocketId(message.receiver.toString());
  const senderSocketId = getReceiverSocketId(message.sender.toString());
  const updatedMessage = await Message.findById(messageId).populate("sender", "firstName lastName _id").lean();

  if (receiverSocketId) getIo().to(receiverSocketId).emit("message-updated", updatedMessage);
  if (senderSocketId) getIo().to(senderSocketId).emit("message-updated", updatedMessage);

  res.status(200).json({ message: "Message deleted successfully." });
});

/**
 * @desc    Edit a message
 * @route   PUT /api/chat/:messageId
 * @access  Private
 */
export const editMessage = asyncHandler(async (req, res) => {
  const { messageId } = req.params;
  const { content } = req.body;
  const userId = req.user._id;

  const message = await Message.findById(messageId);

  if (!message) throw new Error("Message not found.");
  if (message.sender.toString() !== userId.toString()) throw new Error("Not authorized.");

  message.content = content;
  message.isEdited = true;
  await message.save();

  // ✅ REAL-TIME FIX: Emit the updated message directly
  const receiverSocketId = getReceiverSocketId(message.receiver.toString());
  const senderSocketId = getReceiverSocketId(message.sender.toString());
  const updatedMessage = await Message.findById(messageId).populate("sender", "firstName lastName _id").lean();

  if (receiverSocketId) getIo().to(receiverSocketId).emit("message-updated", updatedMessage);
  if (senderSocketId) getIo().to(senderSocketId).emit("message-updated", updatedMessage);

  res.status(200).json(updatedMessage);
});

/**
 * @desc    Send money and create a system message in chat
 * @route   POST /api/chat/send-money/:receiverId
 * @access  Private
 */
export const sendMoneyMessage = asyncHandler(async (req, res, next) => {
  const { receiverId } = req.params;
  const senderId = req.user._id;

  // The transferFunds function expects receiverId in the body.
  // We'll add it to the request body before calling the function.
  req.body.receiverId = receiverId;

  // Use the existing transferFunds logic from walletController
  await transferFundsFromWallet(req, res, async () => {
    // This callback runs after a successful transfer
    const numericAmount = Number(req.body.amount);

    // Find or create conversation
  let conversation = await Conversation.findOne({
    participants: { $all: [senderId, receiverId] },
  });

  if (!conversation) {
    conversation = await Conversation.create({
      participants: [senderId, receiverId],
    });
  }

  const systemMessage = new Message({
    sender: senderId,
    receiver: receiverId,
    content: `Sent EGP ${numericAmount.toFixed(2)}`,
    messageType: 'system-payment', // Special type for UI handling
  });

  conversation.messages.push(systemMessage._id);
  conversation.lastMessage = systemMessage._id;
  await Promise.all([conversation.save(), systemMessage.save()]);

  // The walletController's transferFunds already handles socket emissions for wallet updates.
  // We just need to make sure the chat refetches messages.
  const senderSocketId = getReceiverSocketId(senderId.toString());
  const receiverSocketId = getReceiverSocketId(receiverId.toString());

  if (senderSocketId) getIo().to(senderSocketId).emit("refetchMessages");
  if (receiverSocketId) getIo().to(receiverSocketId).emit("refetchMessages");

    // Since the original controller is now handling the response,
    // we'll send a success message from here.
    res.status(200).json({ message: "Transfer successful and message sent." });
  });
});

/**
 * @desc    Request money and create a system message
 * @route   POST /api/chat/request-money/:receiverId
 * @access  Private
 */
export const requestMoney = asyncHandler(async (req, res) => {
  const { amount } = req.body;
  const { receiverId } = req.params; // The user who will PAY the request
  const senderId = req.user._id; // The user who is REQUESTING the money
  const numericAmount = Number(amount);

  if (!receiverId || !amount || isNaN(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({ message: "A valid receiver and positive amount are required." });
  }

  let conversation = await Conversation.findOne({
    participants: { $all: [senderId, receiverId] },
  });

  if (!conversation) {
    conversation = await Conversation.create({
      participants: [senderId, receiverId],
    });
  }

  const requestMessage = new Message({
    sender: senderId,
    receiver: receiverId,
    content: `Requested EGP ${numericAmount.toFixed(2)}`,
    messageType: 'system-payment-request',
    meta: {
      amount: numericAmount,
      status: 'pending', // pending, fulfilled, declined
    },
  });

  conversation.messages.push(requestMessage._id);
  conversation.lastMessage = requestMessage._id;
  await Promise.all([conversation.save(), requestMessage.save()]);

  // Notify clients to refetch messages
  const senderSocketId = getReceiverSocketId(senderId.toString());
  const receiverSocketId = getReceiverSocketId(receiverId.toString());
  if (senderSocketId) getIo().to(senderSocketId).emit("refetchMessages");
  if (receiverSocketId) getIo().to(receiverSocketId).emit("refetchMessages");

  res.status(201).json(requestMessage);
});

/**
 * @desc    Fulfills a payment request
 * @route   POST /api/chat/fulfill-request/:messageId
 * @access  Private
 */
export const fulfillRequest = asyncHandler(async (req, res) => {
  const { messageId } = req.params;
  const payerId = req.user._id; // The user fulfilling the request

  const requestMessage = await Message.findById(messageId);

  if (!requestMessage || requestMessage.messageType !== 'system-payment-request') {
    return res.status(404).json({ message: "Payment request not found." });
  }
  if (requestMessage.receiver.toString() !== payerId.toString()) {
    return res.status(403).json({ message: "You are not authorized to fulfill this request." });
  }
  if (requestMessage.meta.status !== 'pending') {
    return res.status(400).json({ message: `This request is already ${requestMessage.meta.status}.` });
  }

  const amount = requestMessage.meta.amount;
  const requesterId = requestMessage.sender;

  // --- Perform Wallet Transfer ---
  const payerWallet = await Wallet.findOne({ user: payerId });
  if (!payerWallet || payerWallet.balance < amount) {
    return res.status(400).json({ message: "Insufficient funds." });
  }
  const requesterWallet = await Wallet.findOne({ user: requesterId });

  payerWallet.balance -= amount;
  requesterWallet.balance += amount;

  // --- Update Message Status ---
  requestMessage.meta.status = 'fulfilled';
  requestMessage.markModified('meta'); // Important for nested objects

  await Promise.all([payerWallet.save(), requesterWallet.save(), requestMessage.save()]);

  // --- Notify Clients ---
  const payerSocketId = getReceiverSocketId(payerId.toString());
  const requesterSocketId = getReceiverSocketId(requesterId.toString());
  if (payerSocketId) getIo().to(payerSocketId).emit("refetchMessages");
  if (requesterSocketId) getIo().to(requesterSocketId).emit("refetchMessages");
  if (payerSocketId) getIo().to(payerSocketId).emit("walletUpdate");
  if (requesterSocketId) getIo().to(requesterSocketId).emit("walletUpdate");

  res.status(200).json({ message: "Payment request fulfilled." });
});

/**
 * @desc    Add or remove a reaction from a message
 * @route   POST /api/chat/:messageId/react
 * @access  Private
 */
export const toggleReaction = asyncHandler(async (req, res) => {
  const { messageId } = req.params;
  const { emoji } = req.body;
  const userId = req.user._id;

  if (!emoji) {
    return res.status(400).json({ message: "Emoji is required." });
  }

  const message = await Message.findById(messageId);
  if (!message) {
    return res.status(404).json({ message: "Message not found." });
  }

  const existingReactionIndex = message.reactions.findIndex(
    (reaction) => reaction.user.toString() === userId.toString()
  );

  if (existingReactionIndex > -1) {
    // User has reacted before
    if (message.reactions[existingReactionIndex].emoji === emoji) {
      // User is removing their existing reaction
      message.reactions.splice(existingReactionIndex, 1);
    } else {
      // User is changing their reaction
      message.reactions[existingReactionIndex].emoji = emoji;
    }
  } else {
    // User is adding a new reaction
    message.reactions.push({ emoji, user: userId });
  }

  await message.save();

  // Notify clients to refetch
  getIo().to(getReceiverSocketId(message.sender.toString())).emit("refetchMessages");
  getIo().to(getReceiverSocketId(message.receiver.toString())).emit("refetchMessages");

  res.status(200).json(message);
});