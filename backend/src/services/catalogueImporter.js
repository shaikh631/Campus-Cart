const mongoose = require('mongoose');
const CatalogueCategory = require('../models/CatalogueCategory');
const CatalogueImport = require('../models/CatalogueImport');
const CatalogueProduct = require('../models/CatalogueProduct');
const CatalogueVariant = require('../models/CatalogueVariant');
const {
  DATASET_ID,
  DEFAULT_DATASET_REVISION,
  fetchDataset,
  validateDataset
} = require('./catalogueDataset');

const decimal = (value) => value === null || value === undefined
  ? null
  : mongoose.Types.Decimal128.fromString(String(value));

const parseDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const getFailureMessage = (error) => String(error?.message || 'Import failed').slice(0, 400);

const mapProduct = (product, category, revision) => ({
  productSource: 'HUGGINGFACE',
  isDemoProduct: true,
  externalProductId: product.id,
  externalUUID: product.uuid || undefined,
  sku: product.sku,
  slug: product.slug,
  name: product.name,
  brand: product.brand || '',
  description: product.description || '',
  category: product.category,
  categoryRef: category._id,
  productType: product.product_type || '',
  status: product.status,
  tags: product.tags || [],
  options: product.options || [],
  price: decimal(product.price),
  compareAtPrice: decimal(product.compare_at_price),
  costPrice: decimal(product.cost_price),
  currency: product.currency,
  inStock: product.in_stock,
  inventoryQuantity: product.inventory_quantity,
  lowStockThreshold: product.low_stock_threshold,
  availability: product.availability,
  availabilityDate: parseDate(product.availability_date),
  ratingAverage: product.rating?.average ?? null,
  reviewCount: product.rating?.review_count ?? 0,
  dimensions: product.dimensions || null,
  imageUrl: typeof product.image_url === 'string' ? product.image_url : (product.imageUrl || ''),
  sourceCreatedAt: parseDate(product.created_at),
  sourceUpdatedAt: parseDate(product.updated_at),
  sourceRevision: revision
});

const mapVariant = (variant, row, sourceProduct, productDocumentId, revision) => ({
  productSource: 'HUGGINGFACE',
  isDemoProduct: true,
  externalVariantId: variant.variant_id,
  externalUUID: variant.uuid || undefined,
  externalProductId: sourceProduct.id,
  product: productDocumentId,
  sku: variant.sku,
  parentSku: sourceProduct.sku,
  title: sourceProduct.name,
  variantTitle: variant.title || row.variant_title || '',
  options: variant.options || {},
  brand: row.brand || sourceProduct.brand || '',
  category: row.category || sourceProduct.category,
  productType: row.product_type || sourceProduct.product_type || '',
  status: row.status || sourceProduct.status,
  tags: row.tags || '',
  option1Name: row.option1_name ?? null,
  option1Value: row.option1_value ?? null,
  option2Name: row.option2_name ?? null,
  option2Value: row.option2_value ?? null,
  option3Name: row.option3_name ?? null,
  option3Value: row.option3_value ?? null,
  price: decimal(variant.price),
  compareAtPrice: decimal(variant.compare_at_price),
  costPrice: decimal(row.cost_price),
  currency: row.currency,
  stock: variant.stock,
  availability: row.availability,
  weightG: row.weight_g ?? null,
  lengthCm: row.length_cm ?? null,
  widthCm: row.width_cm ?? null,
  heightCm: row.height_cm ?? null,
  sourceRevision: revision
});

const acquireImport = async (retryOnly) => {
  const existing = await CatalogueImport.findOne({ datasetId: DATASET_ID }).lean();
  if (existing?.status === 'running' || existing?.imageSync?.status === 'running') {
    throw Object.assign(new Error('A catalogue import or image synchronization is already running'), { statusCode: 409 });
  }
  if (retryOnly && !existing?.failedProductIds?.length) {
    throw Object.assign(new Error('There are no failed catalogue products to retry'), { statusCode: 409 });
  }

  const retryIds = retryOnly ? existing.failedProductIds : [];
  let state;
  try {
    state = await CatalogueImport.findOneAndUpdate(
      { datasetId: DATASET_ID, status: { $ne: 'running' }, 'imageSync.status': { $ne: 'running' } },
      {
        $set: {
          status: 'running',
          sourceRevision: process.env.HUGGINGFACE_DATASET_REVISION || DEFAULT_DATASET_REVISION,
          totalProductsToProcess: retryIds.length,
          productsProcessed: 0,
          successfullyImportedProducts: 0,
          importedVariants: 0,
          skippedProducts: 0,
          failedProductIds: [],
          failures: [],
          error: '',
          startedAt: new Date()
        },
        $setOnInsert: { datasetId: DATASET_ID }
      },
      { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true, runValidators: true }
    );
  } catch (error) {
    if (error.code === 11000) {
      throw Object.assign(new Error('A catalogue import is already running'), { statusCode: 409 });
    }
    throw error;
  }
  return { state, retryIds };
};

const persistProgress = async (stateId, progress) => {
  await CatalogueImport.updateOne({ _id: stateId }, {
    $set: {
      productsProcessed: progress.productsProcessed,
      successfullyImportedProducts: progress.successfullyImportedProducts,
      importedVariants: progress.importedVariants,
      skippedProducts: progress.skippedProducts,
      failedProductIds: progress.failures.map((failure) => failure.externalProductId),
      failures: progress.failures
    }
  });
};

const performImport = async (stateId, retryOnly, retryIds) => {
  const progress = {
    productsProcessed: 0,
    successfullyImportedProducts: 0,
    importedVariants: 0,
    skippedProducts: 0,
    failures: []
  };
  try {
    const { data, revision } = await fetchDataset();
    const dataset = validateDataset(data);
    await CatalogueCategory.bulkWrite(dataset.categories.map((category) => ({
      updateOne: {
        filter: { slug: category.slug },
        update: {
          $set: {
            name: category.name,
            slug: category.slug,
            skuPrefix: category.sku_prefix || '',
            productCount: category.product_count || 0,
            productSource: 'HUGGINGFACE'
          }
        },
        upsert: true
      }
    })), { ordered: true });
    const categoryDocuments = await CatalogueCategory.find({
      slug: { $in: dataset.categories.map((category) => category.slug) }
    });
    const categoryByName = new Map(categoryDocuments.map((category) => [category.name, category]));
    const categoryMap = new Map(dataset.categories.map((category) => [category.name, categoryByName.get(category.name)]));
    if ([...categoryMap.values()].some((category) => !category)) {
      throw new Error('One or more imported catalogue categories could not be resolved');
    }

    const productIdsToImport = retryOnly ? new Set(retryIds) : null;
    const productsToProcess = retryOnly
      ? dataset.products.filter((product) => productIdsToImport.has(product.id))
      : dataset.products;
    progress.skippedProducts = dataset.products.length - productsToProcess.length;
    await CatalogueImport.updateOne({ _id: stateId }, {
      $set: {
        sourceRevision: revision,
        totalAvailableProducts: dataset.counts.products,
        totalAvailableVariants: dataset.counts.variants,
        totalAvailableCategories: dataset.counts.categories,
        totalProductsToProcess: productsToProcess.length,
        skippedProducts: progress.skippedProducts
      }
    });

    const processedIds = new Set();
    for (const sourceProduct of productsToProcess) {
      processedIds.add(sourceProduct.id);
      try {
        const category = categoryMap.get(sourceProduct.category);
        const mappedProduct = mapProduct(sourceProduct, category, revision);
        const imageUrl = mappedProduct.imageUrl;
        delete mappedProduct.imageUrl;
        const savedProduct = await CatalogueProduct.findOneAndUpdate(
          { externalProductId: sourceProduct.id },
          { $set: mappedProduct, $setOnInsert: { imageUrl } },
          { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true }
        );
        if (!savedProduct) throw new Error('Catalogue product upsert returned no document');

        const variantOperations = sourceProduct.variants.map((variant) => {
          const row = dataset.flatRowsBySku.get(variant.sku);
          return {
            updateOne: {
              filter: { externalVariantId: variant.variant_id },
              update: { $set: mapVariant(variant, row, sourceProduct, savedProduct._id, revision) },
              upsert: true
            }
          };
        });
        await CatalogueVariant.bulkWrite(variantOperations, { ordered: false });
        const importedVariants = await CatalogueVariant.find({
          externalProductId: sourceProduct.id,
          sku: { $in: sourceProduct.variants.map((variant) => variant.sku) }
        }).select('_id');
        if (importedVariants.length !== sourceProduct.variants.length) {
          throw new Error(`Expected ${sourceProduct.variants.length} linked variants, found ${importedVariants.length}`);
        }
        await CatalogueProduct.updateOne(
          { _id: savedProduct._id },
          { $set: { variants: importedVariants.map((variant) => variant._id) } }
        );
        progress.successfullyImportedProducts += 1;
        progress.importedVariants += importedVariants.length;
      } catch (error) {
        progress.failures.push({
          externalProductId: sourceProduct.id,
          sku: sourceProduct.sku,
          message: getFailureMessage(error)
        });
      } finally {
        progress.productsProcessed += 1;
        await persistProgress(stateId, progress);
      }
    }

    if (retryOnly) {
      for (const id of retryIds.filter((externalId) => !processedIds.has(externalId))) {
        progress.productsProcessed += 1;
        progress.failures.push({
          externalProductId: id,
          sku: '',
          message: 'Product ID was not present in the fetched dataset revision'
        });
      }
    }

    const status = progress.failures.length ? 'failed' : 'completed';
    await CatalogueImport.updateOne({ _id: stateId }, {
      $set: {
        status,
        sourceRevision: revision,
        totalAvailableProducts: dataset.counts.products,
        totalAvailableVariants: dataset.counts.variants,
        totalAvailableCategories: dataset.counts.categories,
        totalProductsToProcess: retryOnly ? retryIds.length : dataset.counts.products,
        productsProcessed: progress.productsProcessed,
        successfullyImportedProducts: progress.successfullyImportedProducts,
        importedVariants: progress.importedVariants,
        skippedProducts: progress.skippedProducts,
        failedProductIds: progress.failures.map((failure) => failure.externalProductId),
        failures: progress.failures,
        error: progress.failures.length ? `${progress.failures.length} product(s) failed to import` : '',
        lastImportAt: new Date()
      }
    });
    return getImportStatus();
  } catch (error) {
    await CatalogueImport.updateOne({ _id: stateId }, {
      $set: { status: 'failed', error: getFailureMessage(error), lastImportAt: new Date() }
    });
    console.error('[catalogue-import] Import failed', { message: error.message });
    return getImportStatus();
  }
};

const startImport = async ({ retryOnly = false } = {}) => {
  const { state, retryIds } = await acquireImport(retryOnly);
  void performImport(state._id, retryOnly, retryIds).catch((error) => {
    console.error('[catalogue-import] Background import failed', { message: error.message });
  });
  return getImportStatus();
};

const importNow = async ({ retryOnly = false } = {}) => {
  const { state, retryIds } = await acquireImport(retryOnly);
  return performImport(state._id, retryOnly, retryIds);
};

const getImportStatus = async () => {
  const [state, importedProducts, importedVariants, importedCategories] = await Promise.all([
    CatalogueImport.findOne({ datasetId: DATASET_ID }).lean(),
    CatalogueProduct.countDocuments({ productSource: 'HUGGINGFACE', isDemoProduct: true }),
    CatalogueVariant.countDocuments({ productSource: 'HUGGINGFACE', isDemoProduct: true }),
    CatalogueCategory.countDocuments({ productSource: 'HUGGINGFACE' })
  ]);
  const status = state || {
    status: 'not_started',
    totalAvailableProducts: 0,
    totalAvailableVariants: 0,
    totalAvailableCategories: 0,
    totalProductsToProcess: 0,
    productsProcessed: 0,
    successfullyImportedProducts: 0,
    importedVariants: 0,
    skippedProducts: 0,
    failedProductIds: [],
    failures: [],
    error: '',
    lastImportAt: null
  };
  return {
    ...status,
    importedProducts,
    importedVariantsTotal: importedVariants,
    importedCategories,
    progressPercent: status.totalProductsToProcess
      ? Math.min(100, Math.round((status.productsProcessed / status.totalProductsToProcess) * 100))
      : 0
  };
};

const removeImportedCatalogue = async () => {
  const state = await CatalogueImport.findOne({ datasetId: DATASET_ID });
  if (state?.status === 'running' || state?.imageSync?.status === 'running') {
    throw Object.assign(new Error('Wait for catalogue import and image synchronization to finish before removing catalogue products'), { statusCode: 409 });
  }
  await CatalogueVariant.deleteMany({ productSource: 'HUGGINGFACE', isDemoProduct: true });
  await CatalogueProduct.deleteMany({ productSource: 'HUGGINGFACE', isDemoProduct: true });
  await CatalogueCategory.deleteMany({ productSource: 'HUGGINGFACE' });
  if (state) {
    state.status = 'removed';
    state.successfullyImportedProducts = 0;
    state.importedVariants = 0;
    state.failedProductIds = [];
    state.failures = [];
    state.error = '';
    state.imageSync = {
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
    await state.save();
  }
  return getImportStatus();
};

module.exports = {
  getImportStatus,
  importNow,
  mapProduct,
  mapVariant,
  removeImportedCatalogue,
  startImport
};
