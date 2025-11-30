import cron from 'node-cron';
import Event from './models/Event.js';
import Registration from './models/Registration.js';
import { generateCertificatePdf } from './utils/generateCertificate.js';
import { sendEmail } from './utils/sendEmail.js';

/**
 * This cron job runs automatically every day at 1:00 AM server time.
 * It finds workshops that have finished in the last 24 hours and sends
 * certificates of attendance to all registered users.
 */
const scheduleCertificateDistribution = () => {
  // Schedule to run once every minute for testing. Change back for production.
  cron.schedule('* * * * *', async () => {
    console.log('--------------------------------------------------');
    console.log('⚙️ Running daily job: Sending workshop certificates...');
    const now = new Date();
    const twoDaysAgo = new Date(now);
    twoDaysAgo.setDate(now.getDate() - 2); // Use a 48-hour window for reliability

    try {
      // Find workshops that ended in the last 24 hours and for which certificates have not been sent.
      const finishedWorkshops = await Event.find({
        type: 'workshop',
        endDate: { $lte: now, $gt: twoDaysAgo } // Find all workshops that ended in the last 48 hours.
      });

      if (finishedWorkshops.length === 0) {
        console.log('✅ No recently finished workshops found. Job complete.');
        console.log('--------------------------------------------------');
        return;
      }

      console.log(`Found ${finishedWorkshops.length} workshop(s) to process.`);

      for (const workshop of finishedWorkshops) {
        // Find only registrations where the certificate has NOT been sent yet.
        const registrations = await Registration.find({ 
          event: workshop._id, 
          'certificate.sent': { $ne: true } 
        });
        if (registrations.length === 0) {
          console.log(`Skipping workshop "${workshop.title}" - no attendees.`);
          continue;
        }

        console.log(`Processing "${workshop.title}" for ${registrations.length} attendee(s)...`);
        let sentCount = 0;

        for (const registration of registrations) {
          // Redundant check for safety, in case the query changes.
          if (registration.certificate?.sent) {
            console.log(`Certificate for ${registration.email} already sent. Skipping.`);
            continue;
          }

          const attendeeName = `${registration.firstName} ${registration.lastName}`;
          const completionDate = new Date(workshop.endDate);

          const pdfBytes = await generateCertificatePdf(attendeeName, workshop.title, completionDate);

          const emailHtml = `
            <h3>Dear ${attendeeName},</h3>
            <p>Congratulations on completing the workshop: <strong>${workshop.title}</strong>!</p>
            <p>Please find your certificate of attendance attached.</p>
            <br /><p>Best Regards,<br>GUC Portal Team</p>
          `;
          
          await sendEmail(
            registration.email,
            `Your Certificate for ${workshop.title}`,
            emailHtml,
            [{
              filename: `Certificate-${workshop.title.replace(/\s/g, '_')}.pdf`,
              content: Buffer.from(pdfBytes),
              contentType: 'application/pdf',
            }]
          );

          // IMPORTANT: Mark this specific registration as "certificate sent"
          registration.certificate.sent = true;
          registration.certificate.sentAt = new Date();
          await registration.save();

          sentCount++;
        }

        if (sentCount > 0) {
          console.log(`✅ Successfully sent ${sentCount} new certificates for "${workshop.title}".`);
        }

        // Optional: You can still mark the workshop as processed to avoid re-querying it daily.
        // This logic checks if there are any remaining registrations that need a certificate.
        const allRegistrationsProcessed = await Registration.countDocuments({ event: workshop._id, 'certificate.sent': { $ne: true } }) === 0;
        if (allRegistrationsProcessed) {
          await Event.findByIdAndUpdate(workshop._id, { certificatesSent: true });
        }
      }
    } catch (error) {
      console.error('❌ Error during certificate distribution cron job:', error);
    } finally {
      console.log('--------------------------------------------------');
    }
  });
};

export default scheduleCertificateDistribution;
