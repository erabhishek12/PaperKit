-- ============================================================================
-- PaperKit storage fix — run ONCE in Supabase → SQL Editor → New query.
-- Fixes Admin Panel image uploads failing with "Bucket not found / NoSuchBucket".
-- Idempotent: safe to re-run. Does NOT touch any other project's data.
-- ============================================================================

-- 1) Admin helper (created by schema.sql; re-created here so this file is standalone).
create table if not exists public.paperkit_admins (
  email text primary key,
  created_at timestamptz not null default now()
);
insert into public.paperkit_admins (email)
values ('abhishekyadav954698@gmail.com')
on conflict (email) do nothing;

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

-- 2) The public bucket used for poster / banner / toolbox images.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('paperkit', 'paperkit', true, 8388608,
        array['image/png','image/jpeg','image/webp','image/gif','image/svg+xml','image/avif'])
on conflict (id) do update
  set public = true,
      file_size_limit = 8388608,
      allowed_mime_types = excluded.allowed_mime_types;

-- 3) Storage policies: anyone can read; only PaperKit admins can write.
drop policy if exists paperkit_storage_read on storage.objects;
create policy paperkit_storage_read on storage.objects
  for select using (bucket_id = 'paperkit');

drop policy if exists paperkit_storage_insert on storage.objects;
create policy paperkit_storage_insert on storage.objects
  for insert with check (bucket_id = 'paperkit' and public.paperkit_is_admin());

drop policy if exists paperkit_storage_update on storage.objects;
create policy paperkit_storage_update on storage.objects
  for update using (bucket_id = 'paperkit' and public.paperkit_is_admin())
  with check (bucket_id = 'paperkit' and public.paperkit_is_admin());

drop policy if exists paperkit_storage_delete on storage.objects;
create policy paperkit_storage_delete on storage.objects
  for delete using (bucket_id = 'paperkit' and public.paperkit_is_admin());

-- 4) Let the authenticated + anon roles reach the bucket (RLS still applies).
grant usage on schema storage to anon, authenticated;
grant select on storage.objects to anon, authenticated;
grant insert, update, delete on storage.objects to authenticated;

-- Done. Retry the upload in the Admin Panel (signed in as the admin email).
-- You can also paste an image URL instead of uploading — both now work.
