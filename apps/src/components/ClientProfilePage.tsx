import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  LogOut,
  Package,
  Phone,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  User,
} from 'lucide-react';
import { ClientDashboardSection } from '../types';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import {
  FCFA_PER_POINT,
  formatFCFA,
  LOYALTY_FCFA_PER_EARNED_POINT,
} from '../utils/logic';
import { BrandMark } from './BrandMark';

interface ClientProfilePageProps {
  activeSection: ClientDashboardSection;
  onChangeSection: (section: ClientDashboardSection) => void;
  onBackToSite: () => void;
  onGoToStore: () => void;
  onBookNow: () => void;
}

function getLoyaltyTier(
  points: number,
  labels: { studio: string; privilege: string; signature: string }
): {
  current: string;
  next: string | null;
  target: number;
  progressPct: number;
} {
  if (points >= 500) {
    return {
      current: labels.signature,
      next: null,
      target: 500,
      progressPct: 100,
    };
  }
  if (points >= 250) {
    return {
      current: labels.privilege,
      next: labels.signature,
      target: 500,
      progressPct: Math.min(100, Math.round(((points - 250) / 250) * 100)),
    };
  }
  return {
    current: labels.studio,
    next: labels.privilege,
    target: 250,
    progressPct: Math.min(100, Math.round((points / 250) * 100)),
  };
}

export function ClientProfilePage({
  activeSection,
  onChangeSection,
  onBackToSite,
  onGoToStore,
  onBookNow,
}: ClientProfilePageProps) {
  const {
    user,
    appointments,
    orders,
    loyaltyHistory,
    openAuthModal,
    signOut,
    updatePhone,
    cancelAppointment,
    markAppointmentCompleted,
    submitReview,
  } = useStore();
  const { lang, toggleLang, t, localizeOrderStatus } = useLanguage();

  const navItems: Array<{
    id: ClientDashboardSection;
    label: string;
    icon: typeof User;
  }> = [
    { id: 'overview', label: t.profile.navOverview, icon: User },
    { id: 'orders', label: t.profile.navOrders, icon: Package },
    { id: 'loyalty', label: t.profile.navLoyalty, icon: Sparkles },
    { id: 'appointments', label: t.profile.navAppointments, icon: Calendar },
  ];

  const [phoneInput, setPhoneInput] = useState(user?.phone ?? '+237 6 91 44 82 15');
  const [phoneSaved, setPhoneSaved] = useState(false);

  // Review state for completed unreviewed appointments
  const [reviewingApptId, setReviewingApptId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [reviewSubmittedNotice, setReviewSubmittedNotice] = useState(false);

  useEffect(() => {
    if (user?.phone) {
      setPhoneInput(user.phone);
    }
  }, [user?.phone]);

  const upcomingAppointments = useMemo(
    () => appointments.filter((a) => a.status === 'upcoming'),
    [appointments]
  );

  const totalSpentFCFA = useMemo(() => {
    const orderTotal = orders.reduce((sum, o) => sum + o.finalFCFA, 0);
    const completedApptTotal = appointments
      .filter((a) => a.status === 'completed')
      .reduce((sum, a) => sum + a.totalFCFA, 0);
    return orderTotal + completedApptTotal;
  }, [orders, appointments]);

  const handleSavePhone = () => {
    const trimmed = phoneInput.trim();
    if (!trimmed) return;
    updatePhone(trimmed);
    setPhoneSaved(true);
    window.setTimeout(() => setPhoneSaved(false), 2200);
  };

  const handleSignOut = () => {
    signOut();
    onBackToSite();
  };

  const handleSubmitReview = (appointmentId: string) => {
    if (reviewComment.trim().length < 8) return;
    submitReview(appointmentId, reviewRating, reviewComment);
    setReviewingApptId(null);
    setReviewComment('');
    setReviewRating(5);
    setReviewSubmittedNotice(true);
    window.setTimeout(() => setReviewSubmittedNotice(false), 3000);
  };

  // Unauthenticated Guard
  if (!user) {
    return (
      <div className="min-h-screen bg-[#F8F6F2] text-[#23211E] flex flex-col items-center justify-center px-6 py-16">
        <div className="w-full max-w-md rounded-2xl bg-white border border-[#23211E]/10 p-8 text-center shadow-[0_12px_36px_rgba(35,33,30,0.06)]">
          <div className="mx-auto w-fit mb-6">
            <BrandMark size="sm" />
          </div>
          <h1 className="text-2xl font-semibold tracking-[-0.025em] text-[#23211E]">
            {t.profile.guardTitle}
          </h1>
          <p className="mt-2.5 text-sm text-[#68635C] leading-relaxed">
            {t.profile.guardDesc}
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => openAuthModal('general')}
              className="h-11 w-full rounded-xl bg-[#14452F] hover:bg-[#0D3322] text-white text-sm font-semibold transition-colors"
            >
              {t.profile.signInBtn}
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="h-10 w-full rounded-xl text-xs font-medium text-[#68635C] hover:text-[#23211E] hover:bg-[#EFECE6]/70 transition-colors"
            >
              {t.profile.backHomeBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const loyaltyCreditFCFA = user.points * FCFA_PER_POINT;
  const tier = getLoyaltyTier(user.points, {
    studio: t.profile.tierStudio,
    privilege: t.profile.tierPrivilege,
    signature: t.profile.tierSignature,
  });
  const currentNav =
    navItems.find((item) => item.id === activeSection) ?? navItems[0];

  return (
    <div className="min-h-screen bg-[#F8F6F2] text-[#23211E] flex flex-col lg:flex-row">
      {/* Desktop Sidebar (Admin-inspired clean warm stone sidebar) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#EFECE6]/75 border-r border-[#23211E]/10 min-h-screen sticky top-0 h-screen justify-between p-5">
        <div className="space-y-6">
          {/* Brand Header */}
          <div className="px-1.5">
            <button
              type="button"
              onClick={onBackToSite}
              aria-label={t.profile.backHomeBtn}
              className="text-left focus-visible:outline-2 focus-visible:outline-[#14452F] rounded-md"
            >
              <BrandMark size="xs" />
            </button>
            <p className="mt-2 text-[10.5px] font-mono uppercase tracking-[0.14em] text-[#68635C]">
              {t.profile.sidebarSubtitle}
            </p>
          </div>

          {/* Client Identity Card */}
          <div className="p-3.5 rounded-xl bg-white border border-[#23211E]/8 flex items-center gap-3">
            <span className="h-10 w-10 rounded-lg bg-[#23211E] text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {user.initials}
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#23211E] truncate">
                {user.name}
              </p>
              <p className="text-[11px] text-[#68635C] truncate">
                {user.email}
              </p>
            </div>
          </div>

          {/* Sidebar Navigation */}
          <nav aria-label={t.profile.headerEyebrow} className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeSection(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full px-3 py-2.5 rounded-xl text-[13.5px] font-medium flex items-center justify-between gap-2.5 transition-colors ${
                    isActive
                      ? 'bg-white text-[#23211E] shadow-xs border border-[#23211E]/8'
                      : 'text-[#68635C] hover:text-[#23211E] hover:bg-white/60'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon
                      className={`w-4 h-4 ${
                        isActive ? 'text-[#14452F]' : 'text-[#68635C]'
                      }`}
                    />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'loyalty' && (
                    <span className="px-2 py-0.5 rounded-md bg-[#EAF3EE] text-[#0D3322] text-[11px] font-mono tabular-nums font-semibold">
                      {user.points}
                    </span>
                  )}
                  {item.id === 'orders' && orders.length > 0 && (
                    <span className="text-[11px] font-mono tabular-nums text-[#68635C]">
                      {orders.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer Links */}
        <div className="pt-4 border-t border-[#23211E]/10 space-y-1">
          <button
            type="button"
            onClick={onGoToStore}
            className="w-full px-3 py-2 rounded-xl text-[13px] font-medium text-[#23211E] hover:bg-white/70 flex items-center gap-2.5 transition-colors"
          >
            <Store className="w-4 h-4 text-[#14452F]" />
            <span>{t.profile.storeLink}</span>
          </button>
          <button
            type="button"
            onClick={onBackToSite}
            className="w-full px-3 py-2 rounded-xl text-[13px] font-medium text-[#68635C] hover:text-[#23211E] hover:bg-white/70 flex items-center gap-2.5 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.profile.backSite}</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full px-3 py-2 rounded-xl text-[13px] font-medium text-[#68635C] hover:text-rose-700 hover:bg-rose-50/80 flex items-center gap-2.5 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.profile.signOut}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (Desktop + Mobile) */}
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur-md border-b border-[#23211E]/10 px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToSite}
              className="lg:hidden h-9 w-9 rounded-lg bg-[#F8F6F2] hover:bg-[#EFECE6] flex items-center justify-center text-[#23211E]"
              aria-label={t.profile.backSite}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#68635C]">
                {t.profile.headerEyebrow}
              </p>
              <h1 className="text-lg font-semibold tracking-[-0.02em] text-[#23211E] truncate">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              aria-label={t.header.langSwitchAria}
              className="h-9 px-2.5 rounded-lg bg-[#F8F6F2] hover:bg-[#EFECE6] border border-[#23211E]/10 text-[11px] font-mono font-semibold uppercase text-[#23211E] inline-flex items-center gap-1 transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-[#14452F]" />
              <span>{lang.toUpperCase()}</span>
            </button>
            <button
              type="button"
              onClick={onGoToStore}
              className="hidden sm:inline-flex h-9 px-3.5 rounded-lg bg-[#F8F6F2] hover:bg-[#EFECE6] border border-[#23211E]/10 text-xs font-medium text-[#23211E] items-center gap-1.5 transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#14452F]" />
              <span>{t.profile.shopBtn}</span>
            </button>
            <button
              type="button"
              onClick={onBookNow}
              className="h-9 px-3.5 rounded-lg bg-[#14452F] hover:bg-[#0D3322] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>{t.profile.bookBtn}</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label={t.profile.signOut}
              className="lg:hidden h-9 w-9 rounded-lg bg-[#F8F6F2] hover:bg-rose-50 text-[#68635C] hover:text-rose-700 flex items-center justify-center transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Mobile Section Tabs */}
        <div className="lg:hidden bg-white border-b border-[#23211E]/10 px-4 py-2 overflow-x-auto">
          <div className="flex items-center gap-1.5 min-w-max">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeSection(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-[#23211E] text-white'
                      : 'bg-[#F8F6F2] text-[#68635C]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Workspace Content */}
        <main className="flex-1 p-5 sm:p-6 lg:p-10 max-w-5xl w-full space-y-6">
          {/* OVERVIEW SECTION */}
          {activeSection === 'overview' && (
            <>
              {/* KPI Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 rounded-xl bg-white border border-[#23211E]/10">
                  <div className="flex items-center justify-between text-xs text-[#68635C]">
                    <span>{t.profile.kpiPoints}</span>
                    <Sparkles className="w-4 h-4 text-[#14452F]" />
                  </div>
                  <p className="mt-3 text-3xl font-semibold font-mono tabular-nums tracking-[-0.03em] text-[#23211E]">
                    {user.points}{' '}
                    <span className="text-sm font-medium text-[#14452F]">PTS</span>
                  </p>
                  <p className="mt-1.5 text-xs text-[#68635C]">
                    {t.profile.kpiShopValue}{' '}
                    <span className="font-mono tabular-nums font-medium text-[#23211E]">
                      {formatFCFA(loyaltyCreditFCFA)}
                    </span>
                  </p>
                </div>

                <div className="p-5 rounded-xl bg-white border border-[#23211E]/10">
                  <div className="flex items-center justify-between text-xs text-[#68635C]">
                    <span>{t.profile.kpiOrders}</span>
                    <Package className="w-4 h-4 text-[#14452F]" />
                  </div>
                  <p className="mt-3 text-3xl font-semibold font-mono tabular-nums tracking-[-0.03em] text-[#23211E]">
                    {orders.length}
                  </p>
                  <button
                    type="button"
                    onClick={() => onChangeSection('orders')}
                    className="mt-1.5 text-xs font-medium text-[#14452F] hover:text-[#0D3322]"
                  >
                    {t.profile.kpiViewHistory}
                  </button>
                </div>

                <div className="p-5 rounded-xl bg-white border border-[#23211E]/10">
                  <div className="flex items-center justify-between text-xs text-[#68635C]">
                    <span>{t.profile.kpiUpcoming}</span>
                    <Calendar className="w-4 h-4 text-[#14452F]" />
                  </div>
                  <p className="mt-3 text-3xl font-semibold font-mono tabular-nums tracking-[-0.03em] text-[#23211E]">
                    {upcomingAppointments.length}
                  </p>
                  <p className="mt-1.5 text-xs text-[#68635C]">
                    {t.profile.kpiTotalSpent}{' '}
                    <span className="font-mono tabular-nums font-medium text-[#23211E]">
                      {formatFCFA(totalSpentFCFA)}
                    </span>
                  </p>
                </div>
              </div>

              {/* Member Details & Contact Card */}
              <div className="rounded-xl bg-white border border-[#23211E]/10 overflow-hidden">
                <div className="px-6 py-4 border-b border-[#23211E]/8 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-[#23211E]">
                      {t.profile.personalInfo}
                    </h2>
                    <p className="text-xs text-[#68635C] mt-0.5">
                      {t.profile.memberSince(user.memberSince)} · {tier.current}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-md bg-[#EAF3EE] text-[#0D3322] text-xs font-medium">
                    {t.profile.connectedWith(
                      user.provider === 'google' ? 'Google' : 'Apple'
                    )}
                  </span>
                </div>

                <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-medium text-[#68635C]">
                        {t.profile.fullName}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[#23211E]">
                        {user.name}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-[#68635C]">
                        {t.profile.emailLabel}
                      </p>
                      <p className="mt-1 text-sm font-medium text-[#23211E]">
                        {user.email}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="client-phone-input"
                      className="flex items-center gap-1.5 text-xs font-medium text-[#68635C]"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{t.profile.phoneLabel}</span>
                    </label>
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        id="client-phone-input"
                        type="tel"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        className="flex-1 h-10 px-3.5 rounded-lg bg-[#F8F6F2] border border-[#23211E]/12 text-sm font-mono text-[#23211E] focus:outline-none focus:bg-white focus:border-[#14452F]"
                      />
                      <button
                        type="button"
                        onClick={handleSavePhone}
                        className="h-10 px-4 rounded-lg bg-[#23211E] hover:bg-[#38342F] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        {phoneSaved ? t.profile.savedBtn : t.profile.updateBtn}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Orders Quick Table */}
              <div className="rounded-xl bg-white border border-[#23211E]/10 overflow-hidden">
                <div className="px-6 py-4 border-b border-[#23211E]/8 flex items-center justify-between">
                  <h2 className="text-base font-semibold text-[#23211E]">
                    {t.profile.recentOrders}
                  </h2>
                  <button
                    type="button"
                    onClick={() => onChangeSection('orders')}
                    className="text-xs font-medium text-[#14452F] hover:text-[#0D3322]"
                  >
                    {t.profile.viewAll}
                  </button>
                </div>
                {orders.length === 0 ? (
                  <div className="p-8 text-center">
                    <p className="text-sm font-medium text-[#23211E]">
                      {t.profile.noOrdersTitle}
                    </p>
                    <p className="mt-1 text-xs text-[#68635C]">
                      {t.profile.noOrdersDesc}
                    </p>
                    <button
                      type="button"
                      onClick={onGoToStore}
                      className="mt-4 h-9 px-4 rounded-lg bg-[#14452F] hover:bg-[#0D3322] text-white text-xs font-semibold transition-colors"
                    >
                      {t.profile.exploreStoreBtn}
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse">
                      <thead>
                        <tr className="bg-[#F8F6F2] border-b border-[#23211E]/8 text-left text-xs font-medium text-[#68635C] uppercase tracking-wider">
                          <th className="py-3 px-5 font-medium">
                            {t.profile.colRef}
                          </th>
                          <th className="py-3 px-5 font-medium">
                            {t.profile.colDate}
                          </th>
                          <th className="py-3 px-5 font-medium">
                            {t.profile.colAmount}
                          </th>
                          <th className="py-3 px-5 font-medium">
                            {t.profile.colPoints}
                          </th>
                          <th className="py-3 px-5 font-medium">
                            {t.profile.colStatus}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#23211E]/8">
                        {orders.slice(0, 3).map((order) => (
                          <tr key={order.id} className="hover:bg-[#F8F6F2]/60">
                            <td className="py-3.5 px-5 font-mono tabular-nums font-semibold text-[#23211E]">
                              #{order.id}
                            </td>
                            <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-[#68635C]">
                              {order.createdAtISO}
                            </td>
                            <td className="py-3.5 px-5 font-mono tabular-nums font-semibold text-[#23211E]">
                              {formatFCFA(order.finalFCFA)}
                            </td>
                            <td className="py-3.5 px-5">
                              <span className="inline-flex px-2 py-0.5 rounded-md bg-[#EAF3EE] text-[#0D3322] text-xs font-mono tabular-nums font-semibold">
                                +{order.earnedPoints} PTS
                              </span>
                            </td>
                            <td className="py-3.5 px-5">
                              <span className="inline-flex px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-xs font-medium">
                                {localizeOrderStatus(order.status)}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}

          {/* ORDERS SECTION */}
          {activeSection === 'orders' && (
            <div className="rounded-xl bg-white border border-[#23211E]/10 overflow-hidden">
              <div className="px-6 py-4 border-b border-[#23211E]/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[#23211E]">
                    {t.profile.ordersHeader(orders.length)}
                  </h2>
                  <p className="text-xs text-[#68635C] mt-0.5">
                    {t.profile.ordersSubtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onGoToStore}
                  className="h-9 px-4 rounded-lg bg-[#14452F] hover:bg-[#0D3322] text-white text-xs font-semibold transition-colors whitespace-nowrap w-fit"
                >
                  {t.profile.newOrderBtn}
                </button>
              </div>

              {orders.length === 0 ? (
                <div className="p-10 text-center">
                  <Package className="w-8 h-8 text-[#68635C]/50 mx-auto" />
                  <p className="mt-3 text-sm font-semibold text-[#23211E]">
                    {t.profile.noOrdersBigTitle}
                  </p>
                  <p className="mt-1 text-xs text-[#68635C] max-w-sm mx-auto">
                    {t.profile.noOrdersBigDesc}
                  </p>
                  <button
                    type="button"
                    onClick={onGoToStore}
                    className="mt-5 h-10 px-5 rounded-lg bg-[#23211E] hover:bg-[#38342F] text-white text-xs font-semibold transition-colors"
                  >
                    {t.profile.goStoreBigBtn}
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="bg-[#F8F6F2] border-b border-[#23211E]/8 text-left text-xs font-medium text-[#68635C] uppercase tracking-wider">
                        <th className="py-3 px-5 font-medium">
                          {t.profile.colRef}
                        </th>
                        <th className="py-3 px-5 font-medium">
                          {t.profile.colItems}
                        </th>
                        <th className="py-3 px-5 font-medium">
                          {t.profile.colDelivery}
                        </th>
                        <th className="py-3 px-5 font-medium">
                          {t.profile.colAmount}
                        </th>
                        <th className="py-3 px-5 font-medium">
                          {t.profile.colLoyalty}
                        </th>
                        <th className="py-3 px-5 font-medium">
                          {t.profile.colStatus}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#23211E]/8">
                      {orders.map((order) => (
                        <tr key={order.id} className="hover:bg-[#F8F6F2]/60">
                          <td className="py-4 px-5 align-top">
                            <p className="font-mono tabular-nums font-semibold text-[#23211E]">
                              #{order.id}
                            </p>
                            <p className="text-[11px] font-mono tabular-nums text-[#68635C] mt-0.5">
                              {order.createdAtISO}
                            </p>
                          </td>
                          <td className="py-4 px-5 align-top">
                            <ul className="space-y-1 text-xs text-[#23211E]">
                              {order.items.map((item) => (
                                <li key={`${order.id}-${item.productId}`}>
                                  <span className="font-mono tabular-nums text-[#68635C]">
                                    {item.quantity}×
                                  </span>{' '}
                                  {item.name}
                                </li>
                              ))}
                            </ul>
                          </td>
                          <td className="py-4 px-5 align-top text-xs text-[#68635C]">
                            {order.deliveryMethod === 'pickup'
                              ? t.profile.pickupSalon
                              : t.profile.deliveryDouala}
                          </td>
                          <td className="py-4 px-5 align-top font-mono tabular-nums">
                            <p className="font-semibold text-[#23211E]">
                              {formatFCFA(order.finalFCFA)}
                            </p>
                            {order.discountFCFA > 0 && (
                              <p className="text-[11px] text-[#14452F] mt-0.5">
                                {t.profile.discountPrefix} −
                                {formatFCFA(order.discountFCFA)}
                              </p>
                            )}
                          </td>
                          <td className="py-4 px-5 align-top">
                            <span className="inline-flex px-2 py-0.5 rounded-md bg-[#EAF3EE] text-[#0D3322] text-xs font-mono tabular-nums font-semibold">
                              +{order.earnedPoints} PTS
                            </span>
                          </td>
                          <td className="py-4 px-5 align-top">
                            <span className="inline-flex px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-xs font-medium whitespace-nowrap">
                              {localizeOrderStatus(order.status)}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* LOYALTY POINTS SECTION */}
          {activeSection === 'loyalty' && (
            <div className="space-y-5">
              {/* Loyalty Hero Balance Card */}
              <div className="rounded-xl bg-white border border-[#23211E]/10 p-6 sm:p-7">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div>
                    <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#14452F] font-semibold">
                      {t.profile.loyaltyBalanceEyebrow}
                    </p>
                    <div className="mt-2 flex items-baseline gap-3">
                      <span className="text-4xl font-semibold font-mono tabular-nums tracking-[-0.03em] text-[#23211E]">
                        {user.points} PTS
                      </span>
                      <span className="text-sm font-mono tabular-nums text-[#68635C]">
                        {t.profile.usableInStore(formatFCFA(loyaltyCreditFCFA))}
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-[#68635C] max-w-xl leading-relaxed">
                      {t.profile.loyaltyRuleDesc(LOYALTY_FCFA_PER_EARNED_POINT)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={onGoToStore}
                    className="h-10 px-5 rounded-xl bg-[#14452F] hover:bg-[#0D3322] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    {t.profile.redeemStoreBtn}
                  </button>
                </div>

                {/* Tier Progress */}
                <div className="mt-6 pt-5 border-t border-[#23211E]/8">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-semibold text-[#23211E]">
                      {t.profile.currentTier} {tier.current}
                    </span>
                    <span className="font-mono tabular-nums text-[#68635C]">
                      {tier.next
                        ? t.profile.tierProgress(
                            user.points,
                            tier.target,
                            tier.next
                          )
                        : t.profile.maxTierReached}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#EFECE6] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#14452F] transition-all duration-500"
                      style={{ width: `${tier.progressPct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Loyalty Ledger Table */}
              <div className="rounded-xl bg-white border border-[#23211E]/10 overflow-hidden">
                <div className="px-6 py-4 border-b border-[#23211E]/8">
                  <h2 className="text-base font-semibold text-[#23211E]">
                    {t.profile.loyaltyHistoryTitle}
                  </h2>
                </div>
                {loyaltyHistory.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#68635C]">
                    {t.profile.loyaltyEmpty}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse">
                      <thead>
                        <tr className="bg-[#F8F6F2] border-b border-[#23211E]/8 text-left text-xs font-medium text-[#68635C] uppercase tracking-wider">
                          <th className="py-3 px-5 font-medium">
                            {t.profile.colDate}
                          </th>
                          <th className="py-3 px-5 font-medium">
                            {t.profile.colOperation}
                          </th>
                          <th className="py-3 px-5 font-medium text-right">
                            {t.profile.colPoints}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#23211E]/8">
                        {loyaltyHistory.map((tx) => (
                          <tr key={tx.id} className="hover:bg-[#F8F6F2]/60">
                            <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-[#68635C] whitespace-nowrap">
                              {tx.dateISO}
                            </td>
                            <td className="py-3.5 px-5 text-sm text-[#23211E]">
                              {tx.label}
                            </td>
                            <td className="py-3.5 px-5 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                              <span
                                className={
                                  tx.type === 'earned'
                                    ? 'text-[#0D3322]'
                                    : 'text-[#68635C]'
                                }
                              >
                                {tx.type === 'earned' ? '+' : '−'}
                                {tx.points} PTS
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* APPOINTMENTS SECTION */}
          {activeSection === 'appointments' && (
            <div className="space-y-4">
              {reviewSubmittedNotice && (
                <div className="p-4 rounded-xl bg-[#EAF3EE] border border-[#C5DDD0] flex items-center gap-2.5 text-xs font-medium text-[#0D3322]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{t.profile.reviewThanks}</span>
                </div>
              )}

              <div className="rounded-xl bg-white border border-[#23211E]/10 overflow-hidden">
                <div className="px-6 py-4 border-b border-[#23211E]/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-[#23211E]">
                      {t.profile.apptsHeader(appointments.length)}
                    </h2>
                    <p className="text-xs text-[#68635C] mt-0.5">
                      {t.profile.apptsSubtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onBookNow}
                    className="h-9 px-4 rounded-lg bg-[#14452F] hover:bg-[#0D3322] text-white text-xs font-semibold transition-colors whitespace-nowrap w-fit"
                  >
                    {t.profile.bookSlotBtn}
                  </button>
                </div>

                {appointments.length === 0 ? (
                  <div className="p-10 text-center">
                    <Calendar className="w-8 h-8 text-[#68635C]/50 mx-auto" />
                    <p className="mt-3 text-sm font-semibold text-[#23211E]">
                      {t.profile.noApptsTitle}
                    </p>
                    <p className="mt-1 text-xs text-[#68635C]">
                      {t.profile.noApptsDesc}
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[#23211E]/8">
                    {appointments.map((appt) => {
                      const isReviewing = reviewingApptId === appt.id;
                      return (
                        <div key={appt.id} className="p-5 sm:p-6 space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                                    appt.status === 'upcoming'
                                      ? 'bg-[#EAF3EE] text-[#0D3322]'
                                      : appt.status === 'completed'
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-slate-100 text-slate-500'
                                  }`}
                                >
                                  {appt.status === 'upcoming'
                                    ? t.profile.statusUpcoming
                                    : appt.status === 'completed'
                                    ? t.profile.statusCompleted
                                    : t.profile.statusCancelled}
                                </span>
                                <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-[#68635C]">
                                  <Clock className="w-3.5 h-3.5" />
                                  {appt.dateISO} · {appt.timeSlot} (
                                  {appt.durationMin} min)
                                </span>
                              </div>
                              <p className="mt-2 text-sm font-semibold text-[#23211E]">
                                {appt.serviceNames.join(' + ')}
                              </p>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <span className="px-2 py-0.5 rounded-md bg-[#EAF3EE] text-[#0D3322] text-xs font-mono tabular-nums font-semibold">
                                +{appt.pointsEarned} PTS
                              </span>
                              <span className="text-sm font-semibold font-mono tabular-nums text-[#23211E]">
                                {formatFCFA(appt.totalFCFA)}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {appt.status === 'upcoming' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    markAppointmentCompleted(appt.id)
                                  }
                                  className="h-8 px-3 rounded-lg bg-[#14452F] hover:bg-[#0D3322] text-white text-xs font-semibold transition-colors"
                                >
                                  {t.profile.simulateComplete(
                                    appt.pointsEarned
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => cancelAppointment(appt.id)}
                                  className="h-8 px-3 rounded-lg bg-[#F8F6F2] hover:bg-[#EFECE6] border border-[#23211E]/10 text-xs font-medium text-[#68635C] hover:text-[#23211E] transition-colors"
                                >
                                  {t.profile.cancelBtn}
                                </button>
                              </>
                            )}

                            {appt.status === 'completed' &&
                              !appt.reviewed &&
                              !isReviewing && (
                                <button
                                  type="button"
                                  onClick={() => setReviewingApptId(appt.id)}
                                  className="h-8 px-3 rounded-lg bg-[#F8F6F2] hover:bg-[#EFECE6] border border-[#23211E]/10 text-xs font-medium text-[#23211E] inline-flex items-center gap-1.5 transition-colors"
                                >
                                  <Star className="w-3.5 h-3.5 text-[#14452F]" />
                                  <span>{t.profile.leaveReviewBtn}</span>
                                </button>
                              )}

                            {appt.reviewed && (
                              <span className="text-xs text-[#68635C] inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                {t.profile.reviewPublished}
                              </span>
                            )}
                          </div>

                          {isReviewing && (
                            <div className="mt-3 p-4 rounded-xl bg-[#F8F6F2] border border-[#23211E]/10 space-y-3">
                              <div className="flex items-center gap-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    onClick={() => setReviewRating(star)}
                                    aria-label={t.profile.rateAria(star)}
                                    className="p-1"
                                  >
                                    <Star
                                      className={`w-5 h-5 ${
                                        star <= reviewRating
                                          ? 'fill-[#14452F] text-[#14452F]'
                                          : 'text-[#23211E]/20'
                                      }`}
                                    />
                                  </button>
                                ))}
                              </div>
                              <textarea
                                value={reviewComment}
                                onChange={(e) =>
                                  setReviewComment(e.target.value)
                                }
                                rows={3}
                                placeholder={t.profile.reviewPlaceholder}
                                className="w-full p-3 rounded-lg bg-white border border-[#23211E]/12 text-xs text-[#23211E] focus:outline-none focus:border-[#14452F]"
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleSubmitReview(appt.id)}
                                  disabled={reviewComment.trim().length < 8}
                                  className="h-8 px-4 rounded-lg bg-[#14452F] hover:bg-[#0D3322] disabled:opacity-45 text-white text-xs font-semibold transition-colors"
                                >
                                  {t.profile.publishReviewBtn}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReviewingApptId(null);
                                    setReviewComment('');
                                  }}
                                  className="h-8 px-3 rounded-lg text-xs font-medium text-[#68635C] hover:text-[#23211E]"
                                >
                                  {t.profile.cancelBtn}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
