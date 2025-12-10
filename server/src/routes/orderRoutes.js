import express from "express";
import { createOrder, getVendorOrders, updateOrderStatus, getLatestOrder, getUserOrders } from "../controllers/orderController.js";
import { authMiddleware } from "../middleware/auth.js";

const router = express.Router();

router.post("/", authMiddleware, createOrder);
router.get("/vendor", authMiddleware, getVendorOrders);
router.get("/latest", authMiddleware, getLatestOrder);
router.get("/my-orders", authMiddleware, getUserOrders);
router.put("/:orderId/status", authMiddleware, updateOrderStatus);

export default router;
