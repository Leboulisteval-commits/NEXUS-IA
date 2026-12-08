// connexion.js — État de la connexion (en ligne / hors ligne), ligne d'état, enregistrement du
// service worker.
import { majModeLocal } from "./demarrage-ia.js";
import { $, L, st } from "./etat.js";
import { actifs } from "./moteur-ia.js";
import { pbadge } from "./puter.js";

export function upd() {
  pbadge();
  majModeLocal();
  $("#stt").textContent = !navigator.onLine
    ? "Hors ligne — fonctions locales seulement"
    : st.horsLigne
      ? "Mode Local — réponses sans IA"
      : actifs().length
        ? "Prêt"
        : "Prêt · mode limité";
}

// Branchements faits au démarrage (écouteurs, réglages initiaux), dans l'ordre d'origine.
export function brancherConnexion() {
  addEventListener("online", upd);

  addEventListener("offline", upd);

  if ("serviceWorker" in navigator)
    addEventListener("load", () =>
      navigator.serviceWorker.register("./sw.js").catch((e) => L("sw_error", { msg: e.message })),
    );
}
