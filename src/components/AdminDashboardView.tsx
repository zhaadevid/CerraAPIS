import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { ScreenSkeleton } from './ScreenSkeleton';
import { GoogleIcon } from './GoogleIcon';
import {
  Activity,
  AlertCircle,
  Ban,
  Boxes,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Coins,
  Copy,
  Gift,
  KeyRound,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  Send,
  Server,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Trash2,
  Users,
  Wallet,
  X,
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
  useSignUp,
  useUser,
} from '@clerk/react';
import { CERRA_LOGO_URL } from '../lib/assets';
import { formatCompactNumber, formatIDR, formatTokens } from '../lib/store';
import { cleanModelName, formatPerMillionIdr } from '../lib/modelGroups';
import { ProviderLogo } from './ProviderLogo';
import {
  clearAdminClerkOwnerIfSet,
  clearAdminSsoFlags,
  extractClerkErrorMessage,
  isAdminClerkOwner,
  isExistingSessionClerkError,
  markAdminClerkOwner,
  resolveClerkGoogleTransfer,
  setAdminSsoFlags,
  waitForClerkToken,
} from '../lib/clerkSso';

const CLERK_ENABLED = Boolean(
  typeof import.meta.env.VITE_CLERK_PUBLISHABLE_KEY === 'string' &&
    import.meta.env.VITE_CLERK_PUBLISHABLE_KEY.trim()
);

const ADMIN_SECTION_STORAGE_KEY = 'cerra_admin_section';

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
  banned?: boolean;
  banReason?: string | null;
  bannedUntil?: string | null;
}

interface AdminApiKeyRow {
  id: string;
  name: string;
  prefix: string;
  last4: string;
  ownerEmail: string | null;
  rateLimitPerMin: number | null;
  expiresAt: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  requestCount: number;
  revoked: boolean;
  expired: boolean;
  status: 'active' | 'expired' | 'revoked';
}

interface AdminProviderRow {
  id: string;
  name: string;
  baseUrl: string;
  tier: 'paid' | 'free';
  apiKeyMask: string;
  enabled: boolean;
  status?: 'active' | 'nonactive';
  modelCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;
  createdAt: string;
  detectedCapabilities: Array<{ name: string; count: number }>;
  sampleModels: Array<{
    id: string;
    name: string;
    tier: 'paid' | 'free';
    status?: 'active' | 'nonactive';
    capabilities: string[];
    contextLength: number;
    inputPrice?: string;
    outputPrice?: string;
  }>;
}

interface AdminModelRow {
  id: string;
  upstreamId: string;
  name: string;
  provider: string;
  group: string;
  providerId: string;
  providerName: string;
  providerBaseUrl: string;
  providerStatus: 'active' | 'nonactive';
  sourceGroupKey: string;
  sourceGroupLabel: string;
  tier: 'paid' | 'free';
  status: 'active' | 'nonactive';
  effectivelyLive: boolean;
  contextLength: number;
  maxOutputTokens: number | null;
  inputPrice: string;
  outputPrice: string;
  capabilities: string[];
  created: number;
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

interface AdminGiftRow {
  id: string;
  mode: 'single' | 'all';
  targetLabel: string;
  recipientCount: number;
  amountPerUser: number;
  totalTokens: number;
  note: string | null;
  sentBy: string;
  createdAt: string;
}

interface AdminTrafficSource {
  ip: string;
  email: string | null;
  req1m: number;
  req5m: number;
  blocked1m: number;
  errors1m: number;
  uniquePaths: number;
  lastPath: string;
  lastSeenAt: string;
  status: 'normal' | 'suspect' | 'attack';
  ipBlocked: boolean;
}

interface AdminTrafficBlockedIp {
  ip: string;
  reason: string;
  blockedAt: string;
  expiresAt: string | null;
  blockedBy: string;
}

interface AdminTrafficMonitor {
  threatLevel: 'normal' | 'elevated' | 'critical';
  rpsNow: number;
  peakRps: number;
  rpm1m: number;
  total5m: number;
  uniqueIps1m: number;
  uniqueUsers1m: number;
  blocked1m: number;
  errors1m: number;
  alerts: string[];
  timeline: Array<{ ts?: number; label: string; requests: number; blocked: number; errors: number }>;
  topSources: AdminTrafficSource[];
  topEndpoints: Array<{ path: string; count: number; blocked: number; errors: number }>;
  blockedIps: AdminTrafficBlockedIp[];
}

function formatClockLabel(ts?: number, fallback?: string): string {
  if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) {
    return new Date(ts)
      .toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      })
      .replace(/\./g, ':');
  }
  return fallback || '';
}

interface AdminOverviewResponse {
  ok: boolean;
  timestamp: string;
  dataSource?: 'supabase' | 'local' | 'hybrid';
  dbError?: string | null;
  kpis: AdminKpis;
  realtimeSeries: RealtimePoint[];
  users: AdminUserRow[];
  apiKeys?: AdminApiKeyRow[];
  providers?: AdminProviderRow[];
  adminModels?: AdminModelRow[];
  recentGifts?: AdminGiftRow[];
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
  trafficMonitor?: AdminTrafficMonitor;
  systemHealth: {
    uptimeSeconds: number;
    memoryRssMb: number;
    nodeVersion: string;
    supabaseConfigured: boolean;
    supabaseHasServiceRoleKey?: boolean;
    supabaseKeyRole?: string;
    clerkConfigured: boolean;
    telegramBotConfigured: boolean;
    qrisConfigured: boolean;
    modelsCachedCount: number;
  };
}

const SQL_SERVICE_ROLE_GRANT = `grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;`;

type AdminSection = 'overview' | 'users' | 'gift' | 'promos' | 'providers' | 'models';

const SIDEBAR_ITEMS: Array<{
  key: AdminSection;
  label: string;
  hint: string;
  icon: typeof LayoutDashboard;
}> = [
  { key: 'overview', label: 'Overview', hint: 'Pantau sistem', icon: LayoutDashboard },
  { key: 'users', label: 'Daftar Pengguna', hint: 'Kelola & ban', icon: Users },
  { key: 'gift', label: 'Gift Token', hint: 'Kirim token user', icon: Gift },
  { key: 'promos', label: 'Code Promo', hint: 'Diskon & durasi', icon: Tag },
  { key: 'providers', label: 'Provider', hint: 'Upstream AI', icon: Server },
  { key: 'models', label: 'Models', hint: 'Pantau & status', icon: Boxes },
];

const GIFT_TOKEN_PRESETS = [
  { label: '100K', value: 100_000 },
  { label: '500K', value: 500_000 },
  { label: '1M', value: 1_000_000 },
  { label: '5M', value: 5_000_000 },
  { label: '10M', value: 10_000_000 },
  { label: '20M', value: 20_000_000 },
];

const PROMO_DURATION_OPTIONS = [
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

const BAN_DURATION_OPTIONS = [
  { label: '1 Jam', hours: 1 },
  { label: '6 Jam', hours: 6 },
  { label: '24 Jam', hours: 24 },
  { label: '3 Hari', hours: 72 },
  { label: '7 Hari', hours: 168 },
  { label: '30 Hari', hours: 720 },
  { label: 'Permanen', hours: 0 },
  { label: 'Custom Jam', hours: -1 },
];

const CAP_LABELS: Record<string, string> = {
  chat: 'Chat',
  vision: 'Vision',
  reasoning: 'Reasoning',
  code: 'Code',
  tools: 'Tools',
  web_search: 'Search',
  audio: 'Audio',
  tts: 'TTS',
  image_gen: 'Image',
  video: 'Video',
};

function AdminTierDropdown({
  value,
  disabled,
  isOpen,
  onToggle,
  onClose,
  onChange,
}: {
  value: 'paid' | 'free';
  disabled?: boolean;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onChange: (next: 'paid' | 'free') => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (ev: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(ev.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const isPaid = value === 'paid';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={onToggle}
        className={`inline-flex h-8 min-w-[104px] items-center justify-between gap-2 rounded-full border px-3 text-[11px] font-bold transition-all disabled:cursor-not-allowed disabled:opacity-60 ${
          isPaid
            ? 'border-amber-300/90 bg-amber-50 text-amber-900 hover:border-amber-400'
            : 'border-emerald-300/90 bg-emerald-50 text-[#064734] hover:border-emerald-500'
        }`}
      >
        <span className="flex items-center gap-1.5">
          <span
            className={`h-1.5 w-1.5 rounded-full ${isPaid ? 'bg-amber-500' : 'bg-emerald-500'}`}
          />
          <span>{isPaid ? 'Paid' : 'Free'}</span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute right-0 bottom-full z-40 mb-1.5 w-40 overflow-hidden rounded-2xl border border-[#E2E4EC] bg-white p-1 shadow-[0_14px_34px_-10px_rgba(6,24,18,0.28)]"
        >
          {(['paid', 'free'] as const).map((opt) => {
            const selected = value === opt;
            const optPaid = opt === 'paid';
            return (
              <button
                key={opt}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onClose();
                  if (opt !== value) onChange(opt);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-[11px] font-semibold transition-colors ${
                  selected
                    ? optPaid
                      ? 'bg-amber-50 text-amber-900'
                      : 'bg-[#E6F0EC] text-[#064734]'
                    : 'text-[#0D1F18] hover:bg-[#F7F7FF]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      optPaid ? 'bg-amber-500' : 'bg-emerald-500'
                    }`}
                  />
                  <span>{optPaid ? 'Paid' : 'Free'}</span>
                </span>
                {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}


function formatExpiry(expiresAt: string | null | undefined, infiniteLabel = 'Tanpa batas'): string {
  if (!expiresAt) return infiniteLabel;
  const ms = Date.parse(expiresAt);
  if (!Number.isFinite(ms)) return '-';
  const diff = ms - Date.now();
  if (diff <= 0) return 'Berakhir';
  const mins = Math.ceil(diff / 60_000);
  if (mins < 60) return `${mins} mnt`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 48) return `${hrs} jam`;
  return `${Math.floor(hrs / 24)} hari`;
}

function formatUptime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h}j ${m}m` : `${m}m`;
}

function ClerkAdminAuthGate({
  onAuthorized,
}: {
  onAuthorized: (user: { email: string; name?: string; avatarUrl?: string | null }) => void;
}) {
  const clerk = useClerk();
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { user } = useUser();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [unauthorizedGoogle, setUnauthorizedGoogle] = useState(false);
  const [isSsoCallback, setIsSsoCallback] = useState<boolean>(() => {
    try {
      return window.location.pathname.toLowerCase().replace(/\/+$/, '') === '/sso-callback';
    } catch {
      return false;
    }
  });
  const [ssoCompleted, setSsoCompleted] = useState(false);
  const syncedIdRef = useRef<string | null>(null);
  const resolvingRef = useRef(false);
  const ssoWatchdogRef = useRef<number | null>(null);

  useEffect(() => {
    const resetOnPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        setLoading(false);
      }
    };
    window.addEventListener('pageshow', resetOnPageShow);
    return () => {
      window.removeEventListener('pageshow', resetOnPageShow);
      if (ssoWatchdogRef.current !== null) {
        window.clearTimeout(ssoWatchdogRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    // Do not auto-submit a regular main-site user's Clerk session into /role/admin before they click Login with Google
    if (!isAdminClerkOwner() && !ssoCompleted) {
      return;
    }
    const signedInReady = Boolean(ssoCompleted || isSignedIn);
    if (!signedInReady) {
      setUnauthorizedGoogle(false);
      return;
    }

    const activeUser = user || clerk.user;
    const primaryEmail = (
      activeUser?.primaryEmailAddress?.emailAddress ||
      activeUser?.emailAddresses?.[0]?.emailAddress ||
      ''
    )
      .trim()
      .toLowerCase();
    const syncKey = activeUser?.id ? `${activeUser.id}:${primaryEmail}` : ssoCompleted ? 'admin-sso-active' : '';
    if (!syncKey || syncedIdRef.current === syncKey) return;
    syncedIdRef.current = syncKey;

    setLoading(true);
    setError('');
    setUnauthorizedGoogle(false);
    void (async () => {
      try {
        const token = await waitForClerkToken(getToken);
        if (!token) {
          syncedIdRef.current = null;
          setError('Token sesi Google belum siap. Silakan coba klik Masuk dengan Google kembali.');
          return;
        }
        let res = await fetch('/api/admin/auth/clerk-sync', {
          method: 'POST',
          credentials: 'include',
          cache: 'no-store',
          signal: AbortSignal.timeout(12_000),
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({}),
        });
        if (res.status === 401) {
          const freshToken = await getToken({ skipCache: true });
          if (freshToken) {
            res = await fetch('/api/admin/auth/clerk-sync', {
              method: 'POST',
              credentials: 'include',
              cache: 'no-store',
              signal: AbortSignal.timeout(12_000),
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${freshToken}`,
              },
              body: JSON.stringify({}),
            });
          }
        }
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          user?: { email: string; name?: string; avatarUrl?: string | null };
        };
        if (!res.ok || !json.ok || !json.user) {
          if (res.status === 403) {
            setUnauthorizedGoogle(true);
          } else {
            // Allow manual retry without auto-looping on mount
            clearAdminClerkOwnerIfSet();
            syncedIdRef.current = null;
          }
          setError(json.error || 'Akses admin ditolak oleh server.');
          return;
        }
        markAdminClerkOwner();
        clearAdminSsoFlags();
        onAuthorized(json.user);
      } catch {
        clearAdminClerkOwnerIfSet();
        syncedIdRef.current = null;
        setError('Gagal memverifikasi sesi Google dengan server. Silakan coba lagi.');
      } finally {
        setLoading(false);
      }
    })();
  }, [isLoaded, isSignedIn, user, clerk, getToken, onAuthorized, ssoCompleted]);

  async function handleGoogleAdminLogin() {
    setError('');
    setUnauthorizedGoogle(false);
    if (!signIn) {
      setError(
        'Layanan Login Google Admin belum termuat (kemungkinan terblokir oleh Private DNS / AdGuard DNS). Pastikan proxy /__clerk aktif atau izinkan domain autentikasi pada DNS.'
      );
      return;
    }
    setLoading(true);
    syncedIdRef.current = null;
    if (ssoWatchdogRef.current !== null) {
      window.clearTimeout(ssoWatchdogRef.current);
    }
    ssoWatchdogRef.current = window.setTimeout(() => {
      setLoading(false);
      setError('Koneksi ke Google / Clerk terlalu lama. Silakan coba klik Masuk dengan Google kembali.');
    }, 12_000);
    const clearWatchdog = () => {
      if (ssoWatchdogRef.current !== null) {
        window.clearTimeout(ssoWatchdogRef.current);
        ssoWatchdogRef.current = null;
      }
    };
    try {
      setAdminSsoFlags();
      if (isSignedIn || user || clerk.session || clerk.user) {
        await Promise.race([
          clerk.signOut().catch(() => {}),
          new Promise((resolve) => window.setTimeout(resolve, 1500)),
        ]);
      }
      const targetRedirect = `${window.location.origin}/role/admin`;
      const { error: ssoErr } = await signIn.sso({
        strategy: 'oauth_google',
        oidcPrompt: 'select_account',
        redirectUrl: targetRedirect,
        redirectCallbackUrl: `${window.location.origin}/sso-callback`,
      });
      if (ssoErr) {
        clearWatchdog();
        if (isExistingSessionClerkError(ssoErr)) {
          setSsoCompleted(true);
          return;
        }
        setError(extractClerkErrorMessage(ssoErr, 'Gagal memulai login Google Admin.'));
        setLoading(false);
      }
    } catch (err: unknown) {
      clearWatchdog();
      if (isExistingSessionClerkError(err)) {
        setSsoCompleted(true);
        return;
      }
      setError(extractClerkErrorMessage(err, 'Gagal memulai login Google Admin.'));
      setLoading(false);
    }
  }

  async function handleSwitchGoogleAccount() {
    setError('');
    setUnauthorizedGoogle(false);
    syncedIdRef.current = null;
    setSsoCompleted(false);
    try {
      clearAdminSsoFlags();
      clearAdminClerkOwnerIfSet();
      await clerk.signOut().catch(() => {});
      await fetch('/api/admin/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // Ignore cleanup errors
    }
  }

  async function handleAdminSsoTransfer() {
    if (resolvingRef.current) return;
    resolvingRef.current = true;
    const dest = '/role/admin';
    try {
      const result = await resolveClerkGoogleTransfer({ clerk, signIn, signUp });
      if (result.status === 'complete') {
        markAdminClerkOwner();
        clearAdminSsoFlags();
        try {
          window.history.replaceState({}, '', dest);
        } catch {
          // Ignore history restriction
        }
        setSsoCompleted(true);
        setIsSsoCallback(false);
        return;
      }
      clearAdminSsoFlags();
      try {
        window.history.replaceState({}, '', dest);
      } catch {
        // Ignore history restriction
      }
      setIsSsoCallback(false);
      setError(
        result.error ||
          'Akun Google admin perlu diverifikasi ulang. Pastikan email admin sudah terdaftar dan coba lagi.'
      );
      setLoading(false);
    } finally {
      resolvingRef.current = false;
    }
  }

  if (isSsoCallback) {
    const dest = '/role/admin';
    return (
      <>
        <ScreenSkeleton page="admin" label="Memverifikasi akun Google Admin..." />
        <div className="pointer-events-auto fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
          <div id="clerk-captcha" className="rounded-2xl bg-white/95 shadow-lg" />
        </div>
        <HandleSSOCallback
          navigateToApp={() => {
            markAdminClerkOwner();
            clearAdminSsoFlags();
            try {
              window.history.replaceState({}, '', dest);
            } catch {
              // Ignore history restriction
            }
            setSsoCompleted(true);
            setIsSsoCallback(false);
          }}
          navigateToSignIn={() => {
            void handleAdminSsoTransfer();
          }}
          navigateToSignUp={() => {
            void handleAdminSsoTransfer();
          }}
        />
      </>
    );
  }

  return (
    <AdminLoginShell
      loading={loading}
      error={error}
      clerkConfigured={true}
      showSwitchAccount={Boolean((isSignedIn || clerk.session) && unauthorizedGoogle)}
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
        <p className="mt-1.5 text-sm text-[#52605A]">Khusus akun Google terotorisasi.</p>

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
          <span>{loading ? 'Memverifikasi...' : 'Masuk dengan Google'}</span>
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

        <div id="clerk-captcha" className="mt-3 flex justify-center" />

        <div className="mt-6 flex items-center gap-2 border-t border-[#ECEEF3] pt-4 text-[11px] text-[#52605A]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#064734]" />
          <span>Akses terbatas khusus akun Google admin terotorisasi</span>
        </div>
      </div>
    </div>
  );
}

function ClerkSignOutBridge({ onDone }: { onDone: () => void }) {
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

  const [section, setSection] = useState<AdminSection>(() => {
    try {
      const saved = sessionStorage.getItem(ADMIN_SECTION_STORAGE_KEY);
      if (
        saved === 'overview' ||
        saved === 'users' ||
        saved === 'gift' ||
        saved === 'promos' ||
        saved === 'providers' ||
        saved === 'models'
      ) {
        return saved;
      }
    } catch {
      // Ignore storage restrictions
    }
    return 'overview';
  });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; msg: string } | null>(null);
  const [copiedSqlGrant, setCopiedSqlGrant] = useState(false);
  const mutationEpochRef = useRef(0);

  useEffect(() => {
    try {
      sessionStorage.setItem(ADMIN_SECTION_STORAGE_KEY, section);
    } catch {
      // Ignore storage restrictions
    }
  }, [section]);

  // Users search & Ban modal state
  const [userSearch, setUserSearch] = useState('');
  const [banTarget, setBanTarget] = useState<AdminUserRow | null>(null);
  const [banDurationHours, setBanDurationHours] = useState<number>(24);
  const [banCustomHours, setBanCustomHours] = useState<string>('48');
  const [banReason, setBanReason] = useState<string>('');
  const [banBusy, setBanBusy] = useState(false);

  // API keys busy state
  const [keyBusyId, setKeyBusyId] = useState<string | null>(null);
  const [ipBusy, setIpBusy] = useState<string | null>(null);

  // Gift Token state
  const [giftMode, setGiftMode] = useState<'single' | 'all'>('single');
  const [giftAmount, setGiftAmount] = useState<string>('1000000');
  const [giftEmail, setGiftEmail] = useState<string>('');
  const [giftUserSearch, setGiftUserSearch] = useState<string>('');
  const [giftNote, setGiftNote] = useState<string>('');
  const [giftSubmitting, setGiftSubmitting] = useState(false);
  const [giftConfirmAllOpen, setGiftConfirmAllOpen] = useState(false);

  // Promo form state
  const [promoCode, setPromoCode] = useState('');
  const [promoType, setPromoType] = useState<'percent' | 'fixed'>('percent');
  const [promoValue, setPromoValue] = useState('20');
  const [promoMinAmount, setPromoMinAmount] = useState('10000');
  const [promoMaxDiscount, setPromoMaxDiscount] = useState('');
  const [promoMaxUses, setPromoMaxUses] = useState('');
  const [promoDurationHours, setPromoDurationHours] = useState<number>(24);
  const [promoCustomHours, setPromoCustomHours] = useState('48');
  const [promoLabel, setPromoLabel] = useState('');
  const [promoSubmitting, setPromoSubmitting] = useState(false);

  // Custom Provider (Models) form state
  const [provName, setProvName] = useState('');
  const [provBaseUrl, setProvBaseUrl] = useState('');
  const [provApiKey, setProvApiKey] = useState('');
  const [provTier, setProvTier] = useState<'free' | 'paid'>('free');
  const [provSubmitting, setProvSubmitting] = useState(false);
  const [provBusyId, setProvBusyId] = useState<string | null>(null);
  const [expandedProvId, setExpandedProvId] = useState<string | null>(null);
  const [editingProvId, setEditingProvId] = useState<string | null>(null);
  const [editProvName, setEditProvName] = useState('');
  const [editProvBaseUrl, setEditProvBaseUrl] = useState('');
  const [editProvApiKey, setEditProvApiKey] = useState('');

  // Admin Models monitoring state
  const [adminModelSearch, setAdminModelSearch] = useState('');
  const [adminModelGroupFilter, setAdminModelGroupFilter] = useState<string>('all');
  const [adminModelGroupSheetOpen, setAdminModelGroupSheetOpen] = useState(false);
  const [adminModelGroupSearch, setAdminModelGroupSearch] = useState('');
  const [adminModelStatusFilter, setAdminModelStatusFilter] = useState<'all' | 'active' | 'nonactive'>('all');
  const [adminModelBusyKey, setAdminModelBusyKey] = useState<string | null>(null);
  const [openTierDropdownKey, setOpenTierDropdownKey] = useState<string | null>(null);

  useEffect(() => {
    if (!adminModelGroupSheetOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [adminModelGroupSheetOpen]);

  const showToast = useCallback((kind: 'ok' | 'err', msg: string) => {
    setToast({ kind, msg });
    window.setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 3600);
  }, []);

  const handleCopySqlGrant = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard.writeText(SQL_SERVICE_ROLE_GRANT).then(() => {
      setCopiedSqlGrant(true);
      showToast('ok', 'Query SQL GRANT berhasil disalin.');
      window.setTimeout(() => setCopiedSqlGrant(false), 2200);
    });
  }, [showToast]);

  // Verify existing admin cookie on mount
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const res = await fetch('/api/admin/auth/session', {
          credentials: 'include',
          cache: 'no-store',
          signal: AbortSignal.timeout(5000),
        });
        const json = (await res.json().catch(() => ({}))) as {
          authenticated?: boolean;
          admin?: boolean;
          user?: { email: string; name?: string; avatarUrl?: string | null };
        };
        if (active && json.authenticated && json.admin && json.user?.email) {
          setAdminUser(json.user);
        }
      } catch {
        // Keep unauthenticated
      } finally {
        if (active) setAuthChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!banTarget && !giftConfirmAllOpen && !adminModelGroupSheetOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setBanTarget(null);
        setGiftConfirmAllOpen(false);
        setAdminModelGroupSheetOpen(false);
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [banTarget, giftConfirmAllOpen, adminModelGroupSheetOpen]);

  const fetchOverview = useCallback(async (silent = false) => {
    const reqEpoch = mutationEpochRef.current;
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', { credentials: 'include', cache: 'no-store' });
      if (res.status === 401 || res.status === 403) {
        setAdminUser(null);
        return;
      }
      const json = (await res.json().catch(() => null)) as AdminOverviewResponse | null;
      if (json?.ok && mutationEpochRef.current === reqEpoch) {
        setOverview(json);
      }
    } catch {
      // Retain previous snapshot during transient glitches
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!adminUser) return;
    void fetchOverview(false);
  }, [adminUser, fetchOverview]);

  useEffect(() => {
    if (!adminUser) return;
    const id = window.setInterval(() => {
      void fetchOverview(true);
    }, 5000);
    return () => window.clearInterval(id);
  }, [adminUser, fetchOverview]);

  async function handleLogout() {
    try {
      clearAdminSsoFlags();
      clearAdminClerkOwnerIfSet();
      await fetch('/api/admin/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // Ignore error
    }
    if (CLERK_ENABLED) {
      setSigningOutClerk(true);
    } else {
      setAdminUser(null);
    }
  }

  async function handleToggleApiKey(key: AdminApiKeyRow) {
    setKeyBusyId(key.id);
    try {
      const res = await fetch(`/api/admin/keys/${encodeURIComponent(key.id)}/toggle`, {
        method: 'POST',
        credentials: 'include',
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        showToast('err', json.error || 'Gagal mengubah status API key.');
        return;
      }
      showToast('ok', key.revoked ? 'API key diaktifkan.' : 'API key dinonaktifkan.');
      void fetchOverview(true);
    } catch {
      showToast('err', 'Gagal terhubung ke server.');
    } finally {
      setKeyBusyId(null);
    }
  }

  async function handleDeleteApiKey(key: AdminApiKeyRow) {
    setKeyBusyId(key.id);
    try {
      const res = await fetch(`/api/admin/keys/${encodeURIComponent(key.id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        showToast('err', json.error || 'Gagal menghapus API key.');
        return;
      }
      showToast('ok', 'API key dihapus.');
      void fetchOverview(true);
    } catch {
      showToast('err', 'Gagal terhubung ke server.');
    } finally {
      setKeyBusyId(null);
    }
  }

  async function handleBanSubmit(e: FormEvent) {
    e.preventDefault();
    if (!banTarget) return;
    const hours =
      banDurationHours === -1 ? Math.max(1, Math.round(Number(banCustomHours) || 0)) : banDurationHours;
    setBanBusy(true);
    try {
      const res = await fetch('/api/admin/users/ban', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: banTarget.email,
          durationHours: hours,
          reason: banReason.trim() || 'Pelanggaran ketentuan layanan.',
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        showToast('err', json.error || 'Gagal memblokir pengguna.');
        return;
      }
      showToast('ok', `${banTarget.email} diblokir.`);
      setBanTarget(null);
      setBanReason('');
      void fetchOverview(true);
    } catch {
      showToast('err', 'Gagal terhubung ke server.');
    } finally {
      setBanBusy(false);
    }
  }

  async function handleUnbanUser(email: string) {
    setBanBusy(true);
    try {
      const res = await fetch(`/api/admin/users/ban/${encodeURIComponent(email)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        showToast('err', json.error || 'Gagal membuka blokir.');
        return;
      }
      showToast('ok', `Blokir ${email} dibuka.`);
      void fetchOverview(true);
    } catch {
      showToast('err', 'Gagal terhubung ke server.');
    } finally {
      setBanBusy(false);
    }
  }

  async function handleBlockIp(ip: string) {
    setIpBusy(ip);
    try {
      const res = await fetch('/api/admin/traffic/block-ip', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ip,
          durationMinutes: 60,
          reason: 'Lonjakan trafik / indikasi DDoS.',
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        showToast('err', json.error || 'Gagal memblokir IP.');
        return;
      }
      showToast('ok', `IP ${ip} diblokir sementara (60 menit).`);
      void fetchOverview(true);
    } catch {
      showToast('err', 'Gagal terhubung ke server.');
    } finally {
      setIpBusy(null);
    }
  }

  async function handleUnblockIp(ip: string) {
    setIpBusy(ip);
    try {
      const res = await fetch(`/api/admin/traffic/block-ip/${encodeURIComponent(ip)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        showToast('err', json.error || 'Gagal membuka blokir IP.');
        return;
      }
      showToast('ok', `Blokir IP ${ip} dibuka.`);
      void fetchOverview(true);
    } catch {
      showToast('err', 'Gagal terhubung ke server.');
    } finally {
      setIpBusy(null);
    }
  }

  async function executeGiftTokens() {
    const parsedAmount = Math.floor(Number(giftAmount.replace(/[^0-9]/g, '')));
    if (!Number.isFinite(parsedAmount) || parsedAmount < 1 || parsedAmount > 1_000_000_000) {
      showToast('err', 'Jumlah token harus antara 1 hingga 1.000.000.000.');
      return;
    }
    if (giftMode === 'single' && !giftEmail.trim()) {
      showToast('err', 'Pilih pengguna tujuan terlebih dahulu.');
      return;
    }
    setGiftSubmitting(true);
    try {
      const res = await fetch('/api/admin/gift-tokens', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: giftMode,
          email: giftMode === 'single' ? giftEmail.trim().toLowerCase() : undefined,
          amount: parsedAmount,
          note: giftNote.trim() || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        recipientCount?: number;
        totalGiftedTokens?: number;
      };
      if (!res.ok || !json.ok) {
        showToast('err', json.error || 'Gagal mengirim gift token.');
        return;
      }
      setGiftConfirmAllOpen(false);
      setGiftNote('');
      showToast(
        'ok',
        giftMode === 'all'
          ? `Berhasil kirim ${parsedAmount.toLocaleString('id-ID')} token ke ${json.recipientCount ?? 0} pengguna!`
          : `Berhasil kirim ${parsedAmount.toLocaleString('id-ID')} token ke ${giftEmail}.`
      );
      void fetchOverview(true);
    } catch {
      showToast('err', 'Gagal terhubung ke server.');
    } finally {
      setGiftSubmitting(false);
    }
  }

  function handleGiftSubmit(e: FormEvent) {
    e.preventDefault();
    const parsedAmount = Math.floor(Number(giftAmount.replace(/[^0-9]/g, '')));
    if (!Number.isFinite(parsedAmount) || parsedAmount < 1 || parsedAmount > 1_000_000_000) {
      showToast('err', 'Jumlah token harus antara 1 hingga 1.000.000.000.');
      return;
    }
    if (giftMode === 'all') {
      setGiftConfirmAllOpen(true);
      return;
    }
    if (!giftEmail.trim()) {
      showToast('err', 'Pilih pengguna tujuan atau aktifkan "Semua Pengguna".');
      return;
    }
    void executeGiftTokens();
  }

  async function handleCreatePromo(e: FormEvent) {
    e.preventDefault();
    const cleanCode = promoCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleanCode.length < 3) {
      showToast('err', 'Kode promo minimal 3 karakter.');
      return;
    }
    const effectiveHours =
      promoDurationHours === -1 ? Math.max(1, Number(promoCustomHours) || 0) : promoDurationHours;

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
          minAmount: Number(promoMinAmount) || 0,
          maxDiscount: promoMaxDiscount.trim() ? Number(promoMaxDiscount) : null,
          maxUses: promoMaxUses.trim() ? Number(promoMaxUses) : null,
          durationHours: effectiveHours,
          label: promoLabel.trim() || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        showToast('err', json.error || 'Gagal membuat kode promo.');
        return;
      }
      showToast('ok', `Promo ${cleanCode} dibuat.`);
      setPromoCode('');
      setPromoLabel('');
      setPromoMaxDiscount('');
      setPromoMaxUses('');
      void fetchOverview(true);
    } catch {
      showToast('err', 'Gagal terhubung ke server.');
    } finally {
      setPromoSubmitting(false);
    }
  }

  async function handleTogglePromo(code: string, active: boolean) {
    try {
      const res = await fetch(`/api/admin/promos/${encodeURIComponent(code)}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: !active }),
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        showToast('err', json.error || 'Gagal memperbarui promo.');
        return;
      }
      showToast('ok', `${code} ${!active ? 'diaktifkan' : 'dinonaktifkan'}.`);
      void fetchOverview(true);
    } catch {
      showToast('err', 'Gagal memperbarui promo.');
    }
  }

  async function handleDeletePromo(code: string) {
    try {
      const res = await fetch(`/api/admin/promos/${encodeURIComponent(code)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        showToast('err', json.error || 'Gagal menghapus promo.');
        return;
      }
      showToast('ok', `Promo ${code} dihapus.`);
      void fetchOverview(true);
    } catch {
      showToast('err', 'Gagal menghapus promo.');
    }
  }

  async function handleAddProvider(e: FormEvent) {
    e.preventDefault();
    if (!provBaseUrl.trim() || !provApiKey.trim()) {
      showToast('err', 'Base URL dan API Key wajib diisi.');
      return;
    }
    setProvSubmitting(true);
    try {
      const res = await fetch('/api/admin/providers', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: provName.trim(),
          baseUrl: provBaseUrl.trim(),
          apiKey: provApiKey.trim(),
          tier: provTier,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        syncOk?: boolean;
        syncError?: string | null;
        skippedDuplicates?: number;
        skippedTier?: number;
        error?: string;
        provider?: AdminProviderRow;
      };
      if (!res.ok || !json.ok) {
        showToast('err', json.error || 'Gagal menambahkan provider.');
        return;
      }
      mutationEpochRef.current += 1;
      if (json.provider) {
        const addedProvider = json.provider;
        setOverview((prev) =>
          prev
            ? {
                ...prev,
                providers: [
                  addedProvider,
                  ...(prev.providers ?? []).filter((p) => p.id !== addedProvider.id),
                ],
              }
            : prev
        );
      }
      if (json.syncOk) {
        const suffix =
          (json.skippedDuplicates ?? 0) > 0
            ? ` (${json.skippedDuplicates} duplikat dilewati)`
            : '';
        showToast(
          'ok',
          `${json.provider?.modelCount ?? 0} model (Free & Paid) berhasil diimpor${suffix}.`
        );
      } else {
        showToast('err', json.syncError || 'Provider tersimpan, tetapi sinkronisasi model gagal.');
      }
      setProvName('');
      setProvBaseUrl('');
      setProvApiKey('');
      void fetchOverview(true);
    } catch {
      showToast('err', 'Gagal terhubung ke server.');
    } finally {
      setProvSubmitting(false);
    }
  }

  async function handleSyncProvider(prov: AdminProviderRow) {
    setProvBusyId(prov.id);
    try {
      const res = await fetch(`/api/admin/providers/${encodeURIComponent(prov.id)}/sync`, {
        method: 'POST',
        credentials: 'include',
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        skippedDuplicates?: number;
        skippedTier?: number;
        provider?: AdminProviderRow;
      };
      mutationEpochRef.current += 1;
      if (json.provider) {
        const syncedProvider = json.provider;
        setOverview((prev) =>
          prev
            ? {
                ...prev,
                providers: (prev.providers ?? []).map((p) =>
                  p.id === syncedProvider.id ? syncedProvider : p
                ),
              }
            : prev
        );
      }
      if (!json.ok) {
        showToast('err', json.error || 'Sinkronisasi gagal.');
      } else {
        const suffix =
          (json.skippedDuplicates ?? 0) > 0
            ? ` (${json.skippedDuplicates} duplikat dilewati)`
            : '';
        showToast('ok', `${json.provider?.modelCount ?? 0} model disinkronkan${suffix}.`);
      }
      void fetchOverview(true);
    } catch {
      showToast('err', 'Gagal menyinkronkan provider.');
    } finally {
      setProvBusyId(null);
    }
  }

  async function handlePatchProvider(
    prov: AdminProviderRow,
    patch: { enabled?: boolean; status?: 'active' | 'nonactive'; tier?: 'paid' | 'free'; name?: string; baseUrl?: string; apiKey?: string }
  ) {
    setProvBusyId(prov.id);
    try {
      const res = await fetch(`/api/admin/providers/${encodeURIComponent(prov.id)}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        syncOk?: boolean;
        syncError?: string | null;
        error?: string;
        skippedDuplicates?: number;
        skippedTier?: number;
        provider?: AdminProviderRow;
        models?: AdminModelRow[];
      };
      if (!res.ok || !json.ok) {
        showToast('err', json.error || 'Gagal memperbarui provider.');
        return false;
      }
      mutationEpochRef.current += 1;
      if (json.provider || json.models) {
        const updatedProvider = json.provider;
        setOverview((prev) =>
          prev
            ? {
                ...prev,
                providers: updatedProvider
                  ? (prev.providers ?? []).map((p) =>
                      p.id === updatedProvider.id ? updatedProvider : p
                    )
                  : prev.providers,
                adminModels: json.models ?? prev.adminModels,
              }
            : prev
        );
      }
      if (json.syncOk === false && json.syncError) {
        showToast('err', json.syncError);
      } else if (patch.tier) {
        const dup = json.skippedDuplicates ?? 0;
        const skippedTier = json.skippedTier ?? 0;
        const notes: string[] = [];
        if (skippedTier > 0) {
          notes.push(
            `${skippedTier} model ${patch.tier === 'free' ? 'paid' : 'free'} dilewati`
          );
        }
        if (dup > 0) notes.push(`${dup} duplikat dilewati`);
        const suffix = notes.length > 0 ? ` (${notes.join(' · ')})` : '';
        showToast(
          'ok',
          `Diubah ke ${patch.tier === 'free' ? 'Free' : 'Paid'} · ${json.provider?.modelCount ?? 0} model aktif${suffix}.`
        );
      } else if (patch.apiKey || patch.baseUrl) {
        const dup = json.skippedDuplicates ?? 0;
        const suffix = dup > 0 ? ` · ${dup} duplikat dilewati` : '';
        showToast('ok', `Provider ${json.provider?.name || prov.name} diperbarui & disinkronkan (${json.provider?.modelCount ?? 0} model${suffix}).`);
      } else {
        showToast('ok', 'Provider diperbarui.');
      }
      void fetchOverview(true);
      return true;
    } catch {
      showToast('err', 'Gagal memperbarui provider.');
      return false;
    } finally {
      setProvBusyId(null);
    }
  }

  function startEditProvider(prov: AdminProviderRow) {
    if (editingProvId === prov.id) {
      setEditingProvId(null);
      return;
    }
    setEditingProvId(prov.id);
    setEditProvName(prov.name);
    setEditProvBaseUrl(prov.baseUrl);
    setEditProvApiKey('');
  }

  async function handleSaveEditProvider(e: FormEvent, prov: AdminProviderRow) {
    e.preventDefault();
    const patch: { name?: string; baseUrl?: string; apiKey?: string } = {};
    if (editProvName.trim() && editProvName.trim() !== prov.name) {
      patch.name = editProvName.trim();
    }
    if (editProvBaseUrl.trim() && editProvBaseUrl.trim() !== prov.baseUrl) {
      patch.baseUrl = editProvBaseUrl.trim();
    }
    if (editProvApiKey.trim()) {
      patch.apiKey = editProvApiKey.trim();
    }
    if (!patch.name && !patch.baseUrl && !patch.apiKey) {
      setEditingProvId(null);
      return;
    }
    const ok = await handlePatchProvider(prov, patch);
    if (ok) {
      setEditingProvId(null);
      setEditProvApiKey('');
    }
  }

  async function handleDeleteProvider(prov: AdminProviderRow) {
    setProvBusyId(prov.id);
    try {
      const res = await fetch(`/api/admin/providers/${encodeURIComponent(prov.id)}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const json = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        showToast('err', json.error || 'Gagal menghapus provider.');
        return;
      }
      mutationEpochRef.current += 1;
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              providers: (prev.providers ?? []).filter((p) => p.id !== prov.id),
            }
          : prev
      );
      showToast('ok', `Provider ${prov.name} dihapus.`);
      void fetchOverview(true);
    } catch {
      showToast('err', 'Gagal menghapus provider.');
    } finally {
      setProvBusyId(null);
    }
  }

  async function handleSetAdminModelStatus(
    model: AdminModelRow,
    nextStatus: 'active' | 'nonactive'
  ) {
    const busyKey = `${model.providerId}::${model.id}`;
    setAdminModelBusyKey(busyKey);
    try {
      const res = await fetch('/api/admin/models/status', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: model.providerId,
          modelId: model.id,
          status: nextStatus,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        provider?: AdminProviderRow;
        models?: AdminModelRow[];
      };
      if (!res.ok || !json.ok) {
        showToast('err', json.error || 'Gagal memperbarui status model.');
        return;
      }
      mutationEpochRef.current += 1;
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              adminModels: json.models ?? prev.adminModels,
              providers: json.provider
                ? (prev.providers ?? []).map((p) =>
                    p.id === json.provider!.id ? json.provider! : p
                  )
                : prev.providers,
            }
          : prev
      );
      showToast(
        'ok',
        `${cleanModelName(model.name)} diubah menjadi ${nextStatus} & tersinkron.`
      );
      void fetchOverview(true);
    } catch {
      showToast('err', 'Gagal terhubung ke server.');
    } finally {
      setAdminModelBusyKey(null);
    }
  }

  async function handleSetAdminModelTier(
    model: AdminModelRow,
    nextTier: 'paid' | 'free'
  ) {
    const busyKey = `${model.providerId}::${model.id}`;
    setAdminModelBusyKey(busyKey);
    try {
      const res = await fetch('/api/admin/models/tier', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: model.providerId,
          modelId: model.id,
          tier: nextTier,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        provider?: AdminProviderRow;
        models?: AdminModelRow[];
      };
      if (!res.ok || !json.ok) {
        showToast('err', json.error || 'Gagal mengubah tier model.');
        return;
      }
      mutationEpochRef.current += 1;
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              adminModels: json.models ?? prev.adminModels,
              providers: json.provider
                ? (prev.providers ?? []).map((p) =>
                    p.id === json.provider!.id ? json.provider! : p
                  )
                : prev.providers,
            }
          : prev
      );
      showToast(
        'ok',
        `${cleanModelName(model.name)} diubah menjadi ${nextTier === 'paid' ? 'Paid' : 'Free'} & tersinkron ke web utama.`
      );
      void fetchOverview(true);
    } catch {
      showToast('err', 'Gagal terhubung ke server.');
    } finally {
      setAdminModelBusyKey(null);
    }
  }

  async function handleDeleteAdminModel(model: AdminModelRow) {
    const busyKey = `${model.providerId}::${model.id}`;
    setAdminModelBusyKey(busyKey);
    try {
      const res = await fetch('/api/admin/models/delete', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: model.providerId,
          modelId: model.id,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        provider?: AdminProviderRow;
        models?: AdminModelRow[];
      };
      if (!res.ok || !json.ok) {
        showToast('err', json.error || 'Gagal menghapus model.');
        return;
      }
      mutationEpochRef.current += 1;
      setOverview((prev) =>
        prev
          ? {
              ...prev,
              adminModels:
                json.models ??
                (prev.adminModels ?? []).filter(
                  (m) => !(m.providerId === model.providerId && m.id === model.id)
                ),
              providers: json.provider
                ? (prev.providers ?? []).map((p) =>
                    p.id === json.provider!.id ? json.provider! : p
                  )
                : prev.providers,
            }
          : prev
      );
      showToast('ok', `${cleanModelName(model.name)} dihapus & tersinkron.`);
      void fetchOverview(true);
    } catch {
      showToast('err', 'Gagal menghapus model.');
    } finally {
      setAdminModelBusyKey(null);
    }
  }

  const allAdminModels = useMemo(() => overview?.adminModels ?? [], [overview?.adminModels]);

  const adminModelGroups = useMemo(() => {
    const map = new Map<string, { key: string; label: string; count: number; activeCount: number }>();
    for (const m of allAdminModels) {
      const existing = map.get(m.sourceGroupKey);
      if (existing) {
        existing.count += 1;
        if (m.status === 'active') existing.activeCount += 1;
      } else {
        map.set(m.sourceGroupKey, {
          key: m.sourceGroupKey,
          label: m.sourceGroupLabel,
          count: 1,
          activeCount: m.status === 'active' ? 1 : 0,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [allAdminModels]);

  const groupedAdminModels = useMemo(() => {
    const q = adminModelSearch.trim().toLowerCase();
    const filtered = allAdminModels.filter((m) => {
      if (adminModelGroupFilter !== 'all' && m.sourceGroupKey !== adminModelGroupFilter) {
        return false;
      }
      if (adminModelStatusFilter !== 'all' && m.status !== adminModelStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.providerName.toLowerCase().includes(q) ||
        m.sourceGroupLabel.toLowerCase().includes(q)
      );
    });

    const buckets = new Map<
      string,
      { key: string; label: string; items: AdminModelRow[]; activeCount: number }
    >();
    for (const m of filtered) {
      const bucket = buckets.get(m.sourceGroupKey);
      if (bucket) {
        bucket.items.push(m);
        if (m.status === 'active') bucket.activeCount += 1;
      } else {
        buckets.set(m.sourceGroupKey, {
          key: m.sourceGroupKey,
          label: m.sourceGroupLabel,
          items: [m],
          activeCount: m.status === 'active' ? 1 : 0,
        });
      }
    }
    return Array.from(buckets.values()).sort((a, b) => a.label.localeCompare(b.label));
  }, [allAdminModels, adminModelSearch, adminModelGroupFilter, adminModelStatusFilter]);

  const filteredUsers = useMemo(() => {
    const list = overview?.users || [];
    const q = userSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        u.name.toLowerCase().includes(q) ||
        (u.telegramUsername || '').toLowerCase().includes(q)
    );
  }, [overview?.users, userSearch]);

  const selectableGiftUsers = useMemo(() => {
    const list = (overview?.users || []).filter((u) => u.email && u.email !== '-');
    const q = giftUserSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (u) => u.email.toLowerCase().includes(q) || u.name.toLowerCase().includes(q)
    );
  }, [overview?.users, giftUserSearch]);

  const validGiftEmailUsersCount = useMemo(
    () => (overview?.users || []).filter((u) => u.email && u.email !== '-').length,
    [overview?.users]
  );

  const parsedGiftAmount = useMemo(() => {
    const n = Math.floor(Number(giftAmount.replace(/[^0-9]/g, '')));
    return Number.isFinite(n) && n > 0 ? n : 0;
  }, [giftAmount]);

  const selectedGiftUser = useMemo(
    () => (overview?.users || []).find((u) => u.email.toLowerCase() === giftEmail.toLowerCase()) || null,
    [overview?.users, giftEmail]
  );

  const activeNav = SIDEBAR_ITEMS.find((i) => i.key === section) ?? SIDEBAR_ITEMS[0];

  if (authChecking) {
    return <ScreenSkeleton page="admin" />;
  }

  if (signingOutClerk) {
    return (
      <ClerkSignOutBridge
        onDone={() => {
          setSigningOutClerk(false);
          setAdminUser(null);
        }}
      />
    );
  }

  if (!adminUser) {
    if (CLERK_ENABLED) {
      return <ClerkAdminAuthGate onAuthorized={(u) => setAdminUser(u)} />;
    }
    return (
      <AdminLoginShell
        loading={false}
        error=""
        clerkConfigured={false}
        onGoogleLogin={() => {}}
      />
    );
  }

  const kpis = overview?.kpis;
  const health = overview?.systemHealth;
  const traffic = overview?.trafficMonitor;
  const apiKeys = overview?.apiKeys || [];
  const providers = overview?.providers || [];

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[#ECEEF3] px-5 py-5">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-black">
            <img src={CERRA_LOGO_URL} alt="Cerra API" className="h-full w-full object-cover" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#064734]">Cerra Admin</p>
            <p className="font-mono text-[11px] text-[#52605A]">/role/admin</p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => setSidebarOpen(false)}
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#52605A] hover:bg-[#F7F7FF] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-1.5 px-3 py-5">
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setSection(item.key);
                setSidebarOpen(false);
              }}
              className={`cerra-admin-nav-btn group flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left ${
                active
                  ? 'bg-[#064734] text-white shadow-sm'
                  : 'text-[#0D1F18] hover:bg-[#E6F0EC]/70'
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${
                  active ? 'bg-white/15 text-white' : 'bg-[#F7F7FF] text-[#064734]'
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{item.label}</span>
                <span
                  className={`block truncate text-[11px] ${
                    active ? 'text-white/75' : 'text-[#52605A]'
                  }`}
                >
                  {item.hint}
                </span>
              </span>
            </button>
          );
        })}
      </nav>

      <div className="space-y-2.5 p-4">
        <div className="rounded-2xl bg-[#F7F7FF] px-3 py-2.5">
          <p className="truncate text-xs font-semibold text-[#0D1F18]">
            {adminUser.name || 'Admin'}
          </p>
          <p className="truncate text-[11px] text-[#52605A]">{adminUser.email}</p>
        </div>

        <button
          type="button"
          onClick={() => void handleLogout()}
          className="cerra-admin-btn inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-[#E2E4EC] bg-white text-xs font-semibold text-[#0D1F18] hover:border-red-200 hover:bg-red-50 hover:text-red-700"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  const sqlWarningBanner = overview?.dbError ? (
    <div className="cerra-admin-card rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <div className="space-y-1">
            <p className="font-semibold text-amber-900">
              Peringatan SQL: {overview.dbError}
            </p>
            <p className="text-[11px] text-amber-800/90">
              Role kunci aktif: <span className="font-mono font-semibold">{health?.supabaseKeyRole || 'unknown'}</span>
              {!health?.supabaseHasServiceRoleKey
                ? ' · SUPABASE_SERVICE_ROLE_KEY belum diisi di Settings → Secrets.'
                : health?.supabaseKeyRole === 'anon' || health?.supabaseKeyRole === 'publishable'
                ? ' · Ganti SUPABASE_SERVICE_ROLE_KEY dengan service_role / sb_secret_ key.'
                : ' · Jika key sudah benar, jalankan query GRANT di Supabase SQL Editor.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleCopySqlGrant}
          className="cerra-admin-btn inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-amber-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
        >
          {copiedSqlGrant ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copiedSqlGrant ? 'Tersalin' : 'Salin SQL Grant'}</span>
        </button>
      </div>
    </div>
  ) : null;

  const activeGroupOption = adminModelGroups.find((g) => g.key === adminModelGroupFilter) ?? null;
  const filteredAdminModelGroups = adminModelGroups.filter((g) => {
    const q = adminModelGroupSearch.trim().toLowerCase();
    if (!q) return true;
    return g.label.toLowerCase().includes(q) || g.key.toLowerCase().includes(q);
  });

  return (
    <div className="min-h-screen bg-[#F7F7FF] text-[#0D1F18]">
      {/* Mobile slide-over drawer */}
      {sidebarOpen && (
        <div
          className="cerra-admin-backdrop fixed inset-0 z-40 bg-[#0D1F18]/45 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="cerra-admin-drawer h-full w-72 max-w-[82vw] border-r border-[#E2E4EC] bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Desktop persistent sidebar */}
      <aside className="cerra-sidebar-desktop-in fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-[#E2E4EC] bg-white lg:block">
        {sidebarContent}
      </aside>

      {/* Main Content Shell with Persistent Sticky Top Header */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-[#E2E4EC]/90 bg-[#F7F7FF]/92 backdrop-blur-md">
          <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                aria-label="Buka menu"
                onClick={() => setSidebarOpen(true)}
                className="cerra-admin-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E2E4EC] bg-white text-[#0D1F18] lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold tracking-tight text-[#0D1F18] sm:text-xl">
                  {activeNav.label}
                </h1>
                <p className="hidden truncate text-[11px] text-[#52605A] sm:block">
                  {section === 'overview' && 'Pantau metrik, trafik, dan kontrol API keys.'}
                  {section === 'users' && 'Seluruh pengguna dari database SQL dan kontrol blokir.'}
                  {section === 'gift' && 'Kirim bonus token langsung ke satu user atau semua pengguna.'}
                  {section === 'promos' && 'Buat dan atur masa berlaku kode promo.'}
                  {section === 'providers' && 'Tambah provider AI khusus Free atau Paid dengan deteksi fitur otomatis.'}
                  {section === 'models' && 'Pantau seluruh model per grup provider, ubah tier Paid/Free, atau atur status Aktif.'}
                </p>
              </div>
            </div>

            {overview?.timestamp && (
              <div className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#E2E4EC] bg-white px-3 py-1.5 text-[11px] font-medium text-[#52605A]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span className="font-mono tabular-nums">
                  {new Date(overview.timestamp).toLocaleTimeString('id-ID')}
                </span>
              </div>
            )}
          </div>
        </header>

        <main>
          <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-8 sm:py-7">

          {toast && (
            <div
              className={`cerra-admin-toast flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-medium ${
                toast.kind === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-red-200 bg-red-50 text-red-700'
              }`}
            >
              {toast.kind === 'ok' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{toast.msg}</span>
            </div>
          )}

          {/* OVERVIEW */}
          {section === 'overview' && (
            <div key="section-overview" className="cerra-admin-section space-y-6">
              {sqlWarningBanner}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div
                  style={{ animationDelay: '0ms' }}
                  className="cerra-admin-card cerra-admin-card-lift rounded-3xl border border-[#E2E4EC] bg-white p-5"
                >
                  <div className="flex items-center justify-between text-[#52605A]">
                    <span className="text-xs font-medium">Total User</span>
                    <Users className="h-4 w-4 text-[#064734]" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
                    {kpis?.totalUsers ?? 0}
                  </p>
                  <p className="mt-1 text-[11px] text-[#52605A]">
                    {kpis?.telegramVerifiedCount ?? 0} terverifikasi TG
                  </p>
                </div>

                <div
                  style={{ animationDelay: '45ms' }}
                  className="cerra-admin-card cerra-admin-card-lift rounded-3xl border border-[#E2E4EC] bg-white p-5"
                >
                  <div className="flex items-center justify-between text-[#52605A]">
                    <span className="text-xs font-medium">Total Topup</span>
                    <Wallet className="h-4 w-4 text-[#064734]" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
                    {formatIDR(kpis?.totalDepositsIdr ?? 0)}
                  </p>
                  <p className="mt-1 text-[11px] text-[#52605A]">
                    {kpis?.completedDepositsCount ?? 0} transaksi
                  </p>
                </div>

                <div
                  style={{ animationDelay: '90ms' }}
                  className="cerra-admin-card cerra-admin-card-lift rounded-3xl border border-[#E2E4EC] bg-white p-5"
                >
                  <div className="flex items-center justify-between text-[#52605A]">
                    <span className="text-xs font-medium">Request AI</span>
                    <Activity className="h-4 w-4 text-[#064734]" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
                    {formatCompactNumber(kpis?.totalRequests ?? 0)}
                  </p>
                  <p className="mt-1 text-[11px] text-[#52605A]">
                    {kpis?.activeApiKeysCount ?? 0} API key aktif
                  </p>
                </div>

                <div
                  style={{ animationDelay: '135ms' }}
                  className="cerra-admin-card cerra-admin-card-lift rounded-3xl border border-[#E2E4EC] bg-white p-5"
                >
                  <div className="flex items-center justify-between text-[#52605A]">
                    <span className="text-xs font-medium">Bonus Beredar</span>
                    <Coins className="h-4 w-4 text-[#064734]" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
                    {formatCompactNumber(kpis?.totalBonusRemaining ?? 0)}
                  </p>
                  <p className="mt-1 text-[11px] text-[#52605A]">
                    {kpis?.activePromoCount ?? 0} promo aktif
                  </p>
                </div>
              </div>

              {/* Live Traffic & DDoS Monitor */}
              <section
                style={{ animationDelay: '160ms' }}
                className={`cerra-admin-card rounded-3xl border bg-white p-5 transition-colors ${
                  traffic?.threatLevel === 'critical'
                    ? 'border-red-300 shadow-[0_0_0_3px_rgba(239,68,68,0.08)]'
                    : traffic?.threatLevel === 'elevated'
                    ? 'border-amber-300'
                    : 'border-[#E2E4EC]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        traffic?.threatLevel === 'critical'
                          ? 'bg-red-50 text-red-600'
                          : traffic?.threatLevel === 'elevated'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-[#E6F0EC] text-[#064734]'
                      }`}
                    >
                      <ShieldAlert className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="text-sm font-semibold text-[#0D1F18]">
                        Monitor Trafik &amp; DDoS
                      </h2>
                      <p className="text-[11px] text-[#52605A]">
                        Pantau lonjakan request dan aktivitas IP mencurigakan (60 dtk terakhir).
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                      traffic?.threatLevel === 'critical'
                        ? 'bg-red-100 text-red-700'
                        : traffic?.threatLevel === 'elevated'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {traffic?.threatLevel === 'critical'
                      ? 'Bahaya DDoS'
                      : traffic?.threatLevel === 'elevated'
                      ? 'Waspada Lonjakan'
                      : 'Trafik Aman'}
                  </span>
                </div>

                {traffic && traffic.alerts.length > 0 && (
                  <div
                    className={`cerra-admin-expand mt-4 space-y-1 rounded-2xl border px-4 py-3 text-xs ${
                      traffic.threatLevel === 'critical'
                        ? 'border-red-200 bg-red-50 text-red-800'
                        : 'border-amber-200 bg-amber-50 text-amber-900'
                    }`}
                  >
                    {traffic.alerts.map((msg, idx) => (
                      <div key={idx} className="flex items-center gap-2 font-medium">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>{msg}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <div style={{ animationDelay: '180ms' }} className="cerra-admin-subtile rounded-2xl bg-[#F7F7FF] p-3.5">
                    <p className="text-[11px] font-medium text-[#52605A]">Request / Detik</p>
                    <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0D1F18]">
                      {traffic?.rpsNow ?? 0}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-[#52605A]">
                      Puncak {traffic?.peakRps ?? 0}/detik
                    </p>
                  </div>

                  <div style={{ animationDelay: '220ms' }} className="cerra-admin-subtile rounded-2xl bg-[#F7F7FF] p-3.5">
                    <p className="text-[11px] font-medium text-[#52605A]">Request / Menit</p>
                    <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0D1F18]">
                      {traffic?.rpm1m ?? 0}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-[#52605A]">
                      {traffic?.total5m ?? 0} dalam 5 menit
                    </p>
                  </div>

                  <div style={{ animationDelay: '260ms' }} className="cerra-admin-subtile rounded-2xl bg-[#F7F7FF] p-3.5">
                    <p className="text-[11px] font-medium text-[#52605A]">IP &amp; User Aktif</p>
                    <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0D1F18]">
                      {traffic?.uniqueIps1m ?? 0}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-[#52605A]">
                      {traffic?.uniqueUsers1m ?? 0} akun aktif
                    </p>
                  </div>

                  <div style={{ animationDelay: '300ms' }} className="cerra-admin-subtile rounded-2xl bg-[#F7F7FF] p-3.5">
                    <p className="text-[11px] font-medium text-[#52605A]">Ditolak (403/429)</p>
                    <p
                      className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                        (traffic?.blocked1m ?? 0) > 0 ? 'text-red-600' : 'text-[#0D1F18]'
                      }`}
                    >
                      {traffic?.blocked1m ?? 0}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] text-[#52605A]">
                      {traffic?.errors1m ?? 0} error (4xx/5xx)
                    </p>
                  </div>
                </div>

                {/* Live 60s Burst Chart */}
                <div className="mt-5">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-[#0D1F18]">
                        Grafik Lonjakan (60 Detik Terakhir)
                      </p>
                      <p className="text-[10px] text-[#52605A]">
                        Interval real-time per 3 detik berdasarkan waktu lokal server
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] font-medium text-[#52605A]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#064734]" /> Request
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> Ditolak
                      </span>
                    </div>
                  </div>
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={(traffic?.timeline || []).map((pt, idx, arr) => ({
                          ...pt,
                          requests: Math.max(0, Number(pt.requests) || 0),
                          blocked: Math.max(0, Number(pt.blocked) || 0),
                          errors: Math.max(0, Number(pt.errors) || 0),
                          clockLabel:
                            idx === arr.length - 1
                              ? 'Sekarang'
                              : formatClockLabel(pt.ts, pt.label),
                        }))}
                        margin={{ top: 8, right: 8, left: 0, bottom: 2 }}
                      >
                        <defs>
                          <linearGradient id="trafficReqGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#064734" stopOpacity={0.28} />
                            <stop offset="100%" stopColor="#064734" stopOpacity={0.02} />
                          </linearGradient>
                          <linearGradient id="trafficBlkGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#ef4444" stopOpacity={0.28} />
                            <stop offset="100%" stopColor="#ef4444" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ECEEF3" vertical={false} />
                        <XAxis
                          dataKey="clockLabel"
                          minTickGap={34}
                          tickLine={false}
                          axisLine={{ stroke: '#E2E4EC' }}
                          tick={{ fontSize: 10, fill: '#52605A' }}
                        />
                        <YAxis
                          allowDecimals={false}
                          domain={[0, (dataMax: number) => Math.max(4, Math.ceil((dataMax || 0) * 1.2))]}
                          tickLine={false}
                          axisLine={false}
                          tick={{ fontSize: 10, fill: '#52605A' }}
                          width={30}
                        />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (!active || !payload?.length) return null;
                            const row = payload[0]?.payload as {
                              ts?: number;
                              clockLabel?: string;
                              requests?: number;
                              blocked?: number;
                              errors?: number;
                            };
                            const fullTime = row.ts
                              ? formatClockLabel(row.ts, row.clockLabel)
                              : row.clockLabel;
                            return (
                              <div className="rounded-xl border border-[#E2E4EC] bg-white px-3 py-2 text-xs shadow-lg">
                                <p className="font-mono text-[11px] font-semibold text-[#0D1F18]">
                                  {fullTime}
                                </p>
                                <div className="mt-1 space-y-0.5 font-mono text-[11px]">
                                  <p className="text-[#064734]">
                                    Request: <span className="font-bold">{row.requests ?? 0}</span>
                                  </p>
                                  <p className="text-red-600">
                                    Ditolak: <span className="font-bold">{row.blocked ?? 0}</span>
                                  </p>
                                  <p className="text-[#52605A]">
                                    Error: <span className="font-bold">{row.errors ?? 0}</span>
                                  </p>
                                </div>
                              </div>
                            );
                          }}
                        />
                        <Area
                          type="linear"
                          baseValue={0}
                          isAnimationActive={false}
                          dot={false}
                          activeDot={{ r: 4, strokeWidth: 0 }}
                          dataKey="requests"
                          name="Request"
                          stroke="#064734"
                          strokeWidth={2}
                          fill="url(#trafficReqGrad)"
                        />
                        <Area
                          type="linear"
                          baseValue={0}
                          isAnimationActive={false}
                          dot={false}
                          activeDot={{ r: 4, strokeWidth: 0 }}
                          dataKey="blocked"
                          name="Ditolak (403/429)"
                          stroke="#ef4444"
                          strokeWidth={2}
                          fill="url(#trafficBlkGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Top Sources & Endpoints */}
                <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
                  <div className="lg:col-span-2">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[#0D1F18]">
                        Sumber Trafik Teratas (IP / User)
                      </h3>
                      <span className="text-[10px] text-[#52605A]">
                        Diurutkan dari 1 menit terakhir
                      </span>
                    </div>
                    <div className="overflow-x-auto pb-1">
                      <table className="w-full min-w-[540px] text-left text-xs">
                        <thead className="border-b border-[#ECEEF3] text-[#52605A]">
                          <tr>
                            <th className="px-2 py-2 pl-0 font-medium">IP / Akun</th>
                            <th className="whitespace-nowrap px-3 py-2 text-right font-medium">1 Menit</th>
                            <th className="whitespace-nowrap px-3 py-2 text-right font-medium">Ditolak</th>
                            <th className="whitespace-nowrap px-3 py-2 font-medium">Status</th>
                            <th className="whitespace-nowrap px-2 py-2 pr-0 text-right font-medium">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#ECEEF3]">
                          {(traffic?.topSources || []).map((src) => {
                            const isLocal =
                              src.ip === '127.0.0.1' ||
                              src.ip === '::1' ||
                              src.ip === 'localhost' ||
                              src.ip === 'unknown';
                            const isAdminSelf =
                              Boolean(adminUser?.email) &&
                              src.email?.toLowerCase() === adminUser?.email?.toLowerCase();
                            return (
                              <tr key={src.ip}>
                                <td className="py-2.5 pr-3">
                                  <p className="font-mono text-[11px] font-semibold text-[#0D1F18]">
                                    {src.ip}
                                  </p>
                                  <p className="max-w-[210px] truncate text-[10px] text-[#52605A]">
                                    {src.email ? `${src.email} · ` : ''}
                                    {src.lastPath}
                                  </p>
                                </td>
                                <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono font-semibold tabular-nums">
                                  {src.req1m}
                                  <span className="block text-[10px] font-normal text-[#52605A]">
                                    {src.req5m} / 5m
                                  </span>
                                </td>
                                <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono tabular-nums">
                                  <span
                                    className={
                                      src.blocked1m > 0 ? 'font-semibold text-red-600' : 'text-[#52605A]'
                                    }
                                  >
                                    {src.blocked1m}
                                  </span>
                                </td>
                                <td className="whitespace-nowrap px-3 py-2.5">
                                  {src.ipBlocked ? (
                                    <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[10px] font-semibold text-red-700">
                                      Diblokir
                                    </span>
                                  ) : src.status === 'attack' ? (
                                    <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[10px] font-semibold text-red-700">
                                      Serangan
                                    </span>
                                  ) : src.status === 'suspect' ? (
                                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                      Waspada
                                    </span>
                                  ) : (
                                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                                      Normal
                                    </span>
                                  )}
                                </td>
                                <td className="whitespace-nowrap py-2.5 pl-2 text-right">
                                  <div className="inline-flex items-center gap-1">
                                    {src.ipBlocked ? (
                                      <button
                                        type="button"
                                        disabled={ipBusy === src.ip}
                                        onClick={() => void handleUnblockIp(src.ip)}
                                        className="inline-flex h-7 items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-600 hover:text-white disabled:opacity-45"
                                      >
                                        Buka IP
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={isLocal || isAdminSelf || ipBusy === src.ip}
                                        title={
                                          isLocal
                                            ? 'IP lokal tidak bisa diblokir'
                                            : isAdminSelf
                                            ? 'IP admin tidak bisa diblokir'
                                            : 'Blokir IP selama 60 menit'
                                        }
                                        onClick={() => void handleBlockIp(src.ip)}
                                        className="inline-flex h-7 items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 text-[10px] font-semibold text-red-700 hover:bg-red-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                                      >
                                        <Ban className="h-3 w-3" />
                                        <span>Blokir IP</span>
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                          {(!traffic || traffic.topSources.length === 0) && (
                            <tr>
                              <td colSpan={5} className="py-6 text-center text-[#52605A]">
                                Belum ada trafik API tercatat dalam 5 menit terakhir.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <h3 className="mb-2 text-xs font-semibold text-[#0D1F18]">
                        Endpoint Terpadat (1 Menit)
                      </h3>
                      <div className="space-y-1.5 text-[11px]">
                        {(traffic?.topEndpoints || []).map((ep) => (
                          <div
                            key={ep.path}
                            className="flex items-center justify-between gap-2 rounded-xl bg-[#F7F7FF] px-3 py-2"
                          >
                            <span className="truncate font-mono text-[#0D1F18]" title={ep.path}>
                              {ep.path}
                            </span>
                            <span className="shrink-0 font-mono font-semibold tabular-nums text-[#064734]">
                              {ep.count}
                            </span>
                          </div>
                        ))}
                        {(!traffic || traffic.topEndpoints.length === 0) && (
                          <p className="rounded-xl bg-[#F7F7FF] px-3 py-3 text-center text-[#52605A]">
                            Menunggu request masuk...
                          </p>
                        )}
                      </div>
                    </div>

                    {traffic && traffic.blockedIps.length > 0 && (
                      <div>
                        <h3 className="mb-2 text-xs font-semibold text-red-700">
                          IP Diblokir ({traffic.blockedIps.length})
                        </h3>
                        <div className="space-y-1.5 text-[11px]">
                          {traffic.blockedIps.map((b) => (
                            <div
                              key={b.ip}
                              className="flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-mono font-semibold text-red-800">
                                  {b.ip}
                                </p>
                                <p className="truncate text-[10px] text-red-600">
                                  Sisa {formatExpiry(b.expiresAt, 'Aktif')}
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={ipBusy === b.ip}
                                onClick={() => void handleUnblockIp(b.ip)}
                                className="shrink-0 rounded-full border border-red-300 bg-white px-2.5 py-1 text-[10px] font-semibold text-red-700 hover:bg-red-600 hover:text-white"
                              >
                                Buka
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </section>

              {/* Charts */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <section
                  style={{ animationDelay: '220ms' }}
                  className="cerra-admin-card cerra-admin-card-lift rounded-3xl border border-[#E2E4EC] bg-white p-5"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-semibold">Trafik Request (12 Jam)</h2>
                      <p className="text-[11px] text-[#52605A]">Agregasi pemakaian API per jam</p>
                    </div>
                    <span className="text-[11px] text-[#52605A]">Auto-update</span>
                  </div>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={(overview?.realtimeSeries || []).map((pt) => ({
                          ...pt,
                          requests: Math.max(0, Number(pt.requests) || 0),
                        }))}
                        margin={{ top: 8, right: 8, left: 0, bottom: 2 }}
                      >
                        <defs>
                          <linearGradient id="adminReqGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#064734" stopOpacity={0.25} />
                            <stop offset="100%" stopColor="#064734" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#ECEEF3" vertical={false} />
                        <XAxis
                          dataKey="label"
                          minTickGap={24}
                          tickLine={false}
                          axisLine={{ stroke: '#E2E4EC' }}
                          tick={{ fontSize: 11, fill: '#52605A' }}
                        />
                        <YAxis
                          allowDecimals={false}
                          domain={[0, (m: number) => Math.max(4, Math.ceil((m || 0) * 1.2))]}
                          tickLine={false}
                          axisLine={false}
                          tick={{ fontSize: 11, fill: '#52605A' }}
                          width={34}
                        />
                        <Tooltip
                          contentStyle={{
                            borderRadius: '14px',
                            border: '1px solid #E2E4EC',
                            fontSize: '12px',
                          }}
                        />
                        <Area
                          type="linear"
                          baseValue={0}
                          isAnimationActive={false}
                          dot={false}
                          activeDot={{ r: 4, strokeWidth: 0 }}
                          dataKey="requests"
                          name="Request"
                          stroke="#064734"
                          strokeWidth={2}
                          fill="url(#adminReqGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                <section
                  style={{ animationDelay: '270ms' }}
                  className="cerra-admin-card cerra-admin-card-lift rounded-3xl border border-[#E2E4EC] bg-white p-5"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-semibold">Revenue Topup (12 Jam)</h2>
                      <p className="text-[11px] text-[#52605A]">Deposit berhasil dalam Rupiah</p>
                    </div>
                    <span className="text-[11px] text-[#52605A]">IDR</span>
                  </div>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={overview?.realtimeSeries || []}
                        margin={{ top: 8, right: 8, left: 0, bottom: 2 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#ECEEF3" vertical={false} />
                        <XAxis
                          dataKey="label"
                          minTickGap={24}
                          tickLine={false}
                          axisLine={{ stroke: '#E2E4EC' }}
                          tick={{ fontSize: 11, fill: '#52605A' }}
                        />
                        <YAxis
                          tickLine={false}
                          axisLine={false}
                          tick={{ fontSize: 11, fill: '#52605A' }}
                          tickFormatter={(val: number) =>
                            val >= 1_000_000
                              ? `${Math.round(val / 1_000_000)}M`
                              : val >= 1000
                              ? `${Math.round(val / 1000)}K`
                              : String(val)
                          }
                          width={42}
                        />
                        <Tooltip
                          formatter={(val: unknown) => formatIDR(Number(val) || 0)}
                          contentStyle={{
                            borderRadius: '14px',
                            border: '1px solid #E2E4EC',
                            fontSize: '12px',
                          }}
                        />
                        <Bar dataKey="revenueIdr" name="Topup" fill="#064734" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
              </div>

              {/* System Health + Recent Usage */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                <section
                  style={{ animationDelay: '310ms' }}
                  className="cerra-admin-card cerra-admin-card-lift rounded-3xl border border-[#E2E4EC] bg-white p-5"
                >
                  <div className="flex items-center gap-2">
                    <Server className="h-4 w-4 text-[#064734]" />
                    <h2 className="text-sm font-semibold">Status Layanan</h2>
                  </div>
                  <div className="mt-4 space-y-2.5 text-xs">
                    {[
                      { label: 'Database', ok: Boolean(health?.supabaseConfigured) },
                      { label: 'Google Auth', ok: Boolean(health?.clerkConfigured) },
                      { label: 'Bot Telegram', ok: Boolean(health?.telegramBotConfigured) },
                      { label: 'QRIS', ok: Boolean(health?.qrisConfigured) },
                    ].map((svc, idx) => (
                      <div
                        key={svc.label}
                        style={{ animationDelay: `${340 + idx * 35}ms` }}
                        className="cerra-admin-subtile flex items-center justify-between rounded-xl bg-[#F7F7FF] px-3 py-2"
                      >
                        <span className="font-medium">{svc.label}</span>
                        <span
                          className={`font-semibold ${svc.ok ? 'text-emerald-700' : 'text-amber-700'}`}
                        >
                          {svc.ok ? 'Aktif' : 'Belum Set'}
                        </span>
                      </div>
                    ))}
                    <div className="flex items-center justify-between pt-2 text-[11px] text-[#52605A]">
                      <span>Uptime {formatUptime(health?.uptimeSeconds ?? 0)}</span>
                      <span>
                        {health?.memoryRssMb ?? 0} MB · {health?.modelsCachedCount ?? 0} model
                      </span>
                    </div>
                  </div>
                </section>

                <section
                  style={{ animationDelay: '350ms' }}
                  className="cerra-admin-card cerra-admin-card-lift rounded-3xl border border-[#E2E4EC] bg-white p-5 lg:col-span-2"
                >
                  <h2 className="text-sm font-semibold">Aktivitas Model Terbaru</h2>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[#ECEEF3] text-[#52605A]">
                        <tr>
                          <th className="pb-2.5 font-medium">Model</th>
                          <th className="pb-2.5 font-medium">User</th>
                          <th className="pb-2.5 text-right font-medium">Token</th>
                          <th className="pb-2.5 text-right font-medium">Waktu</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECEEF3]">
                        {(overview?.recentUsage || []).slice(0, 8).map((log) => (
                          <tr key={log.id} className="cerra-admin-row">
                            <td className="py-2.5 font-mono text-[11px] font-medium">{log.modelId}</td>
                            <td className="py-2.5 text-[#52605A]">{log.email}</td>
                            <td className="py-2.5 text-right font-mono tabular-nums">
                              {formatCompactNumber(log.tokens)}
                            </td>
                            <td className="py-2.5 text-right font-mono text-[11px] text-[#52605A]">
                              {new Date(log.createdAt).toLocaleTimeString('id-ID', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>
                          </tr>
                        ))}
                        {(!overview || overview.recentUsage.length === 0) && (
                          <tr>
                            <td colSpan={4} className="py-8 text-center text-[#52605A]">
                              Belum ada aktivitas model.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>

              {/* Admin API Keys Control */}
              <section
                style={{ animationDelay: '390ms' }}
                className="cerra-admin-card rounded-3xl border border-[#E2E4EC] bg-white p-5"
              >
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-[#064734]" />
                    <h2 className="text-sm font-semibold">Kontrol API Keys</h2>
                  </div>
                  <span className="font-mono text-xs text-[#52605A]">
                    {apiKeys.filter((k) => k.status === 'active').length}/{apiKeys.length} aktif
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#ECEEF3] text-[#52605A]">
                      <tr>
                        <th className="pb-2.5 font-medium">Nama</th>
                        <th className="pb-2.5 font-medium">Key</th>
                        <th className="pb-2.5 font-medium">Pemilik</th>
                        <th className="pb-2.5 text-right font-medium">Request</th>
                        <th className="pb-2.5 font-medium">Status</th>
                        <th className="pb-2.5 text-right font-medium">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECEEF3]">
                      {apiKeys.map((k) => (
                        <tr key={k.id} className="cerra-admin-row">
                          <td className="py-3 font-semibold">{k.name}</td>
                          <td className="py-3 font-mono text-[11px] text-[#52605A]">
                            {k.prefix}••••{k.last4}
                          </td>
                          <td className="py-3 text-[#52605A]">{k.ownerEmail || 'Guest'}</td>
                          <td className="py-3 text-right font-mono tabular-nums">{k.requestCount}</td>
                          <td className="py-3">
                            {k.status === 'active' ? (
                              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                Aktif
                              </span>
                            ) : k.status === 'expired' ? (
                              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                                Expired
                              </span>
                            ) : (
                              <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
                                Nonaktif
                              </span>
                            )}
                          </td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={keyBusyId === k.id || (k.expired && k.revoked)}
                                onClick={() => void handleToggleApiKey(k)}
                                className={`cerra-admin-btn inline-flex h-8 items-center gap-1 rounded-full border px-3 text-[11px] font-semibold disabled:opacity-45 ${
                                  k.revoked
                                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white'
                                    : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-600 hover:text-white'
                                }`}
                              >
                                <Power className="h-3 w-3" />
                                <span>{k.revoked ? 'Aktifkan' : 'Matikan'}</span>
                              </button>
                              <button
                                type="button"
                                disabled={keyBusyId === k.id}
                                aria-label="Hapus API key"
                                onClick={() => void handleDeleteApiKey(k)}
                                className="cerra-admin-btn flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E4EC] text-[#52605A] hover:border-red-300 hover:text-red-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {apiKeys.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-[#52605A]">
                            Belum ada API key terdaftar.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          )}

          {/* DAFTAR PENGGUNA */}
          {section === 'users' && (
            <section
              key="section-users"
              className="cerra-admin-section rounded-3xl border border-[#E2E4EC] bg-white p-5"
            >
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold">
                    Total {filteredUsers.length} pengguna
                  </h2>
                  <span className="rounded-full bg-[#E6F0EC] px-2.5 py-0.5 text-[10px] font-semibold text-[#064734]">
                    {overview?.dataSource === 'supabase'
                      ? 'Sumber: SQL'
                      : overview?.dataSource === 'hybrid'
                      ? 'Sumber: SQL + Lokal'
                      : 'Sumber: Lokal'}
                  </span>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#52605A]" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Cari email atau nama..."
                    className="h-10 w-full rounded-full border border-[#E2E4EC] bg-[#F7F7FF] pr-4 pl-10 text-xs transition-colors focus:border-[#064734] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {sqlWarningBanner && <div className="mb-4">{sqlWarningBanner}</div>}

              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#ECEEF3] text-[#52605A]">
                    <tr>
                      <th className="pb-2.5 font-medium">Pengguna</th>
                      <th className="pb-2.5 font-medium">Status</th>
                      <th className="pb-2.5 font-medium">Telegram</th>
                      <th className="pb-2.5 text-right font-medium">Saldo</th>
                      <th className="pb-2.5 text-right font-medium">Token</th>
                      <th className="pb-2.5 text-right font-medium">Req</th>
                      <th className="pb-2.5 text-right font-medium">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEEF3]">
                    {filteredUsers.map((u, idx) => {
                      const isMainAdmin =
                        Boolean(adminUser?.email) &&
                        u.email.toLowerCase() === adminUser?.email?.toLowerCase();
                      const canActEmail = Boolean(u.email && u.email !== '-');
                      return (
                        <tr
                          key={u.id}
                          style={{ animationDelay: `${Math.min(idx, 10) * 24}ms` }}
                          className="cerra-admin-row"
                        >
                          <td className="py-3">
                            <p className="font-semibold text-[#0D1F18]">{u.name}</p>
                            <p className="text-[11px] text-[#52605A]">{u.email}</p>
                          </td>
                          <td className="py-3">
                            {u.banned ? (
                              <div>
                                <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700">
                                  Banned
                                </span>
                                <p className="mt-1 max-w-[160px] truncate text-[10px] text-red-600" title={u.banReason || ''}>
                                  {u.bannedUntil ? formatExpiry(u.bannedUntil) : 'Permanen'}
                                </p>
                              </div>
                            ) : (
                              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                                Aktif
                              </span>
                            )}
                          </td>
                          <td className="py-3">
                            <span
                              className={`text-[11px] font-semibold ${
                                u.telegramVerified
                                  ? 'text-emerald-700'
                                  : u.telegramStatus === 'pending'
                                  ? 'text-amber-700'
                                  : 'text-[#52605A]'
                              }`}
                            >
                              {u.telegramVerified
                                ? 'Verified'
                                : u.telegramStatus === 'pending'
                                ? 'Pending'
                                : 'Belum'}
                            </span>
                          </td>
                          <td className="py-3 text-right font-mono tabular-nums">
                            {formatIDR(u.balanceIdr)}
                          </td>
                          <td className="py-3 text-right font-mono tabular-nums">
                            {formatCompactNumber(u.freeTokensRemaining + u.bonusTokensRemaining)}
                          </td>
                          <td className="py-3 text-right font-mono tabular-nums">{u.totalRequests}</td>
                          <td className="py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {canActEmail && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setGiftMode('single');
                                    setGiftEmail(u.email);
                                    setSection('gift');
                                  }}
                                  className="inline-flex h-8 items-center gap-1 rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-3 text-[11px] font-semibold text-[#064734] transition-colors hover:border-[#064734] hover:bg-[#E6F0EC]"
                                >
                                  <Gift className="h-3 w-3" />
                                  <span>Gift</span>
                                </button>
                              )}
                              {isMainAdmin ? (
                                <span className="px-2 text-[11px] font-semibold text-[#064734]">Admin</span>
                              ) : !canActEmail ? (
                                <span className="px-2 text-[11px] text-[#52605A]">-</span>
                              ) : u.banned ? (
                                <button
                                  type="button"
                                  disabled={banBusy}
                                  onClick={() => void handleUnbanUser(u.email)}
                                  className="inline-flex h-8 items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 text-[11px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white"
                                >
                                  Buka Ban
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setBanTarget(u);
                                    setBanDurationHours(24);
                                    setBanReason('');
                                  }}
                                  className="inline-flex h-8 items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 text-[11px] font-semibold text-red-700 transition-colors hover:bg-red-600 hover:text-white"
                                >
                                  <Ban className="h-3 w-3" />
                                  <span>Ban</span>
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {filteredUsers.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-[#52605A]">
                          Tidak ada pengguna ditemukan.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Mobile User Cards (Ban & Gift buttons always visible without horizontal scroll) */}
              <div className="space-y-3 md:hidden">
                {filteredUsers.map((u, idx) => {
                  const isMainAdmin =
                    Boolean(adminUser?.email) &&
                    u.email.toLowerCase() === adminUser?.email?.toLowerCase();
                  const canActEmail = Boolean(u.email && u.email !== '-');
                  return (
                    <div
                      key={u.id}
                      style={{ animationDelay: `${Math.min(idx, 10) * 35}ms` }}
                      className="cerra-admin-card rounded-2xl border border-[#ECEEF3] bg-[#F7F7FF]/60 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#0D1F18]">{u.name}</p>
                          <p className="truncate text-[11px] text-[#52605A]">{u.email}</p>
                        </div>
                        {u.banned ? (
                          <span className="shrink-0 rounded-full bg-red-50 px-2.5 py-0.5 text-[10px] font-semibold text-red-700">
                            Banned
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                            Aktif
                          </span>
                        )}
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-white p-2.5 text-center">
                        <div>
                          <p className="text-[10px] text-[#52605A]">Saldo</p>
                          <p className="font-mono text-[11px] font-semibold tabular-nums">
                            {formatIDR(u.balanceIdr)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-[#52605A]">Token</p>
                          <p className="font-mono text-[11px] font-semibold tabular-nums">
                            {formatCompactNumber(u.freeTokensRemaining + u.bonusTokensRemaining)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] text-[#52605A]">Req</p>
                          <p className="font-mono text-[11px] font-semibold tabular-nums">
                            {u.totalRequests}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center gap-2">
                        {canActEmail && (
                          <button
                            type="button"
                            onClick={() => {
                              setGiftMode('single');
                              setGiftEmail(u.email);
                              setSection('gift');
                            }}
                            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E2E4EC] bg-white text-xs font-semibold text-[#064734]"
                          >
                            <Gift className="h-3.5 w-3.5" />
                            <span>Gift Token</span>
                          </button>
                        )}
                        {isMainAdmin ? (
                          <span className="inline-flex h-9 flex-1 items-center justify-center rounded-full bg-[#E6F0EC] text-xs font-semibold text-[#064734]">
                            Admin Utama
                          </span>
                        ) : !canActEmail ? null : u.banned ? (
                          <button
                            type="button"
                            disabled={banBusy}
                            onClick={() => void handleUnbanUser(u.email)}
                            className="inline-flex h-9 flex-1 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-700"
                          >
                            Buka Ban
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setBanTarget(u);
                              setBanDurationHours(24);
                              setBanReason('');
                            }}
                            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full border border-red-200 bg-red-50 text-xs font-semibold text-red-700"
                          >
                            <Ban className="h-3.5 w-3.5" />
                            <span>Ban</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {filteredUsers.length === 0 && (
                  <p className="py-10 text-center text-xs text-[#52605A]">
                    Tidak ada pengguna ditemukan.
                  </p>
                )}
              </div>
            </section>
          )}

          {/* GIFT TOKEN */}
          {section === 'gift' && (
            <div key="section-gift" className="cerra-admin-section grid grid-cols-1 gap-5 lg:grid-cols-5">
              <form
                onSubmit={handleGiftSubmit}
                style={{ animationDelay: '0ms' }}
                className="cerra-admin-card space-y-5 rounded-3xl border border-[#E2E4EC] bg-white p-6 lg:col-span-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#E6F0EC] text-[#064734]">
                      <Gift className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-sm font-semibold text-[#0D1F18]">Kirim Gift Token</h2>
                      <p className="text-[11px] text-[#52605A]">
                        Token ditambahkan ke saldo bonus permanen pengguna.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Berapa Token */}
                <div>
                  <label
                    htmlFor="admin-gift-amount-input"
                    className="mb-1.5 block text-xs font-medium text-[#52605A]"
                  >
                    Berapa Token
                  </label>
                  <input
                    id="admin-gift-amount-input"
                    type="text"
                    inputMode="numeric"
                    required
                    value={giftAmount}
                    onChange={(e) => setGiftAmount(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="1000000"
                    className="h-12 w-full rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-5 font-mono text-base font-semibold text-[#064734] focus:border-[#064734] focus:bg-white focus:outline-none"
                  />
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {GIFT_TOKEN_PRESETS.map((preset) => {
                      const active = parsedGiftAmount === preset.value;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setGiftAmount(String(preset.value))}
                          className={`rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-semibold transition-colors ${
                            active
                              ? 'border-[#064734] bg-[#064734] text-white'
                              : 'border-[#E2E4EC] bg-[#F7F7FF] text-[#0D1F18] hover:border-[#064734]/40'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-[11px] text-[#52605A]">
                    Nominal:{' '}
                    <span className="font-mono font-semibold text-[#064734]">
                      {parsedGiftAmount.toLocaleString('id-ID')} token
                    </span>
                    {giftMode === 'all' && validGiftEmailUsersCount > 0 && parsedGiftAmount > 0 && (
                      <>
                        {' '}
                        · Total distribusi:{' '}
                        <span className="font-mono font-semibold text-[#0D1F18]">
                          {(parsedGiftAmount * validGiftEmailUsersCount).toLocaleString('id-ID')} token
                        </span>
                      </>
                    )}
                  </p>
                </div>

                {/* Usernya + Tombol Semua Pengguna */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-medium text-[#52605A]">Usernya</label>
                    <button
                      type="button"
                      id="admin-gift-all-users-btn"
                      onClick={() => setGiftMode((m) => (m === 'all' ? 'single' : 'all'))}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-xs font-semibold transition-all ${
                        giftMode === 'all'
                          ? 'border-[#064734] bg-[#064734] text-white shadow-sm'
                          : 'border-[#E2E4EC] bg-[#F7F7FF] text-[#064734] hover:border-[#064734]/50 hover:bg-[#E6F0EC]'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5" />
                      <span>Semua Pengguna</span>
                      {giftMode === 'all' && <Check className="h-3.5 w-3.5" />}
                    </button>
                  </div>

                  {giftMode === 'all' ? (
                    <div className="flex items-start gap-3 rounded-2xl border border-[#064734]/20 bg-[#E6F0EC]/70 p-4 text-xs text-[#064734]">
                      <Users className="mt-0.5 h-4 w-4 shrink-0" />
                      <div>
                        <p className="font-semibold">
                          Target: Semua Pengguna ({validGiftEmailUsersCount} akun)
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#064734]/80">
                          Setiap pengguna di database SQL akan menerima{' '}
                          <span className="font-mono font-semibold">
                            {parsedGiftAmount.toLocaleString('id-ID')}
                          </span>{' '}
                          bonus token.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2.5 rounded-2xl border border-[#E2E4EC] bg-[#F7F7FF]/60 p-3.5">
                      {selectedGiftUser && (
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#064734]/25 bg-white px-3.5 py-2.5">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#0D1F18]">
                              {selectedGiftUser.name}
                            </p>
                            <p className="truncate text-[11px] text-[#52605A]">
                              {selectedGiftUser.email} · Bonus:{' '}
                              {formatCompactNumber(selectedGiftUser.bonusTokensRemaining)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setGiftEmail('')}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#52605A] hover:bg-[#F7F7FF]"
                            aria-label="Hapus pilihan pengguna"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}

                      <div className="relative">
                        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#52605A]" />
                        <input
                          type="text"
                          value={giftUserSearch}
                          onChange={(e) => setGiftUserSearch(e.target.value)}
                          placeholder="Cari nama atau email pengguna dari SQL..."
                          className="h-10 w-full rounded-full border border-[#E2E4EC] bg-white pr-4 pl-9 text-xs focus:border-[#064734] focus:outline-none"
                        />
                      </div>

                      <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
                        {selectableGiftUsers.map((u) => {
                          const isSelected = giftEmail.toLowerCase() === u.email.toLowerCase();
                          return (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => setGiftEmail(u.email)}
                              className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                                isSelected
                                  ? 'bg-[#064734] text-white'
                                  : 'bg-white text-[#0D1F18] hover:bg-[#E6F0EC]/70'
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="truncate font-semibold">{u.name}</p>
                                <p
                                  className={`truncate text-[10px] ${
                                    isSelected ? 'text-white/80' : 'text-[#52605A]'
                                  }`}
                                >
                                  {u.email}
                                </p>
                              </div>
                              <span
                                className={`shrink-0 font-mono text-[10px] font-semibold tabular-nums ${
                                  isSelected ? 'text-emerald-200' : 'text-[#064734]'
                                }`}
                              >
                                {formatCompactNumber(u.bonusTokensRemaining)}
                              </span>
                            </button>
                          );
                        })}
                        {selectableGiftUsers.length === 0 && (
                          <p className="py-6 text-center text-xs text-[#52605A]">
                            Tidak ada pengguna ditemukan.
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Catatan */}
                <div>
                  <label
                    htmlFor="admin-gift-note-input"
                    className="mb-1.5 block text-xs font-medium text-[#52605A]"
                  >
                    Catatan (Opsional)
                  </label>
                  <input
                    id="admin-gift-note-input"
                    type="text"
                    maxLength={120}
                    value={giftNote}
                    onChange={(e) => setGiftNote(e.target.value)}
                    placeholder="Contoh: Bonus event akhir tahun"
                    className="h-11 w-full rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-5 text-xs focus:border-[#064734] focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={giftSubmitting || parsedGiftAmount < 1}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#064734] text-sm font-semibold text-white transition-colors hover:bg-[#043627] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  <span>
                    {giftSubmitting
                      ? 'Mengirim...'
                      : giftMode === 'all'
                      ? `Kirim ke Semua Pengguna (${validGiftEmailUsersCount})`
                      : 'Kirim Gift Token'}
                  </span>
                </button>
              </form>

              {/* Riwayat Gift Token */}
              <section
                style={{ animationDelay: '70ms' }}
                className="cerra-admin-card rounded-3xl border border-[#E2E4EC] bg-white p-6 lg:col-span-2"
              >
                <h2 className="text-sm font-semibold text-[#0D1F18]">Riwayat Gift Token</h2>
                <div className="mt-4 space-y-3">
                  {(overview?.recentGifts || []).map((g, idx) => (
                    <div
                      key={g.id}
                      style={{ animationDelay: `${Math.min(idx, 8) * 35}ms` }}
                      className="cerra-admin-subtile rounded-2xl border border-[#ECEEF3] bg-[#F7F7FF]/60 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 truncate text-xs font-semibold text-[#0D1F18]">
                          {g.targetLabel}
                        </p>
                        <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                          +{formatCompactNumber(g.amountPerUser)}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[#52605A]">
                        Total {g.totalTokens.toLocaleString('id-ID')} token · {g.recipientCount} user
                      </p>
                      {g.note && (
                        <p className="mt-1 text-[11px] text-[#064734]">"{g.note}"</p>
                      )}
                      <p className="mt-1 font-mono text-[10px] text-[#52605A]">
                        {new Date(g.createdAt).toLocaleString('id-ID')}
                      </p>
                    </div>
                  ))}
                  {(!overview?.recentGifts || overview.recentGifts.length === 0) && (
                    <p className="py-10 text-center text-xs text-[#52605A]">
                      Belum ada riwayat gift token.
                    </p>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* CODE PROMO */}
          {section === 'promos' && (
            <div key="section-promos" className="cerra-admin-section grid grid-cols-1 gap-5 lg:grid-cols-5">
              <form
                onSubmit={(e) => void handleCreatePromo(e)}
                style={{ animationDelay: '0ms' }}
                className="cerra-admin-card space-y-4 rounded-3xl border border-[#E2E4EC] bg-white p-6 lg:col-span-2"
              >
                <div className="flex items-center gap-2">
                  <Plus className="h-4 w-4 text-[#064734]" />
                  <h2 className="text-sm font-semibold">Buat Code Promo</h2>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#52605A]">Kode</label>
                  <input
                    type="text"
                    required
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    placeholder="HEMAT20"
                    className="h-12 w-full rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-5 font-mono text-sm uppercase tracking-wide focus:border-[#064734] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#52605A]">Tipe</label>
                    <div className="relative">
                      <select
                        value={promoType}
                        onChange={(e) =>
                          setPromoType(e.target.value === 'fixed' ? 'fixed' : 'percent')
                        }
                        className="h-11 w-full appearance-none rounded-full border border-[#E2E4EC] bg-[#F7F7FF] pr-9 pl-4 text-xs font-semibold focus:border-[#064734] focus:bg-white focus:outline-none"
                      >
                        <option value="percent">Persen (%)</option>
                        <option value="fixed">Nominal (Rp)</option>
                      </select>
                      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#52605A]" />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#52605A]">Nilai</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={promoValue}
                      onChange={(e) => setPromoValue(e.target.value)}
                      className="h-11 w-full rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-4 font-mono text-sm focus:border-[#064734] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="admin-promo-expiry-select"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#52605A]"
                  >
                    <Clock className="h-3.5 w-3.5 text-[#064734]" />
                    <span>Masa Berlaku (Expired)</span>
                  </label>
                  <div className="relative">
                    <select
                      id="admin-promo-expiry-select"
                      value={promoDurationHours}
                      onChange={(e) => setPromoDurationHours(Number(e.target.value))}
                      className="h-12 w-full appearance-none rounded-full border border-[#E2E4EC] bg-[#F7F7FF] pr-10 pl-5 text-sm font-medium text-[#0D1F18] focus:border-[#064734] focus:bg-white focus:outline-none"
                    >
                      {PROMO_DURATION_OPTIONS.map((opt) => (
                        <option key={opt.label} value={opt.hours}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 text-[#52605A]" />
                  </div>
                  {promoDurationHours === -1 && (
                    <input
                      type="number"
                      min={1}
                      value={promoCustomHours}
                      onChange={(e) => setPromoCustomHours(e.target.value)}
                      placeholder="Jumlah jam"
                      className="mt-2.5 h-11 w-full rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-4 font-mono text-sm focus:border-[#064734] focus:bg-white focus:outline-none"
                    />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#52605A]">Min Topup</label>
                    <input
                      type="number"
                      min={0}
                      value={promoMinAmount}
                      onChange={(e) => setPromoMinAmount(e.target.value)}
                      className="h-11 w-full rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-4 font-mono text-xs focus:border-[#064734] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#52605A]">Kuota Pakai</label>
                    <input
                      type="number"
                      min={1}
                      value={promoMaxUses}
                      onChange={(e) => setPromoMaxUses(e.target.value)}
                      placeholder="Tak terbatas"
                      className="h-11 w-full rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-4 font-mono text-xs focus:border-[#064734] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {promoType === 'percent' && (
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#52605A]">
                      Maks Potongan (Rp)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={promoMaxDiscount}
                      onChange={(e) => setPromoMaxDiscount(e.target.value)}
                      placeholder="Opsional"
                      className="h-11 w-full rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-4 font-mono text-xs focus:border-[#064734] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#52605A]">Label</label>
                  <input
                    type="text"
                    value={promoLabel}
                    onChange={(e) => setPromoLabel(e.target.value)}
                    placeholder="Opsional"
                    className="h-11 w-full rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-4 text-xs focus:border-[#064734] focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={promoSubmitting}
                  className="h-12 w-full rounded-full bg-[#064734] text-sm font-semibold text-white transition-colors hover:bg-[#043627] disabled:opacity-60"
                >
                  {promoSubmitting ? 'Menyimpan...' : 'Buat Code Promo'}
                </button>
              </form>

              <section
                style={{ animationDelay: '70ms' }}
                className="cerra-admin-card rounded-3xl border border-[#E2E4EC] bg-white p-6 lg:col-span-3"
              >
                <h2 className="text-sm font-semibold">Daftar Code Promo</h2>
                <div className="mt-4 space-y-3">
                  {(overview?.promos || []).map((p, idx) => (
                    <div
                      key={p.code}
                      style={{ animationDelay: `${Math.min(idx, 8) * 35}ms` }}
                      className="cerra-admin-subtile flex flex-col gap-3 rounded-2xl border border-[#ECEEF3] bg-[#F7F7FF]/60 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-bold text-[#064734]">{p.code}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              p.status === 'active'
                                ? 'bg-emerald-100 text-emerald-800'
                                : p.status === 'expired'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {p.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#52605A]">
                          {p.type === 'percent' ? `${p.value}%` : formatIDR(p.value)} · Min{' '}
                          {formatIDR(p.minAmount)} · {formatExpiry(p.expiresAt)}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-[#52605A]">
                          Pakai {p.usedCount}
                          {p.maxUses ? `/${p.maxUses}` : ''}
                        </p>
                      </div>

                      {p.source !== 'env' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleTogglePromo(p.code, p.active)}
                            className="rounded-full border border-[#E2E4EC] bg-white px-3.5 py-1.5 text-[11px] font-semibold text-[#0D1F18] hover:border-[#064734]"
                          >
                            {p.active ? 'Matikan' : 'Aktifkan'}
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${p.code}`}
                            onClick={() => void handleDeletePromo(p.code)}
                            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E4EC] bg-white text-[#52605A] hover:border-red-300 hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                  {(!overview || overview.promos.length === 0) && (
                    <p className="py-10 text-center text-xs text-[#52605A]">
                      Belum ada kode promo aktif.
                    </p>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* PROVIDERS / CUSTOM PROVIDERS */}
          {section === 'providers' && (
            <div key="section-providers" className="cerra-admin-section grid grid-cols-1 gap-5 lg:grid-cols-5">
              <form
                onSubmit={(e) => void handleAddProvider(e)}
                style={{ animationDelay: '0ms' }}
                className="cerra-admin-card space-y-4 rounded-3xl border border-[#E2E4EC] bg-white p-6 lg:col-span-2"
              >
                <div className="flex items-center gap-2">
                  <Plus className="h-4 w-4 text-[#064734]" />
                  <h2 className="text-sm font-semibold">Tambah Provider</h2>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#52605A]">
                    Nama Provider
                  </label>
                  <input
                    type="text"
                    value={provName}
                    onChange={(e) => setProvName(e.target.value)}
                    placeholder="Opsional (auto dari URL)"
                    className="h-12 w-full rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-5 text-sm focus:border-[#064734] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#52605A]">Base URL</label>
                  <input
                    type="url"
                    required
                    value={provBaseUrl}
                    onChange={(e) => setProvBaseUrl(e.target.value)}
                    placeholder="https://api.provider.com/v1"
                    className="h-12 w-full rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-5 font-mono text-xs focus:border-[#064734] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#52605A]">API Key</label>
                  <input
                    type="password"
                    required
                    value={provApiKey}
                    onChange={(e) => setProvApiKey(e.target.value)}
                    placeholder="sk-..."
                    className="h-12 w-full rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-5 font-mono text-xs focus:border-[#064734] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#52605A]">
                    Jenis Model
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setProvTier('free')}
                      className={`h-11 rounded-full border text-xs font-semibold transition-all ${
                        provTier === 'free'
                          ? 'border-[#064734] bg-[#064734] text-white'
                          : 'border-[#E2E4EC] bg-[#F7F7FF] text-[#0D1F18] hover:border-[#064734]/40'
                      }`}
                    >
                      Free
                    </button>
                    <button
                      type="button"
                      onClick={() => setProvTier('paid')}
                      className={`h-11 rounded-full border text-xs font-semibold transition-all ${
                        provTier === 'paid'
                          ? 'border-[#064734] bg-[#064734] text-white'
                          : 'border-[#E2E4EC] bg-[#F7F7FF] text-[#0D1F18] hover:border-[#064734]/40'
                      }`}
                    >
                      Paid
                    </button>
                  </div>
                  <p className="mt-2 text-[11px] text-[#52605A]">
                    Semua model Free maupun Paid (suara, teks, code, gambar, video, dll) diimpor otomatis. Pilihan ini menjadi tier default bagi model tanpa info harga eksplisit.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={provSubmitting}
                  className="h-12 w-full rounded-full bg-[#064734] text-sm font-semibold text-white transition-colors hover:bg-[#043627] disabled:opacity-60"
                >
                  {provSubmitting ? 'Mengimpor...' : 'Simpan & Deteksi Model'}
                </button>
              </form>

              <section
                style={{ animationDelay: '70ms' }}
                className="cerra-admin-card rounded-3xl border border-[#E2E4EC] bg-white p-6 lg:col-span-3"
              >
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-sm font-semibold">Provider Terhubung</h2>
                  <span className="font-mono text-xs text-[#52605A]">
                    {providers.reduce((s, p) => s + (p.enabled ? p.modelCount : 0), 0)} model aktif
                  </span>
                </div>

                <div className="space-y-3">
                  {providers.map((prov, idx) => {
                    const isExpanded = expandedProvId === prov.id;
                    return (
                      <div
                        key={prov.id}
                        style={{ animationDelay: `${Math.min(idx, 8) * 40}ms` }}
                        className="cerra-admin-subtile rounded-2xl border border-[#ECEEF3] bg-[#F7F7FF]/60 p-4"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-[#0D1F18]">{prov.name}</span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                                  prov.tier === 'paid'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {prov.tier}
                              </span>
                              {(() => {
                                const isActive = (prov.status ?? (prov.enabled ? 'active' : 'nonactive')) === 'active';
                                return (
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                      isActive
                                        ? 'bg-[#E6F0EC] text-[#064734]'
                                        : 'bg-slate-200 text-slate-600'
                                    }`}
                                  >
                                    {isActive ? 'active' : 'nonactive'}
                                  </span>
                                );
                              })()}
                            </div>
                            <p className="mt-1 truncate font-mono text-[11px] text-[#52605A]">
                              {prov.baseUrl}
                            </p>
                            <p className="mt-0.5 font-mono text-[11px] text-[#52605A]">
                              Key {prov.apiKeyMask} · {prov.modelCount} model
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={provBusyId === prov.id}
                              onClick={() => startEditProvider(prov)}
                              className="inline-flex items-center gap-1 rounded-full border border-[#E2E4EC] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#0D1F18] hover:border-[#064734]"
                            >
                              <Pencil className="h-3 w-3" />
                              <span>{editingProvId === prov.id ? 'Tutup' : 'Edit'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={provBusyId === prov.id}
                              onClick={() =>
                                void handlePatchProvider(prov, {
                                  tier: prov.tier === 'paid' ? 'free' : 'paid',
                                })
                              }
                              className="rounded-full border border-[#E2E4EC] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#0D1F18] hover:border-[#064734]"
                            >
                              Ubah ke {prov.tier === 'paid' ? 'Free' : 'Paid'}
                            </button>
                            <button
                              type="button"
                              disabled={provBusyId === prov.id}
                              onClick={() => void handleSyncProvider(prov)}
                              className="inline-flex items-center gap-1 rounded-full border border-[#E2E4EC] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#064734] hover:border-[#064734]"
                            >
                              <RefreshCw
                                className={`h-3 w-3 ${provBusyId === prov.id ? 'animate-spin' : ''}`}
                              />
                              <span>Sync</span>
                            </button>
                            <button
                              type="button"
                              disabled={provBusyId === prov.id}
                              onClick={() => {
                                const nextEnabled = !prov.enabled;
                                void handlePatchProvider(prov, {
                                  enabled: nextEnabled,
                                  status: nextEnabled ? 'active' : 'nonactive',
                                });
                              }}
                              className="rounded-full border border-[#E2E4EC] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#52605A] hover:border-[#064734]"
                            >
                              {prov.enabled ? 'Matikan' : 'Aktifkan'}
                            </button>
                            <button
                              type="button"
                              disabled={provBusyId === prov.id}
                              aria-label={`Hapus ${prov.name}`}
                              onClick={() => void handleDeleteProvider(prov)}
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E4EC] bg-white text-[#52605A] hover:border-red-300 hover:text-red-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {editingProvId === prov.id && (
                          <form
                            onSubmit={(e) => void handleSaveEditProvider(e, prov)}
                            className="cerra-admin-expand mt-3 space-y-2.5 rounded-xl border border-[#E2E4EC] bg-white p-3.5"
                          >
                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                              <div>
                                <label className="mb-1 block text-[10px] font-medium text-[#52605A]">
                                  Nama Provider
                                </label>
                                <input
                                  type="text"
                                  value={editProvName}
                                  onChange={(e) => setEditProvName(e.target.value)}
                                  className="h-9 w-full rounded-xl border border-[#E2E4EC] bg-[#F7F7FF] px-3 text-xs focus:border-[#064734] focus:bg-white focus:outline-none"
                                />
                              </div>
                              <div>
                                <label className="mb-1 block text-[10px] font-medium text-[#52605A]">
                                  Base URL
                                </label>
                                <input
                                  type="url"
                                  required
                                  value={editProvBaseUrl}
                                  onChange={(e) => setEditProvBaseUrl(e.target.value)}
                                  className="h-9 w-full rounded-xl border border-[#E2E4EC] bg-[#F7F7FF] px-3 font-mono text-xs focus:border-[#064734] focus:bg-white focus:outline-none"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="mb-1 block text-[10px] font-medium text-[#52605A]">
                                API Key Baru (opsional — kosongkan jika tidak ingin ubah)
                              </label>
                              <input
                                type="password"
                                value={editProvApiKey}
                                onChange={(e) => setEditProvApiKey(e.target.value)}
                                placeholder="sk-..."
                                className="h-9 w-full rounded-xl border border-[#E2E4EC] bg-[#F7F7FF] px-3 font-mono text-xs focus:border-[#064734] focus:bg-white focus:outline-none"
                              />
                            </div>
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingProvId(null)}
                                className="h-8 rounded-full px-3 text-[11px] font-medium text-[#52605A] hover:bg-[#F7F7FF]"
                              >
                                Batal
                              </button>
                              <button
                                type="submit"
                                disabled={provBusyId === prov.id}
                                className="h-8 rounded-full bg-[#064734] px-4 text-[11px] font-semibold text-white hover:bg-[#043627] disabled:opacity-55"
                              >
                                Simpan &amp; Sync
                              </button>
                            </div>
                          </form>
                        )}

                        {prov.lastError && (
                          <p className="mt-2.5 flex items-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-[11px] text-red-700">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                            <span>{prov.lastError}</span>
                          </p>
                        )}

                        {prov.detectedCapabilities.length > 0 && (
                          <div className="mt-3 flex flex-wrap items-center gap-1.5">
                            {prov.detectedCapabilities.map((cap) => (
                              <span
                                key={cap.name}
                                className="rounded-full border border-[#E2E4EC] bg-white px-2.5 py-0.5 text-[10px] font-medium text-[#0D1F18]"
                              >
                                {CAP_LABELS[cap.name] || cap.name} · {cap.count}
                              </span>
                            ))}
                          </div>
                        )}

                        {prov.sampleModels.length > 0 && (
                          <div className="mt-3">
                            <button
                              type="button"
                              onClick={() => setExpandedProvId(isExpanded ? null : prov.id)}
                              className="text-[11px] font-semibold text-[#064734] hover:underline"
                            >
                              {isExpanded ? 'Sembunyikan daftar model' : `Lihat ${prov.sampleModels.length} contoh model`}
                            </button>
                            {isExpanded && (
                              <div className="cerra-admin-expand mt-2 divide-y divide-[#ECEEF3] rounded-xl border border-[#E2E4EC] bg-white px-3">
                                {prov.sampleModels.map((m) => (
                                  <div key={m.id} className="flex items-center justify-between gap-2 py-2 text-[11px]">
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5">
                                        <p className="truncate font-semibold text-[#0D1F18]">{m.name}</p>
                                        <span
                                          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase ${
                                            m.tier === 'paid'
                                              ? 'bg-amber-100 text-amber-800'
                                              : 'bg-emerald-100 text-emerald-800'
                                          }`}
                                        >
                                          {m.tier === 'paid' ? 'Paid' : 'Free'}
                                        </span>
                                      </div>
                                      <p className="truncate font-mono text-[10px] text-[#52605A]">
                                        {m.id}
                                      </p>
                                      <p className="mt-0.5 truncate font-mono text-[10px] text-[#064734]">
                                        Konteks {formatTokens(m.contextLength)} · Input{' '}
                                        {formatPerMillionIdr(m.inputPrice)}/M · Output{' '}
                                        {formatPerMillionIdr(m.outputPrice)}/M
                                      </p>
                                    </div>
                                    <span className="shrink-0 font-mono text-[10px] text-[#52605A]">
                                      {m.capabilities.map((c) => CAP_LABELS[c] || c).join(', ')}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {providers.length === 0 && (
                    <p className="py-10 text-center text-xs text-[#52605A]">
                      Belum ada provider custom. Tambahkan Base URL dan API Key di sebelah kiri.
                    </p>
                  )}
                </div>
              </section>
            </div>
          )}

          {/* MODELS MONITOR (GROUPED BY PROVIDER SOURCE WITH PAID/FREE CUSTOM DROPDOWN & AKTIF / NONAKTIF / HAPUS) */}
          {section === 'models' && (
            <div key="section-models" className="cerra-admin-section space-y-5">
              {/* Summary + Filter Card */}
              <section className="cerra-admin-card rounded-3xl border border-[#E2E4EC] bg-white p-5">
                <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center text-xs">
                    <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#F7F7FF] px-3.5 py-2 font-semibold text-[#0D1F18] ring-1 ring-[#E2E4EC]">
                      <span className="text-[#52605A]">Total</span>
                      <span className="font-mono font-bold tabular-nums">{allAdminModels.length}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#E6F0EC] px-3.5 py-2 font-semibold text-[#064734]">
                      <span>Aktif</span>
                      <span className="font-mono font-bold tabular-nums">
                        {allAdminModels.filter((m) => m.status === 'active').length}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-2xl bg-slate-100 px-3.5 py-2 font-semibold text-slate-600">
                      <span>Nonaktif</span>
                      <span className="font-mono font-bold tabular-nums">
                        {allAdminModels.filter((m) => m.status === 'nonactive').length}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-2xl bg-emerald-50 px-3.5 py-2 font-semibold text-emerald-800 ring-1 ring-emerald-200/60">
                      <span>Live di Web</span>
                      <span className="font-mono font-bold tabular-nums">
                        {allAdminModels.filter((m) => m.effectivelyLive).length}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
                      <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#52605A]" />
                      <input
                        type="text"
                        value={adminModelSearch}
                        onChange={(e) => setAdminModelSearch(e.target.value)}
                        placeholder="Cari nama atau ID model..."
                        className="h-10 w-full rounded-full border border-[#E2E4EC] bg-[#F7F7FF] pr-4 pl-9 text-xs text-[#0D1F18] placeholder:text-[#52605A] focus:border-[#064734] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void fetchOverview(true)}
                      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-[#E2E4EC] bg-white px-4 text-xs font-semibold text-[#0D1F18] transition-colors hover:border-[#064734] hover:text-[#064734]"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                      <span>Sinkronkan</span>
                    </button>
                  </div>
                </div>

                {/* Bottom-Sheet Group Picker Trigger + Status Segmented Filter */}
                <div className="mt-4 flex flex-col gap-3 border-t border-[#ECEEF3] pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setAdminModelGroupSearch('');
                      setAdminModelGroupSheetOpen(true);
                    }}
                    className="inline-flex h-10 w-full items-center justify-between gap-2.5 rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-3.5 text-xs font-semibold text-[#0D1F18] transition-colors hover:border-[#064734]/45 hover:bg-[#E6F0EC]/45 sm:w-64"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      {adminModelGroupFilter === 'all' ? (
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#E6F0EC] text-[#064734]">
                          <Layers className="h-3.5 w-3.5" />
                        </span>
                      ) : (
                        <ProviderLogo provider={adminModelGroupFilter} size="sm" />
                      )}
                      <span className="truncate">
                        {activeGroupOption ? activeGroupOption.label : 'Semua Grup'}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#064734] tabular-nums ring-1 ring-[#E2E4EC]">
                        {activeGroupOption ? activeGroupOption.count : allAdminModels.length}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 text-[#52605A]" />
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5 self-start rounded-full border border-[#E2E4EC] bg-[#F7F7FF] p-1 sm:self-auto">
                    {(['all', 'active', 'nonactive'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setAdminModelStatusFilter(st)}
                        className={`rounded-full px-3.5 py-1 text-[11px] font-semibold transition-colors ${
                          adminModelStatusFilter === st
                            ? 'bg-[#0D1F18] text-white shadow-xs'
                            : 'text-[#52605A] hover:text-[#0D1F18]'
                        }`}
                      >
                        {st === 'all' ? 'Semua Status' : st === 'active' ? 'Aktif' : 'Nonaktif'}
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {/* Empty state */}
              {groupedAdminModels.length === 0 && (
                <section className="cerra-admin-card rounded-3xl border border-[#E2E4EC] bg-white px-6 py-14 text-center">
                  <p className="text-sm font-semibold text-[#0D1F18]">
                    {allAdminModels.length === 0
                      ? 'Belum ada model yang diimpor'
                      : 'Tidak ada model yang cocok dengan filter'}
                  </p>
                  <p className="mt-1 text-xs text-[#52605A]">
                    {allAdminModels.length === 0
                      ? 'Buka menu Provider di sidebar untuk mengimpor model dari provider upstream.'
                      : 'Ubah kata kunci pencarian atau filter grup/status di atas.'}
                  </p>
                  {allAdminModels.length === 0 && (
                    <button
                      type="button"
                      onClick={() => setSection('providers')}
                      className="mt-4 h-10 rounded-full bg-[#064734] px-5 text-xs font-semibold text-white hover:bg-[#043627]"
                    >
                      Buka Menu Provider
                    </button>
                  )}
                </section>
              )}

              {/* Grouped Model Cards */}
              {groupedAdminModels.map((group) => (
                <section
                  key={group.key}
                  className="cerra-admin-card space-y-4 rounded-3xl border border-[#E2E4EC] bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#ECEEF3] pb-3.5">
                    <div className="flex items-center gap-3">
                      <ProviderLogo provider={group.key} size="md" />
                      <div>
                        <h2 className="text-sm font-bold text-[#0D1F18]">{group.label}</h2>
                        <p className="text-[11px] text-[#52605A] tabular-nums">
                          {group.items.length} model · {group.activeCount} aktif
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#F7F7FF] px-3 py-1 font-mono text-[11px] font-semibold text-[#064734] ring-1 ring-[#E2E4EC] tabular-nums">
                      {group.items.length} model
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {group.items.map((m) => {
                      const cardKey = `${m.providerId}::${m.id}`;
                      const busy = adminModelBusyKey === cardKey;
                      const isActive = m.status === 'active';
                      const dropdownOpen = openTierDropdownKey === cardKey;

                      return (
                        <div
                          key={cardKey}
                          className={`relative flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
                            dropdownOpen ? 'z-30' : 'z-0'
                          } ${
                            isActive
                              ? 'border-[#E2E4EC] bg-[#F7F7FF]/65'
                              : 'border-slate-200 bg-slate-100/80 opacity-90'
                          }`}
                        >
                          <div className="space-y-3">
                            {/* Header Identity */}
                            <div className="flex items-start justify-between gap-2.5">
                              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                                <ProviderLogo
                                  provider={m.group || m.provider}
                                  modelId={m.id}
                                  size="md"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="line-clamp-1 text-xs font-bold text-[#0D1F18]">
                                    {cleanModelName(m.name)}
                                  </p>
                                  <p className="truncate font-mono text-[10px] text-[#52605A]">
                                    {m.id}
                                  </p>
                                </div>
                              </div>

                              <span
                                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                                  isActive
                                    ? 'bg-[#E6F0EC] text-[#064734]'
                                    : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {isActive ? 'Aktif' : 'Nonaktif'}
                              </span>
                            </div>

                            {/* Compact Spec Strip */}
                            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[#E2E4EC]/90 bg-white px-2.5 py-2 text-[10px]">
                              <div className="min-w-0">
                                <p className="text-[9px] font-medium text-[#52605A]">Konteks</p>
                                <p className="truncate font-mono font-semibold text-[#0D1F18] tabular-nums">
                                  {formatTokens(m.contextLength)}
                                </p>
                              </div>
                              <div className="min-w-0">
                                <p className="text-[9px] font-medium text-[#52605A]">Input/1M</p>
                                <p className="truncate font-mono font-semibold text-[#064734] tabular-nums">
                                  {m.tier === 'paid' ? formatPerMillionIdr(m.inputPrice) : 'Gratis'}
                                </p>
                              </div>
                              <div className="min-w-0">
                                <p className="text-[9px] font-medium text-[#52605A]">Output/1M</p>
                                <p className="truncate font-mono font-semibold text-[#064734] tabular-nums">
                                  {m.tier === 'paid' ? formatPerMillionIdr(m.outputPrice) : 'Gratis'}
                                </p>
                              </div>
                            </div>

                            {/* Source & Capabilities */}
                            <div className="flex flex-wrap items-center gap-1 text-[10px]">
                              <span className="rounded-md bg-white px-2 py-0.5 font-semibold text-[#0D1F18] ring-1 ring-[#E2E4EC]">
                                {m.providerName}
                              </span>
                              {m.providerStatus === 'nonactive' && (
                                <span className="rounded-md bg-amber-50 px-2 py-0.5 font-semibold text-amber-800 ring-1 ring-amber-200">
                                  Provider nonaktif
                                </span>
                              )}
                              {m.capabilities.slice(0, 4).map((cap) => (
                                <span
                                  key={cap}
                                  className="rounded-md bg-white px-2 py-0.5 font-medium text-[#52605A] ring-1 ring-[#ECEEF3]"
                                >
                                  {CAP_LABELS[cap] || cap}
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* Card Footer: Custom Paid/Free Dropdown + Active/Nonactive/Delete Controls */}
                          <div className="mt-4 space-y-2.5 border-t border-[#ECEEF3] pt-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-[#52605A]">
                                Status Harga
                              </span>
                              <AdminTierDropdown
                                value={m.tier}
                                disabled={busy}
                                isOpen={dropdownOpen}
                                onToggle={() =>
                                  setOpenTierDropdownKey((prev) =>
                                    prev === cardKey ? null : cardKey
                                  )
                                }
                                onClose={() =>
                                  setOpenTierDropdownKey((prev) =>
                                    prev === cardKey ? null : prev
                                  )
                                }
                                onChange={(nextTier) => void handleSetAdminModelTier(m, nextTier)}
                              />
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={busy || isActive}
                                onClick={() => void handleSetAdminModelStatus(m, 'active')}
                                className={`flex-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                                  isActive
                                    ? 'cursor-default bg-[#064734] text-white'
                                    : 'border border-[#E2E4EC] bg-white text-[#064734] hover:border-[#064734] hover:bg-[#E6F0EC]'
                                } disabled:opacity-65`}
                              >
                                Aktif
                              </button>
                              <button
                                type="button"
                                disabled={busy || !isActive}
                                onClick={() => void handleSetAdminModelStatus(m, 'nonactive')}
                                className={`flex-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                                  !isActive
                                    ? 'cursor-default bg-slate-700 text-white'
                                    : 'border border-[#E2E4EC] bg-white text-[#52605A] hover:border-slate-400 hover:bg-slate-100'
                                } disabled:opacity-65`}
                              >
                                Nonaktif
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleDeleteAdminModel(m)}
                                className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-55"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>Hapus</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
          </div>
        </main>
      </div>

      {/* Bottom-Sheet Modal: Pilih Grup Provider (Admin Models) */}
      {adminModelGroupSheetOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-end justify-center bg-[#031B13]/30 px-2 pb-2 sm:px-4 sm:pb-4"
            onClick={() => setAdminModelGroupSheetOpen(false)}
          >
            <div
              className="animate-cerra-sheet flex max-h-[72dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-[0_-12px_40px_-8px_rgba(3,27,19,0.28)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-col items-center pt-3 pb-1.5">
                <span className="h-1 w-10 rounded-full bg-[#D4D9D6]" />
              </div>

              <div className="flex items-center justify-between px-5 pb-3">
                <h2 className="text-base font-semibold text-[#0D1F18]">
                  Pilih Grup Model
                </h2>
                <button
                  type="button"
                  aria-label="Tutup"
                  onClick={() => setAdminModelGroupSheetOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F7F7FF] text-[#52605A] transition-colors hover:bg-[#E6F0EC] hover:text-[#064734]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="border-b border-[#ECEEF3] px-5 pb-3.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#52605A]" />
                  <input
                    type="text"
                    value={adminModelGroupSearch}
                    onChange={(e) => setAdminModelGroupSearch(e.target.value)}
                    placeholder="Cari grup provider..."
                    className="h-10 w-full rounded-full border border-[#E2E4EC] bg-[#F7F7FF]/80 pr-4 pl-10 text-sm text-[#0D1F18] placeholder:text-[#52605A]/70 focus:border-[#064734] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div
                className="flex-1 space-y-1 overflow-y-auto px-3.5 py-3"
                style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))' }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setAdminModelGroupFilter('all');
                    setAdminModelGroupSheetOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left transition-colors ${
                    adminModelGroupFilter === 'all'
                      ? 'bg-[#E6F0EC] text-[#064734]'
                      : 'text-[#0D1F18] hover:bg-[#F7F7FF]'
                  }`}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#064734] text-[#F7F7FF]">
                    <Layers className="h-4 w-4" />
                  </span>
                  <span className="flex-1 text-sm font-semibold">Semua Grup</span>
                  <span className="font-mono text-xs text-[#52605A] tabular-nums">
                    {allAdminModels.length}
                  </span>
                  {adminModelGroupFilter === 'all' && (
                    <Check className="h-4 w-4 shrink-0 text-[#064734]" />
                  )}
                </button>

                {filteredAdminModelGroups.map((grp) => {
                  const active = adminModelGroupFilter === grp.key;
                  return (
                    <button
                      key={grp.key}
                      type="button"
                      onClick={() => {
                        setAdminModelGroupFilter(grp.key);
                        setAdminModelGroupSheetOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors ${
                        active
                          ? 'bg-[#E6F0EC] text-[#064734]'
                          : 'text-[#0D1F18] hover:bg-[#F7F7FF]'
                      }`}
                    >
                      <ProviderLogo provider={grp.key} size="md" />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">
                        {grp.label}
                      </span>
                      <span className="font-mono text-xs text-[#52605A] tabular-nums">
                        {grp.count}
                      </span>
                      {active && <Check className="h-4 w-4 shrink-0 text-[#064734]" />}
                    </button>
                  );
                })}

                {filteredAdminModelGroups.length === 0 && (
                  <p className="py-8 text-center text-xs text-[#52605A]">
                    Grup tidak ditemukan.
                  </p>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Ban User Centered Modal */}
      {banTarget &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ban-modal-title"
            className="cerra-admin-backdrop fixed inset-0 z-[120] flex items-center justify-center bg-[#0D1F18]/50 p-4 backdrop-blur-xs"
            onClick={() => setBanTarget(null)}
          >
            <form
              onSubmit={(e) => void handleBanSubmit(e)}
              onClick={(e) => e.stopPropagation()}
              className="animate-cerra-panel w-full max-w-md rounded-3xl border border-[#E2E4EC] bg-white p-6 shadow-[0_28px_70px_-24px_rgba(13,31,24,0.45)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 id="ban-modal-title" className="text-lg font-semibold text-[#0D1F18]">
                    Banned Pengguna
                  </h3>
                  <p className="mt-0.5 text-xs text-[#52605A]">{banTarget.email}</p>
                </div>
                <button
                  type="button"
                  aria-label="Tutup"
                  onClick={() => setBanTarget(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#52605A] hover:bg-[#F7F7FF]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="ban-duration-select"
                    className="mb-1.5 block text-xs font-medium text-[#52605A]"
                  >
                    Durasi
                  </label>
                  <div className="relative">
                    <select
                      id="ban-duration-select"
                      value={banDurationHours}
                      onChange={(e) => setBanDurationHours(Number(e.target.value))}
                      className="h-12 w-full appearance-none rounded-full border border-[#E2E4EC] bg-[#F7F7FF] pr-10 pl-5 text-sm font-medium focus:border-[#064734] focus:bg-white focus:outline-none"
                    >
                      {BAN_DURATION_OPTIONS.map((opt) => (
                        <option key={opt.label} value={opt.hours}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 text-[#52605A]" />
                  </div>
                  {banDurationHours === -1 && (
                    <input
                      type="number"
                      min={1}
                      max={87600}
                      value={banCustomHours}
                      onChange={(e) => setBanCustomHours(e.target.value)}
                      placeholder="Jumlah jam"
                      className="mt-2.5 h-11 w-full rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-4 font-mono text-sm focus:border-[#064734] focus:bg-white focus:outline-none"
                    />
                  )}
                </div>

                <div>
                  <label
                    htmlFor="ban-reason-input"
                    className="mb-1.5 block text-xs font-medium text-[#52605A]"
                  >
                    Alasan
                  </label>
                  <textarea
                    id="ban-reason-input"
                    rows={3}
                    maxLength={240}
                    required
                    value={banReason}
                    onChange={(e) => setBanReason(e.target.value)}
                    placeholder="Contoh: Penyalahgunaan API atau spam request."
                    className="w-full rounded-2xl border border-[#E2E4EC] bg-[#F7F7FF] px-4 py-3 text-sm focus:border-[#064734] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setBanTarget(null)}
                  className="h-11 flex-1 rounded-full border border-[#E2E4EC] bg-white text-sm font-medium text-[#0D1F18] hover:bg-[#F7F7FF]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={banBusy}
                  className="h-11 flex-1 rounded-full bg-red-600 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                >
                  {banBusy ? 'Memproses...' : 'Blokir Akun'}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Confirm Gift to All Users Centered Modal */}
      {giftConfirmAllOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="gift-all-modal-title"
            className="cerra-admin-backdrop fixed inset-0 z-[120] flex items-center justify-center bg-[#0D1F18]/50 p-4 backdrop-blur-xs"
            onClick={() => setGiftConfirmAllOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-cerra-panel w-full max-w-md rounded-3xl border border-[#E2E4EC] bg-white p-6 shadow-[0_28px_70px_-24px_rgba(13,31,24,0.45)]"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#E6F0EC] text-[#064734]">
                  <Gift className="h-5 w-5" />
                </span>
                <div>
                  <h3 id="gift-all-modal-title" className="text-lg font-semibold text-[#0D1F18]">
                    Kirim ke Semua Pengguna?
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#52605A]">
                    Sebanyak{' '}
                    <span className="font-mono font-semibold text-[#064734]">
                      {parsedGiftAmount.toLocaleString('id-ID')} token
                    </span>{' '}
                    akan dikirim ke seluruh{' '}
                    <span className="font-semibold text-[#0D1F18]">
                      {validGiftEmailUsersCount} pengguna
                    </span>{' '}
                    (total{' '}
                    <span className="font-mono font-semibold text-[#0D1F18]">
                      {(parsedGiftAmount * validGiftEmailUsersCount).toLocaleString('id-ID')} token
                    </span>
                    ).
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setGiftConfirmAllOpen(false)}
                  className="h-11 flex-1 rounded-full border border-[#E2E4EC] bg-white text-sm font-medium text-[#0D1F18] hover:bg-[#F7F7FF]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={giftSubmitting}
                  onClick={() => void executeGiftTokens()}
                  className="h-11 flex-1 rounded-full bg-[#064734] text-sm font-semibold text-white hover:bg-[#043627] disabled:opacity-60"
                >
                  {giftSubmitting ? 'Mengirim...' : 'Ya, Kirim Semua'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
