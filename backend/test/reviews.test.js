const assert = require('node:assert/strict');
const http = require('node:http');
const test = require('node:test');
const express = require('express');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Review = require('../src/models/Review');
const Transaction = require('../src/models/Transaction');
const User = require('../src/models/User');
const reviewRoutes = require('../src/routes/reviewRoutes');

test('seller reviews require a paid transaction belonging to the buyer', async (t) => {
  process.env.JWT_SECRET = 'review-test-only-secret';
  const buyerId = new mongoose.Types.ObjectId();
  const otherUserId = new mongoose.Types.ObjectId();
  const sellerId = new mongoose.Types.ObjectId();
  const transactionId = new mongoose.Types.ObjectId();
  const transactions = new Map([
    [transactionId.toString(), { _id: transactionId, buyer: buyerId, seller: sellerId, product: new mongoose.Types.ObjectId(), status: 'Pending' }]
  ]);
  const reviews = new Set();
  const originals = {
    userFindById: User.findById,
    transactionFindById: Transaction.findById,
    reviewExists: Review.exists,
    reviewCreate: Review.create
  };
  t.after(() => {
    User.findById = originals.userFindById;
    Transaction.findById = originals.transactionFindById;
    Review.exists = originals.reviewExists;
    Review.create = originals.reviewCreate;
  });

  User.findById = async (id) => ({ _id: id, isSuspended: false });
  Transaction.findById = async (id) => transactions.get(id.toString()) || null;
  Review.exists = async ({ transaction }) => reviews.has(transaction.toString());
  Review.create = async (record) => {
    reviews.add(record.transaction.toString());
    return { _id: new mongoose.Types.ObjectId(), ...record };
  };

  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api/v1/reviews', reviewRoutes);
  app.use((error, _request, response, _next) => {
    response.status(error.statusCode || 500).json({ message: error.message });
  });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const url = `http://127.0.0.1:${server.address().port}/api/v1/reviews`;
  const request = (userId, body) => fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: `token=${jwt.sign({ id: userId.toString() }, process.env.JWT_SECRET)}`
    },
    body: JSON.stringify(body)
  });
  const review = { transactionId: transactionId.toString(), rating: 5, comment: 'Great seller' };

  assert.equal((await request(buyerId, { ...review, rating: 6 })).status, 400);
  assert.equal((await request(otherUserId, review)).status, 403);
  assert.equal((await request(buyerId, review)).status, 409);

  transactions.get(transactionId.toString()).status = 'Paid';
  const created = await request(buyerId, review);
  assert.equal(created.status, 201);
  assert.equal((await created.json()).data.review.rating, 5);
  assert.equal((await request(buyerId, review)).status, 409);
});
