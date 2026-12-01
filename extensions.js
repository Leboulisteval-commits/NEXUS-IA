// NEXUS AI — extensions (accessoires). Elles s'ajoutent au cœur sans le modifier :
// OUTILS (menu ＋), MODES, LOCAUX (menu Local), AVANT (outils déclenchés par la décision du routeur), RENDUS (cartes sous une réponse).
import { ic, icone, OUTILS, MODES, LOCAUX, AVANT, RENDUS, EXPORTS, REGLAGES, nx, st, S, $, esc, toast, attente, ouvrir, fermer, afficherPiece, rendre, sauver, conv, demander, surFlux, echanges, md } from "./app.js";
import { RELAIS } from "./config.js";
import * as MA from "./miniapps.js";
import * as IMG from "./stockage.js";

export const relais = async (corps, ms = 60000, signal = null) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); if (signal) signal.addEventListener("abort", () => c.abort(), { once: true });
  try { const r = await fetch(RELAIS, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps), signal: c.signal }); const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || j.erreur || "HTTP " + r.status), { status: r.status }); return j; } finally { clearTimeout(t); } };
const arreter = (ctx) => { if (ctx.signal.aborted) throw Object.assign(new Error("Arrêté"), { kind: "arret" }); };
export const nm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

// =========== 0. LE ROUTEUR DÉCIDE (une seule fois par message, partagé par toutes les extensions) ===========
AVANT.push(async (texte, ctx) => {
  if (!navigator.onLine) return false;
  const prec = [...ctx.avant].reverse().find((x) => x.r === "u");
  ctx.attente("Nexus comprend ta demande…");
  ctx.decision = await nx.decider(texte, prec ? prec.c : ""); ctx.attente("");
  return false;
});

// =========== 1. LIEN : Nexus lit la page (ou les sous-titres YouTube) et la donne à l'IA en Markdown ===========
AVANT.push(async (texte, ctx) => {
  const u = (texte.match(/https?:\/\/[^\s<>"')\]]+/i) || [])[0]; if (!u || ctx.piece) return false;
  const url = u.replace(/[.,;:!?]+$/, ""); ctx.attente(/youtu\.?be/.test(url) ? "Nexus regarde la vidéo (sous-titres)…" : "Nexus lit la page…");
  let p = null; try { p = await relais({ action: "page", url }, 25000, ctx.signal); } catch (e) { arreter(ctx); p = { erreur: e.message }; }
  if (!p || p.erreur || !p.texte) { ctx.fin({ r: "a", err: 1, c: "Je n'ai pas pu lire " + (/youtu\.?be/.test(url) ? "cette vidéo" : "cette page") + (p && p.erreur ? " (" + p.erreur + ")" : "") + ". Vérifie l'adresse, ou copie-colle le texte qui t'intéresse." }); return true; }
  if (p.video && !p.transcription) { ctx.fin({ r: "a", err: 1, c: "Cette vidéo n'a pas de sous-titres lisibles : je préfère ne pas la résumer plutôt que d'inventer. Sur YouTube, « ⋯ » → « Afficher la transcription », copie le texte et colle-le ici." }); return true; }
  ctx.appui = "Contenu de " + (p.video ? "la vidéo" : "la page") + " « " + (p.titre || url) + " » (" + url + ") :\n" + p.texte;
  ctx.texte = texte.replace(u, "").trim() || (p.video ? "Résume cette vidéo en points clés." : "Résume cette page en points clés.");
  ctx.extra = { ...(ctx.extra || {}), src: [{ t: p.titre || url, u: p.url || url }] };
  if (ctx.decision && ctx.decision.action) ctx.decision = { ...ctx.decision, action: null, cat: "resume", f: "long_context", niveau: 4 };
  return false;
});
RENDUS.push((m) => m.src && m.src.length ? '<div class="srcs">' + ic("lien", 13) + " Sources : " + m.src.filter((x) => /^https?:/i.test(x.u)).map((x, k) => '<a href="' + esc(x.u) + '" target="_blank" rel="noopener">' + (m.src.length > 1 ? "<b>" + (k + 1) + ".</b> " : "") + esc(x.t) + "</a>").join(" · ") + "</div>" : "");

// =========== 1 bis. RECHERCHE WEB : reformuler → plusieurs recherches → lire les meilleures pages → réponse sourcée et datée ===========
// Déclenchée quand le routeur juge que la réponse dépend d'informations récentes, ou pour tout message en mode « Recherche approfondie ».
MODES.recherche = { t: "Recherche approfondie", s: "Nexus fouille le web (plusieurs recherches, pages lues en entier) avant chaque réponse", ic: "loupe" };
const aujourdhui = () => new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
/** Une petite IA rapide transforme la demande en vraies requêtes de moteur de recherche (avec la conversation et la date). */
async function requetesWeb(texte, prec, profond, signal) {
  const n = profond ? 4 : 2;
  const msgs = [{ role: "system", content: "Nous sommes le " + aujourdhui() + ". Transforme la demande en " + n + " requêtes courtes pour un moteur de recherche web, complémentaires (angles différents ; une en anglais si le sujet est international ou technique). Remplace « actuel », « aujourd'hui », « cette année » par la date réelle si utile. Indique aussi si c'est de l'actualité des derniers jours. Réponds UNIQUEMENT en JSON : {\"requetes\":[\"…\"],\"actu\":true|false}" },
    { role: "user", content: (prec ? "Message précédent : « " + String(prec).slice(0, 300) + " »\n" : "") + "Demande : " + texte.slice(0, 800) }];
  try {
    const l = nx.classer({ niveau: 4 }, { rapide: true }).slice(0, 4); if (!l.length) throw 0;
    const r = await nx.course(l, msgs, { maxTokens: 300, effort: "low", timeoutMs: 6000, relanceMs: 2500, signal, onToken: () => {} });
    const j = JSON.parse((String(r.texte).match(/\{[\s\S]*\}/) || ["{}"])[0]);
    const q = (Array.isArray(j.requetes) ? j.requetes : []).map((x) => String(x).trim().slice(0, 200)).filter(Boolean).slice(0, n);
    if (q.length) return { q: [...new Set([texte.slice(0, 200), ...q])].slice(0, n + 1), actu: j.actu === true };
  } catch (e) { if (signal && signal.aborted) throw e; }
  return { q: [texte.slice(0, 200)], actu: false };
}
/** Les paragraphes d'une page les plus utiles pour la demande, dans un budget (le reste n'est pas envoyé : économie de jetons). */
export function passagesUtiles(texte, demande, budget) {
  const mots = new Set(nm(demande).split(" ").filter((m) => m.length > 3));
  const paras = String(texte || "").split(/\n{2,}|\n(?=#)/).map((p) => p.trim()).filter((p) => p.length > 40);
  if (paras.join("\n\n").length <= budget) return paras.join("\n\n");
  const note = paras.map((p, i) => { const m = nm(p).split(" "); let s = 0; for (const x of m) if (mots.has(x)) s++; return { i, p, s: s / Math.sqrt(m.length + 5) + (i < 3 ? 0.3 : 0) + (/\b(19|20)\d\d\b/.test(p) ? 0.15 : 0) }; });
  const garde = []; let t = 0; for (const x of note.sort((a, b) => b.s - a.s)) { if (t + x.p.length > budget) continue; garde.push(x); t += x.p.length; if (t > budget * 0.95) break; }
  return garde.sort((a, b) => a.i - b.i).map((x) => x.p).join("\n\n[…]\n\n");
}
const dateCourte = (d) => { const x = new Date(d); return isNaN(x) ? String(d || "").slice(0, 20) : x.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }); };
export async function chercherWeb(texte, ctx, profond) {
  const prec = [...ctx.avant].reverse().find((x) => x.r === "u");
  ctx.attente(profond ? "Nexus prépare ses recherches…" : "Nexus cherche sur le web…");
  const { q, actu } = await requetesWeb(texte, prec && prec.c, profond, ctx.signal);
  ctx.attente((profond ? "Recherche approfondie" : "Recherche") + " : " + q.length + " recherche" + (q.length > 1 ? "s" : "") + "…");
  const lots = await Promise.allSettled(q.map((x, i) => relais({ action: "web", q: x, frais: true, actu: actu && i === 0, profond }, 15000, ctx.signal)));
  arreter(ctx);
  // Fusion : une page trouvée par plusieurs recherches remonte ; doublons retirés
  const vus = new Map();
  lots.forEach((l, k) => { if (l.status !== "fulfilled") return; (l.value.resultats || []).forEach((r, i) => { if (!/^https?:/i.test(r.url)) return; const u = r.url.replace(/#.*$/, ""); const v = vus.get(u) || { ...r, url: u, score: 0, extraits: [] }; v.score += 1 / (i + 1.5) + (k === 0 ? 0.1 : 0); if (r.extrait && !v.extraits.includes(r.extrait)) v.extraits.push(r.extrait); if (r.date && !v.date) v.date = r.date; vus.set(u, v); }); });
  const inst = lots.map((l) => l.status === "fulfilled" && l.value.instantane).find(Boolean);
  const res = [...vus.values()].sort((a, b) => b.score - a.score).slice(0, profond ? 10 : 6);
  if (!res.length) return null;
  // Lecture des meilleures pages en entier (en parallèle) ; si une page ne s'ouvre pas, ses extraits suffisent
  const aLire = res.slice(0, profond ? 5 : 3);
  ctx.attente("Nexus lit " + aLire.length + " pages…");
  const pages = await Promise.allSettled(aLire.map((r) => relais({ action: "page", url: r.url }, 12000, ctx.signal)));
  arreter(ctx);
  pages.forEach((p, i) => { if (p.status === "fulfilled" && p.value && p.value.texte && !p.value.erreur) aLire[i].texte = passagesUtiles(p.value.texte, texte + " " + q.join(" "), profond ? 5000 : 3000); });
  const blocs = res.map((r, i) => "### [" + (i + 1) + "] " + r.titre + "\n" + r.url + (r.date ? " — publié le " + dateCourte(r.date) : "") + "\n" + (r.texte || r.extraits.join("\n…\n")));
  return { res, appui: "RÉSULTATS DE RECHERCHE WEB (faite le " + aujourdhui() + ", requêtes : " + q.map((x) => "« " + x + " »").join(", ") + ")\n\n" + (inst ? "Réponse rapide (" + (inst.source || "encyclopédie") + ") : " + inst.texte + "\n\n" : "") + blocs.join("\n\n") };
}
const consigneWeb = (profond) => "Tu as accès à des RÉSULTATS DE RECHERCHE WEB réels et récents, donnés avec la demande. Nous sommes le " + aujourdhui() + "."
  + "\n- Réponds en t'appuyant d'abord sur ces sources, et cite-les avec leur numéro entre crochets juste après l'information, par exemple [2]. Plusieurs sources d'accord : [1][3]."
  + "\n- Les sources peuvent être anciennes ou se contredire : la plus RÉCENTE l'emporte pour tout ce qui change avec le temps (personne en poste, prix, résultat, chiffres). Si une page parle d'un successeur ou d'un événement plus récent, c'est cette information qui compte. Signale un désaccord important entre sources."
  + "\n- Ne contredis pas les sources avec tes connaissances d'entraînement, qui sont plus anciennes. Si les sources ne permettent pas de répondre, dis-le franchement, donne ce que tu sais en précisant que ce n'est pas vérifié."
  + "\n- N'invente aucun lien ni aucune source ; ne recopie pas la liste des sources à la fin (elle est affichée sous ta réponse)."
  + (profond ? "\n- RECHERCHE APPROFONDIE : fais un vrai rapport, complet et structuré : une réponse directe en 2-3 phrases d'abord, puis des parties avec titres, les chiffres et dates précis, un tableau si ça aide à comparer, les points incertains ou débattus, et une conclusion pratique." : "\n- L'essentiel d'abord, précis (noms, dates, chiffres), puis le détail utile.");
AVANT.push(async (texte, ctx) => {
  const d = ctx.decision, profond = ctx.modes.has("recherche");
  if (ctx.piece || ctx.appui || (d && d.action) || !navigator.onLine || !(nx.caps && nx.caps.web)) return false;
  if (!profond && !(d && d.web)) return false;
  if (profond && d && d.cat === "conversation" && texte.length < 60) return false; // « merci », « salut » : pas de recherche
  let r = null;
  try { r = await chercherWeb(texte, ctx, profond); } catch (e) { arreter(ctx); r = null; }
  ctx.attente("");
  if (!r) return false; // pas de résultat : l'IA répond avec ses connaissances en le disant (consigne du cœur)
  ctx.appui = r.appui; ctx.consigneTache = consigneWeb(profond);
  ctx.decision = { ...(d || { cat: "actualite", f: "general" }), web: false, webLu: true, niveau: Math.max(profond ? 5 : 4, (d && d.niveau) || 0) };
  if (profond) ctx.maxTokens = 6000;
  ctx.extra = { ...(ctx.extra || {}), src: r.res.map((x) => ({ t: x.titre + (x.date ? " (" + dateCourte(x.date) + ")" : ""), u: x.url })), web: profond ? "profond" : "web" };
  return false;
});

// =========== 2. PHOTO JOINTE : une IA qui voit l'analyse ; « transforme-la en… » la retouche ===========
const reduire = (fichier, max = 1600) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", 0.86)); }; im.onerror = ko; im.src = r.result; }; r.onerror = ko; r.readAsDataURL(fichier); });
export async function joindre(fichier) {
  if (!fichier) return;
  if (/^image\//.test(fichier.type)) { try { const d = await reduire(fichier); st.piece = { type: "image", nom: fichier.name || "photo.jpg", data: d, apercu: d }; afficherPiece(); $("#in").focus(); } catch { toast("Image illisible"); } return; }
  for (const f of JOINDRE) if (await f(fichier)) return;
  toast("Ce type de fichier n'est pas encore pris en charge.");
}
export const JOINDRE = []; // lecteurs de fichiers supplémentaires (étape 4)
OUTILS.push({ k: "joindre", ic: "trombone", t: "Joindre une photo ou un fichier", s: "Nexus la regarde, la lit ou la retouche", faire: () => { const i = document.createElement("input"); i.type = "file"; i.accept = "image/*,.pdf,.txt,.md,.csv,.json,.docx,.xlsx,.pptx,.odt,audio/*"; i.onchange = () => joindre(i.files[0]); i.click(); } });
const RETOUCHE = /\b(transforme|retouche|modifie|change|rends?|mets?|ajoute|enleve|supprime|colorie|style|version|fais[- ]en|en (?:aquarelle|dessin|manga|noir et blanc|cartoon|peinture))\b/;
AVANT.push(async (texte, ctx) => {
  if (!ctx.piece || ctx.piece.type !== "image") return false;
  const veutRetouche = (ctx.decision && ctx.decision.action === "image") || RETOUCHE.test(nm(texte)) && !/\?$/.test(texte.trim());
  if (veutRetouche) {
    ctx.attente("Retouche de la photo… (10 à 40 s)");
    try { const j = await relais({ action: "retouche", image: ctx.piece.data, prompt: texte }, 90000, ctx.signal); if (!j.image) throw new Error("vide"); const id = await IMG.garder(j.image); ctx.fin({ r: "a", c: "Voici ta photo retouchée.", img: id, prompt: texte }); }
    catch (e) { arreter(ctx); ctx.fin({ r: "a", err: 1, c: "Je n'ai pas pu retoucher cette photo pour le moment. Réessaie dans un instant." }); }
    return true;
  }
  ctx.images = [ctx.piece.data]; ctx.attente("Une IA qui voit regarde ta photo…");
  if (!nx.classer({ f: "general", niveau: 3 }, { fonction: "vision" }).length) { ctx.fin({ r: "a", err: 1, c: "Aucune IA capable de voir les images n'est disponible pour le moment. Ajoute une clé (Gemini par exemple) dans les réglages, ou réessaie plus tard." }); return true; }
  ctx.decision = { ...(ctx.decision || {}), cat: ctx.decision?.cat || "explication", f: "general", niveau: 3, action: null, web: false };
  return false;
});

// =========== 3. CRÉER UNE IMAGE : le meilleur modèle d'images (ta clé d'abord, sinon Flux par le relais) ===========
async function creerImage(prompt, signal) {
  const cand = nx.registre.candidats("image").filter((c) => !nx.enPause(c));
  for (const c of cand.filter((x) => x.type === "perso" && x.adaptateur === "openai-images")) {
    const p = nx.perso.find((x) => "perso:" + x.nom === c.fournisseur); if (!p) continue;
    try { const r = await fetch(p.url.replace(/\/+$/, "") + "/images/generations", { method: "POST", signal, headers: { "Content-Type": "application/json", Authorization: "Bearer " + p.cle }, body: JSON.stringify({ model: c.modele, prompt, n: 1, size: "1024x1024", response_format: "b64_json" }) });
      const j = await r.json().catch(() => ({})); const d = j.data && j.data[0]; const src = d && (d.b64_json ? "data:image/png;base64," + d.b64_json : d.url);
      if (r.ok && src) { nx.registre.noter(c.fournisseur, c.modele, { ok: true, fonction: "image" }); return { src, ia: { fournisseur: c.fournisseur, modele: c.modele } }; }
      nx.registre.noter(c.fournisseur, c.modele, { ok: false, fonction: "image" }); } catch (e) { if (signal && signal.aborted) throw e; }
  }
  const j = await relais({ image: true, prompt }, 90000, signal); if (!j.image) throw new Error("image vide");
  return { src: j.image, ia: { fournisseur: "cloudflare", modele: "flux" } };
}
AVANT.push(async (texte, ctx) => {
  if (ctx.piece || !ctx.decision || ctx.decision.action !== "image") return false;
  ctx.attente("Création de l'image… (10 à 30 s)");
  try { const r = await creerImage(texte.replace(/^\s*(?:dessine|crée|cree|fais|génère|genere|imagine)(?:[- ]moi)?\s+(?:une?\s+)?(?:image|dessin|illustration)?\s*(?:de|d'|d’)?\s*/i, "").trim() || texte, ctx.signal); const id = await IMG.garder(r.src); ctx.fin({ r: "a", c: "Voici ton image.", img: id, prompt: texte, ia: r.ia }); }
  catch (e) { arreter(ctx); ctx.fin({ r: "a", err: 1, c: "Je n'ai pas pu créer cette image pour le moment. Réessaie dans un instant." }); }
  return true;
});
RENDUS.push((m, i) => m.img ? '<div class="imgbox"><img data-imgid="' + esc(m.img) + '" alt="' + esc(m.prompt || "image") + '"><button type="button" class="b2 act" data-imgdl="' + esc(m.img) + '">' + ic("telecharger", 16) + ' Enregistrer l\'image</button></div>' : "");
OUTILS.push({ k: "image", ic: "image", t: "Créer une image", s: "Décris ce que tu veux voir", faire: () => { $("#in").value = "Crée une image de "; $("#in").focus(); } });
const hydrater = async () => { for (const im of document.querySelectorAll("img[data-imgid]:not([src])")) { const s = await IMG.lire(im.dataset.imgid).catch(() => null); if (s) im.src = s; else im.replaceWith(Object.assign(document.createElement("p"), { className: "petit", textContent: "(image effacée de l'appareil)" })); } };
new MutationObserver(() => { hydrater(); brancherApplis(); }).observe($("#msgs"), { childList: true, subtree: true });

// =========== 4. MINI-APPLI : l'IA écrit l'appli, Nexus l'affiche dans un cadre protégé, la teste et la fait réparer ===========
const consigneAppli = (retouches, base) => "Tu es un développeur front-end et un designer d'interfaces de très haut niveau. Tu crées une MINI-APPLI web interactive qui s'affiche dans une conversation, sur téléphone comme sur ordinateur, dans un cadre isolé sans Internet."
      +(retouches && base
        ? "\nTu reçois une appli existante à corriger ou modifier. Réponds UNIQUEMENT avec des RETOUCHES CIBLÉES, une ou plusieurs, chacune exactement sous cette forme (sans bloc ```) :\n<<<<<<< CHERCHER\n(lignes copiées À L'IDENTIQUE du code actuel, assez pour être uniques)\n=======\n(les lignes qui les remplacent)\n>>>>>>> REMPLACER\nPour ajouter du code, cherche la ligne voisine et remets-la avec l'ajout. Rien d'autre que les retouches. Si la modification change plus de la moitié du code, renvoie plutôt le document complet dans un seul bloc ```html."
          +"\nLe document complet (si tu le renvoies) suit ces règles : <!doctype html>, <html lang=\"fr\">, <head> avec <meta charset=\"utf-8\">, <meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">, un <title>, un <style>, puis le <body> et un seul <script> juste avant </body>."
        : "\nRéponds UNIQUEMENT avec un seul bloc ```html contenant un document HTML complet : <!doctype html>, <html lang=\"fr\">, <head> avec <meta charset=\"utf-8\">, <meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">, un <title> court et parlant, un <style>, puis le <body> et un seul <script> juste avant </body>. Rien avant le bloc, rien après.")
      +"\n\nRÈGLES TECHNIQUES (obligatoires) :"
      +"\n- Un seul fichier en HTML, CSS et JavaScript moderne sans bibliothèque. AUCUNE ressource externe : pas de CDN, pas de police web, pas d'image distante, pas de fetch ni d'appel réseau (tout est bloqué). Pour les visuels : SVG, émojis, dégradés CSS ou canvas."
      +"\n- N'utilise jamais alert, confirm ni prompt : messages, confirmations et saisies se font dans la page."
      +"\n- Code robuste, testé mentalement ligne par ligne : toutes les variables déclarées, éléments du DOM existants avant d'être utilisés, aucune erreur dans la console, cas limites gérés (champ vide, texte au lieu d'un nombre, division par zéro, double clic), pas de boucle infinie. Animations avec requestAnimationFrame, arrêtées quand la partie est finie."
      +"\n- Le contenu s'affiche dès le chargement (pas d'écran vide), sans dépendre d'un clic préalable."
      +"\n- localStorage fonctionne et est sauvegardé automatiquement : utilise-le pour garder ce qui compte pour l'utilisateur (meilleur score, liste, réglages), avec try/catch et une valeur par défaut."
      +"\n- Moins de 45 000 caractères au total : un code clair, bien organisé et commenté sobrement."
      +"\n\nDESIGN (niveau application professionnelle) :"
      +"\n- Mobile d'abord : parfait dès 320 px de large, RIEN ne déborde horizontalement (pas de largeur fixe en px au-delà de 280 px, utilise max-width, %, flex-wrap, grid avec minmax). Contenu centré avec max-width: 720px sur ordinateur. Zones tactiles d'au moins 44 px."
      +"\n- Couleurs : utilise UNIQUEMENT ces variables CSS déjà définies (elles suivent le thème clair ou sombre de Nexus) : --nx-fond (fond), --nx-surface (cartes, boutons secondaires), --nx-texte, --nx-doux (texte secondaire), --nx-accent (bouton principal, éléments actifs), --nx-accent-texte (texte sur l'accent), --nx-bord, --nx-ok (succès), --nx-erreur, --nx-rayon (arrondi). Tu peux les mélanger (color-mix, opacité) mais jamais de fond ou de texte de couleur fixe."
      +"\n- Interface claire et moderne : un titre, une consigne courte, une hiérarchie visible, des cartes arrondies, des ombres légères, des transitions douces, des retours visuels immédiats (bonne ou mauvaise réponse, bouton choisi, progression)."
      +"\n- Accessible : de vrais <button>, des <label> pour les champs, contraste suffisant, aria-live=\"polite\" sur la zone des résultats, utilisable au clavier."
      +"\n\nCONTENU :"
      +"\n- En français, sauf demande contraire, avec un ton simple et chaleureux. Tutoie l'utilisateur."
      +"\n- Contenu exact et vérifié : réponses de quiz justes et sans ambiguïté, calculs et formules corrects, règles du jeu respectées. Jamais de texte de remplissage. Si une valeur réelle change avec le temps (taux, prix), présente-la comme une valeur d'exemple modifiable."
      +"\n- AMBITION : vise le niveau d'une vraie appli du commerce, pas une démo. Pense d'abord à ce qui rendrait l'appli vraiment agréable et utile, puis construis-la entièrement."
      +"\n- JEUX : boucle de jeu fluide (requestAnimationFrame, delta-temps), contrôles tactiles (boutons à l'écran ou glisser) ET clavier, difficulté progressive ou niveaux, effets visuels (particules, secousse, transitions), petits sons générés avec la Web Audio API (avec un bouton pour couper le son), pause, écran de début et écran de fin, meilleur score sauvegardé. Graphismes soignés en canvas ou SVG (pas de simples carrés gris)."
      +"\n- OUTILS et CALCULATEURS : résultats en direct, explications claires, graphique ou visuel si utile (canvas/SVG), validation des champs avec messages d'aide, bouton pour réinitialiser, données sauvegardées."
      +"\n- QUIZ : questions variées et intéressantes, difficulté croissante, minuteur facultatif, récapitulatif final des erreurs."
      +"\n- Complet et utilisable tout de suite : un quiz a au moins 10 questions mélangées, une barre de progression, un score, l'explication de chaque réponse et un bouton « Rejouer » ; un jeu affiche ses règles, un score, une fin et « Rejouer » ; un simulateur ou un calculateur se met à jour en direct avec des valeurs d'exemple ; un outil de suivi garde ses données."
      ;
async function genererAppli(demande, { base = "", problemes = null, retouches = false, ctx }) {
  const user = base ? "Voici la mini-appli actuelle :\n```html\n" + String(base).slice(0, 60000) + "\n```\n\n" + (problemes && problemes.length ? "En la testant, Nexus a trouvé ces problèmes :\n- " + problemes.slice(0, 8).join("\n- ") + "\n\nCorrige-les tous" + (retouches ? ", avec des retouches ciblées." : ", et renvoie le document COMPLET corrigé.") : "Modification demandée : " + demande + (retouches ? "\nApplique-la avec des retouches ciblées." : "\nRenvoie le document COMPLET mis à jour.")) : "Demande : " + demande;
  let n = 0; const r = await nx.repondre({ texte: user, systeme: consigneAppli(retouches, base), sansContexte: true, decision: { cat: "appli", f: "code", niveau: 5, action: "appli" }, maxTokens: retouches ? 8000 : 16000, signal: ctx.signal, onToken: (t) => { if (++n % 20 === 0) ctx.attente((base ? "Nexus modifie ton appli" : "Nexus écrit ton appli") + " · " + Math.min(97, Math.round(t.length / 140)) + " %"); } });
  return r;
}
AVANT.push(async (texte, ctx) => {
  // Modifier l'appli : seulement si elle est la toute dernière réponse et que le routeur n'a pas décidé une autre action
  const derniere = [...ctx.avant].reverse().find((x) => x.r === "a"), autre = ctx.decision && ctx.decision.action && ctx.decision.action !== "appli";
  const modif = derniere && derniere.appli && !autre && !ctx.appui && (MA.estModificationAppli(texte) || (ctx.decision && ctx.decision.action === "appli" && !MA.estDemandeAppli(texte)));
  if (!(ctx.decision && ctx.decision.action === "appli") && !modif) return false;
  const base = modif ? derniere.appli.html : ""; let html = null, ia = null;
  try {
    if (base) { const r = await genererAppli(texte, { base, retouches: true, ctx }); ia = r.ia; if (MA.contientRetouches(r.texte)) { const a = MA.appliquerRetouches(base, r.texte); if (a) html = a.html; } else html = MA.extraireHtml(r.texte); }
    if (!html) { ctx.attente(base ? "Nexus modifie ton appli…" : "Nexus écrit ton appli…"); const r = await genererAppli(texte, { base, ctx }); ia = r.ia; html = MA.extraireHtml(r.texte); }
    if (!html) throw new Error("pas d'appli");
    ctx.attente("Nexus teste ton appli (affichage, boutons, erreurs)…");
    let probs = [...MA.problemesStatiques(html).filter((p) => !/alert\/confirm\/prompt/.test(p)), ...(await MA.testerAppli(html)).problemes];
    if (probs.length) { ctx.attente("Nexus corrige " + probs.length + " problème(s) trouvé(s) pendant le test…"); const r = await genererAppli(texte, { base: html, problemes: probs, retouches: true, ctx }); let h2 = MA.contientRetouches(r.texte) ? (MA.appliquerRetouches(html, r.texte) || {}).html : MA.extraireHtml(r.texte); if (h2) { const p2 = [...MA.problemesStatiques(h2).filter((p) => !/alert\/confirm\/prompt/.test(p)), ...(await MA.testerAppli(h2)).problemes]; if (p2.length < probs.length) { html = h2; probs = p2; } } }
    const titre = MA.titreAppli(html, texte);
    ctx.fin({ r: "a", c: base ? "**" + titre + "** est à jour." : "Voici **" + titre + "**, prête à utiliser ici même. Pour la changer, écris ce que tu veux (par exemple « ajoute un chronomètre »).", appli: { id: "ap" + Date.now().toString(36), titre, html, verifiee: !probs.length }, ia });
  } catch (e) { arreter(ctx); ctx.fin({ r: "a", err: 1, c: "Je n'ai pas pu " + (base ? "modifier" : "créer") + " cette mini-appli pour le moment. Réessaie dans un instant." }); }
  return true;
});
RENDUS.push((m) => m.appli ? '<div class="appli" data-app="' + esc(m.appli.id) + '"><div class="appli-tete"><span class="appli-ic">' + ic("appli", 18) + '</span><b>' + esc(m.appli.titre) + "</b>" + (m.appli.verifiee ? '<span class="ok">' + ic("ok", 12) + ' Testée</span>' : "") + '<button type="button" data-applein="' + esc(m.appli.id) + '" aria-label="Plein écran">' + ic("agrandir", 15) + '</button><button type="button" data-appdl="' + esc(m.appli.id) + '" aria-label="Télécharger l\'appli">' + ic("telecharger", 15) + '</button></div><iframe sandbox="allow-scripts allow-forms" title="Mini-appli : ' + esc(m.appli.titre) + '" data-app="' + esc(m.appli.id) + '"></iframe></div>' : "");
const trouverAppli = (id) => { for (const c of st.convs) for (const m of c.m) if (m.appli && m.appli.id === id) return m.appli; return null; };
function brancherApplis() { for (const f of document.querySelectorAll("iframe[data-app]:not([data-ok])")) { const a = trouverAppli(f.dataset.app); if (!a) continue; f.dataset.ok = "1"; f.srcdoc = MA.preparerDocument(a.html, { id: a.id }); } }
addEventListener("message", (e) => { const d = e.data || {}; if (d.type !== "hauteur" || !d.nexusAppli) return; const f = document.querySelector('iframe[data-app="' + d.nexusAppli + '"]'); if (f && !f.closest(".appli.plein")) f.style.height = Math.max(220, Math.min(+d.h || 420, innerHeight * 0.75)) + "px"; });
OUTILS.push({ k: "appli", ic: "appli", t: "Mini-appli", s: "Jeu, quiz, simulateur ou outil à utiliser ici", faire: () => { $("#in").value = "Crée une mini-appli : "; $("#in").focus(); } });

// =========== 5. MAIL, SMS, AGENDA : l'IA prépare, tu valides dans TES applis (rien n'est envoyé sans toi) ===========
const FORMES = { mail: '{"destinataire":"adresse e-mail seulement si elle est écrite dans la demande, sinon vide","objet":"objet court","corps":"le mail complet, prêt à envoyer"}', sms: '{"numero":"numéro seulement s\'il est écrit, sinon vide","texte":"le SMS, court et naturel"}', agenda: '{"titre":"titre court","debut":"AAAA-MM-JJTHH:MM","fin":"AAAA-MM-JJTHH:MM ou vide","lieu":"lieu ou vide","notes":"détails ou vide"}' };
AVANT.push(async (texte, ctx) => {
  const d = ctx.decision; if (!d || (d.action !== "message" && d.action !== "agenda")) return false;
  const type = d.action === "agenda" ? "agenda" : /\b(sms|texto|message texte)\b/.test(nm(texte)) ? "sms" : "mail";
  ctx.attente(type === "agenda" ? "Nexus prépare le rendez-vous…" : "Nexus rédige ton " + (type === "sms" ? "SMS" : "mail") + "…");
  const auj = new Date(), jours = []; for (let i = 1; i <= 7; i++) { const x = new Date(auj.getFullYear(), auj.getMonth(), auj.getDate() + i); jours.push(x.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) + " = " + x.toISOString().slice(0, 10)); }
  const sys = "Tu prépares une action pour l'utilisateur. Nous sommes le " + auj.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + " (" + auj.toISOString().slice(0, 10) + "), " + auj.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) + ". Jours suivants : " + jours.join(" ; ") + ".\nRéponds UNIQUEMENT par un objet JSON valide, sans texte autour, de la forme : " + FORMES[type] + (type === "agenda" ? ". Sans heure de fin, mets une heure plus tard." : ". En français, ton adapté au destinataire. N'invente aucune information personnelle : laisse [entre crochets] ce que tu ne sais pas (nom, date…).");
  try {
    const r = await nx.repondre({ texte, systeme: sys, sansContexte: true, decision: { cat: d.cat, f: "general", niveau: 4 }, maxTokens: 2000, signal: ctx.signal });
    const j = JSON.parse((String(r.texte).replace(/```(?:json)?/gi, "").match(/\{[\s\S]*\}/) || ["{}"])[0]);
    ctx.fin({ r: "a", c: type === "agenda" ? "📅 **" + (j.titre || "Rendez-vous") + "** — " + new Date(j.debut).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) + (j.lieu ? " · " + j.lieu : "") : type === "sms" ? "📱 " + j.texte : "**Objet :** " + (j.objet || "") + "\n\n" + (j.corps || ""), action: { type, ...j }, ia: r.ia });
  } catch (e) { arreter(ctx); ctx.fin({ r: "a", err: 1, c: "Je n'ai pas pu préparer ce " + (type === "agenda" ? "rendez-vous" : type === "sms" ? "SMS" : "mail") + ". Réessaie en le formulant autrement." }); }
  return true;
});
const ics = (a) => { const f = (s) => String(s || "").replace(/[-:]/g, "").slice(0, 13) + "00"; const fin = a.fin || new Date(new Date(a.debut).getTime() + 3600e3).toISOString().slice(0, 16); return "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//NEXUS AI//FR\r\nBEGIN:VEVENT\r\nUID:" + Date.now() + "@nexus\r\nDTSTAMP:" + f(new Date().toISOString().slice(0, 16)) + "\r\nDTSTART:" + f(a.debut) + "\r\nDTEND:" + f(fin) + "\r\nSUMMARY:" + String(a.titre || "Rendez-vous").replace(/[,;]/g, " ") + (a.lieu ? "\r\nLOCATION:" + a.lieu : "") + (a.notes ? "\r\nDESCRIPTION:" + String(a.notes).replace(/\n/g, "\\n") : "") + "\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n"; };
RENDUS.push((m, i) => { const a = m.action; if (!a) return ""; if (a.type === "mail") return '<div class="actions"><a class="b2 act pri" href="mailto:' + esc(a.destinataire || "") + "?subject=" + encodeURIComponent(a.objet || "") + "&body=" + encodeURIComponent(a.corps || "") + '">' + ic("mail", 16) + ' Ouvrir dans ma messagerie</a></div>';
  if (a.type === "sms") return '<div class="actions"><a class="b2 act pri" href="sms:' + esc(a.numero || "") + (/iPhone|iPad/.test(navigator.userAgent) ? "&" : "?") + "body=" + encodeURIComponent(a.texte || "") + '">' + ic("bulle", 16) + ' Ouvrir dans mes SMS</a></div>';
  return '<div class="actions"><button type="button" class="b2 act pri" data-ics="' + i + '">' + ic("calendrier", 16) + ' Ajouter à mon agenda</button></div>'; });
OUTILS.push({ k: "mail", ic: "mail", t: "Mail, SMS, agenda", s: "Nexus prépare, tu valides dans tes applis", faire: () => { $("#in").value = "Écris un mail à "; $("#in").focus(); } });

// =========== 6. EXÉCUTER DU CODE (Python, JavaScript) sur l'appareil, dans un espace isolé ===========
const exec = () => import("./execution.js");
new MutationObserver(() => { for (const c of document.querySelectorAll(".code:not([data-exe])")) { c.dataset.exe = "1"; if (/^(py|python|python3|js|javascript)$/i.test(c.dataset.lang || "")) c.querySelector(".cbtn").insertAdjacentHTML("afterbegin", '<button type="button" class="run" data-exec>▶ Exécuter</button>'); } }).observe($("#msgs"), { childList: true, subtree: true });

// =========== clics des cartes ===========
$("#msgs").addEventListener("click", async (e) => {
  const b = e.target.closest("button"); if (!b) return; const c = conv();
  if (b.hasAttribute("data-exec")) {
    const bloc = b.closest(".code"), code = bloc.querySelector("code").textContent, py = /^py/i.test(bloc.dataset.lang); let boite = bloc.querySelector(".sortie"); if (!boite) { boite = document.createElement("div"); boite.className = "sortie"; boite.innerHTML = '<div class="sortie-h">Résultat</div><pre></pre>'; bloc.appendChild(boite); } const out = boite.querySelector("pre"); out.textContent = py ? "Préparation de Python (la 1re fois, quelques secondes)…" : "Exécution…";
    try { const E = await exec(); const r = py ? await E.executerPython(code, { onProgress: (t) => { out.textContent = t; } }) : await E.executerJS(code); out.textContent = (r.sortie || "") + (r.erreur ? "\n⚠️ " + r.erreur : "") || "(aucune sortie)"; for (const u of r.images || []) out.insertAdjacentHTML("beforeend", '<img src="' + esc(u) + '" alt="graphique">'); }
    catch (x) { out.textContent = "⚠️ " + (x && x.message || x); } return;
  }
  if (b.dataset.imgdl) { const s = await IMG.lire(b.dataset.imgdl); if (!s) return; const a = document.createElement("a"); a.href = s; a.download = "nexus-image.png"; a.click(); return; }
  if (b.dataset.ics) { const m = c && c.m[+b.dataset.ics]; if (!m) return; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics(m.action)], { type: "text/calendar" })); a.download = "rendez-vous.ics"; a.click(); return; }
  if (b.dataset.applein) { const box = b.closest(".appli"); box.classList.toggle("plein"); b.innerHTML = box.classList.contains("plein") ? "✕ Fermer" : ic("agrandir", 15); return; }
  if (b.dataset.appdl) { const a = trouverAppli(b.dataset.appdl); if (!a) return; const l = document.createElement("a"); l.href = URL.createObjectURL(new Blob([MA.documentAutonome(a.html)], { type: "text/html" })); l.download = (String(a.titre || "appli").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") || "appli") + ".html"; l.click(); }
});

// =========== 7. FICHIERS JOINTS : lus sur l'appareil, convertis en Markdown, puis donnés à l'IA ===========
const lireFichiers = () => import("./fichiers.js"), VX = () => import("./voix.js");
const taille = (n) => n > 1e6 ? (n / 1e6).toFixed(1).replace(".", ",") + " Mo" : Math.max(1, Math.round(n / 1e3)) + " ko";
const ICONES = [[/\.pdf$/i, "document"], [/\.(docx|odt)$/i, "document"], [/\.(xlsx|xls|ods|csv|tsv)$/i, "colonnes"], [/\.(pptx|odp)$/i, "document"], [/\.(json|xml|ya?ml|toml|ini)$/i, "code"], [/\.(js|mjs|ts|tsx|jsx|py|java|c|h|cpp|cs|go|rs|php|rb|sh|sql|html?|css|kt|swift)$/i, "code"], [/^audio\/|\.(mp3|m4a|wav|ogg|opus|flac|aac|webm)$/i, "journalAudio"]];
const iconeDe = (f) => (ICONES.find(([r]) => r.test(f.name) || r.test(f.type || "")) || [0, "document"])[1];
async function lirePiece(f, lire) {
  const p = { type: "doc", nom: f.name || "fichier", icone: iconeDe(f), info: "Lecture…", lecture: true }; st.piece = p; afficherPiece();
  try {
    const r = await lire((t) => { if (st.piece === p) { p.info = t; afficherPiece(); } });
    if (st.piece !== p) return true; // retiré entre-temps
    const texte = String(r.texte || "").trim();
    if (!texte) { st.piece = null; afficherPiece(); toast(r.vide || "Je n'ai trouvé aucun texte dans ce fichier."); return true; }
    Object.assign(p, { texte, lecture: false, info: r.info || taille(f.size) });
    afficherPiece(); $("#in").focus();
  } catch (e) { if (st.piece === p) { st.piece = null; afficherPiece(); } toast("Impossible de lire ce fichier" + (e && e.message ? " (" + String(e.message).slice(0, 60) + ")" : "") + "."); }
  return true;
}
// Documents bureautiques (PDF, Word, Excel, PowerPoint, OpenDocument)
JOINDRE.push((f) => /\.(pdf|docx|xlsx|xls|ods|pptx|odt|odp)$/i.test(f.name) || f.type === "application/pdf" ? lirePiece(f, async (prog) => {
  if (f.size > 40e6) throw new Error("plus de 40 Mo");
  const F = await lireFichiers(), r = await F.readDoc(f, prog);
  const info = [r.pages ? r.pages + (/pptx|odp/.test(r.src) ? " diapositive" : " page") + (r.pages > 1 ? "s" : "") : "", taille(f.size), r.trunc ? "début seulement" : ""].filter(Boolean).join(" · ");
  return { texte: r.text, info };
}) : false);
// Textes, code, données
const TEXTE = /\.(txt|md|markdown|csv|tsv|json|jsonl|xml|html?|css|js|mjs|cjs|ts|tsx|jsx|py|java|c|h|cpp|cs|go|rs|php|rb|sh|sql|log|ya?ml|toml|ini|cfg|conf|srt|vtt|tex|kt|swift|r|lua|pl|dart|vue|svelte)$/i;
JOINDRE.push((f) => TEXTE.test(f.name) || /^text\//.test(f.type) ? lirePiece(f, async () => {
  const brut = await f.slice(0, 800000).text(), ext = (f.name.split(".").pop() || "").toLowerCase();
  const lignes = brut.split("\n").length;
  return { texte: (/^(txt|md|markdown|csv|tsv|log|srt|vtt|html?)$/.test(ext) ? brut : "```" + ext + "\n" + brut + "\n```") + (f.size > 800000 ? "\n\n[… fichier coupé : seul le début a été lu]" : ""), info: lignes + " lignes · " + taille(f.size) };
}) : false);
// Audio : transcrit (Whisper), puis l'IA travaille sur le texte
JOINDRE.push((f) => /^audio\//.test(f.type) || /\.(mp3|m4a|wav|ogg|opus|flac|aac)$/i.test(f.name) ? lirePiece(f, async (prog) => {
  if (f.size > 10e6) throw new Error("audio de plus de 10 Mo : coupe-le en morceaux");
  prog("Transcription de l'audio…"); const V = await VX(), t = await V.transcrire(f, { nx });
  return { texte: "Transcription de l'enregistrement audio :\n" + t, info: "audio transcrit · " + taille(f.size), vide: "Aucune parole reconnue dans cet audio." };
}) : false);
// La pièce lue devient l'appui de la demande (placée juste après le routeur : les autres outils la voient)
AVANT.splice(1, 0, async (texte, ctx) => {
  if (!ctx.piece || ctx.piece.type !== "doc") return false;
  ctx.appui = "Fichier joint « " + ctx.piece.nom + " »" + (ctx.piece.info ? " (" + ctx.piece.info + ")" : "") + " :\n\n" + ctx.piece.texte;
  const d = ctx.decision || { cat: "explication", f: "general", niveau: 4 };
  ctx.decision = { ...d, action: d.action === "appli" ? "appli" : null, web: false, ...(ctx.piece.texte.length > 30000 ? { f: "long_context", niveau: Math.max(4, d.niveau || 0) } : {}) };
  return false;
});
// Glisser-déposer et coller un fichier ou une capture
let dep = 0;
addEventListener("dragenter", (e) => { if ([...(e.dataTransfer?.types || [])].includes("Files")) { dep++; document.documentElement.classList.add("depot"); } });
addEventListener("dragleave", () => { if (--dep <= 0) { dep = 0; document.documentElement.classList.remove("depot"); } });
addEventListener("dragover", (e) => { if ([...(e.dataTransfer?.types || [])].includes("Files")) e.preventDefault(); });
addEventListener("drop", (e) => { dep = 0; document.documentElement.classList.remove("depot"); const f = e.dataTransfer?.files?.[0]; if (f) { e.preventDefault(); joindre(f); } });
$("#in").addEventListener("paste", (e) => { const f = [...(e.clipboardData?.files || [])][0]; if (f) { e.preventDefault(); joindre(f); } });

// =========== 8. MICRO : dictée juste et rapide ===========
const reglVoix = () => S.g("voix", { voix: "", vitesse: 1 });
const indiceConv = () => { const c = conv(); return c ? c.m.slice(-3).map((m) => String(m.c || "")).join(" ").replace(/```[\s\S]*?```/g, " ").replace(/[#*_`>|]/g, " ").replace(/\s+/g, " ").slice(-380) : ""; };
/** Écoute une prise de parole et la renvoie en texte (Whisper ; sinon la reconnaissance du navigateur). */
export async function ecouter({ signal, onNiveau, onPartiel, onEtat, silenceMs = 1100, maxMs = 60000, attenteMs = 15000, arret = null } = {}) {
  const V = await VX();
  const whisper = V.microDispo() && navigator.onLine && ((nx.caps && nx.caps.audio) || nx.registre.candidats("transcription").some((c) => c.type === "perso"));
  if (!whisper) { if (V.navigateurDispo()) return V.ecouterNavigateur({ signal, onPartiel }); throw new Error("Pas de micro utilisable sur cet appareil"); }
  const rec = await V.enregistrer({ signal, onNiveau, silenceMs, maxMs, attenteMs, arret }); if (!rec) return "";
  onEtat && onEtat("Je transcris…");
  try { return await V.transcrire(rec.blob, { nx, indice: indiceConv(), signal }); }
  catch (e) { if (signal && signal.aborted) throw e; toast("Transcription impossible pour le moment. Réessaie."); return ""; }
}
// le bouton micro (#micro) fait partie de la barre d'écriture
let dictee = null;
$("#micro").addEventListener("click", async () => {
  const b = $("#micro"), i = $("#in");
  if (dictee) { dictee.arret.stop = true; dictee.ctl && dictee.ctl.abort && dictee.navig && dictee.ctl.abort(); return; }
  if (!navigator.onLine && !(window.SpeechRecognition || window.webkitSpeechRecognition)) { toast("La dictée a besoin d'une connexion."); return; }
  const V = await VX(); V.taire();
  dictee = { arret: { stop: false }, ctl: new AbortController() }; const avant = i.value, ph = i.placeholder;
  b.classList.add("ecoute"); b.setAttribute("aria-label", "Arrêter la dictée"); i.placeholder = "Je t'écoute… (touche le micro pour finir)";
  try {
    const t = await ecouter({ signal: dictee.ctl.signal, arret: dictee.arret, silenceMs: 1800, maxMs: 180000, attenteMs: 12000, onEtat: () => { b.classList.remove("ecoute"); b.classList.add("trans"); i.placeholder = "Transcription…"; }, onPartiel: (p) => { dictee.navig = true; i.value = (avant ? avant + " " : "") + p; } });
    if (t) { i.value = (avant ? avant.replace(/\s+$/, "") + " " : "") + t; i.dispatchEvent(new Event("input")); i.focus(); }
    else if (!dictee.arret.stop) toast("Je n'ai rien entendu. Rapproche-toi du micro et réessaie.");
  } catch (e) { toast(/denied|not.?allowed|permission/i.test(String(e && (e.name || e.message))) ? "Micro refusé : autorise-le dans les réglages du navigateur." : "Le micro ne répond pas."); i.value = avant; }
  finally { dictee = null; b.classList.remove("ecoute", "trans"); b.setAttribute("aria-label", "Dicter au micro"); i.placeholder = ph; }
});

// =========== 9. VOIX : écouter une réponse, conversation vocale ===========
let lecture = null;
new MutationObserver(() => { if (!("speechSynthesis" in window)) return; for (const p of document.querySelectorAll(".m.a:not(.err) .pied:not(.pu):not([data-voix])")) { p.dataset.voix = "1"; p.insertAdjacentHTML("beforeend", '<button type="button" class="lire" data-lire title="Écouter" aria-label="Écouter la réponse">' + ic("ecouter", 16) + "</button>"); } }).observe($("#msgs"), { childList: true, subtree: true });
$("#msgs").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-lire]"); if (!b) return;
  const V = await VX();
  if (lecture) { const meme = lecture.b === b; lecture.ctl.abort(); lecture = null; if (meme) return; }
  const txt = b.closest(".m.a").querySelector(".bb").innerText; const ctl = new AbortController(); lecture = { b, ctl }; b.innerHTML = ic("pause", 16);
  b.setAttribute("aria-label", "Arrêter la lecture");
  await V.parler(V.phrases(V.pourLire(txt)), { ...reglVoix(), signal: ctl.signal });
  b.innerHTML = ic("ecouter", 16); b.setAttribute("aria-label", "Écouter la réponse"); if (lecture && lecture.b === b) lecture = null;
});
OUTILS.push({ k: "vocal", ic: "casque", t: "Conversation vocale", s: "Tu parles, Nexus te répond à voix haute", faire: async () => {
  fermer(); if (st.enCours) { toast("Attends la fin de la réponse en cours."); return; } if (!navigator.onLine) { toast("La conversation vocale a besoin d'une connexion."); return; }
  const V = await VX();
  try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); } catch {} // débloque la voix (iPhone) pendant le toucher
  V.ouvrirConversation({ voix: reglVoix, ecouter: (o) => ecouter({ ...o, silenceMs: 1000, maxMs: 60000, attenteMs: 25000 }),
    repondre: async (t) => { await demander(t); const c = conv(), m = c && c.m[c.m.length - 1]; return m && m.r === "a" ? String(m.c || "") : ""; } });
} });
REGLAGES.push({ cat: "memoire", f: () => { if (!("speechSynthesis" in window)) return ""; const r = reglVoix(); let l = []; try { l = speechSynthesis.getVoices().filter((v) => /^fr/i.test(v.lang)); } catch {}
  return '<div class="set-sub">Voix de lecture</div><select class="champ" id="r-voix" aria-label="Voix de lecture"><option value="">Automatique (la plus naturelle)</option>' + l.map((v) => '<option' + (v.name === r.voix ? " selected" : "") + ' value="' + esc(v.name) + '">' + esc(v.name) + "</option>").join("") + "</select>"
    + '<label class="sw petit" style="margin:8px 0">Vitesse <input type="range" id="r-vitesse" min="0.7" max="1.5" step="0.05" value="' + r.vitesse + '" style="flex:1;width:auto"></label><button type="button" class="b2" id="r-essai">' + ic("lecture", 15) + ' Essayer la voix</button>'; } });
$("#fen").addEventListener("change", (e) => { if (e.target.id === "r-voix" || e.target.id === "r-vitesse") S.s("voix", { voix: $("#r-voix").value, vitesse: +$("#r-vitesse").value }); });
$("#fen").addEventListener("click", async (e) => { if (e.target.id !== "r-essai") return; const V = await VX(); V.parler(["Bonjour, je suis Nexus. Voici ma voix."], reglVoix()); });
try { speechSynthesis.getVoices(); speechSynthesis.addEventListener && speechSynthesis.addEventListener("voiceschanged", () => {}); } catch {}
import("./avance.js").catch((e) => console.error("avance", e));
import("./local.js").catch((e) => console.error("local", e));
import("./suivi.js").catch((e) => console.error("suivi", e));
