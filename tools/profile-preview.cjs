/* Synthetic end-to-end tests only; no live account, image or provider write. */
const {chromium}=require('playwright');
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),origin='https://profiles.test',provider='https://hfckqnhdqsvfsteaicja.supabase.co';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2'};
const headers={'access-control-allow-origin':origin,'access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PUT,DELETE,OPTIONS'};
const bytes=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const output=process.env.PREVIEW_DIR;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
 for(const width of [320,390,1366]){
  const ctx=await browser.newContext({viewport:{width,height:880},reducedMotion:'reduce',serviceWorkers:'block'});
  const uid='10000000-0000-4000-8000-000000000002';
  const user={id:uid,aud:'authenticated',role:'authenticated',email:'profile-fixture@example.test',email_confirmed_at:'2026-12-20T12:00:00Z',user_metadata:{first_name:'Deniz',last_name:'Örnek'},app_metadata:{},is_anonymous:false};
  const ticket=()=>({access_token:bytes({alg:'HS256',typ:'JWT'})+'.'+bytes({sub:uid,exp:Math.floor(Date.now()/1000)+1800})+'.fixture',refresh_token:'fixture',expires_in:1800,token_type:'bearer',user});
  const avatarPath='/storage/v1/object/gk-profile-avatars/'+uid+'/avatar.webp';
  const photoBytes=await fs.readFile(path.join(root,'img/account-avatar-masculine-128.webp'));
  let remote=null,signedUp=null,operations=[];
  await ctx.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url()),p=u.pathname,m=req.method();
    if(u.origin===origin){
      let f=path.resolve(root,'.'+p);
      if(!f.startsWith(root+path.sep)&&f!==root)return route.abort();
      try{
        if((await fs.stat(f)).isDirectory())f=path.join(f,'index.html');
        return route.fulfill({body:await fs.readFile(f),contentType:mime[path.extname(f)]||'application/octet-stream'});
      }catch{return route.fulfill({status:404,body:'Missing'});}
    }
    if(u.origin!==provider)return route.abort();
    if(m==='OPTIONS')return route.fulfill({status:204,headers});
    const json=(v,status=200)=>route.fulfill({status,json:v,headers});
    if(p==='/auth/v1/signup'){signedUp=req.postDataJSON().data;Object.assign(user.user_metadata,signedUp);return json({...user,email_confirmed_at:null});}
    if(p==='/auth/v1/verify'||p==='/auth/v1/token')return json(ticket());
    if(p==='/auth/v1/user'){
      if(m==='PUT'){operations.push('choose');Object.assign(user.user_metadata,req.postDataJSON().data);}
      return json(user);
    }
    if(p==='/auth/v1/logout')return route.fulfill({status:204,headers});
    if(p.startsWith('/rest/v1/'))return json(p.endsWith('/blog_editor_can_edit')?false:[]);
    if(p.includes('/storage/v1/object/')){
      assert(p===avatarPath||p===avatarPath.replace('/object/','/object/authenticated/')||p==='/storage/v1/object/gk-profile-avatars',p);
      if(m==='GET'){
        operations.push('download');
        return remote?route.fulfill({status:200,body:remote,headers:{...headers,'content-type':'image/webp'}}):
          json({statusCode:'404',error:'Not found',message:'Object not found'},400);
      }
      if(m==='POST'){
        const data=req.postDataBuffer();assert(data.length<=512*1024);
        const start=data.indexOf(Buffer.from('RIFF'));assert(start>=0);
        assert.equal(data.subarray(start+8,start+12).toString(),'WEBP');
        const len=data.readUInt32LE(start+4)+8;
        remote=data.subarray(start,start+len);
        operations.push('upload');
        return json({Key:'gk-profile-avatars/'+uid+'/avatar.webp'});
      }
      if(m==='DELETE'){assert.deepEqual(req.postDataJSON().prefixes,[uid+'/avatar.webp']);remote=null;operations.push('remove');return json([]);}
    }
    return route.abort();
  });
  const page=await ctx.newPage(),errors=[];
  page.setDefaultTimeout(8500);page.on('pageerror',e=>errors.push(e.message));
  await page.goto(origin);
  const form=page.locator('#site-auth');
  await form.getByRole('button',{name:'Kayıt ol',exact:true}).click();
  await form.locator('[name=first_name]').fill('Deniz');
  await form.locator('[name=last_name]').fill('Örnek');
  await form.locator('[name=email]').fill(user.email);
  await form.locator('[name=password]').fill('Fixture-only-password-219!');
  await form.locator('[name=privacy_read]').check();
  assert.equal(await form.getByRole('link',{name:'KVKK',exact:true}).getAttribute('href'),'/yasal/uyelik/');
  assert.equal(await form.getByRole('link',{name:'Gizlilik',exact:true}).getAttribute('href'),'/yasal/');
  const avatar=form.locator('[name=phone_avatar]');
  assert.equal(await avatar.inputValue(),'');
  assert.equal(await avatar.locator('option').first().textContent(),'Belirtmek istemiyorum');
  if(width!==320)await avatar.selectOption('feminine');
  if(output&&width===390)await page.screenshot({path:path.join(output,'kayit-avatar.png'),animations:'disabled'});
  await form.getByRole('button',{name:'Doğrulama kodu gönder'}).click();
  await form.locator('[name=token]').fill('123456');
  await form.getByRole('button',{name:'E-postanı doğrula',exact:true}).click();
  await form.waitFor({state:'hidden'});
  assert.equal(signedUp.phone_avatar,width===320?undefined:'feminine');
  assert.equal(signedUp.gender,undefined);
  assert.equal(operations.length,0);
  const siteSettings=page.locator('#site-settings');
  const siteProfile=siteSettings.locator('[data-member-profile=site] .member-profile');
  assert.equal(await siteProfile.count(),0);
  await page.locator('#site-settings-open').click();
  await siteProfile.waitFor();
  assert.equal(await siteProfile.locator('.member-profile-name').textContent(),'Deniz Örnek');
  await siteProfile.locator('summary').click();
  assert.equal(await siteProfile.getByRole('button',{name:'Fotoğraf için izin ver'}).isVisible(),true);
  assert.equal(await siteProfile.locator('input[type=file]').isEnabled(),false);
  await siteSettings.locator('#ss-close').click();
  await siteProfile.waitFor({state:'detached'});
  await page.goto(origin+'/#tablet');
  let tab=page.locator('[data-member-profile=tablet] .member-profile');
  await page.locator('#tb-lock .lk-fp').click();
  await tab.waitFor();assert.equal(await tab.locator('.member-profile-name').textContent(),'Deniz Örnek');
  if(width===320){assert.equal(await tab.locator('.member-profile-mark').textContent(),'DÖ');}
  else assert.match(await tab.locator('.member-profile-mark img').getAttribute('src'),/feminine/);
  await tab.locator('summary').click();
  const upload=tab.locator('input[type=file]');
  assert.equal(await upload.isEnabled(),false);
  await upload.setInputFiles({name:'before-consent.webp',mimeType:'image/webp',buffer:photoBytes});
  assert(!operations.includes('upload'));
  await tab.getByRole('button',{name:'Fotoğraf için izin ver'}).click();
  assert.equal(await upload.isEnabled(),true);
  await upload.setInputFiles({name:'not-an-image.txt',mimeType:'text/plain',buffer:Buffer.from('abc')});
  await tab.getByText(/Geçerli bir JPG/).waitFor();
  assert(!operations.includes('upload'));
  await upload.setInputFiles({name:'own-image.webp',mimeType:'image/webp',buffer:photoBytes});
  await page.waitForFunction(()=>document.querySelector('[data-member-profile=tablet] img')?.getAttribute('src')?.startsWith('blob:'));
  await page.locator('#site-settings-open').click();
  await siteProfile.waitFor();
  assert.match(await siteProfile.locator('.member-profile-mark img').getAttribute('src'),/^blob:/u);
  if(output&&width===1366)await siteProfile.screenshot({path:path.join(output,'site-ayarlari-profil.png'),animations:'disabled'});
  await siteSettings.locator('#ss-close').click();
  await siteProfile.waitFor({state:'detached'});
  if(output&&width===1366){
    await page.locator('#bar').evaluate(b=>b.style.visibility='hidden');
    await tab.screenshot({path:path.join(output,'tablet-profili.png'),animations:'disabled'});
    await page.locator('#bar').evaluate(b=>b.style.removeProperty('visibility'));
  }
  await page.locator('#tb-grid [data-home-app=ayarlar]').click();
  const tabletAbout=page.locator('#ayarlar [data-virtual-rows]');
  await tabletAbout.getByText(user.email,{exact:true}).waitFor();
  const alias=await page.evaluate(()=>window.GKDeviceAuth.virtualIdentity());
  assert.match(alias.id,/^GK-[A-F0-9]{10}$/);
  assert(!Object.values(alias).some(v=>v.includes(uid)||v.includes('Deniz')));
  for(const value of Object.values(alias))await tabletAbout.getByText(value,{exact:true}).waitFor();
  await page.goto(origin+'/#cp-screen');
  const phone=page.locator('[data-member-profile=phone] .member-profile');
  await page.locator('#cp-lock .lk-fp').click();
  await phone.waitFor();
  assert.equal(await phone.locator('.member-profile-name').textContent(),'Deniz Örnek');
  assert.match(await phone.locator('.member-profile-mark img').getAttribute('src'),/^blob:/);
  assert.equal(await page.locator('.cp-head b').textContent(),'Geylani Karagenç');
  await phone.locator('summary').click();
  const oldRemote=Buffer.from(remote);
  const oldUrl=await phone.locator('.member-profile-mark img').getAttribute('src');
  const replacement=await fs.readFile(path.join(root,'img/account-avatar-feminine-128.webp'));
  await phone.locator('input[type=file]').setInputFiles({name:'replacement.webp',mimeType:'image/webp',buffer:replacement});
  await page.waitForFunction(url=>document.querySelector('[data-member-profile=phone] img')?.getAttribute('src')!==url,oldUrl);
  assert(remote&&!remote.equals(oldRemote));
  assert.equal(operations.filter(v=>v==='upload').length,2);
  await phone.locator('select').selectOption('masculine');
  await phone.getByText('Profil kaydedildi.',{exact:true}).waitFor();
  assert.equal(user.user_metadata.phone_avatar,'masculine');
  assert.match(await phone.locator('.member-profile-mark img').getAttribute('src'),/^blob:/);
  if(output&&width===390){
    await page.locator('#bar').evaluate(b=>b.style.visibility='hidden');
    await phone.screenshot({path:path.join(output,'telefon-profili.png'),animations:'disabled'});
    await page.locator('#bar').evaluate(b=>b.style.removeProperty('visibility'));
  }
  const phonePrefs=page.locator('#cp-settings');
  await phonePrefs.locator('summary').click();
  const phoneAbout=phonePrefs.locator('[data-virtual-rows]');
  await phoneAbout.getByText(user.email,{exact:true}).waitFor();
  for(const value of Object.values(alias))await phoneAbout.getByText(value,{exact:true}).waitFor();
  await phonePrefs.locator('.cp-panel-close').click();
  // Full navigation and reauthentication: the photo comes back from private storage.
  await page.goto(origin+'/?again#cp-screen');
  await form.locator('[name=email]').fill(user.email);
  await form.locator('[name=password]').fill('Fixture-only-password-219!');
  await form.getByRole('button',{name:'Giriş yap',exact:true}).click();
  await form.waitFor({state:'hidden'});
  assert.deepEqual(await page.evaluate(()=>window.GKDeviceAuth.virtualIdentity()),alias);
  await page.locator('#cp-lock .lk-fp').click();await phone.waitFor();
  await page.waitForFunction(()=>document.querySelector('[data-member-profile=phone] img')?.getAttribute('src')?.startsWith('blob:'));
  await phone.locator('summary').click();
  await phone.getByRole('button',{name:'Fotoğrafı ve izni kaldır'}).click();
  await page.waitForFunction(()=>document.querySelector('[data-member-profile=phone] img')?.getAttribute('src')?.includes('masculine'));
  assert.equal(remote,null);
  assert.equal(await phone.locator('input[type=file]').isEnabled(),false);
  await page.evaluate(()=>window.GKDeviceAuth.signOut());
  await page.locator('[data-member-profile=phone]').waitFor({state:'hidden'});
  assert.equal(await page.locator('[data-member-profile] img').count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert(operations.includes('remove')&&operations.includes('upload')&&operations.includes('choose'));
  assert.deepEqual(errors,[]);
  console.log('PASS '+width+'px optional signup avatar, private photo on tablet+phone, reload, remove and sign-out');
  await ctx.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
