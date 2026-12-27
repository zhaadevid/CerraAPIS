-- Cerra API Supabase PostgreSQL Schema (FULL, LATEST & IDEMPOTENT)
-- Jalankan SELURUH script ini sekaligus dari baris pertama sampai terakhir
-- di Supabase Dashboard -> SQL Editor (aman untuk database baru maupun lama).

create extension if not exists "pgcrypto";

-- Helper trigger function untuk memperbarui kolom updated_at otomatis
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Users table (akun email + password scrypt, dukungan Google/Clerk, preferensi, & moderasi ban)
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  clerk_user_id text unique,
  name text not null,
  email text not null unique,
  username text,
  language text not null default 'id',
  theme text not null default 'light',
  password_salt text,
  password_hash text,
  avatar_url text,
  terms_accepted_at timestamptz,
  banned boolean not null default false,
  ban_reason text,
  banned_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.users
  add column if not exists username text,
  add column if not exists language text not null default 'id',
  add column if not exists theme text not null default 'light',
  add column if not exists banned boolean not null default false,
  add column if not exists ban_reason text,
  add column if not exists banned_until timestamptz;

create index if not exists idx_users_email on public.users (lower(email));
create index if not exists idx_users_clerk_id on public.users (clerk_user_id);
create index if not exists idx_users_banned on public.users (banned) where banned = true;

-- 2. Password reset tokens (slug 20 karakter, sekali pakai, tanpa batas waktu)
create table if not exists public.password_reset_tokens (
  slug text primary key,
  user_id uuid references public.users(id) on delete cascade,
  email text not null,
  used boolean not null default false,
  created_at timestamptz not null default now(),
  used_at timestamptz,
  constraint chk_reset_slug_format check (slug ~ '^[A-Za-z0-9_-]{20}$')
);

create index if not exists idx_password_reset_email on public.password_reset_tokens (lower(email));

-- 3. Wallets table (saldo Rupiah, kuota token gratis 12 jam, & bonus token Telegram)
create table if not exists public.wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  balance_idr bigint not null default 0 check (balance_idr >= 0),
  total_spend_idr bigint not null default 0 check (total_spend_idr >= 0),
  total_requests integer not null default 0 check (total_requests >= 0),
  total_output_tokens bigint not null default 0 check (total_output_tokens >= 0),
  tokens_remaining bigint not null default 0 check (tokens_remaining >= 0),
  free_tokens_limit bigint not null default 500000 check (free_tokens_limit >= 0),
  free_tokens_remaining bigint not null default 500000 check (free_tokens_remaining >= 0),
  free_tokens_reset_at timestamptz not null default (now() + interval '12 hours'),
  bonus_tokens_remaining bigint not null default 0 check (bonus_tokens_remaining >= 0),
  bonus_tokens_claimed boolean not null default false,
  telegram_verified boolean not null default false,
  telegram_status text not null default 'unverified' check (telegram_status in ('unverified', 'pending', 'verified')),
  telegram_user_id text unique,
  telegram_username text,
  telegram_verify_token text unique,
  telegram_verified_at timestamptz,
  updated_at timestamptz not null default now()
);

-- Migrasi aman untuk tabel wallets yang sudah ada sebelumnya
alter table public.wallets
  add column if not exists free_tokens_limit bigint not null default 500000,
  add column if not exists free_tokens_remaining bigint not null default 500000,
  add column if not exists free_tokens_reset_at timestamptz not null default (now() + interval '12 hours'),
  add column if not exists bonus_tokens_remaining bigint not null default 0,
  add column if not exists bonus_tokens_claimed boolean not null default false,
  add column if not exists telegram_verified boolean not null default false,
  add column if not exists telegram_status text not null default 'unverified',
  add column if not exists telegram_user_id text,
  add column if not exists telegram_username text,
  add column if not exists telegram_verify_token text,
  add column if not exists telegram_verified_at timestamptz;

create unique index if not exists idx_wallets_telegram_user_id on public.wallets (telegram_user_id) where telegram_user_id is not null;
create unique index if not exists idx_wallets_telegram_verify_token on public.wallets (telegram_verify_token) where telegram_verify_token is not null;

-- 3b. Telegram Verifications table (anti double-claim 1 akun Cerra = 1 akun Telegram)
create table if not exists public.telegram_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.users(id) on delete cascade,
  email text not null unique,
  telegram_user_id text unique,
  telegram_username text,
  verify_token text unique,
  status text not null default 'unverified' check (status in ('unverified', 'pending', 'verified')),
  bonus_tokens_granted bigint not null default 0 check (bonus_tokens_granted >= 0),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_tg_verifications_email on public.telegram_verifications (lower(email));
create unique index if not exists idx_tg_verifications_tg_user on public.telegram_verifications (telegram_user_id) where telegram_user_id is not null;
create unique index if not exists idx_tg_verifications_token on public.telegram_verifications (verify_token) where verify_token is not null;

-- 4. Deposits / Riwayat Top-up QRIS
create table if not exists public.deposits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  reference text not null unique,
  method text not null,
  amount_idr bigint not null check (amount_idr > 0),
  promo_code text,
  status text not null check (status in ('pending', 'completed', 'failed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_deposits_user_created on public.deposits (user_id, created_at desc);

-- 5. Promo Codes (kode promo terverifikasi di server & dapat dikelola Admin)
create table if not exists public.promo_codes (
  code text primary key,
  promo_type text not null check (promo_type in ('percent', 'fixed')),
  value integer not null check (value > 0),
  min_amount bigint not null default 0 check (min_amount >= 0),
  max_discount bigint,
  label text not null,
  active boolean not null default true,
  expires_at timestamptz,
  max_uses integer check (max_uses is null or max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.promo_codes
  add column if not exists expires_at timestamptz,
  add column if not exists max_uses integer,
  add column if not exists used_count integer not null default 0,
  add column if not exists created_by text,
  add column if not exists updated_at timestamptz not null default now();

-- 6. API Keys (hanya menyimpan hash SHA-256 kunci, bukan raw secret)
create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null,
  key_prefix text not null,
  key_last4 text not null,
  key_hash text not null unique,
  rate_limit_per_min integer,
  request_count integer not null default 0 check (request_count >= 0),
  revoked boolean not null default false,
  expires_at timestamptz,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.api_keys
  add column if not exists rate_limit_per_min integer,
  add column if not exists expires_at timestamptz,
  add column if not exists last_used_at timestamptz;

create index if not exists idx_api_keys_user on public.api_keys (user_id, created_at desc);
create index if not exists idx_api_keys_active on public.api_keys (revoked, expires_at);

-- 7. Cerra AI Conversations (termasuk sumber & trace pencarian web otomatis di messages jsonb)
create table if not exists public.conversations (
  id text primary key,
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  mode text not null default 'balanced',
  selected_model text,
  focus_model text,
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.conversations
  add column if not exists selected_model text,
  add column if not exists focus_model text,
  add column if not exists messages jsonb not null default '[]'::jsonb;

create index if not exists idx_conversations_user_updated on public.conversations (user_id, updated_at desc);

-- 8. AI Memories
create table if not exists public.memories (
  id text primary key,
  user_id uuid not null references public.users(id) on delete cascade,
  text text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_memories_user_created on public.memories (user_id, created_at desc);

-- 9. Usage Logs (grafik pengeluaran 30 hari & analitik model)
create table if not exists public.usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  model_id text not null,
  provider text not null,
  input_tokens integer not null default 0 check (input_tokens >= 0),
  output_tokens integer not null default 0 check (output_tokens >= 0),
  total_tokens integer not null default 0 check (total_tokens >= 0),
  cost_idr integer not null default 0 check (cost_idr >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_usage_logs_user_created on public.usage_logs (user_id, created_at desc);
create index if not exists idx_usage_logs_model_created on public.usage_logs (model_id, created_at desc);

-- 10. Custom Providers (provider AI kustom dari Admin Dashboard + pemantauan kesehatan 2 detik)
create table if not exists public.custom_providers (
  id text primary key,
  name text not null,
  base_url text not null,
  tier text not null check (tier in ('paid', 'free')),
  auth_scheme text not null default 'bearer',
  api_key_encrypted text not null,
  api_key_mask text not null,
  enabled boolean not null default true,
  status text not null default 'active' check (status in ('active', 'nonactive')),
  model_count integer not null default 0 check (model_count >= 0),
  last_synced_at timestamptz,
  last_error text,
  health_status text not null default 'unknown' check (health_status in ('unknown', 'healthy', 'maintenance', 'error')),
  health_latency_ms integer,
  health_checked_at timestamptz,
  health_error text,
  imported_models jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.custom_providers
  add column if not exists status text not null default 'active',
  add column if not exists health_status text not null default 'unknown',
  add column if not exists health_latency_ms integer,
  add column if not exists health_checked_at timestamptz,
  add column if not exists health_error text;

update public.custom_providers
  set status = case when enabled then 'active' else 'nonactive' end
  where status is null or status not in ('active', 'nonactive');

-- Sinkronkan jumlah model dengan panjang array imported_models & buang model terblokir (iceman / gpt-6-luna)
update public.custom_providers
  set
    imported_models = coalesce(
      (
        select jsonb_agg(elem)
        from jsonb_array_elements(
          case
            when jsonb_typeof(imported_models) = 'array' then imported_models
            else '[]'::jsonb
          end
        ) as elem
        where
          lower(coalesce(elem->>'id', '') || ' ' || coalesce(elem->>'name', '')) not like '%iceman%'
          and lower(coalesce(elem->>'id', '') || ' ' || coalesce(elem->>'name', '')) not like '%gpt-6-luna%'
          and lower(coalesce(elem->>'id', '') || ' ' || coalesce(elem->>'name', '')) not like '%gpt 6 luna%'
          and lower(coalesce(elem->>'id', '') || ' ' || coalesce(elem->>'name', '')) not like '%gpt6-luna%'
          and (
            case
              when elem->>'tier' = 'paid' then 'paid'
              else 'free'
            end
          ) = tier
      ),
      '[]'::jsonb
    ),
    updated_at = now()
  where jsonb_typeof(imported_models) = 'array';

update public.custom_providers
  set model_count = case
    when jsonb_typeof(imported_models) = 'array' then jsonb_array_length(imported_models)
    else 0
  end;

create index if not exists idx_custom_providers_created on public.custom_providers (created_at desc);
create index if not exists idx_custom_providers_tier_status on public.custom_providers (tier, status);

-- 11. Token Gifts Audit Table (riwayat gift token dari Admin Dashboard)
create table if not exists public.token_gifts (
  id text primary key,
  mode text not null check (mode in ('single', 'all')),
  recipient_email text,
  recipient_count integer not null default 0 check (recipient_count >= 0),
  amount_per_user bigint not null check (amount_per_user > 0),
  total_gifted bigint not null default 0 check (total_gifted >= 0),
  note text,
  created_by text,
  created_at timestamptz not null default now()
);

create index if not exists idx_token_gifts_created on public.token_gifts (created_at desc);

-- Auto-update trigger updated_at pada tabel yang memiliki kolom updated_at
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'users',
    'wallets',
    'telegram_verifications',
    'promo_codes',
    'conversations',
    'custom_providers'
  ]
  loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I', tbl, tbl);
    execute format(
      'create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      tbl,
      tbl
    );
  end loop;
end $$;

-- Aktifkan Row Level Security (RLS) pada seluruh tabel
alter table public.users enable row level security;
alter table public.password_reset_tokens enable row level security;
alter table public.wallets enable row level security;
alter table public.telegram_verifications enable row level security;
alter table public.deposits enable row level security;
alter table public.promo_codes enable row level security;
alter table public.api_keys enable row level security;
alter table public.conversations enable row level security;
alter table public.memories enable row level security;
alter table public.usage_logs enable row level security;
alter table public.custom_providers enable row level security;
alter table public.token_gifts enable row level security;

-- Kunci akses langsung dari browser (anon / authenticated) agar semua mutasi & query sensitif
-- hanya diproses melalui backend Express dengan SUPABASE_SERVICE_ROLE_KEY yang terparameterisasi.
revoke all on table public.users from anon, authenticated;
revoke all on table public.password_reset_tokens from anon, authenticated;
revoke all on table public.wallets from anon, authenticated;
revoke all on table public.telegram_verifications from anon, authenticated;
revoke all on table public.deposits from anon, authenticated;
revoke all on table public.promo_codes from anon, authenticated;
revoke all on table public.api_keys from anon, authenticated;
revoke all on table public.conversations from anon, authenticated;
revoke all on table public.memories from anon, authenticated;
revoke all on table public.usage_logs from anon, authenticated;
revoke all on table public.custom_providers from anon, authenticated;
revoke all on table public.token_gifts from anon, authenticated;

-- Pastikan role server (service_role) selalu memiliki akses penuh ke seluruh tabel meski RLS aktif
grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;

-- Muat ulang schema cache PostgREST Supabase agar kolom baru langsung aktif
notify pgrst, 'reload schema';
