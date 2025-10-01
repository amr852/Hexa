const mongoose = require('mongoose');
const { Schema } = mongoose;

const CourtSchema = new Schema({
  name: { type: String, required: true },
  sport: { type: String },
  location: { type: String },
  bookings: [{ type: Schema.Types.ObjectId, ref: 'Registration' }]
});

module.exports = mongoose.model('Court', CourtSchema);
