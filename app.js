// NEXUS AI — interface (3.0). Ce fichier affiche et transmet ; toute l'intelligence est dans noyau.js.
// Règle : les fonctions LOCALES (menu « Local ») ne passent jamais par le routeur ni par les IA, et rien de local n'est
// glissé dans ce qui part vers une IA : elles ne peuvent pas fausser les réponses.
import { Noyau, fonctionsDe } from "./noyau.js";
import { VERSION, RELAIS, FOURNISSEURS } from "./config.js";
import { PAGES, ORDRE } from "./legal.js";
import { ic, ICONES } from "./icones.js";
export { ic };
/** Icône d'un outil : un nom d'icône (dessin) ou, à défaut, le texte donné. */
export const icone = (n, t = 20) => ICONES.includes(n) ? ic(n, t) : esc(n || "");

export const $ = (s) => document.querySelector(s);
export const S = { g: (k, d) => { try { const v = localStorage.getItem("nx3_" + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, s: (k, v) => { try { localStorage.setItem("nx3_" + k, JSON.stringify(v)); } catch {} } };
// Reprise des données de l'ancienne Nexus (préfixe « nexus_ ») à la première ouverture : rien n'est effacé côté ancien.
(function reprendreAncienneNexus() {
  try {
    if (S.g("migre", false)) return; S.s("migre", true);
    const A = (k, d) => { try { const v = localStorage.getItem("nexus_" + k); return v == null ? d : JSON.parse(v); } catch { return d; } };
    const vieux = A("convs", null); if (!Array.isArray(vieux) && localStorage.getItem("nexus_instructions") == null && localStorage.getItem("nexus_memoires") == null) return;
    const convs = S.g("convs", []) || [], ids = new Set(convs.map((c) => c.id));
    for (const c of Array.isArray(vieux) ? vieux : []) {
      if (!c || !Array.isArray(c.m) || !c.m.length || ids.has(c.id)) continue;
      const m = c.m.filter((x) => x && typeof x.c === "string" && x.c.trim() && (x.r === "user" || x.r === "ai")).map((x) => ({ r: x.r === "user" ? "u" : "a", c: x.c, ...(x.err ? { err: 1 } : {}) }));
      if (m.length) convs.push({ id: c.id || Date.now() + Math.random(), t: String(c.t || m[0].c).slice(0, 80) || "Conversation", d: +c.d || +c.u || Date.now(), m, ...(c.pin ? { pin: true } : {}), ...(c.projet ? { projet: c.projet } : {}) });
    }
    convs.sort((a, b) => a.d - b.d); S.s("convs", convs.slice(-100));
    const pj = A("projets", []); if (Array.isArray(pj) && pj.length) S.s("projets", [...(S.g("projets", []) || []), ...pj.filter((p) => p && p.id && p.nom).map((p) => ({ id: p.id, nom: String(p.nom).slice(0, 60), notes: String(p.notes || p.consignes || "").slice(0, 4000) }))]);
    const mem = A("memoires", []); if (Array.isArray(mem) && mem.length) S.s("souvenirs", [...(S.g("souvenirs", []) || []), ...mem.map((x) => String(x && (x.texte || x) || "").trim()).filter((x) => x && x.length < 300)].slice(-60));
    const ins = A("instructions", ""); if (typeof ins === "string" && ins.trim() && !S.g("instr", "")) S.s("instr", ins.trim().slice(0, 1500));
    const as = A("assistants", []); if (Array.isArray(as) && as.length) S.s("assistants", [...(S.g("assistants", []) || []), ...as.filter((a) => a && a.nom && a.consignes).map((a, i) => ({ id: "perso-" + Date.now() + i, e: String(a.e || "🤖").slice(0, 4), nom: String(a.nom).slice(0, 40), consignes: String(a.consignes).slice(0, 4000) }))]);
    const pr = A("mesprompts", []); if (Array.isArray(pr) && pr.length) S.s("prompts", pr.filter((x) => x && x.t && x.p).slice(0, 100));
    const mo = A("mode", null); if (mo === "dark") S.s("mode", "sombre"); else if (mo === "light") S.s("mode", "clair");
    const th = A("theme", null); if (th === "acier" || th === "neutre") S.s("couleurs", th);
  } catch {}
})();
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const IC = {
  envoi: ic("envoyer", 20), stop: '<svg class="ico" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
  copier: ic("copier", 16), pouce: ic("jaime", 16), poucebas: ic("jaimepas", 16), regen: ic("regenerer", 16), crayon: ic("crayon", 16),
};

// ---------- Markdown → HTML (sûr : tout est échappé ; seuls les liens http(s) sont gardés) ----------
function inline(t) {
  return esc(t).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<i>$2</i>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>').replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>');
}
/** Question à choix : la balise [CHOIX: a | b | c] de l'IA devient des boutons (voir extensions), elle n'est jamais affichée. */
export const sansChoix = (t) => String(t || "").replace(/\[CHOIX\s*:[^\]]*\]?\s*$/i, "").trimEnd();
export const lireChoix = (t) => { const m = String(t || "").match(/\[CHOIX\s*:([^\]]+)\]\s*$/i); return m ? m[1].split("|").map((x) => x.trim()).filter(Boolean).slice(0, 5) : []; };
/** Réponse web : les renvois [2] deviennent des liens vers la source n° 2 (jamais dans le code). */
export const citer = (h, x) => !x.web || !x.src ? h : h.split(/(<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>)/).map((p, i) => i % 2 ? p : p.replace(/\[(\d{1,2})\]/g, (t, n) => { const s = x.src[+n - 1]; return s && /^https?:/i.test(s.u) ? '<a class="cite" href="' + esc(s.u) + '" target="_blank" rel="noopener" title="' + esc(s.t) + '">' + n + "</a>" : t; })).join("");
export function md(src) {
  const blocs = String(src || "").split(/(```[^\n]*\n[\s\S]*?(?:```|$))/g), out = [];
  for (let k = 0; k < blocs.length; k++) {
    const b = blocs[k]; if (!b) continue;
    const c = b.match(/^```([^\n]*)\n([\s\S]*?)(?:```)?$/);
    if (c && k % 2) { out.push('<div class="code" data-lang="' + esc(c[1].trim()) + '"><div class="code-h"><span>' + esc(c[1].trim() || "code") + '</span><span class="code-a cbtn"><button type="button" class="cpy" data-copie>Copier</button></span></div><pre><code>' + esc(c[2].replace(/\n$/, "")) + "</code></pre></div>"); continue; }
    const lignes = b.split("\n"); let i = 0;
    while (i < lignes.length) {
      const l = lignes[i]; if (!l.trim()) { i++; continue; } let m;
      if ((m = l.match(/^(#{1,6})\s+(.*)$/))) { const n = Math.min(3, m[1].length); out.push("<h" + n + ">" + inline(m[2]) + "</h" + n + ">"); i++; continue; }
      if (/^\s*\|.*\|\s*$/.test(l) && /^\s*\|?\s*:?-{2,}/.test(lignes[i + 1] || "")) {
        const cel = (x) => x.trim().replace(/^\||\|$/g, "").split("|").map((y) => y.trim());
        let h = "<table><thead><tr>" + cel(l).map((x) => "<th>" + inline(x) + "</th>").join("") + "</tr></thead><tbody>"; i += 2;
        while (i < lignes.length && /^\s*\|.*\|\s*$/.test(lignes[i])) { h += "<tr>" + cel(lignes[i]).map((x) => "<td>" + inline(x) + "</td>").join("") + "</tr>"; i++; }
        out.push(h + "</tbody></table>"); continue;
      }
      if (/^\s*[-*+]\s+/.test(l) || /^\s*\d+[.)]\s+/.test(l)) {
        const ol = /^\s*\d/.test(l), items = [];
        while (i < lignes.length && (/^\s*[-*+]\s+/.test(lignes[i]) || /^\s*\d+[.)]\s+/.test(lignes[i]) || (/^\s{2,}\S/.test(lignes[i]) && items.length))) {
          if (/^\s{2,}\S/.test(lignes[i]) && !/^\s*([-*+]|\d+[.)])\s+/.test(lignes[i])) items[items.length - 1] += " " + lignes[i].trim(); else items.push(lignes[i].replace(/^\s*([-*+]|\d+[.)])\s+/, "")); i++;
        }
        out.push((ol ? "<ol>" : "<ul>") + items.map((x) => "<li>" + inline(x).replace(/^\[( |x)\]\s*/i, (_, v) => '<span class="coche' + (v.trim() ? " on" : "") + '" aria-label="' + (v.trim() ? "fait" : "à faire") + '">' + (v.trim() ? "✓" : "") + "</span> ") + "</li>").join("") + (ol ? "</ol>" : "</ul>")); continue;
      }
      if (/^>\s?/.test(l)) { const q = []; while (i < lignes.length && /^>\s?/.test(lignes[i])) q.push(lignes[i++].replace(/^>\s?/, "")); out.push("<blockquote>" + inline(q.join(" ")) + "</blockquote>"); continue; }
      const p = []; while (i < lignes.length && lignes[i].trim() && !/^(#{1,6}\s|\s*[-*+]\s|\s*\d+[.)]\s|>|\s*\|)/.test(lignes[i])) p.push(lignes[i++]);
      if (!p.length) p.push(lignes[i++]);
      out.push("<p>" + p.map(inline).join("<br>") + "</p>");
    }
  }
  return out.join("");
}

// ---------- état ----------
const stock = { lire: (k) => S.g(k, null), ecrire: (k, v) => S.s(k, v) };
export const nx = new Noyau({ relais: RELAIS, stock });
export const st = { convs: S.g("convs", null), cur: S.g("cur", null), piece: null, taches: new Map() };
// Multitâche : une réponse peut tourner dans chaque conversation en même temps. st.enCours / st.flux / st.attente = ceux de la conversation affichée.
const tacheVue = () => st.taches.get(st.cur) || null;
Object.defineProperties(st, { enCours: { get: () => { const t = tacheVue(); return t ? t.ctl : null; } }, flux: { get: () => { const t = tacheVue(); return t ? t.flux : ""; } }, attente: { get: () => { const t = tacheVue(); return t ? t.attente : ""; } } });
if (!Array.isArray(st.convs)) { const old = S.g("conv", null); st.convs = old && old.m && old.m.length ? [{ id: Date.now(), t: titreDe(old.m[0].c), d: Date.now(), m: old.m }] : []; }
function titreDe(t) { const s = String(t || "").replace(/\s+/g, " ").trim(); return s.length > 48 ? s.slice(0, 46).replace(/\s+\S*$/, "") + "…" : s || "Nouvelle conversation"; }
export const conv = () => st.convs.find((c) => c.id === st.cur) || null;
export const sauver = () => { st.convs = st.convs.slice(-100); S.s("convs", st.convs); S.s("cur", st.cur); };
const projets = () => S.g("projets", []);
const souvenirs = () => S.g("souvenirs", []);
export const echanges = (m) => { const l = [], x = (m || []).filter((y) => !y.err && !y.loc); // .loc : message local (aide…), jamais montré à l'IA
  for (let i = 0; i < x.length - 1; i++) if (x[i].r === "u" && x[i + 1].r === "a") l.push({ q: x[i].c, a: x[i + 1].c }); return l; };
export const toast = (t) => { const e = $("#toast"); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { e.hidden = true; }, 3000); };
const etat = (t) => { $("#etat").textContent = t; };
export const nomIA = (ia) => { if (!ia) return ""; const m = String(ia.modele).split("/").pop().replace(/:free$/, ""); const f = String(ia.fournisseur || "").replace(/^perso:/, "ta clé "); return m + " · " + ({ groq: "Groq", cloudflare: "Cloudflare", openrouter: "OpenRouter" }[f] || f); };

// ---------- extensions : outils (menu ＋), modes (restent actifs jusqu'à ce qu'on les coupe), fonctions locales ----------
export const OUTILS = [];   // { k, ic, t, s, faire() }
export const MODES = {};    // k -> { t, s, ic }
export const LOCAUX = [];   // { k, ic, t, s, ouvrir() }
export const RENDUS = [];   // (message, index) -> html ajouté sous une réponse (cartes d'outils)
export const ACCUEIL = [];   // () -> html ajouté à l'écran d'accueil (boutons de démarrage)
export const APRES_AVANT = []; // async (texte, ctx) -> true : modes à plusieurs IA (réflexion, duel), qui utilisent ctx.repondre
export const AVANT = [];    // async (texte, ctx) -> true si une extension a traité la demande (outil choisi par le routeur…)
export const modesActifs = () => new Set(S.g("modes", []));
export function basculerMode(k, on = null) { const m = modesActifs(); (on ?? !m.has(k)) ? m.add(k) : m.delete(k); S.s("modes", [...m]); afficherModes(); toast(m.has(k) ? MODES[k].t + " : activé (touche ✕ pour l'arrêter)" : MODES[k].t + " : désactivé"); }
function afficherModes() { const m = [...modesActifs()].filter((k) => MODES[k]), e = $("#modes"); e.hidden = !m.length; e.innerHTML = m.map((k) => "<span>" + icone(MODES[k].ic, 13) + " " + esc(MODES[k].t) + '<button type="button" data-mode="' + k + '" aria-label="Désactiver ' + esc(MODES[k].t) + '">✕</button></span>').join(""); }

// ---------- affichage ----------
const avatar = (k) => { const b = $("#bgav"); if (b && b.className !== k) b.className = k; };
export function rendre() {
  const box = $("#msgs"), c = conv();
  if ((!c || !c.m.length) && !st.enCours) {
    const h = new Date().getHours(), p = (souvenirs().find((x) => /m'appelle/i.test(x)) || "").replace(/^Je m'appelle\s*/i, "").replace(/\.$/, "");
    box.innerHTML = '<div class="wel"><h1 class="wel-t">' + (h >= 5 && h < 18 ? "Bonjour" : "Bonsoir") + (p ? " " + esc(p) : "") + '</h1><p class="wel-s">Comment puis-je t\'aider ?</p>' + ACCUEIL.map((f) => f() || "").join("") + "</div>";
    if (FEN.hidden || !FEN.classList.contains("page")) avatar("home"); return;
  }
  if (FEN.hidden || !FEN.classList.contains("page")) avatar("chat");
  const m = c ? c.m : [], badges = (x) => (x.as ? '<span class="badge">' + esc(x.as) + "</span>" : "") + (x.web === "profond" ? '<span class="badge">' + ic("loupe", 12) + " Recherche approfondie</span>" : x.web ? '<span class="badge">' + ic("globe", 12) + " Web</span>" : "") + (x.reflexion ? '<span class="badge">' + ic("cerveau", 12) + " Réflexion</span>" : "") + (x.mission ? '<span class="badge">' + ic("cible", 12) + " Mission</span>" : "") + (x.doc ? '<span class="badge">' + ic("document", 12) + " Document</span>" : "");
  box.innerHTML = m.map((x, i) => x.r === "u"
    ? '<div class="m user u"><div class="bb">' + (x.piece ? '<div class="pj">' + ic("trombone", 12) + " " + esc(x.piece) + "</div>" : "") + esc(x.c) + "</div>" + (st.enCours ? "" : '<div class="mt mtu pied pu"><button type="button" data-a="cpu" data-i="' + i + '" title="Copier" aria-label="Copier ce message">' + IC.copier + '</button><button type="button" data-a="modif" data-i="' + i + '" title="Modifier et renvoyer" aria-label="Modifier ce message">' + IC.crayon + "</button></div>") + "</div>"
    : '<div class="m ai a' + (x.err ? " err" : "") + '"><div class="bb">' + (x.err ? esc(x.c) : citer(md(sansChoix(x.c)), x)) + "</div>" + RENDUS.map((f) => f(x, i) || "").join("") + (x.err || x.loc ? "" : '<div class="mt pied"><span class="who"><img src="avatar.webp" class="av" alt="">NEXUS' + badges(x) + (x.ia ? '<span class="ia">· ' + esc(nomIA(x.ia)) + (x.ms ? " · " + (x.ms / 1000).toFixed(1).replace(".", ",") + " s" : "") + "</span>" : "") + "</span>"
      + '<button type="button" data-a="cp" data-i="' + i + '" title="Copier" aria-label="Copier la réponse">' + IC.copier + "</button>"
      + '<button type="button" data-a="bon" data-i="' + i + '" class="' + (x.vote === 1 ? "on" : "") + '" title="Bonne réponse" aria-label="Bonne réponse" aria-pressed="' + (x.vote === 1) + '">' + IC.pouce + "</button>"
      + '<button type="button" data-a="mauvais" data-i="' + i + '" class="' + (x.vote === -1 ? "on bad" : "") + '" title="Mauvaise réponse" aria-label="Mauvaise réponse" aria-pressed="' + (x.vote === -1) + '">' + IC.poucebas + "</button>"
      + (x.ia && !st.enCours ? '<button type="button" data-a="regen" data-i="' + i + '" title="Nouvelle réponse par une autre IA" aria-label="Régénérer avec une autre IA">' + IC.regen + "</button>" : "")
      + "</div>") + "</div>").join("")
    + (st.enCours ? '<div class="m ai a"><div class="bb' + (st.flux ? "" : "") + '" id="typ">' + (st.flux ? md(sansChoix(st.flux)) + '<span class="caret"></span>' : '<span class="dots" aria-label="Nexus réfléchit"><i></i><i></i><i></i></span>' + (st.attente ? '<span class="attente">' + esc(st.attente) + "</span>" : "")) + "</div></div>" : "");
  if (st.enCours) $("#typ").classList.toggle("flux", !!st.flux);
  if (box.scrollHeight - box.scrollTop - box.clientHeight < 260 || !st.enCours) box.scrollTop = box.scrollHeight;
}
let raf = 0; const peindre = () => { raf = 0; const e = document.getElementById("typ"); if (!e) return rendre(); e.innerHTML = md(sansChoix(st.flux)) + '<span class="caret"></span>'; e.classList.add("flux"); const f = $("#msgs"); if (f.scrollHeight - f.scrollTop - f.clientHeight < 260) f.scrollTop = f.scrollHeight; };
export const surFlux = (x) => { const t = tacheVue(); if (t) t.flux = x; if (!raf) raf = requestAnimationFrame(peindre); };
export const attente = (x) => { const t = tacheVue(); if (t) t.attente = x; const e = document.getElementById("typ"); if (e && !st.flux) rendre(); };
const etatTaches = () => etat(st.taches.size ? (st.taches.size > 1 ? st.taches.size + " réponses en cours…" : "Nexus réfléchit…") : navigator.onLine ? "Prêt" : "Hors connexion");
const bouton = () => { $("#envoi").innerHTML = st.enCours ? IC.stop : IC.envoi; $("#envoi").setAttribute("aria-label", st.enCours ? "Arrêter" : "Envoyer"); };

// ---------- la chaîne : requête → (extensions) → noyau → réponse ----------
export function nouvelleConv() { const c = { id: Date.now(), t: "Nouvelle conversation", d: Date.now(), m: [], ...(st.projetSuivant ? { projet: st.projetSuivant } : {}) }; st.convs.push(c); st.cur = c.id; st.projetSuivant = null; return c; }
export async function demander(texte, { remplacer = null, exclure = null, piece = null } = {}) {
  let c = conv(); if (!c) c = nouvelleConv();
  if (st.taches.has(c.id)) { toast("Une réponse est déjà en cours ici : attends-la, ou ouvre une autre conversation."); return; }
  if (remplacer == null) { c.m.push({ r: "u", c: texte, ...(piece ? { piece: piece.nom } : {}) }); if (c.t === "Nouvelle conversation") c.t = titreDe(texte); }
  const avant = remplacer == null ? c.m.slice(0, -1) : c.m.slice(0, remplacer - 1);
  c.d = Date.now(); sauver();
  const t = { ctl: new AbortController(), flux: "", attente: "" }; st.taches.set(c.id, t);
  const vue = () => st.cur === c.id;
  const flux = (x) => { t.flux = x; if (vue() && !raf) raf = requestAnimationFrame(peindre); };
  const att = (x) => { t.attente = x; if (vue()) { const e = document.getElementById("typ"); if (e && !t.flux) rendre(); } };
  bouton(); rendre(); etatTaches();
  const fin = (o) => { if (remplacer != null) c.m.splice(remplacer, 1, o); else c.m.push(o); };
  try {
    const ctx = { conv: c, avant, piece, signal: t.ctl.signal, modes: modesActifs(), fin, attente: att, flux };
    for (const f of AVANT) if (await f(texte, ctx)) return;
    const pj = projets().find((p) => p.id === c.projet) || null;
    // ctx.repondre : la chaîne normale (avec consignes, mémoire, projet, appui…), réutilisable par les modes à plusieurs IA
    ctx.repondre = (o = {}) => nx.repondre({ texte: ctx.texte || texte, echanges: echanges(avant), signal: t.ctl.signal, consignes: S.g("instr", ""), souvenirs: souvenirs(), projet: pj, decision: ctx.decision, appui: ctx.appui || "", images: ctx.images || [], consigneTache: ctx.consigneTache || "", maxTokens: ctx.maxTokens || null, ...o });
    for (const f of APRES_AVANT) if (await f(texte, ctx)) return;
    const r = await ctx.repondre({ onToken: flux, exclure });
    if (ctx.apres) { await ctx.apres(r); return; }
    if (r.souvenirs && r.souvenirs.length) { S.s("souvenirs", [...souvenirs(), ...r.souvenirs].slice(-60)); toast("🧠 Nexus a retenu : " + r.souvenirs[0]); }
    fin({ r: "a", c: r.texte, ia: r.ia, ms: r.ms, dec: r.decision ? { cat: r.decision.cat, f: r.decision.f } : null, ...(ctx.extra || {}) });
    partager();
  } catch (e) {
    if (e && e.kind === "arret") fin(t.flux.trim() ? { r: "a", c: t.flux + "\n\n_(réponse arrêtée)_" } : { r: "a", err: 1, c: "Réponse arrêtée." });
    else fin({ r: "a", err: 1, c: e && e.montrer ? e.message : !navigator.onLine ? "Pas de connexion Internet : réessaie quand elle sera revenue." : "Aucune IA n'a pu répondre pour le moment (elles sont peut-être très demandées). Réessaie dans un instant." });
  } finally { st.taches.delete(c.id); sauver(); bouton(); rendre(); etatTaches(); if (!vue() && !t.ctl.signal.aborted) toast("✅ Réponse prête dans « " + c.t + " »"); }
}
async function envoyer() {
  if (st.enCours) { st.enCours.abort(); return; }
  const t = $("#in").value.trim(), piece = st.piece; if (!t && !piece) return;
  if (piece && piece.lecture) { toast("Patiente, Nexus lit encore le fichier…"); return; }
  if (!S.g("ok", false)) return consentement();
  $("#in").value = ""; ajuster(); st.piece = null; afficherPiece();
  await demander(t || "Analyse ce fichier.", { piece });
}
let dernierPartage = 0; const partager = () => { if (Date.now() - dernierPartage < 120000) return; dernierPartage = Date.now(); nx.partagerRegistre().catch(() => {}); };
const ajuster = () => { const i = $("#in"); i.style.height = "auto"; i.style.height = Math.min(i.scrollHeight, innerHeight * 0.4) + "px"; };
export function afficherPiece() { const e = $("#joint"), p = st.piece; e.hidden = !p; e.classList.toggle("lecture", !!(p && p.lecture));
  e.innerHTML = p ? (p.apercu ? '<img src="' + esc(p.apercu) + '" alt="">' : '<span class="pjic">' + icone(p.icone || "document", 18) + "</span>") + '<span class="pjc"><span>' + esc(p.nom) + "</span>" + (p.info ? "<small>" + esc(p.info) + "</small>" : "") + '</span><button type="button" data-a="retirerpj" aria-label="Retirer le fichier">✕</button>' : ""; }

// ---------- fenêtres : « feuille » = page plein écran sous l'en-tête (comme les vues de Nexus), sinon petite fenêtre ----------
const FEN = $("#fen");
export const ouvrir = (h, cls = "") => {
  fermerOutils(); const page = /feuille/.test(cls);
  FEN.className = page ? "page" : ""; FEN.innerHTML = '<div class="boite ' + (page ? cls : "frb " + cls) + '">' + (page ? '<button type="button" class="b2 retour" data-a="fermer">← Retour au chat</button>' : "") + h + "</div>";
  FEN.hidden = false; if (page) { FEN.scrollTop = 0; avatar("off"); $("#bar").inert = true; }
};
export const fermer = () => { FEN.hidden = true; FEN.innerHTML = ""; FEN.className = ""; $("#bar").inert = false; rendre(); };
const liensLegaux = () => '<div class="liens">' + ORDRE.map((k) => '<button type="button" data-legal="' + k + '">' + PAGES[k][0] + "</button>").join("") + "</div>";
function consentement() { ouvrir("<h2>Bienvenue sur NEXUS AI</h2><p><b>Avant de commencer :</b></p><ul><li>Nexus est une <b>IA</b> : ses réponses peuvent contenir des erreurs.</li><li>Tes messages sont envoyés à des services d'IA tiers, choisis automatiquement, pour obtenir une réponse. Tes conversations restent <b>sur ton appareil</b>.</li><li>N'envoie pas de données sensibles (santé, mots de passe, données bancaires).</li></ul>" + '<button class="b2 pri" data-a="accepter">Accepter et continuer</button><p class="note">En continuant, tu acceptes les conditions d\'utilisation et la politique de confidentialité.</p>' + liensLegaux()); }
// Menu ＋ : panneau au-dessus de la barre (outils, puis modes qui restent actifs)
const MENU = $("#menu-outils");
function fermerOutils() { if (MENU && !MENU.hidden) { MENU.hidden = true; $("#plus").setAttribute("aria-expanded", "false"); $("#plus").classList.remove("on"); } }
function menuPlus() {
  if (!MENU.hidden) return fermerOutils();
  const m = modesActifs(), item = (attr, o, etat) => '<button type="button" role="menuitem" ' + attr + '><span class="mi" aria-hidden="true">' + icone(o.ic, 20) + '</span><span class="mt2">' + esc(o.t) + "<small>" + esc(o.s) + "</small></span>" + (etat != null ? '<span class="etat">' + etat + "</span>" : "") + "</button>";
  MENU.innerHTML = Object.entries(MODES).map(([k, o]) => item('data-basculer="' + k + '"', o, m.has(k) ? "activé" : "")).join("") + OUTILS.map((o) => item('data-outil="' + o.k + '"', o)).join("");
  MENU.hidden = false; $("#plus").setAttribute("aria-expanded", "true"); $("#plus").classList.add("on");
}
MENU.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
  if (d.outil) { fermerOutils(); const o = OUTILS.find((x) => x.k === d.outil); if (o) o.faire(); }
  else if (d.basculer) { basculerMode(d.basculer); fermerOutils(); } });
document.addEventListener("click", (e) => { if (!MENU.hidden && !e.target.closest("#menu-outils, #plus")) fermerOutils(); });
addEventListener("keydown", (e) => { if (e.key === "Escape") { if (!MENU.hidden) fermerOutils(); else if (!FEN.hidden && S.g("ok", false)) fermer(); } });
function menuLocal() {
  ouvrir("<h2>Local</h2><p class=\"petit\">Des outils qui marchent sur ton appareil, <b>sans IA et sans connexion</b>. Ils sont séparés de la conversation : ils ne changent jamais les réponses des IA.</p>"
    + (LOCAUX.length ? LOCAUX.map((o) => '<button type="button" class="item" data-local="' + o.k + '"><span class="ic">' + icone(o.ic, 20) + "</span><span><b>" + esc(o.t) + "</b><small>" + esc(o.s) + "</small></span></button>").join("") : '<p class="petit">Aucun outil local pour l\'instant.</p>')
    + '<button class="b2" data-a="fermer">Fermer</button>', "feuille");
}
function historique(q = "", vueProjet = null) {
  const pj = projets(), n = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const l = st.convs.filter((c) => c.m.length && (!vueProjet || c.projet === vueProjet) && (!q || n(c.t + " " + c.m.map((x) => x.c).join(" ")).includes(n(q)))).sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.d - a.d);
  const p = vueProjet && pj.find((x) => x.id === vueProjet);
  ouvrir("<h2>" + (p ? esc(p.nom) : "Historique") + "</h2>"
    + (p ? '<p class="petit">' + (p.notes ? esc(p.notes).slice(0, 200) : "Pas encore de notes.") + '</p><div class="seg"><button class="b2" data-a="pjnotes" data-p="' + p.id + '">Notes du projet</button><button class="b2" data-a="pjnouv" data-p="' + p.id + '">Nouvelle conversation ici</button></div><button class="b2" data-a="hist">← Tout l\'historique</button>'
      : '<input class="champ" id="h-q" type="search" placeholder="Rechercher dans les conversations…" value="' + esc(q) + '"><div class="groupe">Projets</div>' + pj.map((x) => '<div class="conv"><button class="ouv" data-pj="' + x.id + '"><b>' + ic("dossier", 15) + " " + esc(x.nom) + "</b><small>" + st.convs.filter((c) => c.projet === x.id && c.m.length).length + " conversation(s)</small></button><button class=\"mini\" data-a=\"pjsuppr\" data-p=\"" + x.id + '">Supprimer</button></div>').join("") + '<button class="b2" data-a="pjcreer">＋ Nouveau projet</button><div class="groupe">Conversations</div>')
    + (l.length ? l.map((c) => '<div class="conv' + (c.id === st.cur ? " cur" : "") + '"><button class="ouv" data-ouvrir="' + c.id + '"><b>' + (st.taches.has(c.id) ? "⏳ " : "") + (c.pin ? ic("epingle", 13) + " " : "") + esc(c.t) + "</b><small>" + new Date(c.d).toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) + " · " + c.m.length + " messages" + (!vueProjet && c.projet && pj.find((x) => x.id === c.projet) ? " · " + esc(pj.find((x) => x.id === c.projet).nom) : "") + '</small></button><button class="mini" data-cmenu="' + c.id + '" aria-label="Actions pour cette conversation">⋯</button></div>').join("") : '<p class="petit">' + (q ? "Rien trouvé." : "Aucune conversation.") + "</p>")
    + '<button class="b2" data-a="fermer">Fermer</button>', "feuille");
  const i = document.getElementById("h-q"); if (i) i.oninput = () => { clearTimeout(i.t); i.t = setTimeout(() => { historique(i.value); const j = document.getElementById("h-q"); if (j) { j.focus(); j.setSelectionRange(j.value.length, j.value.length); } }, 200); };
}
function menuConv(id) {
  const c = st.convs.find((x) => x.id === id); if (!c) return; const pj = projets();
  ouvrir("<h2>" + esc(c.t) + "</h2>" + '<button class="b2" data-a="cpin" data-c="' + id + '">' + (c.pin ? "Désépingler" : "Épingler en haut") + '</button><button class="b2" data-a="cren" data-c="' + id + '">Renommer</button>'
    + '<div class="groupe">Ranger dans un projet</div><div class="seg">' + pj.map((p) => '<button class="b2' + (c.projet === p.id ? " pri" : "") + '" data-a="cpj" data-c="' + id + '" data-p="' + p.id + '">' + esc(p.nom) + "</button>").join("") + (c.projet ? '<button class="b2" data-a="cpj" data-c="' + id + '" data-p="">Aucun</button>' : "") + "</div>"
    + EXPORTS.map((e) => '<button class="b2" data-exporter="' + e.k + '" data-c="' + id + '">' + esc(e.t) + "</button>").join("")
    + '<button class="b2" data-a="csuppr" data-c="' + id + '" style="color:var(--er)">Supprimer</button><button class="b2" data-a="hist">← Retour</button>', "feuille");
}
export const EXPORTS = []; // { k, t, faire(conv) } (étape 5)
export const REGLAGES = []; // { cat, f() -> html } : sections ajoutées par les extensions dans une rubrique des réglages
const RUBRIQUES = [["app", "palette", "Apparence", "Mode sombre, couleurs, taille du texte"], ["perso", "etincelles", "Personnalisation", "Tes consignes, tes assistants, tes prompts"], ["memoire", "cerveau", "Mémoire et voix", "Ce que Nexus retient, voix de lecture"], ["donnees", "cadenas", "Confidentialité et données", "Changer d'appareil, audience, effacement"], ["aide", "aide", "Aide et contact", "Guide, visite, avis, installation"], ["ia", "robot", "Connexions IA", "Tes propres clés, Puter, classement des IA"]];
const ouverts = new Set();
function reglages() {
  const perso = S.g("perso", []), res = nx.registre.resume(), top = nx.classer({ f: "general", niveau: 4 }).slice(0, 8), mo = S.g("mode", "auto"), co = S.g("couleurs", "violet"), ta = +S.g("taille", 1);
  const choix = (k, l, v) => '<div class="seg">' + l.map(([x, n]) => '<button class="b2' + (v === x ? " pri" : "") + '" data-' + k + '="' + x + '">' + n + "</button>").join("") + "</div>";
  const ext = (cat) => REGLAGES.filter((r) => r && r.cat === cat).map((r) => r.f() || "").join("");
  const corps = {
    app: '<div class="set-sub">Mode</div>' + choix("amode", [["auto", "Automatique"], ["clair", "Clair"], ["sombre", "Sombre"]], mo)
      + '<div class="set-sub">Couleurs</div>' + choix("couleurs", [["violet", '<span class="dot" style="background:#7c5cff"></span> Violet'], ["acier", '<span class="dot" style="background:#2c5f8a"></span> Acier'], ["neutre", '<span class="dot" style="background:#333"></span> Neutre']], co)
      + '<div class="set-sub">Taille du texte</div>' + choix("taille", [[0.9, "Petit"], [1, "Normal"], [1.12, "Grand"], [1.25, "Très grand"]], ta),
    perso: '<div class="set-sub">Mes instructions</div><div class="set-note">Ce que Nexus doit toujours savoir ou faire, pour <b>toutes</b> les conversations (ex. « Je suis prof de maths, tutoie-moi, réponds court »). Reste sur cet appareil.</div><textarea class="champ" id="r-instr" rows="4" maxlength="1500" placeholder="Tes instructions…">' + esc(S.g("instr", "")) + '</textarea><button class="b2 pri" data-a="instr">Enregistrer mes instructions</button>' + ext("perso"),
    memoire: '<div class="set-sub">Ce que Nexus sait de toi</div><div class="set-note">Nexus retient ce que tu lui confies de durable (prénom, ville, goûts…). Tout reste sur ton appareil.</div>' + (souvenirs().length ? souvenirs().map((x, i) => '<div class="ligne"><span>' + esc(x) + '</span><button data-oublier="' + i + '">Oublier</button></div>').join("") : '<div class="set-note">Rien pour l\'instant.</div>') + '<input class="champ" id="r-souv" placeholder="Ajouter (ex. J\'habite à Lyon)"><button class="b2" data-a="souv">Ajouter</button>' + ext("memoire"),
    donnees: ext("donnees") + '<div class="set-sub">Mes données</div><button class="b2 r" data-a="effacer">Effacer toutes mes données de cet appareil</button>',
    aide: ext("aide") + liensLegaux() + '<div class="set-note" style="text-align:center">NEXUS AI ' + VERSION + "</div>",
    ia: '<div class="set-sub">Mes IA personnelles</div><div class="set-note">Ajoute ta clé d\'un fournisseur : Nexus lit tous ses modèles, les range par fonction et s\'en sert quand ils sont les meilleurs. Ta clé reste sur ton appareil.</div>'
      + (perso.length ? perso.map((p, i) => { const f = {}; for (const m of p.modeles || []) for (const x of fonctionsDe(m.id, m.meta)) f[x] = (f[x] || 0) + 1; return '<div class="ligne"><span><b>' + esc(p.nom) + "</b><br><small>" + Object.entries(f).map(([k, n]) => n + " " + ({ chat: "conversation", vision: "vision", image: "images", transcription: "transcription", voix: "voix", embeddings: "embeddings", rerank: "tri" }[k] || k)).join(" · ") + "</small></span><button data-retirer=\"" + i + "\">Retirer</button></div>"; }).join("") : '<div class="set-note">Aucune pour l\'instant.</div>')
      + '<select class="champ" id="f-four" aria-label="Fournisseur">' + FOURNISSEURS.map((f, i) => '<option value="' + i + '">' + esc(f.nom) + "</option>").join("") + "</select>"
      + '<input class="champ" id="f-url" placeholder="Adresse de l\'API (https://…/v1)" hidden><input class="champ" id="f-cle" type="password" autocomplete="off" placeholder="Ta clé API" aria-label="Ta clé API"><div class="set-note" id="f-aide"></div><button class="b2 pri" data-a="ajouter">Ajouter ce fournisseur</button>'
      + ext("ia")
      + '<div class="set-sub">Registre des modèles</div><div class="set-note">' + res.chat + " modèles de conversation, " + res.vision + " avec vision, " + res.embeddings + " embeddings, " + res.rerank + " de tri, " + res.image + " d'images, " + res.transcription + " de transcription, " + res.voix + " de voix.</div>"
      + (top.length ? '<div class="set-note">En tête pour une question courante :</div>' + top.map((c, i) => '<div class="ligne"><span>' + (i + 1) + ". " + esc(nomIA(c)) + "</span><small>niveau " + (c.niv.general || "?") + "/5" + (nx.registre.latence(c.fournisseur, c.modele) ? " · " + (nx.registre.latence(c.fournisseur, c.modele) / 1000).toFixed(1).replace(".", ",") + " s" : "") + "</small></div>").join("") : ""),
  };
  const acc = ([id, icn, t, sub]) => '<details class="acc" data-acc="' + id + '"' + (ouverts.has(id) ? " open" : "") + '><summary><span class="acc-i">' + ic(icn, 19) + '</span><span class="acc-t"><b>' + t + "</b><small>" + sub + '</small></span><span class="acc-c" aria-hidden="true">›</span></summary><div class="acc-b">' + corps[id] + "</div></details>";
  const y = FEN.classList.contains("page") ? FEN.scrollTop : 0;
  ouvrir("<h2>Réglages</h2>" + RUBRIQUES.slice(0, 5).map(acc).join("") + '<div class="groupe">Avancé</div>' + acc(RUBRIQUES[5]) + '<button class="b2" data-a="fermer">Fermer</button>', "feuille");
  FEN.scrollTop = y; aideFour();
}
FEN.addEventListener("toggle", (e) => { const d = e.target.closest && e.target.closest("details[data-acc]"); if (d) d.open ? ouverts.add(d.dataset.acc) : ouverts.delete(d.dataset.acc); }, true);
function aideFour() { const s = $("#f-four"); if (!s) return; const f = FOURNISSEURS[+s.value || 0]; $("#f-url").hidden = !!f.url; $("#f-aide").textContent = "Où trouver la clé : " + f.aide; }
async function ajouter() {
  const f = FOURNISSEURS[+$("#f-four").value], cle = $("#f-cle").value.trim(), url = f.url || $("#f-url").value.trim();
  if (!cle || !/^https:\/\//.test(url)) return toast(!cle ? "Colle d'abord ta clé" : "Indique l'adresse de l'API (https://…)");
  toast("Nexus lit les modèles de " + f.nom + "…");
  try { const d = await nx.decouvrir({ nom: f.nom === "Autre" ? new URL(url).hostname : f.nom, url, cle, defauts: f.defauts || [] }); const perso = S.g("perso", []).filter((p) => p.nom !== d.nom); perso.push(d); S.s("perso", perso); await demarrer(); reglages(); toast(d.modeles.length + " modèles ajoutés (" + (d.fonctions.chat || 0) + " de conversation)"); }
  catch (e) { toast(e && e.kind === "auth" ? "Clé refusée par " + f.nom + " : vérifie-la." : "Impossible de lire les modèles : " + String(e && e.message || e).slice(0, 120)); }
}
// Apparence de Nexus : clair / sombre (automatique = comme le téléphone), trois jeux de couleurs, taille du texte
const sombreSys = matchMedia("(prefers-color-scheme: dark)");
const appliquerApparence = () => {
  const r = document.documentElement, mo = S.g("mode", S.g("theme", "auto") === "sombre" ? "sombre" : S.g("theme", "auto") === "clair" ? "clair" : "auto"), co = S.g("couleurs", "violet");
  const sombre = mo === "sombre" || (mo === "auto" && sombreSys.matches);
  if (sombre) r.setAttribute("data-dark", "1"); else r.removeAttribute("data-dark");
  if (co === "violet") r.removeAttribute("data-theme"); else r.setAttribute("data-theme", co);
  r.style.setProperty("--ech", S.g("taille", 1));
  const b = $("#thb"); if (b) { b.innerHTML = ic(sombre ? "soleil" : "lune", 22); b.setAttribute("aria-label", sombre ? "Passer en mode clair" : "Passer en mode sombre"); }
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = sombre ? "#14102a" : "#e6e2ff";
};
sombreSys.addEventListener && sombreSys.addEventListener("change", appliquerApparence);

FEN.addEventListener("change", (e) => { if (e.target.id === "f-four") aideFour(); });
FEN.addEventListener("click", async (e) => {
  const b = e.target.closest("button"); if (!b) { if (e.target === FEN && !FEN.classList.contains("page") && S.g("ok", false)) fermer(); return; }
  const d = b.dataset;
  if (d.legal) { const p = PAGES[d.legal], ok = S.g("ok", false); ouvrir("<h2>" + p[0] + '</h2><div class="guide">' + p[1]() + '</div><button class="b2" data-a="' + (ok ? "reglages" : "consentement") + '">← Retour</button>', ok ? "feuille" : ""); return; }
  if (d.retirer != null) { const l = S.g("perso", []), p = l.splice(+d.retirer, 1)[0]; S.s("perso", l); if (p) nx.registre.retirerFournisseur("perso:" + p.nom); await demarrer(); reglages(); return; }
  if (d.oublier != null) { const l = souvenirs(); l.splice(+d.oublier, 1); S.s("souvenirs", l); reglages(); return; }
  if (d.amode) { S.s("mode", d.amode); appliquerApparence(); reglages(); return; }
  if (d.couleurs) { S.s("couleurs", d.couleurs); appliquerApparence(); reglages(); return; }
  if (d.taille) { S.s("taille", +d.taille); appliquerApparence(); reglages(); return; }
  if (d.outil) { fermer(); const o = OUTILS.find((x) => x.k === d.outil); if (o) o.faire(); return; }
  if (d.local) { const o = LOCAUX.find((x) => x.k === d.local); if (o) o.ouvrir(); return; }
  if (d.ouvrir) { st.cur = +d.ouvrir; sauver(); fermer(); rendre(); return; }
  if (d.cmenu) { menuConv(+d.cmenu); return; }
  if (d.pj) { historique("", d.pj); return; }
  if (d.exporter) { const x = EXPORTS.find((y) => y.k === d.exporter), c = st.convs.find((y) => y.id === +d.c); if (x && c) x.faire(c); return; }
  const a = d.a, c = d.c ? st.convs.find((x) => x.id === +d.c) : null;
  if (a === "accepter") { S.s("ok", true); fermer(); $("#in").focus(); }
  else if (a === "consentement") consentement();
  else if (a === "reglages") reglages();
  else if (a === "fermer") fermer();
  else if (a === "ajouter") ajouter();
  else if (a === "hist") historique();
  else if (a === "instr") { S.s("instr", $("#r-instr").value.trim()); toast("Instructions enregistrées"); }
  else if (a === "souv") { const v = $("#r-souv").value.trim(); if (v) { S.s("souvenirs", [...souvenirs(), v.replace(/[.\s]*$/, ".")].slice(-60)); reglages(); } }
  else if (a === "cpin" && c) { c.pin = !c.pin || undefined; sauver(); historique(); }
  else if (a === "cren" && c) { const t = prompt("Nouveau nom :", c.t); if (t && t.trim()) { c.t = t.trim().slice(0, 80); sauver(); } historique(); }
  else if (a === "cpj" && c) { c.projet = d.p || undefined; sauver(); menuConv(c.id); }
  else if (a === "csuppr" && c) { if (!confirm("Supprimer cette conversation ?")) return; st.convs = st.convs.filter((x) => x !== c); if (st.cur === c.id) st.cur = null; sauver(); rendre(); historique(); }
  else if (a === "pjcreer") { const n = prompt("Nom du projet (ex. Mémoire, Voyage au Japon) :"); if (n && n.trim()) { S.s("projets", [...projets(), { id: "p" + Date.now().toString(36), nom: n.trim().slice(0, 60), notes: "" }]); } historique(); }
  else if (a === "pjsuppr") { if (!confirm("Supprimer ce projet ? Ses conversations sont gardées.")) return; S.s("projets", projets().filter((p) => p.id !== d.p)); historique(); }
  else if (a === "pjnotes") { const l = projets(), p = l.find((x) => x.id === d.p); const t = prompt("Notes et consignes du projet (Nexus les connaît dans toutes ses conversations) :", p.notes || ""); if (t !== null) { p.notes = t.slice(0, 4000); S.s("projets", l); } historique("", d.p); }
  else if (a === "pjnouv") { st.projetSuivant = d.p; st.cur = null; fermer(); rendre(); $("#in").focus(); }
  else if (a === "effacer") { if (!confirm("Effacer les conversations, tes clés et tout ce que Nexus a appris sur cet appareil ?")) return; Object.keys(localStorage).filter((k) => k.startsWith("nx3_")).forEach((k) => localStorage.removeItem(k)); location.reload(); }
});

// ---------- événements ----------
$("#envoi").addEventListener("click", envoyer);
$("#in").addEventListener("input", ajuster);
$("#in").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && !matchMedia("(pointer:coarse)").matches) { e.preventDefault(); envoyer(); } });
$("#nouv").addEventListener("click", () => { if (!FEN.hidden) fermer(); st.cur = null; st.projetSuivant = null; sauver(); rendre(); $("#in").focus(); });
$("#thb").addEventListener("click", () => { const sombre = document.documentElement.getAttribute("data-dark") === "1"; S.s("mode", sombre ? "clair" : "sombre"); appliquerApparence(); });
$("#logo").addEventListener("click", () => { if (!FEN.hidden && S.g("ok", false)) fermer(); });
$("#att").addEventListener("click", () => { const o = OUTILS.find((x) => x.k === "joindre"); if (o) o.faire(); });
$("#regl").addEventListener("click", () => (FEN.classList.contains("page") && FEN.querySelector("[data-acc]") ? fermer() : reglages()));
$("#hist").addEventListener("click", () => historique());
$("#local").addEventListener("click", menuLocal);
$("#plus").addEventListener("click", menuPlus);
$("#modes").addEventListener("click", (e) => { const b = e.target.closest("[data-mode]"); if (b) basculerMode(b.dataset.mode, false); });
$("#joint").addEventListener("click", (e) => { if (e.target.closest('[data-a="retirerpj"]')) { st.piece = null; afficherPiece(); } });
$("#msgs").addEventListener("click", async (e) => {
  const b = e.target.closest("button"); if (!b) return; const c = conv(), i = +b.dataset.i, m = c && c.m[i];
  if (b.hasAttribute("data-copie")) { try { await navigator.clipboard.writeText(b.closest(".code").querySelector("code").textContent); toast("Code copié"); } catch { toast("Copie impossible"); } return; }
  const a = b.dataset.a; if (!a || !m) return;
  if (a === "cp" || a === "cpu") { try { await navigator.clipboard.writeText(m.c); toast("Copié"); } catch { toast("Copie impossible"); } }
  else if (a === "bon" || a === "mauvais") {
    const v = a === "bon" ? 1 : -1, avant = m.vote || 0; if (avant) nx.voter(m.ia, m.dec, avant === 1, true);
    m.vote = avant === v ? 0 : v; if (m.vote) { nx.voter(m.ia, m.dec, m.vote === 1); if (m.vote === 1 && m.dec && c.m[i - 1] && c.m[i - 1].r === "u") nx.approuver(c.m[i - 1].c, m.dec); }
    sauver(); rendre(); if (m.vote) toast(m.vote === 1 ? "Merci ! Nexus s'en souviendra pour choisir ses IA." : "Noté : cette IA sera moins choisie pour ce type de demande.");
  }
  else if (a === "regen") { if (st.enCours || !c.m[i - 1]) return; await demander(c.m[i - 1].c, { remplacer: i, exclure: m.ia }); }
  else if (a === "modif") { if (st.enCours) return; const t = m.c; c.m.splice(i); sauver(); rendre(); $("#in").value = t; ajuster(); $("#in").focus(); }
});
addEventListener("online", () => etat("Prêt")); addEventListener("offline", () => etat("Hors connexion"));

// ---------- démarrage ----------
export async function demarrer() {
  let caps = {}, v = 0;
  try { const c = new AbortController(), t = setTimeout(() => c.abort(), 6000); const r = await fetch(RELAIS, { signal: c.signal }); clearTimeout(t); if (r.ok) { const j = await r.json(); caps = j.caps || {}; v = j.v || 0; S.s("relais", { caps, v }); } }
  catch { const g = S.g("relais", null); if (g) { caps = g.caps; v = g.v; } }
  nx.configurer({ caps, version: v, perso: S.g("perso", []) });
  etat(navigator.onLine ? (nx.registre.candidats("chat").length ? "Prêt" : "Aucune IA disponible") : "Hors connexion");
}
appliquerApparence(); bouton(); afficherModes(); rendre();
const pret = demarrer().then(() => { if (!S.g("ok", false)) consentement(); partager(); });
export const enPret = pret;
try { if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {}); } catch {}
// Extensions (étapes suivantes) : chargées après le cœur, elles s'ajoutent aux listes OUTILS, MODES, LOCAUX, AVANT, RENDUS.
import("./extensions.js").catch(() => {});
