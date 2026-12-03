-- 0004_receipt_outcome.sql
-- Additive only. Records whether the transaction on the receipt actually
-- succeeded — previously a failed/declined transfer had no way to be told
-- apart from a real one, so it was getting counted into totals as if the
-- money had actually moved.
alter table public.receipts
  add column if not exists outcome text check (outcome in ('successful', 'failed')) default 'successful';
