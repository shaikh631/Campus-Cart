import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check } from 'lucide-react';
import api from '../services/api';
import { Button, PageState } from '../components/ui';

export default function Notifications() {
  const [result, setResult] = useState({ loading: true, notifications: [], error: '' });
  const [pending, setPending] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let current = true;
    api.get('/notifications')
      .then(({ data }) => {
        if (current) setResult({ loading: false, notifications: data.data.notifications, error: '' });
      })
      .catch((error) => {
        if (current) setResult({ loading: false, notifications: [], error: error.message || 'Unable to load notifications.' });
      });
    return () => { current = false; };
  }, [retry]);

  const markRead = async (id) => {
    setPending(id);
    try {
      await api.patch(`/notifications/${id}/read`);
      setResult((state) => ({
        ...state,
        notifications: state.notifications.map((item) => item._id === id ? { ...item, readAt: new Date().toISOString() } : item)
      }));
      window.dispatchEvent(new CustomEvent('campus-cart:notification'));
    } catch (error) {
      setResult((state) => ({ ...state, error: error.message || 'Unable to mark this notification as read.' }));
    } finally {
      setPending('');
    }
  };

  const markAllRead = async () => {
    setPending('all');
    try {
      await api.patch('/notifications/read-all');
      setResult((state) => ({
        ...state,
        notifications: state.notifications.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() }))
      }));
      window.dispatchEvent(new CustomEvent('campus-cart:notification'));
    } catch (error) {
      setResult((state) => ({ ...state, error: error.message || 'Unable to mark notifications as read.' }));
    } finally {
      setPending('');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div><span className="text-xs font-bold uppercase tracking-[.16em] text-brand">Updates</span><h1 className="mt-2 text-3xl font-bold">Notifications</h1></div>
        {result.notifications.some((item) => !item.readAt) && <Button variant="secondary" disabled={Boolean(pending)} onClick={markAllRead}><Check size={17}/>Mark all as read</Button>}
      </div>
      {result.loading ? <PageState loading title="Loading notifications"/>
        : result.error && !result.notifications.length ? <PageState title="Notifications couldn’t be loaded" message={result.error} action={<Button onClick={() => { setResult({ loading: true, notifications: [], error: '' }); setRetry((value) => value + 1); }}>Try again</Button>}/>
          : result.notifications.length ? <div className="grid gap-3">
            {result.notifications.map((notification) => <article key={notification._id} className={`flex items-start gap-4 rounded-2xl border p-4 ${notification.readAt ? 'border-line bg-white' : 'border-brand/30 bg-brand-soft'}`}>
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-brand"><Bell size={18}/></span>
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold">{notification.title}</h2>
                <p className="mt-1 break-words text-sm text-muted">{notification.body}</p>
                <time className="mt-2 block text-xs text-muted" dateTime={notification.createdAt}>{new Date(notification.createdAt).toLocaleString()}</time>
                <div className="mt-3 flex flex-wrap gap-3">
                  <Link className="text-sm font-semibold text-brand hover:underline" to={notification.link} onClick={() => { if (!notification.readAt) void markRead(notification._id); }}>Open</Link>
                  {!notification.readAt && <button className="text-sm font-semibold text-muted hover:text-brand" type="button" disabled={pending === notification._id} onClick={() => void markRead(notification._id)}>Mark as read</button>}
                </div>
              </div>
              {!notification.readAt && <span className="mt-2 size-2 shrink-0 rounded-full bg-brand" aria-label="Unread"/>}
            </article>)}
          </div>
            : <PageState title="You’re all caught up" message="Messages and purchase requests will appear here."/>}
      {result.error && result.notifications.length > 0 && <p className="mt-4 text-sm text-red-700" role="alert">{result.error}</p>}
    </div>
  );
}
