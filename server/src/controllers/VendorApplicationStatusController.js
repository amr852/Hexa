import VendorApplication from '../models/vendorApplication.js';
import Event from '../models/Event.js';

/**
 * Accept a vendor application
 */
export const acceptApplication = async (req, res, next) => {
  try {
    const { appId } = req.params;
    const application = await VendorApplication.findById(appId).populate({
      path: 'vendor', select: 'vendorProfile.companyName'
    });

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (application.status === 'accepted') {
      return res.status(400).json({ message: 'This application has already been accepted.' });
    }

    application.status = 'accepted';
    application.reviewedBy = req.user.id;
    application.reviewedAt = new Date();

    // If it's a bazaar application, add the vendor to the bazaar's event document
    if (application.applicationType === 'bazaar' && application.bazaar) {
      await Event.findByIdAndUpdate(application.bazaar, {
        $addToSet: { vendors: application.vendor } // Use $addToSet to avoid duplicate entries
      });
    } else if (application.applicationType === 'booth') {
      // For standalone booths, create a new Event document
      const startDate = new Date(application.reviewedAt);
      const endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + (parseInt(application.duration) * 7)); // Calculate end date based on duration in weeks

      const boothEvent = new Event({
        title: `Booth for ${application.vendor?.vendorProfile?.companyName || 'Vendor'} at ${application.location}`,
        type: 'booth',
        organizer: application.vendor,
        organizerType: 'vendor',
        startDate: startDate,
        endDate: endDate,
        location: { room: application.location }, // Assuming location string maps to a room/area
        status: 'approved',
      });
      await boothEvent.save();
    }

    await application.save();

    res.status(200).json({ message: 'Application accepted successfully', application });
  } catch (err) {
    next(err);
  }
};

/**
 * Reject a vendor application
 */
export const rejectApplication = async (req, res, next) => {
  try {
    const { appId } = req.params;
    const { rejectionReason } = req.body;

    if (!rejectionReason) {
      return res.status(400).json({ message: 'Rejection reason is required' });
    }

    const application = await VendorApplication.findById(appId);

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    application.status = 'rejected';
    application.rejectionReason = rejectionReason;
    application.reviewedBy = req.user.id;
    application.reviewedAt = new Date();
    await application.save();

    res.status(200).json({ message: 'Application rejected successfully', application });
  } catch (err) {
    next(err);
  }
};