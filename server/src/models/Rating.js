const mongoose = require('mongoose');
const { Schema } = mongoose;

const RatingSchema = new Schema({
  event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  score: { type: Number, min: 1, max: 5, required: true },
  text: { type: String },
  createdAt: { type: Date, default: Date.now }
});

RatingSchema.index({ event: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('Rating', RatingSchema);
