import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="not-found">
      <p className="not-found-code">404</p>
      <h1>Page not found</h1>
      <p className="hint">The page you are looking for does not exist or has moved.</p>
      <div className="success-actions">
        <Link to="/" className="btn-primary">Go home</Link>
        <Link to="/men" className="btn-secondary">Shop men's shoes</Link>
      </div>
    </section>
  );
}