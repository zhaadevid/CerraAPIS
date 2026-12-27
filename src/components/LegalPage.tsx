import { useEffect } from 'react';
import { ArrowLeft, FileText, Shield } from 'lucide-react';
import type { Language } from '../lib/types';
import { CERRA_LOGO_URL } from '../lib/assets';
import { WHATSAPP_CHANNEL_URL, TELEGRAM_CHANNEL_URL } from '../lib/constants';

export type LegalPageType = 'terms' | 'privacy';

interface LegalPageProps {
  type: LegalPageType;
  language: Language;
  onBack: () => void;
}


export function LegalPage({ type, language, onBack }: LegalPageProps) {
  const isTerms = type === 'terms';
  const isEn = language === 'en';

  useEffect(() => {
    const prevTitle = document.title;
    document.title = isTerms
      ? isEn
        ? 'Terms of Service — Cerra API'
        : 'Ketentuan Layanan — Cerra API'
      : isEn
      ? 'Privacy Policy — Cerra API'
      : 'Kebijakan Privasi — Cerra API';

    const robotsMeta = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    const prevRobots = robotsMeta?.getAttribute('content') ?? null;
    if (robotsMeta) {
      robotsMeta.setAttribute('content', 'noindex, follow');
    }

    return () => {
      document.title = prevTitle;
      if (robotsMeta && prevRobots !== null) {
        robotsMeta.setAttribute('content', prevRobots);
      }
    };
  }, [isTerms, isEn]);

  const sections = isTerms
    ? isEn
      ? [
          {
            id: 'acceptance',
            title: '1. Acceptance of Terms',
            body: [
              'By accessing cerrapi.web.id, signing in with Google or email, generating API keys, using Cerra AI, or sending requests to https://api.cerrapi.web.id/v1, you agree to be bound by these Terms of Service.',
              'If you use Cerra API on behalf of a company or engineering team, you confirm that you have authority to bind that organization to these terms.',
            ],
          },
          {
            id: 'services',
            title: '2. AI Gateway & Workspace Capabilities',
            body: [
              'Cerra API provides a unified OpenAI-compatible REST gateway (/v1/models, /v1/chat/completions with SSE streaming, and /v1/images/generations) alongside the Cerra AI web workspace supporting text chat, web search citations, image generation, video generation, text-to-speech, audio transcription, music generation, and user-managed AI memories.',
              'Supported model IDs, context windows, latency, and scheduled maintenance states may change dynamically depending on upstream inference availability.',
            ],
          },
          {
            id: 'quota-billing',
            title: '3. Free Quotas, Telegram Bonus & QRIS Billing',
            body: [
              'Cerra API has no monthly subscription fee (Rp 0/month). Standard accounts receive 500,000 free tokens that reset automatically every 12 hours.',
              'Accounts that complete one-time Telegram bot verification upgrade their recurring free quota to 1,000,000 tokens every 12 hours and receive a one-time 20,000,000 Bonus Token balance. Bonus tokens are consumed first; once exhausted, usage falls back to your 12-hour free quota and Pay-As-You-Go IDR balance. Each Cerra account and each Telegram account may only verify once.',
              'Pay-As-You-Go wallet top-ups via QRIS range from Rp 10,000 to Rp 1,000,000 per transaction plus a Rp 1,000 administrative fee. Server-validated promo codes apply only while active, within their configured validity period, and within usage limits, and cannot be redeemed for cash.',
            ],
          },
          {
            id: 'api-keys',
            title: '4. API Keys & Acceptable Use',
            body: [
              'Secret API keys (sk-crra-...) are shown once upon creation and verified via SHA-256 hashes on the server. You are solely responsible for safeguarding keys, setting optional rate limits or expiration dates, and revoking compromised keys immediately.',
              'You may not use Cerra API for illegal activities, malware generation, credential harvesting, automated spam, denial-of-service traffic, bypassing free quota controls via duplicate accounts, or abusive scraping.',
            ],
          },
          {
            id: 'availability',
            title: '5. Availability & Maintenance',
            body: [
              'We aim to keep gateway routing and real-time token metering highly reliable, with clear status codes returned directly to your application. Uninterrupted uptime is not guaranteed during upstream outages, network disruptions, or infrastructure maintenance.',
            ],
          },
          {
            id: 'termination',
            title: '6. Suspension & Termination',
            body: [
              'Cerra API reserves the right to suspend or revoke accounts, promo privileges, or API keys involved in abuse, fraudulent QRIS activity, quota manipulation, or violations of these Terms.',
            ],
          },
          {
            id: 'liability',
            title: '7. AI Output Disclaimer & Liability',
            body: [
              'Outputs produced by language, vision, audio, or video models may contain factual errors or artifacts. You must verify all AI outputs before relying on them in production systems, medical, legal, or financial decisions. To the extent permitted by law, Cerra API is not liable for indirect or consequential damages.',
            ],
          },
        ]
      : [
          {
            id: 'penerimaan',
            title: '1. Penerimaan Ketentuan',
            body: [
              'Dengan mengakses cerrapi.web.id, masuk menggunakan akun Google atau email, membuat API Key, menggunakan Cerra AI, atau mengirim permintaan ke https://api.cerrapi.web.id/v1, Anda menyetujui seluruh Ketentuan Layanan ini.',
              'Jika Anda menggunakan Cerra API atas nama tim atau perusahaan, Anda menyatakan berwenang mewakili entitas tersebut.',
            ],
          },
          {
            id: 'layanan',
            title: '2. Ruang Lingkup Layanan & Fitur AI',
            body: [
              'Cerra API menyediakan gateway REST kompatibel OpenAI (/v1/models, /v1/chat/completions dengan streaming SSE, dan /v1/images/generations) serta ruang kerja web Cerra AI yang mencakup obrolan teks, sitasi pencarian web, generasi gambar, generasi video, text-to-speech, transkripsi audio, pembuatan musik, dan AI Memory.',
              'Daftar model aktif, kapasitas konteks, dan status pemeliharaan dapat berubah sewaktu-waktu mengikuti ketersediaan penyedia inferensi terkait.',
            ],
          },
          {
            id: 'kuota-billing',
            title: '3. Kuota Gratis, Bonus Telegram & Pembayaran QRIS',
            body: [
              'Cerra API menerapkan skema Pay-As-You-Go tanpa biaya langganan bulanan (Rp 0/bulan). Akun standar memperoleh kuota 500.000 token gratis yang direset otomatis setiap 12 jam.',
              'Akun yang menyelesaikan verifikasi bot Telegram satu kali otomatis mendapatkan peningkatan kuota menjadi 1.000.000 token gratis setiap 12 jam serta Bonus Token sebesar 20.000.000 token. Sistem memotong Bonus Token terlebih dahulu sebelum kuota 12 jam dan saldo Rupiah. Satu akun Cerra dan satu akun Telegram hanya dapat diverifikasi satu kali.',
              'Isi ulang saldo melalui QRIS tersedia mulai Rp 10.000 hingga Rp 1.000.000 per transaksi dengan biaya admin Rp 1.000. Kode promo diverifikasi langsung di server sesuai status aktif, masa berlaku, dan batas kuota penggunaan, serta tidak dapat diuangkan.',
            ],
          },
          {
            id: 'api-key',
            title: '4. Keamanan API Key & Penggunaan yang Dilarang',
            body: [
              'Kunci API (sk-crra-...) hanya ditampilkan penuh satu kali saat dibuat dan disimpan sebagai hash SHA-256 di server. Anda wajib menjaga kerahasiaan kunci, mengatur batas RPM atau masa berlaku bila diperlukan, dan segera mencabut kunci yang terindikasi bocor.',
              'Pengguna dilarang memanfaatkan Cerra API untuk aktivitas melanggar hukum, pembuatan malware, spam otomatis, serangan DoS, manipulasi kuota gratis dengan akun ganda, maupun penyalahgunaan infrastruktur.',
            ],
          },
          {
            id: 'ketersediaan',
            title: '5. Ketersediaan Layanan & Pemeliharaan',
            body: [
              'Kami menjaga kestabilan routing gateway dan pencatatan token real-time dengan respons error terstandar. Namun ketersediaan penuh 100% tidak dijamin selama masa pemeliharaan atau gangguan pada penyedia model eksternal.',
            ],
          },
          {
            id: 'penangguhan',
            title: '6. Penangguhan & Penghentian Akses',
            body: [
              'Cerra API berhak menangguhkan atau menonaktifkan akun, API Key, maupun hak kuota bonus apabila ditemukan pelanggaran ketentuan, penyalahgunaan kode promo, atau indikasi transaksi tidak sah.',
            ],
          },
          {
            id: 'tanggung-jawab',
            title: '7. Batasan Tanggung Jawab Keluaran AI',
            body: [
              'Keluaran dari model AI teks, gambar, audio, maupun video bersifat probabilistik dan dapat mengandung ketidakakuratan. Anda bertanggung jawab penuh memvalidasi hasil sebelum dipakai pada sistem produksi, hukum, medis, atau keuangan. Sepanjang diizinkan hukum yang berlaku, Cerra API tidak bertanggung jawab atas kerugian tidak langsung.',
            ],
          },
        ]
    : isEn
    ? [
        {
          id: 'overview',
          title: '1. Scope of Policy',
          body: [
            'This Privacy Policy explains what information Cerra API (cerrapi.web.id and api.cerrapi.web.id/v1) collects, processes, and protects when you authenticate, use Cerra AI multimodal tools, manage API keys, verify Telegram, or top up via QRIS.',
          ],
        },
        {
          id: 'data-collected',
          title: '2. Information We Collect',
          body: [
            'Account & Identity Data: Name, username, email address, Google profile avatar (when signing in via Clerk Google OAuth) or salted scrypt password hashes, plus signed HttpOnly session cookies.',
            'Wallet, QRIS & Telegram Verification: Rupiah balance, spend totals, deposit references, applied promo codes, and Telegram user ID/username strictly to prevent duplicate 20M bonus claims.',
            'Gateway Telemetry & API Keys: Selected model IDs, input/output token counts, IDR costs, timestamps, API key prefixes, and SHA-256 hashes (raw secret keys are never retained in plaintext).',
            'Prompts, Attachments & AI Memories: Text prompts, uploaded files/images/audio submitted to Cerra AI, temporary generated media blobs (auto-expiring after ~45 minutes), and AI memory notes you explicitly save.',
          ],
        },
        {
          id: 'how-used',
          title: '3. How Information Is Used',
          body: [
            'Collected data is used exclusively to authenticate sessions, route AI inference requests, calculate free/bonus/IDR token deductions accurately, enforce API rate limits and expiry, monitor system health, and prevent abuse.',
            'Cerra API does not sell or rent personal data or prompt contents to advertisers.',
          ],
        },
        {
          id: 'storage-security',
          title: '4. Server Storage & Security Controls',
          body: [
            'Core user profiles, interface preferences, conversation histories, AI memories, wallets, promos, Telegram verification, deposits, active sessions, and usage logs are stored server-side (Supabase PostgreSQL with Row-Level Security restricted to backend service access, or protected server-side storage).',
            'Your browser only retains essential signed HttpOnly session and preference cookies for seamless reloads across devices. Passwords are protected with per-user random salt scrypt hashing, and API keys are hashed with SHA-256.',
          ],
        },
        {
          id: 'processors',
          title: '5. Upstream AI & Payment Processors',
          body: [
            'Prompts and media sent to chosen AI models are transmitted over HTTPS to the corresponding model providers solely to fulfill your request. QRIS top-up requests transmit only invoice amounts and descriptions needed to issue and verify payment status.',
          ],
        },
        {
          id: 'rights',
          title: '6. User Controls & Data Rights',
          body: [
            'You can delete Cerra AI conversations, remove saved AI memories, revoke or delete API keys, or sign out of sessions directly inside the app. For data inquiries or deletion requests, contact us via the official channels below.',
          ],
        },
      ]
    : [
        {
          id: 'ringkasan',
          title: '1. Cakupan Kebijakan Privasi',
          body: [
            'Kebijakan Privasi ini menjelaskan bagaimana Cerra API (cerrapi.web.id dan api.cerrapi.web.id/v1) mengumpulkan, menggunakan, menyimpan, dan melindungi data saat Anda masuk akun, memakai fitur Cerra AI, mengelola API Key, memverifikasi Telegram, atau melakukan topup QRIS.',
          ],
        },
        {
          id: 'data',
          title: '2. Data yang Kami Kumpulkan',
          body: [
            'Data Akun & Autentikasi: Nama, username, alamat email, foto profil Google (jika masuk lewat Google/Clerk) atau hash kata sandi scrypt beserta cookie sesi HttpOnly bertanda tangan server.',
            'Data Dompet, QRIS & Verifikasi Telegram: Saldo Rupiah, total pengeluaran, referensi transaksi QRIS, kode promo yang dipakai, serta ID/username Telegram khusus untuk mencegah klaim bonus 20 juta token berulang.',
            'Telemetri Gateway & API Key: ID model yang dipanggil, jumlah token input/output, biaya IDR, waktu permintaan, prefix API Key, dan hash SHA-256 (kunci rahasia penuh tidak pernah disimpan ulang dalam teks biasa).',
            'Prompt, Lampiran & AI Memory: Teks, gambar, file kode/dokumen, audio yang dikirim ke Cerra AI, media hasil generate sementara (kedaluwarsa otomatis ±45 menit di memori server), serta catatan AI Memory yang Anda simpan.',
          ],
        },
        {
          id: 'tujuan',
          title: '3. Tujuan Penggunaan Data',
          body: [
            'Data dipakai untuk autentikasi sesi, meneruskan permintaan AI ke model pilihan Anda, menghitung pemotongan Bonus Token, kuota gratis 12 jam, dan saldo IDR secara akurat, menegakkan rate limit API Key, memantau kestabilan layanan, serta mencegah penyalahgunaan.',
            'Cerra API tidak menjual data pribadi maupun isi percakapan pengguna kepada pihak ketiga atau pengiklan.',
          ],
        },
        {
          id: 'penyimpanan-keamanan',
          title: '4. Penyimpanan Server & Perlindungan Keamanan',
          body: [
            'Profil akun, preferensi bahasa/tema, riwayat obrolan, AI Memory, dompet, deposit, verifikasi Telegram, sesi aktif, kode promo, dan log penggunaan disimpan sepenuhnya di sisi server (Supabase PostgreSQL dengan Row-Level Security tertutup dari akses browser langsung atau penyimpanan server terproteksi).',
            'Peramban hanya menyimpan cookie sesi HttpOnly dan preferensi bertanda tangan server agar sinkron saat muat ulang. Kata sandi dilindungi scrypt dengan salt acak dan API Key disimpan dalam bentuk hash SHA-256.',
          ],
        },
        {
          id: 'pihak-ketiga',
          title: '5. Pemroses Model AI & Pembayaran',
          body: [
            'Prompt dan lampiran yang Anda kirimkan diteruskan melalui koneksi HTTPS ke penyedia model AI terkait semata-mata untuk memproses respons yang diminta. Proses QRIS hanya mengirimkan nominal tagihan dan keterangan transaksi untuk pengecekan status bayar.',
          ],
        },
        {
          id: 'kendali',
          title: '6. Kendali & Hak Pengguna',
          body: [
            'Anda dapat menghapus riwayat obrolan Cerra AI, menghapus catatan AI Memory, menonaktifkan atau menghapus API Key, maupun keluar dari sesi kapan saja. Untuk permintaan terkait penghapusan data akun, hubungi kami melalui kanal resmi di bawah ini.',
          ],
        },
      ];

  return (
    <div className="min-h-screen bg-[#F7F7FF] text-[#0D1F18]">
      <header className="sticky top-0 z-30 border-b border-[#E2E4EC] bg-[#F7F7FF]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onBack}
            className="cerra-back-btn inline-flex h-9 items-center gap-2 rounded-full border border-[#E2E4EC] bg-white px-4 text-xs font-medium text-[#0D1F18] whitespace-nowrap shrink-0 hover:border-[#064734]/40 hover:text-[#064734]"
          >
            <ArrowLeft className="cerra-back-icon h-4 w-4" />
            <span>{isEn ? 'Back to Home' : 'Kembali ke Beranda'}</span>
          </button>

          <div className="flex items-center gap-2 text-xs font-semibold text-[#064734]">
            {isTerms ? (
              <FileText className="h-4 w-4" />
            ) : (
              <Shield className="h-4 w-4" />
            )}
            <span>
              {isTerms
                ? isEn
                  ? 'Terms of Service'
                  : 'Ketentuan Layanan'
                : isEn
                ? 'Privacy Policy'
                : 'Kebijakan Privasi'}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[240px_1fr]">
          <aside className="hidden lg:block">
            <div className="sticky top-28 space-y-2">
              <p className="text-xs font-semibold text-[#52605A]">
                {isEn ? 'On this page' : 'Daftar Isi'}
              </p>
              <nav className="space-y-1.5 pt-1">
                {sections.map((sec) => (
                  <a
                    key={sec.id}
                    href={`#${sec.id}`}
                    className="block py-1 text-xs leading-snug text-[#52605A] transition-colors hover:text-[#064734]"
                  >
                    {sec.title}
                  </a>
                ))}
              </nav>
            </div>
          </aside>

          <article className="min-w-0">
            <p className="text-xs font-medium text-[#52605A]">
              Cerra API · cerrapi.web.id ·{' '}
              {isEn ? 'Updated December 2026' : 'Diperbarui Desember 2026'}
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#0D1F18] sm:text-4xl">
              {isTerms
                ? isEn
                  ? 'Terms of Service'
                  : 'Ketentuan Layanan'
                : isEn
                ? 'Privacy Policy'
                : 'Kebijakan Privasi'}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#52605A]">
              {isTerms
                ? isEn
                  ? 'Clear terms governing the Cerra API gateway, 12-hour free quotas, Telegram bonus verification, Pay-As-You-Go QRIS wallet, and Cerra AI workspace.'
                  : 'Ketentuan resmi mengenai penggunaan gateway Cerra API, kuota gratis 12 jam, bonus verifikasi Telegram, dompet QRIS Pay-As-You-Go, dan ruang kerja Cerra AI.'
                : isEn
                ? 'Transparent overview of how Cerra API collects, stores, and secures account data, gateway telemetry, API keys, and AI prompts.'
                : 'Penjelasan transparan tentang cara Cerra API mengumpulkan, menyimpan, dan melindungi data akun, telemetri gateway, API Key, serta prompt AI.'}
            </p>

            <div className="mt-10 divide-y divide-[#E2E4EC] border-t border-[#E2E4EC]">
              {sections.map((sec) => (
                <section key={sec.id} id={sec.id} className="scroll-mt-24 py-8">
                  <h2 className="text-lg font-semibold tracking-tight text-[#0D1F18] sm:text-xl">
                    {sec.title}
                  </h2>
                  <div className="mt-3 space-y-3.5 text-[15px] leading-relaxed text-[#52605A]">
                    {sec.body.map((para, i) => (
                      <p key={i}>{para}</p>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <div className="mt-4 rounded-2xl border border-[#E2E4EC] bg-white p-6">
              <h3 className="text-sm font-semibold text-[#0D1F18]">
                {isEn ? 'Official Contact Channels' : 'Saluran Kontak Resmi'}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#52605A]">
                {isEn
                  ? 'For questions about these terms, privacy compliance, or account assistance on Cerra API, reach our official channels:'
                  : 'Untuk pertanyaan seputar ketentuan layanan, privasi data, atau bantuan akun Cerra API, hubungi kanal resmi kami:'}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <a
                  href={WHATSAPP_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center rounded-full bg-[#064734] px-5 text-xs font-semibold text-[#F7F7FF] transition-colors hover:bg-[#043627]"
                >
                  {isEn ? 'WhatsApp Channel' : 'Saluran WhatsApp'}
                </a>
                <a
                  href={TELEGRAM_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-5 text-xs font-semibold text-[#0D1F18] transition-colors hover:border-[#064734]/40 hover:text-[#064734]"
                >
                  {isEn ? 'Telegram Channel' : 'Saluran Telegram'}
                </a>
              </div>
            </div>
          </article>
        </div>
      </main>

      <footer className="border-t border-[#E2E4EC] bg-white py-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-[#52605A] sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-md bg-black">
              <img src={CERRA_LOGO_URL} alt="Cerra API" className="h-full w-full object-cover" />
            </span>
            <span>© {new Date().getFullYear()} Cerra API · cerrapi.web.id</span>
          </div>
          <span className="font-mono text-[11px] text-[#52605A]/80">
            {isTerms ? '/terms' : '/privacy'}
          </span>
        </div>
      </footer>
    </div>
  );
}
