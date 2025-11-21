// src/middleware/auth.js
import jwt from "jsonwebtoken";
import User from "../models/User.js";

// ✅ Check if request has a valid token
export const authMiddleware = async (req, res, next) => {
  try {
    // Expecting: Authorization: Bearer <token>
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
      return res.status(401).json({ msg: "❌ No token, authorization denied" });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select("-passwordHash"); // attach user to request

    if (!req.user) {
      return res.status(401).json({ msg: "❌ User not found" });
    }
    if (req.user.isBlocked) {
      return res.status(403).json({ msg: "Your account has been blocked" });
    }

    next();
  } catch (err) {
    console.error("Auth error:", err);
    res.status(401).json({ msg: "❌ Invalid or expired token" });
  }
};

// ✅ Restrict route to Admins only
export const isAdmin = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ msg: "❌ Access denied, admins only" });
  }
  next();
};
export const isProfessor = (req, res, next) => {
  if (req.user?.role !== "professor") {
    return res.status(403).json({ msg: "❌ Access denied, professors only" });
  }
  next();
};
export const isStudent = (req, res, next) => {
  if (req.user?.role !== "student") {
    return res.status(403).json({ msg: "❌ Access denied, Students only" });
  }
  next();
};

export const isGucMember = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required" });
  }

  const allowedRoles = ['student', 'staff', 'ta', 'professor'];
  
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({ message: "Access denied. Only students, staff, TAs, and professors can register for events" });
  }
  
  next();
};
export const isVendor = (req, res, next) => {
  if (req.user?.role !== "vendor") {
    return res.status(403).json({ msg: "❌ Access denied, vendors only" });
  }
  next();
};

export const isEventsOffice = (req, res, next) => {
  if (req.user?.role !== "events_office" && req.user?.role !== "admin") {
    return res.status(403).json({ msg: "❌ Access denied events_officer only" });
  }
  next();
};

export const isRegistrant = (req, res, next)=>{
  if (!req.user) {
    return res.status(401).json({message: "Authentication required."})
  }
  const registantRoles = ['student', 'staff', 'ta', 'professor'];
  if (registantRoles.includes(req.user.role)&& req.user.verified) {
    next();
  }else{
    return res.status(403).json({ 
            message: "Access denied. Only verified GUC members and staff can register for sessions." 
        });
  }
}

// Middleware for viewing loyalty program partners (Student/Staff/TA/Professor/Events Office/Admin)
export const canViewLoyaltyPartners = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required" });
  }

  const allowedRoles = ['student', 'staff', 'ta', 'professor', 'events_office', 'admin'];
  
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({ 
      message: "Access denied. Only students, staff, TAs, professors, events office, and admins can view loyalty program partners." 
    });
  }
  
  next();
};