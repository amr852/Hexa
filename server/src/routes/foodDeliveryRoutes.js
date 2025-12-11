import { Router } from "express";
import {
  applyForFoodDelivery,
  getFoodDeliveryStatus,
  cancelFoodDelivery,
  getAllApplications,
  updateApplicationStatus,
  payForFoodDelivery,
  getApprovedApplications,
  getApplicationById,
  addMenuItem,
  removeMenuItem,
  toggleMenuItemAvailability,
} from "../controllers/foodDeliveryController.js";
import { authMiddleware, isVendor, isEventsOffice } from "../middleware/auth.js";

const router = Router();

// Apply for food delivery service
import upload from '../middleware/upload.js';
router.post("/apply", authMiddleware, isVendor, upload.fields([{ name: 'serviceImage', maxCount: 1 }, { name: 'menuItemImages' }]), applyForFoodDelivery);

// Get application status
router.get("/status", authMiddleware, isVendor, getFoodDeliveryStatus);

// Cancel application
router.delete("/cancel", authMiddleware, isVendor, cancelFoodDelivery);

// Pay for application
router.post("/pay", authMiddleware, isVendor, payForFoodDelivery);

// --- Management Routes (Events Office & Admin) ---

// Get all applications
router.get(
  "/manage/applications",
  authMiddleware,
  isEventsOffice,
  getAllApplications
);

// Update application status (approve/reject)
router.patch(
  "/manage/applications/:id/status",
  authMiddleware,
  isEventsOffice,
  updateApplicationStatus
);

// --- Menu Management Routes ---
router.post("/:id/menu", authMiddleware, isVendor, upload.single('image'), addMenuItem);
router.delete("/:id/menu/:itemId", authMiddleware, isVendor, removeMenuItem);
router.patch("/:id/menu/:itemId/toggle-availability", authMiddleware, isVendor, toggleMenuItemAvailability);

// --- Public / Member Routes ---
router.get("/approved", authMiddleware, getApprovedApplications);
router.get("/approved/:id", authMiddleware, getApplicationById);

export default router;
