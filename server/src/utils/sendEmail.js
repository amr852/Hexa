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

/**
 * Sends a payment receipt email to a user.
 * @param {object} user - The user object (must have email, firstName, lastName).
 * @param {object} paymentDetails - Details about the payment.
 * @param {number} paymentDetails.amount - The amount paid.
 * @param {string} paymentDetails.method - The payment method (e.g., 'Wallet', 'Card').
 * @param {Date} paymentDetails.date - The date of the payment.
 * @param {string} paymentDetails.description - A description of what was paid for.
 * @param {string} paymentDetails.transactionId - The ID of the transaction.
 */
export const sendPaymentReceipt = async (user, paymentDetails) => {
  const { amount, method, date, description, transactionId } = paymentDetails;
  const userEmail = user.email;
  const userName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Valued Customer';

  const emailHtml = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6;">
      <h2 style="color: #2563eb;">Payment Receipt</h2>
      <p>Dear ${userName},</p>
      <p>Thank you for your payment. Here are the details of your transaction:</p>
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <tr style="border-bottom: 1px solid #e5e7eb;"><td style="padding: 8px;"><strong>Transaction ID:</strong></td><td style="padding: 8px;">${transactionId}</td></tr>
        <tr style="border-bottom: 1px solid #e5e7eb;"><td style="padding: 8px;"><strong>Date:</strong></td><td style="padding: 8px;">${date.toLocaleString()}</td></tr>
        <tr style="border-bottom: 1px solid #e5e7eb;"><td style="padding: 8px;"><strong>Description:</strong></td><td style="padding: 8px;">${description}</td></tr>
        <tr style="border-bottom: 1px solid #e5e7eb;"><td style="padding: 8px;"><strong>Payment Method:</strong></td><td style="padding: 8px;">${method}</td></tr>
        <tr style="border-bottom: 1px solid #e5e7eb;"><td style="padding: 8px;"><strong>Amount Paid:</strong></td><td style="padding: 8px; font-weight: bold;">${amount.toFixed(2)} EGP</td></tr>
      </table>
      <p>If you have any questions, please don't hesitate to contact us.</p>
      <p>Best Regards,<br/>The Hexa Team</p>
    </div>
  `;

  await sendEmail(
    userEmail,
    `Your Payment Receipt - Transaction #${transactionId}`,
    emailHtml
  );
};
