import express from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { authMiddleware, isAdmin } from "../middleware/auth.js";
import crypto from "crypto";
import { sendEmail } from "../utils/sendEmail.js";
import { ViewAllUsers, blockUser } from "../controllers/AdminController.js";
import { getLoyaltyProgramApplications, reviewLoyaltyProgramApplication } from "../controllers/LoyaltyProgramAdminController.js";


const router = express.Router();
router.get("/users", authMiddleware, isAdmin, ViewAllUsers);
router.put("/block/:userId", authMiddleware, isAdmin, blockUser);
// Only Admin can create Admin or Events Office accounts
router.post("/create", authMiddleware, isAdmin, async (req, res) => {
  try {
    const { email, password, firstName, lastName, role } = req.body;

    if (!["admin", "events_office"].includes(role)) {
      return res.status(400).json({ msg: "❌ Only admin/events_office can be created here" });
    }

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ msg: "❌ User already exists" });

    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = new User({
      email,
      passwordHash,
      firstName,
      lastName,
      role,
      verified: true
    });

    await newUser.save();
    res.json({ msg: "✅ Account created successfully", user: newUser });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "❌ Server error" });
  }
});

// Get all admin/events_office users
router.get("/list", authMiddleware, isAdmin, async (req, res) => {
  try {
    const users = await User.find({ role: { $in: ["admin", "events_office"] } }).select("-passwordHash");
    res.json(users);
  } catch (err) {
    res.status(500).json({ msg: "❌ Server error" });
  }
});

// Delete user
router.delete("/delete/:id", authMiddleware, isAdmin, async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ msg: "✅ Account deleted" });
  } catch (err) {
    res.status(500).json({ msg: "❌ Server error" });
  }
});


// Get all pending staff requests
router.get("/pending-staff", authMiddleware, isAdmin, async (req, res) => {
  try {
    const users = await User.find({ role: "pending" }).select("-passwordHash");
    res.json(users);
  } catch (err) {
    res.status(500).json({ msg: "❌ Server error" });
  }
});

// Approve staff request
router.put("/approve/:id", authMiddleware, isAdmin, async (req, res) => {
  try {
    const { role } = req.body;

    if (!["staff", "ta", "professor"].includes(role)) {
      return res.status(400).json({ msg: "❌ Invalid role" });
    }

    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ msg: "❌ User not found" });

    user.role = role;
    // Don't auto-verify. Instead, generate a token for them to verify their email.
    const verificationToken = crypto.randomBytes(32).toString("hex");
    user.emailVerificationToken = verificationToken;
    user.emailVerificationTokenExpires = Date.now() + 3600000; // Token expires in 1 hour

    await user.save();

    // Construct the verification URL. Use an environment variable for the base URL.
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const verificationUrl = `${frontendUrl}/verify-email/${verificationToken}`;

    // Send approval and verification email
    await sendEmail(
      user.email,
      "Your GUC Account has been Approved",
      `<h3>Hello ${user.firstName},</h3>
       <p>Your account has been approved by the Admin team.</p>
       <p>Your assigned role: <b>${role}</b></p>
       <p>Please click the link below to verify your email address and activate your account:</p>
       <p><a href="${verificationUrl}">${verificationUrl}</a></p>
       <br />
       <p>Best Regards,<br>GUC Portal Team</p>`
    );

    res.json({ msg: "✅ User approved and verification email sent", user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "❌ Server error" });
  }
});

// Loyalty Program Application Routes
router.get("/loyalty-program/applications", authMiddleware, isAdmin, getLoyaltyProgramApplications);
router.put("/loyalty-program/applications/:applicationId/review", authMiddleware, isAdmin, reviewLoyaltyProgramApplication);


export default router;
