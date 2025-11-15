import mongoose from 'mongoose';
import Court from './models/Court.js';

const MONGODB_URI = "mongodb+srv://<user>:<password>@<cluster-host>/Hexa?retryWrites=true&w=majority&appName=HexaCluster";

const seedCourts = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing courts
    await Court.deleteMany({});
    console.log('Cleared existing courts');

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const courts = [
      {
        name: "Main Basketball Court",
        sport: "basketball",
        location: {
          campus: "GUC Cairo",
          building: "Sports Complex",
          area: "Ground Floor"
        },
        operatingHours: { startTime: "08:00", endTime: "22:00" },
        slotDuration: 60,
        timeSlots: [
          { date: today, startTime: "08:00", endTime: "09:00", isBooked: false },
          { date: today, startTime: "09:00", endTime: "10:00", isBooked: false },
          { date: today, startTime: "10:00", endTime: "11:00", isBooked: false },
          { date: today, startTime: "14:00", endTime: "15:00", isBooked: false },
          { date: today, startTime: "15:00", endTime: "16:00", isBooked: false },
          { date: tomorrow, startTime: "08:00", endTime: "09:00", isBooked: false },
          { date: tomorrow, startTime: "09:00", endTime: "10:00", isBooked: false },
          { date: tomorrow, startTime: "14:00", endTime: "15:00", isBooked: false }
        ],
        isActive: true
      },
      {
        name: "Tennis Court A",
        sport: "tennis",
        location: {
          campus: "GUC Cairo",
          building: "Outdoor Sports Area",
          area: "Court A"
        },
        operatingHours: { startTime: "07:00", endTime: "20:00" },
        slotDuration: 60,
        timeSlots: [
          { date: today, startTime: "07:00", endTime: "08:00", isBooked: false },
          { date: today, startTime: "08:00", endTime: "09:00", isBooked: false },
          { date: today, startTime: "11:00", endTime: "12:00", isBooked: false },
          { date: today, startTime: "16:00", endTime: "17:00", isBooked: false },
          { date: tomorrow, startTime: "07:00", endTime: "08:00", isBooked: false },
          { date: tomorrow, startTime: "10:00", endTime: "11:00", isBooked: false }
        ],
        isActive: true
      },
      {
        name: "Football Field 1",
        sport: "football",
        location: {
          campus: "GUC Cairo",
          building: "Main Stadium",
          area: "Field 1"
        },
        operatingHours: { startTime: "08:00", endTime: "20:00" },
        slotDuration: 90,
        timeSlots: [
          { date: today, startTime: "08:00", endTime: "09:30", isBooked: false },
          { date: today, startTime: "09:30", endTime: "11:00", isBooked: false },
          { date: today, startTime: "14:00", endTime: "15:30", isBooked: false },
          { date: today, startTime: "15:30", endTime: "17:00", isBooked: false },
          { date: tomorrow, startTime: "08:00", endTime: "09:30", isBooked: false },
          { date: tomorrow, startTime: "14:00", endTime: "15:30", isBooked: false }
        ],
        isActive: true
      }
    ];

    // Insert courts - Mongoose will auto-generate _id for subdocuments
    const insertedCourts = await Court.insertMany(courts);
    console.log(`✅ Successfully inserted ${insertedCourts.length} courts`);
    
    // Verify IDs were created
    insertedCourts.forEach(court => {
      console.log(`\nCourt: ${court.name}`);
      console.log(`Slot IDs:`, court.timeSlots.map(s => s._id.toString()));
    });

    mongoose.disconnect();
  } catch (err) {
    console.error('Error:', err);
    mongoose.disconnect();
  }
};

seedCourts();