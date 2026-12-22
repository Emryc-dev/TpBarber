import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  ProductCategory,
  Review,
  ServiceItem,
  StoreOrder,
  StoreProduct,
} from '../types';
import {
  AppLanguage,
  CATEGORY_LABELS,
  detectDeviceLanguage,
  LANGUAGE_STORAGE_KEY,
  localizeNextDayLabel,
  localizeReviewItem,
  localizeServiceItem,
  localizeStoreProduct,
  localizeStudioMonth,
  localizeStudioWeekday,
  ORDER_STATUS_LABELS,
  SERVICE_CATEGORY_SPINE,
  UI_COPY,
  UiCopy,
} from '../i18n/locale';

interface LanguageContextValue {
  lang: AppLanguage;
  setLang: (next: AppLanguage) => void;
  toggleLang: () => void;
  t: UiCopy;
  localizeService: (service: ServiceItem) => ServiceItem;
  localizeProduct: <T extends StoreProduct>(product: T) => T;
  localizeReview: (review: Review) => Review;
  localizeCategory: (category: ProductCategory) => string;
  localizeServiceCategory: (category: ServiceItem['category']) => string;
  localizeOrderStatus: (status: StoreOrder['status']) => string;
  formatWeekday: (weekday: string) => string;
  formatMonth: (monthShort: string) => string;
  formatNextDay: (dayLabel: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function resolveInitialLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'fr';
  let saved: string | null = null;
  try {
    saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  } catch {
    saved = null;
  }
  return detectDeviceLanguage(
    window.navigator?.languages,
    window.navigator?.language,
    saved
  );
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLanguage>(() =>
    resolveInitialLanguage()
  );

  // Sync <html lang> and page metadata whenever language changes
  useEffect(() => {
    const copy = UI_COPY[lang];
    document.documentElement.lang = lang;
    document.title = copy.meta.title;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) {
      descMeta.setAttribute('content', copy.meta.description);
    }
  }, [lang]);

  // Listen for OS/browser language changes if the user hasn't manually pinned a language
  useEffect(() => {
    const onLanguageChange = () => {
      try {
        if (window.localStorage.getItem(LANGUAGE_STORAGE_KEY)) return;
      } catch {
        // ignore
      }
      setLangState(
        detectDeviceLanguage(
          window.navigator?.languages,
          window.navigator?.language,
          null
        )
      );
    };
    window.addEventListener('languagechange', onLanguageChange);
    return () => window.removeEventListener('languagechange', onLanguageChange);
  }, []);

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'fr' ? 'en' : 'fr');
  }, [lang, setLang]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      t: UI_COPY[lang],
      localizeService: (s) => localizeServiceItem(s, lang),
      localizeProduct: (p) => localizeStoreProduct(p, lang),
      localizeReview: (r) => localizeReviewItem(r, lang),
      localizeCategory: (c) => CATEGORY_LABELS[lang][c] ?? c,
      localizeServiceCategory: (c) => SERVICE_CATEGORY_SPINE[lang][c] ?? c,
      localizeOrderStatus: (st) => ORDER_STATUS_LABELS[lang][st] ?? st,
      formatWeekday: (w) => localizeStudioWeekday(w, lang),
      formatMonth: (m) => localizeStudioMonth(m, lang),
      formatNextDay: (d) => localizeNextDayLabel(d, lang),
    }),
    [lang, setLang, toggleLang]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return ctx;
}
