begin;
-- Refuse installation on known personal Our Week databases.
do $check$
begin
 if to_regclass('public.schedules') is not null
   or to_regclass('public.schedule_pages') is not null
   or to_regclass('public.schedule_preferences') is not null then
   raise exception '기존 시간표 테이블이 있습니다. 빈 테스트 프로젝트에서 실행하세요.';
 end if;
end $check$;
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create schema if not exists ow_private;
revoke all on schema ow_private from public,anon,authenticated;
create table if not exists ow_private.guard(
 id int primary key check(id=1), setup text default gen_random_uuid()::text,
 pass text, failures int default 0, retry timestamptz);
insert into ow_private.guard(id) values(1) on conflict do nothing;
create table if not exists ow_private.sessions(
 ticket uuid primary key default gen_random_uuid(), expires timestamptz);
create table if not exists public.ow_board(
 id int primary key check(id=1), rev int not null default 0, doc jsonb);
insert into public.ow_board(id) values(1) on conflict do nothing;
alter table public.ow_board enable row level security;
revoke all on public.ow_board from public,anon,authenticated;
grant select on public.ow_board to anon;
drop policy if exists ow_read on public.ow_board;
create policy ow_read on public.ow_board for select to anon using(true);
do $$ begin
 if exists(select from pg_publication where pubname='supabase_realtime') and
 not exists(select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='ow_board')
 then alter publication supabase_realtime add table public.ow_board; end if;
end $$;

create or replace function public.ow_action(op text, secret text default '', replacement text default '', session_id uuid default null, expected int default null, payload jsonb default null)
returns jsonb language plpgsql security definer set search_path=pg_catalog,extensions as $$
declare g ow_private.guard; t uuid; r int;
begin
 select * into strict g from ow_private.guard where id=1 for update;
 if op='logout' then
   delete from ow_private.sessions where ticket=session_id;
   return '{}';
 elsif op in ('login','setup','change') then
   if g.retry>now() then return '{"error":"잠시 후 다시 시도하세요."}'; end if;
   if not coalesce(case when op='setup' then g.setup=secret
     else g.pass=crypt(secret,g.pass) end,false) then
     update ow_private.guard set failures=least(10,failures+1),
       retry=now()+case when failures>=4 then make_interval(secs=>least(600,5*2^(failures-4))) else interval '0' end;
     return '{"error":"비밀번호 또는 설치키를 확인하세요."}';
   end if;
   if op in ('setup','change') then
     if coalesce(length(replacement),0)<8 or octet_length(replacement)>72 then return '{"error":"8자 이상 72바이트 이내로 입력하세요."}'; end if;
     update ow_private.guard set setup=null,pass=crypt(replacement,gen_salt('bf',10));
     delete from ow_private.sessions;
   end if;
   update ow_private.guard set failures=0,retry=null;
   delete from ow_private.sessions where expires<=now();
   insert into ow_private.sessions(expires) values(now()+interval '10 minutes') returning ticket into t;
   if op<>'setup' or exists(select from public.ow_board where doc is not null) then return jsonb_build_object('token',t); end if;
 elsif op in ('save','touch') then
   update ow_private.sessions set expires=now()+interval '10 minutes' where ticket=session_id and expires>now();
   if not found then return '{"error":"관리자 인증이 만료됐습니다."}'; end if;
   if op='touch' then return '{}'; end if;
 else raise exception 'invalid action'; end if;
 if payload is null or (payload->>'format') is distinct from 'ourweek/2' or jsonb_typeof(payload->'events') is distinct from 'array'
   or coalesce(jsonb_array_length(payload->'members'),0)<1 or coalesce(jsonb_array_length(payload->'pages'),0)<1 then raise exception 'invalid data'; end if;
 update public.ow_board set rev=rev+1,doc=payload where id=1 and rev=expected returning rev into r;
 if not found then raise exception '다른 기기에서 변경했습니다. 다시 열어 주세요.'; end if;
 return jsonb_build_object('rev',r,'token',t);
end $$;
revoke all on function public.ow_action(text,text,text,uuid,int,jsonb) from public,authenticated;
grant execute on function public.ow_action(text,text,text,uuid,int,jsonb) to anon;
commit;
select coalesce(setup,'이미 설치됨') as "최초 설정키 (공유 금지)" from ow_private.guard;
