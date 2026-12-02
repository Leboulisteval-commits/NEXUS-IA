// NEXUS — Studio de création : Image · Vidéo · Musique, avec tous les réglages (rien n'est imposé : « Auto » = choix du fournisseur).
// Les créations tournent en arrière-plan (on peut fermer le studio), restent dans l'historique sur l'appareil
// et peuvent être envoyées dans la conversation. Le studio ne remplace rien : on peut toujours tout demander dans le chat.
import { ic } from "./icones.js";
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const TYPES = { image: "Image", video: "Vidéo", musique: "Musique" };
const NOTES = { video: "Création vidéo : opération gourmande en quotas et crédits de ta clé.", musique: "Création musicale : opération gourmande en quotas et crédits de ta clé.", image: "" };
const MAX_HIST = 40;
let X = null;            // contexte donné par l'appli
const travaux = new Map(); // créations en cours (survivent à la fermeture du studio)
let etat = { type: "image", prompt: "", R: {}, ia: "auto", image: null };

/** Réglages du formulaire -> objet de réglages (seulement ceux qui sont choisis). Exporté pour les tests. */
export function lireReglages(v) {
  const R = {}, n = (x) => (x === "" || x == null || isNaN(+x) ? null : +x);
  if (n(v.duree) != null) R.duree = n(v.duree);
  if (v.format) R.format = v.format;
  if (n(v.qualite) != null) R.qualite = n(v.qualite);
  if (n(v.fps) != null) R.fps = n(v.fps);
  if (n(v.fidelite) != null) R.fidelite = n(v.fidelite);
  if (n(v.etapes) != null) R.etapes = n(v.etapes);
  if (v.eviter && String(v.eviter).trim()) R.eviter = String(v.eviter).trim().slice(0, 500);
  if (n(v.graine) != null) R.graine = Math.round(n(v.graine));
  return R;
}
const hist = () => { try { return X.S.g("studio", []) || []; } catch { return []; } };
const garderHist = (l) => { try { X.S.s("studio", l.slice(0, MAX_HIST)); } catch {} };

function css() {
  if (document.getElementById("studio-css")) return;
  const s = document.createElement("style"); s.id = "studio-css";
  s.textContent = `#studio{position:fixed;inset:0;z-index:1050;background:var(--fond,var(--card));color:var(--tx);overflow:auto;padding:calc(var(--sat,0px) + 12px) 16px calc(var(--sab,0px) + 24px)}
#studio .st-in{max-width:640px;margin:0 auto}#studio .st-h{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
#studio h2{font-size:1.25rem;margin:0}#studio .st-x{background:none;border:0;color:var(--tx);padding:8px;border-radius:12px;cursor:pointer}
#studio .st-tabs{display:flex;gap:6px;margin:6px 0 12px}#studio .st-tabs button{flex:1;padding:10px;border-radius:14px;border:1px solid var(--line);background:var(--card);color:var(--tx);font:inherit;cursor:pointer}
#studio .st-tabs button[aria-selected="true"]{background:var(--brand);border-color:var(--brand);color:#fff;font-weight:600}
#studio textarea,#studio select,#studio input{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--tx);font:inherit;font-size:16px}
#studio label{display:block;font-size:.85rem;color:var(--ink2);margin:10px 0 4px}#studio .st-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:0 10px}
#studio details{margin-top:10px;border:1px solid var(--line);border-radius:14px;padding:4px 12px 10px}#studio summary{cursor:pointer;padding:8px 0;font-weight:600}
#studio .st-note{font-size:.85rem;color:var(--ink2);margin:10px 0 0;font-style:italic}#studio .st-go{margin-top:14px;width:100%;padding:13px;border-radius:16px;border:0;background:var(--brand);color:#fff;font:inherit;font-weight:600;font-size:1.05rem;cursor:pointer}
#studio .st-go:disabled{opacity:.5}#studio .st-hist{margin-top:22px}#studio .st-it{border:1px solid var(--line);border-radius:16px;padding:10px;margin-top:10px;background:var(--card)}
#studio .st-it img,#studio .st-it video{width:100%;border-radius:12px;display:block;max-height:60vh;object-fit:contain;background:#0001}#studio .st-it audio{width:100%}
#studio .st-p{font-size:.9rem;margin:6px 0 2px}#studio .st-m{font-size:.78rem;color:var(--ink2)}#studio .st-a{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
#studio .st-a button,#studio .st-a a{padding:7px 11px;border-radius:12px;border:1px solid var(--line);background:none;color:var(--tx);font:inherit;font-size:.85rem;text-decoration:none;cursor:pointer;display:inline-flex;align-items:center;gap:5px}
#studio .st-encours{display:flex;align-items:center;gap:8px}#studio .st-img0{display:flex;align-items:center;gap:8px}#studio .st-img0 img{width:56px;height:56px;object-fit:cover;border-radius:10px}`;
  document.head.appendChild(s);
}

function choixIA(type) {
  const l = X.candidats(type, true);
  return '<option value="auto">Automatique (la meilleure de tes IA' + (type === "image" ? ", puis Nexus gratuit" : "") + ")</option>" + l.map((x, i) => '<option value="' + i + '">' + esc(x.p.nom + " · " + x.m) + "</option>").join("");
}
function formulaire() {
  const t = etat.type, R = etat.R || {}, sel = (nom, opts, v) => '<select id="st-' + nom + '">' + opts.map(([val, lib]) => '<option value="' + esc(val) + '"' + (String(v ?? "") === String(val) ? " selected" : "") + ">" + esc(lib) + "</option>").join("") + "</select>";
  const nb = (nom, v, min, max, pas, ph) => '<input id="st-' + nom + '" type="number" inputmode="decimal" min="' + min + '" max="' + max + '" step="' + pas + '" placeholder="' + esc(ph) + '" value="' + esc(v ?? "") + '">';
  const ia = X.candidats(t, true).length;
  const formats = [["", "Auto"], ["16:9", "Horizontal 16:9"], ["9:16", "Vertical 9:16"], ["1:1", "Carré 1:1"], ["4:3", "4:3"], ["3:4", "3:4"]];
  return `<label for="st-prompt">Décris ce que tu veux créer</label><textarea id="st-prompt" rows="4" maxlength="4000" placeholder="${t === "image" ? "Ex. : un phare sous l'orage, style aquarelle" : t === "video" ? "Ex. : un chat qui saute dans des feuilles d'automne, au ralenti" : "Ex. : une musique calme au piano pour se concentrer"}">${esc(etat.prompt)}</textarea>
${t === "video" ? `<label>Image de départ (facultatif : anime une photo)</label><div class="st-img0">${etat.image ? '<img alt="" src="' + esc(etat.imageUrl || "") + '"><button type="button" class="b2" data-st="img0x">Retirer</button>' : '<button type="button" class="b2" data-st="img0">Choisir une photo</button>'}<input type="file" id="st-file" accept="image/*" hidden></div>` : ""}
<div class="st-g">${t !== "image" ? `<div><label for="st-duree">Durée</label>${sel("duree", [["", "Auto"], ...(t === "video" ? [4, 5, 6, 8, 10, 12, 15, 20] : [10, 15, 30, 45, 60, 90, 120, 180]).map((s) => [s, s >= 60 ? Math.floor(s / 60) + " min" + (s % 60 ? " " + (s % 60) + " s" : "") : s + " s"])], R.duree)}</div>` : ""}
${t !== "musique" ? `<div><label for="st-format">Format</label>${sel("format", formats, R.format)}</div>` : ""}
${t === "video" ? `<div><label for="st-qualite">Qualité</label>${sel("qualite", [["", "Auto"], [480, "480p"], [720, "720p"], [1080, "1080p"]], R.qualite)}</div>` : ""}</div>
<label for="st-ia">IA</label><select id="st-ia">${choixIA(t)}</select>
<details${R.fps || R.fidelite || R.etapes || R.eviter || R.graine != null ? " open" : ""}><summary>Réglages avancés</summary><div class="st-g">
${t === "video" ? `<div><label for="st-fps">Images par seconde</label>${nb("fps", R.fps, 1, 60, 1, "Auto")}</div>` : ""}
${t !== "musique" ? `<div><label for="st-fidelite">Fidélité à la description</label>${nb("fidelite", R.fidelite, 1, 20, 0.5, "Auto")}</div><div><label for="st-etapes">Étapes de calcul</label>${nb("etapes", R.etapes, 1, 100, 1, "Auto")}</div>` : ""}
<div><label for="st-graine">Graine (pour refaire pareil)</label>${nb("graine", R.graine, 0, 4294967295, 1, "Au hasard")}</div></div>
<label for="st-eviter">À éviter</label><input id="st-eviter" maxlength="500" placeholder="Ex. : texte, flou, mains déformées" value="${esc(R.eviter || "")}">
<p class="st-note">Chaque IA n'accepte pas tous les réglages : ceux qu'elle ne connaît pas sont simplement ignorés.</p></details>
${NOTES[t] ? '<p class="st-note">' + esc(NOTES[t]) + "</p>" : ""}
${!ia && t !== "image" ? '<p class="st-note">' + esc((X.raison && X.raison(t)) || ("Aucune de tes clés ne sait créer de " + (t === "video" ? "vidéo" : "musique") + " pour le moment : ajoute-en une dans Réglages → Connexions IA (NVIDIA Cosmos, Google Veo/Lyria, OpenAI Sora, fal, Replicate, ElevenLabs…).")).replace(/\*\*/g, "") + "</p>" : ""}
<button type="button" class="st-go" data-st="creer"${!ia && t !== "image" ? " disabled" : ""}>Créer</button>`;
}
function itemHtml(h) {
  const tr = travaux.get(h.id);
  if (tr) return `<div class="st-it" data-id="${esc(h.id)}"><div class="st-encours"><span class="tourne" aria-hidden="true"></span><span>${esc(tr.etat || "Création en cours…")}</span></div><p class="st-p">${esc(h.prompt)}</p></div>`;
  const src = h.src || "", nomF = "nexus-" + h.type + (h.type === "video" ? ".mp4" : h.type === "musique" ? ".mp3" : ".png");
  const media = h.err ? '<p class="st-m">⚠️ ' + esc(h.err) + "</p>" : !src ? '<p class="st-m">Fichier plus disponible sur cet appareil.</p>' : h.mime && /^audio/.test(h.mime) ? '<audio controls preload="metadata" src="' + esc(src) + '"></audio>' : h.mime && /^video/.test(h.mime) ? '<video controls playsinline preload="metadata" src="' + esc(src) + '"></video>' : '<img alt="' + esc(h.prompt) + '" src="' + esc(src) + '">';
  return `<div class="st-it" data-id="${esc(h.id)}">${media}<p class="st-p">${esc(h.prompt)}</p><p class="st-m">${esc(TYPES[h.type] || "")}${h.via ? " · " + esc(h.via) : ""}${h.reg ? " · " + esc(h.reg) : ""}${h.ms ? " · " + Math.round(h.ms / 1000) + " s" : ""}</p>
<div class="st-a">${src && !h.err ? '<a download="' + nomF + '" href="' + esc(src) + '">' + ic("telecharger", 14) + " Télécharger</a><button type=\"button\" data-st=\"envoyer\">Envoyer dans la conversation</button>" : ""}<button type="button" data-st="refaire">Refaire</button><button type="button" data-st="suppr" aria-label="Supprimer de l'historique">Supprimer</button></div></div>`;
}
async function rendreHist(el) {
  const l = hist(), z = el.querySelector(".st-hist"); if (!z) return;
  for (const h of l) if (!h.src) h.src = SRC.get(h.id) || (h.mediaId ? await X.IMG.lire(h.mediaId) : null);
  z.innerHTML = l.length ? "<h3>Tes créations</h3>" + l.map(itemHtml).join("") : "";
  SRC = new Map(l.map((h) => [h.id, h.src]));
}
let SRC = new Map();
function rendre() {
  const el = document.getElementById("studio"); if (!el) return;
  el.querySelector(".st-f").innerHTML = formulaire();
  el.querySelectorAll(".st-tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.t === etat.type)));
  const ia = el.querySelector("#st-ia"); if (ia && [...ia.options].some((o) => o.value === etat.ia)) ia.value = etat.ia;
  rendreHist(el);
}
function lireForm(el) {
  const v = (id) => { const x = el.querySelector("#st-" + id); return x ? x.value : ""; };
  etat.prompt = v("prompt").trim(); etat.ia = v("ia") || "auto";
  etat.R = lireReglages({ duree: v("duree"), format: v("format"), qualite: v("qualite"), fps: v("fps"), fidelite: v("fidelite"), etapes: v("etapes"), eviter: v("eviter"), graine: v("graine") });
}
async function creer(el) {
  lireForm(el);
  if (!etat.prompt) { X.toast("Décris d'abord ce que tu veux créer"); el.querySelector("#st-prompt")?.focus(); return; }
  const type = etat.type, R = { ...etat.R }, prompt = etat.prompt, image = type === "video" ? etat.image : null;
  let cands = X.candidats(type, true); if (image) cands = cands.filter((x) => !/^cosmos\//.test(x.m));
  if (etat.ia !== "auto") { const c = X.candidats(type, true)[+etat.ia]; cands = c ? [c] : []; }
  if (!cands.length && type !== "image") { X.toast(image ? "Aucune de tes IA vidéo ne sait animer une photo" : "Aucune IA disponible pour ça"); return; }
  const id = "st" + Date.now().toString(36), h = { id, type, prompt, R, reg: X.texteReglages(R), t: Date.now() };
  garderHist([h, ...hist()]); travaux.set(id, { etat: "Création en cours…" }); rendreHist(el);
  X.journal("studio", { etape: "debut", sorte: type, ia: etat.ia === "auto" ? "auto" : cands[0] && cands[0].m, reglages: h.reg || undefined, image: !!image });
  const t0 = Date.now();
  try {
    let blob = null, via = "";
    try { const r = await X.creerMedia({ type, prompt, cands, R, image, surProgres: (pc) => { const tr = travaux.get(id); if (tr) { tr.etat = "Création en cours…" + (pc != null ? " " + Math.round(pc) + " %" : "") + " (" + Math.round((Date.now() - t0) / 1000) + " s)"; const z = document.querySelector('#studio .st-it[data-id="' + id + '"] .st-encours span:last-child'); if (z) z.textContent = tr.etat; } } }); blob = r.blob; via = r.via + " · " + r.modele; }
    catch (e) { if (type !== "image" || etat.ia !== "auto") throw e; }
    if (!blob && type === "image") { const g = await X.imageGratuite(prompt, R); blob = g.blob; via = g.via; }
    if (!blob) throw new Error("aucune IA disponible");
    const mediaId = await X.IMG.garder(blob);
    const l = hist(), x = l.find((y) => y.id === id); if (x) Object.assign(x, { mediaId, via, mime: blob.type || (type === "video" ? "video/mp4" : type === "musique" ? "audio/mpeg" : "image/png"), ms: Date.now() - t0 }); garderHist(l);
    if (x && !mediaId) x.src = URL.createObjectURL(blob);
    X.journal("studio", { etape: "ok", sorte: type, via, ms: Date.now() - t0 });
    if (!document.getElementById("studio")) { try { X.notifier("Nexus a terminé", "Ta création du studio est prête"); } catch {} X.toast("✦ Création du studio prête"); }
    if (x && x.src) SRC.set(id, x.src);
  } catch (e) {
    const msg = String(e && e.message || e).slice(0, 160), l = hist(), x = l.find((y) => y.id === id); if (x) x.err = "Échec : " + msg; garderHist(l);
    X.journal("studio", { etape: "echec", sorte: type, msg });
  } finally {
    travaux.delete(id); const s = document.getElementById("studio"); if (s) rendreHist(s);
  }
}

/** Ouvre le studio. o = { type, prompt, R } pour reprendre une création de la conversation. */
export function ouvrirStudio(ctx, o = {}) {
  X = ctx; css();
  if (o.type) etat = { ...etat, type: TYPES[o.type] ? o.type : "image", prompt: o.prompt || "", R: o.R || {}, ia: "auto", image: null, imageUrl: null };
  document.getElementById("studio")?.remove();
  const el = document.createElement("div"); el.id = "studio"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Studio de création");
  el.innerHTML = `<div class="st-in"><div class="st-h"><h2>✦ Studio de création</h2><button type="button" class="st-x" data-st="fermer" aria-label="Fermer le studio">${ic("fermer", 22)}</button></div>
<div class="st-tabs" role="tablist">${Object.entries(TYPES).map(([k, v]) => '<button type="button" role="tab" data-t="' + k + '" aria-selected="' + (k === etat.type) + '">' + v + "</button>").join("")}</div>
<div class="st-f"></div><div class="st-hist" aria-live="polite"></div></div>`;
  document.body.appendChild(el);
  el.addEventListener("click", async (e) => {
    const tb = e.target.closest("[data-t]"); if (tb) { lireForm(el); etat.type = tb.dataset.t; etat.ia = "auto"; rendre(); return; }
    const b = e.target.closest("[data-st]"); if (!b) return; const k = b.dataset.st, it = b.closest(".st-it"), h = it && hist().find((x) => x.id === it.dataset.id);
    if (k === "fermer") { lireForm(el); el.remove(); return; }
    if (k === "creer") { creer(el).catch((x) => { X.toast("Création impossible : " + String(x && x.message || x).slice(0, 80)); X.journal("studio", { etape: "erreur", msg: String(x && x.message || x).slice(0, 120) }); }); return; }
    if (k === "img0") { el.querySelector("#st-file").click(); return; }
    if (k === "img0x") { lireForm(el); etat.image = null; etat.imageUrl = null; rendre(); return; }
    if (!h) return;
    if (k === "refaire") { etat = { ...etat, type: h.type, prompt: h.prompt, R: h.R || {}, ia: "auto" }; rendre(); el.scrollTo({ top: 0, behavior: "smooth" }); return; }
    if (k === "suppr") { garderHist(hist().filter((x) => x.id !== h.id)); if (h.mediaId) X.IMG.supprimer([h.mediaId]); rendreHist(el); return; }
    if (k === "envoyer") { X.envoyer({ ...h, src: SRC.get(h.id) || h.src }); el.remove(); X.toast("Création envoyée dans la conversation"); }
  });
  el.addEventListener("change", async (e) => {
    if (e.target.id !== "st-file") return; const f = e.target.files && e.target.files[0]; if (!f) return;
    lireForm(el); etat.image = f; etat.imageUrl = URL.createObjectURL(f); rendre();
  });
  el.addEventListener("keydown", (e) => { if (e.key === "Escape") { lireForm(el); el.remove(); } });
  rendre();
  setTimeout(() => el.querySelector("#st-prompt")?.focus(), 50);
}
