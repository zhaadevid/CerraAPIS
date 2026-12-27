export const ADMIN_SSO_COOKIE_NAME = 'cerra_admin_sso';
export const CLERK_OWNER_STORAGE_KEY = 'cerra_clerk_owner';

function getCookieAttrSuffix(): string {
  if (typeof window === 'undefined') return '; SameSite=Lax';
  const isHttps = window.location.protocol === 'https:';
  if (!isHttps) return '; SameSite=Lax';
  const host = window.location.hostname.toLowerCase();
  const isIframeHost = host.endsWith('.run.app') || host.endsWith('.aistudio.google.com');
  return isIframeHost ? '; SameSite=None; Secure; Partitioned' : '; SameSite=None; Secure';
}

export function setAdminSsoFlags(): void {
  try {
    localStorage.setItem(CLERK_OWNER_STORAGE_KEY, 'admin');
  } catch {
    // Ignore storage restrictions
  }
  try {
    sessionStorage.setItem(ADMIN_SSO_COOKIE_NAME, '1');
  } catch {
    // Ignore storage restrictions
  }
  try {
    document.cookie = `${ADMIN_SSO_COOKIE_NAME}=1; Path=/; Max-Age=600${getCookieAttrSuffix()}`;
  } catch {
    // Ignore cookie restrictions
  }
}

export function clearAdminSsoFlags(): void {
  try {
    sessionStorage.removeItem(ADMIN_SSO_COOKIE_NAME);
  } catch {
    // Ignore storage restrictions
  }
  try {
    const suffix = getCookieAttrSuffix();
    document.cookie = `${ADMIN_SSO_COOKIE_NAME}=; Path=/; Max-Age=0${suffix}`;
    if (suffix.includes('Partitioned')) {
      document.cookie = `${ADMIN_SSO_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=None; Secure`;
    }
  } catch {
    // Ignore cookie restrictions
  }
}

export function markAdminClerkOwner(): void {
  try {
    localStorage.setItem(CLERK_OWNER_STORAGE_KEY, 'admin');
  } catch {
    // Ignore storage restrictions
  }
}

export function clearAdminClerkOwnerIfSet(): void {
  try {
    if (localStorage.getItem(CLERK_OWNER_STORAGE_KEY) === 'admin') {
      localStorage.removeItem(CLERK_OWNER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage restrictions
  }
}

export function setUserClerkOwner(): void {
  clearAdminSsoFlags();
  try {
    localStorage.setItem(CLERK_OWNER_STORAGE_KEY, 'user');
  } catch {
    // Ignore storage restrictions
  }
}

export function isAdminClerkOwner(): boolean {
  try {
    return localStorage.getItem(CLERK_OWNER_STORAGE_KEY) === 'admin';
  } catch {
    return false;
  }
}

export function isAdminSsoCallbackContext(): boolean {
  try {
    const path = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
    if (path !== '/sso-callback') return false;
    const hasCookie = document.cookie
      .split(';')
      .some((part) => part.trim() === `${ADMIN_SSO_COOKIE_NAME}=1`);
    if (hasCookie) return true;
    if (sessionStorage.getItem(ADMIN_SSO_COOKIE_NAME) === '1') return true;
    return false;
  } catch {
    return false;
  }
}

export function extractClerkErrorMessage(err: unknown, fallback: string): string {
  if (!err || typeof err !== 'object') return fallback;
  const candidate = err as {
    errors?: Array<{ code?: string; longMessage?: string; message?: string }>;
    longMessage?: string;
    message?: string;
  };
  const raw =
    (Array.isArray(candidate.errors) && candidate.errors.length > 0
      ? candidate.errors[0]?.longMessage || candidate.errors[0]?.message
      : undefined) ||
    candidate.longMessage ||
    candidate.message ||
    (err instanceof Error ? err.message : fallback) ||
    fallback;

  if (/turn off ad blockers|extensions that change how pages load/i.test(raw)) {
    const refMatch = raw.match(/Reference:\s*([A-Za-z0-9_-]+)/i);
    const refSuffix = refMatch?.[1] ? ` (Ref: ${refMatch[1]})` : '';
    return `Verifikasi keamanan Clerk/Cloudflare terblokir oleh ad blocker, Brave Shield, Private DNS, atau ekstensi browser. Nonaktifkan pemblokir iklan untuk situs ini lalu coba lagi.${refSuffix}`;
  }
  return raw;
}

export function isExistingSessionClerkError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const candidate = err as {
    errors?: Array<{ code?: string; message?: string; longMessage?: string }>;
    message?: string;
  };
  const codes = (candidate.errors || []).map((e) => (e?.code || '').toLowerCase());
  if (codes.some((c) => c === 'session_exists' || c === 'identifier_already_signed_in')) {
    return true;
  }
  const msg = `${candidate.message || ''} ${(candidate.errors || []).map((e) => `${e?.message || ''} ${e?.longMessage || ''}`).join(' ')}`.toLowerCase();
  return msg.includes('already signed in') || msg.includes('session already exists');
}

export async function waitForClerkToken(
  getToken: (opts?: { skipCache?: boolean }) => Promise<string | null>,
  maxAttempts = 8,
  delayMs = 250
): Promise<string | null> {
  try {
    let token = await getToken();
    if (token) return token;
    for (let i = 0; i < maxAttempts; i += 1) {
      await new Promise((r) => setTimeout(r, delayMs));
      token = await getToken({ skipCache: i % 2 === 1 });
      if (token) return token;
    }
  } catch {
    // Return null if token fetch fails
  }
  return null;
}

type ClerkErrorResult = { error?: unknown } | void | null | undefined;

export interface ClerkTransferResult {
  status: 'complete' | 'needs_input' | 'error';
  missingFields?: string[];
  unverifiedFields?: string[];
  email?: string;
  error?: string;
}

function buildAutoUsername(email?: string | null): string {
  const rawLocal = (email || 'cerra')
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${rawLocal.slice(0, 14) || 'user'}_${suffix}`;
}

/**
 * Resolves transferable Google OAuth sign-ins/sign-ups in a single pass against
 * both the hook references and live `clerk.client` state.
 */
export async function resolveClerkGoogleTransfer(params: {
  clerk: {
    session?: unknown;
    setActive?: (opts: { session: string }) => Promise<unknown>;
    client?: {
      signIn?: unknown;
      signUp?: unknown;
    };
  };
  signIn: unknown;
  signUp: unknown;
}): Promise<ClerkTransferResult> {
  const { clerk } = params;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const si = (params.signIn || clerk.client?.signIn) as any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const su = (params.signUp || clerk.client?.signUp) as any;

  const getLiveSignIn = () => (clerk.client?.signIn as any) || si;
  const getLiveSignUp = () => (clerk.client?.signUp as any) || su;

  const activateIfReady = async (): Promise<boolean> => {
    if (clerk.session) return true;
    const liveSi = getLiveSignIn();
    const liveSu = getLiveSignUp();
    const existingSessionId =
      liveSi?.existingSession?.sessionId ||
      liveSu?.existingSession?.sessionId ||
      si?.existingSession?.sessionId ||
      su?.existingSession?.sessionId;
    if (existingSessionId && typeof clerk.setActive === 'function') {
      await clerk.setActive({ session: String(existingSessionId) });
      return true;
    }
    const createdSessionId =
      (liveSi?.status === 'complete' ? liveSi?.createdSessionId : null) ||
      (liveSu?.status === 'complete' ? liveSu?.createdSessionId : null);
    if (createdSessionId && typeof clerk.setActive === 'function') {
      await clerk.setActive({ session: String(createdSessionId) });
      return true;
    }
    return false;
  };

  try {
    if (await activateIfReady()) {
      return { status: 'complete' };
    }

    // Check if signIn is already complete
    const curSi = getLiveSignIn();
    if (curSi?.status === 'complete' || si?.status === 'complete') {
      const target = curSi?.status === 'complete' ? curSi : si;
      if (typeof target?.finalize === 'function') {
        const res = (await target.finalize()) as ClerkErrorResult;
        if (!res?.error) return { status: 'complete' };
        return { status: 'error', error: extractClerkErrorMessage(res.error, 'Gagal mengaktifkan sesi Google.') };
      }
      if (target?.createdSessionId && typeof clerk.setActive === 'function') {
        await clerk.setActive({ session: String(target.createdSessionId) });
        return { status: 'complete' };
      }
    }

    // If signUp is transferable into signIn
    if (getLiveSignUp()?.isTransferable || su?.isTransferable) {
      if (typeof si?.create === 'function') {
        const trRes = (await si.create({ transfer: true })) as ClerkErrorResult;
        if (trRes?.error && !isExistingSessionClerkError(trRes.error)) {
          return {
            status: 'error',
            error: extractClerkErrorMessage(trRes.error, 'Gagal memindahkan akun Google ke sesi login.'),
          };
        }
        const afterSi = getLiveSignIn();
        if (afterSi?.status === 'complete' || si?.status === 'complete') {
          const targetSi = typeof afterSi?.finalize === 'function' ? afterSi : si;
          const finRes = (await targetSi?.finalize?.()) as ClerkErrorResult;
          if (!finRes?.error) return { status: 'complete' };
        }
      }
    }

    // If signIn is transferable into signUp (brand-new Google account)
    const shouldTransferToSignUp = Boolean(
      (getLiveSignIn()?.isTransferable || si?.isTransferable) &&
        !(getLiveSignUp()?.id || su?.id)
    );
    if (shouldTransferToSignUp && typeof su?.create === 'function') {
      const trRes = (await su.create({ transfer: true })) as ClerkErrorResult;
      if (trRes?.error) {
        if (isExistingSessionClerkError(trRes.error) && (await activateIfReady())) {
          return { status: 'complete' };
        }
        return {
          status: 'error',
          error: extractClerkErrorMessage(trRes.error, 'Gagal membuat akun baru dari Google.'),
        };
      }
    }

    // Auto-complete any non-sensitive missing fields (legal_accepted, username, first_name, last_name)
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const liveSu = getLiveSignUp();
      const status = liveSu?.status || su?.status;
      if (status === 'complete') {
        const targetSu = typeof liveSu?.finalize === 'function' ? liveSu : su;
        if (typeof targetSu?.finalize === 'function') {
          const finRes = (await targetSu.finalize()) as ClerkErrorResult;
          if (!finRes?.error) return { status: 'complete' };
          return {
            status: 'error',
            error: extractClerkErrorMessage(finRes.error, 'Gagal menyelesaikan pendaftaran akun Google.'),
          };
        }
        const createdId = liveSu?.createdSessionId || su?.createdSessionId;
        if (createdId && typeof clerk.setActive === 'function') {
          await clerk.setActive({ session: String(createdId) });
          return { status: 'complete' };
        }
      }

      if (status !== 'missing_requirements') break;

      const missingRaw = Array.isArray(liveSu?.missingFields)
        ? (liveSu.missingFields as string[])
        : Array.isArray(su?.missingFields)
        ? (su.missingFields as string[])
        : [];
      const unverifiedRaw = Array.isArray(liveSu?.unverifiedFields)
        ? (liveSu.unverifiedFields as string[])
        : Array.isArray(su?.unverifiedFields)
        ? (su.unverifiedFields as string[])
        : [];
      const emailAddr = String(liveSu?.emailAddress || su?.emailAddress || '').trim();

      const patch: {
        legalAccepted?: boolean;
        username?: string;
        firstName?: string;
        lastName?: string;
      } = {};

      if (missingRaw.includes('legal_accepted')) {
        patch.legalAccepted = true;
      }
      if (missingRaw.includes('username')) {
        patch.username = buildAutoUsername(emailAddr);
      }
      if (missingRaw.includes('first_name')) {
        patch.firstName = emailAddr.split('@')[0]?.slice(0, 32) || 'Cerra';
      }
      if (missingRaw.includes('last_name')) {
        patch.lastName = 'User';
      }

      const remainingAutoUnhandled = missingRaw.filter(
        (f) => f !== 'legal_accepted' && f !== 'username' && f !== 'first_name' && f !== 'last_name'
      );

      if (Object.keys(patch).length > 0 && typeof su?.update === 'function') {
        const updRes = (await su.update(patch)) as ClerkErrorResult;
        if (updRes?.error) {
          const msg = extractClerkErrorMessage(updRes.error, '');
          // Retry username collision once with a fresh random suffix
          if (/username/i.test(msg) && attempt < 2) {
            continue;
          }
          if (remainingAutoUnhandled.length > 0 || unverifiedRaw.length > 0) {
            return {
              status: 'needs_input',
              missingFields: remainingAutoUnhandled,
              unverifiedFields: unverifiedRaw,
              email: emailAddr || undefined,
              error: msg || undefined,
            };
          }
          return {
            status: 'error',
            error: msg || 'Gagal melengkapi profil akun Google.',
          };
        }
        // Re-check status on next loop iteration after update completes
        continue;
      }

      if (remainingAutoUnhandled.length > 0 || unverifiedRaw.length > 0) {
        return {
          status: 'needs_input',
          missingFields: remainingAutoUnhandled,
          unverifiedFields: unverifiedRaw,
          email: emailAddr || undefined,
        };
      }
      break;
    }

    // Final check for complete session
    if (await activateIfReady()) {
      return { status: 'complete' };
    }
    const finalSu = getLiveSignUp();
    if (su?.status === 'complete' || finalSu?.status === 'complete') {
      if (typeof su?.finalize === 'function') {
        const finRes = (await su.finalize()) as ClerkErrorResult;
        if (!finRes?.error) return { status: 'complete' };
      }
    }
    const finalSi = getLiveSignIn();
    if (si?.status === 'complete' || finalSi?.status === 'complete') {
      if (typeof si?.finalize === 'function') {
        const finRes = (await si.finalize()) as ClerkErrorResult;
        if (!finRes?.error) return { status: 'complete' };
      }
    }

    // Check if an explicit external-account error exists in Clerk client state
    const extErr =
      su?.verifications?.externalAccount?.error ||
      finalSu?.verifications?.externalAccount?.error ||
      si?.firstFactorVerification?.error ||
      finalSi?.firstFactorVerification?.error;
    if (extErr) {
      return {
        status: 'error',
        error: extractClerkErrorMessage(extErr, 'Verifikasi akun Google gagal diselesaikan.'),
      };
    }

    const siStatus = String(si?.status || finalSi?.status || '');
    if (siStatus === 'needs_second_factor') {
      return {
        status: 'error',
        error: 'Akun Google ini memerlukan verifikasi 2 langkah (MFA) di Clerk.',
      };
    }

    return {
      status: 'error',
      error: 'Sesi Google belum berhasil diaktifkan. Pastikan redirect URL Clerk sudah sesuai dan coba sekali lagi.',
    };
  } catch (err: unknown) {
    if (isExistingSessionClerkError(err) && (await activateIfReady())) {
      return { status: 'complete' };
    }
    return {
      status: 'error',
      error: extractClerkErrorMessage(err, 'Gagal menyelesaikan autentikasi Google.'),
    };
  }
}
