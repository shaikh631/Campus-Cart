const mongoose = require('mongoose');

const catalogueProductSchema = new mongoose.Schema({
  productSource: { type: String, enum: ['HUGGINGFACE'], required: true, default: 'HUGGINGFACE', index: true },
  isDemoProduct: { type: Boolean, required: true, default: true },
  externalProductId: { type: String, required: true, unique: true, trim: true },
  externalUUID: { type: String, default: undefined, unique: true, sparse: true },
  sku: { type: String, required: true, unique: true, trim: true },
  slug: { type: String, required: true, trim: true },
  name: { type: String, required: true, trim: true },
  brand: { type: String, default: '' },
  description: { type: String, default: '' },
  category: { type: String, required: true },
  categoryRef: { type: mongoose.Schema.Types.ObjectId, ref: 'CatalogueCategory', required: true },
  productType: { type: String, default: '' },
  status: { type: String, enum: ['active', 'draft', 'archived'], required: true },
  tags: { type: [String], default: [] },
  options: { type: [mongoose.Schema.Types.Mixed], default: [] },
  price: { type: mongoose.Schema.Types.Decimal128, required: true, min: 0 },
  compareAtPrice: { type: mongoose.Schema.Types.Decimal128, default: null },
  costPrice: { type: mongoose.Schema.Types.Decimal128, default: null },
  currency: { type: String, required: true, uppercase: true },
  inStock: { type: Boolean, required: true },
  inventoryQuantity: { type: Number, required: true, min: 0 },
  lowStockThreshold: { type: Number, min: 0, default: 0 },
  availability: { type: String, enum: ['in_stock', 'out_of_stock', 'preorder', 'backorder'], required: true },
  availabilityDate: { type: Date, default: null },
  ratingAverage: { type: Number, min: 0, max: 5, default: null },
  reviewCount: { type: Number, min: 0, default: 0 },
  dimensions: { type: mongoose.Schema.Types.Mixed, default: null },
  imageUrl: { type: String, default: '' },
  imageSource: { type: String, enum: ['', 'SHOPIFY'], default: '' },
  imageCloudinaryPublicId: { type: String, default: '' },
  imageMatchKey: { type: String, default: undefined, unique: true, sparse: true },
  imageSourceRow: { type: String, default: '' },
  imageMatchScore: { type: Number, min: 0, max: 1, default: null },
  imageMatchMethod: { type: String, enum: ['', 'lexical', 'semantic'], default: '' },
  imageSourceRevision: { type: String, default: '' },
  imageSourceLicense: { type: String, default: '' },
  imageSyncedAt: { type: Date, default: null },
  imageSyncStatus: { type: String, enum: ['', 'matched', 'unmatched', 'failed', 'preserved'], default: '' },
  imageSyncError: { type: String, default: '' },
  variants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'CatalogueVariant' }],
  sourceCreatedAt: { type: Date, default: null },
  sourceUpdatedAt: { type: Date, default: null },
  sourceRevision: { type: String, required: true }
}, { timestamps: true });

catalogueProductSchema.index({ status: 1, category: 1, price: 1 });
catalogueProductSchema.index({ status: 1, brand: 1 });
catalogueProductSchema.index({
  name: 'text',
  description: 'text',
  brand: 'text',
  category: 'text',
  productType: 'text',
  tags: 'text',
  sku: 'text'
});

module.exports = mongoose.model('CatalogueProduct', catalogueProductSchema);
