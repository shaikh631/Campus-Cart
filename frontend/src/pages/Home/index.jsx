import { useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import api from '../../services/api';
import { Button, PageState } from '../../components/ui';
import { HeroCarousel } from './Hero';
import {
  BooksCollection,
  CampusStory,
  CategoryMenu,
  CategoryProducts,
  ExploreCategories,
  NewSellers,
  PromoCards,
  RecentListings,
  SellBanner,
  ShopByNeed,
  TrustStrip
} from './Sections';

function ListingsFeedState({ loading, error, onRetry }) {
  if (!loading && !error) return null;

  return (
    <section className="py-12" aria-label="Student listings status" data-home-section="listings-state">
      {loading
        ? <PageState loading title="Loading campus listings" className="min-h-40"/>
        : <PageState title="Campus listings couldn’t be loaded" message={error} action={<Button variant="secondary" onClick={onRetry}>Try again</Button>}/>}
    </section>
  );
}

export default function Home() {
  const [retry, setRetry] = useState(0);
  const [feed, setFeed] = useState({ key: null, products: [], error: '' });
  const loading = feed.key !== retry;
  const products = loading ? [] : feed.products;
  const error = loading ? '' : feed.error;
  const retryFeed = () => setRetry((count) => count + 1);

  useEffect(() => {
    let current = true;
    api.get('/products', { params: { limit: 50, sort: 'newest' } })
      .then(({ data }) => {
        if (!Array.isArray(data.data.items)) throw new Error('The listings response was not in the expected format.');
        if (current) setFeed({ key: retry, products: data.data.items, error: '' });
      })
      .catch((requestError) => {
        if (current) setFeed({ key: retry, products: [], error: requestError.message || 'Unable to load student listings.' });
      });
    return () => { current = false; };
  }, [retry]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="w-full bg-canvas text-ink">
        <CategoryMenu/>
        <HeroCarousel products={products}/>
        <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6">
          <TrustStrip />
          <ListingsFeedState loading={loading} error={error} onRetry={retryFeed}/>
          {!loading && !error && <>
            <ExploreCategories products={products}/>
            <CategoryProducts products={products}/>
            <PromoCards products={products}/>
            <ShopByNeed products={products}/>
            <BooksCollection products={products}/>
          </>}
          <CampusStory/>
          <NewSellers/>
          {!loading && !error && <RecentListings products={products}/>}
          <SellBanner/>
        </div>
      </div>
    </MotionConfig>
  );
}