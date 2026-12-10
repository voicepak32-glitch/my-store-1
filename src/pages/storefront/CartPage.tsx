import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Trash2,
  Heart,
  Minus,
  Plus,
  Lock,
  MessageCircle,
  ArrowLeft,
  Tag,
} from 'lucide-react';
import { StorefrontShell } from '../../components/layout/StorefrontShell';
import { ResilientImage } from '../../components/common/ResilientImage';
import { useStore } from '../../context/StoreContext';
import { evaluateCoupon } from '../../lib/commerce-rules';
import { formatPKR } from '../../lib/currency';

export const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    db,
    session,
    t,
    updateCartQuantity,
    removeFromCart,
    toggleWishlist,
    isWishlisted,
    buildCartWhatsAppUrl,
    recordWhatsAppHandoffOpen,
    showToast,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string>('');

  const cartLines = useMemo(() => {
    return session.cart
      .map((entry) => {
        const product = db.products.find((p) => p.id === entry.product_id);
        if (!product) return null;
        const variant = entry.variant_id
          ? product.variants.find((v) => v.id === entry.variant_id) ?? null
          : null;
        const unitPrice = Math.max(0, product.price + (variant?.price_adjustment ?? 0));
        const image =
          product.images.find((im) => im.is_primary)?.storage_path ??
          product.images[0]?.storage_path ??
          null;
        return {
          entry,
          product,
          variant,
          unitPrice,
          lineTotal: unitPrice * entry.quantity,
          image,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [session.cart, db.products]);

  const subtotal = cartLines.reduce((s, l) => s + l.lineTotal, 0);
  const couponEval = evaluateCoupon(appliedCoupon, subtotal, db.coupons);
  const discount = couponEval.valid ? couponEval.discountAmount : 0;
  const estimatedTotal = Math.max(0, subtotal - discount);

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) {
      setAppliedCoupon('');
      return;
    }
    const check = evaluateCoupon(couponInput, subtotal, db.coupons);
    if (!check.valid) {
      showToast(check.error || 'Coupon cannot be applied.', 'error');
      return;
    }
    setAppliedCoupon(couponInput.trim().toUpperCase());
    showToast(`Coupon ${couponInput.trim().toUpperCase()} applied!`, 'success');
  };

  const couponQuery = appliedCoupon ? `?coupon=${encodeURIComponent(appliedCoupon)}` : '';
  const directCartWhatsApp = useMemo(
    () => buildCartWhatsAppUrl({ discountTotal: discount }),
    [buildCartWhatsAppUrl, discount],
  );

  return (
    <StorefrontShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <h1 className="text-headline-lg text-on-surface">{t.shoppingCart}</h1>
          <p className="text-body-md text-on-surface-variant mt-1">
            Review your items before proceeding to checkout or ordering via WhatsApp.
          </p>
        </div>

        {cartLines.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-12 text-center flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center text-outline">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h2 className="text-headline-sm text-on-surface">{t.emptyCartTitle}</h2>
            <p className="text-body-md text-on-surface-variant max-w-md">{t.emptyCartDesc}</p>
            <Link
              to="/search"
              className="bg-secondary hover:bg-[#00553e] text-white px-6 py-2.5 rounded-lg font-label-md transition-colors"
            >
              {t.continueShopping}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Cart Item List */}
            <div className="lg:col-span-8 flex flex-col gap-4">
              {cartLines.map(({ entry, product, variant, unitPrice, lineTotal, image }) => (
                <div
                  key={entry.id}
                  className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <Link
                      to={`/product/${product.slug}`}
                      className="w-20 h-20 rounded-lg bg-surface-container border border-outline-variant overflow-hidden shrink-0"
                    >
                      <ResilientImage src={image} alt={product.name} className="w-full h-full object-cover" />
                    </Link>
                    <div className="min-w-0">
                      <Link
                        to={`/product/${product.slug}`}
                        className="font-headline-sm text-on-surface hover:text-secondary line-clamp-1"
                      >
                        {product.name}
                      </Link>
                      {variant && (
                        <p className="text-body-sm text-on-surface-variant mt-0.5">
                          Variant: {variant.label}
                        </p>
                      )}
                      <p className="font-bold text-primary mt-1">{formatPKR(unitPrice)}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="flex items-center border border-outline-variant rounded-lg bg-surface-container-low">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(entry.id, entry.quantity - 1)}
                        className="p-2 hover:bg-surface-container"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-sm font-bold">{entry.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(entry.id, entry.quantity + 1)}
                        className="p-2 hover:bg-surface-container"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <span className="font-bold text-on-surface min-w-[96px] text-end">
                      {formatPKR(lineTotal)}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => toggleWishlist(product.id)}
                        aria-label="Save to wishlist"
                        className={`p-2 rounded-lg hover:bg-surface-container ${
                          isWishlisted(product.id) ? 'text-error' : 'text-on-surface-variant'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${isWishlisted(product.id) ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(entry.id)}
                        aria-label="Remove item"
                        className="p-2 rounded-lg text-error hover:bg-error-container/30"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              <Link
                to="/search"
                className="inline-flex items-center gap-1.5 text-secondary font-label-md hover:underline mt-2 w-fit"
              >
                <ArrowLeft className="w-4 h-4 rtl-flip" />
                <span>{t.continueShopping}</span>
              </Link>
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-4 bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-5 sticky top-24">
              <h2 className="text-headline-md text-on-surface pb-3 border-b border-outline-variant">
                {t.orderSummary}
              </h2>

              <div className="space-y-2.5 text-body-md">
                <div className="flex justify-between text-on-surface-variant">
                  <span>{t.subtotal}</span>
                  <span className="font-semibold text-on-surface">{formatPKR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-on-surface-variant">
                  <span>{t.shipping}</span>
                  <span className="text-secondary text-xs font-medium">
                    {subtotal >= db.settings.free_shipping_threshold
                      ? 'Free Delivery Eligible'
                      : 'Calculated by city'}
                  </span>
                </div>
                <div className="flex justify-between text-on-surface-variant">
                  <span>{t.discount}</span>
                  <span className={discount > 0 ? 'text-secondary font-semibold' : ''}>
                    - {formatPKR(discount)}
                  </span>
                </div>
              </div>

              <form onSubmit={handleApplyCoupon} className="pt-2 border-t border-outline-variant/60">
                <label className="text-xs font-medium text-on-surface-variant flex items-center gap-1 mb-1.5">
                  <Tag className="w-3.5 h-3.5" />
                  Coupon Code (e.g. WELCOME10, EID500)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder={t.enterCoupon}
                    className="flex-1 bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm uppercase focus:outline-none focus:border-primary"
                  />
                  <button
                    type="submit"
                    className="bg-primary hover:bg-primary-container text-white px-4 py-2 rounded-lg text-sm font-medium"
                  >
                    {t.apply}
                  </button>
                </div>
                {appliedCoupon && couponEval.valid && (
                  <p className="text-xs text-secondary font-medium mt-1.5">
                    Promo {appliedCoupon} applied (-{formatPKR(discount)})
                  </p>
                )}
              </form>

              <div className="pt-4 border-t border-outline-variant flex items-center justify-between">
                <span className="text-body-lg font-bold text-on-surface">{t.estimatedTotal}</span>
                <span className="text-headline-md font-extrabold text-primary">
                  {formatPKR(estimatedTotal)}
                </span>
              </div>

              <div className="flex flex-col gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigate(`/checkout${couponQuery}`)}
                  className="w-full bg-secondary hover:bg-[#00553e] text-white font-semibold py-3.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
                >
                  <Lock className="w-4 h-4" />
                  <span>{t.proceedToCheckout}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/order/whatsapp-handoff${couponQuery}`)}
                  className="w-full bg-whatsapp hover:opacity-90 text-white font-semibold py-3.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-opacity"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t.orderViaWhatsApp}</span>
                </button>
                {directCartWhatsApp.ok && directCartWhatsApp.url && (
                  <a
                    href={directCartWhatsApp.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      recordWhatsAppHandoffOpen({
                        handoffType: 'cart',
                        messagePreview: directCartWhatsApp.messageText,
                        notes: 'Opened direct multi-item cart WhatsApp link.',
                      })
                    }
                    className="w-full border border-whatsapp text-whatsapp hover:bg-whatsapp/10 font-semibold py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 text-xs transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Send Cart Directly on WhatsApp</span>
                  </a>
                )}
              </div>

              <p className="text-xs text-center text-on-surface-variant">
                Cash on Delivery & manual WhatsApp order verification available nationwide.
              </p>
            </aside>
          </div>
        )}
      </div>
    </StorefrontShell>
  );
};
