const assert = require('node:assert/strict');
const test = require('node:test');
const { buildCatalogueSearch } = require('../src/services/catalogueSearch');

test('builds catalogue category, brand, availability, rating and price filters', () => {
  const search = buildCatalogueSearch({
    category: 'Electronics & Accessories',
    brand: 'Aptdot Sample Goods',
    availability: 'in_stock',
    minRating: '4',
    minPrice: '50',
    maxPrice: '200',
    page: '2',
    limit: '10',
    sort: 'price_asc'
  });
  assert.equal(search.page, 2);
  assert.equal(search.limit, 10);
  assert.equal(search.query.productSource, 'HUGGINGFACE');
  assert.equal(search.query.isDemoProduct, true);
  assert.equal(search.query.status, 'active');
  assert.equal(search.query.category, 'Electronics & Accessories');
  assert.equal(search.query.brand, 'Aptdot Sample Goods');
  assert.equal(search.query.availability, 'in_stock');
  assert.deepEqual(search.query.ratingAverage, { $gte: 4 });
  assert.deepEqual(search.query.price, { $gte: 50, $lte: 200 });
  assert.deepEqual(search.sort, { price: 1, createdAt: -1 });
});

test('rejects invalid catalogue filters and relevance sorting without a text query', () => {
  for (const params of [
    { availability: 'available' },
    { minRating: '5.1' },
    { minPrice: '200', maxPrice: '10' },
    { page: '0' },
    { sort: 'relevance' }
  ]) {
    assert.throws(() => buildCatalogueSearch(params), { statusCode: 400 });
  }
});
