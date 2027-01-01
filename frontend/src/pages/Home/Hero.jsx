import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bike, BookOpen, Headphones } from 'lucide-react';

const categories = [
  { name: 'Books', category: 'Books and Study Materials', icon: BookOpen, color: '#D6A85F', emoji: '📚' },
  { name: 'Bikes', category: 'Bicycles', icon: Bike, color: '#3f7d78', emoji: '🚲' },
  { name: 'Electronics', category: 'Electronics', icon: Headphones, color: '#c4663a', emoji: '🎧' }
];

export function HeroCarousel({ products = [] }) {
  const [activeCategory, setActiveCategory] = useState(categories[0]);
  const stage = useRef(null);
  const product = products.find((item) => item.category === activeCategory.category);

  const tiltStage = (event) => {
    if (event.pointerType !== 'mouse' || !stage.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = stage.current.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    stage.current.style.transform = `rotateY(${-18 + x * 12}deg) rotateX(${6 - y * 10}deg)`;
  };
  const resetStage = () => {
    if (stage.current) stage.current.style.transform = '';
  };

  return (
    <section
      className="home-hero relative isolate overflow-hidden bg-canvas text-ink"
      aria-label="Campus Cart student marketplace"
      data-home-section="hero"
      style={{ '--hero-accent': activeCategory.color }}
    >
      <style>{`
        .home-hero{min-height:590px;background:radial-gradient(ellipse at 78% 48%,color-mix(in srgb,var(--hero-accent) 15%,transparent),transparent 34%),#f5f0e8}
        .home-hero-inner{max-width:1280px;min-height:590px;margin:auto;padding:30px 32px 34px;display:flex;flex-direction:column}
        .home-hero-top{display:grid;grid-template-columns:1fr 1.4fr 1fr;gap:20px;align-items:start;color:#5b6270;font-size:.85rem}
        .home-hero-top p{margin:0;font-weight:700;color:#8c672c}
        .home-hero-swatches{display:flex;justify-content:center;gap:8px;flex-wrap:wrap}
        .home-hero-swatches button{display:inline-flex;align-items:center;gap:9px;padding:7px 10px;border:1px solid transparent;border-radius:999px;background:transparent;color:#5b6270;font:inherit;cursor:pointer;transition:background .2s,border-color .2s,color .2s}
        .home-hero-swatches button[aria-pressed=true]{border-color:#e5ded2;background:#fff;color:#111827;font-weight:700}
        .home-hero-swatches button:focus-visible,.home-hero a:focus-visible{outline:3px solid #d6a85f;outline-offset:3px}
        .home-hero-dot{width:12px;height:12px;border-radius:50%}
        .home-hero-features{justify-self:end;margin:0;padding-left:18px;line-height:1.8}
        .home-hero-main{position:relative;display:flex;flex:1;align-items:center;min-height:360px}
        .home-hero-title{position:relative;z-index:1;margin:0;font-size:clamp(3.7rem,10.6vw,9.5rem);font-weight:850;line-height:.9;letter-spacing:-.075em}
        .home-hero-title small{display:block;margin-top:15px;text-align:right;font-size:.16em;letter-spacing:.2em;color:var(--hero-accent);transition:color .25s}
        .home-hero-visual{position:absolute;right:3%;top:50%;width:min(36vw,410px);aspect-ratio:1;perspective:1100px;transform:translateY(-50%)}
        .home-hero-stage{position:relative;width:100%;height:100%;transform-style:preserve-3d;transform:rotateY(-18deg) rotateX(6deg);transition:transform .2s ease-out}
        .home-hero-layer,.home-hero-face{position:absolute;inset:0;border-radius:50%}
        .home-hero-layer{background:#0b101c}
        .home-hero-face{display:grid;place-items:center;overflow:hidden;border:12px solid var(--hero-accent);background:radial-gradient(circle at 30% 25%,#3a4763,#111827 70%);box-shadow:0 40px 70px -20px #11182799;transform:translateZ(7px);transition:border-color .25s}
        .home-hero-face img{width:64%;height:64%;object-fit:contain;filter:drop-shadow(0 18px 12px #0008)}
        .home-hero-glyph{display:grid;place-items:center;width:60%;height:60%;border-radius:50%;background:color-mix(in srgb,var(--hero-accent) 18%,#111827);color:var(--hero-accent);font-size:clamp(5rem,13vw,10rem);filter:drop-shadow(0 20px 14px #0009)}
        .home-hero-bottom{display:grid;grid-template-columns:1fr 1.4fr 1fr;gap:20px;align-items:end;color:#5b6270}
        .home-hero-bottom p{max-width:290px;margin:0;font-size:1rem;line-height:1.6}
        .home-hero-bottom b{color:#111827}
        .home-hero-bottom .home-hero-line{font-style:italic}
        .home-hero-cta{justify-self:end;display:inline-flex;align-items:center;justify-content:center;min-height:46px;border-radius:10px;background:#111827;padding:11px 22px;color:white;font-weight:700;box-shadow:0 5px 0 #d6a85f;transition:transform .15s,background .15s}
        .home-hero-cta:hover{transform:translateY(-3px);background:#273248}
        @media(max-width:760px){
          .home-hero{min-height:0}
          .home-hero-inner{min-height:0;padding:26px 20px 34px}
          .home-hero-top,.home-hero-bottom{grid-template-columns:1fr;gap:14px}
          .home-hero-swatches{justify-content:flex-start}
          .home-hero-features{justify-self:start}
          .home-hero-main{min-height:0;flex-direction:column;align-items:flex-start;gap:28px;padding:42px 0 30px}
          .home-hero-title{font-size:clamp(3.5rem,14vw,7rem)}
          .home-hero-title small{text-align:left}
          .home-hero-visual{position:relative;top:auto;right:auto;align-self:center;width:min(62vw,330px);transform:none}
          .home-hero-cta{justify-self:start}
        }
        @media(prefers-reduced-motion:reduce){.home-hero *{transition:none!important}.home-hero-stage{transform:none!important}}
      `}</style>
      <div className="home-hero-inner">
        <div className="home-hero-top">
          <p>Made for students</p>
          <div className="home-hero-swatches" role="group" aria-label="Explore by category">
            {categories.map((category) => (
              <button
                key={category.name}
                type="button"
                aria-pressed={activeCategory.name === category.name}
                onClick={() => { setActiveCategory(category); resetStage(); }}
              >
                <span className="home-hero-dot" style={{ background: category.color }}/>
                {category.name}
              </button>
            ))}
          </div>
          <ul className="home-hero-features">
            <li>Chat with sellers</li>
            <li>Save items to your wishlist</li>
            <li>AI help with descriptions and prices</li>
          </ul>
        </div>

        <div className="home-hero-main">
          <h1 className="home-hero-title">
            Campus<br/>Cart
            <small>STUDENT MARKETPLACE</small>
          </h1>
          <div className="home-hero-visual" onPointerMove={tiltStage} onPointerLeave={resetStage}>
            <div className="home-hero-stage" ref={stage}>
              {Array.from({ length: 12 }, (_, index) => (
                <i className="home-hero-layer" key={index} style={{ transform: `translateZ(${-index * 5}px)` }}/>
              ))}
              <div className="home-hero-face">
                {typeof product?.images?.[0] === 'string' && product.images[0]
                  ? <img src={product.images[0]} alt={product.title}/>
                  : <span className="home-hero-glyph" role="img" aria-label={activeCategory.name}>{activeCategory.emoji}</span>}
              </div>
            </div>
          </div>
        </div>

        <div className="home-hero-bottom">
          <p className="home-hero-line">Your senior’s old textbook could be your <b>next one.</b></p>
          <p>Buy, sell and pass things along <b>on your own campus.</b></p>
          <Link to="/marketplace" className="home-hero-cta">Explore listings</Link>
        </div>
      </div>
    </section>
  );
}
