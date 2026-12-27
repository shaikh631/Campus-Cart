import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { motion } from 'motion/react';
import { Scene3D } from '../Auth/Scene3D';
import { Button } from '../../components/ui';

function tilt(event) {
  const element = event.currentTarget;
  const box = element.getBoundingClientRect();
  element.style.setProperty('--mx', (event.clientX - box.left) / box.width - 0.5);
  element.style.setProperty('--my', (event.clientY - box.top) / box.height - 0.5);
}

export function Hero() {
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (event) => {
    event.preventDefault();
    navigate(`/marketplace${search ? `?search=${encodeURIComponent(search)}` : ''}`);
  };

  return (
    <section className="mt-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-2" onPointerMove={tilt}>
      <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
        <p className="mb-3 text-xs font-bold uppercase tracking-[.18em] text-brand">Campus marketplace</p>
        <h1 className="text-5xl font-bold leading-tight tracking-tight sm:text-6xl">Buy smarter.<br /><span className="text-brand">Live better.</span></h1>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">Find great deals from students on your campus. One trusted place for everything you need.</p>
        <form className="mt-7 flex max-w-xl items-center gap-3 rounded-2xl border border-line bg-white p-2 pl-4 shadow-md focus-within:ring-2 focus-within:ring-brand/20" onSubmit={handleSubmit}>
          <Search className="shrink-0 text-muted" size={20} />
          <input
            className="min-w-0 flex-1 border-0 bg-transparent text-base outline-none"
            aria-label="Search listings"
            placeholder="Search books, laptops..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Button type="submit">Search</Button>
        </form>
        <strong className="mt-5 block text-sm text-ink">Built for student communities</strong>
      </motion.div>
      <div className="grid justify-items-center overflow-hidden rounded-3xl border border-line bg-[radial-gradient(circle,#ffe5e2,#fff8f7_72%)] py-4">
        <Scene3D />
        <div className="grid justify-items-center"><b className="text-brand">✓ Verified campus</b><small className="text-muted">Only student listings</small></div>
      </div>
    </section>
  );
}
