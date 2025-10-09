import express from 'express';
import morgan from 'morgan';
import cors from 'cors';

// --- Load Mongoose Models ---
// By importing these files, you register the schemas with Mongoose.
// When the database connection is established in index.js, Mongoose will
// ensure the corresponding collections exist in the 'Hexa' database.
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

// --- Load Routes ---


import apiRouter from './routes/index.js';

const app = express();

// Enable CORS for all routes. This should be one of the first middleware.
app.use(cors());



app.use(morgan('dev'));
app.use(express.json());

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