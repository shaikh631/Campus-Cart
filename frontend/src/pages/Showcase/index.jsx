import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'motion/react';
import { Bike, BookOpen, Monitor, Sofa } from 'lucide-react';
import api from '../../services/api';
import ProductCard from '../../components/ProductCard';

const CATS = [['Books and Study Materials', BookOpen], ['Electronics', Monitor], ['Bicycles', Bike], ['Furniture', Sofa]];
const SLIDES = [
  { title: 'Discover Something Worth Finding.', text: 'Buy, Sell and Discover Within Your Campus.', cta: 'Explore listings', to: '/marketplace', Icon: Monitor },
  { title: 'Books that move to the next batch.', text: 'Find study material from students near you.', cta: 'Shop books', to: `/marketplace?category=${encodeURIComponent(CATS[0][0])}`, Icon: BookOpen },
  { title: 'Clear your room. Earn a little.', text: 'List what you no longer use.', cta: 'Sell an item', to: '/sell', Icon: Sofa },
];
const gold = 'inline-block rounded-lg bg-[#D6A85F] px-6 py-3 font-semibold text-[#111827] transition hover:brightness-110';
const reveal = { initial: { opacity: 0, y: 40 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: 0.15 }, transition: { duration: 0.6 } };

function Slider() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (paused || reduce) return undefined;
    const timer = setTimeout(() => setI((i + 1) % SLIDES.length), 5000);
    return () => clearTimeout(timer);
  }, [i, paused, reduce]);
  const { title, text, cta, to, Icon } = SLIDES[i];
  return (
    <section className="overflow-hidden bg-[#111827] px-5 pb-6 pt-16 text-white" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="mx-auto max-w-6xl">
        <AnimatePresence mode="wait">
          <motion.div key={i} className="grid min-h-80 items-center gap-8 md:grid-cols-[2fr_1fr]" initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }} transition={{ duration: 0.5 }}>
            <div>
              <h1 className="text-4xl font-extrabold leading-tight sm:text-6xl">{title}</h1>
              <p className="my-6 text-lg text-gray-300">{text}</p>
              <Link className={gold} to={to}>{cta}</Link>
            </div>
            <motion.div className="hidden justify-self-center text-[#D6A85F] md:block" animate={{ y: [0, -16, 0] }} transition={{ duration: 4, repeat: Infinity }}>
              <Icon size={200} strokeWidth={0.8} />
            </motion.div>
          </motion.div>
        </AnimatePresence>
        <div className="mt-10 grid grid-cols-3 gap-4">
          {SLIDES.map((s, n) => (
            <button key={s.title} type="button" aria-current={n === i} onClick={() => setI(n)} className={`border-t-2 pt-3 text-left text-xs sm:text-sm ${n === i ? 'border-[#D6A85F] text-white' : 'border-gray-600 text-gray-400'}`}>{s.title}</button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Row({ title, items }) {
  if (!items.length) return null;
  return (
    <motion.section {...reveal} className="mt-16">
      <div className="mb-5 flex justify-between gap-3"><h2 className="text-2xl font-bold">{title}</h2><Link to="/marketplace">View all</Link></div>
      <div className="flex snap-x gap-5 overflow-x-auto py-2">
        {items.map((p) => <div key={p._id} className="w-64 shrink-0 snap-start"><ProductCard product={p} /></div>)}
      </div>
    </motion.section>
  );
}

export default function Showcase() {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading');
  const [tab, setTab] = useState('All');
  useEffect(() => {
    api.get('/products?limit=24')
      .then(({ data }) => { setProducts(data.data.items); setStatus('ready'); })
      .catch(() => setStatus('error'));
  }, []);
  const shown = tab === 'All' ? products : products.filter((p) => p.category === tab);

  return (
    <MotionConfig reducedMotion="user">
      <Slider />
      <ul className="grid grid-cols-2 gap-4 bg-white px-5 py-5 text-center text-sm font-semibold md:grid-cols-4">
        {['Campus community', 'Chat before you meet', 'Easy listing', 'Save to wishlist'].map((t) => <li key={t}>{t}</li>)}
      </ul>
      <div className="mx-auto max-w-6xl px-5 pb-16">
        <motion.section {...reveal} className="mt-14">
          <h2 className="mb-6 text-2xl font-bold">Explore categories</h2>
          <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
            {CATS.map(([name, Icon]) => (
              <Link key={name} to={`/marketplace?category=${encodeURIComponent(name)}`} className="group grid justify-items-center gap-3 text-center font-semibold">
                <span className="grid size-32 place-items-center rounded-full border border-[#D6A85F] bg-white transition duration-300 group-hover:scale-110 group-hover:bg-[#111827] group-hover:text-[#D6A85F]"><Icon size={44} /></span>
                {name}
              </Link>
            ))}
          </div>
        </motion.section>

        <div className="mt-16 flex gap-2 overflow-x-auto">
          {['All', ...CATS.map(([n]) => n)].map((n) => (
            <button key={n} type="button" aria-pressed={tab === n} onClick={() => setTab(n)} className={`shrink-0 rounded-full border px-4 py-2 text-sm ${tab === n ? 'bg-[#111827] text-white' : 'bg-white'}`}>{n}</button>
          ))}
        </div>
        {status !== 'ready' && <p className="mt-6" role="status">{status === 'loading' ? 'Loading listings…' : 'Listings couldn’t be loaded. Refresh to try again.'}</p>}
        {status === 'ready' && !shown.length && <p className="mt-6">No listings here yet.</p>}
        <Row title="Fresh finds" items={shown.slice(0, 8)} />

        <motion.div {...reveal} className="mt-16 grid gap-4 md:grid-cols-3">
          {CATS.slice(0, 3).map(([name, Icon]) => (
            <Link key={name} to={`/marketplace?category=${encodeURIComponent(name)}`} className="group relative min-h-56 overflow-hidden rounded-2xl bg-[#1F2937] p-6 text-white">
              <Icon size={150} className="absolute -right-4 -top-2 text-[#D6A85F] opacity-40 transition duration-500 group-hover:rotate-6 group-hover:scale-125" />
              <h3 className="absolute bottom-6 left-6 right-6 text-xl font-bold">{name}</h3>
            </Link>
          ))}
        </motion.div>

        <Row title="More on campus" items={products.slice(8)} />
        <motion.section {...reveal} className="mt-16 rounded-2xl bg-[#111827] p-10 text-center text-white">
          <h2 className="mb-6 text-3xl font-bold">Have something to pass on?</h2>
          <Link className={gold} to="/sell">Sell an item</Link>
        </motion.section>
      </div>
    </MotionConfig>
  );
}