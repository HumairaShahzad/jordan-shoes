import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import PageBanner from '../components/PageBanner';
import { IMAGES } from '../config/images';
const BANNERS = {
  men: IMAGES.bannerMen,
  women: IMAGES.bannerWomen,
  kids: IMAGES.bannerKids,
};

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'name', label: 'Name A-Z' },
];

// Used by /men, /women, /kids (category) and /search (search text)
export default function Shop({ title, category }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ brands: [], sizes: [] });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const brand = searchParams.get('brand') || '';
  const size = searchParams.get('size') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const sort = searchParams.get('sort') || 'newest';
  const search = searchParams.get('q') || '';
  const page = Number(searchParams.get('page') || 1);

  // Load brand and size options once
  useEffect(() => {
    api.get('/products/meta/filters')
      .then(({ data }) => setMeta(data))
      .catch(() => {});
  }, []);

  // Reload products whenever a filter changes
  useEffect(() => {
    setLoading(true);
    setError('');
    api.get('/products', {
      params: {
        category: category || undefined,
        search: search || undefined,
        brand: brand || undefined,
        size: size || undefined,
        minPrice: minPrice || undefined,
        maxPrice: maxPrice || undefined,
        sort,
        page,
        limit: 12,
      },
    })
      .then(({ data }) => {
        setProducts(data.data);
        setPagination({ page: data.page, totalPages: data.totalPages, total: data.total });
      })
      .catch(() => setError('Could not load products. Is the server running?'))
      .finally(() => setLoading(false));
  }, [category, search, brand, size, minPrice, maxPrice, sort, page]);

  // Update one filter in the URL and reset to page 1
  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setSearchParams(next);
  };

  const goToPage = (p) => {
    const next = new URLSearchParams(searchParams);
    next.set('page', p);
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearFilters = () => {
    const next = new URLSearchParams();
    if (search) next.set('q', search);
    setSearchParams(next);
  };
    return (
    <>
      <PageBanner
        eyebrow={search ? 'Search' : 'Collection'}
        title={search ? `Results for "${search}"` : title}
        image={BANNERS[category] || IMAGES.bannerSearch}
      />

      <div className="shop">
        <aside className="filters">
          <h3>Filters</h3>

          <label>
            Brand
            <select value={brand} onChange={(e) => updateParam('brand', e.target.value)}>
              <option value="">All brands</option>
              {meta.brands.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </label>

          <label>
            Size (in stock)
            <select value={size} onChange={(e) => updateParam('size', e.target.value)}>
              <option value="">All sizes</option>
              {meta.sizes.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>

          <label>
            Min price
            <input
              type="number" min="0" value={minPrice}
              onChange={(e) => updateParam('minPrice', e.target.value)}
            />
          </label>

          <label>
            Max price
            <input
              type="number" min="0" value={maxPrice}
              onChange={(e) => updateParam('maxPrice', e.target.value)}
            />
          </label>

          <button className="btn-secondary" onClick={clearFilters}>Clear filters</button>
        </aside>

        <section className="shop-main">
          <div className="shop-header">
            <div>
              <h2>{search ? `Results for "${search}"` : title}</h2>
              <p className="hint">{pagination.total} products</p>
            </div>
            <select value={sort} onChange={(e) => updateParam('sort', e.target.value)}>
              {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          {error && <p className="error">{error}</p>}

          {loading ? (
            <p>Loading shoes...</p>
          ) : products.length === 0 ? (
            <p>No shoes match these filters.</p>
          ) : (
            <div className="product-grid">
              {products.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}

          {pagination.totalPages > 1 && (
            <div className="pagination">
              <button
                className="btn-secondary"
                disabled={pagination.page <= 1}
                onClick={() => goToPage(pagination.page - 1)}
              >
                Previous
              </button>
              <span>Page {pagination.page} of {pagination.totalPages}</span>
              <button
                className="btn-secondary"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => goToPage(pagination.page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </section>
      </div>
    </>
  );
}