-- 0006_contacts.sql
-- Vendor/customer directory. Kept simple on purpose: a contact is matched
-- to transactions by name (the same counterparty_name already saved on
-- expenses/income from receipt scans), not by a foreign key on every
-- transaction row — that way every receipt you've already scanned shows up
-- under the right contact automatically, with no backfill needed, and you
-- can add a contact's phone/notes before they've ever had a transaction.
create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  name text not null,
  phone text,
  email text,
  notes text,
  created_at timestamptz not null default now(),
  unique (user_id, name)
);
alter table public.contacts enable row level security;

create policy "Users manage their own contacts"
  on public.contacts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
