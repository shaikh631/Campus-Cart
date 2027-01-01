import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Bike, BookOpen, FlaskConical, HeartHandshake, House, MessageCircle, ShieldCheck, UsersRound } from 'lucide-react';
import api from '../../services/api';
import ProductCard from '../../components/ProductCard';
import MarketplaceProductImage from '../../components/MarketplaceProductImage';
import { Button, PageState } from '../../components/ui';
import { CATEGORIES } from './categories';

function SectionHeading({ id, title, description, href, linkText = 'Explore all' }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 id={id} className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h2>
        {description && <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{description}</p>}
      </div>
      {href && <Link className="inline-flex min-h-10 items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold text-brand transition hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand" to={href}>{linkText}<ArrowRight size={16}/></Link>}
    </div>
  );
}

function orderedCategories(products) {
  const present = [...new Set(products.map((product) => product.category).filter(Boolean))];
  return [
    ...CATEGORIES.map(({ name }) => name).filter((name) => present.includes(name)),
    ...present.filter((name) => !CATEGORIES.some((category) => category.name === name))
  ];
}

function CategoryMenu() {
  return (
    <nav className="border-b border-line bg-white" aria-label="Marketplace categories" data-home-section="category-menu">
      <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2.5 sm:px-6">
        <Link className="shrink-0 rounded-full bg-midnight px-4 py-2 text-xs font-semibold text-white transition hover:bg-brand" to="/marketplace">All listings</Link>
        {CATEGORIES.map(({ name }) => (
          <Link className="shrink-0 rounded-full px-3 py-2 text-xs font-semibold text-muted transition hover:bg-brand-soft hover:text-brand" key={name} to={`/marketplace?category=${encodeURIComponent(name)}`}>{name}</Link>
        ))}
        <Link className="shrink-0 rounded-full px-3 py-2 text-xs font-semibold text-muted transition hover:bg-brand-soft hover:text-brand" to="/catalogue">Explore catalogue</Link>
      </div>
    </nav>
  );
}

export { CategoryMenu };

export function TrustStrip() {
  const benefits = [
    { title: 'Student-to-student', detail: 'Find things shared by your campus community.', Icon: UsersRound },
    { title: 'Chat directly', detail: 'Ask sellers questions before arranging a handoff.', Icon: MessageCircle },
    { title: 'Flexible handoff', detail: 'Coordinate a convenient campus pickup.', Icon: House },
    { title: 'Thoughtful reuse', detail: 'Pass useful items along to another student.', Icon: HeartHandshake }
  ];

  return (
    <section className="grid gap-5 border-b border-line py-7 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4" aria-label="Campus Cart marketplace benefits" data-home-section="trust">
      {benefits.map(({ title, detail, Icon }) => (
        <div className="flex items-center gap-3" key={title}>
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-soft text-brand"><Icon size={20} aria-hidden="true"/></span>
          <div><h2 className="text-sm font-bold text-ink">{title}</h2><p className="mt-0.5 text-xs leading-5 text-muted">{detail}</p></div>
        </div>
      ))}
    </section>
  );
}

export function ExploreCategories({ products }) {
  if (!products.length) return null;
  const names = orderedCategories(products);

  return (
    <section className="py-14 sm:py-16" aria-labelledby="categories-heading" data-home-section="categories">
      <p className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-brand">Find your next campus find</p>
      <SectionHeading id="categories-heading" title="Explore categories" description="Browse what's currently listed by students." href="/marketplace" linkText="All listings"/>
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {names.slice(0, 6).map((name, index) => {
          const product = products.find((item) => item.category === name);
          return (
            <motion.div key={name} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }}>
              <Link className="group flex flex-col items-center gap-3 text-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand" to={`/marketplace?category=${encodeURIComponent(name)}`}>
                <span className="relative grid size-28 place-items-center overflow-hidden rounded-full border border-line bg-white shadow-sm transition duration-300 group-hover:-translate-y-1 group-hover:border-champagne group-hover:shadow-md sm:size-32">
                  <MarketplaceProductImage product={product}/>
                </span>
                <span className="max-w-36 text-sm font-semibold leading-5 text-ink group-hover:text-brand">{name}</span>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}

export function CategoryProducts({ products }) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  if (!products.length) return null;
  const categories = orderedCategories(products);
  const activeCategory = selectedCategory === 'All' || categories.includes(selectedCategory) ? selectedCategory : 'All';
  const shownProducts = activeCategory === 'All' ? products : products.filter((product) => product.category === activeCategory);
  const tabs = ['All', ...categories];
  const activeTabIndex = tabs.indexOf(activeCategory);

  return (
    <section className="border-y border-line bg-white py-14 sm:py-16" aria-labelledby="campus-finds-heading" data-home-section="category-products">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <p className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-brand">From your campus community</p>
        <SectionHeading id="campus-finds-heading" title="Find your next great deal" description="Real listings, posted by students." href="/marketplace" linkText="View marketplace"/>
        <div>
          <div className="mb-6 flex gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Filter campus listings by category">
            {tabs.map((category, index) => (
              <button
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${activeCategory === category ? 'bg-midnight text-white' : 'bg-canvas text-muted hover:bg-brand-soft hover:text-brand'}`}
                key={category}
                type="button"
                role="tab"
                id={`home-category-tab-${index}`}
                aria-controls="home-category-panel"
                aria-selected={activeCategory === category}
                onClick={() => setSelectedCategory(category)}
              >{category}</button>
            ))}
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" id="home-category-panel" role="tabpanel" aria-labelledby={`home-category-tab-${activeTabIndex}`}>
            {shownProducts.slice(0, 8).map((product) => <ProductCard key={product._id} product={product}/>)}
          </div>
        </div>
      </div>
    </section>
  );
}

export function PromoCards({ products }) {
  if (!products.length) return null;

  return (
    <section className="py-14 sm:py-16" aria-label="Recently listed campus picks" data-home-section="promos">
      <div className="grid gap-4 md:grid-cols-3">
        {products.slice(0, 3).map((product) => (
          <Link className="group relative min-h-72 overflow-hidden rounded-3xl bg-midnight text-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg" key={product._id} to={`/product/${product._id}`}>
            <div className="absolute inset-0"><MarketplaceProductImage product={product} className="opacity-60 transition duration-500 group-hover:scale-[1.03]"/></div>
            <div className="absolute inset-0 bg-gradient-to-t from-midnight/95 via-midnight/25 to-transparent" aria-hidden="true"/>
            <div className="absolute inset-x-0 bottom-0 p-6">
              <span className="text-xs font-bold uppercase tracking-[.14em] text-champagne">{product.category}</span>
              <h2 className="mt-2 line-clamp-2 text-xl font-bold">{product.title}</h2>
              <p className="mt-2 flex items-center justify-between gap-3 text-sm text-white/85">
                <span>₹{Number(product.price).toLocaleString('en-IN')}</span>
                <span className="inline-flex items-center gap-1 font-semibold">View item<ArrowRight size={15}/></span>
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

const needs = [
  { title: 'Hostel', Icon: House, test: (product, text) => /hostel|furniture/.test(text) || /hostel|furniture/.test(product.category.toLowerCase()) },
  { title: 'Exams', Icon: BookOpen, test: (product) => /books and study materials|notes/i.test(product.category) },
  { title: 'Lab', Icon: FlaskConical, test: (product, text) => /lab|science|calculator|laptop|computer/.test(text) || /electronics/i.test(product.category) },
  { title: 'Sports', Icon: Bike, test: (product, text) => /sports equipment|mountain|bicycle|bike/.test(`${product.category} ${text}`) },
  { title: 'Commute', Icon: Bike, test: (product, text) => /bicycles|bicycle|bike|scooter|helmet/.test(`${product.category} ${text}`) }
];

export function ShopByNeed({ products }) {
  const items = needs.map((need) => ({
    ...need,
    product: products.find((item) => need.test(item, `${item.title} ${item.description} ${item.location}`.toLowerCase()))
  })).filter((need) => need.product);
  if (!items.length) return null;

  return (
    <section className="py-14 sm:py-16" aria-labelledby="shop-by-need-heading" data-home-section="shop-by-need">
      <SectionHeading id="shop-by-need-heading" title="Shop by need" description="Start with what your campus day calls for."/>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {items.map(({ title, Icon, product }) => (
          <Link className="group relative min-h-48 overflow-hidden rounded-2xl bg-midnight text-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg" key={title} to={`/marketplace?category=${encodeURIComponent(product.category)}`}>
            <div className="absolute inset-0"><MarketplaceProductImage product={product} className="opacity-60 transition duration-500 group-hover:scale-[1.03]"/></div>
            <div className="absolute inset-0 bg-gradient-to-t from-midnight/95 via-midnight/20 to-transparent" aria-hidden="true"/>
            <div className="absolute inset-x-0 bottom-0 p-4">
              <Icon className="mb-2 text-champagne" size={20} aria-hidden="true"/>
              <h3 className="font-bold">{title}</h3>
              <p className="mt-1 truncate text-xs text-white/75">{product.category}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function BooksCollection({ products }) {
  const books = products.filter((product) => /books and study materials|notes/i.test(product.category));
  if (!books.length) return null;

  return (
    <section className="border-y border-line bg-white py-14 sm:py-16" aria-labelledby="study-materials-heading" data-home-section="books">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <p className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-brand">Learn, prepare, share</p>
        <SectionHeading id="study-materials-heading" title="Books and study materials" description="Find course books and notes listed by students." href="/marketplace?category=Books%20and%20Study%20Materials" linkText="Browse study finds"/>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{books.slice(0, 8).map((product) => <ProductCard key={product._id} product={product}/>)}</div>
      </div>
    </section>
  );
}

export function CampusStory() {
  return (
    <section className="grid items-center gap-8 py-14 sm:py-16 lg:grid-cols-[.8fr_1.2fr]" aria-labelledby="campus-story-heading" data-home-section="story">
      <div className="grid min-h-64 place-items-center rounded-3xl bg-brand-soft text-brand">
        <div className="grid size-36 place-items-center rounded-full border border-brand/20 bg-white/70"><ShieldCheck size={52} strokeWidth={1.4} aria-hidden="true"/></div>
      </div>
      <div className="max-w-2xl">
        <p className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-brand">A marketplace with campus at its heart</p>
        <h2 id="campus-story-heading" className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Good things find their next student.</h2>
        <p className="mt-4 text-sm leading-7 text-muted sm:text-base">Campus Cart brings students together to find useful items, talk directly with sellers and give pre-loved things another chapter. It is a simpler way to make campus life a little more connected.</p>
        <Link className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-midnight px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand" to="/about">Our story<ArrowRight size={16}/></Link>
      </div>
    </section>
  );
}

function SellerCard({ seller }) {
  const [imageFailed, setImageFailed] = useState(false);
  const initials = (seller.name || 'Campus seller').split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  const joined = seller.joinedAt && !Number.isNaN(new Date(seller.joinedAt).getTime())
    ? new Date(seller.joinedAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
    : '';

  return (
    <article className="rounded-2xl border border-line bg-white p-5 transition duration-300 hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-center gap-3">
        <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-soft text-sm font-bold text-brand">
          {seller.profileImage && !imageFailed
            ? <img src={seller.profileImage} alt="" className="size-full object-cover" loading="lazy" onError={() => setImageFailed(true)}/>
            : <span aria-label={`${seller.name || 'Seller'} initials`}>{initials}</span>}
        </div>
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-ink">{seller.name || 'Campus seller'}</h3>
          <p className="truncate text-sm text-muted">{seller.college || 'Campus community'}</p>
        </div>
      </div>
      <p className="mt-4 text-xs font-medium text-muted">
        {joined ? `Joined ${joined}` : 'New to the marketplace'}
        {seller.listingCount ? ` · ${seller.listingCount} active ${seller.listingCount === 1 ? 'listing' : 'listings'}` : ''}
      </p>
      {seller.latestListing && <Link
        className="mt-4 flex min-h-11 items-center justify-between gap-3 rounded-xl bg-canvas px-4 py-3 text-sm font-semibold text-ink transition hover:bg-brand-soft"
        to={`/product/${seller.latestListing._id}`}
      >
        <span className="truncate">{seller.latestListing.title}</span><ArrowRight className="shrink-0 text-brand" size={16}/>
      </Link>}
    </article>
  );
}

export function NewSellers() {
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState({ key: null, sellers: [], error: '' });
  const loading = result.key !== retry;
  const sellers = loading ? [] : result.sellers;

  useEffect(() => {
    let current = true;
    api.get('/products/new-sellers', { params: { limit: 6 } })
      .then(({ data }) => {
        if (!Array.isArray(data.data.sellers)) throw new Error('The new-sellers response was not in the expected format.');
        if (current) setResult({ key: retry, sellers: data.data.sellers, error: '' });
      })
      .catch((error) => {
        if (current) setResult({ key: retry, sellers: [], error: error.message || 'Unable to load new sellers.' });
      });
    return () => { current = false; };
  }, [retry]);

  if (!loading && !result.error && !sellers.length) return null;

  return (
    <section className="py-14 sm:py-16" aria-labelledby="new-sellers-heading" data-home-section="sellers">
      <SectionHeading id="new-sellers-heading" title="Recently joined sellers" description="Meet students who have recently joined the marketplace." href="/marketplace" linkText="Browse listings"/>
      {loading ? <PageState loading title="Loading recently joined sellers" className="min-h-40"/>
        : result.error ? <PageState title="Recently joined sellers couldn’t be loaded" message={result.error} action={<Button variant="secondary" onClick={() => setRetry((count) => count + 1)}>Try again</Button>}/>
          : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{sellers.map((seller) => <SellerCard key={seller._id} seller={seller}/>)}</div>}
    </section>
  );
}

export function RecentListings({ products }) {
  if (!products.length) return null;

  return (
    <section className="border-y border-line bg-white py-14 sm:py-16" aria-labelledby="recent-listings-heading" data-home-section="recent">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionHeading id="recent-listings-heading" title="Recently listed" description="Fresh listings from students in your campus community." href="/marketplace" linkText="View all listings"/>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{products.slice(0, 8).map((product) => <ProductCard key={product._id} product={product}/>)}</div>
      </div>
    </section>
  );
}

export function SellBanner() {
  return (
    <section className="py-14 sm:py-16" data-home-section="sell-banner">
      <div className="relative overflow-hidden rounded-3xl bg-midnight px-6 py-10 text-white sm:px-10 sm:py-12 lg:px-14">
        <div className="pointer-events-none absolute -right-10 -top-32 size-80 rounded-full border border-champagne/20" aria-hidden="true"/>
        <div className="pointer-events-none absolute -right-2 -top-24 size-64 rounded-full border border-champagne/15" aria-hidden="true"/>
        <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-2xl">
            <p className="mb-2 text-xs font-bold uppercase tracking-[.18em] text-champagne">Make space for your next find</p>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Sell your item to someone on campus.</h2>
            <p className="mt-3 text-sm leading-6 text-white/75">Create a listing and connect directly with interested students.</p>
          </div>
          <Link className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-champagne px-6 py-3 text-sm font-bold text-midnight transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-champagne" to="/sell">Sell an item<ArrowRight size={17}/></Link>
        </div>
      </div>
    </section>
  );
}
