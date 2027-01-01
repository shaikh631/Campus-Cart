import { BookOpen, Box, BriefcaseBusiness, Dumbbell, Headphones, Home, Shirt } from 'lucide-react';
import { useState } from 'react';

function CategoryIllustration({ category }) {
  const value = String(category || '').toLowerCase();
  if (/electron|computer|audio|camera/.test(value)) return <Headphones className="mx-auto" size={42} aria-hidden="true"/>;
  if (/book|note|stationery/.test(value)) return <BookOpen className="mx-auto" size={42} aria-hidden="true"/>;
  if (/fashion|apparel|wearable|clothing/.test(value)) return <Shirt className="mx-auto" size={42} aria-hidden="true"/>;
  if (/health|fitness|sport/.test(value)) return <Dumbbell className="mx-auto" size={42} aria-hidden="true"/>;
  if (/office|workspace|school/.test(value)) return <BriefcaseBusiness className="mx-auto" size={42} aria-hidden="true"/>;
  if (/home|kitchen|furniture|garden/.test(value)) return <Home className="mx-auto" size={42} aria-hidden="true"/>;
  return <Box className="mx-auto" size={42} aria-hidden="true"/>;
}

export default function CatalogueImage({ product }) {
  const imageUrl = typeof product?.imageUrl === 'string' ? product.imageUrl : '';
  const [imageState, setImageState] = useState({ source: imageUrl, loaded: false, failed: false });
  const currentState = imageState.source === imageUrl ? imageState : { loaded: false, failed: false };
  const hasImage = Boolean(imageUrl) && !currentState.failed;

  return (
    <div className="relative size-full overflow-hidden bg-gradient-to-br from-brand-soft via-white to-amber-50">
      {(!hasImage || !currentState.loaded) && <div
        className="absolute inset-0 grid place-items-center text-brand/70"
        role="img"
        aria-label={`Category illustration for ${product?.category || 'catalogue'}; product photo unavailable`}
      >
        <div className="text-center">
          <CategoryIllustration category={product?.category}/>
          <span className="mt-2 block text-xs font-medium text-muted">Product photo unavailable</span>
        </div>
      </div>}
      {hasImage && <img
        className={`absolute inset-0 size-full object-cover transition-opacity duration-300 ${currentState.loaded ? 'opacity-100' : 'opacity-0'}`}
        src={imageUrl}
        alt={product?.name || 'Catalogue product'}
        loading="lazy"
        decoding="async"
        onLoad={() => setImageState({ source: imageUrl, loaded: true, failed: false })}
        onError={() => setImageState({ source: imageUrl, loaded: false, failed: true })}
      />}
    </div>
  );
}
