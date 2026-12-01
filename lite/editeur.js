// NEXUS — éditeur photo sur l'appareil (pivoter, recadrer, lumière, contraste, couleurs, noir et blanc). Aucun envoi.
export function ouvrirEditeur(src, { onValider, onAnnuler } = {}) {
  const im = new Image();
  const fond = document.createElement("div");
  fond.className = "edit"; fond.setAttribute("role", "dialog"); fond.setAttribute("aria-modal", "true"); fond.setAttribute("aria-label", "Retoucher la photo");
  fond.innerHTML = `<div class="edit-b"><canvas aria-label="Aperçu"></canvas>
    <div class="edit-o">
      <div class="edit-l"><button data-e="rg" aria-label="Pivoter à gauche">⟲</button><button data-e="rd" aria-label="Pivoter à droite">⟳</button><button data-e="fh" aria-label="Retourner horizontalement">⇋</button><button data-e="nb" aria-pressed="false">N&amp;B</button>
        <select data-e="fmt" aria-label="Format"><option value="">Format libre</option><option value="1">Carré</option><option value="1.3333">4:3</option><option value="1.7778">16:9</option><option value="0.5625">9:16</option></select></div>
      <label>Lumière <input type="range" data-e="lu" min="50" max="150" value="100"></label>
      <label>Contraste <input type="range" data-e="co" min="50" max="150" value="100"></label>
      <label>Couleurs <input type="range" data-e="sa" min="0" max="200" value="100"></label>
      <label>Taille max <select data-e="tl"><option value="0">Originale</option><option value="2048">2048 px</option><option value="1280">1280 px</option><option value="800">800 px</option></select></label>
      <div class="edit-l"><button data-e="dl" class="pri">Enregistrer la photo</button><button data-e="no">Annuler</button></div>
    </div></div>`;
  document.body.appendChild(fond);
  const cv = fond.querySelector("canvas"), q = (k) => fond.querySelector(`[data-e="${k}"]`);
  const e = { rot: 0, fh: false, nb: false };
  const dessiner = (sortie = false) => {
    if (!im.naturalWidth) return null;
    let w = im.naturalWidth, h = im.naturalHeight; const r = e.rot % 180 !== 0;
    let sx = 0, sy = 0, sw = w, sh = h; const f = +q("fmt").value;
    if (f) { const ratio = r ? 1 / f : f; if (w / h > ratio) { sw = h * ratio; sx = (w - sw) / 2; } else { sh = w / ratio; sy = (h - sh) / 2; } }
    let cw = r ? sh : sw, ch = r ? sw : sh;
    const max = sortie ? +q("tl").value : 900; if (max && Math.max(cw, ch) > max) { const k = max / Math.max(cw, ch); cw *= k; ch *= k; }
    const c = sortie ? document.createElement("canvas") : cv; c.width = Math.round(cw); c.height = Math.round(ch);
    const x = c.getContext("2d");
    x.filter = `brightness(${q("lu").value}%) contrast(${q("co").value}%) saturate(${e.nb ? 0 : q("sa").value}%)`;
    x.translate(c.width / 2, c.height / 2); x.rotate(e.rot * Math.PI / 180); if (e.fh) x.scale(-1, 1);
    const dw = r ? c.height : c.width, dh = r ? c.width : c.height;
    x.drawImage(im, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);
    return c;
  };
  const fermer = () => fond.remove();
  fond.addEventListener("input", () => dessiner());
  fond.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-e]"); if (!b || b.tagName === "SELECT" || b.tagName === "INPUT") { if (ev.target === fond) { fermer(); onAnnuler && onAnnuler(); } return; }
    const k = b.dataset.e;
    if (k === "rg") e.rot = (e.rot + 270) % 360; else if (k === "rd") e.rot = (e.rot + 90) % 360; else if (k === "fh") e.fh = !e.fh;
    else if (k === "nb") { e.nb = !e.nb; b.setAttribute("aria-pressed", String(e.nb)); b.classList.toggle("on", e.nb); }
    else if (k === "no") { fermer(); onAnnuler && onAnnuler(); return; }
    else if (k === "ok" || k === "dl") {
      const c = dessiner(true); const url = c.toDataURL("image/jpeg", 0.9);
      if (k === "dl") { const a = document.createElement("a"); a.href = url; a.download = "nexus-photo.jpg"; document.body.appendChild(a); a.click(); a.remove(); return; }
      fermer(); onValider && onValider(url); return;
    }
    dessiner();
  });
  fond.addEventListener("change", () => dessiner());
  im.onload = () => dessiner(); im.src = src;
  return { fermer };
}
