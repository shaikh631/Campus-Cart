const CatalogueProduct = require('../models/CatalogueProduct');

const buildCatalogueSearch = (params, searchTerms) => {
  const page = Number(params.page || 1);
  const limit = Number(params.limit || 12);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw Object.assign(new Error('Page must be a positive integer and limit must be between 1 and 50'), { statusCode: 400 });
  }

  const query = { productSource: 'HUGGINGFACE', isDemoProduct: true, status: 'active' };
  if (params.category) {
    if (typeof params.category !== 'string' || params.category.length > 100) {
      throw Object.assign(new Error('Invalid catalogue category filter'), { statusCode: 400 });
    }
    query.category = params.category;
  }
  if (params.brand) {
    if (typeof params.brand !== 'string' || params.brand.trim().length > 100) {
      throw Object.assign(new Error('Brand filter must be 100 characters or fewer'), { statusCode: 400 });
    }
    query.brand = params.brand.trim();
  }
  if (params.availability) {
    if (!['in_stock', 'out_of_stock', 'preorder', 'backorder'].includes(params.availability)) {
      throw Object.assign(new Error('Invalid availability filter'), { statusCode: 400 });
    }
    query.availability = params.availability;
  }
  const minimumRating = params.minRating === undefined || params.minRating === '' ? undefined : Number(params.minRating);
  if (minimumRating !== undefined && (!Number.isFinite(minimumRating) || minimumRating < 0 || minimumRating > 5)) {
    throw Object.assign(new Error('Minimum rating must be between 0 and 5'), { statusCode: 400 });
  }
  if (minimumRating !== undefined) query.ratingAverage = { $gte: minimumRating };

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
    rating_desc: { ratingAverage: -1, reviewCount: -1 },
    name_asc: { name: 1 },
    relevance: { score: { $meta: 'textScore' }, ratingAverage: -1 }
  };
  const sortKey = params.sort || (searchTerms !== undefined ? 'relevance' : 'newest');
  if (!Object.hasOwn(sorts, sortKey) || (sortKey === 'relevance' && !query.$text)) {
    throw Object.assign(new Error('Invalid catalogue sort option'), { statusCode: 400 });
  }

  return { query, page, limit, sort: sorts[sortKey] };
};

const catalogueSearchOptions = async () => {
  const brands = await CatalogueProduct.distinct('brand', {
    status: 'active',
    productSource: 'HUGGINGFACE',
    isDemoProduct: true,
    brand: { $ne: '' }
  });
  return { brands: brands.sort() };
};

module.exports = { buildCatalogueSearch, catalogueSearchOptions };
