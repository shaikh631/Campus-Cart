const mongoose = require('mongoose');

const recentViewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  viewedAt: { type: Date, default: Date.now, required: true }
}, { timestamps: true });

recentViewSchema.index({ user: 1, product: 1 }, { unique: true });
recentViewSchema.index({ user: 1, viewedAt: -1 });

module.exports = mongoose.model('RecentView', recentViewSchema);
