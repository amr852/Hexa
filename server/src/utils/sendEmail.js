import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config(); // Ensure environment variables are loaded

if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
  console.error("❌ FATAL: EMAIL_USER or EMAIL_PASS is not defined in your .env file.");
  // In a real app, you might want to throw an error or exit,
  // but for development, a clear log is often sufficient.
}

const transporter = nodemailer.createTransport({
  service: "gmail", 
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

export const sendEmail = async (to, subject, html) => {
  try {
    await transporter.sendMail({
      from: `"GUC Portal" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
    console.log(`📧 Email sent to ${to}`);
  } catch (error) {
    console.error("❌ Error sending email:", error);
  }
};
