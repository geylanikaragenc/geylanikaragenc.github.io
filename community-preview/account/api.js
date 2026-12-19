export const rosterId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const postId = /^[A-Za-z0-9_-]{1,100}$/;
export function siteConfig({VITE_COMMUNITY_ON, VITE_COMMUNITY_URL, VITE_COMMUNITY_PUBLISHABLE_KEY, DEV}) {
  if (VITE_COMMUNITY_ON !== 'true' || !/^sb_publishable_[\w-]+$/.test(VITE_COMMUNITY_PUBLISHABLE_KEY || '')) return null;
  try {
    const url = new URL(VITE_COMMUNITY_URL);
    const hosted = url.protocol === 'https:' && /^[a-z0-9-]+\.supabase\.co$/i.test(url.host);
    const dev = DEV === true && url.protocol === 'http:' && ['localhost','127.0.0.1'].includes(url.hostname) && url.port === '54321';
    return (hosted || dev) && url.pathname === '/' && !url.username && !url.password && !url.hash && !url.search
      ? { url:url.origin, key:VITE_COMMUNITY_PUBLISHABLE_KEY } : null;
  } catch { return null; }
}
export function authAPI(auth) {
  const data = async request => {
    const r = await request;
    if (r.error) throw r.error;
    return r.data;
  };
  const verified = async request => {
    const r = await data(request);
    if (!r?.session || !r.user?.email_confirmed_at || r.user?.is_anonymous) {
      try { await data(auth.signOut({scope:'local'})); } catch {}
      throw new Error('unverified');
    }
    return r;
  };
  return {
    signup: async ({first_name, last_name, email, password}) => {
      const r = await data(auth.signUp({email,password,options:{data:{first_name,last_name}}}));
      if (r?.session) {
        try { await data(auth.signOut({scope:'local'})); } catch {}
        throw new Error('confirmation_required');
      }
    },
    verify:(email,token)=>verified(auth.verifyOtp({email,token,type:'email'})),
    resend:email=>data(auth.resend({email,type:'signup'})),
    signin:({email,password})=>verified(auth.signInWithPassword({email,password})),
    signout:()=>data(auth.signOut({scope:'local'}))
  };
}
export function records(c) {
  const take = async p => {
    const output = await p;
    if (output.error) throw output.error;
    return output.data;
  };
  return {
    current:()=>take(c.rpc('community_my_profile')),
    profile:id=>take(c.from('community_profiles').select('id,display_name').eq('id',id).maybeSingle()),
    saveProfile:display_name=>take(c.rpc('community_save_profile',{p_display_name:display_name})),
    settings:user_id=>take(c.from('community_settings').select('settings').eq('user_id',user_id).maybeSingle()),
    saveSettings:(user_id,settings)=>take(c.from('community_settings').upsert({user_id,settings})),
    scores:userId=>take(c.from('community_scores').select('game_key,score').eq('user_id',userId).order('score',{ascending:false}).limit(50)),
    achievements:userId=>take(c.from('community_achievements').select('achievement_key,unlocked_at').eq('user_id',userId).order('unlocked_at',{ascending:false}).limit(50)),
    links:()=>take(c.from('community_relationships').select('id,requester,recipient,state,created_at').order('created_at',{ascending:false}).limit(100)),
    blocks:id=>take(c.from('community_blocks').select('blocked').eq('blocker',id).limit(100)),
    relation:(p_action,p_peer)=>take(c.rpc('community_relationship',{p_action,p_peer})),
    messages:relationship_id=>take(c.from('community_messages').select('sender,body,post_ref,created_at').eq('relationship_id',relationship_id).order('created_at',{ascending:false}).limit(50)),
    send:(p_peer,p_body,p_post_ref)=>take(c.rpc('community_send_message',{p_peer,p_body,p_post_ref}))
  };
}
