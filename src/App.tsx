import { useEffect, useState } from 'react';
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
} from './lib/types';
import {
  deriveProfileFromEmail,
  estimateTokensFromBalance,
  formatIDR,
  getTodayDateKey,
  loadState,
  saveState,
  syncDailySpendWindow,
} from './lib/store';
import { SidebarNav } from './components/SidebarNav';
import { DashboardView } from './components/DashboardView';
import { ModelsView } from './components/ModelsView';
import { CerraAIView } from './components/CerraAIView';
import { TopupView } from './components/TopupView';
import { ProfileView } from './components/ProfileView';
import { DocsView } from './components/DocsView';
import { ApiKeysView } from './components/ApiKeysView';
import { ResetPasswordPage } from './components/ResetPasswordPage';
import { LegalPage, type LegalPageType } from './components/LegalPage';
import { LandingPage } from './components/LandingPage';
import {
  AuthPage,
  ClerkAutoSessionSync,
  ClerkSignOutListener,
  isClerkEnabled,
  type AuthSuccessPayload,
} from './components/AuthPage';
import { NotFoundPage } from './components/NotFoundPage';

const TAB_ORDER: TabKey[] = ['dashboard', 'models', 'chat', 'topup', 'profile'];
const RESET_SLUG_PATH_RE = /^\/([A-Za-z0-9_-]{20})\/?$/;

function isKnownPathname(pathname: string): boolean {
  return (
    pathname === '/' ||
    pathname === '' ||
    pathname === '/sso-callback' ||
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

function readInitialView(isAuthenticated: boolean): { view: AppView; authMode: 'login' | 'signup' } {
  try {
    if (isClerkEnabled && window.location.pathname === '/sso-callback') {
      return { view: 'auth', authMode: 'login' };
    }
    const hash = window.location.hash.replace('#', '').toLowerCase();
    if (hash === 'terms') return { view: 'terms', authMode: 'login' };
    if (hash === 'privacy') return { view: 'privacy', authMode: 'login' };
    if (isAuthenticated) {
      return { view: 'app', authMode: 'login' };
    }
    if (hash === 'signup' || hash === 'register') return { view: 'auth', authMode: 'signup' };
    if (hash === 'login' || hash === 'auth') return { view: 'auth', authMode: 'login' };
    if (hash === 'dashboard' || hash === 'app') {
      return { view: 'auth', authMode: 'login' };
    }
  } catch {
    // Fallback to landing / dashboard
  }
  return { view: isAuthenticated ? 'app' : 'landing', authMode: 'login' };
}

export default function App() {
  const [state, setState] = useState<CerraState>(() => loadState());
  const [initialRoute] = useState(() => readInitialView(Boolean(loadState().authenticated)));
  const [appView, setAppView] = useState<AppView>(initialRoute.view);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>(initialRoute.authMode);
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [modelsFilter, setModelsFilter] = useState<ModelsTierFilter>('all');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [pageDir, setPageDir] = useState<'left' | 'right' | 'up'>('up');
  const [topupInitialTab, setTopupInitialTab] = useState<'summary' | 'add'>('summary');
  const [focusModel, setFocusModel] = useState<string | null>(null);
  const [clerkSignOutPending, setClerkSignOutPending] = useState(false);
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
    try {
      const emailParam = new URLSearchParams(window.location.search).get('email') || '';
      return { token: slug, email: emailParam, loading: true };
    } catch {
      return { token: slug, email: '', loading: true };
    }
  });

  useEffect(() => {
    saveState(state);
  }, [state]);

  // Restore server-backed persistent session cookie automatically (no need to log in again even if localStorage was cleared)
  useEffect(() => {
    if (state.authenticated || state.loggedOut) return;
    let active = true;
    fetch('/api/auth/me', { credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as {
          ok?: boolean;
          authenticated?: boolean;
          user?: {
            email?: string;
            name?: string;
            avatarUrl?: string;
            passwordUpdatedAt?: string;
          } | null;
        };
      })
      .then((json) => {
        if (!active || !json?.authenticated || !json.user?.email) return;
        const cleanEmail = json.user.email.trim().toLowerCase();
        const derived = deriveProfileFromEmail(cleanEmail);
        setState((prev) => {
          if (prev.authenticated || prev.loggedOut) return prev;
          return {
            ...prev,
            authenticated: true,
            loggedOut: false,
            profile: {
              ...prev.profile,
              email: cleanEmail,
              name: json.user?.name?.trim() || derived.name,
              username: derived.username,
              avatarUrl: json.user?.avatarUrl ?? prev.profile.avatarUrl,
              passwordUpdatedAt: json.user?.passwordUpdatedAt || prev.profile.passwordUpdatedAt,
            },
          };
        });
        const hash = window.location.hash.replace('#', '').toLowerCase();
        if (hash !== 'terms' && hash !== 'privacy') {
          setAppView('app');
          setActiveTab('dashboard');
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [state.authenticated, state.loggedOut]);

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
      fetch(`/api/auth/reset-slug/${encodeURIComponent(slug)}`)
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
      const slug = readInitialResetSlug();
      if (slug) {
        setNotFoundPath(null);
        verifySlug(slug);
      } else {
        setResetFlow(null);
        setNotFoundPath(isKnownPathname(currentPath) ? null : currentPath);
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      cancelInitial?.();
      window.removeEventListener('popstate', onPopState);
    };
  }, [state.profile.language]);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '').toLowerCase();
      if (hash === 'terms') setAppView('terms');
      else if (hash === 'privacy') setAppView('privacy');
      else if (state.authenticated) {
        setAppView('app');
      } else if (hash === 'signup' || hash === 'register') {
        setAuthMode('signup');
        setAppView('auth');
      } else if (hash === 'login' || hash === 'auth') {
        setAuthMode('login');
        setAppView('auth');
      } else if (hash === 'dashboard' || hash === 'app') {
        setAppView('auth');
      } else {
        setAppView('landing');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [state.authenticated]);

  function navigateView(next: AppView, targetTab?: TabKey, nextAuthMode?: 'login' | 'signup') {
    const resolvedNext: AppView =
      next === 'auth' && state.authenticated ? 'app' : next;
    if (nextAuthMode && resolvedNext === 'auth') {
      setAuthMode(nextAuthMode);
    }
    if (targetTab || (next === 'auth' && resolvedNext === 'app')) {
      setResetFlow(null);
      if (targetTab === 'topup') setTopupInitialTab('add');
      setActiveTab(targetTab ?? 'dashboard');
    }
    setAppView(resolvedNext);
    try {
      const targetHash =
        resolvedNext === 'terms'
          ? '#terms'
          : resolvedNext === 'privacy'
          ? '#privacy'
          : resolvedNext === 'auth'
          ? (nextAuthMode || authMode) === 'signup'
            ? '#signup'
            : '#login'
          : resolvedNext === 'app'
          ? '#dashboard'
          : '';
      if (targetHash) {
        window.history.pushState(null, '', targetHash);
      } else {
        window.history.pushState(null, '', window.location.pathname + window.location.search);
      }
    } catch {
      // Ignore history restriction
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  useEffect(() => {
    let active = true;
    fetch('/api/wallet')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          wallet: {
            balance?: number;
            totalSpend?: number;
            totalRequests?: number;
            totalOutputTokens?: number;
            tokensRemaining?: number;
            freeTokensRemaining?: number;
            deposits?: DepositRecord[];
          } | null
        ) => {
          if (!active || !wallet || typeof wallet.balance !== 'number') return;
          setState((prev) => ({
            ...prev,
            balance: wallet.balance ?? prev.balance,
            totalSpend: typeof wallet.totalSpend === 'number' ? wallet.totalSpend : prev.totalSpend,
            totalRequests:
              typeof wallet.totalRequests === 'number' ? wallet.totalRequests : prev.totalRequests,
            totalOutputTokens:
              typeof wallet.totalOutputTokens === 'number'
                ? wallet.totalOutputTokens
                : prev.totalOutputTokens,
            tokensRemaining: estimateTokensFromBalance(wallet.balance ?? prev.balance),
            freeTokensRemaining: 0,
            deposits: Array.isArray(wallet.deposits) ? wallet.deposits : prev.deposits,
          }));
        }
      )
      .catch(() => {
        // Keep local snapshot if offline
      });
    return () => {
      active = false;
    };
  }, []);

  function handleTabChange(tab: TabKey) {
    if (tab === 'topup') setTopupInitialTab('summary');
    const prevIdx = TAB_ORDER.indexOf(activeTab);
    const nextIdx = TAB_ORDER.indexOf(tab);
    if (nextIdx > prevIdx) setPageDir('right');
    else if (nextIdx < prevIdx) setPageDir('left');
    else setPageDir('up');
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openTopupAdd() {
    setResetFlow(null);
    setTopupInitialTab('add');
    setPageDir('right');
    setActiveTab('topup');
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
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openApiKeysPage() {
    setResetFlow(null);
    setPageDir('up');
    setActiveTab('apikeys');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleWalletSynced(wallet: {
    balance: number;
    totalSpend: number;
    totalRequests: number;
    totalOutputTokens: number;
    tokensRemaining?: number;
    freeTokensRemaining?: number;
    deposits: DepositRecord[];
  }) {
    setState((prev) => ({
      ...prev,
      balance: wallet.balance,
      totalSpend: wallet.totalSpend,
      totalRequests: wallet.totalRequests,
      totalOutputTokens: wallet.totalOutputTokens,
      tokensRemaining: estimateTokensFromBalance(wallet.balance),
      freeTokensRemaining: 0,
      deposits: wallet.deposits,
    }));
  }

  function handleUpdateProfile(patch: {
    name?: string;
    username?: string;
    email?: string;
    language?: Language;
    theme?: ThemeMode;
  }) {
    const { email: _ignoredEmail, ...safePatch } = patch;
    void _ignoredEmail;
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...safePatch,
      },
    }));
  }

  function handleToggleTheme() {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        theme: prev.profile.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  }

  function handleClearAllConversations() {
    setState((prev) => ({
      ...prev,
      conversations: [],
    }));
  }

  function handleAuthSuccess(payload: AuthSuccessPayload) {
    const cleanEmail = payload.email.trim().toLowerCase();
    const derived = deriveProfileFromEmail(cleanEmail);
    const nowIso = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      authenticated: true,
      loggedOut: false,
      profile: {
        ...prev.profile,
        email: cleanEmail,
        name: payload.name?.trim() || derived.name,
        username: derived.username,
        avatarUrl: payload.avatarUrl ?? prev.profile.avatarUrl,
        passwordUpdatedAt: payload.passwordUpdatedAt || prev.profile.passwordUpdatedAt,
      },
      loginActivities: [
        {
          id: `act_${Date.now()}`,
          timestamp: nowIso,
          device: prev.sessions.find((s) => s.current)?.device ?? 'Browser Web',
          location: window.location.hostname || 'cerrapi.web.id',
          ip: prev.sessions.find((s) => s.current)?.browser ?? 'Browser Web',
          method: 'Email',
          status: 'success' as const,
        },
        ...prev.loginActivities,
      ].slice(0, 12),
    }));
    navigateView('app', 'dashboard');
  }

  function handleLogout() {
    fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    if (isClerkEnabled) {
      setClerkSignOutPending(true);
    }
    setState((prev) => ({
      ...prev,
      authenticated: false,
      loggedOut: true,
    }));
    setAppView('auth');
    setAuthMode('login');
    try {
      window.history.pushState(null, '', '#login');
    } catch {
      // Ignore history restriction
    }
  }

  function handleRevokeSession(sessionId: string) {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== sessionId || s.current),
    }));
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

      return {
        ...prev,
        balance: Math.max(0, prev.balance - spendDelta),
        totalRequests: prev.totalRequests + 1,
        totalOutputTokens: (prev.totalOutputTokens ?? 0) + outputDelta,
        tokensRemaining:
          typeof remainingTokens === 'number'
            ? Math.max(0, Math.min(remainingTokens, estimateTokensFromBalance(Math.max(0, prev.balance - spendDelta))))
            : estimateTokensFromBalance(Math.max(0, prev.balance - spendDelta)),
        freeTokensRemaining: 0,
        totalSpend: prev.totalSpend + spendDelta,
        dailySpend: daily,
        topModels: models,
      };
    });

    fetch('/api/wallet')
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          wallet: {
            balance?: number;
            totalSpend?: number;
            totalRequests?: number;
            totalOutputTokens?: number;
            tokensRemaining?: number;
            freeTokensRemaining?: number;
            deposits?: DepositRecord[];
          } | null
        ) => {
          if (!wallet || typeof wallet.balance !== 'number') return;
          handleWalletSynced({
            balance: wallet.balance,
            totalSpend: wallet.totalSpend ?? 0,
            totalRequests: wallet.totalRequests ?? 0,
            totalOutputTokens: wallet.totalOutputTokens ?? 0,
            tokensRemaining: wallet.tokensRemaining,
            freeTokensRemaining: wallet.freeTokensRemaining,
            deposits: Array.isArray(wallet.deposits) ? wallet.deposits : [],
          });
        }
      )
      .catch(() => {
        // Keep optimistic state if refresh fails
      });
  }

  function handleDiscussModel(model: CerraModel) {
    setFocusModel(model.id);
    setPageDir('up');
    setActiveTab('chat');
  }

  function closeResetPage() {
    setResetFlow(null);
    try {
      window.history.replaceState({}, '', state.authenticated ? '/#dashboard' : '/#login');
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

  // Full-screen password reset page accessed via 20-char slug URL from Resend email
  if (resetFlow) {
    return (
      <ResetPasswordPage
        token={resetFlow.token}
        email={resetFlow.email}
        loading={resetFlow.loading}
        invalidError={resetFlow.invalidError}
        language={state.profile.language}
        onSuccess={handlePasswordUpdated}
        onClose={closeResetPage}
      />
    );
  }

  // Dedicated 404 Not Found page for unknown routes
  if (notFoundPath) {
    return (
      <NotFoundPage
        language={state.profile.language}
        authenticated={Boolean(state.authenticated)}
        pathname={notFoundPath}
        onGoHome={() => {
          setNotFoundPath(null);
          try {
            window.history.replaceState(
              {},
              '',
              state.authenticated ? '/#dashboard' : '/'
            );
          } catch {
            // Ignore history restriction
          }
          if (state.authenticated) {
            setAppView('app');
            setActiveTab('dashboard');
          } else {
            setAppView('landing');
          }
        }}
      />
    );
  }

  // Full-screen separate Terms of Service / Privacy Policy pages
  if (appView === 'terms' || appView === 'privacy') {
    return (
      <LegalPage
        type={appView as LegalPageType}
        language={state.profile.language}
        onBack={() =>
          navigateView(state.authenticated ? 'app' : 'landing', state.authenticated ? 'dashboard' : undefined)
        }
        onSwitchType={(next) => navigateView(next)}
      />
    );
  }

  // Initial Landing Page (clean, concise, zero provider names)
  if (!resetFlow && appView === 'landing') {
    return (
      <>
        {isClerkEnabled && (
          <ClerkAutoSessionSync
            disabled={Boolean(state.authenticated) || Boolean(state.loggedOut) || clerkSignOutPending}
            onSessionRestored={handleAuthSuccess}
          />
        )}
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

  // Login / Sign Up page (skip immediately if already authenticated)
  if (!resetFlow && appView === 'auth' && !state.authenticated) {
    return (
      <>
        {isClerkEnabled && (
          <>
            <ClerkSignOutListener
              pending={clerkSignOutPending}
              onHandled={() => setClerkSignOutPending(false)}
            />
            <ClerkAutoSessionSync
              disabled={Boolean(state.loggedOut) || clerkSignOutPending}
              onSessionRestored={handleAuthSuccess}
            />
          </>
        )}
        <AuthPage
          initialMode={authMode}
          signingOut={clerkSignOutPending}
          onSuccess={handleAuthSuccess}
          onOpenLegal={(type) => navigateView(type)}
          onBackToLanding={() => navigateView('landing')}
        />
      </>
    );
  }

  // Dedicated full-screen Cerra AI page without header or bottom floating pill
  if (!resetFlow && activeTab === 'chat') {
    return (
      <CerraAIView
        language={state.profile.language}
        theme={state.profile.theme || 'light'}
        profile={state.profile}
        balance={state.balance}
        tokensRemaining={estimateTokensFromBalance(state.balance)}
        conversations={state.conversations}
        focusModel={focusModel}
        onClearFocusModel={() => setFocusModel(null)}
        onSaveConversation={handleSaveConversation}
        onClearAllConversations={handleClearAllConversations}
        onRecordUsage={handleRecordUsage}
        onChangeLanguage={(lang) => handleUpdateProfile({ language: lang })}
        onToggleTheme={handleToggleTheme}
        onExit={() => handleTabChange('dashboard')}
        onGoTopupAdd={openTopupAdd}
        onLogout={handleLogout}
      />
    );
  }

  // Dedicated full-screen API Keys page without header or bottom floating pill
  if (!resetFlow && activeTab === 'apikeys') {
    return (
      <ApiKeysView
        language={state.profile.language}
        onBack={() => {
          setPageDir('left');
          setActiveTab('profile');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F7FF] text-[#0D1F18]">
      {/* Smooth Sidebar Navigation (Desktop persistent rail + Mobile drawer) */}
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
      />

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
                    : 'Reset Password'
                  : activeTab === 'dashboard'
                  ? 'Dashboard'
                  : activeTab === 'models'
                  ? modelsFilter === 'top'
                    ? state.profile.language === 'en'
                      ? 'Models · Top'
                      : 'Models · Teratas'
                    : modelsFilter === 'free'
                    ? state.profile.language === 'en'
                      ? 'Models · Free'
                      : 'Models · Gratis'
                    : state.profile.language === 'en'
                    ? 'Models · All'
                    : 'Models · Semua Models'
                  : activeTab === 'topup'
                  ? 'Topup'
                  : activeTab === 'docs'
                  ? state.profile.language === 'en'
                    ? 'Documentation'
                    : 'Dokumentasi'
                  : 'Profile'}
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
            {activeTab === 'dashboard' && (
              <DashboardView
                state={state}
                onGoTopup={openTopupAdd}
                onGoModels={() => handleSelectModelsFilter('all')}
                onGoChat={() => handleTabChange('chat')}
                onGoApiKeys={openApiKeysPage}
                onGoDocs={() => {
                  setPageDir('up');
                  setActiveTab('docs');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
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
              />
            )}
            {activeTab === 'profile' && (
              <ProfileView
                state={state}
                onUpdateProfile={handleUpdateProfile}
                onRevokeSession={handleRevokeSession}
                onOpenApiKeys={openApiKeysPage}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
