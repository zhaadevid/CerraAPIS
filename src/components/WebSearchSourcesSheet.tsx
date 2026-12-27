import { ExternalLink, Globe, Search, ShieldCheck, X } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { CitationSource, Language } from '../lib/types';
import {
  SearchFavicon,
  safeSourceHref,
  shortSourceDomain,
} from './WebSearchTrace';

export interface WebSearchSourcesSheetProps {
  open: boolean;
  onClose: () => void;
  sources: CitationSource[];
  queries?: string[];
  language?: Language;
}

export function WebSearchSourcesSheet({
  open,
  onClose,
  sources,
  queries = [],
  language = 'id',
}: WebSearchSourcesSheetProps) {
  const isEn = language === 'en';

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="websearch-sheet-title"
      className="fixed inset-0 z-[110] flex items-end justify-center bg-[#031B13]/35 px-2 pb-2 backdrop-blur-[2px] sm:px-4 sm:pb-4"
      onClick={onClose}
    >
      <div
        className="animate-cerra-sheet flex max-h-[78dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-[#E2E4EC] bg-white shadow-[0_-16px_48px_-12px_rgba(3,27,19,0.32)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle */}
        <div className="flex shrink-0 flex-col items-center pt-3 pb-1.5">
          <span className="h-1 w-10 rounded-full bg-[#D4D9D6]" aria-hidden="true" />
        </div>

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#ECEEF3] px-5 pb-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#E6F0EC] text-[#064734]">
              <Globe className="h-4 w-4" strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <h2
                id="websearch-sheet-title"
                className="truncate text-base font-semibold text-[#0D1F18]"
              >
                {isEn ? 'Search Results' : 'Hasil Pencarian'}
              </h2>
              <p className="text-xs text-[#52605A] tabular-nums">
                {sources.length}{' '}
                {isEn
                  ? sources.length === 1
                    ? 'source found'
                    : 'sources found'
                  : 'sumber ditemukan'}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label={isEn ? 'Close' : 'Tutup'}
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F7F7FF] text-[#52605A] transition-colors hover:bg-[#E6F0EC] hover:text-[#064734]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div
          className="flex-1 overflow-y-auto px-4 py-3.5 sm:px-5"
          style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom, 0px))' }}
        >
          {/* Executed Queries */}
          {queries.length > 0 && (
            <div className="mb-4 space-y-1.5">
              <p className="px-1 text-[11px] font-semibold tracking-wide text-[#52605A] uppercase">
                {isEn ? 'Search Queries' : 'Kata Kunci Pencarian'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {queries.map((q) => (
                  <span
                    key={q}
                    className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#E2E4EC] bg-[#F7F7FF] px-3 py-1 text-xs text-[#0D1F18]"
                  >
                    <Search className="h-3 w-3 shrink-0 text-[#064734]" strokeWidth={2} />
                    <span className="truncate">{q}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Sources List */}
          {sources.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl bg-[#F7F7FF] px-6 py-10 text-center">
              <Globe className="h-7 w-7 text-[#52605A]/60" />
              <p className="mt-2.5 text-sm font-medium text-[#0D1F18]">
                {isEn ? 'No search results yet' : 'Belum ada hasil pencarian'}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5" role="list">
              {sources.map((src, idx) => {
                const href = safeSourceHref(src.url);
                const inner = (
                  <>
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F7F7FF] ring-1 ring-[#E2E4EC]">
                        <SearchFavicon
                          domain={src.domain}
                          favicon={src.favicon}
                          size={18}
                        />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-medium text-[#52605A]">
                            <span className="font-mono text-[10px] text-[#064734] tabular-nums">
                              [{idx + 1}]
                            </span>
                            <span className="truncate">
                              {shortSourceDomain(src.domain)}
                            </span>
                            {src.verified !== false && (
                              <ShieldCheck
                                className="h-3 w-3 shrink-0 text-[#064734]"
                                strokeWidth={2}
                              />
                            )}
                          </span>
                          {href && (
                            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#52605A]/60 transition-colors group-hover:text-[#064734]" />
                          )}
                        </div>
                        <p className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-[#0D1F18] transition-colors group-hover:text-[#064734]">
                          {src.title || src.domain}
                        </p>
                        {src.snippet && (
                          <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-[#52605A]">
                            {src.snippet}
                          </p>
                        )}
                        <p className="mt-1.5 truncate font-mono text-[10px] text-[#52605A]/75">
                          {src.domain}
                        </p>
                      </div>
                    </div>
                  </>
                );

                const cardClass =
                  'group block rounded-2xl border border-[#E2E4EC] bg-white p-3.5 transition-all duration-150 hover:border-[#064734]/40 hover:bg-[#F7F7FF]/70';

                return href ? (
                  <a
                    key={src.url}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    role="listitem"
                    className={cardClass}
                  >
                    {inner}
                  </a>
                ) : (
                  <div key={src.url} role="listitem" className={cardClass}>
                    {inner}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
