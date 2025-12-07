import mongoose from "mongoose";
const Schema = mongoose.Schema;

const foodDeliveryApplicationSchema = new Schema(
  {
    vendor: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    booth: {
      type: Schema.Types.ObjectId,
      ref: "VendorApplication",
      required: [true, "A valid booth application is required."],
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "cancelled"],
      default: "pending",
    },
    menuUrl: {
      type: String,
      required: [true, "A menu URL is required."],
    },
    deliveryHours: {
      type: String,
      required: [true, "Delivery hours are required."],
    },
    contactNumber: {
      type: String,
      required: [true, "A contact number is required."],
    },
    payment: {
      fee: {
        type: Number,
        required: true,
      },
      status: {
        type: String,
        enum: ["pending", "paid", "waived"],
        default: "pending",
      },
      deadline: Date,
      paidAt: Date,
    },
    rejectionReason: {
      type: String,
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
    approvedAt: Date,
    cancelledAt: Date,
  },
  { timestamps: true }
);

const FoodDeliveryApplication = mongoose.model(
  "FoodDeliveryApplication",
  foodDeliveryApplicationSchema
);

export default FoodDeliveryApplication;
