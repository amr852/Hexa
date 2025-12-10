import Order from "../models/Order.js";
import Cart from "../models/Cart.js";
import Transaction from "../models/Transaction.js";
import Wallet from "../models/Wallet.js";
import FoodDeliveryApplication from "../models/FoodDeliveryApplication.js";
import User from "../models/User.js";
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export const createOrder = async (req, res) => {
  try {
    const { deliveryDetails, paymentMethod, paymentIntentId } = req.body;
    const userId = req.user._id;

    if (!deliveryDetails || !paymentMethod) {
      return res.status(400).json({ error: "Missing required details" });
    }

    const cart = await Cart.findOne({ user: userId }).populate("items.menuItemId");
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ error: "Cart is empty" });
    }

    const totalAmount = cart.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    if (totalAmount <= 0) {
        return res.status(400).json({ error: "Order total must be greater than zero." });
    }

    if (paymentMethod === "wallet") {
      let wallet = await Wallet.findOne({ user: userId });
      if (!wallet) {
          wallet = new Wallet({ user: userId, balance: 0 });
          await wallet.save();
      }

      if (wallet.balance < totalAmount) {
        return res.status(400).json({ error: "Insufficient wallet balance to complete this order." });
      }

      wallet.balance -= totalAmount;
      await wallet.save();

      const transaction = new Transaction({
        wallet: wallet._id, 
        amount: totalAmount,
        type: "payment", 
        description: `Order from ${cart.vendorId}`,
        status: "completed",
      });
      await transaction.save();
      
    } else if (paymentMethod === "card") {
      if (!paymentIntentId) {
        return res.status(400).json({ error: "Payment Intent ID is required for card payments" });
      }
      try {
        const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
        if (paymentIntent.status !== 'succeeded') {
          return res.status(400).json({ error: "Payment verification failed: Payment not succeeded" });
        }
        const amountInCents = Math.round(totalAmount * 100);
        if (paymentIntent.amount < amountInCents) {
             return res.status(400).json({ error: "Payment amount does not match order total." });
        }
        if (paymentIntent.metadata.userId && paymentIntent.metadata.userId !== userId.toString()) {
             return res.status(400).json({ error: "Payment invalid for this user." });
        }
      } catch (stripeErr) {
        console.error("Stripe Verification Error:", stripeErr);
        return res.status(400).json({ error: "Payment verification failed" });
      }
    }

    const newOrder = new Order({
      user: userId,
      vendor: cart.vendorId, 
      items: cart.items.map(item => ({
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        image: item.image
      })),
      totalAmount,
      deliveryDetails,
      paymentMethod,
      paymentStatus: paymentMethod === "wallet" ? "paid" : "pending", 
      status: "pending",
    });

    await newOrder.save();
    
    // Clear Cart
    await Cart.findOneAndDelete({ user: userId });

    res.status(201).json({ message: "Order placed successfully", order: newOrder });

  } catch (error) {
    console.error("Create Order Error:", error);
    res.status(500).json({ error: "Failed to place order" });
  }
};

// Get orders for the logged-in vendor (Modified to handle multiple stores)
export const getVendorOrders = async (req, res) => {
  try {
    const userId = req.user._id;

    // Find all the vendor's stores/applications
    const stores = await FoodDeliveryApplication.find({ vendor: userId });
    
    if (!stores || stores.length === 0) {
       return res.status(200).json([]); // No stores, return empty array
    }

    const storeIds = stores.map(store => store._id);

    const orders = await Order.find({ vendor: { $in: storeIds } })
      .populate('user', 'firstName lastName roomNumber') 
      .sort({ createdAt: -1 });

    res.status(200).json(orders);
  } catch (error) {
    console.error("Get Vendor Orders Error:", error);
    res.status(500).json({ error: "Failed to fetch orders." });
  }
};

// Update order status
export const updateOrderStatus = async (req, res) => {
  try {
    const userId = req.user._id;
    const { orderId } = req.params;
    const { status } = req.body;

    const stores = await FoodDeliveryApplication.find({ vendor: userId });
    const storeIds = stores.map(store => store._id);
    
    if (storeIds.length === 0) return res.status(404).json({ error: "Stores not found" });

    // Ensure order belongs to one of the vendor's stores
    const order = await Order.findOne({ _id: orderId, vendor: { $in: storeIds } });
    if (!order) {
      return res.status(404).json({ error: "Order not found or unauthorized" });
    }

    if (!["pending", "preparing", "ready", "completed", "cancelled"].includes(status)) {
        return res.status(400).json({ error: "Invalid status" });
    }

    order.status = status;
    await order.save();

    res.status(200).json({ message: "Order status updated", order });
  } catch (error) {
    console.error("Update Order Status Error:", error);
    res.status(500).json({ error: "Failed to update status." });
  }
};

// Get latest order for the logged-in user
export const getLatestOrder = async (req, res) => {
  try {
    const userId = req.user._id;
    const order = await Order.findOne({ user: userId })
      .sort({ createdAt: -1 })
      .populate({ 
        path: 'vendor', 
        populate: { path: 'vendor', select: 'vendorProfile firstName lastName' } 
      });

    if (!order) {
      return res.status(200).json(null);
    }

    res.status(200).json(order);
  } catch (error) {
    console.error("Get Latest Order Error:", error);
    res.status(500).json({ error: "Failed to fetch latest order." });
  }
};

// Get all orders for the logged-in user
export const getUserOrders = async (req, res) => {
  try {
    const userId = req.user._id;
    const orders = await Order.find({ user: userId })
      .sort({ createdAt: -1 })
      .populate({ 
        path: 'vendor', 
        populate: { path: 'vendor', select: 'vendorProfile firstName lastName' } 
      });

    res.status(200).json(orders);
  } catch (error) {
    console.error("Get User Orders Error:", error);
    res.status(500).json({ error: "Failed to fetch orders." });
  }
};
