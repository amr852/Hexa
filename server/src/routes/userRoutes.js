import express from "express";
import {
  getMyRegistrations,
  unregisterFromEvent,
  getUserById,
  registerForEvent,
  createPaymentIntent,
  sendWorkshopCertificates,
} from "../controllers/UserController.js";
import { authMiddleware } from "../middleware/auth.js";
import { get } from "http";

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

// get details of a user with their id
router.get("/:id", authMiddleware, getUserById);

export default router;