import { useEffect, useMemo, useRef } from 'react';

export function Preview({ form, files, onPreview }) {
  const localUrl = useMemo(() => files.length ? URL.createObjectURL(files[0]) : '', [files]);
  const card = useRef(null);
  useEffect(() => () => { if (localUrl) URL.revokeObjectURL(localUrl); }, [localUrl]);

  const image = localUrl || form.images[0];
  const tilt = (event) => {
    if (event.pointerType !== 'mouse' || !card.current) return;
    const rect = card.current.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    card.current.style.transform = `rotateY(${x * 22}deg) rotateX(${-y * 18}deg)`;
  };
  const untilt = () => {
    if (card.current) card.current.style.transform = '';
  };

  return (
    <aside className="sell-preview" onPointerMove={tilt} onPointerLeave={untilt}>
      <div className="sell-card" ref={card}>
        <div className="sell-photo">
          {image
            ? <button type="button" className="sell-photo-button" onClick={() => onPreview(image, 'Listing photo full size')} aria-label="View listing photo full size"><img src={image} alt="Listing preview" /></button>
            : <span>Your photo</span>}
        </div>
        <h3>{form.title || 'Item title'}</h3>
        <strong>₹{Number(form.price || 0).toLocaleString('en-IN')}</strong>
        <p>{form.condition || 'Condition'}, {form.location || 'campus location'}</p>
      </div>
      <style>{`
        .sell-preview{perspective:900px;position:sticky;top:24px;align-self:start}
        .sell-card{position:relative;transform-style:preserve-3d;transform:rotateY(-9deg) rotateX(4deg);transition:transform .15s ease-out;
          padding:20px;border-radius:24px;background:linear-gradient(145deg,#1d2638,#111827);color:#F5F0E8;
          box-shadow:0 40px 60px -24px #111827aa,0 0 0 1px #d6a85f66}
        .sell-photo{height:240px;display:grid;place-items:center;overflow:hidden;border-radius:16px;background:#f1e7d3;color:#8a6a34;transform:translateZ(45px)}
        .sell-photo-button{width:100%;height:100%;padding:0;border:0;background:none;cursor:zoom-in}
        .sell-photo img{width:100%;height:100%;object-fit:cover}
        .sell-card h3{margin:18px 0 4px;transform:translateZ(30px);overflow-wrap:anywhere}
        .sell-card strong{display:block;font-size:1.7rem;color:#D6A85F;transform:translateZ(55px)}
        .sell-card p{margin:6px 0 0;color:#c9ced8;transform:translateZ(20px)}
        @media(max-width:860px){.sell-preview{position:static}}
        @media(prefers-reduced-motion:reduce){.sell-card{transform:none!important}}
      `}</style>
    </aside>
  );
}
