import { useCallback, useRef, useState } from 'react';
import { Button, PageState } from '../../../../components/ui';
import { useListingForm } from './useListingForm';
import { PhotoUpload } from './PhotoUpload';
import { Preview } from './Preview';
import ImageLightbox from './ImageLightbox';

const CATEGORIES = ['Electronics', 'Books and Study Materials', 'Notes', 'Fashion', 'Accessories', 'Hostel Essentials', 'Bicycles', 'Furniture', 'Clothing', 'Sports Equipment', 'Others'];
const CONDITIONS = ['Brand New', 'Like New', 'Good', 'Fair'];
const CONTACTS = ['Chat', 'Phone', 'Email'];

export default function Sell({ edit = false }) {
  const { form, files, error, loading, loadError, uploading, aiTask, priceSuggestion, change, selectFiles, submit, retryLoad, generateDescription, suggestPrice } = useListingForm(edit);
  const [activeImage, setActiveImage] = useState(null);
  const imageTrigger = useRef(null);
  const openImage = useCallback((src, alt) => {
    if (!src) return;
    imageTrigger.current = document.activeElement;
    setActiveImage({ src, alt });
  }, []);
  const closeImage = useCallback(() => {
    setActiveImage(null);
    if (imageTrigger.current?.isConnected) imageTrigger.current.focus();
  }, []);
  const bind = (name) => ({ name, value: form[name], onChange: change });

  if (loading) return <div className="mx-auto max-w-5xl px-4 py-10"><PageState loading title="Loading listing" /></div>;
  if (loadError) return <div className="mx-auto max-w-5xl px-4 py-10"><PageState title="Listing couldn’t be loaded" message={loadError} action={<Button onClick={retryLoad}>Try again</Button>} /></div>;

  return (
    <main className="sell-ui">
      <style>{sellCss}</style>
      <header>
        <h1>{edit ? 'Edit your item' : 'Sell an item'}</h1>
        <p>Share clear details to help the right buyer find you.</p>
      </header>

      <div className="sell-grid">
        <form onSubmit={submit}>
          <section className="sell-panel">
            <h2>Item details</h2>
            <label className="sell-field">
              <span>Product title</span>
              <input maxLength="120" placeholder="e.g. Engineering mathematics textbook" required {...bind('title')} />
            </label>
            <div className="sell-ai">
              <label className="sell-field">
                <span>Description</span>
                <textarea rows="2" maxLength="2000" placeholder="Include condition, usage and any useful details" required {...bind('description')} />
              </label>
              <button type="button" disabled={Boolean(aiTask)} onClick={generateDescription}>
                {aiTask === 'description' ? 'Creating…' : 'Create description'}
              </button>
            </div>

            <div className="sell-two">
              <div className="sell-ai">
                <label className="sell-field">
                  <span>Price (₹)</span>
                  <input type="number" min="0" placeholder="0" required {...bind('price')} />
                </label>
                <button type="button" disabled={Boolean(aiTask)} onClick={suggestPrice}>
                  {aiTask === 'price' ? 'Checking…' : 'Estimate from listings'}
                </button>
                {priceSuggestion && <p className="price-suggestion" role="status">{Number.isFinite(priceSuggestion.suggestedPrice)
                  ? `Estimate ₹${Number(priceSuggestion.suggestedPrice).toLocaleString('en-IN')} · range ₹${Number(priceSuggestion.minPrice).toLocaleString('en-IN')}–₹${Number(priceSuggestion.maxPrice).toLocaleString('en-IN')}. `
                  : ''}{priceSuggestion.reason}</p>}
              </div>
              <label className="sell-field">
                <span>Category</span>
                <select required {...bind('category')}>
                  <option value="" disabled>Select an option</option>
                  {CATEGORIES.map((option) => <option key={option}>{option}</option>)}
                </select>
              </label>
              <label className="sell-field">
                <span>Condition</span>
                <select required {...bind('condition')}>
                  <option value="" disabled>Select an option</option>
                  {CONDITIONS.map((option) => <option key={option}>{option}</option>)}
                </select>
              </label>
              <label className="sell-field">
                <span>Campus location</span>
                <input placeholder="Library, hostel block..." required {...bind('location')} />
              </label>
            </div>
          </section>

          <section className="sell-panel">
            <h2>Photos</h2>
            <PhotoUpload files={files} onSelect={selectFiles} onPreview={openImage} />
            {form.images.length > 0 && (
              <div className="sell-thumbs" aria-label="Existing photos">
                {form.images.map((image, index) => (
                  <div key={image}>
                    <button type="button" className="preview" onClick={() => openImage(image, `Existing listing photo ${index + 1}`)} aria-label={`View existing photo ${index + 1} full size`}>
                      <img src={image} alt={`Existing listing photo ${index + 1}`} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <label className="sell-field">
              <span>Contact preference</span>
              <select required {...bind('contactPreference')}>
                {CONTACTS.map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
            {error && <p className="sell-error" role="alert">{error}</p>}
            <button className="sell-btn gold" disabled={Boolean(uploading)}>
              {uploading ? 'Publishing…' : edit ? 'Save changes' : 'Publish listing'}
            </button>
          </section>
        </form>

        <Preview form={form} files={files} onPreview={openImage} />
      </div>
      {activeImage && <ImageLightbox src={activeImage.src} alt={activeImage.alt} onClose={closeImage}/>}
    </main>
  );
}

const sellCss = `
.sell-ui{--ink:#111827;--gold:#D6A85F;--cream:#F5F0E8;min-height:calc(100vh - 75px);padding:18px 20px 20px;
  background:radial-gradient(900px 420px at 80% 0,#ecd9b5,transparent),var(--cream);color:var(--ink);font-family:inherit}
.sell-ui *{box-sizing:border-box}
.sell-ui header,.sell-grid{max-width:1180px;margin:0 auto}
.sell-ui header{display:flex;align-items:baseline;gap:16px;flex-wrap:wrap;margin-bottom:14px}
.sell-ui header h1{font-size:1.8rem;margin:0;color:var(--ink);text-shadow:0 1px 0 #d9c7a4,0 2px 0 #cdb88f,0 8px 16px #11182733}
.sell-ui header p{color:#5b6270;margin:0}
.sell-grid{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:24px}
.sell-ui form{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:18px}
.sell-panel{background:#fff;border-radius:20px;padding:16px 18px;margin:0;border:1px solid #eadfca;
  box-shadow:0 6px 0 #e2d2b1,0 22px 40px -18px #11182755;transition:transform .25s,box-shadow .25s}
.sell-panel:focus-within{transform:translateY(-4px);box-shadow:0 10px 0 var(--gold),0 30px 50px -18px #11182766}
.sell-ui h2{margin:0 0 10px;font-size:1.1rem}
.sell-field{display:block;margin-bottom:10px;font-size:.88rem;font-weight:600}
.sell-field span{display:block;margin-bottom:4px}
.sell-ui input:not([type=file]),.sell-ui select,.sell-ui textarea{width:100%;height:40px;padding:8px 12px;font:inherit;font-weight:400;
  border:1px solid #e4d8c0;border-radius:12px;background:#fdfbf7;box-shadow:inset 0 3px 6px #1118270f}
.sell-ui input:focus,.sell-ui select:focus,.sell-ui textarea:focus,.sell-ui button:focus-visible,.sell-ui [role=button]:focus-within{outline:3px solid var(--gold);outline-offset:2px}
.sell-ui textarea{height:60px!important;resize:none}
.sell-ai{position:relative}
.sell-ai>button{position:absolute;top:0;right:0;border:0;background:none;padding:0;font-family:inherit;font-weight:700;font-size:.78rem;color:#8a6a34;text-decoration:underline;cursor:pointer}
.sell-two{display:grid;grid-template-columns:1fr 1fr;gap:0 14px;margin:0}
.sell-btn{font:inherit;font-weight:700;padding:12px 20px;border-radius:12px;border:0;cursor:pointer;margin-bottom:10px;transition:transform .1s,box-shadow .1s}
.sell-btn.ghost{background:#fff;border:1px solid #e4d8c0;box-shadow:0 5px 0 #d9c7a4}
.sell-btn.gold{width:100%;background:linear-gradient(#e6bd77,var(--gold));box-shadow:0 6px 0 #9c7436,0 14px 22px -8px #9c743699}
.sell-btn:active{transform:translateY(5px);box-shadow:0 0 0 transparent}
.sell-btn:disabled{opacity:.6;cursor:wait}
.sell-drop{display:grid;place-items:center;gap:6px;padding:18px 10px;margin-bottom:10px;border:2px dashed var(--gold);border-radius:16px;background:#fbf6ec;color:#8c672c;
  cursor:pointer;text-align:center;transition:transform .2s,background .2s}
.sell-drop.on,.sell-drop:hover{transform:scale(1.02);background:#f6ead1}
.sell-drop strong{color:var(--ink)}
.sell-drop small{color:#667085}
.sell-photo-count{font-size:.78rem;color:#5b6270;margin:0 0 8px}
.sell-thumbs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin:0 0 10px}
.sell-thumbs>div{position:relative;min-width:0}
.sell-thumbs>div>button.preview{display:block;width:100%;padding:0;border:0;background:none;cursor:zoom-in}
.sell-thumbs img{width:100%;height:auto;aspect-ratio:1;object-fit:cover;border-radius:10px;box-shadow:0 8px 14px -6px #11182788}
.sell-thumbs .cover img{border:3px solid var(--gold)}
.sell-thumbs .make-cover{position:absolute;left:4px;top:4px;display:grid;place-items:center;width:22px;height:22px;border:0;border-radius:50%;background:#111827cc;color:#fff;font-size:13px;cursor:pointer}
.sell-thumbs .cover .make-cover{background:var(--gold);color:var(--ink)}
.sell-thumbs .remove{position:absolute;top:-6px;right:-6px;width:20px;height:20px;border:0;border-radius:50%;background:var(--ink);color:#fff;line-height:1;cursor:pointer}
.sell-thumbs>div>button.preview:focus-visible,.sell-thumbs .make-cover:focus-visible,.sell-thumbs .remove:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
.sell-thumbs .add{position:relative;display:grid;place-items:center;aspect-ratio:1;border:2px dashed var(--gold);border-radius:10px;font-size:1.4rem;color:#8a6a34;cursor:pointer}
.sell-thumbs .add input{position:absolute;opacity:0;width:1px;height:1px}
.price-suggestion{margin:8px 0 0;font-size:.875rem;color:#667085}
.sell-error{margin:0 0 14px;border-radius:10px;background:#fee2e2;padding:12px;color:#991b1b}
.sell-grid>aside{position:static}
.sell-grid .sell-card{padding:14px}
.sell-grid .sell-photo{height:170px}
.sell-grid .sell-card h3{margin-top:12px}
@media(max-width:1000px){.sell-grid,.sell-ui form{grid-template-columns:1fr}.sell-grid>aside{order:-1}}
@media(max-width:520px){.sell-ui{padding:28px 14px 60px}.sell-two{grid-template-columns:1fr}.sell-panel{padding:20px}}
@media(prefers-reduced-motion:reduce){.sell-ui *{transition:none!important}}
`;
