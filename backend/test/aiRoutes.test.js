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

test('AI routes authenticate seller tools and semantically rerank real listing candidates', async (t) => {
  process.env.JWT_SECRET = 'ai-route-test-secret';
  const configNames = ['AI_BASE_URL', 'AI_API_KEY', 'AI_CHAT_MODEL', 'AI_EMBEDDING_MODEL', 'AI_TIMEOUT_MS'];
  const previous = Object.fromEntries(configNames.map((name) => [name, process.env[name]]));
  const originalFetch = global.fetch;
  const originalFind = Product.find;
  const originalCatalogueFind = CatalogueProduct.find;
  const originalRecentViewFind = RecentView.find;
  const originalWishlistFindOne = Wishlist.findOne;
  const originalUserFindById = User.findById;
  t.after(() => {
    configNames.forEach((name) => {
      if (previous[name] === undefined) delete process.env[name];
      else process.env[name] = previous[name];
    });
    global.fetch = originalFetch;
    Product.find = originalFind;
    CatalogueProduct.find = originalCatalogueFind;
    RecentView.find = originalRecentViewFind;
    Wishlist.findOne = originalWishlistFindOne;
    User.findById = originalUserFindById;
  });

  process.env.AI_BASE_URL = 'https://models.example/v1';
  process.env.AI_API_KEY = 'test-secret';
  process.env.AI_CHAT_MODEL = 'chat-model';
  process.env.AI_EMBEDDING_MODEL = 'embedding-model';
  process.env.AI_TIMEOUT_MS = '20000';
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
  const requests = [];
  global.fetch = async (url, options) => {
    if (url.startsWith('http://127.0.0.1')) return originalFetch(url, options);
    requests.push({ url, options });
    if (url.endsWith('/embeddings')) {
      return new Response(JSON.stringify({
        data: [
          { index: 0, embedding: [1, 0] },
          { index: 1, embedding: [0, 1] },
          { index: 2, embedding: [1, 0] }
        ]
      }), { status: 200 });
    }
    const body = JSON.parse(options.body);
    const userContent = body.messages[1].content;
    const content = userContent.includes('"query"')
      ? '{"keywords":["wireless music"]}'
      : userContent.includes('"interestCategories"')
        ? `{"productIds":["${catalogueCandidates[0]._id}"]}`
        : 'Draft listing copy from the configured model.';
    return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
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
  assert.equal((await descriptionResponse.json()).data.description, 'Draft listing copy from the configured model.');

  const searchResponse = await fetch(`${url}/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: 'music player', limit: 12 })
  });
  assert.equal(searchResponse.status, 200);
  const searchResult = await searchResponse.json();
  assert.deepEqual(searchResult.data.items.map((item) => item._id), [candidates[1]._id.toString(), candidates[0]._id.toString()]);
  assert.equal(requests.filter((request) => request.url.endsWith('/embeddings')).length, 1);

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
  assert.deepEqual(catalogueResult.data.items.map((item) => item._id), [catalogueCandidates[1]._id.toString(), catalogueCandidates[0]._id.toString()]);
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
});
