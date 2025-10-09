import mongoose from 'mongoose';
const { Schema } = mongoose;

const TimeSlotSchema = new Schema({
  date: { type: Date, required: true },
  startTime: { type: String, required: true }, // e.g., "10:00"
  endTime: { type: String, required: true },   // e.g., "11:00"
  isBooked: { type: Boolean, default: false },
  bookedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  bookingId: { type: Schema.Types.ObjectId, ref: 'Event' }
}, { _id: true });

const CourtSchema = new Schema({
  name: { type: String, required: true },
  sport: { 
    type: String, 
    enum: ['basketball', 'tennis', 'football'], 
    required: true 
  },
  location: {
    campus: { type: String, required: true },
    building: { type: String },
    area: { type: String }
  },
  operatingHours: {
    startTime: { type: String, default: "08:00" },
    endTime: { type: String, default: "22:00" }
  },
  slotDuration: { type: Number, default: 60 }, // minutes per slot
  timeSlots: [TimeSlotSchema],
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Pre-save middleware to update timestamp
CourtSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Method to get available slots for a specific date
CourtSchema.methods.getAvailableSlots = function(date) {
  const dateStr = new Date(date).toISOString().split('T')[0];
  return this.timeSlots.filter(slot => 
    slot.date.toISOString().split('T')[0] === dateStr && !slot.isBooked
  );
};

// Method to get booked slots for a specific date
CourtSchema.methods.getBookedSlots = function(date) {
  const dateStr = new Date(date).toISOString().split('T')[0];
  return this.timeSlots.filter(slot => 
    slot.date.toISOString().split('T')[0] === dateStr && slot.isBooked
  );
};

export default mongoose.model('Court', CourtSchema);
