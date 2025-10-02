import mongoose from 'mongoose';

export const connectDB = async () => {
  const dbName = 'Hexa';
  // Replace with your MongoDB connection string if different
  const mongoURI = process.env.MONGO_URI;

  try {
    const conn = await mongoose.connect(mongoURI, { dbName: dbName });
    console.log(`MongoDB Connected to database: ${conn.connection.name}`);
  } catch (err) {
    console.error('Failed to connect to MongoDB', err);
    process.exit(1); // Exit process with failure
  }
};

export default connectDB;