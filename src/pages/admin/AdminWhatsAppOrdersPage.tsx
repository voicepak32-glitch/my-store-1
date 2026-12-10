import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Info,
  Copy,
  MessageCircle,
  CheckCircle2,
  Plus,
  X,
  Phone,
  MapPin,
} from 'lucide-react';
import { AdminShell } from '../../components/layout/AdminShell';
import {
  OrderSourceBadge,
  OrderStatusBadge,
  WhatsAppStatusBadge,
} from '../../components/common/Badges';
import { ResilientImage } from '../../components/common/ResilientImage';
import { useStore } from '../../context/StoreContext';
import { buildWhatsAppLink, buildWhatsAppOrderMessage } from '../../lib/commerce-rules';
import { formatPKR } from '../../lib/currency';
import { createUuid } from '../../services/supabase.service';

type QueueTab = 'website_pending' | 'manual_wa' | 'awaiting_reply' | 'confirmed' | 'all';

export const AdminWhatsAppOrdersPage: React.FC = () => {
  const {
    db,
    currentAdmin,
    placeOrder,
    updateOrderStatus,
    updateOrderWhatsAppStatus,
    showToast,
  } = useStore();

  const [tab, setTab] = useState<QueueTab>('website_pending');
  const [selectedOrderId, setSelectedOrderId] = useState<string>(db.orders[0]?.id || '');
  const [noteText, setNoteText] = useState('');
  const [showNewModal, setShowNewModal] = useState(false);

  // Manual WhatsApp Order Creation Form State
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custCity, setCustCity] = useState('Lahore');
  const [custAddr, setCustAddr] = useState('');
  const [prodId, setProdId] = useState(db.products[0]?.id || '');
  const [qty, setQty] = useState(1);
  const [confirmNow, setConfirmNow] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const counts = useMemo(() => {
    const websitePending = db.orders.filter(
      (o) => o.source !== 'manual_whatsapp' && o.status === 'pending_confirmation',
    );
    const manualWa = db.orders.filter((o) => o.source === 'manual_whatsapp');
    const awaitingReply = db.orders.filter(
      (o) =>
        o.whatsapp_confirmation_status === 'link_opened' ||
        o.whatsapp_confirmation_status === 'pending',
    );
    const confirmed = db.orders.filter((o) => o.status !== 'pending_confirmation');
    return {
      websitePending,
      manualWa,
      awaitingReply,
      confirmed,
      all: db.orders,
    };
  }, [db.orders]);

  const queueOrders = useMemo(() => {
    switch (tab) {
      case 'website_pending':
        return counts.websitePending;
      case 'manual_wa':
        return counts.manualWa;
      case 'awaiting_reply':
        return counts.awaitingReply;
      case 'confirmed':
        return counts.confirmed;
      default:
        return counts.all;
    }
  }, [tab, counts]);

  const selectedOrder =
    queueOrders.find((o) => o.id === selectedOrderId) ?? queueOrders[0] ?? null;

  const previewMsg = selectedOrder
    ? buildWhatsAppOrderMessage({
        storeName: db.settings.store_name,
        orderNumber: selectedOrder.order_number,
        customerName: selectedOrder.customer_name,
        customerPhone: selectedOrder.customer_phone,
        city: selectedOrder.shipping_city,
        address: selectedOrder.shipping_address,
        itemsSummary: selectedOrder.items.map((i) => ({
          name: i.product_name_snapshot,
          productIdOrSku: i.sku_snapshot || i.product_id,
          variant: Object.values(i.variant_snapshot).join(', ') || undefined,
          quantity: i.quantity,
          unitPrice: i.unit_price,
          lineTotal: i.line_total,
        })),
        grandTotal: selectedOrder.grand_total,
        paymentMethodLabel: 'Cash on Delivery (PKR)',
      })
    : '';

  const customerChat = selectedOrder
    ? buildWhatsAppLink(selectedOrder.customer_phone, previewMsg)
    : null;

  const handleCopySummary = async () => {
    if (!previewMsg) return;
    try {
      await navigator.clipboard.writeText(previewMsg);
      showToast('WhatsApp order message copied.', 'success');
    } catch {
      showToast('Could not copy message.', 'error');
    }
  };

  const handleCreateManualOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const product = db.products.find((p) => p.id === prodId);
    const firstVar = product?.variants.find((v) => v.is_active) ?? null;

    setSubmitting(true);
    try {
      const res = await placeOrder({
        idempotencyKey: createUuid(),
        source: 'manual_whatsapp',
        customerId: null,
        customerName: custName,
        customerPhone: custPhone,
        shippingCity: custCity,
        shippingAddress: custAddr,
        paymentMethod: 'cod',
        lines: [{ productId: prodId, variantId: firstVar?.id ?? null, quantity: qty }],
        confirmImmediately: confirmNow,
        actor: currentAdmin,
      });

      if (!res.ok || !res.order) {
        showToast(res.error || 'Unable to log manual WhatsApp order.', 'error');
        return;
      }

      showToast(`Logged direct WhatsApp order ${res.order.order_number}.`, 'success');
      setShowNewModal(false);
      setCustName('');
      setCustPhone('');
      setCustAddr('');
      setTab(confirmNow ? 'manual_wa' : 'website_pending');
      setSelectedOrderId(res.order.id);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminShell title="WhatsApp Orders">
      <div className="space-y-5">
        {/* Explicit Manual Mode Notice */}
        <div className="bg-surface-container-lowest border border-outline-variant p-4 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-secondary-container text-on-secondary-container rounded-lg shrink-0">
              <Info className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-headline-sm text-primary">Manual WhatsApp Tracking Queue</h2>
              <p className="text-body-sm text-on-surface-variant">
                This queue tracks orders needing manual WhatsApp verification (no automated WhatsApp API sync). Verify messages in WhatsApp, then confirm here.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="bg-whatsapp hover:opacity-90 text-white px-4 py-2.5 rounded-lg text-sm font-semibold inline-flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Log Direct WhatsApp Order</span>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-outline-variant">
          {[
            { id: 'website_pending' as QueueTab, label: 'Website Handoff Pending', count: counts.websitePending.length },
            { id: 'manual_wa' as QueueTab, label: 'Direct WhatsApp Orders', count: counts.manualWa.length },
            { id: 'awaiting_reply' as QueueTab, label: 'Awaiting Reply', count: counts.awaitingReply.length },
            { id: 'confirmed' as QueueTab, label: 'Confirmed / Fulfilled', count: counts.confirmed.length },
            { id: 'all' as QueueTab, label: 'All Orders', count: counts.all.length },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 whitespace-nowrap border transition-colors ${
                tab === item.id
                  ? 'bg-primary text-white border-primary'
                  : 'bg-surface-container-low text-on-surface border-outline-variant hover:bg-surface-container'
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                  tab === item.id ? 'bg-secondary text-white' : 'bg-surface-container-highest text-on-surface-variant'
                }`}
              >
                {item.count}
              </span>
            </button>
          ))}
        </div>

        {/* Master-Detail Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Queue */}
          <div className="lg:col-span-5 bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden shadow-sm">
            <div className="p-4 border-b border-outline-variant bg-surface-container-low flex items-center justify-between">
              <span className="font-semibold text-sm">Queue ({queueOrders.length})</span>
              <span className="text-xs text-on-surface-variant">Newest first</span>
            </div>
            <div className="divide-y divide-outline-variant max-h-[600px] overflow-y-auto">
              {queueOrders.length === 0 ? (
                <p className="p-8 text-center text-sm text-on-surface-variant">
                  No orders in this queue tab.
                </p>
              ) : (
                queueOrders.map((order) => {
                  const active = selectedOrder?.id === order.id;
                  return (
                    <button
                      key={order.id}
                      type="button"
                      onClick={() => setSelectedOrderId(order.id)}
                      className={`w-full text-start p-4 transition-colors ${
                        active
                          ? 'bg-primary-fixed/25 border-s-4 border-secondary'
                          : 'hover:bg-surface-container-low'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-primary">{order.order_number}</span>
                        <span className="text-xs text-on-surface-variant">
                          {new Date(order.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium text-on-surface">
                          {order.customer_name}
                        </span>
                        <span className="font-bold text-primary text-sm">
                          {formatPKR(order.grand_total)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <OrderSourceBadge source={order.source} />
                        <OrderStatusBadge status={order.status} />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Detail Panel */}
          <div className="lg:col-span-7 bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden shadow-sm">
            {!selectedOrder ? (
              <div className="p-12 text-center text-on-surface-variant">
                Select an order from the queue to verify WhatsApp details.
              </div>
            ) : (
              <div className="flex flex-col">
                <div className="p-4 border-b border-outline-variant bg-surface-container-low flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <Link
                      to={`/admin/orders/${selectedOrder.id}`}
                      className="text-headline-sm text-primary font-bold hover:underline"
                    >
                      {selectedOrder.order_number}
                    </Link>
                    <WhatsAppStatusBadge status={selectedOrder.whatsapp_confirmation_status} />
                  </div>
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="px-3 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-lg text-xs font-semibold hover:bg-surface-container inline-flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy Summary
                  </button>
                </div>

                <div className="p-5 space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-surface-container-low rounded-lg border border-outline-variant text-sm space-y-1">
                      <span className="text-xs font-semibold uppercase text-on-surface-variant">
                        Customer
                      </span>
                      <p className="font-bold text-primary">{selectedOrder.customer_name}</p>
                      <p className="flex items-center gap-1.5 text-on-surface-variant">
                        <Phone className="w-3.5 h-3.5 text-secondary" />
                        {selectedOrder.customer_phone}
                      </p>
                    </div>
                    <div className="p-4 bg-surface-container-low rounded-lg border border-outline-variant text-sm space-y-1">
                      <span className="text-xs font-semibold uppercase text-on-surface-variant">
                        Delivery Address
                      </span>
                      <p className="flex items-start gap-1.5 text-on-surface">
                        <MapPin className="w-3.5 h-3.5 text-secondary shrink-0 mt-0.5" />
                        <span>
                          {selectedOrder.shipping_address}, {selectedOrder.shipping_city}
                        </span>
                      </p>
                      <p className="text-xs font-medium text-secondary">Cash on Delivery</p>
                    </div>
                  </div>

                  {/* Items */}
                  <div className="border border-outline-variant rounded-lg overflow-hidden">
                    <div className="bg-surface-container-low px-4 py-2 border-b border-outline-variant text-xs font-bold uppercase text-on-surface-variant">
                      Order Items
                    </div>
                    <div className="p-4 space-y-3">
                      {selectedOrder.items.map((it) => (
                        <div key={it.id} className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-11 rounded border border-outline-variant overflow-hidden shrink-0">
                              <ResilientImage
                                src={it.image_snapshot}
                                alt={it.product_name_snapshot}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-primary truncate">
                                {it.product_name_snapshot}
                              </p>
                              <p className="text-xs text-on-surface-variant">Qty: {it.quantity}</p>
                            </div>
                          </div>
                          <span className="font-bold text-sm">{formatPKR(it.line_total)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="bg-surface-container-low px-4 py-2.5 border-t border-outline-variant flex justify-between font-bold text-primary">
                      <span>Order Total</span>
                      <span>{formatPKR(selectedOrder.grand_total)}</span>
                    </div>
                  </div>

                  {/* Message Preview */}
                  <div className="border border-outline-variant rounded-lg overflow-hidden">
                    <div className="bg-surface-container-low px-4 py-2 border-b border-outline-variant text-xs font-bold text-on-surface">
                      Formatted WhatsApp Message
                    </div>
                    <pre className="p-4 text-xs whitespace-pre-wrap font-mono bg-surface text-on-surface border-s-4 border-secondary">
                      {previewMsg}
                    </pre>
                  </div>

                  {/* Quick Note */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Add internal WhatsApp verification note..."
                      className="flex-1 bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!noteText.trim()) return;
                        updateOrderWhatsAppStatus(
                          selectedOrder.id,
                          selectedOrder.whatsapp_confirmation_status,
                          noteText.trim(),
                        );
                        setNoteText('');
                      }}
                      className="px-4 py-2 bg-surface-container border border-outline-variant rounded-lg text-xs font-semibold hover:bg-surface-variant"
                    >
                      Save Note
                    </button>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="p-4 border-t border-outline-variant bg-surface-container-low flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      updateOrderWhatsAppStatus(
                        selectedOrder.id,
                        'customer_message_confirmed',
                        'Staff marked customer WhatsApp message verified.',
                      )
                    }
                    className="px-3.5 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg text-xs font-semibold hover:bg-surface-container inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-secondary" />
                    <span>Mark Message Verified</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    {customerChat?.ok && customerChat.url && (
                      <a
                        href={customerChat.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 bg-whatsapp text-white rounded-lg text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Open WhatsApp Chat
                      </a>
                    )}
                    {selectedOrder.status === 'pending_confirmation' && (
                      <button
                        type="button"
                        onClick={() =>
                          updateOrderStatus({
                            orderId: selectedOrder.id,
                            toStatus: 'confirmed',
                            markStoreConfirmed: true,
                            note: 'Confirmed via WhatsApp queue review.',
                          })
                        }
                        className="px-4 py-2 bg-primary text-white rounded-lg text-xs font-semibold hover:bg-primary-container"
                      >
                        Confirm Order & Deduct Stock
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal: Log Direct WhatsApp Order */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateManualOrder}
            className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
              <h3 className="text-headline-sm text-primary">Log Direct WhatsApp Order</h3>
              <button type="button" onClick={() => setShowNewModal(false)} aria-label="Close modal">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Customer Name *</label>
                <input
                  type="text"
                  required
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  placeholder="Bilal Raza"
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Phone *</label>
                <input
                  type="tel"
                  required
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  placeholder="0300 1234567"
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">Product *</label>
                <select
                  value={prodId}
                  onChange={(e) => setProdId(e.target.value)}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                >
                  {db.products
                    .filter((p) => p.is_active)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatPKR(p.price)})
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Qty *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Number(e.target.value)))}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">City *</label>
              <input
                type="text"
                required
                value={custCity}
                onChange={(e) => setCustCity(e.target.value)}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Delivery Address *</label>
              <textarea
                rows={2}
                required
                value={custAddr}
                onChange={(e) => setCustAddr(e.target.value)}
                placeholder="Complete street address"
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={confirmNow}
                onChange={(e) => setConfirmNow(e.target.checked)}
                className="rounded text-secondary"
              />
              <span>Confirm immediately and deduct inventory</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2 border border-outline-variant rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 bg-secondary disabled:opacity-60 text-white rounded-lg text-sm font-semibold"
              >
                {submitting ? 'Saving...' : 'Save Direct WhatsApp Order'}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
};
