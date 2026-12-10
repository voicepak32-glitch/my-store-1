# 03 — Application Flow and Screen Behaviour

## 1. Navigation and Route Contract

All route names below must match the approved Stitch inventory and remain consistent across frontend code, tests, and backend references.

| Screen | Route | Access |
|---|---|---|
| Home | `/` | Public |
| Category Listing | `/category/:slug` | Public |
| Search Results | `/search` | Public |
| Product Details | `/product/:slug` | Public |
| Shopping Cart | `/cart` | Public / Customer |
| Checkout | `/checkout` | Guest / Customer |
| WhatsApp Order Handoff | `/order/whatsapp-handoff` | Guest / Customer |
| Order Tracking | `/track-order` | Public with verification |
| Customer Sign In & Registration | `/account` | Public |
| Customer Account Dashboard | `/account/dashboard` | Customer |
| Customer Order Details | `/account/orders/:id` | Customer owner only |
| Wishlist | `/wishlist` | Customer; guest can use local state if supported |
| Product Comparison | `/compare` | Public / Customer |
| Help Center & Contact | `/help` | Public |
| Admin Sign In | `/admin/login` | Public login |
| Admin Dashboard | `/admin` | Admin roles |
| Admin Products | `/admin/products` | Admin roles |
| Admin Add / Edit Product | `/admin/products/new`, `/admin/products/:id/edit` | Admin roles |
| Admin Categories | `/admin/categories` | Admin roles |
| Admin Orders | `/admin/orders` | Admin roles; missing Stitch export, build from established admin shell |
| Admin Order Details | `/admin/orders/:id` | Admin roles |
| Admin WhatsApp Orders | `/admin/whatsapp-orders` | Admin roles |
| Admin Inventory | `/admin/inventory` | Admin roles |
| Admin Customers | `/admin/customers` | Admin roles |
| Admin Coupons & Promotions | `/admin/marketing/coupons` | Admin roles |
| Admin Homepage Content | `/admin/content` | Admin roles |
| Admin Reviews | `/admin/reviews` | Admin roles |
| Admin Analytics & Reports | `/admin/reports` | Admin roles |
| Admin Shipping Settings | `/admin/settings/shipping` | Owner/Admin |
| Admin Payment & Store Settings | `/admin/settings/store` | Owner/Admin |
| Admin Users & Roles | `/admin/team` | Owner; limited admin access if explicitly allowed |
| Admin Notifications | `/admin/notifications` | Admin roles |

## 2. Storefront Flow

```text
Home
 ├─ Category navigation → Category Listing → Product Details
 ├─ Search → Search Results → Product Details
 ├─ Featured/product card → Product Details
 ├─ Shop Now → featured/catalogue section
 ├─ Wishlist → Sign in (or local guest wishlist)
 └─ Cart → Shopping Cart
```

### Key screen interactions

**Home**
- Search submits to `/search?q=...`.
- Category cards open `/category/:slug`.
- Product cards open `/product/:slug`.
- `Shop Now` scrolls to or opens the product catalogue/featured listing.
- Header cart icon opens `/cart`; account opens `/account`; wishlist opens `/wishlist`.

**Category Listing / Search Results**
- Filters and sort update results without losing the current query/category.
- Product card `Order Now` routes directly to `/checkout` with that product/variant/quantity selected.
- Add to Cart adds the selection and shows a non-blocking cart confirmation.

**Product Details**
- Variant, quantity, gallery, stock, description, reviews, and shipping details are interactive.
- `Add to Cart` adds selected variant/quantity and remains on page with a clear confirmation.
- `Order Now` starts website checkout for that exact selection.
- `Order on WhatsApp` prepares the WhatsApp route/message with selected product, variant, quantity, current price, and product URL. It must not imply an order is confirmed.

**Shopping Cart**
- Quantity controls recalculate the cart using current trusted catalogue data.
- Remove item and coupon actions update totals.
- `Proceed to Checkout` opens `/checkout`.
- `Order via WhatsApp` opens `/order/whatsapp-handoff`; show an order summary and customer details before handoff if required by the current flow.
- Empty state has a clear `Continue Shopping` action.

## 3. Website Checkout and Order Confirmation Flow

```text
Shopping Cart / Product Order Now
  → Checkout
  → Validate customer details, address, stock, prices, delivery and payment method
  → Place Order
  → Trusted backend creates order + order items
  → Success state with order number and summary
  → Optional/primary “Confirm on WhatsApp” action
  → Admin sees source=website_checkout, status=pending_confirmation
  → Staff contacts/confirms with customer on WhatsApp
  → Admin updates order to confirmed
```

### Checkout form

Required: full name, phone/WhatsApp number, city, full address.  
Optional: email and delivery note.  
Payment: COD active initially; other methods disabled until configured.

### Place Order behaviour

- Disable the button while processing.
- Prevent duplicate submissions using an idempotency token/submission state.
- Revalidate totals and inventory on the backend.
- If successful, show the persisted order number and exact stored amount.
- Do not display success until the backend confirms order creation.
- `Confirm on WhatsApp` uses the persisted order number and a pre-filled summary. The order remains saved if the customer does not open WhatsApp.
- The initial order status is `pending_confirmation`; it is not presented as store-accepted until an authorised staff member confirms it.

### Failure states

- Invalid phone/address: inline field errors.
- Product no longer available: show affected item and refresh cart.
- Price/discount changed: show recalculated totals and ask customer to submit again.
- Network/server failure: preserve cart and entered form values; show retry state; do not create duplicate orders.
- WhatsApp not configured: keep the saved website order and show store contact setup/support fallback; do not discard the order.

## 4. WhatsApp Ordering Flow

```text
Product Details / Shopping Cart
  → Order on WhatsApp / Order via WhatsApp
  → WhatsApp Order Handoff
  → Show complete pre-filled message summary
  → Open WhatsApp with encoded message
  → Customer sends message themselves
  → Store team verifies message and confirms order
  → Staff creates/updates order record in Admin if not already saved
```

- The WhatsApp page explains that opening WhatsApp does not send the message automatically.
- If a pending order record was created before handoff, display its order number and store it as `whatsapp_handoff`.
- If the customer starts a direct chat independently, staff can create a `manual_whatsapp` order in Admin.
- Inbound WhatsApp automation is not part of the initial implementation; it requires official API/webhook setup.

## 5. Order Tracking and Customer Account

**Track Order**
- Collect order number and phone number.
- Verify both on the backend before returning any order information.
- Show limited status, date, item summary, and shipment reference; avoid exposing unrelated customer details.

**Customer Account**
- Sign in/register and password recovery.
- Dashboard shows recent orders, saved addresses, wishlist, and profile.
- Customer Order Details shows only that customer's order with status timeline and support action.
- Customer cannot change order/payment status.

## 6. Admin Authentication and Operations Flow

```text
Admin Login
  → Supabase Auth
  → Verify active profile + authorised role
  → Admin Dashboard
  ├─ Products → Add/Edit Product
  ├─ Categories
  ├─ Orders → Admin Order Details
  ├─ WhatsApp Orders
  ├─ Inventory
  ├─ Customers
  ├─ Coupons & Promotions
  ├─ Homepage Content
  ├─ Reviews
  ├─ Analytics & Reports
  ├─ Shipping Settings
  ├─ Payment & Store Settings
  ├─ Users & Roles (owner-controlled)
  └─ Notifications
```

### Admin Orders screen (`/admin/orders`)

This screen is listed in the supplied Stitch specification but absent from the ZIP. Create it with the same side navigation, header, colors, tables/cards, badges, spacing, and responsive rules as the existing admin screens.

Required elements:
- KPI summary: new/pending, confirmed, in progress, delivered (counts from real records only).
- Search by order number, customer name, and phone.
- Filters: date range, order status, payment status, source/channel.
- Table columns: order number, date, customer, total, source, payment, status, actions.
- Source badges: Website, WhatsApp Handoff, Manual WhatsApp.
- Click row opens `/admin/orders/:id`.
- Empty, loading, error, and no-results states.

### Admin order detail actions

- Review customer and delivery data.
- Review immutable item/price snapshots.
- Confirm order after actual contact/verification.
- Update status using valid transitions.
- Record staff note, courier/tracking number, and payment collection.
- Every important change creates a status-history/audit record.

### Manual WhatsApp order entry

- Staff can create an order with source `manual_whatsapp`.
- Capture customer name/phone, products/variants/quantities, delivery address, payment preference, and notes.
- Backend validates price and stock just as it does for website orders.

## 7. Order Status Transition Rules

`pending_confirmation → confirmed → processing → shipped → out_for_delivery → delivered`

Allowed alternative exits:
- `pending_confirmation → cancelled`
- `confirmed → cancelled`
- `processing → cancelled` only with required admin permission/reason and stock policy handling
- `delivered → returned` through an authorised return action

Do not allow arbitrary status jumps. A status change stores actor, timestamp, previous status, new status, and note.

## 8. UI States and Feedback

Every data-driven route must include:
- Loading/skeleton state.
- Empty state with a relevant next action.
- Error state with safe retry.
- Success confirmation.
- Disabled state for unavailable payment methods/settings.
- Permission-denied state for unauthorised admin routes.

Do not use fake countdowns, fabricated stock warnings, invented reviews, or misleading “people are buying now” indicators. Promotional urgency is allowed only when the promotion dates/stock values are real and configured by the owner.

## 9. Language and Direction

- English first; Urdu language toggle where the translation catalogue is available.
- Apply `dir="rtl"` for Urdu and ensure full layout mirroring.
- Do not mix two languages in one control label.
- Currency formatting must use PKR consistently.
