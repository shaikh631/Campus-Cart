const decimalString = (value) => value === null || value === undefined ? null : value.toString();

const serializeCatalogueVariant = (variant) => ({
  ...variant,
  price: decimalString(variant.price),
  compareAtPrice: decimalString(variant.compareAtPrice),
  costPrice: decimalString(variant.costPrice)
});

const serializeCatalogueProduct = (product) => {
  const source = typeof product.toObject === 'function' ? product.toObject() : product;
  return {
    ...source,
    price: decimalString(source.price),
    compareAtPrice: decimalString(source.compareAtPrice),
    costPrice: decimalString(source.costPrice),
    ...(Array.isArray(source.variants) && { variants: source.variants.map(serializeCatalogueVariant) })
  };
};

module.exports = { serializeCatalogueProduct, serializeCatalogueVariant };
