import express from "express";
import { authMiddleware } from "../middleware/auth.js";
import { isGucMember } from '../middleware/auth.js';
import { registerForTripOrWorkshop } from "../controllers/UserController.js";

const router = express.Router();
router.post("/events/register", authMiddleware, isGucMember, registerForTripOrWorkshop);
export default router;
