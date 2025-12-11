import { Router } from "express";
import authRoutes from "./auth.routes.js";
import adminRoutes from "./adminRoutes.js";
import EventsOfficeRoutes from "./EventsOfficeRoutes.js";
import gymSessionRoutes from "./gymSessionRoutes.js";
import tripsRoutes from "./tripsRoutes.js";
import bazaarRoutes from "./bazaarRoutes.js";
import workshopRoutes from "./workshopRoutes.js";
import commentRoutes from "./commentRoutes.js";
// Import other route files as you create them
import chatRoutes from './chatRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import userRoutes from './userRoutes.js';
import professorRoutes from './professorRoutes.js';
import studentRoutes from './studentRoutes.js';
// import eventRoutes from './events.routes.js';
import vendorRoutes from './vendorRoutes.js';
import walletRoutes from './walletRoutes.js';
import transactionRoutes from './transactionRoutes.js';
import EventsReportRoutes from './EventsReportRoutes.js';
import RatingRoutes from './ratingRoutes.js';
import ticketRoutes from './ticketRoutes.js'; // Import ticket routes

import pollRoutes from "./PollRoutes.js";
import foodDeliveryRoutes from "./foodDeliveryRoutes.js";
import cartRoutes from "./cartRoutes.js";

import orderRoutes from "./orderRoutes.js";

const router = Router();

// API health check
router.get("/", (req, res) => {
  res.json({ status: "API is running" });
});

router.use("/auth", authRoutes);
router.use("/admin", adminRoutes);
router.use("/events-office", EventsOfficeRoutes);
router.use("/gym-sessions", gymSessionRoutes);
router.use("/trips", tripsRoutes);
router.use("/bazaar", bazaarRoutes);
router.use("/workshop", workshopRoutes);
router.use("/comments", commentRoutes);
router.use("/ratings", RatingRoutes);

router.use('/chat', chatRoutes);
router.use('/notifications', notificationRoutes);

// router.use('/events', eventRoutes);
router.use("/users", userRoutes);
router.use("/professor", professorRoutes);
router.use("/student", studentRoutes);
router.use("/vendor", vendorRoutes);
router.use("/wallet", walletRoutes);
router.use("/transactions", transactionRoutes);
router.use('/tickets', ticketRoutes);
router.use("/reports", EventsReportRoutes);
router.use("/polls", pollRoutes);
router.use("/food-delivery", foodDeliveryRoutes);
router.use("/cart", cartRoutes);
router.use("/orders", orderRoutes);

export default router;
