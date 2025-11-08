// server/controllers/AdminController.js

import User from "../models/User.js";

// Admin: View all users with details and status
export const ViewAllUsers = async (req, res, next) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied. Admins only." });
    }
    
    // Fetch all users, selecting essential fields and excluding the password hash
    const users = await User.find({}, "firstName lastName email role status verified gucId vendorProfile isBlocked") 
      .sort({ createdAt: -1 }); // latest first
      
    // The status field is essential for this requirement. It should default to 'active' or 'pending' in your model.
    return res.status(200).json({
      message: "Users retrieved successfully.",
      total: users.length,
      users: users, // Send the array of user objects directly
    });
  } catch (err) {
    next(err);
  }
};

export const blockUser = async (req, res, next) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied. Admins only." });
    }
    const { userId } = req.params;
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }
    user.isBlocked = !user.isBlocked;
    await user.save();
    res.status(200).json({
      message: `User ${user.isBlocked ? "blocked" : "unblocked"} successfully.`,
      user,
    });
  } catch (err) {
    next(err);
  }
};
