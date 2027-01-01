const router = require('express').Router();
const { protect } = require('../middleware/auth');
const Report = require('../models/Report');
const Product = require('../models/Product');
const User = require('../models/User');

router.post('/', protect, async (req, res, next) => {
  try {
    const { targetType = 'product', targetId, reason, description } = req.body || {};
    if (!targetId || !reason) throw Object.assign(new Error('Target and reason are required'), { statusCode: 400 });
    if (!['product', 'user'].includes(targetType)) throw Object.assign(new Error('Invalid report target'), { statusCode: 400 });
    let target;
    if (targetType === 'product') {
      target = await Product.findById(targetId).select('_id');
      if (!target) throw Object.assign(new Error('Listing not found'), { statusCode: 404 });
    } else {
      if (String(targetId) === String(req.user._id)) throw Object.assign(new Error('You cannot report your own account'), { statusCode: 400 });
      target = await User.findById(targetId).select('_id');
      if (!target) throw Object.assign(new Error('User not found'), { statusCode: 404 });
    }
    const report = await Report.create({
      reporter: req.user._id,
      ...(targetType === 'product' ? { product: target._id } : { reportedUser: target._id }),
      reason,
      description
    });
    res.status(201).json({ success: true, data: { report } });
  } catch (error) { next(error); }
});

module.exports = router;
