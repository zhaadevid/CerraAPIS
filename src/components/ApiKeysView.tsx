import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  KeyRound,
  Plus,
  Trash2,
  Copy,
  Check,
  X,
  Gauge,
  CalendarClock,
  Activity,
  AlertCircle,
  Power,
  ChevronDown,
  Infinity as InfinityIcon,
} from 'lucide-react';
import type { ApiKeyRecord, Language } from '../lib/types';
import { formatRelativeDate } from '../lib/store';
import { ApiKeysListSkeleton } from './ScreenSkeleton';

interface ApiKeysViewProps {
  language: Language;
  onBack: () => void;
  onSessionExpired?: () => void;
}

type RatePreset = 'unlimited' | '30' | '60' | '120' | '300' | '1000' | 'custom';
type ExpiryPreset = '1h' | '1d' | '7d' | '30d' | '90d' | '365d' | 'never' | 'custom';

function computeExpiresAt(preset: ExpiryPreset, customDate: string): string | null {
  const now = Date.now();
  if (preset === 'never') return null;
  if (preset === 'custom') {
    if (!customDate) return null;
    const d = new Date(customDate);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }
  const map: Record<Exclude<ExpiryPreset, 'never' | 'custom'>, number> = {
    '1h': 60 * 60 * 1000,
    '1d': 24 * 60 * 60 * 1000,
    '7d': 7 * 24 * 60 * 60 * 1000,
    '30d': 30 * 24 * 60 * 60 * 1000,
    '90d': 90 * 24 * 60 * 60 * 1000,
    '365d': 365 * 24 * 60 * 60 * 1000,
  };
  return new Date(now + map[preset]).toISOString();
}

export function ApiKeysView({ language, onBack, onSessionExpired }: ApiKeysViewProps) {
  const isEn = language === 'en';

  const [keys, setKeys] = useState<ApiKeyRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [modalOpen, setModalOpen] = useState<boolean>(false);

  // Create form state
  const [keyName, setKeyName] = useState<string>('');
  const [ratePreset, setRatePreset] = useState<RatePreset>('60');
  const [customRate, setCustomRate] = useState<string>('200');
  const [expiryPreset, setExpiryPreset] = useState<ExpiryPreset>('30d');
  const [customExpiry, setCustomExpiry] = useState<string>('');
  const [rateDropdownOpen, setRateDropdownOpen] = useState<boolean>(false);
  const [expiryDropdownOpen, setExpiryDropdownOpen] = useState<boolean>(false);
  const [creating, setCreating] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');

  const rateDropdownRef = useRef<HTMLDivElement>(null);
  const expiryDropdownRef = useRef<HTMLDivElement>(null);
  const onSessionExpiredRef = useRef(onSessionExpired);
  onSessionExpiredRef.current = onSessionExpired;

  // Newly created key reveal modal (shown once)
  const [createdSecret, setCreatedSecret] = useState<{
    name: string;
    secretKey: string;
    rateLimitPerMin: number | null;
    expiresAt: string | null;
  } | null>(null);
  const [copiedSecret, setCopiedSecret] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const loadKeys = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/keys', {
        credentials: 'include',
        cache: 'no-store',
      });
      if (res.status === 401) {
        onSessionExpiredRef.current?.();
        return;
      }
      const json = (await res.json().catch(() => ({}))) as {
        items?: ApiKeyRecord[];
        error?: string;
      };
      if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
      setKeys(Array.isArray(json.items) ? json.items : []);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : isEn
          ? 'Failed to load API keys.'
          : 'Gagal memuat daftar kunci API.'
      );
    } finally {
      setLoading(false);
    }
  }, [isEn]);

  useEffect(() => {
    void loadKeys();
  }, [loadKeys]);

  // Prevent background scroll and allow Escape to close any open modal
  useEffect(() => {
    if (!modalOpen && !createdSecret && !confirmDeleteId) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmDeleteId) setConfirmDeleteId(null);
        else if (createdSecret) setCreatedSecret(null);
        else if (modalOpen) setModalOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen, createdSecret, confirmDeleteId]);

  // Close open custom downward dropdowns when clicking outside
  useEffect(() => {
    if (!rateDropdownOpen && !expiryDropdownOpen) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (rateDropdownOpen && rateDropdownRef.current && !rateDropdownRef.current.contains(target)) {
        setRateDropdownOpen(false);
      }
      if (
        expiryDropdownOpen &&
        expiryDropdownRef.current &&
        !expiryDropdownRef.current.contains(target)
      ) {
        setExpiryDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [rateDropdownOpen, expiryDropdownOpen]);

  const rateOptions: Array<{ id: RatePreset; label: string; badge?: string }> = [
    {
      id: 'unlimited',
      label: isEn ? 'No Limit' : 'Tanpa Batas',
      badge: isEn ? 'Unlimited' : 'Tak Terbatas',
    },
    { id: '30', label: isEn ? '30 req / minute' : '30 permintaan / menit' },
    { id: '60', label: isEn ? '60 req / minute' : '60 permintaan / menit' },
    { id: '120', label: isEn ? '120 req / minute' : '120 permintaan / menit' },
    { id: '300', label: isEn ? '300 req / minute' : '300 permintaan / menit' },
    { id: '1000', label: isEn ? '1.000 req / minute' : '1.000 permintaan / menit' },
    { id: 'custom', label: isEn ? 'Custom...' : 'Khusus...' },
  ];

  const expiryOptions: Array<{ id: ExpiryPreset; label: string }> = isEn
    ? [
        { id: '1h', label: '1 Hour' },
        { id: '1d', label: '1 Day' },
        { id: '7d', label: '7 Days' },
        { id: '30d', label: '30 Days' },
        { id: '90d', label: '90 Days' },
        { id: '365d', label: '1 Year' },
        { id: 'never', label: 'Never' },
        { id: 'custom', label: 'Custom...' },
      ]
    : [
        { id: '1h', label: '1 Jam' },
        { id: '1d', label: '1 Hari' },
        { id: '7d', label: '7 Hari' },
        { id: '30d', label: '30 Hari' },
        { id: '90d', label: '90 Hari' },
        { id: '365d', label: '1 Tahun' },
        { id: 'never', label: 'Tidak Pernah' },
        { id: 'custom', label: 'Khusus...' },
      ];

  const activeRateLabel =
    rateOptions.find((o) => o.id === ratePreset)?.label ??
    (isEn ? '60 req / minute' : '60 permintaan / menit');
  const activeExpiryLabel =
    expiryOptions.find((o) => o.id === expiryPreset)?.label ??
    (isEn ? '30 Days' : '30 Hari');

  function resetCreateModal() {
    setFormError('');
    setRateDropdownOpen(false);
    setExpiryDropdownOpen(false);
    setModalOpen(true);
  }

  async function handleCreateKey(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = keyName.trim();

    if (cleanName.length < 2) {
      setFormError(
        isEn ? 'Key name must be at least 2 characters.' : 'Nama key minimal 2 karakter.'
      );
      return;
    }

    let rateLimitPerMin: number | null = null;
    if (ratePreset !== 'unlimited') {
      const parsed = ratePreset === 'custom' ? Number(customRate) : Number(ratePreset);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100000) {
        setFormError(
          isEn
            ? 'Rate limit must be between 1 and 100,000 req/min.'
            : 'Batas laju harus antara 1 sampai 100.000 permintaan/menit.'
        );
        return;
      }
      rateLimitPerMin = parsed;
    }

    const expiresAt = computeExpiresAt(expiryPreset, customExpiry);
    if (expiryPreset === 'custom') {
      if (!expiresAt || new Date(expiresAt).getTime() <= Date.now()) {
        setFormError(
          isEn
            ? 'Please choose a future expiration date.'
            : 'Pilih tanggal masa berlaku yang berada di masa depan.'
        );
        return;
      }
    }

    setFormError('');
    setCreating(true);
    try {
      const res = await fetch('/api/keys', {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          rateLimitPerMin,
          expiresAt,
        }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const json = (await res.json().catch(() => ({}))) as {
        item?: ApiKeyRecord;
        secretKey?: string;
        error?: string;
      };
      if (!res.ok || !json.item || !json.secretKey) {
        throw new Error(
          json.error ||
            (isEn ? 'Failed to create API key.' : 'Gagal membuat kunci API.')
        );
      }

      setKeys((prev) => [json.item!, ...prev]);
      setModalOpen(false);
      setRateDropdownOpen(false);
      setExpiryDropdownOpen(false);
      setKeyName('');
      setRatePreset('60');
      setCustomRate('200');
      setExpiryPreset('30d');
      setCustomExpiry('');
      setCopiedSecret(false);
      setCreatedSecret({
        name: json.item.name,
        secretKey: json.secretKey,
        rateLimitPerMin: json.item.rateLimitPerMin,
        expiresAt: json.item.expiresAt,
      });
    } catch (err: unknown) {
      setFormError(
        err instanceof Error
          ? err.message
          : isEn
          ? 'Failed to create API key.'
          : 'Gagal membuat kunci API.'
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleKey(key: ApiKeyRecord) {
    if (key.expired) return;
    try {
      const res = await fetch(`/api/keys/${encodeURIComponent(key.id)}/toggle`, {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const json = (await res.json().catch(() => ({}))) as {
        item?: ApiKeyRecord;
        error?: string;
      };
      if (!res.ok || !json.item) {
        throw new Error(
          json.error ||
            (isEn ? 'Failed to update key status.' : 'Gagal mengubah status kunci.')
        );
      }
      setKeys((prev) => prev.map((k) => (k.id === key.id ? json.item! : k)));
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : isEn
          ? 'Failed to update key status.'
          : 'Gagal mengubah status kunci.'
      );
    }
  }

  async function handleDeleteKey(id: string) {
    try {
      const res = await fetch(`/api/keys/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        credentials: 'include',
        cache: 'no-store',
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(
          json.error ||
            (isEn ? 'Failed to delete API key.' : 'Gagal menghapus kunci API.')
        );
      }
      setKeys((prev) => prev.filter((k) => k.id !== id));
      setConfirmDeleteId(null);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : isEn
          ? 'Failed to delete API key.'
          : 'Gagal menghapus kunci API.'
      );
    }
  }

  function copyFullSecret() {
    if (!createdSecret) return;
    navigator.clipboard?.writeText(createdSecret.secretKey).catch(() => {});
    setCopiedSecret(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      setCopiedSecret(false);
    }, 1800);
  }

  function formatRateLabel(limit: number | null): string {
    if (limit === null) return isEn ? 'No Limit' : 'Tanpa Batas';
    return `${limit.toLocaleString(isEn ? 'en-US' : 'id-ID')} / ${isEn ? 'min' : 'mnt'}`;
  }

  return (
    <div className="animate-cerra-fullscreen fixed inset-0 z-50 flex h-dvh w-screen flex-col overflow-hidden bg-[#F7F7FF] text-[#0D1F18]">
      {/* Fixed Top Bar */}
      <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[#E2E4EC] bg-white px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label={isEn ? 'Back to Profile' : 'Kembali ke Profil'}
            className="cerra-back-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E2E4EC] bg-white text-[#0D1F18] hover:border-[#064734]/40 hover:text-[#064734]"
          >
            <ArrowLeft className="cerra-back-icon h-4 w-4" />
          </button>
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[#064734]" />
            <h1 className="text-base font-semibold tracking-tight text-[#0D1F18] sm:text-lg">
              {isEn ? 'API Keys' : 'Kunci API'}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={resetCreateModal}
          className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#064734] px-4 text-xs font-semibold text-[#F7F7FF] whitespace-nowrap transition-colors hover:bg-[#043627] active:scale-95 sm:px-5 sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          <span>{isEn ? 'Create Key' : 'Buat Kunci'}</span>
        </button>
      </header>

      {/* Scrollable Keys List Area */}
      <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl space-y-5">
          {error && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <ApiKeysListSkeleton count={4} />
          ) : keys.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-[#E2E4EC] bg-white px-6 py-20 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E6F0EC] text-[#064734]">
                <KeyRound className="h-7 w-7" />
              </span>
              <h2 className="mt-4 text-lg font-semibold text-[#0D1F18]">
                {isEn ? 'No API keys yet' : 'Belum ada kunci API'}
              </h2>
              <p className="mt-1.5 max-w-sm text-sm text-[#52605A]">
                {isEn
                  ? 'Create a key with custom rate limits and expiration enforced automatically by the server.'
                  : 'Buat kunci API dengan batas laju permintaan dan masa berlaku yang dijaga otomatis oleh server.'}
              </p>
              <button
                type="button"
                onClick={resetCreateModal}
                className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#064734] px-6 text-sm font-semibold text-[#F7F7FF] transition-colors hover:bg-[#043627]"
              >
                <Plus className="h-4 w-4" />
                <span>{isEn ? 'Create Key' : 'Buat Kunci'}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {keys.map((item) => {
                const statusLabel = item.expired
                  ? isEn
                    ? 'Expired'
                    : 'Kedaluwarsa'
                  : item.revoked
                  ? isEn
                    ? 'Disabled'
                    : 'Nonaktif'
                  : isEn
                  ? 'Active'
                  : 'Aktif';

                const statusClass = item.expired
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : item.revoked
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-[#E6F0EC] text-[#064734] border-[#064734]/20';

                const maskedDisplay = `${item.prefix}••••••••${item.last4}`;

                return (
                  <article
                    key={item.id}
                    className={`flex flex-col justify-between rounded-2xl border bg-white p-5 transition-colors ${
                      item.status === 'active'
                        ? 'border-[#E2E4EC]'
                        : 'border-[#E2E4EC]/80 opacity-85'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-semibold text-[#0D1F18]">
                            {item.name}
                          </h3>
                          <div className="mt-1.5 flex items-center gap-2">
                            <code className="truncate rounded-lg bg-[#F7F7FF] px-2.5 py-1 font-mono text-xs text-[#52605A]">
                              {maskedDisplay}
                            </code>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${statusClass}`}
                        >
                          {statusLabel}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#F7F7FF] p-3.5 text-xs">
                        <div>
                          <p className="flex items-center gap-1.5 text-[#52605A]">
                            <Gauge className="h-3.5 w-3.5 text-[#064734]" />
                            <span>{isEn ? 'Rate Limit' : 'Batas Laju'}</span>
                          </p>
                          <p className="mt-1 flex items-center gap-1.5 font-mono font-semibold text-[#0D1F18] tabular-nums">
                            {item.rateLimitPerMin === null && (
                              <InfinityIcon className="h-3.5 w-3.5 text-[#064734]" />
                            )}
                            <span>{formatRateLabel(item.rateLimitPerMin)}</span>
                          </p>
                        </div>
                        <div>
                          <p className="flex items-center gap-1.5 text-[#52605A]">
                            <Activity className="h-3.5 w-3.5 text-[#064734]" />
                            <span>{isEn ? 'Requests' : 'Permintaan'}</span>
                          </p>
                          <p className="mt-1 font-mono font-semibold text-[#0D1F18] tabular-nums">
                            {item.requestCount.toLocaleString(isEn ? 'en-US' : 'id-ID')}
                          </p>
                        </div>
                        <div className="col-span-2 border-t border-[#E2E4EC] pt-2.5">
                          <p className="flex items-center gap-1.5 text-[#52605A]">
                            <CalendarClock className="h-3.5 w-3.5 text-[#064734]" />
                            <span>{isEn ? 'Expires' : 'Masa Berlaku'}</span>
                          </p>
                          <p className="mt-0.5 font-mono text-[11px] font-medium text-[#0D1F18] tabular-nums">
                            {item.expiresAt
                              ? formatRelativeDate(item.expiresAt, language)
                              : isEn
                              ? 'Never expires'
                              : 'Tidak pernah kedaluwarsa'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#ECEEF3] pt-3.5">
                      {!item.expired ? (
                        <button
                          type="button"
                          onClick={() => void handleToggleKey(item)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E2E4EC] px-3 text-xs font-medium text-[#0D1F18] transition-colors hover:border-[#064734]/40 hover:text-[#064734]"
                        >
                          <Power className="h-3.5 w-3.5" />
                          <span>
                            {item.revoked
                              ? isEn
                                ? 'Enable'
                                : 'Aktifkan'
                              : isEn
                              ? 'Disable'
                              : 'Matikan'}
                          </span>
                        </button>
                      ) : (
                        <span className="text-[11px] font-medium text-red-700">
                          {isEn
                            ? 'Auto-disabled by server'
                            : 'Dimatikan otomatis oleh server'}
                        </span>
                      )}

                      {confirmDeleteId === item.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="h-8 rounded-full px-3 text-xs font-medium text-[#52605A] hover:bg-[#F7F7FF]"
                          >
                            {isEn ? 'Cancel' : 'Batal'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteKey(item.id)}
                            className="h-8 rounded-full bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-700"
                          >
                            {isEn ? 'Delete' : 'Hapus'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          aria-label={isEn ? 'Delete key' : 'Hapus key'}
                          className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#52605A] transition-colors hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>{isEn ? 'Delete' : 'Hapus'}</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Centered Create API Key Modal Overlay (no blur, custom downward dropdowns) */}
      {modalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-[#031B13]/38 p-4"
            onClick={() => setModalOpen(false)}
          >
            <form
              onSubmit={(e) => void handleCreateKey(e)}
              onClick={(e) => e.stopPropagation()}
              className="animate-cerra-up w-full max-w-md rounded-3xl bg-white p-6 shadow-[0_24px_60px_-14px_rgba(3,27,19,0.35)]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E6F0EC] text-[#064734]">
                    <KeyRound className="h-4 w-4" />
                  </span>
                  <h2 className="text-base font-semibold text-[#0D1F18]">
                    {isEn ? 'Create API Key' : 'Buat Kunci API'}
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label={isEn ? 'Close' : 'Tutup'}
                  onClick={() => setModalOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#52605A] hover:bg-[#F7F7FF] hover:text-[#0D1F18]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-4">
                {/* Nama Kunci */}
                <div>
                  <label
                    htmlFor="api-key-name"
                    className="mb-1.5 block text-xs font-medium text-[#52605A]"
                  >
                    {isEn ? 'Key Name' : 'Nama Kunci'}
                  </label>
                  <input
                    id="api-key-name"
                    type="text"
                    required
                    maxLength={64}
                    value={keyName}
                    onChange={(e) => setKeyName(e.target.value)}
                    placeholder={isEn ? 'e.g. Production Backend' : 'mis. Backend Produksi'}
                    className="h-11 w-full rounded-xl border border-[#E2E4EC] bg-[#F7F7FF]/70 px-3.5 text-sm text-[#0D1F18] placeholder:text-[#52605A]/60 focus:border-[#064734] focus:bg-white focus:outline-none"
                  />
                </div>

                {/* Rate Limit — Custom Downward Dropdown */}
                <div ref={rateDropdownRef} className="relative">
                  <span className="mb-1.5 block text-xs font-medium text-[#52605A]">
                    {isEn ? 'Rate Limit' : 'Batas Laju'}
                  </span>
                  <button
                    type="button"
                    aria-expanded={rateDropdownOpen}
                    onClick={() => {
                      setExpiryDropdownOpen(false);
                      setRateDropdownOpen((v) => !v);
                    }}
                    className={`flex h-11 w-full items-center justify-between gap-2 rounded-xl border px-3.5 text-left text-sm font-medium transition-colors ${
                      rateDropdownOpen
                        ? 'border-[#064734] bg-white text-[#0D1F18]'
                        : 'border-[#E2E4EC] bg-[#F7F7FF]/70 text-[#0D1F18] hover:border-[#064734]/40'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      {ratePreset === 'unlimited' ? (
                        <InfinityIcon className="h-4 w-4 shrink-0 text-[#064734]" />
                      ) : (
                        <Gauge className="h-4 w-4 shrink-0 text-[#064734]" />
                      )}
                      <span className="truncate">{activeRateLabel}</span>
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#52605A] transition-transform duration-200 ${
                        rateDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {rateDropdownOpen && (
                    <div className="animate-cerra-panel absolute top-full right-0 left-0 z-30 mt-1.5 max-h-56 overflow-y-auto rounded-2xl border border-[#E2E4EC] bg-white p-1.5 shadow-[0_16px_38px_-10px_rgba(3,27,19,0.28)]">
                      {rateOptions.map((opt) => {
                        const active = ratePreset === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setRatePreset(opt.id);
                              setRateDropdownOpen(false);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                              active
                                ? 'bg-[#E6F0EC] text-[#064734]'
                                : 'text-[#0D1F18] hover:bg-[#F7F7FF]'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              {opt.id === 'unlimited' && (
                                <InfinityIcon className="h-3.5 w-3.5 text-[#064734]" />
                              )}
                              <span>{opt.label}</span>
                            </span>
                            <span className="flex items-center gap-1.5">
                              {opt.badge && (
                                <span className="rounded-full bg-[#064734]/10 px-2 py-0.5 text-[10px] font-semibold text-[#064734]">
                                  {opt.badge}
                                </span>
                              )}
                              {active && <Check className="h-3.5 w-3.5 text-[#064734]" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {ratePreset === 'custom' && (
                    <input
                      type="number"
                      min={1}
                      max={100000}
                      required
                      value={customRate}
                      onChange={(e) => setCustomRate(e.target.value)}
                      placeholder={isEn ? 'Requests per minute' : 'Jumlah permintaan per menit'}
                      className="mt-2 h-11 w-full rounded-xl border border-[#E2E4EC] bg-[#F7F7FF]/70 px-3.5 font-mono text-sm text-[#0D1F18] focus:border-[#064734] focus:bg-white focus:outline-none"
                    />
                  )}
                </div>

                {/* Masa Berlaku — Custom Downward Dropdown */}
                <div ref={expiryDropdownRef} className="relative">
                  <span className="mb-1.5 block text-xs font-medium text-[#52605A]">
                    {isEn ? 'Expiration' : 'Masa Berlaku'}
                  </span>
                  <button
                    type="button"
                    aria-expanded={expiryDropdownOpen}
                    onClick={() => {
                      setRateDropdownOpen(false);
                      setExpiryDropdownOpen((v) => !v);
                    }}
                    className={`flex h-11 w-full items-center justify-between gap-2 rounded-xl border px-3.5 text-left text-sm font-medium transition-colors ${
                      expiryDropdownOpen
                        ? 'border-[#064734] bg-white text-[#0D1F18]'
                        : 'border-[#E2E4EC] bg-[#F7F7FF]/70 text-[#0D1F18] hover:border-[#064734]/40'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <CalendarClock className="h-4 w-4 shrink-0 text-[#064734]" />
                      <span className="truncate">{activeExpiryLabel}</span>
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#52605A] transition-transform duration-200 ${
                        expiryDropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {expiryDropdownOpen && (
                    <div className="animate-cerra-panel absolute top-full right-0 left-0 z-30 mt-1.5 max-h-56 overflow-y-auto rounded-2xl border border-[#E2E4EC] bg-white p-1.5 shadow-[0_16px_38px_-10px_rgba(3,27,19,0.28)]">
                      {expiryOptions.map((opt) => {
                        const active = expiryPreset === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setExpiryPreset(opt.id);
                              setExpiryDropdownOpen(false);
                            }}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                              active
                                ? 'bg-[#E6F0EC] text-[#064734]'
                                : 'text-[#0D1F18] hover:bg-[#F7F7FF]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            {active && <Check className="h-3.5 w-3.5 text-[#064734]" />}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {expiryPreset === 'custom' && (
                    <input
                      type="datetime-local"
                      value={customExpiry}
                      onChange={(e) => setCustomExpiry(e.target.value)}
                      className="mt-2 h-11 w-full rounded-xl border border-[#E2E4EC] bg-[#F7F7FF]/70 px-3.5 font-mono text-xs text-[#0D1F18] focus:border-[#064734] focus:bg-white focus:outline-none"
                    />
                  )}
                </div>

                {formError && (
                  <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                    {formError}
                  </p>
                )}
              </div>

              <div className="mt-6 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-11 rounded-full border border-[#E2E4EC] bg-white text-sm font-medium text-[#0D1F18] transition-colors hover:bg-[#F7F7FF]"
                >
                  {isEn ? 'Cancel' : 'Batal'}
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="h-11 rounded-full bg-[#064734] text-sm font-semibold text-[#F7F7FF] transition-colors hover:bg-[#043627] disabled:opacity-60"
                >
                  {creating
                    ? isEn
                      ? 'Creating...'
                      : 'Membuat...'
                    : isEn
                    ? 'Create'
                    : 'Buat Key'}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {/* Centered One-Time Secret Reveal Modal */}
      {createdSecret &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[95] flex items-center justify-center bg-[#031B13]/40 p-4"
            onClick={() => setCreatedSecret(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-cerra-up w-full max-w-md rounded-3xl bg-white p-6 shadow-[0_24px_60px_-14px_rgba(3,27,19,0.38)]"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-semibold text-[#064734]">
                  {isEn ? 'API Key Created' : 'API Key Berhasil Dibuat'}
                </h2>
                <button
                  type="button"
                  aria-label={isEn ? 'Close' : 'Tutup'}
                  onClick={() => setCreatedSecret(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#52605A] hover:bg-[#F7F7FF]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-[#52605A]">
                {isEn
                  ? 'Save this key securely now. For security, it is only shown once.'
                  : 'Simpan key ini sekarang. Demi keamanan, key lengkap hanya ditampilkan sekali ini saja.'}
              </p>

              <div className="mt-4 flex items-center gap-2 rounded-2xl border border-[#064734]/25 bg-[#E6F0EC]/65 p-3">
                <code className="min-w-0 flex-1 break-all font-mono text-xs font-semibold text-[#064734]">
                  {createdSecret.secretKey}
                </code>
                <button
                  type="button"
                  onClick={copyFullSecret}
                  aria-label={isEn ? 'Copy API key' : 'Salin kunci API'}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#064734] text-[#F7F7FF] transition-colors hover:bg-[#043627]"
                >
                  {copiedSecret ? (
                    <Check className="h-4 w-4 text-emerald-300" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#52605A]">
                <span className="font-medium text-[#0D1F18]">{createdSecret.name}</span>
                <span className="font-mono tabular-nums">
                  {createdSecret.rateLimitPerMin === null
                    ? isEn
                      ? 'No Limit'
                      : 'Tanpa Batas'
                    : `${createdSecret.rateLimitPerMin} ${isEn ? 'req/min' : 'permintaan/mnt'}`}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setCreatedSecret(null)}
                className="mt-6 h-11 w-full rounded-full bg-[#064734] text-sm font-semibold text-[#F7F7FF] transition-colors hover:bg-[#043627]"
              >
                {isEn ? 'Done' : 'Selesai'}
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
