const assert = require('node:assert/strict');
const test = require('node:test');
const Product = require('../src/models/Product');
const products = require('../src/controllers/productController');

test('catalog rejects invalid pagination, filters, price ranges, and sorting', async () => {
  const invalidQueries = [
    { page: '0' },
    { limit: '51' },
    { category: 'not-a-category' },
    { condition: 'unknown' },
    { featured: 'sometimes' },
    { minPrice: '-1' },
    { minPrice: '50', maxPrice: '10' },
    { sort: '__proto__' },
    { sort: 'relevance' }
  ];

  for (const query of invalidQueries) {
    let responseSent = false;
    let receivedError;
    await products.list({
      query,
    }, {
      json() { responseSent = true; }
    }, (error) => { receivedError = error; });

    assert.equal(responseSent, false, `query should be rejected: ${JSON.stringify(query)}`);
    assert.equal(receivedError?.statusCode, 400, `query should return 400: ${JSON.stringify(query)}`);
  }
});

test('catalog escapes college filters and allows the expanded category set', async (t) => {
  const originalFind = Product.find;
  const originalCountDocuments = Product.countDocuments;
  let capturedQuery;
  let capturedSort;
  Product.find = (query) => {
    capturedQuery = query;
    return {
      populate() { return this; },
      sort(value) { capturedSort = value; return this; },
      skip() { return this; },
      limit: async () => []
    };
  };
  Product.countDocuments = async () => 0;
  t.after(() => {
    Product.find = originalFind;
    Product.countDocuments = originalCountDocuments;
  });

  let result;
  let receivedError;
  await products.list({
    query: { category: 'Notes', college: 'A.*', minPrice: '0', maxPrice: '100', search: 'book', sort: 'relevance' }
  }, {
    json(value) { result = value; }
  }, (error) => { receivedError = error; });

  assert.equal(receivedError, undefined);
  assert.equal(result.success, true);
  assert.equal(capturedQuery.category, 'Notes');
  assert.deepEqual(capturedQuery.productSource, { $ne: 'HUGGINGFACE' });
  assert.deepEqual(capturedQuery.isDemoProduct, { $ne: true });
  assert.deepEqual(capturedQuery.$text, { $search: 'book' });
  assert.equal(capturedQuery.college.test('A.* college'), true);
  assert.equal(capturedQuery.college.test('Axx college'), false);
  assert.deepEqual(capturedQuery.price, { $gte: 0, $lte: 100 });
  assert.deepEqual(capturedSort, { score: { $meta: 'textScore' }, createdAt: -1 });
});

test('featured catalog filter only returns real student listings marked by an administrator', async (t) => {
  const originalFind = Product.find;
  const originalCountDocuments = Product.countDocuments;
  let capturedQuery;
  Product.find = (query) => {
    capturedQuery = query;
    return {
      populate() { return this; },
      sort() { return this; },
      skip() { return this; },
      limit: async () => []
    };
  };
  Product.countDocuments = async () => 0;
  t.after(() => {
    Product.find = originalFind;
    Product.countDocuments = originalCountDocuments;
  });

  let receivedError;
  await products.list({ query: { featured: 'true' } }, { json() {} }, (error) => { receivedError = error; });
  assert.equal(receivedError, undefined);
  assert.equal(capturedQuery.isFeatured, true);
  assert.deepEqual(capturedQuery.productSource, { $ne: 'HUGGINGFACE' });
  assert.deepEqual(capturedQuery.isDemoProduct, { $ne: true });
});
