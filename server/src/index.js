import dotenv from 'dotenv';
dotenv.config();
import app from './app.js';
import connectDB from './config/db.js';
import scheduleCertificateDistribution from './certificateCronJob.js';
import scheduleEventReminders from './reminderCronJob.js';

const PORT = process.env.PORT || 3000;


async function bootstrap() {
  await connectDB();

  // Start the automated certificate distribution job
  scheduleCertificateDistribution();
  console.log('🕒 Automated certificate distribution job has been scheduled.');
  // Start the automated event reminder job
  scheduleEventReminders();
  console.log('🕒 Automated event reminder job has been scheduled.');

  app.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
  });
}
bootstrap();