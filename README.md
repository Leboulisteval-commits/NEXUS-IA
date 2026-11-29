
# NEXUS AI v1.2

Assistant IA en français. App web 100 % statique (HTML / JS, ES Modules), hébergeable sur GitHub Pages
(`https://leboulisteval-commits.github.io/NEXUS-IA/`) + un Worker Cloudflare (relais).

## Fichiers à mettre à la racine du dépôt GitHub
`index.html`, `app.js`, `config.js`, `journal.js`, `stockage.js`, `compression.js`, `legal.js`, `guide.js`, `nexus-corps.mjs`, `nexus-tools.js`,
`manifest.json`, `sw.js`, `logo.png`, `avatar.png`, `icon-180.png`, `icon-192.png`, `icon-512.png`.
(`worker.js` va dans Cloudflare, pas dans GitHub. `README.md` et `.gitignore` sont facultatifs.)
À supprimer s'ils existent encore : `comptes.js`, `vision.js`, `nexus-brain.js`.

## Mise en ligne
1. Mets les fichiers dans ton dépôt, puis Settings → Pages → branche `main`, dossier `/ (root)`.
2. Cloudflare → ton Worker → Edit code → colle `worker.js` → Deploy. (Le Worker est maintenant en **version 4** : l'application détecte seule l'ancienne version et se limite à ce qu'elle sait faire.)
3. Worker → Settings → **Variables and Secrets** (type *Secret*) — déjà en place chez toi, mêmes noms :
   - `ACCOUNT_ID`, `API_TOKEN` : Workers AI.
   - `GROQ_API_KEY`, `OPENROUTER_API_KEY` : sans elles, le fournisseur est simplement ignoré.
   - `TAVILY_API_KEY` (ou `BRAVE_API_KEY`) : vraie recherche web. Sans clé, Nexus se limite à Wikipédia / DuckDuckGo.
   - `ADMIN_TOKEN` : mot de passe de la page `/admin`.
   - (facultatif) `STATS_SALT` : texte au choix qui sert de « sel » pour l'audience anonyme (sinon `ADMIN_TOKEN` est utilisé).
4. **Base D1** : Worker → Settings → Bindings → *Add* → **D1 database** → nom de variable **`DB`**. Les 4 tables (journal, avis, audience, compteurs) se créent toutes seules.
5. Le Worker n'accepte que l'application Nexus (origine `https://leboulisteval-commits.github.io`). Pour autoriser un autre site (tests), ajoute la variable texte `ALLOWED_ORIGINS` (ex. `http://localhost:8000`).
6. `legal.js` contient déjà l'e-mail de contact (`nexusai.contact.nexus@gmail.com`). Si tu veux afficher ton nom dans les mentions légales, renseigne `editeur` et `ville` en haut du fichier ; sinon la page indique que le site est édité à titre non professionnel par une personne physique (loi LCEN, art. 6 III-2).
7. Pour mettre à jour plus tard : change le numéro de cache dans `sw.js` (ex. `nexus-ai-v1.3`).

## Page d'administration
`https://worker-nexus-relais.leboulisteval.workers.dev/admin` + ton `ADMIN_TOKEN` :
- **Fréquentation et installations** : personnes différentes, ouvertures, messages, images, installations — aujourd'hui / ce mois-ci / cette année, plus les 30 derniers jours.
- **Télécharger le journal / les avis** : tout est assemblé en UN seul fichier (`.jsonl`). **Supprimer** ne supprime que ce que tu viens de télécharger.
- Durées de conservation (annoncées dans la politique de confidentialité et appliquées automatiquement par le Worker) : rapports du journal 60 jours, remarques 12 mois, empreintes d'audience quotidiennes 120 jours, mensuelles et annuelles 25 mois.
- **Redéploie `worker.js`** après chaque mise à jour de ce dépôt pour que ces purges s'appliquent.

## Fréquentation : comment c'est compté (anonyme)
L'application envoie quelques compteurs (ouverture, nombre de messages / images, système, installation). L'identifiant de l'appareil n'est **jamais stocké** :
le Worker le transforme en une empreinte différente par jour, par mois et par année, donc impossible de suivre quelqu'un d'une période à l'autre.
« Installations » = événement `appinstalled` (Android / Chrome) ou première ouverture depuis l'écran d'accueil (iPhone). L'utilisateur peut refuser
dans Réglages → Confidentialité et données. Elle ne démarre qu'après l'écran d'accueil. L'identifiant est renouvelé tous les 12 mois. Ce n'est pas un nombre de « téléchargements » d'un magasin d'applications : une PWA n'en a pas.

## Comment Nexus choisit l'IA
1. IA personnelle de l'utilisateur (sa clé) → 2. crédits de son compte Puter (si connecté et non épuisés) →
3. crédits partagés de Nexus : Groq, Cloudflare, OpenRouter (le moins coûteux qui atteint le niveau requis).
Une question = un seul appel externe réussi ; en cas d'échec, Nexus passe en silence à la suivante.
**Panne d'un modèle ≠ panne du fournisseur** : un modèle qui échoue est écarté seul quelques minutes ; si le fournisseur tombe, tous ses modèles sont écartés d'un coup, puis réessayés plus tard.
Plafonds quotidiens par appareil sur les crédits partagés : `LIMITES_JOUR` dans `config.js`.

## Images
- **Création** : la demande est traduite en anglais (par l'IA, avec un secours côté Worker), puis → compte Puter → Cloudflare **Flux** (flux-1-schnell, puis flux-2-klein-9b).
- **Lecture** (photos jointes) : compte Puter → Groq (Qwen 3.8) → Cloudflare Moondream 3.1 → Cloudflare Qwen 3.8.

## Catalogues de modèles (vérifiés le 28 nov. 2026)
Voir les listes `CATALOGUE_CF`, `CATALOGUE_PUTER`, `CATALOGUE_GROQ`, `CATALOGUE_OR` dans `nexus-corps.mjs` et les listes blanches en tête de `worker.js` (elles doivent rester identiques).
Les modèles retirés (Groq : llama-4-scout, qwen3-32b, kimi-k2 ; Cloudflare : glm-5 et les modèles passés en forfait payant ; OpenRouter : ling, ernie, particle) ont été supprimés ; les modèles Cloudflare réservés au forfait payant ne sont pas utilisés.
Ces catalogues bougent vite : relis-les de temps en temps (console.groq.com/docs/models, developers.cloudflare.com/workers-ai/models, openrouter.ai/models?q=free).

## Apparence
Réglages → Apparence : thèmes **Nexus**, **Acier** (bleu acier / vert d'eau) et **Neutre** (noir, blanc, gris), mode clair / sombre / auto. Bouton ☀️/🌙 dans l'en-tête.

## Réglages (onglets repliables)
Aide et contact · Apparence · Comptes et IA (Puter, IA personnelles, test) · Mémoire et voix · Confidentialité et données · Journal technique.

## Conformité (RGPD / CNIL / ePrivacy) — à connaître avant de publier
- Écran d'accueil unique : information + bouton « Accepter et continuer » (15 ans et plus, CGU, confidentialité) + case **facultative et décochée** pour le rapport technique.
- Stockage local = strictement nécessaire (pas de bannière cookies). Aucun traceur publicitaire ni outil d'analyse tiers.
- Mesure d'audience anonyme : refusable dans les Réglages, empreintes par période, pas de croisement de données.
- Contact et exercice des droits : `nexusai.contact.nexus@gmail.com`.
- Ces textes sont rédigés de bonne foi mais ne remplacent pas un conseil juridique. Si Nexus devient une activité professionnelle (publicité, abonnement, entreprise), les mentions légales doivent alors indiquer l'identité complète de l'éditeur (nom, adresse, SIRET).
