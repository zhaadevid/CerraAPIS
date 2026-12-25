import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedAdmin: SupabaseClient | null = null;
let cachedKey = '';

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

export async function findSupabaseUserByEmail(
  email: string
): Promise<SupabaseUserRow | null> {
  const client = getSupabaseAdmin();
  if (!client) return null;

  const { data, error } = await client
    .from('users')
    .select('*')
    .eq('email', email.toLowerCase())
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
  if (!client) return null;

  const normalizedEmail = input.email.trim().toLowerCase();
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
    name: input.name.trim(),
    updated_at: nowIso,
  };
  if (input.clerkUserId !== undefined) payload.clerk_user_id = input.clerkUserId;
  if (input.passwordSalt !== undefined) payload.password_salt = input.passwordSalt;
  if (input.passwordHash !== undefined) payload.password_hash = input.passwordHash;
  if (input.avatarUrl !== undefined) payload.avatar_url = input.avatarUrl;
  if (input.termsAcceptedAt !== undefined) payload.terms_accepted_at = input.termsAcceptedAt;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = client as any;
  const { data, error } = await db
    .from('users')
    .upsert(payload, { onConflict: 'email' })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error('Gagal menyimpan akun ke database.', { cause: error });
  }

  const user = data as SupabaseUserRow;

  // Ensure matching wallet row exists atomically
  await db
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
