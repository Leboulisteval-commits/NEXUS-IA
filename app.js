import { NexusCorpsV12, NexusRate, ajouterMemoire, CATALOGUES } from "./nexus-corps.mjs";
import * as JN from "./journal.js";
import { GUIDE_HTML } from "./guide.js";
import { VERSION, WORKER_URL, MODELES_PERSO } from "./config.js";
import { PAGES, ORDRE, ACCUEIL, LEGAL } from "./legal.js";
import { compresser, texteLisible, normaliserReponse } from "./compression.js";
import * as IMG from "./stockage.js";
const $=s=>document.querySelector(s),V=VERSION;
const S={g(k,d){try{const v=localStorage.getItem('nexus_'+k);return v===null?d:JSON.parse(v)}catch{return d}},s(k,v){try{localStorage.setItem('nexus_'+k,JSON.stringify(v));return true}catch(e){return false}}};
const st={acc:{},perso:S.g('perso',[]),legal:null,card:null,on:S.g('on',{}),convs:S.g('convs',[]),cur:S.g('cur',null),saved:S.g('saved',[]),busy:0,tests:[],sug:null,msg:''};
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
    return'💱 **'+nbFr(x)+' '+de+' = '+nbFr(x*r)+' '+vers+'**\n_Taux de la Banque centrale européenne du '+new Date(d.date+'T12:00:00').toLocaleDateString('fr-FR')+' (Frankfurter). Les banques appliquent souvent un taux un peu moins favorable._'}
  catch(e){JN.log('change_erreur',{msg:String(e&&e.message||e).slice(0,80)});return'💱 Je n\'arrive pas à obtenir ce taux de change pour le moment (devise non prise en charge ou service indisponible).'}}
function joursAvant(nom,mois,jour){const now=new Date(),a=new Date(now.getFullYear(),now.getMonth(),now.getDate());let c=new Date(now.getFullYear(),mois,jour);if(c<a)c=new Date(now.getFullYear()+1,mois,jour);const k=Math.round((c-a)/864e5);return k===0?'🎉 C\'est aujourd\'hui, '+nom+' !':'⏳ Il reste **'+k+' jour'+(k>1?'s':'')+'** avant '+nom+' ('+fd(c)+').'}
async function local(raw){const n=norm(raw),now=new Date();let m;
if(m=n.match(/^(bonjour|salut|hello|coucou|bonsoir|hey|cc)( nexus)?\s*[!.?]*$/))return(now.getHours()<18?'Bonjour':'Bonsoir')+' ! Je suis NEXUS 👋 Pose-moi une question ou écris **aide**.';
if(/^(merci|merci beaucoup|thanks)( nexus)?\s*[!.]*$/.test(n))return'Avec plaisir ! 😊';
if(/^(qui es[- ]tu|tu es qui|presente[- ]toi)\??$/.test(n))return'Je suis **NEXUS**, un assistant qui répond seul aux demandes simples et choisit une IA gratuite quand c\'est nécessaire.';
if(/^(aide|help|commandes|que (sais|peux)[- ]tu faire)\s*\??$/.test(n))return'**Ce que je fais seul (gratuit)** : calculs et pourcentages (`15 % de 240`), conversions (`10 km en miles`, `25 °C en °F`), devises (`100 euros en dollars`), météo (`météo Paris`), heure (`quelle heure est-il à Tokyo ?`), dates (`dans 3 semaines`, `combien de jours avant Noël ?`), dés, pile ou face, mot de passe, `compte mots : ton texte`.\n**Avec une IA** : questions, explications, rédaction, code, traduction, résumés, analyse de fichiers et de photos (📎), création d\'images (`génère une image d\'un chat sur une plage`), lecture d\'une page web (colle son adresse).\nÉcris « que sais-tu de moi » pour voir ce que je retiens.';
if(m=n.match(/^(?:(?:quelle est |donne(?:[- ]moi)? |c est quoi )?la meteo|meteo|quel temps (?:fait[- ]il|il fait|va[- ]t[- ]il faire|fera[- ]t[- ]il)|il fait quel temps)((?: (?:a|au|aux|en|pour|sur|de|dans|du|des|d))? .*)?\s*[?!.]*$/)){
  const TEMPS=/\b(?:aujourd hui|maintenant|actuellement|en ce moment|ce matin|cet apres[- ]midi|ce soir|demain)\b/g;const dem=/\bdemain\b/.test(m[1]||'');
  let v=String(m[1]||'').replace(TEMPS,' ').replace(/[?!.]/g,' ').replace(/\s+/g,' ').trim().replace(/^(?:a|au|aux|en|pour|sur|de|dans|du|des|d)\s+/,'').trim();
  if(!v){const k=(nx.memoires||[]).find(x=>/habite|vis /i.test(x.texte||''));const mv=k&&String(k.texte).match(/(?:habite|vis)\s+(?:à|a|au|en|aux|dans)\s+([^.,;!?]+)/i);if(mv)v=mv[1].trim()}
  if(!v)return'🌤️ Pour quelle ville ? Écris par exemple « météo Lyon ».';
  if(v.split(' ').length<=4&&!/\b(?:semaine|mois|annee|week[- ]end|pour|cuisson|jours?)\b/.test(v))return await meteo(v,dem)}
if(m=n.match(/^(?:convertis(?:[- ]moi)?|convertir|combien (?:font|fait|vaut|valent))?\s*(\d+(?:[.,]\d+)?)\s*(euros?|eur|€|dollars?(?: canadiens?| australiens?)?|usd|\$|livres? sterling|gbp|£|yens?|jpy|francs? suisses?|chf|[a-z]{3}|yuans?|roupies?|wons?|forints?|zlotys?|shekels?|baht|rand|reais|real)\s+(?:en|to|vers|=)\s+(?:l |le |la |les |des )?(euros?|eur|€|dollars?(?: canadiens?| australiens?)?|usd|\$|livres? sterling|gbp|£|yens?|jpy|francs? suisses?|chf|[a-z]{3}|yuans?|roupies?|wons?|forints?|zlotys?|shekels?|baht|rand|reais|real)\s*\??$/)){const de=devise(m[2]),vers=devise(m[3]);if(de&&vers)return await change(num(m[1]),de,vers)}
if(m=raw.trim().match(/^compte(?:r)? (?:les )?mots\s*:?\s*([\s\S]+)$/i)){const t=m[1].trim(),mots=(t.match(/[^\s]+/g)||[]).length;return'📝 **'+mots+' mot'+(mots>1?'s':'')+'**, '+t.length+' caractères ('+t.replace(/\s/g,'').length+' sans les espaces).'}
if(/^combien (?:de jours |de temps )?(?:reste[- ]t[- ]il |il reste |jusqu )?(?:avant|a|jusqu a) noel\s*\??$/.test(n)||/^(?:dans )?combien de jours (?:avant |jusqu a )?noel\s*\??$/.test(n))return joursAvant('Noël',11,25);
if(/^combien (?:de jours |de temps )?(?:reste[- ]t[- ]il |il reste )?(?:avant|jusqu a) (?:le )?(?:nouvel an|jour de l an|1er janvier)\s*\??$/.test(n))return joursAvant('le Nouvel An',0,1);
if(/^(quelle heure est[- ]il|il est quelle heure)\??$/.test(n))return'Il est **'+now.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})+'** ('+fd(now)+').';
if(m=n.match(/^(?:quelle heure est[- ]il|il est quelle heure) (?:a|au|en) (.+?)\??$/)){const z=CITY[m[1].trim()];if(z)return'À **'+m[1].trim()+'** il est **'+now.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',timeZone:z})+'**.'}
if(/^(quel jour (sommes|est)[- ]nous|on est quel jour|quelle est la date( d aujourd hui)?|date d aujourd hui|quelle date sommes[- ]nous)\??$/.test(n))return'Nous sommes le **'+fd(now)+'**.';
if(m=n.match(/^dans (\d+) (jours?|semaines?|mois|ans?)\??$/)){const d=new Date(),k=+m[1];/^jour/.test(m[2])?d.setDate(d.getDate()+k):/^sem/.test(m[2])?d.setDate(d.getDate()+7*k):m[2]==='mois'?d.setMonth(d.getMonth()+k):d.setFullYear(d.getFullYear()+k);return'📅 Dans '+m[1]+' '+m[2]+', nous serons le **'+fd(d)+'**.'}
if(/^(pile ou face|lance une piece)\??$/.test(n))return'🪙 **'+(Math.random()<.5?'Pile':'Face')+'** !';
if(m=n.match(/^(?:lance|jette|roule) (?:un )?des? ?(?:a )?(\d+)? ?(?:faces)?\??$/)){const f=Math.max(2,+m[1]||6);return'🎲 Dé à '+f+' faces : **'+(1+Math.floor(Math.random()*f))+'**'}
if(m=n.match(/^(?:genere|cree|creer|donne)(?:[- ]moi)? un (?:mot de passe|mdp)(?: de (\d+) caracteres)?\??$/)){const L2=Math.min(64,Math.max(8,+m[1]||16)),cs='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%&*';let p='';for(const v of crypto.getRandomValues(new Uint32Array(L2)))p+=cs[v%cs.length];return'🔐 Mot de passe :\n\n`'+p+'`'}
if(m=n.match(/^(\d+(?:[.,]\d+)?)\s*%\s*de\s*(\d+(?:[.,]\d+)?)\??$/))return'**'+m[1]+' % de '+m[2]+' = '+fx(num(m[1])*num(m[2])/100)+'**';
if(/^[\d\s+\-*/().,^%x×÷]+$/.test(n)&&/\d/.test(n)&&/[+\-*/^x×÷]/.test(n)&&!/^\d{4}-\d{2}-\d{2}$/.test(n)&&!/^\d{1,2}\s*[/.-]\s*\d{1,2}\s*[/.-]\s*\d{2,4}$/.test(n.trim())&&!/^0\d[\d\s.-]{6,}$/.test(n.trim())){const e=n.replace(/,/g,'.').replace(/[x×]/g,'*').replace(/÷/g,'/').replace(/\^/g,'**').replace(/%/g,'/100');if(/^[\d\s+\-*/().]+$/.test(e))try{const v=Function('"use strict";return('+e+')')();if(typeof v==='number'&&isFinite(v))return'**'+raw.trim()+' = '+fx(v)+'**'}catch{}}
if(m=n.replace(/km\/h/g,'kmh').replace(/^(?:convertis(?:[- ]moi)?|convertir|combien (?:font|fait))\s+/,'').replace(/\s*°\s*/g,' ').replace(/\bdegres?\s+/g,'').replace(/\s+/g,' ').trim().match(/^(-?\d+(?:[.,]\d+)?)\s*([a-z]+)\s+(?:en|to|vers)\s+([a-z]+)\s*\??$/)){const A=U[m[2]],B=U[m[3]],x=num(m[1]);if(A&&B&&A[0]===B[0]){let r;if(A[0]==='t'){const f=/^f/.test(m[2]),g=/^f/.test(m[3]);r=f===g?x:f?(x-32)*5/9:x*9/5+32}else r=x*A[1]/B[1];const lu=u=>A[0]==='t'?(/^f/.test(u)?'°F':'°C'):u;return(A[0]==='t'?'🌡️ **':'📏 **')+String(x).replace('.',',')+' '+lu(m[2])+' = '+String(fx(r)).replace('.',',')+' '+lu(m[3])+'**'}}
return null}
function wait(m){st.msg=m;if(st.flux)return;const e=document.getElementById('typ');if(e)e.textContent=m}
// ---------- Affichage en direct (streaming) : seule la bulle en cours est redessinée, au rythme de l'écran ----------
let fluxRaf=0;
const presDuBas=el=>el.scrollHeight-el.scrollTop-el.clientHeight<160;
function fluxPeindre(){fluxRaf=0;const e=document.getElementById('typ');if(!e||!st.flux)return;const box=$('#msgs'),colle=presDuBas(box);e.classList.add('flux');e.innerHTML=md(st.flux)+'<span class="caret" aria-hidden="true"></span>';if(colle)box.scrollTop=box.scrollHeight}
const fluxRecevoir=tok=>t=>{if(!vivant(tok))return;st.flux=t;if(!fluxRaf)fluxRaf=requestAnimationFrame(fluxPeindre)};
const SUG=[{i:'👋',t:'Bonjour !'},{i:'🌤️',t:'Météo à Paris',q:'Météo Paris'},{i:'💱',t:'100 euros en dollars'},{i:'📅',t:'Dans 3 semaines'},{i:'🕐',t:'Quelle heure est-il à Tokyo ?'},{i:'🎲',t:'Lance un dé'},{i:'🔐',t:'Génère-moi un mot de passe'},{i:'📖',t:'Qui est Marie Curie ?'},{i:'🧮',t:'15 % de 240'},{i:'📏',t:'10 km en miles'},{i:'🧠',t:'Explique-moi ce qu\'est une étoile simplement'},{i:'⚡',t:'Écris-moi une fonction JavaScript'},{i:'✍️',t:'Raconte-moi une histoire drôle'},{i:'🌍',t:'Traduis « bonjour » en anglais'},{i:'🍳',t:'Une idée de dîner rapide ?'}];
function pick3(){const a=[...SUG];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,3)}
const SUG2=[{i:'🎨',t:'Génère-moi une image de coucher de soleil'},{i:'🌡️',t:'Convertis 25 °C en °F'},{i:'⏳',t:'Combien de jours avant Noël ?'},{i:'🐍',t:'Écris un script Python pour trier une liste'},{i:'💡',t:'Donne-moi une idée de cadeau'},{i:'🧘',t:'Un exercice de respiration de 2 minutes'},{i:'🗺️',t:'Idées de week-end en France'},{i:'🔤',t:'Corrige : je suis aller au marché'},{i:'📝',t:'Aide-moi à écrire un message poli'},{i:'🎵',t:'Une idée de playlist pour travailler'}];SUG.push(...SUG2);
function sugHtml(){const x=st.sug[0];return'<button class="sug fl" data-q="'+esc(x.q||x.t)+'">'+x.i+' '+esc(x.t)+'</button>'}
const puterVisible=()=>!puterOK&&!!window.puter&&S.g('fr_ok',false);
function pillsHtml(){let inst=false;try{inst=installVisible()}catch{}return'<div class="pills"><button id="pbadge" class="pbadge" data-a="pcn" type="button" style="display:'+(puterVisible()?'inline-flex':'none')+'">🔌 Connecter Puter</button>'+(inst?'<button class="pbadge" data-a="instpill" type="button">📲 Installer Nexus</button>':'')+'</div>'}
function welcome(){if(!st.sug)st.sug=pick3();return'<div class="wel"><div class="sugs">'+sugHtml()+'</div>'+pillsHtml()+'</div>'}
function syncAv(){const b=document.getElementById('bgav');if(!b)return;const c=cur0(),v=document.querySelector('.v.on'),chat=!v||v.id==='v-chat';const k=chat?((!c||!c.m.length)?'home':'chat'):'off';if(b.className!==k)b.className=k}
const avw=document.querySelector('#bgav .avw');let dernierAv='';
function animAv(){if(document.hidden||!avw)return;const c=cur0();if(c&&c.m.length&&Math.random()<.5)return;const k=['doWave','doWink','doSpin','doHop'].filter(x=>x!==dernierAv)[Math.floor(Math.random()*3)];dernierAv=k;avw.classList.add(k);setTimeout(()=>avw.classList.remove(k),2400)}
setInterval(animAv,5200);setTimeout(animAv,1200);
setInterval(()=>{const c=cur0();if(document.hidden||st.busy||(c&&c.m.length))return;const el=document.querySelector('#v-chat.on .sugs');if(!el)return;const prev=st.sug&&st.sug[0]&&st.sug[0].t;let n=pick3();if(n[0].t===prev)n=pick3();st.sug=n;el.classList.add('out');setTimeout(()=>{el.innerHTML=sugHtml();el.classList.remove('out')},350)},6000);
let TL=null;
const TP=import('./nexus-tools.js').then(m=>{TL=m;return m}).catch(e=>{L('tools_error',{msg:String(e&&e.message||e).slice(0,160)});return null});
const needTools=async()=>{const m=TL||await TP;if(!m)throw new Error('Module outils indisponible');return m};
const g=id=>document.getElementById(id);
// Chaque demande a un numéro : « Stop » rend la main tout de suite et la réponse d'une demande arrêtée est ignorée.
const vivant=tok=>tok===st.req&&!st.stop;
function arreter(){st.stop=1;st.req=(st.req||0)+1;st.busy=0;st.msg='';const partiel=st.flux;st.flux='';const b=$('#sb');if(b)b.innerHTML=IC_SEND;updSb();const c=cur0();if(c&&c.m.length&&c.m[c.m.length-1].r==='user')say(c,partiel?{p:'nexus',c:partiel+'\n\n_⏹️ Réponse arrêtée._'}:{p:'local',err:1,c:'⏹️ Réponse arrêtée.'});else render();JN.log('arret_demande',{})}
async function runOcr(){if(!pf||pf.kind!=='image'||st.busy)return;st.card=null;const tok=st.req=(st.req||0)+1;st.stop=0;st.busy=1;st.msg='Lecture du texte de l\'image (sur le téléphone, gratuit)…';updSb();render();let again=false;try{const T=await needTools();const txt=await T.ocrImage(pf.file||pf.img,p=>wait('Lecture du texte… '+p));if(!txt||txt.length<3){toast('Aucun texte détecté dans l\'image');return}pf={name:pf.name+' (texte lu)',size:txt.length,kind:'text',text:txt.slice(0,20000),trunc:txt.length>20000,src:'ocr'};chip();again=true}catch(e){L('ocr_error',{msg:String(e&&e.message||e).slice(0,120)});toast('Lecture impossible : '+(e&&e.message||'erreur'))}finally{if(tok===st.req){st.busy=0;st.msg='';updSb();render()}}if(again&&vivant(tok))await proposeCard()}
async function showDl(i){const c=cur0(),m=c&&c.m[i];if(!m)return;let T;try{T=await needTools()}catch(e){toast(e.message);return}st.dlm=m;g('dlbox').innerHTML='<div class="set-title" style="margin-bottom:8px">Télécharger la réponse</div>'+T.exportFormats(m.c).map(f=>'<button class="b2" data-fmt="'+f.fmt+'">'+esc(f.label)+'</button>').join('')+'<button class="b2" data-fmt="">Fermer</button>';g('dlmenu').style.display='flex'}
async function exportMsg(fmt){toast('Création du fichier…');try{const T=await needTools(),r=await T.makeFile(fmt,st.dlm.c,(cur0()&&cur0().t)||'nexus'),res=await T.saveBlob(r.blob,r.name);toast(res==='cancel'?'Annulé':'Fichier prêt : '+r.name)}catch(e){L('export_error',{msg:String(e&&e.message||e).slice(0,120)});toast('Création impossible : '+(e&&e.message||'erreur'))}}
const cur0=()=>st.convs.find(c=>c.id===st.cur);
// Paires question / réponse d'une conversation (pour rendre à Nexus le contexte d'une conversation rouverte)
function paires(c){const out=[];if(!c)return out;for(let i=0;i<c.m.length;i++){const m=c.m[i];if(m.r!=='user')continue;const a=c.m[i+1];if(a&&a.r==='ai'&&!a.err&&!a.img)out.push({q:m.c,a:a.c})}return out}
const idsImages=c=>(c.m||[]).flatMap(m=>[m.imgId,m.file&&m.file.fullId]).filter(Boolean);
const persistable=c=>({...c,m:c.m.map(m=>{let o=m;if(o.img&&(o.imgId||!/^https?:/.test(o.img))){o={...o,img:null};if(!o.imgId)o={...o,c:o.c+' (image non conservée)'}}if(o.file&&o.file.full)o={...o,file:{...o.file,full:undefined}};return o})});
function save(){if(st.convs.length>50){IMG.supprimer(st.convs.slice(0,-50).flatMap(idsImages));st.convs=st.convs.slice(-50)}
  let ok=S.s('convs',st.convs.map(persistable));
  while(!ok&&st.convs.length>1){const old=st.convs.shift();IMG.supprimer(idsImages(old));if(st.cur===old.id)st.cur=null;JN.log('stockage_plein',{n:st.convs.length});ok=S.s('convs',st.convs.map(persistable))}
  S.s('cur',st.cur)}
// Rend leurs images aux messages d'une conversation (elles vivent dans IndexedDB, pas dans la conversation).
async function rehydrater(c){if(!c)return;let change=false;for(const m of c.m){if(m.imgId&&!m.img){const u=await IMG.lire(m.imgId);if(u){m.img=u;change=true}}if(m.file&&m.file.fullId&&!m.file.full){const u=await IMG.lire(m.file.fullId);if(u){m.file.full=u;change=true}}}if(change&&cur0()===c)render()}
function cur(){let c=cur0();if(!c){c={id:Date.now(),t:'',d:Date.now(),m:[]};st.convs.push(c);st.cur=c.id}return c}
function md(t){const sp=[],k=h=>{sp.push(h);return'\u0001'+(sp.length-1)+'\u0001'};let src=String(t);if(((src.match(/```/g)||[]).length)%2)src+='\n```';// bloc de code encore ouvert (réponse en cours) : on le ferme pour l'affichage
let h=src.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
h=h.replace(/```([\w#+.-]*)[^\n]*\n?([\s\S]*?)```/g,(m,lg,c)=>k('<div class="code"><div class="code-h"><span>'+(lg||'code')+'</span><button type="button" class="cpy" data-cpy="1">Copier</button></div><pre><code'+(lg?' class="language-'+lg.toLowerCase().replace(/[^a-z0-9#+-]/g,'')+'"':'')+'>'+c.replace(/\n$/,'')+'</code></pre></div>')).replace(/`([^`\n]+)`/g,(m,c)=>k('<code>'+c+'</code>'));
const inl=x=>x.replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g,'$1<i>$2</i>').replace(/(^|[\s(])_([^_\n]+)_(?=[\s.,;:!?)]|$)/g,'$1<i>$2</i>').replace(/\[([^\]]+)\]\((https?:[^)"\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
const ls=h.split('\n'),o=[],isR=x=>/^\s*\|.*\|\s*$/.test(x);
for(let i=0;i<ls.length;){if(isR(ls[i])){let j=i;while(j<ls.length&&isR(ls[j]))j++;const rows=ls.slice(i,j).filter(r=>!/^\s*\|(\s*:?-{2,}:?\s*\|)+\s*$/.test(r)).map(r=>r.trim().replace(/^\||\|$/g,'').split('|').map(x=>x.trim()));if(j-i>=2&&rows.length){o.push(k('<div class="tb"><table>'+rows.map((r,ri)=>'<tr>'+r.map(x=>(ri===0?'<th>':'<td>')+inl(x)+(ri===0?'</th>':'</td>')).join('')+'</tr>').join('')+'</table></div>'));i=j;continue}}o.push(ls[i]);i++}
h=o.join('\n');
h=h.replace(/^(#{1,6})\s*(.+)$/gm,(m,n,x)=>'<b class="mh mh'+Math.min(n.length,3)+'">'+x+'</b>').replace(/^ {2,}[-*+]\s+/gm,'&nbsp;&nbsp;&nbsp;◦ ').replace(/^\s*[-*+]\s+/gm,'• ').replace(/^&gt;\s?(.+)$/gm,'<span class="bq">$1</span>').replace(/^\s*(?:-{3,}|\*{3,})\s*$/gm,'<hr>');
h=inl(h).replace(/(^|[\s(])(https?:\/\/[^\s<"']+[^\s<"'.,;:!?)])/g,'$1<a href="$2" target="_blank" rel="noopener">$2</a>');
return h.replace(/\n/g,'<br>').replace(/\u0001(\d+)\u0001/g,(m,i)=>sp[i]).replace(/<\/table><\/div><br>/g,'</table></div>').replace(/(<\/pre><\/div>)<br>/g,'$1').replace(/<hr><br>/g,'<hr>')}
function fileThumb(f){if(!f)return'';if(f.kind==='image'&&(f.thumb||f.full))return'<div class="ath"><img class="th" data-lb="'+esc(f.full||f.thumb)+'" src="'+esc(f.thumb||f.full)+'" alt="'+esc(f.name)+'"><span>'+esc(f.name)+'</span></div>';return'<div class="ath"><div class="fi">'+(f.kind==='image'?'🖼️':'📄')+'</div><span>'+esc(f.name)+(f.size?' · '+kb(f.size):'')+'</span></div>'}
function render(){const c=cur0(),e=$('#msgs');if(!c||!c.m.length){e.innerHTML=welcome()+cardHtml();syncAv();return}
e.innerHTML=c.m.map((m,i)=>{if(m.r==='user')return`<div class="m user"><div class="bb">${fileThumb(m.file)}${esc(m.c)}</div>${st.busy||m.file?'':`<div class="mt mtu"><button data-a="edit" data-i="${i}" title="Modifier et renvoyer" aria-label="Modifier ce message">✏️</button></div>`}</div>`;
const body=m.img?'<div>'+md(m.c)+'</div><img class="gimg" data-lb="'+esc(m.img)+'" src="'+esc(m.img)+'" alt="'+esc(m.prompt||'image')+'">':md(m.c);
const srcs=(m.src&&m.src.length)?'<div class="srcs">🔎 Sources : '+m.src.filter(x=>/^https?:/i.test(x.u)).map(x=>'<a href="'+esc(x.u)+'" target="_blank" rel="noopener">'+esc(x.t)+'</a>').join(' · ')+'</div>':'';
return`<div class="m ai"><div class="bb">${body}</div>${srcs}<div class="mt"><span class="who"><img src="avatar.png" class="av" alt="">NEXUS</span><button data-a="cp" data-i="${i}" title="Copier">📋</button><button data-a="tts" data-i="${i}" title="Écouter">🔊</button>${m.img?`<button data-a="imgsave" data-i="${i}">💾</button><button data-a="imgnew" data-i="${i}">🔄</button>`:(m.err?'':`<button data-a="dl" data-i="${i}">⬇️</button>`)}<button data-a="sv" data-i="${i}">Sauvegarder</button><button data-a="gd" data-i="${i}" class="${m.good?'on':''}" title="Bonne réponse">👍</button><button data-a="bd" data-i="${i}" class="${m.bad?'on bad':''}" title="Mauvaise réponse">👎</button>${m.pbtn?'<button class="b2 pcn" data-a="pcn">🔌 Se connecter à Puter (gratuit)</button>':''}${(m.via&&!m.err&&!m.img)?`<button data-a="re" data-i="${i}">🔁 Redemander à une autre IA</button>`:''}</div></div>`}).join('')+(st.busy?(st.flux?'<div class="m ai"><div class="bb flux" id="typ" aria-live="polite">'+md(st.flux)+'<span class="caret" aria-hidden="true"></span></div></div>':'<div class="m ai"><div class="bb" id="typ" aria-live="polite"><span class="dots" aria-hidden="true"><i></i><i></i><i></i></span> '+esc(st.msg||'…')+'</div></div>'):'')+cardHtml();e.scrollTop=e.scrollHeight;syncAv();colorer()}
// ---------- Coloration du code : la bibliothèque n'est téléchargée que lorsqu'une réponse contient du code ----------
let HL=null;
function chargerHL(){return HL??=new Promise((ok,ko)=>{const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js';sc.async=true;sc.onload=()=>window.hljs?ok(window.hljs):ko(new Error('hljs'));sc.onerror=()=>{HL=null;ko(new Error('hljs indisponible'))};document.head.appendChild(sc)})}
function colorer(){if(st.flux)return;const els=[...document.querySelectorAll('#msgs .code code:not([data-hl])')].filter(e=>e.textContent.length<30000);if(!els.length)return;chargerHL().then(h=>{for(const e of els){if(e.dataset.hl||!e.isConnected)continue;e.dataset.hl='1';try{h.highlightElement(e)}catch{}}}).catch(()=>{})}
// ---------- Partager une conversation (texte, ou fichier .md si le partage n'est pas disponible) ----------
const texteConv=c=>'# '+(c.t||'Conversation NEXUS')+'\n\n'+c.m.map(m=>(m.r==='user'?'**Toi :** ':'**NEXUS :** ')+m.c).join('\n\n')+'\n\n— Partagé depuis NEXUS AI';
async function partager(c){if(!c||!c.m.length)return toast('Conversation vide');const txt=texteConv(c);JN.log('partage',{n:c.m.length});
  try{if(navigator.share){await navigator.share({title:c.t||'Conversation NEXUS',text:txt});return}}catch(e){if(e&&e.name==='AbortError')return}
  try{const T=await needTools(),r=await T.makeFile('md',txt,c.t||'conversation');const res=await T.saveBlob(r.blob,r.name);if(res!=='cancel')toast('Conversation exportée')}catch{toast(await copy(txt)?'Conversation copiée':'Partage impossible')}}
function openLb(s){const l=$('#lb');if(!l)return;l.querySelector('img').src=s;l.hidden=false;JN.log('plein_ecran',{})}
$('#lb').onclick=()=>{$('#lb').hidden=true};
// une image qui finit de charger ne doit pas se cacher derrière la barre de saisie
$('#msgs').addEventListener('load',ev=>{const t=ev.target;if(t&&t.classList&&t.classList.contains('gimg')){const m=$('#msgs');m.scrollTop=m.scrollHeight}},true);
function say(c,o){if(typeof o.c==='string'&&!o.err)o.c=normaliserReponse(o.c);c.m.push({r:'ai',...o});save();render()}
// ---------- Nexus : créé UNE seule fois ----------
const nx=new NexusCorpsV12();
try{const m=S.g('memoires',[]);if(Array.isArray(m))nx.memoires=m}catch{}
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
  catch(e){JN.log('ia_erreur',{id:en.id,fournisseur:nx.annuaire.fournisseurDe(en),ms:Date.now()-t0,statut:e&&e.status,type:e&&e.kind,msg:String(e&&(e.message||e.error?.message)||e).slice(0,300)});throw e}};en.transport.stream=o.stream;en._w=1}}
const NR=Object.values(nx).find(v=>v instanceof NexusRate);let nrT='';
function syncRate(){if(!NR)return;for(const e of (NR.entries||[]).filter(x=>x.date>nrT)){JN.log('corps_'+e.type,e);nrT=e.date}}
const nm=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/['’\-]/g,' ').replace(/\s+/g,' ').trim();
const cap1=s=>s?s[0].toUpperCase()+s.slice(1):s;
function apprendre(t){try{let m=ajouterMemoire(t);if(!m){const x=String(t).match(/\b(?:mon (?:nom|prenom|prénom) (?:est|c'est|c’est)|je me (?:prénomme|prenomme|nomme)|moi c'est|moi c’est)\s+([A-Za-zÀ-ÿ'’-]{2,30})/i);if(x)m={categorie:'identite',texte:"Je m'appelle "+cap1(x[1])+".",date:new Date().toISOString()}}if(m&&!nx.memoires.some(k=>nm(k.texte)===nm(m.texte))){nx.memoires.push(m);S.s('memoires',nx.memoires);JN.log('memoire_ajout',m)}}catch(e){JN.log('memoire_erreur',{msg:String(e&&e.message||e)})}}
function memRepondre(t){const n=nm(t),nom=()=>{const k=nx.memoires.find(x=>/m'appelle/i.test(x.texte||''));return k?String(k.texte).replace(/^Je m'appelle\s*/i,'').replace(/\.$/,''):null};
if(/(comment je m appelle|quel est mon (prenom|nom)|tu connais mon (prenom|nom)|tu sais comment je m appelle|tu te souviens de mon (prenom|nom))/.test(n)){const p=nom();return p?'Tu t\'appelles '+p+'.':'Je ne sais pas encore comment tu t\'appelles. Dis-moi : « Je m\'appelle … ».'}
if(/(que sais tu de moi|qu est ce que tu sais de moi|ce que tu sais sur moi|dis moi ce que tu sais de moi)/.test(n)){return nx.memoires.length?'Voici ce que je retiens de toi :\n'+nx.memoires.map(x=>'• '+x.texte).join('\n'):'Je ne sais encore rien sur toi. Dis-moi par exemple : « Je m\'appelle … » ou « J\'aime … ».'}return null}
function mkThumb(d){return new Promise(ok=>{try{const im=new Image();im.onload=()=>{try{const k=Math.min(1,140/Math.max(im.naturalWidth,im.naturalHeight)),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(im.naturalWidth*k));cv.height=Math.max(1,Math.round(im.naturalHeight*k));cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);ok(cv.toDataURL('image/jpeg',.6))}catch{ok('')}};im.onerror=()=>ok('');im.src=d}catch{ok('')}})}
const prenomMem=()=>{const k=nx.memoires.find(x=>/m'appelle/i.test(x.texte||''));return k?String(k.texte).replace(/^Je m'appelle\s*/i,'').replace(/\.$/,'').trim():''};
let dernierTalk='';
function smallTalk(t){const n=nm(t);if(n.length>48||/\d/.test(n))return null;const p=prenomMem(),h=new Date().getHours(),soir=h>=18||h<5;const P=p?' '+p:'';let pool=null;
 if(/^(salut|bonjour|bonsoir|coucou|hello|hey|yo|hola|salutations)( nexus)?[ !.?]*$/.test(n))pool=[(soir?'Bonsoir':'Bonjour')+P+' ! Ravi de te retrouver. Qu\'est-ce que je peux faire pour toi ?','Salut'+P+' ! Dis-moi ce dont tu as besoin.',(soir?'Bonsoir':'Bonjour')+P+' ! Une question, un calcul, une idée ? Je t\'écoute.','Hello'+P+' ! Comment puis-je t\'aider aujourd\'hui ?'];
 else if(/^(ca va|comment (ca va|vas tu|tu vas|allez vous|va)|tu vas bien|la forme|comment tu vas)( nexus)?[ ?!.]*$/.test(n))pool=['Ça va très bien, merci ! Et toi, comment se passe ta journée ?','Au top, merci de demander ! Et de ton côté ?','Je vais bien, prêt à t\'aider. Et toi, ça va ?'];
 else if(/^(ca va bien|tres bien|bien et toi|je vais bien|ca roule|nickel|ca va super|pas mal)[ !.]*$/.test(n))pool=['Content de l\'entendre ! Je peux t\'aider sur quelque chose ?','Tant mieux ! Qu\'est-ce que je peux faire pour toi ?'];
 else if(/^(merci|merci beaucoup|ok merci|super merci|thanks|thx|mille mercis|je te remercie|merci nexus)[ !.]*$/.test(n))pool=['Avec plaisir !','De rien'+P+', n\'hésite pas si tu as besoin d\'autre chose.','Je t\'en prie ! C\'est toujours un plaisir.'];
 else if(/^(au revoir|a demain|a bientot|a plus|a plus tard|bye|bonne nuit|bonne journee|bonne soiree|ciao|a la prochaine)( nexus)?[ !.]*$/.test(n))pool=[/nuit/.test(n)?'Bonne nuit'+P+' ! Fais de beaux rêves.':'À bientôt'+P+' ! Prends soin de toi.','À la prochaine'+P+' !',/nuit/.test(n)?'Bonne nuit ! À demain.':'Au revoir'+P+', et bonne continuation !'];
 else if(/^(qui es tu|tu es qui|c est quoi nexus|presente toi|tu fais quoi|que sais tu faire|tu es quoi)[ ?!.]*$/.test(n))pool=['Je suis NEXUS, ton assistant IA. Je réponds seul aux demandes simples (calculs, conversions, heure, météo…) et je fais appel à la bonne IA quand il le faut. Écris « aide » pour voir tout ce que je sais faire.'];
 else if(/^(bravo|bien joue|genial|parfait|excellent|trop fort|j adore|top|super|cool|magnifique)[ !.]*$/.test(n))pool=['Merci, ça me fait plaisir !','Content que ça te plaise !','Merci'+P+' ! On continue ?'];
 else if(/^(lol|mdr|haha+|hihi|ptdr|xd)[ !.]*$/.test(n))pool=['Content que ça te fasse sourire !','Haha ! 😄','Ça fait plaisir de te voir de bonne humeur.'];
 else if(/^(ok|d accord|ca marche|entendu|compris|oui|non|ok d accord)[ !.]*$/.test(n))pool=['Parfait !','Très bien. Dis-moi si tu as besoin de quelque chose.','D\'accord !'];
 if(!pool)return null;const ch=pool.filter(x=>x!==dernierTalk);dernierTalk=ch[Math.floor(Math.random()*ch.length)]||pool[0];return dernierTalk}
// État du relais : la dernière valeur connue sert tout de suite (démarrage instantané), puis elle est rafraîchie en arrière-plan.
async function workerFrais(){try{const a=new AbortController(),to=setTimeout(()=>a.abort(),5000);const r=await fetch(WORKER_URL,{signal:a.signal});clearTimeout(to);const j=await r.json();if(!j||!j.ok)throw new Error('worker '+(j&&j.error||r.status));const o={v:+j.v||1,caps:j.caps||{},t:Date.now(),app:V};S.s('cfi',o);return o}catch(e){JN.log('worker_info_erreur',{msg:String(e&&e.message||e).slice(0,100)});return null}}
async function workerInfo(){const c=S.g('cfi',null);if(c&&c.v&&c.app===V)return c;return(await workerFrais())||{v:1,caps:{},t:0}}
function restaurerPannes(){const A=nx.annuaire,now=Date.now(),pn=S.g('pannes',{});for(const [f,o] of Object.entries(pn||{})){if(o&&o.j>now)A.poserPanneFournisseur(f,{kind:o.k,raison:o.r,dureeMs:o.j-now})}}
// Mesures de chaque IA (réussite, rapidité) : gardées sur l'appareil pour que Nexus choisisse mieux à chaque lancement.
let statsT=0;nx.annuaire.statsInit=S.g('iastats',{});nx.annuaire.surStats=()=>{clearTimeout(statsT);statsT=setTimeout(()=>{const o={};for(const e of nx.annuaire.entrees.values())if(e.st&&e.st.n>0.05)o[e.id]={n:+e.st.n.toFixed(3),ok:+e.st.ok.toFixed(3),lat:e.st.lat||0};S.s('iastats',o);nx.annuaire.statsInit=o},1500)};
// Catalogue vérifié par le relais (v6) : les modèles retirés par leur fournisseur ne sont plus appelés. Rafraîchi toutes les 6 h.
async function catalogue(){if(cfV<6||!navigator.onLine)return;const c=S.g('cat',null);if(c&&Date.now()-c.t<6*3600e3)return;try{const r=await limite(fetch(WORKER_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'catalogue'})}),12000);if(!r.ok)return;const j=await r.json();if(!j||!j.dispo)return;S.s('cat',{t:Date.now(),d:j.dispo});const ret=nx.annuaire.appliquerCatalogue(j.dispo);JN.log('catalogue',{retires:ret.length,ids:ret.slice(0,20)})}catch(e){JN.log('catalogue_erreur',{msg:String(e&&e.message||e).slice(0,80)})}}
function configurer(){try{const r=nx.configurerNexus({workerUrl:WORKER_URL,workerVersion:cfV,workerCaps:cfCaps,puterChat:puterOK?puterChat:null,perso:st.perso,fetchFn:(...x)=>fetch(...x)});L('config',{ajoutes:r.ajoutes.length,refuses:r.refuses.map(x=>x.id)})}catch(e){L('config_error',{msg:String(e&&e.message||e)})}const cat=S.g('cat',null);if(cat&&cat.d)nx.annuaire.appliquerCatalogue(cat.d);enrober();upd();pbadge()}
// Démarrage : rien n'attend Puter. Les IA du relais sont prêtes tout de suite ; Puter s'ajoute dès qu'il est chargé et connecté.
async function demarrer(){
  nx.annuaire.surPanne=ev=>{L('panne_'+ev.niveau,{fournisseur:ev.fournisseur,id:ev.id,kind:ev.kind,raison:ev.raison,ms:ev.jusqua-Date.now()});if(ev.niveau==='fournisseur'&&ev.jusqua-Date.now()>300e3){const pn=S.g('pannes',{});pn[ev.fournisseur]={j:ev.jusqua,k:ev.kind,r:ev.raison};S.s('pannes',pn)}};
  const wi=await workerInfo();cfV=wi.v;cfCaps=wi.caps||{};
  configurer();restaurerPannes();audDemarrer();catalogue();JN.log('config_finale',{actifs:actifs().length,puter:puterOK,worker_v:cfV,perso:st.perso.length});
  // Relais : rafraîchi en arrière-plan ; s'il a changé (mise à jour, nouvelles capacités), les IA sont reconfigurées.
  if(wi.t&&navigator.onLine)workerFrais().then(o=>{if(o&&(o.v!==cfV||JSON.stringify(o.caps)!==JSON.stringify(cfCaps))){cfV=o.v;cfCaps=o.caps||{};configurer();catalogue();JN.log('worker_maj',{v:cfV})}});
  // Puter : chargé en parallèle, ajouté dès qu'il est prêt (jusqu'à 15 s), sans jamais faire attendre une question.
  (async()=>{for(let i=0;i<150&&!window.puter;i++)await new Promise(r=>setTimeout(r,100));if(!window.puter)return;
    try{puterOK=!!(await limite(Promise.resolve(window.puter.auth.isSignedIn()),3000))}catch{puterOK=false}
    if(puterOK){configurer();JN.log('puter_pret',{});puterCredit().then(ok=>{if(ok===false)nx.annuaire.poserPanneFournisseur('puter',{kind:'quota',raison:'crédit Puter épuisé',dureeMs:3*3600e3})})}else pbadge()})();
}
// Le démarrage ne doit jamais bloquer l'app : en cas d'erreur, Nexus continue avec ce qui a pu être configuré.
const pret=demarrer().catch(e=>{L('demarrage_erreur',{msg:String(e&&e.message||e).slice(0,200)});try{enrober();upd()}catch{}});
function upd(){pbadge();$('#stt').textContent=navigator.onLine?(actifs().length?'Prêt':'Aucune IA connectée'):'Hors ligne — fonctions locales seulement'}
function pbadge(){const b=$('#pbadge');if(!b)return;b.style.display=puterVisible()?'inline-flex':'none'}
// Connexion voulue par l'utilisateur : les fenêtres de Puter redeviennent visibles le temps de la connexion.
function puterMontrer(on){try{document.documentElement.classList.toggle('puter-connexion',on);if(on){for(const n of puterCaches){try{n.style.removeProperty('display')}catch{}}puterCaches.clear()}}catch{}}
async function puterConnexion(){if(puterSignIn)return;puterSignIn=true;puterMontrer(true);try{if(!window.puter)throw new Error('Puter n\'a pas pu se charger (réseau ?)');JN.log('puter_connexion',{etat:'demande'});await window.puter.auth.signIn();JN.log('puter_connexion',{etat:'ok'});const pn=S.g('pannes',{});delete pn.puter;S.s('pannes',pn);location.reload()}catch(x){JN.log('puter_connexion',{etat:'echec',msg:String(x&&x.message||x)});toast('Puter : '+(x&&x.message||'connexion annulée'))}finally{puterSignIn=false;puterMontrer(false)}}

// ---------- Fichier joint -> carte d'action (sans nom d'IA) ----------
async function proposeCard(){let T;try{T=await needTools()}catch(e){toast('Module outils indisponible');return}const an=T.analyzeDoc(pf);let acts=an.actions;if(pf.kind==='image'){const lo=acts.filter(x=>x.local);if(lo.length)acts=lo}const a0=acts[0];st.card={label:an.label,actions:acts,sel:a0.id,open:false,size:kb(pf.size),vis:pf.kind==='image'};render()}
function cardPick(id){const cd=st.card;if(!cd)return;if(!cd.actions.find(x=>x.id===id))return;cd.sel=id;cd.open=false;render()}
async function cardOk(){const cd=st.card;if(!cd)return;const a=cd.actions.find(x=>x.id===cd.sel);if(a.local){await runOcr();return}st.card=null;await send(a.prompt)}
function cardHtml(){const cd=st.card;if(!cd||st.busy)return'';const a=cd.actions.find(x=>x.id===cd.sel);return'<div class="m ai"><div class="bb card">'+(cd.vis?'🖼️':'📄')+' Ce document ressemble à <b>'+esc(cd.label)+'</b> ('+esc(cd.size)+').<br>Je propose : « <b>'+esc(a.label)+'</b> ».<div class="cbtn"><button data-a="cardok">'+(a.local?'Lancer':'Envoyer')+'</button><button data-a="cardalt">Autre action</button><button data-a="cardno">Annuler</button></div>'+(cd.open?'<div class="clist">'+cd.actions.map(x=>'<button data-a="cardpick" data-id="'+x.id+'">'+esc(x.label)+'</button>').join('')+'</div>':'')+'</div></div>'}

// ---------- Génération d'image : traduction en anglais -> compte Puter (ses crédits) -> Cloudflare Flux (crédits Nexus) ----------
const promptEn=new Map(),FR_RE=/[àâäçéèêëîïôöùûüœ]|\b(le|la|les|un|une|des|du|de|d'|et|avec|sur|dans|qui|au|aux|en|pour|sous|près|vue)\b/i;
// Les générateurs d'images comprennent mieux l'anglais : la demande (et seulement elle) est traduite avant l'envoi.
async function enAnglais(prompt){
  if(promptEn.has(prompt))return promptEn.get(prompt);
  if(!FR_RE.test(prompt))return prompt;
  try{
    nx.annuaire.reglage={niveau:2,difficulte:'simple',premium:false};
    const r=await nx.annuaire.appelerViaAnnuaire({fonctionnalite:'translation',timeoutMs:12000,messages:[{role:'system',content:'You translate image descriptions from French into English. Reply with the English translation only: no quotes, no comments. Keep every detail (subjects, colors, style, quantity, setting). Add nothing.'},{role:'user',content:prompt}]});
    const t=String(r.texte||'').replace(/^["'«\s]+|["'»\s]+$/g,'').replace(/\s*\n+\s*/g,' ').trim();
    if(t&&t.length<=Math.max(300,prompt.length*4)){promptEn.set(prompt,t);JN.log('image_traduction',{ok:true,via:r.transportId});return t}
  }catch(e){JN.log('image_traduction',{ok:false,msg:String(e&&e.message||e).slice(0,100)})}
  return prompt}
async function genImage(c,prompt,tok=st.req){
  wait('Génération de l\'image… (10 à 30 s)');let url=null,last='';let T=null;try{T=await needTools()}catch{}
  const pEn=await enAnglais(prompt);if(!vivant(tok))return;
  const voies=[];
  const dejaEn=pEn!==prompt||!FR_RE.test(prompt);
  if(puterOK&&!nx.annuaire.fournisseurEnPause('puter'))voies.push(['puter',async()=>{const im=await puterGuardImg(pEn);if(!im||!im.src)throw new Error('image vide');return im.src}]);
  if(cfV>=2&&!nx.annuaire.fournisseurEnPause('cloudflare'))voies.push(['cloudflare',async()=>{const r=await limite(fetch(WORKER_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({image:true,prompt:pEn,traduit:dejaEn})}),60000);if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();if(!j.image)throw new Error('image vide');return j.image}]);
  for(const [nom,f] of voies){const t0=Date.now();try{url=await f();JN.log('image_ok',{voie:nom,ms:Date.now()-t0,prompt,prompt_en:pEn!==prompt});break}catch(e){last=String(e&&e.message||e);JN.log('image_echec',{voie:nom,ms:Date.now()-t0,msg:last.slice(0,160)});if(nom==='puter')nx.annuaire.poserPanneFournisseur('puter',{kind:/credit|quota|limit|insufficient|402|429/i.test(last)?'quota':'unknown',raison:last,dureeMs:/credit|quota|limit|insufficient|402|429/i.test(last)?3*3600e3:5*60e3})}if(!vivant(tok))return}
  if(!vivant(tok))return;
  if(url){audCompte('images');const blob=url instanceof Blob?url:null,src=blob?URL.createObjectURL(blob):url,id=await IMG.garder(blob||url);say(c,{p:'local',c:'Voici ton image.',img:src,imgId:id,prompt})}
  else say(c,{p:'local',err:1,pbtn:!puterOK?1:0,c:'⚠️ Impossible de générer l\'image pour le moment. Réessaie dans quelques instants.'});
}
async function puterGuardImg(prompt){if(!puterOK||!window.puter)throw new Error('Puter non connecté');puterBg++;if(puterBg===1)window.open=function(...a){if(puterSignIn)return WO(...a);return null};try{const pr=window.puter.ai.txt2img(prompt);pr.catch&&pr.catch(()=>{});return await limite(pr,45000)}finally{puterBg--;if(!puterBg)window.open=WO}}

// ---------- Envoi d'un message ----------
async function send(t0){
  if(st.busy){if(typeof t0==='string')return;arreter();return}
  const raw=(t0??$('#in').value).trim();
  if(!raw){if(pf)await proposeCard();return}
  stopMic();st.card=null;$('#in').value='';$('#in').style.height='auto';
  const att=pf,c=cur();
  if(att){pf=null;chip()}
  const fm=att?{name:att.name,size:att.size,kind:att.kind}:null;
  if(fm&&att.kind==='image'){fm.thumb=await mkThumb(att.img);fm.full=att.img;fm.fullId=await IMG.garder(att.img)}
  c.m.push({r:'user',c:raw,...(fm?{file:fm}:{})});audCompte('messages');if(att&&att.kind==='image')audCompte('vision');
  if(!c.t)c.t=raw.slice(0,40);save();const tok=st.req=(st.req||0)+1;st.busy=1;st.stop=0;st.msg='Nexus réfléchit...';$('#sb').innerHTML=IC_STOP;updSb();render();
  const dire=(cc,o)=>{if(vivant(tok))say(cc,o)};
  JN.log('message_utilisateur',{texte:raw,fichier:att?{name:att.name,kind:att.kind,size:att.size,trunc:att.trunc,src:att.src}:null,hors_ligne:!navigator.onLine});
  try{
    let web='',webInfo=null,srcs=null,pageUrl=null,pageInfo=null;
    await pret;apprendre(raw);
    if(!att){
      const mr=memRepondre(raw);if(mr){JN.log('reponse',{via:'memoire',texte:mr});dire(c,{p:'local',c:mr});return}
      const stk=smallTalk(raw);if(stk){JN.log('reponse',{via:'petite-phrase',texte:stk});nx.noterEchange(raw,stk);dire(c,{p:'local',c:stk});return}
      const T0=await needTools().catch(()=>null);
      if(T0&&/image|photo|illustration|dessin|logo|affiche|portrait|paysage|visuel/i.test(raw)){const gp=T0.parseImageRequest(raw);if(gp){JN.log('route',{via:'image',prompt:gp});await genImage(c,gp,tok);return}}
      const l=await local(raw);
      if(l){JN.log('reponse',{via:'local',texte:l});dire(c,{p:'local',c:l});return}
      pageUrl=T0&&navigator.onLine&&cfV>=3?T0.urlDans(raw):null;
      if(pageUrl){wait('Nexus lit la page…');pageInfo=await T0.readPage(WORKER_URL,pageUrl);JN.log('lecture_page',{ok:!pageInfo.erreur,h:(()=>{try{return new URL(pageUrl).host}catch{return ''}})(),msg:pageInfo.erreur||''});if(pageInfo.erreur){dire(c,{p:'local',err:1,c:'Je n\'ai pas pu lire cette page ('+pageInfo.erreur+'). Vérifie l\'adresse ou copie-colle le texte qui t\'intéresse.'});return}srcs=[{t:pageInfo.titre||pageUrl,u:pageInfo.url||pageUrl}]}
      const calc=/(\d\s*[x×*+\/÷-]\s*\d)|combien (font|fait|ca fait)|^calcul/.test(nm(raw));
      const webOk=!!cfCaps.web;
      if(!pageInfo&&navigator.onLine&&T0&&!calc&&(T0.isFactual(raw)||(webOk&&T0.needsWeb(raw)))){
        wait('Nexus cherche sur Internet…');
        try{if(webOk)audCompte('web');webInfo=await T0.searchWeb(raw,{timeout:6000,workerUrl:WORKER_URL,workerWebOk:webOk});if(webInfo.found&&webInfo.sources.length)srcs=webInfo.sources;JN.log('recherche_web',{q:raw,wikipedia:!!webInfo.wiki,web:webInfo.web.length,duckduckgo:!!webInfo.ddg,erreurs:webInfo.erreurs,wiki:webInfo.wiki&&webInfo.wiki.title});if(webInfo.found)web=webInfo.context;const defQ=/^(qui est|qui etait|qui sont|qu est ce que|qu est ce qu|c est quoi|que signifie|definition de|definition du|parle moi de|dis moi qui est)\b/.test(nm(raw));const wt=webInfo.wiki?webInfo.wiki.text:'',dt=webInfo.ddg?webInfo.ddg.text:'',best=dt.length>wt.length?dt:wt;if(defQ&&best.length>=140){const rep2='**'+(webInfo.wiki?webInfo.wiki.title:raw.replace(/\?/g,'').trim())+'**\n\n'+best+'\n\n_Source : '+(best===wt?'Wikipédia':(webInfo.ddg&&webInfo.ddg.source||'DuckDuckGo'))+'._';JN.log('reponse',{via:'web-direct',texte:rep2});nx.noterEchange(raw,best);dire(c,{p:'local',c:rep2});return}}catch(e){JN.log('recherche_web_erreur',{msg:String(e&&e.message||e)})}
      }
    }
    let fichier=null,texte=raw;
    if(pageInfo&&pageInfo.texte){const cp=compresser({name:'page.html',text:pageInfo.texte,question:raw,budget:3200});fichier={name:pageInfo.titre||pageUrl,text:cp.text};texte=raw.replace(pageUrl,'').trim()||'Résume cette page en points clés.';JN.log('compression',{methode:cp.methode,avant:cp.avant,apres:cp.apres})}
    if(att&&att.kind!=='image'){const cp=compresser({name:att.name,text:String(att.text||''),question:raw,budget:2800});fichier={name:att.name,text:cp.text};JN.log('compression',{fichier:att.name,avant:cp.avant,apres:cp.apres,methode:cp.methode})}
    if(att&&att.kind==='image'){wait('Nexus regarde l\'image…');fichier={name:att.name,kind:'image',text:'',img:att.img}}
    const t1=Date.now();LASTVIA=null;
    st.flux='';let r=await nx.recevoirAutonome({texte,fichier,enLigne:navigator.onLine,contexteWeb:web,onToken:fluxRecevoir(tok)});st.flux='';
    if(att&&att.kind==='image'&&r.panne&&vivant(tok)){
      // Aucune IA ne peut voir l'image : on lit le texte qu'elle contient (gratuit, local), sans jamais inventer.
      let txt='';try{const T=await needTools();wait('Lecture du texte de l\'image…');txt=await T.ocrImage(att.file||att.img,p=>wait('Lecture du texte… '+p))}catch(e){L('ocr_error',{msg:String(e&&e.message||e).slice(0,120)})}
      if(!texteLisible(txt)){dire(c,{p:'local',err:1,pbtn:!puterOK?1:0,c:'Je n\'arrive pas à analyser cette image pour le moment : aucune IA de vision n\'est disponible'+(puterOK?'':' (connecte-toi à Puter pour en débloquer)')+' et je n\'y trouve pas de texte lisible. Réessaie plus tard.'});return}
      r=await nx.recevoirAutonome({texte:raw+'\n\n(Je ne peux pas voir l\'image, seulement le texte qu\'elle contient.)',fichier:{name:att.name+' (texte lu)',text:compresser({name:att.name,text:txt,question:raw,budget:2000}).text},enLigne:navigator.onLine})
    }
    if(r.panne&&webInfo&&webInfo.found&&vivant(tok)){
      // Plus aucune IA : on répond honnêtement avec ce que Wikipédia / DuckDuckGo ont trouvé, sans rien inventer.
      const p=[];if(webInfo.wiki)p.push('**'+webInfo.wiki.title+'** (Wikipédia) : '+webInfo.wiki.text);if(webInfo.ddg)p.push(webInfo.ddg.text+(webInfo.ddg.source?' (Source : '+webInfo.ddg.source+')':' (Source : DuckDuckGo)'));
      r={...r,texte:'Aucune IA n\'est disponible pour reformuler, mais voici ce que j\'ai trouvé :\n\n'+p.join('\n\n'),panne:false,chemin:'web-sources'};JN.log('reponse',{via:'web-sources'})
    }
    syncRate();S.s('memoires',nx.memoires);
    JN.log('resultat_corps',{chemin:r.chemin,intent:r.intent,bloque:r.bloque,champs:Object.keys(r),ms:Date.now()-t1,texte:r.texte});
    if(!vivant(tok))return;
    const loc=r.chemin==='pharmacie-local',err=!!r.bloque||/panne|quota|hors-ligne|refuse|invalide|nez-|fermee|vide/.test(r.chemin||'');
    dire(c,{p:loc?'local':'nexus',c:r.texte,err:err?1:0,...(err&&!puterOK&&!loc?{pbtn:1}:{}),...(!loc&&!err&&LASTVIA?{via:LASTVIA}:{}),...(!err&&srcs&&srcs.length?{src:srcs.slice(0,6)}:{})});
  }catch(e){L('send_error',{msg:String(e&&e.message||e),pile:String(e&&e.stack||'').slice(0,600)});dire(c,{p:'local',err:1,c:'❌ Erreur : '+(e&&e.message||e)})}
  finally{if(tok===st.req){st.busy=0;st.msg='';st.flux='';st.sug=null;$('#sb').innerHTML=IC_SEND;updSb();render()}}
}
// « Redemander à une autre IA » : on écarte l'IA qui vient de répondre, puis on repose la question.
async function reask(i){
  if(st.busy)return;const c=cur0(),m=c&&c.m[i];if(!m||!m.via)return;let q=i-1;while(q>=0&&c.m[q].r!=='user')q--;if(q<0)return;
  const prev=m.via,question=c.m[q].c;const tok=st.req=(st.req||0)+1;st.busy=1;st.stop=0;st.msg='Nexus cherche une autre réponse…';render();JN.log('redemander',{ecarte:prev,question});
  const off=entrees().filter(e=>e.id===prev);off.forEach(e=>nx.desactiverTransport(e.id));
  try{
    try{nx.cache&&nx.cache.clear&&nx.cache.clear()}catch{}
    if(!actifs().length){(vivant(tok)?say:()=>{})(c,{p:'local',err:1,c:'Aucune autre IA n\'est disponible pour le moment.'});return}
    LASTVIA=null;st.flux='';const r=await nx.recevoirAutonome({texte:question,fichier:null,enLigne:navigator.onLine,onToken:fluxRecevoir(tok)});st.flux='';syncRate();
    JN.log('resultat_corps',{chemin:r.chemin,redemande:true,texte:r.texte});
    const err=!!r.bloque||/panne|quota|hors-ligne|refuse|invalide|nez-|fermee|vide/.test(r.chemin||'');
    (vivant(tok)?say:()=>{})(c,{p:'nexus',c:r.texte,err:err?1:0,...(!err&&LASTVIA&&LASTVIA!==prev?{via:LASTVIA}:{})});
  }catch(e){(vivant(tok)?say:()=>{})(c,{p:'local',err:1,c:'❌ Erreur : '+(e&&e.message||e)})}
  finally{off.forEach(e=>nx.activerTransport(e.id));if(tok===st.req){st.busy=0;st.msg='';st.flux='';render()}}
}

// ---------- Réglages ----------
const memHtml=()=>nx.memoires.length?nx.memoires.map((x,i)=>'<div class="set-line"><b style="font-weight:400">'+esc(x.texte||x.t||'')+'</b><button class="ib" data-a="memdel" data-i="'+i+'">✕</button></div>').join('')+'<button class="b2 r" data-a="memclr">Tout oublier</button>':'<div class="set-note">Rien de retenu pour l\'instant.</div>';
const slugp=m=>String(m).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const persoId=p=>'perso-'+slugp(p.nom||p.model);
const INP='style="width:100%;margin-top:6px;padding:10px;border-radius:10px;border:1px solid var(--line);font:inherit;background:var(--card);color:var(--tx)"';
const NOMS={cloudflare:'Cloudflare',puter:'Puter',groq:'Groq',openrouter:'OpenRouter'};
const nomFourn=f=>NOMS[f]||(String(f).startsWith('perso-')?((st.perso.find(p=>persoId(p)===f)||{}).nom||f.slice(6)):f);
function testHtml(){return st.tests.length?st.tests.map(t=>'<div class="set-line"><b style="font-weight:600">'+esc(t.nom)+'</b><span class="h">'+(t.ok?'✅ répond · '+esc(t.d):(t.ok===null?'— '+esc(t.d):'❌ '+esc(t.d)))+'</span></div>').join(''):''}
// ---- Apparence : thème (Nexus / Acier / Neutre) et mode (clair / sombre / automatique) ----
const THEMES=[['nexus','Nexus','linear-gradient(135deg,#8b5cff,#c86bff)'],['acier','Acier','linear-gradient(135deg,#2f6fb0,#2a9d8f)'],['neutre','Neutre','linear-gradient(135deg,#2b2b2b,#9a9a9a)']];
function appliquerApparence(){
  const th=THEMES.some(x=>x[0]===S.g('theme','nexus'))?S.g('theme','nexus'):'nexus',mode=['light','dark','auto'].includes(S.g('mode','auto'))?S.g('mode','auto'):'auto';
  let dark=mode==='dark';try{if(mode==='auto')dark=matchMedia('(prefers-color-scheme: dark)').matches}catch{}
  const r=document.documentElement;r.setAttribute('data-theme',th);r.setAttribute('data-dark',dark?'1':'0');
  const mt=document.querySelector('meta[name="theme-color"]');if(mt){const c=getComputedStyle(r).getPropertyValue('--meta').trim();if(c)mt.setAttribute('content',c)}
  const b=$('#thb');if(b){b.title=dark?'Passer en mode clair':'Passer en mode sombre';b.innerHTML=dark?'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path></svg>':'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"></path></svg>'}
}
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(S.g('mode','auto')==='auto')appliquerApparence()})}catch{}
function apparenceHtml(){const th=S.g('theme','nexus'),mode=S.g('mode','auto');
  return '<div class="set-sub" style="margin-top:12px">Thème</div><div class="seg">'+THEMES.map(([k,n,g])=>'<button class="b2'+(th===k?' pri':'')+'" data-a="theme" data-k="'+k+'"><span class="dot" style="background:'+g+'"></span>'+n+'</button>').join('')+'</div><div class="set-sub">Mode</div><div class="seg">'+[['light','☀️ Clair'],['dark','🌙 Sombre'],['auto','Auto']].map(([k,n])=>'<button class="b2'+(mode===k?' pri':'')+'" data-a="modeset" data-k="'+k+'">'+n+'</button>').join('')+'</div><div class="set-note">« Auto » suit le réglage de ton téléphone. Le bouton ☀️/🌙 en haut à droite change aussi de mode.</div>'}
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
  return (promptInstall?'<button class="b2 pri" data-a="instnow">📲 Installer Nexus maintenant</button><p class="note">ou à la main :</p>':'')+'<ol class="steps"><li>Touche le menu du navigateur <b>⋮</b> (trois points, en haut à droite'+(/SamsungBrowser/.test(u)?' ; sur Samsung Internet : le menu ≡ en bas':'')+').</li><li>Touche <b>« Installer l\'application »</b> (ou <b>« Ajouter à l\'écran d\'accueil »</b>).</li><li>Confirme. Nexus apparaît sur ton écran d\'accueil : ouvre-le depuis son icône.</li></ol>'}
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
const acc=(id,ic,t,s,b)=>'<details class="acc" data-acc="'+id+'"'+(st.acc[id]?' open':'')+'><summary><span class="acc-i">'+ic+'</span><span class="acc-t"><b>'+t+'</b><small>'+s+'</small></span><span class="acc-c" aria-hidden="true">›</span></summary><div class="acc-b">'+b+'</div></details>';
let h='<button class="b2" data-v="chat" style="margin-bottom:12px">← Retour au chat</button>';
// 1. Aide
let b='<button class="b2" data-v="guide">📖 Ouvrir le guide</button>';
if(!isStandalone()&&plat()!=='autre')b+='<button class="b2" data-a="inst">📲 Installer Nexus sur l\'écran d\'accueil</button>';
b+='<div class="set-sub">Une remarque, une idée ?</div><div class="set-note">Dis-nous ce qui ne va pas ou ce que tu aimerais. Ton message est envoyé à l\'éditeur de Nexus. N\'y mets pas d\'information personnelle ou sensible.</div><select id="fb-cat" '+INP+'><option value="suggestion">💡 Suggestion</option><option value="probleme">🐞 Problème</option><option value="autre">💬 Autre</option></select><textarea id="fb-msg" maxlength="2000" rows="4" placeholder="Ton message…" '+INP+'></textarea><input id="fb-ct" type="text" maxlength="120" placeholder="E-mail pour te répondre (facultatif)" autocomplete="off" '+INP+'><button class="b2 pri" id="fb-go" data-a="fbgo">📨 Envoyer</button>';
if(mail)b+='<div class="set-note">Tu peux aussi écrire à <a href="mailto:'+esc(mail)+'">'+esc(mail)+'</a>.</div>';
h+=acc('aide','📖','Aide et contact','Guide, installation, remarque',b);
// 2. Apparence
h+=acc('app','🎨','Apparence','Thème et mode clair / sombre',apparenceHtml());
// 3. Comptes et IA
b='<div class="set-sub">Compte Puter</div><div class="set-note">'+(puterOK?(pu&&pu.kind==='quota'?'✅ Connecté. Ton crédit gratuit Puter semble épuisé pour le moment : Nexus utilise d\'autres IA en attendant.':'✅ Connecté. Nexus utilise en priorité les crédits de ton compte Puter, ce qui économise les crédits partagés.'):'Connecte-toi (gratuit, sans carte bancaire) pour utiliser en priorité les crédits de ton compte Puter.')+'</div><button class="b2" data-a="pl">'+(puterOK?'Se déconnecter de Puter':'🔌 Se connecter à Puter')+'</button>';
b+='<div class="set-sub">IA personnelles</div><div class="set-note">Ajoute ta propre IA (clé API) : Nexus l\'utilisera <b>en premier</b>, ce qui économise les crédits communs. Si tu as une clé pour un fournisseur que Nexus utilise déjà (Groq, OpenRouter, Cloudflare), garde <b>*</b> comme modèle : tous les modèles de Nexus passeront par ta clé. Ta clé reste uniquement sur cet appareil.</div><div id="paBox">';
st.perso.forEach((p,k)=>{b+='<div class="set-line"><label class="sw"><input type="checkbox" data-pa-on="'+k+'"'+(p.actif===false?'':' checked')+'></label><b>'+esc(p.nom||p.model)+'</b><small class="h">'+esc(p.model==='*'?'tous les modèles Nexus':p.model)+'</small><button class="ib" data-a="padel" data-i="'+k+'" title="Supprimer">✕</button></div>'});
b+='<div class="set-sub" style="margin-top:12px">Ajouter une IA</div><select id="pa-tpl" '+INP+'>'+MODELES_PERSO.map((m,k)=>'<option value="'+k+'">'+esc(m.nom)+'</option>').join('')+'</select>'
 +'<input id="pa-nom" type="text" placeholder="Nom (ex. Mon Groq)" autocomplete="off" value="'+esc(m0.nom)+'" '+INP+'><input id="pa-url" type="url" placeholder="Adresse de l\'API (https://…)" autocomplete="off" value="'+esc(m0.url)+'" '+INP+'><input id="pa-key" type="password" placeholder="Clé API" autocomplete="off" '+INP+'><input id="pa-model" type="text" list="pa-dl" placeholder="Modèle" autocomplete="off" autocapitalize="off" value="'+esc(m0.model)+'" '+INP+'><datalist id="pa-dl">'+modelesDe(m0).map(x=>'<option value="'+esc(x)+'">').join('')+'</datalist>'
 +'<div class="set-note" id="pa-aide">Clé à créer sur : '+esc(m0.aide)+'</div><button class="b2" data-a="paadd">➕ Ajouter cette IA</button></div>';
b+='<div class="set-sub">Test</div><button class="b2" data-a="tt" id="tt">▶ Tester mes IA</button><div id="tres">'+testHtml()+'</div><div class="set-note">Envoie simplement « 1 » à un modèle de chaque fournisseur pour vérifier qu\'il répond (coût minimal). Une panne d\'un seul modèle n\'écarte pas son fournisseur.</div>';
h+=acc('ia','🤖','Comptes et IA','Puter, IA personnelles, test',b);
// 4. Mémoire et voix
b='<div class="set-note">Nexus retient, sur cet appareil, ce que tu lui demandes de retenir (ex : « je m\'appelle … »).</div>'+memHtml()+'<div class="set-sub">Voix de Nexus</div><div class="set-note">Nexus lit les réponses avec la voix de ton appareil (gratuit, hors connexion).</div><select id="voxsel" '+INP+'><option value="">Voix de l\'appareil : automatique</option>'+voixFR().map(v=>'<option value="'+esc(v.name)+'"'+(v.name===voixNom?' selected':'')+'>'+esc(v.name)+'</option>').join('')+'</select><button class="b2" data-a="voxt">🔊 Écouter un exemple</button>';
h+=acc('mem','🧠','Mémoire et voix','Ce que Nexus retient, voix de lecture',b);
// 5. Confidentialité et données
b='<label class="set-line sw" style="gap:10px"><input type="checkbox" id="aud-on"'+(audActif()?' checked':'')+'><span style="font-size:13px;flex:1">Mesure d\'audience <b>anonyme</b> : compter ma visite (aucun contenu, aucun identifiant conservé).</span></label>'
 +'<label class="set-line sw" style="gap:10px"><input type="checkbox" id="tel-on"'+(S.g('tel',null)===true?' checked':'')+'><span style="font-size:13px;flex:1">Envoyer chaque jour un <b>rapport technique anonyme</b> (erreurs, pannes d\'IA, type d\'appareil) pour aider à corriger Nexus. Jamais le contenu de tes messages.</span></label>'
 +'<div class="set-sub">Mes données</div><div class="set-note">Tout est stocké sur cet appareil. Tu peux l\'exporter ou tout effacer à tout moment.</div><button class="b2" data-a="dexp">📦 Exporter mes données</button><button class="b2 r" data-a="all">Tout effacer (conversations, images, mémoire, IA perso, journal)</button>'
 +'<div class="legal-bas" style="margin:14px 0 0">'+ORDRE.map(k=>'<a href="#" data-a="leg" data-p="'+k+'">'+PAGES[k][0]+'</a>').join(' · ')+'</div>';
h+=acc('priv','🔒','Confidentialité et données','Mesure d\'audience, rapport, export, effacement',b);
// 6. Journal
b='<div class="set-note" id="jcount">…</div><div class="set-note">Tout ce qui se passe dans l\'app est enregistré sur ton appareil (y compris tes messages). Les clés sont masquées.</div><div class="j-row" data-a="vj"><span>👁️</span><b>Voir le journal</b><span>›</span></div><textarea id="rep" readonly placeholder="Le journal apparaît ici" style="display:none"></textarea><button class="b2" data-a="jdl">📥 Télécharger le journal complet</button><button class="b2" data-a="jcp">📋 Copier les 300 dernières lignes</button><button class="b2" data-a="jclr">🗑️ Vider le journal</button>';
h+=acc('jrn','📋','Journal technique','Enregistrement local, export',b);
h+='<div class="legal-bas">NEXUS AI v'+V+'<br>Built with Llama'+(mail?'<br><a href="mailto:'+esc(mail)+'">'+esc(mail)+'</a>':'')+'</div>';
$('#v-set').innerHTML=h;JN.count().then(n=>{const e=$('#jcount');if(e)e.textContent=n+' entrées enregistrées'});
}
$('#v-set').addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&d.dataset.acc)st.acc[d.dataset.acc]=d.open},true);
const modelesDe=m=>m.cat&&CATALOGUES[m.cat]?['*',...CATALOGUES[m.cat].map(x=>x[0])]:[];
async function tests(){const b=$('#tt');b.disabled=true;b.textContent='⏳ Test…';await pret;const t00=Date.now();JN.log('test_ias',{debut:true});const A=nx.annuaire;
  // un modèle (le moins cher) par fournisseur : on teste le fournisseur, pas chaque modèle
  const par={};for(const e of entrees().filter(e=>e.actif!==false&&!(e.fonctionnalites||[]).includes('vision'))){const f=A.fournisseurDe(e),c=e.meta?.cout??5;if(!par[f]||c<(par[f].meta?.cout??5))par[f]=e}
  const taches=Object.entries(par).map(([f,e])=>[f,e]);
  const un=async([f,e])=>{const nom=nomFourn(f),t0=Date.now(),ac2=new AbortController();
    try{const r=await Promise.race([e.transport({fonctionnalite:e.fonctionnalites[0],messages:[{role:'user',content:'1'}],signal:ac2.signal,test:true}),new Promise((_,ko)=>setTimeout(()=>{ac2.abort();ko(new Error('délai dépassé'))},15000))]);const ok=!!(r&&String(r.texte||'').trim());
      if(ok){A.leverPanneFournisseur(f);e.panneJusqua=0;e.enPanne=false}
      return{nom,ok,d:ok?((Date.now()-t0)/1000).toFixed(1)+' s':'réponse vide'}}
    catch(x){const pause=A.fournisseurEnPause(f);return{nom,ok:false,d:String(x&&x.status?'erreur '+x.status:x&&x.message||x).slice(0,60)+(pause?' · fournisseur en pause':'')}}};
  st.tests=await Promise.all(taches.map(un));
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
  if(t.dataset.paOn!==undefined){const p=st.perso[+t.dataset.paOn];if(p){p.actif=t.checked;S.s('perso',st.perso);JN.log('perso_bascule',{nom:p.nom,actif:t.checked});location.reload()}}});
$('#v-set').addEventListener('click',async e=>{const el=e.target.closest('[data-a]');const a=el?el.dataset.a:null;if(!a)return;
  if(a==='theme'){S.s('theme',el.dataset.k);appliquerApparence();rset();return}
  if(a==='modeset'){S.s('mode',el.dataset.k);appliquerApparence();rset();return}
if(a==='pl'){if(puterOK){try{await window.puter.auth.signOut()}catch{}location.reload()}else puterConnexion()}
else if(a==='inst'){FR.hidden=false;FR.innerHTML='<div class="frb"><h2>Installer Nexus</h2>'+installHtml()+'<button class="b2" data-a="frclose">Fermer</button></div>'}
else if(a==='fbgo')envoyerAvis()
else if(a==='paadd'){const nom=$('#pa-nom').value.trim()||MODELES_PERSO[+$('#pa-tpl').value].nom,url=$('#pa-url').value.trim(),key=$('#pa-key').value.trim(),model=$('#pa-model').value.trim();
  const tp=MODELES_PERSO[+$('#pa-tpl').value],cat=tp&&tp.cat&&url.replace(/\/+$/,'')===tp.url.replace(/\/+$/,'')?tp.cat:(tp&&tp.cat&&/TON_ACCOUNT_ID/.test(tp.url)?tp.cat:undefined);
  if(!/^https:\/\//i.test(url))return toast('L\'adresse doit commencer par https://');if(/TON_ACCOUNT_ID/.test(url))return toast('Remplace TON_ACCOUNT_ID par l\'identifiant de ton compte Cloudflare');if(key.length<8)return toast('Colle ta clé API');if(!model)return toast('Indique le modèle');
  if(model==='*'&&!(tp&&tp.cat))return toast('Indique un modèle précis pour cette IA');
  if(st.perso.some(p=>persoId(p)===persoId({nom})))return toast('Une IA porte déjà ce nom');
  st.perso.push({nom,url,apiKey:key,model,actif:true,...(cat?{cat}:{})});S.s('perso',st.perso);JN.log('perso_ajout',{nom,url:url.replace(/\/\/([^/]+).*/,'//$1'),model});toast('IA ajoutée');location.reload()}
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
else if(a==='memclr'){nx.memoires=[];S.s('memoires',[]);rset()}
else if(a==='all'&&confirm('Tout effacer ? Cette action est définitive.')){await JN.clear();await IMG.toutEffacer();Object.keys(localStorage).filter(k=>k.startsWith('nexus_')).forEach(k=>localStorage.removeItem(k));location.reload()}});
function rhist(){const q=norm($('#q').value||''),l=[...st.convs].reverse().filter(c=>!q||norm(c.t+' '+c.m.map(m=>m.c).join(' ')).includes(q));$('#hl').innerHTML=l.length?l.map(c=>`<div class="hi" data-o="${c.id}"><div><b>${esc(c.t||'(vide)')}</b><br><small>${new Date(c.d).toLocaleString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})} · ${c.m.length} messages</small></div><button class="ib" data-sh="${c.id}" title="Partager" aria-label="Partager cette conversation">📤</button><button class="ib" data-del="${c.id}" title="Supprimer" aria-label="Supprimer cette conversation">🗑</button></div>`).join(''):'<div class="h">Aucune conversation.</div>';const sv=(st.saved||[]).filter(s=>!q||norm((s.t||'')+' '+(s.c||'')).includes(q));const se=$('#stock');if(se)se.innerHTML='<div class="stock-title">Stockage</div><div class="h" style="margin-top:0">'+sv.length+' élément'+(sv.length>1?'s':'')+' sauvegardé'+(sv.length>1?'s':'')+'</div>'+(sv.length?sv.slice().reverse().map(s=>`<div class="stock-card"><b>${esc(s.t||'Réponse sauvegardée')}</b><br><small>${new Date(s.d).toLocaleString('fr-FR',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})} · ${'NEXUS'}</small><div class="h">${esc((s.c||'').slice(0,160))}${(s.c||'').length>160?'…':''}</div><div class="stock-actions"><button data-svcp="${s.id}">Copier</button><button data-svdel="${s.id}">Supprimer</button></div></div>`).join(''):'<div class="h">Aucun élément sauvegardé.</div>')}
async function copy(t){try{await navigator.clipboard.writeText(t);return 1}catch{const a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();let ok=0;try{ok=document.execCommand('copy')}catch{}a.remove();return ok}}
function view(v){const bar=document.getElementById('bar');if(bar)bar.style.display=(v==='chat'?'flex':'none');document.querySelectorAll('.v').forEach(e=>e.classList.toggle('on',e.id==='v-'+v));document.querySelectorAll('[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===v));if(v==='set')rset();if(v==='hist')rhist();if(v==='guide')rguide();syncAv()}
function rguide(){const p=st.legal&&PAGES[st.legal];$('#v-guide').innerHTML='<button class="b2" data-v="set" style="margin-bottom:12px">← Retour aux paramètres</button><div class="guide">'+(p?'<h2>'+p[0]+'</h2>'+p[1]():GUIDE_HTML)+'</div>'}
$('#thb').addEventListener('click',()=>{const dark=document.documentElement.getAttribute('data-dark')==='1';S.s('mode',dark?'light':'dark');appliquerApparence();if($('#v-set').classList.contains('on'))rset()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;const v=b.dataset.v;const cur=document.querySelector('.v.on')?.id?.replace('v-','');if(b.classList&&b.classList.contains('head-center')){if(cur==='chat'){newChat();JN.log('nouveau_chat',{via:'logo'})}else view('chat');return}if(v===cur&&v!=='chat')view('chat');else view(v);});
function reAv(){const w=document.querySelector('#bgav .avw');if(!w)return;w.style.animation='none';void w.offsetWidth;w.style.animation=''}
function newChat(){pf=null;chip();st.sug=null;st.cur=null;nx.effacerConversation();save();render();view('chat');syncAv();reAv();requestAnimationFrame(syncAv);setTimeout(syncAv,120)}
$('#sb').onclick=()=>send();$('#nw').onclick=newChat;$('#q').oninput=rhist;
let rec=null,micOn=false,micBase='';
const INTERRO=/^(qui|que|quoi|quand|où|ou|comment|pourquoi|combien|quel|quelle|quels|quelles|est[- ]ce|peux[- ]tu|peut[- ]on|as[- ]tu|es[- ]tu|tu peux|tu sais|sais[- ]tu|y a[- ]t[- ]il|c'est quoi)\b/i;
function ponctuer(t){t=String(t||'').replace(/\s+/g,' ').trim();if(!t)return t;t=t[0].toUpperCase()+t.slice(1);if(/[.!?…]$/.test(t))return t;if(INTERRO.test(t))return t+' ?';return t.split(' ').length>=6?t+'.':t}
function stopMic(){micOn=false;micBase='';if(rec){try{rec.onresult=null;rec.onend=null;rec.onerror=null;rec.abort?rec.abort():rec.stop()}catch{}rec=null}$('#mic').classList.remove('on')}
$('#mic').onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){toast('Micro non disponible dans ce navigateur');JN.log('mic',{etat:'indisponible'});return}
if(micOn){stopMic();JN.log('mic',{etat:'stop'});return}
try{rec=new SR();rec.lang='fr-FR';rec.continuous=true;rec.interimResults=true;rec.maxAlternatives=1;micOn=true;micBase=$('#in').value.trim();$('#mic').classList.add('on');JN.log('mic',{etat:'start'});
rec.onresult=e=>{let interim='';for(let k=e.resultIndex;k<e.results.length;k++){const r=e.results[k];if(r.isFinal)micBase=(micBase+' '+ponctuer(r[0].transcript)).trim();else interim+=r[0].transcript}const inp=$('#in');inp.value=(micBase+(interim?' '+interim.trim():'')).trim();inp.dispatchEvent(new Event('input'))};
rec.onerror=e=>{JN.log('mic',{etat:'erreur',err:e&&e.error});if(e&&(e.error==='not-allowed'||e.error==='service-not-allowed')){toast('Micro refusé : autorise-le dans les réglages');stopMic()}};
rec.onend=()=>{if(micOn){try{rec.start()}catch{stopMic()}}};
rec.start()}catch(x){stopMic();toast('Micro impossible');JN.log('mic',{etat:'exception',msg:String(x&&x.message||x)})}};
// ---- Voix : celle de l'appareil (gratuite), lue par phrases pour garder une intonation naturelle
let ttsI=null,voixNom=S.g('voix','');
const voixFR=()=>{try{return (speechSynthesis.getVoices()||[]).filter(v=>/^fr/i.test(v.lang))}catch{return[]}};
function meilleureVoix(){const vs=voixFR();if(!vs.length)return null;const p=vs.find(v=>v.name===voixNom);if(p)return p;const sc=v=>{const n=v.name.toLowerCase();let s=0;if(/premium|enhanced|amélioré|ameliore/.test(n))s+=8;if(/siri/.test(n))s+=6;if(/amélie|amelie|audrey|aurélie|aurelie|marie|léa|lea|google/.test(n))s+=3;if(/fr[-_]fr/i.test(v.lang))s+=2;if(v.localService)s+=1;return s};return [...vs].sort((x,y)=>sc(y)-sc(x))[0]}
function pourLire(t){return String(t).replace(/```[\s\S]*?```/g,' Voir le code à l\'écran. ').replace(/`([^`]+)`/g,'$1').replace(/https?:\/\/\S+/g,'lien').replace(/[*_#>~|]/g,'').replace(/^\s*[-•]\s+/gm,'').replace(/\p{Extended_Pictographic}/gu,'').replace(/([.!?…:;])\s*\n+/g,'$1 ').replace(/\n+/g,'. ').replace(/\s+/g,' ').trim()}
function phrases(t){const ph=t.match(/[^.!?;:]+[.!?;:]*/g)||[t],out=[];let cur='';for(const p of ph){if((cur+p).length>230&&cur){out.push(cur.trim());cur=p}else cur+=p}if(cur.trim())out.push(cur.trim());return out}
function arretVoix(){try{speechSynthesis.cancel()}catch{}}
function lireAppareil(txt){if(!('speechSynthesis' in window)){toast('Lecture vocale indisponible');return}const v=meilleureVoix(),ph=phrases(pourLire(txt).slice(0,5000));ph.forEach((ch,i)=>{const u=new SpeechSynthesisUtterance(ch);u.lang='fr-FR';if(v)u.voice=v;u.rate=.92;u.pitch=1;u.volume=1;if(i===ph.length-1)u.onend=()=>{if(ttsI===txt)ttsI=null};window.speechSynthesis.speak(u)});JN.log('tts',{etat:'start',moteur:'appareil',voix:v&&v.name})}
function lire(txt){const meme=ttsI===txt;arretVoix();if(meme){ttsI=null;JN.log('tts',{etat:'stop'});return}ttsI=txt;lireAppareil(txt)}
if('speechSynthesis' in window)speechSynthesis.onvoiceschanged=()=>{if(document.querySelector('#v-set.on'))rset()};
const IC_SEND='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"></path><path d="M22 2 15 22l-4-9-9-4 20-7z"></path></svg>';
const IC_STOP='<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"></rect></svg>';
$('#att').onclick=()=>$('#attfile').click();const TXT=/\.(txt|md|markdown|csv|tsv|json|jsonl|xml|html?|css|js|mjs|ts|tsx|jsx|py|java|c|h|cpp|cs|go|rs|php|rb|sh|sql|log|ya?ml|toml|ini|cfg|conf|env|svg|srt|vtt|tex)$/i,IMGEXT=/\.(png|jpe?g|gif|webp|heic|heif|bmp)$/i,PDOC=/\.(pdf|docx|xlsx|xls|ods)$/i;
const kb=n=>n<1024?n+' o':n<1048576?Math.round(n/1024)+' Ko':(n/1048576).toFixed(1)+' Mo';
function updSb(){$('#sb').disabled=false}
function chip(){const c=$('#fchip');if(!pf){c.style.display='none';{const th=$('#fth');if(th)th.style.display='none'}$('#focr').style.display='none';$('#bar').classList.remove('hf');$('#v-chat').classList.remove('hf');$('#in').placeholder='Demandez à NEXUS...'}else{c.style.display='flex';{const th=$('#fth');if(th){if(pf.kind==='image'){th.src=pf.img;th.style.display='block'}else th.style.display='none'}}$('#focr').style.display=pf.kind==='image'?'inline-block':'none';$('#bar').classList.add('hf');$('#v-chat').classList.add('hf');$('#fname').textContent=(pf.kind==='image'?'🖼️ ':'📎 ')+pf.name+' · '+kb(pf.size)+(pf.trunc?' · coupé':'');$('#in').placeholder='Posez votre question…'}updSb()}
function shrink(f){return new Promise((ok,ko)=>{const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{try{const w=im.naturalWidth,h=im.naturalHeight;if(!w||!h)throw new Error('vide');const go=(mx,q)=>{const k=Math.min(1,mx/Math.max(w,h)),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(w*k));cv.height=Math.max(1,Math.round(h*k));const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);cx.drawImage(im,0,0,cv.width,cv.height);return cv.toDataURL('image/jpeg',q)};let d=go(1024,.75);if(d.length>900000)d=go(768,.6);URL.revokeObjectURL(u);ok(d)}catch(e){URL.revokeObjectURL(u);ko(e)}};im.onerror=()=>{URL.revokeObjectURL(u);ko(new Error('image illisible'))};im.src=u})}
$('#attfile').onchange=async e=>{const f=e.target.files&&e.target.files[0];if(!f)return;try{
if(f.type.startsWith('image/')||IMGEXT.test(f.name)){const d=await shrink(f);pf={name:f.name,size:f.size,kind:'image',img:d,file:f}}
else if(PDOC.test(f.name)||/pdf|officedocument/.test(f.type)){toast('Lecture du document…');const T=await needTools();const r=await T.readDoc(f,p=>toast(p));if(!r.text||r.text.length<3)throw new Error('aucun texte');pf={name:f.name,size:f.size,kind:'text',text:r.text.slice(0,20000),trunc:!!r.trunc||r.text.length>20000,src:r.src}}
else if(f.type.startsWith('text/')||TXT.test(f.name)||['application/json','application/xml'].includes(f.type)){const raw=await f.slice(0,200000).text();if(raw.includes('\u0000'))throw new Error('binaire');pf={name:f.name,size:f.size,kind:'text',text:raw.slice(0,20000),trunc:f.size>200000||raw.length>20000}}
else{toast('Format non pris en charge');return}
st.card=null;chip();render();$('#in').focus();toast(pf.trunc?'Fichier coupé':'Fichier prêt')}catch(x){L('file_error',{name:f.name,msg:String(x&&x.message||x).slice(0,120)});toast('Impossible de lire : '+String(x&&x.message||x).slice(0,60))}finally{e.target.value=''}};
$('#fx').onclick=()=>{pf=null;st.card=null;chip();render()};
$('#focr').onclick=()=>runOcr();
$('#in').addEventListener('input',updSb);
$('#in').addEventListener('input',e=>{e.target.style.height='auto';e.target.style.height=Math.min(e.target.scrollHeight,120)+'px'});
$('#in').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!matchMedia('(pointer:coarse)').matches){e.preventDefault();send()}});
async function regenImage(q){if(st.busy)return;const c=cur();const tok=st.req=(st.req||0)+1;st.busy=1;st.stop=0;st.msg='Génération…';updSb();render();try{await genImage(c,q,tok)}finally{if(tok===st.req){st.busy=0;st.msg='';updSb();render()}}}
$('#msgs').onclick=async e=>{const cpy=e.target.closest('[data-cpy]');if(cpy){const cd=cpy.closest('.code'),code=cd&&cd.querySelector('code');if(code){const ok=await copy(code.innerText);cpy.textContent=ok?'Copié ✓':'Échec';setTimeout(()=>{cpy.textContent='Copier'},1600)}return}const lbi=e.target.closest('img[data-lb]');if(lbi){openLb(lbi.dataset.lb);return}const pc=e.target.closest('[data-a="pcn"]');if(pc){puterConnexion();return}const ip=e.target.closest('[data-a="instpill"]');if(ip){FR.hidden=false;FR.innerHTML='<div class="frb"><h2>Installer Nexus</h2>'+installHtml()+'<button class="b2" data-a="frclose">Fermer</button><button class="b2" data-a="instoff">Ne plus me le proposer</button></div>';return}const sg=e.target.closest('.sug');if(sg){send(sg.dataset.q);return}
const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
if(a==='cardok'){await cardOk();return}if(a==='cardalt'){if(st.card){st.card.open=!st.card.open;render()}return}if(a==='cardpick'){cardPick(b.dataset.id);return}if(a==='cardno'){st.card=null;render();return}
const c=cur0(),m=c&&c.m[b.dataset.i];if(!m)return;
if(a==='tts')lire(m.c);else if(a==='gd'){m.good=!m.good;if(m.good)m.bad=false;L('feedback',{bon:m.good,via:m.via||m.p,qtxt:(c.m[b.dataset.i-1]||{}).c?.slice(0,200),atxt:m.c.slice(0,300)});save();render()}else if(a==='re'){await reask(+b.dataset.i)}else if(a==='cp')toast(await copy(m.c)?'Copié':'Copie impossible');
else if(a==='sv'){const ex=(st.saved||[]).find(s=>s.c===m.c&&s.conv===c.id);if(ex){toast('Déjà sauvegardé');return}st.saved=[...(st.saved||[]),{id:Date.now(),d:Date.now(),t:(c.t||m.c.slice(0,40)),c:m.c,p:m.p,conv:c.id}];S.s('saved',st.saved);toast('Sauvegardé')}
else if(a==='dl')showDl(+b.dataset.i);
else if(a==='imgsave'){const T=await needTools();toast('Enregistrement…');await T.saveRemoteImage(m.img,'nexus-image.jpg')}
else if(a==='imgnew'){if(m.prompt&&!st.busy)await regenImage(m.prompt)}
else if(a==='edit'){if(st.busy)return;const i=+b.dataset.i,apres=c.m.length-i-1;if(apres>1&&!confirm('Modifier ce message efface les '+apres+' messages qui suivent. Continuer ?'))return;IMG.supprimer(idsImages({m:c.m.slice(i)}));c.m.splice(i);nx.chargerConversation(paires(c));save();render();const inp=$('#in');inp.value=m.c;inp.dispatchEvent(new Event('input'));inp.focus();try{inp.setSelectionRange(inp.value.length,inp.value.length)}catch{}JN.log('message_modifie',{})}
else{m.bad=!m.bad;if(m.bad)m.good=false;L('feedback',{bad:m.bad,p:m.p,via:m.via,qtxt:(c.m[b.dataset.i-1]||{}).c?.slice(0,200),atxt:m.c.slice(0,300)});save();render()}};
g('dlmenu').addEventListener('click',async e=>{const b=e.target.closest('button');if(e.target.id==='dlmenu'||(b&&!b.dataset.fmt)){g('dlmenu').style.display='none';return}if(b&&b.dataset.fmt){g('dlmenu').style.display='none';await exportMsg(b.dataset.fmt)}});
$('#hl').onclick=e=>{const sh=e.target.closest('[data-sh]');if(sh){partager(st.convs.find(c=>c.id==sh.dataset.sh));return}const d=e.target.closest('[data-del]');if(d){const gone=st.convs.find(c=>c.id==d.dataset.del);if(gone)IMG.supprimer(idsImages(gone));st.convs=st.convs.filter(c=>c.id!=d.dataset.del);if(st.cur==d.dataset.del)st.cur=null;save();rhist();return}const o=e.target.closest('[data-o]');if(o){pf=null;chip();st.cur=+o.dataset.o;nx.chargerConversation(paires(cur0()));save();render();view('chat');rehydrater(cur0())}};
$('#stock').onclick=async e=>{const del=e.target.closest('[data-svdel]');if(del){st.saved=(st.saved||[]).filter(s=>s.id!=del.dataset.svdel);S.s('saved',st.saved);rhist();toast('Supprimé');return}const cp=e.target.closest('[data-svcp]');if(cp){const s=(st.saved||[]).find(x=>x.id==cp.dataset.svcp);if(s)toast(await copy(s.c)?'Copié':'Copie impossible')}};
addEventListener('online',upd);addEventListener('offline',upd);
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(e=>L('sw_error',{msg:e.message})));
// ---------- Mise en page : on mesure l'en-tête et la barre de saisie réels (toutes tailles d'écran, clavier, pièce jointe) ----------
const racine=document.documentElement;
function mesures(){const bar=document.getElementById('bar'),hd=document.querySelector('header');if(bar&&bar.offsetHeight)racine.style.setProperty('--barh',Math.ceil(document.getElementById('app').getBoundingClientRect().bottom-bar.getBoundingClientRect().top)+'px');if(hd)racine.style.setProperty('--headh',Math.ceil(hd.getBoundingClientRect().bottom)+'px')}
try{const ro=new ResizeObserver(mesures);ro.observe(document.getElementById('bar'));ro.observe(document.querySelector('header'))}catch{}
mesures();addEventListener('resize',mesures);addEventListener('orientationchange',()=>setTimeout(mesures,250));addEventListener('pageshow',mesures);
function viewportDiag(tag){try{const sa=document.getElementById('sa'),r=x=>Math.round(x),ap=document.querySelector('#app').getBoundingClientRect(),bar=document.querySelector('#bar').getBoundingClientRect(),vv=window.visualViewport;JN.log('ecran',{tag,innerH:innerHeight,vvH:vv&&r(vv.height),appH:r(ap.height),safeBottom:sa?r(sa.getBoundingClientRect().height):null,standalone:isStandalone(),navStandalone:navigator.standalone})}catch{}}
// ---------- Premier lancement : consentement, rapport anonyme, Puter, installation ----------
const FR=$('#fr');
const frShow=h=>{FR.hidden=false;FR.innerHTML='<div class="frb">'+h+'</div>'};
function frEtape(){if(!FR)return;
  if(!S.g('fr_ok',false)){frShow('<h2>Bienvenue sur NEXUS AI</h2>'+ACCUEIL+'<label class="frchk"><input type="checkbox" id="fr-tel"><span><b>Facultatif :</b> j\'accepte l\'envoi quotidien d\'un <b>rapport technique anonyme</b> (erreurs, pannes, type d\'appareil) pour aider à corriger Nexus. Jamais le contenu de mes messages. Modifiable à tout moment dans les Réglages.</span></label><button class="b2 pri" data-a="frok">Accepter et continuer</button><p class="note">En continuant, tu confirmes avoir <b>15 ans ou plus</b> et accepter les <a href="#" data-a="frleg" data-p="cgu">conditions d\'utilisation</a> et la <a href="#" data-a="frleg" data-p="confidentialite">politique de confidentialité</a>.'+(LEGAL.contact?' Contact : <a href="mailto:'+esc(LEGAL.contact)+'">'+esc(LEGAL.contact)+'</a>':'')+'</p>');return}
  FR.hidden=true}
if(FR)FR.addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;e.preventDefault();const k=b.dataset.a;
 if(k==='frok'){const t=document.getElementById('fr-tel'),tel=!!(t&&t.checked);S.s('fr_ok',true);S.s('fr_t',Date.now());S.s('tel',tel);S.s('fr_puter',true);JN.log('consentement',{ok:true,version:V,telemetrie:tel});FR.hidden=true;render();pbadge();audDemarrer();if(tel)setTimeout(envoyerRapport,3000)}
 else if(k==='frleg'){const p=PAGES[b.dataset.p];FR.innerHTML='<div class="frb"><button class="b2" data-a="frback">← Retour</button><h2>'+p[0]+'</h2>'+p[1]()+'</div>'}
 else if(k==='frback')frEtape()
 else if(k==='frclose')FR.hidden=true
 else if(k==='instnow'){try{promptInstall.prompt();const r=await promptInstall.userChoice;JN.log('install_choix',{etat:r&&r.outcome});promptInstall=null;FR.hidden=true}catch{}}
 else if(k==='instoff'){S.s('inst_off',true);frEtape()}});
// L'écran d'accueil (information + consentement) s'affiche immédiatement, sans attendre la connexion aux IA.
frEtape();pret.then(()=>{pbadge();setTimeout(envoyerRapport,6000)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)envoyerRapport()});
nx.chargerConversation(paires(cur0()));render();rehydrater(cur0());upd();view('chat');viewportDiag('start');setTimeout(()=>viewportDiag('1s'),1000);addEventListener('resize',()=>viewportDiag('resize'));addEventListener('pageshow',()=>view('chat'));setTimeout(upd,1500);setInterval(()=>{upd();pbadge()},60000);
JN.instrumenter({version:V,standalone:isStandalone()});
L('start',{v:V});
