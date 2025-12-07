import mongoose from "mongoose";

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
      enum: ["text", "event-share", "system-payment", "system-payment-request"],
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
    }
  },
  { timestamps: true }
);

const Message = mongoose.model("Message", messageSchema);
export default Message;