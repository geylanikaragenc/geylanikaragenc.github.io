import assert from 'node:assert/strict';
import {test} from 'node:test';
import {authorize,callbackFor,contents,endpoints,readShelf,redeem} from './oauth.js';
const client='0123456789abcdef0123456789abcdef';
const redirect=callbackFor('https://preview.example');
test('official PKCE authorization requests read-only scopes',async()=>{
  const {url,pending}=await authorize(client,redirect);
  const q=new URL(url);
  assert.equal(q.origin,'https://accounts.spotify.com');
  assert.equal(q.searchParams.get('redirect_uri'),'https://preview.example/spotify-kitaplik/');
  assert.equal(q.searchParams.get('code_challenge_method'),'S256');
  assert.match(q.searchParams.get('code_challenge'),/^[A-Za-z0-9_-]{43}$/);
  assert.equal(q.searchParams.get('state'),pending.state);
  assert.deepEqual(q.searchParams.get('scope').split(' '),['user-library-read','playlist-read-private','playlist-read-collaborative']);
  assert.ok(!q.searchParams.has('client_secret')&&!q.searchParams.has('code_verifier'));
  assert.equal(callbackFor('http://preview.example'),null);
});
test('state, expired transactions, and callback mismatches fail before token request',async()=>{
  const {pending}=await authorize(client,redirect);
  const no=()=>{throw Error('unexpected network')};
  const args={client,redirect,code:'candidate',state:pending.state,record:pending,fetcher:no};
  await assert.rejects(redeem({...args,state:'spoofed'}),/state/);
  await assert.rejects(redeem({...args,now:pending.created+600001}),/state/);
  await assert.rejects(redeem({...args,redirect:redirect+'different'}),/state/);
  const ok=await redeem({...args,fetcher:async (url,options)=>{
    assert.equal(url.href,'https://accounts.spotify.com/api/token');
    assert.equal(options.body.get('code_verifier'),pending.verifier);
    assert.equal(options.body.get('client_secret'),null);
    return {ok:true,json:async()=>({access_token:'synthetic',token_type:'Bearer',refresh_token:'not retained'})};
  }});
  assert.equal(ok,'synthetic');
});
test('only official item URLs and next allowed endpoint, no external API redirect taken',async()=>{
  const given={type:'track',id:'4uLU6hMCjMI75M1A2tKUQC',name:'Synthetic',artists:[{name:'Synthetic artist'}],external_urls:{spotify:'https://spoof.invalid'}};
  assert.equal(contents('track',{track:given}).href,'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC');
  const page=await readShelf({endpoint:endpoints[0],token:'synthetic',offset:20,fetcher:async (u,o)=>{
    assert.equal(u.href,'https://api.spotify.com/v1/me/tracks?limit=20&offset=20');
    assert.equal(o.headers.Authorization,'Bearer synthetic');
    return {ok:true,json:async()=>({items:[{track:given},{track:{...given,id:'bad'}}],next:'https://spoof.invalid'})};
  }});
  assert.equal(page.items.length,1);assert.equal(page.next,40);
});
