/* E2E fixture server: only the local checkout is served. No production writes. */
const { chromium } = require('playwright');
const { createServer } = require('node:http');
const { readFile, stat } = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.pdf':'application/pdf','.woff2':'font/woff2'};
const server = createServer(async (req,res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    let file = path.resolve(root, '.'+pathname);
    if (!file.startsWith(root+path.sep) && file !== root) throw Error();
    if ((await stat(file)).isDirectory()) file = path.join(file,'index.html');
    res.writeHead(200, {'Content-Type':types[path.extname(file)] || 'application/octet-stream'});
    res.end(await readFile(file));
  } catch { if(!res.headersSent)res.writeHead(404);res.end(); }
});
const same = async (loc,attr,value) => assert.equal(await loc.getAttribute(attr),value);
const checkWidth = async(page) => assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth),true);
async function exercise(browser, base, viewport) {
  const ctx = await browser.newContext({viewport, reducedMotion:'reduce', serviceWorkers:'block'});
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e=>errors.push(e.message));
  let failBlog = false;
  await ctx.route('**/rest/v1/blog_posts?*', route=>route.fulfill({status:failBlog?503:200,json:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey'}}));
  await page.goto(base+'/#blog/hepsi');
  await page.getByText('İlk yazı yolda.',{exact:true}).waitFor();
  failBlog=true;
  await page.reload();
  const retry = page.getByRole('button',{name:'Yeniden dene'});
  await retry.waitFor();
  assert.equal(await page.getByText('İlk yazı yolda.',{exact:true}).count(),0);
  failBlog=false;
  await retry.click();
  await page.getByText('İlk yazı yolda.',{exact:true}).waitFor();

  await page.goto(base+'/');
  await page.locator('#lang-btn').click();
  assert.equal(await page.title(),'Geylani Karagenç · Cybersecurity and Software');
  await same(page.locator('#quick-cv'),'href','cv/Geylani-Karagenc-CV-EN.pdf');
  await same(page.locator('#iletisim a[download]'),'href','cv/Geylani-Karagenc-CV-EN.pdf');
  await page.locator('#lang-btn').click();
  await same(page.locator('#iletisim a[download]'),'href','cv/Geylani-Karagenc-CV.pdf');
  assert.equal(await page.locator('#work, #files, #fetch-projects, #ask').count(),0);
  assert.equal(await page.locator('.hero-in .ctas > a').count(),3);
  assert.equal(await page.locator('#projeler').count(),1);
  const social = await page.locator('#iletisim a[href^="https://"]').evaluateAll(all=>all.map(a=>a.href));
  assert.equal(new Set(social).size,social.length);
  if (viewport.width < 600) {
    await page.locator('#menu-btn').click();
    await same(page.locator('#menu-btn'),'aria-expanded','true');
    await page.locator('#nav-links a[href="#iletisim"]').click();
    await same(page.locator('#menu-btn'),'aria-expanded','false');
  }
  await checkWidth(page);

  await page.goto(base+'/#projeler/tablepay');
  const phone = page.locator('#tp-phone');
  await phone.getByText('Simülasyon · Gerçek ödeme yapılmaz.').waitFor();
  await phone.getByRole('button',{name:'Hesabı böl'}).click();
  assert.equal(await phone.locator('.ph-opts button').count(),4);
  await phone.getByRole('button',{name:'Eşit böl (3 kişi)'}).click();
  assert.deepEqual(await phone.locator('[data-amt]').evaluateAll(btns=>btns.map(b=>+b.dataset.amt)),[15334,15333,15333]);
  await phone.getByRole('button',{name:/1\. kişi/}).click();
  assert.match(await phone.locator('.ph-amt').innerText(),/153,34/);
  await phone.getByRole('button',{name:'Ödemeyi simüle et'}).click();
  await phone.getByText('Simülasyon tamamlandı',{exact:true}).waitFor();
  await phone.getByRole('button',{name:'Baştan'}).click();
  await phone.getByRole('button',{name:'Hesabı böl'}).click();
  await phone.getByRole('button',{name:'Serbest tutar'}).click();
  const amount=phone.getByLabel('Tutar (TL)');
  for(const invalid of ['0','460,01','12,345']){
    await amount.fill(invalid);
    await phone.getByRole('button',{name:'Devam et'}).click();
    await same(amount,'aria-invalid','true');
  }
  for(const valid of ['12,34','12.34','460']){
    await amount.fill(valid);
    await phone.getByRole('button',{name:'Devam et'}).click();
    assert.match(await phone.locator('.ph-amt').innerText(),valid==='460'?/460,00/:/12,34/);
    await phone.getByRole('button',{name:'Ödemeyi simüle et'}).click();
    await phone.getByRole('button',{name:'Baştan'}).click();
    await phone.getByRole('button',{name:'Hesabı böl'}).click();
    await phone.getByRole('button',{name:'Serbest tutar'}).click();
  }
  await checkWidth(page);

  await page.goto(base+'/demos/');
  await page.getByRole('link',{name:'Portföye dön'}).waitFor();
  await page.getByRole('link',{name:'English'}).click();
  await page.getByRole('link',{name:'Back to portfolio'}).waitFor();
  await page.getByRole('link',{name:'Football predictor'}).click();
  await page.getByRole('heading',{name:'Try the sample league'}).waitFor();
  assert.equal(await page.locator('input[type=email],input[type=password]').count(),0);
  await page.getByRole('button',{name:'Play as a guest'}).click();
  await page.locator('[data-p]').first().click();
  await page.reload();
  await page.getByText('1/8 picked',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Leave demo'}).click();
  await page.getByRole('button',{name:'Try sample admin'}).click();
  await page.getByRole('button',{name:'Admin',exact:true}).click();
  await page.getByRole('heading',{name:'Add a sample league message'}).waitFor();
  await page.goto(base+'/demos/consulting-site/');
  await page.getByText('Sample form only. No message will be sent. Use fictional details.').waitFor();
  await page.getByLabel('Sample name').fill('Sample Visitor');
  await page.getByLabel('Sample email').fill('sample@example.com');
  await page.getByRole('button',{name:'Test the form'}).click();
  await page.getByRole('status').getByText('Demo complete. No message was sent.').waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS: visitor flows at '+viewport.width+' px');
  await ctx.close();
}
async function offline(browser,base) {
  const ctx=await browser.newContext({reducedMotion:'reduce'});
  const page=await ctx.newPage();
  await ctx.route('**/rest/v1/blog_posts?*', route=>route.fulfill({json:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey'}}));
  await page.goto(base+'/404.html');
  await page.evaluate(()=>Promise.all(['another-app-v1','gk-v1'].map(key=>caches.open(key))));
  await page.goto(base+'/');
  await page.evaluate(async () => {
    // The production site registers automatically over HTTPS; this fixture uses loopback HTTP.
    await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error('No active service worker controller')), 8000);
        navigator.serviceWorker.addEventListener('controllerchange', () => { clearTimeout(timer); resolve(); }, { once:true });
      });
    }
  });
  const keys=await page.evaluate(()=>caches.keys());
  assert.ok(keys.includes('another-app-v1'));
  assert.ok(keys.includes('gk-portfolio-v2'), JSON.stringify(keys));
  assert.ok(!keys.includes('gk-v1'));
  await ctx.setOffline(true);
  const res=await page.goto(base+'/cv/');
  assert.equal(res.status(),503);
  await page.getByRole('heading',{name:'Bu sayfa çevrimdışı açılamıyor'}).waitFor();
  assert.ok(page.url().endsWith('/cv/'));
  await page.getByRole('link',{name:'Ana sayfa / Home'}).click();
  await page.locator('#lang-btn').waitFor();
  console.log('PASS: offline status, cached homepage and other app cache isolation');
  await ctx.close();
}
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
    const base='http://127.0.0.1:'+server.address().port;
    await exercise(browser,base,{width:1366,height:900});
    await exercise(browser,base,{width:390,height:844});
    await offline(browser,base);
  } finally {await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
