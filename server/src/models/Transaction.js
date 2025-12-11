import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    wallet: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Wallet",
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    type: {
      type: String,
      enum: ["deposit", "payment", "refund", "withdrawal", "transfer"],
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "completed", "failed", "cancelled"],
      default: "pending",
    },
    description: {
      type: String,
      trim: true,
    },
    // For linking a transaction to another document (e.g., an Event or Registration)
    reference: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "referenceModel",
    },
    referenceModel: {
      type: String,
      enum: ["Event", "Registration", "VendorApplication", "FoodDeliveryApplication", "Order"],
    },
  },
  { timestamps: true }
);

export default mongoose.model("Transaction", transactionSchema);