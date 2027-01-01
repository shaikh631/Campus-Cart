const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  productSource: { type: String, enum: ['STUDENT', 'HUGGINGFACE'], default: 'STUDENT', index: true },
  isDemoProduct: { type: Boolean, default: false },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, required: true, trim: true, maxlength: 2000 },
  price: { type: Number, required: true, min: 0 },
  category: { type: String, required: true, enum: ['Books and Study Materials','Notes','Electronics','Bicycles','Furniture','Hostel Essentials','Clothing','Fashion','Accessories','Sports Equipment','Others'] },
  condition: { type: String, required: true, enum: ['Brand New','Like New','Good','Fair'] },
  images: [{ type: String, required: true }],
  seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  college: { type: String, required: true, trim: true },
  location: { type: String, required: true, trim: true },
  contactPreference: { type: String, enum: ['Chat','Phone','Email'], default: 'Chat' },
  isFeatured: { type: Boolean, default: false, index: true },
  featuredAt: { type: Date, default: null },
  status: { type: String, enum: ['active','sold','removed'], default: 'active', index: true }
}, { timestamps: true });

productSchema.index({ title: 'text', description: 'text', category: 1, status: 1 });
productSchema.index({ isFeatured: 1, featuredAt: -1 });

module.exports = mongoose.model('Product', productSchema);
