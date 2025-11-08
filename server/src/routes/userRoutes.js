import express from "express";
import {
  getMyRegistrations,
  getUserById,
  registerForEvent,
  getProfessors,
} from "../controllers/UserController.js";
import { authMiddleware } from "../middleware/auth.js";
import { get } from "http";

const router = express.Router();

// ✅ Fetch all professors (used in CreateWorkshop.jsx)
router.get(
  "/professors",
  authMiddleware, // Protect to avoid public data exposure
  getProfessors
);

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

// get details of a user with their id
router.get("/:id", authMiddleware, getUserById);

export default router;