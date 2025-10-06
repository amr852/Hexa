import mongoose from 'mongoose';
const { Schema } = mongoose;


const PlatBoothSchema= new Schema({

    name:{type: String,required: true},
    startdate:{type: Date, required: true },
    enddate:{type: Date, required: true },
    time:{type: String, required:true, match: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/},
    location:{type: String, required:true},
    short_description:{type: String, required:true},
    registrationdeadline:{type: Date, required:true}

    
})

export default model.mongoose('PlatBoothSchema',PlatBoothSchema);