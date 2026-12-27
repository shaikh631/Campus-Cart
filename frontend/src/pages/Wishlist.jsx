import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import { Button, PageState } from '../components/ui';

export default function Wishlist() {
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState({ key: null, products: [], error: '' });
  const loading = result.key !== retryCount;
  const products = loading ? [] : result.products;
  const error = loading ? '' : result.error;

  useEffect(() => {
    let current = true;
    api.get('/wishlist')
      .then(({ data }) => { if (current) setResult({ key: retryCount, products: data.data.products, error: '' }); })
      .catch((requestError) => { if (current) setResult({ key: retryCount, products: [], error: requestError.message || 'Unable to load your wishlist.' }); });
    return () => { current = false; };
  }, [retryCount]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8"><span className="text-xs font-bold uppercase tracking-[.16em] text-brand">Saved items</span><h1 className="mt-2 text-3xl font-bold">Wishlist</h1></div>
      {loading ? <PageState loading title="Loading your wishlist" />
        : error ? <PageState title="Wishlist couldn’t be loaded" message={error} action={<Button onClick={() => setRetryCount((count) => count + 1)}>Try again</Button>} />
          : products.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{products.map((product) => <ProductCard key={product._id} product={product} saved onWishChange={() => setRetryCount((count) => count + 1)}/>)}</div>
            : <PageState title="Your wishlist is empty" message="Save items you want to come back to." action={<Link className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-3 font-semibold text-white hover:bg-brand-dark" to="/marketplace"><Heart size={17}/>Explore marketplace</Link>} />}
    </div>
  );
}
