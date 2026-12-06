import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';

const styles = `
  .ca-wrap { max-width: 1100px; margin: 0 auto; padding: 0 32px 110px; font-family: Inter, system-ui, sans-serif; color: #0b0b0b; }
  .ca-hero { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 32px; padding: 64px 0 40px; }
  .ca-identity { display: flex; align-items: center; gap: 24px; }
  .ca-avatar { width: 88px; height: 88px; border-radius: 50%; background: #0b0b0b; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 2.2rem; font-weight: 900; flex-shrink: 0; }
  .ca-eyebrow { font-size: 0.72rem; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; color: #e4002b; margin-bottom: 8px; }
  .ca-name { font-size: clamp(2rem, 4vw, 2.8rem); font-weight: 900; text-transform: uppercase; letter-spacing: -0.02em; line-height: 1.1; }
  .ca-email { color: #6b6b6b; font-size: 0.95rem; margin-top: 4px; }
  .ca-stats { display: flex; gap: 14px; }
  .ca-stat { display: flex; flex-direction: column; align-items: center; justify-content: center; min-width: 120px; padding: 18px; background: #f5f5f5; border-radius: 16px; }
  .ca-stat-num { font-size: 1.9rem; font-weight: 900; line-height: 1; }
  .ca-stat-label { font-size: 0.78rem; color: #6b6b6b; text-transform: uppercase; letter-spacing: 0.08em; margin-top: 6px; font-weight: 600; }
  .ca-tabs { display: flex; gap: 6px; border-bottom: 1px solid #e8e8e8; margin-bottom: 32px; }
  .ca-tab { background: none; border: none; padding: 14px 20px; cursor: pointer; font-family: inherit; font-weight: 700; color: #6b6b6b; border-bottom: 2px solid transparent; margin-bottom: -1px; font-size: 0.95rem; }
  .ca-tab:hover { color: #0b0b0b; }
  .ca-tab-active { color: #0b0b0b; border-bottom-color: #0b0b0b; }
  .ca-empty { text-align: center; padding: 64px 24px; background: #f5f5f5; border-radius: 20px; display: flex; flex-direction: column; align-items: center; gap: 10px; }
  .ca-empty h3 { font-size: 1.3rem; text-transform: uppercase; font-weight: 900; }
  .ca-empty p { color: #6b6b6b; font-size: 0.95rem; }
  .ca-btn { display: inline-flex; align-items: center; justify-content: center; margin-top: 12px; padding: 13px 26px; border-radius: 999px; background: #0b0b0b; color: #fff; font-weight: 700; font-size: 0.9rem; }
  .ca-btn:hover { background: #e4002b; }
  .ca-order-list { display: flex; flex-direction: column; gap: 14px; }
  .ca-order { display: grid; grid-template-columns: 1fr auto auto; gap: 24px; align-items: center; padding: 22px 26px; border: 1px solid #e8e8e8; border-radius: 14px; }
  .ca-order-total { font-size: 1.2rem; font-weight: 900; min-width: 90px; text-align: right; }
  .ca-status { display: inline-block; padding: 5px 12px; border-radius: 999px; font-size: 0.78rem; font-weight: 700; text-transform: capitalize; background: #f5f5f5; }
  .ca-status-placed { background: #e8f0ff; color: #1d4ed8; }
  .ca-status-shipped { background: #fff4e0; color: #b45309; }
  .ca-status-delivered { background: #e7f7ec; color: #15803d; }
  .ca-status-cancelled { background: #fde8e8; color: #b91c1c; }
  .ca-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 28px; }
  .ca-error { color: #e4002b; font-weight: 500; margin-bottom: 16px; }
  @media (max-width: 768px) {
    .ca-wrap { padding: 0 18px 80px; }
    .ca-order { grid-template-columns: 1fr auto; }
    .ca-order-total { grid-column: 1 / -1; text-align: left; }
  }
`;

export default function CustomerAccount() {
  const { user } = useAuth();
  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    Promise.all([api.get('/orders'), api.get('/wishlist')])
      .then(([ordersRes, wishlistRes]) => {
        setOrders(ordersRes.data);
        setWishlist(wishlistRes.data);
      })
      .catch(() => setError('Could not load your account. Is the server running?'))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;

  const initial = (user.name || user.email).charAt(0).toUpperCase();

  return (
    <div className="ca-wrap">
      <style>{styles}</style>

      <section className="ca-hero">
        <div className="ca-identity">
          <div className="ca-avatar">{initial}</div>
          <div>
            <p className="ca-eyebrow">My account</p>
            <h1 className="ca-name">{user.name}</h1>
            <p className="ca-email">{user.email}</p>
          </div>
        </div>

        <div className="ca-stats">
          <div className="ca-stat">
            <span className="ca-stat-num">{orders.length}</span>
            <span className="ca-stat-label">Orders</span>
          </div>
          <div className="ca-stat">
            <span className="ca-stat-num">{wishlist.length}</span>
            <span className="ca-stat-label">Saved</span>
          </div>
        </div>
      </section>

      <div className="ca-tabs">
        <button
          className={`ca-tab ${tab === 'orders' ? 'ca-tab-active' : ''}`}
          onClick={() => setTab('orders')}
        >
          Order history
        </button>
        <button
          className={`ca-tab ${tab === 'wishlist' ? 'ca-tab-active' : ''}`}
          onClick={() => setTab('wishlist')}
        >
          Wishlist
        </button>
      </div>

      {error && <p className="ca-error">{error}</p>}
      {loading && <p className="ca-email">Loading...</p>}

      {!loading && tab === 'orders' && (
        orders.length === 0 ? (
          <div className="ca-empty">
            <h3>No orders yet</h3>
            <p>When you buy something, it will show up here.</p>
            <Link to="/men" className="ca-btn">Start shopping</Link>
          </div>
        ) : (
          <div className="ca-order-list">
            {orders.map((o) => (
              <div key={o.id} className="ca-order">
                <div>
                  <p className="ca-eyebrow">Order #{o.id}</p>
                  <p className="ca-email">{o.created_at}</p>
                </div>
                <span className={`ca-status ca-status-${o.status}`}>{o.status}</span>
                <p className="ca-order-total">${o.total.toFixed(2)}</p>
              </div>
            ))}
          </div>
        )
      )}

      {!loading && tab === 'wishlist' && (
        wishlist.length === 0 ? (
          <div className="ca-empty">
            <h3>Your wishlist is empty</h3>
            <p>Tap ♡ on any product to save it here.</p>
            <Link to="/men" className="ca-btn">Browse shoes</Link>
          </div>
        ) : (
          <div className="ca-grid">
            {wishlist.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )
      )}
    </div>
  );
}