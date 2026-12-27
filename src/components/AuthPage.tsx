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

const CLERK_PUBLISHABLE_KEY =
  typeof import.meta.env.VITE_CLERK_PUBLISHABLE_KEY === 'string'
    ? import.meta.env.VITE_CLERK_PUBLISHABLE_KEY.trim()
    : '';

export const isClerkEnabled = Boolean(CLERK_PUBLISHABLE_KEY);

// Simple Google SVG Icon
const GoogleIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" {...props}>
    <path
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      fill="#4285F4"
    />
    <path
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.16v2.84C3.99 20.53 7.7 23 12 23z"
      fill="#34A853"
    />
    <path
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.16C1.43 8.55 1 10.22 1 12s.43 3.45 1.16 4.93l3.68-2.84z"
      fill="#FBBC05"
    />
    <path
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.16 7.07l3.68 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      fill="#EA4335"
    />
  </svg>
);

export interface AuthSuccessPayload {
  email: string;
  name?: string;
  avatarUrl?: string;
  passwordUpdatedAt?: string;
}

interface AuthPageProps {
  initialMode?: 'signup' | 'login';
  signingOut?: boolean;
  onSuccess: (payload: AuthSuccessPayload) => void;
  onOpenLegal: (type: 'terms' | 'privacy') => void;
  onBackToLanding?: () => void;
}

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 15 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'spring',
      stiffness: 300,
      damping: 24,
    },
  },
};

interface AuthShellProps {
  mode: 'signup' | 'login';
  onToggleMode: () => void;
  onOpenLegal: (type: 'terms' | 'privacy') => void;
  name: string;
  email: string;
  password: string;
  termsAccepted: boolean;
  loading: boolean;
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
}

function AuthShell({
  mode,
  onToggleMode,
  onOpenLegal,
  name,
  email,
  password,
  termsAccepted,
  loading,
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
}: AuthShellProps) {
  const isSignup = mode === 'signup';

  return (
    <div className="relative flex min-h-screen w-full bg-white font-sans text-neutral-950 antialiased selection:bg-neutral-900 selection:text-white">
      {/* Left Form Section */}
      <div className="flex w-full flex-col lg:w-1/2">
        {onBackToLanding && (
          <div className="px-6 pt-5">
            <button
              type="button"
              onClick={onBackToLanding}
              className="cerra-back-btn inline-flex h-9 items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 text-xs font-medium text-neutral-600 hover:border-neutral-300 hover:text-neutral-950"
            >
              <ArrowLeft className="cerra-back-icon h-3.5 w-3.5" />
              <span>Kembali ke Beranda</span>
            </button>
          </div>
        )}
        {/* Form Container */}
        <div className="mt-4 flex flex-1 items-center justify-center p-6 md:mt-6 md:p-10">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="w-full max-w-[420px]"
          >
            {/* Titles */}
            <motion.div variants={itemVariants} className="mb-6 text-center">
              <h1 className="mb-1 text-3xl font-semibold tracking-tight text-neutral-900 md:text-4xl">
                {verificationPending
                  ? 'Verify your Email'
                  : isSignup
                  ? 'Create your Account'
                  : 'Welcome back'}
              </h1>
              <p className="text-sm text-neutral-500">
                {verificationPending
                  ? `Enter the verification code sent to ${email}`
                  : isSignup
                  ? "Let's get started with your Cerra API account"
                  : 'Sign in to continue to your Cerra API workspace'}
              </p>
            </motion.div>

            {!verificationPending && (
              <>
                {/* Google Login Button */}
                <motion.div variants={itemVariants} className="mb-4">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={onGoogleLogin}
                    className="flex w-full items-center justify-center gap-3 rounded-full border border-neutral-200 bg-white px-6 py-3 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 active:bg-neutral-100 disabled:opacity-60"
                  >
                    <GoogleIcon className="text-lg" />
                    <span>Login with Google</span>
                  </button>
                </motion.div>

                {/* Divider */}
                <motion.div
                  variants={itemVariants}
                  className="relative mb-6 flex items-center"
                >
                  <div className="grow border-t border-neutral-200"></div>
                  <span className="px-4 text-sm text-neutral-400">or</span>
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
                    Verification Code
                  </label>
                  <input
                    id="verification-code"
                    type="text"
                    required
                    value={verificationCode}
                    onChange={(e) => onVerificationCodeChange?.(e.target.value)}
                    placeholder="Enter 6-digit code"
                    className="w-full rounded-full border border-neutral-200 bg-white px-5 py-3 text-sm tracking-widest text-neutral-900 placeholder:text-neutral-300 placeholder:tracking-normal focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:outline-none"
                  />
                </motion.div>
              ) : (
                <>
                  {isSignup && (
                    <motion.div variants={itemVariants} className="flex flex-col gap-2">
                      <label htmlFor="name" className="text-sm font-medium text-neutral-800">
                        Name
                      </label>
                      <input
                        id="name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => onNameChange(e.target.value)}
                        placeholder="Enter your name"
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
                      placeholder="Enter your email"
                      className="w-full rounded-full border border-neutral-200 bg-white px-5 py-3 text-sm text-neutral-900 placeholder:text-neutral-300 focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:outline-none"
                    />
                  </motion.div>

                  <motion.div variants={itemVariants} className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="password"
                        className="text-sm font-medium text-neutral-800"
                      >
                        Password
                      </label>
                      {!isSignup && onForgotPassword && (
                        <button
                          type="button"
                          disabled={loading}
                          onClick={onForgotPassword}
                          className="text-xs font-medium text-neutral-600 transition-colors hover:text-neutral-950 hover:underline disabled:opacity-50"
                        >
                          Forgot password?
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
                      placeholder="Enter your password"
                      className="w-full rounded-full border border-neutral-200 bg-white px-5 py-3 text-sm text-neutral-900 placeholder:text-neutral-300 focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 focus:outline-none"
                    />
                  </motion.div>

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
                  disabled={loading}
                  className="w-full rounded-full bg-linear-to-b from-[#3a3a3a] to-[#121212] px-6 py-3.5 text-sm font-medium text-white shadow-sm transition-all hover:opacity-90 active:scale-[0.98] disabled:opacity-60"
                >
                  {loading
                    ? verificationPending
                      ? 'Verifying...'
                      : isSignup
                      ? 'Creating Account...'
                      : 'Signing In...'
                    : verificationPending
                    ? 'Verify & Continue'
                    : isSignup
                    ? 'Sign Up'
                    : 'Log In'}
                </button>
              </motion.div>
            </form>

            {/* Footer */}
            {!verificationPending && (
              <motion.div
                variants={itemVariants}
                className="mt-5 text-sm text-neutral-500"
              >
                {isSignup ? 'Already have an account? ' : "Don't have an account? "}
                <button
                  type="button"
                  onClick={onToggleMode}
                  className="font-semibold text-neutral-900 hover:underline"
                >
                  {isSignup ? 'Log in' : 'Sign up'}
                </button>
              </motion.div>
            )}
          </motion.div>
        </div>
      </div>

      {/* Right Image Section */}
      <div className="hidden p-4 lg:block lg:w-1/2">
        <div className="relative h-full w-full overflow-hidden rounded-[2rem]">
          <img
            src={authCloudscape}
            alt="Cloudscape background"
            className="h-full w-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}

type ClerkErrorItem = { longMessage?: string; message?: string };

function extractClerkError(err: unknown, fallback: string): string {
  if (!err || typeof err !== 'object') return fallback;
  const candidate = err as {
    errors?: ClerkErrorItem[];
    longMessage?: string;
    message?: string;
  };
  if (Array.isArray(candidate.errors) && candidate.errors.length > 0) {
    return candidate.errors[0]?.longMessage || candidate.errors[0]?.message || fallback;
  }
  return candidate.longMessage || candidate.message || (err instanceof Error ? err.message : fallback);
}

function isAdminClerkOwner(): boolean {
  try {
    return localStorage.getItem('cerra_clerk_owner') === 'admin';
  } catch {
    return false;
  }
}

function setUserClerkOwner(): void {
  try {
    localStorage.setItem('cerra_clerk_owner', 'user');
    const securePart =
      typeof window !== 'undefined' && window.location.protocol === 'https:'
        ? '; SameSite=None; Secure'
        : '; SameSite=Lax';
    document.cookie = `cerra_admin_sso=; Path=/; Max-Age=0${securePart}`;
  } catch {
    // Ignore storage/cookie restrictions
  }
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
        let token = await getToken();
        if (!token) {
          await new Promise((r) => setTimeout(r, 200));
          token = await getToken({ skipCache: true });
        }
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
        onRestoredRef.current({
          email: primaryEmail,
          name: fullName,
          avatarUrl: user.imageUrl || undefined,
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

/** Clerk Core 3 auth flow (active whenever VITE_CLERK_PUBLISHABLE_KEY is configured) */
function ClerkAuthFlow({
  initialMode = 'signup',
  signingOut = false,
  onSuccess,
  onOpenLegal,
  onBackToLanding,
}: AuthPageProps) {
  const clerk = useClerk();
  const { signUp } = useSignUp();
  const { signIn } = useSignIn();
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();

  const [mode, setMode] = useState<'signup' | 'login'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isSsoCallback, setIsSsoCallback] = useState<boolean>(() => {
    try {
      return window.location.pathname.toLowerCase().replace(/\/+$/, '') === '/sso-callback';
    } catch {
      return false;
    }
  });
  const [ssoCompletedInClerk, setSsoCompletedInClerk] = useState(false);
  const [ssoTick, setSsoTick] = useState(0);
  const syncedUserRef = useRef<string | null>(null);
  const isSignedInRef = useRef(Boolean(isSignedIn));
  const onSuccessRef = useRef(onSuccess);

  useEffect(() => {
    isSignedInRef.current = Boolean(isSignedIn || clerk.session);
  }, [isSignedIn, clerk.session]);

  useEffect(() => {
    onSuccessRef.current = onSuccess;
  }, [onSuccess]);

  async function syncWithBackend(
    userEmail: string,
    userName?: string
  ): Promise<{ ok: boolean; error?: string }> {
    try {
      let token = await getToken();
      for (let i = 0; i < 4 && !token; i += 1) {
        await new Promise((r) => setTimeout(r, 250));
        token = await getToken({ skipCache: true });
      }
      if (!token) {
        return {
          ok: false,
          error: 'Token sesi Clerk belum tersedia. Silakan coba login kembali.',
        };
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
          email: userEmail,
          name: userName,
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
              email: userEmail,
              name: userName,
            }),
          });
        }
      }

      if (!res.ok) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        return {
          ok: false,
          error: json.error || `Gagal menyinkronkan sesi dengan server (HTTP ${res.status}).`,
        };
      }

      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'Tidak dapat terhubung ke server autentikasi. Silakan coba lagi.',
      };
    }
  }

  // If HandleSSOCallback finished activating session, wait briefly for clerk.user hydration before giving up
  useEffect(() => {
    if (!isSsoCallback || !ssoCompletedInClerk) return;
    const activeUser = user || clerk.user;
    if (activeUser) return;

    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      if (clerk.user) {
        window.clearInterval(timer);
        setSsoTick((t) => t + 1);
        return;
      }
      if (attempts >= 35) {
        window.clearInterval(timer);
        try {
          window.history.replaceState({}, '', '/login');
        } catch {
          // Ignore history restriction
        }
        setIsSsoCallback(false);
        setSsoCompletedInClerk(false);
        setError('Sesi Google selesai diverifikasi, silakan muat ulang atau klik Login with Google kembali.');
      }
    }, 150);

    return () => window.clearInterval(timer);
  }, [isSsoCallback, ssoCompletedInClerk, user, clerk]);

  // Complete session handoff automatically after Google SSO redirect or existing Clerk sign-in
  useEffect(() => {
    if (signingOut) {
      syncedUserRef.current = null;
      return;
    }
    // Never auto-log the main web in using an Admin-portal Clerk session unless user explicitly completed main-app SSO
    if (!isSsoCallback && !ssoCompletedInClerk && isAdminClerkOwner()) {
      return;
    }
    const activeUser = user || clerk.user;
    const signedInReady = Boolean(isSignedIn || (ssoCompletedInClerk && clerk.session));
    if (!isLoaded || !signedInReady || !activeUser) return;

    const primaryEmail = (
      activeUser.primaryEmailAddress?.emailAddress ||
      activeUser.emailAddresses?.[0]?.emailAddress ||
      ''
    )
      .trim()
      .toLowerCase();
    if (!primaryEmail || syncedUserRef.current === activeUser.id) return;
    syncedUserRef.current = activeUser.id;

    const fullName =
      activeUser.fullName?.trim() ||
      [activeUser.firstName, activeUser.lastName].filter(Boolean).join(' ').trim() ||
      undefined;

    void (async () => {
      const result = await syncWithBackend(primaryEmail, fullName);
      if (!result.ok) {
        syncedUserRef.current = null;
        if (isSsoCallback) {
          try {
            window.history.replaceState({}, '', '/login');
          } catch {
            // Ignore history restriction
          }
          setIsSsoCallback(false);
          setSsoCompletedInClerk(false);
        }
        setError(result.error || 'Gagal memverifikasi sesi akun dengan server.');
        setLoading(false);
        return;
      }

      setUserClerkOwner();
      onSuccessRef.current({
        email: primaryEmail,
        name: fullName,
        avatarUrl: activeUser.imageUrl || undefined,
      });
    })();
  }, [signingOut, isLoaded, isSignedIn, user, clerk, ssoCompletedInClerk, ssoTick, isSsoCallback]);

  async function handleGoogleLogin() {
    setError('');
    setUserClerkOwner();

    if (!signIn) return;
    setLoading(true);
    syncedUserRef.current = null;
    try {
      // Always terminate any lingering Clerk session before starting fresh Google OAuth so it never auto-re-enters the logged-out account
      if (isSignedIn || clerk.session || clerk.user || signingOut) {
        await clerk.signOut().catch(() => {});
      }
      const { error: ssoErr } = await signIn.sso({
        strategy: 'oauth_google',
        oidcPrompt: 'select_account',
        redirectUrl: `${window.location.origin}/dashboard`,
        redirectCallbackUrl: `${window.location.origin}/sso-callback`,
      });
      if (ssoErr) {
        setError(extractClerkError(ssoErr, 'Unable to start Google login with Clerk.'));
        setLoading(false);
      }
    } catch (err: unknown) {
      setError(extractClerkError(err, 'Unable to start Google login with Clerk.'));
      setLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    const cleanedEmail = email.trim().toLowerCase();

    if (verificationPending) {
      if (!signUp) return;
      setLoading(true);
      try {
        const { error: verifyErr } = await signUp.verifications.verifyEmailCode({
          code: verificationCode.trim(),
        });
        if (verifyErr) {
          setError(extractClerkError(verifyErr, 'Invalid verification code.'));
          return;
        }
        if (signUp.status === 'complete') {
          const { error: finErr } = await signUp.finalize();
          if (finErr) {
            setError(extractClerkError(finErr, 'Unable to activate session.'));
            return;
          }
          const syncRes = await syncWithBackend(cleanedEmail, name.trim());
          if (!syncRes.ok) {
            setError(syncRes.error || 'Gagal menyinkronkan sesi dengan server.');
            return;
          }
          onSuccess({ email: cleanedEmail, name: name.trim() });
        } else {
          setError('Verification could not be completed. Please check your code.');
        }
      } catch (err: unknown) {
        setError(extractClerkError(err, 'Invalid verification code.'));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'signup') {
      if (!termsAccepted) {
        setError('Please agree to the Terms, Privacy Policy and Fees to continue.');
        return;
      }
      if (!signUp) return;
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
          setError(extractClerkError(createErr, 'Unable to create account.'));
          return;
        }
        if (signUp.status === 'complete') {
          const { error: finErr } = await signUp.finalize();
          if (finErr) {
            setError(extractClerkError(finErr, 'Unable to activate session.'));
            return;
          }
          const syncRes = await syncWithBackend(cleanedEmail, name.trim());
          if (!syncRes.ok) {
            setError(syncRes.error || 'Gagal menyinkronkan sesi dengan server.');
            return;
          }
          onSuccess({ email: cleanedEmail, name: name.trim() });
          return;
        }
        const { error: sendErr } = await signUp.verifications.sendEmailCode();
        if (sendErr) {
          setError(extractClerkError(sendErr, 'Unable to send verification code.'));
          return;
        }
        setVerificationPending(true);
      } catch (err: unknown) {
        setError(extractClerkError(err, 'Unable to create account.'));
      } finally {
        setLoading(false);
      }
      return;
    }

    // Login mode (Clerk Core 3)
    if (!signIn) return;
    setLoading(true);
    try {
      const { error: pwErr } = await signIn.password({
        identifier: cleanedEmail,
        password,
      });
      if (pwErr) {
        setError(extractClerkError(pwErr, 'Invalid email or password.'));
        return;
      }
      if (signIn.status === 'complete') {
        const { error: finErr } = await signIn.finalize();
        if (finErr) {
          setError(extractClerkError(finErr, 'Unable to activate session.'));
          return;
        }
        const syncRes = await syncWithBackend(cleanedEmail);
        if (!syncRes.ok) {
          setError(syncRes.error || 'Gagal menyinkronkan sesi dengan server.');
          return;
        }
        onSuccess({ email: cleanedEmail });
      } else {
        setError('Additional sign-in verification is required.');
      }
    } catch (err: unknown) {
      setError(extractClerkError(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  }

  async function completeGoogleSsoOrFallback(fallbackMode: 'login' | 'signup') {
    setUserClerkOwner();
    const enterDashboard = () => {
      try {
        window.history.replaceState({}, '', '/dashboard');
      } catch {
        // Ignore history restriction
      }
      setSsoCompletedInClerk(true);
    };

    if (isSignedInRef.current || clerk.session) {
      enterDashboard();
      return;
    }

    try {
      const existingSessionId = signIn?.existingSession?.sessionId || signUp?.existingSession?.sessionId;
      if (existingSessionId) {
        await clerk.setActive({ session: existingSessionId });
        enterDashboard();
        return;
      }

      if (signIn?.status === 'complete') {
        const { error: finErr } = await signIn.finalize();
        if (!finErr) {
          enterDashboard();
          return;
        }
      }

      if (signUp) {
        if (signIn?.isTransferable && !signUp.id) {
          await signUp.create({ transfer: true });
        }
        if (signUp.status === 'missing_requirements') {
          const missing = Array.isArray(signUp.missingFields) ? signUp.missingFields : [];
          const patch: {
            legalAccepted?: boolean;
            username?: string;
            firstName?: string;
            lastName?: string;
          } = {};
          if (missing.includes('legal_accepted')) {
            patch.legalAccepted = true;
          }
          if (missing.includes('username')) {
            const rawLocal = (signUp.emailAddress || 'cerra')
              .split('@')[0]
              .toLowerCase()
              .replace(/[^a-z0-9_]/g, '');
            const suffix = Math.random().toString(36).slice(2, 6);
            patch.username = `${rawLocal.slice(0, 14) || 'user'}_${suffix}`;
          }
          if (missing.includes('first_name')) {
            patch.firstName = (signUp.emailAddress || 'Cerra').split('@')[0].slice(0, 32) || 'Cerra';
          }
          if (missing.includes('last_name')) {
            patch.lastName = 'User';
          }
          if (Object.keys(patch).length > 0) {
            await signUp.update(patch);
          }
        }
        if (signUp.status === 'complete') {
          const { error: finErr } = await signUp.finalize();
          if (!finErr) {
            enterDashboard();
            return;
          }
        }
      }
    } catch {
      // Fall through cleanly below
    }

    if (clerk.session) {
      enterDashboard();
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
      fallbackMode === 'signup'
        ? 'Akun Google perlu diselesaikan sekali lagi. Silakan klik Login with Google.'
        : 'Sesi Google belum aktif. Silakan klik Login with Google kembali.'
    );
  }

  if (isSsoCallback) {
    return (
      <>
        <ScreenSkeleton page="auth" label="Menyelesaikan login Google & masuk ke Dashboard..." />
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
            void completeGoogleSsoOrFallback('login');
          }}
          navigateToSignUp={() => {
            void completeGoogleSsoOrFallback('signup');
          }}
        />
      </>
    );
  }

  return (
    <AuthShell
      mode={mode}
      onToggleMode={() => {
        setError('');
        setVerificationPending(false);
        const nextMode = mode === 'signup' ? 'login' : 'signup';
        setMode(nextMode);
        try {
          window.history.replaceState({}, '', nextMode === 'signup' ? '/signup' : '/login');
        } catch {
          // Ignore history restriction
        }
      }}
      onOpenLegal={onOpenLegal}
      name={name}
      email={email}
      password={password}
      termsAccepted={termsAccepted}
      loading={loading}
      error={error}
      verificationPending={verificationPending}
      verificationCode={verificationCode}
      onNameChange={setName}
      onEmailChange={setEmail}
      onPasswordChange={setPassword}
      onTermsChange={setTermsAccepted}
      onVerificationCodeChange={setVerificationCode}
      onGoogleLogin={() => void handleGoogleLogin()}
      onSubmit={(e) => void handleSubmit(e)}
      onBackToLanding={onBackToLanding}
    />
  );
}

/** Server-backed Auth flow (Supabase PostgreSQL when configured, scrypt server store until keys are set) */
function ServerAuthFlow({
  initialMode = 'signup',
  onSuccess,
  onOpenLegal,
  onBackToLanding,
}: AuthPageProps) {
  const [mode, setMode] = useState<'signup' | 'login'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  function handleGoogleLogin() {
    setError('');
    setNotice(
      'Login Google menggunakan Clerk membutuhkan VITE_CLERK_PUBLISHABLE_KEY dan CLERK_SECRET_KEY di Settings -> Secrets. Sementara itu, Anda tetap bisa Sign Up atau Log In menggunakan email.'
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');

    const cleanedEmail = email.trim().toLowerCase();
    if (mode === 'signup') {
      if (!name.trim()) {
        setError('Please enter your name.');
        return;
      }
      if (!termsAccepted) {
        setError('Please agree to the Terms, Privacy Policy and Fees to continue.');
        return;
      }
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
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
              ? 'Unable to create account.'
              : 'Invalid email or password.')
        );
        return;
      }

      onSuccess({
        email: json.user?.email || json.email || cleanedEmail,
        name: json.user?.name || json.name || name.trim() || undefined,
        passwordUpdatedAt: json.passwordUpdatedAt,
      });
    } catch {
      setError('Unable to reach authentication server.');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    setError('');
    setNotice('');
    const cleanedEmail = email.trim().toLowerCase();
    if (!cleanedEmail || !cleanedEmail.includes('@')) {
      setError('Masukkan alamat email Anda terlebih dahulu untuk menerima link reset kata sandi.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/request-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanedEmail }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setError(json.error || 'Gagal mengirim email reset kata sandi.');
        return;
      }
      setNotice(
        json.message ||
          `Tautan reset kata sandi telah dikirim ke email ${cleanedEmail}.`
      );
    } catch {
      setError('Unable to reach authentication server.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      mode={mode}
      onToggleMode={() => {
        setError('');
        setNotice('');
        const nextMode = mode === 'signup' ? 'login' : 'signup';
        setMode(nextMode);
        try {
          window.history.replaceState({}, '', nextMode === 'signup' ? '/signup' : '/login');
        } catch {
          // Ignore history restriction
        }
      }}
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
      onForgotPassword={() => void handleForgotPassword()}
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
