// relais-annuaire.js — Relais et annuaire des IA : état du relais, pannes mémorisées, mesures de
// réussite, catalogue vérifié, registre partagé, examen discret des IA personnelles.
import { WORKER_URL, MODELES_PERSO } from "./config.js";
import * as JN from "./journal.js";
import {
  definirRelaisAdaptateurs,
  examinerModeles,
  preselectionner,
  equipeDepuisExamen,
  equipeComplete,
  listerModelesPerso,
  raisonEchecExamen,
} from "./nexus-corps.mjs";
import { peut } from "./droits.js";
import { upd } from "./connexion.js";
import { L, S, V, st, toast } from "./etat.js";
import { cfCaps, cfV, enrober, nx, puterOK } from "./moteur-ia.js";
import { limite, pbadge, puterChat } from "./puter.js";

// État du relais : la dernière valeur connue sert tout de suite (démarrage instantané), puis elle est rafraîchie en arrière-plan.
export async function workerFrais() {
  try {
    const a = new AbortController(),
      to = setTimeout(() => a.abort(), 5000);
    const r = await fetch(WORKER_URL, { signal: a.signal });
    clearTimeout(to);
    const j = await r.json();
    if (!j || !j.ok) throw new Error("worker " + ((j && j.error) || r.status));
    const o = { v: +j.v || 1, caps: j.caps || {}, t: Date.now(), app: V };
    S.s("cfi", o);
    return o;
  } catch (e) {
    JN.log("worker_info_erreur", { msg: String((e && e.message) || e).slice(0, 100) });
    return null;
  }
}

export async function workerInfo() {
  const c = S.g("cfi", null);
  if (c && c.v && c.app === V) return c;
  return (await workerFrais()) || { v: 1, caps: {}, t: 0 };
}

// Pannes longues mémorisées entre deux lancements : fournisseur (clé = nom) ou modèle seul (clé = « m: » + identifiant).
function restaurerPannes() {
  const A = nx.annuaire,
    now = Date.now(),
    pn = S.g("pannes", {});
  let menage = false;
  for (const [k, o] of Object.entries(pn || {})) {
    if (!o || o.j <= now || (/gemini/.test(k) && !k.startsWith("m:") && o.k === "quota")) {
      delete pn[k];
      menage = true;
      continue;
    } // v3.2 : quota Gemini = par modèle, plus jamais tout le fournisseur
    if (k.startsWith("m:")) {
      const e = A.entrees.get(k.slice(2));
      if (e) e.panneJusqua = o.j;
    } else A.poserPanneFournisseur(k, { kind: o.k, raison: o.r, dureeMs: o.j - now });
  }
  if (menage) S.s("pannes", pn);
}

// Mesures de chaque IA (réussite, rapidité) : gardées sur l'appareil pour que Nexus choisisse mieux à chaque lancement.
let statsT = 0;

// Catalogue vérifié par le relais (v6) : les modèles retirés par leur fournisseur ne sont plus appelés.
// 3.9.0 : UNE seule mise à jour par mois (au premier lancement du mois, quand les quotas gratuits repartent à zéro) :
// les modèles disparus sont écartés, les nouveaux modèles gratuits (relais v19) sont ajoutés et utilisés tout de suite.
// Entre deux mises à jour, un modèle en panne n'est mis en pause que le temps nécessaire (annuaire-ia.js), jamais tout le mois.
export const moisCatalogue = (d = new Date()) => d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0");

export async function catalogue() {
  if (cfV < 6 || !navigator.onLine) return;
  const c = S.g("cat", null);
  if (c && c.mois === moisCatalogue()) return;
  try {
    const r = await limite(
      fetch(WORKER_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "catalogue" }),
      }),
      12000,
    );
    if (!r.ok) return;
    const j = await r.json();
    if (!j || !j.dispo) return;
    const nouveaux = j.nouveaux && typeof j.nouveaux === "object" ? j.nouveaux : {},
      avant = JSON.stringify((c && c.nouveaux) || {});
    S.s("cat", { t: Date.now(), mois: moisCatalogue(), d: j.dispo, nouveaux });
    if (JSON.stringify(nouveaux) !== avant) configurer(); // nouveaux modèles : ajoutés tout de suite
    const ret = nx.annuaire.appliquerCatalogue(j.dispo);
    JN.log("catalogue", { retires: ret.length, ids: ret.slice(0, 20), nouveaux: (nouveaux.openrouter || []).slice(0, 12) });
  } catch (e) {
    JN.log("catalogue_erreur", { msg: String((e && e.message) || e).slice(0, 80) });
  }
}

// Registre partagé : mesures anonymes envoyées au relais (2 min au plus), mesures de tous reçues en retour
let dernierPartage = 0;

function partagerRegistre() {
  if (!cfCaps || !cfCaps.registre || !navigator.onLine || Date.now() - dernierPartage < 120000) return;
  dernierPartage = Date.now();
  nx.partagerRegistre(WORKER_URL).catch(() => {});
}

export function configurer() {
  try {
    definirRelaisAdaptateurs(cfCaps && cfCaps.persohttp ? WORKER_URL : "");
  } catch {}
  setTimeout(partagerRegistre, 3000);
  setTimeout(() => {
    try {
      navigator.onLine && nx.routeurSens && nx.routeurSens.preparer().catch(() => {});
    } catch {}
  }, 1500); // routeur prêt avant le 1er message
  try {
    const r = nx.configurerNexus({
      workerUrl: WORKER_URL,
      workerVersion: cfV,
      workerCaps: cfCaps,
      puterChat: puterOK ? puterChat : null,
      perso: peut("byok") ? st.perso : [],
      fetchFn: (...x) => fetch(...x),
      nouveaux: (S.g("cat", null) || {}).nouveaux || {},
    });
    L("config", { ajoutes: r.ajoutes.length, refuses: r.refuses.map((x) => x.id) });
  } catch (e) {
    L("config_error", { msg: String((e && e.message) || e) });
  }
  const cat = S.g("cat", null);
  if (cat && cat.d) nx.annuaire.appliquerCatalogue(cat.d);
  restaurerPannes();
  enrober();
  upd();
  pbadge();
}

// Fournisseurs perso ajoutés avant l'examen (ou examinés il y a plus de 7 jours) : nouvel examen discret en arrière-plan.
// Un fournisseur qui ne répond plus du tout (crédit épuisé, clé refusée) est mis en pause, avec la raison dans les réglages.
export async function reexaminerPerso() {
  if (!navigator.onLine) return;
  let change = false;
  for (const p of st.perso) {
    if (!p || p.model !== "*" || p.cat || p.actif === false) continue;
    if (p.examen && Date.now() - p.examen < 7 * 864e5 && Array.isArray(p.ids) && p.v32) continue; // v3.2 : un réexamen pour garder aussi les modèles utiles aux petites tâches // v3 : un fournisseur ajouté avant la v3 est réexaminé une fois (tous ses modèles gardés)
    try {
      const detail = new Map(),
        wu = cfCaps.byok ? WORKER_URL : "";
      let ids = [];
      try {
        ids = await listerModelesPerso({
          url: p.url,
          apiKey: p.apiKey,
          fetchFn: (...x) => fetch(...x),
          workerUrl: wu,
          detail,
        });
      } catch (e) {
        if (e && e.kind === "auth") {
          p.actif = false;
          p.probleme = "Clé refusée par " + p.nom + " : crée une nouvelle clé.";
          p.examen = Date.now();
          change = true;
          continue;
        }
        throw e;
      }
      const tp = MODELES_PERSO.find(
        (m) => m.url && String(m.url).replace(/\/+$/, "") === String(p.url).replace(/\/+$/, ""),
      );
      if (!ids.length && tp && tp.defauts) ids = tp.defauts.slice();
      // 3.5.1 : fournisseur déjà examiné → on ne réexamine QUE ses nouveaux modèles (la liste des modèles ne coûte rien, l'examen si)
      if (p.v32 && Array.isArray(p.choix) && p.choix.length && Array.isArray(p.ids)) {
        const anciens = new Set(p.ids),
          nouveaux = ids.filter((id) => !anciens.has(id));
        p.ids = ids.slice(0, 400);
        p.nbModeles = ids.length;
        p.examen = Date.now();
        change = true;
        if (nouveaux.length) {
          const rn = await examinerModeles({
            url: p.url,
            apiKey: p.apiKey,
            ids: preselectionner(nouveaux.map((id) => detail.get(id) || id)),
            fetchFn: (...x) => fetch(...x),
            workerUrl: wu,
          });
          const plus = equipeDepuisExamen(rn).length
            ? equipeComplete(
                rn,
                nouveaux.map((id) => detail.get(id) || id),
              )
            : [];
          for (const x of plus) if (!p.choix.some((y) => y.id === x.id)) p.choix.push(x);
        }
        JN.log("perso_reexamen", { nom: p.nom, nouveaux: nouveaux.length, retenus: p.choix.length });
        continue;
      }
      const res = await examinerModeles({
        url: p.url,
        apiKey: p.apiKey,
        ids: preselectionner(ids.map((id) => detail.get(id) || id)),
        fetchFn: (...x) => fetch(...x),
        workerUrl: wu,
      });
      const choix = equipeDepuisExamen(res).length
        ? equipeComplete(
            res,
            ids.map((id) => detail.get(id) || id),
          )
        : [];
      p.examen = Date.now();
      change = true;
      JN.log("perso_reexamen", { nom: p.nom, retenus: choix.length });
      if (choix.length) {
        p.choix = choix;
        p.ids = ids.slice(0, 400);
        p.nbModeles = ids.length;
        p.v32 = 1;
        delete p.probleme;
      } else {
        p.actif = false;
        p.probleme = raisonEchecExamen(res, p.nom);
      }
    } catch (e) {
      JN.log("perso_reexamen_erreur", { nom: p.nom, msg: String((e && e.message) || e).slice(0, 120) });
    }
  }
  if (change) {
    S.s("perso", st.perso);
    configurer();
    const pb = st.perso.filter((p) => p.probleme && p.actif === false);
    if (pb.length)
      toast(
        pb.length === 1
          ? pb[0].nom + " mis en pause : " + pb[0].probleme
          : pb.length + " IA personnelles mises en pause (détails dans Réglages → Connexions IA)",
      );
  }
}

// Branchements faits au démarrage (écouteurs, réglages initiaux), dans l'ordre d'origine.
export function brancherRelaisAnnuaire() {
  nx.annuaire.avis = S.g("avisia", {});

  nx.annuaire.surAvis = (a) => S.s("avisia", a);

  nx.annuaire.statsInit = S.g("iastats", {});

  nx.annuaire.surStats = () => {
    clearTimeout(statsT);
    statsT = setTimeout(() => {
      const o = {};
      for (const e of nx.annuaire.entrees.values())
        if (e.st && e.st.n > 0.05)
          o[e.id] = { n: +e.st.n.toFixed(3), ok: +e.st.ok.toFixed(3), lat: e.st.lat || 0 };
      S.s("iastats", o);
      nx.annuaire.statsInit = o;
    }, 1500);
  };

  setInterval(partagerRegistre, 150000);
}
