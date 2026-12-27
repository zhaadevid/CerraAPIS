import {
  Check,
  ChevronDown,
  Copy,
  Globe,
  RotateCcw,
  ThumbsDown,
  ThumbsUp,
  ExternalLink,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import type { CitationSource, Language } from '../lib/types';
import { stripElicitationTags } from '../lib/modelGroups';

export type StreamingResponseStatus = 'streaming' | 'complete' | 'error';
export type StreamingResponseFeedback = 'up' | 'down' | null;

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SPRING_PRESS = { type: 'spring' as const, stiffness: 520, damping: 32 };
const SPRING_SWAP = { type: 'spring' as const, stiffness: 420, damping: 30 };

function SourceFavicon({ source, size = 16 }: { source: CitationSource; size?: number }) {
  const [failed, setFailed] = useState(false);
  const src =
    source.favicon ||
    `https://www.google.com/s2/favicons?domain=${encodeURIComponent(source.domain)}&sz=32`;

  if (failed || !source.domain) {
    return (
      <span
        className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#E6F0EC] text-[#064734]"
        style={{ width: size, height: size }}
      >
        <Globe style={{ width: Math.max(10, size - 6), height: Math.max(10, size - 6) }} />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
      className="shrink-0 rounded-full bg-white object-cover ring-1 ring-black/8"
      style={{ width: size, height: size }}
    />
  );
}

export function CitationStack({ sources }: { sources: CitationSource[] }) {
  const shown: CitationSource[] = [];
  const seenDomains = new Set<string>();
  for (const s of sources) {
    const key = (s.domain || s.url).toLowerCase();
    if (seenDomains.has(key)) continue;
    seenDomains.add(key);
    shown.push(s);
    if (shown.length >= 4) break;
  }
  if (shown.length < 4 && shown.length < sources.length) {
    for (const s of sources) {
      if (shown.some((x) => x.url === s.url)) continue;
      shown.push(s);
      if (shown.length >= 4) break;
    }
  }
  return (
    <span className="inline-flex items-center -space-x-2">
      {shown.map((s) => (
        <span
          key={s.url}
          className="inline-flex rounded-full bg-white p-[1.5px] ring-1 ring-[#E2E4EC]"
        >
          <SourceFavicon source={s} size={15} />
        </span>
      ))}
    </span>
  );
}

function CitationList({ sources }: { sources: CitationSource[] }) {
  return (
    <div className="mt-2 space-y-1 rounded-2xl border border-[#E2E4EC] bg-white p-2 shadow-[0_6px_18px_-12px_rgba(6,71,52,0.18)]">
      {sources.map((src, idx) => (
        <a
          key={src.url}
          href={src.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-center gap-2.5 rounded-xl px-2.5 py-2 transition-colors hover:bg-[#F7F7FF]"
        >
          <span className="w-4 shrink-0 text-center font-mono text-[10px] text-[#52605A] tabular-nums">
            {idx + 1}
          </span>
          <SourceFavicon source={src} size={16} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-[#0D1F18] group-hover:text-[#064734]">
              {src.title || src.domain}
            </p>
            <p className="truncate font-mono text-[10px] text-[#52605A]">{src.domain}</p>
          </div>
          <ExternalLink className="h-3 w-3 shrink-0 text-[#52605A]/60 transition-colors group-hover:text-[#064734]" />
        </a>
      ))}
    </div>
  );
}

function ResponseAction({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  const reduce = useReducedMotion() ?? false;
  return (
    <motion.button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      onClick={onClick}
      whileTap={reduce ? undefined : { scale: 0.9 }}
      transition={SPRING_PRESS}
      className={`grid h-7 w-7 place-items-center rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#064734] ${
        active
          ? 'bg-[#E6F0EC] text-[#064734]'
          : 'text-[#52605A] hover:bg-[#E6F0EC]/70 hover:text-[#064734]'
      }`}
    >
      {children}
    </motion.button>
  );
}

export interface StreamingResponseProps {
  children: ReactNode;
  status?: StreamingResponseStatus;
  copyText?: string;
  onRetry?: () => void;
  sources?: CitationSource[];
  feedback?: StreamingResponseFeedback;
  onFeedbackChange?: (feedback: StreamingResponseFeedback) => void;
  language?: Language;
  metaText?: string;
  costText?: string;
  showActions?: boolean;
  onOpenSourcesSheet?: () => void;
}

export function StreamingResponse({
  children,
  status = 'streaming',
  copyText,
  onRetry,
  sources = [],
  feedback,
  onFeedbackChange,
  language = 'id',
  metaText,
  costText,
  showActions = true,
  onOpenSourcesSheet,
}: StreamingResponseProps) {
  const reduce = useReducedMotion() ?? false;
  const baseId = useId();
  const [copied, setCopied] = useState(false);
  const [internalFeedback, setInternalFeedback] = useState<StreamingResponseFeedback>(
    feedback ?? null
  );
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const copyTimer = useRef<number | undefined>(undefined);

  const currentFeedback = feedback !== undefined ? feedback : internalFeedback;
  const streaming = status === 'streaming';
  const complete = status === 'complete';
  const hasSources = sources.length > 0;
  const shouldShowActions = showActions && !streaming && (Boolean(copyText) || onRetry || complete || hasSources);
  const sourcesContentId = `${baseId}-sources`;

  const labels =
    language === 'en'
      ? {
          copy: 'Copy response',
          copied: 'Copied',
          retry: 'Retry response',
          helpful: 'Helpful',
          notHelpful: 'Not helpful',
          source: (n: number) => `${n} source`,
          sources: (n: number) => `${n} sources`,
        }
      : {
          copy: 'Salin jawaban',
          copied: 'Tersalin',
          retry: 'Ulangi jawaban',
          helpful: 'Membantu',
          notHelpful: 'Kurang membantu',
          source: (n: number) => `${n} sumber`,
          sources: (n: number) => `${n} sumber`,
        };

  useEffect(
    () => () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    },
    []
  );

  const handleCopy = useCallback(async () => {
    if (!copyText) return;
    await navigator.clipboard?.writeText(stripElicitationTags(copyText)).catch(() => {});
    setCopied(true);
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 1600);
  }, [copyText]);

  const toggleFeedback = (next: Exclude<StreamingResponseFeedback, null>) => {
    const val = currentFeedback === next ? null : next;
    if (feedback === undefined) setInternalFeedback(val);
    onFeedbackChange?.(val);
  };

  return (
    <div data-state={status} aria-busy={streaming} className="w-full">
      <div aria-live="polite" className="cerra-prose">
        {children}
      </div>

      <AnimatePresence initial={false}>
        {shouldShowActions && (
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0.12 : 0.22, ease: EASE_OUT }}
            className="mt-2.5"
          >
            <div className="flex flex-wrap items-center gap-0.5">
              {copyText && (
                <ResponseAction
                  label={copied ? labels.copied : labels.copy}
                  onClick={handleCopy}
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#064734]" /> : <Copy className="h-3.5 w-3.5" />}
                </ResponseAction>
              )}
              {onRetry && (
                <ResponseAction label={labels.retry} onClick={onRetry}>
                  <RotateCcw className="h-3.5 w-3.5" />
                </ResponseAction>
              )}
              {complete && (
                <>
                  <ResponseAction
                    label={labels.helpful}
                    active={currentFeedback === 'up'}
                    onClick={() => toggleFeedback('up')}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                  </ResponseAction>
                  <ResponseAction
                    label={labels.notHelpful}
                    active={currentFeedback === 'down'}
                    onClick={() => toggleFeedback('down')}
                  >
                    <ThumbsDown className="h-3.5 w-3.5" />
                  </ResponseAction>
                </>
              )}

              {hasSources && (
                <button
                  type="button"
                  aria-expanded={onOpenSourcesSheet ? undefined : sourcesOpen}
                  aria-controls={onOpenSourcesSheet ? undefined : sourcesContentId}
                  onClick={() => {
                    if (onOpenSourcesSheet) {
                      onOpenSourcesSheet();
                    } else {
                      setSourcesOpen((v) => !v);
                    }
                  }}
                  className="group ml-1.5 inline-flex h-7 items-center gap-2 rounded-full border border-[#E2E4EC] bg-white px-2.5 text-xs text-[#52605A] outline-none transition-all hover:border-[#064734]/40 hover:bg-[#E6F0EC]/70 hover:text-[#064734] focus-visible:ring-2 focus-visible:ring-[#064734]"
                >
                  <CitationStack sources={sources} />
                  <span className="font-medium tabular-nums">
                    {sources.length === 1
                      ? labels.source(sources.length)
                      : labels.sources(sources.length)}
                  </span>
                  {!onOpenSourcesSheet && (
                    <motion.span
                      aria-hidden="true"
                      animate={{ rotate: sourcesOpen ? 180 : 0 }}
                      transition={reduce ? { duration: 0 } : SPRING_SWAP}
                      className="text-[#52605A]/70 group-hover:text-[#064734]"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </motion.span>
                  )}
                </button>
              )}

              {(metaText || costText) && (
                <span className="ml-2 inline-flex items-center gap-2.5 font-mono text-[10px] text-[#52605A]/80 tabular-nums">
                  {metaText && <span>{metaText}</span>}
                  {costText && <span className="text-[#064734]">{costText}</span>}
                </span>
              )}
            </div>

            <AnimatePresence initial={false}>
              {!onOpenSourcesSheet && hasSources && sourcesOpen && (
                <motion.div
                  id={sourcesContentId}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                  animate={reduce ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                  transition={{ duration: reduce ? 0.1 : 0.24, ease: EASE_OUT }}
                  className="overflow-hidden"
                >
                  <CitationList sources={sources} />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
