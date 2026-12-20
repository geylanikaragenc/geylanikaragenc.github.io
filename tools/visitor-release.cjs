const {chromium}=require('playwright');
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),origin='https://release.test';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2'};
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const width of [320,390,768,1366]){
  const ctx=await browser.newContext({viewport:{width,height:850},reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[],network=[],authCalls=[];
  const verified={id:'10000000-0000-4000-8000-000000000001',aud:'authenticated',role:'authenticated',email:'fixture@example.com',email_confirmed_at:'2026-12-20T12:00:00Z',user_metadata:{first_name:'Ada',last_name:'Örnek'},app_metadata:{},is_anonymous:false};
  const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
  const bits=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
  const fixtureSession={access_token:bits({alg:'HS256',typ:'JWT'})+'.'+bits({sub:verified.id,exp:Math.floor(Date.now()/1000)+3600})+'.fixture',refresh_token:'fixture',expires_in:3600,token_type:'bearer',user:verified};
  await ctx.addInitScript(()=>sessionStorage.setItem('booted','1'));
  await ctx.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if (u.origin!==origin) {
      network.push(u.pathname);
      if(u.pathname==='/rest/v1/blog_editor_posts')return route.fulfill({json:[],headers});
      if(u.pathname==='/rest/v1/rpc/blog_editor_can_edit')return route.fulfill({json:false,headers});
      if(u.pathname==='/rest/v1/rpc/gk_account_state_read')return route.fulfill({json:[],headers});
      if(u.hostname==='hfckqnhdqsvfsteaicja.supabase.co'&&u.pathname.startsWith('/auth/v1/')){
        if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
        if(u.pathname==='/auth/v1/user')return route.fulfill({json:verified,headers});
        if(['/auth/v1/signup','/auth/v1/verify','/auth/v1/token'].includes(u.pathname))
          authCalls.push({path:u.pathname,body:route.request().postDataJSON()});
        if(u.pathname==='/auth/v1/signup')return route.fulfill({json:{...verified,email_confirmed_at:null},headers});
        if(u.pathname==='/auth/v1/verify'&&route.request().postDataJSON().token==='000000'){
          return route.fulfill({status:403,json:{error_code:'otp_expired',code:'otp_expired',msg:'Invalid code'},headers});
        }
        if(u.pathname==='/auth/v1/verify'||u.pathname==='/auth/v1/token')return route.fulfill({json:fixtureSession,headers});
        if(u.pathname==='/auth/v1/logout')return route.fulfill({status:204,headers});
      }
      return route.abort();
    }
    let f=path.resolve(root,'.'+u.pathname);
    if(!f.startsWith(root+path.sep)&&f!==root)return route.abort();
    try{
      if((await fs.stat(f)).isDirectory())f=path.join(f,'index.html');
      return route.fulfill({body:await fs.readFile(f),contentType:types[path.extname(f)]||'application/octet-stream'});
    }catch{return route.fulfill({status:404,body:'missing'});}
  });
  const page=await ctx.newPage(), missing=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.url().startsWith(origin)&&r.status()>=400)missing.push(new URL(r.url()).pathname);});
  await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
  const account=page.locator('#site-auth');
  await account.waitFor();
  assert.equal(await page.locator('#gks-banner,#tb-auth-host').count(),0);
  assert.equal(await account.locator('h3').textContent(),'Giriş yap');
  assert.equal(network.some(u=>u.includes('/gk_account_state_')),false);
  await page.keyboard.press('Escape');
  await account.waitFor({state:'hidden'});
  assert.equal(await page.locator('#site-auth-open').isVisible(),true);
  await page.goto(origin+'/#projeler',{waitUntil:'domcontentloaded'});
  await account.getByRole('button',{name:'Giriş yap',exact:true}).waitFor({timeout:8000});
  assert.equal(await account.getByRole('button',{name:/misafir|guest/i}).count(),0);
  assert.equal(await page.locator('#tb-folder').isVisible(),false);
  assert.equal(authCalls.length,0);
  await account.locator('[name=email]').fill(verified.email);
  await account.locator('[name=password]').fill('Fixture-only-password-219!');
  await account.getByRole('button',{name:'Giriş yap',exact:true}).click();
  await page.locator('#tb-folder').waitFor({timeout:8000});
  assert.equal(authCalls[0].path,'/auth/v1/token');
  await page.waitForFunction(v=>window.GKAccountState.storageMode()===v&&window.GKAccountState.scope()!==null,'memory');
  assert.equal(network.some(u=>u.endsWith('/gk_account_state_read')),false);
  await page.goto(origin+'/#blog/hepsi',{waitUntil:'domcontentloaded'});
  await page.getByText('İlk yazı yolda.',{exact:true}).waitFor({timeout:8000});
  assert.equal(await page.locator('.gk-version').textContent(),'Sürüm 1.0.0');
  assert.equal(await page.locator('#blog-community').count(),0);
  await page.goto(origin+'/#projeler',{waitUntil:'domcontentloaded'});
  await page.locator('#tf-grid').getByText('Emre Maestro Studio',{exact:true}).waitFor({timeout:8000});
  assert.equal(await page.locator('#tf-grid [data-app="codlab-lite"]').count(),0);
  assert.equal(await page.locator('#tb-grid [data-home-app="codlab-lite"]').count(),1);
  await page.getByText('Cyber Simulator',{exact:true}).filter({visible:true}).first().waitFor({timeout:8000});
  assert.equal(await page.locator('.project-story[data-part="store"]').count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
  await page.goto(origin+'/#hakkimda',{waitUntil:'domcontentloaded'});
  await page.locator('#ab-app').click({timeout:8000});
  await page.locator('#ab-pencere').waitFor({timeout:8000});
  await page.locator('#ab-pencere [data-ab-theme="dark"]').click({timeout:8000});
  assert.equal(await page.locator('#ab-pencere').getAttribute('data-theme'),'dark');
  await page.keyboard.press('Escape');
  await page.locator('#ab-pencere').waitFor({state:'hidden',timeout:8000});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
  await page.goto(origin+'/#utility-notes',{waitUntil:'domcontentloaded'});
  await page.locator('#utility-notes .productivity-host > *').first().waitFor({timeout:8000});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
  await page.goto(origin+'/#cp-screen',{waitUntil:'domcontentloaded'});
  const phone=page.locator('#iletisim .cphone');
  await phone.locator('.lk-fp').click({timeout:8000});
  await phone.locator('#cp-screen.unlocked').waitFor({timeout:8000});
  assert.equal(await phone.locator('#cp-name-form').isVisible(),false);
  assert.equal(await phone.locator('[data-member-profile=phone] .member-profile-name').textContent(),'Ada Örnek');
  assert.equal(await phone.locator('.cp-head b').textContent(),'Geylani Karagenç');
  if(process.env.PREVIEW_DIR&&width===390)await phone.screenshot({path:path.join(process.env.PREVIEW_DIR,'telefon-hesabi.png'),animations:'disabled'});
  await phone.locator('#cp-settings summary').click();
  await phone.locator('#cp-settings [data-virtual-rows]').getByText(verified.email,{exact:true}).waitFor();
  await phone.locator('#cp-settings .cp-panel-close').click();
  await page.waitForFunction(()=>!document.querySelector('#cp-settings [data-virtual-rows]').textContent.includes('fixture@example.com'));
  assert.equal(await phone.locator('#cp-settings [data-virtual-rows]').getByText(verified.email).count(),0);
  await page.locator('#lang-btn').evaluate(e=>e.click());
  assert.equal(await page.locator('.gk-version').textContent(),'Version 1.0.0');
  assert.equal(await page.locator('#site-auth-title').textContent(),'Account');
  await page.goto(origin+'/#blog/giris',{waitUntil:'domcontentloaded'});
  await page.locator('#pw-in').waitFor({timeout:8000});
  assert.equal(await page.locator('#compose-form').isVisible(),false);
  assert.equal(authCalls.length,1);
  assert.ok(network.every(url=>!url.startsWith('/functions/v1/')),JSON.stringify(network));
  await page.goto(origin+'/?access-test=signup#tablet',{waitUntil:'domcontentloaded'});
  if ((await page.locator('html').getAttribute('lang')).startsWith('en')) await page.locator('#lang-btn').evaluate(e=>e.click());
  const lock=page.locator('#tb-lock .lk-fp');
  const form=account, allow=width>=768;
  await form.getByRole('button',{name:'Giriş yap',exact:true}).waitFor({timeout:8000});
  await form.getByRole('button',{name:'Kayıt ol',exact:true}).click();
  await form.locator('[name=first_name]').fill('Ada');
  await form.locator('[name=last_name]').fill('Örnek');
  await form.locator('[name=email]').fill(verified.email);
  await form.locator('[name=password]').fill('Fixture-only-password-219!');
  const send=form.getByRole('button',{name:'Doğrulama kodu gönder',exact:true});
  const read=form.locator('[name=privacy_read]'),sync=form.locator('[name=app_sync]');
  assert.equal(await read.isChecked(),false);
  assert.equal(await sync.isChecked(),false);
  await send.click();
  assert.equal(authCalls.length,1);
  assert.equal(await read.evaluate(e=>e.validity.valueMissing),true);
  await read.check();
  if(allow)await sync.check();
  if(process.env.PREVIEW_DIR&&[390,1366].includes(width)){
    await page.evaluate(()=>document.activeElement.blur());
    await page.screenshot({path:path.join(process.env.PREVIEW_DIR,'kayit-'+width+'.png'),animations:'disabled'});
  }
  await send.click();
  await form.locator('[name=token]').waitFor({timeout:8000});
  assert.equal(authCalls[1].path,'/auth/v1/signup');
  assert.equal(authCalls[1].body.email,verified.email);
  assert.equal(authCalls[1].body.data.app_sync,undefined);
  assert.equal(authCalls[1].body.data.privacy_read,undefined);
  assert.equal(await page.evaluate(()=>window.GKStorageConsent.choice()),null);
  assert.equal(network.some(u=>u.endsWith('/gk_account_state_read')),false);
  if(width===390){
    await form.locator('[name=token]').fill('000000');
    await form.getByRole('button',{name:'E-postanı doğrula',exact:true}).click();
    await form.getByText(/Kod geçersiz/).waitFor();
    assert.equal(await page.evaluate(()=>window.GKDeviceAuth.session()),null);
    assert.equal(await page.evaluate(()=>window.GKStorageConsent.choice()),null);
    assert.equal(network.some(u=>u.endsWith('/gk_account_state_read')),false);
  }
  await form.locator('[name=token]').fill('123456');
  await form.getByRole('button',{name:'E-postanı doğrula',exact:true}).click();
  await form.waitFor({state:'hidden',timeout:8000});
  await page.waitForFunction(v=>window.GKAccountState.storageMode()===v&&window.GKAccountState.scope()!==null,allow?'cloud':'memory');
  assert.equal(network.some(u=>u.endsWith('/gk_account_state_read')),allow);
  assert.equal(await page.evaluate(()=>window.GKStorageConsent.choice()),allow?'yes':'no');
  assert.equal(await page.locator('#site-auth-open').isVisible(),false);
  await lock.click({timeout:8000});
  await page.locator('#tb-home').waitFor({timeout:8000});
  assert.equal(await page.locator('#tb-hello-name').textContent(),'Ada Örnek');
  assert.equal(authCalls.at(-1).path,'/auth/v1/verify');
  assert.equal(authCalls.at(-1).body.type,'email');
  assert.equal(await page.locator('#sk-grid .ska').count(),0);
  assert.equal(await page.locator('#crs-now li').count(),0);
  await page.locator('#tb-grid [data-folder=yetenekler]').click();
  await page.locator('#tf-grid [data-app=dev]').click();
  await page.locator('#sk-grid .ska[data-part=dev]').waitFor();
  await page.locator('#tb-homebar').click();
  await page.locator('#tb-grid [data-folder=egitim]').click();
  await page.locator('#tf-grid [data-app=dersler]').click();
  await page.locator('#crs-now li').first().waitFor();
  await page.locator('#tb-homebar').click();
  assert.equal(await page.locator('#tb-grid [data-home-app=blog-giris]').count(),0);
  await page.locator('#tb-grid [data-folder=blog]').click();
  await page.locator('#tf-grid [data-app=giris]').click();
  await page.locator('#pw-in').waitFor({timeout:8000});
  assert.equal(await page.locator('#compose-form').isVisible(),false);
  await page.goto(origin+'/?access-test=required#tablet',{waitUntil:'domcontentloaded'});
  await form.waitFor();
  await form.locator('#site-auth-close').click();
  await lock.click({timeout:8000});
  await form.getByRole('button',{name:'Giriş yap',exact:true}).waitFor({timeout:8000});
  assert.equal(await form.getByRole('button',{name:/misafir|guest/i}).count(),0);
  assert.equal(await page.locator('#tablet-dev .tb-screen.unlocked').count(),0);
  assert.equal(authCalls.length,width===390?4:3);
  assert.deepEqual(errors,[]);
  assert.deepEqual(missing,[]);
  await ctx.close();
  console.log('PASS global login and signup consent, tablet routing, Blog restriction and phone at '+width+'px');
 }
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
