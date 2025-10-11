
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import User from "../models/User.js";



export const registerForTripOrWorkshop = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { eventId, email, firstName, lastName, gucId } = req.body;

    // Validate required fields
    if (!eventId) {
      return res.status(400).json({ message: "Choose an event to register" });
    }
    if (!email || !firstName || !lastName || !gucId) {
      return res.status(400).json({ message: "Email, first name, last name, and GUC ID are required" });
    }

    // Find the event
    const eventFound = await Event.findById(eventId);
    if (!eventFound) {
      return res.status(404).json({ message: "Event not found" });
    }

    // Check event type
    if (eventFound.type !== "trip" && eventFound.type !== "workshop") {
      return res.status(400).json({ message: "You can only register for trips or workshops" });
    }

    // Verify the provided details match the authenticated user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.email.toLowerCase() !== email.toLowerCase() || 
        user.firstName !== firstName || 
        user.lastName !== lastName || 
        user.gucId !== gucId) {
      return res.status(400).json({ message: "Provided information does not match your registered account" });
    }

    // Check if already registered
    const existingRegistration = await Registration.findOne({ 
      event: eventId, 
      user: userId 
    });

    if (existingRegistration) {
      return res.status(409).json({ message: "You have already registered for this event" });
    }

    // Check available spots
    if (eventFound.spotsRemaining <= 0) {
      return res.status(400).json({ message: "No available spots" });
    }

    // Decrement spots
    eventFound.spotsRemaining -= 1;
    await eventFound.save();

    // Create registration with user details
    const registration = new Registration({
      event: eventId,
      user: userId,
      firstName: firstName,
      lastName: lastName,
      email: email.toLowerCase(),
      gucId: gucId,
      status: "registered",
      registeredAt: new Date(),
      payment: { paid: false }
    });

    await registration.save();

    return res.status(201).json({
      message: "Registration successful",
      registration: {
        registrationId: registration._id,
        eventId: eventFound._id,
        eventTitle: eventFound.title,
        userName: `${registration.firstName} ${registration.lastName}`,
        userEmail: registration.email,
        gucId: registration.gucId,
        status: registration.status,
        registeredAt: registration.registeredAt
      }
    });
  } catch (error) {
    next(error);
  }
};
