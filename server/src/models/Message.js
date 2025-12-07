import mongoose from "mongoose";

const reactionSchema = new mongoose.Schema({
  emoji: { type: String, required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { _id: false });


const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    messageType: {
      type: String,
      // Added 'system-payment-request' to your enum
      enum: ["text", "event-share", "system-payment", "system-payment-request", "image", "file"],
      default: "text",
    },
    // --- ADD THIS 'meta' OBJECT ---
    // This allows you to store extra data for specific message types
    meta: {
      amount: { type: Number },
      status: { 
        type: String, 
        enum: ["pending", "fulfilled", "declined"],
        default: "pending"
      }
    },
    read: {
      type: Boolean,
      default: false,
    },
    // To store file information
    file: {
      url: { type: String },
      originalName: { type: String }
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    isEdited: {
      type: Boolean,
      default: false,
    }
  },
  { timestamps: true }
);
messageSchema.add({ reactions: [reactionSchema] });

const Message = mongoose.model("Message", messageSchema);
export default Message;