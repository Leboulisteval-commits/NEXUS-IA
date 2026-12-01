// Textes légaux de NEXUS AI (version allégée 3.0).
export const LEGAL = { editeur: "", contact: "nexusai.contact.nexus@gmail.com", ville: "" };
const CT = () => `<a href="mailto:${LEGAL.contact}">${LEGAL.contact}</a>`;
const ED = () => LEGAL.editeur
  ? `<b>${LEGAL.editeur}</b>${LEGAL.ville ? ", " + LEGAL.ville : ""}`
  : "NEXUS AI est édité à titre <b>non professionnel</b> par une personne physique. Conformément à l'article 6, III-2 de la loi n° 2004-575 du 21 juin 2004 (LCEN), son identité a été communiquée à l'hébergeur et peut être obtenue par l'autorité judiciaire";
const MAJ = "1er décembre 2026";
export const PAGES = {
  mentions: ["Mentions légales", () => `
<p><b>Éditeur et directeur de la publication :</b> ${ED()}.</p>
<p><b>Contact :</b> ${CT()}.</p>
<p><b>Hébergement de l'application :</b> GitHub, Inc., 88 Colin P. Kelly Jr Street, San Francisco, CA 94107, États-Unis (GitHub Pages).</p>
<p><b>Hébergement du relais technique :</b> Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis (Cloudflare Workers, base de données D1).</p>
<p><b>Nature du service :</b> NEXUS AI transmet tes demandes à des services d'intelligence artificielle tiers, choisis automatiquement, puis te renvoie leur réponse. Service gratuit en version d'essai ouverte, sans garantie de disponibilité.</p>
<p><b>Propriété intellectuelle :</b> le code, le nom, le logo et l'avatar de NEXUS AI sont protégés par le droit d'auteur ; tous droits réservés. Les services tiers restent soumis à leurs propres conditions.</p>
<p>Dernière mise à jour : ${MAJ}.</p>`],
  confidentialite: ["Politique de confidentialité", () => `
<p>NEXUS AI est conçu pour collecter le moins de données possible. <b>L'éditeur ne conserve pas tes conversations.</b> Responsable du traitement : l'éditeur (voir « Mentions légales »), joignable à ${CT()}.</p>
<h3>1. Ce qui reste sur ton appareil</h3>
<p>Ta conversation, tes clés d'IA personnelles, le registre des modèles et les exemples appris par le routeur sont enregistrés <b>uniquement dans ton navigateur</b>. Tu peux tout effacer dans Réglages → Effacer mes données.</p>
<h3>2. Ce qui part vers les services d'IA</h3>
<p>Pour répondre, ta demande et la partie utile de la conversation sont envoyées, après mise en forme sur ton appareil, au service d'IA choisi (par exemple Groq, OpenRouter, Cloudflare Workers AI, ou le fournisseur de ta propre clé). Pour comprendre ta demande, son texte est aussi envoyé à une petite IA rapide et, pour en calculer le « sens », au modèle bge-m3 de Cloudflare via le relais. Quand une recherche sur Internet est utile (ou en mode « Recherche approfondie »), des requêtes tirées de ta demande sont envoyées par le relais à un moteur de recherche (Tavily ou Brave, et DuckDuckGo), et les pages trouvées sont lues par le relais ; un lien que tu colles est lu de la même façon. Le micro ne s'allume que lorsque tu le touches (ou pendant la conversation vocale) : l'enregistrement est envoyé pour être transcrit en texte (Whisper chez Groq ou Cloudflare via le relais, ou chez le fournisseur de ta clé), puis oublié. Les fichiers que tu joins sont lus sur ton appareil ; seul leur texte est envoyé à l'IA avec ta demande. La lecture à voix haute utilise la voix de ton appareil. </p><p><b>Mesure d'audience anonyme</b> : une fois par jour au plus, l'appli signale au relais qu'elle a été ouverte (avec un identifiant d'appareil tiré au hasard, le type d'appareil et le nombre de messages envoyés, jamais leur contenu) ; tu peux la couper dans les Réglages. <b>Avis et rapport technique</b> : envoyés seulement quand tu le demandes ; le rapport contient des événements techniques (erreurs, temps de réponse, IA utilisée), jamais le texte de tes conversations. <b>Puter</b> : seulement si tu connectes ton compte Puter ; tes demandes passent alors aussi par Puter, selon ses propres règles. Ces services traitent ta demande selon leurs propres règles ; certains peuvent être situés hors de l'Union européenne. <b>N'écris jamais d'informations sensibles</b> (santé, mots de passe, données bancaires…).</p>
<p>Avec ta propre clé, l'appel part directement de ton appareil vers ton fournisseur. Si ce fournisseur bloque les appels depuis un navigateur, il passe par le relais de Nexus : ta clé y transite le temps de l'appel, sans être enregistrée ni journalisée.</p>
<h3>3. Le relais et le registre partagé</h3>
<p>Le relais Cloudflare de Nexus transmet les demandes aux IA communes sans conserver leur contenu. Il tient un <b>registre partagé des modèles</b> : uniquement des mesures techniques additionnées (nom du modèle, fournisseur, réussite ou échec, temps de réponse), <b>sans aucun contenu, aucune clé et aucun identifiant</b>. Pour éviter les abus, il compte les demandes par adresse IP à l'aide d'une empreinte propre à chaque jour, effacée sous 48 heures (intérêt légitime).</p>
<h3>4. Tes droits</h3>
<p>Accès, rectification, effacement, opposition, limitation : écris à ${CT()}. Tu peux aussi saisir la CNIL (cnil.fr). Les données de ton appareil sont sous ton seul contrôle.</p>
<p>Dernière mise à jour : ${MAJ}.</p>`],
  cgu: ["Conditions d'utilisation", () => `
<p>En utilisant NEXUS AI, tu acceptes ces conditions. Le service est fourni gratuitement, en l'état, dans le cadre d'un essai ouvert, sans garantie de disponibilité ni d'exactitude.</p>
<p><b>Les réponses sont produites par des IA et peuvent être fausses, incomplètes ou datées.</b> Vérifie toute information importante, en particulier en matière de santé, de droit ou d'argent, auprès d'une source fiable ou d'un professionnel.</p>
<p>Interdit : toute utilisation illégale, nuisible ou contraire aux règles des services d'IA utilisés ; contourner les protections du service ; l'utiliser de façon automatisée et massive. Tu es responsable de ce que tu écris et de l'usage des réponses.</p>
<p>Les crédits des IA communes sont partagés entre tous les utilisateurs : le service peut être ralenti ou momentanément indisponible. Âge minimum conseillé : 15 ans. Droit applicable : droit français.</p>
<p>Dernière mise à jour : ${MAJ}.</p>`],
};
export const ORDRE = ["confidentialite", "cgu", "mentions"];
