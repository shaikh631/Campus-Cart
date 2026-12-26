import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import ProductCard from '../components/ProductCard';

export default function Wishlist(){
  const [products,setProducts]=useState([]);
  const [loading,setLoading]=useState(true);
  const load=()=>api.get('/wishlist').then(({data})=>setProducts(data.data.products)).finally(()=>setLoading(false));
  useEffect(load,[]);
  return <div className="account-page"><div className="account-heading"><span className="eyebrow">Saved items</span><h1>Wishlist</h1></div>{loading?<div className="page-loader">Loading wishlist...</div>:products.length?<div className="product-grid">{products.map((product)=><ProductCard key={product._id} product={product} saved onWishChange={load}/>)}</div>:<div className="empty-state"><Heart size={38}/><h3>Your wishlist is empty</h3><p>Save items you want to come back to.</p><Link className="primary-button" to="/marketplace">Explore marketplace</Link></div>}</div>;
}
