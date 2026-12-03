-- PennyWise schema — run in Supabase SQL editor, or via `supabase db push`
-- Tables are scoped per-user with Row Level Security so each business only sees its own data.

create extension if not exists pgcrypto;

-- EXPENSES ------------------------------------------------------------
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  description text not null,
  amount numeric(12,2) not null,
  category text not null,
  date date not null default current_date,
  created_at timestamptz not null default now()
);
alter table public.expenses enable row level security;

create policy "Users manage their own expenses"
  on public.expenses for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- INCOME ---------------------------------------------------------------
create table if not exists public.income (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  description text not null,
  amount numeric(12,2) not null,
  category text not null,
  date date not null default current_date,
  created_at timestamptz not null default now()
);
alter table public.income enable row level security;

create policy "Users manage their own income"
  on public.income for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- BUDGETS ---------------------------------------------------------------
create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  category text not null,
  limit_amount numeric(12,2) not null,
  created_at timestamptz not null default now(),
  unique (user_id, category)
);
alter table public.budgets enable row level security;

create policy "Users manage their own budgets"
  on public.budgets for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- RECEIPTS ---------------------------------------------------------------
create table if not exists public.receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  image_url text not null,
  ocr_text text,
  guessed_amount numeric(12,2),
  guessed_category text,
  created_at timestamptz not null default now()
);
alter table public.receipts enable row level security;

create policy "Users manage their own receipts"
  on public.receipts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- STORAGE: receipts bucket -----------------------------------------------
insert into storage.buckets (id, name, public)
values ('receipts', 'receipts', true)
on conflict (id) do nothing;

create policy "Users upload their own receipts"
  on storage.objects for insert
  with check (bucket_id = 'receipts' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Users read their own receipts"
  on storage.objects for select
  using (bucket_id = 'receipts' and auth.uid()::text = (storage.foldername(name))[1]);

-- BANK SYNC (added: linked accounts + webhook-driven transaction sync) --------
create table if not exists public.linked_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  provider text not null default 'stitch',
  external_account_id text not null,
  institution_name text,
  status text not null default 'active',
  created_at timestamptz not null default now(),
  unique (provider, external_account_id)
);
alter table public.linked_accounts enable row level security;

create policy "Users manage their own linked accounts"
  on public.linked_accounts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Prevent duplicate inserts when a webhook retries, and tag bank-synced rows
-- so the UI can show "via bank sync" vs manual entry.
alter table public.expenses add column if not exists source text not null default 'manual';
alter table public.expenses add column if not exists external_id text;
alter table public.income add column if not exists source text not null default 'manual';
alter table public.income add column if not exists external_id text;

create unique index if not exists expenses_external_id_uniq on public.expenses (external_id) where external_id is not null;
create unique index if not exists income_external_id_uniq on public.income (external_id) where external_id is not null;

-- BRANDING: logo uploads ---------------------------------------------------
insert into storage.buckets (id, name, public)
values ('branding', 'branding', true)
on conflict (id) do nothing;

create policy "Users upload their own branding"
  on storage.objects for insert
  with check (bucket_id = 'branding' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "Anyone can view branding (public logos)"
  on storage.objects for select
  using (bucket_id = 'branding');

-- CUSTOM CATEGORIES ---------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  type text not null check (type in ('expense', 'income')),
  created_at timestamptz not null default now(),
  unique (user_id, name, type)
);
alter table public.categories enable row level security;

create policy "Users manage their own categories"
  on public.categories for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ASK PENNY MEMORY: persisted chat history --------------------------------
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role text not null check (role in ('user', 'penny')),
  content text not null,
  created_at timestamptz not null default now()
);
alter table public.chat_messages enable row level security;

create policy "Users manage their own chat history"
  on public.chat_messages for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
