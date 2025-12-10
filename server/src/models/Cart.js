import mongoose from "mongoose";
const Schema = mongoose.Schema;

const CartSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    vendorId: {
      type: Schema.Types.ObjectId,
      ref: "FoodDeliveryApplication",
      required: true,
    },
    items: [
      {
        menuItemId: { type: Schema.Types.ObjectId }, // Helper to track original item
        name: { type: String, required: true },
        description: { type: String },
        image: { type: String },
        price: { type: Number, required: true },
        quantity: { type: Number, default: 1, min: 1 },
      },
    ],
    // Optional: We can calculate total dynamically, but storing it is convenient
    totalPrice: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

const Cart = mongoose.model("Cart", CartSchema);
export default Cart;
