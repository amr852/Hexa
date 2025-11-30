// seed/seedAdmin.js
import bcrypt from "bcryptjs"; 
import User from "../src/models/User.js"; 

/**
 * Creates a default admin user if one doesn't already exist.
 * This function assumes a database connection is already established.
 */
export async function runSeedAdmin() {
  try {
    const email = "mainadmin@guc.edu.eg";
    const password = "admin";

    const existing = await User.findOne({ email });
    if (existing) {
      console.log("⚠️ Admin already exists.");
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await User.create({
      email,
      passwordHash,
      firstName: "Main",
      lastName: "Admin",
      role: "admin",
      verified: true,
    });

    console.log("✅ Main Admin created:", email);
  } catch (err) {
    console.error("❌ Error seeding admin:", err.message);
  }
}
