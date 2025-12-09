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
  toggleReaction,
  downloadFile,
} from "../controllers/chatController.js";
import upload from "../middleware/upload.js";
import { hukshaRespond } from "../controllers/hukshaController.js";

const router = express.Router();

// @route   /api/chat

router.post("/send/:receiverId", authMiddleware, upload.single('chatFile'), sendMessage);
// Huksha helper endpoint
router.post('/huksha', authMiddleware, hukshaRespond);
router.get("/download/:publicId", authMiddleware, downloadFile);
router.get("/messages/:otherUserId", authMiddleware, getMessages);
router.get("/conversations", authMiddleware, getConversations);
router.delete("/:messageId", authMiddleware, deleteMessage);
router.put("/:messageId", authMiddleware, editMessage);
router.post("/send-money/:receiverId", authMiddleware, sendMoneyMessage);
router.post("/request-money/:receiverId", authMiddleware, requestMoney);
router.post("/fulfill-request/:messageId", authMiddleware, fulfillRequest);
router.post("/:messageId/react", authMiddleware, toggleReaction);

export default router;