const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const mongoose = require('mongoose');
const { protect } = require('../middleware/auth');
const Product = require('../models/Product');
const CatalogueProduct = require('../models/CatalogueProduct');
const RecentView = require('../models/RecentView');
const Wishlist = require('../models/Wishlist');
const { buildProductSearch } = require('../services/productSearch');
const { buildCatalogueSearch } = require('../services/catalogueSearch');
const { serializeCatalogueProduct } = require('../services/catalogueSerialization');

router.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Assistant request limit reached; try again later' }
}));

const tokenize = (value) => new Set(
  String(value || '').normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu)
    ?.filter((token) => token.length > 1) || []
);

const tokenOverlap = (left, right) => {
  const leftTokens = tokenize(left);
  if (!leftTokens.size) return 0;
  const rightTokens = tokenize(right);
  return [...leftTokens].filter((token) => rightTokens.has(token)).length / leftTokens.size;
};

const median = (values) => {
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

const localAssistantAnswer = (message, listings) => {
  const text = message.toLowerCase();
  if (/\b(sell|selling|post|create listing|upload photo)\b/.test(text)) {
    return 'To sell an item, choose Sell, add a clear photo, enter its title, category, condition and price, then publish the listing. Description suggestions are built locally from the details you provide.';
  }
  if (/\b(payment|pay|paid|upi|cash|transaction)\b/.test(text)) {
    return 'Campus Cart records purchase requests but does not process or verify payments. Follow the seller’s listed payment or pickup instructions, and mark a transaction Paid only after you have independently confirmed receipt.';
  }
  if (/\b(buy|buying|purchase|reserve|request)\b/.test(text)) {
    return 'Open an active student listing and send a purchase request. The seller can approve or decline it; catalogue demo products cannot be purchased.';
  }
  if (/\b(chat|contact|message|seller)\b/.test(text)) {
    return 'Open a student listing and use Chat to contact its seller. Catalogue demo products do not have sellers or chat.';
  }
  if (/\b(catalogue|demo)\b/.test(text)) {
    return 'The Explore Catalogue section contains synthetic reference products for discovery only. They have no seller or checkout and cannot be purchased.';
  }

  const matches = listings
    .map((listing) => ({ listing, score: tokenOverlap(message, `${listing.title} ${listing.category}`) }))
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, 3)
    .map(({ listing }) => `${listing.title} (${listing.category}) — ₹${Number(listing.price).toLocaleString('en-IN')}`);
  if (matches.length) return `Matching active campus listings:\n${matches.join('\n')}`;
  return 'I can help with selling, purchase requests, payments and finding listings. Search the marketplace by item name or category to see current campus listings.';
};

const requiredText = (value, label, maximum) => {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maximum) {
    throw Object.assign(new Error(`${label} must contain 1 to ${maximum} characters`), { statusCode: 400 });
  }
  return value.trim();
};

router.post('/listing/description', protect, async (req, res, next) => {
  try {
    const title = requiredText(req.body?.title, 'Title', 120);
    const category = requiredText(req.body?.category, 'Category', 80);
    const condition = requiredText(req.body?.condition, 'Condition', 40);
    const price = Number(req.body?.price);
    if (!Number.isFinite(price) || price <= 0) throw Object.assign(new Error('Enter a valid listing price first'), { statusCode: 400 });
    const location = typeof req.body.location === 'string' ? req.body.location.trim().slice(0, 100) : '';
    const description = `${title} in ${condition.toLowerCase()} condition. Category: ${category}. Asking price: ₹${price.toLocaleString('en-IN')}.${location ? ` Location: ${location}.` : ''}`;
    res.json({ success: true, data: { description: description.slice(0, 2000) } });
  } catch (error) { next(error); }
});

router.post('/listing/price-suggestion', protect, async (req, res, next) => {
  try {
    const title = requiredText(req.body?.title, 'Title', 120);
    const category = requiredText(req.body?.category, 'Category', 80);
    const condition = requiredText(req.body?.condition, 'Condition', 40);
    const comparableListings = await Product.find({
      status: 'active',
      category,
      condition,
      college: req.user.college,
      price: { $gt: 0 }
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .select('title price condition')
      .lean();

    const prices = comparableListings
      .map((listing) => Number(listing.price))
      .filter((price) => Number.isFinite(price) && price >= 1 && price <= 10000000);
    if (!prices.length) {
      return res.json({
        success: true,
        data: {
          suggestedPrice: null,
          minPrice: null,
          maxPrice: null,
          reason: 'There are no active campus listings with this category and condition yet, so there is not enough data for a local estimate.',
          comparableCount: 0
        }
      });
    }

    const typicalPrice = median(prices);
    const suggestedPrice = Math.max(1, Math.round(typicalPrice));
    const minPrice = Math.max(1, Math.floor(typicalPrice * 0.9));
    const maxPrice = Math.max(suggestedPrice, Math.ceil(typicalPrice * 1.1));
    res.json({
      success: true,
      data: {
        suggestedPrice,
        minPrice,
        maxPrice,
        reason: `Local estimate from the median of ${prices.length} active ${category} listings in ${condition} condition at your college. This is a guide, not a guarantee.`,
        comparableCount: prices.length
      }
    });
  } catch (error) { next(error); }
});

router.post('/search', async (req, res, next) => {
  try {
    const queryText = requiredText(req.body?.query, 'Search query', 160);
    const scope = req.body?.scope || 'student';
    if (!['student', 'catalogue'].includes(scope)) {
      throw Object.assign(new Error('Search scope must be student or catalogue'), { statusCode: 400 });
    }
    const expandedTerms = [queryText];
    const filters = req.body?.filters || {};
    if (typeof filters !== 'object' || Array.isArray(filters)) {
      throw Object.assign(new Error('Invalid search filters'), { statusCode: 400 });
    }
    const page = Number(req.body?.page || 1);
    const limit = Number(req.body?.limit || 12);
    if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
      throw Object.assign(new Error('Page must be a positive integer and limit must be between 1 and 50'), { statusCode: 400 });
    }
    const searchOptions = { ...filters, page: 1, limit: 50, sort: req.body?.sort || 'relevance' };
    const { query, sort } = scope === 'catalogue'
      ? buildCatalogueSearch(searchOptions, queryText)
      : buildProductSearch(searchOptions, queryText);
    let candidateQuery = scope === 'catalogue'
      ? CatalogueProduct.find(query)
      : Product.find(query).populate('seller', 'name college profileImage');
    const candidates = await candidateQuery.sort(sort).limit(50);
    if (!candidates.length) {
      return res.json({ success: true, data: { items: [], pagination: { page, limit, total: 0, pages: 0 }, expandedTerms } });
    }
    const ranked = candidates;
    const total = ranked.length;
    const items = ranked.slice((page - 1) * limit, page * limit);
    res.json({
      success: true,
      data: {
        items: scope === 'catalogue' ? items.map(serializeCatalogueProduct) : items,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
        expandedTerms
      }
    });
  } catch (error) { next(error); }
});

router.get('/recommendations', protect, async (req, res, next) => {
  try {
    if (req.query.source === 'catalogue') {
      const [recentViews, wishlist] = await Promise.all([
        RecentView.find({ user: req.user._id }).sort({ viewedAt: -1 }).limit(10).populate('product', 'category title'),
        Wishlist.findOne({ user: req.user._id }).populate('products', 'category title')
      ]);
      const sourceProducts = [
        ...recentViews.map((view) => view.product).filter(Boolean),
        ...(wishlist?.products || []).filter(Boolean)
      ].filter((product, index, products) =>
        products.findIndex((item) => item._id.equals(product._id)) === index);
      const categories = [...new Set(sourceProducts.map((product) => product.category))];
      const categoryCandidates = categories.length
        ? await CatalogueProduct.find({
          status: 'active',
          productSource: 'HUGGINGFACE',
          isDemoProduct: true,
          category: { $in: categories }
        }).sort({ ratingAverage: -1, reviewCount: -1 }).limit(30).lean()
        : [];
      const candidates = categoryCandidates.length ? categoryCandidates : await CatalogueProduct.find({
        status: 'active',
        productSource: 'HUGGINGFACE',
        isDemoProduct: true
      }).sort({ ratingAverage: -1, reviewCount: -1 }).limit(30).lean();
      if (!candidates.length) {
        return res.json({ success: true, data: { products: [], message: 'No imported catalogue products are available yet.' } });
      }

      const products = candidates.slice(0, 12).map(serializeCatalogueProduct);
      return res.json({ success: true, data: { products } });
    }
    const [recentViews, wishlist] = await Promise.all([
      RecentView.find({ user: req.user._id }).sort({ viewedAt: -1 }).limit(10).populate('product', 'category'),
      Wishlist.findOne({ user: req.user._id }).populate('products', 'category')
    ]);
    const sourceProducts = [
      ...recentViews.map((view) => view.product).filter(Boolean),
      ...(wishlist?.products || []).filter(Boolean)
    ].filter((product, index, products) => products.findIndex((item) => item._id.equals(product._id)) === index);
    const categories = [...new Set(sourceProducts.map((product) => product.category))];
    if (!categories.length) {
      return res.json({ success: true, data: { products: [], message: 'View or save some listings to get recommendations.' } });
    }

    const excludedIds = sourceProducts.map((product) => product._id);
    const candidates = await Product.find({
      status: 'active',
      college: req.user.college,
      category: { $in: categories },
      seller: { $ne: req.user._id },
      _id: { $nin: excludedIds }
    })
      .sort({ createdAt: -1 })
      .limit(30)
      .select('title description category condition price images location')
      .lean();
    if (!candidates.length) return res.json({ success: true, data: { products: [], message: 'No similar active listings are available right now.' } });

    const products = candidates.slice(0, 12);
    res.json({ success: true, data: { products } });
  } catch (error) { next(error); }
});

router.get('/catalogue/:productId/similar', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.productId)) {
      throw Object.assign(new Error('Catalogue product not found'), { statusCode: 404 });
    }
    const product = await CatalogueProduct.findOne({
      _id: req.params.productId,
      productSource: 'HUGGINGFACE',
      isDemoProduct: true,
      status: 'active'
    }).lean();
    if (!product) throw Object.assign(new Error('Catalogue product not found'), { statusCode: 404 });
    const candidates = await CatalogueProduct.find({
      _id: { $ne: product._id },
      category: product.category,
      productSource: 'HUGGINGFACE',
      isDemoProduct: true,
      status: 'active'
    }).sort({ ratingAverage: -1, reviewCount: -1 }).limit(25).lean();
    if (!candidates.length) return res.json({ success: true, data: { products: [] } });
    res.json({
      success: true,
      data: { products: candidates.slice(0, 8).map(serializeCatalogueProduct) }
    });
  } catch (error) { next(error); }
});

router.post('/chat', protect, async (req, res, next) => {
  try {
    const { messages } = req.body || {};
    if (!Array.isArray(messages) || !messages.length || messages.length > 8
      || messages.some((message) => !message || !['user', 'assistant'].includes(message.role)
        || typeof message.content !== 'string' || !message.content.trim() || message.content.length > 1200)
      || messages[messages.length - 1]?.role !== 'user') {
      throw Object.assign(new Error('Provide up to 8 valid user and assistant messages ending with a user message'), { statusCode: 400 });
    }
    const listings = await Product.find({
      status: 'active',
      college: req.user.college,
      productSource: { $ne: 'HUGGINGFACE' },
      isDemoProduct: { $ne: true }
    })
      .sort({ createdAt: -1 }).limit(30)
      .select('title category condition price location')
      .lean();
    const answer = localAssistantAnswer(messages[messages.length - 1].content, listings);
    res.json({ success: true, data: { answer: answer.slice(0, 2000) } });
  } catch (error) { next(error); }
});

module.exports = router;
