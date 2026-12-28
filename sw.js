/* Keeps a copy of the billing page on this PC, so it opens even without internet.
   Upload this file next to index.html (same folder on GitHub). It never touches bills or Google. */
var CACHE = 'pos-page-v1';
var PAGE = './';
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.add(new Request(PAGE, { cache: 'reload' })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n !== CACHE && n.indexOf('pos-page-') === 0; }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); }));
});
/* internet first (so a new version shows at once); the saved copy only when there is no answer */
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET' || r.mode !== 'navigate' || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(new Promise(function (done) {
    var finished = false;
    var saved = function () { return caches.match(PAGE).then(function (m) { if (m && !finished) { finished = true; done(m); } return m; }); };
    var slow = setTimeout(saved, 5000);
    fetch(r).then(function (res) {
      clearTimeout(slow);
      if (!res.ok) return saved().then(function (m) { if (!m && !finished) { finished = true; done(res); } });
      var path = new URL(r.url).pathname;
      if (/\/(index\.html)?$/.test(path)) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(PAGE, copy); }); }
      if (!finished) { finished = true; done(res); }
    }).catch(function () { clearTimeout(slow); saved().then(function (m) { if (!m && !finished) { finished = true; done(Response.error()); } }); });
  }));
});
