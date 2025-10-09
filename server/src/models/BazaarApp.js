import mongoose from 'mongoose';

const { Schema } = mongoose;

const AttendeeSchema = new Schema({
    name:{type: String, required: true},
    email:{type: String, required: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/},
})

const BazaarAppSchema = new Schema({
    status: {type:String, enum:['accepted','pending','rejected']},
    attendees:{type: [AttendeeSchema], required: true},
    size:{type: String, required: true, enum:['2x2','4x4']}

});

export default mongoose.model('BazaarApp',BazaarAppSchema);