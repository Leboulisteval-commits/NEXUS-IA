// medias-nexus.js — Vidéo et musique créées par Nexus lui-même (3.8.0), sans clé perso : relais v18 → application Modal.
// 1. Niveau choisi selon la demande (ou forcé dans le Studio) : « rapide » (scène simple, musique courte instrumentale)
//    ou « qualite » (scène complexe, réalisme, chanson avec paroles, morceau long). Photo à animer : toujours « qualite »
//    (le modèle rapide ne respecte pas la lumière ni les couleurs d'une image de départ).
// 2. Une IA gratuite traduit et enrichit la demande en anglais (ces modèles comprennent bien mieux l'anglais) ;
//    vidéo rapide de plus de 5 s, ou qualité de plus de 20 s : plans de 5 s créés en même temps puis montés ;
//    musique : description du style + paroles si chanson.
// 3. Le relais rend un numéro (« media_lancer »), puis on redemande l'état (« media_etat ») jusqu'au résultat,
//    et le fichier arrive par « media_fichier ». Le numéro est gardé dans le message : la création reprend après un redémarrage.
// Aucune limite de durée ni de nombre (décision de l'éditeur) ; si le relais en pose une un jour, son message est affiché tel quel.

export const MODELES = {
  video: { rapide: "FastWan 2.2 5B", qualite: "Wan 2.2 14B Lightning" },
  musique: { rapide: "ACE-Step 1.5 XL turbo", qualite: "ACE-Step 1.5 XL" },
};
export const SECONDES_MORCEAU = 5; // une passe du modèle vidéo
export const PLAN_UNIQUE_MAX = 20; // qualité, au-delà : plusieurs plans montés (moins de dérive qu'un seul plan prolongé)
export const GARDE_MS = 8 * 3600e3; // sécurité : on cesse de demander l'état au bout de 8 h

/** Candidat « Nexus » au même format que les clés perso ({p, m, k}). */
export const candidatNexus = (type) => ({
  p: { nom: "Nexus", url: "nexus:medias", nexus: true },
  m: "Nexus " + (type === "video" ? "vidéo" : "musique"),
  k: "Nexus|" + type,
});

/** Le relais sait-il créer vidéo et musique ? (relais v18 avec Modal configuré) */
export const nexusMediaDispo = (cfV, caps) => +cfV >= 18 && !!(caps && caps.medias);

const sansAccents = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

const COMPLEXE =
  /\b(realis|photoreal|cinema|cinemato|film|detaill|plusieurs|personnages|gens|foule|visage|danse|danseu|combat|poursuite|sport|course|mains|dialogue|qualite|haute definition|4k|pro\b|professionnel|publicite|clip)/;
const CHANSON = /\b(chanson|chante|chanteu|paroles|voix|vocal|rap|refrain|couplet|hymne)/;

/** Niveau : celui du Studio s'il est choisi, sinon deviné d'après la demande. */
export function niveauAuto(type, raw, R = {}, avecImage = false) {
  if (type === "video" && avecImage) return "qualite"; // même si « Rapide » est choisi : seule la qualité respecte la photo
  if (R.niveau === "rapide" || R.niveau === "qualite") return R.niveau;
  const s = sansAccents(raw);
  if (type === "video") return avecImage || COMPLEXE.test(s) || s.length > 220 ? "qualite" : "rapide";
  return CHANSON.test(s) || R.paroles || (+R.duree || 0) > 120 ? "qualite" : "rapide";
}

/** Durée et découpage d'une vidéo.
 *  Qualité : un seul plan prolongé jusqu'à 20 s, sinon des plans de 5 s montés.
 *  Rapide : toujours des plans de 5 s montés (le modèle rapide ne sait pas prolonger un plan sans saut d'image). */
export function decoupageVideo(duree, niveau = "qualite") {
  const d = Math.max(1, Math.round(+duree || SECONDES_MORCEAU));
  if (d <= (niveau === "rapide" ? SECONDES_MORCEAU : PLAN_UNIQUE_MAX)) return { plans: 1, secondes: d };
  return { plans: Math.ceil(d / SECONDES_MORCEAU), secondes: SECONDES_MORCEAU };
}

/** Consigne donnée à l'IA gratuite pour préparer la demande (réponse en JSON seulement). */
export function consignePreparation(type, raw, { plans = 1, secondes = 5, avecImage = false } = {}) {
  if (type === "video")
    return (
      "You prepare prompts for an AI video generator. User request (may be in French): «" +
      raw +
      "».\n" +
      (plans > 1
        ? "Split it into exactly " + plans + " consecutive shots of " + secondes + " seconds that tell the story in order, like a film edit; keep the same characters, place and style in every shot."
        : "Write exactly 1 shot of " + secondes + " seconds.") +
      (avecImage
        ? " The first shot starts from the user's photo: describe the motion to add to it, not a new scene. Keep the photo's own colors, lighting and exposure exactly as they are, unless the user explicitly asks to change them (for example brighter, darker, warmer); in that case describe the requested change."
        : "") +
      " Each prompt: one English paragraph (60 to 120 words) with subject, action, setting, camera movement, " +
      (avecImage ? "lighting (as in the photo unless asked otherwise)" : "lighting (natural, balanced exposure)") +
      ", style and mood. Do not add any text, logo or subtitle in the video.\n" +
      'Reply with JSON only: {"plans":[{"prompt":"..."}]}'
    );
  return (
    "You prepare a request for an AI music generator. User request (may be in French): «" +
    raw +
    "».\n" +
    'Reply with JSON only: {"caption":"English description under 400 characters: genre, mood, instruments, tempo, vocal type","paroles":"lyrics or empty","langue":"fr|en|..."}\n' +
    "Rules: if the user gives lyrics, copy them unchanged; if they ask for a song with singing but give no lyrics, write lyrics in the user's language with [Verse], [Chorus] and [Bridge] tags; if it is instrumental (no singing asked), paroles must be empty. langue = language of the lyrics."
  );
}

const lireJson = (t) => {
  const s = String(t || "");
  const a = s.indexOf("{"),
    b = s.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try {
    return JSON.parse(s.slice(a, b + 1));
  } catch {
    return null;
  }
};

/** Lit la réponse de l'IA ; en cas de réponse illisible : la demande telle quelle (jamais de blocage). */
export function lirePreparation(type, texte, raw, { plans = 1, secondes = 5 } = {}) {
  const j = lireJson(texte) || {};
  if (type === "video") {
    const l = (Array.isArray(j.plans) ? j.plans : [])
      .map((p) => String((p && p.prompt) || "").trim())
      .filter((p) => p.length >= 10);
    const out = [];
    for (let i = 0; i < plans; i++) out.push({ prompt: l[i] || l[l.length - 1] || String(raw).trim(), secondes });
    return { plans: out };
  }
  const caption = String(j.caption || "").trim() || String(raw).trim();
  const paroles = String(j.paroles || "").trim();
  const langue = /^[a-z]{2}$/.test(String(j.langue || "")) ? j.langue : paroles ? "fr" : "unknown";
  return { caption: caption.slice(0, 512), paroles, langue };
}

/** Temps estimé (minutes) affiché à l'utilisateur : premier démarrage des modèles compris.
 *  Mesuré (5 s de vidéo) : rapide 2 à 3 min, qualité environ 4 min, dont 2 à 2,5 min de chargement. */
export function minutesEstimees(type, niveau, { plans = 1, secondes = 5, duree = 60 } = {}) {
  if (type === "musique") return niveau === "qualite" ? 3 + Math.ceil(duree / 60) : 2 + Math.ceil(duree / 120);
  const morceaux = Math.ceil(secondes / SECONDES_MORCEAU); // les plans sont créés en même temps
  const montage = plans > 1 ? 1 : 0;
  return niveau === "qualite" ? Math.ceil(2.5 + 1.5 * morceaux) + montage : 3 + montage;
}

/** Photo de départ : réduite (1280 px au plus) et en JPEG, pour un envoi léger. Navigateur seulement. */
export async function photoPourEnvoi(blob) {
  const bmp = await createImageBitmap(blob);
  const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height)),
    cv = document.createElement("canvas");
  cv.width = Math.round(bmp.width * k);
  cv.height = Math.round(bmp.height * k);
  cv.getContext("2d").drawImage(bmp, 0, 0, cv.width, cv.height);
  return cv.toDataURL("image/jpeg", 0.9);
}

const erreur = (msg, extra = {}) => Object.assign(new Error(msg), extra);

const posteur = (workerUrl, fetchFn, signal) => async (corps) => {
  const r = await fetchFn(workerUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corps),
    signal,
  });
  return r;
};

/**
 * Prépare et lance une création. → {id, niveau, plans, minutes, modele}
 * demanderIA(consigne) → texte : IA gratuite pour la préparation (facultative : sans elle, la demande part telle quelle).
 */
export async function lancerNexus({
  type,
  prompt,
  R = {},
  image = null,
  workerUrl,
  demanderIA = null,
  signal = null,
  fetchFn = (...x) => fetch(...x),
  preparerPhoto = photoPourEnvoi,
}) {
  const niveau = niveauAuto(type, prompt, R, !!image);
  const dec = type === "video" ? decoupageVideo(R.duree, niveau) : { plans: 1, secondes: 0 };
  let prep = null;
  if (demanderIA)
    try {
      prep = lirePreparation(type, await demanderIA(consignePreparation(type, prompt, { ...dec, avecImage: !!image })), prompt, dec);
    } catch {}
  if (!prep) prep = lirePreparation(type, "", prompt, dec);
  const duree = type === "musique" ? Math.min(600, Math.max(10, Math.round(+R.duree || 60))) : undefined;
  const corps = { action: "media_lancer", type, niveau, prompt: String(prompt || "").trim() };
  if (type === "video") {
    corps.plans = prep.plans;
    corps.format = R.format === "9:16" || R.format === "3:4" ? "portrait" : "paysage";
    if (image) corps.image = await preparerPhoto(image);
  } else Object.assign(corps, { caption: prep.caption, paroles: R.paroles || prep.paroles, langue: prep.langue, duree });
  const r = await posteur(workerUrl, fetchFn, signal)(corps);
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.id)
    throw erreur(j.error || "service de création indisponible", { status: r.status, kind: j.kind || "erreur" });
  return {
    id: j.id,
    niveau,
    plans: dec.plans,
    modele: MODELES[type][niveau],
    minutes: minutesEstimees(type, niveau, { ...dec, duree }),
  };
}

/**
 * Suit une création lancée (numéro id) jusqu'au fichier. → Blob.
 * Pause entre deux demandes : 5 s les 3 premières minutes, puis 15 s. Coupures réseau tolérées.
 */
export async function suivreNexus({
  id,
  workerUrl,
  signal = null,
  surAttente = null,
  fetchFn = (...x) => fetch(...x),
  attendre = (ms) => new Promise((ok) => setTimeout(ok, ms)),
  maintenant = () => Date.now(),
  depuis = null,
}) {
  const poster = posteur(workerUrl, fetchFn, signal),
    arrete = () => signal && signal.aborted,
    t0 = depuis || maintenant();
  while (!arrete()) {
    if (maintenant() - t0 > GARDE_MS) throw erreur("la création n'a pas abouti, réessaie");
    await attendre(maintenant() - t0 < 180e3 ? 5000 : 15000);
    if (arrete()) break;
    let d = {},
      r;
    try {
      r = await poster({ action: "media_etat", id });
      d = await r.json().catch(() => ({}));
    } catch {
      if (arrete()) break;
      continue; // coupure réseau passagère : on redemandera
    }
    if (d.etat === "fini") {
      const f = await poster({ action: "media_fichier", id });
      if (!f.ok) continue; // fichier pas encore servi : on réessaie au tour suivant
      const blob = await f.blob();
      if (!blob || !blob.size) throw erreur("résultat vide");
      return blob;
    }
    if (d.etat === "erreur") throw erreur(d.error || "la création a échoué");
    if (!r.ok && r.status !== 502 && r.status !== 503) throw erreur(d.error || "suivi impossible", { status: r.status });
    if (surAttente)
      try {
        surAttente();
      } catch {}
  }
  throw erreur("arrêté", { arrete: true, name: "AbortError" });
}
