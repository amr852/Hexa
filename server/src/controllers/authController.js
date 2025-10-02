import User from '../models/User.js';
import bcrypt from 'bcryptjs';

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
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    // --- Check if user already exists ---
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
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
        role: 'vendor',
        vendorProfile: {
          companyName,
        },
        // Vendors start as unverified until approved by an admin
        verified: false,
      });
    }
    // --- GUC Member Signup Logic ---
    else if (gucId && firstName && lastName && role) {
      // Validate GUC email format based on role
      const isStudent = role === 'student';
      const isStaff = ['staff', 'ta', 'professor'].includes(role);

      if (isStudent && !email.endsWith('@student.guc.edu.eg')) {
        return res.status(400).json({ message: 'Student email must end with @student.guc.edu.eg.' });
      }

      if (isStaff && !email.endsWith('@guc.edu.eg')) {
        return res.status(400).json({ message: 'Please use your GUC email to register.' });
      }

      // Validate allowed roles for self-signup
      const allowedRoles = ['student', 'staff', 'ta', 'professor'];
      if (!allowedRoles.includes(role)) {
        return res.status(400).json({ message: `Role must be one of: ${allowedRoles.join(', ')}.` });
      }

      newUser = new User({
        email: email.toLowerCase(),
        passwordHash,
        firstName,
        lastName,
        gucId,
        role,
        // GUC members can be considered verified by default, or you can set to false for admin approval
        verified: true,
      });
    }
    // --- Invalid Signup Attempt ---
    else {
      return res.status(400).json({ message: 'Invalid signup data. Please provide required fields.' });
    }

    await newUser.save();

    // Avoid sending password hash in the response
    newUser.passwordHash = undefined;

    res.status(201).json({
      message: 'User registered successfully.',
      user: newUser,
    });
  } catch (error) {
    next(error);
  }
};