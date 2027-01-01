const assert = require('node:assert/strict');
const test = require('node:test');
const sourceFixture = require('../test-fixtures/catalogueDataset');
const { DEFAULT_DATASET_REVISION, datasetUrl, fetchDataset, validateDataset } = require('../src/services/catalogueDataset');
const { mapProduct, mapVariant } = require('../src/services/catalogueImporter');

test('validates product, category and both nested and flat variant counts', () => {
  const parsed = validateDataset(sourceFixture);
  assert.deepEqual(parsed.counts, { products: 2, variants: 3, flatVariants: 3, categories: 1 });
  assert.equal(parsed.flatRowsBySku.get('ELEC-TWO-BLU').option1_value, 'Blue');

  const mismatch = structuredClone(sourceFixture);
  mismatch.metadata.total_variants += 1;
  assert.throws(() => validateDataset(mismatch), /record counts do not match metadata/);

  const duplicate = structuredClone(sourceFixture);
  duplicate.products[1].sku = duplicate.products[0].sku;
  assert.throws(() => validateDataset(duplicate), /product SKUs values must be non-empty and unique/);
});

test('maps dataset attributes, exact decimal prices and real source image values only', () => {
  const parsed = validateDataset(sourceFixture);
  const product = sourceFixture.products[0];
  const category = { _id: 'category-id' };
  const mappedProduct = mapProduct(product, category, DEFAULT_DATASET_REVISION);
  assert.equal(mappedProduct.productSource, 'HUGGINGFACE');
  assert.equal(mappedProduct.isDemoProduct, true);
  assert.equal(mappedProduct.externalProductId, 'prod_001');
  assert.equal(mappedProduct.sku, product.sku);
  assert.equal(mappedProduct.price.toString(), '99.99');
  assert.deepEqual(mappedProduct.dimensions, product.dimensions);
  assert.deepEqual(mappedProduct.options, product.options);
  assert.equal(mappedProduct.categoryRef, category._id);
  assert.equal(mappedProduct.imageUrl, '');

  const mappedVariant = mapVariant(
    product.variants[0],
    parsed.flatRowsBySku.get(product.variants[0].sku),
    product,
    'product-id',
    DEFAULT_DATASET_REVISION
  );
  assert.equal(mappedVariant.product, 'product-id');
  assert.equal(mappedVariant.externalVariantId, 'var_001_black');
  assert.equal(mappedVariant.sku, 'ELEC-ONE-BLK');
  assert.equal(mappedVariant.price.toString(), '99.99');
  assert.equal(mappedVariant.stock, 3);
  assert.equal(mappedVariant.option1Value, 'Black');
  assert.equal(mappedVariant.productSource, 'HUGGINGFACE');
  assert.equal(mappedVariant.isDemoProduct, true);
});

test('downloads a pinned public revision and rejects an invalid revision setting', async (t) => {
  const previousRevision = process.env.HUGGINGFACE_DATASET_REVISION;
  const originalFetch = global.fetch;
  t.after(() => {
    if (previousRevision === undefined) delete process.env.HUGGINGFACE_DATASET_REVISION;
    else process.env.HUGGINGFACE_DATASET_REVISION = previousRevision;
    global.fetch = originalFetch;
  });
  process.env.HUGGINGFACE_DATASET_REVISION = 'c'.repeat(40);
  assert.match(datasetUrl(), /\/resolve\/c{40}\/ecommerce-product-catalog\.json/);
  process.env.HUGGINGFACE_DATASET_REVISION = 'main';
  assert.throws(() => datasetUrl(), /40-character commit SHA/);

  process.env.HUGGINGFACE_DATASET_REVISION = 'c'.repeat(40);
  let requestedUrl = '';
  global.fetch = async (url) => {
    requestedUrl = url;
    return new Response(JSON.stringify(sourceFixture), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const downloaded = await fetchDataset();
  assert.equal(downloaded.revision, 'c'.repeat(40));
  assert.equal(downloaded.data.products.length, 2);
  assert.match(requestedUrl, /huggingface\.co\/datasets\/aptdot\/ecommerce-product-catalog/);
});
