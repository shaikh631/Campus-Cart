const assert = require('node:assert/strict');
const http = require('node:http');
const test = require('node:test');
const express = require('express');
const mongoose = require('mongoose');
const CatalogueCategory = require('../src/models/CatalogueCategory');
const CatalogueProduct = require('../src/models/CatalogueProduct');
const CatalogueVariant = require('../src/models/CatalogueVariant');
const catalogueRoutes = require('../src/routes/catalogueRoutes');

test('catalogue API returns filtered imported products and linked variants without seller actions', async (t) => {
  const originals = [
    [CatalogueProduct, 'find', CatalogueProduct.find],
    [CatalogueProduct, 'countDocuments', CatalogueProduct.countDocuments],
    [CatalogueProduct, 'distinct', CatalogueProduct.distinct],
    [CatalogueProduct, 'findOne', CatalogueProduct.findOne],
    [CatalogueCategory, 'find', CatalogueCategory.find],
    [CatalogueVariant, 'find', CatalogueVariant.find]
  ];
  t.after(() => originals.forEach(([model, name, original]) => { model[name] = original; }));

  const product = {
    _id: new mongoose.Types.ObjectId(),
    productSource: 'HUGGINGFACE',
    isDemoProduct: true,
    externalProductId: 'prod_001',
    name: 'Wireless Headphones',
    brand: 'Aptdot Sample Goods',
    category: 'Electronics & Accessories',
    price: '99.99',
    currency: 'USD',
    variants: []
  };
  const variant = {
    _id: new mongoose.Types.ObjectId(),
    sku: 'ELEC-ONE-BLK',
    stock: 3,
    price: mongoose.Types.Decimal128.fromString('99.99'),
    compareAtPrice: null,
    costPrice: null
  };
  let capturedQuery;
  CatalogueProduct.find = (query) => {
    capturedQuery = query;
    return {
      populate() { return this; },
      sort() { return this; },
      skip() { return this; },
      limit() { return this; },
      lean: async () => [product]
    };
  };
  CatalogueProduct.countDocuments = async () => 1;
  CatalogueProduct.distinct = async () => ['Aptdot Sample Goods'];
  CatalogueProduct.findOne = () => ({
    populate() { return this; },
    lean: async () => product
  });
  CatalogueCategory.find = () => ({
    sort() { return this; },
    lean: async () => [{ _id: 'category-id', name: product.category, slug: 'electronics-accessories' }]
  });
  CatalogueVariant.find = () => ({
    sort() { return this; },
    lean: async () => [variant]
  });

  const app = express();
  app.use('/api/v1/products/catalogue', catalogueRoutes);
  app.use((error, _request, response, _next) => {
    response.status(error.statusCode || 500).json({ message: error.message });
  });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/v1/products/catalogue`;

  const listingResponse = await fetch(`${baseUrl}?category=Electronics%20%26%20Accessories&brand=Aptdot%20Sample%20Goods&availability=in_stock&minPrice=50&maxPrice=200`);
  assert.equal(listingResponse.status, 200);
  const listing = await listingResponse.json();
  assert.equal(listing.data.items[0].productSource, 'HUGGINGFACE');
  assert.equal(listing.data.items[0].price, '99.99');
  assert.equal(listing.data.pagination.total, 1);
  assert.equal(capturedQuery.category, product.category);
  assert.equal(capturedQuery.brand, product.brand);
  assert.equal(capturedQuery.availability, 'in_stock');
  assert.deepEqual(capturedQuery.price, { $gte: 50, $lte: 200 });

  const categoryResponse = await fetch(`${baseUrl}/categories`);
  assert.equal(categoryResponse.status, 200);
  assert.deepEqual((await categoryResponse.json()).data.brands, ['Aptdot Sample Goods']);

  const detailResponse = await fetch(`${baseUrl}/${product._id}`);
  assert.equal(detailResponse.status, 200);
  const detail = await detailResponse.json();
  assert.equal(detail.data.product.isDemoProduct, true);
  assert.equal(detail.data.product.variants[0].sku, variant.sku);
  assert.equal(detail.data.product.variants[0].price, '99.99');
});
