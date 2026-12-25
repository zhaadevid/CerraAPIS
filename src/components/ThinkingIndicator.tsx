import { forwardRef, useEffect, useState, type HTMLAttributes } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { Language } from '../lib/types';

// Morphing circle -> infinity -> circle -> infinity -> circle path.
// All 3 shapes share the same cubic-Bezier commands for fluid point-to-point interpolation.
const circleA =
  'M 12 8 C 14.21 8 16 9.79 16 12 C 16 14.21 14.21 16 12 16 C 9.79 16 8 14.21 8 12 C 8 9.79 9.79 8 12 8 Z';

const infinity =
  'M 12 12 C 14 8.5 19 8.5 19 12 C 19 15.5 14 15.5 12 12 C 10 8.5 5 8.5 5 12 C 5 15.5 10 15.5 12 12 Z';

const circleB =
  'M 12 16 C 14.21 16 16 14.21 16 12 C 16 9.79 14.21 8 12 8 C 9.79 8 8 9.79 8 12 C 8 14.21 9.79 16 12 16 Z';

const WORDS_ID = ['Berpikir', 'Menganalisis', 'Merancang', 'Menyempurnakan'];
const WORDS_EN = ['Thinking', 'Analyzing', 'Planning', 'Refining'];

export interface ThinkingIndicatorProps extends HTMLAttributes<HTMLDivElement> {
  showIcon?: boolean;
  language?: Language;
  /** Optional live status override (e.g. "Mencari di web" or "Memeriksa halaman"). */
  label?: string;
  compact?: boolean;
}

export const ThinkingIndicator = forwardRef<HTMLDivElement, ThinkingIndicatorProps>(
  ({ className = '', showIcon = true, language = 'id', label, compact = false, ...props }, ref) => {
    const words = language === 'en' ? WORDS_EN : WORDS_ID;
    const [index, setIndex] = useState(0);
    const reduceMotion = useReducedMotion() ?? false;

    useEffect(() => {
      if (reduceMotion || label) return;
      const interval = window.setInterval(() => {
        setIndex((i) => (i + 1) % words.length);
      }, 3200);
      return () => window.clearInterval(interval);
    }, [reduceMotion, label, words.length]);

    const activeWord = label || words[index];
    const longestWord = label || words.reduce((a, b) => (a.length >= b.length ? a : b));

    return (
      <div
        ref={ref}
        role="status"
        className={`flex items-center gap-2 py-1 ${className}`}
        {...props}
      >
        <span className="sr-only">{language === 'en' ? 'Thinking...' : 'Berpikir...'}</span>
        {showIcon && (
          <motion.svg
            aria-hidden="true"
            width={compact ? 18 : 20}
            height={compact ? 18 : 20}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.65}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="shrink-0 text-[#064734]"
          >
            {reduceMotion ? (
              <path d={infinity} />
            ) : (
              <motion.path
                d={circleA}
                initial={{ d: circleA }}
                animate={{
                  d: [circleA, infinity, circleB, infinity, circleA],
                }}
                transition={{
                  d: {
                    duration: 6,
                    ease: 'easeInOut',
                    repeat: Infinity,
                    times: [0, 0.25, 0.5, 0.75, 1.0],
                  },
                }}
              />
            )}
          </motion.svg>
        )}

        <span
          aria-hidden="true"
          className={`inline-grid overflow-hidden font-medium ${
            compact ? 'text-xs' : 'text-sm'
          }`}
        >
          <span className="invisible col-start-1 row-start-1 shimmer-text">
            {longestWord}
          </span>
          {reduceMotion ? (
            <span className="col-start-1 row-start-1 shimmer-text">{activeWord}</span>
          ) : (
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={activeWord}
                className="col-start-1 row-start-1 shimmer-text"
                initial={{ y: '80%', opacity: 0 }}
                animate={{
                  y: 0,
                  opacity: 1,
                  transition: { duration: 0.24, ease: [0.4, 0, 0.2, 1] },
                }}
                exit={{
                  y: '-80%',
                  opacity: 0,
                  transition: { duration: 0.16, ease: [0.4, 0, 0.2, 1] },
                }}
              >
                {activeWord}
              </motion.span>
            </AnimatePresence>
          )}
        </span>
      </div>
    );
  }
);

ThinkingIndicator.displayName = 'ThinkingIndicator';
export default ThinkingIndicator;
