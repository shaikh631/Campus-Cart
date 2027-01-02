import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, Heart, Package, Plus, ShoppingBag } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/useAuth';
import { Button, Card, Feedback, PageState } from '../components/ui';
import MarketplaceProductImage from '../components/MarketplaceProductImage';

const emptyData = { mine: [], wishlist: [], transactions: [] };

export default function Dashboard() {
  const { user } = useAuth();
  const userId = user?.id ?? user?._id;
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState({ key: null, data: emptyData, error: '' });
  const [transactionError, setTransactionError] = useState('');
  const [pendingTransactionId, setPendingTransactionId] = useState('');
  const loading = result.key !== retryCount;
  const data = loading ? emptyData : result.data;
  const error = loading ? '' : result.error;

  useEffect(() => {
    let current = true;
    Promise.all([api.get('/products/mine'), api.get('/wishlist'), api.get('/transactions')])
      .then(([mineResponse, wishlistResponse, transactionResponse]) => {
        if (current) setResult({
          key: retryCount,
          data: {
            mine: mineResponse.data.data.products,
            wishlist: wishlistResponse.data.data.products,
            transactions: transactionResponse.data.data.transactions
          },
          error: ''
        });
      })
      .catch((requestError) => {
        if (current) setResult({ key: retryCount, data: emptyData, error: requestError.message || 'Unable to load your dashboard.' });
      });
    return () => { current = false; };
  }, [retryCount]);

  if (loading) return <div className="mx-auto max-w-7xl px-4 py-10"><PageState loading title="Loading your dashboard" /></div>;
  if (error) return <div className="mx-auto max-w-7xl px-4 py-10"><PageState title="Dashboard couldn’t be loaded" message={error} action={<Button onClick={() => setRetryCount((count) => count + 1)}>Try again</Button>} /></div>;

  const active = data.mine.filter((product) => product.status === 'active').length;
  const sold = data.mine.filter((product) => product.status === 'sold').length;
  const updateTransaction = async (transactionId, status) => {
    setPendingTransactionId(transactionId);
    setTransactionError('');
    try {
      const { data: response } = await api.patch(`/transactions/${transactionId}/status`, { status });
      setResult((state) => ({
        ...state,
        data: {
          ...state.data,
          transactions: state.data.transactions.map((transaction) => transaction._id === transactionId
            ? { ...transaction, status: response.data.transaction.status, updatedAt: response.data.transaction.updatedAt }
            : transaction)
        }
      }));
    } catch (requestError) {
      setTransactionError(requestError.message || 'Unable to update this transaction.');
    } finally {
      setPendingTransactionId('');
    }
  };
  const stats = [
    { icon: Package, label: 'Total listings', value: data.mine.length },
    { icon: ShoppingBag, label: 'Active listings', value: active },
    { icon: CheckCircle, label: 'Sold products', value: sold },
    { icon: Heart, label: 'Wishlist', value: data.wishlist.length },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div><span className="text-xs font-bold uppercase tracking-[.16em] text-brand">Overview</span><h1 className="mt-2 text-3xl font-bold">Good to see you, {user?.name?.split(' ')[0]}</h1></div>
        <Link className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 py-2.5 font-semibold text-white hover:bg-brand-dark" to="/sell"><Plus size={18}/>New listing</Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ icon: Icon, label, value }) => <Card className="flex items-center gap-3 p-5" key={label}><span className="grid size-11 place-items-center rounded-xl bg-brand-soft text-brand"><Icon size={20}/></span><div><strong className="block text-2xl">{value}</strong><small className="text-muted">{label}</small></div></Card>)}
      </div>
      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">My listings</h2><Link className="font-semibold text-brand hover:underline" to="/my-listings">View all</Link></div>
          {data.mine.length ? <div className="divide-y divide-line">
            {data.mine.slice(0, 5).map((product) => <div className="grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 py-3 sm:grid-cols-[64px_minmax(0,1fr)_auto_auto]" key={product._id}>
              <div className="size-14 overflow-hidden rounded-lg"><MarketplaceProductImage product={product}/></div>
              <div className="min-w-0"><strong className="block truncate">{product.title}</strong><small className="capitalize text-muted">{product.status}</small></div>
              <b>₹{Number(product.price).toLocaleString('en-IN')}</b><Link className="hidden text-sm font-semibold text-brand hover:underline sm:block" to={`/edit-listing/${product._id}`}>Edit</Link>
            </div>)}
          </div> : <PageState title="No listings yet" message="Create your first listing to see it here." action={<Link className="text-sm font-semibold text-brand hover:underline" to="/sell">Create a listing</Link>} />}
        </Card>
        <Card className="h-fit p-5"><h2 className="text-lg font-semibold">Account</h2><strong className="mt-4 block">{user?.name}</strong><p className="mt-1 break-all text-sm text-muted">{user?.email}</p><p className="mt-1 text-sm text-muted">{user?.college}</p><Link className="mt-4 inline-block font-semibold text-brand hover:underline" to="/profile">Manage profile</Link></Card>
      </div>
      <Card className="mt-6 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="text-lg font-semibold">Transactions</h2><p className="text-sm text-muted">Purchases and sales linked to your account.</p></div>
          <Link className="font-semibold text-brand hover:underline" to="/profile">Manage payment methods</Link>
        </div>
        {transactionError && <Feedback className="mb-4">{transactionError}</Feedback>}
        {data.transactions.length ? <div className="grid gap-3">
          {data.transactions.map((transaction) => {
            const isBuyer = Boolean(userId) && String(transaction.buyer?._id) === String(userId);
            const isSeller = Boolean(userId) && String(transaction.seller?._id) === String(userId);
            const isParticipant = isBuyer || isSeller;
            const otherParty = isBuyer ? transaction.seller : transaction.buyer;
            const canCancel = isParticipant && ['Pending', 'Approved', 'Disputed'].includes(transaction.status);
            const canDispute = isParticipant && ['Pending', 'Approved', 'Paid'].includes(transaction.status);
            const canConfirmPaid = isSeller && ['Approved', 'Disputed'].includes(transaction.status);
            const canApprove = isSeller && transaction.status === 'Pending';
            const canReject = isSeller && transaction.status === 'Pending';
            return <article className="rounded-xl border border-line p-4" key={transaction._id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <strong className="block truncate">{transaction.product?.title || 'Listing unavailable'}</strong>
                  <p className="mt-1 text-sm text-muted">{isBuyer ? 'Bought from' : 'Sold to'} {otherParty?.name || 'Campus member'} · {transaction.paymentMethod === 'upi' ? 'UPI Payment' : 'Cash on Pickup'}</p>
                  <p className="mt-1 text-xs text-muted">Ref: {transaction._id} · {new Date(transaction.createdAt).toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <strong className="block">₹{Number(transaction.amount).toLocaleString('en-IN')}</strong>
                  <span className={`text-sm font-semibold ${transaction.status === 'Paid' || transaction.status === 'Approved' ? 'text-green-700' : transaction.status === 'Disputed' ? 'text-amber-700' : transaction.status === 'Cancelled' || transaction.status === 'Rejected' ? 'text-muted' : 'text-brand'}`}>{transaction.status}</span>
                </div>
              </div>
              {transaction.paymentMethod === 'upi' && ['Pending', 'Approved'].includes(transaction.status) && <p className="mt-3 text-sm text-muted">UPI transfers are not auto-verified. The seller must confirm receipt before this transaction becomes Paid.</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                {canApprove && <Button disabled={pendingTransactionId === transaction._id} onClick={() => updateTransaction(transaction._id, 'Approved')}>{pendingTransactionId === transaction._id ? 'Updating…' : 'Approve request'}</Button>}
                {canReject && <Button variant="secondary" disabled={pendingTransactionId === transaction._id} onClick={() => updateTransaction(transaction._id, 'Rejected')}>Decline request</Button>}
                {canConfirmPaid && <Button disabled={pendingTransactionId === transaction._id} onClick={() => updateTransaction(transaction._id, 'Paid')}>{pendingTransactionId === transaction._id ? 'Updating…' : 'Confirm payment received'}</Button>}
                {canCancel && <Button variant="secondary" disabled={pendingTransactionId === transaction._id} onClick={() => updateTransaction(transaction._id, 'Cancelled')}>Cancel transaction</Button>}
                {canDispute && <Button variant="subtle" disabled={pendingTransactionId === transaction._id} onClick={() => updateTransaction(transaction._id, 'Disputed')}>Raise dispute</Button>}
              </div>
            </article>;
          })}
        </div> : <PageState title="No transactions yet" message="Transactions you start or receive will appear here." className="min-h-32"/>}
      </Card>
    </div>
  );
}
