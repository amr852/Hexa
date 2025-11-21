import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

let transporter;

// Asynchronously set up the transporter based on the environment
const setupTransporter = async () => {
  if (process.env.NODE_ENV === 'development') {
    // In development, use a test account from Ethereal to trap emails
    const testAccount = await nodemailer.createTestAccount();
    console.log("📧 Using Ethereal for email in development mode.");
    transporter = nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user, // Generated ethereal user
        pass: testAccount.pass, // Generated ethereal password
      },
      tls: {
        rejectUnauthorized: false, // Allow self-signed certificates in development
      },
    });
  } else {
    // In production, use your configured Gmail account
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      console.error("❌ FATAL: EMAIL_USER or EMAIL_PASS is not defined for production in .env file.");
      // In production, we should not proceed without email credentials
      throw new Error("Email service is not configured for production.");
    }
    transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
      tls: {
        rejectUnauthorized: false, // Allow self-signed certificates
      },
    });
  }
};

// Call setup at the start
setupTransporter().catch(console.error);

export const sendEmail = async (to, subject, html, attachments = []) => {
  try {
    const info = await transporter.sendMail({
      from: `"Hexa Team" <${process.env.EMAIL_USER || 'noreply@gucportal.com'}>`,
      to,
      subject,
      html,
      attachments, // Add attachments to the mail options
    });

    if (process.env.NODE_ENV === 'development') {
      // Log the preview URL for the trapped email
      console.log(`📧 Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
    } else {
      console.log(`📧 Email sent to ${to}`);
    }
  } catch (error) {
    console.error("❌ Error sending email:", error);
    // Re-throw the error so the calling function can handle it
    throw new Error("Failed to send email.");
  }
};
