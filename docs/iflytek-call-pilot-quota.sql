-- Review before applying to an active project. Not applied by the preview.
create schema if not exists panda_iflytek_private;
create table if not exists panda_iflytek_private.pilot_budget (
  singleton boolean primary key default true check (singleton),
  used integer not null default 0 check (used between 0 and 36)
);
insert into panda_iflytek_private.pilot_budget(singleton) values(true) on conflict do nothing;
alter table panda_iflytek_private.pilot_budget enable row level security;
revoke all on schema panda_iflytek_private from public, anon, authenticated;
revoke all on panda_iflytek_private.pilot_budget from public, anon, authenticated;
grant usage on schema panda_iflytek_private to service_role;
grant select,update on panda_iflytek_private.pilot_budget to service_role;
create or replace function public.panda_iflytek_reserve_v1()
returns integer language sql security invoker set search_path='' as $$
  update panda_iflytek_private.pilot_budget set used=used+1
  where singleton and used<36 returning used;
$$;
revoke all on function public.panda_iflytek_reserve_v1() from public, anon, authenticated;
grant execute on function public.panda_iflytek_reserve_v1() to service_role;
