import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Search } from 'lucide-react';
import api from '../services/api';
import ProductCard from '../components/ProductCard';

const categories = ['Books and Study Materials','Electronics','Bicycles','Furniture','Hostel Essentials','Clothing','Sports Equipment','Others'];
const conditions = ['Brand New','Like New','Good','Fair'];

export default function Marketplace() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(params.get('search') || '');

  useEffect(() => {
    setLoading(true);
    api.get('/products', { params: Object.fromEntries(params.entries()) })
      .then(({ data }) => { setProducts(data.data.items); setPagination(data.data.pagination); })
      .catch(() => { setProducts([]); setPagination({ page:1, pages:1 }); })
      .finally(() => setLoading(false));
  }, [params]);

  const setFilter = (key, value) => { const next = new URLSearchParams(params); value ? next.set(key,value) : next.delete(key); next.delete('page'); setParams(next); };
  const submitSearch = (event) => { event.preventDefault(); setFilter('search', search); };

  return <div className="market-page">
    <div className="market-header"><div><span className="eyebrow">Campus marketplace</span><h1>Find your next great deal</h1></div><form className="market-search" onSubmit={submitSearch}><Search size={18}/><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Search listings"/><button>Search</button></form></div>
    <div className="market-layout"><aside className="filters"><div className="filter-title"><Filter size={18}/><strong>Filters</strong></div><label>Category<select value={params.get('category') || ''} onChange={(e)=>setFilter('category',e.target.value)}><option value="">All categories</option>{categories.map((item)=><option key={item}>{item}</option>)}</select></label><label>Condition<select value={params.get('condition') || ''} onChange={(e)=>setFilter('condition',e.target.value)}><option value="">Any condition</option>{conditions.map((item)=><option key={item}>{item}</option>)}</select></label><div className="price-filters"><label>Min price<input type="number" min="0" value={params.get('minPrice') || ''} onChange={(e)=>setFilter('minPrice',e.target.value)}/></label><label>Max price<input type="number" min="0" value={params.get('maxPrice') || ''} onChange={(e)=>setFilter('maxPrice',e.target.value)}/></label></div><label>Sort by<select value={params.get('sort') || 'newest'} onChange={(e)=>setFilter('sort',e.target.value)}><option value="newest">Newest</option><option value="price_asc">Lowest price</option><option value="price_desc">Highest price</option></select></label><button className="clear-button" onClick={()=>setParams({})}>Clear filters</button></aside>
    <section className="market-results"><div className="results-top"><strong>{loading ? 'Loading...' : `${pagination.total ?? products.length} listings`}</strong></div>{products.length ? <div className="product-grid">{products.map((product)=><ProductCard key={product._id} product={product}/>)}</div>:<div className="empty-state"><h3>No listings found</h3><p>Try changing your search or filters.</p></div>}
    {pagination.pages > 1 && <div className="pagination">{Array.from({length:pagination.pages},(_,i)=>i+1).map((page)=><button className={page===pagination.page?'active':''} key={page} onClick={()=>setFilter('page',String(page))}>{page}</button>)}</div>}</section></div>
  </div>;
}
