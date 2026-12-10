import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  Copy,
  MessageCircle,
  Info,
  CheckCircle2,
  Truck,
  XCircle,
  RotateCcw,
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
import {
  buildWhatsAppLink,
  canTransitionOrderStatus,
  formatOrderStatusLabel,
} from '../../lib/commerce-rules';
import { formatPKR } from '../../lib/currency';
import type { OrderStatus } from '../../types/database';

const STATUS_ACTIONS: Array<{ status: OrderStatus; label: string }> = [
  { status: 'confirmed', label: 'Confirm Order' },
  { status: 'processing', label: 'Mark Processing' },
  { status: 'shipped', label: 'Mark Shipped' },
  { status: 'out_for_delivery', label: 'Out for Delivery' },
  { status: 'delivered', label: 'Mark Delivered' },
];

export const AdminOrderDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const {
    db,
    updateOrderStatus,
    updateOrderWhatsAppStatus,
    openConfirm,
    showToast,
  } = useStore();

  const order = db.orders.find((o) => o.id === id || o.order_number === id) ?? null;

  const [adminNoteInput, setAdminNoteInput] = useState('');
  const [courierName, setCourierName] = useState(order?.courier_name || '');
  const [trackingRef, setTrackingRef] = useState(order?.tracking_reference || '');

  if (!order) {
    return (
      <AdminShell title="Order Not Found">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-10 text-center space-y-3">
          <p className="text-on-surface-variant">Order record could not be located.</p>
          <Link to="/admin/orders" className="text-secondary font-semibold hover:underline">
            Back to Orders
          </Link>
        </div>
      </AdminShell>
    );
  }

  const customerWaLink = buildWhatsAppLink(
    order.customer_phone,
    `Hello ${order.customer_name}, regarding your order ${order.order_number} (${formatPKR(order.grand_total)}) at ${db.settings.store_name}.`,
  );

  const handleCopySummary = async () => {
    const summary = [
      `Order: ${order.order_number}`,
      `Customer: ${order.customer_name} (${order.customer_phone})`,
      `Address: ${order.shipping_address}, ${order.shipping_city}`,
      `Status: ${formatOrderStatusLabel(order.status)}`,
      `Items: ${order.items.map((i) => `${i.quantity}x ${i.product_name_snapshot}`).join(', ')}`,
      `Total: ${formatPKR(order.grand_total)}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      showToast('Order summary copied.', 'success');
    } catch {
      showToast('Clipboard copy failed.', 'error');
    }
  };

  const handleTransition = (toStatus: OrderStatus) => {
    if (toStatus === 'cancelled' || toStatus === 'returned') {
      openConfirm({
        title: `${toStatus === 'cancelled' ? 'Cancel' : 'Return'} Order ${order.order_number}?`,
        message:
          order.stock_deducted && !order.stock_restocked
            ? 'This will atomically restock deducted units back into catalog inventory.'
            : 'Confirm this terminal order status update.',
        confirmLabel: toStatus === 'cancelled' ? 'Cancel Order' : 'Mark Returned',
        danger: true,
        onConfirm: () => {
          updateOrderStatus({
            orderId: order.id,
            toStatus,
            note: adminNoteInput || `Order marked ${toStatus} by store admin.`,
            courierName: courierName || null,
            trackingReference: trackingRef || null,
          });
        },
      });
      return;
    }

    updateOrderStatus({
      orderId: order.id,
      toStatus,
      note: adminNoteInput || undefined,
      courierName: courierName || null,
      trackingReference: trackingRef || null,
      markStoreConfirmed: toStatus === 'confirmed',
    });
    setAdminNoteInput('');
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminNoteInput.trim()) return;
    updateOrderWhatsAppStatus(order.id, order.whatsapp_confirmation_status, adminNoteInput.trim());
    setAdminNoteInput('');
  };

  const customerOrderCount = db.orders.filter((o) => o.customer_phone === order.customer_phone).length;

  return (
    <AdminShell title={`Order ${order.order_number}`}>
      <div className="space-y-6">
        {/* Top Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-on-surface-variant hover:text-primary"
          >
            <ArrowLeft className="w-4 h-4 rtl-flip" />
            <span>Back to Orders</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg text-xs font-semibold hover:bg-surface-container inline-flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              Print Invoice
            </button>
            <button
              type="button"
              onClick={handleCopySummary}
              className="px-3.5 py-2 bg-surface-container-lowest border border-outline-variant rounded-lg text-xs font-semibold hover:bg-surface-container inline-flex items-center gap-1.5"
            >
              <Copy className="w-4 h-4" />
              Copy Summary
            </button>
            {customerWaLink.ok && customerWaLink.url && (
              <a
                href={customerWaLink.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 bg-whatsapp text-white rounded-lg text-xs font-semibold hover:opacity-90 inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" />
                Chat Customer on WhatsApp
              </a>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left 8 Columns */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-on-surface-variant">
                    Created on {new Date(order.created_at).toLocaleString()}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 mt-1">
                    <span className="text-headline-md text-primary font-bold">
                      {order.order_number}
                    </span>
                    <OrderSourceBadge source={order.source} />
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <OrderStatusBadge status={order.status} />
                  <WhatsAppStatusBadge status={order.whatsapp_confirmation_status} />
                </div>
              </div>

              {order.status === 'pending_confirmation' && (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
                  <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-900">
                    <p className="font-bold">Action Required: Store Confirmation Pending</p>
                    <p className="mt-0.5">
                      Verify delivery details with the customer via WhatsApp before confirming and deducting stock.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Items & Totals */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm space-y-4">
              <h2 className="font-headline-sm text-primary">Order Items ({order.items.length})</h2>
              <div className="divide-y divide-outline-variant">
                {order.items.map((item) => (
                  <div key={item.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-14 h-14 rounded-lg border border-outline-variant overflow-hidden shrink-0">
                        <ResilientImage
                          src={item.image_snapshot}
                          alt={item.product_name_snapshot}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-primary truncate">
                          {item.product_name_snapshot}
                        </p>
                        <p className="text-xs text-on-surface-variant">
                          {Object.values(item.variant_snapshot).join(', ') || 'Standard'} · Qty:{' '}
                          {item.quantity} × {formatPKR(item.unit_price)}
                        </p>
                      </div>
                    </div>
                    <span className="font-bold text-primary shrink-0">
                      {formatPKR(item.line_total)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-outline-variant space-y-1.5 text-sm">
                <div className="flex justify-between text-on-surface-variant">
                  <span>Subtotal</span>
                  <span>{formatPKR(order.subtotal)}</span>
                </div>
                <div className="flex justify-between text-secondary">
                  <span>Discount {order.coupon_code ? `(${order.coupon_code})` : ''}</span>
                  <span>- {formatPKR(order.discount_total)}</span>
                </div>
                <div className="flex justify-between text-on-surface-variant">
                  <span>Delivery Fee</span>
                  <span>{order.shipping_fee === 0 ? 'Free' : formatPKR(order.shipping_fee)}</span>
                </div>
                <div className="flex justify-between font-bold text-base text-primary pt-2 border-t border-outline-variant">
                  <span>Grand Total</span>
                  <span>{formatPKR(order.grand_total)}</span>
                </div>
                <div className="flex justify-between text-xs text-on-surface-variant pt-1">
                  <span>Stock Ledger</span>
                  <span>
                    {order.stock_restocked
                      ? 'Restocked on Cancel/Return'
                      : order.stock_deducted
                      ? 'Deducted'
                      : 'Not Yet Deducted'}
                  </span>
                </div>
              </div>
            </div>

            {/* Internal Notes & Activity History */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm space-y-4">
              <h2 className="font-headline-sm text-primary">Internal Notes & Activity History</h2>
              {order.admin_note && (
                <div className="p-3 bg-surface-container-low border border-outline-variant rounded-lg text-sm">
                  <span className="font-semibold text-primary">Current Note: </span>
                  {order.admin_note}
                </div>
              )}
              <form onSubmit={handleSaveNote} className="space-y-2 no-print">
                <textarea
                  rows={2}
                  value={adminNoteInput}
                  onChange={(e) => setAdminNoteInput(e.target.value)}
                  placeholder="Add an internal verification note or dispatch remark..."
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg p-3 text-sm"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-primary text-white rounded-lg text-xs font-semibold hover:bg-primary-container"
                  >
                    Save Note
                  </button>
                </div>
              </form>

              <div className="space-y-3 pt-4 border-t border-outline-variant">
                {order.status_history
                  .slice()
                  .reverse()
                  .map((h) => (
                    <div key={h.id} className="text-sm flex justify-between gap-4">
                      <div>
                        <p className="font-semibold text-primary capitalize">
                          {h.to_status.replace(/_/g, ' ')}
                        </p>
                        {h.note && <p className="text-xs text-on-surface-variant">{h.note}</p>}
                      </div>
                      <div className="text-end text-xs text-on-surface-variant shrink-0">
                        <div>{h.actor_name || 'System'}</div>
                        <div>{new Date(h.created_at).toLocaleString()}</div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          {/* Right 4 Columns */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm space-y-4 no-print">
              <h2 className="font-headline-sm text-primary">Update Order Status</h2>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-on-surface-variant">
                  Courier & Tracking (Optional)
                </label>
                <input
                  type="text"
                  value={courierName}
                  onChange={(e) => setCourierName(e.target.value)}
                  placeholder="Courier (e.g. TCS / Leopards)"
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={trackingRef}
                  onChange={(e) => setTrackingRef(e.target.value)}
                  placeholder="Tracking reference"
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-xs"
                />
              </div>

              <div className="space-y-2 pt-2">
                {STATUS_ACTIONS.map((act) => {
                  const allowed = canTransitionOrderStatus(order.status, act.status);
                  return (
                    <button
                      key={act.status}
                      type="button"
                      disabled={!allowed}
                      onClick={() => handleTransition(act.status)}
                      className={`w-full py-2.5 px-4 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
                        allowed
                          ? act.status === 'confirmed'
                            ? 'bg-secondary text-white hover:bg-[#00553e]'
                            : 'bg-primary text-white hover:bg-primary-container'
                          : 'bg-surface-container text-outline border border-outline-variant cursor-not-allowed'
                      }`}
                    >
                      {act.status === 'shipped' ? (
                        <Truck className="w-4 h-4" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      <span>{act.label}</span>
                    </button>
                  );
                })}

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    type="button"
                    disabled={!canTransitionOrderStatus(order.status, 'cancelled')}
                    onClick={() => handleTransition('cancelled')}
                    className="py-2 px-3 bg-error-container text-on-error-container disabled:opacity-40 rounded-lg text-xs font-semibold flex items-center justify-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!canTransitionOrderStatus(order.status, 'returned')}
                    onClick={() => handleTransition('returned')}
                    className="py-2 px-3 bg-surface-container border border-outline-variant disabled:opacity-40 text-primary rounded-lg text-xs font-semibold flex items-center justify-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Return
                  </button>
                </div>
              </div>
            </div>

            {/* Customer Card */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm space-y-4">
              <h2 className="font-headline-sm text-primary">Customer Details</h2>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center font-bold">
                  {order.customer_name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <p className="font-bold text-primary">{order.customer_name}</p>
                  <p className="text-xs text-on-surface-variant">
                    {customerOrderCount} order(s) recorded
                  </p>
                </div>
              </div>
              <div className="space-y-2.5 pt-3 border-t border-outline-variant text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-on-surface-variant">
                    <Phone className="w-4 h-4" />
                    {order.customer_phone}
                  </span>
                </div>
                <div className="flex items-start gap-2 text-on-surface-variant">
                  <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {order.shipping_address}, {order.shipping_area ? `${order.shipping_area}, ` : ''}
                    {order.shipping_city}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
};
