-- 0007_billing.sql
-- One row per user per calendar-month period. receipts_used counts AI scans
-- (not manual entries — those stay unlimited on every plan). rollover_credit
-- carries forward unused quota from the prior period if you downgrade or
-- renew before using it all, per the "don't lose what I paid/was allotted
-- for" ask — capped at one month's worth so it can't stack indefinitely.
create table if not exists public.usage_periods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  period_start date not null,
  receipts_used integer not null default 0,
  rollover_credit integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, period_start)
);
alter table public.usage_periods enable row level security;

create policy "Users manage their own usage"
  on public.usage_periods for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
