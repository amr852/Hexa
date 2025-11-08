import User from "../models/User.js"; 
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { sendEmail } from "../utils/sendEmail.js";
import crypto from "crypto";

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
      verified: true // Vendors can log in directly without approval or email verification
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
        verified: false // Students must also verify their email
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
      return res.status(400).json({ message: "Invalid Email Format" });
    }
  }else{
    return res.status(400).json({ 
        message: "Invalid signup data. Please provide either company name (for vendors) or GUC ID, first name, and last name (for GUC users)." 
      });
  }

    // --- Generate and send verification email if user is not pre-verified ---
    // Do NOT send an email if the user is pending admin approval.
    // The admin approval process will send the correct email later for both pending staff and vendors.
    if (newUser.role === 'pending') {
      await newUser.save();
      newUser.passwordHash = undefined;
      return res.status(201).json({
        message: "Registration successful! Your account is now pending admin review and approval.",
        user: newUser,
      });
    } else if (!newUser.verified) {
      const verificationToken = crypto.randomBytes(32).toString("hex");
      newUser.emailVerificationToken = verificationToken;
      newUser.emailVerificationTokenExpires = Date.now() + 3600000; // 1 hour
      
      await newUser.save();

      // The frontend URL should be in an environment variable
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      const verificationUrl = `${frontendUrl}/verify-email/${verificationToken}`;
      const emailHtml = `<h3>Hello ${newUser.firstName},</h3>
       <p>Thank you for registering for the GUC Portal.</p>
       <p>Your role is: <b>${newUser.role}</b></p>
       <p>Please click the link below to verify your email address and activate your account:</p>
       <p><a href="${verificationUrl}">${verificationUrl}</a></p>
       <br />
       <p>Best Regards,<br>GUC Portal Team</p>`;

      await sendEmail(
        newUser.email,
        "Verify Your Email for GUC Portal",
        emailHtml
      );

      // remove sensitive field
      newUser.passwordHash = undefined;
      return res.status(201).json({
        message: "Registration successful! Please check your email to verify your account.",
        user: newUser,
      });
    }

    await newUser.save();

    // remove sensitive field
    newUser.passwordHash = undefined;

    res.status(201).json({
      message: "✅ User registered successfully. You can now log in.",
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

    if (user.isBlocked) {
      return res.status(403).json({ message: "Your account has been blocked" });
    }

    // --- Compare password ---
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ message: "❌ Invalid credentials." });
    }

    // --- Check if user is verified ---
    if (!user.verified) {
      // For pending staff, they can't verify until approved by an admin.
      if (user.role === 'pending') {
        return res.status(403).json({ 
          message: "Your account is pending admin approval. You will receive an email once it's approved." 
        });
      }
      // For other unverified users, send a specific error code.
      return res.status(403).json({ code: 'ACCOUNT_NOT_VERIFIED', message: "Your account is not verified." });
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

/**
 * @desc    Resend verification email
 * @route   POST /api/auth/resend-verification
 * @access  Public
 */

export const resendVerificationEmail = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Email is required." });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      // Send a generic message to prevent user enumeration
      return res.status(200).json({ message: "If an account with that email exists, a new verification link has been sent." });
    }

    if (user.verified) {
      return res.status(400).json({ message: "This account is already verified." });
    }

    // Generate and save a new token
    const verificationToken = crypto.randomBytes(32).toString("hex");
    user.emailVerificationToken = verificationToken;
    user.emailVerificationTokenExpires = Date.now() + 3600000; // 1 hour
    await user.save();

    // Send the new verification email
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const verificationUrl = `${frontendUrl}/verify-email/${verificationToken}`;
    const emailHtml = `<h3>Hello ${user.firstName},</h3>
       <p>We received a request to send a new verification link for your account.</p>
       <p>Your assigned role: <b>${user.role}</b></p>
       <p>Please click the link below to verify your email address and activate your account:</p>
       <p><a href="${verificationUrl}">${verificationUrl}</a></p>
       <br />
       <p>Best Regards,<br>GUC Portal Team</p>`;

    await sendEmail(user.email, "Action Required: Verify Your GUC Portal Email", emailHtml);

    res.status(200).json({ message: "A new verification link has been sent to your email." });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Verify user's email
 * @route   GET /api/auth/verify-email/:token
 * @access  Public
 */
export const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.params;

    // Find user by verification token and check if it's expired
    const user = await User.findOne({
      emailVerificationToken: token,
      emailVerificationTokenExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired verification token." });
    }

    // Mark user as verified and save it
    user.verified = true;
    await user.save();

    // Immediately send a success response to the client
    res.status(200).json({ message: "Email verified successfully. You can now log in." });

    // Invalidate the token after a 5-second delay in the background
    setTimeout(async () => {
      try {
        // We find the user again to ensure we have the latest version before updating
        const userToUpdate = await User.findById(user._id);
        userToUpdate.emailVerificationToken = undefined;
        userToUpdate.emailVerificationTokenExpires = undefined;
        await userToUpdate.save();
      } catch (e) {
        console.error("Error clearing verification token after delay:", e);
      }
    }, 5000);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Send password reset email
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    // Check user exists
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: "❌ No account found with that email." });
    }

    // Generate token
    const resetToken = crypto.randomBytes(32).toString("hex");
    const frontendBase = process.env.FRONTEND_URL || "http://localhost:5173";
    const resetUrl = `${frontendBase}/reset-password/${resetToken}`;

    // Hash token before saving
    const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

    user.passwordResetToken = hashedToken;
    user.passwordResetExpires = Date.now() + 15 * 60 * 1000; // 15 minutes
    await user.save();

    // Send email
    const message = `
      <h2>Password Reset Request</h2>
      <p>You requested to reset your password. Click below to set a new password:</p>
      <p>
        <a href="${resetUrl}" 
          style="background:#0066cc;color:#fff;padding:10px 20px;text-decoration:none;border-radius:6px;"
          target="_blank">Reset Password</a>
      </p>
      <p>If the button doesn’t work, copy and paste this URL in your browser:</p>
      <p>${resetUrl}</p>
    `;

    await sendEmail(
      user.email,
      "Password Reset Request",
      message,
    );

    res.json({ message: "Password reset email sent successfully." });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reset password using token
 * @route   POST /api/auth/reset-password/:token
 * @access  Public
 */
export const resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    // Hash received token
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    // Find matching user with valid token
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired reset token." });
    }

    // Hash new password
    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(password, salt);

    // Clear reset fields
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    await user.save();

    res.json({ message: "Password has been reset successfully." });
  } catch (error) {
    next(error);
  }
};
