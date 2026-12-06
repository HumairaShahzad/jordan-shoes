import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Checkout() {
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: user?.name || '',
    address: '',
    city: '',
    postalCode: '',
    cardNumber: '',
    expiry: '',
    cvv: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!user) {
    return (
      <section className="auth-card">
        <h2>Checkout</h2>
        <p>Please <Link to="/login">log in</Link> to check out.</p>
      </section>
    );
  }

  if (cart.items.length === 0) {
    return (
      <section className="auth-card">
        <h2>Nothing to check out</h2>
        <p className="hint">Your cart is empty.</p>
        <Link to="/men">Go shopping</Link>
      </section>
    );
  }

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  // Simulated payment check: format only, nothing is sent to a payment provider
  const validatePayment = () => {
    const digits = form.cardNumber.replace(/\s/g, '');
    if (!/^\d{16}$/.test(digits)) return 'Card number must be 16 digits.';
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(form.expiry)) return 'Expiry must be MM/YY.';
    if (!/^\d{3,4}$/.test(form.cvv)) return 'CVV must be 3 or 4 digits.';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const paymentError = validatePayment();
    if (paymentError) return setError(paymentError);

    setSubmitting(true);
    try {
      const fullAddress = [form.address, form.city, form.postalCode]
        .filter(Boolean)
        .join(', ');

      const { data } = await api.post('/orders', {
        fullName: form.fullName,
        address: fullAddress,
      });

      await refreshCart();
      navigate(`/order-success?orderId=${data.orderId}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Could not place your order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="checkout-page">
      <h1>Checkout</h1>
      <div className="cart-layout">
        <form className="checkout-form" onSubmit={handleSubmit}>
          <fieldset>
            <legend>Shipping address</legend>
            <label>
              Full name
              <input value={form.fullName} onChange={update('fullName')} required />
            </label>
            <label>
              Street address
              <input value={form.address} onChange={update('address')} required />
            </label>
            <div className="form-row">
              <label>
                City
                <input value={form.city} onChange={update('city')} required />
              </label>
              <label>
                Postal code
                <input value={form.postalCode} onChange={update('postalCode')} required />
              </label>
            </div>
          </fieldset>

          <fieldset>
            <legend>Payment (test mode)</legend>
            <p className="hint">No real payment is taken. Use any 16-digit number, for example 4242 4242 4242 4242.</p>
            <label>
              Card number
              <input
                inputMode="numeric"
                placeholder="4242 4242 4242 4242"
                value={form.cardNumber}
                onChange={update('cardNumber')}
                required
              />
            </label>
            <div className="form-row">
              <label>
                Expiry (MM/YY)
                <input placeholder="12/29" value={form.expiry} onChange={update('expiry')} required />
              </label>
              <label>
                CVV
                <input inputMode="numeric" value={form.cvv} onChange={update('cvv')} required />
              </label>
            </div>
          </fieldset>

          {error && <p className="error">{error}</p>}

          <button className="btn-primary full-width" type="submit" disabled={submitting}>
            {submitting ? 'Placing order...' : `Place Order · $${cart.total.toFixed(2)}`}
          </button>
        </form>

        <aside className="order-summary">
          <h3>Your items</h3>
          <ul className="summary-items">
            {cart.items.map((item) => (
              <li key={item.id}>
                <span>{item.name} (size {item.size}) × {item.quantity}</span>
                <span>${(item.price * item.quantity).toFixed(2)}</span>
              </li>
            ))}
          </ul>
          <div className="summary-row summary-total">
            <span>Total</span>
            <span>${cart.total.toFixed(2)}</span>
          </div>
        </aside>
      </div>
    </section>
  );
}