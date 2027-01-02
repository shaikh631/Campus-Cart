import { Heart } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useState } from 'react';
import { useAuth } from '../context/useAuth';
import { Feedback } from './ui';
import MarketplaceProductImage from './MarketplaceProductImage';

export default function ProductCard({ product, saved = false, onWishChange }) {
  const [isSaved, setIsSaved] = useState(saved);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toggleWish = async (event) => {
    event.preventDefault();
    if (!user) return navigate('/login', { state: { from: location.pathname } });
    setSaving(true);
    setError('');
    try {
      if (isSaved) await api.delete(`/wishlist/${product._id}`);
      else await api.post(`/wishlist/${product._id}`);
      setIsSaved(!isSaved);
      onWishChange?.();
    } catch (requestError) {
      setError(requestError.message || 'Could not update your wishlist.');
    } finally {
      setSaving(false);
    }
  };
  return (
    <article className="group relative min-w-0">
      <Link to={`/product/${product._id}`} className="group relative block aspect-[4/3] overflow-hidden rounded-[22px] bg-[#f5f5f5]">
        <MarketplaceProductImage product={product}/>
        <span className="absolute left-3 top-3 max-w-[75%] truncate rounded-full bg-white/95 px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-muted shadow-sm">{product.category}</span>
      </Link>
      <button disabled={saving} aria-pressed={isSaved} className={`absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-white/95 shadow-sm transition hover:text-brand disabled:opacity-60 ${isSaved ? 'text-brand' : 'text-muted'}`} onClick={toggleWish} aria-label={isSaved ? 'Remove from wishlist' : 'Save listing'}><Heart size={17} fill={isSaved ? 'currentColor' : 'none'}/></button>
      <div className="pt-3">
        <Link className="font-semibold text-ink hover:text-brand" to={`/product/${product._id}`}><h3 className="truncate">{product.title}</h3></Link>
        <p className="mt-1 line-clamp-2 min-h-10 text-sm leading-5 text-muted">{product.description || `${product.condition}${product.location ? ` · ${product.location}` : ''}`}</p>
        <div className="mt-3 flex items-center justify-between gap-3">
          <strong className="text-base font-semibold text-ink">₹{Number(product.price).toLocaleString('en-IN')}</strong>
          <span className="truncate text-xs text-muted">{product.location}</span>
        </div>
        {error && <Feedback className="mt-3">{error}</Feedback>}
      </div>
    </article>
  );
}
