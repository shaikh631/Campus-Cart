import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Search } from 'lucide-react';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import { Button, PageState, Select } from '../components/ui';

const categories = ['Books and Study Materials', 'Electronics', 'Bicycles', 'Furniture', 'Hostel Essentials', 'Clothing', 'Sports Equipment', 'Others'];
const conditions = ['Brand New', 'Like New', 'Good', 'Fair'];
const emptyPage = { query: null, products: [], pagination: { page: 1, pages: 1, total: 0 }, error: '' };

export default function Marketplace() {
  const [params, setParams] = useSearchParams();
  const [page, setPage] = useState(emptyPage);
  const [retryCount, setRetryCount] = useState(0);
  const query = params.toString();
  const requestKey = `${query}:${retryCount}`;
  const loading = page.query !== requestKey;
  const error = page.query === requestKey ? page.error : '';
  const products = page.query === requestKey ? page.products : [];
  const pagination = page.query === requestKey ? page.pagination : emptyPage.pagination;
  const searchValue = params.get('search') || '';

  useEffect(() => {
    let current = true;
    api.get('/products', { params: Object.fromEntries(new URLSearchParams(query)) })
      .then(({ data }) => {
        if (current) setPage({ query: requestKey, products: data.data.items, pagination: data.data.pagination, error: '' });
      })
      .catch((requestError) => {
        if (current) setPage({ ...emptyPage, query: requestKey, error: requestError.message || 'Unable to load listings.' });
      });
    return () => { current = false; };
  }, [query, requestKey]);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setParams(next);
  };

  const submitSearch = (event) => {
    event.preventDefault();
    setFilter('search', new FormData(event.currentTarget).get('search')?.toString().trim() || '');
  };

  const retry = () => setRetryCount((count) => count + 1);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div><span className="text-xs font-bold uppercase tracking-[.16em] text-brand">Campus marketplace</span><h1 className="mt-2 text-3xl font-bold sm:text-4xl">Find your next great deal</h1></div>
        <form key={searchValue} className="flex w-full items-center gap-2 rounded-xl border border-line bg-white p-2 shadow-sm md:max-w-md" onSubmit={submitSearch}>
          <Search className="ml-2 shrink-0 text-muted" size={18}/>
          <input className="min-w-0 flex-1 bg-transparent px-2 py-2 outline-none" name="search" defaultValue={searchValue} aria-label="Search listings" placeholder="Search listings"/>
          <Button type="submit"><Search size={16}/>Search</Button>
        </form>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="grid gap-4 rounded-2xl border border-line bg-white p-5">
          <div className="flex items-center gap-2 font-semibold"><Filter size={18} className="text-brand"/>Filters</div>
          <Select label="Category" value={params.get('category') || ''} onChange={(event) => setFilter('category', event.target.value)}>
            <option value="">All categories</option>
            {categories.map((item) => <option key={item} value={item}>{item}</option>)}
          </Select>
          <Select label="Condition" value={params.get('condition') || ''} onChange={(event) => setFilter('condition', event.target.value)}>
            <option value="">Any condition</option>
            {conditions.map((item) => <option key={item} value={item}>{item}</option>)}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5 text-sm font-medium">Min price<input className="min-w-0 rounded-xl border border-line px-3 py-3 focus:border-brand focus:outline-none" type="number" min="0" value={params.get('minPrice') || ''} onChange={(event) => setFilter('minPrice', event.target.value)}/></label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">Max price<input className="min-w-0 rounded-xl border border-line px-3 py-3 focus:border-brand focus:outline-none" type="number" min="0" value={params.get('maxPrice') || ''} onChange={(event) => setFilter('maxPrice', event.target.value)}/></label>
          </div>
          <Select label="Sort by" value={params.get('sort') || 'newest'} onChange={(event) => setFilter('sort', event.target.value)}>
            <option value="newest">Newest</option><option value="price_asc">Lowest price</option><option value="price_desc">Highest price</option>
          </Select>
          <Button variant="subtle" className="justify-start px-0" onClick={() => setParams({})}>Clear filters</Button>
        </aside>

        <section className="min-w-0">
          <div className="mb-4 min-h-6 text-sm font-semibold text-muted" aria-live="polite">
            {loading ? 'Loading listings…' : error ? '' : `${pagination.total ?? products.length} listings`}
          </div>
          {loading ? (
            <PageState loading title="Loading listings" />
          ) : error ? (
            <PageState title="Listings couldn’t be loaded" message={error} action={<Button onClick={retry}>Try again</Button>} />
          ) : products.length ? (
            <>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{products.map((product) => <ProductCard key={product._id} product={product}/>)}</div>
              {pagination.pages > 1 && <nav className="mt-8 flex flex-wrap justify-center gap-2" aria-label="Listing pages">
                {Array.from({ length: pagination.pages }, (_, index) => index + 1).map((pageNumber) => (
                  <Button key={pageNumber} variant={pageNumber === pagination.page ? 'primary' : 'secondary'} aria-current={pageNumber === pagination.page ? 'page' : undefined} onClick={() => setFilter('page', String(pageNumber))}>{pageNumber}</Button>
                ))}
              </nav>}
            </>
          ) : (
            <PageState title="No listings found" message="Try changing your search or filters." />
          )}
        </section>
      </div>
    </div>
  );
}
