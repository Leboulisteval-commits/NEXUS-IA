// Textes légaux de NEXUS AI (version publique).
// Pour mettre ton nom dans les mentions légales (facultatif pour un particulier, voir la page « Mentions légales »),
// renseigne « editeur » et « ville » ci-dessous. L'e-mail de contact est déjà renseigné.
export const LEGAL = { editeur: "", contact: "nexusai.contact.nexus@gmail.com", ville: "" };
const CT = () => `<a href="mailto:${LEGAL.contact}">${LEGAL.contact}</a>`;
const ED = () => LEGAL.editeur
  ? `<b>${LEGAL.editeur}</b>${LEGAL.ville ? ", " + LEGAL.ville : ""}`
  : "NEXUS AI est édité à titre <b>non professionnel</b> par une personne physique. Conformément à l'article 6, III-2 de la loi n° 2004-575 du 21 juin 2004 (LCEN), son identité a été communiquée à l'hébergeur et peut être obtenue par l'autorité judiciaire";
const MAJ = "29 novembre 2026";

export const PAGES = {
  mentions: ["Mentions légales", () => `
<p><b>Éditeur et directeur de la publication :</b> ${ED()}.</p>
<p><b>Contact :</b> ${CT()} (réponse sous un délai raisonnable).</p>
<p><b>Hébergement de l'application :</b> GitHub, Inc., 88 Colin P. Kelly Jr Street, San Francisco, CA 94107, États-Unis (GitHub Pages).</p>
<p><b>Hébergement du relais technique :</b> Cloudflare, Inc., 101 Townsend Street, San Francisco, CA 94107, États-Unis (Cloudflare Workers, base de données D1).</p>
<p><b>Nature du service :</b> NEXUS AI est un assistant conversationnel qui transmet tes demandes à des services d'intelligence artificielle tiers puis te renvoie leur réponse. Il est fourni gratuitement, « en l'état », sans garantie de disponibilité.</p>
<p><b>Propriété intellectuelle :</b> le code, le nom et l'avatar de NEXUS AI appartiennent à leur éditeur. Les bibliothèques et services tiers restent soumis à leurs propres licences (voir « Licences et crédits »).</p>
<p><b>Signaler un contenu ou un problème :</b> écris à ${CT()}.</p>
<p>Dernière mise à jour : ${MAJ}.</p>`],

  confidentialite: ["Politique de confidentialité", () => `
<p>NEXUS AI est conçu pour collecter le moins de données possible. <b>L'éditeur ne conserve pas tes conversations.</b> Responsable du traitement : l'éditeur (voir « Mentions légales »). Contact pour toute question sur tes données : ${CT()}.</p>

<h3>1. Ce qui reste sur ton appareil</h3>
<p>Tes conversations, la mémoire de Nexus (ex. ton prénom), tes réglages, tes éventuelles IA personnelles (avec leur clé), le journal technique et un identifiant technique aléatoire sont enregistrés <b>uniquement dans ton navigateur</b> (stockage local, IndexedDB, cache). Ce stockage est strictement nécessaire au fonctionnement de l'application : il n'est pas soumis à consentement. Il n'y a ni cookie publicitaire, ni traceur publicitaire, ni outil d'analyse tiers. Tu peux tout effacer dans <b>Réglages → Confidentialité et données</b>.</p>

<h3>2. Ce qui part vers des services tiers pour te répondre</h3>
<p>Pour répondre, Nexus envoie ta demande (et, si tu en joins, une version <b>condensée</b> de ta pièce jointe ou de ton image) à un ou plusieurs services d'IA, choisis automatiquement selon la demande. Base légale : exécution du service que tu demandes. Selon le cas :</p>
<ul><li><b>Cloudflare</b> (Workers AI et relais de l'éditeur), qui peut transmettre la demande à <b>Groq</b> ou <b>OpenRouter</b> (et aux modèles qu'ils hébergent). Le relais ne conserve pas le contenu de tes demandes ;</li>
<li><b>Puter</b>, avec <b>ton propre compte</b> Puter (tes échanges relèvent alors de la politique de Puter). Le script de Puter est chargé au démarrage de l'application, ce qui lui permet de voir ton adresse IP même sans connexion ;</li>
<li><b>tes IA personnelles</b>, si tu en ajoutes : le fournisseur choisi par toi reçoit ta demande avec ta clé ;</li>
<li><b>Wikipédia (Wikimedia)</b>, <b>DuckDuckGo</b> et un moteur de recherche web (via le relais) : les mots de ta question peuvent leur être envoyés pour une recherche ;</li>
<li><b>cdnjs (Cloudflare)</b> et <b>jsDelivr</b> : chargement de bibliothèques de lecture de fichiers (PDF, Word, Excel, images) lorsque tu joins un fichier.</li></ul>
<p>Ces services peuvent être situés hors de l'Union européenne, notamment aux États-Unis, avec les garanties prévues par le RGPD (clauses contractuelles types, cadre de protection des données UE–États-Unis, selon les fournisseurs). <b>N'envoie jamais de données sensibles</b> (santé, mots de passe, numéros de carte, pièces d'identité, informations sur des tiers sans leur accord).</p>

<h3>3. Mesure d'audience anonyme</h3>
<p>Pour savoir combien de personnes utilisent Nexus, l'application envoie au relais de l'éditeur des <b>compteurs</b> (nombre d'ouvertures, de messages, d'images, type d'appareil : iOS, Android ou autre, installation ou non). Aucun contenu de conversation n'est envoyé. L'identifiant technique aléatoire n'est <b>jamais stocké tel quel</b> : le relais ne garde qu'une empreinte différente pour chaque période (jour, mois, année), impossible à relier d'une période à l'autre ni à toi. Ces données servent uniquement à la mesure d'audience de Nexus, ne sont ni croisées avec d'autres données ni cédées. L'identifiant est renouvelé tous les 12 mois. Conservation : empreintes quotidiennes 120 jours, empreintes mensuelles et annuelles 25 mois au plus, compteurs agrégés sans donnée personnelle. Base légale : intérêt légitime de l'éditeur à connaître la fréquentation, dans le cadre de la mesure d'audience anonyme exemptée de consentement. <b>Tu peux la refuser à tout moment</b> dans Réglages → Confidentialité et données.</p>

<h3>4. Rapport technique anonyme (facultatif, avec ton accord)</h3>
<p>Si tu l'acceptes (case décochée par défaut), Nexus envoie chaque jour à l'éditeur un rapport technique : erreurs, pannes d'IA, version, type d'appareil et de navigateur, associés à l'identifiant technique aléatoire. <b>Jamais le contenu de tes messages, de tes réponses, de tes fichiers ni de ta mémoire.</b> Base légale : ton consentement, que tu peux retirer à tout moment (Réglages → Confidentialité et données). Conservation : 60 jours.</p>

<h3>5. Remarques envoyées volontairement</h3>
<p>Si tu envoies une remarque depuis Réglages → Aide et contact, ton message, la catégorie, l'identifiant technique et l'e-mail éventuellement saisi sont transmis à l'éditeur pour te répondre et améliorer Nexus (consentement, geste volontaire). Conservation : 12 mois au plus.</p>

<h3>6. Tes droits (RGPD)</h3>
<p>Tu disposes des droits d'accès, de rectification, d'effacement, de limitation, d'opposition, de portabilité, et du droit de retirer ton consentement et de définir des directives sur le sort de tes données après ton décès. Les données locales : exporte-les ou efface-les toi-même depuis <b>Réglages → Confidentialité et données</b>. Pour les données conservées côté relais (rapport, remarque), écris à ${CT()} en indiquant l'<b>identifiant technique</b> présent dans ton export « Mes données » (sans lui, nous ne pouvons pas retrouver tes données, car elles ne sont pas rattachées à ton identité). Nous répondons dans un délai d'un mois. Tu peux aussi saisir la CNIL (cnil.fr, 3 place de Fontenoy, TSA 80715, 75334 Paris Cedex 07).</p>

<h3>7. Âge minimum</h3>
<p>Le service est réservé aux personnes de <b>15 ans et plus</b>. Les mineurs de 15 ans ou plus restent invités à utiliser Nexus avec l'accord de leurs parents lorsque leur maturité le justifie.</p>

<h3>8. Intelligence artificielle</h3>
<p>Tu dialogues avec une intelligence artificielle, pas avec une personne. Aucune décision produisant des effets juridiques te concernant n'est prise automatiquement.</p>
<p>Dernière mise à jour : ${MAJ}.</p>`],

  cgu: ["Conditions d'utilisation", () => `
<p>En utilisant NEXUS AI, tu acceptes ces conditions. Contact : ${CT()}.</p>
<h3>Tu parles à une intelligence artificielle</h3>
<p>Les réponses sont générées automatiquement. <b>Elles peuvent être fausses, incomplètes ou dépassées.</b> Vérifie toujours les informations importantes. NEXUS AI ne remplace pas un professionnel : ses réponses ne constituent <b>ni un avis médical, ni un avis juridique, ni un conseil financier</b>. En cas d'urgence, appelle les secours (112 en Europe, 15 en France pour le SAMU).</p>
<h3>Âge</h3>
<p>Le service est réservé aux personnes de 15 ans et plus.</p>
<h3>Usage</h3>
<p>Tu t'engages à ne pas utiliser le service pour des contenus illégaux, haineux, harcelants, ou portant atteinte aux droits d'autrui, ni pour tenter de contourner ses protections ou d'épuiser ses ressources partagées. Tu restes responsable des contenus que tu envoies et de l'usage que tu fais des réponses, y compris des images générées.</p>
<h3>Disponibilité et limites</h3>
<p>Le service s'appuie sur des offres gratuites de tiers : il peut être limité, interrompu ou modifié à tout moment, sans préavis. Des plafonds quotidiens peuvent s'appliquer. L'éditeur ne peut être tenu responsable des dommages résultant de l'usage du service, dans les limites permises par la loi.</p>
<h3>Données personnelles</h3>
<p>Voir la politique de confidentialité.</p>
<h3>Droit applicable</h3>
<p>Droit français. En cas de litige, les tribunaux français sont compétents, sous réserve de tes droits de consommateur (médiation de la consommation et juridictions de ton lieu de résidence).</p>
<p>Dernière mise à jour : ${MAJ}.</p>`],

  licences: ["Licences et crédits", () => `
<p>NEXUS AI utilise, entre autres :</p>
<ul><li><b>Puter.js</b> (puter.com) : comptes et accès à des IA ;</li>
<li><b>Cloudflare Workers AI</b> et <b>Cloudflare Workers</b> : modèles d'IA et relais ;</li>
<li><b>Groq</b> et <b>OpenRouter</b> : accès à des modèles d'IA ;</li>
<li><b>Wikipédia</b> (CC BY-SA) et <b>Wiktionnaire</b> : extraits cités avec leur source ;</li>
<li><b>DuckDuckGo</b> : réponses instantanées ;</li>
<li><b>Tesseract.js</b> (Apache-2.0) : lecture du texte des images ;</li>
<li><b>PDF.js</b> (Apache-2.0), <b>Mammoth</b> (BSD-2), <b>SheetJS</b> (Apache-2.0), <b>JSZip</b> (MIT/GPLv3), <b>jsPDF</b> (MIT) : lecture et création de fichiers ;</li>
<li>Les modèles d'IA appartiennent à leurs auteurs respectifs (Meta, Google, OpenAI, Mistral, Qwen, Z.ai, DeepSeek, etc.) et sont soumis à leurs licences.</li></ul>
<p>Les marques citées appartiennent à leurs propriétaires. Contact : ${CT()}.</p>`],
};

export const ORDRE = ["confidentialite", "cgu", "mentions", "licences"];
export const ACCUEIL = `<p><b>Avant de commencer :</b></p>
<ul><li>Nexus est une <b>IA</b> : ses réponses peuvent contenir des erreurs.</li>
<li>Tes messages sont envoyés à des services d'IA tiers pour obtenir une réponse. Tes conversations restent <b>sur ton appareil</b>.</li>
<li>Une <b>mesure d'audience anonyme</b> (simples compteurs) est active ; tu peux la couper dans les Réglages.</li>
<li>N'envoie pas de données sensibles. Service réservé aux <b>15 ans et plus</b>.</li></ul>`;
