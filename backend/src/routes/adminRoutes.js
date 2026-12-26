const router = require('express').Router();
const { protect, adminOnly } = require('../middleware/auth');
const User = require('../models/User');
const Product = require('../models/Product');
const Report = require('../models/Report');

router.use(protect, adminOnly);

router.get('/users', async (req, res, next) => {
  try { res.json({ success: true, data: { users: await User.find().sort({ createdAt: -1 }) } }); } catch (error) { next(error); }
});
router.get('/products', async (req, res, next) => {
  try { res.json({ success: true, data: { products: await Product.find().populate('seller','name email college').sort({ createdAt: -1 }) } }); } catch (error) { next(error); }
});
router.get('/reports', async (req, res, next) => {
  try { res.json({ success: true, data: { reports: await Report.find().populate('reporter','name email').populate('product','title').sort({ createdAt: -1 }) } }); } catch (error) { next(error); }
});
router.patch('/users/:id/status', async (req, res, next) => {
  try {
    if (typeof req.body.isSuspended !== 'boolean') throw Object.assign(new Error('isSuspended must be boolean'), { statusCode: 400 });
    const user = await User.findByIdAndUpdate(req.params.id, { isSuspended: req.body.isSuspended }, { new: true, runValidators: true });
    if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 });
    res.json({ success: true, data: { user } });
  } catch (error) { next(error); }
});
router.delete('/products/:id', async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, { status: 'removed' }, { new: true });
    if (!product) throw Object.assign(new Error('Product not found'), { statusCode: 404 });
    res.json({ success: true, data: { product } });
  } catch (error) { next(error); }
});

module.exports = router;
