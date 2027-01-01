const category = {
  name: 'Electronics & Accessories',
  slug: 'electronics-accessories',
  sku_prefix: 'ELEC-',
  product_count: 2
};

const products = [
  {
    id: 'prod_001',
    uuid: 'product-uuid-001',
    sku: 'ELEC-ONE',
    name: 'Wireless Headphones',
    slug: 'wireless-headphones',
    brand: 'Aptdot Sample Goods',
    description: 'Wireless over-ear headphones.',
    category: category.name,
    product_type: 'Headphones',
    status: 'active',
    tags: ['audio', 'wireless'],
    options: [{ name: 'Color', values: ['Black'] }],
    price: 99.99,
    compare_at_price: 129.99,
    cost_price: 35.5,
    currency: 'USD',
    in_stock: true,
    inventory_quantity: 3,
    low_stock_threshold: 1,
    availability: 'in_stock',
    availability_date: null,
    rating: { average: 4.5, review_count: 12 },
    dimensions: { weight_g: 250, length_cm: 18.5, width_cm: 15, height_cm: 8 },
    variants: [{
      variant_id: 'var_001_black',
      uuid: 'variant-uuid-001',
      sku: 'ELEC-ONE-BLK',
      title: 'Black',
      options: { Color: 'Black' },
      price: 99.99,
      compare_at_price: 129.99,
      stock: 3
    }],
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-02T00:00:00.000Z'
  },
  {
    id: 'prod_002',
    uuid: 'product-uuid-002',
    sku: 'ELEC-TWO',
    name: 'Portable Speaker',
    slug: 'portable-speaker',
    brand: 'Aptdot Sample Goods',
    description: 'Compact portable speaker.',
    category: category.name,
    product_type: 'Audio',
    status: 'active',
    tags: ['audio'],
    options: [],
    price: 49,
    compare_at_price: null,
    cost_price: 20,
    currency: 'USD',
    in_stock: true,
    inventory_quantity: 5,
    low_stock_threshold: 1,
    availability: 'in_stock',
    availability_date: null,
    rating: { average: 4.2, review_count: 8 },
    dimensions: { weight_g: 300, length_cm: 12, width_cm: 8, height_cm: 5 },
    variants: [
      { variant_id: 'var_002_black', uuid: 'variant-uuid-002', sku: 'ELEC-TWO-BLK', title: 'Black', options: { Color: 'Black' }, price: 49, compare_at_price: null, stock: 3 },
      { variant_id: 'var_002_blue', uuid: 'variant-uuid-003', sku: 'ELEC-TWO-BLU', title: 'Blue', options: { Color: 'Blue' }, price: 50, compare_at_price: null, stock: 2 }
    ],
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-02T00:00:00.000Z'
  }
];

const variant_rows = products.flatMap((product) => product.variants.map((variant) => ({
  product_id: product.id,
  handle: product.slug,
  title: product.name,
  variant_title: variant.title,
  sku: variant.sku,
  parent_sku: product.sku,
  brand: product.brand,
  category: product.category,
  product_type: product.product_type,
  status: product.status,
  tags: product.tags.join(', '),
  option1_name: 'Color',
  option1_value: variant.title,
  option2_name: null,
  option2_value: null,
  option3_name: null,
  option3_value: null,
  price: variant.price,
  compare_at_price: variant.compare_at_price,
  cost_price: product.cost_price,
  currency: product.currency,
  stock: variant.stock,
  availability: variant.stock ? 'in_stock' : 'out_of_stock',
  weight_g: product.dimensions.weight_g,
  length_cm: product.dimensions.length_cm,
  width_cm: product.dimensions.width_cm,
  height_cm: product.dimensions.height_cm
})));

module.exports = {
  $schema: 'https://example.test/schema.json',
  metadata: {
    total_products: products.length,
    total_variants: variant_rows.length,
    categories_count: 1,
    currency: 'USD',
    units: { weight: 'g', dimensions: 'cm' }
  },
  categories: [category],
  products,
  variant_rows
};
