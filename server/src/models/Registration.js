const mongoose = require('mongoose');
const { Schema } = mongoose;

const RegistrationSchema = new Schema({
  event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['registered','cancelled','attended','waitlisted'], default: 'registered' },
  registeredAt: { type: Date, default: Date.now },
  payment: {
    paid: { type: Boolean, default: false },
    amount: { type: Number },
    method: { type: String },
    ref: { type: String }
  }
});

RegistrationSchema.index({ event: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('Registration', RegistrationSchema);
