'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json'};
const hits=new Map();
const server=http.createServer((req,res)=>{
  try {
    const u=new URL(req.url,'http://localhost');
    hits.set(u.pathname,(hits.get(u.pathname)||0)+1);
    let f=path.resolve(root,'.'+decodeURIComponent(u.pathname));
    if(!f.startsWith(root+path.sep)&&f!==root)return res.writeHead(403).end();
    if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');
    res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-cache'});
    fs.createReadStream(f).pipe(res);
  }catch{res.writeHead(404).end();}
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
  try{
    const ctx=await browser.newContext({serviceWorkers:'allow',reducedMotion:'reduce'});
    await ctx.route('https://**/*',route=>route.abort());
    const page=await ctx.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base);
    await page.locator('#name').waitFor();
    await page.evaluate(async()=>{await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;});
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    const css='/css/portfolio.bundle.css', js='/js/main.js';
    assert.ok(hits.get(css)>=1&&hits.get(js)>=1);
    const before=[hits.get(css),hits.get(js)];
    await page.goto(base+'/#tablet',{waitUntil:'load'});
    assert.deepEqual([hits.get(css),hits.get(js)],before,'Repeated visits should not fetch versioned bundle/scripts again');
    await ctx.setOffline(true);
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#name').waitFor();
    await page.locator('#tb-lock .lk-fp').waitFor();
    assert.equal(await page.locator('html').getAttribute('lang'),'tr');
    assert.deepEqual(errors,[]);
    console.log('PASS installed offline shell; warm versioned CSS/JS no network; offline home and tablet shell, no page errors');
    await ctx.close();
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1;});
