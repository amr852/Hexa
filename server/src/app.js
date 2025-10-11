import express from 'express';
import morgan from 'morgan';
import cors from 'cors';

// --- Load Mongoose Models ---
import './models/User.js';
import './models/Event.js';
import './models/Rating.js';
import './models/Comment.js';
import './models/Registration.js';
import './models/Notification.js';
import './models/Document.js';
import './models/Poll.js';
import './models/Court.js';
import './models/GymSession.js';
import './models/Conference.js';
import './models/vendorApplication.js';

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
