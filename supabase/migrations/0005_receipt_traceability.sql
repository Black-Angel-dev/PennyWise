-- 0005_receipt_traceability.sql
-- Additive only. Adds a reference ID and counterparty name so a receipt-scanned
-- transaction can actually be matched back against a bank statement later —
-- without these, "amount + date + category" alone isn't enough to tell two
-- similar transactions apart during reconciliation.
alter table public.expenses
  add column if not exists reference_id text,
  add column if not exists counterparty_name text;

alter table public.income
  add column if not exists reference_id text,
  add column if not exists counterparty_name text;

alter table public.receipts
  add column if not exists reference_id text,
  add column if not exists counterparty_name text;
