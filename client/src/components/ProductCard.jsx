import { Link } from 'react-router-dom';

export default function ProductCard({ product }) {
  return (
    <Link to={`/product/${product.id}`} className="product-card">
      <img src={product.image} alt={product.name} />
      <span className="brand-tag">{product.brand}</span>
      <h3>{product.name}</h3>
      <p className="price">${product.price.toFixed(2)}</p>
    </Link>
  );
}