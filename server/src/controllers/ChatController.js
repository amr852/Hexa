import asyncHandler from "express-async-handler";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import { getIo, getReceiverSocketId } from "../socket.js";

/**
 * @desc    Send a message to another user
 * @route   POST /api/chat/send/:receiverId
 * @access  Private
 */
export const sendMessage = asyncHandler(async (req, res) => {
  const { content } = req.body;
  const { receiverId } = req.params;
  const senderId = req.user._id;

  if (!content) {
    res.status(400);
    throw new Error("Message content cannot be empty.");
  }

  const receiver = await User.findById(receiverId);
  if (!receiver) {
    res.status(404);
    throw new Error("Receiver not found.");
  }

  let conversation = await Conversation.findOne({
    participants: { $all: [senderId, receiverId] },
  });

  if (!conversation) {
    conversation = await Conversation.create({
      participants: [senderId, receiverId],
    });
  }

  const newMessage = new Message({
    sender: senderId,
    receiver: receiverId,
    content,
  });

  if (newMessage) {
    conversation.messages.push(newMessage._id);
    conversation.lastMessage = newMessage._id; // Update last message
    await Promise.all([conversation.save(), newMessage.save()]);

    // --- Real-time functionality with Socket.IO ---
    // Emit the message to both the sender and the receiver
    const receiverSocketId = getReceiverSocketId(receiverId);
    const senderSocketId = getReceiverSocketId(senderId);

    if (receiverSocketId) {
      getIo().to(receiverSocketId).emit("newMessage", newMessage);
    }
    if (senderSocketId) {
      getIo().to(senderSocketId).emit("newMessage", newMessage);
    }

    res.status(201).json(newMessage);
  } else {
    res.status(400);
    throw new Error("Failed to create message.");
  }
});

/**
 * @desc    Get messages between two users
 * @route   GET /api/chat/messages/:otherUserId
 * @access  Private
 */
export const getMessages = asyncHandler(async (req, res) => {
  const { otherUserId } = req.params;
  const senderId = req.user._id;

  const conversation = await Conversation.findOne({
    participants: { $all: [senderId, otherUserId] },
  }).populate("messages");

  if (!conversation) {
    // No conversation yet, return empty array
    return res.status(200).json([]);
  }

  res.status(200).json(conversation.messages);
});

/**
 * @desc    Get all conversations for a user
 * @route   GET /api/chat/conversations
 * @access  Private
 */
export const getConversations = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const conversations = await Conversation.find({ participants: userId })
    .populate({
      path: "participants",
      select: "firstName lastName email", // Select fields you want to show for participants
    })
    .populate({
      path: "lastMessage",
      select: "content createdAt", // Select fields for the last message preview
    })
    .sort({ updatedAt: -1 }); // Show most recent conversations first

  res.status(200).json(conversations);
});