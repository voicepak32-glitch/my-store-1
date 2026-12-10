# 05 — Backend Schema (Supabase PostgreSQL Plan)

> This is a planning specification. It does not create the Supabase project or database. The actual schema, RLS, storage, functions, and auth settings must be created later from this document and verified against the latest application code.

## 1. Naming and Data Rules

- Use `snake_case` for schema objects and fields.
- Primary keys use `uuid` with `gen_random_uuid()` unless Supabase Auth requires the user UUID.
- Timestamps use `timestamptz` in UTC; default `now()`.
- Prices use `numeric(12,2)` and currency is explicitly `PKR` for this store version.
- Use foreign keys and indexes for all lookup/join paths.
- Use soft archive (`is_active` / `archived_at`) where historical orders must retain references.
- Order item price/name/SKU/variant values are immutable snapshots.

## 2. Enums

```sql
create type public.app_role as enum ('owner', 'admin', 'staff', 'customer');
create type public.order_source as enum ('website_checkout', 'whatsapp_handoff', 'manual_whatsapp');
create type public.order_status as enum (
  'pending_confirmation', 'confirmed', 'processing', 'shipped',
  'out_for_delivery', 'delivered', 'cancelled', 'returned'
);
create type public.payment_method as enum ('cod', 'bank_transfer', 'jazzcash', 'easypaisa', 'card');
create type public.payment_status as enum ('pending', 'paid', 'failed', 'refunded', 'partially_refunded');
create type public.whatsapp_confirmation_status as enum (
  'pending', 'link_opened', 'customer_message_confirmed', 'store_confirmed', 'not_required'
);
create type public.review_status as enum ('pending', 'approved', 'rejected');
create type public.notification_type as enum ('new_order', 'low_stock', 'order_update', 'review', 'system');
```

## 3. Tables

### 3.1 `profiles`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | PK, FK → `auth.users.id`, on delete cascade |
| `full_name` | text | nullable initially |
| `phone` | text | nullable; normalised to international format where possible |
| `role` | `app_role` | not null, default `customer`; owner/admin changes only through trusted admin operation |
| `is_active` | boolean | not null, default true |
| `created_at` | timestamptz | default now() |
| `updated_at` | timestamptz | default now() |

Index: `role`, `phone` (unique only if business rules require and verified).

### 3.2 `categories`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | PK |
| `parent_id` | uuid | nullable FK → `categories.id` |
| `name` | text | not null |
| `slug` | text | not null, unique |
| `description` | text | nullable |
| `image_path` | text | nullable; Supabase Storage path |
| `sort_order` | integer | default 0 |
| `is_active` | boolean | default true |
| `created_at`, `updated_at` | timestamptz | default now() |

Index: `parent_id`, `is_active`, `sort_order`.

### 3.3 `products`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | PK |
| `category_id` | uuid | FK → `categories.id`, nullable only for uncategorised draft |
| `name` | text | not null |
| `slug` | text | not null, unique |
| `sku` | text | nullable, unique when present |
| `short_description` | text | nullable |
| `description` | text | nullable |
| `price` | numeric(12,2) | not null, check >= 0 |
| `compare_at_price` | numeric(12,2) | nullable, check >= price when supplied |
| `stock_quantity` | integer | not null, default 0, check >= 0 |
| `track_inventory` | boolean | default true |
| `low_stock_threshold` | integer | default 5, check >= 0 |
| `weight_grams` | integer | nullable, check >= 0 |
| `is_active` | boolean | default false until published |
| `is_featured` | boolean | default false |
| `is_best_seller` | boolean | default false |
| `seo_title` | text | nullable |
| `seo_description` | text | nullable |
| `created_at`, `updated_at` | timestamptz | default now() |

Indexes: `category_id`, `is_active`, `is_featured`, `is_best_seller`, `created_at`, text-search index for name/description as appropriate.

### 3.4 `product_images`

- `id uuid PK`
- `product_id uuid FK → products.id ON DELETE CASCADE`
- `storage_path text NOT NULL`
- `alt_text text`
- `sort_order integer NOT NULL DEFAULT 0`
- `is_primary boolean NOT NULL DEFAULT false`
- `created_at timestamptz DEFAULT now()`

Index: `(product_id, sort_order)`; enforce at most one primary image per product where feasible.

### 3.5 `product_variants`

- `id uuid PK`
- `product_id uuid NOT NULL FK → products.id ON DELETE CASCADE`
- `sku text UNIQUE` (nullable if not supplied)
- `label text NOT NULL` (e.g., colour/size option label)
- `attributes jsonb NOT NULL DEFAULT '{}'`
- `price_adjustment numeric(12,2) NOT NULL DEFAULT 0`
- `stock_quantity integer NOT NULL DEFAULT 0 CHECK >= 0`
- `is_active boolean NOT NULL DEFAULT true`
- `created_at`, `updated_at timestamptz`

Index: `product_id`, `is_active`.

### 3.6 `addresses`

- `id uuid PK`
- `customer_id uuid NOT NULL FK → profiles.id ON DELETE CASCADE`
- `label text`, `recipient_name text`, `phone text NOT NULL`
- `city text NOT NULL`, `area text`, `address_line text NOT NULL`, `postal_code text`, `delivery_instructions text`
- `is_default boolean NOT NULL DEFAULT false`
- `created_at`, `updated_at timestamptz`

Index: `(customer_id, is_default)`.

### 3.7 `carts` and `cart_items`

`carts`: `id uuid PK`, `customer_id uuid FK → profiles.id nullable`, `session_key text nullable`, `currency text NOT NULL DEFAULT 'PKR'`, timestamps.  
`cart_items`: `id uuid PK`, `cart_id uuid FK → carts.id ON DELETE CASCADE`, `product_id uuid FK → products.id`, `variant_id uuid FK → product_variants.id nullable`, `quantity integer NOT NULL CHECK > 0`, timestamps.  
Use a unique constraint on cart/product/variant combination. Guest cart may remain local initially; DB cart sync is optional.

### 3.8 `coupons`

- `id uuid PK`
- `code text NOT NULL UNIQUE`
- `description text`
- `discount_type text NOT NULL CHECK IN ('fixed','percentage')`
- `discount_value numeric(12,2) NOT NULL CHECK > 0`
- `minimum_order_amount numeric(12,2) DEFAULT 0`
- `maximum_discount_amount numeric(12,2) nullable`
- `starts_at timestamptz`, `ends_at timestamptz`
- `usage_limit integer nullable`, `per_customer_limit integer nullable`
- `usage_count integer NOT NULL DEFAULT 0`
- `is_active boolean NOT NULL DEFAULT true`
- `created_at`, `updated_at timestamptz`

### 3.9 `orders`

| Column | Type | Rules |
|---|---|---|
| `id` | uuid | PK |
| `order_number` | text | not null, unique, server-generated, human-readable |
| `customer_id` | uuid | nullable FK → `profiles.id` |
| `customer_name` | text | not null |
| `customer_phone` | text | not null |
| `customer_email` | text | nullable |
| `shipping_city` | text | not null |
| `shipping_area` | text | nullable |
| `shipping_address` | text | not null |
| `postal_code` | text | nullable |
| `delivery_instructions` | text | nullable |
| `source` | `order_source` | not null |
| `status` | `order_status` | not null default `pending_confirmation` |
| `whatsapp_confirmation_status` | `whatsapp_confirmation_status` | not null default `pending` |
| `payment_method` | `payment_method` | not null default `cod` |
| `payment_status` | `payment_status` | not null default `pending` |
| `currency` | text | not null default `PKR` |
| `subtotal` | numeric(12,2) | not null check >= 0 |
| `discount_total` | numeric(12,2) | not null default 0 check >= 0 |
| `shipping_fee` | numeric(12,2) | not null default 0 check >= 0 |
| `grand_total` | numeric(12,2) | not null check >= 0 |
| `coupon_id` | uuid | nullable FK → `coupons.id` |
| `customer_note` | text | nullable |
| `admin_note` | text | nullable; admin-only read/write |
| `idempotency_key` | text | not null for website submissions; unique per submission scope |
| `created_at`, `updated_at` | timestamptz | default now() |

Indexes: `order_number` unique, `(customer_id, created_at desc)`, `(status, created_at desc)`, `(source, created_at desc)`, `customer_phone`, `payment_status`.

### 3.10 `order_items`

- `id uuid PK`
- `order_id uuid NOT NULL FK → orders.id ON DELETE CASCADE`
- `product_id uuid FK → products.id nullable` (keep history if product removed)
- `variant_id uuid FK → product_variants.id nullable`
- `product_name_snapshot text NOT NULL`
- `sku_snapshot text nullable`
- `variant_snapshot jsonb NOT NULL DEFAULT '{}'`
- `unit_price numeric(12,2) NOT NULL CHECK >= 0`
- `quantity integer NOT NULL CHECK > 0`
- `line_total numeric(12,2) NOT NULL CHECK >= 0`
- `created_at timestamptz DEFAULT now()`

Index: `order_id`, `product_id`.

### 3.11 `order_status_history`

- `id uuid PK`
- `order_id uuid NOT NULL FK → orders.id ON DELETE CASCADE`
- `from_status order_status nullable`
- `to_status order_status NOT NULL`
- `note text nullable`
- `changed_by uuid FK → profiles.id nullable` (null for trusted system action)
- `created_at timestamptz DEFAULT now()`

Index: `(order_id, created_at)`.

### 3.12 `whatsapp_handoff_logs`

- `id uuid PK`
- `order_id uuid FK → orders.id nullable`
- `product_id uuid FK → products.id nullable`
- `handoff_type text CHECK IN ('product','cart','saved_order')`
- `target_phone text NOT NULL`
- `created_at timestamptz DEFAULT now()`
- `link_opened_at timestamptz nullable`
- `notes text nullable`

This log records that the site prepared/opened a handoff. It is **not evidence** that a message was sent or delivered.

### 3.13 `shipping_zones`

- `id uuid PK`
- `name text NOT NULL`
- `cities text[] NOT NULL DEFAULT '{}'`
- `fee numeric(12,2) NOT NULL DEFAULT 0 CHECK >= 0`
- `free_shipping_threshold numeric(12,2) nullable`
- `is_active boolean NOT NULL DEFAULT true`
- timestamps

### 3.14 `reviews`

- `id uuid PK`
- `product_id uuid NOT NULL FK → products.id ON DELETE CASCADE`
- `customer_id uuid NOT NULL FK → profiles.id`
- `order_item_id uuid FK → order_items.id nullable`
- `rating smallint NOT NULL CHECK BETWEEN 1 AND 5`
- `title text`, `body text`
- `status review_status NOT NULL DEFAULT 'pending'`
- `created_at`, `updated_at timestamptz`

Index: `(product_id, status, created_at desc)`, `(customer_id, created_at desc)`.

### 3.15 `wishlists` and `wishlist_items`

`wishlists`: `id uuid PK`, `customer_id uuid NOT NULL UNIQUE FK → profiles.id`, timestamps.  
`wishlist_items`: `id uuid PK`, `wishlist_id uuid NOT NULL FK → wishlists.id ON DELETE CASCADE`, `product_id uuid NOT NULL FK → products.id ON DELETE CASCADE`, `created_at timestamptz`, unique `(wishlist_id, product_id)`.

### 3.16 `homepage_banners`

- `id uuid PK`
- `title text NOT NULL`
- `subtitle text nullable`
- `image_path text nullable`
- `mobile_image_path text nullable`
- `cta_label text nullable`
- `cta_url text nullable`
- `starts_at`, `ends_at timestamptz nullable`
- `sort_order integer DEFAULT 0`
- `is_active boolean DEFAULT true`
- timestamps

### 3.17 `store_settings`

- `key text PK`
- `value jsonb NOT NULL`
- `updated_by uuid FK → profiles.id nullable`
- `updated_at timestamptz DEFAULT now()`

Store name, logo path, WhatsApp contact number, currency, announcement strip, enabled payment methods, and support content can be held here. Restrict reads/writes appropriately; expose only intended public settings through a safe view/function.

### 3.18 `notifications`

- `id uuid PK`
- `type notification_type NOT NULL`
- `title text NOT NULL`
- `body text NOT NULL`
- `related_order_id uuid FK → orders.id nullable`
- `recipient_id uuid FK → profiles.id nullable`
- `is_read boolean NOT NULL DEFAULT false`
- `created_at timestamptz DEFAULT now()`

### 3.19 `admin_audit_logs`

- `id uuid PK`
- `actor_id uuid FK → profiles.id nullable`
- `action text NOT NULL`
- `entity_type text NOT NULL`
- `entity_id uuid nullable`
- `before_data jsonb nullable`
- `after_data jsonb nullable`
- `reason text nullable`
- `created_at timestamptz DEFAULT now()`

Restrict to owner/admin readers; do not let ordinary staff rewrite audit entries.

## 4. Relationships

- `auth.users` 1:1 `profiles`
- `categories` 1:many child `categories`
- `categories` 1:many `products`
- `products` 1:many `product_images`, `product_variants`, `reviews`, `order_items`
- `profiles` 1:many `addresses`, `orders`, `reviews`
- `orders` 1:many `order_items`, `order_status_history`, `whatsapp_handoff_logs`
- `coupons` 1:many `orders`
- `profiles` 1:1 `wishlists`; `wishlists` 1:many `wishlist_items`

## 5. RLS and Authorization Requirements

Enable RLS on every table exposed through Supabase APIs.

### Public / anonymous
- Read only active categories and active products.
- Read only approved reviews and active public banners.
- Read only explicitly public store settings through a safe view/function.
- Cannot read customers, orders, addresses, payment records, admin notes, staff data, or audit logs.
- Cannot directly insert orders/order items using arbitrary totals. Use a trusted server function/RPC that validates all values.

### Authenticated customer
- Read/update only own profile fields allowed by policy; cannot update `role` or `is_active`.
- Manage own addresses, cart, wishlist.
- Read only own orders and own order items.
- Create eligible reviews for products they purchased; review moderation is required.
- Cannot change order status, totals, payment status, source, inventory, or admin notes.

### Owner/Admin/Staff
- Admin policies use a trusted role helper based on `profiles.role`.
- Owner has all store-management permissions.
- Admin gets approved operational permissions.
- Staff permissions must be limited by role checks; staff cannot promote themselves, change owner role, access secrets, or modify audit history.
- Only owner can assign/revoke privileged roles and change critical configuration.

### Tracking privacy
- Public tracking must use a trusted RPC/Edge Function that matches both order number and customer phone. Do not expose a public query that returns orders by order number alone.

## 6. Functions, Triggers, and Server Operations

Required trusted operations:

1. `create_website_order(...)`: validates product/variant IDs, active status, stock, current prices, coupon, delivery fee, and COD availability; calculates totals server-side; creates order/items in one transaction; applies idempotency; writes initial status history; returns order number and safe summary.
2. `create_whatsapp_handoff_order(...)`: optional trusted operation for a website-originated WhatsApp handoff when customer details are captured; writes `source='whatsapp_handoff'` and returns the saved order number before redirecting.
3. `create_manual_whatsapp_order(...)`: admin-only creation of orders received directly via WhatsApp; validates current data and stock.
4. `update_order_status(...)`: checks role and valid transition; writes status history and stock adjustments where applicable.
5. `adjust_inventory(...)`: admin-only stock adjustment with reason and audit log.
6. `track_order(...)`: verifies order number and phone, then returns limited safe tracking data.
7. `get_public_store_settings(...)`: returns only safe public settings.
8. Optional report functions/views for aggregated sales/channel/inventory metrics.

Triggers:
- Maintain `updated_at` on mutable rows.
- Create initial `order_status_history` for new order.
- Create admin notifications for new orders and low-stock threshold crossings.
- Keep review/rating aggregates in a safe, consistent way if cached.

## 7. Storage Buckets and Policies

| Bucket | Public? | Purpose |
|---|---|---|
| `product-media` | Public read for active product images; admin-only write | Product photos and variant images |
| `store-banners` | Public read for active banners; admin-only write | Homepage/promotional imagery |
| `review-media` | Private or controlled public read after moderation; customer upload with size/type limits | Customer review photos |

Set allowed MIME types, size limits, path conventions, and delete/update permissions. Use generated storage paths rather than arbitrary client paths.

## 8. Integrity and Operational Rules

- Never calculate authoritative order totals in the browser.
- Use database transactions/locking to prevent overselling during concurrent checkouts.
- Keep product/order snapshots for historical integrity.
- Use an idempotency key for website order creation.
- Avoid hard delete of products that are referenced by historical order items; archive instead.
- Treat WhatsApp link-open logs as handoff telemetry, not message delivery confirmation.
- COD is pending until collected; payment method selection is not payment proof.
- Any destructive schema/data migration requires review and backup before execution.
