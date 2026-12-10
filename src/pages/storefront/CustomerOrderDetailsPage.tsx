import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronRight,
  Printer,
  RotateCcw,
  Clock,
  MessageCircle,
  HelpCircle,
} from 'lucide-react';
import { StorefrontShell } from '../../components/layout/StorefrontShell';
import { OrderSourceBadge, OrderStatusBadge } from '../../components/common/Badges';
import { ResilientImage } from '../../components/common/ResilientImage';
import { useStore } from '../../context/StoreContext';
import { buildWhatsAppLink, buildWhatsAppOrderMessage } from '../../lib/commerce-rules';
import { formatPKR } from '../../lib/currency';

export const CustomerOrderDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { db, addToCart, recordWhatsAppHandoffOpen, showToast } = useStore();

  const order = db.orders.find((o) => o.id === id || o.order_number === id) ?? null;

  if (!order) {
    return (
      <StorefrontShell>
        <div className="max-w-3xl mx-auto px-4 py-16 text-center">
          <h1 className="text-headline-md text-on-surface mb-2">Order not found</h1>
          <Link to="/track-order" className="text-secondary font-semibold hover:underline">
            Look up an order on Track Order
          </Link>
        </div>
      </StorefrontShell>
    );
  }

  const whatsappRes = buildWhatsAppLink(
    db.settings.whatsapp_number,
    buildWhatsAppOrderMessage({
      storeName: db.settings.store_name,
      orderNumber: order.order_number,
      customerName: order.customer_name,
      customerPhone: order.customer_phone,
      city: order.shipping_city,
      address: order.shipping_address,
      itemsSummary: order.items.map((it) => ({
        name: it.product_name_snapshot,
        variant: Object.values(it.variant_snapshot).join(', ') || undefined,
        quantity: it.quantity,
        lineTotal: it.line_total,
      })),
      grandTotal: order.grand_total,
      paymentMethodLabel: 'Cash on Delivery (PKR)',
    }),
  );

  const handleReorder = () => {
    let added = 0;
    for (const item of order.items) {
      if (item.product_id) {
        addToCart(item.product_id, item.variant_id, item.quantity);
        added += 1;
      }
    }
    if (added > 0) {
      navigate('/cart');
    } else {
      showToast('Original products are no longer available in catalog.', 'error');
    }
  };

  return (
    <StorefrontShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <nav className="flex items-center gap-1.5 text-xs text-on-surface-variant no-print">
          <Link to="/" className="hover:text-primary">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 rtl-flip" />
          <Link to="/account/dashboard" className="hover:text-primary">
            Account
          </Link>
          <ChevronRight className="w-3.5 h-3.5 rtl-flip" />
          <span className="font-semibold text-on-surface">{order.order_number}</span>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-headline-lg text-primary">Order {order.order_number}</h1>
              <OrderSourceBadge source={order.source} />
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="text-body-sm text-secondary mt-1">
              Placed on {new Date(order.created_at).toLocaleString()}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-surface-container text-sm font-medium inline-flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Download Invoice</span>
            </button>
            <button
              type="button"
              onClick={handleReorder}
              className="px-4 py-2 rounded-lg bg-secondary hover:bg-[#00553e] text-white text-sm font-semibold inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reorder Items</span>
            </button>
          </div>
        </div>

        {order.status === 'pending_confirmation' && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-semibold text-amber-900 text-sm">
                  Awaiting WhatsApp Confirmation
                </h2>
                <p className="text-xs text-amber-800 mt-0.5">
                  Your order was successfully submitted. Our store team still needs to confirm your details via WhatsApp before processing.
                </p>
              </div>
            </div>
            {whatsappRes.ok && whatsappRes.url && (
              <a
                href={whatsappRes.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  recordWhatsAppHandoffOpen({
                    orderId: order.id,
                    handoffType: 'saved_order',
                    messagePreview: whatsappRes.messageText,
                    notes: 'Customer clicked Continue on WhatsApp from Order Details.',
                  })
                }
                className="bg-whatsapp text-white font-semibold px-4 py-2.5 rounded-lg text-sm inline-flex items-center gap-2 shrink-0"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Continue on WhatsApp</span>
              </a>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6">
              <h2 className="text-headline-sm text-on-surface mb-4">Order Status Timeline</h2>
              <div className="space-y-4 border-s-2 border-outline-variant ps-4">
                {order.status_history
                  .slice()
                  .reverse()
                  .map((h) => (
                    <div key={h.id}>
                      <p className="font-semibold text-sm text-primary capitalize">
                        {h.to_status.replace(/_/g, ' ')}
                      </p>
                      {h.note && <p className="text-xs text-secondary mt-0.5">{h.note}</p>}
                      <p className="text-xs text-on-surface-variant mt-0.5">
                        {new Date(h.created_at).toLocaleString()}
                      </p>
                    </div>
                  ))}
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6">
              <h2 className="text-headline-sm text-on-surface mb-4">
                Order Items ({order.items.length})
              </h2>
              <div className="divide-y divide-outline-variant">
                {order.items.map((item) => (
                  <div key={item.id} className="py-3.5 flex items-center gap-4">
                    <div className="w-16 h-16 rounded-lg border border-outline-variant overflow-hidden shrink-0">
                      <ResilientImage
                        src={item.image_snapshot}
                        alt={item.product_name_snapshot}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-on-surface truncate">
                        {item.product_name_snapshot}
                      </p>
                      <p className="text-xs text-secondary">
                        {Object.values(item.variant_snapshot).join(', ') || 'Standard'} · Qty: {item.quantity}
                      </p>
                    </div>
                    <span className="font-bold text-primary">{formatPKR(item.line_total)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-3 text-sm">
              <h2 className="text-headline-sm text-on-surface pb-2 border-b border-outline-variant">
                Payment & Delivery
              </h2>
              <div className="flex justify-between">
                <span className="text-secondary">Payment Method</span>
                <span className="font-semibold">
                  {order.payment_method === 'cod' ? 'Cash on Delivery' : order.payment_method.toUpperCase()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary">Payment Status</span>
                <span className="font-semibold capitalize">{order.payment_status}</span>
              </div>
              <div className="pt-2 border-t border-outline-variant/60">
                <p className="font-semibold text-on-surface mb-1">Delivery Address</p>
                <p className="text-xs text-secondary">{order.customer_name}</p>
                <p className="text-xs text-secondary">{order.shipping_address}</p>
                <p className="text-xs text-secondary">{order.shipping_city}, Pakistan</p>
                <p className="text-xs text-secondary">Phone: {order.customer_phone}</p>
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 space-y-2.5 text-sm">
              <h2 className="text-headline-sm text-on-surface pb-2 border-b border-outline-variant">
                Order Summary
              </h2>
              <div className="flex justify-between text-secondary">
                <span>Subtotal</span>
                <span>{formatPKR(order.subtotal)}</span>
              </div>
              <div className="flex justify-between text-secondary">
                <span>Discount</span>
                <span>- {formatPKR(order.discount_total)}</span>
              </div>
              <div className="flex justify-between text-secondary">
                <span>Shipping</span>
                <span>{order.shipping_fee === 0 ? 'Free' : formatPKR(order.shipping_fee)}</span>
              </div>
              <div className="pt-2 border-t border-outline-variant flex justify-between font-bold text-base">
                <span>Total</span>
                <span className="text-primary">{formatPKR(order.grand_total)}</span>
              </div>
            </div>

            <Link
              to="/help"
              className="block bg-surface-container-lowest border border-outline-variant rounded-xl p-4 text-center hover:bg-surface-container-low transition-colors no-print"
            >
              <p className="text-xs text-secondary mb-1">Need assistance with your order?</p>
              <span className="text-sm font-semibold text-on-surface inline-flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4" />
                Visit Help Center & FAQs
              </span>
            </Link>
          </div>
        </div>
      </div>
    </StorefrontShell>
  );
};
