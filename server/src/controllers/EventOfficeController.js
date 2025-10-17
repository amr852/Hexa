import Event from '../models/Event.js';
import VendorApplication from '../models/vendorApplication.js';
import Registration from '../models/Registration.js';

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
      const booths = await Event.find({ type: 'booth', status: 'approved' }).sort({ createdAt: -1 });
      res.status(200).json({
        message: 'booths fetched successfully',
        data: booths,
      });
    } catch (error) {
      res.status(500).json({ message: 'Error fetching booths', error: error.message });
    }
}

export async function getVendorApplications(req, res) {
  try {
    const applications = await VendorApplication.find({})
      .populate({
        path: 'vendor',
        select: 'firstName lastName vendorProfile.companyName'
      })
      .populate('bazaar', 'title')
      .sort({ appliedAt: -1 });

    res.status(200).json({
      message: 'Vendor applications fetched successfully',
      applications: applications,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching vendor applications', error: error.message });
  }
}

/**
 * Generic function for Events Office to delete any event by ID.
 */
export async function deleteEvent(req, res, next) {
  try {
    const { id } = req.params;

    // Find the event first (don't delete yet)
    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }

    // Check if there are any registrations for this event
    const registrationCount = await Registration.countDocuments({ event: id });

    if (registrationCount > 0) {
      return res.status(400).json({ 
        message: `Cannot delete this event. There are ${registrationCount} registered user(s).`,
        registeredUsers: registrationCount
      });
    }

    // If no registrations exist, proceed with deletion
    await Event.findByIdAndDelete(id);

    res.status(200).json({ message: `✅ ${event.type || 'Event'} deleted successfully.` });
  } catch (err) {
    next(err);
  }
}
