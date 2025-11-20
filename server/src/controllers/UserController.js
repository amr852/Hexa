import Registration from "../models/Registration.js";
import Event from "../models/Event.js";
import User from "../models/User.js";
import Wallet from "../models/Wallet.js";
import Transaction from "../models/Transaction.js";
import { sendEmail } from "../utils/sendEmail.js";
import Stripe from 'stripe';
import { generateCertificatePdf } from '../utils/generateCertificate.js';
import { generateQRCode } from '../utils/generateQRCode.js';
import Rating from "../models/Rating.js"; // Import the Rating model
import Comment from "../models/Comment.js";


const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// ... (existing code)

/**
 * @desc    Rate an event
 * @route   POST /api/users/events/:eventId/rate
 * @access  Private
 */
export const rateEvent = async (req, res, next) => {
  try {
    const { eventId } = req.params;
    const userId = req.user.id;
    const { score, text } = req.body;

    // 1. Validate input
    if (!score || score < 1 || score > 5) {
      return res.status(400).json({ message: "Score must be a number between 1 and 5." });
    }

    // 2. Check if the event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }

    // 3. Check if the event has passed
    const now = new Date();
    if (new Date(event.endDate) > now) {
      return res.status(400).json({ message: "You can only rate events that have passed." });
    }

    // 4. Check if the user is registered for the event
    const registration = await Registration.findOne({ event: eventId, user: userId });
    if (!registration) {
      return res.status(403).json({ message: "You are not registered for this event." });
    }

    // 5. Create or update the rating
    // The unique index on {event, user} in RatingSchema will prevent duplicates
    const newRating = new Rating({
      event: eventId,
      user: userId,
      score,
      text,
    });

    await newRating.save();

    res.status(201).json({
      message: "Thank you for your feedback!",
      rating: newRating,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "You have already rated this event." });
    }
    next(error);
  }
};

// Get all ratings for a specific event
export const getRatingsForEvent = async (req, res, next) => {
  try {
    const { eventId } = req.params;

    const ratings = await Rating.find({ event: eventId })
      .populate('user', 'firstName lastName profilePicture') // Populate user details
      .sort({ createdAt: -1 }); // Sort by newest first

    res.status(200).json(ratings);
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get all event registrations for the currently logged-in user
 * @route   GET /api/users/events/my-registrations
 * @access  Private
 */
export const getMyRegistrations = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Find all ratings by the user and map them by event ID
    const userRatings = await Rating.find({ user: userId }).select('event score text');
    const ratingsMap = new Map();
    userRatings.forEach(r => ratingsMap.set(r.event.toString(), { score: r.score, text: r.text }));

    const userComments = await Comment.find({ user: userId }).select('event text');
    const commentsMap = new Map();
    userComments.forEach(c => commentsMap.set(c.event.toString(), { _id: c._id, text: c.text }));

    const registrations = await Registration.find({ user: userId })
      .populate({
        path: "event",
        select: "title type startDate endDate",
      })
      .lean()
      .sort({ registeredAt: -1 });

    // Add the `rating` and `comment` object to each registration if it exists
    const registrationsWithDetails = registrations.map(reg => ({
      ...reg,
      rating: reg.event ? ratingsMap.get(reg.event._id.toString()) : null,
      comment: reg.event ? commentsMap.get(reg.event._id.toString()) : null,
    }));

    res.status(200).json({
      message: "Successfully fetched user registrations.",
      registrations: registrationsWithDetails,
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

    // 4. ✅ Check if user's role is allowed
    if (event.allowedRoles && event.allowedRoles.length > 0) {
      if (!event.allowedRoles.includes(req.user.role)) {
        return res.status(403).json({
          message: `This event is only available for the following roles: ${event.allowedRoles.join(', ')}.`
        });
      }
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

    // 10. Send QR code to vendors if this is a bazaar/booth with vendors
    if ((event.type === 'bazaar' || event.type === 'booth') && event.vendors && event.vendors.length > 0) {
      try {
        console.log(`📧 Generating QR code for visitor registration: ${firstName} ${lastName} for event: ${event.title}`);
        
        // Generate QR code data (registration ID and visitor info)
        const qrData = JSON.stringify({
          registrationId: newRegistration._id.toString(),
          eventId: event._id.toString(),
          visitorName: `${firstName} ${lastName}`,
          visitorEmail: email,
          visitorGucId: gucId,
          eventTitle: event.title,
          registeredAt: newRegistration.registeredAt
        });

        // Generate QR code image
        const qrCodeBuffer = await generateQRCode(qrData);
        console.log(`✅ QR code generated successfully (${qrCodeBuffer.length} bytes)`);

        // Populate vendors to get their emails
        const vendors = await User.find({ _id: { $in: event.vendors } })
          .select("email vendorProfile.companyName firstName lastName");
        
        console.log(`📧 Found ${vendors.length} vendor(s) to notify for event: ${event.title}`);

        // Send QR code to each vendor
        let emailsSent = 0;
        for (const vendor of vendors) {
          if (vendor.email) {
            try {
              const vendorName = vendor.vendorProfile?.companyName || vendor.firstName || "Vendor";
              const qrCid = `qr-${newRegistration._id}`;
              
              const emailHtml = `
                <h3>Dear ${vendorName},</h3>
                <p>A new visitor has registered for <strong>${event.title}</strong>.</p>
                
                <div style="background-color: #f0f9ff; padding: 15px; border-radius: 8px; margin: 20px 0;">
                  <h4 style="margin-top: 0;">Visitor Information:</h4>
                  <p><strong>Name:</strong> ${firstName} ${lastName}</p>
                  <p><strong>Email:</strong> ${email}</p>
                  <p><strong>GUC ID:</strong> ${gucId || "N/A"}</p>
                  <p><strong>Registered At:</strong> ${new Date(newRegistration.registeredAt).toLocaleString()}</p>
                </div>

                <div style="text-align: center; margin: 20px 0; padding: 20px; background-color: #ffffff; border: 2px solid #e5e7eb; border-radius: 8px;">
                  <h4 style="margin-top: 0;">Visitor QR Code</h4>
                  <p style="color: #6b7280; font-size: 0.9rem; margin-bottom: 15px;">Please scan this QR code to verify the visitor's registration:</p>
                  <img src="cid:${qrCid}" alt="Visitor QR Code" style="max-width: 300px; height: auto; border: 1px solid #d1d5db; border-radius: 4px;" />
                </div>

                <p style="color: #6b7280; font-size: 0.9rem;">This QR code contains the visitor's registration details and can be used for check-in at your booth/bazaar. The QR code is also attached to this email for your convenience.</p>
                
                <p>Best Regards,<br>GUC Events Office</p>
              `;

              await sendEmail(
                vendor.email,
                `New Visitor Registration - ${event.title}`,
                emailHtml,
                [{
                  filename: `QR_${firstName}_${lastName}_${newRegistration._id}.png`,
                  content: qrCodeBuffer,
                  contentType: 'image/png',
                  cid: qrCid // Content-ID for embedding in email
                }]
              );
              
              emailsSent++;
              console.log(`✅ QR code email sent to vendor: ${vendor.email}`);
            } catch (emailError) {
              console.error(`❌ Error sending QR code email to vendor ${vendor.email}:`, emailError);
              // Continue with other vendors even if one fails
            }
          } else {
            console.warn(`⚠️ Vendor ${vendor._id} has no email address, skipping`);
          }
        }
        
        console.log(`📧 Successfully sent QR code emails to ${emailsSent} out of ${vendors.length} vendor(s)`);
      } catch (qrError) {
        // Log QR code error but don't fail the registration
        console.error("❌ Error in QR code generation/email process:", qrError);
      }
    } else {
      console.log(`ℹ️ Skipping QR code email - Event type: ${event.type}, Has vendors: ${event.vendors && event.vendors.length > 0}`);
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

/**
 * @desc    Add an event to the user's favorites list
 * @route   POST /api/users/favorites
 * @access  Private (GUC Members)
 */
export const addFavoriteEvent = async (req, res) => {
  try {
    const { eventId } = req.body;
    const userId = req.user.id; // From authMiddleware

    if (!eventId) {
      return res.status(400).json({ message: 'Event ID is required.' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Check if the event is already favorited
    if (user.favorites.includes(eventId)) {
      return res.status(409).json({ message: 'Event already in favorites.' });
    }

    user.favorites.push(eventId);
    await user.save();

    res.status(200).json({ message: 'Event added to favorites successfully.', favorites: user.favorites });
  } catch (error) {
    console.error('Error adding favorite event:', error);
    res.status(500).json({ message: 'Server error while adding favorite event.' });
  }
};

/**
 * @desc    Remove an event from the user's favorites list
 * @route   DELETE /api/users/favorites/:eventId
 * @access  Private (GUC Members)
 */
export const removeFavoriteEvent = async (req, res) => {
  try {
    const { eventId } = req.params;
    const userId = req.user.id;

    await User.findByIdAndUpdate(userId, { $pull: { favorites: eventId } });

    res.status(200).json({ message: 'Event removed from favorites successfully.' });
  } catch (error) {
    console.error('Error removing favorite event:', error);
    res.status(500).json({ message: 'Server error while removing favorite event.' });
  }
};

/**
 * @desc    Get all favorite events for the logged-in user
 * @route   GET /api/users/favorites
 * @access  Private (GUC Members)
 */
export const getFavoriteEvents = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await User.findById(userId).populate('favorites');

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    res.status(200).json({ favorites: user.favorites });
  } catch (error) {
    console.error('Error fetching favorite events:', error);
    res.status(500).json({ message: 'Server error while fetching favorite events.' });
  }
};
