const Product = require('../models/Product');
const User = require('../models/User');
const Review = require('../models/Review');
const { listAvailableMethods } = require('../services/paymentMethods');
const { buildProductSearch } = require('../services/productSearch');

exports.list = async (req, res, next) => {
  try {
    const { query, page, limit, sort } = buildProductSearch(req.query);
    const [items, total] = await Promise.all([
      Product.find(query).populate('seller','name college profileImage').sort(sort).skip((page - 1) * limit).limit(limit),
      Product.countDocuments(query)
    ]);
    res.json({ success: true, data: { items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } } });
  } catch (error) { next(error); }
};

exports.newSellers = async (req, res, next) => {
  try {
    const limit = Number(req.query.limit || 6);
    if (!Number.isInteger(limit) || limit < 1 || limit > 12) {
      throw Object.assign(new Error('Seller limit must be an integer between 1 and 12'), { statusCode: 400 });
    }
    const sellers = await Product.aggregate([
      {
        $match: {
          status: 'active',
          productSource: { $ne: 'HUGGINGFACE' },
          isDemoProduct: { $ne: true }
        }
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: '$seller',
          latestListing: {
            $first: {
              _id: '$_id',
              title: '$title',
              images: '$images',
              category: '$category',
              price: '$price',
              createdAt: '$createdAt'
            }
          },
          listingCount: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: User.collection.name,
          localField: '_id',
          foreignField: '_id',
          as: 'seller'
        }
      },
      { $unwind: '$seller' },
      { $match: { 'seller.role': { $ne: 'admin' }, 'seller.isSuspended': { $ne: true } } },
      { $sort: { 'seller.createdAt': -1 } },
      { $limit: limit },
      {
        $lookup: {
          from: Review.collection.name,
          let: { sellerId: '$_id' },
          pipeline: [
            { $match: { $expr: { $eq: ['$seller', '$$sellerId'] } } },
            { $group: { _id: null, rating: { $avg: '$rating' }, reviewCount: { $sum: 1 } } }
          ],
          as: 'feedback'
        }
      },
      {
        $project: {
          _id: '$seller._id',
          name: '$seller.name',
          college: '$seller.college',
          profileImage: '$seller.profileImage',
          joinedAt: '$seller.createdAt',
          listingCount: 1,
          latestListing: 1,
          rating: { $ifNull: [{ $arrayElemAt: ['$feedback.rating', 0] }, 0] },
          reviewCount: { $ifNull: [{ $arrayElemAt: ['$feedback.reviewCount', 0] }, 0] }
        }
      }
    ]);
    res.json({ success: true, data: { sellers } });
  } catch (error) { next(error); }
};

exports.getOne = async (req, res, next) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      productSource: { $ne: 'HUGGINGFACE' },
      isDemoProduct: { $ne: true }
    }).populate('seller','name college department profileImage upiId paymentPreferences');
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
    if (product.productSource === 'HUGGINGFACE' || product.isDemoProduct === true) {
      throw Object.assign(new Error('Catalogue products cannot be changed as student listings'), { statusCode: 409 });
    }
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
    if (product.productSource === 'HUGGINGFACE' || product.isDemoProduct === true) {
      throw Object.assign(new Error('Catalogue products cannot be removed as student listings'), { statusCode: 409 });
    }
    if (!product.seller.equals(req.user._id) && req.user.role !== 'admin') throw Object.assign(new Error('You can only delete your own listings'), { statusCode: 403 });
    await product.deleteOne();
    res.json({ success: true, message: 'Listing deleted' });
  } catch (error) { next(error); }
};

exports.status = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) throw Object.assign(new Error('Product not found'), { statusCode: 404 });
    if (product.productSource === 'HUGGINGFACE' || product.isDemoProduct === true) {
      throw Object.assign(new Error('Catalogue products cannot be changed as student listings'), { statusCode: 409 });
    }
    if (!product.seller.equals(req.user._id) && req.user.role !== 'admin') throw Object.assign(new Error('You can only update your own listings'), { statusCode: 403 });
    if (!['active','sold','removed'].includes(req.body.status)) throw Object.assign(new Error('Invalid status'), { statusCode: 400 });
    product.status = req.body.status;
    await product.save();
    res.json({ success: true, data: { product } });
  } catch (error) { next(error); }
};

exports.mine = async (req, res, next) => {
  try {
    const products = await Product.find({
      seller: req.user._id,
      productSource: { $ne: 'HUGGINGFACE' },
      isDemoProduct: { $ne: true }
    }).sort({ createdAt: -1 });
    res.json({ success: true, data: { products } });
  } catch (error) { next(error); }
};
