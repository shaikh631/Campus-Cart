import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import MarketplaceProductImage from '../../components/MarketplaceProductImage';

const slides = [
  {
    title: 'Discover Something Worth Finding.',
    subtitle: 'Buy, Sell and Discover Within Your Campus.',
    link: '/marketplace',
    action: 'Explore listings',
    category: 'Electronics'
  },
  {
    title: 'Find something useful, close to campus.',
    subtitle: 'Browse books, essentials and everyday finds from students.',
    link: '/marketplace?category=Books%20and%20Study%20Materials',
    action: 'Explore study finds',
    category: 'Books and Study Materials'
  },
  {
    title: 'Give good things a second life.',
    subtitle: 'List an item, connect with a student and pass it along.',
    link: '/sell',
    action: 'Sell an item',
    category: 'Bicycles'
  }
];

export function HeroCarousel({ products = [] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const slide = slides[activeIndex];
  const product = products[activeIndex] || null;

  const selectSlide = (index) => setActiveIndex((index + slides.length) % slides.length);

  return (
    <section className="bg-white" aria-label="Campus Cart featured stories" data-home-section="hero">
      <div className="relative isolate min-h-[430px] overflow-hidden bg-midnight text-white sm:min-h-[520px] lg:min-h-[680px]">
        <div className="absolute inset-0" aria-hidden="true">
          <MarketplaceProductImage product={product || { category: slide.category }} className="opacity-50"/>
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-midnight/90 via-midnight/60 to-midnight/30" aria-hidden="true"/>
        <div className="relative mx-auto flex min-h-[430px] max-w-7xl items-center justify-center px-5 py-16 text-center sm:min-h-[520px] sm:px-8 lg:min-h-[680px]">
          <motion.div
            key={activeIndex}
            className="mx-auto max-w-4xl"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            aria-live="polite"
          >
            <p className="text-xs font-bold uppercase tracking-[.2em] text-champagne">Campus Cart · Student marketplace</p>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-7xl">{slide.title}</h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-white/80 sm:text-lg">{slide.subtitle}</p>
            <Link className="mt-8 inline-flex min-h-12 items-center justify-center rounded-full bg-champagne px-6 py-3 text-sm font-bold text-midnight transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-champagne" to={slide.link}>{slide.action}<ChevronRight className="ml-2" size={18}/></Link>
          </motion.div>
        </div>
        <button
          className="absolute left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-midnight/35 text-white transition hover:bg-midnight/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne sm:left-6"
          type="button"
          aria-label="Previous featured slide"
          onClick={() => selectSlide(activeIndex - 1)}
        ><ChevronLeft size={22}/></button>
        <button
          className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-white/30 bg-midnight/35 text-white transition hover:bg-midnight/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne sm:right-6"
          type="button"
          aria-label="Next featured slide"
          onClick={() => selectSlide(activeIndex + 1)}
        ><ChevronRight size={22}/></button>
      </div>
      <div className="mx-auto grid max-w-7xl grid-cols-1 border-b border-line px-4 sm:grid-cols-3 sm:px-6" role="group" aria-label="Choose a featured story">
        {slides.map((item, index) => (
          <button
            className={`group flex min-h-20 items-center gap-4 border-b border-line px-2 py-4 text-left transition hover:text-brand sm:border-b-0 sm:border-r sm:px-5 last:border-0 ${activeIndex === index ? 'text-brand' : 'text-muted'}`}
            key={item.title}
            type="button"
            aria-pressed={activeIndex === index}
            aria-label={`${String(index + 1).padStart(2, '0')} ${item.title}`}
            onClick={() => selectSlide(index)}
          >
            <span className={`text-xs font-bold tracking-[.12em] ${activeIndex === index ? 'text-brand' : 'text-muted/70'}`}>{String(index + 1).padStart(2, '0')}</span>
            <span className="text-sm font-semibold leading-5 text-ink group-hover:text-brand">{item.title}</span>
            {activeIndex === index && <span className="ml-auto h-1 w-8 shrink-0 rounded-full bg-champagne" aria-hidden="true"/>}
          </button>
        ))}
      </div>
    </section>
  );
}
