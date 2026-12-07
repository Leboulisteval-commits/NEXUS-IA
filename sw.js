// Service worker de NEXUS AI : l'application s'ouvre même sans connexion.
// Stratégie « réseau d'abord, avec délai » : la version en ligne est prise si elle répond en moins de 3 s ;
// sinon (réseau lent ou absent) la copie locale s'affiche aussitôt au lieu de faire attendre l'utilisateur.
// Après une mise à jour, change le numéro ci-dessous : l'ancienne copie est alors effacée.
const CACHE = "nexus-ai-v3.7.0";
const SHELL = ["./", "./index.html", "./app.js", "./droits.js", "./noyau.js", "./config.js", "./journal.js", "./stockage.js", "./medias.js", "./assistants.js", "./metiers.js", "./creations.js", "./icones.js", "./actions.js", "./miniapps.js", "./transfert.js", "./fautes.js", "./execution.js", "./document.js", "./vocal.js", "./conversion.js", "./live.js", "./studio.js", "./compression.js", "./legal.js", "./guide.js", "./prompts.js", "./routeur-sens.js", "./routage-exemples.js", "./nexus-corps.mjs", "./nexus-tools.js", "./manifest.json", "./logo.webp", "./avatar.webp", "./logo.png", "./avatar.png", "./icon-180.png", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", (e) => {
  // un fichier manquant (ex. une image) ne doit pas bloquer les autres
  e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(SHELL.map((u) => c.add(new Request(u, { cache: "reload" }))))));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  // Jamais d'interception des appels vers les IA / API : seulement les fichiers de l'app
  if (r.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const reseau = fetch(r, { cache: "no-cache" }).then((res) => {
      if (res.ok) { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(r, cp)); }
      return res;
    });
    const copie = await caches.match(r, { ignoreSearch: true });
    if (!copie) return reseau.catch(() => caches.match("./index.html"));
    // On attend le réseau au plus 3 s ; au-delà (réseau lent ou absent), la copie locale s'affiche.
    const delai = new Promise((ok) => setTimeout(() => ok(null), 3000));
    const res = await Promise.race([reseau.catch(() => null), delai]);
    return res || copie;
  })());
});
// Toucher une notification de Nexus (réponse prête, routine, minuteur) rouvre l'appli
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((l) => { for (const c of l) if ("focus" in c) return c.focus(); return self.clients.openWindow ? self.clients.openWindow("./") : null; }));
});
