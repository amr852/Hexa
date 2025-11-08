import Registration from "../models/Registration.js";
import Event from "../models/Event.js";
import User from "../models/User.js";
import Rating from "../models/Rating.js"; // Import the Rating model
import Comment from "../models/Comment.js";

// ... (existing code)

/**
 * @desc    Rate an event
 * @route   POST /api/users/events/:eventId/rate
 * @access  Private
 */
export const rateEvent = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const userId = req.user.id;
    const { score, text } = req.body;

    // 1. Validate input
    if (!score || score < 1 || score > 5) {
      return res.status(400).json({ message: "Score must be a number between 1 and 5." });
    }

    // 2. Check if the event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }

    // 3. Check if the event has passed
    const now = new Date();
    if (new Date(event.endDate) > now) {
      return res.status(400).json({ message: "You can only rate events that have passed." });
    }

    // 4. Check if the user is registered for the event
    const registration = await Registration.findOne({ event: eventId, user: userId });
    if (!registration) {
      return res.status(403).json({ message: "You are not registered for this event." });
    }

    // 5. Create or update the rating
    // The unique index on {event, user} in RatingSchema will prevent duplicates
    const newRating = new Rating({
      event: eventId,
      user: userId,
      score,
      text,
    });

    await newRating.save();

    res.status(201).json({
      message: "Thank you for your feedback!",
      rating: newRating,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "You have already rated this event." });
    }
    next(error);
  }
};

// Get all ratings for a specific event
export const getRatingsForEvent = async (req, res, next) => {
  try {
    const { eventId } = req.params;

    const ratings = await Rating.find({ event: eventId })
      .populate('user', 'firstName lastName profilePicture') // Populate user details
      .sort({ createdAt: -1 }); // Sort by newest first

    res.status(200).json(ratings);
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get all event registrations for the currently logged-in user
 * @route   GET /api/users/events/my-registrations
 * @access  Private
 */
export const getMyRegistrations = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Find all ratings by the user and map them by event ID
    const userRatings = await Rating.find({ user: userId }).select('event score text');
    const ratingsMap = new Map();
    userRatings.forEach(r => ratingsMap.set(r.event.toString(), { score: r.score, text: r.text }));

    const userComments = await Comment.find({ user: userId }).select('event text');
    const commentsMap = new Map();
    userComments.forEach(c => commentsMap.set(c.event.toString(), { _id: c._id, text: c.text }));

    const registrations = await Registration.find({ user: userId })
      .populate({
        path: "event",
        select: "title type startDate endDate",
      })
      .lean()
      .sort({ registeredAt: -1 });

    // Add the `rating` and `comment` object to each registration if it exists
    const registrationsWithDetails = registrations.map(reg => ({
      ...reg,
      rating: reg.event ? ratingsMap.get(reg.event._id.toString()) : null,
      comment: reg.event ? commentsMap.get(reg.event._id.toString()) : null,
    }));

    res.status(200).json({
      message: "Successfully fetched user registrations.",
      registrations: registrationsWithDetails,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Register the current user for an event
 * @route   POST /api/users/events/register
 * @access  Private
 */
export const registerForEvent = async (req, res, next) => {
  try {
    const { eventId, firstName, lastName, email, gucId } = req.body;
    const userId = req.user.id;

    // 1. Validate input
    if (!eventId) {
      return res.status(400).json({ message: "Event ID is required." });
    }

    // 2. Check if the event exists and is available for registration
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }

    // 3. Check if user is trying to register for their own workshop
    if (event.type === 'workshop' && event.organizer.toString() === userId) {
      return res.status(403).json({ 
        message: "You cannot register for a workshop you organized." 
      });
    }

    // 4. Check if registration is still open and event is valid
    const now = new Date();
    
    // Check if event has already started or ended
    if (event.startDate && new Date(event.startDate) < now) {
      return res.status(400).json({ 
        message: "Cannot register for an event that has already started." 
      });
    }

    // Check if event has ended
    if (event.endDate && new Date(event.endDate) < now) {
      return res.status(400).json({ 
        message: "Cannot register for an event that has already ended." 
      });
    }

    // Check if registration deadline has passed (if it exists in meta or other field)
    if (event.meta?.registrationDeadline && new Date(event.meta.registrationDeadline) < now) {
      return res.status(400).json({ 
        message: "Registration deadline has passed." 
      });
    }

    // Check if there are available spots
    if (event.capacity && event.spotsRemaining !== undefined) {
      if (event.spotsRemaining <= 0) {
        return res.status(400).json({ 
          message: "This event is fully booked. No spots remaining." 
        });
      }
    }

    // Check if event status allows registration
    const allowedStatuses = ['approved', 'published'];
    if (!allowedStatuses.includes(event.status)) {
      return res.status(400).json({ 
        message: `Cannot register for this event. Event status: ${event.status}` 
      });
    }

    // 5. Create and save the new registration
    // The unique index on the Registration model will prevent duplicate entries
    const newRegistration = new Registration({
      event: eventId,
      user: userId,
      firstName,
      lastName,
      email,
      gucId,
    });

    await newRegistration.save();

    // 6. Update spotsRemaining if capacity is set
    if (event.capacity && event.spotsRemaining !== undefined) {
      event.spotsRemaining -= 1;
      await event.save();
    }

    res.status(201).json({
      message: "Successfully registered for the event!",
      registration: newRegistration,
    });
  } catch (error) {
    // Handle unique constraint violation (user already registered)
    if (error.code === 11000) {
      return res.status(409).json({ message: "You are already registered for this event." });
    }
    next(error);
  }
};

export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('email phone vendorProfile firstName lastName');
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Error fetching user", error: error.message });
  }
};
