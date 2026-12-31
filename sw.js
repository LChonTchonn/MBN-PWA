const CACHE = "mbn-pwa-prototype-v10";
const PREFIXE = "mbn-pwa-prototype-";
const FICHIERS = [
    "./",
    "./index.html",
    "./app.css",
    "./db.js",
    "./app.js",
    "./signalements.js",
    "./taches.js",
    "./manifest.webmanifest",
    "./icons/icon-192.png",
    "./icons/icon-512.png"
];

self.addEventListener("install", evenement => {
    evenement.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FICHIERS)));
});

self.addEventListener("activate", evenement => {
    evenement.waitUntil((async () => {
        const cles = await caches.keys();
        await Promise.all(cles.filter(cle => cle.startsWith(PREFIXE) && cle !== CACHE).map(cle => caches.delete(cle)));
        await self.clients.claim();
    })());
});

self.addEventListener("fetch", evenement => {
    if (evenement.request.method !== "GET") return;
    const url = new URL(evenement.request.url);
    if (url.origin !== self.location.origin) return;
    evenement.respondWith((async () => {
        const cache = await caches.open(CACHE);
        const accueil = new URL("./index.html", self.registration.scope);
        const racine = new URL(self.registration.scope);
        const fichier = evenement.request.mode === "navigate" &&
            (url.pathname === racine.pathname || url.pathname === accueil.pathname)
            ? accueil.href : evenement.request;
        const reponse = await cache.match(fichier);
        return reponse || fetch(evenement.request);
    })());
});
