const DEFAULT_DATASET_REVISION = 'b1793126370cd5bd98b2e8a5ae845e448fb76559';
const DATASET_ID = 'aptdot/ecommerce-product-catalog';
const DATASET_FILE = 'ecommerce-product-catalog.json';

const invalidDataset = (message) => {
  throw Object.assign(new Error(`Invalid Hugging Face catalogue dataset: ${message}`), { statusCode: 502 });
};

const validateDataset = (data) => {
  if (!data || typeof data !== 'object' || !data.metadata
    || !Array.isArray(data.categories) || !Array.isArray(data.products) || !Array.isArray(data.variant_rows)) {
    invalidDataset('expected metadata, categories, products, and variant_rows');
  }

  const { metadata } = data;
  const products = data.products;
  const variants = products.flatMap((product) => product?.variants || []);
  const actualCounts = {
    products: products.length,
    variants: variants.length,
    flatVariants: data.variant_rows.length,
    categories: data.categories.length
  };
  const declaredCounts = {
    products: metadata.total_products,
    variants: metadata.total_variants,
    categories: metadata.categories_count
  };
  if (actualCounts.products !== declaredCounts.products
    || actualCounts.variants !== declaredCounts.variants
    || actualCounts.flatVariants !== declaredCounts.variants
    || actualCounts.categories !== declaredCounts.categories) {
    invalidDataset(`record counts do not match metadata (${JSON.stringify({ declared: declaredCounts, actual: actualCounts })})`);
  }

  const unique = (values, label) => {
    if (values.some((value) => typeof value !== 'string' || !value.trim())
      || new Set(values).size !== values.length) invalidDataset(`${label} values must be non-empty and unique`);
  };
  unique(products.map((product) => product.id), 'product IDs');
  unique(products.map((product) => product.sku), 'product SKUs');
  unique(data.categories.map((category) => category.slug), 'category slugs');
  unique(data.categories.map((category) => category.name), 'category names');
  unique(variants.map((variant) => variant.variant_id), 'variant IDs');
  unique(variants.map((variant) => variant.sku), 'variant SKUs');
  unique(products.map((product) => product.uuid).filter(Boolean), 'product UUIDs');
  unique(variants.map((variant) => variant.uuid).filter(Boolean), 'variant UUIDs');

  const productsById = new Map(products.map((product) => [product.id, product]));
  const variantsBySku = new Map(variants.map((variant) => [variant.sku, variant]));
  const categorySlugs = new Set(data.categories.map((category) => category.slug));
  const productsPerCategory = new Map();
  for (const product of products) {
    const categorySlug = data.categories.find((category) => category.name === product.category)?.slug;
    if (!Array.isArray(product.variants) || !product.variants.length || !categorySlugs.has(categorySlug)) {
      invalidDataset(`product ${product.id} has no variants or references an unknown category`);
    }
    productsPerCategory.set(product.category, (productsPerCategory.get(product.category) || 0) + 1);
    const totalStock = product.variants.reduce((total, variant) => total + variant.stock, 0);
    const lowestVariantPrice = Math.min(...product.variants.map((variant) => variant.price));
    if (totalStock !== product.inventory_quantity
      || product.in_stock !== (product.inventory_quantity > 0)
      || lowestVariantPrice !== product.price) {
      invalidDataset(`product ${product.id} inventory or base price does not match its variants`);
    }
  }
  if (data.categories.some((category) => productsPerCategory.get(category.name) !== category.product_count)) {
    invalidDataset('category product counts do not match the product records');
  }
  const flatRowsBySku = new Map();
  for (const row of data.variant_rows) {
    const product = productsById.get(row.product_id);
    const variant = variantsBySku.get(row.sku);
    if (!product || !variant || product.sku !== row.parent_sku
      || !product.variants.some((item) => item.sku === row.sku)
      || product.name !== row.title
      || product.brand !== row.brand
      || product.category !== row.category
      || product.product_type !== row.product_type
      || product.status !== row.status
      || variant.price !== row.price
      || variant.compare_at_price !== row.compare_at_price
      || variant.stock !== row.stock) {
      invalidDataset(`flat variant ${row.sku || '(missing SKU)'} does not match its nested product variant`);
    }
    flatRowsBySku.set(row.sku, row);
  }
  if (flatRowsBySku.size !== variants.length) invalidDataset('flat variant view is incomplete');

  return {
    counts: actualCounts,
    products,
    variants,
    flatRowsBySku,
    categories: data.categories,
    metadata
  };
};

const datasetUrl = (revision = process.env.HUGGINGFACE_DATASET_REVISION || DEFAULT_DATASET_REVISION) => {
  if (!/^[a-f0-9]{40}$/i.test(revision)) {
    throw Object.assign(new Error('HUGGINGFACE_DATASET_REVISION must be a 40-character commit SHA'), { statusCode: 500 });
  }
  return `https://huggingface.co/datasets/${DATASET_ID}/resolve/${revision}/${DATASET_FILE}?download=true`;
};

const fetchDataset = async () => {
  const revision = process.env.HUGGINGFACE_DATASET_REVISION || DEFAULT_DATASET_REVISION;
  const response = await fetch(datasetUrl(revision), { signal: AbortSignal.timeout(30000) });
  if (!response.ok) {
    throw Object.assign(new Error(`Hugging Face dataset download failed with HTTP ${response.status}`), { statusCode: 502 });
  }
  const contentLength = Number(response.headers.get('content-length') || 0);
  if (contentLength > 20 * 1024 * 1024) {
    throw Object.assign(new Error('Hugging Face dataset file exceeded the 20 MB import limit'), { statusCode: 413 });
  }
  let data;
  try {
    data = await response.json();
  } catch {
    throw Object.assign(new Error('Hugging Face returned invalid JSON for the catalogue dataset'), { statusCode: 502 });
  }
  return { data, revision };
};

module.exports = { DATASET_ID, DEFAULT_DATASET_REVISION, datasetUrl, fetchDataset, validateDataset };
