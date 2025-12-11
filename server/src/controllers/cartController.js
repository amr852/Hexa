import Cart from "../models/Cart.js";
import FoodDeliveryApplication from "../models/FoodDeliveryApplication.js";

// Get current user's cart
export const getCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const cart = await Cart.findOne({ user: userId }).populate({
      path: 'vendorId',
      select: 'vendor booth serviceName serviceImage',
      populate: [
        { path: 'vendor', select: 'vendorProfile firstName lastName' },
        { path: 'booth', select: 'location' }
      ]
    });
    
    if (!cart) {
      return res.status(200).json(null); // No cart is valid state
    }
    
    res.status(200).json(cart);
  } catch (error) {
    res.status(500).json({ message: "Error fetching cart", error: error.message });
  }
};

// Add item to cart
export const addToCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const { vendorId, item } = req.body;

    // Validate request
    if (!vendorId || !item) {
      return res.status(400).json({ message: "Vendor ID and item details are required" });
    }

    let cart = await Cart.findOne({ user: userId });

    if (cart) {
      // Check if vendor matches
      if (cart.vendorId && cart.vendorId.toString() !== vendorId) {
        return res.status(409).json({
          message: "Cart contains items from a different vendor",
          currentVendorId: cart.vendorId,
          conflict: true
        });
      }

      // If cart exists but has no vendor (cleared state), set it
      if (!cart.vendorId) {
        cart.vendorId = vendorId;
      }

      // Check if item exists
      const existingItemIndex = cart.items.findIndex(
        (i) => i.name === item.name // Using name as identifier since we don't strictly enforce IDs on menu items yet, but ideally use IDs
      );

      if (existingItemIndex > -1) {
        cart.items[existingItemIndex].quantity += 1;
      } else {
        cart.items.push({ ...item, quantity: 1 });
      }
    } else {
      // Create new cart
      cart = new Cart({
        user: userId,
        vendorId,
        items: [{ ...item, quantity: 1 }],
      });
    }

    // Recalculate total
    cart.totalPrice = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    
    await cart.save();

    // Populate for response
    await cart.populate({
      path: 'vendorId',
      select: 'vendor booth',
      populate: [
        { path: 'vendor', select: 'vendorProfile firstName lastName' },
        { path: 'booth', select: 'location' }
      ]
    });

    res.status(200).json(cart);

  } catch (error) {
    res.status(500).json({ message: "Error adding to cart", error: error.message });
  }
};

// Update item quantity
export const updateCartItem = async (req, res) => {
  try {
    const userId = req.user.id;
    const { itemName, quantity } = req.body;

    const cart = await Cart.findOne({ user: userId });
    if (!cart) {
      return res.status(404).json({ message: "Cart not found" });
    }

    const itemIndex = cart.items.findIndex(i => i.name === itemName);
    if (itemIndex > -1) {
      if (quantity > 0) {
        cart.items[itemIndex].quantity = quantity;
      } else {
        // Remove item if quantity is 0
        cart.items.splice(itemIndex, 1);
      }
    } else {
      return res.status(404).json({ message: "Item not found in cart" });
    }

    // Recalculate total
    cart.totalPrice = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    
    // If empty, delete cart? Or keep empty? Let's keep empty for now unless explicitly cleared
    if (cart.items.length === 0) {
      await Cart.findOneAndDelete({ user: userId });
      return res.status(200).json({ items: [], totalPrice: 0 }); // Return empty state
    }

    await cart.save();

    await cart.populate({
      path: 'vendorId',
      select: 'vendor booth',
      populate: [
        { path: 'vendor', select: 'vendorProfile firstName lastName' },
        { path: 'booth', select: 'location' }
      ]
    });

    res.status(200).json(cart);

  } catch (error) {
    res.status(500).json({ message: "Error updating cart", error: error.message });
  }
};

// Remove item
export const removeCartItem = async (req, res) => {
  try {
    const userId = req.user.id;
    const { itemName } = req.params;

    const cart = await Cart.findOne({ user: userId });
    if (!cart) {
      return res.status(404).json({ message: "Cart not found" });
    }

    cart.items = cart.items.filter(i => i.name !== itemName);
    
    // Recalculate total
    cart.totalPrice = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);

    if (cart.items.length === 0) {
      await Cart.findOneAndDelete({ user: userId });
      return res.status(200).json(null);
    }

    await cart.save();

    await cart.populate({
      path: 'vendorId',
      select: 'vendor booth',
      populate: [
        { path: 'vendor', select: 'vendorProfile firstName lastName' },
        { path: 'booth', select: 'location' }
      ]
    });

    res.status(200).json(cart);

  } catch (error) {
    res.status(500).json({ message: "Error removing item", error: error.message });
  }
};

// Clear cart
export const clearCart = async (req, res) => {
  try {
    const userId = req.user.id;
    await Cart.findOneAndDelete({ user: userId });
    res.status(200).json({ message: "Cart cleared" });
  } catch (error) {
    res.status(500).json({ message: "Error clearing cart", error: error.message });
  }
};
