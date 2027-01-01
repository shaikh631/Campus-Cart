const mongoose = require('mongoose');

const catalogueImportSchema = new mongoose.Schema({
  datasetId: { type: String, required: true, unique: true, default: 'aptdot/ecommerce-product-catalog' },
  status: { type: String, enum: ['not_started', 'running', 'completed', 'failed', 'removed'], default: 'not_started' },
  sourceRevision: { type: String, default: '' },
  totalAvailableProducts: { type: Number, min: 0, default: 0 },
  totalAvailableVariants: { type: Number, min: 0, default: 0 },
  totalAvailableCategories: { type: Number, min: 0, default: 0 },
  totalProductsToProcess: { type: Number, min: 0, default: 0 },
  productsProcessed: { type: Number, min: 0, default: 0 },
  successfullyImportedProducts: { type: Number, min: 0, default: 0 },
  importedVariants: { type: Number, min: 0, default: 0 },
  skippedProducts: { type: Number, min: 0, default: 0 },
  failedProductIds: { type: [String], default: [] },
  failures: [{
    externalProductId: { type: String, required: true },
    sku: { type: String, default: '' },
    message: { type: String, required: true }
  }],
  error: { type: String, default: '' },
  startedAt: { type: Date, default: null },
  lastImportAt: { type: Date, default: null },
  imageSync: {
    status: { type: String, enum: ['not_started', 'running', 'completed', 'partial', 'failed'], default: 'not_started' },
    sourceRevision: { type: String, default: '' },
    totalProductsToProcess: { type: Number, min: 0, default: 0 },
    productsProcessed: { type: Number, min: 0, default: 0 },
    failedProductIds: { type: [String], default: [] },
    failures: [{
      externalProductId: { type: String, required: true },
      name: { type: String, default: '' },
      message: { type: String, required: true }
    }],
    error: { type: String, default: '' },
    startedAt: { type: Date, default: null },
    lastSyncAt: { type: Date, default: null }
  }
}, { timestamps: true });

module.exports = mongoose.model('CatalogueImport', catalogueImportSchema);
