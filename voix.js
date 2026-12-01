// NEXUS — la voix : dictée au micro, lecture à voix haute des réponses, conversation vocale mains libres.
// Écoute : enregistrement sur l'appareil (bruit de fond mesuré en continu, arrêt au silence), puis transcription
// par Whisper (ta clé si elle en propose un, sinon le relais), avec le vocabulaire de la conversation en indice.
// Si aucune transcription n'est possible : reconnaissance vocale du navigateur. Le micro ne sert que quand tu le touches.
// Lecture : la plus belle voix française de l'appareil, phrase par phrase (pas de coupure sur les longs textes).
import { RELAIS } from "./config.js";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ---------------- ÉCOUTER ----------------
/**
 * Enregistre jusqu'à un silence après la parole. -> { blob, duree } ou null si rien n'a été dit.
 * Le bruit de fond est suivi en continu (pièce bruyante, voiture) ; une parole doit durer au moins 0,25 s pour compter.
 */
export async function enregistrer({ signal, onNiveau = null, silenceMs = 1200, maxMs = 120000, attenteMs = 12000, arret = null } = {}) {
  const flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
  const AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), src = ac.createMediaStreamSource(flux), an = ac.createAnalyser();
  an.fftSize = 1024; src.connect(an);
  const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || "";
  const mr = new MediaRecorder(flux, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 32000 }), morceaux = [];
  mr.ondataavailable = (e) => { if (e.data && e.data.size) morceaux.push(e.data); };
  mr.start(250);
  const buf = new Float32Array(an.fftSize), t0 = performance.now();
  let parle = false, debutSon = 0, dernierSon = 0, fond = 0.006, tempsParole = 0, avant = t0;
  const fin = await new Promise((ok) => {
    const tick = () => {
      if (signal && signal.aborted) return ok("annule");
      if (arret && arret.stop) return ok("stop");
      an.getFloatTimeDomainData(buf);
      let s = 0; for (const v of buf) s += v * v;
      const rms = Math.sqrt(s / buf.length), now = performance.now(), dt = now - avant; avant = now;
      const seuil = Math.max(0.012, fond * 2.4);
      if (rms < seuil) fond = fond * 0.97 + rms * 0.03; // le fond suit lentement le bruit ambiant
      onNiveau && onNiveau(Math.min(1, rms / 0.1));
      if (rms > seuil) { if (!debutSon) debutSon = now; dernierSon = now; tempsParole += dt; if (tempsParole > 250) parle = true; }
      else if (debutSon && now - dernierSon > 300 && !parle) { debutSon = 0; tempsParole = 0; } // simple bruit bref
      if (parle && now - dernierSon > silenceMs) return ok("silence");
      if (now - t0 > maxMs) return ok("max");
      if (!parle && now - t0 > attenteMs) return ok("rien");
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  const blob = await new Promise((ok) => { mr.onstop = () => ok(new Blob(morceaux, { type: mr.mimeType || type || "audio/webm" })); try { mr.stop(); } catch { ok(null); } });
  flux.getTracks().forEach((t) => t.stop()); try { ac.close(); } catch {}
  return (fin === "silence" || fin === "max" || (fin === "stop" && parle)) && blob && blob.size > 1500 ? { blob, duree: (performance.now() - t0) / 1000 } : null;
}

const enBase64 = (blob) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = ko; r.readAsDataURL(blob); });
// Phrases que Whisper invente parfois sur un silence ou un bruit : jamais envoyées
const FANTOMES = /^(merci d'avoir regardé( cette vidéo)?|abonnez-vous.*|thanks for watching.*|\.+|…|musique|\[musique\]|\(musique\))\s*[.!]?$/i;
const FANTOMES_PARTOUT = /amara\.org|sous-titr(?:es|age)[^.]{0,40}(?:réalis|par |société|radio-canada|st'? ?\d)|radio-canada|st' 501/i;
export const nettoyer = (t) => { const x = String(t || "").replace(/\s+/g, " ").trim(); return FANTOMES.test(x) || (FANTOMES_PARTOUT.test(x) && x.length < 90) ? "" : x; };

/**
 * Transcrit un enregistrement. nx : le noyau (pour trouver un Whisper sur une clé perso) ; indice : mots de la conversation.
 * -> texte ("" si rien de compris)
 */
export async function transcrire(blob, { nx = null, indice = "", signal = null, langue = "fr" } = {}) {
  // 1. Ta clé (Groq, OpenAI… : souvent très rapide)
  const cands = nx ? nx.registre.candidats("transcription").filter((c) => c.type === "perso" && !nx.enPause(c)) : [];
  for (const c of cands.slice(0, 2)) {
    const p = nx.perso.find((x) => "perso:" + x.nom === c.fournisseur); if (!p) continue;
    const t0 = Date.now();
    try {
      const fd = new FormData(); fd.append("file", blob, "voix." + (/mp4/.test(blob.type) ? "m4a" : /ogg/.test(blob.type) ? "ogg" : "webm")); fd.append("model", c.modele); fd.append("language", langue); fd.append("temperature", "0"); if (indice) fd.append("prompt", indice.slice(0, 400));
      const r = await fetch(p.url.replace(/\/+$/, "") + "/audio/transcriptions", { method: "POST", headers: { Authorization: "Bearer " + p.cle }, body: fd, signal });
      const j = await r.json().catch(() => ({}));
      nx.registre.noter(c.fournisseur, c.modele, { ok: r.ok && !!j.text, ms: Date.now() - t0, fonction: "transcription" });
      if (r.ok && typeof j.text === "string") return nettoyer(j.text);
    } catch (e) { if (signal && signal.aborted) throw e; }
  }
  // 2. Le relais (Whisper large v3 turbo)
  if (!RELAIS) throw new Error("transcription indisponible");
  const r = await fetch(RELAIS, { method: "POST", headers: { "Content-Type": "application/json" }, signal, body: JSON.stringify({ action: "transcription", audio: await enBase64(blob), langue, indice: indice.slice(0, 400) }) });
  const j = await r.json().catch(() => ({}));
  if (r.status === 422) return "";
  if (!r.ok) throw new Error(j.error || "transcription impossible");
  return nettoyer(j.texte);
}

/** Reconnaissance vocale du navigateur (secours) : une phrase. -> texte ("" si rien). */
export function ecouterNavigateur({ signal, lang = "fr-FR", onPartiel = null } = {}) {
  return new Promise((ok, ko) => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return ko(new Error("indisponible"));
    const r = new SR(); let final = "", fini = false;
    r.lang = lang; r.continuous = false; r.interimResults = true; r.maxAlternatives = 1;
    const terminer = (v, err) => { if (fini) return; fini = true; try { r.abort(); } catch {} err ? ko(err) : ok(v); };
    r.onresult = (e) => { let p = ""; for (let k = e.resultIndex; k < e.results.length; k++) { const x = e.results[k]; if (x.isFinal) final += x[0].transcript; else p += x[0].transcript; } onPartiel && onPartiel((final + " " + p).trim()); };
    r.onerror = (e) => { if (e && (e.error === "no-speech" || e.error === "aborted")) terminer(final.trim()); else terminer(null, new Error(e && e.error || "erreur")); };
    r.onend = () => terminer(final.trim());
    if (signal) signal.addEventListener("abort", () => terminer(final.trim()), { once: true });
    try { r.start(); } catch (x) { terminer(null, x); }
  });
}
export const navigateurDispo = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition);
export const microDispo = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);

// ---------------- PARLER ----------------
/** Voix françaises de l'appareil, les plus naturelles d'abord. */
export function voixFrancaises() {
  let l = []; try { l = speechSynthesis.getVoices() || []; } catch {}
  const note = (v) => (/natural|neural|online|premium|enhanced|amélioré|wavenet|studio/i.test(v.name) ? 40 : 0) + (/google/i.test(v.name) ? 15 : 0) + (/amélie|amelie|thomas|audrey|aurélie|denise|henri|vivienne|eloise|remy|rémi/i.test(v.name) ? 10 : 0) + (/fr-FR/i.test(v.lang) ? 5 : 0) + (v.localService ? 0 : 2) - (/compact|eloquence|espeak/i.test(v.name) ? 30 : 0);
  return l.filter((v) => /^fr/i.test(v.lang)).sort((a, b) => note(b) - note(a));
}
/** Texte d'une réponse prêt à être lu : sans Markdown, sans code, sans liens, sans émojis. */
export function pourLire(md) {
  return String(md || "")
    .replace(/```[\s\S]*?```/g, " (voir le code à l'écran) ")
    .replace(/`([^`]+)`/g, "$1").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\[\d{1,2}\]/g, "").replace(/https?:\/\/\S+/g, "")
    .replace(/^\s*\|?[\s:|-]+\|[\s:|-]*$/gm, "").replace(/\|/g, ", ")
    .replace(/^#{1,6}\s*/gm, "").replace(/^\s*[-*+]\s+\[[ xX]\]\s*/gm, "").replace(/^\s*[-*+•]\s+/gm, "").replace(/^\s*>\s?/gm, "")
    .replace(/(\*\*|__|\*|_|~~)(.+?)\1/g, "$2")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "")
    .replace(/\n{2,}/g, ".\n").replace(/[ \t]+/g, " ").replace(/\.\s*\./g, ".").trim();
}
/** Découpe en phrases de 220 caractères au plus (au-delà, certains navigateurs coupent la voix). */
export function phrases(t) {
  const out = [];
  for (const p of String(t).split(/(?<=[.!?…:;])\s+|\n+/)) {
    let x = p.trim(); if (!x) continue;
    while (x.length > 220) { const k = Math.max(x.lastIndexOf(", ", 220), x.lastIndexOf(" ", 200)); out.push(x.slice(0, k > 60 ? k + 1 : 220).trim()); x = x.slice(k > 60 ? k + 1 : 220).trim(); }
    if (x) out.push(x);
  }
  return out;
}
/**
 * Lit des phrases. -> Promise<{ demarre }> (demarre = false : la voix n'a jamais commencé, iPhone sans geste).
 * voix : nom de la voix choisie (sinon la plus naturelle) ; vitesse : 0,7 à 1,5.
 */
export function parler(ph, { voix = "", vitesse = 1, signal = null } = {}) {
  return new Promise((ok) => {
    if (!("speechSynthesis" in window) || !ph.length) return ok({ demarre: true });
    const S = window.speechSynthesis; try { S.cancel(); } catch {}
    let i = 0, fini = false, demarre = false;
    const l = voixFrancaises(), v = (voix && l.find((x) => x.name === voix)) || l[0] || null;
    const finir = () => { if (fini) return; fini = true; clearInterval(veille); clearTimeout(blocage); ok({ demarre }); };
    const blocage = setTimeout(() => { if (!demarre) { try { S.cancel(); } catch {} finir(); } }, 5000);
    const veille = setInterval(() => { try { if (S.paused && !pause) S.resume(); } catch {} }, 1000); // Chrome met parfois la voix en pause tout seul
    let pause = false;
    const suivante = () => {
      if (fini) return; if (i >= ph.length) return finir();
      const u = new SpeechSynthesisUtterance(ph[i++]); u.lang = (v && v.lang) || "fr-FR"; if (v) u.voice = v; u.rate = Math.min(1.5, Math.max(0.7, +vitesse || 1));
      let fait = false; const apres = () => { if (fait) return; fait = true; clearTimeout(garde); suivante(); };
      const garde = setTimeout(apres, 4000 + u.text.length * 120); // garde-fou si « fin » n'arrive jamais
      u.onstart = () => { demarre = true; }; u.onend = apres;
      u.onerror = (e) => { if (e && /not-allowed/.test(e.error || "")) return finir(); if (e && e.error === "interrupted") return; apres(); };
      S.speak(u);
    };
    if (signal) signal.addEventListener("abort", () => { fini = true; try { S.cancel(); } catch {} clearInterval(veille); clearTimeout(blocage); ok({ demarre }); }, { once: true });
    suivante();
  });
}
export const taire = () => { try { speechSynthesis.cancel(); } catch {} };

// ---------------- CONVERSATION VOCALE ----------------
/**
 * o = { ecouter({signal, onNiveau, onPartiel}) -> texte, repondre(texte) -> texte, voix() -> { voix, vitesse }, onFermer() }
 */
export function ouvrirConversation(o) {
  document.getElementById("vocal")?.remove();
  const el = document.createElement("div");
  el.id = "vocal"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Conversation vocale");
  el.innerHTML = '<div class="voc-h"><span>Conversation vocale</span><button type="button" data-v="fermer" aria-label="Terminer">✕</button></div>'
    + '<button type="button" class="voc-orbe" data-v="orbe" aria-label="Interrompre ou reprendre"><img src="avatar.webp" alt=""></button>'
    + '<p class="voc-etat" aria-live="polite">Préparation…</p><p class="voc-txt" aria-live="polite"></p>'
    + '<div class="voc-b"><button type="button" data-v="pause">⏸ Pause</button><button type="button" data-v="fermer" class="fin">Terminer</button></div>'
    + '<p class="voc-note">Parle naturellement : Nexus répond à voix haute puis t\'écoute de nouveau. Touche l\'avatar pour lui couper la parole. Dis « stop » pour finir.</p>';
  document.body.appendChild(el);
  const q = (s) => el.querySelector(s), orbe = q(".voc-orbe");
  let actif = true, pause = false, ctl = null, phase = "", attente = null, tourne = false;
  const etat = (p, t) => { phase = p; el.dataset.phase = p; q(".voc-etat").textContent = t; };
  const texte = (t) => { q(".voc-txt").innerHTML = t; };
  const niveau = (v) => { orbe.style.setProperty("--niv", (1 + v * 0.35).toFixed(3)); };
  async function boucle() { if (tourne) return; tourne = true; try { await tour(); } finally { tourne = false; } }
  async function tour() {
    while (actif) {
      if (pause) { etat("pause", "En pause"); niveau(0); return; }
      ctl = new AbortController(); let dit = "";
      try { etat("ecoute", "Je t'écoute…"); dit = await o.ecouter({ signal: ctl.signal, onNiveau: niveau, onPartiel: (p) => texte("<b>Toi :</b> " + esc(p)), onEtat: (t) => etat("transcription", t) }); niveau(0); }
      catch (x) { if (!actif) return; const refus = /denied|not.?allowed|permission/i.test(String(x && (x.name || x.message))); etat("erreur", refus ? "Micro refusé : autorise-le dans les réglages du navigateur, puis touche l'avatar." : "Le micro ne répond pas. Touche l'avatar pour réessayer."); return; }
      if (!actif) return; if (pause) continue;
      dit = String(dit || "").trim(); if (!dit) continue;
      if (/^(stop|arr[eê]te|termin[eé]|au revoir|fin de la conversation)[.!]?$/i.test(dit)) { fermer(); return; }
      texte("<b>Toi :</b> " + esc(dit)); etat("reflexion", "Nexus réfléchit…");
      let rep = ""; try { rep = await o.repondre(dit); } catch { rep = ""; }
      if (!actif) return;
      if (!rep) { etat("erreur", "Pas de réponse pour le moment. Je réécoute…"); await new Promise((r) => setTimeout(r, 1200)); continue; }
      const ph = phrases(pourLire(rep).slice(0, 4000));
      texte("<b>Nexus :</b> " + esc(ph.join(" ").slice(0, 400)) + (ph.join(" ").length > 400 ? "…" : ""));
      await new Promise((r) => setTimeout(r, 350)); if (!actif) return; // l'iPhone libère le micro avant de parler
      etat("parle", "Nexus parle… (touche l'avatar pour l'interrompre)"); ctl = new AbortController();
      const res = await parler(ph, { ...o.voix(), signal: ctl.signal });
      if (!actif) return;
      if (!res.demarre && !ctl.signal.aborted) { etat("bloque", "Touche l'avatar pour entendre la réponse"); await new Promise((r) => { attente = { ph, r }; }); if (!actif) return; }
      await new Promise((r) => setTimeout(r, 250)); // ne pas s'entendre soi-même
    }
  }
  function fermer() { if (!actif) return; actif = false; if (attente) { const a = attente; attente = null; a.r(); } try { ctl && ctl.abort(); } catch {} taire(); el.remove(); document.removeEventListener("keydown", clavier, true); o.onFermer && o.onFermer(); }
  function clavier(e) { if (e.key === "Escape") { e.stopPropagation(); fermer(); } }
  document.addEventListener("keydown", clavier, true);
  el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-v]"); if (!b) return; const k = b.dataset.v;
    if (k === "fermer") fermer();
    else if (k === "orbe" && phase === "bloque" && attente) { const a = attente; attente = null; etat("parle", "Nexus parle…"); ctl = new AbortController(); parler(a.ph, { ...o.voix(), signal: ctl.signal }).then(() => a.r()); }
    else if (k === "orbe") { if (phase === "parle" || phase === "ecoute") { try { ctl && ctl.abort(); } catch {} } else if (phase === "pause" || phase === "erreur") { pause = false; q('[data-v="pause"]').textContent = "⏸ Pause"; boucle(); } }
    else if (k === "pause") { pause = !pause; b.textContent = pause ? "▶ Reprendre" : "⏸ Pause"; if (pause) { try { ctl && ctl.abort(); } catch {} if (attente) { const x = attente; attente = null; x.r(); } } else if (phase === "pause" || phase === "erreur") boucle(); }
  });
  setTimeout(boucle, 150);
  return { fermer, element: el };
}
