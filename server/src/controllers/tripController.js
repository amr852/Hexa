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
      organizerId,
    } = req.body;

    if (!organizerId) {
      return res.status(400).json({ message: 'Bad Request: organizerId is required in the request body for testing.' });
    }

    const newTrip = new Event({
      title: name,
      description: description,
      type: 'trip',
      organizer: organizerId,
      startDate,
      endDate,
      location,
      capacity,
      spotsRemaining: capacity,
      price,
      meta: {
        registrationDeadline,
      },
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
    const { name, ...otherUpdates } = req.body;

    const updateData = { ...otherUpdates };
    if (name) {
      updateData.title = name;
    }
    
    const updatedTrip = await Event.findOneAndUpdate(
      { _id: id, type: 'trip' },
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!updatedTrip) {
      return res.status(404).json({ message: 'Trip not found.' });
    }

    res.status(200).json({ message: 'Trip updated successfully', data: updatedTrip });
  } catch (error) {
    res.status(500).json({ message: 'Error updating trip', error: error.message });
  }
};

export const deleteTrip = async (req, res) => {
  try {
    const { id } = req.params;

    const deletedTrip = await Event.findOneAndDelete({ _id: id, type: 'trip' });

    if (!deletedTrip) {
      return res.status(404).json({ message: 'Trip not found.' });
    }

    res.status(200).json({ message: 'Trip deleted successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting trip', error: error.message });
  }
};
