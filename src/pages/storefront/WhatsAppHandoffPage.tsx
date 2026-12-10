import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  MessageCircle,
  Send,
  Copy,
  Clock,
  Info,
  Receipt,
  Store,
} from 'lucide-react';
import { StorefrontShell } from '../../components/layout/StorefrontShell';
import { ResilientImage } from '../../components/common/ResilientImage';
import { useStore } from '../../context/StoreContext';
import {
  buildWhatsAppLink,
  buildWhatsAppOrderMessage,
  calculateOrderTotals,
  validateAndPriceLines,
} from '../../lib/commerce-rules';
import { formatPKR } from '../../lib/currency';
import { createUuid } from '../../services/supabase.service';

export const WhatsAppHandoffPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const orderIdParam = searchParams.get('orderId');
  const couponParam = searchParams.get('coupon') || '';

  const {
    db,
    session,
    currentCustomer,
    placeOrder,
    clearCart,
    recordWhatsAppHandoffOpen,
    showToast,
  } = useStore();

  const [createdOrderId, setCreatedOrderId] = useState<string | null>(orderIdParam);
  const [name, setName] = useState(currentCustomer?.full_name || '');
  const [phone, setPhone] = useState(currentCustomer?.phone || '');
  const [city, setCity] = useState('Lahore');
  const [address, setAddress] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey] = useState(() => createUuid());

  const savedOrder = useMemo(
    () => (createdOrderId ? db.orders.find((o) => o.id === createdOrderId) ?? null : null),
    [createdOrderId, db.orders],
  );

  const cartRequestedLines = useMemo(
    () =>
      session.cart.map((c) => ({
        productId: c.product_id,
        variantId: c.variant_id,
        quantity: c.quantity,
      })),
    [session.cart],
  );

  const cartValidation = useMemo(
    () => validateAndPriceLines(cartRequestedLines, db.products),
    [cartRequestedLines, db.products],
  );

  const cartTotals = useMemo(
    () =>
      calculateOrderTotals({
        lines: cartValidation.lines,
        city,
        couponCode: couponParam,
        coupons: db.coupons,
        shippingZones: db.shippingZones,
        defaultShippingFee: db.settings.default_shipping_fee,
        defaultFreeThreshold: db.settings.free_shipping_threshold,
      }),
    [
      cartValidation.lines,
      city,
      couponParam,
      db.coupons,
      db.shippingZones,
      db.settings.default_shipping_fee,
      db.settings.free_shipping_threshold,
    ],
  );

  const handleSaveAndPrepareHandoff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await placeOrder({
        idempotencyKey,
        source: 'whatsapp_handoff',
        customerId: currentCustomer?.id ?? null,
        customerName: name,
        customerPhone: phone,
        shippingCity: city,
        shippingAddress: address,
        paymentMethod: 'cod',
        couponCode: couponParam || null,
        lines: cartRequestedLines,
      });

      if (!res.ok || !res.order) {
        showToast(res.error || 'Unable to prepare WhatsApp order.', 'error');
        return;
      }

      clearCart();
      setCreatedOrderId(res.order.id);
      showToast(`Order ${res.order.order_number} saved and ready for WhatsApp handoff.`, 'success');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappDetails = useMemo(() => {
    if (!savedOrder) return null;
    const msg = buildWhatsAppOrderMessage({
      storeName: db.settings.store_name,
      orderNumber: savedOrder.order_number,
      customerName: savedOrder.customer_name,
      customerPhone: savedOrder.customer_phone,
      city: savedOrder.shipping_city,
      address: savedOrder.shipping_address,
      itemsSummary: savedOrder.items.map((it) => ({
        name: it.product_name_snapshot,
        productIdOrSku: it.sku_snapshot || it.product_id,
        variant: Object.values(it.variant_snapshot).join(', ') || undefined,
        quantity: it.quantity,
        unitPrice: it.unit_price,
        lineTotal: it.line_total,
      })),
      grandTotal: savedOrder.grand_total,
      paymentMethodLabel: 'Cash on Delivery (PKR)',
    });
    const link = buildWhatsAppLink(db.settings.whatsapp_number, msg);
    return { msg, link };
  }, [savedOrder, db.settings.store_name, db.settings.whatsapp_number]);

  const handleCopyDetails = async () => {
    if (!whatsappDetails?.msg) return;
    try {
      await navigator.clipboard.writeText(whatsappDetails.msg);
      showToast('Order summary copied to clipboard.', 'success');
    } catch {
      showToast('Could not access clipboard in this browser.', 'error');
    }
  };

  return (
    <StorefrontShell>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        {!savedOrder ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 sm:p-8 shadow-sm">
            <h1 className="text-headline-lg text-primary mb-2">Prepare WhatsApp Order Handoff</h1>
            <p className="text-body-md text-on-surface-variant mb-6">
              Enter your delivery contact details so we can assign a reference number before opening WhatsApp.
            </p>

            {!cartValidation.valid ? (
              <div className="p-6 bg-surface-container-low rounded-xl text-center">
                <p className="text-body-md text-on-surface-variant mb-4">
                  Your cart is currently empty. Add items before creating a WhatsApp order handoff.
                </p>
                <Link
                  to="/search"
                  className="bg-secondary text-white px-5 py-2.5 rounded-lg text-sm font-semibold inline-block"
                >
                  Browse Products
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSaveAndPrepareHandoff} className="grid grid-cols-1 md:grid-cols-12 gap-6">
                <div className="md:col-span-7 space-y-4">
                  <div>
                    <label className="block text-label-md mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Muhammad Ali"
                      className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-label-md mb-1">WhatsApp Phone *</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0300 1234567"
                      className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-label-md mb-1">City *</label>
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm"
                    >
                      {['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar'].map(
                        (c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ),
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-label-md mb-1">Street Address *</label>
                    <textarea
                      rows={3}
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="House / Street / Area"
                      className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-whatsapp hover:opacity-90 disabled:opacity-60 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2"
                  >
                    <MessageCircle className="w-5 h-5" />
                    <span>{submitting ? 'Saving Order...' : 'Save Order & Generate WhatsApp Link'}</span>
                  </button>
                </div>

                <div className="md:col-span-5 bg-surface-container-low rounded-xl p-5 space-y-3 h-fit">
                  <h2 className="font-headline-sm text-primary pb-2 border-b border-outline-variant">
                    Cart Summary
                  </h2>
                  {cartValidation.lines.map((l) => (
                    <div key={`${l.product.id}-${l.variant?.id ?? 'b'}`} className="flex justify-between text-sm gap-2">
                      <span className="truncate">
                        {l.quantity}× {l.product.name}
                      </span>
                      <span className="font-semibold shrink-0">{formatPKR(l.lineTotal)}</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-outline-variant text-sm space-y-1">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>{formatPKR(cartTotals.subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Delivery</span>
                      <span>{cartTotals.shippingFee === 0 ? 'Free' : formatPKR(cartTotals.shippingFee)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-base pt-1">
                      <span>Total</span>
                      <span className="text-primary">{formatPKR(cartTotals.grandTotal)}</span>
                    </div>
                  </div>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-headline-lg text-primary">Your order details are ready</h1>
                <p className="text-body-lg text-on-surface-variant">
                  Complete your order handover via WhatsApp.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 bg-amber-100 text-amber-800 border border-amber-200 font-label-md px-4 py-2 rounded-full w-fit">
                <Clock className="w-4 h-4" />
                Awaiting WhatsApp Confirmation
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 bg-surface-container-lowest rounded-xl p-6 sm:p-8 border border-outline-variant flex flex-col justify-between shadow-sm">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-whatsapp/20 flex items-center justify-center text-whatsapp">
                      <MessageCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-headline-sm text-primary">WhatsApp Hand-off</h2>
                      <p className="text-body-sm text-on-surface-variant">
                        Ref: #{savedOrder.order_number}
                      </p>
                    </div>
                  </div>
                  <p className="text-body-md text-on-surface mb-6">
                    Clicking the button below opens WhatsApp with your complete PKR order message pre-loaded.{' '}
                    <strong className="text-primary">You must press Send inside WhatsApp</strong> to deliver the message to our team.
                  </p>
                </div>

                <div>
                  {whatsappDetails?.link.ok && whatsappDetails.link.url ? (
                    <a
                      href={whatsappDetails.link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() =>
                        recordWhatsAppHandoffOpen({
                          orderId: savedOrder.id,
                          handoffType: 'saved_order',
                          messagePreview: whatsappDetails.msg,
                          notes: 'Opened WhatsApp handoff link from handoff screen.',
                        })
                      }
                      className="w-full bg-whatsapp hover:opacity-90 text-white font-semibold py-4 px-6 rounded-lg flex items-center justify-center gap-2 transition-opacity shadow-md"
                    >
                      <Send className="w-5 h-5" />
                      <span>Open WhatsApp & Send Message</span>
                    </a>
                  ) : (
                    <div className="p-3 bg-error-container text-on-error-container rounded-lg text-sm">
                      {whatsappDetails?.link.reason || 'Store WhatsApp number not configured.'}
                    </div>
                  )}

                  <div className="mt-4 p-4 bg-error-container/40 rounded-lg border border-error/20 flex items-start gap-2.5">
                    <Info className="w-4 h-4 text-error shrink-0 mt-0.5" />
                    <p className="text-body-sm text-on-error-container font-medium">
                      Your order is not confirmed until our store team replies and marks it Confirmed.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant flex flex-col justify-between shadow-sm">
                <div>
                  <h3 className="text-headline-sm text-primary pb-2 mb-4 border-b border-outline-variant">
                    Order Summary
                  </h3>
                  <div className="space-y-2 text-sm mb-4">
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant">Subtotal</span>
                      <span className="font-medium">{formatPKR(savedOrder.subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant">Discount</span>
                      <span className="font-medium text-secondary">
                        - {formatPKR(savedOrder.discount_total)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-on-surface-variant">Delivery Fee</span>
                      <span className="font-medium">
                        {savedOrder.shipping_fee === 0 ? 'Free' : formatPKR(savedOrder.shipping_fee)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-outline-variant pt-4">
                  <div className="flex justify-between items-center mb-3">
                    <span className="font-bold text-primary">Order Total</span>
                    <span className="text-headline-md text-primary font-bold">
                      {formatPKR(savedOrder.grand_total)}
                    </span>
                  </div>
                  <div className="text-xs text-on-surface-variant bg-surface-container-low p-2.5 rounded">
                    Payment: <strong className="text-on-surface">Cash on Delivery</strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant shadow-sm">
                <h3 className="text-headline-sm text-primary pb-2 mb-4 border-b border-outline-variant">
                  Order Items
                </h3>
                <div className="space-y-3">
                  {savedOrder.items.map((item) => (
                    <div key={item.id} className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-lg border border-outline-variant overflow-hidden shrink-0">
                        <ResilientImage
                          src={item.image_snapshot}
                          alt={item.product_name_snapshot}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium text-on-surface truncate">
                          {item.product_name_snapshot}
                        </h4>
                        <p className="text-xs text-on-surface-variant">
                          Qty: {item.quantity} × {formatPKR(item.unit_price)}
                        </p>
                      </div>
                      <span className="font-semibold text-primary text-sm">
                        {formatPKR(item.line_total)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant shadow-sm flex flex-col justify-between">
                <div className="space-y-3 text-sm">
                  <h3 className="text-headline-sm text-primary pb-2 border-b border-outline-variant">
                    Customer & Delivery Info
                  </h3>
                  <div>
                    <span className="text-xs text-on-surface-variant block">Customer Contact</span>
                    <span className="font-medium">
                      {savedOrder.customer_name} ({savedOrder.customer_phone})
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-on-surface-variant block">Delivery Address</span>
                    <span className="font-medium">
                      {savedOrder.shipping_address}, {savedOrder.shipping_city}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleCopyDetails}
                  className="mt-5 w-full bg-surface-container hover:bg-surface-container-high text-primary font-label-md py-2.5 px-4 rounded-lg border border-outline-variant flex items-center justify-center gap-2"
                >
                  <Copy className="w-4 h-4" />
                  <span>Copy Order Details</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-4 border-t border-outline-variant">
              <Link
                to={`/track-order?order=${encodeURIComponent(savedOrder.order_number)}&phone=${encodeURIComponent(savedOrder.customer_phone)}`}
                className="text-primary hover:text-secondary font-label-md py-2 px-4 flex items-center gap-1.5"
              >
                <Receipt className="w-4 h-4" />
                <span>View Order Status</span>
              </Link>
              <span className="text-outline-variant">•</span>
              <Link
                to="/"
                className="text-primary hover:text-secondary font-label-md py-2 px-4 flex items-center gap-1.5"
              >
                <Store className="w-4 h-4" />
                <span>Back to Store</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </StorefrontShell>
  );
};
