create table if not exists public.skillsync_demo_v1 (
  owner_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  payload jsonb not null check (jsonb_typeof(payload)='object' and payload @> '{"version":1}' and octet_length(payload::text)<1000000),
  updated_at timestamptz not null default now()
);
alter table public.skillsync_demo_v1 enable row level security;
revoke all on table public.skillsync_demo_v1 from anon, public;
grant select,insert,update on table public.skillsync_demo_v1 to authenticated;
create policy skillsync_own_v1 on public.skillsync_demo_v1 for all to authenticated
using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
do $$
begin
 if exists (select 1 from pg_publication where pubname='supabase_realtime') and not exists (
 select 1 from pg_publication_tables where pubname='supabase_realtime' and tablename='skillsync_demo_v1' and schemaname='public') then
 alter publication supabase_realtime add table public.skillsync_demo_v1;
 end if;
end $$;
