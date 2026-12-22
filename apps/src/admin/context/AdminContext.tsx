import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  buildSalesCsv,
  type AdminAppointment,
  type AdminCustomer,
  type AdminDaySchedule,
  type AdminOrder,
  type AdminProduct,
  type StudioSettings,
} from '@/src/admin/utils/adminLogic';
import type {
  EffectiveStoreProduct,
  StoreProduct,
  StorePromotion,
} from '@/src/types';
import type {
  ProductFormInput,
  PromotionFormInput,
} from '@/src/context/StoreContext';
import { applyPromotionsToProducts } from '@/src/utils/logic';

export interface AdminProfile {
  name: string;
  email: string;
  role: string;
}

export type AdminAuthMode = 'loading' | 'setup' | 'login';

interface AdminContextValue {
  authMode: AdminAuthMode;
  allowSetup: boolean;
  envConfigured: boolean;
  admin: AdminProfile | null;
  isAuthenticated: boolean;
  dataLoading: boolean;
  dataError: string | null;
  activePath: string;
  setActivePath: (path: string) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  addProductModalOpen: boolean;
  setAddProductModalOpen: (open: boolean) => void;
  appointments: AdminAppointment[];
  orders: AdminOrder[];
  products: AdminProduct[];
  catalogProducts: StoreProduct[];
  effectiveCatalogProducts: EffectiveStoreProduct[];
  promotions: StorePromotion[];
  customers: AdminCustomer[];
  daySchedules: AdminDaySchedule[];
  settings: StudioSettings | null;
  setupAdmin: (payload: {
    name: string;
    email: string;
    password: string;
  }) => Promise<{
    ok: boolean;
    requiresOtp?: boolean;
    challengeId?: string;
    email?: string;
    error?: string;
  }>;
  verifyAdminOtp: (payload: {
    challengeId: string;
    code: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  loginAdmin: (payload: {
    email: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => Promise<void>;
  refreshOverview: () => Promise<void>;
  createAppointment: (payload: {
    clientName: string;
    clientPhone: string;
    barber: string;
    serviceName: string;
    dateISO: string;
    timeSlot: string;
    totalFCFA: number;
    durationMin: number;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateAppointmentStatus: (
    id: string,
    status: AdminAppointment['status']
  ) => Promise<void>;
  updateOrderStatus: (id: string, status: AdminOrder['status']) => Promise<void>;
  createProduct: (payload: {
    name: string;
    category: AdminProduct['category'];
    volume: string;
    priceFCFA: number;
    stock: number;
  }) => Promise<{ ok: boolean; error?: string }>;
  createFullProduct: (input: ProductFormInput) => Promise<{ ok: boolean; error?: string }>;
  editFullProduct: (
    id: string,
    input: Partial<ProductFormInput>
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteProduct: (id: string) => Promise<void>;
  adjustProductStock: (id: string, nextStock: number) => Promise<void>;
  updateProduct: (
    id: string,
    patch: Partial<Pick<AdminProduct, 'stock' | 'promo' | 'bestseller'>>
  ) => Promise<void>;
  createPromotion: (
    input: PromotionFormInput
  ) => Promise<{ ok: boolean; error?: string }>;
  togglePromotionActive: (id: string) => Promise<void>;
  deletePromotion: (id: string) => Promise<void>;
  adjustCustomerPoints: (id: string, delta: number) => Promise<void>;
  updateSettings: (
    patch: Partial<
      Pick<
        StudioSettings,
        | 'hours'
        | 'deliveryFeeFCFA'
        | 'allowWalkIns'
        | 'maxAppointmentsPerDay'
        | 'defaultTimeSlots'
      >
    >
  ) => Promise<boolean>;
  updateDaySchedule: (
    dateISO: string,
    patch: Partial<
      Pick<
        AdminDaySchedule,
        'isBlocked' | 'blockedSlots' | 'customSlots' | 'maxAppointments' | 'note'
      >
    >
  ) => Promise<boolean>;
  exportSalesCsv: () => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  // Primary auth uses HttpOnly SameSite=Strict cookie; optional Bearer fallback kept in memory
  const [token, setToken] = useState<string | null>(null);
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [authMode, setAuthMode] = useState<AdminAuthMode>('loading');
  const [allowSetup, setAllowSetup] = useState(false);
  const [envConfigured, setEnvConfigured] = useState(false);

  const [activePath, setActivePath] = useState<string>('#/dashboard');
  const [globalSearch, setGlobalSearch] = useState('');
  const [addProductModalOpen, setAddProductModalOpen] = useState(false);

  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [appointments, setAppointments] = useState<AdminAppointment[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [catalogProducts, setCatalogProducts] = useState<StoreProduct[]>([]);
  const [promotions, setPromotions] = useState<StorePromotion[]>([]);
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [daySchedules, setDaySchedules] = useState<AdminDaySchedule[]>([]);
  const [settings, setSettings] = useState<StudioSettings | null>(null);

  const effectiveCatalogProducts = useMemo(
    () => applyPromotionsToProducts(catalogProducts, promotions),
    [catalogProducts, promotions]
  );

  const fetchAuthStatus = useCallback(async () => {
    try {
      const [statusRes, meRes] = await Promise.all([
        fetch('/api/admin/auth/status', { credentials: 'include' }),
        fetch('/api/admin/auth/me', { credentials: 'include' }),
      ]);
      if (statusRes.ok) {
        const data = (await statusRes.json()) as {
          mode: 'setup' | 'login';
          allowSetup?: boolean;
          envConfigured?: boolean;
        };
        setAuthMode(data.mode);
        setAllowSetup(Boolean(data.allowSetup));
        setEnvConfigured(Boolean(data.envConfigured));
      } else {
        setAuthMode('login');
      }
      if (meRes.ok) {
        const meData = (await meRes.json()) as { admin?: AdminProfile };
        if (meData.admin) {
          setAdmin(meData.admin);
        }
      }
    } catch {
      setAuthMode('login');
    }
  }, []);

  useEffect(() => {
    void fetchAuthStatus();
  }, [fetchAuthStatus]);

  const authedFetch = useCallback(
    async (url: string, init?: RequestInit): Promise<Response> => {
      const headers = new Headers(init?.headers ?? {});
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      if (init?.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(url, {
        ...init,
        headers,
        credentials: 'include',
      });
      if (res.status === 401) {
        setToken(null);
        setAdmin(null);
      }
      return res;
    },
    [token]
  );

  const refreshOverview = useCallback(async () => {
    if (!admin) return;
    setDataLoading(true);
    setDataError(null);
    try {
      const res = await authedFetch('/api/admin/overview');
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || 'Failed to load studio operations.');
      }
      const data = (await res.json()) as {
        appointments: AdminAppointment[];
        orders: AdminOrder[];
        products: Array<AdminProduct & Partial<StoreProduct>>;
        promotions?: StorePromotion[];
        customers: AdminCustomer[];
        daySchedules?: AdminDaySchedule[];
        settings: StudioSettings;
      };
      setAppointments(data.appointments ?? []);
      setOrders(data.orders ?? []);
      setProducts(data.products ?? []);
      setCatalogProducts(
        (data.products ?? []).map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          volume: p.volume,
          priceFCFA: p.priceFCFA,
          points: p.points,
          stock: p.stock,
          shortDesc: p.shortDesc ?? '',
          ingredients: p.ingredients ?? [],
          barberTip: p.barberTip ?? '',
          image: p.image ?? undefined,
          artworkVariant: p.artworkVariant ?? undefined,
          tag: p.bestseller ? 'BESTSELLER' : undefined,
        }))
      );
      setPromotions(data.promotions ?? []);
      setCustomers(data.customers ?? []);
      setDaySchedules(data.daySchedules ?? []);
      setSettings(data.settings ?? null);
    } catch (e) {
      setDataError(e instanceof Error ? e.message : 'Failed to load studio data.');
    } finally {
      setDataLoading(false);
    }
  }, [admin, authedFetch]);

  useEffect(() => {
    if (admin) {
      void refreshOverview();
    }
  }, [admin, refreshOverview]);

  const setupAdmin = useCallback(
    async (payload: { name: string; email: string; password: string }) => {
      try {
        const res = await fetch('/api/admin/auth/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload),
        });
        const data = (await res.json().catch(() => ({}))) as {
          requiresOtp?: boolean;
          challengeId?: string;
          email?: string;
          token?: string;
          admin?: AdminProfile;
          error?: string;
        };
        if (!res.ok) {
          if (res.status === 409) {
            await fetchAuthStatus();
          }
          return { ok: false, error: data.error || 'Admin setup failed.' };
        }
        if (data.requiresOtp && data.challengeId) {
          return {
            ok: true,
            requiresOtp: true,
            challengeId: data.challengeId,
            email: data.email || payload.email,
          };
        }
        if (data.admin) {
          setToken(data.token ?? null);
          setAdmin(data.admin);
          setAuthMode('login');
          setActivePath('#/dashboard');
          return { ok: true };
        }
        return { ok: false, error: 'Réponse inattendue du serveur.' };
      } catch {
        return { ok: false, error: 'Network error while configuring admin account.' };
      }
    },
    [fetchAuthStatus]
  );

  const verifyAdminOtp = useCallback(
    async (payload: { challengeId: string; code: string }) => {
      try {
        const res = await fetch('/api/admin/auth/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload),
        });
        const data = (await res.json().catch(() => ({}))) as {
          token?: string;
          admin?: AdminProfile;
          error?: string;
        };
        if (!res.ok || !data.admin) {
          return { ok: false, error: data.error || 'Code de vérification invalide.' };
        }
        setToken(data.token ?? null);
        setAdmin(data.admin);
        setAuthMode('login');
        setActivePath('#/dashboard');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Erreur réseau lors de la vérification du code.' };
      }
    },
    []
  );

  const loginAdmin = useCallback(
    async (payload: { email: string; password: string }) => {
      try {
        const res = await fetch('/api/admin/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(payload),
        });
        const data = (await res.json().catch(() => ({}))) as {
          token?: string;
          admin?: AdminProfile;
          error?: string;
        };
        if (!res.ok || !data.admin) {
          if (res.status === 409) {
            await fetchAuthStatus();
          }
          return { ok: false, error: data.error || 'Invalid credentials.' };
        }
        setToken(data.token ?? null);
        setAdmin(data.admin);
        setActivePath('#/dashboard');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error while signing in.' };
      }
    },
    [fetchAuthStatus]
  );

  const logoutAdmin = useCallback(async () => {
    try {
      await authedFetch('/api/admin/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on sign out
    }
    setToken(null);
    setAdmin(null);
    setAppointments([]);
    setOrders([]);
    setProducts([]);
    setCatalogProducts([]);
    setPromotions([]);
    setCustomers([]);
    setSettings(null);
    setActivePath('#/dashboard');
    await fetchAuthStatus();
  }, [authedFetch, fetchAuthStatus]);

  const createAppointment = useCallback(
    async (payload: {
      clientName: string;
      clientPhone: string;
      barber: string;
      serviceName: string;
      dateISO: string;
      timeSlot: string;
      totalFCFA: number;
      durationMin: number;
    }) => {
      const res = await authedFetch('/api/admin/appointments', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        appointment?: AdminAppointment;
        error?: string;
      };
      if (!res.ok || !data.appointment) {
        return { ok: false, error: data.error || 'Could not create appointment.' };
      }
      setAppointments((prev) => [data.appointment!, ...prev]);
      return { ok: true };
    },
    [authedFetch]
  );

  const updateAppointmentStatus = useCallback(
    async (id: string, status: AdminAppointment['status']) => {
      const res = await authedFetch(`/api/admin/appointments/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        appointment: AdminAppointment;
        customer?: AdminCustomer;
      };
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? data.appointment : a))
      );
      if (data.customer) {
        setCustomers((prev) =>
          prev.map((c) => (c.id === data.customer!.id ? data.customer! : c))
        );
      }
    },
    [authedFetch]
  );

  const updateOrderStatus = useCallback(
    async (id: string, status: AdminOrder['status']) => {
      const res = await authedFetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { order: AdminOrder };
      setOrders((prev) => prev.map((o) => (o.id === id ? data.order : o)));
    },
    [authedFetch]
  );

  const createProduct = useCallback(
    async (payload: {
      name: string;
      category: AdminProduct['category'];
      volume: string;
      priceFCFA: number;
      stock: number;
    }) => {
      const res = await authedFetch('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        product?: AdminProduct;
        error?: string;
      };
      if (!res.ok || !data.product) {
        return { ok: false, error: data.error || 'Could not create product.' };
      }
      await refreshOverview();
      return { ok: true };
    },
    [authedFetch, refreshOverview]
  );

  const createFullProduct = useCallback(
    async (input: ProductFormInput) => {
      const res = await authedFetch('/api/admin/products', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        return { ok: false, error: data.error || 'Could not create product.' };
      }
      await refreshOverview();
      return { ok: true };
    },
    [authedFetch, refreshOverview]
  );

  const editFullProduct = useCallback(
    async (id: string, input: Partial<ProductFormInput>) => {
      const res = await authedFetch(`/api/admin/products/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        return { ok: false, error: data.error || 'Could not update product.' };
      }
      await refreshOverview();
      return { ok: true };
    },
    [authedFetch, refreshOverview]
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      const res = await authedFetch(`/api/admin/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        await refreshOverview();
      }
    },
    [authedFetch, refreshOverview]
  );

  const adjustProductStock = useCallback(
    async (id: string, nextStock: number) => {
      const res = await authedFetch(`/api/admin/products/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ stock: Math.max(0, Math.min(1000, Math.round(nextStock))) }),
      });
      if (res.ok) {
        await refreshOverview();
      }
    },
    [authedFetch, refreshOverview]
  );

  const updateProduct = useCallback(
    async (
      id: string,
      patch: Partial<Pick<AdminProduct, 'stock' | 'promo' | 'bestseller'>>
    ) => {
      const res = await authedFetch(`/api/admin/products/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        await refreshOverview();
      }
    },
    [authedFetch, refreshOverview]
  );

  const createPromotion = useCallback(
    async (input: PromotionFormInput) => {
      const res = await authedFetch('/api/admin/promotions', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        return { ok: false, error: data.error || 'Could not create promotion.' };
      }
      await refreshOverview();
      return { ok: true };
    },
    [authedFetch, refreshOverview]
  );

  const togglePromotionActive = useCallback(
    async (id: string) => {
      const res = await authedFetch(
        `/api/admin/promotions/${encodeURIComponent(id)}/toggle`,
        { method: 'PATCH' }
      );
      if (res.ok) {
        await refreshOverview();
      }
    },
    [authedFetch, refreshOverview]
  );

  const deletePromotion = useCallback(
    async (id: string) => {
      const res = await authedFetch(
        `/api/admin/promotions/${encodeURIComponent(id)}`,
        { method: 'DELETE' }
      );
      if (res.ok) {
        await refreshOverview();
      }
    },
    [authedFetch, refreshOverview]
  );

  const adjustCustomerPoints = useCallback(
    async (id: string, delta: number) => {
      const res = await authedFetch(
        `/api/admin/customers/${encodeURIComponent(id)}/points`,
        {
          method: 'POST',
          body: JSON.stringify({ delta }),
        }
      );
      if (!res.ok) return;
      await refreshOverview();
    },
    [authedFetch, refreshOverview]
  );

  const updateSettings = useCallback(
    async (
      patch: Partial<
        Pick<
          StudioSettings,
          | 'hours'
          | 'deliveryFeeFCFA'
          | 'allowWalkIns'
          | 'maxAppointmentsPerDay'
          | 'defaultTimeSlots'
        >
      >
    ) => {
      const res = await authedFetch('/api/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      if (!res.ok) return false;
      const data = (await res.json()) as { settings: StudioSettings };
      setSettings(data.settings);
      return true;
    },
    [authedFetch]
  );

  const updateDaySchedule = useCallback(
    async (
      dateISO: string,
      patch: Partial<
        Pick<
          AdminDaySchedule,
          'isBlocked' | 'blockedSlots' | 'customSlots' | 'maxAppointments' | 'note'
        >
      >
    ) => {
      const res = await authedFetch(
        `/api/admin/schedule/${encodeURIComponent(dateISO)}`,
        {
          method: 'PUT',
          body: JSON.stringify(patch),
        }
      );
      if (!res.ok) return false;
      const data = (await res.json()) as { schedule: AdminDaySchedule };
      setDaySchedules((prev) => {
        const exists = prev.some((d) => d.dateISO === dateISO);
        return exists
          ? prev.map((d) => (d.dateISO === dateISO ? data.schedule : d))
          : [...prev, data.schedule];
      });
      return true;
    },
    [authedFetch]
  );

  const exportSalesCsv = useCallback(() => {
    const csv = buildSalesCsv(appointments, orders);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tp-barber-house-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [appointments, orders]);

  const value = useMemo<AdminContextValue>(
    () => ({
      authMode,
      allowSetup,
      envConfigured,
      admin,
      isAuthenticated: Boolean(admin),
      dataLoading,
      dataError,
      activePath,
      setActivePath,
      globalSearch,
      setGlobalSearch,
      addProductModalOpen,
      setAddProductModalOpen,
      appointments,
      orders,
      products,
      catalogProducts,
      effectiveCatalogProducts,
      promotions,
      customers,
      daySchedules,
      settings,
      setupAdmin,
      verifyAdminOtp,
      loginAdmin,
      logoutAdmin,
      refreshOverview,
      createAppointment,
      updateAppointmentStatus,
      updateOrderStatus,
      createProduct,
      createFullProduct,
      editFullProduct,
      deleteProduct,
      adjustProductStock,
      updateProduct,
      createPromotion,
      togglePromotionActive,
      deletePromotion,
      adjustCustomerPoints,
      updateSettings,
      updateDaySchedule,
      exportSalesCsv,
    }),
    [
      authMode,
      allowSetup,
      envConfigured,
      admin,
      dataLoading,
      dataError,
      activePath,
      globalSearch,
      addProductModalOpen,
      appointments,
      orders,
      products,
      catalogProducts,
      effectiveCatalogProducts,
      promotions,
      customers,
      daySchedules,
      settings,
      setupAdmin,
      verifyAdminOtp,
      loginAdmin,
      logoutAdmin,
      refreshOverview,
      createAppointment,
      updateAppointmentStatus,
      updateOrderStatus,
      createProduct,
      createFullProduct,
      editFullProduct,
      deleteProduct,
      adjustProductStock,
      updateProduct,
      createPromotion,
      togglePromotionActive,
      deletePromotion,
      adjustCustomerPoints,
      updateSettings,
      updateDaySchedule,
      exportSalesCsv,
    ]
  );

  return (
    <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
  );
}

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) {
    throw new Error('useAdmin must be used inside AdminProvider');
  }
  return ctx;
}
