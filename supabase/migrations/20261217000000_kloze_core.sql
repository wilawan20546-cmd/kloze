-- Kloze V6 core schema for Supabase (Postgres + Auth + Storage).
-- Run once in the Supabase SQL editor (or `supabase db push`). Safe to re-run: every statement is idempotent.
-- Design rules:
--   * every row belongs to exactly one user (user_id) and is only reachable through Row Level Security;
--   * `anon` (not signed in) has NO table access at all. The only anonymous door is get_public_proposal(slug);
--   * children reference parents with (user_id, id) composite keys, so a row can never point at another user's row;
--   * local records keep their original id in client_id, so migration can be repeated without creating duplicates.

-- ───────────────────────── helpers ─────────────────────────
create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

-- ───────────────────────── profiles ─────────────────────────
create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) <= 120),
  privacy      jsonb not null default '{"proposal_expiry_days":0,"hide_contact_on_public":false}'::jsonb
               check (jsonb_typeof(privacy) = 'object' and octet_length(privacy::text) <= 2000),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.agent_profiles (
  user_id      uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) <= 120),
  company      text check (company is null or char_length(company) <= 160),
  phone        text check (phone is null or char_length(phone) <= 40),
  line_id      text check (line_id is null or char_length(line_id) <= 120),
  public_email text check (public_email is null or char_length(public_email) <= 200),
  bio          text check (bio is null or char_length(bio) <= 2000),
  logo_path    text,
  avatar_path  text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (logo_path   is null or logo_path   like user_id::text || '/%'),
  check (avatar_path is null or avatar_path like user_id::text || '/%')
);

-- ───────────────────────── properties ─────────────────────────
create table if not exists public.properties (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id         text not null check (char_length(client_id) between 1 and 120),
  deal              text check (deal is null or deal in ('sale','rent')),
  ptype             text check (ptype is null or char_length(ptype) <= 40),
  name              text check (name is null or char_length(name) <= 300),
  status            text check (status is null or char_length(status) <= 40),
  data              jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 262144),
  client_updated_at bigint,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (user_id, client_id),
  unique (user_id, id)
);

create table if not exists public.property_images (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  property_id   uuid not null,
  storage_path  text not null check (storage_path like user_id::text || '/%' and char_length(storage_path) <= 400),
  sort_order    int not null default 0 check (sort_order between 0 and 200),
  content_type  text not null check (content_type in ('image/jpeg','image/png','image/webp')),
  bytes         int  check (bytes is null or bytes between 1 and 5242880),
  created_at    timestamptz not null default now(),
  unique (user_id, storage_path),
  foreign key (user_id, property_id) references public.properties (user_id, id) on delete cascade
);

-- ───────────────────────── customers ─────────────────────────
create table if not exists public.customers (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id   text not null check (char_length(client_id) between 1 and 120),
  name        text check (name is null or char_length(name) <= 200),
  stage       text check (stage is null or stage in ('new','contact','viewing','nego','won','hold')),
  follow_date date,
  data        jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 65536),
  client_updated_at bigint,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, client_id),
  unique (user_id, id)
);

create table if not exists public.customer_requirements (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  customer_id uuid not null,
  label       text not null default 'primary' check (char_length(label) <= 60),
  deal        text check (deal is null or deal in ('sale','rent')),
  ptype       text check (ptype is null or char_length(ptype) <= 40),
  budget_min  numeric check (budget_min is null or budget_min >= 0),
  budget_max  numeric check (budget_max is null or budget_max >= 0),
  location    text check (location is null or char_length(location) <= 300),
  bedrooms    int  check (bedrooms is null or bedrooms between 0 and 99),
  bathrooms   int  check (bathrooms is null or bathrooms between 0 and 99),
  extra       text check (extra is null or char_length(extra) <= 2000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (customer_id, label),
  foreign key (user_id, customer_id) references public.customers (user_id, id) on delete cascade
);

-- saved/dismissed matches. Matching itself is computed in the app; this table stores the agent's decisions.
create table if not exists public.property_matches (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  customer_id uuid not null,
  property_id uuid not null,
  score       numeric check (score is null or score between 0 and 100),
  reasons     jsonb not null default '[]'::jsonb check (jsonb_typeof(reasons) = 'array' and octet_length(reasons::text) <= 8000),
  status      text not null default 'suggested' check (status in ('suggested','saved','dismissed')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, customer_id, property_id),
  foreign key (user_id, customer_id) references public.customers  (user_id, id) on delete cascade,
  foreign key (user_id, property_id) references public.properties (user_id, id) on delete cascade
);

-- ───────────────────────── proposals ─────────────────────────
-- `data` = the builder state (private). `published_html` = the exact customer-facing HTML the app generates
-- (it never contains owner details, private notes, price history or data source).
create table if not exists public.proposals (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id      text not null check (char_length(client_id) between 1 and 120),
  title          text check (title is null or char_length(title) <= 300),
  customer_id    uuid,
  status         text not null default 'draft' check (status in ('draft','sent')),
  sent_at        timestamptz,
  data           jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 131072),
  is_published   boolean not null default false,
  share_slug     text unique check (share_slug is null or share_slug ~ '^[a-f0-9]{48}$'),
  published_html text check (published_html is null or char_length(published_html) <= 3000000),
  published_at   timestamptz,
  expires_at     timestamptz,
  client_updated_at bigint,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (user_id, client_id),
  unique (user_id, id),
  check (not is_published or (share_slug is not null and published_html is not null)),
  foreign key (user_id, customer_id) references public.customers (user_id, id) on delete set null (customer_id)
);

-- ───────────────────────── brand kit, settings ─────────────────────────
create table if not exists public.brand_kits (
  user_id    uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data       jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 20000),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_settings (
  user_id    uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data       jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 200000),
  updated_at timestamptz not null default now()
);

-- ───────────────────────── deals & commissions ─────────────────────────
create table if not exists public.deals (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  customer_id  uuid not null,
  property_id  uuid,
  stage        text not null default 'open' check (stage in ('open','won','lost')),
  deal_value   numeric check (deal_value is null or deal_value >= 0),
  closed_on    date,
  data         jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 20000),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (user_id, customer_id),
  unique (user_id, id),
  foreign key (user_id, customer_id) references public.customers  (user_id, id) on delete cascade,
  foreign key (user_id, property_id) references public.properties (user_id, id) on delete set null (property_id)
);

create table if not exists public.commissions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users(id) on delete cascade,
  deal_id       uuid not null,
  deal_value    numeric check (deal_value is null or deal_value >= 0),
  rate_percent  numeric check (rate_percent is null or rate_percent between 0 and 100),
  co_share_percent numeric check (co_share_percent is null or co_share_percent between 0 and 100),
  received      numeric check (received is null or received >= 0),
  received_on   date,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (deal_id),
  foreign key (user_id, deal_id) references public.deals (user_id, id) on delete cascade
);

-- ───────────────────────── activities, migration log ─────────────────────────
create table if not exists public.activities (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_key  text check (client_key is null or char_length(client_key) <= 200),
  entity_type text not null check (entity_type in ('property','customer','proposal','deal','account','migration')),
  entity_id   uuid,
  action      text not null check (char_length(action) <= 80),
  meta        jsonb not null default '{}'::jsonb check (jsonb_typeof(meta) = 'object' and octet_length(meta::text) <= 4000),
  occurred_at timestamptz not null default now(),
  unique (user_id, client_key)
);
create index if not exists activities_user_time on public.activities (user_id, occurred_at desc);

create table if not exists public.migration_runs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  source_digest text not null check (char_length(source_digest) <= 128),
  status      text not null default 'started' check (status in ('started','completed','failed','interrupted')),
  counts      jsonb not null default '{}'::jsonb check (octet_length(counts::text) <= 4000),
  verification jsonb check (verification is null or octet_length(verification::text) <= 8000),
  started_at  timestamptz not null default now(),
  finished_at timestamptz
);

-- updated_at triggers
do $$ declare t text; begin
  foreach t in array array['profiles','agent_profiles','properties','customers','customer_requirements','property_matches','proposals','brand_kits','user_settings','deals','commissions']
  loop
    execute format('drop trigger if exists trg_%1$s_updated on public.%1$s', t);
    execute format('create trigger trg_%1$s_updated before update on public.%1$s for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- indexes for the foreign keys
create index if not exists property_images_prop   on public.property_images (user_id, property_id, sort_order);
create index if not exists req_customer           on public.customer_requirements (user_id, customer_id);
create index if not exists matches_customer       on public.property_matches (user_id, customer_id);
create index if not exists proposals_user         on public.proposals (user_id, updated_at desc);
create index if not exists proposals_customer     on public.proposals (user_id, customer_id);
create index if not exists deals_property         on public.deals (user_id, property_id);

-- ───────────────────────── new-user bootstrap ─────────────────────────
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 120), ''))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ───────────────────────── Row Level Security ─────────────────────────
do $$ declare t text; begin
  foreach t in array array['profiles','agent_profiles','properties','property_images','customers','customer_requirements','property_matches','proposals','brand_kits','user_settings','deals','commissions','activities','migration_runs']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own rows" on public.%I', t);
  end loop;
end $$;

create policy "own rows" on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

do $$ declare t text; begin
  foreach t in array array['agent_profiles','properties','property_images','customers','customer_requirements','property_matches','proposals','brand_kits','user_settings','deals','commissions','activities','migration_runs']
  loop
    execute format('create policy "own rows" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- ───────────────────────── privileges (least privilege) ─────────────────────────
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select, insert, update, delete on
  public.profiles, public.agent_profiles, public.properties, public.property_images, public.customers,
  public.customer_requirements, public.property_matches, public.brand_kits, public.user_settings,
  public.deals, public.commissions, public.activities
  to authenticated;
grant select, insert, update on public.migration_runs to authenticated;   -- an audit trail: no delete
-- proposals: the publishing columns can only be changed through the functions below
grant select, delete on public.proposals to authenticated;
grant insert (id, user_id, client_id, title, customer_id, status, sent_at, data, client_updated_at, created_at) on public.proposals to authenticated;
grant update (title, customer_id, status, sent_at, data, client_updated_at) on public.proposals to authenticated;

-- ───────────────────────── online proposals ─────────────────────────
create or replace function public.publish_proposal(p_id uuid, p_html text, p_expiry_days int default 0)
returns table (share_slug text, published_at timestamptz, expires_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); v_slug text; v_exp timestamptz;
begin
  if uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if p_html is null or char_length(p_html) < 200 or char_length(p_html) > 3000000 then
    raise exception 'invalid proposal html' using errcode = '22023';
  end if;
  if p_expiry_days is null or p_expiry_days < 0 or p_expiry_days > 365 then
    raise exception 'invalid expiry' using errcode = '22023';
  end if;
  v_exp := case when p_expiry_days > 0 then now() + make_interval(days => p_expiry_days) else null end;
  v_slug := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');   -- 48 hex chars from 2 v4 uuids' random parts
  v_slug := left(v_slug, 48);
  return query
  update public.proposals p
     set is_published = true,
         share_slug = coalesce(p.share_slug, v_slug),
         published_html = p_html,
         published_at = now(),
         expires_at = v_exp
   where p.id = p_id and p.user_id = uid
  returning p.share_slug, p.published_at, p.expires_at;
  if not found then raise exception 'proposal not found' using errcode = 'P0002'; end if;
end $$;

create or replace function public.unpublish_proposal(p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); n int;
begin
  if uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  update public.proposals set is_published = false, published_html = null, published_at = null, expires_at = null
   where id = p_id and user_id = uid;
  get diagnostics n = row_count;
  return n = 1;
end $$;

-- The one anonymous door. Returns nothing unless the proposal is published and not expired.
create or replace function public.get_public_proposal(p_slug text)
returns table (title text, html text, published_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.title, p.published_html, p.published_at
    from public.proposals p
   where p.share_slug = p_slug
     and p_slug ~ '^[a-f0-9]{48}$'
     and p.is_published
     and (p.expires_at is null or p.expires_at > now())
   limit 1;
$$;

-- Account deletion. The app first removes the user's storage files through the Storage API
-- (Supabase forbids deleting storage rows from SQL), then calls this to remove the account and all rows.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  delete from auth.users where id = uid;
end $$;

revoke all on function public.publish_proposal(uuid, text, int)   from public, anon, authenticated;
revoke all on function public.unpublish_proposal(uuid)            from public, anon, authenticated;
revoke all on function public.get_public_proposal(text)           from public, anon, authenticated;
revoke all on function public.delete_my_account()                 from public, anon, authenticated;
revoke all on function public.handle_new_user()                   from public, anon, authenticated;
revoke all on function public.set_updated_at()                    from public, anon, authenticated;
grant execute on function public.publish_proposal(uuid, text, int) to authenticated;
grant execute on function public.unpublish_proposal(uuid)          to authenticated;
grant execute on function public.delete_my_account()               to authenticated;
grant execute on function public.get_public_proposal(text)         to anon, authenticated;

-- ───────────────────────── private storage ─────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('kloze-private', 'kloze-private', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "kloze own files read"   on storage.objects;
drop policy if exists "kloze own files write"  on storage.objects;
drop policy if exists "kloze own files update" on storage.objects;
drop policy if exists "kloze own files delete" on storage.objects;
create policy "kloze own files read"   on storage.objects for select to authenticated
  using (bucket_id = 'kloze-private' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "kloze own files write"  on storage.objects for insert to authenticated
  with check (bucket_id = 'kloze-private' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "kloze own files update" on storage.objects for update to authenticated
  using (bucket_id = 'kloze-private' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'kloze-private' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "kloze own files delete" on storage.objects for delete to authenticated
  using (bucket_id = 'kloze-private' and (storage.foldername(name))[1] = (select auth.uid())::text);
