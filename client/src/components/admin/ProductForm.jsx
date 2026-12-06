import { useState } from 'react';
import api from '../../services/api';

const CATEGORIES = [
  { value: 'men', label: 'Men' },
  { value: 'women', label: 'Women' },
  { value: 'kids', label: 'Kids' },
];

function parseSizes(text) {
  return text
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const [size, stock] = part.split(':').map((x) => x.trim());
      return { size, stock: Number(stock) || 0 };
    });
}

export default function ProductForm({ product, onSaved, onCancel }) {
  const [form, setForm] = useState({
    name: product?.name || '',
    brand: product?.brand || '',
    description: product?.description || '',
    price: product?.price ?? '',
    category: product?.category || 'men',
    sizes: product?.sizes?.map((s) => `${s.size}:${s.stock}`).join(', ') || '',
    images: product?.images?.join('\n') || '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const payload = {
      name: form.name,
      brand: form.brand,
      description: form.description,
      price: Number(form.price),
      category: form.category,
      sizes: parseSizes(form.sizes),
      images: form.images.split('\n').map((u) => u.trim()).filter(Boolean),
    };

    if (payload.sizes.length === 0) {
      return setError('Add at least one size, for example 8:5, 9:3');
    }

    setSaving(true);
    try {
      if (product) {
        await api.put(`/admin/products/${product.id}`, payload);
      } else {
        await api.post('/admin/products', payload);
      }
      onSaved();
    } catch (err) {
      setError(err.response?.data?.error || 'Could not save product.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="product-form" onSubmit={handleSubmit}>
      <h3>{product ? `Edit: ${product.name}` : 'New product'}</h3>

      <div className="form-row">
        <label>Name<input value={form.name} onChange={update('name')} required /></label>
        <label>Brand<input value={form.brand} onChange={update('brand')} required /></label>
      </div>

      <div className="form-row">
        <label>
          Price (USD)
          <input type="number" min="0" step="0.01" value={form.price} onChange={update('price')} required />
        </label>
        <label>
          Category
          <select value={form.category} onChange={update('category')}>
            {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </label>
      </div>

      <label>
        Description
        <textarea rows={3} value={form.description} onChange={update('description')} />
      </label>

      <label>
        Sizes and stock (size:stock, separated by commas)
        <input value={form.sizes} onChange={update('sizes')} placeholder="7:5, 8:8, 9:10" />
      </label>

      <label>
        Image URLs (one per line)
        <textarea rows={3} value={form.images} onChange={update('images')} placeholder="https://..." />
      </label>

      {error && <p className="error">{error}</p>}

      <div className="form-actions">
        <button className="btn-primary" type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save product'}
        </button>
        <button className="btn-secondary" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}