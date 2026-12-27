import { useEffect, useRef, useState, type FormEvent } from 'react';
import { motion, type Variants } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import {
  HandleSSOCallback,
  useAuth,
  useClerk,
  useSignIn,
  useSignUp,
  useUser,
} from '@clerk/react';
import authCloudscape from '../assets/images/cerra_auth_cloudscape_1798232687850.jpg';
import { ScreenSkeleton } from './ScreenSkeleton';
import { GoogleIcon } from './GoogleIcon';
import {
  extractClerkErrorMessage,
  isAdminClerkOwner,
  isExistingSessionClerkError,
  resolveClerkGoogleTransfer,
  setUserClerkOwner,
  waitForClerkToken,
} from '../lib/clerkSso';
import type { Language } from '../lib/types';

const CLERK_PUBLISHABLE_KEY =
  typeof import.meta.env.VITE_CLERK_PUBLISHABLE_KEY === 'string'
    ? import.meta.env.VITE_CLERK_PUBLISHABLE_KEY.trim()
    : '';

export const isClerkEnabled = Boolean(CLERK_PUBLISHABLE_KEY);


export interface AuthSuccessPayload {
  email: string;
  name?: string;
  avatarUrl?: string;
  passwordUpdatedAt?: string;
}

type AuthMode = 'signup' | 'login' | 'forgot';

interface AuthPageProps {
  initialMode?: AuthMode;
  language?: Language;
  signingOut?: boolean;
  onSuccess: (payload: AuthSuccessPayload) => void;
  onOpenLegal: (type: 'terms' | 'privacy') => void;
  onBackToLanding?: () => void;
  onModeChange?: (mode: AuthMode) => void;
}

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.04,
      delayChildren: 0,
    },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.18,
      ease: 'easeOut',
    },
  },
};

interface AuthShellProps {
  mode: AuthMode;
  language: Language;
  onToggleMode: () => void;
  onBackToLogin?: () => void;
  onOpenLegal: (type: 'terms' | 'privacy') => void;
  name: string;
  email: string;
  password: string;
  termsAccepted: boolean;
  loading: boolean;
  googleLoading?: boolean;
  error: string;
  notice?: string;
  verificationPending?: boolean;
  verificationCode?: string;
  onNameChange: (v: string) => void;
  onEmailChange: (v: string) => void;
  onPasswordChange: (v: string) => void;
  onTermsChange: (v: boolean) => void;
  onVerificationCodeChange?: (v: string) => void;
  onGoogleLogin: () => void;
  onSubmit: (e: FormEvent) => void;
  onForgotPassword?: () => void;
  onBackToLanding?: () => void;
  extraContent?: React.ReactNode;
}

function AuthShell({
  mode,
  language,
  onToggleMode,
  onBackToLogin,
  onOpenLegal,
  name,
  email,
  password,
  termsAccepted,
  loading,
  googleLoading = false,
  error,
  notice,
  verificationPending,
  verificationCode = '',
  onNameChange,
  onEmailChange,
  onPasswordChange,
  onTermsChange,
  onVerificationCodeChange,
  onGoogleLogin,
  onSubmit,
  onForgotPassword,
  onBackToLanding,
  extraContent,
}: AuthShellProps) {
  const isSignup = mode === 'signup';
  const isForgot = mode === 'forgot' && !extraContent;
  const isEn = language === 'en';
  const anyLoading = loading || googleLoading;

  return (
    <div
      className={`relative flex w-full bg-white font-sans text-neutral-950 antialiased selection:bg-neutral-900 selection:text-white ${
        isForgot ? 'h-dvh overflow-hidden' : 'min-h-screen'
      }`}
    >
      {/* Left Form Section */}
      <div
        className={`flex w-full flex-col lg:w-1/2 ${
          isForgot ? 'min-h-0 flex-1 overflow-hidden' : ''
        }`}
      >
        {(isForgot ? onBackToLogin : onBackToLanding) && (
          <div className={isForgot ? 'shrink-0 px-6 pt-4' : 'px-6 pt-5'}>
            <button
              type="button"
              onClick={isForgot ? onBackToLogin : onBackToLanding}
              className="cerra-back-btn inline-flex h-9 items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 text-xs font-medium text-neutral-600 hover:border-neutral-300 hover:text-neutral-950"
            >
              <ArrowLeft className="cerra-back-icon h-3.5 w-3.5" />
              <span>
                {isForgot
                  ? isEn
                    ? 'Back to Sign In'
                    : 'Kembali ke Masuk'
                  : isEn
                  ? 'Back to Home'
                  : 'Kembali ke Beranda'}
              </span>
            </button>
          </div>
        )}
        {/* Form Container */}
        <div
          className={`flex flex-1 items-center justify-center ${
            isForgot
              ? 'min-h-0 overflow-hidden px-5 py-4 sm:px-8'
              : 'mt-4 p-6 md:mt-6 md:p-10'
          }`}
        >
          <motion.div
            key={isForgot ? 'forgot' : 'standard'}
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="w-full max-w-[420px]"
          >
            {/* Titles */}
            <motion.div
              variants={itemVariants}
              className={isForgot ? 'mb-5 text-center' : 'mb-6 text-center'}
            >
              <h1 className="mb-1 text-3xl font-semibold tracking-tight text-neutral-900 md:text-4xl">
                {verificationPending
                  ? isEn
                    ? 'Verify your Email'
                    : 'Verifikasi Email Anda'
                  : isForgot
                  ? isEn
                    ? 'Enter Email'
                    : 'Masukkan Email'
                  : isSignup
                  ? isEn
                    ? 'Create your Account'
                    : 'Buat Akun Anda'
                  : isEn
                  ? 'Welcome back'
                  : 'Selamat Datang Kembali'}
              </h1>
              <p className="text-sm text-neutral-500">
                {verificationPending
                  ? isEn
                    ? `Enter the verification code sent to ${email}`
                    : `Masukkan kode verifikasi yang dikirim ke ${email}`
                  : isForgot
                  ? isEn
                    ? 'Enter your account email to receive a password reset link'
                    : 'Masukkan email akun Anda untuk menerima tautan atur ulang kata sandi'
                  : isSignup
                  ? isEn
                    ? "Let's get started with your Cerra API account"
                    : 'Mulai gunakan akun Cerra API Anda sekarang'
                  : isEn
                  ? 'Sign in to continue to your Cerra API workspace'
                  : 'Masuk untuk melanjutkan ke ruang kerja Cerra API Anda'}
              </p>
            </motion.div>

            {extraContent ? (
              extraContent
            ) : (
              <>
                {!verificationPending && !isForgot && (
                  <>
                    {/* Google Login Button */}
                    <motion.div variants={itemVariants} className="mb-4">
                      <button
                        type="button"
                        disabled={anyLoading}
                        onClick={onGoogleLogin}
                        className="flex w-full items-center justify-center gap-3 rounded-full border border-neutral-200 bg-white px-6 py-3 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 active:bg-neutral-100 disabled:opacity-60"
                      >
                        <GoogleIcon className="text-lg" />
                        <span>
                          {googleLoading
                            ? isEn
                              ? 'Connecting to Google...'
                              : 'Menghubungkan Google...'
                            : isEn
                            ? 'Continue with Google'
                            : 'Masuk dengan Google'}
                        </span>
                      </button>
                    </motion.div>

                    {/* Divider */}
                    <motion.div
                      variants={itemVariants}
                      className="relative mb-6 flex items-center"
                    >
                      <div className="grow border-t border-neutral-200"></div>
                      <span className="px-4 text-sm text-neutral-400">{isEn ? 'or' : 'atau'}</span>
                      <div className="grow border-t border-neutral-200"></div>
                    </motion.div>
                  </>
                )}

                {/* Form */}
                <form onSubmit={onSubmit} className="flex flex-col gap-4">
                  {verificationPending ? (
                    <motion.div variants={itemVariants} className="flex flex-col gap-2">
                      <label
                        htmlFor="verification-code"
                        className="text-sm font-medium text-neutral-800"
                      >
                        {isEn ? 'Verification Code' : 'Kode Verifikasi'}
                      </label>
                      <input
                        id="verification-code"
                        type="text"
                        required
                        value={verificationCode}
                        onChange={(e) => onVerificationCodeChange?.(e.target.value)}
                        placeholder={isEn ? 'Enter 6-digit code' : 'Masukkan kode 6 digit'}
                        className="w-full rounded-full border border-neutral-200 bg-white px-5 py-3 text-sm tracking-widest text-neutral-900 placeholder:text-neutral-300 placeholder:tracking-normal focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:outline-none"
                      />
                    </motion.div>
                  ) : (
                    <>
                      {isSignup && (
                        <motion.div variants={itemVariants} className="flex flex-col gap-2">
                          <label htmlFor="name" className="text-sm font-medium text-neutral-800">
                            {isEn ? 'Name' : 'Nama'}
                          </label>
                          <input
                            id="name"
                            type="text"
                            required
                            value={name}
                            onChange={(e) => onNameChange(e.target.value)}
                            placeholder={isEn ? 'Enter your name' : 'Masukkan nama Anda'}
                            className="w-full rounded-full border border-neutral-200 bg-white px-5 py-3 text-sm text-neutral-900 placeholder:text-neutral-300 focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:outline-none"
                          />
                        </motion.div>
                      )}

                      <motion.div variants={itemVariants} className="flex flex-col gap-2">
                        <label htmlFor="email" className="text-sm font-medium text-neutral-800">
                          Email
                        </label>
                        <input
                          id="email"
                          type="email"
                          required
                          value={email}
                          onChange={(e) => onEmailChange(e.target.value)}
                          placeholder={isEn ? 'Enter your email' : 'Masukkan email Anda'}
                          className="w-full rounded-full border border-neutral-200 bg-white px-5 py-3 text-sm text-neutral-900 placeholder:text-neutral-300 focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:outline-none"
                        />
                      </motion.div>

                      {!isForgot && (
                        <motion.div variants={itemVariants} className="flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-2">
                            <label
                              htmlFor="password"
                              className="text-sm font-medium text-neutral-800"
                            >
                              {isEn ? 'Password' : 'Kata Sandi'}
                            </label>
                            {!isSignup && onForgotPassword && (
                              <button
                                type="button"
                                disabled={loading}
                                onClick={onForgotPassword}
                                className="text-xs font-medium text-neutral-600 transition-colors hover:text-neutral-950 hover:underline disabled:opacity-50"
                              >
                                {isEn ? 'Forgot password?' : 'Lupa kata sandi?'}
                              </button>
                            )}
                          </div>
                          <input
                            id="password"
                            type="password"
                            required
                            minLength={8}
                            value={password}
                            onChange={(e) => onPasswordChange(e.target.value)}
                            placeholder={isEn ? 'Enter your password' : 'Masukkan kata sandi Anda'}
                            className="w-full rounded-full border border-neutral-200 bg-white px-5 py-3 text-sm text-neutral-900 placeholder:text-neutral-300 focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:outline-none"
                          />
                        </motion.div>
                      )}

                      {/* Checkbox */}
                      {isSignup && (
                        <motion.div variants={itemVariants} className="flex items-start gap-3">
                          <div className="flex h-5 items-center">
                            <input
                              id="terms"
                              type="checkbox"
                              checked={termsAccepted}
                              onChange={(e) => onTermsChange(e.target.checked)}
                              className="h-4 w-4 rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900"
                            />
                          </div>
                          <label htmlFor="terms" className="text-sm text-neutral-600">
                            {isEn ? (
                              <>
                                I agree to all{' '}
                                <button
                                  type="button"
                                  onClick={() => onOpenLegal('terms')}
                                  className="font-medium text-neutral-900 underline underline-offset-2"
                                >
                                  Terms
                                </button>
                                ,{' '}
                                <button
                                  type="button"
                                  onClick={() => onOpenLegal('privacy')}
                                  className="font-medium text-neutral-900 underline underline-offset-2"
                                >
                                  Privacy Policy
                                </button>{' '}
                                and Fees
                              </>
                            ) : (
                              <>
                                Saya menyetujui seluruh{' '}
                                <button
                                  type="button"
                                  onClick={() => onOpenLegal('terms')}
                                  className="font-medium text-neutral-900 underline underline-offset-2"
                                >
                                  Ketentuan
                                </button>
                                ,{' '}
                                <button
                                  type="button"
                                  onClick={() => onOpenLegal('privacy')}
                                  className="font-medium text-neutral-900 underline underline-offset-2"
                                >
                                  Kebijakan Privasi
                                </button>
                                , dan Biaya
                              </>
                            )}
                          </label>
                        </motion.div>
                      )}
                    </>
                  )}

                  {error && (
                    <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
                      {error}
                    </p>
                  )}

                  {notice && (
                    <p className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-xs text-neutral-700">
                      {notice}
                    </p>
                  )}

                  {/* Submit Button */}
                  <motion.div variants={itemVariants} className="mt-1">
                    <button
                      type="submit"
                      disabled={anyLoading}
                      className="w-full rounded-full bg-linear-to-b from-[#3a3a3a] to-[#121212] px-6 py-3.5 text-sm font-medium text-white shadow-sm transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
                    >
                      {loading
                        ? verificationPending
                          ? isEn
                            ? 'Verifying...'
                            : 'Memverifikasi...'
                          : isForgot
                          ? isEn
                            ? 'Sending Link...'
                            : 'Mengirim Tautan...'
                          : isSignup
                          ? isEn
                            ? 'Creating Account...'
                            : 'Membuat Akun...'
                          : isEn
                          ? 'Signing In...'
                          : 'Sedang Masuk...'
                        : verificationPending
                        ? isEn
                          ? 'Verify & Continue'
                          : 'Verifikasi & Lanjutkan'
                        : isForgot
                        ? isEn
                          ? 'Send Reset Link'
                          : 'Kirim Tautan Reset'
                        : isSignup
                        ? isEn
                          ? 'Sign Up'
                          : 'Daftar'
                        : isEn
                        ? 'Log In'
                        : 'Masuk'}
                    </button>
                  </motion.div>
                </form>

                {/* Footer */}
                {!verificationPending && !isForgot && (
                  <motion.div
                    variants={itemVariants}
                    className="mt-5 text-sm text-neutral-500"
                  >
                    {isSignup
                      ? isEn
                        ? 'Already have an account? '
                        : 'Sudah punya akun? '
                      : isEn
                      ? "Don't have an account? "
                      : 'Belum punya akun? '}
                    <button
                      type="button"
                      onClick={onToggleMode}
                      className="font-semibold text-neutral-900 hover:underline"
                    >
                      {isSignup ? (isEn ? 'Log in' : 'Masuk') : isEn ? 'Sign up' : 'Daftar'}
                    </button>
                  </motion.div>
                )}
                {isForgot && onBackToLogin && (
                  <motion.div
                    variants={itemVariants}
                    className="mt-4 text-center text-sm text-neutral-500"
                  >
                    {isEn ? 'Remembered your password? ' : 'Ingat kata sandi Anda? '}
                    <button
                      type="button"
                      onClick={onBackToLogin}
                      className="font-semibold text-neutral-900 hover:underline"
                    >
                      {isEn ? 'Sign in' : 'Masuk'}
                    </button>
                  </motion.div>
                )}
              </>
            )}
            {!isForgot && <div id="clerk-captcha" className="mt-3 flex justify-center" />}
          </motion.div>
        </div>
      </div>

      {/* Right Image Section */}
      <div className="hidden p-4 lg:block lg:w-1/2">
        <div className="relative h-full w-full overflow-hidden rounded-[2rem]">
          <img
            src={authCloudscape}
            alt="Cerra API"
            className="h-full w-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}


/** Automatically restores session if user already has an active Clerk login in this browser */
export function ClerkAutoSessionSync({
  disabled,
  onSessionRestored,
  onNotSignedIn,
}: {
  disabled: boolean;
  onSessionRestored: (payload: AuthSuccessPayload) => void;
  onNotSignedIn?: () => void;
}) {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const { user } = useUser();
  const attemptedRef = useRef<string | null>(null);
  const notSignedNotifiedRef = useRef(false);
  const onRestoredRef = useRef(onSessionRestored);
  const onNotSignedInRef = useRef(onNotSignedIn);

  useEffect(() => {
    onRestoredRef.current = onSessionRestored;
  }, [onSessionRestored]);

  useEffect(() => {
    onNotSignedInRef.current = onNotSignedIn;
  }, [onNotSignedIn]);

  useEffect(() => {
    if (disabled || !isLoaded) return;
    if (isAdminClerkOwner()) {
      return;
    }
    if (!isSignedIn) {
      if (!notSignedNotifiedRef.current) {
        notSignedNotifiedRef.current = true;
        onNotSignedInRef.current?.();
      }
      return;
    }
    notSignedNotifiedRef.current = false;
    if (!user) return;
    const primaryEmail = (
      user.primaryEmailAddress?.emailAddress ||
      user.emailAddresses?.[0]?.emailAddress ||
      ''
    )
      .trim()
      .toLowerCase();
    if (!primaryEmail || attemptedRef.current === user.id) return;
    attemptedRef.current = user.id;

    const fullName =
      user.fullName?.trim() ||
      [user.firstName, user.lastName].filter(Boolean).join(' ').trim() ||
      undefined;

    void (async () => {
      try {
        const token = await waitForClerkToken(getToken);
        if (!token) {
          onNotSignedInRef.current?.();
          return;
        }
        let res = await fetch('/api/auth/clerk-sync', {
          method: 'POST',
          credentials: 'include',
          cache: 'no-store',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: fullName,
          }),
        });
        if (res.status === 401) {
          const freshToken = await getToken({ skipCache: true });
          if (freshToken) {
            res = await fetch('/api/auth/clerk-sync', {
              method: 'POST',
              credentials: 'include',
              cache: 'no-store',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${freshToken}`,
              },
              body: JSON.stringify({
                name: fullName,
              }),
            });
          }
        }
        if (!res.ok) {
          onNotSignedInRef.current?.();
          return;
        }
        const json = (await res.json().catch(() => ({}))) as {
          user?: { email?: string; name?: string; avatarUrl?: string | null };
        };
        onRestoredRef.current({
          email: json.user?.email || primaryEmail,
          name: json.user?.name || fullName,
          avatarUrl: json.user?.avatarUrl || user.imageUrl || undefined,
        });
      } catch {
        onNotSignedInRef.current?.();
      }
    })();
  }, [disabled, isLoaded, isSignedIn, user, getToken]);

  return null;
}

/** Optional bridge so App logout also signs out of active Clerk sessions without calling Clerk hooks when disabled */
export function ClerkSignOutListener({
  pending,
  onHandled,
}: {
  pending: boolean;
  onHandled: () => void;
}) {
  const { signOut } = useClerk();
  const runningRef = useRef(false);

  useEffect(() => {
    if (!pending || runningRef.current) return;
    runningRef.current = true;
    void signOut()
      .catch(() => {})
      .finally(() => {
        runningRef.current = false;
        onHandled();
      });
  }, [pending, signOut, onHandled]);

  return null;
}

/** Shared password reset request helper for both Clerk and server auth flows */
async function requestPasswordResetEmail(
  rawEmail: string,
  language: Language
): Promise<{ ok: boolean; error?: string; message?: string }> {
  const isEn = language === 'en';
  const cleanedEmail = rawEmail.trim().toLowerCase();
  if (!cleanedEmail || !cleanedEmail.includes('@')) {
    return {
      ok: false,
      error: isEn
        ? 'Please enter a valid email address.'
        : 'Masukkan alamat email yang valid terlebih dahulu.',
    };
  }
  try {
    const res = await fetch('/api/auth/request-reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanedEmail, language }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      message?: string;
      error?: string;
    };
    if (!res.ok || !json.ok) {
      return {
        ok: false,
        error:
          json.error ||
          (isEn
            ? 'Failed to send password reset email.'
            : 'Gagal mengirim email atur ulang kata sandi.'),
      };
    }
    return {
      ok: true,
      message:
        json.message ||
        (isEn
          ? `A password reset link has been sent to ${cleanedEmail}.`
          : `Tautan atur ulang kata sandi telah dikirim ke email ${cleanedEmail}.`),
    };
  } catch {
    return {
      ok: false,
      error: isEn
        ? 'Unable to reach authentication server.'
        : 'Tidak dapat terhubung ke server autentikasi.',
    };
  }
}

/** Clerk Core 3 auth flow (active whenever VITE_CLERK_PUBLISHABLE_KEY is configured) */
function ClerkAuthFlow({
  initialMode = 'signup',
  language = 'id',
  signingOut = false,
  onSuccess,
  onOpenLegal,
  onBackToLanding,
  onModeChange,
}: AuthPageProps) {
  const isEn = language === 'en';
  const clerk = useClerk();
  const { signUp } = useSignUp();
  const { signIn } = useSignIn();
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const ssoWatchdogRef = useRef<number | null>(null);

  useEffect(() => {
    setMode(initialMode);
    setError('');
    setNotice('');
  }, [initialMode]);

  useEffect(() => {
    const resetOnPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        setLoading(false);
        setGoogleLoading(false);
      }
    };
    window.addEventListener('pageshow', resetOnPageShow);
    return () => {
      window.removeEventListener('pageshow', resetOnPageShow);
      if (ssoWatchdogRef.current !== null) {
        window.clearTimeout(ssoWatchdogRef.current);
      }
    };
  }, []);
  const [isSsoCallback, setIsSsoCallback] = useState<boolean>(() => {
    try {
      return window.location.pathname.toLowerCase().replace(/\/+$/, '') === '/sso-callback';
    } catch {
      return false;
    }
  });
  const [ssoCompletedInClerk, setSsoCompletedInClerk] = useState(false);
  const [pendingSsoInput, setPendingSsoInput] = useState<{
    missingFields: string[];
    unverifiedFields: string[];
    email?: string;
  } | null>(null);
  const [ssoUsername, setSsoUsername] = useState('');
  const [ssoPassword, setSsoPassword] = useState('');
  const [ssoPhone, setSsoPhone] = useState('');
  const [ssoCode, setSsoCode] = useState('');
  const [ssoCodeSent, setSsoCodeSent] = useState(false);
  const syncedRef = useRef<string | null>(null);
  const onSuccessRef = useRef(onSuccess);
  const resolvingSsoRef = useRef(false);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  async function syncWithBackend(
    userEmail?: string,
    userName?: string
  ): Promise<{ ok: boolean; error?: string; user?: AuthSuccessPayload }> {
    try {
      const token = await waitForClerkToken(getToken);
      if (!token) {
        return {
          ok: false,
          error: isEn
            ? 'Clerk session token is not ready yet. Please try signing in again.'
            : 'Token sesi Clerk belum tersedia. Silakan coba masuk kembali.',
        };
      }

      const payload: Record<string, string> = {};
      if (userEmail) payload.email = userEmail;
      if (userName) payload.name = userName;

      let res = await fetch('/api/auth/clerk-sync', {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        signal: AbortSignal.timeout(12_000),
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) {
        const freshToken = await getToken({ skipCache: true });
        if (freshToken) {
          res = await fetch('/api/auth/clerk-sync', {
            method: 'POST',
            credentials: 'include',
            cache: 'no-store',
            signal: AbortSignal.timeout(12_000),
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${freshToken}`,
            },
            body: JSON.stringify(payload),
          });
        }
      }

      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        user?: { email?: string; name?: string; avatarUrl?: string | null };
      };

      if (!res.ok) {
        return {
          ok: false,
          error:
            json.error ||
            (isEn
              ? `Failed to sync session with server (HTTP ${res.status}).`
              : `Gagal menyinkronkan sesi dengan server (HTTP ${res.status}).`),
        };
      }

      const resolvedEmail = (json.user?.email || userEmail || '').trim().toLowerCase();
      return {
        ok: true,
        user: resolvedEmail
          ? {
              email: resolvedEmail,
              name: json.user?.name || userName || undefined,
              avatarUrl: json.user?.avatarUrl || undefined,
            }
          : undefined,
      };
    } catch {
      return {
        ok: false,
        error: isEn
          ? 'Unable to reach authentication server. Please try again.'
          : 'Tidak dapat terhubung ke server autentikasi. Silakan coba lagi.',
      };
    }
  }

  // Complete session handoff immediately after Google SSO redirect (without stalling on clerk.user hydration) or existing Clerk sign-in
  useEffect(() => {
    if (signingOut) {
      syncedRef.current = null;
      return;
    }
    // Never auto-log the main web in using an Admin-portal Clerk session unless user explicitly completed main-app SSO
    if (!isSsoCallback && !ssoCompletedInClerk && isAdminClerkOwner()) {
      return;
    }

    const activeUser = user || clerk.user;
    const readyViaSso = ssoCompletedInClerk;
    const readyViaExisting = isLoaded && isSignedIn && Boolean(activeUser);
    if (!readyViaSso && !readyViaExisting) return;

    const primaryEmail = (
      activeUser?.primaryEmailAddress?.emailAddress ||
      activeUser?.emailAddresses?.[0]?.emailAddress ||
      ''
    )
      .trim()
      .toLowerCase();
    const syncKey = activeUser?.id || (ssoCompletedInClerk ? 'sso-active' : '');
    if (!syncKey || syncedRef.current === syncKey) return;
    syncedRef.current = syncKey;

    const fullName =
      activeUser?.fullName?.trim() ||
      [activeUser?.firstName, activeUser?.lastName].filter(Boolean).join(' ').trim() ||
      undefined;

    void (async () => {
      const result = await syncWithBackend(primaryEmail || undefined, fullName);
      if (!result.ok || (!result.user?.email && !primaryEmail)) {
        syncedRef.current = null;
        if (isSsoCallback) {
          try {
            window.history.replaceState({}, '', '/login');
          } catch {
            // Ignore history restriction
          }
          setIsSsoCallback(false);
          setSsoCompletedInClerk(false);
        }
        setError(
          result.error ||
            (isEn
              ? 'Failed to verify account session with server.'
              : 'Gagal memverifikasi sesi akun dengan server.')
        );
        setLoading(false);
        return;
      }

      setUserClerkOwner();
      setPendingSsoInput(null);
      onSuccessRef.current({
        email: result.user?.email || primaryEmail,
        name: result.user?.name || fullName,
        avatarUrl: result.user?.avatarUrl || activeUser?.imageUrl || undefined,
      });
    })();
  }, [signingOut, isLoaded, isSignedIn, user, clerk, ssoCompletedInClerk, isSsoCallback]);

  async function handleGoogleLogin() {
    setError('');
    setPendingSsoInput(null);
    setUserClerkOwner();

    const canUseSignUpSso = mode === 'signup' && Boolean(signUp);
    if (!canUseSignUpSso && !signIn) {
      setError(
        isEn
          ? 'Google Sign-In is not loaded yet (Clerk domain may be blocked by Private DNS / AdGuard DNS). Use email/password login below, or enable the /__clerk proxy.'
          : 'Layanan masuk Google belum termuat (kemungkinan domain Clerk terblokir oleh Private DNS / AdGuard DNS). Gunakan masuk email/kata sandi di bawah, atau aktifkan proxy /__clerk.'
      );
      return;
    }
    setGoogleLoading(true);
    syncedRef.current = null;
    if (ssoWatchdogRef.current !== null) {
      window.clearTimeout(ssoWatchdogRef.current);
    }
    ssoWatchdogRef.current = window.setTimeout(() => {
      setGoogleLoading(false);
      setError(
        isEn
          ? 'Connecting to Google / Clerk took too long. Please click Continue with Google again.'
          : 'Koneksi ke Google / Clerk terlalu lama. Silakan klik Masuk dengan Google lagi.'
      );
    }, 12_000);
    const clearWatchdog = () => {
      if (ssoWatchdogRef.current !== null) {
        window.clearTimeout(ssoWatchdogRef.current);
        ssoWatchdogRef.current = null;
      }
    };
    try {
      // Terminate any lingering Clerk session before starting fresh Google OAuth (capped at 1.5s)
      if (isSignedIn || clerk.session || clerk.user || signingOut) {
        await Promise.race([
          clerk.signOut().catch(() => {}),
          new Promise((resolve) => window.setTimeout(resolve, 1500)),
        ]);
      }
      const redirectUrl = `${window.location.origin}/dashboard`;
      const redirectCallbackUrl = `${window.location.origin}/sso-callback`;
      const { error: ssoErr } = canUseSignUpSso
        ? await signUp!.sso({
            strategy: 'oauth_google',
            oidcPrompt: 'select_account',
            legalAccepted: true,
            redirectUrl,
            redirectCallbackUrl,
          })
        : await signIn!.sso({
            strategy: 'oauth_google',
            oidcPrompt: 'select_account',
            redirectUrl,
            redirectCallbackUrl,
          });
      if (ssoErr) {
        clearWatchdog();
        if (isExistingSessionClerkError(ssoErr)) {
          setSsoCompletedInClerk(true);
          setGoogleLoading(false);
          return;
        }
        setError(
          extractClerkErrorMessage(
            ssoErr,
            isEn ? 'Unable to start Google login with Clerk.' : 'Tidak dapat memulai masuk Google dengan Clerk.'
          )
        );
        setGoogleLoading(false);
      }
    } catch (err: unknown) {
      clearWatchdog();
      if (isExistingSessionClerkError(err)) {
        setSsoCompletedInClerk(true);
        setGoogleLoading(false);
        return;
      }
      setError(
        extractClerkErrorMessage(
          err,
          isEn ? 'Unable to start Google login with Clerk.' : 'Tidak dapat memulai masuk Google dengan Clerk.'
        )
      );
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');

    if (mode === 'forgot') {
      setLoading(true);
      try {
        const result = await requestPasswordResetEmail(email, language);
        if (!result.ok) {
          setError(result.error || (isEn ? 'Failed to send password reset email.' : 'Gagal mengirim email atur ulang kata sandi.'));
          return;
        }
        setNotice(result.message || '');
      } finally {
        setLoading(false);
      }
      return;
    }

    const cleanedEmail = email.trim().toLowerCase();

    if (verificationPending) {
      if (!signUp) return;
      setLoading(true);
      try {
        const { error: verifyErr } = await signUp.verifications.verifyEmailCode({
          code: verificationCode.trim(),
        });
        if (verifyErr) {
          setError(
            extractClerkErrorMessage(
              verifyErr,
              isEn ? 'Invalid verification code.' : 'Kode verifikasi tidak valid.'
            )
          );
          return;
        }
        if (signUp.status === 'complete') {
          const { error: finErr } = await signUp.finalize();
          if (finErr) {
            setError(
              extractClerkErrorMessage(
                finErr,
                isEn ? 'Unable to activate session.' : 'Tidak dapat mengaktifkan sesi.'
              )
            );
            return;
          }
          const syncRes = await syncWithBackend(cleanedEmail, name.trim());
          if (!syncRes.ok) {
            setError(
              syncRes.error ||
                (isEn
                  ? 'Failed to sync session with server.'
                  : 'Gagal menyinkronkan sesi dengan server.')
            );
            return;
          }
          onSuccess(syncRes.user || { email: cleanedEmail, name: name.trim() });
        } else {
          setError(
            isEn
              ? 'Verification could not be completed. Please check your code.'
              : 'Verifikasi belum dapat diselesaikan. Periksa kembali kode Anda.'
          );
        }
      } catch (err: unknown) {
        setError(
          extractClerkErrorMessage(
            err,
            isEn ? 'Invalid verification code.' : 'Kode verifikasi tidak valid.'
          )
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'signup') {
      if (!termsAccepted) {
        setError(
          isEn
            ? 'Please agree to the Terms, Privacy Policy and Fees to continue.'
            : 'Harap setujui Ketentuan, Kebijakan Privasi, dan Biaya untuk melanjutkan.'
        );
        return;
      }
      if (!signUp || !isLoaded) {
        setLoading(true);
        try {
          const res = await fetch('/api/auth/register', {
            method: 'POST',
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            signal: AbortSignal.timeout(10_000),
            body: JSON.stringify({
              name: name.trim(),
              email: cleanedEmail,
              password,
              termsAccepted: true,
            }),
          });
          const json = (await res.json().catch(() => ({}))) as {
            ok?: boolean;
            error?: string;
            email?: string;
            name?: string;
            passwordUpdatedAt?: string;
            user?: { email?: string; name?: string };
          };
          if (!res.ok || !json.ok) {
            setError(
              json.error || (isEn ? 'Unable to create account.' : 'Tidak dapat membuat akun.')
            );
            return;
          }
          onSuccess({
            email: json.user?.email || json.email || cleanedEmail,
            name: json.user?.name || json.name || name.trim() || undefined,
            passwordUpdatedAt: json.passwordUpdatedAt,
          });
        } catch {
          setError(
            isEn
              ? 'Unable to reach authentication server.'
              : 'Tidak dapat terhubung ke server autentikasi.'
          );
        } finally {
          setLoading(false);
        }
        return;
      }
      setLoading(true);
      try {
        const [firstName, ...rest] = name.trim().split(/\s+/);
        const lastName = rest.join(' ') || undefined;
        const { error: createErr } = await signUp.password({
          emailAddress: cleanedEmail,
          password,
          firstName: firstName || undefined,
          lastName,
        });
        if (createErr) {
          setError(
            extractClerkErrorMessage(
              createErr,
              isEn ? 'Unable to create account.' : 'Tidak dapat membuat akun.'
            )
          );
          return;
        }
        if (signUp.status === 'complete') {
          const { error: finErr } = await signUp.finalize();
          if (finErr) {
            setError(
              extractClerkErrorMessage(
                finErr,
                isEn ? 'Unable to activate session.' : 'Tidak dapat mengaktifkan sesi.'
              )
            );
            return;
          }
          const syncRes = await syncWithBackend(cleanedEmail, name.trim());
          if (!syncRes.ok) {
            setError(
              syncRes.error ||
                (isEn
                  ? 'Failed to sync session with server.'
                  : 'Gagal menyinkronkan sesi dengan server.')
            );
            return;
          }
          onSuccess(syncRes.user || { email: cleanedEmail, name: name.trim() });
          return;
        }
        const { error: sendErr } = await signUp.verifications.sendEmailCode();
        if (sendErr) {
          setError(
            extractClerkErrorMessage(
              sendErr,
              isEn ? 'Unable to send verification code.' : 'Tidak dapat mengirim kode verifikasi.'
            )
          );
          return;
        }
        setVerificationPending(true);
      } catch (err: unknown) {
        setError(
          extractClerkErrorMessage(
            err,
            isEn ? 'Unable to create account.' : 'Tidak dapat membuat akun.'
          )
        );
      } finally {
        setLoading(false);
      }
      return;
    }

    // Login mode (Clerk Core 3, with first-party server fallback if Clerk script is blocked by Private DNS)
    if (!signIn || !isLoaded) {
      setLoading(true);
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(10_000),
          body: JSON.stringify({ email: cleanedEmail, password }),
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          email?: string;
          name?: string;
          passwordUpdatedAt?: string;
          user?: { email?: string; name?: string };
        };
        if (!res.ok || !json.ok) {
          setError(
            json.error ||
              (isEn ? 'Invalid email or password.' : 'Email atau kata sandi tidak valid.')
          );
          return;
        }
        onSuccess({
          email: json.user?.email || json.email || cleanedEmail,
          name: json.user?.name || json.name || undefined,
          passwordUpdatedAt: json.passwordUpdatedAt,
        });
      } catch {
        setError(
          isEn
            ? 'Unable to reach authentication server.'
            : 'Tidak dapat terhubung ke server autentikasi.'
        );
      } finally {
        setLoading(false);
      }
      return;
    }
    setLoading(true);
    try {
      const { error: pwErr } = await signIn.password({
        identifier: cleanedEmail,
        password,
      });
      if (pwErr) {
        setError(
          extractClerkErrorMessage(
            pwErr,
            isEn ? 'Invalid email or password.' : 'Email atau kata sandi tidak valid.'
          )
        );
        return;
      }
      if (signIn.status === 'complete') {
        const { error: finErr } = await signIn.finalize();
        if (finErr) {
          setError(
            extractClerkErrorMessage(
              finErr,
              isEn ? 'Unable to activate session.' : 'Tidak dapat mengaktifkan sesi.'
            )
          );
          return;
        }
        const syncRes = await syncWithBackend(cleanedEmail);
        if (!syncRes.ok) {
          setError(
            syncRes.error ||
              (isEn
                ? 'Failed to sync session with server.'
                : 'Gagal menyinkronkan sesi dengan server.')
          );
          return;
        }
        onSuccess(syncRes.user || { email: cleanedEmail });
      } else {
        setError(
          isEn
            ? 'Additional sign-in verification is required.'
            : 'Diperlukan verifikasi masuk tambahan.'
        );
      }
    } catch (err: unknown) {
      setError(
        extractClerkErrorMessage(
          err,
          isEn ? 'Invalid email or password.' : 'Email atau kata sandi tidak valid.'
        )
      );
    } finally {
      setLoading(false);
    }
  }

  async function completeGoogleSsoOrFallback() {
    if (resolvingSsoRef.current) return;
    resolvingSsoRef.current = true;
    setUserClerkOwner();
    try {
      const result = await resolveClerkGoogleTransfer({ clerk, signIn, signUp });
      if (result.status === 'complete') {
        try {
          window.history.replaceState({}, '', '/dashboard');
        } catch {
          // Ignore history restriction
        }
        setSsoCompletedInClerk(true);
        return;
      }

      if (result.status === 'needs_input') {
        try {
          window.history.replaceState({}, '', '/signup');
        } catch {
          // Ignore history restriction
        }
        setIsSsoCallback(false);
        setSsoCompletedInClerk(false);
        setMode('signup');
        setPendingSsoInput({
          missingFields: result.missingFields || [],
          unverifiedFields: result.unverifiedFields || [],
          email: result.email,
        });
        setError(result.error || '');
        setLoading(false);
        return;
      }

      try {
        window.history.replaceState({}, '', '/login');
      } catch {
        // Ignore history restriction
      }
      setIsSsoCallback(false);
      setSsoCompletedInClerk(false);
      setMode('login');
      setError(
        result.error ||
          (isEn
            ? 'Google session could not be activated yet. Please try again.'
            : 'Sesi Google belum berhasil diaktifkan. Silakan coba lagi.')
      );
      setLoading(false);
    } finally {
      resolvingSsoRef.current = false;
    }
  }

  async function handleCompletePendingSso(e: FormEvent) {
    e.preventDefault();
    if (!pendingSsoInput || !signUp) return;
    setError('');
    setLoading(true);
    try {
      const needsEmailVerify = pendingSsoInput.unverifiedFields.includes('email_address');
      const needsPhoneVerify = pendingSsoInput.unverifiedFields.includes('phone_number');

      if (ssoCodeSent && ssoCode.trim()) {
        if (needsEmailVerify) {
          const { error: vErr } = await signUp.verifications.verifyEmailCode({ code: ssoCode.trim() });
          if (vErr) {
            setError(
              extractClerkErrorMessage(
                vErr,
                isEn ? 'Invalid email verification code.' : 'Kode verifikasi email tidak valid.'
              )
            );
            return;
          }
        } else if (needsPhoneVerify) {
          const { error: vErr } = await signUp.verifications.verifyPhoneCode({ code: ssoCode.trim() });
          if (vErr) {
            setError(
              extractClerkErrorMessage(
                vErr,
                isEn ? 'Invalid phone verification code.' : 'Kode verifikasi telepon tidak valid.'
              )
            );
            return;
          }
        }
      } else {
        const patch: {
          username?: string;
          password?: string;
          phoneNumber?: string;
          legalAccepted?: boolean;
        } = { legalAccepted: true };
        if (pendingSsoInput.missingFields.includes('username') && ssoUsername.trim()) {
          patch.username = ssoUsername.trim();
        }
        if (pendingSsoInput.missingFields.includes('password') && ssoPassword) {
          patch.password = ssoPassword;
        }
        if (pendingSsoInput.missingFields.includes('phone_number') && ssoPhone.trim()) {
          patch.phoneNumber = ssoPhone.trim();
        }
        const { error: uErr } = await signUp.update(patch);
        if (uErr) {
          setError(
            extractClerkErrorMessage(
              uErr,
              isEn ? 'Failed to complete Google account details.' : 'Gagal melengkapi data akun Google.'
            )
          );
          return;
        }
        if (
          signUp.status !== 'complete' &&
          (needsEmailVerify || needsPhoneVerify || signUp.unverifiedFields?.length)
        ) {
          const unv = signUp.unverifiedFields || pendingSsoInput.unverifiedFields;
          if (unv.includes('email_address')) {
            const { error: sendErr } = await signUp.verifications.sendEmailCode();
            if (sendErr) {
              setError(
                extractClerkErrorMessage(
                  sendErr,
                  isEn ? 'Failed to send email verification code.' : 'Gagal mengirim kode verifikasi email.'
                )
              );
              return;
            }
            setSsoCodeSent(true);
            setPendingSsoInput((prev) =>
              prev ? { ...prev, unverifiedFields: ['email_address'] } : prev
            );
            return;
          }
          if (unv.includes('phone_number')) {
            const { error: sendErr } = await signUp.verifications.sendPhoneCode();
            if (sendErr) {
              setError(
                extractClerkErrorMessage(
                  sendErr,
                  isEn ? 'Failed to send phone verification code.' : 'Gagal mengirim kode verifikasi telepon.'
                )
              );
              return;
            }
            setSsoCodeSent(true);
            setPendingSsoInput((prev) =>
              prev ? { ...prev, unverifiedFields: ['phone_number'] } : prev
            );
            return;
          }
        }
      }

      const resolved = await resolveClerkGoogleTransfer({ clerk, signIn, signUp });
      if (resolved.status === 'complete') {
        setPendingSsoInput(null);
        setSsoCodeSent(false);
        setSsoCompletedInClerk(true);
        return;
      }
      if (resolved.status === 'needs_input') {
        setPendingSsoInput({
          missingFields: resolved.missingFields || [],
          unverifiedFields: resolved.unverifiedFields || [],
          email: resolved.email || pendingSsoInput.email,
        });
        setError(
          resolved.error ||
            (isEn
              ? 'Complete the remaining details to finish registration.'
              : 'Lengkapi data yang tersisa untuk menyelesaikan pendaftaran.')
        );
        return;
      }
      setError(
        resolved.error ||
          (isEn
            ? 'Failed to complete Google account registration.'
            : 'Gagal menyelesaikan pendaftaran akun Google.')
      );
    } catch (err: unknown) {
      setError(
        extractClerkErrorMessage(
          err,
          isEn
            ? 'Failed to complete Google account registration.'
            : 'Gagal menyelesaikan pendaftaran akun Google.'
        )
      );
    } finally {
      setLoading(false);
    }
  }

  if (isSsoCallback) {
    return (
      <>
        <ScreenSkeleton
          page="auth"
          label={
            isEn
              ? 'Completing Google sign-in & opening Dashboard...'
              : 'Menyelesaikan masuk Google & membuka Dasbor...'
          }
        />
        <div className="pointer-events-auto fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
          <div id="clerk-captcha" className="rounded-2xl bg-white/95 shadow-lg" />
        </div>
        <HandleSSOCallback
          navigateToApp={() => {
            setUserClerkOwner();
            try {
              window.history.replaceState({}, '', '/dashboard');
            } catch {
              // Ignore history errors
            }
            setSsoCompletedInClerk(true);
          }}
          navigateToSignIn={() => {
            void completeGoogleSsoOrFallback();
          }}
          navigateToSignUp={() => {
            void completeGoogleSsoOrFallback();
          }}
        />
      </>
    );
  }

  const pendingSsoContent = pendingSsoInput ? (
    <form onSubmit={(e) => void handleCompletePendingSso(e)} className="flex flex-col gap-4">
      <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-xs text-neutral-700">
        {isEn
          ? `Your Google account${pendingSsoInput.email ? ` (${pendingSsoInput.email})` : ''} is connected. Complete this final step to open your Dashboard.`
          : `Akun Google${pendingSsoInput.email ? ` (${pendingSsoInput.email})` : ''} sudah terhubung. Lengkapi langkah terakhir ini untuk langsung membuka Dasbor.`}
      </div>

      {!ssoCodeSent && pendingSsoInput.missingFields.includes('username') && (
        <div className="flex flex-col gap-2">
          <label htmlFor="sso-username" className="text-sm font-medium text-neutral-800">
            {isEn ? 'Username' : 'Nama Pengguna'}
          </label>
          <input
            id="sso-username"
            type="text"
            required
            value={ssoUsername}
            onChange={(e) => setSsoUsername(e.target.value)}
            placeholder={isEn ? 'Choose a username' : 'Pilih nama pengguna'}
            className="w-full rounded-full border border-neutral-200 bg-white px-5 py-3 text-sm text-neutral-900 placeholder:text-neutral-300 focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:outline-none"
          />
        </div>
      )}

      {!ssoCodeSent && pendingSsoInput.missingFields.includes('password') && (
        <div className="flex flex-col gap-2">
          <label htmlFor="sso-password" className="text-sm font-medium text-neutral-800">
            {isEn ? 'Password' : 'Kata Sandi'}
          </label>
          <input
            id="sso-password"
            type="password"
            required
            minLength={8}
            value={ssoPassword}
            onChange={(e) => setSsoPassword(e.target.value)}
            placeholder={isEn ? 'Create password (min. 8 characters)' : 'Buat kata sandi (min. 8 karakter)'}
            className="w-full rounded-full border border-neutral-200 bg-white px-5 py-3 text-sm text-neutral-900 placeholder:text-neutral-300 focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:outline-none"
          />
        </div>
      )}

      {!ssoCodeSent && pendingSsoInput.missingFields.includes('phone_number') && (
        <div className="flex flex-col gap-2">
          <label htmlFor="sso-phone" className="text-sm font-medium text-neutral-800">
            {isEn ? 'Phone Number' : 'Nomor Telepon'}
          </label>
          <input
            id="sso-phone"
            type="tel"
            required
            value={ssoPhone}
            onChange={(e) => setSsoPhone(e.target.value)}
            placeholder="+6281234567890"
            className="w-full rounded-full border border-neutral-200 bg-white px-5 py-3 text-sm text-neutral-900 placeholder:text-neutral-300 focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:outline-none"
          />
        </div>
      )}

      {ssoCodeSent && (
        <div className="flex flex-col gap-2">
          <label htmlFor="sso-code" className="text-sm font-medium text-neutral-800">
            {isEn ? 'Verification Code' : 'Kode Verifikasi'}
          </label>
          <input
            id="sso-code"
            type="text"
            required
            value={ssoCode}
            onChange={(e) => setSsoCode(e.target.value)}
            placeholder={isEn ? 'Enter verification code' : 'Masukkan kode verifikasi'}
            className="w-full rounded-full border border-neutral-200 bg-white px-5 py-3 text-sm tracking-widest text-neutral-900 placeholder:tracking-normal placeholder:text-neutral-300 focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:outline-none"
          />
        </div>
      )}

      {error && (
        <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-full bg-linear-to-b from-[#3a3a3a] to-[#121212] px-6 py-3.5 text-sm font-medium text-white shadow-sm transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
      >
        {loading
          ? isEn
            ? 'Completing...'
            : 'Menyelesaikan...'
          : ssoCodeSent
          ? isEn
            ? 'Verify & Open Dashboard'
            : 'Verifikasi & Buka Dasbor'
          : isEn
          ? 'Finish & Open Dashboard'
          : 'Selesaikan & Buka Dasbor'}
      </button>

      <button
        type="button"
        disabled={loading}
        onClick={() => {
          setPendingSsoInput(null);
          setSsoCodeSent(false);
          setError('');
        }}
        className="text-xs font-medium text-neutral-500 hover:text-neutral-900 hover:underline"
      >
        {isEn ? 'Cancel and return to sign in form' : 'Batal dan kembali ke formulir masuk'}
      </button>
    </form>
  ) : undefined;

  function switchClerkMode(nextMode: AuthMode) {
    setError('');
    setNotice('');
    setVerificationPending(false);
    setPendingSsoInput(null);
    setMode(nextMode);
    onModeChange?.(nextMode);
    try {
      const targetUrl =
        nextMode === 'signup'
          ? '/signup'
          : nextMode === 'forgot'
          ? '/forgot-password'
          : '/login';
      if (nextMode === 'forgot' || window.location.pathname === '/forgot-password') {
        window.history.pushState({}, '', targetUrl);
      } else {
        window.history.replaceState({}, '', targetUrl);
      }
    } catch {
      // Ignore history restriction
    }
  }

  return (
    <AuthShell
      mode={mode}
      language={language}
      onToggleMode={() => switchClerkMode(mode === 'signup' ? 'login' : 'signup')}
      onBackToLogin={() => switchClerkMode('login')}
      onOpenLegal={onOpenLegal}
      name={name}
      email={email}
      password={password}
      termsAccepted={termsAccepted}
      loading={loading}
      googleLoading={googleLoading}
      error={error}
      notice={notice}
      verificationPending={verificationPending}
      verificationCode={verificationCode}
      onNameChange={setName}
      onEmailChange={setEmail}
      onPasswordChange={setPassword}
      onTermsChange={setTermsAccepted}
      onVerificationCodeChange={setVerificationCode}
      onGoogleLogin={() => void handleGoogleLogin()}
      onSubmit={(e) => void handleSubmit(e)}
      onForgotPassword={() => switchClerkMode('forgot')}
      onBackToLanding={onBackToLanding}
      extraContent={pendingSsoContent}
    />
  );
}

/** Server-backed Auth flow (Supabase PostgreSQL when configured, scrypt server store until keys are set) */
function ServerAuthFlow({
  initialMode = 'signup',
  language = 'id',
  onSuccess,
  onOpenLegal,
  onBackToLanding,
  onModeChange,
}: AuthPageProps) {
  const isEn = language === 'en';
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setMode(initialMode);
    setError('');
    setNotice('');
  }, [initialMode]);

  function switchServerMode(nextMode: AuthMode) {
    setError('');
    setNotice('');
    setMode(nextMode);
    onModeChange?.(nextMode);
    try {
      const targetUrl =
        nextMode === 'signup'
          ? '/signup'
          : nextMode === 'forgot'
          ? '/forgot-password'
          : '/login';
      if (nextMode === 'forgot' || window.location.pathname === '/forgot-password') {
        window.history.pushState({}, '', targetUrl);
      } else {
        window.history.replaceState({}, '', targetUrl);
      }
    } catch {
      // Ignore history restriction
    }
  }

  function handleGoogleLogin() {
    setError('');
    setNotice(
      isEn
        ? 'Google login with Clerk requires VITE_CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY in Settings -> Secrets. Meanwhile, you can still sign up or log in using email.'
        : 'Masuk Google menggunakan Clerk membutuhkan VITE_CLERK_PUBLISHABLE_KEY dan CLERK_SECRET_KEY di Settings -> Secrets. Sementara itu, Anda tetap bisa mendaftar atau masuk menggunakan email.'
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');

    if (mode === 'forgot') {
      setLoading(true);
      try {
        const result = await requestPasswordResetEmail(email, language);
        if (!result.ok) {
          setError(result.error || (isEn ? 'Failed to send password reset email.' : 'Gagal mengirim email atur ulang kata sandi.'));
          return;
        }
        setNotice(result.message || '');
      } finally {
        setLoading(false);
      }
      return;
    }

    const cleanedEmail = email.trim().toLowerCase();
    if (mode === 'signup') {
      if (!name.trim()) {
        setError(isEn ? 'Please enter your name.' : 'Harap masukkan nama Anda.');
        return;
      }
      if (!termsAccepted) {
        setError(
          isEn
            ? 'Please agree to the Terms, Privacy Policy and Fees to continue.'
            : 'Harap setujui Ketentuan, Kebijakan Privasi, dan Biaya untuk melanjutkan.'
        );
        return;
      }
    }
    if (password.length < 8) {
      setError(
        isEn
          ? 'Password must be at least 8 characters.'
          : 'Kata sandi minimal harus 8 karakter.'
      );
      return;
    }

    setLoading(true);
    try {
      const endpoint = mode === 'signup' ? '/api/auth/register' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          mode === 'signup'
            ? {
                name: name.trim(),
                email: cleanedEmail,
                password,
                termsAccepted: true,
              }
            : {
                email: cleanedEmail,
                password,
              }
        ),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        email?: string;
        name?: string;
        passwordUpdatedAt?: string;
        user?: { email?: string; name?: string };
      };
      if (!res.ok || !json.ok) {
        setError(
          json.error ||
            (mode === 'signup'
              ? isEn
                ? 'Unable to create account.'
                : 'Tidak dapat membuat akun.'
              : isEn
              ? 'Invalid email or password.'
              : 'Email atau kata sandi tidak valid.')
        );
        return;
      }

      onSuccess({
        email: json.user?.email || json.email || cleanedEmail,
        name: json.user?.name || json.name || name.trim() || undefined,
        passwordUpdatedAt: json.passwordUpdatedAt,
      });
    } catch {
      setError(
        isEn
          ? 'Unable to reach authentication server.'
          : 'Tidak dapat terhubung ke server autentikasi.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      mode={mode}
      language={language}
      onToggleMode={() => switchServerMode(mode === 'signup' ? 'login' : 'signup')}
      onBackToLogin={() => switchServerMode('login')}
      onOpenLegal={onOpenLegal}
      name={name}
      email={email}
      password={password}
      termsAccepted={termsAccepted}
      loading={loading}
      error={error}
      notice={notice}
      onNameChange={setName}
      onEmailChange={setEmail}
      onPasswordChange={setPassword}
      onTermsChange={setTermsAccepted}
      onGoogleLogin={handleGoogleLogin}
      onSubmit={(e) => void handleSubmit(e)}
      onForgotPassword={() => switchServerMode('forgot')}
      onBackToLanding={onBackToLanding}
    />
  );
}

export function AuthPage(props: AuthPageProps) {
  if (isClerkEnabled) {
    return <ClerkAuthFlow {...props} />;
  }
  return <ServerAuthFlow {...props} />;
}
