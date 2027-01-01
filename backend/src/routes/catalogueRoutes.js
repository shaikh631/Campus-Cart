const router = require('express').Router();
const mongoose = require('mongoose');
const CatalogueCategory = require('../models/CatalogueCategory');
const CatalogueProduct = require('../models/CatalogueProduct');
const CatalogueVariant = require('../models/CatalogueVariant');
const { buildCatalogueSearch, catalogueSearchOptions } = require('../services/catalogueSearch');
const { serializeCatalogueProduct, serializeCatalogueVariant } = require('../services/catalogueSerialization');

router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await CatalogueCategory.find({ productSource: 'HUGGINGFACE' }).sort({ name: 1 }).lean();
    const { brands } = await catalogueSearchOptions();
    res.json({ success: true, data: { categories, brands } });
  } catch (error) { next(error); }
});

router.get('/', async (req, res, next) => {
  try {
    const { query, page, limit, sort } = buildCatalogueSearch(req.query);
    const [items, total] = await Promise.all([
      CatalogueProduct.find(query)
        .populate('categoryRef', 'name slug')
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      CatalogueProduct.countDocuments(query)
    ]);
    res.json({
      success: true,
      data: {
        items: items.map(serializeCatalogueProduct),
        pagination: { page, limit, total, pages: Math.ceil(total / limit) }
      }
    });
  } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw Object.assign(new Error('Catalogue product not found'), { statusCode: 404 });
    }
    const product = await CatalogueProduct.findOne({
      _id: req.params.id,
      productSource: 'HUGGINGFACE',
      isDemoProduct: true,
      status: 'active'
    }).populate('categoryRef', 'name slug').lean();
    if (!product) throw Object.assign(new Error('Catalogue product not found'), { statusCode: 404 });
    const variants = await CatalogueVariant.find({
      product: product._id,
      externalProductId: product.externalProductId,
      productSource: 'HUGGINGFACE',
      isDemoProduct: true
    }).sort({ sku: 1 }).lean();
    res.json({
      success: true,
      data: { product: serializeCatalogueProduct({ ...product, variants: variants.map(serializeCatalogueVariant) }) }
    });
  } catch (error) { next(error); }
});

module.exports = router;
