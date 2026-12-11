import type {
  Coupon,
  Order,
  OrderSource,
  OrderStatus,
  Product,
  ProductVariant,
  ShippingZone,
  WhatsAppConfirmationStatus,
} from '../types/database';

export function normalizePakistaniPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0092')) {
    return `92${digits.slice(4)}`;
  }
  if (digits.startsWith('92')) {
    return digits;
  }
  if (digits.startsWith('0')) {
    return `92${digits.slice(1)}`;
  }
  if (digits.length === 10 && digits.startsWith('3')) {
    return `92${digits}`;
  }
  return digits;
}

export function isValidPakistaniPhone(raw: string): boolean {
  const normalized = normalizePakistaniPhone(raw);
  return normalized.length >= 10 && normalized.length <= 15;
}

export function isValidWhatsAppNumber(raw: string): boolean {
  const normalized = normalizePakistaniPhone(raw);
  return /^923\d{9}$/.test(normalized) || (normalized.startsWith('92') && normalized.length >= 11 && normalized.length <= 13);
}

export function phonesMatch(a: string, b: string): boolean {
  const na = normalizePakistaniPhone(a);
  const nb = normalizePakistaniPhone(b);
  if (!na || !nb) return false;
  return na === nb;
}

export interface RequestedOrderLine {
  productId: string;
  variantId?: string | null;
  quantity: number;
}

export interface PricedOrderLine {
  product: Product;
  variant: ProductVariant | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface StockValidationResult {
  valid: boolean;
  errors: Array<{ productId: string; variantId: string | null; reason: string }>;
  lines: PricedOrderLine[];
}

export function validateAndPriceLines(
  requested: RequestedOrderLine[],
  products: Product[],
): StockValidationResult {
  const errors: StockValidationResult['errors'] = [];
  const lines: PricedOrderLine[] = [];

  if (!requested.length) {
    return {
      valid: false,
      errors: [{ productId: '', variantId: null, reason: 'No items selected for this order.' }],
      lines: [],
    };
  }

  for (const item of requested) {
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      errors.push({
        productId: item.productId,
        variantId: item.variantId ?? null,
        reason: 'Quantity must be a positive whole number.',
      });
      continue;
    }

    const product = products.find((p) => p.id === item.productId);
    if (!product || !product.is_active) {
      errors.push({
        productId: item.productId,
        variantId: item.variantId ?? null,
        reason: 'Product is currently unavailable or inactive.',
      });
      continue;
    }

    let variant: ProductVariant | null = null;
    if (item.variantId) {
      variant = product.variants.find((v) => v.id === item.variantId && v.is_active) ?? null;
      if (!variant) {
        errors.push({
          productId: item.productId,
          variantId: item.variantId,
          reason: `Selected variant for "${product.name}" is no longer available.`,
        });
        continue;
      }
    }

    const availableStock = variant ? variant.stock_quantity : product.stock_quantity;
    if (product.track_inventory && availableStock < item.quantity) {
      errors.push({
        productId: product.id,
        variantId: variant?.id ?? null,
        reason:
          availableStock <= 0
            ? `"${product.name}"${variant ? ` (${variant.label})` : ''} is out of stock.`
            : `Only ${availableStock} unit(s) available for "${product.name}"${variant ? ` (${variant.label})` : ''}.`,
      });
      continue;
    }

    const unitPrice = Math.max(0, product.price + (variant ? variant.price_adjustment : 0));
    lines.push({
      product,
      variant,
      quantity: item.quantity,
      unitPrice,
      lineTotal: unitPrice * item.quantity,
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    lines,
  };
}

export interface CouponValidationResult {
  valid: boolean;
  coupon: Coupon | null;
  discountAmount: number;
  error?: string;
}

export function evaluateCoupon(
  codeRaw: string | null | undefined,
  subtotal: number,
  coupons: Coupon[],
  nowMs: number = Date.now(),
): CouponValidationResult {
  if (!codeRaw || !codeRaw.trim()) {
    return { valid: true, coupon: null, discountAmount: 0 };
  }
  const normalized = codeRaw.trim().toUpperCase();
  const coupon = coupons.find((c) => c.code.trim().toUpperCase() === normalized);
  if (!coupon) {
    return { valid: false, coupon: null, discountAmount: 0, error: 'Coupon code not found.' };
  }
  if (!coupon.is_active) {
    return { valid: false, coupon: null, discountAmount: 0, error: 'This coupon is currently paused.' };
  }
  if (coupon.starts_at && new Date(coupon.starts_at).getTime() > nowMs) {
    return { valid: false, coupon: null, discountAmount: 0, error: 'This coupon is not active yet.' };
  }
  if (coupon.ends_at && new Date(coupon.ends_at).getTime() < nowMs) {
    return { valid: false, coupon: null, discountAmount: 0, error: 'This coupon has expired.' };
  }
  if (coupon.usage_limit !== null && coupon.usage_count >= coupon.usage_limit) {
    return { valid: false, coupon: null, discountAmount: 0, error: 'This coupon has reached its usage limit.' };
  }
  if (subtotal < coupon.minimum_order_amount) {
    return {
      valid: false,
      coupon: null,
      discountAmount: 0,
      error: `Minimum order of Rs. ${coupon.minimum_order_amount.toLocaleString('en-PK')} required.`,
    };
  }

  let discount =
    coupon.discount_type === 'fixed'
      ? coupon.discount_value
      : Math.round((subtotal * coupon.discount_value) / 100);

  if (coupon.maximum_discount_amount !== null) {
    discount = Math.min(discount, coupon.maximum_discount_amount);
  }
  discount = Math.max(0, Math.min(discount, subtotal));

  return { valid: true, coupon, discountAmount: discount };
}

export function calculateShippingFee(
  city: string,
  discountedSubtotal: number,
  zones: ShippingZone[],
  defaultFee: number,
  defaultFreeThreshold: number,
): number {
  const cleanCity = city.trim().toLowerCase();
  const matchingZone = zones.find(
    (z) => z.is_active && z.cities.some((c) => c.trim().toLowerCase() === cleanCity),
  );

  const fee = matchingZone ? matchingZone.fee : defaultFee;
  const threshold =
    matchingZone && matchingZone.free_shipping_threshold !== null
      ? matchingZone.free_shipping_threshold
      : defaultFreeThreshold;

  if (threshold > 0 && discountedSubtotal >= threshold) {
    return 0;
  }
  return Math.max(0, fee);
}

export interface OrderTotalsBreakdown {
  subtotal: number;
  discountTotal: number;
  shippingFee: number;
  grandTotal: number;
  coupon: Coupon | null;
  couponError?: string;
}

export function calculateOrderTotals(params: {
  lines: PricedOrderLine[];
  city: string;
  couponCode?: string | null;
  coupons: Coupon[];
  shippingZones: ShippingZone[];
  defaultShippingFee: number;
  defaultFreeThreshold: number;
  nowMs?: number;
}): OrderTotalsBreakdown {
  const subtotal = params.lines.reduce((sum, l) => sum + l.lineTotal, 0);
  const couponEval = evaluateCoupon(params.couponCode, subtotal, params.coupons, params.nowMs);
  const discountTotal = couponEval.valid ? couponEval.discountAmount : 0;
  const netSubtotal = Math.max(0, subtotal - discountTotal);
  const shippingFee = calculateShippingFee(
    params.city,
    netSubtotal,
    params.shippingZones,
    params.defaultShippingFee,
    params.defaultFreeThreshold,
  );
  const grandTotal = netSubtotal + shippingFee;

  return {
    subtotal,
    discountTotal,
    shippingFee,
    grandTotal,
    coupon: couponEval.coupon,
    couponError: couponEval.error,
  };
}

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_confirmation: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['out_for_delivery'],
  out_for_delivery: ['delivered'],
  delivered: ['returned'],
  cancelled: [],
  returned: [],
};

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return false;
  return ALLOWED_ORDER_TRANSITIONS[from].includes(to);
}

export function getStatusStockAction(
  order: Pick<Order, 'stock_deducted' | 'stock_restocked'>,
  toStatus: OrderStatus,
): 'deduct' | 'restock' | 'none' {
  if ((toStatus === 'cancelled' || toStatus === 'returned') && order.stock_deducted && !order.stock_restocked) {
    return 'restock';
  }
  if (!order.stock_deducted && (toStatus === 'confirmed' || toStatus === 'processing')) {
    return 'deduct';
  }
  return 'none';
}

export function applyStockDeltaToProducts(
  products: Product[],
  items: Array<{ product_id: string | null; variant_id: string | null; quantity: number }>,
  direction: 'deduct' | 'restock',
): Product[] {
  const sign = direction === 'deduct' ? -1 : 1;
  return products.map((product) => {
    const matchingItems = items.filter((it) => it.product_id === product.id);
    if (!matchingItems.length || !product.track_inventory) return product;

    let totalDelta = 0;
    const nextVariants = product.variants.map((variant) => {
      const vItems = matchingItems.filter((it) => it.variant_id === variant.id);
      if (!vItems.length) return variant;
      const qtySum = vItems.reduce((s, it) => s + it.quantity, 0);
      totalDelta += qtySum;
      return {
        ...variant,
        stock_quantity: Math.max(0, variant.stock_quantity + sign * qtySum),
      };
    });

    const nonVariantSum = matchingItems
      .filter((it) => !it.variant_id)
      .reduce((s, it) => s + it.quantity, 0);
    totalDelta += nonVariantSum;

    return {
      ...product,
      stock_quantity: Math.max(0, product.stock_quantity + sign * totalDelta),
      variants: nextVariants,
    };
  });
}

export function formatOrderStatusLabel(status: OrderStatus): string {
  switch (status) {
    case 'pending_confirmation':
      return 'Pending Confirmation';
    case 'confirmed':
      return 'Confirmed';
    case 'processing':
      return 'Processing';
    case 'shipped':
      return 'Shipped';
    case 'out_for_delivery':
      return 'Out for Delivery';
    case 'delivered':
      return 'Delivered';
    case 'cancelled':
      return 'Cancelled';
    case 'returned':
      return 'Returned';
  }
}

export function formatOrderSourceLabel(source: OrderSource): string {
  switch (source) {
    case 'website_checkout':
      return 'Website';
    case 'whatsapp_handoff':
      return 'WhatsApp';
    case 'manual_whatsapp':
      return 'WhatsApp (Direct)';
  }
}

export function formatWhatsAppConfirmationLabel(status: WhatsAppConfirmationStatus): string {
  switch (status) {
    case 'pending':
      return 'Pending';
    case 'link_opened':
      return 'Link Opened (Not Confirmed)';
    case 'customer_message_confirmed':
      return 'Customer Message Verified';
    case 'store_confirmed':
      return 'Store Confirmed';
    case 'not_required':
      return 'Not Required';
  }
}

export interface WhatsAppLinkResult {
  ok: boolean;
  url: string | null;
  messageText: string;
  reason?: string;
}

export function buildWhatsAppProductMessage(params: {
  storeName: string;
  productName: string;
  productIdOrSku: string;
  variantLabel?: string | null;
  quantity: number;
  unitPrice: number;
  productUrl: string;
}): string {
  const total = params.unitPrice * params.quantity;
  return [
    `Hello ${params.storeName}, I would like to order this product and confirm availability:`,
    `Product: ${params.productName} (${params.productIdOrSku})`,
    params.variantLabel ? `Variant: ${params.variantLabel}` : null,
    `Quantity: ${params.quantity}`,
    `Current Price: Rs. ${params.unitPrice.toLocaleString('en-PK')} (Total: Rs. ${total.toLocaleString('en-PK')})`,
    `Product URL: ${params.productUrl}`,
    `Please let me know availability and delivery confirmation.`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildWhatsAppOrderMessage(params: {
  storeName: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  city: string;
  address: string;
  itemsSummary: Array<{
    name: string;
    productIdOrSku?: string | null;
    variant?: string;
    quantity: number;
    unitPrice?: number;
    lineTotal: number;
  }>;
  grandTotal: number;
  paymentMethodLabel: string;
}): string {
  const lines = params.itemsSummary.map(
    (it) =>
      `- ${it.name}${it.productIdOrSku ? ` (${it.productIdOrSku})` : ''}${it.variant ? ` [${it.variant}]` : ''} × ${it.quantity}${it.unitPrice ? ` @ Rs. ${it.unitPrice.toLocaleString('en-PK')}` : ''} = Rs. ${it.lineTotal.toLocaleString('en-PK')}`,
  );
  return [
    `Hello ${params.storeName}, please confirm my order:`,
    `Order Reference: ${params.orderNumber}`,
    `Customer: ${params.customerName} (${params.customerPhone})`,
    `Delivery Address: ${params.address}, ${params.city}`,
    `Items:`,
    ...lines,
    `Payment Method: ${params.paymentMethodLabel}`,
    `Order Total: Rs. ${params.grandTotal.toLocaleString('en-PK')}`,
    `Note: My order is pending confirmation until confirmed by the store team.`,
  ].join('\n');
}

export function buildWhatsAppCartMessage(params: {
  storeName: string;
  items: Array<{
    name: string;
    productIdOrSku: string;
    variantLabel?: string | null;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  cartTotal: number;
  shippingFee?: number;
  discountTotal?: number;
  orderNumber?: string;
  customerName?: string;
  customerPhone?: string;
  city?: string;
  address?: string;
}): string {
  const lines = params.items.map(
    (it) =>
      `- ${it.name} (${it.productIdOrSku})${it.variantLabel ? ` [${it.variantLabel}]` : ''} × ${it.quantity} @ Rs. ${it.unitPrice.toLocaleString('en-PK')} = Rs. ${it.lineTotal.toLocaleString('en-PK')}`,
  );
  return [
    `Hello ${params.storeName}, I would like to place an order via WhatsApp:`,
    params.orderNumber ? `Order Reference: ${params.orderNumber}` : null,
    params.customerName ? `Customer: ${params.customerName}${params.customerPhone ? ` (${params.customerPhone})` : ''}` : null,
    params.address || params.city ? `Delivery: ${[params.address, params.city].filter(Boolean).join(', ')}` : null,
    `Items:`,
    ...lines,
    params.discountTotal && params.discountTotal > 0
      ? `Discount: - Rs. ${params.discountTotal.toLocaleString('en-PK')}`
      : null,
    params.shippingFee !== undefined
      ? `Delivery Fee: ${params.shippingFee === 0 ? 'Free' : `Rs. ${params.shippingFee.toLocaleString('en-PK')}`}`
      : null,
    `Cart Total: Rs. ${params.cartTotal.toLocaleString('en-PK')}`,
    `Please confirm availability and Cash on Delivery details.`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildWhatsAppLink(whatsappNumberRaw: string, messageText = ''): WhatsAppLinkResult {
  const digits = normalizePakistaniPhone(whatsappNumberRaw);
  if (!digits || digits.length < 10) {
    return {
      ok: false,
      url: null,
      messageText,
      reason: 'Store WhatsApp number is not configured yet in Admin Settings.',
    };
  }
  return {
    ok: true,
    url: messageText.trim()
      ? `https://wa.me/${digits}?text=${encodeURIComponent(messageText)}`
      : `https://wa.me/${digits}`,
    messageText,
  };
}
