import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShoppingCart,
  Truck,
  BadgeCheck,
  Headphones,
  Star,
  Sparkles,
  MessageCircle,
} from 'lucide-react';
import { StorefrontShell } from '../../components/layout/StorefrontShell';
import { ProductCard } from '../../components/common/ProductCard';
import { ResilientImage } from '../../components/common/ResilientImage';
import { SEO } from '../../components/common/SEO';
import { useStore } from '../../context/StoreContext';
import { buildWhatsAppLink } from '../../lib/commerce-rules';
import { formatPKR } from '../../lib/currency';

export const HomePage: React.FC = () => {
  const { db, language, t, addToCart, subscribeNewsletter } = useStore();
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);

  const heroWhatsApp = buildWhatsAppLink(db.settings.whatsapp_number, '');

  const activeBanner =
    db.banners
      .filter((b) => b.is_active)
      .sort((a, b) => a.sort_order - b.sort_order)[0] ?? null;

  const categories = db.categories
    .filter((c) => c.is_active && !c.parent_id)
    .sort((a, b) => a.sort_order - b.sort_order);

  const activeProducts = db.products.filter((p) => p.is_active);
  const featuredProducts = activeProducts.filter((p) => p.is_featured).slice(0, 4);
  const bestSellers = activeProducts.filter((p) => p.is_best_seller).slice(0, 3);
  const newArrivals = activeProducts.filter((p) => p.is_new_arrival).slice(0, 3);
  const featuredReview = db.reviews.find((r) => r.status === 'approved') ?? null;

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentChecked) return;
    const saved = subscribeNewsletter(newsletterEmail);
    if (saved) {
      setNewsletterEmail('');
      setConsentChecked(false);
    }
  };

  return (
    <StorefrontShell>
      <SEO title={`${db.settings.store_name} | ${db.settings.tagline}`} description={db.settings.tagline} canonicalPath="/" />
      <div className="storefront-page-enter max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col gap-12">
        {/* Hero Banner */}
        <section className="storefront-hero-enter grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-primary-container text-on-primary-container rounded-xl p-6 sm:p-8 lg:p-12 relative overflow-hidden shadow-sm">
          <div className="storefront-hero-copy lg:col-span-7 z-10 flex flex-col items-start gap-5">
            <span className="bg-secondary text-on-secondary px-3 py-1 rounded-full text-label-sm tracking-wide uppercase font-semibold">
              {language === 'ur' ? t.heroBadge : activeBanner?.badge_text || t.heroBadge}
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-[40px] leading-tight font-bold text-white tracking-tight">
              {language === 'ur' ? t.heroTitle : activeBanner?.title || t.heroTitle}
            </h1>
            <p className="text-body-lg text-inverse-primary max-w-xl">
              {language === 'ur' ? t.heroSubtitle : activeBanner?.subtitle || t.heroSubtitle}
            </p>
            <div className="flex flex-wrap gap-3 items-center pt-1">
              <Link
                to={activeBanner?.cta_url || '/search'}
                className="store-cta bg-secondary hover:bg-[#095A49] text-on-secondary font-label-md px-6 py-3 rounded-lg transition-colors shadow-sm"
              >
                {language === 'ur' ? t.shopNow : activeBanner?.cta_label || t.shopNow}
              </Link>
              <Link
                to={activeBanner?.secondary_cta_url || '/search?sort=bestsellers'}
                className="border border-outline-variant/60 text-white hover:bg-white/10 font-label-md px-6 py-3 rounded-lg transition-colors"
              >
                {language === 'ur' ? t.viewDeals : activeBanner?.secondary_cta_label || t.viewDeals}
              </Link>
              {heroWhatsApp.ok && heroWhatsApp.url && (
                <a
                  href={heroWhatsApp.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="store-cta bg-whatsapp hover:opacity-90 text-white font-label-md px-5 py-3 rounded-lg transition-opacity inline-flex items-center gap-2 shadow-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t.orderOnWhatsApp}</span>
                </a>
              )}
            </div>
          </div>

          <div className="storefront-hero-media lg:col-span-5">
            <div className="rounded-xl overflow-hidden shadow-lg h-64 sm:h-80 lg:h-96 w-full bg-surface-container">
              <ResilientImage
                src={activeBanner?.image_path}
                fallbackSrc="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1400&q=90"
                alt={activeBanner?.title || 'Store collection showcase'}
                className="w-full h-full object-cover object-center"
              />
            </div>
          </div>
        </section>

        {/* Browse Categories */}
        <section className="flex flex-col gap-5">
          <div className="flex justify-between items-center">
            <h2 className="text-headline-md text-on-surface">{t.browseCategories}</h2>
            <Link
              to="/search"
              className="text-secondary font-label-md hover:underline flex items-center gap-1"
            >
              <span>{t.seeAll}</span>
              <ArrowRight className="w-4 h-4 rtl-flip" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/category/${cat.slug}`}
                className="storefront-category-card bg-surface-container-lowest border border-outline-variant rounded-xl p-4 flex flex-col items-center text-center gap-3 hover:shadow-md transition-all duration-200 group"
              >
                <div className="w-20 h-20 rounded-full bg-surface-container overflow-hidden group-hover:scale-105 transition-transform">
                  <ResilientImage
                    src={cat.image_path}
                    alt={cat.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="font-label-md font-bold text-on-surface">
                  {language === 'ur' && cat.name_ur ? cat.name_ur : cat.name}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Featured Products */}
        <section className="flex flex-col gap-5" id="featured">
          <div className="flex flex-wrap justify-between items-end gap-4">
            <div>
              <h2 className="text-headline-md text-on-surface">{t.featuredProducts}</h2>
              <p className="text-body-sm text-on-surface-variant">{t.featuredSubtitle}</p>
            </div>
            <Link
              to="/search"
              className="text-secondary font-label-md hover:underline flex items-center gap-1"
            >
              <span>{t.viewAll}</span>
              <ArrowRight className="w-4 h-4 rtl-flip" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>

        {/* Promotional Campaign Strip */}
        {db.settings.promo_strip_enabled && (
          <section className="bg-gradient-to-r from-primary-container via-surface-tint to-primary text-white rounded-xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
            <div className="flex flex-col gap-2 text-center md:text-start">
              <span className="text-secondary-fixed text-label-md font-bold uppercase tracking-wider inline-flex items-center justify-center md:justify-start gap-1.5">
                <Sparkles className="w-4 h-4" />
                Nationwide Delivery Offer
              </span>
              <h3 className="text-headline-md">{db.settings.promo_strip_title}</h3>
              <p className="text-body-md text-inverse-primary max-w-xl">
                {db.settings.promo_strip_subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 shrink-0">
              <div className="bg-white/10 px-4 py-2.5 rounded-lg text-center">
                <span className="block text-sm font-bold">WELCOME10</span>
                <span className="text-[11px] text-inverse-primary">10% Off Code</span>
              </div>
              <div className="bg-white/10 px-4 py-2.5 rounded-lg text-center">
                <span className="block text-sm font-bold">EID500</span>
                <span className="text-[11px] text-inverse-primary">Rs. 500 Off</span>
              </div>
              <Link
                to="/search"
                className="store-cta bg-secondary hover:bg-[#095A49] text-on-secondary font-label-md px-6 py-3 rounded-lg transition-colors whitespace-nowrap shadow-sm"
              >
                {t.shopNow}
              </Link>
              {heroWhatsApp.ok && heroWhatsApp.url && (
                <a
                  href={heroWhatsApp.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-whatsapp hover:opacity-90 text-white font-label-md px-5 py-3 rounded-lg transition-opacity inline-flex items-center gap-2 whitespace-nowrap shadow-sm"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t.orderOnWhatsApp}</span>
                </a>
              )}
            </div>
          </section>
        )}

        {/* Best Sellers & New Arrivals */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <h3 className="text-headline-sm text-on-surface">{t.bestSellers}</h3>
              <Link to="/search?sort=bestsellers" className="text-secondary text-label-sm font-bold hover:underline">
                {t.viewAll}
              </Link>
            </div>
            <div className="flex flex-col gap-3">
              {bestSellers.map((prod) => {
                const cat = db.categories.find((c) => c.id === prod.category_id);
                const img = prod.images.find((i) => i.is_primary)?.storage_path ?? prod.images[0]?.storage_path;
                const firstVar = prod.variants.find((v) => v.is_active) ?? null;
                return (
                  <div
                    key={prod.id}
                    className="storefront-list-card bg-surface-container-lowest border border-outline-variant p-3 rounded-xl flex items-center gap-4 hover:shadow-sm transition-shadow"
                  >
                    <Link to={`/product/${prod.slug}`} className="w-16 h-16 rounded-lg bg-surface-container overflow-hidden shrink-0">
                      <ResilientImage src={img} alt={prod.name} className="w-full h-full object-cover" />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <span className="text-[11px] text-on-surface-variant">{cat?.name}</span>
                      <Link
                        to={`/product/${prod.slug}`}
                        className="font-label-md font-bold text-on-surface hover:text-secondary truncate block"
                      >
                        {language === 'ur' && prod.name_ur ? prod.name_ur : prod.name}
                      </Link>
                      <span className="text-sm font-bold text-on-surface">{formatPKR(prod.price)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => addToCart(prod.id, firstVar?.id ?? null, 1)}
                      aria-label={`Add ${prod.name} to cart`}
                      className="bg-surface-container hover:bg-secondary hover:text-white p-2.5 rounded-lg text-on-surface transition-colors shrink-0"
                    >
                      <ShoppingCart className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <h3 className="text-headline-sm text-on-surface">{t.newArrivals}</h3>
              <Link to="/search?sort=newest" className="text-secondary text-label-sm font-bold hover:underline">
                {t.viewAll}
              </Link>
            </div>
            <div className="flex flex-col gap-3">
              {newArrivals.map((prod) => {
                const cat = db.categories.find((c) => c.id === prod.category_id);
                const img = prod.images.find((i) => i.is_primary)?.storage_path ?? prod.images[0]?.storage_path;
                const firstVar = prod.variants.find((v) => v.is_active) ?? null;
                return (
                  <div
                    key={prod.id}
                    className="bg-surface-container-lowest border border-outline-variant p-3 rounded-xl flex items-center gap-4 hover:shadow-sm transition-shadow"
                  >
                    <Link to={`/product/${prod.slug}`} className="w-16 h-16 rounded-lg bg-surface-container overflow-hidden shrink-0">
                      <ResilientImage src={img} alt={prod.name} className="w-full h-full object-cover" />
                    </Link>
                    <div className="flex-1 min-w-0">
                      <span className="text-[11px] text-on-surface-variant">{cat?.name}</span>
                      <Link
                        to={`/product/${prod.slug}`}
                        className="font-label-md font-bold text-on-surface hover:text-secondary truncate block"
                      >
                        {language === 'ur' && prod.name_ur ? prod.name_ur : prod.name}
                      </Link>
                      <span className="text-sm font-bold text-on-surface">{formatPKR(prod.price)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => addToCart(prod.id, firstVar?.id ?? null, 1)}
                      aria-label={`Add ${prod.name} to cart`}
                      className="bg-surface-container hover:bg-secondary hover:text-white p-2.5 rounded-lg text-on-surface transition-colors shrink-0"
                    >
                      <ShoppingCart className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Trust & Service Highlights */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-xl flex items-start gap-4">
            <div className="bg-secondary-container text-on-secondary-container p-3 rounded-lg shrink-0">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-headline-sm text-on-surface mb-1">{t.codTitle}</h4>
              <p className="text-body-sm text-on-surface-variant">{t.codDesc}</p>
            </div>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-xl flex items-start gap-4">
            <div className="bg-secondary-container text-on-secondary-container p-3 rounded-lg shrink-0">
              <BadgeCheck className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-headline-sm text-on-surface mb-1">{t.genuineTitle}</h4>
              <p className="text-body-sm text-on-surface-variant">{t.genuineDesc}</p>
            </div>
          </div>
          <div className="bg-surface-container-lowest border border-outline-variant p-6 rounded-xl flex items-start gap-4">
            <div className="bg-secondary-container text-on-secondary-container p-3 rounded-lg shrink-0">
              <Headphones className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-headline-sm text-on-surface mb-1">{t.supportTitle}</h4>
              <p className="text-body-sm text-on-surface-variant">{t.supportDesc}</p>
            </div>
          </div>
        </section>

        {/* Customer Review Preview & Newsletter */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-1 text-amber-500">
                {Array.from({ length: featuredReview?.rating ?? 5 }).map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-current" />
                ))}
              </div>
              <p className="text-body-lg text-on-surface italic">
                "{featuredReview?.body || 'Fast nationwide delivery and reliable Cash on Delivery.'}"
              </p>
            </div>
            <div className="flex items-center gap-3 mt-6 pt-4 border-t border-outline-variant">
              <div className="w-10 h-10 rounded-full bg-secondary text-on-secondary flex items-center justify-center font-bold">
                {(featuredReview?.customer_name || 'AK').slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h5 className="font-label-md font-bold text-on-surface">
                  {featuredReview?.customer_name || 'Verified Customer'}
                </h5>
                <span className="text-body-sm text-on-surface-variant">
                  Verified Buyer, {featuredReview?.customer_city || 'Lahore'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-primary-container text-on-primary-container rounded-xl p-6 sm:p-8 flex flex-col justify-between shadow-sm">
            <div className="flex flex-col gap-2">
              <h3 className="text-headline-md text-white">{t.newsletterTitle}</h3>
              <p className="text-body-sm text-inverse-primary">{t.newsletterDesc}</p>
            </div>
            <form onSubmit={handleNewsletter} className="flex flex-col gap-4 mt-6">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder={t.newsletterPlaceholder}
                  className="flex-1 bg-surface border border-outline-variant rounded-lg px-4 py-2.5 text-on-surface placeholder:text-on-surface-variant text-body-md focus:outline-none"
                />
                <button
                  type="submit"
                  className="bg-secondary hover:bg-[#095A49] text-on-secondary px-6 py-2.5 rounded-lg font-label-md transition-colors whitespace-nowrap"
                >
                  {t.subscribe}
                </button>
              </div>
              <label className="flex items-center gap-2 text-xs text-inverse-primary cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="rounded border-outline text-secondary focus:ring-secondary w-4 h-4"
                />
                <span>{t.newsletterConsent}</span>
              </label>
            </form>
          </div>
        </div>
      </div>
    </StorefrontShell>
  );
};
