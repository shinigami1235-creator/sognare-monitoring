-- Sognare Monitoring: tables for the signed cleaning sheets and saved signatures.
-- Run once in the Sognare project's SQL editor, after supabase/logbook.sql.
-- Uses the Log Book's approved devices and roles (lb_devices, lb_is_member, lb_is_supervisor) and its lb_touch trigger.
-- Changes nothing in the Log Book's or Sales' own tables. Safe to run again.

create table if not exists public.ms_people (
  id text primary key,
  name text not null,
  role text not null check (role in ('staff', 'supervisor')),
  sig text not null,
  active boolean not null default true,
  client_updated_at timestamptz not null,
  synced_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);

create table if not exists public.ms_checks (
  id text primary key,
  sheet_id text not null,
  sheet_name text not null,
  day date not null,
  items jsonb not null,                       -- [{ id, name, done }]
  remarks text not null default '',
  staff jsonb not null,                       -- { name, sig, at }
  supervisor jsonb,                           -- { name, sig, at, note }, null until acknowledged
  client_updated_at timestamptz not null,
  synced_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);

create index if not exists ms_people_synced_at on public.ms_people (synced_at);
create index if not exists ms_checks_synced_at on public.ms_checks (synced_at);

-- A blocked change is not an error, since that would stall the device's sync. The server keeps its own row, and the
-- device pulls it back because the row's time differs from its own copy (hence the 1 ms).

-- Sheets: only a supervisor device acknowledges, only the version staff last signed, and an acknowledged sheet never changes.
create or replace function public.ms_checks_guard() returns trigger
language plpgsql set search_path = '' as $$
declare
  ack jsonb := new.supervisor;
  sent timestamptz := new.client_updated_at;
begin
  if tg_op = 'INSERT' then
    if ack is not null and not public.lb_is_supervisor() then
      new.supervisor := null;
      new.client_updated_at := sent - interval '1 millisecond';
    end if;
    return new;
  end if;
  if old.supervisor is not null then
    new := old;
  elsif ack is not null then
    if public.lb_is_supervisor() and new.staff ->> 'at' = old.staff ->> 'at' then
      new := old;
      new.supervisor := ack;
      new.client_updated_at := greatest(sent, old.client_updated_at);
    else
      new := old;
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists ms_checks_guard on public.ms_checks;
create trigger ms_checks_guard before insert or update on public.ms_checks for each row execute function public.ms_checks_guard();

-- Signatures: only a supervisor device adds or changes a supervisor's.
create or replace function public.ms_people_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if public.lb_is_supervisor() then return new; end if;
  if tg_op = 'UPDATE' and old.role = 'supervisor' then
    new := old;
  elsif new.role = 'supervisor' then
    new.role := 'staff';
    new.client_updated_at := new.client_updated_at - interval '1 millisecond';
  end if;
  return new;
end;
$$;
drop trigger if exists ms_people_guard on public.ms_people;
create trigger ms_people_guard before insert or update on public.ms_people for each row execute function public.ms_people_guard();

-- These run after the guards, since triggers fire in name order.
drop trigger if exists ms_people_touch on public.ms_people;
create trigger ms_people_touch before insert or update on public.ms_people for each row execute function public.lb_touch();
drop trigger if exists ms_checks_touch on public.ms_checks;
create trigger ms_checks_touch before insert or update on public.ms_checks for each row execute function public.lb_touch();

-- Only approved devices read or write, and no device can delete.
alter table public.ms_people enable row level security;
alter table public.ms_checks enable row level security;
drop policy if exists "approved devices use people" on public.ms_people;
create policy "approved devices use people" on public.ms_people for all to authenticated using ((select public.lb_is_member())) with check ((select public.lb_is_member()));
drop policy if exists "approved devices use checks" on public.ms_checks;
create policy "approved devices use checks" on public.ms_checks for all to authenticated using ((select public.lb_is_member())) with check ((select public.lb_is_member()));

revoke all on public.ms_people, public.ms_checks from anon, authenticated;
grant select, insert, update on public.ms_people, public.ms_checks to authenticated;
