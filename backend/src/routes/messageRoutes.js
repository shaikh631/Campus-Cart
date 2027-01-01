const router = require('express').Router();
const { protect } = require('../middleware/auth');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Product = require('../models/Product');
const CatalogueProduct = require('../models/CatalogueProduct');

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
    const catalogueProduct = await CatalogueProduct.exists({
      _id: req.body.productId,
      productSource: 'HUGGINGFACE',
      isDemoProduct: true
    });
    if (catalogueProduct) {
      throw Object.assign(new Error('Catalogue products do not have sellers or messaging'), { statusCode: 409 });
    }
    const product = await Product.findById(req.body.productId);
    if (product?.productSource === 'HUGGINGFACE' || product?.isDemoProduct === true) {
      throw Object.assign(new Error('Catalogue products do not have sellers or messaging'), { statusCode: 409 });
    }
    if (!product) throw Object.assign(new Error('Product not found'), { statusCode: 404 });
    if (product.seller.equals(req.user._id)) throw Object.assign(new Error('You cannot start a conversation with yourself'), { statusCode: 400 });
    const participants = [req.user._id.toString(), product.seller.toString()].sort();
    const participantsKey = participants.join(':');
    let conversation = await Conversation.findOne({ product: product._id, participantsKey });
    if (!conversation) {
      conversation = await Conversation.findOne({ product: product._id, participants: { $all: participants } });
      if (!conversation) {
        try {
          conversation = await Conversation.create({ product: product._id, participants, participantsKey });
        } catch (error) {
          if (error.code !== 11000) throw error;
          conversation = await Conversation.findOne({ product: product._id, participantsKey });
          if (!conversation) throw error;
        }
      } else if (!conversation.participantsKey) {
        conversation.participantsKey = participantsKey;
        await conversation.save();
      }
    }
    await conversation.populate(['participants','product']);
    res.status(201).json({ success: true, data: { conversation } });
  } catch (error) { next(error); }
});

router.get('/:conversationId', async (req, res, next) => {
  try {
    const conversation = await Conversation.findById(req.params.conversationId);
    if (!conversation) throw Object.assign(new Error('Conversation not found'), { statusCode: 404 });
    if (!conversation.participants.some((id) => id.equals(req.user._id))) throw Object.assign(new Error('Access denied'), { statusCode: 403 });
    const unread = await Message.find({
      conversation: conversation._id,
      sender: { $ne: req.user._id },
      readAt: null
    }).select('_id sender');
    const readAt = new Date();
    if (unread.length) {
      await Message.updateMany(
        { _id: { $in: unread.map((message) => message._id) }, readAt: null },
        { $set: { deliveredAt: readAt, readAt } }
      );
      const io = req.app.get('io');
      if (io) {
        unread.forEach((message) => io.to(`user:${message.sender}`).emit('message:status', {
          conversationId: conversation._id.toString(),
          messageId: message._id.toString(),
          status: 'read',
          timestamp: readAt
        }));
      }
    }
    const messages = await Message.find({ conversation: conversation._id }).populate('sender','name profileImage').sort({ createdAt: 1 });
    res.json({ success: true, data: { conversation, messages } });
  } catch (error) { next(error); }
});

module.exports = router;
