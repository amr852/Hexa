
import Comment from '../models/Comment.js';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';
import User from '../models/User.js'; // Import User model

// Add a comment to an event
export const addComment = async (req, res, next) => {
  try {
    const { eventId, text } = req.body;
    const userId = req.user.id;

    // Check if the user is registered for the event and has attended
    const registration = await Registration.findOne({ event: eventId, user: userId });
    if (!registration) {
      return res.status(403).json({ message: "You are not registered for this event." });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }

    // Check if the event has passed
    if (new Date(event.endDate) > new Date()) {
      return res.status(403).json({ message: "You can only comment on past events." });
    }

    // Check if the user has already commented
    const existingComment = await Comment.findOne({ event: eventId, user: userId });
    if (existingComment) {
      return res.status(403).json({ message: "You have already commented on this event." });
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
      return res.status(403).json({ message: "You are not authorized to edit this comment." });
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
      .populate('user', 'firstName lastName profilePicture') // Populate user details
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

    const comment = await Comment.findByIdAndDelete(commentId);

    if (!comment) {
      return res.status(404).json({ message: "Comment not found." });
    }

    res.status(200).json({ message: "Comment deleted successfully." });
  } catch (err) {
    next(err);
  }
};
