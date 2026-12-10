import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStore } from '../../context/StoreContext';
import { phonesMatch } from '../../lib/commerce-rules';
import { formatPKR } from '../../lib/currency';

export const AdminCustomersPage: React.FC = () => {
  const { db } = useStore();
  const [query, setQuery] = useState('');

  const customers = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        phone: string;
        email: string | null;
        city: string;
        ordersCount: number;
        totalSpent: number;
        lastOrderId: string | null;
      }
    >();

    for (const p of db.profiles.filter((pr) => pr.role === 'customer')) {
      const key = p.phone || p.id;
      map.set(key, {
        name: p.full_name || 'Customer',
        phone: p.phone || '—',
        email: p.email,
        city: 'Pakistan',
        ordersCount: 0,
        totalSpent: 0,
        lastOrderId: null,
      });
    }

    for (const ord of db.orders) {
      let matchedKey: string | null = null;
      for (const [key, entry] of map.entries()) {
        if (entry.phone !== '—' && phonesMatch(entry.phone, ord.customer_phone)) {
          matchedKey = key;
          break;
        }
      }
      const key = matchedKey || ord.customer_phone;
      const prev = map.get(key) || {
        name: ord.customer_name,
        phone: ord.customer_phone,
        email: ord.customer_email,
        city: ord.shipping_city,
        ordersCount: 0,
        totalSpent: 0,
        lastOrderId: ord.id,
      };
      map.set(key, {
        ...prev,
        city: ord.shipping_city || prev.city,
        ordersCount: prev.ordersCount + 1,
        totalSpent:
          prev.totalSpent +
          (ord.status !== 'cancelled' && ord.status !== 'returned' ? ord.grand_total : 0),
        lastOrderId: prev.lastOrderId || ord.id,
      });
    }

    const q = query.trim().toLowerCase();
    return Array.from(map.values()).filter((c) => {
      if (!q) return true;
      return `${c.name} ${c.phone} ${c.email ?? ''} ${c.city}`.toLowerCase().includes(q);
    });
  }, [db.profiles, db.orders, query]);

  return (
    <AdminShell title="Customers">
      <div className="space-y-6">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 absolute start-3 top-2.5 text-outline" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search customers by name, phone, city..."
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg ps-9 pe-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-center gap-2 text-sm text-on-surface-variant">
            <Users className="w-4 h-4 text-secondary" />
            <span>{customers.length} Customer(s)</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant text-xs uppercase text-on-surface-variant">
                  <th className="py-3 px-4 text-start">Customer</th>
                  <th className="py-3 px-4 text-start">Phone</th>
                  <th className="py-3 px-4 text-start">City</th>
                  <th className="py-3 px-4 text-start">Orders</th>
                  <th className="py-3 px-4 text-start">Total Spend</th>
                  <th className="py-3 px-4 text-end">Latest Order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant text-sm">
                {customers.map((c, idx) => (
                  <tr key={`${c.phone}-${idx}`} className="hover:bg-surface-container/40">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-primary">{c.name}</p>
                      <p className="text-xs text-on-surface-variant">{c.email || 'Guest Checkout'}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs">{c.phone}</td>
                    <td className="py-3.5 px-4">{c.city}</td>
                    <td className="py-3.5 px-4 font-semibold">{c.ordersCount}</td>
                    <td className="py-3.5 px-4 font-bold text-primary">
                      {formatPKR(c.totalSpent)}
                    </td>
                    <td className="py-3.5 px-4 text-end">
                      {c.lastOrderId ? (
                        <Link
                          to={`/admin/orders/${c.lastOrderId}`}
                          className="text-xs text-secondary font-semibold hover:underline"
                        >
                          View Order
                        </Link>
                      ) : (
                        <span className="text-xs text-outline">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
};
