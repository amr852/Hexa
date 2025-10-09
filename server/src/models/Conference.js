import mongoose from "mongoose" ;

const {Schema} = mongoose ;


const ConferenceSchema = new Schema({
    name :{type : String,required: true },
    startdate:{type: Date, required: true },
    enddate:{type: Date, required: true },
    time:{type: String, required:true, match: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/},
    shortDesc:{type : String , required: true},
    fullAgenda:{ type: String, required: true},
    link:{type: String, required: true},
    budget:{type: Number, required: true},
    sourceFund:{type:String, enum:['external','GUC'], required: true},
    extras:{type : String , required: true}
})


export default mongoose.model('Conference',ConferenceSchema);