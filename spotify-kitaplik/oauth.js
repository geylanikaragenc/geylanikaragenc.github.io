export const scopes = Object.freeze(['user-library-read','playlist-read-private','playlist-read-collaborative']);
export const route = '/spotify-kitaplik/';
export const endpoints = Object.freeze([
  Object.freeze({key:'tracks',path:'/v1/me/tracks',kind:'track'}),
  Object.freeze({key:'albums',path:'/v1/me/albums',kind:'album'}),
  Object.freeze({key:'playlists',path:'/v1/me/playlists',kind:'playlist'})
]);
const API = 'https://api.spotify.com';
const ACCOUNTS = 'https://accounts.spotify.com';
export const validClient = value => typeof value === 'string' && /^[0-9a-f]{32}$/i.test(value);
const b64url = arr => btoa(String.fromCharCode(...new Uint8Array(arr))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const random = n => b64url(crypto.getRandomValues(new Uint8Array(n)));
export function callbackFor(origin) {
  const u=new URL(route,origin);
  if(u.protocol!=='https:' && !(u.protocol==='http:' && ['127.0.0.1','[::1]'].includes(u.hostname)))return null;
  if(u.username||u.password)return null;
  return u.href;
}
export async function authorize(client, redirect) {
  if(!validClient(client)||!redirect)throw new Error('config');
  const verifier=random(48),state=random(24),challenge=b64url(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));
  const url=new URL('/authorize',ACCOUNTS);
  url.search=new URLSearchParams({client_id:client,response_type:'code',redirect_uri:redirect,scope:scopes.join(' '),state,code_challenge_method:'S256',code_challenge:challenge});
  return {url:url.href,pending:{state,verifier,redirect,created:Date.now()}};
}
export async function redeem({client,redirect,code,state,record,fetcher=fetch,now=Date.now()}) {
  if(!record||typeof code!=='string'||!code||state!==record.state||redirect!==record.redirect||
      !Number.isFinite(record.created)||now-record.created>10*60000||now<record.created||
      !/^[A-Za-z0-9_-]{64}$/.test(record.verifier||'')||!validClient(client))throw new Error('state');
  const r=await fetcher(new URL('/api/token',ACCOUNTS),{
    method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',
    body:new URLSearchParams({grant_type:'authorization_code',client_id:client,code,redirect_uri:redirect,code_verifier:record.verifier})
  });
  if(!r.ok)throw new Error('token');
  const p=await r.json();
  if(typeof p.access_token!=='string'||!p.access_token||p.token_type?.toLowerCase()!=='bearer')throw new Error('token');
  // Never persist access or refresh tokens. The caller retains only the access token in this document's memory.
  return p.access_token;
}
export function contents(kind,item) {
  const entry=kind==='track'?item?.track:kind==='album'?item?.album:item;
  if(!entry||entry.type!==kind||!/^[A-Za-z0-9]{22}$/.test(entry.id||'')||typeof entry.name!=='string')return null;
  const by=(entry.artists||[]).map(x=>x?.name).filter(x=>typeof x==='string').join(', ');
  return {name:entry.name,by,href:new URL('/'+kind+'/'+entry.id,'https://open.spotify.com').href};
}
export async function readShelf({endpoint, token, offset=0, signal,fetcher=fetch}) {
  if(!endpoints.includes(endpoint)||!token||!Number.isSafeInteger(offset)||offset<0)throw Error('config');
  const url=new URL(endpoint.path,API);
  url.search=new URLSearchParams({limit:'20',offset});
  const response=await fetcher(url,{headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'omit',signal,referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error('http'+response.status);
  const raw=await response.json();
  return {items:Array.isArray(raw.items)?raw.items.map(x=>contents(endpoint.kind,x)).filter(Boolean):[],next:raw.next?offset+20:null};
}
