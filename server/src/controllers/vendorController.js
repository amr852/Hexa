import Event from "../models/Event.js";
import VendorApplication from "../models/vendorApplication.js";
import cloudinary from "../config/cloudinary.js"; // ✅ Import Cloudinary
import Document from "../models/Document.js"; // Ensure Document model is imported
import asyncHandler from 'express-async-handler';
import Notification from "../models/Notification.js";
import LoyaltyProgramApplication from "../models/LoyaltyProgramApplication.js";
import User from "../models/User.js"; // Assuming User model is in this path
import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js";
import { sendPaymentReceipt } from "../utils/sendEmail.js";

const formatLocation = (loc) => {
  if (!loc) return "N/A";
  const parts = [loc.room, loc.building, loc.campus, loc.city].filter(Boolean);
  return parts.join(", ");
};

/**
 * Get all upcoming/published bazaars
 * GET /api/vendor/bazaars
 */
export const getUpcomingBazaars = async (req, res, next) => {
  try {
    const now = new Date();
    
    const bazaars = await Event.find({
      type: 'bazaar',
      status: { $in: ['approved', 'published'] },
      startDate: { $gte: now }
    })
    .populate('location') // ✅ POPULATE THE LOCATION FIELD
    .select('title description startDate endDate location capacity')
    .sort({ startDate: 1 });
    
    res.json({
      message: "Bazaars retrieved successfully",
      total: bazaars.length,
      bazaars: bazaars.map(b => ({
        id: b._id,
        name: b.title,
        description: b.description,
        date: b.startDate,
        endDate: b.endDate,
        location: formatLocation(b.location),
        capacity: b.capacity
      }))
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Apply to join a bazaar
 * POST /api/vendor/apply-bazaar
 */
export const applyToBazaar = asyncHandler(async (req, res, next) => {
  // Assumes 'upload.array('attendeeIdImages')' middleware is used in the route
  try {
    const { bazaarId, boothSize } = req.body;
    let attendees = req.body.attendees; // Expecting a JSON string

    // Parse attendees if it's a string
    if (typeof attendees === 'string') {
      try {
        attendees = JSON.parse(attendees);
      } catch (e) {
        return res.status(400).json({ message: "Invalid attendees format" });
      }
    }

    if (!bazaarId) return res.status(400).json({ message: "Bazaar ID is required" });
    if (!boothSize) return res.status(400).json({ message: "Booth size is required" });
    if (!attendees || !Array.isArray(attendees) || attendees.length < 1 || attendees.length > 5) {
      return res.status(400).json({ message: "Attendees must be between 1 and 5" });
    }

    // ✅ Backend validation: Ensure number of files matches number of attendees
    if (!req.files || req.files.length !== attendees.length) {
      return res.status(400).json({ message: "An ID image is required for each attendee." });
    }

    const bazaar = await Event.findById(bazaarId);
    if (!bazaar || bazaar.type !== "bazaar")
      return res.status(404).json({ message: "Bazaar not found" });

    const existingApplication = await VendorApplication.findOne({
      vendor: req.user.id,
      bazaar: bazaarId,
      applicationType: "bazaar",
      status: { $in: ["pending", "accepted", "in_poll"] }
    });

    if (existingApplication) {
      return res.status(400).json({
        message: "You have already applied to this bazaar",
        status: existingApplication.status
      });
    }

    // ✅ Upload attendee ID images to Cloudinary and map URLs
    if (req.files && req.files.length > 0) {
      const uploadPromises = req.files.map(file => {
        const b64 = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
        return cloudinary.uploader.upload(b64, { folder: "attendee-ids" });
      });

      const uploadResults = await Promise.all(uploadPromises);

      // Assign the secure URLs to the corresponding attendees
      uploadResults.forEach((result, index) => {
        if (attendees[index]) {
          attendees[index].idImage = result.secure_url;
        }
      });
    }

    const application = new VendorApplication({
      vendor: req.user.id,
      applicationType: "bazaar",
      bazaar: bazaarId,
      boothSize,
      attendees,
      status: "pending"
    });

    await application.save();

    // Vendor name
    const vendorName =
      req.user.vendorProfile?.companyName ||
      req.user.name ||
      "Vendor";

    // 📢 Broadcast notification for pending vendor request
    await Notification.create({
      isBroadcast: true,
      targetRoles: ["admin", "events_office"],
      type: "vendor_request",
      title: "New Bazaar Vendor Application",
      message: `${vendorName} has applied to join the bazaar "${bazaar.title}".`,
      data: {
        applicationId: application._id,
        bazaarId: bazaar._id,
        vendorId: req.user.id
      }
    });

    res.status(201).json({
      message: "✅ Bazaar application submitted successfully",
      application: {
        id: application._id,
        bazaarId: bazaar._id,
        bazaarName: bazaar.title,
        status: application.status,
        appliedAt: application.appliedAt
      }
    });
  } catch (err) {
    next(err);
  }
});


/**
 * Apply for a standalone booth
 * POST /api/vendor/apply-booth
 */
export const applyForBooth = asyncHandler(async (req, res, next) => {
  // Assumes 'upload.array('attendeeIdImages')' middleware is used in the route
  try {
    const { location, duration, boothSize } = req.body;
    let attendees = req.body.attendees; // Expecting a JSON string

    // Parse attendees if it's a string
    if (typeof attendees === 'string') {
      try {
        attendees = JSON.parse(attendees);
      } catch (e) {
        return res.status(400).json({ message: "Invalid attendees format" });
      }
    }

    if (!location) return res.status(400).json({ message: "Location is required" });
    if (!duration) return res.status(400).json({ message: "Duration is required" });
    if (!boothSize) return res.status(400).json({ message: "Booth size is required" });
    if (!attendees || !Array.isArray(attendees) || attendees.length < 1 || attendees.length > 5) {
      return res.status(400).json({ message: "Attendees must be between 1 and 5" });
    }

    // ✅ Backend validation: Ensure number of files matches number of attendees
    if (!req.files || req.files.length !== attendees.length) {
      return res.status(400).json({ message: "An ID image is required for each attendee." });
    }

    const existingApplication = await VendorApplication.findOne({
      vendor: req.user.id,
      applicationType: "booth",
      location,
      status: { $in: ["pending", "accepted", "in_poll", "confirmed"] }
    });

    if (existingApplication) {
      return res.status(400).json({
        message: "You have already applied for a booth at this location",
        status: existingApplication.status
      });
    }

    // ✅ Upload attendee ID images to Cloudinary and map URLs
    if (req.files && req.files.length > 0) {
      const uploadPromises = req.files.map(file => {
        const b64 = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
        return cloudinary.uploader.upload(b64, { folder: "attendee-ids" });
      });

      const uploadResults = await Promise.all(uploadPromises);

      // Assign the secure URLs to the corresponding attendees
      uploadResults.forEach((result, index) => {
        if (attendees[index]) {
          attendees[index].idImage = result.secure_url;
        }
      });
    }

    const application = new VendorApplication({
      vendor: req.user.id,
      applicationType: "booth",
      location,
      duration,
      boothSize,
      attendees,
      status: "pending"
    });

    await application.save();

    // Vendor name
    const vendorName =
      req.user.vendorProfile?.companyName ||
      req.user.name ||
      "Vendor";

    // 📢 Broadcast notification for pending booth vendor request
    await Notification.create({
      isBroadcast: true,
      targetRoles: ["admin", "events_office"],
      type: "vendor_request",
      title: "New Booth Application",
      message: `${vendorName} submitted a booth request at location "${location}".`,
      data: {
        applicationId: application._id,
        vendorId: req.user.id,
        location,
        duration
      }
    });

    res.status(201).json({
      message: "✅ Booth application submitted successfully",
      application: {
        id: application._id,
        location: application.location,
        duration: application.duration,
        status: application.status,
        appliedAt: application.appliedAt
      }
    });
  } catch (err) {
    next(err);
  }
});


/**
 * Get vendor's applications (pending/rejected/in_poll for "My Requests" tab)
 * GET /api/vendor/requests
 */
export const getMyApplications = async (req, res, next) => {
  try {
    const applications = await VendorApplication.find({
      vendor: req.user.id,
      status: { $in: ['pending', 'rejected', 'in_poll', 'accepted'] }
    })
    .populate('bazaar', 'title startDate')
    .sort({ appliedAt: -1 });

    const formattedApplications = applications.map(app => {
      // Map 'in_poll' status to 'pending' for the vendor's view
      const displayStatus = app.status === 'in_poll' ? 'pending' : app.status;

      return {
        id: app._id,
        type: app.applicationType === 'bazaar' ? 'Bazaar' : 'Booth',
        name: app.applicationType === 'bazaar' ? app.bazaar?.title : undefined,
        location: app.applicationType === 'booth' ? app.location : undefined,
        status: displayStatus.charAt(0).toUpperCase() + displayStatus.slice(1),
        appliedAt: app.appliedAt,
        rejectionReason: app.rejectionReason,
        payment: app.payment,
        attendees: app.attendees,
      };
    });

    res.json({
      message: "Applications retrieved successfully",
      total: formattedApplications.length,
      applications: formattedApplications
    });
  } catch (err) {
    next(err);
  }
};


export const getMyAcceptedParticipations = async (req, res, next) => {
  try {
    const applications = await VendorApplication.find({
      vendor: req.user.id,
      status: 'confirmed'
    })
    .populate('bazaar', 'title startDate endDate')
    .populate('boothEvent', 'startDate endDate')
    .sort({ appliedAt: -1 });

    const now = new Date();
    now.setHours(0, 0, 0, 0); // Start of today

    const formattedApplications = applications
      .map(app => {
        const isBazaar = app.applicationType === 'bazaar';
        const eventSource = isBazaar ? app.bazaar : app.boothEvent;
        const date = eventSource?.startDate || app.appliedAt;
        const endDate = eventSource?.endDate;

        return {
          id: app._id,
          type: isBazaar ? 'Bazaar' : 'Booth',
          name: isBazaar ? app.bazaar?.title : undefined,
          location: app.applicationType === 'booth' ? app.location : undefined,
          date: date,
          endDate: endDate,
          boothSize: app.boothSize,
          attendees: app.attendees
        };
      })
      .filter(app => {
         // Filter out events that ended before today
         if (app.endDate) {
           return new Date(app.endDate) >= now;
         }
         // Fallback if no end date
         return new Date(app.date) >= now;
      });

    res.json({
      message: "Accepted participations retrieved successfully",
      total: formattedApplications.length,
      participations: formattedApplications
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get all documents uploaded by a vendor
 * @route   GET /api/vendor/uploads
 * @access  Private (Vendor)
 */
export const getVendorUploads = asyncHandler(async (req, res) => {
  const vendorId = req.user._id;

  // 1. Fetch standard profile documents (logo, tax card)
  const standardDocuments = await Document.find({
    owner: vendorId,
    ownerModel: 'User',
    mimeType: { $in: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'] },
  })
    .sort({ uploadedAt: -1 })
    .lean();

  // 2. Fetch all applications to group attendee ID images
  const applications = await VendorApplication.find({ vendor: vendorId })
    .populate('bazaar', 'title startDate')
    .select('applicationType bazaar location attendees appliedAt duration')
    .lean();

  const applicationUploads = applications
    .map((app) => {
      const uploads = app.attendees
        ?.filter((attendee) => attendee.idImage)
        .map((attendee) => ({
          _id: `${app._id}-${attendee.email}`, // Create a unique key
          url: attendee.idImage,
          docLabel: `ID for ${attendee.name}`,
          uploadedAt: app.appliedAt,
        }));

      if (!uploads || uploads.length === 0) return null;

      const applicationTitle =
        app.applicationType === 'bazaar'
          ? `Bazaar: ${app.bazaar?.title || 'N/A'}`
          : `Booth: ${app.location}`;

      return {
        applicationId: app._id,
        applicationTitle,
        applicationDate: app.appliedAt,
        uploads,
      };
    })
    .filter(Boolean) // Remove null entries (applications with no uploads)
    .sort((a, b) => new Date(b.applicationDate) - new Date(a.applicationDate));

  res.status(200).json({
    profileDocuments: standardDocuments,
    applicationUploads: applicationUploads,
  });
});

/**
 * Cancel vendor participation request
 * DELETE /api/vendor/cancel-request/:applicationId
 */
export const cancelParticipationRequest = async (req, res, next) => {
  try {
    const { applicationId } = req.params;
    const vendorId = req.user.id;

    // Find the application and verify ownership
    const application = await VendorApplication.findById(applicationId)
      .populate('bazaar', 'title');

    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    // Verify that the application belongs to the requesting vendor
    if (String(application.vendor) !== String(vendorId)) {
      return res.status(403).json({ 
        message: "You are not authorized to cancel this application" 
      });
    }

    // Check if payment has been made
    if (application.payment && application.payment.paid === true) {
      return res.status(400).json({ 
        message: "Cannot cancel participation request. Payment has already been made." 
      });
    }

    // Check if application is already cancelled/rejected
    if (application.status === 'rejected') {
      return res.status(400).json({ 
        message: "This application has already been rejected" 
      });
    }

    // Update application status to rejected (or we could add a 'cancelled' status)
    application.status = 'rejected';
    application.rejectionReason = 'Cancelled by vendor';
    application.reviewedAt = new Date();

    await application.save();

    // Optionally send notification to admins about the cancellation
    const vendorName = req.user.vendorProfile?.companyName || req.user.name || "Vendor";
    const applicationType = application.applicationType === 'bazaar' ? 'bazaar' : 'booth';
    const eventName = application.applicationType === 'bazaar' 
      ? application.bazaar?.title 
      : application.location;

    await Notification.create({
      isBroadcast: true,
      targetRoles: ["admin", "events_office"],
      type: "vendor_request",
      title: "Vendor Participation Request Cancelled",
      message: `${vendorName} has cancelled their ${applicationType} participation request${applicationType === 'bazaar' ? ` for "${eventName}"` : ` at "${eventName}"`}.`,
      data: {
        applicationId: application._id,
        vendorId: vendorId,
        applicationType: application.applicationType,
        bazaarId: application.bazaar?._id,
        location: application.location
      }
    });

    res.status(200).json({
      message: "Participation request cancelled successfully",
      application: {
        id: application._id,
        status: application.status,
        cancelledAt: application.reviewedAt
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Pay for an application using the vendor's wallet
 * POST /api/vendor/applications/:id/pay-with-wallet
 */
export const payWithWallet = async (req, res, next) => {
  try {
    const { id: applicationId } = req.params;
    const vendorId = req.user.id;

    // 1. Find the application and the vendor's wallet
    const application = await VendorApplication.findById(applicationId).populate('bazaar', 'title');
    const wallet = await Wallet.findOne({ user: vendorId }).populate('user', 'email firstName lastName');

    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }
    if (!wallet) {
      return res.status(404).json({ message: "Vendor not found" });
    }

    // 2. Verify ownership
    if (String(application.vendor) !== String(vendorId)) {
      return res.status(403).json({ message: "You are not authorized to pay for this application" });
    }

    // 3. Check application and payment status
    if (application.status !== 'accepted' || application.payment?.status !== 'pending') {
      return res.status(400).json({ message: "This application is not awaiting payment" });
    }

    const fee = application.payment.fee;
    const deadline = new Date(application.payment.deadline);

    if (new Date() > deadline) {
      return res.status(400).json({ message: "The payment deadline has passed" });
    }

    // 4. Check wallet balance
    if (wallet.balance < fee) {
      return res.status(400).json({ message: `Insufficient wallet balance. Required: ${fee} EGP, Available: ${wallet.balance} EGP` });
    }

    // 5. Perform the transaction
    wallet.balance -= fee;

    application.status = 'confirmed';
    application.payment.status = 'paid';
    application.payment.paidAt = new Date();
    application.payment.method = 'wallet';

    // 6. Create a transaction record for this payment
    const transaction = new Transaction({
      wallet: wallet._id,
      amount: fee,
      type: 'payment',
      status: 'completed',
      description: `Payment for ${application.applicationType} application: ${application.bazaar?.title || application.location}`,
      reference: application._id,
      referenceModel: 'VendorApplication'
    });

    await wallet.save();
    await application.save();
    await transaction.save();

    // 7. Send payment receipt email
    try {
      await sendPaymentReceipt(wallet.user, {
        amount: fee,
        method: 'Wallet',
        date: new Date(),
        description: `Payment for ${application.applicationType} application`,
        transactionId: transaction._id.toString().slice(-8).toUpperCase(),
      });
    } catch (emailError) {
      console.error("Failed to send payment receipt email for wallet payment:", emailError);
      // Do not fail the request if email sending fails, just log it.
    }

    res.status(200).json({
      message: "Payment successful! Your participation is confirmed.",
      newBalance: wallet.balance,
    });

  } catch (err) {
    console.error("Error in payWithWallet:", err);
    next(err);
  }
};


/**
 * Apply for GUC Loyalty Program (Auto-Approved)
 * POST /api/vendor/apply-loyalty-program
 */
export const applyToLoyaltyProgram = async (req, res, next) => {
  try {
    const { discountRate, promoCode, termsAndConditions } = req.body;

    // Validation
    if (!discountRate && discountRate !== 0) {
      return res.status(400).json({ message: "Discount rate is required" });
    }

    const discountRateNum = Number(discountRate);
    if (isNaN(discountRateNum) || discountRateNum < 0 || discountRateNum > 100) {
      return res.status(400).json({ 
        message: "Discount rate must be a number between 0 and 100" 
      });
    }

    if (!promoCode || typeof promoCode !== 'string') {
      return res.status(400).json({ message: "Promo code is required" });
    }

    const promoCodeUpper = promoCode.trim().toUpperCase();
    if (!/^[A-Z0-9]{3,20}$/.test(promoCodeUpper)) {
      return res.status(400).json({ 
        message: "Promo code must be 3-20 alphanumeric characters" 
      });
    }

    if (!termsAndConditions || typeof termsAndConditions !== 'string' || termsAndConditions.trim().length < 10) {
      return res.status(400).json({ 
        message: "Terms and conditions must be at least 10 characters" 
      });
    }

    // Check if vendor already has an approved application
    const existingApplication = await LoyaltyProgramApplication.findOne({
      vendor: req.user.id,
      status: 'approved'
    });

    if (existingApplication) {
      return res.status(400).json({
        message: "You are already enrolled in the loyalty program",
        applicationId: existingApplication._id,
        status: existingApplication.status
      });
    }

    // Check if promo code is already in use by another vendor
    const promoCodeInUse = await LoyaltyProgramApplication.findOne({
      promoCode: promoCodeUpper,
      status: 'approved',
      vendor: { $ne: req.user.id }
    });

    if (promoCodeInUse) {
      return res.status(400).json({
        message: "This promo code is already in use by another vendor"
      });
    }

    // Create new application with APPROVED status immediately
    const application = new LoyaltyProgramApplication({
      vendor: req.user.id,
      discountRate: discountRateNum,
      promoCode: promoCodeUpper,
      termsAndConditions: termsAndConditions.trim(),
      status: 'approved',  // ✅ Auto-approved
      approvedAt: new Date()  // ✅ Set approval timestamp
    });

    await application.save();

    // Vendor name
    const vendorName =
      req.user.vendorProfile?.companyName ||
      req.user.name ||
      "Vendor";

    // 📢 Broadcast notification for new loyalty program enrollment (informational only)
    await Notification.create({
      isBroadcast: true,
      targetRoles: ["admin", "events_office", "staff", "student", "ta", "professor"],
      type: "loyalty_program_enrollment",
      title: "New Loyalty Program Enrollment",
      message: `${vendorName} has joined the GUC Loyalty Program with promo code "${promoCodeUpper}" and ${discountRateNum}% discount.`,
      data: {
        applicationId: application._id,
        vendorId: req.user.id,
        discountRate: discountRateNum,
        promoCode: promoCodeUpper
      }
    });

    res.status(201).json({
      message: "✅ You have successfully joined the GUC Loyalty Program!",
      application: {
        id: application._id,
        discountRate: application.discountRate,
        promoCode: application.promoCode,
        status: application.status,
        appliedAt: application.appliedAt,
        approvedAt: application.approvedAt
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Get vendor's loyalty program application status
 * GET /api/vendor/loyalty-program-status
 */
export const getLoyaltyProgramStatus = async (req, res, next) => {
  try {
    const application = await LoyaltyProgramApplication.findOne({
      vendor: req.user.id
    })
    .populate('reviewedBy', 'firstName lastName')
    .sort({ appliedAt: -1 });

    if (!application) {
      return res.json({
        message: "No loyalty program application found",
        hasApplication: false
      });
    }

    res.json({
      message: "Loyalty program application retrieved successfully",
      hasApplication: true,
      application: {
        id: application._id,
        discountRate: application.discountRate,
        promoCode: application.promoCode,
        termsAndConditions: application.termsAndConditions,
        status: application.status,
        appliedAt: application.appliedAt,
        reviewedAt: application.reviewedAt,
        reviewedBy: application.reviewedBy ? {
          name: `${application.reviewedBy.firstName || ''} ${application.reviewedBy.lastName || ''}`.trim()
        } : null,
        rejectionReason: application.rejectionReason,
        approvedAt: application.approvedAt,
        cancelledAt: application.cancelledAt
      }
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Cancel vendor's loyalty program participation
 * DELETE /api/vendor/cancel-loyalty-program
 */
export const cancelLoyaltyProgram = async (req, res, next) => {
  try {
    const vendorId = req.user.id;

    // Find ANY active loyalty program application (pending or approved)
    const application = await LoyaltyProgramApplication.findOne({
      vendor: vendorId,
      status: { $in: ['pending', 'approved'] }
    });

    if (!application) {
      return res.status(404).json({
        message: "You do not have an active loyalty program application to cancel"
      });
    }

    // NEW RULE: Vendor cannot cancel AFTER payment is made
    if (application.payment?.status === "paid") {
      return res.status(400).json({
        message: "You cannot cancel this loyalty program because payment has already been completed."
      });
    }

    // Store original status before updating
    const originalStatus = application.status;

    // Cancel the application
    application.status = 'cancelled';
    application.cancelledAt = new Date();
    await application.save();

    // Vendor name
    const vendorName =
      req.user.vendorProfile?.companyName ||
      req.user.name ||
      "Vendor";

    // Build admin notification message
    const statusMessage =
      originalStatus === 'pending'
        ? `has cancelled their loyalty program application`
        : `has cancelled their participation in the GUC Loyalty Program`;

    // Broadcast notification
    await Notification.create({
      isBroadcast: true,
      targetRoles: ["admin", "events_office"],
      type: "loyalty_program_cancellation",
      title: "Loyalty Program Application Cancelled",
      message: `${vendorName} ${statusMessage}. Promo code: "${application.promoCode}"`,
      data: {
        applicationId: application._id,
        vendorId: vendorId,
        promoCode: application.promoCode,
        discountRate: application.discountRate
      }
    });

    // Success message depending on previous state
    const successMessage =
      originalStatus === 'pending'
        ? "Loyalty program application cancelled successfully"
        : "Loyalty program participation cancelled successfully";

    res.status(200).json({
      message: successMessage,
      application: {
        id: application._id,
        status: application.status,
        cancelledAt: application.cancelledAt
      }
    });

  } catch (err) {
    next(err);
  }
};


/**
 * POST /api/vendor/applications/:id/attendee-ids
 * Body: { attendeeIds: [ { name, email, idNumber }, ... ] }
 */
export const addAttendeeIds = async (req, res, next) => {
  try {
    const applicationId = req.params.id;
    const { attendeeIds } = req.body;

    if (!Array.isArray(attendeeIds)) {
      return res.status(400).json({ message: "attendeeIds must be an array" });
    }

    const application = await VendorApplication.findById(applicationId);
    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    if (String(application.vendor) !== String(req.user._id)) {
      return res.status(403).json({ message: "You are not authorized to modify this application" });
    }

    application.attendeeIds = attendeeIds.map(item => ({
      name: item.name || undefined,
      email: item.email ? String(item.email).toLowerCase().trim() : undefined,
      idNumber: item.idNumber || undefined,
      uploadedAt: Date.now()
    }));

    await application.save();

    res.status(200).json({
      message: "Attendee IDs saved successfully",
      applicationId: application._id,
      attendeeIds: application.attendeeIds
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/vendor/applications/attendee-ids
 */
export const getAttendeeIdsGrouped = async (req, res, next) => {
  try {
    const applications = await VendorApplication.find({
      vendor: req.user._id
    })
      .populate('bazaar', 'title startDate')
      .sort({ appliedAt: -1 });

    const grouped = applications.map(app => {
      const groupInfo = app.applicationType === 'bazaar'
        ? {
            type: 'bazaar',
            bazaarId: app.bazaar?._id,
            bazaarName: app.bazaar?.title,
            bazaarDate: app.bazaar?.startDate
          }
        : {
            type: 'booth',
            location: app.location,
            duration: app.duration
          };

      return {
        applicationId: app._id,
        applicationType: app.applicationType,
        ...groupInfo,
        attendees: app.attendees || [], // Original attendees from application
        attendeeIds: app.attendeeIds || []
      };
    });

    res.status(200).json({
      message: "Attendee IDs grouped by application",
      applications: grouped
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get all reserved booth locations
 * @route   GET /api/vendor/booths/reserved
 * @access  Private (Vendor)
 */
export const getReservedBooths = asyncHandler(async (req, res) => {
  // Find all applications for standalone booths that are either accepted or confirmed
  const reservedApplications = await VendorApplication.find({
    applicationType: 'booth',
    status: { $in: ['accepted', 'confirmed'] }
  }).select('location');

  // Extract just the location strings
  const reservedLocations = reservedApplications.map(app => app.location);

  res.status(200).json({
    reservedLocations
  });
});
