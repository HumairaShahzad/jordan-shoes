import { useEffect, useState } from 'react';
import api from '../../services/api';
import ProductForm from './ProductForm';

export default function ProductsTab() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // null, 'new', or a product object
  const [error, setError] = useState('');

  const loadProducts = () => {
    setLoading(true);
    api.get('/admin/products')
      .then(({ data }) => setProducts(data))
      .catch(() => setError('Could not load products.'))
      .finally(() => setLoading(false));
  };

  useEffect(loadProducts, []);

  const startEdit = async (id) => {
    setError('');
    try {
      const { data } = await api.get(`/products/${id}`);
      setEditing(data);
    } catch {
      setError('Could not load this product.');
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    setError('');
    try {
      await api.delete(`/admin/products/${product.id}`);
      loadProducts();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not delete this product.');
    }
  };

  if (editing) {
    return (
      <ProductForm
        product={editing === 'new' ? null : editing}
        onCancel={() => setEditing(null)}
        onSaved={() => {
          setEditing(null);
          loadProducts();
        }}
      />
    );
  }

  return (
    <div>
      <div className="section-header">
        <p className="hint">{products.length} products</p>
        <button className="btn-primary" onClick={() => setEditing('new')}>+ New product</button>
      </div>

      {error && <p className="error">{error}</p>}
      {loading ? (
        <p>Loading products...</p>
      ) : (
        <table className="orders-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Brand</th>
              <th>Category</th>
              <th>Price</th>
              <th>Stock</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td>{p.brand}</td>
                <td>{p.category}</td>
                <td>${p.price.toFixed(2)}</td>
                <td>{p.totalStock}</td>
                <td className="row-actions">
                  <button className="link-btn" onClick={() => startEdit(p.id)}>Edit</button>
                  <button className="link-btn danger" onClick={() => handleDelete(p)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}