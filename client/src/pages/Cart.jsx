import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Cart() {
  const { user } = useAuth();
  const { cart, updateQuantity, removeFromCart } = useCart();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  if (!user) {
    return (
      <section className="auth-card">
        <h2>Your cart</h2>
        <p>Please <Link to="/login">log in</Link> to see your cart.</p>
      </section>
    );
  }

  const handleQuantity = async (itemId, quantity) => {
    setError('');
    try {
      await updateQuantity(itemId, quantity);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not update quantity.');
    }
  };

  const handleRemove = async (itemId) => {
    setError('');
    try {
      await removeFromCart(itemId);
    } catch {
      setError('Could not remove this item.');
    }
  };

  if (cart.items.length === 0) {
    return (
      <section className="auth-card">
        <h2>Your cart is empty</h2>
        <p className="hint">Find something you like and add it here.</p>
        <Link to="/men" className="btn-primary">Shop men's shoes</Link>
      </section>
    );
  }

  return (
    <section className="cart-page">
      <h1>Your Cart</h1>
      {error && <p className="error">{error}</p>}

      <div className="cart-layout">
        <ul className="cart-list">
          {cart.items.map((item) => (
            <li key={item.id} className="cart-item">
              <img src={item.image} alt={item.name} />

              <div className="cart-item-info">
                <span className="brand-tag">{item.brand}</span>
                <h3>{item.name}</h3>
                <p className="hint">Size {item.size} · ${item.price.toFixed(2)} each</p>
                <button className="link-btn" onClick={() => handleRemove(item.id)}>
                  Remove
                </button>
              </div>

              <div className="cart-item-side">
                <select
                  value={item.quantity}
                  onChange={(e) => handleQuantity(item.id, Number(e.target.value))}
                >
                  {Array.from({ length: Math.max(1, Math.min(item.stock, 10)) }, (_, i) => i + 1)
                    .map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
                <p className="price">${(item.price * item.quantity).toFixed(2)}</p>
              </div>
            </li>
          ))}
        </ul>

        <aside className="order-summary">
          <h3>Order summary</h3>
          <div className="summary-row">
            <span>Subtotal</span>
            <span>${cart.total.toFixed(2)}</span>
          </div>
          <div className="summary-row">
            <span>Shipping</span>
            <span>Free</span>
          </div>
          <div className="summary-row summary-total">
            <span>Total</span>
            <span>${cart.total.toFixed(2)}</span>
          </div>
          <button className="btn-primary full-width" onClick={() => navigate('/checkout')}>
            Proceed to Checkout
          </button>
        </aside>
      </div>
    </section>
  );
}