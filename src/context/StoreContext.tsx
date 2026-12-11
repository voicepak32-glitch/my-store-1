import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { TRANSLATIONS, type LanguageCode } from '../i18n/translations';
import {
  buildWhatsAppLink,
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
  saveCustomerAddressToSupabase,
  deleteCustomerAddressFromSupabase,
  saveCustomerWishlistToSupabase,
  saveTeamMemberProfileToSupabase,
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
  saveCustomerAddress: (addr: Omit<Address, 'id' | 'customer_id' | 'created_at' | 'updated_at'>) => Promise<boolean>;
  deleteCustomerAddress: (id: string) => Promise<boolean>;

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
  }) => Promise<{ ok: boolean; error?: string }>;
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
  subscribeNewsletter: (email: string) => boolean;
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
          orders: custRes.orders,
          addresses: custRes.addresses,
        }));
        setSession((prev) => ({ ...prev, customerId: activeProfile.id, wishlist: custRes.wishlist }));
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
    async (productId: string) => {
      const exists = session.wishlist.includes(productId);
      const next = exists ? session.wishlist.filter((id) => id !== productId) : [...session.wishlist, productId];
      if (supabaseEnabled && session.customerId) {
        const result = await saveCustomerWishlistToSupabase(session.customerId, next);
        if (!result.ok) {
          showToast(result.error || 'Wishlist could not be saved.', 'error');
          return;
        }
      }
      setSession((prev) => ({ ...prev, wishlist: next }));
      showToast(exists ? 'Removed from wishlist.' : 'Saved to wishlist.', 'info');
    },
    [session.wishlist, session.customerId, supabaseEnabled, showToast],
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
        setSession((prev) => ({ ...prev, customerId: profile.id, wishlist: custRes.wishlist }));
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
    async (addr: Omit<Address, 'id' | 'customer_id' | 'created_at' | 'updated_at'>): Promise<boolean> => {
      if (!session.customerId) {
        showToast('Please sign in before saving an address.', 'error');
        return false;
      }
      const nowIso = new Date().toISOString();
      const entry: Address = { ...addr, id: createUuid(), customer_id: session.customerId, created_at: nowIso, updated_at: nowIso };
      if (supabaseEnabled) {
        const result = await saveCustomerAddressToSupabase(entry);
        if (!result.ok) {
          showToast(result.error || 'Address could not be saved.', 'error');
          return false;
        }
      }
      setDb((prev) => ({
        ...prev,
        addresses: [
          ...prev.addresses.map((a) => a.customer_id === session.customerId && addr.is_default ? { ...a, is_default: false } : a),
          entry,
        ],
      }));
      showToast('Delivery address saved.', 'success');
      return true;
    },
    [session.customerId, supabaseEnabled, showToast],
  );

  const deleteCustomerAddress = useCallback(
    async (id: string): Promise<boolean> => {
      if (supabaseEnabled) {
        const result = await deleteCustomerAddressFromSupabase(id);
        if (!result.ok) {
          showToast(result.error || 'Address could not be removed.', 'error');
          return false;
        }
      }
      setDb((prev) => ({ ...prev, addresses: prev.addresses.filter((a) => a.id !== id) }));
      showToast('Address removed.', 'info');
      return true;
    },
    [supabaseEnabled, showToast],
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
    (_params: {
      orderId?: string | null;
      productId?: string | null;
      handoffType: WhatsAppHandoffLog['handoff_type'];
      messagePreview: string;
      notes?: string;
    }) => {
      // Opening WhatsApp does not mean a message was sent or an order was confirmed.
    },
    [],
  );

  const buildProductWhatsAppUrl = useCallback(
    (_product: Product, _variantLabel: string | null, _qty: number, _unitPrice: number) =>
      buildWhatsAppLink(db.settings.whatsapp_number, ''),
    [db.settings.whatsapp_number],
  );

  const buildCartWhatsAppUrl = useCallback(
    (_opts?: {
      orderNumber?: string;
      shippingFee?: number;
      discountTotal?: number;
      customerName?: string;
      customerPhone?: string;
      city?: string;
      address?: string;
    }) => buildWhatsAppLink(db.settings.whatsapp_number, ''),
    [db.settings.whatsapp_number],
  );

  const updateOrderStatus = useCallback(
    async (params: {
      orderId: string;
      toStatus: OrderStatus;
      note?: string;
      courierName?: string | null;
      trackingReference?: string | null;
      markStoreConfirmed?: boolean;
      paymentStatus?: PaymentStatus;
    }): Promise<{ ok: boolean; error?: string }> => {
      if (!currentAdmin) return { ok: false, error: 'Admin authentication required.' };
      const res = transitionOrderStatusInState(db, { ...params, actor: currentAdmin });
      if (!res.ok || !res.nextState) {
        if (res.error) showToast(res.error, 'error');
        return { ok: false, error: res.error };
      }
      if (supabaseEnabled) {
        const remote = await updateOrderStatusViaSupabase(params);
        if (!remote.ok) {
          showToast(remote.error || 'Order could not be updated in the database.', 'error');
          return { ok: false, error: remote.error };
        }
      }
      setDb(res.nextState);
      showToast(`Order updated to ${params.toStatus.replace(/_/g, ' ')}.`, 'success');
      return { ok: true };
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
    async (product: Product) => {
      const updated = { ...product, updated_at: new Date().toISOString() };
      if (supabaseEnabled) {
        const result = await saveProductToSupabase(updated);
        if (!result.ok) {
          showToast(`Product save failed: ${result.error || 'Database error'}`, 'error');
          return;
        }
      }
      setDb((prev) => ({
        ...prev,
        products: prev.products.some((p) => p.id === updated.id)
          ? prev.products.map((p) => (p.id === updated.id ? updated : p))
          : [updated, ...prev.products],
      }));
      showToast(`Saved product "${product.name}".`, 'success');
    },
    [supabaseEnabled, showToast],
  );

  const deleteProduct = useCallback(
    async (productId: string) => {
      if (supabaseEnabled) {
        const result = await deleteProductFromSupabase(productId);
        if (!result.ok) {
          showToast(result.error || 'Product could not be deleted.', 'error');
          return;
        }
        if (result.archivedInstead) {
          setDb((prev) => ({ ...prev, products: prev.products.map((p) => p.id === productId ? { ...p, is_active: false } : p) }));
          showToast('Product has order history, so it was safely archived.', 'info');
          return;
        }
      }
      setDb((prev) => ({ ...prev, products: prev.products.filter((p) => p.id !== productId) }));
      showToast('Product deleted.', 'info');
    },
    [supabaseEnabled, showToast],
  );

  const upsertCategory = useCallback(
    async (category: Category) => {
      const updated = { ...category, updated_at: new Date().toISOString() };
      if (supabaseEnabled) {
        const result = await saveCategoryToSupabase(updated);
        if (!result.ok) {
          showToast(`Category save failed: ${result.error || 'Database error'}`, 'error');
          return;
        }
      }
      setDb((prev) => ({
        ...prev,
        categories: prev.categories.some((c) => c.id === updated.id)
          ? prev.categories.map((c) => (c.id === updated.id ? updated : c))
          : [...prev.categories, updated],
      }));
      showToast(`Saved category "${category.name}".`, 'success');
    },
    [supabaseEnabled, showToast],
  );

  const deleteCategory = useCallback(
    async (categoryId: string) => {
      if (supabaseEnabled) {
        const result = await deleteCategoryFromSupabase(categoryId);
        if (!result.ok) {
          showToast(result.error || 'Category could not be deleted.', 'error');
          return;
        }
      }
      setDb((prev) => ({ ...prev, categories: prev.categories.filter((c) => c.id !== categoryId) }));
      showToast('Category deleted.', 'info');
    },
    [supabaseEnabled, showToast],
  );

  const adjustInventoryStock = useCallback(
    async (productId: string, variantId: string | null, newQty: number, reason: string) => {
      const safeQty = Math.max(0, Math.floor(newQty));
      if (supabaseEnabled) {
        const result = await adjustInventoryViaSupabase(productId, variantId, safeQty, reason);
        if (!result.ok) {
          showToast(result.error || 'Inventory could not be updated.', 'error');
          return;
        }
      }
      const nowIso = new Date().toISOString();
      setDb((prev) => {
        const nextProducts = prev.products.map((p) => {
          if (p.id !== productId) return p;
          if (variantId) {
            const nextVariants = p.variants.map((v) => v.id === variantId ? { ...v, stock_quantity: safeQty, updated_at: nowIso } : v);
            return { ...p, variants: nextVariants, stock_quantity: nextVariants.reduce((sum, v) => sum + v.stock_quantity, 0), updated_at: nowIso };
          }
          return { ...p, stock_quantity: safeQty, updated_at: nowIso };
        });
        const audit = {
          id: createUuid(), actor_id: currentAdmin?.id ?? null, actor_name: currentAdmin?.full_name || 'Admin',
          action: 'inventory_adjusted', entity_type: variantId ? 'product_variant' : 'product',
          entity_id: variantId || productId, before_data: null, after_data: { stock_quantity: safeQty },
          reason, created_at: nowIso,
        };
        return { ...prev, products: nextProducts, auditLogs: [audit, ...prev.auditLogs] };
      });
      showToast('Inventory updated.', 'success');
    },
    [supabaseEnabled, currentAdmin, showToast],
  );

  const upsertCoupon = useCallback(
    async (coupon: Coupon) => {
      const updated = { ...coupon, code: coupon.code.trim().toUpperCase(), updated_at: new Date().toISOString() };
      if (supabaseEnabled) {
        const result = await saveCouponToSupabase(updated);
        if (!result.ok) {
          showToast(result.error || 'Coupon could not be saved.', 'error');
          return;
        }
      }
      setDb((prev) => ({
        ...prev,
        coupons: prev.coupons.some((c) => c.id === updated.id)
          ? prev.coupons.map((c) => (c.id === updated.id ? updated : c))
          : [updated, ...prev.coupons],
      }));
      showToast(`Saved coupon "${updated.code}".`, 'success');
    },
    [supabaseEnabled, showToast],
  );

  const deleteCoupon = useCallback(
    async (couponId: string) => {
      if (supabaseEnabled) {
        const result = await deleteCouponFromSupabase(couponId);
        if (!result.ok) {
          showToast(result.error || 'Coupon could not be removed.', 'error');
          return;
        }
      }
      setDb((prev) => ({ ...prev, coupons: prev.coupons.filter((c) => c.id !== couponId) }));
      showToast('Coupon removed.', 'info');
    },
    [supabaseEnabled, showToast],
  );

  const upsertShippingZone = useCallback(
    async (zone: ShippingZone) => {
      const updated = { ...zone, updated_at: new Date().toISOString() };
      if (supabaseEnabled) {
        const result = await saveShippingZoneToSupabase(updated);
        if (!result.ok) {
          showToast(result.error || 'Shipping zone could not be saved.', 'error');
          return;
        }
      }
      setDb((prev) => ({
        ...prev,
        shippingZones: prev.shippingZones.some((z) => z.id === updated.id)
          ? prev.shippingZones.map((z) => (z.id === updated.id ? updated : z))
          : [...prev.shippingZones, updated],
      }));
      showToast(`Saved shipping zone "${zone.name}".`, 'success');
    },
    [supabaseEnabled, showToast],
  );

  const deleteShippingZone = useCallback(
    async (zoneId: string) => {
      if (supabaseEnabled) {
        const result = await deleteShippingZoneFromSupabase(zoneId);
        if (!result.ok) {
          showToast(result.error || 'Shipping zone could not be deleted.', 'error');
          return;
        }
      }
      setDb((prev) => ({ ...prev, shippingZones: prev.shippingZones.filter((z) => z.id !== zoneId) }));
      showToast('Shipping zone deleted.', 'info');
    },
    [supabaseEnabled, showToast],
  );

  const upsertBanner = useCallback(
    async (banner: HomepageBanner) => {
      const updated = { ...banner, updated_at: new Date().toISOString() };
      if (supabaseEnabled) {
        const result = await saveBannerToSupabase(updated);
        if (!result.ok) {
          showToast(result.error || 'Banner could not be saved.', 'error');
          return;
        }
      }
      setDb((prev) => ({
        ...prev,
        banners: prev.banners.some((b) => b.id === updated.id)
          ? prev.banners.map((b) => (b.id === updated.id ? updated : b))
          : [...prev.banners, updated],
      }));
      showToast('Homepage banner saved.', 'success');
    },
    [supabaseEnabled, showToast],
  );

  const deleteBanner = useCallback(
    async (bannerId: string) => {
      if (supabaseEnabled) {
        const result = await deleteBannerFromSupabase(bannerId);
        if (!result.ok) {
          showToast(result.error || 'Banner could not be deleted.', 'error');
          return;
        }
      }
      setDb((prev) => ({ ...prev, banners: prev.banners.filter((b) => b.id !== bannerId) }));
      showToast('Banner deleted.', 'info');
    },
    [supabaseEnabled, showToast],
  );

  const updateSettings = useCallback(
    async (partial: Partial<StoreSettings>) => {
      const nextSettings = { ...db.settings, ...partial };
      if (supabaseEnabled) {
        const result = await saveStoreSettingsToSupabase(nextSettings);
        if (!result.ok) {
          showToast(result.error || 'Store settings could not be saved.', 'error');
          return;
        }
      }
      setDb((prev) => ({ ...prev, settings: nextSettings }));
      showToast('Store settings saved.', 'success');
    },
    [db.settings, supabaseEnabled, showToast],
  );

  const submitReview = useCallback(
    async (data: {
      productId: string;
      rating: number;
      title: string;
      body: string;
      customerName: string;
      customerCity?: string;
    }) => {
      const nowIso = new Date().toISOString();
      const review: Review = {
        id: createUuid(), product_id: data.productId, customer_id: session.customerId ?? 'guest',
        customer_name: data.customerName.trim(), customer_city: data.customerCity?.trim() || 'Pakistan',
        order_item_id: null, rating: Math.min(5, Math.max(1, data.rating)),
        title: data.title.trim(), body: data.body.trim(), status: 'pending',
        created_at: nowIso, updated_at: nowIso,
      };
      if (supabaseEnabled) {
        const result = await submitReviewToSupabase(review);
        if (!result.ok) {
          showToast(result.error || 'Review could not be submitted.', 'error');
          return;
        }
      }
      const notif: AdminNotification = {
        id: createUuid(), type: 'review', title: 'New Product Review Submitted',
        body: `${review.customer_name} left a ${review.rating}-star review pending moderation.`,
        related_order_id: null, recipient_id: null, is_read: false, created_at: nowIso,
      };
      setDb((prev) => ({ ...prev, reviews: [review, ...prev.reviews], notifications: [notif, ...prev.notifications] }));
      showToast('Thank you! Your review has been submitted for moderation.', 'success');
    },
    [supabaseEnabled, session.customerId, showToast],
  );

  const moderateReview = useCallback(
    async (reviewId: string, status: ReviewStatus, adminReply?: string) => {
      if (supabaseEnabled) {
        const result = await moderateReviewInSupabase(reviewId, status, adminReply);
        if (!result.ok) {
          showToast(result.error || 'Review moderation failed.', 'error');
          return;
        }
      }
      const nowIso = new Date().toISOString();
      setDb((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) => r.id === reviewId ? {
          ...r, status, admin_reply: adminReply !== undefined ? adminReply : r.admin_reply, updated_at: nowIso,
        } : r),
      }));
      showToast(`Review marked as ${status}.`, 'success');
    },
    [supabaseEnabled, showToast],
  );

  const upsertTeamMember = useCallback(
    async (profile: Profile) => {
      const updated = { ...profile, updated_at: new Date().toISOString() };
      if (supabaseEnabled) {
        const result = await saveTeamMemberProfileToSupabase(updated);
        if (!result.ok) {
          showToast(result.error || 'Team profile could not be saved. Create the Auth user first.', 'error');
          return;
        }
      }
      setDb((prev) => ({
        ...prev,
        profiles: prev.profiles.some((p) => p.id === updated.id)
          ? prev.profiles.map((p) => (p.id === updated.id ? updated : p))
          : [...prev.profiles, updated],
      }));
      showToast(`Saved team member "${profile.full_name}".`, 'success');
    },
    [supabaseEnabled, showToast],
  );

  const toggleTeamMemberActive = useCallback(
    async (profileId: string) => {
      const member = db.profiles.find((p) => p.id === profileId);
      if (!member || member.id === currentAdmin?.id) return;
      const updated = { ...member, is_active: !member.is_active, updated_at: new Date().toISOString() };
      if (supabaseEnabled) {
        const result = await saveTeamMemberProfileToSupabase(updated);
        if (!result.ok) {
          showToast(result.error || 'Team access could not be updated.', 'error');
          return;
        }
      }
      setDb((prev) => ({ ...prev, profiles: prev.profiles.map((p) => p.id === profileId ? updated : p) }));
      showToast('Team member access updated.', 'info');
    },
    [db.profiles, currentAdmin?.id, supabaseEnabled, showToast],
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
    (email: string): boolean => {
      const clean = email.trim().toLowerCase();
      if (!clean || !clean.includes('@')) {
        showToast('Please enter a valid email address.', 'error');
        return false;
      }
      if (supabaseEnabled) {
        showToast('Newsletter sign-up is not connected to the store database yet.', 'info');
        return false;
      }
      setDb((prev) => {
        if (prev.newsletterSubscribers.some((s) => s.email === clean)) return prev;
        return {
          ...prev,
          newsletterSubscribers: [...prev.newsletterSubscribers, { email: clean, subscribedAt: new Date().toISOString() }],
        };
      });
      showToast('Newsletter sign-up saved in this demo session only.', 'info');
      return true;
    },
    [supabaseEnabled, showToast],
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
