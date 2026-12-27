import { ChevronDown, Globe, Search, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import type { CitationSource, Language, SearchTrace } from '../lib/types';

const WWW_PREFIX = /^www\./i;
const TLD_SUFFIX = /\.[^.]+$/;
const PREVIEW_COUNT = 3;
const STAGGER_MS = 65;

export function shortSourceDomain(domain: string): string {
  const host = (domain || '').replace(WWW_PREFIX, '');
  const short = host.replace(TLD_SUFFIX, '');
  return short || host;
}

export function safeSourceHref(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.href;
  } catch {
    return null;
  }
}

export function formatSearchDuration(ms: number | undefined, language: Language): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) return '';
  const secs = Math.max(0.1, ms / 1000);
  const formatted = secs >= 10 ? Math.round(secs).toString() : secs.toFixed(1);
  return language === 'en' ? `${formatted}s` : `${formatted} dtk`;
}

export function SearchFavicon({
  domain,
  favicon,
  size = 16,
  className = '',
}: {
  domain: string;
  favicon?: string;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [domain, favicon]);

  const src =
    favicon ||
    (domain
      ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=32`
      : '');

  if (failed || !src) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[#E6F0EC] text-[#064734] ${className}`}
        style={{ width: size, height: size }}
      >
        <Globe style={{ width: Math.max(10, Math.round(size * 0.62)), height: Math.max(10, Math.round(size * 0.62)) }} />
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
      className={`shrink-0 rounded-full bg-white object-cover ring-1 ring-black/10 ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

function SourceRow({
  source,
  index,
  sequential,
}: {
  source: CitationSource;
  index?: number;
  sequential?: boolean;
}) {
  const href = safeSourceHref(source.url);
  const delayStyle: CSSProperties | undefined =
    sequential && typeof index === 'number'
      ? { animationDelay: `${index * STAGGER_MS}ms` }
      : undefined;

  const content = (
    <>
      <span className="flex h-5 w-5 shrink-0 items-center justify-center">
        <SearchFavicon domain={source.domain} favicon={source.favicon} size={16} />
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-2">
        <span className="min-w-0 truncate text-sm leading-5 font-normal text-[#52605A] transition-colors group-hover/row:text-[#0D1F18]">
          {source.title || source.domain}
        </span>
        <span className="flex shrink-0 items-center gap-1 text-xs leading-5 text-[#52605A]/75">
          <span className="max-w-32 truncate">{shortSourceDomain(source.domain)}</span>
          {source.verified !== false && (
            <ShieldCheck className="h-3 w-3 shrink-0 text-[#064734]/75" strokeWidth={1.9} />
          )}
        </span>
      </span>
    </>
  );

  const rowClass = `group/row flex flex-nowrap items-center gap-2 rounded-md py-0.5 text-sm leading-5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#064734] ${
    sequential ? 'animate-cerra-panel' : ''
  }`;

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        role="listitem"
        style={delayStyle}
        className={rowClass}
      >
        {content}
      </a>
    );
  }

  return (
    <div role="listitem" style={delayStyle} className={rowClass}>
      {content}
    </div>
  );
}

export interface WebSearchTraceProps {
  trace: SearchTrace;
  language?: Language;
  defaultOpen?: boolean;
  onOpenSourcesSheet?: () => void;
  className?: string;
}

/**
 * Perplexity-style collapsible WebSearch trace mirroring the attached reference component:
 * shimmer running trigger, rotating chevrons, vertical rule, nested globe-search step,
 * query list with magnifying glasses, preview sources with favicons + shield icon,
 * and smooth grid-rows accordion transitions.
 */
export function WebSearchTrace({
  trace,
  language = 'id',
  defaultOpen = false,
  onOpenSourcesSheet,
  className = '',
}: WebSearchTraceProps) {
  const isEn = language === 'en';
  const running = trace.status === 'running';
  const sources = Array.isArray(trace.sources) ? trace.sources : [];
  const queries = Array.isArray(trace.queries) ? trace.queries : [];

  const [open, setOpen] = useState<boolean>(defaultOpen || running);
  const [stepOpen, setStepOpen] = useState<boolean>(defaultOpen || running);
  const [extrasOpen, setExtrasOpen] = useState<boolean>(false);

  // Auto-open while running, auto-collapse smoothly once searching finishes
  useEffect(() => {
    if (running) {
      setOpen(true);
      setStepOpen(true);
    } else if (trace.status === 'done' && !defaultOpen) {
      setOpen(false);
      setStepOpen(false);
    }
  }, [running, trace.status, defaultOpen]);

  const previewSources = sources.slice(0, PREVIEW_COUNT);
  const extraSources = sources.slice(PREVIEW_COUNT);
  const hiddenCount = extraSources.length;
  const durationLabel = formatSearchDuration(trace.durationMs, language);
  const hasBody = queries.length > 0 || sources.length > 0;

  if (!running && !hasBody) return null;

  return (
    <div
      data-slot="web-search-trace"
      className={`mb-2.5 w-full max-w-2xl ${className}`}
    >
      {/* Outer Trigger */}
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="group/search inline-flex h-auto w-fit max-w-full items-center gap-1.5 rounded-md py-0.5 text-left text-sm leading-5 font-normal text-[#0D1F18] outline-none transition-colors hover:text-[#064734] focus-visible:ring-2 focus-visible:ring-[#064734]"
      >
        {running ? (
          <span className="shimmer-text font-medium">
            {isEn ? 'Searching…' : 'Mencari…'}
          </span>
        ) : (
          <span className="font-medium">
            {isEn ? 'Researched' : 'Telah mencari'}
            {durationLabel ? (
              <span className="ml-1.5 font-normal text-[#52605A]">
                {durationLabel}
              </span>
            ) : null}
          </span>
        )}
        <ChevronDown
          strokeWidth={1.75}
          className={`h-3.5 w-3.5 shrink-0 text-[#52605A] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            open ? 'rotate-0' : '-rotate-90'
          }`}
        />
      </button>

      {/* Outer Collapsible Content (smooth grid-rows transition) */}
      <div
        className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="flex gap-3.5 pt-2 pb-1">
            {/* Vertical Separator Rule */}
            <div className="w-px shrink-0 bg-[#E2E4EC]" aria-hidden="true" />

            <div className="min-w-0 flex-1">
              {hasBody ? (
                <div>
                  {/* Nested Search Step Trigger */}
                  <button
                    type="button"
                    aria-expanded={stepOpen}
                    onClick={() => setStepOpen((v) => !v)}
                    className="group/step inline-flex h-auto w-fit max-w-full items-center gap-1.5 rounded-md py-0.5 text-left text-sm leading-5 font-normal text-[#52605A] outline-none transition-colors hover:text-[#0D1F18] focus-visible:ring-2 focus-visible:ring-[#064734]"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center">
                      <Globe className="h-4 w-4 text-[#52605A]" strokeWidth={1.75} />
                    </span>
                    <span className="min-w-0">
                      {isEn ? 'Searching the web' : 'Mencari di web'}
                    </span>
                    <ChevronDown
                      strokeWidth={1.75}
                      className={`h-3.5 w-3.5 shrink-0 text-[#52605A] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                        stepOpen ? 'rotate-0' : '-rotate-90'
                      }`}
                    />
                  </button>

                  {/* Nested Search Step Body */}
                  <div
                    className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                      stepOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <div className="flex flex-col gap-1.5 pt-2 pl-[30px]">
                        {/* Queries */}
                        {queries.length > 0 && (
                          <div role="list" className="flex flex-col gap-1.5">
                            {queries.map((q) => (
                              <div
                                key={q}
                                role="listitem"
                                className="flex items-start gap-2 text-sm leading-5 text-[#52605A]"
                              >
                                <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                                  <Search
                                    className="h-3.5 w-3.5 text-[#52605A]/75"
                                    strokeWidth={1.75}
                                  />
                                </span>
                                <span className="min-w-0 break-words">{q}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Preview Sources */}
                        {previewSources.length > 0 && (
                          <div className="mt-0.5 flex flex-col gap-1.5" role="list">
                            {previewSources.map((src, idx) => (
                              <SourceRow
                                key={src.url}
                                source={src}
                                index={idx}
                                sequential={running}
                              />
                            ))}
                          </div>
                        )}

                        {/* Expandable Extra Sources */}
                        {hiddenCount > 0 && (
                          <div>
                            <div
                              className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                                extrasOpen
                                  ? 'grid-rows-[1fr] opacity-100'
                                  : 'grid-rows-[0fr] opacity-0'
                              }`}
                            >
                              <div className="min-h-0 overflow-hidden">
                                <div className="flex flex-col gap-1.5 pt-1 pb-1" role="list">
                                  {extraSources.map((src) => (
                                    <SourceRow key={src.url} source={src} />
                                  ))}
                                </div>
                              </div>
                            </div>

                            <div className="mt-1 flex flex-wrap items-center gap-3">
                              <button
                                type="button"
                                onClick={() => setExtrasOpen((v) => !v)}
                                className="rounded-sm text-xs leading-5 font-medium text-[#52605A] outline-none transition-colors hover:text-[#064734] focus-visible:ring-2 focus-visible:ring-[#064734]"
                              >
                                {extrasOpen
                                  ? isEn
                                    ? 'Show less'
                                    : 'Tampilkan lebih sedikit'
                                  : isEn
                                  ? `+${hiddenCount} more`
                                  : `+${hiddenCount} lainnya`}
                              </button>
                              {onOpenSourcesSheet && sources.length > 0 && (
                                <button
                                  type="button"
                                  onClick={onOpenSourcesSheet}
                                  className="rounded-sm text-xs leading-5 font-medium text-[#064734] outline-none transition-colors hover:underline focus-visible:ring-2 focus-visible:ring-[#064734]"
                                >
                                  {isEn ? 'View all results' : 'Lihat semua hasil'}
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-sm leading-5 text-[#52605A]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center">
                    <Globe className="h-4 w-4 animate-pulse text-[#064734]" strokeWidth={1.75} />
                  </span>
                  <span>{isEn ? 'Searching the web' : 'Mencari di web'}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
