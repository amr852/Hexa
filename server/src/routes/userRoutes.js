import express from "express";
import { getMyRegistrations } from "../controllers/UserController.js";
import { authMiddleware } from "../middleware/auth.js";

const router = express.Router();

// This route matches the one called from the frontend MyRegistrations.jsx page
router.get(
  "/events/my-registrations",
  authMiddleware, // Ensures only logged-in users can access this
  getMyRegistrations
);

export default router;