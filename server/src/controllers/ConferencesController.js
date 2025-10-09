import Joi from "joi";
import Conference from "../models/Conference.js";

const ConferenceSchema = Joi.object({
  name: Joi.string().min(2).required(),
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
});
 

export async function createConference(req, res, next) {
  try {

    const { value, error } = ConferenceSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });
    const doc = await Conference.create({ ...value});
    res.status(201).json({ Conference: doc });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Duplicate Conference for this merchant' });
    next(err);
  }
}