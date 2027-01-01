const router = require('express').Router();
const mongoose = require('mongoose');
const { protect } = require('../middleware/auth');
const Review = require('../models/Review');
const Transaction = require('../models/Transaction');
const User = require('../models/User');

router.get('/seller/:sellerId', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.sellerId)) {
      throw Object.assign(new Error('Invalid seller ID'), { statusCode: 400 });
    }
    const seller = await User.findById(req.params.sellerId);
    if (!seller || seller.isSuspended) throw Object.assign(new Error('Seller not found'), { statusCode: 404 });

    const [reviews, summary] = await Promise.all([
      Review.find({ seller: seller._id })
        .populate('buyer', 'name profileImage')
        .populate('product', 'title')
        .sort({ createdAt: -1 })
        .limit(20),
      Review.aggregate([
        { $match: { seller: seller._id } },
        { $group: { _id: '$seller', averageRating: { $avg: '$rating' }, reviewCount: { $sum: 1 } } }
      ])
    ]);

    res.json({
      success: true,
      data: {
        seller: {
          _id: seller._id,
          name: seller.name,
          college: seller.college,
          department: seller.department,
          year: seller.year,
          profileImage: seller.profileImage,
          createdAt: seller.createdAt
        },
        rating: summary[0]?.averageRating || 0,
        reviewCount: summary[0]?.reviewCount || 0,
        reviews
      }
    });
  } catch (error) { next(error); }
});

router.post('/', protect, async (req, res, next) => {
  try {
    const { transactionId, rating, comment = '' } = req.body || {};
    if (!mongoose.isValidObjectId(transactionId)) {
      throw Object.assign(new Error('A valid transaction is required'), { statusCode: 400 });
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw Object.assign(new Error('Rating must be a whole number from 1 to 5'), { statusCode: 400 });
    }
    if (typeof comment !== 'string' || comment.trim().length > 1000) {
      throw Object.assign(new Error('Review must be 1000 characters or fewer'), { statusCode: 400 });
    }

    const transaction = await Transaction.findById(transactionId);
    if (!transaction) throw Object.assign(new Error('Transaction not found'), { statusCode: 404 });
    if (!transaction.buyer.equals(req.user._id)) {
      throw Object.assign(new Error('Only the buyer can review this transaction'), { statusCode: 403 });
    }
    if (transaction.status !== 'Paid') {
      throw Object.assign(new Error('You can review a seller after a transaction is marked paid'), { statusCode: 409 });
    }
    if (await Review.exists({ transaction: transaction._id })) {
      throw Object.assign(new Error('You have already reviewed this transaction'), { statusCode: 409 });
    }

    const review = await Review.create({
      transaction: transaction._id,
      buyer: req.user._id,
      seller: transaction.seller,
      product: transaction.product,
      rating,
      comment: comment.trim()
    });
    res.status(201).json({ success: true, data: { review } });
  } catch (error) { next(error); }
});

module.exports = router;
