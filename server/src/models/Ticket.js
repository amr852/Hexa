import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  // ✅ Add messageType to distinguish between user chat and system logs
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const ticketSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // The student/user
    subject: { type: String, required: true, default: 'Support Request' },
    description: { type: String, required: true }, // Initial issue description
    status: {
      type: String,
      enum: ['open', 'in-progress', 'resolved', 'closed'],
      default: 'open',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    // ✅ NEW: Field to track which staff member is handling the ticket
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    // Store chat history here
    messages: [messageSchema] 
  },
  { timestamps: true }
);

const Ticket = mongoose.model('Ticket', ticketSchema);
export default Ticket;
