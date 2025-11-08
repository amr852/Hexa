import User from "../models/User.js";
import Document from "../models/Document.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { sendEmail } from "../utils/sendEmail.js";
import crypto from "crypto";
import cloudinary from "../config/cloudinary.js";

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
  if (!req.files?.taxCard?.[0] || !req.files?.logo?.[0]) {  
    return res.status(400).json({ message: "Both Tax Card and Logo are required for vendor signup." });  
  }  

  // Upload files to Cloudinary  
  const taxCardFile = req.files?.taxCard?.[0];  
  const logoFile = req.files?.logo?.[0];  

  const taxCardBase64 = `data:${taxCardFile.mimetype};base64,${taxCardFile.buffer.toString('base64')}`;  
  const logoBase64 = `data:${logoFile.mimetype};base64,${logoFile.buffer.toString('base64')}`;  

  const taxCardUpload = await cloudinary.uploader.upload(taxCardBase64, { folder: "vendors/taxCards" });  
  const logoUpload = await cloudinary.uploader.upload(logoBase64, { folder: "vendors/logos" });  

  newUser = new User({  
    email: email.toLowerCase(),  
    passwordHash,  
    role: "vendor",  
    vendorProfile: {  
      companyName,  
      taxCard: taxCardUpload.secure_url,  
      logo: logoUpload.secure_url,  
    },  
    verified: true,  
  });  

  await newUser.save();  

  // --- Save documents in Document collection ---  
  const taxCardDoc = new Document({  
    ownerModel: "User",  
    owner: newUser._id,  
    filename: taxCardFile.originalname,  
    url: taxCardUpload.secure_url,  
    mimeType: taxCardFile.mimetype,  
    meta: { cloudinaryId: taxCardUpload.public_id },  
  });  

  const logoDoc = new Document({  
    ownerModel: "User",  
    owner: newUser._id,  
    filename: logoFile.originalname,  
    url: logoUpload.secure_url,  
    mimeType: logoFile.mimetype,  
    meta: { cloudinaryId: logoUpload.public_id },  
  });  

  await taxCardDoc.save();  
  await logoDoc.save();  

} else if (gucId && firstName && lastName) {  
  // --- GUC Member Signup Logic ---  
  if (role === "student" && email.endsWith("@student.guc.edu.eg")) {  
    newUser = new User({  
      email: email.toLowerCase(),  
      passwordHash,  
      firstName,  
      lastName,  
      gucId,  
      role: "student",  
      verified: false,  
    });  
  } else if (role !== "student" && email.endsWith("@guc.edu.eg")) {  
    newUser = new User({  
      email: email.toLowerCase(),  
      passwordHash,  
      firstName,  
      lastName,  
      gucId,  
      role: "pending",  
      verified: false,  
    });  
  } else {  
    return res.status(400).json({ message: "Invalid Email Format" });  
  }  
} else {  
  return res.status(400).json({  
    message: "Invalid signup data. Provide either company name (for vendors) or GUC ID, first name, and last name (for GUC users)."  
  });  
}  

// --- Handle pending GUC users ---  
if (newUser.role === 'pending') {  
  await newUser.save();  
  newUser.passwordHash = undefined;  
  return res.status(201).json({  
    message: "Registration successful! Your account is now pending admin review and approval.",  
    user: newUser,  
  });  
}  

// --- Handle unverified GUC users ---  
if (!newUser.verified) {  
  const verificationToken = crypto.randomBytes(32).toString("hex");  
  newUser.emailVerificationToken = verificationToken;  
  newUser.emailVerificationTokenExpires = Date.now() + 3600000;  

  await newUser.save();  

  const frontendUrl = process.env.FRONTEND_URL || '[http://localhost:5173](http://localhost:5173)';  
  const verificationUrl = `${frontendUrl}/verify-email/${verificationToken}`;  
  const emailHtml = `<h3>Hello ${newUser.firstName},</h3>  
    <p>Thank you for registering for the GUC Portal.</p>  
    <p>Your role is: <b>${newUser.role}</b></p>  
    <p>Please click the link below to verify your email address and activate your account:</p>  
    <p><a href="${verificationUrl}">${verificationUrl}</a></p>  
    <br />  
    <p>Best Regards,<br>Hexa Team</p>`;  

  await sendEmail(newUser.email, "Verify Your Email for GUC Portal", emailHtml);  

  newUser.passwordHash = undefined;  
  return res.status(201).json({  
    message: "Registration successful! Please check your email to verify your account.",  
    user: newUser,  
  });  
}  

// --- Save verified vendor (if not saved yet) ---  
if (!newUser._id) await newUser.save();  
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

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(400).json({ message: "❌ Invalid credentials." });

    if (user.isBlocked) {
      return res.status(403).json({ message: "Your account has been blocked" });
    }

    // --- Compare password ---
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) return res.status(400).json({ message: "❌ Invalid credentials." });

    if (!user.verified) {
      if (user.role === 'pending') {
        return res.status(403).json({ message: "Your account is pending admin approval." });
      }
      return res.status(403).json({ code: 'ACCOUNT_NOT_VERIFIED', message: "Your account is not verified." });
    }

    const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "1d" });

    user.passwordHash = undefined;
    res.json({ message: "✅ Login successful.", token, user });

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
    if (!email) return res.status(400).json({ message: "Email is required." });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(200).json({ message: "If an account exists, a new verification link has been sent." });
    if (user.verified) return res.status(400).json({ message: "This account is already verified." });

    const verificationToken = crypto.randomBytes(32).toString("hex");
    user.emailVerificationToken = verificationToken;
    user.emailVerificationTokenExpires = Date.now() + 3600000;
    await user.save();

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const verificationUrl = `${frontendUrl}/verify-email/${verificationToken}`;
    const emailHtml = `<h3>Hello ${user.firstName},</h3>
      <p>We received a request to send a new verification link for your account.</p>
      <p>Your role: <b>${user.role}</b></p>
      <p>Please click the link below to verify your email:</p>
      <p><a href="${verificationUrl}">${verificationUrl}</a></p>
      <br /><p>Best Regards,<br>Hexa Team</p>`;

    await sendEmail(user.email, "Verify Your GUC Portal Email", emailHtml);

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

    const user = await User.findOne({
      emailVerificationToken: token,
      emailVerificationTokenExpires: { $gt: Date.now() },
    });

    if (!user) return res.status(400).json({ message: "Invalid or expired verification token." });

    user.verified = true;
    await user.save();

    res.status(200).json({ message: "Email verified successfully. You can now log in." });

    setTimeout(async () => {
      try {
        const userToUpdate = await User.findById(user._id);
        userToUpdate.emailVerificationToken = undefined;
        userToUpdate.emailVerificationTokenExpires = undefined;
        await userToUpdate.save();
      } catch (e) {
        console.error("Error clearing verification token:", e);
      }
    }, 5000);

  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Forgot password
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ message: "❌ No account found with that email." });

    const resetToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

    user.passwordResetToken = hashedToken;
    user.passwordResetExpires = Date.now() + 15 * 60 * 1000;
    await user.save();

    const frontendBase = process.env.FRONTEND_URL || "http://localhost:5173";
    const resetUrl = `${frontendBase}/reset-password/${resetToken}`;
    const message = `<h2>Password Reset Request</h2>
      <p>Click below to set a new password:</p>
      <p><a href="${resetUrl}" style="background:#0066cc;color:#fff;padding:10px 20px;text-decoration:none;border-radius:6px;" target="_blank">Reset Password</a></p>
      <p>If the button doesn’t work, copy this URL in your browser:</p><p>${resetUrl}</p>`;

    await sendEmail(user.email, "Password Reset Request", message);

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

    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user) return res.status(400).json({ message: "Invalid or expired reset token." });

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(password, salt);
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    await user.save();

    res.json({ message: "Password has been reset successfully." });

  } catch (error) {
    next(error);
  }
};
