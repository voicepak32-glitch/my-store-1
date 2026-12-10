/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext';
import { FeedbackOverlays } from './components/common/FeedbackOverlays';
import { RequireAdmin } from './components/layout/AdminShell';
import { StorefrontShell } from './components/layout/StorefrontShell';

// Storefront & Customer Portal Pages
import { HomePage } from './pages/storefront/HomePage';
import { CatalogListPage } from './pages/storefront/CatalogListPage';
import { ProductDetailsPage } from './pages/storefront/ProductDetailsPage';
import { CartPage } from './pages/storefront/CartPage';
import { CheckoutPage } from './pages/storefront/CheckoutPage';
import { WhatsAppHandoffPage } from './pages/storefront/WhatsAppHandoffPage';
import { TrackOrderPage } from './pages/storefront/TrackOrderPage';
import { CustomerAuthPage } from './pages/storefront/CustomerAuthPage';
import { CustomerDashboardPage } from './pages/storefront/CustomerDashboardPage';
import { CustomerOrderDetailsPage } from './pages/storefront/CustomerOrderDetailsPage';
import { WishlistPage } from './pages/storefront/WishlistPage';
import { ComparePage } from './pages/storefront/ComparePage';
import { HelpPage } from './pages/storefront/HelpPage';

// Admin Workspace Pages
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminWhatsAppOrdersPage } from './pages/admin/AdminWhatsAppOrdersPage';
import { AdminOrderDetailsPage } from './pages/admin/AdminOrderDetailsPage';
import { AdminProductsPage } from './pages/admin/AdminProductsPage';
import { AdminProductEditorPage } from './pages/admin/AdminProductEditorPage';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage';
import { AdminInventoryPage } from './pages/admin/AdminInventoryPage';
import { AdminCustomersPage } from './pages/admin/AdminCustomersPage';
import { AdminCouponsPage } from './pages/admin/AdminCouponsPage';
import { AdminContentPage } from './pages/admin/AdminContentPage';
import { AdminReviewsPage } from './pages/admin/AdminReviewsPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminShippingSettingsPage } from './pages/admin/AdminShippingSettingsPage';
import { AdminStoreSettingsPage } from './pages/admin/AdminStoreSettingsPage';
import { AdminTeamPage } from './pages/admin/AdminTeamPage';
import { AdminNotificationsPage } from './pages/admin/AdminNotificationsPage';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const NotFoundPage: React.FC = () => (
  <StorefrontShell>
    <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
      <p className="text-sm font-bold text-secondary uppercase tracking-wider">404</p>
      <h1 className="text-3xl font-extrabold text-primary">Page Not Found</h1>
      <p className="text-body-md text-on-surface-variant">
        The page you requested could not be found. Browse our latest Pakistan-wide catalog or track
        an existing order.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          to="/"
          className="px-5 py-2.5 rounded-lg bg-secondary text-white font-semibold text-sm hover:bg-[#00553e]"
        >
          Back to Home
        </Link>
        <Link
          to="/track-order"
          className="px-5 py-2.5 rounded-lg border border-outline-variant text-on-surface font-semibold text-sm hover:bg-surface-container"
        >
          Track Order
        </Link>
      </div>
    </div>
  </StorefrontShell>
);

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          {/* Storefront & Customer Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/category/:slug" element={<CatalogListPage />} />
          <Route path="/search" element={<CatalogListPage />} />
          <Route path="/product/:slug" element={<ProductDetailsPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/order/whatsapp-handoff" element={<WhatsAppHandoffPage />} />
          <Route path="/track-order" element={<TrackOrderPage />} />
          <Route path="/account" element={<CustomerAuthPage />} />
          <Route path="/account/dashboard" element={<CustomerDashboardPage />} />
          <Route path="/account/orders/:id" element={<CustomerOrderDetailsPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/help" element={<HelpPage />} />

          {/* Admin Auth Route */}
          <Route path="/admin/login" element={<AdminLoginPage />} />

          {/* Protected Admin Routes */}
          <Route
            path="/admin"
            element={
              <RequireAdmin>
                <AdminDashboardPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/orders"
            element={
              <RequireAdmin>
                <AdminOrdersPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/orders/:id"
            element={
              <RequireAdmin>
                <AdminOrderDetailsPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/whatsapp-orders"
            element={
              <RequireAdmin>
                <AdminWhatsAppOrdersPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/products"
            element={
              <RequireAdmin>
                <AdminProductsPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/products/new"
            element={
              <RequireAdmin>
                <AdminProductEditorPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/products/:id/edit"
            element={
              <RequireAdmin>
                <AdminProductEditorPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/categories"
            element={
              <RequireAdmin>
                <AdminCategoriesPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/inventory"
            element={
              <RequireAdmin>
                <AdminInventoryPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/customers"
            element={
              <RequireAdmin>
                <AdminCustomersPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/marketing/coupons"
            element={
              <RequireAdmin>
                <AdminCouponsPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/content"
            element={
              <RequireAdmin>
                <AdminContentPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/reviews"
            element={
              <RequireAdmin>
                <AdminReviewsPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <RequireAdmin>
                <AdminReportsPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/settings/shipping"
            element={
              <RequireAdmin>
                <AdminShippingSettingsPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/settings/store"
            element={
              <RequireAdmin>
                <AdminStoreSettingsPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/team"
            element={
              <RequireAdmin>
                <AdminTeamPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/notifications"
            element={
              <RequireAdmin>
                <AdminNotificationsPage />
              </RequireAdmin>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        <FeedbackOverlays />
      </BrowserRouter>
    </StoreProvider>
  );
}
