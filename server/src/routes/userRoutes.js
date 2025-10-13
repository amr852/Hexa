import express from "express";
import {
  getMyRegistrations,
  registerForEvent,
} from "../controllers/UserController.js";
import { authMiddleware } from "../middleware/auth.js";

const router = express.Router();

// This route matches the one called from the frontend MyRegistrations.jsx page
router.get(
  "/events/my-registrations",
  authMiddleware, // Ensures only logged-in users can access this
  getMyRegistrations
);

// This route handles the event registration POST request from the frontend
router.post(
  "/events/register",
  authMiddleware, // Protects the route, ensuring user is logged in
  registerForEvent
);

export default router;