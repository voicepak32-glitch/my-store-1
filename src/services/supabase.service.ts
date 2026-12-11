import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';
import {
  buildWhatsAppLink,
  buildWhatsAppOrderMessage,
  normalizePakistaniPhone,
} from '../lib/commerce-rules';
import type {
  Address,
  AdminAuditLog,
  AdminNotification,
  Category,
  Coupon,
  HomepageBanner,
  Order,
  OrderItem,
  OrderStatus,
  OrderStatusHistory,
  PaymentStatus,
  Product,
  ProductImage,
  ProductVariant,
  Profile,
  Review,
  ReviewStatus,
  ShippingZone,
  StoreSettings,
  WhatsAppConfirmationStatus,
  WhatsAppHandoffLog,
} from '../types/database';
import type { PlaceOrderInput, PlaceOrderResult, StoreDatabaseState } from './store.service';

export const PRODUCT_IMAGES_BUCKET = 'product-images';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export function isUuid(value: string | null | undefined): boolean {
  if (!value) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function createUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function resolveStorageImageUrl(storagePath: string | null | undefined): string {
  if (!storagePath) return '';
  if (
    storagePath.startsWith('http://') ||
    storagePath.startsWith('https://') ||
    storagePath.startsWith('/')
  ) {
    return storagePath;
  }
  const client = getSupabaseClient();
  if (!client) return storagePath;
  const { data } = client.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(storagePath);
  return data.publicUrl;
}

export function validateImageUploadFile(file: File): { ok: boolean; error?: string } {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return { ok: false, error: 'Only JPG, PNG, WebP, or GIF image files are supported.' };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: 'Image file size must be 5 MB or less.' };
  }
  return { ok: true };
}

export async function uploadProductImageToSupabase(
  file: File,
  folder: 'products' | 'categories' | 'banners' = 'products',
  slugHint = 'item',
): Promise<{ ok: boolean; storagePath?: string; publicUrl?: string; error?: string }> {
  const check = validateImageUploadFile(file);
  if (!check.ok) {
    return { ok: false, error: check.error };
  }

  const client = getSupabaseClient();
  if (!client) {
    return {
      ok: false,
      error:
        'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) are required for cloud storage uploads.',
    };
  }

  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'webp';
  const safeSlug = slugHint
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36) || 'item';
  const objectPath = `${folder}/${safeSlug}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;

  const { error: uploadError } = await client.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(objectPath, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) {
    return { ok: false, error: uploadError.message };
  }

  const { data } = client.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(objectPath);
  return {
    ok: true,
    storagePath: data.publicUrl,
    publicUrl: data.publicUrl,
  };
}

function mapProductRow(row: Record<string, unknown>): Product {
  const rawImages = (Array.isArray(row.product_images) ? row.product_images : []) as Record<string, unknown>[];
  const rawVariants = (Array.isArray(row.product_variants) ? row.product_variants : []) as Record<string, unknown>[];

  const images: ProductImage[] = rawImages
    .map((im) => ({
      id: String(im.id),
      product_id: String(im.product_id),
      storage_path: resolveStorageImageUrl(String(im.storage_path || '')),
      alt_text: (im.alt_text as string | null) ?? null,
      sort_order: Number(im.sort_order ?? 0),
      is_primary: Boolean(im.is_primary),
      created_at: String(im.created_at ?? new Date().toISOString()),
    }))
    .sort((a, b) => a.sort_order - b.sort_order);

  const variants: ProductVariant[] = rawVariants.map((v) => ({
    id: String(v.id),
    product_id: String(v.product_id),
    sku: (v.sku as string | null) ?? null,
    label: String(v.label ?? ''),
    attributes: (v.attributes as Record<string, string>) ?? {},
    price_adjustment: Number(v.price_adjustment ?? 0),
    stock_quantity: Number(v.stock_quantity ?? 0),
    is_active: Boolean(v.is_active ?? true),
    created_at: String(v.created_at ?? new Date().toISOString()),
    updated_at: String(v.updated_at ?? new Date().toISOString()),
  }));

  return {
    id: String(row.id),
    category_id: (row.category_id as string | null) ?? null,
    name: String(row.name ?? ''),
    name_ur: (row.name_ur as string | undefined) ?? undefined,
    slug: String(row.slug ?? ''),
    sku: (row.sku as string | null) ?? null,
    brand: (row.brand as string | null) ?? null,
    short_description: (row.short_description as string | null) ?? null,
    description: (row.description as string | null) ?? null,
    price: Number(row.price ?? 0),
    compare_at_price: row.compare_at_price !== null && row.compare_at_price !== undefined ? Number(row.compare_at_price) : null,
    stock_quantity: Number(row.stock_quantity ?? 0),
    track_inventory: Boolean(row.track_inventory ?? true),
    low_stock_threshold: Number(row.low_stock_threshold ?? 5),
    weight_grams: row.weight_grams !== null && row.weight_grams !== undefined ? Number(row.weight_grams) : null,
    is_active: Boolean(row.is_active ?? true),
    is_featured: Boolean(row.is_featured ?? false),
    is_best_seller: Boolean(row.is_best_seller ?? false),
    is_new_arrival: Boolean(row.is_new_arrival ?? false),
    badge_text: (row.badge_text as string | null) ?? null,
    rating_avg: row.rating_avg !== null && row.rating_avg !== undefined ? Number(row.rating_avg) : 4.8,
    rating_count: row.rating_count !== null && row.rating_count !== undefined ? Number(row.rating_count) : 0,
    specs: (row.specs as Record<string, string>) ?? {},
    seo_title: (row.seo_title as string | null) ?? null,
    seo_description: (row.seo_description as string | null) ?? null,
    images,
    variants,
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(row.updated_at ?? new Date().toISOString()),
  };
}

function mapOrderRow(row: Record<string, unknown>): Order {
  const rawItems = (Array.isArray(row.order_items)
    ? row.order_items
    : Array.isArray(row.items)
    ? row.items
    : []) as Record<string, unknown>[];
  const rawHistory = (Array.isArray(row.order_status_history)
    ? row.order_status_history
    : Array.isArray(row.status_history)
    ? row.status_history
    : []) as Record<string, unknown>[];

  const items: OrderItem[] = rawItems.map((it) => ({
    id: String(it.id),
    order_id: String(it.order_id ?? row.id),
    product_id: (it.product_id as string | null) ?? null,
    variant_id: (it.variant_id as string | null) ?? null,
    product_name_snapshot: String(it.product_name_snapshot ?? ''),
    sku_snapshot: (it.sku_snapshot as string | null) ?? null,
    variant_snapshot: (it.variant_snapshot as Record<string, string>) ?? {},
    image_snapshot: it.image_snapshot ? resolveStorageImageUrl(String(it.image_snapshot)) : null,
    unit_price: Number(it.unit_price ?? 0),
    quantity: Number(it.quantity ?? 1),
    line_total: Number(it.line_total ?? 0),
    created_at: String(it.created_at ?? new Date().toISOString()),
  }));

  const status_history: OrderStatusHistory[] = rawHistory
    .map((h) => ({
      id: String(h.id),
      order_id: String(h.order_id ?? row.id),
      from_status: (h.from_status as OrderStatus | null) ?? null,
      to_status: String(h.to_status) as OrderStatus,
      note: (h.note as string | null) ?? null,
      changed_by: (h.changed_by as string | null) ?? null,
      actor_name: (h.actor_name as string | undefined) ?? undefined,
      created_at: String(h.created_at ?? new Date().toISOString()),
    }))
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());

  return {
    id: String(row.id),
    order_number: String(row.order_number),
    customer_id: (row.customer_id as string | null) ?? null,
    customer_name: String(row.customer_name ?? ''),
    customer_phone: String(row.customer_phone ?? ''),
    customer_email: (row.customer_email as string | null) ?? null,
    shipping_city: String(row.shipping_city ?? ''),
    shipping_area: (row.shipping_area as string | null) ?? null,
    shipping_address: String(row.shipping_address ?? ''),
    postal_code: (row.postal_code as string | null) ?? null,
    delivery_instructions: (row.delivery_instructions as string | null) ?? null,
    source: String(row.source) as Order['source'],
    status: String(row.status) as OrderStatus,
    whatsapp_confirmation_status: String(row.whatsapp_confirmation_status) as WhatsAppConfirmationStatus,
    payment_method: String(row.payment_method ?? 'cod') as Order['payment_method'],
    payment_status: String(row.payment_status ?? 'pending') as PaymentStatus,
    currency: 'PKR',
    subtotal: Number(row.subtotal ?? 0),
    discount_total: Number(row.discount_total ?? 0),
    shipping_fee: Number(row.shipping_fee ?? 0),
    grand_total: Number(row.grand_total ?? 0),
    coupon_id: (row.coupon_id as string | null) ?? null,
    coupon_code: (row.coupon_code as string | null) ?? null,
    customer_note: (row.customer_note as string | null) ?? null,
    admin_note: (row.admin_note as string | null) ?? null,
    courier_name: (row.courier_name as string | null) ?? null,
    tracking_reference: (row.tracking_reference as string | null) ?? null,
    stock_deducted: Boolean(row.stock_deducted),
    stock_restocked: Boolean(row.stock_restocked),
    idempotency_key: String(row.idempotency_key ?? row.id),
    items,
    status_history,
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(row.updated_at ?? new Date().toISOString()),
  };
}

export async function fetchPublicStoreData(fallbackSettings: StoreSettings): Promise<{
  ok: boolean;
  categories?: Category[];
  products?: Product[];
  shippingZones?: ShippingZone[];
  coupons?: Coupon[];
  banners?: HomepageBanner[];
  reviews?: Review[];
  settings?: StoreSettings;
  error?: string;
}> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'Supabase not configured' };

  try {
    const [
      catRes,
      prodRes,
      zoneRes,
      coupRes,
      bannerRes,
      revRes,
      settingsRes,
    ] = await Promise.all([
      client.from('categories').select('*').order('sort_order', { ascending: true }),
      client
        .from('products')
        .select('*, product_images(*), product_variants(*)')
        .order('created_at', { ascending: false }),
      client.from('shipping_zones').select('*'),
      client.from('coupons').select('*'),
      client.from('homepage_banners').select('*').order('sort_order', { ascending: true }),
      client.from('reviews').select('*').order('created_at', { ascending: false }),
      client.rpc('get_public_store_settings'),
    ]);

    const rawSettings = (settingsRes.data as Partial<StoreSettings> | null) ?? {};
    const mergedSettings: StoreSettings = {
      ...fallbackSettings,
      ...rawSettings,
      whatsapp_number: normalizePakistaniPhone(
        rawSettings.whatsapp_number || fallbackSettings.whatsapp_number,
      ) || fallbackSettings.whatsapp_number,
    };

    return {
      ok: true,
      categories: catRes.data
        ? (catRes.data as Category[]).map((c) => ({
            ...c,
            image_path: c.image_path ? resolveStorageImageUrl(c.image_path) : null,
          }))
        : undefined,
      products: prodRes.data
        ? (prodRes.data as Record<string, unknown>[]).map(mapProductRow)
        : undefined,
      shippingZones: zoneRes.data ? (zoneRes.data as ShippingZone[]) : undefined,
      coupons: coupRes.data ? (coupRes.data as Coupon[]) : undefined,
      banners: bannerRes.data
        ? (bannerRes.data as HomepageBanner[]).map((b) => ({
            ...b,
            image_path: b.image_path ? resolveStorageImageUrl(b.image_path) : null,
            mobile_image_path: b.mobile_image_path ? resolveStorageImageUrl(b.mobile_image_path) : null,
          }))
        : undefined,
      reviews: revRes.data ? (revRes.data as Review[]) : undefined,
      settings: mergedSettings,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to fetch catalog from Supabase',
    };
  }
}

export async function fetchAdminStoreData(): Promise<{
  ok: boolean;
  orders?: Order[];
  profiles?: Profile[];
  notifications?: AdminNotification[];
  handoffLogs?: WhatsAppHandoffLog[];
  auditLogs?: AdminAuditLog[];
  error?: string;
}> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'Supabase not configured' };

  try {
    const [ordRes, profRes, notifRes, handoffRes, auditRes] = await Promise.all([
      client
        .from('orders')
        .select('*, order_items(*), order_status_history(*)')
        .order('created_at', { ascending: false }),
      client.from('profiles').select('*').order('created_at', { ascending: false }),
      client.from('notifications').select('*').order('created_at', { ascending: false }).limit(50),
      client.from('whatsapp_handoff_logs').select('*').order('created_at', { ascending: false }).limit(50),
      client.from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(50),
    ]);

    return {
      ok: true,
      orders: ordRes.data ? (ordRes.data as Record<string, unknown>[]).map(mapOrderRow) : undefined,
      profiles: profRes.data ? (profRes.data as Profile[]) : undefined,
      notifications: notifRes.data ? (notifRes.data as AdminNotification[]) : undefined,
      handoffLogs: handoffRes.data ? (handoffRes.data as WhatsAppHandoffLog[]) : undefined,
      auditLogs: auditRes.data ? (auditRes.data as AdminAuditLog[]) : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to load admin records',
    };
  }
}

export async function fetchCustomerOwnData(customerId: string): Promise<{
  orders: Order[];
  addresses: Address[];
  wishlist: string[];
}> {
  const client = getSupabaseClient();
  if (!client) return { orders: [], addresses: [], wishlist: [] };

  const [ordRes, addrRes, wishlistRes] = await Promise.all([
    client.from('orders').select('*, order_items(*), order_status_history(*)').eq('customer_id', customerId).order('created_at', { ascending: false }),
    client.from('addresses').select('*').eq('customer_id', customerId).order('is_default', { ascending: false }),
    client.from('wishlists').select('id, wishlist_items(product_id)').eq('customer_id', customerId).maybeSingle(),
  ]);

  return {
    orders: ordRes.data ? (ordRes.data as Record<string, unknown>[]).map(mapOrderRow) : [],
    addresses: (addrRes.data as Address[] | null) ?? [],
    wishlist: Array.isArray(wishlistRes.data?.wishlist_items)
      ? (wishlistRes.data.wishlist_items as Array<{ product_id: string }>).map((item) => item.product_id)
      : [],
  };
}

export async function saveCustomerAddressToSupabase(address: Address): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client || !isUuid(address.customer_id)) return { ok: false, error: 'Customer session is unavailable.' };
  if (address.is_default) {
    const { error: defaultError } = await client.from('addresses').update({ is_default: false }).eq('customer_id', address.customer_id);
    if (defaultError) return { ok: false, error: defaultError.message };
  }
  const { error } = await client.from('addresses').upsert({
    id: address.id, customer_id: address.customer_id, label: address.label,
    recipient_name: address.recipient_name, phone: normalizePakistaniPhone(address.phone),
    city: address.city, area: address.area, address_line: address.address_line,
    postal_code: address.postal_code, delivery_instructions: address.delivery_instructions,
    is_default: address.is_default, updated_at: address.updated_at,
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteCustomerAddressFromSupabase(addressId: string): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client || !isUuid(addressId)) return { ok: false, error: 'Invalid address.' };
  const { error } = await client.from('addresses').delete().eq('id', addressId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function saveCustomerWishlistToSupabase(customerId: string, productIds: string[]): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client || !isUuid(customerId)) return { ok: false, error: 'Customer session is unavailable.' };
  const { data: wishlist, error: wishlistError } = await client
    .from('wishlists').upsert({ customer_id: customerId }, { onConflict: 'customer_id' }).select('id').single();
  if (wishlistError || !wishlist) return { ok: false, error: wishlistError?.message || 'Could not save wishlist.' };
  const { error: deleteError } = await client.from('wishlist_items').delete().eq('wishlist_id', wishlist.id);
  if (deleteError) return { ok: false, error: deleteError.message };
  const uniqueIds = [...new Set(productIds)].filter((id) => isUuid(id));
  if (uniqueIds.length) {
    const { error: insertError } = await client.from('wishlist_items').insert(uniqueIds.map((product_id) => ({ wishlist_id: wishlist.id, product_id })));
    if (insertError) return { ok: false, error: insertError.message };
  }
  return { ok: true };
}

export async function signInSupabaseAccount(
  email: string,
  password: string,
): Promise<{ ok: boolean; profile?: Profile; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'Supabase is not configured.' };

  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error || !data.user) {
    return { ok: false, error: error?.message || 'Invalid credentials.' };
  }

  const { data: profileRow, error: profError } = await client
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .single();

  if (profError || !profileRow) {
    return { ok: false, error: 'Account profile record was not found in Supabase.' };
  }

  return { ok: true, profile: profileRow as Profile };
}

export async function signUpSupabaseCustomer(params: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}): Promise<{ ok: boolean; profile?: Profile; needsEmailVerification?: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'Supabase is not configured.' };

  const normPhone = normalizePakistaniPhone(params.phone);
  const { data, error } = await client.auth.signUp({
    email: params.email.trim().toLowerCase(),
    password: params.password,
    options: {
      data: {
        full_name: params.fullName.trim(),
        phone: normPhone,
      },
    },
  });

  if (error || !data.user) {
    return { ok: false, error: error?.message || 'Could not register account.' };
  }

  if (!data.session) {
    return { ok: true, needsEmailVerification: true };
  }

  const { data: profileRow } = await client
    .from('profiles')
    .select('*')
    .eq('id', data.user.id)
    .maybeSingle();

  const fallbackProfile: Profile = {
    id: data.user.id,
    full_name: params.fullName.trim(),
    email: params.email.trim().toLowerCase(),
    phone: normPhone,
    role: 'customer',
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  return { ok: true, profile: (profileRow as Profile | null) ?? fallbackProfile };
}

export async function saveTeamMemberProfileToSupabase(profile: Profile): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client || !isUuid(profile.id)) return { ok: false, error: 'A valid existing Supabase Auth user is required.' };
  const { error } = await client.from('profiles').upsert({
    id: profile.id, full_name: profile.full_name, email: profile.email, phone: profile.phone,
    role: profile.role, is_active: profile.is_active, permissions: profile.permissions ?? [],
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function signOutSupabaseAccount(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  await client.auth.signOut();
}

export async function getActiveSupabaseProfile(): Promise<Profile | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const { data: userData } = await client.auth.getUser();
  if (!userData.user) return null;

  const { data: prof } = await client
    .from('profiles')
    .select('*')
    .eq('id', userData.user.id)
    .maybeSingle();

  return (prof as Profile | null) ?? null;
}

export async function saveProductToSupabase(product: Product): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'Supabase not configured' };

  const productId = isUuid(product.id) ? product.id : createUuid();
  const payload = {
    id: productId,
    category_id: isUuid(product.category_id) ? product.category_id : null,
    name: product.name,
    name_ur: product.name_ur ?? null,
    slug: product.slug,
    sku: product.sku,
    brand: product.brand ?? null,
    short_description: product.short_description,
    description: product.description,
    price: product.price,
    compare_at_price: product.compare_at_price,
    stock_quantity: product.stock_quantity,
    track_inventory: product.track_inventory,
    low_stock_threshold: product.low_stock_threshold,
    weight_grams: product.weight_grams,
    is_active: product.is_active,
    is_featured: product.is_featured,
    is_best_seller: product.is_best_seller,
    is_new_arrival: Boolean(product.is_new_arrival),
    badge_text: product.badge_text ?? null,
    specs: product.specs ?? {},
    seo_title: product.seo_title,
    seo_description: product.seo_description,
  };

  const { error: prodErr } = await client.from('products').upsert(payload);
  if (prodErr) return { ok: false, error: prodErr.message };

  const { error: imageDeleteError } = await client.from('product_images').delete().eq('product_id', productId);
  if (imageDeleteError) return { ok: false, error: imageDeleteError.message };
  if (product.images.length > 0) {
    const imgRows = product.images.map((im, idx) => ({
      id: isUuid(im.id) ? im.id : createUuid(),
      product_id: productId,
      storage_path: im.storage_path,
      alt_text: im.alt_text,
      sort_order: im.sort_order ?? idx + 1,
      is_primary: idx === 0 ? true : Boolean(im.is_primary),
    }));
    const { error: imgErr } = await client.from('product_images').insert(imgRows);
    if (imgErr) return { ok: false, error: imgErr.message };
  }

  const { error: variantDeleteError } = await client.from('product_variants').delete().eq('product_id', productId);
  if (variantDeleteError) return { ok: false, error: variantDeleteError.message };
  if (product.variants.length > 0) {
    const varRows = product.variants.map((v) => ({
      id: isUuid(v.id) ? v.id : createUuid(),
      product_id: productId,
      sku: v.sku || null,
      label: v.label,
      attributes: v.attributes ?? {},
      price_adjustment: v.price_adjustment,
      stock_quantity: v.stock_quantity,
      is_active: v.is_active,
    }));
    const { error: varErr } = await client.from('product_variants').insert(varRows);
    if (varErr) return { ok: false, error: varErr.message };
  }

  return { ok: true };
}

export async function deleteProductFromSupabase(
  productId: string,
): Promise<{ ok: boolean; archivedInstead?: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client || !isUuid(productId)) return { ok: false, error: 'Invalid Supabase product ID' };

  const { error } = await client.from('products').delete().eq('id', productId);
  if (error) {
    // Archive safely if referenced by historical orders
    const { error: archiveErr } = await client
      .from('products')
      .update({ is_active: false })
      .eq('id', productId);
    if (archiveErr) {
      return { ok: false, error: archiveErr.message };
    }
    return { ok: true, archivedInstead: true };
  }
  return { ok: true };
}

export async function saveCategoryToSupabase(category: Category): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'Supabase not configured' };

  const payload = {
    id: isUuid(category.id) ? category.id : createUuid(),
    parent_id: isUuid(category.parent_id) ? category.parent_id : null,
    name: category.name,
    name_ur: category.name_ur ?? null,
    slug: category.slug,
    description: category.description,
    image_path: category.image_path,
    sort_order: category.sort_order,
    is_active: category.is_active,
    seo_title: category.seo_title ?? null,
    seo_description: category.seo_description ?? null,
  };

  const { error } = await client.from('categories').upsert(payload);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteCategoryFromSupabase(categoryId: string): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client || !isUuid(categoryId)) return { ok: false };
  const { error } = await client.from('categories').delete().eq('id', categoryId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function saveStoreSettingsToSupabase(settings: StoreSettings): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { ok: false };
  const { error } = await client.from('store_settings').upsert({
    key: 'public_config',
    value: settings,
    updated_at: new Date().toISOString(),
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function placeOrderViaSupabase(
  db: StoreDatabaseState,
  input: PlaceOrderInput,
): Promise<PlaceOrderResult> {
  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  try {
    const rpcName =
      input.source === 'manual_whatsapp'
        ? 'create_manual_whatsapp_order'
        : input.source === 'whatsapp_handoff'
        ? 'create_whatsapp_handoff_order'
        : 'create_website_order';

    const rpcParams =
      input.source === 'manual_whatsapp'
        ? {
            p_idempotency_key: input.idempotencyKey,
            p_customer_name: input.customerName,
            p_customer_phone: input.customerPhone,
            p_shipping_city: input.shippingCity,
            p_shipping_address: input.shippingAddress,
            p_coupon_code: input.couponCode ?? null,
            p_lines: input.lines,
            p_confirm_immediately: Boolean(input.confirmImmediately),
            p_admin_note: input.adminNote ?? null,
          }
        : input.source === 'whatsapp_handoff'
        ? {
            p_idempotency_key: input.idempotencyKey,
            p_customer_name: input.customerName,
            p_customer_phone: input.customerPhone,
            p_shipping_city: input.shippingCity,
            p_shipping_address: input.shippingAddress,
            p_coupon_code: input.couponCode ?? null,
            p_lines: input.lines,
          }
        : {
            p_idempotency_key: input.idempotencyKey,
            p_customer_name: input.customerName,
            p_customer_phone: input.customerPhone,
            p_customer_email: input.customerEmail ?? null,
            p_shipping_city: input.shippingCity,
            p_shipping_area: input.shippingArea ?? null,
            p_shipping_address: input.shippingAddress,
            p_postal_code: input.postalCode ?? null,
            p_delivery_instructions: input.deliveryInstructions ?? null,
            p_payment_method: input.paymentMethod,
            p_coupon_code: input.couponCode ?? null,
            p_customer_note: input.customerNote ?? null,
            p_lines: input.lines,
            p_source: input.source,
          };

    const { data, error } = await client.rpc(rpcName, rpcParams);
    if (error || !data) {
      return { ok: false, error: error?.message || 'Order creation failed in Supabase.' };
    }

    const resObj = data as {
      ok: boolean;
      order_id: string;
      order_number: string;
      status: OrderStatus;
      subtotal: number;
      discount_total: number;
      shipping_fee: number;
      grand_total: number;
    };

    // Fetch authoritative order back using track_order RPC (works for guests & auth users)
    const { data: tracked } = await client.rpc('track_order', {
      p_order_number: resObj.order_number,
      p_phone: input.customerPhone,
    });

    const mappedOrder: Order = tracked
      ? mapOrderRow(tracked as Record<string, unknown>)
      : {
          id: resObj.order_id,
          order_number: resObj.order_number,
          customer_id: input.customerId,
          customer_name: input.customerName.trim(),
          customer_phone: normalizePakistaniPhone(input.customerPhone),
          customer_email: input.customerEmail ?? null,
          shipping_city: input.shippingCity,
          shipping_area: input.shippingArea ?? null,
          shipping_address: input.shippingAddress,
          postal_code: input.postalCode ?? null,
          delivery_instructions: input.deliveryInstructions ?? null,
          source: input.source,
          status: resObj.status,
          whatsapp_confirmation_status:
            resObj.status === 'confirmed' ? 'store_confirmed' : 'pending',
          payment_method: 'cod',
          payment_status: 'pending',
          currency: 'PKR',
          subtotal: Number(resObj.subtotal),
          discount_total: Number(resObj.discount_total),
          shipping_fee: Number(resObj.shipping_fee),
          grand_total: Number(resObj.grand_total),
          coupon_id: null,
          coupon_code: input.couponCode ?? null,
          customer_note: input.customerNote ?? null,
          admin_note: input.adminNote ?? null,
          stock_deducted: resObj.status === 'confirmed',
          stock_restocked: false,
          idempotency_key: input.idempotencyKey,
          items: input.lines.map((line, i) => {
            const p = db.products.find((pr) => pr.id === line.productId);
            const v = line.variantId ? p?.variants.find((vr) => vr.id === line.variantId) : null;
            const unit = Math.max(0, (p?.price ?? 0) + (v?.price_adjustment ?? 0));
            return {
              id: `item-${i}`,
              order_id: resObj.order_id,
              product_id: line.productId,
              variant_id: line.variantId ?? null,
              product_name_snapshot: p?.name ?? 'Product',
              sku_snapshot: v?.sku || p?.sku || null,
              variant_snapshot: v?.attributes ?? {},
              image_snapshot: p?.images[0]?.storage_path ?? null,
              unit_price: unit,
              quantity: line.quantity,
              line_total: unit * line.quantity,
              created_at: new Date().toISOString(),
            };
          }),
          status_history: [],
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

    const whatsappMessage = buildWhatsAppOrderMessage({
      storeName: db.settings.store_name,
      orderNumber: mappedOrder.order_number,
      customerName: mappedOrder.customer_name,
      customerPhone: mappedOrder.customer_phone,
      city: mappedOrder.shipping_city,
      address: mappedOrder.shipping_address,
      itemsSummary: mappedOrder.items.map((it) => ({
        name: it.product_name_snapshot,
        productIdOrSku: it.sku_snapshot || it.product_id,
        variant: Object.values(it.variant_snapshot).join(', ') || undefined,
        quantity: it.quantity,
        unitPrice: it.unit_price,
        lineTotal: it.line_total,
      })),
      grandTotal: mappedOrder.grand_total,
      paymentMethodLabel: 'Cash on Delivery (PKR)',
    });

    const waLink = buildWhatsAppLink(db.settings.whatsapp_number, whatsappMessage);

    return {
      ok: true,
      order: mappedOrder,
      whatsappUrl: waLink.url,
      whatsappMessage,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Order submission failed.',
    };
  }
}

export async function updateOrderStatusViaSupabase(params: {
  orderId: string;
  toStatus: OrderStatus;
  note?: string;
  courierName?: string | null;
  trackingReference?: string | null;
  markStoreConfirmed?: boolean;
  paymentStatus?: PaymentStatus;
}): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client || !isUuid(params.orderId)) {
    return { ok: false, error: 'Supabase not configured or non-UUID order ID.' };
  }

  const { error } = await client.rpc('update_order_status', {
    p_order_id: params.orderId,
    p_to_status: params.toStatus,
    p_note: params.note ?? null,
    p_courier_name: params.courierName ?? null,
    p_tracking_reference: params.trackingReference ?? null,
    p_mark_store_confirmed: Boolean(params.markStoreConfirmed),
    p_payment_status: params.paymentStatus ?? null,
  });

  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function trackOrderViaSupabase(orderNumber: string, phone: string): Promise<Order | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const { data, error } = await client.rpc('track_order', {
    p_order_number: orderNumber.trim(),
    p_phone: phone.trim(),
  });

  if (error || !data) return null;
  return mapOrderRow(data as Record<string, unknown>);
}

export async function logWhatsAppHandoffToSupabase(params: {
  orderId?: string | null;
  productId?: string | null;
  handoffType: WhatsAppHandoffLog['handoff_type'];
  targetPhone: string;
  messagePreview: string;
  notes?: string;
}): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  await client.rpc('log_whatsapp_handoff', {
    p_order_id: isUuid(params.orderId) ? params.orderId : null,
    p_product_id: isUuid(params.productId) ? params.productId : null,
    p_handoff_type: params.handoffType,
    p_target_phone: params.targetPhone,
    p_message_preview: params.messagePreview,
    p_notes: params.notes ?? null,
  });
}

export async function adjustInventoryViaSupabase(
  productId: string,
  variantId: string | null,
  newQty: number,
  reason: string,
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client || !isUuid(productId)) return { ok: false };

  const { error } = await client.rpc('adjust_inventory', {
    p_product_id: productId,
    p_variant_id: isUuid(variantId) ? variantId : null,
    p_new_quantity: Math.max(0, Math.floor(newQty)),
    p_reason: reason,
  });

  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function saveCouponToSupabase(coupon: Coupon): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'Supabase not configured.' };
  const { error } = await client.from('coupons').upsert({
    id: isUuid(coupon.id) ? coupon.id : createUuid(), code: coupon.code.trim().toUpperCase(),
    description: coupon.description, discount_type: coupon.discount_type, discount_value: coupon.discount_value,
    minimum_order_amount: coupon.minimum_order_amount, maximum_discount_amount: coupon.maximum_discount_amount,
    starts_at: coupon.starts_at, ends_at: coupon.ends_at, usage_limit: coupon.usage_limit,
    per_customer_limit: coupon.per_customer_limit, usage_count: coupon.usage_count, is_active: coupon.is_active,
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteCouponFromSupabase(couponId: string): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client || !isUuid(couponId)) return { ok: false, error: 'Invalid coupon ID.' };
  const { error } = await client.from('coupons').delete().eq('id', couponId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function saveShippingZoneToSupabase(zone: ShippingZone): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'Supabase not configured.' };
  const { error } = await client.from('shipping_zones').upsert({
    id: isUuid(zone.id) ? zone.id : createUuid(), name: zone.name, cities: zone.cities,
    fee: zone.fee, free_shipping_threshold: zone.free_shipping_threshold,
    estimated_days: zone.estimated_days ?? null, is_active: zone.is_active,
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteShippingZoneFromSupabase(zoneId: string): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client || !isUuid(zoneId)) return { ok: false, error: 'Invalid shipping zone ID.' };
  const { error } = await client.from('shipping_zones').delete().eq('id', zoneId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function saveBannerToSupabase(banner: HomepageBanner): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'Supabase not configured.' };
  const { error } = await client.from('homepage_banners').upsert({
    id: isUuid(banner.id) ? banner.id : createUuid(), title: banner.title, subtitle: banner.subtitle,
    badge_text: banner.badge_text ?? null, image_path: banner.image_path, mobile_image_path: banner.mobile_image_path,
    cta_label: banner.cta_label, cta_url: banner.cta_url,
    secondary_cta_label: banner.secondary_cta_label ?? null, secondary_cta_url: banner.secondary_cta_url ?? null,
    sort_order: banner.sort_order, is_active: banner.is_active,
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function deleteBannerFromSupabase(bannerId: string): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client || !isUuid(bannerId)) return { ok: false, error: 'Invalid banner ID.' };
  const { error } = await client.from('homepage_banners').delete().eq('id', bannerId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function submitReviewToSupabase(review: Review): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client || !isUuid(review.product_id)) return { ok: false, error: 'Review product is unavailable.' };
  const { error } = await client.from('reviews').insert({
    product_id: review.product_id, customer_id: isUuid(review.customer_id) ? review.customer_id : null,
    customer_name: review.customer_name ?? null, customer_city: review.customer_city ?? null,
    rating: review.rating, title: review.title, body: review.body, status: 'pending',
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function moderateReviewInSupabase(
  reviewId: string,
  status: ReviewStatus,
  adminReply?: string,
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client || !isUuid(reviewId)) return { ok: false, error: 'Invalid review ID.' };
  const { error } = await client.from('reviews').update({
    status, ...(adminReply !== undefined ? { admin_reply: adminReply } : {}),
  }).eq('id', reviewId);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function updateOrderWhatsAppStatusInSupabase(
  orderId: string,
  waStatus: WhatsAppConfirmationStatus,
  adminNote?: string,
): Promise<void> {
  const client = getSupabaseClient();
  if (!client || !isUuid(orderId)) return;
  await client
    .from('orders')
    .update({
      whatsapp_confirmation_status: waStatus,
      ...(adminNote !== undefined ? { admin_note: adminNote } : {}),
    })
    .eq('id', orderId);
}

export async function markNotificationReadInSupabase(id?: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  if (id && isUuid(id)) {
    await client.from('notifications').update({ is_read: true }).eq('id', id);
  } else if (!id) {
    await client.from('notifications').update({ is_read: true }).eq('is_read', false);
  }
}

export { isSupabaseConfigured };
