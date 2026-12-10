import React, { useState } from 'react';
import { Plus, Trash2, Truck, Save } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStore } from '../../context/StoreContext';
import { formatPKR } from '../../lib/currency';
import { createUuid } from '../../services/supabase.service';
import type { ShippingZone } from '../../types/database';

export const AdminShippingSettingsPage: React.FC = () => {
  const { db, updateSettings, upsertShippingZone, deleteShippingZone, openConfirm, showToast } =
    useStore();

  const [defaultFee, setDefaultFee] = useState(db.settings.default_shipping_fee);
  const [freeThreshold, setFreeThreshold] = useState(db.settings.free_shipping_threshold);

  // Add/Edit Zone
  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);
  const [zoneName, setZoneName] = useState('');
  const [citiesInput, setCitiesInput] = useState('');
  const [zoneFee, setZoneFee] = useState(250);
  const [zoneFreeThreshold, setZoneFreeThreshold] = useState('5000');
  const [estimatedDays, setEstimatedDays] = useState('2-4 business days');
  const [zoneActive, setZoneActive] = useState(true);

  const handleSaveGlobal = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      default_shipping_fee: Math.max(0, Number(defaultFee)),
      free_shipping_threshold: Math.max(0, Number(freeThreshold)),
    });
  };

  const loadZone = (z: ShippingZone) => {
    setEditingZoneId(z.id);
    setZoneName(z.name);
    setCitiesInput(z.cities.join(', '));
    setZoneFee(z.fee);
    setZoneFreeThreshold(
      z.free_shipping_threshold !== null ? String(z.free_shipping_threshold) : '',
    );
    setEstimatedDays(z.estimated_days || '2-4 business days');
    setZoneActive(z.is_active);
  };

  const resetZoneForm = () => {
    setEditingZoneId(null);
    setZoneName('');
    setCitiesInput('');
    setZoneFee(250);
    setZoneFreeThreshold('5000');
    setEstimatedDays('2-4 business days');
    setZoneActive(true);
  };

  const handleSaveZone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneName.trim()) {
      showToast('Shipping zone name is required.', 'error');
      return;
    }
    const cities = citiesInput
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    const nowIso = new Date().toISOString();
    const existing = editingZoneId
      ? db.shippingZones.find((z) => z.id === editingZoneId)
      : null;

    upsertShippingZone({
      id: existing?.id || createUuid(),
      name: zoneName.trim(),
      cities,
      fee: Math.max(0, Number(zoneFee)),
      free_shipping_threshold: zoneFreeThreshold ? Math.max(0, Number(zoneFreeThreshold)) : null,
      estimated_days: estimatedDays.trim() || '2-4 business days',
      is_active: zoneActive,
      created_at: existing?.created_at ?? nowIso,
      updated_at: nowIso,
    });
    resetZoneForm();
  };

  return (
    <AdminShell title="Shipping Zones & PKR Delivery Rates">
      <div className="space-y-6">
        {/* Global Fallback Shipping */}
        <form
          onSubmit={handleSaveGlobal}
          className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-end justify-between gap-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
            <div>
              <label htmlFor="default-ship-fee" className="block text-xs font-medium mb-1">
                Default Fallback Delivery Fee (PKR)
              </label>
              <input
                id="default-ship-fee"
                type="number"
                min={0}
                value={defaultFee}
                onChange={(e) => setDefaultFee(Number(e.target.value))}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="free-ship-threshold" className="block text-xs font-medium mb-1">
                Global Free Shipping Threshold (PKR)
              </label>
              <input
                id="free-ship-threshold"
                type="number"
                min={0}
                value={freeThreshold}
                onChange={(e) => setFreeThreshold(Number(e.target.value))}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-container text-white font-semibold px-5 py-2.5 rounded-lg text-sm shrink-0"
          >
            <Save className="w-4 h-4" />
            <span>Save Default Rates</span>
          </button>
        </form>

        {/* Zones List + Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-outline-variant bg-surface-container-low flex items-center gap-2">
              <Truck className="w-4 h-4 text-secondary" />
              <h2 className="font-headline-sm text-primary">Configured Pakistan Shipping Zones</h2>
            </div>

            <div className="divide-y divide-outline-variant">
              {db.shippingZones.map((zone) => (
                <div key={zone.id} className="p-4 flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-on-surface">{zone.name}</h3>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                          zone.is_active
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        {zone.is_active ? 'Active' : 'Disabled'}
                      </span>
                    </div>
                    <p className="text-xs text-secondary font-semibold">
                      Fee: {formatPKR(zone.fee)} · Free over{' '}
                      {zone.free_shipping_threshold !== null
                        ? formatPKR(zone.free_shipping_threshold)
                        : 'N/A'}{' '}
                      · ETA: {zone.estimated_days || 'Standard'}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      Cities:{' '}
                      {zone.cities.length > 0
                        ? zone.cities.join(', ')
                        : 'All remaining Pakistani cities (catch-all)'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => loadZone(zone)}
                      className="px-2.5 py-1 border border-outline-variant rounded-lg text-xs font-medium hover:bg-surface-container"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openConfirm({
                          title: `Delete zone "${zone.name}"?`,
                          message: 'Orders from these cities will fall back to default shipping fees.',
                          confirmLabel: 'Delete',
                          danger: true,
                          onConfirm: () => deleteShippingZone(zone.id),
                        })
                      }
                      className="p-1.5 border border-outline-variant text-error rounded-lg hover:bg-error-container/30"
                      aria-label={`Delete ${zone.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleSaveZone}
            className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between pb-2 border-b border-outline-variant">
              <h2 className="font-headline-sm text-primary">
                {editingZoneId ? 'Edit Shipping Zone' : 'Add Shipping Zone'}
              </h2>
              {editingZoneId && (
                <button
                  type="button"
                  onClick={resetZoneForm}
                  className="text-xs text-secondary hover:underline"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div>
              <label htmlFor="zone-name" className="block text-xs font-medium mb-1">
                Zone Name *
              </label>
              <input
                id="zone-name"
                type="text"
                required
                value={zoneName}
                onChange={(e) => setZoneName(e.target.value)}
                placeholder="Major Metro Cities"
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="zone-cities" className="block text-xs font-medium mb-1">
                Cities (comma-separated, leave blank for nationwide fallback)
              </label>
              <textarea
                id="zone-cities"
                rows={2}
                value={citiesInput}
                onChange={(e) => setCitiesInput(e.target.value)}
                placeholder="Karachi, Lahore, Islamabad, Rawalpindi"
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="zone-fee" className="block text-xs font-medium mb-1">
                  Delivery Fee (Rs.)
                </label>
                <input
                  id="zone-fee"
                  type="number"
                  min={0}
                  value={zoneFee}
                  onChange={(e) => setZoneFee(Number(e.target.value))}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="zone-free" className="block text-xs font-medium mb-1">
                  Free Above (Rs.)
                </label>
                <input
                  id="zone-free"
                  type="number"
                  min={0}
                  value={zoneFreeThreshold}
                  onChange={(e) => setZoneFreeThreshold(e.target.value)}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="zone-eta" className="block text-xs font-medium mb-1">
                Estimated Delivery Window
              </label>
              <input
                id="zone-eta"
                type="text"
                value={estimatedDays}
                onChange={(e) => setEstimatedDays(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={zoneActive}
                onChange={(e) => setZoneActive(e.target.checked)}
                className="rounded border-outline-variant text-secondary"
              />
              <span>Zone Active</span>
            </label>

            <button
              type="submit"
              className="w-full bg-secondary hover:bg-[#00553e] text-white font-semibold py-2.5 rounded-lg text-sm inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>{editingZoneId ? 'Save Zone Changes' : 'Add Shipping Zone'}</span>
            </button>
          </form>
        </div>
      </div>
    </AdminShell>
  );
};
