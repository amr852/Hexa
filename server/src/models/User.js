import mongoose, { model } from 'mongoose';
const { Schema } = mongoose;

const VendorProfileSchema = new Schema(
  {
    companyName: { type: String, required: true },
    taxCard: { type: String }, // Corrected from taxCardUrl
    logo: { type: String },    // Corrected from logoUrl
    documents: [{ type: Schema.Types.ObjectId, ref: "Document" }],
    approved: { type: Boolean, default: false },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User" },
    approvedAt: { type: Date },
  },
  { _id: false }
);

const UserSchema = new Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  passwordHash: { type: String, required: true },
  firstName: { type: String },
  lastName: { type: String },
  gucId: { type: String },
  role: { type: String },
  requestedRole: { 
    type: String,
    enum: ['student', 'ta', 'professor', 'staff']
  },
  phone: { type: String },
  avatarUrl: { type: String },
  verified: { type: Boolean, default: false },
  emailVerificationToken: { type: String },
  emailVerificationTokenExpires: { type: Date },
  vendorProfile: VendorProfileSchema,
  passwordResetToken: { type: String },
  passwordResetExpires: { type: Date },
  isBlocked: { type: Boolean, default: false },
  favorites: [{
    type: Schema.Types.ObjectId,
    ref: 'Event'
  }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

UserSchema.index({ email: 1 });
UserSchema.pre("save", function (next) {
  this.updatedAt = Date.now();
  next();
});

export default mongoose.model("User", UserSchema);