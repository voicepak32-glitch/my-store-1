import React, { useState } from 'react';
import { Plus, Trash2, Tag } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStore } from '../../context/StoreContext';
import { formatPKR } from '../../lib/currency';
import { createUuid } from '../../services/supabase.service';
import type { Coupon } from '../../types/database';

export const AdminCouponsPage: React.FC = () => {
  const { db, upsertCoupon, deleteCoupon, openConfirm } = useStore();
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState(10);
  const [minOrder, setMinOrder] = useState(2000);
  const [maxDiscount, setMaxDiscount] = useState('1000');
  const [usageLimit, setUsageLimit] = useState('100');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    const nowIso = new Date().toISOString();
    const coupon: Coupon = {
      id: createUuid(),
      code: code.trim().toUpperCase(),
      description: description.trim() || null,
      discount_type: discountType,
      discount_value: Math.max(1, Number(discountValue)),
      minimum_order_amount: Math.max(0, Number(minOrder)),
      maximum_discount_amount: maxDiscount ? Number(maxDiscount) : null,
      starts_at: nowIso,
      ends_at: null,
      usage_limit: usageLimit ? Number(usageLimit) : null,
      per_customer_limit: 1,
      usage_count: 0,
      is_active: true,
      created_at: nowIso,
      updated_at: nowIso,
    };
    upsertCoupon(coupon);
    setCode('');
    setDescription('');
  };

  return (
    <AdminShell title="Coupons & Promotions">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden">
          <div className="p-4 border-b border-outline-variant bg-surface-container-low">
            <h2 className="font-headline-sm text-primary">Active & Scheduled Coupons</h2>
          </div>
          <div className="divide-y divide-outline-variant">
            {db.coupons.map((c) => (
              <div key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 font-mono font-bold text-primary bg-primary-fixed/40 px-2.5 py-0.5 rounded">
                      <Tag className="w-3.5 h-3.5 text-secondary" />
                      {c.code}
                    </span>
                    <span className="text-xs font-semibold text-secondary">
                      {c.discount_type === 'percentage'
                        ? `${c.discount_value}% OFF`
                        : `${formatPKR(c.discount_value)} OFF`}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-1">
                    {c.description || 'Store promotion'} · Min order {formatPKR(c.minimum_order_amount)} ·
                    Used {c.usage_count}/{c.usage_limit ?? '∞'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => upsertCoupon({ ...c, is_active: !c.is_active })}
                    className={`px-2.5 py-1 rounded text-xs font-semibold ${
                      c.is_active
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-surface-container text-on-surface-variant'
                    }`}
                  >
                    {c.is_active ? 'Active' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openConfirm({
                        title: `Delete coupon "${c.code}"?`,
                        message: 'Customers will no longer be able to redeem this code.',
                        confirmLabel: 'Delete',
                        danger: true,
                        onConfirm: () => deleteCoupon(c.id),
                      })
                    }
                    className="p-1.5 border border-outline-variant text-error rounded-lg hover:bg-error-container/30"
                    aria-label={`Delete ${c.code}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <form
          onSubmit={handleCreate}
          className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm space-y-4"
        >
          <h2 className="font-headline-sm text-primary pb-2 border-b border-outline-variant">
            Create Coupon
          </h2>
          <div>
            <label className="block text-xs font-medium mb-1">Coupon Code *</label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="SUMMER15"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm uppercase font-mono"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1">Discount Type</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed PKR</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Value *</label>
              <input
                type="number"
                min={1}
                required
                value={discountValue}
                onChange={(e) => setDiscountValue(Number(e.target.value))}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-medium mb-1">Min Order (Rs.)</label>
              <input
                type="number"
                min={0}
                value={minOrder}
                onChange={(e) => setMinOrder(Number(e.target.value))}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Max Cap (Rs.)</label>
              <input
                type="number"
                min={0}
                value={maxDiscount}
                onChange={(e) => setMaxDiscount(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Usage Limit</label>
              <input
                type="number"
                min={1}
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-2.5 py-2 text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Seasonal discount details..."
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-secondary hover:bg-[#00553e] text-white font-semibold py-2.5 rounded-lg text-sm inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Create Coupon</span>
          </button>
        </form>
      </div>
    </AdminShell>
  );
};
