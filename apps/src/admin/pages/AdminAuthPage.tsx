import React, { useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/src/admin/components/ui/button';
import { Input } from '@/src/admin/components/ui/input';
import { useAdmin } from '@/src/admin/context/AdminContext';
import { validateAdminEmail } from '@/src/admin/utils/adminLogic';

interface AdminAuthPageProps {
  onBackToStorefront: () => void;
}

const ADMIN_BRAND_LOGO =
  '/assets/aistudio/Gemini_Generated_Image_7eaqsr7eaqsr7eaq_d31e8b4a.jpg';
const ADMIN_STUDIO_PHOTO =
  '/src/assets/images/about_studio_douala_1796148565049.webp';

export function AdminAuthPage({ onBackToStorefront }: AdminAuthPageProps) {
  const { authMode, loginAdmin } = useAdmin();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!validateAdminEmail(email)) {
      setErrorMessage('Veuillez saisir une adresse email administrateur valide.');
      return;
    }

    if (password.length === 0) {
      setErrorMessage('Veuillez saisir votre mot de passe.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await loginAdmin({
        email: email.trim(),
        password,
      });
      if (!result.ok) {
        setErrorMessage(result.error ?? 'Email ou mot de passe incorrect.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#F8F6F2] text-[#23211E] grid grid-cols-1 lg:grid-cols-12">
      {/* Left Editorial Studio Column */}
      <aside className="hidden lg:flex lg:col-span-5 relative flex-col justify-between overflow-hidden bg-[#23211E] text-[#F8F6F2] p-12">
        <img
          src={ADMIN_STUDIO_PHOTO}
          alt="TP Barber Douala architectural interior"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#23211E]/75 via-[#23211E]/55 to-[#23211E]/90"
        />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-lg bg-[#F8F6F2] flex items-center justify-center overflow-hidden p-1">
              <img
                src={ADMIN_BRAND_LOGO}
                alt="TP Barber logo"
                referrerPolicy="no-referrer"
                className="size-full object-contain mix-blend-multiply"
              />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-white">
                TP Barber
              </p>
              <p className="text-xs text-white/70">Espace Direction · Douala</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex flex-col gap-6 max-w-md">
          <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#C5DDD0]">
            Accès Privé Studio
          </p>
          <h1 className="text-3xl xl:text-4xl font-medium tracking-[-0.025em] leading-[1.12] text-white [text-wrap:balance]">
            Gestion privée du salon et de la boutique Bonamoussadi.
          </h1>
          <p className="text-sm leading-relaxed text-white/75">
            Gérez vos rendez-vous, vos créneaux disponibles, vos commandes, vos
            stocks et vos retraits SasPay depuis un espace strictement réservé.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/15">
            <div>
              <p className="text-xs text-white/60">Studio</p>
              <p className="mt-1 text-sm font-medium text-white">
                Bonamoussadi, Douala
              </p>
            </div>
            <div>
              <p className="text-xs text-white/60">Horaires</p>
              <p className="mt-1 text-sm font-mono tabular-nums text-white">
                Mar–Sam · 09:00–20:00
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-white/65">
          <ShieldCheck className="size-4 text-[#C5DDD0]" />
          <span>Accès protégé par session HttpOnly &amp; Supabase</span>
        </div>
      </aside>

      {/* Right Login Form Column */}
      <main className="lg:col-span-7 flex flex-col justify-between px-6 py-8 sm:px-12 lg:px-16">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToStorefront}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#68635C] hover:text-[#23211E] transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="size-4" />
            <span>Retour au site</span>
          </button>

          <span className="text-xs font-mono text-[#68635C]">
            Accès restreint
          </span>
        </div>

        <div className="w-full max-w-[440px] mx-auto my-12">
          <div className="lg:hidden mb-8 flex items-center gap-3">
            <img
              src={ADMIN_BRAND_LOGO}
              alt="TP Barber"
              referrerPolicy="no-referrer"
              className="h-11 w-auto object-contain mix-blend-multiply"
            />
            <div>
              <p className="text-sm font-semibold text-[#23211E]">TP Barber</p>
              <p className="text-xs text-[#68635C]">Espace Direction</p>
            </div>
          </div>

          <div className="bg-white border border-[#E2DDD5] rounded-2xl p-7 sm:p-9 shadow-[0_12px_36px_rgba(35,33,30,0.05)]">
            <div className="mb-7">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#0D3322] mb-3">
                <Lock className="size-3.5" />
                <span>
                  {authMode === 'loading'
                    ? 'Vérification de session...'
                    : 'Connexion Administrateur'}
                </span>
              </div>
              <h2 className="text-2xl font-semibold tracking-[-0.02em] text-[#23211E] [text-wrap:balance]">
                Connectez-vous au Dashboard
              </h2>
              <p className="mt-2 text-sm text-[#68635C] leading-relaxed">
                Saisissez les identifiants administrateur enregistrés dans Supabase.
              </p>
            </div>

            {authMode === 'loading' ? (
              <div className="flex flex-col gap-4 py-6" aria-busy="true">
                <div className="h-10 rounded-lg bg-[#EFECE6] animate-pulse" />
                <div className="h-10 rounded-lg bg-[#EFECE6] animate-pulse" />
                <div className="h-11 rounded-lg bg-[#EFECE6] animate-pulse" />
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="admin-email"
                    className="block text-xs font-medium text-[#23211E]"
                  >
                    Email administrateur
                  </label>
                  <Input
                    id="admin-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="director@tpbarber.cm"
                    autoComplete="email"
                    className="h-11 bg-[#F8F6F2]/60 border-[#DCD6CC]"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="admin-password"
                    className="block text-xs font-medium text-[#23211E]"
                  >
                    Mot de passe
                  </label>
                  <div className="relative">
                    <Input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Entrez votre mot de passe"
                      autoComplete="current-password"
                      className="h-11 pr-10 bg-[#F8F6F2]/60 border-[#DCD6CC]"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Masquer' : 'Afficher'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#68635C] hover:text-[#23211E] transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                  >
                    {errorMessage}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 bg-[#14452F] hover:bg-[#0D3322] text-white font-medium text-sm mt-2"
                >
                  {submitting ? 'Connexion...' : 'Se connecter au Dashboard'}
                </Button>
              </form>
            )}
          </div>
        </div>

        <footer className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#68635C]">
          <span>TP Barber · Espace privé</span>
          <span className="font-mono">Bonamoussadi · Douala, CM</span>
        </footer>
      </main>
    </div>
  );
}
