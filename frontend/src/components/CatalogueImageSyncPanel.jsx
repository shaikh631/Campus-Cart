import { ImagePlus, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import { Button, Feedback, PageState } from './ui';

const count = (value) => Number(value || 0).toLocaleString();
const emptyResult = { status: null, error: '' };

export default function CatalogueImageSyncPanel() {
  const [result, setResult] = useState(emptyResult);
  const [requestError, setRequestError] = useState('');
  const [pending, setPending] = useState(false);
  const status = result.status;

  const loadStatus = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/images/status');
      setResult({ status: data.data.status, error: '' });
    } catch (error) {
      setResult({ status: null, error: error.message || 'Image synchronization status could not be loaded.' });
    }
  }, []);

  useEffect(() => {
    let current = true;
    api.get('/admin/images/status')
      .then(({ data }) => {
        if (current) setResult({ status: data.data.status, error: '' });
      })
      .catch((error) => {
        if (current) setResult({ status: null, error: error.message || 'Image synchronization status could not be loaded.' });
      });
    return () => { current = false; };
  }, []);

  useEffect(() => {
    if (status?.status !== 'running') return undefined;
    const timer = window.setInterval(loadStatus, 2500);
    return () => window.clearInterval(timer);
  }, [status?.status, loadStatus]);

  const runAction = async (action) => {
    setPending(true);
    setRequestError('');
    try {
      const { data } = await action();
      setResult({ status: data.data.status, error: '' });
    } catch (error) {
      setRequestError(error.message || 'Image synchronization could not be started.');
    } finally {
      setPending(false);
    }
  };

  if (!status && result.error) {
    return <PageState title="Image synchronization status unavailable" message={result.error} action={<Button onClick={loadStatus}>Try again</Button>}/>;
  }
  if (!status) return <PageState loading title="Loading image synchronization status"/>;

  const running = status.status === 'running';
  const failedCount = status.failedProductIds?.length || 0;
  const percent = running ? status.progressPercent || 0 : (status.status === 'completed' ? 100 : status.progressPercent || 0);

  return (
    <section className="space-y-6" aria-labelledby="catalogue-image-sync-heading">
      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-start">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-brand"><ImagePlus size={15}/>Shopify image source</span>
            <h2 id="catalogue-image-sync-heading" className="mt-2 text-2xl font-bold">Catalogue image synchronization</h2>
            <p className="mt-2 text-sm leading-6 text-muted">Finds title-, description- and category-compatible products in <code>Shopify/product-catalogue</code>, then caches only high-confidence matches in Cloudinary. Existing product images are preserved; uncertain matches remain unmatched.</p>
            <p className="mt-2 text-xs leading-5 text-muted">The source declares Apache-2.0 and describes real merchant-catalogue products, without per-image creator attribution. Source dataset, revision and match provenance are retained with each synchronized image.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button disabled={pending || running} onClick={() => runAction(() => api.post('/admin/images/sync'))}><ImagePlus size={16}/>Synchronize images</Button>
            <Button variant="secondary" disabled={pending || running || !failedCount} onClick={() => runAction(() => api.post('/admin/images/retry'))}><RefreshCw size={16}/>Retry failed ({failedCount})</Button>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Metric label="Catalogue products" value={status.totalProducts}/>
          <Metric label="Matched images" value={status.matchedImages}/>
          <Metric label="Unmatched products" value={status.unmatchedProducts}/>
          <Metric label="Failed matches" value={status.failedImageMatches} detail={`${count(status.preservedExistingImages)} existing images preserved`}/>
        </div>

        <div className="mt-6">
          <div className="mb-2 flex justify-between gap-3 text-sm">
            <span className="font-semibold capitalize">{status.status.replaceAll('_', ' ')}</span>
            <span className="text-muted">{count(status.productsProcessed)} / {count(status.totalProductsToProcess)} products processed</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-canvas" role="progressbar" aria-label="Catalogue image synchronization progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow={percent}>
            <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${percent}%` }}/>
          </div>
          <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-muted">
            <span>Last synchronization: {status.lastSyncAt ? new Date(status.lastSyncAt).toLocaleString() : 'Never'}</span>
            <span>Source revision: {status.sourceRevision || 'Pinned at synchronization'}</span>
          </div>
        </div>

        {status.error && <Feedback className="mt-5">{status.error}</Feedback>}
        {requestError && <Feedback className="mt-5">{requestError}</Feedback>}
        {status.failures?.length > 0 && <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
          <h3 className="font-semibold text-red-900">Image matches to retry</h3>
          <ul className="mt-2 max-h-56 space-y-2 overflow-auto text-sm text-red-800">
            {status.failures.map((failure) => <li key={failure.externalProductId}><strong>{failure.name || failure.externalProductId}</strong>: {failure.message}</li>)}
          </ul>
        </div>}
      </div>
    </section>
  );
}

function Metric({ label, value, detail }) {
  return <div className="rounded-xl border border-line bg-canvas/60 p-4">
    <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
    <p className="mt-2 text-2xl font-bold">{count(value)}</p>
    {detail && <p className="mt-1 text-xs text-muted">{detail}</p>}
  </div>;
}
