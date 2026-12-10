import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Search } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStore } from '../../context/StoreContext';

export const AdminInventoryPage: React.FC = () => {
  const { db, adjustInventoryStock } = useStore();
  const [query, setQuery] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [draftQty, setDraftQty] = useState<Record<string, number>>({});

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list: Array<{
      key: string;
      productId: string;
      variantId: string | null;
      name: string;
      sku: string;
      stock: number;
      threshold: number;
    }> = [];

    for (const p of db.products) {
      if (p.variants.length > 0) {
        for (const v of p.variants) {
          list.push({
            key: `${p.id}:${v.id}`,
            productId: p.id,
            variantId: v.id,
            name: `${p.name} — ${v.label}`,
            sku: v.sku || p.sku || '—',
            stock: v.stock_quantity,
            threshold: p.low_stock_threshold,
          });
        }
      } else {
        list.push({
          key: `${p.id}:base`,
          productId: p.id,
          variantId: null,
          name: p.name,
          sku: p.sku || '—',
          stock: p.stock_quantity,
          threshold: p.low_stock_threshold,
        });
      }
    }

    return list.filter((r) => {
      if (lowStockOnly && r.stock > r.threshold) return false;
      if (q && !`${r.name} ${r.sku}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [db.products, query, lowStockOnly]);

  const lowCount = rows.filter((r) => r.stock <= r.threshold).length;

  return (
    <AdminShell title="Inventory">
      <div className="space-y-6">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-4 h-4 absolute start-3 top-2.5 text-outline" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search SKU or item name..."
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg ps-9 pe-3 py-2 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(e) => setLowStockOnly(e.target.checked)}
                className="rounded text-secondary"
              />
              <span>Low Stock Only ({lowCount})</span>
            </label>
          </div>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant text-xs uppercase text-on-surface-variant">
                  <th className="py-3 px-4 text-start">Item / Variant</th>
                  <th className="py-3 px-4 text-start">SKU</th>
                  <th className="py-3 px-4 text-start">Status</th>
                  <th className="py-3 px-4 text-start">Current Stock</th>
                  <th className="py-3 px-4 text-end">Adjust Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant text-sm">
                {rows.map((row) => {
                  const val = draftQty[row.key] ?? row.stock;
                  const isOut = row.stock <= 0;
                  const isLow = !isOut && row.stock <= row.threshold;
                  return (
                    <tr key={row.key} className="hover:bg-surface-container/40">
                      <td className="py-3.5 px-4 font-medium text-primary">{row.name}</td>
                      <td className="py-3.5 px-4 text-xs text-on-surface-variant font-mono">
                        {row.sku}
                      </td>
                      <td className="py-3.5 px-4">
                        {isOut ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-error-container text-on-error-container">
                            Out of Stock
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                            <AlertTriangle className="w-3 h-3" />
                            Low Stock (≤ {row.threshold})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                            Healthy
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-bold">{row.stock}</td>
                      <td className="py-3.5 px-4 text-end">
                        <div className="inline-flex items-center gap-2">
                          <input
                            type="number"
                            min={0}
                            value={val}
                            onChange={(e) =>
                              setDraftQty((prev) => ({
                                ...prev,
                                [row.key]: Math.max(0, Number(e.target.value)),
                              }))
                            }
                            className="w-20 bg-surface-container-low border border-outline-variant rounded px-2 py-1 text-sm text-center"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              adjustInventoryStock(
                                row.productId,
                                row.variantId,
                                val,
                                'Manual inventory count adjustment',
                              )
                            }
                            className="bg-secondary hover:bg-[#00553e] text-white px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Save
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
};
