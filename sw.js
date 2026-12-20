/* Portfolio only: requests for independent apps and external services stay on the network. */
'use strict';
const CACHE = 'gk-portfolio-v108';
const OWN = ['', 'index.html', '404.html', 'cv', 'projeler', 'sertifika', 'demos', 'quatro-store-demo', 'profesyonel', 'yasal',
  'css', 'js', 'fonts', 'img', 'favicon.ico', 'favicon.svg', 'site.webmanifest'];
const origin = self.location.origin;
const own = url => url.origin === origin && OWN.indexOf(url.pathname.split('/')[1]) !== -1;
const versioned = url => /\.(?:m?js|css)$/i.test(url.pathname) && url.searchParams.has('v');
const freshRequest = req => req.cache === 'reload' || req.cache === 'no-cache' || req.cache === 'no-store';
const oldCache = name => name !== CACHE && (name === 'gk-v1' || /^gk-portfolio-v[0-9]+$/.test(name));

function shellAssets(html) {
  const out = new Set();
  for (const [tag, type] of html.matchAll(/<(script|link)\b[^>]*>/gi)) {
    if (type === 'link' && !/\brel="stylesheet"/i.test(tag) && !/\brel="preload"[^>]+\bas="font"/i.test(tag)) continue;
    const attr = tag.match(type === 'script' ? /\bsrc="([^"]+)"/i : /\bhref="([^"]+)"/i);
    if (!attr) continue;
    const url = new URL(attr[1], origin + '/');
    if (own(url)) out.add(url.href);
  }
  return [...out];
}
async function prewarm(cache, urls) {
  let next = 0;
  async function lane() {
    while (next < urls.length) {
      const url = urls[next++];
      const res = await fetch(url, {cache:'reload'});
      if (!res.ok) throw Error('Portfolio shell not ready');
      await cache.put(url, res);
    }
  }
  // Install happens at idle, but don't compete with the visitor's next action.
  await Promise.all(Array.from({length: Math.min(4, urls.length)}, lane));
}
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const index = await fetch(origin + '/', {cache:'reload'});
    if (!index.ok) throw Error('Portfolio homepage not ready');
    const urls = shellAssets(await index.clone().text());
    if (!urls.length) throw Error('Portfolio shell missing');
    await prewarm(cache, urls);
    await cache.put(origin + '/', index);
    // Keep the previous worker until the new offline shell is complete.
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(oldCache).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
const offline = () => new Response(
  '<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Çevrimdışı · Offline</title>' +
  '<main><h1>Bu sayfa çevrimdışı açılamıyor</h1><p>Bağlantın geri gelince yeniden dene.</p>' +
  '<p lang="en">This page is not available offline. Please try again when connected.</p><p><a href="/">Ana sayfa / Home</a></p></main></html>',
  {status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}
);
self.addEventListener('fetch', event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== 'GET' || !own(url) || req.headers.has('range')) return;
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE), key = origin + url.pathname;
      try {
        const res = await fetch(req);
        if (res.ok) event.waitUntil(cache.put(key,res.clone()).catch(()=>{}));
        return res;
      } catch (_) {
        return await cache.match(key) || offline();
      }
    })());
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE), hit = await cache.match(req);
    // An explicit version is the cache key. Don't download it again on every visit.
    if (hit && versioned(url) && !freshRequest(req)) return hit;
    const net = fetch(req).then(res => {
      if (res.ok && res.type === 'basic') event.waitUntil(cache.put(req,res.clone()).catch(()=>{}));
      return res;
    });
    if (hit && !freshRequest(req)) {
      event.waitUntil(net.catch(()=>{}));
      return hit;
    }
    try { return await net; } catch (error) { if(hit)return hit; throw error; }
  })());
});
