import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Download, Eye, CheckCircle2, MessageCircle } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import {
  OrderSourceBadge,
  OrderStatusBadge,
  WhatsAppStatusBadge,
} from '../../components/common/Badges';
import { useStore } from '../../context/StoreContext';
import { formatPKR } from '../../lib/currency';
import { downloadTextFile, exportOrdersToCsv } from '../../services/store.service';
import type { OrderSource, OrderStatus } from '../../types/database';

export const AdminOrdersPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { db, updateOrderStatus } = useStore();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [sourceFilter, setSourceFilter] = useState<OrderSource | 'all'>('all');

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (sourceFilter !== 'all' && o.source !== sourceFilter) return false;
      if (q) {
        const hay = `${o.order_number} ${o.customer_name} ${o.customer_phone} ${o.shipping_city}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [db.orders, query, statusFilter, sourceFilter]);

  const handleExportCsv = () => {
    const csv = exportOrdersToCsv(filteredOrders);
    downloadTextFile(`your-store-orders-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  };

  return (
    <AdminShell title="Orders">
      <div className="space-y-6">
        {/* Top Action & Filter Bar */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[260px] max-w-md">
              <Search className="w-4 h-4 absolute start-3 top-2.5 text-outline" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search order #, name, phone, city..."
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg ps-9 pe-3 py-2 text-sm"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'all')}
              className="bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
            >
              <option value="all">All Statuses</option>
              <option value="pending_confirmation">Awaiting WhatsApp Confirmation</option>
              <option value="confirmed">Confirmed</option>
              <option value="processing">Processing</option>
              <option value="shipped">Shipped</option>
              <option value="out_for_delivery">Out for Delivery</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
              <option value="returned">Returned</option>
            </select>

            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value as OrderSource | 'all')}
              className="bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
            >
              <option value="all">All Channels</option>
              <option value="website_checkout">Website → WhatsApp</option>
              <option value="whatsapp_handoff">WhatsApp Handoff</option>
              <option value="manual_whatsapp">Direct WhatsApp</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-surface-container text-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            <Link
              to="/admin/whatsapp-orders"
              className="px-4 py-2 rounded-lg bg-whatsapp text-white text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp Queue</span>
            </Link>
          </div>
        </div>

        {/* Orders Table */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant text-xs uppercase text-on-surface-variant">
                  <th className="py-3 px-4 text-start whitespace-nowrap">Order #</th>
                  <th className="py-3 px-4 text-start">Customer & City</th>
                  <th className="py-3 px-4 text-start whitespace-nowrap">Channel</th>
                  <th className="py-3 px-4 text-start whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 text-start whitespace-nowrap">WhatsApp</th>
                  <th className="py-3 px-4 text-start whitespace-nowrap">Total (PKR)</th>
                  <th className="py-3 px-4 text-end whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant text-sm">
                {filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-on-surface-variant">
                      No orders matched the current filters.
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-surface-container/40">
                      <td className="py-3.5 px-4 font-bold text-primary whitespace-nowrap">
                        <Link to={`/admin/orders/${order.id}`} className="hover:underline">
                          {order.order_number}
                        </Link>
                        <div className="text-[11px] font-normal text-on-surface-variant">
                          {new Date(order.created_at).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-on-surface whitespace-nowrap">{order.customer_name}</div>
                        <div className="text-xs text-on-surface-variant whitespace-nowrap">
                          {order.shipping_city} · {order.customer_phone}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <OrderSourceBadge source={order.source} />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <WhatsAppStatusBadge status={order.whatsapp_confirmation_status} />
                      </td>
                      <td className="py-3.5 px-4 font-bold text-primary whitespace-nowrap tabular-nums">
                        {formatPKR(order.grand_total)}
                      </td>
                      <td className="py-3.5 px-4 text-end whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {order.status === 'pending_confirmation' && (
                            <button
                              type="button"
                              onClick={() =>
                                updateOrderStatus({
                                  orderId: order.id,
                                  toStatus: 'confirmed',
                                  markStoreConfirmed: true,
                                  note: 'Confirmed from Admin Orders list.',
                                })
                              }
                              className="px-2.5 py-1 bg-secondary text-white rounded-md text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Confirm
                            </button>
                          )}
                          <Link
                            to={`/admin/orders/${order.id}`}
                            className="px-2.5 py-1 bg-surface-container hover:bg-surface-variant border border-outline-variant rounded-md text-xs font-medium inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
};
