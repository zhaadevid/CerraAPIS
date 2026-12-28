import {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
  memo,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Plus,
  PanelLeftOpen,
  Trash2,
  X,
  Check,
  Wallet,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Search,
  ExternalLink,
  AlertTriangle,
  Paperclip,
  Globe,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  Languages,
  Sun,
  Moon,
  LogOut,
  Film,
  AudioLines,
  Mic,
  Music,
  Download,
} from 'lucide-react';
import type {
  AiMemoryItem,
  AiToolMode,
  CerraModel,
  ChatConversation,
  ChatMessage,
  CitationSource,
  Language,
  ModelsResponse,
  SearchTrace,
  ThemeMode,
  UserProfile,
} from '../lib/types';
import { CERRA_LOGO_URL } from '../lib/assets';
import { deriveProfileFromEmail, deriveTopicTitle, formatIDR, formatTokens } from '../lib/store';
import { getCopy } from '../lib/i18n';
import {
  cleanModelName,
  formatGroupLabel,
  normalizeGroupSlug,
  stripElicitationTags,
} from '../lib/modelGroups';
import { TOOL_MODE_META, TOOL_MODE_MODELS } from '../lib/mediaModels';
import { ProviderLogo } from './ProviderLogo';
import { ThinkingIndicator } from './ThinkingIndicator';
import { AiImageCard } from './AiImageCard';
import {
  CitationStack,
  StreamingResponse,
  type StreamingResponseFeedback,
} from './StreamingResponse';
import { CodeBlock } from './CodeBlock';
import { WebSearchTrace } from './WebSearchTrace';
import { WebSearchSourcesSheet } from './WebSearchSourcesSheet';

interface CerraAIViewProps {
  language: Language;
  theme: ThemeMode;
  profile: UserProfile;
  balance: number;
  tokensRemaining: number;
  conversations: ChatConversation[];
  focusModel: string | null;
  onClearFocusModel: () => void;
  onSaveConversation: (conv: ChatConversation) => void;
  onClearAllConversations: () => void;
  onRecordUsage: (
    tokens: number,
    modelInfo: { id: string; name: string; provider: string },
    costIdr?: number,
    outputTokens?: number,
    remainingTokens?: number
  ) => void;
  onChangeLanguage: (lang: Language) => void;
  onToggleTheme: () => void;
  onExit: () => void;
  onGoTopupAdd: () => void;
  onLogout: () => void;
  onSessionExpired?: () => void;
}

interface PendingAttachment {
  id: string;
  name: string;
  mimeType: string;
  kind: 'image' | 'text' | 'audio';
  data: string;
  previewUrl?: string;
  size: number;
}

const CERRA_SUPPORT_URL = 'https://cerrapi.web.id/';

function formatClientModelError(raw: string, language: Language): string {
  let text = (raw || '').trim();
  if (text.startsWith('{') || text.startsWith('[')) {
    try {
      const parsed = JSON.parse(text) as {
        error?: { message?: string; metadata?: { raw?: string } } | string;
        message?: string;
      };
      if (typeof parsed.error === 'string' && parsed.error.trim()) {
        text = parsed.error.trim();
      } else if (parsed.error && typeof parsed.error === 'object') {
        text = parsed.error.message?.trim() || parsed.message?.trim() || text;
      } else if (typeof parsed.message === 'string' && parsed.message.trim()) {
        text = parsed.message.trim();
      }
    } catch {
      // Keep original text if not valid JSON
    }
  }

  text = text
    .replace(/https?:\/\/[^\s"'<>)\]]+/gi, (u) => {
      try {
        const parsed = new URL(u);
        return parsed.hostname.toLowerCase().endsWith('cerrapi.web.id') ? u : CERRA_SUPPORT_URL;
      } catch {
        return CERRA_SUPPORT_URL;
      }
    })
    .replace(
      /\b(?:openrouter(?:\.ai)?|xkiro(?:\.com)?|yuianai(?:\.me)?|google\s*ai\s*studio|generativelanguage\.googleapis\.com|googleapis\.com|openai(?:\.com)?|anthropic(?:\.com)?|vertex\s*ai|upstream\s*provider)\b/gi,
      'Cerra API'
    )
    .replace(
      /\bProvider returned error\b/gi,
      language === 'en' ? 'Model service returned an error' : 'Layanan model mengalami gangguan'
    )
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!text || text.startsWith('{') || text.startsWith('[')) {
    text =
      language === 'en'
        ? 'The selected model is currently experiencing an error.'
        : 'Model yang dipilih sedang mengalami gangguan.';
  }

  if (text.length > 220) {
    text = `${text.slice(0, 217).trimEnd()}...`;
  }

  if (!/https:\/\/cerrapi\.web\.id/i.test(text)) {
    text = `${text.replace(/[.\s]+$/, '')}. ${
      language === 'en'
        ? `Check status and help at ${CERRA_SUPPORT_URL}`
        : `Cek status dan bantuan di ${CERRA_SUPPORT_URL}`
    }`;
  }

  return text;
}

function normalizeMarkdownFormatting(input: string): string {
  const lines = input.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let inFence = false;

  const isTableSepLike = (line: string) => {
    const t = line.trim();
    // Matches valid OR malformed pipe separators like "| | --- | | |", "||---|", "| --- |"
    return t.includes('|') && /-{2,}/.test(t) && /^[\s|:\-]+$/.test(t);
  };
  const isEmptyPipeRow = (line: string) => {
    const t = line.trim();
    return t.includes('|') && /^[\s|]+$/.test(t);
  };
  const isTableRow = (line: string) => {
    const t = line.trim();
    return (
      t.startsWith('|') &&
      t.includes('|', 1) &&
      !isTableSepLike(t) &&
      !isEmptyPipeRow(t)
    );
  };
  const isHorizontalRule = (line: string) => {
    const t = line.trim();
    return /^(?:-{3,}|\*{3,}|_{3,})$/.test(t);
  };
  const countTableCols = (row: string) => {
    const stripped = row.trim().replace(/^\|/, '').replace(/\|$/, '');
    return stripped.split('|').length;
  };
  const buildCleanSepRow = (rawSep: string, colCount: number) => {
    const rawCells = rawSep
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map((c) => c.trim())
      .filter((c) => /:?-{2,}:?/.test(c));
    const cols = Math.max(1, colCount);
    const cells: string[] = [];
    for (let c = 0; c < cols; c++) {
      const ref = rawCells[c] || '---';
      const left = ref.startsWith(':');
      const right = ref.endsWith(':');
      cells.push(`${left ? ':' : ''}---${right ? ':' : ''}`);
    }
    return `| ${cells.join(' | ')} |`;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (/^```/.test(trimmed)) {
      inFence = !inFence;
      out.push(line);
      continue;
    }

    if (inFence) {
      out.push(line);
      continue;
    }

    // Remove stray markdown divider lines (--- / *** / ___) and empty pipe-only lines (| | |)
    if (isHorizontalRule(trimmed) || isEmptyPipeRow(trimmed)) {
      continue;
    }

    const prev = out.length > 0 ? out[out.length - 1].trim() : '';
    const next = i + 1 < lines.length ? lines[i + 1].trim() : '';

    // Handle valid or malformed separator rows (e.g. "| | --- | | |")
    if (isTableSepLike(trimmed)) {
      const prevPrev = out.length > 1 ? out[out.length - 2].trim() : '';
      const isRightAfterHeader =
        isTableRow(prev) && !isTableRow(prevPrev) && !isTableSepLike(prevPrev);
      if (isRightAfterHeader) {
        const headerCols = countTableCols(prev);
        out.push(buildCleanSepRow(trimmed, headerCols));
      }
      // Drop orphan or duplicate mid-table separator lines
      continue;
    }

    // Ensure a blank line before a GFM table header so remark-gfm always parses it
    if (
      isTableRow(trimmed) &&
      isTableSepLike(next) &&
      prev !== '' &&
      !isTableRow(prev) &&
      !isTableSepLike(prev)
    ) {
      out.push('');
    }

    // Ensure a blank line before markdown headings following text or table rows
    if (/^#{1,6}\s+/.test(trimmed) && prev !== '' && !/^#{1,6}\s+/.test(prev)) {
      out.push('');
    }

    // Ensure blank line right after the last row of a table before regular prose
    if (
      prev !== '' &&
      (isTableRow(prev) || isTableSepLike(prev)) &&
      trimmed !== '' &&
      !isTableRow(trimmed)
    ) {
      out.push('');
    }

    out.push(line);
  }

  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}

function resolveSourceForUrl(
  href: string,
  sources?: CitationSource[]
): { title?: string; domain: string; favicon: string; url: string } | null {
  try {
    const parsed = new URL(href);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const domain = parsed.hostname.replace(/^www\./i, '');
    const normalizedHref = parsed.origin + parsed.pathname.replace(/\/+$/, '');
    const match = sources?.find((s) => {
      try {
        const sp = new URL(s.url);
        const normS = sp.origin + sp.pathname.replace(/\/+$/, '');
        return (
          normS === normalizedHref ||
          sp.hostname.replace(/^www\./i, '') === domain
        );
      } catch {
        return false;
      }
    });
    const cleanTitle =
      match?.title && !/^https?:\/\//i.test(match.title.trim())
        ? match.title.trim()
        : undefined;
    return {
      url: parsed.toString(),
      domain,
      title: cleanTitle,
      favicon:
        match?.favicon ||
        `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=32`,
    };
  } catch {
    return null;
  }
}

function InlineSiteChip({
  href,
  children,
  sources,
}: {
  href?: string;
  children?: ReactNode;
  sources?: CitationSource[];
}) {
  const [favFailed, setFavFailed] = useState(false);
  useEffect(() => {
    setFavFailed(false);
  }, [href]);
  const resolved = href ? resolveSourceForUrl(href, sources) : null;
  if (!resolved) {
    return <span>{children}</span>;
  }
  const childText =
    typeof children === 'string'
      ? children.trim()
      : Array.isArray(children)
      ? children.map((c) => (typeof c === 'string' ? c : '')).join('').trim()
      : '';
  const childIsRawUrl =
    !childText ||
    /^https?:\/\//i.test(childText) ||
    childText.replace(/\/+$/, '') === resolved.domain;
  const label = childIsRawUrl ? resolved.title || resolved.domain : children;

  return (
    <a
      href={resolved.url}
      target="_blank"
      rel="noopener noreferrer"
      className="cerra-site-chip"
    >
      {favFailed ? (
        <Globe className="h-3.5 w-3.5 shrink-0 text-[#064734]" />
      ) : (
        <img
          src={resolved.favicon}
          alt=""
          className="h-3.5 w-3.5 shrink-0 rounded-sm bg-white object-cover"
          onError={() => setFavFailed(true)}
        />
      )}
      <span className="truncate">{label}</span>
    </a>
  );
}

const MarkdownRenderer = memo(function MarkdownRenderer({
  content,
  uiLanguage,
  streaming = false,
  sources,
}: {
  content: string;
  uiLanguage: Language;
  streaming?: boolean;
  sources?: CitationSource[];
}) {
  const components = useMemo<Components>(
    () => ({
      pre({ children }: { children?: ReactNode }) {
        return <>{children}</>;
      },
      hr() {
        return null;
      },
      code({ className, children, ...props }) {
        const match = /language-([^\s]+)/.exec(className || '');
        const raw = String(children ?? '');
        const isBlock = Boolean(match) || raw.includes('\n');
        if (isBlock) {
          return (
            <CodeBlock
              language={match?.[1] || 'text'}
              code={raw.replace(/\n$/, '')}
              uiLanguage={uiLanguage}
              streaming={streaming}
            />
          );
        }
        return (
          <code className={className} {...props}>
            {children}
          </code>
        );
      },
      a({ href, children }) {
        return (
          <InlineSiteChip href={href} sources={sources}>
            {children}
          </InlineSiteChip>
        );
      },
      table({ children, ...props }) {
        return (
          <div className="cerra-table-wrap">
            <table {...props}>{children}</table>
          </div>
        );
      },
    }),
    [uiLanguage, streaming, sources]
  );

  const safeContent = useMemo(
    () => normalizeMarkdownFormatting(stripElicitationTags(content)),
    [content]
  );

  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {safeContent}
    </ReactMarkdown>
  );
});

function mergeCitations(
  existing: CitationSource[],
  incoming: CitationSource[]
): CitationSource[] {
  const map = new Map<string, CitationSource>();
  for (const s of existing) {
    if (s?.url) map.set(s.url, s);
  }
  for (const s of incoming) {
    if (s?.url) {
      const prev = map.get(s.url);
      map.set(s.url, {
        ...prev,
        ...s,
        title: s.title || prev?.title || s.domain,
        favicon:
          s.favicon ||
          prev?.favicon ||
          `https://www.google.com/s2/favicons?domain=${encodeURIComponent(s.domain)}&sz=32`,
      });
    }
  }
  return Array.from(map.values());
}

export function CerraAIView({
  language,
  theme,
  profile,
  balance,
  tokensRemaining: _tokensRemaining,
  conversations,
  focusModel,
  onClearFocusModel,
  onSaveConversation,
  onClearAllConversations,
  onRecordUsage,
  onChangeLanguage,
  onToggleTheme,
  onExit,
  onGoTopupAdd,
  onLogout,
  onSessionExpired,
}: CerraAIViewProps) {
  const t = getCopy(language).chat;

  const [activeId, setActiveId] = useState<string | null>(null);
  const [greetingPeriod, setGreetingPeriod] = useState<'morning' | 'afternoon' | 'evening' | 'night'>(() => {
    const h = new Date().getHours();
    if (h >= 5 && h < 12) return 'morning';
    if (h >= 12 && h < 17) return 'afternoon';
    if (h >= 17 && h < 21) return 'evening';
    return 'night';
  });

  useEffect(() => {
    const updatePeriod = () => {
      const h = new Date().getHours();
      if (h >= 5 && h < 12) setGreetingPeriod('morning');
      else if (h >= 12 && h < 17) setGreetingPeriod('afternoon');
      else if (h >= 17 && h < 21) setGreetingPeriod('evening');
      else setGreetingPeriod('night');
    };
    const timer = window.setInterval(updatePeriod, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const detectedName = useMemo(() => {
    const derived = deriveProfileFromEmail(profile.email);
    const raw = (profile.name || derived.name).trim();
    const firstWord = raw.split(/\s+/)[0] || derived.name;
    return firstWord;
  }, [profile.name, profile.email]);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState<boolean>(false);
  const [clearAllModalOpen, setClearAllModalOpen] = useState<boolean>(false);
  const [avatarFailed, setAvatarFailed] = useState<boolean>(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [profile.avatarUrl]);
  const [input, setInput] = useState<string>('');
  const [streamError, setStreamError] = useState<string>('');
  const [expandedReasoning, setExpandedReasoning] = useState<Record<string, boolean>>({});
  const [showScrollDown, setShowScrollDown] = useState<boolean>(false);

  // Per-conversation live streaming state (keeps running when switching chats!)
  const [liveConvMessages, setLiveConvMessages] = useState<Record<string, ChatMessage[]>>({});
  const [streamingByConv, setStreamingByConv] = useState<
    Record<
      string,
      {
        assistantId: string;
        status: string;
        searchPhase?: boolean;
        activeDomain?: string;
        activeFavicon?: string;
      }
    >
  >({});
  const [sourcesSheetTarget, setSourcesSheetTarget] = useState<{
    sources: CitationSource[];
    queries: string[];
  } | null>(null);

  // Persistent AI Memory state (loaded strictly from server per authenticated account)
  const [memories, setMemories] = useState<AiMemoryItem[]>([]);

  // Composer + menu (File, Deep Research, Image, Video, Voice, Transcribe, Music)
  const [plusMenuOpen, setPlusMenuOpen] = useState<boolean>(false);
  const [deepResearch, setDeepResearch] = useState<boolean>(false);
  const [toolMode, setToolMode] = useState<AiToolMode>('chat');
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);

  // Model selector state (only active models imported by admin)
  const [availableModels, setAvailableModels] = useState<CerraModel[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string>(
    focusModel || conversations[0]?.selectedModel || ''
  );
  const [modelMenuOpen, setModelMenuOpen] = useState<boolean>(false);
  const [modelSearch, setModelSearch] = useState<string>('');

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const messagesContentRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef<boolean>(true);
  const lastScrollTopRef = useRef<number>(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const plusMenuRef = useRef<HTMLDivElement>(null);
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeRafsRef = useRef<Map<string, number>>(new Map());
  const activeControllersRef = useRef<Map<string, AbortController>>(new Map());
  const [keyboardOpen, setKeyboardOpen] = useState<boolean>(false);
  const [viewportFrame, setViewportFrame] = useState<{
    top: number;
    height: number;
  } | null>(null);
  const baseViewportHeightRef = useRef<number>(
    typeof window !== 'undefined' ? window.innerHeight : 0
  );
  const lastViewportWidthRef = useRef<number>(
    typeof window !== 'undefined' ? window.innerWidth : 0
  );
  const conversationsRef = useRef<ChatConversation[]>(conversations);
  conversationsRef.current = conversations;

  const activeConv = conversations.find((c) => c.id === activeId) ?? null;
  const activeStreamInfo = activeId ? streamingByConv[activeId] : undefined;
  const isStreaming = Boolean(activeStreamInfo);
  const streamingMsgId = activeStreamInfo?.assistantId ?? null;
  const liveStatus = activeStreamInfo?.status ?? '';
  const liveSearchPhase = Boolean(activeStreamInfo?.searchPhase);
  const liveActiveDomain = activeStreamInfo?.activeDomain;
  const liveActiveFavicon = activeStreamInfo?.activeFavicon;
  const messages = activeId
    ? liveConvMessages[activeId] ?? activeConv?.messages ?? []
    : [];

  const profileInitials = (profile.name || 'CA')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  // Fetch complete live catalog and sync every 2s via /api/models/health (adds, removals, maintenance)
  useEffect(() => {
    let active = true;
    let lastRevision: number | null = null;
    let lastTotalActive: number | null = null;
    let inFlight = false;

    const isBlockedClientModel = (id: string, name: string) => {
      const combined = `${id} ${name}`.toLowerCase();
      return (
        combined.includes('iceman') ||
        /gpt[\s._-]*6[\s._-]*luna|\bluna\b.*gpt[\s._-]*6/i.test(combined) ||
        combined.includes('gpt-6-luna') ||
        combined.includes('gpt 6 luna') ||
        combined.includes('gpt6-luna')
      );
    };

    const fetchCatalog = () => {
      fetch('/api/models?page=1&limit=1000', { cache: 'no-store' })
        .then((r) => r.json())
        .then((json: ModelsResponse & { revision?: number }) => {
          if (!active || !Array.isArray(json?.items)) return;
          if (typeof json.revision === 'number') lastRevision = json.revision;
          const cleanedItems = json.items
            .filter(
              (m) =>
                (m.tier === 'free' || m.tier === 'paid') &&
                !isBlockedClientModel(m.id, m.name)
            )
            .map((m) => {
              const group = normalizeGroupSlug(m.group || m.provider, m.id);
              const strictTier: 'free' | 'paid' = m.tier === 'paid' ? 'paid' : 'free';
              return {
                ...m,
                tier: strictTier,
                inputPrice: strictTier === 'free' ? '0' : m.inputPrice,
                outputPrice: strictTier === 'free' ? '0' : m.outputPrice,
                provider: group,
                group,
                name: cleanModelName(m.name || m.id) || m.id,
              };
            });
          lastTotalActive = cleanedItems.length;
          setAvailableModels(cleanedItems);
          const chatDefaults = cleanedItems.filter(
            (m) => !(m.outputModalities?.length === 1 && (m.outputModalities[0] === 'image' || m.outputModalities[0] === 'video'))
          );
          const firstPool = chatDefaults.length > 0 ? chatDefaults : cleanedItems;
          setSelectedModelId((curr) => {
            if (cleanedItems.length === 0) return '';
            if (curr && cleanedItems.some((m) => m.id === curr)) return curr;
            return (
              firstPool.find((m) => m.status !== 'maintenance')?.id ||
              firstPool[0].id
            );
          });
        })
        .catch(() => {
          // Keep current catalog list on transient error
        });
    };

    const probeHealth = () => {
      if (!active || inFlight || document.visibilityState !== 'visible') return;
      inFlight = true;
      fetch('/api/models/health', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then(
          (
            health: {
              ok?: boolean;
              revision?: number;
              totalActive?: number;
              statuses?: Record<
                string,
                { status: 'active' | 'maintenance'; maintenanceUntil: string | null }
              >;
            } | null
          ) => {
            if (!active || !health?.ok) return;
            const nextRev = typeof health.revision === 'number' ? health.revision : null;
            const nextCount = typeof health.totalActive === 'number' ? health.totalActive : null;
            const changed =
              (lastRevision !== null && nextRev !== null && nextRev !== lastRevision) ||
              (lastTotalActive !== null && nextCount !== null && nextCount !== lastTotalActive);

            if (health.statuses) {
              const statuses = health.statuses;
              setAvailableModels((prev) => {
                let anyDiff = false;
                const next = prev
                  .filter((m) => {
                    if (!(m.id in statuses) || isBlockedClientModel(m.id, m.name)) {
                      anyDiff = true;
                      return false;
                    }
                    return true;
                  })
                  .map((m) => {
                    const live = statuses[m.id];
                    if (
                      live &&
                      (live.status !== m.status ||
                        (live.maintenanceUntil ?? null) !== (m.maintenanceUntil ?? null))
                    ) {
                      anyDiff = true;
                      return {
                        ...m,
                        status: live.status,
                        maintenanceUntil: live.maintenanceUntil,
                      };
                    }
                    return m;
                  });
                return anyDiff ? next : prev;
              });
              setSelectedModelId((curr) => {
                if (!curr) return curr;
                if (!(curr in statuses)) return '';
                return curr;
              });
            }

            if (changed) {
              fetchCatalog();
            } else {
              if (nextRev !== null) lastRevision = nextRev;
              if (nextCount !== null) lastTotalActive = nextCount;
            }
          }
        )
        .catch(() => {})
        .finally(() => {
          inFlight = false;
        });
    };

    fetchCatalog();
    const timer = window.setInterval(probeHealth, 2000);
    const onFocus = () => probeHealth();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, []);

  // Sync persistent AI memories from server (strictly scoped to signed-in account)
  const refreshMemories = useCallback(() => {
    if (!profile.email) {
      setMemories([]);
      return;
    }
    fetch('/api/memories', { credentials: 'include', cache: 'no-store' })
      .then((r) => {
        if (r.status === 401) {
          onSessionExpired?.();
          return null;
        }
        return r.ok ? r.json() : null;
      })
      .then((json: { ok?: boolean; items?: AiMemoryItem[] } | null) => {
        if (!json || !Array.isArray(json.items)) return;
        setMemories(json.items);
      })
      .catch(() => {});
  }, [profile.email, onSessionExpired]);

  useEffect(() => {
    refreshMemories();
  }, [refreshMemories]);

  // Cleanup animation frames & streams only when leaving Cerra AI view completely
  useEffect(() => {
    const rafs = activeRafsRef.current;
    const ctrls = activeControllersRef.current;
    return () => {
      for (const id of rafs.values()) {
        window.cancelAnimationFrame(id);
      }
      rafs.clear();
      for (const c of ctrls.values()) {
        c.abort();
      }
      ctrls.clear();
    };
  }, []);

  // Sync focusModel from Models page
  useEffect(() => {
    if (focusModel) {
      if (TOOL_MODE_MODELS.image.some((m) => m.id === focusModel)) {
        setToolMode('image');
      }
      setSelectedModelId(focusModel);
    }
  }, [focusModel]);

  // Close dropdown menus when clicking outside
  useEffect(() => {
    if (!modelMenuOpen && !plusMenuOpen && !profileMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        modelMenuOpen &&
        menuContainerRef.current &&
        !menuContainerRef.current.contains(target)
      ) {
        setModelMenuOpen(false);
      }
      if (
        plusMenuOpen &&
        plusMenuRef.current &&
        !plusMenuRef.current.contains(target)
      ) {
        setPlusMenuOpen(false);
      }
      if (
        profileMenuOpen &&
        profileMenuRef.current &&
        !profileMenuRef.current.contains(target)
      ) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [modelMenuOpen, plusMenuOpen, profileMenuOpen]);

  useEffect(() => {
    if (!clearAllModalOpen && !modelMenuOpen && !plusMenuOpen && !profileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (clearAllModalOpen) setClearAllModalOpen(false);
        if (modelMenuOpen) setModelMenuOpen(false);
        if (plusMenuOpen) setPlusMenuOpen(false);
        if (profileMenuOpen) setProfileMenuOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [clearAllModalOpen, modelMenuOpen, plusMenuOpen, profileMenuOpen]);

  const scrollToBottom = useCallback((smooth = false) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    isNearBottomRef.current = true;
    setShowScrollDown(false);
    if (smooth) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    } else {
      el.scrollTop = el.scrollHeight;
    }
    lastScrollTopRef.current = el.scrollTop;
  }, []);

  // Auto-scroll smoothly whenever messages grow and the user hasn't scrolled up
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || !isNearBottomRef.current) return;
    el.scrollTop = el.scrollHeight;
    lastScrollTopRef.current = el.scrollTop;
  }, [messages, isStreaming]);

  // Keep pinned to bottom when code blocks or markdown expand height asynchronously
  useEffect(() => {
    const target = messagesContentRef.current;
    const scroller = scrollContainerRef.current;
    if (!target || !scroller || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      if (!isNearBottomRef.current) return;
      scroller.scrollTop = scroller.scrollHeight;
      lastScrollTopRef.current = scroller.scrollTop;
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [messages.length > 0]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(48, Math.min(el.scrollHeight, 168))}px`;
    if (isNearBottomRef.current) {
      const scroller = scrollContainerRef.current;
      if (scroller) {
        scroller.scrollTop = scroller.scrollHeight;
        lastScrollTopRef.current = scroller.scrollTop;
      }
    }
  }, [input]);

  // Keep workspace and floating textarea lifted cleanly above the mobile soft keyboard
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const vv = window.visualViewport;
    let scrollTimer: number | null = null;

    const syncViewport = () => {
      const winH = window.innerHeight;
      const winW = window.innerWidth;
      const vvH = vv ? vv.height : winH;
      const vvTop = vv ? vv.offsetTop : 0;

      // Reset baseline height when viewport width changes significantly (e.g., rotation)
      if (Math.abs(winW - lastViewportWidthRef.current) > 40) {
        lastViewportWidthRef.current = winW;
        baseViewportHeightRef.current = Math.max(winH, vvH);
      } else if (Math.max(winH, vvH) > baseViewportHeightRef.current) {
        baseViewportHeightRef.current = Math.max(winH, vvH);
      }

      const overlayGap = winH - vvH;
      const dropFromBase = baseViewportHeightRef.current - vvH;
      const focusedInComposer =
        document.activeElement === textareaRef.current;
      const isOpen =
        overlayGap > 60 || (focusedInComposer && dropFromBase > 100) || dropFromBase > 140;

      setKeyboardOpen(isOpen);

      // When the browser overlays the soft keyboard without shrinking window.innerHeight
      // (iOS Safari, older WebViews), pin the chat container directly to the visual viewport.
      if (vv && (overlayGap > 60 || Math.abs(vvTop) > 1)) {
        setViewportFrame({
          top: Math.max(0, Math.round(vvTop)),
          height: Math.max(240, Math.round(vvH)),
        });
      } else {
        setViewportFrame(null);
      }

      if (isOpen && focusedInComposer && isNearBottomRef.current) {
        if (window.scrollY !== 0) {
          window.scrollTo(0, 0);
        }
        if (scrollTimer !== null) window.clearTimeout(scrollTimer);
        scrollTimer = window.setTimeout(() => {
          const scroller = scrollContainerRef.current;
          if (scroller && isNearBottomRef.current) {
            scroller.scrollTop = scroller.scrollHeight;
            lastScrollTopRef.current = scroller.scrollTop;
          }
        }, 60);
      }
    };

    syncViewport();
    vv?.addEventListener('resize', syncViewport);
    vv?.addEventListener('scroll', syncViewport);
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);

    return () => {
      if (scrollTimer !== null) window.clearTimeout(scrollTimer);
      vv?.removeEventListener('resize', syncViewport);
      vv?.removeEventListener('scroll', syncViewport);
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
    };
  }, []);

  // Switch model pool dynamically based on active + tool mode
  const activeModelPool = useMemo<CerraModel[]>(() => {
    if (toolMode === 'chat') {
      const chatEligible = availableModels.filter(
        (m) => !(m.outputModalities?.length === 1 && (m.outputModalities[0] === 'image' || m.outputModalities[0] === 'video'))
      );
      return chatEligible.length > 0 ? chatEligible : availableModels;
    }
    if (toolMode === 'image') {
      return availableModels.filter(
        (m) => m.capabilities?.includes('image_gen') || m.outputModalities?.includes('image')
      );
    }
    if (toolMode === 'speech') {
      return availableModels.filter(
        (m) => m.capabilities?.includes('tts') || m.outputModalities?.includes('audio')
      );
    }
    if (toolMode === 'video') {
      const customVideo = availableModels.filter(
        (m) => m.capabilities?.includes('video') || m.capabilities?.includes('video_gen') || m.outputModalities?.includes('video')
      );
      const seen = new Set(customVideo.map((m) => m.id));
      return [...customVideo, ...TOOL_MODE_MODELS.video.filter((m) => !seen.has(m.id))];
    }
    if (toolMode === 'music') {
      const customMusic = availableModels.filter(
        (m) => m.capabilities?.includes('music_gen') || /suno|udio|lyria/i.test(m.id)
      );
      const seen = new Set(customMusic.map((m) => m.id));
      return [...customMusic, ...TOOL_MODE_MODELS.music.filter((m) => !seen.has(m.id))];
    }
    return TOOL_MODE_MODELS[toolMode];
  }, [toolMode, availableModels]);

  function handleSelectToolMode(nextMode: AiToolMode) {
    setToolMode(nextMode);
    setPlusMenuOpen(false);
    setModelSearch('');
    if (nextMode === 'chat') {
      const chatEligible = availableModels.filter(
        (m) => !(m.outputModalities?.length === 1 && (m.outputModalities[0] === 'image' || m.outputModalities[0] === 'video'))
      );
      const pool = chatEligible.length > 0 ? chatEligible : availableModels;
      const firstChat =
        pool.find((m) => m.status !== 'maintenance')?.id ||
        pool[0]?.id ||
        '';
      setSelectedModelId(firstChat);
    } else {
      const list =
        nextMode === 'image'
          ? availableModels.filter(
              (m) => m.capabilities?.includes('image_gen') || m.outputModalities?.includes('image')
            )
          : nextMode === 'speech'
          ? availableModels.filter(
              (m) => m.capabilities?.includes('tts') || m.outputModalities?.includes('audio')
            )
          : nextMode === 'video'
          ? [
              ...availableModels.filter(
                (m) => m.capabilities?.includes('video') || m.capabilities?.includes('video_gen') || m.outputModalities?.includes('video')
              ),
              ...TOOL_MODE_MODELS.video,
            ]
          : nextMode === 'music'
          ? [
              ...availableModels.filter(
                (m) => m.capabilities?.includes('music_gen') || /suno|udio|lyria/i.test(m.id)
              ),
              ...TOOL_MODE_MODELS.music,
            ]
          : TOOL_MODE_MODELS[nextMode];
      setSelectedModelId(list[0]?.id || '');
      if (nextMode === 'transcribe') {
        fileInputRef.current?.click();
      }
    }
  }

  const selectedModel = useMemo<CerraModel | null>(
    () =>
      activeModelPool.find((m) => m.id === selectedModelId) ??
      activeModelPool[0] ??
      null,
    [activeModelPool, selectedModelId]
  );

  // Group filtered models cleanly by family
  const groupedModels = useMemo(() => {
    const q = modelSearch.trim().toLowerCase();
    const filtered = q
      ? activeModelPool.filter((m) => {
          const groupLabel = formatGroupLabel(m.group || m.provider).toLowerCase();
          return (
            m.name.toLowerCase().includes(q) ||
            m.id.toLowerCase().includes(q) ||
            (m.provider || '').toLowerCase().includes(q) ||
            groupLabel.includes(q)
          );
        })
      : activeModelPool;

    const map = new Map<string, { label: string; models: CerraModel[] }>();
    for (const m of filtered) {
      const slug = normalizeGroupSlug(m.group || m.provider, m.id);
      const label = formatGroupLabel(slug);
      const bucket = map.get(slug);
      if (bucket) {
        bucket.models.push(m);
      } else {
        map.set(slug, { label, models: [m] });
      }
    }
    return Array.from(map.entries()).map(([slug, val]) => ({ slug, ...val }));
  }, [activeModelPool, modelSearch]);

  async function handleFilesSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    await processFiles(files);
  }

  async function processFiles(files: File[]) {
    if (files.length === 0) return;

    const remaining = Math.max(0, 5 - attachments.length);
    if (remaining === 0) {
      setStreamError(
        language === 'en' ? 'Maximum 5 files per message.' : 'Maksimal 5 file per pesan.'
      );
      return;
    }

    const added: PendingAttachment[] = [];
    for (const file of files.slice(0, remaining)) {
      if (file.type.startsWith('image/')) {
        if (file.size > 1.5 * 1024 * 1024) {
          setStreamError(
            language === 'en'
              ? `Image "${file.name}" exceeds 1.5 MB.`
              : `Gambar "${file.name}" melebihi batas 1.5 MB.`
          );
          continue;
        }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('read failed'));
          reader.readAsDataURL(file);
        }).catch(() => '');
        if (!dataUrl) continue;
        const commaIdx = dataUrl.indexOf(',');
        const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
        if (!base64) continue;
        added.push({
          id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          mimeType: file.type || 'image/png',
          kind: 'image',
          data: base64,
          previewUrl: dataUrl,
          size: file.size,
        });
      } else if (file.type.startsWith('audio/')) {
        if (file.size > 10 * 1024 * 1024) {
          setStreamError(
            language === 'en'
              ? `Audio "${file.name}" exceeds 10 MB.`
              : `Audio "${file.name}" melebihi batas 10 MB.`
          );
          continue;
        }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('read failed'));
          reader.readAsDataURL(file);
        }).catch(() => '');
        if (!dataUrl) continue;
        const commaIdx = dataUrl.indexOf(',');
        const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : '';
        if (!base64) continue;
        added.push({
          id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          mimeType: file.type || 'audio/mpeg',
          kind: 'audio',
          data: base64,
          size: file.size,
        });
      } else {
        if (file.size > 500 * 1024) {
          setStreamError(
            language === 'en'
              ? `File "${file.name}" exceeds 500 KB.`
              : `File "${file.name}" melebihi batas 500 KB.`
          );
          continue;
        }
        const textContent = await file.text().catch(() => null);
        if (textContent === null) continue;
        added.push({
          id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          mimeType: file.type || 'text/plain',
          kind: 'text',
          data: textContent.slice(0, 30000),
          size: file.size,
        });
      }
    }

    if (added.length > 0) {
      setStreamError('');
      setAttachments((prev) => [...prev, ...added].slice(0, 5));
    }
  }

  function handleTextareaPaste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    const items = Array.from(e.clipboardData?.items ?? []);
    const pastedFiles: File[] = [];
    for (const item of items) {
      if (item.kind === 'file') {
        const f = item.getAsFile();
        if (f) pastedFiles.push(f);
      }
    }
    if (pastedFiles.length > 0) {
      e.preventDefault();
      void processFiles(pastedFiles);
    }
  }

  function removeAttachment(id: string) {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  }

  function startNewChat() {
    // Do NOT abort ongoing streams in previous conversations!
    setActiveId(null);
    setStreamError('');
    setSidebarOpen(false);
    isNearBottomRef.current = true;
    setShowScrollDown(false);
    textareaRef.current?.focus();
  }

  function selectConversation(conv: ChatConversation) {
    // Keep any background stream in other chats running seamlessly
    setActiveId(conv.id);
    if (conv.selectedModel && toolMode === 'chat') {
      setSelectedModelId(conv.selectedModel);
    }
    setStreamError('');
    setSidebarOpen(false);
    isNearBottomRef.current = true;
    setShowScrollDown(false);
  }

  function handleScroll() {
    const el = scrollContainerRef.current;
    if (!el) return;
    const currTop = el.scrollTop;
    const distanceFromBottom = el.scrollHeight - currTop - el.clientHeight;
    const scrolledUp = currTop < lastScrollTopRef.current - 8;
    lastScrollTopRef.current = currTop;

    if (distanceFromBottom <= 80) {
      isNearBottomRef.current = true;
      setShowScrollDown(false);
    } else if (scrolledUp && distanceFromBottom > 120) {
      isNearBottomRef.current = false;
      setShowScrollDown(true);
    }
  }

  function handleFeedbackChange(msgId: string, next: StreamingResponseFeedback) {
    if (!activeId) return;
    const baseConv = conversationsRef.current.find((c) => c.id === activeId);
    const sourceList = liveConvMessages[activeId] ?? baseConv?.messages ?? [];
    const updatedMessages = sourceList.map((m) =>
      m.id === msgId ? { ...m, feedback: next } : m
    );
    setLiveConvMessages((prev) => ({ ...prev, [activeId]: updatedMessages }));
    if (baseConv) {
      onSaveConversation({
        ...baseConv,
        messages: updatedMessages,
      });
    }
  }

  function toggleReasoning(msgId: string) {
    setExpandedReasoning((prev) => ({ ...prev, [msgId]: !prev[msgId] }));
  }

  function handleRetryFromAssistant(assistantMsgId: string) {
    if (isStreaming) return;
    const baseList = activeId ? liveConvMessages[activeId] ?? activeConv?.messages ?? [] : [];
    const idx = baseList.findIndex((m) => m.id === assistantMsgId);
    if (idx <= 0) return;

    let userIdx = -1;
    for (let i = idx - 1; i >= 0; i--) {
      if (baseList[i].role === 'user') {
        userIdx = i;
        break;
      }
    }
    if (userIdx === -1) return;

    const promptText = baseList[userIdx].content;
    const priorHistory = baseList.slice(0, userIdx);
    void sendPrompt(promptText, priorHistory);
  }

  function updateConvLiveMessages(convId: string, updater: (msgs: ChatMessage[]) => ChatMessage[]) {
    setLiveConvMessages((prev) => {
      const base =
        prev[convId] ??
        conversationsRef.current.find((c) => c.id === convId)?.messages ??
        [];
      return { ...prev, [convId]: updater(base) };
    });
  }

  function clearConvStream(convId: string) {
    const rafId = activeRafsRef.current.get(convId);
    if (typeof rafId === 'number') {
      window.cancelAnimationFrame(rafId);
      activeRafsRef.current.delete(convId);
    }
    activeControllersRef.current.delete(convId);
    setStreamingByConv((prev) => {
      if (!(convId in prev)) return prev;
      const next = { ...prev };
      delete next[convId];
      return next;
    });
  }

  async function sendPrompt(rawPrompt?: string, overrideHistory?: ChatMessage[]) {
    const text = (rawPrompt ?? input).trim();
    const activeConvIdNow = activeId ?? `conv_${Date.now()}`;
    if (streamingByConv[activeConvIdNow]) return;
    if (!text && attachments.length === 0) return;

    const currentTool = toolMode;
    const currentAttachments = rawPrompt ? [] : attachments;
    const useDeepResearch = deepResearch;
    const currentModel = selectedModel;
    if (!currentModel) {
      setStreamError(
        language === 'en'
          ? 'No active models available. Please import or enable a provider in Admin Dashboard.'
          : 'Belum ada model aktif. Silakan impor atau aktifkan penyedia di Dasbor Admin.'
      );
      return;
    }
    const displayContent =
      text ||
      (currentAttachments.length > 0
        ? currentAttachments.map((a) => a.name).join(', ')
        : '');

    const attachmentMeta =
      currentAttachments.length > 0
        ? currentAttachments.map((a) => ({ name: a.name, kind: a.kind }))
        : undefined;

    setStreamError('');
    setInput('');
    if (!rawPrompt) setAttachments([]);
    setPlusMenuOpen(false);
    setModelMenuOpen(false);
    isNearBottomRef.current = true;
    setShowScrollDown(false);

    const convId = activeConvIdNow;
    const existingConv = conversationsRef.current.find((c) => c.id === convId) ?? null;
    const existingMessages = overrideHistory ?? existingConv?.messages ?? [];
    const userMsg: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      content: text,
      attachments: attachmentMeta,
      timestamp: new Date().toISOString(),
    };
    const assistantId = `msg_a_${Date.now() + 1}`;
    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
      modelId: currentModel.id,
      modelName: currentModel.name,
      modelProvider: currentModel.group || currentModel.provider,
      mediaLoading:
        currentTool !== 'chat'
          ? currentTool === 'speech'
            ? 'audio'
            : currentTool
          : undefined,
    };

    const nextMessages = [...existingMessages, userMsg, assistantMsg];
    const title =
      existingConv?.title || deriveTopicTitle(displayContent, language);

    const persistConv = (finalMessages: ChatMessage[]) => {
      onSaveConversation({
        id: convId,
        title,
        mode: useDeepResearch ? 'deep' : 'balanced',
        selectedModel: currentTool === 'chat' ? currentModel.id : existingConv?.selectedModel,
        focusModel: focusModel || existingConv?.focusModel,
        updatedAt: new Date().toISOString(),
        messages: finalMessages,
      });
    };

    // Switch UI to this chat and save immediately so it shows up in History sidebar
    setActiveId(convId);
    setLiveConvMessages((prev) => ({ ...prev, [convId]: nextMessages }));
    setStreamingByConv((prev) => ({
      ...prev,
      [convId]: { assistantId, status: '' },
    }));
    persistConv(nextMessages);

    // Handle specialized media/audio tool modes cleanly
    if (currentTool !== 'chat') {
      const controller = new AbortController();
      activeControllersRef.current.set(convId, controller);
      try {
        let endpoint = '/api/media/generate-image';
        let bodyPayload: Record<string, unknown> = {
          prompt: text,
          model: currentModel.id,
          language,
        };
        const imgAtt = currentAttachments.find((a) => a.kind === 'image');
        const audioAtt = currentAttachments.find((a) => a.kind === 'audio');

        if (currentTool === 'image') {
          endpoint = '/api/media/generate-image';
          if (imgAtt) bodyPayload.image = { data: imgAtt.data, mimeType: imgAtt.mimeType };
        } else if (currentTool === 'video') {
          endpoint = '/api/media/generate-video';
          if (imgAtt) bodyPayload.image = { data: imgAtt.data, mimeType: imgAtt.mimeType };
        } else if (currentTool === 'speech') {
          endpoint = '/api/media/generate-speech';
        } else if (currentTool === 'transcribe') {
          endpoint = '/api/media/transcribe-audio';
          if (!audioAtt) {
            throw new Error(
              language === 'en'
                ? 'Please attach an audio file to transcribe.'
                : 'Silakan lampirkan file audio terlebih dahulu untuk ditranskrip.'
            );
          }
          bodyPayload = {
            data: audioAtt.data,
            mimeType: audioAtt.mimeType,
            prompt: text || undefined,
            language,
          };
        } else if (currentTool === 'music') {
          endpoint = '/api/media/generate-music';
          if (imgAtt) bodyPayload.image = { data: imgAtt.data, mimeType: imgAtt.mimeType };
        }

        const res = await fetch(endpoint, {
          method: 'POST',
          credentials: 'include',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify(bodyPayload),
        });
        if (res.status === 401) {
          onSessionExpired?.();
          return;
        }
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          code?: number;
          error?: string;
          caption?: string;
          text?: string;
          media?: ChatMessage['media'];
        };
        if (!res.ok || !json.ok) {
          const e = new Error(json.error || `HTTP ${res.status}`) as Error & { code?: number };
          e.code = typeof json.code === 'number' ? json.code : res.status;
          throw e;
        }

        const finalMessages = nextMessages.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                mediaLoading: undefined,
                media: json.media,
                content:
                  currentTool === 'transcribe'
                    ? json.text || (language === 'en' ? '(Empty transcription)' : '(Transkrip kosong)')
                    : json.caption || '',
              }
            : m
        );
        setLiveConvMessages((prev) => ({ ...prev, [convId]: finalMessages }));
        persistConv(finalMessages);
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const errCode =
          typeof (err as { code?: number })?.code === 'number'
            ? (err as { code?: number }).code!
            : 502;
        const cleanMsg = formatClientModelError(
          err instanceof Error
            ? err.message
            : language === 'en'
            ? 'Media service encountered an issue.'
            : 'Layanan media mengalami gangguan.',
          language
        );
        const errorMessages = nextMessages.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                mediaLoading: undefined,
                content: cleanMsg,
                errorCode: errCode,
                topupUrl: CERRA_SUPPORT_URL,
              }
            : m
        );
        setLiveConvMessages((prev) => ({ ...prev, [convId]: errorMessages }));
        persistConv(errorMessages);
      } finally {
        clearConvStream(convId);
      }
      return;
    }

    // Standard streaming text chat (runs concurrently per conversation!)
    let rawFullText = '';
    let shownLength = 0;
    let rawReasoning = '';
    let rawSources: CitationSource[] = [];
    let rawSearchTrace: SearchTrace | undefined;
    let rawMedia: ChatMessage['media'];
    let streamDone = false;
    let lastFrameTime = 0;
    let lastRenderedLen = 0;
    let drainResolver: (() => void) | null = null;

    const stopConvRaf = () => {
      const id = activeRafsRef.current.get(convId);
      if (typeof id === 'number') {
        window.cancelAnimationFrame(id);
        activeRafsRef.current.delete(convId);
      }
    };

    const pickNextLength = (currentLen: number, totalLen: number, dtMs: number): number => {
      const backlog = totalLen - currentLen;
      if (backlog <= 0) return currentLen;

      const fenceCount = (rawFullText.slice(0, currentLen).match(/```/g) || []).length;
      const inCodeBlock = fenceCount % 2 === 1;
      const frameScale = Math.max(0.75, dtMs / 16.67);

      let targetChars: number;
      if (streamDone) {
        targetChars = Math.max(inCodeBlock ? 20 : 12, Math.ceil(backlog * 0.38));
      } else if (backlog > 500) {
        targetChars = Math.ceil(backlog * 0.28);
      } else if (backlog > 200) {
        targetChars = Math.ceil(backlog * 0.20);
      } else if (inCodeBlock) {
        targetChars = Math.max(10, Math.ceil(frameScale * 15));
      } else if (backlog > 60) {
        targetChars = Math.max(5, Math.ceil(frameScale * 8));
      } else {
        targetChars = Math.max(3, Math.ceil(frameScale * 4.5));
      }

      let nextLen = Math.min(totalLen, currentLen + targetChars);

      if (nextLen < totalLen) {
        const nextNl = rawFullText.indexOf('\n', nextLen);
        if (inCodeBlock) {
          if (nextNl !== -1 && nextNl - nextLen <= 16) {
            nextLen = nextNl + 1;
          }
        } else {
          const nextSpace = rawFullText.indexOf(' ', nextLen);
          const candidates = [nextSpace, nextNl].filter((i) => i !== -1);
          const nearest = candidates.length > 0 ? Math.min(...candidates) : -1;
          if (nearest !== -1 && nearest - nextLen <= 6) {
            nextLen = nearest + 1;
          }
        }
      }

      return Math.min(totalLen, nextLen);
    };

    const startRaf = () => {
      stopConvRaf();
      const step = (now: number) => {
        const dt = lastFrameTime ? Math.min(64, now - lastFrameTime) : 16.67;
        lastFrameTime = now;

        if (shownLength < rawFullText.length) {
          shownLength = pickNextLength(shownLength, rawFullText.length, dt);
          if (shownLength !== lastRenderedLen) {
            lastRenderedLen = shownLength;
            const snapshot = rawFullText.slice(0, shownLength);
            updateConvLiveMessages(convId, (prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, content: snapshot } : m))
            );
          }
        }

        if (streamDone && shownLength >= rawFullText.length) {
          activeRafsRef.current.delete(convId);
          if (drainResolver) {
            const resolve = drainResolver;
            drainResolver = null;
            resolve();
          }
          return;
        }

        activeRafsRef.current.set(convId, window.requestAnimationFrame(step));
      };
      activeRafsRef.current.set(convId, window.requestAnimationFrame(step));
    };

    startRaf();

    const waitForDrain = () =>
      new Promise<void>((resolve) => {
        if (shownLength >= rawFullText.length) {
          resolve();
          return;
        }
        drainResolver = resolve;
      });

    const controller = new AbortController();
    activeControllersRef.current.set(convId, controller);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: [...existingMessages, { role: 'user', content: displayContent }]
            .filter((m) => !('errorCode' in m && m.errorCode))
            .map((m) => ({
              role: m.role,
              content:
                m.content ||
                ('attachments' in m && m.attachments?.length
                  ? m.attachments.map((a) => a.name).join(', ')
                  : ''),
            }))
            .filter((m) => Boolean(m.content)),
          memories: memories.map((m) => m.text),
          mode: useDeepResearch ? 'deep' : 'balanced',
          deepResearch: useDeepResearch,
          attachments: currentAttachments
            .filter((a) => a.kind === 'image' || a.kind === 'text')
            .map((a) => ({
              name: a.name,
              mimeType: a.mimeType,
              kind: a.kind,
              data: a.data,
            })),
          balance,
          model: currentModel.id,
          source: currentModel.source,
          focusModel: focusModel || existingConv?.focusModel || undefined,
          language,
        }),
      });

      if (response.status === 401) {
        stopConvRaf();
        onSessionExpired?.();
        return;
      }

      if (response.status === 402) {
        stopConvRaf();
        const errJson = (await response.json().catch(() => ({}))) as {
          error?: string;
          topupUrl?: string;
        };
        const errorText =
          errJson.error ||
          (language === 'en'
            ? 'Error 402 (Payment Required): Insufficient balance. Please top up first to continue chatting.'
            : 'Error 402 (Payment Required): Saldo Anda tidak mencukupi. Silakan lakukan topup terlebih dahulu untuk melanjutkan percakapan.');

        const finalMessages = nextMessages.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: errorText,
                errorCode: 402,
                topupUrl: errJson.topupUrl || 'https://cerrapi.web.id',
                modelId: currentModel.id,
              }
            : m
        );

        setLiveConvMessages((prev) => ({ ...prev, [convId]: finalMessages }));
        persistConv(finalMessages);
        return;
      }

      if (!response.ok || !response.body) {
        const errJson = (await response.json().catch(() => ({}))) as {
          error?: string;
          code?: number;
          supportUrl?: string;
        };
        const err = new Error(errJson.error || `HTTP ${response.status}`) as Error & {
          code?: number;
        };
        err.code = typeof errJson.code === 'number' ? errJson.code : response.status;
        throw err;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let usageTokens = 0;
      let outputTokens = 0;
      let costIdr = 0;
      let nextRemainingTokens: number | undefined;

      const processChunkBlock = (chunk: string) => {
        const lines = chunk.split('\n');
        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;

          const evt = JSON.parse(jsonStr) as {
            type:
              | 'delta'
              | 'reasoning'
              | 'status'
              | 'sources'
              | 'media'
              | 'search_start'
              | 'search_query'
              | 'search_source'
              | 'search_done'
              | 'done'
              | 'error';
            text?: string;
            query?: string;
            queries?: string[];
            source?: CitationSource;
            media?: ChatMessage['media'];
            activeDomain?: string;
            activeFavicon?: string;
            durationMs?: number;
            error?: string;
            code?: number;
            url?: string;
            sources?: CitationSource[];
            usage?: {
              totalTokens: number;
              outputTokens?: number;
              costIdr?: number;
              remainingTokens?: number;
            };
          };

          if (evt.type === 'search_start') {
            const initialQueries = Array.isArray(evt.queries) ? evt.queries : [];
            rawSearchTrace = {
              queries: initialQueries,
              sources: rawSources,
              status: 'running',
            };
            const traceSnap = { ...rawSearchTrace };
            setStreamingByConv((prev) =>
              prev[convId]
                ? {
                    ...prev,
                    [convId]: {
                      ...prev[convId],
                      searchPhase: true,
                      activeDomain: undefined,
                      activeFavicon: undefined,
                      status:
                        evt.text ||
                        (language === 'en' ? 'Searching the web...' : 'Mencari di web...'),
                    },
                  }
                : prev
            );
            updateConvLiveMessages(convId, (prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, search: traceSnap } : m
              )
            );
          } else if (evt.type === 'search_query' && evt.query) {
            const nextQueries = rawSearchTrace?.queries.includes(evt.query)
              ? rawSearchTrace.queries
              : [...(rawSearchTrace?.queries ?? []), evt.query];
            rawSearchTrace = {
              queries: nextQueries,
              sources: rawSources,
              status: 'running',
            };
            const traceSnap = { ...rawSearchTrace };
            setStreamingByConv((prev) =>
              prev[convId]
                ? {
                    ...prev,
                    [convId]: {
                      ...prev[convId],
                      searchPhase: true,
                      status:
                        evt.text ||
                        (language === 'en'
                          ? `Searching "${evt.query}"...`
                          : `Mencari "${evt.query}"...`),
                    },
                  }
                : prev
            );
            updateConvLiveMessages(convId, (prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, search: traceSnap } : m
              )
            );
          } else if (evt.type === 'search_source' && evt.source) {
            rawSources = mergeCitations(rawSources, [evt.source]);
            const sourcesSnapshot = rawSources;
            rawSearchTrace = {
              queries: rawSearchTrace?.queries ?? [],
              sources: sourcesSnapshot,
              status: 'running',
            };
            const traceSnap = { ...rawSearchTrace };
            setStreamingByConv((prev) =>
              prev[convId]
                ? {
                    ...prev,
                    [convId]: {
                      ...prev[convId],
                      searchPhase: true,
                      activeDomain: evt.activeDomain || evt.source?.domain,
                      activeFavicon: evt.activeFavicon || evt.source?.favicon,
                      status:
                        evt.text ||
                        (language === 'en'
                          ? `Checking ${evt.source?.domain}...`
                          : `Memeriksa ${evt.source?.domain}...`),
                    },
                  }
                : prev
            );
            updateConvLiveMessages(convId, (prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, sources: sourcesSnapshot, search: traceSnap }
                  : m
              )
            );
          } else if (evt.type === 'search_done') {
            if (Array.isArray(evt.sources) && evt.sources.length > 0) {
              rawSources = mergeCitations(rawSources, evt.sources);
            }
            const sourcesSnapshot = rawSources;
            const finalQueries = Array.isArray(evt.queries)
              ? evt.queries
              : rawSearchTrace?.queries ?? [];
            rawSearchTrace =
              sourcesSnapshot.length > 0 || finalQueries.length > 0
                ? {
                    queries: finalQueries,
                    sources: sourcesSnapshot,
                    durationMs: evt.durationMs,
                    status: 'done',
                  }
                : undefined;
            const traceSnap = rawSearchTrace ? { ...rawSearchTrace } : undefined;
            setStreamingByConv((prev) =>
              prev[convId]
                ? {
                    ...prev,
                    [convId]: {
                      ...prev[convId],
                      searchPhase: false,
                      activeDomain: undefined,
                      activeFavicon: undefined,
                      status: '',
                    },
                  }
                : prev
            );
            updateConvLiveMessages(convId, (prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      sources: sourcesSnapshot.length > 0 ? sourcesSnapshot : m.sources,
                      search: traceSnap,
                    }
                  : m
              )
            );
          } else if (evt.type === 'delta' && evt.text) {
            setStreamingByConv((prev) =>
              prev[convId]?.status || prev[convId]?.searchPhase
                ? {
                    ...prev,
                    [convId]: {
                      ...prev[convId],
                      status: '',
                      searchPhase: false,
                      activeDomain: undefined,
                      activeFavicon: undefined,
                    },
                  }
                : prev
            );
            rawFullText += evt.text;
          } else if (evt.type === 'reasoning' && evt.text) {
            rawReasoning += evt.text;
            const reasoningSnapshot = rawReasoning;
            updateConvLiveMessages(convId, (prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, reasoning: reasoningSnapshot } : m
              )
            );
          } else if (evt.type === 'status' && evt.text) {
            setStreamingByConv((prev) =>
              prev[convId]
                ? { ...prev, [convId]: { ...prev[convId], status: evt.text || '' } }
                : prev
            );
          } else if (evt.type === 'sources' && Array.isArray(evt.sources)) {
            rawSources = mergeCitations(rawSources, evt.sources);
            const sourcesSnapshot = rawSources;
            if (rawSearchTrace) {
              rawSearchTrace = { ...rawSearchTrace, sources: sourcesSnapshot };
            }
            const traceSnap = rawSearchTrace ? { ...rawSearchTrace } : undefined;
            updateConvLiveMessages(convId, (prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, sources: sourcesSnapshot, search: traceSnap ?? m.search }
                  : m
              )
            );
          } else if (evt.type === 'media' && evt.media?.url) {
            rawMedia = evt.media;
            const mediaSnapshot = evt.media;
            updateConvLiveMessages(convId, (prev) =>
              prev.map((m) => (m.id === assistantId ? { ...m, media: mediaSnapshot } : m))
            );
          } else if (evt.type === 'error') {
            const streamErr = new Error(
              evt.error ||
                (language === 'en'
                  ? 'Model service encountered an error.'
                  : 'Terjadi gangguan pada layanan model.')
            ) as Error & { code?: number };
            streamErr.code = typeof evt.code === 'number' ? evt.code : 502;
            throw streamErr;
          } else if (evt.type === 'done') {
            if (evt.usage) {
              usageTokens = evt.usage.totalTokens || 0;
              outputTokens = evt.usage.outputTokens || 0;
              costIdr = evt.usage.costIdr || 0;
              if (typeof evt.usage.remainingTokens === 'number') {
                nextRemainingTokens = evt.usage.remainingTokens;
              }
            }
            if (Array.isArray(evt.sources) && evt.sources.length > 0) {
              rawSources = mergeCitations(rawSources, evt.sources);
            }
          }
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) {
          buffer += decoder.decode();
          if (buffer.trim()) {
            processChunkBlock(buffer);
            buffer = '';
          }
          break;
        }
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split(/\r?\n\r?\n/);
        buffer = events.pop() ?? '';
        for (const chunk of events) {
          if (chunk.trim()) processChunkBlock(chunk);
        }
      }

      streamDone = true;
      await waitForDrain();
      stopConvRaf();

      const sanitizedFinalText = stripElicitationTags(rawFullText);

      const finalMessages = nextMessages.map((m) =>
        m.id === assistantId
          ? {
              ...m,
              content:
                sanitizedFinalText ||
                (language === 'id' ? '(Tidak ada respons.)' : '(No response.)'),
              reasoning: rawReasoning.trim() || undefined,
              sources: rawSources.length > 0 ? rawSources : undefined,
              media: rawMedia,
              search: rawSearchTrace
                ? {
                    ...rawSearchTrace,
                    sources: rawSources.length > 0 ? rawSources : rawSearchTrace.sources,
                    status: 'done' as const,
                  }
                : undefined,
              tokens: usageTokens || undefined,
              costIdr: costIdr || undefined,
              modelId: currentModel.id,
              modelName: currentModel.name,
              modelProvider: currentModel.group || currentModel.provider,
            }
          : m
      );

      setLiveConvMessages((prev) => ({ ...prev, [convId]: finalMessages }));
      persistConv(finalMessages);
      refreshMemories();
      if (usageTokens > 0) {
        onRecordUsage(
          usageTokens,
          {
            id: currentModel.id,
            name: currentModel.name,
            provider: currentModel.group || currentModel.provider,
          },
          typeof costIdr === 'number' ? costIdr : 0,
          outputTokens || undefined,
          nextRemainingTokens
        );
      }
    } catch (err: unknown) {
      stopConvRaf();
      if (err instanceof DOMException && err.name === 'AbortError') return;
      const errCode =
        typeof (err as { code?: number })?.code === 'number'
          ? (err as { code?: number }).code!
          : 502;
      const rawMsg =
        err instanceof Error
          ? err.message
          : language === 'en'
          ? 'Failed to reach model service.'
          : 'Gagal terhubung ke layanan model.';
      const cleanMsg = formatClientModelError(rawMsg, language);
      const errorMessages = nextMessages.map((m) =>
        m.id === assistantId
          ? {
              ...m,
              content: cleanMsg,
              errorCode: errCode,
              media: rawMedia,
              topupUrl: CERRA_SUPPORT_URL,
              modelId: currentModel.id,
              modelName: currentModel.name,
              modelProvider: currentModel.group || currentModel.provider,
            }
          : m
      );
      setLiveConvMessages((prev) => ({ ...prev, [convId]: errorMessages }));
      persistConv(errorMessages);
    } finally {
      clearConvStream(convId);
    }
  }

  return (
    <div
      className="animate-cerra-fullscreen fixed inset-0 z-50 flex h-dvh w-screen overflow-hidden bg-[#F7F7FF] text-[#0D1F18]"
      style={
        viewportFrame
          ? {
              top: `${viewportFrame.top}px`,
              height: `${viewportFrame.height}px`,
              bottom: 'auto',
            }
          : undefined
      }
    >
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#031B13]/30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left History Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 shrink-0 flex-col border-r border-[#E2E4EC] bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-14 items-center gap-2.5 border-b border-[#ECEEF3] px-4">
          <span className="h-7 w-7 overflow-hidden rounded-lg bg-black">
            <img
              src={CERRA_LOGO_URL}
              alt="Cerra API"
              className="h-full w-full object-cover"
            />
          </span>
          <span className="text-sm font-semibold tracking-tight text-[#064734]">
            Cerra AI
          </span>
        </div>

        <div className="p-3">
          <button
            type="button"
            onClick={startNewChat}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#064734] px-4 text-xs font-medium text-[#F7F7FF] whitespace-nowrap transition-colors hover:bg-[#043627]"
          >
            <Plus className="h-4 w-4" />
            <span>{t.newChat}</span>
          </button>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto px-2.5 pb-4">
          <p className="px-2.5 pt-1 pb-1.5 text-[11px] font-medium text-[#52605A]">
            {t.history}
          </p>
          {conversations.length === 0 ? (
            <p className="px-2.5 py-4 text-xs text-[#52605A]/75">
              {language === 'id'
                ? 'Belum ada percakapan tersimpan.'
                : 'No saved conversations yet.'}
            </p>
          ) : (
            conversations.map((conv) => {
              const active = conv.id === activeId;
              const isConvStreaming = Boolean(streamingByConv[conv.id]);
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => selectConversation(conv)}
                  className={`flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#E6F0EC] text-[#064734]'
                      : 'text-[#0D1F18] hover:bg-[#F7F7FF]'
                  }`}
                >
                  <span className="min-w-0 flex-1 truncate">
                    {deriveTopicTitle(conv.title, language)}
                  </span>
                  {isConvStreaming && (
                    <span
                      title={language === 'en' ? 'Generating in background' : 'Sedang mengetik'}
                      className="relative flex h-2 w-2 shrink-0"
                    >
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-[#064734]" />
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Bottom Profile Card with Upward Action Dropdown */}
        <div
          ref={profileMenuRef}
          className="relative p-3"
        >
          {profileMenuOpen && (
            <div className="animate-cerra-panel absolute right-3 bottom-full left-3 z-50 mb-2 overflow-hidden rounded-2xl border border-[#E2E4EC] bg-white p-1.5 shadow-[0_18px_40px_-10px_rgba(6,71,52,0.28)]">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  setSidebarOpen(false);
                  onGoTopupAdd();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#0D1F18] transition-colors hover:bg-[#F7F7FF]"
              >
                <Wallet className="h-4 w-4 text-[#064734]" />
                <span className="flex-1">{language === 'en' ? 'Top Up' : 'Isi Saldo'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  setSidebarOpen(false);
                  onExit();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#0D1F18] transition-colors hover:bg-[#F7F7FF]"
              >
                <LayoutDashboard className="h-4 w-4 text-[#064734]" />
                <span className="flex-1">{language === 'en' ? 'Dashboard' : 'Dasbor'}</span>
              </button>

              <button
                type="button"
                onClick={() => onChangeLanguage(language === 'id' ? 'en' : 'id')}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#0D1F18] transition-colors hover:bg-[#F7F7FF]"
              >
                <Languages className="h-4 w-4 text-[#064734]" />
                <span className="flex-1">{language === 'id' ? 'Bahasa' : 'Language'}</span>
                <span className="rounded-md bg-[#E6F0EC] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#064734] uppercase">
                  {language}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#0D1F18] transition-colors hover:bg-[#F7F7FF]"
              >
                {theme === 'dark' ? (
                  <Moon className="h-4 w-4 text-[#064734]" />
                ) : (
                  <Sun className="h-4 w-4 text-[#064734]" />
                )}
                <span className="flex-1">{language === 'id' ? 'Tema' : 'Theme'}</span>
                <span className="rounded-md bg-[#F7F7FF] px-2 py-0.5 text-[10px] font-medium text-[#52605A]">
                  {theme === 'dark'
                    ? language === 'id'
                      ? 'Gelap'
                      : 'Dark'
                    : language === 'id'
                    ? 'Terang'
                    : 'Light'}
                </span>
              </button>

              <div className="my-1 border-t border-[#ECEEF3]" />

              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  setClearAllModalOpen(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-[#0D1F18] transition-colors hover:bg-red-50/70 hover:text-red-700"
              >
                <Trash2 className="h-4 w-4 text-red-600" />
                <span className="flex-1">
                  {language === 'id' ? 'Hapus semua percakapan' : 'Delete all conversations'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  setSidebarOpen(false);
                  onLogout();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium text-red-600 transition-colors hover:bg-red-50/80"
              >
                <LogOut className="h-4 w-4" />
                <span className="flex-1">{language === 'en' ? 'Log out' : 'Keluar'}</span>
              </button>
            </div>
          )}

          <div className="flex items-center gap-2.5 rounded-2xl border border-[#E2E4EC] bg-[#F7F7FF]/85 p-2.5">
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border border-[#E2E4EC] bg-[#064734]">
              {!avatarFailed && profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.name}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-xs font-semibold text-[#F7F7FF]">
                  {profileInitials || 'CA'}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#0D1F18]">
                {profile.name}
              </p>
              <p className="mt-0.5 truncate font-mono text-[11px] font-medium text-[#064734] tabular-nums">
                {formatIDR(balance)}
              </p>
            </div>

            <button
              type="button"
              aria-label={language === 'en' ? 'Profile options' : 'Opsi profil'}
              aria-expanded={profileMenuOpen}
              onClick={() => {
                setProfileMenuOpen((v) => !v);
              }}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#E2E4EC] bg-white text-[#52605A] transition-colors hover:border-[#064734]/40 hover:text-[#064734]"
            >
              {profileMenuOpen ? (
                <ChevronsDownUp className="h-4 w-4 transition-transform duration-200" />
              ) : (
                <ChevronsUpDown className="h-4 w-4 transition-transform duration-200" />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Full-Screen AI Workspace with Floating Transparent Composer */}
      <div className="relative flex min-w-0 flex-1 flex-col bg-[#F7F7FF]">
        {/* Clean Minimal Top Bar with Token Counter */}
        <header className="z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#E2E4EC]/80 bg-white/95 px-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExit}
              aria-label="Back to dashboard"
              className="cerra-back-btn flex h-9 items-center gap-1.5 rounded-full border border-[#E2E4EC] bg-white px-3 text-xs font-medium text-[#0D1F18] whitespace-nowrap hover:border-[#064734]/40 hover:text-[#064734]"
            >
              <ArrowLeft className="cerra-back-icon h-3.5 w-3.5" />
              <span className="hidden sm:inline">Menu</span>
            </button>

            <button
              type="button"
              aria-label="Toggle history"
              onClick={() => setSidebarOpen((v) => !v)}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E4EC] bg-white text-[#52605A] hover:text-[#064734] lg:hidden"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>

        </header>

        {/* Scrollable Chat Messages Area with Generous Clearance Above Floating Textarea */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className={`flex-1 overflow-y-auto overscroll-contain px-4 pt-6 sm:px-8 ${
            keyboardOpen ? 'pb-40 sm:pb-44' : 'pb-48 sm:pb-52'
          }`}
        >
          <div className="mx-auto flex min-h-full w-full min-w-0 max-w-3xl flex-col">
            {messages.length === 0 ? (
              <div className="my-auto flex flex-col items-center justify-center py-8 text-center">
                <h1 className="text-2xl font-semibold tracking-tight text-[#0D1F18] sm:text-3xl">
                  {language === 'en'
                    ? `Good ${greetingPeriod}, ${detectedName}`
                    : `${
                        greetingPeriod === 'morning'
                          ? 'Selamat pagi'
                          : greetingPeriod === 'afternoon'
                          ? 'Selamat siang'
                          : greetingPeriod === 'evening'
                          ? 'Selamat sore'
                          : 'Selamat malam'
                      }, ${detectedName}`}
                </h1>
                <div className="mt-6 flex w-full max-w-2xl flex-wrap items-center justify-center gap-2.5">
                  {t.suggestions.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => void sendPrompt(sug)}
                      className="rounded-full border border-[#E2E4EC] bg-white px-4 py-2 text-xs font-medium text-[#0D1F18] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#064734]/40 hover:bg-[#E6F0EC]/60 hover:text-[#064734] active:scale-[0.98] sm:px-5 sm:py-2.5 sm:text-sm"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div ref={messagesContentRef} className="w-full min-w-0 space-y-6 pb-6">
                {messages.map((msg) => {
                  if (msg.role === 'user') {
                    return (
                      <div key={msg.id} className="animate-cerra-panel flex min-w-0 justify-end">
                        <div className="max-w-[85%] min-w-0 overflow-hidden rounded-3xl bg-[#064734] px-5 py-3 text-sm leading-relaxed text-[#F7F7FF]">
                          {msg.content && (
                            <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{msg.content}</p>
                          )}
                          {msg.attachments && msg.attachments.length > 0 && (
                            <div
                              className={`flex flex-wrap gap-1.5 ${
                                msg.content ? 'mt-2.5' : ''
                              }`}
                            >
                              {msg.attachments.map((att, idx) => (
                                <span
                                  key={`${att.name}-${idx}`}
                                  className="inline-flex max-w-[200px] items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium text-[#F7F7FF]"
                                >
                                  {att.kind === 'image' ? (
                                    <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                                  ) : (
                                    <FileText className="h-3.5 w-3.5 shrink-0" />
                                  )}
                                  <span className="truncate">{att.name}</span>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  }

                  if (msg.errorCode === 402) {
                    return (
                      <div key={msg.id} className="animate-cerra-panel w-full max-w-full min-w-0">
                        <div className="w-full max-w-full min-w-0 overflow-hidden rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-sm text-amber-950">
                          <div className="flex min-w-0 items-center gap-2 font-mono text-xs font-semibold text-amber-800">
                            <AlertTriangle className="h-4 w-4 shrink-0" />
                            <span className="truncate">
                              {language === 'en'
                                ? 'Error 402 · Payment Required'
                                : 'Galat 402 · Saldo Diperlukan'}
                            </span>
                          </div>
                          <p className="mt-2 max-w-full whitespace-pre-wrap break-words [overflow-wrap:anywhere] leading-relaxed text-[#0D1F18]">
                            {language === 'en'
                              ? 'Your token quota or balance is exhausted. Please top up first to continue chatting.'
                              : 'Token atau saldo Anda telah habis. Silakan isi saldo terlebih dahulu untuk melanjutkan percakapan.'}
                          </p>
                          <div className="mt-3.5 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={onGoTopupAdd}
                              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#064734] px-4 text-xs font-medium text-[#F7F7FF] transition-colors hover:bg-[#043627]"
                            >
                              <span>{language === 'en' ? 'Top Up Now' : 'Isi Saldo Sekarang'}</span>
                            </button>
                            <a
                              href={CERRA_SUPPORT_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-9 max-w-full items-center gap-1.5 rounded-full border border-[#064734]/25 bg-white px-4 text-xs font-medium text-[#064734] transition-colors hover:bg-[#E6F0EC]"
                            >
                              <span className="truncate">cerrapi.web.id</span>
                              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                            </a>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  if (msg.errorCode) {
                    return (
                      <div key={msg.id} className="animate-cerra-panel w-full max-w-full min-w-0">
                        <div className="w-full max-w-full min-w-0 overflow-hidden rounded-2xl border border-red-200 bg-red-50/90 p-4 text-sm text-red-950">
                          <div className="flex min-w-0 items-center gap-2 font-mono text-xs font-semibold text-red-800">
                            <AlertTriangle className="h-4 w-4 shrink-0" />
                            <span className="truncate">
                              Error {msg.errorCode} · Cerra API
                            </span>
                          </div>
                          <p className="mt-2 max-w-full whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-xs leading-relaxed text-[#0D1F18] sm:text-sm">
                            {formatClientModelError(msg.content, language)}
                          </p>
                          <div className="mt-3.5 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleRetryFromAssistant(msg.id)}
                              disabled={isStreaming}
                              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#064734] px-3.5 text-xs font-medium text-[#F7F7FF] transition-colors hover:bg-[#043627] disabled:opacity-50"
                            >
                              <span>{language === 'en' ? 'Retry' : 'Coba Lagi'}</span>
                            </button>
                            <a
                              href={CERRA_SUPPORT_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border border-red-200 bg-white px-3.5 text-xs font-medium text-red-800 transition-colors hover:bg-red-100/70"
                            >
                              <span className="truncate">cerrapi.web.id</span>
                              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                            </a>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  const isThisMsgStreaming = isStreaming && streamingMsgId === msg.id;
                  const hasReasoning = Boolean(msg.reasoning?.trim());
                  const reasoningOpen = Boolean(expandedReasoning[msg.id]);

                  const reasoningBlock = hasReasoning ? (
                    <div className={!msg.content && isThisMsgStreaming ? 'mt-2.5' : 'mb-3'}>
                      <button
                        type="button"
                        onClick={() => toggleReasoning(msg.id)}
                        aria-expanded={reasoningOpen}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E4EC] bg-transparent px-3 py-1 text-xs font-medium text-[#52605A] transition-colors hover:border-[#064734]/35 hover:text-[#064734]"
                      >
                        <span>
                          {language === 'en' ? 'Reasoning' : 'Penalaran'}
                        </span>
                        <ChevronDown
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            reasoningOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {reasoningOpen && (
                        <div className="mt-2 border-l-2 border-[#064734]/30 pl-3 text-xs leading-relaxed text-[#52605A]">
                          <p className="whitespace-pre-wrap">{msg.reasoning}</p>
                        </div>
                      )}
                    </div>
                  ) : null;

                  // Image generation & live webpage screenshot box (click to open fullscreen overlay)
                  if (msg.mediaLoading === 'image' || msg.media?.kind === 'image') {
                    const isWebScreenshot = Boolean(
                      msg.media?.label && /^https?:\/\//i.test(msg.media.label)
                    );
                    const matchedSite = isWebScreenshot && msg.media?.label
                      ? resolveSourceForUrl(msg.media.label, msg.sources)
                      : null;
                    const openImageSources = () => {
                      const sheetSources =
                        (msg.sources && msg.sources.length > 0
                          ? msg.sources
                          : msg.search?.sources) ?? [];
                      if (sheetSources.length === 0) return;
                      setSourcesSheetTarget({
                        sources: sheetSources,
                        queries: msg.search?.queries ?? [],
                      });
                    };
                    return (
                      <div key={msg.id} className="animate-cerra-panel w-full space-y-3 bg-transparent">
                        <AiImageCard
                          url={msg.media?.url}
                          alt={msg.media?.prompt}
                          loading={msg.mediaLoading === 'image'}
                          language={language}
                          variant={isWebScreenshot ? 'screenshot' : 'image'}
                          title={matchedSite?.title || matchedSite?.domain}
                          favicon={matchedSite?.favicon}
                        />
                        {!msg.content && isThisMsgStreaming ? (
                          <ThinkingIndicator
                            language={language}
                            label={liveStatus || undefined}
                          />
                        ) : msg.content ? (
                          <StreamingResponse
                            status={isThisMsgStreaming ? 'streaming' : 'complete'}
                            copyText={msg.content}
                            sources={msg.sources}
                            onOpenSourcesSheet={
                              msg.sources && msg.sources.length > 0 ? openImageSources : undefined
                            }
                            feedback={msg.feedback ?? null}
                            onFeedbackChange={(next) => handleFeedbackChange(msg.id, next)}
                            language={language}
                            metaText={
                              msg.tokens
                                ? `${msg.tokens.toLocaleString(language === 'en' ? 'en-US' : 'id-ID')} token`
                                : undefined
                            }
                            costText={msg.costIdr ? formatIDR(msg.costIdr) : undefined}
                          >
                            <MarkdownRenderer
                              content={msg.content}
                              uiLanguage={language}
                              streaming={isThisMsgStreaming}
                              sources={msg.sources}
                            />
                          </StreamingResponse>
                        ) : null}
                      </div>
                    );
                  }

                  // Video generation box
                  if (msg.mediaLoading === 'video' || msg.media?.kind === 'video') {
                    return (
                      <div key={msg.id} className="animate-cerra-panel w-full space-y-2.5 bg-transparent">
                        {msg.mediaLoading === 'video' || !msg.media?.url ? (
                          <div className="cerra-skeleton-shimmer flex aspect-video w-full max-w-[440px] flex-col items-center justify-center rounded-2xl border border-[#E2E4EC] p-4 text-center">
                            <span className="h-8 w-8 animate-spin rounded-full border-2 border-[#064734]/20 border-t-[#064734]" />
                            <p className="mt-3 text-xs font-medium text-[#52605A]">
                              {language === 'en' ? 'Generating video...' : 'Sedang membuat video...'}
                            </p>
                          </div>
                        ) : (
                          <div className="w-full max-w-[460px] overflow-hidden rounded-2xl border border-[#E2E4EC] bg-black">
                            <video
                              src={msg.media.url}
                              controls
                              playsInline
                              className="w-full"
                            />
                            <div className="flex items-center justify-end bg-white px-3 py-2">
                              <a
                                href={msg.media.url}
                                download={`cerra-video-${Date.now()}.mp4`}
                                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-[#064734] hover:bg-[#E6F0EC]"
                              >
                                <Download className="h-3.5 w-3.5" />
                                <span>{language === 'en' ? 'Download' : 'Unduh'}</span>
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  }

                  // Speech (TTS) or Music player box
                  if (
                    msg.mediaLoading === 'audio' ||
                    msg.mediaLoading === 'music' ||
                    msg.media?.kind === 'audio' ||
                    msg.media?.kind === 'music'
                  ) {
                    const isMusic = msg.mediaLoading === 'music' || msg.media?.kind === 'music';
                    return (
                      <div key={msg.id} className="animate-cerra-panel w-full space-y-2 bg-transparent">
                        {msg.mediaLoading || !msg.media?.url ? (
                          <div className="cerra-skeleton-shimmer flex h-20 w-full max-w-[380px] items-center gap-3 rounded-2xl border border-[#E2E4EC] px-4">
                            <span className="h-6 w-6 shrink-0 animate-spin rounded-full border-2 border-[#064734]/20 border-t-[#064734]" />
                            <p className="text-xs font-medium text-[#52605A]">
                              {isMusic
                                ? language === 'en'
                                  ? 'Composing music...'
                                  : 'Sedang membuat musik...'
                                : language === 'en'
                                ? 'Generating voice...'
                                : 'Sedang membuat suara...'}
                            </p>
                          </div>
                        ) : (
                          <div className="w-full max-w-[400px] space-y-2.5 rounded-2xl border border-[#E2E4EC] bg-white p-3.5">
                            <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#064734]">
                                {isMusic ? <Music className="h-3.5 w-3.5" /> : <AudioLines className="h-3.5 w-3.5" />}
                                <span>
                                  {msg.media.label ||
                                    (isMusic
                                      ? language === 'en'
                                        ? 'AI Music'
                                        : 'Musik AI'
                                      : language === 'en'
                                      ? 'AI Voice'
                                      : 'Suara AI')}
                                </span>
                              </span>
                              <a
                                href={msg.media.url}
                                download={`cerra-${isMusic ? 'music' : 'voice'}-${Date.now()}.${msg.media.mimeType.includes('wav') ? 'wav' : 'mp3'}`}
                                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-[#064734] hover:bg-[#E6F0EC]"
                              >
                                <Download className="h-3 w-3" />
                                <span>{language === 'en' ? 'Download' : 'Unduh'}</span>
                              </a>
                            </div>
                            <audio src={msg.media.url} controls className="w-full h-9" />
                          </div>
                        )}
                        {msg.content && (
                          <div className="cerra-prose w-full">
                            <MarkdownRenderer
                              content={msg.content}
                              uiLanguage={language}
                              streaming={false}
                              sources={msg.sources}
                            />
                          </div>
                        )}
                      </div>
                    );
                  }

                  const openMsgSourcesSheet = () => {
                    const sheetSources =
                      (msg.sources && msg.sources.length > 0
                        ? msg.sources
                        : msg.search?.sources) ?? [];
                    if (sheetSources.length === 0) return;
                    setSourcesSheetTarget({
                      sources: sheetSources,
                      queries: msg.search?.queries ?? [],
                    });
                  };

                  const searchTraceBlock = msg.search ? (
                    <WebSearchTrace
                      trace={msg.search}
                      language={language}
                      onOpenSourcesSheet={
                        (msg.sources?.length || msg.search.sources?.length || 0) > 0
                          ? openMsgSourcesSheet
                          : undefined
                      }
                    />
                  ) : null;

                  return (
                    <div key={msg.id} className="animate-cerra-panel w-full bg-transparent">
                      {!msg.content && isThisMsgStreaming ? (
                        <div className="bg-transparent">
                          <div className="flex flex-wrap items-center gap-2.5 bg-transparent">
                            <ThinkingIndicator
                              language={language}
                              searchPhase={liveSearchPhase}
                              activeDomain={liveActiveDomain}
                              activeFavicon={liveActiveFavicon}
                              label={
                                msg.mediaLoading === 'transcribe'
                                  ? language === 'en'
                                    ? 'Transcribing audio...'
                                    : 'Sedang mentranskrip audio...'
                                  : liveStatus || undefined
                              }
                            />
                            {msg.sources && msg.sources.length > 0 && (
                              <button
                                type="button"
                                onClick={openMsgSourcesSheet}
                                aria-label={
                                  language === 'en'
                                    ? `View ${msg.sources.length} search results`
                                    : `Lihat ${msg.sources.length} hasil pencarian`
                                }
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E4EC] bg-white px-2 py-0.5 text-[11px] font-medium text-[#52605A] transition-colors hover:border-[#064734]/40 hover:text-[#064734]"
                              >
                                <CitationStack sources={msg.sources} />
                                <span className="tabular-nums">{msg.sources.length}</span>
                              </button>
                            )}
                          </div>
                          {searchTraceBlock}
                          {reasoningBlock}
                        </div>
                      ) : (
                        <div className="bg-transparent">
                          {searchTraceBlock}
                          {reasoningBlock}
                          <StreamingResponse
                            status={isThisMsgStreaming ? 'streaming' : 'complete'}
                            copyText={msg.content}
                            onRetry={
                              isStreaming
                                ? undefined
                                : () => handleRetryFromAssistant(msg.id)
                            }
                            sources={msg.sources}
                            onOpenSourcesSheet={
                              msg.sources && msg.sources.length > 0
                                ? openMsgSourcesSheet
                                : undefined
                            }
                            feedback={msg.feedback ?? null}
                            onFeedbackChange={(next) =>
                              handleFeedbackChange(msg.id, next)
                            }
                            language={language}
                            metaText={
                              msg.tokens
                                ? `${msg.tokens.toLocaleString(language === 'en' ? 'en-US' : 'id-ID')} ${
                                    language === 'en'
                                      ? msg.tokens === 1
                                        ? 'token'
                                        : 'tokens'
                                      : 'token'
                                  }`
                                : undefined
                            }
                            costText={msg.costIdr ? formatIDR(msg.costIdr) : undefined}
                          >
                            <MarkdownRenderer
                              content={msg.content}
                              uiLanguage={language}
                              streaming={isThisMsgStreaming}
                              sources={msg.sources}
                            />
                          </StreamingResponse>
                        </div>
                      )}
                    </div>
                  );
                })}
                <div className="h-6 shrink-0" aria-hidden="true" />
              </div>
            )}

            {streamError && (
              <div className="mt-4 w-full max-w-full min-w-0 overflow-hidden rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 break-words [overflow-wrap:anywhere]">
                {formatClientModelError(streamError, language)}
              </div>
            )}
          </div>
        </div>

        {/* Floating Composer with FULLY Transparent Backdrop */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-transparent px-3 pt-2 transition-[padding] duration-150 sm:px-6"
          style={{
            paddingBottom: keyboardOpen
              ? '0.625rem'
              : 'max(1rem, env(safe-area-inset-bottom, 0px))',
          }}
        >
          <div className="pointer-events-auto mx-auto max-w-3xl">
            {showScrollDown && messages.length > 0 && (
              <div className="mb-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => scrollToBottom(true)}
                  aria-label={language === 'en' ? 'Scroll to bottom' : 'Gulir ke bawah'}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E2E4EC] bg-white/95 px-3 text-xs font-medium text-[#064734] shadow-[0_8px_20px_-6px_rgba(6,71,52,0.22)] backdrop-blur-md transition-all hover:border-[#064734]/40 hover:bg-[#E6F0EC]"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                  <span>{language === 'en' ? 'Latest' : 'Ke Bawah'}</span>
                </button>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,audio/*,.txt,.md,.json,.csv,.js,.jsx,.ts,.tsx,.mjs,.cjs,.py,.html,.css,.sql,.xml,.yaml,.yml,.svg,.log,.env,.sh,.go,.rs,.java,.kt,.php,.rb,.toml,.ini"
              onChange={(e) => void handleFilesSelected(e)}
              className="hidden"
            />

            {toolMode !== 'chat' && (
              <div className="mb-2 flex items-center justify-between rounded-2xl border border-[#064734]/20 bg-[#E6F0EC]/95 px-3.5 py-2 text-xs text-[#064734] shadow-sm backdrop-blur-md">
                <span className="inline-flex items-center gap-2 font-medium">
                  {toolMode === 'image' && <ImageIcon className="h-3.5 w-3.5" />}
                  {toolMode === 'video' && <Film className="h-3.5 w-3.5" />}
                  {toolMode === 'speech' && <AudioLines className="h-3.5 w-3.5" />}
                  {toolMode === 'transcribe' && <Mic className="h-3.5 w-3.5" />}
                  {toolMode === 'music' && <Music className="h-3.5 w-3.5" />}
                  <span>
                    {language === 'en'
                      ? TOOL_MODE_META[toolMode].labelEn
                      : TOOL_MODE_META[toolMode].labelId}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectToolMode('chat')}
                  className="ml-2 inline-flex items-center gap-1 font-medium hover:underline"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>{language === 'en' ? 'Exit' : 'Kembali'}</span>
                </button>
              </div>
            )}

            {focusModel && (
              <div className="mb-2 flex items-center justify-between rounded-2xl border border-[#064734]/15 bg-[#E6F0EC]/95 px-3.5 py-2 text-xs text-[#064734] shadow-sm backdrop-blur-md">
                <span className="truncate font-mono">
                  {t.contextLabel}: {focusModel}
                </span>
                <button
                  type="button"
                  onClick={onClearFocusModel}
                  className="ml-2 inline-flex items-center gap-1 font-sans font-medium hover:underline"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>{t.clearContext}</span>
                </button>
              </div>
            )}

            {attachments.length > 0 && (
              <div className="mb-2 flex flex-wrap items-center gap-2">
                {attachments.map((att) => (
                  <span
                    key={att.id}
                    className="inline-flex max-w-[220px] items-center gap-1.5 rounded-full border border-[#E2E4EC] bg-white/95 px-2.5 py-1 text-xs text-[#0D1F18] shadow-sm backdrop-blur-md"
                  >
                    {att.kind === 'image' && att.previewUrl ? (
                      <img
                        src={att.previewUrl}
                        alt={att.name}
                        className="h-4 w-4 shrink-0 rounded-sm object-cover"
                      />
                    ) : att.kind === 'image' ? (
                      <ImageIcon className="h-3.5 w-3.5 shrink-0 text-[#064734]" />
                    ) : (
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[#064734]" />
                    )}
                    <span className="truncate">{att.name}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${att.name}`}
                      onClick={() => removeAttachment(att.id)}
                      className="ml-0.5 shrink-0 rounded-full p-0.5 text-[#52605A] hover:bg-[#F7F7FF] hover:text-[#0D1F18]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Floating Pill/Card Textarea */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendPrompt();
              }}
              className="relative rounded-3xl border border-[#D4D9D6]/85 bg-white/92 shadow-[0_18px_46px_-12px_rgba(6,71,52,0.26),0_4px_14px_-4px_rgba(13,31,24,0.08)] ring-1 ring-[#064734]/[0.05] backdrop-blur-xl transition-all duration-200 focus-within:-translate-y-0.5 focus-within:border-[#064734]/80 focus-within:bg-white focus-within:shadow-[0_22px_52px_-12px_rgba(6,71,52,0.32),0_6px_18px_-4px_rgba(13,31,24,0.10)]"
            >
              <textarea
                ref={textareaRef}
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onPaste={handleTextareaPaste}
                onFocus={() => {
                  window.setTimeout(() => {
                    if (isNearBottomRef.current) {
                      scrollToBottom(true);
                    }
                  }, 180);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void sendPrompt();
                  }
                }}
                placeholder={
                  toolMode !== 'chat'
                    ? language === 'en'
                      ? TOOL_MODE_META[toolMode].placeholderEn
                      : TOOL_MODE_META[toolMode].placeholderId
                    : language === 'en'
                    ? 'Ask or attach anything...'
                    : 'Tanya atau kirim apa saja...'
                }
                className="block max-h-[168px] min-h-[48px] w-full resize-none bg-transparent px-4 pt-3 pb-1 text-base leading-relaxed text-[#0D1F18] placeholder:text-[#52605A]/70 focus:outline-none sm:px-5 sm:text-[15px]"
              />

              {/* Bottom Toolbar: + Menu, Model Selector, Deep Research Icon-Only (when active), Send */}
              <div className="flex items-center justify-between gap-2 px-3 pb-2.5 pt-1 sm:px-4">
                <div className="flex min-w-0 items-center gap-1.5">
                  {/* + Button with Upward Dropdown */}
                  <div ref={plusMenuRef} className="relative shrink-0">
                    <button
                      type="button"
                      aria-label={language === 'en' ? 'Add attachment or tool' : 'Tambah file atau alat'}
                      aria-expanded={plusMenuOpen}
                      onClick={() => {
                        setModelMenuOpen(false);
                        setPlusMenuOpen((v) => !v);
                      }}
                      className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all duration-150 active:scale-95 ${
                        plusMenuOpen || attachments.length > 0
                          ? 'border-[#064734]/40 bg-[#E6F0EC] text-[#064734]'
                          : 'border-[#E2E4EC] bg-[#F7F7FF] text-[#0D1F18] hover:border-[#064734]/40 hover:bg-[#E6F0EC]/55 hover:text-[#064734]'
                      }`}
                    >
                      <Plus
                        className={`h-4 w-4 transition-transform duration-200 ${
                          plusMenuOpen ? 'rotate-45' : ''
                        }`}
                      />
                    </button>

                    {plusMenuOpen && (
                      <div className="animate-cerra-panel absolute bottom-12 left-0 z-50 w-56 overflow-hidden rounded-2xl border border-[#E2E4EC] bg-white p-1.5 shadow-[0_18px_40px_-10px_rgba(6,71,52,0.28)]">
                        <button
                          type="button"
                          onClick={() => {
                            setPlusMenuOpen(false);
                            fileInputRef.current?.click();
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#0D1F18] transition-colors hover:bg-[#F7F7FF]"
                        >
                          <Paperclip className="h-4 w-4 text-[#064734]" />
                          <span className="flex-1">{language === 'en' ? 'File' : 'Berkas'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeepResearch((v) => !v);
                            setPlusMenuOpen(false);
                          }}
                          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors ${
                            deepResearch
                              ? 'bg-[#E6F0EC] text-[#064734]'
                              : 'text-[#0D1F18] hover:bg-[#F7F7FF]'
                          }`}
                        >
                          <Globe className="h-4 w-4 text-[#064734]" />
                          <span className="flex-1">
                            {language === 'en' ? 'Deep Research' : 'Riset Mendalam'}
                          </span>
                          {deepResearch && <Check className="h-3.5 w-3.5 text-[#064734]" />}
                        </button>

                        <div className="my-1 border-t border-[#ECEEF3]" />

                        {(
                          [
                            {
                              key: 'image' as const,
                              label: language === 'en' ? 'Create Image' : 'Buat Gambar',
                              Icon: ImageIcon,
                              soon: false,
                            },
                            {
                              key: 'video' as const,
                              label: language === 'en' ? 'Create Video' : 'Buat Video',
                              Icon: Film,
                              soon: true,
                            },
                            {
                              key: 'transcribe' as const,
                              label: language === 'en' ? 'Transcribe Audio' : 'Transkripsi Audio',
                              Icon: Mic,
                              soon: true,
                            },
                            {
                              key: 'music' as const,
                              label: language === 'en' ? 'Create Music' : 'Buat Musik',
                              Icon: Music,
                              soon: true,
                            },
                            {
                              key: 'speech' as const,
                              label: language === 'en' ? 'Create Voice' : 'Buat Suara',
                              Icon: AudioLines,
                              soon: false,
                            },
                          ] as const
                        ).map(({ key, label, Icon, soon }) => {
                          const active = !soon && toolMode === key;
                          return (
                            <button
                              key={key}
                              type="button"
                              disabled={soon}
                              aria-disabled={soon}
                              onClick={() => {
                                if (soon) return;
                                handleSelectToolMode(active ? 'chat' : key);
                              }}
                              className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors ${
                                soon
                                  ? 'cursor-not-allowed text-[#52605A]/75 opacity-70'
                                  : active
                                  ? 'bg-[#E6F0EC] text-[#064734]'
                                  : 'text-[#0D1F18] hover:bg-[#F7F7FF]'
                              }`}
                            >
                              <Icon
                                className={`h-4 w-4 shrink-0 ${
                                  soon ? 'text-[#52605A]/70' : 'text-[#064734]'
                                }`}
                              />
                              <span className="flex-1 truncate">{label}</span>
                              {soon ? (
                                <span className="shrink-0 rounded-md bg-[#E2E4EC]/80 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#52605A]">
                                  {language === 'en' ? 'Soon' : 'Segera'}
                                </span>
                              ) : active ? (
                                <Check className="h-3.5 w-3.5 text-[#064734]" />
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Model Selector (Grouped by family: Qwen, Meta, Google, Cohere, NVIDIA, etc.) */}
                  <div ref={menuContainerRef} className="relative min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        setPlusMenuOpen(false);
                        setModelMenuOpen((v) => !v);
                      }}
                      className="inline-flex h-9 max-w-[180px] items-center gap-2 rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-2.5 pr-3 text-xs font-medium text-[#0D1F18] transition-colors hover:border-[#064734]/40 hover:bg-[#E6F0EC]/55 sm:max-w-[260px]"
                    >
                      {selectedModel ? (
                        <>
                          <ProviderLogo
                            provider={selectedModel.group || selectedModel.provider}
                            modelId={selectedModel.id}
                            size="sm"
                          />
                          <span className="truncate">{cleanModelName(selectedModel.name)}</span>
                          {selectedModel.status === 'maintenance' && (
                            <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold text-amber-800">
                              {language === 'en' ? 'Maintenance' : 'Pemeliharaan'}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="truncate text-[#52605A]">
                          {language === 'id' ? 'Belum ada model' : 'No active model'}
                        </span>
                      )}
                      <ChevronDown
                        className={`h-3.5 w-3.5 shrink-0 text-[#52605A] transition-transform duration-200 ${
                          modelMenuOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {modelMenuOpen && (
                      <div className="animate-cerra-panel absolute bottom-12 left-0 z-50 w-[min(86vw,350px)] overflow-hidden rounded-2xl border border-[#E2E4EC] bg-white shadow-[0_18px_40px_-10px_rgba(6,71,52,0.28)]">
                        <div className="border-b border-[#ECEEF3] p-2.5">
                          <div className="relative">
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#52605A]" />
                            <input
                              type="text"
                              value={modelSearch}
                              onChange={(e) => setModelSearch(e.target.value)}
                              placeholder={
                                language === 'id' ? 'Cari model atau grup...' : 'Search model or group...'
                              }
                              className="h-9 w-full rounded-xl border border-[#E2E4EC] bg-[#F7F7FF]/70 pr-3 pl-8 text-xs text-[#0D1F18] placeholder:text-[#52605A]/70 focus:border-[#064734] focus:bg-white focus:outline-none"
                            />
                          </div>
                          <p className="mt-1.5 px-1 text-[10px] font-medium text-[#52605A] tabular-nums">
                            {groupedModels.reduce((acc, g) => acc + g.models.length, 0)} / {activeModelPool.length} model
                          </p>
                        </div>

                        <div className="max-h-[min(52dvh,380px)] overflow-y-auto p-1.5">
                          {groupedModels.map((grp) => (
                            <div key={grp.slug} className="mb-1.5 last:mb-0">
                              <p className="flex items-center justify-between px-2.5 pt-2 pb-1 text-[10px] font-semibold tracking-wider text-[#52605A] uppercase">
                                <span>{grp.label}</span>
                                <span className="font-mono tabular-nums">{grp.models.length}</span>
                              </p>
                              {grp.models.map((m) => {
                                const active = Boolean(selectedModel && m.id === selectedModel.id);
                                const isMaint = m.status === 'maintenance';
                                return (
                                  <button
                                    key={m.id}
                                    type="button"
                                    disabled={isMaint}
                                    onClick={() => {
                                      setSelectedModelId(m.id);
                                      setModelMenuOpen(false);
                                      setModelSearch('');
                                    }}
                                    className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors ${
                                      isMaint
                                        ? 'cursor-not-allowed opacity-55'
                                        : active
                                        ? 'bg-[#E6F0EC] text-[#064734]'
                                        : 'text-[#0D1F18] hover:bg-[#F7F7FF]'
                                    }`}
                                  >
                                    <ProviderLogo provider={grp.slug} modelId={m.id} size="sm" />
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1.5">
                                        <p className="truncate text-xs font-semibold">
                                          {cleanModelName(m.name)}
                                        </p>
                                        {isMaint && (
                                          <span className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold text-amber-800">
                                            {language === 'en' ? 'Maintenance' : 'Pemeliharaan'}
                                          </span>
                                        )}
                                      </div>
                                      <p className="truncate font-mono text-[10px] text-[#52605A]">
                                        {formatTokens(m.contextLength)} ctx
                                      </p>
                                    </div>
                                    {active && !isMaint && (
                                      <Check className="h-4 w-4 shrink-0 text-[#064734]" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          ))}
                          {groupedModels.length === 0 && (
                            <p className="px-3 py-6 text-center text-xs text-[#52605A]">
                              {language === 'id' ? 'Model tidak ditemukan.' : 'No models found.'}
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Icon-only Deep Research indicator right next to Model Selector */}
                  {deepResearch && (
                    <button
                      type="button"
                      onClick={() => setDeepResearch(false)}
                      title={
                        language === 'en'
                          ? 'Deep Research active (click to turn off)'
                          : 'Riset Mendalam aktif (klik untuk mematikan)'
                      }
                      aria-label={
                        language === 'en'
                          ? 'Turn off Deep Research'
                          : 'Matikan Riset Mendalam'
                      }
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#064734]/30 bg-[#E6F0EC] text-[#064734] transition-all duration-150 hover:bg-[#064734] hover:text-[#F7F7FF] active:scale-95"
                    >
                      <Globe className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Send Button */}
                <button
                  type="submit"
                  disabled={isStreaming || (!input.trim() && attachments.length === 0)}
                  aria-label={t.send}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#064734] text-[#F7F7FF] transition-all duration-150 hover:bg-[#043627] active:scale-95 disabled:cursor-not-allowed disabled:bg-[#064734]/35"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {clearAllModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="clear-all-conversations-title"
            onClick={() => setClearAllModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-fadeIn"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-[#E2E4EC] bg-white p-6 shadow-2xl"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                <AlertTriangle className="h-6 w-6" />
              </div>

              <h2
                id="clear-all-conversations-title"
                className="text-lg font-semibold text-[#0D1F18]"
              >
                {language === 'id'
                  ? 'Hapus semua percakapan secara permanen?'
                  : 'Permanently delete all conversations?'}
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-[#52605A]">
                {language === 'id'
                  ? 'Seluruh riwayat obrolan Anda di Cerra AI akan dihapus permanen dan tidak dapat dipulihkan kembali.'
                  : 'All of your conversation history in Cerra AI will be permanently erased and cannot be recovered.'}
              </p>

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setClearAllModalOpen(false)}
                  className="h-10 rounded-full border border-[#E2E4EC] bg-white px-5 text-xs font-medium text-[#0D1F18] transition-colors hover:bg-[#F7F7FF]"
                >
                  {language === 'id' ? 'Batal' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    for (const rafId of activeRafsRef.current.values()) {
                      window.cancelAnimationFrame(rafId);
                    }
                    activeRafsRef.current.clear();
                    for (const ctrl of activeControllersRef.current.values()) {
                      ctrl.abort();
                    }
                    activeControllersRef.current.clear();
                    setStreamingByConv({});
                    setClearAllModalOpen(false);
                    setProfileMenuOpen(false);
                    setActiveId(null);
                    setLiveConvMessages({});
                    setStreamError('');
                    onClearAllConversations();
                    setSidebarOpen(false);
                  }}
                  className="h-10 rounded-full bg-red-600 px-5 text-xs font-semibold text-white transition-colors hover:bg-red-700"
                >
                  {language === 'id' ? 'Hapus Permanen' : 'Delete Permanently'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
      <WebSearchSourcesSheet
        open={Boolean(sourcesSheetTarget)}
        onClose={() => setSourcesSheetTarget(null)}
        sources={sourcesSheetTarget?.sources ?? []}
        queries={sourcesSheetTarget?.queries ?? []}
        language={language}
      />
    </div>
  );
}
