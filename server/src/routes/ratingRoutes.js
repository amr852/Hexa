import express from "express";
import {
  addRating,
  updateRating,
  getRatingsForEvent,
  deleteRating,
} from "../controllers/RatingController.js";
import { authMiddleware, isAdmin } from "../middleware/auth.js";

const router = express.Router();

// Add a rating to an event
router.post("/", authMiddleware, addRating);

// Update a rating
router.put("/:ratingId", authMiddleware, updateRating);

// Get all ratings for a specific event
router.get("/event/:eventId", authMiddleware, getRatingsForEvent);

// Delete a rating (Admin or Author)
router.delete("/:ratingId", authMiddleware, deleteRating);

export default router;
