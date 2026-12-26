import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Heart, MessageCircle, Plus, UserRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = async () => { await logout(); navigate('/'); };
  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="nav-inner">
          <Link to="/" className="brand"><span className="brand-mark">C</span><span>Campus<span>Cart</span></span></Link>
          <nav className="desktop-nav">
            <NavLink to="/marketplace">Marketplace</NavLink>
            <NavLink to="/about">About</NavLink>
          </nav>
          <div className="nav-actions">
            {user ? (
              <>
                <Link className="icon-button" to="/wishlist" aria-label="Wishlist"><Heart size={19}/></Link>
                <Link className="icon-button" to="/messages" aria-label="Messages"><MessageCircle size={19}/></Link>
                <Link className="sell-button" to="/sell"><Plus size={18}/> Sell item</Link>
                <div className="profile-menu">
                  <button className="avatar-button" aria-label="Account menu"><UserRound size={18}/></button>
                  <div className="profile-dropdown">
                    <strong>{user.name}</strong>
                    <Link to="/dashboard">Dashboard</Link>
                    <Link to="/my-listings">My listings</Link>
                    <Link to="/profile">Profile</Link>
                    {user.role === 'admin' && <Link to="/admin">Admin</Link>}
                    <button onClick={handleLogout}>Log out</button>
                  </div>
                </div>
              </>
            ) : (
              <><Link className="text-link" to="/login">Log in</Link><Link className="primary-button small" to="/register">Sign up</Link></>
            )}
          </div>
        </div>
      </header>
      <main><Outlet /></main>
      <footer className="footer">
        <div className="footer-inner">
          <div><div className="brand footer-brand"><span className="brand-mark">C</span><span>Campus<span>Cart</span></span></div><p>Buy, sell and exchange within your campus community.</p></div>
          <div className="footer-links"><Link to="/marketplace">Marketplace</Link><Link to="/about">About</Link><Link to="/sell">Sell an item</Link></div>
        </div>
      </footer>
    </div>
  );
}
