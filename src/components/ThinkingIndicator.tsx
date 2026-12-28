import { forwardRef, useEffect, useState, type CSSProperties, type HTMLAttributes } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Globe } from 'lucide-react';
import type { Language } from '../lib/types';

export interface ThinkingIndicatorProps extends HTMLAttributes<HTMLDivElement> {
  showIcon?: boolean;
  language?: Language;
  /** Optional live status override (e.g. "Mencari di web" or "Memeriksa halaman"). */
  label?: string;
  compact?: boolean;
  /** When true, smoothly morphs the 3-dot icon into the active site favicon being searched. */
  searchPhase?: boolean;
  activeDomain?: string;
  activeFavicon?: string;
}

export const ThinkingIndicator = forwardRef<HTMLDivElement, ThinkingIndicatorProps>(
  (
    {
      className = '',
      showIcon = true,
      label,
      compact = false,
      searchPhase = false,
      activeDomain,
      activeFavicon,
      ...props
    },
    ref
  ) => {
    const [favFailed, setFavFailed] = useState(false);

    useEffect(() => {
      setFavFailed(false);
    }, [activeDomain, activeFavicon]);

    const displayText = label?.trim() ? label : 'Thinking...';
    const dotSizeClass = compact ? 'h-1 w-1' : 'h-[4.5px] w-[4.5px]';
    const scaleFactor = compact ? 0.82 : 1;
    const resolvedFavicon =
      activeFavicon ||
      (activeDomain
        ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(activeDomain)}&sz=32`
        : '');
    const showSearchFavicon = Boolean(searchPhase && (resolvedFavicon || activeDomain));
    const faviconSize = compact ? 15 : 18;
    const dotsStyle = { '--think-scale': scaleFactor } as CSSProperties;

    return (
      <div
        ref={ref}
        role="status"
        aria-live="polite"
        className={`inline-flex items-center gap-2 py-1 ${className}`}
        {...props}
      >
        <span className="sr-only">{displayText}</span>

        {showIcon && (
          <div
            aria-hidden="true"
            className={`relative flex shrink-0 items-center justify-center text-[#064734] ${
              compact ? 'h-4 w-6' : 'h-5 w-7'
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              {showSearchFavicon ? (
                <motion.span
                  key={`fav-${activeDomain || 'globe'}`}
                  initial={{ opacity: 0, scale: 0.45, rotate: -18 }}
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={{ opacity: 0, scale: 0.45, rotate: 18 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="relative flex items-center justify-center"
                >
                  <span className="cerra-think-pulse absolute inset-[-3px] rounded-full border border-[#10B981]/60" />
                  {favFailed || !resolvedFavicon ? (
                    <span
                      className="flex items-center justify-center rounded-full bg-[#E6F0EC] text-[#064734] ring-1 ring-[#064734]/20"
                      style={{ width: faviconSize, height: faviconSize }}
                    >
                      <Globe
                        style={{
                          width: Math.max(10, faviconSize - 6),
                          height: Math.max(10, faviconSize - 6),
                        }}
                      />
                    </span>
                  ) : (
                    <img
                      src={resolvedFavicon}
                      alt=""
                      width={faviconSize}
                      height={faviconSize}
                      onError={() => setFavFailed(true)}
                      className="rounded-full bg-white object-cover ring-1 ring-[#064734]/25 shadow-xs"
                      style={{ width: faviconSize, height: faviconSize }}
                    />
                  )}
                </motion.span>
              ) : (
                <motion.div
                  key="dots-anim"
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="relative flex h-full w-full items-center justify-center"
                  style={dotsStyle}
                >
                  <div className="cerra-think-spin relative flex h-full w-full items-center justify-center">
                    <span
                      className={`cerra-think-dot-1 absolute rounded-full bg-current ${dotSizeClass}`}
                    />
                    <span
                      className={`cerra-think-dot-2 absolute rounded-full bg-current ${dotSizeClass}`}
                    />
                    <span
                      className={`cerra-think-dot-3 absolute rounded-full bg-current ${dotSizeClass}`}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        <span
          aria-hidden="true"
          className={`shimmer-text font-medium ${compact ? 'text-xs' : 'text-sm'}`}
        >
          {displayText}
        </span>
      </div>
    );
  }
);

ThinkingIndicator.displayName = 'ThinkingIndicator';
export default ThinkingIndicator;
