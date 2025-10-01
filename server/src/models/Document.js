const mongoose = require('mongoose');
const { Schema } = mongoose;

const DocumentSchema = new Schema({
  ownerModel: { type: String, enum: ['User','Vendor','Event','Company'], default: 'User' },
  owner: { type: Schema.Types.ObjectId, refPath: 'ownerModel' },
  filename: { type: String },
  url: { type: String, required: true },
  mimeType: { type: String },
  meta: { type: Schema.Types.Mixed },
  uploadedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Document', DocumentSchema);
