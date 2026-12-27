import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Menu, Wallet } from 'lucide-react';
import type {
  CerraModel,
  CerraState,
  ChatConversation,
  DepositRecord,
  Language,
  ModelsTierFilter,
  TabKey,
  ThemeMode,
  WalletSnapshot,
} from './lib/types';
import {
  createInitialState,
  deriveProfileFromEmail,
  estimateTokensFromBalance,
  formatIDR,
  getTodayDateKey,
  syncDailySpendWindow,
} from './lib/store';
import {
  TELEGRAM_BONUS_TOKENS_LIMIT,
  UNVERIFIED_FREE_TOKENS_LIMIT,
  VERIFIED_FREE_TOKENS_LIMIT,
} from './lib/constants';
import { ScreenSkeleton } from './components/ScreenSkeleton';
import { LandingPage } from './components/LandingPage';
import type { AuthSuccessPayload } from './components/AuthPage';
import type { LegalPageType } from './components/LegalPage';
import { isAdminSsoCallbackContext, setUserClerkOwner } from './lib/clerkSso';

const isClerkEnabled =
  typeof import.meta.env.VITE_CLERK_PUBLISHABLE_KEY === 'string' &&
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY.trim().length > 0;

const SidebarNav = lazy(() =>
  import('./components/SidebarNav').then((m) => ({ default: m.SidebarNav }))
);
const DashboardView = lazy(() =>
  import('./components/DashboardView').then((m) => ({ default: m.DashboardView }))
);
const AuthPage = lazy(() =>
  import('./components/AuthPage').then((m) => ({ default: m.AuthPage }))
);
const ClerkAutoSessionSync = lazy(() =>
  import('./components/AuthPage').then((m) => ({ default: m.ClerkAutoSessionSync }))
);
const ClerkSignOutListener = lazy(() =>
  import('./components/AuthPage').then((m) => ({ default: m.ClerkSignOutListener }))
);
const ModelsView = lazy(() =>
  import('./components/ModelsView').then((m) => ({ default: m.ModelsView }))
);
const CerraAIView = lazy(() =>
  import('./components/CerraAIView').then((m) => ({ default: m.CerraAIView }))
);
const TopupView = lazy(() =>
  import('./components/TopupView').then((m) => ({ default: m.TopupView }))
);
const ProfileView = lazy(() =>
  import('./components/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const DocsView = lazy(() =>
  import('./components/DocsView').then((m) => ({ default: m.DocsView }))
);
const ApiKeysView = lazy(() =>
  import('./components/ApiKeysView').then((m) => ({ default: m.ApiKeysView }))
);
const ResetPasswordPage = lazy(() =>
  import('./components/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);
const LegalPage = lazy(() =>
  import('./components/LegalPage').then((m) => ({ default: m.LegalPage }))
);
const NotFoundPage = lazy(() =>
  import('./components/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
const AdminDashboardView = lazy(() =>
  import('./components/AdminDashboardView').then((m) => ({ default: m.AdminDashboardView }))
);

const TAB_ORDER: TabKey[] = ['dashboard', 'models', 'chat', 'topup', 'profile'];
const RESET_SLUG_PATH_RE = /^\/([A-Za-z0-9_-]{20})\/?$/;

function isAdminPortalLocation(): boolean {
  try {
    const path = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
    if (path === '/role/admin') return true;
    if (isAdminSsoCallbackContext()) return true;
  } catch {
    // Ignore URL errors
  }
  return false;
}

function isUserSsoCallbackPath(): boolean {
  try {
    if (!isClerkEnabled) return false;
    const path = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
    return path === '/sso-callback' && !isAdminPortalLocation();
  } catch {
    return false;
  }
}

const TAB_PATHS: Record<TabKey, string> = {
  dashboard: '/dashboard',
  models: '/models',
  chat: '/chat',
  topup: '/topup',
  profile: '/profile',
  docs: '/docs',
  apikeys: '/apikeys',
};

function pathToTabKey(pathname: string): TabKey | null {
  const clean = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (clean === '/dashboard') return 'dashboard';
  if (clean === '/models') return 'models';
  if (clean === '/chat') return 'chat';
  if (clean === '/topup') return 'topup';
  if (clean === '/profile') return 'profile';
  if (clean === '/docs') return 'docs';
  if (clean === '/apikeys') return 'apikeys';
  return null;
}

function isKnownPathname(pathname: string): boolean {
  const clean = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  return (
    clean === '/' ||
    clean === '/login' ||
    clean === '/forgot-password' ||
    clean === '/signup' ||
    clean === '/register' ||
    clean === '/terms' ||
    clean === '/privacy' ||
    clean === '/role/admin' ||
    clean === '/sso-callback' ||
    pathToTabKey(clean) !== null ||
    RESET_SLUG_PATH_RE.test(pathname)
  );
}

interface ResetFlowState {
  token: string;
  email: string;
  loading?: boolean;
  invalidError?: string;
}

function readInitialResetSlug(): string | null {
  try {
    const pathMatch = window.location.pathname.match(RESET_SLUG_PATH_RE);
    if (pathMatch?.[1]) return pathMatch[1];
    const params = new URLSearchParams(window.location.search);
    const paramToken = params.get('reset_token');
    if (paramToken && /^[A-Za-z0-9_-]{20}$/.test(paramToken)) return paramToken;
  } catch {
    // Ignore invalid URL
  }
  return null;
}

type AppView = 'landing' | 'auth' | 'app' | 'terms' | 'privacy';

function readInitialView(isAuthenticated: boolean): {
  view: AppView;
  authMode: 'login' | 'signup' | 'forgot';
  tab: TabKey;
} {
  try {
    const cleanPath = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
    const hash = window.location.hash.replace('#', '').toLowerCase();

    // Upgrade legacy hash URLs to standalone paths
    if (cleanPath === '/' && (hash === 'login' || hash === 'auth')) {
      window.history.replaceState({}, '', '/login');
      return { view: isAuthenticated ? 'app' : 'auth', authMode: 'login', tab: 'dashboard' };
    }
    if (cleanPath === '/' && (hash === 'signup' || hash === 'register')) {
      window.history.replaceState({}, '', '/signup');
      return { view: isAuthenticated ? 'app' : 'auth', authMode: 'signup', tab: 'dashboard' };
    }
    if (cleanPath === '/' && (hash === 'dashboard' || hash === 'app')) {
      window.history.replaceState({}, '', isAuthenticated ? '/dashboard' : '/login');
      return { view: isAuthenticated ? 'app' : 'auth', authMode: 'login', tab: 'dashboard' };
    }

    if (isClerkEnabled && cleanPath === '/sso-callback') {
      return { view: 'auth', authMode: 'login', tab: 'dashboard' };
    }
    if (cleanPath === '/terms' || hash === 'terms') {
      return { view: 'terms', authMode: 'login', tab: 'dashboard' };
    }
    if (cleanPath === '/privacy' || hash === 'privacy') {
      return { view: 'privacy', authMode: 'login', tab: 'dashboard' };
    }
    if (cleanPath === '/signup' || cleanPath === '/register') {
      if (isAuthenticated) {
        window.history.replaceState({}, '', '/dashboard');
        return { view: 'app', authMode: 'signup', tab: 'dashboard' };
      }
      return { view: 'auth', authMode: 'signup', tab: 'dashboard' };
    }
    if (cleanPath === '/forgot-password') {
      if (isAuthenticated) {
        window.history.replaceState({}, '', '/dashboard');
        return { view: 'app', authMode: 'login', tab: 'dashboard' };
      }
      return { view: 'auth', authMode: 'forgot', tab: 'dashboard' };
    }
    if (cleanPath === '/login') {
      if (isAuthenticated) {
        window.history.replaceState({}, '', '/dashboard');
        return { view: 'app', authMode: 'login', tab: 'dashboard' };
      }
      return { view: 'auth', authMode: 'login', tab: 'dashboard' };
    }
    const matchedTab = pathToTabKey(cleanPath);
    if (matchedTab) {
      if (!isAuthenticated) {
        return { view: 'auth', authMode: 'login', tab: matchedTab };
      }
      return { view: 'app', authMode: 'login', tab: matchedTab };
    }
  } catch {
    // Fallback to landing
  }
  return { view: 'landing', authMode: 'login', tab: 'dashboard' };
}

export default function App() {
  const [state, setState] = useState<CerraState>(() => createInitialState());
  const [initialRoute] = useState(() => readInitialView(false));
  const [appView, setAppView] = useState<AppView>(initialRoute.view);
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'forgot'>(initialRoute.authMode);
  const [activeTab, setActiveTab] = useState<TabKey>(initialRoute.tab);
  const [modelsFilter, setModelsFilter] = useState<ModelsTierFilter>('all');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [pageDir, setPageDir] = useState<'left' | 'right' | 'up'>('up');
  const [topupInitialTab, setTopupInitialTab] = useState<'summary' | 'add'>('summary');
  const [focusModel, setFocusModel] = useState<string | null>(null);
  const [clerkSignOutPending, setClerkSignOutPending] = useState(false);
  const [ssoCallbackPending, setSsoCallbackPending] = useState<boolean>(() => isUserSsoCallbackPath());
  const [serverSessionChecked, setServerSessionChecked] = useState(false);
  const [serverSessionValid, setServerSessionValid] = useState(false);
  const stateAuthenticatedRef = useRef(Boolean(state.authenticated));
  stateAuthenticatedRef.current = Boolean(state.authenticated);
  const [notFoundPath, setNotFoundPath] = useState<string | null>(() => {
    try {
      const path = window.location.pathname;
      return isKnownPathname(path) ? null : path;
    } catch {
      return null;
    }
  });
  const [resetFlow, setResetFlow] = useState<ResetFlowState | null>(() => {
    const slug = readInitialResetSlug();
    if (!slug) return null;
    return { token: slug, email: '', loading: true };
  });

  const handleSessionExpired = useCallback(() => {
    setServerSessionChecked(true);
    setServerSessionValid(false);
    setState((prev) => ({
      ...createInitialState('', {
        language: prev.profile.language,
        theme: prev.profile.theme,
      }),
      authenticated: false,
      loggedOut: false,
    }));
    setFocusModel(null);
    setAppView((curr) => (curr === 'landing' || curr === 'terms' || curr === 'privacy' ? curr : 'auth'));
    setAuthMode('login');
    try {
      const cur = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
      if (pathToTabKey(cur)) {
        window.history.replaceState(null, '', '/login');
      }
    } catch {
      // Ignore history restriction
    }
  }, []);

  const handleChildSessionExpired = useCallback(() => {
    setServerSessionValid(false);
    if (!isClerkEnabled) {
      handleSessionExpired();
    }
  }, [handleSessionExpired]);

  const fetchServerConversations = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await fetch('/api/conversations', {
        credentials: 'include',
        cache: 'no-store',
        signal,
      });
      if (res.status === 401) {
        if (!isClerkEnabled && stateAuthenticatedRef.current) {
          handleSessionExpired();
        }
        return;
      }
      if (!res.ok) return;
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        items?: ChatConversation[];
      } | null;
      if (json?.ok && Array.isArray(json.items)) {
        setState((prev) => ({
          ...prev,
          conversations: json.items!,
        }));
      }
    } catch {
      // Ignore aborted/offline fetch
    }
  }, [handleSessionExpired]);

  // Verify server session cookie & preferences on initial load — never re-fires mid-login
  useEffect(() => {
    if (ssoCallbackPending || isAdminPortalLocation()) {
      setServerSessionChecked(true);
      setServerSessionValid(false);
      return;
    }
    if (state.loggedOut) {
      setServerSessionChecked(true);
      setServerSessionValid(false);
      return;
    }
    let active = true;
    const abortCtrl = new AbortController();
    const timeoutId = window.setTimeout(() => abortCtrl.abort(), 6000);
    fetch('/api/auth/me', {
      credentials: 'include',
      cache: 'no-store',
      signal: abortCtrl.signal,
    })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as {
          ok?: boolean;
          authenticated?: boolean;
          preferences?: {
            language?: Language;
            theme?: ThemeMode;
          };
          user?: {
            email?: string;
            name?: string;
            username?: string;
            language?: Language;
            theme?: ThemeMode;
            avatarUrl?: string;
            passwordUpdatedAt?: string;
          } | null;
          sessions?: CerraState['sessions'];
          loginActivities?: CerraState['loginActivities'];
        };
      })
      .then((json) => {
        if (!active) return;
        setServerSessionChecked(true);

        const prefLang: Language | undefined =
          json?.user?.language === 'en' || json?.user?.language === 'id'
            ? json.user.language
            : json?.preferences?.language === 'en' || json?.preferences?.language === 'id'
            ? json.preferences.language
            : undefined;
        const prefTheme: ThemeMode | undefined =
          json?.user?.theme === 'dark' || json?.user?.theme === 'light'
            ? json.user.theme
            : json?.preferences?.theme === 'dark' || json?.preferences?.theme === 'light'
            ? json.preferences.theme
            : undefined;

        if (!json?.authenticated || !json.user?.email) {
          setServerSessionValid(false);
          if (prefLang || prefTheme) {
            setState((prev) => ({
              ...prev,
              profile: {
                ...prev.profile,
                language: prefLang ?? prev.profile.language,
                theme: prefTheme ?? prev.profile.theme,
              },
            }));
          }
          if (!isClerkEnabled && stateAuthenticatedRef.current) {
            handleSessionExpired();
          } else if (!isClerkEnabled) {
            const cleanPath = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
            if (pathToTabKey(cleanPath)) {
              try {
                window.history.replaceState(null, '', '/login');
              } catch {
                // Ignore history restriction
              }
              setAppView('auth');
              setAuthMode('login');
            }
          }
          return;
        }

        setServerSessionValid(true);
        const cleanEmail = json.user.email.trim().toLowerCase();
        const derived = deriveProfileFromEmail(cleanEmail);
        setState((prev) => {
          if (prev.loggedOut) return prev;
          const base =
            prev.authenticated && prev.profile.email?.toLowerCase() === cleanEmail
              ? prev
              : createInitialState(cleanEmail, {
                  language: prefLang ?? prev.profile.language,
                  theme: prefTheme ?? prev.profile.theme,
                });
          return {
            ...base,
            authenticated: true,
            loggedOut: false,
            sessions: Array.isArray(json.sessions) ? json.sessions : base.sessions,
            loginActivities: Array.isArray(json.loginActivities)
              ? json.loginActivities
              : base.loginActivities,
            profile: {
              ...base.profile,
              email: cleanEmail,
              name: json.user?.name?.trim() || base.profile.name || derived.name,
              username: json.user?.username?.trim() || base.profile.username || derived.username,
              language: prefLang ?? base.profile.language,
              theme: prefTheme ?? base.profile.theme,
              avatarUrl: json.user?.avatarUrl ?? base.profile.avatarUrl,
              passwordUpdatedAt: json.user?.passwordUpdatedAt || base.profile.passwordUpdatedAt,
            },
          };
        });
        void fetchServerConversations(abortCtrl.signal);

        const cleanPath = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
        if (
          cleanPath === '/login' ||
          cleanPath === '/forgot-password' ||
          cleanPath === '/signup' ||
          cleanPath === '/register' ||
          cleanPath === '/sso-callback'
        ) {
          window.history.replaceState({}, '', '/dashboard');
          setAppView('app');
          setActiveTab('dashboard');
        } else {
          const matchedTab = pathToTabKey(cleanPath);
          if (matchedTab) {
            setAppView('app');
            setActiveTab(matchedTab);
          }
        }
      })
      .catch(() => {
        if (active) setServerSessionChecked(true);
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
      });
    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      abortCtrl.abort();
    };
  }, [state.loggedOut, ssoCallbackPending, handleSessionExpired, fetchServerConversations]);

  useEffect(() => {
    const mode: ThemeMode = state.profile.theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = mode;
  }, [state.profile.theme]);

  // Automatically roll the 30-day chart forward every day (midnight rollover & tab refocus)
  useEffect(() => {
    const syncTodayBucket = () => {
      const todayKey = getTodayDateKey();
      setState((prev) => {
        const lastKey = prev.dailySpend[prev.dailySpend.length - 1]?.date;
        if (lastKey === todayKey && prev.dailySpend.length === 30) {
          return prev;
        }
        return {
          ...prev,
          dailySpend: syncDailySpendWindow(prev.dailySpend, new Date()),
        };
      });
    };

    const interval = window.setInterval(syncTodayBucket, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncTodayBucket();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    const verifySlug = (slug: string) => {
      let active = true;
      setResetFlow({ token: slug, email: '', loading: true });
      fetch('/api/auth/reset-slug/verify', {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: slug }),
      })
        .then(async (res) => {
          const json = (await res.json().catch(() => ({}))) as {
            ok?: boolean;
            email?: string;
            error?: string;
          };
          if (!active) return;
          if (!res.ok || !json.ok || !json.email) {
            setResetFlow({
              token: slug,
              email: '',
              loading: false,
              invalidError:
                json.error ||
                (state.profile.language === 'id'
                  ? 'Tautan reset kata sandi tidak valid atau sudah digunakan.'
                  : 'Password reset link is invalid or has already been used.'),
            });
            return;
          }
          setResetFlow({
            token: slug,
            email: json.email,
            loading: false,
          });
        })
        .catch(() => {
          if (!active) return;
          setResetFlow({
            token: slug,
            email: '',
            loading: false,
            invalidError:
              state.profile.language === 'id'
                ? 'Gagal memverifikasi tautan reset kata sandi.'
                : 'Failed to verify password reset link.',
          });
        });
      return () => {
        active = false;
      };
    };

    const initialSlug = readInitialResetSlug();
    const cancelInitial = initialSlug ? verifySlug(initialSlug) : undefined;

    const onPopState = () => {
      const currentPath = window.location.pathname;
      const lowerPath = currentPath.toLowerCase();
      const slug = readInitialResetSlug();
      if (slug) {
        setNotFoundPath(null);
        verifySlug(slug);
      } else {
        setResetFlow(null);
        setNotFoundPath(isKnownPathname(currentPath) ? null : currentPath);
        const cleanLower = lowerPath.replace(/\/+$/, '') || '/';
        if (cleanLower === '/terms') {
          setAppView('terms');
        } else if (cleanLower === '/privacy') {
          setAppView('privacy');
        } else if (cleanLower === '/signup' || cleanLower === '/register') {
          if (state.authenticated) {
            setAppView('app');
            setActiveTab('dashboard');
          } else {
            setAuthMode('signup');
            setAppView('auth');
          }
        } else if (cleanLower === '/forgot-password') {
          if (state.authenticated) {
            setAppView('app');
            setActiveTab('dashboard');
          } else {
            setAuthMode('forgot');
            setAppView('auth');
          }
        } else if (cleanLower === '/login') {
          if (state.authenticated) {
            setAppView('app');
            setActiveTab('dashboard');
          } else {
            setAuthMode('login');
            setAppView('auth');
          }
        } else {
          const matchedTab = pathToTabKey(cleanLower);
          if (matchedTab) {
            if (state.authenticated) {
              setAppView('app');
              setActiveTab(matchedTab);
            } else {
              setAuthMode('login');
              setAppView('auth');
            }
          } else {
            setAppView('landing');
          }
        }
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      cancelInitial?.();
      window.removeEventListener('popstate', onPopState);
    };
  }, [state.profile.language, state.authenticated]);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '').toLowerCase();
      if (hash === 'terms') {
        navigateView('terms');
      } else if (hash === 'privacy') {
        navigateView('privacy');
      } else if (hash === 'signup' || hash === 'register') {
        navigateView(state.authenticated ? 'app' : 'auth', state.authenticated ? 'dashboard' : undefined, 'signup');
      } else if (hash === 'login' || hash === 'auth') {
        navigateView(state.authenticated ? 'app' : 'auth', state.authenticated ? 'dashboard' : undefined, 'login');
      } else if (hash === 'dashboard' || hash === 'app') {
        navigateView(state.authenticated ? 'app' : 'auth', 'dashboard', 'login');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [state.authenticated]);

  function navigateView(
    next: AppView,
    targetTab?: TabKey,
    nextAuthMode?: 'login' | 'signup' | 'forgot'
  ) {
    const resolvedNext: AppView =
      next === 'auth' && state.authenticated
        ? 'app'
        : next === 'app' && !state.authenticated
        ? 'auth'
        : next;
    if (nextAuthMode && resolvedNext === 'auth') {
      setAuthMode(nextAuthMode);
    }
    const nextTab = targetTab ?? (resolvedNext === 'app' ? 'dashboard' : activeTab);
    if (targetTab || (next === 'auth' && resolvedNext === 'app')) {
      setResetFlow(null);
      if (targetTab === 'topup') setTopupInitialTab('add');
      setActiveTab(nextTab);
    }
    setAppView(resolvedNext);
    try {
      const effectiveAuthMode = nextAuthMode || authMode;
      const targetUrl =
        resolvedNext === 'terms'
          ? '/terms'
          : resolvedNext === 'privacy'
          ? '/privacy'
          : resolvedNext === 'auth'
          ? effectiveAuthMode === 'signup'
            ? '/signup'
            : effectiveAuthMode === 'forgot'
            ? '/forgot-password'
            : '/login'
          : resolvedNext === 'app'
          ? TAB_PATHS[nextTab] || '/dashboard'
          : '/';
      if (window.location.pathname !== targetUrl || window.location.hash) {
        window.history.pushState(null, '', targetUrl);
      }
    } catch {
      // Ignore history restriction
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function applyWalletSnapshot(
    prev: CerraState,
    wallet: Partial<WalletSnapshot> & { email?: string; degraded?: boolean }
  ): CerraState {
    // Never overwrite a signed-in/verified account with a degraded DB fallback or mismatched guest wallet
    const emailMatches =
      !wallet.email ||
      !prev.profile.email ||
      wallet.email.trim().toLowerCase() === prev.profile.email.trim().toLowerCase();
    const isStaleOrMismatchedFallback =
      Boolean(wallet.degraded) ||
      !emailMatches ||
      (prev.authenticated && !wallet.email);

    if (prev.authenticated && isStaleOrMismatchedFallback) {
      return prev;
    }

    const keepVerifiedOnFallback = Boolean(prev.telegramVerified) && isStaleOrMismatchedFallback;

    const nextBalance = typeof wallet.balance === 'number' ? wallet.balance : prev.balance;
    const nextVerified = keepVerifiedOnFallback
      ? true
      : typeof wallet.telegramVerified === 'boolean'
      ? wallet.telegramVerified
      : Boolean(prev.telegramVerified);
    const nextStatus =
      nextVerified
        ? 'verified'
        : wallet.telegramStatus === 'pending'
        ? 'pending'
        : wallet.telegramStatus === 'unverified'
        ? 'unverified'
        : prev.telegramStatus || 'unverified';
    const nextFreeLimit =
      typeof wallet.freeTokensLimit === 'number' && wallet.freeTokensLimit > 0
        ? nextVerified
          ? Math.max(wallet.freeTokensLimit, VERIFIED_FREE_TOKENS_LIMIT)
          : wallet.freeTokensLimit
        : nextVerified
        ? VERIFIED_FREE_TOKENS_LIMIT
        : prev.freeTokensLimit || UNVERIFIED_FREE_TOKENS_LIMIT;
    const nextFreeRemaining =
      typeof wallet.freeTokensRemaining === 'number' && Number.isFinite(wallet.freeTokensRemaining)
        ? Math.max(0, wallet.freeTokensRemaining)
        : prev.freeTokensRemaining ?? nextFreeLimit;
    const nextBonusRemaining =
      typeof wallet.bonusTokensRemaining === 'number' && Number.isFinite(wallet.bonusTokensRemaining)
        ? Math.max(0, wallet.bonusTokensRemaining)
        : prev.bonusTokensRemaining ?? 0;

    return {
      ...prev,
      balance: nextBalance,
      totalSpend: typeof wallet.totalSpend === 'number' ? wallet.totalSpend : prev.totalSpend,
      totalRequests:
        typeof wallet.totalRequests === 'number' ? wallet.totalRequests : prev.totalRequests,
      totalOutputTokens:
        typeof wallet.totalOutputTokens === 'number'
          ? wallet.totalOutputTokens
          : prev.totalOutputTokens,
      freeTokensLimit: nextFreeLimit,
      freeTokensRemaining: nextFreeRemaining,
      freeTokensResetAt:
        typeof wallet.freeTokensResetAt === 'string'
          ? wallet.freeTokensResetAt
          : prev.freeTokensResetAt,
      bonusTokensRemaining: nextBonusRemaining,
      bonusTokensLimit:
        typeof wallet.bonusTokensLimit === 'number'
          ? wallet.bonusTokensLimit
          : prev.bonusTokensLimit ?? TELEGRAM_BONUS_TOKENS_LIMIT,
      bonusTokensClaimed:
        keepVerifiedOnFallback
          ? true
          : typeof wallet.bonusTokensClaimed === 'boolean'
          ? wallet.bonusTokensClaimed
          : prev.bonusTokensClaimed,
      telegramVerified: nextVerified,
      telegramStatus: nextStatus,
      telegramBotUrl:
        typeof wallet.telegramBotUrl === 'string'
          ? wallet.telegramBotUrl
          : nextVerified
          ? ''
          : prev.telegramBotUrl,
      tokensRemaining: nextFreeRemaining + estimateTokensFromBalance(nextBalance),
      deposits: Array.isArray(wallet.deposits) ? wallet.deposits : prev.deposits,
      dailySpend:
        Array.isArray(wallet.dailySpend) && wallet.dailySpend.length > 0
          ? syncDailySpendWindow(wallet.dailySpend, new Date())
          : prev.dailySpend,
      topModels: Array.isArray(wallet.topModels) ? wallet.topModels : prev.topModels,
      sessions: Array.isArray(wallet.sessions) ? wallet.sessions : prev.sessions,
      loginActivities: Array.isArray(wallet.loginActivities)
        ? wallet.loginActivities
        : prev.loginActivities,
    };
  }

  useEffect(() => {
    if (!state.authenticated || !state.profile.email || !serverSessionValid) return;
    let active = true;
    const syncWallet = () => {
      fetch('/api/wallet', { credentials: 'include', cache: 'no-store' })
        .then((res) => {
          if (res.status === 401) {
            if (active && serverSessionChecked) {
              setServerSessionValid(false);
              if (!isClerkEnabled) {
                handleSessionExpired();
              }
            }
            return null;
          }
          return res.ok ? res.json() : null;
        })
        .then((wallet: (WalletSnapshot & { email?: string; degraded?: boolean }) | null) => {
          if (!active || !wallet || typeof wallet.balance !== 'number') return;
          setServerSessionValid(true);
          setState((prev) => applyWalletSnapshot(prev, wallet));
        })
        .catch(() => {
          // Keep local snapshot if offline
        });
    };
    syncWallet();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') syncWallet();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [state.authenticated, state.profile.email, serverSessionChecked, serverSessionValid, handleSessionExpired]);

  useEffect(() => {
    if (state.telegramVerified || state.telegramStatus !== 'pending') return;
    let active = true;
    const poll = () => {
      fetch('/api/telegram/status', { credentials: 'include', cache: 'no-store' })
        .then((res) => {
          if (res.status === 401) {
            if (active && serverSessionChecked) {
              setServerSessionValid(false);
              if (!isClerkEnabled) {
                handleSessionExpired();
              }
            }
            return null;
          }
          return res.ok ? res.json() : null;
        })
        .then(
          (
            data: {
              ok?: boolean;
              botUrl?: string | null;
              email?: string;
              degraded?: boolean;
              wallet?: WalletSnapshot & { email?: string; degraded?: boolean };
            } | null
          ) => {
            if (!active || !data?.ok || !data.wallet || typeof data.wallet.balance !== 'number') {
              return;
            }
            setServerSessionValid(true);
            const mergedWallet = {
              ...data.wallet,
              telegramBotUrl: data.wallet.telegramBotUrl || data.botUrl || undefined,
              email: data.wallet.email || data.email,
              degraded: Boolean(data.degraded || data.wallet.degraded),
            };
            setState((prev) => applyWalletSnapshot(prev, mergedWallet));
          }
        )
        .catch(() => {});
    };
    poll();
    const interval = window.setInterval(poll, 4000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') poll();
    };
    window.addEventListener('focus', poll);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', poll);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [state.telegramVerified, state.telegramStatus, serverSessionChecked, handleSessionExpired]);

  function syncTabPath(tab: TabKey) {
    try {
      const target = TAB_PATHS[tab] || '/dashboard';
      if (window.location.pathname !== target || window.location.hash) {
        window.history.pushState(null, '', target);
      }
    } catch {
      // Ignore history restriction
    }
  }

  function handleTabChange(tab: TabKey) {
    if (tab === 'topup') setTopupInitialTab('summary');
    const prevIdx = TAB_ORDER.indexOf(activeTab);
    const nextIdx = TAB_ORDER.indexOf(tab);
    if (nextIdx > prevIdx) setPageDir('right');
    else if (nextIdx < prevIdx) setPageDir('left');
    else setPageDir('up');
    setActiveTab(tab);
    syncTabPath(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openTopupAdd() {
    setResetFlow(null);
    setTopupInitialTab('add');
    setPageDir('right');
    setActiveTab('topup');
    syncTabPath('topup');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectModelsFilter(tier: ModelsTierFilter) {
    setResetFlow(null);
    setModelsFilter(tier);
    if (activeTab !== 'models') {
      const prevIdx = TAB_ORDER.indexOf(activeTab);
      const nextIdx = TAB_ORDER.indexOf('models');
      setPageDir(nextIdx >= prevIdx ? 'right' : 'left');
      setActiveTab('models');
      syncTabPath('models');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openApiKeysPage() {
    setResetFlow(null);
    setPageDir('up');
    setActiveTab('apikeys');
    syncTabPath('apikeys');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleWalletSynced(wallet: WalletSnapshot) {
    setState((prev) => applyWalletSnapshot(prev, wallet));
  }

  async function handleUpdateProfile(patch: {
    name?: string;
    username?: string;
    email?: string;
    language?: Language;
    theme?: ThemeMode;
  }): Promise<boolean> {
    const { email: _ignoredEmail, ...safePatch } = patch;
    void _ignoredEmail;
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...safePatch,
      },
    }));

    if (!stateAuthenticatedRef.current) {
      if (safePatch.language !== undefined || safePatch.theme !== undefined) {
        try {
          await fetch('/api/preferences', {
            method: 'POST',
            credentials: 'include',
            cache: 'no-store',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              language: safePatch.language,
              theme: safePatch.theme,
            }),
          });
        } catch {
          return false;
        }
      }
      return true;
    }

    try {
      const res = await fetch('/api/user/profile', {
        method: 'PATCH',
        credentials: 'include',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(safePatch),
      });
      if (res.status === 401) {
        handleSessionExpired();
        return false;
      }
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        user?: {
          name?: string;
          username?: string;
          language?: Language;
          theme?: ThemeMode;
          avatarUrl?: string;
          passwordUpdatedAt?: string;
        };
      };
      if (!res.ok || !json.ok) {
        return false;
      }
      if (json.user) {
        setState((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            name: json.user?.name || prev.profile.name,
            username: json.user?.username || prev.profile.username,
            language:
              json.user?.language === 'en' || json.user?.language === 'id'
                ? json.user.language
                : prev.profile.language,
            theme:
              json.user?.theme === 'dark' || json.user?.theme === 'light'
                ? json.user.theme
                : prev.profile.theme,
            avatarUrl: json.user?.avatarUrl ?? prev.profile.avatarUrl,
            passwordUpdatedAt: json.user?.passwordUpdatedAt || prev.profile.passwordUpdatedAt,
          },
        }));
      }
      return true;
    } catch {
      return false;
    }
  }

  function handleToggleTheme() {
    const nextTheme: ThemeMode = state.profile.theme === 'dark' ? 'light' : 'dark';
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        theme: nextTheme,
      },
    }));
    const url = stateAuthenticatedRef.current ? '/api/user/profile' : '/api/preferences';
    const method = stateAuthenticatedRef.current ? 'PATCH' : 'POST';
    fetch(url, {
      method,
      credentials: 'include',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ theme: nextTheme }),
    })
      .then((res) => {
        if (res.status === 401 && stateAuthenticatedRef.current) {
          handleSessionExpired();
        }
      })
      .catch(() => {});
  }

  function handleClearAllConversations() {
    setState((prev) => ({
      ...prev,
      conversations: [],
    }));
    fetch('/api/conversations', {
      method: 'DELETE',
      credentials: 'include',
      cache: 'no-store',
    })
      .then((res) => {
        if (res.status === 401) {
          handleSessionExpired();
        }
      })
      .catch(() => {});
  }

  const handleAuthSuccess = useCallback((payload: AuthSuccessPayload, opts?: { redirect?: boolean }) => {
    const shouldRedirect = opts?.redirect !== false;
    const cleanEmail = payload.email.trim().toLowerCase();
    const derived = deriveProfileFromEmail(cleanEmail);
    setUserClerkOwner();
    setSsoCallbackPending(false);
    setServerSessionChecked(true);
    setServerSessionValid(true);
    setState((prev) => {
      const userState = createInitialState(cleanEmail, {
        language: prev.profile.language,
        theme: prev.profile.theme,
      });
      return {
        ...userState,
        authenticated: true,
        loggedOut: false,
        profile: {
          ...userState.profile,
          email: cleanEmail,
          name: payload.name?.trim() || userState.profile.name || derived.name,
          username: derived.username,
          avatarUrl: payload.avatarUrl ?? userState.profile.avatarUrl,
          passwordUpdatedAt: payload.passwordUpdatedAt || userState.profile.passwordUpdatedAt,
        },
      };
    });

    // Hydrate full profile, preferences, sessions, loginActivities, wallet, 30d analytics, & conversations from server
    fetch('/api/auth/me', { credentials: 'include', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          me: {
            authenticated?: boolean;
            user?: {
              name?: string;
              username?: string;
              language?: Language;
              theme?: ThemeMode;
              avatarUrl?: string;
              passwordUpdatedAt?: string;
            };
            sessions?: CerraState['sessions'];
            loginActivities?: CerraState['loginActivities'];
          } | null
        ) => {
          if (!me?.authenticated || !me.user) return;
          setState((prev) => ({
            ...prev,
            sessions: Array.isArray(me.sessions) ? me.sessions : prev.sessions,
            loginActivities: Array.isArray(me.loginActivities)
              ? me.loginActivities
              : prev.loginActivities,
            profile: {
              ...prev.profile,
              name: me.user?.name?.trim() || prev.profile.name,
              username: me.user?.username?.trim() || prev.profile.username,
              language:
                me.user?.language === 'en' || me.user?.language === 'id'
                  ? me.user.language
                  : prev.profile.language,
              theme:
                me.user?.theme === 'dark' || me.user?.theme === 'light'
                  ? me.user.theme
                  : prev.profile.theme,
              avatarUrl: me.user?.avatarUrl ?? prev.profile.avatarUrl,
              passwordUpdatedAt: me.user?.passwordUpdatedAt || prev.profile.passwordUpdatedAt,
            },
          }));
        }
      )
      .catch(() => {});

    fetch('/api/wallet', { credentials: 'include', cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((wallet: (WalletSnapshot & { email?: string; degraded?: boolean }) | null) => {
        if (wallet && typeof wallet.balance === 'number') {
          setState((prev) => applyWalletSnapshot(prev, wallet));
        }
      })
      .catch(() => {});

    void fetchServerConversations();

    if (shouldRedirect) {
      setAppView('app');
      setActiveTab('dashboard');
      setPageDir('up');
      try {
        window.history.replaceState(null, '', '/dashboard');
      } catch {
        // Ignore history restriction
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [fetchServerConversations]);

  function handleLogout() {
    fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
    }).catch(() => {});
    setServerSessionValid(false);
    if (isClerkEnabled) {
      setClerkSignOutPending(true);
    }
    setState((prev) => ({
      ...createInitialState('', {
        language: prev.profile.language,
        theme: prev.profile.theme,
      }),
      authenticated: false,
      loggedOut: true,
    }));
    setFocusModel(null);
    setAppView('landing');
    setAuthMode('login');
    try {
      window.history.replaceState(null, '', '/');
    } catch {
      // Ignore history restriction
    }
  }

  function handleRevokeSession(sessionId: string) {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== sessionId || s.current),
    }));
    fetch(`/api/user/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
      credentials: 'include',
      cache: 'no-store',
    })
      .then(async (res) => {
        if (res.status === 401) {
          handleSessionExpired();
          return;
        }
        if (!res.ok) return;
        const json = (await res.json().catch(() => null)) as {
          ok?: boolean;
          sessions?: CerraState['sessions'];
        } | null;
        if (json?.ok && Array.isArray(json.sessions)) {
          setState((prev) => ({
            ...prev,
            sessions: json.sessions!,
          }));
        }
      })
      .catch(() => {});
  }

  function handlePasswordUpdated() {
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        passwordUpdatedAt: nowIso,
      },
      loginActivities: [
        {
          id: `act_${Date.now()}`,
          timestamp: nowIso,
          device: prev.sessions.find((s) => s.current)?.device ?? 'Browser Web',
          location: window.location.hostname || 'cerrapi.web.id',
          ip: prev.sessions.find((s) => s.current)?.browser ?? 'Browser Web',
          method: 'Reset Sandi Email',
          status: 'reset' as const,
        },
        ...prev.loginActivities,
      ].slice(0, 12),
    }));
  }

  function handleSaveConversation(conv: ChatConversation) {
    setState((prev) => {
      const others = prev.conversations.filter((c) => c.id !== conv.id);
      return {
        ...prev,
        conversations: [conv, ...others].slice(0, 25),
      };
    });
    fetch(`/api/conversations/${encodeURIComponent(conv.id)}`, {
      method: 'PUT',
      credentials: 'include',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: conv.title,
        mode: conv.mode,
        selectedModel: conv.selectedModel,
        focusModel: conv.focusModel,
        updatedAt: conv.updatedAt,
        messages: conv.messages,
      }),
    })
      .then((res) => {
        if (res.status === 401) {
          handleSessionExpired();
        }
      })
      .catch(() => {});
  }

  function handleRecordUsage(
    tokens: number,
    modelInfo: { id: string; name: string; provider: string },
    costIdr?: number,
    outputTokens?: number,
    remainingTokens?: number
  ) {
    const spendDelta =
      typeof costIdr === 'number' && Number.isFinite(costIdr) && costIdr >= 0
        ? Math.round(costIdr)
        : 0;
    const outputDelta =
      typeof outputTokens === 'number' && Number.isFinite(outputTokens) && outputTokens > 0
        ? Math.round(outputTokens)
        : Math.max(0, Math.round(tokens * 0.6));
    setState((prev) => {
      const daily = syncDailySpendWindow(prev.dailySpend, new Date());
      if (daily.length > 0) {
        const last = daily[daily.length - 1];
        daily[daily.length - 1] = {
          ...last,
          requests: last.requests + 1,
          spend: last.spend + spendDelta,
        };
      }

      const exists = prev.topModels.some((m) => m.id === modelInfo.id);
      const models = exists
        ? prev.topModels.map((m) =>
            m.id === modelInfo.id
              ? {
                  ...m,
                  requests: m.requests + 1,
                  tokens: m.tokens + tokens,
                  spend: m.spend + spendDelta,
                }
              : m
          )
        : [
            ...prev.topModels,
            {
              id: modelInfo.id,
              name: modelInfo.name,
              provider: modelInfo.provider,
              requests: 1,
              tokens,
              spend: spendDelta,
            },
          ];

      const prevBonus = prev.bonusTokensRemaining ?? 0;
      const bonusUsed = Math.min(prevBonus, tokens);
      const nextBonus = Math.max(0, prevBonus - bonusUsed);
      const afterBonus = Math.max(0, tokens - bonusUsed);
      const prevFree = prev.freeTokensRemaining ?? 0;
      const nextFree = Math.max(0, prevFree - Math.min(prevFree, afterBonus));

      return {
        ...prev,
        balance: Math.max(0, prev.balance - spendDelta),
        totalRequests: prev.totalRequests + 1,
        totalOutputTokens: (prev.totalOutputTokens ?? 0) + outputDelta,
        bonusTokensRemaining: nextBonus,
        freeTokensRemaining: nextFree,
        tokensRemaining:
          typeof remainingTokens === 'number'
            ? remainingTokens
            : nextFree + estimateTokensFromBalance(Math.max(0, prev.balance - spendDelta)),
        totalSpend: prev.totalSpend + spendDelta,
        dailySpend: daily,
        topModels: models,
      };
    });

    fetch('/api/wallet', { credentials: 'include', cache: 'no-store' })
      .then((res) => {
        if (res.status === 401) {
          setServerSessionValid(false);
          if (!isClerkEnabled) {
            handleSessionExpired();
          }
          return null;
        }
        return res.ok ? res.json() : null;
      })
      .then((wallet: WalletSnapshot | null) => {
        if (!wallet || typeof wallet.balance !== 'number') return;
        handleWalletSynced(wallet);
      })
      .catch(() => {
        // Keep optimistic state if refresh fails
      });
  }

  function handleDiscussModel(model: CerraModel) {
    setFocusModel(model.id);
    setPageDir('up');
    setActiveTab('chat');
    syncTabPath('chat');
  }

  function closeResetPage() {
    setResetFlow(null);
    try {
      window.history.replaceState({}, '', state.authenticated ? '/dashboard' : '/login');
    } catch {
      // Ignore history restriction
    }
    if (state.authenticated) {
      setAppView('app');
      setPageDir('up');
      setActiveTab('profile');
    } else {
      setAuthMode('login');
      setAppView('auth');
    }
  }

  const pageAnimClass =
    pageDir === 'right'
      ? 'animate-cerra-right'
      : pageDir === 'left'
      ? 'animate-cerra-left'
      : 'animate-cerra-up';

  const routeFallback = (
    <ScreenSkeleton
      page={
        appView === 'auth'
          ? 'auth'
          : appView === 'terms' || appView === 'privacy'
          ? 'legal'
          : activeTab
      }
    />
  );

  useEffect(() => {
    if (typeof document === 'undefined' || isAdminPortalLocation()) return;
    if (appView === 'terms' || appView === 'privacy') return;
    const isEn = state.profile.language === 'en';
    if (resetFlow) {
      document.title = isEn
        ? 'Reset Password — Cerra API'
        : 'Atur Ulang Kata Sandi — Cerra API';
      return;
    }
    if (notFoundPath) {
      document.title = isEn
        ? 'Page Not Found — Cerra API'
        : 'Halaman Tidak Ditemukan — Cerra API';
      return;
    }
    if (appView === 'landing') {
      document.title = 'Cerra API — AI Gateway Indonesia';
      return;
    }
    if (appView === 'auth') {
      document.title =
        authMode === 'signup'
          ? isEn
            ? 'Sign Up — Cerra API'
            : 'Daftar — Cerra API'
          : authMode === 'forgot'
          ? isEn
            ? 'Forgot Password — Cerra API'
            : 'Lupa Kata Sandi — Cerra API'
          : isEn
          ? 'Sign In — Cerra API'
          : 'Masuk — Cerra API';
      return;
    }
    const tabTitleMap: Record<TabKey, string> = {
      dashboard: isEn ? 'Dashboard — Cerra API' : 'Dasbor — Cerra API',
      models: isEn ? 'Models — Cerra API' : 'Model — Cerra API',
      chat: 'Cerra AI — Cerra API',
      topup: isEn ? 'Topup — Cerra API' : 'Isi Saldo — Cerra API',
      profile: isEn ? 'Profile — Cerra API' : 'Profil — Cerra API',
      docs: isEn ? 'Documentation — Cerra API' : 'Dokumentasi — Cerra API',
      apikeys: isEn ? 'API Keys — Cerra API' : 'Kunci API — Cerra API',
    };
    document.title = tabTitleMap[activeTab] || 'Cerra API — AI Gateway Indonesia';
  }, [appView, authMode, activeTab, resetFlow, notFoundPath, state.profile.language]);

  const shouldMountAutoSync =
    isClerkEnabled &&
    !state.loggedOut &&
    !ssoCallbackPending &&
    appView !== 'auth' &&
    serverSessionChecked &&
    !serverSessionValid &&
    !clerkSignOutPending;

  const clerkSignOutBridge =
    isClerkEnabled && clerkSignOutPending ? (
      <Suspense fallback={null}>
        <ClerkSignOutListener
          pending={clerkSignOutPending}
          onHandled={() => setClerkSignOutPending(false)}
        />
      </Suspense>
    ) : null;

  const clerkSessionBridge = shouldMountAutoSync ? (
    <Suspense fallback={null}>
      <ClerkAutoSessionSync
        disabled={false}
        onSessionRestored={(payload) =>
          handleAuthSuccess(payload, { redirect: false })
        }
        onNotSignedIn={() => {
          if (stateAuthenticatedRef.current) {
            handleSessionExpired();
          }
        }}
      />
    </Suspense>
  ) : null;

  // Full-screen password reset page accessed via 20-char slug URL from Resend email
  if (resetFlow) {
    return (
      <Suspense fallback={<ScreenSkeleton page="reset" />}>
        <ResetPasswordPage
          token={resetFlow.token}
          email={resetFlow.email}
          loading={resetFlow.loading}
          invalidError={resetFlow.invalidError}
          language={state.profile.language}
          onSuccess={handlePasswordUpdated}
          onClose={closeResetPage}
        />
      </Suspense>
    );
  }

  // Dedicated Admin Portal (/role/admin)
  if (isAdminPortalLocation()) {
    return (
      <Suspense fallback={<ScreenSkeleton page="admin" />}>
        <AdminDashboardView />
      </Suspense>
    );
  }

  // Dedicated 404 Not Found page for unknown routes
  if (notFoundPath) {
    return (
      <Suspense fallback={<ScreenSkeleton page="notfound" />}>
        <NotFoundPage
          language={state.profile.language}
          authenticated={Boolean(state.authenticated)}
          pathname={notFoundPath}
          onGoHome={() => {
            setNotFoundPath(null);
            try {
              window.history.replaceState({}, '', '/');
            } catch {
              // Ignore history restriction
            }
            setAppView('landing');
          }}
        />
      </Suspense>
    );
  }

  // Dedicated /sso-callback handler always runs to completion and transitions straight into /dashboard
  if (ssoCallbackPending) {
    return (
      <Suspense fallback={<ScreenSkeleton page="auth" />}>
        <AuthPage
          initialMode="login"
          language={state.profile.language}
          signingOut={clerkSignOutPending}
          onSuccess={handleAuthSuccess}
          onOpenLegal={(type) => navigateView(type)}
          onBackToLanding={() => {
            setSsoCallbackPending(false);
            navigateView('landing');
          }}
        />
      </Suspense>
    );
  }

  // Full-screen separate standalone Terms of Service / Privacy Policy pages
  if (appView === 'terms' || appView === 'privacy') {
    return (
      <Suspense fallback={<ScreenSkeleton page="legal" />}>
        <LegalPage
          type={appView as LegalPageType}
          language={state.profile.language}
          onBack={() =>
            navigateView(state.authenticated ? 'app' : 'landing', state.authenticated ? 'dashboard' : undefined)
          }
        />
      </Suspense>
    );
  }

  // Initial Landing Page (dedicated URL: /)
  if (!resetFlow && appView === 'landing') {
    return (
      <>
        {clerkSignOutBridge}
        {clerkSessionBridge}
        <LandingPage
          language={state.profile.language}
          isAuthenticated={Boolean(state.authenticated)}
          onEnterDashboard={() => navigateView('app', 'dashboard')}
          onOpenAuth={(mode) => navigateView('auth', undefined, mode)}
          onOpenLegal={(type) => navigateView(type)}
        />
      </>
    );
  }

  // Hold protected/auth routes behind spinner while initial server session check completes (prevents /login flash on refresh)
  if (!serverSessionChecked) {
    return routeFallback;
  }

  // Login / Sign Up page (skip immediately if already authenticated)
  if (!resetFlow && appView === 'auth' && !state.authenticated) {
    return (
      <>
        {clerkSignOutBridge}
        <Suspense fallback={<ScreenSkeleton page="auth" />}>
          <AuthPage
            initialMode={authMode}
            language={state.profile.language}
            signingOut={clerkSignOutPending}
            onSuccess={handleAuthSuccess}
            onOpenLegal={(type) => navigateView(type)}
            onBackToLanding={() => navigateView('landing')}
            onModeChange={(nextMode) => setAuthMode(nextMode)}
          />
        </Suspense>
      </>
    );
  }

  // Block any unauthenticated access to dashboard, chat, models, topup, profile, apikeys, docs (no demo mode)
  if (!resetFlow && !state.authenticated) {
    return (
      <>
        {clerkSignOutBridge}
        <Suspense fallback={<ScreenSkeleton page="auth" />}>
          <AuthPage
            initialMode={authMode}
            language={state.profile.language}
            signingOut={clerkSignOutPending}
            onSuccess={handleAuthSuccess}
            onOpenLegal={(type) => navigateView(type)}
            onBackToLanding={() => navigateView('landing')}
            onModeChange={(nextMode) => setAuthMode(nextMode)}
          />
        </Suspense>
      </>
    );
  }

  // Dedicated full-screen Cerra AI page without header or bottom floating pill
  if (!resetFlow && activeTab === 'chat') {
    return (
      <>
        {clerkSignOutBridge}
        {clerkSessionBridge}
        <Suspense fallback={<ScreenSkeleton page="chat" />}>
          <CerraAIView
            key={state.profile.email || 'auth-chat'}
            language={state.profile.language}
            theme={state.profile.theme || 'light'}
            profile={state.profile}
            balance={state.balance}
            tokensRemaining={(state.freeTokensRemaining ?? 0) + estimateTokensFromBalance(state.balance)}
            conversations={state.conversations}
            focusModel={focusModel}
            onClearFocusModel={() => setFocusModel(null)}
            onSaveConversation={handleSaveConversation}
            onClearAllConversations={handleClearAllConversations}
            onRecordUsage={handleRecordUsage}
            onChangeLanguage={(lang) => {
              void handleUpdateProfile({ language: lang });
            }}
            onToggleTheme={handleToggleTheme}
            onExit={() => handleTabChange('dashboard')}
            onGoTopupAdd={openTopupAdd}
            onLogout={handleLogout}
            onSessionExpired={handleChildSessionExpired}
          />
        </Suspense>
      </>
    );
  }

  // Dedicated full-screen API Keys page without header or bottom floating pill
  if (!resetFlow && activeTab === 'apikeys') {
    return (
      <>
        {clerkSignOutBridge}
        {clerkSessionBridge}
        <Suspense fallback={<ScreenSkeleton page="apikeys" />}>
          <ApiKeysView
            language={state.profile.language}
            onBack={() => {
              setPageDir('left');
              setActiveTab('profile');
              syncTabPath('profile');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSessionExpired={handleChildSessionExpired}
          />
        </Suspense>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F7FF] text-[#0D1F18]">
      {clerkSignOutBridge}
      {clerkSessionBridge}
      {/* Smooth Sidebar Navigation (Desktop persistent rail + Mobile drawer) */}
      <Suspense fallback={null}>
        <SidebarNav
          activeTab={activeTab}
          modelsFilter={modelsFilter}
          language={state.profile.language}
          profileName={state.profile.name}
          profileEmail={state.profile.email}
          profileAvatar={state.profile.avatarUrl}
          mobileOpen={sidebarOpen}
          onCloseMobile={() => setSidebarOpen(false)}
          onSelectTab={(tab) => {
            setResetFlow(null);
            handleTabChange(tab);
          }}
          onSelectModelsFilter={handleSelectModelsFilter}
          onGoLanding={() => navigateView('landing')}
        />
      </Suspense>

      {/* Right Shell offset for desktop sidebar */}
      <div className="min-h-screen lg:pl-64">
        {/* Fixed Single-Row Top Header */}
        <header className="fixed inset-x-0 top-0 z-30 h-16 border-b border-[#E2E4EC]/80 bg-[#F7F7FF]/92 backdrop-blur-lg lg:left-64">
          <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label={state.profile.language === 'en' ? 'Open navigation' : 'Buka navigasi'}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E4EC] bg-white text-[#0D1F18] transition-colors hover:border-[#064734]/40 hover:text-[#064734] active:scale-95 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>

              <h1 className="truncate text-sm font-semibold tracking-tight text-[#0D1F18] sm:text-base">
                {resetFlow
                  ? state.profile.language === 'en'
                    ? 'Reset Password'
                    : 'Atur Ulang Kata Sandi'
                  : activeTab === 'dashboard'
                  ? state.profile.language === 'en'
                    ? 'Dashboard'
                    : 'Dasbor'
                  : activeTab === 'models'
                  ? modelsFilter === 'top'
                    ? state.profile.language === 'en'
                      ? 'Models · Top'
                      : 'Model · Teratas'
                    : modelsFilter === 'free'
                    ? state.profile.language === 'en'
                      ? 'Models · Free'
                      : 'Model · Gratis'
                    : state.profile.language === 'en'
                    ? 'Models · All'
                    : 'Model · Semua'
                  : activeTab === 'topup'
                  ? state.profile.language === 'en'
                    ? 'Topup'
                    : 'Isi Saldo'
                  : activeTab === 'docs'
                  ? state.profile.language === 'en'
                    ? 'Documentation'
                    : 'Dokumentasi'
                  : state.profile.language === 'en'
                  ? 'Profile'
                  : 'Profil'}
              </h1>
            </div>

            <button
              type="button"
              onClick={() => {
                setResetFlow(null);
                handleTabChange('topup');
              }}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-[#E2E4EC] bg-white px-3.5 text-xs font-medium text-[#0D1F18] whitespace-nowrap shrink-0 transition-all duration-150 hover:border-[#064734]/40 hover:text-[#064734] active:scale-95"
            >
              <Wallet className="h-3.5 w-3.5 text-[#064734]" />
              <span className="font-mono font-semibold tabular-nums">
                {formatIDR(state.balance)}
              </span>
            </button>
          </div>
        </header>

        {/* Main Content with Fixed Header Offset & Smooth Page Transition */}
        <main className="mx-auto max-w-6xl overflow-x-clip px-4 pt-22 pb-12 sm:px-6 sm:pt-24 lg:px-8">
          <div key={`${activeTab}-${activeTab === 'models' ? modelsFilter : 'main'}`} className={pageAnimClass}>
            <Suspense fallback={<ScreenSkeleton variant="content" page={activeTab} />}>
              {activeTab === 'dashboard' && (
                <DashboardView
                  state={state}
                  onWalletSynced={handleWalletSynced}
                  onSessionExpired={handleChildSessionExpired}
                  onGoTopup={openTopupAdd}
                  onGoModels={() => handleSelectModelsFilter('all')}
                  onGoChat={() => handleTabChange('chat')}
                  onGoApiKeys={openApiKeysPage}
                  onGoDocs={() => handleTabChange('docs')}
                />
              )}
              {activeTab === 'docs' && (
                <DocsView
                  language={state.profile.language}
                  onBack={() => handleTabChange('dashboard')}
                />
              )}
              {activeTab === 'models' && (
                <ModelsView
                  language={state.profile.language}
                  tierFilter={modelsFilter}
                  topModels={state.topModels}
                  conversations={state.conversations}
                  onDiscussModel={handleDiscussModel}
                />
              )}
              {activeTab === 'topup' && (
                <TopupView
                  state={state}
                  initialTab={topupInitialTab}
                  onWalletSynced={handleWalletSynced}
                  onSessionExpired={handleChildSessionExpired}
                />
              )}
              {activeTab === 'profile' && (
                <ProfileView
                  state={state}
                  onUpdateProfile={handleUpdateProfile}
                  onRevokeSession={handleRevokeSession}
                  onOpenApiKeys={openApiKeysPage}
                  onLogout={handleLogout}
                  onSessionExpired={handleChildSessionExpired}
                />
              )}
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}
