import Registration from "../models/Registration.js";
import Event from "../models/Event.js"; // Import the Event model
import User from "../models/User.js";

/**
 * @desc    Get all event registrations for the currently logged-in user
 * @route   GET /api/users/events/my-registrations
 * @access  Private
 */
export const getMyRegistrations = async (req, res, next) => {
  try {
    // The user's ID is attached to the request object by the 'protect' auth middleware
    const userId = req.user.id;

    const registrations = await Registration.find({ user: userId })
      .populate({
        path: "event",
        select: "title type startDate endDate", // Populate with necessary event details
      })
      .sort({ registeredAt: -1 }); // Show the most recent registrations first

    res.status(200).json({
      message: "Successfully fetched user registrations.",
      registrations: registrations,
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

    // Optional: Add logic here to check if registration is still open,
    // if the event is in the future, or if there are available spots.

    // 3. Create and save the new registration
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
