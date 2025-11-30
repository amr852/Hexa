import Event from "../models/Event.js";
import mongoose from "mongoose";
import VendorApplication from "../models/vendorApplication.js";
import Registration from "../models/Registration.js";
import xlsx from "xlsx";
import dayjs from "dayjs";
import User from "../models/User.js";
import QRCode from "qrcode";
import { sendEmail } from "../utils/sendEmail.js";

export async function getWorkshops(req, res) {
  try {
    // Fetch all workshops for the events office to manage.
    // The frontend will filter by status (e.g., 'pending').
    const workshops = await Event.find({ type: "workshop" })
      .populate("organizer", "firstName lastName")
      .sort({ createdAt: -1 });
    res.status(200).json({
      message: "workshops fetched successfully",
      data: workshops,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error fetching workshops", error: error.message });
  }
}

export async function getBooths(req, res) {
  try {
    const booths = await Event.find({ type: "booth", status: "approved" }).sort(
      { createdAt: -1 }
    );
    res.status(200).json({
      message: "booths fetched successfully",
      data: booths,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error fetching booths", error: error.message });
  }
}

export async function getVendorApplications(req, res) {
  try {
    const applications = await VendorApplication.find({})
      .populate({
        path: "vendor",
        select: "firstName lastName vendorProfile.companyName",
      })
      .populate("bazaar", "title")
      .sort({ appliedAt: -1 });

    res.status(200).json({
      message: "Vendor applications fetched successfully",
      applications: applications,
    });
  } catch (error) {
    res
      .status(500)
      .json({
        message: "Error fetching vendor applications",
        error: error.message,
      });
  }
}

/**
 * Generic function for Events Office to delete any event by ID.
 */
export async function deleteEvent(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid event ID format." });
    }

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
        registeredUsers: registrationCount,
      });
    }

    // If no registrations exist, proceed with deletion
    await Event.findByIdAndDelete(id);

    res
      .status(200)
      .json({ message: `✅ ${event.type || "Event"} deleted successfully.` });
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
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid event ID format." });
    }
    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }
    // Optional: You could add a check to ensure only past events can be archived
    // if (new Date(event.endDate) > new Date()) {
    //   return res.status(400).json({ message: 'Cannot archive an event that has not passed yet.' });
    // }
    event.isArchived = true;
    await event.save();

    res.status(200).json({ message: "Event archived successfully.", event });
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
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid event ID format." });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }

    // As per the requirement, do not export for conferences
    if (event.type === "conference") {
      return res
        .status(400)
        .json({ message: "Export is not available for conferences." });
    }

    // Find all registrations for this event and populate user details
    const registrations = await Registration.find({ event: id }).populate(
      "user",
      "firstName lastName email gucId"
    );

    if (registrations.length === 0) {
      return res
        .status(404)
        .json({ message: "No registrations found for this event." });
    }

    // Prepare data for the XLSX sheet
    const dataForSheet = registrations.map((reg) => ({
      "First Name": reg.user?.firstName || "N/A",
      "Last Name": reg.user?.lastName || "N/A",
      Email: reg.user?.email || "N/A",
      "GUC ID": reg.user?.gucId || "N/A",
      "Registered At": dayjs(reg.registeredAt).format("YYYY-MM-DD HH:mm:ss"),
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
    worksheet["!cols"] = columnWidths;

    // Bold header row
    const range = xlsx.utils.decode_range(worksheet["!ref"]);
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
    xlsx.utils.book_append_sheet(workbook, worksheet, "Registrations");

    // Generate buffer
    const buffer = xlsx.write(workbook, { type: "buffer", bookType: "xlsx" });

    // Sanitize file name
    const safeTitle = event.title.replace(/[^a-z0-9]/gi, "_").toLowerCase();

    // Set headers for download
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="registrations_${safeTitle}_${id}.xlsx"`
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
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
    // Debugging helper - show which user is requesting archived events
    if (process.env.NODE_ENV !== "production") {
      try {
        console.debug(
          `[getArchivedEvents] Requested by user ID: ${
            req.user?.id || "unknown"
          }, role: ${req.user?.role || "unknown"}`
        );
      } catch (logErr) {
        console.debug(
          "[getArchivedEvents] Failed to read req.user for debugging",
          logErr
        );
      }
    }
    const archivedEvents = await Event.find({ isArchived: true })
      .populate("organizer", "firstName lastName")
      .sort({ endDate: -1 }); // Sort by when they ended, most recent first

    res.status(200).json({
      message: "Archived events fetched successfully.",
      events: archivedEvents,
    });
  } catch (error) {
    // Provide more context in dev logs to help trace the issue
    console.error("Error in getArchivedEvents:", error);
    // Attach a readable debug message but do not leak stack in production
    if (process.env.NODE_ENV !== "production") {
      return res
        .status(500)
        .json({
          message: "Error fetching archived events",
          error: error.message,
          stack: error.stack,
        });
    }
    next(error);
  }
};

/**
 * @desc    Get a single event by its ID (generic)
 * @route   GET /api/events-office/events/:id
 * @access  Public
 */
export async function getEventById(req, res, next) {
  try {
    const { id } = req.params;
    // Validate provided id is a valid ObjectId - return 400 if malformed
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid event ID format." });
    }
    const event = await Event.findById(id)
      .populate("organizer", "firstName lastName")
      .populate(
        "vendors",
        "vendorProfile.companyName firstName lastName email"
      );

    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }

    // Standardized response
    res.status(200).json({ data: event });
  } catch (err) {
    next(err);
  }
}

// In EventOfficeController.js - ADD THIS NEW FUNCTION

export async function getPendingVendorApplications(req, res) {
  try {
    const applications = await VendorApplication.find({
      status: { $in: ["pending", "in_poll"] },
    })
      .populate({
        path: "vendor",
        select: "firstName lastName vendorProfile.companyName email",
      })
      .populate("bazaar", "title startDate location")
      .populate("currentPollId", "question status")
      .sort({ appliedAt: -1 });

    res.status(200).json({
      message: "Pending vendor applications fetched successfully",
      total: applications.length,
      applications: applications,
    });
  } catch (error) {
    res
      .status(500)
      .json({
        message: "Error fetching pending vendor applications",
        error: error.message,
      });
  }
}

/**
 * @desc    Get all users with the 'vendor' role
 * @route   GET /api/events-office/vendors
 * @access  Private (Events Office, Admin)
 */
export async function getAllVendors(req, res, next) {
  try {
    // 1. Find all users with the 'vendor' role
    const vendors = await User.find({ role: "vendor" })
      .select("-passwordHash -emailVerificationToken -passwordResetToken")
      .lean(); // Use .lean() for better performance

    if (!vendors || vendors.length === 0) {
      return res.status(404).json({ message: "No vendors found." });
    }

    // 2. Get all vendor IDs
    const vendorIds = vendors.map((v) => v._id);

    // 3. Fetch all relevant applications for those vendors in a single query
    const allApplications = await VendorApplication.find({
      vendor: { $in: vendorIds },
      "attendees.idImage": { $exists: true, $ne: null }, // Only get apps with at least one ID image
    })
      .populate("bazaar", "title")
      .select("applicationType bazaar location attendees vendor")
      .lean();

    // 4. Group applications by vendor ID for efficient lookup
    const applicationsByVendor = allApplications.reduce((acc, app) => {
      // ✅ Add a check to ensure app.vendor exists before processing
      const vendorId = app.vendor?.toString();
      if (vendorId) {
        if (!acc[vendorId]) {
          acc[vendorId] = []; // Initialize an array if it's the first time seeing this vendor
        }
        acc[vendorId].push(app); // Add the current application to the vendor's array
      }
      return acc;
    }, {});

    // 5. Attach the grouped applications to each vendor
    vendors.forEach((vendor) => {
      vendor.applications = applicationsByVendor[vendor._id.toString()] || [];
    });

    res.status(200).json({
      message: "Vendors fetched successfully.",
      vendors,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Generate a QR code image as a buffer
 * @param {string} data - The data to encode in the QR code
 * @param {object} options - QR code options
 * @returns {Promise<Buffer>} - QR code image buffer
 */
export const generateQRCode = async (data, options = {}) => {
  try {
    const defaultOptions = {
      errorCorrectionLevel: "M",
      margin: 1,
      color: {
        dark: "#000000",
        light: "#FFFFFF",
      },
      width: 300,
    };

    const qrOptions = { ...defaultOptions, ...options };
    const qrCodeBuffer = await QRCode.toBuffer(data, qrOptions);
    return qrCodeBuffer;
  } catch (error) {
    console.error("Error generating QR code:", error);
    throw new Error("Failed to generate QR code");
  }
};

/**
 * Generate QR code and send to vendor via email
 * @param {string} applicationId - Vendor application ID
 * @returns {Promise<object>} - Result
 */
export const sendQRCodeToVendor = async (applicationId) => {
  try {
    // Fetch vendor application
    const application = await VendorApplication.findById(applicationId)
      .populate("vendor")
      .populate("bazaar", "title date location");

    if (!application) {
      throw new Error("Vendor application not found");
    }

    // Check if QR code has already been sent
    if (application.qrCodeSent) {
      throw new Error(
        `QR code was already sent on ${new Date(
          application.qrCodeSentAt
        ).toLocaleString()}`
      );
    }

    // Check if application status is confirmed or accepted
    if (!["confirmed", "accepted"].includes(application.status)) {
      throw new Error(
        `Application must be confirmed or accepted. Current status: ${application.status}`
      );
    }

    // If vendor is not populated, fetch it manually
    let vendor;
    if (
      typeof application.vendor === "object" &&
      application.vendor !== null &&
      application.vendor.email
    ) {
      vendor = application.vendor;
    } else {
      vendor = await User.findById(application.vendor);
    }

    if (!vendor) {
      throw new Error("Vendor user not found");
    }

    // Get vendor details
    const vendorName =
      vendor.vendorProfile?.companyName ||
      `${vendor.firstName || ""} ${vendor.lastName || ""}`.trim() ||
      "Vendor";

    const vendorEmail = vendor.email;

    if (!vendorEmail) {
      throw new Error("Vendor email not found in user record");
    }

    // Create QR code data - just the application ID
    const qrData = applicationId.toString();

    // Generate QR code
    const qrCodeBuffer = await generateQRCode(qrData, {
      errorCorrectionLevel: "H",
      width: 400,
    });

    // Email content
    const eventInfo =
      application.applicationType === "bazaar"
        ? `${application.bazaar?.title || "Event"} on ${
            application.bazaar?.date
              ? new Date(application.bazaar.date).toLocaleDateString()
              : "TBA"
          }`
        : `Booth at ${application.location}`;

    const emailSubject = `QR Code for ${eventInfo}`;

    const emailBody = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background-color: #4CAF50; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background-color: #f9f9f9; }
          .attendees { background-color: white; padding: 15px; margin: 15px 0; border-left: 4px solid #4CAF50; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>Your Event QR Code</h1>
          </div>
          <div class="content">
            <p>Dear ${vendorName},</p>
            
            <p>Your application has been ${application.status}!</p>
            
            <p><strong>Event:</strong> ${eventInfo}</p>
            <p><strong>Booth Size:</strong> ${application.boothSize}</p>
            
            <div class="attendees">
              <h3>Registered Attendees:</h3>
              <ul>
                ${application.attendees
                  .map(
                    (attendee) => `
                  <li>${attendee.name} (${attendee.email})</li>
                `
                  )
                  .join("")}
              </ul>
            </div>

            <p><strong>Please find your QR code attached to this email.</strong></p>
            <p>Present this QR code at the entrance for check-in.</p>
          </div>
        </div>
      </body>
      </html>
    `;

    // Send email with attachments
    await sendEmail(vendorEmail, emailSubject, emailBody, [
      {
        filename: `qr-code-${application._id}.png`,
        content: qrCodeBuffer,
        contentType: "image/png",
      },
    ]);

    // Mark QR code as sent
    application.qrCodeSent = true;
    application.qrCodeSentAt = new Date();
    // If you have user info in the request, you can set qrCodeSentBy here
    await application.save();

    console.log("✅ Email sent successfully to:", vendorEmail);

    return {
      success: true,
      vendorEmail: vendorEmail,
      vendorName: vendorName,
    };
  } catch (error) {
    console.error("❌ Error sending QR code:", error);
    throw error;
  }
};

/**
 * @desc    Update vendor applications to in_poll status and link them to a poll
 * @route   PUT /api/events-office/vendor-applications/update-poll-status
 * @access  Private (Events Office)
 */
export async function updateApplicationsPollStatus(req, res, next) {
  try {
    const { applicationIds, pollId } = req.body;

    // Validate input
    if (
      !applicationIds ||
      !Array.isArray(applicationIds) ||
      applicationIds.length === 0
    ) {
      return res.status(400).json({
        message: "applicationIds is required and must be a non-empty array",
      });
    }

    if (!pollId) {
      return res.status(400).json({
        message: "pollId is required",
      });
    }

    // Update all applications in the array
    const result = await VendorApplication.updateMany(
      {
        _id: { $in: applicationIds },
        status: "pending", // Only update if currently pending
      },
      {
        $set: {
          status: "in_poll",
          currentPollId: pollId,
        },
      }
    );

    if (result.modifiedCount === 0) {
      return res.status(404).json({
        message:
          "No applications were updated. They may not exist or are not in pending status.",
      });
    }

    res.status(200).json({
      message: `Successfully updated ${result.modifiedCount} application(s) to in_poll status`,
      modifiedCount: result.modifiedCount,
      pollId: pollId,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * @desc    Get all reserved booth locations from the Event model
 * @route   GET /api/events-office/booths/reserved-locations
 * @access  Private (Vendor, Events Office, Admin)
 */
export const getReservedBoothLocations = async (req, res, next) => {
  try {
    // Find all events of type 'booth' that are approved or published
    const reservedBooths = await Event.find({
      type: "booth",
      status: { $in: ["approved", "published"] },
    }).select("location.room");

    // Extract just the location strings (e.g., "A1", "B2")
    const reservedLocations = reservedBooths
      .map((booth) => booth.location?.room)
      .filter(Boolean);

    res.status(200).json({ reservedLocations });
  } catch (error) {
    next(error);
  }
};
