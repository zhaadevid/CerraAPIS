import { createClient, type SupabaseClient } from '@supabase/supabase-js';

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

  if (!serviceRoleKey && anonKey && !warnedAnonOnly) {
    warnedAnonOnly = true;
    console.warn(
      '[Supabase] SUPABASE_SERVICE_ROLE_KEY belum diisi; menggunakan SUPABASE_ANON_KEY yang bisa ditolak oleh RLS.'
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

export const UNVERIFIED_FREE_TOKENS_LIMIT = 500_000;
export const VERIFIED_FREE_TOKENS_LIMIT = 1_000_000;
export const TELEGRAM_BONUS_TOKENS = 20_000_000;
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
}): Promise<{ alreadyVerified: boolean; wallet: SupabaseWalletRow | null }> {
  const client = getSupabaseAdmin();
  if (!client || !isStrictEmail(input.email)) {
    return { alreadyVerified: false, wallet: null };
  }

  const bundle = await getOrCreateSupabaseWalletByEmail(input.email);
  if (!bundle) {
    return { alreadyVerified: false, wallet: null };
  }

  if (bundle.wallet.telegram_verified || bundle.wallet.telegram_status === 'verified') {
    return { alreadyVerified: true, wallet: bundle.wallet };
  }

  const nowIso = new Date().toISOString();
  await client.from('telegram_verifications').upsert(
    {
      user_id: bundle.user.id,
      email: bundle.user.email,
      verify_token: input.verifyToken,
      status: 'pending',
      updated_at: nowIso,
    },
    { onConflict: 'email' }
  );

  const updatedWallet = await updateSupabaseWalletRow(bundle.user.id, {
    telegram_status: 'pending',
    telegram_verify_token: input.verifyToken,
  });

  return {
    alreadyVerified: false,
    wallet: updatedWallet ?? bundle.wallet,
  };
}

export async function completeSupabaseTelegramVerification(input: {
  verifyToken: string;
  telegramUserId: string;
  telegramUsername?: string | null;
}): Promise<
  | { status: 'verified'; email: string; wallet: SupabaseWalletRow }
  | { status: 'already_verified' }
  | { status: 'not_found' }
> {
  const client = getSupabaseAdmin();
  if (!client) return { status: 'not_found' };

  const cleanTgId = input.telegramUserId.trim();
  const cleanToken = input.verifyToken.trim();
  if (!cleanTgId) return { status: 'not_found' };

  // 1. Prevent same Telegram account from verifying more than once
  const { data: existingByTgId } = await client
    .from('telegram_verifications')
    .select('id, status')
    .eq('telegram_user_id', cleanTgId)
    .maybeSingle();

  if (existingByTgId && existingByTgId.status === 'verified') {
    return { status: 'already_verified' };
  }

  const { data: existingWalletByTgId } = await client
    .from('wallets')
    .select('id, telegram_verified, telegram_status')
    .eq('telegram_user_id', cleanTgId)
    .maybeSingle();

  if (
    existingWalletByTgId &&
    (existingWalletByTgId.telegram_verified || existingWalletByTgId.telegram_status === 'verified')
  ) {
    return { status: 'already_verified' };
  }

  if (!cleanToken) return { status: 'not_found' };

  // 2. Find target verification row by start token
  const { data: verRow } = await client
    .from('telegram_verifications')
    .select('*')
    .eq('verify_token', cleanToken)
    .maybeSingle();

  const { data: walletByToken } = await client
    .from('wallets')
    .select('*')
    .eq('telegram_verify_token', cleanToken)
    .maybeSingle();

  const targetUserId = (verRow?.user_id as string | undefined) || (walletByToken?.user_id as string | undefined);
  if (!targetUserId) {
    return { status: 'not_found' };
  }

  if (
    verRow?.status === 'verified' ||
    walletByToken?.telegram_verified ||
    walletByToken?.telegram_status === 'verified'
  ) {
    return { status: 'already_verified' };
  }

  const nowIso = new Date().toISOString();
  const resetIso = new Date(Date.now() + FREE_TOKEN_RESET_INTERVAL_MS).toISOString();

  // 3. Atomically lock verification row (only if not yet verified)
  if (verRow) {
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
      .select('*')
      .maybeSingle();

    if (lockErr || !lockedVer) {
      return { status: 'already_verified' };
    }
  }

  // 4. Atomically update wallet with 20M bonus tokens & 1M/12h free quota
  const { data: updatedWallet, error: walletErr } = await client
    .from('wallets')
    .update({
      telegram_verified: true,
      telegram_status: 'verified',
      telegram_user_id: cleanTgId,
      telegram_username: input.telegramUsername || null,
      telegram_verified_at: nowIso,
      bonus_tokens_remaining: TELEGRAM_BONUS_TOKENS,
      bonus_tokens_claimed: true,
      free_tokens_limit: VERIFIED_FREE_TOKENS_LIMIT,
      free_tokens_remaining: VERIFIED_FREE_TOKENS_LIMIT,
      free_tokens_reset_at: resetIso,
      updated_at: nowIso,
    })
    .eq('user_id', targetUserId)
    .eq('telegram_verified', false)
    .select('*')
    .maybeSingle();

  if (walletErr || !updatedWallet) {
    return { status: 'already_verified' };
  }

  return {
    status: 'verified',
    email: (verRow?.email as string) || '',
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
  return (data as SupabaseResetSlugRow | null) ?? null;
}

export async function consumeSupabaseResetSlug(
  slug: string
): Promise<SupabaseResetSlugRow | null> {
  const client = getSupabaseAdmin();
  if (!client || !isStrictResetSlug(slug)) return null;

  const nowIso = new Date().toISOString();
  const { data, error } = await client
    .from('password_reset_tokens')
    .update({ used: true, used_at: nowIso })
    .eq('slug', slug.trim())
    .eq('used', false)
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

  const errors = [usersRes.error, walletsRes.error].filter(Boolean);

  return {
    users: usersRes.rows,
    wallets: walletsRes.rows,
    deposits: Array.isArray(depositsRes.data) ? (depositsRes.data as SupabaseDepositRow[]) : [],
    usageLogs: Array.isArray(logsRes.data) ? (logsRes.data as SupabaseAdminUsageLogRow[]) : [],
    dbError: errors.length > 0 ? errors.join(' | ') : null,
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


