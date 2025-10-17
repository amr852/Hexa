import Event from '../models/Event.js';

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
      registrationDeadline,
    } = req.body;

    const newTrip = new Event({
      title: name,
      description: description,
      type: 'trip',
      organizer: req.user._id, // Use the authenticated user's ID
      startDate,
      endDate,
      location: typeof location === 'string' ? { campus: location } : location,
      capacity,
      spotsRemaining: capacity,
      price,
      meta: {
        registrationDeadline,
      },
      status: 'published',
    });

    const savedTrip = await newTrip.save();
    res.status(201).json({ message: 'Trip created successfully', data: savedTrip });
  } catch (error) {
    res.status(500).json({ message: 'Error creating trip', error: error.message });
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
    const updateData = { ...otherUpdates };
    if (name) updateData.title = name;

    // ✅ Handle simple location input from text field
    if (location && typeof location === 'string') {
      updateData.location = {
        ...trip.location?._doc, // preserve other subfields if any
        campus: location.trim(),
      };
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