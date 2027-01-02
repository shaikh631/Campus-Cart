import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Search } from 'lucide-react';
import api from '../services/api';
import CatalogueProductCard from '../components/CatalogueProductCard';
import { Button, PageState, Select } from '../components/ui';
import { useAuth } from '../context/useAuth';

const emptyPage = { key: '', items: [], pagination: { page: 1, pages: 1, total: 0 }, error: '' };
const availabilityOptions = [
  ['in_stock', 'In stock'],
  ['out_of_stock', 'Out of stock'],
  ['preorder', 'Preorder'],
  ['backorder', 'Backorder']
];

export default function CatalogueMarketplace() {
  const [params, setParams] = useSearchParams();
  const { user } = useAuth();
  const [page, setPage] = useState(emptyPage);
  const [catalogueOptions, setCatalogueOptions] = useState({ categories: [], brands: [], error: '' });
  const [recommendations, setRecommendations] = useState({ userId: null, products: [], error: '', message: '' });
  const [retryCount, setRetryCount] = useState(0);
  const query = params.toString();
  const requestKey = `${query}:${retryCount}`;
  const loading = page.key !== requestKey;
  const error = loading ? '' : page.error;
  const products = loading ? [] : page.items;
  const pagination = loading ? emptyPage.pagination : page.pagination;
  const searchValue = params.get('search') || '';
  const userId = user?.id;

  useEffect(() => {
    let current = true;
    api.get('/products/catalogue/categories')
      .then(({ data }) => {
        if (current) setCatalogueOptions({ categories: data.data.categories, brands: data.data.brands, error: '' });
      })
      .catch((requestError) => {
        if (current) setCatalogueOptions({ categories: [], brands: [], error: requestError.message || 'Catalogue filters could not be loaded.' });
      });
    return () => { current = false; };
  }, []);

  useEffect(() => {
    let current = true;
    const queryParams = Object.fromEntries(new URLSearchParams(query));
    const semanticSearch = queryParams.semantic === '1';
    const request = semanticSearch
      ? api.post('/ai/search', {
        scope: 'catalogue',
        query: queryParams.search,
        page: queryParams.page,
        limit: queryParams.limit,
        sort: queryParams.sort || 'relevance',
        filters: {
          category: queryParams.category,
          brand: queryParams.brand,
          availability: queryParams.availability,
          minRating: queryParams.minRating,
          minPrice: queryParams.minPrice,
          maxPrice: queryParams.maxPrice
        }
      })
      : api.get('/products/catalogue', { params: queryParams });
    request
      .then(({ data }) => {
        if (current) setPage({ key: requestKey, items: data.data.items, pagination: data.data.pagination, error: '' });
      })
      .catch((requestError) => {
        if (current) setPage({ ...emptyPage, key: requestKey, error: requestError.message || 'Catalogue products could not be loaded.' });
      });
    return () => { current = false; };
  }, [query, requestKey]);

  useEffect(() => {
    if (!userId) return undefined;
    let current = true;
    api.get('/ai/recommendations', { params: { source: 'catalogue' } })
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
          error: requestError.message || 'Catalogue recommendations are unavailable.',
          message: ''
        });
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
  const recommended = recommendations.userId === userId ? recommendations : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div>
          <span className="text-xs font-bold uppercase tracking-[.16em] text-brand">Explore catalogue</span>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Product inspiration, clearly separate</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted">Explore a synthetic product catalogue with searchable variants and stock details. Catalogue products are for discovery only and cannot be purchased.</p>
        </div>
        <form key={searchValue} className="flex w-full items-center gap-2 rounded-xl border border-line bg-white p-2 shadow-sm md:max-w-md" onSubmit={submitSearch}>
          <Search className="ml-2 shrink-0 text-muted" size={18}/>
          <input className="min-w-0 flex-1 bg-transparent px-2 py-2 outline-none" name="search" defaultValue={searchValue} aria-label="Search catalogue" placeholder="Search catalogue products"/>
          <Button type="submit"><Search size={16}/>Search</Button>
        </form>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="grid gap-4 rounded-2xl border border-line bg-white p-5">
          <div className="flex items-center gap-2 font-semibold"><Filter size={18} className="text-brand"/>Filters</div>
          {catalogueOptions.error && <p className="text-xs text-red-700">{catalogueOptions.error}</p>}
          <Select label="Category" value={params.get('category') || ''} onChange={(event) => setFilter('category', event.target.value)}>
            <option value="">All categories</option>
            {catalogueOptions.categories.map((item) => <option key={item._id} value={item.name}>{item.name}</option>)}
          </Select>
          <Select label="Brand" value={params.get('brand') || ''} onChange={(event) => setFilter('brand', event.target.value)}>
            <option value="">All brands</option>
            {catalogueOptions.brands.map((brand) => <option key={brand} value={brand}>{brand}</option>)}
          </Select>
          <Select label="Availability" value={params.get('availability') || ''} onChange={(event) => setFilter('availability', event.target.value)}>
            <option value="">Any availability</option>
            {availabilityOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          <Select label="Minimum rating" value={params.get('minRating') || ''} onChange={(event) => setFilter('minRating', event.target.value)}>
            <option value="">Any rating</option>
            {[4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating}+ stars</option>)}
          </Select>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5 text-sm font-medium">Min price<input className="min-w-0 rounded-xl border border-line px-3 py-3 focus:border-brand focus:outline-none" type="number" min="0" value={params.get('minPrice') || ''} onChange={(event) => setFilter('minPrice', event.target.value)}/></label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">Max price<input className="min-w-0 rounded-xl border border-line px-3 py-3 focus:border-brand focus:outline-none" type="number" min="0" value={params.get('maxPrice') || ''} onChange={(event) => setFilter('maxPrice', event.target.value)}/></label>
          </div>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" className="accent-brand" checked={params.get('semantic') === '1'} disabled={!searchValue} onChange={(event) => setFilter('semantic', event.target.checked ? '1' : '')}/>
            Search by relevance (local)
          </label>
          <Select label="Sort by" value={params.get('sort') || (searchValue ? 'relevance' : 'newest')} onChange={(event) => setFilter('sort', event.target.value)}>
            <option value="newest">Recently added</option>
            <option value="price_asc">Lowest price</option>
            <option value="price_desc">Highest price</option>
            <option value="rating_desc">Highest rating</option>
            <option value="name_asc">Name</option>
            {searchValue && <option value="relevance">Most relevant</option>}
          </Select>
          <Button variant="subtle" className="justify-start px-0" onClick={() => setParams({})}>Clear filters</Button>
        </aside>

        <section className="min-w-0">
          <div className="mb-4 min-h-6 text-sm font-semibold text-muted" aria-live="polite">
            {loading ? 'Loading catalogue…' : error ? '' : `${pagination.total} catalogue products`}
          </div>
          {loading ? <PageState loading title="Loading catalogue products"/>
            : error ? <PageState title="Catalogue couldn’t be loaded" message={error} action={<Button onClick={retry}>Try again</Button>}/>
              : products.length ? <>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{products.map((product) => <CatalogueProductCard key={product._id} product={product}/>)}</div>
                {pagination.pages > 1 && <nav className="mt-8 flex flex-wrap justify-center gap-2" aria-label="Catalogue pages">
                  {Array.from({ length: pagination.pages }, (_, index) => index + 1).map((pageNumber) => (
                    <Button key={pageNumber} variant={pageNumber === pagination.page ? 'primary' : 'secondary'} aria-current={pageNumber === pagination.page ? 'page' : undefined} onClick={() => setFilter('page', String(pageNumber))}>{pageNumber}</Button>
                  ))}
                </nav>}
              </> : <PageState title="No catalogue products found" message="Try adjusting the filters or ask an administrator to import the catalogue."/>}

          {user && <section className="mt-12 border-t border-line pt-8" aria-labelledby="catalogue-recommendations-heading">
            <div className="mb-4">
              <h2 id="catalogue-recommendations-heading" className="text-xl font-bold">Catalogue recommendations</h2>
              <p className="mt-1 text-sm text-muted">Ranked from imported catalogue records and your marketplace category interests. These are demo products, not purchasable listings.</p>
            </div>
            {!recommended || recommendations.userId !== userId ? <PageState loading title="Finding catalogue recommendations" className="min-h-32"/>
              : recommended.error ? <p role="status" className="text-sm text-muted">{recommended.error}</p>
                : recommended.products.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{recommended.products.map((product) => <CatalogueProductCard key={product._id} product={product}/>)}</div>
                  : <p className="text-sm text-muted">{recommended.message || 'No catalogue recommendations are available yet.'}</p>}
          </section>}
        </section>
      </div>
    </div>
  );
}
