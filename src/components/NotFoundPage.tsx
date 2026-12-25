import { ArrowLeft, Compass } from 'lucide-react';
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
  pathname,
  onGoHome,
}: NotFoundPageProps) {
  const isEn = language === 'en';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F7FF] px-4 py-12 text-[#0D1F18]">
      <div className="animate-cerra-up w-full max-w-md rounded-3xl border border-[#E2E4EC] bg-white p-8 text-center shadow-[0_20px_50px_-28px_rgba(6,71,52,0.28)]">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-black">
          <img src={CERRA_LOGO_URL} alt="Cerra API" className="h-full w-full object-cover" />
        </div>

        <p className="font-mono text-5xl font-bold tracking-tight tabular-nums text-[#064734]">
          404
        </p>

        <h1 className="mt-3 text-xl font-bold tracking-tight text-[#0D1F18]">
          {isEn ? 'Page not found' : 'Halaman tidak ditemukan'}
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-[#52605A]">
          {isEn
            ? 'The address you opened does not exist or may have been moved.'
            : 'Alamat yang Anda buka tidak tersedia atau tautannya sudah dipindahkan.'}
        </p>

        {pathname && pathname !== '/' && (
          <div className="mt-4 inline-flex max-w-full items-center gap-2 rounded-xl border border-[#E2E4EC] bg-[#F7F7FF] px-3.5 py-2 text-xs text-[#52605A]">
            <Compass className="h-3.5 w-3.5 shrink-0 text-[#064734]" />
            <span className="truncate font-mono">{pathname}</span>
          </div>
        )}

        <div className="mt-7 flex justify-center">
          <button
            type="button"
            onClick={onGoHome}
            className="cerra-back-btn inline-flex h-11 items-center gap-2 rounded-full bg-[#064734] px-6 text-sm font-semibold text-[#F7F7FF] hover:bg-[#043627]"
          >
            <ArrowLeft className="cerra-back-icon h-4 w-4" />
            <span>
              {authenticated
                ? isEn
                  ? 'Back to Dashboard'
                  : 'Kembali ke Dashboard'
                : isEn
                ? 'Back to Home'
                : 'Kembali ke Beranda'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
