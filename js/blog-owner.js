/* Owner-only editorial access. The server validates the verified owner ID on every write. */
var PasskeyBlog = (() => {
  'use strict';
  const email='geylani.karagenc34@gmail.com', state={api:null,owner:false,mode:null,memberId:null,revision:0};
  const err=code=>Object.assign(new Error(code),{code});
  const inactive=()=>Promise.reject(err('auth'));
  let clientPromise;
  async function api(){
    if(!window.isSecureContext)throw err('network');
    if(!clientPromise)clientPromise=import('./vendor/supabase-js-2.120.1.mjs').then(({createClient})=>{
      const cfg=window.GKDeviceAuthConfig;
      return createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:false,detectSessionInUrl:false,autoRefreshToken:false}});
    }).catch(e=>{clientPromise=null;throw e;});
    return clientPromise;
  }
  async function rpc(name,args){
    if(!state.owner||!state.api||state.mode==='shared'&&!sameMember(state.memberId))throw err('auth');
    const revision=state.revision;
    const result=await state.api.rpc('blog_editor_'+name,args);
    if(revision!==state.revision||state.mode==='shared'&&!sameMember(state.memberId))throw err('auth');
    if(result.error)throw err(['42501','PGRST301'].includes(result.error.code)?'auth':'http');
    return result.data;
  }
  const sameMember=id=>window.GKDeviceAuth?.isCurrentMember(id)===true;
  async function logout(){
    ++state.revision;
    const old=state.api, mode=state.mode;
    state.owner=false;state.api=null;state.mode=null;state.memberId=null;
    // An editor opened through the tablet borrows that session, but doesn't own it.
    if(mode==='password'&&old)await old.auth.signOut({scope:'local'}).catch(()=>{});
  }
  async function useDeviceMember(){
    if(!window.GKDeviceAuth||window.GKDeviceAuth.session()?.kind!=='member')return false;
    const revision=state.revision;
    try{
      const account=await window.GKDeviceAuth.account();
      if(!sameMember(account.id)||state.revision!==revision)return false;
      const check=await account.api.rpc('blog_editor_can_edit');
      if(check.error||check.data!==true||!sameMember(account.id)||state.revision!==revision)return false;
      state.api=account.api;state.owner=true;state.mode='shared';state.memberId=account.id;
      return true;
    }catch{return false;}
  }
  document.addEventListener('gk:device-session',({detail})=>{
    if(state.mode==='shared'&&!sameMember(state.memberId)||state.mode==='password'&&detail?.kind==='member')
      void logout();
    else if(!state.owner)++state.revision;
  });
  return Object.freeze({
    accountOnly:true,supported:()=>false,register:inactive,login:inactive,setPassword:inactive,
    session:Object.freeze({get:()=>state.owner,clear:()=>void logout()}),
    async status(){
      let session=false;
      if(state.owner)session=await rpc('can_edit')===true;
      return {registered:true,passkey:false,password:true,session};
    },
    async pwLogin(password){
      const c=await api(),revision=state.revision;
      try{
        const result=await c.auth.signInWithPassword({email,password});
        if(result.error||!result.data?.user?.email_confirmed_at||result.data?.user?.is_anonymous)throw err('password');
        const check=await c.rpc('blog_editor_can_edit');
        if(check.error||check.data!==true||state.revision!==revision)throw err('auth');
        state.api=c;state.owner=true;state.mode='password';state.memberId=null;
      }catch(e){
        if(state.revision===revision&&state.mode!=='shared'){state.owner=false;state.api=null;state.mode=null;state.memberId=null;}
        await c.auth.signOut({scope:'local'}).catch(()=>{});throw e;
      }
    },
    useDeviceMember,logout,readPosts:()=>window.GKPublicBlogFeed.readPosts(),
    async create(text,kind,announce){
      const data=await rpc('publish',{p_text:text,p_kind:kind,p_announce:announce});
      if(!Array.isArray(data)||data.length!==1||!data[0]?.id)throw err('http');
      return data[0];
    },
    async remove(id){if(await rpc('remove',{p_id:id})!==true)throw err('http');}
  });
})();
