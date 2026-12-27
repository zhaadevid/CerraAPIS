import { useEffect, useState, type CSSProperties } from 'react';
import {
  LayoutDashboard,
  Boxes,
  MessageSquareText,
  Wallet,
  KeyRound,
  BookOpen,
  User,
  ChevronDown,
  X,
} from 'lucide-react';
import type { Language, ModelsTierFilter, TabKey } from '../lib/types';
import { CERRA_LOGO_URL } from '../lib/assets';
import { deriveProfileFromEmail } from '../lib/store';
import { getCopy } from '../lib/i18n';

interface SidebarNavProps {
  activeTab: TabKey;
  modelsFilter: ModelsTierFilter;
  language: Language;
  profileName: string;
  profileEmail: string;
  profileAvatar: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectTab: (tab: TabKey) => void;
  onSelectModelsFilter: (tier: ModelsTierFilter) => void;
  onGoLanding?: () => void;
}

export function SidebarNav({
  activeTab,
  modelsFilter,
  language,
  profileName,
  profileEmail,
  profileAvatar,
  mobileOpen,
  onCloseMobile,
  onSelectTab,
  onSelectModelsFilter,
  onGoLanding,
}: SidebarNavProps) {
  const [modelsExpanded, setModelsExpanded] = useState<boolean>(false);
  const [avatarErr, setAvatarErr] = useState<boolean>(false);

  useEffect(() => {
    setAvatarErr(false);
  }, [profileAvatar]);

  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const tNav = getCopy(language).nav;
  const modelSubItems: Array<{ key: ModelsTierFilter; label: string }> = [
    { key: 'all', label: language === 'en' ? 'All Models' : 'Semua Model' },
    { key: 'top', label: language === 'en' ? 'Top Models' : 'Model Teratas' },
    { key: 'free', label: language === 'en' ? 'Free Models' : 'Model Gratis' },
  ];

  const derived = deriveProfileFromEmail(profileEmail);
  const nameWords = (profileName || derived.name).split(/\s+/).filter(Boolean);
  const initials =
    nameWords.length >= 2
      ? `${nameWords[0][0]}${nameWords[1][0]}`.toUpperCase()
      : (nameWords[0] || derived.initials).slice(0, 2).toUpperCase();

  function navItemClass(active: boolean) {
    return `group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] ${
      active
        ? 'bg-[#064734] text-[#F7F7FF] shadow-[0_8px_20px_-10px_rgba(6,71,52,0.6)]'
        : 'text-[#52605A] hover:translate-x-0.5 hover:bg-[#E6F0EC]/70 hover:text-[#064734]'
    }`;
  }

  function itemMotionProps(step: number, isMobile: boolean): {
    className: string;
    style: CSSProperties;
  } {
    if (isMobile) {
      return {
        className: 'cerra-sidebar-item-animate',
        style: {
          transitionDelay: mobileOpen ? `${70 + step * 38}ms` : '0ms',
        },
      };
    }
    return {
      className: 'cerra-sidebar-item-desktop',
      style: {
        animationDelay: `${40 + step * 34}ms`,
      },
    };
  }

  function handleNav(tab: TabKey) {
    onSelectTab(tab);
    onCloseMobile();
  }

  function handleSubModel(tier: ModelsTierFilter) {
    onSelectModelsFilter(tier);
    onCloseMobile();
  }

  function renderSidebarContent(isMobile: boolean) {
    const m0 = itemMotionProps(0, isMobile);
    const m1 = itemMotionProps(1, isMobile);
    const m2 = itemMotionProps(2, isMobile);
    const m3 = itemMotionProps(3, isMobile);
    const m4 = itemMotionProps(4, isMobile);
    const m5 = itemMotionProps(5, isMobile);
    const m6 = itemMotionProps(6, isMobile);
    const m7 = itemMotionProps(7, isMobile);

    return (
      <div className="flex h-full flex-col bg-white">
        {/* Brand header */}
        <div
          className={`flex h-16 shrink-0 items-center justify-between border-b border-[#E2E4EC]/80 px-4 ${m0.className}`}
          style={m0.style}
        >
          <button
            type="button"
            onClick={() => {
              if (onGoLanding) {
                onGoLanding();
                onCloseMobile();
              } else {
                handleNav('dashboard');
              }
            }}
            className="group flex items-center gap-2.5 text-left transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.01] active:scale-[0.97]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-black shadow-sm transition-transform duration-300 group-hover:rotate-3">
              <img
                src={CERRA_LOGO_URL}
                alt="Cerra API"
                className="h-full w-full object-cover"
              />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold leading-tight tracking-tight text-[#064734]">
                Cerra API
              </p>
              <p className="truncate text-[10px] font-medium text-[#52605A]">
                AI Gateway
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={language === 'en' ? 'Close navigation' : 'Tutup menu'}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#52605A] transition-all duration-200 hover:rotate-90 hover:bg-[#F7F7FF] hover:text-[#064734] active:scale-90 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation items */}
        <nav
          aria-label="Sidebar Navigation"
          className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
        >
          <p
            className={`px-3 pb-1.5 text-[10px] font-semibold tracking-wider text-[#52605A]/75 uppercase ${m1.className}`}
            style={m1.style}
          >
            Menu
          </p>

          <div className={m1.className} style={m1.style}>
            <button
              type="button"
              onClick={() => handleNav('dashboard')}
              className={navItemClass(activeTab === 'dashboard')}
            >
              <LayoutDashboard className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
              <span className="truncate">{tNav.dashboard}</span>
            </button>
          </div>

          {/* Nested Models Navigation — initially closed, curved SVG connectors */}
          <div className={`space-y-0.5 ${m2.className}`} style={m2.style}>
            <button
              type="button"
              aria-expanded={modelsExpanded}
              onClick={() => setModelsExpanded((v) => !v)}
              className={`group flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] ${
                activeTab === 'models'
                  ? 'bg-[#E6F0EC] text-[#064734]'
                  : 'text-[#52605A] hover:translate-x-0.5 hover:bg-[#E6F0EC]/70 hover:text-[#064734]'
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <Boxes className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
                <span className="truncate">{tNav.models}</span>
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  modelsExpanded ? 'rotate-180' : 'rotate-0'
                }`}
              />
            </button>

            {/* Smooth CSS Grid Accordion with Curved Tree Connectors */}
            <div
              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                modelsExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <div className="relative mt-0.5 space-y-0.5 pb-1 pl-9">
                  {modelSubItems.map((sub, idx) => {
                    const subActive = activeTab === 'models' && modelsFilter === sub.key;
                    const isLast = idx === modelSubItems.length - 1;
                    return (
                      <div
                        key={sub.key}
                        className="relative transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                        style={{
                          transitionDelay: modelsExpanded ? `${idx * 45}ms` : '0ms',
                          opacity: modelsExpanded ? 1 : 0,
                          transform: modelsExpanded ? 'translateX(0)' : 'translateX(-6px)',
                        }}
                      >
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 38"
                          fill="none"
                          className="pointer-events-none absolute -left-5 top-0 h-[38px] w-5 overflow-visible"
                        >
                          {!isLast && (
                            <path
                              d="M4 0 L4 38"
                              stroke="#CBD5D0"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                            />
                          )}
                          <path
                            d="M4 0 L4 10 Q4 19 13 19 L22 19"
                            stroke={subActive ? '#064734' : '#CBD5D0'}
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            fill="none"
                            className="transition-colors duration-200"
                          />
                        </svg>
                        <button
                          type="button"
                          onClick={() => handleSubModel(sub.key)}
                          className={`flex h-9 w-full items-center rounded-xl px-3 text-[13px] font-medium transition-all duration-200 active:scale-[0.98] ${
                            subActive
                              ? 'bg-[#064734] text-[#F7F7FF] shadow-[0_4px_12px_-6px_rgba(6,71,52,0.55)]'
                              : 'text-[#52605A] hover:translate-x-0.5 hover:bg-[#E6F0EC]/70 hover:text-[#064734]'
                          }`}
                        >
                          <span className="truncate">{sub.label}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className={m3.className} style={m3.style}>
            <button
              type="button"
              onClick={() => handleNav('chat')}
              className={navItemClass(activeTab === 'chat')}
            >
              <MessageSquareText className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
              <span className="truncate">Cerra AI</span>
            </button>
          </div>

          <div className={m4.className} style={m4.style}>
            <button
              type="button"
              onClick={() => handleNav('topup')}
              className={navItemClass(activeTab === 'topup')}
            >
              <Wallet className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
              <span className="truncate">{tNav.topup}</span>
            </button>
          </div>

          <p
            className={`px-3 pt-4 pb-1.5 text-[10px] font-semibold tracking-wider text-[#52605A]/75 uppercase ${m4.className}`}
            style={m4.style}
          >
            {language === 'en' ? 'Developer' : 'Pengembang'}
          </p>

          <div className={m5.className} style={m5.style}>
            <button
              type="button"
              onClick={() => handleNav('apikeys')}
              className={navItemClass(activeTab === 'apikeys')}
            >
              <KeyRound className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
              <span className="truncate">{language === 'en' ? 'API Keys' : 'Kunci API'}</span>
            </button>
          </div>

          <div className={m6.className} style={m6.style}>
            <button
              type="button"
              onClick={() => handleNav('docs')}
              className={navItemClass(activeTab === 'docs')}
            >
              <BookOpen className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
              <span className="truncate">{language === 'en' ? 'Documentation' : 'Dokumentasi'}</span>
            </button>
          </div>

          <div className={m7.className} style={m7.style}>
            <button
              type="button"
              onClick={() => handleNav('profile')}
              className={navItemClass(activeTab === 'profile')}
            >
              <User className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
              <span className="truncate">{tNav.profile}</span>
            </button>
          </div>
        </nav>

        {/* Bottom Profile Summary (transparent background, boxed wallet card removed) */}
        <div
          className={`shrink-0 bg-transparent p-3 ${
            isMobile ? m7.className : 'cerra-sidebar-footer-desktop'
          }`}
          style={isMobile ? m7.style : undefined}
        >
          <button
            type="button"
            onClick={() => handleNav('profile')}
            className="flex w-full items-center gap-2.5 rounded-xl bg-transparent px-2 py-1.5 text-left transition-all duration-200 hover:bg-transparent active:scale-[0.98]"
          >
            <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-[#E2E4EC] bg-[#064734]">
              {!avatarErr && profileAvatar ? (
                <img
                  src={profileAvatar}
                  alt={profileName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarErr(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-[11px] font-semibold text-[#F7F7FF]">
                  {initials || 'CA'}
                </span>
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#0D1F18]">{profileName}</p>
              <p className="truncate text-[10px] text-[#52605A]">{profileEmail}</p>
            </div>
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="cerra-sidebar-desktop-in fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-[#E2E4EC]/80 bg-white lg:flex lg:flex-col">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile / Tablet Slide-In Drawer */}
      <div
        className={`fixed inset-0 z-50 transition-[visibility] duration-300 lg:hidden ${
          mobileOpen ? 'visible cerra-sidebar-open' : 'invisible pointer-events-none'
        }`}
        aria-hidden={!mobileOpen}
      >
        <div
          onClick={onCloseMobile}
          className={`absolute inset-0 bg-[#031B13]/45 transition-all duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            mobileOpen ? 'opacity-100 backdrop-blur-[3px]' : 'opacity-0 backdrop-blur-0'
          }`}
        />
        <aside
          className={`absolute inset-y-0 left-0 w-[272px] max-w-[84vw] border-r border-[#E2E4EC] bg-white shadow-[16px_0_48px_-12px_rgba(3,27,19,0.32)] transition-[transform,opacity] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            mobileOpen ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-90'
          }`}
        >
          {renderSidebarContent(true)}
        </aside>
      </div>
    </>
  );
}
