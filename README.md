[Up# NEXUS AI v1.4

Assistant IA en français. App web 100 % statique (HTML / JS, ES Modules), hébergeable sur GitHub Pages
(`https://leboulisteval-commits.github.io/NEXUS-IA/`) + un Worker Cloudflare (relais).

## Fichiers à mettre à la racine du dépôt GitHub
`index.html`, `app.js`, `config.js`, `journal.js`, `stockage.js`, `compression.js`, `legal.js`, `guide.js`, `nexus-corps.mjs`, `nexus-tools.js`,
`manifest.json`, `sw.js`, `logo.png`, `avatar.png`, `icon-180.png`, `icon-192.png`, `icon-512.png`.
(`worker.js` va dans Cloudflare, pas dans GitHub. `README.md`, `.gitignore` et le dossier `tests/` sont facultatifs : ils ne sont pas utilisés par l'application.)
À supprimer s'ils existent encore : `comptes.js`, `vision.js`, `nexus-brain.js`.

## Mise en ligne
1. Mets les fichiers dans ton dépôt, puis Settings → Pages → branche `main`, dossier `/ (root)`.
2. Cloudflare → ton Worker → Edit code → colle `worker.js` → Deploy. **Obligatoire pour la v1.4** : le Worker passe en **version 6** (réponses diffusées mot à mot, catalogue des modèles vérifié auprès des fournisseurs, statistiques des IA, modèles non conformes retirés). Avec un ancien Worker, l'application fonctionne toujours, avec moins de fonctions.
3. Worker → Settings → **Variables and Secrets** (type *Secret*) — déjà en place chez toi, mêmes noms :
   - `ACCOUNT_ID`, `API_TOKEN` : Workers AI.
   - `GROQ_API_KEY`, `OPENROUTER_API_KEY` : sans elles, le fournisseur est simplement ignoré.
   - `TAVILY_API_KEY` (ou `BRAVE_API_KEY`) : vraie recherche web. Sans clé, Nexus se limite à Wikipédia / DuckDuckGo.
   - `ADMIN_TOKEN` : mot de passe de la page `/admin`.
   - (facultatif) `STATS_SALT` : texte au choix qui sert de « sel » pour l'audience anonyme (sinon `ADMIN_TOKEN` est utilisé).
4. **Base D1** (fortement recommandée) : Worker → Settings → Bindings → *Add* → **D1 database** → nom de variable **`DB`**. Les 6 tables (journal, retours, audience, compteurs, limites, ia_stats) se créent toutes seules.
5. Le Worker n'accepte que l'application Nexus (origine `https://leboulisteval-commits.github.io`). Pour autoriser un autre site (tests), ajoute la variable texte `ALLOWED_ORIGINS` (ex. `http://localhost:8000`).
   **Aucun quota** : ni l'application ni le Worker ne limitent le nombre de questions, d'images ou de recherches. Seul un garde-fou anti-robot refuse plus de 120 demandes par minute depuis une même adresse (un humain n'y arrive jamais).
   ⚠️ Le contrôle d'origine ne protège que contre les autres sites web : un script peut imiter l'application et consommer tes crédits partagés. Si cela arrive, ajoute la variable texte **`PLAFONDS_IP` = `on`** : des plafonds quotidiens par adresse IP s'appliquent aussitôt, sans redéployer (600 demandes d'IA, 40 images, 60 analyses d'images, 80 recherches web et 80 lectures de pages par jour, réglables dans `PLAFONDS_IP` en haut de la partie « Plafonds » de `worker.js`). Ils sont enregistrés dans D1 (table `limites`, empreinte quotidienne de l'IP, jamais l'IP en clair, effacée après 48 h).
6. `legal.js` contient déjà l'e-mail de contact (`nexusai.contact.nexus@gmail.com`). Si tu veux afficher ton nom dans les mentions légales, renseigne `editeur` et `ville` en haut du fichier ; sinon la page indique que le site est édité à titre non professionnel par une personne physique (loi LCEN, art. 6 III-2).
7. Pour mettre à jour plus tard : change le numéro de cache dans `sw.js` (actuellement `nexus-ai-v1.4`, ex. `nexus-ai-v1.5`) et `VERSION` dans `config.js`.
8. **OpenRouter** : dans les réglages de confidentialité de ton compte OpenRouter (openrouter.ai → Settings → Privacy), **désactive l'option qui autorise les fournisseurs pouvant entraîner leurs modèles sur les demandes**, pour les modèles gratuits. Certains modèles gratuits ne seront alors plus disponibles : Nexus les écarte tout seul. Sans compte crédité d'au moins 10 $, OpenRouter limite les modèles gratuits à 50 demandes par jour pour toute l'application (1 000 avec 10 $ de crédit).

## Page d'administration
`https://worker-nexus-relais.leboulisteval.workers.dev/admin` + ton `ADMIN_TOKEN` :
- **IA : réussite et rapidité (7 jours)** : pour chaque modèle, nombre de demandes, taux de réussite, délai moyen avant le début de la réponse (chiffres globaux, sans donnée personnelle, gardés 40 jours).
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
**Streaming** : la réponse s'affiche mot à mot dès le premier mot. Une IA qui n'a pas commencé à répondre en 15 s, ou qui reste muette 30 s en cours de route, est abandonnée au profit de la suivante. Une réponse très longue coupée par la limite de longueur est gardée, avec l'invitation à écrire « continue ».
**Démarrage** : l'application est utilisable immédiatement ; Puter (s'il est connecté) s'ajoute en arrière-plan dès qu'il est chargé.
**Classement appris** : chaque appareil mesure la fiabilité et la rapidité (temps avant le premier mot) de chaque modèle ; à coût égal, le plus fiable et le plus rapide passe devant. Ces mesures restent sur l'appareil.
**Même IA pendant une conversation** : tant qu'elle convient au niveau demandé, la même IA répond à toute la conversation (réponses cohérentes) ; « Nouvelle conversation » repart de zéro.
**Mémoire** : l'IA reçoit les échanges récents en entier (jusqu'à 12 000 caractères, code compris), un résumé des plus anciens et les faits retenus sur l'utilisateur. Rouvrir une conversation de l'historique lui rend son propre contexte.
**Catalogue vérifié** : le Worker demande à Cloudflare, Groq et OpenRouter (au plus toutes les 6 h) quels modèles existent encore ; un modèle retiré n'est plus appelé. Un fournisseur qui ne répond pas ne retire rien.

## Fonctions locales (gratuites, sans IA)
Calculs, pourcentages, conversions d'unités (dont °C/°F), **devises** (Frankfurter, taux BCE), **météo** (Open-Meteo), heure dans les grandes villes, dates (« dans 3 semaines », « combien de jours avant Noël »), dés, pile ou face, mots de passe, comptage de mots, mémoire (« que sais-tu de moi »). Open-Meteo et Frankfurter sont appelés directement depuis l'appareil, sans clé.

## Conformité des modèles et des fournisseurs (vérifiée le 29 nov. 2026)
Nexus étant diffusé gratuitement au grand public en France (Union européenne), seuls des services et modèles dont les conditions le permettent sont utilisés :
- **Retirés** : Llama 4 Scout (la licence Llama 4 n'accorde pas ses droits sur les modèles multimodaux aux personnes et entreprises établies dans l'UE) ; Qwen 3.8 sur Groq (modèle « preview », réservé par Groq à l'évaluation, interdit en production) ; FLUX.2 [klein] 9B (licence non commerciale, remplacé par klein 4B sous Apache 2.0) ; Cohere North Mini Code (conditions de Cohere jugées à risque).
- **Non ajoutés malgré leur offre gratuite** : Google Gemini (l'offre gratuite est interdite pour des utilisateurs de l'UE, du Royaume-Uni et de Suisse), NVIDIA NIM (essai réservé au prototypage), Mistral et Cerebras (plus d'offre gratuite d'API utilisable en production).
- **Obligations respectées** : mention « Built with Llama » (Réglages, Licences et crédits) ; politiques d'utilisation de Llama et de Gemma intégrées aux conditions d'utilisation ; licences des modèles listées.
- **À surveiller** : les conditions de Puter (licence « usage personnel non commercial » dans ses CGU générales, accord développeur à part) : si Nexus devient commercial (publicité, abonnement), relis-les ou demande une confirmation écrite à Puter. Si Nexus devient commercial, relis aussi les conditions de chaque fournisseur.
Ces vérifications ont été faites de bonne foi à partir des documents publics ; elles ne remplacent pas un avis juridique.

## Images
- **Création** : la demande est traduite en anglais (par l'IA, avec un secours côté Worker), puis → compte Puter → Cloudflare **Flux** (flux-1-schnell, puis flux-2-klein-4b, tous deux sous licence Apache 2.0).
- **Lecture** (photos jointes) : compte Puter → Cloudflare Moondream 3.1 → Cloudflare Qwen 3.8.

## Catalogues de modèles (vérifiés le 28 nov. 2026)
Voir les listes `CATALOGUE_CF`, `CATALOGUE_PUTER`, `CATALOGUE_GROQ`, `CATALOGUE_OR` dans `nexus-corps.mjs` et les listes blanches en tête de `worker.js` (elles doivent rester identiques).
Les modèles retirés par les fournisseurs et ceux qui ne sont pas conformes (voir « Conformité ») ne figurent pas dans les listes ; les modèles Cloudflare réservés au forfait payant ne sont pas utilisés. Le catalogue vérifié écarte automatiquement un modèle qui disparaît, mais un **nouveau** modèle doit toujours être ajouté à la main (avec sa note par tâche) et sa licence vérifiée.
Ces catalogues bougent vite : relis-les de temps en temps (console.groq.com/docs/models, developers.cloudflare.com/workers-ai/models, openrouter.ai/models?q=free).

## Pour l'utilisateur
Réponses diffusées mot à mot · ✏️ modifier et renvoyer un message · 🔁 redemander à une autre IA · 📤 partager une conversation (historique) · blocs de code colorés avec bouton « Copier » · tableaux, titres, listes et liens cliquables.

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

## Tests (pour le développement, non livrés)
Depuis la racine du projet, avec Node.js 20 ou plus :
- `node tests/nexus-corps.test.mjs` : le cerveau du moteur (intentions, calculs, mémoire, sécurité, pannes) — 118 tests.
- `node tests/flux.test.mjs` : streaming, transports, bascule, délais, classement appris, IA de la conversation, catalogue, mémoire — 37 tests.
- `node --no-warnings tests/worker.test.mjs` : le relais (origine, modèles autorisés, streaming, erreurs, plafonds, catalogue, statistiques, administration avec une base SQLite simulant D1) — 21 tests.
- `node tests/e2e.cjs` : l'application complète dans un navigateur (nécessite Playwright) — 32 vérifications (dont démarrage hors ligne, modification, partage, coloration, absence de bascule cachée), captures dans `tests/captures/`.

loading README.md…]()
