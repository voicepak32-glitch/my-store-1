import React, { useMemo } from 'react';
import { Download, TrendingUp, Package, MapPin, MessageCircle } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStore } from '../../context/StoreContext';
import { formatPKR } from '../../lib/currency';
import { downloadTextFile, exportOrdersToCsv } from '../../services/store.service';

export const AdminReportsPage: React.FC = () => {
  const { db, showToast } = useStore();

  const metrics = useMemo(() => {
    const allOrders = db.orders;
    const validOrders = allOrders.filter(
      (o) => o.status !== 'cancelled' && o.status !== 'returned',
    );
    const grossRevenue = allOrders.reduce((s, o) => s + o.grand_total, 0);
    const netRevenue = validOrders.reduce((s, o) => s + o.grand_total, 0);
    const avgOrderValue = validOrders.length > 0 ? Math.round(netRevenue / validOrders.length) : 0;
    const codOrders = validOrders.filter((o) => o.payment_method === 'cod').length;

    const channelMap = {
      website_checkout: { label: 'Website Checkout', count: 0, revenue: 0 },
      whatsapp_handoff: { label: 'WhatsApp Handoff', count: 0, revenue: 0 },
      manual_whatsapp: { label: 'Manual WhatsApp', count: 0, revenue: 0 },
    };

    const cityStats: Record<string, { orders: number; revenue: number }> = {};
    const productStats: Record<string, { name: string; units: number; revenue: number }> = {};

    for (const o of validOrders) {
      channelMap[o.source].count += 1;
      channelMap[o.source].revenue += o.grand_total;

      const city = o.shipping_city || 'Pakistan';
      if (!cityStats[city]) cityStats[city] = { orders: 0, revenue: 0 };
      cityStats[city].orders += 1;
      cityStats[city].revenue += o.grand_total;

      for (const item of o.items) {
        const key = item.product_id || item.product_name_snapshot;
        if (!productStats[key]) {
          productStats[key] = {
            name: item.product_name_snapshot,
            units: 0,
            revenue: 0,
          };
        }
        productStats[key].units += item.quantity;
        productStats[key].revenue += item.line_total;
      }
    }

    const topCities = Object.entries(cityStats)
      .map(([city, stats]) => ({ city, ...stats }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    const topProducts = Object.values(productStats)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    const lowStock = db.products.filter(
      (p) => p.track_inventory && p.stock_quantity <= p.low_stock_threshold,
    );

    return {
      totalOrders: allOrders.length,
      validOrdersCount: validOrders.length,
      grossRevenue,
      netRevenue,
      avgOrderValue,
      codShare:
        validOrders.length > 0 ? Math.round((codOrders / validOrders.length) * 100) : 100,
      channels: Object.values(channelMap),
      topCities,
      topProducts,
      lowStock,
    };
  }, [db.orders, db.products]);

  const handleExportCsv = () => {
    const csv = exportOrdersToCsv(db.orders);
    downloadTextFile(`your-store-orders-${new Date().toISOString().slice(0, 10)}.csv`, csv);
    showToast('Orders CSV downloaded.', 'success');
  };

  return (
    <AdminShell title="Sales & Operations Reports">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-on-surface-variant">
            PKR revenue, order channel distribution, city demand, and stock velocity metrics.
          </p>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-secondary hover:bg-[#00553e] text-white text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            <span>Export Orders CSV</span>
          </button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm">
            <p className="text-xs font-medium text-on-surface-variant">Net Revenue (Active Orders)</p>
            <p className="text-2xl font-extrabold text-primary mt-1 tabular-nums">
              {formatPKR(metrics.netRevenue)}
            </p>
            <p className="text-xs text-secondary mt-1">
              Gross incl. cancelled: {formatPKR(metrics.grossRevenue)}
            </p>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm">
            <p className="text-xs font-medium text-on-surface-variant">Average Order Value</p>
            <p className="text-2xl font-extrabold text-primary mt-1 tabular-nums">
              {formatPKR(metrics.avgOrderValue)}
            </p>
            <p className="text-xs text-on-surface-variant mt-1">
              Across {metrics.validOrdersCount} non-cancelled order(s)
            </p>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm">
            <p className="text-xs font-medium text-on-surface-variant">COD Payment Share</p>
            <p className="text-2xl font-extrabold text-primary mt-1 tabular-nums">
              {metrics.codShare}%
            </p>
            <p className="text-xs text-on-surface-variant mt-1">Cash on Delivery primary method</p>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm">
            <p className="text-xs font-medium text-on-surface-variant">Low Stock Alerts</p>
            <p className="text-2xl font-extrabold text-primary mt-1 tabular-nums">
              {metrics.lowStock.length}
            </p>
            <p className="text-xs text-amber-700 mt-1">Products at or below threshold</p>
          </div>
        </div>

        {/* Channel Split & Top Cities */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm space-y-4">
            <h2 className="font-headline-sm text-primary flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-secondary" />
              <span>Order Channel Breakdown</span>
            </h2>
            <div className="space-y-3">
              {metrics.channels.map((ch) => {
                const pct =
                  metrics.netRevenue > 0
                    ? Math.round((ch.revenue / metrics.netRevenue) * 100)
                    : 0;
                return (
                  <div key={ch.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span>
                        {ch.label} ({ch.count} orders)
                      </span>
                      <span className="tabular-nums font-bold">
                        {formatPKR(ch.revenue)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 bg-surface-container rounded-full overflow-hidden">
                      <div
                        className="h-full bg-secondary rounded-full"
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm space-y-4">
            <h2 className="font-headline-sm text-primary flex items-center gap-2">
              <MapPin className="w-4 h-4 text-secondary" />
              <span>Top Delivery Cities (Pakistan)</span>
            </h2>
            {metrics.topCities.length === 0 ? (
              <p className="text-xs text-on-surface-variant">No city metrics recorded yet.</p>
            ) : (
              <div className="divide-y divide-outline-variant">
                {metrics.topCities.map((c) => (
                  <div key={c.city} className="py-2.5 flex items-center justify-between text-sm">
                    <div>
                      <p className="font-medium text-on-surface">{c.city}</p>
                      <p className="text-xs text-on-surface-variant">{c.orders} order(s)</p>
                    </div>
                    <span className="font-bold text-primary tabular-nums">{formatPKR(c.revenue)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Top Products */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
            <h2 className="font-headline-sm text-primary flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-secondary" />
              <span>Top Selling Products</span>
            </h2>
            <Package className="w-4 h-4 text-on-surface-variant" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant text-xs uppercase text-on-surface-variant">
                  <th className="py-3 px-4 font-semibold">Product</th>
                  <th className="py-3 px-4 font-semibold text-right">Units Ordered</th>
                  <th className="py-3 px-4 font-semibold text-right">Total Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant">
                {metrics.topProducts.map((p) => (
                  <tr key={p.name}>
                    <td className="py-3 px-4 font-medium text-on-surface">{p.name}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{p.units}</td>
                    <td className="py-3 px-4 text-right font-bold text-primary tabular-nums">
                      {formatPKR(p.revenue)}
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
