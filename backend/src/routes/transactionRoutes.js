const router = require('express').Router();
const mongoose = require('mongoose');
const { protect } = require('../middleware/auth');
const Product = require('../models/Product');
const CatalogueProduct = require('../models/CatalogueProduct');
const Transaction = require('../models/Transaction');
const { getSelectedMethod } = require('../services/paymentMethods');
const { createNotification } = require('../services/notifications');

router.use(protect);

router.post('/', async (req, res, next) => {
  try {
    const { productId, paymentMethod } = req.body || {};
    if (!mongoose.isValidObjectId(productId)) {
      throw Object.assign(new Error('A valid product is required'), { statusCode: 400 });
    }
    const catalogueProduct = await CatalogueProduct.exists({
      _id: productId,
      productSource: 'HUGGINGFACE',
      isDemoProduct: true
    });
    if (catalogueProduct) {
      throw Object.assign(new Error('Catalogue products cannot be purchased through Campus Cart'), { statusCode: 409 });
    }

    const product = await Product.findById(productId).populate('seller', 'upiId paymentPreferences');
    if (!product) throw Object.assign(new Error('Product not found'), { statusCode: 404 });
    if (product.productSource === 'HUGGINGFACE' || product.isDemoProduct === true) {
      throw Object.assign(new Error('Catalogue products cannot be purchased through Campus Cart'), { statusCode: 409 });
    }
    if (!product.seller) throw Object.assign(new Error('Seller account is unavailable'), { statusCode: 409 });
    if (product.seller._id.equals(req.user._id)) {
      throw Object.assign(new Error('You cannot start a transaction for your own listing'), { statusCode: 403 });
    }
    if (product.status !== 'active') {
      throw Object.assign(new Error('This listing is not available for purchase'), { statusCode: 409 });
    }

    const amount = Number(product.price);
    if (!Number.isFinite(amount) || amount <= 0) {
      throw Object.assign(new Error('This listing does not have a valid purchase amount'), { statusCode: 400 });
    }
    const method = getSelectedMethod(paymentMethod, product.seller);
    const existing = await Transaction.findOne({ product: product._id, active: true });
    if (existing) {
      if (existing.buyer.equals(req.user._id) && existing.paymentMethod === method.key) {
        return res.json({ success: true, data: { transaction: existing } });
      }
      throw Object.assign(new Error('An active transaction already exists for this listing'), { statusCode: 409 });
    }

    try {
      const transaction = await Transaction.create({
        buyer: req.user._id,
        seller: product.seller._id,
        product: product._id,
        amount,
        paymentMethod: method.key,
        ...(method.key === 'upi' && { sellerUpiId: product.seller.upiId.trim() }),
        paymentInstructions: method.instructions,
        provider: method.provider,
        status: 'Pending',
        active: true
      });
      await createNotification(req.app.get('io'), {
        user: product.seller._id,
        actor: req.user._id,
        type: 'purchase_request',
        title: 'New purchase request',
        body: `${req.user.name} requested to buy ${product.title}.`,
        link: '/dashboard'
      }).catch((notificationError) => {
        console.error('[transactions] Purchase request notification failed', {
          userId: product.seller._id.toString(),
          message: notificationError.message
        });
      });
      return res.status(201).json({ success: true, data: { transaction } });
    } catch (error) {
      if (error.code !== 11000) throw error;
      const activeTransaction = await Transaction.findOne({ product: product._id, active: true });
      if (activeTransaction?.buyer.equals(req.user._id) && activeTransaction.paymentMethod === method.key) {
        return res.json({ success: true, data: { transaction: activeTransaction } });
      }
      throw Object.assign(new Error('An active transaction already exists for this listing'), { statusCode: 409 });
    }
  } catch (error) { next(error); }
});

router.get('/', async (req, res, next) => {
  try {
    const transactions = await Transaction.find({
      $or: [{ buyer: req.user._id }, { seller: req.user._id }]
    })
      .populate('buyer', 'name profileImage')
      .populate('seller', 'name profileImage')
      .populate('product', 'title images price')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, data: { transactions } });
  } catch (error) { next(error); }
});

router.patch('/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (!['Approved', 'Paid', 'Rejected', 'Cancelled', 'Disputed'].includes(status)) {
      throw Object.assign(new Error('Invalid transaction status'), { statusCode: 400 });
    }
    const transaction = await Transaction.findById(req.params.id);
    if (!transaction) throw Object.assign(new Error('Transaction not found'), { statusCode: 404 });

    const isBuyer = transaction.buyer.equals(req.user._id);
    const isSeller = transaction.seller.equals(req.user._id);
    if (!isBuyer && !isSeller) throw Object.assign(new Error('Access denied'), { statusCode: 403 });
    if (status === 'Paid' && !isSeller) {
      throw Object.assign(new Error('Only the seller can confirm receipt of payment'), { statusCode: 403 });
    }
    if (['Approved', 'Rejected'].includes(status) && !isSeller) {
      throw Object.assign(new Error('Only the seller can respond to a purchase request'), { statusCode: 403 });
    }
    if (status === transaction.status) {
      return res.json({ success: true, data: { transaction } });
    }

    const canApprove = status === 'Approved' && isSeller && transaction.status === 'Pending';
    const canReject = status === 'Rejected' && isSeller && transaction.status === 'Pending';
    const canConfirmPaid = status === 'Paid' && isSeller && ['Pending', 'Approved', 'Disputed'].includes(transaction.status);
    const canCancel = status === 'Cancelled' && (isBuyer || isSeller) && ['Pending', 'Approved', 'Disputed'].includes(transaction.status);
    const canDispute = status === 'Disputed' && (isBuyer || isSeller) && ['Pending', 'Approved', 'Paid'].includes(transaction.status);
    if (!canApprove && !canReject && !canConfirmPaid && !canCancel && !canDispute) {
      throw Object.assign(new Error('You cannot make that transaction status change'), { statusCode: 403 });
    }

    const updated = await Transaction.findOneAndUpdate(
      { _id: transaction._id, status: transaction.status },
      {
        $set: {
          status,
          active: !['Rejected', 'Cancelled'].includes(status),
          statusUpdatedBy: req.user._id
        }
      },
      { new: true, runValidators: true }
    );
    if (!updated) throw Object.assign(new Error('Transaction changed; refresh and try again'), { statusCode: 409 });

    if (status === 'Paid') {
      await Product.updateOne(
        { _id: transaction.product, status: 'active' },
        { $set: { status: 'sold' } }
      );
    }
    if (status === 'Approved' || status === 'Rejected') {
      const notificationText = status === 'Approved'
        ? 'Your purchase request was approved. Check your transaction for next steps.'
        : 'The seller declined your purchase request.';
      await createNotification(req.app.get('io'), {
        user: transaction.buyer,
        actor: req.user._id,
        type: 'purchase_request',
        title: status === 'Approved' ? 'Purchase request approved' : 'Purchase request declined',
        body: notificationText,
        link: '/dashboard'
      }).catch((notificationError) => {
        console.error('[transactions] Purchase response notification failed', {
          userId: transaction.buyer.toString(),
          message: notificationError.message
        });
      });
    }
    res.json({ success: true, data: { transaction: updated } });
  } catch (error) { next(error); }
});

module.exports = router;
