import express from 'express';
import morgan from 'morgan';
import cors from 'cors';
import './config/db.js'; // Import the database connection

// --- Load Mongoose Models ---
import User from './models/User.js';
import Event from './models/Event.js';
import Rating from './models/Rating.js';
import Comment from './models/Comment.js';
import Notification from './models/Notification.js';
import Registration from './models/Registration.js'; // Ensure this is imported if not already
import Document from './models/Document.js';
import Poll from './models/Poll.js';

import Court from './models/Court.js';
import GymSession from './models/GymSession.js';
import VendorApplication from './models/vendorApplication.js';

// --- Load Routes ---
import apiRouter from './routes/index.js';

const app = express();

// ✅ CORS configuration — allow your React frontend to talk to Node backend
app.use(
  cors({
    origin: "http://localhost:5173", // Vite frontend
    credentials: true, // allow cookies/tokens if needed
  })
);

// Middleware
app.use(morgan('dev'));
app.use(express.json());

// API routes
app.use('/api', apiRouter);

// Not found
app.use((req, res, next) => {
  res.status(404).json({ message: 'Not Found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Server Error' });
});

export default app;
