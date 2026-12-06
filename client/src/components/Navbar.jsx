import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { displayName } from '../config/profile';
import ImageSearch from './ImageSearch';

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const { count } = useCart();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [showImageSearch, setShowImageSearch] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    navigate(`/search?q=${encodeURIComponent(q)}`);
    setQuery('');
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="navbar-top">
        <Link to="/" className="brand">JORDAN SHOES</Link>

        <div className="nav-search-wrap">
          <form className="nav-search" onSubmit={handleSearch}>
            <input
              type="search"
              placeholder="Search shoes by name, brand, or style"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search shoes"
            />
            <button type="submit" className="search-btn" aria-label="Search">Search</button>
            <button
              type="button"
              className="camera-btn"
              onClick={() => setShowImageSearch((v) => !v)}
              aria-label="Search by image"
              title="Search by image"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
            </button>
          </form>
          {showImageSearch && <ImageSearch onClose={() => setShowImageSearch(false)} />}
        </div>

        <div className="nav-actions">
          <NavLink to="/cart">Cart ({count})</NavLink>
          {user ? (
            <>
              <NavLink to={isAdmin ? '/admin' : '/account'} className="profile-link">
                {isAdmin ? `${displayName(user)} profile` : displayName(user)}
              </NavLink>
              <button className="btn-small" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <NavLink to="/login">Login</NavLink>
          )}
        </div>
      </div>

      <nav className="nav-links">
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/men">Men</NavLink>
        <NavLink to="/women">Women</NavLink>
        <NavLink to="/kids">Kids</NavLink>
        <NavLink to="/about">About</NavLink>
        <NavLink to="/contact">Contact</NavLink>
      </nav>
    </header>
  );
}