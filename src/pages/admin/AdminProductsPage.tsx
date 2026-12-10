import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Pencil, Trash2, EyeOff, Eye } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { ResilientImage } from '../../components/common/ResilientImage';
import { useStore } from '../../context/StoreContext';
import { formatPKR } from '../../lib/currency';

export const AdminProductsPage: React.FC = () => {
  const { db, upsertProduct, deleteProduct, openConfirm } = useStore();
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return db.products.filter((p) => {
      if (categoryFilter !== 'all' && p.category_id !== categoryFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.sku ?? ''} ${p.brand ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [db.products, query, categoryFilter]);

  return (
    <AdminShell title="Products">
      <div className="space-y-6">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-4 h-4 absolute start-3 top-2.5 text-outline" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search products, SKU, brand..."
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg ps-9 pe-3 py-2 text-sm"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
            >
              <option value="all">All Categories</option>
              {db.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <Link
            to="/admin/products/new"
            className="bg-secondary hover:bg-[#00553e] text-white px-4 py-2 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </Link>
        </div>

        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="bg-surface-container-low border-b border-outline-variant text-xs uppercase text-on-surface-variant">
                  <th className="py-3 px-4 text-start">Product</th>
                  <th className="py-3 px-4 text-start">Category</th>
                  <th className="py-3 px-4 text-start">Price (PKR)</th>
                  <th className="py-3 px-4 text-start">Stock</th>
                  <th className="py-3 px-4 text-start">Status</th>
                  <th className="py-3 px-4 text-end">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant text-sm">
                {filtered.map((p) => {
                  const cat = db.categories.find((c) => c.id === p.category_id);
                  const img =
                    p.images.find((i) => i.is_primary)?.storage_path ?? p.images[0]?.storage_path;
                  const low = p.track_inventory && p.stock_quantity <= p.low_stock_threshold;
                  return (
                    <tr key={p.id} className="hover:bg-surface-container/40">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg border border-outline-variant overflow-hidden shrink-0">
                            <ResilientImage src={img} alt={p.name} className="w-full h-full object-cover" />
                          </div>
                          <div>
                            <p className="font-semibold text-primary line-clamp-1">{p.name}</p>
                            <p className="text-xs text-on-surface-variant">SKU: {p.sku || '—'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-on-surface-variant">{cat?.name || '—'}</td>
                      <td className="py-3.5 px-4 font-bold text-primary">{formatPKR(p.price)}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`font-semibold ${
                            p.stock_quantity <= 0
                              ? 'text-error'
                              : low
                              ? 'text-amber-700'
                              : 'text-secondary'
                          }`}
                        >
                          {p.stock_quantity} units
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            p.is_active
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-surface-container text-on-surface-variant'
                          }`}
                        >
                          {p.is_active ? 'Active' : 'Hidden'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-end">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            title={p.is_active ? 'Hide product' : 'Publish product'}
                            onClick={() => upsertProduct({ ...p, is_active: !p.is_active })}
                            className="p-1.5 rounded-lg border border-outline-variant hover:bg-surface-container"
                          >
                            {p.is_active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                          <Link
                            to={`/admin/products/${p.id}/edit`}
                            className="p-1.5 rounded-lg border border-outline-variant hover:bg-surface-container"
                            title="Edit product"
                          >
                            <Pencil className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            title="Delete product"
                            onClick={() =>
                              openConfirm({
                                title: `Delete "${p.name}"?`,
                                message: 'This removes the product from the catalog.',
                                confirmLabel: 'Delete',
                                danger: true,
                                onConfirm: () => deleteProduct(p.id),
                              })
                            }
                            className="p-1.5 rounded-lg border border-outline-variant text-error hover:bg-error-container/40"
                          >
                            <Trash2 className="w-4 h-4" />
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
