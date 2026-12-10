import {
  INITIAL_ADDRESSES,
  INITIAL_AUDIT_LOGS,
  INITIAL_BANNERS,
  INITIAL_CATEGORIES,
  INITIAL_COUPONS,
  INITIAL_HANDOFF_LOGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_PROFILES,
  INITIAL_REVIEWS,
  INITIAL_SETTINGS,
  INITIAL_SHIPPING_ZONES,
} from '../data/seed';
import {
  applyStockDeltaToProducts,
  buildWhatsAppLink,
  buildWhatsAppOrderMessage,
  calculateOrderTotals,
  canTransitionOrderStatus,
  getStatusStockAction,
  normalizePakistaniPhone,
  phonesMatch,
  validateAndPriceLines,
  type RequestedOrderLine,
} from '../lib/commerce-rules';
import { isSupabaseConfigured } from '../lib/supabase';
import type {
  Address,
  AdminAuditLog,
  AdminNotification,
  AppRole,
  CartItemEntry,
  Category,
  Coupon,
  HomepageBanner,
  Order,
  OrderSource,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  Profile,
  Review,
  ReviewStatus,
  ShippingZone,
  StoreSettings,
  WhatsAppConfirmationStatus,
  WhatsAppHandoffLog,
} from '../types/database';

export interface StoreDatabaseState {
  categories: Category[];
  products: Product[];
  coupons: Coupon[];
  shippingZones: ShippingZone[];
  profiles: Profile[];
  addresses: Address[];
  orders: Order[];
  reviews: Review[];
  banners: HomepageBanner[];
  settings: StoreSettings;
  notifications: AdminNotification[];
  handoffLogs: WhatsAppHandoffLog[];
  auditLogs: AdminAuditLog[];
  newsletterSubscribers: Array<{ email: string; subscribedAt: string }>;
}

export interface SessionState {
  customerId: string | null;
  adminId: string | null;
  cart: CartItemEntry[];
  wishlist: string[];
  compareIds: string[];
  language: 'en' | 'ur';
}

const DB_STORAGE_KEY = 'your_store_db_v1';
const SESSION_STORAGE_KEY = 'your_store_session_v1';

export function createInitialDatabaseState(): StoreDatabaseState {
  return {
    categories: INITIAL_CATEGORIES,
    products: INITIAL_PRODUCTS,
    coupons: INITIAL_COUPONS,
    shippingZones: INITIAL_SHIPPING_ZONES,
    profiles: INITIAL_PROFILES,
    addresses: INITIAL_ADDRESSES,
    orders: INITIAL_ORDERS,
    reviews: INITIAL_REVIEWS,
    banners: INITIAL_BANNERS,
    settings: INITIAL_SETTINGS,
    notifications: INITIAL_NOTIFICATIONS,
    handoffLogs: INITIAL_HANDOFF_LOGS,
    auditLogs: INITIAL_AUDIT_LOGS,
    newsletterSubscribers: [],
  };
}

export function createInitialSessionState(): SessionState {
  return {
    customerId: null,
    adminId: null,
    cart: [],
    wishlist: ['prod-1', 'prod-2'],
    compareIds: ['prod-1', 'prod-7'],
    language: 'en',
  };
}

export function loadDatabaseState(): StoreDatabaseState {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      const init = createInitialDatabaseState();
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(init));
      return init;
    }
    const parsed = JSON.parse(raw) as Partial<StoreDatabaseState>;
    const fallback = createInitialDatabaseState();
    return {
      ...fallback,
      ...parsed,
      settings: { ...fallback.settings, ...(parsed.settings ?? {}) },
    };
  } catch {
    return createInitialDatabaseState();
  }
}

export function saveDatabaseState(state: StoreDatabaseState): void {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues in restricted environments
  }
}

export function loadSessionState(): SessionState {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      const init = createInitialSessionState();
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(init));
      return init;
    }
    const parsed = JSON.parse(raw) as Partial<SessionState>;
    return {
      ...createInitialSessionState(),
      ...parsed,
    };
  } catch {
    return createInitialSessionState();
  }
}

export function saveSessionState(session: SessionState): void {
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota issues
  }
}

export function getPersistenceBackendLabel(): string {
  return isSupabaseConfigured() ? 'Supabase Connected' : 'Local Development Store';
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function generateNextOrderNumber(existingOrders: Order[]): string {
  let maxNum = 94821;
  for (const ord of existingOrders) {
    const match = ord.order_number.match(/^YS-(\d+)$/i);
    if (match) {
      const val = Number(match[1]);
      if (Number.isFinite(val) && val > maxNum) {
        maxNum = val;
      }
    }
  }
  return `YS-${maxNum + 1}`;
}

export interface PlaceOrderInput {
  idempotencyKey: string;
  source: OrderSource;
  customerId: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  shippingCity: string;
  shippingArea?: string | null;
  shippingAddress: string;
  postalCode?: string | null;
  deliveryInstructions?: string | null;
  paymentMethod: PaymentMethod;
  couponCode?: string | null;
  customerNote?: string | null;
  adminNote?: string | null;
  lines: RequestedOrderLine[];
  confirmImmediately?: boolean;
  actor?: Profile | null;
}

export interface PlaceOrderResult {
  ok: boolean;
  order?: Order;
  nextState?: StoreDatabaseState;
  error?: string;
  whatsappUrl?: string | null;
  whatsappMessage?: string;
}

export function createOrderInState(
  db: StoreDatabaseState,
  input: PlaceOrderInput,
): PlaceOrderResult {
  const existing = db.orders.find((o) => o.idempotency_key === input.idempotencyKey);
  if (existing) {
    const msg = buildWhatsAppOrderMessage({
      storeName: db.settings.store_name,
      orderNumber: existing.order_number,
      customerName: existing.customer_name,
      customerPhone: existing.customer_phone,
      city: existing.shipping_city,
      address: existing.shipping_address,
      itemsSummary: existing.items.map((it) => ({
        name: it.product_name_snapshot,
        productIdOrSku: it.sku_snapshot || it.product_id,
        variant: Object.values(it.variant_snapshot).join(', ') || undefined,
        quantity: it.quantity,
        unitPrice: it.unit_price,
        lineTotal: it.line_total,
      })),
      grandTotal: existing.grand_total,
      paymentMethodLabel:
        existing.payment_method === 'cod' ? 'Cash on Delivery (PKR)' : existing.payment_method.toUpperCase(),
    });
    const linkRes = buildWhatsAppLink(db.settings.whatsapp_number, msg);
    return {
      ok: true,
      order: existing,
      nextState: db,
      whatsappUrl: linkRes.url,
      whatsappMessage: msg,
    };
  }

  if (!input.customerName.trim() || !input.customerPhone.trim() || !input.shippingCity.trim() || !input.shippingAddress.trim()) {
    return { ok: false, error: 'Please complete your name, phone number, city, and delivery address.' };
  }

  const normalizedPhone = normalizePakistaniPhone(input.customerPhone);
  if (normalizedPhone.length < 10) {
    return { ok: false, error: 'Please enter a valid Pakistani phone number (e.g. 0300 1234567).' };
  }

  const stockCheck = validateAndPriceLines(input.lines, db.products);
  if (!stockCheck.valid) {
    return {
      ok: false,
      error: stockCheck.errors.map((e) => e.reason).join(' '),
    };
  }

  const totals = calculateOrderTotals({
    lines: stockCheck.lines,
    city: input.shippingCity,
    couponCode: input.couponCode,
    coupons: db.coupons,
    shippingZones: db.shippingZones,
    defaultShippingFee: db.settings.default_shipping_fee,
    defaultFreeThreshold: db.settings.free_shipping_threshold,
  });

  if (input.couponCode && input.couponCode.trim() && totals.couponError) {
    return { ok: false, error: totals.couponError };
  }

  const nowIso = new Date().toISOString();
  const orderId = generateId('ord');
  const orderNumber = generateNextOrderNumber(db.orders);
  const initialStatus: OrderStatus =
    input.source === 'manual_whatsapp' && input.confirmImmediately
      ? 'confirmed'
      : 'pending_confirmation';

  const whatsappStatus: WhatsAppConfirmationStatus =
    input.source === 'manual_whatsapp' && input.confirmImmediately
      ? 'store_confirmed'
      : 'pending';

  const shouldDeduct = initialStatus === 'confirmed';

  const orderItems = stockCheck.lines.map((line) => ({
    id: generateId('oi'),
    order_id: orderId,
    product_id: line.product.id,
    variant_id: line.variant?.id ?? null,
    product_name_snapshot: line.product.name,
    sku_snapshot: line.variant?.sku || line.product.sku,
    variant_snapshot: line.variant?.attributes ?? {},
    image_snapshot: line.product.images.find((im) => im.is_primary)?.storage_path ?? line.product.images[0]?.storage_path ?? null,
    unit_price: line.unitPrice,
    quantity: line.quantity,
    line_total: line.lineTotal,
    created_at: nowIso,
  }));

  const historyNote =
    input.source === 'manual_whatsapp'
      ? initialStatus === 'confirmed'
        ? 'Direct WhatsApp order logged and confirmed by store team.'
        : 'Direct WhatsApp order logged; awaiting confirmation.'
      : input.source === 'whatsapp_handoff'
      ? 'WhatsApp handoff order saved; awaiting customer message & store confirmation.'
      : 'Order placed via website checkout; awaiting manual WhatsApp confirmation.';

  const newOrder: Order = {
    id: orderId,
    order_number: orderNumber,
    customer_id: input.customerId,
    customer_name: input.customerName.trim(),
    customer_phone: normalizedPhone,
    customer_email: input.customerEmail?.trim() || null,
    shipping_city: input.shippingCity.trim(),
    shipping_area: input.shippingArea?.trim() || null,
    shipping_address: input.shippingAddress.trim(),
    postal_code: input.postalCode?.trim() || null,
    delivery_instructions: input.deliveryInstructions?.trim() || null,
    source: input.source,
    status: initialStatus,
    whatsapp_confirmation_status: whatsappStatus,
    payment_method: input.paymentMethod,
    payment_status: 'pending',
    currency: 'PKR',
    subtotal: totals.subtotal,
    discount_total: totals.discountTotal,
    shipping_fee: totals.shippingFee,
    grand_total: totals.grandTotal,
    coupon_id: totals.coupon?.id ?? null,
    coupon_code: totals.coupon?.code ?? null,
    customer_note: input.customerNote?.trim() || null,
    admin_note: input.adminNote?.trim() || null,
    courier_name: null,
    tracking_reference: null,
    stock_deducted: shouldDeduct,
    stock_restocked: false,
    idempotency_key: input.idempotencyKey,
    items: orderItems,
    status_history: [
      {
        id: generateId('osh'),
        order_id: orderId,
        from_status: null,
        to_status: initialStatus,
        note: historyNote,
        changed_by: input.actor?.id ?? input.customerId,
        actor_name: input.actor?.full_name || input.customerName.trim(),
        created_at: nowIso,
      },
    ],
    created_at: nowIso,
    updated_at: nowIso,
  };

  let nextProducts = db.products;
  const extraNotifications: AdminNotification[] = [
    {
      id: generateId('notif'),
      type: 'new_order',
      title: `New Order ${orderNumber} (${initialStatus === 'confirmed' ? 'Confirmed' : 'Awaiting WhatsApp Confirmation'})`,
      body: `${newOrder.customer_name} (${newOrder.shipping_city}) — Rs. ${newOrder.grand_total.toLocaleString('en-PK')}`,
      related_order_id: orderId,
      recipient_id: null,
      is_read: false,
      created_at: nowIso,
    },
  ];

  if (shouldDeduct) {
    nextProducts = applyStockDeltaToProducts(db.products, orderItems, 'deduct');
    for (const p of nextProducts) {
      if (p.track_inventory && p.stock_quantity <= p.low_stock_threshold) {
        const wasLow = db.products.find((op) => op.id === p.id);
        if (wasLow && wasLow.stock_quantity > p.low_stock_threshold) {
          extraNotifications.push({
            id: generateId('notif'),
            type: 'low_stock',
            title: `Low Stock Alert: ${p.name}`,
            body: `Only ${p.stock_quantity} unit(s) remaining (threshold: ${p.low_stock_threshold}).`,
            related_order_id: orderId,
            recipient_id: null,
            is_read: false,
            created_at: nowIso,
          });
        }
      }
    }
  }

  const nextCoupons = totals.coupon
    ? db.coupons.map((c) =>
        c.id === totals.coupon!.id ? { ...c, usage_count: c.usage_count + 1, updated_at: nowIso } : c,
      )
    : db.coupons;

  const nextAuditLogs = input.actor
    ? [
        {
          id: generateId('audit'),
          actor_id: input.actor.id,
          actor_name: input.actor.full_name || 'Staff',
          action: `${input.source}_created`,
          entity_type: 'order',
          entity_id: orderId,
          before_data: null,
          after_data: { order_number: orderNumber, grand_total: newOrder.grand_total },
          reason: historyNote,
          created_at: nowIso,
        },
        ...db.auditLogs,
      ]
    : db.auditLogs;

  const nextState: StoreDatabaseState = {
    ...db,
    products: nextProducts,
    coupons: nextCoupons,
    orders: [newOrder, ...db.orders],
    notifications: [...extraNotifications, ...db.notifications],
    auditLogs: nextAuditLogs,
  };

  const whatsappMessage = buildWhatsAppOrderMessage({
    storeName: db.settings.store_name,
    orderNumber: newOrder.order_number,
    customerName: newOrder.customer_name,
    customerPhone: newOrder.customer_phone,
    city: newOrder.shipping_city,
    address: newOrder.shipping_address,
    itemsSummary: newOrder.items.map((it) => ({
      name: it.product_name_snapshot,
      productIdOrSku: it.sku_snapshot || it.product_id,
      variant: Object.values(it.variant_snapshot).join(', ') || undefined,
      quantity: it.quantity,
      unitPrice: it.unit_price,
      lineTotal: it.line_total,
    })),
    grandTotal: newOrder.grand_total,
    paymentMethodLabel:
      newOrder.payment_method === 'cod' ? 'Cash on Delivery (PKR)' : newOrder.payment_method.toUpperCase(),
  });
  const linkRes = buildWhatsAppLink(db.settings.whatsapp_number, whatsappMessage);

  return {
    ok: true,
    order: newOrder,
    nextState,
    whatsappUrl: linkRes.url,
    whatsappMessage,
  };
}

export function transitionOrderStatusInState(
  db: StoreDatabaseState,
  params: {
    orderId: string;
    toStatus: OrderStatus;
    note?: string;
    actor: Profile;
    courierName?: string | null;
    trackingReference?: string | null;
    markStoreConfirmed?: boolean;
    paymentStatus?: PaymentStatus;
  },
): { ok: boolean; nextState?: StoreDatabaseState; order?: Order; error?: string } {
  const existing = db.orders.find((o) => o.id === params.orderId);
  if (!existing) {
    return { ok: false, error: 'Order not found.' };
  }

  if (!canTransitionOrderStatus(existing.status, params.toStatus)) {
    return {
      ok: false,
      error: `Cannot transition order ${existing.order_number} from "${existing.status}" to "${params.toStatus}".`,
    };
  }

  const nowIso = new Date().toISOString();
  const stockAction = getStatusStockAction(existing, params.toStatus);
  let nextProducts = db.products;
  const newNotifications: AdminNotification[] = [];

  if (stockAction === 'deduct') {
    // Re-check stock availability on manual confirmation
    for (const item of existing.items) {
      if (!item.product_id) continue;
      const prod = db.products.find((p) => p.id === item.product_id);
      if (prod && prod.track_inventory) {
        const variant = item.variant_id ? prod.variants.find((v) => v.id === item.variant_id) : null;
        const avail = variant ? variant.stock_quantity : prod.stock_quantity;
        if (avail < item.quantity) {
          return {
            ok: false,
            error: `Insufficient stock for "${item.product_name_snapshot}" (${avail} available, ${item.quantity} needed).`,
          };
        }
      }
    }
    nextProducts = applyStockDeltaToProducts(db.products, existing.items, 'deduct');
    for (const p of nextProducts) {
      if (p.track_inventory && p.stock_quantity <= p.low_stock_threshold) {
        const prev = db.products.find((op) => op.id === p.id);
        if (prev && prev.stock_quantity > p.low_stock_threshold) {
          newNotifications.push({
            id: generateId('notif'),
            type: 'low_stock',
            title: `Low Stock Alert: ${p.name}`,
            body: `Only ${p.stock_quantity} unit(s) remaining after confirming ${existing.order_number}.`,
            related_order_id: existing.id,
            recipient_id: null,
            is_read: false,
            created_at: nowIso,
          });
        }
      }
    }
  } else if (stockAction === 'restock') {
    nextProducts = applyStockDeltaToProducts(db.products, existing.items, 'restock');
  }

  const updatedOrder: Order = {
    ...existing,
    status: params.toStatus,
    whatsapp_confirmation_status:
      params.markStoreConfirmed || params.toStatus === 'confirmed'
        ? 'store_confirmed'
        : existing.whatsapp_confirmation_status,
    courier_name: params.courierName !== undefined ? params.courierName : existing.courier_name,
    tracking_reference:
      params.trackingReference !== undefined ? params.trackingReference : existing.tracking_reference,
    payment_status: params.paymentStatus ?? (params.toStatus === 'delivered' ? 'paid' : existing.payment_status),
    stock_deducted: stockAction === 'deduct' ? true : existing.stock_deducted,
    stock_restocked: stockAction === 'restock' ? true : existing.stock_restocked,
    status_history: [
      ...existing.status_history,
      {
        id: generateId('osh'),
        order_id: existing.id,
        from_status: existing.status,
        to_status: params.toStatus,
        note: params.note?.trim() || `Status updated to ${params.toStatus}`,
        changed_by: params.actor.id,
        actor_name: params.actor.full_name || params.actor.email || 'Admin',
        created_at: nowIso,
      },
    ],
    updated_at: nowIso,
  };

  const auditEntry: AdminAuditLog = {
    id: generateId('audit'),
    actor_id: params.actor.id,
    actor_name: params.actor.full_name || 'Admin',
    action: 'order_status_updated',
    entity_type: 'order',
    entity_id: existing.id,
    before_data: { status: existing.status },
    after_data: { status: params.toStatus, stock_action: stockAction },
    reason: params.note?.trim() || null,
    created_at: nowIso,
  };

  return {
    ok: true,
    order: updatedOrder,
    nextState: {
      ...db,
      products: nextProducts,
      orders: db.orders.map((o) => (o.id === existing.id ? updatedOrder : o)),
      notifications: [...newNotifications, ...db.notifications],
      auditLogs: [auditEntry, ...db.auditLogs],
    },
  };
}

export function findOrderForTracking(
  orders: Order[],
  orderNumberRaw: string,
  phoneRaw: string,
): Order | null {
  const cleanOrderNum = orderNumberRaw.trim().toUpperCase();
  if (!cleanOrderNum || !phoneRaw.trim()) return null;
  const candidate = orders.find((o) => o.order_number.trim().toUpperCase() === cleanOrderNum);
  if (!candidate) return null;
  return phonesMatch(candidate.customer_phone, phoneRaw) ? candidate : null;
}

export function hasAdminAccess(profile: Profile | null | undefined): boolean {
  if (!profile || !profile.is_active) return false;
  const adminRoles: AppRole[] = ['owner', 'admin', 'staff'];
  return adminRoles.includes(profile.role);
}

export function getModerationSummary(reviews: Review[], productId: string): { avg: number; count: number } {
  const approved = reviews.filter((r) => r.product_id === productId && r.status === 'approved');
  if (!approved.length) return { avg: 0, count: 0 };
  const sum = approved.reduce((s, r) => s + r.rating, 0);
  return {
    avg: Number((sum / approved.length).toFixed(1)),
    count: approved.length,
  };
}

export function exportOrdersToCsv(orders: Order[]): string {
  const headers = [
    'Order Number',
    'Created At',
    'Customer Name',
    'Phone',
    'City',
    'Address',
    'Channel',
    'Status',
    'WhatsApp Confirmation',
    'Payment Method',
    'Payment Status',
    'Subtotal (PKR)',
    'Discount (PKR)',
    'Shipping (PKR)',
    'Grand Total (PKR)',
  ];
  const escape = (val: unknown) => {
    const str = String(val ?? '').replace(/"/g, '""');
    return `"${str}"`;
  };
  const rows = orders.map((o) =>
    [
      o.order_number,
      o.created_at,
      o.customer_name,
      o.customer_phone,
      o.shipping_city,
      o.shipping_address,
      o.source,
      o.status,
      o.whatsapp_confirmation_status,
      o.payment_method,
      o.payment_status,
      o.subtotal,
      o.discount_total,
      o.shipping_fee,
      o.grand_total,
    ]
      .map(escape)
      .join(','),
  );
  return [headers.map(escape).join(','), ...rows].join('\n');
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/csv;charset=utf-8;'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function updateReviewStatusInState(
  db: StoreDatabaseState,
  reviewId: string,
  status: ReviewStatus,
  adminReply?: string,
): StoreDatabaseState {
  const nowIso = new Date().toISOString();
  return {
    ...db,
    reviews: db.reviews.map((r) =>
      r.id === reviewId
        ? {
            ...r,
            status,
            admin_reply: adminReply !== undefined ? adminReply : r.admin_reply,
            updated_at: nowIso,
          }
        : r,
    ),
  };
}
