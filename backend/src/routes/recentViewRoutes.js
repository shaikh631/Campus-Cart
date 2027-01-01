const router = require('express').Router();
const mongoose = require('mongoose');
const { protect } = require('../middleware/auth');
const Product = require('../models/Product');
const RecentView = require('../models/RecentView');

router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    const views = await RecentView.find({ user: req.user._id })
      .sort({ viewedAt: -1 })
      .limit(12)
      .populate({ path: 'product', match: { status: 'active' } });
    res.json({ success: true, data: { products: views.filter((view) => view.product).map((view) => view.product) } });
  } catch (error) { next(error); }
});

router.post('/:productId', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.productId)) {
      throw Object.assign(new Error('Invalid product ID'), { statusCode: 400 });
    }
    const product = await Product.findOne({ _id: req.params.productId, status: 'active' });
    if (!product) throw Object.assign(new Error('Listing is not available'), { statusCode: 404 });

    try {
      await RecentView.findOneAndUpdate(
        { user: req.user._id, product: product._id },
        { $set: { viewedAt: new Date() } },
        { upsert: true, new: true, runValidators: true }
      );
    } catch (error) {
      if (error.code !== 11000) throw error;
      await RecentView.updateOne(
        { user: req.user._id, product: product._id },
        { $set: { viewedAt: new Date() } }
      );
    }
    const oldViews = await RecentView.find({ user: req.user._id })
      .sort({ viewedAt: -1 })
      .skip(30)
      .select('_id');
    if (oldViews.length) await RecentView.deleteMany({ _id: { $in: oldViews.map((view) => view._id) } });

    res.status(204).end();
  } catch (error) { next(error); }
});

module.exports = router;
