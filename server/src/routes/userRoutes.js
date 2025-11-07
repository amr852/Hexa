import express from "express";
import {
  getMyRegistrations,
  getUserById,
  registerForEvent,
  addFavoriteEvent,
  removeFavoriteEvent,
  getFavoriteEvents,
} from "../controllers/userController.js";
import { authMiddleware, isGucMember } from "../middleware/auth.js";
 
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

// Favorites routes
router.post('/favorites', authMiddleware, isGucMember, addFavoriteEvent);
router.delete('/favorites/:eventId', authMiddleware, isGucMember, removeFavoriteEvent);
router.get('/favorites', authMiddleware, isGucMember, getFavoriteEvents);

// get details of a user with their id
// IMPORTANT: This parameterized route must be last to avoid capturing other GET routes.
router.get("/:id", authMiddleware, getUserById);


export default router;