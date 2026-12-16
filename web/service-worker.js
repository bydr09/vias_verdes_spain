// Caché offline del mapa.
// - Página, código y datos: primero la red, para que cada despliegue llegue sin tocar la versión.
// - `vendor/` y `assets/`: primero la caché, porque apenas cambian y pesan más.
// Sube CACHE solo si cambia la lista PRECACHE o algo de `vendor/` o `assets/`.
const CACHE = "vias-verdes-v3";
const PRECACHE = [
  "./", "index.html", "styles.css", "manifest.webmanifest",
  "js/main.js", "js/logic.js", "js/format.js", "js/dom.js", "js/storage.js", "js/map.js", "js/render.js", "js/pwa.js",
  "data/vias-verdes.geojson", "data/observatorio.json",
  "assets/icon.svg", "assets/ign-base.jpg",
  "vendor/leaflet/leaflet.css", "vendor/leaflet/leaflet.js",
  "vendor/leaflet/images/layers.png", "vendor/leaflet/images/layers-2x.png", "vendor/leaflet/images/marker-icon.png",
  "vendor/leaflet/images/marker-icon-2x.png", "vendor/leaflet/images/marker-shadow.png",
];
const CACHE_FIRST = /\/(vendor|assets)\//;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

async function fromNetwork(request) {
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

async function networkFirst(request) {
  try {
    return await fromNetwork(request);
  } catch (error) {
    const cached = await caches.match(request, { ignoreSearch: request.mode === "navigate" });
    if (cached) return cached;
    throw error;
  }
}

async function cacheFirst(request) {
  return (await caches.match(request)) || fromNetwork(request);
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || new URL(request.url).origin !== location.origin) return;
  event.respondWith(CACHE_FIRST.test(new URL(request.url).pathname) ? cacheFirst(request) : networkFirst(request));
});
