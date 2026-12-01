// NEXUS — lecture des fichiers joints (PDF, Word, Excel, PowerPoint, OpenDocument) sur l'appareil, en Markdown.
// Les bibliothèques ne sont chargées qu'au premier fichier de ce type, en versions figées.

// ---------- bibliothèques externes (versions figées) ----------
const LIBS = {
  pdfjs:  { url: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', worker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js', global: 'pdfjsLib' },
  mammoth:{ url: 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js', global: 'mammoth' },
  xlsx:   { url: 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', global: 'XLSX' },
  tess:   { url: 'https://cdn.jsdelivr.net/npm/tesseract.js@4.1.1/dist/tesseract.min.js', global: 'Tesseract' },
  jspdf:  { url: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', global: 'jspdf' },
  jszip:  { url: 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js', global: 'JSZip' }
};
const pending = {};

export function loadLib(name) {
  const L = LIBS[name];
  if (!L) return Promise.reject(new Error('Bibliothèque inconnue : ' + name));
  if (globalThis[L.global]) return Promise.resolve(globalThis[L.global]);
  if (pending[name]) return pending[name];
  pending[name] = new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = L.url;
    s.async = true;
    s.onload = () => (globalThis[L.global] ? ok(globalThis[L.global]) : ko(new Error('Bibliothèque ' + name + ' chargée mais inutilisable')));
    s.onerror = () => { pending[name] = null; ko(new Error('Impossible de charger ' + name + ' (connexion ?)')); };
    document.head.appendChild(s);
  });
  return pending[name];
}

const norm = t => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, ' ').replace(/\s+/g, ' ').trim();

// ---------- MARKDOWN : la structure du document (titres, listes, tableaux) est gardée pour que l'IA le comprenne mieux ----------
const celluleMd = (c) => String(c == null ? '' : c).replace(/\s+/g, ' ').replace(/\|/g, '\\|').trim();
export function tableauMd(lignes) {
  const L = (lignes || []).map((r) => r.map(celluleMd)).filter((r) => r.some(Boolean));
  if (!L.length) return '';
  const n = Math.max(...L.map((r) => r.length));
  if (n === 1) return L.map((r) => r[0]).join('\n');            // une seule colonne : ce n'est pas vraiment un tableau
  const ligne = (r) => '| ' + Array.from({ length: n }, (_, i) => r[i] || '').join(' | ') + ' |';
  return [ligne(L[0]), '| ' + Array(n).fill('---').join(' | ') + ' |', ...L.slice(1).map(ligne)].join('\n');
}

// HTML (Word converti par mammoth) -> Markdown
export function htmlVersMd(html) {
  const d = new DOMParser().parseFromString(String(html || ''), 'text/html');
  const out = [];
  const enLigne = (n) => [...n.childNodes].map((c) => {
    if (c.nodeType === 3) return c.textContent.replace(/\s+/g, ' ');
    if (c.nodeType !== 1) return '';
    const tag = c.tagName.toLowerCase();
    if (tag === 'br') return '\n';
    if (tag === 'img' || tag === 'script' || tag === 'style') return '';
    const x = enLigne(c), m = x.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!m[2]) return x;
    if (tag === 'strong' || tag === 'b') return m[1] + '**' + m[2] + '**' + m[3];
    if (tag === 'em' || tag === 'i') return m[1] + '_' + m[2] + '_' + m[3];
    if (tag === 'a') { const h = c.getAttribute('href') || ''; return /^https?:\/\//i.test(h) && h !== m[2] ? m[1] + '[' + m[2] + '](' + h + ')' + m[3] : x; }
    return x;
  }).join('');
  const propre = (t) => t.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim();
  const liste = (l, prof, lignes) => {
    const num = l.tagName === 'OL'; let k = 0;
    for (const li of l.children) {
      if (li.tagName !== 'LI') continue;
      const copie = li.cloneNode(true); copie.querySelectorAll('ul,ol').forEach((x) => x.remove());
      const t = propre(enLigne(copie)).replace(/\n/g, ' ');
      if (t) lignes.push('  '.repeat(prof) + (num ? ++k + '. ' : '- ') + t);
      for (const sous of li.querySelectorAll(':scope > ul, :scope > ol')) liste(sous, prof + 1, lignes);
    }
    return lignes;
  };
  const bloc = (n) => {
    for (const c of n.children) {
      const tag = c.tagName.toLowerCase();
      if (/^h[1-6]$/.test(tag)) { const t = propre(enLigne(c)).replace(/\*\*/g, '').replace(/\n/g, ' '); if (t) out.push('#'.repeat(+tag[1]) + ' ' + t); }
      else if (tag === 'p' || tag === 'pre' || tag === 'blockquote') { const t = propre(enLigne(c)); if (t) out.push(tag === 'blockquote' ? t.replace(/^/gm, '> ') : t); }
      else if (tag === 'ul' || tag === 'ol') { const L = liste(c, 0, []); if (L.length) out.push(L.join('\n')); }
      else if (tag === 'table') { const md = tableauMd([...c.rows].map((r) => [...r.cells].map((td) => propre(enLigne(td))))); if (md) out.push(md); }
      else if (!/^(img|script|style)$/.test(tag)) bloc(c);
    }
  };
  bloc(d.body);
  return out.join('\n\n');
}

// OpenDocument (.odt, .odp) -> Markdown. stylesListes : nom de style de liste -> true si numérotée
function odfVersMd(racine, stylesListes = {}) {
  const out = [];
  const enLigne = (n) => [...n.childNodes].map((c) => {
    if (c.nodeType === 3) return c.textContent;
    if (c.nodeType !== 1) return '';
    const l = c.localName;
    if (l === 's') return ' '.repeat(Math.min(8, +(c.getAttribute('text:c') || 1)));
    if (l === 'tab') return ' ';
    if (l === 'line-break') return '\n';
    if (l === 'note' || l === 'annotation' || l === 'bookmark-ref') return '';
    return enLigne(c);
  }).join('');
  const propre = (t) => t.replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').trim();
  const liste = (l, prof, num, lignes) => {
    const st = l.getAttribute('text:style-name'); if (st && st in stylesListes) num = stylesListes[st];
    let k = 0;
    for (const it of l.children) {
      if (it.localName !== 'list-item' && it.localName !== 'list-header') continue;
      for (const c of it.children) {
        if (c.localName === 'list') liste(c, prof + 1, num, lignes);
        else if (c.localName === 'p' || c.localName === 'h') { const t = propre(enLigne(c)).replace(/\n/g, ' '); if (t) lignes.push('  '.repeat(prof) + (num ? ++k + '. ' : '- ') + t); }
      }
    }
    return lignes;
  };
  const tableau = (t) => {
    const lignes = [];
    const parcours = (n) => { for (const c of n.children) { if (c.localName === 'table-row') lignes.push([...c.children].filter((x) => x.localName === 'table-cell').map((x) => [...x.children].map((y) => propre(enLigne(y))).filter(Boolean).join(' '))); else if (/^table-(header-)?row(s|-group)$/.test(c.localName)) parcours(c); } };
    parcours(t); return tableauMd(lignes);
  };
  const IGNORE = /(decls|^forms|^tracked-changes|^notes|^annotation|-source|^table-of-content|^alphabetical-index|^illustration-index)$/;
  const bloc = (n) => {
    for (const c of n.children) {
      const l = c.localName;
      if (l === 'h') { const t = propre(enLigne(c)).replace(/\n/g, ' '); if (t) out.push('#'.repeat(Math.min(6, Math.max(1, +(c.getAttribute('text:outline-level') || 1)))) + ' ' + t); }
      else if (l === 'p') { const t = propre(enLigne(c)); if (t) out.push(t); }
      else if (l === 'list') { const L = liste(c, 0, false, []); if (L.length) out.push(L.join('\n')); }
      else if (l === 'table') { const md = tableau(c); if (md) out.push(md); }
      else if (!IGNORE.test(l)) bloc(c);
    }
  };
  bloc(racine);
  return out;
}
function stylesDeListes(...docs) {
  const m = {};
  for (const d of docs) if (d) for (const st of d.getElementsByTagName('text:list-style')) { const n = st.getAttribute('style:name'); const premier = [...st.children].find((x) => /^list-level-style-/.test(x.localName)); if (n && premier) m[n] = premier.localName === 'list-level-style-number' && !!(premier.getAttribute('style:num-format') || '1'); }
  return m;
}

// PDF : on reconstruit les lignes, les paragraphes et les titres (plus gros caractères) à partir des positions du texte
function pdfVersMd(pages) {
  const toutes = pages.flat(); if (!toutes.length) return '';
  const tailles = toutes.filter((l) => l.texte.length > 20).map((l) => l.h).sort((a, b) => a - b);
  const corps = tailles.length ? tailles[Math.floor(tailles.length / 2)] : 10;
  const out = [];
  for (const lignes of pages) {
    let prec = null, para = [];
    const vider = () => { if (para.length) out.push(para.join('\n')); para = []; };
    for (const l of lignes) {
      let t = l.texte.replace(/^[•●▪■◦•]\s*/, '- ');
      const r = l.h / corps;
      const titre = r >= 1.15 && t.length < 100 && !/^- /.test(t) && /[A-Za-zÀ-ÿ]/.test(t) && !/[.,;]$/.test(t);
      const ecart = prec ? prec.y - l.y : 0;
      if (titre) { vider(); out.push((r >= 1.6 ? '# ' : r >= 1.3 ? '## ' : '### ') + t); prec = l; continue; }
      if (prec && (ecart > Math.max(l.h, prec.h) * 1.75 || /^(- |\d+[.)] )/.test(t) !== /^(- |\d+[.)] )/.test(para[para.length - 1] || ''))) vider();
      para.push(t); prec = l;
    }
    vider();
  }
  return out.join('\n\n');
}
function lignesPdf(items) {
  const lignes = []; let cur = null;
  for (const it of items) {
    if (!it || typeof it.str !== 'string') continue;
    const tr = it.transform || [1, 0, 0, 1, 0, 0], x = tr[4], y = tr[5], h = Math.abs(tr[3]) || it.height || 10;
    if (!cur || Math.abs(y - cur.y) > h * 0.5) { if (cur) lignes.push(cur); cur = { texte: '', y, h: 0, fin: x }; }
    if (it.str) {
      if (cur.texte && !/\s$/.test(cur.texte) && !/^\s/.test(it.str) && x - cur.fin > h * 0.15) cur.texte += ' ';
      cur.texte += it.str; cur.h = Math.max(cur.h, it.str.trim() ? h : 0); cur.fin = x + (it.width || 0);
    }
    if (it.hasEOL) { lignes.push(cur); cur = null; }
  }
  if (cur) lignes.push(cur);
  return lignes.map((l) => ({ ...l, texte: l.texte.replace(/\s+/g, ' ').trim(), h: l.h || 10 })).filter((l) => l.texte);
}

// ---------- LIRE : PDF, Word, Excel ----------
export async function readDoc(f, onProgress = () => {}) {
  const ext = (f.name.split('.').pop() || '').toLowerCase();
  const buf = await f.arrayBuffer();
  if (ext === 'pdf' || f.type === 'application/pdf') {
    onProgress('Chargement du lecteur PDF…');
    const pdfjs = await loadLib('pdfjs');
    pdfjs.GlobalWorkerOptions.workerSrc = LIBS.pdfjs.worker;
    const doc = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
    const n = Math.min(doc.numPages, 100);
    const pages = []; let taille = 0;
    for (let i = 1; i <= n; i++) {
      onProgress('Lecture de la page ' + i + '/' + n + '…');
      const pg = await doc.getPage(i);
      const tc = await pg.getTextContent();
      const L = lignesPdf(tc.items); pages.push(L);
      taille += L.reduce((a, l) => a + l.texte.length + 1, 0);
      if (taille > 150000) break;
    }
    let out = '';
    try { out = pdfVersMd(pages); } catch { out = pages.map((L) => L.map((l) => l.texte).join('\n')).join('\n\n'); }
    let trunc = doc.numPages > n || taille > 150000;
    if (out.replace(/\s/g, '').length < 40) {
      // PDF scanné : le texte est une image, on le lit par OCR (3 premières pages)
      onProgress('PDF scanné : lecture du texte (OCR)…');
      const tess = await loadLib('tess');
      const pages = Math.min(doc.numPages, 3);
      let t = '';
      for (let i = 1; i <= pages; i++) {
        const pg = await doc.getPage(i);
        const vp = pg.getViewport({ scale: 2 });
        const cv = document.createElement('canvas');
        cv.width = vp.width; cv.height = vp.height;
        await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
        const r = await tess.recognize(cv, 'fra+eng');
        t += (r.data.text || '') + '\n\n';
      }
      out = t;
      trunc = doc.numPages > 3;
    }
    return { text: out.trim(), trunc, src: 'pdf', pages: doc.numPages };
  }
  if (ext === 'docx') {
    onProgress('Lecture du document Word…');
    const mm = await loadLib('mammoth');
    let md = '';
    try {
      const sansImages = mm.images && mm.images.imgElement ? { convertImage: mm.images.imgElement(() => Promise.resolve({ src: '' })) } : {};
      const r = await mm.convertToHtml({ arrayBuffer: buf.slice(0) }, sansImages);
      md = htmlVersMd(r.value || '');
    } catch { md = ''; }
    if (md.replace(/\s/g, '').length < 3) { const r = await mm.extractRawText({ arrayBuffer: buf.slice(0) }); md = (r.value || '').trim(); }
    return { text: md.trim(), trunc: false, src: 'docx' };
  }
  // PowerPoint (.pptx) et OpenDocument (.odt, .odp) : ce sont des archives ZIP de XML, lues sur l'appareil avec JSZip.
  if (['pptx', 'odt', 'odp'].includes(ext)) {
    onProgress(ext === 'pptx' ? 'Lecture de la présentation…' : 'Lecture du document…');
    const JSZip = await loadLib('jszip');
    const zip = await JSZip.loadAsync(buf);
    const xml = (s) => new DOMParser().parseFromString(s, 'application/xml');
    if (ext === 'pptx') {
      const diapos = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]);
      const texteP = (p) => [...p.getElementsByTagName('a:t')].map((x) => x.textContent).join('').replace(/\s+/g, ' ').trim();
      let out = '';
      for (const [i, f] of diapos.entries()) {
        const d = xml(await zip.file(f).async('string'));
        let titre = ''; const lignes = [];
        const forme = (sp) => {
          const ph = sp.getElementsByTagName('p:ph')[0], type = ph ? ph.getAttribute('type') || 'body' : '';
          const paras = [...sp.getElementsByTagName('a:p')].map((p) => { const pPr = p.getElementsByTagName('a:pPr')[0]; return { t: texteP(p), niv: +(pPr && pPr.getAttribute('lvl') || 0), puce: !!(pPr && pPr.getElementsByTagName('a:buChar').length), num: !!(pPr && pPr.getElementsByTagName('a:buAutoNum').length), sans: !!(pPr && pPr.getElementsByTagName('a:buNone').length) }; }).filter((p) => p.t);
          if (!paras.length) return;
          if (/^(title|ctrTitle)$/.test(type) && !titre) { titre = paras.map((p) => p.t).join(' '); return; }
          let k = 0;
          const enListe = (type === 'body' || type === 'obj') || paras.some((p) => p.puce || p.num);
          const bloc = paras.map((p) => (enListe && !p.sans ? '  '.repeat(p.niv) + (p.num ? ++k + '. ' : '- ') : '') + p.t);
          lignes.push(bloc.join('\n'));
        };
        const tableau = (tbl) => lignes.push(tableauMd([...tbl.getElementsByTagName('a:tr')].map((tr) => [...tr.getElementsByTagName('a:tc')].map((tc) => [...tc.getElementsByTagName('a:p')].map(texteP).filter(Boolean).join(' ')))));
        const parcours = (n) => { for (const c of n.children) { if (c.tagName === 'p:sp') forme(c); else if (c.tagName === 'p:graphicFrame') { const t = c.getElementsByTagName('a:tbl')[0]; if (t) tableau(t); } else if (c.tagName === 'p:grpSp') parcours(c); } };
        const arbre = d.getElementsByTagName('p:spTree')[0]; if (arbre) parcours(arbre);
        const notes = zip.file(f.replace('slides/slide', 'notesSlides/notesSlide'));
        const n = notes ? [...xml(await notes.async('string')).getElementsByTagName('a:t')].map((x) => x.textContent.trim()).filter((x) => x && !/^\d+$/.test(x)).join(' ') : '';
        out += '## Diapositive ' + (i + 1) + (titre ? ' : ' + titre : '') + '\n' + lignes.filter(Boolean).join('\n\n') + (n ? '\n\nNotes : ' + n : '') + '\n\n';
      }
      return { text: out.trim(), trunc: false, src: 'pptx', pages: diapos.length };
    }
    const contenu = zip.file('content.xml');
    if (!contenu) throw new Error('document illisible');
    const dc = xml(await contenu.async('string')), fs = zip.file('styles.xml');
    const listes = stylesDeListes(dc, fs ? xml(await fs.async('string')) : null);
    if (ext === 'odp') {
      const pages = [...dc.getElementsByTagName('draw:page')]; let out = '';
      pages.forEach((pg, i) => {
        let titre = '';
        for (const fr of pg.getElementsByTagName('draw:frame')) if (fr.getAttribute('presentation:class') === 'title') { titre = odfVersMd(fr, listes).join(' ').replace(/^#+ /, ''); fr.parentNode.removeChild(fr); break; }
        const corps = odfVersMd(pg, listes).map((b) => (/^(#|- |\d+\. |\|)/.test(b) || b.includes('\n') ? b : '- ' + b));
        out += '## Diapositive ' + (i + 1) + (titre ? ' : ' + titre : '') + '\n' + corps.join('\n') + '\n\n';
      });
      return { text: out.trim(), trunc: false, src: 'odp', pages: pages.length };
    }
    const corps = dc.getElementsByTagName('office:text')[0] || dc.documentElement;
    return { text: odfVersMd(corps, listes).join('\n\n'), trunc: false, src: ext };
  }
  if (['xlsx', 'xls', 'ods'].includes(ext)) {
    onProgress('Lecture du tableur…');
    const X = await loadLib('xlsx');
    const wb = X.read(buf, { type: 'array' });
    let out = '';
    for (const name of wb.SheetNames.slice(0, 3)) {
      const rows = X.utils.sheet_to_csv(wb.Sheets[name]).split('\n');
      out += '## Feuille : ' + name + '\n' + rows.slice(0, 200).join('\n') + (rows.length > 200 ? '\n… (' + (rows.length - 200) + ' lignes de plus)' : '') + '\n\n';
    }
    return { text: out.trim(), trunc: wb.SheetNames.length > 3, src: 'xlsx' };
  }
  throw new Error('Format non pris en charge');
}

/** Lecture du texte d'une image, directement sur le téléphone (0 crédit). */
export async function ocrImage(src, onProgress = () => {}) {
  const tess = await loadLib('tess');
  const r = await tess.recognize(src, 'fra+eng', {
    logger: m => { if (m && m.status) onProgress(m.status + (m.progress ? ' ' + Math.round(m.progress * 100) + '%' : '')); }
  });
  return (r.data.text || '').trim();
}
