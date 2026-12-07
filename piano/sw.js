// Offline support for the Piano app. Same-origin files: network first, so new pieces and fixes
// arrive straight away, with the cached copy when offline. Fonts and piano samples: cache first.
const VERSION = '64e0a3c982';
const CACHE = 'piano-' + VERSION;
const BASE = new URL('./', self.location).pathname;   // /piano/ on the site
const PRECACHE = [
  "./",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-64.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png",
  "./jingle-bells/",
  "./jingle-bells/incipit.svg",
  "./jingle-bells/jingle.json",
  "./jingle-bells/jingle.svg",
  "./manifest.webmanifest",
  "./mozart-k545/",
  "./mozart-k545/allegro.json",
  "./mozart-k545/allegro.svg",
  "./mozart-k545/andante.json",
  "./mozart-k545/andante.svg",
  "./mozart-k545/incipit.svg",
  "./mozart-k545/rondo.json",
  "./mozart-k545/rondo.svg",
  "./nocturne/",
  "./nocturne/incipit.svg",
  "./nocturne/nocturne.json",
  "./nocturne/nocturne.svg",
  "./player.css",
  "./player.js"
];
const SAMPLE_NOTES = ['A0','C1','Ds1','Fs1','A1','C2','Ds2','Fs2','A2','C3','Ds3','Fs3','A3','C4','Ds4','Fs4','A4','C5','Ds5','Fs5','A5','C6','Ds6','Fs6','A6','C7','Ds7','Fs7','A7','C8'];
const SAMPLES = SAMPLE_NOTES.map(n => `https://tonejs.github.io/audio/salamander/${n}.mp3`);

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(PRECACHE);
    // samples are a bonus for offline listening: never let them block the install
    await Promise.allSettled(SAMPLES.map(u => fetch(u, { mode: 'cors' }).then(r => r.ok && c.put(u, r))));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('piano-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (!url.pathname.startsWith(BASE)) return;
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone());
        return res;
      } catch (err) {
        return (await c.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? c.match('./') : Response.error());
      }
    })());
  } else if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname) || url.hostname === 'tonejs.github.io') {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    })());
  }
});
