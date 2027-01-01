const Product = require('../models/Product');

const buildProductSearch = (params, searchTerms) => {
  const page = Number(params.page || 1);
  const limit = Number(params.limit || 12);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw Object.assign(new Error('Page must be a positive integer and limit must be between 1 and 50'), { statusCode: 400 });
  }

  const query = {
    status: 'active',
    productSource: { $ne: 'HUGGINGFACE' },
    isDemoProduct: { $ne: true }
  };
  const categories = Product.schema.path('category').enumValues;
  const conditions = Product.schema.path('condition').enumValues;
  if (params.category) {
    if (typeof params.category !== 'string' || !categories.includes(params.category)) {
      throw Object.assign(new Error('Invalid category filter'), { statusCode: 400 });
    }
    query.category = params.category;
  }
  if (params.condition) {
    if (typeof params.condition !== 'string' || !conditions.includes(params.condition)) {
      throw Object.assign(new Error('Invalid condition filter'), { statusCode: 400 });
    }
    query.condition = params.condition;
  }
  if (params.featured !== undefined) {
    if (!['true', 'false'].includes(params.featured)) {
      throw Object.assign(new Error('Featured filter must be true or false'), { statusCode: 400 });
    }
    if (params.featured === 'true') query.isFeatured = true;
  }
  if (params.college) {
    if (typeof params.college !== 'string' || params.college.length > 100) {
      throw Object.assign(new Error('College filter must be 100 characters or fewer'), { statusCode: 400 });
    }
    const escapedCollege = params.college.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    query.college = new RegExp(escapedCollege, 'i');
  }

  const minimum = params.minPrice === undefined || params.minPrice === '' ? undefined : Number(params.minPrice);
  const maximum = params.maxPrice === undefined || params.maxPrice === '' ? undefined : Number(params.maxPrice);
  if ((minimum !== undefined && (!Number.isFinite(minimum) || minimum < 0))
    || (maximum !== undefined && (!Number.isFinite(maximum) || maximum < 0))
    || (minimum !== undefined && maximum !== undefined && minimum > maximum)) {
    throw Object.assign(new Error('Enter a valid non-negative price range'), { statusCode: 400 });
  }
  if (minimum !== undefined || maximum !== undefined) {
    query.price = {};
    if (minimum !== undefined) query.price.$gte = minimum;
    if (maximum !== undefined) query.price.$lte = maximum;
  }

  const search = searchTerms === undefined ? params.search : searchTerms;
  if (search !== undefined && search !== '') {
    if (typeof search !== 'string' || search.trim().length > 700) {
      throw Object.assign(new Error('Search must be 700 characters or fewer'), { statusCode: 400 });
    }
    query.$text = { $search: search.trim() };
  }

  const sorts = {
    newest: { createdAt: -1 },
    price_asc: { price: 1, createdAt: -1 },
    price_desc: { price: -1, createdAt: -1 },
    relevance: { score: { $meta: 'textScore' }, createdAt: -1 }
  };
  const sortKey = params.sort || (searchTerms !== undefined ? 'relevance' : 'newest');
  if (!Object.hasOwn(sorts, sortKey) || (sortKey === 'relevance' && !query.$text)) {
    throw Object.assign(new Error('Invalid sort option'), { statusCode: 400 });
  }

  return { query, page, limit, sort: sorts[sortKey] };
};

module.exports = { buildProductSearch };
