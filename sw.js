// Service worker de NEXUS AI (version allégée) : l'appli s'ouvre même sans connexion (réseau d'abord, copie locale si le réseau tarde).
const CACHE = "nexus-ai-v3.0";
const SHELL = ["./", "./index.html", "./app.js", "./noyau.js", "./routeur-sens.js", "./routage-exemples.js", "./config.js", "./legal.js", "./extensions.js", "./miniapps.js", "./stockage.js", "./execution.js", "./fichiers.js", "./voix.js", "./avance.js", "./prompts.js", "./transfert.js", "./local.js", "./editeur.js", "./suivi.js", "./icones.js", "./manifest.json", "./logo.webp", "./avatar.webp", "./icon-192.png", "./icon-512.png", "./icon-180.png"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(SHELL.map((u) => c.add(new Request(u, { cache: "reload" })))))); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url); if (r.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const reseau = fetch(r, { cache: "no-cache" }).then((res) => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then((x) => x.put(r, c)); } return res; });
    const local = caches.match(r, { ignoreSearch: true });
    try { return await Promise.race([reseau, new Promise((_, ko) => setTimeout(() => ko(new Error("lent")), 3000))]); }
    catch { return (await local) || reseau; }
  })());
});
