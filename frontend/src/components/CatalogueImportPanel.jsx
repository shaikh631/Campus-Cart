import { useCallback, useEffect, useState } from 'react';
import { Database, Download, RefreshCw, Trash2 } from 'lucide-react';
import api from '../services/api';
import { Button, Feedback, PageState } from './ui';

const initialState = { status: null, error: '' };
const count = (value) => Number(value || 0).toLocaleString();

export default function CatalogueImportPanel() {
  const [result, setResult] = useState(initialState);
  const [requestError, setRequestError] = useState('');
  const [pending, setPending] = useState(false);
  const status = result.status;

  const loadStatus = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/import/status');
      setResult({ status: data.data.status, error: '' });
    } catch (error) {
      setResult({ status: null, error: error.message || 'Import status could not be loaded.' });
    }
  }, []);

  useEffect(() => {
    let current = true;
    api.get('/admin/import/status')
      .then(({ data }) => {
        if (current) setResult({ status: data.data.status, error: '' });
      })
      .catch((error) => {
        if (current) setResult({ status: null, error: error.message || 'Import status could not be loaded.' });
      });
    return () => { current = false; };
  }, []);
  useEffect(() => {
    if (status?.status !== 'running') return undefined;
    const timer = window.setInterval(loadStatus, 2000);
    return () => window.clearInterval(timer);
  }, [status?.status, loadStatus]);

  const runAction = async (action) => {
    setPending(true);
    setRequestError('');
    try {
      const { data } = await action();
      setResult({ status: data.data.status, error: '' });
    } catch (error) {
      setRequestError(error.message || 'Catalogue import action failed.');
    } finally {
      setPending(false);
    }
  };

  const startImport = () => runAction(() => api.post('/admin/import/huggingface'));
  const retryFailed = () => runAction(() => api.post('/admin/import/retry'));
  const removeCatalogue = () => {
    if (!window.confirm('Remove all Hugging Face catalogue products, variants and categories? Student listings will not be changed.')) return;
    return runAction(() => api.delete('/admin/import/huggingface'));
  };

  if (!status && result.error) {
    return <PageState title="Catalogue import status unavailable" message={result.error} action={<Button onClick={loadStatus}>Try again</Button>}/>;
  }
  if (!status) return <PageState loading title="Loading catalogue import status"/>;

  const running = status.status === 'running';
  const failedCount = status.failedProductIds?.length || 0;
  const percent = running ? status.progressPercent || 0 : (status.status === 'completed' ? 100 : status.progressPercent || 0);

  return (
    <section className="space-y-6" aria-labelledby="catalogue-import-heading">
      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-start">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-brand"><Database size={15}/>Hugging Face dataset</span>
            <h2 id="catalogue-import-heading" className="mt-2 text-2xl font-bold">Catalogue import</h2>
            <p className="mt-2 text-sm leading-6 text-muted">Imports the public <code>aptdot/ecommerce-product-catalog</code> source into isolated catalogue collections. Re-imports update matching external IDs/SKUs and never modify student listings. Imported products are marked as synthetic demo records and cannot be purchased.</p>
            <p className="mt-2 text-xs text-muted">Expected source at the verified revision: 50 products, 135 variants and 5 categories. The importer validates actual source metadata and row counts before writing.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button disabled={pending || running} onClick={startImport}><Download size={16}/>Import / re-import</Button>
            <Button variant="secondary" disabled={pending || running || !failedCount} onClick={retryFailed}><RefreshCw size={16}/>Retry failed ({failedCount})</Button>
            <Button variant="danger" disabled={pending || running || !status.importedProducts} onClick={removeCatalogue}><Trash2 size={16}/>Remove catalogue</Button>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Metric label="Available source products" value={status.totalAvailableProducts} detail="Verified when fetched"/>
          <Metric label="Imported products" value={status.importedProducts} detail={`${count(status.importedCategories)} categories`}/>
          <Metric label="Successful this run" value={status.successfullyImportedProducts} detail={`${count(status.importedVariantsTotal)} variants in database`}/>
          <Metric label="Failed / skipped" value={`${count(failedCount)} / ${count(status.skippedProducts)}`} detail={`${count(status.totalAvailableVariants)} source variants`}/>
        </div>

        <div className="mt-6">
          <div className="mb-2 flex justify-between gap-3 text-sm">
            <span className="font-semibold capitalize">{status.status.replaceAll('_', ' ')}</span>
            <span className="text-muted">{count(status.productsProcessed)} / {count(status.totalProductsToProcess)} products processed</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-canvas" role="progressbar" aria-label="Catalogue import progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow={percent}>
            <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${percent}%` }}/>
          </div>
          <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-muted">
            <span>Last import: {status.lastImportAt ? new Date(status.lastImportAt).toLocaleString() : 'Never'}</span>
            <span>Revision: {status.sourceRevision || 'Set by the importer after fetch'}</span>
          </div>
        </div>

        {status.error && <Feedback className="mt-5">{status.error}</Feedback>}
        {requestError && <Feedback className="mt-5">{requestError}</Feedback>}
        {status.failures?.length > 0 && <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
          <h3 className="font-semibold text-red-900">Failed products</h3>
          <ul className="mt-2 max-h-56 space-y-2 overflow-auto text-sm text-red-800">
            {status.failures.map((failure) => <li key={failure.externalProductId}><strong>{failure.externalProductId}</strong>{failure.sku && ` · ${failure.sku}`}: {failure.message}</li>)}
          </ul>
        </div>}
      </div>
    </section>
  );
}

function Metric({ label, value, detail }) {
  return <div className="rounded-xl border border-line bg-canvas/60 p-4">
    <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
    <p className="mt-2 text-2xl font-bold">{typeof value === 'string' ? value : count(value)}</p>
    <p className="mt-1 text-xs text-muted">{detail}</p>
  </div>;
}
