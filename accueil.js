// accueil.js — Écran d'accueil d'une conversation vide : salutation, quatre façons de commencer,
// pastilles, avatar animé du fond.
import { ic } from "./icones.js";
import { assistantCourant } from "./assistants-ui.js";
import { S, esc, expert } from "./etat.js";
import { installVisible } from "./installation.js";
import { prenomMem } from "./memoire.js";
import { puterOK } from "./moteur-ia.js";
import { cur0 } from "./sauvegarde-conversations.js";

// ---------- Accueil : salutation personnelle + 4 façons de commencer ----------
// Quatre façons de commencer : un début de phrase à compléter (Nexus choisit ensuite la meilleure IA pour ce type de demande)
const INTENTS = [
  ["ecrire", "plume", "Écrire", "Écris "],
  ["coder", "code", "Coder", "Écris un code qui "],
  ["apprendre", "cerveau", "Apprendre", "Explique-moi simplement "],
  ["imaginer", "image", "Imaginer", "Génère une image de "],
];

export const puterVisible = () => !puterOK && !!window.puter && S.g("fr_ok", false);

function pillsHtml() {
  let inst = false;
  try {
    inst = installVisible();
  } catch {}
  return (
    '<div class="pills"><button id="pbadge" class="pbadge" data-a="pcn" type="button" style="display:' +
    (puterVisible() ? "inline-flex" : "none") +
    '">' +
    ic("etincelles", 15) +
    " Débloquer plus d'IA gratuites</button>" +
    (inst
      ? '<button class="pbadge" data-a="instpill" type="button">' +
        ic("installer", 15) +
        " Installer l'appli</button>"
      : "") +
    "</div>"
  );
}

export function welcome() {
  const p = prenomMem(),
    h = new Date().getHours();
  return (
    '<div class="wel"><h1 class="wel-t">' +
    (h >= 5 && h < 18 ? "Bonjour" : "Bonsoir") +
    (p ? " " + esc(p) : "") +
    '</h1><p class="wel-s">Comment puis-je t\'aider ?</p>' +
    '<div class="intents" role="group" aria-label="Commencer par">' +
    INTENTS.map(
      ([k, ico, t, pre]) =>
        '<button type="button" data-pre="' + esc(pre) + '">' + ic(ico, 16) + " " + t + "</button>",
    ).join("") +
    "</div>" +
    (() => {
      /* 3.9.0 : le choix de l'assistant est dans le menu « + » ; sur l'accueil, seulement en mode expert
         ou quand un assistant autre que Nexus est choisi (pour qu'on voie avec qui on parle) */
      const a = assistantCourant();
      if (!expert() && (!a || !a.id || a.id === "general")) return "";
      return (
        '<button type="button" class="as-tete" data-a="asmenu">' +
        (a.ic ? ic(a.ic, 15) + " " : esc(a.e || "") + " ") +
        esc(a.nom) +
        " ▾</button>"
      );
    })() +
    pillsHtml() +
    "</div>"
  );
}

/* 3.9.0 : l'avatar et l'accueil sont centrés ensemble, verticalement, dans la place libre entre l'en-tête et la barre
   d'écriture (avant : collés en haut, grand vide en bas). Décalage commun appliqué par la variable CSS --acc-dec. */
export function centrerAccueil() {
  const r = document.documentElement,
    w = document.querySelector("#msgs > .wel"),
    m = document.getElementById("msgs");
  r.style.setProperty("--acc-dec", "0px");
  if (!w || !m) return;
  const cs = getComputedStyle(m),
    bas = parseFloat(getComputedStyle(m, "::after").height) || 0,
    dispo = m.clientHeight - (parseFloat(cs.paddingTop) || 0) - bas,
    dec = Math.max(0, Math.min(200, Math.round((dispo - w.offsetHeight) / 2)));
  r.style.setProperty("--acc-dec", dec + "px");
}

export function syncAv() {
  const b = document.getElementById("bgav");
  if (!b) return;
  const c = cur0(),
    v = document.querySelector(".v.on"),
    chat = !v || v.id === "v-chat";
  const k = chat ? (!c || !c.m.length ? "home" : "chat") : "off";
  if (b.className !== k) b.className = k;
}

const avw = document.querySelector("#bgav .avw");

let dernierAv = "";

function animAv() {
  if (document.hidden || !avw) return;
  const c = cur0();
  if (c && c.m.length && Math.random() < 0.5) return;
  const k = ["doWave", "doWink", "doSpin", "doHop"].filter((x) => x !== dernierAv)[
    Math.floor(Math.random() * 3)
  ];
  dernierAv = k;
  avw.classList.add(k);
  setTimeout(() => avw.classList.remove(k), 2400);
}

// Branchements faits au démarrage (écouteurs, réglages initiaux), dans l'ordre d'origine.
export function brancherAccueil() {
  addEventListener("resize", () => requestAnimationFrame(centrerAccueil));
  setInterval(animAv, 5200);

  setTimeout(animAv, 1200);
}
