import VendorApplication from '../models/vendorApplication.js';
import Event from "../models/Event.js";
import Notification from "../models/Notification.js";
import { sendEmail } from "../utils/sendEmail.js";

export const acceptApplication = async (req, res, next) => {
  try {
    const { appId } = req.params;

    const application = await VendorApplication.findById(appId).populate({
      path: "vendor",
      select: "email vendorProfile.companyName firstName lastName",
    }).populate({
      path: "bazaar",
      select: "title startDate endDate",
    });

    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    if (application.status === "in_poll") {
      return res.status(400).json({
        message:
          "Application is currently in a poll and cannot be manually accepted/rejected.",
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
      // Add vendor to existing Bazaar event
      updatedEvent = await Event.findByIdAndUpdate(
        application.bazaar,
        { $addToSet: { vendors: application.vendor } },
        { new: true }
      );
    } else if (application.applicationType === "booth") {
      // Create a new Booth event and include this vendor
      const startDate = new Date(application.reviewedAt);
      const endDate = new Date(startDate);
      endDate.setDate(startDate.getDate() + parseInt(application.duration) * 7);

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
          city: null,
        },
        status: "approved",
        vendors: [application.vendor],
      });

      updatedEvent = await boothEvent.save();

      // Link the event back to the application
      application.boothEvent = updatedEvent._id;

      // --- Broadcast Notification for Booth Creation ---
      await Notification.create({
        isBroadcast: true,
        targetRoles: ["student", "staff", "events_office", "ta", "professor"],
        type: "event_created",
        title: "New Booth Created",
        message: `A new booth "${boothEvent.title}" has been created and will be available from ${startDate.toLocaleDateString()} to ${endDate.toLocaleDateString()}.`,
        data: {
          eventId: updatedEvent._id,
          eventType: "booth",
          eventTitle: boothEvent.title,
          startDate,
          endDate,
          location: boothEvent.location,
          vendorId: application.vendor._id,
          vendorName: application.vendor?.vendorProfile?.companyName,
        },
        readBy: [],
      });
    }

    await application.save();

    // Create in-app notification for vendor
    try {
      await Notification.create({
        user: application.vendor._id, // Personal notification for the vendor
        isBroadcast: false,
        type: "application_accepted",
        title: "Application Accepted",
        message: `Your ${application.applicationType === "bazaar" ? "bazaar" : "booth"} application has been accepted!`,
        data: {
          applicationId: application._id,
          applicationType: application.applicationType,
          link: "/vendor-dashboard",
        },
        read: false,
      });
      console.log(`✅ In-app notification created for vendor: ${application.vendor._id}`);
    } catch (notifError) {
      console.error("❌ Error creating in-app notification:", notifError);
    }

    // Send email notification to vendor (added functionality - doesn't affect existing code)
    try {
      const vendor = application.vendor;
      const vendorEmail = vendor?.email;
      
      console.log(`📧 [ACCEPT] Attempting to send email. Vendor ID: ${vendor?._id}, Email: ${vendorEmail || 'NOT FOUND'}`);
      console.log(`📧 [ACCEPT] Full vendor object:`, {
        id: vendor?._id?.toString(),
        email: vendor?.email,
        hasEmail: !!vendor?.email,
        companyName: vendor?.vendorProfile?.companyName,
        firstName: vendor?.firstName,
        lastName: vendor?.lastName
      });
      
      if (vendorEmail) {
        const vendorName = vendor?.vendorProfile?.companyName || vendor?.firstName || "Vendor";
        const bazaar = application.bazaar;
        
        let eventDetails = "";
        if (application.applicationType === "bazaar" && bazaar) {
          eventDetails = `
            <p><strong>Bazaar Name:</strong> ${bazaar.title || "N/A"}</p>
            <p><strong>Date:</strong> ${bazaar.startDate ? new Date(bazaar.startDate).toLocaleDateString() : "N/A"}</p>
          `;
        } else if (application.applicationType === "booth") {
          eventDetails = `
            <p><strong>Booth Location:</strong> ${application.location || "N/A"}</p>
            <p><strong>Duration:</strong> ${application.duration || "N/A"} week(s)</p>
          `;
        }

        const emailHtml = `
          <h3>Dear ${vendorName},</h3>
          <p>We are pleased to inform you that your application to join a ${application.applicationType === "bazaar" ? "bazaar" : "booth"} has been <strong>accepted</strong>!</p>
          
          <div style="background-color: #f0f9ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h4 style="margin-top: 0;">Application Details:</h4>
            ${eventDetails}
            <p><strong>Booth Size:</strong> ${application.boothSize || "N/A"}</p>
            <p><strong>Status:</strong> Accepted</p>
            <p><strong>Reviewed At:</strong> ${new Date(application.reviewedAt).toLocaleString()}</p>
          </div>

          <p>You can now proceed with the next steps for your participation. If you have any questions, please don't hesitate to contact us.</p>
          
          <p>Best Regards,<br>GUC Events Office</p>
        `;

        await sendEmail(
          vendorEmail,
          `Your ${application.applicationType === "bazaar" ? "Bazaar" : "Booth"} Application Has Been Accepted`,
          emailHtml
        );
        console.log(`✅ Acceptance email sent successfully to vendor: ${vendorEmail}`);
      } else {
        console.warn(`⚠️ Vendor ${application.vendor?._id} does not have an email address. Cannot send acceptance notification.`);
      }
    } catch (emailError) {
      // Log email error but don't fail the request
      console.error("❌ Error sending acceptance email:", emailError);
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
 * Reject a vendor application
 */
export const rejectApplication = async (req, res, next) => {
  try {
    const { appId } = req.params;
    const { rejectionReason } = req.body;

    if (!rejectionReason) {
      return res.status(400).json({ message: 'Rejection reason is required' });
    }

    const application = await VendorApplication.findById(appId).populate({
      path: "vendor",
      select: "email vendorProfile.companyName firstName lastName",
    }).populate({
      path: "bazaar",
      select: "title startDate endDate",
    });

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

    // Create in-app notification for vendor
    try {
      await Notification.create({
        user: application.vendor._id, // Personal notification for the vendor
        isBroadcast: false,
        type: "application_rejected",
        title: "Application Rejected",
        message: `Your ${application.applicationType === "bazaar" ? "bazaar" : "booth"} application has been rejected. Reason: ${rejectionReason}`,
        data: {
          applicationId: application._id,
          applicationType: application.applicationType,
          rejectionReason: rejectionReason,
          link: "/vendor-dashboard",
        },
        read: false,
      });
      console.log(`✅ In-app notification created for vendor: ${application.vendor._id}`);
    } catch (notifError) {
      console.error("❌ Error creating in-app notification:", notifError);
    }

    // Send email notification to vendor (added functionality - doesn't affect existing code)
    try {
      const vendor = application.vendor;
      const vendorEmail = vendor?.email;
      
      console.log(`📧 [REJECT] Attempting to send email. Vendor ID: ${vendor?._id}, Email: ${vendorEmail || 'NOT FOUND'}`);
      console.log(`📧 [REJECT] Full vendor object:`, {
        id: vendor?._id?.toString(),
        email: vendor?.email,
        hasEmail: !!vendor?.email,
        companyName: vendor?.vendorProfile?.companyName,
        firstName: vendor?.firstName,
        lastName: vendor?.lastName
      });
      
      if (vendorEmail) {
        const vendorName = vendor?.vendorProfile?.companyName || vendor?.firstName || "Vendor";
        const bazaar = application.bazaar;
        
        let eventDetails = "";
        if (application.applicationType === "bazaar" && bazaar) {
          eventDetails = `
            <p><strong>Bazaar Name:</strong> ${bazaar.title || "N/A"}</p>
            <p><strong>Date:</strong> ${bazaar.startDate ? new Date(bazaar.startDate).toLocaleDateString() : "N/A"}</p>
          `;
        } else if (application.applicationType === "booth") {
          eventDetails = `
            <p><strong>Booth Location:</strong> ${application.location || "N/A"}</p>
            <p><strong>Duration:</strong> ${application.duration || "N/A"} week(s)</p>
          `;
        }

        const emailHtml = `
          <h3>Dear ${vendorName},</h3>
          <p>We regret to inform you that your application to join a ${application.applicationType === "bazaar" ? "bazaar" : "booth"} has been <strong>rejected</strong>.</p>
          
          <div style="background-color: #fef2f2; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h4 style="margin-top: 0;">Application Details:</h4>
            ${eventDetails}
            <p><strong>Booth Size:</strong> ${application.boothSize || "N/A"}</p>
            <p><strong>Status:</strong> Rejected</p>
            <p><strong>Reviewed At:</strong> ${new Date(application.reviewedAt).toLocaleString()}</p>
          </div>

          <div style="background-color: #fff7ed; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h4 style="margin-top: 0;">Rejection Reason:</h4>
            <p>${rejectionReason}</p>
          </div>

          <p>If you have any questions or would like to discuss this decision, please feel free to contact us.</p>
          
          <p>Best Regards,<br>GUC Events Office</p>
        `;

        await sendEmail(
          vendorEmail,
          `Your ${application.applicationType === "bazaar" ? "Bazaar" : "Booth"} Application Has Been Rejected`,
          emailHtml
        );
        console.log(`✅ Rejection email sent successfully to vendor: ${vendorEmail}`);
      } else {
        console.warn(`⚠️ Vendor ${application.vendor?._id} does not have an email address. Cannot send rejection notification.`);
      }
    } catch (emailError) {
      // Log email error but don't fail the request
      console.error("❌ Error sending rejection email:", emailError);
    }

    res.status(200).json({ message: 'Application rejected successfully', application });
  } catch (err) {
    next(err);
  }
};