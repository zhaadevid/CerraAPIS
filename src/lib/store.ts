import type { CerraState, DailySpendPoint, ActiveSession } from './types';
import {
  UNVERIFIED_FREE_TOKENS_LIMIT,
  VERIFIED_FREE_TOKENS_LIMIT,
  TELEGRAM_BONUS_TOKENS_LIMIT,
} from './constants';

export const PAYG_AVG_RATE_PER_1K_IDR = 67.5;
export {
  UNVERIFIED_FREE_TOKENS_LIMIT,
  VERIFIED_FREE_TOKENS_LIMIT,
  TELEGRAM_BONUS_TOKENS_LIMIT,
};

export interface UiPrefs {
  language: 'id' | 'en';
  theme: 'light' | 'dark';
}

function normalizeEmailKey(email: string | null | undefined): string {
  return (email || '').trim().toLowerCase();
}

export function estimateTokensFromBalance(balanceIdr: number): number {
  if (!Number.isFinite(balanceIdr) || balanceIdr <= 0) return 0;
  return Math.max(0, Math.floor((balanceIdr / PAYG_AVG_RATE_PER_1K_IDR) * 1000));
}

export function deriveProfileFromEmail(email: string): {
  name: string;
  username: string;
  initials: string;
} {
  const safeEmail = normalizeEmailKey(email);
  if (!safeEmail) {
    return { name: 'User', username: 'user', initials: 'U' };
  }
  const localRaw = safeEmail.split('@')[0] || 'user';
  const username = localRaw.replace(/[^a-z0-9._-]/g, '') || 'user';

  const parts = localRaw
    .split(/[._-]+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const alpha = p.replace(/\d+$/, '');
      const base = alpha.length >= 3 ? alpha : p;
      return base.charAt(0).toUpperCase() + base.slice(1).toLowerCase();
    });

  const name = parts.join(' ').trim() || 'User';
  const nameWords = name.split(/\s+/).filter(Boolean);
  const initials =
    nameWords.length >= 2
      ? `${nameWords[0][0]}${nameWords[1][0]}`.toUpperCase()
      : name.slice(0, 2).toUpperCase() || 'U';

  return { name, username, initials };
}

const MONTH_SHORT_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

function detectCurrentSession(): ActiveSession {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  let browser = 'Browser Web';
  if (/Edg\//.test(ua)) browser = 'Microsoft Edge';
  else if (/Chrome\//.test(ua) && !/Edg\//.test(ua)) browser = 'Google Chrome';
  else if (/Firefox\//.test(ua)) browser = 'Mozilla Firefox';
  else if (/Safari\//.test(ua) && !/Chrome\//.test(ua)) browser = 'Safari';

  let device = 'Desktop';
  if (/iPhone/i.test(ua)) device = 'iPhone · iOS';
  else if (/iPad/i.test(ua)) device = 'iPad · iPadOS';
  else if (/Android/i.test(ua)) device = 'Android Device';
  else if (/Macintosh|Mac OS X/i.test(ua)) device = 'MacBook · macOS';
  else if (/Windows/i.test(ua)) device = 'PC · Windows';
  else if (/Linux/i.test(ua)) device = 'Workstation · Linux';

  return {
    id: 'sess_current',
    device,
    browser,
    location: typeof window !== 'undefined' ? window.location.hostname : 'Web',
    ip: browser,
    lastActive: new Date().toISOString(),
    current: true,
  };
}

export function getTodayDateKey(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function syncDailySpendWindow(
  existing: DailySpendPoint[] = [],
  now: Date = new Date()
): DailySpendPoint[] {
  const byDate = new Map<string, DailySpendPoint>();
  for (const pt of existing) {
    if (pt && typeof pt.date === 'string') {
      byDate.set(pt.date, {
        date: pt.date,
        label: pt.label,
        spend: Number.isFinite(pt.spend) ? Math.max(0, pt.spend) : 0,
        requests: Number.isFinite(pt.requests) ? Math.max(0, pt.requests) : 0,
      });
    }
  }

  const points: DailySpendPoint[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = getTodayDateKey(d);
    const prev = byDate.get(key);
    points.push({
      date: key,
      label: `${d.getDate()} ${MONTH_SHORT_ID[d.getMonth()]}`,
      spend: prev ? prev.spend : 0,
      requests: prev ? prev.requests : 0,
    });
  }
  return points;
}

function buildEmptyDailySpend(): DailySpendPoint[] {
  return syncDailySpendWindow([], new Date());
}

export function createInitialState(email = '', prefsOverride?: Partial<UiPrefs>): CerraState {
  const currentSession = detectCurrentSession();
  const cleanEmail = normalizeEmailKey(email);
  const derived = deriveProfileFromEmail(cleanEmail);

  return {
    balance: 0,
    totalSpend: 0,
    totalRequests: 0,
    totalOutputTokens: 0,
    tokensRemaining: UNVERIFIED_FREE_TOKENS_LIMIT,
    freeTokensLimit: UNVERIFIED_FREE_TOKENS_LIMIT,
    freeTokensRemaining: UNVERIFIED_FREE_TOKENS_LIMIT,
    freeTokensResetAt: '',
    bonusTokensRemaining: 0,
    bonusTokensLimit: TELEGRAM_BONUS_TOKENS_LIMIT,
    bonusTokensClaimed: false,
    telegramVerified: false,
    telegramStatus: 'unverified',
    telegramBotUrl: '',
    dailySpend: buildEmptyDailySpend(),
    topModels: [],
    deposits: [],
    sessions: [currentSession],
    loginActivities: [],
    conversations: [],
    authenticated: false,
    loggedOut: false,
    profile: {
      name: cleanEmail ? derived.name : '',
      username: cleanEmail ? derived.username : '',
      email: cleanEmail,
      language: prefsOverride?.language === 'en' ? 'en' : 'id',
      theme: prefsOverride?.theme === 'dark' ? 'dark' : 'light',
      avatarUrl: '',
      passwordUpdatedAt: '',
    },
  };
}

export function formatIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const abs = Math.abs(safe).toLocaleString('id-ID');
  return safe < 0 ? `-Rp.${abs}` : `Rp.${abs}`;
}

const TOPIC_ACRONYMS = new Set([
  'ai', 'api', 'cli', 'cpu', 'css', 'db', 'dns', 'dom', 'env', 'gpu', 'html',
  'http', 'https', 'id', 'idr', 'ios', 'ip', 'js', 'json', 'jwt', 'llm', 'ml',
  'mvc', 'nft', 'npm', 'ocr', 'orm', 'pdf', 'php', 'pwa', 'qris', 'rag', 'ram',
  'rest', 'sdk', 'seo', 'sql', 'sse', 'ssh', 'ssl', 'svg', 'tls', 'ts', 'ui',
  'url', 'usd', 'ux', 'vps', 'xml', 'xss',
]);

export function deriveTopicTitle(rawText: string, language: 'id' | 'en' = 'id'): string {
  const cleaned = (rawText || '')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/^\[[^\]]+\]\s*/g, '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/["""'()[\]{}]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    return language === 'en' ? 'New Topic' : 'Topik Baru';
  }

  let topic = cleaned;
  const fillerPatterns = [
    /^(?:halo+|hai+|hei+|hi+|hello+|hey+|selamat\s+(?:pagi|siang|sore|malam)|assalamu'?alaikum|permisi|kak|min|bang|mas|mbak|bro|gan|bos)[,!\.\s]+/i,
    /^(?:tolong|mohon|coba|silakan|please|kindly|bantu(?:\s+saya|\s+aku|\s+dong)?|bantuin(?:\s+dong)?|bisakah(?:\s+kamu|\s+anda)?|bisa(?:\s+tolong|\s+bantu)?|can\s+you|could\s+you|would\s+you|help\s+me(?:\s+to)?)[,!\.\s]+/i,
    /^(?:saya|aku|gue|gw|i)\s+(?:mau|ingin|pengen|butuh|perlu|want\s+to|would\s+like\s+to|need\s+to)\s+(?:tanya|bertanya|membuat|buat|bikin|mengetahui|tahu|belajar|cari|ask|know|learn|create|build|make|understand)\s+(?:tentang|soal|mengenai|about)?\s*/i,
    /^(?:mau\s+tanya(?:\s+dong)?|tanya\s+dong|nanya\s+dong|boleh\s+tanya)[,:\.\s]+/i,
    /^(?:apa\s+(?:itu|sih|arti(?:nya)?|maksud(?:nya)?)|what\s+is(?:\s+a|\s+an|\s+the)?|what\s+are|explain(?:\s+to\s+me)?(?:\s+about)?|tell\s+me\s+about|jelaskan(?:\s+kepada\s+saya|\s+secara\s+singkat)?(?:\s+tentang|\s+mengenai)?|jabarkan|bahas(?:\s+tentang)?|ceritakan(?:\s+tentang)?|pengertian(?:\s+dari)?|definisi(?:\s+dari)?)\s+/i,
    /^(?:bagaimana\s+cara(?:nya)?|gimana\s+cara(?:nya)?|cara\s+untuk|how\s+to|how\s+do\s+i|how\s+can\s+i)\s+/i,
    /^(?:buatkan(?:\s+saya|\s+aku)?|bikinkan(?:\s+saya|\s+aku)?|buatlah|buat|bikin|tuliskan(?:\s+saya|\s+aku)?|tulis|berikan(?:\s+saya|\s+aku)?|kasih(?:\s+saya|\s+aku|\s+tau)?|carikan|write(?:\s+me)?|create(?:\s+me)?|generate(?:\s+me)?|build(?:\s+me)?|make(?:\s+me)?|give\s+me)\s+/i,
    /^(?:dong|deh|nih|sih|ya|yah|plis|please)[,!\.\s]+/i,
  ];

  for (let pass = 0; pass < 4; pass++) {
    let changed = false;
    for (const pattern of fillerPatterns) {
      const next = topic.replace(pattern, '').trim();
      if (next !== topic && next.length >= 3) {
        topic = next;
        changed = true;
      }
    }
    if (!changed) break;
  }

  topic = topic
    .replace(/\s+(?:dong|ya+|yah|deh|sih|kak|min|bro|gan|terima\s+kasih|makasih|thanks|thank\s+you|please|plis)[?!\.\s]*$/i, '')
    .replace(/[?!.,;:]+$/g, '')
    .trim();

  if (/^(?:halo+|hai+|hei+|hi+|hello+|hey+|tes+|test+|ping|p|pagi|siang|sore|malam)$/i.test(topic)) {
    return language === 'en' ? 'General Chat' : 'Obrolan Umum';
  }

  const firstClause = topic.split(/\s+(?:dan\s+jelaskan|lalu\s+jelaskan|kemudian|serta\s+berikan|beserta\s+contoh)\s+/i)[0] || topic;
  const words = firstClause.split(/\s+/).filter(Boolean).slice(0, 5);
  while (
    words.length > 2 &&
    /^(?:dan|atau|yang|di|ke|dari|untuk|dengan|pada|in|on|at|to|for|of|and|or|the|a|an|is|are)$/i.test(words[words.length - 1])
  ) {
    words.pop();
  }

  const formatted = words
    .map((w, idx) => {
      const bare = w.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (TOPIC_ACRONYMS.has(bare)) return w.toUpperCase();
      if (/^[a-z]+\.[a-z0-9]+$/i.test(w)) {
        return w.charAt(0).toUpperCase() + w.slice(1);
      }
      if (idx > 0 && /^(?:dan|atau|di|ke|dari|untuk|dengan|pada|vs|of|in|on|to|for|and|or)$/i.test(w)) {
        return w.toLowerCase();
      }
      if (w === w.toUpperCase() && w.length <= 4 && /[A-Z]/.test(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(' ')
    .trim();

  if (!formatted) {
    return language === 'en' ? 'New Topic' : 'Topik Baru';
  }
  return formatted.length > 42 ? `${formatted.slice(0, 40).trim()}...` : formatted;
}

export function formatCompactNumber(num: number): string {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(num);
}

export function formatTokens(tokens: number): string {
  if (!tokens || tokens <= 0) return '—';
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (tokens >= 1_000) return `${Math.round(tokens / 1_000)}K`;
  return `${tokens}`;
}

export function formatRelativeDate(iso: string, lang: 'id' | 'en'): string {
  if (!iso) return lang === 'id' ? 'Belum pernah diperbarui' : 'Never updated';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
