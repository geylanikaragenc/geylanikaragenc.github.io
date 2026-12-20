const {chromium}=require('playwright');
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),origin='https://release.test';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2'};
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const width of [320,390,768,1366]){
  const ctx=await browser.newContext({viewport:{width,height:850},reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[],network=[];
  await ctx.addInitScript(()=>sessionStorage.setItem('booted','1'));
  await ctx.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if (u.origin!==origin) {
      network.push(u.pathname);
      if(u.pathname==='/rest/v1/blog_editor_posts')return route.fulfill({json:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey'}});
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
  assert.ok(network.every(url=>!/(auth\/v1|functions\/v1)/.test(url)),JSON.stringify(network));
  assert.deepEqual(errors,[]);
  assert.deepEqual(missing,[]);
  await ctx.close();
  console.log('PASS guest, owner entry, version, projects, Blog and phone at '+width+'px');
 }
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
