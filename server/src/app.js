import express from 'express';
import morgan from 'morgan';
import Routes from './routes/routes.js';

const app = express();

app.use(morgan('dev'));
app.use(express.json());


app.use('/api', Routes);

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