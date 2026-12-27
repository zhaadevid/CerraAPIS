import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  KeyRound,
  Image as ImageIcon,
  Menu,
  MessageSquareText,
  Wallet,
  X,
} from 'lucide-react';
import type { Language } from '../lib/types';
import { CERRA_LOGO_URL } from '../lib/assets';
import {
  CERRA_API_BASE_URL as BASE_URL,
  WHATSAPP_CHANNEL_URL,
  TELEGRAM_CHANNEL_URL,
} from '../lib/constants';

interface LandingPageProps {
  language: Language;
  isAuthenticated?: boolean;
  onEnterDashboard?: () => void;
  onEnterChat?: () => void;
  onEnterTopup?: () => void;
  onEnterModels?: () => void;
  onEnterDocs?: () => void;
  onOpenAuth: (mode: 'signup' | 'login') => void;
  onOpenLegal: (type: 'terms' | 'privacy') => void;
}


const EASE_OUT = [0.22, 1, 0.36, 1] as const;

const fadeUpHero = (delay = 0) => ({
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.22, delay: Math.min(delay, 0.08), ease: EASE_OUT },
});

const fadeUpSection = (delay = 0) => ({
  initial: { opacity: 0, y: 22 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.14 },
  transition: { duration: 0.48, delay, ease: EASE_OUT },
});

type CodeLang = 'curl' | 'js' | 'py';

const CODE_SNIPPETS: Record<CodeLang, string> = {
  curl: `curl ${BASE_URL}/chat/completions \\
  -H "Authorization: Bearer sk-crra-your_key" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "cerra-chat",
    "messages": [
      { "role": "user", "content": "Ringkas catatan rapat hari ini." }
    ]
  }'`,
  js: `const res = await fetch("${BASE_URL}/chat/completions", {
  method: "POST",
  headers: {
    Authorization: "Bearer sk-crra-your_key",
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    model: "cerra-chat",
    messages: [{ role: "user", content: "Ringkas catatan rapat hari ini." }],
  }),
});

const data = await res.json();
console.log(data.choices[0].message.content);`,
  py: `import requests

res = requests.post(
    "${BASE_URL}/chat/completions",
    headers={"Authorization": "Bearer sk-crra-your_key"},
    json={
        "model": "cerra-chat",
        "messages": [{"role": "user", "content": "Ringkas catatan rapat hari ini."}],
    },
)

print(res.json()["choices"][0]["message"]["content"])`,
};

const ENDPOINTS = [
  {
    method: 'GET',
    path: '/v1/models',
    descId: 'Daftar model aktif beserta ukuran konteks yang tersedia.',
    descEn: 'Fetch active models along with supported context limits.',
  },
  {
    method: 'POST',
    path: '/v1/chat/completions',
    descId: 'Kirim percakapan, kode, atau terima respons streaming SSE.',
    descEn: 'Run text completions, code tasks, or real-time SSE streams.',
  },
  {
    method: 'POST',
    path: '/v1/images/generations',
    descId: 'Hasilkan gambar langsung dari prompt deskriptif via REST.',
    descEn: 'Create images directly from descriptive text prompts.',
  },
];

const STEPS_ID = [
  {
    num: '01.',
    title: 'Buat API key baru',
    desc: 'Masuk ke dashboard lalu buat kunci akses sesuai kebutuhan proyek Anda tanpa verifikasi rumit.',
  },
  {
    num: '02.',
    title: 'Pasang Base URL',
    desc: 'Tempel https://api.cerrapi.web.id/v1 di SDK atau HTTP client yang sudah Anda pakai.',
  },
  {
    num: '03.',
    title: 'Jalankan & pantau saldo',
    desc: 'Kirim permintaan ke endpoint teks atau gambar dan lihat pemakaian token dalam Rupiah secara langsung.',
  },
];

const STEPS_EN = [
  {
    num: '01.',
    title: 'Generate an API key',
    desc: 'Sign in to your workspace and issue scoped keys for development or production apps.',
  },
  {
    num: '02.',
    title: 'Set the Base URL',
    desc: 'Drop https://api.cerrapi.web.id/v1 into any OpenAI-compatible client or HTTP library.',
  },
  {
    num: '03.',
    title: 'Ship and track usage',
    desc: 'Send chat or image requests and watch live token costs update directly in Rupiah.',
  },
];

interface LivePlatformStats {
  totalTokensStreamed: number;
  totalRequestsProcessed: number;
  totalUsers: number;
}

function AnimatedCounter({
  value,
  locale,
  accent = false,
}: {
  value: number;
  locale: string;
  accent?: boolean;
}) {
  const [display, setDisplay] = useState(value);
  const [pulseKey, setPulseKey] = useState(0);
  const prevRef = useRef(value);

  useEffect(() => {
    const from = prevRef.current;
    const to = Math.max(0, Math.round(value));
    if (from === to) return;

    prevRef.current = to;
    setPulseKey((k) => k + 1);

    const duration = 650;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(from + (to - from) * eased);
      setDisplay(current);
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setDisplay(to);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [value]);

  return (
    <motion.p
      key={pulseKey}
      initial={pulseKey > 0 ? { y: 6, opacity: 0.65, scale: 0.98 } : false}
      animate={{ y: 0, opacity: 1, scale: 1 }}
      transition={{ duration: 0.34, ease: EASE_OUT }}
      className={`font-mono text-2xl font-bold tabular-nums sm:text-3xl ${
        accent ? 'text-[#064734]' : 'text-[#0D1F18]'
      }`}
    >
      {display.toLocaleString(locale)}
    </motion.p>
  );
}

const FAQ_ID = [
  {
    q: 'Bagaimana cara mendapatkan kunci API pertama saya?',
    a: 'Buat akun gratis, buka halaman Kunci API dari dasbor, lalu buat kunci baru yang langsung siap dipakai.',
  },
  {
    q: 'Apakah ada biaya langganan bulanan?',
    a: 'Tidak ada. Biaya bulanan Rp.0 dan Anda cukup mengisi saldo mulai Rp.10.000 melalui QRIS ketika dibutuhkan.',
  },
  {
    q: 'Format request apa yang digunakan Cerra API?',
    a: 'Semua endpoint chat dan pembuatan gambar memakai struktur JSON REST standar sehingga cocok dengan cURL, fetch, atau library HTTP biasa.',
  },
];

const FAQ_EN = [
  {
    q: 'How do I create my first API key?',
    a: 'Create a free account, open API Keys in your dashboard, and generate a live key ready for immediate requests.',
  },
  {
    q: 'Is there a monthly subscription fee?',
    a: 'No. Monthly fee is Rp.0 and you can top up from Rp.10.000 via QRIS whenever you need balance.',
  },
  {
    q: 'What request format does Cerra API expect?',
    a: 'Every chat and image route uses standard JSON REST payloads compatible with cURL, fetch, and common HTTP SDKs.',
  },
];

export function LandingPage({
  language,
  isAuthenticated = false,
  onEnterDashboard,
  onOpenAuth,
  onOpenLegal,
}: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [codeLang, setCodeLang] = useState<CodeLang>('curl');
  const [copiedBase, setCopiedBase] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [liveStats, setLiveStats] = useState<LivePlatformStats>({
    totalTokensStreamed: 0,
    totalRequestsProcessed: 0,
    totalUsers: 0,
  });
  const prefersReducedMotion = useReducedMotion();
  const [heroShimmerActive, setHeroShimmerActive] = useState<boolean>(false);

  useEffect(() => {
    setHeroShimmerActive(Boolean(prefersReducedMotion));
  }, [language, prefersReducedMotion]);

  useEffect(() => {
    let active = true;
    const fetchLiveStats = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        const res = await fetch('/api/stats/live', {
          cache: 'no-store',
          signal: AbortSignal.timeout(4500),
        });
        if (!res.ok) return;
        const json = (await res.json()) as Partial<LivePlatformStats> & { ok?: boolean };
        if (!active || !json.ok) return;
        setLiveStats({
          totalTokensStreamed:
            typeof json.totalTokensStreamed === 'number' && Number.isFinite(json.totalTokensStreamed)
              ? Math.max(0, Math.round(json.totalTokensStreamed))
              : 0,
          totalRequestsProcessed:
            typeof json.totalRequestsProcessed === 'number' && Number.isFinite(json.totalRequestsProcessed)
              ? Math.max(0, Math.round(json.totalRequestsProcessed))
              : 0,
          totalUsers:
            typeof json.totalUsers === 'number' && Number.isFinite(json.totalUsers)
              ? Math.max(0, Math.round(json.totalUsers))
              : 0,
        });
      } catch {
        // Keep last verified real snapshot on transient network hiccup
      }
    };

    void fetchLiveStats();
    const timer = window.setInterval(() => void fetchLiveStats(), 15000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') void fetchLiveStats();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const isEn = language === 'en';
  const locale = isEn ? 'en-US' : 'id-ID';
  const steps = isEn ? STEPS_EN : STEPS_ID;
  const metrics = isEn
    ? [
        {
          value: liveStats.totalTokensStreamed,
          label: 'Total Tokens Streamed',
          accent: true,
        },
        {
          value: liveStats.totalRequestsProcessed,
          label: 'Requests Processed',
          accent: false,
        },
        {
          value: liveStats.totalUsers,
          label: 'Total Users',
          accent: false,
        },
      ]
    : [
        {
          value: liveStats.totalTokensStreamed,
          label: 'Total Token Dialirkan',
          accent: true,
        },
        {
          value: liveStats.totalRequestsProcessed,
          label: 'Permintaan Diproses',
          accent: false,
        },
        {
          value: liveStats.totalUsers,
          label: 'Total Pengguna',
          accent: false,
        },
      ];
  const faqs = isEn ? FAQ_EN : FAQ_ID;

  function copyBaseUrl() {
    navigator.clipboard?.writeText(BASE_URL).catch(() => {});
    setCopiedBase(true);
    window.setTimeout(() => setCopiedBase(false), 1800);
  }

  function copySnippet() {
    navigator.clipboard?.writeText(CODE_SNIPPETS[codeLang]).catch(() => {});
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  }

  return (
    <div className="min-h-screen bg-[#F7F7FF] text-[#0D1F18]">
      {/* Sticky Single-Row 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 h-16 border-b border-[#E2E4EC]/85 bg-[#F7F7FF]/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap transition-opacity hover:opacity-85"
          >
            <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg bg-black">
              <img src={CERRA_LOGO_URL} alt="Cerra API" className="h-full w-full object-cover" />
            </span>
            <span className="text-base font-bold tracking-tight text-[#064734]">
              Cerra API
            </span>
          </a>

          {/* Zone 2: Concise Single-Line Links */}
          <nav className="hidden items-center gap-7 text-sm font-medium text-[#52605A] md:flex">
            <a
              href="#cara-pakai"
              className="shrink-0 whitespace-nowrap transition-colors hover:text-[#064734]"
            >
              {isEn ? 'How it works' : 'Cara Pakai'}
            </a>
            <a
              href="#kapabilitas"
              className="shrink-0 whitespace-nowrap transition-colors hover:text-[#064734]"
            >
              {isEn ? 'Capabilities' : 'Fitur'}
            </a>
            <a
              href="#base-url"
              className="shrink-0 whitespace-nowrap transition-colors hover:text-[#064734]"
            >
              Base URL
            </a>
            <a
              href="#harga"
              className="shrink-0 whitespace-nowrap transition-colors hover:text-[#064734]"
            >
              {isEn ? 'Pricing' : 'Harga'}
            </a>
            <a
              href="#faq"
              className="shrink-0 whitespace-nowrap transition-colors hover:text-[#064734]"
            >
              FAQ
            </a>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() =>
                isAuthenticated && onEnterDashboard ? onEnterDashboard() : onOpenAuth('login')
              }
              className="hidden h-9 shrink-0 items-center whitespace-nowrap rounded-full bg-[#064734] px-5 text-xs font-semibold text-[#F7F7FF] transition-all duration-200 hover:bg-[#043627] active:scale-95 sm:inline-flex"
            >
              {isAuthenticated
                ? isEn
                  ? 'Dashboard'
                  : 'Dasbor'
                : isEn
                ? 'Sign In'
                : 'Masuk'}
            </button>

            <button
              type="button"
              aria-label={isEn ? 'Open menu' : 'Buka menu'}
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E4EC] bg-white text-[#0D1F18] transition-transform active:scale-95 md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: EASE_OUT }}
              className="border-b border-[#E2E4EC] bg-white px-4 py-4 md:hidden"
            >
              <nav className="flex flex-col gap-1 text-sm font-medium text-[#0D1F18]">
                {[
                  ['#cara-pakai', isEn ? 'How it works' : 'Cara Pakai'],
                  ['#kapabilitas', isEn ? 'Capabilities' : 'Fitur'],
                  ['#base-url', 'Base URL'],
                  ['#harga', isEn ? 'Pricing' : 'Harga'],
                  ['#faq', 'FAQ'],
                ].map(([href, label]) => (
                  <a
                    key={href}
                    href={href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl px-3 py-2.5 transition-colors hover:bg-[#E6F0EC] hover:text-[#064734]"
                  >
                    {label}
                  </a>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    if (isAuthenticated && onEnterDashboard) {
                      onEnterDashboard();
                    } else {
                      onOpenAuth('login');
                    }
                  }}
                  className="mt-2 flex h-11 w-full items-center justify-center rounded-full bg-[#064734] text-sm font-semibold text-[#F7F7FF] transition-transform active:scale-98"
                >
                  {isAuthenticated
                    ? isEn
                      ? 'Dashboard'
                      : 'Dasbor'
                    : isEn
                    ? 'Sign In'
                    : 'Masuk'}
                </button>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main id="top">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pt-12 pb-14 sm:px-6 sm:pt-16 lg:px-8 lg:pt-20 lg:pb-16">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              {(() => {
                const heroLines = isEn
                  ? [
                      ['All', 'AI', 'Models'],
                      ['In', 'One', 'API', 'Key'],
                    ]
                  : [
                      ['Kumpulan', 'Model', 'AI'],
                      ['Dalam', 'Satu', 'Kunci', 'API'],
                    ];
                const totalHeroWords = heroLines.reduce((sum, words) => sum + words.length, 0);
                let runningIdx = 0;
                return (
                  <h1
                    className="font-bold tracking-tight text-[#0D1F18]"
                    style={{
                      fontSize: 'clamp(2.25rem, 4.1vw, 3.45rem)',
                      lineHeight: 1.12,
                      textWrap: 'balance',
                    }}
                  >
                    {heroLines.map((lineWords, lineIdx) => (
                      <span
                        key={`${language}-line-${lineIdx}`}
                        className="block"
                      >
                        {lineWords.map((word, wordIdx) => {
                          const currentIdx = runningIdx++;
                          const isLastWord = currentIdx === totalHeroWords - 1;
                          return (
                            <motion.span
                              key={`${language}-${lineIdx}-${wordIdx}-${word}`}
                              initial={
                                prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }
                              }
                              animate={{ opacity: 1, y: 0 }}
                              transition={
                                prefersReducedMotion
                                  ? { duration: 0 }
                                  : {
                                      duration: 0.48,
                                      delay: 0.05 + currentIdx * 0.08,
                                      ease: EASE_OUT,
                                    }
                              }
                              onAnimationComplete={() => {
                                if (isLastWord) {
                                  setHeroShimmerActive(true);
                                }
                              }}
                              className={`inline-block pb-[0.06em] align-bottom ${
                                wordIdx < lineWords.length - 1 ? 'mr-[0.26em]' : ''
                              } ${heroShimmerActive && !prefersReducedMotion ? 'cerra-hero-shimmer-text' : ''}`}
                            >
                              {word}
                            </motion.span>
                          );
                        })}
                      </span>
                    ))}
                  </h1>
                );
              })()}

              <motion.p
                {...fadeUpHero(0.11)}
                className="mt-4 max-w-lg text-base leading-relaxed text-[#52605A]"
              >
                {isEn
                  ? 'Point your app to api.cerrapi.web.id/v1 once. Switch between chat, reasoning, image, and voice models just by changing the model name—never change your base URL or endpoint.'
                  : 'Arahkan aplikasi ke api.cerrapi.web.id/v1 sekali saja. Ganti model chat, penalaran, gambar, atau suara cukup ubah nama model tanpa perlu ganti base URL atau endpoint.'}
              </motion.p>

              <motion.div
                {...fadeUpHero(0.18)}
                className="mt-7 flex flex-wrap items-center gap-5"
              >
                <button
                  type="button"
                  onClick={() =>
                    isAuthenticated && onEnterDashboard
                      ? onEnterDashboard()
                      : onOpenAuth('signup')
                  }
                  className="group inline-flex h-11 items-center gap-2 rounded-full bg-[#064734] px-6 text-sm font-semibold text-[#F7F7FF] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#043627] hover:shadow-[0_10px_24px_-12px_rgba(6,71,52,0.55)] active:scale-95"
                >
                  <span>
                    {isAuthenticated
                      ? isEn
                        ? 'Open Dashboard'
                        : 'Buka Dasbor'
                      : isEn
                      ? 'Create Account'
                      : 'Mulai Sekarang'}
                  </span>
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </button>
                <a
                  href="#base-url"
                  className="text-sm font-semibold text-[#064734] underline decoration-[#064734]/35 underline-offset-4 transition-colors hover:decoration-[#064734]"
                >
                  {isEn ? 'Inspect Base URL' : 'Lihat Contoh Kode'}
                </a>
              </motion.div>
            </div>

            {/* Base URL Card with Emerald Green Shimmer Background */}
            <motion.div {...fadeUpHero(0.14)} className="lg:col-span-6">
              <div className="cerra-green-shimmer-card group relative h-full min-h-[260px] overflow-hidden rounded-3xl border border-[#147A5B]/55 shadow-[0_20px_50px_-24px_rgba(6,71,52,0.55)] sm:min-h-[340px]">
                {/* Smooth animated shimmer sweep */}
                <div
                  aria-hidden="true"
                  className="cerra-green-shimmer-sweep pointer-events-none absolute inset-y-0 -left-1/4 w-3/4 will-change-transform"
                />
                {/* Soft bottom contrast scrim */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#022017]/55 via-transparent to-transparent"
                />

                <div className="relative z-10 flex h-full flex-col justify-between p-5 sm:p-7">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-medium text-white/90">
                      cerrapi.web.id
                    </span>
                    <span className="font-mono text-xs text-white/85">
                      JSON · SSE
                    </span>
                  </div>

                  <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-16">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-white/75">Base URL</p>
                      <p className="mt-1 truncate font-mono text-base font-semibold text-white sm:text-lg">
                        {BASE_URL}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={copyBaseUrl}
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-white/20 bg-white/12 px-4 text-xs font-semibold text-white backdrop-blur-md transition-all duration-200 hover:border-white/40 hover:bg-white/22 active:scale-95"
                    >
                      {copiedBase ? (
                        <Check className="h-3.5 w-3.5 text-[#6EE7B7]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {copiedBase ? (isEn ? 'Copied' : 'Tersalin') : isEn ? 'Copy' : 'Salin'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* 3-column Real-Time Platform Stat Cards */}
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {metrics.map((m, idx) => (
              <motion.div
                key={m.label}
                {...fadeUpHero(0.2 + idx * 0.05)}
                className="rounded-2xl border border-[#E2E4EC] bg-white p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#064734]/30 hover:shadow-[0_10px_28px_-18px_rgba(6,71,52,0.35)]"
              >
                <AnimatedCounter value={m.value} locale={locale} accent={m.accent} />
                <p className="mt-1.5 text-xs font-medium text-[#52605A]">{m.label}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Cara Penggunaan (Structured Step Cards) */}
        <section id="cara-pakai" className="scroll-mt-20 border-t border-[#E2E4EC] bg-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <motion.div {...fadeUpSection(0)} className="max-w-xl">
              <p className="text-xs font-semibold text-[#064734]">
                {isEn ? 'How it works' : 'Cara Penggunaan'}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0D1F18] sm:text-3xl">
                {isEn
                  ? 'From sign up to first response in minutes.'
                  : 'Dari buat akun ke respons pertama dalam hitungan menit.'}
              </h2>
            </motion.div>

            <div className="mt-9 grid grid-cols-1 gap-5 md:grid-cols-3">
              {steps.map((step, idx) => (
                <motion.div
                  key={step.num}
                  {...fadeUpSection(0.06 + idx * 0.07)}
                  className="rounded-2xl border border-[#E2E4EC] bg-[#F7F7FF]/60 p-6 transition-all duration-200 hover:-translate-y-1 hover:border-[#064734]/35 hover:bg-white hover:shadow-[0_14px_30px_-20px_rgba(6,71,52,0.35)]"
                >
                  <p className="font-mono text-sm font-bold text-[#064734]">{step.num}</p>
                  <h3 className="mt-3 text-base font-semibold text-[#0D1F18]">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#52605A]">{step.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Asymmetric Capability Cards */}
        <section id="kapabilitas" className="scroll-mt-20 border-t border-[#E2E4EC] py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <motion.div {...fadeUpSection(0)} className="max-w-xl">
              <p className="text-xs font-semibold text-[#064734]">
                {isEn ? 'Built for daily shipping' : 'Dirancang untuk produksi'}
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0D1F18] sm:text-3xl">
                {isEn
                  ? 'Everything you need behind one gateway.'
                  : 'Semua jalur kerja AI dalam satu panel yang rapi.'}
              </h2>
            </motion.div>

            <div className="mt-9 grid grid-cols-1 gap-5 lg:grid-cols-12">
              <motion.div
                {...fadeUpSection(0.05)}
                className="flex flex-col justify-between rounded-3xl border border-[#E2E4EC] bg-white p-7 transition-all duration-200 hover:-translate-y-1 hover:border-[#064734]/35 hover:shadow-[0_16px_36px_-22px_rgba(6,71,52,0.35)] lg:col-span-7"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E6F0EC] text-[#064734]">
                  <MessageSquareText className="h-5 w-5" />
                </div>
                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-[#0D1F18]">
                    {isEn
                      ? 'Chat Completions & Real-Time SSE Streaming'
                      : 'Chat Completions & Streaming SSE Langsung'}
                  </h3>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#52605A]">
                    {isEn
                      ? 'Stream token-by-token responses with standard Bearer authorization, temperature control, and clean error reporting across 58+ live models.'
                      : 'Kirim permintaan percakapan, ringkasan, hingga generasi kode dengan respon bertahap Server-Sent Events tanpa perlu menulis adaptor baru.'}
                  </p>
                </div>
              </motion.div>

              <motion.div
                {...fadeUpSection(0.1)}
                className="flex flex-col justify-between rounded-3xl border border-[#E2E4EC] bg-white p-7 transition-all duration-200 hover:-translate-y-1 hover:border-[#064734]/35 hover:shadow-[0_16px_36px_-22px_rgba(6,71,52,0.35)] lg:col-span-5"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E6F0EC] text-[#064734]">
                  <ImageIcon className="h-5 w-5" />
                </div>
                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-[#0D1F18]">
                    {isEn ? 'Text-to-Image Endpoint' : 'Pembuat Gambar via REST'}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#52605A]">
                    {isEn
                      ? 'Call POST /v1/images/generations or test prompts directly inside the Cerra AI workspace.'
                      : 'Panggil POST /v1/images/generations dari backend Anda atau uji hasil gambar langsung lewat ruang Cerra AI.'}
                  </p>
                </div>
              </motion.div>

              <motion.div
                {...fadeUpSection(0.14)}
                className="flex flex-col justify-between rounded-3xl border border-[#E2E4EC] bg-white p-7 transition-all duration-200 hover:-translate-y-1 hover:border-[#064734]/35 hover:shadow-[0_16px_36px_-22px_rgba(6,71,52,0.35)] lg:col-span-5"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E6F0EC] text-[#064734]">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-[#0D1F18]">
                    {isEn ? 'Dedicated API Key Controls' : 'Manajemen API Key Terpisah'}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#52605A]">
                    {isEn
                      ? 'Create, rotate, or revoke keys anytime so staging and production workloads stay isolated.'
                      : 'Buat dan cabut kunci akses kapan saja agar lingkungan uji coba dan aplikasi produksi tetap terpisah.'}
                  </p>
                </div>
              </motion.div>

              <motion.div
                {...fadeUpSection(0.18)}
                className="flex flex-col justify-between rounded-3xl border border-[#E2E4EC] bg-white p-7 transition-all duration-200 hover:-translate-y-1 hover:border-[#064734]/35 hover:shadow-[0_16px_36px_-22px_rgba(6,71,52,0.35)] lg:col-span-7"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E6F0EC] text-[#064734]">
                  <Wallet className="h-5 w-5" />
                </div>
                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-[#0D1F18]">
                    {isEn
                      ? 'Rupiah Billing & Instant QRIS Topup'
                      : 'Saldo Rupiah & Pantauan Token Nyata'}
                  </h3>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#52605A]">
                    {isEn
                      ? 'Every request deducts real token cost straight from your Rupiah balance, with daily spend tracking on the dashboard.'
                      : 'Setiap pemakaian token dihitung nyata dalam Rupiah lengkap dengan grafik harian serta riwayat deposit QRIS yang langsung masuk.'}
                  </p>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Base URL & Contoh Kode */}
        <section id="base-url" className="scroll-mt-20 border-t border-[#E2E4EC] bg-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
              <motion.div {...fadeUpSection(0)} className="lg:col-span-5">
                <p className="text-xs font-semibold text-[#064734]">Base URL & Endpoint</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0D1F18] sm:text-3xl">
                  {isEn
                    ? 'Connect in three standard routes.'
                    : 'Hubungkan aplikasi dengan tiga endpoint inti.'}
                </h2>

                <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-[#E2E4EC] bg-[#F7F7FF] px-4 py-3.5 transition-colors hover:border-[#064734]/40">
                  <code className="truncate font-mono text-xs font-semibold text-[#064734] sm:text-sm">
                    {BASE_URL}
                  </code>
                  <button
                    type="button"
                    onClick={copyBaseUrl}
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#064734] hover:underline"
                  >
                    {copiedBase ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedBase ? (isEn ? 'Copied' : 'Tersalin') : isEn ? 'Copy' : 'Salin'}</span>
                  </button>
                </div>

                <div className="mt-5 space-y-3">
                  {ENDPOINTS.map((ep, idx) => (
                    <motion.div
                      key={ep.path}
                      {...fadeUpSection(0.05 + idx * 0.05)}
                      className="rounded-2xl border border-[#E2E4EC] bg-[#F7F7FF]/55 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#064734]/35 hover:bg-white"
                    >
                      <div className="flex items-center gap-2.5 font-mono text-xs">
                        <span className="font-bold text-[#064734]">{ep.method}</span>
                        <span className="font-medium text-[#0D1F18]">{ep.path}</span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#52605A]">
                        {isEn ? ep.descEn : ep.descId}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </motion.div>

              <motion.div {...fadeUpSection(0.1)} className="lg:col-span-7">
                <div className="overflow-hidden rounded-3xl border border-[#143026] bg-[#081A14] text-[#E6F2EC] shadow-[0_20px_50px_-24px_rgba(6,71,52,0.5)]">
                  <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                    <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1">
                      {([
                        ['curl', 'cURL'],
                        ['js', 'JavaScript'],
                        ['py', 'Python'],
                      ] as const).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setCodeLang(key)}
                          className={`rounded-md px-3 py-1 text-xs font-medium transition-all duration-150 ${
                            codeLang === key
                              ? 'bg-[#064734] text-white'
                              : 'text-[#9DBCB0] hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={copySnippet}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-[#B8D5C9] transition-colors hover:bg-white/10 hover:text-white active:scale-95"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-300" />
                          <span>{isEn ? 'Copied' : 'Tersalin'}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>{isEn ? 'Copy' : 'Salin'}</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="overflow-x-auto p-5 font-mono text-xs leading-relaxed text-[#E6F2EC] sm:text-[13px]">
                    <code>{CODE_SNIPPETS[codeLang]}</code>
                  </pre>
                </div>
                <p className="mt-3 text-xs text-[#52605A]">
                  {isEn
                    ? 'Replace "cerra-chat" with any active model ID returned by GET /v1/models.'
                    : 'Ganti "cerra-chat" dengan ID model aktif dari endpoint GET /v1/models.'}
                </p>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Harga Ringkas (Card Container) */}
        <section id="harga" className="scroll-mt-20 border-t border-[#E2E4EC] py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <motion.div
              {...fadeUpSection(0.04)}
              className="rounded-3xl border border-[#E2E4EC] bg-white p-7 sm:p-10"
            >
              <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
                <div className="md:col-span-7">
                  <p className="text-xs font-semibold text-[#064734]">
                    {isEn ? 'Pricing' : 'Biaya Pemakaian'}
                  </p>
                  <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0D1F18] sm:text-3xl">
                    {isEn
                      ? 'Top up what you need, keep every Rupiah visible.'
                      : 'Isi saldo seperlunya, pantau pengeluaran tiap request.'}
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#52605A]">
                    {isEn
                      ? 'Zero monthly commitment. Top up with QRIS starting from Rp.10.000 (Rp.1.000 admin fee) and monitor remaining balance in real time.'
                      : 'Tanpa tagihan bulanan atau paket terkunci. Isi saldo QRIS mulai Rp.10.000 (biaya admin Rp.1.000) dan lihat estimasi sisa token langsung dari dompet Anda.'}
                  </p>
                </div>

                <div className="flex flex-col gap-4 rounded-2xl border border-[#E2E4EC] bg-[#F7F7FF] p-6 md:col-span-5">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-sm text-[#52605A]">
                      {isEn ? 'Monthly fee' : 'Biaya langganan'}
                    </span>
                    <span className="font-mono text-xl font-bold tabular-nums text-[#064734]">
                      Rp.0
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 border-t border-[#E2E4EC] pt-3">
                    <span className="text-sm text-[#52605A]">
                      {isEn ? 'Min. QRIS topup' : 'Minimal topup QRIS'}
                    </span>
                    <span className="font-mono text-xl font-bold tabular-nums text-[#0D1F18]">
                      Rp.10.000
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      isAuthenticated && onEnterDashboard
                        ? onEnterDashboard()
                        : onOpenAuth('signup')
                    }
                    className="group mt-1 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#064734] px-6 text-sm font-semibold text-[#F7F7FF] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#043627] active:scale-95"
                  >
                    <span>
                      {isAuthenticated
                        ? isEn
                          ? 'Open Dashboard'
                          : 'Buka Dasbor'
                        : isEn
                        ? 'Create Free Account'
                        : 'Daftar Sekarang'}
                    </span>
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* FAQ Singkat (Accordion Cards) */}
        <section id="faq" className="scroll-mt-20 border-t border-[#E2E4EC] bg-white py-16">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <motion.div {...fadeUpSection(0)} className="text-center">
              <p className="text-xs font-semibold text-[#064734]">FAQ</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#0D1F18] sm:text-3xl">
                {isEn ? 'Common questions.' : 'Pertanyaan yang sering diajukan.'}
              </h2>
            </motion.div>

            <div className="mt-8 space-y-3">
              {faqs.map((item, idx) => {
                const open = openFaq === idx;
                return (
                  <motion.div
                    key={idx}
                    {...fadeUpSection(0.05 + idx * 0.05)}
                    className={`rounded-2xl border transition-colors duration-200 ${
                      open
                        ? 'border-[#064734]/35 bg-[#F7F7FF]/75'
                        : 'border-[#E2E4EC] bg-white hover:border-[#064734]/25'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                    >
                      <span className="text-sm font-semibold text-[#0D1F18]">{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#52605A] transition-transform duration-200 ${
                          open ? 'rotate-180 text-[#064734]' : ''
                        }`}
                      />
                    </button>
                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.22, ease: EASE_OUT }}
                          className="overflow-hidden"
                        >
                          <p className="px-5 pb-4 text-sm leading-relaxed text-[#52605A]">
                            {item.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E2E4EC] bg-[#F7F7FF] py-10">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-lg bg-black">
              <img src={CERRA_LOGO_URL} alt="Cerra API" className="h-full w-full object-cover" />
            </span>
            <span className="text-sm font-bold text-[#064734]">Cerra API</span>
            <span className="text-xs text-[#52605A]">· cerrapi.web.id</span>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-[#52605A]">
            <a
              href={WHATSAPP_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 transition-colors hover:text-[#064734]"
            >
              <span>WhatsApp</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <a
              href={TELEGRAM_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 transition-colors hover:text-[#064734]"
            >
              <span>Telegram</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <a
              href="/terms"
              onClick={(e) => {
                e.preventDefault();
                onOpenLegal('terms');
              }}
              className="transition-colors hover:text-[#064734]"
            >
              {isEn ? 'Terms' : 'Ketentuan'}
            </a>
            <a
              href="/privacy"
              onClick={(e) => {
                e.preventDefault();
                onOpenLegal('privacy');
              }}
              className="transition-colors hover:text-[#064734]"
            >
              {isEn ? 'Privacy' : 'Privasi'}
            </a>
            <button
              type="button"
              onClick={() =>
                isAuthenticated && onEnterDashboard ? onEnterDashboard() : onOpenAuth('login')
              }
              className="font-semibold text-[#064734] hover:underline"
            >
              {isAuthenticated
                ? isEn
                  ? 'Dashboard'
                  : 'Dasbor'
                : isEn
                ? 'Sign In'
                : 'Masuk'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
