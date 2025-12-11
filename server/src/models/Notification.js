import mongoose from 'mongoose';
const { Schema } = mongoose;

const NotificationSchema = new Schema({
  /*user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, required: true }, // e.g., 'workshop_submission', 'event_update'
  title: { type: String, required: true },
  message: { type: String, required: true },
  data: { type: Schema.Types.Mixed }, // Optional: store additional data like workshopId, link
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }*/

  user: { type: Schema.Types.ObjectId, ref: 'User' }, // Optional now - only for personal notifications
  isBroadcast: { type: Boolean, default: false },
  targetRoles: [{ type: String }], // ['Student', 'Staff', 'TA', 'Professor', 'EventsOffice']
  excludeUsers: [{ type: Schema.Types.ObjectId, ref: 'User' }], // ✅ Users to exclude from broadcast
  readBy: [{ type: Schema.Types.ObjectId, ref: 'User' }], // Users who have read this broadcast
  type: { type: String, required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  data: { type: Schema.Types.Mixed },
  read: { type: Boolean, default: false }, // For personal notifications only
  createdAt: { type: Date, default: Date.now }

});

NotificationSchema.statics.createTicketNotification = async function(userId, officeName, ticketNumber) {
  return this.create({
    user: userId,
    type: 'ticket_turn',
    title: 'Your Turn is Up!',
    message: `Please proceed to ${officeName}. Your ticket #${ticketNumber} is being served.`,
    data: { officeName, ticketNumber }
  });
};

export default mongoose.model('Notification', NotificationSchema)
