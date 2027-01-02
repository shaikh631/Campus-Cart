import { useEffect, useRef } from 'react';

export default function ImageLightbox({ src, alt, onClose }) {
  const closeButton = useRef(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', closeOnEscape);
    closeButton.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] grid place-items-center bg-black/90 p-4 sm:p-8"
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="relative grid max-h-full max-w-full place-items-center" role="dialog" aria-modal="true" aria-label="Full-size image">
        <button
          ref={closeButton}
          type="button"
          className="absolute -right-3 -top-3 z-10 grid size-10 place-items-center rounded-full bg-white text-2xl font-semibold text-ink shadow-lg transition hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          onClick={onClose}
          aria-label="Close full-size image"
        >×</button>
        <img className="max-h-[calc(100dvh-3rem)] max-w-full rounded-lg object-contain shadow-2xl sm:max-h-[calc(100dvh-4rem)]" src={src} alt={alt}/>
      </div>
    </div>
  );
}
