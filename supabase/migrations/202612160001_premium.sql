create table if not exists public.vicfish_subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text not null,
  stripe_subscription_id text not null unique,
  status text not null,
  current_period_end timestamptz not null,
  last_event_created bigint not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.vicfish_subscriptions enable row level security;
revoke all on public.vicfish_subscriptions from public, anon, authenticated;
grant select on public.vicfish_subscriptions to authenticated;
grant all on public.vicfish_subscriptions to service_role;

drop policy if exists "Users can read their own VicFish subscription"
  on public.vicfish_subscriptions;
create policy "Users can read their own VicFish subscription"
  on public.vicfish_subscriptions
  for select
  to authenticated
  using (auth.uid() = user_id);

create table if not exists public.vicfish_premium_species (
  name text primary key,
  sci text not null,
  group_name text not null check (group_name in ('freshwater', 'estuary')),
  status text not null default 'check',
  locations text[] not null default '{}',
  methods text[] not null default '{}',
  baits text[] not null default '{}',
  tip text not null,
  rule text not null,
  source_url text not null
);

alter table public.vicfish_premium_species enable row level security;
revoke all on public.vicfish_premium_species from public, anon, authenticated;
grant select on public.vicfish_premium_species to service_role;

insert into public.vicfish_premium_species
  (name, sci, group_name, status, locations, methods, baits, tip, rule, source_url)
values
  (
    'Dwarf Galaxias', 'Galaxiella pusilla', 'freshwater', 'check',
    array['Victorian occurrence records (GBIF)'], array['Observation only'], array[]::text[],
    'A small native fish documented in Victorian occurrence records. Use this profile for identification and avoid disturbing wetland habitat.',
    'Conservation and fishing rules can vary. Check current Victorian Fisheries Authority guidance; do not target or handle without confirming it is lawful.',
    'https://www.gbif.org/species/2410591'
  ),
  (
    'Yarra Pygmy Perch', 'Nannoperca obscura', 'freshwater', 'check',
    array['Victorian occurrence records (GBIF)'], array['Observation only'], array[]::text[],
    'A small native perch documented in Victorian occurrence records. This profile is for identification; avoid disturbing vegetated freshwater habitat.',
    'Conservation and fishing rules can vary. Check current Victorian Fisheries Authority guidance; do not target or handle without confirming it is lawful.',
    'https://www.gbif.org/species/2380405'
  ),
  (
    'Barred Galaxias', 'Galaxias fuscus', 'freshwater', 'check',
    array['Victorian occurrence records (GBIF)'], array['Observation only'], array[]::text[],
    'A native galaxias documented in Victorian occurrence records. Treat this as an identification profile and avoid handling or disturbing stream habitat.',
    'Conservation and fishing rules can vary. Check current Victorian Fisheries Authority guidance; do not target or handle without confirming it is lawful.',
    'https://www.gbif.org/species/5214253'
  ),
  (
    'Australian Mudfish', 'Neochanna cleaveri', 'freshwater', 'check',
    array['Victorian occurrence records (GBIF)'], array['Observation only'], array[]::text[],
    'A native wetland fish documented in Victorian occurrence records. Use this profile for identification and take care not to disturb wetland habitat.',
    'Conservation and fishing rules can vary. Check current Victorian Fisheries Authority guidance; do not target or handle without confirming it is lawful.',
    'https://www.gbif.org/species/2410605'
  ),
  (
    'Tupong', 'Pseudaphritis urvillii', 'estuary', 'check',
    array['Victorian occurrence records (GBIF)'], array['Observation only'], array[]::text[],
    'A native fish with Victorian occurrence records, associated with estuarine and freshwater environments. This profile is for identification; check local rules before targeting.',
    'Check current Victorian Fisheries Authority guidance for this species and waterway before fishing or keeping a fish.',
    'https://www.gbif.org/species/2379890'
  )
on conflict (name) do update set
  sci = excluded.sci,
  group_name = excluded.group_name,
  status = excluded.status,
  locations = excluded.locations,
  methods = excluded.methods,
  baits = excluded.baits,
  tip = excluded.tip,
  rule = excluded.rule,
  source_url = excluded.source_url;

create table if not exists public.vicfish_stripe_events (
  event_id text primary key,
  created_at timestamptz not null default now()
);

alter table public.vicfish_stripe_events enable row level security;
revoke all on public.vicfish_stripe_events from public, anon, authenticated;
grant all on public.vicfish_stripe_events to service_role;

create or replace function public.apply_vicfish_stripe_event(
  p_event_id text,
  p_event_created bigint,
  p_user_id uuid,
  p_customer_id text,
  p_subscription_id text,
  p_status text,
  p_current_period_end timestamptz
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.vicfish_stripe_events (event_id)
  values (p_event_id)
  on conflict (event_id) do nothing;

  if not found then
    return;
  end if;

  insert into public.vicfish_subscriptions (
    user_id, stripe_customer_id, stripe_subscription_id, status,
    current_period_end, last_event_created, updated_at
  )
  values (
    p_user_id, p_customer_id, p_subscription_id, p_status,
    p_current_period_end, p_event_created, now()
  )
  on conflict (user_id) do update set
    stripe_customer_id = excluded.stripe_customer_id,
    stripe_subscription_id = excluded.stripe_subscription_id,
    status = excluded.status,
    current_period_end = excluded.current_period_end,
    last_event_created = excluded.last_event_created,
    updated_at = now()
  where public.vicfish_subscriptions.last_event_created <= excluded.last_event_created;
end;
$$;

revoke all on function public.apply_vicfish_stripe_event(text, bigint, uuid, text, text, text, timestamptz) from public, anon, authenticated;
grant execute on function public.apply_vicfish_stripe_event(text, bigint, uuid, text, text, text, timestamptz) to service_role;
