-- ============================================================================
-- YOUR STORE — E-COMMERCE v6 Supabase PostgreSQL & Storage Migration
-- Idempotent migration aligned with 05_Backend_Schema.md & E-COMMERCE v6.
-- Safe to run on an existing project without deleting existing data.
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Enums (idempotent creation)
do $$ begin create type public.app_role as enum ('owner', 'admin', 'staff', 'customer'); exception when duplicate_object then null; end $$;
do $$ begin create type public.order_source as enum ('website_checkout', 'whatsapp_handoff', 'manual_whatsapp'); exception when duplicate_object then null; end $$;
do $$ begin create type public.order_status as enum (
  'pending_confirmation', 'confirmed', 'processing', 'shipped',
  'out_for_delivery', 'delivered', 'cancelled', 'returned'
); exception when duplicate_object then null; end $$;
do $$ begin create type public.payment_method as enum ('cod', 'bank_transfer', 'jazzcash', 'easypaisa', 'card'); exception when duplicate_object then null; end $$;
do $$ begin create type public.payment_status as enum ('pending', 'paid', 'failed', 'refunded', 'partially_refunded'); exception when duplicate_object then null; end $$;
do $$ begin create type public.whatsapp_confirmation_status as enum (
  'pending', 'link_opened', 'customer_message_confirmed', 'store_confirmed', 'not_required'
); exception when duplicate_object then null; end $$;
do $$ begin create type public.review_status as enum ('pending', 'approved', 'rejected'); exception when duplicate_object then null; end $$;
do $$ begin create type public.notification_type as enum ('new_order', 'low_stock', 'order_update', 'review', 'system'); exception when duplicate_object then null; end $$;

-- 2. Utility Functions
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.normalize_pk_phone(raw text)
returns text
language plpgsql
immutable
as $$
declare
  digits text;
begin
  digits := regexp_replace(coalesce(raw, ''), '\D', '', 'g');
  if digits = '' then
    return '';
  end if;
  if left(digits, 4) = '0092' then
    return '92' || substr(digits, 5);
  end if;
  if left(digits, 2) = '92' then
    return digits;
  end if;
  if left(digits, 1) = '0' then
    return '92' || substr(digits, 2);
  end if;
  if length(digits) = 10 and left(digits, 1) = '3' then
    return '92' || digits;
  end if;
  return digits;
end;
$$;

-- 3. Core Tables (preserving 05_Backend_Schema.md table & column names)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  phone text,
  role public.app_role not null default 'customer',
  is_active boolean not null default true,
  permissions text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists permissions text[] not null default '{}';
create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_phone on public.profiles(phone);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references public.categories(id) on delete set null,
  name text not null,
  name_ur text,
  slug text not null unique,
  description text,
  image_path text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.categories add column if not exists name_ur text;
alter table public.categories add column if not exists seo_title text;
alter table public.categories add column if not exists seo_description text;
create index if not exists idx_categories_parent_active on public.categories(parent_id, is_active, sort_order);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  name_ur text,
  slug text not null unique,
  sku text unique,
  brand text,
  short_description text,
  description text,
  price numeric(12,2) not null check (price >= 0),
  compare_at_price numeric(12,2),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  track_inventory boolean not null default true,
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  weight_grams integer check (weight_grams is null or weight_grams >= 0),
  is_active boolean not null default false,
  is_featured boolean not null default false,
  is_best_seller boolean not null default false,
  is_new_arrival boolean not null default false,
  badge_text text,
  rating_avg numeric(3,2) not null default 4.8,
  rating_count integer not null default 0,
  specs jsonb not null default '{}'::jsonb,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.products add column if not exists name_ur text;
alter table public.products add column if not exists brand text;
alter table public.products add column if not exists is_new_arrival boolean not null default false;
alter table public.products add column if not exists badge_text text;
alter table public.products add column if not exists rating_avg numeric(3,2) not null default 4.8;
alter table public.products add column if not exists rating_count integer not null default 0;
alter table public.products add column if not exists specs jsonb not null default '{}'::jsonb;
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_flags on public.products(is_active, is_featured, is_best_seller, created_at desc);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  storage_path text not null,
  alt_text text,
  sort_order integer not null default 0,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_product_images_order on public.product_images(product_id, sort_order);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text unique,
  label text not null,
  attributes jsonb not null default '{}'::jsonb,
  price_adjustment numeric(12,2) not null default 0,
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_product_variants_product on public.product_variants(product_id, is_active);

create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  label text,
  recipient_name text,
  phone text not null,
  city text not null,
  area text,
  address_line text not null,
  postal_code text,
  delivery_instructions text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_addresses_customer on public.addresses(customer_id, is_default);

create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.profiles(id) on delete cascade,
  session_key text,
  currency text not null default 'PKR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  variant_id uuid references public.product_variants(id) on delete set null,
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, product_id, variant_id)
);

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description text,
  discount_type text not null check (discount_type in ('fixed', 'percentage')),
  discount_value numeric(12,2) not null check (discount_value > 0),
  minimum_order_amount numeric(12,2) not null default 0,
  maximum_discount_amount numeric(12,2),
  starts_at timestamptz,
  ends_at timestamptz,
  usage_limit integer,
  per_customer_limit integer,
  usage_count integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create sequence if not exists public.order_number_seq start with 94822 increment by 1;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  shipping_city text not null,
  shipping_area text,
  shipping_address text not null,
  postal_code text,
  delivery_instructions text,
  source public.order_source not null default 'website_checkout',
  status public.order_status not null default 'pending_confirmation',
  whatsapp_confirmation_status public.whatsapp_confirmation_status not null default 'pending',
  payment_method public.payment_method not null default 'cod',
  payment_status public.payment_status not null default 'pending',
  currency text not null default 'PKR',
  subtotal numeric(12,2) not null check (subtotal >= 0),
  discount_total numeric(12,2) not null default 0 check (discount_total >= 0),
  shipping_fee numeric(12,2) not null default 0 check (shipping_fee >= 0),
  grand_total numeric(12,2) not null check (grand_total >= 0),
  coupon_id uuid references public.coupons(id) on delete set null,
  coupon_code text,
  customer_note text,
  admin_note text,
  courier_name text,
  tracking_reference text,
  stock_deducted boolean not null default false,
  stock_restocked boolean not null default false,
  idempotency_key text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.orders add column if not exists coupon_code text;
alter table public.orders add column if not exists courier_name text;
alter table public.orders add column if not exists tracking_reference text;
alter table public.orders add column if not exists stock_deducted boolean not null default false;
alter table public.orders add column if not exists stock_restocked boolean not null default false;
create index if not exists idx_orders_customer on public.orders(customer_id, created_at desc);
create index if not exists idx_orders_status on public.orders(status, created_at desc);
create index if not exists idx_orders_source on public.orders(source, created_at desc);
create index if not exists idx_orders_phone on public.orders(customer_phone);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name_snapshot text not null,
  sku_snapshot text,
  variant_snapshot jsonb not null default '{}'::jsonb,
  image_snapshot text,
  unit_price numeric(12,2) not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  line_total numeric(12,2) not null check (line_total >= 0),
  created_at timestamptz not null default now()
);
alter table public.order_items add column if not exists image_snapshot text;
create index if not exists idx_order_items_order on public.order_items(order_id);
create index if not exists idx_order_items_product on public.order_items(product_id);

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status public.order_status,
  to_status public.order_status not null,
  note text,
  changed_by uuid references public.profiles(id) on delete set null,
  actor_name text,
  created_at timestamptz not null default now()
);
alter table public.order_status_history add column if not exists actor_name text;
create index if not exists idx_order_history_order on public.order_status_history(order_id, created_at);

create table if not exists public.whatsapp_handoff_logs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  handoff_type text not null check (handoff_type in ('product', 'cart', 'saved_order')),
  target_phone text not null,
  message_preview text,
  created_at timestamptz not null default now(),
  link_opened_at timestamptz,
  notes text
);
alter table public.whatsapp_handoff_logs add column if not exists message_preview text;

create table if not exists public.shipping_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  cities text[] not null default '{}',
  fee numeric(12,2) not null default 0 check (fee >= 0),
  free_shipping_threshold numeric(12,2),
  estimated_days text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.shipping_zones add column if not exists estimated_days text;

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  customer_id uuid references public.profiles(id) on delete set null,
  customer_name text,
  customer_city text,
  order_item_id uuid references public.order_items(id) on delete set null,
  rating smallint not null check (rating between 1 and 5),
  title text,
  body text,
  admin_reply text,
  status public.review_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.reviews alter column customer_id drop not null;
alter table public.reviews add column if not exists customer_name text;
alter table public.reviews add column if not exists customer_city text;
alter table public.reviews add column if not exists admin_reply text;
create index if not exists idx_reviews_product on public.reviews(product_id, status, created_at desc);

create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null unique references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  wishlist_id uuid not null references public.wishlists(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (wishlist_id, product_id)
);

create table if not exists public.homepage_banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  badge_text text,
  image_path text,
  mobile_image_path text,
  cta_label text,
  cta_url text,
  secondary_cta_label text,
  secondary_cta_url text,
  starts_at timestamptz,
  ends_at timestamptz,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.homepage_banners add column if not exists badge_text text;
alter table public.homepage_banners add column if not exists secondary_cta_label text;
alter table public.homepage_banners add column if not exists secondary_cta_url text;

create table if not exists public.store_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  type public.notification_type not null,
  title text not null,
  body text not null,
  related_order_id uuid references public.orders(id) on delete set null,
  recipient_id uuid references public.profiles(id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text,
  action text not null,
  entity_type text not null,
  entity_id text,
  before_data jsonb,
  after_data jsonb,
  reason text,
  created_at timestamptz not null default now()
);
alter table public.admin_audit_logs add column if not exists actor_name text;

-- 4. Updated_at Triggers
do $$
declare
  t text;
begin
  foreach t in array array[
    'profiles', 'categories', 'products', 'product_variants',
    'addresses', 'carts', 'cart_items', 'coupons',
    'orders', 'shipping_zones', 'reviews', 'wishlists', 'homepage_banners'
  ] loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I;', t, t);
    execute format('create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at();', t, t);
  end loop;
end $$;

-- 5. Role Helper Functions & Auth Profile Sync
create or replace function public.is_store_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.is_active = true
      and p.role in ('owner', 'admin', 'staff')
  );
$$;

create or replace function public.is_store_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.is_active = true
      and p.role = 'owner'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, phone, role, is_active)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, 'Customer'), '@', 1)),
    new.email,
    public.normalize_pk_phone(new.raw_user_meta_data->>'phone'),
    'customer',
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 6. Default Store Settings Seed (non-destructive)
insert into public.store_settings (key, value)
values (
  'public_config',
  jsonb_build_object(
    'store_name', 'YOUR STORE',
    'tagline', 'Quality products delivered nationwide across Pakistan',
    'logo_url', null,
    'currency', 'PKR',
    'whatsapp_number', '923000000000',
    'support_phone', '923000000000',
    'support_email', 'support@yourstore.pk',
    'store_address', 'Suite 14, Gulberg III, Lahore, Pakistan',
    'business_hours', 'Mon - Sat, 10:00 AM - 8:00 PM PKT',
    'announcement_text', 'Free Nationwide Delivery on orders over Rs. 3,000 | Cash on Delivery available',
    'announcement_enabled', true,
    'default_shipping_fee', 250,
    'free_shipping_threshold', 3000,
    'cod_enabled', true,
    'bank_transfer_enabled', false,
    'jazzcash_enabled', false,
    'easypaisa_enabled', false,
    'card_enabled', false,
    'promo_strip_title', 'Eid & Seasonal Value Fest',
    'promo_strip_subtitle', 'Verified authentic products across Pakistan with Cash on Delivery and WhatsApp order confirmation.',
    'promo_strip_enabled', true,
    'promo_strip_ends_at', null
  )
)
on conflict (key) do nothing;

-- 7. Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.addresses enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.whatsapp_handoff_logs enable row level security;
alter table public.shipping_zones enable row level security;
alter table public.reviews enable row level security;
alter table public.wishlists enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.homepage_banners enable row level security;
alter table public.store_settings enable row level security;
alter table public.notifications enable row level security;
alter table public.admin_audit_logs enable row level security;

-- Public catalog & banners read policies
drop policy if exists "Public read active categories" on public.categories;
create policy "Public read active categories" on public.categories for select using (is_active = true or public.is_store_admin());

drop policy if exists "Admin manage categories" on public.categories;
create policy "Admin manage categories" on public.categories for all using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "Public read active products" on public.products;
create policy "Public read active products" on public.products for select using (is_active = true or public.is_store_admin());

drop policy if exists "Admin manage products" on public.products;
create policy "Admin manage products" on public.products for all using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "Public read product images" on public.product_images;
create policy "Public read product images" on public.product_images for select using (
  exists (select 1 from public.products p where p.id = product_id and p.is_active = true) or public.is_store_admin()
);

drop policy if exists "Admin manage product images" on public.product_images;
create policy "Admin manage product images" on public.product_images for all using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "Public read product variants" on public.product_variants;
create policy "Public read product variants" on public.product_variants for select using (
  (is_active = true and exists (select 1 from public.products p where p.id = product_id and p.is_active = true))
  or public.is_store_admin()
);

drop policy if exists "Admin manage product variants" on public.product_variants;
create policy "Admin manage product variants" on public.product_variants for all using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "Public read active shipping zones" on public.shipping_zones;
create policy "Public read active shipping zones" on public.shipping_zones for select using (is_active = true or public.is_store_admin());

drop policy if exists "Admin manage shipping zones" on public.shipping_zones;
create policy "Admin manage shipping zones" on public.shipping_zones for all using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "Public read active banners" on public.homepage_banners;
create policy "Public read active banners" on public.homepage_banners for select using (is_active = true or public.is_store_admin());

drop policy if exists "Admin manage banners" on public.homepage_banners;
create policy "Admin manage banners" on public.homepage_banners for all using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "Public read active coupons" on public.coupons;
create policy "Public read active coupons" on public.coupons for select using (is_active = true or public.is_store_admin());

drop policy if exists "Admin manage coupons" on public.coupons;
create policy "Admin manage coupons" on public.coupons for all using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "Public read approved reviews" on public.reviews;
create policy "Public read approved reviews" on public.reviews for select using (status = 'approved' or customer_id = auth.uid() or public.is_store_admin());

drop policy if exists "Authenticated submit review" on public.reviews;
create policy "Authenticated submit review" on public.reviews for insert with check (
  status = 'pending' and (auth.uid() is null or customer_id = auth.uid() or customer_id is null)
);

drop policy if exists "Admin manage reviews" on public.reviews;
create policy "Admin manage reviews" on public.reviews for update using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "Admin delete reviews" on public.reviews;
create policy "Admin delete reviews" on public.reviews for delete using (public.is_store_admin());

-- Profiles & Customer Data
drop policy if exists "Read own profile or admin" on public.profiles;
create policy "Read own profile or admin" on public.profiles for select using (id = auth.uid() or public.is_store_admin());

drop policy if exists "Update own profile non-privileged" on public.profiles;
create policy "Update own profile non-privileged" on public.profiles for update using (id = auth.uid()) with check (
  id = auth.uid()
  and role = (select p.role from public.profiles p where p.id = auth.uid())
  and is_active = (select p.is_active from public.profiles p where p.id = auth.uid())
);

drop policy if exists "Owner manage team profiles" on public.profiles;
create policy "Owner manage team profiles" on public.profiles for all using (public.is_store_owner()) with check (public.is_store_owner());

drop policy if exists "Manage own addresses" on public.addresses;
create policy "Manage own addresses" on public.addresses for all using (customer_id = auth.uid() or public.is_store_admin()) with check (customer_id = auth.uid() or public.is_store_admin());

drop policy if exists "Manage own carts" on public.carts;
create policy "Manage own carts" on public.carts for all using (customer_id = auth.uid()) with check (customer_id = auth.uid());

drop policy if exists "Manage own cart items" on public.cart_items;
create policy "Manage own cart items" on public.cart_items for all using (
  exists (select 1 from public.carts c where c.id = cart_id and c.customer_id = auth.uid())
) with check (
  exists (select 1 from public.carts c where c.id = cart_id and c.customer_id = auth.uid())
);

drop policy if exists "Manage own wishlists" on public.wishlists;
create policy "Manage own wishlists" on public.wishlists for all using (customer_id = auth.uid()) with check (customer_id = auth.uid());

drop policy if exists "Manage own wishlist items" on public.wishlist_items;
create policy "Manage own wishlist items" on public.wishlist_items for all using (
  exists (select 1 from public.wishlists w where w.id = wishlist_id and w.customer_id = auth.uid())
) with check (
  exists (select 1 from public.wishlists w where w.id = wishlist_id and w.customer_id = auth.uid())
);

-- Orders (No anonymous public select or direct arbitrary insert)
drop policy if exists "Read own orders or admin" on public.orders;
create policy "Read own orders or admin" on public.orders for select using (customer_id = auth.uid() or public.is_store_admin());

drop policy if exists "Admin manage orders" on public.orders;
create policy "Admin manage orders" on public.orders for all using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "Read own order items or admin" on public.order_items;
create policy "Read own order items or admin" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.customer_id = auth.uid() or public.is_store_admin()))
);

drop policy if exists "Admin manage order items" on public.order_items;
create policy "Admin manage order items" on public.order_items for all using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "Read own order history or admin" on public.order_status_history;
create policy "Read own order history or admin" on public.order_status_history for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.customer_id = auth.uid() or public.is_store_admin()))
);

drop policy if exists "Admin manage order history" on public.order_status_history;
create policy "Admin manage order history" on public.order_status_history for all using (public.is_store_admin()) with check (public.is_store_admin());

-- Store Settings, Notifications, Handoff Logs, Audit Logs
drop policy if exists "Admin manage store settings" on public.store_settings;
create policy "Admin manage store settings" on public.store_settings for all using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "Admin manage notifications" on public.notifications;
create policy "Admin manage notifications" on public.notifications for all using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "Admin read whatsapp handoff logs" on public.whatsapp_handoff_logs;
create policy "Admin read whatsapp handoff logs" on public.whatsapp_handoff_logs for select using (public.is_store_admin());

drop policy if exists "Admin read audit logs" on public.admin_audit_logs;
create policy "Admin read audit logs" on public.admin_audit_logs for select using (public.is_store_admin());

drop policy if exists "Admin insert audit logs" on public.admin_audit_logs;
create policy "Admin insert audit logs" on public.admin_audit_logs for insert with check (public.is_store_admin());

-- 8. Trusted Server RPC Functions

create or replace function public.get_public_store_settings()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select value from public.store_settings where key = 'public_config' limit 1),
    jsonb_build_object(
      'store_name', 'YOUR STORE',
      'tagline', 'Quality products delivered nationwide across Pakistan',
      'currency', 'PKR',
      'whatsapp_number', '923000000000',
      'default_shipping_fee', 250,
      'free_shipping_threshold', 3000,
      'cod_enabled', true
    )
  );
$$;

create or replace function public.log_whatsapp_handoff(
  p_order_id uuid default null,
  p_product_id uuid default null,
  p_handoff_type text default 'product',
  p_target_phone text default '923000000000',
  p_message_preview text default null,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  insert into public.whatsapp_handoff_logs (
    order_id, product_id, handoff_type, target_phone, message_preview, link_opened_at, notes
  )
  values (
    p_order_id,
    p_product_id,
    case when p_handoff_type in ('product', 'cart', 'saved_order') then p_handoff_type else 'product' end,
    public.normalize_pk_phone(p_target_phone),
    p_message_preview,
    now(),
    p_notes
  )
  returning id into v_id;

  if p_order_id is not null then
    update public.orders
    set whatsapp_confirmation_status = 'link_opened',
        updated_at = now()
    where id = p_order_id
      and whatsapp_confirmation_status = 'pending';
  end if;

  return v_id;
end;
$$;

create or replace function public.create_website_order(
  p_idempotency_key text,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text default null,
  p_shipping_city text default 'Lahore',
  p_shipping_area text default null,
  p_shipping_address text default '',
  p_postal_code text default null,
  p_delivery_instructions text default null,
  p_payment_method text default 'cod',
  p_coupon_code text default null,
  p_customer_note text default null,
  p_lines jsonb default '[]'::jsonb,
  p_source text default 'website_checkout'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing public.orders%rowtype;
  v_norm_phone text;
  v_order_id uuid;
  v_order_number text;
  v_source public.order_source;
  v_subtotal numeric(12,2) := 0;
  v_discount numeric(12,2) := 0;
  v_shipping numeric(12,2) := 0;
  v_grand_total numeric(12,2) := 0;
  v_coupon public.coupons%rowtype;
  v_coupon_id uuid := null;
  v_coupon_code text := null;
  v_settings jsonb;
  v_default_fee numeric(12,2);
  v_free_threshold numeric(12,2);
  v_zone public.shipping_zones%rowtype;
  v_line jsonb;
  v_prod public.products%rowtype;
  v_var public.product_variants%rowtype;
  v_qty integer;
  v_unit_price numeric(12,2);
  v_line_total numeric(12,2);
  v_avail integer;
  v_img text;
  v_items jsonb := '[]'::jsonb;
begin
  if coalesce(trim(p_idempotency_key), '') = '' then
    raise exception 'Idempotency key is required.';
  end if;

  -- Idempotent return if already placed
  select * into v_existing from public.orders where idempotency_key = p_idempotency_key;
  if found then
    return jsonb_build_object(
      'ok', true,
      'order_id', v_existing.id,
      'order_number', v_existing.order_number,
      'status', v_existing.status,
      'subtotal', v_existing.subtotal,
      'discount_total', v_existing.discount_total,
      'shipping_fee', v_existing.shipping_fee,
      'grand_total', v_existing.grand_total
    );
  end if;

  v_norm_phone := public.normalize_pk_phone(p_customer_phone);
  if coalesce(trim(p_customer_name), '') = '' or length(v_norm_phone) < 10 or coalesce(trim(p_shipping_address), '') = '' then
    raise exception 'Customer name, valid Pakistani phone, and delivery address are required.';
  end if;

  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) = 0 then
    raise exception 'At least one item is required.';
  end if;

  v_source := case
    when p_source = 'whatsapp_handoff' then 'whatsapp_handoff'::public.order_source
    else 'website_checkout'::public.order_source
  end;

  -- Validate every line against authoritative products & variants
  for v_line in select * from jsonb_array_elements(p_lines) loop
    v_qty := coalesce((v_line->>'quantity')::integer, 0);
    if v_qty <= 0 then
      raise exception 'Quantity must be positive.';
    end if;

    select * into v_prod from public.products where id = (v_line->>'productId')::uuid;
    if not found or not v_prod.is_active then
      raise exception 'One of the selected products is no longer available.';
    end if;

    v_var := null;
    if coalesce(v_line->>'variantId', '') <> '' then
      select * into v_var
      from public.product_variants
      where id = (v_line->>'variantId')::uuid and product_id = v_prod.id and is_active = true;
      if not found then
        raise exception 'Selected variant for % is no longer available.', v_prod.name;
      end if;
      v_avail := v_var.stock_quantity;
      v_unit_price := greatest(0, v_prod.price + v_var.price_adjustment);
    else
      v_avail := v_prod.stock_quantity;
      v_unit_price := greatest(0, v_prod.price);
    end if;

    if v_prod.track_inventory and v_avail < v_qty then
      raise exception 'Insufficient stock for % (% available).', v_prod.name, v_avail;
    end if;

    v_line_total := v_unit_price * v_qty;
    v_subtotal := v_subtotal + v_line_total;

    select storage_path into v_img
    from public.product_images
    where product_id = v_prod.id
    order by is_primary desc, sort_order asc
    limit 1;

    v_items := v_items || jsonb_build_object(
      'product_id', v_prod.id,
      'variant_id', v_var.id,
      'product_name_snapshot', v_prod.name,
      'sku_snapshot', coalesce(v_var.sku, v_prod.sku),
      'variant_snapshot', coalesce(v_var.attributes, '{}'::jsonb),
      'image_snapshot', v_img,
      'unit_price', v_unit_price,
      'quantity', v_qty,
      'line_total', v_line_total
    );
  end loop;

  -- Coupon validation
  if coalesce(trim(p_coupon_code), '') <> '' then
    select * into v_coupon
    from public.coupons
    where upper(code) = upper(trim(p_coupon_code))
      and is_active = true
      and (starts_at is null or starts_at <= now())
      and (ends_at is null or ends_at >= now())
      and (usage_limit is null or usage_count < usage_limit);

    if not found then
      raise exception 'Invalid or inactive coupon code.';
    end if;

    if v_subtotal < v_coupon.minimum_order_amount then
      raise exception 'Order subtotal does not meet coupon minimum requirement.';
    end if;

    v_discount := case
      when v_coupon.discount_type = 'fixed' then v_coupon.discount_value
      else round((v_subtotal * v_coupon.discount_value) / 100.0)
    end;
    if v_coupon.maximum_discount_amount is not null then
      v_discount := least(v_discount, v_coupon.maximum_discount_amount);
    end if;
    v_discount := greatest(0, least(v_discount, v_subtotal));
    v_coupon_id := v_coupon.id;
    v_coupon_code := v_coupon.code;
  end if;

  -- Shipping fee lookup
  v_settings := public.get_public_store_settings();
  v_default_fee := coalesce((v_settings->>'default_shipping_fee')::numeric, 250);
  v_free_threshold := coalesce((v_settings->>'free_shipping_threshold')::numeric, 3000);

  select * into v_zone
  from public.shipping_zones
  where is_active = true
    and exists (
      select 1 from unnest(cities) c
      where lower(trim(c)) = lower(trim(coalesce(p_shipping_city, '')))
    )
  limit 1;

  if found then
    v_shipping := v_zone.fee;
    if v_zone.free_shipping_threshold is not null then
      v_free_threshold := v_zone.free_shipping_threshold;
    end if;
  else
    v_shipping := v_default_fee;
  end if;

  if v_free_threshold > 0 and (v_subtotal - v_discount) >= v_free_threshold then
    v_shipping := 0;
  end if;

  v_grand_total := greatest(0, v_subtotal - v_discount) + v_shipping;
  v_order_number := 'YS-' || nextval('public.order_number_seq')::text;

  insert into public.orders (
    order_number, customer_id, customer_name, customer_phone, customer_email,
    shipping_city, shipping_area, shipping_address, postal_code, delivery_instructions,
    source, status, whatsapp_confirmation_status, payment_method, payment_status,
    currency, subtotal, discount_total, shipping_fee, grand_total,
    coupon_id, coupon_code, customer_note, idempotency_key
  )
  values (
    v_order_number,
    auth.uid(),
    trim(p_customer_name),
    v_norm_phone,
    nullif(trim(coalesce(p_customer_email, '')), ''),
    trim(coalesce(p_shipping_city, 'Lahore')),
    nullif(trim(coalesce(p_shipping_area, '')), ''),
    trim(p_shipping_address),
    nullif(trim(coalesce(p_postal_code, '')), ''),
    nullif(trim(coalesce(p_delivery_instructions, '')), ''),
    v_source,
    'pending_confirmation',
    'pending',
    'cod',
    'pending',
    'PKR',
    v_subtotal,
    v_discount,
    v_shipping,
    v_grand_total,
    v_coupon_id,
    v_coupon_code,
    nullif(trim(coalesce(p_customer_note, '')), ''),
    p_idempotency_key
  )
  returning id into v_order_id;

  insert into public.order_items (
    order_id, product_id, variant_id, product_name_snapshot,
    sku_snapshot, variant_snapshot, image_snapshot, unit_price, quantity, line_total
  )
  select
    v_order_id,
    (el->>'product_id')::uuid,
    nullif(el->>'variant_id', '')::uuid,
    el->>'product_name_snapshot',
    el->>'sku_snapshot',
    coalesce(el->'variant_snapshot', '{}'::jsonb),
    el->>'image_snapshot',
    (el->>'unit_price')::numeric,
    (el->>'quantity')::integer,
    (el->>'line_total')::numeric
  from jsonb_array_elements(v_items) el;

  insert into public.order_status_history (order_id, from_status, to_status, note, changed_by, actor_name)
  values (
    v_order_id,
    null,
    'pending_confirmation',
    case
      when v_source = 'whatsapp_handoff' then 'WhatsApp handoff order saved; awaiting confirmation.'
      else 'Order placed via website checkout; awaiting WhatsApp confirmation.'
    end,
    auth.uid(),
    trim(p_customer_name)
  );

  if v_coupon_id is not null then
    update public.coupons set usage_count = usage_count + 1 where id = v_coupon_id;
  end if;

  insert into public.notifications (type, title, body, related_order_id)
  values (
    'new_order',
    'New Order ' || v_order_number || ' (Pending Confirmation)',
    trim(p_customer_name) || ' (' || trim(coalesce(p_shipping_city, 'Pakistan')) || ') — Rs. ' || v_grand_total::text,
    v_order_id
  );

  return jsonb_build_object(
    'ok', true,
    'order_id', v_order_id,
    'order_number', v_order_number,
    'status', 'pending_confirmation',
    'subtotal', v_subtotal,
    'discount_total', v_discount,
    'shipping_fee', v_shipping,
    'grand_total', v_grand_total
  );
end;
$$;

create or replace function public.create_whatsapp_handoff_order(
  p_idempotency_key text,
  p_customer_name text,
  p_customer_phone text,
  p_shipping_city text default 'Lahore',
  p_shipping_address text default '',
  p_coupon_code text default null,
  p_lines jsonb default '[]'::jsonb
)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select public.create_website_order(
    p_idempotency_key => p_idempotency_key,
    p_customer_name => p_customer_name,
    p_customer_phone => p_customer_phone,
    p_customer_email => null,
    p_shipping_city => p_shipping_city,
    p_shipping_area => null,
    p_shipping_address => p_shipping_address,
    p_postal_code => null,
    p_delivery_instructions => null,
    p_payment_method => 'cod',
    p_coupon_code => p_coupon_code,
    p_customer_note => 'WhatsApp order handoff',
    p_lines => p_lines,
    p_source => 'whatsapp_handoff'
  );
$$;

create or replace function public.create_manual_whatsapp_order(
  p_idempotency_key text,
  p_customer_name text,
  p_customer_phone text,
  p_shipping_city text default 'Lahore',
  p_shipping_address text default '',
  p_coupon_code text default null,
  p_lines jsonb default '[]'::jsonb,
  p_confirm_immediately boolean default true,
  p_admin_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_res jsonb;
  v_order_id uuid;
begin
  if not public.is_store_admin() then
    raise exception 'Unauthorized: store admin privileges required.';
  end if;

  v_res := public.create_website_order(
    p_idempotency_key => p_idempotency_key,
    p_customer_name => p_customer_name,
    p_customer_phone => p_customer_phone,
    p_customer_email => null,
    p_shipping_city => p_shipping_city,
    p_shipping_area => null,
    p_shipping_address => p_shipping_address,
    p_postal_code => null,
    p_delivery_instructions => null,
    p_payment_method => 'cod',
    p_coupon_code => p_coupon_code,
    p_customer_note => 'Direct WhatsApp order logged by admin',
    p_lines => p_lines,
    p_source => 'website_checkout'
  );

  v_order_id := (v_res->>'order_id')::uuid;
  update public.orders
  set source = 'manual_whatsapp',
      admin_note = coalesce(p_admin_note, admin_note)
  where id = v_order_id;

  if p_confirm_immediately then
    perform public.update_order_status(
      p_order_id => v_order_id,
      p_to_status => 'confirmed',
      p_note => 'Direct WhatsApp order logged and confirmed.',
      p_mark_store_confirmed => true
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'order_id', v_order_id,
    'order_number', v_res->>'order_number',
    'status', case when p_confirm_immediately then 'confirmed' else 'pending_confirmation' end,
    'subtotal', v_res->'subtotal',
    'discount_total', v_res->'discount_total',
    'shipping_fee', v_res->'shipping_fee',
    'grand_total', v_res->'grand_total'
  );
end;
$$;

create or replace function public.update_order_status(
  p_order_id uuid,
  p_to_status text,
  p_note text default null,
  p_courier_name text default null,
  p_tracking_reference text default null,
  p_mark_store_confirmed boolean default false,
  p_payment_status text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_to public.order_status;
  v_item record;
  v_prod public.products%rowtype;
  v_var public.product_variants%rowtype;
  v_should_deduct boolean := false;
  v_should_restock boolean := false;
  v_actor_name text;
begin
  if not public.is_store_admin() then
    raise exception 'Unauthorized: store admin privileges required.';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found.';
  end if;

  v_to := p_to_status::public.order_status;
  if v_order.status = v_to then
    raise exception 'Order is already in status %.', v_to;
  end if;

  -- Valid transition check
  if not (
    (v_order.status = 'pending_confirmation' and v_to in ('confirmed', 'cancelled')) or
    (v_order.status = 'confirmed' and v_to in ('processing', 'cancelled')) or
    (v_order.status = 'processing' and v_to in ('shipped', 'cancelled')) or
    (v_order.status = 'shipped' and v_to = 'out_for_delivery') or
    (v_order.status = 'out_for_delivery' and v_to = 'delivered') or
    (v_order.status = 'delivered' and v_to = 'returned')
  ) then
    raise exception 'Invalid status transition from % to %.', v_order.status, v_to;
  end if;

  v_should_deduct := (not v_order.stock_deducted) and (v_to in ('confirmed', 'processing'));
  v_should_restock := v_order.stock_deducted and (not v_order.stock_restocked) and (v_to in ('cancelled', 'returned'));

  if v_should_deduct then
    for v_item in select * from public.order_items where order_id = v_order.id loop
      if v_item.product_id is not null then
        select * into v_prod from public.products where id = v_item.product_id for update;
        if found and v_prod.track_inventory then
          if v_item.variant_id is not null then
            select * into v_var from public.product_variants where id = v_item.variant_id for update;
            if found and v_var.stock_quantity < v_item.quantity then
              raise exception 'Insufficient stock for %.', v_item.product_name_snapshot;
            end if;
            update public.product_variants
            set stock_quantity = greatest(0, stock_quantity - v_item.quantity)
            where id = v_item.variant_id;
          end if;
          if v_prod.stock_quantity < v_item.quantity then
            raise exception 'Insufficient stock for %.', v_item.product_name_snapshot;
          end if;
          update public.products
          set stock_quantity = greatest(0, stock_quantity - v_item.quantity)
          where id = v_item.product_id;
        end if;
      end if;
    end loop;
  elsif v_should_restock then
    for v_item in select * from public.order_items where order_id = v_order.id loop
      if v_item.product_id is not null then
        if v_item.variant_id is not null then
          update public.product_variants
          set stock_quantity = stock_quantity + v_item.quantity
          where id = v_item.variant_id;
        end if;
        update public.products
        set stock_quantity = stock_quantity + v_item.quantity
        where id = v_item.product_id;
      end if;
    end loop;
  end if;

  select coalesce(full_name, email, 'Admin') into v_actor_name from public.profiles where id = auth.uid();

  update public.orders
  set status = v_to,
      whatsapp_confirmation_status = case
        when p_mark_store_confirmed or v_to = 'confirmed' then 'store_confirmed'::public.whatsapp_confirmation_status
        else whatsapp_confirmation_status
      end,
      courier_name = coalesce(p_courier_name, courier_name),
      tracking_reference = coalesce(p_tracking_reference, tracking_reference),
      payment_status = case
        when p_payment_status is not null then p_payment_status::public.payment_status
        when v_to = 'delivered' then 'paid'::public.payment_status
        else payment_status
      end,
      stock_deducted = case when v_should_deduct then true else stock_deducted end,
      stock_restocked = case when v_should_restock then true else stock_restocked end,
      updated_at = now()
  where id = v_order.id;

  insert into public.order_status_history (order_id, from_status, to_status, note, changed_by, actor_name)
  values (
    v_order.id,
    v_order.status,
    v_to,
    coalesce(nullif(trim(p_note), ''), 'Status updated to ' || v_to::text),
    auth.uid(),
    v_actor_name
  );

  insert into public.admin_audit_logs (actor_id, actor_name, action, entity_type, entity_id, before_data, after_data, reason)
  values (
    auth.uid(),
    v_actor_name,
    'order_status_updated',
    'order',
    v_order.id::text,
    jsonb_build_object('status', v_order.status),
    jsonb_build_object('status', v_to),
    p_note
  );

  return jsonb_build_object('ok', true, 'order_id', v_order.id, 'status', v_to);
end;
$$;

create or replace function public.adjust_inventory(
  p_product_id uuid,
  p_variant_id uuid default null,
  p_new_quantity integer default 0,
  p_reason text default 'Manual adjustment'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_safe_qty integer := greatest(0, p_new_quantity);
  v_actor_name text;
  v_sum integer;
begin
  if not public.is_store_admin() then
    raise exception 'Unauthorized';
  end if;

  select coalesce(full_name, email, 'Admin') into v_actor_name from public.profiles where id = auth.uid();

  if p_variant_id is not null then
    update public.product_variants set stock_quantity = v_safe_qty where id = p_variant_id and product_id = p_product_id;
    select coalesce(sum(stock_quantity), 0) into v_sum from public.product_variants where product_id = p_product_id;
    update public.products set stock_quantity = v_sum where id = p_product_id;
  else
    update public.products set stock_quantity = v_safe_qty where id = p_product_id;
  end if;

  insert into public.admin_audit_logs (actor_id, actor_name, action, entity_type, entity_id, after_data, reason)
  values (
    auth.uid(),
    v_actor_name,
    'inventory_adjusted',
    case when p_variant_id is not null then 'product_variant' else 'product' end,
    coalesce(p_variant_id, p_product_id)::text,
    jsonb_build_object('stock_quantity', v_safe_qty),
    p_reason
  );

  return jsonb_build_object('ok', true, 'stock_quantity', v_safe_qty);
end;
$$;

create or replace function public.track_order(
  p_order_number text,
  p_phone text
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_norm_input text;
  v_items jsonb;
  v_history jsonb;
begin
  v_norm_input := public.normalize_pk_phone(p_phone);
  if coalesce(trim(p_order_number), '') = '' or length(v_norm_input) < 10 then
    return null;
  end if;

  select * into v_order
  from public.orders
  where upper(trim(order_number)) = upper(trim(p_order_number))
    and public.normalize_pk_phone(customer_phone) = v_norm_input
  limit 1;

  if not found then
    return null;
  end if;

  select coalesce(jsonb_agg(to_jsonb(oi)), '[]'::jsonb) into v_items
  from public.order_items oi where oi.order_id = v_order.id;

  select coalesce(jsonb_agg(to_jsonb(osh) order by osh.created_at asc), '[]'::jsonb) into v_history
  from public.order_status_history osh where osh.order_id = v_order.id;

  return jsonb_build_object(
    'id', v_order.id,
    'order_number', v_order.order_number,
    'customer_name', v_order.customer_name,
    'customer_phone', v_order.customer_phone,
    'shipping_city', v_order.shipping_city,
    'shipping_area', v_order.shipping_area,
    'shipping_address', v_order.shipping_address,
    'source', v_order.source,
    'status', v_order.status,
    'whatsapp_confirmation_status', v_order.whatsapp_confirmation_status,
    'payment_method', v_order.payment_method,
    'payment_status', v_order.payment_status,
    'currency', v_order.currency,
    'subtotal', v_order.subtotal,
    'discount_total', v_order.discount_total,
    'shipping_fee', v_order.shipping_fee,
    'grand_total', v_order.grand_total,
    'courier_name', v_order.courier_name,
    'tracking_reference', v_order.tracking_reference,
    'created_at', v_order.created_at,
    'updated_at', v_order.updated_at,
    'items', v_items,
    'status_history', v_history
  );
end;
$$;

grant execute on function public.get_public_store_settings() to anon, authenticated;
grant execute on function public.log_whatsapp_handoff(uuid, uuid, text, text, text, text) to anon, authenticated;
grant execute on function public.create_website_order(text, text, text, text, text, text, text, text, text, text, text, text, jsonb, text) to anon, authenticated;
grant execute on function public.create_whatsapp_handoff_order(text, text, text, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.create_manual_whatsapp_order(text, text, text, text, text, text, jsonb, boolean, text) to authenticated;
grant execute on function public.track_order(text, text) to anon, authenticated;
grant execute on function public.update_order_status(uuid, text, text, text, text, boolean, text) to authenticated;
grant execute on function public.adjust_inventory(uuid, uuid, integer, text) to authenticated;

-- 9. Supabase Storage Bucket: product-images & Policies
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read product-images" on storage.objects;
create policy "Public read product-images"
on storage.objects for select
using (bucket_id = 'product-images');

drop policy if exists "Admin upload product-images" on storage.objects;
create policy "Admin upload product-images"
on storage.objects for insert
to authenticated
with check (bucket_id = 'product-images' and public.is_store_admin());

drop policy if exists "Admin update product-images" on storage.objects;
create policy "Admin update product-images"
on storage.objects for update
to authenticated
using (bucket_id = 'product-images' and public.is_store_admin())
with check (bucket_id = 'product-images' and public.is_store_admin());

drop policy if exists "Admin delete product-images" on storage.objects;
create policy "Admin delete product-images"
on storage.objects for delete
to authenticated
using (bucket_id = 'product-images' and public.is_store_admin());
