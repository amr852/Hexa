import mongoose from 'mongoose';

export const connectDB = async () => {
  const dbName = 'Hexa';
  // Replace with your MongoDB connection string if different
  const mongoURI = process.env.MONGO_URI || `mongodb://127.0.0.1:27017/${dbName}`;

  try {
    await mongoose.connect(mongoURI);
    console.log(`MongoDB connected to database: ${dbName}`);
  } catch (err) {
    console.error('Failed to connect to MongoDB', err);
    process.exit(1); // Exit process with failure
  }
};

export default connectDB;