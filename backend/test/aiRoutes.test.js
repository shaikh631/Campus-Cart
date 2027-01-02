const assert = require('node:assert/strict');
const http = require('node:http');
const test = require('node:test');
const express = require('express');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const CatalogueProduct = require('../src/models/CatalogueProduct');
const Product = require('../src/models/Product');
const RecentView = require('../src/models/RecentView');
const User = require('../src/models/User');
const Wishlist = require('../src/models/Wishlist');
const aiRoutes = require('../src/routes/aiRoutes');

test('no-cost assistance authenticates seller tools and returns local marketplace results', async (t) => {
  process.env.JWT_SECRET = 'ai-route-test-secret';
  const originalFetch = global.fetch;
  const originalFind = Product.find;
  const originalCatalogueFind = CatalogueProduct.find;
  const originalRecentViewFind = RecentView.find;
  const originalWishlistFindOne = Wishlist.findOne;
  const originalUserFindById = User.findById;
  t.after(() => {
    global.fetch = originalFetch;
    Product.find = originalFind;
    CatalogueProduct.find = originalCatalogueFind;
    RecentView.find = originalRecentViewFind;
    Wishlist.findOne = originalWishlistFindOne;
    User.findById = originalUserFindById;
  });

  const userId = new mongoose.Types.ObjectId();
  User.findById = async (id) => ({ _id: id, isSuspended: false, college: 'Test College' });
  const candidates = [
    { _id: new mongoose.Types.ObjectId(), title: 'Desk lamp', description: 'Study light', category: 'Hostel Essentials', condition: 'Good', price: 250 },
    { _id: new mongoose.Types.ObjectId(), title: 'Portable speaker', description: 'Wireless audio', category: 'Electronics', condition: 'Like New', price: 800 }
  ];
  Product.find = () => ({
    populate() { return this; },
    sort() { return this; },
    limit: async () => candidates
  });
  const searchProductFind = Product.find;
  const requests = [];
  global.fetch = async (url, options) => {
    if (url.startsWith('http://127.0.0.1')) return originalFetch(url, options);
    requests.push({ url, options });
    throw new Error('No-cost assistance must not make external provider requests');
  };

  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api/v1/ai', aiRoutes);
  app.use((error, _request, response, _next) => {
    response.status(error.statusCode || 500).json({ message: error.message });
  });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const url = `http://127.0.0.1:${server.address().port}/api/v1/ai`;
  const unauthenticated = await fetch(`${url}/listing/description`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Book', category: 'Books', condition: 'Good', price: 10 })
  });
  assert.equal(unauthenticated.status, 401);

  const descriptionResponse = await fetch(`${url}/listing/description`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `token=${jwt.sign({ id: userId.toString() }, process.env.JWT_SECRET)}`
    },
    body: JSON.stringify({ title: 'Physics book', category: 'Books', condition: 'Good', price: 300 })
  });
  assert.equal(descriptionResponse.status, 200);
  assert.equal((await descriptionResponse.json()).data.description, 'Physics book in good condition. Category: Books. Asking price: ₹300.');

  Product.find = () => ({
    sort() { return this; },
    limit() { return this; },
    select() { return this; },
    lean: async () => [{ title: 'Physics textbook', price: 280, condition: 'Good' }]
  });
  const priceResponse = await fetch(`${url}/listing/price-suggestion`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `token=${jwt.sign({ id: userId.toString() }, process.env.JWT_SECRET)}`
    },
    body: JSON.stringify({ title: 'Physics textbook', category: 'Books', condition: 'Good' })
  });
  assert.equal(priceResponse.status, 200);
  const priceSuggestion = (await priceResponse.json()).data;
  assert.equal(priceSuggestion.suggestedPrice, 280);
  assert.equal(priceSuggestion.minPrice, 252);
  assert.equal(priceSuggestion.maxPrice, 308);
  assert.equal(priceSuggestion.comparableCount, 1);
  assert.match(priceSuggestion.reason, /Local estimate from the median/);

  Product.find = () => ({
    sort() { return this; },
    limit() { return this; },
    select() { return this; },
    lean: async () => []
  });
  const noPriceResponse = await fetch(`${url}/listing/price-suggestion`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `token=${jwt.sign({ id: userId.toString() }, process.env.JWT_SECRET)}`
    },
    body: JSON.stringify({ title: 'Physics textbook', category: 'Books', condition: 'Good' })
  });
  assert.equal(noPriceResponse.status, 200);
  const noPriceSuggestion = (await noPriceResponse.json()).data;
  assert.equal(noPriceSuggestion.suggestedPrice, null);
  assert.equal(noPriceSuggestion.comparableCount, 0);
  assert.match(noPriceSuggestion.reason, /not enough data/i);
  Product.find = searchProductFind;

  const searchResponse = await fetch(`${url}/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: 'music player', limit: 12 })
  });
  assert.equal(searchResponse.status, 200);
  const searchResult = await searchResponse.json();
  assert.deepEqual(searchResult.data.items.map((item) => item._id), [candidates[0]._id.toString(), candidates[1]._id.toString()]);
  assert.deepEqual(searchResult.data.expandedTerms, ['music player']);

  const catalogueCandidates = [
    { _id: new mongoose.Types.ObjectId(), productSource: 'HUGGINGFACE', isDemoProduct: true, name: 'Portable speaker', description: 'Wireless audio', category: 'Electronics & Accessories', brand: 'Aptdot', productType: 'Audio', tags: ['bluetooth'], price: '89.99', currency: 'USD' },
    { _id: new mongoose.Types.ObjectId(), productSource: 'HUGGINGFACE', isDemoProduct: true, name: 'Study lamp', description: 'Desk reading light', category: 'Home & Kitchen', brand: 'Aptdot', productType: 'Lighting', tags: ['study'], price: '39.99', currency: 'USD' }
  ];
  let catalogueQuery;
  CatalogueProduct.find = (query) => {
    catalogueQuery = query;
    if (!query.$text) {
      return {
        sort() { return this; },
        limit() { return this; },
        lean: async () => catalogueCandidates
      };
    }
    return {
      sort() { return this; },
      limit: async () => catalogueCandidates
    };
  };
  const catalogueResponse = await fetch(`${url}/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scope: 'catalogue', query: 'music player', limit: 12 })
  });
  assert.equal(catalogueResponse.status, 200);
  const catalogueResult = await catalogueResponse.json();
  assert.deepEqual(catalogueResult.data.items.map((item) => item._id), catalogueCandidates.map((item) => item._id.toString()));
  assert.equal(catalogueQuery.productSource, 'HUGGINGFACE');
  assert.equal(catalogueQuery.isDemoProduct, true);

  const recentProduct = { _id: new mongoose.Types.ObjectId(), title: 'Wireless earbuds', category: 'Electronics' };
  RecentView.find = () => ({
    sort() { return this; },
    limit() { return this; },
    populate: async () => [{ product: recentProduct }]
  });
  Wishlist.findOne = () => ({ populate: async () => ({ products: [] }) });
  const recommendationsResponse = await fetch(`${url}/recommendations?source=catalogue`, {
    headers: { Cookie: `token=${jwt.sign({ id: userId.toString() }, process.env.JWT_SECRET)}` }
  });
  assert.equal(recommendationsResponse.status, 200);
  const recommendations = await recommendationsResponse.json();
  assert.equal(recommendations.data.products[0]._id, catalogueCandidates[0]._id.toString());
  assert.equal(recommendations.data.products[0].isDemoProduct, true);
  assert.equal(catalogueQuery.productSource, 'HUGGINGFACE');
  assert.deepEqual(requests, []);

  Product.find = () => ({
    sort() { return this; },
    limit() { return this; },
    select() { return this; },
    lean: async () => [{ title: 'Physics textbook', category: 'Books', price: 280 }]
  });
  const chatResponse = await fetch(`${url}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `token=${jwt.sign({ id: userId.toString() }, process.env.JWT_SECRET)}`
    },
    body: JSON.stringify({ messages: [{ role: 'user', content: 'How do I buy this?' }] })
  });
  assert.equal(chatResponse.status, 200);
  assert.match((await chatResponse.json()).data.answer, /purchase request/i);
  assert.deepEqual(requests, []);
});
