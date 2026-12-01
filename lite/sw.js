// L'ancienne adresse /lite/ renvoie vers NEXUS AI : ce service worker efface son cache et se retire.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("nexus-lite")).map((k) => caches.delete(k)))).then(() => self.registration.unregister())); });
