import Event from '../models/Event.js';
import VendorApplication from '../models/vendorApplication.js';
import Registration from '../models/Registration.js';
import xlsx from 'xlsx';
import dayjs from 'dayjs';
import User from '../models/User.js';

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
 * @desc    Export registrations for a specific event to an XLSX file.
 * @route   GET /api/events-office/events/:id/registrations/export
 * @access  Private (Events Office)
 */
export const exportEventRegistrations = async (req, res, next) => {
  try {
    const { id } = req.params;

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found.' });
    }

    // As per the requirement, do not export for conferences
    if (event.type === 'conference') {
      return res
        .status(400)
        .json({ message: 'Export is not available for conferences.' });
    }

    // Find all registrations for this event and populate user details
    const registrations = await Registration.find({ event: id }).populate(
      'user',
      'firstName lastName email gucId'
    );

    if (registrations.length === 0) {
      return res
        .status(404)
        .json({ message: 'No registrations found for this event.' });
    }

    // Prepare data for the XLSX sheet
    const dataForSheet = registrations.map((reg) => ({
      'First Name': reg.user?.firstName || 'N/A',
      'Last Name': reg.user?.lastName || 'N/A',
      Email: reg.user?.email || 'N/A',
      'GUC ID': reg.user?.gucId || 'N/A',
      'Registered At': dayjs(reg.registeredAt).format('YYYY-MM-DD HH:mm:ss'),
    }));

    // Create workbook and sheet
    const workbook = xlsx.utils.book_new();
    const worksheet = xlsx.utils.json_to_sheet(dataForSheet);

    // Auto-size columns based on content length
    const columnWidths = Object.keys(dataForSheet[0]).map((key) => ({
      wch: Math.max(
        key.length + 2,
        ...dataForSheet.map((r) => (r[key] ? r[key].toString().length : 0))
      ),
    }));
    worksheet['!cols'] = columnWidths;

    // Bold header row
    const range = xlsx.utils.decode_range(worksheet['!ref']);
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const cellAddress = xlsx.utils.encode_cell({ r: 0, c: C });
      const cell = worksheet[cellAddress];
      if (cell && cell.s) {
        cell.s.font = { bold: true };
      } else if (cell) {
        cell.s = { font: { bold: true } };
      }
    }

    // Append sheet to workbook
    xlsx.utils.book_append_sheet(workbook, worksheet, 'Registrations');

    // Generate buffer
    const buffer = xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    // Sanitize file name
    const safeTitle = event.title.replace(/[^a-z0-9]/gi, '_').toLowerCase();

    // Set headers for download
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="registrations_${safeTitle}_${id}.xlsx"`
    );
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );

    res.status(200).send(buffer);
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

/**
 * @desc    Get all users with the 'vendor' role
 * @route   GET /api/events-office/vendors
 * @access  Private (Events Office, Admin)
 */
export async function getAllVendors(req, res, next) {
  try {
    // Find all users where the role is 'vendor'
    const vendors = await User.find({ role: "vendor" }).select(
      "-passwordHash -emailVerificationToken -passwordResetToken"
    );

    if (!vendors || vendors.length === 0) {
      return res.status(404).json({ message: "No vendors found." });
    }

    res.status(200).json({
      message: "Vendors fetched successfully.",
      vendors,
    });
  } catch (error) {
    next(error);
  }
}