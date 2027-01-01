import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, PackageCheck, Star } from 'lucide-react';
import api from '../services/api';
import CatalogueProductCard from '../components/CatalogueProductCard';
import CatalogueImage from '../components/CatalogueImage';
import { Button, PageState } from '../components/ui';

const formatPrice = (value, currency) => {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(value));
  } catch {
    return `${currency} ${Number(value).toFixed(2)}`;
  }
};

export default function CatalogueProductDetails() {
  const { id } = useParams();
  const [result, setResult] = useState({ id: null, product: null, error: '' });
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [similar, setSimilar] = useState({ productId: null, products: [], error: '', loading: false });
  const [retryCount, setRetryCount] = useState(0);
  const loading = result.id !== id;
  const error = loading ? '' : result.error;
  const product = loading ? null : result.product;

  useEffect(() => {
    let current = true;
    api.get(`/products/catalogue/${id}`)
      .then(({ data }) => {
        if (current) {
          setResult({ id, product: data.data.product, error: '' });
          setSelectedVariantId(data.data.product.variants?.[0]?._id || '');
        }
      })
      .catch((requestError) => {
        if (current) setResult({ id, product: null, error: requestError.message || 'Catalogue product could not be loaded.' });
      });
    return () => { current = false; };
  }, [id, retryCount]);

  useEffect(() => {
    if (!product) return undefined;
    let current = true;
    api.get(`/ai/catalogue/${product._id}/similar`)
      .then(({ data }) => {
        if (current) setSimilar({ productId: product._id, products: data.data.products, error: '', loading: false });
      })
      .catch((requestError) => {
        if (current) setSimilar({ productId: product._id, products: [], error: requestError.message || 'AI similar-product suggestions are unavailable.', loading: false });
      });
    return () => { current = false; };
  }, [product]);

  const retry = () => {
    setResult({ id: null, product: null, error: '' });
    setRetryCount((count) => count + 1);
  };
  const selectedVariant = product?.variants?.find((variant) => variant._id === selectedVariantId) || product?.variants?.[0];
  const displayPrice = selectedVariant?.price || product?.price;
  const stock = selectedVariant ? selectedVariant.stock : product?.inventoryQuantity;
  if (loading) return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6"><PageState loading title="Loading catalogue product"/></div>;
  if (error || !product) {
    return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6"><PageState title="Catalogue product couldn’t be loaded" message={error || 'Product not found.'} action={<div className="flex justify-center gap-3"><Button variant="secondary" onClick={() => window.history.back()}>Go back</Button><Button onClick={retry}>Try again</Button></div>}/></div>;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Link to="/catalogue" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-brand"><ArrowLeft size={16}/>Back to catalogue</Link>
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="relative aspect-square overflow-hidden rounded-3xl border border-line">
          <CatalogueImage product={product}/>
        </div>
        <section>
          <span className="inline-flex rounded-full border border-brand/20 bg-brand-soft px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand">Catalogue Product · Demo only</span>
          <p className="mt-5 text-sm font-semibold text-muted">{product.brand || 'Unbranded'} · {product.category}</p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{product.name}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-muted">
            {product.ratingAverage !== null && product.ratingAverage !== undefined && <span className="inline-flex items-center gap-1"><Star size={16} className="fill-amber-400 text-amber-400"/>{Number(product.ratingAverage).toFixed(1)} ({product.reviewCount} reviews)</span>}
            <span className="inline-flex items-center gap-1"><PackageCheck size={16}/>{product.availability.replaceAll('_', ' ')}</span>
            <span>SKU {selectedVariant?.sku || product.sku}</span>
          </div>
          <p className="mt-5 text-3xl font-bold text-brand">{formatPrice(displayPrice, product.currency)}</p>
          {product.compareAtPrice && <p className="mt-1 text-sm text-muted">Catalogue comparison price: {formatPrice(product.compareAtPrice, product.currency)}</p>}
          <p className="mt-4 leading-7 text-muted">{product.description}</p>

          {product.variants?.length > 0 && <label className="mt-6 flex max-w-lg flex-col gap-2 text-sm font-semibold">
            Select variant
            <select className="rounded-xl border border-line bg-white px-4 py-3" value={selectedVariant?._id || ''} onChange={(event) => setSelectedVariantId(event.target.value)}>
              {product.variants.map((variant) => <option key={variant._id} value={variant._id}>{variant.variantTitle || variant.title} · {variant.sku} · {formatPrice(variant.price, variant.currency)} · stock {variant.stock}</option>)}
            </select>
          </label>}
          <p className="mt-3 text-sm text-muted">{stock} units on catalogue record · {product.availability}</p>
          {product.options?.length > 0 && <div className="mt-5 flex flex-wrap gap-2">{product.options.map((option) => <span key={option.name} className="rounded-full bg-canvas px-3 py-1.5 text-xs text-muted">{option.name}: {option.values?.join(', ')}</span>)}</div>}

          <div className="mt-7 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            This Hugging Face catalogue entry is synthetic reference data. It has no seller or checkout and cannot be used for a purchase, payment, wishlist, or chat.
          </div>
          <div className="mt-6 grid gap-2 rounded-2xl border border-line p-4 text-sm text-muted sm:grid-cols-2">
            <span>Product SKU: {product.sku}</span><span>Product type: {product.productType || 'Not specified'}</span>
            <span>Inventory total: {product.inventoryQuantity}</span><span>Low-stock threshold: {product.lowStockThreshold}</span>
            {product.dimensions && <span className="sm:col-span-2">Packed dimensions: {product.dimensions.weight_g} g · {product.dimensions.length_cm} × {product.dimensions.width_cm} × {product.dimensions.height_cm} cm</span>}
          </div>
        </section>
      </div>

      <section className="mt-12 border-t border-line pt-8" aria-labelledby="similar-catalogue-heading">
        <h2 id="similar-catalogue-heading" className="text-xl font-bold">AI-suggested similar catalogue products</h2>
        {similar.productId !== product._id || similar.loading ? <PageState loading title="Finding similar products" className="mt-4 min-h-32"/>
          : similar.error ? <p role="status" className="mt-4 text-sm text-muted">{similar.error}</p>
            : similar.products.length ? <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{similar.products.map((item) => <CatalogueProductCard key={item._id} product={item}/>)}</div>
              : <p className="mt-4 text-sm text-muted">No similar catalogue products were found.</p>}
      </section>
    </div>
  );
}
