const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  reportedUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reason: { type: String, required: true, enum: ['Spam','Prohibited item','Misleading information','Harassment','Other'] },
  description: { type: String, trim: true, maxlength: 1000 },
  status: { type: String, enum: ['open','reviewed','resolved'], default: 'open' }
}, { timestamps: true });

reportSchema.pre('validate', function () {
  if (Boolean(this.product) === Boolean(this.reportedUser)) {
    this.invalidate('target', 'A report must target exactly one product or user');
  }
});

module.exports = mongoose.model('Report', reportSchema);
