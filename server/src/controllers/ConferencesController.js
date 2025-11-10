import Joi from "joi";
import Event from "../models/Event.js";
import Notification from "../models/Notification.js";

const ConferenceSchema = Joi.object({
  title: Joi.string().min(2).required(),
  startdate: Joi.date().required(),
  enddate: Joi.date().required(),
  time: Joi.string()
    .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .required()
    .messages({
      "string.pattern.base": "Time must be in HH:MM (24-hour) format",
    }),
  shortDesc: Joi.string().required(),
  fullAgenda: Joi.string().required(),
  link: Joi.string()
    .uri()
    .required()
    .messages({
      "string.uri": "Link must be a valid URL",
    }),
  budget: Joi.number().positive().required(),
  sourceFund: Joi.string().valid("external", "GUC").required(),
  extras: Joi.string().required(),
  allowedRoles: Joi.array().items(Joi.string()).optional(),
});
 
export async function createConference(req, res, next) {
  try {
    const { value, error } = ConferenceSchema.validate(req.body);
    if (error)
      return res.status(400).json({ message: error.message });

    const {
      title,
      startdate,
      startDate,
      enddate,
      endDate,
      time,
      shortDesc,
      description,
      fullAgenda,
      link,
      budget,
      sourceFund,
      extras,
      allowedRoles
    } = value;

    // 🧠 Normalize inputs
    const normalizedTitle = title || value.name;
    const normalizedStart = startdate || startDate;
    const normalizedEnd = enddate || endDate;
    const normalizedDesc = shortDesc || description;

    // 🧱 Validate required fields
    if (!normalizedTitle || !normalizedStart || !normalizedEnd || !normalizedDesc) {
      return res.status(400).json({
        message:
          "Missing required fields: title/name, startdate, enddate, or description.",
      });
    }

    // ✅ Create the conference event
    const conference = await Event.create({
      title: normalizedTitle,
      startDate: normalizedStart,
      endDate: normalizedEnd,
      description: normalizedDesc,
      type: "conference",
      organizer: req.user.id,
      allowedRoles: allowedRoles || [],
      meta: {
        time: time,
        fullAgenda: fullAgenda,
        link: link,
        budget: budget,
        fundingSource: sourceFund,
        extras: extras,
      },
      status: "published",
    });

    // 📢 Broadcast notification for the new conference
    await Notification.create({
      isBroadcast: true,
      targetRoles: allowedRoles.length > 0 ? allowedRoles : ["student", "staff", "professor", "events_office"],
      type: "event_created",
      title: "New Conference Created",
      message: `A new conference "${normalizedTitle}" has been created and will take place from ${new Date(
        normalizedStart
      ).toLocaleDateString()} to ${new Date(normalizedEnd).toLocaleDateString()}.`,
      data: {
        eventId: conference._id,
        eventType: "conference",
        eventTitle: normalizedTitle,
        startDate: normalizedStart,
        endDate: normalizedEnd,
      },
      readBy: [],
    });

    // ✅ Success response
    res
      .status(201)
      .json({ message: "Conference Created Successfully", conference });
  } catch (err) {
    if (err.code === 11000)
      return res.status(409).json({ message: "Duplicate Conference" });
    next(err);
  }
}


export async function getAllConferences(req, res, next) {
  try {
    const doc = await Event.find({ type: 'conference' });
    res.status(200).json({ Conference: doc });
  } catch (err) {
    next(err);
  }
}

export async function getConference(req, res, next) {
  try {
    const { id } = req.params;
    const doc = await Event.findOne({ _id: id, type: 'conference' });
    if (!doc) return res.status(404).json({ message: 'Conference not found' });
    res.status(200).json({ Conference: doc });
  } catch (err) {
    next(err);
  }
}

export async function updateConference(req, res, next) {
  try {
    const { id } = req.params;
    const event = await Event.findOne({ _id: id, type: 'conference' });
    if (!event) return res.status(404).json({ message: 'Conference not found' });

    // Allow update only if user is the organizer or an admin/events_office
    if (event.organizer.toString() !== req.user.id && !['events_office', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: You are not authorized to update this conference' });
    }

    const doc = await Event.findOneAndUpdate(
      { _id: id, type: 'conference' },
      req.body,
      { new: true, runValidators: true }
    );
    if (!doc) return res.status(404).json({ message: 'Conference not found' });
    res.status(200).json({ message:"Conference updated successfully", Conference: doc });
  } catch (err) {
    next(err);
  }
}

export async function deleteConference(req, res, next) {
  try {
    const { id } = req.params;
    const event = await Event.findOne({ _id: id, type: 'conference' });
    if (!event) return res.status(404).json({ message: "Conference not found" });

    // Allow delete only if user is the organizer or an admin/events_office
    if (event.organizer.toString() !== req.user.id && !['events_office', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: You are not authorized to delete this conference' });
    }
    const doc = await Event.findOneAndDelete({ _id: id, type: 'conference' });
    if (!doc) {
      return res.status(404).json({ message: "Conference not found" });
    }
    res.status(200).json({ message: "Conference deleted successfully" });
  } catch (err) {
    next(err);
  }
  
}