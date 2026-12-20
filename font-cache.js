// Cache only the blog's versioned font files and their unicode-range stylesheet.
const CACHE = 'jujimeizuo-fonts-v1';
const YEAR = 365 * 24 * 60 * 60 * 1000;
const fontRoot = new URL('fonts/', self.registration.scope).href;

function fontAsset(url) {
  return typeof url === 'string' && url.startsWith(fontRoot) &&
    /^(?:(?:regular|bold|home|icons-(?:solid|regular|brands)|lxgwwenkaiscreen-subset-\d+)-[a-f0-9]{16}\.woff2|(?:wenkai|icons)-[a-f0-9]{16}\.css)$/.test(url.slice(fontRoot.length));
}

function fresh(response) {
  return Date.now() - Date.parse(response.headers.get('date')) < YEAR;
}

async function fontResponse(request) {
  const cache = await caches.open(CACHE).catch(() => null);
  const hit = cache && await cache.match(request).catch(() => null);
  if (hit && fresh(hit)) return hit;

  const response = await fetch(request, { cache: hit ? 'reload' : 'default' });
  if (cache && response.status === 200 && !response.redirected && fresh(response)) {
    await cache.put(request, response.clone()).catch(() => {});
  }
  return response;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method === 'GET' && fontAsset(request.url)) {
    event.respondWith(fontResponse(request));
  }
});

// First-page requests preceded registration. Reuse only bytes already in the HTTP
// cache, without initiating a second download or prefetching unused Chinese shards.
self.addEventListener('message', event => {
  if (event.data?.type !== 'cache-fonts' || !Array.isArray(event.data.urls)) return;
  const urls = new Set(event.data.urls.filter(fontAsset));
  event.waitUntil(caches.open(CACHE).then(cache => Promise.allSettled(
    Array.from(urls, url => cache.add(new Request(url, { mode: 'same-origin', cache: 'only-if-cached' })))
  )));
});

self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
