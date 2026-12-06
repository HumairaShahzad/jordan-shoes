import { useState } from 'react';
import DashboardTab from '../components/admin/DashboardTab';
import ProductsTab from '../components/admin/ProductsTab';
import OrdersTab from '../components/admin/OrdersTab';
import { displayName } from '../config/profile';

const TABS = [
  { id: 'dashboard', label: 'Overview', icon: '▦', Component: DashboardTab },
  { id: 'products', label: 'Products', icon: '◫', Component: ProductsTab },
  { id: 'orders', label: 'Orders', icon: '≡', Component: OrdersTab },
];

export default function Admin() {
  const [tab, setTab] = useState('dashboard');
  const active = TABS.find((t) => t.id === tab);
  const Active = active.Component;

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <p className="admin-brand">JORDAN <span>ADMIN</span></p>
        <nav className="admin-nav">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`admin-nav-item ${tab === t.id ? 'admin-nav-active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              <span className="admin-nav-icon">{t.icon}</span>
              {t.label}
            </button>
          ))}
        </nav>
      </aside>

      <section className="admin-content">
        <header className="admin-topbar">
          <div>
            <p className="eyebrow">Admin panel</p>
            <h1>{active.label}</h1>
          </div>
        </header>
        <Active />
      </section>
    </div>
  );
}