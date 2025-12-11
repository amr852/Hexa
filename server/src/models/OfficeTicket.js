import mongoose from 'mongoose';


const {Schema}=mongoose;

const OfficeTicketSchema = new Schema({
    officeType:{
            type: String,
            required: true,
            enum: ['military', 'financial_affairs', 'student_affairs', 'transport']
    },

    student: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },

    ticketNumber: {
        type:Number,
        required:true
    },
    status:{
        type:String,
        enum: ['waiting', 'serving', 'served', 'cancelled'],
        default: 'waiting'
    },
    servedAt:{
        type: Date
    },
    createdAt:{
        type: Date,
        default: Date.now
    },
    updatedAt:{
        type:Date,
        default: Date.now
    }
});

OfficeTicketSchema.index({student: 1, officeType: 1, createdAt: 1});
OfficeTicketSchema.index({ officeType: 1, status: 1 });
OfficeTicketSchema.index({ officeType: 1, createdAt: -1 });

OfficeTicketSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

export default mongoose.model('OfficeTicket', OfficeTicketSchema);