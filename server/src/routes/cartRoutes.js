import express from "express";
import { 
  getCart, 
  addToCart, 
  updateCartItem, 
  removeCartItem, 
  clearCart 
} from "../controllers/cartController.js";
import { authMiddleware } from "../middleware/auth.js"; // Assuming this exists

const router = express.Router();

router.get("/", authMiddleware, getCart);
router.post("/add", authMiddleware, addToCart);
router.put("/update", authMiddleware, updateCartItem);
router.delete("/item/:itemName", authMiddleware, removeCartItem);
router.delete("/", authMiddleware, clearCart);

export default router;
