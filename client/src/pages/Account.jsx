import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';

export default function Account() {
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

   if (user.role === 'admin') return <Navigate to="/admin" replace />;

  return (
    <section className="account-page">
      <h1>My Account</h1>

      <div className="account-profile">
        <div>
          <p className="hint">Name</p>
          <p>{user.name}</p>
        </div>
        <div>
          <p className="hint">Email</p>
          <p>{user.email}</p>
        </div>
        <div>
          <p className="hint">Role</p>
          <p>{user.role === 'admin' ? 'Administrator' : 'Customer'}</p>
        </div>
      </div>

      <div className="tabs">
        <button
          className={`tab ${tab === 'orders' ? 'tab-active' : ''}`}
          onClick={() => setTab('orders')}
        >
          Order History ({orders.length})
        </button>
        <button
          className={`tab ${tab === 'wishlist' ? 'tab-active' : ''}`}
          onClick={() => setTab('wishlist')}
        >
          Wishlist ({wishlist.length})
        </button>
      </div>

      {error && <p className="error">{error}</p>}
      {loading && <p>Loading...</p>}

      {!loading && tab === 'orders' && (
        orders.length === 0 ? (
          <p className="hint">No orders yet. <Link to="/men">Start shopping</Link></p>
        ) : (
          <table className="orders-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Date</th>
                <th>Status</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>#{o.id}</td>
                  <td>{o.created_at}</td>
                  <td><span className={`status status-${o.status}`}>{o.status}</span></td>
                  <td>${o.total.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      )}

      {!loading && tab === 'wishlist' && (
        wishlist.length === 0 ? (
          <p className="hint">Your wishlist is empty. Tap ♡ on any product to save it.</p>
        ) : (
          <div className="product-grid">
            {wishlist.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )
      )}
    </section>
  );
}