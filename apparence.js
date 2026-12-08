// apparence.js — Apparence : thème (Nexus / Acier / Neutre) et mode clair / sombre / automatique.
import { $, S, expert } from "./etat.js";
import { rset } from "./reglages.js";

// ---- Apparence : thème (Nexus / Acier / Neutre) et mode (clair / sombre / automatique) ----
const THEMES = [
  ["nexus", "Nexus", "linear-gradient(135deg,#8b5cff,#c86bff)"],
  ["acier", "Acier", "linear-gradient(135deg,#2f6fb0,#2a9d8f)"],
  ["neutre", "Neutre", "linear-gradient(135deg,#2b2b2b,#9a9a9a)"],
];

export function appliquerApparence() {
  const th = THEMES.some((x) => x[0] === S.g("theme", "nexus")) ? S.g("theme", "nexus") : "nexus",
    mode = ["light", "dark", "auto"].includes(S.g("mode", "auto")) ? S.g("mode", "auto") : "auto";
  let dark = mode === "dark";
  try {
    if (mode === "auto") dark = matchMedia("(prefers-color-scheme: dark)").matches;
  } catch {}
  const r = document.documentElement;
  r.setAttribute("data-theme", th);
  {
    const t = +S.g("taille", 1);
    r.style.setProperty("--ech", [0.9, 1, 1.12, 1.25].includes(t) ? t : 1);
  }
  r.setAttribute("data-dark", dark ? "1" : "0");
  r.classList.toggle("expert", expert()); // 3.9.0 : simple par défaut, le mode expert fait apparaître les réglages avancés
  const mt = document.querySelector('meta[name="theme-color"]');
  if (mt) {
    const c = getComputedStyle(r).getPropertyValue("--meta").trim();
    if (c) mt.setAttribute("content", c);
  }
  const b = $("#thb");
  if (b) {
    b.title = dark ? "Passer en mode clair" : "Passer en mode sombre";
    b.innerHTML = dark
      ? '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path></svg>'
      : '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"></path></svg>';
  }
}

export function apparenceHtml() {
  const th = S.g("theme", "nexus"),
    mode = S.g("mode", "auto");
  return (
    '<div class="set-sub" style="margin-top:12px">Thème</div><div class="seg">' +
    THEMES.map(
      ([k, n, g]) =>
        '<button class="b2' +
        (th === k ? " pri" : "") +
        '" data-a="theme" data-k="' +
        k +
        '"><span class="dot" style="background:' +
        g +
        '"></span>' +
        n +
        "</button>",
    ).join("") +
    '</div><div class="set-sub">Mode</div><div class="seg">' +
    [
      ["light", "Clair"],
      ["dark", "Sombre"],
      ["auto", "Automatique"],
    ]
      .map(
        ([k, n]) =>
          '<button class="b2' +
          (mode === k ? " pri" : "") +
          '" data-a="modeset" data-k="' +
          k +
          '">' +
          n +
          "</button>",
      )
      .join("") +
    '</div><div class="set-note">« Auto » suit le réglage de ton téléphone. Le bouton en haut à droite change aussi de mode.</div><div class="set-sub">Mode expert</div><div class="seg">' +
    [
      [false, "Non"],
      [true, "Oui"],
    ]
      .map(
        ([k, n]) =>
          '<button class="b2' +
          (expert() === k ? " pri" : "") +
          '" data-a="expertset" data-k="' +
          (k ? 1 : 0) +
          '">' +
          n +
          "</button>",
      )
      .join("") +
    '</div><div class="set-note">Par défaut, Nexus reste simple et choisit tout seul. Le mode expert fait apparaître les modes (Approfondi, Studio, Document, Vocal, Comparer), les réglages du Studio, le choix de l\'assistant sur l\'accueil et, sous chaque réponse, quelle IA a répondu et pourquoi.</div><div class="set-sub">Taille du texte</div><div class="seg">' +
    [
      [0.9, "Petit"],
      [1, "Normal"],
      [1.12, "Grand"],
      [1.25, "Très grand"],
    ]
      .map(
        ([k, n]) =>
          '<button class="b2' +
          (+S.g("taille", 1) === k ? " pri" : "") +
          '" data-a="taille" data-k="' +
          k +
          '" style="font-size:' +
          Math.round(14 * k) +
          'px">' +
          n +
          "</button>",
      )
      .join("") +
    "</div>"
  );
}

// Branchements faits au démarrage (écouteurs, réglages initiaux), dans l'ordre d'origine.
export function brancherApparence() {
  try {
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      if (S.g("mode", "auto") === "auto") appliquerApparence();
    });
  } catch {}

  appliquerApparence();

  $("#thb").addEventListener("click", () => {
    const dark = document.documentElement.getAttribute("data-dark") === "1";
    S.s("mode", dark ? "light" : "dark");
    appliquerApparence();
    if ($("#v-set").classList.contains("on")) rset();
  });
}
