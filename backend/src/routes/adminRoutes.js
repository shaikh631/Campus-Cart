const router = require('express').Router();
const { protect, adminOnly } = require('../middleware/auth');
const User = require('../models/User');
const Product = require('../models/Product');
const Report = require('../models/Report');
const {
  getImportStatus,
  removeImportedCatalogue,
  startImport
} = require('../services/catalogueImporter');
const {
  getImageSyncStatus,
  startImageSync
} = require('../services/catalogueImageSync');

router.use(protect, adminOnly);

router.get('/import/status', async (_req, res, next) => {
  try { res.json({ success: true, data: { status: await getImportStatus() } }); } catch (error) { next(error); }
});
router.post('/import/huggingface', async (_req, res, next) => {
  try { res.status(202).json({ success: true, data: { status: await startImport() } }); } catch (error) { next(error); }
});
router.post('/import/retry', async (_req, res, next) => {
  try { res.status(202).json({ success: true, data: { status: await startImport({ retryOnly: true }) } }); } catch (error) { next(error); }
});
router.delete('/import/huggingface', async (_req, res, next) => {
  try { res.json({ success: true, data: { status: await removeImportedCatalogue() } }); } catch (error) { next(error); }
});
router.get('/images/status', async (_req, res, next) => {
  try { res.json({ success: true, data: { status: await getImageSyncStatus() } }); } catch (error) { next(error); }
});
router.post('/images/sync', async (_req, res, next) => {
  try { res.status(202).json({ success: true, data: { status: await startImageSync() } }); } catch (error) { next(error); }
});
router.post('/images/retry', async (_req, res, next) => {
  try { res.status(202).json({ success: true, data: { status: await startImageSync({ retryOnly: true }) } }); } catch (error) { next(error); }
});

router.get('/users', async (req, res, next) => {
  try { res.json({ success: true, data: { users: await User.find().sort({ createdAt: -1 }) } }); } catch (error) { next(error); }
});
router.get('/products', async (req, res, next) => {
  try { res.json({ success: true, data: { products: await Product.find().populate('seller','name email college').sort({ createdAt: -1 }) } }); } catch (error) { next(error); }
});
router.get('/reports', async (req, res, next) => {
  try { res.json({ success: true, data: { reports: await Report.find().populate('reporter','name email').populate('product','title').populate('reportedUser','name email').sort({ createdAt: -1 }) } }); } catch (error) { next(error); }
});
router.patch('/reports/:id/status', async (req, res, next) => {
  try {
    const status = req.body?.status;
    if (!['open', 'reviewed', 'resolved'].includes(status)) throw Object.assign(new Error('Invalid report status'), { statusCode: 400 });
    const report = await Report.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true });
    if (!report) throw Object.assign(new Error('Report not found'), { statusCode: 404 });
    res.json({ success: true, data: { report } });
  } catch (error) { next(error); }
});
router.patch('/users/:id/status', async (req, res, next) => {
  try {
    if (typeof req.body.isSuspended !== 'boolean') throw Object.assign(new Error('isSuspended must be boolean'), { statusCode: 400 });
    const user = await User.findByIdAndUpdate(req.params.id, { isSuspended: req.body.isSuspended }, { new: true, runValidators: true });
    if (!user) throw Object.assign(new Error('User not found'), { statusCode: 404 });
    res.json({ success: true, data: { user } });
  } catch (error) { next(error); }
});
router.patch('/products/:id/featured', async (req, res, next) => {
  try {
    if (typeof req.body?.isFeatured !== 'boolean') {
      throw Object.assign(new Error('isFeatured must be boolean'), { statusCode: 400 });
    }
    const product = await Product.findById(req.params.id);
    if (!product) throw Object.assign(new Error('Product not found'), { statusCode: 404 });
    if (product.productSource === 'HUGGINGFACE' || product.isDemoProduct === true) {
      throw Object.assign(new Error('Catalogue products cannot be featured as student listings'), { statusCode: 409 });
    }
    if (req.body.isFeatured && product.status !== 'active') {
      throw Object.assign(new Error('Only active student listings can be featured'), { statusCode: 409 });
    }
    product.isFeatured = req.body.isFeatured;
    product.featuredAt = req.body.isFeatured ? new Date() : null;
    await product.save();
    res.json({ success: true, data: { product } });
  } catch (error) { next(error); }
});
router.delete('/products/:id', async (req, res, next) => {
  try {
    const existing = await Product.findById(req.params.id);
    if (existing?.productSource === 'HUGGINGFACE' || existing?.isDemoProduct === true) {
      throw Object.assign(new Error('Use the catalogue import controls to remove catalogue products'), { statusCode: 409 });
    }
    const product = await Product.findByIdAndUpdate(req.params.id, { status: 'removed' }, { new: true });
    if (!product) throw Object.assign(new Error('Product not found'), { statusCode: 404 });
    res.json({ success: true, data: { product } });
  } catch (error) { next(error); }
});

module.exports = router;
