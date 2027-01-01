// Najpierw sieć, kopia dopiero bez niej: po zmianie plików od razu widać nową wersję, a na siłowni bez zasięgu dalej działa.
const KOPIA = 'trening-1';
const PLIKI = ['./', 'css/style.css', 'manifest.webmanifest', 'ikony/192.png',
  ...['app', 'dane', 'dzwiek', 'ekran', 'figura', 'historia', 'miesnie', 'okno', 'plan', 'ustawienia'].map((x) => `js/${x}.js`),
  ...['sprzet', 'cwiczenia', 'treningi', 'biblioteka'].map((x) => `dane/${x}.json`),
  ...['sofia-sans', 'sofia-sans-extra-condensed'].flatMap((x) => [`fonts/${x}-latin-wght-normal.woff2`, `fonts/${x}-latin-ext-wght-normal.woff2`])];

self.addEventListener('install', (e) => e.waitUntil(caches.open(KOPIA).then((k) => k.addAll(PLIKI)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((n) => Promise.all(n.filter((x) => x.startsWith('trening-') && x !== KOPIA).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    try {
      const o = await fetch(e.request);
      if (o.ok) { const k = await caches.open(KOPIA); await k.put(e.request, o.clone()); }
      return o;
    } catch (blad) {
      const o = await caches.match(e.request, { ignoreSearch: true });
      if (o) return o;
      throw blad;
    }
  })());
});
