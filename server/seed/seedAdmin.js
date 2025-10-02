// seed/seedAdmin.js
import mongoose from "mongoose";
import bcrypt from "bcryptjs"; 
import dotenv from "dotenv";
import User from "../src/models/User.js"; 

dotenv.config();

async function seedAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const email = "mainadmin@guc.edu";
    const password = "admin";

    const existing = await User.findOne({ email });
    if (existing) {
      console.log("⚠️ Admin already exists.");
      process.exit(0);
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const admin = new User({
      email,
      passwordHash,
      firstName: "Main",
      lastName: "Admin",
      role: "admin",
      verified: true
    });

    await admin.save();
    console.log("✅ Main Admin created:", email);
    process.exit(0);
  } catch (err) {
    console.error("❌ Error seeding admin:", err);
    process.exit(1);
  }
}

seedAdmin();
