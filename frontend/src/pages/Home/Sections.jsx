import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Bike, BookOpen, Monitor, Sofa } from 'lucide-react';
import api from '../../services/api';
import ProductCard from '../../components/ProductCard';
import { Button, Card, PageState } from '../../components/ui';

const MotionLink = motion.create(Link);

const CATEGORIES = [
  { name: 'Books and Study Materials', Icon: BookOpen },
  { name: 'Electronics', Icon: Monitor },
  { name: 'Bicycles', Icon: Bike },
  { name: 'Furniture', Icon: Sofa },
];

const STEPS = [
  { title: 'Find it', text: 'Browse verified listings from students in your college.' },
  { title: 'Connect', text: 'Chat securely and arrange a convenient meeting.' },
  { title: 'Make it yours', text: 'Pick up, exchange and move on sustainably.' },
];

function Heading({ title, linkText }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>
      <Link className="inline-flex items-center gap-1 font-semibold text-brand hover:underline" to="/marketplace">{linkText} <ArrowRight size={17} /></Link>
    </div>
  );
}

export function Categories() {
  return (
    <section className="mt-16">
      <Heading title="Browse categories" linkText="View all" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CATEGORIES.map(({ name, Icon }, index) => (
          <MotionLink
            key={name}
            className="group grid min-h-44 gap-3 rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0, transition: { delay: index * 0.08 } }}
            viewport={{ once: true }}
            whileTap={{ scale: 0.98 }}
            to={`/marketplace?category=${encodeURIComponent(name)}`}
          >
            <span className="grid size-12 place-items-center rounded-xl bg-brand-soft text-brand"><Icon size={24} /></span>
            <strong>{name}</strong>
            <small className="text-muted">Explore listings</small>
          </MotionLink>
        ))}
      </div>
    </section>
  );
}

export function Listings() {
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState({ key: null, products: [], error: '' });
  const loading = result.key !== retryCount;
  const products = loading ? [] : result.products;
  const error = loading ? '' : result.error;

  useEffect(() => {
    let current = true;
    api.get('/products?limit=8')
      .then(({ data }) => { if (current) setResult({ key: retryCount, products: data.data.items, error: '' }); })
      .catch((requestError) => { if (current) setResult({ key: retryCount, products: [], error: requestError.message || 'Unable to load recent listings.' }); });
    return () => { current = false; };
  }, [retryCount]);

  return (
    <section className="mt-16">
      <Heading title="Recently listed" linkText="Browse marketplace" />
      {loading ? (
        <PageState loading title="Loading recent listings" />
      ) : error ? (
        <PageState title="Listings couldn’t be loaded" message={error} action={<Button onClick={() => setRetryCount((count) => count + 1)}>Try again</Button>} />
      ) : products.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => <ProductCard key={product._id} product={product} />)}
        </div>
      ) : (
        <PageState title="No listings yet" message="Be the first student to list an item." action={<Link className="inline-flex rounded-xl bg-brand px-4 py-3 font-semibold text-white hover:bg-brand-dark" to="/sell">Create a listing</Link>} />
      )}
    </section>
  );
}

export function Steps() {
  return (
    <section className="mt-16">
      <h2 className="text-2xl font-bold sm:text-3xl">From search to sold in three steps</h2>
      <ol className="mt-6 grid gap-4 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <Card key={step.title} className="p-6">
            <b className="grid size-10 place-items-center rounded-full bg-brand-soft text-lg text-brand">{index + 1}</b>
            <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{step.text}</p>
          </Card>
        ))}
      </ol>
    </section>
  );
}

export function CallToAction() {
  return (
    <section className="mt-16 flex flex-wrap items-center justify-between gap-5 rounded-3xl bg-brand-soft p-7 sm:p-10">
      <h2 className="max-w-xl text-2xl font-bold sm:text-3xl">Turn unused items into your next find.</h2>
      <Link className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-5 py-3 font-semibold text-white hover:bg-brand-dark" to="/sell">List your item <ArrowRight size={18} /></Link>
    </section>
  );
}
