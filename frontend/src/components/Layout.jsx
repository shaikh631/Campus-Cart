import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Bell, Heart, House, MessageCircle, Plus, Search, UserRound } from 'lucide-react';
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
  const navClass = ({ isActive }) => `rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${isActive ? 'bg-brand-soft text-brand' : 'text-muted hover:bg-white hover:text-ink'}`;

  return (
    <div className="flex min-h-screen flex-col">
      <header
        className="sticky top-0 z-30 border-b border-line text-ink shadow-[0_4px_0_#d6a85f,0_12px_28px_-20px_rgba(17,24,39,.55)]"
        style={{ background: 'linear-gradient(110deg, #fbf8f2, #f5f0e8 55%, #f8f2e7)' }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex min-h-16 items-center gap-3 sm:min-h-[72px] sm:gap-5">
            <Link to="/" aria-label="Campus Cart home" className="group flex shrink-0 items-center gap-2.5 font-extrabold text-ink">
              <span className="grid size-10 place-items-center rounded-[14px] bg-[linear-gradient(145deg,#f3d49b,#d6a85f)] text-xl text-midnight shadow-[0_4px_0_#b38743] transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105 sm:size-11">C</span>
              <span className="text-base sm:text-xl">Campus<span className="text-brand">Cart</span></span>
            </Link>
            <nav className="ml-4 hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
              <NavLink className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-white text-brand shadow-sm' : 'text-muted hover:bg-white hover:text-ink'}`} to="/marketplace">Marketplace</NavLink>
              <NavLink className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-white text-brand shadow-sm' : 'text-muted hover:bg-white hover:text-ink'}`} to="/catalogue">Catalogue</NavLink>
              <NavLink className={({ isActive }) => `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-white text-brand shadow-sm' : 'text-muted hover:bg-white hover:text-ink'}`} to="/about">About</NavLink>
            </nav>
            <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
              <Link className="grid size-10 place-items-center rounded-[14px] text-ink transition hover:-translate-y-0.5 hover:bg-white hover:text-brand md:hidden" to={user ? '/profile' : '/login'} aria-label="Profile"><UserRound size={19}/></Link>
              <Link className="hidden size-10 place-items-center rounded-[14px] text-ink transition hover:-translate-y-0.5 hover:bg-white hover:text-brand md:grid" to="/wishlist" aria-label="Wishlist"><Heart size={19}/></Link>
              <Link className="hidden size-10 place-items-center rounded-[14px] text-ink transition hover:-translate-y-0.5 hover:bg-white hover:text-brand md:grid" to="/messages" aria-label="Chat"><MessageCircle size={19}/></Link>
              {user && <Link className="relative hidden size-10 place-items-center rounded-[14px] text-ink transition hover:-translate-y-0.5 hover:bg-white hover:text-brand md:grid" to="/notifications" aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ''}`}><Bell size={19}/>{unreadNotifications > 0 && <span className="absolute -right-1 -top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-[#c4492d] px-1 text-[10px] font-bold text-white">{unreadNotifications > 99 ? '99+' : unreadNotifications}</span>}</Link>}
              <Link className="hidden min-h-11 items-center gap-2 rounded-[10px] bg-midnight px-5 text-sm font-bold text-white shadow-[0_4px_0_#d6a85f] transition hover:-translate-y-0.5 hover:bg-brand md:inline-flex" to="/sell"><Plus size={18}/>Sell</Link>
              <details className="relative hidden md:block">
                <summary className="grid size-10 cursor-pointer list-none place-items-center rounded-[14px] border border-line bg-white/70 text-ink transition hover:-translate-y-0.5 hover:border-brand/40 hover:text-brand" aria-label="Account menu"><UserRound size={18}/></summary>
                <div className="absolute right-0 top-12 z-40 flex w-56 flex-col rounded-2xl border border-line bg-white p-2 text-ink shadow-[0_18px_45px_-12px_rgba(0,0,0,.3)]">
                  {user ? <>
                    <strong className="px-3 py-2 text-sm">{user.name}</strong>
                    <Link className="rounded-lg px-3 py-2 text-sm hover:bg-canvas" to="/dashboard">Dashboard</Link>
                    <Link className="rounded-lg px-3 py-2 text-sm hover:bg-canvas" to="/my-listings">My listings</Link>
                    <Link className="rounded-lg px-3 py-2 text-sm hover:bg-canvas" to="/profile">Profile</Link>
                    {user.role === 'admin' && <Link className="rounded-lg px-3 py-2 text-sm hover:bg-canvas" to="/admin">Admin</Link>}
                    <Button variant="subtle" className="justify-start text-ink hover:bg-canvas" onClick={handleLogout}>Log out</Button>
                  </> : <>
                    <Link className="rounded-lg px-3 py-2 text-sm hover:bg-canvas" to="/login">Log in</Link>
                    <Link className="rounded-lg px-3 py-2 text-sm hover:bg-canvas" to="/register">Create account</Link>
                  </>}
                </div>
              </details>
              <Button className="px-2.5 text-ink hover:bg-white md:hidden" variant="subtle" aria-expanded={menuOpen} aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? 'Close' : 'Menu'}</Button>
            </div>
          </div>
          <div className="pb-4">
            <MarketplaceSearch/>
          </div>
        </div>
        {menuOpen && <nav className="grid gap-1 border-t border-line bg-[#fbf8f2] px-4 py-3 md:hidden" aria-label="Mobile navigation">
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
