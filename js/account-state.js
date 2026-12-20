/* Account-scoped state: memory by default; cloud sync only with explicit storage consent. */
(() => {
  'use strict';
  const KEYS=Object.freeze({
    games:new Set(['g2048','mines','sudoku','kelime','blok','yilan','xox','hafiza','oltalama','oltalama_set','round_g2048']),
    achievements:new Set(['state']),
    preferences:new Set(['siteLang','tabletLang','phoneLang','siteTheme','tabletTheme','phoneTheme','tabletWall','siteNotices']),
    blog:new Set(['lastArticle']),clock:new Set(['data']),calendar:new Set(['data']),notes:new Set(['data']),todo:new Set(['data'])
  });
  const LIMIT={games:62000,achievements:30000,preferences:15000,blog:15000,clock:30000,calendar:120000,notes:180000,todo:120000};
  const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
  const on=()=>window.GKDeviceAuthConfig?.accountStateEnabled===true;
  const cloudAllowed=()=>{
    try { return on()&&window.GKStorageConsent?.choice()==='yes'; }
    catch { return false; }
  };
  const valid=(bucket,key)=>own(KEYS,bucket)&&KEYS[bucket].has(key);
  const uidFormat=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const publish=(type,detail)=>document.dispatchEvent(new CustomEvent(type,{detail}));
  const copy=value=>JSON.parse(JSON.stringify(value));
  let active=null, sequence=0;
  const cloudCurrent=ctx=>active===ctx&&ctx?.mode==='cloud'&&!ctx.signal.signal.aborted&&cloudAllowed();
  const context=()=>active?.mode==='cloud'&&!cloudCurrent(active)?null:active;
  // Distinct view scopes prevent app caches prepared with cloud data from being
  // reused for the same signed-in user after storage consent is revoked.
  const snapshot=()=>{const ctx=context();return ctx?.phase==='ready'?ctx.scope:active?'loading':'device';};
  function note(kind){
    publish('gk:account-state-status',{kind});
    if(kind==='network'||kind==='conflict'||kind==='limit')publish('gk:account-state-error',{kind});
  }
  function change(){publish('gk:account-state',{scope:snapshot()==='loading'?null:snapshot()});}
  function jsonText(payload,bucket){
    const serialized=JSON.stringify(payload);
    if(typeof serialized!=='string'||new TextEncoder().encode(serialized).length>LIMIT[bucket])throw Error('limit');
    return serialized;
  }
  function safeRow(row){
    if(!row||!own(KEYS,row.bucket)||!Number.isSafeInteger(row.version)||row.version<1||
       !row.payload||typeof row.payload!=='object'||Array.isArray(row.payload))return null;
    const payload={};
    for(const key of KEYS[row.bucket])if(own(row.payload,key))payload[key]=copy(row.payload[key]);
    jsonText(payload,row.bucket);
    return {payload,version:row.version,dirty:0,timer:0,saving:false,blocked:false,paused:false};
  }
  function bucketState(ctx,name){
    if(!ctx.rows.has(name))ctx.rows.set(name,{payload:{},version:0,dirty:0,timer:0,saving:false,blocked:false,paused:false});
    return ctx.rows.get(name);
  }
  async function rpc(ctx,name,args){
    if(!cloudCurrent(ctx))throw Error('storage_consent_required');
    const timeout=new AbortController();
    let rejectAbort;
    const cancelled=new Promise((_,reject)=>{rejectAbort=reject;});
    void cancelled.catch(()=>{}); // Also safe if building the request throws synchronously.
    const abort=()=>{
      if(!timeout.signal.aborted){timeout.abort();rejectAbort(Error('aborted'));}
    };
    ctx.signal.signal.addEventListener('abort',abort,{once:true});
    let timer;
    try{
      if(!cloudCurrent(ctx))throw Error('storage_consent_required');
      const request=ctx.api.rpc(name,args);
      const restrict=typeof request?.abortSignal==='function'?request.abortSignal(timeout.signal):request;
      if(!cloudCurrent(ctx)){abort();throw Error('storage_consent_required');}
      timer=setTimeout(abort,7500);
      return await Promise.race([restrict,cancelled]);
    }finally{clearTimeout(timer);ctx.signal.signal.removeEventListener('abort',abort);}
  }
  function finishStatus(ctx){
    const rows=[...ctx.rows.values()];
    if(rows.some(r=>r.blocked))note('conflict');
    else if(rows.some(r=>r.paused))note('network');
    else if(rows.some(r=>r.dirty||r.saving))note('saving');
    else note('saved');
  }
  async function hydrate(ctx){
    if(!cloudCurrent(ctx)||ctx.phase==='fetching')return;
    ctx.phase='fetching';note('loading');change();
    try{
      const result=await rpc(ctx,'gk_account_state_read');
      if(!cloudCurrent(ctx))return;
      if(result.error||!Array.isArray(result.data))throw Error('read');
      const rows=new Map();
      for(const item of result.data){
        const row=safeRow(item);
        if(!row||rows.has(item.bucket))throw Error('invalid_response');
        rows.set(item.bucket,row);
      }
      ctx.rows=rows;ctx.phase='ready';change();finishStatus(ctx);
    }catch{
      if(cloudCurrent(ctx)){ctx.phase='failed';note('network');}
    }
  }
  function dispose(old){
    if(!old)return;
    old.signal.abort();
    for(const row of old.rows.values())clearTimeout(row.timer);
    old.rows.clear();
  }
  function clear(){
    if(!active)return;
    const old=active;
    active=null;dispose(old);
    note('device');change();
  }
  function replace(api,id,mode){
    const old=active;
    const ctx={
      api,id,mode,scope:mode==='cloud'?id:'volatile:'+(++sequence),
      rows:new Map(),phase:mode==='cloud'?'idle':'ready',signal:new AbortController()
    };
    active=ctx;dispose(old);
    if(mode==='cloud')void hydrate(ctx);
    else {note('memory');change();}
  }
  function start(api,id){
    if(!on()||!api||typeof api.rpc!=='function'||typeof id!=='string'||!uidFormat.test(id))return;
    const mode=cloudAllowed()?'cloud':'memory';
    if(active?.id===id&&active?.api===api&&active.mode===mode){
      if(active.phase==='failed')void hydrate(active);
      return;
    }
    replace(api,id,mode);
  }
  document.addEventListener('gk:storage-consent',()=>{
    const ctx=active;
    if(!ctx)return;
    const mode=cloudAllowed()?'cloud':'memory';
    if(ctx.mode!==mode)replace(ctx.api,ctx.id,mode);
  });
  function schedule(ctx,bucket,row){
    clearTimeout(row.timer);
    if(cloudCurrent(ctx)&&!row.saving&&!row.blocked&&!row.paused)row.timer=setTimeout(()=>void write(ctx,bucket,row),220);
  }
  async function write(ctx,bucket,row){
    if(!cloudCurrent(ctx)||ctx.phase!=='ready'||row.saving||row.blocked||row.paused||!row.dirty)return;
    row.saving=true;const version=row.version,dirt=row.dirty, payload=copy(row.payload);
    try{
      const result=await rpc(ctx,'gk_account_state_write',{p_bucket:bucket,p_payload:payload,p_expected_version:version});
      if(!cloudCurrent(ctx))return;
      const saved=result.data?.[0];
      if(result.error||!saved||!Number.isSafeInteger(saved.version)||saved.version<0)throw Error('write');
      if(saved.applied===false){row.blocked=true;return;}
      if(saved.applied!==true||saved.version!==version+1)throw Error('invalid_response');
      row.version=saved.version;
      if(row.dirty===dirt)row.dirty=0;
    }catch{if(cloudCurrent(ctx))row.paused=true;}
    finally{
      row.saving=false;
      if(cloudCurrent(ctx)){
        if(row.dirty&&!row.blocked&&!row.paused)schedule(ctx,bucket,row);
        finishStatus(ctx);
      }
    }
  }
  function get(bucket,key,fallback){
    const ctx=context();
    if(!valid(bucket,key)||ctx?.phase!=='ready')return fallback;
    const payload=ctx.rows.get(bucket)?.payload;
    return payload&&own(payload,key)?copy(payload[key]):fallback;
  }
  function set(bucket,key,value){
    const ctx=context();
    if(ctx?.phase!=='ready'||!valid(bucket,key)||typeof value==='undefined')return false;
    const row=bucketState(ctx,bucket);
    if(row.blocked)return false;
    try{
      // JSON encoding is the storage boundary. A copied value can never alias a game or form object.
      const clean=copy(value);
      if(own(row.payload,key)&&JSON.stringify(row.payload[key])===JSON.stringify(clean))return true;
      const payload={...row.payload,[key]:clean};
      jsonText(payload,bucket);row.payload=payload;
      if(ctx.mode==='cloud'){row.dirty++;schedule(ctx,bucket,row);finishStatus(ctx);}
      return true;
    }catch{note('limit');return false;}
  }
  function remove(bucket,key){
    const ctx=context();
    if(ctx?.phase!=='ready'||!valid(bucket,key))return false;
    const row=bucketState(ctx,bucket);
    if(row.blocked)return false;
    if(!own(row.payload,key))return true;
    const payload={...row.payload};delete payload[key];row.payload=payload;
    if(ctx.mode==='cloud'){row.dirty++;schedule(ctx,bucket,row);finishStatus(ctx);}
    return true;
  }
  function retry(){
    const ctx=active;
    if(!cloudCurrent(ctx))return;
    if(ctx.phase==='failed'){void hydrate(ctx);return;}
    if(ctx.phase!=='ready')return;
    for(const [bucket,row] of ctx.rows){
      if(row.paused){row.paused=false;schedule(ctx,bucket,row);}
    }
    finishStatus(ctx);
  }
  window.addEventListener('online',retry);
  window.GKAccountState=Object.freeze({
    scope:()=>{const value=snapshot();return value==='loading'?null:value;},
    storageMode:()=>context()?.mode||(active?'memory':'device'),
    get,set,remove,start,clear,retry,enabled:on
  });
})();
