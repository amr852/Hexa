import mongoose from 'mongoose';
const { Schema } = mongoose;

const PollOption = new Schema({
  vendorApplication:{
    type: Schema.Types.ObjectId,
    ref:'VendorApplication',
    required: true
  },
  votes: [{ type: Schema.Types.ObjectId, ref: 'User' }]
}, { _id: false });


const PollSchema = new Schema({
  event: { type: Schema.Types.ObjectId, ref: 'Event' },

  question: { type: String,
      default: 'Which vendor should be approved for this booth slot?'
   },



  description: {type: String},

  conflictType:{
    type: String,
    enum:['location_time','location_only','time_only'],
    required: true
  },
  conflictDetails:{
    location:{type: String, required:true},
    duration:{type: String, required:true}
  },

  options: [PollOption],

  allowMultipleVotes:{type: Boolean, default: false},
  maxVotesPerUser:{type:Number,default:1},

  status:{
    type: String,
    enum: ['active', 'closed', 'resolved'],
    default: 'active',
  },

  winner:{
    type: Schema.Types.ObjectId,
    ref: 'VendorApplication'
  },
  resolvedAt:{type: Date},
  resolvedBy: { 
    type: Schema.Types.ObjectId, 
    ref: 'User'
  },

  createdAt: { type: Date, default: Date.now },
  closesAt:{type:Date}
});

PollSchema.pre('save', function(next) {
    if (this.isNew || this.isModified('conflictDetails')) {
        if (!this.conflictDetails.location || !this.conflictDetails.duration) {
            return next(new Error('Conflict details (location and duration) are required for a booth approval poll.'));
        }
    }
    
    if (this.options.length < 2) {
        return next(new Error('Poll must have at least 2 competing vendor applications.'));
    }
    
    next();
});

const Poll = mongoose.models.Poll || mongoose.model('Poll', PollSchema);
export default Poll;