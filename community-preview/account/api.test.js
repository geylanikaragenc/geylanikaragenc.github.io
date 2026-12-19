import test from 'node:test';
import assert from 'node:assert/strict';
import {authAPI,records,siteConfig,postId} from './api.js';
const cfg={VITE_COMMUNITY_ON:'true',VITE_COMMUNITY_URL:'https://example.supabase.co',VITE_COMMUNITY_PUBLISHABLE_KEY:'sb_publishable_example'};
test('configuration fails closed unless explicitly enabled, hosted TLS, publishable key',()=>{
  assert.deepEqual(siteConfig(cfg),{url:'https://example.supabase.co',key:'sb_publishable_example'});
  for(const overrides of [{VITE_COMMUNITY_ON:'false'},{VITE_COMMUNITY_URL:'http://example.supabase.co'},{VITE_COMMUNITY_PUBLISHABLE_KEY:'sb_secret_example'},{VITE_COMMUNITY_URL:'https://example.supabase.co.evil.test'},{VITE_COMMUNITY_URL:'https://example.supabase.co/path'},{VITE_COMMUNITY_URL:'https://user@example.supabase.co'}]) assert.equal(siteConfig({...cfg,...overrides}),null);
});
test('mock signup keeps names only in private Auth metadata; verify, resend and login call official endpoints via SDK',async()=>{
  const email='test@example.invalid', password='long-password-stub',calls=[];
  const user={email,email_confirmed_at:'test'};
  const sdk=new Proxy({}, {get:(_,method)=>async arg=>{
    calls.push([method,arg]); return {data:['signInWithPassword','verifyOtp'].includes(method) ? {session:{},user} : {}};
  }});
  const a=authAPI(sdk);
  await a.signup({first_name:'Ada',last_name:'Deneme',email,password});
  await a.resend(email);
  await a.verify(email,'123456');
  await a.signin({email,password});
  await a.signout();
  assert.deepEqual(calls,[
    ['signUp',{email,password,options:{data:{first_name:'Ada',last_name:'Deneme'}}}],
    ['resend',{email,type:'signup'}],['verifyOtp',{email,token:'123456',type:'email'}],
    ['signInWithPassword',{email,password}],['signOut',{scope:'local'}]
  ]);
});
test('mock misconfigured confirmation and unverified password login reject and sign out',async()=>{
  const calls=[];
  const a=authAPI({
    signUp:async()=>({data:{session:{}}}),
    signInWithPassword:async()=>({data:{session:{},user:{}}}),
    signOut:async ({scope})=>{calls.push(scope);return {data:{}};}
  });
  await assert.rejects(a.signup({}),/confirmation_required/);
  await assert.rejects(a.signin({}),/unverified/);
  assert.deepEqual(calls,['local','local']);
});
test('mock social contract and approved post id grammar',async()=>{
  const calls=[], r=records({rpc:async (...args)=>{calls.push(args);return {data:'mock-id'};}});
  assert.equal(await r.saveProfile('Takma Ad'),'mock-id');
  await r.relation('accept','peer');
  await r.send('peer',null,'public-1');
  assert.deepEqual(calls,[
    ['community_save_profile',{p_display_name:'Takma Ad'}],
    ['community_relationship',{p_action:'accept',p_peer:'peer'}],
    ['community_send_message',{p_peer:'peer',p_body:null,p_post_ref:'public-1'}]
  ]);
  for(const id of ['javascript:alert(1)','foo#bar','../../private']) assert.equal(postId.test(id),false);
});
