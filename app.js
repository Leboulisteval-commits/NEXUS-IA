import { NexusCorpsV12, NexusRate, ajouterMemoire, extraireMemoires, CATALOGUES } from "./nexus-corps.mjs";
import * as JN from "./journal.js";
import { GUIDE_HTML } from "./guide.js";
import { VERSION, WORKER_URL, MODELES_PERSO } from "./config.js";
import { PAGES, ORDRE, ACCUEIL, LEGAL } from "./legal.js";
import { compresser, texteLisible, normaliserReponse, passagesUtiles } from "./compression.js";
import * as IMG from "./stockage.js";
import * as LIVE from "./live.js";
import * as MED from "./medias.js";
import { ASSISTANTS, assistantParId, decoderAssistant, lienAssistant, trouverMention, poignee } from "./assistants.js";
import * as MET from "./metiers.js";
import * as CR from "./creations.js";
import * as EXE from "./execution.js";
import { ic } from "./icones.js";
import { peut, infoOffre, compter, restant, usageDuJour } from "./droits.js";
import * as ACT from "./actions.js";
import * as MA from "./miniapps.js";
import * as TR from "./transfert.js";
import { redresser } from "./fautes.js";
import { listerModelesPerso, appelPersoSimple, choisirModeles, preselectionner, examinerModeles, equipeDepuisExamen, equipeComplete, raisonEchecExamen, modelesParFonction, catalogueSupplementaire, definirRelaisAdaptateurs, genererImagePerso, transcrirePerso, retoucherImagePerso, genererVideoPerso, genererMusiquePerso, voixPerso, comprendreVideoPerso, modeleVideoGoogle } from "./nexus-corps.mjs";
const $=s=>document.querySelector(s),V=VERSION;
const S={g(k,d){try{const v=localStorage.getItem('nexus_'+k);return v===null?d:JSON.parse(v)}catch{return d}},s(k,v){try{localStorage.setItem('nexus_'+k,JSON.stringify(v));return true}catch(e){return false}}};
const st={acc:{},perso:S.g('perso',[]),legal:null,card:null,on:S.g('on',{}),convs:S.g('convs',[]),cur:S.g('cur',null),saved:S.g('saved',[]),horsLigne:S.g('horsligne',false),busy:0,tests:[],sug:null,msg:''};
let pf=null;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/['’]/g,' ').replace(/\s+/g,' ').trim();
const num=s=>parseFloat(String(s).replace(',','.')),fx=x=>+x.toFixed(4);
function toast(m){const e=$('#ts');e.textContent=m;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',2800)}
let dernierL=null;
function L(type,d={}){if((type==='js_rejection'||type==='js_error')&&dernierL&&dernierL.type===type&&dernierL.msg===d.msg&&dernierL.at===(d.at||'')&&Date.now()-dernierL.t<30000)return;dernierL={type,msg:d.msg,at:d.at||'',t:Date.now()};JN.log(type,d)}
addEventListener('error',e=>L('js_error',{msg:e.message,at:(e.filename||'').split('/').pop()+':'+e.lineno}));
addEventListener('unhandledrejection',e=>{const msg=String(e.reason&&e.reason.message||e.reason).slice(0,200);L('js_rejection',{msg});if(/popErrorScope|device.*lost/i.test(msg))JN.log('webgpu_perdu',{msg:msg.slice(0,100)})});
const U={km:['l',1000],m:['l',1],cm:['l',.01],mm:['l',.001],mi:['l',1609.344],miles:['l',1609.344],ft:['l',.3048],pieds:['l',.3048],kg:['m',1],g:['m',.001],lb:['m',.45359237],livres:['m',.45359237],l:['v',1],ml:['v',.001],gal:['v',3.785411784],c:['t'],celsius:['t'],f:['t'],fahrenheit:['t'],kmh:['s',1],mph:['s',1.609344]};
const CITY={paris:'Europe/Paris',londres:'Europe/London',berlin:'Europe/Berlin',madrid:'Europe/Madrid',rome:'Europe/Rome',moscou:'Europe/Moscow',istanbul:'Europe/Istanbul',casablanca:'Africa/Casablanca',alger:'Africa/Algiers',tunis:'Africa/Tunis',dakar:'Africa/Dakar',abidjan:'Africa/Abidjan',lagos:'Africa/Lagos',"le caire":'Africa/Cairo',dubai:'Asia/Dubai',tokyo:'Asia/Tokyo',pekin:'Asia/Shanghai',shanghai:'Asia/Shanghai',seoul:'Asia/Seoul',bangkok:'Asia/Bangkok',delhi:'Asia/Kolkata',sydney:'Australia/Sydney',"new york":'America/New_York',montreal:'America/Toronto',chicago:'America/Chicago',"los angeles":'America/Los_Angeles',"sao paulo":'America/Sao_Paulo',"mexico":'America/Mexico_City'};
const wc=c=>c==null?'conditions inconnues':c===0?'ciel dégagé':c===1?'plutôt dégagé':c===2?'partiellement nuageux':c===3?'couvert':c<50?'brouillard':c<60?'bruine':c<70?'pluie':c<80?'neige':c<85?'averses':c<95?'averses de neige':'orage';
const fd=d=>d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const J=async(u,ms=6000)=>{const a=new AbortController(),t=setTimeout(()=>a.abort(),ms);try{const r=await fetch(u,{signal:a.signal});if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(t)}};
// Devises (taux de la Banque centrale européenne via Frankfurter, gratuit, sans clé)
const DEV={euro:'EUR',euros:'EUR',eur:'EUR','€':'EUR',dollar:'USD',dollars:'USD',usd:'USD','$':'USD',gbp:'GBP','£':'GBP',yen:'JPY',yens:'JPY',jpy:'JPY',chf:'CHF',cad:'CAD',aud:'AUD',cny:'CNY',yuan:'CNY',yuans:'CNY',inr:'INR',roupie:'INR',roupies:'INR',brl:'BRL',real:'BRL',reais:'BRL',mxn:'MXN',sek:'SEK',nok:'NOK',dkk:'DKK',pln:'PLN',zloty:'PLN',zlotys:'PLN',czk:'CZK',huf:'HUF',forint:'HUF',forints:'HUF',ron:'RON',try:'TRY',krw:'KRW',won:'KRW',wons:'KRW',zar:'ZAR',rand:'ZAR',sgd:'SGD',hkd:'HKD',nzd:'NZD',ils:'ILS',shekel:'ILS',shekels:'ILS',thb:'THB',baht:'THB',idr:'IDR',php:'PHP',myr:'MYR',isk:'ISK'};
const devise=s=>{s=String(s||'').trim().replace(/^(?:l |le |la |les |des |en )/,'');if(/^livres? sterling$/.test(s))return'GBP';if(/^francs? suisses?$/.test(s))return'CHF';if(/^dollars? canadiens?$/.test(s))return'CAD';if(/^dollars? australiens?$/.test(s))return'AUD';return DEV[s]||null};
const nbFr=x=>x.toLocaleString('fr-FR',{maximumFractionDigits:2});
async function meteo(ville,demain=false){
  if(!navigator.onLine)return'🌤️ Pas de connexion : je ne peux pas consulter la météo pour le moment.';
  try{const g=await J('https://geocoding-api.open-meteo.com/v1/search?count=1&language=fr&format=json&name='+encodeURIComponent(ville));const p=g&&g.results&&g.results[0];if(!p)return'🌤️ Je ne trouve pas la ville « '+ville+' ». Vérifie l\'orthographe.';
    const d=await J('https://api.open-meteo.com/v1/forecast?latitude='+p.latitude+'&longitude='+p.longitude+'&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m&daily=weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max&forecast_days=2&timezone=auto');const c=d&&d.current,dy=d&&d.daily;if(!c)throw new Error('vide');
    const lieu=p.name+(p.admin1&&p.admin1!==p.name?', '+p.admin1:'')+(p.country?' ('+p.country+')':'');
    const jour=(i,nom)=>dy&&dy.temperature_2m_min&&dy.temperature_2m_min[i]!=null?nom+' : '+(i?wc(dy.weather_code[i])+', ':'')+'de '+Math.round(dy.temperature_2m_min[i])+' à '+Math.round(dy.temperature_2m_max[i])+' °C'+(dy.precipitation_probability_max&&dy.precipitation_probability_max[i]!=null?', risque de pluie '+dy.precipitation_probability_max[i]+' %':'')+'.':'';
    let t='🌤️ **Météo à '+lieu+'** : '+wc(c.weather_code)+', **'+Math.round(c.temperature_2m)+' °C** (ressenti '+Math.round(c.apparent_temperature)+' °C), vent '+Math.round(c.wind_speed_10m)+' km/h, humidité '+Math.round(c.relative_humidity_2m)+' %.';
    const a=jour(0,'Aujourd\'hui'),b=jour(1,'**Demain**');if(a)t+='\n'+a;if(demain&&b)t+='\n'+b;
    return t+'\n\n_Source : Open-Meteo._'}
  catch(e){JN.log('meteo_erreur',{msg:String(e&&e.message||e).slice(0,80)});return'🌤️ Je n\'arrive pas à obtenir la météo pour le moment. Réessaie dans quelques instants.'}}
async function change(x,de,vers){
  if(!navigator.onLine)return'💱 Pas de connexion : je ne peux pas consulter les taux de change pour le moment.';
  if(de===vers)return'💱 **'+nbFr(x)+' '+de+' = '+nbFr(x)+' '+vers+'**';
  try{const d=await J('https://api.frankfurter.app/latest?from='+de+'&to='+vers);const r=d&&d.rates&&d.rates[vers];if(typeof r!=='number')throw new Error('taux absent');
    return'💱 **'+nbFr(x)+' '+de+' = '+nbFr(x*r)+' '+vers+'**\n_Taux de la Banque centrale européenne'+(d.date&&!isNaN(new Date(d.date+'T12:00:00'))?' du '+new Date(d.date+'T12:00:00').toLocaleDateString('fr-FR'):'')+' (Frankfurter). Les banques appliquent souvent un taux un peu moins favorable._'}
  catch(e){JN.log('change_erreur',{msg:String(e&&e.message||e).slice(0,80)});return'💱 Je n\'arrive pas à obtenir ce taux de change pour le moment (devise non prise en charge ou service indisponible).'}}
function joursAvant(nom,mois,jour){const now=new Date(),a=new Date(now.getFullYear(),now.getMonth(),now.getDate());let c=new Date(now.getFullYear(),mois,jour);if(c<a)c=new Date(now.getFullYear()+1,mois,jour);const k=Math.round((c-a)/864e5);return k===0?'🎉 C\'est aujourd\'hui, '+nom+' !':'⏳ Il reste **'+k+' jour'+(k>1?'s':'')+'** avant '+nom+' ('+fd(c)+').'}
async function local(raw){const n=norm(raw),now=new Date();let m;
{const c=n.match(/^combien (?:de |d )(\p{L}+) (?:dans|en|font|fait|ca fait|pour|y a t il dans|il y a dans) (\d+(?:[.,]\d+)?) ?(\p{L}+)\s*\??$/u);if(c&&!/^(jours?|heures?|minutes?|secondes?|semaines?|mois|ans?)$/.test(c[1])){const r=await local(c[2]+' '+c[3]+' en '+c[1]);if(r)return r}}
if(m=n.match(/^(bonjour|salut|hello|coucou|bonsoir|hey|cc)( nexus)?\s*[!.?]*$/))return(now.getHours()<18?'Bonjour':'Bonsoir')+' ! Je suis NEXUS 👋 Pose-moi une question ou écris **aide**.';
if(/^(merci|merci beaucoup|thanks)( nexus)?\s*[!.]*$/.test(n))return'Avec plaisir ! 😊';
if(/^(qui es[- ]tu|tu es qui|presente[- ]toi)\??$/.test(n))return'Je suis **NEXUS**, un assistant qui choisit pour chaque demande la meilleure IA disponible (qualité d\'abord, puis rapidité), et qui sait aussi agir : minuteurs, mails, rendez-vous, mini-applis.';
if(/^(aide|help|commandes|que (sais|peux)[- ]tu faire)\s*\??$/.test(n))return'**Comment marche Nexus** : pour chaque demande, Nexus choisit lui-même la meilleure IA disponible (qualité d\'abord, puis rapidité) et passe à une autre si elle traîne ou tombe en panne.\n**Ce qu\'il sait faire** : questions, explications, rédaction, code, traduction, résumés, analyse de fichiers et de photos (📎), images (`génère une image d\'un chat sur une plage`), pages web et vidéos YouTube (colle l\'adresse), météo, taux de change, minuteurs, mails, SMS, rendez-vous, mini-applis (jeux, quiz, outils), recherche approfondie.\n**Mode hors ligne** (menu ⊕ → Mode hors ligne, automatique sans connexion) : calculs, conversions, heure, dates, dés, mot de passe, minuteurs, sans aucune IA.\nÉcris « que sais-tu de moi » pour voir ce que je retiens.';
if(m=n.match(/^(?:(?:quelle est |donne(?:[- ]moi)? |c est quoi )?la meteo|meteo|quel temps (?:fait[- ]il|il fait|va[- ]t[- ]il faire|fera[- ]t[- ]il)|il fait quel temps)((?: (?:a|au|aux|en|pour|sur|de|dans|du|des|d))? .*)?\s*[?!.]*$/)){
  const TEMPS=/\b(?:aujourd hui|maintenant|actuellement|en ce moment|ce matin|cet apres[- ]midi|ce soir|demain)\b/g;const dem=/\bdemain\b/.test(m[1]||'');
  if(/^\s*pour (?!aller a|aller au|aller en)/.test(m[1]||'')&&!/^\s*pour (?:[a-z-]+ ){0,2}(?:a|au|en|sur) /.test(m[1]||''))return null;
  let v=String(m[1]||'').replace(TEMPS,' ').replace(/[?!.]/g,' ').replace(/\s+/g,' ').trim().replace(/^(?:a|au|aux|en|pour|sur|de|dans|du|des|d)\s+/,'').trim();
  if(!v){const k=(nx.memoires||[]).find(x=>/habite|vis /i.test(x.texte||''));const mv=k&&String(k.texte).match(/(?:habite|vis)\s+(?:à|a|au|en|aux|dans)\s+([^.,;!?]+)/i);if(mv)v=mv[1].trim()}
  if(!v)return'🌤️ Pour quelle ville ? Écris par exemple « météo Lyon ».';
  if(v.split(' ').length<=4&&!/\b(?:semaine|mois|annee|week[- ]end|pour|cuisson|jours?)\b/.test(v))return await meteo(v,dem)}
if(m=n.match(/^(?:convertis(?:[- ]moi)?|convertir|combien (?:font|fait|vaut|valent))?\s*(\d+(?:[.,]\d+)?)\s*(euros?|eur|€|dollars?(?: canadiens?| australiens?)?|usd|\$|livres? sterling|gbp|£|yens?|jpy|francs? suisses?|chf|[a-z]{3}|yuans?|roupies?|wons?|forints?|zlotys?|shekels?|baht|rand|reais|real)\s+(?:en|to|vers|=)\s+(?:l |le |la |les |des )?(euros?|eur|€|dollars?(?: canadiens?| australiens?)?|usd|\$|livres? sterling|gbp|£|yens?|jpy|francs? suisses?|chf|[a-z]{3}|yuans?|roupies?|wons?|forints?|zlotys?|shekels?|baht|rand|reais|real)\s*\??$/)){const de=devise(m[2]),vers=devise(m[3]);if(de&&vers)return await change(num(m[1]),de,vers)}
if(m=raw.trim().match(/^compte(?:r)? (?:les )?mots\s*:?\s*([\s\S]+)$/i)){const t=m[1].trim(),mots=(t.match(/[^\s]+/g)||[]).length;return'📝 **'+mots+' mot'+(mots>1?'s':'')+'**, '+t.length+' caractères ('+t.replace(/\s/g,'').length+' sans les espaces).'}
if(/^combien (?:de jours |de temps )?(?:reste[- ]t[- ]il |il reste |jusqu )?(?:avant|a|jusqu a) noel\s*\??$/.test(n)||/^(?:dans )?combien de jours (?:avant |jusqu a )?noel\s*\??$/.test(n))return joursAvant('Noël',11,25);
if(/^combien (?:de jours |de temps )?(?:reste[- ]t[- ]il |il reste )?(?:avant|jusqu a) (?:le )?(?:nouvel an|jour de l an|1er janvier)\s*\??$/.test(n))return joursAvant('le Nouvel An',0,1);
if(/^(quel(?:le)? heure (?:est[- ]il|il est|c est|qu il est)|il est quel(?:le)? heure|t as l heure|tu as l heure|l heure)\??$/.test(n))return'Il est **'+now.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})+'** ('+fd(now)+').';
if(m=n.match(/^(?:quelle heure est[- ]il|il est quelle heure) (?:a|au|en) (.+?)\??$/)){const z=CITY[m[1].trim()];if(z)return'À **'+m[1].trim().replace(/(^|[\s-])(\p{L})/gu,(x,a,b)=>a+b.toUpperCase())+'** il est **'+now.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',timeZone:z})+'**.'}
if(/^(quel jour (sommes|est)[- ]nous|on est quel jour|on est le combien|quelle est la date( d aujourd hui)?|c est quoi la date( d aujourd hui)?|la date( d aujourd hui)?|date d aujourd hui|quelle date sommes[- ]nous|quelle date on est|on est quelle date|quel jour on est|quel jour sommes[- ]nous aujourd hui)\??$/.test(n))return'Nous sommes le **'+fd(now)+'**.';
if(m=n.match(/^dans (\d+) (jours?|semaines?|mois|ans?)\??$/)){const d=new Date(),k=+m[1];/^jour/.test(m[2])?d.setDate(d.getDate()+k):/^sem/.test(m[2])?d.setDate(d.getDate()+7*k):m[2]==='mois'?d.setMonth(d.getMonth()+k):d.setFullYear(d.getFullYear()+k);return'📅 Dans '+m[1]+' '+m[2]+', nous serons le **'+fd(d)+'**.'}
if(m=n.match(/^(?:(?:lance|mets|demarre|programme|regle|met)(?:[- ]moi)? )?(?:un |une )?(?:minuteur|minuterie|timer|compte a rebours)(?: de| pour| dans)? ?(.*)$/)||(m=n.match(/^(?:rappelle|previens|alerte|reveille)[- ]moi dans (.+)$/))){const r=minuteur(m[1]||'',raw);if(r)return r}
// Minuteur demandé avec une faute ou autrement (« mais un minuteur de 10 s », « tu peux me mettre un timer de 5 min stp », « rapelle moi dans 10 min »),
// mais jamais pour une phrase qui parle d'un minuteur existant (« mon minuteur sonne mal », « j'ai acheté un minuteur de 10 min »)
{const k=n.match(/^(.*?)\b(?:minuteurs?|minuterie|minutteur|minuteru|minutur|minuter|minutreur|timer|timeur|compte a rebours?|decompte)\b(.*)$/),r2=!k&&n.match(/^(?:.*?\b)?(?:rap+el+e?s?|rapel|previens|prevenir|alerte|reveil+e?|sonne)[- ]?moi (?:dans|d ici) (.+)$/);
 const av=k?k[1]:'',arg=k?k[2]:r2?r2[1]:'';
 if((k||r2)&&!/\b(mon|ma|ton|ta|son|sa|notre|votre|leur|le|la|ce|cet|cette|du)\s*$/.test(av)&&!/\b(achete|acheter|achat|offert|offrir|casse|marche|fonctionne|explique|comment|pourquoi|quel|quelle|c est quoi|qu est ce|j ai|il y a|c etait|avais)\b/.test(av)&&!(/\?\s*$/.test(n)&&!/\b(peux|pourrais|veux)[- ]?tu\b|\btu (?:peux|pourrais)\b/.test(n))){const a2=arg.replace(/^\s*(?:de|d|pour|dans|sur|a|en)\s+/,'').replace(/\s*(?:stp|svp|s il te plait|s il vous plait|merci|please)\s*[.!]*$/,'');if(dureeTexte(a2)){const r=minuteur(a2,raw);if(r)return r}}}
if(/^(pile ou face|lance une piece)\??$/.test(n))return'🪙 **'+(Math.random()<.5?'Pile':'Face')+'** !';
if(m=n.match(/^(?:lance|jette|roule) (?:un )?des? ?(?:a )?(\d+)? ?(?:faces)?\??$/)){const f=Math.max(2,+m[1]||6);return'🎲 Dé à '+f+' faces : **'+(1+Math.floor(Math.random()*f))+'**'}
if(m=n.match(/^(?:genere|cree|creer|donne)(?:[- ]moi)? un (?:mot de passe|mdp)(?: de (\d+) caracteres)?\??$/)){const L2=Math.min(64,Math.max(8,+m[1]||16)),cs='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%&*';let p='';for(const v of crypto.getRandomValues(new Uint32Array(L2)))p+=cs[v%cs.length];return'🔐 Mot de passe :\n\n`'+p+'`'}
if(m=n.match(/^(\d+(?:[.,]\d+)?)\s*%\s*de\s*(\d+(?:[.,]\d+)?)\??$/))return'**'+m[1]+' % de '+m[2]+' = '+fx(num(m[1])*num(m[2])/100)+'**';
if(/^[\d\s+\-*/().,^%x×÷]+$/.test(n)&&/\d/.test(n)&&/[+\-*/^x×÷]/.test(n)&&!/^\d{4}-\d{2}-\d{2}$/.test(n)&&!/^\d{1,2}\s*[/.-]\s*\d{1,2}\s*[/.-]\s*\d{2,4}$/.test(n.trim())&&!/^0\d[\d\s.-]{6,}$/.test(n.trim())){const e=n.replace(/,/g,'.').replace(/[x×]/g,'*').replace(/÷/g,'/').replace(/\^/g,'**').replace(/%/g,'/100');if(/^[\d\s+\-*/().]+$/.test(e))try{const v=Function('"use strict";return('+e+')')();if(typeof v==='number'&&isFinite(v))return'**'+raw.trim()+' = '+fx(v)+'**'}catch{}}
if(m=n.replace(/km\/h/g,'kmh').replace(/^(?:convertis(?:[- ]moi)?|convertir|combien (?:font|fait))\s+/,'').replace(/\s*°\s*/g,' ').replace(/\bdegres?\s+/g,'').replace(/\s+/g,' ').trim().match(/^(-?\d+(?:[.,]\d+)?)\s*([a-z]+)\s+(?:en|to|vers)\s+([a-z]+)\s*\??$/)){const A=U[m[2]],B=U[m[3]],x=num(m[1]);if(A&&B&&A[0]===B[0]){let r;if(A[0]==='t'){const f=/^f/.test(m[2]),g=/^f/.test(m[3]);r=f===g?x:f?(x-32)*5/9:x*9/5+32}else r=x*A[1]/B[1];const lu=u=>A[0]==='t'?(/^f/.test(u)?'°F':'°C'):u;return(A[0]==='t'?'🌡️ **':'📏 **')+String(x).replace('.',',')+' '+lu(m[2])+' = '+String(fx(r)).replace('.',',')+' '+lu(m[3])+'**'}}
return null}
function wait(m,tok){const k=tok&&TACHES.has(tok)?tok:tacheAffichee(),t=k&&TACHES.get(k);if(!t)return;t.msg=m;if(t.flux||t.c!==st.cur)return;const e=document.getElementById('typ');if(e)e.textContent=m}
// ---------- Affichage en direct (streaming) : seule la bulle en cours est redessinée, au rythme de l'écran ----------
let fluxRaf=0;
const presDuBas=el=>el.scrollHeight-el.scrollTop-el.clientHeight<160;
function fluxPeindre(){fluxRaf=0;const e=document.getElementById('typ');if(!e||!st.flux)return;const box=$('#msgs'),colle=presDuBas(box);e.classList.add('flux');e.innerHTML=md(st.flux)+'<span class="caret" aria-hidden="true"></span>';if(colle)box.scrollTop=box.scrollHeight}
const fluxRecevoir=tok=>t=>{if(!vivant(tok))return;const x=TACHES.get(tok);x.flux=t;if(x.c===st.cur&&!fluxRaf)fluxRaf=requestAnimationFrame(fluxPeindre)};
// ---------- Accueil : salutation personnelle + 4 façons de commencer ----------
// Quatre façons de commencer : un début de phrase à compléter (Nexus choisit ensuite la meilleure IA pour ce type de demande)
const INTENTS=[['ecrire','plume','Écrire','Écris '],['coder','code','Coder','Écris un code qui '],['apprendre','cerveau','Apprendre','Explique-moi simplement '],['imaginer','image','Imaginer','Génère une image de ']];
const puterVisible=()=>!puterOK&&!!window.puter&&S.g('fr_ok',false);
function pillsHtml(){let inst=false;try{inst=installVisible()}catch{}return'<div class="pills"><button id="pbadge" class="pbadge" data-a="pcn" type="button" style="display:'+(puterVisible()?'inline-flex':'none')+'">'+ic('etincelles',15)+' Débloquer plus d\'IA gratuites</button>'+(inst?'<button class="pbadge" data-a="instpill" type="button">'+ic('installer',15)+' Installer l\'appli</button>':'')+'</div>'}
function welcome(){const p=prenomMem(),h=new Date().getHours();
  return'<div class="wel"><h1 class="wel-t">'+(h>=5&&h<18?'Bonjour':'Bonsoir')+(p?' '+esc(p):'')+'</h1><p class="wel-s">Comment puis-je t\'aider ?</p>'+'<div class="intents" role="group" aria-label="Commencer par">'+INTENTS.map(([k,ico,t,pre])=>'<button type="button" data-pre="'+esc(pre)+'">'+ic(ico,16)+' '+t+'</button>').join('')+'</div>'+(()=>{const a=assistantCourant();return'<button type="button" class="as-tete" data-a="asmenu">'+(a.ic?ic(a.ic,15)+' ':esc(a.e||'')+' ')+esc(a.nom)+' ▾</button>'})()+pillsHtml()+'</div>'}
function syncAv(){const b=document.getElementById('bgav');if(!b)return;const c=cur0(),v=document.querySelector('.v.on'),chat=!v||v.id==='v-chat';const k=chat?((!c||!c.m.length)?'home':'chat'):'off';if(b.className!==k)b.className=k}
const avw=document.querySelector('#bgav .avw');let dernierAv='';
function animAv(){if(document.hidden||!avw)return;const c=cur0();if(c&&c.m.length&&Math.random()<.5)return;const k=['doWave','doWink','doSpin','doHop'].filter(x=>x!==dernierAv)[Math.floor(Math.random()*3)];dernierAv=k;avw.classList.add(k);setTimeout(()=>avw.classList.remove(k),2400)}
setInterval(animAv,5200);setTimeout(animAv,1200);
let TL=null;
const TP=import('./nexus-tools.js').then(m=>{TL=m;return m}).catch(e=>{L('tools_error',{msg:String(e&&e.message||e).slice(0,160)});return null});
const needTools=async()=>{const m=TL||await TP;if(!m)throw new Error('Module outils indisponible');return m};
const g=id=>document.getElementById(id);
// PLUSIEURS TÂCHES EN MÊME TEMPS : chaque demande a un numéro et appartient à UNE conversation. Pendant qu'une conversation
// travaille, on peut en ouvrir une autre et y écrire. « Stop » n'arrête que la tâche de la conversation affichée.
const TACHES=new Map(); // numéro -> { c: id de la conversation, msg, flux, mention, t0 }
const MAX_TACHES=4;
const tacheAffichee=()=>{for(const [k,t] of TACHES)if(t.c===st.cur)return k;return 0};
const vivant=tok=>TACHES.has(tok)&&!TACHES.get(tok).stop;
let MENTION_ATTENTE=null; // « @prof » lu avant que la tâche ne démarre
function demarrerTache(c,msg){const tok=st.req=(st.req||0)+1;TACHES.set(tok,{c:c.id,msg:msg||'Nexus réfléchit...',flux:'',mention:MENTION_ATTENTE,t0:Date.now()});MENTION_ATTENTE=null;try{rhistSiVisible()}catch{}return tok}
function finirTache(tok){const t=TACHES.get(tok);if(!t)return;TACHES.delete(tok);try{rhistSiVisible()}catch{}
  // terminée dans une autre conversation que celle affichée : on le signale (toast + point dans l'historique)
  if(t.c!==st.cur){const c=st.convs.find(x=>x.id===t.c);if(c&&!t.stop){c.nonLu=1;save();toast('Réponse prête dans « '+String(c.t||'une conversation').slice(0,40)+' »');notifier('Nexus a terminé',String(c.t||'').slice(0,60))}}}
// st.busy / st.msg / st.flux : ceux de la conversation AFFICHÉE (l'interface ne bloque que celle-là)
Object.defineProperty(st,'busy',{configurable:true,get(){return tacheAffichee()?1:0},set(v){if(!v){const k=tacheAffichee();if(k)TACHES.delete(k)}}});
Object.defineProperty(st,'msg',{configurable:true,get(){const k=tacheAffichee();return k?TACHES.get(k).msg:''},set(v){const k=tacheAffichee();if(k)TACHES.get(k).msg=v}});
Object.defineProperty(st,'flux',{configurable:true,get(){const k=tacheAffichee();return k?TACHES.get(k).flux:''},set(v){const k=tacheAffichee();if(k)TACHES.get(k).flux=v}});
Object.defineProperty(st,'mention',{configurable:true,get(){const k=tacheAffichee();return k?TACHES.get(k).mention:null},set(v){const k=tacheAffichee();if(k)TACHES.get(k).mention=v;else MENTION_ATTENTE=v}});
function arreter(){const k=tacheAffichee();const partiel=k?TACHES.get(k).flux:'';if(k){TACHES.get(k).stop=1;TACHES.delete(k);try{rhistSiVisible()}catch{}}const b=$('#sb');if(b)b.innerHTML=IC_SEND;updSb();const c=cur0();if(c&&c.m.length&&c.m[c.m.length-1].r==='user')say(c,partiel?{p:'nexus',c:partiel+'\n\n_⏹️ Réponse arrêtée._'}:{p:'local',err:1,c:'⏹️ Réponse arrêtée.'});else render();JN.log('arret_demande',{})}
async function runOcr(){if(!pf||pf.kind!=='image'||st.busy)return;st.card=null;const tok=demarrerTache(cur(),'Lecture du texte de l\'image (sur le téléphone, gratuit)…');updSb();render();let again=false;try{const T=await needTools();const txt=await T.ocrImage(pf.file||pf.img,p=>wait('Lecture du texte… '+p));if(!txt||txt.length<3){toast('Aucun texte détecté dans l\'image');return}pf={name:pf.name+' (texte lu)',size:txt.length,kind:'text',text:txt.slice(0,20000),trunc:txt.length>20000,src:'ocr'};chip();again=true}catch(e){L('ocr_error',{msg:String(e&&e.message||e).slice(0,120)});toast('Lecture impossible : '+(e&&e.message||'erreur'))}finally{finirTache(tok);updSb();render()}if(again&&vivant(tok))await proposeCard()}
async function showDl(i){const c=cur0(),m=c&&c.m[i];if(!m)return;let T;try{T=await needTools()}catch(e){toast(e.message);return}st.dlm=m;g('dlbox').innerHTML='<div class="set-title" style="margin-bottom:8px">Télécharger la réponse</div>'+T.exportFormats(m.c).map(f=>'<button class="b2" data-fmt="'+f.fmt+'">'+esc(f.label)+'</button>').join('')+'<button class="b2" data-fmt="">Fermer</button>';g('dlmenu').style.display='flex'}
async function exportMsg(fmt){toast('Création du fichier…');try{const T=await needTools();
  if(fmt==='convjson'){const c=st.dlm.conv,d={app:'NEXUS AI',version:V,titre:c.t||'Conversation',exporte:new Date().toISOString(),messages:c.m.map(m=>({role:m.r==='user'?'utilisateur':'nexus',texte:m.c,...(m.ia?{ia:(nomIA(m.ia)||{}).modele||m.ia}:{}),...(m.src&&m.src.length?{sources:m.src}:{})}))};
    const res=await T.saveBlob(new Blob([JSON.stringify(d,null,2)],{type:'application/json'}),(String(c.t||'conversation').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').slice(0,30)||'conversation')+'.json');toast(res==='cancel'?'Annulé':'Fichier prêt');return}
  const r=await T.makeFile(fmt,st.dlm.c,(cur0()&&cur0().t)||'nexus'),res=await T.saveBlob(r.blob,r.name);toast(res==='cancel'?'Annulé':'Fichier prêt : '+r.name)}catch(e){L('export_error',{msg:String(e&&e.message||e).slice(0,120)});toast('Création impossible : '+(e&&e.message||'erreur'))}}
const cur0=()=>st.convs.find(c=>c.id===st.cur);
// Titre de conversation : la question sans formule de politesse, coupée proprement à un mot entier.
function titreAuto(t){let x=String(t).replace(/\s+/g,' ').trim().replace(/^(?:(?:bonjour|salut|coucou|hello|bonsoir|hey)(?: nexus)?[ ,!.]*)+/i,'').replace(/^(?:(?:est-ce que |stp |svp |s'il te pla[iî]t |peux-tu |tu peux |pourrais-tu |j'aimerais (?:que tu )?|je voudrais (?:que tu )?))+/i,'').replace(/[?!.]+$/,'').trim()||String(t).trim();x=x[0].toUpperCase()+x.slice(1);if(x.length<=42)return x;const c=x.slice(0,42),k=c.lastIndexOf(' ');return(k>20?c.slice(0,k):c)+'…'}
// Paires question / réponse d'une conversation (pour rendre à Nexus le contexte d'une conversation rouverte)
function paires(c){const out=[];if(!c)return out;for(let i=0;i<c.m.length;i++){const m=c.m[i];if(m.r!=='user')continue;const a=c.m[i+1];if(a&&a.r==='ai'&&!a.err&&!a.img)out.push({q:m.c+(m.file&&m.file.name?' ['+({image:'photo',video:'vidéo',audio:'audio'}[m.file.kind]||'fichier')+' jointe par l\'utilisateur et lue par Nexus : '+m.file.name+']':''),a:a.c})}return out}
const idsImages=c=>(c.m||[]).flatMap(m=>[m.imgId,m.mediaId,m.file&&m.file.fullId,m.file&&m.file.videoId,...Object.values(m.exe||{}).flatMap(v=>v.ids||[])]).filter(Boolean);
const persistable=c=>({...c,m:c.m.map(m=>{let o=m;if(o.img&&(o.imgId||!/^https?:/.test(o.img))){o={...o,img:null};if(!o.imgId)o={...o,c:o.c+' (image non conservée)'}}if(o.mediaSrc)o={...o,mediaSrc:null};if(o.file&&o.file.full)o={...o,file:{...o.file,full:undefined}};if(o.file&&o.file.videoSrc)o={...o,file:{...o.file,videoSrc:undefined}};if(o.exe)o={...o,exe:Object.fromEntries(Object.entries(o.exe).filter(([,v])=>!v.enCours).map(([k,v])=>[k,{...v,imgs:undefined}]))};return o})});
function save(){if(st.convs.length>50){const out=st.convs.filter(c=>!c.pin).slice(0,st.convs.length-50);IMG.supprimer(out.flatMap(idsImages));st.convs=st.convs.filter(c=>!out.includes(c))}
  let ok=S.s('convs',st.convs.map(persistable));
  while(!ok&&st.convs.length>1){const old=st.convs.shift();IMG.supprimer(idsImages(old));if(st.cur===old.id)st.cur=null;JN.log('stockage_plein',{n:st.convs.length});ok=S.s('convs',st.convs.map(persistable))}
  S.s('cur',st.cur);if(LARGE.matches)rhist()}
const LARGE=matchMedia('(min-width:1100px)');try{LARGE.addEventListener('change',()=>{if(LARGE.matches)rhist()})}catch{}
// Rend leurs images aux messages d'une conversation (elles vivent dans IndexedDB, pas dans la conversation).
async function rehydrater(c){if(!c)return;let change=false;for(const m of c.m){if(m.mediaId&&!m.mediaSrc){const u=await IMG.lire(m.mediaId);if(u){m.mediaSrc=u;change=true}}if(m.imgId&&!m.img){const u=await IMG.lire(m.imgId);if(u){m.img=u;change=true}}if(m.file&&m.file.videoId&&!m.file.videoSrc){const u=await IMG.lire(m.file.videoId);if(u){m.file.videoSrc=u;change=true}}if(m.file&&m.file.fullId&&!m.file.full){const u=await IMG.lire(m.file.fullId);if(u){m.file.full=u;change=true}}for(const v of Object.values(m.exe||{}))if(v.ids&&v.ids.length&&!v.imgs){v.imgs=(await Promise.all(v.ids.map(id=>IMG.lire(id)))).filter(Boolean);change=true}}if(change&&cur0()===c)render()}
function cur(){let c=cur0();if(!c){c={id:Date.now(),t:'',d:Date.now(),m:[]};st.convs.push(c);st.cur=c.id}return c}
function md(t,i=-1,exe=null){let nc=0;const sp=[],k=h=>{sp.push(h);return'\u0001'+(sp.length-1)+'\u0001'},kb=h=>{sp.push(h);return'\u0003'+(sp.length-1)+'\u0003'};let src=String(t);if(((src.match(/```/g)||[]).length)%2)src+='\n```';// bloc de code encore ouvert (réponse en cours) : on le ferme pour l'affichage
let h=src.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
let nb=0;h=h.replace(/```([\w#+.-]*)[^\n]*\n?([\s\S]*?)```/g,(m,lg,c)=>{const b=nb++,lx=i>=0&&EXE.langageExecutable(lg);return kb('<div class="code" data-b="'+b+'"'+(i>=0?' data-i="'+i+'"':'')+'><div class="code-h"><span>'+(lg||'code')+'</span><span class="code-a">'+(lx?'<button type="button" class="run" data-run="'+lx+'" aria-label="Exécuter ce code sur l\'appareil">'+ic('lecture',12)+'<span>Exécuter</span></button>':'')+'<button type="button" class="cpy" data-cpy="1" aria-label="Copier le code">'+ic('copier',13)+'<span>Copier</span></button></span></div><pre><code'+(lg?' class="language-'+lg.toLowerCase().replace(/[^a-z0-9#+-]/g,'')+'"':'')+'>'+c.replace(/\n$/,'')+'</code></pre>'+(exe&&exe[b]?sortieHtml(exe[b],i,b):'')+'</div>')}).replace(/`([^`\n]+)`/g,(m,c)=>k('<code>'+c+'</code>'));
h=h.replace(/\\\[([\s\S]+?)\\\]|\$\$([\s\S]+?)\$\$/g,(m,a,b)=>kb('<span class="math d">'+(a||b)+'</span>')).replace(/\\\(([\s\S]+?)\\\)/g,(m,a)=>k('<span class="math">'+a+'</span>'));
const inl=x=>x.replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g,'$1<i>$2</i>').replace(/(^|[\s(])_([^_\n]+)_(?=[\s.,;:!?)]|$)/g,'$1<i>$2</i>').replace(/\[([^\]]+)\]\((https?:[^)"\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
const ls=h.split('\n'),o=[],isR=x=>/^\s*\|.*\|\s*$/.test(x);
for(let i=0;i<ls.length;){if(isR(ls[i])){let j=i;while(j<ls.length&&isR(ls[j]))j++;const rows=ls.slice(i,j).filter(r=>!/^\s*\|(\s*:?-{2,}:?\s*\|)+\s*$/.test(r)).map(r=>r.trim().replace(/^\||\|$/g,'').split('|').map(x=>x.trim()));if(j-i>=2&&rows.length){o.push(kb('<div class="tb"><table>'+rows.map((r,ri)=>'<tr>'+r.map(x=>(ri===0?'<th>':'<td>')+inl(x)+(ri===0?'</th>':'</td>')).join('')+'</tr>').join('')+'</table></div>'));i=j;continue}}o.push(ls[i]);i++}
h=o.join('\n');
h=h.replace(/^(#{1,6})\s*(.+)$/gm,(m,n,x)=>'<b class="mh mh'+Math.min(n.length,3)+'">'+x+'</b>').replace(/^ {2,}[-*+]\s+/gm,'&nbsp;&nbsp;&nbsp;◦ ').replace(/^[ \t]*[-*+][ \t]+\[( |x|X)\][ \t]+/gm,(x,v)=>{const on=v!==' ',k=nc++;return'<button type="button" class="coche'+(on?' on':'')+'" data-coche="'+k+'" data-i="'+i+'" role="checkbox" aria-checked="'+on+'" aria-label="'+(on?'Fait':'À faire')+'"'+(i<0?' disabled':'')+'>'+(on?'✓':'')+'</button> '}).replace(/^[ \t]*[-*+][ \t]+/gm,'• ').replace(/^&gt;\s?(.+)$/gm,'<span class="bq">$1</span>').replace(/^[ \t]*(?:-{3,}|\*{3,})[ \t]*$/gm,'<hr>');
h=inl(h).replace(/(^|[\s(])(https?:\/\/[^\s<"']+[^\s<"'.,;:!?)])/g,'$1<a href="$2" target="_blank" rel="noopener">$2</a>');
// Paragraphes : une ligne vide = petit espace ; jamais de vide autour des blocs (code, tableau, formule, titre, séparateur)
h=h.trim().replace(/\n{3,}/g,'\n\n').replace(/\n\n/g,'\u0002').replace(/\n/g,'<br>').replace(/\u0002/g,'<span class="pp"></span>');
const SEP='(?:<br>|<span class="pp"></span>)+';
h=h.replace(new RegExp(SEP+'(?=\u0003\\d+\u0003|<b class="mh|<hr>)','g'),'').replace(new RegExp('(\u0003\\d+\u0003|<hr>)'+SEP,'g'),'$1').replace(new RegExp('(<b class="mh[^>]*>(?:(?!</b>)[\\s\\S])*</b>)'+SEP,'g'),'$1');
return h.replace(/\u0003(\d+)\u0003/g,(m,n)=>sp[n]).replace(/\u0001(\d+)\u0001/g,(m,n)=>sp[n])}
// Résultat d'un code exécuté (texte, erreur, graphiques), affiché sous le bloc
function sortieHtml(r,i,b){if(r.enCours)return'<div class="sortie"><div class="sortie-h"><span class="tourne" aria-hidden="true"></span> '+esc(r.enCours)+'</div></div>';const im=(r.imgs||[]).map(u=>'<img class="gimg" data-lb="'+esc(u)+'" src="'+esc(u)+'" alt="Graphique produit par le code">').join('');const vide=!r.sortie&&!r.erreur&&!im;
  return'<div class="sortie'+(r.ok?'':' err')+'" role="status"><div class="sortie-h">'+(r.ok?ic('ok',13)+' Résultat':ic('aide',13)+' Erreur')+'</div>'+(r.sortie?'<pre>'+esc(r.sortie)+'</pre>':'')+(r.erreur?'<pre class="e">'+esc(r.erreur)+'</pre>':'')+(vide?'<pre>(le code s\'est exécuté sans rien afficher)</pre>':'')+im+'<div class="sortie-a"><button type="button" data-a="interp" data-i="'+i+'" data-b="'+b+'">'+(r.ok?ic('etincelles',14)+' Interpréter les résultats':ic('crayon',14)+' Corriger le code')+'</button></div></div>'}
const blocsCode=t=>[...String(t||'').matchAll(/```([\w#+.-]*)[^\n]*\n?([\s\S]*?)```/g)].map(x=>({lg:x[1],code:x[2]}));
// Fichiers de données joints (CSV, Excel, JSON…) : gardés en mémoire pour le code Python de la conversation (jamais envoyés)
const DONNEES=new Map(),DATAEXT=/\.(csv|tsv|json|xlsx)$/i;
const donnees=c=>{if(!DONNEES.has(c.id))DONNEES.set(c.id,new Map());return DONNEES.get(c.id)};
const nomData=n=>String(n).replace(/[^\w.\-]/g,'_');
async function executerBloc(c,i,b){const m=c&&c.m[i];if(!m||m.r!=='ai')return;const bl=blocsCode(m.c)[b];if(!bl)return;const lang=EXE.langageExecutable(bl.lg);if(!lang)return;
  const code=bl.code.replace(/\n$/,'');m.exe={...(m.exe||{}),[b]:{enCours:lang==='python'?'Exécution du code Python sur ton appareil…':'Exécution du code…'}};render();JN.log('code_execute',{lang});
  const fichiers=[...donnees(c)].map(([nom,data])=>({nom,data}));
  const r=lang==='python'?await EXE.executerPython(code,{fichiers,onProgress:t=>{if(m.exe[b]&&m.exe[b].enCours){m.exe[b].enCours=t;render()}}}):await EXE.executerJS(code);
  const ids=[];for(const u of r.images){const id=await IMG.garder(u);if(id)ids.push(id)}
  m.exe={...(m.exe||{}),[b]:{ok:r.ok,sortie:r.sortie.slice(0,8000),erreur:r.erreur,ids,imgs:r.images}};save();if(cur0()===c)render();return r}
function fileThumb(f){if(!f)return'';if(f.kind==='video'&&f.videoSrc)return'<div class="ath athv"><video class="gmedia" controls playsinline preload="metadata" src="'+esc(f.videoSrc)+'"'+(f.thumb?' poster="'+esc(f.thumb)+'"':'')+'></video><span>'+esc(f.name)+'</span></div>';if((f.kind==='image'||f.kind==='video')&&(f.thumb||f.full))return'<div class="ath"><img class="th" data-lb="'+esc(f.full||f.thumb)+'" src="'+esc(f.thumb||f.full)+'" alt="'+esc(f.name)+'"><span>'+esc(f.name)+'</span></div>';return'<div class="ath"><div class="fi">'+ic({image:'image',video:'video',audio:'journalAudio'}[f.kind]||(f.src==='audio'?'journalAudio':'document'),20)+'</div><span>'+esc(f.name)+(f.size?' · '+kb(f.size):'')+'</span></div>'}
// 3.6.1 : fichier prêt à enregistrer quand on demande une conversion ou un fichier (« convertis en Word », « un fichier Excel »…)
const NOMS_FMT={docx:'Word',pdf:'PDF',xlsx:'Excel',csv:'CSV',txt:'Texte',md:'Markdown',json:'JSON',html:'Page web',odt:'OpenDocument texte',ods:'Tableur OpenDocument',pptx:'PowerPoint',srt:'Sous-titres',xml:'XML',rtf:'RTF'};
function baseFichier(u,c,m){const titre=m&&String(m.c||'').match(/^#{1,3}\s+(.{2,60})$/m),b=u.fichier&&u.fichier.src?String(u.fichier.src).replace(/\.[a-z0-9]{1,5}$/i,'').replace(/\s*\(texte lu\)$/,''):titre?titre[1].replace(/[*_`#]/g,'').trim():(c.t||'nexus');return b.replace(/[\\/:*?"<>|]+/g,'-').trim().slice(0,60)||'nexus'}
function carteFichier(c,i,m){if(!c||m.r==='user'||m.err||m.cmp||m.img||m.mediaSrc||m.appli||!m.c)return'';const u=c.m[i-1];if(!u||u.r!=='user'||!u.fichier)return'';const d=u.fichier;
  if(d.inconnu)return`<div class="fcarte"><span class="fi" aria-hidden="true">${ic('document',20)}</span><div class="ft"><b>Fichier .${esc(d.inconnu)} : pas encore possible</b><small>Nexus sait créer Word, PDF, Excel, CSV, PowerPoint, OpenDocument, page web, texte, Markdown, JSON, XML, RTF et sous-titres.</small></div><div class="fb"><button type="button" class="b2 act" data-a="fdl" data-f="docx" data-i="${i}">${ic('telecharger',15)} En Word</button><button type="button" class="b2 act" data-a="fdl" data-f="pdf" data-i="${i}">${ic('telecharger',15)} En PDF</button></div></div>`;
  const nom=baseFichier(u,c,m)+'.'+d.fmt;
  return`<div class="fcarte"><span class="fi" aria-hidden="true">${ic('document',20)}</span><div class="ft"><b>${esc(nom)}</b><small>${esc(NOMS_FMT[d.fmt]||d.fmt)} · prêt à enregistrer</small></div><div class="fb"><button type="button" class="b2 act pri" data-a="fdl" data-i="${i}">${ic('telecharger',15)} Télécharger</button>${navigator.share?`<button type="button" class="b2 act" data-a="fpart" data-i="${i}">${ic('partager',15)} Partager</button>`:''}<button type="button" class="b2 act" data-a="fcop" data-i="${i}">${ic('copier',15)} Copier</button></div></div>`}
async function fichierDe(c,i,fmt){const m=c.m[i],u=c.m[i-1],T=await needTools();const f=fmt||(u.fichier&&u.fichier.fmt)||'docx';
  try{return await T.makeFile(f,T.nettoyerPourFichier(m.c),c.t||'nexus',baseFichier(u,c,m))}
  catch(e){const msg=String(e&&e.message||e);const pourquoi=/tableau/i.test(msg)?'il n\'y a pas de tableau dans la réponse (essaie Excel ou Word)':/JSON/.test(msg)?'la réponse ne contient pas de JSON valide':msg;JN.log('fichier_erreur',{fmt:f,msg:msg.slice(0,120)});throw new Error('Impossible de créer ce fichier '+(NOMS_FMT[f]||f)+' : '+pourquoi)}}
async function actionFichier(a,c,i,fmt){toast('Création du fichier…');try{const r=await fichierDe(c,i,fmt);
  if(a==='fpart'){const file=new File([r.blob],r.name,{type:r.blob.type});if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],title:r.name});toast('Fichier partagé')}catch(e){if(!e||e.name!=='AbortError')throw e}return}}
  if(plat()==='ios'||a==='fpart'){const T=await needTools(),res=await T.saveBlob(r.blob,r.name);toast(res==='cancel'?'Annulé':'Fichier prêt : '+r.name)}
  else{const url=URL.createObjectURL(r.blob),l=document.createElement('a');l.href=url;l.download=r.name;document.body.appendChild(l);l.click();setTimeout(()=>{l.remove();URL.revokeObjectURL(url)},4000);toast('Fichier enregistré : '+r.name)}
  JN.log('fichier_cree',{fmt:fmt||(c.m[i-1].fichier||{}).fmt,action:a})}catch(e){toast(String(e&&e.message||e).slice(0,160))}}
// ---------- 3.7 : MÉTIERS, OUTILS ET CRÉATIONS (panneau à droite + registre « Mes créations ») ----------
// Le panneau s'ouvre tout seul quand une demande produit une création (CV, lettre, document, tableau, fichier, image, mini-appli…),
// jamais pour une simple question ; il ne prend pas tout l'écran, se ferme d'un geste et se rouvre par le bouton « Créations ».
function iconeMetier(id){const a=ASSISTANTS.find(x=>x.id===id);return a&&a.ic?a.ic:'equipe'}
const PNX={id:null,v:null,ouvert:false};
const panneauOuvert=()=>PNX.ouvert;
function artefactApres(c,i,demande){const m=c.m[i],u=c.m[i-1];if(!m||m.r!=='ai'||m.err||m.cmp||m.img||m.appli||!m.c)return;
  const eq=m.equipe,sk=eq&&MET.skillParId(eq.si),fich=u&&u.r==='user'&&u.fichier&&u.fichier.fmt;
  let type=fich&&!u.fichier.inconnu?'fichier':sk&&sk.artefact||null;
  {const p0=CR.derniereDe(c.id);if(!type&&p0&&['document','tableau','code'].includes(p0.type)&&CR.estModification(demande||''))type=p0.type} /* « ajoute mon permis » : suite de la création précédente */
  if(type==='code'&&!blocsCode(m.c).some(b=>String(b.code||'').split('\n').length>=15))type=null; /* petit bout de code : il reste dans la conversation */
  if(!type||(type!=='fichier'&&type!=='code'&&String(m.c).length<300))return;
  const prec=CR.derniereDe(c.id),meta={metier:eq?eq.m:null,skill:eq?eq.s:null};
  let x=null;
  if(prec&&prec.type===type&&CR.estModification(demande||''))x=CR.nouvelleVersion(prec.id,m.c,{msg:i,titre:CR.titreDe(m.c,prec.titre),...meta});
  if(!x)x=CR.ajouter({type,contenu:m.c,conv:c.id,msg:i,...meta,titre:CR.titreDe(m.c,type==='fichier'?'Fichier':'Document')});
  if(!x)return;m.creation=x.id;save();render();JN.log('artefact',{type,version:x.versions.length,skill:eq?eq.si:undefined});ouvrirPanneau(x.id,{auto:true})}
function artefactMedia(c,type,prompt,mediaId,src){const m=c.m[c.m.length-1];
  const x=CR.ajouter({type,contenu:String(prompt||''),ref:mediaId||null,conv:c.id,msg:c.m.length-1,metier:'Directeur artistique',skill:type==='image'?'Création d\'image':null,titre:String(prompt||'Image').slice(0,70)});
  if(m&&m.r==='ai'){m.creation=x.id;save();render()}JN.log('artefact',{type,version:1});majOngletPanneau()} /* déjà affichée en grand dans la conversation : rangée, sans ouvrir le panneau */
function artefactAppli(c,titre,html,modif){const prec=modif?CR.derniereDe(c.id,'appli'):null;
  const x=prec?CR.nouvelleVersion(prec.id,html,{titre,msg:c.m.length-1}):CR.ajouter({type:'appli',contenu:html,conv:c.id,msg:c.m.length-1,metier:'Développeur',skill:'Mini-appli',titre});
  const m=c.m[c.m.length-1];if(m&&m.r==='ai'&&x){m.creation=x.id;save();render()}if(x){JN.log('artefact',{type:'appli',version:x.versions.length});majOngletPanneau()}} /* la mini-appli tourne déjà dans la conversation : pas de 2e copie ouverte */
/* Élément du registre : création de Nexus, création du studio (« studio:… ») ou document (« doc:… ») */
function elementCreation(id){const s=String(id||'');
  if(s.startsWith('studio:')){const h=(S.g('studio',[])||[]).find(y=>y&&y.id===s.slice(7));return h?{id:s,type:CR.TYPES[h.type]?h.type:'image',titre:String(h.prompt||'Création du studio').slice(0,70),source:'studio',metier:'Directeur artistique',skill:h.via?String(h.via).replace(/\s*\(ta clé\)/,''):null,versions:[{t:h.t,contenu:h.prompt||'',ref:h.mediaId}],studio:h.id}:null}
  if(s.startsWith('doc:')){let d=null;try{d=(JSON.parse(localStorage.getItem('nexus_docs')||'[]')||[]).find(y=>y&&y.id===s.slice(4))}catch{}return d?{id:s,type:'document',titre:CR.titreDe(d.texte,'Document sans titre'),source:'document',versions:[{t:d.d,contenu:d.texte||''}]}:null}
  const x=CR.trouver(s);return x?{...x,source:'nexus'}:null}
function panneauEl(){let p=$('#artp');if(p)return p;
  p=document.createElement('aside');p.id='artp';p.setAttribute('role','complementary');p.setAttribute('aria-label','Création');p.hidden=true;document.body.appendChild(p);
  const f=document.createElement('div');f.id='artp-fond';f.hidden=true;f.addEventListener('click',()=>fermerPanneau());document.body.appendChild(f);
  p.addEventListener('click',e=>{const b=e.target.closest('[data-art]');if(b)actionPanneau(b.dataset.art,b)});
  p.addEventListener('change',e=>{if(e.target.id==='artp-v'){PNX.v=+e.target.value;dessinerPanneau()}});
  /* glisser vers la droite pour fermer (téléphone) */
  let x0=null,y0=0;p.addEventListener('touchstart',e=>{const t=e.touches[0];x0=t.clientX;y0=t.clientY},{passive:true});
  p.addEventListener('touchend',e=>{if(x0==null)return;const t=e.changedTouches[0],dx=t.clientX-x0,dy=Math.abs(t.clientY-y0);x0=null;if(dx>70&&dy<50)fermerPanneau()},{passive:true});
  return p}
/* Téléphone : le panneau s'arrête au-dessus de la barre d'écriture, pour pouvoir demander une modification sans le fermer */
function placerPanneau(){const p=$('#artp'),f=$('#artp-fond'),bar=$('#bar');if(!p||p.hidden)return;let b='';
  try{if(innerWidth<900&&bar&&bar.offsetParent!==null){const r=bar.getBoundingClientRect();b=Math.max(8,Math.round(innerHeight-r.top+6))+'px'}}catch{}
  p.style.bottom=b;if(f)f.style.bottom=b}
try{addEventListener('resize',()=>{try{placerPanneau()}catch{}});if(window.visualViewport)visualViewport.addEventListener('resize',()=>{try{placerPanneau()}catch{}});document.addEventListener('input',e=>{if(e.target&&e.target.id==='in'&&PNX.ouvert)requestAnimationFrame(()=>{try{placerPanneau()}catch{}})})}catch{}
async function ouvrirPanneau(id,o={}){const x=elementCreation(id);if(!x){toast('Cette création n\'est plus disponible sur cet appareil');return}
  const p=panneauEl();PNX.id=x.id;PNX.v=null;PNX.ouvert=true;p.hidden=false;$('#artp-fond').hidden=false;document.documentElement.classList.add('artp-on');
  placerPanneau();await dessinerPanneau();majOngletPanneau();if(!o.auto)setTimeout(()=>{try{p.querySelector('[data-art="fermer"]').focus()}catch{}},50);JN.log('panneau',{ouvert:true,auto:!!o.auto,type:x.type})}
function fermerPanneau(silencieux){const p=$('#artp');if(!p||!PNX.ouvert)return;PNX.ouvert=false;p.hidden=true;const f=$('#artp-fond');if(f)f.hidden=true;document.documentElement.classList.remove('artp-on');
  try{const ifr=p.querySelector('iframe');if(ifr)ifr.remove()}catch{}majOngletPanneau();if(!silencieux)JN.log('panneau',{ouvert:false})}
/* Bouton « Créations » : visible seulement quand la conversation affichée a des créations et que le panneau est fermé */
function majOngletPanneau(){st._ongletConv=st.cur;let b=$('#art-tab');const c=cur0(),l=c&&c.m.length?CR.deLaConversation(c.id):[];
  if(!b){b=document.createElement('button');b.type='button';b.id='art-tab';b.className='art-tab';b.addEventListener('click',()=>{const c2=cur0(),l2=c2?CR.deLaConversation(c2.id):[];if(l2.length)ouvrirPanneau(l2[0].id)});document.body.appendChild(b)}
  b.innerHTML=ic('panneau',18)+'<span>Créations'+(l.length>1?' ('+l.length+')':'')+'</span>';b.setAttribute('aria-label','Ouvrir la création de cette conversation'+(l.length>1?' ('+l.length+' créations)':''));
  b.hidden=!l.length||PNX.ouvert||!FR.hidden||!document.querySelector('#v-chat.on')}
async function dessinerPanneau(){const p=$('#artp'),x=elementCreation(PNX.id);if(!p||!x)return;
  const nv=x.versions.length,vi=PNX.v==null?nv-1:Math.max(0,Math.min(PNX.v,nv-1)),v=x.versions[vi],T=CR.TYPES[x.type]||CR.TYPES.document,texte=['document','fichier','tableau','code'].includes(x.type);
  const qui=[T.nom,x.metier?'par '+(MET.PAR[(ASSISTANTS.find(a=>a.nom===x.metier)||{}).id]||x.metier):'',x.skill||''].filter(Boolean).join(' · ');
  const vsel=nv>1?'<label class="artp-ver">'+ic('versions',15)+'<span class="sr">Version</span><select id="artp-v" aria-label="Version de la création">'+x.versions.map((y,k)=>'<option value="'+k+'"'+(k===vi?' selected':'')+'>Version '+(k+1)+(k===nv-1?' (actuelle)':'')+' · '+esc(new Date(y.t||Date.now()).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}))+'</option>').join('')+'</select></label>':'';
  const B=(k,ico,t)=>'<button type="button" class="b2 act" data-art="'+k+'">'+ic(ico,15)+' '+t+'</button>';
  let corps='',act='';
  if(texte){corps='<div class="bb artp-md">'+md(v.contenu||'')+'</div>';act=B('copier','copier','Copier')+B('word','telecharger','Word')+B('pdf','telecharger','PDF')+B('doc','document','Mode document')}
  else if(x.type==='appli'){corps='<iframe class="artp-app" title="'+esc(x.titre)+'" sandbox="allow-scripts allow-forms"></iframe>';act=B('appdl','telecharger','Télécharger')+B('conv','fleche','Voir dans la conversation')}
  else{let src=null;try{if(v.ref)src=await IMG.lire(v.ref)}catch{}
    corps=src?(x.type==='video'?'<video class="artp-media" controls playsinline src="'+esc(src)+'"></video>':x.type==='musique'?'<audio class="artp-media" controls src="'+esc(src)+'"></audio>':'<img class="artp-media" alt="'+esc(x.titre)+'" src="'+esc(src)+'">'):'<p class="note">Ce fichier n\'est plus disponible sur cet appareil.</p>';
    corps+=v.contenu?'<p class="artp-desc">'+esc(v.contenu)+'</p>':'';act=(src?'<a class="b2 act" download="nexus-'+x.type+(x.type==='video'?'.mp4':x.type==='musique'?'.mp3':'.png')+'" href="'+esc(src)+'">'+ic('telecharger',15)+' Télécharger</a>':'')+B('studio','palette','Studio')}
  if(x.conv!=null&&x.source==='nexus'&&!String(act).includes('data-art="conv"'))act+=B('conv','fleche','Conversation');
  p.innerHTML='<div class="artp-h"><span class="artp-i" aria-hidden="true">'+ic(T.ic,18)+'</span><div class="artp-t"><h2>'+esc(x.titre)+'</h2><small>'+esc(qui)+(nv>1?' · version '+(vi+1)+'/'+nv:'')+'</small></div><button type="button" class="ib" data-art="fermer" aria-label="Fermer le panneau" title="Fermer">'+ic('fermer',19)+'</button></div>'
    +'<div class="artp-b" tabindex="0" aria-label="Contenu de la création">'+vsel+'<div class="artp-c">'+corps+'</div></div><div class="artp-a">'+act+'</div>';
  if(x.type==='appli'){const f=p.querySelector('iframe');try{f.srcdoc=MA.documentAutonome(v.contenu||'',themeAppli())}catch{}}}
async function actionPanneau(k,b){const x=elementCreation(PNX.id);if(k==='fermer'){fermerPanneau();return}if(!x)return;
  const v=x.versions[PNX.v==null?x.versions.length-1:PNX.v]||x.versions[x.versions.length-1];
  if(k==='copier')toast(await copy(v.contenu||'')?'Copié':'Copie impossible');
  else if(k==='word'||k==='pdf'){toast('Création du fichier…');try{const T=await needTools(),r=await T.makeFile(k==='word'?'docx':'pdf',T.nettoyerPourFichier?T.nettoyerPourFichier(v.contenu||''):v.contenu||'',x.titre||'nexus',x.titre||''),res=await T.saveBlob(r.blob,r.name);toast(res==='cancel'?'Annulé':'Fichier prêt : '+r.name)}catch(e){toast('Création impossible : '+(e&&e.message||'erreur'))}}
  else if(k==='doc'){fermerPanneau();ouvrirDocument(v.contenu||'')}
  else if(k==='studio'){fermerPanneau();ouvrirStudio(x.studio?{vue:x.studio}:{galerie:true})}
  else if(k==='appdl'){try{const T=await needTools(),nom=String(x.titre||'mini-appli').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,50)||'mini-appli';const res=await T.saveBlob(new Blob([MA.documentAutonome(v.contenu||'',themeAppli())],{type:'text/html;charset=utf-8'}),nom+'.html');if(res!=='cancel')toast('Fichier prêt : '+nom+'.html')}catch{toast('Téléchargement impossible')}}
  else if(k==='conv'){const c=st.convs.find(y=>y.id===x.conv);fermerPanneau();if(!c)return;if(st.cur!==c.id){st.cur=c.id;view('chat');render()}else if(!document.querySelector('#v-chat.on'))view('chat');setTimeout(()=>{const el=document.querySelectorAll('#msgs .m')[x.msg];if(el)el.scrollIntoView({block:'center',behavior:'smooth'})},120)}}
/* Registre unique « Mes créations » : recherche, type, date, versions, métier et outil */
let CRF={q:'',t:''};
function ouvrirCreations(){fermerMenus&&fermerMenus();FR.hidden=false;const types=[['','Tout'],['document','Documents'],['fichier','Fichiers'],['tableau','Tableaux'],['code','Code'],['appli','Mini-applis'],['image','Images'],['video','Vidéos'],['musique','Musiques']];
  FR.innerHTML='<div class="frb cr-box"><h2>Mes créations</h2><p class="note">Tout ce que Nexus a créé pour toi, au même endroit. Touche une création pour la rouvrir.</p>'
   +'<input id="cr-q" type="search" placeholder="Rechercher (titre, métier, outil)…" aria-label="Rechercher dans mes créations" value="'+esc(CRF.q)+'">'
   +'<div class="cr-f" role="group" aria-label="Type de création">'+types.map(([k,t])=>'<button type="button" data-crt="'+k+'" aria-pressed="'+(CRF.t===k)+'">'+t+'</button>').join('')+'</div>'
   +'<div class="cr-l" id="cr-l"></div><div class="frrow"><button class="b2" data-a="crstudio">'+ic('palette',16)+' Studio de création</button><button class="b2" data-a="crdoc">'+ic('document',16)+' Mode document</button><button class="b2" data-a="frclose">Fermer</button></div></div>';
  listerCreations();$('#cr-q').addEventListener('input',e=>{CRF.q=e.target.value;listerCreations()})}
function listerCreations(){const z=$('#cr-l');if(!z)return;let l=[];try{l=CR.filtrer(CR.registre(),CRF.q,CRF.t)}catch{}
  document.querySelectorAll('[data-crt]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.crt===CRF.t)));
  z.innerHTML=l.length?l.slice(0,120).map(x=>'<button type="button" class="cr-i" data-cr="'+esc(x.id)+'"><span class="mi" aria-hidden="true">'+ic((CR.TYPES[x.type]||CR.TYPES.document).ic,18)+'</span><span class="cr-t"><b>'+esc(x.titre)+'</b><small>'+esc([CR.nomType(x.type),x.d?new Date(x.d).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}):'',x.metier?'par '+x.metier:'',x.skill||'',x.nv>1?x.nv+' versions':''].filter(Boolean).join(' · '))+'</small></span></button>').join(''):'<p class="note cr-vide">'+(CRF.q||CRF.t?'Aucune création ne correspond.':'Pas encore de création. Demande par exemple un CV, une lettre, un tableau ou une image : elle apparaîtra ici.')+'</p>'}
document.addEventListener('click',e=>{const t=e.target.closest('[data-crt]');if(t){CRF.t=t.dataset.crt;listerCreations();return}const b=e.target.closest('[data-cr]');if(b){FR.hidden=true;ouvrirPanneau(b.dataset.cr);return}
  const a=e.target.closest('[data-a="crstudio"],[data-a="crdoc"]');if(a){FR.hidden=true;if(a.dataset.a==='crstudio')ouvrirStudio({galerie:true});else ouvrirDocument('',{liste:true})}});
/* Mode expert : composer son équipe (métiers et outils que Nexus peut choisir tout seul) */
function reglagesEquipe(){const r=S.g('equipe',{})||{};return{metiers:r.metiers||{},skills:r.skills||{}}}
function blocEquipe(){const r=reglagesEquipe(),ids=[...new Set([...MET.METIERS_EQUIPE,...MET.SKILLS.flatMap(s=>s.metiers)])],nomDe=id=>(ASSISTANTS.find(a=>a.id===id)||{}).nom||id;
  return'<div class="set-note">Par défaut, Nexus choisit tout seul le bon <b>métier</b> et le bon <b>outil</b> pour chaque demande. Ici, tu composes ton équipe : ce qui est décoché n\'est jamais choisi automatiquement. Un assistant que tu choisis toi-même reste toujours prioritaire.</div>'
   +'<div class="set-sub">Métiers</div>'+ids.map(id=>{const a=ASSISTANTS.find(x=>x.id===id);return a?'<div class="set-line eq-line"><label class="sw"><input type="checkbox" data-eq-m="'+esc(id)+'" aria-label="Métier '+esc(a.nom)+'"'+(MET.metierActif(id,r)?' checked':'')+'></label><span class="eq-i" aria-hidden="true">'+ic(a.ic||'equipe',16)+'</span><b>'+esc(a.nom)+'</b><small class="h">'+esc(a.d||'')+'</small></div>':''}).join('')
   +'<div class="set-sub">Outils</div>'+MET.SKILLS.map(s=>'<div class="set-line eq-line"><label class="sw"><input type="checkbox" data-eq-s="'+esc(s.id)+'" aria-label="Outil '+esc(s.nom)+'"'+(MET.skillActif(s.id,r)?' checked':'')+'></label><b>'+esc(s.nom)+'</b><small class="h">'+esc(s.metiers.map(nomDe).join(', '))+'</small></div>').join('')
   +'<button class="b2" data-a="eqtout">Tout réactiver</button>'}
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.dataset||(!t.dataset.eqM&&!t.dataset.eqS))return;const r=reglagesEquipe();if(t.dataset.eqM)r.metiers[t.dataset.eqM]=t.checked?undefined:false;else r.skills[t.dataset.eqS]=t.checked?undefined:false;
  for(const g of['metiers','skills'])for(const k of Object.keys(r[g]))if(r[g][k]!==false)delete r[g][k];S.s('equipe',r);JN.log('equipe_reglage',{metiers:Object.keys(r.metiers).length,skills:Object.keys(r.skills).length})});
document.addEventListener('click',e=>{if(!e.target.closest('[data-a="eqtout"]'))return;S.s('equipe',{});toast('Toute l\'équipe est de nouveau active');try{rset()}catch{}});
function render(){if(st._ongletConv!==st.cur)try{majOngletPanneau()}catch{}const c=cur0(),e=$('#msgs');if(!c||!c.m.length){e.innerHTML=welcome()+cardHtml();syncAv();return}
morph(e,c.m.map((m,i)=>{if(m.r==='user')return`<div class="m user"><div class="bb">${fileThumb(m.file)}${esc(m.c)}</div>${st.busy?'':`<div class="mt mtu"><button data-a="cp" data-i="${i}" title="Copier" aria-label="Copier ce message">${ic('copier',16)}</button>${m.file?'':`<button data-a="edit" data-i="${i}" title="Modifier et renvoyer" aria-label="Modifier ce message">${ic('crayon',16)}</button>`}</div>`}</div>`;
const media=m.mediaSrc?(m.media==='audio'?'<audio class="gmedia" controls preload="metadata" src="'+esc(m.mediaSrc)+'"></audio>':'<video class="gmedia" controls playsinline preload="metadata" src="'+esc(m.mediaSrc)+'"></video>')+'<a class="b2 act" download="'+(m.media==='audio'?'nexus-musique.mp3':'nexus-video.mp4')+'" href="'+esc(m.mediaSrc)+'">'+ic('telecharger',15)+' Télécharger</a>':'';
const btStudio=(m.studio||m.imgIA||m.mediaSrc)&&!m.err?'<button type="button" class="b2 act" data-a="studio" data-i="'+i+'">'+ic('image',15)+' Ouvrir dans le studio</button>':'';
const body=citer(m.cmp?htmlComparaison(m,i):media?'<div>'+md(m.c,i)+'</div>'+media+btStudio:m.img?'<div>'+md(m.c,i)+'</div><img class="gimg" data-lb="'+esc(m.img)+'" src="'+esc(m.img)+'" alt="'+esc(m.prompt||'image')+'">'+btStudio:md(m.c,i,m.exe),m.cmp?null:m.src);
const srcs=(m.src&&m.src.length)?'<div class="srcs">'+ic('lien',13)+' Sources : '+m.src.map((x,k)=>/^https?:/i.test(x.u)?'<a href="'+esc(x.u)+'" target="_blank" rel="noopener">'+(/\[\d/.test(m.c||'')?'<b>'+(k+1)+'.</b> ':'')+esc(x.t)+'</a>':'').filter(Boolean).join(' · ')+'</div>':'';
const B=(a,ico,t,extra='')=>`<button type="button" data-a="${a}" data-i="${i}" title="${t}" aria-label="${t}"${extra}>${ic(ico,17)}</button>`;
const fcarte=carteFichier(c,i,m);
const menu=[...(m.img||m.err?[]:[['dl','telecharger','Télécharger (Word, PDF…)'],['doc','document','Ouvrir en mode document']]),['sv','signet','Sauvegarder'],...(m.err?[]:[['info','aide',m.imgIA?'Comment cette image a été faite':'Comment cette réponse a été faite']])];
return`<div class="m ai"${m.appli?' data-cle="m-'+esc(m.appli.id)+(appliVivante(m,c)?':v':':p')+'"':''}><div class="bb">${body}</div>${fcarte}${m.appli?carteAppli(m,i,c):''}${boutonsAction(m,i)}${m.mission&&!m.err?`<div class="actions-nx"><button type="button" class="b2 act pri" data-a="doc" data-i="${i}">${ic('document',16)} Ouvrir le dossier</button><button type="button" class="b2 act" data-a="dl" data-i="${i}">${ic('telecharger',16)} Télécharger</button></div>`:''}${m.routine?`<div class="actions-nx"><button type="button" class="b2 act pri" data-a="routinego" data-i="${i}">${ic('lecture',15)} Lancer maintenant</button></div>`:''}${srcs}${m.choix&&m.choix.length&&i===c.m.length-1&&!st.busy?'<div class="choix" role="group" aria-label="Réponses possibles">'+m.choix.map(x=>'<button type="button" class="b2 act" data-choix="'+esc(x)+'">'+esc(x)+'</button>').join('')+'</div>':''}${expert()&&m.trace&&!m.err?'<div class="trace">'+ic('eclair',12)+' '+esc(texteTrace(m.trace,true))+'</div>':''}<div class="mt"><span class="who"><img src="avatar.webp" class="av" alt="">NEXUS${m.mention?'<span class="badge">'+esc(m.mention)+'</span>':''}${m.equipe&&!m.err?'<span class="badge badge-eq">'+ic(iconeMetier(m.equipe.mi),12)+' par '+esc(m.equipe.par||m.equipe.m)+' · '+esc(m.equipe.s)+'</span>':''}${m.creation&&!m.err?'<button type="button" class="badge badge-cr" data-a="creation" data-i="'+i+'" title="Ouvrir la création" aria-label="Ouvrir la création dans le panneau">'+ic('panneau',12)+' Ouvrir</button>':''}${m.reflexion?'<span class="badge">'+ic('cerveau',12)+' Réflexion approfondie</span>':''}${m.cache?'<span class="badge">'+ic('eclair',12)+' Réponse instantanée</span>':''}${m.recherche?'<span class="badge">'+ic('loupe',12)+' Recherche approfondie</span>':''}${m.mission?'<span class="badge">'+ic('liste',12)+' Mission</span>':''}</span>${B('cp','copier','Copier')}${B('tts','ecouter','Écouter')}${m.img?B('imgsave','telecharger',"Enregistrer l'image")+(m.prompt?B('imgnew','regenerer','Nouvelle version'):''):''}${m.err?'':B('gd','jaime','Bonne réponse',` class="${m.good?'on':''}" aria-pressed="${!!m.good}"`)+B('bd','jaimepas','Mauvaise réponse',` class="${m.bad?'on bad':''}" aria-pressed="${!!m.bad}"`)}${(m.via&&!m.err&&!m.img)?B('re','regenerer','Régénérer avec une autre IA'):''}${m.err&&i===c.m.length-1&&i>0&&c.m[i-1].r==='user'&&!c.m[i-1].file?`<button type="button" class="b2 reessai" data-a="retry" data-i="${i}">${ic('regenerer',15)} Réessayer</button>`:''}${m.err?'':`<span class="mplus">${B('plus','plus',"Plus d'actions",' aria-haspopup="true" aria-expanded="false"')}<span class="mmenu" role="menu" hidden>${menu.map(([a,k,t])=>`<button type="button" role="menuitem" data-a="${a}" data-i="${i}">${ic(k,16)}<span>${t}</span></button>`).join('')}</span></span>`}${m.pbtn?'<button class="b2 pcn" data-a="pcn">'+ic('etincelles',15)+' Débloquer plus d\'IA gratuites</button>':''}</div></div>`}).join('')+(st.busy?(st.flux?'<div class="m ai"><div class="bb flux" id="typ" aria-live="polite">'+md(st.flux)+'<span class="caret" aria-hidden="true"></span></div></div>':'<div class="m ai"><div class="bb" id="typ" aria-live="polite"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span> '+esc(st.msg||'…')+'</div></div>'):'')+cardHtml());e.scrollTop=e.scrollHeight;syncAv();colorer();brancherApplis();try{updSb()}catch{}}
// ---------- Coloration du code : la bibliothèque n'est téléchargée que lorsqu'une réponse contient du code ----------
let HL=null;
function chargerHL(){return HL??=new Promise((ok,ko)=>{const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js';sc.async=true;sc.onload=()=>window.hljs?ok(window.hljs):ko(new Error('hljs'));sc.onerror=()=>{HL=null;ko(new Error('hljs indisponible'))};document.head.appendChild(sc)})}
// Formules : KaTeX n'est téléchargé que si une réponse contient des mathématiques.
let KX=null;
function chargerKatex(){return KX??=new Promise((ok,ko)=>{const l=document.createElement('link');l.rel='stylesheet';l.href='https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.css';document.head.appendChild(l);const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/katex.min.js';sc.onload=()=>window.katex?ok(window.katex):ko(new Error('katex'));sc.onerror=()=>{KX=null;ko(new Error('katex indisponible'))};document.head.appendChild(sc)})}
function rendreMaths(){if(st.flux)return;const els=[...document.querySelectorAll('#msgs .math:not([data-ok])')];if(!els.length)return;chargerKatex().then(K=>{for(const e of els){if(e.dataset.ok||!e.isConnected)continue;e.dataset.ok='1';try{K.render(e.textContent,e,{displayMode:e.classList.contains('d'),throwOnError:false,output:'html'})}catch{}}}).catch(()=>{})}
function colorer(){rendreMaths();if(st.flux)return;const els=[...document.querySelectorAll('#msgs .code code:not([data-hl])')].filter(e=>e.textContent.length<30000);if(!els.length)return;chargerHL().then(h=>{for(const e of els){if(e.dataset.hl||!e.isConnected)continue;e.dataset.hl='1';try{h.highlightElement(e)}catch{}}}).catch(()=>{})}
// ---------- Partager une conversation (texte, ou fichier .md si le partage n'est pas disponible) ----------
const texteConv=c=>'# '+(c.t||'Conversation NEXUS')+'\n\n'+c.m.map(m=>(m.r==='user'?'**Toi :** ':'**NEXUS :** ')+m.c).join('\n\n')+'\n\n— Partagé depuis NEXUS AI';
async function partager(c){if(!c||!c.m.length)return toast('Conversation vide');const txt=texteConv(c);JN.log('partage',{n:c.m.length});
  try{if(navigator.share){await navigator.share({title:c.t||'Conversation NEXUS',text:txt});return}}catch(e){if(e&&e.name==='AbortError')return}
  try{const T=await needTools(),r=await T.makeFile('md',txt,c.t||'conversation');const res=await T.saveBlob(r.blob,r.name);if(res!=='cancel')toast('Conversation exportée')}catch{toast(await copy(txt)?'Conversation copiée':'Partage impossible')}}
function openLb(s){const l=$('#lb');if(!l)return;l.querySelector('img').src=s;l.hidden=false;JN.log('plein_ecran',{})}
$('#lb').onclick=()=>{$('#lb').hidden=true};
// une image qui finit de charger ne doit pas se cacher derrière la barre de saisie
$('#msgs').addEventListener('load',ev=>{const t=ev.target;if(t&&t.classList&&t.classList.contains('gimg')){const m=$('#msgs');m.scrollTop=m.scrollHeight}},true);
function say(c,o){{let men=null;for(const t of TACHES.values())if(t.c===c.id&&t.mention)men=t.mention;if(men&&!o.err&&o.mention===undefined)o.mention=men}if(typeof o.c==='string'&&!o.err&&o.src)o.c=o.c.replace(/【(\d{1,2})(?:†[^】]*)?】/g,'[$1]');if(typeof o.c==='string'&&!o.err)o.c=normaliserReponse(o.c);c.m.push({r:'ai',...o});save();render()}
// ---------- Nexus : créé UNE seule fois ----------
const nx=new NexusCorpsV12();
try{const m=S.g('memoires',[]);if(Array.isArray(m)){const propre=m.filter(x=>x&&x.texte&&!/\b(assistant|intelligence artificielle|chatbot|l['’]utilisateur|l utilisateur)\b|^(?:je suis (?:une? )?(?:ia|nexus))\b/i.test(x.texte));nx.memoires=propre;if(propre.length!==m.length)S.s('memoires',propre)}}catch{}
// Cache des réponses générales (sur l'appareil) : une question déjà posée ne coûte plus rien. 120 réponses gardées au plus.
try{const c=S.g('cacherep',[]);if(Array.isArray(c))nx.cacheReponses=new Map(c.filter(x=>Array.isArray(x)&&x[1]&&Date.now()-x[1].t<7*864e5))}catch{}
let cacheT=0;nx.surCache=c=>{clearTimeout(cacheT);cacheT=setTimeout(()=>{S.s('cacherep',[...c.entries()].filter(([,v])=>v.texte.length<=4000).slice(-120))},2000)};
// Recherche web demandée par l'IA elle-même (« il me faut des informations récentes ») : faite par Nexus, puis réponse sourcée.
nx.rechercheWeb=async q=>{if(!navigator.onLine)return null;const T=await needTools();const w=await T.searchWeb(q,{timeout:6000,workerUrl:WORKER_URL,workerWebOk:!!cfCaps.web});if(cfCaps.web)audCompte('web');JN.log('recherche_demandee',{q,trouve:!!w.found});return w.found?{contexte:w.context,sources:w.sources}:null};
nx.surRecherche=q=>wait('Nexus cherche sur Internet : '+String(q).slice(0,60)+'…');
const entrees=()=>[...nx.annuaire.entrees.values()];
const groupe=e=>{const t=e.tags||[];return t.includes('perso')?'perso':t.includes('groq')?'groq':t.includes('openrouter')?'openrouter':t.includes('cloudflare')?'cloudflare':t.includes('puter')?'puter':'autre'};
const actifs=()=>entrees().filter(e=>e.actif!==false);
let puterOK=false,LASTVIA=null,cfV=1,cfCaps={};
// ---------- Puter : aucune fenêtre d'erreur, aucune attente ----------
// Toute erreur Puter est écrite dans le journal, jamais montrée. Un appel Puter ne dure jamais plus de 15 s,
// et dès que Puter n'a plus de crédit ou de connexion, Nexus l'écarte (voir annuaire.signalerEchec) au lieu de le réessayer.
const WO=window.open.bind(window);let puterBg=0,puterSignIn=false;
const limite=(p,ms)=>{let t;return Promise.race([p,new Promise((_,ko)=>{t=setTimeout(()=>ko(Object.assign(new Error('délai dépassé'),{status:408,kind:'timeout'})),ms)})]).finally(()=>clearTimeout(t))};
const puterCaches=new Set();
function puterSilence(){const cache=n=>{if(puterSignIn||!n||n.nodeType!==1)return;const tag=(n.tagName||'').toLowerCase(),cls=String(n.className&&n.className.baseVal!==undefined?n.className.baseVal:n.className||''),id=n.id||'',src=n.src||'';if(/^puter-/.test(tag)||/puter/i.test(cls)||/^puter/i.test(id)||(tag==='iframe'&&/puter\.(com|site)/i.test(src))){n.style.setProperty('display','none','important');puterCaches.add(n);JN.log('puter_popup_masque',{tag})}};
  const ob=new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(cache)});const go=()=>{ob.observe(document.documentElement,{childList:true});document.body&&ob.observe(document.body,{childList:true})};document.body?go():addEventListener('DOMContentLoaded',go)}
puterSilence();
const erreurPuter=(kind,msg)=>Object.assign(new Error(msg||('Puter '+kind)),{kind,status:kind==='auth'?401:kind==='quota'?429:kind==='timeout'?408:500});
async function puterChat(...args){
  if(!puterOK||!window.puter)throw erreurPuter('auth','Puter non connecté');
  try{if(!window.puter.auth.isSignedIn())throw erreurPuter('auth','Puter déconnecté')}catch(e){if(e.kind)throw e}
  puterBg++;if(puterBg===1)window.open=function(...a){if(puterSignIn)return WO(...a);JN.log('puter_fenetre_bloquee',{});return null};
  try{const pr=window.puter.ai.chat(...args);pr.catch&&pr.catch(()=>{});return await limite(pr,15000)}
  catch(e){if(e&&e.kind&&e.status)throw e;const m=String(e&&(e.message||e.error?.message||e.error)||e)+JSON.stringify(e||{});const er=new Error(m.slice(0,200));
    if(/credit|crédit|insufficient|quota|limit|402|429|balance|funds|allowance|payment|upgrade|usage/i.test(m)){er.status=429;er.kind='quota'}else if(/auth|sign.?in|login|401|token/i.test(m)){er.status=401;er.kind='auth'}else er.status=500;
    JN.log('puter_erreur',{msg:m.slice(0,200),kind:er.kind});throw er}
  finally{puterBg--;if(!puterBg)window.open=WO}}
// Crédit restant du compte Puter (si Puter le dit) : on évite d'appeler Puter quand il est vide.
async function puterCredit(){try{if(!puterOK||!window.puter.auth.getMonthlyUsage)return null;const u=await limite(Promise.resolve(window.puter.auth.getMonthlyUsage()),4000),r=u&&u.allowanceInfo&&u.allowanceInfo.remaining;JN.log('puter_credit',{ok:typeof r==='number'?r>0:null});return typeof r==='number'?r>0:null}catch(e){JN.log('puter_credit',{ok:null,msg:String(e&&e.message||e).slice(0,80)});return null}}
// Journal de chaque appel d'IA (identifiant, durée, statut). Le transport d'origine est conservé tel quel (streaming compris).
function enrober(){for(const en of nx.annuaire.entrees.values()){if(en._w)continue;const o=en.transport,g=groupe(en);en.transport=async(arg)=>{const t0=Date.now(),test=!!(arg&&arg.test);
  JN.log('ia_appel',{id:en.id,groupe:g,test,fonctionnalite:arg&&arg.fonctionnalite,nb_messages:arg&&arg.messages&&arg.messages.length,taille:JSON.stringify(arg&&arg.messages||'').length,flux:!!(arg&&arg.onToken&&o.stream)});
  try{const r=await o(arg);JN.log('ia_ok',{id:en.id,ms:Date.now()-t0,texte:String(r&&r.texte||'').slice(0,4000)});if(!test)LASTVIA=en.id;return r}
  catch(e){if(e&&(e.kind==='annule'||e.name==='AbortError'||/abort/i.test(String(e.message||''))))JN.log('ia_arretee',{id:en.id,ms:Date.now()-t0});else JN.log('ia_erreur',{id:en.id,fournisseur:nx.annuaire.fournisseurDe(en),ms:Date.now()-t0,statut:e&&e.status,type:e&&e.kind,msg:String(e&&(e.message||e.error?.message)||e).slice(0,300)});throw e}};en.transport.stream=o.stream;en._w=1}}
const NR=Object.values(nx).find(v=>v instanceof NexusRate);let nrT='';
function syncRate(){if(!NR)return;for(const e of (NR.entries||[]).filter(x=>x.date>nrT)){JN.log('corps_'+e.type,e);nrT=e.date}}
const nm=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/['’\-]/g,' ').replace(/\s+/g,' ').trim();
const cap1=s=>s?s[0].toUpperCase()+s.slice(1):s;
function apprendre(t){try{const plusieurs=extraireMemoires(t);for(const m2 of plusieurs.slice(1))if(!nx.memoires.some(k=>nm(k.texte)===nm(m2.texte))){nx.memoires.push(m2);JN.log('memoire_ajout',m2)}let m=plusieurs[0]||null;if(!m){const x=String(t).match(/\b(?:mon (?:nom|prenom|prénom) (?:est|c'est|c’est)|je me (?:prénomme|prenomme|nomme)|moi c'est|moi c’est)\s+([A-Za-zÀ-ÿ'’-]{2,30})/i);if(x)m={categorie:'identite',texte:"Je m'appelle "+cap1(x[1])+".",date:new Date().toISOString()}}if(m&&!nx.memoires.some(k=>nm(k.texte)===nm(m.texte))){nx.memoires.push(m);S.s('memoires',nx.memoires);JN.log('memoire_ajout',m)}}catch(e){JN.log('memoire_erreur',{msg:String(e&&e.message||e)})}}
function memRepondre(t){const n=nm(t),nom=()=>{const k=nx.memoires.find(x=>/m'appelle/i.test(x.texte||''));return k?String(k.texte).replace(/^Je m'appelle\s*/i,'').replace(/\.$/,''):null};
if(/(comment je m appelle|quel est mon (prenom|nom)|tu connais mon (prenom|nom)|tu sais comment je m appelle|tu te souviens de mon (prenom|nom))/.test(n)){const p=nom();return p?'Tu t\'appelles '+p+'.':'Je ne sais pas encore comment tu t\'appelles. Dis-moi : « Je m\'appelle … ».'}
if(/(que sais tu de moi|qu est ce que tu sais de moi|ce que tu sais sur moi|dis moi ce que tu sais de moi)/.test(n)){return nx.memoires.length?'Voici ce que je retiens de toi :\n'+nx.memoires.map(x=>'• '+x.texte).join('\n'):'Je ne sais encore rien sur toi. Dis-moi par exemple : « Je m\'appelle … » ou « J\'aime … ».'}return null}
function mkThumb(d){return new Promise(ok=>{try{const im=new Image();im.onload=()=>{try{const k=Math.min(1,140/Math.max(im.naturalWidth,im.naturalHeight)),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(im.naturalWidth*k));cv.height=Math.max(1,Math.round(im.naturalHeight*k));cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);ok(cv.toDataURL('image/jpeg',.6))}catch{ok('')}};im.onerror=()=>ok('');im.src=d}catch{ok('')}})}
const prenomMem=()=>{const k=nx.memoires.find(x=>/m'appelle/i.test(x.texte||''));return k?String(k.texte).replace(/^Je m'appelle\s*/i,'').replace(/\.$/,'').trim():''};
let dernierTalk='';
function smallTalk(t,enCours=false){const n=nm(t);if(n.length>48||/\d/.test(n))return null;
 // En pleine conversation, « oui », « non », « vas-y »… répondent à ce que Nexus vient de dire : c'est l'IA qui comprend.
 if(enCours&&/^(ok|okay|d accord|ca marche|entendu|compris|oui|ouais|non|nan|ok d accord|si|vas y|go|continue|et alors|ah bon|vraiment|c est vrai|pourquoi|et toi|ca va bien|tres bien|bien et toi|je vais bien|ca roule|nickel|ca va super|pas mal|pas vraiment|bof|exactement|carrement|bien sur|peut etre|je sais pas|aucune idee|lequel|laquelle|les deux|le premier|le deuxieme|la premiere|la deuxieme)\b/.test(n))return null;const p=prenomMem(),h=new Date().getHours(),soir=h>=18||h<5;const P=p?' '+p:'';let pool=null;
 if(/^(salut|bonjour|bonsoir|coucou|hello|hey|yo|hola|salutations)( nexus)?[ !.?]*$/.test(n)){const g=/^bonsoir/.test(n)?'Bonsoir':/^(salut|coucou|hey|yo|hello|hola)/.test(n)?'Salut':(soir?'Bonsoir':'Bonjour');pool=[g+P+' ! Ravi de te retrouver. Qu\'est-ce que je peux faire pour toi ?',g+P+' ! Dis-moi ce dont tu as besoin.',g+P+' ! Une question, un calcul, une idée ? Je t\'écoute.',g+P+' ! Comment puis-je t\'aider aujourd\'hui ?']}
 else if(/^(ca va|comment (ca va|vas tu|tu vas|allez vous|va)|tu vas bien|la forme|comment tu vas)( nexus)?[ ?!.]*$/.test(n))pool=['Ça va très bien, merci ! Et toi, comment se passe ta journée ?','Au top, merci de demander ! Et de ton côté ?','Je vais bien, prêt à t\'aider. Et toi, ça va ?'];
 else if(/^(ca va bien|tres bien|bien et toi|je vais bien|ca roule|nickel|ca va super|pas mal)[ !.]*$/.test(n))pool=['Content de l\'entendre ! Je peux t\'aider sur quelque chose ?','Tant mieux ! Qu\'est-ce que je peux faire pour toi ?'];
 else if(/^(merci|merci beaucoup|ok merci|super merci|thanks|thx|mille mercis|je te remercie|merci nexus)[ !.]*$/.test(n))pool=['Avec plaisir !','De rien'+P+', n\'hésite pas si tu as besoin d\'autre chose.','Je t\'en prie ! C\'est toujours un plaisir.'];
 else if(/^(au revoir|a demain|a bientot|a plus|a plus tard|bye|bonne nuit|bonne journee|bonne soiree|ciao|a la prochaine)( nexus)?[ !.]*$/.test(n))pool=[/nuit/.test(n)?'Bonne nuit'+P+' ! Fais de beaux rêves.':'À bientôt'+P+' ! Prends soin de toi.','À la prochaine'+P+' !',/nuit/.test(n)?'Bonne nuit ! À demain.':'Au revoir'+P+', et bonne continuation !'];
 else if(/^(qui es tu|tu es qui|c est quoi nexus|presente toi|tu fais quoi|que sais tu faire|tu es quoi)[ ?!.]*$/.test(n))pool=['Je suis NEXUS, ton assistant IA. En ce moment je suis en mode hors ligne : je réponds seul aux demandes simples (calculs, conversions, heure…). En mode normal, je choisis pour chaque demande la meilleure IA disponible.'];
 else if(/^(bravo|bien joue|genial|parfait|excellent|trop fort|j adore|top|super|cool|magnifique)[ !.]*$/.test(n))pool=['Merci, ça me fait plaisir !','Content que ça te plaise !','Merci'+P+' ! On continue ?'];
 else if(/^(lol|mdr|haha+|hihi|ptdr|xd)[ !.]*$/.test(n))pool=['Content que ça te fasse sourire !','Haha ! 😄','Ça fait plaisir de te voir de bonne humeur.'];
 else if(/^(ok|d accord|ca marche|entendu|compris|oui|non|ok d accord)[ !.]*$/.test(n))pool=['Parfait !','Très bien. Dis-moi si tu as besoin de quelque chose.','D\'accord !'];
 if(!pool)return null;const ch=pool.filter(x=>x!==dernierTalk);dernierTalk=ch[Math.floor(Math.random()*ch.length)]||pool[0];return dernierTalk}
// État du relais : la dernière valeur connue sert tout de suite (démarrage instantané), puis elle est rafraîchie en arrière-plan.
async function workerFrais(){try{const a=new AbortController(),to=setTimeout(()=>a.abort(),5000);const r=await fetch(WORKER_URL,{signal:a.signal});clearTimeout(to);const j=await r.json();if(!j||!j.ok)throw new Error('worker '+(j&&j.error||r.status));const o={v:+j.v||1,caps:j.caps||{},t:Date.now(),app:V};S.s('cfi',o);return o}catch(e){JN.log('worker_info_erreur',{msg:String(e&&e.message||e).slice(0,100)});return null}}
async function workerInfo(){const c=S.g('cfi',null);if(c&&c.v&&c.app===V)return c;return(await workerFrais())||{v:1,caps:{},t:0}}
// Pannes longues mémorisées entre deux lancements : fournisseur (clé = nom) ou modèle seul (clé = « m: » + identifiant).
function restaurerPannes(){const A=nx.annuaire,now=Date.now(),pn=S.g('pannes',{});let menage=false;for(const [k,o] of Object.entries(pn||{})){if(!o||o.j<=now||(/gemini/.test(k)&&!k.startsWith('m:')&&o.k==='quota')){delete pn[k];menage=true;continue} // v3.2 : quota Gemini = par modèle, plus jamais tout le fournisseur
if(k.startsWith('m:')){const e=A.entrees.get(k.slice(2));if(e)e.panneJusqua=o.j}else A.poserPanneFournisseur(k,{kind:o.k,raison:o.r,dureeMs:o.j-now})}if(menage)S.s('pannes',pn)}
// Mesures de chaque IA (réussite, rapidité) : gardées sur l'appareil pour que Nexus choisisse mieux à chaque lancement.
let statsT=0;nx.annuaire.avis=S.g('avisia',{});nx.annuaire.surAvis=a=>S.s('avisia',a);nx.annuaire.statsInit=S.g('iastats',{});nx.annuaire.surStats=()=>{clearTimeout(statsT);statsT=setTimeout(()=>{const o={};for(const e of nx.annuaire.entrees.values())if(e.st&&e.st.n>0.05)o[e.id]={n:+e.st.n.toFixed(3),ok:+e.st.ok.toFixed(3),lat:e.st.lat||0};S.s('iastats',o);nx.annuaire.statsInit=o},1500)};
// Catalogue vérifié par le relais (v6) : les modèles retirés par leur fournisseur ne sont plus appelés. Rafraîchi toutes les 6 h.
async function catalogue(){if(cfV<6||!navigator.onLine)return;const c=S.g('cat',null);if(c&&Date.now()-c.t<6*3600e3)return;try{const r=await limite(fetch(WORKER_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'catalogue'})}),12000);if(!r.ok)return;const j=await r.json();if(!j||!j.dispo)return;S.s('cat',{t:Date.now(),d:j.dispo});const ret=nx.annuaire.appliquerCatalogue(j.dispo);JN.log('catalogue',{retires:ret.length,ids:ret.slice(0,20)})}catch(e){JN.log('catalogue_erreur',{msg:String(e&&e.message||e).slice(0,80)})}}
// Registre partagé : mesures anonymes envoyées au relais (2 min au plus), mesures de tous reçues en retour
let dernierPartage=0;function partagerRegistre(){if(!cfCaps||!cfCaps.registre||!navigator.onLine||Date.now()-dernierPartage<120000)return;dernierPartage=Date.now();nx.partagerRegistre(WORKER_URL).catch(()=>{})}
setInterval(partagerRegistre,150000);
function configurer(){try{definirRelaisAdaptateurs(cfCaps&&cfCaps.persohttp?WORKER_URL:'')}catch{}setTimeout(partagerRegistre,3000);setTimeout(()=>{try{navigator.onLine&&nx.routeurSens&&nx.routeurSens.preparer().catch(()=>{})}catch{}},1500); // routeur prêt avant le 1er message
try{const r=nx.configurerNexus({workerUrl:WORKER_URL,workerVersion:cfV,workerCaps:cfCaps,puterChat:puterOK?puterChat:null,perso:peut('byok')?st.perso:[],fetchFn:(...x)=>fetch(...x)});L('config',{ajoutes:r.ajoutes.length,refuses:r.refuses.map(x=>x.id)})}catch(e){L('config_error',{msg:String(e&&e.message||e)})}const cat=S.g('cat',null);if(cat&&cat.d)nx.annuaire.appliquerCatalogue(cat.d);restaurerPannes();enrober();upd();pbadge()}
// Fournisseurs perso ajoutés avant l'examen (ou examinés il y a plus de 7 jours) : nouvel examen discret en arrière-plan.
// Un fournisseur qui ne répond plus du tout (crédit épuisé, clé refusée) est mis en pause, avec la raison dans les réglages.
async function reexaminerPerso(){if(!navigator.onLine)return;let change=false;
  for(const p of st.perso){if(!p||p.model!=='*'||p.cat||p.actif===false)continue;if(p.examen&&Date.now()-p.examen<7*864e5&&Array.isArray(p.ids)&&p.v32)continue; // v3.2 : un réexamen pour garder aussi les modèles utiles aux petites tâches // v3 : un fournisseur ajouté avant la v3 est réexaminé une fois (tous ses modèles gardés)
    try{const detail=new Map(),wu=cfCaps.byok?WORKER_URL:'';let ids=[];try{ids=await listerModelesPerso({url:p.url,apiKey:p.apiKey,fetchFn:(...x)=>fetch(...x),workerUrl:wu,detail})}catch(e){if(e&&e.kind==='auth'){p.actif=false;p.probleme='Clé refusée par '+p.nom+' : crée une nouvelle clé.';p.examen=Date.now();change=true;continue}throw e}
      const tp=MODELES_PERSO.find(m=>m.url&&String(m.url).replace(/\/+$/,'')===String(p.url).replace(/\/+$/,''));if(!ids.length&&tp&&tp.defauts)ids=tp.defauts.slice();
      // 3.5.1 : fournisseur déjà examiné → on ne réexamine QUE ses nouveaux modèles (la liste des modèles ne coûte rien, l'examen si)
      if(p.v32&&Array.isArray(p.choix)&&p.choix.length&&Array.isArray(p.ids)){const anciens=new Set(p.ids),nouveaux=ids.filter(id=>!anciens.has(id));p.ids=ids.slice(0,400);p.nbModeles=ids.length;p.examen=Date.now();change=true;
        if(nouveaux.length){const rn=await examinerModeles({url:p.url,apiKey:p.apiKey,ids:preselectionner(nouveaux.map(id=>detail.get(id)||id)),fetchFn:(...x)=>fetch(...x),workerUrl:wu});const plus=equipeDepuisExamen(rn).length?equipeComplete(rn,nouveaux.map(id=>detail.get(id)||id)):[];for(const x of plus)if(!p.choix.some(y=>y.id===x.id))p.choix.push(x)}
        JN.log('perso_reexamen',{nom:p.nom,nouveaux:nouveaux.length,retenus:p.choix.length});continue}
      const res=await examinerModeles({url:p.url,apiKey:p.apiKey,ids:preselectionner(ids.map(id=>detail.get(id)||id)),fetchFn:(...x)=>fetch(...x),workerUrl:wu});
      const choix=equipeDepuisExamen(res).length?equipeComplete(res,ids.map(id=>detail.get(id)||id)):[];p.examen=Date.now();change=true;JN.log('perso_reexamen',{nom:p.nom,retenus:choix.length});
      if(choix.length){p.choix=choix;p.ids=ids.slice(0,400);p.nbModeles=ids.length;p.v32=1;delete p.probleme}else{p.actif=false;p.probleme=raisonEchecExamen(res,p.nom)}}
    catch(e){JN.log('perso_reexamen_erreur',{nom:p.nom,msg:String(e&&e.message||e).slice(0,120)})}}
  if(change){S.s('perso',st.perso);configurer();const pb=st.perso.filter(p=>p.probleme&&p.actif===false);if(pb.length)toast(pb.length===1?pb[0].nom+' mis en pause : '+pb[0].probleme:pb.length+' IA personnelles mises en pause (détails dans Réglages → Connexions IA)')}}
// Démarrage : rien n'attend Puter. Les IA du relais sont prêtes tout de suite ; Puter s'ajoute dès qu'il est chargé et connecté.
async function demarrer(){
  nx.annuaire.surPanne=ev=>{L('panne_'+ev.niveau,{fournisseur:ev.fournisseur,id:ev.id,kind:ev.kind,raison:ev.raison,ms:ev.jusqua-Date.now()});if(ev.niveau!=='tache'&&ev.jusqua-Date.now()>300e3){const pn=S.g('pannes',{});pn[ev.niveau==='fournisseur'?ev.fournisseur:'m:'+ev.id]={j:ev.jusqua,k:ev.kind,r:String(ev.raison||'').slice(0,120)};S.s('pannes',pn)}};
  const wi=await workerInfo();cfV=wi.v;cfCaps=wi.caps||{};
  configurer();audDemarrer();catalogue();setTimeout(reexaminerPerso,4000); /* 3.5.1 : plus de sondage automatique (il vidait les quotas gratuits) : Nexus apprend des vraies demandes */JN.log('config_finale',{actifs:actifs().length,puter:puterOK,worker_v:cfV,perso:st.perso.length});
  // Relais : rafraîchi en arrière-plan ; s'il a changé (mise à jour, nouvelles capacités), les IA sont reconfigurées.
  if(wi.t&&navigator.onLine)workerFrais().then(o=>{if(o&&(o.v!==cfV||JSON.stringify(o.caps)!==JSON.stringify(cfCaps))){cfV=o.v;cfCaps=o.caps||{};configurer();catalogue();JN.log('worker_maj',{v:cfV})}});
  // Puter : chargé en parallèle, ajouté dès qu'il est prêt (jusqu'à 15 s), sans jamais faire attendre une question.
  (async()=>{for(let i=0;i<150&&!window.puter;i++)await new Promise(r=>setTimeout(r,100));if(!window.puter)return;
    try{puterOK=!!(await limite(Promise.resolve(window.puter.auth.isSignedIn()),3000))}catch{puterOK=false}
    if(puterOK){configurer();JN.log('puter_pret',{});puterCredit().then(ok=>{if(ok===false)nx.annuaire.poserPanneFournisseur('puter',{kind:'quota',raison:'crédit Puter épuisé',dureeMs:3*3600e3})})}else pbadge()})();
}
// Le démarrage ne doit jamais bloquer l'app : en cas d'erreur, Nexus continue avec ce qui a pu être configuré.
const pret=demarrer().catch(e=>{L('demarrage_erreur',{msg:String(e&&e.message||e).slice(0,200)});try{enrober();upd()}catch{}});
function majModeLocal(){const b=$('#modeia');if(!b)return;const loc=!!st.horsLigne;b.classList.toggle('loc',loc);b.setAttribute('aria-pressed',String(loc));b.setAttribute('aria-label',loc?'Mode Local (sans IA) : touche pour revenir au mode IA':'Mode IA : touche pour passer en mode Local (sans IA)');$('#inwrap').classList.toggle('loc',loc);const i=$('#in');if(i)i.placeholder=loc?(innerWidth<400?'Mode Local…':'Mode Local : demande à Nexus…'):(innerWidth<400?'Message…':'Écris à NEXUS…')}
// Registre des modèles : combien par fonction, et les mieux classés pour une question courante
function registreHtml(){const R=nx.registre;if(!R)return'';const r=R.resume(),N={chat:'conversation',vision:'vision',image:'images',transcription:'transcription',voix:'voix',embeddings:'embeddings',rerank:'tri'};
  const top=nx.annuaire.listerPour('general').slice(0,8),nom=e=>(e.meta&&e.meta.modele?String(e.meta.modele).split('/').pop().replace(/:free$/,''):e.id)+' · '+String(nx.annuaire.fournisseurDe(e)).replace(/^perso-/,'ta clé ');
  const of=infoOffre(),u=usageDuJour();
  return'<div class="set-sub">Mon offre</div><div class="set-note"><b>'+esc(of.nom)+'</b>'+(of.cle==='fondateur'?' : tout est inclus pendant la mise au point (clés personnelles, sans limite, sans publicité).':'')+' Aujourd\'hui : '+(u.messages||0)+' message(s).</div><div class="set-sub">Registre des modèles</div><div class="reg-g">'+Object.entries(N).map(([k,t])=>'<div><b>'+(r[k]||0)+'</b><small>'+t+'</small></div>').join('')+'</div><div class="set-note">Chaque modèle est rangé par fonction sous un nom unique, quel que soit le fournisseur. Ses résultats (réussite, rapidité) sont partagés anonymement entre les utilisateurs de Nexus pour mieux classer.</div>'
   +(top.length?'<div class="set-note">En tête pour une question courante :</div>'+top.map((e,k)=>'<div class="set-line"><b>'+(k+1)+'. '+esc(nom(e))+'</b><small class="h">niveau '+(e.meta&&e.meta.niveau&&e.meta.niveau.general||'?')+'/5 · '+(nx.annuaire.latAttendue(e)>0?(nx.annuaire.latAttendue(e)/1000).toFixed(1).replace('.',',')+' s':'délai à mesurer')+' · fiabilité '+Math.round(nx.annuaire.fiabilite(e)*100)+' %</small></div>').join(''):'')}
function upd(){pbadge();majModeLocal();$('#stt').textContent=!navigator.onLine?'Hors ligne — fonctions locales seulement':st.horsLigne?'Mode Local — réponses sans IA':(actifs().length?'Prêt':'Prêt · mode limité')}
// Mode normal = routeur : chaque réponse est écrite par la meilleure IA disponible. « Hors ligne » (choisi, ou sans connexion) = fonctions locales seulement.
const horsLigne=()=>!!st.horsLigne||!navigator.onLine;
// Mode Expert : sous chaque réponse, la trace du routage (IA choisie, temps, IA écartées). Mode Simple (par défaut) : interface épurée.
const expert=()=>!!S.g('expert',false);
const MINUTEUR_RE=/\b(minuteurs?|minuterie|minutteur|minuteru|minutur|minuter|minutreur|timer|timeur|compte a rebours?|decompte)\b|\b(rap+el+e?s?|rapel|previens|prevenir|alerte|reveil+e?|sonne)[- ]?moi (dans|d ici)\b/;
function pbadge(){const b=$('#pbadge');if(!b)return;b.style.display=puterVisible()?'inline-flex':'none'}
// Connexion voulue par l'utilisateur : les fenêtres de Puter redeviennent visibles le temps de la connexion.
function puterMontrer(on){try{document.documentElement.classList.toggle('puter-connexion',on);if(on){for(const n of puterCaches){try{n.style.removeProperty('display')}catch{}}puterCaches.clear()}}catch{}}
async function puterConnexion(){if(puterSignIn)return;puterSignIn=true;puterMontrer(true);try{if(!window.puter)throw new Error('Puter n\'a pas pu se charger (réseau ?)');JN.log('puter_connexion',{etat:'demande'});await window.puter.auth.signIn();JN.log('puter_connexion',{etat:'ok'});const pn=S.g('pannes',{});delete pn.puter;S.s('pannes',pn);location.reload()}catch(x){JN.log('puter_connexion',{etat:'echec',msg:String(x&&x.message||x)});toast('Puter : '+(x&&x.message||'connexion annulée'))}finally{puterSignIn=false;puterMontrer(false)}}

// ---------- Fichier joint -> carte d'action (sans nom d'IA) ----------
async function proposeCard(){let T;try{T=await needTools()}catch(e){toast('Cette fonction n\'a pas pu se charger. Vérifie ta connexion.');return}const an=T.analyzeDoc(pf);let acts=an.actions.filter(x=>x.id!=='retouche'||retoucheDispo());const a0=acts[0];st.card={label:an.label,actions:acts,sel:a0.id,open:false,size:kb(pf.size),vis:pf.kind==='image'};render()}
function cardPick(id){const cd=st.card;if(!cd)return;if(!cd.actions.find(x=>x.id===id))return;cd.sel=id;cd.open=false;render()}
async function cardOk(){const cd=st.card;if(!cd)return;const a=cd.actions.find(x=>x.id===cd.sel);
  if(a.id==='retouche'){st.card=null;render();const i=$('#in');i.placeholder='Décris la transformation (ex. « style aquarelle »)';i.focus();return}
  if(a.id==='transcription'&&pf&&pf.text){const c=cur(),t=pf.text,n=pf.name;pf=null;chip();st.card=null;c.m.push({r:'user',c:'Transcription de « '+n+' »'});if(!c.t)c.t='Transcription · '+n.slice(0,30);say(c,{p:'local',c:t});return}
  if(a.local){await runOcr();return}st.card=null;await send(a.prompt)}
// Retouche par IA disponible ? (relais v7, Cloudflare configuré, modèle présent au catalogue vérifié)
const retoucheDispo=()=>{if(!(cfV>=7&&cfCaps.retouche))return false;const c=S.g('cat',null),l=c&&c.d&&c.d.cloudflare;return !Array.isArray(l)||!l.length||l.includes('@cf/runwayml/stable-diffusion-v1-5-img2img')};
const audioDispo=()=>{if(!(cfV>=7&&cfCaps.audio))return false;const c=S.g('cat',null),l=c&&c.d&&c.d.cloudflare;return !Array.isArray(l)||!l.length||l.includes('@cf/openai/whisper-large-v3-turbo')};
const RETOUCHE_RE=/^(?:peux[- ]tu |tu peux )?(?:modifie|transforme|change|ajoute|retire|enleve|supprime|mets|rends|remplace|colorie|stylise|fais[- ]en|transforme[- ]la|transforme[- ]le|transforme[- ]les|refais)\b/;
async function retoucheIA(c,att,raw,tok){
  wait('Retouche de l\'image… (10 à 40 s)');
  // Clé perso qui sait retoucher (gpt-image, DALL·E 2…) : en premier, elle comprend le français et garde mieux la photo
  for(const {p,m,k} of persoPour('retouche')){const t0=Date.now();try{const bl=await (await fetch(att.img)).blob(),fic=new File([bl],'photo.png',{type:bl.type||'image/png'});const u=await retoucherImagePerso({url:p.url,apiKey:p.apiKey,model:m,image:fic,prompt:raw,fetchFn:(...x)=>fetch(...x)});if(!vivant(tok))return;audCompte('images');const id=await IMG.garder(u);JN.log('retouche_ok',{via:'perso',nom:p.nom,modele:m,ms:Date.now()-t0});say(c,{p:'local',c:'Voici l\'image retouchée.',img:u,imgId:id,prompt:raw,imgIA:{modele:m,fournisseur:p.nom+' (ta clé)',retouche:true}});return}catch(e){pauseSpe(k,e);JN.log('retouche_echec',{via:'perso',nom:p.nom,msg:String(e&&e.message||e).slice(0,120)})}}
  const pEn=await enAnglais(raw);if(!vivant(tok))return;
  try{const r=await limite(fetch(WORKER_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'retouche',image:att.img,prompt:pEn,traduit:pEn!==raw||!FR_RE.test(raw)})}),90000);const j=await r.json().catch(()=>({}));
    if(!vivant(tok))return;if(!r.ok||!j.image)throw new Error(j.error||('HTTP '+r.status));
    audCompte('images');const id=await IMG.garder(j.image);say(c,{p:'local',c:'Voici l\'image retouchée.',img:j.image,imgId:id,prompt:raw,imgIA:{modele:'@cf/runwayml/stable-diffusion-v1-5-img2img',fournisseur:'Cloudflare',traduit:pEn!==raw,retouche:true}});JN.log('retouche_ok',{})}
  catch(e){JN.log('retouche_echec',{msg:String(e&&e.message||e).slice(0,120)});if(vivant(tok))say(c,{p:'local',err:1,c:'⚠️ Je n\'ai pas pu retoucher cette image pour le moment. Réessaie dans quelques instants, ou décris simplement ce que tu veux savoir sur la photo.'})}}
function cardHtml(){const cd=st.card;if(!cd||st.busy)return'';const a=cd.actions.find(x=>x.id===cd.sel);return'<div class="m ai"><div class="bb card">'+ic(cd.vis?'image':'document',16,'enligne')+' Ce document ressemble à <b>'+esc(cd.label)+'</b> ('+esc(cd.size)+').<br>Je propose : « <b>'+esc(a.label)+'</b> ».<div class="cbtn"><button data-a="cardok">'+(a.local?'Lancer':'Envoyer')+'</button><button data-a="cardalt">Autre action</button><button data-a="cardno">Annuler</button></div>'+(cd.open?'<div class="clist">'+cd.actions.map(x=>'<button data-a="cardpick" data-id="'+x.id+'">'+esc(x.label)+'</button>').join('')+'</div>':'')+'</div></div>'}

// ---------- Clés perso pour les images et la transcription : utilisées EN PREMIER, quotas gratuits en secours ----------
// Un modèle qui échoue est mis de côté (crédit épuisé / clé refusée : 6 h ; autre erreur : 30 min), les autres continuent.
const PAUSE_SPE=new Map();
// Mémoire INTELLIGENTE des échecs (3.5.1) : clé « fournisseur|fonction|modèle ». On ne met de côté que ce qui est vraiment
// bloqué, le temps que le fournisseur indique : modèle non ouvert pour ce compte (24 h), quota à zéro pour cette fonction
// (tous les modèles de ce fournisseur pour cette fonction, 24 h), « réessaie dans X s » (X s), clé refusée ou sans crédit
// (toute la clé, 6 h). Lenteur, coupure réseau ou raté ponctuel : rien n'est bloqué. Une réussite débloque aussitôt.
const ECHEC_SPE=new Map();
// 3.6.1 : mises à l'écart gardées sur l'appareil (journal : SD3 « non ouvert pour ton compte » réessayé à chaque ouverture)
try{const g=S.g('pauses_spe',{})||{},now=Date.now();for(const [k,v] of Object.entries(g))if(v&&v.j>now){PAUSE_SPE.set(k,v.j);ECHEC_SPE.set(k,{msg:v.m||'',niveau:v.n||'modele'})}}catch{}
function garderPausesSpe(){try{const o={},now=Date.now();for(const [k,j] of PAUSE_SPE)if(j>now){const e=ECHEC_SPE.get(k)||{};o[k]={j,m:String(e.msg||'').slice(0,160),n:e.niveau||'modele'}}S.s('pauses_spe',o)}catch{}}
const cleSpe=(p,f,m)=>p.nom+'|'+f+'|'+m;
function pauseActive(k){const now=Date.now(),[n,f]=String(k).split('|');for(const x of [k,n+'|'+f+'|*',n+'|*|*']){const j=PAUSE_SPE.get(x)||0;if(j>now)return{cle:x,jusqua:j,...(ECHEC_SPE.get(x)||{})}}return null}
// IA de création qui ont perdu la course après avoir tourné longtemps (journal : Flux.1-dev chez NVIDIA ne répond jamais) : en dernier 24 h
const LENTS_SPE=(()=>{try{return S.g('lents_spe',{})||{}}catch{return{}}})();
function noterLent(k){LENTS_SPE[k]=Date.now()+24*3600e3;try{S.s('lents_spe',LENTS_SPE)}catch{}JN.log('creation_lente',{cle:k})}
const estLentSpe=k=>(LENTS_SPE[k]||0)>Date.now();
function persoPour(fonction,tous=false,avecPauses=false){const l=[];if(!peut('byok'))return l;
  for(const p of st.perso||[]){if(!p||p.actif===false||!p.apiKey||!p.url)continue;const ms=modelesParFonction([...(p.ids||[]),...catalogueSupplementaire(p.url)])[fonction]||[];
    for(const m of (tous?ms:ms.slice(0,3))){const k=cleSpe(p,fonction,m);if(!avecPauses&&pauseActive(k))continue;l.push({p,m,k})}}return l.map((x,i)=>[x,i]).sort((a,b)=>(estLentSpe(a[0].k)?1:0)-(estLentSpe(b[0].k)?1:0)||(scoreCrea(cleCrea(a[0].p.nom,a[0].m))<=-2?1:0)-(scoreCrea(cleCrea(b[0].p.nom,b[0].m))<=-2?1:0)||a[1]-b[1]).map(y=>y[0])}
function pauseSpe(k,err){const msg=String(err&&err.message||err||''),s=err&&err.status||0,[n,f]=String(k).split('|'),now=Date.now();
  const poser=(cle,ms,niveau)=>{PAUSE_SPE.set(cle,now+ms);ECHEC_SPE.set(cle,{msg:msg.slice(0,200),niveau});garderPausesSpe();JN.log('creation_pause',{cle,niveau,min:Math.round(ms/60e3),msg:msg.slice(0,300)})};
  if(err&&(err.name==='AbortError'||/abort|load failed|failed to fetch|network|injoignable|timeout|délai/i.test(msg))&&!s)return; // lenteur ou réseau : rien n'est bloqué
  if(/concurrent/i.test(msg))return poser(n+'|*|*',60e3,'occupe'); // 3.6.2 : limite de demandes simultanées du compte (Pollinations : 5) : toute la clé souffle 1 min
  if(s===401||s===403||/clé refusée|invalid api key|unauthorized/i.test(msg))return poser(n+'|*|*',6*3600e3,'cle');
  if(s===402||/insufficient|crédit|credit balance|out of credits|payment required|billing details/i.test(msg)&&!(err&&err.retryMs)&&!(err&&err.quotaZero)&&s!==429)return poser(n+'|*|*',6*3600e3,'cle');
  if(err&&err.quotaZero)return poser(n+'|'+f+'|*',24*3600e3,'fonction');
  if(err&&err.horsCompte||s===404||/not found for account|introuvable/i.test(msg))return poser(k,24*3600e3,'modele');
  if(s===429)return poser(k,err&&err.retryMs?Math.max(30e3,err.retryMs):10*60e3,'modele');
  if(/unsupported file|file extension|format (?:non|not) (?:pris|supported)|cannot be used|not supported for (?:this|audio)/i.test(msg))return poser(k,24*3600e3,'modele'); // format ou modèle incompatible : inutile de réessayer aujourd'hui
  if(s===422)return; // raté ponctuel sur cette demande
  if(s===400)return poser(k,10*60e3,'modele');
  if(s>=500)return poser(k,5*60e3,'modele');
  poser(k,10*60e3,'modele')}
function reussiSpe(k){const [n,f]=String(k).split('|');let ch=false;for(const x of [k,n+'|'+f+'|*'])if(PAUSE_SPE.delete(x)){ECHEC_SPE.delete(x);ch=true}if(ch)garderPausesSpe()}
// Pourquoi une fonction n'a plus d'IA disponible alors qu'une clé sait la faire : le problème vient-il de la clé, du fournisseur ou du modèle ?
// 3.6.2 : message d'un fournisseur lisible (journal : « … head to: https://aistudio.g » coupé au milieu d'une adresse)
function msgPropre(s){const t=String(s||'');if(/exceeded your current quota|quota exceeded|resource.?exhausted|free tier/i.test(t))return'quota gratuit épuisé';if(/concurrent/i.test(t))return'trop de demandes en même temps';if(/authorization failed|unauthorized|invalid api key|incorrect api key/i.test(t))return'clé refusée';
  let x=t.replace(/https?:\/\/\S+/g,'').replace(/\s*(for more information|to monitor|please (check|try|visit|see)|head to|see https?)[\s\S]*$/i,'').replace(/\s+/g,' ').trim();if(x.length>110){const p=x.slice(0,110).lastIndexOf(' ');x=x.slice(0,p>60?p:110)+'…'}return x.replace(/[\s,:;(«]+$/,'')}
function raisonIndispo(fonction){const l=persoPour(fonction,true,true).filter(x=>fonction!=='musique'||MUSIQUE_OK.test(x.p.url||''));if(!l.length)return null;const ps=l.map(x=>({...x,pa:pauseActive(x.k)})).filter(x=>x.pa);if(!ps.length)return null;const x=ps.sort((a,b)=>a.pa.jusqua-b.pa.jusqua)[0],min=Math.max(1,Math.round((x.pa.jusqua-Date.now())/60e3)),qd=min>=90?'dans environ '+Math.round(min/60)+' h':'dans '+min+' min';
  const mp=x.pa.msg?msgPropre(x.pa.msg):'',pq=mp?' ('+mp+')':'';
  if(x.pa.niveau==='occupe')return'Ta clé **'+x.p.nom+'** a trop de demandes en cours. Nexus réessaiera '+qd+'.';
  if(x.pa.niveau==='cle')return'Ta clé **'+x.p.nom+'** est refusée ou sans crédit chez le fournisseur'+pq+'. Vérifie-la dans Réglages → Connexions IA ; Nexus la réessaiera '+qd+'.';
  if(x.pa.niveau==='fonction')return'Ta clé **'+x.p.nom+'** n\'a pas droit à cette fonction avec ton offre actuelle'+pq+'. Nexus réessaiera '+qd+'.';
  return'Le modèle **'+x.m+'** de ta clé **'+x.p.nom+'** a échoué récemment'+pq+'. Nexus le réessaiera '+qd+'.'}
// Transcription : la clé perso d'abord (fichier de moins de 20 Mo), puis le relais (Whisper gratuit) en secours
// Phrases que Whisper invente sur du silence (« Hello everyone, welcome to my channel », « Sous-titres réalisés par… ») : jamais gardées.
const STT_INVENTE=/^(?:[\s.,!…-]*(?:hello everyone,? welcome to (?:my|the) channel|welcome to my channel|thanks? (?:you )?(?:so much )?for watching|please subscribe[^.]*|like and subscribe[^.]*|sous-?titr\w*(?: réalisés?)? (?:par|by)[^.]*|merci d'avoir regardé[^.]*|abonnez-vous[^.]*|n'oubliez pas de vous abonner[^.]*|amara\.org[^.]*|transcri\w+ by [^.]*|you|thank you(?: (?:very much|so much))?|thanks)[\s.,!…-]*)+$/i;
// DICTÉE (3.5.1) : la voie la plus RAPIDE mesurée d'abord — Whisper de Groq par le relais (quota gratuit de Nexus, séparé de celui
// des réponses) ou une clé de l'utilisateur si elle est plus rapide. Une clé jamais mesurée est essayée une fois pour connaître sa vitesse.
// Corrige aussi la 3.3 : la langue (français) et le vocabulaire de la conversation n'étaient plus transmis.
const LAT_STT=(()=>{try{return S.g('lat_stt',{})||{}}catch{return{}}})();
async function transcrireAuto(fichier,a,b){const opts=(a&&typeof a==='object')?a:(b&&typeof b==='object'?b:{});
  const voies=[];
  // une seule voie par clé (son meilleur modèle) ; un fichier de plus de 14 Mo n'est pas envoyé entier à une clé (Gemini le refuse au-delà)
  const vuesCle=new Set();
  if(fichier&&fichier.size<14e6)for(const {p,m,k} of persoPour('transcription')){if(vuesCle.has(p.nom))continue;vuesCle.add(p.nom);voies.push({id:k,nom:p.nom+' · '+m,k,f:()=>transcrirePerso({url:p.url,apiKey:p.apiKey,model:m,fichier,langue:opts.langue||'',indice:opts.indice||'',fetchFn:(...x)=>fetch(...x)})})}
  voies.push({id:'relais',nom:'Whisper (relais Nexus)',f:()=>MED.transcrire(fichier,WORKER_URL,opts)});
  const lat=v=>LAT_STT[v.id]??(v.id==='relais'?900:1200); // sans mesure : le relais (Whisper, rapide) d'abord
  voies.sort((x,y)=>lat(x)-lat(y));
  let derniere=null;
  for(const v of voies){const t0=Date.now();try{const r=await v.f(),texte=String(typeof r==='string'?r:(r&&r.texte)||'').trim(),ms=Date.now()-t0;
      LAT_STT[v.id]=Math.round(LAT_STT[v.id]!=null?LAT_STT[v.id]*0.6+ms*0.4:ms);try{S.s('lat_stt',LAT_STT)}catch{}
      if(texte&&STT_INVENTE.test(texte)){JN.log('transcription_inventee',{voie:v.nom,ms,texte:texte.slice(0,80)});return{texte:'',langue:opts.langue||null,via:v.nom}}
      if(texte){if(v.k)reussiSpe(v.k);JN.log('transcription_voie',{voie:v.nom,ms});return v.id==='relais'&&r&&typeof r==='object'?r:{texte,langue:opts.langue||null,via:v.nom}}
      JN.log('transcription_vide',{voie:v.nom,ms});if(v.id==='relais')return r&&typeof r==='object'?r:{texte:'',langue:null}}
    catch(e){derniere=e;if(v.k)pauseSpe(v.k,e);if(v.id!=='relais')LAT_STT[v.id]=Math.max(LAT_STT[v.id]||0,3000);JN.log('transcription_echec',{voie:v.nom,ms:Date.now()-t0,msg:String(e&&e.message||e).slice(0,300)})}}
  if(derniere)throw derniere;return{texte:'',langue:null}}
// ---------- Vidéo et musique (clés perso) : lancées tout de suite, en arrière-plan, avec une note sur la consommation ----------
// Réglages lus dans la phrase. Rien n'est imposé : ce qui n'est pas demandé reste au choix du fournisseur (ses valeurs par défaut).
function reglagesPhrase(raw){const s=nm(raw),R={};let m;
  if((m=s.match(/\b(\d{1,3})\s*(?:s|sec|secondes?)\b/)))R.duree=+m[1];else if((m=s.match(/\b(\d{1,2})\s*(?:min|minutes?)\b/)))R.duree=+m[1]*60;
  if(/\b(vertical|verticale|portrait|tiktok|story|stories|reel|reels|short|shorts|9\s*[:\/]\s*16)\b/.test(s))R.format='9:16';else if(/\b(horizontal|horizontale|paysage|youtube|cinema|cinematographique|16\s*[:\/]\s*9)\b/.test(s))R.format='16:9';else if(/\b(carre|carree|1\s*[:\/]\s*1)\b/.test(s))R.format='1:1';
  if((m=s.match(/\b(256|480|720|1080)\s*p\b/)))R.qualite=+m[1];else if(/\b(full hd|haute definition)\b/.test(s))R.qualite=1080;
  if((m=s.match(/\b(\d{1,2})\s*(?:fps|images? par seconde|i\/s)\b/)))R.fps=+m[1];
  if((m=String(raw).match(/(?:à éviter|a eviter|évite|evite)\s*:\s*([^.\n]{2,160})/i)))R.eviter=m[1].trim();
  return R}
const NOTE_MEDIA='_Création vidéo : opération gourmande en quotas et crédits de ta clé. Garde l\'appli ouverte pendant la création._';
const MARQUE_IA=m=>/veo|imagen|lyria|gemini/i.test(m)?' Elle contient un filigrane invisible SynthID (Google) qui signale une création par IA.':/^cosmos\//i.test(m)?' Le fournisseur peut y ajouter un filigrane invisible qui signale une création par IA.':'';
function texteReglages(R){const l=[];if(R.duree)l.push(R.duree+' s');if(R.format)l.push({'9:16':'vertical','16:9':'horizontal','1:1':'carré'}[R.format]||R.format);if(R.qualite)l.push(R.qualite+'p');if(R.fps)l.push(R.fps+' images/s');return l.join(' · ')}
// Musique : seulement les fournisseurs que Nexus sait vraiment faire jouer (journal 3.6 : modèles de voix Pollinations essayés pour rien)
const MUSIQUE_OK=/generativelanguage\.googleapis|api\.replicate\.com|fal\.(run|ai)|elevenlabs\.io/;
// 3.6.2 : jamais plus de 2 demandes à la fois chez Pollinations (son compte en accepte 5, demandes coupées comprises)
const satureP=p=>/pollinations/i.test(String(p&&p.url||''))&&((globalThis.__nxOccupation&&globalThis.__nxOccupation('gen.pollinations.ai'))||0)>=2;
// 3.6.2 : avis sur les créations (studio et chat) : une IA qui fait des images ratées recule dans le classement
const AVIS_CREA=(()=>{try{return S.g('avis_crea',{})||{}}catch{return{}}})();
function cleCrea(fourn,modele){let f=String(fourn||'').toLowerCase().replace(/\(.*?\)/g,'').trim();if(f==='nexus'||f==='nexus gratuit')f='cloudflare';return f+'|'+String(modele||'').toLowerCase().trim()}
const cleVia=v=>{const p=String(v||'').split(' · ');return cleCrea(p[0],p.slice(1).join(' · '))};
function noterAvisCrea(cle,val,avant){if(!cle||cle==='|')return;const x=AVIS_CREA[cle]||(AVIS_CREA[cle]={b:0,m:0});if(avant===1)x.b=Math.max(0,x.b-1);if(avant===-1)x.m=Math.max(0,x.m-1);if(val===1)x.b++;if(val===-1)x.m++;try{S.s('avis_crea',AVIS_CREA)}catch{}JN.log('avis_creation',{cle,bon:x.b,mauvais:x.m})}
const scoreCrea=cle=>{const x=AVIS_CREA[cle];return x?x.b-x.m:0};
function candidatsMedia(type,avecImage,tous=false){const l=persoPour(type,tous);return type==='musique'?l.filter(x=>MUSIQUE_OK.test(x.p.url||'')):l}
function proposerMedia(c,type,raw,image=null){const cands=candidatsMedia(type,!!image);
  // Une clé sait le faire mais vient d'échouer : on dit d'où vient le problème (clé, offre du fournisseur ou modèle), pas « ajoute une clé »
  if(!cands.length){const ri=raisonIndispo(type);if(ri){JN.log('media_indispo',{sorte:type,raison:ri.slice(0,200)});say(c,{p:'local',err:1,c:ri});return}}
  if(!cands.length){say(c,{p:'local',c:type==='video'?'Pour créer une **vidéo**'+(image?' à partir de ta photo':'')+', il faut une clé d\'IA qui sait en faire : par exemple **NVIDIA** (Cosmos, clé d\'essai gratuite'+(image?', mais elle ne sait pas encore animer une photo':'')+'), **Google Gemini** avec un compte payant (Veo), **OpenAI** (Sora), **fal** ou **Replicate**. Ajoute-la dans Réglages → Connexions IA → Ajouter une IA : Nexus s\'en servira tout seul.':'Pour créer une **musique**, il faut une clé d\'IA qui sait en faire : par exemple **Google Gemini** avec un compte payant (Lyria), **fal**, **Replicate** ou **ElevenLabs**. Ajoute-la dans Réglages → Connexions IA → Ajouter une IA : Nexus s\'en servira tout seul.'});return}
  lancerMedia(c,{type,raw,cands,R:reglagesPhrase(raw),image})}
// Création en arrière-plan (utilisée aussi par le studio) : la première clé qui réussit, les autres en secours. -> {blob, via, modele} ou erreur.
// COURSE ENTRE CRÉATEURS D'IMAGES (3.5.1) : le 1er démarre ; s'il n'a rien rendu au bout de 20 s, ou dès qu'il échoue, le suivant
// démarre SANS arrêter le précédent. La première image arrivée gagne, les autres sont arrêtées. Le bouton stop arrête tout.
// voies : [{ f(signal) -> résultat, echec(err, ms) }]. Les vidéos ne font pas la course (trop coûteuses) : une seule à la fois.
function courseCreation(voies,{delai=20000,signal=null,maxMs=180000}={}){return new Promise((ok,ko)=>{let i=0,fini=false,enCours=0,derniere=null,tnext=null;const ctrls=[];
  const fin=(r,e)=>{if(fini)return;fini=true;clearTimeout(tmax);clearTimeout(tnext);for(const c of ctrls)try{c.abort()}catch{};r?ok(r):ko(e||derniere||new Error('aucune IA disponible'))};
  const tmax=setTimeout(()=>fin(null,new Error('aucune IA n\'a rendu d\'image à temps')),maxMs);
  if(signal){if(signal.aborted){fin(null,Object.assign(new Error('arrêté'),{arrete:true}));return}signal.addEventListener('abort',()=>fin(null,Object.assign(new Error('arrêté'),{arrete:true})),{once:true})}
  const lances=[];
  const suivant=()=>{if(fini)return;clearTimeout(tnext);if(i>=voies.length){if(!enCours)fin(null);return}const v=voies[i++];
    if(v.saute&&v.saute()){suivant();return} // mise de côté entre-temps (ex. quota de ce fournisseur constaté juste avant) : pas d'appel
    if(v.differe&&!v.attendu&&enCours>0){v.attendu=true;i--;tnext=setTimeout(suivant,40000);return} // 3.6.2 : mal notée : on laisse 40 s de plus aux autres
    const c=new AbortController();ctrls.push(c);enCours++;const t0=Date.now(),x={v,t0,fini:false};lances.push(x);
    tnext=setTimeout(suivant,delai);
    Promise.resolve().then(()=>v.f(c.signal)).then(r=>{enCours--;x.fini=true;if(!fini){for(const y of lances)if(!y.fini&&y!==x&&Date.now()-y.t0>=delai){try{y.v.lent&&y.v.lent()}catch{}}fin({...r,ms:Date.now()-t0})}},e=>{enCours--;x.fini=true;if(fini||c.signal.aborted)return;derniere=e;try{v.echec&&v.echec(e,Date.now()-t0)}catch{}suivant()})};
  suivant()})}
const versBlob=async x=>x instanceof Blob?x:await (await fetch(x)).blob();
async function creerMedia({type,prompt,cands,R={},image=null,surProgres=null,signal=null}){let raison='';
  if(type==='image'){const r=await courseCreation(cands.map(({p,m,k})=>({cle:cleCrea(p.nom,m),saute:()=>!!pauseActive(k)||satureP(p),lent:()=>noterLent(k),f:async sig=>{const u=await genererImagePerso({url:p.url,apiKey:p.apiKey,model:m,prompt,reglages:R,fetchFn:(...x)=>fetch(...x),signal:sig,timeoutMs:150000});reussiSpe(k);return{blob:await versBlob(u),via:p.nom,modele:m}},
      echec:(e,ms)=>{pauseSpe(k,e);JN.log('creation_echec',{sorte:type,nom:p.nom,modele:m,ms,msg:String(e&&e.message||e).slice(0,300)})}})),{signal});
    JN.log('creation_ok',{sorte:type,nom:r.via,modele:r.modele,ms:r.ms,reglages:texteReglages(R)||undefined});return r}
  for(const {p,m,k} of cands){if(signal&&signal.aborted)break;const t0=Date.now();try{const brut=type==='video'?await genererVideoPerso({url:p.url,apiKey:p.apiKey,model:m,prompt,reglages:{...R,...(image?{image}:{})},fetchFn:(...x)=>fetch(...x),surProgres,signal}):await genererMusiquePerso({url:p.url,apiKey:p.apiKey,model:m,prompt,reglages:R,fetchFn:(...x)=>fetch(...x)});
      let blob=await versBlob(brut),illisible=false;reussiSpe(k);JN.log('creation_ok',{sorte:type,nom:p.nom,modele:m,ms:Date.now()-t0,reglages:texteReglages(R)||undefined});if(type==='video'){/* 3.6.1 : vidéo que le téléphone ne sait pas lire (VP9 de Cosmos sur iPhone) : convertie sur l'appareil */try{const CV=await import('./conversion.js'),t1=Date.now(),cv=await CV.videoLisible(blob,{signal});if(cv.converti)JN.log('video_convertie',{ms:Date.now()-t1,avant:blob.size,apres:cv.blob.size});if(cv.illisible)JN.log('video_illisible',{raison:cv.raison});blob=cv.blob;illisible=!!cv.illisible}catch{}}return{blob,via:p.nom,modele:m,illisible}}
    catch(e){raison=String(e&&e.message||e).slice(0,300);pauseSpe(k,e);JN.log('creation_echec',{sorte:type,nom:p.nom,modele:m,ms:Date.now()-t0,msg:raison,essais:e&&e.essais?e.essais.join(' | '):undefined});if(/^cosmos\//.test(m)&&type==='video'&&!(e&&e.fermeNVIDIA))raison='le service vidéo gratuit de NVIDIA (Cosmos, expérimental) ne répond pas comme prévu — '+raison}}
  throw new Error(raison||'aucune IA disponible')}
function lancerMedia(c,at){const nomT=at.type==='video'?'vidéo':'musique',rg=texteReglages(at.R||{});
  say(c,{p:'local',c:'Création de ta '+nomT+' en cours'+(rg?' ('+rg+')':'')+'… Tu peux continuer à utiliser Nexus : elle apparaîtra ici.\n\n'+(at.type==='video'?NOTE_MEDIA:'_Création musicale : opération gourmande en quotas et crédits de ta clé._')});
  const o=c.m[c.m.length-1],t0=Date.now();JN.log('media_debut',{type:at.type,reglages:rg||undefined,image:!!at.image});
  (async()=>{try{const r=await creerMedia({type:at.type,prompt:at.raw,cands:at.cands,R:at.R,image:at.image,surProgres:pc=>{o.c='Création de ta vidéo en cours…'+(pc!=null?' '+Math.round(pc)+' %':'')+' ('+Math.round((Date.now()-t0)/1000)+' s)\n\n'+NOTE_MEDIA;if(cur0()===c)render()}});
      const blob=r.blob,id=await IMG.garder(blob),img=/^image\//.test(blob.type||'');
      if(img){o.img=URL.createObjectURL(blob);o.imgId=id;o.prompt=at.raw;o.imgIA={modele:r.modele,fournisseur:r.via+' (ta clé)'}}else{o.media=at.type==='video'?'video':'audio';o.mediaId=id||undefined;o.mediaSrc=URL.createObjectURL(blob)}
      o.studio={type:at.type,prompt:at.raw,R:at.R||{}};
      o.c=(at.type==='video'?'Voici ta vidéo':'Voici ta musique')+', créée avec ta clé **'+r.via+' · '+r.modele+'** en '+Math.round((Date.now()-t0)/1000)+' s.'+MARQUE_IA(r.modele)+(id?'':' (Trop lourde pour être gardée sur l\'appareil : télécharge-la.)')+(r.illisible?'\n\n_Ton téléphone ne sait pas lire ce format vidéo ici : touche « Télécharger », puis ouvre le fichier avec l\'appli VLC (gratuite)._':'');
      JN.log('media_ok',{type:at.type,via:r.via+' · '+r.modele,ms:Date.now()-t0});try{notifier('Nexus a terminé',at.type==='video'?'Ta vidéo est prête':'Ta musique est prête')}catch{}}
    catch(e){o.err=1;const ri=raisonIndispo(at.type);o.c='La '+nomT+' n\'a pas pu être créée : '+String(e&&e.message||e).slice(0,200)+'.'+(ri?'\n\n'+ri:at.cands.length>1?' Tes autres clés ont échoué aussi.':'')}
    save();if(cur0()===c)render()})()}
// ---------- Studio de création (Image · Vidéo · Musique) : même moteur que la conversation, tous les réglages ----------
async function imageGratuite(prompt){const pEn=await enAnglais(prompt);
  if(puterOK&&!nx.annuaire.fournisseurEnPause('puter')){try{const im=await puterGuardImg(pEn);if(im&&im.src){const b=await (await fetch(im.src)).blob();return{blob:b,via:'Puter'}}}catch(e){JN.log('image_echec',{voie:'puter',msg:String(e&&e.message||e).slice(0,100)})}}
  const r=await limite(fetch(WORKER_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image:true,prompt:pEn,traduit:pEn!==prompt||!FR_RE.test(prompt)})}),60000);if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();if(!j.image)throw new Error('image vide');
  return{blob:await (await fetch(j.image)).blob(),via:'Nexus (gratuit) · '+(j.model||'flux')}}
// Retouche depuis le studio : une clé perso qui sait retoucher d'abord, sinon la retouche gratuite de Nexus (relais)
async function retoucherStudio({prompt,image}){const fic=image instanceof File?image:new File([image],'photo.png',{type:image.type||'image/png'});
  for(const {p,m,k} of persoPour('retouche')){if(pauseActive(k))continue;try{const u=await retoucherImagePerso({url:p.url,apiKey:p.apiKey,model:m,image:fic,prompt,fetchFn:(...x)=>fetch(...x)});reussiSpe(k);return{blob:await versBlob(u),via:p.nom+' · '+m}}catch(e){pauseSpe(k,e);JN.log('retouche_echec',{via:'perso',nom:p.nom,msg:String(e&&e.message||e).slice(0,200)})}}
  const du=await shrink(fic),pEn=await enAnglais(prompt);
  const r=await limite(fetch(WORKER_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'retouche',image:du,prompt:pEn,traduit:pEn!==prompt||!FR_RE.test(prompt)})}),90000);const j=await r.json().catch(()=>({}));
  if(!r.ok||!j.image)throw new Error(j.error||('retouche impossible (HTTP '+r.status+')'));return{blob:await versBlob(j.image),via:'Nexus (gratuit) · retouche'}}
async function ouvrirStudio(o={}){fermerOutils();let ST;try{ST=await import('./studio.js')}catch{toast('Studio indisponible');return}JN.log('studio',{etape:'ouvert',sorte:o.type||undefined});
  ST.ouvrirStudio({S,IMG,toast,notifier,journal:(k,d)=>JN.log(k,d),avis:(h,val,avant)=>noterAvisCrea(cleVia(h.via),val,avant),texteReglages,creerMedia,imageGratuite,retoucher:retoucherStudio,candidats:(type,tous)=>candidatsMedia(type==='image'?'images':type,false,tous),raison:type=>raisonIndispo(type==='image'?'images':type),
    envoyer:h=>{const c=cur(),img=!/^(video|audio)/.test(h.mime||'');const m={p:'local',c:(h.type==='video'?'Vidéo':h.type==='musique'?'Musique':'Image')+' créée dans le studio'+(h.via?' avec **'+h.via+'**':'')+' : « '+h.prompt+' »'+MARQUE_IA(h.via||''),studio:{type:h.type,prompt:h.prompt,R:h.R||{}}};
      if(img){m.img=h.src;m.imgId=h.mediaId;m.prompt=h.prompt;m.imgIA={modele:h.via||'',fournisseur:'Studio'}}else{m.media=h.type==='video'?'video':'audio';m.mediaId=h.mediaId;m.mediaSrc=h.src}
      say(c,m);view('chat')}},o)}
// ---------- Génération d'image : traduction en anglais -> compte Puter (ses crédits) -> Cloudflare Flux (crédits Nexus) ----------
const promptEn=new Map(),FR_RE=/[àâäçéèêëîïôöùûüœ]|\b(le|la|les|un|une|des|du|de|d'|et|avec|sur|dans|qui|au|aux|en|pour|sous|près|vue)\b/i;
// Les générateurs d'images comprennent mieux l'anglais : la demande (et seulement elle) est traduite avant l'envoi.
async function enAnglais(prompt){
  if(promptEn.has(prompt))return promptEn.get(prompt);
  if(!FR_RE.test(prompt))return prompt;
  try{
    nx.annuaire.reglage={niveau:2,difficulte:'simple',premium:false};
    const r=await nx.annuaire.appelerViaAnnuaire({fonctionnalite:'translation',rapide:true,timeoutMs:12000,messages:[{role:'system',content:'You translate image descriptions from French into English. Reply with the English translation only: no quotes, no comments. Keep every detail (subjects, colors, style, quantity, setting). Add nothing.'},{role:'user',content:prompt}]});
    const t=String(r.texte||'').replace(/^["'«\s]+|["'»\s]+$/g,'').replace(/\s*\n+\s*/g,' ').trim();
    // une « traduction » nettement plus longue que la demande, ou qui décrit une photo jamais demandée, est une invention : rejetée
    const invente=/^(a |an |the )?(black and white |colou?r )?(photo|photograph|picture|image|illustration) (of|showing)\b/i.test(t)&&!/photo|image|illustration|portrait/i.test(prompt);
    if(t&&t.length<=Math.max(160,prompt.length*2.6)&&!invente){promptEn.set(prompt,t);JN.log('image_traduction',{ok:true,via:r.transportId});return t}
  }catch(e){JN.log('image_traduction',{ok:false,msg:String(e&&e.message||e).slice(0,100)})}
  return prompt}
async function genImage(c,prompt,tok=st.req){
  wait('Génération de l\'image… (10 à 30 s)');let url=null,last='';let T=null;try{T=await needTools()}catch{}
  const pEn=await enAnglais(prompt);if(!vivant(tok))return;
  const voies=[];let modeleImg='',fournImg='';
  const dejaEn=pEn!==prompt||!FR_RE.test(prompt);
  for(const {p,m,k} of persoPour('images'))voies.push({nom:'perso',cle:cleCrea(p.nom,m),saute:()=>!!pauseActive(k)||satureP(p),lent:()=>noterLent(k),f:async sig=>{const u=await genererImagePerso({url:p.url,apiKey:p.apiKey,model:m,prompt:/^(gpt-image|dall-?e|imagen)/i.test(m)?prompt:pEn,fetchFn:(...x)=>fetch(...x),signal:sig,timeoutMs:150000});reussiSpe(k);return{u,modele:m,fourn:p.nom}},
    echec:(e,ms)=>{pauseSpe(k,e);JN.log('image_echec',{voie:'perso',nom:p.nom,modele:m,ms,msg:String(e&&e.message||e).slice(0,300)})}});
  const pannePuter=e=>{const l=String(e&&e.message||e);JN.log('image_echec',{voie:'puter',msg:l.slice(0,200)});nx.annuaire.poserPanneFournisseur('puter',{kind:/credit|quota|limit|insufficient|402|429/i.test(l)?'quota':'unknown',raison:l,dureeMs:/credit|quota|limit|insufficient|402|429/i.test(l)?3*3600e3:5*60e3})};
  if(puterOK&&!nx.annuaire.fournisseurEnPause('puter'))voies.push({nom:'puter',f:async()=>{const im=await puterGuardImg(pEn);if(!im||!im.src)throw new Error('image vide');return{u:im.src,modele:'',fourn:'Puter'}},echec:pannePuter});
  if(cfV>=2&&!nx.annuaire.fournisseurEnPause('cloudflare'))voies.push({nom:'cloudflare',cle:cleCrea('cloudflare','@cf/black-forest-labs/flux-1-schnell'),f:async sig=>{const r=await limite(fetch(WORKER_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image:true,prompt:pEn,traduit:dejaEn}),signal:sig}),60000);if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();if(!j.image)throw new Error('image vide');return{u:j.image,modele:j.model||'@cf/black-forest-labs/flux-1-schnell',fourn:'Cloudflare'}},echec:(e,ms)=>JN.log('image_echec',{voie:'cloudflare',ms,msg:String(e&&e.message||e).slice(0,200)})});
  // 3.6.2 : une voie qui a reçu plusieurs avis négatifs attend plus longtemps avant d'être lancée (une meilleure a le temps de finir)
  for(const v of voies)if(v.cle&&scoreCrea(v.cle)<=-2)v.differe=true;
  // Course (3.5.1) + arrêt réel : le bouton stop coupe toutes les créations en cours
  const ac=new AbortController(),garde=setInterval(()=>{if(!vivant(tok)){ac.abort();clearInterval(garde)}},400);
  let voieImg='',msImg=0;
  try{const r=await courseCreation(voies,{signal:ac.signal});url=r.u;modeleImg=r.modele;fournImg=r.fourn;msImg=r.ms;voieImg=voies.find(v=>v.f===r.vf)?.nom||(r.fourn==='Puter'?'puter':r.fourn==='Cloudflare'?'cloudflare':'perso');JN.log('image_ok',{voie:voieImg,modele:modeleImg||undefined,nom:fournImg,ms:msImg,prompt,prompt_en:pEn!==prompt})}
  catch(e){last=String(e&&e.message||e);if(e&&e.arrete)JN.log('image_arretee',{})}
  finally{clearInterval(garde)}
  if(!vivant(tok))return;
  if(url){audCompte('images');const blob=url instanceof Blob?url:null,src=blob?URL.createObjectURL(blob):url,id=await IMG.garder(blob||url);say(c,{p:'local',c:'Voici ton image.',img:src,imgId:id,prompt,imgIA:{modele:voieImg==='puter'?'':modeleImg,fournisseur:voieImg==='puter'?'Puter':voieImg==='perso'?fournImg+' (ta clé)':'Cloudflare',traduit:pEn!==prompt&&voieImg!=='perso'},ms:msImg});try{artefactMedia(c,'image',prompt,id,src)}catch{}}
  else say(c,{p:'local',err:1,pbtn:!puterOK?1:0,c:'⚠️ Impossible de générer l\'image pour le moment. Réessaie dans quelques instants.'});
}
async function puterGuardImg(prompt){if(!puterOK||!window.puter)throw new Error('Puter non connecté');puterBg++;if(puterBg===1)window.open=function(...a){if(puterSignIn)return WO(...a);return null};try{const pr=window.puter.ai.txt2img(prompt);pr.catch&&pr.catch(()=>{});return await limite(pr,45000)}finally{puterBg--;if(!puterBg)window.open=WO}}

// ---------- Outils demandés par l'IA (elle comprend, Nexus exécute) ----------
async function executerOutils(c,r,raw,tok){const dire=o=>{if(vivant(tok))say(c,o)};let fait=false;
  const mins=r.outils.filter(o=>o.nom==='minuteur').slice(0,5).map(o=>lancerMinuteur(+o.args.secondes||(+o.args.minutes||0)*60,o.args.libelle||o.args.label||'')).filter(Boolean);
  if(mins.length){JN.log('outil_ia',{nom:'minuteur',n:mins.length});dire({p:'local',c:mins.join('\n\n')+(r.texte?'\n\n'+r.texte:'')});fait=true}
  const o=r.outils.find(x=>x.nom!=='minuteur');if(!o)return fait;
  const d=String(o.args.demande||o.args.description||'').trim(),q=d.length>=6?d:raw;JN.log('outil_ia',{nom:o.nom});
  if(o.nom==='mail'||o.nom==='sms'||o.nom==='agenda'){const ac={...(ACT.detecterAction(raw)||{}),type:o.nom};await faireAction(c,ac,raw+(d&&d!==raw?'\n('+d+')':''),tok);return true}
  if(o.nom==='appli'){
    // Une mini-appli seulement si on en demande une (journal : « Lance un dé » donnait une appli au lieu d'un simple tirage).
    const n0=nm(raw),veut=MA.estDemandeAppli(raw)||/\b(appli|application|jeu|quiz+|simulateur|calculatrice|calculateur|outil|generateur|chronometre|compteur|interactif|interactive|amuse|jouer)\b/.test(n0)||(n0.split(' ').length>=5&&!/^(ok|oui|non|merci|d accord|super|cool|parfait)\b/.test(n0)); // une phrase courte (« Lance un dé ») = une réponse simple
    if(veut){await faireAppli(c,q,tok);return true}
    JN.log('outil_ia_ecarte',{nom:'appli'});r.outils=[];
    if(!String(r.texte||'').trim()){nx.outilsActifs=false;try{const r2=await nx.recevoirAutonome({texte:raw,enLigne:true,sansLocal:true,onToken:fluxRecevoir(tok)});r.texte=r2.texte;r.panne=r2.panne;r.via=r2.via;r.transportId=r2.transportId}catch{}finally{nx.outilsActifs=true}}
    return fait}
  if(o.nom==='image'){await genImage(c,q,tok);return true}
  return fait}
// ---------- Envoi d'un message ----------
async function send(t0){
  if(st.busy){if(typeof t0==='string')return;arreter();return}
  // Envoyer pendant la dictée (journal : « Ça fonctionne. … » parti à moitié) : on arrête le micro, on attend le texte final, puis on envoie.
  if(typeof t0!=='string'&&enreg){await dicteeEnreg();if(!$('#in').value.trim())return}
  if(typeof t0!=='string'&&micOn){stopMic()}
  if(typeof t0!=='string')$('#in').value=$('#in').value.replace(/ …$/,'');
  if(TACHES.size>=MAX_TACHES){toast('Déjà '+MAX_TACHES+' tâches en cours : attends qu\'une se termine');return}
  // Forcer une IA (« /nvidia … », « /auto », « /ia ») : réglé ici, avant toute autre commande « / »
  let forcerIci=null;MENTION_ATTENTE=null;
  {const fm=String(t0??$('#in').value).trim().match(/^\/([a-z0-9][\w-]*)(?:\s+([\s\S]*\S))?\s*$/i);
   if(fm){const nom=fm[1].toLowerCase(),reste=fm[2]||'',k=resoudreIA(nom),c0=cur(),dire0=t=>{if(!t0){$('#in').value='';S.s('brouillon','')}c0.m.push({r:'user',c:'/'+fm[1]+(reste?' '+reste:'')});if(!c0.t)c0.t='Choix de l\'IA';say(c0,{p:'local',c:t});majModes()};
     if(nom==='ia'||nom==='ias'){dire0('**IA que tu peux forcer :**\n'+listeIAs()+'\n\nÉcris par exemple « /groq ta question » pour un seul message, « /groq » seul pour toute la conversation, et « /auto » pour laisser Nexus choisir (recommandé).');return}
     if(nom==='auto'){c0.ia=undefined;save();if(!reste){dire0('C\'est noté : Nexus choisit de nouveau lui-même la meilleure IA pour chaque demande.');return}t0=reste}
     else if(k){if(!reste){c0.ia=k;save();JN.log('ia_forcee',{ia:k,portee:'conversation'});dire0('C\'est noté : dans cette conversation, toutes les réponses viendront de **'+nomIAForcee(k)+'**. Si elle est indisponible, je te le dirai au lieu de changer d\'IA. Écris « /auto » pour laisser Nexus choisir.');return}
       forcerIci=k;JN.log('ia_forcee',{ia:k,portee:'message'});t0=reste}
     else if(FAMILLES_IA.includes(nom)){dire0('L\'IA « '+fm[1]+' » n\'est pas disponible ici. '+(!['groq','openrouter','cloudflare','puter'].includes(nom)?'Ajoute ta clé dans Réglages → Connexions IA pour l\'utiliser.\n\n':'')+'**IA disponibles :**\n'+listeIAs());return}}}
  let raw=(t0??$('#in').value).trim();const brut=raw;
  if(!raw){if(pf)await proposeCard();return}
  stopMic();st.card=null;$('#in').value='';$('#in').style.height='auto';S.s('brouillon','');
  let att=pf;const c=cur();if(!c.m.length&&!c.assistant&&st.assistantSuivant)c.assistant=st.assistantSuivant;if(!c.m.length&&!c.mode&&st.modeSuivant){c.mode=st.modeSuivant;if(c.mode==='comparer')c.cmp=st.cmpSuivant||'ouvert';st.modeSuivant=null}if(!c.m.length&&!c.projet&&st.projetSuivant)c.projet=st.projetSuivant;
  if(!horsLigne()&&restant('messages')===0){toast('Limite de messages du jour atteinte pour ton offre ('+infoOffre().nom+').');return}
  nx.instructionsPerso=String(S.g('instructions','')||'')+(st.vocal?'\nCONVERSATION VOCALE : ta réponse sera lue à voix haute. Réponds comme à l\'oral, en 2 à 4 phrases courtes et naturelles, avec chaleur, comme une vraie personne qui discute : varie tes tournures, réagis à ce qu\'on te dit, et évite les formules toutes faites (« je suis là pour t\'aider », « dis-moi ce dont tu as besoin », « si tu veux qu\'on enchaîne », « n\'hésite pas »). Si on te dit juste « ok », « ça marche », « merci », réponds en quelques mots naturels (« Super ! », « Avec plaisir. ») sans relancer. Tutoie, sois spontané, une touche d\'humour bienvenue. Pas de liste, pas de titre, pas de tableau, pas d\'emoji, pas de mise en forme. Si le sujet demande plus, donne l\'essentiel puis propose d\'en dire plus. Ta voix est la voix de synthèse de l\'appareil'+((()=>{try{const v=meilleureVoix();return v?' : « '+nomVoix(v)+' »':''}catch{return''}})())+' ; tu entends l\'utilisateur grâce à une transcription automatique de sa voix (elle peut contenir des erreurs : devine le sens). Si on te demande ta voix, dis-le simplement.':'');nx.outilsActifs=true;const HL=horsLigne();if(!HL)compter('messages');nx.routeurPur=!HL;const avantRed=preparerAssistant(raw);raw=redresser(avantRed,new Set(S.g('sanscorr',[])));
  // « Compris : … » : la demande a été comprise autrement qu'écrite (fautes, SMS) ; l'utilisateur peut dire « Ce n'est pas ça ».
  const sansPonct=x=>String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9%]+/g,' ').trim(),compris=sansPonct(avantRed)!==sansPonct(raw)&&avantRed===brut?raw:null;nx.forcerIA=forcerIci||c.ia||null;if(nx.forcerIA){const tk=tacheAffichee();if(tk)TACHES.get(tk).forcer=nx.forcerIA}{const p=projetDe(cur0());nx.projet=p?{nom:p.nom,notes:p.notes||''}:null}
  if(att){pf=null;chip()}
  const fm=att?{name:att.name,size:att.size,kind:att.kind}:null;
  if(fm&&att.kind==='video'&&att.file){try{fm.videoId=await IMG.garder(att.file);if(fm.videoId)fm.videoSrc=URL.createObjectURL(att.file)}catch{}}
  if(fm&&(att.kind==='image'||att.kind==='video')&&att.img){fm.thumb=await mkThumb(att.img);fm.full=att.img;fm.fullId=await IMG.garder(att.img)}
  if(fm&&att.src==='audio')fm.src='audio';
  c.m.push({r:'user',c:brut,...(fm?{file:fm}:{}),...(compris?{compris}:{})});{const um=c.m[c.m.length-1];needTools().then(T=>{const d=T.demandeDeFichier&&T.demandeDeFichier(brut);if(d){um.fichier={...d,...(fm&&fm.name?{src:String(fm.name).slice(0,80)}:{})};save();if(cur0()===c)render()}}).catch(()=>{})}audCompte('messages');try{majModeTete()}catch{}
  // 3.5.1 : « qu'est-ce que tu vois sur la photo ? » sans rien joindre → la DERNIÈRE image de la conversation (envoyée depuis le studio,
  // créée par Nexus ou jointe avant) est regardée par une IA qui voit. Jamais une nouvelle image créée à la place.
  if(!att&&!CREER_IMG.test(raw)&&VOIR_IMG.test(raw)){const im=derniereImage(c);if(im){let src=im.src;{try{const bl=await (await fetch(src)).blob();src=await shrink(new File([bl],'image.png',{type:bl.type||'image/png'}))}catch{src=null}}if(src){att={kind:'image',img:src,name:im.nom,file:null,doc:true};JN.log('route',{via:'image_de_la_conversation'})}}}if(att&&att.kind==='image')audCompte('vision');
  if(!c.t)c.t=titreAuto(brut);save();const tok=demarrerTache(c,'Nexus réfléchit...');try{nx.chargerConversation(paires({m:c.m.slice(0,-1)}))}catch{}$('#sb').innerHTML=IC_STOP;updSb();render();
  const dire=(cc,o)=>{if(vivant(tok))say(cc,o)};
  JN.log('message_utilisateur',{texte:raw,fichier:att?{name:att.name,kind:att.kind,size:att.size,trunc:att.trunc,src:att.src}:null,hors_ligne:!navigator.onLine});
  try{
    let web='',webInfo=null,srcs=null,pageUrl=null,pageInfo=null,l=null,minDem=false,dec=null;
    await pret;if((!st.vocal&&c.mode!=='vocal')||/\b(souviens|retiens|n'?oublie pas|note que|m[ée]morise|rappelle[- ]toi)\b/i.test(raw))apprendre(raw); // 3.6.2 : en vocal, une phrase entendue au passage n'est pas un souvenir
    if(!att){
      // Comparaison / duel : la même question à plusieurs IA, l'utilisateur choisit (son vote apprend au routeur)
      if(c.mode==='comparer'&&!HL&&!st.comparer)st.comparer=c.cmp==='aveugle'?'aveugle':'ouvert';
      if(st.comparer&&!HL){const av=st.comparer==='aveugle';st.comparer=null;majModes();await faireComparaison(c,raw,tok,av,dec);return}
      // Petites phrases et souvenirs : réponses toutes prêtes seulement en mode hors ligne ; sinon c'est l'IA qui répond (elle connaît les souvenirs).
      if(HL){const mr=memRepondre(raw);if(mr){JN.log('reponse',{via:'memoire',texte:mr});dire(c,{p:'local',c:mr});return}
      const stk=smallTalk(raw,c.m.filter(x=>x.r==='ai').length>0);if(stk){JN.log('reponse',{via:'petite-phrase',texte:stk});nx.noterEchange(raw,stk);dire(c,{p:'local',c:stk});return}}
      // Routine (« chaque matin, fais-moi… ») : enregistrée sur l'appareil, lancée toute seule chaque jour
      {const rt=ACT.analyserRoutine(raw);if(rt){const l=routines(),r={id:'rt'+Date.now().toString(36),...rt,derniere:ACT.routineDue({...rt,derniere:''})?ACT.jourCle():'',d:Date.now()};S.s('routines',[...l,r]);demanderNotifications();JN.log('routine',{a:'creation'});
        dire(c,{p:'local',c:'🔁 **Routine créée** : « '+rt.demande+' »\n\n'+ACT.decrireRoutine(r)+'. Je la lancerai toute seule quand tu ouvriras Nexus (une fois par jour), et je te préviendrai quand elle sera prête. Tu gères tes routines dans Réglages → Personnalisation.',routine:r.id});return}}
      // Action (mail, SMS, agenda, itinéraire, appel) : Nexus prépare, l'utilisateur valide dans ses propres applis
      // ROUTEUR PAR LE SENS : une décision (sorte d'IA, niveau, Internet, action) pour ce message ; sans elle, les anciennes règles.
      if(!HL&&!st.horsLigne&&navigator.onLine&&!nx.forcerIA&&!/https?:\/\//i.test(raw)){const pr=c.m.filter(x=>x.r==='user').slice(-2,-1)[0];try{dec=await nx.decider(raw,{precedent:pr?String(pr.c||''):''})}catch{dec=null}
        if(dec)JN.log('decision',{cat:dec.cat,source:dec.source,ms:dec.ms,conf:dec.confiance!=null?+(+dec.confiance).toFixed(2):null})}
      const AD=dec&&dec.action;
      {const a0=!st.horsLigne&&ACT.detecterAction(raw);
       // itinéraire et appel : toujours reconnus tels quels ; mail, SMS, agenda : seulement si le routeur est d'accord (ou absent)
       const ac=a0&&(!dec||['itineraire','appel'].includes(a0.type)||((AD==='message')&&['mail','sms'].includes(a0.type))||(AD==='agenda'&&a0.type==='agenda'))?a0
         :AD==='agenda'&&ACT.actionExplicite(raw,'agenda')?{type:'agenda'}:AD==='message'&&ACT.actionExplicite(raw,'message')?(/\b(sms|texto)\b/.test(nm(raw))?{type:'sms',numero:''}:{type:'mail',destinataire:''}):null; /* 3.6.3 (A-1, A-2) : le routeur seul ne suffit plus, la phrase doit le dire (« Traduis… », « Ok merci », « planning » ne déclenchent rien) */
       if(ac){await faireAction(c,ac,raw,tok);return}}
      // Mini-appli : quiz, jeu, simulateur, outil… créé par l'IA, testé, puis utilisable dans la conversation
      {const AP=/^\s*\/(?:appli|app|miniappli)\b\s*/i,choisie=st.apBase?trouverAppli(st.apBase):null;st.apBase=null;
        const recents=c.m.slice(0,-1).filter(x=>x.r==='ai'&&!x.err).slice(-2),derniere=[...recents].reverse().find(x=>x.appli)||null,mentionne=/\b(appli|application|jeu|quiz+|simulateur|calculatrice|calculateur|outil)\b/.test(nm(raw));
        const baseA=choisie||(derniere&&MA.estModificationAppli(raw)?derniere:null)||(!AP.test(raw)&&mentionne&&MA.estModificationAppli(raw)?[...c.m].reverse().find(x=>x.r==='ai'&&x.appli):null);
        if(st.horsLigne){}else if(baseA&&!AP.test(raw)&&!(MA.estDemandeAppli(raw)&&!MA.estModificationAppli(raw))){await faireAppli(c,raw,tok,baseA);return}
        // Le routeur seul ne suffit plus (journal : « Ok » et « Lance un dé » créaient une appli) : il faut une vraie demande de création,
        // ou un mot d'appli (jeu, quiz, simulateur…) avec une décision sûre du routeur.
        if(st.appli||AP.test(raw)||MA.estDemandeAppli(raw)||(dec&&AD==='appli'&&mentionne&&(dec.confiance==null||dec.confiance>=0.6))){st.appli=false;majModes();await faireAppli(c,raw.replace(AP,'').trim()||raw,tok);return}}
      // Vidéo et musique : possibles dès qu'une clé perso sait le faire (Nexus ne bride rien), avec le prix annoncé avant
      {const VID=/\b(cr[ée]e[rz]?|g[ée]n[èe]re[rz]?|fais|faire|fabrique[rz]?|r[ée]alise[rz]?|produi[st]|monte[rz]?|anime[rz]?)\b[^.?!,;]{0,40}\b(vid[ée]o|clip|film|court[- ]m[ée]trage|animation)\b/i,MUS=/\b(cr[ée]e[rz]?|compose[rz]?|g[ée]n[èe]re[rz]?|fais|faire|produi[st])\b[^.?!,;]{0,40}\b(musique|chanson|morceau|m[ée]lodie|jingle|instrumental|bande[- ]son|beat)\b/i;
        const ANIM=/\b(fais|fait|faire|rends?|peux tu)\b[^.?!]{0,30}\b(bouger|animer|anime|vivre)\b|\bdonne[rz]? vie\b|\banime[rz]?\b[^.?!]{0,20}\b(photo|image)\b/i;
        const imgJ=att&&att.kind==='image',typeM=att&&att.kind==='video'?null:!/youtu|https?:\/\/|paroles|lyrics|texte d/i.test(raw)?(VID.test(raw)||(imgJ&&ANIM.test(raw))?'video':!att&&MUS.test(raw)?'musique':null):null;
        if(typeM&&!st.horsLigne){JN.log('route',{via:typeM,photo:imgJ||undefined});let image=null;if(imgJ&&typeM==='video'){try{image=att.file||await (await fetch(att.img)).blob()}catch{}}proposerMedia(c,typeM,raw,image);return}}
      const T0=await needTools().catch(()=>null);
      const question=/\?\s*$/.test(raw)||/^\s*(qu.?est|que |quoi|qui |comment|pourquoi|est.?ce)/i.test(raw);
      if(T0&&!st.horsLigne&&!att&&(CREER_IMG.test(raw)||(dec&&AD==='image'&&(dec.confiance==null||dec.confiance>=0.5)&&!question))&&(dec?AD==='image'||CREER_IMG.test(raw):/image|photo|illustration|dessin|logo|affiche|portrait|paysage|visuel/i.test(raw))){const gp=T0.parseImageRequest(raw)||(AD==='image'?raw.replace(/^\s*(?:dessine|crée|cree|fais|génère|genere)(?:[- ]moi)?\s+/i,'').trim():null);if(gp){JN.log('route',{via:'image',prompt:gp});await genImage(c,gp,tok);return}}
      const RQ=/^\s*recherche approfondie\s*[:,\-–]?\s*/i;
      const AUTO=!st.recherche&&!RQ.test(raw)&&raw.length<300&&!/\b(mon|ma|mes|notre|nos)\b/.test(nm(raw))&&(/^(?:peux[- ]tu |pourrais[- ]tu |tu peux )?(?:fais|fait|faire|realise|mene|lance|effectue)(?:[- ]moi)? (?:une |des |un )?(?:recherches? (?:approfondie|complete|detaillee|poussee|sur|concernant)|rapport (?:complet |detaille )?sur|dossier (?:complet |detaille )?sur|etat des lieux|comparatif (?:complet |detaille )?(?:de|des|entre))/.test(nm(raw))||/\brecherches? (?:approfondie|complete|detaillee|poussee)s?\b/.test(nm(raw)));
      // Mission : « organise-moi un week-end à Lyon » → recherche, plan, budget, liste à cocher, en un dossier
      const MI=/^\s*mission\s*[:,\-–]?\s*/i;
      if(!st.horsLigne&&(st.mission||MI.test(raw)||estMission(raw))&&!st.recherche){st.mission=false;majModes();demanderNotifications();const qm=raw.replace(MI,'').trim()||raw,web=/\b(voyage|week[- ]?end|sejour|vacances|sortie|visite|road ?trip|itineraire|demenagement|mariage|evenement|concert|salon|ville|pays|region)\b/.test(nm(qm));await rechercheApprofondie(c,qm,tok,web?T0:null,true);return}
      // Journal 3.2 : mode recherche resté activé → « Rien » et « Ok » lançaient une recherche sur Internet. Un simple échange n'en lance pas.
      const banal=nm(raw).split(' ').length<=3&&(!dec||/^(conversation|salutation|remerciement)$/.test(dec.cat||'')||/^(ok|oui|non|rien|merci|d accord|super|cool|top|parfait|bien|ca va|salut|bonjour)\b/.test(nm(raw)));
      const appro=c.mode==='approfondi'&&!banal,approWeb=appro&&(!!(dec&&(dec.web||/^(actualite|recherche|comparatif)$/.test(dec.cat||'')))||/\b(actu\w*|aujourd hui|cette annee|20\d\d|champion\w*|vainqueur\w*|gagne\w*|derni\w+|recent\w*|prix|tarif|qui a gagne|resultats?|classement|compar\w+|meilleur\w* \w+ (?:pour|de)|avis|sources?|etude\w*|chiffres?|statistiques?)\b/.test(nm(raw)));
      if(!st.horsLigne&&((st.recherche&&!banal)||approWeb||RQ.test(raw)||AUTO)&&T0){if(AUTO)JN.log('recherche_auto',{}); // le mode reste activé jusqu'à ce qu'on le retire (étiquette ✕ ou menu Outils)
        if(!navigator.onLine){dire(c,{p:'local',err:1,c:'La recherche approfondie a besoin d\'une connexion Internet.'});return}await rechercheApprofondie(c,raw.replace(RQ,'').trim()||raw,tok,T0);return}
      const qr=raw.trim().match(/^(?:(?:g[ée]n[èe]re|cr[ée]e|cr[ée]er|fais|donne)(?:[- ]moi)?\s+)?(?:un\s+)?(?:qr\s?code|code\s+qr)\s*(?:(?:pour|de|vers|avec|du|d'|de l'|des)\s*)?:?\s*([\s\S]{1,1200})$/i);
      if(qr&&qr[1].trim()&&!/^(c.est quoi|comment|qu.est|[çc]a marche|fonctionne|explique)/i.test(qr[1].trim())){try{const url=await qrCode(qr[1].trim());const id=await IMG.garder(url);JN.log('reponse',{via:'qr'});dire(c,{p:'local',c:'🔳 Voici ton QR code pour : **'+qr[1].trim().replace(/[*_`]/g,'').slice(0,200)+'**\n\nIl a été créé sur ton appareil. Touche 💾 pour l\'enregistrer.',img:url,imgId:id||undefined});return}catch(x){L('qr_error',{msg:String(x&&x.message||x).slice(0,80)})}}
      // Ce que Nexus sait calculer ou trouver lui-même (météo, taux, heure, calcul…) : réponse directe en mode hors ligne ;
      // en mode normal, ces données exactes sont confiées à l'IA, qui rédige la réponse. Un minuteur passe par l'IA (outil),
      // le mot de passe reste créé sur l'appareil (il ne doit jamais transiter par un serveur).
      minDem=!HL&&(dec?AD==='minuteur':MINUTEUR_RE.test(nm(raw)));
      // Mode IA : les fonctions locales ne répondent pas et ne glissent rien dans la demande (elles ne faussent jamais l'IA).
      // Exception : données EN LIGNE vérifiées (météo Open-Meteo, taux de change du jour) = comme une recherche web, elles aident l'IA.
      l=HL?await local(raw):null;var enLigneVerifie=null;if(!HL&&!minDem){const x=await local(raw);if(x&&/^(🌤️ \*\*Météo|💱 \*\*\d)/.test(x))enLigneVerifie=x}
      if(l&&(HL||/^🔐/.test(l))){JN.log('reponse',{via:'local',texte:l});dire(c,{p:'local',c:l});return}
      if(l&&/^(Bonjour|Bonsoir|Avec plaisir)/.test(l))l=null;
      if(l&&/Source : Open-Meteo/.test(l))srcs=[{t:'Open-Meteo (prévisions météo)',u:'https://open-meteo.com/'}];else if(l&&/Frankfurter/.test(l))srcs=[{t:'Banque centrale européenne (via Frankfurter)',u:'https://www.frankfurter.app/'}];
      pageUrl=T0&&!HL&&cfV>=3?T0.urlDans(raw):null;
      if(pageUrl){wait(/youtu\.?be/i.test(pageUrl)?'Nexus regarde la vidéo (sous-titres)…':'Nexus lit la page…');pageInfo=await T0.readPage(WORKER_URL,pageUrl);JN.log('lecture_page',{ok:!pageInfo.erreur,h:(()=>{try{return new URL(pageUrl).host}catch{return ''}})(),msg:pageInfo.erreur||''});if(pageInfo.erreur){dire(c,{p:'local',err:1,c:/youtu\.?be/i.test(pageUrl)?'Je n\'ai pas pu lire cette vidéo ('+pageInfo.erreur+'). Si elle est publique, réessaie dans un instant.':'Je n\'ai pas pu lire cette page ('+pageInfo.erreur+'). Vérifie l\'adresse ou copie-colle le texte qui t\'intéresse.'});return}srcs=[{t:pageInfo.titre||pageUrl,u:pageInfo.url||pageUrl}];
        if(pageInfo.video&&!pageInfo.transcription){JN.log('video_sans_soustitres',{});dire(c,{p:'local',src:srcs,c:'Je n\'ai pas pu lire les sous-titres de la vidéo **« '+String(pageInfo.titre||'').replace(/[*_`]/g,'')+' »** : soit elle n\'en a pas, soit YouTube a refusé de les donner. Je préfère ne pas la résumer plutôt que d\'inventer son contenu.\n\nPour un vrai résumé : sur YouTube, touche **⋯** (ou « …plus » sous la description) → **Afficher la transcription**, copie le texte et colle-le ici.'});return}}
      const calc=/(\d\s*[x×*+\/÷-]\s*\d)|combien (font|fait|ca fait)|^calcul/.test(nm(raw));
      const webOk=!!cfCaps.web;
      // Question de suite (« et lui ? », « son âge ? ») : seule l'IA sait de qui on parle ; elle lancera elle-même la bonne recherche.
      const suite=c.m.filter(x=>x.r==='ai').length>0&&(/^(et|mais|alors|du coup|ok et|d accord et)\b/.test(nm(raw))||/\b(il|elle|ils|elles|lui|leur|son|sa|ses|ce|cette|ces|ca|cela|celui|celle|le meme|la meme)\b/.test(nm(raw))&&nm(raw).split(' ').length<=9);
      if(!pageInfo&&!suite&&!HL&&T0&&!calc&&!l&&(dec?(dec.web||T0.needsWeb(raw)):(T0.isFactual(raw)||(T0.estFrais&&T0.estFrais(raw))||(webOk&&T0.needsWeb(raw))))){
        wait('Nexus cherche sur Internet…');
        try{if(webOk)audCompte('web');let rq=[];if(webOk&&dec&&dec.web&&!st.vocal){try{const cx=contexteSujet(c);rq=await Promise.race([nx.sousRequetes(raw,2,cx),new Promise(r=>setTimeout(()=>r([]),5000))])}catch{rq=[]}rq=(rq||[]).filter(x=>norm(x)!==norm(raw))}webInfo=await T0.searchWeb(raw,{timeout:6000,workerUrl:WORKER_URL,workerWebOk:webOk,requetes:rq,lire:webOk?3:0});if(webInfo.found&&webInfo.sources.length)srcs=webInfo.sources;JN.log('recherche_web',{q:raw,wikipedia:!!webInfo.wiki,web:webInfo.web.length,duckduckgo:!!webInfo.ddg,erreurs:webInfo.erreurs,wiki:webInfo.wiki&&webInfo.wiki.title});if(webInfo.found)web=webInfo.context}catch(e){JN.log('recherche_web_erreur',{msg:String(e&&e.message||e)})}
      }
    }
    let fichier=null,texte=raw;
    if(pageInfo&&pageInfo.texte){const cp=compresser({name:pageInfo.video?'video.txt':'page.txt',text:pageInfo.texte,question:raw,budget:pageInfo.video?7000:6500});fichier={name:pageInfo.titre||pageUrl,text:cp.text};texte=raw.replace(pageUrl,'').trim()||'Résume cette page en points clés.';JN.log('compression',{methode:cp.methode,avant:cp.avant,apres:cp.apres})}
    if(att&&att.kind==='image'&&retoucheDispo()&&RETOUCHE_RE.test(nm(raw))){JN.log('route',{via:'retouche'});await retoucheIA(c,att,raw,tok);return}
    if(att&&att.kind==='video'&&att.file&&att.file.size<18e6&&!st.horsLigne){
      // Une clé qui sait regarder une vidéo entière (images ET son) : Gemini (Flash/Pro) ou Cosmos Reason. Sinon, méthode des images clés.
      const vv=[];for(const p of (peut('byok')?st.perso||[]:[])){if(!p||p.actif===false||!p.apiKey)continue;const gm=/generativelanguage/.test(p.url||'')?modeleVideoGoogle(p.ids||[]):null;if(gm)vv.push({p,m:gm});for(const m of modelesParFonction(p.ids||[]).comprehensionVideo.slice(0,1))vv.push({p,m})}
      for(const {p,m} of vv){const k=cleSpe(p,'comprehensionVideo',m);if(pauseActive(k))continue;const t0=Date.now();wait('Nexus regarde toute la vidéo (images et son) avec ta clé '+p.nom+'…');
        try{const rep=await comprendreVideoPerso({url:p.url,apiKey:p.apiKey,model:m,fichier:att.file,question:raw||'Décris cette vidéo.',fetchFn:(...x)=>fetch(...x)});if(!vivant(tok))return;reussiSpe(k);JN.log('video_comprise',{nom:p.nom,modele:m,ms:Date.now()-t0});dire(c,{p:'local',c:rep+'\n\n_Vidéo regardée en entier par ta clé '+p.nom+' ('+m+')._'});return}
        catch(e){pauseSpe(k,e);JN.log('video_comprise',{nom:p.nom,modele:m,ok:false,msg:String(e&&e.message||e).slice(0,120)})}}}
    if(att&&att.kind==='video'&&!att.img){
      // Images de la vidéo illisibles sur l'appareil et aucune clé n'a pu la regarder entière : sans images, on ne « devine » pas.
      // Seule exception : une question sur ce qui est DIT (la bande son suffit).
      const surLeSon=/\b(dit|disent|dis|parle|parlent|raconte|paroles?|entend\w*|transcri\w*|son|audio|chant\w*|musique|voix)\b/.test(nm(raw));
      if(!(surLeSon&&att.text)){dire(c,{p:'local',err:1,c:'Je n\'arrive pas à lire les images de cette vidéo sur ton appareil et aucune de tes clés n\'a pu la regarder en entier. Sans les images, je préfère ne pas deviner. Essaie une vidéo plus courte (moins de 18 Mo), ou ajoute une clé Google Gemini, qui sait regarder une vidéo entière.'+(att.text?' Je peux en revanche te dire ce qui y est dit : demande-le-moi.':'')});return}
      texte=raw+'\n\n[Vidéo « '+att.name+' » : seule la bande son est disponible. Transcription : « '+compresser({name:'audio.txt',text:att.text,question:raw,budget:4000}).text+' »]';fichier=null}
    else if(att&&att.kind==='video'){
      // Vidéo : la mosaïque d'images clés va à une IA qui voit, avec la transcription de la bande son.
      const dur=att.duree?Math.floor(att.duree/60)+' min '+String(Math.round(att.duree%60)).padStart(2,'0')+' s':'';
      texte=raw+'\n\n[Vidéo « '+att.name+' »'+(dur?' ('+dur+')':'')+' : l\'image jointe est une mosaïque de 6 images clés, dans l\'ordre chronologique (le temps est indiqué sur chacune).'+(att.text?' Transcription de la bande son : « '+compresser({name:'audio.txt',text:att.text,question:raw,budget:3000}).text+' »':' Pas de parole détectée dans la bande son.')+']';
      wait('Nexus regarde la vidéo…');fichier={name:att.name,kind:'image',text:'',img:att.img}}
    if(att&&att.kind!=='image'&&att.kind!=='video'){const large=/\b(resume|synthese|analyse|explique|traduis|corrige|relis|detaille|tout|entier|complet)\w*/.test(nm(raw));const cp=compresser({name:att.name,text:String(att.text||''),question:raw,budget:large?6000:3500});fichier={name:att.name,text:cp.text};JN.log('compression',{fichier:att.name,avant:cp.avant,apres:cp.apres,methode:cp.methode});if(att.donnee){const nd=nomData(att.name);donnees(c).set(nd,att.donnee);texte=raw+'\n\n[Le fichier complet est aussi disponible pour Python à l\'emplacement /data/'+nd+'. Pour des calculs, statistiques, tris ou graphiques sur ces données, écris un code Python complet (pandas, matplotlib) qui lit ce fichier : il sera exécuté sur l\'appareil de l\'utilisateur et le résultat affiché sous le code.]'}}
    if(att&&att.kind==='image'){wait('Nexus regarde l\'image…');fichier={name:att.name,kind:'image',text:'',img:att.img}}
    {const dF=TL&&TL.demandeDeFichier&&TL.demandeDeFichier(raw);if(dF&&dF.fmt)texte+='\n\n[Nexus crée lui-même le fichier ('+dF.fmt+') à partir de ta réponse et le propose au téléchargement : écris directement le contenu complet du document (titres, listes, tableaux en Markdown), sans phrase d\'introduction et sans dire que tu ne peux pas créer de fichier.]'}
    /* 3.7 : MÉTIER + OUTIL choisis automatiquement (jamais pour une petite phrase, ni à l'oral) ; consignes envoyées seulement ici */
    {let eq=null;try{if(!st.vocal&&!HL)eq=MET.choisirEquipe(raw,{assistant:st.asChoisi,assistants:[...ASSISTANTS,...assistantsPerso()],reglages:S.g('equipe',{}),image:!!(att&&att.kind==='image')})}catch{eq=null}
      st.equipe=eq;nx.skill=eq?{consignes:MET.consigneSkill(eq.skill)}:null;if(eq&&!eq.parUtilisateur&&!nx.assistant){nx.assistant=eq.metier;nx.assistantAuto=true}if(eq)JN.log('equipe',{metier:eq.metier.id,skill:eq.skill.id,auto:!eq.parUtilisateur})}
    const t1=Date.now();LASTVIA=null;
    const reflexionOn=(!!st.reflexion||c.mode==='approfondi')&&!(nm(raw).split(' ').length<=3&&(!dec||dec.cat==='conversation'));if(reflexionOn)wait('Mode approfondi : plusieurs IA travaillent…');st.flux='';let r=await nx.recevoirAutonome({texte,fichier,enLigne:!HL,contexteWeb:web,indice:enLigneVerifie||'',sansLocal:!HL,decision:dec||undefined,onToken:fluxRecevoir(tok),reflexion:reflexionOn});st.flux='';
    
    // Minuteur demandé et aucune IA joignable : l'appli le lance quand même (c'est une action demandée, pas une réponse inventée).
    if(r.panne&&!HL&&minDem&&vivant(tok)){const l2=await local(raw);if(l2){JN.log('reponse',{via:'local-secours',texte:l2});dire(c,{p:'local',c:l2});return}}
    if(att&&att.kind==='video'&&r.panne&&att.text&&vivant(tok)){
      // Aucune IA de vision : on répond à partir de la bande son seule, en le disant.
      r=await nx.recevoirAutonome({texte:raw+'\n\n(Seule la bande son de la vidéo est disponible, pas les images.)',fichier:{name:att.name+' (bande son)',text:compresser({name:'audio.txt',text:att.text,question:raw,budget:4000}).text},enLigne:navigator.onLine,onToken:fluxRecevoir(tok)});st.flux=''}
    if(att&&att.kind==='image'&&r.panne&&vivant(tok)){
      // Aucune IA ne peut voir l'image : on lit le texte qu'elle contient (gratuit, local), sans jamais inventer.
      let txt='';try{const T=await needTools();wait('Lecture du texte de l\'image…');txt=await T.ocrImage(att.file||att.img,p=>wait('Lecture du texte… '+p))}catch(e){L('ocr_error',{msg:String(e&&e.message||e).slice(0,120)})}
      if(!texteLisible(txt)){dire(c,{p:'local',err:1,pbtn:!puterOK?1:0,c:'Je n\'arrive pas à analyser cette image pour le moment : aucune IA capable de voir les images n\'est disponible'+(puterOK?'':' (le bouton ci-dessous en débloque gratuitement)')+' et je n\'y trouve pas de texte lisible. Réessaie plus tard.'});return}
      r=await nx.recevoirAutonome({texte:raw+'\n\n(Je ne peux pas voir l\'image, seulement le texte qu\'elle contient.)',fichier:{name:att.name+' (texte lu)',text:compresser({name:att.name,text:txt,question:raw,budget:2000}).text},enLigne:navigator.onLine})
    }
    if(r.panne&&webInfo&&webInfo.found&&vivant(tok)){
      // Plus aucune IA : on répond honnêtement avec ce que Wikipédia / DuckDuckGo ont trouvé, sans rien inventer.
      const p=[];if(webInfo.wiki)p.push('**'+webInfo.wiki.title+'** (Wikipédia) : '+webInfo.wiki.text);if(webInfo.ddg)p.push(webInfo.ddg.text+(webInfo.ddg.source?' (Source : '+webInfo.ddg.source+')':' (Source : DuckDuckGo)'));
      r={...r,texte:'Les IA sont momentanément indisponibles, mais voici ce que j\'ai trouvé :\n\n'+p.join('\n\n'),panne:false,chemin:'web-sources'};JN.log('reponse',{via:'web-sources'})
    }
    syncRate();S.s('memoires',nx.memoires);
    JN.log('resultat_corps',{chemin:r.chemin,intent:r.intent,bloque:r.bloque,champs:Object.keys(r),ms:Date.now()-t1,texte:r.texte});
    if(!vivant(tok))return;
    if(r.souvenirsGardes>0){S.s('memoires',nx.memoires);JN.log('memoire_ajout',{via:'ia',n:r.souvenirsGardes})}else if(r.souvenirs&&r.souvenirs.length)JN.log('souvenir_refuse',{n:r.souvenirs.length})
    if(r.outils&&r.outils.length&&!r.panne){if(await executerOutils(c,r,raw,tok))return}
    if(!srcs&&r.sources&&r.sources.length)srcs=r.sources;
    const loc=/^pharmacie-(local|sacoche)$/.test(r.chemin||''),err=!!r.bloque||/panne|quota|hors-ligne|refuse|invalide|nez-|fermee|vide/.test(r.chemin||'');
    dire(c,{p:loc?'local':'nexus',c:r.texte,err:err?1:0,...(err&&!puterOK&&!loc?{pbtn:1}:{}),...(!loc&&!err&&(LASTVIA||r.cache)?{via:LASTVIA||'cache'}:{}),...(r.reflexion?{reflexion:1}:{}),...(r.cache?{cache:1}:{}),...(!err&&srcs&&srcs.length?{src:srcs.slice(0,6)}:{}),...(!loc&&!err?{ms:Date.now()-t1,ia:LASTVIA||undefined,fn:(dec&&dec.f)||r.fonctionnalite||undefined,trace:r.trace||undefined,dcat:dec?dec.cat:undefined}:{}),...(!err&&r.choix&&r.choix.length?{choix:r.choix}:{}),...(err&&(r.chemin==='pharmacie-fermee'||r.kind==='network'||!navigator.onLine)?{reseau:1}:{})});
    if(!err&&!loc&&st.equipe){const m2=c.m[c.m.length-1],q=st.equipe;if(m2&&m2.r==='ai'&&!m2.err){m2.equipe={m:q.metier.nom,mi:q.metier.id,par:MET.parQui(q.metier),s:q.skill.nom,si:q.skill.id,...(q.parUtilisateur?{u:1}:{})};save();render()}}
    if(!err&&!loc)try{artefactApres(c,c.m.length-1,raw)}catch(e){L('artefact_erreur',{msg:String(e&&e.message||e).slice(0,160)})}
    if(!err&&!st.routineEnCours)notifier('Nexus a répondu',String(r.texte||'').replace(/[*#_`>|]/g,'').slice(0,140));
    if(!err&&vivant(tok)){const bl=blocsCode(r.texte),b=bl.findIndex(x=>EXE.langageExecutable(x.lg)==='python');if(b>=0&&(att&&att.donnee||donnees(c).size&&/\b(analyse|graphique|courbe|diagramme|histogramme|statistique|moyenne|tableau|donnees)\w*/.test(nm(raw))||/\b(execute|lance|fais tourner|teste|simule|trace)\w*|\bcode python\b.*\b(calcul|affiche)/.test(nm(raw))))executerBloc(c,c.m.length-1,b)}
  }catch(e){L('send_error',{msg:String(e&&e.message||e),pile:String(e&&e.stack||'').slice(0,600)});dire(c,{p:'local',err:1,c:'Un problème inattendu m\'a empêché de répondre. Réessaie ; si cela recommence, signale-le dans Réglages → Aide et contact.'})}
  finally{const ici=TACHES.has(tok)&&TACHES.get(tok).c===st.cur;finirTache(tok);nx.forcerIA=null;if(ici||!tacheAffichee()){$('#sb').innerHTML=st.busy?IC_STOP:IC_SEND;updSb();render()}}
}
// Recherche approfondie : plusieurs recherches complémentaires, lecture des meilleures pages, puis un rapport structuré et sourcé.
// Demande de CRÉATION d'image (verbe de création) / question SUR une image (voir, décrire…)
const CREER_IMG=/\b(dessine[rz]?|g[ée]n[èe]re[rz]?|cr[ée]e[rz]?|fabrique[rz]?|imagine[rz]?|produi[st]|r[ée]alise[rz]?|illustre[rz]?)\b|^\s*\/image\b|\b(fais|fait|faire)(?:[- ]moi)?\s+(?:une?|des|un autre|une autre)\s+(?:image|photo|dessin|illustration|logo|affiche|portrait|visuel)/i;
const VOIR_IMG=/\b(tu vois|vois[- ]tu|que vois|ce que tu vois|qu.?est.?ce que tu vois|d[ée]cri[st]|d[ée]crire|que repr[ée]sente|qu.?y a.?t.?il|analyse|regarde|qui est|c.?est quoi)\b[^.?!]{0,60}\b(photo|image|illustration|dessin|cr[ée]ation|visuel|tableau|capture)\b|\b(sur|dans|de)\s+(cette|la|l.|ton|ta)\s*(photo|image|illustration|dessin|cr[ée]ation|capture)\b|^\s*(qu.?est.?ce que tu vois|tu vois quoi|d[ée]cris(?:[- ]la)?|que vois[- ]tu)\b/i;
function derniereImage(c){const l=(c&&c.m||[]).slice(0,-1).slice(-8);for(let i=l.length-1;i>=0;i--){const m=l[i];if(m.r==='ai'&&m.img&&!m.err)return{src:m.img,nom:m.prompt?'image « '+String(m.prompt).slice(0,40)+' »':'image de la conversation'};if(m.r==='user'&&m.file&&m.file.kind==='image'&&(m.file.full||m.file.thumb))return{src:m.file.full||m.file.thumb,nom:m.file.name||'photo'}}return null}
// Fin de la conversation (avant le message en cours), pour comprendre une question de suite : « et en 2025 ? »
function contexteSujet(c){const l=(c&&c.m||[]).slice(0,-1).filter(m=>!m.err&&typeof m.c==='string'&&m.c.trim()).slice(-4);return l.map(m=>(m.r==='user'?'Utilisateur : ':'Nexus : ')+m.c.replace(/\s+/g,' ').slice(0,m.r==='user'?300:350)).join('\n')}
async function rechercheApprofondie(c,q,tok,T,mission=false){const dire=o=>{if(vivant(tok))say(c,o)};JN.log(mission?'mission':'recherche_approfondie',{});
  const E=(k,t)=>wait(mission?'Mission · étape '+k+'/3 : '+t:t);
  if(mission&&(!T||!navigator.onLine)){E(3,'je rédige ton dossier…');return missionFinale(c,q,tok,'',[],0)}
  E(1,mission?'je prépare les recherches…':'🔎 Recherche approfondie : je prépare les recherches…');
  // recherches inventées hors sujet (journal : « relativité générale » pour « Rien ») : écartées si elles n'ont aucun mot de la demande
  const cles=nm(q).split(' ').filter(w=>w.length>=4&&!/^(quel|quelle|quels|comment|pourquoi|faire|fais|peux|moi|dans|avec|pour|sont|est|cette|recherche)$/.test(w));
  // Question de suite : la question est d'abord rendue complète grâce à la conversation (sujet repris, ou nouveau sujet gardé tel quel)
  const ctxS=contexteSujet(c),sr=await nx.sousRequetes(q,mission?3:4,ctxS);if(!vivant(tok))return;
  const n0=mission?3:4,avecQ=!!ctxS&&sr.length>n0&&sr[0].split(' ').length>=4,q2=avecQ?sr[0]:q,subs=avecQ?sr.slice(1):sr; /* la question réécrite n'est prise que si l'IA a bien suivi le format */if(q2!==q)JN.log('recherche_question',{complete:q2});
  const cles2=q2!==q?nm(q2).split(' ').filter(w=>w.length>=4):cles;
  const qs=[q2,...subs.filter(x=>nm(x)!==nm(q2)&&(!cles2.length||nm(q2).split(' ').length>3||cles2.some(k=>nm(x).includes(k.slice(0,Math.max(4,k.length-2))))))].slice(0,mission?4:5);
  const webOk=!!cfCaps.web;E(1,qs.length+' recherches sur Internet…');if(webOk)audCompte('web');
  const res=await Promise.all(qs.map(x=>T.searchWeb(x,{timeout:9000,workerUrl:WORKER_URL,workerWebOk:webOk}).catch(()=>null)));if(!vivant(tok))return;
  const src=[],extrait=new Map();const ajoute=(t,u,x)=>{if(!/^https?:/i.test(u||''))return;if(!extrait.has(u)){src.push({t:t||u,u});extrait.set(u,'')}if(x&&extrait.get(u).length<1200)extrait.set(u,(extrait.get(u)+' '+x).trim())};
  for(const r of res){if(!r)continue;if(r.wiki)ajoute('Wikipédia — '+r.wiki.title,r.wiki.url,r.wiki.text);for(const w of r.web||[])ajoute(w.titre,w.url,w.extrait);if(r.ddg&&r.ddg.url)ajoute(r.ddg.source||'DuckDuckGo',r.ddg.url,r.ddg.text)}
  if(!src.length){if(mission){E(3,'je rédige ton dossier…');return missionFinale(c,q,tok,'',[],qs.length)}dire({p:'local',err:1,c:'Je n\'ai rien trouvé d\'exploitable sur Internet pour cette recherche. Essaie de reformuler ou de préciser le sujet.'});return}
  const S10=src.slice(0,10);
  if(cfV>=3){const cible=S10.filter(s=>!/duckduckgo\.com/i.test(s.u)).slice(0,mission?3:5);E(2,(mission?'je lis ':'📖 Lecture de ')+cible.length+' page'+(cible.length>1?'s':'')+'…');
    const pages=await Promise.all(cible.map(s=>T.readPage(WORKER_URL,s.u,10000).catch(()=>null)));if(!vivant(tok))return;
    pages.forEach((p,n)=>{if(p&&!p.erreur&&p.texte)extrait.set(cible[n].u,compresser({name:'page.html',text:p.texte,question:q,budget:1500}).text)})}
  const ctx='Sources trouvées (recherche approfondie) — numérotées :\n'+S10.map((s,n)=>'['+(n+1)+'] '+s.t+' ('+s.u+')\n'+(extrait.get(s.u)||'(pas d\'extrait)').slice(0,1600)).join('\n\n');
  if(mission){E(3,'je rédige ton dossier…');return missionFinale(c,q,tok,ctx,S10,qs.length)}
  wait('✍️ Rédaction du rapport…');st.flux='';LASTVIA=null;
  const r=await nx.recevoirAutonome({texte:q+(q2!==q?'\n(Question complète : '+q2+')':'')+'\n\n(Recherche approfondie : rédige un rapport complet et structuré en Markdown : une synthèse de 3 lignes, puis des sections avec titres, les chiffres clés, les points de vue divergents s\'il y en a, et une conclusion. Appuie chaque affirmation importante sur les sources en citant leur numéro entre crochets, comme [2]. N\'invente rien : si les sources ne disent pas quelque chose, dis-le.)',contexteWeb:ctx,budgetWeb:11000,enLigne:true,onToken:fluxRecevoir(tok),sansCache:true});st.flux='';
  syncRate();if(!vivant(tok))return;const err=!!r.bloque||!!r.panne;JN.log('resultat_corps',{chemin:r.chemin,recherche:true,sources:S10.length,texte:r.texte});
  dire({p:'nexus',c:r.texte,err:err?1:0,...(err?{}:{recherche:1,src:S10,ia:LASTVIA||undefined,nreq:qs.length})})}
// Fin d'une mission : un dossier complet et directement utilisable (plan, budget, cases à cocher, conseils)
async function missionFinale(c,q,tok,ctx,S10,nreq){const dire=o=>{if(vivant(tok))say(c,o)};st.flux='';LASTVIA=null;
  const consigne='\n\n(Mission : réalise entièrement cette demande pour l\'utilisateur et remets-lui un dossier complet et directement utilisable, en Markdown : 1) un résumé en 2 lignes ; 2) le plan d\'action étape par étape (ou jour par jour), avec horaires si utile ; 3) un budget estimé dans un tableau si c\'est pertinent ; 4) une liste de choses à faire ou à prévoir sous forme de cases à cocher « - [ ] … » ; 5) des conseils pratiques. '+(ctx?'Appuie-toi sur les sources numérotées pour les informations factuelles (prix, horaires, lieux) en citant leur numéro comme [2], et signale ce qui doit être vérifié.':'Signale ce qui doit être vérifié (prix, horaires, disponibilités).')+' Pose au plus une question à la fin si une information importante manque.)';
  const r=await nx.recevoirAutonome({texte:q+consigne,contexteWeb:ctx,budgetWeb:ctx?9000:0,enLigne:navigator.onLine,onToken:fluxRecevoir(tok),sansCache:true});st.flux='';
  syncRate();if(!vivant(tok))return;const err=!!r.bloque||!!r.panne;JN.log('resultat_corps',{chemin:r.chemin,mission:true,sources:S10.length,texte:r.texte});
  dire({p:'nexus',c:r.texte,err:err?1:0,...(err?{}:{mission:1,...(S10.length?{src:S10}:{}),ia:LASTVIA||undefined,nreq})});if(!err)notifier('Ta mission est prête',q.slice(0,90))}
const estMission=t=>{const n=nm(t);return n.length<400&&/^(?:peux[- ]tu |pourrais[- ]tu )?(?:organise|planifie|prepare|monte|concocte|programme|elabore)(?:[- ]moi| nous)? (?:un|une|mon|ma|mes|le|la|les|notre|nos|des)\b/.test(n)&&/\b(voyage|week[- ]?end|sejour|vacances|fete|anniversaire|soiree|mariage|demenagement|diner|repas|menu|semaine|programme|planning|projet|evenement|sortie|visite|road ?trip|itineraire|journee|rentree|budget|entrainement|revisions?|examen|potluck|bapteme|pique[- ]nique|apero)\b/.test(n)&&!/\b(mail|sms|texto|agenda|calendrier)\b/.test(n)};
// ---------- Actions : Nexus prépare, l'utilisateur valide dans SES applis (aucun accès à ses comptes) ----------
async function faireAction(c,ac,raw,tok){const dire=o=>{if(vivant(tok))say(c,o)};JN.log('action',{type:ac.type});
  if(ac.type==='itineraire'){dire({p:'local',c:'Itinéraire vers **'+ac.destination.replace(/[*_`]/g,'')+'**'+(ac.mode?' ('+{marche:'à pied',velo:'à vélo',voiture:'en voiture',transports:'en transports'}[ac.mode]+')':'')+'. Choisis ton appli de cartes :',action:{type:'itineraire',destination:ac.destination,mode:ac.mode||''}});return}
  if(ac.type==='appel'){dire({p:'local',c:'📞 Appeler le **'+ac.numero+'** ?',action:{type:'appel',numero:ac.numero}});return}
  if(!navigator.onLine){dire({p:'local',err:1,reseau:1,c:'Il me faut une connexion pour préparer ce '+({mail:'mail',sms:'SMS',agenda:'rendez-vous'}[ac.type])+'.'});return}
  wait({mail:'Nexus rédige ton mail…',sms:'Nexus rédige ton SMS…',agenda:'Nexus prépare l\'événement…'}[ac.type]);LASTVIA=null;
  const ctx=paires(c).slice(-2).map(p=>p.q+' → '+p.a).join('\n');
  let r;try{r=await nx.genererAction(ac.type,raw,{contexte:ctx})}catch(e){L('action_erreur',{type:ac.type,msg:String(e&&e.message||e).slice(0,100)});dire({p:'local',err:1,c:'Je n\'ai pas réussi à préparer '+({mail:'ce mail',sms:'ce SMS',agenda:'cet événement'}[ac.type])+' pour le moment. Réessaie dans un instant.'});return}
  if(!vivant(tok))return;const ia=r.transportId||LASTVIA||undefined;
  if(ac.type==='mail'){const dest=ac.destinataire||(String(r.destinataire||'').match(/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i)&&!/(example|exemple|domaine|domain|adresse|address|email|mail@|test@|xxx|proprietaire|nom\.prenom|prenom\.nom)/i.test(r.destinataire)?r.destinataire:'');
    dire({p:'nexus',c:'**Objet :** '+String(r.objet||'').replace(/\n/g,' ')+(dest?'\n**À :** '+dest:'')+'\n\n'+String(r.corps||'').trim(),action:{type:'mail',destinataire:dest,objet:String(r.objet||''),corps:String(r.corps||'')},ia});return}
  if(ac.type==='sms'){dire({p:'nexus',c:'💬 '+String(r.texte||'').trim(),action:{type:'sms',numero:ac.numero||'',texte:String(r.texte||'')},ia});return}
  const ev=ACT.normaliserEvenement(r);if(!ev){dire({p:'local',err:1,c:'Je n\'ai pas compris la date ou l\'heure de ce rendez-vous. Précise-les, par exemple : « Ajoute dentiste mardi 3 décembre à 14 h à mon agenda ».'});return}
  const fmt=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+(ev.journee?'':'T'+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'));
  dire({p:'nexus',c:'📅 **'+ev.titre.replace(/[*_`]/g,'')+'**\n🕒 '+ACT.decrireEvenement(ev)+(ev.lieu?'\n📍 '+ev.lieu:'')+(ev.notes?'\n📝 '+ev.notes:'')+(ev.rappelMinutes!==null?'\n🔔 Rappel '+ev.rappelMinutes+' min avant':''),action:{type:'agenda',titre:ev.titre,debut:fmt(ev.debut),fin:fmt(ev.fin),journee:ev.journee,lieu:ev.lieu,notes:ev.notes,rappelMinutes:ev.rappelMinutes},ia})}
// ---------- MINI-APPLIS ----------
const AP_H=new Map(),AP_LANCEES=new Set();
function themeAppli(){const cs=getComputedStyle(document.documentElement);return MA.couleursTheme(n=>cs.getPropertyValue(n))}
function trouverAppli(id){for(const c of st.convs)for(const m of c.m||[])if(m.appli&&m.appli.id===id)return m;return null}
function appliVivante(m,c){if(!m.appli)return false;if(AP_LANCEES.has(m.appli.id))return true;const l=[...(c||cur0()||{m:[]}).m].reverse().find(x=>x.appli);return l===m}
async function faireAppli(c,demande,tok,base=null,problemesConnus=null){
  const dire=o=>{if(vivant(tok))say(c,o)};JN.log('appli',{a:base?'modification':'creation'});
  if(!navigator.onLine){dire({p:'local',err:1,reseau:1,c:'Il me faut une connexion Internet pour '+(base?'modifier':'créer')+' une mini-appli.'});return}
  const etape=t=>{if(vivant(tok))wait(t)};LASTVIA=null;
  const th=themeAppli(),ctx=base?'':paires(c).slice(-3).map(p=>p.q+' → '+String(p.a).slice(0,700)).join('\n');
  let ia=null,dernier=0;
  // Réparer ou modifier : l'IA renvoie d'abord des retouches ciblées ; si elles ne s'appliquent pas proprement, elle réécrit tout.
  const appel=async(html0,probs,titreEtape,peaufiner=false)=>{etape(titreEtape);
    const go=async(ret)=>{const r=await nx.genererAppli(demande,{base:html0||'',problemes:probs,contexte:ctx,peaufiner,retouches:ret,onToken:t=>{const now=Date.now();if(now-dernier<250)return;dernier=now;const pc=Math.min(97,Math.max(3,Math.round(String(t).length/(ret?40:140))));etape(titreEtape.replace(/…$/,'')+' · '+pc+' %')}});ia=r.transportId||LASTVIA||ia;return r.texte};
    if(html0&&!peaufiner){let t=null;try{t=await go(true)}catch(e){L('appli_retouche',{msg:String(e&&e.message||e).slice(0,120)})}
      if(t){if(MA.contientRetouches(t)){const a=MA.appliquerRetouches(html0,t);JN.log('appli_retouche',{ok:!!a,n:a?a.n:0});if(a&&MA.extraireHtml('```html\n'+a.html+'\n```'))return a.html}else{const h=MA.extraireHtml(t);if(h)return h}}
      if(!vivant(tok))return null;etape(titreEtape.replace(/…$/,'')+' (version complète)…')}
    return MA.extraireHtml(await go(false))};
  let html=null;
  try{html=await appel(base?base.appli.html:'',problemesConnus,base?(problemesConnus?'Nexus répare ton appli…':'Nexus modifie ton appli…'):'Nexus écrit ton appli…')}catch(e){L('appli_erreur',{msg:String(e&&e.message||e).slice(0,120)})}
  if(!vivant(tok))return;
  if(!html){try{html=await appel(base?base.appli.html:'',problemesConnus,'Nexus recommence avec une autre approche…')}catch(e){L('appli_erreur',{msg:String(e&&e.message||e).slice(0,120)})}}
  if(!vivant(tok))return;
  if(!html){dire({p:'local',err:1,c:'Je n\'ai pas réussi à '+(base?'modifier':'créer')+' cette mini-appli pour le moment (les IA sont très demandées). Réessaie dans un instant.'});return}
  // Test automatique avant de montrer l'appli : chargement, page vide, erreurs, clic sur chaque bouton, débordement. Une correction au plus.
  let restants=[];
  for(let k=0;k<2;k++){
    etape(k?'Nexus vérifie la correction…':'Nexus teste ton appli (affichage, boutons, erreurs)…');
    const stat=MA.problemesStatiques(html).filter(p=>!/alert\/confirm\/prompt/.test(p)),rap=await MA.testerAppli(html,{theme:th});
    if(!vivant(tok))return;
    restants=[...stat,...rap.problemes];JN.log('appli_test',{essai:k+1,problemes:restants.length,detail:restants.join(' | ').slice(0,400)});
    if(!restants.length||k===1)break;
    let h2=null;try{h2=await appel(html,restants,'Nexus corrige '+(restants.length>1?restants.length+' petits problèmes trouvés':'un petit problème trouvé')+' pendant le test…')}catch{}
    if(!vivant(tok))return;if(!h2)break;html=h2}
  // PEAUFINAGE (création seulement) : une 2e passe améliore la 1re version ; gardée seulement si elle passe le test sans défaut
  if(!base&&!restants.length&&vivant(tok)&&nx.ecrivainRapideDispo()){let h3=null; // peaufinage seulement si une IA rapide est libre (sinon la 1re version, testée, est montrée tout de suite)
try{h3=await appel(html,null,'Nexus peaufine ton appli (finitions, contenu, design)…',true)}catch(e){L('appli_peaufinage',{msg:String(e&&e.message||e).slice(0,120)})}
    if(!vivant(tok))return;
    if(h3&&h3.length>=html.length*0.8){etape('Nexus vérifie la version peaufinée…');const p3=[...MA.problemesStatiques(h3).filter(p=>!/alert\/confirm\/prompt/.test(p)),...(await MA.testerAppli(h3,{theme:th})).problemes];if(!vivant(tok))return;JN.log('appli_peaufinage',{gardee:!p3.length,problemes:p3.length});if(!p3.length)html=h3}}
  const titre=MA.titreAppli(html,demande),id='ap'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  const etat=base&&base.appli&&base.appli.etat?base.appli.etat:null;
  nx.noterEchange(demande,'Mini-appli « '+titre+' » '+(base?'mise à jour':'créée')+' et affichée dans la conversation.');
  dire({p:'nexus',c:base?'**'+titre.replace(/[*_`]/g,'')+'** est à jour.':'Voici **'+titre.replace(/[*_`]/g,'')+'**, prête à utiliser ici même. Pour la changer, écris simplement ce que tu veux (par exemple « ajoute un chronomètre » ou « plus difficile »).',
    appli:{id,titre,html,etat,v:((base&&base.appli&&base.appli.v)||0)+1,verifiee:!restants.length,alerte:restants.slice(0,4),d:Date.now()},ia:ia||undefined});
  if(vivant(tok))notifier('Ta mini-appli est prête',titre);
  if(vivant(tok))try{artefactAppli(c,titre,html,!!base)}catch(e){L('artefact_erreur',{msg:String(e&&e.message||e).slice(0,160)})}}
function carteAppli(m,i,c){const a=m.appli,viv=appliVivante(m,c),B=(k,ico,t,lab)=>'<button type="button" class="b2 act'+(k==='applein'?' pri':'')+'" data-a="'+k+'" data-app="'+esc(a.id)+'" title="'+t+'" aria-label="'+t+'">'+ic(ico,16)+(lab?' '+lab:'')+'</button>';
  return'<div class="appli" data-cle="'+esc(a.id)+(viv?':v':':p')+'" data-app="'+esc(a.id)+'"><div class="appli-tete"><span class="appli-ic" aria-hidden="true">'+ic('appli',16)+'</span><b class="appli-titre">'+esc(a.titre)+'</b>'+(a.verifiee?'<span class="appli-ok" title="Affichage, boutons et absence d\'erreur vérifiés automatiquement">'+ic('ok',13)+' Testée</span>':'')+'<button type="button" class="appli-sortir" data-a="apsortir" data-app="'+esc(a.id)+'" title="Quitter le plein écran" aria-label="Quitter le plein écran">'+ic('reduire',18)+'</button></div>'
  +'<div class="appli-cadre">'+(viv?'<iframe class="appli-if" sandbox="allow-scripts allow-forms" data-app="'+esc(a.id)+'" title="Mini-appli : '+esc(a.titre)+'" style="height:'+Math.max(180,Math.min(AP_H.get(a.id)||420,maxAppli()))+'px"></iframe>':'<button type="button" class="appli-lancer" data-a="aplancer" data-app="'+esc(a.id)+'">'+ic('lecture',18)+' Ouvrir cette version</button>')+'</div>'
  +(a.alerte&&a.alerte.length?'<div class="appli-alerte" role="status">'+ic('aide',15)+'<span>Nexus a remarqué un petit défaut pendant le test.</span><button type="button" class="b2 act" data-a="aprepare" data-app="'+esc(a.id)+'">'+ic('outil',15)+' Réparer</button></div>':'')
  +'<div class="appli-bar">'+B('applein','agrandir','Plein écran','Plein écran')+B('apmodif','crayon','Modifier','Modifier')+'<span class="mplus"><button type="button" class="b2 act appli-plus" data-a="plus" title="Plus d\'actions" aria-label="Plus d\'actions sur l\'appli" aria-haspopup="true" aria-expanded="false">'+ic('plus',17)+'</button><span class="mmenu" role="menu" hidden>'+[['aprelancer','regenerer','Relancer l\'appli'],['apdl','telecharger','Télécharger (fichier .html)'],['apcode','code','Voir le code']].map(([k,ico,t])=>'<button type="button" role="menuitem" data-a="'+k+'" data-app="'+esc(a.id)+'">'+ic(ico,16)+'<span>'+t+'</span></button>').join('')+'</span></span></div></div>'}
function brancherApplis(){const c=cur0();if(!c)return;for(const f of document.querySelectorAll('#msgs iframe.appli-if:not([data-ok])')){const m=c.m.find(x=>x.appli&&x.appli.id===f.dataset.app);if(!m)continue;f.dataset.ok='1';f.srcdoc=MA.preparerDocument(m.appli.html,{id:m.appli.id,theme:themeAppli(),etat:m.appli.etat})}}
function hauteurAppli(f){const carte=f.closest('.appli');if(carte&&carte.classList.contains('plein')){f.style.height='';return}const h=AP_H.get(f.dataset.app)||420;f.style.height=Math.max(180,Math.min(h,maxAppli()))+'px'}
function maxAppli(){return Math.max(560,Math.round(innerHeight*1.5))}
addEventListener('message',e=>{const d=e.data;if(!d||typeof d!=='object'||typeof d.nexusAppli!=='string'||/^test-/.test(d.nexusAppli))return;
  const f=[...document.querySelectorAll('#msgs iframe.appli-if')].find(x=>x.contentWindow===e.source);if(!f||f.dataset.app!==d.nexusAppli)return;const id=d.nexusAppli;
  if(d.type==='hauteur'){const h=+d.h;if(h>0&&h<20000){AP_H.set(id,h);hauteurAppli(f)}}
  else if(d.type==='etat'&&d.etat&&typeof d.etat==='object'){const m=trouverAppli(id);if(!m)return;const e2={};let n=0,t=0;for(const[k,v]of Object.entries(d.etat)){if(typeof v!=='string'||n>=300)continue;t+=k.length+v.length;if(t>150000)break;e2[String(k).slice(0,200)]=v;n++}m.appli.etat=e2;save()}
  else if(d.type==='erreur'){const carte=f.closest('.appli');if(!carte||carte.querySelector('.appli-alerte'))return;carte.dataset.err=String(d.message||'').slice(0,300);JN.log('appli_erreur_utilisation',{msg:carte.dataset.err});
    const z=document.createElement('div');z.className='appli-alerte';z.setAttribute('role','status');z.innerHTML=ic('aide',15)+'<span>Un petit souci est apparu dans l\'appli.</span><button type="button" class="b2 act" data-a="aprepare" data-app="'+esc(id)+'">'+ic('outil',15)+' Réparer</button>';carte.querySelector('.appli-bar').before(z)}});
// Changement de thème (clair / sombre / couleurs) : les applis ouvertes suivent tout de suite, sans redémarrer.
{let dernier='';const suivre=()=>{const th=themeAppli(),k=JSON.stringify(th);if(k===dernier)return;dernier=k;const v=MA.variablesTheme(th);for(const f of document.querySelectorAll('#msgs iframe.appli-if'))try{f.contentWindow.postMessage({nexusTheme:v,sombre:th.sombre},'*')}catch{}};new MutationObserver(()=>setTimeout(suivre,30)).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-dark']});try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>setTimeout(suivre,30))}catch{}}
function pleinEcranAppli(carte,on){if(!carte)return;carte.classList.toggle('plein',on);document.documentElement.classList.toggle('appli-plein',on&&!!document.querySelector('.appli.plein'));const f=carte.querySelector('iframe');if(f)hauteurAppli(f);const b=carte.querySelector(on?'.appli-sortir':'[data-a="applein"]');if(b)b.focus();if(on)JN.log('appli_plein_ecran',{})}
async function gererAppli(a,id,b){fermerMenus();const m=trouverAppli(id);if(!m)return;const carte=b.closest('.appli');
  if(a==='applein')pleinEcranAppli(carte,true);
  else if(a==='apsortir')pleinEcranAppli(carte,false);
  else if(a==='aplancer'){AP_LANCEES.add(id);render()}
  else if(a==='aprelancer'){const f=carte&&carte.querySelector('iframe');if(f){f.removeAttribute('data-ok');brancherApplis()}}
  else if(a==='apmodif'){if(st.busy)return;st.apBase=id;preremplir('Modifie l\'appli : ')}
  else if(a==='aprepare'){if(st.busy)return;const pb=(carte&&carte.dataset.err)||(m.appli.alerte||[]).join(' ; ')||'un défaut';st.apBase=id;send('Corrige ce problème de l\'appli : '+pb)}
  else if(a==='apdl'){try{const T=await needTools(),nom=(m.appli.titre||'mini-appli').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,50)||'mini-appli';const res=await T.saveBlob(new Blob([MA.documentAutonome(m.appli.html,themeAppli())],{type:'text/html;charset=utf-8'}),nom+'.html');if(res!=='cancel')toast('Fichier prêt : '+nom+'.html (il s\'ouvre dans n\'importe quel navigateur)')}catch{toast('Téléchargement impossible')}}
  else if(a==='apcode'){FR.hidden=false;FR.innerHTML='<div class="frb"><h2>Code de « '+esc(m.appli.titre)+' »</h2><p class="note">Un seul fichier HTML, CSS et JavaScript, '+Math.round(m.appli.html.length/1000)+' Ko. Tu peux le copier, ou télécharger l\'appli pour l\'ouvrir dans un navigateur.</p><pre class="appli-code"><code>'+esc(m.appli.html)+'</code></pre><div class="frrow"><button class="b2 pri" data-a="apcopier" data-app="'+esc(id)+'">'+ic('copier',16)+' Copier le code</button><button class="b2" data-a="frclose">Fermer</button></div></div>'}}
// Mise à jour de la conversation SANS recharger les mini-applis déjà ouvertes (une partie en cours n'est jamais perdue).
function morph(parent,html){const anciens=new Map();for(const x of parent.children)if(x.dataset&&x.dataset.cle)anciens.set(x.dataset.cle,x);
  if(!anciens.size){parent.innerHTML=html;return}
  const tpl=document.createElement('template');tpl.innerHTML=html;const nouveaux=[...tpl.content.childNodes];
  const gardes=new Set(nouveaux.filter(n=>n.nodeType===1&&n.dataset&&n.dataset.cle&&anciens.has(n.dataset.cle)).map(n=>n.dataset.cle));
  for(const x of [...parent.childNodes])if(!(x.nodeType===1&&x.dataset&&x.dataset.cle&&gardes.has(x.dataset.cle)))x.remove();
  let pos=null;for(const n of nouveaux){if(n.nodeType===1&&n.dataset&&n.dataset.cle&&gardes.has(n.dataset.cle)){const v=anciens.get(n.dataset.cle);if(v.tagName===n.tagName&&!v.classList.contains('appli')){v.className=n.className;morph(v,n.innerHTML)}pos=v;continue}
    if(pos)pos.after(n);else parent.prepend(n);pos=n}}
// ---------- Bibliothèque de prompts (prompts.js) + prompts de l'utilisateur, gardés sur l'appareil ----------
let PR=null;const mesPrompts=()=>S.g('mesprompts',[]);
async function ouvrirPrompts(cat=null,q=''){try{PR=PR||await import('./prompts.js')}catch{toast('Bibliothèque indisponible pour le moment');return}JN.log('prompts',{cat});
  const perso=mesPrompts().map((x,j)=>({c:'Mes prompts',t:x.t,p:x.p,j})),tous=[...perso,...PR.PROMPTS],cats=[...(perso.length?['Mes prompts']:[]),...PR.CATEGORIES];
  const l=PR.chercherPrompts(q,cat?tous.filter(x=>x.c===cat):tous),saisie=String($('#in').value||'').trim();
  FR.hidden=false;FR.innerHTML='<div class="frb pr-boite"><h2>Bibliothèque de prompts</h2><input id="pr-q" type="search" placeholder="Rechercher (ex. mail, quiz, voyage)…" aria-label="Rechercher un prompt" value="'+esc(q)+'">'
    +'<div class="pr-cats" role="group" aria-label="Catégories"><button type="button" class="b2'+(!cat?' pri':'')+'" data-a="prcat" data-c="">Tout</button>'+cats.map(x=>'<button type="button" class="b2'+(cat===x?' pri':'')+'" data-a="prcat" data-c="'+esc(x)+'">'+esc(x)+'</button>').join('')+'</div>'
    +'<div class="pr-liste">'+(l.length?l.map(x=>'<div class="pr-item"><button type="button" class="pr-choisir" data-a="prpick" data-p="'+esc(x.p)+'"><b>'+esc(x.t)+'</b><small>'+esc(x.c)+' · '+esc(x.p.replace(/\s+/g,' ').slice(0,110))+'</small></button>'+(x.j!=null?'<button type="button" class="ib" data-a="prdel" data-j="'+x.j+'" title="Supprimer ce prompt" aria-label="Supprimer le prompt '+esc(x.t)+'">'+ic('corbeille',16)+'</button>':'')+'</div>').join(''):'<p class="note">Aucun prompt ne correspond.</p>')+'</div>'
    +(saisie?'<button type="button" class="b2" data-a="pradd">'+ic('signet',15)+' Enregistrer mon message actuel comme prompt</button>':'<button type="button" class="b2" data-a="prnouv">'+ic('signet',15)+' Nouveau prompt</button>')
    +'<button class="b2" data-a="frclose">Fermer</button></div>';
  const i=document.getElementById('pr-q');if(i){i.oninput=()=>{clearTimeout(i._t);i._t=setTimeout(()=>{ouvrirPrompts(cat,i.value);const j=document.getElementById('pr-q');if(j){j.focus();try{j.setSelectionRange(j.value.length,j.value.length)}catch{}}},180)};}
  ouvrirPrompts.etat={cat,q}}
// ---------- Exporter une conversation entière (Markdown, PDF, Word, texte, JSON structuré) ----------
async function exporterConversation(c){if(!c||!c.m.length)return toast('Conversation vide');st.dlm={c:texteConv(c),conv:c};
  g('dlbox').innerHTML='<div class="set-title" style="margin-bottom:8px">Exporter la conversation</div>'+[['md','Markdown (.md)'],['pdf','PDF (.pdf)'],['docx','Word (.docx)'],['txt','Texte (.txt)'],['convjson','Données (.json)']].map(([f,t])=>'<button class="b2" data-fmt="'+f+'">'+t+'</button>').join('')+'<button class="b2" data-fmt="">Fermer</button>';g('dlmenu').style.display='flex';JN.log('export_conv',{n:c.m.length})}
async function faireComparaison(c,q,tok,aveugle,dec=null){const dire=o=>{if(vivant(tok))say(c,o)};JN.log('comparaison',{aveugle});
  wait(aveugle?'Deux IA anonymes répondent…':'Les IA répondent en même temps…',tok);let res;
  try{if(!dec){try{dec=await Promise.race([nx.decider(q,{}),new Promise(r=>setTimeout(()=>r(null),4000))])}catch{dec=null}}res=await nx.comparerIA(q,{n:aveugle?2:3,decision:dec||undefined})}catch(e){dire({p:'local',err:1,c:e&&e.kind==='pas_assez'?e.message:'Je n\'ai pas pu lancer la comparaison pour le moment. Réessaie dans un instant.'});return}
  if(!vivant(tok))return;let reps=res.reps.map(r=>({id:r.id,c:r.texte,ms:r.ms,...(r.erreur?{err:r.erreur}:{})}));
  if(aveugle)for(let i=reps.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[reps[i],reps[j]]=[reps[j],reps[i]]}
  const ok=reps.filter(r=>!r.err);if(!ok.length){dire({p:'local',err:1,c:'Aucune des IA n\'a pu répondre pour le moment. Réessaie dans un instant.'});return}
  JN.log('comparaison_ok',{ids:reps.map(r=>r.id),erreurs:reps.filter(r=>r.err).length});
  dire({p:'nexus',c:ok[0].c,cmp:{aveugle,f:res.fonctionnalite,reps,gagnant:null}})}
// Vote dans une comparaison : la gagnante gagne un point pour ce type de demande, les autres perdent un demi-point.
function voteComparaison(c,m,k){const x=m.cmp;if(!x||x.gagnant!=null||!x.reps[k]||x.reps[k].err)return;x.gagnant=k;const A=nx.annuaire;
  x.reps.forEach((r,j)=>{if(r.err)return;if(j===k)A.noterAvis(r.id,x.f,1,0);else A.noterAvis(r.id,x.f,0,.5)});
  m.c=x.reps[k].c;{const e=nx.echanges&&nx.echanges[nx.echanges.length-1];if(e)e.a=String(m.c).slice(0,6000)}
  JN.log('comparaison_vote',{aveugle:x.aveugle,gagnant:x.reps[k].id,autres:x.reps.filter((r,j)=>j!==k).map(r=>r.id)});save();render();
  if(x.aveugle)toast('🏆 Tu as préféré '+nomCourt(x.reps[k].id)+'. Nexus s\'en souviendra pour choisir ses IA.');else toast('Merci ! Nexus s\'en souviendra pour choisir ses IA.')}
function htmlComparaison(m,i){const x=m.cmp,fini=x.gagnant!=null;
  return'<div class="cmp">'+x.reps.map((r,k)=>'<div class="cmp-carte'+(x.gagnant===k?' gagne':'')+'"><div class="cmp-tete">'+(x.aveugle&&!fini?'IA '+'ABCD'[k]:esc(nomCourt(r.id)))+(r.ms&&!r.err?' · '+(r.ms/1000).toFixed(1).replace('.',',')+' s':'')+'</div><div class="cmp-corps">'+(r.err?'<p class="cmp-err">'+esc(r.err)+'</p>':md(r.c))+'</div>'+(!fini&&!r.err?'<button type="button" class="b2 act pri" data-a="cmpvote" data-i="'+i+'" data-k="'+k+'">'+ic('ok',15)+' La meilleure</button>':(x.gagnant===k?'<div class="cmp-gagne">🏆 Ton choix</div>':''))+'</div>').join('')+'</div>'+(!fini?'<p class="cmp-note">'+(x.aveugle?'Lis les deux réponses sans savoir qui les a écrites, puis choisis : les noms apparaîtront après ton vote.':'Choisis la meilleure : ton vote aide Nexus à mieux choisir ses IA.')+'</p>':'')}
// Vote 👍/👎 sur une réponse : appris par le routeur pour l'IA qui l'a écrite et le type de demande (annule l'ancien vote).
function avisIA(m,bon,mauvais){const id=m&&(m.ia||m.via);if(!id||id==='cache'||m.p==='local')return;const f=m.fn||'general',A=nx.annuaire;
  if(m.good)A.noterAvis(id,f,-1,0);if(m.bad)A.noterAvis(id,f,0,-1);if(bon)A.noterAvis(id,f,1,0);if(mauvais)A.noterAvis(id,f,0,1);JN.log('avis_ia',{id,f,bon,mauvais})}
function boutonsAction(m,i){const a=m.action;if(!a)return'';const L=(href,t,ico,pri,nouv)=>'<a class="b2 act'+(pri?' pri':'')+'" href="'+esc(href)+'"'+(nouv?' target="_blank" rel="noopener"':'')+'>'+ic(ico,16)+' '+t+'</a>',B=(k,t,ico,pri)=>'<button type="button" class="b2 act'+(pri?' pri':'')+'" data-a="'+k+'" data-i="'+i+'">'+ic(ico,16)+' '+t+'</button>';
  if(a.type==='mail')return'<div class="actions-nx">'+L(ACT.lienMail(a),'Ouvrir dans ma messagerie','partager',1)+B('cp','Copier','copier')+'</div><div class="act-note">Rien n\'est envoyé sans toi : le mail s\'ouvre dans ta messagerie, tu le relis et tu l\'envoies.</div>';
  if(a.type==='sms')return'<div class="actions-nx">'+L(ACT.lienSms({numero:a.numero,texte:a.texte,ios:plat()==='ios'}),'Ouvrir dans mes SMS','partager',1)+B('cp','Copier','copier')+'</div><div class="act-note">Rien n\'est envoyé sans toi : choisis le contact dans tes SMS, puis envoie.</div>';
  if(a.type==='appel')return'<div class="actions-nx">'+L(ACT.lienAppel(a.numero),'Appeler','ecouter',1)+'</div>';
  if(a.type==='itineraire'){const l=ACT.liensItineraire(a.destination,a.mode);return'<div class="actions-nx">'+(plat()==='ios'?L(l.plans,'Plans','carte',1,1)+L(l.google,'Google Maps','carte',0,1):L(l.google,'Google Maps','carte',1,1)+L(l.plans,'Plans','carte',0,1))+L(l.waze,'Waze','carte',0,1)+'</div>'}
  if(a.type==='agenda'){const ev=ACT.normaliserEvenement(a);if(!ev)return'';return'<div class="actions-nx">'+B('ics','Ajouter à mon agenda','calendrier',1)+L(ACT.lienGoogleAgenda(ev),'Google Agenda','calendrier',0,1)+'</div><div class="act-note">L\'événement est créé sur ton appareil : ton agenda te demande de confirmer.</div>'}
  return''}
async function ajouterAgenda(m){const ev=ACT.normaliserEvenement(m.action);if(!ev){toast('Événement illisible');return}const blob=new Blob([ACT.creerIcs(ev)],{type:'text/calendar;charset=utf-8'});
  try{const T=await needTools();const res=await T.saveBlob(blob,(ev.titre.replace(/[^\w\u00C0-\u017F -]/g,'').trim().slice(0,40)||'evenement')+'.ics');toast(res==='cancel'?'Annulé':'Ouvre le fichier pour l\'ajouter à ton agenda')}catch{const u=URL.createObjectURL(blob);location.href=u}JN.log('action',{type:'agenda_ajout'})}
// ---------- Cases à cocher des listes (« - [ ] … ») : cochées d'un geste, gardées dans la conversation ----------
function basculerCoche(txt,n){const parts=String(txt).split(/(```[\s\S]*?```)/);let k=0,fait=false;
  for(let j=0;j<parts.length&&!fait;j+=2)parts[j]=parts[j].replace(/^([ \t]*[-*+][ \t]+\[)( |x|X)(\])/gm,(x,a,v,b)=>{if(fait||k++!==n)return x;fait=true;return a+(v===' '?'x':' ')+b});return parts.join('')}
// ---------- Notifications : une tâche longue est finie alors que Nexus est en arrière-plan ----------
function demanderNotifications(){try{if('Notification' in window&&Notification.permission==='default')Notification.requestPermission().catch(()=>{})}catch{}}
function notifier(titre,corps){try{if(!('Notification' in window)||Notification.permission!=='granted'||!document.hidden)return;const o={body:String(corps||'').slice(0,140),icon:'icon-192.png',badge:'icon-192.png',tag:'nexus-'+Date.now()};
  if(navigator.serviceWorker&&navigator.serviceWorker.controller)navigator.serviceWorker.ready.then(r=>r.showNotification(titre,o)).catch(()=>{try{new Notification(titre,o)}catch{}});else new Notification(titre,o)}catch{}}
// ---------- Routines : chaque jour à l'heure choisie, quand l'utilisateur ouvre Nexus (tout reste sur l'appareil) ----------
const routines=()=>{const l=S.g('routines',[]);return Array.isArray(l)?l:[]};
async function lancerRoutines(){if(st.busy||!navigator.onLine||st.routineEnCours)return;const l=routines(),due=l.find(r=>ACT.routineDue(r));if(!due)return;
  if($('#in').value.trim()||document.querySelector('#doc,#vocal')||(FR&&!FR.hidden))return;st.routineEnCours=1;
  try{due.derniere=ACT.jourCle();S.s('routines',l);JN.log('routine',{a:'lancement'});newChat();const c=cur();c.t='Routine · '+due.demande.slice(0,40);save();await send(due.demande);
    const m=cur0()&&cur0().m[cur0().m.length-1];if(m&&m.r==='ai'&&!m.err)notifier('Ta routine est prête',due.demande)}finally{st.routineEnCours=0}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(lancerRoutines,1500)});
pret.then(()=>setTimeout(lancerRoutines,2500)).catch(()=>{});
// « Redemander à une autre IA » : on écarte l'IA qui vient de répondre, puis on repose la question.
async function reask(i){
  if(st.busy)return;const c=cur0(),m=c&&c.m[i];if(!m||!m.via)return;let q=i-1;while(q>=0&&c.m[q].r!=='user')q--;if(q<0)return;
  nx.instructionsPerso=String(S.g('instructions','')||'');{const p=projetDe(cur0());nx.projet=p?{nom:p.nom,notes:p.notes||''}:null}
  const prev=m.via,question=preparerAssistant(c.m[q].c);const tok=demarrerTache(c,'Nexus cherche une autre réponse…');render();JN.log('redemander',{ecarte:prev,question});
  const off=entrees().filter(e=>e.id===prev);off.forEach(e=>nx.desactiverTransport(e.id));
  try{
    try{nx.cache&&nx.cache.clear&&nx.cache.clear()}catch{}
    if(!actifs().length){(vivant(tok)?say:()=>{})(c,{p:'local',err:1,c:'Aucune autre IA n\'est disponible pour le moment.'});return}
    LASTVIA=null;st.flux='';const r=await nx.recevoirAutonome({texte:question,fichier:null,enLigne:navigator.onLine,onToken:fluxRecevoir(tok),sansCache:true});st.flux='';syncRate();
    JN.log('resultat_corps',{chemin:r.chemin,redemande:true,texte:r.texte});
    const err=!!r.bloque||/panne|quota|hors-ligne|refuse|invalide|nez-|fermee|vide/.test(r.chemin||'');
    (vivant(tok)?say:()=>{})(c,{p:'nexus',c:r.texte,err:err?1:0,...(!err&&LASTVIA&&LASTVIA!==prev?{via:LASTVIA}:{})});
  }catch(e){L('reask_error',{msg:String(e&&e.message||e).slice(0,200)});(vivant(tok)?say:()=>{})(c,{p:'local',err:1,c:'Un problème inattendu m\'a empêché de répondre. Réessaie dans un instant.'})}
  finally{off.forEach(e=>nx.activerTransport(e.id));finirTache(tok);render()}
}

// ---------- Réglages ----------
const memHtml=()=>nx.memoires.length?nx.memoires.map((x,i)=>'<div class="set-line"><b style="font-weight:400">'+esc(x.texte||x.t||'')+'</b><button class="ib" data-a="memdel" data-i="'+i+'" title="Oublier" aria-label="Oublier ce souvenir">✕</button></div>').join('')+'<button class="b2 r" data-a="memclr">Tout oublier</button>':'<div class="set-note">Rien de retenu pour l\'instant.</div>';
const slugp=m=>String(m).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const persoId=p=>'perso-'+slugp(p.nom||p.model);
const INP='style="width:100%;margin-top:6px;padding:10px;border-radius:10px;border:1px solid var(--line);font:inherit;background:var(--card);color:var(--tx)"';
const NOMS={cloudflare:'Cloudflare',puter:'Puter',groq:'Groq',openrouter:'OpenRouter'};
const nomFourn=f=>NOMS[f]||(String(f).startsWith('perso-')?((st.perso.find(p=>persoId(p)===f)||{}).nom||f.slice(6)):f);
function testHtml(){return st.tests.length?st.tests.map(t=>'<div class="set-line"><b style="font-weight:600">'+esc(t.nom)+'</b><span class="h">'+(t.enCours?'⏳ test en cours…':t.ok?'✅ répond · '+esc(t.d):(t.ok===null?'— '+esc(t.d):'❌ '+esc(t.d)))+'</span></div>').join(''):''}
// ---- Apparence : thème (Nexus / Acier / Neutre) et mode (clair / sombre / automatique) ----
const THEMES=[['nexus','Nexus','linear-gradient(135deg,#8b5cff,#c86bff)'],['acier','Acier','linear-gradient(135deg,#2f6fb0,#2a9d8f)'],['neutre','Neutre','linear-gradient(135deg,#2b2b2b,#9a9a9a)']];
function appliquerApparence(){
  const th=THEMES.some(x=>x[0]===S.g('theme','nexus'))?S.g('theme','nexus'):'nexus',mode=['light','dark','auto'].includes(S.g('mode','auto'))?S.g('mode','auto'):'auto';
  let dark=mode==='dark';try{if(mode==='auto')dark=matchMedia('(prefers-color-scheme: dark)').matches}catch{}
  const r=document.documentElement;r.setAttribute('data-theme',th);{const t=+S.g('taille',1);r.style.setProperty('--ech',[.9,1,1.12,1.25].includes(t)?t:1)}r.setAttribute('data-dark',dark?'1':'0');
  const mt=document.querySelector('meta[name="theme-color"]');if(mt){const c=getComputedStyle(r).getPropertyValue('--meta').trim();if(c)mt.setAttribute('content',c)}
  const b=$('#thb');if(b){b.title=dark?'Passer en mode clair':'Passer en mode sombre';b.innerHTML=dark?'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path></svg>':'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"></path></svg>'}
}
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(S.g('mode','auto')==='auto')appliquerApparence()})}catch{}
function apparenceHtml(){const th=S.g('theme','nexus'),mode=S.g('mode','auto');
  return '<div class="set-sub" style="margin-top:12px">Thème</div><div class="seg">'+THEMES.map(([k,n,g])=>'<button class="b2'+(th===k?' pri':'')+'" data-a="theme" data-k="'+k+'"><span class="dot" style="background:'+g+'"></span>'+n+'</button>').join('')+'</div><div class="set-sub">Mode</div><div class="seg">'+[['light','Clair'],['dark','Sombre'],['auto','Automatique']].map(([k,n])=>'<button class="b2'+(mode===k?' pri':'')+'" data-a="modeset" data-k="'+k+'">'+n+'</button>').join('')+'</div><div class="set-note">« Auto » suit le réglage de ton téléphone. Le bouton en haut à droite change aussi de mode.</div><div class="set-sub">Affichage</div><div class="seg">'+[[false,'Simple'],[true,'Expert']].map(([k,n])=>'<button class="b2'+(expert()===k?' pri':'')+'" data-a="expertset" data-k="'+(k?1:0)+'">'+n+'</button>').join('')+'</div><div class="set-note">« Expert » montre sous chaque réponse quelle IA a répondu, en combien de temps, et pourquoi Nexus l\'a choisie.</div><div class="set-sub">Taille du texte</div><div class="seg">'+[[.9,'Petit'],[1,'Normal'],[1.12,'Grand'],[1.25,'Très grand']].map(([k,n])=>'<button class="b2'+(+S.g('taille',1)===k?' pri':'')+'" data-a="taille" data-k="'+k+'" style="font-size:'+Math.round(14*k)+'px">'+n+'</button>').join('')+'</div>'}
// ---- Mesure d'audience anonyme : seulement des compteurs, sans contenu ni identifiant conservé (désactivable dans Réglages → Confidentialité et données) ----
const AUD={n:S.g('aud_n',{})};let audEnCours=false;
const audActif=()=>S.g('aud',true)!==false;
function audCompte(k,n=1){if(!audActif())return;AUD.n[k]=(AUD.n[k]||0)+n;S.s('aud_n',AUD.n)}
async function audPing(ouverture=false){
  if(!audActif()||!S.g('fr_ok',false)||audEnCours||!navigator.onLine||cfV<4||!cfCaps.audience)return;
  const n={...AUD.n},app=isStandalone(),inst=!S.g('inst_sent',false)&&(app||S.g('inst_evt',false));
  if(!ouverture&&!inst){if(!Object.values(n).some(v=>v>0))return;if(Date.now()-S.g('aud_t',0)<600e3)return}
  audEnCours=true;
  try{const r=await fetch(WORKER_URL,{method:'POST',headers:{'Content-Type':'application/json'},keepalive:true,body:JSON.stringify({action:'ping',device:deviceId(),plat:plat(),app,ouverture,installation:!!inst,n})});
    if(r.ok){S.s('aud_t',Date.now());for(const k of Object.keys(n))AUD.n[k]=Math.max(0,(AUD.n[k]||0)-n[k]);S.s('aud_n',AUD.n);if(inst)S.s('inst_sent',true);JN.log('audience',{ok:true,ouverture})}}
  catch{}finally{audEnCours=false}}
function audDemarrer(){if(Date.now()-S.g('aud_open_t',0)>6*3600e3){S.s('aud_open_t',Date.now());audPing(true)}else audPing(false)}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')audPing(false)});
appliquerApparence();
// ---- Installation sur l'écran d'accueil ----
const isStandalone=()=>{try{return matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||matchMedia('(display-mode: minimal-ui)').matches||navigator.standalone===true}catch{return false}};
const plat=()=>{const u=navigator.userAgent||'';if(/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1))return'ios';if(/Android/.test(u))return'android';return'autre'};
let promptInstall=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptInstall=e;JN.log('install_possible',{})});
addEventListener('appinstalled',()=>{promptInstall=null;S.s('inst_off',true);S.s('inst_evt',true);JN.log('app_installee',{});audPing(false)});
const installVisible=()=>!isStandalone()&&plat()!=='autre'&&!S.g('inst_off',false)&&Date.now()>S.g('inst_snooze',0);
function installHtml(){const u=navigator.userAgent||'',p=plat();
  if(p==='ios'){const safari=!/CriOS|FxiOS|EdgiOS|OPiOS/.test(u);return '<ol class="steps"><li>Touche le bouton <b>Partager</b> <span class="ico">⬆️</span> (le carré avec une flèche vers le haut), en bas de l\'écran'+(/iPad/.test(u)?' ou en haut':'')+'.</li><li>Fais défiler le menu et touche <b>« Sur l\'écran d\'accueil »</b>.</li><li>Touche <b>Ajouter</b>. Nexus apparaît alors comme une application : ouvre-le depuis son icône.</li></ol>'+(safari?'':'<p class="note">Tu utilises un autre navigateur que Safari : si « Sur l\'écran d\'accueil » n\'apparaît pas, ouvre cette page dans <b>Safari</b> et recommence.</p>')}
  return (promptInstall?'<button class="b2 pri" data-a="instnow">'+ic('installer',16)+' Installer Nexus maintenant</button><p class="note">ou à la main :</p>':'')+'<ol class="steps"><li>Touche le menu du navigateur <b>⋮</b> (trois points, en haut à droite'+(/SamsungBrowser/.test(u)?' ; sur Samsung Internet : le menu ≡ en bas':'')+').</li><li>Touche <b>« Installer l\'application »</b> (ou <b>« Ajouter à l\'écran d\'accueil »</b>).</li><li>Confirme. Nexus apparaît sur ton écran d\'accueil : ouvre-le depuis son icône.</li></ol>'}
// ---- Rapport technique anonyme (accord de l'utilisateur obligatoire) ----
function deviceId(){let d=S.g('did',''),t=S.g('did_t',0);if(d&&!t){t=Date.now();S.s('did_t',t)}if(d&&Date.now()-t>365*864e5)d='';if(!d){d=(crypto.randomUUID?crypto.randomUUID():'x'+Date.now().toString(36)+Math.random().toString(36).slice(2,12));S.s('did',d);S.s('did_t',Date.now())}return d}
function envInfo(){const u=navigator.userAgent||'',os=/iPhone|iPad|iPod/.test(u)?'iOS':/Android/.test(u)?'Android':/Windows/.test(u)?'Windows':/Mac OS X|Macintosh/.test(u)?'macOS':/Linux/.test(u)?'Linux':'?',ver=((u.match(/(?:OS|Android|Windows NT|Mac OS X) ([\d._]+)/)||[])[1]||'').replace(/_/g,'.').split('.').slice(0,2).join('.'),nav=/EdgA?\/|EdgiOS/.test(u)?'Edge':/SamsungBrowser/.test(u)?'Samsung':/OPR\//.test(u)?'Opera':/Firefox|FxiOS/.test(u)?'Firefox':/CriOS|Chrome/.test(u)?'Chrome':/Safari/.test(u)?'Safari':'?',nv=(u.match(/(?:Version|CriOS|Chrome|Firefox|FxiOS|EdgA?|EdgiOS)\/(\d+)/)||[])[1]||'';
  return{os,os_v:ver,nav,nav_v:nv,ecran:[screen.width,screen.height,+(devicePixelRatio||1).toFixed(2)],fenetre:[innerWidth,innerHeight],standalone:isStandalone(),langue:(navigator.language||'').slice(0,5),mem:navigator.deviceMemory||null,v:V}}
let envoiEnCours=false;
async function envoyerRapport(){
  if(envoiEnCours||S.g('tel',null)!==true||!navigator.onLine||cfV<3||!cfCaps.journal)return false;
  const jour=new Date().toISOString().slice(0,10);if(S.g('tel_day','')===jour)return false;
  envoiEnCours=true;
  try{const {entrees,dernier}=await JN.rapportAnonyme(S.g('tel_t',''));
    if(!entrees.length){S.s('tel_day',jour);return false}
    const r=await limite(fetch(WORKER_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'journal',device:deviceId(),v:V,env:envInfo(),entrees})}),15000);
    if(r.ok){S.s('tel_day',jour);S.s('tel_t',dernier);JN.log('rapport_envoye',{n:entrees.length});return true}
    JN.log('rapport_echec',{statut:r.status})}catch(e){JN.log('rapport_echec',{msg:String(e&&e.message||e).slice(0,80)})}finally{envoiEnCours=false}
  return false}
async function envoyerAvis(){
  const msg=(($('#fb-msg')||{}).value||'').trim();if(msg.length<3)return toast('Écris d\'abord ton message');
  if(!navigator.onLine)return toast('Pas de connexion : réessaie plus tard');if(cfV<3||!cfCaps.journal)return toast('L\'envoi n\'est pas disponible pour le moment');
  const b=$('#fb-go');b.disabled=true;
  try{const r=await limite(fetch(WORKER_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'feedback',device:deviceId(),v:V,categorie:($('#fb-cat')||{}).value||'autre',message:msg.slice(0,2000),contact:(($('#fb-ct')||{}).value||'').trim().slice(0,120)})}),15000);
    if(r.ok){$('#fb-msg').value='';toast('Merci ! Ton message a bien été envoyé.');JN.log('avis_envoye',{nom:($('#fb-cat')||{}).value})}
    else toast(r.status===429?'Trop de messages envoyés : réessaie plus tard':'Envoi impossible pour le moment')}
  catch(e){toast('Envoi impossible : vérifie ta connexion')}finally{b.disabled=false}}
function rset(){
st.legal=null;
const pu=nx.annuaire.fournisseurEnPause('puter'),m0=MODELES_PERSO[0],mail=LEGAL.contact;
const acc=(id,icn,t,s,b)=>'<details class="acc" data-acc="'+id+'"'+(st.acc[id]?' open':'')+'><summary><span class="acc-i">'+ic(icn,19)+'</span><span class="acc-t"><b>'+t+'</b><small>'+s+'</small></span><span class="acc-c" aria-hidden="true">›</span></summary><div class="acc-b">'+b+'</div></details>';
let h='<button class="b2" data-v="chat" style="margin-bottom:12px">← Retour au chat</button>';
let b='';
// 1. Apparence
h+=acc('app','palette','Apparence','Thème, mode sombre, taille du texte',apparenceHtml());
// 2. Personnalisation
b='<div class="set-note">Ce que Nexus doit savoir sur toi et la façon dont il doit répondre, pour <b>toutes</b> les conversations (ex. « Je suis prof de maths en collège. Réponds de façon concise, avec des exemples. »). Reste sur cet appareil.</div><textarea id="instr" maxlength="1500" rows="4" placeholder="Tes instructions…" aria-label="Instructions personnalisées" '+INP+'>'+esc(S.g('instructions',''))+'</textarea><button class="b2 pri" data-a="instrok">Enregistrer les instructions</button>'
 +'<div class="set-sub">Mes assistants</div>'+(assistantsPerso().length?assistantsPerso().map((a,k)=>'<div class="set-line"><b>'+esc(a.e+' '+a.nom)+'</b><button class="ib as-docs" data-a="asdocs" data-i="'+k+'" title="Documents de cet assistant" aria-label="Documents de '+esc(a.nom)+((a.docs||[]).length?' : '+a.docs.length:'')+'">'+ic('trombone',16)+((a.docs||[]).length?'<span class="nb">'+a.docs.length+'</span>':'')+'</button><button class="ib" data-a="asshare" data-i="'+k+'" title="Partager par un lien" aria-label="Partager '+esc(a.nom)+' par un lien">'+ic('partager',16)+'</button><button class="ib" data-a="asdel" data-i="'+k+'" title="Supprimer" aria-label="Supprimer '+esc(a.nom)+'">✕</button></div>').join(''):'<div class="set-note">Aucun pour l\'instant.</div>')
 +'<input id="as-e" maxlength="4" placeholder="Emoji (ex. 🎸)" aria-label="Emoji de l\'assistant" '+INP+'><input id="as-n" maxlength="40" placeholder="Nom (ex. Prof de guitare)" aria-label="Nom de l\'assistant" '+INP+'><textarea id="as-c" maxlength="1500" rows="3" placeholder="Son rôle et ses consignes (ex. Tu es un prof de guitare patient…)" aria-label="Consignes de l\'assistant" '+INP+'></textarea><button class="b2" data-a="asadd">Créer cet assistant</button>'
 +'<div class="set-sub">Ajouter un assistant reçu</div><div class="set-note">Colle ici le lien qu\'on t\'a envoyé (utile sur iPhone si le lien s\'ouvre dans Safari au lieu de l\'appli).</div><input id="as-lien" placeholder="Lien de l\'assistant (…#assistant=…)" aria-label="Lien d\'un assistant partagé" '+INP+'><button class="b2" data-a="aslien">Voir cet assistant</button>';
b+='<div class="set-sub">Mes routines</div>'+(routines().length?routines().map(r=>'<div class="set-line"><span style="flex:1"><b>'+esc(r.demande)+'</b><br><small class="h">'+esc(ACT.decrireRoutine(r))+'</small></span><button class="ib" data-a="rtdel" data-id="'+esc(r.id)+'" title="Supprimer" aria-label="Supprimer la routine '+esc(r.demande)+'">✕</button></div>').join(''):'<div class="set-note">Aucune pour l\'instant. Écris par exemple : « Chaque matin, fais-moi un résumé de l\'actualité ».</div>')+'<div class="set-note">Une routine se lance toute seule une fois par jour, quand tu ouvres Nexus après l\'heure prévue. Tout reste sur cet appareil.</div>';
h+=acc('perso','etincelles','Personnalisation','Tes consignes pour Nexus, tes assistants, tes routines',b);
h+=acc('equipe','equipe','Mon équipe (avancé)','Les métiers et les outils que Nexus choisit tout seul',blocEquipe());
// 4. Mémoire et voix
b='<div class="set-note">Nexus retient, sur cet appareil, ce que tu lui demandes de retenir et les informations durables que tu lui confies (prénom, ville, goûts…). Jamais un état passager ni un message que tu fais écrire pour quelqu\'un d\'autre. Tu peux tout effacer ici.</div>'+memHtml()+'<div class="set-sub">Voix de Nexus</div><div class="set-note">Nexus lit les réponses avec la voix de ton appareil (gratuit, hors connexion) et choisit seul la plus naturelle. '+conseilVoix()+' Seules les voix de France sont utilisées.</div><select id="voxsel" aria-label="Voix de lecture" '+INP+'><option value="">Voix de l\'appareil : automatique</option>'+voixTriees().map(v=>'<option value="'+esc(idVoix(v))+'"'+(idVoix(v)===voixNom||v.name===voixNom?' selected':'')+'>'+esc(nomVoix(v))+'</option>').join('')+optionsVoixPerso()+'</select><button class="b2" data-a="voxt">'+ic('ecouter',16)+' Écouter un exemple</button>';
h+=acc('mem','cerveau','Mémoire et voix','Ce que Nexus retient, voix de lecture',b);
// 5. Confidentialité et données
b='<label class="set-line sw" style="gap:10px"><input type="checkbox" id="aud-on"'+(audActif()?' checked':'')+'><span style="font-size:13px;flex:1">Mesure d\'audience <b>anonyme</b> : compter ma visite (aucun contenu, aucun identifiant conservé).</span></label>'
 +'<label class="set-line sw" style="gap:10px"><input type="checkbox" id="tel-on"'+(S.g('tel',null)===true?' checked':'')+'><span style="font-size:13px;flex:1">Envoyer chaque jour un <b>rapport technique anonyme</b> (erreurs, pannes d\'IA, type d\'appareil) pour aider à corriger Nexus. Jamais le contenu de tes messages.</span></label>'
 +'<div class="set-sub">Mes données</div><div class="set-note">Tout est stocké sur cet appareil. Tu peux l\'exporter ou tout effacer à tout moment.</div><button class="b2" data-a="dexp">'+ic('telecharger',16)+' Exporter mes données</button>'
 +'<div class="set-sub">Changer d\'appareil</div><div class="set-note">Copie tes conversations, projets, assistants, routines et souvenirs sur un autre téléphone ou ordinateur, sans compte : un fichier chiffré + un code.</div>'
 +'<button class="b2" data-a="trout">'+ic('partager',16)+' Transférer vers un autre appareil</button><button class="b2" data-a="trin">'+ic('telecharger',16)+' Recevoir depuis un autre appareil</button>'
 +'<div class="set-sub">Effacer</div><button class="b2 r" data-a="all">Tout effacer sur cet appareil</button>'
 +'<div class="legal-bas" style="margin:14px 0 0">'+ORDRE.map(k=>'<a href="#" data-a="leg" data-p="'+k+'">'+PAGES[k][0]+'</a>').join(' · ')+'</div>';
h+=acc('priv','cadenas','Confidentialité et données','Mesure d\'audience, rapport, export, effacement',b);
// 1. Aide
b='<button class="b2" data-v="guide">'+ic('aide',16)+' Ouvrir le guide</button><button class="b2" data-a="ccm">'+ic('etincelles',16)+' Comment Nexus fonctionne</button><button class="b2" data-a="revisite">Revoir la visite guidée</button>';
if(!isStandalone()&&plat()!=='autre')b+='<button class="b2" data-a="inst">'+ic('installer',16)+' Installer Nexus sur l\'écran d\'accueil</button>';
b+='<div class="set-sub">Une remarque, une idée ?</div><div class="set-note">Dis-nous ce qui ne va pas ou ce que tu aimerais. Ton message est envoyé à l\'éditeur de Nexus. N\'y mets pas d\'information personnelle ou sensible.</div><select id="fb-cat" aria-label="Type de message" '+INP+'><option value="suggestion">Suggestion</option><option value="probleme">Problème</option><option value="autre">Autre</option></select><textarea id="fb-msg" maxlength="2000" rows="4" placeholder="Ton message…" '+INP+'></textarea><input id="fb-ct" type="text" maxlength="120" placeholder="E-mail pour te répondre (facultatif)" autocomplete="off" '+INP+'><button class="b2 pri" id="fb-go" data-a="fbgo">Envoyer</button>';
if(mail)b+='<div class="set-note">Tu peux aussi écrire à <a href="mailto:'+esc(mail)+'">'+esc(mail)+'</a>.</div>';
h+=acc('aide','aide','Aide et contact','Guide, installation, remarque',b);
h+='<div class="set-groupe">Avancé</div>';
// Avancé : connexions IA
b='<div class="set-note">Facultatif : Nexus fonctionne sans rien régler ici.</div><div class="set-sub">Plus d\'IA gratuites avec Puter</div><div class="set-note">'+(puterOK?(pu&&pu.kind==='quota'?'Connecté. Ton crédit gratuit Puter semble épuisé pour le moment : Nexus utilise d\'autres IA en attendant.':'Connecté. Nexus utilise en priorité les crédits de ton compte Puter, ce qui économise les crédits partagés.'):'Puter est un service gratuit (sans carte bancaire) : en t\'y connectant, Nexus a accès à davantage d\'IA et répond plus souvent avec les plus performantes.')+'</div><button class="b2" data-a="pl">'+(puterOK?'Se déconnecter de Puter':'Se connecter à Puter (gratuit)')+'</button>';
b+='<div class="set-sub">Ta propre IA (clé API)</div><div class="set-note">Pour les connaisseurs : si tu as une clé API , Nexus l\'utilisera <b>en premier</b>, ce qui économise les crédits communs. Choisis ton fournisseur et colle ta clé : Nexus vérifie la clé, lit la liste de ses modèles, les examine, les garde tous et les classe lui-même par fonction, qualité, vitesse et fiabilité. Tu n\'as pas à choisir de modèle (laisse <b>*</b>) ; tu peux quand même en imposer un en écrivant son nom. Ta clé est gardée sur cet appareil ; si un fournisseur refuse les appels venant d\'un navigateur, l\'appel passe par le relais Nexus, sans que ta clé y soit enregistrée.</div><div id="paBox">';
st.perso.forEach((p,k)=>{b+='<div class="set-line"><label class="sw"><input type="checkbox" data-pa-on="'+k+'"'+(p.actif===false?'':' checked')+'></label><b>'+esc(p.nom||p.model)+'</b><small class="h">'+esc(p.model!=='*'?p.model:p.cat?'tous les modèles Nexus':(p.choix||[]).length+' modèles de conversation gardés'+(p.nbModeles?' (sur '+p.nbModeles+' au total)':''))+'</small><button class="ib" data-a="padel" data-i="'+k+'" title="Supprimer" aria-label="Supprimer cette IA">✕</button></div>'+(p.model==='*'&&!p.cat&&(p.choix||[]).length?'<div class="set-note pa-choix">'+p.choix.filter(x=>!x.nonExamine).slice(0,5).map(x=>esc(x.id)+' <i>('+esc(x.role)+(x.lat?', '+(x.lat/1000).toFixed(1).replace('.',',')+' s':'')+')</i>').join(' · ')+'</div>'+(p.choix.length>p.choix.filter(x=>!x.nonExamine).slice(0,5).length?'<details class="pa-tous"><summary>+ '+(p.choix.length-p.choix.filter(x=>!x.nonExamine).slice(0,5).length)+' autres modèles aussi utilisés (voir la liste)</summary><div class="set-note">'+[...p.choix.filter(x=>!x.nonExamine).slice(5),...p.choix.filter(x=>x.nonExamine)].map(x=>esc(x.id)+' <i>('+esc(x.nonExamine?'pas encore testé':x.role)+(x.lat&&!x.nonExamine?', '+(x.lat/1000).toFixed(1).replace('.',',')+' s':'')+')</i>').join(' · ')+'<br><i>Tous sont utilisables : Nexus prend à chaque demande le meilleur disponible, et mesure leur vitesse au fil de l\'usage.</i></div></details>':''):'')+(()=>{const f=modelesParFonction([...(p.ids||[]),...catalogueSupplementaire(p.url)]),l=[];if(f.images.length)l.push('<b>images</b> ('+esc(f.images.slice(0,2).join(', '))+(f.images.length>2?'…':'')+')');if(f.retouche.length)l.push('<b>retouche de photos</b>');if(f.transcription.length)l.push('<b>dictée et voix</b> ('+esc(f.transcription.slice(0,2).join(', '))+(f.transcription.length>2?'…':'')+')');if(f.video.length)l.push('<b>vidéos</b> ('+esc(f.video.slice(0,2).join(', '))+(f.video.length>2?'…':'')+')');if(f.musique.length)l.push('<b>musique</b> ('+esc(f.musique.slice(0,2).join(', '))+')');if(f.voix.length)l.push('<b>voix de lecture</b> (à choisir dans Mémoire et voix)');if(LIVE.sorteLive(p.url)&&LIVE.assistantsLive([{...p,actif:true}],modelesParFonction).length)l.push('<b>conversation vocale en direct</b> (au choix en lançant le mode vocal)');if(f.comprehensionVideo.length||(/generativelanguage/.test(p.url||'')&&modeleVideoGoogle(p.ids||[])))l.push('<b>vidéos regardées en entier</b> (images et son)');if(f.detection.length)l.push('<b>détecteur de contenus faits par IA</b> (pas encore utilisé par Nexus)');return l.length?'<div class="set-note">Sert aussi, en priorité, pour : '+l.join(' · ')+'.</div>':''})()+(p.probleme?'<div class="set-note" role="status" style="color:var(--err,#c62828)">⚠️ '+esc(p.probleme)+'</div>':'')});
b+='<div class="set-sub" style="margin-top:12px">Ajouter une IA</div><select id="pa-tpl" aria-label="Fournisseur de l\'IA à ajouter" '+INP+'>'+MODELES_PERSO.map((m,k)=>'<option value="'+k+'">'+esc(m.nom)+'</option>').join('')+'</select>'
 +'<input id="pa-nom" type="text" placeholder="Nom (ex. Mon Groq)" autocomplete="off" value="'+esc(m0.nom)+'" '+INP+'><input id="pa-url" type="url" placeholder="Adresse de l\'API (https://…)" autocomplete="off" value="'+esc(m0.url)+'" '+INP+'><input id="pa-key" type="password" placeholder="Clé API" autocomplete="off" '+INP+'><input id="pa-model" type="text" list="pa-dl" placeholder="Modèle" autocomplete="off" autocapitalize="off" value="'+esc(m0.model)+'" '+INP+'><datalist id="pa-dl">'+modelesDe(m0).map(x=>'<option value="'+esc(x)+'">').join('')+'</datalist>'
 +'<div class="set-note" id="pa-aide">Clé à créer sur : '+esc(m0.aide)+'</div><button class="b2" data-a="paadd">Ajouter cette IA</button></div>';
b+=registreHtml();
b+='<div class="set-sub">Vérifier les IA</div><button class="b2" data-a="tt" id="tt">Tester les IA</button><div id="tres">'+testHtml()+'</div><div class="set-note">Envoie simplement « 1 » à un modèle de chaque fournisseur pour vérifier qu\'il répond (coût minimal). Une panne d\'un seul modèle n\'écarte pas son fournisseur.</div>';
h+=acc('ia','robot','Connexions IA','Puter, ta propre clé, vérification',b);
// 6. Journal
b='<div class="set-note" id="jcount">…</div><div class="set-note">Tout ce qui se passe dans l\'app est enregistré sur ton appareil (y compris tes messages). Les clés sont masquées.</div><div class="j-row" data-a="vj"><span>'+ic('oeil',16)+'</span><b>Voir le journal</b><span>›</span></div><textarea id="rep" readonly placeholder="Le journal apparaît ici" style="display:none"></textarea><button class="b2" data-a="jdl">Télécharger le journal complet</button><button class="b2" data-a="jcp">Copier les 300 dernières lignes</button><button class="b2" data-a="jclr">Vider le journal</button>';
h+=acc('jrn','liste','Journal technique','Pour signaler un problème',b);
h+='<div class="legal-bas">NEXUS AI v'+V+'<br>Built with Llama'+(mail?'<br><a href="mailto:'+esc(mail)+'">'+esc(mail)+'</a>':'')+'</div>';
$('#v-set').innerHTML=h;setTimeout(majListeVoix,300);JN.count().then(n=>{const e=$('#jcount');if(e)e.textContent=n+' entrées enregistrées'});
}
$('#v-set').addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.acc)st.acc[d.dataset.acc]=d.open},true);
const modelesDe=m=>m.cat&&CATALOGUES[m.cat]?['*',...CATALOGUES[m.cat].map(x=>x[0])]:[];
async function tests(){const b=$('#tt');b.disabled=true;b.textContent='Test en cours…';await pret;const t00=Date.now();JN.log('test_ias',{debut:true});const A=nx.annuaire;
  // Par fournisseur : on essaie ses modèles du moins cher au plus cher (4 au plus) jusqu'à ce que l'un réponde.
  // Un modèle qui échoue est signalé au routage (écarté 24 h s'il est introuvable) : la conversation ne tombera plus dessus.
  const par={};for(const e of entrees().filter(e=>e.actif!==false&&!e.horsCatalogue&&!(e.fonctionnalites||[]).includes('vision'))){const f=A.fournisseurDe(e);(par[f]??=[]).push(e)}
  const taches=Object.entries(par).map(([f,l])=>[f,l.sort((a,b)=>(a.meta?.cout??5)-(b.meta?.cout??5)).filter(e=>!A.modeleEnPause(e)).slice(0,4)]).filter(([,l])=>l.length);
  const essai=async e=>{const ac2=new AbortController();return Promise.race([e.transport({fonctionnalite:e.fonctionnalites[0],messages:[{role:'user',content:'Dis bonjour en une phrase courte.'}],signal:ac2.signal,test:true}),new Promise((_,ko)=>setTimeout(()=>{ac2.abort();ko(Object.assign(new Error('délai dépassé (8 s)'),{status:408,kind:'timeout'}))},8000))])};
  const un=async([f,l])=>{const nom=nomFourn(f);let ecartes=0,der='';
    for(const e of l){const t0=Date.now();try{const r=await essai(e);if(r&&String(r.texte||'').trim()){A.leverPanneFournisseur(f);e.panneJusqua=0;const tx=String(r.texte),anglais=/\b(hello|hi there|the|you|your|what|how can i|help)\b/i.test(tx)&&!/\b(bonjour|salut|je|vous|tu|est|une?)\b/i.test(tx);return{nom,ok:true,d:((Date.now()-t0)/1000).toFixed(1)+' s'+(anglais?' · ⚠️ a répondu en anglais':'')+(ecartes?' · '+ecartes+' modèle(s) indisponible(s) écarté(s)':'')}}der='réponse vide';A.signalerEchec(e,Object.assign(new Error('Réponse vide'),{kind:'empty'}))}
      catch(x){der=String(x&&x.message||x);ecartes++;A.signalerEchec(e,x);if(A.fournisseurEnPause(f))break}}
    const conseil=/data policy|no endpoints/i.test(der)?' · OpenRouter : sur openrouter.ai → Settings → Privacy, autorise les modèles gratuits, sinon Nexus utilise les autres IA':/401|403|auth/i.test(der)?' · clé refusée (vérifie que tu l\'as bien copiée)':(/failed to fetch|load failed|networkerror/i.test(der)&&/^perso-/.test(f))?' · ce fournisseur bloque l\'appel direct depuis le navigateur ; mets à jour le relais Nexus (Worker) pour que ta clé fonctionne quand même':'';
    return{nom,ok:false,d:der.replace(/^.*?(\d{3})\s*:?\s*/,'erreur $1 : ').slice(0,90)+conseil}};
  // Tous les fournisseurs en même temps ; chaque résultat s'affiche dès qu'il arrive (on n'attend plus le plus lent).
  // Un fournisseur a 20 s au plus en tout (chaque modèle : 8 s), puis il est noté « trop lent ».
  st.tests=taches.map(([f])=>({nom:nomFourn(f),enCours:true}));const maj=()=>{const r=$('#tres');if(r)r.innerHTML=testHtml()};maj();
  await Promise.all(taches.map((t,i)=>Promise.race([un(t),new Promise(r=>setTimeout(()=>r({nom:nomFourn(t[0]),ok:false,d:'trop lent (plus de 20 s) : Nexus utilise les autres IA en attendant'}),20000))]).then(res=>{st.tests[i]=res;maj()})));
  if(!puterOK)st.tests.push({nom:'Puter',ok:null,d:'non connecté'});
  st.tests.push({nom:'Relais Nexus (Worker)',ok:cfV>=2,d:cfV>=2?'v'+cfV+(cfV>=3?' · Groq '+(cfCaps.groq?'✓':'—')+' · OpenRouter '+(cfCaps.openrouter?'✓':'—')+' · Web '+(cfCaps.web?'✓':'—')+' · Journal '+(cfCaps.journal?'✓':'—'):' (à mettre à jour)'):'indisponible'});
  const ep=Object.values(A.etatFournisseurs()).reduce((a,o)=>a+o.modelesEnPanne.length,0);if(ep)st.tests.push({nom:'Modèles écartés',ok:null,d:ep+' modèle(s) en pause temporaire (les autres du même fournisseur restent utilisés)'});
  st.tests.forEach(t=>JN.log('test_ia',{nom:t.nom,ok:t.ok,msg:t.d}));JN.log('test_ias',{fin:true,ms:Date.now()-t00});
  const r=$('#tres');if(r)r.innerHTML=testHtml();b.disabled=false;b.textContent='▶ Tester mes IA'}
$('#v-set').addEventListener('change',e=>{const t=e.target;
  if(t.id==='voxsel'){voixNom=t.value;S.s('voix',voixNom);return}
  if(t.id==='aud-on'){S.s('aud',t.checked);JN.log('audience_reglage',{etat:t.checked?'accepte':'refuse'});return}
  if(t.id==='tel-on'){S.s('tel',t.checked);JN.log('telemetrie',{etat:t.checked?'accepte':'refuse'});if(t.checked)envoyerRapport();return}
  if(t.id==='pa-tpl'){const m=MODELES_PERSO[+t.value];$('#pa-nom').value=m.nom==='Autre'?'':m.nom;$('#pa-url').value=m.url;$('#pa-model').value=m.model;$('#pa-dl').innerHTML=modelesDe(m).map(x=>'<option value="'+esc(x)+'">').join('');$('#pa-aide').textContent=m.aide?'Clé à créer sur : '+m.aide:'Indique l\'adresse de base de l\'API (elle se termine souvent par /v1).';return}
  if(t.dataset.paOn!==undefined){const p=st.perso[+t.dataset.paOn];if(p){p.actif=t.checked;if(t.checked&&p.probleme){delete p.examen;delete p.probleme}S.s('perso',st.perso);JN.log('perso_bascule',{nom:p.nom,actif:t.checked});const y=($('#v-set')||{}).scrollTop||0;configurer();rset();upd();const vs=$('#v-set');if(vs)vs.scrollTop=y;toast(p.nom+(t.checked?' activée':' désactivée'))}}});
$('#v-set').addEventListener('click',async e=>{const el=e.target.closest('[data-a]');const a=el?el.dataset.a:null;if(!a)return;
  if(a==='ccm'){commentCaMarche();return}if(a==='rtdel'){S.s('routines',routines().filter(r=>r.id!==el.dataset.id));toast('Routine supprimée');rset();return}if(a==='revisite'){view('chat');setTimeout(()=>visite(0),300);return}
  if(a==='theme'){S.s('theme',el.dataset.k);appliquerApparence();rset();return}
  if(a==='taille'){S.s('taille',+el.dataset.k);appliquerApparence();rset();return}
  if(a==='expertset'){S.s('expert',el.dataset.k==='1');JN.log('expert',{on:el.dataset.k==='1'});rset();render();return}
  if(a==='modeset'){S.s('mode',el.dataset.k);appliquerApparence();rset();return}
if(a==='pl'){if(puterOK){try{await window.puter.auth.signOut()}catch{}location.reload()}else puterConnexion()}
else if(a==='inst'){FR.hidden=false;FR.innerHTML='<div class="frb"><h2>Installer Nexus</h2>'+installHtml()+'<button class="b2" data-a="frclose">Fermer</button></div>'}
else if(a==='fbgo')envoyerAvis()
else if(a==='paadd'){try{nx.annuaire.limitesApprises={}}catch{} // clé ajoutée ou remplacée : on oublie les limites apprises
if(!peut('byok'))return toast('Les clés personnelles sont incluses dans les offres Pro et Ultra.');const nom=$('#pa-nom').value.trim()||MODELES_PERSO[+$('#pa-tpl').value].nom,url=$('#pa-url').value.trim(),key=$('#pa-key').value.trim(),model=$('#pa-model').value.trim();
  const tp=MODELES_PERSO[+$('#pa-tpl').value],cat=tp&&tp.cat&&url.replace(/\/+$/,'')===tp.url.replace(/\/+$/,'')?tp.cat:(tp&&tp.cat&&/TON_ACCOUNT_ID/.test(tp.url)?tp.cat:undefined);
  if(!/^https:\/\//i.test(url))return toast('L\'adresse doit commencer par https://');if(/TON_ACCOUNT_ID/.test(url))return toast('Remplace TON_ACCOUNT_ID par l\'identifiant de ton compte Cloudflare');if(key.length<8)return toast('Colle ta clé API');if(!model)return toast('Indique le modèle');
  if(st.perso.some(p=>persoId(p)===persoId({nom})))return toast('Une IA porte déjà ce nom');
  let extra={};
  if(model==='*'&&!cat){const bt=el;bt.disabled=true;bt.textContent='Vérification de la clé et recherche des modèles…';
    const defauts=tp&&url.replace(/\/+$/,'')===String(tp.url).replace(/\/+$/,'')&&Array.isArray(tp.defauts)?tp.defauts:null;
    try{let ids=defauts&&tp.sansListe?defauts.slice():null;const detail=new Map(),wu=cfCaps.byok?WORKER_URL:'';
      if(!ids){try{ids=await listerModelesPerso({url,apiKey:key,fetchFn:(...x)=>fetch(...x),workerUrl:wu,detail})}catch(e0){if(!defauts||(e0&&e0.kind==='auth'))throw e0;ids=[]}}
      if(!ids.length&&defauts)ids=defauts.slice();
      // EXAMEN : chaque modèle présélectionné répond à 3 questions vérifiables, chronométrées. Seuls ceux qui réussissent sont gardés.
      const cands=preselectionner(ids.map(id=>detail.get(id)||id));bt.textContent='Examen des modèles de '+nom+'…';
      const res=await examinerModeles({url,apiKey:key,ids:cands,fetchFn:(...x)=>fetch(...x),workerUrl:wu,surProgres:(n,t)=>{bt.textContent='Examen des modèles de '+nom+' : '+n+'/'+t}});
      const choix=equipeDepuisExamen(res);JN.log('perso_examen',{nom,n:ids.length,candidats:res.map(r=>({id:r.id,note:r.note,ms:r.ms,err:r.erreur?String(r.erreur).slice(0,80):undefined}))});
      const autresCap=modelesParFonction(ids.map(id=>detail.get(id)||id)),nCap=['images','retouche','video','musique','voix','transcription'].reduce((n,k)=>n+autresCap[k].length,0);
      if(!choix.length&&nCap){extra={choix:[],ids:ids.slice(0,400),nbModeles:ids.length,examen:Date.now(),v32:1};JN.log('perso_modeles',{nom,n:ids.length,choix:[],capacites:nCap})}
      else if(!choix.length){bt.disabled=false;bt.textContent='Ajouter cette IA';const msg=raisonEchecExamen(res,nom);const z=$('#pa-aide');if(z){z.textContent='⚠️ '+msg;z.style.color='var(--err, #c62828)'}return toast(msg)}
      // v3 : on garde TOUS les modèles de conversation utilisables (classés ensuite par niveau, vitesse, fiabilité), et la liste complète pour le registre
      if(choix.length){const tous=equipeComplete(res,ids.map(id=>detail.get(id)||id));extra={choix:tous,ids:ids.slice(0,400),nbModeles:ids.length,examen:Date.now(),v32:1};JN.log('perso_modeles',{nom,n:ids.length,choix:choix.map(x=>x.id)})}}
    catch(e){bt.disabled=false;bt.textContent='Ajouter cette IA';JN.log('perso_modeles',{nom,ok:false,kind:e&&e.kind,msg:String(e&&e.message||e).slice(0,160)});
      return toast(e&&e.kind==='auth'?'Clé refusée par '+nom+' : '+String(e.message||'').slice(0,120):'Impossible de lire les modèles de '+nom+' ('+String(e&&e.message||e).slice(0,120)+'). Vérifie l\'adresse, ou écris un modèle précis.')}}
  st.perso.push({nom,url,apiKey:key,model,actif:true,...(cat?{cat}:{}),...extra});S.s('perso',st.perso);JN.log('perso_ajout',{nom,url:url.replace(/\/\/([^/]+).*/,'//$1'),model});toast(extra.choix?nom+' ajouté : '+extra.choix.length+' modèle'+(extra.choix.length>1?'s':'')+' retenu'+(extra.choix.length>1?'s':'')+' après examen (sur '+extra.nbModeles+')':'IA ajoutée');setTimeout(()=>location.reload(),900)}
else if(a==='padel'){const p=st.perso[+el.dataset.i];if(p&&confirm('Supprimer « '+(p.nom||p.model)+' » ?')){st.perso.splice(+el.dataset.i,1);S.s('perso',st.perso);JN.log('perso_suppression',{nom:p.nom});location.reload()}}
else if(a==='leg'){e.preventDefault();st.legal=el.dataset.p;view('guide')}
else if(a==='dexp'){const blob=new Blob([JSON.stringify({app:'NEXUS AI',version:V,exporte:new Date().toISOString(),conversations:st.convs,identifiant_rapport:deviceId(),memoire:nx.memoires,ia_personnelles:st.perso.map(p=>({...p,apiKey:'***'}))},null,1)],{type:'application/json'});const u=URL.createObjectURL(blob),x=document.createElement('a');x.href=u;x.download='nexus-mes-donnees.json';document.body.appendChild(x);x.click();setTimeout(()=>{x.remove();URL.revokeObjectURL(u)},4000);toast('Données exportées')}
else if(a==='vj'){const r=$('#rep');if(r){if(r.style.display==='none'){const all=await JN.all();r.value=all.length?all.slice(-200).map(x=>{const {t,type,_k,...rest}=x;return String(t).slice(11,19)+' '+type+' '+JSON.stringify(rest)}).join('\n'):'Journal vide.';r.style.display='block'}else r.style.display='none'}}
else if(a==='tt')tests();
else if(a==='jdl'){const all=await JN.all();const blob=new Blob([JSON.stringify({app:'NEXUS AI',version:V,exporte:new Date().toISOString(),entrees:all},null,1)],{type:'application/json'});const u=URL.createObjectURL(blob),x=document.createElement('a');x.href=u;x.download='nexus-journal-'+Date.now()+'.json';document.body.appendChild(x);x.click();setTimeout(()=>{x.remove();URL.revokeObjectURL(u)},4000);toast('Journal exporté ('+all.length+' lignes)')}
else if(a==='jcp'){const all=await JN.all();toast(await copy(JSON.stringify(all.slice(-300)))?'Copié (300 dernières lignes)':'Copie impossible')}
else if(a==='jclr'){if(confirm('Vider tout le journal ?')){await JN.clear();S.s('tel_t','');toast('Journal vidé');rset()}}
else if(a==='voxt'){lire('Bonjour, je suis Nexus. Voici ma voix. Que puis-je faire pour toi ?')}
else if(a==='memdel'){nx.memoires.splice(+el.dataset.i,1);S.s('memoires',nx.memoires);rset()}
else if(a==='instrok'){S.s('instructions',String(($('#instr')||{}).value||'').trim().slice(0,1500));toast('Instructions enregistrées');JN.log('instructions',{n:String(S.g('instructions','')).length})}
else if(a==='asadd'){const n=($('#as-n').value||'').trim(),c=($('#as-c').value||'').trim(),em=($('#as-e').value||'').trim()||'🧩';if(n.length<2||c.length<10)return toast('Donne un nom et des consignes à ton assistant');const l=assistantsPerso();l.push({id:'perso-'+slugp(n)+'-'+Date.now().toString(36).slice(-4),e:em.slice(0,4),nom:n.slice(0,40),d:c.slice(0,60),consignes:c.slice(0,1500)});S.s('assistants',l);toast('Assistant créé');rset()}
else if(a==='asdocs'){const x=assistantsPerso()[+el.dataset.i];if(x)documentsAssistant(x.id)}
else if(a==='trout'){transfertEnvoyer()}
else if(a==='trin'){transfertRecevoir('')}
else if(a==='asshare'){const x=assistantsPerso()[+el.dataset.i];if(x)partagerAssistant(x)}
else if(a==='aslien'){const r=decoderAssistant(($('#as-lien').value||'').trim());if(!r)return toast('Ce lien d\'assistant est incomplet ou abîmé');proposerAssistant(r)}
else if(a==='asdel'){const l=assistantsPerso();const x=l[+el.dataset.i];if(x&&confirm('Supprimer l\'assistant « '+x.nom+' » ?')){l.splice(+el.dataset.i,1);S.s('assistants',l);rset();majModes()}}
else if(a==='memclr'){nx.memoires=[];S.s('memoires',[]);rset()}
else if(a==='all'&&confirm('Tout effacer ? Cette action est définitive.')){await JN.clear();await IMG.toutEffacer();Object.keys(localStorage).filter(k=>k.startsWith('nexus_')).forEach(k=>localStorage.removeItem(k));location.reload()}});
function rhist(){const q=norm($('#q').value||''),pv=st.vueProjet&&projets().find(x=>x.id===st.vueProjet);if(st.vueProjet&&!pv)st.vueProjet=null;rprojets(pv);majEspacesHist(pv);const l=[...st.convs].reverse().sort((a,b)=>(b.pin?1:0)-(a.pin?1:0)).filter(c=>(!pv||c.projet===pv.id)&&(!q||norm(c.t+' '+c.m.map(m=>m.c).join(' ')).includes(q)));$('#hl').innerHTML=l.length?l.map(c=>`<div class="hi${c.id===st.cur?' cur':''}" data-o="${c.id}"><div><b>${[...TACHES.values()].some(t=>t.c===c.id)?'<span class="hi-encours" title="Nexus travaille" aria-label="en cours"></span>':c.nonLu?'<span class="hi-nonlu" title="Nouvelle réponse" aria-label="nouvelle réponse"></span>':''}${c.pin?'<span class="epingle" title="Épinglée">'+ic('epingle',13)+'</span> ':''}${c.mode&&ICONE_MODE[c.mode]?'<span class="hi-mode" title="'+esc((MODE_TETE[c.mode]||{}).t||'')+'">'+ic(ICONE_MODE[c.mode],13)+'</span>':''}${esc(c.t||'Nouvelle conversation')}</b><br><small>${!pv&&projetDe(c)?'<span class="pj-tag">'+ic('dossier',12)+' '+esc(projetDe(c).nom)+'</span> · ':''}${new Date(c.d).toLocaleString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})} · ${c.m.length} messages</small></div><span class="mplus"><button type="button" class="ib" data-a="plus" title="Actions" aria-label="Actions pour cette conversation" aria-haspopup="true" aria-expanded="false">${ic('plus',18)}</button><span class="mmenu" role="menu" hidden><button type="button" role="menuitem" data-pin="${c.id}">${ic('epingle',16)}<span>${c.pin?'Désépingler':'Épingler en haut'}</span></button><button type="button" role="menuitem" data-ren="${c.id}">${ic('crayon',16)}<span>Renommer</span></button><button type="button" role="menuitem" data-pjmove="${c.id}">${ic('dossier',16)}<span>${c.projet?'Changer de projet':'Ranger dans un projet'}</span></button><button type="button" role="menuitem" data-sh="${c.id}">${ic('partager',16)}<span>Partager</span></button><button type="button" role="menuitem" data-exp="${c.id}">${ic('telecharger',16)}<span>Exporter (PDF, Word, Markdown…)</span></button><button type="button" role="menuitem" class="danger" data-del="${c.id}">${ic('corbeille',16)}<span>Supprimer</span></button></span></span></div>`).join(''):'<div class="h">'+(pv?'Aucune conversation dans ce projet pour l\'instant.':'Aucune conversation.')+'</div>';const sv=(st.saved||[]).filter(s=>!q||norm((s.t||'')+' '+(s.c||'')).includes(q));const se=$('#stock');if(se)se.innerHTML='<div class="stock-title">Stockage</div><div class="h" style="margin-top:0">'+sv.length+' élément'+(sv.length>1?'s':'')+' sauvegardé'+(sv.length>1?'s':'')+'</div>'+(sv.length?sv.slice().reverse().map(s=>`<div class="stock-card"><b>${esc(s.t||'Réponse sauvegardée')}</b><br><small>${new Date(s.d).toLocaleString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})} · ${'NEXUS'}</small><div class="h">${esc((s.c||'').slice(0,160))}${(s.c||'').length>160?'…':''}</div><div class="stock-actions"><button data-svcp="${s.id}">${ic('copier',14)} Copier</button><button data-svdel="${s.id}">${ic('corbeille',14)} Supprimer</button></div></div>`).join(''):'<div class="h">Aucun élément sauvegardé.</div>')}
async function copy(t){try{await navigator.clipboard.writeText(t);return 1}catch{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();let ok=0;try{ok=document.execCommand('copy')}catch{}a.remove();return ok}}
function view(v){try{if(v!=='chat')fermerPanneau(true);setTimeout(()=>{try{majOngletPanneau()}catch{}},0)}catch{}const bar=document.getElementById('bar');if(bar)bar.style.display=(v==='chat'?'flex':'none');document.querySelectorAll('.v').forEach(e=>e.classList.toggle('on',e.id==='v-'+v));document.querySelectorAll('[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===v));if(v==='set')rset();if(v==='hist')rhist();if(v==='guide')rguide();syncAv()}
function rguide(){const p=st.legal&&PAGES[st.legal];$('#v-guide').innerHTML='<button class="b2" data-v="set" style="margin-bottom:12px">← Retour aux paramètres</button><div class="guide">'+(p?'<h2>'+p[0]+'</h2>'+p[1]():GUIDE_HTML)+'</div>'}
$('#thb').addEventListener('click',()=>{const dark=document.documentElement.getAttribute('data-dark')==='1';S.s('mode',dark?'light':'dark');appliquerApparence();if($('#v-set').classList.contains('on'))rset()});
// Clavier : les éléments « bouton » qui ne sont pas des <button> réagissent à Entrée et Espace
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.getAttribute&&e.target.getAttribute('role')==='button'){e.preventDefault();e.target.click()}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;const v=b.dataset.v;const cur=document.querySelector('.v.on')?.id?.replace('v-','');if(b.classList&&b.classList.contains('head-center')){if(cur==='chat'){newChat();JN.log('nouveau_chat',{via:'logo'})}else view('chat');return}if(v===cur&&v!=='chat')view('chat');else view(v);});
// Nouvelle conversation : l'avatar revient au centre ; une animation ponctuelle en cours (clin d'œil, tour…) est arrêtée proprement.
function reAv(){const w=document.querySelector('#bgav .avw');if(!w)return;w.classList.remove('doWave','doWink','doSpin','doHop');const b=document.getElementById('bgav');if(b){b.style.removeProperty('opacity');b.style.removeProperty('transform')}}
function rhistSiVisible(){const v=document.querySelector('#v-hist');if(v&&(v.classList.contains('on')||LARGE.matches))rhist()}
function newChat(dansProjet=null){pf=null;chip();st.cur=null;st.assistantSuivant=null;st.modeSuivant=null;st.modeDetail=false;st.projetSuivant=typeof dansProjet==='string'?dansProjet:null;setTimeout(majModes,0);nx.effacerConversation();save();render();view('chat');syncAv();reAv();requestAnimationFrame(syncAv);setTimeout(syncAv,120)}
$('#sb').onclick=()=>send();
function basculerMenu(b){const mm=b.parentElement.querySelector('.mmenu'),ouvrir=mm.hidden;fermerMenus();if(!ouvrir)return;{const sc=b.closest('#msgs,#v-hist');basculerMenu.pos=sc?{el:sc,top:sc.scrollTop}:null}mm.hidden=false;b.setAttribute('aria-expanded','true');const r=b.getBoundingClientRect(),w=mm.offsetWidth,h=mm.offsetHeight;mm.style.left=Math.max(8,Math.min(r.right-w,innerWidth-w-8))+'px';mm.style.top=Math.max(8,Math.min(r.top>innerHeight/2?r.top-h-6:r.bottom+6,innerHeight-h-8))+'px';const p=mm.querySelector('button');if(p)p.focus()}
function fermerMenus(){for(const x of document.querySelectorAll('.mmenu:not([hidden])')){x.hidden=true;const bt=x.parentElement.querySelector('[data-a="plus"]');if(bt)bt.setAttribute('aria-expanded','false')}}
document.addEventListener('click',e=>{if(!e.target.closest('.mplus'))fermerMenus()});// Un vrai défilement ferme le menu ; un petit mouvement du doigt, non.
const fermerSiDefile=e=>{const el=e.currentTarget,o=basculerMenu.pos;if(!o||o.el!==el||Math.abs(el.scrollTop-o.top)>40)fermerMenus()};$('#msgs').addEventListener('scroll',fermerSiDefile,{passive:true});$('#v-hist').addEventListener('scroll',fermerSiDefile,{passive:true});addEventListener('resize',fermerMenus);document.addEventListener('keydown',e=>{if(e.key==='Escape')fermerMenus()});
// ---------- Projets : un dossier de conversations avec ses notes et consignes, connues de Nexus dans tout le projet (sur l'appareil) ----------
const projets=()=>{const l=S.g('projets',[]);return Array.isArray(l)?l:[]};
const projetDe=c=>c&&c.projet?projets().find(x=>x.id===c.projet)||null:null;
function sauverProjets(l){S.s('projets',l);rhist();majModes()}
function nouveauProjet(){const n=prompt('Nom du projet (ex. « Mémoire de fin d\'études », « Site du client X ») :','');if(!n||!n.trim())return null;const p={id:'pj'+Date.now().toString(36),nom:n.trim().slice(0,60),notes:'',d:Date.now()};sauverProjets([...projets(),p]);JN.log('projet',{a:'creation'});return p}
function rprojets(pv){const e=$('#pj');if(!e)return;const l=projets();
  if(pv){const n=st.convs.filter(c=>c.projet===pv.id).length;e.innerHTML='<div class="pj-tete"><button type="button" class="pj-retour" data-pjback="1">← Tous les projets</button><h3>'+ic('dossier',18)+' '+esc(pv.nom)+'</h3><small>'+n+' conversation'+(n>1?'s':'')+'</small>'
    +'<label class="pj-l" for="pj-notes">Notes et consignes du projet</label><textarea id="pj-notes" data-pjnotes="'+pv.id+'" rows="4" maxlength="4000" placeholder="Ce que Nexus doit savoir pour tout ce projet : le contexte, le public visé, le ton, les contraintes, des informations utiles…">'+esc(pv.notes||'')+'</textarea><div class="pj-note">Nexus connaît ces notes dans toutes les conversations du projet. Elles restent sur cet appareil.</div>'
    +'<div class="pj-act"><button type="button" class="b2 pri" data-pjnew="'+pv.id+'">'+ic('etincelles',15)+' Nouvelle conversation dans ce projet</button><button type="button" class="b2" data-pjren="'+pv.id+'">Renommer</button><button type="button" class="b2 r" data-pjdel="'+pv.id+'">Supprimer le projet</button></div></div>';return}
  e.innerHTML='<div class="pj-titre">Projets</div><div class="pj-liste">'+l.map(p=>{const n=st.convs.filter(c=>c.projet===p.id).length;return'<button type="button" class="pj-carte" data-pjo="'+p.id+'">'+ic('dossier',16)+'<span>'+esc(p.nom)+'</span><small>'+n+'</small></button>'}).join('')+'<button type="button" class="pj-carte pj-plus" data-pjadd="1">'+ic('etincelles',15)+'<span>Nouveau projet</span></button></div>'}
function rangerDansProjet(c){if(!c)return;const l=projets();FR.hidden=false;
  FR.innerHTML='<div class="frb"><h2>Ranger dans un projet</h2><p class="note">« '+esc(c.t||'Conversation')+' »</p><div class="choix-as">'+l.map(p=>'<button type="button" data-a="pjchoix" data-c="'+c.id+'" data-id="'+p.id+'" class="'+(c.projet===p.id?'on':'')+'"><span>'+ic('dossier',15)+' <b>'+esc(p.nom)+'</b></span></button>').join('')+'<button type="button" data-a="pjchoix" data-c="'+c.id+'" data-id="+"><span>'+ic('etincelles',15)+' <b>Nouveau projet…</b></span></button>'+(c.projet?'<button type="button" data-a="pjchoix" data-c="'+c.id+'" data-id=""><span><b>Retirer du projet</b></span></button>':'')+'</div><button class="b2" data-a="frclose">Fermer</button></div>'}
$('#pj')&&$('#pj').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.pjadd){const p=nouveauProjet();if(p){st.vueProjet=p.id;rhist()}}
  else if(b.dataset.pjo){st.vueProjet=b.dataset.pjo;$('#q').value='';rhist()}
  else if(b.dataset.pjback){st.vueProjet=null;rhist()}
  else if(b.dataset.pjnew){const id=b.dataset.pjnew;newChat(id);majModes();setTimeout(()=>$('#in').focus(),50)}
  else if(b.dataset.pjren){const l=projets(),p=l.find(x=>x.id===b.dataset.pjren);if(!p)return;const n=prompt('Nouveau nom du projet :',p.nom);if(n&&n.trim()){p.nom=n.trim().slice(0,60);sauverProjets(l)}}
  else if(b.dataset.pjdel){const l=projets(),p=l.find(x=>x.id===b.dataset.pjdel);if(!p||!confirm('Supprimer le projet « '+p.nom+' » ? Ses conversations sont gardées, elles sortent simplement du projet.'))return;for(const c of st.convs)if(c.projet===p.id)c.projet=undefined;save();st.vueProjet=null;sauverProjets(l.filter(x=>x.id!==p.id));JN.log('projet',{a:'suppression'})}});
$('#pj')&&$('#pj').addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.pjnotes){const l=projets(),p=l.find(x=>x.id===t.dataset.pjnotes);if(p){p.notes=String(t.value).slice(0,4000);S.s('projets',l);toast('Notes du projet enregistrées')}}});
// ---------- Réessayer une question qui a échoué (bouton, ou tout seul quand la connexion revient) ----------
function reessayer(c,i){const u=c&&c.m[i-1];if(!u||u.r!=='user'||u.file)return;c.m.splice(i-1);nx.chargerConversation(paires(c));save();render();send(u.c)}
addEventListener('online',()=>{setTimeout(()=>{const c=cur0(),i=c?c.m.length-1:-1,m=i>0?c.m[i]:null;if(m&&m.r==='ai'&&m.err&&m.reseau&&!st.busy&&navigator.onLine){toast('Connexion revenue : je réessaie ta question');JN.log('reessai_auto',{});reessayer(c,i)}},1200)});
// ---------- Transparence : comment une réponse a été faite, et comment Nexus fonctionne ----------
const FOURN={groq:'Groq',cf:'Cloudflare',openrouter:'OpenRouter',or:'OpenRouter',puter:'Puter (ton compte)',perso:'ta propre IA'};
function nomIA(id){let s=String(id||'');const pp=s.startsWith('perso-')&&(st.perso||[]).find(p=>p&&p.nom&&s.startsWith('perso-'+slugp(p.nom)+'-'));if(pp){let mo=s.slice(('perso-'+slugp(pp.nom)).length+1).replace(/^(google|nvidia|openai|meta|mistralai|qwen|cohere)-/,'');return{modele:mo,editeur:'',fournisseur:'ta clé '+pp.nom}}
  const k=Object.keys(FOURN).find(x=>s.startsWith(x+'-'));if(!k)return null;let mo=s.slice(k.length+1).replace(/-instruct.*$|-it$|-fp8.*$|-fast$/,'');const ed={openai:'OpenAI',google:'Google',meta:'Meta',mistralai:'Mistral AI',qwen:'Alibaba',ibm:'IBM','zai-org':'Zhipu',anthropic:'Anthropic',deepseek:'DeepSeek',nvidia:'NVIDIA',moonshotai:'Moonshot',liquid:'Liquid AI'};const e=Object.keys(ed).find(x=>mo.startsWith(x+'-'));if(e)mo=mo.slice(e.length+1);return{modele:mo,editeur:e?ed[e]:'',fournisseur:FOURN[k]}}
// Citations [1], [2] dans une réponse sourcée : chaque numéro devient un lien vers sa source (jamais dans le code ni dans un lien)
function citer(html,src){if(!src||!src.length||!/\[\d/.test(html))return html;const ok=src.map(x=>x&&/^https?:/i.test(x.u)?x:null);
  return html.split(/(<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>|<a\b[\s\S]*?<\/a>)/i).map((p,k)=>k%2?p:p.replace(/\[(\d{1,2})\]/g,(x,n)=>{const s=ok[+n-1];return s?'<a class="cite" href="'+esc(s.u)+'" target="_blank" rel="noopener" title="'+esc(s.t)+'">'+n+'</a>':x})).join('')}
const nomCourt=id=>{const n=nomIA(id);return n?n.modele+' ('+n.fournisseur+')':String(id||'')};
const RAISON_ECHEC={quota:'limite atteinte',timeout:'trop lente',empty:'réponse vide',auth:'clé refusée',network:'injoignable',truncated:'réponse coupée',trop_long:'demande trop longue'};
// Trace du routage : quelle IA a répondu, en combien de temps, et ce qui est arrivé aux autres (mode Expert + fiche d'info)
function texteTrace(t,court){if(!t||!t.essais)return'';const ok=t.essais.find(e=>e.issue==='réponse'),autres=t.essais.filter(e=>e!==ok);
  const av=autres.map(e=>nomCourt(e.id)+' : '+(e.issue==='échec'?(RAISON_ECHEC[e.kind]||'échec'):'arrêtée, l\'autre a répondu avant')).concat((t.saute||[]).slice(0,3).map(x=>nomCourt(x.id)+' : '+x.pourquoi));
  if(court)return(ok?nomCourt(ok.id)+(ok.ms?' · '+(ok.ms/1000).toFixed(1).replace('.',',')+' s':''):'')+(t.niveau?' · niveau '+t.niveau+'/5'+(t.raison?' ('+t.raison+')':''):'')+(autres.length?' · '+autres.length+' autre'+(autres.length>1?'s':'')+' essayée'+(autres.length>1?'s':''):'');
  return'Niveau de qualité visé : <b>'+(t.niveau||'?')+'/5</b>'+(t.raison?' ('+esc(t.raison)+')':'')+'.'+(ok?' Choisie : <b>'+esc(nomCourt(ok.id))+'</b>'+(ok.premier?', premiers mots en '+(ok.premier/1000).toFixed(1).replace('.',',')+' s':'')+'.':'')+(av.length?'<br>Autres IA : '+av.map(esc).join(' ; ')+'.':'')}
function infoReponse(m){const l=[];
  if(m.imgIA){const q=m.imgIA,nm2=String(q.modele||'').replace(/^@cf\//,''),joli=/flux-1-schnell/.test(nm2)?'FLUX.1 schnell (Black Forest Labs)':/flux-2-klein/.test(nm2)?'FLUX.2 klein (Black Forest Labs)':/stable-diffusion/.test(nm2)?'Stable Diffusion 1.5 (retouche d\'image)':nm2;
    l.push([q.retouche?'Qui a retouché l\'image':'Qui a créé l\'image',(joli?'Le modèle <b>'+esc(joli)+'</b>, via '+esc(q.fournisseur)+'.':'Le générateur d\'images de '+esc(q.fournisseur)+' (ton compte).')+' Une IA crée l\'image : Nexus ne peut pas le faire sur ton appareil.']);
    if(q.traduit)l.push(['Méthode','Ta demande a d\'abord été traduite en anglais par une IA rapide (les générateurs d\'images la comprennent mieux).']);
    if(m.ms)l.push(['Temps',(m.ms/1000).toFixed(1).replace('.',',')+' s']);
    FR.hidden=false;FR.innerHTML='<div class="frb"><h2>Comment cette image a été faite</h2><dl class="info-rep">'+l.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl><button class="b2" data-a="frclose">Fermer</button></div>';return}
  if(m.p==='local')l.push(['Qui a répondu','Nexus lui-même, directement sur ton appareil (calcul ou outil exact, sans IA, gratuit et instantané).']);
  else if(m.cache)l.push(['Qui a répondu','Nexus avait déjà la réponse à cette question générale : elle est donnée aussitôt, sans redemander à une IA.']);
  else{const n=nomIA(m.ia||m.via);l.push(['Qui a répondu',n?'Le modèle <b>'+esc(n.modele)+'</b>'+(n.editeur?' ('+esc(n.editeur)+')':'')+', via '+esc(n.fournisseur)+'. Nexus choisit à chaque fois l\'IA la plus adaptée parmi plusieurs.':'Une IA choisie par Nexus parmi plusieurs, selon ta demande.'])}
  if(m.reflexion)l.push(['Méthode','Réflexion approfondie : deux IA de fournisseurs différents ont rédigé chacune une réponse, puis une troisième en a fait la meilleure synthèse.']);
  if(m.recherche)l.push(['Méthode','Recherche approfondie : '+(m.nreq||'plusieurs')+' recherches sur Internet, lecture des meilleures pages, puis un rapport où chaque information renvoie à sa source.']);
  if(m.src&&m.src.length)l.push(['Sources',m.src.length+' source'+(m.src.length>1?'s':'')+' consultée'+(m.src.length>1?'s':'')+', listée'+(m.src.length>1?'s':'')+' sous la réponse.']);
  else if(m.p!=='local'&&!m.cache)l.push(['Sources','Connaissances de l\'IA, sans recherche sur Internet pour cette réponse.']);
  if(m.equipe)l.push(['Métier et outil',(m.equipe.u?'Ton assistant <b>':'Le métier <b>')+esc(m.equipe.m)+'</b>'+(m.equipe.u?'':', choisi automatiquement,')+' avec l\'outil <b>'+esc(m.equipe.s)+'</b> (une méthode précise pour ce type de demande). Tu peux composer ton équipe dans Réglages → Mon équipe.']);
  if(m.trace)l.push(['Comment Nexus a choisi',texteTrace(m.trace)]);
  if(m.ms)l.push(['Temps de réponse',m.ms<100?'moins de 0,1 s':(m.ms/1000).toFixed(1).replace('.',',')+' s']);
  FR.hidden=false;FR.innerHTML='<div class="frb"><h2>Comment cette réponse a été faite</h2><dl class="info-rep">'+l.map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl><p class="note">Une IA peut se tromper : vérifie les informations importantes. Ta conversation reste sur ton appareil.</p><button class="b2" data-a="frclose">Fermer</button></div>'}
function commentCaMarche(){FR.hidden=false;FR.innerHTML='<div class="frb"><h2>Comment Nexus fonctionne</h2>'
  +'<h3>1. Il choisit la meilleure IA pour chaque demande</h3><p>Nexus est un routeur : il connaît plusieurs intelligences artificielles reconnues (de Google, OpenAI, Meta, Mistral, NVIDIA…) et, à chaque message, il choisit la plus adaptée : la <b>qualité d\'abord</b> (une IA forte en code pour du code, une IA qui raisonne pour un problème), puis la <b>rapidité</b>. Si elle tarde, une deuxième démarre en parallèle ; si elle tombe en panne, une autre prend le relais, sans que tu aies à faire quoi que ce soit.</p>'
  +'<h3>2. Il donne aux IA des données exactes</h3><p>Pour la météo, les taux de change, les calculs, les dates ou l\'heure, Nexus obtient lui-même la valeur exacte et la confie à l\'IA, qui rédige la réponse sans rien inventer. Tes 👍 et 👎 lui apprennent aussi quelles IA te répondent le mieux, pour chaque type de demande.</p>'
  +'<h3>Mode hors ligne</h3><p>Sans connexion (ou si tu l\'actives dans le menu ✦ → Mode hors ligne), Nexus répond seul, sur ton appareil : calculs, conversions, dates, heure, minuteurs, mot de passe.</p>'
  +'<h3>3. Il vérifie sur Internet quand il le faut</h3><p>Pour l\'actualité, les prix, les résultats ou les personnes, Nexus cherche sur Internet et cite ses sources. Pour un vrai dossier, la recherche approfondie croise plusieurs sources.</p>'
  +'<h3>4. Ton historique reste chez toi</h3><p>Tes conversations, tes projets, tes documents et ta mémoire sont enregistrés <b>uniquement sur ton appareil</b> : l\'éditeur de Nexus n\'en garde aucune copie. Pour répondre, ta question (et ce que tu joins) est envoyée au service d\'IA choisi. Nexus est réglé pour que ses fournisseurs d\'IA n\'utilisent pas tes questions pour entraîner leurs modèles (sauf avec Puter, qui dépend de ton propre compte). <b>N\'y mets quand même jamais d\'informations personnelles ou sensibles.</b></p>'
  +'<h3>5. Il peut se tromper</h3><p>Comme toute IA. Pour les sujets importants (santé, argent, droit), vérifie auprès d\'une source fiable ou d\'un professionnel. Sous chaque réponse, « ⋯ » → « Comment cette réponse a été faite » te dit quelle IA a répondu et avec quelles sources.</p>'
  +'<button class="b2" data-a="frclose">Fermer</button></div>'}
// ---------- Visite guidée (première ouverture, une seule fois) ----------
const ETAPES_VISITE=[['#in','Écris ici, comme tu parlerais à quelqu\'un. Nexus comprend la suite de la conversation : « et en plus court ? », « oui, vas-y »…'],['#outils','Le bouton assistant : choisis qui te répond (Nexus, Prof, Correcteur…) en un geste.'],['#att','Le trombone : joins une photo, un PDF, un fichier Excel, un audio ou une vidéo.'],['#mic','Le micro : dicte ton message au lieu de l\'écrire.'],['header [data-v="hist"]','Tes conversations, tes projets, tes créations et tes documents sont ici. Tout reste sur ton appareil.'],['#modesb','Les modes : Approfondi, Studio de création, Document, Conversation vocale, Comparer les IA.']];
// La visite attend qu'aucune fenêtre ne soit ouverte (ex. un assistant partagé à accepter)
function lancerVisite(){if(S.g('visite',0)||(cur0()&&cur0().m.length))return;if(FR&&!FR.hidden){setTimeout(lancerVisite,800);return}visite(0)}
function visite(k=0){document.querySelectorAll('.visite-cible').forEach(x=>x.classList.remove('visite-cible'));let c=$('#visite');if(k>=ETAPES_VISITE.length){if(c)c.remove();S.s('visite',1);document.removeEventListener('pointerdown',visite.hors,true);return}
  const [sel,txt]=ETAPES_VISITE[k],cible=document.querySelector(sel);if(!cible||!cible.offsetParent){visite(k+1);return}cible.classList.add('visite-cible');
  if(!c){c=document.createElement('div');c.id='visite';c.setAttribute('role','dialog');c.setAttribute('aria-label','Visite guidée');document.body.appendChild(c);visite.hors=e=>{if(!e.target.closest('#visite'))visite(99)};document.addEventListener('pointerdown',visite.hors,true)}
  c.innerHTML='<p aria-live="polite">'+esc(txt)+'</p><div class="visite-b"><span>'+(k+1)+' / '+ETAPES_VISITE.length+'</span><button type="button" data-vis="fin">Passer</button><button type="button" class="pri" data-vis="'+(k+1)+'">'+(k+1<ETAPES_VISITE.length?'Suivant':'C\'est parti !')+'</button></div>';
  const r=cible.getBoundingClientRect();c.style.top=(r.top>innerHeight/2?Math.max(8,r.top-c.offsetHeight-14):r.bottom+14)+'px';c.onclick=e=>{const b=e.target.closest('[data-vis]');if(b)visite(b.dataset.vis==='fin'?99:+b.dataset.vis)}}
// ---------- Mode document et conversation vocale (modules chargés à la demande) ----------
async function ouvrirDocument(texte,oo={}){fermerOutils();let D;try{D=await import('./document.js')}catch{toast('Mode document indisponible');return}
  D.ouvrirDocument({texte,md:t=>md(t),toast,copier:copy,journal:(t,d)=>JN.log(t,d),envoyerAuChat:t=>preremplir(t),
    transformer:async(t,consigne,o)=>{if(!navigator.onLine)throw new Error('pas de connexion');nx.instructionsPerso=String(S.g('instructions','')||'');return await nx.transformerTexte(t,consigne,o)},
    exporter:async(fmt,t,titre)=>{toast('Création du fichier…');try{const T=await needTools(),r=await T.makeFile(fmt,t,titre),res=await T.saveBlob(r.blob,r.name);toast(res==='cancel'?'Annulé':'Fichier prêt : '+r.name)}catch(e){toast('Création impossible : '+(e&&e.message||'erreur'))}}});
  if(oo.liste)setTimeout(()=>{try{const d=document.getElementById('doc'),b=d&&d.querySelector('[data-d="liste"]');if(b)b.click()}catch{}},60)}
// Choix de l'assistant vocal : la voix de Nexus (toutes ses IA) ou l'assistant vocal en direct d'une clé (Gemini Live, OpenAI Realtime…)
function assistantsVocaux(){return peut('byok')?LIVE.assistantsLive(st.perso||[],modelesParFonction):[]}
function choisirVocal(){const l=assistantsVocaux(),der=S.g('vocal_choix','nexus');FR.hidden=false;
  FR.innerHTML='<div class="frb"><h2>Conversation vocale</h2><p class="note">Choisis qui te répond. Nexus retient ton choix pour la prochaine fois.</p><div class="choix-as"><button type="button" data-a="vocchoix" data-i="-1" class="'+(der==='nexus'?'on':'')+'"><span>🎙️ <b>Nexus</b></span><small>Toutes les IA de Nexus, voix de ton appareil (ou celle de ta clé si tu l\'as choisie)</small></button>'+l.map((x,i)=>'<button type="button" data-a="vocchoix" data-i="'+i+'" class="'+(der===x.nom?'on':'')+'"><span>⚡ <b>'+esc(x.p.nom)+'</b> en direct</span><small>'+esc(x.m)+' : répond avec sa propre voix, tu peux lui couper la parole (consomme le crédit de ta clé)</small></button>').join('')+'</div><button class="b2" data-a="frclose">Annuler</button></div>';
  const b=FR.querySelector('.on')||FR.querySelector('[data-a="vocchoix"]');if(b)b.focus()}
function lancerVocalChoisi(i){FR.hidden=true;const l=assistantsVocaux(),a=i>=0?l[i]:null;S.s('vocal_choix',a?a.nom:'nexus');if(!a){ouvrirVocal(-1);return}
  if(st.busy){toast('Attends la fin de la réponse en cours');return}if(!navigator.onLine){toast('La conversation vocale a besoin d\'une connexion');return}
  stopMic();try{if(speechSynthesis.speaking)speechSynthesis.cancel()}catch{}JN.log('live',{etat:'debut',nom:a.p.nom,modele:a.m});
  const as=assistantCourant();
  LIVE.ouvrirLive({a,consignes:'Tu es Nexus, un assistant vocal bienveillant. Réponds toujours en français de France, à l\'oral : phrases courtes et naturelles, sans listes ni symboles.'+(as&&as.id!=='general'&&as.consignes?' Rôle : '+String(as.consignes).slice(0,1500):'')+(S.g('instructions','')?' Préférences de l\'utilisateur : '+String(S.g('instructions','')).slice(0,800):''),
    journal:(k,d)=>JN.log(k,d),toast,secours:()=>ouvrirVocal(-1),
    surFin:tours=>{if(!tours.length)return;const c=cur();if(!c.m.length&&!c.mode&&st.modeSuivant){c.mode=st.modeSuivant;st.modeSuivant=null}for(const x of tours){if(x.r==='user')c.m.push({r:'user',c:x.c});else c.m.push({r:'ai',p:'local',c:x.c+'\n\n_En direct · '+a.p.nom+'_'})}save();render()}})}
async function ouvrirVocal(choix){fermerOutils();if(st.busy){toast('Attends la fin de la réponse en cours');return}if(!navigator.onLine){toast('La conversation vocale a besoin d\'une connexion');return}
  if(choix===undefined&&assistantsVocaux().length){choisirVocal();return}
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition,enreg=audioDispo()&&!!(navigator.mediaDevices&&window.MediaRecorder);
  const navig=!!SR&&!(isStandalone()&&plat()==='ios')&&!(enreg&&S.g('vocal_relais',false));
  if(!navig&&!enreg){toast('La conversation vocale n\'est pas disponible sur ce navigateur');return}
  if(!('speechSynthesis' in window)){toast('La voix de l\'appareil est indisponible sur ce navigateur');return}
  stopMic();try{if(speechSynthesis.speaking)speechSynthesis.cancel()}catch{}
  // Phrase d'accueil dite tout de suite, dans le geste de l'utilisateur : c'est ce qui autorise la voix sur iPhone.
  try{const u=new SpeechSynthesisUtterance('Je t\'écoute.');u.lang='fr-FR';const v=meilleureVoix();if(v)u.voice=v;speechSynthesis.speak(u)}catch{}
  let V;try{V=await import('./vocal.js')}catch{toast('Conversation vocale indisponible');return}
  V.ouvrirVocal({navigateur:navig,toast,journal:(t,d)=>JN.log(t,d),voix:meilleureVoix,parler:voixPersoChoisie()?(ph,o2)=>parlerPerso(ph,o2):null,preparer:t=>phrases(pourLire(t).slice(0,1800)),
    transcrire:async b=>{const t=await transcrireAuto(new File([b],'vocal.'+(/mp4/.test(b.type)?'m4a':'webm'),{type:b.type}),WORKER_URL,{langue:langueParole(),indice:indiceParole()});return ponctuer(t.texte||'')},
    repondre:async t=>{const n0=cur().m.length;st.vocal=true;nx.annuaire.vocal=true;try{await send(t)}finally{st.vocal=false;nx.annuaire.vocal=false}const c=cur0(),m=c&&c.m[c.m.length-1];return m&&m.r==='ai'&&c.m.length>n0+1?(m.img?'Voici l\'image demandée, elle est affichée à l\'écran.':m.c):''}})}
// ---------- Minuteurs (sur l'appareil) : alerte sonore, vibration et notification ----------
const MINUTEURS=new Map();
function dureeTexte(t){const n=String(t).replace(/,/g,'.');let s=0,ok=false;const re=/(\d+(?:\.\d+)?)\s*(h(?:eures?)?|min(?:utes?)?|mn|m(?![a-z])|s(?:ec(?:ondes?)?)?)(?:\s*(\d{1,2})(?!\s*[a-z]))?/g;let x;
  while((x=re.exec(n))){ok=true;const v=+x[1],u=x[2][0];s+=u==='h'?v*3600:u==='m'?v*60:v;if(x[3])s+=u==='h'?+x[3]*60:u==='m'?+x[3]:0}
  if(!ok&&/\b(une|un) (minute|heure)\b/.test(n)){ok=true;s=/heure/.test(n)?3600:60}if(!ok&&/\bune demi[- ]heure\b/.test(n)){ok=true;s=1800}return ok?Math.round(s):0}
const hms=s=>{s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return((h?h+' h ':'')+(m?m+' min ':'')+(x||(!h&&!m)?x+' s':'')).trim()};
function minuteur(arg,raw){
  // Plusieurs durées dans la phrase = plusieurs minuteurs (« un de 10 s et un de 20 s », « deux minuteurs, 5 et 10 min »…).
  // Seule exception : une durée composée (« 1 h et 30 min », « 2 min 30 », « 5 min et 30 s ») = un seul minuteur.
  {const re=/(\d+(?:[.,]\d+)?)\s*(h(?:eures?)?|min(?:utes?)?|mn|m(?![a-z])|s(?:ec(?:onde)?s?)?)(?:\s*(\d{1,2})(?!\s*[a-z]))?/gi,l=[];let x;const t=String(arg).replace(/(\d+(?:[.,]\d+)?)\s*(et|,|ou|puis)\s*(\d+(?:[.,]\d+)?)\s*(h(?:eures?)?|min(?:utes?)?|mn|s(?:ec(?:onde)?s?)?)\b/gi,'$1 $4 $2 $3 $4');
   while((x=re.exec(t)))l.push({i:x.index,f:re.lastIndex,u:x[2][0].toLowerCase(),txt:x[0]});
   const rang={h:3,m:2,s:1},plusieurs=/\b(deux|trois|quatre|plusieurs|2|3|4)\s+(minuteurs|minuteries|timers|comptes?)\b|\bminuteurs\b|\bun autre\b|\bune autre\b|\bsecond\b|\bdeuxieme\b/i.test(nm(raw)+' '+nm(t));
   const compose=l.length===2&&!plusieurs&&rang[l[0].u]>rang[l[1].u]&&/^\s*(et)?\s*$/i.test(t.slice(l[0].f,l[1].i));
   if(l.length>1&&l.length<=5&&!compose){const r=l.map(d=>lancerMinuteur(dureeTexte(d.txt),''));if(r.every(Boolean))return r.join('\n\n')}}
  const s=dureeTexte(arg);if(!s)return/^\s*$/.test(arg)?'⏱️ Pour combien de temps ? Écris par exemple « minuteur 10 minutes ».':null;
  const apres=String(raw).replace(/^.*?(?:\d+(?:[.,]\d+)?\s*(?:h(?:eures?)?|min(?:utes?)?|mn|s(?:ec(?:ondes?)?)?)\b\s*(?:\d{1,2}\b)?\s*(?:et\s+(?=\d))?)+/i,''),lib=apres===String(raw)?'':apres.replace(/^(?:pour|de|d'|:|-)\s*/i,'').replace(/[.!?]+$/,'').slice(0,40);
  return lancerMinuteur(s,lib)}
function lancerMinuteur(s,lib){s=Math.round(+s||0);lib=String(lib||'').slice(0,40);if(s<=0)return null;if(s>86400)return'⏱️ Un minuteur dure au plus 24 heures.';const id=Date.now()+Math.random(),fin=Date.now()+s*1000;
  try{if('Notification' in window&&Notification.permission==='default')Notification.requestPermission().catch(()=>{})}catch{}
  MINUTEURS.set(id,{fin,lib,t:setTimeout(()=>sonner(id),s*1000)});majMinuteurs();JN.log('minuteur',{s});
  return'⏱️ Minuteur lancé : **'+hms(s)+'**'+(lib?' ('+lib.trim()+')':'')+' — fin à **'+new Date(fin).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',second:s<120?'2-digit':undefined})+'**. Garde Nexus ouvert : je te préviens par un son'+('vibrate' in navigator?', une vibration':'')+' et une notification.'}
function bip(){try{const AC=window.AudioContext||window.webkitAudioContext,ac=new AC();[0,.35,.7,1.4,1.75,2.1].forEach(t=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;o.connect(g);g.connect(ac.destination);g.gain.setValueAtTime(.0001,ac.currentTime+t);g.gain.exponentialRampToValueAtTime(.4,ac.currentTime+t+.02);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+t+.28);o.start(ac.currentTime+t);o.stop(ac.currentTime+t+.3)});setTimeout(()=>{try{ac.close()}catch{}},3000)}catch{}}
function sonner(id){const x=MINUTEURS.get(id);if(!x)return;MINUTEURS.delete(id);majMinuteurs();bip();try{navigator.vibrate&&navigator.vibrate([400,200,400,200,400])}catch{}
  const msg='⏰ Minuteur terminé'+(x.lib?' : '+x.lib.trim():' !');toast(msg);notifier('Nexus',msg)}
function majMinuteurs(){let e=$('#minuteurs');if(!MINUTEURS.size){if(e)e.remove();clearInterval(majMinuteurs.t);majMinuteurs.t=0;return}
  if(!e){e=document.createElement('div');e.id='minuteurs';e.setAttribute('aria-live','off');document.body.appendChild(e);e.onclick=ev=>{const b=ev.target.closest('[data-min]');if(!b)return;const x=[...MINUTEURS].find(([k])=>String(k)===b.dataset.min);if(x){clearTimeout(x[1].t);MINUTEURS.delete(x[0]);majMinuteurs();toast('Minuteur annulé')}}}
  e.innerHTML=[...MINUTEURS].map(([k,x])=>'<span>'+ic('minuteur',15)+' '+hms((x.fin-Date.now())/1000)+(x.lib?' · '+esc(x.lib.trim()):'')+'<button type="button" data-min="'+k+'" aria-label="Annuler ce minuteur">'+ic('fermer',14)+'</button></span>').join('');
  if(!majMinuteurs.t)majMinuteurs.t=setInterval(majMinuteurs,1000)}
// ---------- QR code (créé sur l'appareil, bibliothèque qrcode-generator, licence MIT) ----------
let qrLib=null;
function chargerQR(){return qrLib??=new Promise((ok,ko)=>{if(window.qrcode)return ok(window.qrcode);const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';s.crossOrigin='anonymous';s.onload=()=>window.qrcode?ok(window.qrcode):ko(new Error('QR indisponible'));s.onerror=()=>{qrLib=null;ko(new Error('connexion'))};document.head.appendChild(s)})}
async function qrCode(texte){const Q=await chargerQR(),q=Q(0,'M');q.addData(unescape(encodeURIComponent(texte)));q.make();const n=q.getModuleCount(),px=Math.max(4,Math.floor(512/(n+8))),cv=document.createElement('canvas');cv.width=cv.height=(n+8)*px;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.fillStyle='#000';for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))g.fillRect((k+4)*px,(r+4)*px,px,px);return cv.toDataURL('image/png')}
// ---------- Raccourcis clavier (ordinateur) ----------
const RACCOURCIS=[['Ctrl / ⌘ + Maj + O','Nouvelle conversation'],['Ctrl / ⌘ + K','Rechercher dans l\'historique'],['/','Écrire un message (ou taper une commande)'],['Ctrl / ⌘ + Maj + C','Copier la dernière réponse'],['Ctrl / ⌘ + Maj + D','Mode document'],['Échap','Arrêter la réponse en cours'],['Ctrl / ⌘ + /','Afficher ces raccourcis']];
function aideRaccourcis(){FR.hidden=false;FR.innerHTML='<div class="frb"><h2>Raccourcis clavier</h2><table class="racc">'+RACCOURCIS.map(([k,t])=>'<tr><td><kbd>'+esc(k)+'</kbd></td><td>'+esc(t)+'</td></tr>').join('')+'</table><button class="b2" data-a="frclose">Fermer</button></div>'}
document.addEventListener('keydown',e=>{const mod=e.ctrlKey||e.metaKey,k=(e.key||'').toLowerCase(),saisie=/^(input|textarea|select)$/i.test(e.target.tagName||'')||e.target.isContentEditable,couvert=!!document.querySelector('#doc,#vocal')||(FR&&!FR.hidden);
  if(couvert&&!(mod&&k==='/'))return;
  if(mod&&e.shiftKey&&k==='o'){e.preventDefault();view('chat');newChat();$('#in').focus()}
  else if(mod&&!e.shiftKey&&k==='k'){e.preventDefault();view('hist');setTimeout(()=>{const q=$('#q');if(q)q.focus()},50)}
  else if(mod&&e.shiftKey&&k==='c'){const c=cur0(),m=c&&[...c.m].reverse().find(x=>x.r==='ai');if(m){e.preventDefault();copy(m.c).then(ok=>toast(ok?'Dernière réponse copiée':'Copie impossible'))}}
  else if(mod&&e.shiftKey&&k==='d'){e.preventDefault();ouvrirDocument('')}
  else if(mod&&k==='/'){e.preventDefault();if(FR&&!FR.hidden&&FR.querySelector('.racc'))FR.hidden=true;else aideRaccourcis()}
  else if(k==='escape'&&st.busy&&!document.querySelector('#menu-outils:not([hidden]),#slash:not([hidden])')){arreter()}
  else if(e.key==='/'&&!mod&&!saisie&&document.querySelector('#v-chat.on')){e.preventDefault();const i=$('#in');i.focus();if(!i.value){i.value='/';i.dispatchEvent(new Event('input'))}}});
// ---------- Outils (menu ✦ de la barre et commandes « / ») : réflexion, recherche approfondie, image, document, vocal, assistant, code, minuteur ----------
st.reflexion=!!S.g('reflexion',false);st.recherche=false;st.assistantSuivant=null;
const assistantsPerso=()=>{const l=S.g('assistants',[]);return Array.isArray(l)?l:[]};
function assistantCourant(){const c=cur0();return assistantParId((c&&c.assistant)||(!c||!c.m.length?st.assistantSuivant:null)||'general',assistantsPerso())}
// ---------- Partage d'assistants par lien : tout est dans le lien (après #), rien ne passe par un serveur ----------
async function partagerAssistant(a){const url=lienAssistant(a,location.origin+location.pathname);JN.log('assistant_partage',{});const sansDocs=a.docs&&a.docs.length?' (sans ses documents : ils restent sur ton appareil)':'';
  try{if(navigator.share){await navigator.share({title:'Assistant '+a.nom+' pour NEXUS AI',text:a.e+' Je te partage mon assistant « '+a.nom+' » pour NEXUS AI. Ouvre le lien pour l\'ajouter :',url});if(sansDocs)toast('Assistant partagé'+sansDocs);return}}catch(e){if(e&&e.name==='AbortError')return}
  toast(await copy(url)?'Lien copié'+(sansDocs||' : envoie-le à qui tu veux'):'Copie impossible')}
const memeAssistant=(x,r)=>x.nom===r.nom&&x.consignes===r.consignes;
function proposerAssistant(r){const deja=assistantsPerso().find(x=>memeAssistant(x,r));FR.hidden=false;
  FR.innerHTML='<div class="frb"><h2>'+(deja?'Tu as déjà cet assistant':'On te partage un assistant')+'</h2><p class="as-recu"><span class="as-recu-e" aria-hidden="true">'+esc(r.e)+'</span><b>'+esc(r.nom)+'</b></p>'
  +'<p class="note">Ses consignes (ce qu\'il demandera à l\'IA de faire) :</p><div class="as-consignes">'+esc(r.consignes)+'</div>'
  +'<p class="note">Lis-les avant de l\'ajouter : un assistant change seulement la façon dont Nexus te répond. Il n\'a accès ni à tes conversations ni à tes données, et rien n\'est envoyé à la personne qui te l\'a partagé.</p>'
  +'<div class="frrow">'+(deja?'<button class="b2 pri" data-a="asrecuuse" data-id="'+esc(deja.id)+'">Utiliser cet assistant</button>':'<button class="b2 pri" data-a="asrecu">Ajouter et l\'utiliser</button>')+'<button class="b2" data-a="frclose">'+(deja?'Fermer':'Non merci')+'</button></div></div>';FR._recu=r}
function lireLienAssistant(){if(!/[#&]assistant=/.test(location.hash))return;const r=decoderAssistant(location.hash);try{history.replaceState(null,'',location.pathname+location.search)}catch{}
  if(!r){toast('Ce lien d\'assistant est incomplet ou abîmé');return}JN.log('assistant_recu',{});if(!S.g('fr_ok',false)){st.assistantRecu=r;return}proposerAssistant(r)}
addEventListener('hashchange',lireLienAssistant);
// Assistant de ce message : celui de la conversation, ou celui appelé avec « @nom » (pour ce message seulement),
// accompagné des passages de ses documents utiles à la question (pas tout le document : moins de jetons).
function preparerAssistant(texte){const men=trouverMention(texte,[...ASSISTANTS,...assistantsPerso()]),a=men?men.assistant:assistantCourant(),t=men?men.reste:texte;
  st.mention=men?((a.ic||!a.e?'':String(a.e)+' ')+a.nom).trim():null;if(men)JN.log('assistant_mention',{});
  /* 3.7 : l'assistant choisi par l'utilisateur (@ ou celui de la conversation) reste toujours prioritaire ; l'outil est choisi plus loin */
  st.asChoisi=a&&a.id!=='general'?a:null;st.equipe=null;nx.skill=null;nx.assistantAuto=false;
  nx.assistant=a.id==='general'?null:(a.docs&&a.docs.length?{...a,savoir:extraitDocs(a,t)}:a);return t}
function extraitDocs(a,q){try{const tout=(a.docs||[]).map(d=>'### '+d.nom+'\n'+d.texte).join('\n\n');return passagesUtiles(tout,q,4000)}catch{return''}}
// ---------- Documents d'un assistant : lus et gardés sur l'appareil ; seuls les passages utiles partent avec chaque question ----------
const DOCS_MAX=5,DOC_CAR=40000,DOCS_TOTAL=120000;
function documentsAssistant(id){const a=assistantsPerso().find(x=>x.id===id);if(!a)return;const d=a.docs||[],tot=d.reduce((n,x)=>n+x.texte.length,0);FR.hidden=false;
  FR.innerHTML='<div class="frb"><h2>Documents de « '+esc(a.nom)+' »</h2><p class="note">Ajoute un cours, un règlement, un catalogue, des notes… L\'assistant répondra en s\'appuyant dessus. Les documents restent sur ton appareil : pour chaque question, Nexus n\'envoie à l\'IA que les passages utiles.</p>'
  +(d.length?'<ul class="as-doclist">'+d.map((x,k)=>'<li>'+ic('document',16)+'<span><b>'+esc(x.nom)+'</b><small>'+Math.max(1,Math.round(x.texte.length/1000))+' 000 caractères'+(x.coupe?' (début seulement)':'')+'</small></span><button class="ib" data-a="asdocdel" data-id="'+esc(id)+'" data-k="'+k+'" title="Retirer" aria-label="Retirer '+esc(x.nom)+'">'+ic('corbeille',16)+'</button></li>').join('')+'</ul>':'<p class="note"><i>Aucun document pour l\'instant.</i></p>')
  +(d.length<DOCS_MAX&&tot<DOCS_TOTAL?'<label class="b2 pri as-docadd">'+ic('trombone',16)+' Ajouter un document<input type="file" id="as-docf" data-id="'+esc(id)+'" accept=".pdf,.docx,.odt,.odp,.pptx,.xlsx,.xls,.ods,.txt,.md,.csv,.json,.html,.htm" hidden></label>':'<p class="note">Maximum atteint ('+DOCS_MAX+' documents ou '+DOCS_TOTAL/1000+' 000 caractères).</p>')
  +'<p class="note">PDF, Word, OpenDocument, PowerPoint, Excel, texte. Jusqu\'à '+DOCS_MAX+' documents.</p><div class="frrow"><button class="b2" data-a="frclose">Fermer</button></div></div>'}
async function ajouterDocAssistant(id,f){const l=assistantsPerso(),a=l.find(x=>x.id===id);if(!a||!f)return;toast('Lecture de « '+f.name+' »…');
  let texte='';try{if(/\.(pdf|docx|odt|odp|pptx|xlsx|xls|ods)$/i.test(f.name)){const T=await needTools();texte=(await T.readDoc(f,()=>{})).text||''}else{texte=await f.slice(0,400000).text();if(texte.includes('\u0000'))throw new Error('binaire')}}catch(e){toast('Je n\'ai pas pu lire ce fichier');JN.log('assistant_doc',{ok:false});return}
  texte=String(texte).replace(/\r\n?/g,'\n').replace(/\n{3,}/g,'\n\n').trim();if(texte.length<20){toast('Ce fichier ne contient pas de texte lisible');return}
  const d=a.docs||[],reste=DOCS_TOTAL-d.reduce((n,x)=>n+x.texte.length,0),max=Math.min(DOC_CAR,reste),coupe=texte.length>max;
  d.push({nom:f.name.slice(0,80),texte:texte.slice(0,max),coupe:coupe||undefined,d:Date.now()});a.docs=d;if(!S.s('assistants',l)){toast('Plus assez de place sur l\'appareil');d.pop();return}
  JN.log('assistant_doc',{ok:true,n:d.length});toast(coupe?'Document ajouté (début seulement : il est très long)':'Document ajouté');documentsAssistant(id);try{if(document.querySelector('#v-set.on'))rset()}catch{}}
// ---------- TRANSFERT vers un autre appareil : fichier chiffré + code (QR), sans compte ni serveur ----------
const b64=async blob=>{const u=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
const deb64=(b,type)=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new Blob([u],{type})};
function transfertEnvoyer(){FR.hidden=false;FR.innerHTML='<div class="frb"><h2>Transférer vers un autre appareil</h2><p class="note">Nexus prépare un <b>fichier chiffré</b> avec tes conversations (images comprises), projets, assistants et leurs documents, routines, souvenirs et consignes. Tes clés d\'IA personnelles ne sont pas copiées.</p><ol class="tr-etapes"><li>Envoie le fichier à ton autre appareil (AirDrop, mail, WhatsApp, clé USB…).</li><li>Sur l\'autre appareil, scanne le QR code (ou tape le code), puis choisis le fichier.</li></ol><p class="note">Sans le code, le fichier est illisible : ne les envoie pas ensemble.</p><div class="frrow"><button class="b2 pri" data-a="trprep">Préparer le transfert</button><button class="b2" data-a="frclose">Annuler</button></div></div>'}
async function transfertPreparer(){const z=FR.querySelector('.frrow');if(z)z.innerHTML='<p class="note">Préparation et chiffrement…</p>';
  try{const ids=new Set(st.convs.flatMap(idsImages)),imgs=[];for(const x of await IMG.toutLire())if(ids.has(x.id))imgs.push({id:x.id,type:x.blob.type||'image/jpeg',b64:await b64(x.blob)});
    const donnees={app:'NEXUS AI',type:'transfert',v:1,version:V,date:new Date().toISOString(),convs:st.convs.map(persistable),projets:projets(),assistants:assistantsPerso(),routines:routines(),memoires:nx.memoires||[],instructions:String(S.g('instructions','')||''),saved:st.saved||[],images:imgs};
    const code=TR.genererCode(),oct=await TR.emballer(donnees,code),nom='nexus-transfert-'+new Date().toISOString().slice(0,10)+'.nexus',fichier=new File([oct],nom,{type:'application/octet-stream'});
    let qr='';try{qr=await qrCode(location.origin+location.pathname+'#transfert='+code)}catch{}
    FR._fichier=fichier;JN.log('transfert',{sens:'envoi',convs:st.convs.length,images:imgs.length,ko:Math.round(oct.length/1024)});
    FR.innerHTML='<div class="frb"><h2>Transfert prêt</h2><p class="note">1. Envoie le fichier <b>'+esc(nom)+'</b> ('+Math.max(1,Math.round(oct.length/1024))+' Ko) à ton autre appareil.</p><div class="frrow"><button class="b2 pri" data-a="trfichier">'+ic('partager',16)+' Envoyer le fichier</button></div>'
    +'<p class="note">2. Sur l\'autre appareil, scanne ce QR code avec l\'appareil photo, ou ouvre Nexus → Réglages → Confidentialité et données → « Recevoir » et tape le code :</p>'+(qr?'<img class="tr-qr" src="'+qr+'" alt="QR code du transfert">':'')+'<p class="tr-code" aria-label="Code de transfert">'+esc(code)+'</p><p class="note">Ce code n\'est affiché qu\'ici : il n\'est enregistré nulle part.</p><div class="frrow"><button class="b2" data-a="frclose">Terminé</button></div></div>'}
  catch(e){L('transfert_erreur',{msg:String(e&&e.message||e).slice(0,120)});FR.innerHTML='<div class="frb"><h2>Transfert impossible</h2><p class="note">Le fichier n\'a pas pu être préparé sur cet appareil (navigateur trop ancien ou mémoire pleine).</p><div class="frrow"><button class="b2" data-a="frclose">Fermer</button></div></div>'}}
async function transfertDonnerFichier(){const f=FR._fichier;if(!f)return;try{if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'Transfert NEXUS AI'});return}}catch(e){if(e&&e.name==='AbortError')return}
  const u=URL.createObjectURL(f),x=document.createElement('a');x.href=u;x.download=f.name;document.body.appendChild(x);x.click();setTimeout(()=>{x.remove();URL.revokeObjectURL(u)},4000);toast('Fichier enregistré : envoie-le à ton autre appareil')}
function transfertRecevoir(code){FR.hidden=false;FR.innerHTML='<div class="frb"><h2>Recevoir depuis un autre appareil</h2><p class="note">Choisis le fichier <b>nexus-transfert-….nexus</b> reçu, et tape le code affiché sur l\'autre appareil. Rien de ce qui est déjà ici n\'est effacé : les conversations s\'ajoutent, sans doublon.</p>'
  +'<label class="b2 as-docadd">'+ic('trombone',16)+' <span id="tr-nom">Choisir le fichier</span><input type="file" id="tr-f" accept=".nexus,application/octet-stream" hidden></label>'
  +'<input id="tr-code" class="tr-saisie" placeholder="Code (ex. K7QM-2XPA-RT9C)" aria-label="Code de transfert" autocomplete="off" autocapitalize="characters" spellcheck="false" value="'+esc(code||'')+'">'
  +'<p class="note" id="tr-msg" role="status"></p><div class="frrow"><button class="b2 pri" data-a="trimport">Importer</button><button class="b2" data-a="frclose">Annuler</button></div></div>'}
async function transfertImporter(){const f=FR._recuFichier,msg=t=>{const e=document.getElementById('tr-msg');if(e)e.textContent=t},code=TR.normaliserCode((document.getElementById('tr-code')||{}).value);
  if(!f)return msg('Choisis d\'abord le fichier reçu.');if(!code)return msg('Le code doit avoir 12 caractères, comme sur l\'autre appareil.');msg('Déchiffrement…');
  let d;try{d=await TR.deballer(new Uint8Array(await f.arrayBuffer()),code)}catch(e){JN.log('transfert',{sens:'reception',ok:false,err:e.message});return msg(e.message==='code'?'Code incorrect (ou fichier abîmé). Vérifie le code affiché sur l\'autre appareil.':'Ce fichier n\'est pas un transfert Nexus.')}
  let imgs=0;for(const x of (d.images||[]).slice(0,500)){try{if(/^image\//.test(x.type||'')&&await IMG.garder(deb64(x.b64,x.type),x.id))imgs++}catch{}}
  const f2=TR.fusionner({convs:st.convs,projets:projets(),assistants:assistantsPerso(),routines:routines(),memoires:nx.memoires||[],instructions:String(S.g('instructions','')||''),saved:st.saved||[]},d),r=f2.resultat;
  st.convs=r.convs;S.s('projets',r.projets);S.s('assistants',r.assistants);S.s('routines',r.routines);nx.memoires=r.memoires;S.s('memoires',r.memoires);if(r.instructions)S.s('instructions',r.instructions);st.saved=r.saved;S.s('saved',r.saved);save();
  for(const c of st.convs)try{await rehydrater(c)}catch{}
  const a=f2.ajouts,n=[[a.conversations,'conversation'],[a.projets,'projet'],[a.assistants,'assistant'],[a.routines,'routine'],[a.souvenirs,'souvenir']].filter(x=>x[0]).map(x=>x[0]+' '+x[1]+(x[0]>1?'s':''));
  JN.log('transfert',{sens:'reception',ok:true,...a,images:imgs});FR._recuFichier=null;FR.innerHTML='<div class="frb"><h2>Transfert terminé</h2><p class="note">'+(n.length?'Ajouté : '+esc(n.join(', '))+'.':'Tout était déjà sur cet appareil : rien à ajouter.')+(st.convs.length>=50?' Nexus garde au plus 50 conversations (les épinglées en priorité).':'')+'</p><div class="frrow"><button class="b2 pri" data-a="frclose">Parfait</button></div></div>';rhist();render();majModes()}
function lireLienTransfert(){const m=location.hash.match(/[#&]transfert=([A-Za-z0-9-]{12,20})/);if(!m)return;try{history.replaceState(null,'',location.pathname+location.search)}catch{}if(!S.g('fr_ok',false)){st.transfertRecu=m[1];return}transfertRecevoir(TR.normaliserCode(m[1])||'')}
addEventListener('hashchange',lireLienTransfert);
// ---------- FORCER UNE IA : « /nvidia ta question » (ce message), « /nvidia » seul (toute la conversation), « /auto » ----------
const FAMILLES_IA=['groq','openrouter','cloudflare','puter','nvidia','openai','mistral','gemini','google','deepseek','xai','grok','together','cerebras','fireworks','anthropic','claude','perplexity','ovhcloud','ovh','kilo','ollama','sambanova','cohere','pollinations','huggingface','hf','deepinfra','hyperbolic','scaleway','moonshot','kimi','nebius','github'];
const NOMS_IA={groq:'Groq',openrouter:'OpenRouter',cloudflare:'Cloudflare',puter:'Puter'};
function iasForcables(){const m=new Map();for(const e of nx.annuaire.entrees.values()){if(!e.actif||e.horsCatalogue||(e.fonctionnalites||[]).every(f=>f==='vision'))continue;const k=nx.annuaire.nomForcable(e);if(!m.has(k))m.set(k,{nom:NOMS_IA[k]||((st.perso.find(p=>persoId(p)==='perso-'+k)||{}).nom)||k,n:0,perso:k!==nx.annuaire.fournisseurDe(e)||/^perso-/.test(nx.annuaire.fournisseurDe(e))});m.get(k).n++}return m}
function resoudreIA(nom){const n=String(nom||'').toLowerCase().replace(/[^a-z0-9-]/g,''),l=iasForcables();if(!n)return null;if(l.has(n))return n;const sn=n.replace(/-/g,''),alias={hf:'hugging',ovh:'ovhcloud',kimi:'moonshot',github:'github'}[sn]||sn;const c=[...l.keys()].filter(k=>k.replace(/-/g,'').includes(alias)||(n==='google'&&k.includes('gemini'))||(n==='grok'&&k.includes('xai'))||(n==='claude'&&k.includes('anthropic')));return c.length===1?c[0]:null}
const nomIAForcee=k=>{const x=iasForcables().get(k);return x?x.nom:k};
function listeIAs(){const l=[...iasForcables().entries()];return l.length?l.map(([k,x])=>'• **/'+k+'** : '+x.nom+(x.perso?' (ta clé)':'')+' · '+x.n+' modèle'+(x.n>1?'s':'')).join('\n'):'Aucune IA disponible pour le moment.'}
function changerAssistant(id){const c=cur0();if(c&&c.m.length)c.assistant=id==='general'?undefined:id;else st.assistantSuivant=id==='general'?null:id;save();majModes();render();const a=assistantCourant();toast(a.id==='general'?'Assistant : Nexus':'Assistant : '+(a.ic||!a.e?'':a.e+' ')+a.nom);JN.log('assistant',{id:a.id.slice(0,20)})}
function majModes(){const m=$('#modes');if(!m)return;const a=assistantCourant(),l=[];{const p=projetDe(cur0())||(st.projetSuivant&&projets().find(x=>x.id===st.projetSuivant));if(p)l.push(['pj','Projet : '+p.nom])}if(a.id!=='general')l.push(['as',((a.ic||!a.e)?'':a.e+' ')+a.nom]);{const c=cur0();if(c&&c.ia)l.push(['ia','IA : '+nomIAForcee(c.ia)])}if(st.comparer)l.push(['cmp',st.comparer==='aveugle'?'Duel à l\'aveugle':'Comparaison']);if(st.reflexion)l.push(['rfx','Réflexion approfondie']);if(st.recherche)l.push(['rch','Recherche approfondie']);
  m.innerHTML=l.map(([k,t])=>'<span>'+esc(t)+'<button type="button" data-mode="'+k+'" aria-label="Retirer : '+esc(t)+'">✕</button></span>').join('');m.hidden=!l.length;majBoutonAssistant();majModeTete();try{mesures()}catch{}}
$('#modes').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(!b)return;const k=b.dataset.mode;if(k==='ia'){const c=cur0();if(c){c.ia=undefined;save()}majModes();toast('Nexus choisit de nouveau l\'IA');return}if(k==='pj'){const c=cur0();if(c&&c.m.length){c.projet=undefined;save()}st.projetSuivant=null;majModes();toast('Conversation retirée du projet');return}if(k==='as')changerAssistant('general');else if(k==='rfx'){st.reflexion=false;S.s('reflexion',false);majModes()}else if(k==='cmp'){st.comparer=null;majModes()}else if(k==='hl'){st.horsLigne=false;S.s('horsligne',false);upd();majModes();toast('Mode normal : chaque réponse vient de la meilleure IA disponible')}else{st.recherche=false;majModes()}});
// Historique : les créations du studio et les documents se retrouvent ici, comme les conversations
function majEspacesHist(pv){let z=$('#hist-espaces');if(!z){z=document.createElement('div');z.id='hist-espaces';z.className='hist-espaces';const hl=$('#hl');if(!hl)return;hl.parentNode.insertBefore(z,hl)}
  /* 3.7 : un seul registre « Mes créations » (documents, fichiers, tableaux, mini-applis, images, vidéos, musiques…) */
  if(pv){z.hidden=true;return}let n=0;try{n=CR.registre().length}catch{}
  z.hidden=!n;z.innerHTML=n?'<button type="button" data-esp="creations"><span class="mi" aria-hidden="true">'+ic('palette',17)+'</span><span>Mes créations<small>'+n+' création'+(n>1?'s':'')+'</small></span></button>':''}
document.addEventListener('click',e=>{const b=e.target.closest('[data-esp]');if(!b)return;if(b.dataset.esp==='creations')ouvrirCreations();else ouvrirDocument('',{liste:true})});
// ---------- MODES DE FONCTIONNEMENT (3.6) : bouton à côté de l'historique, demi-menu, une page par mode ----------
// Seulement des façons de travailler (pas de raccourcis) ; chaque conversation garde son mode et le retrouve dans l'historique.
const MODES=[{k:'approfondi',i:'cerveau',t:'Approfondi',s:'Recherche sur Internet et réflexion de plusieurs IA'},
  {k:'studio',i:'palette',t:'Studio de création',s:'Image, vidéo et musique, avec tous les réglages'},
  {k:'document',i:'document',t:'Document',s:'Rédiger et retoucher un long texte'},
  {k:'vocal',i:'casque',t:'Conversation vocale',s:'Parle, Nexus te répond à voix haute'},
  {k:'comparer',i:'colonnes',t:'Comparer les IA',s:'Plusieurs IA côte à côte, ou à l\'aveugle'}];
const MODE_TETE={approfondi:{i:'cerveau',t:'Mode approfondi',s:'Recherche sur Internet et réflexion de plusieurs IA : réponses plus complètes et sourcées, plus lentes. Ce mode consomme davantage de quotas et de crédits.'},
  comparer:{i:'colonnes',t:'Comparer les IA',s:'Chaque message est envoyé à plusieurs IA à la fois. Ce mode consomme davantage de quotas.'},
  vocal:{i:'casque',t:'Conversation vocale',s:'Les échanges à voix haute de cette conversation.'}};
const ICONE_MODE={approfondi:'cerveau',comparer:'colonnes',vocal:'casque'};
// Bandeau compact dès que la conversation a commencé (journal 3.6 : 3 à 4 lignes, trop de place sur téléphone) ; le texte complet reste au début, ou en touchant le bandeau.
const MODE_COURT={approfondi:'Sourcé · consomme davantage',comparer:'Plusieurs IA · consomme davantage',vocal:'Échanges à voix haute'};
function modeCourant(){const c=cur0();if(c&&c.m.length)return c.mode||null;return st.modeSuivant||(c&&c.mode)||null}
function majModeTete(){const el=$('#modetete');if(!el)return;const k=modeCourant(),d=k&&MODE_TETE[k];document.documentElement.classList.toggle('avec-mode',!!d);{const b=$('#modesb');if(b)b.classList.toggle('on',!!d)}
  if(!d){el.hidden=true;el.innerHTML='';return}
  const c=cur0(),cmp=(c&&c.m.length?c.cmp:st.cmpSuivant)||'ouvert',compact=!!(c&&c.m.length)&&!st.modeDetail;el.classList.toggle('compact',compact);
  el.innerHTML='<span class="mi" aria-hidden="true">'+ic(d.i,compact?15:18)+'</span><div class="mt2"><b>'+esc(d.t)+'</b><small>'+esc(compact?MODE_COURT[k]||'':d.s)+'</small>'+(k==='comparer'?'<div class="seg" role="group" aria-label="Façon de comparer"><button type="button" data-cmp="ouvert" aria-pressed="'+(cmp!=='aveugle')+'">Côte à côte</button><button type="button" data-cmp="aveugle" aria-pressed="'+(cmp==='aveugle')+'">À l\'aveugle</button></div>':'')+'</div><button type="button" class="mx" data-mt="fermer" title="Quitter ce mode" aria-label="Quitter le mode '+esc(d.t)+'">'+ic('fermer',16)+'</button>';
  el.hidden=false}
$('#modetete').addEventListener('click',e=>{const b=e.target.closest('[data-mt],[data-cmp]');if(!b){st.modeDetail=!st.modeDetail;majModeTete();return}
  if(b.dataset.mt==='fermer'){JN.log('mode',{quitte:modeCourant()});newChat();return}
  const v=b.dataset.cmp==='aveugle'?'aveugle':'ouvert',c=cur0();if(c&&c.m.length){c.cmp=v;save()}else st.cmpSuivant=v;majModeTete();toast(v==='aveugle'?'Duel à l\'aveugle : 2 IA anonymes, tu votes, puis leurs noms s\'affichent':'Côte à côte : 3 IA répondent, tu choisis la meilleure')});
function fermerModes(){const m=$('#menu-modes');if(m&&!m.hidden){m.hidden=true;$('#modesb').setAttribute('aria-expanded','false')}}
function ouvrirModes(){const m=$('#menu-modes'),k=modeCourant();
  m.innerHTML='<div class="mm-t">Modes</div>'+MODES.map(o=>'<button type="button" role="menuitem" data-modek="'+o.k+'"><span class="mi" aria-hidden="true">'+ic(o.i,20)+'</span><span class="mt2">'+esc(o.t)+'<small>'+esc(o.s)+'</small></span>'+(o.k===k?'<span class="etat">en cours</span>':'')+'</button>').join('');
  m.hidden=false;$('#modesb').setAttribute('aria-expanded','true');const p=m.querySelector('button');if(p)p.focus()}
function choisirMode(k){fermerModes();fermerOutils();JN.log('mode',{ouvre:k});
  if(k==='studio'){ouvrirStudio();return}if(k==='document'){ouvrirDocument('');return}
  if(k==='vocal'){const c=cur0();if(!c||!c.m.length){newChat();st.modeSuivant='vocal';majModeTete()}ouvrirVocal();return}
  if(k==='approfondi'||k==='comparer'){newChat();st.modeSuivant=k;st.cmpSuivant='ouvert';majModeTete();view('chat');setTimeout(()=>{try{$('#in').focus()}catch{}},60)}}
$('#modesb').innerHTML=ic('etincelles',19);
$('#modesb').addEventListener('click',e=>{e.stopPropagation();const m=$('#menu-modes');if(m.hidden)ouvrirModes();else fermerModes()});
$('#menu-modes').addEventListener('click',e=>{const b=e.target.closest('[data-modek]');if(b)choisirMode(b.dataset.modek)});
document.addEventListener('click',e=>{if(!e.target.closest('#menu-modes,#modesb'))fermerModes()});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;fermerModes();try{if(FR&&!FR.hidden&&!FR.querySelector('[data-a="frok"]'))FR.hidden=true}catch{}});
// Bouton Assistant dans la barre d'écriture (à la place de l'ancien menu ✦) : on change d'assistant en un geste
function majBoutonAssistant(){const b=$('#outils');if(!b)return;const a=assistantCourant(),perso=a&&a.id!=='general';b.classList.toggle('on',!!perso);b.title='Assistant : '+(a?a.nom:'Nexus');b.setAttribute('aria-label','Assistant : '+(a?a.nom:'Nexus')+'. Touche pour en changer')}
function fermerOutils(){const m=$('#menu-outils');if(m&&!m.hidden){m.hidden=true;$('#outils').setAttribute('aria-expanded','false')}}
function preremplir(t){const i=$('#in');i.value=t;i.dispatchEvent(new Event('input'));i.focus();try{i.setSelectionRange(t.length,t.length)}catch{}}
function outil(k){fermerOutils();JN.log('outil',{k});
  if(k==='rfx'||k==='rch'||k==='approfondi'){choisirMode('approfondi');return}if(k==='cmp'||k==='duel'||k==='comparer'){choisirMode('comparer');if(k==='duel'){st.cmpSuivant='aveugle';majModeTete()}return}if(k==='studio'){choisirMode('studio');return}if(k==='doc'){choisirMode('document');return}if(k==='voc'){choisirMode('vocal');return}
  if(k==='rfx'){st.reflexion=!st.reflexion;S.s('reflexion',st.reflexion);toast(st.reflexion?'🧠 Réflexion approfondie activée : réponses plus solides, un peu plus lentes':'Réflexion approfondie désactivée')}
  else if(k==='rch'){st.recherche=!st.recherche;majModes();toast(st.recherche?'🔎 Recherche approfondie activée pour tes messages (touche l\'étiquette pour l\'arrêter)':'Recherche approfondie arrêtée')}
  else if(k==='prompts'){ouvrirPrompts();return}
  else if(k==='cmp'||k==='duel'){const v=k==='cmp'?'ouvert':'aveugle';st.comparer=st.comparer===v?null:v;toast(st.comparer?(v==='ouvert'?'Comparaison : ton prochain message ira à 3 IA à la fois':'Duel à l\'aveugle : ton prochain message ira à 2 IA anonymes'):'Comparaison annulée')}
  else if(k==='img')preremplir('Génère une image de ');
  else if(k==='studio'){ouvrirStudio();return}
  else if(k==='doc')ouvrirDocument('');
  else if(k==='voc')ouvrirVocal();
  else if(k==='as')choisirAssistant();
  else if(k==='code')preremplir('Écris et exécute un code Python qui ');
  else if(k==='min')preremplir('Minuteur 5 minutes');
  else if(k==='mission')preremplir('Organise-moi ');
  else if(k==='appli')preremplir('Crée une mini-appli : ');
  else if(k==='action'||k==='mail')preremplir('Écris un mail à ');
  else if(k==='sms')preremplir('Envoie un SMS à ');
  else if(k==='agenda')preremplir('Ajoute à mon agenda : ');
  else if(k==='hl'){st.horsLigne=!st.horsLigne;S.s('horsligne',st.horsLigne);upd();toast(st.horsLigne?'Mode Local : Nexus répond sans IA, sur ton appareil. Demande-lui simplement.':'Mode normal : chaque réponse vient de la meilleure IA disponible')}
  majModes()}
$('#modeia').onclick=()=>{st.horsLigne=!st.horsLigne;S.s('horsligne',st.horsLigne);upd();majModes();JN.log('mode',{local:st.horsLigne});toast(st.horsLigne?'Mode Local : Nexus répond sans IA, sur ton appareil. Demande-lui simplement.':'Mode IA : chaque réponse vient de la meilleure IA disponible');$('#in').focus()};
$('#outils').innerHTML=ic('personne',20);$('#outils').onclick=e=>{e.stopPropagation();fermerModes();choisirAssistant()};majBoutonAssistant();
$('#menu-outils').addEventListener('click',e=>{const b=e.target.closest('[data-outil]');if(b)outil(b.dataset.outil)});
document.addEventListener('click',e=>{if(!e.target.closest('#menu-outils,#outils'))fermerOutils()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){fermerOutils();const p=document.querySelector('.appli.plein');if(p)pleinEcranAppli(p,false);else if(FR.hidden&&panneauOuvert())fermerPanneau()}});
function choisirAssistant(){const a=assistantCourant(),tous=[...ASSISTANTS,...assistantsPerso()];FR.hidden=false;
  FR.innerHTML='<div class="frb"><h2>Choisir un assistant</h2><p class="note">L\'assistant donne un rôle à Nexus pour cette conversation. Crée les tiens dans Réglages → Personnalisation.</p><div class="choix-as">'+tous.map(x=>'<button type="button" data-a="aschoix" data-id="'+esc(x.id)+'" class="'+(x.id===a.id?'on':'')+'"><span>'+(x.ic?ic(x.ic,18):x.e?esc(x.e):ic('personne',18))+' <b>'+esc(x.nom)+'</b></span><small>'+esc(x.d||'')+'</small></button>').join('')+'</div><button class="b2" data-a="frclose">Fermer</button></div>'}
// Commandes « / » : taper « / » au début du message affiche les raccourcis (outils et assistants)
const COMMANDES=()=>[{c:'/approfondi',t:'Mode approfondi (recherche et réflexion)',k:'approfondi'},{c:'/studio',t:'Studio de création',k:'studio'},{c:'/comparer',t:'Comparer les IA',k:'comparer'},{c:'/image',t:'Créer une image',k:'img'},{c:'/recherche',t:'Mode approfondi',k:'rch'},{c:'/reflexion',t:'Mode approfondi',k:'rfx'},{c:'/document',t:'Mode document',k:'doc'},{c:'/vocal',t:'Conversation vocale',k:'voc'},{c:'/prompts',t:'Mes prompts enregistrés',k:'prompts'},{c:'/code',t:'Exécuter du code',k:'code'},{c:'/minuteur',t:'Minuteur',k:'min'},{c:'/appli',t:'Mini-appli (quiz, jeu, outil…)',k:'appli'},{c:'/mission',t:'Mission (organiser un projet)',k:'mission'},{c:'/mail',t:'Préparer un mail',k:'mail'},{c:'/sms',t:'Préparer un SMS',k:'sms'},{c:'/agenda',t:'Ajouter à l\'agenda',k:'agenda'},{c:'/assistant',t:'Choisir un assistant',k:'as'},{c:'/ia',t:'Voir les IA que tu peux forcer',ia:'liste'},{c:'/auto',t:'Laisser Nexus choisir l\'IA',ia:'auto'},...(()=>{try{return[...iasForcables().entries()].map(([k,x])=>({c:'/'+k,t:'Utiliser '+x.nom+(x.perso?' (ta clé)':''),ia:k}))}catch{return[]}})(),
  ...[...ASSISTANTS.slice(1),...assistantsPerso()].map(a=>({c:'/'+String(a.id).replace(/^perso-/,''),t:((a.ic||!a.e)?'':a.e+' ')+a.nom,as:a.id}))];
let slashSel=0;
function majSlash(){const i=$('#in'),box=$('#slash'),v=i.value;if(/^@[\wàâçéèêëîïôûùüÿœ-]*$/i.test(v)){majMention(v);return}if(!/^\/[\wàâçéèêëîïôûùüÿœ-]*$/i.test(v)){box.hidden=true;return}const q=nm(v.slice(1)),rang=x=>{const c=nm(x.c.slice(1)),t=nm(x.t);return c.startsWith(q)?0:(' '+t).includes(' '+q)?1:(c+' '+t).includes(q)?2:9},l=COMMANDES().map(x=>[rang(x),x]).filter(y=>y[0]<9).sort((a,b)=>a[0]-b[0]).map(y=>y[1]).slice(0,8);if(!l.length){box.hidden=true;return}slashSel=Math.min(slashSel,l.length-1);
  box.innerHTML=l.map((x,n)=>'<button type="button" role="option" data-slash="'+n+'" class="'+(n===slashSel?'sel':'')+'" aria-selected="'+(n===slashSel)+'"><b>'+esc(x.c)+'</b> '+esc(x.t)+'</button>').join('');box.hidden=false;box._l=l;try{mesures()}catch{}}
function majMention(v){const box=$('#slash'),q=nm(v.slice(1)),l=[...ASSISTANTS.slice(1),...assistantsPerso()].map(a=>({c:'@'+poignee(a),t:((a.ic||!a.e)?'':a.e+' ')+a.nom+' · pour ce message',mention:poignee(a),n:nm(a.nom)})).filter(x=>!q||x.mention.startsWith(q)||(' '+x.n).includes(' '+q)).slice(0,8);
  if(!l.length){box.hidden=true;return}slashSel=Math.min(slashSel,l.length-1);box.innerHTML=l.map((x,n)=>'<button type="button" role="option" data-slash="'+n+'" class="'+(n===slashSel?'sel':'')+'" aria-selected="'+(n===slashSel)+'"><b>'+esc(x.c)+'</b> '+esc(x.t)+'</button>').join('');box.hidden=false;box._l=l;try{mesures()}catch{}}
function choisirSlash(n){const box=$('#slash'),x=box._l&&box._l[n];if(!x)return;if(x.ia){box.hidden=true;if(x.ia==='liste'||x.ia==='auto'){$('#in').value='';send('/'+(x.ia==='liste'?'ia':'auto'))}else preremplir('/'+x.ia+' ');return}if(x.mention){box.hidden=true;preremplir('@'+x.mention+' ');return}box.hidden=true;$('#in').value='';$('#in').dispatchEvent(new Event('input'));if(x.as)changerAssistant(x.as);else outil(x.k)}
$('#in').addEventListener('input',()=>{slashSel=0;majSlash()});
$('#in').addEventListener('keydown',e=>{const box=$('#slash');if(box.hidden)return;const n=(box._l||[]).length;if(e.key==='ArrowDown'){e.preventDefault();slashSel=(slashSel+1)%n;majSlash()}else if(e.key==='ArrowUp'){e.preventDefault();slashSel=(slashSel-1+n)%n;majSlash()}else if(e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();choisirSlash(slashSel)}else if(e.key==='Escape'){box.hidden=true}},true);
$('#slash').addEventListener('click',e=>{const b=e.target.closest('[data-slash]');if(b)choisirSlash(+b.dataset.slash)});
majModes();
// Bouton « revenir en bas » quand on remonte dans la conversation
{const box=$('#msgs'),bt=$('#descendre');if(bt){const maj=()=>bt.classList.toggle('vu',box.scrollHeight-box.scrollTop-box.clientHeight>240);box.addEventListener('scroll',maj,{passive:true});bt.onclick=()=>{box.scrollTo({top:box.scrollHeight,behavior:'smooth'})};new MutationObserver(maj).observe(box,{childList:true,subtree:true})}}
// Coller une image ou un fichier, ou le glisser-déposer dans la fenêtre
function joindreFichier(f){try{const dt=new DataTransfer();dt.items.add(f);const inp=$('#attfile');inp.files=dt.files;inp.dispatchEvent(new Event('change'))}catch{toast('Utilise le trombone pour joindre ce fichier')}}
$('#in').addEventListener('paste',e=>{const f=[...(e.clipboardData&&e.clipboardData.files||[])][0];if(f){e.preventDefault();joindreFichier(f)}});
addEventListener('dragover',e=>{if([...(e.dataTransfer&&e.dataTransfer.types||[])].includes('Files')){e.preventDefault();racine.classList.add('depot')}});
addEventListener('dragleave',e=>{if(!e.relatedTarget)racine.classList.remove('depot')});
addEventListener('drop',e=>{racine.classList.remove('depot');const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(f){e.preventDefault();joindreFichier(f)}});$('#nw').onclick=newChat;$('#nw2').onclick=()=>{newChat();rhist()};$('#q').oninput=rhist;
let rec=null,micOn=false,micBase='';
const INTERRO=/^(qui|que|quoi|quand|où|ou|comment|pourquoi|combien|quel|quelle|quels|quelles|est[- ]ce|peux[- ]tu|peut[- ]on|as[- ]tu|es[- ]tu|tu peux|tu sais|sais[- ]tu|y a[- ]t[- ]il|c'est quoi)\b/i;
function ponctuer(t){t=String(t||'').replace(/\s+/g,' ').trim();if(!t)return t;t=t[0].toUpperCase()+t.slice(1);if(/[.!?…]$/.test(t))return t;if(INTERRO.test(t))return t+' ?';return t.split(' ').length>=6?t+'.':t}
function stopMic(){micOn=false;micBase='';if(rec){try{rec.onresult=null;rec.onend=null;rec.onerror=null;rec.abort?rec.abort():rec.stop()}catch{}rec=null}$('#mic').classList.remove('on')}
// Dictée par enregistrement + transcription : fonctionne partout (iPhone en app installée compris), 2 min au plus.
let enreg=null,enregT=0;const dicteeDirect={t:0,base:'',fini:true};
async function dicteeEnreg(){
  if(enreg){const e=enreg;enreg=null;clearTimeout(enregT);clearInterval(dicteeDirect.t);$('#mic').classList.remove('on');const d=e.duree(),blob=await e.arreter();const base=dicteeDirect.base;dicteeDirect.fini=true;if(d<0.7){toast('Trop court');return}
    toast('Transcription…');try{const t=await transcrireAuto(new File([blob],'dictee.'+(/mp4/.test(blob.type)?'m4a':'webm'),{type:blob.type}),WORKER_URL,{langue:langueParole(),indice:indiceParole()});const inp=$('#in');if(!t.texte){inp.value=base;inp.dispatchEvent(new Event('input'));toast('Je n\'ai rien entendu');return}inp.value=(base+' '+ponctuer(t.texte)).trim();inp.dispatchEvent(new Event('input'));inp.focus();JN.log('mic',{etat:'transcrit',s:Math.round(d)})}catch(x){const inp=$('#in');inp.value=inp.value.replace(/ …$/,'');inp.dispatchEvent(new Event('input'));toast('Transcription impossible : '+String(x&&x.message||x).slice(0,60))}return}
  try{enreg=await MED.demarrerEnregistrement();$('#mic').classList.add('on');toast('🎙️ Je t\'écoute… touche le micro pour terminer');JN.log('mic',{etat:'enregistrement'});enregT=setTimeout(()=>{if(enreg)dicteeEnreg()},120000);
    // Texte en direct : toutes les 5 s (8 s après 20 s de parole ; 3.5.1 : moins d'envois, quotas épargnés), ce qui a été dit jusqu'ici est transcrit et affiché ;
    // la transcription finale, plus précise, remplace ce brouillon quand on touche le micro.
    const e=enreg;dicteeDirect.base=$('#in').value.trim();dicteeDirect.fini=false;let enCours=false,dernier=0;
    dicteeDirect.t=setInterval(async()=>{const d=e.duree();if(enCours||enreg!==e||d<2.5||d>90||Date.now()-dernier<(d>20?8000:5000))return;enCours=true;dernier=Date.now();
      try{const b=e.apercu();const t=await transcrireAuto(new File([b],'dictee.'+(/mp4/.test(b.type)?'m4a':'webm'),{type:b.type}),WORKER_URL,{langue:langueParole(),indice:indiceParole()});if(enreg===e&&!dicteeDirect.fini&&t.texte){const inp=$('#in');inp.value=(dicteeDirect.base+' '+t.texte).trim()+' …';inp.dispatchEvent(new Event('input'))}}catch{}finally{enCours=false}},500)}
  catch(x){enreg=null;toast(/denied|not ?allowed|permission/i.test(String(x&&(x.name||x.message)))?'Micro refusé : autorise-le dans les réglages':'Micro impossible : '+String(x&&x.message||x).slice(0,50))}}
$('#mic').onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if(enreg||(!SR&&audioDispo())||(isStandalone()&&plat()==='ios'&&audioDispo())){dicteeEnreg();return}
if(!SR){toast(plat()==='ios'?'Sur iPhone, dicte avec le micro 🎤 du clavier':'Micro non disponible dans ce navigateur : essaie Chrome ou Edge');JN.log('mic',{etat:'indisponible'});return}
if(micOn){stopMic();JN.log('mic',{etat:'stop'});return}
try{rec=new SR();rec.lang='fr-FR';rec.continuous=true;rec.interimResults=true;rec.maxAlternatives=1;micOn=true;micBase=$('#in').value.trim();$('#mic').classList.add('on');JN.log('mic',{etat:'start'});
rec.onresult=e=>{let interim='';for(let k=e.resultIndex;k<e.results.length;k++){const r=e.results[k];if(r.isFinal)micBase=(micBase+' '+ponctuer(r[0].transcript)).trim();else interim+=r[0].transcript}const inp=$('#in');inp.value=(micBase+(interim?' '+interim.trim():'')).trim();inp.dispatchEvent(new Event('input'))};
rec.onerror=e=>{JN.log('mic',{etat:'erreur',err:e&&e.error});if(e&&(e.error==='not-allowed'||e.error==='service-not-allowed')){stopMic();if(e.error==='service-not-allowed'&&audioDispo()){dicteeEnreg();return}toast('Micro refusé : autorise-le dans les réglages')}};
rec.onend=()=>{if(micOn){try{rec.start()}catch{stopMic()}}};
rec.start()}catch(x){stopMic();toast('Micro impossible');JN.log('mic',{etat:'exception',msg:String(x&&x.message||x)})}};
// ---- Voix : celle de l'appareil (gratuite), lue par phrases pour garder une intonation naturelle
let ttsI=null,voixNom=S.g('voix','');
// Voix françaises DE FRANCE seulement (fr-FR) : jamais le Canada (Amélie), la Belgique ou la Suisse, sauf si l'appareil n'a rien d'autre.
const voixFR=()=>{try{const t=(speechSynthesis.getVoices()||[]).filter(v=>/^fr/i.test(v.lang)),f=t.filter(v=>/^fr[-_]fr$/i.test(v.lang));return f.length?f:t}catch{return[]}};
// La liste des voix arrive en retard sur iPhone : on la demande dès le démarrage, pour que la 1re phrase ait déjà la bonne voix.
// Dès que la liste arrive : on remplit le choix de voix des Réglages s'il est affiché, et on note au journal les voix trouvées (diagnostic).
let voixNotees=false;function majListeVoix(){try{const vs=voixTriees(),sel=document.getElementById('voxsel');
  if(sel&&vs.length&&!sel.querySelector('option[value^="com."],option:not([value=""]):not([value^="perso:"])')){sel.innerHTML='<option value="">Voix de l\'appareil : automatique ('+esc(nomVoix(vs[0]))+')</option>'+vs.map(v=>'<option value="'+esc(idVoix(v))+'"'+(idVoix(v)===voixNom||v.name===voixNom?' selected':'')+'>'+esc(nomVoix(v))+'</option>').join('')+optionsVoixPerso()}
  if(!voixNotees&&vs.length){voixNotees=true;const tout=speechSynthesis.getVoices()||[];JN.log('voix_dispo',{total:tout.length,fr_france:vs.length,choisie:meilleureVoix()&&nomVoix(meilleureVoix()),liste:vs.slice(0,8).map(nomVoix)})}}catch{}}
try{speechSynthesis.getVoices();speechSynthesis.addEventListener('voiceschanged',majListeVoix);setTimeout(majListeVoix,1500);setTimeout(majListeVoix,5000)}catch{}
// Dictée et conversation : la langue de l'appareil (français par défaut) et le fil de la conversation comme indice pour Whisper.
function langueParole(){const l=String(navigator.language||'fr').slice(0,2).toLowerCase();return /^[a-z]{2}$/.test(l)?l:'fr'}
function indiceParole(){let d='';try{const c=cur0();d=c?c.m.slice(-2).map(x=>String(x.c||'').replace(/[`*#>_]/g,' ').slice(0,150)).join(' '):''}catch{}return ('Conversation en français avec Nexus, un assistant. '+d).replace(/\s+/g,' ').slice(0,400)}
// Qualité d'une voix d'après son nom ET son identifiant (sur iPhone : com.apple.voice.premium.fr-FR.Audrey, ...enhanced..., ...compact...).
// Premium (la plus naturelle) > de qualité (enhanced) > voix en ligne naturelles (Edge, Chrome) > voix de base ; jamais les voix robotiques.
// Les voix Siri ne sont pas proposées aux applis web par Apple.
// Qualité d'une voix sur TOUS les appareils, d'après son nom et son identifiant :
//  3 = premium / neuronale (iPhone-Mac « premium », Edge-Windows « Online (Natural) », voix « Neural »)
//  2 = très bonne (iPhone « de qualité / enhanced », Android-Chrome voix réseau Google « …-network », Chrome ordinateur « Google français »)
//  1 = correcte (voix installées sur Android, Samsung, Xiaomi : « …-local », « SMT… », moteur du téléphone)
//  0 = voix de base (iPhone « compact », anciennes voix Windows Hortense/Julie/Paul)   -1 = robotique (Eloquence, eSpeak, voix gadgets)
// Comment obtenir une voix plus naturelle, selon l'appareil
function conseilVoix(){const p=plat(),u=navigator.userAgent||'';
  if(p==='ios')return'Sur iPhone et iPad, Apple ne donne aux applis web que les voix de base (les voix « premium » ou Siri téléchargées restent réservées à l\'iPhone) : Nexus utilise la meilleure disponible.';
  if(p==='android')return/SamsungBrowser/.test(u)?'Pour une voix plus naturelle : Paramètres → Gestion globale → Synthèse vocale → choisis <b>Services Google</b> comme moteur, puis installe les données vocales <b>Français (France)</b>. Une voix plus naturelle est souvent disponible dans <b>Chrome</b>.':'Pour une voix plus naturelle : Paramètres → Accessibilité (ou Gestion globale / Langue et saisie) → Synthèse vocale → moteur <b>Services Google</b> → installe les données vocales <b>Français (France)</b>, version haute qualité.';
  if(/Edg\//.test(u))return'Sur Edge, les voix « Online (Natural) » sont les plus naturelles : Nexus les choisit seul.';
  if(/Mac/.test(u))return'Sur Mac : Réglages Système → Accessibilité → Contenu énoncé → Voix du système → Gérer les voix → Français (France) → télécharge <b>Audrey (premium)</b>.';
  return'Sur ordinateur, <b>Edge</b> et <b>Chrome</b> proposent des voix françaises plus naturelles que les autres navigateurs.'}
function qualiteVoix(v){const t=(v.name+' '+(v.voiceURI||'')).toLowerCase();
  if(/eloquence|espeak|grandma|grandpa|grand-m|grand-p|jacques|eddy|flo\b|reed|rocko|sandy|shelley|bahh|bells|boing|bubbles|cellos|wobble|zarvox|trinoids|whisper|organ|bad news|good news|jester|superstar|albert|fred|junior|ralph|kathy/.test(t))return -1;
  if(/premium|neural|natural|wavenet|studio|journey/.test(t))return 3;
  if(/enhanced|qualit|amélior|ameliore|network|réseau|reseau|online|google/.test(t))return 2;
  if(/compact|hortense|julie|paul|microsoft (hortense|julie|paul)/.test(t))return 0;
  return 1}
function noteVoix(v){const t=(v.name+' '+(v.voiceURI||'')).toLowerCase();return qualiteVoix(v)*20+(/audrey/.test(t)?4:/thomas/.test(t)?3:/aur[ée]lie/.test(t)?-60:/denise|henri|vivienne|eloise|remy|rémi|google/.test(t)?2:0)+(/fr[-_]fr/i.test(v.lang)?2:-40)+(v.localService===false?1:0)} // Aurélie : pas choisie d'office (à la demande), reste sélectionnable
const nomVoix=v=>v.name.replace(/\s*\((premium|enhanced|de qualité|améliorée?)\)\s*/i,'')+({3:' (premium ★)',2:' (de qualité)',0:' (voix de base)','-1':' (robotique)'}[qualiteVoix(v)]||'');
const idVoix=v=>v.voiceURI||v.name;
function voixTriees(){return [...voixFR()].sort((x,y)=>noteVoix(y)-noteVoix(x))}
function meilleureVoix(){const vs=voixTriees();if(!vs.length)return null;if(voixNom){const p=vs.find(v=>idVoix(v)===voixNom)||vs.find(v=>v.name===voixNom);if(p)return p}return vs[0]}
function pourLire(t){return String(t||'').replace(/```[\s\S]*?```/g,' (voir le code à l\'écran) ').replace(/`([^`]+)`/g,'$1').replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/\[\d{1,2}\]/g,'').replace(/https?:\/\/\S+/g,'').replace(/^\s*\|?[\s:|-]+\|[\s:|-]*$/gm,'').replace(/^\s*\|(.*)\|\s*$/gm,'$1').replace(/\s*\|\s*/g,', ').replace(/^#{1,6}\s*/gm,'').replace(/^\s*[-*+]\s+\[[ xX]\]\s*/gm,'').replace(/^\s*[-*+•]\s+/gm,'').replace(/^\s*\d+[.)]\s+/gm,'').replace(/^\s*>\s?/gm,'').replace(/(\*\*|__|\*|_|~~)(.+?)\1/g,'$2').replace(/\p{Extended_Pictographic}|️/gu,'').replace(/\s*\n{2,}/g,'.\n').replace(/([^.!?…:;,])\n/g,'$1,\n').replace(/\n{2,}/g,'\n').replace(/[ \t]+/g,' ').replace(/ +([,.])/g,'$1').replace(/([.,])\s*[.,]/g,'$1').trim()}
function phrases(t){const ph=t.match(/[^.!?;:]+[.!?;:]*/g)||[t],out=[];let cur='';for(const p of ph){if((cur+p).length>230&&cur){out.push(cur.trim());cur=p}else cur+=p}if(cur.trim())out.push(cur.trim());return out}
// Voix d'une clé perso (au choix dans Réglages → Voix, jamais imposée : elle coûte un peu sur le compte de la clé).
let audioPerso=null;function arretVoix(){try{speechSynthesis.cancel()}catch{}try{if(audioPerso){audioPerso.pause();audioPerso=null}}catch{}}
function voixPersoChoisie(){if(!/^perso:/.test(voixNom||''))return null;const [nom,m]=voixNom.slice(6).split('|');const p=(st.perso||[]).find(x=>x&&x.nom===nom&&x.actif!==false&&x.apiKey);return p&&m?{p,m,k:p.nom+'|voix|'+m}:null}
function optionsVoixPerso(){const l=[];for(const p of st.perso||[]){if(!p||p.actif===false||!p.apiKey)continue;for(const m of (modelesParFonction(p.ids||[]).voix||[]).slice(0,3))l.push('<option value="'+esc('perso:'+p.nom+'|'+m)+'"'+(voixNom==='perso:'+p.nom+'|'+m?' selected':'')+'>Voix de ta clé '+esc(p.nom)+' ('+esc(m)+')</option>')}return l.join('')}
// Lit une suite de phrases avec la voix de la clé : chaque phrase est demandée pendant que la précédente est lue. -> {demarre}
async function parlerPerso(ph,{signal}={}){const v=voixPersoChoisie();if(!v)return null;let demarre=false;
  try{let suivant=voixPerso({url:v.p.url,apiKey:v.p.apiKey,model:v.m,texte:ph[0],fetchFn:(...x)=>fetch(...x)});
    for(let i=0;i<ph.length;i++){if(signal&&signal.aborted)break;const blob=await suivant;if(i+1<ph.length)suivant=voixPerso({url:v.p.url,apiKey:v.p.apiKey,model:v.m,texte:ph[i+1],fetchFn:(...x)=>fetch(...x)});
      await new Promise(ok=>{const au=new Audio(URL.createObjectURL(blob));audioPerso=au;au.onended=ok;au.onerror=ok;if(signal)signal.addEventListener('abort',()=>{try{au.pause()}catch{}ok()},{once:true});au.play().then(()=>{demarre=true}).catch(ok)})}
    return{demarre}}catch(e){pauseSpe(v.k,e);JN.log('tts',{etat:'erreur_perso',msg:String(e&&e.message||e).slice(0,100)});return demarre?{demarre}:null}}
function lireAppareil(txt){if(!('speechSynthesis' in window)){toast('Lecture vocale indisponible');return}const v=meilleureVoix(),ph=phrases(pourLire(txt).slice(0,5000));ph.forEach((ch,i)=>{const u=new SpeechSynthesisUtterance(ch);u.lang=(v&&v.lang)||'fr-FR';if(v)u.voice=v;u.rate=1;u.pitch=1;u.volume=1;if(i===ph.length-1)u.onend=()=>{if(ttsI===txt)ttsI=null};window.speechSynthesis.speak(u)});JN.log('tts',{etat:'start',moteur:'appareil',voix:v&&v.name})}
function lire(txt){const meme=ttsI===txt;arretVoix();if(meme){ttsI=null;JN.log('tts',{etat:'stop'});return}ttsI=txt;if(voixPersoChoisie()){JN.log('tts',{etat:'start',moteur:'perso'});parlerPerso(phrases(pourLire(txt).slice(0,5000))).then(r=>{if(!r&&ttsI===txt)lireAppareil(txt);else if(ttsI===txt)ttsI=null});return}lireAppareil(txt)}
if('speechSynthesis' in window)speechSynthesis.onvoiceschanged=()=>{if(document.querySelector('#v-set.on'))rset()};
const IC_SEND='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"></path><path d="M22 2 15 22l-4-9-9-4 20-7z"></path></svg>';
const IC_STOP='<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"></rect></svg>';
$('#att').onclick=()=>$('#attfile').click();const TXT=/\.(txt|md|markdown|csv|tsv|json|jsonl|xml|html?|css|js|mjs|ts|tsx|jsx|py|java|c|h|cpp|cs|go|rs|php|rb|sh|sql|log|ya?ml|toml|ini|cfg|conf|env|svg|srt|vtt|tex)$/i,IMGEXT=/\.(png|jpe?g|gif|webp|heic|heif|bmp)$/i,PDOC=/\.(pdf|docx|xlsx|xls|ods|pptx|odt|odp)$/i;
const kb=n=>n<1024?n+' o':n<1048576?Math.round(n/1024)+' Ko':(n/1048576).toFixed(1)+' Mo';
function updSb(){const b=$('#sb');if(!b)return;b.disabled=false;const h=st.busy?IC_STOP:IC_SEND;if(b.innerHTML!==h)b.innerHTML=h}
const invite=()=>innerWidth<400?'Message…':'Écris à NEXUS…';
function chip(){const c=$('#fchip');if(!pf){c.style.display='none';{const th=$('#fth');if(th)th.style.display='none'}$('#focr').style.display='none';{const fe=$('#fed');if(fe)fe.style.display='none'}$('#bar').classList.remove('hf');$('#v-chat').classList.remove('hf');$('#in').placeholder=invite()}else{c.style.display='flex';{const th=$('#fth');if(th){if((pf.kind==='image'||pf.kind==='video')&&pf.img){th.src=pf.img;th.style.display='block'}else th.style.display='none'}}$('#focr').style.display=pf.kind==='image'?'inline-block':'none';{const fe=$('#fed');if(fe)fe.style.display=pf.kind==='image'?'inline-block':'none'}$('#bar').classList.add('hf');$('#v-chat').classList.add('hf');$('#fname').innerHTML=(pf.kind==='image'?'':ic(pf.kind==='video'?'video':pf.src==='audio'?'journalAudio':'document',15,'enligne')+' ')+esc(pf.name)+' · '+kb(pf.size)+(pf.trunc?' · coupé':'');$('#in').placeholder=innerWidth<400?'Ta question…':'Pose ta question sur ce fichier…'}updSb();try{reclavier()}catch{}}
function shrink(f){return new Promise((ok,ko)=>{const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{try{const w=im.naturalWidth,h=im.naturalHeight;if(!w||!h)throw new Error('vide');const go=(mx,q)=>{const k=Math.min(1,mx/Math.max(w,h)),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(w*k));cv.height=Math.max(1,Math.round(h*k));const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);cx.drawImage(im,0,0,cv.width,cv.height);return cv.toDataURL('image/jpeg',q)};let d=go(1024,.75);if(d.length>900000)d=go(768,.6);URL.revokeObjectURL(u);ok(d)}catch(e){URL.revokeObjectURL(u);ko(e)}};im.onerror=()=>{URL.revokeObjectURL(u);ko(new Error('image illisible'))};im.src=u})}
$('#attfile').onchange=async e=>{const f=e.target.files&&e.target.files[0];if(!f)return;try{
if(f.type.startsWith('image/')||IMGEXT.test(f.name)){const d=await shrink(f);pf={name:f.name,size:f.size,kind:'image',img:d,file:f}}
else if(PDOC.test(f.name)||/pdf|officedocument|opendocument/.test(f.type)){toast('Lecture du document…');const T=await needTools();const r=await T.readDoc(f,p=>toast(p));if(!r.text||r.text.length<3)throw new Error('aucun texte');pf={name:f.name,size:f.size,kind:'text',text:r.text.slice(0,150000),trunc:!!r.trunc||r.text.length>150000,src:r.src}}
else if(f.type.startsWith('text/')||TXT.test(f.name)||['application/json','application/xml'].includes(f.type)){const raw=await f.slice(0,200000).text();if(raw.includes('\u0000'))throw new Error('binaire');pf={name:f.name,size:f.size,kind:'text',text:raw.slice(0,150000),trunc:f.size>200000||raw.length>150000}}
else if(f.type.startsWith('video/')||/\.(mp4|mov|m4v|webm|mkv|avi|3gp)$/i.test(f.name)){
  toast('Préparation de la vidéo (sur ton appareil)…');let mo=null;try{mo=await MED.mosaiqueVideo(f)}catch(x){JN.log('video_images',{ok:false,msg:String(x&&x.message||x).slice(0,100),nom:f.name,taille:f.size});mo={image:null,duree:null}} /* 3.5.1 : la vidéo reste jointe (une clé peut la regarder entière) */let tr='';
  if(audioDispo()&&navigator.onLine){try{const t=await transcrireAuto(f,{onProgress:p=>toast(p)});tr=t.texte}catch(x){JN.log('video_son',{msg:String(x&&x.message||x).slice(0,80)})}}
  pf={name:f.name,size:f.size,kind:'video',img:mo.image,text:tr,duree:mo.duree,file:f}}
else if(f.type.startsWith('audio/')||/\.(mp3|m4a|wav|ogg|oga|opus|aac|flac|weba|amr)$/i.test(f.name)){
  if(!audioDispo())throw new Error('transcription indisponible pour le moment');if(!navigator.onLine)throw new Error('pas de connexion');
  toast('Transcription de l\'audio…');const t=await transcrireAuto(f,{onProgress:p=>toast(p)});if(!t.texte)throw new Error('aucune parole détectée');
  const d=t.duree?' ('+Math.floor(t.duree/60)+' min '+String(Math.round(t.duree%60)).padStart(2,'0')+' s)':'';
  pf={name:f.name,size:f.size,kind:'text',src:'audio',text:'Transcription de « '+f.name+' »'+d+' :\n'+t.texte,trunc:!!t.tronque};JN.log('audio_transcrit',{s:Math.round(t.duree||0)})}
else{toast('Format non pris en charge');return}
if(DATAEXT.test(f.name)&&f.size<=25e6&&pf.kind==='text')pf.donnee=await f.arrayBuffer();
st.card=null;chip();render();$('#in').focus();toast(pf.trunc?'Fichier coupé':'Fichier prêt')}catch(x){L('file_error',{name:f.name,msg:String(x&&x.message||x).slice(0,120)});toast('Impossible de lire : '+String(x&&x.message||x).slice(0,60))}finally{e.target.value=''}};
$('#fx').onclick=()=>{pf=null;st.card=null;chip();render()};
$('#focr').onclick=()=>runOcr();
{const fe=$('#fed');if(fe)fe.onclick=()=>{if(!pf||pf.kind!=='image')return;MED.ouvrirEditeur(pf.img,{onValider:url=>{pf.img=url;pf.file=null;pf.size=Math.round(url.length*.75);chip();toast('Photo retouchée');JN.log('photo_editee',{})}})}}
$('#in').addEventListener('input',updSb);
// Brouillon gardé sur l'appareil : un message commencé n'est jamais perdu (appli fermée, page rechargée)
$('#in').addEventListener('input',()=>{clearTimeout(st.brT);st.brT=setTimeout(()=>{const v=$('#in').value;if(!/^\//.test(v))S.s('brouillon',v.slice(0,20000))},400)});
{const br=S.g('brouillon','');if(br&&!$('#in').value){$('#in').value=br;setTimeout(()=>{try{$('#in').dispatchEvent(new Event('input'))}catch{}},0)}}
$('#in').addEventListener('input',e=>{e.target.style.height='auto';e.target.style.height=Math.min(e.target.scrollHeight,120)+'px'});
$('#in').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!matchMedia('(pointer:coarse)').matches){e.preventDefault();if(!st.busy)send()}});
async function regenImage(q){if(st.busy)return;const c=cur();const tok=demarrerTache(c,'Génération…');updSb();render();try{await genImage(c,q,tok)}finally{finirTache(tok);updSb();render()}}
$('#msgs').onclick=async e=>{{const ch=e.target.closest('[data-choix]');if(ch){if(!st.busy)send(ch.dataset.choix);return}const pr=e.target.closest('[data-pre]');if(pr){preremplir(pr.dataset.pre);return}}const co=e.target.closest('[data-coche]');if(co){const c=cur0(),m=c&&c.m[+co.dataset.i];if(m){m.c=basculerCoche(m.c,+co.dataset.coche);save();render()}return}const rn=e.target.closest('[data-run]');if(rn){const cd=rn.closest('.code');if(cd&&!st.busy)executerBloc(cur0(),+cd.dataset.i,+cd.dataset.b);return}const ip2=e.target.closest('[data-a="interp"]');if(ip2){if(st.busy)return;const cc=cur0(),m=cc&&cc.m[+ip2.dataset.i],r=m&&m.exe&&m.exe[+ip2.dataset.b];if(!r)return;send(r.ok?'Voici le résultat de l\'exécution du code. Interprète-le clairement (chiffres clés, tendances, conclusion) :\n```\n'+(r.sortie||'(pas de sortie texte)').slice(0,3000)+'\n```'+(r.imgs&&r.imgs.length?'\n('+r.imgs.length+' graphique(s) produit(s).)':''):'Le code a échoué avec cette erreur. Corrige-le et redonne le code complet :\n```\n'+String(r.erreur).slice(0,2000)+'\n```');return}const cpy=e.target.closest('[data-cpy]');if(cpy){const cd=cpy.closest('.code'),code=cd&&cd.querySelector('code');if(code){const ok=await copy(code.innerText);cpy.innerHTML=ok?ic('ok',13)+'<span>Copié</span>':'<span>Échec</span>';setTimeout(()=>{cpy.innerHTML=ic('copier',13)+'<span>Copier</span>'},1600)}return}const lbi=e.target.closest('img[data-lb]');if(lbi){openLb(lbi.dataset.lb);return}const so=e.target.closest('[data-a="studio"]');if(so){const cc=cur0(),m=cc&&cc.m[+so.dataset.i];if(m){const base=m.studio||{type:m.media==='video'?'video':m.media==='audio'?'musique':'image',prompt:m.prompt||'',R:{}};ouvrirStudio({...base,media:{src:m.img||m.mediaSrc,mime:m.media==='video'?'video/mp4':m.media==='audio'?'audio/mpeg':'image/png',mediaId:m.imgId||m.mediaId}})}return}const pc=e.target.closest('[data-a="pcn"]');if(pc){puterConnexion();return}const am=e.target.closest('[data-a="asmenu"]');if(am){choisirAssistant();return}const ip=e.target.closest('[data-a="instpill"]');if(ip){FR.hidden=false;FR.innerHTML='<div class="frb"><h2>Installer Nexus</h2>'+installHtml()+'<button class="b2" data-a="frclose">Fermer</button><button class="b2" data-a="instoff">Ne plus me le proposer</button></div>';return}const sg=e.target.closest('.carte');if(sg){if(sg.dataset.q)send(sg.dataset.q);else if(/Fichiers/.test(sg.textContent))$('#attfile').click();else $('#mic').click();return}
const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
if(a&&/^ap/.test(a)&&b.dataset.app){gererAppli(a,b.dataset.app,b);return}
if(a==='plus'){basculerMenu(b);return}
fermerMenus();
if(a==='cardok'){await cardOk();return}if(a==='cardalt'){if(st.card){st.card.open=!st.card.open;render()}return}if(a==='cardpick'){cardPick(b.dataset.id);return}if(a==='cardno'){st.card=null;render();return}
const c=cur0(),m=c&&c.m[b.dataset.i];if(!m)return;
if(a==='tts')lire(m.c);else if(a==='gd'){if(m.imgIA&&!m.err)noterAvisCrea(cleCrea(m.imgIA.fournisseur,m.imgIA.modele),m.good?0:1,m.good?1:m.bad?-1:0);avisIA(m,!m.good,false);if(!m.good&&m.dcat&&nx.routeurSens){const u=c.m[+b.dataset.i-1];if(u&&u.r==='user'&&!u.file)nx.routeurSens.apprendre(u.c,m.dcat)}m.good=!m.good;if(m.good)m.bad=false;L('feedback',{bon:m.good,via:m.via||m.p,qtxt:(c.m[b.dataset.i-1]||{}).c?.slice(0,200),atxt:m.c.slice(0,300)});save();render()}else if(a==='re'){await reask(+b.dataset.i)}else if(a==='cp')toast(await copy(m.c)?'Copié':'Copie impossible');
else if(a==='sv'){const ex=(st.saved||[]).find(s=>s.c===m.c&&s.conv===c.id);if(ex){toast('Déjà dans « Sauvegardés » (historique)');return}st.saved=[...(st.saved||[]),{id:Date.now(),d:Date.now(),t:(c.t||m.c.slice(0,40)),c:m.c,p:m.p,conv:c.id}];S.s('saved',st.saved);toast('Sauvegardé : retrouve-le dans l\'historique')}
else if(a==='dl')showDl(+b.dataset.i);
else if(a==='creation'){if(m.creation)ouvrirPanneau(m.creation)}
else if(a==='fdl'||a==='fpart')actionFichier(a,c,+b.dataset.i,b.dataset.f||'');
else if(a==='fcop'){const T=await needTools().catch(()=>null);toast(await copy(T?T.nettoyerPourFichier(m.c):m.c)?'Contenu copié':'Copie impossible')}
else if(a==='doc')ouvrirDocument(m.c);
else if(a==='ics')ajouterAgenda(m);
else if(a==='routinego'){const r=routines().find(x=>x.id===m.routine);if(r&&!st.busy){view('chat');newChat();const c2=cur();c2.t='Routine · '+r.demande.slice(0,40);save();send(r.demande)}}
else if(a==='retry'){if(!st.busy)reessayer(c,+b.dataset.i)}
else if(a==='info')infoReponse(m);
else if(a==='imgsave'){const T=await needTools();toast('Enregistrement…');await T.saveRemoteImage(m.img,'nexus-image.jpg')}
else if(a==='imgnew'){if(m.prompt&&!st.busy)await regenImage(m.prompt)}
else if(a==='cmpvote'){voteComparaison(c,m,+b.dataset.k);return}
else if(a==='pascompris'){if(st.busy)return;const i=+b.dataset.i,u=c.m[i];if(!u||u.r!=='user')return;
  // Les mots « corrigés » à tort ne le seront plus jamais ; la demande est renvoyée telle qu'écrite.
  const mots=x=>String(x).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean),avant=mots(u.c),apres=new Set(mots(u.compris||''));const l=new Set(S.g('sanscorr',[]));for(const w of avant)if(!apres.has(w))l.add(w);S.s('sanscorr',[...l].slice(-300));
  JN.log('pas_compris',{mots:[...l].slice(-5)});IMG.supprimer(idsImages({m:c.m.slice(i)}));const t=u.c;c.m.splice(i);nx.chargerConversation(paires(c));save();render();send(t);return}
else if(a==='edit'){if(st.busy)return;const i=+b.dataset.i,apres=c.m.length-i-1;if(apres>1&&!confirm('Modifier ce message efface les '+apres+' messages qui suivent. Continuer ?'))return;IMG.supprimer(idsImages({m:c.m.slice(i)}));c.m.splice(i);nx.chargerConversation(paires(c));save();render();const inp=$('#in');inp.value=m.c;inp.dispatchEvent(new Event('input'));inp.focus();try{inp.setSelectionRange(inp.value.length,inp.value.length)}catch{}JN.log('message_modifie',{})}
else{if(m.imgIA&&!m.err)noterAvisCrea(cleCrea(m.imgIA.fournisseur,m.imgIA.modele),m.bad?0:-1,m.bad?-1:m.good?1:0);avisIA(m,false,!m.bad);m.bad=!m.bad;if(m.bad)m.good=false;L('feedback',{bad:m.bad,p:m.p,via:m.via,qtxt:(c.m[b.dataset.i-1]||{}).c?.slice(0,200),atxt:m.c.slice(0,300)});save();render()}};
g('dlmenu').addEventListener('click',async e=>{const b=e.target.closest('button');if(e.target.id==='dlmenu'||(b&&!b.dataset.fmt)){g('dlmenu').style.display='none';return}if(b&&b.dataset.fmt){g('dlmenu').style.display='none';await exportMsg(b.dataset.fmt)}});
$('#hl').onclick=e=>{const pm=e.target.closest('[data-pjmove]');if(pm){fermerMenus();rangerDansProjet(st.convs.find(x=>x.id==pm.dataset.pjmove));return}const pl=e.target.closest('[data-a="plus"]');if(pl){e.stopPropagation();basculerMenu(pl);return}fermerMenus();if(LARGE.matches)setTimeout(rhist,0);const pn=e.target.closest('[data-pin]');if(pn){const c=st.convs.find(x=>x.id==pn.dataset.pin);if(c){c.pin=!c.pin||undefined;save();rhist();toast(c.pin?'📌 Conversation épinglée':'Conversation désépinglée')}return}const rn=e.target.closest('[data-ren]');if(rn){const c=st.convs.find(x=>x.id==rn.dataset.ren);if(c){const t=prompt('Nouveau nom de la conversation :',c.t||'');if(t!==null&&t.trim()){c.t=t.trim().slice(0,80);save();rhist()}}return}const sh=e.target.closest('[data-sh]');if(sh){partager(st.convs.find(c=>c.id==sh.dataset.sh));return}const ex=e.target.closest('[data-exp]');if(ex){exporterConversation(st.convs.find(c=>c.id==ex.dataset.exp));return}const d=e.target.closest('[data-del]');if(d){if(!confirm('Supprimer cette conversation ? Elle sera effacée de cet appareil.'))return;const gone=st.convs.find(c=>c.id==d.dataset.del);if(gone)IMG.supprimer(idsImages(gone));st.convs=st.convs.filter(c=>c.id!=d.dataset.del);if(st.cur==d.dataset.del)st.cur=null;save();rhist();return}const o=e.target.closest('[data-o]');if(o){pf=null;chip();st.cur=+o.dataset.o;{const c0=cur0();if(c0&&c0.nonLu){delete c0.nonLu}}nx.chargerConversation(paires(cur0()));setTimeout(majModes,0);save();render();view('chat');rehydrater(cur0())}};
$('#stock').onclick=async e=>{const del=e.target.closest('[data-svdel]');if(del){st.saved=(st.saved||[]).filter(s=>s.id!=del.dataset.svdel);S.s('saved',st.saved);rhist();toast('Supprimé');return}const cp=e.target.closest('[data-svcp]');if(cp){const s=(st.saved||[]).find(x=>x.id==cp.dataset.svcp);if(s)toast(await copy(s.c)?'Copié':'Copie impossible')}};
addEventListener('online',upd);addEventListener('offline',upd);
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(e=>L('sw_error',{msg:e.message})));
// ---------- Mise en page : on mesure l'en-tête et la barre de saisie réels (toutes tailles d'écran, clavier, pièce jointe) ----------
const racine=document.documentElement;
// #app ne doit jamais défiler (le décor dépasse un peu) : certains navigateurs le font défiler en donnant le focus à un élément
{const ap=$('#app');if(ap)ap.addEventListener('scroll',()=>{if(ap.scrollLeft||ap.scrollTop){ap.scrollLeft=0;ap.scrollTop=0}},{passive:true})}
function mesures(){const bar=document.getElementById('bar'),hd=document.querySelector('header');if(bar&&bar.offsetHeight)racine.style.setProperty('--barh',Math.ceil(document.getElementById('app').getBoundingClientRect().bottom-bar.getBoundingClientRect().top)+'px');if(hd)racine.style.setProperty('--headh',Math.ceil(hd.getBoundingClientRect().bottom)+'px')}
// Clavier de l'iPhone : la fenêtre visible rétrécit sans que la page le fasse ; on remonte l'app au-dessus du clavier.
function clavier(){const vv=window.visualViewport;if(!vv)return;const ae=document.activeElement,saisie=!!ae&&(/^(input|textarea|select)$/i.test(ae.tagName)||ae.isContentEditable);// Journal v3.1 : quand le curseur est placé par Nexus (outil choisi), l'iPhone fait glisser la page vers le haut (en-tête caché,
  // barre décalée). On ramène la page en place, puis l'appli suit EXACTEMENT la partie visible de l'écran (haut et hauteur).
  if(saisie&&(window.scrollY||document.documentElement.scrollTop))try{window.scrollTo(0,0)}catch{}
  // Journal 3.5.1 : au retour du choix d'un fichier (vidéo), l'iPhone réduit aussi innerHeight → clavier non détecté, barre cachée dessous.
  // On garde la plus grande hauteur d'écran vue sans clavier (remise à zéro si l'écran tourne).
  if(!saisie||vv.height>=innerHeight-40)hautPlein=Math.max(hautPlein,innerHeight);
  const kb=saisie?Math.max(0,Math.round(Math.max(innerHeight,hautPlein)-vv.height-vv.offsetTop)):0,ouvert=kb>120;racine.classList.toggle('kb',ouvert);racine.style.setProperty('--kb',(ouvert?kb:0)+'px');
  racine.style.setProperty('--vvt',(ouvert?Math.max(0,Math.round(vv.offsetTop)):0)+'px');racine.style.setProperty('--vvh',(ouvert?Math.round(vv.height):innerHeight)+'px');mesures()}
var hautPlein=0;addEventListener('orientationchange',()=>{hautPlein=0});
// après un choix de fichier ou un retour dans l'appli, l'iPhone n'annonce pas toujours le clavier : on remesure plusieurs fois
function reclavier(){for(const d of [80,350,900,1600])setTimeout(clavier,d)}document.addEventListener('visibilitychange',()=>{if(!document.hidden)reclavier()});
try{visualViewport.addEventListener('resize',clavier);visualViewport.addEventListener('scroll',clavier)}catch{}
// Clavier fermé (champ quitté) : l'espace réservé disparaît même si le navigateur ne signale rien
document.addEventListener('focusout',()=>setTimeout(clavier,60));document.addEventListener('focusin',()=>setTimeout(clavier,350));
try{const ro=new ResizeObserver(mesures);ro.observe(document.getElementById('bar'));ro.observe(document.querySelector('header'))}catch{}
mesures();addEventListener('resize',mesures);addEventListener('orientationchange',()=>setTimeout(mesures,250));addEventListener('pageshow',mesures);
function viewportDiag(tag){try{const sa=document.getElementById('sa'),r=x=>Math.round(x),ap=document.querySelector('#app').getBoundingClientRect(),bar=document.querySelector('#bar').getBoundingClientRect(),vv=window.visualViewport;JN.log('ecran',{tag,innerH:innerHeight,vvH:vv&&r(vv.height),appH:r(ap.height),safeBottom:sa?r(sa.getBoundingClientRect().height):null,standalone:isStandalone(),navStandalone:navigator.standalone})}catch{}}
// ---------- Premier lancement : consentement, rapport anonyme, Puter, installation ----------
const FR=$('#fr');
/* 3.7 : le bouton « Créations » se cache pendant une fenêtre (« Mes créations », réglages…) et revient après */
try{new MutationObserver(()=>{try{if(st._ongletConv!=null)majOngletPanneau()}catch{}}).observe(FR,{attributes:true,attributeFilter:['hidden']})}catch{}
const frShow=h=>{FR.hidden=false;FR.innerHTML='<div class="frb">'+h+'</div>'};
function frEtape(){if(!FR)return;
  if(!S.g('fr_ok',false)){frShow('<h2>Bienvenue sur NEXUS AI</h2>'+ACCUEIL+'<label class="frchk"><input type="checkbox" id="fr-tel"><span><b>Facultatif :</b> j\'accepte l\'envoi quotidien d\'un <b>rapport technique anonyme</b> (erreurs, pannes, type d\'appareil) pour aider à corriger Nexus. Jamais le contenu de mes messages. Modifiable à tout moment dans les Réglages.</span></label><button class="b2 pri" data-a="frok">Accepter et continuer</button><p class="note">En continuant, tu confirmes avoir <b>15 ans ou plus</b> et accepter les <a href="#" data-a="frleg" data-p="cgu">conditions d\'utilisation</a> et la <a href="#" data-a="frleg" data-p="confidentialite">politique de confidentialité</a>.'+(LEGAL.contact?' Contact : <a href="mailto:'+esc(LEGAL.contact)+'">'+esc(LEGAL.contact)+'</a>':'')+'</p>');return}
  FR.hidden=true}
if(FR)FR.addEventListener('change',e=>{if(e.target&&e.target.id==='tr-f'&&e.target.files&&e.target.files[0]){FR._recuFichier=e.target.files[0];const n=document.getElementById('tr-nom');if(n)n.textContent=e.target.files[0].name;return}if(e.target&&e.target.id==='as-docf'&&e.target.files&&e.target.files[0])ajouterDocAssistant(e.target.dataset.id,e.target.files[0])});
if(FR)FR.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;e.preventDefault();const k=b.dataset.a;
 if(k==='prpick'){FR.hidden=true;preremplir(b.dataset.p);JN.log('prompt_choisi',{});return}
 if(k==='prcat'){ouvrirPrompts(b.dataset.c||null,(document.getElementById('pr-q')||{}).value||'');return}
 if(k==='prnouv'){const p=String(prompt('Texte du prompt (la demande à réutiliser) :','')||'').trim();if(!p)return;const t=prompt('Nom de ce prompt :',p.slice(0,40));if(t===null)return;const l=mesPrompts();l.unshift({t:(t.trim()||p.slice(0,40)).slice(0,60),p:p.slice(0,4000)});S.s('mesprompts',l.slice(0,100));toast('Prompt enregistré');ouvrirPrompts('Mes prompts');return}
 if(k==='pradd'){const p=String($('#in').value||'').trim();if(!p)return;const t=prompt('Nom de ce prompt :',p.slice(0,40));if(t===null)return;const l=mesPrompts();l.unshift({t:(t.trim()||p.slice(0,40)).slice(0,60),p:p.slice(0,4000)});S.s('mesprompts',l.slice(0,100));toast('Prompt enregistré');ouvrirPrompts('Mes prompts');return}
 if(k==='prdel'){const l=mesPrompts();l.splice(+b.dataset.j,1);S.s('mesprompts',l);ouvrirPrompts(l.length?'Mes prompts':null);return}
 if(k==='pjchoix'){const c=st.convs.find(x=>x.id==b.dataset.c);if(!c)return;let id=b.dataset.id;if(id==='+'){const p=nouveauProjet();if(!p)return;id=p.id}c.projet=id||undefined;save();FR.hidden=true;rhist();majModes();toast(id?'Conversation rangée dans le projet':'Conversation retirée du projet');return}
 if(k==='frok'){const t=document.getElementById('fr-tel'),tel=!!(t&&t.checked);S.s('fr_ok',true);S.s('fr_t',Date.now());S.s('tel',tel);S.s('fr_puter',true);JN.log('consentement',{ok:true,version:V,telemetrie:tel});FR.hidden=true;render();pbadge();audDemarrer();if(!S.g('visite',0))setTimeout(lancerVisite,900);if(tel)setTimeout(envoyerRapport,3000)}
 if(k==='frok'&&st.transfertRecu){const c=st.transfertRecu;st.transfertRecu=null;setTimeout(()=>transfertRecevoir(TR.normaliserCode(c)||''),400)}
 if(k==='frok'&&st.assistantRecu){const r=st.assistantRecu;st.assistantRecu=null;setTimeout(()=>proposerAssistant(r),400)}
 else if(k==='frleg'){const p=PAGES[b.dataset.p];FR.innerHTML='<div class="frb"><button class="b2" data-a="frback">← Retour</button><h2>'+p[0]+'</h2>'+p[1]()+'</div>'}
 else if(k==='frback')frEtape()
 else if(k==='frclose')FR.hidden=true
 else if(k==='asrecu'){const r=FR._recu;if(!r)return;const l=assistantsPerso();let x=l.find(y=>memeAssistant(y,r));if(!x){x={id:'perso-'+slugp(r.nom)+'-'+Date.now().toString(36).slice(-4),e:r.e,nom:r.nom,d:r.d,consignes:r.consignes,recu:1};l.push(x);S.s('assistants',l)}FR.hidden=true;FR._recu=null;changerAssistant(x.id);JN.log('assistant_ajoute',{});try{if(document.querySelector('#v-set.on'))rset()}catch{}}
 else if(k==='asdocdel'){const l=assistantsPerso(),a=l.find(x=>x.id===b.dataset.id);if(a&&a.docs){a.docs.splice(+b.dataset.k,1);S.s('assistants',l);toast('Document retiré');documentsAssistant(a.id);try{if(document.querySelector('#v-set.on'))rset()}catch{}}}
 else if(k==='trprep')transfertPreparer()
 else if(k==='trfichier')transfertDonnerFichier()
 else if(k==='trimport')transfertImporter()
 else if(k==='asrecuuse'){FR.hidden=true;FR._recu=null;changerAssistant(b.dataset.id)}
 else if(k==='apcopier'){const m=trouverAppli(b.dataset.app);if(m)toast(await copy(m.appli.html)?'Code copié':'Copie impossible')}
 else if(k==='aschoix'){FR.hidden=true;changerAssistant(b.dataset.id)}
 else if(k==='vocchoix'){lancerVocalChoisi(+b.dataset.i)}
 else if(k==='instnow'){try{promptInstall.prompt();const r=await promptInstall.userChoice;JN.log('install_choix',{etat:r&&r.outcome});promptInstall=null;FR.hidden=true}catch{}}
 else if(k==='instoff'){S.s('inst_off',true);frEtape()}});
// L'écran d'accueil (information + consentement) s'affiche immédiatement, sans attendre la connexion aux IA.
frEtape();lireLienAssistant();lireLienTransfert();pret.then(()=>{pbadge();setTimeout(envoyerRapport,6000)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)envoyerRapport()});
nx.chargerConversation(paires(cur0()));$('#in').placeholder=invite();render();rehydrater(cur0());upd();view('chat');viewportDiag('start');setTimeout(()=>viewportDiag('1s'),1000);addEventListener('resize',()=>viewportDiag('resize'));addEventListener('pageshow',()=>view('chat'));setTimeout(upd,1500);setInterval(()=>{upd();pbadge()},60000);
JN.instrumenter({version:V,standalone:isStandalone()});
L('start',{v:V});
