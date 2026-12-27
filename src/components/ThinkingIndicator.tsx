import { forwardRef, useEffect, useState, type HTMLAttributes } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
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

const LOOP_TIMES = [
  0.0,
  0.14,
  0.28,
  0.38,
  0.46,
  0.54,
  0.62,
  0.70,
  0.78,
  0.86,
  0.94,
  1.0,
];

const LOOP_DURATION = 3.2;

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
    const reduceMotion = useReducedMotion() ?? false;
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
                  initial={
                    reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.45, rotate: -18 }
                  }
                  animate={{ opacity: 1, scale: 1, rotate: 0 }}
                  exit={
                    reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.45, rotate: 18 }
                  }
                  transition={{ duration: reduceMotion ? 0.12 : 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="relative flex items-center justify-center"
                >
                  {!reduceMotion && (
                    <motion.span
                      className="absolute inset-[-3px] rounded-full border border-[#10B981]/55"
                      animate={{ scale: [0.95, 1.25, 0.95], opacity: [0.75, 0.15, 0.75] }}
                      transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                    />
                  )}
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
              ) : reduceMotion ? (
                <motion.div
                  key="dots-static"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.12 }}
                  className="flex items-center gap-1"
                >
                  <span className={`${dotSizeClass} rounded-full bg-current`} />
                  <span className={`${dotSizeClass} rounded-full bg-current`} />
                  <span className={`${dotSizeClass} rounded-full bg-current`} />
                </motion.div>
              ) : (
                <motion.div
                  key="dots-anim"
                  initial={{ opacity: 0, scale: 0.55 }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                    rotate: [0, 360, 720, 1080, 1080, 1080, 1080, 1080, 1080, 1080, 1080, 1080],
                  }}
                  exit={{ opacity: 0, scale: 0.55 }}
                  transition={{
                    opacity: { duration: 0.2 },
                    scale: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
                    rotate: {
                      duration: LOOP_DURATION,
                      times: LOOP_TIMES,
                      ease: 'easeInOut',
                      repeat: Infinity,
                    },
                  }}
                  className="relative flex h-full w-full items-center justify-center"
                >
                  {/* Dot 1: Puncak segitiga -> menyatu di tengah -> dot kiri naik-turun -> segitiga */}
                  <motion.span
                    className={`absolute rounded-full bg-current ${dotSizeClass}`}
                    animate={{
                      x: [0, 0, 0, 0, 0, -6.5, -6.5, -6.5, -6.5, -6.5, 0, 0].map(
                        (v) => v * scaleFactor
                      ),
                      y: [-5, -5, -5, -2.2, 0, 0, -4.5, 1, 0, 0, -5, -5].map(
                        (v) => v * scaleFactor
                      ),
                      scale: [1, 1, 1, 1.05, 1.35, 1, 1.15, 0.95, 1, 1, 1, 1],
                    }}
                    transition={{
                      duration: LOOP_DURATION,
                      times: LOOP_TIMES,
                      ease: 'easeInOut',
                      repeat: Infinity,
                    }}
                  />

                  {/* Dot 2: Kanan bawah segitiga -> menyatu di tengah -> dot tengah naik-turun -> segitiga */}
                  <motion.span
                    className={`absolute rounded-full bg-current ${dotSizeClass}`}
                    animate={{
                      x: [4.5, 4.5, 4.5, 2, 0, 0, 0, 0, 0, 0, 4.5, 4.5].map(
                        (v) => v * scaleFactor
                      ),
                      y: [3.2, 3.2, 3.2, 1.4, 0, 0, 0.6, -4.5, 1, 0, 3.2, 3.2].map(
                        (v) => v * scaleFactor
                      ),
                      scale: [1, 1, 1, 1.05, 1.35, 1, 1, 1.15, 0.95, 1, 1, 1],
                    }}
                    transition={{
                      duration: LOOP_DURATION,
                      times: LOOP_TIMES,
                      ease: 'easeInOut',
                      repeat: Infinity,
                    }}
                  />

                  {/* Dot 3: Kiri bawah segitiga -> menyatu di tengah -> dot kanan naik-turun -> segitiga */}
                  <motion.span
                    className={`absolute rounded-full bg-current ${dotSizeClass}`}
                    animate={{
                      x: [-4.5, -4.5, -4.5, -2, 0, 6.5, 6.5, 6.5, 6.5, 6.5, -4.5, -4.5].map(
                        (v) => v * scaleFactor
                      ),
                      y: [3.2, 3.2, 3.2, 1.4, 0, 0, 0, 0.6, -4.5, 0, 3.2, 3.2].map(
                        (v) => v * scaleFactor
                      ),
                      scale: [1, 1, 1, 1.05, 1.35, 1, 1, 1, 1.15, 1, 1, 1],
                    }}
                    transition={{
                      duration: LOOP_DURATION,
                      times: LOOP_TIMES,
                      ease: 'easeInOut',
                      repeat: Infinity,
                    }}
                  />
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
