import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Bike, Monitor, Sofa, Search } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import ProductCard from '../components/ProductCard';

const categories = [
  ['Books and Study Materials', BookOpen],
  ['Electronics', Monitor],
  ['Bicycles', Bike],
  ['Furniture', Sofa]
];

export default function Home() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  useEffect(() => { api.get('/products?limit=8').then(({ data }) => setProducts(data.data.items)).catch(() => setProducts([])); }, []);
  const submitSearch = (event) => { event.preventDefault(); navigate(`/marketplace${search ? `?search=${encodeURIComponent(search)}` : ''}`); };
  return (
    <>
      <section className="hero-section">
        <div className="hero-copy">
          <span className="eyebrow">The campus marketplace</span>
          <h1>Buy smarter.<br/><em>Live better.</em></h1>
          <p>Find great deals from students on your campus. One trusted place for everything you need.</p>
          <form className="hero-search" onSubmit={submitSearch}>
            <Search size={20}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search books, laptops, furniture..."/><button>Search</button>
          </form>
          <div className="hero-proof"><div className="avatar-stack"><span>A</span><span>K</span><span>M</span></div><strong>Built for student communities</strong></div>
        </div>
        <div className="hero-visual">
          <div className="hero-card main-hero-card"><img src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=900&q=85" alt="Students at campus"/></div>
          <div className="floating-card"><span className="floating-icon">✓</span><div><strong>Verified campus</strong><small>Only student listings</small></div></div>
        </div>
      </section>
      <section className="section category-section">
        <div className="section-heading"><div><span className="eyebrow">Explore</span><h2>Browse categories</h2></div><Link to="/marketplace">View all <ArrowRight size={17}/></Link></div>
        <div className="category-grid">{categories.map(([name, Icon]) => <Link className="category-card" key={name} to={`/marketplace?category=${encodeURIComponent(name)}`}><span><Icon size={24}/></span><strong>{name}</strong><small>Explore listings</small></Link>)}</div>
      </section>
      <section className="section listings-section">
        <div className="section-heading"><div><span className="eyebrow">Fresh finds</span><h2>Recently listed</h2></div><Link to="/marketplace">Browse marketplace <ArrowRight size={17}/></Link></div>
        {products.length ? <div className="product-grid">{products.map((product) => <ProductCard key={product._id} product={product}/>)}</div> : <div className="empty-state"><h3>No listings yet</h3><p>Be the first student to list an item.</p><Link className="primary-button" to="/sell">Create a listing</Link></div>}
      </section>
      <section className="how-section"><span className="eyebrow">How it works</span><h2>From search to sold in three steps</h2><div className="steps"><div><b>1</b><h3>Find it</h3><p>Browse verified listings from students in your college.</p></div><div><b>2</b><h3>Connect</h3><p>Chat securely and arrange a convenient meeting.</p></div><div><b>3</b><h3>Make it yours</h3><p>Pick up, exchange and move on sustainably.</p></div></div></section>
      <section className="cta-section"><div><span className="eyebrow">Ready to clear some space?</span><h2>Turn unused items into your next find.</h2></div><Link className="primary-button" to="/sell">List your item <ArrowRight size={18}/></Link></section>
    </>
  );
}
