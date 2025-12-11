import dotenv from 'dotenv';
dotenv.config();
import http from 'http'; // 1. Import the http module
import app from './app.js';
import connectDB from './config/db.js';
import scheduleCertificateDistribution from './certificateCronJob.js';
import scheduleEventReminders from './reminderCronJob.js';
import { runSeedAdmin } from '../seed/seedAdmin.js';
import { initSocket } from './socket.js'; // 2. Import the socket initializer
import { seedOffices } from '../seed/officeSeeder.js'; // This should work if file is in src/seed/

const PORT = process.env.PORT || 3000;

async function bootstrap() { 
  await connectDB();
  
  await runSeedAdmin(); // Run the admin seeder on startup
  await seedOffices(); // ADD THIS - Run the office seeder on startup

  const server = http.createServer(app); // 3. Create an HTTP server from your Express app
  initSocket(server); // 4. Initialize Socket.IO with the new server

  // Start the automated certificate distribution job
  scheduleCertificateDistribution();
  console.log('🕒 Automated certificate distribution job has been scheduled.');
  
  // Start the automated event reminder job
  scheduleEventReminders();
  console.log('🕒 Automated event reminder job has been scheduled.');

  // 5. Use server.listen to start the server
  server.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
  });
}

bootstrap();