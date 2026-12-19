import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
const pg = new PGlite();
const bootstrap = `
create role anon;
create role authenticated;
create schema auth;
create table auth.users (
  id uuid primary key, email text, email_confirmed_at timestamptz, phone_confirmed_at timestamptz,
  is_anonymous boolean not null default false, banned_until timestamptz, deleted_at timestamptz
);
create function auth.uid() returns uuid language sql stable
as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth to authenticated, anon;
insert into auth.users (id,email,email_confirmed_at,is_anonymous) values
 ('00000000-0000-4000-8000-000000000001','alice@example.invalid',now(),false),
 ('00000000-0000-4000-8000-000000000002','bob@example.invalid',now(),false),
 ('00000000-0000-4000-8000-000000000003','cara@example.invalid',now(),false),
 ('00000000-0000-4000-8000-000000000004','unconfirmed@example.invalid',null,false),
 ('00000000-0000-4000-8000-000000000005',null,null,true);
`;
await pg.exec(bootstrap);
const migration = (await readdir('supabase/migrations'))[0];
await pg.exec(await readFile('supabase/migrations/'+migration,'utf8'));
await pg.exec("insert into community_private.public_post_refs values ('public-article')");
const q = async (sql, v=[]) => (await pg.query(sql,v)).rows;
const me=async (i=null,role='authenticated')=>{
 await pg.exec('reset role');
 await q('select set_config($1,$2,false)',['request.jwt.claim.sub',i ? '00000000-0000-4000-8000-00000000000'+i : '']);
 await pg.exec('set role '+role);
};
const fail=(sql,p,code)=>assert.rejects(q(sql,p),e=>e.code===code);
const action=async (a,p)=>(await q('select public.community_relationship($1,$2) as id',[a,p]))[0].id;
const save=async name=>(await q('select public.community_save_profile($1) as id',[name]))[0].id;
const send=(peer,body=null,ref=null)=>q('select public.community_send_message($1,$2,$3)',[peer,body,ref]);
await me(null,'anon');
await fail('select * from public.community_profiles',[],'42501');
await fail('select public.community_my_profile()',[],'42501');
for(const n of [4,5]){
 await me(n);
 await assert.rejects(save('No access'), e=>e.code==='42501');
 await fail("insert into public.community_settings (settings) values ('{}')",[],'42501');
}
await me(1);
const alice=await save('Alice');
assert.equal((await q('select public.community_my_profile() as id'))[0].id,alice);
await q("insert into public.community_settings (settings) values ('{\"theme\":\"dark\"}')");
await q("insert into public.community_scores (game_key,score) values ('test',100)");
await q("insert into public.community_achievements (achievement_key) values ('first')");
await me(2);
const bob=await save('Bob');
for(const t of ['settings','scores','achievements']) assert.equal((await q('select * from public.community_'+t)).length,0);
await me(3);
const cara=await save('Cara');
assert.deepEqual(Object.keys((await q('select * from public.community_profiles limit 1'))[0]).sort(),['display_name','id']);
await me(1);
await assert.rejects(send(bob,'not friends'),e=>e.code==='42501');
const rel=await action('request',bob);
await assert.rejects(action('accept',bob),e=>e.code==='42501');
await assert.rejects(send(bob,'pending'),e=>e.code==='42501');
await me(3);
assert.equal((await q('select * from public.community_relationships')).length,0);
await me(2);
assert.equal(await action('accept',alice),rel);
await send(alice,'Hello friends');
await assert.rejects(send(alice,null,'unknown-article'),e=>e.code==='22023');
await send(alice,null,'public-article');
await me(1);
assert.equal((await q('select * from public.community_messages')).length,2);
await fail("update public.community_scores set user_id = '00000000-0000-4000-8000-000000000002'",[],'42501');
await fail("insert into public.community_messages (relationship_id,sender,body) values ($1,$2,'no')",[rel,bob],'42501');
await me(3);
assert.equal((await q('select * from public.community_messages')).length,0);
await me(1);
await action('block',bob);
assert.equal((await q('select * from public.community_messages')).length,0);
assert.equal((await q('select * from public.community_blocks')).length,1);
assert.equal((await q('select * from public.community_profiles where id=$1',[bob])).length,0);
await me(2);
assert.equal((await q('select * from public.community_blocks')).length,0);
assert.equal((await q('select * from public.community_messages')).length,0);
await assert.rejects(action('request',alice),e=>e.code==='42501');
await assert.rejects(send(alice,'blocked'),e=>e.code==='42501');
await me(1);
await action('unblock',bob);
const rel2=await action('request',bob);
assert.notEqual(rel2,rel);
await me(2);
assert.equal(await action('accept',alice),rel2);
assert.equal((await q('select * from public.community_messages')).length,0);
await send(alice,'new thread');
await me(1);
assert.equal((await q('select body from public.community_messages'))[0].body,'new thread');
await pg.exec('reset role');
await q('update auth.users set banned_until=now()+interval $1 where id=$2'.replace('interval $1','$1::interval'),['1 hour','00000000-0000-4000-8000-000000000001']);
await me(1);
assert.equal((await q('select public.community_my_profile() as id'))[0].id,null);
assert.equal((await q('select * from public.community_settings')).length,0);
assert.equal((await q('select * from public.community_messages')).length,0);
await pg.exec('reset role');
const rows=await q("select relname, relrowsecurity from pg_class where relname like 'community_%' and relkind='r'");
assert.equal(rows.length,7);
assert.ok(rows.every(r=>r.relrowsecurity));
console.log('PASS migration and positive/negative authorization, verified identity checks, privacy, consented friendships, approved references, blocks, fresh thread, live ban, RLS');
await pg.close();
