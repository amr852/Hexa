import VendorApplication from '../models/vendorApplication.js';
import Event from '../models/Event.js';
import { sendEmail } from '../utils/sendEmail.js';

/**
 * ACCEPT a vendor application
 */
export const acceptApplication = async (req, res, next) => {
  try {
    const { appId } = req.params;
    const { fee } = req.body;

    const application = await VendorApplication.findById(appId).populate({
      path: "vendor",
      select: "email firstName lastName vendorProfile.companyName",
    });

    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    // Validate fee
    const numericFee = Number(fee);
    if (isNaN(numericFee) || numericFee < 0) {
      return res.status(400).json({ message: "A valid non-negative fee is required." });
    }

    if (application.status === "accepted") {
      return res.status(400).json({ message: "This application has already been accepted." });
    }

    // Update application basic status
    application.status = "accepted";
    application.reviewedBy = req.user.id;
    application.reviewedAt = new Date();

    // Set payment details
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + 3);

    application.payment = {
      fee: numericFee,
      deadline,
      status: "pending",
    };

    let updatedEvent = null;

    // -------- HANDLE EVENT CREATION / UPDATE --------
    if (application.applicationType === "bazaar" && application.bazaar) {
      updatedEvent = await Event.findByIdAndUpdate(
        application.bazaar,
        { $addToSet: { vendors: application.vendor._id } },
        { new: true }
      );
    } else if (application.applicationType === "booth") {
      const startDate = new Date(application.reviewedAt);
      const endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + parseInt(application.duration) * 7);

      const boothEvent = new Event({
        title: `Booth for ${
          application.vendor?.vendorProfile?.companyName ||
          `${application.vendor?.firstName || ""} ${application.vendor?.lastName || ""}`.trim()
        } at ${application.location}`,
        type: "booth",
        organizer: application.vendor._id,
        organizerType: "vendor",
        startDate,
        endDate,
        location: { room: application.location },
        status: "approved",
        vendors: [application.vendor._id],
      });

      updatedEvent = await boothEvent.save();
      application.boothEvent = updatedEvent._id;
    }

    await application.save();

    // -------- SEND ACCEPTANCE EMAIL --------
    try {
      const vendorName =
        application.vendor?.vendorProfile?.companyName ||
        `${application.vendor?.firstName || ""} ${application.vendor?.lastName || ""}`.trim() ||
        "Vendor";

      const vendorEmail = application.vendor?.email;

      const html = `
        <div style="font-family: Arial; line-height: 1.6;">
          <h2 style="color:#2563eb;">Your Application Has Been Accepted</h2>

          <p>Dear ${vendorName},</p>

          <p>Your vendor application has been <strong>accepted</strong>.</p>

          <p><strong>Application Type:</strong> ${application.applicationType.toUpperCase()}</p>
          <p><strong>Application Fee:</strong> ${numericFee} EGP</p>
          <p><strong>Payment Deadline:</strong> ${deadline.toDateString()}</p>

          <p>Please complete payment before the deadline.</p>

          <p>Best regards,<br/>Hexa Team</p>
        </div>
      `;

      if (vendorEmail) {
        await sendEmail(vendorEmail, "Your Vendor Application Was Accepted", html);
        console.log("📧 Acceptance email sent to:", vendorEmail);
      } else {
        console.error("❌ Vendor has no email on file.");
      }

    } catch (emailErr) {
      console.error("❌ Failed to send acceptance email:", emailErr);
    }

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
 * REJECT a vendor application
 */
export const rejectApplication = async (req, res, next) => {
  try {
    const { appId } = req.params;
    const { rejectionReason } = req.body;

    if (!rejectionReason) {
      return res.status(400).json({ message: "Rejection reason is required." });
    }

    const application = await VendorApplication.findById(appId).populate({
      path: "vendor",
      select: "email firstName lastName vendorProfile.companyName",
    });

    if (!application) {
      return res.status(404).json({ message: "Application not found." });
    }

    application.status = "rejected";
    application.rejectionReason = rejectionReason;
    application.reviewedBy = req.user.id;
    application.reviewedAt = new Date();

    await application.save();

    // SEND REJECTION EMAIL
    try {
      const vendorName =
        application.vendor?.vendorProfile?.companyName ||
        `${application.vendor?.firstName || ""} ${application.vendor?.lastName || ""}`.trim() ||
        "Vendor";

      const vendorEmail = application.vendor?.email;

      const html = `
        <div style="font-family: Arial; line-height: 1.6;">
          <h2 style="color:#dc2626;">Your Application Was Rejected</h2>

          <p>Dear ${vendorName},</p>

          <p>We regret to inform you that your vendor application has been <strong>rejected</strong>.</p>

          <p><strong>Reason:</strong> ${rejectionReason}</p>

          <p>You may contact support if you believe this decision was made in error.</p>

          <p>Best regards,<br/>Hexa Team</p>
        </div>
      `;

      if (vendorEmail) {
        await sendEmail(vendorEmail, "Your Vendor Application Was Rejected", html);
        console.log("📧 Rejection email sent to:", vendorEmail);
      }

    } catch (emailErr) {
      console.error("❌ Failed to send rejection email:", emailErr);
    }

    res.status(200).json({
      message: "Application rejected successfully",
      application,
    });

  } catch (err) {
    console.error("Error in rejectApplication:", err);
    next(err);
  }
};
