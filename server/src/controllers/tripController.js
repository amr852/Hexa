import Event from "../models/Event.js";
import Notification from "../models/Notification.js";

export const createTrip = async (req, res) => {
  try {
    const {
      name,
      location,
      price,
      startDate,
      endDate,
      description,
      capacity,
      meta,
      allowedRoles,
    } = req.body;

    // --- Validation ---
    if (!name || !location || !startDate || !endDate) {
      return res.status(400).json({
        message: "Name, location, start date, and end date are required.",
      });
    }
    if (new Date(endDate) <= new Date(startDate)) {
      return res
        .status(400)
        .json({ message: "End date must be after the start date." });
    }

    // --- Normalize location ---
    const normalizedLocation =
      typeof location === "string" ? { campus: location } : location || { campus: "Unknown" };

    // --- Create Trip Event ---
    const newTrip = new Event({
      title: name,
      description,
      type: "trip",
      organizer: req.user._id,
      startDate,
      endDate,
      location: normalizedLocation,
      capacity,
      spotsRemaining: capacity,
      price,
      allowedRoles: allowedRoles || [],
      meta: meta || {},
      status: "published",
    });

    const savedTrip = await newTrip.save();

    // --- Broadcast Notification ---
    await Notification.create({
      isBroadcast: true,
      targetRoles: allowedRoles.length > 0 ? allowedRoles : ["student", "staff", "professor", "events_office"],
      type: "event_created",
      title: "New Trip Created",
      message: `A new trip "${name}" has been created and will take place from ${new Date(
        startDate
      ).toLocaleDateString()} to ${new Date(endDate).toLocaleDateString()}.`,
      data: {
        eventId: savedTrip._id,
        eventType: "trip",
        eventTitle: name,
        startDate,
        endDate,
        location: normalizedLocation,
        price,
      },
      readBy: [],
    });

    res
      .status(201)
      .json({ message: "Trip created successfully", data: savedTrip });
  } catch (error) {
    res.status(500).json({ message: "Error creating trip", error: error.message });
  }
};


export const getTrips = async (req, res) => {
  try {
    const trips = await Event.find({ type: 'trip' }).sort({ createdAt: -1 });
    res.status(200).json({
      message: 'Trips fetched successfully',
      data: trips,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching trips', error: error.message });
  }
};

export const getTripById = async (req, res) => {
  try {
    const trip = await Event.findById(req.params.id);
    if (!trip || trip.type !== 'trip') {
      return res.status(404).json({ message: 'Trip not found' });
    }
    res.status(200).json({
      message: 'Trip fetched successfully',
      data: trip,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching trip', error: error.message });
  }
};

export const updateTrip = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, location, ...otherUpdates } = req.body;

    // Find the trip first (existence + authorization check)
    const trip = await Event.findOne({ _id: id, type: 'trip' });
    if (!trip) {
      return res.status(404).json({ message: 'Trip not found.' });
    }

    // Authorization check
    if (
      trip.organizer.toString() !== req.user._id.toString() &&
      !['admin', 'events_office'].includes(req.user.role)
    ) {
      return res.status(403).json({
        message: 'Forbidden: You are not authorized to update this trip.',
      });
    }

    // Prepare update data
    const updateData = { ...otherUpdates, allowedRoles: req.body.allowedRoles };
    if (name) updateData.title = name;

    // ✅ Handle simple location input from text field
    if (location && typeof location === 'string') {
      updateData.location = {
        ...trip.location?._doc, // preserve other subfields if any
        campus: location.trim(),
      };
    }

    // ✅ Robustly handle registration deadline from either root or meta
    const newRegistrationDeadline = req.body.registrationDeadline || req.body.meta?.registrationDeadline;
    if (newRegistrationDeadline) {
      // Ensure 'meta' exists and update the deadline
      updateData.meta = { ...trip.meta, ...updateData.meta, registrationDeadline: newRegistrationDeadline };
      // Clean up top-level field if it exists to avoid confusion
      delete otherUpdates.registrationDeadline;
    }

    // Update trip
    const updatedTrip = await Event.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      message: 'Trip updated successfully',
      data: updatedTrip,
    });
  } catch (error) {
    res.status(500).json({
      message: 'Error updating trip',
      error: error.message,
    });
  }
};



export const deleteTrip = async (req, res) => {
  try {
    const { id } = req.params;

    const trip = await Event.findOne({ _id: id, type: 'trip' });

    if (!trip) {
      return res.status(404).json({ message: 'Trip not found.' });
    }

    // Authorization check: User must be the organizer or an admin/events_office
    if (trip.organizer.toString() !== req.user._id.toString() && !['admin', 'events_office'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: You are not authorized to delete this trip.' });
    }

    // If authorized, proceed with deletion
    await Event.deleteOne({ _id: id });

    res.status(200).json({ message: 'Trip deleted successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting trip', error: error.message });
  }
};