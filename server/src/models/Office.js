import mongoose from 'mongoose';
const { Schema } = mongoose;

const OfficeSchema = new Schema({

name:{
type:String,
required: true,
enum:['Military Office', 'Financial Affairs Office', 'Student Affairs Office', 'Transport Office'],
unique: true

},
type:{
    type: String,
    required: true,
    enum:['military', 'financial_affairs', 'student_affairs', 'transport'],
    unique: true
},
currentServingNumber:{
    type: Number,
    default: 0
},
isOpen:{
    type: Boolean,
    default: true
},
lastResetDate:{
    type: Date,
    default:Date.now
},
createdAt:{
    type: Date,
    default: Date.now
},
updatedAt:{
    type: Date,
    default: Date.now
}

});

OfficeSchema.index({type:1});

OfficeSchema.pre('save',function(next){
    this.updatedAt = Date.now();
    next();
});

export default mongoose.model('Office',OfficeSchema)
