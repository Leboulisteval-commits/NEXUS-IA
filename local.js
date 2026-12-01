// NEXUS — menu LOCAL : des outils qui marchent sur l'appareil, sans IA et (sauf « texte d'une photo » la 1re fois) sans Internet.
// Ils sont séparés de la conversation : rien de ce qu'on y fait n'est envoyé au routeur ni à une IA.
import { LOCAUX, S, $, esc, toast, ouvrir, fermer } from "./app.js";

const retour = '<button type="button" class="b2" data-l="menu">← Local</button>';
const copier = async (t) => { try { await navigator.clipboard.writeText(t); toast("Copié"); } catch { toast("Copie impossible"); } };
const hasard = (n) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };

// ======================= MINUTEURS (plusieurs à la fois, gardés si on ferme l'appli) =======================
const minuteurs = () => S.g("minuteurs", []);
const fmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0"); };
let chrono = S.g("chrono", { t0: 0, cumul: 0 }), ac = null, sonnerie = null;
function bip() { // sonnerie : 3 bips répétés jusqu'à l'arrêt (30 s au plus)
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { return; }
  const un = (t) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ac.destination); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); o.start(t); o.stop(t + 0.3); };
  const t = ac.currentTime; un(t); un(t + 0.35); un(t + 0.7);
}
function sonner(m) {
  toast("⏰ " + (m.l || "Minuteur") + " : terminé !"); try { navigator.vibrate && navigator.vibrate([400, 200, 400, 200, 400]); } catch {}
  try { if (document.hidden && "Notification" in window && Notification.permission === "granted") new Notification("⏰ " + (m.l || "Minuteur"), { body: "Terminé !", icon: "icon-192.png" }); } catch {}
  clearInterval(sonnerie); let n = 0; bip(); sonnerie = setInterval(() => { if (++n >= 15) arreterSonnerie(); else bip(); }, 2000);
  $("#minis").classList.add("sonne");
}
function arreterSonnerie() { clearInterval(sonnerie); sonnerie = null; $("#minis").classList.remove("sonne"); }
document.body.insertAdjacentHTML("beforeend", '<button type="button" id="minis" hidden aria-label="Minuteurs en cours"></button>');
$("#minis").addEventListener("click", () => { arreterSonnerie(); feuilleMinuteurs(); });
function tic() {
  const l = minuteurs(), now = Date.now(); let change = false;
  for (const m of l) if (!m.fini && m.fin <= now) { m.fini = 1; change = true; sonner(m); }
  if (change) S.s("minuteurs", l);
  const actifs = l.filter((m) => !m.fini).sort((a, b) => a.fin - b.fin), b = $("#minis");
  b.hidden = !actifs.length && !sonnerie; b.textContent = actifs.length ? "⏱ " + fmt(actifs[0].fin - now) + (actifs.length > 1 ? " +" + (actifs.length - 1) : "") : "⏰ Stop";
  const f = document.getElementById("l-minus"); if (f) f.innerHTML = l.map((m) => '<div class="minu"><b>' + (m.fini ? "0:00" : fmt(m.fin - now)) + "</b><span>" + esc(m.l || "Minuteur") + " · " + fmt(m.duree) + (m.fini ? " · terminé" : "") + '</span><button type="button" class="ib2" data-l="msuppr" data-id="' + m.id + '" aria-label="Supprimer">✕</button></div>').join("") || '<p class="petit">Aucun minuteur.</p>';
  const c = document.getElementById("l-chrono"); if (c) c.textContent = fmt(chrono.cumul + (chrono.t0 ? now - chrono.t0 : 0)).replace(/^(\d+:\d\d)$/, "$1");
}
setInterval(tic, 500);
function feuilleMinuteurs() {
  ouvrir('<h2>Minuteurs</h2><div id="l-minus"></div><div class="groupe">Nouveau minuteur</div><div class="seg">' + [1, 3, 5, 10, 15, 30, 60].map((m) => '<button type="button" class="b2" data-l="mrapide" data-m="' + m + '">' + (m < 60 ? m + " min" : "1 h") + "</button>").join("") + '</div>'
    + '<div class="seg"><input class="champ" id="l-mh" type="number" min="0" max="23" placeholder="h" style="max-width:70px"><input class="champ" id="l-mm" type="number" min="0" max="59" placeholder="min" style="max-width:80px"><input class="champ" id="l-ms" type="number" min="0" max="59" placeholder="s" style="max-width:70px"><input class="champ" id="l-ml" placeholder="Nom (pâtes, lessive…)"></div><button type="button" class="b2 pri" data-l="majout">Lancer</button>'
    + '<div class="groupe">Chronomètre</div><div class="loc-ecran" id="l-chrono">0:00</div><div class="seg"><button type="button" class="b2 pri" data-l="chrono">' + (chrono.t0 ? "⏸ Pause" : "▶ Démarrer") + '</button><button type="button" class="b2" data-l="chrono0">↺ Remettre à zéro</button></div>' + retour, "feuille");
  tic();
}
function ajouterMinuteur(ms, l) {
  if (!(ms > 0)) { toast("Indique une durée."); return; }
  S.s("minuteurs", [...minuteurs().filter((m) => !m.fini || Date.now() - m.fin < 3600e3), { id: Date.now(), fin: Date.now() + ms, duree: ms, l: String(l || "").slice(0, 40) }]);
  try { if ("Notification" in window && Notification.permission === "default") Notification.requestPermission(); } catch {}
  try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {} // le son est débloqué par ce toucher
  feuilleMinuteurs();
}
LOCAUX.push({ k: "minuteurs", ic: "minuteur", t: "Minuteurs et chronomètre", s: "Plusieurs à la fois, sonnent même si tu changes d'écran", ouvrir: feuilleMinuteurs });

// ======================= CALCULATRICE (sans eval : petite analyse des expressions) =======================
export function calculer(expr) {
  const s = String(expr).replace(/\s+/g, "").replace(/,/g, ".").replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/π/g, "pi");
  let i = 0;
  const FN = { sqrt: Math.sqrt, racine: Math.sqrt, sin: (x) => Math.sin(x * Math.PI / 180), cos: (x) => Math.cos(x * Math.PI / 180), tan: (x) => Math.tan(x * Math.PI / 180), ln: Math.log, log: Math.log10, abs: Math.abs, arrondi: Math.round };
  const voir = () => s[i];
  const nombre = () => { const m = s.slice(i).match(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i); if (!m) throw new Error("expression incomplète"); i += m[0].length; return parseFloat(m[0]); };
  const facteur = () => {
    if (voir() === "-") { i++; return -facteur(); } if (voir() === "+") { i++; return facteur(); }
    let v;
    if (voir() === "(") { i++; v = somme(); if (voir() !== ")") throw new Error("parenthèse manquante"); i++; }
    else { const m = s.slice(i).match(/^[a-z]+/i); if (m) { const n = m[0].toLowerCase(); i += m[0].length; if (n === "pi") v = Math.PI; else if (n === "e") v = Math.E; else if (FN[n]) { if (voir() !== "(") throw new Error("parenthèse après " + n); i++; const a = somme(); if (voir() !== ")") throw new Error("parenthèse manquante"); i++; v = FN[n](a); } else throw new Error("inconnu : " + n); } else v = nombre(); }
    while (voir() === "%" || voir() === "!") { if (voir() === "%") { i++; v /= 100; } else { i++; if (v < 0 || v > 170 || v % 1) throw new Error("factorielle impossible"); let f = 1; for (let k = 2; k <= v; k++) f *= k; v = f; } }
    if (voir() === "^") { i++; v = Math.pow(v, facteur()); }
    return v;
  };
  const produit = () => { let v = facteur(); while (voir() === "*" || voir() === "/" || voir() === "(" ) { const o = voir() === "(" ? "*" : s[i++]; const d = facteur(); if (o === "/" && d === 0) throw new Error("division par zéro"); v = o === "*" ? v * d : v / d; } return v; };
  const somme = () => { let v = produit(); while (voir() === "+" || voir() === "-") { const o = s[i++]; const d = produit(); v = o === "+" ? v + d : v - d; } return v; };
  if (!s) return "";
  const r = somme(); if (i < s.length) throw new Error("caractère inattendu : " + s[i]);
  if (!isFinite(r)) throw new Error("résultat infini");
  return +r.toPrecision(12);
}
const nombreFr = (x) => typeof x === "number" ? x.toLocaleString("fr-FR", { maximumFractionDigits: 10 }) : x;
function feuilleCalc() {
  const T = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", ",", "%", "+", "(", ")", "^", "√", "C", "⌫", "π", "="];
  ouvrir('<h2>Calculatrice</h2><input class="champ" id="l-calc" inputmode="decimal" placeholder="ex. (12,5 + 7) × 3 ou sqrt(2)" autocomplete="off"><div class="loc-ecran" id="l-res">0</div><div class="loc-g">' + T.map((k) => '<button type="button" data-calc="' + k + '" class="' + (/[÷×−+^%=]/.test(k) ? (k === "=" ? "eg" : "op") : "") + '">' + k + "</button>").join("") + '</div><p class="petit">Aussi : sin, cos, tan (en degrés), ln, log, abs, ! (factorielle). Historique : <span id="l-hist"></span></p>' + retour, "feuille");
  $("#l-calc").focus(); majCalc();
}
function majCalc(fin = false) { const e = $("#l-calc"); if (!e) return; try { const r = calculer(e.value); $("#l-res").textContent = r === "" ? "0" : nombreFr(r); if (fin && r !== "") { const h = [e.value + " = " + nombreFr(r), ...S.g("calc_hist", [])].slice(0, 5); S.s("calc_hist", h); e.value = String(r).replace(".", ","); } } catch (x) { $("#l-res").textContent = fin ? "⚠️ " + x.message : "…"; } const h = $("#l-hist"); if (h) h.textContent = S.g("calc_hist", []).join(" · ") || "—"; }
LOCAUX.push({ k: "calc", ic: "calcul", t: "Calculatrice", s: "Calculs, pourcentages, puissances, racines", ouvrir: feuilleCalc });

// ======================= CONVERSIONS =======================
export const UNITES = {
  "Longueur": { mm: 0.001, cm: 0.01, m: 1, km: 1000, pouce: 0.0254, pied: 0.3048, yard: 0.9144, mile: 1609.344, "mille marin": 1852 },
  "Masse": { mg: 1e-6, g: 0.001, kg: 1, t: 1000, once: 0.028349523, livre: 0.45359237 },
  "Volume": { ml: 0.001, cl: 0.01, dl: 0.1, l: 1, "m³": 1000, "cuillère à café": 0.005, "cuillère à soupe": 0.015, tasse: 0.25, "gallon US": 3.785411784, "pinte UK": 0.56826125 },
  "Surface": { "cm²": 1e-4, "m²": 1, are: 100, hectare: 1e4, "km²": 1e6, "pied²": 0.09290304, acre: 4046.8564224 },
  "Vitesse": { "km/h": 1 / 3.6, "m/s": 1, mph: 0.44704, nœud: 0.514444 },
  "Temps": { seconde: 1, minute: 60, heure: 3600, jour: 86400, semaine: 604800, "année (365 j)": 31536000 },
  "Données": { octet: 1, "ko": 1e3, "Mo": 1e6, "Go": 1e9, "To": 1e12, "Kio": 1024, "Mio": 1048576, "Gio": 1073741824 },
  "Température": { "°C": "c", "°F": "f", "K": "k" },
};
export function convertir(v, de, vers, cat) {
  const U = UNITES[cat]; if (!U || !(de in U) || !(vers in U) || !isFinite(v)) return NaN;
  if (cat === "Température") { const c = de === "°C" ? v : de === "°F" ? (v - 32) * 5 / 9 : v - 273.15; return +(vers === "°C" ? c : vers === "°F" ? c * 9 / 5 + 32 : c + 273.15).toPrecision(10); }
  return +((v * U[de]) / U[vers]).toPrecision(10);
}
function feuilleConv(cat = "Longueur") {
  const u = Object.keys(UNITES[cat]), opt = (k) => u.map((x, j) => "<option" + (j === k ? " selected" : "") + ">" + esc(x) + "</option>").join("");
  ouvrir('<h2>Conversions</h2><div class="seg onglets">' + Object.keys(UNITES).map((c) => '<button type="button" class="b2' + (c === cat ? " pri" : "") + '" data-l="ccat" data-c="' + esc(c) + '">' + esc(c) + "</button>").join("") + '</div>'
    + '<div class="seg"><input class="champ" id="l-cv" inputmode="decimal" value="1" style="max-width:140px"><select class="champ" id="l-cde">' + opt(cat === "Température" ? 0 : Math.min(2, u.length - 1)) + '</select></div><div class="seg"><span style="padding:8px">=</span><select class="champ" id="l-cvers">' + opt(cat === "Température" ? 1 : Math.min(3, u.length - 1)) + '</select></div><div class="loc-ecran" id="l-cres"></div>' + retour, "feuille");
  majConv();
}
function majConv() { const e = $("#l-cres"); if (!e) return; const cat = document.querySelector("#fen [data-l='ccat'].pri").dataset.c, v = parseFloat($("#l-cv").value.replace(",", ".")); const r = convertir(v, $("#l-cde").value, $("#l-cvers").value, cat); e.textContent = isNaN(r) ? "—" : nombreFr(r) + " " + $("#l-cvers").value; }
LOCAUX.push({ k: "conv", ic: "regle", t: "Conversions", s: "Longueurs, poids, volumes, cuisine, températures…", ouvrir: () => feuilleConv() });

// ======================= TEXTE D'UNE PHOTO (OCR) =======================
function feuilleOcr() {
  ouvrir('<h2>Texte d\'une photo</h2><p class="petit">Lis le texte d\'une photo (document, étiquette, tableau blanc) directement sur ton appareil. La 1re fois, le lecteur se télécharge (quelques Mo), ensuite il marche hors ligne.</p><button type="button" class="b2 pri" data-l="ocrchoisir">📷 Choisir une photo</button><div id="l-ocr"></div>' + retour, "feuille");
}
async function lancerOcr(f) {
  const o = $("#l-ocr"); if (!o) return; o.innerHTML = '<p class="petit">Lecture…</p>';
  try { const F = await import("./fichiers.js"); const url = URL.createObjectURL(f); const t = await F.ocrImage(url, (p) => { const e = $("#l-ocr"); if (e) e.innerHTML = '<p class="petit">' + esc(p) + "</p>"; }); URL.revokeObjectURL(url);
    const e = $("#l-ocr"); if (e) e.innerHTML = t ? '<textarea class="champ" id="l-ocrt" rows="10">' + esc(t) + '</textarea><button type="button" class="b2 pri" data-l="ocrcopie">Copier le texte</button>' : '<p class="petit">Aucun texte trouvé sur cette photo.</p>'; }
  catch { const e = $("#l-ocr"); if (e) e.innerHTML = '<p class="petit">Le lecteur n\'a pas pu se charger (il faut Internet la 1re fois).</p>'; }
}
LOCAUX.push({ k: "ocr", ic: "texte", t: "Texte d'une photo", s: "Recopie le texte d'une image, sur ton appareil", ouvrir: feuilleOcr });

// ======================= RETOUCHE PHOTO =======================
LOCAUX.push({ k: "photo", ic: "palette", t: "Retouche photo", s: "Pivoter, recadrer, lumière, contraste, noir et blanc", ouvrir: () => { fermer(); const i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; i.onchange = async () => { const f = i.files[0]; if (!f) return; const E = await import("./editeur.js"); const u = URL.createObjectURL(f); E.ouvrirEditeur(u, { onAnnuler: () => URL.revokeObjectURL(u) }); }; i.click(); } });

// ======================= MOT DE PASSE =======================
export function motDePasse(n = 16, { maj = true, chiffres = true, symboles = true } = {}) {
  const groupes = ["abcdefghijkmnopqrstuvwxyz", maj ? "ABCDEFGHJKLMNPQRSTUVWXYZ" : "", chiffres ? "23456789" : "", symboles ? "!@#$%&*+-=?_" : ""].filter(Boolean), tous = groupes.join("");
  const c = groupes.map((g) => g[hasard(g.length)]); while (c.length < n) c.push(tous[hasard(tous.length)]);
  for (let i = c.length - 1; i > 0; i--) { const j = hasard(i + 1); [c[i], c[j]] = [c[j], c[i]]; }
  return c.join("");
}
function feuilleMdp() {
  ouvrir('<h2>Mot de passe</h2><p class="petit">Créé sur ton appareil avec un vrai tirage au hasard ; il n\'est ni gardé ni envoyé.</p><div class="loc-ecran" id="l-mdp" style="font-size:22px"></div><label class="petit">Longueur : <b id="l-mdpn">16</b> <input type="range" id="l-mdpl" min="8" max="40" value="16"></label><div class="seg"><label class="chk"><input type="checkbox" id="l-mdpM" checked> Majuscules</label><label class="chk"><input type="checkbox" id="l-mdpC" checked> Chiffres</label><label class="chk"><input type="checkbox" id="l-mdpS" checked> Symboles</label></div><div class="seg"><button type="button" class="b2 pri" data-l="mdp">↻ Nouveau</button><button type="button" class="b2" data-l="mdpcopie">Copier</button></div>' + retour, "feuille");
  majMdp();
}
function majMdp() { const e = $("#l-mdp"); if (!e) return; const n = +$("#l-mdpl").value; $("#l-mdpn").textContent = n; e.textContent = motDePasse(n, { maj: $("#l-mdpM").checked, chiffres: $("#l-mdpC").checked, symboles: $("#l-mdpS").checked }); }
LOCAUX.push({ k: "mdp", ic: "cle", t: "Mot de passe", s: "Un mot de passe solide en un toucher", ouvrir: feuilleMdp });

// ======================= HASARD =======================
function feuilleHasard() {
  ouvrir('<h2>Hasard</h2><div class="loc-ecran" id="l-has">?</div><div class="seg"><button type="button" class="b2 pri" data-l="de" data-n="1">🎲 1 dé</button><button type="button" class="b2" data-l="de" data-n="2">🎲🎲 2 dés</button><button type="button" class="b2" data-l="piece">🪙 Pile ou face</button></div>'
    + '<div class="groupe">Nombre au hasard</div><div class="seg"><input class="champ" id="l-hmin" type="number" value="1" style="max-width:90px"><span style="padding:8px">à</span><input class="champ" id="l-hmax" type="number" value="100" style="max-width:90px"><button type="button" class="b2" data-l="nombre">Tirer</button></div>'
    + '<div class="groupe">Tirage au sort dans une liste</div><textarea class="champ" id="l-hliste" rows="3" placeholder="Un nom par ligne (ou séparés par des virgules)"></textarea><div class="seg"><button type="button" class="b2" data-l="tirage">Tirer un nom</button><button type="button" class="b2" data-l="melanger">Mélanger / faire l\'ordre</button></div>' + retour, "feuille");
}
const afficherHasard = (t) => { const e = $("#l-has"); if (!e) return; e.textContent = "…"; setTimeout(() => { e.textContent = t; }, 250); };
LOCAUX.push({ k: "hasard", ic: "de", t: "Hasard", s: "Dés, pile ou face, nombre, tirage au sort", ouvrir: feuilleHasard });

// ======================= BLOC-NOTES + COMPTEUR =======================
const notes = () => S.g("notes", []);
function feuilleNotes(id = null) {
  const n = id != null ? notes().find((x) => x.id === id) : null;
  if (id != null) return ouvrir('<h2>' + (n ? "Note" : "Nouvelle note") + '</h2><textarea class="champ" id="l-note" rows="12" placeholder="Écris ta note…">' + esc(n ? n.t : "") + '</textarea><p class="petit" id="l-cpt"></p><div class="seg"><button type="button" class="b2 pri" data-l="nsauver" data-id="' + (n ? n.id : 0) + '">Enregistrer</button>' + (n ? '<button type="button" class="b2" data-l="ncopie">Copier</button><button type="button" class="b2" data-l="nsuppr" data-id="' + n.id + '" style="color:var(--er)">🗑</button>' : "") + '<button type="button" class="b2" data-l="notes">← Notes</button></div>', "feuille"), compter();
  ouvrir('<h2>Bloc-notes</h2><p class="petit">Tes notes restent sur cet appareil et ne sont jamais envoyées à une IA.</p><button type="button" class="b2 pri" data-l="nnouv">＋ Nouvelle note</button>' + notes().map((x) => '<button type="button" class="item" data-l="nouvrir" data-id="' + x.id + '"><span class="ic">🗒</span><span><b>' + esc(x.t.split("\n")[0].slice(0, 50) || "(vide)") + "</b><small>" + new Date(x.d).toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) + "</small></span></button>").join("") + retour, "feuille");
}
function compter() { const e = $("#l-note"), c = $("#l-cpt"); if (!e || !c) return; const t = e.value, mots = (t.match(/[\p{L}\p{N}'’-]+/gu) || []).length; c.textContent = mots + " mot" + (mots > 1 ? "s" : "") + " · " + t.length + " caractères · " + Math.max(1, Math.round(mots / 230)) + " min de lecture"; }
LOCAUX.push({ k: "notes", ic: "crayon", t: "Bloc-notes", s: "Notes rapides + compteur de mots", ouvrir: () => feuilleNotes() });

// ======================= INSTALLER L'APPLI =======================
let invite = null; addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); invite = e; });
const installee = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
LOCAUX.push({ k: "installer", ic: "installer", t: "Installer NEXUS", s: "Une icône sur ton écran d'accueil ; le menu Local marche même sans réseau", ouvrir: async () => {
  if (installee()) { ouvrir('<h2>NEXUS est installée</h2><p>Tu l\'utilises déjà comme une appli. Le menu Local fonctionne même sans réseau.</p>' + retour, "feuille"); return; }
  if (invite) { invite.prompt(); try { const r = await invite.userChoice; toast(r.outcome === "accepted" ? "NEXUS est installée 🎉" : "Installation annulée"); } catch {} invite = null; return; }
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  ouvrir('<h2>Installer NEXUS</h2>' + (ios ? "<ol><li>Touche le bouton <b>Partager</b> (carré avec une flèche) en bas de Safari.</li><li>Choisis <b>« Sur l'écran d'accueil »</b>.</li><li>Touche <b>Ajouter</b>.</li></ol>" : "<ol><li>Ouvre le menu du navigateur (⋮ ou ⋯).</li><li>Choisis <b>« Installer l'application »</b> ou <b>« Ajouter à l'écran d'accueil »</b>.</li></ol>") + '<p class="petit">Une fois installée, NEXUS s\'ouvre en plein écran et le menu Local marche même hors connexion.</p>' + retour, "feuille");
} });

// ======================= CLICS ET SAISIES =======================
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-l], [data-calc]"); if (!b || !b.closest("#fen")) return; const d = b.dataset;
  if (d.calc) { const i = $("#l-calc"), k = d.calc; if (k === "C") i.value = ""; else if (k === "⌫") i.value = i.value.slice(0, -1); else if (k === "=") return majCalc(true); else i.value += k === "√" ? "sqrt(" : k; return majCalc(); }
  switch (d.l) {
    case "menu": $("#local").click(); break;
    case "mrapide": ajouterMinuteur(+d.m * 60000, d.m < 60 ? d.m + " min" : "1 h"); break;
    case "majout": ajouterMinuteur(((+$("#l-mh").value || 0) * 3600 + (+$("#l-mm").value || 0) * 60 + (+$("#l-ms").value || 0)) * 1000, $("#l-ml").value.trim()); break;
    case "msuppr": S.s("minuteurs", minuteurs().filter((m) => m.id !== +d.id)); arreterSonnerie(); tic(); break;
    case "chrono": chrono = chrono.t0 ? { t0: 0, cumul: chrono.cumul + Date.now() - chrono.t0 } : { ...chrono, t0: Date.now() }; S.s("chrono", chrono); b.textContent = chrono.t0 ? "⏸ Pause" : "▶ Démarrer"; break;
    case "chrono0": chrono = { t0: 0, cumul: 0 }; S.s("chrono", chrono); feuilleMinuteurs(); break;
    case "ccat": feuilleConv(d.c); break;
    case "ocrchoisir": { const i = document.createElement("input"); i.type = "file"; i.accept = "image/*"; i.onchange = () => i.files[0] && lancerOcr(i.files[0]); i.click(); break; }
    case "ocrcopie": copier($("#l-ocrt").value); break;
    case "mdp": majMdp(); break;
    case "mdpcopie": copier($("#l-mdp").textContent); break;
    case "de": { const n = +d.n, l = Array.from({ length: n }, () => 1 + hasard(6)); afficherHasard(l.map((x) => "⚀⚁⚂⚃⚄⚅"[x - 1]).join(" ") + "  (" + (n > 1 ? l.join(" + ") + " = " + l.reduce((a, x) => a + x, 0) : l[0]) + ")"); break; }
    case "piece": afficherHasard(hasard(2) ? "🪙 Pile" : "🪙 Face"); break;
    case "nombre": { let a = Math.ceil(+$("#l-hmin").value), z = Math.floor(+$("#l-hmax").value); if (!isFinite(a) || !isFinite(z)) return; if (a > z) [a, z] = [z, a]; afficherHasard(String(a + hasard(z - a + 1))); break; }
    case "tirage": case "melanger": { const l = $("#l-hliste").value.split(/[\n,;]+/).map((x) => x.trim()).filter(Boolean); if (!l.length) { toast("Écris au moins un nom."); return; } if (d.l === "tirage") afficherHasard("🎉 " + l[hasard(l.length)]); else { for (let i = l.length - 1; i > 0; i--) { const j = hasard(i + 1); [l[i], l[j]] = [l[j], l[i]]; } afficherHasard(l.map((x, i) => i + 1 + ". " + x).join("  ")); } break; }
    case "notes": feuilleNotes(); break;
    case "nnouv": feuilleNotes(0); break;
    case "nouvrir": feuilleNotes(+d.id); break;
    case "nsauver": { const t = $("#l-note").value; if (!t.trim()) { toast("Note vide."); return; } const id = +d.id || Date.now(); S.s("notes", [{ id, t: t.slice(0, 20000), d: Date.now() }, ...notes().filter((x) => x.id !== id)].slice(0, 200)); toast("Note enregistrée"); feuilleNotes(); break; }
    case "ncopie": copier($("#l-note").value); break;
    case "nsuppr": S.s("notes", notes().filter((x) => x.id !== +d.id)); feuilleNotes(); break;
  }
});
document.addEventListener("input", (e) => {
  const id = e.target.id;
  if (id === "l-calc") majCalc(); else if (id === "l-cv") majConv(); else if (id === "l-note") compter(); else if (/^l-mdp/.test(id)) majMdp();
});
document.addEventListener("change", (e) => { if (/^l-c(de|vers)$/.test(e.target.id)) majConv(); else if (/^l-mdp[MCS]$/.test(e.target.id)) majMdp(); });
document.addEventListener("keydown", (e) => { if (e.target.id === "l-calc" && e.key === "Enter") { e.preventDefault(); majCalc(true); } });
tic();
