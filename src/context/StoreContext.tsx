import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { TRANSLATIONS, type LanguageCode } from '../i18n/translations';
import {
  buildWhatsAppCartMessage,
  buildWhatsAppLink,
  buildWhatsAppProductMessage,
  normalizePakistaniPhone,
} from '../lib/commerce-rules';
import { INITIAL_SETTINGS } from '../data/seed';
import {
  createInitialDatabaseState,
  createInitialSessionState,
  createOrderInState,
  findOrderForTracking,
  generateId,
  hasAdminAccess,
  loadDatabaseState,
  loadSessionState,
  saveDatabaseState,
  saveSessionState,
  transitionOrderStatusInState,
  type PlaceOrderInput,
  type PlaceOrderResult,
  type SessionState,
  type StoreDatabaseState,
} from '../services/store.service';
import {
  adjustInventoryViaSupabase,
  createUuid,
  deleteBannerFromSupabase,
  deleteCategoryFromSupabase,
  deleteCouponFromSupabase,
  deleteProductFromSupabase,
  deleteShippingZoneFromSupabase,
  fetchAdminStoreData,
  fetchCustomerOwnData,
  fetchPublicStoreData,
  getActiveSupabaseProfile,
  isSupabaseConfigured,
  logWhatsAppHandoffToSupabase,
  markNotificationReadInSupabase,
  moderateReviewInSupabase,
  placeOrderViaSupabase,
  saveBannerToSupabase,
  saveCategoryToSupabase,
  saveCouponToSupabase,
  saveProductToSupabase,
  saveShippingZoneToSupabase,
  saveStoreSettingsToSupabase,
  signInSupabaseAccount,
  signOutSupabaseAccount,
  signUpSupabaseCustomer,
  submitReviewToSupabase,
  trackOrderViaSupabase,
  updateOrderStatusViaSupabase,
  updateOrderWhatsAppStatusInSupabase,
  uploadProductImageToSupabase,
} from '../services/supabase.service';
import type {
  Address,
  AdminNotification,
  Category,
  Coupon,
  HomepageBanner,
  Order,
  OrderStatus,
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

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
}

interface StoreContextValue {
  db: StoreDatabaseState;
  session: SessionState;
  t: (typeof TRANSLATIONS)['en'];
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  toggleLanguage: () => void;

  supabaseEnabled: boolean;

  // Derived active users
  currentCustomer: Profile | null;
  currentAdmin: Profile | null;
  isAdminAuthenticated: boolean;

  // Cart, Wishlist, Compare
  cartCount: number;
  cartSubtotal: number;
  addToCart: (productId: string, variantId?: string | null, quantity?: number) => void;
  updateCartQuantity: (entryId: string, quantity: number) => void;
  removeFromCart: (entryId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  toggleCompare: (productId: string) => void;
  isCompared: (productId: string) => boolean;
  clearCompare: () => void;

  // Customer auth & profile
  signInCustomer: (
    identifier: string,
    password?: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  registerCustomer: (data: {
    fullName: string;
    email: string;
    phone: string;
    password?: string;
  }) => Promise<{ ok: boolean; needsEmailVerification?: boolean; error?: string }>;
  signOutCustomer: () => void;
  saveCustomerAddress: (addr: Omit<Address, 'id' | 'customer_id' | 'created_at' | 'updated_at'>) => void;
  deleteCustomerAddress: (id: string) => void;

  // Admin auth
  signInAdmin: (email: string, password?: string) => Promise<{ ok: boolean; error?: string }>;
  signInDemoAdmin: () => void;
  signOutAdmin: () => void;

  // Orders & WhatsApp workflow
  placeOrder: (input: PlaceOrderInput) => Promise<PlaceOrderResult>;
  trackOrderLookup: (orderNumber: string, phone: string) => Promise<Order | null>;
  recordWhatsAppHandoffOpen: (params: {
    orderId?: string | null;
    productId?: string | null;
    handoffType: WhatsAppHandoffLog['handoff_type'];
    messagePreview: string;
    notes?: string;
  }) => void;
  buildProductWhatsAppUrl: (product: Product, variantLabel: string | null, qty: number, unitPrice: number) => {
    ok: boolean;
    url: string | null;
    messageText: string;
    reason?: string;
  };
  buildCartWhatsAppUrl: (opts?: {
    orderNumber?: string;
    shippingFee?: number;
    discountTotal?: number;
    customerName?: string;
    customerPhone?: string;
    city?: string;
    address?: string;
  }) => {
    ok: boolean;
    url: string | null;
    messageText: string;
    reason?: string;
  };
  updateOrderStatus: (params: {
    orderId: string;
    toStatus: OrderStatus;
    note?: string;
    courierName?: string | null;
    trackingReference?: string | null;
    markStoreConfirmed?: boolean;
    paymentStatus?: PaymentStatus;
  }) => { ok: boolean; error?: string };
  updateOrderWhatsAppStatus: (
    orderId: string,
    waStatus: WhatsAppConfirmationStatus,
    adminNote?: string,
  ) => void;

  // Storage & Catalog
  uploadProductImage: (
    file: File,
    folder?: 'products' | 'categories' | 'banners',
    slugHint?: string,
  ) => Promise<{ ok: boolean; storagePath?: string; publicUrl?: string; error?: string }>;
  upsertProduct: (product: Product) => void;
  deleteProduct: (productId: string) => void;
  upsertCategory: (category: Category) => void;
  deleteCategory: (categoryId: string) => void;
  adjustInventoryStock: (
    productId: string,
    variantId: string | null,
    newQty: number,
    reason: string,
  ) => void;
  upsertCoupon: (coupon: Coupon) => void;
  deleteCoupon: (couponId: string) => void;
  upsertShippingZone: (zone: ShippingZone) => void;
  deleteShippingZone: (zoneId: string) => void;
  upsertBanner: (banner: HomepageBanner) => void;
  deleteBanner: (bannerId: string) => void;
  updateSettings: (partial: Partial<StoreSettings>) => void;
  submitReview: (data: {
    productId: string;
    rating: number;
    title: string;
    body: string;
    customerName: string;
    customerCity?: string;
  }) => void;
  moderateReview: (reviewId: string, status: ReviewStatus, adminReply?: string) => void;
  upsertTeamMember: (profile: Profile) => void;
  toggleTeamMemberActive: (profileId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  subscribeNewsletter: (email: string) => void;
  resetDemoData: () => void;

  // UI feedback
  toasts: ToastMessage[];
  showToast: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  confirmDialog: ConfirmDialogState | null;
  openConfirm: (dialog: ConfirmDialogState) => void;
  closeConfirm: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const supabaseEnabled = isSupabaseConfigured();
  const [db, setDb] = useState<StoreDatabaseState>(() => loadDatabaseState());
  const [session, setSession] = useState<SessionState>(() => loadSessionState());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  useEffect(() => {
    if (!supabaseEnabled) return;
    let active = true;

    (async () => {
      const publicRes = await fetchPublicStoreData(INITIAL_SETTINGS);
      if (!active) return;
      if (publicRes.ok) {
        setDb((prev) => ({
          ...prev,
          ...(publicRes.categories !== undefined ? { categories: publicRes.categories } : {}),
          ...(publicRes.products !== undefined ? { products: publicRes.products } : {}),
          ...(publicRes.shippingZones !== undefined ? { shippingZones: publicRes.shippingZones } : {}),
          ...(publicRes.coupons !== undefined ? { coupons: publicRes.coupons } : {}),
          ...(publicRes.banners !== undefined ? { banners: publicRes.banners } : {}),
          ...(publicRes.reviews !== undefined ? { reviews: publicRes.reviews } : {}),
          ...(publicRes.settings !== undefined ? { settings: publicRes.settings } : {}),
        }));
      }

      const activeProfile = await getActiveSupabaseProfile();
      if (!active || !activeProfile) return;

      if (hasAdminAccess(activeProfile)) {
        setSession((prev) => ({ ...prev, adminId: activeProfile.id }));
        const adminRes = await fetchAdminStoreData();
        if (!active || !adminRes.ok) return;
        setDb((prev) => ({
          ...prev,
          ...(adminRes.orders !== undefined ? { orders: adminRes.orders } : {}),
          ...(adminRes.profiles !== undefined ? { profiles: adminRes.profiles } : {}),
          ...(adminRes.notifications !== undefined ? { notifications: adminRes.notifications } : {}),
          ...(adminRes.handoffLogs !== undefined ? { handoffLogs: adminRes.handoffLogs } : {}),
          ...(adminRes.auditLogs !== undefined ? { auditLogs: adminRes.auditLogs } : {}),
        }));
      } else if (activeProfile.role === 'customer') {
        setSession((prev) => ({ ...prev, customerId: activeProfile.id }));
        const custRes = await fetchCustomerOwnData(activeProfile.id);
        if (!active) return;
        setDb((prev) => ({
          ...prev,
          profiles: prev.profiles.some((p) => p.id === activeProfile.id)
            ? prev.profiles.map((p) => (p.id === activeProfile.id ? activeProfile : p))
            : [activeProfile, ...prev.profiles],
          orders: custRes.orders.length > 0 ? custRes.orders : prev.orders,
          addresses: custRes.addresses.length > 0 ? custRes.addresses : prev.addresses,
        }));
      }
    })();

    return () => {
      active = false;
    };
  }, [supabaseEnabled]);

  useEffect(() => {
    saveDatabaseState(db);
  }, [db]);

  useEffect(() => {
    saveSessionState(session);
  }, [session]);

  useEffect(() => {
    const html = document.documentElement;
    html.lang = session.language;
    html.dir = session.language === 'ur' ? 'rtl' : 'ltr';
  }, [session.language]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (text: string, type: ToastMessage['type'] = 'success') => {
      const id = generateId('toast');
      setToasts((prev) => [...prev, { id, type, text }]);
      setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast],
  );

  const openConfirm = useCallback((dialog: ConfirmDialogState) => {
    setConfirmDialog(dialog);
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmDialog(null);
  }, []);

  const setLanguage = useCallback((language: LanguageCode) => {
    setSession((prev) => ({ ...prev, language }));
  }, []);

  const toggleLanguage = useCallback(() => {
    setSession((prev) => ({ ...prev, language: prev.language === 'en' ? 'ur' : 'en' }));
  }, []);

  const currentCustomer = useMemo(
    () => db.profiles.find((p) => p.id === session.customerId && p.role === 'customer') ?? null,
    [db.profiles, session.customerId],
  );

  const currentAdmin = useMemo(() => {
    const found = db.profiles.find((p) => p.id === session.adminId) ?? null;
    return hasAdminAccess(found) ? found : null;
  }, [db.profiles, session.adminId]);

  const isAdminAuthenticated = Boolean(currentAdmin);

  const cartCount = useMemo(
    () => session.cart.reduce((sum, item) => sum + item.quantity, 0),
    [session.cart],
  );

  const cartSubtotal = useMemo(() => {
    return session.cart.reduce((sum, item) => {
      const prod = db.products.find((p) => p.id === item.product_id);
      if (!prod) return sum;
      const variant = item.variant_id
        ? prod.variants.find((v) => v.id === item.variant_id)
        : null;
      const unitPrice = Math.max(0, prod.price + (variant?.price_adjustment ?? 0));
      return sum + unitPrice * item.quantity;
    }, 0);
  }, [session.cart, db.products]);

  const addToCart = useCallback(
    (productId: string, variantId: string | null = null, quantity = 1) => {
      const prod = db.products.find((p) => p.id === productId && p.is_active);
      if (!prod) {
        showToast('Product is currently unavailable.', 'error');
        return;
      }
      const resolvedVariantId = variantId ?? prod.variants.find((v) => v.is_active)?.id ?? null;
      const variant = resolvedVariantId
        ? prod.variants.find((v) => v.id === resolvedVariantId && v.is_active) ?? null
        : null;
      const available = variant ? variant.stock_quantity : prod.stock_quantity;
      if (prod.track_inventory && available <= 0) {
        showToast('This item is currently out of stock.', 'error');
        return;
      }

      setSession((prev) => {
        const existingIdx = prev.cart.findIndex(
          (c) => c.product_id === productId && (c.variant_id ?? null) === resolvedVariantId,
        );
        if (existingIdx >= 0) {
          const currentQty = prev.cart[existingIdx].quantity;
          const nextQty = prod.track_inventory
            ? Math.min(available, currentQty + quantity)
            : currentQty + quantity;
          const nextCart = [...prev.cart];
          nextCart[existingIdx] = { ...nextCart[existingIdx], quantity: nextQty };
          return { ...prev, cart: nextCart };
        }
        const safeQty = prod.track_inventory ? Math.min(available, Math.max(1, quantity)) : Math.max(1, quantity);
        return {
          ...prev,
          cart: [
            ...prev.cart,
            {
              id: generateId('cart'),
              product_id: productId,
              variant_id: resolvedVariantId,
              quantity: safeQty,
            },
          ],
        };
      });
      showToast(`Added "${prod.name}" to cart.`, 'success');
    },
    [db.products, showToast],
  );

  const updateCartQuantity = useCallback(
    (entryId: string, quantity: number) => {
      if (quantity <= 0) {
        setSession((prev) => ({ ...prev, cart: prev.cart.filter((c) => c.id !== entryId) }));
        return;
      }
      setSession((prev) => ({
        ...prev,
        cart: prev.cart.map((c) => {
          if (c.id !== entryId) return c;
          const prod = db.products.find((p) => p.id === c.product_id);
          if (!prod) return { ...c, quantity };
          const variant = c.variant_id ? prod.variants.find((v) => v.id === c.variant_id) : null;
          const available = variant ? variant.stock_quantity : prod.stock_quantity;
          const capped = prod.track_inventory ? Math.min(Math.max(1, quantity), Math.max(1, available)) : quantity;
          return { ...c, quantity: capped };
        }),
      }));
    },
    [db.products],
  );

  const removeFromCart = useCallback((entryId: string) => {
    setSession((prev) => ({ ...prev, cart: prev.cart.filter((c) => c.id !== entryId) }));
  }, []);

  const clearCart = useCallback(() => {
    setSession((prev) => ({ ...prev, cart: [] }));
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setSession((prev) => {
        const exists = prev.wishlist.includes(productId);
        const next = exists
          ? prev.wishlist.filter((id) => id !== productId)
          : [...prev.wishlist, productId];
        showToast(exists ? 'Removed from wishlist.' : 'Saved to wishlist.', 'info');
        return { ...prev, wishlist: next };
      });
    },
    [showToast],
  );

  const isWishlisted = useCallback(
    (productId: string) => session.wishlist.includes(productId),
    [session.wishlist],
  );

  const toggleCompare = useCallback(
    (productId: string) => {
      setSession((prev) => {
        const exists = prev.compareIds.includes(productId);
        if (exists) {
          showToast('Removed from comparison.', 'info');
          return { ...prev, compareIds: prev.compareIds.filter((id) => id !== productId) };
        }
        if (prev.compareIds.length >= 3) {
          showToast('You can compare up to 3 products at once.', 'error');
          return prev;
        }
        showToast('Added to product comparison.', 'success');
        return { ...prev, compareIds: [...prev.compareIds, productId] };
      });
    },
    [showToast],
  );

  const isCompared = useCallback(
    (productId: string) => session.compareIds.includes(productId),
    [session.compareIds],
  );

  const clearCompare = useCallback(() => {
    setSession((prev) => ({ ...prev, compareIds: [] }));
  }, []);

  const signInCustomer = useCallback(
    async (identifier: string, password = ''): Promise<{ ok: boolean; error?: string }> => {
      if (supabaseEnabled) {
        const res = await signInSupabaseAccount(identifier, password);
        if (!res.ok || !res.profile) {
          return { ok: false, error: res.error || 'Could not sign in with Supabase.' };
        }
        const profile = res.profile;
        const custRes = await fetchCustomerOwnData(profile.id);
        setDb((prev) => ({
          ...prev,
          profiles: prev.profiles.some((p) => p.id === profile.id)
            ? prev.profiles.map((p) => (p.id === profile.id ? profile : p))
            : [profile, ...prev.profiles],
          orders: custRes.orders,
          addresses: custRes.addresses,
        }));
        setSession((prev) => ({ ...prev, customerId: profile.id }));
        showToast(`Welcome back, ${profile.full_name || 'Customer'}!`, 'success');
        return { ok: true };
      }

      const clean = identifier.trim().toLowerCase();
      const normPhone = normalizePakistaniPhone(identifier);
      const found = db.profiles.find(
        (p) =>
          p.role === 'customer' &&
          p.is_active &&
          ((p.email && p.email.toLowerCase() === clean) ||
            (p.phone && normalizePakistaniPhone(p.phone) === normPhone)),
      );
      if (!found) {
        return {
          ok: false,
          error: 'No customer profile matched that email or phone. Register a new account or continue as guest.',
        };
      }
      setSession((prev) => ({ ...prev, customerId: found.id }));
      showToast(`Welcome back, ${found.full_name || 'Customer'}!`, 'success');
      return { ok: true };
    },
    [supabaseEnabled, db.profiles, showToast],
  );

  const registerCustomer = useCallback(
    async (data: {
      fullName: string;
      email: string;
      phone: string;
      password?: string;
    }): Promise<{ ok: boolean; needsEmailVerification?: boolean; error?: string }> => {
      const normPhone = normalizePakistaniPhone(data.phone);
      if (!data.fullName.trim() || !data.email.trim() || normPhone.length < 10) {
        return {
          ok: false,
          error: 'Please fill in your full name, valid email, and Pakistani phone number.',
        };
      }

      if (supabaseEnabled) {
        if (!data.password || data.password.length < 6) {
          return { ok: false, error: 'Please choose a password of at least 6 characters.' };
        }
        const res = await signUpSupabaseCustomer({
          fullName: data.fullName,
          email: data.email,
          phone: normPhone,
          password: data.password,
        });
        if (!res.ok) {
          return { ok: false, error: res.error || 'Registration failed.' };
        }
        if (res.needsEmailVerification) {
          showToast('Verification email sent. Please confirm your email to sign in.', 'info');
          return { ok: true, needsEmailVerification: true };
        }
        if (res.profile) {
          setDb((prev) => ({ ...prev, profiles: [res.profile!, ...prev.profiles] }));
          setSession((prev) => ({ ...prev, customerId: res.profile!.id }));
          showToast('Account created and signed in.', 'success');
        }
        return { ok: true };
      }

      const dup = db.profiles.find(
        (p) =>
          p.role === 'customer' &&
          ((p.email && p.email.toLowerCase() === data.email.trim().toLowerCase()) ||
            (p.phone && normalizePakistaniPhone(p.phone) === normPhone)),
      );
      if (dup) {
        setSession((prev) => ({ ...prev, customerId: dup.id }));
        showToast(`Signed in as ${dup.full_name}.`, 'info');
        return { ok: true };
      }
      const nowIso = new Date().toISOString();
      const newProfile: Profile = {
        id: createUuid(),
        full_name: data.fullName.trim(),
        email: data.email.trim().toLowerCase(),
        phone: normPhone,
        role: 'customer',
        is_active: true,
        created_at: nowIso,
        updated_at: nowIso,
      };
      setDb((prev) => ({ ...prev, profiles: [...prev.profiles, newProfile] }));
      setSession((prev) => ({ ...prev, customerId: newProfile.id }));
      showToast('Account created and signed in.', 'success');
      return { ok: true };
    },
    [supabaseEnabled, db.profiles, showToast],
  );

  const signOutCustomer = useCallback(() => {
    if (supabaseEnabled) {
      void signOutSupabaseAccount();
    }
    setSession((prev) => ({ ...prev, customerId: null }));
    showToast('Signed out of customer account.', 'info');
  }, [supabaseEnabled, showToast]);

  const saveCustomerAddress = useCallback(
    (addr: Omit<Address, 'id' | 'customer_id' | 'created_at' | 'updated_at'>) => {
      if (!session.customerId) return;
      const nowIso = new Date().toISOString();
      const entry: Address = {
        ...addr,
        id: createUuid(),
        customer_id: session.customerId,
        created_at: nowIso,
        updated_at: nowIso,
      };
      setDb((prev) => ({
        ...prev,
        addresses: [
          ...prev.addresses.map((a) =>
            a.customer_id === session.customerId && addr.is_default ? { ...a, is_default: false } : a,
          ),
          entry,
        ],
      }));
      showToast('Delivery address saved.', 'success');
    },
    [session.customerId, showToast],
  );

  const deleteCustomerAddress = useCallback(
    (id: string) => {
      setDb((prev) => ({ ...prev, addresses: prev.addresses.filter((a) => a.id !== id) }));
      showToast('Address removed.', 'info');
    },
    [showToast],
  );

  const signInAdmin = useCallback(
    async (email: string, password = ''): Promise<{ ok: boolean; error?: string }> => {
      if (supabaseEnabled) {
        const res = await signInSupabaseAccount(email, password);
        if (!res.ok || !res.profile) {
          return { ok: false, error: res.error || 'Invalid Supabase login credentials.' };
        }
        if (!hasAdminAccess(res.profile)) {
          await signOutSupabaseAccount();
          return {
            ok: false,
            error: 'Your account does not have admin, owner, or staff permissions.',
          };
        }
        const profile = res.profile;
        setDb((prev) => ({
          ...prev,
          profiles: prev.profiles.some((p) => p.id === profile.id)
            ? prev.profiles.map((p) => (p.id === profile.id ? profile : p))
            : [profile, ...prev.profiles],
        }));
        setSession((prev) => ({ ...prev, adminId: profile.id }));
        const adminRes = await fetchAdminStoreData();
        if (adminRes.ok) {
          setDb((prev) => ({
            ...prev,
            ...(adminRes.orders !== undefined ? { orders: adminRes.orders } : {}),
            ...(adminRes.profiles !== undefined ? { profiles: adminRes.profiles } : {}),
            ...(adminRes.notifications !== undefined ? { notifications: adminRes.notifications } : {}),
            ...(adminRes.handoffLogs !== undefined ? { handoffLogs: adminRes.handoffLogs } : {}),
            ...(adminRes.auditLogs !== undefined ? { auditLogs: adminRes.auditLogs } : {}),
          }));
        }
        showToast(`Signed in to Admin Portal as ${profile.full_name || profile.email}.`, 'success');
        return { ok: true };
      }

      const clean = email.trim().toLowerCase();
      const match = db.profiles.find(
        (p) => p.email?.toLowerCase() === clean && hasAdminAccess(p),
      );
      if (!match) {
        return {
          ok: false,
          error: 'No active admin or staff profile matched that email address.',
        };
      }
      setSession((prev) => ({ ...prev, adminId: match.id }));
      showToast(`Signed in to Admin Portal as ${match.full_name}.`, 'success');
      return { ok: true };
    },
    [supabaseEnabled, db.profiles, showToast],
  );

  const signInDemoAdmin = useCallback(() => {
    if (supabaseEnabled) return;
    const owner = db.profiles.find((p) => hasAdminAccess(p));
    if (owner) {
      setSession((prev) => ({ ...prev, adminId: owner.id }));
      showToast(`Signed in to local dev admin session (${owner.full_name}).`, 'success');
    }
  }, [supabaseEnabled, db.profiles, showToast]);

  const signOutAdmin = useCallback(() => {
    if (supabaseEnabled) {
      void signOutSupabaseAccount();
    }
    setSession((prev) => ({ ...prev, adminId: null }));
    showToast('Signed out of Admin Portal.', 'info');
  }, [supabaseEnabled, showToast]);

  const placeOrder = useCallback(
    async (input: PlaceOrderInput): Promise<PlaceOrderResult> => {
      if (supabaseEnabled) {
        const res = await placeOrderViaSupabase(db, input);
        if (res.ok && res.order) {
          setDb((prev) => ({
            ...prev,
            orders: prev.orders.some((o) => o.id === res.order!.id)
              ? prev.orders.map((o) => (o.id === res.order!.id ? res.order! : o))
              : [res.order!, ...prev.orders],
          }));
        }
        return res;
      }

      const result = createOrderInState(db, input);
      if (result.ok && result.nextState) {
        setDb(result.nextState);
      }
      return result;
    },
    [supabaseEnabled, db],
  );

  const trackOrderLookup = useCallback(
    async (orderNumber: string, phone: string): Promise<Order | null> => {
      if (supabaseEnabled) {
        const remote = await trackOrderViaSupabase(orderNumber, phone);
        if (remote) return remote;
      }
      return findOrderForTracking(db.orders, orderNumber, phone);
    },
    [supabaseEnabled, db.orders],
  );

  const recordWhatsAppHandoffOpen = useCallback(
    (params: {
      orderId?: string | null;
      productId?: string | null;
      handoffType: WhatsAppHandoffLog['handoff_type'];
      messagePreview: string;
      notes?: string;
    }) => {
      const nowIso = new Date().toISOString();
      const targetPhone = normalizePakistaniPhone(db.settings.whatsapp_number);
      const log: WhatsAppHandoffLog = {
        id: createUuid(),
        order_id: params.orderId ?? null,
        product_id: params.productId ?? null,
        handoff_type: params.handoffType,
        target_phone: targetPhone,
        message_preview: params.messagePreview,
        created_at: nowIso,
        link_opened_at: nowIso,
        notes: params.notes ?? null,
      };
      setDb((prev) => ({
        ...prev,
        handoffLogs: [log, ...prev.handoffLogs],
        orders: params.orderId
          ? prev.orders.map((o) =>
              o.id === params.orderId && o.whatsapp_confirmation_status === 'pending'
                ? { ...o, whatsapp_confirmation_status: 'link_opened', updated_at: nowIso }
                : o,
            )
          : prev.orders,
      }));
      if (supabaseEnabled) {
        void logWhatsAppHandoffToSupabase({
          orderId: params.orderId,
          productId: params.productId,
          handoffType: params.handoffType,
          targetPhone,
          messagePreview: params.messagePreview,
          notes: params.notes,
        });
      }
    },
    [supabaseEnabled, db.settings.whatsapp_number],
  );

  const buildProductWhatsAppUrl = useCallback(
    (product: Product, variantLabel: string | null, qty: number, unitPrice: number) => {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://yourstore.pk';
      const msg = buildWhatsAppProductMessage({
        storeName: db.settings.store_name,
        productName: product.name,
        productIdOrSku: product.sku || product.id,
        variantLabel,
        quantity: qty,
        unitPrice,
        productUrl: `${origin}/product/${product.slug}`,
      });
      return buildWhatsAppLink(db.settings.whatsapp_number, msg);
    },
    [db.settings.store_name, db.settings.whatsapp_number],
  );

  const buildCartWhatsAppUrl = useCallback(
    (opts?: {
      orderNumber?: string;
      shippingFee?: number;
      discountTotal?: number;
      customerName?: string;
      customerPhone?: string;
      city?: string;
      address?: string;
    }) => {
      const items = session.cart
        .map((entry) => {
          const prod = db.products.find((p) => p.id === entry.product_id);
          if (!prod) return null;
          const variant = entry.variant_id
            ? prod.variants.find((v) => v.id === entry.variant_id) ?? null
            : null;
          const unitPrice = Math.max(0, prod.price + (variant?.price_adjustment ?? 0));
          return {
            name: prod.name,
            productIdOrSku: variant?.sku || prod.sku || prod.id,
            variantLabel: variant?.label ?? null,
            quantity: entry.quantity,
            unitPrice,
            lineTotal: unitPrice * entry.quantity,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      const itemsSubtotal = items.reduce((s, it) => s + it.lineTotal, 0);
      const cartTotal = Math.max(
        0,
        itemsSubtotal - (opts?.discountTotal ?? 0) + (opts?.shippingFee ?? 0),
      );
      const msg = buildWhatsAppCartMessage({
        storeName: db.settings.store_name,
        items,
        cartTotal,
        shippingFee: opts?.shippingFee,
        discountTotal: opts?.discountTotal,
        orderNumber: opts?.orderNumber,
        customerName: opts?.customerName,
        customerPhone: opts?.customerPhone,
        city: opts?.city,
        address: opts?.address,
      });
      return buildWhatsAppLink(db.settings.whatsapp_number, msg);
    },
    [session.cart, db.products, db.settings.store_name, db.settings.whatsapp_number],
  );

  const updateOrderStatus = useCallback(
    (params: {
      orderId: string;
      toStatus: OrderStatus;
      note?: string;
      courierName?: string | null;
      trackingReference?: string | null;
      markStoreConfirmed?: boolean;
      paymentStatus?: PaymentStatus;
    }) => {
      if (!currentAdmin) {
        return { ok: false, error: 'Admin authentication required.' };
      }
      const res = transitionOrderStatusInState(db, { ...params, actor: currentAdmin });
      if (res.ok && res.nextState) {
        setDb(res.nextState);
        if (supabaseEnabled) {
          void updateOrderStatusViaSupabase(params).then((remote) => {
            if (!remote.ok && remote.error) {
              showToast(`Supabase order sync warning: ${remote.error}`, 'error');
            }
          });
        }
        showToast(`Order updated to ${params.toStatus.replace(/_/g, ' ')}.`, 'success');
      } else if (res.error) {
        showToast(res.error, 'error');
      }
      return { ok: res.ok, error: res.error };
    },
    [supabaseEnabled, db, currentAdmin, showToast],
  );

  const updateOrderWhatsAppStatus = useCallback(
    (orderId: string, waStatus: WhatsAppConfirmationStatus, adminNote?: string) => {
      const nowIso = new Date().toISOString();
      setDb((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                whatsapp_confirmation_status: waStatus,
                admin_note: adminNote !== undefined ? adminNote : o.admin_note,
                updated_at: nowIso,
              }
            : o,
        ),
      }));
      if (supabaseEnabled) {
        void updateOrderWhatsAppStatusInSupabase(orderId, waStatus, adminNote);
      }
      showToast('WhatsApp confirmation status updated.', 'success');
    },
    [supabaseEnabled, showToast],
  );

  const uploadProductImage = useCallback(
    (
      file: File,
      folder: 'products' | 'categories' | 'banners' = 'products',
      slugHint = 'item',
    ) => uploadProductImageToSupabase(file, folder, slugHint),
    [],
  );

  const upsertProduct = useCallback(
    (product: Product) => {
      const nowIso = new Date().toISOString();
      const updated = { ...product, updated_at: nowIso };
      setDb((prev) => {
        const exists = prev.products.some((p) => p.id === updated.id);
        return {
          ...prev,
          products: exists
            ? prev.products.map((p) => (p.id === updated.id ? updated : p))
            : [updated, ...prev.products],
        };
      });
      if (supabaseEnabled) {
        void saveProductToSupabase(updated).then((res) => {
          if (!res.ok && res.error) {
            showToast(`Supabase product save error: ${res.error}`, 'error');
          }
        });
      }
      showToast(`Saved product "${product.name}".`, 'success');
    },
    [supabaseEnabled, showToast],
  );

  const deleteProduct = useCallback(
    (productId: string) => {
      setDb((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== productId),
      }));
      if (supabaseEnabled) {
        void deleteProductFromSupabase(productId);
      }
      showToast('Product deleted.', 'info');
    },
    [supabaseEnabled, showToast],
  );

  const upsertCategory = useCallback(
    (category: Category) => {
      const nowIso = new Date().toISOString();
      const updated = { ...category, updated_at: nowIso };
      setDb((prev) => {
        const exists = prev.categories.some((c) => c.id === updated.id);
        return {
          ...prev,
          categories: exists
            ? prev.categories.map((c) => (c.id === updated.id ? updated : c))
            : [...prev.categories, updated],
        };
      });
      if (supabaseEnabled) {
        void saveCategoryToSupabase(updated).then((res) => {
          if (!res.ok && res.error) {
            showToast(`Supabase category save error: ${res.error}`, 'error');
          }
        });
      }
      showToast(`Saved category "${category.name}".`, 'success');
    },
    [supabaseEnabled, showToast],
  );

  const deleteCategory = useCallback(
    (categoryId: string) => {
      setDb((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== categoryId),
      }));
      if (supabaseEnabled) {
        void deleteCategoryFromSupabase(categoryId);
      }
      showToast('Category deleted.', 'info');
    },
    [supabaseEnabled, showToast],
  );

  const adjustInventoryStock = useCallback(
    (productId: string, variantId: string | null, newQty: number, reason: string) => {
      const nowIso = new Date().toISOString();
      const safeQty = Math.max(0, Math.floor(newQty));
      setDb((prev) => {
        const nextProducts = prev.products.map((p) => {
          if (p.id !== productId) return p;
          if (variantId) {
            const nextVariants = p.variants.map((v) =>
              v.id === variantId ? { ...v, stock_quantity: safeQty, updated_at: nowIso } : v,
            );
            const sumVariants = nextVariants.reduce((s, v) => s + v.stock_quantity, 0);
            return { ...p, variants: nextVariants, stock_quantity: sumVariants, updated_at: nowIso };
          }
          return { ...p, stock_quantity: safeQty, updated_at: nowIso };
        });

        const audit = {
          id: createUuid(),
          actor_id: currentAdmin?.id ?? null,
          actor_name: currentAdmin?.full_name || 'Admin',
          action: 'inventory_adjusted',
          entity_type: variantId ? 'product_variant' : 'product',
          entity_id: variantId || productId,
          before_data: null,
          after_data: { stock_quantity: safeQty },
          reason,
          created_at: nowIso,
        };
        return { ...prev, products: nextProducts, auditLogs: [audit, ...prev.auditLogs] };
      });
      if (supabaseEnabled) {
        void adjustInventoryViaSupabase(productId, variantId, safeQty, reason);
      }
      showToast('Inventory updated.', 'success');
    },
    [supabaseEnabled, currentAdmin, showToast],
  );

  const upsertCoupon = useCallback(
    (coupon: Coupon) => {
      const nowIso = new Date().toISOString();
      const updated = { ...coupon, code: coupon.code.trim().toUpperCase(), updated_at: nowIso };
      setDb((prev) => {
        const exists = prev.coupons.some((c) => c.id === updated.id);
        return {
          ...prev,
          coupons: exists
            ? prev.coupons.map((c) => (c.id === updated.id ? updated : c))
            : [updated, ...prev.coupons],
        };
      });
      if (supabaseEnabled) {
        void saveCouponToSupabase(updated);
      }
      showToast(`Saved coupon "${coupon.code.toUpperCase()}".`, 'success');
    },
    [supabaseEnabled, showToast],
  );

  const deleteCoupon = useCallback(
    (couponId: string) => {
      setDb((prev) => ({ ...prev, coupons: prev.coupons.filter((c) => c.id !== couponId) }));
      if (supabaseEnabled) {
        void deleteCouponFromSupabase(couponId);
      }
      showToast('Coupon removed.', 'info');
    },
    [supabaseEnabled, showToast],
  );

  const upsertShippingZone = useCallback(
    (zone: ShippingZone) => {
      const nowIso = new Date().toISOString();
      const updated = { ...zone, updated_at: nowIso };
      setDb((prev) => {
        const exists = prev.shippingZones.some((z) => z.id === updated.id);
        return {
          ...prev,
          shippingZones: exists
            ? prev.shippingZones.map((z) => (z.id === updated.id ? updated : z))
            : [...prev.shippingZones, updated],
        };
      });
      if (supabaseEnabled) {
        void saveShippingZoneToSupabase(updated);
      }
      showToast(`Saved shipping zone "${zone.name}".`, 'success');
    },
    [supabaseEnabled, showToast],
  );

  const deleteShippingZone = useCallback(
    (zoneId: string) => {
      setDb((prev) => ({
        ...prev,
        shippingZones: prev.shippingZones.filter((z) => z.id !== zoneId),
      }));
      if (supabaseEnabled) {
        void deleteShippingZoneFromSupabase(zoneId);
      }
      showToast('Shipping zone deleted.', 'info');
    },
    [supabaseEnabled, showToast],
  );

  const upsertBanner = useCallback(
    (banner: HomepageBanner) => {
      const nowIso = new Date().toISOString();
      const updated = { ...banner, updated_at: nowIso };
      setDb((prev) => {
        const exists = prev.banners.some((b) => b.id === updated.id);
        return {
          ...prev,
          banners: exists
            ? prev.banners.map((b) => (b.id === updated.id ? updated : b))
            : [...prev.banners, updated],
        };
      });
      if (supabaseEnabled) {
        void saveBannerToSupabase(updated);
      }
      showToast('Homepage banner saved.', 'success');
    },
    [supabaseEnabled, showToast],
  );

  const deleteBanner = useCallback(
    (bannerId: string) => {
      setDb((prev) => ({ ...prev, banners: prev.banners.filter((b) => b.id !== bannerId) }));
      if (supabaseEnabled) {
        void deleteBannerFromSupabase(bannerId);
      }
      showToast('Banner deleted.', 'info');
    },
    [supabaseEnabled, showToast],
  );

  const updateSettings = useCallback(
    (partial: Partial<StoreSettings>) => {
      setDb((prev) => {
        const nextSettings = { ...prev.settings, ...partial };
        if (supabaseEnabled) {
          void saveStoreSettingsToSupabase(nextSettings);
        }
        return { ...prev, settings: nextSettings };
      });
      showToast('Store settings updated.', 'success');
    },
    [supabaseEnabled, showToast],
  );

  const submitReview = useCallback(
    (data: {
      productId: string;
      rating: number;
      title: string;
      body: string;
      customerName: string;
      customerCity?: string;
    }) => {
      const nowIso = new Date().toISOString();
      const review: Review = {
        id: createUuid(),
        product_id: data.productId,
        customer_id: session.customerId ?? 'guest',
        customer_name: data.customerName.trim(),
        customer_city: data.customerCity?.trim() || 'Pakistan',
        order_item_id: null,
        rating: Math.min(5, Math.max(1, data.rating)),
        title: data.title.trim(),
        body: data.body.trim(),
        status: 'pending',
        created_at: nowIso,
        updated_at: nowIso,
      };
      const notif: AdminNotification = {
        id: createUuid(),
        type: 'review',
        title: 'New Product Review Submitted',
        body: `${review.customer_name} left a ${review.rating}-star review pending moderation.`,
        related_order_id: null,
        recipient_id: null,
        is_read: false,
        created_at: nowIso,
      };
      setDb((prev) => ({
        ...prev,
        reviews: [review, ...prev.reviews],
        notifications: [notif, ...prev.notifications],
      }));
      if (supabaseEnabled) {
        void submitReviewToSupabase(review);
      }
      showToast('Thank you! Your review has been submitted for moderation.', 'success');
    },
    [supabaseEnabled, session.customerId, showToast],
  );

  const moderateReview = useCallback(
    (reviewId: string, status: ReviewStatus, adminReply?: string) => {
      const nowIso = new Date().toISOString();
      setDb((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === reviewId
            ? {
                ...r,
                status,
                admin_reply: adminReply !== undefined ? adminReply : r.admin_reply,
                updated_at: nowIso,
              }
            : r,
        ),
      }));
      if (supabaseEnabled) {
        void moderateReviewInSupabase(reviewId, status, adminReply);
      }
      showToast(`Review marked as ${status}.`, 'success');
    },
    [supabaseEnabled, showToast],
  );

  const upsertTeamMember = useCallback(
    (profile: Profile) => {
      const nowIso = new Date().toISOString();
      setDb((prev) => {
        const exists = prev.profiles.some((p) => p.id === profile.id);
        const updated = { ...profile, updated_at: nowIso };
        return {
          ...prev,
          profiles: exists
            ? prev.profiles.map((p) => (p.id === profile.id ? updated : p))
            : [...prev.profiles, updated],
        };
      });
      showToast(`Saved team member "${profile.full_name}".`, 'success');
    },
    [showToast],
  );

  const toggleTeamMemberActive = useCallback(
    (profileId: string) => {
      setDb((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === profileId ? { ...p, is_active: !p.is_active, updated_at: new Date().toISOString() } : p,
        ),
      }));
      showToast('Team member access updated.', 'info');
    },
    [showToast],
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
      }));
      if (supabaseEnabled) {
        void markNotificationReadInSupabase(id);
      }
    },
    [supabaseEnabled],
  );

  const markAllNotificationsRead = useCallback(() => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, is_read: true })),
    }));
    if (supabaseEnabled) {
      void markNotificationReadInSupabase();
    }
    showToast('All notifications marked as read.', 'info');
  }, [supabaseEnabled, showToast]);

  const subscribeNewsletter = useCallback(
    (email: string) => {
      const clean = email.trim().toLowerCase();
      if (!clean || !clean.includes('@')) {
        showToast('Please enter a valid email address.', 'error');
        return;
      }
      setDb((prev) => {
        if (prev.newsletterSubscribers.some((s) => s.email === clean)) {
          return prev;
        }
        return {
          ...prev,
          newsletterSubscribers: [
            ...prev.newsletterSubscribers,
            { email: clean, subscribedAt: new Date().toISOString() },
          ],
        };
      });
      showToast('Subscribed to YOUR STORE newsletter!', 'success');
    },
    [showToast],
  );

  const resetDemoData = useCallback(() => {
    const freshDb = createInitialDatabaseState();
    const freshSession = createInitialSessionState();
    setDb(freshDb);
    setSession(freshSession);
    showToast('Store catalog & orders reset to initial seed state.', 'info');
  }, [showToast]);

  const t = TRANSLATIONS[session.language];

  const value: StoreContextValue = {
    db,
    session,
    t,
    language: session.language,
    setLanguage,
    toggleLanguage,
    supabaseEnabled,
    currentCustomer,
    currentAdmin,
    isAdminAuthenticated,
    cartCount,
    cartSubtotal,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    toggleWishlist,
    isWishlisted,
    toggleCompare,
    isCompared,
    clearCompare,
    signInCustomer,
    registerCustomer,
    signOutCustomer,
    saveCustomerAddress,
    deleteCustomerAddress,
    signInAdmin,
    signInDemoAdmin,
    signOutAdmin,
    placeOrder,
    trackOrderLookup,
    recordWhatsAppHandoffOpen,
    buildProductWhatsAppUrl,
    buildCartWhatsAppUrl,
    updateOrderStatus,
    updateOrderWhatsAppStatus,
    uploadProductImage,
    upsertProduct,
    deleteProduct,
    upsertCategory,
    deleteCategory,
    adjustInventoryStock,
    upsertCoupon,
    deleteCoupon,
    upsertShippingZone,
    deleteShippingZone,
    upsertBanner,
    deleteBanner,
    updateSettings,
    submitReview,
    moderateReview,
    upsertTeamMember,
    toggleTeamMemberActive,
    markNotificationRead,
    markAllNotificationsRead,
    subscribeNewsletter,
    resetDemoData,
    toasts,
    showToast,
    dismissToast,
    confirmDialog,
    openConfirm,
    closeConfirm,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
