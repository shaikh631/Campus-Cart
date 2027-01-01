const mongoose = require('mongoose');

const catalogueVariantSchema = new mongoose.Schema({
  productSource: { type: String, enum: ['HUGGINGFACE'], required: true, default: 'HUGGINGFACE' },
  isDemoProduct: { type: Boolean, required: true, default: true },
  externalVariantId: { type: String, required: true, unique: true, trim: true },
  externalUUID: { type: String, default: undefined, unique: true, sparse: true },
  externalProductId: { type: String, required: true, index: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'CatalogueProduct', required: true, index: true },
  sku: { type: String, required: true, unique: true, trim: true },
  parentSku: { type: String, required: true },
  title: { type: String, required: true },
  variantTitle: { type: String, default: '' },
  options: { type: mongoose.Schema.Types.Mixed, default: {} },
  brand: { type: String, default: '' },
  category: { type: String, required: true },
  productType: { type: String, default: '' },
  status: { type: String, enum: ['active', 'draft', 'archived'], required: true },
  tags: { type: String, default: '' },
  option1Name: { type: String, default: null },
  option1Value: { type: String, default: null },
  option2Name: { type: String, default: null },
  option2Value: { type: String, default: null },
  option3Name: { type: String, default: null },
  option3Value: { type: String, default: null },
  price: { type: mongoose.Schema.Types.Decimal128, required: true, min: 0 },
  compareAtPrice: { type: mongoose.Schema.Types.Decimal128, default: null },
  costPrice: { type: mongoose.Schema.Types.Decimal128, default: null },
  currency: { type: String, required: true, uppercase: true },
  stock: { type: Number, required: true, min: 0 },
  availability: { type: String, enum: ['in_stock', 'out_of_stock', 'preorder', 'backorder'], required: true },
  weightG: { type: Number, default: null },
  lengthCm: { type: Number, default: null },
  widthCm: { type: Number, default: null },
  heightCm: { type: Number, default: null },
  sourceRevision: { type: String, required: true }
}, { timestamps: true });

catalogueVariantSchema.index({ externalProductId: 1, sku: 1 });

module.exports = mongoose.model('CatalogueVariant', catalogueVariantSchema);
