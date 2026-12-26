const router = require('express').Router();
const { protect } = require('../middleware/auth');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Product = require('../models/Product');

router.use(protect);

router.get('/conversations', async (req, res, next) => {
  try {
    const conversations = await Conversation.find({ participants: req.user._id })
      .populate('participants','name college profileImage')
      .populate('product','title images price status')
      .sort({ updatedAt: -1 });
    res.json({ success: true, data: { conversations } });
  } catch (error) { next(error); }
});

router.post('/conversations', async (req, res, next) => {
  try {
    const product = await Product.findById(req.body.productId);
    if (!product) throw Object.assign(new Error('Product not found'), { statusCode: 404 });
    if (product.seller.equals(req.user._id)) throw Object.assign(new Error('You cannot start a conversation with yourself'), { statusCode: 400 });
    let conversation = await Conversation.findOne({ product: product._id, participants: { $all: [req.user._id, product.seller] } });
    if (!conversation) conversation = await Conversation.create({ product: product._id, participants: [req.user._id, product.seller] });
    await conversation.populate(['participants','product']);
    res.status(201).json({ success: true, data: { conversation } });
  } catch (error) { next(error); }
});

router.get('/:conversationId', async (req, res, next) => {
  try {
    const conversation = await Conversation.findById(req.params.conversationId);
    if (!conversation) throw Object.assign(new Error('Conversation not found'), { statusCode: 404 });
    if (!conversation.participants.some((id) => id.equals(req.user._id))) throw Object.assign(new Error('Access denied'), { statusCode: 403 });
    const messages = await Message.find({ conversation: conversation._id }).populate('sender','name profileImage').sort({ createdAt: 1 });
    await Message.updateMany({ conversation: conversation._id, sender: { $ne: req.user._id }, readAt: null }, { readAt: new Date() });
    res.json({ success: true, data: { conversation, messages } });
  } catch (error) { next(error); }
});

module.exports = router;
