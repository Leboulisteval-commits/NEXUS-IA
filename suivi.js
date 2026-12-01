// NEXUS AI — guide et visite guidée, Puter (avec ton compte), journal technique, avis, audience anonyme.
import { ic, LOCAUX, REGLAGES, OUTILS, nx, S, $, esc, toast, ouvrir, fermer, enPret } from "./app.js";
import { RELAIS, VERSION } from "./config.js";

const relais = (corps) => fetch(RELAIS, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) });
const appareil = () => { let d = S.g("appareil", ""); if (!/^[a-z0-9-]{8,64}$/.test(d)) { d = "nx-" + [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, "0")).join(""); S.s("appareil", d); } return d; };
const plat = () => /iPhone|iPad|iPod/.test(navigator.userAgent) ? "ios" : /Android/.test(navigator.userAgent) ? "android" : "autre";
const installee = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

// ======================= JOURNAL TECHNIQUE (sur l'appareil ; envoyé seulement si tu le demandes) =======================
// Jamais le contenu des conversations : seulement des événements techniques (erreur, durée, IA utilisée).
export function noter(type, d = {}) { try { const l = S.g("journal", []); l.push({ t: Date.now(), type, ...d }); S.s("journal", l.slice(-400)); } catch {} }
addEventListener("error", (e) => noter("erreur_js", { m: String(e.message || "").slice(0, 160), f: String(e.filename || "").split("/").pop(), l: e.lineno }));
addEventListener("unhandledrejection", (e) => noter("promesse", { m: String(e.reason && (e.reason.message || e.reason) || "").slice(0, 160) }));
// Chaque réponse : quelle sorte de demande, quelle IA, combien de temps, combien d'essais (sans le texte)
const repondre0 = nx.repondre.bind(nx);
nx.repondre = async (o) => { const t0 = Date.now(); try { const r = await repondre0(o); noter("reponse", { cat: r.decision && r.decision.cat, src: r.decision && r.decision.source, ia: r.ia && r.ia.fournisseur + "/" + r.ia.modele, ms: r.ms, essais: (r.essais || []).length }); compter("messages"); return r; } catch (e) { noter("echec", { kind: e && e.kind, m: String(e && e.message || "").slice(0, 120), ms: Date.now() - t0 }); throw e; } };

// ======================= AUDIENCE ANONYME (une fois par jour : « l'appli a été ouverte », compteurs) =======================
const compter = (k) => { const n = S.g("compteurs", {}); n[k] = (n[k] || 0) + 1; S.s("compteurs", n); };
async function ping(extra = {}) {
  if (!RELAIS || !navigator.onLine || S.g("audience_non", false)) return;
  const jour = new Date().toISOString().slice(0, 10); if (!extra.installation && S.g("ping_jour", "") === jour) return;
  try { const r = await relais({ action: "ping", device: appareil(), v: VERSION, ouverture: !extra.installation, app: installee(), plat: plat(), n: S.g("compteurs", {}), ...extra }); if (r.ok) { if (!extra.installation) S.s("ping_jour", jour); S.s("compteurs", {}); } } catch {}
}
addEventListener("appinstalled", () => ping({ installation: true }));
enPret.then(() => setTimeout(() => { if (S.g("ok", false)) ping(); }, 3000));

// ======================= AVIS ET RAPPORT =======================
function feuilleAvis() {
  ouvrir('<h2>Donner mon avis</h2><p class="petit">Une idée, un bug, un compliment ? Ton message est envoyé à l\'éditeur de NEXUS (sans tes conversations).</p><select class="champ" id="av-cat"><option value="idee">💡 Une idée</option><option value="probleme">🐞 Un problème</option><option value="bravo">👏 Un compliment</option><option value="autre">Autre</option></select><textarea class="champ" id="av-m" rows="6" maxlength="2000" placeholder="Ton message…"></textarea><input class="champ" id="av-c" maxlength="120" placeholder="Ton e-mail si tu veux une réponse (facultatif)"><label class="chk petit"><input type="checkbox" id="av-j"> Joindre le rapport technique (erreurs et temps de réponse, sans le texte des conversations)</label><button type="button" class="b2 pri" data-s="avis">Envoyer</button><button type="button" class="b2" data-a="fermer">Annuler</button>', "feuille");
}
async function envoyerAvis() {
  const m = $("#av-m").value.trim(); if (m.length < 3) { toast("Écris quelques mots."); return; }
  try {
    const r = await relais({ action: "feedback", device: appareil(), v: VERSION, categorie: $("#av-cat").value, message: m, contact: $("#av-c").value.trim() });
    if (!r.ok) throw new Error();
    if ($("#av-j").checked) await envoyerRapport(true);
    fermer(); toast("Merci ! Ton avis a bien été envoyé.");
  } catch { toast("Envoi impossible pour le moment. Réessaie plus tard."); }
}
async function envoyerRapport(silencieux = false) {
  const entrees = S.g("journal", []); if (!entrees.length) { if (!silencieux) toast("Le journal est vide."); return; }
  try { const r = await relais({ action: "journal", device: appareil(), v: VERSION, env: { plat: plat(), app: installee(), lang: navigator.language, ecran: innerWidth + "x" + innerHeight }, entrees }); if (!r.ok) throw new Error(); S.s("journal", []); if (!silencieux) toast("Rapport envoyé, merci !"); }
  catch { if (!silencieux) toast("Envoi impossible pour le moment."); }
}
OUTILS.push({ k: "avis", ic: "bulle", t: "Donner mon avis", s: "Une idée, un bug : écris à l'éditeur", faire: feuilleAvis });

// ======================= GUIDE ET VISITE GUIDÉE =======================
const GUIDE = '<h2>Guide de NEXUS</h2>'
  + '<h3>Le principe</h3><p>Tu écris (ou tu dictes) ta demande. <b>Nexus la comprend</b>, choisit seul <b>la meilleure IA</b> pour ce type de demande parmi de nombreux fournisseurs, et te répond. Le nom de l\'IA s\'affiche sous chaque réponse.</p>'
  + '<h3>Ce que Nexus fait seul</h3><ul><li>🔎 Cherche sur Internet quand la réponse dépend de l\'actualité, et cite ses sources.</li><li>🖼️ Crée une image, 🎮 une mini-appli (jeu, quiz, calculateur), ✉️ un mail, 📅 un rendez-vous.</li><li>🔗 Lit une page web ou une vidéo YouTube dont tu colles le lien.</li><li>📎 Lit tes photos, PDF, Word, Excel, PowerPoint et audios.</li></ul>'
  + '<h3>Le bouton ＋</h3><p><b>Outils</b> (joindre, image, assistants, missions, routines, prompts…) et <b>modes</b> qui restent actifs jusqu\'à ce que tu touches ✕ : Recherche approfondie, Réflexion (3 IA + synthèse), Comparaison (2 IA côte à côte), Expert, Document.</p>'
  + '<h3>Raccourcis</h3><ul><li>Tape <b>/</b> pour les commandes, ou <b>aide</b> pour la liste complète.</li><li><b>@nom</b> au début d\'un message appelle un de tes assistants.</li><li>🎙️ dicte, 🔊 écoute une réponse, 👍/👎 apprennent à Nexus quelle IA te convient.</li></ul>'
  + '<h3>Le menu Local</h3><p>Le bouton en haut à gauche, à côté de l\'historique : minuteurs, calculatrice, conversions, mot de passe… Tout se passe sur ton appareil, sans IA, même hors connexion.</p>'
  + '<h3>Tes données</h3><p>Tes conversations restent sur ton appareil. Réglages → « Changer d\'appareil » pour les emporter ailleurs.</p>'
  + '<button type="button" class="b2 pri" data-s="visite">▶ Faire la visite guidée</button><button type="button" class="b2" data-a="fermer">Fermer</button>';
const ETAPES = [
  ["#in", "Écris ta demande ici, comme à une personne. Nexus choisit la meilleure IA pour y répondre."],
  ["#plus", "Le bouton ＋ : joindre un fichier, créer une image, tes assistants… et les modes (recherche approfondie, réflexion, comparaison, expert)."],
  ["#micro", "Le micro : parle, Nexus écrit à ta place. Il s'arrête tout seul quand tu te tais."],
  ["#local", "Le menu Local : minuteurs, calculatrice, conversions… sur ton appareil, sans IA, même hors connexion."],
  ["#hist", "L'historique : tes conversations et tes projets, avec la recherche."],
  ["#regl", "Les réglages : tes consignes, ce que Nexus retient de toi, la voix, tes propres clés d'IA."],
];
function visite(k = 0) {
  document.getElementById("visite")?.remove(); fermer();
  const e = ETAPES[k]; if (!e) { S.s("visite", 1); toast("Bonne découverte ! Tape « aide » à tout moment."); return; }
  const cible = document.querySelector(e[0]); if (!cible || !cible.offsetParent) return visite(k + 1);
  const r = cible.getBoundingClientRect(), bas = r.top < innerHeight / 2;
  const v = document.createElement("div"); v.id = "visite"; v.setAttribute("role", "dialog"); v.setAttribute("aria-label", "Visite guidée");
  v.innerHTML = '<div class="vis-trou" style="left:' + (r.left - 6) + "px;top:" + (r.top - 6) + "px;width:" + (r.width + 12) + "px;height:" + (r.height + 12) + 'px"></div><div class="vis-bulle" style="' + (bas ? "top:" + (r.bottom + 14) : "bottom:" + (innerHeight - r.top + 14)) + 'px"><p>' + esc(e[1]) + '</p><div class="seg"><span class="petit">' + (k + 1) + " / " + ETAPES.length + '</span><button type="button" class="b2" data-s="vfin">Passer</button><button type="button" class="b2 pri" data-s="vsuite" data-k="' + (k + 1) + '">' + (k + 1 < ETAPES.length ? "Suivant" : "Terminer") + "</button></div></div>";
  document.body.appendChild(v);
}
enPret.then(() => { const lancer = () => { if (S.g("ok", false) && !S.g("visite", 0)) setTimeout(() => visite(0), 400); }; if (S.g("ok", false)) lancer(); else document.addEventListener("click", (e) => { if (e.target.closest('[data-a="accepter"]')) setTimeout(lancer, 200); }); });

// ======================= PUTER (des IA de plus avec ton compte Puter, sans clé) =======================
// Rien n'est chargé tant que tu ne l'as pas activé. Puter ne s'utilise que si tu es connecté : jamais de fenêtre surprise.
const PUTER_JS = "https://js.puter.com/v2/";
let chargement = null;
const chargerPuter = () => window.puter ? Promise.resolve(window.puter) : (chargement ??= new Promise((ok, ko) => { const s = document.createElement("script"); s.src = PUTER_JS; s.async = true; s.onload = () => (window.puter ? ok(window.puter) : ko(new Error("Puter indisponible"))); s.onerror = () => { chargement = null; ko(new Error("Puter injoignable")); }; document.head.appendChild(s); }));
const connecte = () => { try { return !!(window.puter && window.puter.auth.isSignedIn()); } catch { return false; } };
const RESERVE = ["gpt-5-nano", "gpt-5-mini", "gpt-4.1-mini", "claude-sonnet-4-5", "gemini-2.5-flash", "deepseek-chat"];
function brancherPuter(modeles) {
  for (const m of modeles) nx.registre.ajouter("puter", m, { type: "puter" });
  nx.transports.puter = (c, { maxTokens }) => async ({ messages, onToken, signal }) => {
    const P = await chargerPuter(); if (!connecte()) throw Object.assign(new Error("Puter : pas connecté"), { kind: "auth", status: 401 });
    const msgs = messages.map((x) => ({ role: x.role, content: Array.isArray(x.content) ? x.content.map((p) => p.type === "text" ? p.text : "").join("\n") : x.content }));
    const flux = await P.ai.chat(msgs, { model: c.modele, stream: true, max_tokens: Math.min(16000, maxTokens || 4000) });
    let t = "";
    for await (const part of flux) { if (signal && signal.aborted) throw Object.assign(new Error("Arrêté"), { kind: "arret" }); const x = part && (part.text ?? part.message?.content ?? ""); if (x) { t += x; onToken && onToken(t); } }
    if (!t.trim()) throw Object.assign(new Error("Puter : réponse vide"), { kind: "vide", status: 502 });
    return t;
  };
  nx.registre.sauver();
}
async function activerPuter() {
  try {
    const P = await chargerPuter();
    if (!connecte()) { await P.auth.signIn(); }
    if (!connecte()) { toast("Connexion à Puter annulée."); return; }
    let l = []; try { const x = await P.ai.listModels(); l = (Array.isArray(x) ? x : []).map((m) => typeof m === "string" ? m : m && m.id).filter((m) => m && !/image|tts|whisper|dall|embed/i.test(m)).slice(0, 80); } catch {}
    if (!l.length) l = RESERVE;
    S.s("puter", { on: 1, modeles: l }); brancherPuter(l); toast("Puter connecté : " + l.length + " modèles ajoutés au classement"); fermer();
  } catch { toast("Puter n'a pas pu se connecter pour le moment."); }
}
function couperPuter() { S.s("puter", null); delete nx.transports.puter; nx.registre.retirerFournisseur("puter"); try { window.puter && window.puter.auth.signOut(); } catch {} toast("Puter retiré"); fermer(); }
enPret.then(() => { const p = S.g("puter", null); if (p && p.on && Array.isArray(p.modeles)) brancherPuter(p.modeles); });

REGLAGES.push({ cat: "ia", f: () => { const p = S.g("puter", null);
  return '<div class="set-sub">Puter</div><div class="set-note">Ajoute les IA de <b>Puter</b> avec ton propre compte Puter (gratuit à l\'inscription, sans clé à copier). Elles entrent dans le classement comme les autres ; leur usage est décompté sur ton compte Puter.</div>'
    + (p && p.on ? '<div class="set-note">' + ic("ok", 14) + " Connecté · " + (p.modeles || []).length + ' modèles</div><button type="button" class="b2" data-s="puteroff">Retirer Puter</button>' : '<button type="button" class="b2" data-s="puter">' + ic("etincelles", 16) + " Connecter mon compte Puter</button>"); } });
REGLAGES.push({ cat: "aide", f: () => '<div class="seg"><button type="button" class="b2" data-s="guide">' + ic("aide", 16) + ' Guide</button><button type="button" class="b2" data-s="visite">' + ic("lecture", 16) + ' Visite guidée</button></div><div class="seg"><button type="button" class="b2" data-s="avisf">' + ic("bulle", 16) + ' Donner mon avis</button><button type="button" class="b2" data-local-ouvrir="installer">' + ic("installer", 16) + " Installer l'appli</button></div>" });
REGLAGES.push({ cat: "donnees", f: () => '<div class="set-sub">Aider l\'éditeur</div><label class="frchk"><input type="checkbox" id="s-aud"' + (S.g("audience_non", false) ? "" : " checked") + "> <span>Compter anonymement mes ouvertures de l'appli (aucune donnée personnelle, jamais le contenu des messages)</span></label><button type=\"button\" class=\"b2\" data-s=\"rapport\">" + ic("partager", 16) + " Envoyer le rapport technique (" + S.g("journal", []).length + " événements)</button>" });

// ======================= CLICS =======================
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-s]"); if (!b) return;
  const k = b.dataset.s;
  if (k === "avis") envoyerAvis(); else if (k === "avisf") feuilleAvis(); else if (k === "rapport") envoyerRapport();
  else if (k === "guide") ouvrir(GUIDE, "feuille"); else if (k === "visite") visite(0);
  else if (k === "vsuite") visite(+b.dataset.k); else if (k === "vfin") { document.getElementById("visite")?.remove(); S.s("visite", 1); }
  else if (k === "puter") activerPuter(); else if (k === "puteroff") couperPuter();
});
document.addEventListener("click", (e) => { const b = e.target.closest("[data-local-ouvrir]"); if (!b) return; const o = LOCAUX.find((x) => x.k === b.dataset.localOuvrir); if (o) o.ouvrir(); });
document.addEventListener("change", (e) => { if (e.target.id === "s-aud") S.s("audience_non", !e.target.checked); });
