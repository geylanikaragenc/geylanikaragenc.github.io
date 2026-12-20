/* Account-scoped REST state; no browser copy of member records or credentials. */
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
  const valid=(bucket,key)=>own(KEYS,bucket)&&KEYS[bucket].has(key);
  const uidFormat=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const publish=(type,detail)=>document.dispatchEvent(new CustomEvent(type,{detail}));
  const copy=value=>JSON.parse(JSON.stringify(value));
  let active=null;
  const snapshot=()=>active?.phase==='ready'?active.id:active?'loading':'device';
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
    const timeout=new AbortController();
    const abort=()=>timeout.abort();
    if(ctx.signal.signal.aborted)abort();else ctx.signal.signal.addEventListener('abort',abort,{once:true});
    let timer;
    try{
      const request=ctx.api.rpc(name,args);
      const restrict=typeof request?.abortSignal==='function'?request.abortSignal(timeout.signal):request;
      const limit=new Promise((_,fail)=>{timer=setTimeout(()=>{abort();fail(Error('timeout'));},7500);});
      return await Promise.race([restrict,limit]);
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
    if(active!==ctx||ctx.phase==='fetching')return;
    ctx.phase='fetching';note('loading');change();
    try{
      const result=await rpc(ctx,'gk_account_state_read');
      if(active!==ctx)return;
      if(result.error||!Array.isArray(result.data))throw Error('read');
      const rows=new Map();
      for(const item of result.data){
        const row=safeRow(item);
        if(!row||rows.has(item.bucket))throw Error('invalid_response');
        rows.set(item.bucket,row);
      }
      ctx.rows=rows;ctx.phase='ready';change();finishStatus(ctx);
    }catch{
      if(active===ctx){ctx.phase='failed';note('network');}
    }
  }
  function clear(){
    const old=active;
    if(!old)return;
    active=null;
    old.signal.abort();
    for(const row of old.rows.values())clearTimeout(row.timer);
    old.rows.clear();
    note('device');change();
  }
  function start(api,id){
    if(!on()||!api||typeof api.rpc!=='function'||typeof id!=='string'||!uidFormat.test(id))return;
    if(active?.id===id&&active?.api===api){
      if(active.phase==='failed')void hydrate(active);
      return;
    }
    // Gate the new account immediately: no intermediate rendering with old or guest state.
    const old=active;
    if(old){
      old.signal.abort();
      for(const row of old.rows.values())clearTimeout(row.timer);
      old.rows.clear();
    }
    const ctx={api,id,rows:new Map(),phase:'idle',signal:new AbortController()};
    active=ctx;void hydrate(ctx);
  }
  function schedule(ctx,bucket,row){
    clearTimeout(row.timer);
    if(!row.saving&&!row.blocked&&!row.paused)row.timer=setTimeout(()=>void write(ctx,bucket,row),220);
  }
  async function write(ctx,bucket,row){
    if(active!==ctx||ctx.phase!=='ready'||row.saving||row.blocked||row.paused||!row.dirty)return;
    row.saving=true;const version=row.version,dirt=row.dirty, payload=copy(row.payload);
    try{
      const result=await rpc(ctx,'gk_account_state_write',{p_bucket:bucket,p_payload:payload,p_expected_version:version});
      if(active!==ctx)return;
      const saved=result.data?.[0];
      if(result.error||!saved||!Number.isSafeInteger(saved.version)||saved.version<0)throw Error('write');
      if(saved.applied===false){row.blocked=true;return;}
      if(saved.applied!==true||saved.version!==version+1)throw Error('invalid_response');
      row.version=saved.version;
      if(row.dirty===dirt)row.dirty=0;
    }catch{if(active===ctx)row.paused=true;}
    finally{
      if(active===ctx){row.saving=false;if(row.dirty&&!row.blocked&&!row.paused)schedule(ctx,bucket,row);finishStatus(ctx);}
    }
  }
  function get(bucket,key,fallback){
    const ctx=active;
    if(!valid(bucket,key)||ctx?.phase!=='ready')return fallback;
    const payload=ctx.rows.get(bucket)?.payload;
    return payload&&own(payload,key)?copy(payload[key]):fallback;
  }
  function set(bucket,key,value){
    const ctx=active;
    if(ctx?.phase!=='ready'||!valid(bucket,key)||typeof value==='undefined')return false;
    const row=bucketState(ctx,bucket);
    if(row.blocked)return false;
    try{
      // JSON encoding is the storage boundary. A copied value can never alias a game or form object.
      const clean=copy(value);
      if(own(row.payload,key)&&JSON.stringify(row.payload[key])===JSON.stringify(clean))return true;
      const payload={...row.payload,[key]:clean};
      jsonText(payload,bucket);row.payload=payload;row.dirty++;
      schedule(ctx,bucket,row);finishStatus(ctx);return true;
    }catch{note('limit');return false;}
  }
  function remove(bucket,key){
    const ctx=active;
    if(ctx?.phase!=='ready'||!valid(bucket,key))return false;
    const row=bucketState(ctx,bucket);
    if(row.blocked)return false;
    if(!own(row.payload,key))return true;
    const payload={...row.payload};delete payload[key];
    row.payload=payload;row.dirty++;
    schedule(ctx,bucket,row);finishStatus(ctx);return true;
  }
  function retry(){
    const ctx=active;
    if(!ctx)return;
    if(ctx.phase==='failed'){void hydrate(ctx);return;}
    if(ctx.phase!=='ready')return;
    for(const [bucket,row] of ctx.rows){
      if(row.paused){row.paused=false;schedule(ctx,bucket,row);}
    }
    finishStatus(ctx);
  }
  window.addEventListener('online',retry);
  window.GKAccountState=Object.freeze({scope:()=>snapshot()==='loading'?null:snapshot(),get,set,remove,start,clear,retry,enabled:on});
})();
