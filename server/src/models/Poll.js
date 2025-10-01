const mongoose = require('mongoose');
const { Schema } = mongoose;

const PollOption = new Schema({
  label: { type: String },
  votes: [{ type: Schema.Types.ObjectId, ref: 'User' }]
}, { _id: false });

const PollSchema = new Schema({
  event: { type: Schema.Types.ObjectId, ref: 'Event' },
  question: { type: String },
  options: [PollOption],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Poll', PollSchema);
