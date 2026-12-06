import { useEffect, useState } from 'react';
import api from '../../services/api';

const STATUSES = ['placed', 'shipped', 'delivered', 'cancelled'];

export default function OrdersTab() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOrders = () => {
    setLoading(true);
    api.get('/orders/admin/all')
      .then(({ data }) => setOrders(data))
      .catch(() => setError('Could not load orders.'))
      .finally(() => setLoading(false));
  };

  useEffect(loadOrders, []);

  const changeStatus = async (orderId, status) => {
    setError('');
    try {
      await api.patch(`/orders/${orderId}/status`, { status });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    } catch {
      setError(`Could not update order #${orderId}.`);
    }
  };

  if (loading) return <p>Loading orders...</p>;
  if (orders.length === 0) return <p className="hint">No orders yet.</p>;

  return (
    <div>
      {error && <p className="error">{error}</p>}
      <table className="orders-table">
        <thead>
          <tr>
            <th>Order</th>
            <th>Customer</th>
            <th>Date</th>
            <th>Total</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td>#{o.id}</td>
              <td>{o.full_name}<br /><span className="hint">{o.email}</span></td>
              <td>{o.created_at}</td>
              <td>${o.total.toFixed(2)}</td>
              <td>
                <select value={o.status} onChange={(e) => changeStatus(o.id, e.target.value)}>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}