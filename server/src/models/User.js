const mongoose = require('mongoose');
const { Schema } = mongoose;

const VendorProfileSchema = new Schema({
  companyName: { type: String },
  taxCardUrl: { type: String },
  logoUrl: { type: String },
  documents: [{ type: Schema.Types.ObjectId, ref: 'Document' }],
  approved: { type: Boolean, default: false },
  approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  approvedAt: { type: Date }
}, { _id: false });

const UserSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  firstName: { type: String },
  lastName: { type: String },
  gucId: { type: String },
  role: { type: String, enum: ['student','staff','ta','professor','admin','events_office','vendor'], required: true },
  phone: { type: String },
  avatarUrl: { type: String },
  verified: { type: Boolean, default: false },
  vendorProfile: VendorProfileSchema,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

UserSchema.index({ email: 1 });
UserSchema.pre('save', function(next){ this.updatedAt = Date.now(); next(); });

module.exports = mongoose.model('User', UserSchema);
