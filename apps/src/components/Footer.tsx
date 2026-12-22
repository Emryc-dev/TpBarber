import { STUDIO_INFO } from '../data/catalog';
import { AppRoute } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { BrandMark } from './BrandMark';

interface FooterProps {
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { t } = useLanguage();

  return (
    <footer className="relative z-10 bg-[#EFECE6] border-t border-[#23211E]/10 text-[#23211E]">
      <div className="max-w-[1360px] mx-auto px-6 lg:px-10 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#23211E]/10">
          {/* Brand Column */}
          <div className="md:col-span-5">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/', 'top');
              }}
              className="inline-block focus-visible:outline-2 focus-visible:outline-[#14452F] rounded-lg"
            >
              <BrandMark size="md" />
            </a>
            <p className="mt-4 text-[14.5px] leading-[1.6] text-[#68635C] max-w-sm">
              {t.footer.tagline}
            </p>
          </div>

          {/* Studio Location & Hours */}
          <div className="md:col-span-4 space-y-2.5 text-[14px]">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#68635C]">
              {t.footer.studioTitle}
            </p>
            <p className="text-[#23211E] font-medium">{t.studio.district}</p>
            <p className="text-[#68635C] font-mono tabular-nums text-[13.5px]">
              {t.studio.hours}
            </p>
            <p className="text-[#23211E] font-mono tabular-nums text-[13.5px]">
              {STUDIO_INFO.phone}
            </p>
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-3">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#68635C] mb-3">
              {t.footer.navTitle}
            </p>
            <ul className="space-y-2 text-[14px]">
              <li>
                <a
                  href="/#about"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/', 'about');
                  }}
                  className="text-[#23211E] hover:text-[#14452F] transition-colors"
                >
                  {t.footer.about}
                </a>
              </li>
              <li>
                <a
                  href="/#services"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/', 'services');
                  }}
                  className="text-[#23211E] hover:text-[#14452F] transition-colors"
                >
                  {t.footer.services}
                </a>
              </li>
              <li>
                <a
                  href="/#book"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/', 'book');
                  }}
                  className="text-[#23211E] hover:text-[#14452F] transition-colors"
                >
                  {t.footer.book}
                </a>
              </li>
              <li>
                <a
                  href="/store"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/store');
                  }}
                  className="text-[#23211E] hover:text-[#14452F] transition-colors font-medium"
                >
                  {t.footer.store}
                </a>
              </li>
              <li>
                <a
                  href="/#loyalty"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/', 'loyalty');
                  }}
                  className="text-[#23211E] hover:text-[#14452F] transition-colors"
                >
                  {t.footer.loyalty}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#68635C]">
          <p>{t.footer.rights(new Date().getFullYear())}</p>
          <p className="font-mono tabular-nums">{t.studio.locationShort}</p>
        </div>
      </div>
    </footer>
  );
}
