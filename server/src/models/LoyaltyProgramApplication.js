import mongoose from 'mongoose';
const { Schema } = mongoose;

const LoyaltyProgramApplicationSchema = new Schema({
  vendor: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  discountRate: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
    validate: {
      validator: function(value) {
        return value >= 0 && value <= 100;
      },
      message: 'Discount rate must be between 0 and 100'
    }
  },
  promoCode: {
    type: String,
    required: true,
    trim: true,
    uppercase: true,
    validate: {
      validator: function(value) {
        // Alphanumeric, 3-20 characters
        return /^[A-Z0-9]{3,20}$/.test(value);
      },
      message: 'Promo code must be 3-20 alphanumeric characters (uppercase)'
    }
  },
  termsAndConditions: {
    type: String,
    required: true,
    trim: true,
    minlength: [10, 'Terms and conditions must be at least 10 characters']
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'cancelled'],
    default: 'pending'
  },
  appliedAt: {
    type: Date,
    default: Date.now
  },
  reviewedAt: {
    type: Date
  },
  reviewedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  },
  rejectionReason: {
    type: String
  },
  approvedAt: {
    type: Date
  },
  cancelledAt: {
    type: Date
  }
});

// Ensure one application per vendor (can be updated if rejected)
LoyaltyProgramApplicationSchema.index({ vendor: 1 });

// Check if model already exists before creating it
const LoyaltyProgramApplication = mongoose.models.LoyaltyProgramApplication 
  || mongoose.model('LoyaltyProgramApplication', LoyaltyProgramApplicationSchema);

export default LoyaltyProgramApplication;

