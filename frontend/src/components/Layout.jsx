import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Heart, MessageCircle, Plus, UserRound } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { Button, Feedback } from './ui';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const handleLogout = async () => {
    setLogoutError('');
    try {
      await logout();
      navigate('/');
    } catch (error) {
      setLogoutError(error.message || 'Unable to log out. Please try again.');
    }
  };
  const navClass = ({ isActive }) => `rounded-lg px-3 py-2 text-sm font-semibold ${isActive ? 'bg-brand-soft text-brand' : 'text-muted hover:bg-brand-soft hover:text-brand'}`;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-5 px-4 sm:px-6">
          <Link to="/" className="flex shrink-0 items-center gap-2 font-extrabold text-ink"><span className="grid size-9 place-items-center rounded-xl bg-brand text-lg text-white">C</span>Campus<span className="-ml-2 text-brand">Cart</span></Link>
          <nav className="hidden items-center gap-1 md:flex">
            <NavLink className={navClass} to="/marketplace">Marketplace</NavLink>
            <NavLink className={navClass} to="/about">About</NavLink>
          </nav>
          <div className="ml-auto hidden items-center gap-2 md:flex">
            {user ? (
              <>
                <Link className="grid size-10 place-items-center rounded-full border border-line text-muted hover:bg-brand-soft hover:text-brand" to="/wishlist" aria-label="Wishlist"><Heart size={19}/></Link>
                <Link className="grid size-10 place-items-center rounded-full border border-line text-muted hover:bg-brand-soft hover:text-brand" to="/messages" aria-label="Messages"><MessageCircle size={19}/></Link>
                <Link className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark" to="/sell"><Plus size={18}/> Sell item</Link>
                <details className="relative">
                  <summary className="grid size-10 cursor-pointer list-none place-items-center rounded-full border border-line text-muted hover:bg-brand-soft hover:text-brand" aria-label="Account menu"><UserRound size={18}/></summary>
                  <div className="absolute right-0 top-12 z-40 flex w-52 flex-col rounded-xl border border-line bg-white p-2 shadow-xl">
                    <strong className="px-3 py-2 text-sm">{user.name}</strong>
                    <Link className="rounded-lg px-3 py-2 text-sm hover:bg-brand-soft" to="/dashboard">Dashboard</Link>
                    <Link className="rounded-lg px-3 py-2 text-sm hover:bg-brand-soft" to="/my-listings">My listings</Link>
                    <Link className="rounded-lg px-3 py-2 text-sm hover:bg-brand-soft" to="/profile">Profile</Link>
                    {user.role === 'admin' && <Link className="rounded-lg px-3 py-2 text-sm hover:bg-brand-soft" to="/admin">Admin</Link>}
                    <Button variant="subtle" className="justify-start" onClick={handleLogout}>Log out</Button>
                  </div>
                </details>
              </>
            ) : (
              <><Link className="rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:text-brand" to="/login">Log in</Link><Link className="rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark" to="/register">Sign up</Link></>
            )}
          </div>
          <Button className="ml-auto px-3 md:hidden" variant="secondary" aria-expanded={menuOpen} aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? 'Close' : 'Menu'}</Button>
        </div>
        {menuOpen && <nav className="grid gap-1 border-t border-line px-4 py-3 md:hidden">
          <NavLink className={navClass} to="/marketplace" onClick={() => setMenuOpen(false)}>Marketplace</NavLink>
          <NavLink className={navClass} to="/about" onClick={() => setMenuOpen(false)}>About</NavLink>
          {user ? <>
            <NavLink className={navClass} to="/dashboard" onClick={() => setMenuOpen(false)}>Dashboard</NavLink>
            <NavLink className={navClass} to="/my-listings" onClick={() => setMenuOpen(false)}>My listings</NavLink>
            <NavLink className={navClass} to="/wishlist" onClick={() => setMenuOpen(false)}>Wishlist</NavLink>
            <NavLink className={navClass} to="/messages" onClick={() => setMenuOpen(false)}>Messages</NavLink>
            <NavLink className={navClass} to="/profile" onClick={() => setMenuOpen(false)}>Profile</NavLink>
            <Link className={navClass({ isActive: false })} to="/sell" onClick={() => setMenuOpen(false)}>Sell item</Link>
            <Button variant="subtle" className="justify-start" onClick={handleLogout}>Log out</Button>
          </> : <>
            <NavLink className={navClass} to="/login" onClick={() => setMenuOpen(false)}>Log in</NavLink>
            <NavLink className={navClass} to="/register" onClick={() => setMenuOpen(false)}>Sign up</NavLink>
          </>}
        </nav>}
      </header>
      {logoutError && <div className="mx-auto w-full max-w-7xl px-4 pt-3"><Feedback>{logoutError}</Feedback></div>}
      <main className="flex-1"><Outlet /></main>
      <footer className="mt-auto bg-brand-dark text-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-5 py-9 sm:flex-row sm:items-center">
          <div><div className="flex items-center gap-2 font-bold"><span className="grid size-9 place-items-center rounded-xl bg-white text-brand">C</span>Campus Cart</div><p className="mt-2 text-sm text-red-100">Buy, sell and exchange within your campus community.</p></div>
          <div className="flex flex-wrap gap-5 text-sm"><Link className="hover:underline" to="/marketplace">Marketplace</Link><Link className="hover:underline" to="/about">About</Link><Link className="hover:underline" to="/sell">Sell an item</Link></div>
        </div>
      </footer>
    </div>
  );
}
