const mongoose = require('mongoose');

const catalogueCategorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, trim: true },
  skuPrefix: { type: String, default: '' },
  productCount: { type: Number, min: 0, default: 0 },
  productSource: { type: String, enum: ['HUGGINGFACE'], required: true, default: 'HUGGINGFACE' }
}, { timestamps: true });

module.exports = mongoose.model('CatalogueCategory', catalogueCategorySchema);
