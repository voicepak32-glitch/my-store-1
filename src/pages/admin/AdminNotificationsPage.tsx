import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, ShoppingBag, AlertTriangle, Star, Info } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStore } from '../../context/StoreContext';
import type { NotificationType } from '../../types/database';

export const AdminNotificationsPage: React.FC = () => {
  const { db, markNotificationRead, markAllNotificationsRead } = useStore();
  const [filter, setFilter] = useState<'all' | 'unread' | NotificationType>('all');

  const unreadCount = db.notifications.filter((n) => !n.is_read).length;

  const filtered = db.notifications.filter((n) => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !n.is_read;
    return n.type === filter;
  });

  const renderIcon = (type: NotificationType) => {
    switch (type) {
      case 'new_order':
      case 'order_update':
        return <ShoppingBag className="w-4 h-4 text-secondary" />;
      case 'low_stock':
        return <AlertTriangle className="w-4 h-4 text-amber-600" />;
      case 'review':
        return <Star className="w-4 h-4 text-amber-500" />;
      default:
        return <Info className="w-4 h-4 text-primary" />;
    }
  };

  return (
    <AdminShell title="Admin Notifications">
      <div className="space-y-5 max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-container-lowest border border-outline-variant rounded-xl p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `All (${db.notifications.length})` },
                { id: 'unread', label: `Unread (${unreadCount})` },
                { id: 'new_order', label: 'New Orders' },
                { id: 'low_stock', label: 'Low Stock' },
                { id: 'review', label: 'Reviews' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  filter === tab.id
                    ? 'bg-primary text-white'
                    : 'bg-surface-container-low text-on-surface-variant hover:text-primary'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={unreadCount === 0}
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold hover:bg-surface-container disabled:opacity-50"
          >
            <CheckCheck className="w-4 h-4 text-secondary" />
            <span>Mark All Read</span>
          </button>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-10 text-center text-on-surface-variant space-y-2">
            <Bell className="w-8 h-8 mx-auto opacity-40" />
            <p className="text-sm">No notifications match this filter.</p>
          </div>
        ) : (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm divide-y divide-outline-variant overflow-hidden">
            {filtered.map((n) => (
              <div
                key={n.id}
                className={`p-4 flex flex-wrap items-start justify-between gap-4 transition-colors ${
                  n.is_read ? 'bg-surface-container-lowest' : 'bg-secondary-container/20'
                }`}
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="p-2 rounded-lg bg-surface-container-low border border-outline-variant shrink-0 mt-0.5">
                    {renderIcon(n.type)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-sm text-on-surface">{n.title}</h3>
                      {!n.is_read && (
                        <span className="w-2 h-2 rounded-full bg-secondary shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-on-surface-variant mt-0.5">{n.body}</p>
                    <p className="text-[11px] text-outline mt-1">
                      {new Date(n.created_at).toLocaleString('en-PK')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {n.related_order_id && (
                    <Link
                      to={`/admin/orders/${n.related_order_id}`}
                      onClick={() => markNotificationRead(n.id)}
                      className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary-container"
                    >
                      View Order
                    </Link>
                  )}
                  {n.type === 'low_stock' && (
                    <Link
                      to="/admin/inventory"
                      onClick={() => markNotificationRead(n.id)}
                      className="px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold hover:bg-surface-container"
                    >
                      Inventory
                    </Link>
                  )}
                  {n.type === 'review' && (
                    <Link
                      to="/admin/reviews"
                      onClick={() => markNotificationRead(n.id)}
                      className="px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold hover:bg-surface-container"
                    >
                      Moderate
                    </Link>
                  )}
                  {!n.is_read && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(n.id)}
                      className="px-2.5 py-1.5 rounded-lg border border-outline-variant text-xs font-medium hover:bg-surface-container"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
};
