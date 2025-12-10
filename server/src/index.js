import dotenv from 'dotenv';
dotenv.config();
import app from './app.js';
import connectDB from './config/db.js';
import scheduleCertificateDistribution from './certificateCronJob.js';
import scheduleEventReminders from './reminderCronJob.js';
import { runSeedAdmin } from '../seed/seedAdmin.js';
import { seedOffices } from '../seed/officeSeeder.js'; // This should work if file is in src/seed/

const PORT = process.env.PORT || 3000;

async function bootstrap() { 
  await connectDB();
  
  await runSeedAdmin(); // Run the admin seeder on startup
  await seedOffices(); // ADD THIS - Run the office seeder on startup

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