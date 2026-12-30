const Product = require('../models/Product');
const { listAvailableMethods } = require('../services/paymentMethods');

exports.list = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 12, 50);
    const query = { status: 'active' };
    if (req.query.category) query.category = req.query.category;
    if (req.query.condition) query.condition = req.query.condition;
    if (req.query.college) query.college = new RegExp(req.query.college, 'i');
    if (req.query.search) query.$text = { $search: req.query.search };
    if (req.query.minPrice || req.query.maxPrice) {
      query.price = {};
      if (req.query.minPrice) query.price.$gte = Number(req.query.minPrice);
      if (req.query.maxPrice) query.price.$lte = Number(req.query.maxPrice);
    }
    const sort = req.query.sort === 'price_asc' ? { price: 1 } : req.query.sort === 'price_desc' ? { price: -1 } : { createdAt: -1 };
    const [items, total] = await Promise.all([
      Product.find(query).populate('seller','name college profileImage').sort(sort).skip((page - 1) * limit).limit(limit),
      Product.countDocuments(query)
    ]);
    res.json({ success: true, data: { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } } });
  } catch (error) { next(error); }
};

exports.getOne = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).populate('seller','name college department profileImage upiId paymentPreferences');
    if (!product) throw Object.assign(new Error('Product not found'), { statusCode: 404 });
    const productData = product.toObject();
    if (product.seller) {
      productData.seller.availablePaymentMethods = listAvailableMethods(product.seller);
      if (!productData.seller.availablePaymentMethods.some((method) => method.key === 'upi')) {
        productData.seller.upiId = '';
      }
    }
    res.json({ success: true, data: { product: productData } });
  } catch (error) { next(error); }
};

exports.create = async (req, res, next) => {
  try {
    const { title, description, price, category, condition, location, contactPreference, images } = req.body;
    if (!title || !description || price === undefined || !category || !condition || !location) throw Object.assign(new Error('Required listing fields are missing'), { statusCode: 400 });
    if (!Array.isArray(images) || !images.length) throw Object.assign(new Error('At least one product image is required'), { statusCode: 400 });
    const product = await Product.create({ title, description, price, category, condition, location, contactPreference, images, seller: req.user._id, college: req.user.college });
    res.status(201).json({ success: true, data: { product } });
  } catch (error) { next(error); }
};

exports.update = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) throw Object.assign(new Error('Product not found'), { statusCode: 404 });
    if (!product.seller.equals(req.user._id) && req.user.role !== 'admin') throw Object.assign(new Error('You can only modify your own listings'), { statusCode: 403 });
    const allowed = ['title','description','price','category','condition','location','contactPreference','images'];
    allowed.forEach((key) => { if (req.body[key] !== undefined) product[key] = req.body[key]; });
    await product.save();
    res.json({ success: true, data: { product } });
  } catch (error) { next(error); }
};

exports.remove = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) throw Object.assign(new Error('Product not found'), { statusCode: 404 });
    if (!product.seller.equals(req.user._id) && req.user.role !== 'admin') throw Object.assign(new Error('You can only delete your own listings'), { statusCode: 403 });
    await product.deleteOne();
    res.json({ success: true, message: 'Listing deleted' });
  } catch (error) { next(error); }
};

exports.status = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) throw Object.assign(new Error('Product not found'), { statusCode: 404 });
    if (!product.seller.equals(req.user._id) && req.user.role !== 'admin') throw Object.assign(new Error('You can only update your own listings'), { statusCode: 403 });
    if (!['active','sold','removed'].includes(req.body.status)) throw Object.assign(new Error('Invalid status'), { statusCode: 400 });
    product.status = req.body.status;
    await product.save();
    res.json({ success: true, data: { product } });
  } catch (error) { next(error); }
};

exports.mine = async (req, res, next) => {
  try {
    const products = await Product.find({ seller: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, data: { products } });
  } catch (error) { next(error); }
};
