# 00_Stitch_UI_Prompts.md

## Google Stitch UI Design Prompts — E-Commerce Store (Website Builder v6)

**Document purpose:** This file is the first deliverable in the Website Builder v6 workflow. Use it only to design the complete responsive UI in Google Stitch. Do not create the six Project Main Documents yet. Those will be prepared only after the Stitch UI ZIP has been generated, reviewed, and approved.

---

## A. Project Overview

- **Project type:** Responsive, multi-category e-commerce store for customers in Pakistan.
- **Temporary brand name:** `YOUR STORE` (replace after the business name/logo are confirmed).
- **Store model:** A general/multi-category online store. Product examples may include electronics, fashion, home, beauty, and accessories, but the design must remain category-neutral and easy to adapt.
- **Target market:** Pakistan.
- **Currency:** Pakistani Rupee (PKR / Rs.).
- **Primary devices:** Mobile and desktop; tablet layouts should also adapt cleanly.
- **Roles:** Public visitor, registered customer, store admin, and authorised staff member.
- **Primary order channels:** Website checkout and WhatsApp.
- **Final order confirmation rule:** A customer may browse and build a cart on the website. On submitting checkout, the website should create/save an order record with a pending WhatsApp-confirmation status and open WhatsApp with a pre-filled order summary. The customer sends that message; the store team confirms the order on WhatsApp and updates the order in the Admin Dashboard. The interface must make it clear that opening WhatsApp or creating the pending record is not itself confirmation that the store has accepted the order.
- **Single order-management view:** Website-originated orders that move to WhatsApp and direct WhatsApp orders should be visible in the Admin Dashboard, with clear source/channel labels. The design should allow staff to record and manage direct WhatsApp orders manually. Do not imply that WhatsApp automation/API is already connected.
- **Payments:** Cash on Delivery is the initial visible payment method. Include a clean, configurable Online Payment option in the UI, but show it as unavailable/disabled or “Available soon” until a payment gateway is configured. Do not show fake payment-success states.
- **Languages:** English is the provisional primary UI language. Make the design localization-ready for Urdu, including RTL alignment, navigation, forms, tables, and icons. Do not mix Urdu and English within the same label. Add a visible language switcher where appropriate.

### Provisional assumptions to confirm later

1. The store is multi-category because the exact product niche has not yet been selected.
2. The store will initially use Cash on Delivery and WhatsApp-based final order confirmation.
3. Brand name, logo, exact product categories, delivery charges, support number, and final brand colours are not yet supplied. Use editable placeholders and do not invent real contact details.

---

## B. Global Design Direction

Apply this design system consistently to **every screen and every batch**. Treat this section as the shared visual source of truth for the Stitch design.

### Visual style

Create a premium, trustworthy, modern Pakistani e-commerce experience. The store should feel polished and established, not like a generic template. Use a clean editorial layout, strong product photography, clear hierarchy, generous whitespace, compact but readable information, and confident calls to action. Avoid excessive gradients, glassmorphism, neon colours, oversized rounded cards, clutter, and decorative animations.

### Provisional colour palette

- **Primary / deep navy:** `#14263D`
- **Primary hover / dark navy:** `#0E1B2B`
- **Brand action / emerald:** `#0B8F6B`
- **Brand action hover:** `#087456`
- **Warm highlight / amber:** `#F4A340`
- **Page background:** `#F6F8FB`
- **Surface / card:** `#FFFFFF`
- **Main text:** `#1F2937`
- **Secondary text:** `#64748B`
- **Borders / dividers:** `#E2E8F0`
- **Success:** `#15803D`
- **Warning:** `#D97706`
- **Error:** `#DC2626`
- **WhatsApp accent:** `#25D366` (use only for WhatsApp-related actions/statuses, not as the overall brand colour).

Colours are provisional and must be easy to update globally when the final brand identity is supplied.

### Typography

- English: Inter or a visually similar modern sans-serif.
- Urdu-ready fallback: Noto Naskh Arabic or another legible Urdu-supporting font.
- Use clear type hierarchy: bold page titles, medium section headings, readable body text, and compact labels.
- Keep prices and order numbers highly legible; use tabular numerals where possible.

### Layout and spacing

- Desktop target frame: 1440 px wide; content max-width around 1280 px.
- Mobile target frame: 390 px wide; support narrow screens down to 360 px.
- Tablet: adapt navigation, grids, and admin tables without horizontal overflow.
- Use a consistent spacing scale based on 4/8 px increments.
- Cards: mostly 10–14 px corner radius, subtle border, very restrained shadow.
- Buttons and inputs: consistent height, spacing, focus states, disabled states, and clear labels.
- Use a 12-column desktop grid where useful; keep content aligned to a common container.

### Shared customer-site shell

- Slim announcement strip for offers/delivery information (editable content).
- Header with logo placeholder, search, account, wishlist, and cart.
- Category navigation on desktop; compact menu/search controls on mobile.
- On mobile, use a clear menu drawer and a compact bottom navigation only where it improves usability.
- Footer with About, Contact, Help, Policies, social links, and editable store contact placeholders.
- Keep a clear WhatsApp support entry point, without covering important content.

### Shared admin shell

- Desktop: left sidebar navigation, top bar with page title/breadcrumbs, search, notifications, and admin profile.
- Mobile: compact top bar and collapsible navigation drawer; tables become readable cards or stacked rows.
- Use the same admin shell and navigation order throughout all admin screens.
- Admin pages should feel like a serious management product: dense enough for work but not cramped.

### Components and states

Design reusable components for product cards, price blocks, sale badges, stock badges, rating summaries, quantity steppers, filters, forms, tables, status chips, confirmation dialogs, toast messages, pagination, empty states, loading skeletons, and error states.

For every relevant screen, include:
- Default state.
- Empty state where applicable.
- Loading state where applicable.
- Validation/error state where applicable.
- Disabled/unavailable state where applicable.
- Success/confirmation state where applicable.

Use realistic sample content and PKR prices, but mark all product names, prices, and images as replaceable demo content. Do not use lorem ipsum. Do not invent a real business address, phone number, email address, payment account, courier account, or social handle.

### Product imagery and icons

- Use high-quality, consistent product/lifestyle imagery appropriate for a multi-category shop.
- Keep product image backgrounds clean and product-focused.
- Use one consistent outline icon family (Lucide-like) with consistent stroke weight.
- Do not create separate visual styles for individual batches.
- Use image placeholders only where a real business/product asset will be supplied later; show a polished placeholder treatment, not broken-image icons.

### Accessibility and usability

- Maintain readable contrast and minimum comfortable text sizes.
- Include visible keyboard focus states.
- Use clear form labels; do not rely only on placeholders.
- Make touch targets comfortably sized on mobile.
- Do not communicate order status by colour alone; always include text labels.
- Ensure Urdu RTL mode can mirror layout correctly without reversing product images or numeric values incorrectly.

---

## C. Complete Screen Inventory

**Total screens: 32** (each screen must have both a Desktop and a Mobile design frame; tablet should be responsive/adaptive).

| # | Screen Name | Role | Route / Screen ID | Purpose | Batch |
|---:|---|---|---|---|---:|
| 1 | Home | Public | `/` — `Home` | Store landing page, promotions, categories, and featured products | 1 |
| 2 | Category Listing | Public | `/category/:slug` — `CategoryListing` | Browse products in a category with filters and sorting | 1 |
| 3 | Search Results | Public | `/search` — `SearchResults` | Search products and refine results | 1 |
| 4 | Product Details | Public | `/product/:slug` — `ProductDetails` | Product gallery, variants, details, stock, and purchase actions | 1 |
| 5 | Shopping Cart | Public / Customer | `/cart` — `ShoppingCart` | Review cart items, quantities, discounts, and totals | 1 |
| 6 | Checkout | Customer / Guest | `/checkout` — `Checkout` | Capture customer, address, delivery, and payment preference | 2 |
| 7 | WhatsApp Order Handoff | Customer / Guest | `/order/whatsapp-handoff` — `WhatsAppOrderHandoff` | Explain pending order and launch WhatsApp with pre-filled order details | 2 |
| 8 | Order Tracking | Public / Customer | `/track-order` — `OrderTracking` | Track an order using order number and phone number | 2 |
| 9 | Customer Sign In & Registration | Public / Customer | `/account` — `CustomerAuth` | Customer login, registration, and password recovery | 2 |
| 10 | Customer Account Dashboard | Customer | `/account/dashboard` — `CustomerDashboard` | Overview of customer profile, recent orders, and saved items | 2 |
| 11 | Customer Order Details | Customer | `/account/orders/:id` — `CustomerOrderDetails` | Customer-facing order summary and status timeline | 3 |
| 12 | Wishlist | Customer | `/wishlist` — `Wishlist` | Saved products and move-to-cart actions | 3 |
| 13 | Product Comparison | Public / Customer | `/compare` — `ProductComparison` | Compare selected products side by side | 3 |
| 14 | Help Center & Contact | Public | `/help` — `HelpCenter` | FAQs, contact options, policies, and WhatsApp support | 3 |
| 15 | Admin Sign In | Admin | `/admin/login` — `AdminLogin` | Secure admin/staff sign-in | 3 |
| 16 | Admin Dashboard | Admin | `/admin` — `AdminDashboard` | Store overview, KPIs, alerts, and recent orders | 4 |
| 17 | Admin Products | Admin | `/admin/products` — `AdminProducts` | Product list, search, filters, and bulk actions | 4 |
| 18 | Admin Add / Edit Product | Admin | `/admin/products/new` and `/admin/products/:id/edit` — `AdminProductEditor` | Create and edit product details, images, variants, and stock | 4 |
| 19 | Admin Categories | Admin | `/admin/categories` — `AdminCategories` | Manage categories and subcategories | 4 |
| 20 | Admin Orders | Admin | `/admin/orders` — `AdminOrders` | Unified order list across website and WhatsApp channels | 4 |
| 21 | Admin Order Details | Admin | `/admin/orders/:id` — `AdminOrderDetails` | Review, confirm, update, and manage one order | 5 |
| 22 | Admin WhatsApp Orders | Admin | `/admin/whatsapp-orders` — `AdminWhatsAppOrders` | Manage direct WhatsApp orders and website-to-WhatsApp handoffs | 5 |
| 23 | Admin Inventory | Admin | `/admin/inventory` — `AdminInventory` | Stock levels, low-stock alerts, and stock adjustments | 5 |
| 24 | Admin Customers | Admin | `/admin/customers` — `AdminCustomers` | Customer directory and customer details | 5 |
| 25 | Admin Coupons & Promotions | Admin | `/admin/marketing/coupons` — `AdminCoupons` | Create and manage discount codes and campaigns | 5 |
| 26 | Admin Homepage Content | Admin | `/admin/content` — `AdminContent` | Manage hero banners, promotional sections, and homepage blocks | 6 |
| 27 | Admin Reviews | Admin | `/admin/reviews` — `AdminReviews` | Moderate customer reviews and ratings | 6 |
| 28 | Admin Analytics & Reports | Admin | `/admin/reports` — `AdminReports` | Sales, orders, product, and channel performance reports | 6 |
| 29 | Admin Shipping Settings | Admin | `/admin/settings/shipping` — `AdminShippingSettings` | Delivery zones, fees, courier details, and tracking settings | 6 |
| 30 | Admin Payment & Store Settings | Admin | `/admin/settings/store` — `AdminStoreSettings` | Store identity, currency, payment options, and checkout settings | 6 |
| 31 | Admin Users & Roles | Admin | `/admin/team` — `AdminUsersRoles` | Manage staff accounts and permission levels | 7 |
| 32 | Admin Notifications | Admin | `/admin/notifications` — `AdminNotifications` | Order alerts, stock alerts, and system notifications | 7 |

---

## D. Batch-wise Google Stitch Prompts

### How to use these prompts

1. Open Google Stitch and start one project for this store.
2. Submit **Batch 1** first. Then submit Batches 2–7 in order, preferably in the same Stitch project so visual consistency is retained.
3. Each batch prompt asks for the five listed screens (the last batch has two screens).
4. For **every screen**, generate a separate Desktop frame (1440 px) and Mobile frame (390 px). Keep the screen name and role visible in the frame/page naming.
5. Do not combine several screens into one long mockup. Each screen must be independently reviewable.
6. Preserve the global design system, shared header/footer/admin shell, and navigation patterns across all batches.
7. If Stitch cannot generate desktop and mobile variants in one operation, generate the desktop and mobile versions separately using the same batch prompt and exact screen IDs.
8. Use realistic demo content and mark it as editable. Do not fabricate business contact details or real integrations.
9. Once all 32 screens are complete and reviewed, export the full UI code as a ZIP. Do not prepare the six Project Main Documents until that ZIP has been reviewed and approved.

---

## BATCH 1 — Customer Storefront, Product Discovery & Cart (Screens 1–5)

### Copy-paste prompt for Google Stitch

```text
Design Batch 1 of a premium, responsive, multi-category Pakistani e-commerce store called “YOUR STORE” (temporary placeholder brand). Create exactly these five screens as separate, named screens: Home, Category Listing, Search Results, Product Details, and Shopping Cart.

IMPORTANT OUTPUT REQUIREMENT:
For EACH of the five screens, create BOTH:
1. Desktop design frame at 1440 px wide.
2. Mobile design frame at 390 px wide (also ensure it adapts to 360 px).
Keep each screen independently reviewable and use the exact screen names provided. Do not combine different screens into one page. Tablet must adapt cleanly.

GLOBAL DESIGN SYSTEM — apply to every screen in this batch:
- Premium, trustworthy, modern e-commerce visual design for Pakistan. Clean editorial layout, strong product photography, clear hierarchy, restrained shadows, generous whitespace, and highly usable shopping interactions.
- Colours: deep navy #14263D, navy hover #0E1B2B, emerald #0B8F6B, emerald hover #087456, amber #F4A340, background #F6F8FB, white surface #FFFFFF, text #1F2937, secondary text #64748B, border #E2E8F0, WhatsApp accent #25D366 only for WhatsApp actions.
- Typography: Inter-style sans serif; readable sizing and strong hierarchy. Keep labels, product names, and PKR prices legible.
- Spacing based on 4/8 px increments; card radius 10–14 px; buttons and inputs consistent; subtle shadows only.
- English is the provisional default language. Make all layouts localization-ready for Urdu RTL, including mirrored navigation and forms. Add a language switcher where suitable; do not mix Urdu and English within one label.
- Currency is PKR / Rs. Use realistic demo product content and prices. Product names, images, and prices are editable placeholders. Do not invent a real phone number, address, email, or social handle.
- Use a shared customer header: slim editable announcement strip, logo placeholder “YOUR STORE”, prominent search, account, wishlist, and cart controls. Desktop has category navigation; mobile has a clean menu/search arrangement. Use a consistent footer with About, Help, Contact, and Policies.
- Use high-quality, clean product photos across generic categories such as electronics, fashion, home, beauty, and accessories. Keep the store multi-category, not niche-specific.
- Include focus, hover, active, disabled, loading, empty, and error states where relevant. Use a consistent outline icon family. Ensure accessible contrast and touch-friendly mobile controls.

SCREEN 1 — Home (`/`, ID: Home):
- Desktop: announcement bar; full header and category navigation; polished hero banner with editable headline, short supporting copy, primary “Shop Now” CTA and secondary offer CTA; category icon/image tiles; featured products; best sellers; new arrivals; one promotional campaign strip; trust/service highlights (COD availability, support, delivery information as editable claims); customer review preview; newsletter/updates area only with clear consent; full footer.
- Mobile: compact header with menu, logo, search, account/cart access; hero stacked with well-cropped image and large CTA; horizontal category carousel; two-column product cards; compact promo banner; readable trust highlights; mobile-friendly footer.
- Include visible product cards with image, title, rating summary, current price, optional old price and sale badge, stock label when needed, wishlist icon, and quick add action.
- Use believable placeholder copy, not lorem ipsum. Do not state guaranteed delivery times or unverified free-shipping claims.

SCREEN 2 — Category Listing (`/category/:slug`, ID: CategoryListing):
- Category title, breadcrumb, concise category description, result count, and category banner/image.
- Desktop: left filter sidebar with price range, availability, brand, rating, and relevant product attributes; sort control; active-filter chips; 3–4 column product grid; pagination/load-more.
- Mobile: filter and sort open in bottom sheets/drawers; selected filters shown as removable chips; two-column product grid; sticky filter/sort bar that does not obscure content.
- Include clear no-results state with “Clear filters” action and a loading skeleton.

SCREEN 3 — Search Results (`/search`, ID: SearchResults):
- Search query shown in the search field; results count; suggestions or recent searches when query is empty; autocomplete overlay concept; typo/no-result state with related categories.
- Desktop: results grid with filters and sorting. Mobile: compact search-first header, filter/sort drawer, two-column results.
- Product cards must match Home and Category Listing exactly. Show clear empty, loading, and error states.

SCREEN 4 — Product Details (`/product/:slug`, ID: ProductDetails):
- Breadcrumb; multi-image gallery with thumbnails; product title, rating/review count, SKU placeholder, current PKR price, optional crossed-out price and discount badge; clear stock status.
- Show variants such as colour/size only when applicable; quantity stepper; “Add to Cart” primary action; “Buy Now” secondary action; “Order on WhatsApp” distinct WhatsApp action; wishlist control.
- Include delivery/location estimate input as an editable UI concept (do not promise an exact ETA); product description, specifications, shipping/returns information, reviews, and related products.
- On mobile, product gallery first, concise price/variant block, and a sticky bottom purchase bar that does not cover content.
- Show out-of-stock and unavailable-variant states. Clearly distinguish Website Cart actions from WhatsApp ordering.

SCREEN 5 — Shopping Cart (`/cart`, ID: ShoppingCart):
- List cart items with thumbnail, product/variant details, unit price, quantity stepper, line total, remove/save-for-later action.
- Order summary with subtotal, discount/coupon field, delivery-charge estimate (marked subject to address), and estimated total. Do not invent tax or shipping rates.
- Primary “Proceed to Checkout” CTA; secondary “Continue Shopping”; optional “Order via WhatsApp” action with concise explanation.
- Empty cart state with “Explore Products” CTA; invalid/out-of-stock item state; coupon invalid/success feedback.
- Mobile: stacked item cards, clear summary, thumb-friendly quantity controls, and a sticky checkout action without hiding cart content.

NAVIGATION / INTERACTIONS:
- Home category/product cards navigate to Category Listing or Product Details.
- Header search opens Search Results.
- Product Details “Add to Cart” updates Shopping Cart; “Buy Now” proceeds toward checkout; wishlist icon routes to Wishlist (designed in a later batch).
- Shopping Cart “Proceed to Checkout” routes to Checkout (designed in Batch 2).
- Preserve the same shared header, product card, price, button, icon, and footer components across all five screens.

Deliver polished, implementation-minded UI frames, not wireframes. Prioritise consistency and responsive behaviour.
```

---

## BATCH 2 — Checkout, WhatsApp Handoff, Tracking & Customer Access (Screens 6–10)

### Copy-paste prompt for Google Stitch

```text
Continue the existing “YOUR STORE” multi-category Pakistani e-commerce Stitch project. Design Batch 2 as five separate, named screens: Checkout, WhatsApp Order Handoff, Order Tracking, Customer Sign In & Registration, and Customer Account Dashboard.

Create BOTH a 1440 px Desktop frame and a 390 px Mobile frame for EACH screen (support 360 px too). Do not combine screens. Match Batch 1 exactly: same design system, shared customer header/footer, product cards, typography, spacing, buttons, icons, and responsive rules.

GLOBAL DESIGN SYSTEM:
- Deep navy #14263D; navy hover #0E1B2B; emerald #0B8F6B; amber #F4A340; background #F6F8FB; white #FFFFFF; main text #1F2937; secondary #64748B; border #E2E8F0; WhatsApp-only accent #25D366.
- Premium, calm, trustworthy Pakistani online-store look. Inter-style English typography, clean spacing, 10–14 px card radius, subtle shadows, accessible contrast, clear focus/disabled/error states.
- Currency PKR / Rs. English is provisional default; all screens must be localization-ready for Urdu RTL. Use realistic editable demo data. Never invent real business contact details, delivery guarantees, payment account details, or courier tracking data.
- Keep the shared customer header and footer consistent with Batch 1, but simplify them appropriately during checkout/auth flows to reduce distraction.

CRITICAL ORDER BUSINESS RULE — reflect this accurately in the UI:
A website checkout submission creates/saves a pending order record and then opens WhatsApp with a pre-filled order summary. The customer must send that WhatsApp message. The store team confirms the order on WhatsApp and updates its status in the Admin Dashboard. The order is NOT confirmed merely because the customer clicked Place Order or WhatsApp opened. Display the status “Awaiting WhatsApp Confirmation” until the store confirms it. Do not imply an automated WhatsApp API integration is already active.

SCREEN 6 — Checkout (`/checkout`, ID: Checkout):
- Build a clear, low-friction checkout layout with progress indicator: Cart → Details → WhatsApp Confirmation.
- Form fields: customer full name, mobile number, optional email, province/region, city, area, street/full address, optional delivery instructions. Use clear labels and field validation.
- Order summary on desktop sidebar and mobile collapsible summary: products, variants, quantities, subtotal, coupon discount, delivery charge marked “calculated from address / confirmed by store”, estimated total.
- Payment choice: Cash on Delivery as the initial active option. Online Payment appears as “Available soon” or disabled until configured; do not present it as working.
- Primary CTA: “Continue to WhatsApp to Confirm Order” (or “Place Order & Open WhatsApp”) with helper text explaining the order remains pending until the store confirms it.
- Show validation, loading, save-failed, and address-required states. Include a privacy reassurance without making unsupported legal promises.

SCREEN 7 — WhatsApp Order Handoff (`/order/whatsapp-handoff`, ID: WhatsAppOrderHandoff):
- Clear success-in-progress page, not a confirmed-order success page. Heading: “Your order details are ready” and status chip “Awaiting WhatsApp Confirmation”.
- Show a generated demo order reference, items, variants, quantities, customer contact/address summary, payment preference, and order total.
- Prominent green “Open WhatsApp & Send Message” button. Explain that WhatsApp will open with a pre-filled message and the customer must press Send.
- Secondary actions: “Copy Order Details”, “View Order Status”, and “Back to Store”.
- Include an explicit note: “Your order is not confirmed until our store team replies and confirms it on WhatsApp.”
- Provide a fallback if WhatsApp cannot open: copied message instructions and support/contact placeholder without fake details.
- Design mobile first with a large clear CTA; desktop uses a centred confirmation panel.

SCREEN 8 — Order Tracking (`/track-order`, ID: OrderTracking):
- Search form for order number and phone number; clear privacy note; “Track Order” button.
- Result view with order reference, placed date (demo content), order channel badge (Website → WhatsApp / Direct WhatsApp), current status, and vertical progress timeline: Pending WhatsApp Confirmation, Confirmed, Processing, Shipped, Out for Delivery, Delivered. Include Cancelled/Returned alternative states.
- Pending state must explain that the store has not yet confirmed the order. Do not show fabricated courier scan events or a real tracking URL.
- Include invalid order/phone mismatch, loading, not-found, and successful lookup states.

SCREEN 9 — Customer Sign In & Registration (`/account`, ID: CustomerAuth):
- A calm split or centred auth layout with brand mark, sign-in tab, create-account tab, phone/email field, password field, show/hide password, remember option, forgot-password link, and clear validation.
- Registration fields: name, mobile, email optional, password, confirm password, consent checkbox linked to policies (placeholder links only).
- Password recovery state with reset request confirmation; do not expose whether an account exists.
- Offer guest checkout as an alternative; do not force registration to buy.
- Mobile: one-column, readable fields, keyboard-safe spacing.

SCREEN 10 — Customer Account Dashboard (`/account/dashboard`, ID: CustomerDashboard):
- Customer greeting with editable placeholder name, profile summary, quick links, recent orders, order status chips, saved addresses, wishlist count, and account navigation.
- Desktop: side account menu and main content; mobile: stacked cards and compact account navigation.
- Empty state for first-time customer with “Start Shopping” CTA; show pending WhatsApp confirmation orders clearly.
- Include secure sign-out action and a profile-edit entry point.

NAVIGATION:
- Shopping Cart proceeds to Checkout.
- Checkout saves a pending order then leads to WhatsApp Order Handoff.
- Handoff links to Order Tracking and Customer Account Dashboard when appropriate.
- Order Tracking can be used without signing in.
- Customer Auth leads to Customer Dashboard after successful sign-in/registration.
- Keep labels and status names consistent with the exact wording above.
```

---

## BATCH 3 — Customer Orders, Wishlist, Compare, Help & Admin Login (Screens 11–15)

### Copy-paste prompt for Google Stitch

```text
Continue the existing “YOUR STORE” multi-category Pakistani e-commerce Stitch project. Design exactly these five separate screens: Customer Order Details, Wishlist, Product Comparison, Help Center & Contact, and Admin Sign In.

For every screen create a separate Desktop frame at 1440 px and Mobile frame at 390 px (support 360 px). Use exact screen names. Maintain the established global design system and customer-site shell. Admin Sign In should introduce the same admin visual language that will continue in later batches.

GLOBAL DESIGN SYSTEM:
- Deep navy #14263D, emerald #0B8F6B, amber #F4A340, background #F6F8FB, white #FFFFFF, text #1F2937, secondary #64748B, border #E2E8F0, WhatsApp accent #25D366 only for WhatsApp-related actions.
- Inter-style sans serif, premium clean layout, consistent 4/8 px spacing, 10–14 px corner radius, subtle shadows, clear focus/disabled/error states, high contrast.
- PKR currency, English provisional default, Urdu RTL-ready layouts. All sample content is editable. Never invent actual business contacts, legal claims, or live order/tracking data.

SCREEN 11 — Customer Order Details (`/account/orders/:id`, ID: CustomerOrderDetails):
- Customer account shell with breadcrumb and order reference, date placeholder, source/channel badge, payment method, delivery address summary, item list, quantity and price, subtotal/discount/shipping/total breakdown.
- Prominent status timeline using shared labels: Awaiting WhatsApp Confirmation, Confirmed, Processing, Shipped, Out for Delivery, Delivered. Include Cancelled/Returned variants.
- For pending orders, show “Continue on WhatsApp” action and clear explanation that the store still needs to confirm. For confirmed orders, show the latest status and tracking placeholder only if available.
- Include help/support link, print/download invoice visual action, and reorder action.
- Responsive desktop side summary and mobile stacked details.

SCREEN 12 — Wishlist (`/wishlist`, ID: Wishlist):
- Saved product grid using the exact product card style from Batch 1; show product title, image, rating, PKR price, stock state, remove-from-wishlist, and add-to-cart action.
- Empty wishlist illustration/state with “Explore Products” CTA.
- Mobile two-column grid and touch-friendly controls.

SCREEN 13 — Product Comparison (`/compare`, ID: ProductComparison):
- Comparison table for up to three products with aligned images, titles, prices, ratings, availability, key specifications, and clear differences.
- Desktop: side-by-side comparison columns with sticky product labels if appropriate. Mobile: horizontal comparison that remains usable, with a clear selected-product switcher; avoid uncontrolled page-wide horizontal overflow.
- Add/remove product controls and empty comparison state with “Choose Products” CTA.
- Use generic category-aware attribute rows; show “Not specified” rather than inventing unknown specifications.

SCREEN 14 — Help Center & Contact (`/help`, ID: HelpCenter):
- Searchable FAQ/help landing page; grouped topics such as Orders, WhatsApp Confirmation, Payments, Shipping, Returns, Account, and Products.
- Contact cards for WhatsApp Support (placeholder number/link), email placeholder, and contact form. Do not make up actual contact details.
- Explain the order confirmation policy: after website checkout, the customer must send the prepared WhatsApp message; the store confirms separately. Direct WhatsApp orders can also be managed by the store.
- Include accordion FAQ interactions, form validation/success/error states, business hours as editable placeholder (do not invent hours), and links to Privacy, Terms, and Returns pages as placeholders.
- Keep support approachable and professional, not cluttered.

SCREEN 15 — Admin Sign In (`/admin/login`, ID: AdminLogin):
- Distinct secure admin login page consistent with the deep-navy/emerald brand system but clearly separate from customer login.
- Brand/logo placeholder, “Store Admin” heading, email/username, password, show/hide, remember device, sign-in button, password recovery link, and security note.
- Include invalid credentials, validation, loading, and locked/disabled states.
- Do not include public self-registration. Do not display a real admin email or password. Add responsive mobile layout.

NAVIGATION:
- Customer Dashboard links to Customer Order Details and Wishlist.
- Product cards can be added to Product Comparison.
- Help is accessible from the customer footer and order screens.
- Admin Sign In opens the Admin Dashboard after successful authentication (dashboard designed in Batch 4).
- Preserve shared components and exact order-status wording.
```

---

## BATCH 4 — Admin Overview, Product Catalogue, Categories & Unified Orders (Screens 16–20)

### Copy-paste prompt for Google Stitch

```text
Continue the existing “YOUR STORE” multi-category Pakistani e-commerce project. Design exactly these five ADMIN screens as separate, named screens: Admin Dashboard, Admin Products, Admin Add / Edit Product, Admin Categories, and Admin Orders.

For each screen create Desktop (1440 px) and Mobile (390 px, minimum 360 px) variants. Use the same admin shell across all five screens. The admin is a serious store-management workspace, visually consistent with the customer brand but denser and task-oriented. Do not redesign the customer storefront.

GLOBAL ADMIN DESIGN SYSTEM:
- Deep navy #14263D, emerald #0B8F6B, amber #F4A340, page background #F6F8FB, white surfaces, text #1F2937, secondary #64748B, borders #E2E8F0; use red #DC2626 for destructive/error states and WhatsApp green #25D366 only for WhatsApp channel cues.
- Inter-style typography; clear data hierarchy; consistent spacing, 10–12 px card radius, subtle shadows, readable compact tables, consistent badges and icons.
- Desktop shell: fixed/collapsible left sidebar with logo and navigation; top header with page title/breadcrumb, global search, notification icon, and profile menu. Sidebar items: Dashboard, Products, Categories, Orders, WhatsApp Orders, Inventory, Customers, Coupons, Content, Reviews, Reports, Settings, Team.
- Mobile shell: compact top bar and slide-out navigation drawer; convert wide tables into stacked cards or compact responsive tables without page overflow.
- Use PKR for money. Use realistic demo records marked as replaceable. Never invent real customers' personal information, business contacts, courier data, or gateway credentials.
- Include page loading, empty, error, success-toast, confirmation-dialog, and disabled states where relevant.

SCREEN 16 — Admin Dashboard (`/admin`, ID: AdminDashboard):
- KPI cards: Gross Sales, Orders, Average Order Value, Pending Confirmation, Low Stock Products. Use illustrative demo numbers clearly replaceable; avoid implying real analytics.
- Sales trend chart with selectable date range; order-status breakdown; best-selling products; recent orders table with order number, customer placeholder, amount, channel, status, and date.
- Attention panel for “Awaiting WhatsApp Confirmation” and low-stock alerts.
- Quick actions: Add Product, View Orders, Update Stock, Create Coupon.
- Maintain clear whitespace and information hierarchy; mobile rearranges cards and chart into a vertical dashboard.

SCREEN 17 — Admin Products (`/admin/products`, ID: AdminProducts):
- Product management table with thumbnail, product name/SKU, category, price, sale price, stock, status, featured flag, and actions.
- Search, filter by category/status/stock, sort, pagination, select rows, bulk publish/archive/delete with confirmation. Primary “Add Product” action.
- Include empty catalogue state, no-results state, low-stock/out-of-stock badges, and bulk-action feedback.
- Mobile transforms each row into a clean product card with key data and overflow action menu.

SCREEN 18 — Admin Add / Edit Product (`/admin/products/new`, `/admin/products/:id/edit`, ID: AdminProductEditor):
- Professional form with sections/tabs: Basic Information; Product Images; Pricing; Inventory/SKU; Category; Variants (size/colour/options); Shipping Details (weight/dimensions, optional); SEO; Visibility/Featured.
- Image upload zone with preview thumbnails, reorder/remove controls, cover image selection, upload progress, and file validation state.
- Fields for product name, slug, short/long description, regular price, sale price, SKU, quantity, category/subcategory, tags, stock status, variant values, and publish/draft.
- Sticky desktop save bar; mobile section accordions and bottom save action. Clearly show unsaved-changes warning and validation errors.
- Do not invent specific mandatory shipping attributes for every category; make optional/category-dependent fields clear.

SCREEN 19 — Admin Categories (`/admin/categories`, ID: AdminCategories):
- Manage categories/subcategories in a hierarchical table or tree with category image, name, slug, parent category, product count, visibility, and actions.
- Add/edit category drawer or modal with image upload, name, description, parent selector, order, visibility, and SEO fields.
- Reorder categories using a clear drag affordance; include delete confirmation and warning if products are assigned.
- Empty state and mobile-friendly nested list/cards.

SCREEN 20 — Admin Orders (`/admin/orders`, ID: AdminOrders):
- Unified order list containing orders from both sources: “Website → WhatsApp” and “Direct WhatsApp”. Show the source in a clear channel badge.
- Columns: order reference, customer, date, total PKR, channel, payment preference, order status, and actions.
- Search by order/customer/phone; filters for date, status, channel, and payment method; tabs or filter chips for All, Awaiting WhatsApp Confirmation, Confirmed, Processing, Shipped, Delivered, Cancelled/Returned.
- Quick actions: open details, mark as reviewed, and update status where permitted. Confirmation required for important actions.
- Clearly distinguish pending confirmation from confirmed orders. Mobile list becomes readable order cards.

NAVIGATION:
- Sidebar links navigate to the corresponding admin routes from the screen inventory.
- Dashboard recent-order rows open Admin Order Details (Batch 5).
- Products opens Product Editor for Add/Edit.
- Categories and Orders remain accessible from persistent sidebar.
- Keep the admin shell, navigation order, status chip style, and table style identical across future batches.
```

---

## BATCH 5 — Admin Order Operations, WhatsApp Inbox, Inventory & Customers (Screens 21–25)

### Copy-paste prompt for Google Stitch

```text
Continue the existing “YOUR STORE” admin workspace. Design exactly these five named Admin screens: Admin Order Details, Admin WhatsApp Orders, Admin Inventory, Admin Customers, and Admin Coupons & Promotions.

For each screen create both Desktop 1440 px and Mobile 390 px frames (support 360 px). Use the exact same admin sidebar, top bar, navigation, colours, typography, tables, badges, forms, and responsive behaviour established in Batch 4. Do not redesign the admin shell.

GLOBAL ADMIN DESIGN SYSTEM:
- Deep navy #14263D; emerald #0B8F6B; amber #F4A340; background #F6F8FB; white #FFFFFF; text #1F2937; muted #64748B; border #E2E8F0; error #DC2626; WhatsApp cue #25D366.
- Premium professional admin UI, clean compact density, consistent outline icons, accessible contrast, visible keyboard focus, 10–12 px card radius, restrained shadows.
- PKR currency. Use clearly replaceable demo data, never real personal/contact information or fabricated courier/payment events.
- Mobile: sidebar drawer; tables become stacked cards or responsive rows. Include loading, empty, validation, error, confirmation, and success states as appropriate.

SCREEN 21 — Admin Order Details (`/admin/orders/:id`, ID: AdminOrderDetails):
- Order reference and created date, order-source badge, current status chip, customer details, phone contact action, delivery address, items with variants/qty/prices, discount, delivery fee, total, and payment preference.
- Prominent order timeline and internal notes/activity history.
- For website-originated orders, show “Awaiting WhatsApp Confirmation” until staff confirms. Show a “Open WhatsApp Chat” action using a placeholder contact link concept; do not include a real number. Staff can mark Confirmed only after the customer’s WhatsApp message/conversation has been checked.
- For direct WhatsApp orders, show source “Direct WhatsApp” and a staff-entered order summary.
- Status actions with confirmation: Confirm, Processing, Shipped, Out for Delivery, Delivered, Cancelled, Returned. Show tracking number/courier fields only when relevant and entered.
- Include print invoice, copy order summary, internal note, and customer contact action. Make destructive/cancel actions visually distinct.

SCREEN 22 — Admin WhatsApp Orders (`/admin/whatsapp-orders`, ID: AdminWhatsAppOrders):
- A focused inbox/work queue for WhatsApp-originating order activity. Use a two-column desktop layout if useful: order/conversation list and selected order preview; mobile becomes list then detail.
- Tabs/filters: Website Handoff Pending, Direct WhatsApp Orders, Awaiting Reply, Confirmed, All.
- List items show order reference, customer placeholder, time/date, source type, order amount, and status.
- Selected detail panel shows item summary, customer/address details captured by staff or website handoff, message preview, copy summary, and actions: Open WhatsApp Chat (placeholder action), Mark WhatsApp Message Received, Confirm Order, and Add Note.
- Include clear empty inbox, no messages connected, and manual-entry states. Explicitly indicate that this is an admin tracking/work queue; do not imply a live WhatsApp API inbox or automatic message sync exists.

SCREEN 23 — Admin Inventory (`/admin/inventory`, ID: AdminInventory):
- Stock table with product, SKU, category, available quantity, stock status, low-stock threshold, and last updated.
- Search, filter by category/status, low-stock-only toggle, sort, pagination, and “Adjust Stock” action.
- Stock adjustment modal/drawer with add/remove/set quantity, reason, note, and confirmation. Include audit-history preview.
- Highlight low stock and out of stock with both text and colour. Show empty and low-stock alert states.
- Mobile stock cards with clear quantity and quick adjust action.

SCREEN 24 — Admin Customers (`/admin/customers`, ID: AdminCustomers):
- Customer table/list with customer name placeholder, mobile/email placeholder, total orders, total spent PKR, last order date, and account status.
- Search and filters; customer detail side panel/drawer with order history, addresses, notes, and contact actions.
- Do not reveal full sensitive information unnecessarily; use masked demo phone/email values.
- Empty state and mobile customer cards.

SCREEN 25 — Admin Coupons & Promotions (`/admin/marketing/coupons`, ID: AdminCoupons):
- Coupon list with code, discount type (percentage/fixed), value, start/end date, usage count/limit, minimum order, status, and actions.
- Create/edit coupon form with code, discount type/value, validity dates, usage limit, minimum cart amount, product/category eligibility, and active/paused state.
- Promo banner preview may be included as a secondary panel, but homepage content management remains in Batch 6.
- Validation for expired dates, duplicate-code state, disabled state, and delete/pause confirmation.
- Use PKR and clearly labelled demo content.

NAVIGATION:
- Admin Orders rows open Admin Order Details.
- Order Details can link to Admin WhatsApp Orders when channel relates to WhatsApp.
- Inventory can navigate to the corresponding Product Editor.
- Customer list opens customer detail within the same screen.
- Coupons are reachable from persistent sidebar.
```

---

## BATCH 6 — Admin Content, Reviews, Reports, Shipping & Store Settings (Screens 26–30)

### Copy-paste prompt for Google Stitch

```text
Continue the existing “YOUR STORE” admin workspace. Design exactly these five named screens: Admin Homepage Content, Admin Reviews, Admin Analytics & Reports, Admin Shipping Settings, and Admin Payment & Store Settings.

Create Desktop 1440 px and Mobile 390 px frames for each screen (support 360 px). Maintain the precise admin shell and design system established in Batches 4–5. These are production-minded management screens, not generic dashboards.

GLOBAL ADMIN DESIGN SYSTEM:
- Deep navy #14263D, emerald #0B8F6B, amber #F4A340, background #F6F8FB, white surfaces, text #1F2937, secondary #64748B, border #E2E8F0, red #DC2626 for destructive/error, WhatsApp green #25D366 only for WhatsApp-related cues.
- Inter-style typography, consistent spacing, 10–12 px card radius, restrained shadow, accessible contrast, visible focus and validation states.
- Same admin sidebar and top bar. Mobile navigation drawer; forms become stacked sections; tables/cards adapt without horizontal overflow.
- All content, numbers, store details, rates, and contact information are editable placeholders. Do not invent actual credentials, bank account details, courier account IDs, business address, support contact, or guaranteed delivery times.

SCREEN 26 — Admin Homepage Content (`/admin/content`, ID: AdminContent):
- Manage homepage hero banners and promotional sections: thumbnail/preview, title, supporting text, CTA label/link, desktop/mobile image, display order, active dates, visibility, and status.
- Add/edit banner panel with image upload/preview, crop guidance, alt text, schedule, CTA, and save/publish controls.
- Manage category tiles and featured product sections with selection controls.
- Include draft/published/scheduled states, image validation, empty state, and unsaved-changes warning.
- Provide preview of how a banner appears on desktop and mobile, matching storefront style.

SCREEN 27 — Admin Reviews (`/admin/reviews`, ID: AdminReviews):
- Review moderation table/cards with product, rating, short review excerpt, customer placeholder, date, published/pending/hidden status, and action menu.
- Filters by rating, status, product, and date; search; review detail drawer.
- Actions: approve/publish, hide, flag, and reply (reply field may be a UI concept; do not imply an external message was sent).
- Include no-review state, moderation confirmation, and mobile stacked cards.

SCREEN 28 — Admin Analytics & Reports (`/admin/reports`, ID: AdminReports):
- Date-range filter and KPI cards for sales, orders, average order value, delivered orders, cancelled/returned orders, and channel split.
- Visualisations: sales over time, orders by status, sales/orders by channel (Website → WhatsApp vs Direct WhatsApp), top products, and category performance.
- Provide CSV/export report visual action and loading/no-data states.
- Clearly label numbers as illustrative demo data. Do not claim real analytics or profit unless a cost/margin dataset is supplied. Keep charts readable on mobile.

SCREEN 29 — Admin Shipping Settings (`/admin/settings/shipping`, ID: AdminShippingSettings):
- Delivery configuration UI: service enable/disable, regions/cities/zones, editable delivery charges, free-delivery threshold (optional), estimated delivery text as editable informational copy, and COD availability by zone.
- Courier integration section with selectable provider placeholder cards (e.g. “Courier Provider 1”, “Courier Provider 2”), connection status, credentials masked, tracking settings, and “Configure Integration” CTA.
- Do not show actual API keys or pretend a courier connection exists. Use “Not connected” state until configured.
- Include save settings, unsaved changes, validation, and mobile stacked sections.

SCREEN 30 — Admin Payment & Store Settings (`/admin/settings/store`, ID: AdminStoreSettings):
- Store profile: store name, logo upload, support email/phone placeholders, business address placeholder, default currency PKR, language preference, time zone setting, and social links placeholders.
- Checkout/order rules: enable guest checkout, COD toggle, online payment toggle (show not configured until gateway connected), and require WhatsApp final confirmation toggle clearly ON by default.
- WhatsApp order settings: store WhatsApp contact field placeholder, pre-filled message template preview, order reference display, and explanatory note. Do not reveal real secrets or invent a phone number.
- Payment gateway connection cards for JazzCash, Easypaisa, card gateway/other providers as “Not connected / Configure” placeholders. Never show fake connected state, payment success, API credentials, or bank account details.
- Save changes, validation, connection states, and responsive mobile layout.

NAVIGATION:
- Content, Reviews, Reports, Shipping Settings, and Store Settings remain accessible from the persistent admin sidebar.
- Banner preview should visually match the customer Home screen.
- Store settings should make it clear that WhatsApp final confirmation is enabled as the provisional core order rule.
```

---

## BATCH 7 — Admin Team & Notifications (Screens 31–32)

### Copy-paste prompt for Google Stitch

```text
Complete the “YOUR STORE” admin workspace by designing the final two screens: Admin Users & Roles and Admin Notifications.

Create each as a separate named screen with Desktop (1440 px) and Mobile (390 px, support 360 px) frames. Use exactly the same admin sidebar, top bar, navigation, typography, spacing, colours, cards, tables, buttons, and responsive behaviour used in Batches 4–6. Do not create a new visual style.

GLOBAL ADMIN DESIGN SYSTEM:
- Deep navy #14263D, emerald #0B8F6B, amber #F4A340, background #F6F8FB, white surfaces, text #1F2937, secondary #64748B, border #E2E8F0, error #DC2626.
- Inter-style type, compact but readable admin density, restrained shadows, 10–12 px radius, accessible contrast and visible focus states.
- Same persistent admin navigation. Mobile uses collapsible navigation and stacked responsive cards.
- Use masked/fictional demo identities only. Never display actual credentials, private contact information, or secrets.

SCREEN 31 — Admin Users & Roles (`/admin/team`, ID: AdminUsersRoles):
- Staff directory with name placeholder, masked email, role, access status, last active (demo), and actions.
- Add/invite staff modal with name, email placeholder, role selector, and permission summary.
- Show role examples such as Owner, Administrator, Order Manager, Product Manager, and Support Agent. Display permission descriptions for products, orders, WhatsApp order handling, customers, reports, settings, and team management.
- Include active/invited/disabled status, resend invitation visual action, edit role, deactivate confirmation, and empty state.
- Make the highest-privilege role visually clear. Do not include public self-signup or real account credentials.

SCREEN 32 — Admin Notifications (`/admin/notifications`, ID: AdminNotifications):
- Notification centre with tabs/filters: All, Orders, WhatsApp Confirmation, Inventory, Payments, System.
- Notification rows/cards with icon, concise message, timestamp placeholder, read/unread state, related order/product reference, and action link.
- Examples: “New website order awaiting WhatsApp confirmation”, “Direct WhatsApp order added”, “Product is low in stock”, “Order marked as shipped”. Use illustrative demo notifications only.
- Actions: mark as read, mark all as read, filter, and open related screen. Include empty notification state and mobile-friendly stacked cards.
- Do not imply real push/email/WhatsApp notifications are connected; this is the admin in-app notification UI concept.

NAVIGATION:
- Admin Users & Roles is accessible only from the Team sidebar item.
- Admin Notifications is accessible from the top-bar notification icon and sidebar item.
- Notification links open the relevant Admin Order Details, Admin WhatsApp Orders, or Admin Inventory screen.
- Preserve the exact screen IDs and route names supplied in the screen inventory.
```

---

## E. Cross-Batch Consistency Checklist

After each batch, verify:

- The same temporary brand placeholder, colour palette, typography, spacing, button styles, card styles, icon family, and image treatment are used.
- Customer screens share the same header, category navigation, footer, product-card pattern, and mobile navigation approach.
- Admin screens share the same sidebar order, top bar, page title/breadcrumb pattern, status chips, form styles, table styles, and mobile drawer.
- Every screen has a Desktop and Mobile design frame and retains the exact Screen Name / ID in the frame name.
- Product prices consistently use PKR / Rs.; no USD prices appear.
- Order source labels are consistent: `Website → WhatsApp` and `Direct WhatsApp`.
- Pending and confirmed order states are not confused. `Awaiting WhatsApp Confirmation` is not the same as `Confirmed`.
- The website checkout handoff clearly tells customers to send the prepared WhatsApp message and wait for store confirmation.
- Admin WhatsApp Orders does not pretend to be a live WhatsApp API inbox.
- No made-up real phone numbers, business address, payment credentials, courier account IDs, or social handles appear.
- No important mobile action is hidden behind a sticky bar, drawer, or oversized element.
- Urdu RTL can be supported without breaking layout, product images, or numeric data.

### Fix prompt template (use only when a batch has a visual inconsistency)

```text
Please revise only the identified screens/components in the current “YOUR STORE” Stitch project. Preserve all approved layouts and do not redesign unrelated screens. Match the established global design tokens exactly: navy #14263D, emerald #0B8F6B, amber #F4A340, background #F6F8FB, typography, 4/8 px spacing, card radius, button styles, icon family, and shared navigation. Keep both Desktop (1440 px) and Mobile (390 px) versions aligned. Fix only these specific issues: [WRITE THE EXACT ISSUES]. Preserve the exact screen names and IDs from 00_Stitch_UI_Prompts.md.
```

---

## F. Final Export Instructions

When all 32 screens are complete:

1. Review all batches for visual consistency and correct navigation.
2. Confirm that every screen has both Desktop and Mobile versions.
3. Apply any targeted fixes using the template above.
4. Export/download the complete UI code ZIP from Google Stitch.
5. Name the ZIP: `YOUR_STORE_UI_Stitch.zip` (replace `YOUR_STORE` when the final brand name is decided).
6. Upload that approved ZIP to Google Drive.
7. Connect Google AI Studio to the Google Drive location containing the ZIP.
8. Provide the ZIP to the assistant for a full screen/code review.
9. Only after the UI ZIP is reviewed and approved, prepare the six Project Main Documents: `01_PRD.md`, `02_TRD.md`, `03_App_Flow.md`, `04_UI_UX_Design_Brief.md`, `05_Backend_Schema.md`, and `06_Implementation_Plan.md`.

**Important v6 rule:** The Stitch UI ZIP becomes the visual source of truth. The later `04_UI_UX_Design_Brief.md` must be based on the approved Stitch output. Do not generate the six Project Main Documents before the UI ZIP has been reviewed and approved.

---

## G. Next Step After This File

The user's next action is to generate the screens in Google Stitch batch-by-batch (1–5, 6–10, 11–15, 16–20, 21–25, 26–30, 31–32), export the final UI ZIP, and share the ZIP for review. Once the ZIP is reviewed and approved, continue with the remaining Website Builder v6 workflow.
