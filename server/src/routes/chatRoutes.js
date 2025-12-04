import express from "express";
import { authMiddleware } from "../middleware/auth.js";
import {
  sendMessage,
  getMessages,
  getConversations,
  deleteMessage,
  editMessage,
  sendMoneyMessage,
  requestMoney,
  fulfillRequest,
} from "../controllers/chatController.js";

const router = express.Router();

// @route   /api/chat

router.post("/send/:receiverId", authMiddleware, sendMessage);
router.get("/messages/:otherUserId", authMiddleware, getMessages);
router.get("/conversations", authMiddleware, getConversations);
router.delete("/:messageId", authMiddleware, deleteMessage);
router.put("/:messageId", authMiddleware, editMessage);
router.post("/send-money/:receiverId", authMiddleware, sendMoneyMessage);
router.post("/request-money/:receiverId", authMiddleware, requestMoney);
router.post("/fulfill-request/:messageId", authMiddleware, fulfillRequest);

export default router;