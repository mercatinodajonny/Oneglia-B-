/* Campi: è la Home della società. Griglia dei campi fatta a mano (CSS Grid), richieste di spostamento, campi e orari. */
"use strict";
const SOC_ORE={da:"14:30",a:"22:30"};
const sMin=t=>{const [h,m]=String(t||"0:0").split(":");return (+h)*60+(+m||0)},sHHMM=m=>String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
const sDow=d=>new Date(d+"T12:00").getDay()||7;
const sAdd=(d,n)=>{const x=new Date(d+"T12:00");x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};
const GIORNI=["","Lun","Mar","Mer","Gio","Ven","Sab","Dom"],GIORNI_L=["","lunedì","martedì","mercoledì","giovedì","venerdì","sabato","domenica"];
const sGiorno=d=>{const x=new Date(d+"T12:00");return GIORNI[sDow(d)]+" "+x.getDate()+" "+x.toLocaleDateString("it-IT",{month:"short"})};
function sFascia(teamId){const db=SOC.db,t=db.squadre.find(x=>x.id===teamId),c=t&&db.categorie.find(x=>x.id===t.categoria_id);const f=(c&&c.fascia)||"";
  return /scuola/i.test(f)?"f1":/giovan/i.test(f)?"f2":/junior/i.test(f)?"f3":"f4"}
const sSquadra=id=>(SOC.db.squadre.find(t=>t.id===id)||{nome:"Squadra"});
// tutto quello che occupa i campi in un giorno
function socOccupazioni(d){const db=SOC.db,out=[],dw=sDow(d);
  db.regole.forEach(r=>{if(r.dal>d||r.al<d||!(r.giorni||[]).includes(dw))return;const ec=db.eccezioni.find(e=>e.regola_id===r.id&&e.data===d);if(ec)return;
    out.push({k:"r",id:r.id,r,team_id:r.team_id,campo_id:r.campo_id,meta:r.meta||null,ini:sMin(r.inizio),fin:sMin(r.fine),tipo:r.tipo||"allenamento"})});
  db.eccezioni.filter(e=>e.tipo==="spostato"&&(e.nuova_data||e.data)===d).forEach(e=>{const r=db.regole.find(x=>x.id===e.regola_id);if(!r)return;
    out.push({k:"e",id:e.id,r,e,team_id:r.team_id,campo_id:e.campo_id||r.campo_id,meta:e.meta||null,ini:sMin(e.inizio||r.inizio),fin:sMin(e.fine||r.fine),tipo:"allenamento",spostato:true})});
  const casa=socCampoPartite();(db.partite||[]).filter(p=>p.data===d&&p.ora&&casa).forEach(p=>{const o=sMin(p.ora);
    out.push({k:"p",id:"p"+p.team_id+p.ora,team_id:p.team_id,campo_id:casa.id,meta:null,ini:o-60,fin:o+135,partita:p,ora:o})});
  db.richieste.filter(q=>q.stato==="attesa"&&q.a_data===d).forEach(q=>out.push({k:"q",id:q.id,q,team_id:q.team_id,campo_id:q.a_campo_id,meta:q.a_meta||null,ini:sMin(q.a_inizio),fin:sMin(q.a_fine)}));
  db.chiusure.filter(c=>c.dal<=d&&c.al>=d).forEach(c=>{(c.campo_id?[c.campo_id]:db.campi.map(x=>x.id)).forEach(cid=>out.push({k:"c",id:c.id+cid,c,campo_id:cid,meta:null,ini:c.inizio?sMin(c.inizio):0,fin:c.fine?sMin(c.fine):24*60}))});
  // sovrapposizioni: stesso campo, metà che si toccano, orari che si accavallano
  const occ=out.filter(o=>o.k==="r"||o.k==="e"||o.k==="p");
  occ.forEach((a,i)=>occ.slice(i+1).forEach(b=>{if(a.campo_id!==b.campo_id)return;if(a.meta&&b.meta&&a.meta!==b.meta)return;if(a.ini<b.fin&&b.ini<a.fin){a.doppio=b.doppio=true}}));
  return out}
function socCampoPartite(){const C=SOC.db.campi;return C.find(c=>c.tipo==="11")||C[0]||null}
function socLibero(d,campo_id,meta,ini,fin,ignora){return !socOccupazioni(d).some(o=>o.k!=="q"&&o.campo_id===campo_id&&o.id!==ignora&&!(o.meta&&meta&&o.meta!==meta)&&o.ini<fin&&ini<o.fin)}

// striscia d'azione: massimo 3 righe
function socAzioni(){const db=SOC.db,L=[],oggi=sOggi();
  const rq=db.richieste.filter(q=>q.stato==="attesa").length;if(rq)L.push([`${rq} ${rq===1?"richiesta di spostamento da decidere":"richieste di spostamento da decidere"}`,"SOC.sub.campi='richieste';socRender()"]);
  const T=socTesseratiCat("tutte");const cs=T.filter(t=>{const s=socStatoCert(t.id);return s.k==="y"}).length,cx=T.filter(t=>socStatoCert(t.id).t==="Scaduto").length;
  if(cx)L.push([`${cx} ${cx===1?"certificato scaduto":"certificati scaduti"}`,"SOC.sub.tesserati='cert';socVai('tesserati')"]);
  if(cs)L.push([`${cs} ${cs===1?"certificato scade":"certificati scadono"} entro 30 giorni`,"SOC.sub.tesserati='cert';socVai('tesserati')"]);
  const rs=db.quote.reduce((a,q)=>a+socRate(q).filter(r=>r.resto>0&&r.scadenza&&r.scadenza<oggi).length,0);if(rs)L.push([`${rs} ${rs===1?"rata scaduta":"rate scadute"}`,"socVai('quote')"]);
  if(!L.length)return `<div class="sazioni ok">${sIc("ok",18)}<span>Tutto in regola</span></div>`;
  return `<div class="sazioni">${L.slice(0,3).map(([t,on])=>`<button onclick="${on}"><span>${sEsc(t)}</span><span class="sch">›</span></button>`).join("")}</div>`}

SOC_VIEWS.campi=function(){const sub=SOC.sub.campi||"griglia";
  const tabs=socTabs("campi",[["griglia","Calendario"],["richieste","Richieste"+(SOC.db.richieste.filter(q=>q.stato==="attesa").length?" ("+SOC.db.richieste.filter(q=>q.stato==="attesa").length+")":"")],["orari","Campi e orari"]]);
  if(sub==="richieste")return socTesta("Campi","Richieste di spostamento dei mister")+tabs+socRichieste();
  if(sub==="orari")return socTesta("Campi","Impianti, campi, regole fisse e chiusure",["+ Aggiungi campo","socCampoForm()"])+tabs+socOrari();
  return socAzioni()+socTesta("Campi",SOC.db.campi.length+(SOC.db.campi.length===1?" campo":" campi"),["+ Prenota campo","socPrenota()"])+tabs+(SOC.db.campi.length?socGriglia():
    `<div class="sempty"><b>Non hai ancora inserito i campi</b><p>Aggiungi i campi dell'impianto (interi o divisi in due metà): poi prenoti gli orari delle squadre.</p><button class="sp p" onclick="socCampoForm()">+ Aggiungi campo</button></div>`)};

function socGriglia(){const d=SOC.giorno||sOggi(),vista=SOC.vista||"giorno";
  const cmd=`<div class="scmd"><div class="spills"><button onclick="SOC.giorno=sAdd('${d}',${vista==="giorno"?-1:-7});socRender()" aria-label="Indietro">‹</button><button onclick="SOC.giorno=sOggi();socRender()">Oggi</button><button onclick="SOC.giorno=sAdd('${d}',${vista==="giorno"?1:7});socRender()" aria-label="Avanti">›</button></div>
    <b class="sdl">${vista==="giorno"?sEsc(GIORNI_L[sDow(d)]+" "+sData(d)):"Settimana dal "+sEsc(sData(sAdd(d,1-sDow(d))))}</b>
    <div class="spills d"><button class="${vista==="giorno"?"on":""}" onclick="SOC.vista='giorno';socRender()">Giorno</button><button class="${vista==="sett"?"on":""}" onclick="SOC.vista='sett';socRender()">Settimana</button></div>
    <span class="sgrow"></span><button class="sp" onclick="socChiudiCampo()">Chiudi campo</button><button class="sp" onclick="socStampaSett()">Stampa settimana</button></div>`;
  if(sTel())return cmd+socListaTel(d);
  return cmd+(vista==="sett"?socSettimana(d):socGiorno(d))}
// vista Giorno: colonne = campi (metà nord e sud se il campo è diviso), righe = mezz'ore da 44 px
function socGiorno(d){const db=SOC.db,t0=sMin(SOC_ORE.da),t1=sMin(SOC_ORE.a),H=44,rows=(t1-t0)/30;const O=socOccupazioni(d);
  const cols=[];db.campi.slice().sort((a,b)=>(a.ordine||0)-(b.ordine||0)).forEach(c=>{if(c.diviso){cols.push({c,meta:"nord",l:c.nome+" · metà nord"});cols.push({c,meta:"sud",l:c.nome+" · metà sud"})}else cols.push({c,meta:null,l:c.nome})});
  const dop=O.filter(o=>o.doppio).length;
  const blocco=(o,col)=>{if(o.campo_id!==col.c.id)return "";if(o.meta&&col.meta&&o.meta!==col.meta)return "";const a=Math.max(o.ini,t0),b=Math.min(o.fin,t1);if(b<=a)return "";
    const top=(a-t0)/30*H,h=(b-a)/30*H-4;const sq=o.team_id?sSquadra(o.team_id):null;const vis=SOC.categoria==="tutte"||(sq&&sq.categoria_id===SOC.categoria);
    if(o.k==="c")return `<div class="sblk chiuso" style="top:${top}px;height:${h}px"><b>Campo chiuso</b><small>${sEsc(o.c.motivo||"")}</small></div>`;
    if(o.k==="q")return `<div class="sblk rich" style="top:${top}px;height:${h}px" onclick="SOC.sub.campi='richieste';socRender()">${sIc("clock",14)}<b>Richiesta in attesa</b><small>${sEsc(sq?sq.nome:"")}</small></div>`;
    if(o.k==="p"){const m=o.ora;return `<div class="sblk partita ${vis?"":"grigio"} ${o.doppio?"doppio":""}" style="top:${top}px;height:${h}px" onclick="socBloccoInfo('${d}','${o.id}')"><i class="srisc" style="height:${60/30*H}px"></i><b>Partita vs ${sEsc(o.partita.avversario)} ${sHHMM(m)}</b><small>${sEsc(sq?sq.nome:"")}</small>${o.doppio?'<em>Doppio</em>':""}</div>`}
    return `<div class="sblk ${sFascia(o.team_id)} ${vis?"":"grigio"} ${o.doppio?"doppio":""} ${o.spostato?"sposta":""}" style="top:${top}px;height:${h}px" onclick="socBloccoInfo('${d}','${o.id}')"><b>${sEsc(sq.nome)}</b><small>${sHHMM(o.ini)}–${sHHMM(o.fin)}${sq.mister?" · "+sEsc(sq.mister):""}</small>${o.doppio?'<em>Doppio</em>':""}</div>`};
  return `${dop?`<button class="sdop" onclick="document.querySelector('.sblk.doppio')&&document.querySelector('.sblk.doppio').scrollIntoView({behavior:'smooth',block:'center'})">${dop} sovrapposizioni</button>`:""}
  <div class="sgrid" style="grid-template-columns:56px repeat(${cols.length},minmax(140px,1fr))"><div class="sgh"></div>${cols.map(c=>`<div class="sgh">${sEsc(c.l)}</div>`).join("")}
   <div class="sgt">${Array.from({length:rows},(_,i)=>`<div style="height:${H}px">${i%2?"":sHHMM(t0+i*30)}</div>`).join("")}</div>
   ${cols.map(col=>`<div class="sgc" style="height:${rows*H}px">${O.map(o=>blocco(o,col)).join("")}</div>`).join("")}</div>
  <p class="snote">Colori: Scuola calcio, Giovanili, Juniores, Prima squadra. Partita in casa: un'ora di riscaldamento prima e mezz'ora dopo. Le partite vanno sul ${sEsc((socCampoPartite()||{}).nome||"primo campo")}.</p>`}
// vista Settimana: si sceglie un campo, colonne Lun-Dom
function socSettimana(d){const db=SOC.db,cid=SOC.campoSett&&db.campi.some(c=>c.id===SOC.campoSett)?SOC.campoSett:db.campi[0].id,c=db.campi.find(x=>x.id===cid);const lun=sAdd(d,1-sDow(d));
  const t0=sMin(SOC_ORE.da),t1=sMin(SOC_ORE.a),H=44,rows=(t1-t0)/30;
  const col=g=>{const O=socOccupazioni(g).filter(o=>o.campo_id===cid);return `<div class="sgc" style="height:${rows*H}px">${O.map(o=>{const a=Math.max(o.ini,t0),b=Math.min(o.fin,t1);if(b<=a)return "";const sq=o.team_id?sSquadra(o.team_id):null;
    const half=o.meta?`width:calc(50% - 6px);left:${o.meta==="sud"?"calc(50% + 2px)":"4px"};right:auto`:"";const st=`top:${(a-t0)/30*H}px;height:${(b-a)/30*H-4}px;${half}`;
    return o.k==="c"?`<div class="sblk chiuso" style="${st}"><b>Chiuso</b></div>`:o.k==="q"?`<div class="sblk rich" style="${st}">${sIc("clock",14)}</div>`:o.k==="p"?`<div class="sblk partita" style="${st}"><b>Partita</b><small>${sEsc(o.partita.avversario)}</small></div>`
      :`<div class="sblk ${sFascia(o.team_id)} ${o.doppio?"doppio":""}" style="${st}" onclick="socBloccoInfo('${g}','${o.id}')"><b>${sEsc(sq.nome)}</b><small>${sHHMM(o.ini)}${o.meta?" · "+o.meta:""}</small>${o.doppio?"<em>Doppio</em>":""}</div>`}).join("")}</div>`};
  return `<div class="spills sc">${db.campi.map(x=>`<button class="${x.id===cid?"on":""}" onclick="SOC.campoSett='${x.id}';socRender()">${sEsc(x.nome)}</button>`).join("")}</div>
   <div class="sgrid" style="grid-template-columns:56px repeat(7,minmax(110px,1fr))"><div class="sgh"></div>${[0,1,2,3,4,5,6].map(i=>`<div class="sgh">${sGiorno(sAdd(lun,i))}</div>`).join("")}
   <div class="sgt">${Array.from({length:rows},(_,i)=>`<div style="height:${H}px">${i%2?"":sHHMM(t0+i*30)}</div>`).join("")}</div>${[0,1,2,3,4,5,6].map(i=>col(sAdd(lun,i))).join("")}</div>
   <p class="snote">${sEsc(c.nome)}${c.diviso?": a sinistra la metà nord, a destra la metà sud.":""}</p>`}
// telefono: niente griglia, una card per campo con orari e fasce libere
function socListaTel(d){const db=SOC.db,lun=sAdd(d,1-sDow(d)),t0=sMin(SOC_ORE.da),t1=sMin(SOC_ORE.a);const O=socOccupazioni(d);
  return `<div class="spills sc">${[0,1,2,3,4,5,6].map(i=>{const g=sAdd(lun,i);return `<button class="${g===d?"on":""}" onclick="SOC.giorno='${g}';socRender()">${sGiorno(g)}</button>`}).join("")}</div>
  ${db.campi.map(c=>{const L=O.filter(o=>o.campo_id===c.id).sort((a,b)=>a.ini-b.ini);const libere=[];let t=t0;L.filter(o=>!o.meta||!c.diviso).forEach(o=>{if(o.ini>t)libere.push([t,o.ini]);t=Math.max(t,o.fin)});if(t<t1)libere.push([t,t1]);
    const righe=[...L.map(o=>({t:o.ini,h:`<div class="stl ${o.doppio?"doppio":""}" onclick="${o.k==="r"||o.k==="e"||o.k==="p"?`socBloccoInfo('${d}','${o.id}')`:""}"><b>${sHHMM(o.ini)}–${sHHMM(o.fin)}</b><span>${o.k==="c"?"Campo chiuso":o.k==="q"?"Richiesta in attesa":o.k==="p"?"Partita vs "+sEsc(o.partita.avversario):sEsc(sSquadra(o.team_id).nome)}${o.meta?" · metà "+o.meta:""}</span>${o.doppio?"<em>Doppio</em>":""}</div>`})),
      ...libere.filter(([a,b])=>b-a>=30).map(([a,b])=>({t:a,h:`<div class="stl lib"><b>Libero ${sHHMM(a)}–${sHHMM(b)}</b></div>`}))].sort((a,b)=>a.t-b.t);
    return `<div class="scard"><h3>${sEsc(c.nome)}${c.diviso?" <small>diviso in due metà</small>":""}</h3>${righe.map(r=>r.h).join("")}</div>`}).join("")}`}

function socBloccoInfo(d,id){const o=socOccupazioni(d).find(x=>x.id===id);if(!o)return;const sq=o.team_id?sSquadra(o.team_id):{nome:""};const c=SOC.db.campi.find(x=>x.id===o.campo_id)||{nome:""};
  if(o.k==="p"){socPannello(`<h2>Partita in casa</h2><p class="sinfo2">${sEsc(sq.nome)} contro ${sEsc(o.partita.avversario)}<br>${sEsc(sData(d))} alle ${sHHMM(o.ora)} · ${sEsc(c.nome)}</p><p class="snote">La partita si cambia dal calendario delle partite della squadra.</p>`);return}
  const r=o.r;socPannello(`<h2>${sEsc(sq.nome)}</h2><p class="sinfo2">${sq.mister?"Mister: "+sEsc(sq.mister)+"<br>":""}${sEsc(GIORNI_L[sDow(d)])} ${sEsc(sData(d))} · ${sHHMM(o.ini)}–${sHHMM(o.fin)}<br>${sEsc(c.nome)}${o.meta?" · metà "+o.meta:""}${o.spostato?"<br>Spostato solo per questa data":""}</p>
   ${o.doppio?`<div class="swarn">Doppio: su questo campo c'è un'altra squadra nello stesso orario.</div>`:""}
   ${socSolaLettura()?"":`<div class="sacts"><button class="sp" onclick="socSpostaData('${d}','${r.id}')">Sposta</button><button class="sp" onclick="socAnnullaData('${d}','${r.id}')">Annulla questa data</button><button class="sp p wide" onclick="socPrenota('${r.id}')">Modifica regola</button></div>`}`)}
async function socAnnullaData(d,rid){if(!confirm("Annullare l'allenamento di "+sData(d)+"? Le altre date restano."))return;const e=await socIns("eccezioni_campo",{regola_id:rid,data:d,tipo:"annullato"});if(!e)return;SOC.db.eccezioni.push(e);socChiudiPannello();
  sFatto("Fatto: annullato il "+sData(d),async()=>{if(await socDel("eccezioni_campo",e.id)){SOC.db.eccezioni=SOC.db.eccezioni.filter(x=>x.id!==e.id);socRender()}});socRender()}
function socSpostaData(d,rid){const r=SOC.db.regole.find(x=>x.id===rid);const db=SOC.db;
  socPannello(`<h2>Sposta solo questa data</h2><p class="snote">Le altre date della regola non cambiano.</p>${socF("sdN","Nuovo giorno",d,"date")}<div class="s2">${socF("sdI","Dalle",r.inizio.slice(0,5),"time")}${socF("sdF","Alle",r.fine.slice(0,5),"time")}</div>
   <label class="sfld"><span>Campo</span><select id="sdC">${db.campi.map(c=>`<option value="${c.id}" ${c.id===r.campo_id?"selected":""}>${sEsc(c.nome)}</option>`).join("")}</select></label>
   <label class="sfld"><span>Metà</span><select id="sdM"><option value="">Campo intero</option><option value="nord" ${r.meta==="nord"?"selected":""}>Metà nord</option><option value="sud" ${r.meta==="sud"?"selected":""}>Metà sud</option></select></label>
   <div class="sacts"><button class="sp p wide" onclick="socSpostaSalva('${d}','${rid}')">Sposta</button></div>`)}
async function socSpostaSalva(d,rid){const n=socV("sdN"),i=socV("sdI"),f=socV("sdF"),c=socV("sdC"),m=socV("sdM")||null;if(!n||!i||!f||sMin(f)<=sMin(i)){toast("Controlla giorno e orario");return}
  if(!socLibero(n,c,m,sMin(i),sMin(f),rid)&&!confirm("In quell'orario il campo è già occupato: verrà segnato come Doppio. Spostare lo stesso?"))return;
  const e=await socIns("eccezioni_campo",{regola_id:rid,data:d,tipo:"spostato",nuova_data:n,inizio:i,fine:f,campo_id:c,meta:m});if(!e)return;SOC.db.eccezioni.push(e);socChiudiPannello();
  sFatto("Fatto: spostato al "+sData(n),async()=>{if(await socDel("eccezioni_campo",e.id)){SOC.db.eccezioni=SOC.db.eccezioni.filter(x=>x.id!==e.id);socRender()}});socRender()}
// prenotazione ricorrente (regola fissa per la stagione)
function socPrenota(rid){const db=SOC.db,r=rid?db.regole.find(x=>x.id===rid):null,st=db.stagioni.find(s=>s.id===SOC.stagione)||{};const sq=socSquadreCat("tutte");
  if(!db.campi.length){socCampoForm();return}if(!sq.length){toast("Prima aggiungi le squadre nella sezione Società");return}
  socPannello(`<h2>${r?"Modifica regola":"Prenota campo"}</h2><p class="snote">Vale per tutte le date tra "dal" e "al": il calendario le calcola da solo.</p>
   <label class="sfld"><span>Squadra</span><select id="spT">${sq.map(t=>`<option value="${t.id}" ${r&&r.team_id===t.id?"selected":""}>${sEsc(t.nome)}</option>`).join("")}</select></label>
   <div class="sfld"><span>Giorni</span><div class="sgiorni">${[1,2,3,4,5,6,7].map(g=>`<label><input type="checkbox" value="${g}" class="spG" ${r&&r.giorni.includes(g)?"checked":""}><span>${GIORNI[g]}</span></label>`).join("")}</div></div>
   <div class="s2">${socF("spI","Dalle",r?r.inizio.slice(0,5):"18:00","time")}${socF("spF","Alle",r?r.fine.slice(0,5):"19:30","time")}</div>
   <label class="sfld"><span>Campo</span><select id="spC">${db.campi.map(c=>`<option value="${c.id}" ${r&&r.campo_id===c.id?"selected":""}>${sEsc(c.nome)}${c.diviso?" (diviso)":""}</option>`).join("")}</select></label>
   <label class="sfld"><span>Metà del campo</span><select id="spM"><option value="">Campo intero</option><option value="nord" ${r&&r.meta==="nord"?"selected":""}>Metà nord</option><option value="sud" ${r&&r.meta==="sud"?"selected":""}>Metà sud</option></select></label>
   <div class="s2">${socF("spD","Dal",r?r.dal:(st.inizio&&st.inizio>sOggi()?st.inizio:sOggi()),"date")}${socF("spA","Al",r?r.al:(st.fine||sAdd(sOggi(),180)),"date")}</div>
   <label class="sfld"><span>Orario</span><select id="spP"><option value="tutto">Tutta la stagione</option><option value="invernale" ${r&&r.periodo==="invernale"?"selected":""}>Orario invernale</option><option value="estivo" ${r&&r.periodo==="estivo"?"selected":""}>Orario estivo</option></select></label>
   <div class="sacts">${r?`<button class="sp r" onclick="socRegolaElimina('${r.id}')">Elimina regola</button>`:""}<button class="sp p wide" onclick="socPrenotaSalva(${r?`'${r.id}'`:"null"})">${r?"Salva regola":"Prenota"}</button></div>`)}
async function socPrenotaSalva(rid){const g=[...document.querySelectorAll(".spG:checked")].map(x=>+x.value);const row={team_id:socV("spT"),giorni:g,inizio:socV("spI"),fine:socV("spF"),campo_id:socV("spC"),meta:socV("spM")||null,dal:socV("spD"),al:socV("spA"),periodo:socV("spP")};
  if(!g.length){toast("Scegli almeno un giorno");return}if(sMin(row.fine)<=sMin(row.inizio)){toast("L'orario di fine deve venire dopo l'inizio");return}if(!row.dal||!row.al||row.al<row.dal){toast("Controlla le date dal / al");return}
  // controllo dei conflitti sulle prossime 8 settimane della regola
  let conf=0;for(let d=row.dal,i=0;d<=row.al&&i<56;d=sAdd(d,1),i++)if(g.includes(sDow(d))&&!socLibero(d,row.campo_id,row.meta,sMin(row.inizio),sMin(row.fine),rid))conf++;
  if(conf&&!confirm(`In ${conf} ${conf===1?"data":"date"} il campo è già occupato: verranno segnate come Doppio. Salvare lo stesso?`))return;
  if(rid){const prima={...SOC.db.regole.find(x=>x.id===rid)};if(!await socUpd("regole_campo",rid,row))return;Object.assign(SOC.db.regole.find(x=>x.id===rid),row);socChiudiPannello();
    sFatto("Fatto: regola aggiornata",async()=>{const {id,club_id,created_at,creato_da,...old}=prima;if(await socUpd("regole_campo",rid,old)){Object.assign(SOC.db.regole.find(x=>x.id===rid),old);socRender()}});socRender();return}
  const r=await socIns("regole_campo",row);if(!r)return;SOC.db.regole.push(r);socChiudiPannello();sFatto("Fatto: campo prenotato",async()=>{if(await socDel("regole_campo",r.id)){SOC.db.regole=SOC.db.regole.filter(x=>x.id!==r.id);socRender()}});socRender()}
async function socRegolaElimina(id){if(!confirm("Eliminare questa regola? Spariscono tutte le sue date dal calendario."))return;if(!await socDel("regole_campo",id))return;SOC.db.regole=SOC.db.regole.filter(x=>x.id!==id);socChiudiPannello();toast("Regola eliminata");socRender()}
function socChiudiCampo(){const db=SOC.db;socPannello(`<h2>Chiudi campo</h2><label class="sfld"><span>Campo</span><select id="scC"><option value="">Tutti i campi</option>${db.campi.map(c=>`<option value="${c.id}">${sEsc(c.nome)}</option>`).join("")}</select></label>
  <div class="s2">${socF("scD","Dal",SOC.giorno||sOggi(),"date")}${socF("scA","Al",SOC.giorno||sOggi(),"date")}</div><div class="s2">${socF("scI","Dalle (facoltativo)","","time")}${socF("scF","Alle (facoltativo)","","time")}</div>${socF("scM","Motivo","","text",'placeholder="Es. manutenzione, neve, vacanze di Natale"')}
  <div class="sacts"><button class="sp p wide" onclick="socChiudiSalva()">Chiudi campo</button></div>`)}
async function socChiudiSalva(){const row={campo_id:socV("scC")||null,dal:socV("scD"),al:socV("scA"),inizio:socV("scI")||null,fine:socV("scF")||null,motivo:socV("scM")};if(!row.dal||!row.al||row.al<row.dal){toast("Controlla le date");return}
  const c=await socIns("chiusure_campo",row);if(!c)return;SOC.db.chiusure.push(c);socChiudiPannello();sFatto("Fatto: campo chiuso",async()=>{if(await socDel("chiusure_campo",c.id)){SOC.db.chiusure=SOC.db.chiusure.filter(x=>x.id!==c.id);socRender()}});socRender()}

// ---------- richieste di spostamento
function socRichieste(){const db=SOC.db,A=db.richieste.filter(q=>q.stato==="attesa"),St=db.richieste.filter(q=>q.stato!=="attesa").sort((a,b)=>(b.deciso_il||"").localeCompare(a.deciso_il||""));
  const card=q=>{const sq=sSquadra(q.team_id),c=db.campi.find(x=>x.id===q.a_campo_id)||{nome:"campo"},r=q.regola_id&&db.regole.find(x=>x.id===q.regola_id),cr=r&&db.campi.find(x=>x.id===r.campo_id);
    const libero=socLibero(q.a_data,q.a_campo_id,q.a_meta,sMin(q.a_inizio),sMin(q.a_fine),q.regola_id);
    return `<div class="scard srq"><div class="srqt"><b>${q.da_data?`Da ${sEsc(sGiorno(q.da_data))} ${sEsc((q.da_inizio||"").slice(0,5))}${cr?" "+sEsc(cr.nome):""} → `:""}a ${sEsc(sGiorno(q.a_data))} ${sEsc(q.a_inizio.slice(0,5))}–${sEsc(q.a_fine.slice(0,5))} ${sEsc(c.nome)}${q.a_meta?" metà "+q.a_meta:""}</b>
      <span>${sEsc(sq.nome)}${q.motivo?" · "+sEsc(q.motivo):""}</span><span class="stag ${libero?"g":"r"}">${libero?"Il campo è libero":"Il campo è occupato"}</span></div>
      ${socMiniGriglia(q)}
      ${q.stato==="attesa"&&!socSolaLettura()?`<div class="sacts"><button class="sp p" onclick="socRichDecidi('${q.id}','approvata')">Approva</button><button class="sp r" onclick="socRichDecidi('${q.id}','rifiutata')">Rifiuta</button><button class="sp" onclick="socRichDecidi('${q.id}','proposta')">Proponi altro orario</button></div>`
       :`<p class="snote">${q.stato==="approvata"?"Approvata":q.stato==="rifiutata"?"Rifiutata":"Proposto altro orario"}${q.risposta?": "+sEsc(q.risposta):""}${q.deciso_il?" · "+sEsc(sData(q.deciso_il.slice(0,10))):""}</p>`}</div>`};
  return (A.length?A.map(card).join(""):`<div class="sempty"><b>Nessuna richiesta da decidere</b><p>Quando un mister chiede di spostare un allenamento, la richiesta arriva qui.</p></div>`)+(St.length?`<h3 class="sh3">Storico</h3>${St.slice(0,30).map(card).join("")}`:"")}
function socMiniGriglia(q){const O=socOccupazioni(q.a_data).filter(o=>o.campo_id===q.a_campo_id&&o.k!=="q"),a=sMin(q.a_inizio),b=sMin(q.a_fine),t0=Math.max(0,a-120),t1=b+120,W=t1-t0;
  return `<div class="smini" aria-hidden="true">${O.map(o=>`<i style="left:${Math.max(0,(o.ini-t0)/W*100)}%;width:${Math.max(2,(Math.min(o.fin,t1)-Math.max(o.ini,t0))/W*100)}%"></i>`).join("")}<b style="left:${(a-t0)/W*100}%;width:${(b-a)/W*100}%"></b><span style="left:0">${sHHMM(t0)}</span><span style="right:0">${sHHMM(t1)}</span></div>`}
async function socRichDecidi(id,stato){const db=SOC.db,q=db.richieste.find(x=>x.id===id);if(!q)return;let risposta=null;
  if(stato==="rifiutata"){risposta=prompt("Perché la rifiuti? Il mister lo leggerà.");if(!risposta)return}
  if(stato==="proposta"){risposta=prompt("Quale orario proponi? (es. giovedì 18:30 campo B)");if(!risposta)return}
  if(stato==="approvata"){// ricontrollo: il campo deve essere ancora libero
    if(!socLibero(q.a_data,q.a_campo_id,q.a_meta,sMin(q.a_inizio),sMin(q.a_fine),q.regola_id)){toast("Il campo non è più libero in quell'orario: proponi un altro orario");return}
    if(q.regola_id&&q.da_data){const e=await socIns("eccezioni_campo",{regola_id:q.regola_id,data:q.da_data,tipo:"spostato",nuova_data:q.a_data,inizio:q.a_inizio,fine:q.a_fine,campo_id:q.a_campo_id,meta:q.a_meta});if(!e)return;db.eccezioni.push(e)}
    else{const r=await socIns("regole_campo",{team_id:q.team_id,giorni:[sDow(q.a_data)],inizio:q.a_inizio,fine:q.a_fine,campo_id:q.a_campo_id,meta:q.a_meta,dal:q.a_data,al:q.a_data});if(!r)return;db.regole.push(r)}}
  const row={stato,risposta,deciso_il:new Date().toISOString(),deciso_da:(S.member&&S.member.email)||null};if(!await socUpd("richieste_spostamento",id,row))return;Object.assign(q,row);socRender();
  const sq=sSquadra(q.team_id),txt=`Richiesta di spostamento ${sq.nome}: ${stato==="approvata"?"approvata":stato==="rifiutata"?"rifiutata":"proposto un altro orario"} (${sGiorno(q.a_data)} ${q.a_inizio.slice(0,5)}).${risposta?" "+risposta:""}`;
  socPannello(`<h2>Fatto</h2><p class="sinfo2">${sEsc(txt)}</p><p class="snote">Il mister lo vede nella sua area. Puoi avvisarlo anche su WhatsApp.</p><div class="sacts"><a class="sp p wide" href="${waHref("",txt)}" target="_blank" rel="noopener">Avvisa su WhatsApp</a></div>`)}

// ---------- campi e orari
function socOrari(){const db=SOC.db;const R=db.regole.slice().sort((a,b)=>sSquadra(a.team_id).nome.localeCompare(sSquadra(b.team_id).nome));
  return `<h3 class="sh3">Campi</h3><div class="slist">${db.campi.map(c=>`<div class="srow"><b>${sEsc(c.nome)}</b><span>${sEsc([c.impianto,c.tipo?"a "+c.tipo:"",c.diviso?"diviso in due metà":"intero",c.illuminazione?"illuminato":"senza luci"].filter(Boolean).join(" · "))}</span><button class="sp sm" onclick="socCampoForm('${c.id}')">Modifica</button></div>`).join("")||`<p class="snote">Nessun campo.</p>`}</div>
   <h3 class="sh3">Regole fisse delle squadre</h3><div class="slist">${R.map(r=>`<div class="srow"><b>${sEsc(sSquadra(r.team_id).nome)}</b><span>${r.giorni.map(g=>GIORNI[g]).join(", ")} · ${r.inizio.slice(0,5)}–${r.fine.slice(0,5)} · ${sEsc((db.campi.find(c=>c.id===r.campo_id)||{}).nome||"")}${r.meta?" metà "+r.meta:""} · dal ${sEsc(sData(r.dal))} al ${sEsc(sData(r.al))}${r.periodo!=="tutto"?" · orario "+r.periodo:""}</span><button class="sp sm" onclick="socPrenota('${r.id}')">Modifica</button></div>`).join("")||`<p class="snote">Nessuna regola: usa "+ Prenota campo".</p>`}</div>
   <h3 class="sh3">Chiusure</h3><div class="slist">${db.chiusure.map(c=>`<div class="srow"><b>${sEsc((db.campi.find(x=>x.id===c.campo_id)||{nome:"Tutti i campi"}).nome)}</b><span>${sEsc(sData(c.dal))}${c.al!==c.dal?" – "+sEsc(sData(c.al)):""}${c.motivo?" · "+sEsc(c.motivo):""}</span><button class="sp sm r" onclick="socChiusuraTogli('${c.id}')">Togli</button></div>`).join("")||`<p class="snote">Nessuna chiusura.</p>`}</div>
   <div class="sacts"><button class="sp" onclick="socChiudiCampo()">Chiudi campo</button><button class="sp" onclick="socCopiaStagione()">Copia sulla stagione nuova</button></div>`}
function socCampoForm(id){const c=id?SOC.db.campi.find(x=>x.id===id):{};socPannello(`<h2>${id?"Modifica campo":"Aggiungi campo"}</h2>${socF("cfN","Nome del campo",c.nome||"","text",'placeholder="Es. Campo A"')}${socF("cfI","Impianto",c.impianto||"","text",'placeholder="Es. Stadio comunale"')}
  <label class="sfld"><span>Tipo</span><select id="cfT">${["11","9","7","5"].map(t=>`<option value="${t}" ${c.tipo===t?"selected":""}>Calcio a ${t}</option>`).join("")}</select></label>
  <label class="schk"><input type="checkbox" id="cfD" ${c.diviso?"checked":""}><span>Diviso in due metà (nord e sud)</span></label><label class="schk"><input type="checkbox" id="cfL" ${c.illuminazione!==false?"checked":""}><span>Illuminato</span></label>
  <div class="sacts">${id?`<button class="sp r" onclick="socCampoTogli('${id}')">Elimina campo</button>`:""}<button class="sp p wide" onclick="socCampoSalva(${id?`'${id}'`:"null"})">Salva</button></div>`)}
async function socCampoSalva(id){const row={nome:socV("cfN"),impianto:socV("cfI"),tipo:socV("cfT"),diviso:socV("cfD"),illuminazione:socV("cfL")};if(!row.nome){toast("Scrivi il nome del campo");return}
  if(id){if(!await socUpd("campi",id,row))return;Object.assign(SOC.db.campi.find(x=>x.id===id),row)}else{const c=await socIns("campi",{...row,ordine:SOC.db.campi.length});if(!c)return;SOC.db.campi.push(c)}socChiudiPannello();toast("Fatto: campo salvato");socRender()}
async function socCampoTogli(id){if(!confirm("Eliminare questo campo e tutte le sue prenotazioni?"))return;if(!await socDel("campi",id))return;SOC.db.campi=SOC.db.campi.filter(x=>x.id!==id);SOC.db.regole=SOC.db.regole.filter(x=>x.campo_id!==id);socChiudiPannello();toast("Campo eliminato");socRender()}
async function socChiusuraTogli(id){if(!confirm("Togliere questa chiusura?"))return;if(!await socDel("chiusure_campo",id))return;SOC.db.chiusure=SOC.db.chiusure.filter(x=>x.id!==id);toast("Chiusura tolta");socRender()}
async function socCopiaStagione(){const db=SOC.db,st=db.stagioni.find(s=>s.id===SOC.stagione);if(!st){toast("Nessuna stagione");return}
  const R=db.regole.filter(r=>r.dal>=st.inizio&&r.al<=st.fine);if(!R.length){toast("Nessuna regola da copiare in questa stagione");return}
  if(!confirm(`Copiare ${R.length} regole sulla stagione successiva (stessi giorni e orari, un anno dopo)?`))return;const piu=d=>{const x=new Date(d+"T12:00");x.setFullYear(x.getFullYear()+1);return x.toISOString().slice(0,10)};
  let n=0;for(const r of R){const {id,club_id,created_at,creato_da,...row}=r;const x=await socIns("regole_campo",{...row,dal:piu(r.dal),al:piu(r.al)});if(x){db.regole.push(x);n++}}toast(`Fatto: ${n} regole copiate`);socRender()}
function socStampaSett(){const db=SOC.db,d=SOC.giorno||sOggi(),lun=sAdd(d,1-sDow(d)),club=db.club||{};
  const pag=db.campi.map(c=>`<section><header>${club.stemma?`<img src="${sEsc(club.stemma)}" alt="">`:""}<div><b>${sEsc(club.nome||"")}</b><span>${sEsc(c.nome)} · settimana dal ${sEsc(sData(lun))} al ${sEsc(sData(sAdd(lun,6)))}</span></div></header>
    <table><tr>${[0,1,2,3,4,5,6].map(i=>`<th>${sEsc(sGiorno(sAdd(lun,i)))}</th>`).join("")}</tr><tr>${[0,1,2,3,4,5,6].map(i=>{const g=sAdd(lun,i);return `<td>${socOccupazioni(g).filter(o=>o.campo_id===c.id).sort((a,b)=>a.ini-b.ini).map(o=>`<p><b>${sHHMM(o.ini)}–${sHHMM(o.fin)}</b> ${o.k==="c"?"Chiuso":o.k==="p"?"Partita vs "+sEsc(o.partita.avversario):o.k==="q"?"Richiesta":sEsc(sSquadra(o.team_id).nome)}${o.meta?" (metà "+o.meta+")":""}</p>`).join("")||"—"}</td>`}).join("")}</tr></table></section>`).join("");
  const w=window.open("","_blank");if(!w){toast("Consenti le finestre per stampare");return}
  w.document.write(`<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Campi · settimana</title><style>@page{size:A4 landscape;margin:12mm}body{font:12px system-ui,sans-serif;color:#14181F}section{page-break-after:always}header{display:flex;gap:10px;align-items:center;margin-bottom:10px}header img{width:40px;height:40px;object-fit:contain}header b{display:block;font-size:16px}table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:1px solid #E4E7EC;padding:6px;vertical-align:top;text-align:left}th{background:#F5F6F8}p{margin:0 0 4px}</style></head><body>${pag}<script>print()<\/script></body></html>`);w.document.close()}
// lato mister: chiede alla società di spostare un allenamento (la società approva in Campi › Richieste)
async function misChiediSpostamento(){if(!S.club||S.club==="demo"||!SB){toast("Disponibile quando la squadra è collegata a una società");return}
  const r=await SB.from("campi").select("id,nome").eq("club_id",S.club).order("ordine");const C=r.data||[];
  socPannello(`<h2>Chiedi spostamento</h2><p class="snote">La richiesta arriva alla società, che la approva o ti propone un altro orario.</p>
   <div class="s2">${socF("msDa","Allenamento da spostare (data)","","date")}${socF("msDi","Ora attuale","","time")}</div>
   <div class="s2">${socF("msA","Nuova data",sOggi(),"date")}${socF("msAi","Nuova ora di inizio","","time")}</div>${socF("msAf","Nuova ora di fine","","time")}
   ${C.length?`<label class="sfld"><span>Campo</span><select id="msC">${C.map(c=>`<option value="${c.id}">${sEsc(c.nome)}</option>`).join("")}</select></label>`:""}
   ${socF("msM","Motivo","","text",'placeholder="Es. partita spostata, festività…"')}<div class="sacts"><button class="sp p wide" onclick="misChiediOk()">Invia richiesta</button></div>`)}
async function misChiediOk(){const row={team_id:S.team,da_data:socV("msDa")||null,da_inizio:socV("msDi")||null,a_data:socV("msA"),a_inizio:socV("msAi"),a_fine:socV("msAf"),a_campo_id:socV("msC")||null,motivo:socV("msM")||null};
  if(!row.a_data||!row.a_inizio||!row.a_fine){toast("Scrivi nuova data e orari");return}if(row.a_fine<=row.a_inizio){toast("L'ora di fine deve venire dopo l'inizio");return}
  const x=await socIns("richieste_spostamento",row);if(!x)return;socChiudiPannello();toast("Fatto: richiesta inviata alla società")}
