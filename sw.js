const PRAEFIX = 'tesla-sound-';
const SPEICHER = `${PRAEFIX}0.6.0`;
const DATEIEN = [
  './',
  'index.html',
  'app.bin',
  'icon.svg',
  'manifest.webmanifest',
  'LIZENZEN.txt',
];
const NETZ_WARTEZEIT = 2500;

self.addEventListener('install', (e) => {
  const laden = async () => {
    const speicher = await caches.open(SPEICHER);
    await speicher.addAll(DATEIEN.map((d) => new Request(d, { cache: 'reload' })));
    await self.skipWaiting();
  };
  e.waitUntil(laden());
});

self.addEventListener('activate', (e) => {
  const aufraeumen = async () => {
    const namen = await caches.keys();
    const alte = namen.filter((n) => n.startsWith(PRAEFIX) && n !== SPEICHER);
    await Promise.all(alte.map((n) => caches.delete(n)));
    await self.clients.claim();
  };
  e.waitUntil(aufraeumen());
});

// Erst das Netz, damit Updates ankommen; im Funkloch nach kurzer Wartezeit die gespeicherte Fassung.
async function antworte(anfrage) {
  const speicher = await caches.open(SPEICHER);
  try {
    const antwort = await fetch(anfrage, { signal: AbortSignal.timeout(NETZ_WARTEZEIT) });
    if (!antwort.ok) throw new Error(`Status ${antwort.status}`);
    await speicher.put(anfrage, antwort.clone());
    return antwort;
  } catch (fehler) {
    const gespeichert = await speicher.match(anfrage, { ignoreSearch: true });
    if (gespeichert) return gespeichert;
    throw fehler;
  }
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(antworte(e.request));
});
