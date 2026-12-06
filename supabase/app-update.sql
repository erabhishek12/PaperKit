-- ============================================================================
-- PaperKit in-app update config  (run ONCE in Supabase → SQL Editor → New query)
-- Lets the admin publish app updates entirely from the Admin Panel.
-- Idempotent — safe to re-run.
-- ============================================================================

create table if not exists public.paperkit_app_update (
  id uuid primary key default gen_random_uuid(),
  version text not null,
  version_code integer not null default 0,
  apk_url text not null,
  sha256 text,
  size bigint,
  notes text,
  mandatory boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.paperkit_app_update enable row level security;

-- Anyone can read the active update config; only PaperKit admins can write.
drop policy if exists paperkit_app_update_read on public.paperkit_app_update;
create policy paperkit_app_update_read on public.paperkit_app_update
  for select using (active = true or public.paperkit_is_admin());

drop policy if exists paperkit_app_update_write on public.paperkit_app_update;
create policy paperkit_app_update_write on public.paperkit_app_update
  for all using (public.paperkit_is_admin()) with check (public.paperkit_is_admin());

-- Done. Now open Admin Panel → "App Update" tab to publish a release.
