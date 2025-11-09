import VendorApplication from '../models/vendorApplication.js';
import Event from '../models/Event.js';

/**
 * Accept a vendor application
 */
export const acceptApplication = async (req, res, next) => {
  try {
    const { appId } = req.params;

    const application = await VendorApplication.findById(appId).populate({
      path: "vendor",
      select: "vendorProfile.companyName",
    });

    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }
    if (application.status === 'in_poll') {
  return res.status(400).json({
      message: "Application is currently in a poll and cannot be manually accepted/rejected."
  });
}

    if (application.status === "accepted") {
      return res
        .status(400)
        .json({ message: "This application has already been accepted." });
    }

    // Update application status and reviewer info
    application.status = "accepted";
    application.reviewedBy = req.user.id;
    application.reviewedAt = new Date();
    application.currentPollId = null;

    let updatedEvent = null;

    if (application.applicationType === "bazaar" && application.bazaar) {
      // ✅ Add vendor to existing Bazaar event
      updatedEvent = await Event.findByIdAndUpdate(
        application.bazaar,
        { $addToSet: { vendors: application.vendor } },
        { new: true }
      );
    } else if (application.applicationType === "booth") {
      // ✅ Create a new Booth event and include this vendor
      const startDate = new Date(application.reviewedAt);
      const endDate = new Date(startDate);
      endDate.setDate(
        startDate.getDate() + parseInt(application.duration) * 7
      );

      const boothEvent = new Event({
        title: `Booth for ${
          application.vendor?.vendorProfile?.companyName || "Vendor"
        } at ${application.location}`,
        type: "booth",
        organizer: application.vendor,
        organizerType: "vendor",
        startDate,
        endDate,
        location: { 
        campus: null,
        building: null,
        room: application.location,
        city: null
    },
        status: "approved",
        vendors: [application.vendor], // ✅ vendor automatically added to vendors array
      });

      updatedEvent = await boothEvent.save();

      // Link the event back to the application if needed
      application.boothEvent = updatedEvent._id;
    }

    await application.save();

    res.status(200).json({
      message: "Application accepted successfully",
      application,
      event: updatedEvent,
    });
  } catch (err) {
    console.error("Error in acceptApplication:", err);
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
    if (application.status === 'in_poll') {
  return res.status(400).json({
      message: "Application is currently in a poll and cannot be manually accepted/rejected."
  });
}

    application.status = 'rejected';
    application.rejectionReason = rejectionReason;
    application.reviewedBy = req.user.id;
    application.reviewedAt = new Date();
    application.currentPollId = null;
    await application.save();

    res.status(200).json({ message: 'Application rejected successfully', application });
  } catch (err) {
    next(err);
  }
};