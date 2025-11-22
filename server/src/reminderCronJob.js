import cron from 'node-cron';
import Event from './models/Event.js';
import Registration from './models/Registration.js';
import Notification from './models/Notification.js';

/**
 * This cron job runs every minute to send reminders for upcoming events.
 * It sends reminders 1 day and 1 hour before the event starts.
 */
const scheduleEventReminders = () => {
  // Run every minute
  cron.schedule('* * * * *', async () => {
    console.log('⚙️ Running scheduled job: Sending event reminders...');
    const now = new Date();

    // --- Define time windows for reminders ---
    const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);
    const oneHourLaterPlusMinute = new Date(oneHourLater.getTime() + 60 * 1000);

    const oneDayLater = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const oneDayLaterPlusMinute = new Date(oneDayLater.getTime() + 60 * 1000);

    try {
      // --- Find events needing reminders ---
      const eventsToRemind = await Event.find({
        status: { $in: ['approved', 'published'] }, // Only for active events
        $or: [
          { startDate: { $gte: oneHourLater, $lt: oneHourLaterPlusMinute } },
          { startDate: { $gte: oneDayLater, $lt: oneDayLaterPlusMinute } },
        ],
      }).select('_id title startDate');

      if (eventsToRemind.length === 0) {
        console.log('✅ No events require reminders at this time. Job complete.');
        return;
      }

      console.log(`Found ${eventsToRemind.length} event(s) to send reminders for.`);

      for (const event of eventsToRemind) {
        const timeDiff = event.startDate.getTime() - now.getTime();
        const isOneHourReminder = timeDiff <= 60 * 60 * 1000 + 60000;
        const reminderType = isOneHourReminder ? 'reminder1Hour' : 'reminder24Hour';
        const reminderTimeText = isOneHourReminder ? 'in 1 hour' : 'tomorrow';
        const allowedRoles = ['student', 'staff', 'events_office', 'ta', 'professor'];

        // Find registrations for this event where this specific reminder hasn't been sent
        const allRegistrations = await Registration.find({
          event: event._id,
          status: 'registered',
          [`reminders.${reminderType}`]: { $ne: true },
        }).populate('user', 'role').select('user');

        // Filter registrations to include only allowed roles
        const registrations = allRegistrations.filter(reg => 
          reg.user && allowedRoles.includes(reg.user.role)
        );

        if (registrations.length === 0) {
          console.log(`No new reminders to send for "${event.title}".`);
          continue;
        }

        console.log(`Sending ${registrations.length} reminder(s) for "${event.title}".`);

        // --- Create notifications and update registrations ---
        const notifications = registrations.map(reg => ({
          user: reg.user,
          type: 'event_reminder',
          title: `Reminder: ${event.title}`,
          message: `Your event, "${event.title}", is starting ${reminderTimeText}!`,
          data: {
            eventId: event._id,
            eventTitle: event.title,
          },
        }));

        await Notification.insertMany(notifications);

        // Mark reminders as sent for these users
        const userIDs = registrations.map(reg => reg.user);
        await Registration.updateMany(
          { event: event._id, user: { $in: userIDs } },
          { $set: { [`reminders.${reminderType}`]: true } }
        );

        console.log(`✅ Successfully sent ${registrations.length} reminders for "${event.title}".`);
      }
    } catch (error) {
      console.error('❌ Error during event reminder cron job:', error);
    } finally {
      console.log('--------------------------------------------------');
    }
  });
};

export default scheduleEventReminders;