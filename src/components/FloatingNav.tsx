import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Boxes,
  MessageSquareText,
  Wallet,
  UserRound,
} from 'lucide-react';
import type { Language, TabKey } from '../lib/types';
import { getCopy } from '../lib/i18n';

interface FloatingNavProps {
  activeTab: TabKey;
  language: Language;
  onChange: (tab: TabKey) => void;
}

type NavTabKey = Exclude<TabKey, 'docs' | 'apikeys'>;

const ITEMS: { key: NavTabKey; icon: typeof LayoutDashboard }[] = [
  { key: 'dashboard', icon: LayoutDashboard },
  { key: 'models', icon: Boxes },
  { key: 'chat', icon: MessageSquareText },
  { key: 'topup', icon: Wallet },
  { key: 'profile', icon: UserRound },
];

function isTextInputElement(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName.toLowerCase();
  if (tag === 'textarea' || tag === 'select') return true;
  if (tag === 'input') {
    const type = (el as HTMLInputElement).type.toLowerCase();
    return !['button', 'submit', 'checkbox', 'radio', 'range', 'color', 'file'].includes(type);
  }
  return el.isContentEditable;
}

export function FloatingNav({ activeTab, language, onChange }: FloatingNavProps) {
  const t = getCopy(language).nav;
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const navRef = useRef<HTMLElement>(null);
  const btnRefs = useRef<Partial<Record<TabKey, HTMLButtonElement | null>>>({});
  const [pillStyle, setPillStyle] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  // Measure active tab position so the green pill glides smoothly across tabs
  const updatePill = () => {
    const activeBtn = btnRefs.current[activeTab];
    const navEl = navRef.current;
    if (!activeBtn || !navEl) return;
    setPillStyle({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true,
    });
  };

  useLayoutEffect(() => {
    updatePill();
    const raf = requestAnimationFrame(updatePill);
    return () => cancelAnimationFrame(raf);
  }, [activeTab, language]);

  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl) return;

    const handleResize = () => updatePill();
    window.addEventListener('resize', handleResize);

    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => updatePill()) : null;
    ro?.observe(navEl);

    return () => {
      window.removeEventListener('resize', handleResize);
      ro?.disconnect();
    };
  }, [activeTab, language]);

  useEffect(() => {
    const baseHeight = window.innerHeight;

    const checkViewport = () => {
      const vv = window.visualViewport;
      if (vv) {
        const shrunk = vv.height < baseHeight * 0.78 || window.innerHeight - vv.height > 140;
        if (shrunk) {
          setKeyboardOpen(true);
          return;
        }
      }
      if (!isTextInputElement(document.activeElement)) {
        setKeyboardOpen(false);
      }
    };

    const handleFocusIn = (e: FocusEvent) => {
      if (isTextInputElement(e.target)) {
        const isTouchOrNarrow = window.innerWidth < 1024 || 'ontouchstart' in window;
        if (isTouchOrNarrow) {
          setKeyboardOpen(true);
        }
      }
    };

    const handleFocusOut = () => {
      window.setTimeout(() => {
        if (!isTextInputElement(document.activeElement)) {
          checkViewport();
        }
      }, 120);
    };

    window.visualViewport?.addEventListener('resize', checkViewport);
    window.addEventListener('resize', checkViewport);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);

    return () => {
      window.visualViewport?.removeEventListener('resize', checkViewport);
      window.removeEventListener('resize', checkViewport);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
    };
  }, []);

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:bottom-5 ${
        keyboardOpen ? 'translate-y-28 opacity-0' : 'translate-y-0 opacity-100'
      }`}
      aria-hidden={keyboardOpen}
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <nav
        ref={navRef}
        aria-label="Primary Navigation"
        className={`${
          keyboardOpen ? 'pointer-events-none' : 'pointer-events-auto'
        } relative flex w-full max-w-[460px] items-center justify-between gap-1.5 rounded-full border border-[#064734]/12 bg-white/94 p-2 shadow-[0_12px_36px_-10px_rgba(6,71,52,0.24),0_4px_12px_-4px_rgba(13,31,24,0.08)] backdrop-blur-xl sm:max-w-[580px]`}
      >
        {/* Sliding Green Pill Indicator */}
        {pillStyle.ready && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2 bottom-2 left-0 rounded-full bg-[#064734] shadow-[0_6px_16px_-3px_rgba(6,71,52,0.45)]"
            style={{
              transform: `translate3d(${pillStyle.left}px, 0, 0)`,
              width: `${pillStyle.width}px`,
              transition:
                'transform 360ms cubic-bezier(0.32, 1.22, 0.45, 1), width 300ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        )}

        {ITEMS.map(({ key, icon: Icon }) => {
          const isActive = activeTab === key;
          const label = t[key];
          return (
            <button
              key={key}
              ref={(el) => {
                btnRefs.current[key] = el;
              }}
              type="button"
              tabIndex={keyboardOpen ? -1 : 0}
              onClick={() => onChange(key)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative z-10 flex min-h-[50px] items-center justify-center gap-2 rounded-full px-4 text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-200 active:scale-95 sm:px-5 sm:text-[13px] ${
                isActive
                  ? 'text-[#F7F7FF]'
                  : 'text-[#52605A] hover:text-[#064734]'
              }`}
            >
              <Icon
                className={`h-[18px] w-[18px] shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.32,1.25,0.45,1)] ${
                  isActive ? 'scale-105' : 'scale-100'
                }`}
                strokeWidth={isActive ? 2.1 : 1.75}
              />
              <span
                className={`transition-opacity duration-200 ${
                  isActive ? 'inline opacity-100' : 'hidden sm:inline sm:opacity-100'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
