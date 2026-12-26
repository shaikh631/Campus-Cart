const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  reason: { type: String, required: true, enum: ['Spam','Prohibited item','Misleading information','Harassment','Other'] },
  description: { type: String, trim: true, maxlength: 1000 },
  status: { type: String, enum: ['open','reviewed','resolved'], default: 'open' }
}, { timestamps: true });

module.exports = mongoose.model('Report', reportSchema);
