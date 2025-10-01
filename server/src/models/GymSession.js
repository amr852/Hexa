const mongoose = require('mongoose');
const { Schema } = mongoose;

const GymSessionSchema = new Schema({
  title: { type: String },
  instructor: { type: Schema.Types.ObjectId, ref: 'User' },
  type: { type: String },
  maxParticipants: { type: Number },
  participants: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  startAt: { type: Date },
  endAt: { type: Date },
  status: { type: String, enum: ['scheduled','cancelled','completed'], default: 'scheduled' }
});

module.exports = mongoose.model('GymSession', GymSessionSchema);
