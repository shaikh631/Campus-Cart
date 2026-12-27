import { MotionConfig } from 'motion/react';
import { Hero } from './Hero';
import { Categories, Listings, Steps, CallToAction } from './Sections';

export default function Home() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="mx-auto w-full max-w-6xl bg-white px-5 pb-16 text-ink">
        <Hero />
        <Categories />
        <Listings />
        <Steps />
        <CallToAction />
      </div>
    </MotionConfig>
  );
}
