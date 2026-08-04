-- NILA Report Builder — Supabase schema
-- Run this in the Supabase SQL Editor after creating your project.
-- Uses anon key + RLS only (no service role in the app).

-- ---------------------------------------------------------------------------
-- Admin whitelist (only listed users can use the app)
-- ---------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create policy "Users can read own admin row"
  on public.admin_users
  for select
  to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Reports
-- ---------------------------------------------------------------------------
-- report_type (persisted values; unconstrained text — no CHECK):
--   'cut-fill'       → Cut & Fill Pre-Analysis (6-slide). App normalizes to "pre_analysis".
--   'full_cut_fill'  → Full Cut & Fill (A4). App uses "full_cut_fill".
-- Do NOT persist "pre_analysis"; that name is application-facing only.
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  report_type text not null default 'cut-fill',
  status text not null default 'draft' check (status in ('draft', 'ready', 'exported', 'needs_review', 'final')),
  deadline_at timestamptz,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.reports
  drop constraint if exists reports_status_check;

alter table public.reports
  add constraint reports_status_check
  check (status in ('draft', 'ready', 'exported', 'needs_review', 'final'));

alter table public.reports
  add column if not exists deadline_at timestamptz;

create index if not exists reports_user_id_updated_at_idx
  on public.reports (user_id, updated_at desc);

alter table public.reports enable row level security;

-- ---------------------------------------------------------------------------
-- Report assets metadata (files live in Storage bucket report-assets)
-- ---------------------------------------------------------------------------
create table if not exists public.report_assets (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  field_key text not null,
  storage_path text not null,
  mime_type text,
  created_at timestamptz not null default now(),
  unique (report_id, field_key)
);

create index if not exists report_assets_report_id_idx
  on public.report_assets (report_id);

alter table public.report_assets enable row level security;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
  );
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists reports_set_updated_at on public.reports;
create trigger reports_set_updated_at
  before update on public.reports
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS — reports
-- ---------------------------------------------------------------------------
create policy "Admins select own reports"
  on public.reports
  for select
  to authenticated
  using (public.is_admin() and user_id = auth.uid());

create policy "Admins insert own reports"
  on public.reports
  for insert
  to authenticated
  with check (public.is_admin() and user_id = auth.uid());

create policy "Admins update own reports"
  on public.reports
  for update
  to authenticated
  using (public.is_admin() and user_id = auth.uid())
  with check (public.is_admin() and user_id = auth.uid());

create policy "Admins delete own reports"
  on public.reports
  for delete
  to authenticated
  using (public.is_admin() and user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- RLS — report_assets
-- ---------------------------------------------------------------------------
create policy "Admins select own report assets"
  on public.report_assets
  for select
  to authenticated
  using (public.is_admin() and user_id = auth.uid());

create policy "Admins insert own report assets"
  on public.report_assets
  for insert
  to authenticated
  with check (public.is_admin() and user_id = auth.uid());

create policy "Admins update own report assets"
  on public.report_assets
  for update
  to authenticated
  using (public.is_admin() and user_id = auth.uid())
  with check (public.is_admin() and user_id = auth.uid());

create policy "Admins delete own report assets"
  on public.report_assets
  for delete
  to authenticated
  using (public.is_admin() and user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Storage bucket: report-assets
-- Create the bucket in Dashboard → Storage → New bucket
--   Name: report-assets
--   Public: true (read via public URL for PDF export / preview)
--   File size limit: as needed (e.g. 5MB)
--
-- Then run the storage policies below.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('report-assets', 'report-assets', true)
on conflict (id) do update set public = excluded.public;

create policy "Admins can read report assets"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'report-assets'
    and public.is_admin()
  );

create policy "Admins can upload report assets"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'report-assets'
    and public.is_admin()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Admins can update own report assets"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'report-assets'
    and public.is_admin()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Admins can delete own report assets"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'report-assets'
    and public.is_admin()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Public read for PDF export (bucket is public; objects still require auth for upload)
create policy "Public read report asset files"
  on storage.objects
  for select
  to public
  using (bucket_id = 'report-assets');

-- ---------------------------------------------------------------------------
-- After first user signs up, add them as admin (replace email):
--
--   insert into public.admin_users (user_id, email)
--   select id, email from auth.users where email = 'admin@example.com';
--
-- ---------------------------------------------------------------------------
