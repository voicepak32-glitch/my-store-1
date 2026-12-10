import React, { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Check,
  Lock,
  MapPin,
  Banknote,
  MessageCircle,
  Clock,
  Tag,
  ArrowRight,
} from 'lucide-react';
import { StorefrontShell } from '../../components/layout/StorefrontShell';
import { ResilientImage } from '../../components/common/ResilientImage';
import { OrderStatusBadge } from '../../components/common/Badges';
import { useStore } from '../../context/StoreContext';
import {
  calculateOrderTotals,
  evaluateCoupon,
  validateAndPriceLines,
  type RequestedOrderLine,
} from '../../lib/commerce-rules';
import { formatPKR } from '../../lib/currency';
import { createUuid } from '../../services/supabase.service';
import type { Order, PaymentMethod } from '../../types/database';

const PAKISTAN_CITIES = [
  'Lahore',
  'Karachi',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
  'Sialkot',
  'Gujranwala',
  'Hyderabad',
  'Bahawalpur',
];

export const CheckoutPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const {
    db,
    session,
    currentCustomer,
    clearCart,
    placeOrder,
    recordWhatsAppHandoffOpen,
    showToast,
  } = useStore();

  const directProductId = searchParams.get('product');
  const directVariantId = searchParams.get('variant');
  const directQty = Number(searchParams.get('qty') || 1);
  const initialCoupon = searchParams.get('coupon') || '';

  const defaultAddr = useMemo(() => {
    if (!currentCustomer) return null;
    return (
      db.addresses.find((a) => a.customer_id === currentCustomer.id && a.is_default) ??
      db.addresses.find((a) => a.customer_id === currentCustomer.id) ??
      null
    );
  }, [currentCustomer, db.addresses]);

  const [fullName, setFullName] = useState(
    defaultAddr?.recipient_name || currentCustomer?.full_name || '',
  );
  const [phone, setPhone] = useState(defaultAddr?.phone || currentCustomer?.phone || '');
  const [email, setEmail] = useState(currentCustomer?.email || '');
  const [city, setCity] = useState(defaultAddr?.city || 'Lahore');
  const [area, setArea] = useState(defaultAddr?.area || '');
  const [address, setAddress] = useState(defaultAddr?.address_line || '');
  const [instructions, setInstructions] = useState(defaultAddr?.delivery_instructions || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const formRef = useRef<HTMLFormElement | null>(null);
  const [couponInput, setCouponInput] = useState(initialCoupon);
  const [appliedCoupon, setAppliedCoupon] = useState(initialCoupon);
  const [idempotencyKey] = useState(() => createUuid());
  const [submitting, setSubmitting] = useState(false);
  const [savedOrderResult, setSavedOrderResult] = useState<{
    order: Order;
    whatsappUrl: string | null;
    whatsappMessage: string;
  } | null>(null);

  const requestedLines: RequestedOrderLine[] = useMemo(() => {
    if (directProductId) {
      return [
        {
          productId: directProductId,
          variantId: directVariantId,
          quantity: Number.isFinite(directQty) && directQty > 0 ? Math.floor(directQty) : 1,
        },
      ];
    }
    return session.cart.map((c) => ({
      productId: c.product_id,
      variantId: c.variant_id,
      quantity: c.quantity,
    }));
  }, [directProductId, directVariantId, directQty, session.cart]);

  const validation = useMemo(
    () => validateAndPriceLines(requestedLines, db.products),
    [requestedLines, db.products],
  );

  const totals = useMemo(
    () =>
      calculateOrderTotals({
        lines: validation.lines,
        city,
        couponCode: appliedCoupon,
        coupons: db.coupons,
        shippingZones: db.shippingZones,
        defaultShippingFee: db.settings.default_shipping_fee,
        defaultFreeThreshold: db.settings.free_shipping_threshold,
      }),
    [
      validation.lines,
      city,
      appliedCoupon,
      db.coupons,
      db.shippingZones,
      db.settings.default_shipping_fee,
      db.settings.free_shipping_threshold,
    ],
  );

  const handleApplyCoupon = () => {
    if (!couponInput.trim()) {
      setAppliedCoupon('');
      return;
    }
    const evalRes = evaluateCoupon(couponInput, totals.subtotal, db.coupons);
    if (!evalRes.valid) {
      showToast(evalRes.error || 'Invalid coupon code.', 'error');
      return;
    }
    setAppliedCoupon(couponInput.trim().toUpperCase());
    showToast(`Coupon ${couponInput.trim().toUpperCase()} applied.`, 'success');
  };

  const submitCheckoutOrder = async (source: 'website_checkout' | 'whatsapp_handoff') => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await placeOrder({
        idempotencyKey,
        source,
        customerId: currentCustomer?.id ?? null,
        customerName: fullName,
        customerPhone: phone,
        customerEmail: email || null,
        shippingCity: city,
        shippingArea: area || null,
        shippingAddress: address,
        deliveryInstructions: instructions || null,
        paymentMethod,
        couponCode: appliedCoupon || null,
        lines: requestedLines,
      });

      if (!res.ok || !res.order) {
        showToast(res.error || 'Could not submit order.', 'error');
        return;
      }

      if (!directProductId) {
        clearCart();
      }
      setSavedOrderResult({
        order: res.order,
        whatsappUrl: res.whatsappUrl ?? null,
        whatsappMessage: res.whatsappMessage ?? '',
      });
      showToast(
        source === 'whatsapp_handoff'
          ? `Order ${res.order.order_number} saved — tap Confirm on WhatsApp.`
          : `Order ${res.order.order_number} submitted!`,
        'success',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitCheckoutOrder('website_checkout');
  };

  const handleOrderViaWhatsApp = async () => {
    if (formRef.current && !formRef.current.reportValidity()) {
      return;
    }
    await submitCheckoutOrder('whatsapp_handoff');
  };

  // Saved Order Confirmation View
  if (savedOrderResult) {
    const { order, whatsappUrl, whatsappMessage } = savedOrderResult;
    return (
      <StorefrontShell>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 flex flex-col gap-6">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-outline-variant">
              <div>
                <p className="text-xs uppercase font-bold text-secondary tracking-wider mb-1">
                  Order Submitted
                </p>
                <h1 className="text-headline-lg text-primary">Order {order.order_number}</h1>
              </div>
              <OrderStatusBadge status={order.status} />
            </div>

            {/* Honest WhatsApp Confirmation Notice */}
            <div className="mt-5 p-4 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-semibold text-amber-900 text-sm">
                    Awaiting WhatsApp Confirmation
                  </h2>
                  <p className="text-xs text-amber-800 mt-0.5">
                    Your order is saved with Cash on Delivery, but stays pending until verified with our store team via WhatsApp.
                  </p>
                </div>
              </div>

              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    recordWhatsAppHandoffOpen({
                      orderId: order.id,
                      handoffType: 'saved_order',
                      messagePreview: whatsappMessage,
                      notes: 'Customer clicked Confirm on WhatsApp after checkout.',
                    })
                  }
                  className="bg-whatsapp hover:opacity-90 text-white font-semibold px-4 py-2.5 rounded-lg text-sm inline-flex items-center gap-2 shrink-0"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Confirm on WhatsApp</span>
                </a>
              ) : (
                <span className="text-xs text-error font-medium">
                  Store WhatsApp number not configured.
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
              <div className="bg-surface-container-low rounded-xl p-4 space-y-2 text-sm">
                <h3 className="font-semibold text-on-surface mb-2">Delivery Details</h3>
                <p className="font-medium text-on-surface">{order.customer_name}</p>
                <p className="text-on-surface-variant">{order.customer_phone}</p>
                <p className="text-on-surface-variant">
                  {order.shipping_address}, {order.shipping_area ? `${order.shipping_area}, ` : ''}
                  {order.shipping_city}
                </p>
                <p className="text-xs text-secondary font-medium pt-1">
                  Payment: {order.payment_method === 'cod' ? 'Cash on Delivery (PKR)' : order.payment_method.toUpperCase()}
                </p>
              </div>

              <div className="bg-surface-container-low rounded-xl p-4 space-y-2 text-sm">
                <h3 className="font-semibold text-on-surface mb-2">Order Totals</h3>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Subtotal</span>
                  <span>{formatPKR(order.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Discount</span>
                  <span className="text-secondary">- {formatPKR(order.discount_total)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Delivery Fee</span>
                  <span>{order.shipping_fee === 0 ? 'Free' : formatPKR(order.shipping_fee)}</span>
                </div>
                <div className="flex justify-between font-bold text-base pt-2 border-t border-outline-variant">
                  <span>Grand Total</span>
                  <span className="text-primary">{formatPKR(order.grand_total)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 mt-6 pt-5 border-t border-outline-variant">
              <Link
                to={`/track-order?order=${encodeURIComponent(order.order_number)}&phone=${encodeURIComponent(order.customer_phone)}`}
                className="bg-primary text-white px-5 py-2.5 rounded-lg text-sm font-semibold inline-flex items-center gap-2 hover:bg-primary-container"
              >
                <span>Track Order</span>
                <ArrowRight className="w-4 h-4 rtl-flip" />
              </Link>
              <Link
                to="/"
                className="border border-outline-variant text-on-surface px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-surface-container"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </StorefrontShell>
    );
  }

  return (
    <StorefrontShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Progress Indicator */}
        <div className="mb-8 bg-surface-container-lowest p-5 rounded-xl border border-outline-variant shadow-sm">
          <div className="flex items-center justify-between max-w-2xl mx-auto">
            <div className="flex flex-col items-center gap-1.5">
              <div className="w-9 h-9 rounded-full bg-secondary text-white flex items-center justify-center font-bold">
                <Check className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold text-secondary">Items</span>
            </div>
            <div className="flex-1 h-1 bg-secondary mx-3 rounded" />
            <div className="flex flex-col items-center gap-1.5">
              <div className="w-9 h-9 rounded-full bg-primary text-white flex items-center justify-center font-bold text-sm">
                2
              </div>
              <span className="text-xs font-bold text-primary">Delivery & Payment</span>
            </div>
            <div className="flex-1 h-1 bg-outline-variant mx-3 rounded" />
            <div className="flex flex-col items-center gap-1.5">
              <div className="w-9 h-9 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center font-bold text-sm">
                3
              </div>
              <span className="text-xs font-medium text-on-surface-variant">WhatsApp Confirm</span>
            </div>
          </div>
        </div>

        {!validation.valid ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-10 text-center flex flex-col items-center gap-3">
            <h1 className="text-headline-md text-on-surface">No items ready for checkout</h1>
            <p className="text-body-md text-on-surface-variant">
              {validation.errors.map((e) => e.reason).join(' ')}
            </p>
            <Link
              to="/search"
              className="mt-2 bg-secondary text-white px-5 py-2.5 rounded-lg text-sm font-semibold"
            >
              Browse Catalog
            </Link>
          </div>
        ) : (
          <form ref={formRef} onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Customer & Payment */}
            <div className="lg:col-span-7 space-y-6">
              <section className="bg-surface-container-lowest p-6 sm:p-8 rounded-xl border border-outline-variant shadow-sm space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
                  <h2 className="text-headline-sm text-primary flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-secondary" />
                    Customer & Delivery Information
                  </h2>
                  <span className="text-xs text-on-surface-variant inline-flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-secondary" />
                    Secure Checkout
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-label-md text-on-surface mb-1.5">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Muhammad Ali"
                      className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-secondary"
                    />
                  </div>
                  <div>
                    <label className="block text-label-md text-on-surface mb-1.5">
                      Mobile Number (WhatsApp) *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0300 1234567"
                      className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-secondary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-label-md text-on-surface mb-1.5">
                      Email (Optional)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-secondary"
                    />
                  </div>
                  <div>
                    <label className="block text-label-md text-on-surface mb-1.5">City *</label>
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-secondary"
                    >
                      {PAKISTAN_CITIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                      <option value="Other">Other City</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-label-md text-on-surface mb-1.5">
                      Area / Sector
                    </label>
                    <input
                      type="text"
                      value={area}
                      onChange={(e) => setArea(e.target.value)}
                      placeholder="DHA Phase 5 / Gulberg / G-8"
                      className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-secondary"
                    />
                  </div>
                  <div>
                    <label className="block text-label-md text-on-surface mb-1.5">
                      Delivery Instructions
                    </label>
                    <input
                      type="text"
                      value={instructions}
                      onChange={(e) => setInstructions(e.target.value)}
                      placeholder="Call before arriving..."
                      className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-secondary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-label-md text-on-surface mb-1.5">
                    Complete Street Address *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House / Flat number, Street, Block / Sector, Landmark"
                    className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-secondary"
                  />
                </div>
              </section>

              {/* Payment Method */}
              <section className="bg-surface-container-lowest p-6 sm:p-8 rounded-xl border border-outline-variant shadow-sm space-y-4">
                <h2 className="text-headline-sm text-primary pb-3 border-b border-outline-variant flex items-center gap-2">
                  <Banknote className="w-5 h-5 text-secondary" />
                  Payment Method
                </h2>

                <label className="flex items-start p-4 rounded-xl border-2 border-secondary bg-secondary/5 cursor-pointer">
                  <input
                    type="radio"
                    name="payment_method"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-1 text-secondary focus:ring-secondary h-4 w-4"
                  />
                  <div className="ms-3.5 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-on-surface">Cash on Delivery (COD)</span>
                      <span className="bg-secondary text-white text-[11px] px-2.5 py-0.5 rounded-full font-semibold">
                        Active
                      </span>
                    </div>
                    <p className="text-body-sm text-on-surface-variant mt-1">
                      Pay in cash (PKR) at your doorstep after order verification on WhatsApp.
                    </p>
                  </div>
                </label>
              </section>
            </div>

            {/* Right Column: Order Summary */}
            <aside className="lg:col-span-5 bg-surface-container-lowest p-6 sm:p-8 rounded-xl border border-outline-variant shadow-sm space-y-5 sticky top-24">
              <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
                <h2 className="text-headline-sm text-primary">Order Summary</h2>
                <span className="text-xs text-on-surface-variant">
                  {validation.lines.reduce((s, l) => s + l.quantity, 0)} item(s)
                </span>
              </div>

              <div className="space-y-3 max-h-64 overflow-y-auto pe-1">
                {validation.lines.map((line) => {
                  const img =
                    line.product.images.find((im) => im.is_primary)?.storage_path ??
                    line.product.images[0]?.storage_path ??
                    null;
                  return (
                    <div
                      key={`${line.product.id}-${line.variant?.id ?? 'base'}`}
                      className="flex items-center gap-3"
                    >
                      <div className="w-14 h-14 rounded-lg bg-surface-container border border-outline-variant overflow-hidden shrink-0">
                        <ResilientImage
                          src={img}
                          alt={line.product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-semibold text-on-surface line-clamp-1">
                          {line.product.name}
                        </h4>
                        <p className="text-xs text-on-surface-variant">
                          Qty: {line.quantity}
                          {line.variant ? ` · ${line.variant.label}` : ''}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-primary">
                        {formatPKR(line.lineTotal)}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Coupon Box */}
              <div className="pt-3 border-t border-outline-variant">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 absolute start-3 top-2.5 text-outline" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Coupon code (WELCOME10)"
                      className="w-full bg-surface-container-low border border-outline-variant rounded-lg ps-8 pe-3 py-2 text-xs uppercase"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-3.5 py-2 bg-surface-container hover:bg-surface-variant border border-outline-variant rounded-lg text-xs font-semibold"
                  >
                    Apply
                  </button>
                </div>
              </div>

              {/* Breakdown */}
              <div className="pt-3 border-t border-outline-variant space-y-2.5 text-sm">
                <div className="flex justify-between text-on-surface-variant">
                  <span>Subtotal</span>
                  <span className="font-medium text-on-surface">{formatPKR(totals.subtotal)}</span>
                </div>
                <div className="flex justify-between text-secondary">
                  <span>Discount</span>
                  <span className="font-medium">- {formatPKR(totals.discountTotal)}</span>
                </div>
                <div className="flex justify-between text-on-surface-variant">
                  <span>Delivery ({city})</span>
                  <span className="font-medium text-on-surface">
                    {totals.shippingFee === 0 ? 'Free' : formatPKR(totals.shippingFee)}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-outline-variant flex items-center justify-between">
                <span className="text-base font-bold text-primary">Order Total</span>
                <span className="text-2xl font-extrabold text-primary">
                  {formatPKR(totals.grandTotal)}
                </span>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-primary hover:bg-primary-container disabled:opacity-60 text-white font-bold py-3.5 px-6 rounded-lg shadow-md transition-colors text-base"
                >
                  {submitting ? 'Submitting Order...' : 'Place Order'}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleOrderViaWhatsApp}
                  className="w-full bg-whatsapp hover:opacity-90 disabled:opacity-60 text-white font-bold py-3.5 px-6 rounded-lg shadow-sm transition-opacity text-sm inline-flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Order on WhatsApp</span>
                </button>
              </div>

              <p className="text-xs text-center text-on-surface-variant">
                Both options save your order reference with Pending Confirmation status and generate your pre-filled WhatsApp message.
              </p>
            </aside>
          </form>
        )}
      </div>
    </StorefrontShell>
  );
};
