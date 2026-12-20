/* Çevrimdışı destek. Yalnızca bu deponun kendi yollarına karışır:
   aynı alan adındaki başka projeler (/codlab/, /quatro-web/ ...) ve
   Supabase gibi dış adresler olduğu gibi ağdan gelir. */
'use strict';
var CACHE = 'gk-portfolio-v106';
function obsoletePortfolioCache(name) {
  return name !== CACHE && (name === 'gk-v1' || /^gk-portfolio-v[0-9]+$/.test(name));
}
var OWN = ['', 'index.html', '404.html', 'cv', 'projeler', 'sertifika', 'demos', 'quatro-store-demo', 'profesyonel', 'yasal',
  'css', 'js', 'fonts', 'img', 'favicon.ico', 'favicon.svg', 'site.webmanifest'];

function own(url) {
  if (url.origin !== self.location.origin) return false;
  return OWN.indexOf(url.pathname.split('/')[1]) !== -1;
}

/* aynı dosyanın eski ?v= sürümlerini at, yalnızca yenisi kalsın */
function put(cache, req, res) {
  var u = new URL(req.url);
  return cache.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      var ku = new URL(k.url);
      return ku.pathname === u.pathname && ku.search !== u.search;
    }).map(function (k) { return cache.delete(k); }));
  }).then(function () { return cache.put(req, res); }).catch(function () {});
}

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (cache) {
    return fetch('/', { cache: 'no-cache' }).then(function (res) {
      if (!res.ok) return;
      return res.clone().text().then(function (html) {
        var urls = [];
        html.replace(/<(?:link|script)\b[^>]*?\s(?:href|src)="([^"]+)"/g, function (_, v) {
          if (!/^(https?:|\/\/|data:|#)/.test(v)) urls.push(new URL(v, self.location.origin + '/').href);
          return '';
        });
        return cache.put('/', res).then(function () {
          return Promise.all(urls.map(function (u) {
            return fetch(u).then(function (r) { if (r.ok) return cache.put(u, r); }).catch(function () {});
          }));
        });
      });
    }).catch(function () {});
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (names) {
    return Promise.all(names.filter(obsoletePortfolioCache).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (!own(url)) return;

  /* Sayfalar: önce ağ, ardından bu URL’ye ait önbellek veya açık çevrimdışı yanıt. */
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (res) {
      if (res.ok) { var c = res.clone(); caches.open(CACHE).then(function (cache) { put(cache, new Request(url.origin + url.pathname), c); }); }
      return res;
    }).catch(function () {
      return caches.open(CACHE).then(function (cache) {
        return cache.match(url.origin + url.pathname);
      }).then(function (hit) {
        return hit || new Response(
          '<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Çevrimdışı · Offline</title>' +
          '<main><h1>Bu sayfa çevrimdışı açılamıyor</h1><p>Bağlantın geri gelince yeniden dene.</p>' +
          '<p lang="en">This page is not available offline. Please try again when connected.</p><p><a href="/">Ana sayfa / Home</a></p></main></html>',
          { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
        );
      });
    }));
    return;
  }

  /* dosyalar (css, js, yazı tipi, resim): önce kayıtlı kopya, arkada ağdan yenile */
  e.respondWith(caches.open(CACHE).then(function (cache) {
    return cache.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res.ok && res.type === 'basic') put(cache, req, res.clone());
        return res;
      });
      if (hit) { e.waitUntil(net.catch(function () {})); return hit; }
      return net;
    });
  }));
});
