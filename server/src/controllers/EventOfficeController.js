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

/**
 * @desc    Archive a past event
 * @route   PUT /api/events-office/events/:id/archive
 * @access  Private (Events Office)
 */
export const archiveEvent = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }
    // Optional: You could add a check to ensure only past events can be archived
    // if (new Date(event.endDate) > new Date()) {
    //   return res.status(400).json({ message: 'Cannot archive an event that has not passed yet.' });
    // }
    event.isArchived = true;
    await event.save();

    res.status(200).json({ message: 'Event archived successfully.', event });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all archived events
 * @route   GET /api/events-office/events/archived
 * @access  Private (Events Office)
 */
export const getArchivedEvents = async (req, res, next) => {
  try {
    const archivedEvents = await Event.find({ isArchived: true })
      .populate('organizer', 'firstName lastName')
      .sort({ endDate: -1 }); // Sort by when they ended, most recent first

    res.status(200).json({
      message: 'Archived events fetched successfully.',
      events: archivedEvents,
    });
  } catch (error) {
    next(error);
  }
};
// In EventOfficeController.js - ADD THIS NEW FUNCTION

export async function getPendingVendorApplications(req, res) {
  try {
    const applications = await VendorApplication.find({
      status: { $in: ['pending', 'in_poll'] }
    })
      .populate({
        path: 'vendor',
        select: 'firstName lastName vendorProfile.companyName email'
      })
      .populate('bazaar', 'title startDate location')
      .populate('currentPollId', 'question status')
      .sort({ appliedAt: -1 });

    res.status(200).json({
      message: 'Pending vendor applications fetched successfully',
      total: applications.length,
      applications: applications,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching pending vendor applications', error: error.message });
  }
}