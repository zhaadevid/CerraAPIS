-- Cerra API Supabase PostgreSQL Schema
-- Run this script in Supabase Dashboard -> SQL Editor

create extension if not exists "pgcrypto";

-- 1. Users table (supports Clerk Auth user ID and password accounts)
create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  clerk_user_id text unique,
  name text not null,
  email text not null unique,
  password_salt text,
  password_hash text,
  avatar_url text,
  terms_accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_users_email on public.users (lower(email));
create index if not exists idx_users_clerk_id on public.users (clerk_user_id);

-- 2. Wallets table (IDR credits & token totals)
create table if not exists public.wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  balance_idr bigint not null default 0,
  total_spend_idr bigint not null default 0,
  total_requests integer not null default 0,
  total_output_tokens bigint not null default 0,
  tokens_remaining bigint not null default 0,
  updated_at timestamptz not null default now()
);

-- 3. Deposits / Top-up history
create table if not exists public.deposits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  reference text not null unique,
  method text not null,
  amount_idr bigint not null,
  promo_code text,
  status text not null check (status in ('pending', 'completed', 'failed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_deposits_user_created on public.deposits (user_id, created_at desc);

-- 4. API Keys (hashed secret only, never raw key after creation)
create table if not exists public.api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null,
  key_prefix text not null,
  key_last4 text not null,
  key_hash text not null unique,
  rate_limit_per_min integer,
  request_count integer not null default 0,
  revoked boolean not null default false,
  expires_at timestamptz,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_api_keys_user on public.api_keys (user_id, created_at desc);

-- 5. Cerra AI Conversations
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

create index if not exists idx_conversations_user_updated on public.conversations (user_id, updated_at desc);

-- 6. AI Memories
create table if not exists public.memories (
  id text primary key,
  user_id uuid not null references public.users(id) on delete cascade,
  text text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_memories_user_created on public.memories (user_id, created_at desc);

-- 7. Usage Logs (30-day spending chart & model analytics)
create table if not exists public.usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  model_id text not null,
  provider text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  total_tokens integer not null default 0,
  cost_idr integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_usage_logs_user_created on public.usage_logs (user_id, created_at desc);

-- Enable Row Level Security across all tables
alter table public.users enable row level security;
alter table public.wallets enable row level security;
alter table public.deposits enable row level security;
alter table public.api_keys enable row level security;
alter table public.conversations enable row level security;
alter table public.memories enable row level security;
alter table public.usage_logs enable row level security;

-- Note: Server-side Express routes use SUPABASE_SERVICE_ROLE_KEY which bypasses RLS safely.
-- Add authenticated JWT policies if exposing direct browser queries with anon key.
