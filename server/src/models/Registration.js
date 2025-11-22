import mongoose from 'mongoose';
const { Schema } = mongoose;

const RegistrationSchema = new Schema({
  event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  // User details at time of registration
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, required: true, lowercase: true },
  gucId: { type: String, required: true },
  // Registration status and dates
  status: { type: String, enum: ['registered','cancelled','attended','waitlisted'], default: 'registered' },
  registeredAt: { type: Date, default: Date.now },
  payment: {
    paid: { type: Boolean, default: false },
    amount: { type: Number },
    method: { type: String },
    ref: { type: String }
  },
  certificate: {
    sent: { type: Boolean, default: false },
    sentAt: { type: Date }
  },
  reminders: {
    reminder24Hour: { type: Boolean, default: false },
    reminder1Hour: { type: Boolean, default: false }
  }
});

RegistrationSchema.index({ event: 1, user: 1 }, { unique: true });

export default mongoose.model('Registration', RegistrationSchema);