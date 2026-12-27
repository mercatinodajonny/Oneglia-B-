/* Golazo · Area giocatore e genitore (rifatta da zero, struttura presa da YouCoach, colori Golazo).
   Barra: Oggi · Calendario · Da fare · Io (o nome del figlio) · Golazo. Stessa ossatura dell'area Società. */
"use strict";
const GIO={vista:"oggi",ioTab:"menu",per:"tutta",calD:null,calM:"l"};
function gioAttiva(){return !!(typeof S!=="undefined"&&S.mode==="gioc"&&S.member&&!senzaPermessi())}
const gE=s=>esc(s==null?"":String(s)),gOggi=()=>new Date().toISOString().slice(0,10);
const gAdd=(d,n)=>{const x=new Date(d+"T12:00");x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};
const gDow=d=>new Date(d+"T12:00").getDay()||7;
const G_GG=["","lu","ma","me","gi","ve","sa","do"],G_GL=["","lunedì","martedì","mercoledì","giovedì","venerdì","sabato","domenica"],G_MESI=["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
const gIc=(p,sz)=>`<svg viewBox="0 0 24 24" width="${sz||22}" height="${sz||22}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const G_IC={sq:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.8 3-6 6-6s5.4 2.2 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2c2.6.2 4.5 2.2 5 5.8"/>',oggi:'<path d="M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',fare:'<circle cx="6" cy="7" r="2.2"/><path d="M5 7l.8.8 1.4-1.6M11 7h9M11 16h9"/><circle cx="6" cy="16" r="2.2"/>',io:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  luogo:'<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',ora:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',ok:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',palla:'<circle cx="12" cy="12" r="9"/><path d="M12 7.5l4 2.9-1.5 4.6h-5L8 10.4z"/>',
  ass:'<path d="M7 4c1.5 2 1.5 5 0 7M12 3c2 3 2 7 0 10M17 4c1.5 2 1.5 5 0 7"/><path d="M5 17h14"/>',inf:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5h8v2M12 10v7M8.5 13.5h7"/>'};
function gioMe(){return S.players.find(p=>p.id===getMe())||null}
function gioGen(){return S.member&&S.member.ruolo==="genitore"}
function gioNomeBreve(){const p=gioMe();return p?(p.nome||p.cognome||"Io"):"Io"}
// figli del genitore (un accesso per figlio): pillole in cima
function gioFigli(){if(!gioGen())return [];return (S.access||[]).filter(a=>a.ruolo==="genitore").map(a=>{const p=a.team_id===S.team&&S.players.find(x=>x.id===a.pid);return {a,nome:p?(p.nome||fullName(p)):(a.nome||a.team||"Figlio"),on:accKey(a)===S.accKey}})}
function gioFiglio(k){const a=(S.access||[]).find(x=>accKey(x)===k);if(!a||k===S.accKey)return;try{localStorage.setItem("og_acc",k);localStorage.setItem("og_club",a.club_id);if(a.team_id)localStorage.setItem("og_team",a.team_id);sessionStorage.setItem("fc_app","1")}catch(e){}toast("Apro l'area di "+(a.nome||"tuo figlio")+"…");location.reload()}
function gioPillFigli(){const F=gioFigli();if(F.length<2)return "";return `<div class="gfig">${F.map(f=>`<button class="${f.on?"on":""}" onclick="gioFiglio('${gE(accKey(f.a))}')">${gE(f.nome)}</button>`).join("")}</div>`}
// impegni: partite e allenamenti della squadra (allenamenti anche dagli orari fissi dei campi)
function gioEventi(){const out=[];S.matches.forEach(m=>{if(m.data)out.push({k:"m",id:m.id,avv:m.avversario||"",casa:m.casa!==false,data:m.data,ora:m.ora||"",titolo:"vs "+(m.avversario||"")+(m.casa===false?" (trasferta)":m.casa?" (casa)":""),luogo:m.luogo||m.campo||"",ritrovo:[m.ritrovoOra,m.ritrovo].filter(Boolean).join(" · "),note:m.note||m.noteConv||"",x:m})});
  S.trainings.forEach(t=>{if(t.data)out.push({k:"t",id:t.id,data:t.data,ora:t.ora||"",fine:t.fine||"",titolo:"Allenamento",luogo:t.luogo||"",note:t.note||"",x:t})});
  const db=typeof SOC!=="undefined"&&SOC.carico==="ok"&&SOC.db;if(db&&db.regole){const giaT=new Set(out.filter(e=>e.k==="t").map(e=>e.data)),oggi=gOggi();
    for(let i=-30;i<120;i++){const d=gAdd(oggi,i);if(giaT.has(d))continue;socOccupazioni(d).filter(o=>(o.k==="r"||o.k==="e")&&o.team_id===S.team).forEach(o=>out.push({k:"r",id:o.id+d,data:d,ora:sHHMM(o.ini),fine:sHHMM(o.fin),titolo:o.r&&o.r.tipo==="amichevole"?"Amichevole":"Allenamento",luogo:((db.campi.find(c=>c.id===o.campo_id)||{}).nome||"")+(o.meta?" · metà "+o.meta:""),spostato:o.spostato,note:""}))}}
  return out.sort((a,b)=>(a.data+(a.ora||"")).localeCompare(b.data+(b.ora||"")))}
function gioRisp(e){const pid=getMe();if(!pid||e.k==="r")return null;return dispMap(e.k,e.id)[pid]||""}
function gioPuoRisp(e){if(e.k==="r"||!getMe())return false;if(e.k==="m"){const m=e.x;return !!(m.convPubblici&&(m.convocati||[]).includes(getMe()))||!m.convPubblici}return true}
function gioBtnRisp(e){const pid=getMe(),v=gioRisp(e);if(!gioPuoRisp(e))return "";const nome=gioGen()?gioNomeBreve():"";
  if(v&&!GIO.cambia)return `<div class="grisp ok ${v==="no"?"no":""}"><span>${v==="si"?gIc(G_IC.ok,18)+(nome?nome+" c'è":"Hai risposto: ci sei"):"✕ "+(nome?nome+" non c'è":"Hai risposto: non ci sei")}</span><button class="glink" onclick="GIO.cambia=1;gioRender()">Cambia</button></div>`;
  return `<div class="grisp">${dvBtn("si",v==="si",`${e.k}|${e.id}|${pid}|si`,"Ci sono")}${dvBtn("no",v==="no",`${e.k}|${e.id}|${pid}|no`,"Non ci sono")}</div>`}
const gioMaps=l=>`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(l)}`;
// stemma dell'avversario, se lo abbiamo (loghi del gestionale o della parte pubblica)
function gioLogo(n,px){if(!n)return"";let l="";try{l=logoFor(n)||(window.pubLogo?pubLogo(n):"")}catch(e){}return l?`<img class="glogo" src="${l}" alt="" width="${px}" height="${px}" style="width:${px}px;height:${px}px">`:""}
// prossima partita: noi e loro con gli stemmi, VS al centro, sotto giorno e ora (chi gioca in casa sta a sinistra)
function gioSquadra(n,l){return `<div class="gsq">${l||`<span class="gsqi">${gE(String(n||"?").trim().slice(0,1).toUpperCase())}</span>`}<b>${gE(n||"Avversario")}</b></div>`}
function gioNostro(px){try{const u=clubStemma();return u?`<img class="glogo" src="${u}" alt="" width="${px}" height="${px}" style="width:${px}px;height:${px}px">`:""}catch(x){return""}}
function gioMini(e){if(e.k!=="m")return"";const n=gioNostro(22),l=gioLogo(e.avv,22)||`<span class="gmi">${gE(String(e.avv||"?").slice(0,1).toUpperCase())}</span>`,[h,a]=e.casa?[n,l]:[l,n];return n?`<span class="gmini">${h}<i>vs</i>${a}</span>`:l}
function gioDue(e){let nos="";try{nos=gzTeamName()||""}catch(x){}if(!nos||/^(under|allievi|giovanissimi|juniores|esordienti|pulcini|primi calci|prima squadra|femminile)/i.test(nos)){const cn=S.clubName||((S.access||[]).find(x=>x.club)||{}).club||"";if(cn)nos=cn}
  const A=gioSquadra(nos,gioNostro(56)),B=gioSquadra(e.avv,gioLogo(e.avv,56));return e.casa?[A,B]:[B,A]}
function gioSfida(e){const [h,a]=gioDue(e);
  return `<div class="gsfida">${h}<span class="gvsx">VS</span>${a}</div><p class="gora">${gE(gioQuando(e.data))}${e.ora?" · "+gE(e.ora):""}</p><p class="gcasa">${e.casa?"In casa":"In trasferta"}</p>`}
function gioBreve(d){const n=daysTo(d);return n===0?"Oggi":n===1?"Domani":G_GL[gDow(d)].slice(0,3)+" "+fmtD(d).replace(/ \d{4}$/,"")}
function gioQuando(d){const n=daysTo(d);return n===0?"Oggi":n===1?"Domani":G_GL[gDow(d)][0].toUpperCase()+G_GL[gDow(d)].slice(1)+" "+fmtD(d)}
// ---------- dati della società (documenti, consensi, ricevute, IBAN) del solo proprio figlio
function gioDati(){const pid=getMe();if(!pid||!SB)return null;const k=S.accKey+"|"+pid;if(GIO.mt&&GIO.mt.k===k)return GIO.mt;if(GIO.mtL===k)return null;GIO.mtL=k;
  (async()=>{const out={k,t:null,docs:[],cons:[],inc:[],club:null};try{const p=gioMe()||{};let r=await SB.from("tesserati").select("*").eq("legacy_pid",pid);let t=(r.data||[])[0];
    if(!t){r=await SB.from("tesserati").select("*");const L=r.data||[];t=L.find(x=>tkey((x.nome||"")+(x.cognome||""))===tkey((p.nome||"")+(p.cognome||"")))||(L.length===1?L[0]:null)}out.t=t||null;
    const cl=await SB.from("clubs").select("id,nome,stemma,iban,email,telefono,sede,sede_legale,codice_fiscale,colori").eq("id",S.club).maybeSingle();out.club=cl.data||null;
    if(t){const [d,c,i]=await Promise.all([SB.from("documenti").select("*").eq("tesserato_id",t.id),SB.from("consensi").select("*").eq("tesserato_id",t.id),SB.from("incassi").select("*").eq("tesserato_id",t.id).order("data",{ascending:false})]);
      out.docs=d.data||[];out.cons=c.data||[];out.inc=(i.data||[]).filter(x=>!x.stornato)}}catch(e){}GIO.mt=out;GIO.mtL=null;if(gioAttiva())gioRender()})();return null}
const G_DOC=[["identita","Documento d'identità"],["tesseramento","Modulo di tesseramento"]],G_CONS=[["privacy","Consenso privacy"],["foto","Consenso foto e video"],["uscite","Consenso uscite e trasporto"]];
// tutte le cose da fare, con stato e azione
function gioDaFare(){const pid=getMe(),p=gioMe(),L=[],oggi=gOggi();if(!p)return L;
  gioEventi().filter(e=>e.data>=oggi&&daysTo(e.data)<=14&&gioPuoRisp(e)&&!gioRisp(e)).slice(0,4).forEach(e=>L.push({t:"risp",e,txt:(e.k==="m"?"Partita "+gioQuando(e.data).toLowerCase():"Allenamento "+gioQuando(e.data).toLowerCase())+(e.ora?" alle "+e.ora:"")+": "+(gioGen()?gioNomeBreve()+" c'è?":"ci sei?"),tit:e.titolo,sub:gioBreve(e.data)+(e.ora?", "+e.ora:"")}));
  const cs=certSem(p);if(cs.k!=="g")L.push({t:"cert",txt:p.certScad?(cs.k==="r"?"Certificato medico scaduto il "+fmtD(p.certScad):"Certificato medico: scade il "+fmtD(p.certScad)):"Carica il certificato medico",k:cs.k});
  mioDov(pid).filter(c=>!c.pagato).forEach(c=>L.push({t:"quota",c,txt:(c.desc||(c.tipo==="multa"?"Multa":"Quota"))+": "+euro(+c.importo||0)+(c.scad?" entro il "+fmtD(c.scad):""),k:c.scad&&c.scad<oggi?"r":"y"}));
  const m=GIO.mt;if(m&&m.t){G_DOC.forEach(([k,l])=>{if(!m.docs.some(d=>d.tipo===k&&d.stato!=="mancante"))L.push({t:"doc",tipo:k,txt:"Carica: "+l})});G_CONS.forEach(([k,l])=>{if(!m.cons.some(c=>c.tipo===k))L.push({t:"cons",tipo:k,l,txt:"Da firmare: "+l})})}
  return L}
// ---------- testata e barra
function gioTesta(t){return (GIO.vista!=="oggi"?`<button class="gback" onclick="gioVai('oggi')">${gIc('<path d="M15 6l-6 6 6 6"/>',20)} Indietro</button>`:"")+`<div class="gh">${clubStemma()?`<img src="${clubStemma()}" alt="" class="gstem">`:""}<h1>${gE(t)}</h1></div>`}
function gioMenu(){const nav=$("#nav");if(!nav)return;nav.style.display="";const n=gioDaFare().length,io=gioGen()?gioNomeBreve():"Io";const k=["gio",GIO.vista,n,io].join(":");if(nav.dataset.m===k)return;nav.dataset.m=k;
  const b=(v,l,ic,badge)=>`<a href="#gio-${v}" data-v="${v}" class="${GIO.vista===v?"on":""}" ${GIO.vista===v?'aria-current="page"':""} onclick="event.preventDefault();gioVai('${v}')">${gIc(ic,24)}${badge?`<em class="gbadge">${badge>9?"9+":badge}</em>`:""}<span>${gE(l)}</span></a>`;
  const P=(v,l,ic)=>`<a href="#" onclick="event.preventDefault();toGolazo();pubGo('${v}')">${gIc(ic,24)}<span>${l}</span></a>`;
  nav.innerHTML=P("partite","Home",'<path d="M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>')+P("live","Live",'<circle cx="12" cy="12" r="2"/><path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8"/>')+P("notizie","Notizie",'<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8 9h8M8 13h8M8 17h5"/>')+P("cerca","Cerca",'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>')+`<a href="#gio-oggi" class="on" aria-current="page" onclick="event.preventDefault();gioVai('oggi')">${gIc('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',24)}${n?`<em class="gbadge">${n>9?"9+":n}</em>`:""}<span>Account</span></a>`}
function gioCartelle(){const n=gioDaFare().length,ch=`<span class="gmch">${gIc('<path d="M9 6l6 6-6 6"/>',18)}</span>`;
  const r=(v,l,ic,b)=>`<button class="gmrow" onclick="gioVai('${v}')"><span class="gsi">${gIc(ic,22)}</span><b>${l}</b>${b?`<em class="gmb">${b>9?"9+":b}</em>`:""}${ch}</button>`;
  return `<div class="gmenu">${r("cal","Calendario",G_IC.cal)+r("fare","Da fare",G_IC.fare,n)+r("sq",gioGen()?"La squadra":"La mia squadra",G_IC.sq)+r("io",gioGen()?gioNomeBreve():"Il mio profilo",G_IC.io)}</div>`}
function gioVai(v){GIO.vista=v;GIO.cambia=0;location.replace("#gio-"+v)}
function gioRoute(){const h=location.hash.slice(1);try{if(sessionStorage.getItem("gz_dash")){sessionStorage.removeItem("gz_dash");history.replaceState(null,"","#gio-oggi")}}catch(e){}if(!h.startsWith("gio-")){history.replaceState(null,"","#gio-"+(GIO.vista||"oggi"))}const v=(location.hash.slice(5)||"oggi");GIO.vista=["oggi","cal","fare","sq","io"].includes(v)?v:"oggi";gioRender();window.scrollTo(0,0)}
function gioRender(){if(!gioAttiva())return;document.body.classList.add("gio-on");if(!PUB.loghi&&!GIO._lg&&window.pubLoad){GIO._lg=1;pubLoad().then(()=>{if(gioAttiva())gioRender()}).catch(()=>{})}document.body.classList.remove("soc-on");
  if(typeof SOC!=="undefined"&&!SOC.carico&&S.club&&S.club!=="demo"){SOC.carico=true;(async()=>{SOC.carico=false;try{await socCarica(true)}catch(e){}if(gioAttiva())gioRender()})()}
  gioDati();gioMenu();const app=$("#app"),fab=$("#fab");if(fab)fab.hidden=true;
  if(!S.loaded.players||!S.loaded.matches){app.innerHTML=`<div class="gv">${gioTesta("Oggi")}<div class="gskel"></div><div class="gskel"></div></div>`;return}
  const p=gioMe();let body;
  if(!p)body=gioTesta("Oggi")+`<div class="gcard"><b>Il tuo account non è ancora collegato a un giocatore</b><p class="gsub">Chiedi alla società di inserire la tua email nella scheda del giocatore.</p></div>`;
  else{try{body=({oggi:gioOggi,cal:gioCal,fare:gioFare,sq:gioSq,io:gioIo})[GIO.vista]()}catch(e){console.error(e);body=gioTesta("Oggi")+`<div class="gcard"><b>Qualcosa non ha funzionato</b><p class="gsub">${gE(e.message)}</p></div>`}}
  app.innerHTML=`<div class="gv">${body}</div>`;bindDisp(()=>{GIO.cambia=0;gioRender()},app);GIO.cambia=0}
// ---------- Oggi
function gioOggi(){const p=gioMe(),oggi=gOggi(),E=gioEventi().filter(e=>e.data>=oggi),e=E[0],F=gioDaFare(),news=(S.news||[]).filter(n=>!n.fino||daysTo(n.fino)>=0).sort((a,b)=>String(b.creato||"").localeCompare(String(a.creato||"")));
  const lp=lastPlayed(),cl=((S.info.classifica||{}).righe||[]).find(r=>r.me);
  const prox=e?`<div class="gcard gnext ${e.k==="m"?"m":"t"}" onclick="gioDettaglio('${gE(e.k)}','${gE(e.id)}')"><span class="gk">${e.k==="m"?"Prossima partita":"Prossimo impegno"}</span>${e.k==="m"?gioSfida(e):`<h2>${gE(e.titolo)}</h2><p class="grow">${gIc(G_IC.ora,18)}<span>${gE(gioQuando(e.data))}${e.ora?" · "+gE(e.ora)+(e.fine?"–"+gE(e.fine):""):""}</span></p>`}${e.luogo?`<p class="grow">${gIc(G_IC.luogo,18)}<span>${gE(e.luogo)}</span><a class="glink" href="${gioMaps(e.luogo)}" target="_blank" rel="noopener" onclick="event.stopPropagation()">Portami lì</a></p>`:""}
    ${e.ritrovo?`<p class="grow">${gIc(G_IC.ok,18)}<span>Ritrovo: ${gE(e.ritrovo)}</span></p>`:""}<div onclick="event.stopPropagation()">${gioBtnRisp(e)}</div></div>`:`<div class="gcard"><b>Nessun impegno in programma</b><p class="gsub">Quando il mister fissa una partita o un allenamento lo vedi qui.</p></div>`;
  const F2=e?F.filter(x=>!(x.t==="risp"&&x.e&&x.e.k===e.k&&x.e.id===e.id)):F;
  const fare=F2.length?`<h3 class="gh3">Cose da fare <button class="glink" onclick="gioVai('fare')">Vedi tutte</button></h3><div class="glist">${F2.slice(0,3).map(gioRigaFare).join("")}</div>`:`<div class="gok">${gIc(G_IC.ok,20)}<span>Tutto in regola</span></div>`;
  const com0=gioComTop(news);
  const com=news.length&&!com0?`<button class="gcomall" onclick="gioComTutte()">${gIc(G_IC.megafono||'<path d="M4 10v4h3l6 4V6L7 10z"/><path d="M16.5 9a4 4 0 0 1 0 6"/>',18)}<span>Comunicazioni</span><small>${news.length}</small><span class="gcomch">›</span></button>`:"";
  const ris=lp?(()=>{const hs=lp.casa?lp.golFatti:lp.golSubiti,as=lp.casa?lp.golSubiti:lp.golFatti,r=+lp.golFatti>+lp.golSubiti?"Vittoria":+lp.golFatti<+lp.golSubiti?"Sconfitta":"Pareggio";
    return `<h3 class="gh3">Ultimo risultato</h3><div class="gcard grisul2"><div class="gsfida">${(()=>{const [h,w]=gioDue({casa:lp.casa!==false,avv:lp.avversario});return h+`<span class="gvsx gris">${hs}–${as}</span>`+w})()}</div><p class="gcasa">${gE(fmtD(lp.data,1))} · ${r}${cl?` · ${cl.pos}° in classifica`:""}</p></div>`})():"";
  const tn=(typeof S.team==="object"&&S.team&&(S.team.nome||S.team.name))||"",ch=`<span class="gmch">${gIc('<path d="M9 6l6 6-6 6"/>',18)}</span>`,nF=F.length;
  const r=(fn,l,ic,b,sub)=>`<button class="gmrow" onclick="${fn}"><span class="gsi">${gIc(ic,22)}</span><b>${l}${sub?`<small>${sub}</small>`:""}</b>${b?`<em class="gmb">${b>9?"9+":b}</em>`:""}${ch}</button>`;
  const io=k=>`GIO.ioTab='${k}';gioVai('io')`;
  const card=`<button class="gme" onclick="GIO.ioTab='me';gioVai('io')" aria-label="Apri il mio profilo e le statistiche"><div class="gfoto">${avatar(p)}</div><div class="gme-t"><h2>${gE([p.nome,p.cognome].filter(Boolean).join(" "))}</h2><p>${gioGen()?"Genitore":"Giocatore"} · ${gE(clubNome())}</p><small>Statistiche, foto e dati personali</small></div><span class="gmch">${gIc('<path d="M9 6l6 6-6 6"/>',18)}</span></button>`;
  const pr=e?`${gE(e.titolo)} · ${gE(e.data===oggi?"oggi":e.data===gAdd(oggi,1)?"domani":fmtD(e.data))}${e.ora?" "+gE(e.ora):""}`:"Nessun impegno in programma";
  return `<div class="gh"><h1>Account</h1></div>`+gioPillFigli()+card+com0
   +`<div class="gmenu">${r("gioVai('cal')","Allenamenti e partite",G_IC.cal,0,pr)+r("gioVai('fare')","Da fare",G_IC.fare,nF)+r("gioVai('sq')",gioGen()?"La squadra":"La mia squadra",G_IC.sq,0,gE(tn||""))+r(io("vid"),"Video",'<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10l5-3v10l-5-3"/>')}</div>
    <div class="gmenu">${r(io("pro"),"Dati e documenti",G_IC.io)}<button class="gmrow" onclick="gzAcctApri(this)"><span class="gsi">${gIc('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',22)}</span><b>Impostazioni account<small>Notifiche, esci</small></b><span class="gmch">${gIc('<path d="M9 6l6 6-6 6"/>',18)}</span></button></div><div id="gzmodi"></div>`+(setTimeout(()=>gzModi("gzmodi"),0),"")}
function gioRigaFare(x){const az=x.t==="risp"?`<div class="gtondi">${dvBtn("si",false,`${x.e.k}|${x.e.id}|${getMe()}|si`,"Ci sono")}${dvBtn("no",false,`${x.e.k}|${x.e.id}|${getMe()}|no`,"Non ci sono")}</div>`
   :x.t==="doc"?`<label class="gpill">Carica<input type="file" accept="image/*,application/pdf" capture="environment" hidden onchange="gioCarica('${x.tipo}',this.files[0])"></label>`
   :x.t==="cons"&&!gioGen()&&gioMinore()?`<span class="gk" style="margin:0">La firma un genitore</span>`
   :x.t==="cons"?`<button class="gpill" onclick="gioFirma('${x.tipo}','${gE(x.l)}')">Firma</button>`
   :x.t==="cert"?`<label class="gpill">Carica<input type="file" accept="image/*,application/pdf" capture="environment" hidden onchange="gioCarica('certificato',this.files[0])"></label>`
   :`<button class="gpill" onclick="gioVai('fare')">Come pagare</button>`;
  const t=x.t==="risp"?x.tit:x.txt;
  return `<div class="grig"><span class="gdot ${x.k||"y"}"></span><div><b class="gbl">${x.t==="risp"?gioMini(x.e):""}${gE(t)}</b>${x.t==="risp"?`<small>${gE(x.sub)} · ${gioGen()?gE(gioNomeBreve())+" c'è?":"ci sei?"}</small>`:""}</div>${az}</div>`}
// ---------- dettaglio impegno
function gioDettaglio(k,id){const e=gioEventi().find(x=>x.k===k&&x.id===id);if(!e)return;
  openSheet(`${e.k==="m"?`<div class="gsheet">${gioSfida(e)}</div>`:`<h2>${gE(e.titolo)}</h2><p class="muted">${gE(gioQuando(e.data))}${e.ora?" · "+gE(e.ora)+(e.fine?"–"+gE(e.fine):""):""}</p>`}${e.spostato?`<p class="tag a">Spostato</p>`:""}
   <div class="list" style="margin:12px 0">${e.luogo?`<div class="li"><div class="nm"><b>Campo</b><span>${gE(e.luogo)}</span></div><a class="btn sm" href="${gioMaps(e.luogo)}" target="_blank" rel="noopener">Portami lì</a></div>`:""}${e.ritrovo?`<div class="li"><div class="nm"><b>Ritrovo</b><span>${gE(e.ritrovo)}</span></div></div>`:""}${e.note?`<div class="li"><div class="nm"><b>Note del mister</b><span>${gE(e.note)}</span></div></div>`:""}</div>
   ${gioPuoRisp(e)?`<div class="grisp" id="gdr">${dvBtn("si",gioRisp(e)==="si",`${e.k}|${e.id}|${getMe()}|si`,"Ci sono")}${dvBtn("no",gioRisp(e)==="no",`${e.k}|${e.id}|${getMe()}|no`,"Non ci sono")}</div>`:e.k==="r"?`<p class="muted small">Allenamento fisso della squadra.</p>`:`<p class="muted small">Non sei tra i convocati.</p>`}
   <div class="actions"><button class="btn" onclick="closeSheet()">Chiudi</button></div>`);bindDisp(()=>{closeSheet();gioRender()},$("#sheet"))}
// ---------- Calendario
function gioEvRow(e){const r=gioRisp(e);return `<button class="gev ${e.k==="m"?"m":"t"}" onclick="gioDettaglio('${gE(e.k)}','${gE(e.id)}')"><span class="gt"><b>${gE(e.ora||"–")}</b>${e.fine?`<small>${gE(e.fine)}</small>`:""}</span><span class="gx"><b>${gioMini(e)}${gE(e.titolo)}</b><small>${gE([e.k==="m"?"Partita":"Allenamento",e.luogo].filter(Boolean).join(" · "))}${e.spostato?" · spostato":""}</small></span>${r?`<em class="${r==="si"?"ok":"no"}">${r==="si"?"Ci sei":"Non ci sei"}</em>`:gioPuoRisp(e)?`<em>Rispondi</em>`:""}</button>`}
function gioCalSeg(M){return `<div class="gsm gsm3">${[["l","Prossimi"],["s","Settimana"],["m","Mese"]].map(([k,l])=>`<button class="${M===k?"on":""}" onclick="GIO.calM='${k}';GIO.calD=null;gioRender()">${l}</button>`).join("")}</div>`}
function gioCal(){if(GIO.calM==="l"){const oggi=gOggi(),E=gioEventi().filter(e=>e.data>=oggi&&e.data<=gAdd(oggi,30)).sort((a,b)=>(a.data+(a.ora||"")).localeCompare(b.data+(b.ora||"")));const gg=[...new Set(E.map(e=>e.data))];
  return gioTesta("Calendario")+gioCalSeg("l")+(gg.length?gg.map(g=>{const x=new Date(g+"T12:00");return `<div class="gagd"><div class="gagn"><b>${x.getDate()}</b><span>${gE(G_GG[gDow(g)])}</span></div><div class="gagl"><p>${g===oggi?"Oggi":g===gAdd(oggi,1)?"Domani":gE(G_GL[gDow(g)].replace(/^./,c=>c.toUpperCase()))} · ${gE(x.toLocaleDateString("it-IT",{day:"numeric",month:"long"}))}</p><div class="glist">${E.filter(e=>e.data===g).map(gioEvRow).join("")}</div></div></div>`}).join(""):`<div class="gvuoto">Nessun impegno nei prossimi 30 giorni.</div>`)}
const oggi=gOggi(),d=GIO.calD||oggi,lun=gAdd(d,1-gDow(d)),E=gioEventi(),giorno=g=>E.filter(e=>e.data===g),M=GIO.calM;
  const tipo=g=>{const L=giorno(g);return [L.some(e=>e.k!=="m")?"t":"",L.some(e=>e.k==="m")?"m":""].filter(Boolean)};
  const dots=g=>`<i class="gdots">${tipo(g).map(t=>`<b class="${t}"></b>`).join("")}</i>`;
  let griglia;if(M==="m"){const x=new Date(d+"T12:00"),p1=new Date(x.getFullYear(),x.getMonth(),1,12),pr=gAdd(p1.toISOString().slice(0,10),1-(p1.getDay()||7));
    griglia=`<p class="gmese">${G_MESI[x.getMonth()]} ${x.getFullYear()}</p><div class="gmg">${[1,2,3,4,5,6,7].map(i=>`<span>${G_GG[i]}</span>`).join("")}${Array.from({length:42},(_,i)=>{const g=gAdd(pr,i),f=new Date(g+"T12:00").getMonth()!==x.getMonth();return `<button class="${f?"fuori":""} ${g===d?"sel":""} ${g===oggi?"oggi":""}" onclick="GIO.calD='${g}';gioRender()"><b>${+g.slice(8)}</b>${dots(g)}</button>`}).join("")}</div>`}
  else griglia=`<div class="gweek">${[0,1,2,3,4,5,6].map(i=>{const g=gAdd(lun,i);return `<button class="${g===d?"sel":""} ${g===oggi?"oggi":""}" onclick="GIO.calD='${g}';gioRender()"><span>${G_GG[i+1]}</span><b>${+g.slice(8)}</b>${dots(g)}</button>`}).join("")}</div>`;
  const qs=gAdd(oggi,1-gDow(oggi))===lun,L=giorno(d);
  return gioTesta("Calendario")+gioCalSeg(M)+`<div class="gcalbar"><button class="gar" aria-label="Indietro" onclick="GIO.calD=${M==="m"?`gMese('${d}',-1)`:`gAdd('${d}',-7)`};gioRender()">‹</button><button class="gqs ${qs?"on":""}" onclick="GIO.calD=null;gioRender()">${M==="m"?"Questo mese":"Questa settimana"}</button><button class="gar" aria-label="Avanti" onclick="GIO.calD=${M==="m"?`gMese('${d}',1)`:`gAdd('${d}',7)`};gioRender()">›</button></div>
   ${griglia}<p class="gday"><b>${d===oggi?"Oggi, ":""}</b>${gE(G_GL[gDow(d)])} ${gE(fmtD(d))}</p>
   ${L.length?`<div class="glist">${L.map(e=>{const r=gioRisp(e);return `<button class="gev ${e.k==="m"?"m":"t"}" onclick="gioDettaglio('${gE(e.k)}','${gE(e.id)}')"><span class="gt"><b>${gE(e.ora||"–")}</b>${e.fine?`<small>${gE(e.fine)}</small>`:""}</span><span class="gx"><b>${gioMini(e)}${gE(e.titolo)}</b><small>${gE([e.k==="m"?"Partita":"Allenamento",e.luogo].filter(Boolean).join(" · "))}${e.spostato?" · spostato":""}</small></span>${r?`<em class="${r==="si"?"ok":"no"}">${r==="si"?"Ci sei":"Non ci sei"}</em>`:gioPuoRisp(e)?`<em>Rispondi</em>`:""}</button>`}).join("")}</div>`:`<div class="gvuoto">Nessun impegno in questo giorno.</div>`}
   <div class="gleg"><span><b class="t"></b>Allenamento</span><span><b class="m"></b>Partita</span></div>`}
// ---------- Da fare
function gioFare(){const L=gioDaFare(),m=GIO.mt,club=(m&&m.club)||{},p=gioMe(),pid=getMe();
  const risp=L.filter(x=>x.t==="risp"),doc=L.filter(x=>["doc","cons","cert"].includes(x.t)),quote=mioDov(pid);
  const pag=quote.filter(c=>c.pagato),dov=quote.filter(c=>!c.pagato);
  return gioTesta("Da fare")+gioPillFigli()+(L.length?"":`<div class="gok big">${gIc(G_IC.ok,24)}<span>Tutto in regola</span></div>`)
   +(risp.length?`<h3 class="gh3">Risposte da dare</h3><div class="glist">${risp.map(gioRigaFare).join("")}</div>`:"")
   +`<h3 class="gh3">Documenti</h3><div class="glist">${[["cert","Certificato medico",p&&p.certScad?(certSem(p).k==="g"?"Valido fino al "+fmtD(p.certScad):certSem(p).t+" · "+fmtD(p.certScad)):"Da caricare"],...G_DOC.map(([k,l])=>[k,l]),...G_CONS.map(([k,l])=>["c:"+k,l])].map(([k,l,st])=>{const x=doc.find(y=>(y.t==="cert"&&k==="cert")||(y.t==="doc"&&y.tipo===k)||(y.t==="cons"&&"c:"+y.tipo===k));
      const fatto=!x,stato=st||(k.startsWith("c:")?(fatto?"Firmato":"Da firmare"+(gioGen()?" dal genitore":"")):(fatto?"Caricato":"Da caricare"));
      return `<div class="grig"><span class="gdot ${fatto?"g":x.k||"y"}"></span><div><b>${gE(l)}</b><small>${gE(stato)}</small></div>${x?gioRigaFare(x).match(/<(label|button) class="gpill"[\s\S]*<\/(label|button)>|<span class="gk"[^>]*>[^<]*<\/span>/)[0]:`<span class="gfatto">${gIc(G_IC.ok,18)}</span>`}</div>`}).join("")}</div>${m&&!m.t?`<p class="gsub">I documenti si caricano quando la società ti inserisce nel nuovo archivio.</p>`:""}`
   +`<h3 class="gh3">Quote</h3><div class="glist">${quote.length?[...dov,...pag].map(c=>`<div class="grig"><span class="gdot ${c.pagato?"g":c.scad&&c.scad<gOggi()?"r":"y"}"></span><div><b>${gE(c.desc||(c.tipo==="multa"?"Multa":"Quota"))} · ${euro(+c.importo||0)}</b><small>${c.pagato?"Pagata"+(c.pagatoIl?" il "+gE(fmtD(c.pagatoIl)):""):c.scad?"Da pagare entro il "+gE(fmtD(c.scad)):"Da pagare"}</small></div></div>`).join(""):`<div class="grig"><span class="gdot g"></span><div><b>Nessuna quota richiesta</b></div></div>`}
     ${m&&m.inc.length?m.inc.map(x=>`<div class="grig"><span class="gdot g"></span><div><b>Pagamento ${gE(euro(+x.importo||0))}</b><small>${gE(fmtD(String(x.data||"").slice(0,10)))}${x.numero?" · ricevuta n. "+gE(x.numero):""}</small></div><button class="gpill" onclick="gioRicevuta('${gE(x.id)}')">Ricevuta</button></div>`).join(""):""}</div>
   ${dov.length?`<div class="gcard gpaga"><b>Come pagare</b><p class="gsub">Paga alla società di persona o con bonifico. Non c'è pagamento online.</p>${club.iban?`<div class="giban"><span>${gE(club.iban)}</span><button class="gpill" onclick="navigator.clipboard&&navigator.clipboard.writeText('${gE(club.iban)}');toast('IBAN copiato')">Copia</button></div><small class="gsub">Intestato a ${gE(club.nome||S.clubName||"")}</small>`:""}</div>`:""}`}
async function gioCarica(tipo,f){const m=GIO.mt;if(!f)return;if(!m||!m.t){toast("La società non ti ha ancora inserito nel nuovo archivio");return}if(f.size>15e6){toast("File troppo grande (massimo 15 MB)");return}toast("Carico il file…");
  try{const b=await socComprimi(f);const ext=b.type==="image/jpeg"?"jpg":(f.name.split(".").pop()||"bin");const path=`${m.t.club_id}/tesserati/${m.t.id}/${Date.now()}.${ext}`;
    const up=await SB.storage.from("documenti").upload(path,b,{contentType:b.type||f.type});if(up.error){toast("Non hai il permesso di caricare: chiedi alla società");return}
    const {data,error}=await SB.from("documenti").insert({club_id:m.t.club_id,tesserato_id:m.t.id,tipo,path,stato:"caricato"}).select().single();if(error){toast("Non salvato: chiedi alla società");return}
    m.docs.push(data);toast("Fatto: documento caricato");gioRender()}catch(e){toast("Non riuscito, riprova")}}
function gioMinore(){const t=GIO.mt&&GIO.mt.t;if(!t||!t.nascita)return true;const d=new Date(t.nascita+"T12:00");d.setFullYear(d.getFullYear()+18);return d>new Date()}
async function gioFirma(tipo,l){if(!gioGen()&&gioMinore()){toast("Per i minorenni firma un genitore");return}const m=GIO.mt;if(!m||!m.t){toast("La società non ti ha ancora inserito nel nuovo archivio");return}const chi=gzNome(),ora=new Date();
  if(!await sConferma(`${l}: ${gioGen()?"firmi come genitore di "+gioNomeBreve():"firmi"} (${chi}, ${ora.toLocaleDateString("it-IT")} ${ora.toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"})}). Confermi di averlo letto e di accettarlo?`,{ok:"Firmo",no:"Annulla"}))return;
  const {data,error}=await SB.from("consensi").insert({club_id:m.t.club_id,tesserato_id:m.t.id,tipo,firmato_da:(chi+" <"+gzEmail()+">").slice(0,200)}).select().single();if(error){toast("Non salvato, riprova");return}m.cons.push(data);toast("Fatto: firmato");gioRender()}
async function gioRicevuta(id){const m=GIO.mt;if(!m)return;const cl={...(m.club||{})};try{let r=await SB.rpc("firma_ricevuta",{i:id});if(r.error)r=await SB.from("clubs").select("firma,legale_cf").eq("id",S.club).maybeSingle();const d=Array.isArray(r.data)?r.data[0]:r.data;if(d){cl.firma=d.firma;if(d.legale_cf)cl.legale_cf=d.legale_cf}}catch(e){}const prima=SOC.db;SOC.db={incassi:m.inc,tesserati:[m.t],club:cl};try{await socRicevutaPDF(id)}finally{SOC.db=prima}}
// ---------- Io (o il nome del figlio)
function gioIo(){const p=gioMe(),pid=p.id,t=GIO.ioTab,per=GIO.per;const inP=d=>per==="tutta"||(d||"").slice(0,7)===per;
  const M=S.matches.filter(m=>isPlayed(m)&&inP(m.data)),T=S.trainings.filter(x=>x.presenze&&x.presenze[pid]&&inP(x.data));
  const mesi=[...new Set([...S.matches,...S.trainings].map(x=>(x.data||"").slice(0,7)).filter(Boolean))].sort().reverse();
  const perL=per==="tutta"?"Tutta la stagione":G_MESI[+per.slice(5)-1]+" "+per.slice(0,4);
  const testa=`<div class="gio-top">${(()=>{const a=avatar(p);return `<div class="gfoto">${a}</div>`})()}<h2>${gE([p.nome,p.cognome].filter(Boolean).join(" "))}</h2><small>${gE([p.numero?"n° "+p.numero:"",ROLE[p.ruolo]?ROLE[p.ruolo].l:""].filter(Boolean).join(" · "))}</small></div>`;
  const tabs=`<div class="gtabs">${[["stat","Statistiche"],["all","Allenamenti"],["par","Partite"],["vid","Video"],["me","Il mio profilo",G_IC.io],["pro","Profilo"]].map(([k,l])=>`<button class="${t===k?"on":""}" onclick="GIO.ioTab='${k}';gioRender()">${l}</button>`).join("")}</div>`;
  const perB=t!=="pro"&&t!=="vid"?`<button class="gs-per" onclick="gioPeriodo(this)">${gE(perL)} ${gIc('<path d="M6 9l6 6 6-6"/>',16)}</button>`:"";GIO._mesi=mesi;
  let c="";if(t==="vid")c=window.vaPerGiocatore?vaPerGiocatore(pid):"";else 
  if(t==="stat"){const gioc=M.filter(m=>Number((m.minuti||{})[pid])>0||(m.formazione&&(m.formazione.slots||[]).includes(pid))),tit=M.filter(m=>m.formazione&&(m.formazione.slots||[]).includes(pid)),min=M.reduce((a,m)=>a+Number((m.minuti||{})[pid]||0),0);
    const sum=k=>M.reduce((a,m)=>a+Number((m[k]||{})[pid]||0),0),inf=(S.infortuni||[]).filter(i=>i.pid===pid&&inP(i.inizio)).length,lp=M.filter(m=>gioc.includes(m)).sort((a,b)=>b.data.localeCompare(a.data))[0];
    c=`<div class="g3">${[[gioc.length,"Partite giocate"],[tit.length,"Da titolare"],[min,"Minuti giocati"]].map(([n,l])=>`<div><b>${n}</b><span>${l}</span></div>`).join("")}</div>
     <div class="glist">${[[G_IC.palla,"Gol",sum("marcatori")],[G_IC.ass,"Assist",sum("assist")],[G_IC.inf,"Infortuni",inf],[null,"Ammonizioni",sum("gialli"),"y"],[null,"Espulsioni",sum("rossi"),"r"]].map(([ic,l,n,col])=>`<div class="grig"><span class="gsi">${ic?gIc(ic,20):`<i class="gcart ${col}"></i>`}</span><div><b>${l}</b></div><strong>${n}</strong></div>`).join("")}</div>
     ${lp?`<h3 class="gh3">Ultima partita</h3>`+gioRigaPartita(lp,pid):""}`}
  else if(t==="all"){const cnt={P:0,G:0,A:0,X:0};T.forEach(x=>{const v=x.presenze[pid];cnt[v==="P"?"P":v==="G"?"G":v==="A"?"A":"X"]++});const tot=T.length;
    const seg=[["P","Presente","#0F7B3F"],["G","Assenza giustificata","#F2B705"],["A","Assente","#C8102E"],["X","Convocato con un'altra squadra","#5F6773"]].filter(s=>cnt[s[0]]);
    let off=0;const R=42,C=2*Math.PI*R;const arcs=seg.map(([k,,col])=>{const l=C*cnt[k]/tot;const s=`<circle r="${R}" cx="55" cy="55" fill="none" stroke="${col}" stroke-width="14" stroke-dasharray="${l} ${C-l}" stroke-dashoffset="${-off}" transform="rotate(-90 55 55)"/>`;off+=l;return s}).join("");
    const minuti=T.reduce((a,x)=>{if(x.ora&&x.fine){const [h1,m1]=x.ora.split(":"),[h2,m2]=x.fine.split(":");return a+Math.max(0,(+h2*60+ +m2)-(+h1*60+ +m1))}return a},0);
    const perMese={};T.slice().sort((a,b)=>b.data.localeCompare(a.data)).forEach(x=>{(perMese[x.data.slice(0,7)]=perMese[x.data.slice(0,7)]||[]).push(x)});
    c=tot?`<div class="gcard gdon"><div class="gleg2">${seg.map(([k,l,col])=>`<div><i style="background:${col}"></i><span><b>${l}</b><small>${Math.round(cnt[k]/tot*100)}% · ${cnt[k]}</small></span></div>`).join("")}</div><svg viewBox="0 0 110 110" width="130" height="130" role="img" aria-label="Presenze: ${cnt.P} su ${tot}"><circle r="${R}" cx="55" cy="55" fill="none" stroke="#EEEEF0" stroke-width="14"/>${arcs}<text x="55" y="50" text-anchor="middle" font-size="9" fill="#5F6773">Allenamenti</text><text x="55" y="68" text-anchor="middle" font-size="20" font-weight="700" fill="#14181F">${tot}</text></svg></div>
     <h3 class="gh3">Allenamenti ${minuti?`<small>${minuti} minuti di allenamento</small>`:""}</h3>${Object.entries(perMese).map(([k,L])=>`<p class="gmesel">${G_MESI[+k.slice(5)-1][0].toUpperCase()+G_MESI[+k.slice(5)-1].slice(1)}</p>${L.map(x=>{const v=x.presenze[pid];return `<div class="gev ${v==="P"?"t":v==="G"?"y":v==="A"?"m":"x"}"><b>Allenamento del ${gE(fmtD(x.data))}</b><span>${gIc(G_IC.ora,16)}${gE(x.ora||"")}${x.fine?" – "+gE(x.fine):""} · ${v==="P"?"Presente":v==="G"?"Assenza giustificata":v==="A"?"Assente":"Con un'altra squadra"}</span></div>`}).join("")}`).join("")}`
     :`<div class="gvuoto">Ancora nessun appello fatto ${per==="tutta"?"in questa stagione":"in questo mese"}.</div>`}
  else if(t==="par"){const L=M.filter(m=>(m.convocati||[]).includes(pid)||Number((m.minuti||{})[pid])>0).sort((a,b)=>b.data.localeCompare(a.data));c=L.length?L.map(m=>gioRigaPartita(m,pid)).join(""):`<div class="gvuoto">Nessuna partita giocata ${per==="tutta"?"in questa stagione":"in questo mese"}.</div>`}
  else{const tz=(GIO.mt||{}).t||{},nasc=tz.nascita||p.nascita||p.dataNascita,naz=tz.cittadinanza||p.nazionalita||"",naz1=/^ital/i.test(naz)?"🇮🇹 "+naz:naz;
    const r=(l,v)=>`<div class="gpr"><small>${l}</small><b>${v?gE(v):"—"}</b></div>`;
    c=`<h3 class="gh3">Dettagli</h3><div class="gcard gprof">${r("Data di nascita",nasc?fmtD(nasc):"")}${r("Luogo di nascita",tz.luogo_nascita||p.luogoNascita)}${r("Nazionalità",naz1)}${r("Sesso",tz.sesso||p.sesso)}${r("Piede",p.piede)}</div>
     <h3 class="gh3">Stagione</h3><div class="gcard gprof">${r("Numero di maglia",p.numero)}${r("Ruolo principale",ROLE[p.ruolo]?ROLE[p.ruolo].l:p.ruolo)}${r("Ruolo secondario",p.ruolo2)}${r("Matricola",p.matricola||tz.matricola)}</div>
     <button class="gpill wide" onclick="gioSegnala()">Segnala un errore alla società</button>`}
  const VOCI=[["stat","Le mie statistiche",G_IC.palla],["all","Presenze agli allenamenti",G_IC.cal],["par","Le mie partite",'<path d="M8 4l4 2 4-2 4 3-2 4-2-1v10H8V10l-2 1-2-4z"/>'],["vid","Video",'<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10l5-3v10l-5-3"/>'],["pro","Profilo e documenti",G_IC.io]];
  if(t==="menu"){GIO.vista="oggi";return gioOggi()}
  if(t==="me"){const Mt=S.matches.filter(m=>isPlayed(m)),gioc=Mt.filter(m=>Number((m.minuti||{})[pid])>0||(m.formazione&&(m.formazione.slots||[]).includes(pid))),min=Mt.reduce((a,m)=>a+Number((m.minuti||{})[pid]||0),0),sum=k=>Mt.reduce((a,m)=>a+Number((m[k]||{})[pid]||0),0);
    const Ta=S.trainings.filter(x=>x.presenze&&x.presenze[pid]),pr=Ta.filter(x=>x.presenze[pid]==="P").length,inf=(S.infortuni||[]).filter(i=>i.pid===pid).length;
    const box=(n,l,c)=>`<div class="gst${c?" "+c:""}"><b>${n}</b><span>${l}</span></div>`;
    return `<button class="gback" onclick="gioVai('oggi')">${gIc('<path d="M15 6l-6 6 6 6"/>',20)} Account</button><div class="gmehead"><div class="gfoto">${avatar(p)}</div><h1>${gE([p.nome,p.cognome].filter(Boolean).join(" "))}</h1><p>${gioGen()?"Genitore":"Giocatore"} · ${gE(clubNome())}${p.numero?" · n° "+gE(p.numero):""}${ROLE[p.ruolo]?" · "+gE(ROLE[p.ruolo].l):""}</p>${gioGen()?"":`<button class="gpill" onclick="accFoto()">Cambia foto</button>`}</div>
     <p class="ggt">La mia stagione</p><div class="gstg">${box(gioc.length,"Partite")+box(min,"Minuti")+box(sum("marcatori"),"Gol")+box(sum("assist"),"Assist")+box(Ta.length?Math.round(pr*100/Ta.length)+"%":"–","Presenze allenamenti")+box(pr,"Allenamenti fatti")+box(sum("gialli"),"Ammonizioni","y")+box(sum("rossi"),"Espulsioni","r")+box(inf,"Infortuni")}</div>
     ${(()=>{const cl=((S.info&&S.info.classifica)||{}).righe||[],me=cl.find(r=>r.me);if(!me)return "";const tn=(typeof S.team==="object"&&S.team&&(S.team.nome||S.team.name))||"La mia squadra";
       return `<p class="ggt">Il campionato della squadra</p><div class="gcamp"><div class="gcamp-h"><b>${gE(tn)}</b><small>${gE([S.info.campionato,S.info.girone?"girone "+S.info.girone:""].filter(Boolean).join(" · "))}</small></div><div class="gstg g4">${box(me.pos+"°","Posizione")+box(me.pt??"–","Punti")+box(me.g??"–","Giocate")+box(`${me.v??0}-${me.n??0}-${me.p??0}`,"V-N-P")}</div></div>`})()}
     ${(()=>{const L=Mt.filter(m=>(m.convocati||[]).includes(pid)||Number((m.minuti||{})[pid])>0).sort((a,b)=>b.data.localeCompare(a.data));return `<p class="ggt">Le mie partite giocate</p>`+(L.length?`<div class="gmenu">${L.slice(0,8).map(m=>gioRigaMia(m,pid)).join("")}</div>`+(L.length>8?`<button class="gpill wide" onclick="GIO.ioTab='par';gioRender();window.scrollTo(0,0)">Tutte le ${L.length} partite</button>`:""):`<div class="gvuoto">Ancora nessuna partita giocata.</div>`)})()}
     <div class="gmenu">${[["all","Presenze agli allenamenti"],["stat","Statistiche per mese"]].map(([k,l])=>`<button class="gmrow" onclick="GIO.ioTab='${k}';gioRender();window.scrollTo(0,0)"><b>${l}</b><span class="gmch">${gIc('<path d="M9 6l6 6-6 6"/>',18)}</span></button>`).join("")}</div>`}
  if(false)return gioTesta(gioGen()?gioNomeBreve():"Io")+gioPillFigli()+testa+`<div class="gmenu">${VOCI.map(([k,l,ic])=>`<button class="gmrow" onclick="GIO.ioTab='${k}';gioRender();window.scrollTo(0,0)"><span class="gsi">${gIc(ic,22)}</span><b>${l}</b><span class="gmch">${gIc('<path d="M9 6l6 6-6 6"/>',18)}</span></button>`).join("")}</div>`;
  const lab=(VOCI.find(v=>v[0]===t)||[0,""])[1];
  return gioTesta(lab)+gioPillFigli()+perB+c}
function gioRigaPartita(m,pid){const hs=m.casa?m.golFatti:m.golSubiti,as=m.casa?m.golSubiti:m.golFatti,g=+((m.marcatori||{})[pid]||0),mi=+((m.minuti||{})[pid]||0),gi=+((m.gialli||{})[pid]||0),ro=+((m.rossi||{})[pid]||0),r=+m.golFatti>+m.golSubiti?"t":+m.golFatti<+m.golSubiti?"m":"y";
  return `<div class="gev ${r}"><b>${m.casa?"":"@ "}${gE(m.avversario||"")} · ${hs}–${as}</b><span>${gIc(G_IC.ora,16)}${gE(fmtD(m.data))}${m.ora?" "+gE(m.ora):""} · ${m.casa?"Casa":"Trasferta"}</span><span>${mi?mi+"' giocati":"Non entrato"}${g?" · "+g+(g===1?" gol":" gol"):""}${gi?" · "+gi+" giallo":""}${ro?" · espulso":""}</span></div>`}
function gioPeriodo(btn){gzMenu(btn,{titolo:"Periodo",gruppi:[{voci:[{l:"Tutta la stagione",sel:GIO.per==="tutta",fn:()=>{GIO.per="tutta";gioRender()}},...(GIO._mesi||[]).map(k=>({l:G_MESI[+k.slice(5)-1][0].toUpperCase()+G_MESI[+k.slice(5)-1].slice(1)+" "+k.slice(0,4),sel:GIO.per===k,fn:()=>{GIO.per=k;gioRender()}}))]}]})}
function gioSegnala(){const c=(GIO.mt||{}).club||{},p=gioMe(),txt=`Ciao, nei dati di ${fullName(p)} su Golazo c'è un errore: `;if(c.telefono){window.open(waHref(c.telefono,txt),"_blank");return}if(c.email){location.href=`mailto:${c.email}?subject=${encodeURIComponent("Errore nei dati su Golazo")}&body=${encodeURIComponent(txt)}`;return}window.open(waHref("",txt),"_blank")}

// ---------- Squadra: risultati della squadra, migliori e compagni
function gioSq(){const me=gioMe(),M=S.matches.filter(isPlayed).sort((a,b)=>b.data.localeCompare(a.data)),P=S.players||[];
  const v=M.filter(m=>+m.golFatti>+m.golSubiti).length,n=M.filter(m=>+m.golFatti===+m.golSubiti).length,pe=M.length-v-n;
  const gf=M.reduce((a,m)=>a+(+m.golFatti||0),0),gs=M.reduce((a,m)=>a+(+m.golSubiti||0),0);
  let nos="";try{nos=gzTeamName()||""}catch(x){}
  const forma=M.slice(0,5).map(m=>{const r=+m.golFatti>+m.golSubiti?["V","t","Vinta"]:+m.golFatti<+m.golSubiti?["P","m","Persa"]:["N","y","Pareggiata"];return `<span class="gform ${r[1]}" title="${gE((m.casa?"vs ":"@ ")+(m.avversario||"")+" "+m.golFatti+"-"+m.golSubiti)}" aria-label="${r[2]}">${r[0]}</span>`}).join("");
  const tot=k=>{const o={};M.forEach(m=>Object.entries(m[k]||{}).forEach(([id,x])=>{o[id]=(o[id]||0)+(+x||0)}));return o};
  const pres={};M.forEach(m=>{const ids=new Set([...Object.keys(m.minuti||{}).filter(id=>+m.minuti[id]>0),...((m.formazione&&m.formazione.slots)||[]).filter(Boolean)]);ids.forEach(id=>{pres[id]=(pres[id]||0)+1})});
  const nome=p=>[p.nome,p.cognome].filter(Boolean).join(" ");
  const top=(o,l,ic)=>{const L=Object.entries(o).filter(([id,x])=>x>0&&P.find(p=>p.id===id)).sort((a,b)=>b[1]-a[1]).slice(0,3);if(!L.length)return"";
    return `<h3 class="gh3">${l}</h3><div class="glist">${L.map(([id,x],i)=>{const p=P.find(q=>q.id===id);return `<div class="grig${p.id===(me&&me.id)?" gme":""}"><span class="gsi gpos">${i+1}</span><div><b>${gE(nome(p))}</b></div><strong>${x}</strong></div>`}).join("")}</div>`};
  const ORD=["POR","DIF","CEN","ATT"],RR=ROLES.slice().sort((a,b)=>(ORD.indexOf(a.k)<0?9:ORD.indexOf(a.k))-(ORD.indexOf(b.k)<0?9:ORD.indexOf(b.k)));
  const grp=RR.map(r=>({r,ps:P.filter(p=>p.ruolo===r.k)})).filter(g=>g.ps.length),senza=P.filter(p=>!ROLES.some(r=>r.k===p.ruolo));if(senza.length)grp.push({r:{l:"Altri"},ps:senza});
  const comp=grp.map(g=>`<h3 class="gh3">${gE(g.r.l)} <span class="gcnt">${g.ps.length}</span></h3><div class="glist">${g.ps.slice().sort((a,b)=>(+a.numero||99)-(+b.numero||99)).map(p=>`<div class="grig${p.id===(me&&me.id)?" gme":""}"><span class="gav">${avatar(p)}</span><div><b>${gE(nome(p))}${p.id===(me&&me.id)?' <small class="gtu">Tu</small>':""}</b></div></div>`).join("")}</div>`).join("");
  return gioTesta("La squadra")+(nos?`<p class="gsub gsqn">${gE(nos)} · ${P.length} giocatori</p>`:"")+
   (M.length?`<div class="g3">${[[v,"Vinte"],[n,"Pareggiate"],[pe,"Perse"]].map(([x,l])=>`<div><b>${x}</b><span>${l}</span></div>`).join("")}</div>
   <div class="glist">${[["Partite giocate",M.length],["Gol fatti",gf],["Gol subiti",gs]].map(([l,x])=>`<div class="grig"><div><b>${l}</b></div><strong>${x}</strong></div>`).join("")}
   <div class="grig"><div><b>Ultime partite</b></div><span class="gformw">${forma}</span></div></div>`
   :`<div class="gcard"><b>Ancora nessuna partita giocata</b><p class="gsub">Qui vedrai i risultati della squadra quando il mister inserisce i punteggi.</p></div>`)+
   top(tot("marcatori"),"Capocannonieri")+top(tot("assist"),"Assist")+top(pres,"Più presenze")+
   `<h3 class="gh3 gbig">Compagni di squadra</h3>`+comp}

function gMese(d,n){const x=new Date(d+"T12:00:00");x.setDate(1);x.setMonth(x.getMonth()+n);const o=new Date();const iso=x.toISOString().slice(0,10);return x.getFullYear()===o.getFullYear()&&x.getMonth()===o.getMonth()?gOggi():iso}

// ---------- comunicazioni in primo piano: la più urgente/recente non letta in cima alla Home
const GCOM_IC='<path d="M4 10v4h3l6 4V6L7 10z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 7a7 7 0 0 1 0 10"/>';
function gioComKey(){return "gz_letti_"+(S.club||"")+"_"+(S.team||"")}
function gioComLetti(){try{return new Set(JSON.parse(localStorage.getItem(gioComKey())||"[]"))}catch(e){return new Set()}}
function gioComId(n){return String(n.id||n.creato||n.testo)}
function gioComPri(n){return n.prio||(n.urgente?"urgente":"info")}
function gioComTit(n){if(n.titolo)return n.titolo;const t=String(n.testo||"").split(/[.!?\n]/)[0];return t.length>70?t.slice(0,68)+"…":t}
function gioComQuando(c){if(!c)return "";const d=new Date(c),o=new Date(),ieri=new Date(Date.now()-864e5),h=d.toTimeString().slice(0,5);
  return d.toDateString()===o.toDateString()?"Oggi, "+h:d.toDateString()===ieri.toDateString()?"Ieri, "+h:d.toLocaleDateString("it-IT",{day:"numeric",month:"short"})+", "+h}
function gioComOrd(L){const r={urgente:0,importante:1,info:2};return L.slice().sort((a,b)=>r[gioComPri(a)]-r[gioComPri(b)]||String(b.creato||"").localeCompare(String(a.creato||"")))}
function gioComTop(news){const letti=gioComLetti();const U=gioComOrd(news.filter(n=>!letti.has(gioComId(n))));if(!U.length)return "";const n=U[0],pr=gioComPri(n),tit=gioComTit(n);
  let prev=String(n.testo||"").trim();if(!n.titolo)prev=prev.slice(String(prev.split(/[.!?\n]/)[0]).length).replace(/^[.!?\s]+/,"");const pv=prev?(prev.length>110?prev.slice(0,108)+"…":prev):"";
  const lab={urgente:"Urgente",importante:"Importante",info:"Informativa"}[pr];
  return `<div class="gcom ${pr}"><div class="gcomh"><span class="gcomi">${gIc(GCOM_IC,20)}</span><span class="gcoml">Nuova comunicazione · ${lab}</span>${U.length>1?`<span class="gcomn" aria-label="${U.length} non lette">${U.length}</span>`:""}</div>
    <h3>${gE(tit)}</h3><p class="gcomm">${gE([n.autore||"Società",gioComQuando(n.creato)].filter(Boolean).join(" · "))}</p>${pv?`<p class="gcomp">${gE(pv)}</p>`:""}
    <div class="gcomb"><button class="gcomgo" onclick="gioComLeggi('${gE(gioComId(n))}')">Leggi comunicazione</button><button class="glink" onclick="gioComTutte()">Vedi tutte</button></div></div>`}
function gioComSegna(id){const L=gioComLetti();L.add(id);try{localStorage.setItem(gioComKey(),JSON.stringify([...L].slice(-300)))}catch(e){}}
function gioComLeggi(id){const n=(S.news||[]).find(x=>gioComId(x)===id);if(!n)return;gioComSegna(id);const pr=gioComPri(n);
  openSheet(`<div class="gcomsh ${pr}"><span class="gcoml">${{urgente:"Urgente",importante:"Importante",info:"Informativa"}[pr]}</span><h2>${gE(gioComTit(n))}</h2><p class="gcomm">${gE([n.autore||"Società",gioComQuando(n.creato)].filter(Boolean).join(" · "))}</p><p class="gcomtx">${gE(n.testo||"")}</p><div class="actions"><button class="btn p" onclick="closeSheet()">Ho letto</button></div></div>`);gioRender()}
function gioComTutte(){const news=(S.news||[]).filter(n=>!n.fino||daysTo(n.fino)>=0);const letti=gioComLetti();const L=gioComOrd(news);
  openSheet(`<h2>Comunicazioni</h2>${L.length?`<div class="gcomlist">${L.map(n=>{const nl=!letti.has(gioComId(n)),pr=gioComPri(n);return `<button class="gcomr ${pr}${nl?" nl":""}" onclick="gioComLeggi('${gE(gioComId(n))}')"><span class="gcomi">${gIc(GCOM_IC,18)}</span><span class="gcomrt"><b>${gE(gioComTit(n))}</b><small>${gE([n.autore||"Società",gioComQuando(n.creato)].filter(Boolean).join(" · "))}</small></span>${nl?'<i class="gcomdot" aria-label="Non letta"></i>':""}</button>`}).join("")}</div>`:`<p class="muted">Nessuna comunicazione.</p>`}`)}

// altre aree dello stesso account (es. giocatore e mister): tasto per passare all'altra modalità
async function gioModi(){const box=document.getElementById("gmodi");if(!box||typeof ambientiDi!=="function")return;
  try{if(!PUB.acc&&typeof SB!=="undefined"&&SB){const r=await SB.rpc("my_access");PUB.acc=r.data||[]}}catch(e){}
  const cur=typeof gzAttuale==="function"?gzAttuale():null,me=S.member||{},A=ambientiDi().filter(x=>{const a=(PUB.acc||[])[x.i]||{};return x.key!==cur&&!(x.k==="gio"&&a.ruolo===(me.ruolo||"giocatore"))});GIO._amb=A;if(!A.length||!document.getElementById("gmodi"))return;
  box.innerHTML=`<p class="ggt">Cambia modalità</p><div class="gmenu">${A.map((x,i)=>{const z=gzArea(x);return `<button class="gmrow" onclick="gzVai(GIO._amb[${i}])"><span class="gsi">${gIc('<path d="M7 7h11l-3-3M17 17H6l3 3"/>',22)}</span><b>Passa a ${gE(z.l.toLowerCase())}<small>${gE(z.sub||"")}</small></b><span class="gmch">${gIc('<path d="M9 6l6 6-6 6"/>',18)}</span></button>`}).join("")}</div>`}

function gioRigaMia(m,pid){const hs=m.casa?m.golFatti:m.golSubiti,as=m.casa?m.golSubiti:m.golFatti,r=+m.golFatti>+m.golSubiti?"v":+m.golFatti<+m.golSubiti?"p":"n",mi=+((m.minuti||{})[pid]||0),g=+((m.marcatori||{})[pid]||0),gi=+((m.gialli||{})[pid]||0),ro=+((m.rossi||{})[pid]||0);
  const ex=[mi?mi+"' giocati":"In panchina",g?g+(g>1?" gol":" gol"):"",gi?"ammonito":"",ro?"espulso":""].filter(Boolean).join(" · ");
  return `<div class="gmrow gmp"><span class="gmp-s ${r}">${gE(hs)}–${gE(as)}</span><b>${m.casa?"vs ":"@ "}${gE(m.avversario||"")}<small>${gE(fmtD(m.data))} · ${gE(ex)}</small></b></div>`}
