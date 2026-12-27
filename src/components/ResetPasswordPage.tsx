import { useState } from 'react';
import { CheckCircle2, ArrowLeft, AlertCircle } from 'lucide-react';
import type { Language } from '../lib/types';
import { CERRA_LOGO_URL } from '../lib/assets';
import { getCopy } from '../lib/i18n';

interface ResetPasswordPageProps {
  token: string;
  email: string;
  loading?: boolean;
  invalidError?: string;
  language: Language;
  onSuccess: () => void;
  onClose: () => void;
}

export function ResetPasswordPage({
  token,
  email,
  loading = false,
  invalidError = '',
  language,
  onSuccess,
  onClose,
}: ResetPasswordPageProps) {
  const t = getCopy(language).profile;
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setError(
        language === 'id'
          ? 'Kata sandi minimal harus 8 karakter.'
          : 'Password must be at least 8 characters.'
      );
      return;
    }
    if (password !== confirm) {
      setError(
        language === 'id'
          ? 'Konfirmasi kata sandi tidak cocok.'
          : 'Passwords do not match.'
      );
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/confirm-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        throw new Error(
          json.error ||
            (language === 'id' ? 'Gagal memperbarui kata sandi.' : 'Failed to update password.')
        );
      }
      setDone(true);
      onSuccess();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : language === 'id'
          ? 'Gagal memperbarui kata sandi.'
          : 'Failed to update password.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F7FF] px-4 py-10">
      <div className="w-full max-w-md">
        <button
          type="button"
          onClick={onClose}
          className="cerra-back-btn mb-6 inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E2E4EC] bg-white px-3.5 text-xs font-medium text-[#52605A] hover:border-[#064734]/40 hover:text-[#064734]"
        >
          <ArrowLeft className="cerra-back-icon h-4 w-4" />
          <span>{language === 'id' ? 'Kembali' : 'Back'}</span>
        </button>

        <div className="rounded-3xl border border-[#E2E4EC] bg-white p-7 shadow-sm">
          <div className="mb-5 h-12 w-12 overflow-hidden rounded-2xl bg-black">
            <img
              src={CERRA_LOGO_URL}
              alt="Cerra API"
              className="h-full w-full object-cover"
            />
          </div>

          <h1 className="text-xl font-semibold text-[#0D1F18]">{t.resetPageTitle}</h1>

          {loading ? (
            <p className="mt-4 text-sm text-[#52605A]">
              {language === 'id'
                ? 'Memverifikasi halaman reset kata sandi...'
                : 'Verifying password reset page...'}
            </p>
          ) : invalidError ? (
            <div className="mt-5 space-y-5">
              <div className="flex items-start gap-2.5 rounded-2xl bg-red-50 p-4 text-sm text-red-700">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                <p>{invalidError}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="h-11 w-full rounded-full bg-[#064734] text-sm font-medium text-[#F7F7FF] hover:bg-[#043627]"
              >
                {language === 'id' ? 'Kembali' : 'Back'}
              </button>
            </div>
          ) : (
            <>
              <p className="mt-1.5 text-sm text-[#52605A]">
                {t.resetPageSubtitle}{' '}
                <span className="font-mono font-medium text-[#0D1F18]">{email}</span>
              </p>

              {done ? (
                <div className="mt-6 space-y-5">
                  <div className="flex items-start gap-2.5 rounded-2xl bg-[#E6F0EC] p-4 text-sm text-[#064734]">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
                    <p>
                      {language === 'id'
                        ? 'Kata sandi Anda telah berhasil diperbarui.'
                        : 'Your password has been updated successfully.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="h-11 w-full rounded-full bg-[#064734] text-sm font-medium text-[#F7F7FF] hover:bg-[#043627]"
                  >
                    {language === 'id' ? 'Lanjutkan' : 'Continue'}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  <div>
                    <label
                      htmlFor="new-pwd"
                      className="mb-1.5 block text-xs font-medium text-[#52605A]"
                    >
                      {t.newPassword}
                    </label>
                    <input
                      id="new-pwd"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={8}
                      className="h-11 w-full rounded-xl border border-[#E2E4EC] bg-[#F7F7FF]/60 px-4 text-sm text-[#0D1F18] focus:border-[#064734] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="confirm-pwd"
                      className="mb-1.5 block text-xs font-medium text-[#52605A]"
                    >
                      {t.confirmPassword}
                    </label>
                    <input
                      id="confirm-pwd"
                      type="password"
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      required
                      minLength={8}
                      className="h-11 w-full rounded-xl border border-[#E2E4EC] bg-[#F7F7FF]/60 px-4 text-sm text-[#0D1F18] focus:border-[#064734] focus:bg-white focus:outline-none"
                    />
                  </div>

                  {error && <p className="text-xs font-medium text-red-600">{error}</p>}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-11 w-full rounded-full bg-[#064734] text-sm font-medium text-[#F7F7FF] transition-colors hover:bg-[#043627] disabled:opacity-60"
                  >
                    {submitting ? '...' : t.updatePassword}
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
