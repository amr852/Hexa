import mongoose from 'mongoose';

const { Schema } = mongoose;


const BazaarSchema = new Schema({

    name:{type: String,required: true},
    startdate:{type: Date, required: true },
    enddate:{type: Date, required: true },
    time:{type: String, required:true, trim: true},
    location:{type: String, required:true},
    short_description:{type: String, required:true},
    registrationdeadline:{type: Date, required:true}
})


export default mongoose.model('BazaarSchema',BazaarSchema);