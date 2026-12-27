import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Mail,
  Lock,
  Globe,
  ChevronDown,
  ShieldCheck,
  Monitor,
  Smartphone,
  Clock,
  KeyRound,
  ChevronRight,
  LogOut,
  X,
} from 'lucide-react';
import type { CerraState, Language } from '../lib/types';
import { deriveProfileFromEmail, formatRelativeDate } from '../lib/store';
import { getCopy } from '../lib/i18n';

interface ProfileViewProps {
  state: CerraState;
  onUpdateProfile: (patch: { name?: string; username?: string; email?: string; language?: Language }) => Promise<boolean> | boolean;
  onRevokeSession: (sessionId: string) => void;
  onOpenApiKeys: () => void;
  onLogout: () => void;
  onSessionExpired?: () => void;
}

export function ProfileView({
  state,
  onUpdateProfile,
  onRevokeSession,
  onOpenApiKeys,
  onLogout,
  onSessionExpired,
}: ProfileViewProps) {
  const { profile, sessions, loginActivities } = state;
  const lang = profile.language;
  const t = getCopy(lang).profile;

  const derived = deriveProfileFromEmail(profile.email);
  const [name, setName] = useState(profile.name || derived.name);
  const [username, setUsername] = useState(profile.username || derived.username);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaveError, setProfileSaveError] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [avatarErr, setAvatarErr] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement | null>(null);
  const savedTimerRef = useRef<number | null>(null);

  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetResult, setResetResult] = useState<{ email: string } | null>(null);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  useEffect(() => {
    setAvatarErr(false);
  }, [profile.avatarUrl]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!logoutConfirmOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setLogoutConfirmOpen(false);
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [logoutConfirmOpen]);

  useEffect(() => {
    setName(profile.name || derived.name);
    setUsername(profile.username || derived.username);
  }, [profile.name, profile.username, derived.name, derived.username]);

  useEffect(() => {
    if (!langMenuOpen) return;
    function onPointerDown(e: MouseEvent) {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setLangMenuOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [langMenuOpen]);

  const nameWords = (profile.name || derived.name).split(/\s+/).filter(Boolean);
  const initials =
    nameWords.length >= 2
      ? `${nameWords[0][0]}${nameWords[1][0]}`.toUpperCase()
      : (nameWords[0] || derived.initials).slice(0, 2).toUpperCase();

  const langOptions: Array<{ code: Language; label: string }> = [
    { code: 'id', label: 'Bahasa Indonesia' },
    { code: 'en', label: 'English' },
  ];
  const currentLangLabel =
    langOptions.find((item) => item.code === profile.language)?.label || 'Bahasa Indonesia';

  async function handleSaveIdentity(e: React.FormEvent) {
    e.preventDefault();
    if (savingProfile) return;
    const cleanName = name.trim() || derived.name;
    const cleanUser = username.trim().replace(/^@+/, '') || derived.username;
    setSavingProfile(true);
    setProfileSaveError('');
    setSavedNotice(false);
    try {
      const ok = await onUpdateProfile({
        name: cleanName,
        username: cleanUser,
      });
      if (!ok) {
        setProfileSaveError(
          lang === 'en'
            ? 'Failed to save profile changes to server.'
            : 'Gagal menyimpan perubahan profil ke server.'
        );
        return;
      }
      setSavedNotice(true);
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
      savedTimerRef.current = window.setTimeout(() => {
        savedTimerRef.current = null;
        setSavedNotice(false);
      }, 2500);
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleRequestReset() {
    setResetLoading(true);
    setResetError('');
    setResetResult(null);
    try {
      const res = await fetch('/api/auth/request-reset', {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: profile.email, language: lang }),
      });
      if (res.status === 401) {
        onSessionExpired?.();
        return;
      }
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        email?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        throw new Error(
          json.error ||
            (lang === 'en'
              ? 'Failed to send password reset email.'
              : 'Gagal mengirim email reset kata sandi.')
        );
      }
      setResetResult({
        email: json.email || profile.email,
      });
    } catch (err: unknown) {
      setResetError(
        err instanceof Error
          ? err.message
          : lang === 'en'
          ? 'Failed to send password reset email.'
          : 'Gagal mengirim email reset kata sandi.'
      );
    } finally {
      setResetLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#0D1F18] sm:text-3xl">
          {t.title}
        </h1>
        <p className="mt-1.5 text-sm text-[#52605A]">{t.subtitle}</p>
      </div>

      {/* Top Row: Circular Profile Card + Name & Username Boxes */}
      <form
        onSubmit={handleSaveIdentity}
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        {/* Card Profile Bulat */}
        <div className="flex flex-col items-center justify-center rounded-2xl bg-[#064734] p-7 text-center text-[#F7F7FF] shadow-[0_10px_28px_-12px_rgba(6,71,52,0.5)] lg:col-span-4">
          <div className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-[#F7F7FF]/25 bg-[#043627]">
            {!avatarErr && profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.name || derived.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
                onError={() => setAvatarErr(true)}
              />
            ) : (
              <span className="text-3xl font-semibold tracking-tight text-[#F7F7FF]">
                {initials}
              </span>
            )}
          </div>
          <h2 className="mt-4 text-lg font-semibold">{profile.name || derived.name}</h2>
          <p className="mt-0.5 font-mono text-xs text-[#F7F7FF]/75">
            @{profile.username || derived.username}
          </p>
        </div>

        {/* Box Nama & Box Username */}
        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-[#E2E4EC] bg-white p-6 lg:col-span-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-name"
                className="mb-2 block text-xs font-medium text-[#52605A]"
              >
                {t.nameLabel}
              </label>
              <input
                id="profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-12 w-full rounded-xl border border-[#E2E4EC] bg-[#F7F7FF]/60 px-4 text-sm font-medium text-[#0D1F18] focus:border-[#064734] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-username"
                className="mb-2 block text-xs font-medium text-[#52605A]"
              >
                {t.usernameLabel}
              </label>
              <div className="flex h-12 items-center rounded-xl border border-[#E2E4EC] bg-[#F7F7FF]/60 px-4 focus-within:border-[#064734] focus-within:bg-white">
                <span className="mr-1 font-mono text-sm text-[#52605A]">@</span>
                <input
                  id="profile-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-transparent font-mono text-sm font-medium text-[#0D1F18] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            {profileSaveError && (
              <span className="text-xs font-medium text-red-600">{profileSaveError}</span>
            )}
            {savedNotice && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#064734]">
                <Check className="h-4 w-4" />
                <span>{t.saved}</span>
              </span>
            )}
            <button
              type="submit"
              disabled={savingProfile}
              className="h-11 rounded-full bg-[#064734] px-6 text-sm font-medium text-[#F7F7FF] transition-colors hover:bg-[#043627] disabled:opacity-60"
            >
              {savingProfile ? (lang === 'en' ? 'Saving...' : 'Menyimpan...') : t.saveProfile}
            </button>
          </div>
        </div>
      </form>

      {/* Account & Security Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Card Akun (Email & Bahasa) */}
        <section className="rounded-2xl border border-[#E2E4EC] bg-white p-6">
          <h3 className="text-base font-semibold text-[#0D1F18]">{t.accountCard}</h3>

          <div className="mt-5 space-y-5">
            <div>
              <label
                htmlFor="profile-email"
                className="mb-2 block text-xs font-medium text-[#52605A]"
              >
                {t.emailLabel}
              </label>
              <div className="flex h-11 items-center gap-2.5 rounded-xl border border-[#E2E4EC] bg-[#F7F7FF] px-3.5 opacity-85">
                <Mail className="h-4 w-4 shrink-0 text-[#52605A]" />
                <input
                  id="profile-email"
                  type="email"
                  value={profile.email}
                  readOnly
                  disabled
                  aria-readonly="true"
                  className="w-full cursor-not-allowed bg-transparent text-sm text-[#52605A] focus:outline-none"
                />
                <Lock className="h-3.5 w-3.5 shrink-0 text-[#52605A]/75" />
              </div>
              <p className="mt-1.5 text-[11px] text-[#52605A]">
                {lang === 'en'
                  ? 'Account email cannot be changed.'
                  : 'Email akun tidak dapat diganti.'}
              </p>
            </div>

            <div ref={langMenuRef} className="relative">
              <label
                htmlFor="profile-lang-btn"
                className="mb-2 block text-xs font-medium text-[#52605A]"
              >
                {t.languageLabel}
              </label>
              <button
                id="profile-lang-btn"
                type="button"
                aria-haspopup="listbox"
                aria-expanded={langMenuOpen}
                onClick={() => setLangMenuOpen((v) => !v)}
                className="flex h-11 w-full items-center justify-between gap-2.5 rounded-xl border border-[#E2E4EC] bg-[#F7F7FF]/60 px-3.5 text-sm font-medium text-[#0D1F18] transition-colors hover:border-[#064734]/40 focus:border-[#064734] focus:bg-white focus:outline-none"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Globe className="h-4 w-4 shrink-0 text-[#064734]" />
                  <span className="truncate">{currentLangLabel}</span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#52605A] transition-transform duration-200 ${
                    langMenuOpen ? 'rotate-180' : 'rotate-0'
                  }`}
                />
              </button>

              {langMenuOpen && (
                <div
                  role="listbox"
                  aria-label={t.languageLabel}
                  className="animate-cerra-panel absolute top-full right-0 left-0 z-30 mt-2 overflow-hidden rounded-xl border border-[#E2E4EC] bg-white p-1.5 shadow-[0_14px_32px_-12px_rgba(6,71,52,0.28)]"
                >
                  {langOptions.map((item) => {
                    const active = profile.language === item.code;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          onUpdateProfile({ language: item.code });
                          setLangMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                          active
                            ? 'bg-[#E6F0EC] text-[#064734]'
                            : 'text-[#0D1F18] hover:bg-[#F7F7FF]'
                        }`}
                      >
                        <span>{item.label}</span>
                        {active && <Check className="h-4 w-4 text-[#064734]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Card Keamanan (Reset Password via Email Link) */}
        <section className="flex flex-col justify-between rounded-2xl border border-[#E2E4EC] bg-white p-6">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#064734]" />
              <h3 className="text-base font-semibold text-[#0D1F18]">{t.securityCard}</h3>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#52605A]">
              {t.securityDesc}
            </p>
            <p className="mt-3 text-xs text-[#52605A] tabular-nums">
              {t.lastChanged}: {formatRelativeDate(profile.passwordUpdatedAt, lang)}
            </p>

            {resetError && (
              <p className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {resetError}
              </p>
            )}

            {resetResult && (
              <div className="mt-4 rounded-xl border border-[#064734]/20 bg-[#E6F0EC] p-4">
                <p className="text-xs font-semibold text-[#064734]">
                  {t.resetSentTitle}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#0D1F18]/80">
                  {t.resetSentDesc}{' '}
                  <span className="font-mono font-medium">{resetResult.email}</span>
                  {lang === 'id'
                    ? '. Periksa kotak masuk atau folder spam Anda.'
                    : '. Check your inbox or spam folder.'}
                </p>
              </div>
            )}
          </div>

          <div className="mt-6">
            <button
              type="button"
              disabled={resetLoading}
              onClick={() => void handleRequestReset()}
              className="h-11 w-full rounded-full border border-[#064734] bg-white px-5 text-sm font-medium text-[#064734] transition-colors hover:bg-[#E6F0EC]/60 disabled:opacity-60 sm:w-auto"
            >
              {resetLoading ? t.resetSending : t.resetBtn}
            </button>
          </div>
        </section>
      </div>

      {/* Card API Keys */}
      <section className="flex flex-col gap-4 rounded-2xl border border-[#E2E4EC] bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E6F0EC] text-[#064734]">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#0D1F18]">
              {lang === 'en' ? 'API Keys' : 'Kunci API'}
            </h3>
            <p className="mt-1 text-sm text-[#52605A]">
              {lang === 'en'
                ? 'Manage gateway API keys with custom rate limits and automatic expiration.'
                : 'Kelola kunci API dengan batas laju permintaan dan masa berlaku otomatis di server.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenApiKeys}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#064734] px-5 text-sm font-semibold text-[#F7F7FF] whitespace-nowrap transition-colors hover:bg-[#043627] active:scale-95"
        >
          <span>{lang === 'en' ? 'Create API Keys' : 'Buat Kunci API'}</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </section>

      {/* Card Sesi Aktif */}
      <section className="rounded-2xl border border-[#E2E4EC] bg-white p-6">
        <h3 className="text-base font-semibold text-[#0D1F18]">{t.sessionsCard}</h3>
        <div className="mt-4 divide-y divide-[#ECEEF3]">
          {sessions.map((sess) => {
            const isMobile = /android|iphone|ipad/i.test(sess.device);
            const DeviceIcon = isMobile ? Smartphone : Monitor;
            return (
              <div
                key={sess.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3.5">
                  <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F7F7FF] text-[#064734]">
                    <DeviceIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#0D1F18]">
                      {sess.device} · {sess.browser}
                    </p>
                    <p className="mt-0.5 text-xs text-[#52605A] tabular-nums">
                      {sess.location} · {sess.ip} · {formatRelativeDate(sess.lastActive, lang)}
                    </p>
                  </div>
                </div>

                {sess.current ? (
                  <span className="self-start text-xs font-semibold text-[#064734] sm:self-auto">
                    {t.currentBadge}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onRevokeSession(sess.id)}
                    className="self-start rounded-full border border-[#E2E4EC] px-4 py-1.5 text-xs font-medium text-[#52605A] transition-colors hover:border-red-300 hover:text-red-700 sm:self-auto"
                  >
                    {t.revoke}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Card Aktivitas Masuk Terbaru */}
      <section className="rounded-2xl border border-[#E2E4EC] bg-white p-6">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-[#064734]" />
          <h3 className="text-base font-semibold text-[#0D1F18]">{t.activityCard}</h3>
        </div>
        {loginActivities.length === 0 ? (
          <p className="mt-4 rounded-xl bg-[#F7F7FF] px-4 py-5 text-center text-xs text-[#52605A]">
            {lang === 'en'
              ? 'No sign-in or password reset activity recorded yet.'
              : 'Belum ada aktivitas masuk atau reset kata sandi.'}
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[#ECEEF3]">
            {loginActivities.map((act) => (
              <div
                key={act.id}
                className="flex flex-col gap-1 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-medium text-[#0D1F18]">
                    {act.device} · {act.method}
                  </p>
                  <p className="mt-0.5 text-xs text-[#52605A] tabular-nums">
                    {act.location} · {act.ip}
                  </p>
                </div>
                <p className="font-mono text-xs text-[#52605A] tabular-nums">
                  {formatRelativeDate(act.timestamp, lang)}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Log Out Action */}
      <section className="flex flex-col gap-4 rounded-2xl border border-red-200/80 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <LogOut className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#0D1F18]">
              {lang === 'en' ? 'Log Out' : 'Keluar Akun'}
            </h3>
            <p className="mt-0.5 text-sm text-[#52605A]">
              {lang === 'en'
                ? 'End your current session on this device.'
                : 'Akhiri sesi aktif Anda di perangkat ini.'}
            </p>
          </div>
        </div>
        <button
          id="profile-logout-btn"
          type="button"
          onClick={() => setLogoutConfirmOpen(true)}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-red-200 bg-red-50 px-6 text-sm font-semibold text-red-700 whitespace-nowrap transition-colors hover:bg-red-600 hover:text-white active:scale-95"
        >
          <LogOut className="h-4 w-4" />
          <span>Log Out</span>
        </button>
      </section>

      {logoutConfirmOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-confirm-title"
            className="fixed inset-0 z-[120] flex items-center justify-center bg-[#0D1F18]/50 p-4 backdrop-blur-xs"
            onClick={() => setLogoutConfirmOpen(false)}
          >
            <div
              className="animate-cerra-panel w-full max-w-sm rounded-3xl border border-[#E2E4EC] bg-white p-6 text-center shadow-[0_28px_70px_-24px_rgba(13,31,24,0.45)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-end">
                <button
                  type="button"
                  aria-label={lang === 'en' ? 'Close' : 'Tutup'}
                  onClick={() => setLogoutConfirmOpen(false)}
                  className="-mt-2 -mr-2 flex h-8 w-8 items-center justify-center rounded-full text-[#52605A] transition-colors hover:bg-[#F7F7FF] hover:text-[#0D1F18]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
                <LogOut className="h-6 w-6" />
              </div>
              <h3
                id="logout-confirm-title"
                className="mt-4 text-lg font-semibold text-[#0D1F18]"
              >
                {lang === 'en' ? 'Confirm Log Out' : 'Konfirmasi Log Out'}
              </h3>
              <p className="mt-2 text-sm text-[#52605A]">
                {lang === 'en'
                  ? 'Are you sure you want to log out from your account?'
                  : 'Yakin ingin keluar dari akun Anda sekarang?'}
              </p>
              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setLogoutConfirmOpen(false)}
                  className="h-11 flex-1 rounded-full border border-[#E2E4EC] bg-white text-sm font-medium text-[#0D1F18] transition-colors hover:bg-[#F7F7FF]"
                >
                  {lang === 'en' ? 'Cancel' : 'Batal'}
                </button>
                <button
                  id="profile-logout-confirm-btn"
                  type="button"
                  onClick={() => {
                    setLogoutConfirmOpen(false);
                    onLogout();
                  }}
                  className="h-11 flex-1 rounded-full bg-red-600 text-sm font-semibold text-white transition-colors hover:bg-red-700 active:scale-95"
                >
                  {lang === 'en' ? 'Yes, Log Out' : 'Ya, Log Out'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
