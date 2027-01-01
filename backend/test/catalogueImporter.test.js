const assert = require('node:assert/strict');
const test = require('node:test');
const mongoose = require('mongoose');
const CatalogueCategory = require('../src/models/CatalogueCategory');
const CatalogueImport = require('../src/models/CatalogueImport');
const CatalogueProduct = require('../src/models/CatalogueProduct');
const CatalogueVariant = require('../src/models/CatalogueVariant');
const sourceFixture = require('../test-fixtures/catalogueDataset');
const { importNow } = require('../src/services/catalogueImporter');

test('imports catalogue products and variants idempotently and retries failed product IDs', async (t) => {
  const methods = [
    [CatalogueImport, 'findOne'], [CatalogueImport, 'findOneAndUpdate'], [CatalogueImport, 'updateOne'],
    [CatalogueCategory, 'bulkWrite'], [CatalogueCategory, 'find'], [CatalogueCategory, 'countDocuments'],
    [CatalogueProduct, 'findOneAndUpdate'], [CatalogueProduct, 'updateOne'], [CatalogueProduct, 'countDocuments'],
    [CatalogueVariant, 'bulkWrite'], [CatalogueVariant, 'find'], [CatalogueVariant, 'countDocuments']
  ];
  const originals = methods.map(([model, name]) => [model, name, model[name]]);
  const originalFetch = global.fetch;
  const previousRevision = process.env.HUGGINGFACE_DATASET_REVISION;
  t.after(() => {
    originals.forEach(([model, name, original]) => { model[name] = original; });
    global.fetch = originalFetch;
    if (previousRevision === undefined) delete process.env.HUGGINGFACE_DATASET_REVISION;
    else process.env.HUGGINGFACE_DATASET_REVISION = previousRevision;
  });

  process.env.HUGGINGFACE_DATASET_REVISION = 'd'.repeat(40);
  global.fetch = async () => new Response(JSON.stringify(sourceFixture), { status: 200 });

  let state = null;
  let failSecondProductOnce = true;
  const categories = new Map();
  const products = new Map();
  const variants = new Map();
  CatalogueImport.findOne = () => ({ lean: async () => state && { ...state, failedProductIds: [...state.failedProductIds], failures: [...state.failures] } });
  CatalogueImport.findOneAndUpdate = async (_filter, update) => {
    state ||= { _id: new mongoose.Types.ObjectId(), datasetId: 'aptdot/ecommerce-product-catalog' };
    Object.assign(state, update.$set);
    state.failedProductIds ||= [];
    state.failures ||= [];
    return state;
  };
  CatalogueImport.updateOne = async (_filter, update) => {
    Object.assign(state, update.$set);
    return { modifiedCount: 1 };
  };
  CatalogueCategory.bulkWrite = async (operations) => {
    operations.forEach(({ updateOne }) => {
      const { slug } = updateOne.filter;
      const category = categories.get(slug) || { _id: new mongoose.Types.ObjectId() };
      Object.assign(category, updateOne.update.$set);
      categories.set(slug, category);
    });
    return { upsertedCount: 0 };
  };
  CatalogueCategory.find = async ({ slug }) => [...categories.values()].filter((category) => slug.$in.includes(category.slug));
  CatalogueCategory.countDocuments = async () => categories.size;
  CatalogueProduct.findOneAndUpdate = async (filter, update) => {
    if (filter.externalProductId === 'prod_002' && failSecondProductOnce) {
      failSecondProductOnce = false;
      throw new Error('temporary database write failure');
    }
    const isNew = !products.has(filter.externalProductId);
    const product = products.get(filter.externalProductId) || { _id: new mongoose.Types.ObjectId(), variants: [] };
    Object.assign(product, update.$set);
    if (isNew) Object.assign(product, update.$setOnInsert || {});
    products.set(filter.externalProductId, product);
    return product;
  };
  CatalogueProduct.updateOne = async ({ _id }, update) => {
    const product = [...products.values()].find((item) => item._id.equals(_id));
    if (product) Object.assign(product, update.$set);
    return { modifiedCount: product ? 1 : 0 };
  };
  CatalogueProduct.countDocuments = async () => products.size;
  CatalogueVariant.bulkWrite = async (operations) => {
    operations.forEach(({ updateOne }) => {
      const { externalVariantId } = updateOne.filter;
      const variant = variants.get(externalVariantId) || { _id: new mongoose.Types.ObjectId() };
      Object.assign(variant, updateOne.update.$set, updateOne.update.$setOnInsert || {});
      variants.set(externalVariantId, variant);
    });
    return { upsertedCount: 0 };
  };
  CatalogueVariant.find = (filter) => ({
    select: async () => [...variants.values()].filter((variant) =>
      variant.externalProductId === filter.externalProductId && filter.sku.$in.includes(variant.sku))
  });
  CatalogueVariant.countDocuments = async () => variants.size;

  const first = await importNow();
  assert.equal(first.status, 'failed');
  assert.deepEqual(first.failedProductIds, ['prod_002'], JSON.stringify(first.failures));
  assert.equal(first.importedProducts, 1);
  assert.equal(first.importedVariantsTotal, 1);
  assert.equal(first.failures[0].message, 'temporary database write failure');

  const retried = await importNow({ retryOnly: true });
  assert.equal(retried.status, 'completed');
  assert.equal(retried.productsProcessed, 1);
  assert.equal(retried.skippedProducts, 1);
  assert.equal(retried.importedProducts, 2);
  assert.equal(retried.importedVariantsTotal, 3);
  assert.equal(retried.successfullyImportedProducts, 1);

  products.get('prod_001').imageUrl = 'https://res.cloudinary.com/campus-cart/image/upload/catalogue.jpg';
  const reimported = await importNow();
  assert.equal(reimported.status, 'completed');
  assert.equal(reimported.importedProducts, 2);
  assert.equal(reimported.importedVariantsTotal, 3);
  assert.equal(categories.size, 1);
  assert.equal(products.get('prod_001').productSource, 'HUGGINGFACE');
  assert.equal(products.get('prod_001').isDemoProduct, true);
  assert.equal(products.get('prod_001').imageUrl, 'https://res.cloudinary.com/campus-cart/image/upload/catalogue.jpg');
  assert.equal(products.get('prod_001').variants.length, 1);
  assert.equal(variants.get('var_002_blue').product.equals(products.get('prod_002')._id), true);
});
