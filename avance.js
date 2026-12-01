// NEXUS AI — fonctions avancées : modes (réflexion, comparaison, expert, document), commandes « / » et « aide »,
// bibliothèque de prompts et boutons d'accueil, questions à choix, assistants, missions, routines, export, transfert.
// Tout passe par le cœur (routeur → Markdown → IA) ; les messages purement locaux (aide) ne sont jamais montrés à l'IA.
import { ic, icone, OUTILS, MODES, AVANT, APRES_AVANT, RENDUS, EXPORTS, REGLAGES, ACCUEIL, nx, st, S, $, esc, toast, ouvrir, fermer, rendre, sauver, conv, demander, echanges, md, basculerMode, modesActifs, nouvelleConv, lireChoix, sansChoix, nomIA } from "./app.js";
import { PROMPTS, CATEGORIES as CATS_PROMPTS } from "./prompts.js";
import { decision as decisionDe } from "./routeur-sens.js";

const nm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9@/]+/g, " ").trim();
const fichier = (contenu, nom, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([contenu], { type })); a.download = nom; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
const nomFichier = (t) => (String(t || "nexus").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "nexus"); // sans accents : compris partout

// ======================= MODES (restent actifs jusqu'à ce que tu les coupes) =======================
MODES.reflexion = { t: "Réflexion approfondie", s: "3 IA de fournisseurs différents répondent, une 4e en tire la meilleure réponse", ic: "cerveau" };
MODES.duel = { t: "Comparaison", s: "2 IA répondent côte à côte : tu choisis la meilleure (Nexus apprend de ton choix)", ic: "balance" };
MODES.expert = { t: "Mode expert", s: "Les IA les plus fortes, des réponses précises, techniques et nuancées", ic: "diplome" };
MODES.document = { t: "Mode document", s: "Nexus rédige UN document et le modifie à chaque demande", ic: "document" };
const EXPERT = "MODE EXPERT : réponds comme un spécialiste du domaine s'adressant à quelqu'un d'exigeant : précis et rigoureux, vocabulaire exact (expliqué si rare), chiffres et ordres de grandeur, hypothèses et limites explicites, nuances et cas particuliers, points qui font débat. Structure claire ; pas de simplification excessive ni de remplissage.";
const ajouterConsigne = (ctx, t) => { ctx.consigneTache = [ctx.consigneTache, t].filter(Boolean).join("\n"); };
// Fournisseurs différents, dans l'ordre du classement pour cette demande
function fournisseursPour(dec, n) { const vus = []; for (const c of nx.classer(dec || { niveau: 4 })) if (!vus.includes(c.fournisseur)) { vus.push(c.fournisseur); if (vus.length >= n) break; } return vus; }
const sauf = (f, tous) => tous.filter((x) => x !== f).map((x) => ({ fournisseur: x }));
const libre = (ctx) => !(ctx.decision && ctx.decision.action) && !(ctx.images && ctx.images.length);

AVANT.push(async (texte, ctx) => { // expert : niveau maximal + consigne d'expert
  if (!ctx.modes.has("expert") || !libre(ctx)) return false;
  ctx.decision = { ...(ctx.decision || { cat: "explication", f: "general" }), niveau: 5 }; ajouterConsigne(ctx, EXPERT); ctx.maxTokens = Math.max(ctx.maxTokens || 0, 6000);
  return false;
});
// Réflexion approfondie : 3 IA en parallèle (fournisseurs différents), puis synthèse vérifiée par la meilleure
APRES_AVANT.push(async (texte, ctx) => {
  if (!ctx.modes.has("reflexion") || !libre(ctx) || ctx.modes.has("duel")) return false;
  const dec = ctx.decision || { cat: "explication", f: "general", niveau: 4 }, tous = fournisseursPour(dec, 6), trois = tous.slice(0, 3);
  if (trois.length < 2) return false; // une seule source d'IA : réponse normale
  const t0 = Date.now(); ctx.attente(trois.length + " IA réfléchissent chacune de leur côté…");
  const rs = (await Promise.allSettled(trois.map((f) => ctx.repondre({ exclure: sauf(f, tous) })))).filter((x) => x.status === "fulfilled").map((x) => x.value);
  if (ctx.signal.aborted) throw Object.assign(new Error("Arrêté"), { kind: "arret" });
  if (!rs.length) throw new Error("aucune réponse");
  if (rs.length === 1) { ctx.fin({ r: "a", c: rs[0].texte, ia: rs[0].ia, ms: Date.now() - t0, dec: { cat: dec.cat, f: dec.f }, ...(ctx.extra || {}) }); return true; }
  ctx.attente("Nexus compare les " + rs.length + " réponses et écrit la meilleure…");
  const syn = await ctx.repondre({ onToken: ctx.flux, decision: { ...dec, niveau: 5 },
    appui: (ctx.appui ? ctx.appui + "\n\n" : "") + "RÉPONSES DE " + rs.length + " IA DIFFÉRENTES À LA MÊME DEMANDE :\n\n" + rs.map((r, i) => "### Réponse " + (i + 1) + "\n" + sansChoix(r.texte)).join("\n\n"),
    consigneTache: [ctx.consigneTache, "RÉFLEXION APPROFONDIE : tu reçois plusieurs réponses d'IA différentes à la même demande. Compare-les, vérifie les faits et les calculs, garde ce qui est juste et utile, corrige les erreurs et contradictions, comble les manques, puis écris directement LA meilleure réponse finale, complète et bien structurée. Ne mentionne ni les réponses reçues ni les IA."].filter(Boolean).join("\n") });
  ctx.fin({ r: "a", c: syn.texte, ia: syn.ia, ms: Date.now() - t0, dec: { cat: dec.cat, f: dec.f }, reflexion: rs.map((r) => r.ia), ...(ctx.extra || {}) });
  return true;
});
RENDUS.push((m) => m.reflexion ? '<div class="srcs">' + ic("cerveau", 13) + " Synthèse de " + m.reflexion.length + " IA : " + m.reflexion.map((x) => esc(nomIA(x))).join(" · ") + "</div>" : "");
// Comparaison : 2 IA de fournisseurs différents, côte à côte ; ton choix devient un vote
APRES_AVANT.push(async (texte, ctx) => {
  if (!ctx.modes.has("duel") || !libre(ctx)) return false;
  for (const m of ctx.conv.m) if (m.duel && m.duel.choix == null) choisirDuel(m, 0, false); // ancienne comparaison sans choix : la 1re est gardée
  const dec = ctx.decision || { cat: "explication", f: "general", niveau: 4 }, tous = fournisseursPour(dec, 6), deux = tous.slice(0, 2);
  if (deux.length < 2) return false;
  const t0 = Date.now(); ctx.attente("2 IA répondent en même temps…");
  const rs = await Promise.allSettled(deux.map((f) => ctx.repondre({ exclure: sauf(f, tous) })));
  if (ctx.signal.aborted) throw Object.assign(new Error("Arrêté"), { kind: "arret" });
  const ok = rs.filter((x) => x.status === "fulfilled").map((x) => x.value);
  if (!ok.length) throw new Error("aucune réponse");
  if (ok.length === 1) { ctx.fin({ r: "a", c: ok[0].texte, ia: ok[0].ia, ms: Date.now() - t0, ...(ctx.extra || {}) }); return true; }
  ctx.fin({ r: "a", c: ok[0].texte, ia: ok[0].ia, ms: Date.now() - t0, dec: { cat: dec.cat, f: dec.f }, duel: { r: ok.map((x) => ({ c: x.texte, ia: x.ia })), choix: null }, ...(ctx.extra || {}) });
  return true;
});
function choisirDuel(m, k, voter = true) {
  const g = m.duel.r[k], p = m.duel.r[1 - k]; if (!g) return;
  m.c = g.c; m.ia = g.ia; m.duel.choix = k;
  if (voter) { const d = m.dec || { f: "general" }; nx.voter(g.ia, d, true); if (p) nx.voter(p.ia, d, false); }
}
RENDUS.push((m, i) => m.duel && m.duel.choix == null ? '<div class="duel">' + m.duel.r.map((x, k) => '<div class="duel-c"><div class="duel-t">Réponse ' + "AB"[k] + '</div><div class="bb">' + md(sansChoix(x.c)) + '</div><button type="button" class="b2 pri" data-duel="' + i + '" data-k="' + k + '">👍 Celle-ci est meilleure</button></div>').join("") + "</div>"
  : m.duel ? '<div class="srcs">' + ic("balance", 13) + " Tu as préféré " + esc(nomIA(m.ia)) + " à " + esc(nomIA(m.duel.r[1 - m.duel.choix]?.ia)) + "</div>" : "");
// Mode document : la conversation tient UN document, chaque demande le crée ou le modifie
AVANT.push(async (texte, ctx) => {
  if (!ctx.modes.has("document") || (ctx.decision && ctx.decision.action) || ctx.piece && ctx.piece.type === "image") return false;
  const doc = [...ctx.avant].reverse().find((m) => m.r === "a" && m.doc && !m.err);
  ctx.decision = { ...(ctx.decision || {}), cat: "redaction", f: "general", niveau: Math.max(4, ctx.decision?.niveau || 0), web: false, action: null };
  if (doc) ctx.appui = (ctx.appui ? ctx.appui + "\n\n" : "") + "DOCUMENT ACTUEL (version " + doc.doc + ") :\n\n" + doc.c;
  ajouterConsigne(ctx, "MODE DOCUMENT : tu rédiges un document unique en Markdown soigné (titre #, sections ##, listes, tableaux si utile). " + (doc ? "Applique la demande au DOCUMENT ACTUEL et renvoie le document COMPLET mis à jour, en gardant intact tout ce qui n'est pas concerné." : "Écris le document demandé, complet et prêt à l'emploi.") + " Réponds UNIQUEMENT avec le document : aucune phrase avant ou après.");
  ctx.maxTokens = Math.max(ctx.maxTokens || 0, 8000);
  ctx.extra = { ...(ctx.extra || {}), doc: doc ? doc.doc + 1 : 1 };
  return false;
});
RENDUS.push((m, i) => m.doc ? '<div class="actions"><span class="petit">' + ic("document", 14) + ' Document · version ' + m.doc + '</span><button type="button" class="b2" data-docdl="' + i + '" data-f="md">' + ic("telecharger", 15) + ' Markdown</button><button type="button" class="b2" data-docdl="' + i + '" data-f="doc">' + ic("telecharger", 15) + ' Word</button><button type="button" class="b2" data-docdl="' + i + '" data-f="pdf">' + ic("document", 15) + ' PDF</button></div>' : "");

// ======================= QUESTIONS À CHOIX =======================
RENDUS.push((m, i) => { const l = m.r === "a" && !m.err ? lireChoix(m.c) : []; const c = conv(); if (!l.length || !c || c.m[c.m.length - 1] !== m) return ""; return '<div class="choix">' + l.map((x) => '<button type="button" class="b2" data-choix="' + esc(x) + '">' + esc(x) + "</button>").join("") + "</div>"; });

// ======================= COMMANDES « / » ET AIDE =======================
const COMMANDES = [
  { c: "/image", a: "description", t: "Créer une image", f: (x, ctx) => { ctx.decision = decisionDe("image", { source: "commande" }); } },
  { c: "/appli", a: "ce que tu veux", t: "Créer une mini-appli (jeu, quiz, outil…)", f: (x, ctx) => { ctx.decision = decisionDe("appli", { source: "commande" }); } },
  { c: "/web", a: "question", t: "Chercher sur Internet pour cette question", f: (x, ctx) => { ctx.decision = { ...decisionDe("actualite", { source: "commande" }), web: true }; } },
  { c: "/mail", a: "à qui, quoi", t: "Préparer un mail", f: (x, ctx) => { ctx.decision = decisionDe("message", { source: "commande" }); } },
  { c: "/agenda", a: "rendez-vous", t: "Préparer un rendez-vous", f: (x, ctx) => { ctx.decision = decisionDe("agenda", { source: "commande" }); } },
  { c: "/mission", a: "objectif", t: "Mission en plusieurs étapes, menée de bout en bout", f: (x, ctx) => { ctx.mission = true; } },
  { c: "/recherche", t: "Mode Recherche approfondie (marche / arrêt)", mode: "recherche" },
  { c: "/reflexion", t: "Mode Réflexion approfondie (marche / arrêt)", mode: "reflexion" },
  { c: "/comparer", t: "Mode Comparaison (marche / arrêt)", mode: "duel" },
  { c: "/expert", t: "Mode expert (marche / arrêt)", mode: "expert" },
  { c: "/document", t: "Mode document (marche / arrêt)", mode: "document" },
  { c: "/assistant", t: "Choisir ou créer un assistant", outil: () => feuilleAssistants() },
  { c: "/prompts", t: "Bibliothèque de prompts", outil: () => feuillePrompts() },
  { c: "/routine", t: "Routines (demandes automatiques)", outil: () => feuilleRoutines() },
  { c: "/nouveau", t: "Nouvelle conversation", outil: () => { st.cur = null; sauver(); rendre(); } },
  { c: "/aide", t: "Tout ce que Nexus sait faire" },
];
const AIDE = () => "### Ce que Nexus sait faire\nÉcris simplement ta demande : **Nexus comprend seul** s'il faut chercher sur Internet, créer une image, une mini-appli, un mail… et choisit la meilleure IA.\n\n"
  + "**Commandes** (tape `/` pour la liste) :\n" + COMMANDES.map((x) => "- `" + x.c + (x.a ? " " + x.a : "") + "` : " + x.t).join("\n")
  + "\n\n**Modes** (bouton ＋, ils restent actifs jusqu'à ce que tu touches ✕) : " + Object.values(MODES).map((m) => m.ic + " " + m.t).join(" · ")
  + "\n\n**Astuces** : 📎 joins une photo, un PDF, un Word, un Excel ou un audio · 🎙️ dicte au micro · 🔊 écoute une réponse · `@nom` appelle un de tes assistants · 👍/👎 apprennent à Nexus quelle IA est la meilleure pour toi.\n\nLe menu **Local** (en haut à gauche) contient les outils qui marchent sans IA ni Internet.";
AVANT.unshift(async (texte, ctx) => { // avant même le routeur : l'aide et les commandes ne coûtent rien et ne trompent pas le routeur
  const t = texte.trim();
  if (/^\/?(aide|help|\?)$/i.test(t)) { ctx.fin({ r: "a", c: AIDE(), loc: 1 }); return true; }
  const m = t.match(/^(\/[a-zé]+)\b\s*([\s\S]*)$/i); if (!m) return false;
  const k = COMMANDES.find((x) => x.c === nm(m[1]).replace(/\s/g, "")); if (!k) return false;
  if (k.mode) { basculerMode(k.mode); ctx.fin({ r: "a", c: (modesActifs().has(k.mode) ? "✅ " : "⏹ ") + MODES[k.mode].t + (modesActifs().has(k.mode) ? " activé : il reste actif jusqu'à ce que tu touches ✕." : " désactivé."), loc: 1 }); return true; }
  if (k.outil) { ctx.fin({ r: "a", c: "↪︎ " + k.t, loc: 1 }); setTimeout(k.outil, 50); return true; }
  if (k.c === "/aide") { ctx.fin({ r: "a", c: AIDE(), loc: 1 }); return true; }
  if (!m[2].trim()) { ctx.fin({ r: "a", c: "Écris ce que tu veux après la commande, par exemple : `" + k.c + " " + (k.a || "") + "`", loc: 1 }); return true; }
  ctx.texte = m[2].trim(); k.f(m[2], ctx); ctx.commande = true;
  return false;
});
// Le routeur ne doit pas écraser une commande : on garde sa décision
const routeur = AVANT[1]; AVANT[1] = async (texte, ctx) => { if (ctx.commande) return false; return routeur(ctx.texte || texte, ctx); };
// Suggestions en tapant « / »
const sug = $("#suggestions");
$("#in").addEventListener("input", () => {
  const v = $("#in").value, m = v.match(/^\/([a-zé]*)$/i);
  if (!m) { sug.hidden = true; return; }
  const l = COMMANDES.filter((x) => x.c.startsWith("/" + nm(m[1]))); sug.hidden = !l.length;
  sug.innerHTML = l.map((x) => '<button type="button" role="option" data-cmd="' + x.c + '"><b>' + x.c + "</b> " + esc(x.t) + "</button>").join("");
});
sug.addEventListener("click", (e) => { const b = e.target.closest("[data-cmd]"); if (!b) return; const k = COMMANDES.find((x) => x.c === b.dataset.cmd); sug.hidden = true; if (k.a) { $("#in").value = k.c + " "; $("#in").focus(); } else { $("#in").value = k.c; $("#envoi").click(); } });

// ======================= BIBLIOTHÈQUE DE PROMPTS + ACCUEIL =======================
const mesPrompts = () => S.g("prompts", []);
function feuillePrompts(cat = "") {
  const l = [...mesPrompts().map((x) => ({ ...x, c: "Mes prompts", perso: 1 })), ...PROMPTS], cats = ["Mes prompts", ...CATS_PROMPTS].filter((c) => l.some((x) => x.c === c));
  const cur = cat || cats[0];
  ouvrir('<h2>Bibliothèque de prompts</h2><p class="petit">Touche un prompt : il se place dans la zone de texte, tu le complètes puis tu envoies.</p><div class="seg onglets">' + cats.map((c) => '<button type="button" class="b2' + (c === cur ? " pri" : "") + '" data-pcat="' + esc(c) + '">' + esc(c) + "</button>").join("") + "</div>"
    + l.filter((x) => x.c === cur).map((x, k) => '<button type="button" class="item" data-prompt="' + esc(x.p) + '"><span><b>' + esc(x.t) + "</b><small>" + esc(x.p.slice(0, 90)) + "…</small></span>" + (x.perso ? '<span class="on" data-psuppr="' + esc(x.t) + '" title="Supprimer">' + ic("corbeille", 15) + '</span>' : "") + "</button>").join("")
    + '<div class="groupe">Créer mon prompt</div><input class="champ" id="p-t" placeholder="Nom (ex. Résumé de réunion)"><textarea class="champ" id="p-p" rows="3" placeholder="Le texte du prompt…"></textarea><button type="button" class="b2 pri" data-pajout>Enregistrer</button><button type="button" class="b2" data-a="fermer">Fermer</button>', "feuille");
}
// Accueil de Nexus : quatre façons de commencer, l'assistant actif, et des idées de demandes (tirées au hasard)
const INTENTS = [["plume", "Écrire", "Écris "], ["code", "Coder", "Écris un code qui "], ["cerveau", "Apprendre", "Explique-moi simplement "], ["image", "Imaginer", "/image "]];
const CARTES = [["nuage", "Météo", "Quel temps fera-t-il demain à Paris ?"], ["journal", "Actualité", "Quelles sont les dernières nouvelles de la science ?"], ["cerveau", "Comprendre", "Explique-moi les trous noirs simplement"], ["plume", "Écriture", "Aide-moi à écrire un message poli à mon propriétaire"],
  ["globe", "Traduction", "Traduis « bon appétit » en japonais"], ["toque", "Cuisine", "Une idée de dîner rapide avec des œufs"], ["carte", "Voyage", "Idées de week-end en Bretagne"], ["ampoule", "Idées", "Donne-moi 5 idées de cadeau originales"],
  ["appli", "Mini-appli", "/appli Un quiz de culture générale en 10 questions"], ["code", "Code", "Écris une fonction JavaScript qui trie une liste"], ["calendrier", "Organiser", "Fais-moi un planning de révisions sur une semaine"], ["crayon", "Corriger", "Corrige : je suis aller au marché hier"]];
let tirage = null;
const tirer = () => { const a = [...CARTES]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, 4); };
ACCUEIL.push(() => { tirage = tirage || tirer(); const a = assistantActif(conv());
  return '<div class="intents" role="group" aria-label="Commencer par">' + INTENTS.map(([i, t, p]) => '<button type="button" data-prompt="' + esc(p) + '">' + ic(i, 16) + " " + t + "</button>").join("") + "</div>"
    + '<button type="button" class="as-tete" data-x="assistants">' + (a ? esc(a.e) + " " + esc(a.nom) : ic("etincelles", 14) + " Nexus") + " ▾</button>"
    + '<div class="cartes">' + tirage.map(([i, t, q]) => '<button class="carte" type="button" data-prompt="' + esc(q) + '"><span class="ci" aria-hidden="true">' + ic(i, 19) + "</span><b>" + esc(t) + "</b><small>" + esc(q.replace(/^\/\w+\s*/, "")) + "</small></button>").join("") + "</div>"
    + '<div class="pills"><button type="button" class="pbadge" data-x="prompts">' + ic("liste", 15) + " Tous les prompts</button></div>"; });
OUTILS.push({ k: "prompts", ic: "liste", t: "Bibliothèque de prompts", s: "Des débuts de demande prêts à l'emploi, et les tiens", faire: () => feuillePrompts() });

// ======================= ASSISTANTS =======================
const EXEMPLES_ASSISTANTS = [
  { id: "ex-prof", e: "🎓", nom: "Prof particulier", consignes: "Tu es un professeur bienveillant et patient. Explique pas à pas avec des exemples concrets, adapte le niveau, et termine par une courte question pour vérifier la compréhension." },
  { id: "ex-correcteur", e: "📝", nom: "Correcteur", consignes: "Tu es un correcteur professionnel du français. Donne d'abord le texte corrigé complet (orthographe, grammaire, ponctuation, typographie), puis la liste des corrections importantes expliquées simplement." },
  { id: "ex-coach", e: "🏃", nom: "Coach sportif", consignes: "Tu es un coach sportif encourageant et prudent. Programmes adaptés au niveau et au matériel, avec échauffement et récupération ; rappelle de consulter un médecin en cas de doute." },
  { id: "ex-contradicteur", e: "⚖️", nom: "Contradicteur", consignes: "Tu es un contradicteur constructif. Présente les meilleurs arguments contraires à l'idée de l'utilisateur, les risques et angles morts, puis ce qui tient bien. Reste respectueux." },
];
const mesAssistants = () => S.g("assistants", []);
const tousAssistants = () => [...mesAssistants(), ...EXEMPLES_ASSISTANTS];
const assistantActif = (c) => c && c.assistant ? tousAssistants().find((a) => a.id === c.assistant) || null : null;
const poignee = (a) => nm(a.nom).replace(/\s+/g, "");
AVANT.push(async (texte, ctx) => { // consignes de l'assistant actif, ou appelé avec @nom
  const t = ctx.texte || texte, m = t.match(/^@([\p{L}\p{N}_-]+)\s*/u);
  let a = assistantActif(ctx.conv);
  if (m) { const x = tousAssistants().find((y) => poignee(y) === nm(m[1]).replace(/\s+/g, "") || poignee(y).startsWith(nm(m[1]).replace(/\s+/g, ""))); if (x) { a = x; ctx.texte = t.slice(m[0].length) || t; } }
  if (a) { ajouterConsigne(ctx, "Tu joues le rôle de l'assistant « " + a.nom + " » créé par l'utilisateur. Ses consignes, prioritaires sur le style par défaut : " + String(a.consignes).slice(0, 3000)); ctx.extra = { ...(ctx.extra || {}), as: a.e + " " + a.nom }; }
  return false;
});
RENDUS.push((m) => m.as ? '<div class="srcs">' + esc(m.as) + "</div>" : "");
function feuilleAssistants(edit = null) {
  const c = conv(), act = assistantActif(c);
  if (edit) { const a = edit === "nouveau" ? { id: "", e: "🤖", nom: "", consignes: "" } : tousAssistants().find((x) => x.id === edit) || {};
    return ouvrir("<h2>" + (a.id && !a.id.startsWith("ex-") ? "Modifier l'assistant" : "Créer un assistant") + '</h2><p class="petit">Un assistant, c\'est Nexus avec tes consignes : un rôle, un ton, une méthode. Il garde le choix automatique de la meilleure IA.</p>'
      + '<div class="seg"><input class="champ" id="a-e" style="max-width:64px;text-align:center" value="' + esc(a.e || "🤖") + '" aria-label="Emoji"><input class="champ" id="a-n" placeholder="Nom (ex. Mon prof d\'anglais)" value="' + esc(a.id && a.id.startsWith("ex-") ? a.nom + " (copie)" : a.nom || "") + '"></div>'
      + '<textarea class="champ" id="a-c" rows="7" placeholder="Ses consignes : qui il est, comment il répond, ce qu\'il doit toujours ou ne jamais faire…">' + esc(a.consignes || "") + "</textarea>"
      + '<button type="button" class="b2 pri" data-asauver="' + esc(a.id && !a.id.startsWith("ex-") ? a.id : "") + '">Enregistrer</button>' + (a.id && !a.id.startsWith("ex-") ? '<button type="button" class="b2" data-assuppr="' + esc(a.id) + '" style="color:var(--er)">Supprimer</button>' : "") + '<button type="button" class="b2" data-x="assistants">← Retour</button>', "feuille"); }
  const ligne = (a) => '<div class="ligne"><button type="button" class="item" data-autil="' + esc(a.id) + '"><span class="ic">' + esc(a.e) + "</span><span><b>" + esc(a.nom) + "</b><small>@" + esc(poignee(a)) + " · " + esc(String(a.consignes).slice(0, 70)) + '…</small></span><span class="on">' + (act && act.id === a.id ? "actif" : "") + '</span></button><button type="button" class="ib2" data-aedit="' + esc(a.id) + '" aria-label="Modifier ' + esc(a.nom) + '">' + ic("crayon", 16) + '</button></div>';
  ouvrir('<h2>Assistants</h2><p class="petit">Touche un assistant pour l\'utiliser dans cette conversation, ou appelle-le n\'importe où avec <b>@nom</b> au début du message.</p>'
    + (act ? '<button type="button" class="b2" data-autil="">Arrêter « ' + esc(act.nom) + " »</button>" : "")
    + '<button type="button" class="b2 pri" data-aedit="nouveau">' + ic("ajout", 16) + ' Créer mon assistant</button><div class="groupe">Mes assistants</div>' + (mesAssistants().map(ligne).join("") || '<p class="petit">Aucun pour l\'instant.</p>')
    + '<div class="groupe">Exemples (touche le crayon pour t\'en inspirer)</div>' + EXEMPLES_ASSISTANTS.map(ligne).join("") + '<button type="button" class="b2" data-a="fermer">Fermer</button>', "feuille");
}
OUTILS.push({ k: "assistants", ic: "personne", t: "Assistants", s: "Crée tes propres assistants (rôle, ton, méthode)", faire: () => feuilleAssistants() });
const placeholder = () => { const a = assistantActif(conv()); $("#in").placeholder = a ? "À " + a.nom + "…" : "Message…"; };

// ======================= MISSIONS (plusieurs étapes, menées de bout en bout) =======================
AVANT.push(async (texte, ctx) => {
  if (!ctx.mission) return false;
  const but = ctx.texte || texte, t0 = Date.now(); ctx.attente("Nexus prépare le plan de la mission…");
  const plan = await nx.repondre({ texte: but, sansContexte: true, decision: { cat: "raisonnement", f: "general", niveau: 5 }, maxTokens: 1500, signal: ctx.signal,
    systeme: "Tu planifies une mission pour un assistant IA qui n'a pas d'autres outils que l'écriture et le raisonnement. Découpe l'objectif en 3 à 6 étapes concrètes, dans l'ordre, chacune réalisable par écrit et utile au résultat final. Réponds UNIQUEMENT en JSON : {\"titre\":\"…\",\"etapes\":[\"…\"]}" });
  let p; try { p = JSON.parse((String(plan.texte).match(/\{[\s\S]*\}/) || ["{}"])[0]); } catch { p = {}; }
  const etapes = (Array.isArray(p.etapes) ? p.etapes : []).map(String).filter(Boolean).slice(0, 6);
  if (!etapes.length) { ctx.fin({ r: "a", err: 1, c: "Je n'ai pas réussi à découper cette mission. Reformule l'objectif, par exemple : /mission organiser un anniversaire pour 20 personnes." }); return true; }
  const res = [];
  for (const [k, e] of etapes.entries()) {
    if (ctx.signal.aborted) throw Object.assign(new Error("Arrêté"), { kind: "arret" });
    ctx.attente("Étape " + (k + 1) + "/" + etapes.length + " : " + e.slice(0, 70) + "…");
    const r = await nx.repondre({ texte: "Étape " + (k + 1) + " : " + e, sansContexte: true, signal: ctx.signal, decision: { cat: "redaction", f: "general", niveau: 4 }, maxTokens: 3000,
      appui: "MISSION : " + but + "\nPLAN : " + etapes.map((x, i) => i + 1 + ". " + x).join(" ; ") + (res.length ? "\n\nRÉSULTATS DES ÉTAPES PRÉCÉDENTES :\n" + res.map((x, i) => "## Étape " + (i + 1) + "\n" + x.c).join("\n\n") : ""),
      consigneTache: "Tu réalises UNE étape d'une mission. Produis directement le résultat de cette étape (contenu concret, utilisable), sans répéter les étapes précédentes ni annoncer la suite." });
    res.push({ t: e, c: r.texte, ia: r.ia });
  }
  ctx.attente("Nexus assemble le résultat final…");
  const fin = await nx.repondre({ texte: "Rédige le livrable final de la mission : " + but, sansContexte: true, signal: ctx.signal, decision: { cat: "redaction", f: "general", niveau: 5 }, maxTokens: 6000, onToken: ctx.flux,
    appui: res.map((x, i) => "## Étape " + (i + 1) + " : " + x.t + "\n" + x.c).join("\n\n"),
    consigneTache: "Assemble un livrable final soigné en Markdown à partir des résultats des étapes : un titre, un résumé de 2 phrases, puis le contenu complet organisé (sections, listes à cocher - [ ] pour les actions, tableaux si utile). Supprime les répétitions, garde tout ce qui est utile." });
  ctx.fin({ r: "a", c: fin.texte, ia: fin.ia, ms: Date.now() - t0, mission: { titre: p.titre || but.slice(0, 60), etapes: res.map((x) => ({ t: x.t, c: x.c })) } });
  return true;
});
RENDUS.push((m) => m.mission ? '<details class="mission"><summary>' + ic("cible", 15) + ' Mission « ' + esc(m.mission.titre) + " » · " + m.mission.etapes.length + " étapes réalisées</summary>" + m.mission.etapes.map((e, k) => "<details><summary>" + (k + 1) + ". " + esc(e.t) + '</summary><div class="bb">' + md(e.c) + "</div></details>").join("") + "</details>" : "");
OUTILS.push({ k: "mission", ic: "cible", t: "Mission", s: "Un objectif, Nexus planifie et réalise chaque étape", faire: () => { fermer(); $("#in").value = "/mission "; $("#in").focus(); } });

// ======================= ROUTINES (demandes automatiques, lancées quand l'appli est ouverte) =======================
const routines = () => S.g("routines", []);
const JOURS = ["dim", "lun", "mar", "mer", "jeu", "ven", "sam"];
function feuilleRoutines() {
  ouvrir('<h2>Routines</h2><p class="petit">Une demande que Nexus fait tout seul, aux jours et à l\'heure choisis (par exemple « Les 3 actualités importantes du jour »). Elle se lance quand l\'appli est ouverte, ou dès ta prochaine ouverture si l\'heure est passée.</p>'
    + routines().map((r) => '<div class="ligne"><div class="item"><span class="ic">' + ic("calendrier", 20) + '</span><span><b>' + esc(r.texte.slice(0, 60)) + "</b><small>" + esc(r.heure) + " · " + (r.jours.length === 7 ? "tous les jours" : r.jours.map((j) => JOURS[j]).join(", ")) + (r.der ? " · dernière : " + new Date(r.der).toLocaleDateString("fr-FR") : "") + '</small></span></div><button type="button" class="ib2" data-rsuppr="' + r.id + '" aria-label="Supprimer">' + ic("corbeille", 16) + '</button></div>').join("")
    + '<div class="groupe">Nouvelle routine</div><textarea class="champ" id="r-t" rows="2" placeholder="Ce que Nexus doit faire…"></textarea><div class="seg"><input class="champ" id="r-h" type="time" value="08:00" style="max-width:130px">' + JOURS.map((j, k) => '<label class="chk"><input type="checkbox" data-j="' + k + '" checked> ' + j + "</label>").join("") + '</div><button type="button" class="b2 pri" data-rajout>Ajouter</button><button type="button" class="b2" data-a="fermer">Fermer</button>', "feuille");
}
async function lancerRoutines() {
  const now = new Date(), l = routines(); let fait = false;
  for (const r of l) {
    const [h, mi] = r.heure.split(":").map(Number), prevu = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, mi);
    if (!r.jours.includes(now.getDay()) || now < prevu || (r.der && r.der >= prevu.getTime())) continue;
    if (!navigator.onLine || st.taches.size) continue;
    r.der = Date.now(); S.s("routines", l); fait = true;
    const garde = st.cur; nouvelleConv(); const c = conv(); c.t = "Routine : " + r.texte.slice(0, 40); sauver();
    await demander(r.texte); if (garde && st.cur === c.id && document.hidden) st.cur = garde;
    try { if (document.hidden && "Notification" in window && Notification.permission === "granted") new Notification("NEXUS · routine terminée", { body: r.texte.slice(0, 80), icon: "icon-192.png" }); } catch {}
  }
  if (fait) rendre();
}
setInterval(lancerRoutines, 60000); setTimeout(lancerRoutines, 4000);
OUTILS.push({ k: "routines", ic: "calendrier", t: "Routines", s: "Des demandes faites automatiquement chaque jour", faire: () => feuilleRoutines() });

// ======================= EXPORT =======================
const texteConv = (c) => "# " + c.t + "\n\n" + c.m.filter((m) => !m.err).map((m) => (m.r === "u" ? "**Moi :** " : "**Nexus" + (m.ia ? " (" + nomIA(m.ia) + ")" : "") + " :** ") + "\n\n" + (m.r === "a" ? sansChoix(m.c) : m.c)).join("\n\n---\n\n");
const htmlDoc = (titre, mdTexte) => "<!doctype html><html lang=\"fr\"><head><meta charset=\"utf-8\"><title>" + esc(titre) + "</title><style>body{font-family:Georgia,serif;max-width:760px;margin:32px auto;padding:0 20px;line-height:1.6;color:#1b1830}h1,h2,h3{font-family:system-ui,sans-serif}table{border-collapse:collapse}td,th{border:1px solid #bbb;padding:4px 8px}pre{background:#f4f4f8;padding:10px;white-space:pre-wrap}hr{border:0;border-top:1px solid #ddd;margin:24px 0}.cbtn{display:none}</style></head><body>" + md(mdTexte) + "</body></html>";
const imprimer = (titre, mdTexte) => { const w = open("", "_blank"); if (!w) { toast("Autorise les fenêtres pour imprimer en PDF."); return; } w.document.write(htmlDoc(titre, mdTexte)); w.document.close(); setTimeout(() => { try { w.focus(); w.print(); } catch {} }, 400); };
EXPORTS.push({ k: "md", t: "⬇︎ Markdown", faire: (c) => fichier(texteConv(c), nomFichier(c.t) + ".md", "text/markdown") });
EXPORTS.push({ k: "doc", t: "⬇︎ Word", faire: (c) => fichier("﻿" + htmlDoc(c.t, texteConv(c)), nomFichier(c.t) + ".doc", "application/msword") });
EXPORTS.push({ k: "pdf", t: "🖨 PDF", faire: (c) => imprimer(c.t, texteConv(c)) });
EXPORTS.push({ k: "json", t: "⬇︎ JSON", faire: (c) => fichier(JSON.stringify(c, null, 2), nomFichier(c.t) + ".json", "application/json") });
EXPORTS.push({ k: "partager", t: "↗︎ Partager", faire: async (c) => { const t = texteConv(c); try { if (navigator.share) await navigator.share({ title: c.t, text: t.slice(0, 50000) }); else { await navigator.clipboard.writeText(t); toast("Conversation copiée"); } } catch {} } });

// ======================= TRANSFERT vers un autre appareil (fichier chiffré + code) =======================
const TR = () => import("./transfert.js");
REGLAGES.push({ cat: "donnees", f: () => '<div class="set-sub">Changer d\'appareil</div><div class="set-note">Emporte tes conversations, projets, assistants, routines, mémoire et consignes : un fichier chiffré + un code à 12 caractères (rien ne passe par un serveur).</div><div class="seg"><button type="button" class="b2" data-tr="export">' + ic("telecharger", 16) + ' Créer le fichier</button><button type="button" class="b2" data-tr="import">' + ic("dossier", 16) + ' Importer un fichier</button></div>' });
REGLAGES.push({ cat: "perso", f: () => '<div class="set-sub">Mes outils</div><div class="seg"><button type="button" class="b2" data-x="assistants">' + ic("personne", 16) + ' Assistants</button><button type="button" class="b2" data-x="prompts">' + ic("liste", 16) + ' Prompts</button><button type="button" class="b2" data-x="routines">' + ic("calendrier", 16) + " Routines</button></div>" });
async function exporterTout() {
  const T = await TR(), code = T.genererCode();
  const donnees = { app: "NEXUS AI", type: "transfert", v: 3, convs: st.convs, projets: S.g("projets", []), assistants: mesAssistants(), routines: routines(), memoires: S.g("souvenirs", []), instructions: S.g("instr", ""), prompts: mesPrompts() };
  fichier(await T.emballer(donnees, code), "nexus-transfert.nexus", "application/octet-stream");
  ouvrir('<h2>Fichier de transfert créé</h2><p>Envoie le fichier <b>nexus-transfert.nexus</b> sur ton autre appareil (AirDrop, mail, messagerie…), puis dans NEXUS : Réglages → Importer un fichier, avec ce code :</p><p style="font:700 26px monospace;text-align:center;letter-spacing:2px">' + code + '</p><p class="petit">Sans ce code, le fichier est illisible. Ne l\'envoie pas avec le fichier.</p><button type="button" class="b2 pri" data-a="fermer">J\'ai noté le code</button>', "feuille");
}
async function importerFichier(f) {
  const code0 = prompt("Code de transfert (12 caractères) :"); if (!code0) return;
  const T = await TR(), code = T.normaliserCode(code0); if (!code) { toast("Code invalide."); return; }
  try {
    const recu = await T.deballer(new Uint8Array(await f.arrayBuffer()), code);
    const { resultat: r, ajouts } = T.fusionner({ convs: st.convs, projets: S.g("projets", []), assistants: mesAssistants(), routines: routines(), memoires: S.g("souvenirs", []), instructions: S.g("instr", "") }, recu);
    st.convs = r.convs; S.s("projets", r.projets); S.s("assistants", r.assistants); S.s("routines", r.routines); S.s("souvenirs", r.memoires); S.s("instr", r.instructions);
    if (Array.isArray(recu.prompts)) S.s("prompts", [...mesPrompts(), ...recu.prompts.filter((p) => !mesPrompts().some((x) => x.t === p.t))]);
    sauver(); rendre(); fermer(); toast("Importé : " + ajouts.conversations + " conversation(s), " + ajouts.assistants + " assistant(s), " + ajouts.souvenirs + " souvenir(s).");
  } catch { toast("Fichier ou code incorrect."); }
}

// ======================= CLICS =======================
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button, [data-psuppr]"); if (!b) return; const d = b.dataset;
  if (d.prompt != null) { fermer(); const i = $("#in"); i.value = d.prompt; i.focus(); i.setSelectionRange(i.value.length, i.value.length); i.dispatchEvent(new Event("input")); return; }
  if (d.x === "prompts") return feuillePrompts();
  if (d.x === "assistants") return feuilleAssistants();
  if (d.x === "routines") return feuilleRoutines();
  if (d.pcat != null) return feuillePrompts(d.pcat);
  if (d.psuppr != null) { e.stopPropagation(); S.s("prompts", mesPrompts().filter((x) => x.t !== d.psuppr)); return feuillePrompts("Mes prompts"); }
  if (d.pajout != null) { const t = $("#p-t").value.trim(), p = $("#p-p").value.trim(); if (!t || !p) { toast("Donne un nom et un texte."); return; } S.s("prompts", [...mesPrompts().filter((x) => x.t !== t), { t, p: p + (/[:\s]$/.test(p) ? "" : " ") }]); return feuillePrompts("Mes prompts"); }
  if (d.choix != null) { if (st.enCours) return; demander(d.choix); return; }
  if (d.duel != null) { const c = conv(), m = c && c.m[+d.duel]; if (!m || !m.duel) return; choisirDuel(m, +d.k); sauver(); rendre(); toast("Merci ! Nexus retient ta préférence."); return; }
  if (d.docdl != null) { const c = conv(), m = c && c.m[+d.docdl]; if (!m) return; const titre = (m.c.match(/^#\s+(.+)$/m) || [0, c.t])[1]; if (d.f === "md") fichier(m.c, nomFichier(titre) + ".md", "text/markdown"); else if (d.f === "doc") fichier("﻿" + htmlDoc(titre, m.c), nomFichier(titre) + ".doc", "application/msword"); else imprimer(titre, m.c); return; }
  if (d.autil != null) { const c = conv() || nouvelleConv(); c.assistant = d.autil || undefined; sauver(); fermer(); placeholder(); rendre(); const a = assistantActif(c); toast(a ? a.e + " " + a.nom + " répond dans cette conversation" : "Assistant arrêté"); return; }
  if (d.aedit != null) return feuilleAssistants(d.aedit);
  if (d.asauver != null) { const nom = $("#a-n").value.trim(), cons = $("#a-c").value.trim(); if (!nom || !cons) { toast("Donne un nom et des consignes."); return; } const l = mesAssistants(), id = d.asauver || "perso-" + Date.now(); const a = { id, e: $("#a-e").value.trim().slice(0, 4) || "🤖", nom: nom.slice(0, 40), consignes: cons.slice(0, 4000) }; S.s("assistants", [a, ...l.filter((x) => x.id !== id)]); toast("Assistant enregistré : appelle-le avec @" + poignee(a)); return feuilleAssistants(); }
  if (d.assuppr != null) { S.s("assistants", mesAssistants().filter((x) => x.id !== d.assuppr)); return feuilleAssistants(); }
  if (d.rajout != null) { const t = $("#r-t").value.trim(), jours = [...document.querySelectorAll("#fen [data-j]")].filter((x) => x.checked).map((x) => +x.dataset.j); if (!t || !jours.length) { toast("Écris la demande et choisis au moins un jour."); return; } S.s("routines", [...routines(), { id: Date.now(), texte: t.slice(0, 1000), heure: $("#r-h").value || "08:00", jours, der: Date.now() }]); try { if ("Notification" in window && Notification.permission === "default") Notification.requestPermission(); } catch {} return feuilleRoutines(); }
  if (d.rsuppr != null) { S.s("routines", routines().filter((x) => x.id !== +d.rsuppr)); return feuilleRoutines(); }
  if (d.tr === "export") return exporterTout().catch(() => toast("Impossible de créer le fichier."));
  if (d.tr === "import") { const i = document.createElement("input"); i.type = "file"; i.accept = ".nexus,application/octet-stream"; i.onchange = () => i.files[0] && importerFichier(i.files[0]); i.click(); }
});
// L'assistant actif s'affiche dans la zone de texte quand on change de conversation
new MutationObserver(placeholder).observe($("#msgs"), { childList: true });
placeholder();
rendre();
