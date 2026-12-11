import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingCart, Star, ArrowLeftRight, MessageCircle } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { calculateDiscountPercent, formatPKR } from '../../lib/currency';
import type { Product } from '../../types/database';
import { ResilientImage } from './ResilientImage';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const navigate = useNavigate();
  const {
    db,
    language,
    t,
    addToCart,
    toggleWishlist,
    isWishlisted,
    toggleCompare,
    isCompared,
    buildProductWhatsAppUrl,
    recordWhatsAppHandoffOpen,
    showToast,
  } = useStore();

  const category = db.categories.find((c) => c.id === product.category_id);
  const primaryImage =
    product.images.find((im) => im.is_primary)?.storage_path ?? product.images[0]?.storage_path ?? null;
  const firstActiveVariant = product.variants.find((v) => v.is_active) ?? null;
  const availableStock = firstActiveVariant ? firstActiveVariant.stock_quantity : product.stock_quantity;
  const isOut = product.track_inventory && availableStock <= 0;
  const isLow = product.track_inventory && !isOut && availableStock <= product.low_stock_threshold;
  const discountPct = calculateDiscountPercent(product.price, product.compare_at_price);
  const wishlisted = isWishlisted(product.id);
  const compared = isCompared(product.id);

  const displayName = language === 'ur' && product.name_ur ? product.name_ur : product.name;
  const displayCat =
    language === 'ur' && category?.name_ur ? category.name_ur : category?.name || 'General';

  const effectivePrice = Math.max(
    0,
    product.price + (firstActiveVariant?.price_adjustment ?? 0),
  );
  const whatsappResult = buildProductWhatsAppUrl(
    product,
    firstActiveVariant?.label ?? null,
    1,
    effectivePrice,
  );

  const handleOrderNow = () => {
    const params = new URLSearchParams({
      product: product.id,
      qty: '1',
    });
    if (firstActiveVariant) {
      params.set('variant', firstActiveVariant.id);
    }
    navigate(`/checkout?${params.toString()}`);
  };

  const handleWhatsAppClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!whatsappResult.ok || !whatsappResult.url) {
      e.preventDefault();
      showToast(whatsappResult.reason || 'WhatsApp ordering is unavailable.', 'error');
      return;
    }
    recordWhatsAppHandoffOpen({
      productId: product.id,
      handoffType: 'product',
      messagePreview: whatsappResult.messageText,
      notes: `Product Card WhatsApp inquiry (${firstActiveVariant?.label || 'Default'})`,
    });
  };

  return (
    <div className="store-product-card bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden flex flex-col justify-between hover:shadow-lg transition-all duration-200 group">
      <div className="relative h-56 bg-surface-container overflow-hidden">
        {discountPct ? (
          <span className="absolute top-3 start-3 bg-error text-on-error px-2.5 py-0.5 rounded text-[11px] font-bold z-10">
            {discountPct}% OFF
          </span>
        ) : product.badge_text ? (
          <span className="absolute top-3 start-3 bg-secondary text-on-secondary px-2.5 py-0.5 rounded text-[11px] font-bold z-10">
            {product.badge_text}
          </span>
        ) : null}

        <div className="absolute top-3 end-3 flex flex-col gap-1.5 z-10">
          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`p-1.5 rounded-full border transition-colors ${
              wishlisted
                ? 'bg-error text-white border-error'
                : 'bg-surface/90 text-on-surface border-outline-variant/60 hover:bg-surface'
            }`}
          >
            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => toggleCompare(product.id)}
            aria-label={compared ? 'Remove from compare' : 'Compare product'}
            title={compared ? 'In comparison' : 'Compare'}
            className={`p-1.5 rounded-full border transition-colors ${
              compared
                ? 'bg-primary text-white border-primary'
                : 'bg-surface/90 text-on-surface border-outline-variant/60 hover:bg-surface'
            }`}
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
        </div>

        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <ResilientImage
            src={primaryImage}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </Link>
      </div>

      <div className="p-4 flex flex-col gap-2.5 flex-1 justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-body-sm text-on-surface-variant">{displayCat}</span>
            {isOut ? (
              <span className="text-[11px] font-semibold text-error">{t.outOfStock}</span>
            ) : isLow ? (
              <span className="text-[11px] font-semibold text-amber-700">{t.lowStock}</span>
            ) : (
              <span className="text-[11px] font-medium text-secondary">{t.inStock}</span>
            )}
          </div>

          <Link
            to={`/product/${product.slug}`}
            className="font-headline-sm text-on-surface hover:text-secondary transition-colors line-clamp-2 block"
          >
            {displayName}
          </Link>

          <div className="flex items-center gap-1 text-amber-500 mt-1.5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Star
                key={idx}
                className={`w-3.5 h-3.5 ${
                  idx < Math.round(product.rating_avg ?? 4.7) ? 'fill-current' : 'text-outline-variant'
                }`}
              />
            ))}
            <span className="text-on-surface-variant text-xs ms-1">({product.rating_count ?? 12})</span>
          </div>
        </div>

        <div className="pt-2 border-t border-outline-variant/40 flex flex-col gap-2.5">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-headline-sm text-on-surface font-bold">{formatPKR(product.price)}</span>
            {product.compare_at_price && product.compare_at_price > product.price && (
              <span className="text-body-sm text-on-surface-variant line-through">
                {formatPKR(product.compare_at_price)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isOut}
              onClick={handleOrderNow}
              className="store-cta flex-1 bg-primary hover:bg-primary-container disabled:bg-surface-container-high disabled:text-on-surface-variant text-on-primary text-label-sm font-semibold py-2 px-3 rounded-lg transition-colors text-center"
            >
              {t.orderNow}
            </button>
            <button
              type="button"
              disabled={isOut}
              onClick={() => addToCart(product.id, firstActiveVariant?.id ?? null, 1)}
              aria-label={t.addToCart}
              title={t.addToCart}
              className="bg-secondary hover:bg-[#00553e] disabled:bg-surface-container-high disabled:text-on-surface-variant text-on-secondary p-2 rounded-lg transition-colors flex items-center justify-center shrink-0"
            >
              <ShoppingCart className="w-4 h-4" />
            </button>
          </div>
          <a
            href={whatsappResult.url || '#'}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleWhatsAppClick}
            aria-label={`Order ${product.name} on WhatsApp`}
            className="store-cta w-full bg-whatsapp hover:opacity-90 text-white text-label-sm font-semibold py-2 px-3 rounded-lg transition-opacity flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>{t.orderOnWhatsApp}</span>
          </a>
        </div>
      </div>
    </div>
  );
};
