import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { Button, Feedback, PageState } from '../components/ui';
import MarketplaceProductImage from '../components/MarketplaceProductImage';

export default function ManageListings() {
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState({ key: null, products: [], error: '' });
  const [actionError, setActionError] = useState('');
  const [pendingId, setPendingId] = useState('');
  const loading = result.key !== retryCount;
  const products = loading ? [] : result.products;
  const error = loading ? '' : result.error;

  useEffect(() => {
    let current = true;
    api.get('/products/mine')
      .then(({ data }) => { if (current) setResult({ key: retryCount, products: data.data.products, error: '' }); })
      .catch((requestError) => { if (current) setResult({ key: retryCount, products: [], error: requestError.message || 'Unable to load your listings.' }); });
    return () => { current = false; };
  }, [retryCount]);

  const updateStatus = async (product) => {
    setPendingId(product._id);
    setActionError('');
    try {
      const status = product.status === 'sold' ? 'active' : 'sold';
      const { data } = await api.patch(`/products/${product._id}/status`, { status });
      setResult((current) => ({ ...current, products: current.products.map((item) => item._id === product._id ? data.data.product : item) }));
    } catch (requestError) {
      setActionError(requestError.message || 'Unable to update this listing.');
    } finally {
      setPendingId('');
    }
  };

  const remove = async (product) => {
    if (!window.confirm('Delete this listing?')) return;
    setPendingId(product._id);
    setActionError('');
    try {
      await api.delete(`/products/${product._id}`);
      setResult((current) => ({ ...current, products: current.products.filter((item) => item._id !== product._id) }));
    } catch (requestError) {
      setActionError(requestError.message || 'Unable to delete this listing.');
    } finally {
      setPendingId('');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><span className="text-xs font-bold uppercase tracking-[.16em] text-brand">Seller tools</span><h1 className="mt-2 text-3xl font-bold">My listings</h1></div><Link className="inline-flex min-h-11 items-center rounded-xl bg-brand px-4 py-2.5 font-semibold text-white hover:bg-brand-dark" to="/sell">New listing</Link></div>
      {actionError && <Feedback className="mb-4">{actionError}</Feedback>}
      {loading ? <PageState loading title="Loading your listings" />
        : error ? <PageState title="Listings couldn’t be loaded" message={error} action={<Button onClick={() => setRetryCount((count) => count + 1)}>Try again</Button>} />
          : products.length ? <div className="grid gap-4">
            {products.map((product) => <article className="grid gap-4 rounded-2xl border border-line bg-white p-4 shadow-sm sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:items-center" key={product._id}>
              <div className="aspect-[4/3] w-full overflow-hidden rounded-xl sm:w-[120px]"><MarketplaceProductImage product={product}/></div>
              <div className="min-w-0"><span className={`text-xs font-bold uppercase ${product.status === 'sold' ? 'text-muted' : 'text-brand'}`}>{product.status}</span><h2 className="mt-1 break-words text-lg font-semibold">{product.title}</h2><strong className="text-brand">₹{Number(product.price).toLocaleString('en-IN')}</strong></div>
              <div className="flex flex-wrap gap-2">
                <Link className="rounded-xl border border-line px-3 py-2 text-sm font-semibold hover:bg-brand-soft" to={`/edit-listing/${product._id}`}>Edit</Link>
                <Button variant="secondary" disabled={pendingId === product._id} onClick={() => updateStatus(product)}>{product.status === 'sold' ? 'Mark available' : 'Mark sold'}</Button>
                <Button variant="danger" disabled={pendingId === product._id} onClick={() => remove(product)}>Delete</Button>
              </div>
            </article>)}
          </div> : <PageState title="No listings yet" message="Create a listing to start selling on campus." action={<Link className="inline-flex rounded-xl bg-brand px-4 py-3 font-semibold text-white hover:bg-brand-dark" to="/sell">Create listing</Link>} />}
    </div>
  );
}
