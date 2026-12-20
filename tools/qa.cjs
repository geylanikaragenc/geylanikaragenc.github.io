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
  await ctx.addInitScript(origin=>{if(location.origin===origin)try{localStorage.setItem('gk_device_display_v1','no')}catch{}},base);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e=>errors.push(e.message));
  let failBlog = false;
  await ctx.route('**/rest/v1/blog_editor_posts?*', route=>route.fulfill({status:failBlog?503:200,json:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey'}}));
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
  await page.locator('#lang-btn').evaluate(e=>e.click());
  assert.equal(await page.title(),'Geylani Karagenç · Cybersecurity and Software');
  assert.equal(await page.locator('#quick-cv').count(),0);
  await same(page.locator('#cp-docs a[download][hreflang=en]'),'href','cv/Geylani-Karagenc-CV-EN.pdf');
  await page.locator('#lang-btn').evaluate(e=>e.click());
  await same(page.locator('#cp-docs a[download][hreflang=tr]'),'href','cv/Geylani-Karagenc-CV.pdf');
  assert.equal(await page.locator('#work, #files, #fetch-projects, #ask').count(),0);
  assert.equal(await page.locator('.hero-in .ctas > a').count(),2);
  assert.equal(await page.locator('#projeler').count(),1);
  const social = await page.locator('#iletisim a[href^="https://"]').evaluateAll(all=>all.map(a=>a.href));
  assert.equal(new Set(social).size,social.length);
  if (viewport.width < 600) {
    await page.locator('#menu-btn').click();
    await same(page.locator('#menu-btn'),'aria-expanded','true');
    await page.locator('#nav-links a[href="#cp-screen"]').click();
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
async function about(browser, base, viewport) {
  const ctx=await browser.newContext({viewport, reducedMotion:'no-preference', serviceWorkers:'block'});
  await ctx.route('**/rest/v1/blog_editor_posts?*', route=>route.fulfill({json:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey'}}));
  await ctx.addInitScript(origin=>{if(location.origin===origin)try{localStorage.setItem('gk_device_display_v1','no')}catch{}},base);
  const page=await ctx.newPage();
  await page.addInitScript(()=>sessionStorage.setItem('booted','1'));
  await page.goto(base+'/#hakkimda');
  const app=page.locator('#ab-app'), lens=page.locator('.ab-lens'), desk=page.locator('#ab-pencere');
  const measurements=()=>page.evaluate(()=>{
    const b=s=>document.querySelector(s).getBoundingClientRect();
    const lens=b('.ab-lens'),icon=b('.ab-app-ic'),label=b('.ab-app-ad');
    const orbit=document.querySelector('#ab-yol'),mid=orbit.getPointAtLength(orbit.getTotalLength()/2);
    const style=getComputedStyle(document.querySelector('.ab-app-ad'));
    return {lens:lens.width,icon:icon.width,label:parseFloat(style.fontSize),line:style.textDecorationLine,shadow:style.boxShadow,
      orbit:Math.hypot(mid.x-188,mid.y-188),inside:icon.left>=lens.left&&icon.right<=lens.right&&label.left>=lens.left&&label.right<=lens.right&&label.bottom<=lens.bottom};
  });
  const closed=await measurements();
  assert.ok(closed.inside);
  assert.ok(Math.abs(closed.orbit-126)<1);
  assert.equal(closed.line,'none');
  assert.equal(closed.shadow,'none');
  if(process.env.QA_SCREENSHOTS&&viewport.width===390) await lens.screenshot({path:'/tmp/gk-lens-closed.png',animations:'disabled'});
  await page.locator('.ab-govde').evaluate(e=>e.addEventListener('animationstart', event=>{e.dataset.qaAnimation=event.animationName;}, {once:true}));
  await app.click();
  await page.waitForFunction(()=>document.querySelector('.ab-govde').dataset.qaAnimation==='ab-mercek-don');
  await same(app,'aria-expanded','true');
  await page.locator('#ab-pencere').waitFor({state:'visible'});
  await lens.evaluate(async e=>{await Promise.allSettled(e.getAnimations().map(a=>a.finished));});
  const opened=await measurements();
  assert.ok(opened.inside&&opened.lens<closed.lens);
  assert.ok(Math.abs(opened.icon/opened.lens-closed.icon/closed.lens)<.02);
  if(viewport.width<=760) assert.ok(Math.abs(opened.label/opened.lens-closed.label/closed.lens)<.004);
  const background=()=>desk.locator('.ab-oku').evaluate(e=>getComputedStyle(e).backgroundColor);
  const palettes=new Set();
  for(const id of ['light','dark','contrast','neon']){
    const button=desk.locator('[data-ab-theme="'+id+'"]');
    await button.click();
    await same(desk,'data-theme',id);
    await same(button,'aria-pressed','true');
    assert.equal(await desk.locator('[data-ab-theme][aria-pressed=true]').count(),1);
    palettes.add(await background());
  }
  assert.equal(palettes.size,4);
  const profile=desk.getByRole('button',{name:'Profil',exact:true});
  const term=desk.getByRole('button',{name:'Terminal',exact:true});
  await profile.click();
  await same(profile,'aria-pressed','true');
  await desk.getByRole('heading',{name:'Geylani Karagenç'}).waitFor();
  await term.click();
  await same(term,'aria-pressed','true');
  await desk.getByText('geylani karagenç',{exact:true}).waitFor();
  await profile.click();
  await checkWidth(page);
  if(process.env.QA_SCREENSHOTS&&viewport.width===390) await desk.screenshot({path:'/tmp/gk-lens-open.png',animations:'disabled'});
  await desk.getByRole('button',{name:'Kapat',exact:true}).click();
  await same(app,'aria-expanded','false');
  await page.reload();
  await same(desk,'data-theme','neon');
  await page.emulateMedia({reducedMotion:'reduce'});
  await app.click();
  assert.equal(await page.locator('.ab-govde').evaluate(e=>getComputedStyle(e).animationName),'none');
  console.log('PASS: lens geometry, motion and all four desktop modes at '+viewport.width+' px');
  await ctx.close();
}
async function notices(browser,base) {
  const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
  await ctx.route('**/rest/v1/blog_editor_posts?*',route=>route.fulfill({json:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey'}}));
  await ctx.addInitScript(origin=>{if(location.origin===origin)try{localStorage.setItem('gk_device_display_v1','no')}catch{}},base);
  const page=await ctx.newPage();
  await page.goto(base+'/#tablet');
  const lock=page.locator('#tb-lock'), summary=page.locator('#tb-notes'), screen=page.locator('#tablet-dev .tb-screen');
  await summary.getByText('3 duyuru var. Görmek için tabletin kilidini aç.',{exact:true}).waitFor();
  assert.equal(await lock.locator('a, [role=link]').count(),0);
  await summary.click();
  assert.match(page.url(),/#tablet$/);
  assert.equal(await screen.evaluate(e=>e.classList.contains('unlocked')),false);
  await lock.getByRole('button',{name:'Parmak iziyle kilidi aç'}).click();
  await lock.waitFor({state:'hidden'});
  await page.locator('#tb-name-input').fill('Test');
  await page.locator('#tb-name-form').getByRole('button',{name:'Devam et'}).click();
  await page.locator('#tb-announcements summary').click();
  const list=page.locator('#tb-note-list');
  assert.equal(await list.locator('li').count(),3);
  await list.locator('a').first().click();
  await page.waitForURL('**/#projeler/codlab');
  await page.goBack();
  await page.waitForURL('**/#tablet');
  await page.locator('#tb-lockbtn').click();
  await lock.waitFor({state:'visible'});
  await summary.click();
  assert.equal(await screen.evaluate(e=>e.classList.contains('unlocked')),false);
  console.log('PASS: tablet notice is noninteractive while locked and opens after fingerprint');
  await ctx.close();
}
async function shortcuts(browser,base,viewport) {
  const ctx=await browser.newContext({viewport,reducedMotion:'reduce',serviceWorkers:'block'});
  await ctx.route('**/rest/v1/blog_editor_posts?*',route=>route.fulfill({json:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey'}}));
  await ctx.addInitScript(origin=>{if(location.origin===origin)try{localStorage.setItem('gk_device_display_v1','no')}catch{}},base);
  const page=await ctx.newPage();
  await page.addInitScript(()=>localStorage.setItem('gk.achv', JSON.stringify({got:{first_flag:Date.now()},sets:{folders:['araclar']}})));
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/#tablet');
  const lock=page.locator('#tb-lock'),grid=page.locator('#tb-grid');
  await lock.getByRole('button',{name:'Parmak iziyle kilidi aç'}).click();
  await lock.waitFor({state:'hidden'});
  await page.locator('#tb-name-input').fill('Test');
  await page.locator('#tb-name-form').getByRole('button',{name:'Devam et'}).click();
  assert.equal(await grid.locator('[data-folder="araclar"]').count(),0);
  assert.equal(await grid.locator('[data-folder]').count(),5);
  assert.equal(await grid.locator('[data-home-app]').count(),9);
  await grid.getByRole('button',{name:'Başarımlar'}).click();
  await page.waitForURL('**/#basarim');
  await page.locator('#ac-body').getByText('İlk bayrak',{exact:true}).waitFor();
  assert.equal(await page.locator('#ac-body').getByText('Bulmacacı',{exact:true}).count(),0);
  await page.locator('#tb-back').click();
  await page.waitForURL('**/#tablet');
  await grid.getByRole('button',{name:'Ayarlar'}).click();
  await page.waitForURL('**/#ayarlar');
  assert.ok(await page.locator('#st-body button').count()>0);
  assert.equal(await page.getByText(/Hareketi azalt|Hareket azaltıldı|Reduce motion|Motion reduced/i).count(),0);
  await page.locator('#tb-back').click();
  await page.waitForURL('**/#tablet');
  assert.equal(await page.locator('#tq-in,#tq-res').count(),0);
  const shortcut=grid.getByRole('link',{name:/QuaTro Studios/});
  await same(shortcut,'href','https://quatrostudios.com/');
  await same(shortcut,'target','_blank');
  await grid.getByRole('button',{name:'Projeler',exact:true}).click();
  assert.deepEqual(await page.locator('#tf-grid [data-app]').evaluateAll(a=>a.map(e=>e.dataset.app)),['quatro','codlab']);
  await page.goto(base+'/#projeler/tablepay');
  await page.locator('#tp-phone').waitFor();
  await page.goto(base+'/#araclar/basarim');
  await page.waitForURL('**/#basarim');
  await page.goto(base+'/#araclar/terminal');
  await page.waitForURL('**/#tablet');
  assert.equal(await page.locator('#sh-body, #dc-body, #qk-body').count(),0);
  assert.equal(await page.locator('#term[role=dialog]').count(),1);
  assert.deepEqual(errors,[]);
  await checkWidth(page);
  console.log('PASS: standalone shortcuts, preserving badges, trimmed project folders, shortcuts at '+viewport.width+' px');
  await ctx.close();
}
async function games(browser,base,viewport,full) {
  const ctx=await browser.newContext({viewport,reducedMotion:'reduce',serviceWorkers:'block'});
  await ctx.route('**/rest/v1/blog_editor_posts?*',route=>route.fulfill({json:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey'}}));
  await ctx.addInitScript(origin=>{if(location.origin===origin)try{localStorage.setItem('gk_device_display_v1','no')}catch{}},base);
  const page=await ctx.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const ids=['g2048','mines','sudoku','kelime','blok','yilan','xox','hafiza','oltalama','sifre'];
  const visit=async id=>{
    await page.goto(base+'/#oyunlar/'+id);
    await page.locator('.gm-'+id).waitFor();
    assert.equal(await page.locator('dialog.gm-result[open]').count(),0);
  };
  for(const id of ids){await visit(id);await checkWidth(page);}
  if(!full){assert.deepEqual(errors,[]);console.log('PASS: all ten games open at '+viewport.width+' px');await ctx.close();return;}
  const dialog=page.locator('dialog.gm-result[open]');
  const result=async msg=>{
    await dialog.waitFor();
    assert.equal(await dialog.count(),1);
    assert.equal(await page.locator('.gm-end').count(),0);
    if(msg) assert.match(await dialog.locator('#gm-result-message').innerText(),msg);
    assert.ok(await dialog.evaluate(el=>el.matches(':modal')&&el.contains(document.activeElement)));
  };
  await visit('g2048');
  await page.evaluate(()=>{GamesCore.g2Move=()=>({board:Array(16).fill(2),gain:40,moved:true});GamesCore.g2CanMove=()=>false;});
  await page.locator('[data-g2-dir="L"]').click();
  await result(/Hamle kalmadı/);
  assert.equal(await page.locator('#g2-best').textContent(),'40');
  assert.equal(await dialog.locator('dd').first().textContent(),'40');
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'hidden'});
  assert.match(page.url(),/#oyunlar\/g2048$/);
  await page.locator('[data-result]').click();
  await result();
  await dialog.locator('[data-result-retry]').click();
  await dialog.waitFor({state:'hidden'});
  assert.equal(await page.locator('#g2-score').textContent(),'0');

  await visit('mines');
  await page.evaluate(()=>{GamesCore.mnReveal=s=>{s.mines=Array(s.w*s.h).fill(false);s.mines[0]=true;s.open[0]=true;s.boom=0;s.over=true};});
  await page.locator('[data-lv="hard"]').click();
  const zoom=page.locator('#mn-zoom');
  await zoom.click();await same(zoom,'aria-pressed','true');
  assert.ok(await page.locator('.mn-pan').evaluate(e=>e.scrollWidth>e.clientWidth));
  await zoom.click();await same(zoom,'aria-pressed','false');
  await page.locator('#mn-board [data-i="0"]').click();
  await result(/mayına/);
  await dialog.locator('[data-result-retry]').click();
  assert.equal(await page.locator('#mn-board [data-i]').count(),256);

  await visit('sudoku');
  await page.evaluate(()=>{const orig=GamesCore.sdNew;GamesCore.sdNew=()=>{const p=orig(48);p.puzzle=p.solution.slice();p.puzzle[0]=0;return p;};});
  await page.locator('[data-lv="easy"]').click();
  await page.locator('#sd-hint').click();
  await result(/çözdün/);
  await dialog.getByRole('button',{name:/Oyunlar/}).click();
  await page.waitForURL('**/#oyunlar');
  await dialog.waitFor({state:'hidden'});

  await visit('kelime');
  await page.evaluate(()=>{GamesCore.kwPick=()=> 'KİTAP';Games.start('kelime');});
  for(const c of 'KİTAP') await page.locator('[data-k="'+c+'"]').click();
  await page.locator('[data-k="ENTER"]').click();
  await result(/KİTAP/);

  await visit('blok');
  await page.evaluate(()=>{GamesCore.bkDrop=s=>{s.over=true;s.score=24;};});
  await page.locator('[data-b="L"]').click();
  const pause=page.locator('[data-round-pause]');
  await pause.click();await same(pause,'aria-pressed','true');
  await pause.click();await same(pause,'aria-pressed','false');
  await page.locator('[data-b="X"]').click();
  await result(/tepeye/);
  assert.equal(await page.locator('#bk-best').textContent(),'24');

  await visit('yilan');
  await page.evaluate(()=>{GamesCore.snakeStep=s=>Object.assign({},s,{score:5,over:true});});
  await page.locator('[data-d="R"]').click();
  await result(/çarptı/);
  assert.equal(await page.locator('#sn-best').textContent(),'5');

  await visit('xox');
  await page.evaluate(()=>{GamesCore.xoMove=b=>b.findIndex(v=>!v);});
  await page.locator('[data-lv="easy"]').click();
  for(const i of [0,4,8]){
    await page.locator('#xo-board [data-i="'+i+'"]').click();
    if(i!==8) await page.waitForFunction(()=>document.querySelector('#xo-board').getAttribute('aria-busy')==='false');
  }
  await result(/Kazandın/);
  assert.equal(await page.locator('#xo-you').textContent(),'1');
  await dialog.locator('[data-result-retry]').click();
  await dialog.waitFor({state:'hidden'});
  assert.equal(await page.locator('#xo-you').textContent(),'1');

  await visit('hafiza');
  await page.locator('[data-lv="easy"]').click();
  const data=await page.locator('#mm-grid .mm-card').evaluateAll(els=>els.map(el=>[el.getAttribute('data-i'),el.querySelector('.mm-face').textContent]));
  const pairs=Object.groupBy(data,row=>row[1]);
  for(const cards of Object.values(pairs)) for(const [id] of cards) await page.locator('#mm-grid [data-i="'+id+'"]').click();
  await result(/Hepsini/);

  await visit('oltalama');
  const count=Number((await page.locator('#ol-count').innerText()).split('/').pop());
  assert.ok(count>0);
  for(let i=0;i<count;i++) await page.locator('#ol-learn').click();
  await result(/tamamladın/);
  assert.equal(await dialog.locator('[data-result-retry]').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS: all ten games and nine completion flows, keyboard, replay and scores');
  await ctx.close();
}
async function skills(browser,base,viewport){
  const ctx=await browser.newContext({viewport,reducedMotion:'reduce',serviceWorkers:'block'});
  await ctx.route('**/rest/v1/blog_editor_posts?*',route=>route.fulfill({json:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey'}}));
  await ctx.addInitScript(origin=>{if(location.origin===origin)try{localStorage.setItem('gk_device_display_v1','no')}catch{}},base);
  const page=await ctx.newPage();
  await page.goto(base+'/#yetenekler');
  const choices=page.locator('#tf-grid [data-app]');
  assert.deepEqual(await choices.evaluateAll(nodes=>nodes.map(e=>e.dataset.app)),['sec','dev','ops','soft']);
  for(const id of ['sec','dev','ops','soft']){
    await choices.first().waitFor();
    await page.locator('#tf-grid [data-app="'+id+'"]').click();
    const panel=page.locator('#sk-grid article:visible');
    await panel.waitFor();
    await same(panel,'data-skill-theme',id);
    assert.ok(await panel.locator('.ska-list li').count()>0);
    assert.ok(await panel.locator('.ska-stats li').count()>0);
    if(id==='soft'){
      assert.equal(await panel.locator('.ska-n h3').count(),4);
      assert.equal(await panel.locator('.ska-n .ska-badge').filter({hasText:'Kişisel beceri'}).count(),4);
    }
    await checkWidth(page);
    await page.locator('#tb-back').click();
    await page.waitForURL('**/#yetenekler');
  }
  console.log('PASS: four skill apps share one layout at '+viewport.width+' px');
  await ctx.close();
}
async function tabletName(browser,base){
  const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',serviceWorkers:'block'});
  await ctx.route('**/rest/v1/blog_editor_posts?*',route=>route.fulfill({json:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey'}}));
  await ctx.addInitScript(origin=>{if(location.origin===origin)try{localStorage.setItem('gk_device_display_v1','no')}catch{}},base);
  const page=await ctx.newPage();
  const sent=[];page.on('request',r=>sent.push([r.url(),r.postData()]));
  const enter=async target=>target.locator('#tb-lock .lk-fp').click();
  await page.goto(base+'/#tablet');
  await enter(page);
  const field=page.locator('#tb-name-input');
  await field.fill('Mavi Misafir');
  await field.press('Enter');
  const title=page.locator('#tb-hello-title');
  await page.getByText('Mavi Misafir, zihnime ve hayatıma hoş geldin.',{exact:true}).waitFor();
  assert.equal(await field.inputValue(),'');
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('gk-tablet-name')),'Mavi Misafir');
  assert.equal(await page.evaluate(()=>Object.values(localStorage).some(x=>x.includes('Mavi Misafir'))),false);

  await page.locator('#tb-lockbtn').click();
  assert.ok(!(await title.textContent()).includes('Misafir'));
  await enter(page);
  await title.waitFor({state:'visible'});
  assert.equal(await field.isVisible(),false);
  await page.reload();
  await enter(page);
  await title.waitFor();
  assert.ok((await title.textContent()).startsWith('Mavi Misafir,'));

  const other=await ctx.newPage();
  await other.goto(base+'/#tablet');
  await enter(other);
  await other.locator('#tb-name-input').waitFor();
  assert.equal(await other.locator('#tb-name-input').inputValue(),'');
  await other.close();
  const popupEvent=page.waitForEvent('popup');
  await page.evaluate(url=>{window.open(url,'_blank');},base+'/#tablet');
  const popup=await popupEvent;
  await popup.waitForLoadState();
  assert.deepEqual(await popup.evaluate(()=>[performance.getEntriesByType('navigation')[0]?.type,sessionStorage.getItem('gk-tablet-name'),!!window.opener]),['navigate',null,true]);
  await enter(popup);
  await popup.locator('#tb-name-input').waitFor();
  assert.equal(await popup.evaluate(()=>sessionStorage.getItem('gk-tablet-name')),null);
  await popup.close();
  assert.ok((await title.textContent()).startsWith('Mavi Misafir,'));
  assert.ok(!JSON.stringify(sent).includes('Mavi Misafir'));
  assert.match(page.url(),/#tablet$/);
  console.log('PASS: tab-only greeting across relock/reload, independent new tab, no server requests with the name');
  await ctx.close();
}
async function contactPhone(browser,base,viewport){
  const ctx=await browser.newContext({viewport,reducedMotion:'reduce',serviceWorkers:'block'});
  await ctx.route('**/rest/v1/blog_editor_posts?*',route=>route.fulfill({json:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey'}}));
  await ctx.addInitScript(origin=>{if(location.origin===origin)try{localStorage.setItem('gk_device_display_v1','no')}catch{}},base);
  const page=await ctx.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/#iletisim');
  const phone=page.locator('.cphone'), lock=phone.locator('#cp-lock');
  await lock.getByRole('button',{name:'Parmak iziyle kilidi aç'}).click();
  const input=phone.locator('#cp-name-input');
  await input.fill('Telefon Misafiri');
  await input.press('Enter');
  await phone.getByText('Hoş geldin, Telefon Misafiri.',{exact:true}).waitFor();
  await lock.waitFor({state:'hidden'});
  assert.equal(await phone.locator('.cp-acts > :is(a,details,button)').count(),14);
  assert.equal(await phone.locator('.cgrid').count(),0);
  await page.waitForFunction(()=>document.querySelector('.cphone img.cp-av')?.naturalWidth===256);
  const mail=phone.locator('#cp-mail summary');
  await mail.click();
  assert.equal(await phone.locator('#cp-mail a[href^=mailto]').count(),2);
  await phone.getByRole('link',{name:'Kişisel',exact:true}).waitFor();
  await phone.getByRole('link',{name:'Okul',exact:true}).press('Escape');
  assert.equal(await phone.locator('#cp-mail').evaluate(e=>e.open),false);
  await phone.locator('#cp-dial summary').click();
  await phone.locator('#cp-dial a[href^="tel:"]').waitFor();
  await phone.locator('#cp-docs summary').click();
  assert.equal(await phone.locator('#cp-docs a[download]').count(),2);
  await phone.locator('#cp-settings summary').click();
  await phone.locator('[name=cp-theme][value=light]').check();
  await phone.locator('[name=cp-lang][value=en]').check();
  await same(phone,'data-theme','light');
  await same(phone,'lang','en');
  assert.equal(await page.locator('html').getAttribute('lang'),'tr');
  await phone.getByText('Documents',{exact:true}).waitFor();
  await phone.locator('#cp-home-lock').click();
  await lock.getByRole('button',{name:'Unlock with fingerprint'}).waitFor();
  assert.equal(await phone.locator('#cp-dial a[href^="tel:"]').count(),0);
  await lock.getByRole('button',{name:'Unlock with fingerprint'}).click();
  await phone.getByText('Welcome, Telefon Misafiri.',{exact:true}).waitFor();
  await lock.waitFor({state:'hidden'});
  assert.equal(await page.locator('#tablet-dev .tb-screen.unlocked').count(),0);
  assert.equal(await page.evaluate(()=>sessionStorage.getItem('gk-tablet-name')),null);
  await checkWidth(page);
  assert.deepEqual(errors,[]);
  console.log('PASS: independent phone apps, settings, greeting and photo at '+viewport.width+' px');
  await ctx.close();
}
async function permissionsAndRocket(browser,base){
  const ctx=await browser.newContext({viewport:{width:390,height:780},reducedMotion:'reduce',serviceWorkers:'block'});
  await ctx.route('**/rest/v1/blog_editor_posts?*',route=>route.fulfill({json:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey'}}));
  await ctx.addInitScript(() => {
    const state={reads:0, online:true};
    const conn=new EventTarget();conn.type='wifi';
    const battery=new EventTarget();battery.level=.47;battery.charging=false;
    for(const [key,read] of Object.entries({onLine:()=>state.online,connection:()=>conn,getBattery:()=>()=>Promise.resolve(battery)})){
      Object.defineProperty(Navigator.prototype,key,{configurable:true,get(){state.reads++;return read();}});
    }
    window._qaDevice={state,conn,battery};
  });
  const page=await ctx.newPage();
  await page.goto(base+'/');
  const notice=page.locator('#device-consent'), reads=()=>page.evaluate(()=>window._qaDevice.state.reads);
  await notice.waitFor();
  await page.evaluate(()=>document.dispatchEvent(new CustomEvent('gk:device-consent',{detail:{allowed:true}})));
  assert.equal(await reads(),0);
  await notice.locator('#device-decline').click();
  await notice.waitFor({state:'hidden'});
  assert.equal(await reads(),0);
  const tablet=page.locator('#tablet-dev [data-device-status]');
  const mock=page.locator('#device-tablet-details');
  await tablet.locator('[data-device-net]').click();
  await mock.getByText('Kendi cihazın',{exact:true}).waitFor();
  await tablet.locator('[data-device-charge]').click();
  await mock.getByText('Sanal şarj',{exact:true}).waitFor();
  await tablet.locator('[data-device-charge]').press('Escape');
  await mock.waitFor({state:'hidden'});
  assert.equal(await reads(),0);
  await page.locator('#device-preferences').click();
  await notice.locator('#device-allow').click();
  await page.waitForFunction(()=>[...document.querySelectorAll('[data-device-battery]')].every(el=>el.textContent.includes('47')));
  assert.ok(await reads()>0);
  await page.evaluate(()=>{window._qaDevice.battery.level=.83;window._qaDevice.battery.dispatchEvent(new Event('levelchange'));});
  await page.waitForFunction(()=>[...document.querySelectorAll('[data-device-battery]')].every(el=>el.textContent.includes('83')));
  await page.locator('#device-preferences').click();
  await notice.locator('#device-decline').click();
  await notice.waitFor({state:'hidden'});
  assert.equal(await page.locator('#tablet-dev .device-status.is-virtual').count(),1);
  const count=await reads();
  await page.evaluate(()=>{window.dispatchEvent(new Event('offline'));window._qaDevice.battery.dispatchEvent(new Event('levelchange'));});
  assert.equal(await reads(),count);
  assert.equal(await page.locator('.foot nav, .foot a[href="#top"]').count(),0);
  assert.equal(await page.locator('.hero-in .ctas a').count(),2);
  await page.evaluate(()=>window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
  await page.locator('#top-rocket').press('Enter');
  await page.waitForFunction(()=>window.scrollY<5);
  await page.waitForFunction(()=>document.querySelector('#rocket-scene').dataset.phase === 'home');
  assert.equal(await page.locator('#rocket-scene').isVisible(),true);
  console.log('PASS: real status gated by consent and cleared on revoke; footer and reduced-motion rocket');
  await ctx.close();
}
async function utilityPanels(browser,base,width) {
  const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',serviceWorkers:'block'});
  await ctx.route('**/rest/v1/blog_editor_posts?*',route=>route.fulfill({json:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey'}}));
  await ctx.addInitScript(()=>localStorage.setItem('gk_device_display_v1','no'));
  const page=await ctx.newPage();
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.goto(base+'/');
  await page.locator('#tb-lock .lk-fp').click();
  await page.locator('#tb-name-input').fill('Misafir');
  await page.locator('#tb-name-input').press('Enter');
  for(const [key,label] of [['notes','Notlar'],['todo','Yapılacaklar'],['clock','Saat'],['calendar','Takvim']]){
    await page.locator('#tb-grid [data-home-app="utility-'+key+'"]').click();
    assert.equal(await page.locator('#tb-app-title').textContent(),label);
    await page.locator('#utility-'+key+' .productivity-host > *').first().waitFor();
    await page.locator('#tb-back').click();
  }
  const phone=page.locator('.cphone');
  await phone.locator('#cp-lock .lk-fp').click();
  await phone.locator('#cp-name-input').fill('Misafir');
  await phone.locator('#cp-name-input').press('Enter');
  for(const [key,label] of [['notes','Notlar'],['todo','Yapılacaklar'],['clock','Saat'],['calendar','Takvim']]){
    await phone.locator('[data-phone-utility="'+key+'"]').click();
    assert.equal(await phone.locator('#cp-utility-title').textContent(),label);
    await phone.locator('[data-utility-content] > *').first().waitFor();
    await page.keyboard.press('Escape');
    await phone.locator('#cp-utility').waitFor({state:'hidden'});
  }
  assert.deepEqual(errors,[]);
  console.log('PASS: all four apps integrated in both devices @'+width);
  await ctx.close();
}
async function phoneAlignment(browser,base,width) {
  const ctx=await browser.newContext({viewport:{width,height:850},isMobile:true,hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
  await ctx.route('**/rest/v1/blog_editor_posts?*',route=>route.fulfill({json:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey'}}));
  await ctx.addInitScript(()=>localStorage.setItem('gk_device_display_v1','no'));
  const page=await ctx.newPage();
  await page.goto(base+'/#cp-screen');
  const phone=page.locator('.cphone');
  await phone.locator('#cp-lock .lk-fp').tap();
  await phone.locator('#cp-name-input').fill('Misafir');
  await phone.locator('#cp-name-input').press('Enter');
  await phone.locator('.cp-screen.unlocked').waitFor();
  const measure=()=>phone.locator('.cp-acts').evaluate(grid=>[...grid.children].map(el=>{
    const tile=el.matches('details')?el.querySelector('summary'):el;
    const a=tile.getBoundingClientRect(),b=tile.querySelector('svg').getBoundingClientRect(),label=tile.querySelector('span');
    return {x:a.x,y:a.y,w:a.width,h:a.height,icon:b.y-a.y,labelOverflow:label.scrollWidth-label.clientWidth};
  }));
  const baseline=await measure();assert.equal(baseline.length,14);
  for(let i=0;i<baseline.length;i++){
    const a=baseline[i], b=baseline[i-i%3];
    assert.ok(Math.abs(a.y-b.y)<1&&Math.abs(a.icon-b.icon)<1&&Math.abs(a.h-b.h)<1&&Math.abs(a.w-b.w)<1,JSON.stringify({i,a,b}));
    assert.ok(a.h>=68&&a.labelOverflow<=1,JSON.stringify({i,a}));
  }
  for(const key of ['cp-mail','cp-dial','cp-docs','cp-settings']){
    await phone.locator('#'+key+' summary').tap();
    const ctl=phone.locator('#'+key+' .cp-panel-close');await ctl.waitFor();
    assert.deepEqual(await measure(),baseline,'Opening '+key+' should not move the grid');
    const drawer=await ctl.evaluate(el=>{
      const panel=el.parentElement.getBoundingClientRect(),screen=el.closest('.cp-screen').getBoundingClientRect();
      return [panel.x>=screen.x,panel.right<=screen.right,panel.y>=screen.y,panel.bottom<=screen.bottom];
    });
    assert.deepEqual(drawer,[true,true,true,true]);
    await ctl.tap();await ctl.waitFor({state:'hidden'});
  }
  console.log('PASS: phone tiles stay aligned and drawers remain inside device @'+width);
  await ctx.close();
}
async function siteSound(browser,base){
  const ctx=await browser.newContext({viewport:{width:390,height:800},reducedMotion:'reduce',serviceWorkers:'block'});
  await ctx.route('**/rest/v1/blog_editor_posts?*',route=>route.fulfill({json:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey'}}));
  await ctx.addInitScript(() => {
    localStorage.setItem('gk_device_display_v1','no');localStorage.removeItem('gk_site_sounds_v1');
    window._audioQa={contexts:0,notes:0};
    const param=()=>({value:0,setTargetAtTime(){},setValueAtTime(){},exponentialRampToValueAtTime(){}});
    const node=()=>({gain:param(),connect(target){return target},disconnect(){}});
    window.AudioContext=class {
      constructor(){window._audioQa.contexts++;this.state='suspended';this.currentTime=0;this.destination=node();}
      createGain(){return node();}
      createOscillator(){return {...node(),frequency:param(),start(){window._audioQa.notes++;},stop(){}};}
      async resume(){this.state='running';}
    };
  });
  const page=await ctx.newPage();
  await page.goto(base+'/');
  const cue=id=>page.evaluate(name=>document.dispatchEvent(new CustomEvent('gk:audio-cue',{detail:{id:name}})),id);
  await cue('launch');
  assert.deepEqual(await page.evaluate(()=>window._audioQa),{contexts:0,notes:0});
  await page.locator('#menu-btn').click();
  await page.locator('#site-settings-open').click();
  const dlg=page.locator('#site-settings');await dlg.waitFor();
  const sound=dlg.locator('#ss-sound');
  await sound.check();
  assert.equal(await page.evaluate(()=>window.GKSoundControl.enabled),true);
  await cue('launch');
  assert.ok(await page.evaluate(()=>window._audioQa.notes)>0);
  await page.evaluate(()=>window.GKSoundControl.setVolume(0));
  const count=await page.evaluate(()=>window._audioQa.notes);
  await cue('land');
  assert.equal(await page.evaluate(()=>window._audioQa.notes),count);
  await sound.uncheck();
  assert.equal(await page.evaluate(()=>window.GKSoundControl.enabled),false);
  await dlg.locator('#ss-close').click();
  console.log('PASS: global sound starts muted and follows explicit user settings');
  await ctx.close();
}
async function deviceSettingsIsolation(browser,base) {
  const ctx=await browser.newContext({viewport:{width:390,height:850},reducedMotion:'reduce',serviceWorkers:'block'});
  await ctx.route('**/rest/v1/blog_editor_posts?*',route=>route.fulfill({json:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey'}}));
  await ctx.addInitScript(()=>localStorage.setItem('gk_device_display_v1','no'));
  const page=await ctx.newPage();const errs=[];page.on('pageerror',e=>errs.push(e.message));
  await page.goto(base+'/');
  const nav=page.locator('#menu-btn'), settings=page.locator('#site-settings-open');
  await nav.click();await settings.click();
  await page.locator('#ss-language').selectOption('en');await page.locator('#ss-theme').selectOption('light');
  await page.locator('#ss-notices').uncheck();
  assert.equal(await page.locator('html').getAttribute('lang'),'en');
  assert.match(await page.locator('html').getAttribute('class'),/light/);
  await same(page.locator('#tablet-dev'),'lang','tr');await same(page.locator('#tablet-dev'),'data-tab-theme','dark');
  const phone=page.locator('.cphone');
  await same(phone,'lang','tr');await same(phone,'data-theme','dark');
  assert.equal(await page.locator('#ticker').evaluate(n=>n.hidden),true);
  assert.equal(await page.locator('#tb-announcements').evaluate(n=>n.hidden),false);
  await page.locator('#ss-close').click();
  await page.locator('#tb-lock .lk-fp').click();
  await page.locator('#tb-name-input').fill('Misafir');await page.locator('#tb-name-input').press('Enter');
  await page.locator('[data-home-app="ayarlar"]').click();
  await page.locator('input[name="st-lang"][value="en"]').evaluate(n=>n.click());
  await page.locator('#st-body h2').getByText('Tablet settings').waitFor();
  await page.locator('input[name="st-theme"][value="light"]').evaluate(n=>n.click());
  await same(page.locator('#tablet-dev'),'data-tab-theme','light');
  await page.locator('input[name="st-notices"]').uncheck();
  assert.equal(await page.locator('#tb-announcements').evaluate(n=>n.hidden),true);
  await page.locator('input[name="st-audio"]').check();
  assert.deepEqual(await page.evaluate(()=>['site','tablet','phone'].map(x=>window.GKSoundControl.enabledFor(x))),[false,true,false]);
  await same(phone,'lang','tr');await same(phone,'data-theme','dark');
  await phone.locator('#cp-lock .lk-fp').click();
  await phone.locator('#cp-name-input').fill('Misafir');await phone.locator('#cp-name-input').press('Enter');
  await phone.locator('#cp-settings summary').click();
  await phone.locator('input[name="cp-lang"][value="en"]').check();
  await phone.locator('input[name="cp-theme"][value="light"]').check();
  await phone.locator('#cp-sound').check();
  await same(phone,'lang','en');await same(phone,'data-theme','light');
  assert.deepEqual(await page.evaluate(()=>['site','tablet','phone'].map(x=>window.GKSoundControl.enabledFor(x))),[false,true,true]);
  await page.keyboard.press('Escape');
  await nav.click();await settings.click();
  await page.locator('#ss-language').selectOption('tr');await page.locator('#ss-theme').selectOption('dark');
  await page.locator('#ss-close').click();
  await same(page.locator('#tablet-dev'),'lang','en');await same(page.locator('#tablet-dev'),'data-tab-theme','light');
  await same(phone,'lang','en');await same(phone,'data-theme','light');
  await page.reload();
  await same(page.locator('#tablet-dev'),'lang','en');await same(page.locator('#tablet-dev'),'data-tab-theme','light');
  await same(phone,'lang','en');await same(phone,'data-theme','light');
  assert.deepEqual(errs,[]);console.log('PASS: independent site/tablet/phone languages, themes, sounds and announcements across reload');
  await ctx.close();
}
async function offline(browser,base) {
  const ctx=await browser.newContext({reducedMotion:'reduce'});
  await ctx.addInitScript(origin=>{if(location.origin===origin)try{localStorage.setItem('gk_device_display_v1','no')}catch{}},base);
  const page=await ctx.newPage();
  await ctx.route('**/rest/v1/blog_editor_posts?*', route=>route.fulfill({json:[],headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey'}}));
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
  const cacheName = (await readFile(path.join(root, 'sw.js'), 'utf8')).match(/var CACHE = '(gk-portfolio-v[0-9]+)'/);
  assert.ok(cacheName, 'No versioned portfolio cache found in sw.js');
  assert.ok(keys.includes(cacheName[1]), JSON.stringify(keys));
  assert.ok(!keys.includes('gk-v1'));
  await ctx.setOffline(true);
  const res=await page.goto(base+'/cv/');
  assert.equal(res.status(),503);
  await page.getByRole('heading',{name:'Bu sayfa çevrimdışı açılamıyor'}).waitFor();
  assert.ok(page.url().endsWith('/cv/'));
  await page.getByRole('link',{name:'Ana sayfa / Home'}).click();
  await page.locator('#lang-btn').waitFor({state:"attached"});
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
    for(const width of [320,390,1366]) await about(browser,base,{width,height:900});
    await notices(browser,base);
    await shortcuts(browser,base,{width:320,height:568});
    await shortcuts(browser,base,{width:1366,height:900});
    await games(browser,base,{width:320,height:700},false);
    await games(browser,base,{width:390,height:844},true);
    await skills(browser,base,{width:320,height:700});
    await skills(browser,base,{width:1366,height:900});
    await tabletName(browser,base);
    await contactPhone(browser,base,{width:320,height:700});
    await contactPhone(browser,base,{width:1366,height:900});
    await permissionsAndRocket(browser,base);
    await siteSound(browser,base);
    await utilityPanels(browser,base,320);
    await utilityPanels(browser,base,1366);
    for(const width of [320,375,390,430]) await phoneAlignment(browser,base,width);
    await deviceSettingsIsolation(browser,base);
    await offline(browser,base);
  } finally {await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
