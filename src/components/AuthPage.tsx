import { useState, type FormEvent } from 'react';
import { motion, type Variants } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import { useSignIn, useSignUp, useAuth } from '@clerk/clerk-react';
import authCloudscape from '../assets/images/cerra_auth_cloudscape_1798232687850.jpg';

const CLERK_PUBLISHABLE_KEY =
  typeof import.meta.env.VITE_CLERK_PUBLISHABLE_KEY === 'string'
    ? import.meta.env.VITE_CLERK_PUBLISHABLE_KEY.trim()
    : '';

export const isClerkEnabled = Boolean(CLERK_PUBLISHABLE_KEY);

// Simple Google SVG Icon matching authpage_7effd713.tsx exactly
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

/** Clerk-backed Auth flow (active whenever VITE_CLERK_PUBLISHABLE_KEY is configured) */
function ClerkAuthFlow({
  initialMode = 'signup',
  onSuccess,
  onOpenLegal,
  onBackToLanding,
}: AuthPageProps) {
  const { signUp, setActive: setSignUpActive, isLoaded: signUpLoaded } = useSignUp();
  const { signIn, setActive: setSignInActive, isLoaded: signInLoaded } = useSignIn();
  const { getToken } = useAuth();

  const [mode, setMode] = useState<'signup' | 'login'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [verificationPending, setVerificationPending] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function syncWithBackend(userEmail: string, userName?: string) {
    try {
      const token = await getToken();
      await fetch('/api/auth/clerk-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          email: userEmail,
          name: userName,
        }),
      });
    } catch {
      // Non-fatal; user still proceeds after Clerk verifies identity
    }
  }

  async function handleGoogleLogin() {
    setError('');
    if (!signInLoaded || !signIn) return;
    setLoading(true);
    try {
      await signIn.authenticateWithRedirect({
        strategy: 'oauth_google',
        redirectUrl: `${window.location.origin}/#auth`,
        redirectUrlComplete: `${window.location.origin}/#dashboard`,
      });
    } catch (err: unknown) {
      const message =
        (err as { errors?: Array<{ longMessage?: string; message?: string }> })?.errors?.[0]
          ?.longMessage ||
        (err instanceof Error ? err.message : 'Unable to start Google login with Clerk.');
      setError(message);
      setLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (verificationPending) {
      if (!signUpLoaded || !signUp) return;
      setLoading(true);
      try {
        const result = await signUp.attemptEmailAddressVerification({
          code: verificationCode.trim(),
        });
        if (result.status === 'complete' && result.createdSessionId) {
          await setSignUpActive({ session: result.createdSessionId });
          await syncWithBackend(email.trim().toLowerCase(), name.trim());
          onSuccess({ email: email.trim().toLowerCase(), name: name.trim() });
        } else {
          setError('Verification could not be completed. Please check your code.');
        }
      } catch (err: unknown) {
        const message =
          (err as { errors?: Array<{ longMessage?: string; message?: string }> })?.errors?.[0]
            ?.longMessage ||
          (err instanceof Error ? err.message : 'Invalid verification code.');
        setError(message);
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
      if (!signUpLoaded || !signUp) return;
      setLoading(true);
      try {
        const [firstName, ...rest] = name.trim().split(/\s+/);
        const lastName = rest.join(' ') || undefined;
        await signUp.create({
          emailAddress: email.trim().toLowerCase(),
          password,
          firstName,
          lastName,
        });
        await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
        setVerificationPending(true);
      } catch (err: unknown) {
        const message =
          (err as { errors?: Array<{ longMessage?: string; message?: string }> })?.errors?.[0]
            ?.longMessage ||
          (err instanceof Error ? err.message : 'Unable to create account.');
        setError(message);
      } finally {
        setLoading(false);
      }
      return;
    }

    // Login mode
    if (!signInLoaded || !signIn) return;
    setLoading(true);
    try {
      const result = await signIn.create({
        identifier: email.trim().toLowerCase(),
        password,
      });
      if (result.status === 'complete' && result.createdSessionId) {
        await setSignInActive({ session: result.createdSessionId });
        await syncWithBackend(email.trim().toLowerCase());
        onSuccess({ email: email.trim().toLowerCase() });
      } else {
        setError('Additional sign-in verification is required.');
      }
    } catch (err: unknown) {
      const message =
        (err as { errors?: Array<{ longMessage?: string; message?: string }> })?.errors?.[0]
          ?.longMessage ||
        (err instanceof Error ? err.message : 'Invalid email or password.');
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      mode={mode}
      onToggleMode={() => {
        setError('');
        setVerificationPending(false);
        setMode((m) => (m === 'signup' ? 'login' : 'signup'));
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
        setMode((m) => (m === 'signup' ? 'login' : 'signup'));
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
