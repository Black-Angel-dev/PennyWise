-- 0002_receipts_ai.sql
-- Additive only — safe to run even if 0001_init.sql already ran in production.
-- Adds the two fields the new AI-vision receipt reader needs that the old
-- OCR+regex version never had: which table the guess actually got posted to
-- (income vs expense — the old pipeline only ever wrote to expenses), and a
-- short human-readable description pulled from the receipt itself.

alter table public.receipts
  add column if not exists guessed_type text check (guessed_type in ('income', 'expense')),
  add column if not exists guessed_description text;
