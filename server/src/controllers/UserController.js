import mongoose from "mongoose";
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import mongoose from "mongoose";

export const registerForTripOrWorkshop = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { eventId } = req.body;

    // --- Validate eventId ---
    if (!eventId || !mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({ message: "Valid Event ID is required." });
    }

    // --- Check if already registered ---
    const existingRegistration = await Registration.findOne({ user: userId, event: eventId });
    if (existingRegistration) {
      return res.status(409).json({ message: "User is already registered for this event." });
    }

    // --- Atomically check event type & decrement spots ---
    const event = await Event.findOneAndUpdate(
      { 
        _id: eventId, 
        type: { $in: ["workshop", "trip"] }, 
        $or: [
          { capacity: { $exists: false } }, 
          { spotsRemaining: { $gt: 0 } }
        ] 
      },
      { $inc: { spotsRemaining: -1 } },
      { new: true }
    );

    if (!event) {
      return res.status(400).json({ message: "Event not found, not valid type, or no spots available." });
    }

    // --- Create registration ---
    const newRegistration = new Registration({
      user: userId,
      event: eventId,
      status: "registered"
    });

    await newRegistration.save();

    return res.status(201).json({
      message: `Successfully registered for the ${event.type}.`,
      registration: newRegistration,
      event: {
        id: event._id,
        title: event.title,
        type: event.type,
        spotsRemaining: event.spotsRemaining,
        capacity: event.capacity
      }
    });

  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "User already registered for this event." });
    }
    next(err);
  }
};
