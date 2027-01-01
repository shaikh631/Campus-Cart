const router = require('express').Router();
const { protect } = require('../middleware/auth');
const Wishlist = require('../models/Wishlist');
const CatalogueProduct = require('../models/CatalogueProduct');

router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    let wishlist = await Wishlist.findOne({ user: req.user._id }).populate('products');
    res.json({ success: true, data: { products: wishlist?.products || [] } });
  } catch (error) { next(error); }
});

router.post('/:productId', async (req, res, next) => {
  try {
    const catalogueProduct = await CatalogueProduct.exists({
      _id: req.params.productId,
      productSource: 'HUGGINGFACE',
      isDemoProduct: true
    });
    if (catalogueProduct) {
      throw Object.assign(new Error('Catalogue products cannot be saved to the student marketplace wishlist'), { statusCode: 409 });
    }
    const wishlist = await Wishlist.findOneAndUpdate(
      { user: req.user._id },
      { $addToSet: { products: req.params.productId } },
      { upsert: true, new: true }
    ).populate('products');
    res.status(201).json({ success: true, data: { products: wishlist.products } });
  } catch (error) { next(error); }
});

router.delete('/:productId', async (req, res, next) => {
  try {
    const wishlist = await Wishlist.findOneAndUpdate(
      { user: req.user._id },
      { $pull: { products: req.params.productId } },
      { new: true }
    ).populate('products');
    res.json({ success: true, data: { products: wishlist?.products || [] } });
  } catch (error) { next(error); }
});

module.exports = router;
