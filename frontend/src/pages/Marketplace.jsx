import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Search } from 'lucide-react';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import { Button, PageState, Select } from '../components/ui';
import { useAuth } from '../context/useAuth';

const categories = ['Electronics', 'Books and Study Materials', 'Notes', 'Fashion', 'Accessories', 'Hostel Essentials', 'Bicycles', 'Furniture', 'Clothing', 'Sports Equipment', 'Others'];
const quickCategories = [
  { value: 'Electronics', label: 'Electronics' },
  { value: 'Books and Study Materials', label: 'Books & Study' },
  { value: 'Bicycles', label: 'Bikes' },
  { value: 'Accessories', label: 'Accessories' }
];
const conditions = ['Brand New', 'Like New', 'Good', 'Fair'];
const emptyPage = { query: null, products: [], pagination: { page: 1, pages: 1, total: 0 }, error: '' };

export default function Marketplace() {
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const [page, setPage] = useState(emptyPage);
  const [recent, setRecent] = useState({ userId: null, products: [], error: '' });
  const [recommendations, setRecommendations] = useState({ userId: null, products: [], error: '', message: '' });
  const [retryCount, setRetryCount] = useState(0);
  const query = params.toString();
  const requestKey = `${query}:${retryCount}`;
  const loading = page.query !== requestKey;
  const error = page.query === requestKey ? page.error : '';
  const products = page.query === requestKey ? page.products : [];
  const pagination = page.query === requestKey ? page.pagination : emptyPage.pagination;
  const searchValue = params.get('search') || '';
  const userId = user?.id ?? user?._id;
  const selectedCategory = params.get('category') || '';
  const activeFilterCount = ['category', 'condition', 'college', 'minPrice', 'maxPrice', 'semantic']
    .filter((key) => params.get(key)).length;
  const recentLoading = Boolean(userId && recent.userId !== userId);
  const recentError = recent.userId === userId ? recent.error : '';
  const recentProducts = recent.userId === userId ? recent.products : [];
  const recommendationsLoading = Boolean(userId && recommendations.userId !== userId);
  const recommendationsError = recommendations.userId === userId ? recommendations.error : '';
  const recommendedProducts = recommendations.userId === userId ? recommendations.products : [];
  const recommendationsMessage = recommendations.userId === userId ? recommendations.message : '';

  useEffect(() => {
    let current = true;
    const queryParams = Object.fromEntries(new URLSearchParams(query));
    const semanticSearch = queryParams.semantic === '1';
    const request = semanticSearch
      ? api.post('/ai/search', {
        query: queryParams.search,
        page: queryParams.page,
        limit: queryParams.limit,
        sort: queryParams.sort,
        filters: {
          category: queryParams.category,
          condition: queryParams.condition,
          college: queryParams.college,
          minPrice: queryParams.minPrice,
          maxPrice: queryParams.maxPrice
        }
      })
      : api.get('/products', { params: queryParams });
    request
      .then(({ data }) => {
        if (current) setPage({ query: requestKey, products: data.data.items, pagination: data.data.pagination, error: '' });
      })
      .catch((requestError) => {
        if (current) setPage({ ...emptyPage, query: requestKey, error: requestError.message || 'Unable to load listings.' });
      });
    return () => { current = false; };
  }, [query, requestKey]);

  useEffect(() => {
    if (!userId) return undefined;
    let current = true;
    api.get('/ai/recommendations')
      .then(({ data }) => {
        if (current) setRecommendations({
          userId,
          products: data.data.products,
          error: '',
          message: data.data.message || ''
        });
      })
      .catch((requestError) => {
        if (current) setRecommendations({
          userId,
          products: [],
          error: requestError.message || 'Unable to load recommendations.',
          message: ''
        });
      });
    return () => { current = false; };
  }, [userId]);

  useEffect(() => {
    if (!userId) return undefined;
    let current = true;
    api.get('/recently-viewed')
      .then(({ data }) => {
        if (current) setRecent({ userId, products: data.data.products, error: '' });
      })
      .catch((requestError) => {
        if (current) setRecent({ userId, products: [], error: requestError.message || 'Unable to load recently viewed listings.' });
      });
    return () => { current = false; };
  }, [userId]);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key === 'search' && !value && next.get('sort') === 'relevance') next.delete('sort');
    next.delete('page');
    setParams(next);
  };

  const submitSearch = (event) => {
    event.preventDefault();
    setFilter('search', new FormData(event.currentTarget).get('search')?.toString().trim() || '');
  };

  const retry = () => setRetryCount((count) => count + 1);

  return (
    <div className="min-h-screen w-full bg-white">
      <div className="w-full px-4 py-8 sm:px-8 lg:px-12 lg:py-10 2xl:px-16">
        <header className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-[.16em] text-brand">Campus marketplace</span>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Store</h1>
            <p className="mt-2 max-w-lg text-sm text-muted">Find useful things from students in your campus community.</p>
          </div>
          <form key={searchValue} className="flex w-full items-center gap-2 rounded-full border border-line bg-white p-1.5 shadow-sm sm:max-w-sm" onSubmit={submitSearch} role="search">
            <Search className="ml-3 shrink-0 text-muted" size={18}/>
            <input className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm outline-none" name="search" defaultValue={searchValue} aria-label="Search listings" placeholder="Search products"/>
            <Button type="submit" className="min-h-9 rounded-full px-4"><Search size={16}/><span className="sr-only sm:not-sr-only">Search</span></Button>
          </form>
        </header>

        <nav className="mb-6 flex flex-wrap gap-2" aria-label="Listing categories">
          <button type="button" aria-pressed={!selectedCategory} onClick={() => setFilter('category', '')} className={`rounded-full border px-4 py-2 text-sm font-medium transition ${!selectedCategory ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:bg-canvas'}`}>All</button>
          {quickCategories.map(({ value, label }) => <button type="button" key={value} aria-pressed={selectedCategory === value} onClick={() => setFilter('category', value)} className={`rounded-full border px-4 py-2 text-sm font-medium transition ${selectedCategory === value ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:bg-canvas'}`}>{label}</button>)}
        </nav>

        <section className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="min-h-6 text-sm font-medium text-muted" aria-live="polite">
              {loading ? 'Loading listings…' : error ? '' : `${pagination.total ?? products.length} listings`}
            </p>
            <div className="flex items-center gap-2">
              <details className="relative">
                <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-lg border border-line bg-white px-3 text-sm font-medium text-ink transition hover:bg-canvas">
                  <Filter size={16}/><span>Filters</span>
                  {activeFilterCount > 0 && <span className="grid size-5 place-items-center rounded-full bg-brand-soft text-xs text-brand">{activeFilterCount}</span>}
                </summary>
                <aside className="absolute right-0 top-full z-20 mt-2 grid max-h-[min(70vh,36rem)] w-[min(22rem,calc(100vw-2rem))] gap-4 overflow-auto rounded-xl border border-line bg-white p-4 shadow-xl" aria-label="Additional filters">
                  <Select label="Category" value={selectedCategory} onChange={(event) => setFilter('category', event.target.value)}>
                    <option value="">All categories</option>
                    {categories.map((item) => <option key={item} value={item}>{item}</option>)}
                  </Select>
                  <Select label="Condition" value={params.get('condition') || ''} onChange={(event) => setFilter('condition', event.target.value)}>
                    <option value="">Any condition</option>
                    {conditions.map((item) => <option key={item} value={item}>{item}</option>)}
                  </Select>
                  <label className="flex flex-col gap-1.5 text-sm font-medium">College
                    <input className="min-w-0 rounded-xl border border-line px-3 py-3 focus:border-brand focus:outline-none" maxLength="100" value={params.get('college') || ''} onChange={(event) => setFilter('college', event.target.value)} placeholder="Filter by college"/>
                  </label>
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input type="checkbox" className="accent-brand" checked={params.get('semantic') === '1'} disabled={!searchValue} onChange={(event) => setFilter('semantic', event.target.checked ? '1' : '')}/>
                    Search by relevance (local)
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1.5 text-sm font-medium">Min price<input className="min-w-0 rounded-xl border border-line px-3 py-3 focus:border-brand focus:outline-none" type="number" min="0" value={params.get('minPrice') || ''} onChange={(event) => setFilter('minPrice', event.target.value)}/></label>
                    <label className="flex flex-col gap-1.5 text-sm font-medium">Max price<input className="min-w-0 rounded-xl border border-line px-3 py-3 focus:border-brand focus:outline-none" type="number" min="0" value={params.get('maxPrice') || ''} onChange={(event) => setFilter('maxPrice', event.target.value)}/></label>
                  </div>
                  <Button variant="subtle" className="justify-start px-0" onClick={() => setParams({})}>Clear filters</Button>
                </aside>
              </details>
              <Select label="Sort listings" className="min-h-10 w-auto rounded-lg px-3 py-2 text-sm" value={params.get('sort') || 'newest'} onChange={(event) => setFilter('sort', event.target.value)}>
                <option value="newest">Newest</option><option value="price_asc">Lowest price</option><option value="price_desc">Highest price</option>
                {searchValue && <option value="relevance">Most relevant</option>}
              </Select>
            </div>
          </div>
          {loading ? (
            <PageState loading title="Loading listings" />
          ) : error ? (
            <PageState title="Listings couldn’t be loaded" message={error} action={<Button onClick={retry}>Try again</Button>} />
          ) : products.length ? (
            <>
              <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 2xl:grid-cols-4">{products.map((product) => <ProductCard key={product._id} product={product}/>)}</div>
              {pagination.pages > 1 && <nav className="mt-8 flex flex-wrap justify-center gap-2" aria-label="Listing pages">
                {Array.from({ length: pagination.pages }, (_, index) => index + 1).map((pageNumber) => (
                  <Button key={pageNumber} variant={pageNumber === pagination.page ? 'primary' : 'secondary'} aria-current={pageNumber === pagination.page ? 'page' : undefined} onClick={() => setFilter('page', String(pageNumber))}>{pageNumber}</Button>
                ))}
              </nav>}
            </>
          ) : (
            <PageState title="No listings found" message="Try changing your search or filters." />
          )}
          {user && <section className="mt-12 border-t border-line pt-8" aria-labelledby="recommendations-heading">
            <div className="mb-4">
              <h2 id="recommendations-heading" className="text-xl font-bold">Recommended for you</h2>
              <p className="mt-1 text-sm text-muted">Based on listings you’ve viewed or saved.</p>
            </div>
            {recommendationsLoading ? <PageState loading title="Finding recommendations" className="min-h-32"/>
              : recommendationsError ? <PageState title="Recommendations unavailable" message={recommendationsError}/>
                : recommendedProducts.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{recommendedProducts.map((product) => <ProductCard key={product._id} product={product}/>)}</div>
                  : <p className="text-sm text-muted">{recommendationsMessage || 'Recommendations will appear as you explore listings.'}</p>}
          </section>}
          {user && <section className="mt-12 border-t border-line pt-8" aria-labelledby="recently-viewed-heading">
            <div className="mb-4">
              <h2 id="recently-viewed-heading" className="text-xl font-bold">Recently viewed</h2>
              <p className="mt-1 text-sm text-muted">Pick up where you left off.</p>
            </div>
            {recentLoading ? <PageState loading title="Loading recently viewed" className="min-h-32"/>
              : recentError ? <PageState title="Recent listings couldn’t be loaded" message={recentError}/>
                : recentProducts.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{recentProducts.map((product) => <ProductCard key={product._id} product={product}/>)}</div>
                  : <p className="text-sm text-muted">Listings you open will appear here.</p>}
          </section>}
        </section>
      </div>
    </div>
  );
}
