require('dotenv').config();
const mongoose = require('mongoose');
const { importNow } = require('../services/catalogueImporter');

const main = async () => {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campus-cart');
  try {
    const status = await importNow({ retryOnly: process.argv.includes('--retry-failed') });
    console.log(JSON.stringify({
      status: status.status,
      sourceRevision: status.sourceRevision,
      totalAvailableProducts: status.totalAvailableProducts,
      totalAvailableVariants: status.totalAvailableVariants,
      totalAvailableCategories: status.totalAvailableCategories,
      importedProducts: status.importedProducts,
      importedVariants: status.importedVariantsTotal,
      importedCategories: status.importedCategories,
      failedProducts: status.failedProductIds.length,
      skippedProducts: status.skippedProducts
    }, null, 2));
    if (status.status !== 'completed') process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

main().catch((error) => {
  console.error('[catalogue-import] CLI failed', { message: error.message });
  process.exitCode = 1;
});
