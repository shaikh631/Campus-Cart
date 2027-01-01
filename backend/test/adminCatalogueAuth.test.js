const assert = require('node:assert/strict');
const http = require('node:http');
const test = require('node:test');
const express = require('express');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Product = require('../src/models/Product');
const User = require('../src/models/User');
const adminRoutes = require('../src/routes/adminRoutes');

test('Hugging Face import status is restricted to administrators', async (t) => {
  process.env.JWT_SECRET = 'catalogue-admin-test-secret';
  const originalFindById = User.findById;
  t.after(() => { User.findById = originalFindById; });
  const regularUser = { _id: new mongoose.Types.ObjectId(), role: 'student', isSuspended: false };
  User.findById = async (id) => id.toString() === regularUser._id.toString()
    ? regularUser
    : { _id: id, role: 'admin', isSuspended: false };

  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api/v1/admin', adminRoutes);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}/api/v1/admin/import/status`;
  const unauthenticated = await fetch(url);
  assert.equal(unauthenticated.status, 401);
  const forbidden = await fetch(url, {
    headers: { Cookie: `token=${jwt.sign({ id: regularUser._id.toString() }, process.env.JWT_SECRET)}` }
  });
  assert.equal(forbidden.status, 403);
  const imageStatusUnauthenticated = await fetch(url.replace('/import/status', '/images/status'));
  assert.equal(imageStatusUnauthenticated.status, 401);
  const imageStatusForbidden = await fetch(url.replace('/import/status', '/images/status'), {
    headers: { Cookie: `token=${jwt.sign({ id: regularUser._id.toString() }, process.env.JWT_SECRET)}` }
  });
  assert.equal(imageStatusForbidden.status, 403);
  const imageSyncForbidden = await fetch(url.replace('/import/status', '/images/sync'), {
    method: 'POST',
    headers: { Cookie: `token=${jwt.sign({ id: regularUser._id.toString() }, process.env.JWT_SECRET)}` }
  });
  assert.equal(imageSyncForbidden.status, 403);

  const originalProductFindById = Product.findById;
  const featuredProduct = {
    _id: new mongoose.Types.ObjectId(),
    productSource: 'STUDENT',
    isDemoProduct: false,
    status: 'active',
    isFeatured: false,
    featuredAt: null,
    async save() {}
  };
  Product.findById = async () => featuredProduct;
  t.after(() => { Product.findById = originalProductFindById; });
  const adminId = new mongoose.Types.ObjectId();
  const featuredResponse = await fetch(url.replace('/import/status', `/products/${featuredProduct._id}/featured`), {
    method: 'PATCH',
    headers: {
      Cookie: `token=${jwt.sign({ id: adminId.toString() }, process.env.JWT_SECRET)}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ isFeatured: true })
  });
  assert.equal(featuredResponse.status, 200);
  assert.equal(featuredProduct.isFeatured, true);
  assert.ok(featuredProduct.featuredAt instanceof Date);
});
