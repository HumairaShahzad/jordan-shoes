import { useEffect, useState } from 'react';
import api from '../../services/api';

const STATUS_COLORS = {
  placed: '#1d4ed8',
  shipped: '#f59e0b',
  delivered: '#15803d',
  cancelled: '#e4002b',
};

export default function DashboardTab() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/stats')
      .then(({ data }) => setStats(data))
      .catch(() => setError('Could not load stats.'));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!stats) return <p className="hint">Loading dashboard...</p>;

  const totalOrders = stats.byStatus.reduce((sum, s) => sum + s.count, 0) || 1;

  const cards = [
    { label: 'Revenue', value: `$${stats.revenue.toFixed(2)}`, note: 'Excludes cancelled orders' },
    { label: 'Orders', value: stats.orders, note: 'Active orders' },
    { label: 'Products', value: stats.products, note: 'In the catalog' },
    { label: 'Customers', value: stats.customers, note: 'Registered accounts' },
  ];

  return (
    <div className="dash">
      <div className="kpi-grid">
        {cards.map((c) => (
          <div key={c.label} className="kpi-card">
            <p className="eyebrow">{c.label}</p>
            <p className="kpi-value">{c.value}</p>
            <p className="hint">{c.note}</p>
          </div>
        ))}
      </div>

      <div className="dash-row">
        <div className="panel">
          <h3 className="panel-title">Orders by status</h3>
          {stats.byStatus.length === 0 ? (
            <p className="hint">No orders yet.</p>
          ) : (
            <div className="bar-chart">
              {stats.byStatus.map((s) => (
                <div key={s.status} className="bar-row">
                  <span className="bar-label">{s.status}</span>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${(s.count / totalOrders) * 100}%`,
                        background: STATUS_COLORS[s.status] || '#111',
                      }}
                    />
                  </div>
                  <span className="bar-count">{s.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="panel">
          <h3 className="panel-title">Low stock</h3>
          <p className="hint panel-sub">Sizes with 2 or fewer left</p>
          {stats.lowStock.length === 0 ? (
            <p className="hint">All sizes are well stocked.</p>
          ) : (
            <ul className="low-stock-list">
              {stats.lowStock.map((s, i) => (
                <li key={`${s.id}-${s.size}-${i}`}>
                  <span>{s.name}</span>
                  <span className={`stock-pill ${s.stock === 0 ? 'stock-out' : 'stock-low'}`}>
                    Size {s.size} · {s.stock} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}