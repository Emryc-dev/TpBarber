import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  INITIAL_REVIEWS,
  SERVICES,
  STORE_PRODUCTS,
} from '../data/catalog';
import {
  ActiveFastDeal,
  Appointment,
  CartItem,
  DeliveryMethod,
  EffectiveStoreProduct,
  LoyaltyTransaction,
  PendingBooking,
  PromotionDurationHours,
  PromotionTargetType,
  Review,
  StoreOrder,
  StoreProduct,
  StorePromotion,
  UserProfile,
} from '../types';
import {
  applyPromotionsToProducts,
  getActiveFastDeal,
  toggleWishlistItem,
} from '../utils/logic';
import {
  getAuthRedirectUrl,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase';

const CART_STORAGE_KEY = 'tp_barber_cart_v2';
const WISHLIST_STORAGE_KEY = 'tp_barber_wishlist_v2';
const PENDING_BOOKING_KEY = 'tp_barber_pending_booking_v2';
const AUTH_REASON_KEY = 'tp_barber_auth_reason_v2';

function createFallbackProducts(): StoreProduct[] {
  return STORE_PRODUCTS.map((p) => ({
    ...p,
    priceFCFA: p.originalPriceFCFA ?? p.priceFCFA,
    originalPriceFCFA: undefined,
    tag: p.tag === 'PROMO' ? undefined : p.tag,
    isFastDeal: false,
  }));
}

function loadJsonFromStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export interface ProductFormInput {
  name: string;
  category: StoreProduct['category'];
  volume: string;
  priceFCFA: number;
  points: number;
  stock: number;
  shortDesc: string;
  ingredients: string[];
  barberTip: string;
  image?: string;
}

export interface PromotionFormInput {
  title: string;
  targetType: PromotionTargetType;
  productId?: string;
  discountPercent: number;
  promoStockLimit: number;
  durationHours: PromotionDurationHours;
  active: boolean;
}

interface StoreContextValue {
  user: UserProfile | null;
  appointments: Appointment[];
  loyaltyHistory: LoyaltyTransaction[];
  reviews: Review[];
  orders: StoreOrder[];
  cart: CartItem[];
  wishlist: string[];
  baseProducts: StoreProduct[];
  effectiveProducts: EffectiveStoreProduct[];
  promotions: StorePromotion[];
  activeFastDeal: ActiveFastDeal | null;
  cartPulseTrigger: number;
  lastAddedQty: number;
  lastAddedProductId: string | null;
  pendingBooking: PendingBooking | null;
  lastConfirmedBooking: Appointment | null;
  lastCompletedOrder: StoreOrder | null;
  checkoutUnlockedNotice: boolean;
  checkoutLoading: boolean;
  checkoutError: string | null;
  authModalOpen: boolean;
  authReason: 'general' | 'booking' | 'checkout';
  authLoading: boolean;
  authError: string | null;
  authNotice: string | null;
  profileDrawerOpen: boolean;
  profileInitialTab: 'appointments' | 'loyalty' | 'reviews' | 'orders';
  cartDrawerOpen: boolean;
  openAuthModal: (reason?: 'general' | 'booking' | 'checkout') => void;
  closeAuthModal: () => void;
  openProfileDrawer: (
    tab?: 'appointments' | 'loyalty' | 'reviews' | 'orders'
  ) => void;
  closeProfileDrawer: () => void;
  openCartDrawer: () => void;
  closeCartDrawer: () => void;
  signIn: (provider: 'google' | 'apple') => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  signUpWithEmail: (
    name: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; needsEmailConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  updatePhone: (phone: string) => Promise<void>;
  requestBooking: (
    serviceIds: string[],
    dateISO: string,
    timeSlot: string,
    customNote?: string
  ) => Promise<{
    status: 'confirmed' | 'needs-auth' | 'error';
    appointment?: Appointment;
    error?: string;
  }>;
  clearLastConfirmedBooking: () => void;
  clearLastCompletedOrder: () => void;
  clearCheckoutUnlockedNotice: () => void;
  cancelAppointment: (appointmentId: string) => Promise<void>;
  markAppointmentCompleted: (appointmentId: string) => void;
  submitReview: (
    appointmentId: string,
    rating: number,
    comment: string
  ) => Promise<void>;
  toggleWishlist: (productId: string) => void;
  addToCart: (productId: string, quantity?: number) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  checkoutCart: (
    deliveryMethod: DeliveryMethod,
    redeemedPoints: number
  ) => Promise<{
    status: 'completed' | 'redirecting' | 'needs-auth' | 'error';
    order?: StoreOrder;
    error?: string;
  }>;
  refreshCatalog: () => Promise<void>;
  refreshUserData: () => Promise<void>;
  addProduct: (input: ProductFormInput) => StoreProduct;
  updateProduct: (productId: string, input: Partial<ProductFormInput>) => void;
  deleteProduct: (productId: string) => void;
  adjustProductStock: (productId: string, nextStock: number) => void;
  addPromotion: (input: PromotionFormInput) => StorePromotion;
  togglePromotionActive: (promotionId: string) => void;
  deletePromotion: (promotionId: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loyaltyHistory, setLoyaltyHistory] = useState<LoyaltyTransaction[]>([]);
  const [reviews, setReviews] = useState<Review[]>(INITIAL_REVIEWS);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [baseProducts, setBaseProducts] = useState<StoreProduct[]>(() =>
    createFallbackProducts()
  );
  const [promotions, setPromotions] = useState<StorePromotion[]>([]);

  const [cart, setCart] = useState<CartItem[]>(() =>
    loadJsonFromStorage<CartItem[]>(CART_STORAGE_KEY, [])
  );
  const [wishlist, setWishlist] = useState<string[]>(() =>
    loadJsonFromStorage<string[]>(WISHLIST_STORAGE_KEY, [])
  );

  const [pendingBooking, setPendingBooking] = useState<PendingBooking | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.sessionStorage.getItem(PENDING_BOOKING_KEY);
      return raw ? (JSON.parse(raw) as PendingBooking) : null;
    } catch {
      return null;
    }
  });

  const [lastConfirmedBooking, setLastConfirmedBooking] =
    useState<Appointment | null>(null);
  const [lastCompletedOrder, setLastCompletedOrder] =
    useState<StoreOrder | null>(null);
  const [checkoutUnlockedNotice, setCheckoutUnlockedNotice] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const [cartPulseTrigger, setCartPulseTrigger] = useState(0);
  const [lastAddedQty, setLastAddedQty] = useState(1);
  const [lastAddedProductId, setLastAddedProductId] = useState<string | null>(
    null
  );

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState<
    'general' | 'booking' | 'checkout'
  >('general');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [profileDrawerOpen, setProfileDrawerOpen] = useState(false);
  const [profileInitialTab, setProfileInitialTab] = useState<
    'appointments' | 'loyalty' | 'reviews' | 'orders'
  >('appointments');
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  const verifyingOrderRef = useRef<string | null>(null);

  // Persist guest cart & wishlist locally
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore quota errors
    }
  }, [wishlist]);

  const effectiveProducts = useMemo(
    () => applyPromotionsToProducts(baseProducts, promotions),
    [baseProducts, promotions]
  );

  const activeFastDeal = useMemo(
    () => getActiveFastDeal(effectiveProducts, promotions),
    [effectiveProducts, promotions]
  );

  const clientFetch = useCallback(
    async (url: string, init?: RequestInit, tokenOverride?: string | null) => {
      const token = tokenOverride ?? accessToken;
      const headers = new Headers(init?.headers ?? {});
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      if (init?.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      return fetch(url, { ...init, headers });
    },
    [accessToken]
  );

  // Load public catalog (products, promotions, reviews) from PostgreSQL backend
  const refreshCatalog = useCallback(async () => {
    try {
      const [prodRes, revRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/reviews'),
      ]);
      if (prodRes.ok) {
        const data = (await prodRes.json()) as {
          baseProducts?: StoreProduct[];
          promotions?: StorePromotion[];
        };
        if (Array.isArray(data.baseProducts) && data.baseProducts.length > 0) {
          setBaseProducts(data.baseProducts);
        }
        if (Array.isArray(data.promotions)) {
          setPromotions(data.promotions);
        }
      }
      if (revRes.ok) {
        const data = (await revRes.json()) as { reviews?: Review[] };
        if (Array.isArray(data.reviews) && data.reviews.length > 0) {
          setReviews(data.reviews);
        }
      }
    } catch {
      // Keep fallback catalog if backend DB is not yet provisioned
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  // Sync authenticated Google user's profile, appointments, orders & loyalty
  const syncUserWithToken = useCallback(
    async (token: string) => {
      try {
        const meRes = await clientFetch('/api/auth/me', undefined, token);
        if (!meRes.ok) {
          if (meRes.status === 401 || meRes.status === 403) {
            setUser(null);
            setAccessToken(null);
          }
          return;
        }
        const meData = (await meRes.json()) as { user: UserProfile };
        setUser(meData.user);

        const [apptRes, orderRes, loyRes] = await Promise.all([
          clientFetch('/api/appointments/me', undefined, token),
          clientFetch('/api/orders/me', undefined, token),
          clientFetch('/api/loyalty/me', undefined, token),
        ]);

        if (apptRes.ok) {
          const d = (await apptRes.json()) as { appointments: Appointment[] };
          setAppointments(d.appointments ?? []);
        }
        if (orderRes.ok) {
          const d = (await orderRes.json()) as { orders: StoreOrder[] };
          setOrders(d.orders ?? []);
        }
        if (loyRes.ok) {
          const d = (await loyRes.json()) as {
            points: number;
            transactions: LoyaltyTransaction[];
          };
          setLoyaltyHistory(d.transactions ?? []);
          if (typeof d.points === 'number') {
            setUser((prev) => (prev ? { ...prev, points: d.points } : prev));
          }
        }

        // Complete any pending booking preserved before Google OAuth redirect
        const storedPendingRaw = window.sessionStorage.getItem(PENDING_BOOKING_KEY);
        if (storedPendingRaw) {
          window.sessionStorage.removeItem(PENDING_BOOKING_KEY);
          try {
            const pb = JSON.parse(storedPendingRaw) as PendingBooking;
            const bookRes = await clientFetch(
              '/api/appointments',
              {
                method: 'POST',
                body: JSON.stringify(pb),
              },
              token
            );
            if (bookRes.ok) {
              const bd = (await bookRes.json()) as { appointment: Appointment };
              setAppointments((prev) => [bd.appointment, ...prev]);
              setLastConfirmedBooking(bd.appointment);
            }
          } catch {
            // Ignore malformed pending booking
          }
          setPendingBooking(null);
        }

        // Reopen CartDrawer if user signed in to complete checkout
        const savedReason = window.sessionStorage.getItem(AUTH_REASON_KEY);
        if (savedReason === 'checkout') {
          window.sessionStorage.removeItem(AUTH_REASON_KEY);
          setCartDrawerOpen(true);
          setCheckoutUnlockedNotice(true);
        }
      } catch (err) {
        console.error('[StoreContext] Failed to sync user session:', err);
      }
    },
    [clientFetch]
  );

  const refreshUserData = useCallback(async () => {
    if (!accessToken) return;
    await syncUserWithToken(accessToken);
  }, [accessToken, syncUserWithToken]);

  // Listen to Supabase Auth session state (Google OAuth)
  useEffect(() => {
    if (!supabase) return;

    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const token = data.session?.access_token ?? null;
      setAccessToken(token);
      if (token) {
        void syncUserWithToken(token);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const token = session?.access_token ?? null;
      setAccessToken(token);
      if (token) {
        void syncUserWithToken(token);
        setAuthModalOpen(false);
      } else {
        setUser(null);
        setAppointments([]);
        setOrders([]);
        setLoyaltyHistory([]);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [syncUserWithToken]);

  // Auto-verify SasPay order when returning from hosted checkout (?saspay_order=TP-XXXX)
  useEffect(() => {
    if (typeof window === 'undefined' || !accessToken) return;
    const params = new URLSearchParams(window.location.search);
    const saspayOrderId = params.get('saspay_order');
    if (!saspayOrderId || verifyingOrderRef.current === saspayOrderId) return;

    verifyingOrderRef.current = saspayOrderId;
    void (async () => {
      try {
        for (let attempt = 0; attempt < 4; attempt++) {
          if (attempt > 0) {
            await new Promise((r) => setTimeout(r, 2000));
          }
          const res = await clientFetch(
            `/api/orders/${encodeURIComponent(saspayOrderId)}/verify`
          );
          if (!res.ok) break;
          const data = (await res.json()) as {
            status: 'SUCCESS' | 'PENDING' | 'FAILED';
            order?: StoreOrder;
            points?: number;
          };
          if (data.status === 'SUCCESS' && data.order) {
            setLastCompletedOrder(data.order);
            setCart([]);
            if (typeof data.points === 'number') {
              setUser((prev) => (prev ? { ...prev, points: data.points! } : prev));
            }
            await Promise.all([refreshUserData(), refreshCatalog()]);
            break;
          }
          if (data.status === 'FAILED') {
            setCheckoutError(
              'Le paiement SasPay a échoué. Vous pouvez réessayer depuis votre panier.'
            );
            setCartDrawerOpen(true);
            break;
          }
        }
      } finally {
        // Clean query param from URL without reloading
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, '', cleanUrl);
      }
    })();
  }, [accessToken, clientFetch, refreshUserData, refreshCatalog]);

  const openAuthModal = useCallback(
    (reason: 'general' | 'booking' | 'checkout' = 'general') => {
      setAuthError(null);
      setAuthNotice(null);
      setAuthReason(reason);
      setAuthModalOpen(true);
    },
    []
  );

  const closeAuthModal = useCallback(() => {
    setAuthError(null);
    setAuthNotice(null);
    setAuthModalOpen(false);
  }, []);

  const openProfileDrawer = useCallback(
    (tab: 'appointments' | 'loyalty' | 'reviews' | 'orders' = 'appointments') => {
      setProfileInitialTab(tab);
      setProfileDrawerOpen(true);
    },
    []
  );

  const closeProfileDrawer = useCallback(() => {
    setProfileDrawerOpen(false);
  }, []);

  const openCartDrawer = useCallback(() => {
    setCheckoutError(null);
    setCartDrawerOpen(true);
  }, []);

  const closeCartDrawer = useCallback(() => {
    setCartDrawerOpen(false);
  }, []);

  const signIn = useCallback(
    async (provider: 'google' | 'apple') => {
      if (provider === 'apple') {
        setAuthError(
          'Apple Sign-In is currently unavailable. Please continue with Google.'
        );
        return;
      }

      if (!isSupabaseConfigured || !supabase) {
        setAuthError(
          'Google Sign-In requires VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in apps/.env.'
        );
        return;
      }

      setAuthLoading(true);
      setAuthError(null);
      try {
        window.sessionStorage.setItem(AUTH_REASON_KEY, authReason);
        if (pendingBooking) {
          window.sessionStorage.setItem(
            PENDING_BOOKING_KEY,
            JSON.stringify(pendingBooking)
          );
        }

        const redirectTo = getAuthRedirectUrl(window.location.pathname);
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo,
          },
        });
        if (error) {
          setAuthError(error.message);
          setAuthLoading(false);
        }
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'Unable to start Google Sign-In.'
        );
        setAuthLoading(false);
      }
    },
    [authReason, pendingBooking]
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      if (!isSupabaseConfigured || !supabase) {
        setAuthError(
          'Email Sign-In requires VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in apps/.env.'
        );
        return false;
      }

      setAuthLoading(true);
      setAuthError(null);
      setAuthNotice(null);
      try {
        window.sessionStorage.setItem(AUTH_REASON_KEY, authReason);
        if (pendingBooking) {
          window.sessionStorage.setItem(
            PENDING_BOOKING_KEY,
            JSON.stringify(pendingBooking)
          );
        }

        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setAuthError(error.message);
          return false;
        }
        return true;
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'Unable to sign in with email.'
        );
        return false;
      } finally {
        setAuthLoading(false);
      }
    },
    [authReason, pendingBooking]
  );

  const signUpWithEmail = useCallback(
    async (
      name: string,
      email: string,
      password: string
    ): Promise<{ ok: boolean; needsEmailConfirmation?: boolean }> => {
      if (!isSupabaseConfigured || !supabase) {
        setAuthError(
          'Email Sign-Up requires VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in apps/.env.'
        );
        return { ok: false };
      }

      setAuthLoading(true);
      setAuthError(null);
      setAuthNotice(null);
      try {
        window.sessionStorage.setItem(AUTH_REASON_KEY, authReason);
        if (pendingBooking) {
          window.sessionStorage.setItem(
            PENDING_BOOKING_KEY,
            JSON.stringify(pendingBooking)
          );
        }

        const emailRedirectTo = getAuthRedirectUrl(window.location.pathname);
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo,
            data: {
              full_name: name.trim(),
            },
          },
        });

        if (error) {
          setAuthError(error.message);
          return { ok: false };
        }

        // If email confirmation is enabled on Supabase, data.session is null until confirmed
        if (!data.session) {
          setAuthNotice(email.trim());
          return { ok: true, needsEmailConfirmation: true };
        }
        return { ok: true, needsEmailConfirmation: false };
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'Unable to create account.'
        );
        return { ok: false };
      } finally {
        setAuthLoading(false);
      }
    },
    [authReason, pendingBooking]
  );

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setAccessToken(null);
    setAppointments([]);
    setOrders([]);
    setLoyaltyHistory([]);
    setProfileDrawerOpen(false);
  }, []);

  const updatePhone = useCallback(
    async (phone: string) => {
      if (!accessToken) return;
      const res = await clientFetch('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ phone }),
      });
      if (res.ok) {
        const data = (await res.json()) as { user: UserProfile };
        setUser(data.user);
      }
    },
    [accessToken, clientFetch]
  );

  const requestBooking = useCallback(
    async (
      serviceIds: string[],
      dateISO: string,
      timeSlot: string,
      customNote?: string
    ): Promise<{
      status: 'confirmed' | 'needs-auth' | 'error';
      appointment?: Appointment;
      error?: string;
    }> => {
      const trimmedNote = customNote?.trim() || undefined;
      if (!user || !accessToken) {
        const pb: PendingBooking = {
          serviceIds,
          dateISO,
          timeSlot,
          ...(trimmedNote ? { customNote: trimmedNote } : {}),
        };
        setPendingBooking(pb);
        try {
          window.sessionStorage.setItem(PENDING_BOOKING_KEY, JSON.stringify(pb));
        } catch {
          // Ignore storage error
        }
        setAuthReason('booking');
        setAuthModalOpen(true);
        return { status: 'needs-auth' };
      }

      const res = await clientFetch('/api/appointments', {
        method: 'POST',
        body: JSON.stringify({
          serviceIds,
          dateISO,
          timeSlot,
          ...(trimmedNote ? { customNote: trimmedNote } : {}),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        appointment?: Appointment;
        error?: string;
      };
      if (!res.ok || !data.appointment) {
        return {
          status: 'error',
          error: data.error || 'Could not confirm booking.',
        };
      }
      setAppointments((prev) => [data.appointment!, ...prev]);
      setLastConfirmedBooking(data.appointment);
      return { status: 'confirmed', appointment: data.appointment };
    },
    [user, accessToken, clientFetch]
  );

  const clearLastConfirmedBooking = useCallback(() => {
    setLastConfirmedBooking(null);
  }, []);

  const clearLastCompletedOrder = useCallback(() => {
    setLastCompletedOrder(null);
  }, []);

  const clearCheckoutUnlockedNotice = useCallback(() => {
    setCheckoutUnlockedNotice(false);
  }, []);

  const cancelAppointment = useCallback(
    async (appointmentId: string) => {
      if (!accessToken) return;
      const res = await clientFetch(
        `/api/appointments/${encodeURIComponent(appointmentId)}/cancel`,
        { method: 'PATCH' }
      );
      if (res.ok) {
        setAppointments((prev) =>
          prev.map((appt) =>
            appt.id === appointmentId ? { ...appt, status: 'cancelled' } : appt
          )
        );
      }
    },
    [accessToken, clientFetch]
  );

  // Kept for interface compatibility; completion is officially controlled by Admin Dashboard
  const markAppointmentCompleted = useCallback((_appointmentId: string) => {
    void refreshUserData();
  }, [refreshUserData]);

  const submitReview = useCallback(
    async (appointmentId: string, rating: number, comment: string) => {
      if (!accessToken) return;
      const res = await clientFetch('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({ appointmentId, rating, comment }),
      });
      if (res.ok) {
        const data = (await res.json()) as { review: Review };
        setAppointments((prev) =>
          prev.map((a) =>
            a.id === appointmentId ? { ...a, reviewed: true } : a
          )
        );
        setReviews((prev) => [data.review, ...prev]);
      }
    },
    [accessToken, clientFetch]
  );

  const toggleWishlist = useCallback((productId: string) => {
    setWishlist((prev) => toggleWishlistItem(prev, productId));
  }, []);

  const addToCart = useCallback((productId: string, quantity = 1) => {
    const safeQty = Math.max(1, quantity);
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === productId);
      if (existing) {
        return prev.map((item) =>
          item.productId === productId
            ? { ...item, quantity: Math.min(10, item.quantity + safeQty) }
            : item
        );
      }
      return [...prev, { productId, quantity: safeQty }];
    });
    setLastAddedQty(safeQty);
    setLastAddedProductId(productId);
    setCartPulseTrigger((c) => c + 1);
  }, []);

  const updateCartQuantity = useCallback(
    (productId: string, quantity: number) => {
      setCart((prev) => {
        if (quantity <= 0) {
          return prev.filter((item) => item.productId !== productId);
        }
        return prev.map((item) =>
          item.productId === productId
            ? { ...item, quantity: Math.min(10, quantity) }
            : item
        );
      });
    },
    []
  );

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const checkoutCart = useCallback(
    async (
      deliveryMethod: DeliveryMethod,
      redeemedPoints: number
    ): Promise<{
      status: 'completed' | 'redirecting' | 'needs-auth' | 'error';
      order?: StoreOrder;
      error?: string;
    }> => {
      setCheckoutError(null);
      if (!user || !accessToken) {
        setAuthReason('checkout');
        setAuthModalOpen(true);
        return { status: 'needs-auth' };
      }

      if (cart.length === 0) {
        return { status: 'completed' };
      }

      setCheckoutLoading(true);
      try {
        const res = await clientFetch('/api/checkout/session', {
          method: 'POST',
          body: JSON.stringify({
            items: cart,
            deliveryMethod,
            redeemedPoints,
          }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          mode?: 'points_only' | 'saspay_checkout';
          order?: StoreOrder;
          checkoutUrl?: string;
          points?: number;
          error?: string;
        };

        if (!res.ok) {
          const msg = data.error || 'Checkout failed. Please try again.';
          setCheckoutError(msg);
          return { status: 'error', error: msg };
        }

        if (data.mode === 'saspay_checkout' && data.checkoutUrl) {
          // Redirect client to SasPay Hosted Checkout page
          window.location.href = data.checkoutUrl;
          return { status: 'redirecting', order: data.order };
        }

        if (data.mode === 'points_only' && data.order) {
          setCart([]);
          setLastCompletedOrder(data.order);
          setCheckoutUnlockedNotice(false);
          setCartDrawerOpen(false);
          if (typeof data.points === 'number') {
            setUser((prev) => (prev ? { ...prev, points: data.points! } : prev));
          }
          await Promise.all([refreshUserData(), refreshCatalog()]);
          return { status: 'completed', order: data.order };
        }

        return { status: 'error', error: 'Unexpected checkout response.' };
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Network error during checkout.';
        setCheckoutError(msg);
        return { status: 'error', error: msg };
      } finally {
        setCheckoutLoading(false);
      }
    },
    [user, accessToken, cart, clientFetch, refreshUserData, refreshCatalog]
  );

  // Legacy stubs kept for type compatibility (Admin CRUD now runs directly via AdminContext -> Express API)
  const addProduct = useCallback(
    (_input: ProductFormInput): StoreProduct => baseProducts[0] ?? STORE_PRODUCTS[0],
    [baseProducts]
  );
  const updateProduct = useCallback(() => {
    void refreshCatalog();
  }, [refreshCatalog]);
  const deleteProduct = useCallback(() => {
    void refreshCatalog();
  }, [refreshCatalog]);
  const adjustProductStock = useCallback(() => {
    void refreshCatalog();
  }, [refreshCatalog]);
  const addPromotion = useCallback(
    (input: PromotionFormInput): StorePromotion => ({
      id: `promo-${Date.now()}`,
      title: input.title,
      targetType: input.targetType,
      productId: input.productId,
      discountPercent: input.discountPercent,
      promoStockLimit: input.promoStockLimit,
      promoStockRemaining: input.promoStockLimit,
      durationHours: input.durationHours,
      expiresAtISO: new Date().toISOString(),
      active: input.active,
      createdAtISO: new Date().toISOString().slice(0, 10),
    }),
    []
  );
  const togglePromotionActive = useCallback(() => {
    void refreshCatalog();
  }, [refreshCatalog]);
  const deletePromotion = useCallback(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  const value = useMemo<StoreContextValue>(
    () => ({
      user,
      appointments,
      loyaltyHistory,
      reviews,
      orders,
      cart,
      wishlist,
      baseProducts,
      effectiveProducts,
      promotions,
      activeFastDeal,
      cartPulseTrigger,
      lastAddedQty,
      lastAddedProductId,
      pendingBooking,
      lastConfirmedBooking,
      lastCompletedOrder,
      checkoutUnlockedNotice,
      checkoutLoading,
      checkoutError,
      authModalOpen,
      authReason,
      authLoading,
      authError,
      authNotice,
      profileDrawerOpen,
      profileInitialTab,
      cartDrawerOpen,
      openAuthModal,
      closeAuthModal,
      openProfileDrawer,
      closeProfileDrawer,
      openCartDrawer,
      closeCartDrawer,
      signIn,
      signInWithEmail,
      signUpWithEmail,
      signOut,
      updatePhone,
      requestBooking,
      clearLastConfirmedBooking,
      clearLastCompletedOrder,
      clearCheckoutUnlockedNotice,
      cancelAppointment,
      markAppointmentCompleted,
      submitReview,
      toggleWishlist,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      checkoutCart,
      refreshCatalog,
      refreshUserData,
      addProduct,
      updateProduct,
      deleteProduct,
      adjustProductStock,
      addPromotion,
      togglePromotionActive,
      deletePromotion,
    }),
    [
      user,
      appointments,
      loyaltyHistory,
      reviews,
      orders,
      cart,
      wishlist,
      baseProducts,
      effectiveProducts,
      promotions,
      activeFastDeal,
      cartPulseTrigger,
      lastAddedQty,
      lastAddedProductId,
      pendingBooking,
      lastConfirmedBooking,
      lastCompletedOrder,
      checkoutUnlockedNotice,
      checkoutLoading,
      checkoutError,
      authModalOpen,
      authReason,
      authLoading,
      authError,
      authNotice,
      profileDrawerOpen,
      profileInitialTab,
      cartDrawerOpen,
      openAuthModal,
      closeAuthModal,
      openProfileDrawer,
      closeProfileDrawer,
      openCartDrawer,
      closeCartDrawer,
      signIn,
      signInWithEmail,
      signUpWithEmail,
      signOut,
      updatePhone,
      requestBooking,
      clearLastConfirmedBooking,
      clearLastCompletedOrder,
      clearCheckoutUnlockedNotice,
      cancelAppointment,
      markAppointmentCompleted,
      submitReview,
      toggleWishlist,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      checkoutCart,
      refreshCatalog,
      refreshUserData,
      addProduct,
      updateProduct,
      deleteProduct,
      adjustProductStock,
      addPromotion,
      togglePromotionActive,
      deletePromotion,
    ]
  );

  return (
    <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
