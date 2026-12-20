/* Owner-only editorial access. The server validates the verified owner ID on every write. */
var PasskeyBlog = (() => {
  'use strict';
  const email='geylani.karagenc34@gmail.com', state={api:null,owner:false};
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
    if(!state.owner||!state.api)throw err('auth');
    const result=await state.api.rpc('blog_editor_'+name,args);
    if(result.error)throw err(['42501','PGRST301'].includes(result.error.code)?'auth':'http');
    return result.data;
  }
  async function logout(){
    state.owner=false;
    const old=state.api;state.api=null;
    if(old)await old.auth.signOut({scope:'local'}).catch(()=>{});
  }
  return Object.freeze({
    accountOnly:true,supported:()=>false,register:inactive,login:inactive,setPassword:inactive,
    session:Object.freeze({get:()=>state.owner,clear:()=>void logout()}),
    async status(){
      let session=false;
      if(state.owner)session=await rpc('can_edit')===true;
      return {registered:true,passkey:false,password:true,session};
    },
    async pwLogin(password){
      const c=await api();
      try{
        const result=await c.auth.signInWithPassword({email,password});
        if(result.error||!result.data?.user?.email_confirmed_at||result.data?.user?.is_anonymous)throw err('password');
        const check=await c.rpc('blog_editor_can_edit');
        if(check.error||check.data!==true)throw err('auth');
        state.api=c;state.owner=true;
      }catch(e){state.owner=false;state.api=null;await c.auth.signOut({scope:'local'}).catch(()=>{});throw e;}
    },
    logout,readPosts:()=>window.GKPublicBlogFeed.readPosts(),
    async create(text,kind,announce){
      const data=await rpc('publish',{p_text:text,p_kind:kind,p_announce:announce});
      if(!Array.isArray(data)||data.length!==1||!data[0]?.id)throw err('http');
      return data[0];
    },
    async remove(id){if(await rpc('remove',{p_id:id})!==true)throw err('http');}
  });
})();
