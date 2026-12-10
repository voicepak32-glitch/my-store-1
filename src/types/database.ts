export type AppRole = 'owner' | 'admin' | 'staff' | 'customer';

export type OrderSource = 'website_checkout' | 'whatsapp_handoff' | 'manual_whatsapp';

export type OrderStatus =
  | 'pending_confirmation'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'returned';

export type PaymentMethod = 'cod' | 'bank_transfer' | 'jazzcash' | 'easypaisa' | 'card';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'partially_refunded';

export type WhatsAppConfirmationStatus =
  | 'pending'
  | 'link_opened'
  | 'customer_message_confirmed'
  | 'store_confirmed'
  | 'not_required';

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export type NotificationType = 'new_order' | 'low_stock' | 'order_update' | 'review' | 'system';

export interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  role: AppRole;
  is_active: boolean;
  permissions?: string[];
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  parent_id: string | null;
  name: string;
  name_ur?: string;
  slug: string;
  description: string | null;
  image_path: string | null;
  sort_order: number;
  is_active: boolean;
  seo_title?: string | null;
  seo_description?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  storage_path: string;
  alt_text: string | null;
  sort_order: number;
  is_primary: boolean;
  created_at: string;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  sku: string | null;
  label: string;
  attributes: Record<string, string>;
  price_adjustment: number;
  stock_quantity: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  category_id: string | null;
  name: string;
  name_ur?: string;
  slug: string;
  sku: string | null;
  brand?: string | null;
  short_description: string | null;
  description: string | null;
  price: number;
  compare_at_price: number | null;
  stock_quantity: number;
  track_inventory: boolean;
  low_stock_threshold: number;
  weight_grams: number | null;
  is_active: boolean;
  is_featured: boolean;
  is_best_seller: boolean;
  is_new_arrival?: boolean;
  badge_text?: string | null;
  rating_avg?: number;
  rating_count?: number;
  specs?: Record<string, string>;
  seo_title: string | null;
  seo_description: string | null;
  images: ProductImage[];
  variants: ProductVariant[];
  created_at: string;
  updated_at: string;
}

export interface Address {
  id: string;
  customer_id: string;
  label: string | null;
  recipient_name: string | null;
  phone: string;
  city: string;
  area: string | null;
  address_line: string;
  postal_code: string | null;
  delivery_instructions: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface CartItemEntry {
  id: string;
  product_id: string;
  variant_id: string | null;
  quantity: number;
}

export interface Coupon {
  id: string;
  code: string;
  description: string | null;
  discount_type: 'fixed' | 'percentage';
  discount_value: number;
  minimum_order_amount: number;
  maximum_discount_amount: number | null;
  starts_at: string | null;
  ends_at: string | null;
  usage_limit: number | null;
  per_customer_limit: number | null;
  usage_count: number;
  applicable_category_ids?: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name_snapshot: string;
  sku_snapshot: string | null;
  variant_snapshot: Record<string, string>;
  image_snapshot?: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
  created_at: string;
}

export interface OrderStatusHistory {
  id: string;
  order_id: string;
  from_status: OrderStatus | null;
  to_status: OrderStatus;
  note: string | null;
  changed_by: string | null;
  actor_name?: string;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  shipping_city: string;
  shipping_area: string | null;
  shipping_address: string;
  postal_code: string | null;
  delivery_instructions: string | null;
  source: OrderSource;
  status: OrderStatus;
  whatsapp_confirmation_status: WhatsAppConfirmationStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  currency: 'PKR';
  subtotal: number;
  discount_total: number;
  shipping_fee: number;
  grand_total: number;
  coupon_id: string | null;
  coupon_code?: string | null;
  customer_note: string | null;
  admin_note: string | null;
  courier_name?: string | null;
  tracking_reference?: string | null;
  stock_deducted: boolean;
  stock_restocked: boolean;
  idempotency_key: string;
  items: OrderItem[];
  status_history: OrderStatusHistory[];
  created_at: string;
  updated_at: string;
}

export interface WhatsAppHandoffLog {
  id: string;
  order_id: string | null;
  product_id: string | null;
  handoff_type: 'product' | 'cart' | 'saved_order';
  target_phone: string;
  message_preview?: string;
  created_at: string;
  link_opened_at: string | null;
  notes: string | null;
}

export interface ShippingZone {
  id: string;
  name: string;
  cities: string[];
  fee: number;
  free_shipping_threshold: number | null;
  estimated_days?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: string;
  product_id: string;
  customer_id: string;
  customer_name?: string;
  customer_city?: string;
  order_item_id: string | null;
  rating: number;
  title: string | null;
  body: string | null;
  admin_reply?: string | null;
  status: ReviewStatus;
  created_at: string;
  updated_at: string;
}

export interface HomepageBanner {
  id: string;
  title: string;
  subtitle: string | null;
  badge_text?: string | null;
  image_path: string | null;
  mobile_image_path: string | null;
  cta_label: string | null;
  cta_url: string | null;
  secondary_cta_label?: string | null;
  secondary_cta_url?: string | null;
  starts_at: string | null;
  ends_at: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface StoreSettings {
  store_name: string;
  tagline: string;
  logo_url: string | null;
  currency: 'PKR';
  whatsapp_number: string;
  support_phone: string;
  support_email: string;
  store_address: string;
  business_hours: string;
  announcement_text: string;
  announcement_enabled: boolean;
  default_shipping_fee: number;
  free_shipping_threshold: number;
  cod_enabled: boolean;
  bank_transfer_enabled: boolean;
  jazzcash_enabled: boolean;
  easypaisa_enabled: boolean;
  card_enabled: boolean;
  promo_strip_title: string;
  promo_strip_subtitle: string;
  promo_strip_enabled: boolean;
  promo_strip_ends_at: string | null;
}

export interface AdminNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  related_order_id: string | null;
  recipient_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface AdminAuditLog {
  id: string;
  actor_id: string | null;
  actor_name: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
  reason: string | null;
  created_at: string;
}
