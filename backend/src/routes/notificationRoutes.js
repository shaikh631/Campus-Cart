const router = require('express').Router();
const mongoose = require('mongoose');
const { protect } = require('../middleware/auth');
const Notification = require('../models/Notification');

router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50).populate('actor', 'name profileImage'),
      Notification.countDocuments({ user: req.user._id, readAt: null })
    ]);
    res.json({ success: true, data: { notifications, unreadCount } });
  } catch (error) { next(error); }
});

router.patch('/read-all', async (req, res, next) => {
  try {
    await Notification.updateMany(
      { user: req.user._id, readAt: null },
      { $set: { readAt: new Date() } }
    );
    res.json({ success: true, message: 'Notifications marked as read' });
  } catch (error) { next(error); }
});

router.patch('/:id/read', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw Object.assign(new Error('Invalid notification ID'), { statusCode: 400 });
    }
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: { readAt: new Date() } },
      { new: true, runValidators: true }
    );
    if (!notification) throw Object.assign(new Error('Notification not found'), { statusCode: 404 });
    res.json({ success: true, data: { notification } });
  } catch (error) { next(error); }
});

module.exports = router;
