import { Heart } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useState } from 'react';
import { useAuth } from '../context/useAuth';
import { Feedback } from './ui';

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
    <article className="relative overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <Link to={`/product/${product._id}`} className="relative block aspect-[4/3] overflow-hidden bg-brand-soft">
        <img className="size-full object-cover" src={product.images?.[0] || 'https://placehold.co/600x450/fff0ef/ad2721?text=Campus+Cart'} alt={product.title}/>
        <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-ink">{product.condition}</span>
      </Link>
      <button disabled={saving} aria-pressed={isSaved} className={`absolute right-3 top-3 grid size-10 place-items-center rounded-full bg-white shadow-sm transition hover:text-brand disabled:opacity-60 ${isSaved ? 'text-brand' : 'text-muted'}`} onClick={toggleWish} aria-label={isSaved ? 'Remove from wishlist' : 'Save listing'}><Heart size={18} fill={isSaved ? 'currentColor' : 'none'}/></button>
      <div className="p-4">
        <Link className="font-semibold text-ink hover:text-brand" to={`/product/${product._id}`}><h3 className="truncate">{product.title}</h3></Link>
        <div className="mt-2 flex justify-between gap-2 text-xs text-muted"><span className="truncate">{product.category}</span><span className="truncate">{product.location}</span></div>
        <strong className="mt-3 block text-lg text-brand">₹{Number(product.price).toLocaleString('en-IN')}</strong>
        {error && <Feedback className="mt-3">{error}</Feedback>}
      </div>
    </article>
  );
}
