import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarCheck, CheckCircle2, Eye, EyeOff, Mail, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';
import { BrandMark } from './BrandMark';
import { ScrollArea } from '@/src/admin/components/ui/scroll-area';

function GoogleMark() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z"
      />
    </svg>
  );
}

export function AuthModal() {
  const {
    authModalOpen,
    authReason,
    authError,
    authNotice,
    authLoading,
    pendingBooking,
    closeAuthModal,
    signIn,
    signInWithEmail,
    signUpWithEmail,
  } = useStore();
  const { t, lang } = useLanguage();

  const [emailMode, setEmailMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!authModalOpen) return;
    setLocalError(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModalOpen, closeAuthModal]);

  const subtitle =
    authReason === 'booking'
      ? t.auth.reasonBooking
      : authReason === 'checkout'
      ? t.auth.reasonCheckout
      : t.auth.reasonGeneral;

  const isFr = lang === 'fr';
  const displayedError = localError || authError;

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setLocalError(
        isFr
          ? 'Veuillez saisir une adresse email valide.'
          : 'Please enter a valid email address.'
      );
      return;
    }

    if (password.length < 6) {
      setLocalError(
        isFr
          ? 'Le mot de passe doit contenir au moins 6 caractères.'
          : 'Password must be at least 6 characters.'
      );
      return;
    }

    if (emailMode === 'signup') {
      if (fullName.trim().length < 2) {
        setLocalError(
          isFr
            ? 'Veuillez entrer votre nom complet (min. 2 caractères).'
            : 'Please enter your full name (at least 2 characters).'
        );
        return;
      }
      const res = await signUpWithEmail(fullName, trimmedEmail, password);
      if (res.ok && res.needsEmailConfirmation) {
        setPassword('');
      }
    } else {
      await signInWithEmail(trimmedEmail, password);
    }
  };

  return (
    <AnimatePresence>
      {authModalOpen && (
        <>
          <motion.div
            key="auth-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeAuthModal}
            className="fixed inset-0 z-[99] bg-[#23211E]/45 backdrop-blur-sm"
          />

          <div
            key="auth-modal-layer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-heading"
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 pointer-events-none"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 14 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              data-lenis-prevent
              className="pointer-events-auto relative w-full max-w-[430px] overflow-hidden rounded-2xl bg-white/95 backdrop-blur-xl border border-[#23211E]/12 shadow-[0_24px_72px_rgba(35,33,30,0.24)]"
            >
              <button
                type="button"
                onClick={closeAuthModal}
                aria-label={t.auth.closeAria}
                className="absolute top-4 right-4 z-20 size-9 rounded-xl bg-[#F8F6F2]/90 hover:bg-[#EFECE6] backdrop-blur-sm flex items-center justify-center text-[#23211E] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              <ScrollArea className="max-h-[92vh] w-full">
                <div className="p-7 sm:p-8">

              <div className="flex flex-col items-center text-center">
                <BrandMark size="lg" />

                <h2
                  id="auth-modal-heading"
                  className="mt-5 text-2xl font-semibold tracking-[-0.025em] text-[#23211E]"
                >
                  {t.auth.welcome}
                </h2>
                <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[#68635C]">
                  {subtitle}
                </p>
              </div>

              {pendingBooking && (
                <div className="mt-5 p-3.5 rounded-xl bg-[#EAF3EE] border border-[#C5DDD0] flex items-center gap-3 text-left">
                  <CalendarCheck className="w-4 h-4 text-[#0D3322] shrink-0" />
                  <div className="text-xs">
                    <p className="font-semibold text-[#23211E]">
                      {t.auth.preservedTitle}
                    </p>
                    <p className="text-[#0D3322] font-mono tabular-nums mt-0.5">
                      {pendingBooking.dateISO} {t.auth.preservedAt}{' '}
                      {pendingBooking.timeSlot} ·{' '}
                      {pendingBooking.serviceIds.length}{' '}
                      {pendingBooking.serviceIds.length === 1
                        ? t.auth.serviceSingular
                        : t.auth.servicePlural}
                    </p>
                    {pendingBooking.customNote && (
                      <p className="text-[#0D3322] italic mt-0.5 truncate max-w-[260px]">
                        {t.bookingModal.notePrefix} « {pendingBooking.customNote} »
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* 1. Google Social Login (Top) */}
              <div className="mt-6">
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => void signIn('google')}
                  className="w-full h-12 px-5 rounded-xl bg-white hover:bg-[#F8F6F2] disabled:opacity-60 border border-[#23211E]/15 text-[#23211E] text-[14px] font-semibold inline-flex items-center justify-center gap-3 transition-colors focus-visible:outline-2 focus-visible:outline-[#14452F]"
                >
                  <GoogleMark />
                  <span>
                    {authLoading
                      ? isFr
                        ? 'Connexion en cours...'
                        : 'Signing in...'
                      : t.auth.googleBtn}
                  </span>
                </button>
              </div>

              {/* Divider: "ou avec email" */}
              <div className="my-5 flex items-center gap-3">
                <span className="h-px flex-1 bg-[#23211E]/10" />
                <span className="text-[11.5px] font-medium uppercase tracking-[0.1em] text-[#68635C]">
                  {isFr ? 'ou avec email' : 'or with email'}
                </span>
                <span className="h-px flex-1 bg-[#23211E]/10" />
              </div>

              {/* Email Confirmation Success State */}
              {authNotice ? (
                <div
                  role="status"
                  className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-left space-y-1.5"
                >
                  <div className="flex items-center gap-2 text-emerald-800 font-semibold text-xs">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {isFr
                        ? 'Vérifiez votre boîte mail'
                        : 'Check your email inbox'}
                    </span>
                  </div>
                  <p className="text-xs text-emerald-700 leading-relaxed">
                    {isFr
                      ? `Un lien de confirmation vient d'être envoyé à ${authNotice}. Cliquez dessus pour activer votre compte TP Barber.`
                      : `A confirmation link was sent to ${authNotice}. Click it to verify your email and activate your TP Barber account.`}
                  </p>
                </div>
              ) : (
                /* 2. Email & Password Form */
                <form onSubmit={handleEmailSubmit} className="space-y-3" noValidate>
                  {emailMode === 'signup' && (
                    <div>
                      <label
                        htmlFor="auth-fullname"
                        className="block text-[11.5px] font-medium text-[#23211E] mb-1"
                      >
                        {isFr ? 'Nom complet' : 'Full name'}
                      </label>
                      <input
                        id="auth-fullname"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={isFr ? 'Ex: Stéphane Kamga' : 'e.g. Stéphane Kamga'}
                        className="w-full h-11 px-3.5 rounded-xl bg-[#F8F6F2] border border-[#23211E]/12 text-[13.5px] text-[#23211E] placeholder:text-[#68635C]/70 focus:outline-none focus:bg-white focus:border-[#14452F] transition-colors"
                        required
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-[11.5px] font-medium text-[#23211E] mb-1"
                    >
                      Email
                    </label>
                    <div className="relative">
                      <Mail
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#68635C]"
                      />
                      <input
                        id="auth-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="vous@exemple.com"
                        className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-[#F8F6F2] border border-[#23211E]/12 text-[13.5px] text-[#23211E] placeholder:text-[#68635C]/70 focus:outline-none focus:bg-white focus:border-[#14452F] transition-colors"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="auth-password"
                      className="block text-[11.5px] font-medium text-[#23211E] mb-1"
                    >
                      {isFr ? 'Mot de passe' : 'Password'}
                    </label>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={
                          emailMode === 'signup'
                            ? 'new-password'
                            : 'current-password'
                        }
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={
                          emailMode === 'signup'
                            ? isFr
                              ? 'Min. 6 caractères'
                              : 'Min. 6 characters'
                            : '••••••••'
                        }
                        className="w-full h-11 pl-3.5 pr-10 rounded-xl bg-[#F8F6F2] border border-[#23211E]/12 text-[13.5px] text-[#23211E] placeholder:text-[#68635C]/70 focus:outline-none focus:bg-white focus:border-[#14452F] transition-colors"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword
                            ? isFr
                              ? 'Masquer le mot de passe'
                              : 'Hide password'
                            : isFr
                            ? 'Afficher le mot de passe'
                            : 'Show password'
                        }
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#68635C] hover:text-[#23211E] transition-colors"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {displayedError && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3.5 py-2.5 text-left"
                    >
                      {displayedError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full h-11 rounded-xl bg-[#23211E] hover:bg-[#35322D] disabled:opacity-60 text-white text-[13.5px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14452F]"
                  >
                    {authLoading
                      ? isFr
                        ? 'Veuillez patienter...'
                        : 'Please wait...'
                      : emailMode === 'login'
                      ? isFr
                        ? 'Se connecter'
                        : 'Sign In'
                      : isFr
                      ? 'Créer mon compte'
                      : 'Create Account'}
                  </button>

                  <p className="pt-1 text-center text-[12.5px] text-[#68635C]">
                    {emailMode === 'login' ? (
                      <>
                        {isFr ? 'Pas encore membre ? ' : 'New to TP Barber? '}
                        <button
                          type="button"
                          onClick={() => {
                            setEmailMode('signup');
                            setLocalError(null);
                          }}
                          className="font-semibold text-[#0D3322] hover:text-[#23211E] underline underline-offset-4 transition-colors"
                        >
                          {isFr ? 'Inscrivez-vous' : 'Sign up'}
                        </button>
                      </>
                    ) : (
                      <>
                        {isFr ? 'Déjà un compte ? ' : 'Already have an account? '}
                        <button
                          type="button"
                          onClick={() => {
                            setEmailMode('login');
                            setLocalError(null);
                          }}
                          className="font-semibold text-[#0D3322] hover:text-[#23211E] underline underline-offset-4 transition-colors"
                        >
                          {isFr ? 'Connectez-vous' : 'Sign in'}
                        </button>
                      </>
                    )}
                  </p>
                </form>
              )}

              <p className="mt-5 text-center text-[11.5px] leading-relaxed text-[#68635C]">
                {t.auth.footerNote}
              </p>
                </div>
              </ScrollArea>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
