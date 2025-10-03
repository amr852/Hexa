import User from "../models/User.js"; 
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

/**
 * @desc    Register a new user (GUC member or Vendor)
 * @route   POST /api/auth/signup
 * @access  Public
 */
export const signup = async (req, res, next) => {
  try {
    const { email, password, firstName, lastName, gucId, companyName, role } = req.body;

    // --- Basic Validation ---
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    // --- Check if user already exists ---
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    // --- Hash the password ---
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    let newUser;

    // --- Vendor Signup Logic ---
    if (companyName) {
    newUser = new User({
      email: email.toLowerCase(),
      passwordHash,
      role: "vendor",
      vendorProfile: { companyName },
      verified: false // must be approved by admin later
    });
  } 
  else if (gucId && firstName && lastName) {
    if (role == "student" && email.endsWith("@student.guc.edu.eg")) {
      // Student signup
      newUser = new User({
        email: email.toLowerCase(),
        passwordHash,
        firstName,
        lastName,
        gucId,
        role: "student",
        verified: true // or false if admin approval is required
      });
    } else if (role != "student" && email.endsWith("@guc.edu.eg")) {
      // Staff signup
      newUser = new User({
        email: email.toLowerCase(),
        passwordHash,
        firstName,
        lastName,
        gucId,
        role: "pending",   // mark as pending until admin assigns staff/ta/professor
        verified: false
      });
    } else {
      return res.status(400).json({ message: "GUC mail does NOT match with the role specified" });
    }
  }else{
    return res.status(400).json({ 
        message: "Invalid signup data. Please provide either company name (for vendors) or GUC ID, first name, and last name (for GUC users)." 
      });
  }

    await newUser.save();

    // remove sensitive field
    newUser.passwordHash = undefined;

    res.status(201).json({
      message: "✅ User registered successfully.",
      user: newUser,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login user & return JWT token
 * @route   POST /api/auth/login
 * @access  Public
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // --- Check if user exists ---
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(400).json({ message: "❌ Invalid credentials." });
    }

    // --- Compare password ---
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ message: "❌ Invalid credentials." });
    }

    // --- Create JWT ---
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    // remove sensitive field
    user.passwordHash = undefined;

    res.json({
      message: "✅ Login successful.",
      token,
      user,
    });
  } catch (error) {
    next(error);
  }
};
