import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyStockDeltaToProducts,
  buildWhatsAppCartMessage,
  buildWhatsAppLink,
  buildWhatsAppOrderMessage,
  buildWhatsAppProductMessage,
  calculateOrderTotals,
  canTransitionOrderStatus,
  formatOrderSourceLabel,
  formatOrderStatusLabel,
  getStatusStockAction,
  isValidWhatsAppNumber,
  normalizePakistaniPhone,
  phonesMatch,
  validateAndPriceLines,
} from './commerce-rules';
import type { Coupon, Product, ShippingZone } from '../types/database';

const sampleProduct: Product = {
  id: 'prod-1',
  category_id: 'cat-1',
  name: 'Apex Pro Earbuds',
  slug: 'apex-pro-earbuds',
  sku: 'YS-AUD-01',
  brand: 'Apex',
  short_description: 'ANC Earbuds',
  description: 'Full description',
  price: 8500,
  compare_at_price: 11000,
  stock_quantity: 10,
  track_inventory: true,
  low_stock_threshold: 3,
  weight_grams: 180,
  is_active: true,
  is_featured: true,
  is_best_seller: true,
  seo_title: null,
  seo_description: null,
  images: [],
  variants: [
    {
      id: 'var-1',
      product_id: 'prod-1',
      sku: 'YS-AUD-01-BLK',
      label: 'Midnight Black',
      attributes: { colour: 'Black' },
      price_adjustment: 0,
      stock_quantity: 4,
      is_active: true,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    },
    {
      id: 'var-2',
      product_id: 'prod-1',
      sku: 'YS-AUD-01-PRO',
      label: 'Bundle with Case',
      attributes: { edition: 'Bundle' },
      price_adjustment: 1000,
      stock_quantity: 0,
      is_active: true,
      created_at: '2026-01-01T00:00:00Z',
      updated_at: '2026-01-01T00:00:00Z',
    },
  ],
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const sampleCoupons: Coupon[] = [
  {
    id: 'coup-1',
    code: 'WELCOME10',
    description: '10% off up to Rs. 1,500',
    discount_type: 'percentage',
    discount_value: 10,
    minimum_order_amount: 2000,
    maximum_discount_amount: 1500,
    starts_at: '2025-01-01T00:00:00Z',
    ends_at: '2030-01-01T00:00:00Z',
    usage_limit: 100,
    per_customer_limit: 1,
    usage_count: 5,
    is_active: true,
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-01T00:00:00Z',
  },
];

const sampleZones: ShippingZone[] = [
  {
    id: 'zone-1',
    name: 'Major Cities',
    cities: ['Lahore', 'Karachi', 'Islamabad'],
    fee: 250,
    free_shipping_threshold: 5000,
    is_active: true,
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-01T00:00:00Z',
  },
];

test('Pakistani phone normalization and matching works across formats', () => {
  assert.equal(normalizePakistaniPhone('0300-1234567'), '923001234567');
  assert.equal(normalizePakistaniPhone('+92 300 1234567'), '923001234567');
  assert.equal(phonesMatch('03001234567', '+92 300 1234567'), true);
  assert.equal(phonesMatch('03001234567', '03211234567'), false);
});

test('validateAndPriceLines rejects out-of-stock variants and calculates authoritative prices', () => {
  const outOfStock = validateAndPriceLines(
    [{ productId: 'prod-1', variantId: 'var-2', quantity: 1 }],
    [sampleProduct],
  );
  assert.equal(outOfStock.valid, false);
  assert.match(outOfStock.errors[0].reason, /out of stock/i);

  const valid = validateAndPriceLines(
    [{ productId: 'prod-1', variantId: 'var-1', quantity: 2 }],
    [sampleProduct],
  );
  assert.equal(valid.valid, true);
  assert.equal(valid.lines[0].unitPrice, 8500);
  assert.equal(valid.lines[0].lineTotal, 17000);
});

test('calculateOrderTotals computes authoritative subtotal, capped coupon discount, and free shipping', () => {
  const priced = validateAndPriceLines(
    [{ productId: 'prod-1', variantId: 'var-1', quantity: 2 }],
    [sampleProduct],
  );
  const totals = calculateOrderTotals({
    lines: priced.lines,
    city: 'Lahore',
    couponCode: 'WELCOME10',
    coupons: sampleCoupons,
    shippingZones: sampleZones,
    defaultShippingFee: 350,
    defaultFreeThreshold: 5000,
    nowMs: Date.parse('2026-06-01T00:00:00Z'),
  });
  assert.equal(totals.subtotal, 17000);
  assert.equal(totals.discountTotal, 1500);
  assert.equal(totals.shippingFee, 0);
  assert.equal(totals.grandTotal, 15500);
});

test('order state machine blocks invalid transitions and prevents duplicate restocks', () => {
  assert.equal(canTransitionOrderStatus('pending_confirmation', 'confirmed'), true);
  assert.equal(canTransitionOrderStatus('pending_confirmation', 'delivered'), false);
  assert.equal(canTransitionOrderStatus('cancelled', 'confirmed'), false);
  assert.equal(canTransitionOrderStatus('delivered', 'returned'), true);

  assert.equal(getStatusStockAction({ stock_deducted: true, stock_restocked: false }, 'cancelled'), 'restock');
  assert.equal(getStatusStockAction({ stock_deducted: true, stock_restocked: true }, 'cancelled'), 'none');

  const deducted = applyStockDeltaToProducts(
    [sampleProduct],
    [{ product_id: 'prod-1', variant_id: 'var-1', quantity: 2 }],
    'deduct',
  );
  assert.equal(deducted[0].variants[0].stock_quantity, 2);
  assert.equal(deducted[0].stock_quantity, 8);

  const restocked = applyStockDeltaToProducts(
    deducted,
    [{ product_id: 'prod-1', variant_id: 'var-1', quantity: 2 }],
    'restock',
  );
  assert.equal(restocked[0].variants[0].stock_quantity, 4);
  assert.equal(restocked[0].stock_quantity, 10);
});

test('WhatsApp builder encodes product & order messages and fails gracefully without store number', () => {
  const prodMsg = buildWhatsAppProductMessage({
    storeName: 'YOUR STORE',
    productName: 'Apex Pro Earbuds',
    productIdOrSku: 'YS-AUD-01',
    variantLabel: 'Midnight Black',
    quantity: 1,
    unitPrice: 8500,
    productUrl: 'https://example.com/product/apex-pro-earbuds',
  });
  assert.match(prodMsg, /Apex Pro Earbuds/);
  assert.match(prodMsg, /Midnight Black/);
  assert.match(prodMsg, /Rs\. 8,500/);

  const orderMsg = buildWhatsAppOrderMessage({
    storeName: 'YOUR STORE',
    orderNumber: 'YS-94821',
    customerName: 'Muhammad Khan',
    customerPhone: '+92 300 1234567',
    city: 'Islamabad',
    address: 'House 123, Sector G-8/2',
    itemsSummary: [{ name: 'Apex Pro Earbuds', variant: 'Midnight Black', quantity: 1, lineTotal: 8500 }],
    grandTotal: 8500,
    paymentMethodLabel: 'Cash on Delivery (COD)',
  });
  assert.match(orderMsg, /YS-94821/);
  assert.match(orderMsg, /pending confirmation/i);

  const missingNumber = buildWhatsAppLink('', orderMsg);
  assert.equal(missingNumber.ok, false);
  assert.equal(missingNumber.url, null);

  const validLink = buildWhatsAppLink('0300-1234567', orderMsg);
  assert.equal(validLink.ok, true);
  assert.ok(validLink.url?.startsWith('https://wa.me/923001234567?text='));
});

test('WhatsApp number validator enforces 923XXXXXXXXX format and cart message includes total and SKUs', () => {
  assert.equal(isValidWhatsAppNumber('923001234567'), true);
  assert.equal(isValidWhatsAppNumber('03001234567'), true);
  assert.equal(isValidWhatsAppNumber('12345'), false);

  assert.equal(formatOrderStatusLabel('pending_confirmation'), 'Pending Confirmation');
  assert.equal(formatOrderSourceLabel('website_checkout'), 'Website');
  assert.equal(formatOrderSourceLabel('whatsapp_handoff'), 'WhatsApp');

  const cartMsg = buildWhatsAppCartMessage({
    storeName: 'YOUR STORE',
    orderNumber: 'YS-88001',
    items: [
      {
        name: 'Apex Pro Earbuds',
        productIdOrSku: 'YS-AUD-01',
        variantLabel: 'Midnight Black',
        quantity: 2,
        unitPrice: 8500,
        lineTotal: 17000,
      },
    ],
    shippingFee: 250,
    cartTotal: 17250,
  });
  assert.match(cartMsg, /Order Reference: YS-88001/);
  assert.match(cartMsg, /YS-AUD-01/);
  assert.match(cartMsg, /Midnight Black/);
  assert.match(cartMsg, /Cart Total: Rs\. 17,250/);
});
