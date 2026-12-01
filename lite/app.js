// NEXUS AI — interface (3.0). Ce fichier affiche et transmet ; toute l'intelligence est dans noyau.js.
// Règle : les fonctions LOCALES (menu « Local ») ne passent jamais par le routeur ni par les IA, et rien de local n'est
// glissé dans ce qui part vers une IA : elles ne peuvent pas fausser les réponses.
import { Noyau, fonctionsDe } from "./noyau.js";
import { VERSION, RELAIS, FOURNISSEURS } from "./config.js";
import { PAGES, ORDRE } from "./legal.js";

export const $ = (s) => document.querySelector(s);
export const S = { g: (k, d) => { try { const v = localStorage.getItem("nx3_" + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, s: (k, v) => { try { localStorage.setItem("nx3_" + k, JSON.stringify(v)); } catch {} } };
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const svg = (p, f = "none") => '<svg viewBox="0 0 24 24" fill="' + f + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + p + "</svg>";
export const IC = {
  envoi: svg('<path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z"/>'), stop: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
  copier: svg('<rect width="13" height="13" x="9" y="9" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
  pouce: svg('<path d="M7 10v12M15 5.9 14 10h5.8a2 2 0 0 1 1.9 2.6l-2.3 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.8a2 2 0 0 0 1.8-1.1L12 2a3.1 3.1 0 0 1 3 3.9z"/>'),
  poucebas: svg('<path d="M17 14V2M9 18.1 10 14H4.2a2 2 0 0 1-1.9-2.6l2.3-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.8a2 2 0 0 0-1.8 1.1L12 22a3.1 3.1 0 0 1-3-3.9z"/>'),
  regen: svg('<path d="M3 12a9 9 0 0 1 9-9 9.8 9.8 0 0 1 6.7 2.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.8 9.8 0 0 1-6.7-2.7L3 16M8 16H3v5"/>'),
  crayon: svg('<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>'),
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
    if (c && k % 2) { out.push('<div class="code" data-lang="' + esc(c[1].trim()) + '"><div class="tete"><span>' + esc(c[1].trim() || "code") + '</span><span class="cbtn"><button type="button" data-copie>Copier</button></span></div><pre><code>' + esc(c[2].replace(/\n$/, "")) + "</code></pre></div>"); continue; }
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
        out.push((ol ? "<ol>" : "<ul>") + items.map((x) => "<li>" + inline(x).replace(/^\[( |x)\]\s*/i, (_, v) => '<span class="coche' + (v.trim() ? " on" : "") + '">' + (v.trim() ? "☑" : "☐") + "</span> ") + "</li>").join("") + (ol ? "</ol>" : "</ul>")); continue;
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
export const toast = (t) => { const e = $("#toast"); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { e.hidden = true; }, 2800); };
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
function afficherModes() { const m = [...modesActifs()].filter((k) => MODES[k]), e = $("#modes"); e.hidden = !m.length; e.innerHTML = m.map((k) => "<span>" + esc(MODES[k].t) + '<button type="button" data-mode="' + k + '" aria-label="Désactiver ' + esc(MODES[k].t) + '">✕</button></span>').join(""); }

// ---------- affichage ----------
export function rendre() {
  const box = $("#msgs"), c = conv();
  if ((!c || !c.m.length) && !st.enCours) { const h = new Date().getHours(), p = (souvenirs().find((x) => /m'appelle/i.test(x)) || "").replace(/^Je m'appelle\s*/i, "").replace(/\.$/, ""); box.innerHTML = '<div class="bienvenue"><img src="avatar.webp" alt=""><h1>' + (h >= 5 && h < 18 ? "Bonjour" : "Bonsoir") + (p ? " " + esc(p) : "") + "</h1><p>Pose ta question : Nexus choisit la meilleure IA pour y répondre.</p>" + ACCUEIL.map((f) => f() || "").join("") + "</div>"; return; }
  const m = c ? c.m : [];
  box.innerHTML = m.map((x, i) => x.r === "u" ? '<div class="m u">' + (x.piece ? '<div class="pj">' + esc(x.piece) + "</div>" : "") + esc(x.c) + (st.enCours ? "" : '<div class="pied pu"><button type="button" data-a="modif" data-i="' + i + '" title="Modifier et renvoyer" aria-label="Modifier ce message">' + IC.crayon + "</button></div>") + "</div>"
    : '<div class="m a' + (x.err ? " err" : "") + '"><div class="bb">' + (x.err ? esc(x.c) : citer(md(sansChoix(x.c)), x)) + "</div>" + RENDUS.map((f) => f(x, i) || "").join("") + (x.err || x.loc ? "" : '<div class="pied">'
      + '<button type="button" data-a="cp" data-i="' + i + '" title="Copier" aria-label="Copier la réponse">' + IC.copier + "</button>"
      + '<button type="button" data-a="bon" data-i="' + i + '" class="' + (x.vote === 1 ? "on" : "") + '" title="Bonne réponse" aria-label="Bonne réponse" aria-pressed="' + (x.vote === 1) + '">' + IC.pouce + "</button>"
      + '<button type="button" data-a="mauvais" data-i="' + i + '" class="' + (x.vote === -1 ? "on" : "") + '" title="Mauvaise réponse" aria-label="Mauvaise réponse" aria-pressed="' + (x.vote === -1) + '">' + IC.poucebas + "</button>"
      + (x.ia && !st.enCours ? '<button type="button" data-a="regen" data-i="' + i + '" title="Nouvelle réponse par une autre IA" aria-label="Régénérer avec une autre IA">' + IC.regen + "</button>" : "")
      + "<span>" + esc(nomIA(x.ia)) + (x.ms ? " · " + (x.ms / 1000).toFixed(1).replace(".", ",") + " s" : "") + "</span></div>") + "</div>").join("")
    + (st.enCours ? '<div class="m a"><div class="bb" id="typ">' + (st.flux ? md(sansChoix(st.flux)) + '<span class="curseur"></span>' : '<span class="points" aria-label="Nexus réfléchit"><i></i><i></i><i></i></span>' + (st.attente ? ' <span class="petit">' + esc(st.attente) + "</span>" : "")) + "</div></div>" : "");
  const f = $("#fil"); if (f.scrollHeight - f.scrollTop - f.clientHeight < 220 || !st.enCours) f.scrollTop = f.scrollHeight;
}
let raf = 0; const peindre = () => { raf = 0; const e = document.getElementById("typ"); if (!e) return rendre(); e.innerHTML = md(sansChoix(st.flux)) + '<span class="curseur"></span>'; const f = $("#fil"); if (f.scrollHeight - f.scrollTop - f.clientHeight < 220) f.scrollTop = f.scrollHeight; };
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
  e.innerHTML = p ? (p.apercu ? '<img src="' + esc(p.apercu) + '" alt="">' : '<span class="pjic">' + esc(p.icone || "📄") + "</span>") + '<span class="pjc"><span>' + esc(p.nom) + "</span>" + (p.info ? "<small>" + esc(p.info) + "</small>" : "") + '</span><button type="button" data-a="retirerpj" aria-label="Retirer le fichier">✕</button>' : ""; }

// ---------- fenêtres (feuilles) ----------
const FEN = $("#fen");
export const ouvrir = (h, cls = "") => { FEN.innerHTML = '<div class="boite ' + cls + '">' + h + "</div>"; FEN.hidden = false; };
export const fermer = () => { FEN.hidden = true; FEN.innerHTML = ""; };
const liensLegaux = () => '<div class="liens">' + ORDRE.map((k) => '<button type="button" data-legal="' + k + '">' + PAGES[k][0] + "</button>").join("") + "</div>";
function consentement() { ouvrir("<h2>Bienvenue sur NEXUS AI</h2><p>Nexus transmet tes demandes à des services d'intelligence artificielle tiers, choisis automatiquement, et te renvoie leur réponse. <b>Tes conversations restent sur ton appareil</b> : l'éditeur n'en garde aucune copie.</p><p class=\"petit\">Une IA peut se tromper : vérifie les informations importantes. N'écris jamais d'informations sensibles (santé, mots de passe, données bancaires).</p>" + liensLegaux() + '<button class="b2 pri" data-a="accepter">J\'ai compris, je commence</button>'); }
function menuPlus() {
  const m = modesActifs();
  ouvrir("<h2>Outils et modes</h2>" + (OUTILS.length ? '<div class="groupe">Outils</div>' + OUTILS.map((o) => '<button type="button" class="item" data-outil="' + o.k + '"><span class="ic">' + o.ic + "</span><span><b>" + esc(o.t) + "</b><small>" + esc(o.s) + "</small></span></button>").join("") : "")
    + (Object.keys(MODES).length ? '<div class="groupe">Modes (restent actifs jusqu\'à ce que tu les coupes)</div>' + Object.entries(MODES).map(([k, o]) => '<button type="button" class="item" data-basculer="' + k + '"><span class="ic">' + o.ic + "</span><span><b>" + esc(o.t) + "</b><small>" + esc(o.s) + '</small></span><span class="on">' + (m.has(k) ? "activé" : "") + "</span></button>").join("") : "")
    + '<button class="b2" data-a="fermer">Fermer</button>', "feuille");
}
function menuLocal() {
  ouvrir("<h2>Local</h2><p class=\"petit\">Outils qui fonctionnent sur ton appareil, <b>sans IA et sans connexion</b>. Ils sont séparés de la conversation : ils ne changent jamais les réponses des IA.</p>"
    + (LOCAUX.length ? LOCAUX.map((o) => '<button type="button" class="item" data-local="' + o.k + '"><span class="ic">' + o.ic + "</span><span><b>" + esc(o.t) + "</b><small>" + esc(o.s) + "</small></span></button>").join("") : '<p class="petit">Aucun outil local pour l\'instant.</p>')
    + '<button class="b2" data-a="fermer">Fermer</button>', "feuille");
}
function historique(q = "", vueProjet = null) {
  const pj = projets(), n = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const l = st.convs.filter((c) => c.m.length && (!vueProjet || c.projet === vueProjet) && (!q || n(c.t + " " + c.m.map((x) => x.c).join(" ")).includes(n(q)))).sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.d - a.d);
  const p = vueProjet && pj.find((x) => x.id === vueProjet);
  ouvrir("<h2>" + (p ? "📁 " + esc(p.nom) : "Historique") + "</h2>"
    + (p ? '<p class="petit">' + (p.notes ? esc(p.notes).slice(0, 200) : "Pas encore de notes.") + '</p><div class="seg"><button class="b2" data-a="pjnotes" data-p="' + p.id + '">Notes du projet</button><button class="b2" data-a="pjnouv" data-p="' + p.id + '">Nouvelle conversation ici</button></div><button class="b2" data-a="hist">← Tout l\'historique</button>'
      : '<input class="champ" id="h-q" type="search" placeholder="Rechercher dans les conversations…" value="' + esc(q) + '"><div class="groupe">Projets</div>' + pj.map((x) => '<div class="conv"><button class="ouv" data-pj="' + x.id + '"><b>📁 ' + esc(x.nom) + "</b><small>" + st.convs.filter((c) => c.projet === x.id && c.m.length).length + " conversation(s)</small></button><button class=\"mini\" data-a=\"pjsuppr\" data-p=\"" + x.id + '">Supprimer</button></div>').join("") + '<button class="b2" data-a="pjcreer">＋ Nouveau projet</button><div class="groupe">Conversations</div>')
    + (l.length ? l.map((c) => '<div class="conv' + (c.id === st.cur ? " cur" : "") + '"><button class="ouv" data-ouvrir="' + c.id + '"><b>' + (st.taches.has(c.id) ? "⏳ " : "") + (c.pin ? "📌 " : "") + esc(c.t) + "</b><small>" + new Date(c.d).toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) + " · " + c.m.length + " messages" + (!vueProjet && c.projet && pj.find((x) => x.id === c.projet) ? " · 📁 " + esc(pj.find((x) => x.id === c.projet).nom) : "") + '</small></button><button class="mini" data-cmenu="' + c.id + '" aria-label="Actions">⋯</button></div>').join("") : '<p class="petit">' + (q ? "Rien trouvé." : "Aucune conversation.") + "</p>")
    + '<button class="b2" data-a="fermer">Fermer</button>', "feuille");
  const i = document.getElementById("h-q"); if (i) i.oninput = () => { clearTimeout(i.t); i.t = setTimeout(() => { historique(i.value); const j = document.getElementById("h-q"); if (j) { j.focus(); j.setSelectionRange(j.value.length, j.value.length); } }, 200); };
}
function menuConv(id) {
  const c = st.convs.find((x) => x.id === id); if (!c) return; const pj = projets();
  ouvrir("<h2>" + esc(c.t) + "</h2>" + '<button class="b2" data-a="cpin" data-c="' + id + '">' + (c.pin ? "Désépingler" : "📌 Épingler en haut") + '</button><button class="b2" data-a="cren" data-c="' + id + '">✏️ Renommer</button>'
    + '<div class="groupe">Ranger dans un projet</div><div class="seg">' + pj.map((p) => '<button class="b2' + (c.projet === p.id ? " pri" : "") + '" data-a="cpj" data-c="' + id + '" data-p="' + p.id + '">' + esc(p.nom) + "</button>").join("") + (c.projet ? '<button class="b2" data-a="cpj" data-c="' + id + '" data-p="">Aucun</button>' : "") + "</div>"
    + EXPORTS.map((e) => '<button class="b2" data-exporter="' + e.k + '" data-c="' + id + '">' + esc(e.t) + "</button>").join("")
    + '<button class="b2" data-a="csuppr" data-c="' + id + '" style="color:var(--err)">🗑 Supprimer</button><button class="b2" data-a="hist">← Retour</button>', "feuille");
}
export const EXPORTS = []; // { k, t, faire(conv) } (étape 5)
export const REGLAGES = []; // () -> html de sections supplémentaires dans les réglages
function reglages() {
  const perso = S.g("perso", []), res = nx.registre.resume(), top = nx.classer({ f: "general", niveau: 4 }).slice(0, 8), th = S.g("theme", "auto"), ta = +S.g("taille", 1);
  ouvrir("<h2>Réglages</h2>"
    + "<h3>Apparence</h3><div class=\"seg\">" + [["auto", "Automatique"], ["clair", "Clair"], ["sombre", "Sombre"]].map(([k, n]) => '<button class="b2' + (th === k ? " pri" : "") + '" data-theme="' + k + '">' + n + "</button>").join("") + '</div><div class="seg">' + [[0.9, "Petit"], [1, "Normal"], [1.12, "Grand"], [1.25, "Très grand"]].map(([k, n]) => '<button class="b2' + (ta === k ? " pri" : "") + '" data-taille="' + k + '">' + n + "</button>").join("") + "</div>"
    + "<h3>Mes instructions</h3><p class=\"petit\">Écris une fois ce que Nexus doit toujours savoir ou faire (ex. « Je suis prof de maths, tutoie-moi, réponds court »). Ajouté à chaque demande.</p><textarea class=\"champ\" id=\"r-instr\" rows=\"3\" maxlength=\"1500\">" + esc(S.g("instr", "")) + "</textarea><button class=\"b2\" data-a=\"instr\">Enregistrer mes instructions</button>"
    + "<h3>Ce que Nexus sait de toi</h3><p class=\"petit\">Nexus retient ce que tu lui confies de durable (prénom, ville, goûts…). Tout reste sur ton appareil.</p>" + (souvenirs().length ? souvenirs().map((x, i) => '<div class="ligne"><span>' + esc(x) + '</span><button data-oublier="' + i + '">Oublier</button></div>').join("") : '<p class="petit">Rien pour l\'instant.</p>') + '<input class="champ" id="r-souv" placeholder="Ajouter (ex. J\'habite à Lyon)"><button class="b2" data-a="souv">Ajouter</button>'
    + "<h3>Mes IA personnelles</h3><p class=\"petit\">Ajoute ta clé d'un fournisseur : Nexus lit tous ses modèles, les range par fonction et s'en sert quand ils sont les meilleurs. Ta clé reste sur ton appareil.</p>"
    + (perso.length ? perso.map((p, i) => { const f = {}; for (const m of p.modeles || []) for (const x of fonctionsDe(m.id, m.meta)) f[x] = (f[x] || 0) + 1; return '<div class="ligne"><span><b>' + esc(p.nom) + "</b><br><small>" + Object.entries(f).map(([k, n]) => n + " " + ({ chat: "conversation", vision: "vision", image: "images", transcription: "transcription", voix: "voix", embeddings: "embeddings", rerank: "tri" }[k] || k)).join(" · ") + "</small></span><button data-retirer=\"" + i + "\">Retirer</button></div>"; }).join("") : '<p class="petit">Aucune pour l\'instant.</p>')
    + '<select class="champ" id="f-four" aria-label="Fournisseur">' + FOURNISSEURS.map((f, i) => '<option value="' + i + '">' + esc(f.nom) + "</option>").join("") + "</select>"
    + '<input class="champ" id="f-url" placeholder="Adresse de l\'API (https://…/v1)" hidden><input class="champ" id="f-cle" type="password" autocomplete="off" placeholder="Ta clé API" aria-label="Ta clé API"><p class="petit" id="f-aide"></p><button class="b2 pri" data-a="ajouter">Ajouter ce fournisseur</button>'
    + "<h3>Registre des modèles</h3><p class=\"petit\">" + res.chat + " modèles de conversation, " + res.vision + " avec vision, " + res.embeddings + " embeddings, " + res.rerank + " de tri, " + res.image + " d'images, " + res.transcription + " de transcription, " + res.voix + " de voix.</p>"
    + (top.length ? "<p class=\"petit\">En tête pour une question courante :</p>" + top.map((c, i) => '<div class="ligne"><span>' + (i + 1) + ". " + esc(nomIA(c)) + "</span><small>niveau " + (c.niv.general || "?") + "/5" + (nx.registre.latence(c.fournisseur, c.modele) ? " · " + (nx.registre.latence(c.fournisseur, c.modele) / 1000).toFixed(1).replace(".", ",") + " s" : "") + "</small></div>").join("") : "")
    + REGLAGES.map((f) => f() || "").join("")
    + "<h3>Mes données</h3><button class=\"b2\" data-a=\"effacer\">Effacer toutes mes données de cet appareil</button>"
    + liensLegaux() + '<p class="petit">NEXUS AI ' + VERSION + '</p><button class="b2" data-a="fermer">Fermer</button>');
  aideFour();
}
function aideFour() { const s = $("#f-four"); if (!s) return; const f = FOURNISSEURS[+s.value || 0]; $("#f-url").hidden = !!f.url; $("#f-aide").textContent = "Où trouver la clé : " + f.aide; }
async function ajouter() {
  const f = FOURNISSEURS[+$("#f-four").value], cle = $("#f-cle").value.trim(), url = f.url || $("#f-url").value.trim();
  if (!cle || !/^https:\/\//.test(url)) return toast(!cle ? "Colle d'abord ta clé" : "Indique l'adresse de l'API (https://…)");
  toast("Nexus lit les modèles de " + f.nom + "…");
  try { const d = await nx.decouvrir({ nom: f.nom === "Autre" ? new URL(url).hostname : f.nom, url, cle, defauts: f.defauts || [] }); const perso = S.g("perso", []).filter((p) => p.nom !== d.nom); perso.push(d); S.s("perso", perso); await demarrer(); reglages(); toast(d.modeles.length + " modèles ajoutés (" + (d.fonctions.chat || 0) + " de conversation)"); }
  catch (e) { toast(e && e.kind === "auth" ? "Clé refusée par " + f.nom + " : vérifie-la." : "Impossible de lire les modèles : " + String(e && e.message || e).slice(0, 120)); }
}
const appliquerApparence = () => { const th = S.g("theme", "auto"); if (th === "auto") document.documentElement.removeAttribute("data-theme"); else document.documentElement.dataset.theme = th; document.documentElement.style.setProperty("--ech", S.g("taille", 1)); };

FEN.addEventListener("change", (e) => { if (e.target.id === "f-four") aideFour(); });
FEN.addEventListener("click", async (e) => {
  const b = e.target.closest("button"); if (!b) { if (e.target === FEN && S.g("ok", false)) fermer(); return; }
  const d = b.dataset;
  if (d.legal) { const p = PAGES[d.legal]; ouvrir("<h2>" + p[0] + "</h2>" + p[1]() + '<button class="b2" data-a="' + (S.g("ok", false) ? "reglages" : "consentement") + '">← Retour</button>'); return; }
  if (d.retirer != null) { const l = S.g("perso", []), p = l.splice(+d.retirer, 1)[0]; S.s("perso", l); if (p) nx.registre.retirerFournisseur("perso:" + p.nom); await demarrer(); reglages(); return; }
  if (d.oublier != null) { const l = souvenirs(); l.splice(+d.oublier, 1); S.s("souvenirs", l); reglages(); return; }
  if (d.theme) { S.s("theme", d.theme); appliquerApparence(); reglages(); return; }
  if (d.taille) { S.s("taille", +d.taille); appliquerApparence(); reglages(); return; }
  if (d.outil) { fermer(); const o = OUTILS.find((x) => x.k === d.outil); if (o) o.faire(); return; }
  if (d.basculer) { basculerMode(d.basculer); menuPlus(); return; }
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
$("#nouv").addEventListener("click", () => { st.cur = null; st.projetSuivant = null; sauver(); rendre(); $("#in").focus(); });
$("#regl").addEventListener("click", reglages);
$("#hist").addEventListener("click", () => historique());
$("#local").addEventListener("click", menuLocal);
$("#plus").addEventListener("click", menuPlus);
$("#modes").addEventListener("click", (e) => { const b = e.target.closest("[data-mode]"); if (b) basculerMode(b.dataset.mode, false); });
$("#joint").addEventListener("click", (e) => { if (e.target.closest('[data-a="retirerpj"]')) { st.piece = null; afficherPiece(); } });
$("#msgs").addEventListener("click", async (e) => {
  const b = e.target.closest("button"); if (!b) return; const c = conv(), i = +b.dataset.i, m = c && c.m[i];
  if (b.hasAttribute("data-copie")) { try { await navigator.clipboard.writeText(b.closest(".code").querySelector("code").textContent); toast("Code copié"); } catch { toast("Copie impossible"); } return; }
  const a = b.dataset.a; if (!a || !m) return;
  if (a === "cp") { try { await navigator.clipboard.writeText(m.c); toast("Copié"); } catch { toast("Copie impossible"); } }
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
