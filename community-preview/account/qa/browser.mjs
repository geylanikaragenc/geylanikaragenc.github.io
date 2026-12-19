import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BINARY || '/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:320,height:770},serviceWorkers:'block'});
const app='http://127.0.0.1:19144';
const disabledApp=process.env.DISABLED_URL;
const enabledHost='https://example.supabase.co';
const home='https://geylanikaragenc.com/';
const identity='00000000-0000-0000-0000-000000000001',own='00000000-0000-0000-0000-000000000002',other='00000000-0000-0000-0000-000000000003',thread='00000000-0000-0000-0000-000000000004';
const email='visitor@example.invalid', pw='temporary-fixture-only', now=new Date().toISOString();
const user={id:identity,email,email_confirmed_at:now,created_at:now,updated_at:now,aud:'authenticated',role:'authenticated',app_metadata:{provider:'email',providers:['email']},user_metadata:{first_name:'Ada',last_name:'Soyad'},is_anonymous:false,identities:[]};
const token=[{alg:'none',typ:'JWT'},{sub:identity,exp:Math.floor(Date.now()/1000)+3600}].map(x=>Buffer.from(JSON.stringify(x)).toString('base64url')).join('.')+'.';
const session={access_token:token,refresh_token:'mock-refresh-token',token_type:'bearer',expires_in:3600,user};
const invoked=[];
let current=null, theme='dark', connection=null, messages=[];
await context.route('**/*',async route=>{
  const req=route.request(), u=new URL(req.url());
  if (u.origin===app && u.pathname==='/public-posts.json') return route.fulfill({json:[{id:'public-page-1',title:'Bir yazı'},{id:'private-note',title:'Not',kind:'note'}]});
  if(u.origin===app || u.origin===disabledApp)return route.continue();
  if(u.origin!==enabledHost)return route.abort('blockedbyclient');
  const cors={'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'*'};
  const respond=(json,status=200)=>route.fulfill({headers:cors,status,json});
  if(req.method()==='OPTIONS')return route.fulfill({headers:cors,status:204});
  const body=req.postDataJSON();
  invoked.push([u.pathname,body]);
  if(u.pathname==='/auth/v1/signup') return respond(user);
  if(u.pathname==='/auth/v1/verify' || u.pathname==='/auth/v1/token') return respond(session);
  if(u.pathname==='/auth/v1/logout') return route.fulfill({status:204,headers:cors});
  if(u.pathname==='/rest/v1/rpc/community_my_profile') return respond(current);
  if(u.pathname==='/rest/v1/rpc/community_save_profile') return respond(current=own);
  if(u.pathname==='/rest/v1/community_settings') {
    if(req.method()==='POST') {theme=body.settings.theme;return route.fulfill({status:204,headers:cors});}
    return respond([{settings:{theme}}]);
  }
  if(u.pathname==='/rest/v1/community_profiles') return respond([{id:own,display_name:'Takma adım'}]);
  if(u.pathname==='/rest/v1/community_scores') return respond([{game_key:'snake',score:38}]);
  if(u.pathname==='/rest/v1/community_achievements') return respond([{achievement_key:'ilk-oyun',unlocked_at:now}]);
  if(u.pathname==='/rest/v1/community_relationships') return respond(connection?[connection]:[]);
  if(u.pathname==='/rest/v1/community_blocks') return respond([]);
  if(u.pathname==='/rest/v1/rpc/community_relationship') {
    connection={id:thread,requester:own,recipient:other,state:'accepted',created_at:now};
    return respond(thread);
  }
  if(u.pathname==='/rest/v1/community_messages') return respond(messages);
  if(u.pathname==='/rest/v1/rpc/community_send_message') {
    messages.push({sender:own,body:body.p_body,post_ref:body.p_post_ref,created_at:now});
    return respond(thread);
  }
  throw Error('Unexpected fixture request '+req.method()+' '+u.pathname);
});
try {
  const p=await context.newPage(), errors=[];
  p.on('pageerror',error=>errors.push(error.message));
  const button=name=>p.getByRole('button',{name,exact:true});
  await p.goto(app);
  await button('Hesap oluştur').waitFor();
  await p.getByRole('link',{name:'Tablete misafir olarak devam et'}).waitFor();
  await button('Hesap oluştur').click();
  await p.getByLabel('Ad',{exact:true}).fill('Ada');
  await p.getByLabel('Soyad',{exact:true}).fill('Soyad');
  await p.getByLabel('E-posta',{exact:true}).fill(email);
  await p.getByLabel('Şifre',{exact:true}).fill(pw);
  await button('E-postama kod gönder').click();
  await p.getByLabel('Doğrulama kodu').fill('123456');
  await button('Kodu doğrula').click();
  await p.getByText('Hoş geldin, Ada.').waitFor();
  await p.getByLabel('Toplulukta görünecek ad').fill('Takma adım');
  await button('Görünen adı kaydet').click();
  await p.getByText(own).waitFor();
  await button('Ayarlar').click();
  await p.getByLabel('Hesap alanı teması').selectOption('neon');
  await button('Ayarları kaydet').click();
  await p.getByText('Ayarlar kaydedildi.').waitFor();
  assert.equal(await p.locator('html').getAttribute('data-theme'),'neon');
  await button('Oyunlar').click();
  await p.getByText('snake · 38').waitFor();
  await button('Topluluk').click();
  await p.getByLabel('Arkadaşının davet kodu').fill(other);
  await button('Arkadaşlık isteği gönder').click();
  await button('Mesajlaş').click();
  await p.getByLabel('Mesaj',{exact:true}).fill('<img onerror="false" src=x> Hello');
  assert.equal(await p.getByRole('option',{name:'Not'}).count(),0);
  await p.getByLabel('Herkese açık blog yazısı').selectOption('public-page-1');
  await button('Gönder').click();
  const link=p.getByRole('link',{name:'Bir yazı'});
  await link.waitFor();
  assert.equal(await link.getAttribute('href'),home+'#yazi-public-page-1');
  assert.equal(await p.locator('.message img').count(),0);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await button('Çıkış yap').click();
  await p.getByLabel('Şifre',{exact:true}).waitFor();
  await p.getByLabel('E-posta',{exact:true}).fill(email);
  await p.getByLabel('Şifre',{exact:true}).fill(pw);
  await button('Giriş yap').click();
  await p.getByText('Hoş geldin, Ada.').waitFor();
  assert.deepEqual(await p.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  const {email:verifiedEmail,token:verifiedCode,type}=invoked.find(([path])=>path.includes('/verify'))[1];
  assert.deepEqual({email:verifiedEmail,token:verifiedCode,type},{email,token:'123456',type:'email'});
  assert.deepEqual(errors,[]);
  if(disabledApp) {
    const closed=await context.newPage();
    await closed.goto(disabledApp);
    await closed.getByText('Topluluk şu anda açık değil.',{exact:false}).waitFor();
    assert.equal(await closed.locator('input,form').count(),0);
    await closed.close();
  }
  console.log('PASS: 320px mock signup OTP, signin/logout, nickname, theme, scores, request, message and approved blog link; no external network.');
} finally {await browser.close();}
