const assert = require('node:assert/strict');
const http = require('node:http');
const test = require('node:test');
const express = require('express');
const Product = require('../src/models/Product');
const productRoutes = require('../src/routes/productRoutes');

test('new sellers feed returns only safe public seller data and active-listing context', async (t) => {
  const originalAggregate = Product.aggregate;
  let pipeline;
  const seller = {
    _id: 'seller-id',
    name: 'Student Seller',
    college: 'Campus University',
    profileImage: '',
    joinedAt: new Date('2026-01-01T00:00:00Z'),
    listingCount: 2,
    latestListing: { _id: 'listing-id', title: 'Used notebook', images: [], category: 'Books and Study Materials', price: 100 }
  };
  Product.aggregate = async (value) => {
    pipeline = value;
    return [seller];
  };
  t.after(() => { Product.aggregate = originalAggregate; });

  const app = express();
  app.use('/api/v1/products', productRoutes);
  app.use((error, _request, response, _next) => {
    response.status(error.statusCode || 500).json({ success: false, message: error.message });
  });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/v1/products/new-sellers?limit=4`);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.deepEqual(result.data.sellers, [{
    ...seller,
    joinedAt: seller.joinedAt.toISOString()
  }]);
  assert.equal(pipeline.some((stage) => stage.$match?.status === 'active'), true);
  assert.equal(pipeline.some((stage) => stage.$limit === 4), true);
  assert.equal(JSON.stringify(pipeline).includes('email'), false);

  const invalid = await fetch(`http://127.0.0.1:${server.address().port}/api/v1/products/new-sellers?limit=13`);
  assert.equal(invalid.status, 400);
});
