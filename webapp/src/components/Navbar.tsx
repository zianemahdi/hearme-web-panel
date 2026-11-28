import React from 'react';
import { Smartphone, LogOut, FileText, Gem } from 'lucide-react';
import { Device, AuthMode } from '../types';
import { HearMeLogo } from './HearMeLogo';
import { useI18n, LanguageSwitcher, LanguageSelect } from '../i18n';

interface NavbarProps {
  device: Device;
  authMode: AuthMode;
  isOnline: boolean;
  theme: 'dark' | 'light';
  onOpenPrivacy: () => void;
  onLogout: () => void;
  customLogoUrl?: string;
  /** Abonné HearMe Plus (ou fondateur), une fois Plus lancé. */
  plusBadge?: boolean;
  /** Propriétaire de HearMe seulement : ouvre « Offrir Plus ». */
  onOpenGiftPlus?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  device,
  authMode,
  isOnline,
  theme,
  onOpenPrivacy,
  onLogout,
  customLogoUrl,
  plusBadge = false,
  onOpenGiftPlus
}) => {
  const isDark = theme === 'dark';
  const { t } = useI18n();

  return (
    <header
      id="hearme-navbar"
      className={`sticky top-0 z-30 border-b backdrop-blur-2xl transition-colors duration-300 ${
        isDark
          ? 'border-white/[0.08] bg-[#050508]/85 text-white'
          : 'border-slate-200/80 bg-white/90 text-slate-900 shadow-xs'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        {/* Left: Brand Logo & Status matching Wix site */}
        <div className="flex items-center gap-4 min-w-0">
          <div className="flex items-center gap-3 group min-w-0">
            {customLogoUrl ? (
              <img src={customLogoUrl} alt="HearMe Logo" className="h-8 object-contain" />
            ) : (
              <HearMeLogo
                variant="horizontal"
                size="sm"
                theme={isDark ? 'white' : 'dark'}
                animatedLight={true}
                showSubtitle={false}
              />
            )}
            <span
              className={`hidden sm:inline-flex items-center gap-1 text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full border transition ${
                isDark
                  ? 'bg-white/[0.06] text-slate-300 border-white/[0.1] group-hover:border-purple-500/40'
                  : 'bg-slate-100 text-slate-700 border-slate-200 group-hover:border-purple-400'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              {t('nav.live')}
            </span>
          </div>

          {/* Nav links */}
          <nav
            className={`hidden lg:flex items-center gap-1 border-l pl-4 text-xs ${
              isDark ? 'border-white/[0.08]' : 'border-slate-200'
            }`}
          >
            <button
              onClick={onOpenPrivacy}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                isDark
                  ? 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {t('nav.privacy')}
            </button>
          </nav>
        </div>

        {/* Center: Device Pill */}
        <div
          className={`hidden md:flex items-center gap-2.5 px-3 sm:px-4 py-1.5 rounded-xl border shadow-inner transition-colors ${
            isDark
              ? 'bg-black/60 border-white/[0.08]'
              : 'bg-slate-100 border-slate-200/80'
          }`}
        >
          <Smartphone className="w-4 h-4 text-purple-500 shrink-0" />
          <div className="min-w-0 max-w-[110px] sm:max-w-[180px] md:max-w-[240px]">
            <div
              className={`font-bold text-xs truncate ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              {device.name}
            </div>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${
              isOnline
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                : 'bg-slate-500/15 text-slate-400 border-slate-500/30'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-400 animate-ping' : 'bg-slate-400'}`} />
            <span className="tracking-wide uppercase font-bold text-[9px]">{isOnline ? t('common.online') : t('common.offline')}</span>
          </span>
          {plusBadge && (
            <span
              title={t('plus.badgeTitle')}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide border shrink-0 bg-purple-500/15 text-purple-300 border-purple-500/30"
            >
              <Gem className="w-3 h-3" aria-hidden="true" />
              {t('plus.badge')}
            </span>
          )}
        </div>

        {/* Right: Quick Action Toolbar */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Un seul choix de langue à la fois : boutons sur grand écran, menu sur téléphone.
              (Le « hidden » est sur un conteneur : sur le sélecteur lui-même, son
              « inline-flex » l'emportait et les deux s'affichaient sur téléphone.) */}
          <div className="hidden sm:block">
            <LanguageSwitcher />
          </div>
          <LanguageSelect className="sm:hidden" />
          {onOpenGiftPlus && (
            <button
              id="btn-nav-gift-plus"
              onClick={onOpenGiftPlus}
              className="inline-flex items-center gap-1.5 p-2 sm:px-3 rounded-xl border text-xs font-semibold transition cursor-pointer bg-purple-500/15 hover:bg-purple-500/25 text-purple-200 border-purple-500/30"
              title="Offrir Plus"
              aria-label="Offrir Plus"
            >
              <Gem className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Offrir Plus</span>
            </button>
          )}
          {/* Privacy Policy */}
          <button
            id="btn-nav-privacy"
            onClick={onOpenPrivacy}
            className={`p-2 rounded-xl border text-xs transition cursor-pointer ${
              isDark
                ? 'bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white border-white/[0.08]'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border-slate-200'
            }`}
            title={t('common.privacyPolicy')}
            aria-label={t('common.privacyPolicy')}
          >
            <FileText className="w-4 h-4" />
          </button>

          {/* Logout */}
          <button
            id="btn-nav-logout"
            onClick={onLogout}
            className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 border border-rose-500/20 text-xs transition cursor-pointer"
            title={t('nav.logout')}
            aria-label={t('nav.logout')}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
