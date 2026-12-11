import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ChevronRight,
  Star,
  Heart,
  ArrowLeftRight,
  ShoppingCart,
  MessageCircle,
  Truck,
  ShieldCheck,
  Minus,
  Plus,
  Check,
} from 'lucide-react';
import { StorefrontShell } from '../../components/layout/StorefrontShell';
import { ProductCard } from '../../components/common/ProductCard';
import { ResilientImage } from '../../components/common/ResilientImage';
import { SEO } from '../../components/common/SEO';
import { useStore } from '../../context/StoreContext';
import { calculateDiscountPercent, formatPKR } from '../../lib/currency';

export const ProductDetailsPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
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
    submitReview,
    showToast,
  } = useStore();

  const product = db.products.find((p) => p.slug === slug && p.is_active) ?? null;
  const activeVariants = useMemo(
    () => (product ? product.variants.filter((v) => v.is_active) : []),
    [product],
  );

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    activeVariants[0]?.id ?? null,
  );
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setSelectedVariantId(activeVariants[0]?.id ?? null);
    setSelectedImageIdx(0);
    setQuantity(1);
  }, [product?.id, activeVariants]);

  // Review form state
  const [reviewName, setReviewName] = useState('');
  const [reviewCity, setReviewCity] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');

  if (!product) {
    return (
      <StorefrontShell>
        <div className="max-w-4xl mx-auto px-4 py-16 text-center">
          <h1 className="text-headline-md text-on-surface mb-2">Product not found</h1>
          <p className="text-body-md text-on-surface-variant mb-6">
            This item may have been removed or is no longer active.
          </p>
          <Link
            to="/search"
            className="bg-secondary text-white px-6 py-2.5 rounded-lg font-label-md inline-block"
          >
            Browse Catalog
          </Link>
        </div>
      </StorefrontShell>
    );
  }

  const category = db.categories.find((c) => c.id === product.category_id);
  const selectedVariant =
    activeVariants.find((v) => v.id === selectedVariantId) ?? activeVariants[0] ?? null;

  const effectiveUnitPrice = Math.max(0, product.price + (selectedVariant?.price_adjustment ?? 0));
  const availableStock = selectedVariant ? selectedVariant.stock_quantity : product.stock_quantity;
  const isOut = product.track_inventory && availableStock <= 0;
  const isLow = product.track_inventory && !isOut && availableStock <= product.low_stock_threshold;
  const discountPct = calculateDiscountPercent(effectiveUnitPrice, product.compare_at_price);

  const galleryImages =
    product.images.length > 0
      ? product.images
      : [
          {
            id: 'fallback',
            product_id: product.id,
            storage_path: '',
            alt_text: product.name,
            sort_order: 1,
            is_primary: true,
            created_at: product.created_at,
          },
        ];
  const currentImage = galleryImages[selectedImageIdx] ?? galleryImages[0];

  const approvedReviews = db.reviews.filter(
    (r) => r.product_id === product.id && r.status === 'approved',
  );
  const relatedProducts = db.products
    .filter((p) => p.is_active && p.id !== product.id && p.category_id === product.category_id)
    .slice(0, 4);

  const whatsappResult = buildProductWhatsAppUrl(
    product,
    selectedVariant?.label ?? null,
    quantity,
    effectiveUnitPrice,
  );

  const handleOrderNow = () => {
    if (isOut) return;
    const params = new URLSearchParams({
      product: product.id,
      qty: String(quantity),
    });
    if (selectedVariant) {
      params.set('variant', selectedVariant.id);
    }
    navigate(`/checkout?${params.toString()}`);
  };

  const handleWhatsAppClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!whatsappResult.ok || !whatsappResult.url) {
      e.preventDefault();
      showToast(whatsappResult.reason || 'WhatsApp ordering is unavailable.', 'error');
      return;
    }
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewName.trim() || !reviewBody.trim()) {
      showToast('Please enter your name and review comments.', 'error');
      return;
    }
    submitReview({
      productId: product.id,
      rating: reviewRating,
      title: reviewTitle || 'Customer Review',
      body: reviewBody,
      customerName: reviewName,
      customerCity: reviewCity,
    });
    setReviewName('');
    setReviewCity('');
    setReviewTitle('');
    setReviewBody('');
    setReviewRating(5);
  };

  return (
    <StorefrontShell>
      <SEO title={product.seo_title || `${product.name} | ${db.settings.store_name}`} description={product.seo_description || product.short_description || product.description || product.name} canonicalPath={`/product/${product.slug}`} type="product" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-24 md:pb-12 flex flex-col gap-12">
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-1.5 text-xs text-on-surface-variant flex-wrap">
          <Link to="/" className="hover:text-primary">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 rtl-flip" />
          {category && (
            <>
              <Link to={`/category/${category.slug}`} className="hover:text-primary">
                {category.name}
              </Link>
              <ChevronRight className="w-3.5 h-3.5 rtl-flip" />
            </>
          )}
          <span className="text-on-surface font-medium truncate">{product.name}</span>
        </nav>

        {/* Main 2-Column Product Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Image Gallery */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden aspect-square">
              <ResilientImage
                src={currentImage.storage_path}
                alt={currentImage.alt_text || product.name}
                className="w-full h-full object-cover"
              />
            </div>
            {galleryImages.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto">
                {galleryImages.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    className={`w-20 h-20 rounded-lg overflow-hidden border-2 transition-colors shrink-0 ${
                      idx === selectedImageIdx ? 'border-secondary' : 'border-outline-variant'
                    }`}
                  >
                    <ResilientImage
                      src={img.storage_path}
                      alt={img.alt_text || product.name}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Configuration & CTAs */}
          <div className="lg:col-span-6 flex flex-col gap-5">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-secondary">
                  {product.brand || category?.name || 'YOUR STORE'}
                </span>
                <span className="text-xs text-on-surface-variant">
                  SKU: {selectedVariant?.sku || product.sku || product.id}
                </span>
              </div>
              <h1 className="text-headline-lg text-on-surface">
                {language === 'ur' && product.name_ur ? product.name_ur : product.name}
              </h1>
              <div className="flex items-center gap-3 mt-2 flex-wrap">
                <div className="flex items-center gap-1 text-amber-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`w-4 h-4 ${
                        i < Math.round(product.rating_avg ?? 4.7)
                          ? 'fill-current'
                          : 'text-outline-variant'
                      }`}
                    />
                  ))}
                  <span className="text-sm text-on-surface font-medium ms-1">
                    {product.rating_avg ?? 4.8}
                  </span>
                </div>
                <span className="text-xs text-on-surface-variant">
                  ({product.rating_count ?? approvedReviews.length} reviews)
                </span>
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                    isOut
                      ? 'bg-error-container text-on-error-container'
                      : isLow
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-secondary-container text-on-secondary-container'
                  }`}
                >
                  {isOut
                    ? t.outOfStock
                    : isLow
                    ? `${t.lowStock} (${availableStock} left)`
                    : `${t.inStock} (${availableStock} units)`}
                </span>
              </div>
            </div>

            {/* Price Block */}
            <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex items-baseline gap-3 flex-wrap">
              <span className="text-3xl font-extrabold text-primary">
                {formatPKR(effectiveUnitPrice)}
              </span>
              {product.compare_at_price && product.compare_at_price > effectiveUnitPrice && (
                <>
                  <span className="text-base text-on-surface-variant line-through">
                    {formatPKR(product.compare_at_price)}
                  </span>
                  {discountPct && (
                    <span className="bg-error text-white text-xs font-bold px-2 py-0.5 rounded">
                      Save {discountPct}%
                    </span>
                  )}
                </>
              )}
            </div>

            <p className="text-body-md text-on-surface-variant">
              {product.short_description || product.description}
            </p>

            {/* Variants */}
            {activeVariants.length > 0 && (
              <div>
                <label className="block text-label-md font-semibold text-on-surface mb-2">
                  Select Option:{' '}
                  <span className="text-secondary">{selectedVariant?.label}</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {activeVariants.map((variant) => {
                    const active = variant.id === selectedVariant?.id;
                    const vOut = product.track_inventory && variant.stock_quantity <= 0;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => {
                          setSelectedVariantId(variant.id);
                          setQuantity(1);
                        }}
                        className={`px-3.5 py-2 rounded-lg border text-sm font-medium flex items-center gap-1.5 transition-colors ${
                          active
                            ? 'border-primary bg-primary text-white'
                            : vOut
                            ? 'border-outline-variant bg-surface-container text-outline line-through'
                            : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:border-primary'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5" />}
                        <span>{variant.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity & Secondary Utilities */}
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center border border-outline-variant rounded-lg bg-surface-container-lowest">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2.5 hover:bg-surface-container text-on-surface"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 font-bold text-sm min-w-[2.5rem] text-center">{quantity}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) =>
                      product.track_inventory ? Math.min(Math.max(1, availableStock), q + 1) : q + 1,
                    )
                  }
                  className="p-2.5 hover:bg-surface-container text-on-surface"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                className={`px-3.5 py-2.5 rounded-lg border text-sm font-medium inline-flex items-center gap-1.5 transition-colors ${
                  isWishlisted(product.id)
                    ? 'border-error text-error bg-error-container/30'
                    : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted(product.id) ? 'fill-current' : ''}`} />
                <span>{isWishlisted(product.id) ? 'Saved' : 'Wishlist'}</span>
              </button>

              <button
                type="button"
                onClick={() => toggleCompare(product.id)}
                className={`px-3.5 py-2.5 rounded-lg border text-sm font-medium inline-flex items-center gap-1.5 transition-colors ${
                  isCompared(product.id)
                    ? 'border-primary text-primary bg-primary-fixed/40'
                    : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container'
                }`}
              >
                <ArrowLeftRight className="w-4 h-4" />
                <span>{isCompared(product.id) ? 'Comparing' : 'Compare'}</span>
              </button>
            </div>

            {/* Distinct Primary CTAs */}
            <div className="flex flex-col gap-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={isOut}
                  onClick={() => addToCart(product.id, selectedVariant?.id ?? null, quantity)}
                  className="bg-secondary hover:bg-[#00553e] disabled:bg-surface-container-high disabled:text-on-surface-variant text-white font-semibold py-3 px-5 rounded-lg inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>{t.addToCart}</span>
                </button>
                <button
                  type="button"
                  disabled={isOut}
                  onClick={handleOrderNow}
                  className="bg-primary hover:bg-primary-container disabled:bg-surface-container-high disabled:text-on-surface-variant text-white font-semibold py-3 px-5 rounded-lg inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <span>{t.orderNow}</span>
                </button>
              </div>

              <a
                href={whatsappResult.url || '#'}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleWhatsAppClick}
                className="bg-whatsapp hover:opacity-90 text-white font-semibold py-3 px-5 rounded-lg inline-flex items-center justify-center gap-2 transition-opacity shadow-sm"
              >
                <MessageCircle className="w-5 h-5" />
                <span>{t.orderOnWhatsApp}</span>
              </a>
            </div>

            {/* Delivery & Authenticity Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-on-surface-variant">
              <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 flex items-start gap-2.5">
                <Truck className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-on-surface">Nationwide COD Delivery</p>
                  <p>
                    Free over {formatPKR(db.settings.free_shipping_threshold)} (standard{' '}
                    {formatPKR(db.settings.default_shipping_fee)})
                  </p>
                </div>
              </div>
              <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-3 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-on-surface">7-Day Inspection Warranty</p>
                  <p>Verified genuine product & easy return policy.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Description & Specifications */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 bg-surface-container-lowest border border-outline-variant rounded-xl p-6">
            <h2 className="text-headline-sm text-on-surface mb-3">Product Description</h2>
            <p className="text-body-md text-on-surface-variant leading-relaxed">
              {product.description || product.short_description}
            </p>
          </div>

          <div className="lg:col-span-5 bg-surface-container-lowest border border-outline-variant rounded-xl p-6">
            <h2 className="text-headline-sm text-on-surface mb-3">Specifications</h2>
            <dl className="divide-y divide-outline-variant/60 text-sm">
              {product.specs &&
                Object.entries(product.specs).map(([key, val]) => (
                  <div key={key} className="py-2.5 flex justify-between gap-4">
                    <dt className="text-on-surface-variant">{key}</dt>
                    <dd className="font-medium text-on-surface text-end">{val}</dd>
                  </div>
                ))}
            </dl>
          </div>
        </div>

        {/* Reviews & Submission */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <h2 className="text-headline-md text-on-surface">
              Customer Reviews ({approvedReviews.length})
            </h2>
            {approvedReviews.length === 0 ? (
              <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 text-body-md text-on-surface-variant">
                No approved reviews for this product yet. Share your experience using the form!
              </div>
            ) : (
              approvedReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-amber-500">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-4 h-4 fill-current" />
                      ))}
                    </div>
                    <span className="text-xs text-on-surface-variant">
                      {rev.customer_name} {rev.customer_city ? `· ${rev.customer_city}` : ''}
                    </span>
                  </div>
                  {rev.title && <h3 className="font-semibold text-on-surface">{rev.title}</h3>}
                  <p className="text-body-md text-on-surface-variant">{rev.body}</p>
                  {rev.admin_reply && (
                    <div className="mt-2 p-3 bg-surface-container-low rounded-lg text-xs text-on-surface">
                      <span className="font-bold text-secondary">Store Response: </span>
                      {rev.admin_reply}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-5">
            <form
              onSubmit={handleReviewSubmit}
              className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 flex flex-col gap-4"
            >
              <h3 className="text-headline-sm text-on-surface">Write a Review</h3>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Your Name"
                  value={reviewName}
                  onChange={(e) => setReviewName(e.target.value)}
                  className="bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="City (e.g. Lahore)"
                  value={reviewCity}
                  onChange={(e) => setReviewCity(e.target.value)}
                  className="bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-on-surface-variant mb-1">
                  Rating
                </label>
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
                >
                  <option value={5}>5 Stars — Excellent</option>
                  <option value={4}>4 Stars — Very Good</option>
                  <option value={3}>3 Stars — Average</option>
                  <option value={2}>2 Stars — Below Average</option>
                  <option value={1}>1 Star — Poor</option>
                </select>
              </div>
              <input
                type="text"
                placeholder="Review headline"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                className="bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
              <textarea
                rows={3}
                required
                placeholder="Share what you liked about the product quality or delivery..."
                value={reviewBody}
                onChange={(e) => setReviewBody(e.target.value)}
                className="bg-surface-container-low border border-outline-variant rounded-lg px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="bg-primary hover:bg-primary-container text-white font-semibold py-2.5 rounded-lg text-sm transition-colors"
              >
                Submit Review
              </button>
            </form>
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="flex flex-col gap-5">
            <h2 className="text-headline-md text-on-surface">Related Products</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface-container-lowest border-t border-outline-variant px-4 py-2.5 flex items-center gap-2 shadow-lg no-print">
        <button
          type="button"
          disabled={isOut}
          onClick={handleOrderNow}
          className="flex-1 bg-primary text-white font-semibold py-2.5 rounded-lg text-sm disabled:opacity-50"
        >
          {t.orderNow}
        </button>
        <a
          href={whatsappResult.url || '#'}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleWhatsAppClick}
          className="flex-1 bg-whatsapp text-white font-semibold py-2.5 rounded-lg text-sm inline-flex items-center justify-center gap-1.5"
        >
          <MessageCircle className="w-4 h-4" />
          <span>WhatsApp</span>
        </a>
      </div>
    </StorefrontShell>
  );
};
