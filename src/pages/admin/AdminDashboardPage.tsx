import React from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  ShoppingCart,
  Banknote,
  MessageCircle,
  AlertTriangle,
  Plus,
  ListFilter,
  Warehouse,
  Tag,
  ArrowRight,
} from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { OrderSourceBadge, OrderStatusBadge } from '../../components/common/Badges';
import { useStore } from '../../context/StoreContext';
import { formatPKR } from '../../lib/currency';

export const AdminDashboardPage: React.FC = () => {
  const { db } = useStore();

  const activeOrders = db.orders.filter(
    (o) => o.status !== 'cancelled' && o.status !== 'returned',
  );
  const grossSales = activeOrders.reduce((sum, o) => sum + o.grand_total, 0);
  const totalOrders = db.orders.length;
  const aov = activeOrders.length > 0 ? Math.round(grossSales / activeOrders.length) : 0;

  const pendingWhatsAppOrders = db.orders.filter(
    (o) =>
      o.status === 'pending_confirmation' ||
      o.whatsapp_confirmation_status === 'pending' ||
      o.whatsapp_confirmation_status === 'link_opened',
  );

  const lowStockProducts = db.products.filter(
    (p) => p.is_active && p.track_inventory && p.stock_quantity <= p.low_stock_threshold,
  );

  const websiteCount = db.orders.filter((o) => o.source !== 'manual_whatsapp').length;
  const manualWaCount = db.orders.filter((o) => o.source === 'manual_whatsapp').length;
  const recentOrders = db.orders.slice(0, 6);

  return (
    <AdminShell title="Dashboard">
      <div className="space-y-6">
        {/* Quick Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-surface-container-lowest p-4 sm:p-5 rounded-xl border border-outline-variant shadow-sm">
          <div>
            <h2 className="font-headline-sm text-on-surface">Quick Actions</h2>
            <p className="text-body-sm text-on-surface-variant">
              Daily catalog, order verification, and inventory shortcuts
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/admin/products/new"
              className="bg-secondary hover:bg-[#00553e] text-white px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Add Product
            </Link>
            <Link
              to="/admin/orders"
              className="bg-primary-container hover:bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-1.5"
            >
              <ListFilter className="w-4 h-4" />
              View Orders
            </Link>
            <Link
              to="/admin/inventory"
              className="bg-surface-container border border-outline-variant text-on-surface px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 hover:bg-surface-container-high"
            >
              <Warehouse className="w-4 h-4" />
              Update Stock
            </Link>
            <Link
              to="/admin/marketing/coupons"
              className="bg-surface-container border border-outline-variant text-on-surface px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-1.5 hover:bg-surface-container-high"
            >
              <Tag className="w-4 h-4" />
              Manage Coupons
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
          <div className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant shadow-sm">
            <div className="flex items-center justify-between text-on-surface-variant mb-2">
              <span className="text-label-md">Gross Sales</span>
              <TrendingUp className="w-5 h-5 text-secondary" />
            </div>
            <p className="text-headline-md text-on-surface font-bold">{formatPKR(grossSales)}</p>
            <p className="text-xs text-on-surface-variant mt-2">Active non-cancelled orders</p>
          </div>

          <div className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant shadow-sm">
            <div className="flex items-center justify-between text-on-surface-variant mb-2">
              <span className="text-label-md">Total Orders</span>
              <ShoppingCart className="w-5 h-5 text-primary" />
            </div>
            <p className="text-headline-md text-on-surface font-bold">{totalOrders}</p>
            <p className="text-xs text-on-surface-variant mt-2">Across website & WhatsApp</p>
          </div>

          <div className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant shadow-sm">
            <div className="flex items-center justify-between text-on-surface-variant mb-2">
              <span className="text-label-md">Average Order Value</span>
              <Banknote className="w-5 h-5 text-primary" />
            </div>
            <p className="text-headline-md text-on-surface font-bold">{formatPKR(aov)}</p>
            <p className="text-xs text-on-surface-variant mt-2">PKR per active order</p>
          </div>

          <div className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant shadow-sm">
            <div className="flex items-center justify-between text-on-surface-variant mb-2">
              <span className="text-label-md">Pending WhatsApp</span>
              <MessageCircle className="w-5 h-5 text-whatsapp" />
            </div>
            <p className="text-headline-md text-emerald-700 font-bold">
              {pendingWhatsAppOrders.length}
            </p>
            <p className="text-xs text-on-surface-variant mt-2">Awaiting manual confirmation</p>
          </div>

          <div className="bg-surface-container-lowest p-5 rounded-xl border border-outline-variant shadow-sm">
            <div className="flex items-center justify-between text-on-surface-variant mb-2">
              <span className="text-label-md">Low Stock Items</span>
              <AlertTriangle className="w-5 h-5 text-error" />
            </div>
            <p className="text-headline-md text-error font-bold">{lowStockProducts.length}</p>
            <p className="text-xs text-on-surface-variant mt-2">At or below threshold</p>
          </div>
        </div>

        {/* Sales Overview & Attention Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-surface-container-lowest p-6 rounded-xl border border-outline-variant shadow-sm flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
              <div>
                <h2 className="font-headline-sm text-on-surface">Channel & Status Breakdown</h2>
                <p className="text-body-sm text-on-surface-variant">
                  Real-time order volume across Website & Direct WhatsApp channels
                </p>
              </div>
              <Link to="/admin/reports" className="text-xs font-semibold text-secondary hover:underline">
                Full Analytics
              </Link>
            </div>

            <div className="space-y-5">
              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium text-on-surface">Website & Handoff Orders</span>
                  <span className="font-bold text-primary">{websiteCount} orders</span>
                </div>
                <div className="w-full bg-surface-container rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-primary-container h-full rounded-full"
                    style={{
                      width: `${totalOrders ? Math.round((websiteCount / totalOrders) * 100) : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="font-medium text-on-surface">Direct Manual WhatsApp Orders</span>
                  <span className="font-bold text-secondary">{manualWaCount} orders</span>
                </div>
                <div className="w-full bg-surface-container rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-secondary h-full rounded-full"
                    style={{
                      width: `${totalOrders ? Math.round((manualWaCount / totalOrders) * 100) : 0}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-6 mt-6 border-t border-outline-variant text-xs text-on-surface-variant">
              <span>
                <strong>{db.orders.filter((o) => o.status === 'delivered').length}</strong> Delivered ·{' '}
                <strong>{db.orders.filter((o) => o.status === 'shipped').length}</strong> Shipped ·{' '}
                <strong>{pendingWhatsAppOrders.length}</strong> Pending Confirmation
              </span>
            </div>
          </div>

          <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant shadow-sm flex flex-col gap-4">
            <h2 className="font-headline-sm text-on-surface">Attention Required</h2>

            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-lg space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-amber-900">
                  {pendingWhatsAppOrders.length} Pending WhatsApp
                </span>
                <span className="text-[11px] font-bold text-amber-800">Action Needed</span>
              </div>
              <p className="text-xs text-amber-800">
                Verify customer WhatsApp messages before deducting stock and preparing parcels.
              </p>
              <Link
                to="/admin/whatsapp-orders"
                className="inline-block text-xs bg-primary-container text-white px-3 py-1.5 rounded font-medium"
              >
                Review Queue
              </Link>
            </div>

            <div className="p-3.5 bg-surface-container border border-outline-variant rounded-lg space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-on-surface">
                  {lowStockProducts.length} Low Stock Products
                </span>
                <span className="text-[11px] font-bold text-error">Check Stock</span>
              </div>
              <p className="text-xs text-on-surface-variant">
                {lowStockProducts.length > 0
                  ? lowStockProducts.map((p) => p.name).slice(0, 2).join(', ')
                  : 'All active inventory items are above threshold.'}
              </p>
              <Link
                to="/admin/inventory"
                className="inline-block text-xs bg-surface-container-lowest border border-outline-variant text-on-surface px-3 py-1.5 rounded font-medium"
              >
                Manage Inventory
              </Link>
            </div>
          </div>
        </div>

        {/* Recent Orders Table */}
        <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm overflow-hidden">
          <div className="p-5 border-b border-outline-variant flex items-center justify-between gap-4">
            <div>
              <h2 className="font-headline-sm text-on-surface">Recent Orders</h2>
              <p className="text-body-sm text-on-surface-variant">
                Latest website checkout and direct WhatsApp orders
              </p>
            </div>
            <Link
              to="/admin/orders"
              className="text-primary font-label-md hover:underline flex items-center gap-1"
            >
              <span>View All Orders</span>
              <ArrowRight className="w-4 h-4 rtl-flip" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant text-on-surface-variant text-xs uppercase">
                  <th className="py-3 px-5 text-start">Order #</th>
                  <th className="py-3 px-5 text-start">Customer</th>
                  <th className="py-3 px-5 text-start">Amount</th>
                  <th className="py-3 px-5 text-start">Channel</th>
                  <th className="py-3 px-5 text-start">Status</th>
                  <th className="py-3 px-5 text-start">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant text-sm">
                {recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-surface-container/50 transition-colors">
                    <td className="py-3.5 px-5 font-bold text-primary">
                      <Link to={`/admin/orders/${order.id}`} className="hover:underline">
                        {order.order_number}
                      </Link>
                    </td>
                    <td className="py-3.5 px-5">
                      <div className="font-medium text-on-surface">{order.customer_name}</div>
                      <div className="text-xs text-on-surface-variant">{order.shipping_city}</div>
                    </td>
                    <td className="py-3.5 px-5 font-semibold">{formatPKR(order.grand_total)}</td>
                    <td className="py-3.5 px-5">
                      <OrderSourceBadge source={order.source} />
                    </td>
                    <td className="py-3.5 px-5">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="py-3.5 px-5 text-on-surface-variant text-xs">
                      {new Date(order.created_at).toLocaleString()}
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
