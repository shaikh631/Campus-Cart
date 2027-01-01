import { useEffect, useState } from 'react';
import api from '../services/api';
import { Button, Feedback, PageState } from '../components/ui';
import CatalogueImportPanel from '../components/CatalogueImportPanel';
import CatalogueImageSyncPanel from '../components/CatalogueImageSyncPanel';

const emptyData = { users: [], products: [], reports: [] };
const tabs = ['users', 'products', 'reports', 'catalogue', 'images'];

export default function Admin() {
  const [tab, setTab] = useState('users');
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState({ key: null, data: emptyData, error: '' });
  const [actionError, setActionError] = useState('');
  const [pendingId, setPendingId] = useState('');
  const loading = result.key !== retryCount;
  const data = loading ? emptyData : result.data;
  const error = loading ? '' : result.error;

  useEffect(() => {
    let current = true;
    Promise.all([api.get('/admin/users'), api.get('/admin/products'), api.get('/admin/reports')])
      .then(([users, products, reports]) => {
        if (current) setResult({ key: retryCount, data: { users: users.data.data.users, products: products.data.data.products, reports: reports.data.data.reports }, error: '' });
      })
      .catch((requestError) => {
        if (current) setResult({ key: retryCount, data: emptyData, error: requestError.message || 'Unable to load admin data.' });
      });
    return () => { current = false; };
  }, [retryCount]);

  const toggleUser = async (user) => {
    setPendingId(user._id);
    setActionError('');
    try {
      const { data: result } = await api.patch(`/admin/users/${user._id}/status`, { isSuspended: !user.isSuspended });
      setResult((current) => ({ ...current, data: { ...current.data, users: current.data.users.map((item) => item._id === user._id ? result.data.user : item) } }));
    } catch (requestError) {
      setActionError(requestError.message || 'Unable to update this user.');
    } finally {
      setPendingId('');
    }
  };

  const removeProduct = async (product) => {
    if (!window.confirm('Remove this listing?')) return;
    setPendingId(product._id);
    setActionError('');
    try {
      const { data: result } = await api.delete(`/admin/products/${product._id}`);
      setResult((current) => ({ ...current, data: { ...current.data, products: current.data.products.map((item) => item._id === product._id ? result.data.product : item) } }));
    } catch (requestError) {
      setActionError(requestError.message || 'Unable to remove this listing.');
    } finally {
      setPendingId('');
    }
  };

  const updateReportStatus = async (report, status) => {
    setPendingId(report._id);
    setActionError('');
    try {
      const { data: result } = await api.patch(`/admin/reports/${report._id}/status`, { status });
      setResult((current) => ({
        ...current,
        data: {
          ...current.data,
          reports: current.data.reports.map((item) => item._id === report._id ? result.data.report : item)
        }
      }));
    } catch (requestError) {
      setActionError(requestError.message || 'Unable to update this report.');
    } finally {
      setPendingId('');
    }
  };

  const rows = data[tab] || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-7"><span className="text-xs font-bold uppercase tracking-[.16em] text-brand">Administration</span><h1 className="mt-2 text-3xl font-bold">Admin console</h1></div>
      <div className="mb-5 flex gap-2 overflow-x-auto border-b border-line" role="tablist" aria-label="Admin data">
        {tabs.map((item) => <button type="button" key={item} role="tab" aria-selected={tab === item} className={`shrink-0 border-b-2 px-4 py-3 text-sm font-semibold capitalize ${tab === item ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-ink'}`} onClick={() => setTab(item)}>{item === 'products' ? 'Listings' : item === 'catalogue' ? 'Catalogue import' : item === 'images' ? 'Catalogue images' : item}</button>)}
      </div>
      {actionError && <Feedback className="mb-4">{actionError}</Feedback>}
      {tab === 'catalogue' ? <CatalogueImportPanel />
        : tab === 'images' ? <CatalogueImageSyncPanel />
        : loading ? <PageState loading title="Loading admin data" />
        : error ? <PageState title="Admin data couldn’t be loaded" message={error} action={<Button onClick={() => setRetryCount((count) => count + 1)}>Try again</Button>} />
          : rows.length ? <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-sm">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead className="bg-brand-soft text-xs uppercase tracking-wide text-muted"><tr>
                {tab === 'users' ? <><th className="p-4">Name</th><th className="p-4">Email</th><th className="p-4">Role</th><th className="p-4">Action</th></>
                  : tab === 'products' ? <><th className="p-4">Listing</th><th className="p-4">Seller</th><th className="p-4">Status</th><th className="p-4">Action</th></>
                    : <><th className="p-4">Reported target</th><th className="p-4">Reason</th><th className="p-4">Status</th><th className="p-4">Reporter</th><th className="p-4">Action</th></>}
              </tr></thead>
              <tbody className="divide-y divide-line">
                {tab === 'users' && data.users.map((user) => <tr key={user._id}><td className="p-4 font-semibold">{user.name}</td><td className="p-4">{user.email}</td><td className="p-4 capitalize">{user.role}</td><td className="p-4"><Button variant="secondary" disabled={pendingId === user._id} onClick={() => toggleUser(user)}>{user.isSuspended ? 'Unsuspend' : 'Suspend'}</Button></td></tr>)}
                {tab === 'products' && data.products.map((product) => <tr key={product._id}><td className="p-4 font-semibold">{product.title}</td><td className="p-4">{product.seller?.name || 'Unknown'}</td><td className="p-4 capitalize">{product.status}</td><td className="p-4"><Button variant="danger" disabled={pendingId === product._id || product.status === 'removed'} onClick={() => removeProduct(product)}>Remove</Button></td></tr>)}
                {tab === 'reports' && data.reports.map((report) => <tr key={report._id}><td className="p-4 font-semibold">{report.product?.title || report.reportedUser?.name || 'Removed target'}</td><td className="p-4">{report.reason}</td><td className="p-4 capitalize">{report.status}</td><td className="p-4">{report.reporter?.name || 'Unknown'}</td><td className="p-4"><select aria-label={`Update report ${report._id}`} className="rounded-lg border border-line p-2" value={report.status} disabled={pendingId === report._id} onChange={(event) => updateReportStatus(report, event.target.value)}><option value="open">Open</option><option value="reviewed">Reviewed</option><option value="resolved">Resolved</option></select></td></tr>)}
              </tbody>
            </table>
          </div> : <PageState title={`No ${tab === 'products' ? 'listings' : tab} found`} message={`There are no ${tab} to review right now.`} />}
    </div>
  );
}
