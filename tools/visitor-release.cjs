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
  const verified={id:'10000000-0000-4000-8000-000000000001',aud:'authenticated',role:'authenticated',email:'fixture@example.com',email_confirmed_at:'2026-12-20T12:00:00Z',user_metadata:{first_name:'Misafir',last_name:'Test'},app_metadata:{},is_anonymous:false};
  const headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'};
  const bits=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
  const fixtureSession={access_token:bits({alg:'HS256',typ:'JWT'})+'.'+bits({sub:verified.id,exp:Math.floor(Date.now()/1000)+3600})+'.fixture',refresh_token:'fixture',expires_in:3600,token_type:'bearer',user:verified};
  await ctx.addInitScript(()=>sessionStorage.setItem('booted','1'));
  await ctx.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if (u.origin!==origin) {
      network.push(u.pathname);
      if(u.pathname==='/rest/v1/blog_editor_posts')return route.fulfill({json:[],headers});
      if(u.hostname==='hfckqnhdqsvfsteaicja.supabase.co'&&u.pathname.startsWith('/auth/v1/')){
        if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
        authCalls.push({path:u.pathname,body:route.request().postDataJSON()});
        if(u.pathname==='/auth/v1/signup')return route.fulfill({json:{...verified,email_confirmed_at:null},headers});
        if(u.pathname==='/auth/v1/verify'||u.pathname==='/auth/v1/token')return route.fulfill({json:fixtureSession,headers});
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
  await page.goto(origin+'/#projeler',{waitUntil:'domcontentloaded'});
  const account=page.locator('#tb-auth-host');
  await account.getByRole('button',{name:'Giriş yap',exact:true}).waitFor({timeout:8000});
  assert.equal(await account.getByRole('button',{name:/misafir|guest/i}).count(),0);
  assert.equal(await page.locator('#tb-folder').isVisible(),false);
  assert.equal(authCalls.length,0);
  await account.locator('[name=email]').fill(verified.email);
  await account.locator('[name=password]').fill('Fixture-only-password-219!');
  await account.getByRole('button',{name:'Giriş yap',exact:true}).click();
  await page.locator('#tb-folder').waitFor({timeout:8000});
  assert.equal(authCalls[0].path,'/auth/v1/token');
  await page.goto(origin+'/#blog/hepsi',{waitUntil:'domcontentloaded'});
  await page.getByText('İlk yazı yolda.',{exact:true}).waitFor({timeout:8000});
  assert.equal(await page.locator('.gk-version').textContent(),'Sürüm 1.0.0');
  assert.equal(await page.locator('#blog-community').count(),0);
  await page.goto(origin+'/#projeler',{waitUntil:'domcontentloaded'});
  await page.getByText('QuaTro CodLab Lite',{exact:true}).filter({visible:true}).first().waitFor({timeout:8000});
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
  await page.locator('#lang-btn').evaluate(e=>e.click());
  assert.equal(await page.locator('.gk-version').textContent(),'Version 1.0.0');
  await page.goto(origin+'/#blog/giris',{waitUntil:'domcontentloaded'});
  await page.locator('#pw-in').waitFor({timeout:8000});
  assert.equal(await page.locator('#compose-form').isVisible(),false);
  assert.equal(authCalls.length,1);
  assert.ok(network.every(url=>!url.startsWith('/functions/v1/')),JSON.stringify(network));
  await page.goto(origin+'/?access-test=signup#tablet',{waitUntil:'domcontentloaded'});
  if ((await page.locator('html').getAttribute('lang')).startsWith('en')) await page.locator('#lang-btn').evaluate(e=>e.click());
  const lock=page.locator('#tb-lock .lk-fp');
  await lock.click({timeout:8000});
  const form=page.locator('#tb-auth-host');
  await form.getByRole('button',{name:'Giriş yap',exact:true}).waitFor({timeout:8000});
  await form.getByRole('button',{name:'Kayıt ol',exact:true}).click();
  await form.locator('[name=first_name]').fill('Misafir');
  await form.locator('[name=last_name]').fill('Test');
  await form.locator('[name=email]').fill(verified.email);
  await form.locator('[name=password]').fill('Fixture-only-password-219!');
  await form.getByRole('button',{name:'Doğrulama kodu gönder',exact:true}).click();
  await form.locator('[name=token]').waitFor({timeout:8000});
  assert.equal(authCalls[1].path,'/auth/v1/signup');
  assert.equal(authCalls[1].body.email,verified.email);
  await form.locator('[name=token]').fill('123456');
  await form.getByRole('button',{name:'E-postanı doğrula',exact:true}).click();
  await page.locator('#tb-home').waitFor({timeout:8000});
  assert.equal(await page.locator('#tb-hello-name').textContent(),'Misafir Test');
  assert.equal(authCalls[2].path,'/auth/v1/verify');
  assert.equal(await page.locator('#tb-grid [data-home-app=blog-giris]').count(),0);
  await page.locator('#tb-grid [data-folder=blog]').click();
  await page.locator('#tf-grid [data-app=giris]').click();
  await page.locator('#pw-in').waitFor({timeout:8000});
  assert.equal(await page.locator('#compose-form').isVisible(),false);
  await page.goto(origin+'/?access-test=required#tablet',{waitUntil:'domcontentloaded'});
  await lock.click({timeout:8000});
  await form.getByRole('button',{name:'Giriş yap',exact:true}).waitFor({timeout:8000});
  assert.equal(await form.getByRole('button',{name:/misafir|guest/i}).count(),0);
  assert.equal(await page.locator('#tablet-dev .tb-screen.unlocked').count(),0);
  assert.equal(authCalls.length,3);
  assert.deepEqual(errors,[]);
  assert.deepEqual(missing,[]);
  await ctx.close();
  console.log('PASS tablet login required, Blog owner entry only in folder, version and phone at '+width+'px');
 }
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
