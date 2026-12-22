import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import Lenis from 'lenis';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AppRoute, ClientDashboardSection } from './types';
import { StoreProvider } from './context/StoreContext';
import { LanguageProvider } from './context/LanguageContext';
import { getAdminPortalPath, parseAppRoute } from './utils/logic';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { HeroPromoMarquee } from './components/HeroPromoMarquee';
import { AboutSection } from './components/AboutSection';
import { ServicesShowcaseSection } from './components/ServicesShowcaseSection';
import { BookingConsoleSection } from './components/BookingConsoleSection';
import { StoreTeaserSection } from './components/StoreTeaserSection';
import { LoyaltyReviewsSection } from './components/LoyaltyReviewsSection';
import { Footer } from './components/Footer';

// Code-split heavy secondary pages & modals so initial landing page loads fast
const StorePage = lazy(() =>
  import('./components/StorePage').then((m) => ({ default: m.StorePage }))
);
const ProductDetailPage = lazy(() =>
  import('./components/ProductDetailPage').then((m) => ({
    default: m.ProductDetailPage,
  }))
);
const ClientProfilePage = lazy(() =>
  import('./components/ClientProfilePage').then((m) => ({
    default: m.ClientProfilePage,
  }))
);
const AdminApp = lazy(() =>
  import('./admin/AdminApp').then((m) => ({ default: m.AdminApp }))
);
const BookingModal = lazy(() =>
  import('./components/BookingModal').then((m) => ({ default: m.BookingModal }))
);
const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer }))
);
const PurchaseSuccessOverlay = lazy(() =>
  import('./components/PurchaseSuccessOverlay').then((m) => ({
    default: m.PurchaseSuccessOverlay,
  }))
);
const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }))
);
const CartAdded3DToast = lazy(() =>
  import('./components/CartAdded3DToast').then((m) => ({
    default: m.CartAdded3DToast,
  }))
);

function RouteLoadingFallback() {
  return (
    <div className="min-h-screen bg-[#F8F6F2] flex items-center justify-center">
      <div className="h-7 w-7 rounded-full border-2 border-[#23211E]/15 border-t-[#14452F] animate-spin" />
    </div>
  );
}

function getRouteFromLocation(): AppRoute {
  if (typeof window === 'undefined') return '/';
  const parsed = parseAppRoute(window.location.pathname);
  if (parsed.page === 'admin') return getAdminPortalPath() as AppRoute;
  if (parsed.page === 'profile') return '/profile';
  if (parsed.page === 'store') return '/store';
  if (parsed.page === 'product') return `/store/${parsed.slug}`;
  return '/';
}

function TPBarberAppShell() {
  const [route, setRoute] = useState<AppRoute>(() => getRouteFromLocation());
  const parsedRoute = useMemo(() => parseAppRoute(route), [route]);

  const [activeSection, setActiveSection] = useState<
    'hero' | 'about' | 'services' | 'book' | 'loyalty'
  >('hero');
  const [profileSection, setProfileSection] =
    useState<ClientDashboardSection>('overview');
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([
    'skin-fade-taper',
  ]);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);

  const lenisRef = useRef<Lenis | null>(null);

  // Initialize Lenis Smooth Scroll only on storefront routes (isolated from /admin & /profile)
  useEffect(() => {
    if (parsedRoute.page === 'admin' || parsedRoute.page === 'profile') return;

    const lenis = new Lenis({
      lerp: 0.08,
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [parsedRoute.page]);

  // Sync browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      setRoute(getRouteFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Track active section on Landing Page for morphing header indicator
  useEffect(() => {
    if (parsedRoute.page !== 'landing') return;

    const handleScroll = () => {
      const y = window.scrollY;
      const loyaltyEl = document.getElementById('loyalty');
      const bookEl = document.getElementById('book');
      const servicesEl = document.getElementById('services');
      const aboutEl = document.getElementById('about');

      const offset = 240;
      if (loyaltyEl && y + offset >= loyaltyEl.offsetTop) {
        setActiveSection('loyalty');
      } else if (bookEl && y + offset >= bookEl.offsetTop) {
        setActiveSection('book');
      } else if (servicesEl && y + offset >= servicesEl.offsetTop) {
        setActiveSection('services');
      } else if (aboutEl && y + offset >= aboutEl.offsetTop) {
        setActiveSection('about');
      } else {
        setActiveSection('hero');
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [parsedRoute.page]);

  const scrollToTarget = useCallback((sectionId?: string) => {
    const lenis = lenisRef.current;
    if (!sectionId || sectionId === 'top') {
      if (lenis) {
        lenis.scrollTo(0, {
          duration: 1.1,
          easing: (t) => 1 - Math.pow(1 - t, 3),
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    const targetEl = document.getElementById(sectionId);
    if (!targetEl) return;

    if (sectionId === 'about') {
      setActiveSection('about');
    } else if (sectionId === 'book') {
      setActiveSection('book');
    } else if (sectionId === 'loyalty') {
      setActiveSection('loyalty');
    } else if (sectionId === 'services') {
      setActiveSection('services');
    }

    if (lenis) {
      window.requestAnimationFrame(() => {
        lenis.resize();
        lenis.scrollTo(targetEl, {
          offset: sectionId === 'services' ? 0 : -64,
          duration: 0.95,
          easing: (t) => 1 - Math.pow(1 - t, 3),
        });
      });
    } else {
      targetEl.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const handleNavigate = useCallback(
    (nextRoute: AppRoute, sectionId?: string) => {
      if (nextRoute !== route) {
        window.history.pushState({}, '', nextRoute);
        setRoute(nextRoute);
        if (
          nextRoute === '/store' ||
          nextRoute.startsWith('/store/') ||
          nextRoute === '/profile'
        ) {
          if (lenisRef.current) {
            lenisRef.current.scrollTo(0, { immediate: true });
          } else {
            window.scrollTo(0, 0);
          }
          return;
        }
        if (lenisRef.current) {
          lenisRef.current.scrollTo(0, { immediate: true });
        } else {
          window.scrollTo(0, 0);
        }
        if (sectionId && sectionId !== 'top') {
          window.setTimeout(() => {
            scrollToTarget(sectionId);
          }, 120);
        }
        return;
      }

      scrollToTarget(sectionId);
    },
    [route, scrollToTarget]
  );

  const handleOpenProfile = useCallback(
    (section: ClientDashboardSection = 'overview') => {
      setProfileSection(section);
      handleNavigate('/profile');
    },
    [handleNavigate]
  );

  const handleSelectProduct = useCallback(
    (slug: string) => {
      handleNavigate(`/store/${slug}`);
    },
    [handleNavigate]
  );

  const handleToggleService = useCallback((serviceId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  }, []);

  const handleOpenBookingModal = useCallback((preselectServiceId?: string) => {
    if (preselectServiceId) {
      setSelectedServiceIds([preselectServiceId]);
    }
    setBookingModalOpen(true);
  }, []);

  const handleCloseBookingModal = useCallback(() => {
    setBookingModalOpen(false);
  }, []);

  if (parsedRoute.page === 'admin') {
    return (
      <Suspense fallback={<RouteLoadingFallback />}>
        <AdminApp onBackToStorefront={() => handleNavigate('/', 'top')} />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F6F2] text-[#23211E]">
      {parsedRoute.page !== 'profile' && (
        <Header
          route={route}
          activeSection={activeSection}
          onNavigate={handleNavigate}
          onOpenProfile={handleOpenProfile}
        />
      )}

      <AnimatePresence mode="wait">
        {parsedRoute.page === 'profile' ? (
          <motion.div
            key="client-profile-page"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Suspense fallback={<RouteLoadingFallback />}>
              <ClientProfilePage
                activeSection={profileSection}
                onChangeSection={setProfileSection}
                onBackToSite={() => handleNavigate('/', 'top')}
                onGoToStore={() => handleNavigate('/store')}
                onBookNow={() => handleOpenBookingModal()}
              />
            </Suspense>
          </motion.div>
        ) : parsedRoute.page === 'landing' ? (
          <motion.div
            key="landing-page"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <main>
              <HeroSection onBookNow={() => handleOpenBookingModal()} />
              <HeroPromoMarquee
                onExploreStore={() => handleNavigate('/store')}
              />
              <AboutSection
                onExploreServices={() => handleNavigate('/', 'services')}
              />
              <ServicesShowcaseSection
                selectedServiceIds={selectedServiceIds}
                onBookService={(serviceId) => handleOpenBookingModal(serviceId)}
              />
              <BookingConsoleSection
                onOpenBookingModal={() => handleOpenBookingModal()}
              />
              <StoreTeaserSection
                onExploreStore={() => handleNavigate('/store')}
                onSelectProduct={handleSelectProduct}
              />
              <LoyaltyReviewsSection
                onExploreStore={() => handleNavigate('/store')}
                onBookNow={() => handleOpenBookingModal()}
                onOpenProfile={handleOpenProfile}
              />
            </main>
            <Footer onNavigate={handleNavigate} />
          </motion.div>
        ) : parsedRoute.page === 'store' ? (
          <motion.div
            key="store-page"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            <Suspense fallback={<RouteLoadingFallback />}>
              <StorePage
                onBackToServices={() => handleNavigate('/', 'top')}
                onScrollToCatalog={() => scrollToTarget('store-catalog')}
                onSelectProduct={handleSelectProduct}
              />
            </Suspense>
            <Footer onNavigate={handleNavigate} />
          </motion.div>
        ) : (
          <motion.div
            key={`pdp-${parsedRoute.slug}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            <Suspense fallback={<RouteLoadingFallback />}>
              <ProductDetailPage
                slug={parsedRoute.slug}
                onBackToStore={() => handleNavigate('/store')}
                onSelectProduct={handleSelectProduct}
              />
            </Suspense>
            <Footer onNavigate={handleNavigate} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lazy-loaded Modals, Drawers & Overlays */}
      <Suspense fallback={null}>
        <CartDrawer onGoToStore={() => handleNavigate('/store')} />
        <BookingModal
          open={bookingModalOpen}
          onClose={handleCloseBookingModal}
          selectedServiceIds={selectedServiceIds}
          onToggleService={handleToggleService}
          onOpenProfile={handleOpenProfile}
        />
        <PurchaseSuccessOverlay onOpenProfile={handleOpenProfile} />
        <CartAdded3DToast />
        <AuthModal />
      </Suspense>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LanguageProvider>
        <StoreProvider>
          <TPBarberAppShell />
        </StoreProvider>
      </LanguageProvider>
    </MotionConfig>
  );
}
