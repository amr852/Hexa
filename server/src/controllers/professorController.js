import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import mongoose from 'mongoose';
import User from "../models/User.js";
import Notification from "../models/Notification.js";

/**
 * Create Workshop
 */
export const createWorkshop = async (req, res, next) => {
  try {
    if (req.user.role !== "professor") {
      return res.status(403).json({ message: "Access denied. Professors only." });
    }

    const {
      title,
      description,
      agenda,
      startDate,
      startTime,
      endDate,
      endTime,
      location,
      capacity,
      registrationDeadline,
      faculty,
      professors,
      budget,
      fundingSource,
      resources,
      allowedRoles 
    } = req.body;

    // --- Validation ---
    if (!title) return res.status(400).json({ message: "Workshop title is required" });
    if (!startDate || !endDate)
      return res.status(400).json({ message: "Start and end date/time are required" });
    if (!startTime || !endTime)
      return res.status(400).json({ message: "Start and end times are required" });

    const startDateTime = new Date(startDate);
    const endDateTime = new Date(endDate);
    if (endDateTime <= startDateTime)
      return res.status(400).json({ message: "End date/time must be after start date/time" });

    if (!location?.campus)
      return res.status(400).json({ message: "Location (campus) is required" });
    if (!["GUC Cairo", "GUC Berlin"].includes(location.campus))
      return res.status(400).json({ message: "Campus must be either 'GUC Cairo' or 'GUC Berlin'" });

    if (!capacity || capacity < 1)
      return res.status(400).json({ message: "Capacity must be at least 1" });
    if (!registrationDeadline)
      return res.status(400).json({ message: "Registration deadline is required" });
    if (!faculty)
      return res.status(400).json({ message: "Faculty is required" });
    if (!Array.isArray(professors) || professors.length === 0)
      return res.status(400).json({ message: "At least one professor must be listed" });
    if (!fundingSource)
      return res.status(400).json({ message: "Funding source is required" });
    if (!["external", "GUC"].includes(fundingSource))
      return res.status(400).json({ message: "Funding source must be either 'external' or 'GUC'" });

    const newWorkshop = new Event({
      title,
      description,
      type: "workshop",
      organizer: req.user.id,
      startDate,
      endDate,
      location,
      capacity,
      spotsRemaining: capacity,
      allowedRoles, 
      status: "pending",
      meta: {
        startTime,
        endTime,
        agenda,
        faculty,
        professors,
        budget,
        fundingSource,
        resources,
        registrationDeadline
      }
    });

    await newWorkshop.save();

    // --- Create notifications for Events Office ---
    try {
      const eventsOfficeUsers = await User.find({ role: 'events_office' }).select('_id');
      const professorName = `${req.user.firstName} ${req.user.lastName}`;

      if (eventsOfficeUsers.length > 0) {
        const notifications = eventsOfficeUsers.map(officeUser => ({
          user: officeUser._id,
          type: 'workshop_submission',
          title: 'New Workshop Request',
          message: `Professor ${professorName} has submitted a new workshop titled "${newWorkshop.title}" for approval.`,
          data: {
            workshopId: newWorkshop._id,
            link: '/events-office/workshops' // Link to the management page
          }
        }));
        await Notification.insertMany(notifications);
      }
    } catch (notificationError) {
      console.error("Failed to create workshop submission notifications:", notificationError);
    }

    res.status(201).json({
      message: "✅ Workshop created successfully",
      workshop: newWorkshop
    });
  } catch (err) {
    next(err);
  }
};

/**
 * View Workshops Created by Professor
 */
export const viewMyWorkshops = async (req, res, next) => {
  try {
    if (req.user.role !== "professor") {
      return res.status(403).json({ message: "Access denied. Professors only." });
    }

    const workshops = await Event.find({ organizer: req.user.id, type: "workshop" })
      .sort({ createdAt: -1 });

    res.json({
      message: "Workshops retrieved successfully",
      total: workshops.length,
      workshops
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Edit Workshop
 */
export const editWorkshop = async (req, res, next) => {
  try {
    if (req.user.role !== "professor") {
      return res.status(403).json({ message: "Access denied. Professors only." });
    }

    const { workshopId } = req.params;
    const updates = req.body;

    const allowedFields = [
      "title",
      "description",
      "startDate",
      "endDate",
      "location",
      "capacity",
      "registrationDeadline",
      "meta",
      "allowedRoles"
    ];

    // --- Filter only allowed fields ---
    const filteredUpdates = {};
    for (let key of allowedFields) {
      if (updates[key] !== undefined) {
        filteredUpdates[key] = updates[key];
      }
    }

    // --- Validate ---
    if (filteredUpdates.capacity && filteredUpdates.capacity < 1)
      return res.status(400).json({ message: "Capacity must be at least 1" });

    if (filteredUpdates.startDate || filteredUpdates.endDate) {
      const workshop = await Event.findById(workshopId).select("startDate endDate");
      if (!workshop) return res.status(404).json({ message: "Workshop not found" });

      const newStart = new Date(filteredUpdates.startDate || workshop.startDate);
      const newEnd = new Date(filteredUpdates.endDate || workshop.endDate);

      if (newEnd <= newStart)
        return res.status(400).json({ message: "End date/time must be after start date/time" });
    }

    if (filteredUpdates.location?.campus) {
      if (!["GUC Cairo", "GUC Berlin"].includes(filteredUpdates.location.campus)) {
        return res.status(400).json({ message: "Campus must be either 'GUC Cairo' or 'GUC Berlin'" });
      }
    }

    if (filteredUpdates.meta?.fundingSource) {
      if (!["external", "GUC"].includes(filteredUpdates.meta.fundingSource)) {
        return res.status(400).json({ message: "Funding source must be either 'external' or 'GUC'" });
      }
    }

    // Find the workshop to check its current status
    const workshopToUpdate = await Event.findOne({ _id: workshopId, organizer: req.user.id, type: "workshop" });
    if (!workshopToUpdate) return res.status(404).json({ message: "Workshop not found or you do not have permission to edit it." });


    const updatedWorkshop = await Event.findOneAndUpdate(
      { _id: workshopId, organizer: req.user.id, type: "workshop" },
      { $set: filteredUpdates },
      { new: true, runValidators: true }
    );

    if (!updatedWorkshop)
      return res.status(404).json({ message: "Workshop not found or no permission" });

    // If the workshop status was 'change-requested', set it back to 'pending' for re-approval.
    if (workshopToUpdate.status === 'change-requested') {
      updatedWorkshop.status = 'pending';
      // Clear previous edit request comment after professor submits edits
      updatedWorkshop.comment = undefined;
      await updatedWorkshop.save();
    }

    res.json({ message: "✅ Workshop updated successfully", workshop: updatedWorkshop });
  } catch (err) {
    next(err);
  }
};

export const getWorkshopById = async (req, res, next) => {
  try {
    if (req.user.role !== "professor") {
      return res.status(403).json({ message: "Access denied. Professors only." });
    }

    const { workshopId } = req.params;

    const workshop = await Event.findOne({
      _id: workshopId,
      organizer: req.user.id,
      type: "workshop"
    });

    if (!workshop) {
      return res.status(404).json({ message: "Workshop not found or you don’t have permission." });
    }

    res.json({
      message: "Workshop retrieved successfully",
      workshop
    });
  } catch (err) {
    next(err);
  }
};
export const deleteWorkshop = async (req, res, next) => {
  try {
    if (req.user.role !== "professor") {
      return res.status(403).json({ message: "Access denied. Professors only." });
    }
    const {workshopId} = req.params;

    // Find the workshop first to check its status
    const workshop = await Event.findOne({
      _id: workshopId,
      organizer: req.user.id,
      type: "workshop"
    });

    if (!workshop) {
      return res.status(404).json({ message: "Workshop not found or you do not have permission to delete it." });
    }

    // Only allow deletion for workshops that are not yet approved
    if (!['pending', 'change-requested'].includes(workshop.status)) {
      return res.status(400).json({ message: `Cannot delete a workshop with status '${workshop.status}'.` });
    }

    await workshop.deleteOne();
    res.json({ message: "✅ Workshop deleted successfully", workshop });
  } catch (err) {
    next(err);  
}
}
export const viewPartsAndRemains = async (req, res, next) => {
  
  try {
    if (!req.user || req.user.role !== 'professor') {
      return res
        .status(403)
        .json({ message: 'Access denied. Professors only.' });
    }
    const { workshopId } = req.params;
    if (!workshopId || !mongoose.Types.ObjectId.isValid(workshopId)) {
      return res
        .status(400)
        .json({ message: 'Valid workshopId is required.' });
    }
    const workshop = await Event.findById(workshopId);
    if (!workshop) {
      return res.status(404).json({ message: 'Workshop not found.' });
    }
    if (String(workshop.organizer) !== String(req.user._id)) {
      return res.status(403).json({
        message:
          'Access denied. You can only view participants of workshops you created.',
      });
    }
    if (workshop.type !== 'workshop') {
      return res
        .status(400)
        .json({ message: 'This event is not a workshop.' });
    }
    const registrations = await Registration.find({
      event: workshopId,
      status: { $in: ['registered', 'attended'] },
    })
      .populate({
        path: 'user',
        select:
          'firstName lastName email gucId role phone avatarUrl vendorProfile',
      })
      .sort({ registeredAt: -1 });
    const participants = registrations.map((reg) => {
      const u = reg.user || {};
      return {
        registrationId: reg._id,
        userId: u._id,
        name: `${u.firstName || ''} ${u.lastName || ''}`.trim(),
        email: u.email,
        gucId: u.gucId,
        role: u.role,
        phone: u.phone,
        avatarUrl: u.avatarUrl,
        status: reg.status,
        registeredAt: reg.registeredAt,
        payment: reg.payment,
      };
    });
    const registeredCount = participants.length;
    const spotsRemaining =
      typeof workshop.spotsRemaining === 'number'
        ? workshop.spotsRemaining
        : typeof workshop.capacity === 'number'
        ? Math.max(workshop.capacity - registeredCount, 0)
        : null;
    return res.status(200).json({
      message:
        'Participants and remaining spots retrieved successfully.',
      workshop: {
        id: workshop._id,
        title: workshop.title,
        capacity: workshop.capacity,
      },
      totalParticipants: registeredCount,
      spotsRemaining,
      participants,
    });
  } catch (err) {
    return next(err);
  }
};

