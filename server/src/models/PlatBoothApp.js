import mongoose from 'mongoose';
const { Schema } = mongoose;
const AttendeeSchema = new Schema({
    name:{type: String, required: true},
    email:{type: String, required: true, 
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/},
})

const PlatBoothAppSchema = new Schema({
    attendees:{type: [AttendeeSchema], required: true},
    status: {type:String, enum:['accepted','pending','rejected'], default:'pending'},
    duration:{type: Number, required:true, min:1, max:4},
    location:{type: String, required:true},
    size:{type: String, required: true, enum:['2x2','4x4']}

});

export default mongoose.model('PlatBooth',PlatBoothAppSchema);