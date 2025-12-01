import mongoose from 'mongoose';
const { Schema } = mongoose;

const ApprovalSchema = new Schema({
  step: { type: String },
  role: { type: String },
  by: { type: Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['pending','approved','rejected', 'edits-requested'], default: 'pending' },
  comment: { type: String },
  at: { type: Date }
}, { _id: false });

const EventSchema = new Schema({
  title: { type: String, required: true },
  description: { type: String },
  type: { type: String, enum: ['booth','bazaar','trip','competition','workshop','conference','gym_session','court_reservation','other'], required: true },
  category: { type: String },
  organizer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  organizerType: { type: String, enum: ['user','vendor'], default: 'user' },
  startDate: { type: Date },
  endDate: { type: Date },
  location: {
    campus: { type: String },
    building: { type: String },
    room: { type: String },
    city: { type: String }
  },
  capacity: { type: Number },
  spotsRemaining: { type: Number },
  price: { type: Number, default: 0 },
  currency: { type: String, default: 'EGP' },
  status: { type: String, enum: ['change-requested','draft','pending','approved','published','cancelled', 'rejected'], default: 'draft' },
  vendors: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  participants: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  isArchived: { type: Boolean, default: false },
  documents: [{ type: Schema.Types.ObjectId, ref: 'Document' }],
  approvals: [ApprovalSchema],
  // Latest admin comment for status such as 'change-requested' or 'rejected'
  comment: { type: String },
  polls: [{ type: Schema.Types.ObjectId, ref: 'Poll' }],
  ratingsCount: { type: Number, default: 0 },
  avgRating: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
  allowedRoles: { type: [String], default: [] },
  certificatesSent: { type: Boolean, default: false }, // Tracks if the certificate job has been run
  meta: { type: Schema.Types.Mixed }
});

EventSchema.pre('save', function(next){ this.updatedAt = Date.now(); next(); });

export default mongoose.model('Event', EventSchema);
