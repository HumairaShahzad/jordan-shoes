import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [inWishlist, setInWishlist] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // Load the product whenever the id in the URL changes
  useEffect(() => {
    setLoading(true);
    setNotFound(false);
    setMessage('');
    setSelectedSize('');
    setQuantity(1);
    setActiveImage(0);

    api.get(`/products/${id}`)
      .then(({ data }) => setProduct(data))
      .catch((err) => {
        if (err.response?.status === 404) setNotFound(true);
        else setMessage('Could not load this product. Is the server running?');
      })
      .finally(() => setLoading(false));
  }, [id]);

  // Check whether this product is already in the wishlist
  useEffect(() => {
    if (!user) {
      setInWishlist(false);
      return;
    }
    api.get('/wishlist')
      .then(({ data }) => setInWishlist(data.some((p) => String(p.id) === String(id))))
      .catch(() => {});
  }, [id, user]);

  if (loading) return <p className="section">Loading product...</p>;

  if (notFound) {
    return (
      <section className="auth-card">
        <h2>Product not found</h2>
        <Link to="/men">Back to shop</Link>
      </section>
    );
  }

  if (!product) return <p className="section">{message}</p>;

  const selectedStock = product.sizes.find((s) => s.size === selectedSize)?.stock || 0;
  const maxQuantity = Math.max(1, Math.min(selectedStock, 5));

 const handleAddToCart = async () => {
  if (!user) {
    setMessage('Please log in to add items to your cart.');
    return;
  }
  if (!selectedSize) {
    setMessage('Please choose a size first.');
    return;
  }

  setBusy(true);
  setMessage('');
  try {
    await addToCart(product.id, selectedSize, quantity);
    setMessage(`Added size ${selectedSize} to your cart.`);
  } catch (err) {
    console.error('Add to cart failed:', err);
    setMessage(err.response?.data?.error || 'Could not add to cart. Check that the server is running.');
  } finally {
    setBusy(false);
  }
};

  const handleWishlist = async () => {
    if (!user) return setMessage('Please log in to use your wishlist.');

    setBusy(true);
    try {
      if (inWishlist) {
        await api.delete(`/wishlist/${product.id}`);
        setInWishlist(false);
        setMessage('Removed from wishlist.');
      } else {
        await api.post('/wishlist', { productId: product.id });
        setInWishlist(true);
        setMessage('Saved to wishlist.');
      }
    } catch {
      setMessage('Could not update your wishlist.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="product-detail">
      <p className="hint">
        <Link to="/">Home</Link> / <Link to={`/${product.category}`}>{product.category}</Link> / {product.name}
      </p>

      <div className="detail-layout">
        <div className="gallery">
          <img
            className="gallery-main"
            src={product.images[activeImage]}
            alt={product.name}
          />
          <div className="gallery-thumbs">
            {product.images.map((url, i) => (
              <button
                key={url}
                className={`thumb ${i === activeImage ? 'thumb-active' : ''}`}
                onClick={() => setActiveImage(i)}
                aria-label={`View image ${i + 1}`}
              >
                <img src={url} alt="" />
              </button>
            ))}
          </div>
        </div>

        <div className="detail-info">
          <span className="brand-tag">{product.brand}</span>
          <h1>{product.name}</h1>
          <p className="detail-price">${product.price.toFixed(2)}</p>
          <p className="detail-desc">{product.description}</p>

          <h4>Select size</h4>
          <div className="size-grid">
            {product.sizes.map((s) => (
              <button
                key={s.size}
                className={`size-btn ${selectedSize === s.size ? 'size-active' : ''}`}
                disabled={s.stock === 0}
                onClick={() => {
                  setSelectedSize(s.size);
                  setQuantity(1);
                }}
              >
                {s.size}
              </button>
            ))}
          </div>
          {selectedSize && (
            <p className="hint">
              {selectedStock} left in stock for size {selectedSize}
            </p>
          )}

          <div className="detail-actions">
            <label>
              Quantity
              <select
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                disabled={!selectedSize}
              >
                {Array.from({ length: maxQuantity }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </label>

            <button
  className="btn-primary"
  onClick={handleAddToCart}
  disabled={busy}
>
  Add to Cart
</button>

            <button className="btn-secondary" onClick={handleWishlist} disabled={busy}>
              {inWishlist ? '♥ Saved' : '♡ Wishlist'}
            </button>
          </div>

          {!user && <p className="hint"><Link to="/login">Log in</Link> to shop and save favorites.</p>}
          {message && <p className="notice">{message}</p>}
        </div>
      </div>
    </section>
  );
}