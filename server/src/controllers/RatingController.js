import Rating from "../models/Rating.js";
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import User from "../models/User.js"; // Import User model
import { sendEmail } from "../utils/sendEmail.js"; // Import email utility

// Add a rating to an event
export const addRating = async (req, res, next) => {
  try {
    const { eventId, score, text } = req.body;
    const userId = req.user.id;

    // Check if the user is registered for the event
    const registration = await Registration.findOne({
      event: eventId,
      user: userId,
    });
    if (!registration) {
      return res
        .status(403)
        .json({ message: "You are not registered for this event." });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }

    // Check if the event has started
    if (new Date(event.startDate) > new Date()) {
      return res
        .status(403)
        .json({ message: "You can only rate events that have started." });
    }

    // Check if the user has already rated (covered by schema index, but good for user-friendly message)
    const existingRating = await Rating.findOne({
      event: eventId,
      user: userId,
    });
    if (existingRating) {
      return res
        .status(403)
        .json({ message: "You have already rated this event." });
    }

    const rating = new Rating({
      event: eventId,
      user: userId,
      score,
      text,
    });

    await rating.save();
    res.status(201).json({ message: "Rating added successfully.", rating });
  } catch (err) {
    next(err);
  }
};

// Update a rating
export const updateRating = async (req, res, next) => {
  try {
    const { ratingId } = req.params;
    const { score, text } = req.body;
    const userId = req.user.id;

    const rating = await Rating.findById(ratingId);

    if (!rating) {
      return res.status(404).json({ message: "Rating not found." });
    }

    if (rating.user.toString() !== userId) {
      return res
        .status(403)
        .json({ message: "You are not authorized to edit this rating." });
    }

    if (score) rating.score = score;
    if (text !== undefined) rating.text = text;
    await rating.save();

    res.json({ message: "Rating updated successfully.", rating });
  } catch (err) {
    next(err);
  }
};

// Get all ratings for a specific event
export const getRatingsForEvent = async (req, res, next) => {
  try {
    const { eventId } = req.params;

    const ratings = await Rating.find({ event: eventId })
      .populate("user", "firstName lastName profilePicture") // Populate user details
      .sort({ createdAt: -1 }); // Sort by newest first

    res.status(200).json(ratings);
  } catch (err) {
    next(err);
  }
};

// Delete a rating
export const deleteRating = async (req, res, next) => {
  try {
    const { ratingId } = req.params;
    const { id: requestingUserId, role: requestingUserRole } = req.user;

    const rating = await Rating.findById(ratingId).populate("user");

    if (!rating) {
      return res.status(404).json({ message: "Rating not found." });
    }

    const isAuthor = rating.user._id.toString() === requestingUserId;
    const isAdmin = requestingUserRole === "admin";

    // Only the author or an admin can delete a rating
    if (!isAuthor && !isAdmin) {
      return res
        .status(403)
        .json({ message: "You are not authorized to delete this rating." });
    }

    // If an admin is deleting someone else's rating, send a notification email
    if (isAdmin && !isAuthor) {
      const subject = "Your rating has been removed";
      const text = `Hello ${rating.user.firstName},\n\nYour rating on an event has been deleted by a moderator because it was deemed inappropriate.\n\nRating text: "${rating.text}"\n\nPlease ensure your future contributions adhere to our community guidelines.\n\nThank you,\nThe Hexa Team`;

      try {
        await sendEmail(rating.user.email, subject, text);
      } catch (emailError) {
        console.error("Failed to send rating deletion email:", emailError);
      }
    }

    await Rating.findByIdAndDelete(ratingId);

    res.status(200).json({ message: "Rating deleted successfully." });
  } catch (err) {
    next(err);
  }
};
