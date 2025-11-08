import Registration from "../models/Registration.js";
import Event from "../models/Event.js"; // Import the Event model
import User from "../models/User.js";
import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js";
import { sendEmail } from "../utils/sendEmail.js";
import Stripe from 'stripe';
import { generateCertificatePdf } from '../utils/generateCertificate.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

/**
 * @desc    Get all event registrations for the currently logged-in user
 * @route   GET /api/users/events/my-registrations
 * @access  Private
 */
export const getMyRegistrations = async (req, res, next) => {
  try {
    // The user's ID is attached to the request object by the 'protect' auth middleware
    const userId = req.user.id;

    const registrations = await Registration.find({ user: userId })
      .populate({
        path: "event",
        select: "title type startDate endDate", // Populate with necessary event details
      })
      .sort({ registeredAt: -1 }); // Show the most recent registrations first

    res.status(200).json({
      message: "Successfully fetched user registrations.",
      registrations: registrations,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Sends certificates of attendance to all registered users for a completed workshop.
 * @route   POST /api/users/workshops/:id/send-certificates
 * @access  Private (Professor/Admin)
 */
export const sendWorkshopCertificates = async (req, res, next) => {
  try {
    const { id: workshopId } = req.params;
    const userId = req.user.id;

    // 1. Find the workshop and verify ownership/permissions
    const workshop = await Event.findById(workshopId);
    if (!workshop || workshop.type !== 'workshop') {
      return res.status(404).json({ message: "Workshop not found." });
    }

    // Security: Only the organizer or an admin can send certificates
    if (workshop.organizer.toString() !== userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: "You are not authorized to perform this action." });
    }

    // 2. Check if the workshop has ended
    if (new Date() < new Date(workshop.endDate)) {
      return res.status(400).json({ message: "Cannot send certificates until the workshop has concluded." });
    }

    // 3. Find all registrations for this workshop
    const registrations = await Registration.find({ 
      event: workshopId,
      'certificate.sent': { $ne: true } // Only fetch registrations that need a certificate
    });

    if (registrations.length === 0) {
      return res.status(200).json({ message: "All certificates have already been sent for this workshop." });
    }

    // 4. Loop through registrations, generate certificate, and send email
    let sentCount = 0;
    for (const registration of registrations) {
      // Safety check
      if (registration.certificate?.sent) {
        continue; // Skip if already sent
      }

      const attendeeName = `${registration.firstName} ${registration.lastName}`;
      const completionDate = new Date(workshop.endDate);

      // Generate PDF
      const pdfBytes = await generateCertificatePdf(attendeeName, workshop.title, completionDate);

      // Prepare email
      const emailHtml = `
        <h3>Dear ${attendeeName},</h3>
        <p>Congratulations on completing the workshop: <strong>${workshop.title}</strong>!</p>
        <p>Please find your certificate of attendance attached to this email.</p>
        <br />
        <p>Best Regards,<br>GUC Portal Team</p>
      `;
      const attachments = [{
        filename: `Certificate-${workshop.title.replace(/\s/g, '_')}.pdf`,
        content: Buffer.from(pdfBytes),
        contentType: 'application/pdf',
      }];

      // Send email
      await sendEmail(
        registration.email,
        `Your Certificate for ${workshop.title}`,
        emailHtml,
        attachments
      );

      // Mark the certificate as sent in the database
      registration.certificate.sent = true;
      registration.certificate.sentAt = new Date();
      await registration.save();
      sentCount++;
    }

    res.status(200).json({ message: `Successfully sent ${sentCount} certificates.` });

  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Register the current user for an event
 * @route   POST /api/users/events/register
 * @access  Private
 */
export const registerForEvent = async (req, res, next) => {
  try {
    const { eventId, firstName, lastName, email, gucId, paymentMethod, paymentIntentId } = req.body;
    const userId = req.user.id;

    // 1. Validate input
    if (!eventId) {
      return res.status(400).json({ message: "Event ID is required." });
    }

    // 2. Check if the event exists and is available for registration
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }

    // 3. Check if user is trying to register for their own workshop
    if (event.type === 'workshop' && event.organizer.toString() === userId) {
      return res.status(403).json({ 
        message: "You cannot register for a workshop you organized." 
      });
    }

    // 4. Check if registration is still open and event is valid
    const now = new Date();
    
    // Check if event has already started or ended
    if (event.startDate && new Date(event.startDate) < now) {
      return res.status(400).json({ 
        message: "Cannot register for an event that has already started." 
      });
    }

    // Check if event has ended
    if (event.endDate && new Date(event.endDate) < now) {
      return res.status(400).json({ 
        message: "Cannot register for an event that has already ended." 
      });
    }

    // Check if registration deadline has passed (if it exists in meta or other field)
    if (event.meta?.registrationDeadline && new Date(event.meta.registrationDeadline) < now) {
      return res.status(400).json({ 
        message: "Registration deadline has passed." 
      });
    }

    // Check if there are available spots
    if (event.capacity && event.spotsRemaining !== undefined) {
      if (event.spotsRemaining <= 0) {
        return res.status(400).json({ 
          message: "This event is fully booked. No spots remaining." 
        });
      }
    }

    // Check if event status allows registration
    const allowedStatuses = ['approved', 'published'];
    if (!allowedStatuses.includes(event.status)) {
      return res.status(400).json({ 
        message: `Cannot register for this event. Event status: ${event.status}` 
      });
    }

    // 5. Check if the user is already registered
    const existingRegistration = await Registration.findOne({ event: eventId, user: userId });
    if (existingRegistration) {
      return res.status(409).json({ 
        message: "You are already registered for this event." 
      });
    }

    // 6. Handle Payment if the event is not free
    if (event.price > 0) {
      // A. Pay with Wallet
      if (paymentMethod === 'wallet') {
        const wallet = await Wallet.findOne({ user: userId });

        if (!wallet || wallet.balance < event.price) {
          return res.status(402).json({ 
            message: "Insufficient wallet balance. Please top up your wallet to register." 
          });
        }

        // Deduct from wallet and create a transaction record
        wallet.balance -= event.price;
        await wallet.save();

        await Transaction.create({
          wallet: wallet._id,
          amount: event.price,
          type: 'payment',
          status: 'completed',
          description: `Payment for event: ${event.title}`,
          reference: event._id,
          referenceModel: 'Event'
        });

      // B. Pay with Card (Placeholder for payment gateway integration)
      } else if (paymentMethod === 'card') {
        if (!paymentIntentId) {
          return res.status(400).json({ message: "Payment Intent ID is required for card payments." });
        }

        // Verify the payment intent with Stripe
        const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

        if (paymentIntent.status !== 'succeeded') {
          return res.status(402).json({ message: "Payment has not succeeded." });
        }

        if (paymentIntent.amount !== event.price * 100) { // Stripe uses cents
          // This is a critical security check
          return res.status(400).json({ message: "Payment amount does not match event price." });
        }
        
        // Payment is verified, proceed with registration.
        // Create a transaction record for the card payment
        const wallet = await Wallet.findOne({ user: userId });
        if (wallet) {
          await Transaction.create({
            wallet: wallet._id,
            amount: event.price,
            type: 'payment',
            status: 'completed',
            description: `Card payment for event: ${event.title}`,
            reference: event._id,
            referenceModel: 'Event'
          });
        }
      } else {
        return res.status(400).json({ message: "Invalid payment method specified." });
      }
    }

    // 7. Send Payment Confirmation Email
    if (event.price > 0) {
      const emailHtml = `
        <h3>Dear ${firstName} ${lastName},</h3>
        <p>Thank you for registering for <strong>${event.title}</strong>!</p>
        <p>Your payment of <strong>EGP ${event.price.toFixed(2)}</strong> has been successfully processed.</p>
        <p>We look forward to seeing you at the event.</p>
        <br />
        <p>Best Regards,<br>GUC Portal Team</p>
      `;

      try {
        await sendEmail(
          email,
          `Payment Confirmation for ${event.title}`,
          emailHtml
        );
        console.log(`Payment confirmation email sent to ${email}`);
      } catch (emailError) {
        console.error("Error sending payment confirmation email:", emailError);
        // Consider logging this error or taking other appropriate action
      }
    }

    // 8. Create and save the new registration
    // The unique index on the Registration model will prevent duplicate entries
    const newRegistration = new Registration({
      event: eventId,
      user: userId,
      firstName,
      lastName,
      email,
      gucId,
      payment: {
        paid: event.price > 0,
        amount: event.price,
        method: event.price > 0 ? paymentMethod : 'free'
      }
    });

    await newRegistration.save();

    // 9. Update spotsRemaining if capacity is set
    if (event.capacity && event.spotsRemaining !== undefined) {
      event.spotsRemaining -= 1;
      await event.save();
    }

    res.status(201).json({
      message: "Successfully registered for the event!",
      registration: newRegistration,
    });
  } catch (error) {
    // Handle unique constraint violation (user already registered)
    if (error.code === 11000) {
      return res.status(409).json({ message: "You are already registered for this event." });
    }
    next(error);
  }
};

/**
 * @desc    Unregister the current user from an event and provide a refund if applicable
 * @route   DELETE /api/users/events/unregister/:registrationId
 * @access  Private
 */
export const unregisterFromEvent = async (req, res, next) => {
  try {
    const { registrationId } = req.params;
    const userId = req.user.id;

    // 1. Find the registration
    const registration = await Registration.findById(registrationId).populate('event');

    if (!registration) {
      return res.status(404).json({ message: "Registration not found." });
    }

    // 2. Verify the user owns the registration
    if (registration.user.toString() !== userId) {
      return res.status(403).json({ message: "You are not authorized to unregister from this event." });
    }

    // 3. Check if the event allows refunds (2 weeks before start date)
    const refundCutoff = new Date(registration.event.startDate);
    refundCutoff.setDate(refundCutoff.getDate() - 14); // 14 days before
    if (new Date() > refundCutoff) {
      return res.status(400).json({ message: "It's too late to unregister and receive a refund. The refund cutoff has passed." });
    }

    // 4. Process the refund
    if (registration.payment.paid) {
      const wallet = await Wallet.findOne({ user: userId });
      if (wallet) {
        wallet.balance += registration.payment.amount;
        await wallet.save();

        await Transaction.create({
          wallet: wallet._id,
          amount: registration.payment.amount,
          type: 'refund',
          status: 'completed',
          description: `Refund for event: ${registration.event.title}`,
          reference: registration.event._id,
          referenceModel: 'Event'
        });
      }
    }

    // 5. Remove the registration
    await Registration.deleteOne({ _id: registrationId });

    res.status(200).json({ message: "Successfully unregistered from the event. A refund has been issued." });

  } catch (error) {
    next(error);
  }
};

export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('email phone vendorProfile firstName lastName');
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Error fetching user", error: error.message });
  }
};

/**
 * @desc    Create a Stripe Payment Intent for event registration
 * @route   POST /api/users/events/create-payment-intent
 * @access  Private
 */
export const createPaymentIntent = async (req, res, next) => {
  try {
    const { eventId } = req.body;
    const event = await Event.findById(eventId);

    if (!event || event.price <= 0) {
      return res.status(400).json({ message: "This event cannot be paid for." });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: event.price * 100, // Stripe expects the amount in cents
      currency: 'egp',
      automatic_payment_methods: { enabled: true },
    });

    res.send({ clientSecret: paymentIntent.client_secret });
  } catch (error) {
    next(error);
  }
};
