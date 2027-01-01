import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { ArrowRight, Bell, Heart, House, MessageCircle, Plus, Search, UserRound } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { Button, Feedback } from './ui';
import api from '../services/api';
import MarketplaceAssistant from './MarketplaceAssistant';
import MarketplaceSearch from './MarketplaceSearch';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [unreadState, setUnreadState] = useState({ userId: null, count: 0 });
  const userId = user?.id;
  const unreadNotifications = userId && unreadState.userId === userId ? unreadState.count : 0;
  useEffect(() => {
    if (!userId) return undefined;
    let current = true;
    api.get('/notifications')
      .then(({ data }) => { if (current) setUnreadState({ userId, count: data.data.unreadCount }); })
      .catch((error) => { if (current) console.error('[notifications] Could not load unread count', error.message); });
    const refresh = () => {
      api.get('/notifications')
        .then(({ data }) => { if (current) setUnreadState({ userId, count: data.data.unreadCount }); })
        .catch((error) => { if (current) console.error('[notifications] Could not refresh unread count', error.message); });
    };
    window.addEventListener('campus-cart:notification', refresh);
    return () => {
      current = false;
      window.removeEventListener('campus-cart:notification', refresh);
    };
  }, [userId, location.pathname]);
  const handleLogout = async () => {
    setLogoutError('');
    try {
      await logout();
      navigate('/');
    } catch (error) {
      setLogoutError(error.message || 'Unable to log out. Please try again.');
    }
  };
  const navClass = ({ isActive }) => `rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${isActive ? 'bg-white/10 text-champagne' : 'text-white/75 hover:bg-white/10 hover:text-white'}`;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-midnight text-white shadow-sm">
        <div className="border-b border-white/10">
          <div className="mx-auto flex min-h-8 max-w-7xl items-center justify-center gap-3 px-4 text-[11px] sm:px-6 sm:text-xs">
            <p className="truncate text-center font-medium text-white/75">A better way to buy, sell and pass things along on campus.</p>
            <Link className="inline-flex shrink-0 items-center gap-1 font-semibold text-champagne hover:text-white" to="/marketplace">Explore listings<ArrowRight size={13}/></Link>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex h-16 items-center gap-3 sm:gap-5">
            <Link to="/" aria-label="Campus Cart home" className="flex shrink-0 items-center gap-2 font-extrabold text-white">
              <span className="grid size-9 place-items-center rounded-xl bg-champagne text-lg text-midnight">C</span>
              <span>Campus<span className="text-champagne">Cart</span></span>
            </Link>
            <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
              <Link className="grid size-9 place-items-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-champagne sm:size-10 md:hidden" to={user ? '/profile' : '/login'} aria-label="Profile"><UserRound size={19}/></Link>
              <Link className="hidden size-10 place-items-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-champagne md:grid" to="/wishlist" aria-label="Wishlist"><Heart size={19}/></Link>
              <Link className="hidden size-10 place-items-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-champagne md:grid" to="/messages" aria-label="Chat"><MessageCircle size={19}/></Link>
              {user && <Link className="relative hidden size-10 place-items-center rounded-full text-white/80 transition hover:bg-white/10 hover:text-champagne md:grid" to="/notifications" aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ''}`}><Bell size={19}/>{unreadNotifications > 0 && <span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-champagne px-1 text-[10px] font-bold text-midnight">{unreadNotifications > 99 ? '99+' : unreadNotifications}</span>}</Link>}
              <Link className="hidden min-h-10 items-center gap-2 rounded-xl bg-champagne px-4 text-sm font-bold text-midnight transition hover:bg-white md:inline-flex" to="/sell"><Plus size={18}/>Sell</Link>
              <details className="relative hidden md:block">
                <summary className="grid size-10 cursor-pointer list-none place-items-center rounded-full border border-white/15 text-white/80 transition hover:bg-white/10 hover:text-champagne" aria-label="Account menu"><UserRound size={18}/></summary>
                <div className="absolute right-0 top-12 z-40 flex w-52 flex-col rounded-xl border border-white/10 bg-midnight p-2 text-white shadow-xl">
                  {user ? <>
                    <strong className="px-3 py-2 text-sm">{user.name}</strong>
                    <Link className="rounded-lg px-3 py-2 text-sm hover:bg-white/10" to="/dashboard">Dashboard</Link>
                    <Link className="rounded-lg px-3 py-2 text-sm hover:bg-white/10" to="/my-listings">My listings</Link>
                    <Link className="rounded-lg px-3 py-2 text-sm hover:bg-white/10" to="/profile">Profile</Link>
                    {user.role === 'admin' && <Link className="rounded-lg px-3 py-2 text-sm hover:bg-white/10" to="/admin">Admin</Link>}
                    <Button variant="subtle" className="justify-start text-white hover:bg-white/10" onClick={handleLogout}>Log out</Button>
                  </> : <>
                    <Link className="rounded-lg px-3 py-2 text-sm hover:bg-white/10" to="/login">Log in</Link>
                    <Link className="rounded-lg px-3 py-2 text-sm hover:bg-white/10" to="/register">Create account</Link>
                  </>}
                </div>
              </details>
              <Button className="px-2.5 text-white hover:bg-white/10 md:hidden" variant="subtle" aria-expanded={menuOpen} aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? 'Close' : 'Menu'}</Button>
            </div>
          </div>
          <div className="pb-3">
            <MarketplaceSearch/>
          </div>
        </div>
        {menuOpen && <nav className="grid gap-1 border-t border-white/10 bg-midnight px-4 py-3 md:hidden" aria-label="Mobile navigation">
          <NavLink className={navClass} to="/marketplace" onClick={() => setMenuOpen(false)}>Student Marketplace</NavLink>
          <NavLink className={navClass} to="/catalogue" onClick={() => setMenuOpen(false)}>Explore Catalogue</NavLink>
          <NavLink className={navClass} to="/about" onClick={() => setMenuOpen(false)}>About</NavLink>
          <NavLink className={navClass} to="/wishlist" onClick={() => setMenuOpen(false)}>Wishlist</NavLink>
          <NavLink className={navClass} to="/messages" onClick={() => setMenuOpen(false)}>Messages</NavLink>
          <Link className={navClass({ isActive: false })} to="/sell" onClick={() => setMenuOpen(false)}>Sell item</Link>
          {user ? <>
            <NavLink className={navClass} to="/dashboard" onClick={() => setMenuOpen(false)}>Dashboard</NavLink>
            <NavLink className={navClass} to="/my-listings" onClick={() => setMenuOpen(false)}>My listings</NavLink>
            <NavLink className={navClass} to="/notifications" onClick={() => setMenuOpen(false)}>Notifications{unreadNotifications > 0 ? ` (${unreadNotifications})` : ''}</NavLink>
            <NavLink className={navClass} to="/profile" onClick={() => setMenuOpen(false)}>Profile</NavLink>
            <Button variant="subtle" className="justify-start text-white hover:bg-white/10" onClick={handleLogout}>Log out</Button>
          </> : <>
            <NavLink className={navClass} to="/login" onClick={() => setMenuOpen(false)}>Log in</NavLink>
            <NavLink className={navClass} to="/register" onClick={() => setMenuOpen(false)}>Sign up</NavLink>
          </>}
        </nav>}
      </header>
      {logoutError && <div className="mx-auto w-full max-w-7xl px-4 pt-3"><Feedback>{logoutError}</Feedback></div>}
      <main className="flex-1"><Outlet /></main>
      {user && <MarketplaceAssistant />}
      <footer className="mt-auto bg-midnight text-white">
        <div className="mx-auto grid max-w-7xl gap-9 px-5 py-11 pb-28 sm:grid-cols-2 sm:px-6 md:pb-12 lg:grid-cols-4 lg:gap-8">
          <div>
            <Link to="/" className="flex items-center gap-2 font-bold"><span className="grid size-9 place-items-center rounded-xl bg-champagne text-midnight">C</span>Campus Cart</Link>
            <p className="mt-3 max-w-xs text-sm leading-6 text-white/65">Buy, sell and exchange within your campus community.</p>
          </div>
          <nav className="grid content-start gap-3 text-sm" aria-label="Marketplace links">
            <h2 className="mb-1 text-xs font-bold uppercase tracking-[.15em] text-champagne">Marketplace</h2>
            <Link className="text-white/75 transition hover:text-white" to="/marketplace">Student marketplace</Link>
            <Link className="text-white/75 transition hover:text-white" to="/catalogue">Explore catalogue</Link>
            <Link className="text-white/75 transition hover:text-white" to="/sell">Sell an item</Link>
          </nav>
          <nav className="grid content-start gap-3 text-sm" aria-label="Your account">
            <h2 className="mb-1 text-xs font-bold uppercase tracking-[.15em] text-champagne">Your account</h2>
            <Link className="text-white/75 transition hover:text-white" to={user ? '/profile' : '/login'}>Profile</Link>
            <Link className="text-white/75 transition hover:text-white" to="/wishlist">Wishlist</Link>
            <Link className="text-white/75 transition hover:text-white" to="/messages">Messages</Link>
            {user && <Link className="text-white/75 transition hover:text-white" to="/dashboard">Dashboard</Link>}
          </nav>
          <nav className="grid content-start gap-3 text-sm" aria-label="About Campus Cart">
            <h2 className="mb-1 text-xs font-bold uppercase tracking-[.15em] text-champagne">Campus Cart</h2>
            <Link className="text-white/75 transition hover:text-white" to="/about">Our story</Link>
            {user && <Link className="text-white/75 transition hover:text-white" to="/notifications">Notifications</Link>}
            {user?.role === 'admin' && <Link className="text-white/75 transition hover:text-white" to="/admin">Administration</Link>}
          </nav>
        </div>
      </footer>
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-white/10 bg-midnight pb-[env(safe-area-inset-bottom)] text-white md:hidden" aria-label="Mobile primary navigation">
        {[
          { to: '/', label: 'Home', Icon: House, end: true },
          { to: '/marketplace', label: 'Explore', Icon: Search },
          { to: '/wishlist', label: 'Saved', Icon: Heart },
          { to: '/messages', label: 'Chat', Icon: MessageCircle },
          { to: '/sell', label: 'Sell', Icon: Plus }
        ].map(({ to, label, Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `flex min-h-16 flex-col items-center justify-center gap-1 text-[10px] font-semibold transition ${isActive ? 'text-champagne' : 'text-white/65 hover:text-white'}`}
          >
            <Icon size={20} aria-hidden="true"/>
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
