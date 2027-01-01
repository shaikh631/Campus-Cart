import { BookOpen, Box, Bike, BriefcaseBusiness, Headphones, House, Shirt } from 'lucide-react';
import { useState } from 'react';

function CategoryIllustration({ category }) {
  const value = String(category || '').toLowerCase();
  if (/book|note|study/.test(value)) return <BookOpen size={42} aria-hidden="true"/>;
  if (/electronic|computer|audio/.test(value)) return <Headphones size={42} aria-hidden="true"/>;
  if (/bicycle|bike/.test(value)) return <Bike size={42} aria-hidden="true"/>;
  if (/furniture|hostel|home/.test(value)) return <House size={42} aria-hidden="true"/>;
  if (/fashion|clothing|accessor/.test(value)) return <Shirt size={42} aria-hidden="true"/>;
  if (/sport/.test(value)) return <BriefcaseBusiness size={42} aria-hidden="true"/>;
  return <Box size={42} aria-hidden="true"/>;
}

export default function MarketplaceProductImage({ product, imageUrl: imageUrlOverride, className = '' }) {
  const imageUrl = typeof imageUrlOverride === 'string'
    ? imageUrlOverride
    : typeof product?.images?.[0] === 'string' ? product.images[0] : '';
  const [imageState, setImageState] = useState({ source: imageUrl, loaded: false, failed: false });
  const currentState = imageState.source === imageUrl ? imageState : { loaded: false, failed: false };
  const hasImage = Boolean(imageUrl) && !currentState.failed;

  return (
    <div className={`relative size-full overflow-hidden bg-brand-soft ${className}`}>
      {(!hasImage || !currentState.loaded) && <div
        className="absolute inset-0 grid place-items-center text-brand/75"
        role="img"
        aria-label={`Category illustration for ${product?.category || 'listing'}; product photo unavailable`}
      >
        <div className="grid justify-items-center gap-2">
          <CategoryIllustration category={product?.category}/>
          <span className="text-xs font-medium text-muted">Photo unavailable</span>
        </div>
      </div>}
      {hasImage && <img
        className={`absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${currentState.loaded ? 'opacity-100' : 'opacity-0'}`}
        src={imageUrl}
        alt={product?.title || 'Student marketplace listing'}
        loading="lazy"
        decoding="async"
        onLoad={() => setImageState({ source: imageUrl, loaded: true, failed: false })}
        onError={() => setImageState({ source: imageUrl, loaded: false, failed: true })}
      />}
    </div>
  );
}
