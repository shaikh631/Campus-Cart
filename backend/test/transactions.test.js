const assert = require('node:assert/strict');
const http = require('node:http');
const test = require('node:test');
const express = require('express');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const CatalogueProduct = require('../src/models/CatalogueProduct');
const Product = require('../src/models/Product');
const Transaction = require('../src/models/Transaction');
const User = require('../src/models/User');
const Notification = require('../src/models/Notification');
const userRoutes = require('../src/routes/userRoutes');
const transactionRoutes = require('../src/routes/transactionRoutes');

test('manual payment preferences and transaction routes enforce payment rules', async (t) => {
  process.env.JWT_SECRET = 'payment-test-only-secret';
  const ids = {
    buyer: new mongoose.Types.ObjectId(),
    seller: new mongoose.Types.ObjectId(),
    otherSeller: new mongoose.Types.ObjectId(),
    otherBuyer: new mongoose.Types.ObjectId()
  };
  const users = new Map([
    [ids.buyer.toString(), { _id: ids.buyer, isSuspended: false }],
    [ids.seller.toString(), {
      _id: ids.seller,
      isSuspended: false,
      upiId: '',
      paymentPreferences: { upiEnabled: false, cashOnPickupEnabled: false },
      async save() { return this; }
    }],
    [ids.otherSeller.toString(), {
      _id: ids.otherSeller,
      isSuspended: false,
      upiId: '',
      paymentPreferences: { upiEnabled: false, cashOnPickupEnabled: true },
      async save() { return this; }
    }],
    [ids.otherBuyer.toString(), { _id: ids.otherBuyer, isSuspended: false }]
  ]);
  const products = new Map();
  const addProduct = (sellerId, price) => {
    const product = {
      _id: new mongoose.Types.ObjectId(),
      seller: {
        _id: sellerId,
        upiId: users.get(sellerId.toString()).upiId,
        paymentPreferences: users.get(sellerId.toString()).paymentPreferences
      },
      price,
      status: 'active'
    };
    products.set(product._id.toString(), product);
    return product;
  };
  const upiProduct = addProduct(ids.seller, 500);
  const ownProduct = addProduct(ids.buyer, 250);
  const cashProduct = addProduct(ids.otherSeller, 100);
  const rejectProduct = addProduct(ids.otherSeller, 150);
  const freeProduct = addProduct(ids.otherSeller, 0);
  const demoProduct = addProduct(ids.otherSeller, 99);
  demoProduct.productSource = 'HUGGINGFACE';
  demoProduct.isDemoProduct = true;
  const transactions = [];
  const notifications = [];

  const originals = {
    userFindById: User.findById,
    catalogueProductExists: CatalogueProduct.exists,
    productFindById: Product.findById,
    productUpdateOne: Product.updateOne,
    transactionCreate: Transaction.create,
    transactionFind: Transaction.find,
    transactionFindById: Transaction.findById,
    transactionFindOne: Transaction.findOne,
    transactionFindOneAndUpdate: Transaction.findOneAndUpdate,
    notificationCreate: Notification.create
  };
  t.after(() => {
    User.findById = originals.userFindById;
    CatalogueProduct.exists = originals.catalogueProductExists;
    Product.findById = originals.productFindById;
    Product.updateOne = originals.productUpdateOne;
    Transaction.create = originals.transactionCreate;
    Transaction.find = originals.transactionFind;
    Transaction.findById = originals.transactionFindById;
    Transaction.findOne = originals.transactionFindOne;
    Transaction.findOneAndUpdate = originals.transactionFindOneAndUpdate;
    Notification.create = originals.notificationCreate;
  });

  User.findById = async (id) => users.get(id.toString()) || null;
  CatalogueProduct.exists = async () => null;
  Product.findById = (id) => ({
    populate: async () => {
      const product = products.get(id.toString());
      const seller = product && users.get(product.seller._id.toString());
      if (seller) {
        product.seller.upiId = seller.upiId;
        product.seller.paymentPreferences = seller.paymentPreferences;
      }
      return product || null;
    }
  });
  Product.updateOne = async (filter, update) => {
    const product = products.get(filter._id.toString());
    if (!product || product.status !== filter.status) return { modifiedCount: 0 };
    Object.assign(product, update.$set);
    return { modifiedCount: 1 };
  };
  Transaction.findOne = async ({ product, active }) => transactions.find((item) =>
    item.product.equals(product) && item.active === active) || null;
  Transaction.create = async (fields) => {
    if (transactions.some((item) => item.product.equals(fields.product) && item.active)) {
      throw Object.assign(new Error('duplicate key'), { code: 11000 });
    }
    const transaction = {
      _id: new mongoose.Types.ObjectId(),
      ...fields,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    transactions.push(transaction);
    return transaction;
  };
  Transaction.find = (query) => {
    const owners = query.$or.map((entry) => entry.buyer || entry.seller);
    const result = transactions.filter((item) => owners.some((owner) =>
      item.buyer.equals(owner) || item.seller.equals(owner)));
    const chain = {
      populate() { return this; },
      sort() { return this; },
      limit: async () => result
    };
    return chain;
  };
  Transaction.findById = async (id) => transactions.find((item) => item._id.toString() === id.toString()) || null;
  Transaction.findOneAndUpdate = async (filter, update) => {
    const transaction = transactions.find((item) =>
      item._id.equals(filter._id) && item.status === filter.status);
    if (!transaction) return null;
    Object.assign(transaction, update.$set, { updatedAt: new Date() });
    return transaction;
  };
  Notification.create = async (record) => {
    notifications.push(record);
    return record;
  };

  const app = express();
  app.use(express.json());
  app.use(cookieParser());
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/transactions', transactionRoutes);
  app.use((error, _request, response, _next) => {
    response.status(error.statusCode || 500).json({ message: error.message });
  });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
  const request = (path, method, userId, body) => fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(userId && { Cookie: `token=${jwt.sign({ id: userId.toString() }, process.env.JWT_SECRET)}` })
    },
    ...(body && { body: JSON.stringify(body) })
  });

  assert.equal((await request('/transactions', 'GET')).status, 401);
  assert.equal((await request('/users/payment-preferences', 'PATCH', ids.seller, {
    upiId: 'not-an-upi-id',
    upiEnabled: true,
    cashOnPickupEnabled: false
  })).status, 400);
  assert.equal((await request('/users/payment-preferences', 'PATCH', ids.seller, {
    upiId: 'seller@upi',
    paymentPreferences: { upiEnabled: 'true', cashOnPickupEnabled: false }
  })).status, 400);
  const preferenceResponse = await request('/users/payment-preferences', 'PATCH', ids.seller, {
    upiId: 'seller@upi',
    upiEnabled: true,
    cashOnPickupEnabled: false
  });
  assert.equal(preferenceResponse.status, 200);
  assert.equal(users.get(ids.seller.toString()).upiId, 'seller@upi');
  const nestedPreferenceResponse = await request('/users/payment-preferences', 'PATCH', ids.seller, {
    upiId: 'seller@upi',
    paymentPreferences: { upiEnabled: true, cashOnPickupEnabled: false }
  });
  assert.equal(nestedPreferenceResponse.status, 200);
  assert.deepEqual((await nestedPreferenceResponse.json()).data.paymentPreferences, {
    upiEnabled: true,
    cashOnPickupEnabled: false
  });

  assert.equal((await request('/transactions', 'POST')).status, 401);
  assert.equal((await request('/transactions', 'POST', ids.buyer, {
    productId: ownProduct._id.toString(),
    paymentMethod: 'cash_on_pickup'
  })).status, 403);
  assert.equal((await request('/transactions', 'POST', ids.buyer, {
    productId: demoProduct._id.toString(),
    paymentMethod: 'cash_on_pickup'
  })).status, 409);

  const createdResponse = await request('/transactions', 'POST', ids.buyer, {
    productId: upiProduct._id.toString(),
    paymentMethod: 'upi',
    amount: 1
  });
  assert.equal(createdResponse.status, 201);
  const created = (await createdResponse.json()).data.transaction;
  assert.equal(created.amount, 500);
  assert.equal(created.status, 'Pending');
  assert.equal(created.provider, 'manual');
  assert.equal(created.sellerUpiId, 'seller@upi');
  assert.match(created.paymentInstructions, /not verify UPI payments automatically/);
  assert.equal(notifications.length, 1);
  assert.equal(notifications[0].user, ids.seller);
  assert.equal(notifications[0].type, 'purchase_request');

  const duplicateResponse = await request('/transactions', 'POST', ids.buyer, {
    productId: upiProduct._id.toString(),
    paymentMethod: 'upi'
  });
  assert.equal(duplicateResponse.status, 200);
  assert.equal((await duplicateResponse.json()).data.transaction._id, created._id);

  const approvalResponse = await request(`/transactions/${created._id}/status`, 'PATCH', ids.seller, { status: 'Approved' });
  assert.equal(approvalResponse.status, 200);
  assert.equal((await approvalResponse.json()).data.transaction.status, 'Approved');
  assert.equal(notifications.length, 2);
  assert.equal(notifications[1].user, ids.buyer);
  assert.equal((await request(`/transactions/${created._id}/status`, 'PATCH', ids.buyer, { status: 'Approved' })).status, 403);
  assert.equal((await request(`/transactions/${created._id}/status`, 'PATCH', ids.buyer, { status: 'Paid' })).status, 403);
  const paidResponse = await request(`/transactions/${created._id}/status`, 'PATCH', ids.seller, { status: 'Paid' });
  assert.equal(paidResponse.status, 200);
  assert.equal(upiProduct.status, 'sold');
  assert.equal((await paidResponse.json()).data.transaction.status, 'Paid');
  const disputeResponse = await request(`/transactions/${created._id}/status`, 'PATCH', ids.buyer, { status: 'Disputed' });
  assert.equal(disputeResponse.status, 200);
  assert.equal((await disputeResponse.json()).data.transaction.status, 'Disputed');

  assert.equal((await request('/transactions', 'POST', ids.buyer, {
    productId: cashProduct._id.toString(),
    paymentMethod: 'upi'
  })).status, 409);
  const cashResponse = await request('/transactions', 'POST', ids.buyer, {
    productId: cashProduct._id.toString(),
    paymentMethod: 'cash_on_pickup'
  });
  assert.equal(cashResponse.status, 201);
  const cashTransaction = (await cashResponse.json()).data.transaction;
  assert.equal(cashTransaction.paymentMethod, 'cash_on_pickup');
  assert.equal((await request('/transactions', 'POST', ids.otherBuyer, {
    productId: cashProduct._id.toString(),
    paymentMethod: 'cash_on_pickup'
  })).status, 409);
  const cancelledResponse = await request(`/transactions/${cashTransaction._id}/status`, 'PATCH', ids.buyer, {
    status: 'Cancelled'
  });
  assert.equal(cancelledResponse.status, 200);
  assert.equal((await cancelledResponse.json()).data.transaction.status, 'Cancelled');
  const retryAfterCancel = await request('/transactions', 'POST', ids.otherBuyer, {
    productId: cashProduct._id.toString(),
    paymentMethod: 'cash_on_pickup'
  });
  assert.equal(retryAfterCancel.status, 201);
  const rejectRequest = await request('/transactions', 'POST', ids.buyer, {
    productId: rejectProduct._id.toString(),
    paymentMethod: 'cash_on_pickup'
  });
  assert.equal(rejectRequest.status, 201);
  const rejectedTransaction = (await rejectRequest.json()).data.transaction;
  assert.equal((await request(`/transactions/${rejectedTransaction._id}/status`, 'PATCH', ids.otherSeller, { status: 'Rejected' })).status, 200);
  assert.equal((await request('/transactions', 'POST', ids.otherBuyer, {
    productId: rejectProduct._id.toString(),
    paymentMethod: 'cash_on_pickup'
  })).status, 201);
  assert.equal((await request('/transactions', 'POST', ids.buyer, {
    productId: freeProduct._id.toString(),
    paymentMethod: 'cash_on_pickup'
  })).status, 400);

  const historyResponse = await request('/transactions', 'GET', ids.buyer);
  assert.equal(historyResponse.status, 200);
  assert.equal((await historyResponse.json()).data.transactions.length, 3);
  const sellerHistoryResponse = await request('/transactions', 'GET', ids.otherSeller);
  assert.equal(sellerHistoryResponse.status, 200);
  assert.equal((await sellerHistoryResponse.json()).data.transactions.length, 4);
});
