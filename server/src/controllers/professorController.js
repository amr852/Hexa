import Event from "../models/Event.js";
export const createWorkshop = async (req, res, next) => {
  try {
    if (req.user.role !== "professor") {
      return res.status(403).json({ message: "Access denied. Professors only." });
    }

    const {
      title,
      description,
      startDate,
      endDate,
      location,
      capacity,
      registrationDeadline,
      faculty,
      professors,
      budget,
      fundingSource,
      resources
    } = req.body;

    // --- Basic Validation ---
    if (!title) return res.status(400).json({ message: "Workshop title is required" });
    if (!startDate || !endDate) return res.status(400).json({ message: "Start and end dates are required" });
    if (new Date(endDate) <= new Date(startDate)) {
      return res.status(400).json({ message: "End date must be after start date" });
    }
    if (!location || !location.campus) {
      return res.status(400).json({ message: "Location (campus) is required" });
    }
    if (!capacity || capacity < 1) {
      return res.status(400).json({ message: "Capacity must be at least 1" });
    }
    if (!registrationDeadline) {
      return res.status(400).json({ message: "Registration deadline is required" });
    }
    if (!faculty) return res.status(400).json({ message: "Faculty is required" });
    if (!professors || !Array.isArray(professors) || professors.length === 0) {
      return res.status(400).json({ message: "At least one professor must be listed" });
    }
    if (!fundingSource) return res.status(400).json({ message: "Funding source is required" });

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
      status: "pending", // goes into approval flow
      meta: {
        faculty,
        professors,
        budget,
        fundingSource,
        resources,
        registrationDeadline
      }
    });
    await newWorkshop.save();
    res.status(201).json({ message: "✅ Workshop created successfully", workshop: newWorkshop });
  } catch (err) {
    next(err);
  }
};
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
}
import Event from "../models/Event.js";

// ✅ Edit Workshop (only update provided fields)
export const editWorkshop = async (req, res, next) => {
  try {
    if (req.user.role !== "professor") {
      return res.status(403).json({ message: "Access denied. Professors only." });
    }
    const { workshopId } = req.params;
    const updates = req.body;
    // --- Only allow certain fields to be updated ---
    const allowedFields = [
      "title",
      "description",
      "startDate",
      "endDate",
      "location",
      "capacity",
      "registrationDeadline",
      "meta.faculty",
      "meta.professors",
      "meta.budget",
      "meta.fundingSource",
      "meta.resources"
    ];

    // Build a filtered object with only allowed keys
    const filteredUpdates = {};
    for (let key of Object.keys(updates)) {
      if (allowedFields.includes(key)) {
        filteredUpdates[key] = updates[key];
      }
    }

    // --- Basic validation for fields if they exist ---
    if (filteredUpdates.endDate && filteredUpdates.startDate) {
      if (new Date(filteredUpdates.endDate) <= new Date(filteredUpdates.startDate)) {
        return res.status(400).json({ message: "End date must be after start date" });
      }
    }
    if (filteredUpdates.capacity && filteredUpdates.capacity < 1) {
      return res.status(400).json({ message: "Capacity must be at least 1" });
    }

    // --- Update only provided fields ---
    const workshop = await Event.findOneAndUpdate(
      { _id: workshopId, organizer: req.user.id, type: "workshop" },
      { $set: filteredUpdates },
      { new: true, runValidators: true }
    );

    if (!workshop) {
      return res.status(404).json({ message: "Workshop not found or no permission" });
    }

    res.json({ message: "✅ Workshop updated successfully", workshop });
  } catch (err) {
    next(err);
  }
};
