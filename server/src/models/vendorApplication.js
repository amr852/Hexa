import mongoose from 'mongoose';
const { Schema } = mongoose;

const AttendeeSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, lowercase: true, trim: true }
}, { _id: false });

const VendorApplicationSchema = new Schema({
  vendor: { 
    type: Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  applicationType: { 
    type: String, 
    enum: ['bazaar', 'booth'], 
    required: true 
  },
  // For bazaar applications
  bazaar: { 
    type: Schema.Types.ObjectId, 
    ref: 'Event' 
  },
  // For standalone booth applications
  location: { 
    type: String 
  },
  duration: { 
    type: String 
  },
  // Common fields
  boothSize: { 
    type: String, 
    required: true 
  },
  attendees: {
    type: [AttendeeSchema],
    validate: {
      validator: function(arr) {
        return arr.length >= 1 && arr.length <= 5;
      },
      message: 'Attendees must be between 1 and 5'
    },
    required: true
  },
  status: { 
    type: String, 
    enum: ['pending', 'in_poll', 'accepted', 'rejected'], 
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
  currentPollId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: 'Poll',
  default: null
},
attendeeIds: {
  type: [
    {
      // match attendees by name/email 
      name: { type: String },
      email: { type: String, lowercase: true, trim: true },

      // ID details
      idNumber: { type: String },     // typed id number
      uploadedAt: { type: Date, default: Date.now }
    }
  ],
  default: []
},

  payment: {
    paid: { type: Boolean, default: false },
    amount: { type: Number },
    method: { type: String },
    ref: { type: String }
  }
});

// Validate that bazaar applications have a bazaar reference
VendorApplicationSchema.pre('save', function(next) {
  if (this.applicationType === 'bazaar' && !this.bazaar) {
    next(new Error('Bazaar reference is required for bazaar applications'));
  } else if (this.applicationType === 'booth' && !this.location) {
    next(new Error('Location is required for booth applications'));
  } else if (this.applicationType === 'booth' && !this.duration) {
    next(new Error('Duration is required for booth applications'));
  } else {
    next();
  }
});

// Check if model already exists before creating it
const VendorApplication = mongoose.models.VendorApplication || mongoose.model('VendorApplication', VendorApplicationSchema);

export default VendorApplication;