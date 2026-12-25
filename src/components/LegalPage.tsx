import { ArrowLeft, Shield, FileText } from 'lucide-react';
import type { Language } from '../lib/types';

export type LegalPageType = 'terms' | 'privacy';

interface LegalPageProps {
  type: LegalPageType;
  language: Language;
  onBack: () => void;
  onSwitchType: (next: LegalPageType) => void;
}

const WHATSAPP_CHANNEL_URL = 'https://whatsapp.com/channel/0029VbEa3SEICVfkmJ2Rru2X';
const TELEGRAM_CHANNEL_URL = 'https://t.me/cerrapi';

export function LegalPage({ type, language, onBack, onSwitchType }: LegalPageProps) {
  const isTerms = type === 'terms';
  const isEn = language === 'en';

  const sections = isTerms
    ? isEn
      ? [
          {
            id: 'acceptance',
            title: '1. Acceptance of Terms',
            body: [
              'By accessing cerrapi.web.id, creating an account, purchasing a subscription plan, generating API keys, or interacting with Cerra AI, you agree to be bound by these Terms of Service. If you do not agree with any part of these terms, please stop using the service.',
              'These terms apply to all visitors, individual developers, teams, and enterprise customers using the Cerra API gateway and web interface.',
            ],
          },
          {
            id: 'services',
            title: '2. Scope of Services',
            body: [
              'Cerra API provides a unified API gateway compatible with standard OpenAI REST endpoints, access to multiple language and multimodal AI models, a web-based chat workspace (Cerra AI), usage analytics, API key management, and Indonesian Rupiah (IDR) wallet billing.',
              'Model availability, context lengths, rate limits, and routing performance may change as upstream providers update, deprecate, or maintain their models.',
            ],
          },
          {
            id: 'plans',
            title: '3. Subscription Plans & Billing',
            body: [
              'Cerra API offers recurring monthly plans including Standar (Rp 50.000/month), Pro (Rp 100.000/month), and Ultra (Rp 100.000.000/month), as well as pay-as-you-go wallet top-ups starting from Rp 10.000 up to Rp 1.000.000 per transaction.',
              'Plan model entitlements unlock immediately after payment verification. Server-verified promotional codes may apply only once per eligible transaction and cannot be exchanged for cash.',
            ],
          },
          {
            id: 'acceptable-use',
            title: '4. Acceptable Use & API Keys',
            body: [
              'You are solely responsible for keeping your API keys confidential. Do not publish API keys inside client-side bundles, public repositories, or unsecured devices. If a key is compromised, revoke it immediately from the API Keys page.',
              'You agree not to use Cerra API for illegal activity, malware generation, unauthorized scraping, denial-of-service attempts, bypassing rate limits, spam automation, or generating harmful content that violates applicable law.',
            ],
          },
          {
            id: 'availability',
            title: '5. Service Availability & Error Handling',
            body: [
              'We strive to maintain reliable routing and clear error reporting directed centrally to cerrapi.web.id. However, uninterrupted availability is not guaranteed during scheduled maintenance, upstream model outages, or network disruptions.',
              'For Ultra plan enterprise agreements, dedicated service level terms and failover arrangements are governed separately in writing.',
            ],
          },
          {
            id: 'termination',
            title: '6. Suspension & Termination',
            body: [
              'Cerra API reserves the right to temporarily suspend or permanently terminate accounts or API keys that violate these Terms of Service, pose security risks, or exhibit fraudulent billing activity.',
            ],
          },
          {
            id: 'liability',
            title: '7. Limitation of Liability',
            body: [
              'AI-generated outputs may contain inaccuracies. You are responsible for reviewing, verifying, and testing outputs before deploying them into production, medical, legal, or financial decisions. To the maximum extent permitted by law, Cerra API shall not be liable for indirect or consequential damages arising from service use.',
            ],
          },
        ]
      : [
          {
            id: 'penerimaan',
            title: '1. Penerimaan Ketentuan',
            body: [
              'Dengan mengakses cerrapi.web.id, menggunakan ruang kerja Cerra AI, membuat API Key, melakukan topup saldo, atau berlangganan paket AI, Anda menyatakan telah membaca, memahami, dan menyetujui seluruh Ketentuan Layanan ini.',
              'Jika Anda menggunakan layanan atas nama perusahaan atau tim, Anda menyatakan memiliki wewenang untuk mengikat organisasi tersebut pada ketentuan ini.',
            ],
          },
          {
            id: 'layanan',
            title: '2. Ruang Lingkup Layanan',
            body: [
              'Cerra API menyediakan gateway API terpadu yang kompatibel dengan format OpenAI REST API, katalog berbagai model AI teks dan multimodal, antarmuka chat Cerra AI, analitik pemakaian 30 hari, manajemen API Key, serta sistem billing dalam mata uang Rupiah (IDR).',
              'Ketersediaan model, batas konteks, kecepatan respons, dan status maintenance dapat berubah sewaktu-waktu mengikuti pembaruan dari penyedia model terkait.',
            ],
          },
          {
            id: 'paket',
            title: '3. Paket Berlangganan & Pembayaran',
            body: [
              'Cerra API menyediakan paket bulanan Standar (Rp 50.000/Bulan), Pro (Rp 100.000/Bulan), dan Ultra (Rp 100.000.000/Bulan), selain opsi isi ulang saldo Cerra Wallet mulai dari Rp 10.000 hingga Rp 1.000.000 per transaksi.',
              'Akses model pada masing-masing paket mengikuti daftar model yang tertera pada halaman Paket Harga. Kode promo diverifikasi langsung oleh server dan tidak dapat diuangkan maupun digabungkan tanpa ketentuan resmi.',
            ],
          },
          {
            id: 'penggunaan',
            title: '4. Penggunaan yang Diizinkan & Keamanan API Key',
            body: [
              'Anda bertanggung jawab penuh menjaga kerahasiaan API Key milik Anda. Jangan pernah menanamkan API Key pada kode sisi klien, repositori publik, atau aplikasi yang mudah dibongkar. Segera cabut (revoke) API Key melalui halaman API Keys jika terindikasi bocor.',
              'Dilarang menggunakan Cerra API untuk aktivitas melanggar hukum, pembuatan malware, penipuan, penyalahgunaan rate limit, spam otomatis, serangan siber, atau konten berbahaya yang bertentangan dengan peraturan yang berlaku di Indonesia.',
            ],
          },
          {
            id: 'ketersediaan',
            title: '5. Ketersediaan Layanan & Penanganan Gangguan',
            body: [
              'Seluruh informasi gangguan model dan batas kuota diarahkan secara terpusat ke cerrapi.web.id agar integrasi aplikasi Anda tetap terkelola dengan rapi. Kami berupaya menjaga kestabilan routing, namun tidak menjamin layanan bebas gangguan 100% selama masa pemeliharaan atau gangguan upstream.',
              'Untuk pelanggan paket Ultra, kesepakatan SLA khusus, jalur inferensi prioritas, dan dukungan teknis terdedikasi diatur dalam perjanjian tertulis terpisah.',
            ],
          },
          {
            id: 'penangguhan',
            title: '6. Penangguhan & Pengakhiran Akses',
            body: [
              'Cerra API berhak menangguhkan sementara atau menutup akun serta API Key apabila ditemukan pelanggaran terhadap ketentuan ini, indikasi transaksi tidak sah, atau aktivitas yang mengancam keamanan infrastruktur platform.',
            ],
          },
          {
            id: 'tanggung-jawab',
            title: '7. Batasan Tanggung Jawab',
            body: [
              'Hasil yang dihasilkan model AI dapat mengandung ketidakakuratan. Anda wajib memverifikasi setiap keluaran AI sebelum digunakan untuk keputusan bisnis, hukum, keuangan, medis, atau sistem produksi penting.',
              'Sepanjang diizinkan oleh hukum yang berlaku, Cerra API tidak bertanggung jawab atas kerugian tidak langsung, kehilangan keuntungan, atau gangguan bisnis yang timbul akibat penggunaan atau ketidakmampuan menggunakan layanan.',
            ],
          },
        ]
    : isEn
    ? [
        {
          id: 'overview',
          title: '1. Overview',
          body: [
            'This Privacy Policy explains how Cerra API (cerrapi.web.id) collects, stores, uses, and protects your information when you browse our website, manage API keys, top up credit, or send requests through Cerra AI and our gateway endpoints.',
          ],
        },
        {
          id: 'data-collected',
          title: '2. Information We Collect',
          body: [
            'Account & Billing Information: Name, username, email address, deposit references, top-up amounts in IDR, applied promo codes, and spending records over time.',
            'Usage Metadata: Model identifiers selected, token counts, request timestamps, API key prefixes (never exposing raw secret keys after creation), and error codes needed for billing accuracy and service stability.',
            'Prompts & Attachments: Content you submit to Cerra AI or API endpoints (including text, images, files, or audio) is processed strictly to fulfill your request via the selected model provider.',
          ],
        },
        {
          id: 'how-used',
          title: '3. How We Use Information',
          body: [
            'We use collected data to authenticate your workspace, route requests to your chosen AI model, calculate real-time token usage and IDR balances, prevent abuse and unauthorized traffic, and communicate important service updates through our official channels.',
            'We do not sell your personal data to third-party advertisers.',
          ],
        },
        {
          id: 'local-storage',
          title: '4. Local Storage & Preferences',
          body: [
            'Cerra API uses browser local storage to save interface preferences (such as language, light/dark theme mode), conversation history snapshots, and workspace state for faster loading on your device.',
          ],
        },
        {
          id: 'security',
          title: '5. Security & Retention',
          body: [
            'API keys are stored securely using hashed verification and masked prefixes. Administrative files and session data are restricted to server-side access with strict file permissions.',
            'We retain billing and usage records for as long as necessary to operate your account, resolve disputes, or comply with applicable regulations.',
          ],
        },
        {
          id: 'your-rights',
          title: '6. Your Choices & Rights',
          body: [
            'You can clear your Cerra AI chat history directly from the sidebar, revoke API keys at any time, sign out of active sessions, or contact us via our official channels to request updates or deletion of your account information.',
          ],
        },
      ]
    : [
        {
          id: 'ringkasan',
          title: '1. Ringkasan Kebijakan',
          body: [
            'Kebijakan Privasi ini menjelaskan bagaimana Cerra API (cerrapi.web.id) mengumpulkan, menggunakan, menyimpan, dan melindungi informasi Anda saat mengunjungi situs kami, menggunakan Cerra AI, mengelola API Key, atau melakukan transaksi saldo.',
          ],
        },
        {
          id: 'data',
          title: '2. Data yang Kami Kumpulkan',
          body: [
            'Informasi Akun & Pembayaran: Nama, username, alamat email, riwayat referensi deposit, nominal topup dalam IDR, penggunaan kode promo, serta catatan pengeluaran.',
            'Metadata Penggunaan: ID model yang digunakan, jumlah token masuk dan keluar, waktu permintaan, prefix API Key (tanpa menampilkan ulang kunci rahasia penuh setelah dibuat), serta kode status untuk akurasi tagihan dan kestabilan sistem.',
            'Prompt & Lampiran: Teks, gambar, dokumen, atau audio yang Anda kirimkan ke Cerra AI atau endpoint API diproses untuk menghasilkan respons sesuai model pilihan Anda.',
          ],
        },
        {
          id: 'penggunaan-data',
          title: '3. Tujuan Penggunaan Data',
          body: [
            'Data digunakan untuk memverifikasi akses akun, meneruskan permintaan ke model AI yang Anda pilih, menghitung konsumsi token dan saldo IDR secara akurat, mencegah penyalahgunaan API, serta menyampaikan pembaruan resmi layanan.',
            'Cerra API tidak menjual data pribadi pengguna kepada pengiklan maupun pihak ketiga.',
          ],
        },
        {
          id: 'penyimpanan-lokal',
          title: '4. Penyimpanan Lokal & Preferensi',
          body: [
            'Antarmuka web Cerra API memanfaatkan penyimpanan lokal peramban (localStorage) untuk menyimpan preferensi bahasa, tema terang atau gelap, serta salinan riwayat percakapan agar pengalaman penggunaan terasa cepat dan responsif.',
          ],
        },
        {
          id: 'keamanan',
          title: '5. Keamanan & Penyimpanan',
          body: [
            'API Key dilindungi melalui mekanisme masking dan verifikasi sisi server sehingga kunci rahasia penuh tidak pernah ditampilkan ulang setelah pembuatan. Kami menerapkan pembatasan akses sisi server untuk melindungi data saldo, sesi, dan konfigurasi.',
            'Catatan transaksi dan pemakaian disimpan selama akun aktif atau sesuai kebutuhan audit internal serta kepatuhan hukum yang berlaku.',
          ],
        },
        {
          id: 'hak-pengguna',
          title: '6. Hak & Kendali Pengguna',
          body: [
            'Anda dapat menghapus seluruh riwayat percakapan langsung dari Cerra AI, mencabut API Key kapan saja, mengeluarkan sesi aktif melalui halaman Profile, maupun menghubungi tim kami melalui saluran resmi untuk permintaan pembaruan atau penghapusan data akun.',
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

          <div className="flex items-center gap-1 rounded-lg bg-[#E6F0EC] p-1">
            <button
              type="button"
              onClick={() => onSwitchType('terms')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                isTerms
                  ? 'bg-[#064734] text-[#F7F7FF]'
                  : 'text-[#064734] hover:bg-white/60'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Terms</span>
            </button>
            <button
              type="button"
              onClick={() => onSwitchType('privacy')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                !isTerms
                  ? 'bg-[#064734] text-[#F7F7FF]'
                  : 'text-[#064734] hover:bg-white/60'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Privacy</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[240px_1fr]">
          {/* Sticky sidebar TOC on desktop */}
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

          {/* Main Legal Document Body */}
          <article className="min-w-0">
            <p className="text-xs font-medium text-[#52605A]">
              Cerra API · cerrapi.web.id ·{' '}
              {isEn ? 'Updated December 2026' : 'Diperbarui Desember 2026'}
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-[#0D1F18] sm:text-4xl">
              {isTerms ? 'Terms of Service' : 'Privacy Policy'}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#52605A]">
              {isTerms
                ? isEn
                  ? 'Clear rules governing your access to the Cerra API gateway, subscription plans, IDR wallet billing, and Cerra AI workspace.'
                  : 'Ketentuan resmi yang mengatur penggunaan gateway Cerra API, paket berlangganan AI, pembayaran Cerra Wallet (IDR), serta ruang kerja Cerra AI.'
                : isEn
                ? 'How Cerra API handles account details, usage telemetry, API keys, and prompt data submitted through our services.'
                : 'Penjelasan transparan mengenai cara Cerra API mengelola data akun, catatan pemakaian token, API Key, serta data prompt yang Anda kirimkan.'}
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
                  ? 'For legal questions, privacy inquiries, or enterprise agreements regarding Cerra API, reach us through our official channels:'
                  : 'Untuk pertanyaan terkait ketentuan layanan, privasi data, atau kerja sama paket enterprise Cerra API, hubungi kami melalui kanal resmi berikut:'}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <a
                  href={WHATSAPP_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center rounded-full bg-[#064734] px-5 text-xs font-semibold text-[#F7F7FF] transition-colors hover:bg-[#043627]"
                >
                  Saluran WhatsApp
                </a>
                <a
                  href={TELEGRAM_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-5 text-xs font-semibold text-[#0D1F18] transition-colors hover:border-[#064734]/40 hover:text-[#064734]"
                >
                  Channel Telegram
                </a>
              </div>
            </div>
          </article>
        </div>
      </main>

      <footer className="border-t border-[#E2E4EC] bg-white py-8">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-[#52605A] sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} Cerra API. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => onSwitchType('terms')}
              className={`transition-colors hover:text-[#064734] ${
                isTerms ? 'font-semibold text-[#064734]' : ''
              }`}
            >
              Terms of Service
            </button>
            <button
              type="button"
              onClick={() => onSwitchType('privacy')}
              className={`transition-colors hover:text-[#064734] ${
                !isTerms ? 'font-semibold text-[#064734]' : ''
              }`}
            >
              Privacy Policy
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
