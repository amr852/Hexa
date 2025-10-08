import User from "../models/User.js";

// Admin: View all users with details and status
export const ViewAllUsers = async (req, res, next) => {
  try {
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Access denied. Admins only." });
    }
    // Fetch all users
    const users = await User.find({}, "-password") // exclude password
      .sort({ createdAt: -1 }); // latest first
    return res.status(200).json({
      message: "Users retrieved successfully.",
      total: users.length,
      users: users.map(u => ({
        id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        status: u.status, // "active" or "blocked"
        createdAt: u.createdAt
      }))
    });
  } catch (err) {
    next(err);
  }
};
