import Event from "../models/Event.js";
import Notification from "../models/Notification.js";

export async function acceptWorkshop(req, res) {
  try {
    const { id } = req.params;
    const approverId = req.user?._id;
    const { comment, price ,allowedRoles} = req.body;

    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      return res.status(400).json({
        message: "A valid, non-negative price is required to accept a workshop.",
      });
    }

    const workshop = await Event.findById(id);
    if (!workshop) {
      return res.status(404).json({ message: "Workshop not found" });
    }

    if (workshop.type !== "workshop") {
      return res.status(400).json({ message: "This is not a workshop" });
    }

    if (
      workshop.organizer.toString() !== String(req.user._id) &&
      req.user.role !== "events_office"
    ) {
      return res.status(403).json({ message: "Unauthorized access :v" });
    }

    if (workshop.status !== "pending") {
      return res.status(400).json({
        message: `Cannot accept a ${workshop.status} workshop`,
      });
    }

    // --- Update workshop ---
    workshop.status = "approved";
    // Clear any previous change-request or rejection comment
    workshop.comment = undefined;
    workshop.price = numericPrice;
    workshop.allowedRoles = allowedRoles || [];
    workshop.approvals.push({
      step: "final",
      role: "admin",
      by: approverId,
      status: "approved",
      comment: comment || "Workshop approved and price set.",
      at: new Date(),
    });

    await workshop.save();

    // --- Personal notification to organizer ---
    await Notification.create({
      user: workshop.organizer,
      type: "workshop_status",
      title: "Workshop Approved",
      message: `Your workshop "${workshop.title}" has been approved with price ${numericPrice}.`,
      data: {
        workshopId: workshop._id,
        status: "approved",
        price: numericPrice,
      },
    });

    // --- Broadcast notification to all relevant roles EXCEPT the organizer ---
    await Notification.create({
      isBroadcast: true,
      targetRoles: allowedRoles.length > 0 ? allowedRoles : ["student", "staff", "professor", "events_office"],
      excludeUsers: [workshop.organizer], // ✅ new field to exclude the organizer by ID
      type: "event_created",
      title: "Workshop Approved",
      message: `Workshop "${workshop.title}" has been approved and is now open for registration.`,
      data: {
        eventId: workshop._id,
        eventType: "workshop",
        eventTitle: workshop.title,
        price: numericPrice,
      },
      readBy: [],
    });

    res
      .status(200)
      .json({ message: "Workshop accepted successfully", workshop });
  } catch (err) {
    console.error("acceptWorkshop error:", err);
    res.status(500).json({ message: "Failed to accept workshop" });
  }
}



export async function rejectWorkshop(req, res) {
  try {
    const { id } = req.params;
    const approverId = req.user?._id;
    const comment = req.body.comment || "";

    const workshop = await Event.findById(id);
    if (!workshop) {
      return res.status(404).json({ message: "workshop not found" });
    }

    if (workshop.type !== "workshop") {
      return res
        .status(400)
        .json({ message: "this event is not a workshop" });
    }

    if (
      workshop.organizer.toString() !== String(req.user._id) &&
      req.user.role !== "events_office"
    ) {
      return res
        .status(403)
        .json({ mesage: "Unauthorized access :v" });
    }

    if (workshop.status !== "pending") {
      return res.status(400).json({
        message: `cannot reject a ${workshop.status} workshop`,
      });
    }

    workshop.status = "rejected";
    // Save rejection comment for the organizer to view
    workshop.comment = comment || workshop.comment || "Rejected";
    workshop.approvals.push({
      step: "final",
      role: "admin",
      by: approverId,
      status: "rejected",
      comment,
      at: new Date(),
    });

    await workshop.save();

    await Notification.create({
      user: workshop.organizer,
      type: "workshop_status",
      title: "Workshop Rejected",
      message:
        comment && comment.trim().length > 0
          ? `Your workshop "${workshop.title}" has been rejected. Reason: ${comment}`
          : `Your workshop "${workshop.title}" has been rejected.`,
      data: {
        workshopId: workshop._id,
        status: "rejected",
      },
    });

    res
      .status(200)
      .json({ message: "workshop rejected successfully", workshop });
  } catch (err) {
    console.error("rejectWorkshop error:", err);
    res.status(500).json({
      message: "Failed to reject workshop",
      error: err.message,
    });
  }
}
export async function requestWorkshopEdits(req, res) {
  try {
    const { id } = req.params;
    const { comment } = req.body;
    const approverId = req.user?._id;

    const workshop = await Event.findById(id);
    if (!workshop) {
      return res.status(404).json({ message: "workshop not found" });
    }

    if (workshop.type !== "workshop") {
      return res
        .status(400)
        .json({ message: "this event is not a workshop" });
    }

    if (
      workshop.organizer.toString() !== String(req.user._id) &&
      req.user.role !== "events_office"
    ) {
      return res.status(403).json({
        mesage: "Unauthorized access :v",
      });
    }

    workshop.status = "change-requested";
    // Store the comment for the organizer (professor) to view
    workshop.comment = comment || "Edits requested";
    workshop.approvals.push({
      step: "review",
      role: "admin",
      by: approverId,
      status: "edits-requested",
      comment: comment || "Edits requested",
      at: new Date(),
    });

    await workshop.save();

    await Notification.create({
      user: workshop.organizer,
      type: "workshop_edit_request",
      title: "Edits Requested for Your Workshop",
      message:
        comment && comment.trim().length > 0
          ? `Edits requested for your workshop "${workshop.title}": ${comment}`
          : `Edits have been requested for your workshop "${workshop.title}".`,
      data: {
        workshopId: workshop._id,
        status: "change-requested",
      },
    });

    res.status(200).json({
      message: "Edit request submitted successfully",
      workshop,
    });
  } catch (err) {
    console.error("requestWorkshopEdits error:", err);
    res.status(500).json({
      message: "Failed to request edits",
      error: err.message,
    });
  }
}
