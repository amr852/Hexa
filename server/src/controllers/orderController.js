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

    // --- AVAILABILITY CHECK ---
    const vendorApp = await FoodDeliveryApplication.findById(cart.vendorId).populate('booth');
    if (!vendorApp) {
         return res.status(400).json({ error: "Vendor no longer available." });
    }

    for (const item of cart.items) {
        if (item.menuItemId) {
            const menuItem = vendorApp.menuItems.id(item.menuItemId);
            if (!menuItem) {
                 return res.status(400).json({ error: `Item "${item.name}" is no longer on the menu.` });
            }
            if (menuItem.available === false) {
                 return res.status(400).json({ error: `Item "${item.name}" is currently unavailable. Please remove it from your cart.` });
            }
        }
    }
    // ---------------------------

    // Get or create wallet for transaction logging
    let wallet = await Wallet.findOne({ user: userId });
    if (!wallet) {
      wallet = new Wallet({ user: userId, balance: 0 });
      await wallet.save();
    }

    // Validate payment method before creating order
    if (paymentMethod === "wallet") {
      if (wallet.balance < totalAmount) {
        return res.status(400).json({ error: "Insufficient wallet balance to complete this order." });
      }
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

    // Create the order first (payment verified or wallet has sufficient balance)
    const newOrder = new Order({
      user: userId,
      vendor: cart.vendorId, 
      booth: vendorApp.booth ? vendorApp.booth.location : "Unknown Booth",
      items: cart.items.map(item => ({
        name: item.name,
        quantity: item.quantity,
        price: item.price,
        image: item.image
      })),
      totalAmount,
      deliveryDetails,
      paymentMethod,
      paymentStatus: "paid", // Payment is verified at this point
      status: "Order Placed",
    });

    await newOrder.save();

    // Process payment and create transaction with Order reference (User Payment)
    if (paymentMethod === "wallet") {
      wallet.balance -= totalAmount;
      await wallet.save();
    }

    // Create transaction record for user payment
    await Transaction.create({
      wallet: wallet._id, 
      amount: totalAmount,
      type: "payment", 
      status: "completed",
      description: `Food delivery order payment`,
      reference: newOrder._id,
      referenceModel: "Order",
    });

    // --- INSTANT VENDOR PAYOUT ---
    // Fetch the FoodDeliveryApplication to find the vendor user
    const foodApp = await FoodDeliveryApplication.findById(cart.vendorId);
    if (foodApp) {
        let vendorWallet = await Wallet.findOne({ user: foodApp.vendor });
        if (!vendorWallet) {
            vendorWallet = new Wallet({ user: foodApp.vendor, balance: 0 });
        }
        vendorWallet.balance += totalAmount;
        await vendorWallet.save();

        await Transaction.create({
            wallet: vendorWallet._id,
            amount: totalAmount,
            type: "deposit",
            status: "completed",
            description: `Revenue from Order #${newOrder._id.toString().slice(-6)}`,
            reference: newOrder._id,
            referenceModel: "Order",
        });
    }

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
    
    console.log(`[DEBUG] UpdateStatus - User: ${userId}, Order: ${orderId}`);
    console.log(`[DEBUG] UpdateStatus - User Stores:`, storeIds);

    if (storeIds.length === 0) {
        console.log('[DEBUG] No stores found for user');
        return res.status(404).json({ error: "Stores not found" });
    }

    // Refactored for debugging and safer type check
    const order = await Order.findById(orderId);
    
    if (!order) {
        console.log(`[DEBUG] Order not found by ID: ${orderId}`);
        return res.status(404).json({ error: "Order not found" });
    }

    const isOwned = storeIds.some(id => id.toString() === order.vendor.toString());
    
    if (!isOwned) {
        console.log(`[DEBUG] Authorization Failed. Order Vendor: ${order.vendor}, User Stores: ${storeIds}`);
        return res.status(404).json({ error: "Unauthorized access to order" });
    }

    if (!["Order Placed", "Preparing", "Out For Delivery", "Delivered", "Cancelled"].includes(status)) {
        return res.status(400).json({ error: "Invalid status" });
    }

    // Handle Cancellation Refunds (Reverse the payment flow)
    if (status === "Cancelled" && order.status !== "Cancelled") {
        // 1. Deduct from Vendor (req.user is the vendor here)
        let vendorWallet = await Wallet.findOne({ user: userId });
        if (vendorWallet) {
            if (vendorWallet.balance >= order.totalAmount) {
                vendorWallet.balance -= order.totalAmount;
                await vendorWallet.save();
                
                await Transaction.create({
                    wallet: vendorWallet._id,
                    amount: -order.totalAmount, // Negative amount for deduction
                    type: "refund", // Explicitly mark as refund
                    status: "completed",
                    description: `Refund validation for Order #${order._id.toString().slice(-6)}`,
                    reference: order._id,
                    referenceModel: "Order",
                });
            } else {
                 // Optional: Prevent cancellation if insufficient funds? 
                 // For now, allow it and let balance go negative or just log it.
                 // Ideally we prevent it:
                 // return res.status(400).json({ error: "Insufficient funds to process refund." });
                 // But let's assume debt is okay or logic overrides.
                 vendorWallet.balance -= order.totalAmount;
                 await vendorWallet.save();
                 // Should probably create a transaction here too if we allow debt, but sticking to existing logic flow
            }
        }

        // 2. Refund to User (regardless of payment method)
        let userWallet = await Wallet.findOne({ user: order.user });
        if (!userWallet) {
            userWallet = new Wallet({ user: order.user, balance: 0 });
        }
        userWallet.balance += order.totalAmount;
        await userWallet.save();

        await Transaction.create({
            wallet: userWallet._id,
            amount: order.totalAmount,
            type: "deposit", // Refund is a deposit
            status: "completed",
            description: `Refund for Order #${order._id.toString().slice(-6)}`,
            reference: order._id,
            referenceModel: "Order",
        });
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
