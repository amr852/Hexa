



import mongoose from 'mongoose';
const { Schema } = mongoose;

const GymSessionSchema = new Schema({
  date:{type: Date, required:true},
  type: { type: String,
     enum:['yoga','pilates','aerobics','zumba','cross circuit','kick-boxing'],
      default:'yoga'
    , required:true},
  
  maxParticipants: { type: Number, min:1 ,required:true, max:50},
  time:{type: String, required:true, match: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/},
  duration:{type: Number, required:true, min:30},
  status:{
    type:String, enum: ['active', 'cancelled'], default: 'active'
  },
  attendees:[{
    type: Schema.Types.ObjectId,
    ref: 'User'
  }]

});

export default mongoose.model('GymSession', GymSessionSchema);