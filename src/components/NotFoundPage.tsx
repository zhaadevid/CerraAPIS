import { ArrowLeft } from 'lucide-react';
import type { Language } from '../lib/types';
import { CERRA_LOGO_URL } from '../lib/assets';

interface NotFoundPageProps {
  language: Language;
  authenticated: boolean;
  pathname: string;
  onGoHome: () => void;
}

export function NotFoundPage({
  language,
  authenticated,
  onGoHome,
}: NotFoundPageProps) {
  const isEn = language === 'en';

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-[#F7F7FF] text-[#0D1F18]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 h-16 shrink-0 border-b border-[#E2E4EC]/80 bg-[#F7F7FF]/80 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onGoHome}
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap transition-opacity hover:opacity-85"
          >
            <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg bg-black">
              <img
                src={CERRA_LOGO_URL}
                alt="Cerra API"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </span>
            <span className="text-base font-bold tracking-tight text-[#064734]">
              Cerra API
            </span>
          </button>

          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-full bg-[#064734] px-5 text-xs font-semibold text-[#F7F7FF] transition-all duration-200 hover:bg-[#043627] active:scale-95"
          >
            {authenticated ? (isEn ? 'Dashboard' : 'Dasbor') : isEn ? 'Home' : 'Beranda'}
          </button>
        </div>
      </header>

      {/* Full-Screen Centered 404 Stage */}
      <main className="relative flex flex-1 flex-col items-center justify-center px-6 py-16 text-center sm:py-24">
        {/* Soft optical refraction backdrop behind the liquid glass numerals */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <div className="cerra-404-orb-a absolute top-1/2 left-1/2 h-[340px] w-[340px] -translate-x-[68%] -translate-y-[58%] rounded-full blur-3xl sm:h-[460px] sm:w-[460px]" />
          <div className="cerra-404-orb-b absolute top-1/2 left-1/2 h-[300px] w-[300px] -translate-x-[22%] -translate-y-[42%] rounded-full blur-3xl sm:h-[420px] sm:w-[420px]" />
          <div className="cerra-404-orb-c absolute top-1/2 left-1/2 h-[220px] w-[420px] -translate-x-1/2 -translate-y-[56%] rounded-full blur-2xl sm:h-[260px] sm:w-[620px]" />
        </div>

        <div className="animate-cerra-up relative z-10 flex flex-col items-center">
          {/* Large Liquid Glass 404 */}
          <div className="cerra-liquid-404-wrap select-none" aria-label="404">
            <svg
              viewBox="0 0 760 280"
              className="cerra-liquid-404-svg h-auto w-[min(92vw,680px)] overflow-visible"
              role="img"
              aria-hidden="true"
            >
              <defs>
                {/* Translucent liquid glass body fill */}
                <linearGradient id="cerra404Body" x1="12%" y1="0%" x2="88%" y2="100%">
                  <stop offset="0%" className="cerra-404-glass-stop-1" />
                  <stop offset="38%" className="cerra-404-glass-stop-2" />
                  <stop offset="68%" className="cerra-404-glass-stop-3" />
                  <stop offset="100%" className="cerra-404-glass-stop-4" />
                </linearGradient>

                {/* Crisp diagonal specular rim highlight */}
                <linearGradient id="cerra404Rim" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" className="cerra-404-rim-stop-1" />
                  <stop offset="35%" className="cerra-404-rim-stop-2" />
                  <stop offset="68%" className="cerra-404-rim-stop-3" />
                  <stop offset="100%" className="cerra-404-rim-stop-4" />
                </linearGradient>

                {/* Subtle internal chromatic refraction tint */}
                <linearGradient id="cerra404Caustic" x1="0%" y1="100%" x2="100%" y2="0%">
                  <stop offset="0%" className="cerra-404-caustic-stop-1" />
                  <stop offset="50%" className="cerra-404-caustic-stop-2" />
                  <stop offset="100%" className="cerra-404-caustic-stop-3" />
                </linearGradient>

                {/* Soft top-edge meniscus highlight */}
                <linearGradient id="cerra404Gloss" x1="50%" y1="0%" x2="50%" y2="62%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
                  <stop offset="45%" stopColor="#ffffff" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>

                {/* Animated liquid glass sheen sweep */}
                <linearGradient
                  id="cerra404SheenGrad"
                  gradientUnits="userSpaceOnUse"
                  x1="-220"
                  y1="0"
                  x2="180"
                  y2="140"
                >
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
                  <stop offset="46%" stopColor="#ffffff" stopOpacity="0.82" />
                  <stop offset="56%" stopColor="#d8fff0" stopOpacity="0.48" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                  <animateTransform
                    attributeName="gradientTransform"
                    type="translate"
                    from="-240 0"
                    to="1040 0"
                    dur="6.8s"
                    repeatCount="indefinite"
                  />
                </linearGradient>

                {/* 3D liquid glass bevel & specular lighting filter */}
                <filter
                  id="cerra404LiquidFilter"
                  x="-12%"
                  y="-18%"
                  width="124%"
                  height="140%"
                  colorInterpolationFilters="sRGB"
                >
                  <feGaussianBlur in="SourceAlpha" stdDeviation="6" result="alphaBlur" />
                  <feSpecularLighting
                    in="alphaBlur"
                    surfaceScale="7"
                    specularConstant="1.15"
                    specularExponent="22"
                    lightingColor="#ffffff"
                    result="specOut"
                  >
                    <feDistantLight azimuth="225" elevation="52" />
                  </feSpecularLighting>
                  <feComposite
                    in="specOut"
                    in2="SourceAlpha"
                    operator="in"
                    result="specClipped"
                  />
                  <feOffset dx="0" dy="4" in="alphaBlur" result="innerOff" />
                  <feComposite
                    in="SourceAlpha"
                    in2="innerOff"
                    operator="out"
                    result="innerRim"
                  />
                  <feFlood floodColor="#ffffff" floodOpacity="0.6" result="rimColor" />
                  <feComposite
                    in="rimColor"
                    in2="innerRim"
                    operator="in"
                    result="innerHighlight"
                  />
                  <feMerge>
                    <feMergeNode in="SourceGraphic" />
                    <feMergeNode in="specClipped" />
                    <feMergeNode in="innerHighlight" />
                  </feMerge>
                </filter>
              </defs>

              {/* Soft chromatic refraction backing slightly offset */}
              <text
                x="50%"
                y="54%"
                textAnchor="middle"
                dominantBaseline="middle"
                fill="url(#cerra404Caustic)"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                fontSize="248"
                fontWeight="800"
                letterSpacing="-14"
                style={{ fontVariantNumeric: 'tabular-nums' }}
                transform="translate(0, 6)"
              >
                404
              </text>

              {/* Main sculpted liquid glass glyphs */}
              <text
                x="50%"
                y="54%"
                textAnchor="middle"
                dominantBaseline="middle"
                fill="url(#cerra404Body)"
                stroke="url(#cerra404Rim)"
                strokeWidth="3.5"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                fontSize="248"
                fontWeight="800"
                letterSpacing="-14"
                style={{ fontVariantNumeric: 'tabular-nums' }}
                filter="url(#cerra404LiquidFilter)"
              >
                404
              </text>

              {/* Crisp upper meniscus gloss layer */}
              <text
                x="50%"
                y="54%"
                textAnchor="middle"
                dominantBaseline="middle"
                fill="url(#cerra404Gloss)"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                fontSize="248"
                fontWeight="800"
                letterSpacing="-14"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                404
              </text>

              {/* Pixel-locked animated liquid light sheen */}
              <text
                x="50%"
                y="54%"
                textAnchor="middle"
                dominantBaseline="middle"
                fill="url(#cerra404SheenGrad)"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                fontSize="248"
                fontWeight="800"
                letterSpacing="-14"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                404
              </text>
            </svg>
          </div>

          <h1
            className="mt-4 text-2xl font-bold tracking-tight text-[#0D1F18] sm:text-3xl"
            style={{ textWrap: 'balance' }}
          >
            {isEn ? 'Page not found' : 'Halaman tidak ditemukan'}
          </h1>

          <p className="mt-3 max-w-md text-sm leading-relaxed text-[#52605A] sm:text-base">
            {isEn
              ? 'The address you opened does not exist or its link has been moved.'
              : 'Alamat yang Anda buka tidak tersedia atau tautannya sudah dipindahkan.'}
          </p>

          <button
            type="button"
            onClick={onGoHome}
            className="cerra-back-btn mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-[#064734] px-7 text-sm font-semibold text-[#F7F7FF] hover:bg-[#043627]"
          >
            <ArrowLeft className="cerra-back-icon h-4 w-4" />
            <span>{isEn ? 'Back' : 'Kembali'}</span>
          </button>
        </div>
      </main>
    </div>
  );
}
