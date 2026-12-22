import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronRight,
  Globe,
  LogOut,
  Package,
  ShoppingBag,
  Sparkles,
  User,
} from 'lucide-react';
import { AppRoute, ClientDashboardSection } from '../types';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { shouldShowHeaderCart } from '../utils/logic';
import { BrandMark } from './BrandMark';

interface HeaderProps {
  route: AppRoute;
  activeSection: 'hero' | 'about' | 'services' | 'book' | 'loyalty';
  onNavigate: (route: AppRoute, sectionId?: string) => void;
  onOpenProfile: (section?: ClientDashboardSection) => void;
}

export function Header({
  route,
  activeSection,
  onNavigate,
  onOpenProfile,
}: HeaderProps) {
  const {
    user,
    orders,
    cart,
    cartPulseTrigger,
    lastAddedQty,
    openAuthModal,
    openCartDrawer,
    signOut,
  } = useStore();
  const { lang, toggleLang, t } = useLanguage();
  const [scrolled, setScrolled] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  const navItems: Array<{
    id: 'about' | 'services' | 'book' | 'store' | 'loyalty';
    label: string;
    route: AppRoute;
    sectionId?: string;
  }> = [
    { id: 'about', label: t.header.about, route: '/', sectionId: 'about' },
    {
      id: 'services',
      label: t.header.services,
      route: '/',
      sectionId: 'services',
    },
    { id: 'book', label: t.header.book, route: '/', sectionId: 'book' },
    { id: 'store', label: t.header.store, route: '/store' },
    {
      id: 'loyalty',
      label: t.header.loyalty,
      route: '/',
      sectionId: 'loyalty',
    },
  ];

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 48);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileMenuOpen]);

  const showCart = shouldShowHeaderCart(route);
  const isOverHero = route === '/' && !scrolled;
  const totalCartItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const activeNavId = showCart
    ? 'store'
    : activeSection === 'about'
    ? 'about'
    : activeSection === 'book'
    ? 'book'
    : activeSection === 'loyalty'
    ? 'loyalty'
    : activeSection === 'services'
    ? 'services'
    : null;

  const handleProfileDestination = (section: ClientDashboardSection) => {
    setProfileMenuOpen(false);
    onOpenProfile(section);
  };

  const handleSignOut = () => {
    setProfileMenuOpen(false);
    signOut();
    if (route === '/profile') {
      onNavigate('/', 'top');
    }
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-30 w-full transition-all duration-300 border-b text-white ${
        isOverHero
          ? 'bg-[#14452F]/45 backdrop-blur-md border-white/14'
          : 'bg-[#14452F]/94 backdrop-blur-xl border-white/12 shadow-[0_4px_18px_rgba(13,51,34,0.18)]'
      }`}
    >
      <div className="w-full px-4 sm:px-6 lg:px-8 h-12 sm:h-[52px] flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] gap-4">
        {/* Zone 1: Compact Brand Mark + Wordmark */}
        <div className="flex items-center justify-start min-w-0">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/', 'top');
            }}
            className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/80 rounded-md shrink-0"
            aria-label={t.header.homeAria}
          >
            <BrandMark inverted size="xs" />
          </a>
        </div>

        {/* Zone 2: True-Centered Minimalist Dot-Prefixed Navigation */}
        <nav
          aria-label={t.header.navAria}
          className="hidden md:flex items-center justify-center gap-5 lg:gap-7"
        >
          {navItems.map((item) => {
            const isActive = activeNavId === item.id;
            return (
              <a
                key={item.id}
                href={item.route === '/store' ? '/store' : `/#${item.sectionId}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.route, item.sectionId);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 text-[12px] tracking-[0.02em] whitespace-nowrap shrink-0 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/80 rounded-sm ${
                  isActive
                    ? 'text-white font-medium'
                    : 'text-white/75 font-normal hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className={`text-[9px] leading-none transition-colors ${
                      isActive ? 'text-white' : 'text-white/55'
                    }`}
                  >
                    •
                  </span>
                  <span>{item.label}</span>
                </span>
                {isActive && (
                  <motion.span
                    layoutId="header-nav-underline"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-[#E86A17]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Right Controls — Language Toggle + Cart (Store Only) + Sign In / Profile Dropdown */}
        <div className="flex items-center justify-end gap-2 sm:gap-2.5 shrink-0">
          {/* Mobile Store / Services quick link */}
          <button
            type="button"
            onClick={() =>
              onNavigate(
                showCart ? '/' : '/store',
                showCart ? 'services' : undefined
              )
            }
            className="md:hidden h-8 px-2 text-[11.5px] font-medium whitespace-nowrap shrink-0 text-white/85 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-white/80 rounded"
          >
            {showCart ? `• ${t.header.services}` : `• ${t.header.store}`}
          </button>

          {/* Compact Automatic/Manual Language Switcher (FR / EN) */}
          <button
            type="button"
            onClick={toggleLang}
            aria-label={t.header.langSwitchAria}
            title={lang === 'fr' ? 'Switch to English' : 'Passer en français'}
            className="h-8 px-2 rounded-[5px] inline-flex items-center gap-1 text-[11px] font-mono uppercase tracking-[0.06em] text-white/85 hover:text-white hover:bg-white/12 transition-colors focus-visible:outline-2 focus-visible:outline-white/80"
          >
            <Globe className="w-3.5 h-3.5 opacity-80" strokeWidth={1.7} />
            <span>{lang.toUpperCase()}</span>
          </button>

          {/* 3D Animated Cart Button — Shown ONLY on /store and /store/:slug */}
          {showCart && (
            <div className="relative" style={{ perspective: '1000px' }}>
              <AnimatePresence>
                {cartPulseTrigger > 0 && (
                  <motion.span
                    key={`cart-float-${cartPulseTrigger}`}
                    aria-hidden="true"
                    initial={{ opacity: 0, y: 2, scale: 0.75 }}
                    animate={{
                      opacity: [0, 1, 1, 0],
                      y: [2, -14, -22],
                      scale: [0.8, 1.08, 0.95],
                    }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 z-20 px-1.5 py-0.5 rounded-full bg-[#E86A17] text-white text-[9.5px] font-mono tabular-nums font-bold shadow-sm whitespace-nowrap"
                  >
                    +{lastAddedQty}
                  </motion.span>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {cartPulseTrigger > 0 && (
                  <motion.span
                    key={`cart-halo-${cartPulseTrigger}`}
                    aria-hidden="true"
                    initial={{ scale: 0.85, opacity: 0.6 }}
                    animate={{ scale: 1.7, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.68, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute inset-0 rounded-md bg-[#14452F]/45"
                  />
                )}
              </AnimatePresence>

              <motion.button
                key={`cart-btn-${cartPulseTrigger}`}
                type="button"
                onClick={openCartDrawer}
                animate={
                  cartPulseTrigger > 0
                    ? {
                        rotateY: [0, -25, 20, 0],
                        rotateX: [0, 15, -10, 0],
                        scale: [1, 1.22, 1],
                      }
                    : undefined
                }
                transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformStyle: 'preserve-3d' }}
                aria-label={t.header.openBag(totalCartItems)}
                className="relative h-8 w-8 rounded-[5px] flex items-center justify-center text-white/90 hover:text-white hover:bg-white/12 transition-colors focus-visible:outline-2 focus-visible:outline-white/80"
              >
                <ShoppingBag
                  className="w-[16px] h-[16px]"
                  strokeWidth={1.65}
                />
                {totalCartItems > 0 && (
                  <motion.span
                    key={`cart-badge-${cartPulseTrigger}-${totalCartItems}`}
                    initial={
                      cartPulseTrigger > 0 ? { rotateY: 0, scale: 0.9 } : false
                    }
                    animate={
                      cartPulseTrigger > 0
                        ? { rotateY: [0, 360], scale: [1, 1.2, 1] }
                        : { rotateY: 0, scale: 1 }
                    }
                    transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    style={{ transformStyle: 'preserve-3d' }}
                    className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#14452F] text-white text-[9.5px] font-semibold font-mono tabular-nums flex items-center justify-center shadow-[0_0_0_1.5px_rgba(255,255,255,0.28)]"
                  >
                    {totalCartItems}
                  </motion.span>
                )}
              </motion.button>
            </div>
          )}

          {!user ? (
            <button
              type="button"
              onClick={() => openAuthModal('general')}
              className="h-8 px-3 rounded-[5px] text-[12px] font-medium tracking-[0.01em] whitespace-nowrap shrink-0 bg-white/10 hover:bg-white/18 text-white/95 border border-white/16 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-white/80"
            >
              {t.header.signIn}
            </button>
          ) : (
            <div
              ref={profileMenuRef}
              className="relative"
              onMouseEnter={() => setProfileMenuOpen(true)}
              onMouseLeave={() => setProfileMenuOpen(false)}
            >
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                aria-label={t.header.profileMenuAria(user.name)}
                className="h-8 w-8 rounded-full inline-flex items-center justify-center bg-white/14 hover:bg-white/24 border border-white/22 text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80"
              >
                <User className="w-[16px] h-[16px]" strokeWidth={1.8} />
              </button>

              <AnimatePresence>
                {profileMenuOpen && (
                  <motion.div
                    role="menu"
                    aria-label={t.header.accountMenuAria}
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute right-0 top-full pt-2 z-50 w-64"
                  >
                    <div className="rounded-xl bg-white text-[#23211E] border border-[#23211E]/10 shadow-[0_18px_44px_rgba(35,33,30,0.18)] overflow-hidden py-1.5">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleProfileDestination('overview')}
                        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left hover:bg-[#F8F6F2] transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="h-8 w-8 rounded-lg bg-[#EFECE6] text-[#23211E] flex items-center justify-center shrink-0">
                            <User className="w-4 h-4" strokeWidth={1.8} />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[13.5px] font-semibold text-[#23211E] leading-tight">
                              {t.header.profile}
                            </p>
                            <p className="text-[11px] text-[#68635C] truncate mt-0.5">
                              {user.name}
                            </p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-[#68635C] shrink-0" />
                      </button>

                      <div className="my-1 border-t border-[#23211E]/8" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleProfileDestination('orders')}
                        className="w-full px-3.5 py-2 flex items-center justify-between gap-2.5 text-left text-[13px] font-medium text-[#23211E] hover:bg-[#F8F6F2] transition-colors"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <Package className="w-4 h-4 text-[#68635C]" />
                          <span>{t.header.myOrders}</span>
                        </span>
                        {orders.length > 0 && (
                          <span className="text-[11px] font-mono tabular-nums text-[#68635C]">
                            {orders.length}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleProfileDestination('loyalty')}
                        className="w-full px-3.5 py-2 flex items-center justify-between gap-2.5 text-left text-[13px] font-medium text-[#23211E] hover:bg-[#F8F6F2] transition-colors"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <Sparkles className="w-4 h-4 text-[#14452F]" />
                          <span>{t.header.loyaltyPoints}</span>
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#EAF3EE] text-[#0D3322] text-[11px] font-mono tabular-nums font-semibold">
                          {user.points} PTS
                        </span>
                      </button>

                      <div className="my-1 border-t border-[#23211E]/8" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleSignOut}
                        className="w-full px-3.5 py-2 flex items-center gap-2.5 text-left text-[13px] font-medium text-[#68635C] hover:text-rose-700 hover:bg-rose-50/80 transition-colors"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>{t.header.signOut}</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
