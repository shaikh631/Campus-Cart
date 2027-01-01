const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  amount: { type: Number, required: true, min: 0.01 },
  paymentMethod: { type: String, enum: ['upi', 'cash_on_pickup'], required: true },
  sellerUpiId: { type: String, trim: true, maxlength: 100 },
  paymentInstructions: { type: String, trim: true, maxlength: 500 },
  provider: { type: String, enum: ['manual', 'razorpay_route'], default: 'manual', required: true },
  providerReference: { type: String, trim: true, maxlength: 120 },
  status: { type: String, enum: ['Pending', 'Approved', 'Paid', 'Rejected', 'Cancelled', 'Disputed'], default: 'Pending', required: true },
  active: { type: Boolean, default: true, required: true },
  statusUpdatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

transactionSchema.index(
  { product: 1 },
  { unique: true, partialFilterExpression: { active: true } }
);
transactionSchema.index({ buyer: 1, createdAt: -1 });
transactionSchema.index({ seller: 1, createdAt: -1 });

module.exports = mongoose.model('Transaction', transactionSchema);
