import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Download, Globe, MoreVertical, Share2, X } from 'lucide-react';
import type { Language } from '../lib/types';

interface AiImageCardProps {
  url?: string;
  alt?: string;
  loading?: boolean;
  language: Language;
  variant?: 'image' | 'screenshot';
  title?: string;
  favicon?: string;
}

export function AiImageCard({
  url,
  alt,
  loading = false,
  language,
  variant = 'image',
  title,
  favicon,
}: AiImageCardProps) {
  const isScreenshot = variant === 'screenshot';
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [lightboxOpen, setLightboxOpen] = useState<boolean>(false);
  const [imgLoaded, setImgLoaded] = useState<boolean>(false);
  const [favFailed, setFavFailed] = useState<boolean>(false);
  const [shareToast, setShareToast] = useState<string>('');
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setImgLoaded(false);
    setMenuOpen(false);
    setLightboxOpen(false);
  }, [url]);

  useEffect(() => {
    setFavFailed(false);
  }, [favicon]);

  useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [menuOpen]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxOpen]);

  const showShimmer = loading || !url || !imgLoaded;
  const ready = !loading && Boolean(url) && imgLoaded;
  const isValidExternalAlt = Boolean(alt && /^https?:\/\//i.test(alt));
  const resolvedTitle = title?.trim() || (isValidExternalAlt ? alt!.replace(/^https?:\/\/(?:www\.)?/i, '').replace(/\/$/, '') : '');

  async function handleDownload() {
    if (!url) return;
    setMenuOpen(false);
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      const ext = blob.type.includes('jpeg') ? 'jpg' : blob.type.includes('webp') ? 'webp' : 'png';
      a.download = `cerra-${isScreenshot ? 'screenshot' : 'ai'}-${Date.now()}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(objUrl), 2500);
    } catch {
      const a = document.createElement('a');
      a.href = url;
      a.download = `cerra-${isScreenshot ? 'screenshot' : 'ai'}-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  }

  async function handleShare() {
    if (!url) return;
    setMenuOpen(false);
    const shareTarget =
      url.startsWith('data:') && isValidExternalAlt
        ? alt!
        : url.startsWith('http')
        ? url
        : `${window.location.origin}${url}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: resolvedTitle || (isScreenshot ? 'Cerra AI Screenshot' : 'Cerra AI Image'),
          text:
            resolvedTitle ||
            (language === 'en' ? 'Shared from Cerra AI' : 'Dibagikan dari Cerra AI'),
          url: shareTarget,
        });
        return;
      }
    } catch {
      // Fall back to clipboard copy if share canceled or unsupported
    }
    try {
      await navigator.clipboard.writeText(shareTarget);
      setShareToast(language === 'en' ? 'Link copied' : 'Tautan disalin');
      window.setTimeout(() => setShareToast(''), 2200);
    } catch {
      // Ignore clipboard failures
    }
  }

  return (
    <>
      <div
        className={`relative overflow-hidden rounded-2xl border border-[#E2E4EC] bg-[#F7F7FF] ${
          showShimmer
            ? isScreenshot
              ? 'aspect-[16/10] w-full max-w-[460px]'
              : 'aspect-square w-full max-w-[340px]'
            : isScreenshot
            ? 'inline-block w-fit max-w-full sm:max-w-[540px]'
            : 'inline-block w-fit max-w-full sm:max-w-[420px]'
        }`}
      >
        {showShimmer && (
          <div className="cerra-skeleton-shimmer absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
            <span className="h-8 w-8 animate-spin rounded-full border-2 border-[#064734]/20 border-t-[#064734]" />
            <p className="mt-3 text-xs font-medium text-[#52605A]">
              {isScreenshot
                ? language === 'en'
                  ? 'Capturing page...'
                  : 'Mengambil tangkapan layar...'
                : language === 'en'
                ? 'Generating image...'
                : 'Sedang membuat gambar...'}
            </p>
          </div>
        )}

        {url && (
          <img
            src={url}
            alt={
              resolvedTitle ||
              alt ||
              (language === 'en' ? 'Generated by Cerra AI' : 'Gambar dibuat oleh Cerra AI')
            }
            onLoad={() => setImgLoaded(true)}
            onClick={() => {
              if (ready) setLightboxOpen(true);
            }}
            className={`block h-auto max-h-[440px] w-auto max-w-full object-contain transition-opacity duration-300 ${
              ready ? 'cursor-zoom-in opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {ready && (
          <div
            ref={menuRef}
            className="absolute top-2.5 right-2.5 z-10"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label={language === 'en' ? 'Image options' : 'Opsi gambar'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-md transition-colors hover:bg-black/75 active:scale-95"
            >
              <MoreVertical className="h-4 w-4" />
            </button>

            {menuOpen && (
              <div className="animate-cerra-panel absolute right-0 mt-1.5 w-36 overflow-hidden rounded-xl border border-[#E2E4EC] bg-white p-1 shadow-[0_14px_30px_-8px_rgba(3,27,19,0.28)]">
                <button
                  type="button"
                  onClick={() => void handleDownload()}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#0D1F18] transition-colors hover:bg-[#E6F0EC] hover:text-[#064734]"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" />
                  <span>{language === 'en' ? 'Download' : 'Unduh'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-[#0D1F18] transition-colors hover:bg-[#E6F0EC] hover:text-[#064734]"
                >
                  <Share2 className="h-3.5 w-3.5 shrink-0" />
                  <span>{language === 'en' ? 'Share' : 'Bagikan'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {shareToast && !lightboxOpen && (
          <div className="animate-cerra-panel absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#064734] px-3 py-1.5 text-[11px] font-medium text-[#F7F7FF] shadow-md">
            <Check className="h-3 w-3" />
            <span>{shareToast}</span>
          </div>
        )}
      </div>

      {lightboxOpen &&
        url &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={resolvedTitle || (language === 'en' ? 'Image preview' : 'Pratinjau gambar')}
            className="cerra-admin-backdrop fixed inset-0 z-[120] flex flex-col bg-black/94 backdrop-blur-sm"
            onClick={() => setLightboxOpen(false)}
          >
            {/* Top action bar: Close + Download & Share */}
            <div
              className="flex shrink-0 items-center justify-between gap-3 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label={language === 'en' ? 'Close preview' : 'Tutup pratinjau'}
                onClick={() => setLightboxOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/12 text-white transition-colors hover:bg-white/22 active:scale-95"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleDownload()}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-white/14 px-4 text-xs font-medium text-white transition-colors hover:bg-white/24 active:scale-95"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  <span>{language === 'en' ? 'Download' : 'Unduh'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleShare()}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-[#064734] px-4 text-xs font-medium text-white transition-colors hover:bg-[#0A6349] active:scale-95"
                >
                  <Share2 className="h-4 w-4 shrink-0" />
                  <span>{language === 'en' ? 'Share' : 'Bagikan'}</span>
                </button>
              </div>
            </div>

            {/* Centered full uncropped image */}
            <div className="flex min-h-0 flex-1 items-center justify-center p-3 sm:p-6">
              <img
                src={url}
                alt={resolvedTitle || alt || 'Preview'}
                onClick={(e) => e.stopPropagation()}
                className="max-h-full max-w-full rounded-xl object-contain shadow-2xl"
              />
            </div>

            {/* Optional site caption / share toast */}
            <div
              className="flex shrink-0 items-center justify-center px-4 pt-1 pb-[max(0.9rem,env(safe-area-inset-bottom))]"
              onClick={(e) => e.stopPropagation()}
            >
              {shareToast ? (
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#064734] px-3.5 py-1.5 text-xs font-medium text-white shadow-md">
                  <Check className="h-3.5 w-3.5" />
                  <span>{shareToast}</span>
                </div>
              ) : isScreenshot && resolvedTitle ? (
                <div className="inline-flex max-w-full items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-medium text-white/90">
                  {favicon && !favFailed ? (
                    <img
                      src={favicon}
                      alt=""
                      className="h-4 w-4 shrink-0 rounded-sm bg-white object-cover"
                      onError={() => setFavFailed(true)}
                    />
                  ) : (
                    <Globe className="h-3.5 w-3.5 shrink-0 text-white/75" />
                  )}
                  <span className="truncate">{resolvedTitle}</span>
                </div>
              ) : null}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
