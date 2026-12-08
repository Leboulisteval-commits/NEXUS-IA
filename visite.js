// visite.js — Visite guidée de la première ouverture.
import { FR } from "./consentement.js";
import { $, S, esc } from "./etat.js";
import { cur0 } from "./sauvegarde-conversations.js";

// ---------- Visite guidée (première ouverture, une seule fois) ----------
const ETAPES_VISITE = [
  [
    "#in",
    "Écris ici, comme tu parlerais à quelqu'un. Nexus comprend la suite de la conversation : « et en plus court ? », « oui, vas-y »…",
  ],
  ["#outils", "Le bouton assistant : choisis qui te répond (Nexus, Prof, Correcteur…) en un geste."],
  ["#att", "Le trombone : joins une photo, un PDF, un fichier Excel, un audio ou une vidéo."],
  ["#mic", "Le micro : dicte ton message au lieu de l'écrire."],
  [
    'header [data-v="hist"]',
    "Tes conversations, tes projets, tes créations et tes documents sont ici. Tout reste sur ton appareil.",
  ],
  ["#modesb", "Les modes : Approfondi, Studio de création, Document, Conversation vocale, Comparer les IA."],
];

// La visite attend qu'aucune fenêtre ne soit ouverte (ex. un assistant partagé à accepter)
export function lancerVisite() {
  if (S.g("visite", 0) || (cur0() && cur0().m.length)) return;
  if (FR && !FR.hidden) {
    setTimeout(lancerVisite, 800);
    return;
  }
  visite(0);
}

export function visite(k = 0) {
  document.querySelectorAll(".visite-cible").forEach((x) => x.classList.remove("visite-cible"));
  let c = $("#visite");
  if (k >= ETAPES_VISITE.length) {
    if (c) c.remove();
    S.s("visite", 1);
    document.removeEventListener("pointerdown", visite.hors, true);
    return;
  }
  const [sel, txt] = ETAPES_VISITE[k],
    cible = document.querySelector(sel);
  if (!cible || !cible.offsetParent) {
    visite(k + 1);
    return;
  }
  cible.classList.add("visite-cible");
  if (!c) {
    c = document.createElement("div");
    c.id = "visite";
    c.setAttribute("role", "dialog");
    c.setAttribute("aria-label", "Visite guidée");
    document.body.appendChild(c);
    visite.hors = (e) => {
      if (!e.target.closest("#visite")) visite(99);
    };
    document.addEventListener("pointerdown", visite.hors, true);
  }
  c.innerHTML =
    '<p aria-live="polite">' +
    esc(txt) +
    '</p><div class="visite-b"><span>' +
    (k + 1) +
    " / " +
    ETAPES_VISITE.length +
    '</span><button type="button" data-vis="fin">Passer</button><button type="button" class="pri" data-vis="' +
    (k + 1) +
    '">' +
    (k + 1 < ETAPES_VISITE.length ? "Suivant" : "C'est parti !") +
    "</button></div>";
  const r = cible.getBoundingClientRect();
  c.style.top = (r.top > innerHeight / 2 ? Math.max(8, r.top - c.offsetHeight - 14) : r.bottom + 14) + "px";
  c.onclick = (e) => {
    const b = e.target.closest("[data-vis]");
    if (b) visite(b.dataset.vis === "fin" ? 99 : +b.dataset.vis);
  };
}
