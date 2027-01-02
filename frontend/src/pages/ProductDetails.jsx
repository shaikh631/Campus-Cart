import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, MapPin, MessageCircle, Share2, ShieldCheck, Star } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/useAuth';
import { Button, Feedback, PageState, Textarea } from '../components/ui';
import MarketplaceProductImage from '../components/MarketplaceProductImage';
import ImageLightbox from './Sell-tailwind/pages/Sell/ImageLightbox';

const emptyListing = { id: null, product: null, error: '' };

export default function ProductDetails() {
  const { id } = useParams();
  const [listing, setListing] = useState(emptyListing);
  const [activeImage, setActiveImage] = useState(0);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportTarget, setReportTarget] = useState('product');
  const [reporting, setReporting] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('cash_on_pickup');
  const [transaction, setTransaction] = useState(null);
  const [transactionPending, setTransactionPending] = useState(false);
  const [sellerFeedback, setSellerFeedback] = useState({ rating: 0, reviewCount: 0, reviews: [], error: '' });
  const [imagePreview, setImagePreview] = useState('');
  const [reviewForm, setReviewForm] = useState({ rating: '5', comment: '' });
  const [reviewPending, setReviewPending] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();
  const userId = user?.id ?? user?._id;
  const loading = listing.id !== id;
  const product = loading ? null : listing.product;
  const isSeller = Boolean(product && userId && String(product.seller?._id) === String(userId));
  const closeImagePreview = useCallback(() => setImagePreview(''), []);

  useEffect(() => {
    let current = true;
    api.get(`/products/${id}`)
      .then(({ data }) => {
        if (current) {
          setTransaction(null);
          setActiveImage(0);
          setImagePreview('');
          setListing({ id, product: data.data.product, error: '' });
          const sellerId = data.data.product.seller?._id;
          if (sellerId) {
            api.get(`/reviews/seller/${sellerId}`)
              .then(({ data: reviewData }) => {
                if (current) setSellerFeedback({
                  rating: reviewData.data.rating,
                  reviewCount: reviewData.data.reviewCount,
                  reviews: reviewData.data.reviews,
                  error: ''
                });
              })
              .catch((error) => {
                if (current) setSellerFeedback((state) => ({ ...state, error: error.message || 'Unable to load seller reviews.' }));
              });
          }
          if (userId) {
            api.post(`/recently-viewed/${id}`).catch((error) => {
              console.error('[marketplace] Could not record recent view', error.message);
            });
            api.get('/transactions').then(({ data: transactionData }) => {
              if (!current) return;
              const ownTransaction = transactionData.data.transactions.find((item) =>
                item.product?._id === id && item.buyer?._id === userId);
              if (ownTransaction) setTransaction(ownTransaction);
            }).catch((error) => {
              console.error('[marketplace] Could not load transaction for listing', error.message);
            });
          }
        }
      })
      .catch((error) => { if (current) setListing({ id, product: null, error: error.message || 'Unable to load this listing.' }); });
    return () => { current = false; };
  }, [id, userId]);

  const contact = async () => {
    if (isSeller) return;
    if (!user) return navigate('/login', { state: { from: `/product/${id}` } });
    setActionError('');
    try {
      const { data } = await api.post('/messages/conversations', { productId: id });
      navigate('/messages', { state: { conversationId: data.data.conversation._id } });
    } catch (error) {
      setActionError(error.message || 'Unable to start a conversation.');
    }
  };

  const save = async () => {
    if (isSeller) return;
    if (!user) return navigate('/login', { state: { from: `/product/${id}` } });
    setActionError('');
    setNotice('');
    try {
      await api.post(`/wishlist/${id}`);
      setNotice('Listing saved to your wishlist.');
    } catch (error) {
      setActionError(error.message || 'Unable to save this listing.');
    }
  };

  const report = async (event) => {
    event.preventDefault();
    setReporting(true);
    setActionError('');
    try {
      const form = new FormData(event.currentTarget);
      await api.post('/reports', {
        targetType: reportTarget,
        targetId: reportTarget === 'product' ? id : product.seller._id,
        reason: form.get('reason'),
        description: form.get('description')
      });
      setReportOpen(false);
      setNotice('Thank you. Your report has been submitted.');
    } catch (error) {
      setActionError(error.message || 'Unable to submit your report.');
    } finally {
      setReporting(false);
    }
  };

  const share = async () => {
    setActionError('');
    try {
      if (navigator.share) await navigator.share({ title: product.title, url: window.location.href });
      else {
        await navigator.clipboard.writeText(window.location.href);
        setNotice('Listing link copied.');
      }
    } catch (error) {
      if (error.name !== 'AbortError') setActionError(error.message || 'Unable to share this listing.');
    }
  };

  const beginPurchase = async () => {
    if (!user) return navigate('/login', { state: { from: `/product/${id}` } });
    if (isSeller || !selectedPaymentOption) return;
    setActionError('');
    setNotice('');
    setTransactionPending(true);
    try {
      const { data } = await api.post('/transactions', {
        productId: id,
        paymentMethod: selectedPaymentOption.key
      });
      setTransaction(data.data.transaction);
    } catch (error) {
      setActionError(error.message || 'Unable to start this transaction.');
    } finally {
      setTransactionPending(false);
    }
  };

  const submitReview = async (event) => {
    event.preventDefault();
    if (!transaction?._id) return;
    setReviewPending(true);
    setActionError('');
    try {
      await api.post('/reviews', {
        transactionId: transaction._id,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment
      });
      const { data } = await api.get(`/reviews/seller/${product.seller._id}`);
      setSellerFeedback({
        rating: data.data.rating,
        reviewCount: data.data.reviewCount,
        reviews: data.data.reviews,
        error: ''
      });
      setReviewForm({ rating: '5', comment: '' });
      setNotice('Your review has been submitted.');
    } catch (error) {
      setActionError(error.message || 'Unable to submit your review.');
    } finally {
      setReviewPending(false);
    }
  };

  if (loading) return <div className="mx-auto max-w-7xl px-4 py-10"><PageState loading title="Loading listing" /></div>;
  if (listing.error || !product) return <div className="mx-auto max-w-7xl px-4 py-10"><PageState title="Listing unavailable" message={listing.error || 'This listing could not be found.'} action={<Button onClick={() => navigate('/marketplace')}>Browse marketplace</Button>} /></div>;

  const images = Array.isArray(product.images) ? product.images.filter((image) => typeof image === 'string' && image) : [];
  const paymentOptions = product.seller?.availablePaymentMethods || [];
  const selectedPaymentOption = paymentOptions.find((option) => option.key === selectedPaymentMethod) || paymentOptions[0];
  const mainImage = images[activeImage] || images[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:py-10">
      <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-14">
        <section className="min-w-0" aria-label="Product images">
          <div className={`grid gap-3 ${images.length > 1 ? 'sm:grid-cols-[64px_minmax(0,1fr)]' : ''}`}>
            {images.length > 1 && <div className="order-2 flex gap-2 overflow-auto sm:order-1 sm:flex-col">
              {images.map((image, index) => <button type="button" key={`${image}-${index}`} aria-label={`View image ${index + 1} full size`} aria-pressed={activeImage === index} className={`size-16 shrink-0 overflow-hidden rounded-xl border-2 ${activeImage === index ? 'border-brand' : 'border-line'}`} onClick={() => { setActiveImage(index); setImagePreview(image); }}><img className="size-full object-cover" src={image} alt=""/></button>)}
            </div>}
            <div className={`${images.length > 1 ? 'order-1 sm:order-2' : ''} aspect-square overflow-hidden rounded-xl border border-line bg-[#fafafa]`}>
              {mainImage
                ? <button type="button" className="group size-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-brand" onClick={() => setImagePreview(mainImage)} aria-label={`View full-size image ${activeImage + 1}`}><MarketplaceProductImage product={product} imageUrl={mainImage} className="group"/></button>
                : <MarketplaceProductImage product={product} className="group"/>}
            </div>
          </div>
        </section>

        <section className="min-w-0" aria-label="Product details">
          <span className="text-xs font-semibold uppercase tracking-[.12em] text-muted">{product.category}</span>
          <h1 className="mt-2 text-2xl font-bold leading-tight text-ink sm:text-3xl">{product.title}</h1>
          <strong className="mt-4 block text-3xl font-semibold text-ink">₹{Number(product.price).toLocaleString('en-IN')}</strong>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
            <span>{product.condition}</span>
            <span className="inline-flex items-center gap-1"><MapPin size={15}/>{product.location}</span>
            <span className={product.status === 'active' ? 'text-emerald-700' : 'text-muted'}>{product.status === 'active' ? 'Available' : 'Unavailable'}</span>
          </div>

          {isSeller
            ? <section className="mt-6 border-y border-line py-5">
              <h2 className="text-base font-semibold">Your listing</h2>
              <p className="mt-1 text-sm text-muted">Purchase options are hidden for your own listing.</p>
              <Link className="mt-2 inline-block text-sm font-semibold text-brand hover:underline" to="/my-listings">Manage your listings</Link>
            </section>
            : <section className="mt-6 border-y border-line py-5">
            <h2 className="text-base font-semibold">Purchase options</h2>
            {product.status !== 'active' ? <p className="mt-3 text-sm text-muted">This listing is not available for purchase.</p>
                : transaction ? <div className="mt-4 rounded-xl bg-brand-soft p-4">
                  <strong className="block">Transaction {transaction.status}</strong>
                  <p className="mt-1 text-sm">{transaction.paymentMethod === 'upi' ? 'UPI Payment' : 'Cash on Pickup'} · ₹{Number(transaction.amount).toLocaleString('en-IN')}</p>
                  <p className="mt-2 text-sm">{transaction.paymentInstructions}</p>
                  {transaction.paymentMethod === 'upi' && <p className="mt-2 break-all text-sm font-semibold">Seller UPI ID: {transaction.sellerUpiId || product.seller?.upiId}</p>}
                  <Link className="mt-3 inline-block text-sm font-semibold text-brand hover:underline" to="/dashboard">View transaction history</Link>
                </div>
                : paymentOptions.length ? <div className="mt-4">
                  <p className="text-sm font-medium">Available payment methods</p>
                  <div className="mt-2 grid gap-2">
                    {paymentOptions.map((option) => <label key={option.key} className="flex cursor-pointer items-center gap-2 rounded-lg border border-line p-3 text-sm transition-colors hover:bg-canvas">
                      <input type="radio" name="payment-method" value={option.key} checked={selectedPaymentOption?.key === option.key} onChange={() => setSelectedPaymentMethod(option.key)}/>
                      {option.label}
                    </label>)}
                  </div>
                  {selectedPaymentOption?.key === 'upi' && <p className="mt-3 break-all rounded-lg bg-canvas p-3 text-sm"><strong>Seller UPI ID:</strong> {product.seller?.upiId}</p>}
                  <p className="mt-3 text-sm text-muted">{selectedPaymentOption?.instructions}</p>
                  <Button className="mt-4 w-full" disabled={transactionPending || !selectedPaymentOption} onClick={beginPurchase}>
                    {transactionPending ? 'Starting…' : `Buy with ${selectedPaymentOption?.label || 'selected method'}`}
                  </Button>
                </div> : <p className="mt-3 text-sm text-muted">The seller has not enabled a payment method. Contact them to arrange a purchase.</p>}
            <div className="mt-4 grid grid-cols-2 gap-2">
              {!isSeller && <Button variant="secondary" className="w-full" onClick={contact}><MessageCircle size={17}/>Contact seller</Button>}
              {!isSeller && <Button variant="secondary" className="w-full" onClick={save}><Heart size={17}/>Wishlist</Button>}
            </div>
          </section>}

          <section className="mt-6">
            <h2 className="text-base font-semibold">Description</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted">{product.description}</p>
          </section>

          <section className="mt-7 border-t border-line pt-5">
            <h2 className="text-base font-semibold">Seller details</h2>
            <div className="my-4 flex items-center gap-3">
              {product.seller?.profileImage
                ? <img className="size-11 rounded-full object-cover" src={product.seller.profileImage} alt=""/>
                : <span className="grid size-11 place-items-center rounded-full bg-brand-soft font-bold text-brand">{product.seller?.name?.[0] || 'S'}</span>}
              <div><strong className="block">{product.seller?.name || 'Campus member'}</strong><span className="text-sm text-muted">{product.seller?.college}</span></div>
            </div>
            <p className="mb-3 flex items-center gap-2 text-sm" aria-label={`${sellerFeedback.rating.toFixed(1)} out of 5 stars from ${sellerFeedback.reviewCount} reviews`}>
              <Star size={16} className="fill-amber-400 text-amber-400"/>
              <strong>{sellerFeedback.rating ? sellerFeedback.rating.toFixed(1) : 'New seller'}</strong>
              <span className="text-muted">({sellerFeedback.reviewCount} reviews)</span>
            </p>
            <p className="mb-3 flex items-center gap-2 text-sm font-medium text-brand"><ShieldCheck size={17}/>Campus community member</p>
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="subtle" className="px-0 text-sm text-muted hover:text-ink" onClick={share}><Share2 size={16}/>Share listing</Button>
            <Button variant="subtle" className="px-0 text-sm underline" onClick={() => { setReportTarget('product'); setReportOpen(true); }}>Report listing</Button>
            {!isSeller && <Button variant="subtle" className="px-0 text-sm underline" onClick={() => { setReportTarget('user'); setReportOpen(true); }}>Report seller</Button>}
            </div>
          </section>

          {user && transaction?.status === 'Paid' && !sellerFeedback.reviews.some((review) => review.transaction === transaction._id) && <form className="mt-6 grid gap-3 border-t border-line pt-5" onSubmit={submitReview}>
            <h3 className="font-semibold">Rate this seller</h3>
            <label className="grid gap-1 text-sm font-medium">Rating
              <select className="rounded-xl border border-line p-3" value={reviewForm.rating} onChange={(event) => setReviewForm((state) => ({ ...state, rating: event.target.value }))}>
                {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} {rating === 1 ? 'star' : 'stars'}</option>)}
              </select>
            </label>
            <Textarea label="Feedback (optional)" maxLength="1000" value={reviewForm.comment} onChange={(event) => setReviewForm((state) => ({ ...state, comment: event.target.value }))}/>
            <Button type="submit" disabled={reviewPending}>{reviewPending ? 'Submitting…' : 'Submit review'}</Button>
          </form>}
          <section className="mt-6 border-t border-line pt-5" aria-labelledby="seller-reviews-heading">
            <h3 id="seller-reviews-heading" className="font-semibold">Buyer feedback</h3>
            {sellerFeedback.error ? <p className="mt-2 text-sm text-muted">{sellerFeedback.error}</p>
              : sellerFeedback.reviews.length ? <ul className="mt-3 grid gap-3">
                {sellerFeedback.reviews.slice(0, 3).map((review) => <li key={review._id} className="rounded-lg border border-line p-3">
                  <div className="flex items-center justify-between gap-2"><strong className="text-sm">{review.buyer?.name || 'Campus buyer'}</strong><span className="inline-flex items-center gap-1 text-sm"><Star size={14} className="fill-amber-400 text-amber-400"/>{review.rating}/5</span></div>
                  {review.product?.title && <p className="mt-1 text-xs text-muted">Purchase: {review.product.title}</p>}
                  {review.comment && <p className="mt-2 text-sm text-muted">{review.comment}</p>}
                </li>)}
              </ul>
                : <p className="mt-2 text-sm text-muted">No buyer reviews yet.</p>}
          </section>
        </section>
      </div>

      {actionError && <div className="mt-5"><Feedback>{actionError}</Feedback></div>}
      {notice && <div className="mt-5"><Feedback variant="success">{notice}</Feedback></div>}

      {reportOpen && <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4">
        <form className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl" onSubmit={report}>
          <Button variant="subtle" className="absolute right-3 top-3 min-h-9 px-3 text-xl" aria-label="Close report form" onClick={() => setReportOpen(false)}>×</Button>
          <h2 className="text-xl font-semibold">Report {reportTarget === 'product' ? 'listing' : 'seller'}</h2>
          <label className="mt-5 flex flex-col gap-2 text-sm font-medium">Reason<select className="rounded-xl border border-line p-3" name="reason" required><option>Spam</option><option>Prohibited item</option><option>Misleading information</option><option>Harassment</option><option>Other</option></select></label>
          <Textarea className="mt-4" label="Description" name="description" maxLength="1000"/>
          {actionError && <Feedback className="mt-4">{actionError}</Feedback>}
          <Button type="submit" disabled={reporting} className="mt-5 w-full">{reporting ? 'Submitting…' : 'Submit report'}</Button>
        </form>
      </div>}
      {imagePreview && <ImageLightbox src={imagePreview} alt={`${product.title} full-size image`} onClose={closeImagePreview}/>}
    </div>
  );
}
