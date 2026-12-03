-- ASK PENNY: multiple conversations, like a normal chat app -----------------
-- Run this after 0001_init.sql. Adds a conversations table and links
-- existing chat_messages to it (any messages you already have get grouped
-- into one "Earlier conversation" thread so nothing is lost).

create table if not exists public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null default 'New chat',
  created_at timestamptz not null default now()
);
alter table public.chat_conversations enable row level security;

create policy "Users manage their own conversations"
  on public.chat_conversations for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

alter table public.chat_messages
  add column if not exists conversation_id uuid references public.chat_conversations(id) on delete cascade;

-- Backfill: give every existing user's un-grouped messages a home so old
-- history still shows up instead of silently disappearing.
do $$
declare
  u record;
  new_conv_id uuid;
begin
  for u in
    select distinct user_id from public.chat_messages where conversation_id is null
  loop
    insert into public.chat_conversations (user_id, title)
    values (u.user_id, 'Earlier conversation')
    returning id into new_conv_id;

    update public.chat_messages
    set conversation_id = new_conv_id
    where user_id = u.user_id and conversation_id is null;
  end loop;
end $$;
