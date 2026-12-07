// NEXUS 3.7 — REGISTRE UNIQUE « Mes créations » : tout ce que les métiers produisent avec leurs outils (documents, fichiers,
// tableaux, code, mini-applis, images…), avec versions, métier et outil utilisés. Tout reste sur l'appareil (localStorage).
// Migration douce : les créations du studio (nexus_studio) et les documents (nexus_docs) ne sont ni copiés ni modifiés :
// ils sont lus et montrés dans le même registre, à côté des nouvelles créations.

const CLE = "nexus_creations", MAX = 150, MAX_VERSIONS = 12, MAX_CONTENU = 60000;
const lireJSON = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch { return d; } };

export const TYPES = {
  document: { nom: "Document", ic: "document" }, fichier: { nom: "Fichier", ic: "telecharger" }, tableau: { nom: "Tableau", ic: "graphique" },
  code: { nom: "Code", ic: "code" }, appli: { nom: "Mini-appli", ic: "appli" }, image: { nom: "Image", ic: "image" },
  video: { nom: "Vidéo", ic: "video" }, musique: { nom: "Musique", ic: "casque" },
};
export const nomType = (t) => (TYPES[t] || TYPES.document).nom;

export function lire() { const l = lireJSON(CLE, []); return Array.isArray(l) ? l.filter((x) => x && x.id && Array.isArray(x.versions) && x.versions.length) : []; }
function ecrire(l) {
  let liste = l.slice(0, MAX);
  // Plus assez de place : on allège (anciennes versions d'abord, puis les plus vieilles créations) plutôt que de tout perdre.
  for (let essai = 0; essai < 6; essai++) {
    try { localStorage.setItem(CLE, JSON.stringify(liste)); return true; } catch {}
    if (essai < 3) liste = liste.map((x) => ({ ...x, versions: x.versions.slice(-Math.max(1, 4 - essai)) }));
    else liste = liste.slice(0, Math.max(1, Math.floor(liste.length * 0.7)));
  }
  return false;
}
const nouvelId = () => "cr" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const titreDe = (texte, defaut = "Sans titre") => { const l = String(texte || "").split("\n").map((x) => x.replace(/^#+\s*|[*_`>|]/g, "").trim()).find((x) => x && !/^-{3,}$/.test(x)); return (l || defaut).slice(0, 70); };

/** Ajoute une création. o = { type, titre, contenu, conv, msg, metier, skill, ref, extra } -> la création */
export function ajouter(o = {}) {
  const l = lire(), now = Date.now();
  const v = { t: now, contenu: String(o.contenu || "").slice(0, MAX_CONTENU), ...(o.ref ? { ref: o.ref } : {}) };
  const x = { id: nouvelId(), type: TYPES[o.type] ? o.type : "document", titre: String(o.titre || titreDe(o.contenu)).slice(0, 70), d: now, maj: now,
    conv: o.conv ?? null, msg: o.msg ?? null, metier: o.metier || null, skill: o.skill || null, ...(o.extra ? { extra: o.extra } : {}), versions: [v] };
  l.unshift(x); ecrire(l); return x;
}
/** Nouvelle version d'une création existante (la discussion l'a modifiée). -> la création, ou null */
export function nouvelleVersion(id, contenu, meta = {}) {
  const l = lire(), x = l.find((y) => y.id === id); if (!x) return null;
  const c = String(contenu || "").slice(0, MAX_CONTENU), der = x.versions[x.versions.length - 1];
  if (der && der.contenu === c && !meta.ref) return x;                    // rien n'a changé
  x.versions.push({ t: Date.now(), contenu: c, ...(meta.ref ? { ref: meta.ref } : {}) }); x.versions = x.versions.slice(-MAX_VERSIONS);
  x.maj = Date.now(); if (meta.titre) x.titre = String(meta.titre).slice(0, 70); if (meta.msg != null) x.msg = meta.msg;
  if (meta.metier) x.metier = meta.metier; if (meta.skill) x.skill = meta.skill;
  l.splice(l.indexOf(x), 1); l.unshift(x); ecrire(l); return x;
}
export const versionCourante = (x, n = null) => (x && x.versions ? x.versions[n == null ? x.versions.length - 1 : Math.max(0, Math.min(n, x.versions.length - 1))] : null);
export function supprimer(id) { const l = lire(); const k = l.findIndex((x) => x.id === id); if (k < 0) return false; l.splice(k, 1); ecrire(l); return true; }
export const trouver = (id) => lire().find((x) => x.id === id) || null;
/** Dernière création d'une conversation (pour la mettre à jour quand la discussion continue). */
export const derniereDe = (conv, type = null) => lire().find((x) => x.conv === conv && (!type || x.type === type)) || null;
export const deLaConversation = (conv) => lire().filter((x) => x.conv === conv);

/** Une demande qui MODIFIE la création précédente (« plus court », « ajoute… », « corrige… ») plutôt qu'en créer une autre. */
export function estModification(texte) {
  const n = String(texte || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  return /^(?:et )?(?:ajoute|ajouter|rajoute|enleve|retire|supprime|modifie|change|corrige|raccourcis|rallonge|developpe|reformule|remplace|mets|met|ameliore|refais|adapte|rends|reecris|traduis le|traduis la|simplifie|precise|complete|garde|transforme le|transforme la)\b|^(?:plus|moins) (?:court|long|formel|simple|detaille|chaleureux|professionnel)|\b(?:dans (?:le|la|mon|ma) (?:cv|lettre|document|tableau|planning|fiche|mail|courrier|devis|facture))\b/.test(n);
}

/**
 * Registre complet pour « Mes créations » : nouvelles créations + studio + documents (migration douce, sans copie).
 * -> [{ id, type, titre, d, source: "nexus"|"studio"|"document", metier, skill, nv (nombre de versions), ref, err }] du plus récent au plus ancien
 */
export function registre() {
  const propres = lire().map((x) => ({ id: x.id, type: x.type, titre: x.titre, d: x.maj || x.d, source: "nexus", metier: x.metier, skill: x.skill, nv: x.versions.length, conv: x.conv }));
  const studio = (lireJSON("nexus_studio", []) || []).filter((h) => h && h.id && !h.err).map((h) => ({ id: "studio:" + h.id, type: TYPES[h.type] ? h.type : "image", titre: String(h.prompt || "Création du studio").slice(0, 70), d: h.t || 0, source: "studio", metier: "Directeur artistique", skill: h.via ? String(h.via).replace(/\s*\(ta clé\)/, "") : null, nv: 1, ref: h.id }));
  const docs = (lireJSON("nexus_docs", []) || []).filter((d) => d && d.id).map((d) => ({ id: "doc:" + d.id, type: "document", titre: titreDe(d.texte, "Document sans titre"), d: d.d || 0, source: "document", metier: null, skill: null, nv: 1, ref: d.id }));
  return [...propres, ...studio, ...docs].sort((a, b) => (b.d || 0) - (a.d || 0));
}
/** Recherche et filtre par type ; q est cherché dans le titre, le métier et l'outil. */
export function filtrer(l, q = "", type = "") {
  const n = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const mots = n(q).split(/\s+/).filter(Boolean);
  return l.filter((x) => (!type || x.type === type) && mots.every((m) => n(x.titre + " " + (x.metier || "") + " " + (x.skill || "") + " " + nomType(x.type)).includes(m)));
}
