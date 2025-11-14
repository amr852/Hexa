import mongoose from "mongoose";

const walletSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true, // Each user has only one wallet
    },
    balance: {
      type: Number,
      required: true,
      default: 0,
      min: 0, // Balance cannot be negative
    },
  },
  { timestamps: true }
);

export default mongoose.model("Wallet", walletSchema);