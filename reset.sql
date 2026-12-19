-- 본인 프로젝트의 SQL Editor에서만 실행. 결과를 안전하게 보관하세요.
begin;
delete from ow_private.sessions;
update ow_private.guard set pass=null,setup=gen_random_uuid()::text,retry=null,failures=0;
commit;
select setup as "새 설치키" from ow_private.guard;
