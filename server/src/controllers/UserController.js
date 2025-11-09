import Registration from "../models/Registration.js";
import Event from "../models/Event.js";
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

    // 3. Check if user is trying to register for their own workshop
    if (event.type === 'workshop' && event.organizer.toString() === userId) {
      return res.status(403).json({ 
        message: "You cannot register for a workshop you organized." 
      });
    }

    // 4. ✅ Check if user's role is allowed
    if (event.allowedRoles && event.allowedRoles.length > 0) {
      if (!event.allowedRoles.includes(req.user.role)) {
        return res.status(403).json({
          message: `This event is only available for the following roles: ${event.allowedRoles.join(', ')}.`
        });
      }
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

/**
 * @desc    Add an event to the user's favorites list
 * @route   POST /api/users/favorites
 * @access  Private (GUC Members)
 */
export const addFavoriteEvent = async (req, res) => {
  try {
    const { eventId } = req.body;
    const userId = req.user.id; // From authMiddleware

    if (!eventId) {
      return res.status(400).json({ message: 'Event ID is required.' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Check if the event is already favorited
    if (user.favorites.includes(eventId)) {
      return res.status(409).json({ message: 'Event already in favorites.' });
    }

    user.favorites.push(eventId);
    await user.save();

    res.status(200).json({ message: 'Event added to favorites successfully.', favorites: user.favorites });
  } catch (error) {
    console.error('Error adding favorite event:', error);
    res.status(500).json({ message: 'Server error while adding favorite event.' });
  }
};

/**
 * @desc    Remove an event from the user's favorites list
 * @route   DELETE /api/users/favorites/:eventId
 * @access  Private (GUC Members)
 */
export const removeFavoriteEvent = async (req, res) => {
  try {
    const { eventId } = req.params;
    const userId = req.user.id;

    await User.findByIdAndUpdate(userId, { $pull: { favorites: eventId } });

    res.status(200).json({ message: 'Event removed from favorites successfully.' });
  } catch (error) {
    console.error('Error removing favorite event:', error);
    res.status(500).json({ message: 'Server error while removing favorite event.' });
  }
};

/**
 * @desc    Get all favorite events for the logged-in user
 * @route   GET /api/users/favorites
 * @access  Private (GUC Members)
 */
export const getFavoriteEvents = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId).populate('favorites');

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    res.status(200).json({ favorites: user.favorites });
  } catch (error) {
    console.error('Error fetching favorite events:', error);
    res.status(500).json({ message: 'Server error while fetching favorite events.' });
  }
};
