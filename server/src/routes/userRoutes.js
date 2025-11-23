import express from "express";
import {
  getMyRegistrations,
  unregisterFromEvent,
  getUserById,
  registerForEvent,
  createPaymentIntent,
  sendWorkshopCertificates,
  rateEvent, // Import the new controller function
  getRatingsForEvent,
  addFavoriteEvent,
  removeFavoriteEvent,
  getFavoriteEvents,
} from "../controllers/UserController.js";
import { getLoyaltyProgramPartners } from "../controllers/LoyaltyProgramAdminController.js";
import { authMiddleware, isGucMember, canViewLoyaltyPartners } from "../middleware/auth.js";
import { get } from "http";

const router = express.Router();

// ... (existing routes)

// Route for a user to rate an event
router.post(
  "/events/:eventId/rate",
  authMiddleware, // Protect the route
  rateEvent
);

// Route to get all ratings for a specific event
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

// This route handles creating a payment intent for card payments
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

// This route handles sending workshop certificates
router.post(
  "/workshops/:id/send-certificates",
  authMiddleware, // Protects the route
  sendWorkshopCertificates
);
// Favorites routes
router.post('/favorites', authMiddleware, isGucMember, addFavoriteEvent);
router.delete('/favorites/:eventId', authMiddleware, isGucMember, removeFavoriteEvent);
router.get('/favorites', authMiddleware, isGucMember, getFavoriteEvents);

// Loyalty Program Partners route (for viewing approved partners)
router.get('/loyalty-program/partners', authMiddleware, canViewLoyaltyPartners, getLoyaltyProgramPartners);

// get details of a user with their id
// IMPORTANT: This parameterized route must be last to avoid capturing other GET routes.
router.get("/:id", authMiddleware, getUserById);


export default router;