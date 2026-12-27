import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  UNVERIFIED_FREE_TOKENS_LIMIT,
  VERIFIED_FREE_TOKENS_LIMIT,
  TELEGRAM_BONUS_TOKENS_LIMIT,
} from './constants.ts';

let cachedAdmin: SupabaseClient | null = null;
let cachedKey = '';

const STRICT_EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const STRICT_SLUG_20_RE = /^[A-Za-z0-9_-]{20}$/;

export function isStrictEmail(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  return trimmed.length >= 5 && trimmed.length <= 160 && STRICT_EMAIL_RE.test(trimmed);
}

export function isStrictResetSlug(raw: unknown): raw is string {
  return typeof raw === 'string' && STRICT_SLUG_20_RE.test(raw.trim());
}

export type SupabaseKeyRole =
  | 'service_role'
  | 'secret'
  | 'anon'
  | 'publishable'
  | 'unknown'
  | 'missing';

export function inspectSupabaseKeyRole(rawKey?: string | null): SupabaseKeyRole {
  const key = typeof rawKey === 'string' ? rawKey.trim() : '';
  if (!key) return 'missing';
  if (key.startsWith('sb_secret_')) return 'secret';
  if (key.startsWith('sb_publishable_')) return 'publishable';

  const parts = key.split('.');
  if (parts.length === 3) {
    try {
      const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf8');
      const payload = JSON.parse(payloadJson) as { role?: unknown };
      if (payload?.role === 'service_role') return 'service_role';
      if (payload?.role === 'anon') return 'anon';
    } catch {
      return 'unknown';
    }
  }
  return 'unknown';
}

export function getSupabaseDiagnostics(): {
  hasUrl: boolean;
  hasServiceRoleKey: boolean;
  hasAnonKey: boolean;
  serviceRoleKeyRole: SupabaseKeyRole;
  effectiveKeyRole: SupabaseKeyRole;
} {
  const url = process.env.SUPABASE_URL?.trim() || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
  const anonKey = process.env.SUPABASE_ANON_KEY?.trim() || '';
  const effectiveKey = serviceRoleKey || anonKey;
  return {
    hasUrl: Boolean(url && url.startsWith('http')),
    hasServiceRoleKey: Boolean(serviceRoleKey),
    hasAnonKey: Boolean(anonKey),
    serviceRoleKeyRole: inspectSupabaseKeyRole(serviceRoleKey),
    effectiveKeyRole: inspectSupabaseKeyRole(effectiveKey),
  };
}

export function isSupabaseConfigured(): boolean {
  const url = process.env.SUPABASE_URL?.trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY)?.trim();
  return Boolean(url && key && url.startsWith('http'));
}

let warnedAnonOnly = false;

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const anonKey = process.env.SUPABASE_ANON_KEY?.trim();
  const serviceKey = serviceRoleKey || anonKey;

  if (!url || !serviceKey || !url.startsWith('http')) {
    return null;
  }

  const effectiveRole = inspectSupabaseKeyRole(serviceKey);
  if ((!serviceRoleKey || effectiveRole === 'anon' || effectiveRole === 'publishable') && !warnedAnonOnly) {
    warnedAnonOnly = true;
    console.warn(
      `[Supabase] Kunci aktif bertipe "${effectiveRole}"; isi SUPABASE_SERVICE_ROLE_KEY dengan service_role / sb_secret_ key agar akses backend tidak ditolak RLS.`
    );
  }

  const fingerprint = `${url}|${serviceKey.slice(0, 12)}`;
  if (cachedAdmin && cachedKey === fingerprint) {
    return cachedAdmin;
  }

  cachedAdmin = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  cachedKey = fingerprint;
  return cachedAdmin;
}

export interface SupabaseUserRow {
  id: string;
  clerk_user_id: string | null;
  name: string;
  email: string;
  username?: string | null;
  language?: string | null;
  theme?: string | null;
  password_salt: string | null;
  password_hash: string | null;
  avatar_url: string | null;
  terms_accepted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SupabaseResetSlugRow {
  slug: string;
  user_id: string | null;
  email: string;
  used: boolean;
  created_at: string;
  used_at: string | null;
}

export async function findSupabaseUserByEmail(
  email: string
): Promise<SupabaseUserRow | null> {
  const client = getSupabaseAdmin();
  if (!client || !isStrictEmail(email)) return null;

  const cleanEmail = email.trim().toLowerCase();
  const { data, error } = await client
    .from('users')
    .select('*')
    .eq('email', cleanEmail)
    .maybeSingle();

  if (error) {
    const code = (error as { code?: string }).code || '';
    console.error('[Supabase] findSupabaseUserByEmail error:', code, error.message);
    const wrapped = new Error(`Gagal membaca data pengguna dari database.${code ? ` (${code})` : ''}`, {
      cause: error,
    });
    (wrapped as { code?: string }).code = code;
    throw wrapped;
  }
  return (data as SupabaseUserRow | null) ?? null;
}

export { UNVERIFIED_FREE_TOKENS_LIMIT, VERIFIED_FREE_TOKENS_LIMIT };
export const TELEGRAM_BONUS_TOKENS = TELEGRAM_BONUS_TOKENS_LIMIT;
export const FREE_TOKEN_RESET_INTERVAL_MS = 12 * 60 * 60 * 1000;

export interface SupabaseWalletRow {
  id: string;
  user_id: string;
  balance_idr: number;
  total_spend_idr: number;
  total_requests: number;
  total_output_tokens: number;
  tokens_remaining: number;
  free_tokens_limit: number;
  free_tokens_remaining: number;
  free_tokens_reset_at: string;
  bonus_tokens_remaining: number;
  bonus_tokens_claimed: boolean;
  telegram_verified: boolean;
  telegram_status: 'unverified' | 'pending' | 'verified';
  telegram_user_id: string | null;
  telegram_username: string | null;
  telegram_verify_token: string | null;
  telegram_verified_at: string | null;
  updated_at: string;
}

export interface SupabaseDepositRow {
  id: string;
  user_id: string;
  reference: string;
  method: string;
  amount_idr: number;
  promo_code: string | null;
  status: 'pending' | 'completed' | 'failed';
  created_at: string;
}

export async function upsertSupabaseUser(input: {
  email: string;
  name: string;
  clerkUserId?: string | null;
  passwordSalt?: string | null;
  passwordHash?: string | null;
  avatarUrl?: string | null;
  termsAcceptedAt?: string | null;
}): Promise<SupabaseUserRow | null> {
  const client = getSupabaseAdmin();
  if (!client || !isStrictEmail(input.email)) return null;

  const normalizedEmail = input.email.trim().toLowerCase();
  const safeName = typeof input.name === 'string' ? input.name.trim().slice(0, 120) : 'User';
  const nowIso = new Date().toISOString();
  const resetIso = new Date(Date.now() + FREE_TOKEN_RESET_INTERVAL_MS).toISOString();

  const payload: {
    email: string;
    name: string;
    updated_at: string;
    clerk_user_id?: string | null;
    password_salt?: string | null;
    password_hash?: string | null;
    avatar_url?: string | null;
    terms_accepted_at?: string | null;
  } = {
    email: normalizedEmail,
    name: safeName || 'User',
    updated_at: nowIso,
  };
  if (input.clerkUserId !== undefined) payload.clerk_user_id = input.clerkUserId;
  if (input.passwordSalt !== undefined) payload.password_salt = input.passwordSalt;
  if (input.passwordHash !== undefined) payload.password_hash = input.passwordHash;
  if (input.avatarUrl !== undefined) payload.avatar_url = input.avatarUrl;
  if (input.termsAcceptedAt !== undefined) payload.terms_accepted_at = input.termsAcceptedAt;

  const { data, error } = await client
    .from('users')
    .upsert(payload, { onConflict: 'email' })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error('Gagal menyimpan akun ke database.', { cause: error });
  }

  const user = data as SupabaseUserRow;

  // Ensure matching wallet row exists atomically with 500K free tokens & 12h reset
  await client
    .from('wallets')
    .upsert(
      {
        user_id: user.id,
        free_tokens_limit: UNVERIFIED_FREE_TOKENS_LIMIT,
        free_tokens_remaining: UNVERIFIED_FREE_TOKENS_LIMIT,
        free_tokens_reset_at: resetIso,
        updated_at: nowIso,
      },
      { onConflict: 'user_id', ignoreDuplicates: true }
    );

  return user;
}

export async function getOrCreateSupabaseWalletByEmail(
  email: string
): Promise<{ user: SupabaseUserRow; wallet: SupabaseWalletRow; deposits: SupabaseDepositRow[] } | null> {
  const client = getSupabaseAdmin();
  if (!client || !isStrictEmail(email)) return null;

  const cleanEmail = email.trim().toLowerCase();
  let user = await findSupabaseUserByEmail(cleanEmail);
  if (!user) {
    const localPart = cleanEmail.split('@')[0] || 'User';
    user = await upsertSupabaseUser({ email: cleanEmail, name: localPart });
  }
  if (!user) return null;

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const defaultResetIso = new Date(nowMs + FREE_TOKEN_RESET_INTERVAL_MS).toISOString();

  const { data: walletRowRaw, error: walletSelectErr } = await client
    .from('wallets')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  if (walletSelectErr) {
    const code = (walletSelectErr as { code?: string }).code || '';
    console.error('[Supabase] getOrCreateSupabaseWalletByEmail select error:', code, walletSelectErr.message);
    throw new Error(`Gagal membaca wallet dari database.${code ? ` (${code})` : ''}`, {
      cause: walletSelectErr,
    });
  }

  let wallet = walletRowRaw as SupabaseWalletRow | null;

  if (!wallet) {
    const { data: inserted, error: insertErr } = await client
      .from('wallets')
      .insert({
        user_id: user.id,
        free_tokens_limit: UNVERIFIED_FREE_TOKENS_LIMIT,
        free_tokens_remaining: UNVERIFIED_FREE_TOKENS_LIMIT,
        free_tokens_reset_at: defaultResetIso,
        updated_at: nowIso,
      })
      .select('*')
      .single();
    if (insertErr || !inserted) {
      const code = (insertErr as { code?: string } | null)?.code || '';
      console.error('[Supabase] getOrCreateSupabaseWalletByEmail insert error:', code, insertErr?.message);
      throw new Error(`Gagal membuat wallet di database.${code ? ` (${code})` : ''}`, {
        cause: insertErr || undefined,
      });
    }
    wallet = inserted as SupabaseWalletRow;
  }

  // Self-heal from permanent telegram_verifications ledger if wallet row lagged behind
  if (!wallet.telegram_verified && wallet.telegram_status !== 'verified') {
    let { data: verifiedLedger } = await client
      .from('telegram_verifications')
      .select('telegram_user_id, telegram_username, verified_at, bonus_tokens_granted')
      .eq('user_id', user.id)
      .eq('status', 'verified')
      .limit(1)
      .maybeSingle();

    if (!verifiedLedger) {
      const byEmail = await client
        .from('telegram_verifications')
        .select('telegram_user_id, telegram_username, verified_at, bonus_tokens_granted')
        .eq('email', cleanEmail)
        .eq('status', 'verified')
        .limit(1)
        .maybeSingle();
      verifiedLedger = byEmail.data;
    }

    if (verifiedLedger) {
      const { data: healed } = await client
        .from('wallets')
        .update({
          telegram_verified: true,
          telegram_status: 'verified',
          telegram_user_id: verifiedLedger.telegram_user_id || wallet.telegram_user_id,
          telegram_username: verifiedLedger.telegram_username || wallet.telegram_username,
          telegram_verified_at: verifiedLedger.verified_at || wallet.telegram_verified_at || nowIso,
          bonus_tokens_claimed: true,
          free_tokens_limit: VERIFIED_FREE_TOKENS_LIMIT,
          updated_at: nowIso,
        })
        .eq('user_id', user.id)
        .select('*')
        .maybeSingle();
      if (healed) {
        wallet = healed as SupabaseWalletRow;
      }
    }
  }

  // Enforce 12-hour reset & verified tier limit on server
  const verified = Boolean(wallet.telegram_verified || wallet.telegram_status === 'verified');
  const expectedLimit = verified ? VERIFIED_FREE_TOKENS_LIMIT : UNVERIFIED_FREE_TOKENS_LIMIT;
  const resetAtMs = wallet.free_tokens_reset_at ? Date.parse(wallet.free_tokens_reset_at) : 0;

  if (!Number.isFinite(resetAtMs) || resetAtMs <= 0 || nowMs >= resetAtMs || wallet.free_tokens_limit !== expectedLimit) {
    const nextResetIso = new Date(nowMs + FREE_TOKEN_RESET_INTERVAL_MS).toISOString();
    const shouldResetTokens = !Number.isFinite(resetAtMs) || resetAtMs <= 0 || nowMs >= resetAtMs;
    const nextRemaining = shouldResetTokens
      ? expectedLimit
      : Math.min(expectedLimit, Math.max(0, Number(wallet.free_tokens_remaining) || 0));

    const { data: updated } = await client
      .from('wallets')
      .update({
        free_tokens_limit: expectedLimit,
        free_tokens_remaining: nextRemaining,
        free_tokens_reset_at: shouldResetTokens ? nextResetIso : wallet.free_tokens_reset_at,
        updated_at: nowIso,
      })
      .eq('user_id', user.id)
      .select('*')
      .maybeSingle();

    if (updated) {
      wallet = updated as SupabaseWalletRow;
    }
  }

  const { data: depositsRaw } = await client
    .from('deposits')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50);

  return {
    user,
    wallet,
    deposits: Array.isArray(depositsRaw) ? (depositsRaw as SupabaseDepositRow[]) : [],
  };
}

export async function updateSupabaseWalletRow(
  userId: string,
  patch: Partial<{
    balance_idr: number;
    total_spend_idr: number;
    total_requests: number;
    total_output_tokens: number;
    tokens_remaining: number;
    free_tokens_limit: number;
    free_tokens_remaining: number;
    free_tokens_reset_at: string;
    bonus_tokens_remaining: number;
    bonus_tokens_claimed: boolean;
    telegram_verified: boolean;
    telegram_status: 'unverified' | 'pending' | 'verified';
    telegram_user_id: string | null;
    telegram_username: string | null;
    telegram_verify_token: string | null;
    telegram_verified_at: string | null;
  }>
): Promise<SupabaseWalletRow | null> {
  const client = getSupabaseAdmin();
  if (!client || !userId) return null;

  const { data, error } = await client
    .from('wallets')
    .update({
      ...patch,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .select('*')
    .maybeSingle();

  if (error) return null;
  return (data as SupabaseWalletRow | null) ?? null;
}

export async function recordSupabaseDeposit(input: {
  userId: string;
  reference: string;
  method: string;
  amountIdr: number;
  promoCode?: string | null;
  status: 'pending' | 'completed' | 'failed';
}): Promise<void> {
  const client = getSupabaseAdmin();
  if (!client || !input.userId) return;

  await client.from('deposits').upsert(
    {
      user_id: input.userId,
      reference: input.reference,
      method: input.method,
      amount_idr: Math.max(1, Math.round(input.amountIdr)),
      promo_code: input.promoCode ?? null,
      status: input.status,
    },
    { onConflict: 'reference', ignoreDuplicates: true }
  );
}

export async function startSupabaseTelegramVerification(input: {
  email: string;
  verifyToken: string;
}): Promise<{
  alreadyVerified: boolean;
  wallet: SupabaseWalletRow | null;
  errorCode?: string;
  errorMessage?: string;
}> {
  const client = getSupabaseAdmin();
  if (!client || !isStrictEmail(input.email)) {
    return {
      alreadyVerified: false,
      wallet: null,
      errorCode: 'SUPABASE_NOT_CONFIGURED',
      errorMessage: 'Koneksi database Supabase belum siap.',
    };
  }

  const bundle = await getOrCreateSupabaseWalletByEmail(input.email);
  if (!bundle) {
    return {
      alreadyVerified: false,
      wallet: null,
      errorCode: 'WALLET_UNAVAILABLE',
      errorMessage: 'Gagal memuat data wallet dari database.',
    };
  }

  const nowIso = new Date().toISOString();
  const resetIso = new Date(Date.now() + FREE_TOKEN_RESET_INTERVAL_MS).toISOString();

  // Check permanent verification ledger first — self-heal wallet if wallet lagged behind
  let existingLedger: {
    user_id: string | null;
    email: string | null;
    telegram_user_id: string | null;
    telegram_username: string | null;
    status: string | null;
    verified_at: string | null;
  } | null = null;
  const { data: ledgerByUser } = await client
    .from('telegram_verifications')
    .select('user_id, email, telegram_user_id, telegram_username, status, verified_at')
    .eq('user_id', bundle.user.id)
    .maybeSingle();
  if (ledgerByUser) {
    existingLedger = ledgerByUser;
  } else {
    const { data: ledgerByEmail } = await client
      .from('telegram_verifications')
      .select('user_id, email, telegram_user_id, telegram_username, status, verified_at')
      .eq('email', bundle.user.email)
      .maybeSingle();
    existingLedger = ledgerByEmail ?? null;
  }

  if (existingLedger?.status === 'verified') {
    if (!bundle.wallet.telegram_verified || bundle.wallet.telegram_status !== 'verified') {
      const nextBonus = bundle.wallet.bonus_tokens_claimed
        ? Math.max(0, Number(bundle.wallet.bonus_tokens_remaining) || 0)
        : Math.max(0, Number(bundle.wallet.bonus_tokens_remaining) || 0) + TELEGRAM_BONUS_TOKENS;
      const healed = await updateSupabaseWalletRow(bundle.user.id, {
        telegram_verified: true,
        telegram_status: 'verified',
        telegram_user_id:
          (existingLedger.telegram_user_id as string | null) ?? bundle.wallet.telegram_user_id,
        telegram_username:
          (existingLedger.telegram_username as string | null) ?? bundle.wallet.telegram_username,
        telegram_verified_at: (existingLedger.verified_at as string | null) ?? nowIso,
        bonus_tokens_remaining: nextBonus,
        bonus_tokens_claimed: true,
        free_tokens_limit: Math.max(
          Number(bundle.wallet.free_tokens_limit) || 0,
          VERIFIED_FREE_TOKENS_LIMIT
        ),
        free_tokens_remaining: Math.max(
          Number(bundle.wallet.free_tokens_remaining) || 0,
          VERIFIED_FREE_TOKENS_LIMIT
        ),
        free_tokens_reset_at: bundle.wallet.free_tokens_reset_at || resetIso,
      });
      return { alreadyVerified: true, wallet: healed ?? bundle.wallet };
    }
    return { alreadyVerified: true, wallet: bundle.wallet };
  }

  if (bundle.wallet.telegram_verified || bundle.wallet.telegram_status === 'verified') {
    return { alreadyVerified: true, wallet: bundle.wallet };
  }

  // Upsert pending ledger record (explicit error handling!)
  const { error: upsertErr } = await client.from('telegram_verifications').upsert(
    {
      user_id: bundle.user.id,
      email: bundle.user.email,
      verify_token: input.verifyToken,
      status: 'pending',
      updated_at: nowIso,
    },
    { onConflict: 'email' }
  );

  if (upsertErr) {
    console.error('Supabase telegram_verifications upsert error:', {
      code: upsertErr.code,
      message: upsertErr.message,
    });
    return {
      alreadyVerified: false,
      wallet: null,
      errorCode: upsertErr.code,
      errorMessage: upsertErr.message,
    };
  }

  const { data: updatedWallet, error: walletErr } = await client
    .from('wallets')
    .update({
      telegram_status: 'pending',
      telegram_verify_token: input.verifyToken,
      updated_at: nowIso,
    })
    .eq('user_id', bundle.user.id)
    .select('*')
    .maybeSingle();

  if (walletErr || !updatedWallet) {
    console.error('Supabase wallets pending update error:', {
      code: walletErr?.code,
      message: walletErr?.message,
    });
    return {
      alreadyVerified: false,
      wallet: null,
      errorCode: walletErr?.code || 'WALLET_UPDATE_FAILED',
      errorMessage: walletErr?.message || 'Gagal memperbarui status verifikasi wallet.',
    };
  }

  return {
    alreadyVerified: false,
    wallet: updatedWallet as SupabaseWalletRow,
  };
}

export async function completeSupabaseTelegramVerification(input: {
  verifyToken: string;
  telegramUserId: string;
  telegramUsername?: string | null;
}): Promise<
  | { status: 'verified'; email: string; wallet: SupabaseWalletRow }
  | { status: 'already_verified'; email?: string; wallet?: SupabaseWalletRow }
  | { status: 'not_found' }
  | { status: 'error'; errorCode?: string; errorMessage: string }
> {
  const client = getSupabaseAdmin();
  if (!client) {
    return { status: 'error', errorCode: 'SUPABASE_NOT_CONFIGURED', errorMessage: 'Database belum terhubung.' };
  }

  const cleanTgId = input.telegramUserId.trim();
  const cleanToken = input.verifyToken.trim();
  if (!cleanTgId) return { status: 'not_found' };

  const nowIso = new Date().toISOString();
  const resetIso = new Date(Date.now() + FREE_TOKEN_RESET_INTERVAL_MS).toISOString();

  // 1. Prevent same Telegram account from verifying more than once (and self-heal lagged wallet!)
  const { data: existingByTgId, error: existingTgErr } = await client
    .from('telegram_verifications')
    .select('id, user_id, email, telegram_username, status, verified_at')
    .eq('telegram_user_id', cleanTgId)
    .maybeSingle();

  if (existingTgErr) {
    console.error('Supabase tg lookup error:', {
      code: existingTgErr.code,
      message: existingTgErr.message,
    });
    return { status: 'error', errorCode: existingTgErr.code, errorMessage: existingTgErr.message };
  }

  if (existingByTgId && existingByTgId.status === 'verified') {
    const existingUserId = existingByTgId.user_id as string | null;
    if (existingUserId) {
      const { data: existingWallet } = await client
        .from('wallets')
        .select('*')
        .eq('user_id', existingUserId)
        .maybeSingle();
      if (
        existingWallet &&
        (!existingWallet.telegram_verified || existingWallet.telegram_status !== 'verified')
      ) {
        const nextBonus = existingWallet.bonus_tokens_claimed
          ? Math.max(0, Number(existingWallet.bonus_tokens_remaining) || 0)
          : Math.max(0, Number(existingWallet.bonus_tokens_remaining) || 0) + TELEGRAM_BONUS_TOKENS;
        const healed = await updateSupabaseWalletRow(existingUserId, {
          telegram_verified: true,
          telegram_status: 'verified',
          telegram_user_id: cleanTgId,
          telegram_username:
            input.telegramUsername || (existingByTgId.telegram_username as string | null) || null,
          telegram_verified_at: (existingByTgId.verified_at as string | null) || nowIso,
          bonus_tokens_remaining: nextBonus,
          bonus_tokens_claimed: true,
          free_tokens_limit: Math.max(
            Number(existingWallet.free_tokens_limit) || 0,
            VERIFIED_FREE_TOKENS_LIMIT
          ),
          free_tokens_remaining: Math.max(
            Number(existingWallet.free_tokens_remaining) || 0,
            VERIFIED_FREE_TOKENS_LIMIT
          ),
          free_tokens_reset_at: existingWallet.free_tokens_reset_at || resetIso,
        });
        return {
          status: 'verified',
          email: (existingByTgId.email as string) || '',
          wallet: (healed ?? existingWallet) as SupabaseWalletRow,
        };
      }
    }
    return { status: 'already_verified', email: (existingByTgId.email as string) || undefined };
  }

  const { data: existingWalletByTgId } = await client
    .from('wallets')
    .select('id, user_id, telegram_verified, telegram_status')
    .eq('telegram_user_id', cleanTgId)
    .maybeSingle();

  if (
    existingWalletByTgId &&
    (existingWalletByTgId.telegram_verified || existingWalletByTgId.telegram_status === 'verified')
  ) {
    return { status: 'already_verified' };
  }

  if (!cleanToken) return { status: 'not_found' };

  // 2. Find target verification row & wallet by start token
  const { data: verRow, error: verErr } = await client
    .from('telegram_verifications')
    .select('*')
    .eq('verify_token', cleanToken)
    .maybeSingle();

  if (verErr) {
    console.error('Supabase verRow lookup error:', { code: verErr.code, message: verErr.message });
    return { status: 'error', errorCode: verErr.code, errorMessage: verErr.message };
  }

  const { data: walletByToken, error: walletTokenErr } = await client
    .from('wallets')
    .select('*')
    .eq('telegram_verify_token', cleanToken)
    .maybeSingle();

  if (walletTokenErr) {
    console.error('Supabase walletByToken lookup error:', {
      code: walletTokenErr.code,
      message: walletTokenErr.message,
    });
    return { status: 'error', errorCode: walletTokenErr.code, errorMessage: walletTokenErr.message };
  }

  const targetUserId =
    (verRow?.user_id as string | undefined) || (walletByToken?.user_id as string | undefined);
  if (!targetUserId) {
    return { status: 'not_found' };
  }

  // Resolve target email accurately (never leave blank if verRow was missing)
  let resolvedEmail = ((verRow?.email as string | undefined) || '').trim().toLowerCase();
  if (!resolvedEmail) {
    const { data: userRow } = await client
      .from('users')
      .select('email')
      .eq('id', targetUserId)
      .maybeSingle();
    if (userRow?.email) {
      resolvedEmail = String(userRow.email).trim().toLowerCase();
    }
  }

  // Load current wallet row so we can preserve existing gifted bonus tokens
  let targetWallet = walletByToken as SupabaseWalletRow | null;
  if (!targetWallet || targetWallet.user_id !== targetUserId) {
    const { data: fetchedWallet } = await client
      .from('wallets')
      .select('*')
      .eq('user_id', targetUserId)
      .maybeSingle();
    targetWallet = (fetchedWallet as SupabaseWalletRow | null) ?? null;
  }

  if (!targetWallet) {
    return {
      status: 'error',
      errorCode: 'WALLET_NOT_FOUND',
      errorMessage: 'Data wallet akun tidak ditemukan di database.',
    };
  }

  if (
    verRow?.status === 'verified' &&
    (targetWallet.telegram_verified || targetWallet.telegram_status === 'verified')
  ) {
    return { status: 'already_verified', email: resolvedEmail || undefined };
  }

  // 3. Ensure permanent telegram_verifications ledger row exists & lock it atomically
  let lockedRowId: string | null = null;
  if (verRow) {
    if (verRow.status !== 'verified') {
      const { data: lockedVer, error: lockErr } = await client
        .from('telegram_verifications')
        .update({
          telegram_user_id: cleanTgId,
          telegram_username: input.telegramUsername || null,
          status: 'verified',
          bonus_tokens_granted: TELEGRAM_BONUS_TOKENS,
          verified_at: nowIso,
          updated_at: nowIso,
        })
        .eq('user_id', targetUserId)
        .neq('status', 'verified')
        .select('id')
        .maybeSingle();

      if (lockErr) {
        console.error('Supabase lock verification error:', {
          code: lockErr.code,
          message: lockErr.message,
        });
        if (lockErr.code === '23505') {
          return { status: 'already_verified' };
        }
        return { status: 'error', errorCode: lockErr.code, errorMessage: lockErr.message };
      }
      if (!lockedVer) {
        return { status: 'already_verified' };
      }
      lockedRowId = lockedVer.id as string;
    }
  } else if (resolvedEmail) {
    const { data: insertedVer, error: insertVerErr } = await client
      .from('telegram_verifications')
      .upsert(
        {
          user_id: targetUserId,
          email: resolvedEmail,
          verify_token: cleanToken,
          telegram_user_id: cleanTgId,
          telegram_username: input.telegramUsername || null,
          status: 'verified',
          bonus_tokens_granted: TELEGRAM_BONUS_TOKENS,
          verified_at: nowIso,
          updated_at: nowIso,
        },
        { onConflict: 'email' }
      )
      .select('id')
      .maybeSingle();

    if (insertVerErr) {
      console.error('Supabase upsert ledger error:', {
        code: insertVerErr.code,
        message: insertVerErr.message,
      });
      if (insertVerErr.code === '23505') {
        return { status: 'already_verified' };
      }
      return { status: 'error', errorCode: insertVerErr.code, errorMessage: insertVerErr.message };
    }
    lockedRowId = (insertedVer?.id as string) || null;
  }

  // 4. Add +20M bonus tokens WITHOUT overwriting existing gifted tokens & upgrade free quota to 1M/12h
  const prevBonus = Math.max(0, Number(targetWallet.bonus_tokens_remaining) || 0);
  const alreadyClaimed = Boolean(targetWallet.bonus_tokens_claimed);
  const nextBonus = alreadyClaimed ? prevBonus : prevBonus + TELEGRAM_BONUS_TOKENS;
  const nextFreeLimit = Math.max(
    Number(targetWallet.free_tokens_limit) || 0,
    VERIFIED_FREE_TOKENS_LIMIT
  );
  const nextFreeRemaining = Math.max(
    Number(targetWallet.free_tokens_remaining) || 0,
    VERIFIED_FREE_TOKENS_LIMIT
  );

  const { data: updatedWallet, error: walletErr } = await client
    .from('wallets')
    .update({
      telegram_verified: true,
      telegram_status: 'verified',
      telegram_user_id: cleanTgId,
      telegram_username: input.telegramUsername || null,
      telegram_verified_at: nowIso,
      bonus_tokens_remaining: nextBonus,
      bonus_tokens_claimed: true,
      free_tokens_limit: nextFreeLimit,
      free_tokens_remaining: nextFreeRemaining,
      free_tokens_reset_at: resetIso,
      updated_at: nowIso,
    })
    .eq('user_id', targetUserId)
    .select('*')
    .maybeSingle();

  if (walletErr || !updatedWallet) {
    console.error('Supabase wallet verify update error:', {
      code: walletErr?.code,
      message: walletErr?.message,
    });
    // Roll back lock to avoid deadlocking the user in half-verified state
    if (lockedRowId) {
      await client
        .from('telegram_verifications')
        .update({
          status: 'pending',
          telegram_user_id: null,
          telegram_username: null,
          verified_at: null,
          bonus_tokens_granted: 0,
          updated_at: new Date().toISOString(),
        })
        .eq('id', lockedRowId);
    }
    return {
      status: 'error',
      errorCode: walletErr?.code || 'WALLET_UPDATE_FAILED',
      errorMessage: walletErr?.message || 'Gagal menyimpan bonus verifikasi ke wallet.',
    };
  }

  return {
    status: 'verified',
    email: resolvedEmail,
    wallet: updatedWallet as SupabaseWalletRow,
  };
}

export async function createSupabaseResetSlug(input: {
  slug: string;
  email: string;
  userId?: string | null;
}): Promise<boolean> {
  const client = getSupabaseAdmin();
  if (!client || !isStrictResetSlug(input.slug) || !isStrictEmail(input.email)) {
    return false;
  }

  const { error } = await client.from('password_reset_tokens').insert({
    slug: input.slug.trim(),
    user_id: input.userId ?? null,
    email: input.email.trim().toLowerCase(),
    used: false,
  });

  if (error) {
    throw new Error('Gagal menyimpan token reset ke database.', { cause: error });
  }
  return true;
}

const SUPABASE_RESET_TOKEN_TTL_MS = 2 * 60 * 60 * 1000;

export async function findSupabaseResetSlug(
  slug: string
): Promise<SupabaseResetSlugRow | null> {
  const client = getSupabaseAdmin();
  if (!client || !isStrictResetSlug(slug)) return null;

  const { data, error } = await client
    .from('password_reset_tokens')
    .select('*')
    .eq('slug', slug.trim())
    .eq('used', false)
    .maybeSingle();

  if (error) {
    throw new Error('Gagal memverifikasi token reset dari database.', { cause: error });
  }
  const row = (data as SupabaseResetSlugRow | null) ?? null;
  if (!row) return null;
  const createdMs = Date.parse(row.created_at);
  if (Number.isFinite(createdMs) && Date.now() - createdMs > SUPABASE_RESET_TOKEN_TTL_MS) {
    return null;
  }
  return row;
}

export async function consumeSupabaseResetSlug(
  slug: string
): Promise<SupabaseResetSlugRow | null> {
  const client = getSupabaseAdmin();
  if (!client || !isStrictResetSlug(slug)) return null;

  const minCreatedIso = new Date(Date.now() - SUPABASE_RESET_TOKEN_TTL_MS).toISOString();
  const nowIso = new Date().toISOString();
  const { data, error } = await client
    .from('password_reset_tokens')
    .update({ used: true, used_at: nowIso })
    .eq('slug', slug.trim())
    .eq('used', false)
    .gte('created_at', minCreatedIso)
    .select('*')
    .maybeSingle();

  if (error) {
    throw new Error('Gagal mengonsumsi token reset pada database.', { cause: error });
  }
  return (data as SupabaseResetSlugRow | null) ?? null;
}

export async function deleteSupabaseResetSlug(slug: string): Promise<void> {
  const client = getSupabaseAdmin();
  if (!client || !isStrictResetSlug(slug)) return;

  await client.from('password_reset_tokens').delete().eq('slug', slug.trim());
}

export interface SupabasePromoCodeRow {
  code: string;
  promo_type: 'percent' | 'fixed';
  value: number;
  min_amount: number;
  max_discount: number | null;
  label: string;
  active: boolean;
  expires_at: string | null;
  max_uses: number | null;
  used_count: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export async function listSupabasePromoCodes(): Promise<SupabasePromoCodeRow[]> {
  const client = getSupabaseAdmin();
  if (!client) return [];
  const { data, error } = await client
    .from('promo_codes')
    .select('*')
    .order('created_at', { ascending: false });
  if (error || !Array.isArray(data)) return [];
  return data as SupabasePromoCodeRow[];
}

export async function upsertSupabasePromoCode(input: {
  code: string;
  promoType: 'percent' | 'fixed';
  value: number;
  minAmount: number;
  maxDiscount: number | null;
  label: string;
  active: boolean;
  expiresAt: string | null;
  maxUses: number | null;
  createdBy?: string | null;
}): Promise<SupabasePromoCodeRow | null> {
  const client = getSupabaseAdmin();
  if (!client) return null;
  const nowIso = new Date().toISOString();
  const { data, error } = await client
    .from('promo_codes')
    .upsert(
      {
        code: input.code.trim().toUpperCase(),
        promo_type: input.promoType,
        value: Math.max(1, Math.round(input.value)),
        min_amount: Math.max(0, Math.round(input.minAmount)),
        max_discount: input.maxDiscount !== null ? Math.max(1, Math.round(input.maxDiscount)) : null,
        label: input.label.trim().slice(0, 80),
        active: input.active,
        expires_at: input.expiresAt,
        max_uses: input.maxUses !== null ? Math.max(1, Math.round(input.maxUses)) : null,
        created_by: input.createdBy ?? null,
        updated_at: nowIso,
      },
      { onConflict: 'code' }
    )
    .select('*')
    .single();
  if (error || !data) {
    throw new Error('Gagal menyimpan kode promo ke Supabase.', { cause: error });
  }
  return data as SupabasePromoCodeRow;
}

export async function toggleSupabasePromoCode(
  code: string,
  active: boolean
): Promise<SupabasePromoCodeRow | null> {
  const client = getSupabaseAdmin();
  if (!client) return null;
  const { data, error } = await client
    .from('promo_codes')
    .update({ active, updated_at: new Date().toISOString() })
    .eq('code', code.trim().toUpperCase())
    .select('*')
    .maybeSingle();
  if (error) return null;
  return (data as SupabasePromoCodeRow | null) ?? null;
}

export async function deleteSupabasePromoCode(code: string): Promise<boolean> {
  const client = getSupabaseAdmin();
  if (!client) return false;
  const { error } = await client
    .from('promo_codes')
    .delete()
    .eq('code', code.trim().toUpperCase());
  return !error;
}

export async function incrementSupabasePromoCodeUsage(code: string): Promise<void> {
  const client = getSupabaseAdmin();
  if (!client) return;
  const clean = code.trim().toUpperCase();
  const { data } = await client
    .from('promo_codes')
    .select('used_count')
    .eq('code', clean)
    .maybeSingle();
  if (!data) return;
  const nextCount = (Number(data.used_count) || 0) + 1;
  await client
    .from('promo_codes')
    .update({ used_count: nextCount, updated_at: new Date().toISOString() })
    .eq('code', clean);
}

export async function insertSupabaseUsageLog(input: {
  userId?: string | null;
  modelId: string;
  provider: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  costIdr: number;
}): Promise<void> {
  const client = getSupabaseAdmin();
  if (!client || !input.userId) return;
  await client.from('usage_logs').insert({
    user_id: input.userId,
    model_id: input.modelId.slice(0, 120),
    provider: input.provider.slice(0, 80),
    input_tokens: Math.max(0, Math.round(input.inputTokens)),
    output_tokens: Math.max(0, Math.round(input.outputTokens)),
    total_tokens: Math.max(0, Math.round(input.totalTokens)),
    cost_idr: Math.max(0, Math.round(input.costIdr)),
  });
}

export interface SupabaseAdminUsageLogRow {
  id: string;
  user_id: string;
  model_id: string;
  provider: string;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  cost_idr: number;
  created_at: string;
}

async function fetchAllSupabaseRows<T>(
  client: SupabaseClient,
  table: string,
  selectCols: string,
  orderCol?: string,
  ascending = false
): Promise<{ rows: T[]; error: string | null }> {
  const PAGE_SIZE = 1000;
  const allRows: T[] = [];
  let from = 0;

  while (from < 50_000) {
    let query = client.from(table).select(selectCols).range(from, from + PAGE_SIZE - 1);
    if (orderCol) {
      query = query.order(orderCol, { ascending });
    }
    const { data, error } = await query;
    if (error) {
      return { rows: allRows, error: error.message || `Gagal membaca tabel ${table}.` };
    }
    const batch = Array.isArray(data) ? (data as T[]) : [];
    allRows.push(...batch);
    if (batch.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return { rows: allRows, error: null };
}

function formatSupabaseAdminDbError(rawErrors: string[]): string | null {
  if (rawErrors.length === 0) return null;
  const combined = rawErrors.join(' | ');
  if (!/permission denied/i.test(combined)) {
    return combined;
  }

  const diag = getSupabaseDiagnostics();
  if (!diag.hasServiceRoleKey) {
    return `${combined} — SUPABASE_SERVICE_ROLE_KEY belum diisi di Settings → Secrets (saat ini fallback ke anon key). Isi SUPABASE_SERVICE_ROLE_KEY dengan key service_role / sb_secret_ dari Supabase → Project Settings → API Keys.`;
  }
  if (diag.serviceRoleKeyRole === 'anon' || diag.serviceRoleKeyRole === 'publishable') {
    return `${combined} — SUPABASE_SERVICE_ROLE_KEY saat ini berisi public/anon key (bukan service_role key). Ganti dengan key service_role atau sb_secret_ dari Supabase → Project Settings → API Keys.`;
  }
  return `${combined} — Jalankan query GRANT schema public ke service_role di Supabase SQL Editor.`;
}

export async function getSupabaseAdminOverviewData(): Promise<{
  users: SupabaseUserRow[];
  wallets: SupabaseWalletRow[];
  deposits: SupabaseDepositRow[];
  usageLogs: SupabaseAdminUsageLogRow[];
  dbError: string | null;
}> {
  const client = getSupabaseAdmin();
  if (!client) {
    return { users: [], wallets: [], deposits: [], usageLogs: [], dbError: null };
  }

  const [usersRes, walletsRes, depositsRes, logsRes] = await Promise.all([
    fetchAllSupabaseRows<SupabaseUserRow>(
      client,
      'users',
      'id, clerk_user_id, name, email, avatar_url, terms_accepted_at, created_at, updated_at',
      'created_at',
      false
    ),
    fetchAllSupabaseRows<SupabaseWalletRow>(client, 'wallets', '*'),
    client.from('deposits').select('*').order('created_at', { ascending: false }).limit(500),
    client.from('usage_logs').select('*').order('created_at', { ascending: false }).limit(1000),
  ]);

  const errors = [usersRes.error, walletsRes.error].filter((e): e is string => Boolean(e));

  return {
    users: usersRes.rows,
    wallets: walletsRes.rows,
    deposits: Array.isArray(depositsRes.data) ? (depositsRes.data as SupabaseDepositRow[]) : [],
    usageLogs: Array.isArray(logsRes.data) ? (logsRes.data as SupabaseAdminUsageLogRow[]) : [],
    dbError: formatSupabaseAdminDbError(errors),
  };
}

export async function giftSupabaseTokensToUsers(input: {
  mode: 'single' | 'all';
  email?: string;
  amount: number;
}): Promise<{
  recipients: Array<{ userId: string; email: string; name: string; newBonusTokens: number }>;
  error?: string;
}> {
  const client = getSupabaseAdmin();
  if (!client) {
    return { recipients: [], error: 'Supabase belum dikonfigurasi.' };
  }

  const safeAmount = Math.floor(Number(input.amount));
  if (!Number.isFinite(safeAmount) || safeAmount < 1) {
    return { recipients: [], error: 'Jumlah token tidak valid.' };
  }

  const nowIso = new Date().toISOString();
  const defaultResetIso = new Date(Date.now() + FREE_TOKEN_RESET_INTERVAL_MS).toISOString();

  if (input.mode === 'single') {
    const cleanEmail = (input.email || '').trim().toLowerCase();
    if (!isStrictEmail(cleanEmail)) {
      return { recipients: [], error: 'Email penerima tidak valid.' };
    }
    const bundle = await getOrCreateSupabaseWalletByEmail(cleanEmail);
    if (!bundle) {
      return { recipients: [], error: 'Pengguna tidak ditemukan di database SQL.' };
    }
    const nextBonus = Math.max(0, Math.round(Number(bundle.wallet.bonus_tokens_remaining) || 0)) + safeAmount;
    const { data: updated, error: updErr } = await client
      .from('wallets')
      .update({
        bonus_tokens_remaining: nextBonus,
        updated_at: nowIso,
      })
      .eq('user_id', bundle.user.id)
      .select('bonus_tokens_remaining')
      .single();

    if (updErr || !updated) {
      return { recipients: [], error: 'Gagal memperbarui saldo token di SQL.' };
    }

    return {
      recipients: [
        {
          userId: bundle.user.id,
          email: bundle.user.email,
          name: bundle.user.name,
          newBonusTokens: Math.round(Number(updated.bonus_tokens_remaining) || nextBonus),
        },
      ],
    };
  }

  // mode === 'all'
  const [usersRes, walletsRes] = await Promise.all([
    fetchAllSupabaseRows<SupabaseUserRow>(client, 'users', 'id, name, email', 'created_at', false),
    fetchAllSupabaseRows<SupabaseWalletRow>(client, 'wallets', 'user_id, bonus_tokens_remaining'),
  ]);

  if (usersRes.error) {
    return { recipients: [], error: `Gagal membaca daftar pengguna SQL: ${usersRes.error}` };
  }

  const walletByUserId = new Map<string, number>();
  for (const w of walletsRes.rows) {
    walletByUserId.set(w.user_id, Math.max(0, Math.round(Number(w.bonus_tokens_remaining) || 0)));
  }

  const recipients: Array<{ userId: string; email: string; name: string; newBonusTokens: number }> = [];
  const BATCH = 20;

  for (let i = 0; i < usersRes.rows.length; i += BATCH) {
    const chunk = usersRes.rows.slice(i, i + BATCH);
    const settled = await Promise.allSettled(
      chunk.map(async (u) => {
        const hasWallet = walletByUserId.has(u.id);
        const currentBonus = walletByUserId.get(u.id) ?? 0;
        const nextBonus = currentBonus + safeAmount;

        if (hasWallet) {
          const { error } = await client
            .from('wallets')
            .update({
              bonus_tokens_remaining: nextBonus,
              updated_at: nowIso,
            })
            .eq('user_id', u.id);
          if (error) return null;
        } else {
          const { error } = await client
            .from('wallets')
            .upsert(
              {
                user_id: u.id,
                free_tokens_limit: UNVERIFIED_FREE_TOKENS_LIMIT,
                free_tokens_remaining: UNVERIFIED_FREE_TOKENS_LIMIT,
                free_tokens_reset_at: defaultResetIso,
                bonus_tokens_remaining: nextBonus,
                updated_at: nowIso,
              },
              { onConflict: 'user_id' }
            );
          if (error) return null;
        }

        return {
          userId: u.id,
          email: u.email,
          name: u.name,
          newBonusTokens: nextBonus,
        };
      })
    );
    for (const r of settled) {
      if (r.status === 'fulfilled' && r.value) {
        recipients.push(r.value);
      }
    }
  }

  return { recipients };
}

export async function getSupabasePublicLiveStats(): Promise<{
  totalUsers: number;
  totalRequests: number;
  totalTokens: number;
}> {
  const client = getSupabaseAdmin();
  if (!client) {
    return { totalUsers: 0, totalRequests: 0, totalTokens: 0 };
  }

  const [usersCountRes, walletsRes, logsRes, apiKeysRes] = await Promise.all([
    client.from('users').select('id', { count: 'exact', head: true }),
    client.from('wallets').select('total_requests, total_output_tokens'),
    client.from('usage_logs').select('total_tokens'),
    client.from('api_keys').select('request_count'),
  ]);

  if (usersCountRes.error || walletsRes.error || logsRes.error || apiKeysRes.error) {
    console.warn('[Stats] Partial Supabase read issue:', {
      users: usersCountRes.error?.code || null,
      wallets: walletsRes.error?.code || null,
      logs: logsRes.error?.code || null,
      keys: apiKeysRes.error?.code || null,
    });
  }

  const totalUsers = Math.max(0, Number(usersCountRes.count) || 0);
  const walletRows = Array.isArray(walletsRes.data)
    ? (walletsRes.data as Array<{ total_requests?: number; total_output_tokens?: number }>)
    : [];
  const logRows = Array.isArray(logsRes.data)
    ? (logsRes.data as Array<{ total_tokens?: number }>)
    : [];
  const keyRows = Array.isArray(apiKeysRes.data)
    ? (apiKeysRes.data as Array<{ request_count?: number }>)
    : [];

  const walletRequests = walletRows.reduce((s, w) => s + (Number(w.total_requests) || 0), 0);
  const walletOutputTokens = walletRows.reduce((s, w) => s + (Number(w.total_output_tokens) || 0), 0);
  const logTokens = logRows.reduce((s, l) => s + (Number(l.total_tokens) || 0), 0);
  const keyRequests = keyRows.reduce((s, k) => s + (Number(k.request_count) || 0), 0);

  return {
    totalUsers,
    totalRequests: Math.max(walletRequests, logRows.length, keyRequests),
    totalTokens: Math.max(logTokens, walletOutputTokens),
  };
}

export interface SupabaseApiKeyRow {
  id: string;
  user_id: string;
  name: string;
  key_prefix: string;
  key_last4: string;
  key_hash: string;
  rate_limit_per_min: number | null;
  request_count: number;
  revoked: boolean;
  expires_at: string | null;
  last_used_at: string | null;
  created_at: string;
}

export interface SupabaseApiKeyWithOwner extends SupabaseApiKeyRow {
  owner_email: string | null;
}

export async function listSupabaseApiKeysByEmail(
  email: string
): Promise<SupabaseApiKeyRow[]> {
  const client = getSupabaseAdmin();
  if (!client || !isStrictEmail(email)) return [];

  const cleanEmail = email.trim().toLowerCase();
  const user = await findSupabaseUserByEmail(cleanEmail);
  if (!user) return [];

  const { data, error } = await client
    .from('api_keys')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[Supabase] listSupabaseApiKeysByEmail error:', error.message);
    return [];
  }
  return Array.isArray(data) ? (data as SupabaseApiKeyRow[]) : [];
}

export async function listAllSupabaseApiKeys(): Promise<SupabaseApiKeyWithOwner[]> {
  const client = getSupabaseAdmin();
  if (!client) return [];

  const [keysRes, usersRes] = await Promise.all([
    fetchAllSupabaseRows<SupabaseApiKeyRow>(client, 'api_keys', '*', 'created_at', false),
    fetchAllSupabaseRows<Pick<SupabaseUserRow, 'id' | 'email'>>(client, 'users', 'id, email'),
  ]);

  if (keysRes.error) {
    console.error('[Supabase] listAllSupabaseApiKeys error:', keysRes.error);
    return [];
  }

  const emailByUserId = new Map<string, string>();
  for (const u of usersRes.rows) {
    if (u.id && u.email) {
      emailByUserId.set(u.id, u.email.trim().toLowerCase());
    }
  }

  return keysRes.rows.map((k) => ({
    ...k,
    owner_email: emailByUserId.get(k.user_id) ?? null,
  }));
}

export async function findSupabaseApiKeyByHash(
  keyHash: string
): Promise<SupabaseApiKeyWithOwner | null> {
  const client = getSupabaseAdmin();
  if (!client || !keyHash) return null;

  const { data, error } = await client
    .from('api_keys')
    .select('*')
    .eq('key_hash', keyHash)
    .maybeSingle();

  if (error || !data) return null;
  const row = data as SupabaseApiKeyRow;
  const { data: userRow } = await client
    .from('users')
    .select('email')
    .eq('id', row.user_id)
    .maybeSingle();

  return {
    ...row,
    owner_email:
      typeof userRow?.email === 'string' ? userRow.email.trim().toLowerCase() : null,
  };
}

export async function createSupabaseApiKey(input: {
  id: string;
  email: string;
  name: string;
  prefix: string;
  last4: string;
  keyHash: string;
  rateLimitPerMin: number | null;
  expiresAt: string | null;
  createdAt?: string;
}): Promise<SupabaseApiKeyWithOwner | null> {
  const client = getSupabaseAdmin();
  if (!client || !isStrictEmail(input.email)) return null;

  const cleanEmail = input.email.trim().toLowerCase();
  let user = await findSupabaseUserByEmail(cleanEmail);
  if (!user) {
    user = await upsertSupabaseUser({
      email: cleanEmail,
      name: cleanEmail.split('@')[0] || 'User',
    });
  }
  if (!user) return null;

  const { data, error } = await client
    .from('api_keys')
    .insert({
      id: input.id,
      user_id: user.id,
      name: input.name,
      key_prefix: input.prefix,
      key_last4: input.last4,
      key_hash: input.keyHash,
      rate_limit_per_min: input.rateLimitPerMin,
      request_count: 0,
      revoked: false,
      expires_at: input.expiresAt,
      last_used_at: null,
      created_at: input.createdAt || new Date().toISOString(),
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(
      `Gagal menyimpan API key ke database${error?.message ? `: ${error.message}` : '.'}`,
      { cause: error || undefined }
    );
  }

  return {
    ...(data as SupabaseApiKeyRow),
    owner_email: user.email.trim().toLowerCase(),
  };
}

export async function toggleSupabaseApiKey(
  id: string,
  ownerEmail: string | null,
  revoked: boolean
): Promise<SupabaseApiKeyWithOwner | null> {
  const client = getSupabaseAdmin();
  if (!client || !id) return null;

  let query = client.from('api_keys').update({ revoked }).eq('id', id);
  if (ownerEmail) {
    const user = await findSupabaseUserByEmail(ownerEmail.trim().toLowerCase());
    if (!user) return null;
    query = query.eq('user_id', user.id);
  }

  const { data, error } = await query.select('*').maybeSingle();
  if (error || !data) return null;

  const row = data as SupabaseApiKeyRow;
  let resolvedEmail = ownerEmail ? ownerEmail.trim().toLowerCase() : null;
  if (!resolvedEmail) {
    const { data: userRow } = await client
      .from('users')
      .select('email')
      .eq('id', row.user_id)
      .maybeSingle();
    resolvedEmail =
      typeof userRow?.email === 'string' ? userRow.email.trim().toLowerCase() : null;
  }

  return {
    ...row,
    owner_email: resolvedEmail,
  };
}

export async function deleteSupabaseApiKey(
  id: string,
  ownerEmail: string | null
): Promise<boolean> {
  const client = getSupabaseAdmin();
  if (!client || !id) return false;

  let query = client.from('api_keys').delete().eq('id', id);
  if (ownerEmail) {
    const user = await findSupabaseUserByEmail(ownerEmail.trim().toLowerCase());
    if (!user) return false;
    query = query.eq('user_id', user.id);
  }

  const { error } = await query;
  return !error;
}

export async function markSupabaseApiKeyExpired(id: string): Promise<void> {
  const client = getSupabaseAdmin();
  if (!client || !id) return;
  await client.from('api_keys').update({ revoked: true }).eq('id', id);
}

export async function recordSupabaseApiKeyUsage(
  id: string,
  requestCount: number,
  lastUsedAt: string
): Promise<void> {
  const client = getSupabaseAdmin();
  if (!client || !id) return;
  await client
    .from('api_keys')
    .update({
      request_count: Math.max(0, Math.round(requestCount)),
      last_used_at: lastUsedAt,
    })
    .eq('id', id);
}

export async function updateSupabaseUserProfile(
  email: string,
  patch: {
    name?: string;
    username?: string;
    language?: 'id' | 'en';
    theme?: 'light' | 'dark';
  }
): Promise<SupabaseUserRow | null> {
  const client = getSupabaseAdmin();
  if (!client || !isStrictEmail(email)) return null;

  const cleanEmail = email.trim().toLowerCase();
  const nowIso = new Date().toISOString();
  const updateBody: Record<string, unknown> = {
    updated_at: nowIso,
  };
  if (typeof patch.name === 'string' && patch.name.trim()) {
    updateBody.name = patch.name.trim().slice(0, 120);
  }
  if (typeof patch.username === 'string' && patch.username.trim()) {
    updateBody.username = patch.username.trim().slice(0, 80);
  }
  if (patch.language === 'id' || patch.language === 'en') {
    updateBody.language = patch.language;
  }
  if (patch.theme === 'light' || patch.theme === 'dark') {
    updateBody.theme = patch.theme;
  }

  const { data, error } = await client
    .from('users')
    .update(updateBody)
    .eq('email', cleanEmail)
    .select('*')
    .maybeSingle();

  if (error) {
    // Gracefully fall back if older DB schema doesn't yet have username/language/theme columns
    if ((error as { code?: string }).code === '42703') {
      const fallbackBody: Record<string, unknown> = { updated_at: nowIso };
      if (typeof updateBody.name === 'string') fallbackBody.name = updateBody.name;
      const fallback = await client
        .from('users')
        .update(fallbackBody)
        .eq('email', cleanEmail)
        .select('*')
        .maybeSingle();
      return (fallback.data as SupabaseUserRow | null) ?? null;
    }
    return null;
  }

  return (data as SupabaseUserRow | null) ?? null;
}

export interface SupabaseConversationRow {
  id: string;
  user_id: string;
  title: string;
  mode: string;
  selected_model: string | null;
  focus_model: string | null;
  messages: unknown[];
  created_at: string;
  updated_at: string;
}

export async function listSupabaseConversations(
  userId: string
): Promise<SupabaseConversationRow[]> {
  const client = getSupabaseAdmin();
  if (!client || !userId) return [];
  const { data, error } = await client
    .from('conversations')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .limit(25);
  if (error || !Array.isArray(data)) return [];
  return data as SupabaseConversationRow[];
}

export async function upsertSupabaseConversation(input: {
  userId: string;
  id: string;
  title: string;
  mode: string;
  selectedModel?: string | null;
  focusModel?: string | null;
  messages: unknown[];
  updatedAt?: string;
}): Promise<boolean> {
  const client = getSupabaseAdmin();
  if (!client || !input.userId || !input.id) return false;
  const nowIso = input.updatedAt || new Date().toISOString();
  const { error } = await client.from('conversations').upsert(
    {
      id: input.id.slice(0, 80),
      user_id: input.userId,
      title: (input.title || 'New Chat').slice(0, 120),
      mode: input.mode || 'balanced',
      selected_model: input.selectedModel ? input.selectedModel.slice(0, 120) : null,
      focus_model: input.focusModel ? input.focusModel.slice(0, 120) : null,
      messages: Array.isArray(input.messages) ? input.messages.slice(-200) : [],
      updated_at: nowIso,
    },
    { onConflict: 'id' }
  );
  return !error;
}

export async function deleteSupabaseConversation(
  userId: string,
  id: string
): Promise<boolean> {
  const client = getSupabaseAdmin();
  if (!client || !userId || !id) return false;
  const { error } = await client
    .from('conversations')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  return !error;
}

export async function clearSupabaseConversations(userId: string): Promise<boolean> {
  const client = getSupabaseAdmin();
  if (!client || !userId) return false;
  const { error } = await client.from('conversations').delete().eq('user_id', userId);
  return !error;
}

export interface SupabaseMemoryRow {
  id: string;
  user_id: string;
  text: string;
  created_at: string;
}

export async function listSupabaseMemories(
  userId: string
): Promise<SupabaseMemoryRow[]> {
  const client = getSupabaseAdmin();
  if (!client || !userId) return [];
  const { data, error } = await client
    .from('memories')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(40);
  if (error || !Array.isArray(data)) return [];
  return data as SupabaseMemoryRow[];
}

export async function insertSupabaseMemory(input: {
  userId: string;
  id: string;
  text: string;
  createdAt?: string;
}): Promise<SupabaseMemoryRow | null> {
  const client = getSupabaseAdmin();
  if (!client || !input.userId || !input.id || !input.text.trim()) return null;

  const cleanText = input.text.trim().slice(0, 260);
  const existing = await listSupabaseMemories(input.userId);
  const duplicate = existing.find(
    (m) => m.text.trim().toLowerCase() === cleanText.toLowerCase()
  );
  if (duplicate) return duplicate;

  const { data, error } = await client
    .from('memories')
    .insert({
      id: input.id.slice(0, 80),
      user_id: input.userId,
      text: cleanText,
      created_at: input.createdAt || new Date().toISOString(),
    })
    .select('*')
    .single();
  if (error || !data) return null;
  return data as SupabaseMemoryRow;
}

export async function deleteSupabaseMemory(
  userId: string,
  id: string
): Promise<boolean> {
  const client = getSupabaseAdmin();
  if (!client || !userId || !id) return false;
  const { error } = await client
    .from('memories')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  return !error;
}

export async function getSupabaseUserAnalytics(
  userId: string,
  days = 30
): Promise<{
  logs: Array<{
    modelId: string;
    provider: string;
    totalTokens: number;
    costIdr: number;
    createdAt: string;
  }>;
}> {
  const client = getSupabaseAdmin();
  if (!client || !userId) return { logs: [] };
  const cutoffIso = new Date(Date.now() - Math.max(1, days) * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await client
    .from('usage_logs')
    .select('model_id, provider, total_tokens, cost_idr, created_at')
    .eq('user_id', userId)
    .gte('created_at', cutoffIso)
    .order('created_at', { ascending: false })
    .limit(5000);
  if (error || !Array.isArray(data)) return { logs: [] };
  return {
    logs: data.map((row) => ({
      modelId: String(row.model_id || 'cerra-ai'),
      provider: String(row.provider || 'Cerra AI'),
      totalTokens: Math.max(0, Number(row.total_tokens) || 0),
      costIdr: Math.max(0, Number(row.cost_idr) || 0),
      createdAt: String(row.created_at || new Date().toISOString()),
    })),
  };
}

export interface SupabaseCustomProviderRow {
  id: string;
  name: string;
  base_url: string;
  tier: 'paid' | 'free';
  auth_scheme: string;
  api_key_encrypted: string;
  api_key_mask: string;
  enabled: boolean;
  status?: 'active' | 'nonactive';
  model_count: number;
  last_synced_at: string | null;
  last_error: string | null;
  imported_models: unknown[];
  created_at: string;
  updated_at: string;
}

export async function listSupabaseCustomProviders(): Promise<SupabaseCustomProviderRow[] | null> {
  const client = getSupabaseAdmin();
  if (!client) return null;
  const { data, error } = await client
    .from('custom_providers')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    console.error('[Supabase] listSupabaseCustomProviders error:', error.code, error.message);
    return null;
  }
  if (!Array.isArray(data)) return null;
  return data as SupabaseCustomProviderRow[];
}

export async function upsertSupabaseCustomProvider(input: {
  id: string;
  name: string;
  baseUrl: string;
  tier: 'paid' | 'free';
  authScheme?: string;
  apiKeyEncrypted: string;
  apiKeyMask: string;
  enabled: boolean;
  status?: 'active' | 'nonactive';
  modelCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;
  importedModels: unknown[];
  createdAt: string;
}): Promise<boolean> {
  const client = getSupabaseAdmin();
  if (!client || !input.id) return false;
  const enabledBool = Boolean(input.enabled);
  const statusVal: 'active' | 'nonactive' =
    input.status === 'nonactive' || !enabledBool ? 'nonactive' : 'active';
  const baseRow = {
    id: input.id,
    name: input.name.slice(0, 60),
    base_url: input.baseUrl,
    tier: input.tier === 'paid' ? 'paid' : 'free',
    auth_scheme: input.authScheme || 'bearer',
    api_key_encrypted: input.apiKeyEncrypted,
    api_key_mask: input.apiKeyMask,
    enabled: enabledBool,
    model_count: Math.max(0, Math.round(input.modelCount)),
    last_synced_at: input.lastSyncedAt,
    last_error: input.lastError,
    imported_models: Array.isArray(input.importedModels) ? input.importedModels : [],
    created_at: input.createdAt || new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { error } = await client
    .from('custom_providers')
    .upsert({ ...baseRow, status: statusVal }, { onConflict: 'id' });

  if (error) {
    const errCode = (error as { code?: string }).code || '';
    const errMsg = error.message || '';
    if (errCode === '42703' || errCode === 'PGRST204' || /status/i.test(errMsg)) {
      console.warn('[Supabase] custom_providers.status column missing yet, retrying without status:', errMsg);
      const retry = await client.from('custom_providers').upsert(baseRow, { onConflict: 'id' });
      if (retry.error) {
        console.error('[Supabase] upsertSupabaseCustomProvider retry error:', retry.error.code, retry.error.message);
        return false;
      }
      return true;
    }
    console.error('[Supabase] upsertSupabaseCustomProvider error:', errCode, errMsg);
    return false;
  }
  return true;
}

export async function deleteSupabaseCustomProvider(id: string): Promise<boolean> {
  const client = getSupabaseAdmin();
  if (!client || !id) return false;
  const { error } = await client.from('custom_providers').delete().eq('id', id);
  if (error) {
    console.error('[Supabase] deleteSupabaseCustomProvider error:', error.code, error.message);
    return false;
  }
  return true;
}
