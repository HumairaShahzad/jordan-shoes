import { Link, useSearchParams } from 'react-router-dom';

export default function OrderSuccess() {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId');

  return (
    <section className="auth-card success-card">
      <h2>Thank you for your order!</h2>
      {orderId && <p>Your order number is <strong>#{orderId}</strong>.</p>}
      <p className="hint">A confirmation has been recorded. You can track its status in your account (coming soon).</p>
      <div className="success-actions">
        <Link to="/men" className="btn-primary">Continue shopping</Link>
        <Link to="/" className="btn-secondary">Back to home</Link>
      </div>
    </section>
  );
}