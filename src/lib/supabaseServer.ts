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

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
  )?.trim();

  if (!url || !serviceKey || !url.startsWith('http')) {
    return null;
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
    throw new Error('Gagal membaca data pengguna dari database.', { cause: error });
  }
  return (data as SupabaseUserRow | null) ?? null;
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

  // Ensure matching wallet row exists atomically
  await client
    .from('wallets')
    .upsert(
      {
        user_id: user.id,
        updated_at: nowIso,
      },
      { onConflict: 'user_id', ignoreDuplicates: true }
    );

  return user;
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
