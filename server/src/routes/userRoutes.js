import express from "express";
import {
  getMyRegistrations,
  unregisterFromEvent,
  getUserById,
  registerForEvent,
  getProfessors, // Kept from your branch
  createPaymentIntent, // Kept from main
  sendWorkshopCertificates, // Kept from main
  rateEvent, // Kept from main
  getRatingsForEvent, // Kept from main
  addFavoriteEvent, // Kept from main
  removeFavoriteEvent, // Kept from main
  getFavoriteEvents, // Kept from main
  searchUsers, // Added for chat search
} from "../controllers/userController.js";
import { getLoyaltyProgramPartners } from "../controllers/LoyaltyProgramAdminController.js";
import { authMiddleware, isGucMember, canViewLoyaltyPartners } from "../middleware/auth.js";

const router = express.Router();

// ✅ Fetch all professors (from your branch)
router.get(
  "/professors",
  authMiddleware, // Protect to avoid public data exposure
  getProfessors
);

// @route   GET /api/users/search
router.get("/search", authMiddleware, searchUsers);

// Route for a user to rate an event (from main)
router.post(
  "/events/:eventId/rate",
  authMiddleware, // Protect the route
  rateEvent
);

// Route to get all ratings for a specific event (from main)
router.get(
  "/events/:eventId/ratings",
  authMiddleware, // Protect the route
  getRatingsForEvent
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

// This route handles creating a payment intent for card payments (from main)
router.post(
  "/events/create-payment-intent",
  authMiddleware,
  createPaymentIntent
);

// This route handles the event unregistration DELETE request from the frontend
router.delete(
  "/events/unregister/:registrationId",
  authMiddleware, // Protects the route, ensuring user is logged in
  unregisterFromEvent
);

// This route handles sending workshop certificates (from main)
router.post(
  "/workshops/:id/send-certificates",
  authMiddleware, // Protects the route
  sendWorkshopCertificates
);

// Favorites routes (from main)
router.post('/favorites', authMiddleware, isGucMember, addFavoriteEvent);
router.delete('/favorites/:eventId', authMiddleware, isGucMember, removeFavoriteEvent);
router.get('/favorites', authMiddleware, isGucMember, getFavoriteEvents);

// Loyalty Program Partners route (for viewing approved partners)
router.get('/loyalty-program/partners', authMiddleware, canViewLoyaltyPartners, getLoyaltyProgramPartners);

// get details of a user with their id
// IMPORTANT: This parameterized route must be last to avoid capturing other GET routes.
router.get("/:id", authMiddleware, getUserById);

export default router;