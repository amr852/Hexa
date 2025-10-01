import mongoose from 'mongoose';
const { Schema } = mongoose;

const CommentSchema = new Schema({
  event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true },
  parent: { type: Schema.Types.ObjectId, ref: 'Comment' },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Comment', CommentSchema);
