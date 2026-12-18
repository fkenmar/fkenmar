-- Apply once before enabling the release. RLS denies all direct player access.
begin;
create table if not exists public.goose_wallets (
 owner text primary key,
 revision integer not null check (revision > 0),
 data jsonb not null check (jsonb_typeof(data)='object' and (data->>'coins')::integer>=0),
 expires timestamptz
);
create table if not exists public.goose_activity (
 visit text not null,
 visitor text not null,
 day date not null,
 event text not null,
 screen text not null,
 channel text not null,
 first_seen timestamptz not null default now(),
 seen timestamptz not null,
 ended boolean not null default false,
 primary key (visit,event,day)
);
create index if not exists goose_activity_day on public.goose_activity(day);
alter table public.goose_wallets enable row level security;
alter table public.goose_activity enable row level security;
revoke all on public.goose_wallets,public.goose_activity from public,anon,authenticated;
grant select,insert,update,delete on public.goose_wallets,public.goose_activity to service_role;
-- Bounded retention even on a small project without pg_cron. Run at most
-- once per day when activity arrives, not once per socket heartbeat.
create schema if not exists goose_internal;
revoke all on schema goose_internal from public,anon,authenticated;
grant usage on schema goose_internal to service_role;
create table if not exists goose_internal.goose_cleanup (
 singleton boolean primary key default true check(singleton),
 last_run date not null
);
alter table goose_internal.goose_cleanup enable row level security;
revoke all on goose_internal.goose_cleanup from public,anon,authenticated;
grant select,insert,update on goose_internal.goose_cleanup to service_role;
create or replace function goose_internal.goose_prune() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if exists(select 1 from goose_internal.goose_cleanup where last_run>=current_date) then return null; end if;
 insert into goose_internal.goose_cleanup(last_run) values(current_date)
 on conflict(singleton) do update set last_run=current_date where goose_internal.goose_cleanup.last_run<current_date;
 if found then
  delete from public.goose_activity where day < current_date-31;
  delete from public.goose_wallets where expires < now();
 end if;
 return null;
end;
$$;
revoke execute on function goose_internal.goose_prune() from public,anon,authenticated;
drop trigger if exists goose_prune_old on public.goose_activity;
create trigger goose_prune_old after insert on public.goose_activity for each statement execute function goose_internal.goose_prune();
commit;
