const assert = require('node:assert/strict');
const test = require('node:test');
const mongoose = require('mongoose');
const CatalogueImport = require('../src/models/CatalogueImport');
const CatalogueProduct = require('../src/models/CatalogueProduct');
const cloudinary = require('../src/config/cloudinary');
const {
  findBestMatch,
  getCandidateImageUrl,
  getCloudinaryPublicId,
  searchCandidates,
  syncImagesNow,
  verifyShopifyRevision
} = require('../src/services/catalogueImageSync');

const imageUrl = 'https://datasets-server.huggingface.co/cached-assets/Shopify/product/one.png?Expires=1900000000';
const product = {
  name: 'Wireless noise cancelling headphones',
  category: 'Electronics & Accessories',
  brand: 'Aptdot Sample Goods',
  description: 'Bluetooth headphones with active noise cancelling for travel.'
};
const match = (overrides = {}) => ({
  product_title: 'Wireless Noise Cancelling Headphones Over Ear',
  product_description: 'Bluetooth noise cancelling headphones for travel.',
  ground_truth_category: 'Electronics > Audio > Headphones',
  ground_truth_brand: 'Sample Audio',
  product_image: { src: imageUrl },
  split: 'train',
  row_idx: 12,
  ...overrides
});

test('Shopify image matching requires a compatible category, a strong title match and a unique candidate', () => {
  const best = findBestMatch(product, [match()]);
  assert.ok(best);
  assert.equal(best.method, 'lexical');
  assert.equal(best.titleCoverage, 1);
  assert.equal(findBestMatch(product, [match({
    ground_truth_category: 'Apparel & Accessories > Clothing'
  })]), null);
  assert.equal(findBestMatch(product, [match(), match({ split: 'test', row_idx: 8 })]), null);
  assert.equal(findBestMatch(product, [match()], { usedKeys: new Set([new URL(imageUrl).pathname]) }), null);
});

test('matching covers plural product names and checks every Shopify taxonomy candidate', () => {
  const officeChair = {
    name: 'Ergonomic Mesh Office Chair',
    category: 'Office & Workspace',
    brand: 'Aptdot Sample Goods',
    description: 'Breathable mesh office chair with ergonomic support.'
  };
  const chairCandidate = match({
    product_title: 'CLATINA Ergonomic Mesh Office Chair',
    product_description: 'Breathable mesh with ergonomic support.',
    ground_truth_category: 'Furniture > Chairs',
    potential_product_categories: ['Furniture > Office Furniture Accessories > Office Chairs']
  });
  assert.ok(findBestMatch(officeChair, [chairCandidate]));

  const pens = {
    name: 'Gel Ink Pens',
    category: 'Office & Workspace',
    brand: 'Aptdot Sample Goods',
    description: 'Smooth gel ink pens for class and study.'
  };
  const penCandidate = match({
    product_title: 'Pentel Slicci Gel Pen 3-Pack',
    product_description: 'Smooth gel ink with a precision tip.',
    ground_truth_category: 'Office Supplies > Writing Instruments > Gel Pens'
  });
  const best = findBestMatch(pens, [penCandidate]);
  assert.ok(best);
  assert.equal(best.titleCoverage, 1);
});

test('semantic reranking can resolve a strong category-compatible candidate without broad category-only matches', () => {
  const synonymCandidate = match({
    product_title: 'Wireless noise isolating headset',
    product_description: 'Bluetooth audio device for travel.'
  });
  const ranked = findBestMatch(product, [synonymCandidate], { semanticScores: [0.96] });
  assert.ok(ranked);
  assert.equal(ranked.method, 'semantic');
  assert.equal(findBestMatch(product, [synonymCandidate]), null);
});

test('Shopify image URLs are restricted to the Hugging Face viewer and deterministic Cloudinary IDs', () => {
  assert.equal(getCandidateImageUrl(match()), imageUrl);
  assert.equal(getCandidateImageUrl(match({ product_image: { src: 'https://example.test/unrelated.jpg' } })), '');
  assert.equal(
    getCloudinaryPublicId('train:12'),
    getCloudinaryPublicId('train:12')
  );
  assert.notEqual(getCloudinaryPublicId('train:12'), getCloudinaryPublicId('test:12'));
});

test('candidate search queries both Shopify splits and rejects a changed dataset revision', async (t) => {
  const originalFetch = global.fetch;
  const requested = [];
  t.after(() => { global.fetch = originalFetch; });
  global.fetch = async (input) => {
    const url = new URL(input);
    requested.push(url);
    return new Response(JSON.stringify({
      rows: [{ row_idx: 12, row: { ...match(), split: undefined } }]
    }), { status: 200 });
  };

  const candidates = await searchCandidates(product);
  assert.equal(candidates.length, 2);
  assert.deepEqual(requested.map((url) => url.searchParams.get('split')).sort(), ['test', 'train']);
  assert.ok(requested.every((url) => url.searchParams.get('query') === product.name));

  global.fetch = async () => new Response(JSON.stringify({ sha: 'f'.repeat(40) }), { status: 200 });
  await assert.rejects(verifyShopifyRevision(), /revision changed/);
});

test('image sync caches only missing images, records unmatched products, and safely re-runs', async (t) => {
  const originalFetch = global.fetch;
  const originalUploader = cloudinary.uploader.upload;
  const originals = [
    [CatalogueImport, 'findOne', CatalogueImport.findOne],
    [CatalogueImport, 'findOneAndUpdate', CatalogueImport.findOneAndUpdate],
    [CatalogueImport, 'updateOne', CatalogueImport.updateOne],
    [CatalogueProduct, 'find', CatalogueProduct.find],
    [CatalogueProduct, 'countDocuments', CatalogueProduct.countDocuments],
    [CatalogueProduct, 'updateOne', CatalogueProduct.updateOne]
  ];
  const previousCloudinary = [
    process.env.CLOUDINARY_CLOUD_NAME,
    process.env.CLOUDINARY_API_KEY,
    process.env.CLOUDINARY_API_SECRET
  ];
  t.after(() => {
    global.fetch = originalFetch;
    cloudinary.uploader.upload = originalUploader;
    originals.forEach(([model, name, original]) => { model[name] = original; });
    ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'].forEach((name, index) => {
      if (previousCloudinary[index] === undefined) delete process.env[name];
      else process.env[name] = previousCloudinary[index];
    });
  });
  process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
  process.env.CLOUDINARY_API_KEY = 'test-key';
  process.env.CLOUDINARY_API_SECRET = 'test-secret';

  const products = [
    {
      _id: new mongoose.Types.ObjectId(),
      productSource: 'HUGGINGFACE',
      isDemoProduct: true,
      externalProductId: 'prod-preserved',
      name: product.name,
      category: product.category,
      brand: product.brand,
      description: product.description,
      imageUrl: 'https://res.cloudinary.com/test-cloud/image/upload/student-original.jpg',
      imageSource: ''
    },
    {
      _id: new mongoose.Types.ObjectId(),
      productSource: 'HUGGINGFACE',
      isDemoProduct: true,
      externalProductId: 'prod-match',
      ...product,
      imageUrl: '',
      imageSource: ''
    },
    {
      _id: new mongoose.Types.ObjectId(),
      productSource: 'HUGGINGFACE',
      isDemoProduct: true,
      externalProductId: 'prod-unmatched',
      name: 'Office desk organizer',
      category: 'Office & Workspace',
      brand: 'Aptdot Sample Goods',
      description: 'A desktop organizer for pens.',
      imageUrl: '',
      imageSource: ''
    }
  ];
  let state = null;
  let uploadCount = 0;
  CatalogueImport.findOne = () => ({ lean: async () => state && structuredClone(state) });
  CatalogueImport.findOneAndUpdate = async (_filter, update) => {
    state ||= { _id: new mongoose.Types.ObjectId(), datasetId: 'aptdot/ecommerce-product-catalog' };
    Object.assign(state, update.$set);
    return state;
  };
  CatalogueImport.updateOne = async (_filter, update) => {
    Object.entries(update.$set).forEach(([path, value]) => {
      const keys = path.split('.');
      let target = state;
      while (keys.length > 1) target = target[keys.shift()];
      target[keys[0]] = value;
    });
    return { modifiedCount: 1 };
  };
  CatalogueProduct.find = (query) => {
    let rows = query.imageMatchKey
      ? products.filter((item) => item.imageMatchKey)
      : [...products];
    const result = {
      sort() { return this; },
      select() { return this; },
      then(resolve, reject) { return Promise.resolve(rows).then(resolve, reject); }
    };
    return result;
  };
  CatalogueProduct.countDocuments = async (query) => {
    const rows = products.filter((item) => item.productSource === 'HUGGINGFACE' && item.isDemoProduct === true);
    if (query.imageSource === 'SHOPIFY') return rows.filter((item) => item.imageSource === 'SHOPIFY' && item.imageUrl).length;
    if (query.imageSyncStatus) return rows.filter((item) => item.imageSyncStatus === query.imageSyncStatus).length;
    return rows.length;
  };
  CatalogueProduct.updateOne = async (query, update) => {
    const item = products.find((candidate) => candidate._id.equals(query._id));
    if (!item) return { matchedCount: 0 };
    if (query.$or && item.imageUrl) return { matchedCount: 0 };
    if (query.imageUrl && query.imageUrl !== item.imageUrl) return { matchedCount: 0 };
    Object.assign(item, update.$set);
    return { matchedCount: 1 };
  };
  cloudinary.uploader.upload = async (_url, options) => {
    uploadCount += 1;
    return {
      secure_url: `https://res.cloudinary.com/test-cloud/image/upload/${options.public_id}.jpg`,
      public_id: `${options.folder}/${options.public_id}`
    };
  };
  global.fetch = async (input) => {
    const url = new URL(input);
    if (url.hostname === 'huggingface.co') {
      return new Response(JSON.stringify({ sha: '002ca15536bb015ebc47b99cc2d716d7040bb09e' }), { status: 200 });
    }
    const split = url.searchParams.get('split');
    const rows = split === 'train'
      ? [{ row_idx: 12, row: match() }]
      : [];
    return new Response(JSON.stringify({ rows }), { status: 200 });
  };

  const first = await syncImagesNow();
  assert.equal(first.status, 'completed');
  assert.equal(first.totalProducts, 3);
  assert.equal(first.matchedImages, 1);
  assert.equal(first.unmatchedProducts, 1);
  assert.equal(first.preservedExistingImages, 1);
  assert.equal(first.failedImageMatches, 0);
  assert.equal(uploadCount, 1);
  assert.equal(products[0].imageUrl, 'https://res.cloudinary.com/test-cloud/image/upload/student-original.jpg');
  assert.equal(products[1].imageSource, 'SHOPIFY');
  assert.equal(products[1].imageSourceLicense, 'Apache-2.0');

  const second = await syncImagesNow();
  assert.equal(second.status, 'completed');
  assert.equal(second.matchedImages, 1);
  assert.equal(uploadCount, 1);
});
