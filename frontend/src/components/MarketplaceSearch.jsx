import { useState } from 'react';
import { Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { CATEGORIES } from '../pages/Home/categories';

export default function MarketplaceSearch() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (category) params.set('category', category);
    navigate(`/marketplace${params.size ? `?${params}` : ''}`);
  };

  return (
    <form
      className="flex min-h-12 w-full overflow-hidden rounded-xl border border-white/15 bg-white shadow-sm focus-within:ring-2 focus-within:ring-champagne/60 sm:min-h-14"
      role="search"
      onSubmit={handleSubmit}
    >
      <label className="flex min-w-0 flex-1 items-center gap-3 px-3 sm:px-5">
        <Search className="shrink-0 text-brand" size={19} aria-hidden="true"/>
        <input
          className="min-w-0 w-full bg-transparent py-3 text-sm text-ink outline-none placeholder:text-muted sm:text-base"
          type="search"
          aria-label="Search listings"
          placeholder="Search books, bikes, electronics..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </label>
      <label className="flex min-w-0 max-w-24 items-center border-l border-line px-1 sm:max-w-none sm:min-w-48 sm:px-3">
        <span className="sr-only">Filter by category</span>
        <select
          className="min-h-full w-full min-w-0 bg-transparent px-1 text-xs text-ink outline-none sm:px-2 sm:text-sm"
          aria-label="Filter by category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          <option value="">All categories</option>
          {CATEGORIES.map(({ name }) => <option key={name} value={name}>{name}</option>)}
        </select>
      </label>
      <button
        className="grid min-w-12 place-items-center bg-champagne px-4 text-midnight transition hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-midnight sm:min-w-14"
        type="submit"
        aria-label="Search"
      >
        <Search size={19} aria-hidden="true"/>
      </button>
    </form>
  );
}
