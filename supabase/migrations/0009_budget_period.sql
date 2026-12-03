-- 0009_budget_period.sql
-- Two real gaps closed: budgets required a category (no "everything I
-- spend" option), and "spent" was summed all-time even though the UI said
-- "monthly limit" — a budget never actually reset. category becomes
-- nullable (null = general/all-spending); period drives the actual reset.
alter table public.budgets alter column category drop not null;
alter table public.budgets add column if not exists period text not null default 'monthly'
  check (period in ('weekly', 'monthly', 'quarterly', 'yearly'));
-- Dropping the constraint (not the index directly) — the index is owned by
-- the constraint and gets dropped automatically along with it. Dropping the
-- index first, as an earlier version of this file did, fails because the
-- constraint still depends on it at that point.
alter table public.budgets drop constraint if exists budgets_user_id_category_key;
create unique index if not exists budgets_user_category_period_key
  on public.budgets (user_id, coalesce(category, ''), period);
