import Registration from "../models/Registration.js";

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