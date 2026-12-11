import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  User,
  Heart,
  ShoppingCart,
  Truck,
  Menu,
  X,
  ArrowLeftRight,
  ShieldCheck,
  MessageCircle,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatPKR } from '../../lib/currency';
import { buildWhatsAppLink } from '../../lib/commerce-rules';

interface StorefrontShellProps {
  children: React.ReactNode;
}

export const StorefrontShell: React.FC<StorefrontShellProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    db,
    t,
    language,
    toggleLanguage,
    cartCount,
    cartSubtotal,
    session,
    currentCustomer,
  } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeCategories = db.categories
    .filter((c) => c.is_active && !c.parent_id)
    .sort((a, b) => a.sort_order - b.sort_order);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) {
      navigate('/search');
    } else {
      navigate(`/search?q=${encodeURIComponent(q)}`);
    }
    setMobileMenuOpen(false);
  };

  const isTransactionalRoute = /^\/(cart|checkout|order-confirmation|order|account|admin|whatsapp-handoff)(\/|$)/.test(location.pathname);
  const isProductDetailsRoute = location.pathname.startsWith('/product/');
  const showStickyShoppingActions = !isTransactionalRoute && !isProductDetailsRoute;

  const supportWhatsApp = buildWhatsAppLink(
    db.settings.whatsapp_number,
    `Hello ${db.settings.store_name}, I have a question regarding an item or order.`,
  );

  return (
    <div className="min-h-screen flex flex-col bg-background text-on-background">
      {/* Announcement Strip */}
      {db.settings.announcement_enabled && (
        <div className="bg-primary-container text-inverse-on-surface py-1.5 px-3 sm:px-6 text-[11px] sm:text-xs flex items-center justify-between gap-2 no-print">
          <div className="hidden lg:flex items-center gap-3 text-inverse-primary shrink-0">
            <Link to="/track-order" className="hover:text-white transition-colors">
              {t.trackOrder}
            </Link>
            <span>•</span>
            <Link to="/compare" className="hover:text-white transition-colors">
              {t.compare} ({session.compareIds.length})
            </Link>
          </div>

          <div className="flex items-center gap-1.5 min-w-0 flex-1 lg:justify-center">
            <Truck className="w-3.5 h-3.5 text-secondary-fixed shrink-0" />
            <span className="truncate">
              {language === 'ur' ? t.announcementFallback : db.settings.announcement_text}
            </span>
          </div>

          <div className="flex items-center gap-3 text-[11px] sm:text-xs shrink-0">
            <Link to="/help" className="hover:underline text-white">
              {t.help}
            </Link>
            <button
              type="button"
              onClick={toggleLanguage}
              className="hover:underline font-medium text-secondary-fixed cursor-pointer whitespace-nowrap"
            >
              {t.langSwitchLabel}
            </button>
          </div>
        </div>
      )}

      {/* Sticky Header */}
      <header className="sticky top-0 z-50 bg-surface shadow-sm border-b border-outline-variant no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="md:hidden p-2 rounded-lg text-on-surface hover:bg-surface-container"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <Link
                to="/"
                className="text-xl sm:text-2xl font-extrabold text-primary tracking-tight whitespace-nowrap"
              >
                {language === 'ur' ? t.storeName : db.settings.store_name}
              </Link>
            </div>

            {/* Desktop Search */}
            <form onSubmit={handleSearch} className="flex-1 max-w-xl mx-4 hidden md:flex items-center relative">
              <Search className="w-4 h-4 absolute start-3.5 text-on-surface-variant pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg py-2 ps-10 pe-20 text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary text-body-md"
              />
              <button
                type="submit"
                className="absolute end-1.5 bg-primary hover:bg-primary-container text-white text-xs font-medium px-3 py-1.5 rounded-md transition-colors"
              >
                Search
              </button>
            </form>

            {/* Header Actions */}
            <div className="flex items-center gap-2.5 sm:gap-4">
              {supportWhatsApp.ok && supportWhatsApp.url && (
                <a
                  href={supportWhatsApp.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Order on WhatsApp"
                  className="inline-flex items-center gap-1.5 bg-whatsapp hover:opacity-90 text-white px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-opacity shrink-0"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span className="hidden lg:inline">{t.orderOnWhatsApp}</span>
                </a>
              )}

              <Link
                to={currentCustomer ? '/account/dashboard' : '/account'}
                className="flex items-center gap-1.5 text-on-surface-variant hover:text-primary transition-colors text-label-md"
              >
                <User className="w-5 h-5" />
                <span className="hidden sm:inline">
                  {currentCustomer ? currentCustomer.full_name?.split(' ')[0] : t.account}
                </span>
              </Link>

              <Link
                to="/wishlist"
                className="flex items-center gap-1 text-on-surface-variant hover:text-primary transition-colors text-label-md relative"
              >
                <Heart className="w-5 h-5" />
                <span className="hidden sm:inline">{t.wishlist}</span>
                {session.wishlist.length > 0 && (
                  <span className="absolute -top-1.5 -end-2 bg-secondary text-on-secondary rounded-full min-w-[17px] h-[17px] px-1 flex items-center justify-center text-[10px] font-bold">
                    {session.wishlist.length}
                  </span>
                )}
              </Link>

              <Link
                to="/cart"
                className="flex items-center gap-2 text-primary hover:opacity-90 transition-opacity text-label-md bg-secondary-container px-3 py-1.5 rounded-lg"
              >
                <ShoppingCart className="w-4 h-4" />
                <span className="font-bold text-xs sm:text-sm whitespace-nowrap">
                  {cartCount > 0 ? `${cartCount} · ${formatPKR(cartSubtotal)}` : formatPKR(0)}
                </span>
              </Link>
            </div>
          </div>

          {/* Desktop Category Navigation */}
          <nav className="hidden md:flex items-center justify-between gap-6 mt-3 pt-2.5 border-t border-outline-variant/50">
            <div className="flex items-center gap-7 overflow-x-auto">
              {activeCategories.map((cat) => (
                <NavLink
                  key={cat.id}
                  to={`/category/${cat.slug}`}
                  className={({ isActive }) =>
                    `text-label-md pb-1 whitespace-nowrap transition-colors ${
                      isActive
                        ? 'text-primary font-bold border-b-2 border-primary'
                        : 'text-on-surface-variant hover:text-primary'
                    }`
                  }
                >
                  {language === 'ur' && cat.name_ur ? cat.name_ur : cat.name}
                </NavLink>
              ))}
            </div>
            <div className="flex items-center gap-4 text-xs text-on-surface-variant shrink-0">
              <Link to="/track-order" className="hover:text-primary transition-colors font-medium">
                {t.trackOrder}
              </Link>
              <Link
                to="/compare"
                className="hover:text-primary transition-colors font-medium flex items-center gap-1"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                {t.compare} ({session.compareIds.length})
              </Link>
              <Link
                to="/admin"
                className="hover:text-primary transition-colors font-medium flex items-center gap-1"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-secondary" />
                {t.adminPortal}
              </Link>
            </div>
          </nav>
        </div>

        {/* Mobile Search Bar */}
        <form onSubmit={handleSearch} className="px-4 py-2.5 md:hidden bg-surface border-t border-outline-variant/60">
          <div className="flex items-center relative">
            <Search className="w-4 h-4 absolute start-3 text-on-surface-variant pointer-events-none" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t.searchMobilePlaceholder}
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg py-2 ps-9 pe-4 text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary text-body-md"
            />
          </div>
        </form>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[60] bg-primary/50 flex md:hidden no-print">
          <div className="w-72 max-w-[85vw] bg-surface-container-lowest h-full shadow-2xl flex flex-col">
            <div className="p-4 border-b border-outline-variant flex items-center justify-between bg-primary-container text-white">
              <span className="font-bold text-lg">{db.settings.store_name}</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-white hover:opacity-80"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-1">
              <p className="text-xs font-bold uppercase text-on-surface-variant px-2 py-1">Categories</p>
              {activeCategories.map((cat) => (
                <Link
                  key={cat.id}
                  to={`/category/${cat.slug}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2.5 rounded-lg hover:bg-surface-container text-on-surface font-medium"
                >
                  {language === 'ur' && cat.name_ur ? cat.name_ur : cat.name}
                </Link>
              ))}
              <hr className="my-3 border-outline-variant" />
              <Link
                to="/track-order"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-surface-container text-on-surface"
              >
                {t.trackOrder}
              </Link>
              <Link
                to="/compare"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-surface-container text-on-surface"
              >
                {t.compare} ({session.compareIds.length})
              </Link>
              <Link
                to="/wishlist"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-surface-container text-on-surface"
              >
                {t.wishlist} ({session.wishlist.length})
              </Link>
              <Link
                to="/help"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-surface-container text-on-surface"
              >
                {t.help}
              </Link>
              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg hover:bg-surface-container text-secondary font-semibold"
              >
                {t.adminPortal}
              </Link>
              {supportWhatsApp.ok && supportWhatsApp.url && (
                <a
                  href={supportWhatsApp.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="mt-3 bg-whatsapp text-white px-3 py-2.5 rounded-lg font-semibold text-xs inline-flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t.orderOnWhatsApp}</span>
                </a>
              )}
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <main className={`flex-1 ${showStickyShoppingActions ? "pb-20 md:pb-0" : ""}`}>{children}</main>

      {/* Footer */}
      <footer className="bg-surface-container-low border-t border-outline-variant mt-12 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 mb-10">
            <div className="lg:col-span-2 flex flex-col gap-3">
              <Link to="/" className="text-headline-md font-extrabold text-primary">
                {db.settings.store_name}
              </Link>
              <p className="text-body-sm text-on-surface-variant max-w-sm">
                {db.settings.tagline}. Address: {db.settings.store_address}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {supportWhatsApp.ok && supportWhatsApp.url && (
                  <a
                    href={supportWhatsApp.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-whatsapp text-white px-3.5 py-2 rounded-lg text-xs font-semibold hover:opacity-90 transition-opacity"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Chat on WhatsApp ({db.settings.whatsapp_number})
                  </a>
                )}
                <button
                  type="button"
                  onClick={toggleLanguage}
                  className="px-3 py-2 rounded-lg border border-outline-variant text-xs font-medium hover:bg-surface-container"
                >
                  {t.langSwitchLabel}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <h4 className="text-headline-sm text-on-surface">Shop</h4>
              <ul className="flex flex-col gap-2 text-label-sm text-on-surface-variant">
                {activeCategories.slice(0, 4).map((cat) => (
                  <li key={cat.id}>
                    <Link to={`/category/${cat.slug}`} className="hover:text-primary">
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-2.5">
              <h4 className="text-headline-sm text-on-surface">{t.helpSupport}</h4>
              <ul className="flex flex-col gap-2 text-label-sm text-on-surface-variant">
                <li>
                  <Link to="/track-order" className="hover:text-primary">
                    {t.trackOrder}
                  </Link>
                </li>
                <li>
                  <Link to="/help" className="hover:text-primary">
                    {t.contactUs} & {t.faq}
                  </Link>
                </li>
                <li>
                  <Link to="/help#shipping" className="hover:text-primary">
                    {t.shippingDelivery}
                  </Link>
                </li>
                <li>
                  <Link to="/help#returns" className="hover:text-primary">
                    {t.returnsExchanges}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-2.5">
              <h4 className="text-headline-sm text-on-surface">{t.policies}</h4>
              <ul className="flex flex-col gap-2 text-label-sm text-on-surface-variant">
                <li>
                  <Link to="/help#cod" className="hover:text-primary">
                    {t.codSecurity}
                  </Link>
                </li>
                <li>
                  <Link to="/help#privacy" className="hover:text-primary">
                    {t.privacyPolicy}
                  </Link>
                </li>
                <li>
                  <Link to="/account" className="hover:text-primary">
                    Customer Account
                  </Link>
                </li>
                <li>
                  <Link to="/admin/login" className="hover:text-primary">
                    Store Admin Login
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-outline-variant/60 text-label-sm text-on-surface-variant">
            <p>© {new Date().getFullYear()} {db.settings.store_name}. {t.allRightsReserved}</p>
            <div className="flex items-center gap-5">
              <span>PKR (Rs.)</span>
              <span>Cash on Delivery</span>
              <span>WhatsApp Order Verification</span>
            </div>
          </div>
        </div>
      </footer>

      {/* Persistent, dismiss-free shopping shortcuts on browsing pages only. */}
      {showStickyShoppingActions && (
        <div className="storefront-shopping-actions-enter fixed bottom-3 inset-x-3 z-40 md:bottom-6 md:right-6 md:left-auto md:w-auto no-print">
          <div className="mx-auto max-w-md md:max-w-none bg-surface-container-lowest/95 backdrop-blur border border-outline-variant rounded-xl shadow-xl p-2 flex items-center gap-2">
            <Link
              to="/search"
              className="store-cta flex-1 md:flex-none bg-secondary hover:bg-[#00553e] text-on-secondary font-semibold text-sm px-4 py-3 rounded-lg text-center transition-colors whitespace-nowrap"
            >
              {t.shopNow}
            </Link>
            {supportWhatsApp.ok && supportWhatsApp.url && (
              <a
                href={supportWhatsApp.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t.orderOnWhatsApp}
                className="store-cta flex-1 md:flex-none bg-whatsapp hover:opacity-90 text-white font-semibold text-sm px-4 py-3 rounded-lg inline-flex items-center justify-center gap-2 transition-opacity whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t.orderOnWhatsApp}</span>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
