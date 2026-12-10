import React, { useState } from 'react';
import { Save, RotateCcw, MessageCircle, CreditCard, Store } from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import { useStore } from '../../context/StoreContext';
import { isValidWhatsAppNumber, normalizePakistaniPhone } from '../../lib/commerce-rules';

export const AdminStoreSettingsPage: React.FC = () => {
  const { db, updateSettings, resetDemoData, openConfirm, showToast, supabaseEnabled } = useStore();

  const [storeName, setStoreName] = useState(db.settings.store_name);
  const [tagline, setTagline] = useState(db.settings.tagline);
  const [whatsappNumber, setWhatsappNumber] = useState(
    normalizePakistaniPhone(db.settings.whatsapp_number),
  );
  const [supportPhone, setSupportPhone] = useState(db.settings.support_phone);
  const [supportEmail, setSupportEmail] = useState(db.settings.support_email);
  const [storeAddress, setStoreAddress] = useState(db.settings.store_address);
  const [businessHours, setBusinessHours] = useState(db.settings.business_hours);
  const [codEnabled, setCodEnabled] = useState(db.settings.cod_enabled);
  const [waError, setWaError] = useState<string | null>(null);

  const normalizedWaPreview = normalizePakistaniPhone(whatsappNumber);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedWa = normalizePakistaniPhone(whatsappNumber);
    if (!isValidWhatsAppNumber(normalizedWa)) {
      const msg =
        'Enter a valid Pakistan WhatsApp number in 923XXXXXXXXX format without spaces or + (e.g. 923001234567).';
      setWaError(msg);
      showToast(msg, 'error');
      return;
    }
    setWaError(null);
    setWhatsappNumber(normalizedWa);

    updateSettings({
      store_name: storeName.trim() || 'YOUR STORE',
      tagline: tagline.trim(),
      whatsapp_number: normalizedWa,
      support_phone: supportPhone.trim() || normalizedWa,
      support_email: supportEmail.trim(),
      store_address: storeAddress.trim(),
      business_hours: businessHours.trim(),
      cod_enabled: codEnabled,
      bank_transfer_enabled: false,
      jazzcash_enabled: false,
      easypaisa_enabled: false,
      card_enabled: false,
    });
  };

  return (
    <AdminShell title="Store, WhatsApp & Payment Settings">
      <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
        {/* Store Identity & Contact */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm space-y-4">
          <h2 className="font-headline-sm text-primary flex items-center gap-2 pb-2 border-b border-outline-variant">
            <Store className="w-4 h-4 text-secondary" />
            <span>Storefront Identity & Contact Information</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="store-name" className="block text-xs font-medium mb-1">
                Store Name
              </label>
              <input
                id="store-name"
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="store-currency" className="block text-xs font-medium mb-1">
                Operating Currency
              </label>
              <input
                id="store-currency"
                type="text"
                readOnly
                value="PKR (Rs.) — Pakistani Rupee"
                className="w-full bg-surface-container border border-outline-variant rounded-lg px-3 py-2 text-sm text-on-surface-variant"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="store-tagline" className="block text-xs font-medium mb-1">
                Store Tagline
              </label>
              <input
                id="store-tagline"
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="support-phone" className="block text-xs font-medium mb-1">
                Support Phone
              </label>
              <input
                id="support-phone"
                type="text"
                value={supportPhone}
                onChange={(e) => setSupportPhone(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="support-email" className="block text-xs font-medium mb-1">
                Support Email
              </label>
              <input
                id="support-email"
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="store-address" className="block text-xs font-medium mb-1">
                Warehouse / Store Address
              </label>
              <input
                id="store-address"
                type="text"
                value={storeAddress}
                onChange={(e) => setStoreAddress(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="business-hours" className="block text-xs font-medium mb-1">
                Business Hours
              </label>
              <input
                id="business-hours"
                type="text"
                value={businessHours}
                onChange={(e) => setBusinessHours(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        {/* WhatsApp Order Number */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm space-y-4">
          <h2 className="font-headline-sm text-primary flex items-center gap-2 pb-2 border-b border-outline-variant">
            <MessageCircle className="w-4 h-4 text-whatsapp" />
            <span>Direct WhatsApp Ordering Number</span>
          </h2>
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 text-xs text-amber-900">
            Enter your personal or business WhatsApp number in Pakistan&apos;s international format
            without spaces or <code>+</code> (for example: <code>923001234567</code>). All Click-to-Chat
            ordering buttons across the website use this number directly.
          </div>
          {waError && (
            <div className="p-3 bg-error-container text-on-error-container rounded-lg text-xs font-medium">
              {waError}
            </div>
          )}
          <div>
            <label htmlFor="whatsapp-number" className="block text-xs font-medium mb-1">
              WhatsApp Number (923XXXXXXXXX format) *
            </label>
            <input
              id="whatsapp-number"
              type="text"
              required
              inputMode="numeric"
              value={whatsappNumber}
              onChange={(e) => {
                setWhatsappNumber(e.target.value.replace(/[^\d+ -]/g, ''));
                if (waError) setWaError(null);
              }}
              placeholder="923001234567"
              className="w-full max-w-md bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm font-mono"
            />
            <p className="text-xs text-on-surface-variant mt-1.5">
              Active link preview:{' '}
              <code className="text-secondary font-semibold">
                https://wa.me/{normalizedWaPreview || '923XXXXXXXXX'}
              </code>
            </p>
          </div>
        </div>

        {/* Payment Methods */}
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm space-y-4">
          <h2 className="font-headline-sm text-primary flex items-center gap-2 pb-2 border-b border-outline-variant">
            <CreditCard className="w-4 h-4 text-secondary" />
            <span>Payment Method</span>
          </h2>
          <label className="flex items-center gap-2.5 p-3.5 rounded-lg bg-surface-container-low border border-outline-variant text-sm cursor-pointer max-w-md">
            <input
              type="checkbox"
              checked={codEnabled}
              onChange={(e) => setCodEnabled(e.target.checked)}
              className="rounded border-outline-variant text-secondary"
            />
            <span>Cash on Delivery (COD) — Active across Pakistan</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          {!supabaseEnabled ? (
            <button
              type="button"
              onClick={() =>
                openConfirm({
                  title: 'Reset local store data?',
                  message:
                    'This restores all products, orders, categories, coupons, and settings to initial seed defaults.',
                  confirmLabel: 'Reset Store Data',
                  danger: true,
                  onConfirm: resetDemoData,
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-outline-variant text-error hover:bg-error-container/30 text-xs font-semibold"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Local Demo Data</span>
            </button>
          ) : (
            <div />
          )}

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-lg bg-secondary hover:bg-[#00553e] text-white font-semibold text-sm"
          >
            <Save className="w-4 h-4" />
            <span>Save Store Settings</span>
          </button>
        </div>
      </form>
    </AdminShell>
  );
};
