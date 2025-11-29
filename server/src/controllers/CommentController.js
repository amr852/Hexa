import Comment from "../models/Comment.js";
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import User from "../models/User.js"; // Import User model
import { sendEmail } from "../utils/sendEmail.js"; // Import email utility

// Add a comment to an event
export const addComment = async (req, res, next) => {
  try {
    const { eventId, text } = req.body;
    const userId = req.user.id;

    // Check if the user is registered for the event and has attended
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
        .json({ message: "You can only comment on events that have started." });
    }

    // Check if the user has already commented
    const existingComment = await Comment.findOne({
      event: eventId,
      user: userId,
    });
    if (existingComment) {
      return res
        .status(403)
        .json({ message: "You have already commented on this event." });
    }

    const comment = new Comment({
      event: eventId,
      user: userId,
      text,
    });

    await comment.save();
    res.status(201).json({ message: "Comment added successfully.", comment });
  } catch (err) {
    next(err);
  }
};

// Update a comment
export const updateComment = async (req, res, next) => {
  try {
    const { commentId } = req.params;
    const { text } = req.body;
    const userId = req.user.id;

    const comment = await Comment.findById(commentId);

    if (!comment) {
      return res.status(404).json({ message: "Comment not found." });
    }

    if (comment.user.toString() !== userId) {
      return res
        .status(403)
        .json({ message: "You are not authorized to edit this comment." });
    }

    comment.text = text;
    await comment.save();

    res.json({ message: "Comment updated successfully.", comment });
  } catch (err) {
    next(err);
  }
};

// Get all comments for a specific event
export const getCommentsForEvent = async (req, res, next) => {
  try {
    const { eventId } = req.params;

    const comments = await Comment.find({ event: eventId })
      .populate("user", "firstName lastName profilePicture") // Populate user details
      .sort({ createdAt: -1 }); // Sort by newest first

    res.status(200).json(comments);
  } catch (err) {
    next(err);
  }
};

// Delete a comment
export const deleteComment = async (req, res, next) => {
  try {
    const { commentId } = req.params;
    const { id: requestingUserId, role: requestingUserRole } = req.user;

    const comment = await Comment.findById(commentId).populate("user");

    if (!comment) {
      return res.status(404).json({ message: "Comment not found." });
    }

    const isAuthor = comment.user._id.toString() === requestingUserId;
    const isAdmin = requestingUserRole === "admin";

    // Only the author or an admin can delete a comment
    if (!isAuthor && !isAdmin) {
      return res
        .status(403)
        .json({ message: "You are not authorized to delete this comment." });
    }

    // If an admin is deleting someone else's comment, send a notification email
    if (isAdmin && !isAuthor) {
      const subject = "Your comment has been removed";
      const text = `Hello ${comment.user.firstName},\n\nYour comment on an event has been deleted by a moderator because it was deemed inappropriate.\n\nComment text: "${comment.text}"\n\nPlease ensure your future comments adhere to our community guidelines.\n\nThank you,\nThe Hexa Team`;

      try {
        await sendEmail(comment.user.email, subject, text);
      } catch (emailError) {
        console.error("Failed to send comment deletion email:", emailError);
        // We can decide if this should be a critical error or just logged
      }
    }

    await Comment.findByIdAndDelete(commentId);

    res.status(200).json({ message: "Comment deleted successfully." });
  } catch (err) {
    next(err);
  }
};
