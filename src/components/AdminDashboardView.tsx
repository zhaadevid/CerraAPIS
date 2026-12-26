import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  Coins,
  LogOut,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Tag,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  HandleSSOCallback,
  useAuth,
  useClerk,
  useSignIn,
  useUser,
} from '@clerk/react';
import { CERRA_LOGO_URL } from '../lib/assets';
import { formatCompactNumber, formatIDR } from '../lib/store';

export const ADMIN_ALLOWED_EMAIL = 'azhapranaja17@gmail.com';
const CLERK_ENABLED = Boolean(
  typeof import.meta.env.VITE_CLERK_PUBLISHABLE_KEY === 'string' &&
    import.meta.env.VITE_CLERK_PUBLISHABLE_KEY.trim()
);

interface AdminKpis {
  totalUsers: number;
  telegramVerifiedCount: number;
  totalDepositsIdr: number;
  completedDepositsCount: number;
  totalBalanceIdr: number;
  totalSpendIdr: number;
  totalRequests: number;
  totalBonusRemaining: number;
  activeApiKeysCount: number;
  activePromoCount: number;
}

interface RealtimePoint {
  key: string;
  label: string;
  requests: number;
  tokens: number;
  spendIdr: number;
  revenueIdr: number;
}

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  balanceIdr: number;
  freeTokensRemaining: number;
  freeTokensLimit: number;
  bonusTokensRemaining: number;
  telegramVerified: boolean;
  telegramStatus: 'unverified' | 'pending' | 'verified';
  telegramUsername: string | null;
  totalRequests: number;
  totalOutputTokens: number;
  totalSpendIdr: number;
  depositsCount: number;
  totalDepositedIdr: number;
  createdAt: string;
}

interface AdminDepositRow {
  id: string;
  reference: string;
  userEmail: string;
  method: string;
  amount: number;
  promoCode: string | null;
  status: string;
  date: string;
}

interface AdminUsageRow {
  id: string;
  modelId: string;
  provider: string;
  tokens: number;
  costIdr: number;
  email: string;
  createdAt: string;
}

interface AdminPromoRow {
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minAmount: number;
  maxDiscount: number | null;
  label: string;
  active: boolean;
  expiresAt: string | null;
  maxUses: number | null;
  usedCount: number;
  source: 'admin' | 'env';
  expired: boolean;
  exhausted: boolean;
  status: 'active' | 'inactive' | 'expired' | 'exhausted';
  createdAt: string;
}

interface AdminOverviewResponse {
  ok: boolean;
  timestamp: string;
  kpis: AdminKpis;
  realtimeSeries: RealtimePoint[];
  users: AdminUserRow[];
  recentDeposits: AdminDepositRow[];
  recentUsage: AdminUsageRow[];
  topModels: Array<{
    modelId: string;
    provider: string;
    requests: number;
    tokens: number;
    costIdr: number;
  }>;
  promos: AdminPromoRow[];
  systemHealth: {
    uptimeSeconds: number;
    memoryRssMb: number;
    nodeVersion: string;
    supabaseConfigured: boolean;
    clerkConfigured: boolean;
    telegramBotConfigured: boolean;
    openrouterConfigured: boolean;
    qrisConfigured: boolean;
    modelsCachedCount: number;
  };
}

type AdminSection = 'monitor' | 'users' | 'promos';

const DURATION_PRESETS = [
  { label: '1 Jam', hours: 1 },
  { label: '6 Jam', hours: 6 },
  { label: '12 Jam', hours: 12 },
  { label: '24 Jam', hours: 24 },
  { label: '3 Hari', hours: 72 },
  { label: '7 Hari', hours: 168 },
  { label: '30 Hari', hours: 720 },
  { label: 'Tanpa Batas', hours: 0 },
  { label: 'Custom Jam', hours: -1 },
];

const GoogleIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" {...props}>
    <path
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      fill="#4285F4"
    />
    <path
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.16v2.84C3.99 20.53 7.7 23 12 23z"
      fill="#34A853"
    />
    <path
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.16C1.43 8.55 1 10.22 1 12s.43 3.45 1.16 4.93l3.68-2.84z"
      fill="#FBBC05"
    />
    <path
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.16 7.07l3.68 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      fill="#EA4335"
    />
  </svg>
);

function formatPromoExpiry(expiresAt: string | null): string {
  if (!expiresAt) return 'Tanpa batas';
  const ms = Date.parse(expiresAt);
  if (!Number.isFinite(ms)) return '-';
  const diff = ms - Date.now();
  if (diff <= 0) return 'Kedaluwarsa';
  const mins = Math.ceil(diff / 60_000);
  if (mins < 60) return `${mins} mnt lagi`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 48) return `${hrs} jam lagi`;
  const days = Math.floor(hrs / 24);
  return `${days} hari lagi`;
}

function formatUptime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h > 0) return `${h}j ${m}m`;
  return `${m}m`;
}

function ClerkAdminAuthGate({
  onAuthorized,
}: {
  onAuthorized: (user: { email: string; name?: string; avatarUrl?: string | null }) => void;
}) {
  const { signIn } = useSignIn();
  const { signOut } = useClerk();
  const { isSignedIn, getToken } = useAuth();
  const { user } = useUser();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isSsoCallback, setIsSsoCallback] = useState<boolean>(() => {
    try {
      return window.location.pathname === '/sso-callback';
    } catch {
      return false;
    }
  });
  const syncedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isSignedIn || !user) return;
    const primaryEmail = user.primaryEmailAddress?.emailAddress?.trim().toLowerCase() || '';
    if (!primaryEmail) return;
    if (syncedIdRef.current === `${user.id}:${primaryEmail}`) return;
    syncedIdRef.current = `${user.id}:${primaryEmail}`;

    if (primaryEmail !== ADMIN_ALLOWED_EMAIL) {
      setError(`Akun ${primaryEmail} ditolak. Hanya ${ADMIN_ALLOWED_EMAIL} yang dapat masuk.`);
      return;
    }

    setLoading(true);
    setError('');
    void (async () => {
      try {
        const token = await getToken();
        const res = await fetch('/api/admin/auth/clerk-sync', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ email: primaryEmail }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          user?: { email: string; name?: string; avatarUrl?: string | null };
        };
        if (!res.ok || !json.ok || !json.user) {
          setError(json.error || 'Akses admin ditolak oleh server.');
          return;
        }
        onAuthorized(json.user);
      } catch {
        setError('Gagal memverifikasi sesi Google dengan server.');
      } finally {
        setLoading(false);
      }
    })();
  }, [isSignedIn, user, getToken, onAuthorized]);

  async function handleGoogleAdminLogin() {
    setError('');
    if (!signIn) return;
    setLoading(true);
    try {
      sessionStorage.setItem('cerra_admin_sso_pending', '1');
      const targetRedirect = `${window.location.origin}/role/admin`;
      const { error: ssoErr } = await signIn.sso({
        strategy: 'oauth_google',
        redirectUrl: targetRedirect,
        redirectCallbackUrl: `${window.location.origin}/sso-callback`,
      });
      if (ssoErr) {
        setError('Gagal memulai login Google.');
        setLoading(false);
      }
    } catch {
      setError('Gagal memulai login Google.');
      setLoading(false);
    }
  }

  async function handleSwitchGoogleAccount() {
    setError('');
    syncedIdRef.current = null;
    try {
      await signOut();
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // Ignore cleanup errors
    }
  }

  if (isSsoCallback) {
    const dest = '/role/admin';
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F7FF] px-6 text-center text-[#0D1F18]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#064734]/20 border-t-[#064734]" />
        <p className="mt-4 text-sm font-medium">Memverifikasi akun Google Admin...</p>
        <HandleSSOCallback
          navigateToApp={() => {
            window.history.replaceState({}, '', dest);
            setIsSsoCallback(false);
          }}
          navigateToSignIn={() => {
            window.history.replaceState({}, '', dest);
            setIsSsoCallback(false);
          }}
          navigateToSignUp={() => {
            window.history.replaceState({}, '', dest);
            setIsSsoCallback(false);
          }}
        />
      </div>
    );
  }

  const wrongSignedEmail =
    isSignedIn &&
    user?.primaryEmailAddress?.emailAddress &&
    user.primaryEmailAddress.emailAddress.trim().toLowerCase() !== ADMIN_ALLOWED_EMAIL;

  return (
    <AdminLoginShell
      loading={loading}
      error={error}
      clerkConfigured={true}
      showSwitchAccount={Boolean(wrongSignedEmail)}
      onGoogleLogin={() => void handleGoogleAdminLogin()}
      onSwitchAccount={() => void handleSwitchGoogleAccount()}
    />
  );
}

function AdminLoginShell({
  loading,
  error,
  clerkConfigured,
  showSwitchAccount = false,
  onGoogleLogin,
  onSwitchAccount,
}: {
  loading: boolean;
  error: string;
  clerkConfigured: boolean;
  showSwitchAccount?: boolean;
  onGoogleLogin: () => void;
  onSwitchAccount?: () => void;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F7FF] px-4 py-12 text-[#0D1F18]">
      <div className="w-full max-w-md rounded-3xl border border-[#E2E4EC] bg-white p-8 shadow-[0_24px_60px_-30px_rgba(6,71,52,0.28)]">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-black">
            <img src={CERRA_LOGO_URL} alt="Cerra API" className="h-full w-full object-cover" />
          </span>
          <div>
            <p className="text-sm font-bold text-[#064734]">Cerra Admin</p>
            <p className="font-mono text-[11px] text-[#52605A]">/role/admin</p>
          </div>
        </div>

        <h1 className="mt-7 text-2xl font-bold tracking-tight text-[#0D1F18]">
          Masuk Admin Portal
        </h1>
        <p className="mt-1.5 text-sm text-[#52605A]">
          Khusus akun Google terotorisasi.
        </p>

        {!clerkConfigured && (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            Konfigurasikan <span className="font-mono font-semibold">VITE_CLERK_PUBLISHABLE_KEY</span> dan{' '}
            <span className="font-mono font-semibold">CLERK_SECRET_KEY</span> untuk mengaktifkan Login Google Admin.
          </div>
        )}

        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          disabled={loading || !clerkConfigured}
          onClick={onGoogleLogin}
          className="mt-6 flex h-12 w-full items-center justify-center gap-3 rounded-full border border-[#E2E4EC] bg-white px-6 text-sm font-semibold text-[#0D1F18] transition-all hover:border-[#064734]/40 hover:bg-[#F7F7FF] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55"
        >
          <GoogleIcon className="h-5 w-5" />
          <span>{loading ? 'Memverifikasi...' : 'Login with Google'}</span>
        </button>

        {showSwitchAccount && onSwitchAccount && (
          <button
            type="button"
            onClick={onSwitchAccount}
            className="mt-3 w-full rounded-full border border-[#E2E4EC] py-2.5 text-xs font-medium text-[#52605A] transition-colors hover:text-[#064734]"
          >
            Ganti Akun Google
          </button>
        )}

        <div className="mt-6 flex items-center gap-2 border-t border-[#ECEEF3] pt-4 text-[11px] text-[#52605A]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#064734]" />
          <span>Akses terbatas: {ADMIN_ALLOWED_EMAIL}</span>
        </div>
      </div>
    </div>
  );
}

function ClerkSignOutBridge({
  onDone,
}: {
  onDone: () => void;
}) {
  const { signOut } = useClerk();
  useEffect(() => {
    void signOut().catch(() => {}).finally(onDone);
  }, [signOut, onDone]);
  return null;
}

export function AdminDashboardView() {
  const [authChecking, setAuthChecking] = useState(true);
  const [adminUser, setAdminUser] = useState<{
    email: string;
    name?: string;
    avatarUrl?: string | null;
  } | null>(null);
  const [signingOutClerk, setSigningOutClerk] = useState(false);

  const [section, setSection] = useState<AdminSection>('monitor');
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  const [overviewError, setOverviewError] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [userQuery, setUserQuery] = useState('');

  // Promo Creator State
  const [promoCode, setPromoCode] = useState('');
  const [promoType, setPromoType] = useState<'percent' | 'fixed'>('percent');
  const [promoValue, setPromoValue] = useState('20');
  const [promoDurationHours, setPromoDurationHours] = useState<number>(24);
  const [customHours, setCustomHours] = useState('48');
  const [promoMinAmount, setPromoMinAmount] = useState('10000');
  const [promoMaxDiscount, setPromoMaxDiscount] = useState('');
  const [promoMaxUses, setPromoMaxUses] = useState('');
  const [promoLabel, setPromoLabel] = useState('');
  const [promoSubmitting, setPromoSubmitting] = useState(false);
  const [promoFeedback, setPromoFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    const prev = document.title;
    document.title = 'Cerra Admin — /role/admin';
    return () => {
      document.title = prev;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/me', { credentials: 'include' })
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as {
          ok?: boolean;
          admin?: boolean;
          user?: { email: string; name?: string; avatarUrl?: string | null };
        };
      })
      .then((json) => {
        if (!active) return;
        if (json?.ok && json.admin && json.user?.email.toLowerCase() === ADMIN_ALLOWED_EMAIL) {
          setAdminUser(json.user);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAuthChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchOverview = useCallback(async (silent = false) => {
    if (!silent) setLoadingOverview(true);
    try {
      const res = await fetch('/api/admin/overview', { credentials: 'include' });
      const json = (await res.json().catch(() => null)) as AdminOverviewResponse | { error?: string } | null;
      if (res.status === 401 || res.status === 403) {
        setAdminUser(null);
        setOverview(null);
        return;
      }
      if (!res.ok || !json || !('kpis' in json)) {
        setOverviewError((json as { error?: string } | null)?.error || 'Gagal memuat metrik admin.');
        return;
      }
      setOverview(json);
      setOverviewError('');
    } catch {
      setOverviewError('Koneksi ke server terputus.');
    } finally {
      if (!silent) setLoadingOverview(false);
    }
  }, []);

  useEffect(() => {
    if (!adminUser) return;
    void fetchOverview(false);
  }, [adminUser, fetchOverview]);

  useEffect(() => {
    if (!adminUser || !autoRefresh) return;
    const id = window.setInterval(() => {
      void fetchOverview(true);
    }, 5000);
    return () => window.clearInterval(id);
  }, [adminUser, autoRefresh, fetchOverview]);

  const filteredUsers = useMemo(() => {
    if (!overview) return [];
    const q = userQuery.trim().toLowerCase();
    if (!q) return overview.users;
    return overview.users.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q) ||
        (u.telegramUsername || '').toLowerCase().includes(q)
    );
  }, [overview, userQuery]);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
    sessionStorage.removeItem('cerra_admin_sso_pending');
    if (CLERK_ENABLED) {
      setSigningOutClerk(true);
    }
    setAdminUser(null);
    setOverview(null);
  }

  async function handleCreatePromo(e: FormEvent) {
    e.preventDefault();
    setPromoFeedback(null);
    const cleanCode = promoCode.trim().toUpperCase();
    if (!cleanCode) {
      setPromoFeedback({ ok: false, text: 'Masukkan kode promo.' });
      return;
    }

    const effectiveHours =
      promoDurationHours === -1 ? Math.max(1, Number(customHours) || 1) : promoDurationHours;

    setPromoSubmitting(true);
    try {
      const res = await fetch('/api/admin/promos', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: cleanCode,
          type: promoType,
          value: Number(promoValue),
          minAmount: Number(promoMinAmount) || 10000,
          maxDiscount: promoMaxDiscount ? Number(promoMaxDiscount) : null,
          maxUses: promoMaxUses ? Number(promoMaxUses) : null,
          durationHours: effectiveHours,
          label: promoLabel.trim(),
          active: true,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setPromoFeedback({ ok: false, text: json.error || 'Gagal membuat promo.' });
        return;
      }
      setPromoFeedback({ ok: true, text: `Kode ${cleanCode} aktif.` });
      setPromoCode('');
      setPromoLabel('');
      setPromoMaxDiscount('');
      setPromoMaxUses('');
      await fetchOverview(true);
    } catch {
      setPromoFeedback({ ok: false, text: 'Gagal menghubungi server.' });
    } finally {
      setPromoSubmitting(false);
    }
  }

  async function handleTogglePromo(code: string, active: boolean) {
    await fetch(`/api/admin/promos/${encodeURIComponent(code)}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !active }),
    }).catch(() => {});
    await fetchOverview(true);
  }

  async function handleDeletePromo(code: string) {
    await fetch(`/api/admin/promos/${encodeURIComponent(code)}`, {
      method: 'DELETE',
      credentials: 'include',
    }).catch(() => {});
    await fetchOverview(true);
  }

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F7FF] text-[#0D1F18]">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#064734]/20 border-t-[#064734]" />
      </div>
    );
  }

  if (!adminUser) {
    return (
      <>
        {signingOutClerk && CLERK_ENABLED && (
          <ClerkSignOutBridge onDone={() => setSigningOutClerk(false)} />
        )}
        {CLERK_ENABLED ? (
          <ClerkAdminAuthGate onAuthorized={(u) => setAdminUser(u)} />
        ) : (
          <AdminLoginShell
            loading={false}
            error=""
            clerkConfigured={false}
            onGoogleLogin={() => {}}
          />
        )}
      </>
    );
  }

  const kpis = overview?.kpis;
  const health = overview?.systemHealth;

  return (
    <div className="min-h-screen bg-[#F7F7FF] text-[#0D1F18]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-[#E2E4EC] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-black">
              <img src={CERRA_LOGO_URL} alt="Cerra Admin" className="h-full w-full object-cover" />
            </span>
            <div>
              <p className="text-sm font-bold text-[#064734]">Cerra Admin</p>
              <p className="font-mono text-[10px] text-[#52605A]">/role/admin</p>
            </div>
          </div>

          <nav className="flex items-center gap-1 rounded-full border border-[#E2E4EC] bg-[#F7F7FF] p-1">
            {(
              [
                ['monitor', 'Pemantauan', Activity],
                ['users', 'Users', Users],
                ['promos', 'Kode Promo', Tag],
              ] as const
            ).map(([key, label, Icon]) => {
              const active = section === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSection(key)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[#064734] text-white'
                      : 'text-[#52605A] hover:text-[#064734]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoRefresh((v) => !v)}
              title="Auto update 5 detik"
              className={`hidden h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium sm:inline-flex ${
                autoRefresh
                  ? 'border-[#064734]/25 bg-[#E6F0EC] text-[#064734]'
                  : 'border-[#E2E4EC] bg-white text-[#52605A]'
              }`}
            >
              {autoRefresh ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              <span>{autoRefresh ? 'Live 5s' : 'Paused'}</span>
            </button>

            <button
              type="button"
              onClick={() => void fetchOverview(false)}
              aria-label="Refresh"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E4EC] bg-white text-[#52605A] hover:border-[#064734]/40 hover:text-[#064734]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingOverview ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E2E4EC] bg-white px-3 text-xs font-medium text-[#52605A] hover:border-red-300 hover:text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-7 sm:px-6 lg:px-8">
        {overviewError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {overviewError}
          </div>
        )}

        {/* Top KPI Row */}
        <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E2E4EC] bg-white p-5">
            <div className="flex items-center justify-between text-xs text-[#52605A]">
              <span>Total User</span>
              <Users className="h-4 w-4 text-[#064734]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
              {kpis ? kpis.totalUsers.toLocaleString('id-ID') : '—'}
            </p>
            <p className="mt-1 text-[11px] text-[#52605A]">
              {kpis ? `${kpis.telegramVerifiedCount} Telegram verified` : 'Memuat'}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E2E4EC] bg-white p-5">
            <div className="flex items-center justify-between text-xs text-[#52605A]">
              <span>Total Deposit</span>
              <Wallet className="h-4 w-4 text-[#064734]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#064734]">
              {kpis ? formatIDR(kpis.totalDepositsIdr) : '—'}
            </p>
            <p className="mt-1 text-[11px] text-[#52605A]">
              {kpis ? `${kpis.completedDepositsCount} transaksi QRIS` : 'Memuat'}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E2E4EC] bg-white p-5">
            <div className="flex items-center justify-between text-xs text-[#52605A]">
              <span>Request Gateway</span>
              <Activity className="h-4 w-4 text-[#064734]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
              {kpis ? formatCompactNumber(kpis.totalRequests) : '—'}
            </p>
            <p className="mt-1 text-[11px] text-[#52605A]">
              {kpis ? `${kpis.activeApiKeysCount} API key aktif` : 'Memuat'}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E2E4EC] bg-white p-5">
            <div className="flex items-center justify-between text-xs text-[#52605A]">
              <span>Sisa Bonus Token</span>
              <Coins className="h-4 w-4 text-[#064734]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
              {kpis ? formatCompactNumber(kpis.totalBonusRemaining) : '—'}
            </p>
            <p className="mt-1 text-[11px] text-[#52605A]">
              {kpis ? `${kpis.activePromoCount} promo aktif` : 'Memuat'}
            </p>
          </div>
        </section>

        {/* SECTION: MONITORING & REAL-TIME CHARTS */}
        {section === 'monitor' && (
          <>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Real-time Requests & Tokens Chart */}
              <div className="rounded-2xl border border-[#E2E4EC] bg-white p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-[#0D1F18]">
                      Trafik Real-Time (12 Jam)
                    </h2>
                    <p className="text-xs text-[#52605A]">Request per jam</p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#064734]">
                    Auto Update
                  </span>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={overview?.realtimeSeries || []}>
                      <defs>
                        <linearGradient id="adminReqGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#064734" stopOpacity={0.32} />
                          <stop offset="100%" stopColor="#064734" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 4" stroke="#E8EAEF" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#52605A' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: '#52605A' }} axisLine={false} tickLine={false} width={38} allowDecimals={false} />
                      <Tooltip
                        formatter={(val: unknown, name: unknown) => [
                          Number(val).toLocaleString('id-ID'),
                          name === 'requests' ? 'Request' : 'Token',
                        ]}
                      />
                      <Area
                        type="monotone"
                        dataKey="requests"
                        stroke="#064734"
                        strokeWidth={2.5}
                        fill="url(#adminReqGrad)"
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Real-time Revenue & Spend Chart */}
              <div className="rounded-2xl border border-[#E2E4EC] bg-white p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-[#0D1F18]">
                      Deposit & Pemakaian (IDR)
                    </h2>
                    <p className="text-xs text-[#52605A]">Arus masuk QRIS vs biaya</p>
                  </div>
                  <span className="font-mono text-xs text-[#52605A]">
                    {overview?.timestamp
                      ? new Date(overview.timestamp).toLocaleTimeString('id-ID')
                      : ''}
                  </span>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview?.realtimeSeries || []}>
                      <CartesianGrid strokeDasharray="3 4" stroke="#E8EAEF" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#52605A' }} axisLine={false} tickLine={false} />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#52605A' }}
                        axisLine={false}
                        tickLine={false}
                        width={52}
                        tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : `${v}`)}
                      />
                      <Tooltip
                        formatter={(val: unknown, name: unknown) => [
                          formatIDR(Number(val)),
                          name === 'revenueIdr' ? 'Deposit' : 'Pemakaian',
                        ]}
                      />
                      <Bar dataKey="revenueIdr" fill="#064734" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                      <Bar dataKey="spendIdr" fill="#7FB5A0" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* System Health + Recent Activity */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="rounded-2xl border border-[#E2E4EC] bg-white p-5 lg:col-span-4">
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4 text-[#064734]" />
                  <h3 className="text-sm font-semibold">Status Layanan</h3>
                </div>
                <div className="mt-4 space-y-2.5 text-xs">
                  {[
                    ['Database Supabase', health?.supabaseConfigured],
                    ['Google Auth Clerk', health?.clerkConfigured],
                    ['Bot Telegram', health?.telegramBotConfigured],
                    ['Gateway Model AI', health?.openrouterConfigured],
                    ['Pembayaran QRIS', health?.qrisConfigured],
                  ].map(([label, ok]) => (
                    <div key={String(label)} className="flex items-center justify-between border-b border-[#ECEEF3] pb-2">
                      <span className="text-[#52605A]">{label}</span>
                      <span className={`font-semibold ${ok ? 'text-[#064734]' : 'text-amber-700'}`}>
                        {ok ? 'Aktif' : 'Lokal / Belum Set'}
                      </span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[#52605A]">Uptime · RAM</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {health ? `${formatUptime(health.uptimeSeconds)} · ${health.memoryRssMb} MB` : '—'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E2E4EC] bg-white p-5 lg:col-span-8">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Aktivitas Model Terbaru</h3>
                  <span className="font-mono text-xs text-[#52605A]">
                    {overview?.recentUsage.length || 0} log
                  </span>
                </div>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#ECEEF3] text-[#52605A]">
                        <th className="py-2 pr-3 font-medium">User</th>
                        <th className="py-2 pr-3 font-medium">Model</th>
                        <th className="py-2 pr-3 font-medium text-right">Token</th>
                        <th className="py-2 font-medium text-right">Biaya</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECEEF3]">
                      {(overview?.recentUsage || []).slice(0, 8).map((u) => (
                        <tr key={u.id}>
                          <td className="py-2.5 pr-3 font-mono text-[11px]">{u.email}</td>
                          <td className="py-2.5 pr-3 font-mono text-[11px] text-[#064734]">{u.modelId}</td>
                          <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                            {formatCompactNumber(u.tokens)}
                          </td>
                          <td className="py-2.5 text-right font-mono tabular-nums">
                            {u.costIdr > 0 ? formatIDR(u.costIdr) : 'Gratis'}
                          </td>
                        </tr>
                      ))}
                      {(!overview || overview.recentUsage.length === 0) && (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-[#52605A]">
                            Belum ada log request terbaru.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        )}

        {/* SECTION: USERS DIRECTORY */}
        {section === 'users' && (
          <section className="rounded-2xl border border-[#E2E4EC] bg-white p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold">Kumpulan User</h2>
                <p className="text-xs text-[#52605A]">
                  Total {filteredUsers.length} akun terdaftar
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#52605A]" />
                <input
                  type="text"
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  placeholder="Cari email atau nama..."
                  className="h-10 w-full rounded-xl border border-[#E2E4EC] bg-[#F7F7FF] pr-3 pl-9 text-xs text-[#0D1F18] focus:border-[#064734] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#ECEEF3] text-[#52605A]">
                    <th className="py-2.5 pr-4 font-medium">User</th>
                    <th className="py-2.5 pr-4 font-medium">Telegram</th>
                    <th className="py-2.5 pr-4 font-medium text-right">Saldo IDR</th>
                    <th className="py-2.5 pr-4 font-medium text-right">Token Gratis</th>
                    <th className="py-2.5 pr-4 font-medium text-right">Bonus</th>
                    <th className="py-2.5 font-medium text-right">Request</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEEF3]">
                  {filteredUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-[#0D1F18]">{u.name}</p>
                        <p className="font-mono text-[11px] text-[#52605A]">{u.email}</p>
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            u.telegramVerified
                              ? 'bg-[#E6F0EC] text-[#064734]'
                              : u.telegramStatus === 'pending'
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-[#F7F7FF] text-[#52605A]'
                          }`}
                        >
                          {u.telegramVerified
                            ? u.telegramUsername
                              ? `@${u.telegramUsername}`
                              : 'Verified'
                            : u.telegramStatus === 'pending'
                            ? 'Pending'
                            : 'Belum'}
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-right font-mono font-semibold tabular-nums">
                        {formatIDR(u.balanceIdr)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums">
                        {formatCompactNumber(u.freeTokensRemaining)} / {formatCompactNumber(u.freeTokensLimit)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-[#064734]">
                        {u.bonusTokensRemaining > 0 ? formatCompactNumber(u.bonusTokensRemaining) : '—'}
                      </td>
                      <td className="py-3 text-right font-mono tabular-nums">
                        {u.totalRequests.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#52605A]">
                        Belum ada user yang cocok.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* SECTION: PROMO CODES WITH DURATION */}
        {section === 'promos' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Create Promo Form */}
            <form
              onSubmit={(e) => void handleCreatePromo(e)}
              className="space-y-4 rounded-2xl border border-[#E2E4EC] bg-white p-5 lg:col-span-5"
            >
              <div className="flex items-center gap-2">
                <Plus className="h-4 w-4 text-[#064734]" />
                <h2 className="text-base font-semibold">Buat Kode Promo</h2>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#52605A]">Kode Promo</label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                  placeholder="Contoh: CERRA25"
                  className="h-11 w-full rounded-xl border border-[#E2E4EC] bg-[#F7F7FF] px-3.5 font-mono text-sm uppercase focus:border-[#064734] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#52605A]">Tipe Diskon</label>
                  <select
                    value={promoType}
                    onChange={(e) => setPromoType(e.target.value === 'fixed' ? 'fixed' : 'percent')}
                    className="h-11 w-full rounded-xl border border-[#E2E4EC] bg-[#F7F7FF] px-3 text-xs font-medium focus:border-[#064734] focus:bg-white focus:outline-none"
                  >
                    <option value="percent">Persen (%)</option>
                    <option value="fixed">Nominal (Rp)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#52605A]">
                    {promoType === 'percent' ? 'Diskon (%)' : 'Potongan (Rp)'}
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={promoType === 'percent' ? 90 : 990000}
                    value={promoValue}
                    onChange={(e) => setPromoValue(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#E2E4EC] bg-[#F7F7FF] px-3.5 font-mono text-sm focus:border-[#064734] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#52605A]">
                  <Clock className="h-3.5 w-3.5 text-[#064734]" />
                  <span>Berapa Lama Code</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {DURATION_PRESETS.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setPromoDurationHours(opt.hours)}
                      className={`h-9 rounded-xl border px-2 text-xs font-medium transition-colors ${
                        promoDurationHours === opt.hours
                          ? 'border-[#064734] bg-[#064734] text-white'
                          : 'border-[#E2E4EC] bg-[#F7F7FF] text-[#0D1F18] hover:border-[#064734]/40'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {promoDurationHours === -1 && (
                  <input
                    type="number"
                    min={1}
                    value={customHours}
                    onChange={(e) => setCustomHours(e.target.value)}
                    placeholder="Durasi dalam jam (mis. 48)"
                    className="mt-2 h-10 w-full rounded-xl border border-[#E2E4EC] bg-[#F7F7FF] px-3.5 font-mono text-xs focus:border-[#064734] focus:bg-white focus:outline-none"
                  />
                )}
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#52605A]">Min Topup</label>
                  <input
                    type="number"
                    min={10000}
                    max={1000000}
                    value={promoMinAmount}
                    onChange={(e) => setPromoMinAmount(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E2E4EC] bg-[#F7F7FF] px-3 font-mono text-xs focus:border-[#064734] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#52605A]">Maks Diskon</label>
                  <input
                    type="number"
                    min={1000}
                    value={promoMaxDiscount}
                    onChange={(e) => setPromoMaxDiscount(e.target.value)}
                    placeholder="Opsional"
                    className="h-10 w-full rounded-xl border border-[#E2E4EC] bg-[#F7F7FF] px-3 font-mono text-xs focus:border-[#064734] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[#52605A]">Batas Pakai</label>
                  <input
                    type="number"
                    min={1}
                    value={promoMaxUses}
                    onChange={(e) => setPromoMaxUses(e.target.value)}
                    placeholder="Tak terbatas"
                    className="h-10 w-full rounded-xl border border-[#E2E4EC] bg-[#F7F7FF] px-3 font-mono text-xs focus:border-[#064734] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#52605A]">Label Promo</label>
                <input
                  type="text"
                  maxLength={80}
                  value={promoLabel}
                  onChange={(e) => setPromoLabel(e.target.value)}
                  placeholder="Mis. Promo Akhir Tahun"
                  className="h-10 w-full rounded-xl border border-[#E2E4EC] bg-[#F7F7FF] px-3.5 text-xs focus:border-[#064734] focus:bg-white focus:outline-none"
                />
              </div>

              {promoFeedback && (
                <p
                  className={`flex items-center gap-1.5 text-xs font-medium ${
                    promoFeedback.ok ? 'text-[#064734]' : 'text-red-700'
                  }`}
                >
                  {promoFeedback.ok ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  )}
                  <span>{promoFeedback.text}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={promoSubmitting}
                className="h-11 w-full rounded-full bg-[#064734] text-xs font-semibold text-white transition-colors hover:bg-[#043627] disabled:opacity-60"
              >
                {promoSubmitting ? 'Menyimpan...' : 'Simpan Kode Promo'}
              </button>
            </form>

            {/* Existing Promos List */}
            <div className="rounded-2xl border border-[#E2E4EC] bg-white p-5 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">Daftar Kode Promo</h2>
                <span className="font-mono text-xs text-[#52605A]">
                  {overview?.promos.length || 0} kode
                </span>
              </div>

              <div className="mt-4 divide-y divide-[#ECEEF3]">
                {(overview?.promos || []).map((p) => (
                  <div key={p.code} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#0D1F18]">{p.code}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            p.status === 'active'
                              ? 'bg-[#E6F0EC] text-[#064734]'
                              : p.status === 'expired' || p.status === 'exhausted'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-[#F7F7FF] text-[#52605A]'
                          }`}
                        >
                          {p.status === 'active'
                            ? 'Aktif'
                            : p.status === 'expired'
                            ? 'Kedaluwarsa'
                            : p.status === 'exhausted'
                            ? 'Kuota Habis'
                            : 'Nonaktif'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#52605A]">
                        {p.label} · {formatPromoExpiry(p.expiresAt)} · Dipakai{' '}
                        <span className="font-mono">
                          {p.usedCount}
                          {p.maxUses ? `/${p.maxUses}` : ''}
                        </span>
                      </p>
                    </div>

                    {p.source === 'admin' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleTogglePromo(p.code, p.active)}
                          className="h-8 rounded-full border border-[#E2E4EC] px-3 text-xs font-medium text-[#0D1F18] hover:border-[#064734]/40 hover:text-[#064734]"
                        >
                          {p.active ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus ${p.code}`}
                          onClick={() => void handleDeletePromo(p.code)}
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E4EC] text-[#52605A] hover:border-red-300 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                {(!overview || overview.promos.length === 0) && (
                  <p className="py-10 text-center text-xs text-[#52605A]">
                    Belum ada kode promo. Buat kode baru di sebelah kiri.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
