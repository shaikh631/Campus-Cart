import { PackageCheck, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import CatalogueImage from './CatalogueImage';

const formatPrice = (value, currency) => {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(Number(value));
  } catch {
    return `${currency} ${Number(value).toFixed(2)}`;
  }
};

export default function CatalogueProductCard({ product }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <Link to={`/catalogue/${product._id}`} className="relative block aspect-[4/3] overflow-hidden bg-gradient-to-br from-brand-soft via-white to-amber-50">
        <CatalogueImage product={product}/>
        <span className="absolute left-3 top-3 rounded-full border border-brand/10 bg-white/95 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-brand">Catalogue Product</span>
      </Link>
      <div className="p-4">
        <div className="flex items-center justify-between gap-3 text-xs text-muted">
          <span className="truncate">{product.brand || 'Unbranded'}</span>
          <span className="inline-flex shrink-0 items-center gap-1"><PackageCheck size={14}/>{product.availability?.replaceAll('_', ' ')}</span>
        </div>
        <Link className="mt-2 block font-semibold text-ink hover:text-brand" to={`/catalogue/${product._id}`}><h2 className="line-clamp-2 min-h-12">{product.name}</h2></Link>
        <div className="mt-2 flex items-center justify-between gap-2 text-xs text-muted">
          <span className="truncate">{product.category}</span>
          {product.ratingAverage !== null && product.ratingAverage !== undefined
            && <span className="inline-flex shrink-0 items-center gap-1"><Star size={13} className="fill-amber-400 text-amber-400"/>{Number(product.ratingAverage).toFixed(1)} ({product.reviewCount})</span>}
        </div>
        <strong className="mt-3 block text-lg text-brand">{formatPrice(product.price, product.currency)}</strong>
        <p className="mt-1 text-xs text-muted">{product.inventoryQuantity} in catalogue stock · demo only</p>
      </div>
    </article>
  );
}
