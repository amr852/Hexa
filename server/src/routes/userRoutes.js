import express from "express";
import { authMiddleware } from "../middleware/auth.js";
import { registerForTripOrWorkshop } from "../controllers/UserController.js";

const router = express.Router();
router.post("/events/register", authMiddleware, registerForTripOrWorkshop);
export default router;
