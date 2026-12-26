import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Coins,
  KeyRound,
  MessageSquareText,
  Wallet,
  Activity,
} from 'lucide-react';
import type { CerraState, WalletSnapshot } from '../lib/types';
import {
  UNVERIFIED_FREE_TOKENS_LIMIT,
  VERIFIED_FREE_TOKENS_LIMIT,
  estimateTokensFromBalance,
  formatCompactNumber,
  formatIDR,
  formatRelativeDate,
  formatTokens,
} from '../lib/store';
import { SpendChart } from './SpendChart';
import { ProviderLogo } from './ProviderLogo';

interface DashboardViewProps {
  state: CerraState;
  onWalletSynced: (wallet: WalletSnapshot) => void;
  onSessionExpired?: () => void;
  onGoTopup: () => void;
  onGoModels: () => void;
  onGoChat: () => void;
  onGoApiKeys: () => void;
  onGoDocs: () => void;
}

interface RecentModelActivity {
  key: string;
  modelId: string;
  modelName: string;
  provider: string;
  tokens: number;
  costIdr: number;
  timestamp: string | null;
  requests?: number;
}

const WHATSAPP_CHANNEL_URL = 'https://whatsapp.com/channel/0029VbEa3SEICVfkmJ2Rru2X';
const TELEGRAM_CHANNEL_URL = 'https://t.me/cerrapi';

function formatResetCountdown(resetAtIso: string | undefined, lang: 'id' | 'en'): string {
  if (!resetAtIso) {
    return lang === 'id' ? 'Reset setiap 12 jam' : 'Resets every 12 hours';
  }
  const targetMs = Date.parse(resetAtIso);
  if (!Number.isFinite(targetMs)) {
    return lang === 'id' ? 'Reset setiap 12 jam' : 'Resets every 12 hours';
  }
  const diffMs = Math.max(0, targetMs - Date.now());
  const totalMinutes = Math.ceil(diffMs / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (lang === 'en') {
    return hours > 0 ? `Resets in ${hours}h ${minutes}m` : `Resets in ${minutes}m`;
  }
  return hours > 0 ? `Reset dalam ${hours}j ${minutes}m` : `Reset dalam ${minutes}m`;
}

export function DashboardView({
  state,
  onWalletSynced,
  onSessionExpired,
  onGoTopup,
  onGoModels,
  onGoChat,
  onGoApiKeys,
  onGoDocs,
}: DashboardViewProps) {
  const lang = state.profile.language;
  const [verifyingTg, setVerifyingTg] = useState(false);
  const [checkingTg, setCheckingTg] = useState(false);
  const [tgBotUrl, setTgBotUrl] = useState<string>(state.telegramBotUrl || '');
  const [tgError, setTgError] = useState<string>('');
  const [tgNotice, setTgNotice] = useState<string>('');
  const [, setClockTick] = useState(0);

  useEffect(() => {
    if (state.telegramBotUrl) {
      setTgBotUrl(state.telegramBotUrl);
    }
  }, [state.telegramBotUrl]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockTick((t) => (t + 1) % 10000);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const telegramVerified = Boolean(state.telegramVerified || state.telegramStatus === 'verified');
  const telegramPending = !telegramVerified && state.telegramStatus === 'pending';

  const freeLimit =
    typeof state.freeTokensLimit === 'number' && state.freeTokensLimit > 0
      ? state.freeTokensLimit
      : telegramVerified
      ? VERIFIED_FREE_TOKENS_LIMIT
      : UNVERIFIED_FREE_TOKENS_LIMIT;
  const freeRemaining =
    typeof state.freeTokensRemaining === 'number' && Number.isFinite(state.freeTokensRemaining)
      ? Math.max(0, state.freeTokensRemaining)
      : freeLimit;
  const bonusRemaining =
    typeof state.bonusTokensRemaining === 'number' && Number.isFinite(state.bonusTokensRemaining)
      ? Math.max(0, state.bonusTokensRemaining)
      : 0;
  const paidTokens = estimateTokensFromBalance(state.balance);
  const totalRemainingTokens = freeRemaining + paidTokens;
  const freeProgressPct = Math.min(100, Math.max(0, Math.round((freeRemaining / Math.max(1, freeLimit)) * 100)));

  async function handleStartTelegramVerify(forceNew = false) {
    if (verifyingTg || telegramVerified) return;
    if (!forceNew && telegramPending && tgBotUrl) return;
    setVerifyingTg(true);
    setTgError('');
    setTgNotice('');
    try {
      const res = await fetch('/api/telegram/start-verification', {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ forceNew }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        alreadyVerified?: boolean;
        email?: string;
        botUrl?: string | null;
        wallet?: WalletSnapshot & { email?: string; degraded?: boolean };
      };

      if (res.status === 401) {
        onSessionExpired?.();
        setTgError(
          json.error ||
            (lang === 'en'
              ? 'Session expired. Please sign in again.'
              : 'Sesi login telah berakhir. Mengarahkan ke halaman login...')
        );
        return;
      }

      if (!res.ok || !json.ok) {
        setTgError(
          json.error ||
            (lang === 'en'
              ? 'Failed to start Telegram verification. Please try again.'
              : 'Gagal memulai verifikasi Telegram. Silakan coba lagi.')
        );
        return;
      }

      if (json.wallet) {
        onWalletSynced({
          ...json.wallet,
          email: json.wallet.email || json.email || state.profile.email || undefined,
          degraded: Boolean(json.wallet.degraded),
        });
      }

      if (json.alreadyVerified) {
        setTgNotice(
          lang === 'en'
            ? 'Your account is already verified.'
            : 'Akun Anda sudah terverifikasi.'
        );
        return;
      }

      const nextUrl = json.botUrl || json.wallet?.telegramBotUrl || '';
      if (!nextUrl) {
        setTgError(
          lang === 'en'
            ? 'Telegram bot link is unavailable right now. Please contact support.'
            : 'Tautan bot Telegram belum tersedia saat ini. Pastikan bot sudah dikonfigurasi di server.'
        );
        return;
      }

      setTgBotUrl(nextUrl);
      setTgNotice(
        lang === 'en'
          ? 'Open the Telegram bot and press Start, then return here.'
          : 'Buka bot Telegram lalu tekan Start, setelah itu kembali ke halaman ini.'
      );
      try {
        const link = document.createElement('a');
        link.href = nextUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        link.remove();
      } catch {
        // Mobile browsers may block async popups; user can tap "Buka Bot Telegram" directly.
      }
    } catch {
      setTgError(
        lang === 'en'
          ? 'Network error. Please check your connection and try again.'
          : 'Koneksi bermasalah. Periksa jaringan Anda lalu coba lagi.'
      );
    } finally {
      setVerifyingTg(false);
    }
  }

  async function handleCheckTelegramStatus() {
    if (checkingTg || verifyingTg) return;
    setCheckingTg(true);
    setTgError('');
    setTgNotice('');
    try {
      const res = await fetch('/api/telegram/status', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        botUrl?: string | null;
        telegramVerified?: boolean;
        email?: string;
        degraded?: boolean;
        wallet?: WalletSnapshot & { email?: string; degraded?: boolean };
      };
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      if (!res.ok || !json.ok) {
        setTgError(
          lang === 'en'
            ? 'Could not check verification status.'
            : 'Gagal memeriksa status verifikasi.'
        );
        return;
      }
      if (json.botUrl) {
        setTgBotUrl(json.botUrl);
      }
      if (json.wallet) {
        onWalletSynced({
          ...json.wallet,
          email: json.wallet.email || json.email || state.profile.email || undefined,
          degraded: Boolean(json.degraded || json.wallet.degraded),
        });
      }
      if (!json.telegramVerified) {
        setTgNotice(
          lang === 'en'
            ? 'Not verified yet. Make sure you pressed Start in the Telegram bot.'
            : 'Belum terverifikasi. Pastikan Anda sudah menekan tombol Start di bot Telegram.'
        );
      }
    } catch {
      setTgError(
        lang === 'en'
          ? 'Network error while checking status.'
          : 'Koneksi bermasalah saat memeriksa status.'
      );
    } finally {
      setCheckingTg(false);
    }
  }

  const totalTokensUsed = useMemo(() => {
    const modelSum = state.topModels.reduce((sum, m) => sum + (m.tokens || 0), 0);
    if (modelSum > 0) return modelSum;
    return state.totalOutputTokens ?? 0;
  }, [state.topModels, state.totalOutputTokens]);

  const recentActivities = useMemo<RecentModelActivity[]>(() => {
    const fromMessages: RecentModelActivity[] = [];
    for (const conv of state.conversations) {
      for (const msg of conv.messages) {
        if (msg.role !== 'assistant') continue;
        const modelId = msg.modelId || conv.selectedModel || conv.focusModel || 'cerra-ai';
        const inferredProvider =
          msg.modelProvider ||
          (modelId.includes('/') ? modelId.split('/')[0] : 'Cerra');
        const modelName = msg.modelName || modelId.split('/').pop() || modelId;
        fromMessages.push({
          key: `${conv.id}-${msg.id}`,
          modelId,
          modelName,
          provider: inferredProvider,
          tokens: msg.tokens ?? 0,
          costIdr: msg.costIdr ?? 0,
          timestamp: msg.timestamp || conv.updatedAt || null,
        });
      }
    }

    if (fromMessages.length > 0) {
      fromMessages.sort((a, b) => {
        const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0;
        const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0;
        return tb - ta;
      });
      return fromMessages.slice(0, 6);
    }

    return [...state.topModels]
      .sort((a, b) => b.spend - a.spend || b.requests - a.requests)
      .slice(0, 6)
      .map((m) => ({
        key: m.id,
        modelId: m.id,
        modelName: m.name,
        provider: m.provider,
        tokens: m.tokens,
        costIdr: m.spend,
        requests: m.requests,
        timestamp: null,
      }));
  }, [state.conversations, state.topModels]);

  return (
    <div className="space-y-8">
      {/* 1. Cerra Wallet — Clean open layout (NOT a card) */}
      <section className="pt-1 pb-1">
        <p className="text-xs font-semibold tracking-wider text-[#52605A] uppercase">
          Cerra Wallet
        </p>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="font-mono text-4xl font-bold tracking-tight text-[#0D1F18] tabular-nums sm:text-5xl">
            {formatIDR(state.balance)}
          </h1>
          <span className="text-xs font-medium text-[#52605A] tabular-nums">
            {lang === 'id' ? 'Total kredit tersedia' : 'Total credit available'}
          </span>
        </div>

        {/* Token Tersisa + Progress Bar (500K unverified / 1M verified, reset setiap 12 jam) */}
        <div className="mt-3 max-w-sm space-y-2">
          <div className="flex items-baseline justify-between gap-3">
            <p className="font-mono text-xs font-semibold text-[#064734] tabular-nums">
              {totalRemainingTokens.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}{' '}
              <span className="font-sans font-medium text-[#52605A]">
                {lang === 'id' ? 'Token Tersisa' : 'Tokens Remaining'}
              </span>
            </p>
            <span className="font-mono text-[11px] text-[#52605A] tabular-nums">
              {formatCompactNumber(freeRemaining)} / {formatCompactNumber(freeLimit)}
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={freeProgressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={lang === 'id' ? 'Token Tersisa' : 'Tokens Remaining'}
            className="h-2 w-full overflow-hidden rounded-full bg-[#E6F0EC]"
          >
            <div
              className="h-full rounded-full bg-[#064734] transition-all duration-500"
              style={{ width: `${freeProgressPct}%` }}
            />
          </div>

          <p className="text-[11px] text-[#52605A] tabular-nums">
            {formatResetCountdown(state.freeTokensResetAt, lang)}
          </p>

          {bonusRemaining > 0 && (
            <div className="flex items-center justify-between gap-4 pt-1 text-xs">
              <span className="font-medium text-[#52605A]">Bonus Token</span>
              <span className="font-mono font-semibold text-[#064734] tabular-nums">
                {formatCompactNumber(bonusRemaining)}
              </span>
            </div>
          )}
        </div>

        {/* 2. Action Buttons directly beneath Cerra Wallet */}
        <div className="mt-5 grid grid-cols-3 gap-2.5 sm:inline-flex sm:flex-wrap sm:gap-3">
          <button
            type="button"
            onClick={onGoTopup}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#064734] px-4 text-xs font-semibold text-[#F7F7FF] shadow-[0_8px_20px_-8px_rgba(6,71,52,0.55)] transition-all duration-150 hover:bg-[#043627] active:scale-[0.98] sm:px-6 sm:text-sm"
          >
            <Wallet className="h-4 w-4 shrink-0" />
            <span>Topup</span>
          </button>

          <button
            type="button"
            onClick={onGoChat}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#E2E4EC] bg-white px-4 text-xs font-semibold text-[#0D1F18] transition-all duration-150 hover:border-[#064734]/40 hover:bg-[#E6F0EC]/50 hover:text-[#064734] active:scale-[0.98] sm:px-6 sm:text-sm"
          >
            <MessageSquareText className="h-4 w-4 shrink-0 text-[#064734]" />
            <span>Cerra AI</span>
          </button>

          <button
            type="button"
            onClick={onGoApiKeys}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#E2E4EC] bg-white px-4 text-xs font-semibold text-[#0D1F18] transition-all duration-150 hover:border-[#064734]/40 hover:bg-[#E6F0EC]/50 hover:text-[#064734] active:scale-[0.98] sm:px-6 sm:text-sm"
          >
            <KeyRound className="h-4 w-4 shrink-0 text-[#064734]" />
            <span>API Keys</span>
          </button>
        </div>
      </section>

      {/* Card Verifikasi Telegram (hilang otomatis setelah terverifikasi) */}
      {!telegramVerified && (
        <section className="rounded-2xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <img
                src="/assets/aistudio/telegram.jpg"
                alt="Telegram"
                referrerPolicy="no-referrer"
                className="h-11 w-11 shrink-0 rounded-xl object-cover shadow-xs"
              />
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-[#0D1F18]">
                  Verifikasi Telegram
                </h2>
                <p className="mt-0.5 text-xs text-[#52605A] sm:text-sm">
                  {lang === 'en'
                    ? 'Verify Telegram to receive 20,000,000 Bonus Tokens and 1M/12h free quota'
                    : 'Verifikasi Telegram Untuk mendapatkan 20.000.000 Token Bonus & kuota 1M/12 jam'}
                </p>
                {telegramPending && !tgNotice && !tgError && (
                  <p className="mt-1.5 text-xs font-medium text-[#064734]">
                    {lang === 'en'
                      ? 'Waiting for confirmation in Telegram bot...'
                      : 'Menunggu konfirmasi di bot Telegram...'}
                  </p>
                )}
                {tgNotice && !tgError && (
                  <p className="mt-1.5 text-xs font-medium text-[#064734]">{tgNotice}</p>
                )}
                {tgError && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">{tgError}</p>
                )}
              </div>
            </div>

            {!telegramPending ? (
              <button
                type="button"
                disabled={verifyingTg}
                onClick={() => void handleStartTelegramVerify(false)}
                className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-[#064734] px-6 text-xs font-semibold text-[#F7F7FF] shadow-[0_6px_18px_-8px_rgba(6,71,52,0.5)] transition-all duration-150 hover:bg-[#043627] active:scale-[0.98] disabled:opacity-60 sm:text-sm"
              >
                {verifyingTg
                  ? lang === 'en'
                    ? 'Loading...'
                    : 'Memuat...'
                  : lang === 'en'
                  ? 'Verify'
                  : 'Verifikasi'}
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                {tgBotUrl && (
                  <a
                    href={tgBotUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center justify-center rounded-full bg-[#064734] px-5 text-xs font-semibold text-[#F7F7FF] shadow-[0_6px_18px_-8px_rgba(6,71,52,0.5)] transition-all duration-150 hover:bg-[#043627] active:scale-[0.98] sm:text-sm"
                  >
                    {lang === 'en' ? 'Open Bot' : 'Buka Bot Telegram'}
                  </a>
                )}
                <button
                  type="button"
                  disabled={checkingTg || verifyingTg}
                  onClick={() => void handleCheckTelegramStatus()}
                  className="inline-flex h-10 items-center justify-center rounded-full border border-[#E2E4EC] bg-white px-4 text-xs font-semibold text-[#0D1F18] transition-all duration-150 hover:border-[#064734]/40 hover:bg-[#E6F0EC]/50 hover:text-[#064734] active:scale-[0.98] disabled:opacity-60 sm:text-sm"
                >
                  {checkingTg
                    ? lang === 'en'
                      ? 'Checking...'
                      : 'Memeriksa...'
                    : lang === 'en'
                    ? 'Check Status'
                    : 'Cek Status'}
                </button>
                <button
                  type="button"
                  disabled={verifyingTg || checkingTg}
                  onClick={() => void handleStartTelegramVerify(true)}
                  className="inline-flex h-10 items-center justify-center rounded-full border border-[#E2E4EC] bg-white px-4 text-xs font-semibold text-[#52605A] transition-all duration-150 hover:border-[#064734]/30 hover:text-[#0D1F18] active:scale-[0.98] disabled:opacity-60 sm:text-sm"
                >
                  {verifyingTg
                    ? lang === 'en'
                      ? 'Refreshing...'
                      : 'Memuat...'
                    : lang === 'en'
                    ? 'New Link'
                    : 'Buat Ulang'}
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 3. Real-Time Animated 30-Day Spending Chart */}
      <section className="rounded-2xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-70" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-600" />
              </span>
              <h2 className="text-base font-semibold text-[#0D1F18] sm:text-lg">
                {lang === 'id' ? 'Pengeluaran 30 Hari' : '30-Day Spending'}
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#52605A]">
              {lang === 'id'
                ? 'Grafik real-time total pengeluaran harian dalam Rupiah (IDR)'
                : 'Real-time daily spending chart in Indonesian Rupiah (IDR)'}
            </p>
          </div>
          <p className="font-mono text-sm font-semibold text-[#064734] tabular-nums">
            {formatIDR(state.totalSpend)}
          </p>
        </div>
        <SpendChart
          data={state.dailySpend}
          language={lang}
          gradientId="dashboardRealtimeGrad"
          height={270}
        />
      </section>

      {/* 4. Two Side-by-Side Stat Cards: Total Konsumsi Token & Total Biaya */}
      <section className="grid grid-cols-2 gap-3.5 sm:gap-4">
        <div className="rounded-2xl border border-[#E2E4EC] bg-white p-4 sm:p-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E6F0EC] text-[#064734]">
              <Activity className="h-4 w-4" />
            </span>
            <p className="text-xs font-medium text-[#52605A] sm:text-sm">
              {lang === 'id' ? 'Total Konsumsi Token' : 'Total Token Usage'}
            </p>
          </div>
          <p className="mt-4 font-mono text-xl font-bold tracking-tight text-[#0D1F18] tabular-nums sm:text-2xl">
            {totalTokensUsed.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}
          </p>
          <p className="mt-1 text-[11px] text-[#52605A] tabular-nums">
            {state.totalRequests.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}{' '}
            {lang === 'id' ? 'total request' : 'total requests'}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E4EC] bg-white p-4 sm:p-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E6F0EC] text-[#064734]">
              <Coins className="h-4 w-4" />
            </span>
            <p className="text-xs font-medium text-[#52605A] sm:text-sm">
              {lang === 'id' ? 'Total Biaya' : 'Total Cost'}
            </p>
          </div>
          <p className="mt-4 font-mono text-xl font-bold tracking-tight text-[#064734] tabular-nums sm:text-2xl">
            {formatIDR(state.totalSpend)}
          </p>
          <p className="mt-1 text-[11px] text-[#52605A]">
            {lang === 'id' ? 'Akumulasi 30 hari terakhir' : 'Accumulated last 30 days'}
          </p>
        </div>
      </section>

      {/* 5. Pintasan Section (Two 2-column rows) */}
      <section className="space-y-3.5">
        <h2 className="text-base font-semibold tracking-tight text-[#0D1F18] sm:text-lg">
          {lang === 'id' ? 'Pintasan' : 'Shortcuts'}
        </h2>

        {/* Row 1: Saluran Whatsapp (solid opaque light green) & Channel Cerra API (solid opaque light blue) */}
        <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
          <a
            href={WHATSAPP_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="cerra-wa-card group flex flex-col justify-between rounded-2xl border border-[#22C55E] bg-[#4ADE80] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#3BD674] hover:shadow-[0_12px_28px_-14px_rgba(22,163,74,0.5)] sm:p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <img
                src="/assets/aistudio/whatsapp.jpg"
                alt="WhatsApp"
                referrerPolicy="no-referrer"
                className="h-10 w-10 shrink-0 rounded-xl object-cover shadow-xs"
              />
              <ArrowUpRight className="h-4 w-4 shrink-0 text-[#052E16] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
            <div className="mt-4 min-w-0">
              <p className="truncate text-sm font-bold text-[#052E16]">
                Saluran Whatsapp
              </p>
              <p className="mt-0.5 truncate text-[11px] font-medium text-[#064E3B]">
                Update &amp; info resmi
              </p>
            </div>
          </a>

          <a
            href={TELEGRAM_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="cerra-tg-card group flex flex-col justify-between rounded-2xl border border-[#38BDF8] bg-[#7DD3FC] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#67CBF9] hover:shadow-[0_12px_28px_-14px_rgba(2,132,199,0.5)] sm:p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <img
                src="/assets/aistudio/telegram.jpg"
                alt="Telegram"
                referrerPolicy="no-referrer"
                className="h-10 w-10 shrink-0 rounded-xl object-cover shadow-xs"
              />
              <ArrowUpRight className="h-4 w-4 shrink-0 text-[#082F49] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
            <div className="mt-4 min-w-0">
              <p className="truncate text-sm font-bold text-[#082F49]">
                Channel Cerra API
              </p>
              <p className="mt-0.5 truncate text-[11px] font-medium text-[#0C4A6E]">
                t.me/cerrapi
              </p>
            </div>
          </a>
        </div>

        {/* Row 2: API Keys & Dokumentasi */}
        <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
          <button
            type="button"
            onClick={onGoApiKeys}
            className="group flex flex-col justify-between rounded-2xl border border-[#E2E4EC] bg-white p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#064734]/40 hover:shadow-[0_12px_28px_-14px_rgba(6,71,52,0.28)] sm:p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E6F0EC] text-[#064734]">
                <KeyRound className="h-4 w-4" />
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-[#52605A] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#064734]" />
            </div>
            <div className="mt-4 min-w-0">
              <p className="truncate text-sm font-semibold text-[#0D1F18]">
                API Keys
              </p>
              <p className="mt-0.5 truncate text-[11px] text-[#52605A]">
                {lang === 'id' ? 'Kelola kunci gateway' : 'Manage gateway keys'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onGoDocs}
            className="group flex flex-col justify-between rounded-2xl border border-[#E2E4EC] bg-white p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#064734]/40 hover:shadow-[0_12px_28px_-14px_rgba(6,71,52,0.28)] sm:p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#064734] text-[#F7F7FF]">
                <BookOpen className="h-4 w-4" />
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-[#52605A] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#064734]" />
            </div>
            <div className="mt-4 min-w-0">
              <p className="truncate text-sm font-semibold text-[#0D1F18]">
                {lang === 'id' ? 'Dokumentasi' : 'Documentation'}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-[#52605A]">
                {lang === 'id' ? 'Panduan & contoh kode' : 'Guides & code examples'}
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* 6. Aktivitas Terakhir — Recently Used Models */}
      <section className="rounded-2xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#0D1F18] sm:text-lg">
              {lang === 'id' ? 'Aktivitas Terakhir' : 'Recent Activity'}
            </h2>
            <p className="mt-0.5 text-xs text-[#52605A]">
              {lang === 'id'
                ? 'Model AI yang baru-baru ini Anda gunakan'
                : 'AI models you used recently'}
            </p>
          </div>
          <button
            type="button"
            onClick={onGoModels}
            className="text-xs font-medium text-[#064734] underline decoration-[#064734]/30 underline-offset-4 transition-colors hover:decoration-[#064734]"
          >
            {lang === 'id' ? 'Lihat Models' : 'Browse Models'}
          </button>
        </div>

        {recentActivities.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl bg-[#F7F7FF] px-6 py-10 text-center">
            <p className="text-sm font-medium text-[#0D1F18]">
              {lang === 'id' ? 'Belum ada aktivitas model' : 'No model activity yet'}
            </p>
            <p className="mt-1 max-w-sm text-xs text-[#52605A]">
              {lang === 'id'
                ? 'Mulai percakapan di Cerra AI agar riwayat model terakhir Anda tampil di sini.'
                : 'Start chatting in Cerra AI to see your recently used models here.'}
            </p>
            <button
              type="button"
              onClick={onGoChat}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-[#064734] px-4 text-xs font-medium text-[#F7F7FF] transition-colors hover:bg-[#043627]"
            >
              <MessageSquareText className="h-3.5 w-3.5" />
              <span>Cerra AI</span>
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-[#ECEEF3]">
            {recentActivities.map((item) => (
              <li
                key={item.key}
                className="flex items-center justify-between gap-3 py-3.5 transition-colors first:pt-1 last:pb-1"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <ProviderLogo provider={item.provider} modelId={item.modelId} size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0D1F18]">
                      {item.modelName}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#52605A]">
                      {item.provider}
                      {item.timestamp ? ` · ${formatRelativeDate(item.timestamp, lang)}` : ''}
                      {!item.timestamp && item.requests ? ` · ${item.requests} req` : ''}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p className="font-mono text-xs font-semibold text-[#064734] tabular-nums sm:text-sm">
                    {item.costIdr > 0
                      ? formatIDR(item.costIdr)
                      : /(gpt|openai|anthropic|claude|amazon|ergo|kimi|moonshot|minimax|gemini|glm|z-ai|zhipu|mimo|xiaomi)/i.test(
                          `${item.modelId} ${item.modelName} ${item.provider}`
                        ) && !/(deepseek|gemma|nemotron)/i.test(`${item.modelId} ${item.modelName} ${item.provider}`)
                      ? formatIDR(0)
                      : lang === 'id'
                      ? 'Gratis'
                      : 'Free'}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#52605A] tabular-nums">
                    {formatTokens(item.tokens)} token
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
