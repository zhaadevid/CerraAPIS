import { useEffect, useRef, useState } from 'react';
import { Check, CheckCircle2, Loader2, RefreshCw, AlertCircle, Tag, X, Download } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { CerraState, WalletSnapshot } from '../lib/types';
import { formatIDR, formatRelativeDate } from '../lib/store';
import { getCopy } from '../lib/i18n';
import { SpendChart } from './SpendChart';
import { QrisLogo } from './QrisLogo';

interface TopupViewProps {
  state: CerraState;
  initialTab?: 'summary' | 'add';
  onWalletSynced: (wallet: WalletSnapshot) => void;
  onSessionExpired?: () => void;
}

interface QrisInvoice {
  transactionId: string;
  amount: number;
  qrUrl: string;
  qrString?: string;
  expiredAt?: string;
  status: string;
}

const MIN_TOPUP_IDR = 10000;
const MAX_TOPUP_IDR = 1000000;
const ADMIN_FEE_IDR = 1000;
const PRESET_AMOUNTS = [10000, 25000, 50000, 100000, 250000, 500000, 1000000];

interface AppliedPromo {
  code: string;
  discount: number;
  finalAmount: number;
  label: string;
}

export function TopupView({
  state,
  initialTab = 'summary',
  onWalletSynced,
  onSessionExpired,
}: TopupViewProps) {
  const lang = state.profile.language;
  const t = getCopy(lang).topup;

  const [tab, setTab] = useState<'summary' | 'add'>(initialTab);
  const [selectedAmount, setSelectedAmount] = useState<number>(50000);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [creating, setCreating] = useState<boolean>(false);
  const [checking, setChecking] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [toast, setToast] = useState<string>('');
  const [activeInvoice, setActiveInvoice] = useState<QrisInvoice | null>(null);
  const [promoInput, setPromoInput] = useState<string>('');
  const [promoLoading, setPromoLoading] = useState<boolean>(false);
  const [promoApplyState, setPromoApplyState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [promoError, setPromoError] = useState<string>('');
  const [appliedPromo, setAppliedPromo] = useState<AppliedPromo | null>(null);
  const promoResetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (promoResetTimerRef.current !== null) {
        window.clearTimeout(promoResetTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const totalDeposits = state.deposits.reduce((sum, d) => sum + d.amount, 0);

  const effectiveAmount = customAmount.trim()
    ? Number(customAmount.replace(/\D/g, ''))
    : selectedAmount;

  const isAmountOutOfRange =
    Number.isFinite(effectiveAmount) &&
    effectiveAmount > 0 &&
    (effectiveAmount < MIN_TOPUP_IDR || effectiveAmount > MAX_TOPUP_IDR);

  const subtotalAmount =
    appliedPromo && effectiveAmount >= MIN_TOPUP_IDR && effectiveAmount <= MAX_TOPUP_IDR
      ? Math.max(1000, effectiveAmount - appliedPromo.discount)
      : effectiveAmount;
  const payableAmount =
    Number.isFinite(subtotalAmount) && subtotalAmount > 0
      ? subtotalAmount + ADMIN_FEE_IDR
      : 0;

  // Clear stale promo discount when topup amount changes
  useEffect(() => {
    if (appliedPromo) {
      setAppliedPromo(null);
      setPromoError('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveAmount]);

  function schedulePromoStateReset(next: 'success' | 'error', onAfter?: () => void) {
    if (promoResetTimerRef.current !== null) {
      window.clearTimeout(promoResetTimerRef.current);
    }
    setPromoApplyState(next);
    promoResetTimerRef.current = window.setTimeout(() => {
      promoResetTimerRef.current = null;
      setPromoApplyState('idle');
      onAfter?.();
    }, 1150);
  }

  async function handleApplyPromo() {
    if (promoLoading || promoApplyState === 'loading') return;
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setPromoError(
        lang === 'en' ? 'Enter a promo code first.' : 'Masukkan kode promo terlebih dahulu.'
      );
      schedulePromoStateReset('error');
      return;
    }
    if (!Number.isFinite(effectiveAmount) || effectiveAmount < MIN_TOPUP_IDR) {
      setPromoError(
        lang === 'en'
          ? 'Minimum top-up amount is IDR 10,000.'
          : 'Nominal minimal topup adalah Rp.10.000.'
      );
      schedulePromoStateReset('error');
      return;
    }
    if (effectiveAmount > MAX_TOPUP_IDR) {
      setPromoError(
        lang === 'en'
          ? 'Maximum top-up amount is IDR 1,000,000.'
          : 'Nominal maksimal topup adalah Rp.1.000.000.'
      );
      schedulePromoStateReset('error');
      return;
    }

    setPromoLoading(true);
    setPromoApplyState('loading');
    setPromoError('');
    try {
      const res = await fetch('/api/topup/apply-promo', {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, amount: effectiveAmount }),
      });
      if (res.status === 401) {
        setPromoApplyState('idle');
        onSessionExpired?.();
        return;
      }
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        code?: string;
        discount?: number;
        finalAmount?: number;
        label?: string;
      };
      if (!res.ok || !json.ok || !json.code) {
        setAppliedPromo(null);
        setPromoError(
          json.error ||
            (lang === 'en'
              ? 'Promo code is invalid or expired.'
              : 'Kode promo tidak valid atau sudah tidak berlaku.')
        );
        schedulePromoStateReset('error');
        return;
      }
      const nextPromo: AppliedPromo = {
        code: json.code,
        discount: Number(json.discount) || 0,
        finalAmount: Number(json.finalAmount) || effectiveAmount,
        label: json.label || json.code,
      };
      setPromoInput(json.code);
      schedulePromoStateReset('success', () => {
        setAppliedPromo(nextPromo);
      });
    } catch {
      setPromoError(
        lang === 'en'
          ? 'Failed to verify promo code.'
          : 'Gagal memverifikasi kode promo ke server.'
      );
      schedulePromoStateReset('error');
    } finally {
      setPromoLoading(false);
    }
  }

  async function handleCreateQris(e: React.FormEvent) {
    e.preventDefault();
    if (!Number.isFinite(effectiveAmount) || effectiveAmount < MIN_TOPUP_IDR) {
      setError(t.minError);
      return;
    }
    if (effectiveAmount > MAX_TOPUP_IDR) {
      setError(
        lang === 'en'
          ? 'Maximum top-up amount is IDR 1,000,000.'
          : 'Nominal maksimal topup adalah Rp.1.000.000.'
      );
      return;
    }
    setError('');
    setCreating(true);
    try {
      const res = await fetch('/api/topup/create-qris', {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: effectiveAmount,
          promoCode: appliedPromo?.code || undefined,
          description:
            lang === 'id'
              ? `Isi Saldo Cerra API - ${state.profile.username}`
              : `Cerra API Top Up - ${state.profile.username}`,
        }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: {
          transaction_id?: string | number;
          id?: string | number;
          qr_url?: string;
          qris_url?: string;
          qr_image?: string;
          qr_string?: string;
          amount?: number;
          expired_at?: string;
          status?: string;
        };
      };

      if (!res.ok || !json.data) {
        throw new Error(
          json.error ||
            (lang === 'en'
              ? `Failed to create QRIS (HTTP ${res.status}).`
              : `Gagal membuat QRIS (HTTP ${res.status}).`)
        );
      }

      const d = json.data;
      const qrUrl = String(d.qr_url || d.qris_url || d.qr_image || '');
      const txId = String(d.transaction_id || d.id || '');
      if (!qrUrl || !txId) {
        throw new Error(
          lang === 'en'
            ? 'Payment response is missing QR code or transaction ID.'
            : 'Respons pembayaran tidak menyertakan kode QR atau ID transaksi.'
        );
      }

      setActiveInvoice({
        transactionId: txId,
        amount: Number(d.amount) || payableAmount,
        qrUrl,
        qrString: typeof d.qr_string === 'string' ? d.qr_string : undefined,
        expiredAt: typeof d.expired_at === 'string' ? d.expired_at : undefined,
        status: String(d.status || 'pending').toLowerCase(),
      });
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'en'
          ? 'Failed to generate QRIS code.'
          : 'Gagal membuat kode QRIS.'
      );
    } finally {
      setCreating(false);
    }
  }

  async function handleCheckStatus() {
    if (!activeInvoice) return;
    setChecking(true);
    setError('');
    try {
      const res = await fetch('/api/topup/check-status', {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transaction_id: activeInvoice.transactionId }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        data?: { status?: string };
        wallet?: WalletSnapshot;
      };
      if (!res.ok || !json.data) {
        throw new Error(
          json.error ||
            (lang === 'en'
              ? 'Failed to check payment status.'
              : 'Gagal mengecek status pembayaran.')
        );
      }

      const status = String(json.data.status || 'pending').toLowerCase();
      setActiveInvoice((prev) => (prev ? { ...prev, status } : null));

      if (status === 'success' || status === 'paid' || status === 'completed') {
        if (json.wallet) {
          onWalletSynced(json.wallet);
        }
        setActiveInvoice(null);
        setCustomAmount('');
        setTab('summary');
        setToast(t.successToast);
        window.setTimeout(() => setToast(''), 4500);
      } else if (status === 'expired' || status === 'failed') {
        setError(
          status === 'expired'
            ? lang === 'en'
              ? 'QRIS code has expired. Please create a new one.'
              : 'Kode QRIS sudah kedaluwarsa. Silakan buat kode baru.'
            : lang === 'en'
            ? 'Payment failed or was cancelled.'
            : 'Pembayaran gagal atau dibatalkan.'
        );
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : lang === 'en'
          ? 'Failed to check status.'
          : 'Gagal memeriksa status.'
      );
    } finally {
      setChecking(false);
    }
  }

  async function handleDownloadQris() {
    if (!activeInvoice?.qrUrl) return;
    const filename = `qris-cerra-${activeInvoice.transactionId || 'payment'}.png`;
    try {
      if (activeInvoice.qrUrl.startsWith('data:')) {
        const link = document.createElement('a');
        link.href = activeInvoice.qrUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        return;
      }
      const response = await fetch(activeInvoice.qrUrl);
      if (!response.ok) throw new Error('fetch failed');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      const link = document.createElement('a');
      link.href = activeInvoice.qrUrl;
      link.download = filename;
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  }

  return (
    <div className="space-y-7">
      {/* Header + Segmented Tabs */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0D1F18] sm:text-3xl">
            {t.title}
          </h1>
          <p className="mt-1.5 text-sm text-[#52605A]">{t.subtitle}</p>
        </div>

        <div
          role="tablist"
          aria-label="Topup tabs"
          className="relative grid grid-cols-2 self-start rounded-full border border-[#E2E4EC] bg-white p-1 sm:self-auto"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-[#064734] shadow-[0_4px_12px_-3px_rgba(6,71,52,0.4)]"
            style={{
              transform: tab === 'summary' ? 'translate3d(0, 0, 0)' : 'translate3d(100%, 0, 0)',
              transition: 'transform 320ms cubic-bezier(0.32, 1.2, 0.45, 1)',
            }}
          />
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'summary'}
            onClick={() => setTab('summary')}
            className={`relative z-10 min-h-[38px] rounded-full px-5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-200 ${
              tab === 'summary'
                ? 'text-[#F7F7FF]'
                : 'text-[#52605A] hover:text-[#064734]'
            }`}
          >
            {t.tabSummary}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'add'}
            onClick={() => setTab('add')}
            className={`relative z-10 min-h-[38px] rounded-full px-5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-200 ${
              tab === 'add'
                ? 'text-[#F7F7FF]'
                : 'text-[#52605A] hover:text-[#064734]'
            }`}
          >
            {t.tabAdd}
          </button>
        </div>
      </div>

      {toast && (
        <div className="animate-cerra-panel flex items-center gap-2.5 rounded-xl border border-[#064734]/20 bg-[#E6F0EC] px-4 py-3 text-sm font-medium text-[#064734]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {tab === 'summary' ? (
        <div key="topup-summary" className="animate-cerra-panel space-y-7">
          {/* Saldo Saat Ini & Total Deposit */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col justify-between rounded-2xl bg-[#064734] p-6 text-[#F7F7FF] shadow-[0_10px_28px_-12px_rgba(6,71,52,0.5)]">
              <span className="text-xs font-medium text-[#F7F7FF]/75">
                {t.currentBalance}
              </span>
              <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
                <p className="font-mono text-3xl font-semibold tracking-tight tabular-nums">
                  {formatIDR(state.balance)}
                </p>
                <button
                  type="button"
                  onClick={() => setTab('add')}
                  className="rounded-full bg-[#F7F7FF] px-4 py-2 text-xs font-semibold text-[#064734] whitespace-nowrap transition-colors hover:bg-white"
                >
                  {t.tabAdd}
                </button>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-[#E2E4EC] bg-white p-6">
              <span className="text-xs font-medium text-[#52605A]">
                {t.totalDeposit}
              </span>
              <div className="mt-5">
                <p className="font-mono text-3xl font-semibold tracking-tight text-[#0D1F18] tabular-nums">
                  {formatIDR(totalDeposits)}
                </p>
                <p className="mt-1.5 text-xs text-[#52605A] tabular-nums">
                  {state.deposits.length} {t.depositCount}
                </p>
              </div>
            </div>
          </div>

          {/* 30-Day Spend Chart */}
          <section className="rounded-2xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
            <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <h2 className="text-base font-semibold text-[#0D1F18] sm:text-lg">
                {t.chartTitle}
              </h2>
              <p className="font-mono text-sm font-medium text-[#064734] tabular-nums">
                {formatIDR(state.totalSpend)}
              </p>
            </div>
            <SpendChart
              data={state.dailySpend}
              language={lang}
              gradientId="topupSpendGrad"
              height={260}
            />
          </section>

          {/* Riwayat Deposit */}
          <section className="rounded-2xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
            <h2 className="mb-5 text-base font-semibold text-[#0D1F18] sm:text-lg">
              {t.historyTitle}
            </h2>

            {state.deposits.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl bg-[#F7F7FF] px-6 py-12 text-center">
                <p className="text-sm font-medium text-[#0D1F18]">
                  {lang === 'id' ? 'Belum ada riwayat deposit' : 'No deposit history yet'}
                </p>
                <p className="mt-1 text-xs text-[#52605A]">
                  {lang === 'id'
                    ? 'Isi saldo pertama Anda menggunakan QRIS.'
                    : 'Add your first balance using QRIS.'}
                </p>
                <button
                  type="button"
                  onClick={() => setTab('add')}
                  className="mt-4 rounded-full bg-[#064734] px-5 py-2 text-xs font-medium text-[#F7F7FF] hover:bg-[#043627]"
                >
                  {t.tabAdd}
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left">
                  <thead>
                    <tr className="border-b border-[#E2E4EC] text-xs font-medium text-[#52605A]">
                      <th className="pb-3 pr-4">{t.colRef}</th>
                      <th className="pb-3 px-4">{t.colDate}</th>
                      <th className="pb-3 px-4">{t.colMethod}</th>
                      <th className="pb-3 px-4 text-right">{t.colAmount}</th>
                      <th className="pb-3 pl-4 text-right">{t.colStatus}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEEF3]">
                    {state.deposits.map((dep) => (
                      <tr key={dep.id} className="transition-colors hover:bg-[#F7F7FF]/80">
                        <td className="py-3.5 pr-4 font-mono text-xs font-medium text-[#0D1F18] tabular-nums">
                          {dep.reference}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#52605A] tabular-nums">
                          {formatRelativeDate(dep.date, lang)}
                        </td>
                        <td className="py-3.5 px-4 text-sm text-[#0D1F18]">
                          {dep.method}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-sm font-semibold text-[#064734] tabular-nums">
                          +{formatIDR(dep.amount)}
                        </td>
                        <td className="py-3.5 pl-4 text-right text-xs font-medium text-[#064734]">
                          {dep.status === 'completed' ? t.statusCompleted : t.statusPending}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : activeInvoice ? (
        /* Active QRIS Invoice View */
        <div
          key="topup-qris-active"
          className="animate-cerra-panel mx-auto max-w-md rounded-3xl border border-[#E2E4EC] bg-white p-6 text-center shadow-sm"
        >
          <div className="mb-4 flex items-center justify-center">
            <span className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#0D1F18]">
              <QrisLogo className="h-7 w-auto" />
              <span>QRIS</span>
            </span>
          </div>

          <p className="font-mono text-2xl font-semibold text-[#0D1F18] tabular-nums">
            {formatIDR(activeInvoice.amount)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#52605A]">
            ID: {activeInvoice.transactionId}
          </p>

          <div className="my-5 flex justify-center">
            <div className="overflow-hidden rounded-2xl border border-[#E2E4EC] bg-white p-3">
              <img
                src={activeInvoice.qrUrl}
                alt="QRIS Payment Code"
                referrerPolicy="no-referrer"
                className="h-56 w-56 object-contain"
              />
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[#52605A]">
            {lang === 'id'
              ? 'Scan kode QRIS di atas dengan aplikasi e-wallet atau m-banking Anda, lalu klik Cek Status Pembayaran.'
              : 'Scan the QRIS code above with any e-wallet or mobile banking app, then click Check Payment Status.'}
          </p>

          <p className="mt-2 font-mono text-[11px] font-medium text-[#064734]">
            Status: {activeInvoice.status}
          </p>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-left text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={() => void handleDownloadQris()}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#064734]/25 bg-[#E6F0EC] text-sm font-medium text-[#064734] transition-colors hover:bg-[#d7e8e1]"
            >
              <Download className="h-4 w-4" />
              <span>{lang === 'en' ? 'Download QRIS' : 'Unduh QRIS'}</span>
            </button>

            <button
              type="button"
              disabled={checking}
              onClick={() => void handleCheckStatus()}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#064734] text-sm font-medium text-[#F7F7FF] transition-colors hover:bg-[#043627] disabled:opacity-60"
            >
              <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
              <span>
                {checking
                  ? lang === 'id' ? 'Memeriksa...' : 'Checking...'
                  : lang === 'id' ? 'Cek Status Pembayaran' : 'Check Payment Status'}
              </span>
            </button>
          </div>
        </div>
      ) : (
        <form
          key="topup-add"
          onSubmit={handleCreateQris}
          className="animate-cerra-panel grid grid-cols-1 gap-6 lg:grid-cols-3"
        >
          <div className="space-y-6 rounded-2xl border border-[#E2E4EC] bg-white p-6 lg:col-span-2">
            <div>
              <h2 className="text-lg font-semibold text-[#0D1F18]">{t.addTitle}</h2>
              <p className="mt-1 text-sm text-[#52605A]">
                {lang === 'id'
                  ? 'Pilih nominal saldo lalu bayar instan menggunakan QRIS.'
                  : 'Choose a top-up amount and pay instantly with QRIS.'}
              </p>
            </div>

            <div>
              <label className="mb-3 block text-xs font-medium text-[#52605A]">
                {t.nominalLabel}
              </label>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {PRESET_AMOUNTS.map((amt) => {
                  const active = !customAmount.trim() && selectedAmount === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setSelectedAmount(amt);
                        setCustomAmount('');
                        setError('');
                      }}
                      className={`min-h-[48px] rounded-xl border px-4 font-mono text-sm font-medium tabular-nums transition-colors ${
                        active
                          ? 'border-[#064734] bg-[#064734] text-[#F7F7FF]'
                          : 'border-[#E2E4EC] bg-[#F7F7FF]/60 text-[#0D1F18] hover:border-[#064734]/40 hover:bg-[#E6F0EC]/40'
                      }`}
                    >
                      {formatIDR(amt)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-2">
                <label
                  htmlFor="custom-topup"
                  className="text-xs font-medium text-[#52605A]"
                >
                  {t.customLabel}
                </label>
              </div>
              <input
                id="custom-topup"
                type="text"
                inputMode="numeric"
                value={customAmount}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, 7);
                  setCustomAmount(digits);
                  setError('');
                }}
                placeholder="10000 - 1000000"
                className={`h-12 w-full rounded-xl border bg-[#F7F7FF]/60 px-4 font-mono text-sm text-[#0D1F18] placeholder:text-[#52605A]/60 focus:bg-white focus:outline-none ${
                  isAmountOutOfRange
                    ? 'border-red-400 focus:border-red-500'
                    : 'border-[#E2E4EC] focus:border-[#064734]'
                }`}
              />
              {isAmountOutOfRange && (
                <p className="mt-1.5 text-[11px] font-medium text-red-600">
                  {effectiveAmount < MIN_TOPUP_IDR
                    ? lang === 'en'
                      ? 'Minimum top-up amount is IDR 10,000.'
                      : 'Nominal minimal topup adalah Rp.10.000.'
                    : lang === 'en'
                    ? 'Maximum top-up amount is IDR 1,000,000.'
                    : 'Nominal maksimal topup adalah Rp.1.000.000.'}
                </p>
              )}
            </div>

            {/* Code Promo (Opsional) Card */}
            <div className="rounded-3xl border border-[#E2E4EC] bg-[#F7F7FF]/65 p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E6F0EC] text-[#064734]">
                  <Tag className="h-3.5 w-3.5" />
                </span>
                <label
                  htmlFor="promo-code-input"
                  className="text-xs font-semibold text-[#0D1F18] sm:text-sm"
                >
                  {lang === 'en' ? 'Promo Code (Optional)' : 'Kode Promo (Opsional)'}
                </label>
              </div>

              <div className="mt-3 flex items-center gap-2.5">
                <input
                  id="promo-code-input"
                  type="text"
                  maxLength={40}
                  value={promoInput}
                  disabled={Boolean(appliedPromo) || promoApplyState === 'loading'}
                  onChange={(e) => {
                    setPromoInput(e.target.value.toUpperCase());
                    if (promoError) setPromoError('');
                    if (promoApplyState === 'error') setPromoApplyState('idle');
                  }}
                  placeholder={lang === 'en' ? 'Enter promo code' : 'Masukkan kode promo'}
                  className="h-14 min-w-0 flex-1 rounded-full border border-[#E2E4EC] bg-white px-6 py-3.5 text-sm sm:text-[15px] leading-normal uppercase tracking-wide text-[#0D1F18] placeholder:normal-case placeholder:tracking-normal placeholder:text-sm sm:placeholder:text-[15px] placeholder:leading-normal placeholder:text-[#52605A]/65 focus:border-[#064734] focus:outline-none disabled:opacity-70"
                />
                {appliedPromo ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedPromo(null);
                      setPromoInput('');
                      setPromoError('');
                      setPromoApplyState('idle');
                    }}
                    className="inline-flex h-14 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#E2E4EC] bg-white px-6 text-xs font-semibold text-[#52605A] transition-colors hover:border-red-300 hover:text-red-700"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>{lang === 'en' ? 'Remove' : 'Hapus'}</span>
                  </button>
                ) : (
                  <div className="flex h-14 shrink-0 items-center justify-center">
                    <motion.button
                      id="promo-apply-btn"
                      type="button"
                      disabled={promoLoading || promoApplyState !== 'idle'}
                      onClick={() => void handleApplyPromo()}
                      animate={{
                        width: promoApplyState === 'idle' ? 104 : 56,
                      }}
                      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                      className={`inline-flex h-14 items-center justify-center overflow-hidden rounded-full text-xs font-semibold text-[#F7F7FF] shadow-sm transition-colors disabled:cursor-default ${
                        promoApplyState === 'success'
                          ? 'bg-emerald-600'
                          : promoApplyState === 'error'
                          ? 'bg-red-600'
                          : 'bg-[#064734] hover:bg-[#043627]'
                      }`}
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        {promoApplyState === 'loading' ? (
                          <motion.span
                            key="loading"
                            initial={{ opacity: 0, scale: 0.6 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.6 }}
                            transition={{ duration: 0.16 }}
                            className="flex items-center justify-center"
                          >
                            <Loader2 className="h-5 w-5 animate-spin" />
                          </motion.span>
                        ) : promoApplyState === 'success' ? (
                          <motion.span
                            key="success"
                            initial={{ opacity: 0, scale: 0.5 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.5 }}
                            transition={{ duration: 0.18 }}
                            className="flex items-center justify-center"
                          >
                            <Check className="h-5 w-5 stroke-[2.5]" />
                          </motion.span>
                        ) : promoApplyState === 'error' ? (
                          <motion.span
                            key="error"
                            initial={{ opacity: 0, scale: 0.5 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.5 }}
                            transition={{ duration: 0.18 }}
                            className="flex items-center justify-center"
                          >
                            <X className="h-5 w-5 stroke-[2.5]" />
                          </motion.span>
                        ) : (
                          <motion.span
                            key="idle"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.14 }}
                            className="whitespace-nowrap"
                          >
                            {lang === 'en' ? 'Apply' : 'Terapkan'}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </motion.button>
                  </div>
                )}
              </div>

              {promoError && (
                <p className="mt-2.5 flex items-start gap-1.5 text-[11px] font-medium text-red-700">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
                  <span>{promoError}</span>
                </p>
              )}

              {appliedPromo && (
                <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-[#064734]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {appliedPromo.code} — {appliedPromo.label} (-{formatIDR(appliedPromo.discount)})
                  </span>
                </p>
              )}
            </div>

            <div>
              <p className="mb-2.5 text-xs font-medium text-[#52605A]">
                {t.methodLabel}
              </p>
              <div className="flex items-center gap-3.5 rounded-xl border border-[#064734] bg-[#E6F0EC]/55 px-4 py-3">
                <QrisLogo className="h-8 w-auto shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#0D1F18]">QRIS</p>
                </div>
                <span className="h-4 w-4 shrink-0 rounded-full border-2 border-[#064734] bg-[#064734]" />
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Summary Checkout Panel */}
          <div className="flex flex-col justify-between rounded-2xl bg-[#064734] p-6 text-[#F7F7FF] lg:sticky lg:top-24 lg:self-start">
            <div>
              <p className="text-xs font-medium text-[#F7F7FF]/70">
                {lang === 'id' ? 'Ringkasan QRIS' : 'QRIS Summary'}
              </p>
              <p className="mt-4 font-mono text-3xl font-semibold tracking-tight tabular-nums">
                {formatIDR(payableAmount || 0)}
              </p>

              <div className="mt-6 space-y-3 border-t border-[#F7F7FF]/15 pt-5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#F7F7FF]/70">{t.colMethod}</span>
                  <span className="font-medium text-[#F7F7FF]">QRIS</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#F7F7FF]/70">
                    {lang === 'en' ? 'Top-up credit' : 'Kredit saldo'}
                  </span>
                  <span className="font-mono font-medium tabular-nums">
                    {formatIDR(effectiveAmount || 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#F7F7FF]/70">
                    {lang === 'en' ? 'Admin fee' : 'Biaya admin'}
                  </span>
                  <span className="font-mono font-medium tabular-nums">
                    {formatIDR(ADMIN_FEE_IDR)}
                  </span>
                </div>
                {appliedPromo && (
                  <div className="flex items-center justify-between gap-2 text-emerald-200">
                    <span>Promo ({appliedPromo.code})</span>
                    <span className="font-mono font-medium tabular-nums">
                      -{formatIDR(appliedPromo.discount)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 border-t border-[#F7F7FF]/15 pt-3">
                  <span className="text-[#F7F7FF]/80">
                    {lang === 'id' ? 'Saldo setelah bayar' : 'Balance after payment'}
                  </span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatIDR(state.balance + (effectiveAmount || 0))}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={creating}
              className="mt-8 h-12 w-full rounded-full bg-[#F7F7FF] text-sm font-semibold text-[#064734] transition-colors hover:bg-white disabled:opacity-60"
            >
              {creating
                ? lang === 'id' ? 'Memproses Pembayaran...' : 'Processing Payment...'
                : lang === 'id' ? 'Bayar Sekarang' : 'Pay Now'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
