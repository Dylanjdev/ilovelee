-- Featured directory listings and calendar events
-- Keep this migration local until the matching application changes are ready to deploy.
-- Run it once in Supabase Dashboard > SQL Editor before deploying the application.

begin;

alter table public.businesses
  add column if not exists is_featured boolean not null default false;

alter table public.events
  add column if not exists is_featured boolean not null default false;

alter table public.artisans
  add column if not exists is_featured boolean not null default false;

update public.businesses
set is_featured = false
where status <> 'approved'
  and is_featured = true;

update public.events
set is_featured = false
where (status <> 'approved' or not is_published)
  and is_featured = true;

update public.artisans
set is_featured = false
where status <> 'approved'
  and is_featured = true;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'businesses_only_approved_can_be_featured'
      and conrelid = 'public.businesses'::regclass
  ) then
    alter table public.businesses
      add constraint businesses_only_approved_can_be_featured check (
        status = 'approved' or not is_featured
      );
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'events_only_published_can_be_featured'
      and conrelid = 'public.events'::regclass
  ) then
    alter table public.events
      add constraint events_only_published_can_be_featured check (
        (status = 'approved' and is_published) or not is_featured
      );
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'artisans_only_approved_can_be_featured'
      and conrelid = 'public.artisans'::regclass
  ) then
    alter table public.artisans
      add constraint artisans_only_approved_can_be_featured check (
        status = 'approved' or not is_featured
      );
  end if;
end;
$$;

create index if not exists businesses_featured_name_idx
  on public.businesses (name)
  where status = 'approved' and is_featured = true;

create index if not exists events_featured_start_at_idx
  on public.events (start_at)
  where status = 'approved' and is_published = true and is_featured = true;

create index if not exists artisans_featured_name_idx
  on public.artisans (name)
  where status = 'approved' and is_featured = true;

create or replace function private.set_business_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();

  if new.status is distinct from old.status then
    if new.status in ('approved', 'rejected') then
      new.reviewed_at = now();
      new.reviewed_by = auth.uid();
    else
      new.reviewed_at = null;
      new.reviewed_by = null;
    end if;
  end if;

  if new.status <> 'approved' then
    new.is_featured = false;
  end if;

  return new;
end;
$$;

create or replace function private.set_calendar_event_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();

  if new.status is distinct from old.status then
    if new.status in ('approved', 'rejected') then
      new.reviewed_at = now();
      new.reviewed_by = auth.uid();
    else
      new.reviewed_at = null;
      new.reviewed_by = null;
    end if;
  end if;

  if new.status <> 'approved' then
    new.is_published = false;
  end if;

  if new.status <> 'approved' or not new.is_published then
    new.is_featured = false;
  end if;

  return new;
end;
$$;

create or replace function private.set_artisan_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();

  if new.status is distinct from old.status then
    if new.status in ('approved', 'rejected') then
      new.reviewed_at = now();
      new.reviewed_by = auth.uid();
    else
      new.reviewed_at = null;
      new.reviewed_by = null;
    end if;
  end if;

  if new.status <> 'approved' then
    new.is_featured = false;
  end if;

  return new;
end;
$$;

commit;
