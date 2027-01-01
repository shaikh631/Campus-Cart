const crypto = require('node:crypto');
const CatalogueImport = require('../models/CatalogueImport');
const CatalogueProduct = require('../models/CatalogueProduct');
const cloudinary = require('../config/cloudinary');
const { DATASET_ID } = require('./catalogueDataset');
const { createEmbeddings } = require('./aiProvider');

const SHOPIFY_DATASET_ID = 'Shopify/product-catalogue';
const SHOPIFY_DATASET_REVISION = '002ca15536bb015ebc47b99cc2d716d7040bb09e';
const SHOPIFY_DATASET_LICENSE = 'Apache-2.0';
const SEARCH_ENDPOINT = 'https://datasets-server.huggingface.co/search';
const MAX_CANDIDATES = 20;
const MAX_ATTEMPTS = 3;
const MATCH_THRESHOLD = 0.76;
const SEMANTIC_MATCH_THRESHOLD = 0.78;
const MIN_TITLE_COVERAGE = 0.72;
const MIN_SEMANTIC_TITLE_COVERAGE = 0.45;
const MIN_MATCH_MARGIN = 0.08;
const IMAGE_HOST = 'datasets-server.huggingface.co';
const IMAGE_FOLDER = 'campus-cart/catalogue';
const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'in', 'into',
  'is', 'it', 'its', 'of', 'on', 'or', 'the', 'to', 'with', 'new', 'pack',
  'set', 'piece', 'pieces', 'color', 'colour', 'size', 'model', 'brand'
]);
const CATEGORY_FAMILIES = [
  ['electronics', /\b(electron(?:ic|ics)|computer|audio|camera|phone|mobile|headphone|keyboard|monitor|television|tv)\b/i],
  ['apparel', /\b(apparel|fashion|clothing|wearable|jewelry|footwear|shoe|bag|accessor(?:y|ies))\b/i],
  ['health', /\b(health|fitness|sport|beauty|medical|exercise)\b/i],
  ['office', /\b(office|workspace|stationery|school|desk|whiteboard)\b/i],
  ['home', /\b(home|kitchen|household|furniture|garden|cookware|chair|bedding)\b/i],
  ['books', /\b(book|books|notes|textbook|media)\b/i]
];

const errorMessage = (error) => String(error?.message || 'Image synchronization failed')
  .replace(/https?:\/\/\S+/gi, '[source URL]')
  .slice(0, 300);

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const normalizeToken = (token) => {
  let value = token.toLowerCase();
  if (value.endsWith('ies') && value.length > 4) value = `${value.slice(0, -3)}y`;
  else if (value.endsWith('ing') && value.length > 6) {
    value = value.slice(0, -3);
    if (/(.)\1$/.test(value)) value = value.slice(0, -1);
  } else if (value.endsWith('ed') && value.length > 5) value = value.slice(0, -2);
  else if (value.endsWith('s') && !value.endsWith('ss') && value.length > 3) value = value.slice(0, -1);
  return value;
};

const tokenize = (value) => new Set(
  String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .match(/[a-z0-9]+/g)
    ?.map(normalizeToken)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token)) || []
);

const categoryFamily = (value) => CATEGORY_FAMILIES.find(([, pattern]) => pattern.test(String(value || '')))?.[0] || '';

const categoriesCompatible = (product, candidate) => {
  const productFamily = categoryFamily(product.category);
  if (!productFamily) return false;
  const candidateCategories = [candidate.ground_truth_category, ...(candidate.potential_product_categories || [])];
  return candidateCategories.some((category) => {
    const categoryPath = String(category || '');
    const rootFamily = categoryFamily(categoryPath.split('>')[0]);
    return rootFamily === productFamily
      || (productFamily === 'office' && /\b(office|workspace|stationery|school|desk|whiteboard)\b/i.test(categoryPath));
  });
};

const meaningfulBrand = (brand) => {
  const normalized = String(brand || '').trim().toLowerCase();
  return normalized && !/\b(sample|generic|unbranded|apt.?dot)\b/.test(normalized) ? normalized : '';
};

const overlapCoverage = (sourceTokens, candidateTokens) => {
  if (!sourceTokens.size) return null;
  const matches = [...sourceTokens].filter((token) => candidateTokens.has(token)).length;
  return matches / sourceTokens.size;
};

const textForEmbedding = (product) => [
  product.name,
  product.category,
  product.brand,
  product.description
].filter(Boolean).join(' ').slice(0, 2000);

const candidateTextForEmbedding = (candidate) => [
  candidate.product_title,
  candidate.ground_truth_category,
  candidate.ground_truth_brand,
  candidate.product_description
].filter(Boolean).join(' ').slice(0, 2000);

const cosineSimilarity = (left, right) => {
  let dot = 0;
  let leftMagnitude = 0;
  let rightMagnitude = 0;
  for (let index = 0; index < left.length; index += 1) {
    dot += left[index] * right[index];
    leftMagnitude += left[index] ** 2;
    rightMagnitude += right[index] ** 2;
  }
  if (!leftMagnitude || !rightMagnitude) return 0;
  return Math.max(-1, Math.min(1, dot / (Math.sqrt(leftMagnitude) * Math.sqrt(rightMagnitude))));
};

const getCandidateImageUrl = (candidate) => {
  const source = candidate?.product_image;
  const imageUrl = typeof source === 'string' ? source : source?.src;
  if (typeof imageUrl !== 'string') return '';
  try {
    const url = new URL(imageUrl);
    return url.protocol === 'https:' && url.hostname === IMAGE_HOST && url.pathname.startsWith('/cached-assets/')
      ? url.toString()
      : '';
  } catch {
    return '';
  }
};

const candidateKey = (candidate) => {
  const imageUrl = getCandidateImageUrl(candidate);
  return imageUrl ? new URL(imageUrl).pathname : '';
};

const scoreCandidate = (product, candidate, semanticScore = null) => {
  if (!candidate?.product_title || !categoriesCompatible(product, candidate)) return null;

  const candidateContext = tokenize(`${candidate.product_title} ${candidate.product_description || ''}`);
  const titleCoverage = overlapCoverage(tokenize(product.name), candidateContext);
  if (titleCoverage === null) return null;

  const productDescriptionTokens = tokenize(product.description);
  const productTitleTokens = tokenize(product.name);
  for (const token of productTitleTokens) productDescriptionTokens.delete(token);
  const descriptionCoverage = overlapCoverage(productDescriptionTokens, candidateContext);
  const sourceBrand = meaningfulBrand(product.brand);
  const candidateBrand = meaningfulBrand(candidate.ground_truth_brand);
  const brandScore = sourceBrand ? Number(sourceBrand === candidateBrand) : null;

  const weightedScores = [{ score: titleCoverage, weight: 0.8 }];
  if (descriptionCoverage !== null) weightedScores.push({ score: descriptionCoverage, weight: 0.15 });
  if (brandScore !== null) weightedScores.push({ score: brandScore, weight: 0.05 });
  const lexicalScore = weightedScores.reduce((total, item) => total + item.score * item.weight, 0)
    / weightedScores.reduce((total, item) => total + item.weight, 0);
  const score = semanticScore === null
    ? lexicalScore
    : ((Math.max(-1, Math.min(1, semanticScore)) + 1) / 2) * 0.65 + lexicalScore * 0.35;

  return {
    candidate,
    key: candidateKey(candidate),
    titleCoverage,
    descriptionCoverage,
    semanticScore,
    score,
    method: semanticScore === null ? 'lexical' : 'semantic'
  };
};

const findBestMatch = (product, candidates, { usedKeys = new Set(), semanticScores = [] } = {}) => {
  const ranked = candidates
    .map((candidate, index) => {
      if (usedKeys.has(candidateKey(candidate)) || !getCandidateImageUrl(candidate)) return null;
      return scoreCandidate(product, candidate, semanticScores[index] ?? null);
    })
    .filter(Boolean)
    .sort((left, right) => right.score - left.score || left.key.localeCompare(right.key));
  const best = ranked[0];
  if (!best) return null;
  const hasSemantic = best.semanticScore !== null;
  const minimumScore = hasSemantic ? SEMANTIC_MATCH_THRESHOLD : MATCH_THRESHOLD;
  const minimumCoverage = hasSemantic ? MIN_SEMANTIC_TITLE_COVERAGE : MIN_TITLE_COVERAGE;
  if (best.score < minimumScore || best.titleCoverage < minimumCoverage) return null;
  if (ranked[1] && best.score - ranked[1].score < MIN_MATCH_MARGIN) return null;
  return best;
};

const isEmbeddingConfigured = () => [
  process.env.AI_BASE_URL,
  process.env.AI_API_KEY,
  process.env.AI_EMBEDDING_MODEL
].every((value) => typeof value === 'string' && value.trim());

const rankCandidates = async (product, candidates, usedKeys) => {
  if (!isEmbeddingConfigured() || !candidates.length) {
    return findBestMatch(product, candidates, { usedKeys });
  }
  try {
    const vectors = await createEmbeddings([
      textForEmbedding(product),
      ...candidates.map(candidateTextForEmbedding)
    ]);
    const semanticScores = vectors.slice(1).map((vector) => cosineSimilarity(vectors[0], vector));
    return findBestMatch(product, candidates, { usedKeys, semanticScores });
  } catch (error) {
    console.warn('[catalogue-image-sync] Semantic reranking unavailable; applying strict text matching', {
      message: errorMessage(error)
    });
    return findBestMatch(product, candidates, { usedKeys });
  }
};

const requestCandidates = async (split, productName) => {
  const params = new URLSearchParams({
    dataset: SHOPIFY_DATASET_ID,
    config: 'default',
    split,
    query: productName,
    length: String(MAX_CANDIDATES)
  });
  let lastError;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(`${SEARCH_ENDPOINT}?${params}`, {
        signal: AbortSignal.timeout(20000)
      });
      if (!response.ok) {
        const error = Object.assign(new Error(`Shopify catalogue search returned HTTP ${response.status}`), {
          retryable: response.status === 429 || response.status >= 500
        });
        if (!error.retryable) throw error;
        lastError = error;
      } else {
        const data = await response.json();
        if (!Array.isArray(data.rows)) throw new Error('Shopify catalogue search returned an invalid response');
        return data.rows.flatMap(({ row_idx: rowIndex, row }) => {
          if (!Number.isInteger(rowIndex) || !row || !getCandidateImageUrl(row)) return [];
          return [{ ...row, split, row_idx: rowIndex }];
        });
      }
    } catch (error) {
      lastError = error;
      if (error.retryable === false) throw error;
    }
    if (attempt < MAX_ATTEMPTS - 1) await wait(300 * (2 ** attempt));
  }
  throw lastError || new Error('Shopify catalogue search failed');
};

const searchCandidates = async (product) => {
  const [train, test] = await Promise.all([
    requestCandidates('train', product.name),
    requestCandidates('test', product.name)
  ]);
  return [...train, ...test];
};

const verifyShopifyRevision = async () => {
  const response = await fetch(`https://huggingface.co/api/datasets/${SHOPIFY_DATASET_ID}`, {
    signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) throw new Error(`Shopify dataset metadata returned HTTP ${response.status}`);
  const metadata = await response.json();
  if (metadata.sha !== SHOPIFY_DATASET_REVISION) {
    throw new Error('Shopify dataset revision changed; review its data and licence before updating the pinned revision.');
  }
};

const cloudinaryConfigured = () => [
  process.env.CLOUDINARY_CLOUD_NAME,
  process.env.CLOUDINARY_API_KEY,
  process.env.CLOUDINARY_API_SECRET
].every((value) => typeof value === 'string' && value.trim());

const getCloudinaryPublicId = (key) => {
  const fingerprint = crypto.createHash('sha256')
    .update(`${SHOPIFY_DATASET_REVISION}:${key}`)
    .digest('hex')
    .slice(0, 32);
  return `shopify-${fingerprint}`;
};

const cacheImage = async (imageUrl, key) => {
  if (!cloudinaryConfigured()) {
    throw Object.assign(new Error('Cloudinary image caching must be configured before synchronization'), { statusCode: 503 });
  }
  const publicId = getCloudinaryPublicId(key);
  try {
    const result = await cloudinary.uploader.upload(imageUrl, {
      folder: IMAGE_FOLDER,
      public_id: publicId,
      overwrite: false,
      resource_type: 'image'
    });
    if (typeof result?.secure_url !== 'string' || !result.secure_url.startsWith('https://')) {
      throw new Error('Cloudinary did not return a secure image URL');
    }
    return { imageUrl: result.secure_url, publicId: result.public_id || `${IMAGE_FOLDER}/${publicId}` };
  } catch (error) {
    if (error?.http_code !== 409) throw error;
    const existing = await cloudinary.api.resource(`${IMAGE_FOLDER}/${publicId}`, { resource_type: 'image' });
    if (typeof existing?.secure_url !== 'string' || !existing.secure_url.startsWith('https://')) throw error;
    return { imageUrl: existing.secure_url, publicId: existing.public_id };
  }
};

const defaultImageSyncState = {
  status: 'not_started',
  sourceRevision: '',
  totalProductsToProcess: 0,
  productsProcessed: 0,
  failedProductIds: [],
  failures: [],
  error: '',
  startedAt: null,
  lastSyncAt: null
};

const getImageSyncStatus = async () => {
  const [state, totalProducts, matchedImages, unmatchedProducts, failedImageMatches, preservedExistingImages] = await Promise.all([
    CatalogueImport.findOne({ datasetId: DATASET_ID }).lean(),
    CatalogueProduct.countDocuments({ productSource: 'HUGGINGFACE', isDemoProduct: true }),
    CatalogueProduct.countDocuments({ productSource: 'HUGGINGFACE', isDemoProduct: true, imageSource: 'SHOPIFY', imageUrl: { $ne: '' } }),
    CatalogueProduct.countDocuments({ productSource: 'HUGGINGFACE', isDemoProduct: true, imageSyncStatus: 'unmatched' }),
    CatalogueProduct.countDocuments({ productSource: 'HUGGINGFACE', isDemoProduct: true, imageSyncStatus: 'failed' }),
    CatalogueProduct.countDocuments({ productSource: 'HUGGINGFACE', isDemoProduct: true, imageSyncStatus: 'preserved' })
  ]);
  const imageSync = state?.imageSync || defaultImageSyncState;
  return {
    ...imageSync,
    totalProducts,
    matchedImages,
    unmatchedProducts,
    failedImageMatches,
    preservedExistingImages,
    progressPercent: imageSync.totalProductsToProcess
      ? Math.min(100, Math.round((imageSync.productsProcessed / imageSync.totalProductsToProcess) * 100))
      : 0
  };
};

const acquireImageSync = async (retryOnly) => {
  const existing = await CatalogueImport.findOne({ datasetId: DATASET_ID }).lean();
  if (existing?.status === 'running' || existing?.imageSync?.status === 'running') {
    throw Object.assign(new Error('A catalogue import or image synchronization is already running'), { statusCode: 409 });
  }
  if (retryOnly && !existing?.imageSync?.failedProductIds?.length) {
    throw Object.assign(new Error('There are no failed catalogue image matches to retry'), { statusCode: 409 });
  }
  const retryIds = retryOnly ? existing.imageSync.failedProductIds : [];
  let state;
  try {
    state = await CatalogueImport.findOneAndUpdate(
      { datasetId: DATASET_ID, status: { $ne: 'running' }, 'imageSync.status': { $ne: 'running' } },
      {
        $set: {
          imageSync: {
            ...defaultImageSyncState,
            status: 'running',
            sourceRevision: SHOPIFY_DATASET_REVISION,
            totalProductsToProcess: retryIds.length,
            failedProductIds: [],
            failures: [],
            startedAt: new Date()
          }
        },
        $setOnInsert: { datasetId: DATASET_ID }
      },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true, runValidators: true }
    );
  } catch (error) {
    if (error.code === 11000) {
      throw Object.assign(new Error('A catalogue import or image synchronization is already running'), { statusCode: 409 });
    }
    throw error;
  }
  return { state, retryIds };
};

const updateProgress = async (stateId, progress, failures) => {
  await CatalogueImport.updateOne({ _id: stateId }, {
    $set: {
      'imageSync.productsProcessed': progress.processed,
      'imageSync.failedProductIds': failures.map((failure) => failure.externalProductId),
      'imageSync.failures': failures
    }
  });
};

const updateProductResult = async (product, fields) => {
  const result = await CatalogueProduct.updateOne(
    { _id: product._id, $or: [{ imageUrl: '' }, { imageUrl: null }, { imageUrl: { $exists: false } }] },
    { $set: fields },
    { runValidators: true }
  );
  return result.matchedCount > 0;
};

const performImageSync = async (stateId, retryOnly, retryIds) => {
  const failures = [];
  const progress = { processed: 0 };
  try {
    const allProducts = await CatalogueProduct.find({
      productSource: 'HUGGINGFACE',
      isDemoProduct: true
    }).sort({ externalProductId: 1 }).select('_id externalProductId name brand description category imageUrl imageMatchKey imageSource imageSyncStatus');
    const retrySet = retryOnly ? new Set(retryIds) : null;
    const products = retryOnly ? allProducts.filter((product) => retrySet.has(product.externalProductId)) : allProducts;
    await CatalogueImport.updateOne({ _id: stateId }, {
      $set: { 'imageSync.totalProductsToProcess': products.length }
    });
    if (!products.length) throw Object.assign(new Error('No imported catalogue products are available for image synchronization'), { statusCode: 409 });
    await verifyShopifyRevision();

    const assigned = await CatalogueProduct.find({
      productSource: 'HUGGINGFACE',
      isDemoProduct: true,
      imageMatchKey: { $exists: true, $ne: null }
    }).select('_id imageMatchKey');
    const usedKeys = new Set(assigned.map((product) => product.imageMatchKey).filter(Boolean));

    for (const product of products) {
      try {
        if (typeof product.imageUrl === 'string' && product.imageUrl.trim()) {
          const fields = {
            imageSyncStatus: product.imageSource === 'SHOPIFY' ? 'matched' : 'preserved',
            imageSyncError: ''
          };
          if (product.imageSource === 'SHOPIFY') {
            await CatalogueProduct.updateOne({ _id: product._id }, { $set: fields });
          } else {
            await CatalogueProduct.updateOne(
              { _id: product._id, imageUrl: product.imageUrl },
              { $set: fields }
            );
          }
        } else {
          const candidates = await searchCandidates(product);
          const bestMatch = await rankCandidates(product, candidates, usedKeys);
          if (!bestMatch) {
            await updateProductResult(product, {
              imageSyncStatus: 'unmatched',
              imageSyncError: 'No unambiguous product-image match passed the title, category and confidence checks.'
            });
          } else {
            const cached = await cacheImage(getCandidateImageUrl(bestMatch.candidate), bestMatch.key);
            const updated = await updateProductResult(product, {
              imageUrl: cached.imageUrl,
              imageSource: 'SHOPIFY',
              imageCloudinaryPublicId: cached.publicId,
              imageMatchKey: bestMatch.key,
              imageSourceRow: `${bestMatch.candidate.split}:${bestMatch.candidate.row_idx}`,
              imageMatchScore: Number(bestMatch.score.toFixed(4)),
              imageMatchMethod: bestMatch.method,
              imageSourceRevision: SHOPIFY_DATASET_REVISION,
              imageSourceLicense: SHOPIFY_DATASET_LICENSE,
              imageSyncedAt: new Date(),
              imageSyncStatus: 'matched',
              imageSyncError: ''
            });
            if (updated) usedKeys.add(bestMatch.key);
            else {
              await CatalogueProduct.updateOne({ _id: product._id }, {
                $set: { imageSyncStatus: 'preserved', imageSyncError: '' }
              });
            }
          }
        }
      } catch (error) {
        const message = errorMessage(error);
        failures.push({
          externalProductId: product.externalProductId,
          name: product.name,
          message
        });
        await updateProductResult(product, { imageSyncStatus: 'failed', imageSyncError: message });
      } finally {
        progress.processed += 1;
        await updateProgress(stateId, progress, failures);
      }
    }

    for (const id of retryIds.filter((externalId) => !products.some((product) => product.externalProductId === externalId))) {
      failures.push({
        externalProductId: id,
        name: '',
        message: 'Product ID was not present in the imported catalogue'
      });
    }

    const status = failures.length ? (progress.processed ? 'partial' : 'failed') : 'completed';
    await CatalogueImport.updateOne({ _id: stateId }, {
      $set: {
        'imageSync.status': status,
        'imageSync.failedProductIds': failures.map((failure) => failure.externalProductId),
        'imageSync.failures': failures,
        'imageSync.error': failures.length ? `${failures.length} product image(s) failed to synchronize` : '',
        'imageSync.lastSyncAt': new Date()
      }
    });
    return getImageSyncStatus();
  } catch (error) {
    const message = errorMessage(error);
    await CatalogueImport.updateOne({ _id: stateId }, {
      $set: {
        'imageSync.status': 'failed',
        'imageSync.error': message,
        'imageSync.lastSyncAt': new Date()
      }
    });
    console.error('[catalogue-image-sync] Image synchronization failed', { message });
    return getImageSyncStatus();
  }
};

const startImageSync = async ({ retryOnly = false } = {}) => {
  if (!cloudinaryConfigured()) {
    throw Object.assign(new Error('Cloudinary image caching must be configured before synchronization'), { statusCode: 503 });
  }
  const { state, retryIds } = await acquireImageSync(retryOnly);
  void performImageSync(state._id, retryOnly, retryIds).catch((error) => {
    console.error('[catalogue-image-sync] Background image synchronization failed', {
      message: errorMessage(error)
    });
  });
  return getImageSyncStatus();
};

const syncImagesNow = async ({ retryOnly = false } = {}) => {
  if (!cloudinaryConfigured()) {
    throw Object.assign(new Error('Cloudinary image caching must be configured before synchronization'), { statusCode: 503 });
  }
  const { state, retryIds } = await acquireImageSync(retryOnly);
  return performImageSync(state._id, retryOnly, retryIds);
};

module.exports = {
  findBestMatch,
  getCandidateImageUrl,
  getCloudinaryPublicId,
  getImageSyncStatus,
  rankCandidates,
  scoreCandidate,
  searchCandidates,
  startImageSync,
  syncImagesNow,
  verifyShopifyRevision
};
