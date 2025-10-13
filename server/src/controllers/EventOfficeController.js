import Event from '../models/Event.js';

export async function getWorkshops (req, res) {
  try {
      // Fetch all workshops for the events office to manage.
      // The frontend will filter by status (e.g., 'pending').
      const workshops = await Event.find({ type: 'workshop' }).populate('organizer', 'firstName lastName').sort({ createdAt: -1 });
      res.status(200).json({
        message: 'workshops fetched successfully',
        data: workshops,
      });
    } catch (error) {
      res.status(500).json({ message: 'Error fetching workshops', error: error.message });
    }
}

export async function getBooths (req, res) {
  try {
      const booths = await Event.find({ type: 'booth', status: 'accepted' }).sort({ createdAt: -1 });
      res.status(200).json({
        message: 'booths fetched successfully',
        data: booths,
      });
    } catch (error) {
      res.status(500).json({ message: 'Error fetching booths', error: error.message });
    }
}
