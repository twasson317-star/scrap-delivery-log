/* Scrap Delivery Log - offline support.
   This file must sit next to index.html on the site. It keeps a copy of
   the app on the phone so the app opens with no signal. */
var CACHE = 'scrap-log-v1';
var PAGE = self.registration.scope;          // the app's address, e.g. https://site/

// A page that was reached through a redirect cannot be handed back for a
// page load, so rebuild it as a plain response first.
function plain(res) {
  if (!res.redirected) return Promise.resolve(res);
  return res.blob().then(function (b) {
    return new Response(b, { status: res.status, statusText: res.statusText, headers: res.headers });
  });
}
function stamp(res) { return res.headers.get('etag') || res.headers.get('last-modified') || ''; }

function fetchPage() {
  return fetch(PAGE, { cache: 'no-store' }).then(function (res) {
    if (!res.ok) throw new Error('page ' + res.status);
    return plain(res);
  });
}

self.addEventListener('install', function (e) {
  e.waitUntil(
    fetchPage()
      .then(function (res) { return caches.open(CACHE).then(function (c) { return c.put(PAGE, res); }); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (keys) { return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); })
      .then(function () { return self.clients.claim(); })
  );
});

// The app page always comes from the copy on the phone, so it opens at
// once whether or not there is a signal. Everything else goes to the network.
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.searchParams.has('ping')) return;                 // the app's connection check
  var scopePath = new URL(PAGE).pathname;
  var isPage = req.mode === 'navigate' && (url.pathname === scopePath || url.pathname === scopePath + 'index.html');
  if (!isPage) return;
  e.respondWith(
    caches.open(CACHE).then(function (c) { return c.match(PAGE); }).then(function (cached) {
      if (cached) return cached;
      return fetchPage().then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(PAGE, copy); });
        return res;
      });
    }).catch(function () {
      return new Response('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;padding:24px"><h2>No connection</h2><p>Open the Scrap Delivery Log once with a signal. After that it opens with no signal.</p>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    })
  );
});

// The app asks, when it is online, whether a newer version has been
// uploaded. If so, save it and tell the app so it can offer a reload.
function checkUpdate() {
  return caches.open(CACHE).then(function (cache) {
    return cache.match(PAGE).then(function (cached) {
      var oldStamp = cached ? stamp(cached) : '';
      var quick = oldStamp
        ? fetch(PAGE, { method: 'HEAD', cache: 'no-store' }).then(function (h) { return h.ok && stamp(h) === oldStamp; }, function () { return false; })
        : Promise.resolve(false);
      return quick.then(function (same) {
        if (same) return false;
        return fetchPage().then(function (fresh) {
          if (!cached) return cache.put(PAGE, fresh).then(function () { return false; });
          return Promise.all([cached.text(), fresh.clone().text()]).then(function (t) {
            return cache.put(PAGE, fresh).then(function () { return t[0] !== t[1]; });
          });
        });
      });
    });
  });
}
self.addEventListener('message', function (e) {
  if (!e.data || e.data.type !== 'check-update') return;
  var port = e.ports && e.ports[0];
  e.waitUntil(
    checkUpdate()
      .then(function (changed) { if (port) port.postMessage({ changed: changed }); })
      .catch(function () { if (port) port.postMessage({ changed: false }); })
  );
});
