import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search,
  Package,
  Truck,
  CheckCircle2,
  Clock,
  MessageCircle,
  AlertCircle,
} from 'lucide-react';
import { StorefrontShell } from '../../components/layout/StorefrontShell';
import { OrderSourceBadge, OrderStatusBadge, WhatsAppStatusBadge } from '../../components/common/Badges';
import { useStore } from '../../context/StoreContext';
import { buildWhatsAppLink, buildWhatsAppOrderMessage } from '../../lib/commerce-rules';
import { formatPKR } from '../../lib/currency';
import type { Order, OrderStatus } from '../../types/database';

const PROGRESS_STEPS: Array<{ status: OrderStatus; label: string }> = [
  { status: 'pending_confirmation', label: 'Awaiting Confirmation' },
  { status: 'confirmed', label: 'Confirmed' },
  { status: 'processing', label: 'Processing' },
  { status: 'shipped', label: 'Shipped' },
  { status: 'out_for_delivery', label: 'Out for Delivery' },
  { status: 'delivered', label: 'Delivered' },
];

export const TrackOrderPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { db, t, recordWhatsAppHandoffOpen, trackOrderLookup } = useStore();

  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [phone, setPhone] = useState(searchParams.get('phone') || '');
  const [matchedOrder, setMatchedOrder] = useState<Order | null>(null);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const qOrder = searchParams.get('order');
    const qPhone = searchParams.get('phone');
    if (!qOrder || !qPhone) return;
    let active = true;
    setLoading(true);
    trackOrderLookup(qOrder, qPhone)
      .then((found) => {
        if (!active) return;
        setMatchedOrder(found);
        setSearched(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchParams, trackOrderLookup]);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const found = await trackOrderLookup(orderNumber, phone);
      setMatchedOrder(found);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  };

  const whatsappRes = matchedOrder
    ? buildWhatsAppLink(
        db.settings.whatsapp_number,
        buildWhatsAppOrderMessage({
          storeName: db.settings.store_name,
          orderNumber: matchedOrder.order_number,
          customerName: matchedOrder.customer_name,
          customerPhone: matchedOrder.customer_phone,
          city: matchedOrder.shipping_city,
          address: matchedOrder.shipping_address,
          itemsSummary: matchedOrder.items.map((it) => ({
            name: it.product_name_snapshot,
            productIdOrSku: it.sku_snapshot || it.product_id,
            variant: Object.values(it.variant_snapshot).join(', ') || undefined,
            quantity: it.quantity,
            unitPrice: it.unit_price,
            lineTotal: it.line_total,
          })),
          grandTotal: matchedOrder.grand_total,
          paymentMethodLabel: 'Cash on Delivery (PKR)',
        }),
      )
    : null;

  const activeStepIdx = matchedOrder
    ? PROGRESS_STEPS.findIndex((s) => s.status === matchedOrder.status)
    : -1;

  return (
    <StorefrontShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="text-center max-w-2xl mx-auto">
          <h1 className="text-headline-lg text-primary">{t.trackOrderTitle}</h1>
          <p className="text-body-md text-on-surface-variant mt-2">{t.trackOrderSubtitle}</p>
        </div>

        <form
          onSubmit={handleLookup}
          className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
        >
          <div className="md:col-span-5">
            <label className="block text-label-md text-on-surface mb-1.5">
              {t.orderNumberLabel} *
            </label>
            <input
              type="text"
              required
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g. YS-94821"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm uppercase focus:outline-none focus:border-primary"
            />
          </div>
          <div className="md:col-span-5">
            <label className="block text-label-md text-on-surface mb-1.5">
              {t.phoneNumberLabel} *
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 03001234567 or +92 300 1234567"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-primary"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-secondary hover:bg-[#00553e] disabled:opacity-60 text-white font-semibold py-2.5 px-4 rounded-lg inline-flex items-center justify-center gap-1.5 text-sm"
            >
              <Search className="w-4 h-4" />
              <span>{loading ? '...' : 'Track'}</span>
            </button>
          </div>
        </form>

        {searched && !matchedOrder && (
          <div className="bg-surface-container-lowest border border-error/30 rounded-xl p-8 text-center flex flex-col items-center gap-2">
            <AlertCircle className="w-8 h-8 text-error" />
            <h2 className="text-headline-sm text-on-surface">Order not found</h2>
            <p className="text-body-sm text-on-surface-variant max-w-md">
              Make sure both the order number (e.g. YS-94821) and the phone number used at checkout match our records.
            </p>
          </div>
        )}

        {matchedOrder && (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-outline-variant">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h2 className="text-headline-md text-primary">{matchedOrder.order_number}</h2>
                  <OrderSourceBadge source={matchedOrder.source} />
                </div>
                <p className="text-xs text-on-surface-variant">
                  Placed on {new Date(matchedOrder.created_at).toLocaleString()}
                </p>
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <OrderStatusBadge status={matchedOrder.status} />
                <WhatsAppStatusBadge status={matchedOrder.whatsapp_confirmation_status} />
              </div>
            </div>

            {matchedOrder.status === 'pending_confirmation' && whatsappRes?.ok && whatsappRes.url && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-2.5">
                  <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-900">
                    This order is still waiting for confirmation on WhatsApp. Tap below to send your confirmation message.
                  </p>
                </div>
                <a
                  href={whatsappRes.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    recordWhatsAppHandoffOpen({
                      orderId: matchedOrder.id,
                      handoffType: 'saved_order',
                      messagePreview: whatsappRes.messageText,
                      notes: 'Opened WhatsApp link from Track Order page.',
                    })
                  }
                  className="bg-whatsapp text-white px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                >
                  <MessageCircle className="w-4 h-4" />
                  Confirm on WhatsApp
                </a>
              </div>
            )}

            {/* Visual Stepper for active non-cancelled/non-returned flow */}
            {matchedOrder.status !== 'cancelled' && matchedOrder.status !== 'returned' && (
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 py-2">
                {PROGRESS_STEPS.map((step, idx) => {
                  const completed = idx <= activeStepIdx;
                  return (
                    <div
                      key={step.status}
                      className={`p-2.5 rounded-lg border text-center text-xs ${
                        completed
                          ? 'bg-secondary/10 border-secondary text-secondary font-semibold'
                          : 'bg-surface-container-low border-outline-variant text-on-surface-variant'
                      }`}
                    >
                      <div className="flex justify-center mb-1">
                        {completed ? (
                          <CheckCircle2 className="w-4 h-4 text-secondary" />
                        ) : (
                          <Package className="w-4 h-4 opacity-40" />
                        )}
                      </div>
                      {step.label}
                    </div>
                  );
                })}
              </div>
            )}

            {matchedOrder.courier_name && (
              <div className="p-4 bg-sky-50 border border-sky-200 rounded-xl flex items-center gap-3 text-sm text-sky-900">
                <Truck className="w-5 h-5 text-sky-700 shrink-0" />
                <div>
                  <span className="font-semibold">Courier: {matchedOrder.courier_name}</span>
                  {matchedOrder.tracking_reference && (
                    <span className="ms-2">· Tracking Ref: {matchedOrder.tracking_reference}</span>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-headline-sm text-on-surface mb-3">Status Timeline</h3>
                <div className="space-y-3 border-s-2 border-outline-variant ps-4">
                  {matchedOrder.status_history
                    .slice()
                    .reverse()
                    .map((h) => (
                      <div key={h.id} className="text-sm">
                        <p className="font-semibold text-on-surface capitalize">
                          {h.to_status.replace(/_/g, ' ')}
                        </p>
                        {h.note && <p className="text-xs text-on-surface-variant">{h.note}</p>}
                        <p className="text-[11px] text-outline mt-0.5">
                          {new Date(h.created_at).toLocaleString()}
                        </p>
                      </div>
                    ))}
                </div>
              </div>

              <div className="bg-surface-container-low rounded-xl p-4 space-y-3 text-sm h-fit">
                <h3 className="font-semibold text-on-surface pb-2 border-b border-outline-variant">
                  Items & Total
                </h3>
                {matchedOrder.items.map((item) => (
                  <div key={item.id} className="flex justify-between gap-2">
                    <span className="text-on-surface-variant">
                      {item.quantity}× {item.product_name_snapshot}
                    </span>
                    <span className="font-semibold">{formatPKR(item.line_total)}</span>
                  </div>
                ))}
                <div className="pt-2 border-t border-outline-variant flex justify-between font-bold text-base">
                  <span>Grand Total</span>
                  <span className="text-primary">{formatPKR(matchedOrder.grand_total)}</span>
                </div>
                <div className="pt-2 text-xs text-on-surface-variant">
                  Delivering to: {matchedOrder.shipping_address}, {matchedOrder.shipping_city}
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <Link to="/help" className="text-xs text-secondary font-semibold hover:underline">
                Need help with this order? Contact Support
              </Link>
            </div>
          </div>
        )}
      </div>
    </StorefrontShell>
  );
};
