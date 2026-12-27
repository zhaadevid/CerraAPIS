import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Copy,
  Check,
  X,
  MessageSquareText,
  AlertCircle,
  Layers,
  Wrench,
  ArrowRight,
  ArrowLeft,
  FileText,
  Image as ImageIcon,
  Video,
  Volume2,
  Brain,
  Code2,
  Globe,
  Blocks,
  Coins,
  Maximize2,
  Cpu,
  BarChart3,
} from 'lucide-react';
import { ModelsGridSkeleton } from './ScreenSkeleton';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type {
  CerraModel,
  ChatConversation,
  Language,
  ModelsResponse,
  ModelsTierFilter,
  TopModelUsage,
} from '../lib/types';
import { ParticleMeshBg } from './ParticleMeshBg';
import { formatTokens, formatRelativeDate } from '../lib/store';
import { getCopy } from '../lib/i18n';
import {
  cleanModelName,
  DEFAULT_USD_TO_IDR,
  formatGroupLabel,
  formatPerMillionIdr,
  normalizeGroupSlug,
  sanitizeModelDescription,
  stripFreeSuffix,
} from '../lib/modelGroups';
import { ProviderLogo } from './ProviderLogo';

interface ModelsViewProps {
  language: Language;
  tierFilter?: ModelsTierFilter;
  topModels?: TopModelUsage[];
  conversations?: ChatConversation[];
  onDiscussModel: (model: CerraModel) => void;
}

const MODELS_PER_PAGE = 20;

function isPaidCatalogModel(model: CerraModel): boolean {
  if (model.tier === 'paid') return true;
  if (model.tier === 'free') return false;
  return Number(model.inputPrice) > 0 || Number(model.outputPrice) > 0;
}

interface ModelDailyUsagePoint {
  date: string;
  label: string;
  requests: number;
  tokens: number;
}

function TextLetterIcon({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5.5 6h13M12 6v12.5" />
    </svg>
  );
}

function getModalityInfo(mod: string, lang: Language) {
  const m = mod.toLowerCase();
  if (m === 'image') {
    return { Icon: ImageIcon, label: lang === 'en' ? 'Image' : 'Gambar' };
  }
  if (m === 'video') {
    return { Icon: Video, label: 'Video' };
  }
  if (m === 'audio') {
    return { Icon: Volume2, label: 'Audio' };
  }
  if (m === 'file') {
    return { Icon: FileText, label: 'File' };
  }
  return { Icon: TextLetterIcon, label: lang === 'en' ? 'Text' : 'Teks' };
}

function getModelCapabilityIcons(model: CerraModel, lang: Language) {
  const rawCaps = new Set<string>(model.capabilities ?? []);
  const lower = `${model.id} ${model.name}`.toLowerCase();

  if (/r1|reason|think|intellect/i.test(lower)) rawCaps.add('reasoning');
  if (/coder|codestral|\bcode\b/i.test(lower)) rawCaps.add('code');

  const catalog: Array<{ key: string; Icon: typeof Brain; label: string }> = [
    { key: 'reasoning', Icon: Brain, label: lang === 'en' ? 'Reasoning' : 'Penalaran' },
    { key: 'code', Icon: Code2, label: 'Coding' },
    { key: 'tools', Icon: Blocks, label: 'Tools' },
    { key: 'web_search', Icon: Globe, label: 'Web Search' },
  ];

  const extras = catalog.filter((item) => rawCaps.has(item.key));
  if (extras.length > 0) return extras;
  return [
    {
      key: 'chat',
      Icon: MessageSquareText,
      label: lang === 'en' ? 'General Conversation' : 'Percakapan Umum',
    },
  ];
}

function buildModelUsageSeries(
  modelId: string,
  language: Language,
  conversations: ChatConversation[],
  topModels: TopModelUsage[]
): { series: ModelDailyUsagePoint[]; totalRequests: number; totalTokens: number } {
  const days = 14;
  const monthNames =
    language === 'en'
      ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      : ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  const map = new Map<string, ModelDailyUsagePoint>();
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const dateKey = `${yyyy}-${mm}-${dd}`;
    map.set(dateKey, {
      date: dateKey,
      label: `${d.getDate()} ${monthNames[d.getMonth()]}`,
      requests: 0,
      tokens: 0,
    });
  }

  let msgRequests = 0;
  let msgTokens = 0;

  for (const conv of conversations) {
    for (const msg of conv.messages) {
      if (msg.role !== 'assistant') continue;
      const msgModel = msg.modelId || conv.selectedModel;
      if (msgModel !== modelId) continue;

      msgRequests += 1;
      msgTokens += msg.tokens ?? 0;

      const parsed = new Date(msg.timestamp);
      if (Number.isNaN(parsed.getTime())) continue;
      const key = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(parsed.getDate()).padStart(2, '0')}`;
      const bucket = map.get(key);
      if (bucket) {
        bucket.requests += 1;
        bucket.tokens += msg.tokens ?? 0;
      }
    }
  }

  const agg = topModels.find((m) => m.id === modelId);
  const totalRequests = Math.max(msgRequests, agg?.requests ?? 0);
  const totalTokens = Math.max(msgTokens, agg?.tokens ?? 0);

  // If aggregate usage exists without individual message timestamps, anchor onto today's bucket
  if (msgRequests === 0 && totalRequests > 0) {
    const keys = Array.from(map.keys());
    const todayKey = keys[keys.length - 1];
    const todayBucket = todayKey ? map.get(todayKey) : undefined;
    if (todayBucket) {
      todayBucket.requests = totalRequests;
      todayBucket.tokens = totalTokens;
    }
  }

  return {
    series: Array.from(map.values()),
    totalRequests,
    totalTokens,
  };
}

function ModelUsageTooltip({
  active,
  payload,
  language,
}: {
  active?: boolean;
  payload?: Array<{ payload: ModelDailyUsagePoint }>;
  language: Language;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  return (
    <div className="rounded-xl border border-[#E2E4EC] bg-white px-3.5 py-2.5 shadow-[0_8px_24px_-6px_rgba(6,71,52,0.16)]">
      <p className="text-[11px] font-medium text-[#52605A]">{point.label}</p>
      <p className="mt-1 font-mono text-sm font-semibold text-[#064734] tabular-nums">
        {point.requests.toLocaleString(language === 'id' ? 'id-ID' : 'en-US')}{' '}
        {language === 'id' ? 'permintaan' : 'requests'}
      </p>
      <p className="mt-0.5 font-mono text-[11px] text-[#52605A] tabular-nums">
        {formatTokens(point.tokens)} token
      </p>
    </div>
  );
}

export function ModelsView({
  language,
  tierFilter = 'all',
  topModels = [],
  conversations = [],
  onDiscussModel,
}: ModelsViewProps) {
  const t = getCopy(language).models;

  const [data, setData] = useState<ModelsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [searchInput, setSearchInput] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [provider, setProvider] = useState<string>('all');
  const [providerOverlayOpen, setProviderOverlayOpen] = useState<boolean>(false);
  const [providerSearch, setProviderSearch] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<CerraModel | null>(null);
  const [modalityHint, setModalityHint] = useState<string>('');
  const [capabilityHint, setCapabilityHint] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string>('');
  const topRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setModalityHint('');
    setCapabilityHint('');
  }, [selectedModel?.id]);

  useEffect(() => {
    setPage(1);
    setProvider('all');
  }, [tierFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearchQuery(searchInput.trim());
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  // Prevent background scroll and allow Escape to close provider sheet or full-screen detail view
  useEffect(() => {
    if (!providerOverlayOpen && !selectedModel) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (providerOverlayOpen) {
          setProviderOverlayOpen(false);
        } else if (selectedModel) {
          setSelectedModel(null);
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [providerOverlayOpen, selectedModel]);

  const loadModels = useCallback(
    async (
      targetPage: number,
      q: string,
      prov: string,
      tier: ModelsTierFilter,
      refresh = false
    ) => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          limit: String(MODELS_PER_PAGE),
        });
        if (tier && tier !== 'all') params.set('tier', tier);
        if (q) params.set('q', q);
        if (prov && prov !== 'all') params.set('provider', prov);
        if (refresh) params.set('refresh', '1');

        const res = await fetch(`/api/models?${params.toString()}`);
        const json = (await res.json()) as ModelsResponse & { error?: string };
        if (!res.ok) {
          throw new Error(json.error || `HTTP ${res.status}`);
        }
        setData(json);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : t.errorTitle);
      } finally {
        setLoading(false);
      }
    },
    [t.errorTitle]
  );

  useEffect(() => {
    void loadModels(page, searchQuery, provider, tierFilter);
  }, [page, searchQuery, provider, tierFilter, loadModels]);

  // Poll real-time provider health & catalog revision every 2s
  useEffect(() => {
    let cancelled = false;
    let lastRevision: number | null = null;
    let lastTotalActive: number | null = null;
    let inFlight = false;

    const refetchCatalogPage = () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(MODELS_PER_PAGE),
      });
      if (tierFilter && tierFilter !== 'all') params.set('tier', tierFilter);
      if (searchQuery) params.set('q', searchQuery);
      if (provider && provider !== 'all') params.set('provider', provider);

      fetch(`/api/models?${params.toString()}`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((json: (ModelsResponse & { revision?: number }) | null) => {
          if (!cancelled && json && Array.isArray(json.items)) {
            setData(json);
          }
        })
        .catch(() => {
          // Silent background sync
        });

      if (selectedModel) {
        fetch('/api/models?page=1&limit=1000', { cache: 'no-store' })
          .then((r) => (r.ok ? r.json() : null))
          .then((allJson: ModelsResponse | null) => {
            if (cancelled || !allJson || !Array.isArray(allJson.items)) return;
            const liveMatch = allJson.items.find((m) => m.id === selectedModel.id);
            setSelectedModel(liveMatch ?? null);
          })
          .catch(() => {});
      }
    };

    const probeHealth = () => {
      if (cancelled || inFlight || document.visibilityState !== 'visible') return;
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
            if (cancelled || !health?.ok) return;
            const nextRev = typeof health.revision === 'number' ? health.revision : null;
            const nextCount = typeof health.totalActive === 'number' ? health.totalActive : null;
            const catalogChanged =
              (lastRevision !== null && nextRev !== null && nextRev !== lastRevision) ||
              (lastTotalActive !== null && nextCount !== null && nextCount !== lastTotalActive);

            if (nextRev !== null) lastRevision = nextRev;
            if (nextCount !== null) lastTotalActive = nextCount;

            if (health.statuses) {
              const statuses = health.statuses;
              setData((prev) => {
                if (!prev) return prev;
                let anyRemoved = false;
                let anyStatusDiff = false;
                const nextItems = prev.items
                  .filter((m) => {
                    if (!(m.id in statuses)) {
                      anyRemoved = true;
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
                      anyStatusDiff = true;
                      return {
                        ...m,
                        status: live.status,
                        maintenanceUntil: live.maintenanceUntil,
                      };
                    }
                    return m;
                  });
                if (!anyRemoved && !anyStatusDiff) return prev;
                return { ...prev, items: nextItems };
              });

              if (selectedModel) {
                const liveSel = statuses[selectedModel.id];
                if (!liveSel) {
                  setSelectedModel(null);
                } else if (
                  liveSel.status !== selectedModel.status ||
                  (liveSel.maintenanceUntil ?? null) !== (selectedModel.maintenanceUntil ?? null)
                ) {
                  setSelectedModel((curr) =>
                    curr && curr.id === selectedModel.id
                      ? { ...curr, status: liveSel.status, maintenanceUntil: liveSel.maintenanceUntil }
                      : curr
                  );
                }
              }
            }

            if (catalogChanged) {
              refetchCatalogPage();
            }
          }
        )
        .catch(() => {})
        .finally(() => {
          inFlight = false;
        });
    };

    probeHealth();
    const timer = window.setInterval(probeHealth, 2000);
    const onFocus = () => probeHealth();
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [page, searchQuery, provider, tierFilter, selectedModel]);

  function handlePageChange(nextPage: number) {
    if (!data || nextPage < 1 || nextPage > data.totalPages || nextPage === page) return;
    setPage(nextPage);
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleCopyId(id: string) {
    navigator.clipboard?.writeText(id).catch(() => {});
    setCopiedId(id);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      setCopiedId('');
    }, 1800);
  }

  const usageStats = useMemo(() => {
    if (!selectedModel) {
      return { series: [], totalRequests: 0, totalTokens: 0 };
    }
    return buildModelUsageSeries(selectedModel.id, language, conversations, topModels);
  }, [selectedModel, language, conversations, topModels]);

  const pageNumbers: (number | 'dots')[] = [];
  if (data && data.totalPages > 0) {
    const total = data.totalPages;
    if (total <= 7) {
      for (let i = 1; i <= total; i++) pageNumbers.push(i);
    } else {
      pageNumbers.push(1);
      if (page > 3) pageNumbers.push('dots');
      const start = Math.max(2, page - 1);
      const end = Math.min(total - 1, page + 1);
      for (let i = start; i <= end; i++) pageNumbers.push(i);
      if (page < total - 2) pageNumbers.push('dots');
      pageNumbers.push(total);
    }
  }

  const startIdx = data && data.total > 0 ? (data.page - 1) * MODELS_PER_PAGE + 1 : 0;
  const endIdx = data ? Math.min(data.page * MODELS_PER_PAGE, data.total) : 0;

  const activeProviderLabel =
    provider === 'all'
      ? t.allProviders
      : formatGroupLabel(provider);

  const filteredProviders = (data?.providers ?? []).filter((p) => {
    const q = providerSearch.trim().toLowerCase();
    if (!q) return true;
    const label = (p.label || formatGroupLabel(p.name)).toLowerCase();
    return p.name.toLowerCase().includes(q) || label.includes(q);
  });

  const usdToIdr = data?.usdToIdr ?? DEFAULT_USD_TO_IDR;

  // Group current page's models cleanly by family, keeping paid models strictly on top
  const groupedItems = (data?.items ?? []).reduce<
    Array<{ groupKey: string; label: string; models: CerraModel[] }>
  >((acc, model) => {
    const groupKey = normalizeGroupSlug(model.group || model.provider, model.id);
    const label = formatGroupLabel(groupKey);
    const existing = acc.find((g) => g.groupKey === groupKey);
    if (existing) {
      existing.models.push(model);
    } else {
      acc.push({ groupKey, label, models: [model] });
    }
    return acc;
  }, []);

  return (
    <div ref={topRef} className="space-y-5 scroll-mt-24">
      {/* Search + Custom Provider Overlay Trigger */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#52605A]" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="h-11 w-full rounded-full border border-[#E2E4EC] bg-white pr-4 pl-11 text-sm text-[#0D1F18] placeholder:text-[#52605A]/70 focus:border-[#064734] focus:outline-none"
          />
        </div>

        {/* Custom Provider Selector Box */}
        <button
          type="button"
          onClick={() => {
            setProviderSearch('');
            setProviderOverlayOpen(true);
          }}
          className="inline-flex h-11 w-full items-center justify-between gap-2.5 rounded-full border border-[#E2E4EC] bg-white px-4 text-sm font-medium text-[#0D1F18] transition-colors hover:border-[#064734]/40 hover:bg-[#E6F0EC]/45 sm:w-56"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            {provider === 'all' ? (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#E6F0EC] text-[#064734]">
                <Layers className="h-3.5 w-3.5" />
              </span>
            ) : (
              <ProviderLogo provider={provider} size="sm" />
            )}
            <span className="truncate">{activeProviderLabel}</span>
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-[#52605A]" />
        </button>
      </div>

      {/* Count Line */}
      {data && !error && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52605A] tabular-nums">
          <span>
            {t.showing}{' '}
            <span className="font-medium text-[#0D1F18]">
              {startIdx}–{endIdx}
            </span>{' '}
            {t.of} <span className="font-medium text-[#0D1F18]">{data.total}</span>{' '}
            {tierFilter === 'free'
              ? language === 'en'
                ? 'free models'
                : 'model gratis'
              : tierFilter === 'top'
              ? language === 'en'
                ? 'top models'
                : 'model teratas'
              : language === 'en'
              ? 'models'
              : 'model'}
          </span>
          <span>
            {t.page} {data.page} / {data.totalPages}
          </span>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="flex flex-col items-start gap-3 rounded-2xl border border-red-200 bg-red-50/80 p-5 text-sm text-red-900 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div>
              <p className="font-semibold">{t.errorTitle}</p>
              <p className="mt-0.5 text-xs text-red-800/80">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadModels(page, searchQuery, provider, tierFilter, true)}
            className="h-9 rounded-full bg-[#064734] px-4 text-xs font-medium text-[#F7F7FF] whitespace-nowrap"
          >
            {t.refresh}
          </button>
        </div>
      )}

      {/* Loading Skeleton Grid */}
      {loading && <ModelsGridSkeleton count={8} />}

      {/* Empty State */}
      {!loading && !error && data && data.items.length === 0 && (
        <div className="rounded-2xl border border-[#E2E4EC] bg-white px-6 py-16 text-center">
          {data.totalAll === 0 ? (
            <>
              <p className="text-base font-semibold text-[#0D1F18]">
                {language === 'en' ? 'No active models yet' : 'Belum ada model aktif'}
              </p>
              <p className="mt-1.5 text-sm text-[#52605A]">
                {language === 'en'
                  ? 'No models have been imported or activated by an admin yet.'
                  : 'Belum ada model yang diimpor atau diaktifkan oleh admin.'}
              </p>
              <button
                type="button"
                onClick={() => void loadModels(1, '', 'all', tierFilter, true)}
                className="mt-5 h-10 rounded-full bg-[#064734] px-5 text-xs font-medium text-[#F7F7FF]"
              >
                {t.refresh}
              </button>
            </>
          ) : (
            <>
              <p className="text-base font-semibold text-[#0D1F18]">{t.emptyTitle}</p>
              <p className="mt-1.5 text-sm text-[#52605A]">{t.emptyDesc}</p>
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setSearchQuery('');
                  setProvider('all');
                  setPage(1);
                }}
                className="mt-5 h-10 rounded-full bg-[#064734] px-5 text-xs font-medium text-[#F7F7FF]"
              >
                {t.allProviders}
              </button>
            </>
          )}
        </div>
      )}

      {/* Grouped Free Model Sections (Qwen, Meta, Google, NVIDIA, Cohere, etc.) */}
      {!loading && !error && data && data.items.length > 0 && (
        <div className="space-y-8">
          {groupedItems.map((group) => (
            <section key={group.groupKey} className="space-y-3.5">
              <div className="flex items-center justify-between border-b border-[#E2E4EC] pb-2.5">
                <div className="flex items-center gap-2.5">
                  <ProviderLogo provider={group.groupKey} size="sm" />
                  <h2 className="text-base font-semibold tracking-tight text-[#0D1F18]">
                    {group.label}
                  </h2>
                </div>
                <span className="font-mono text-xs text-[#52605A] tabular-nums">
                  {group.models.length}{' '}
                  {language === 'en'
                    ? group.models.length === 1
                      ? 'model'
                      : 'models'
                    : 'model'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {group.models.map((model) => {
                  const displayName = cleanModelName(model.name) || model.id;
                  const isMaintenance = model.status === 'maintenance';
                  const shortDesc = sanitizeModelDescription(model.description);

                  return (
                    <button
                      key={model.id}
                      type="button"
                      onClick={() => setSelectedModel(model)}
                      className={`group relative flex h-[252px] w-full flex-col justify-between overflow-hidden rounded-2xl bg-[#070D14] p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-14px_rgba(6,24,18,0.58)] ${
                        isMaintenance ? 'opacity-90' : ''
                      }`}
                    >
                      <ParticleMeshBg seed={model.id} family={group.groupKey} />

                      <div className="relative z-10 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 flex-1 items-start gap-2.5">
                            <ProviderLogo
                              provider={group.groupKey}
                              modelId={model.id}
                              size="md"
                              onDark
                            />
                            <div className="min-w-0 flex-1">
                              <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug text-[#F7F7FF]">
                                {displayName}
                              </h3>
                              <p className="mt-0.5 truncate text-[11px] font-medium text-[#F7F7FF]/75">
                                {group.label}
                              </p>
                            </div>
                          </div>

                          {isMaintenance ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-400/25 px-2.5 py-0.5 text-[10px] font-semibold text-amber-100 ring-1 ring-amber-300/35">
                              <Wrench className="h-2.5 w-2.5" />
                              <span>{language === 'en' ? 'Maintenance' : 'Pemeliharaan'}</span>
                            </span>
                          ) : isPaidCatalogModel(model) ? (
                            <span className="inline-flex shrink-0 items-center rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-amber-200 uppercase ring-1 ring-amber-300/35">
                              {language === 'en' ? 'Paid' : 'Berbayar'}
                            </span>
                          ) : (
                            <span className="inline-flex shrink-0 items-center rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-emerald-200 uppercase ring-1 ring-emerald-300/35">
                              {language === 'en' ? 'Free' : 'Gratis'}
                            </span>
                          )}
                        </div>

                        <p className="mt-2.5 line-clamp-2 text-[11px] leading-relaxed text-[#F7F7FF]/78">
                          {shortDesc}
                        </p>
                      </div>

                      {/* Context / Input / Output (IDR per 1M token) */}
                      <div className="relative z-10 grid grid-cols-[0.7fr_1.15fr_1.15fr] gap-2 border-t border-[#F7F7FF]/18 pt-3 text-[#F7F7FF]">
                        <div className="min-w-0">
                          <p className="text-[10px] font-medium text-[#F7F7FF]/68">
                            {t.context}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-[11px] font-semibold tabular-nums sm:text-xs">
                            {formatTokens(model.contextLength)}
                          </p>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-medium text-[#F7F7FF]/68">
                            {t.input}/M
                          </p>
                          <p className="mt-0.5 whitespace-nowrap font-mono text-[11px] font-semibold tabular-nums sm:text-xs">
                            {formatPerMillionIdr(model.inputPrice, usdToIdr)}
                          </p>
                        </div>
                        <div className="min-w-0">
                          <p className="text-[10px] font-medium text-[#F7F7FF]/68">
                            {t.output}/M
                          </p>
                          <p className="mt-0.5 whitespace-nowrap font-mono text-[11px] font-semibold tabular-nums sm:text-xs">
                            {formatPerMillionIdr(model.outputPrice, usdToIdr)}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Pagination Bar (Bottom) — stacked cleanly on mobile, inline on desktop */}
      {!loading && data && data.items.length > 0 && (
        <div className="flex flex-col items-center gap-3 pt-4 sm:flex-row sm:justify-center sm:gap-2">
          <div className="order-1 flex flex-wrap items-center justify-center gap-1.5 sm:order-2">
            {pageNumbers.map((num, idx) =>
              num === 'dots' ? (
                <span key={`dots-${idx}`} className="px-1.5 text-xs text-[#52605A]">
                  ...
                </span>
              ) : (
                <button
                  key={num}
                  type="button"
                  onClick={() => handlePageChange(num)}
                  aria-current={num === page ? 'page' : undefined}
                  className={`flex h-9 min-w-[36px] items-center justify-center rounded-full font-mono text-xs font-medium tabular-nums transition-colors sm:h-10 sm:min-w-[40px] ${
                    num === page
                      ? 'bg-[#064734] text-[#F7F7FF]'
                      : 'border border-[#E2E4EC] bg-white text-[#0D1F18] hover:border-[#064734]/40 hover:text-[#064734]'
                  }`}
                >
                  {num}
                </button>
              )
            )}
          </div>

          <div className="order-2 flex items-center justify-center gap-2.5 sm:contents">
            <button
              type="button"
              onClick={() => handlePageChange(page - 1)}
              disabled={page <= 1}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E2E4EC] bg-white px-4 text-xs font-medium text-[#0D1F18] whitespace-nowrap transition-colors hover:border-[#064734]/40 hover:text-[#064734] disabled:cursor-not-allowed disabled:opacity-40 sm:order-1"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>{t.prev}</span>
            </button>

            <button
              type="button"
              onClick={() => handlePageChange(page + 1)}
              disabled={page >= data.totalPages}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E2E4EC] bg-white px-4 text-xs font-medium text-[#0D1F18] whitespace-nowrap transition-colors hover:border-[#064734]/40 hover:text-[#064734] disabled:cursor-not-allowed disabled:opacity-40 sm:order-3"
            >
              <span>{t.next}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Custom Provider Group Floating Bottom-Sheet Overlay (portaled to body, no blur) */}
      {providerOverlayOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-end justify-center bg-[#031B13]/30 px-2 pb-2 sm:px-4 sm:pb-4"
            onClick={() => setProviderOverlayOpen(false)}
          >
            <div
              className="animate-cerra-sheet flex max-h-[72dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-white shadow-[0_-12px_40px_-8px_rgba(3,27,19,0.28)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-col items-center pt-3 pb-1.5">
                <span className="h-1 w-10 rounded-full bg-[#D4D9D6]" />
              </div>

              <div className="flex items-center justify-between px-5 pb-3">
                <div>
                  <h2 className="text-base font-semibold text-[#0D1F18]">
                    {language === 'id' ? 'Pilih Grup Provider' : 'Select Provider Group'}
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label={language === 'en' ? 'Close' : 'Tutup'}
                  onClick={() => setProviderOverlayOpen(false)}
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
                    value={providerSearch}
                    onChange={(e) => setProviderSearch(e.target.value)}
                    placeholder={language === 'id' ? 'Cari provider...' : 'Search provider...'}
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
                    setProvider('all');
                    setPage(1);
                    setProviderOverlayOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left transition-colors ${
                    provider === 'all'
                      ? 'bg-[#E6F0EC] text-[#064734]'
                      : 'text-[#0D1F18] hover:bg-[#F7F7FF]'
                  }`}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#064734] text-[#F7F7FF]">
                    <Layers className="h-4 w-4" />
                  </span>
                  <span className="flex-1 text-sm font-semibold">{t.allProviders}</span>
                  {data && (
                    <span className="font-mono text-xs text-[#52605A] tabular-nums">
                      {data.totalAll}
                    </span>
                  )}
                  {provider === 'all' && <Check className="h-4 w-4 shrink-0 text-[#064734]" />}
                </button>

                {filteredProviders.map((p) => {
                  const active = provider === p.name;
                  const label = p.label || formatGroupLabel(p.name);
                  return (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => {
                        setProvider(p.name);
                        setPage(1);
                        setProviderOverlayOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors ${
                        active
                          ? 'bg-[#E6F0EC] text-[#064734]'
                          : 'text-[#0D1F18] hover:bg-[#F7F7FF]'
                      }`}
                    >
                      <ProviderLogo provider={p.name} size="md" />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">
                        {label}
                      </span>
                      <span className="font-mono text-xs text-[#52605A] tabular-nums">
                        {p.count}
                      </span>
                      {active && <Check className="h-4 w-4 shrink-0 text-[#064734]" />}
                    </button>
                  );
                })}

                {filteredProviders.length === 0 && (
                  <p className="py-8 text-center text-xs text-[#52605A]">
                    {language === 'id' ? 'Provider tidak ditemukan.' : 'No providers found.'}
                  </p>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Full-Screen Model Detail Page Overlay (portaled to body) */}
      {selectedModel &&
        typeof document !== 'undefined' &&
        (() => {
          const groupKey = normalizeGroupSlug(
            selectedModel.group || selectedModel.provider,
            selectedModel.id
          );
          const groupLabel = formatGroupLabel(groupKey);
          const displayName = cleanModelName(selectedModel.name) || selectedModel.id;
          const isMaintenance = selectedModel.status === 'maintenance';
          const cleanDesc = sanitizeModelDescription(selectedModel.description);
          const inputs =
            selectedModel.inputModalities?.length > 0
              ? selectedModel.inputModalities
              : ['text'];
          const outputs =
            selectedModel.outputModalities?.length > 0
              ? selectedModel.outputModalities
              : ['text'];
          const capIcons = getModelCapabilityIcons(selectedModel, language);
          const flowText = `${inputs
            .map((m) => getModalityInfo(m, language).label)
            .join(', ')} -> ${outputs.map((m) => getModalityInfo(m, language).label).join(', ')}`;

          return createPortal(
            <div className="animate-cerra-up fixed inset-0 z-[80] overflow-y-auto bg-[#F7F7FF] text-[#0D1F18]">
              {/* Sticky Top Navigation Bar */}
              <header className="sticky top-0 z-20 h-16 border-b border-[#E2E4EC]/80 bg-[#F7F7FF]/95 backdrop-blur-md">
                <div className="mx-auto flex h-full max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
                  <button
                    type="button"
                    onClick={() => setSelectedModel(null)}
                    className="cerra-back-btn inline-flex h-9 items-center gap-2 rounded-full border border-[#E2E4EC] bg-white px-3.5 text-xs font-medium text-[#0D1F18] whitespace-nowrap hover:border-[#064734]/40 hover:text-[#064734]"
                  >
                    <ArrowLeft className="cerra-back-icon h-4 w-4" />
                    <span>{language === 'en' ? 'Back' : 'Kembali'}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {isMaintenance ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                        <Wrench className="h-3.5 w-3.5 text-amber-700" />
                        <span>{language === 'en' ? 'Maintenance' : 'Pemeliharaan'}</span>
                      </span>
                    ) : isPaidCatalogModel(selectedModel) ? (
                      <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                        {language === 'en' ? 'Paid' : 'Berbayar'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-[#E6F0EC] px-3 py-1 text-xs font-semibold text-[#064734]">
                        {language === 'en' ? 'Free' : 'Gratis'}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => handleCopyId(stripFreeSuffix(selectedModel.id))}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E2E4EC] bg-white px-3 text-xs font-medium text-[#0D1F18] whitespace-nowrap transition-colors hover:border-[#064734]/40 hover:text-[#064734]"
                    >
                      {copiedId === stripFreeSuffix(selectedModel.id) ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#064734]" />
                          <span className="hidden sm:inline">{t.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">{t.copyId}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </header>

              {/* Main Full-Screen Content */}
              <main
                className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6"
                style={{ paddingBottom: 'max(2rem, env(safe-area-inset-bottom, 0px))' }}
              >
                {/* Model Header Identity Card */}
                <section className="overflow-hidden rounded-2xl border border-[#E2E4EC] bg-white">
                  <div className="relative overflow-hidden bg-[#070D14] px-5 py-6 sm:px-6">
                    <ParticleMeshBg
                      seed={selectedModel.id}
                      family={groupKey}
                      nodeCount={44}
                      maxLinkDist={118}
                    />

                    <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                      <div className="flex min-w-0 items-center gap-3.5">
                        <ProviderLogo
                          provider={groupKey}
                          modelId={selectedModel.id}
                          size="lg"
                          onDark
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#F7F7FF]/80">
                            {groupLabel}
                          </p>
                          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-[#F7F7FF] sm:text-2xl">
                            {displayName}
                          </h1>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopyId(stripFreeSuffix(selectedModel.id))}
                        className="inline-flex max-w-full items-center gap-2 self-start rounded-xl bg-black/35 px-3 py-1.5 font-mono text-[11px] text-[#F7F7FF]/90 transition-colors hover:bg-black/50 sm:self-end"
                      >
                        <span className="truncate">{stripFreeSuffix(selectedModel.id)}</span>
                        {copiedId === stripFreeSuffix(selectedModel.id) ? (
                          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 shrink-0 opacity-80" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3 p-5 sm:p-6">
                    {isMaintenance && (
                      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
                        <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                        <div>
                          <p className="font-semibold">
                            {language === 'en'
                              ? 'Model is currently under maintenance'
                              : 'Model sedang dalam pemeliharaan'}
                          </p>
                          {selectedModel.maintenanceUntil && (
                            <p className="mt-0.5 text-amber-800/90">
                              {language === 'en' ? 'Estimated return: ' : 'Estimasi selesai: '}
                              {formatRelativeDate(selectedModel.maintenanceUntil, language)}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    <p className="text-sm leading-relaxed text-[#52605A]">
                      {cleanDesc}
                    </p>
                  </div>
                </section>

                {/* 4 Medium Spec Cards ("Card Sedang") */}
                <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                  <div className="rounded-2xl border border-[#E2E4EC] bg-white p-4">
                    <div className="flex items-center gap-2 text-[#52605A]">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E6F0EC] text-[#064734]">
                        <Coins className="h-3.5 w-3.5" />
                      </span>
                      <span className="text-xs font-medium">
                        {language === 'en' ? 'Input Price / 1M' : 'Harga Input / 1M'}
                      </span>
                    </div>
                    <p className="mt-3 font-mono text-lg font-bold text-[#064734] tabular-nums sm:text-xl">
                      {formatPerMillionIdr(selectedModel.inputPrice, usdToIdr)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#52605A]">
                      {isPaidCatalogModel(selectedModel)
                        ? language === 'en'
                          ? 'Input cost per 1M tokens'
                          : 'Biaya input per 1M token'
                        : language === 'en'
                        ? 'Free per 1M tokens'
                        : 'Gratis per 1M token'}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E2E4EC] bg-white p-4">
                    <div className="flex items-center gap-2 text-[#52605A]">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E6F0EC] text-[#064734]">
                        <Coins className="h-3.5 w-3.5" />
                      </span>
                      <span className="text-xs font-medium">
                        {language === 'en' ? 'Output Price / 1M' : 'Harga Output / 1M'}
                      </span>
                    </div>
                    <p className="mt-3 font-mono text-lg font-bold text-[#064734] tabular-nums sm:text-xl">
                      {formatPerMillionIdr(selectedModel.outputPrice, usdToIdr)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#52605A]">
                      {isPaidCatalogModel(selectedModel)
                        ? language === 'en'
                          ? 'Output cost per 1M tokens'
                          : 'Biaya output per 1M token'
                        : language === 'en'
                        ? 'Free per 1M tokens'
                        : 'Gratis per 1M token'}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E2E4EC] bg-white p-4">
                    <div className="flex items-center gap-2 text-[#52605A]">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E6F0EC] text-[#064734]">
                        <Maximize2 className="h-3.5 w-3.5" />
                      </span>
                      <span className="text-xs font-medium">
                        {language === 'en' ? 'Context Window' : 'Jendela Konteks'}
                      </span>
                    </div>
                    <p className="mt-3 font-mono text-xl font-bold text-[#0D1F18] tabular-nums">
                      {formatTokens(selectedModel.contextLength)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#52605A]">
                      {language === 'en' ? 'Maximum context' : 'Maksimal konteks'}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#E2E4EC] bg-white p-4">
                    <div className="flex items-center gap-2 text-[#52605A]">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#E6F0EC] text-[#064734]">
                        <Cpu className="h-3.5 w-3.5" />
                      </span>
                      <span className="text-xs font-medium">
                        {language === 'en' ? 'Max Output Tokens' : 'Maks. Token Keluar'}
                      </span>
                    </div>
                    <p className="mt-3 font-mono text-xl font-bold text-[#0D1F18] tabular-nums">
                      {selectedModel.maxOutputTokens
                        ? formatTokens(selectedModel.maxOutputTokens)
                        : '—'}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#52605A]">
                      {language === 'en' ? 'Output token limit' : 'Batas token keluar'}
                    </p>
                  </div>
                </section>

                {/* 2 Small Cards ("Card Kecil"): Modalitas Input & Output + Kapabilitas & Fitur */}
                <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {/* Small Card 1: Modalitas Input & Output (Icon-only with T icon) */}
                  <div className="rounded-2xl border border-[#E2E4EC] bg-white p-4">
                    <h2 className="text-xs font-semibold text-[#0D1F18]">
                      {language === 'en'
                        ? 'Input & Output Modalities'
                        : 'Modalitas Input & Keluaran'}
                    </h2>
                    <div
                      className="mt-3 inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-[#E2E4EC] bg-[#F7F7FF] p-1.5"
                      title={flowText}
                      aria-label={flowText}
                    >
                      <div className="flex items-center gap-1">
                        {inputs.map((mod, idx) => {
                          const { Icon, label } = getModalityInfo(mod, language);
                          const hint = `Input: ${label}`;
                          return (
                            <span key={`in-${mod}`} className="inline-flex items-center gap-1">
                              {idx > 0 && (
                                <span className="text-xs font-semibold text-[#52605A]">,</span>
                              )}
                              <button
                                type="button"
                                onClick={() => setModalityHint((p) => (p === hint ? '' : hint))}
                                title={hint}
                                aria-label={hint}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#064734] ring-1 ring-[#E2E4EC] transition-colors hover:bg-[#E6F0EC]"
                              >
                                <Icon className="h-4 w-4" />
                              </button>
                            </span>
                          );
                        })}
                      </div>

                      <ArrowRight
                        className="mx-1 h-4 w-4 shrink-0 text-[#064734]"
                        aria-hidden="true"
                      />

                      <div className="flex items-center gap-1">
                        {outputs.map((mod, idx) => {
                          const { Icon, label } = getModalityInfo(mod, language);
                          const hint = `Output: ${label}`;
                          return (
                            <span key={`out-${mod}`} className="inline-flex items-center gap-1">
                              {idx > 0 && (
                                <span className="text-xs font-semibold text-[#52605A]">,</span>
                              )}
                              <button
                                type="button"
                                onClick={() => setModalityHint((p) => (p === hint ? '' : hint))}
                                title={hint}
                                aria-label={hint}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#064734] ring-1 ring-[#E2E4EC] transition-colors hover:bg-[#E6F0EC]"
                              >
                                <Icon className="h-4 w-4" />
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                    {modalityHint && (
                      <p className="mt-2 text-[11px] font-medium text-[#064734]">
                        {modalityHint}
                      </p>
                    )}
                  </div>

                  {/* Small Card 2: Kapabilitas & Fitur (Icon-only) */}
                  <div className="rounded-2xl border border-[#E2E4EC] bg-white p-4">
                    <h2 className="text-xs font-semibold text-[#0D1F18]">
                      {language === 'en' ? 'Capabilities & Features' : 'Kemampuan & Fitur'}
                    </h2>
                    <div className="mt-3 inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-[#E2E4EC] bg-[#F7F7FF] p-1.5">
                      {capIcons.map((cap) => {
                        const CapIcon = cap.Icon;
                        return (
                          <button
                            key={cap.key}
                            type="button"
                            onClick={() =>
                              setCapabilityHint((p) => (p === cap.label ? '' : cap.label))
                            }
                            title={cap.label}
                            aria-label={cap.label}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#064734] ring-1 ring-[#E2E4EC] transition-colors hover:bg-[#E6F0EC]"
                          >
                            <CapIcon className="h-4 w-4" />
                          </button>
                        );
                      })}
                    </div>
                    {capabilityHint && (
                      <p className="mt-2 text-[11px] font-medium text-[#064734]">
                        {capabilityHint}
                      </p>
                    )}
                  </div>
                </section>

                {/* Grafik Penggunaan Model Card */}
                <section className="rounded-2xl border border-[#E2E4EC] bg-white p-5 sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E6F0EC] text-[#064734]">
                        <BarChart3 className="h-4 w-4" />
                      </span>
                      <div>
                        <h2 className="text-base font-semibold text-[#0D1F18]">
                          {language === 'en' ? 'Model Usage Chart' : 'Grafik Penggunaan Model'}
                        </h2>
                        <p className="text-xs text-[#52605A]">
                          {language === 'en'
                            ? 'Requests & tokens over the last 14 days'
                            : 'Permintaan & token dalam 14 hari terakhir'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                      <div>
                        <span className="text-[#52605A]">
                          {language === 'en' ? 'Requests: ' : 'Permintaan: '}
                        </span>
                        <span className="font-semibold text-[#0D1F18]">
                          {usageStats.totalRequests.toLocaleString(
                            language === 'id' ? 'id-ID' : 'en-US'
                          )}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#52605A]">Token: </span>
                        <span className="font-semibold text-[#064734]">
                          {formatTokens(usageStats.totalTokens)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div
                    className="mt-4 outline-none focus:outline-none [&_*:focus]:outline-none [&_*:focus-visible]:outline-none"
                    style={{ width: '100%', height: 220, outline: 'none' }}
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={usageStats.series}
                        accessibilityLayer={false}
                        margin={{ top: 10, right: 8, left: -12, bottom: 0 }}
                        style={{ outline: 'none' }}
                      >
                        <defs>
                          <linearGradient id="cerraModelUsageGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#064734" stopOpacity={0.22} />
                            <stop offset="95%" stopColor="#064734" stopOpacity={0.01} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E8EAEF" vertical={false} />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: '#52605A' }}
                          axisLine={false}
                          tickLine={false}
                          minTickGap={22}
                          dy={6}
                        />
                        <YAxis
                          tick={{ fontSize: 11, fill: '#52605A' }}
                          axisLine={false}
                          tickLine={false}
                          width={44}
                          allowDecimals={false}
                          domain={[0, (max: number) => (max > 0 ? Math.ceil(max * 1.2) : 5)]}
                        />
                        <Tooltip content={<ModelUsageTooltip language={language} />} />
                        <Area
                          type="monotone"
                          dataKey="requests"
                          stroke="#064734"
                          strokeWidth={2.2}
                          fill="url(#cerraModelUsageGrad)"
                          activeDot={{
                            r: 5,
                            fill: '#064734',
                            stroke: '#FFFFFF',
                            strokeWidth: 2,
                          }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </section>

                {/* Action Buttons: Uji Coba di Cerra AI + Kembali */}
                <section className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={isMaintenance}
                    onClick={() => {
                      onDiscussModel(selectedModel);
                      setSelectedModel(null);
                    }}
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#064734] px-6 text-sm font-semibold text-[#F7F7FF] whitespace-nowrap transition-colors hover:bg-[#043627] disabled:cursor-not-allowed disabled:bg-[#52605A]/45"
                  >
                    {isMaintenance ? (
                      <>
                        <Wrench className="h-4 w-4" />
                        <span>{language === 'en' ? 'Maintenance' : 'Pemeliharaan'}</span>
                      </>
                    ) : (
                      <>
                        <MessageSquareText className="h-4 w-4" />
                        <span>
                          {language === 'en' ? 'Test in Cerra AI' : 'Uji Coba di Cerra AI'}
                        </span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedModel(null)}
                    className="cerra-back-btn inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#E2E4EC] bg-white px-6 text-sm font-semibold text-[#0D1F18] whitespace-nowrap hover:border-[#064734]/40 hover:text-[#064734]"
                  >
                    <ArrowLeft className="cerra-back-icon h-4 w-4" />
                    <span>{language === 'en' ? 'Back' : 'Kembali'}</span>
                  </button>
                </section>
              </main>
            </div>,
            document.body
          );
        })()}
    </div>
  );
}
