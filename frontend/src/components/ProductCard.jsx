import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function ProductCard({ product, saved = false, onWishChange }) {
  const [isSaved, setIsSaved] = useState(saved);
  const { user } = useAuth();
  const toggleWish = async (event) => {
    event.preventDefault();
    if (!user) return;
    try {
      if (isSaved) await api.delete(`/wishlist/${product._id}`);
      else await api.post(`/wishlist/${product._id}`);
      setIsSaved(!isSaved);
      onWishChange?.();
    } catch {
      return;
    }
  };
  return (
    <article className="product-card">
      <Link to={`/product/${product._id}`} className="product-image-wrap">
        <img src={product.images?.[0] || 'https://placehold.co/600x450/e8ede9/66736b?text=Campus+Cart'} alt={product.title}/>
        <span className="condition-pill">{product.condition}</span>
      </Link>
      <button className={`wish-button ${isSaved ? 'active' : ''}`} onClick={toggleWish} aria-label="Save listing"><Heart size={18} fill={isSaved ? 'currentColor' : 'none'}/></button>
      <div className="product-info">
        <Link to={`/product/${product._id}`}><h3>{product.title}</h3></Link>
        <div className="product-meta"><span>{product.category}</span><span>{product.location}</span></div>
        <strong className="price">₹{Number(product.price).toLocaleString('en-IN')}</strong>
      </div>
    </article>
  );
}
