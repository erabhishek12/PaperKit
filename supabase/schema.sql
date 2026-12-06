-- ============================================================================
-- PaperKit backend schema  (run ONCE in Supabase → SQL Editor → New query)
-- All tables are prefixed `paperkit_` so your OTHER project's data is untouched.
-- Safe to re-run: everything is idempotent.
-- ============================================================================

-- ---------- helper: is the current user a PaperKit admin? ----------
create table if not exists public.paperkit_admins (
  email text primary key,
  created_at timestamptz not null default now()
);

create or replace function public.paperkit_is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.paperkit_admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- Seed YOUR admin email (change/add more as needed).
insert into public.paperkit_admins (email)
values ('abhishekyadav954698@gmail.com')
on conflict (email) do nothing;

-- ---------- profiles ----------
create table if not exists public.paperkit_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  app text not null default 'paperkit',
  full_name text,
  profession text,
  phone text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- notifications ----------
create table if not exists public.paperkit_notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text,
  url text,
  audience text not null default 'all',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- posters (popup ads/announcements) ----------
create table if not exists public.paperkit_posters (
  id uuid primary key default gen_random_uuid(),
  title text,
  image_url text not null,
  button_text text,
  button_url text,
  closable boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- hero banners ----------
create table if not exists public.paperkit_banners (
  id uuid primary key default gen_random_uuid(),
  title text,
  subtitle text,
  image_url text,
  link_url text,
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- admin-managed toolbox ----------
create table if not exists public.paperkit_toolbox (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  icon_url text,
  link_url text not null,
  about text,
  sort integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- lightweight analytics events ----------
create table if not exists public.paperkit_events (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  meta jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Row-Level Security
-- ============================================================================
alter table public.paperkit_admins        enable row level security;
alter table public.paperkit_profiles      enable row level security;
alter table public.paperkit_notifications enable row level security;
alter table public.paperkit_posters       enable row level security;
alter table public.paperkit_banners       enable row level security;
alter table public.paperkit_toolbox       enable row level security;
alter table public.paperkit_events        enable row level security;

-- admins table: only admins can read/manage it.
drop policy if exists paperkit_admins_rw on public.paperkit_admins;
create policy paperkit_admins_rw on public.paperkit_admins
  for all using (public.paperkit_is_admin()) with check (public.paperkit_is_admin());

-- profiles: a user manages their own row; admins can read everyone.
drop policy if exists paperkit_profiles_select on public.paperkit_profiles;
create policy paperkit_profiles_select on public.paperkit_profiles
  for select using (id = auth.uid() or public.paperkit_is_admin());
drop policy if exists paperkit_profiles_insert on public.paperkit_profiles;
create policy paperkit_profiles_insert on public.paperkit_profiles
  for insert with check (id = auth.uid());
drop policy if exists paperkit_profiles_update on public.paperkit_profiles;
create policy paperkit_profiles_update on public.paperkit_profiles
  for update using (id = auth.uid() or public.paperkit_is_admin())
  with check (id = auth.uid() or public.paperkit_is_admin());

-- content tables: public reads ACTIVE rows; admins read/write everything.
-- (notifications, posters, banners, toolbox share the same pattern)
do $$
declare t text;
begin
  foreach t in array array['paperkit_notifications','paperkit_posters','paperkit_banners','paperkit_toolbox']
  loop
    execute format('drop policy if exists %I_read on public.%I;', t, t);
    execute format('create policy %I_read on public.%I for select using (active = true or public.paperkit_is_admin());', t, t);
    execute format('drop policy if exists %I_write on public.%I;', t, t);
    execute format('create policy %I_write on public.%I for all using (public.paperkit_is_admin()) with check (public.paperkit_is_admin());', t, t);
  end loop;
end $$;

-- events: anyone can insert; only admins read.
drop policy if exists paperkit_events_insert on public.paperkit_events;
create policy paperkit_events_insert on public.paperkit_events for insert with check (true);
drop policy if exists paperkit_events_read on public.paperkit_events;
create policy paperkit_events_read on public.paperkit_events for select using (public.paperkit_is_admin());

-- ============================================================================
-- Storage bucket for poster / banner / toolbox images (public read, admin write)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('paperkit', 'paperkit', true)
on conflict (id) do nothing;

drop policy if exists paperkit_storage_read on storage.objects;
create policy paperkit_storage_read on storage.objects
  for select using (bucket_id = 'paperkit');

drop policy if exists paperkit_storage_write on storage.objects;
create policy paperkit_storage_write on storage.objects
  for insert with check (bucket_id = 'paperkit' and public.paperkit_is_admin());

drop policy if exists paperkit_storage_update on storage.objects;
create policy paperkit_storage_update on storage.objects
  for update using (bucket_id = 'paperkit' and public.paperkit_is_admin());

drop policy if exists paperkit_storage_delete on storage.objects;
create policy paperkit_storage_delete on storage.objects
  for delete using (bucket_id = 'paperkit' and public.paperkit_is_admin());

-- ============================================================================
-- Done! Now:
--  1. Authentication → Providers → enable Google (add your OAuth client ID/secret).
--  2. Authentication → URL Configuration → add redirect URL: paperkit://auth-callback
--     (and your web origin if you host the web build).
--  3. Sign up in the app with abhishekyadav954698@gmail.com → you'll see the Admin Panel.
-- ============================================================================
