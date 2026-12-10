# 04 — UI/UX Design Brief (Based on the Supplied Stitch ZIP)

## 1. Non-Negotiable UI Source of Truth

**The supplied Google Stitch ZIP is the visual source of truth.** Google AI Studio must use the same exported HTML structure, assets, imagery, design tokens, and rendered visual references as the base for the React + TypeScript implementation. Do not create a fresh generic e-commerce theme. Do not redesign or replace the Stitch visual system. Wire real routes, data, authentication, forms, and interactions while preserving the existing visual appearance.

Where a new functional element is required by this document (the website order action, the updated checkout submission, mobile adaptations, and the missing Admin Orders screen), add it using existing Stitch components, colors, typography, spacing, button styles, and admin shell. Do not change unrelated layout or decorative styling.

## 2. ZIP Review Findings

The uploaded ZIP includes:
- `00_stitch_ui_prompts_4.md`
- `your_store/DESIGN.md`
- 31 screen folders with `code.html` and `screen.png`

The Stitch prompt inventory defines 32 screens. The ZIP is missing the separate **Admin Orders** screen (`/admin/orders`). Implement it by reusing the established Admin Dashboard, Admin Order Details, Admin WhatsApp Orders, Admin Products, and Admin Customers visual patterns.

The ZIP does not include separately exported mobile screen folders/screenshots. Some HTML files include viewport metadata and responsive breakpoint classes, but mobile UI must still be deliberately completed and QA-tested at mobile and tablet widths.

## 3. Actual Exported Visual Language

The rendered screens show a clean, premium, commerce-focused layout:
- Deep navy header/admin navigation and dark hero panels.
- Emerald/green primary shopping actions.
- Pale cool-gray page backgrounds and white content surfaces.
- Restrained borders and shadows.
- Product photography in clear grid/card layouts.
- Dense but organised admin tables, cards, KPIs, and forms.
- Clear distinction between storefront pages and the admin application.

### Color token reference

The machine-readable token section in `your_store/DESIGN.md` and the Tailwind config in the exported HTML contain values including:

| Token | Exported value |
|---|---|
| `surface` / `background` | `#f7f9fc` |
| `surface-container-lowest` | `#ffffff` |
| `primary` | `#001126` |
| `primary-container` | `#14263d` |
| `secondary` | `#006c4f` |
| `secondary-container` | `#88f4c9` |
| `tertiary-container` | `#391f00` |
| `on-surface` | `#191c1e` |
| `on-surface-variant` | `#44474d` |
| `outline` | `#74777e` |
| `outline-variant` | `#c4c6cd` |
| `error` | `#ba1a1a` |

**Important discrepancy:** some explanatory prose in `DESIGN.md` refers to `#14263D`, `#0B8F6B`, `#F4A340`, `#F6F8FB`, and other values that do not match the machine-readable tokens/HTML config exactly. Preserve the actual rendered screens and the actual HTML utility/config values as primary. Do not globally replace the palette with a guessed set of values. If token cleanup is required, keep it visually pixel-consistent with the screenshots.

### Typography

`DESIGN.md` specifies Inter with Noto Naskh Arabic fallback. Some supplied screenshots render with a serif-like appearance, so verify font loading and rendered output rather than blindly changing typography. Maintain the screenshot's current hierarchy and line lengths. Ensure Urdu glyphs render correctly and do not fall back to missing-character boxes.

### Spacing and shape

- Preserve the exported spacing rhythm and alignment.
- Use consistent 4px/8px scale where present in the source.
- Keep the supplied restrained card radii, borders, shadows, and button heights.
- Do not introduce excessive gradients, glassmorphism, oversized pill controls, or new visual themes.

## 4. Screen-to-Route Mapping

Use the exact route/screen names defined in `01_PRD.md` and `03_App_Flow.md`. The available ZIP folders follow these names:

| ZIP screen folder | Route |
|---|---|
| `home_desktop` | `/` |
| `category_listing_desktop` | `/category/:slug` |
| `search_results_desktop` | `/search` |
| `product_details_desktop` | `/product/:slug` |
| `shopping_cart_desktop` | `/cart` |
| `checkout_desktop` | `/checkout` |
| `whatsapp_order_handoff_desktop` | `/order/whatsapp-handoff` |
| `order_tracking_desktop` | `/track-order` |
| `customer_sign_in_registration_desktop` | `/account` |
| `customer_account_dashboard_desktop` | `/account/dashboard` |
| `customer_order_details_desktop` | `/account/orders/:id` |
| `wishlist_desktop` | `/wishlist` |
| `product_comparison_desktop` | `/compare` |
| `help_center_contact_desktop` | `/help` |
| `admin_sign_in_desktop` | `/admin/login` |
| `admin_dashboard_desktop` | `/admin` |
| `admin_products_desktop` | `/admin/products` |
| `admin_add_edit_product_desktop` | `/admin/products/new`, `/admin/products/:id/edit` |
| `admin_categories_desktop` | `/admin/categories` |
| **Missing: Admin Orders** | `/admin/orders` |
| `admin_order_details_desktop` | `/admin/orders/:id` |
| `admin_whatsapp_orders_desktop` | `/admin/whatsapp-orders` |
| `admin_inventory_desktop` | `/admin/inventory` |
| `admin_customers_desktop` | `/admin/customers` |
| `admin_coupons_promotions_desktop` | `/admin/marketing/coupons` |
| `admin_homepage_content_desktop` | `/admin/content` |
| `admin_reviews_desktop` | `/admin/reviews` |
| `admin_analytics_reports_desktop` | `/admin/reports` |
| `admin_shipping_settings_desktop` | `/admin/settings/shipping` |
| `admin_payment_store_settings_desktop` | `/admin/settings/store` |
| `admin_users_roles_desktop` | `/admin/team` |
| `admin_notifications_desktop` | `/admin/notifications` |

## 5. Required Shopping CTA Updates

These actions are explicit functional additions. They must be visible, distinct, and consistent with the current design system.

### Home
- Keep the existing hero `Shop Now` action and make it navigate to the product catalogue/featured products.
- Keep other promotion actions only when their destination and promotion data are real.
- Make product-card purchase actions easy to find without making the page cluttered.

### Product cards
- Add a visible `Order Now` button that opens website checkout with the selected product and default/selected variant.
- Keep a compact Add to Cart action/icon where appropriate.
- Do not put a WhatsApp action on every card if it causes visual clutter; WhatsApp remains prominent on Product Details and Cart.

### Product Details
- Preserve `Add to Cart`.
- Change the current `Buy Now` label to **`Order Now`** while preserving its existing website checkout intent.
- Preserve/add the separate **`Order on WhatsApp`** button.
- Ensure the two routes are unmistakable: `Order Now` goes to website checkout; `Order on WhatsApp` opens the WhatsApp handoff.
- On mobile, use a well-spaced sticky bottom purchase bar with `Order Now` and a WhatsApp action where it fits without covering content.

### Shopping Cart
- Preserve the separate `Proceed to Checkout` and `Order via WhatsApp` actions.
- Make the first the website checkout route and the second the WhatsApp route.

### Checkout
- Add/implement a primary **`Place Order`** action that creates and saves a genuine website order through the backend.
- After successful persistence, show the order number and status `Pending Confirmation`.
- Show **`Confirm on WhatsApp`** as the next action to contact the store with the saved order number and summary.
- Do not force website customers to use WhatsApp merely to create the database order. WhatsApp is the store's final manual confirmation channel, not a substitute for website order persistence.
- Keep the online payment UI disabled until actual gateway setup is complete.

## 6. Global Components and Interaction Rules

- Storefront header and footer must remain consistent across public pages.
- Admin sidebar/top bar must remain consistent across every admin screen.
- Use reusable product cards, price blocks, stock badges, filter controls, quantity steppers, cart summary, checkout forms, status badges, admin tables, confirmation dialogs, and toast/alert patterns.
- Use explicit loading, empty, disabled, error, and success states.
- Keep product imagery consistent with the supplied screens until the later image workflow replaces placeholders.
- All links/buttons must have real route/action handlers. No inert controls.

## 7. Mobile, Tablet, and RTL Requirements

Because separate mobile exports are absent, adapt the exported UI into responsive layouts while preserving the same design system:
- 360px and 390px mobile widths: compact header, usable search, easy-to-tap CTAs, stacked checkout, no horizontal overflow.
- 768px tablet: flexible navigation and two-column/stacked content as appropriate.
- 1024px and 1440px desktop: retain the Stitch layouts and proportions.
- Convert admin tables to responsive cards or contained horizontal tables on narrow screens.
- Mobile product page must keep price, stock, variant, quantity, `Order Now`, and `Order on WhatsApp` understandable and reachable.
- Support Urdu RTL using layout direction, mirrored navigation/arrows, aligned forms, and Urdu font fallback. Do not mirror product imagery or non-directional icons.

## 8. Accessibility and Content Integrity

- Visible keyboard focus, appropriate contrast, labelled inputs, alt text, and accessible button names.
- Use semantic headings and form labels.
- No fake urgency, fabricated countdowns, false stock warnings, invented reviews, or false payment success states.
- Promotions/countdowns must use configured real start/end dates.
- All store contact values remain editable settings; do not invent a real phone number/address.

## 9. Visual QA Checklist

- Compare all available final pages against each supplied `screen.png` and `code.html`.
- Verify the shared storefront and admin shells.
- Verify color, typography, spacing, borders, shadows, product images, and responsive composition.
- Add and visually verify the missing Admin Orders screen.
- Test 360px, 390px, 768px, 1024px, and 1440px layouts.
- Verify both purchase CTAs and the website checkout success state.
- Confirm that the UI remains stable when real data replaces demo content.
