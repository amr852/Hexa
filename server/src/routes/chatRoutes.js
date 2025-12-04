import express from "express";
import { authMiddleware } from "../middleware/auth.js";
import { sendMessage, getMessages, getConversations } from "../controllers/chatController.js";

const router = express.Router();

// @route   /api/chat

router.post("/send/:receiverId", authMiddleware, sendMessage);
router.get("/messages/:otherUserId", authMiddleware, getMessages);
router.get("/conversations", authMiddleware, getConversations);

export default router;