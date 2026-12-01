# NEXUS AI 3.0 — version allégée

Le cœur de Nexus : **requête → routeur → Markdown local → IA → utilisateur**, avec le registre partagé des modèles.
Les accessoires se branchent autour du cœur sans le modifier. Les fonctions locales sont à part, dans le menu Local, et n'influencent jamais le routeur ni les IA.

## Le cœur

| Fichier | Rôle |
|---|---|
| `noyau.js` | Toute la chaîne, sans interface (testable seul) : Markdown local, registre des modèles, classement (qualité → vitesse → débit pour les longues réponses → fiabilité), course entre IA, transports |
| `routeur-sens.js` + `routage-exemples.js` | Routeur par le sens : embeddings (bge-m3 via le relais) + petite IA arbitre (94 % de bonnes décisions mesurées) |
| `app.js` + `index.html` | L'interface : conversations (plusieurs réponses en même temps), historique, projets, mémoire, consignes, thèmes, réglages |

## Les accessoires

| Fichier | Contenu |
|---|---|
| `extensions.js` | Outils choisis par le routeur : lien/YouTube, photo (vision, retouche), image, mini-appli, mail/SMS/agenda, exécution de code, **recherche web** (reformulée, plusieurs recherches, pages lues, sources datées et citées ; mode *Recherche approfondie*), **fichiers** (PDF, Word, Excel, PowerPoint, audio), **micro** (Whisper, arrêt au silence), **voix** (lecture, conversation vocale) |
| `avance.js` | Modes *Réflexion*, *Comparaison*, *Expert*, *Document* ; commandes `/` et `aide` ; prompts et boutons d'accueil ; questions à choix ; assistants (`@nom`) ; missions ; routines ; export (Markdown, Word, PDF, JSON) ; transfert chiffré vers un autre appareil |
| `local.js` (+ `editeur.js`) | Menu **Local** (sans IA, hors connexion) : minuteurs et chronomètre, calculatrice, conversions, texte d'une photo, retouche photo, mot de passe, hasard, bloc-notes, installation |
| `suivi.js` | Guide et visite guidée, Puter (avec le compte de l'utilisateur), journal technique, avis, audience anonyme |
| `fichiers.js`, `voix.js`, `miniapps.js`, `execution.js`, `stockage.js`, `prompts.js`, `transfert.js` | Modules chargés à la demande |
| `config.js`, `legal.js`, `sw.js`, `manifest.json` | Réglages, textes légaux, ouverture sans connexion, installation |

## Relais

`worker.js` **version 16** (fourni à part) :
- recherche web approfondie ;
- transcription par Whisper chez Groq d'abord (environ 0,7 s), Cloudflare en secours ;
- remise à zéro des statistiques dans `/admin`.

La base D1 est recommandée (elle sert au registre partagé, au journal, aux avis et à l'audience).

## Tests

- `node tests/noyau.test.mjs` : 22 tests
- `node tests/interface.cjs` : 102 tests
- Relais : `tests/worker.test.mjs` dans le dossier du relais (74 tests)
