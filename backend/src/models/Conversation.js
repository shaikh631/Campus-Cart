const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
  participantsKey: { type: String, trim: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  lastMessage: { type: String, default: '' }
}, { timestamps: true });

conversationSchema.index({ participants: 1, product: 1 });
conversationSchema.index(
  { participantsKey: 1, product: 1 },
  { unique: true, partialFilterExpression: { participantsKey: { $type: 'string' } } }
);
module.exports = mongoose.model('Conversation', conversationSchema);
