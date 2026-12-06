import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import ProductCard from '../components/ProductCard';
import { IMAGES } from '../config/images';

const CATEGORIES = [
  { to: '/men', label: 'Men', image: IMAGES.men },
  { to: '/women', label: 'Women', image: IMAGES.women },
  { to: '/kids', label: 'Kids', image: IMAGES.kids },
];

const BRANDS = ['Jordan', 'Nike', 'Adidas', 'Puma', 'Converse'];

export default function Home() {
  const { isAdmin } = useAuth();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [seeding, setSeeding] = useState(false);

  const loadFeatured = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/products', { params: { sort: 'newest', limit: 8 } });
      setProducts(data.data);
    } catch {
      setMessage('Could not reach the server. Is it running on port 5000?');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeatured();
  }, []);

  const handleLoadSampleData = async () => {
    if (!window.confirm('This replaces all products, carts, wishlists and orders with sample data. Continue?')) return;
    setSeeding(true);
    setMessage('');
    try {
      const { data } = await api.post('/admin/seed');
      setMessage(`${data.message}: ${data.products} products loaded.`);
      await loadFeatured();
    } catch (err) {
      setMessage(err.response?.data?.error || 'Failed to load sample data');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="home">
      <section className="hero-photo" style={{ backgroundImage: `url(${IMAGES.hero})` }}>
        <div className="hero-content">
          <p className="eyebrow eyebrow-light">New season</p>
          <h1>Step into your next pair.</h1>
          <p className="lede-light">
            Performance, comfort, and style for men, women, and kids, with stock you can see before you buy.
          </p>
          <div className="hero-actions">
            <Link to="/men" className="btn-primary btn-light">Shop now</Link>
            <Link to="/search" className="btn-outline-light">Browse all</Link>
          </div>
        </div>
      </section>

      <section className="brand-strip">
        {BRANDS.map((b) => <span key={b}>{b}</span>)}
      </section>

      <section className="section">
        <div className="section-title">
          <p className="eyebrow">Shop by category</p>
          <h2>Find your fit</h2>
        </div>
        <div className="category-grid">
          {CATEGORIES.map((c) => (
            <Link to={c.to} key={c.to} className="category-tile">
              <img src={c.image} alt={c.label} />
              <div className="category-label">
                <span>{c.label}</span>
                <small>Shop collection →</small>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="section section-soft">
        <div className="section-header">
          <div className="section-title">
            <p className="eyebrow">Just in</p>
            <h2>Featured shoes</h2>
          </div>
          {isAdmin ? (
            <button className="btn-secondary" onClick={handleLoadSampleData} disabled={seeding}>
              {seeding ? 'Loading...' : 'Load sample data'}
            </button>
          ) : (
            <Link to="/login" className="hint">Admin: log in to load sample data</Link>
          )}
        </div>

        {message && <p className="notice">{message}</p>}

        {loading ? (
          <p className="hint">Loading shoes...</p>
        ) : products.length === 0 ? (
          <p className="hint">No products yet. An admin can click "Load sample data" to add some.</p>
        ) : (
          <div className="product-grid">
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>

      <section className="home-promise">
        <div>
          <h3>Free shipping</h3>
          <p className="hint">On every order in this demo store.</p>
        </div>
        <div>
          <h3>Live stock</h3>
          <p className="hint">Sizes show exactly what is available right now.</p>
        </div>
        <div>
          <h3>Help anytime</h3>
          <p className="hint">Our shop assistant answers questions 24/7.</p>
        </div>
      </section>
    </div>
  );
}