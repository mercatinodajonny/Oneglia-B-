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
  return `<div class="sazioni">${L.slice(0,3).map(([t,on])=>`<button onclick="socChiudiPannello();${on}"><span>${sEsc(t)}</span><span class="sch">›</span></button>`).join("")}</div>`}

SOC_VIEWS.campi=function(){const sub=SOC.sub.campi||"griglia";
  const tabs=socTabs("campi",[["griglia","Calendario"],["fissi","Orari fissi"],["richieste","Richieste"+(SOC.db.richieste.filter(q=>q.stato==="attesa").length?" ("+SOC.db.richieste.filter(q=>q.stato==="attesa").length+")":"")],["orari","Campi"]]);
  if(sub==="fissi")return socTesta("Campi","Gli allenamenti di ogni settimana",["+ Orario fisso","socFisso(null)"])+tabs+socFissi();
  if(sub==="richieste")return socTesta("Campi","Richieste di spostamento dei mister")+tabs+socRichieste();
  if(sub==="orari")return socTesta("Campi","Impianti, campi e chiusure",["+ Aggiungi campo","socCampoForm()"])+tabs+socOrari();
  return tabs+(sTel()?"":socAzioniMini())+(SOC.db.campi.length?"":`<div class="snocampi"><span>Non hai ancora inserito i campi dell'impianto.</span><button class="sp sm p" onclick="socCampoForm()">+ Aggiungi campo</button></div>`)+socGriglia()};
function socAzioniMini(){const h=socAzioni();if(h.includes("sazioni ok"))return "";const n=(h.match(/<button/g)||[]).length;
  return `<button class="sdasis" onclick="socPannello('<h2>Da sistemare</h2>'+socAzioni())">${sIc("avviso",18)}<span>${n} ${n===1?"cosa da sistemare":"cose da sistemare"}</span><span class="sch">›</span></button>`}

// ---------- Calendario stile Apple: Giorno / Settimana / Mese, striscia dei giorni, scorrimento con il dito, tocco sul vuoto = prenota
const CAL_H=60,CAL_DA=14,CAL_A=23,MESI=["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"],LETT=["","L","M","M","G","V","S","D"];
const sMeseAdd=(d,n)=>{const x=new Date(d+"T12:00"),g=x.getDate();x.setDate(1);x.setMonth(x.getMonth()+n);const ult=new Date(x.getFullYear(),x.getMonth()+1,0).getDate();x.setDate(Math.min(g,ult));return x.toISOString().slice(0,10)};
function calVai(n){const v=SOC.vista||"giorno",d=SOC.giorno||sOggi();SOC.giorno=v==="mese"?sMeseAdd(d,n):sAdd(d,v==="sett"?7*n:n);socRender()}
function calSwipe(e,fase){if(fase===0){SOC._sx=e.touches[0].clientX;SOC._sy=e.touches[0].clientY;return}const t=e.changedTouches[0],dx=t.clientX-SOC._sx,dy=t.clientY-SOC._sy;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)calVai(dx<0?1:-1)}
function calPack(L){L=L.slice().sort((a,b)=>a.ini-b.ini||b.fin-a.fin);let cl=[],end=-1;
  const chiudi=c=>{const col=[];c.forEach(o=>{let i=col.findIndex(f=>f<=o.ini);if(i<0){i=col.length;col.push(0)}col[i]=o.fin;o._c=i});c.forEach(o=>o._n=col.length)};
  L.forEach(o=>{if(cl.length&&o.ini>=end){chiudi(cl);cl=[];end=-1}cl.push(o);end=Math.max(end,o.fin)});if(cl.length)chiudi(cl);return L}
function calOcc(d,cid,meta){const f=cid||SOC.campoF||"tutti";return socOccupazioni(d).filter(o=>(f==="tutti"||o.campo_id===f)&&(!meta||!o.meta||o.meta===meta))}
function calCampoSett(){const C=SOC.db.campi;return C.find(c=>c.id===SOC.campoF)?SOC.campoF:(C[0]||{}).id}
function calCampo(id){return (SOC.db.campi.find(c=>c.id===id)||{nome:""}).nome}
function calEv(o,d,mini){const t0=CAL_DA*60,t1=CAL_A*60,a=Math.max(o.ini,t0),b=Math.min(o.fin,t1);if(b<=a)return "";
  const sq=o.team_id?sSquadra(o.team_id):null,vis=SOC.categoria==="tutte"||(sq&&sq.categoria_id===SOC.categoria);
  const st=`top:${(a-t0)/60*CAL_H}px;height:${Math.max(18,(b-a)/60*CAL_H-2)}px;left:calc(${o._c}*100%/${o._n});width:calc(100%/${o._n} - 3px)`;
  const dove=(SOC.campoF||"tutti")==="tutti"?calCampo(o.campo_id):"",meta=o.meta?" · metà "+o.meta:"";
  if(o.k==="q")return `<button class="aev rich" style="${st}" onclick="event.stopPropagation();SOC.sub.campi='richieste';socRender()"><b>Richiesta in attesa</b>${mini?"":`<small>${sEsc(sq?sq.nome:"")} · ${sHHMM(o.ini)}–${sHHMM(o.fin)}</small>`}</button>`;
  const cls=o.k==="p"?"pa":sFascia(o.team_id),tit=o.k==="p"?"Partita vs "+o.partita.avversario:(o.r&&sTipo(o.r.tipo)?sTipo(o.r.tipo)+" · ":"")+(sq?sq.nome:"");
  const sub=o.k==="p"?`${sHHMM(o.ora)} · riscaldamento dalle ${sHHMM(o.ini)}`:`${sHHMM(o.ini)}–${sHHMM(o.fin)}${dove?" · "+dove:""}${meta}`;
  return `<button class="aev ${cls} ${vis?"":"grigio"} ${o.doppio?"doppio":""} ${o.spostato?"sposta":""}" style="${st}" onclick="event.stopPropagation();socBloccoInfo('${d}','${o.id}')" aria-label="${sEsc(tit)}, ${sHHMM(o.ini)}–${sHHMM(o.fin)}"><b>${sEsc(tit)}</b>${mini?"":`<small>${sEsc(sub)}</small>`}${o.doppio?`<em>Doppio</em>`:""}</button>`}
function calChiuso(o){const t0=CAL_DA*60,t1=CAL_A*60,a=Math.max(o.ini,t0),b=Math.min(o.fin,t1);if(b<=a)return "";return `<div class="achiuso" style="top:${(a-t0)/60*CAL_H}px;height:${(b-a)/60*CAL_H}px"><span>Chiuso${(SOC.campoF||"tutti")==="tutti"?" · "+sEsc(calCampo(o.campo_id)):""}${o.c.motivo?" · "+sEsc(o.c.motivo):""}</span></div>`}
function calOra(d){if(d!==sOggi())return "";const n=new Date(),m=n.getHours()*60+n.getMinutes();if(m<CAL_DA*60||m>CAL_A*60)return "";return `<div class="anow" style="top:${(m-CAL_DA*60)/60*CAL_H}px"><i></i></div>`}
function calTocco(e,d,cid,meta){const r=e.currentTarget.getBoundingClientRect(),m=CAL_DA*60+Math.floor((e.clientY-r.top)/CAL_H*2)*30;socUnGiorno(null,{d,ini:sHHMM(m),fin:sHHMM(m+90),campo:cid||(SOC.campoF&&SOC.campoF!=="tutti"?SOC.campoF:null),meta:meta||null})}
function calColonna(d,mini,cid,meta){const O=calOcc(d,cid,meta);const ev=calPack(O.filter(o=>o.k!=="c"));
  return `<div class="acol" onclick="calTocco(event,'${d}'${cid?`,'${cid}','${meta||""}'`:""})" style="height:${(CAL_A-CAL_DA)*CAL_H}px">${O.filter(o=>o.k==="c").map(calChiuso).join("")}${ev.map(o=>calEv(o,d,mini)).join("")}${calOra(d)}</div>`}
function calOre(){return `<div class="aore">${Array.from({length:CAL_A-CAL_DA},(_,i)=>`<div style="height:${CAL_H}px"><span>${CAL_DA+i}:00</span></div>`).join("")}</div>`}
function socGriglia(){const d=SOC.giorno||sOggi(),v=SOC.vista||"giorno",oggi=sOggi(),x=new Date(d+"T12:00"),db=SOC.db;const lun=sAdd(d,1-sDow(d));
  const mese=MESI[x.getMonth()],anno=x.getFullYear(),vi=["giorno","sett","mese"].indexOf(v);
  const head=`<div class="acal-h"><h2><b>${mese[0].toUpperCase()+mese.slice(1)}</b> ${anno}</h2><div class="acal-nav">${sTel()?`<button class="acal-dots" onclick="SOC._altro=[['Cerca un orario libero','socCercaBuco()'],['Chiudi un campo','socChiudiCampo()'],['Stampa la settimana','socStampaSett()']];socAltroMenu()" aria-label="Altre azioni">${sIc("dots",20)}</button>`:""}<button class="acal-add" onclick="socNuovo('${d}')" aria-label="Prenota">+</button><button class="acal-ar" onclick="calVai(-1)" aria-label="Indietro">${'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>'}</button><button class="acal-oggi" onclick="SOC.giorno=sOggi();socRender()">Oggi</button><button class="acal-ar" onclick="calVai(1)" aria-label="Avanti"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></button></div></div>
   <div class="acal-bar"><div class="acal-seg" role="tablist" style="--i:${vi}"><i></i>${[["giorno","Giorno"],["sett","Settimana"],["mese","Mese"]].map(([k,l])=>`<button role="tab" aria-selected="${v===k}" class="${v===k?"on":""}" onclick="SOC.vista='${k}';socRender()">${l}</button>`).join("")}</div>
   </div>
   ${db.campi.length>1&&!(sTel()&&v!=="mese")?`<div class="acal-campi">${[...(v==="sett"?[]:[["tutti","Tutti i campi"]]),...db.campi.map(c=>[c.id,c.nome])].map(([k,l])=>`<button class="${(v==="sett"?calCampoSett():SOC.campoF||"tutti")===k?"on":""}" onclick="SOC.campoF='${k}';socRender()">${sEsc(l)}</button>`).join("")}</div>`:""}`;
  const dop=(v==="giorno"?[d]:[0,1,2,3,4,5,6].map(i=>sAdd(lun,i))).some(g=>calOcc(g).some(o=>o.doppio));
  const avviso=dop&&v!=="mese"&&!sTel()?`<p class="acal-dop">${sIc("x",14)} Ci sono orari sovrapposti, segnati "Doppio"</p>`:"";
  let body="";
  if(v==="giorno"&&sTel())body=calGiornoTel(d,lun,oggi);
  else if(v==="sett"&&sTel())body=calSettTel(d,lun,oggi);
  else if(v==="giorno"){body=`<div class="astrip">${[0,1,2,3,4,5,6].map(i=>{const g=sAdd(lun,i),n=new Date(g+"T12:00").getDate(),has=calOcc(g).some(o=>o.k!=="c");return `<button class="${g===d?"sel":""} ${g===oggi?"oggi":""}" onclick="SOC.giorno='${g}';socRender()"><span>${LETT[i+1]}</span><b>${n}</b><i class="${has?"on":""}"></i></button>`}).join("")}</div>
     <p class="acal-data">${sEsc(GIORNI_L[sDow(d)][0].toUpperCase()+GIORNI_L[sDow(d)].slice(1))} ${x.getDate()} ${mese} ${anno}</p>
     ${(()=>{const cols=[];db.campi.filter(c=>(SOC.campoF||"tutti")==="tutti"||c.id===SOC.campoF).sort((a,b)=>(a.ordine||0)-(b.ordine||0)).forEach(c=>{if(c.diviso){cols.push([c,"nord"]);cols.push([c,"sud"])}else cols.push([c,null])});if(!cols.length)cols.push([{id:null,nome:""},null]);
       const gt=`grid-template-columns:52px repeat(${cols.length},minmax(${cols.length>2?110:0}px,1fr))`;
       return `<div class="atl-wrap"><div class="atl-h" style="${gt}"><span></span>${cols.map(([c,m])=>`<b>${sEsc(c.nome)}${m?`<small>metà ${m}</small>`:""}</b>`).join("")}</div><div class="kgl multi" style="${gt}">${calOre()}${cols.map(([c,m])=>c.id?calColonna(d,cols.length>2&&sTel(),c.id,m):calColonna(d)).join("")}</div></div>`})()}`}
  else if(v==="sett"){body=`<div class="awk"><div class="awk-h"><span></span>${[0,1,2,3,4,5,6].map(i=>{const g=sAdd(lun,i);return `<button class="${g===oggi?"oggi":""} ${g===d?"sel":""}" onclick="SOC.giorno='${g}';SOC.vista='giorno';socRender()"><span>${LETT[i+1]}</span><b>${new Date(g+"T12:00").getDate()}</b></button>`}).join("")}</div>
     <div class="kgl wk">${calOre()}${[0,1,2,3,4,5,6].map(i=>calColonna(sAdd(lun,i),sTel(),calCampoSett())).join("")}</div></div>`}
  else{const p1=new Date(x.getFullYear(),x.getMonth(),1,12),pr=sAdd(p1.toISOString().slice(0,10),1-(p1.getDay()||7));
    body=`<div class="amese"><div class="amese-h">${[1,2,3,4,5,6,7].map(i=>`<span>${GIORNI[i]}</span>`).join("")}</div><div class="amese-g">${Array.from({length:42},(_,i)=>{const g=sAdd(pr,i),gd=new Date(g+"T12:00"),fuori=gd.getMonth()!==x.getMonth();
      const L=calOcc(g).filter(o=>o.k!=="c").sort((a,b)=>a.ini-b.ini),ch=calOcc(g).some(o=>o.k==="c");
      return `<button class="${fuori?"fuori":""} ${g===oggi?"oggi":""} ${g===d?"sel":""}" onclick="SOC.giorno='${g}';SOC.vista='giorno';socRender()"><b>${gd.getDate()}</b>${ch?`<small class="ch">Chiuso</small>`:""}<div class="amese-ev">${L.slice(0,3).map(o=>`<span class="${o.k==="p"?"pa":o.k==="q"?"rich":sFascia(o.team_id)}">${sEsc(o.k==="p"?"Partita":o.k==="q"?"Richiesta":sSquadra(o.team_id).nome)}</span>`).join("")}${L.length>3?`<span class="piu">+${L.length-3}</span>`:""}</div><div class="amese-dots">${L.slice(0,4).map(o=>`<i class="${o.k==="p"?"pa":o.k==="q"?"rich":sFascia(o.team_id)}"></i>`).join("")}</div></button>`}).join("")}</div></div>`}
  return `<div class="acal" ontouchstart="calSwipe(event,0)" ontouchend="calSwipe(event,1)">${head}${avviso}${body}
   ${sTel()?"":`<div class="aleg"><span><i class="f1"></i>Scuola calcio</span><span><i class="f2"></i>Giovanili</span><span><i class="f3"></i>Juniores</span><span><i class="f4"></i>Prima squadra</span><span><i class="pa"></i>Partita in casa</span></div>
   <div class="acal-foot"><button onclick="socCercaBuco()">${sIc("search",16)} Cerca un orario libero</button><button onclick="socChiudiCampo()">${sIc("x",16)} Chiudi un campo (lavori, maltempo)</button><button onclick="socStampaSett()">${sIc("print",16)} Stampa la settimana</button></div>`}</div>`}
function socBloccoInfo(d,id){const o=socOccupazioni(d).find(x=>x.id===id);if(!o)return;const sq=o.team_id?sSquadra(o.team_id):{nome:""};const c=SOC.db.campi.find(x=>x.id===o.campo_id)||{nome:""};
  if(o.k==="p"){socPannello(`<h2>Partita in casa</h2><p class="sinfo2">${sEsc(sq.nome)} contro ${sEsc(o.partita.avversario)}<br>${sEsc(sData(d))} alle ${sHHMM(o.ora)} · ${sEsc(c.nome)}</p><p class="snote">La partita si cambia dal calendario delle partite della squadra.</p>`);return}
  const r=o.r;if(r&&!sFisso(r)&&o.k==="r"){socUnGiorno(r.id);return}socPannello(`<h2>${sEsc(sq.nome)}</h2><p class="sinfo2">${sq.mister?"Mister: "+sEsc(sq.mister)+"<br>":""}${sEsc(GIORNI_L[sDow(d)])} ${sEsc(sData(d))} · ${sHHMM(o.ini)}–${sHHMM(o.fin)}<br>${sEsc(c.nome)}${o.meta?" · metà "+o.meta:""}${o.spostato?"<br>Spostato solo per questa data":""}</p>
   ${o.doppio?`<div class="swarn">Doppio: su questo campo c'è un'altra squadra nello stesso orario.</div>`:""}
   ${socSolaLettura()?"":`<div class="sacts"><button class="sp" onclick="socSpostaData('${d}','${r.id}')">Sposta</button><button class="sp" onclick="socAnnullaData('${d}','${r.id}')">Annulla questa data</button><button class="sp p wide" onclick="socFisso('${r.id}')">Cambia orario fisso</button></div>`}`)}
async function socAnnullaData(d,rid){if(!await sConferma("Annullare l'allenamento di "+sData(d)+"? Le altre date restano."))return;const e=await socIns("eccezioni_campo",{regola_id:rid,data:d,tipo:"annullato"});if(!e)return;SOC.db.eccezioni.push(e);socChiudiPannello();
  sFatto("Fatto: annullato il "+sData(d),async()=>{if(await socDel("eccezioni_campo",e.id)){SOC.db.eccezioni=SOC.db.eccezioni.filter(x=>x.id!==e.id);socRender()}});socRender()}
function socSpostaData(d,rid){const r=SOC.db.regole.find(x=>x.id===rid);const db=SOC.db;
  socPannello(`<h2>Sposta solo questa data</h2><p class="snote">Le altre date della regola non cambiano.</p>${socF("sdN","Nuovo giorno",d,"date")}<div class="s2">${socF("sdI","Dalle",r.inizio.slice(0,5),"time")}${socF("sdF","Alle",r.fine.slice(0,5),"time")}</div>
   <label class="sfld"><span>Campo</span><select id="sdC">${db.campi.map(c=>`<option value="${c.id}" ${c.id===r.campo_id?"selected":""}>${sEsc(c.nome)}</option>`).join("")}</select></label>
   <label class="sfld"><span>Metà</span><select id="sdM"><option value="">Campo intero</option><option value="nord" ${r.meta==="nord"?"selected":""}>Metà nord</option><option value="sud" ${r.meta==="sud"?"selected":""}>Metà sud</option></select></label>
   <div class="sacts"><button class="sp p wide" onclick="socSpostaSalva('${d}','${rid}')">Sposta</button></div>`)}
async function socSpostaSalva(d,rid){const n=socV("sdN"),i=socV("sdI"),f=socV("sdF"),c=socV("sdC"),m=socV("sdM")||null;if(!n||!i||!f||sMin(f)<=sMin(i)){toast("Controlla giorno e orario");return}
  if(!socLibero(n,c,m,sMin(i),sMin(f),rid)&&!await sConferma("In quell'orario il campo è già occupato: verrà segnato come Doppio. Spostare lo stesso?"))return;
  const e=await socIns("eccezioni_campo",{regola_id:rid,data:d,tipo:"spostato",nuova_data:n,inizio:i,fine:f,campo_id:c,meta:m});if(!e)return;SOC.db.eccezioni.push(e);socChiudiPannello();
  sFatto("Fatto: spostato al "+sData(n),async()=>{if(await socDel("eccezioni_campo",e.id)){SOC.db.eccezioni=SOC.db.eccezioni.filter(x=>x.id!==e.id);socRender()}});socRender()}
// prenotazione ricorrente (regola fissa per la stagione)
function socPrenota(rid,pre){pre=pre||{};const db=SOC.db,r=rid?db.regole.find(x=>x.id===rid):null,st=db.stagioni.find(s=>s.id===SOC.stagione)||{};const sq=socSquadreCat("tutte");
  if(!db.campi.length){socCampoForm();return}if(!sq.length){toast("Prima aggiungi le squadre nella sezione Società");return}
  socPannello(`<h2>${r?"Modifica regola":"Prenota campo"}</h2><p class="snote">Vale per tutte le date tra "dal" e "al": il calendario le calcola da solo.</p>
   <label class="sfld"><span>Squadra</span><select id="spT">${sq.map(t=>`<option value="${t.id}" ${r&&r.team_id===t.id?"selected":""}>${sEsc(t.nome)}</option>`).join("")}</select></label>
   <div class="sfld"><span>Giorni</span><div class="sgiorni">${[1,2,3,4,5,6,7].map(g=>`<label><input type="checkbox" value="${g}" class="spG" ${(r&&r.giorni.includes(g))||pre.g===g?"checked":""}><span>${GIORNI[g]}</span></label>`).join("")}</div></div>
   <div class="s2">${socF("spI","Dalle",r?r.inizio.slice(0,5):pre.ini||"18:00","time")}${socF("spF","Alle",r?r.fine.slice(0,5):pre.ini?sHHMM(sMin(pre.ini)+90):"19:30","time")}</div>
   <label class="sfld"><span>Campo</span><select id="spC">${db.campi.map(c=>`<option value="${c.id}" ${(r&&r.campo_id===c.id)||pre.campo===c.id?"selected":""}>${sEsc(c.nome)}${c.diviso?" (diviso)":""}</option>`).join("")}</select></label>
   <label class="sfld"><span>Metà del campo</span><select id="spM"><option value="">Campo intero</option><option value="nord" ${r&&r.meta==="nord"?"selected":""}>Metà nord</option><option value="sud" ${r&&r.meta==="sud"?"selected":""}>Metà sud</option></select></label>
   <div class="s2">${socF("spD","Dal",r?r.dal:pre.dal||(st.inizio&&st.inizio>sOggi()?st.inizio:sOggi()),"date")}${socF("spA","Al",r?r.al:(st.fine||sAdd(sOggi(),180)),"date")}</div>
   <label class="sfld"><span>Orario</span><select id="spP"><option value="tutto">Tutta la stagione</option><option value="invernale" ${r&&r.periodo==="invernale"?"selected":""}>Orario invernale</option><option value="estivo" ${r&&r.periodo==="estivo"?"selected":""}>Orario estivo</option></select></label>
   <div class="sacts">${r?`<button class="sp r" onclick="socRegolaElimina('${r.id}')">Elimina regola</button>`:""}<button class="sp p wide" onclick="socPrenotaSalva(${r?`'${r.id}'`:"null"})">${r?"Salva regola":"Prenota"}</button></div>`)}
async function socPrenotaSalva(rid){const g=[...document.querySelectorAll(".spG:checked")].map(x=>+x.value);const row={team_id:socV("spT"),giorni:g,inizio:socV("spI"),fine:socV("spF"),campo_id:socV("spC"),meta:socV("spM")||null,dal:socV("spD"),al:socV("spA"),periodo:socV("spP")};
  if(!g.length){toast("Scegli almeno un giorno");return}if(sMin(row.fine)<=sMin(row.inizio)){toast("L'orario di fine deve venire dopo l'inizio");return}if(!row.dal||!row.al||row.al<row.dal){toast("Controlla le date dal / al");return}
  // controllo dei conflitti sulle prossime 8 settimane della regola
  let conf=0;for(let d=row.dal,i=0;d<=row.al&&i<56;d=sAdd(d,1),i++)if(g.includes(sDow(d))&&!socLibero(d,row.campo_id,row.meta,sMin(row.inizio),sMin(row.fine),rid))conf++;
  if(conf&&!await sConferma(`In ${conf} ${conf===1?"data":"date"} il campo è già occupato: verranno segnate come Doppio. Salvare lo stesso?`))return;
  if(rid){const prima={...SOC.db.regole.find(x=>x.id===rid)};if(!await socUpd("regole_campo",rid,row))return;Object.assign(SOC.db.regole.find(x=>x.id===rid),row);socChiudiPannello();
    sFatto("Fatto: regola aggiornata",async()=>{const {id,club_id,created_at,creato_da,...old}=prima;if(await socUpd("regole_campo",rid,old)){Object.assign(SOC.db.regole.find(x=>x.id===rid),old);socRender()}});socRender();return}
  const r=await socIns("regole_campo",row);if(!r)return;SOC.db.regole.push(r);socChiudiPannello();sFatto("Fatto: campo prenotato",async()=>{if(await socDel("regole_campo",r.id)){SOC.db.regole=SOC.db.regole.filter(x=>x.id!==r.id);socRender()}});socRender()}
async function socRegolaElimina(id){if(!await sConferma("Eliminare questa regola? Spariscono tutte le sue date dal calendario."))return;if(!await socDel("regole_campo",id))return;SOC.db.regole=SOC.db.regole.filter(x=>x.id!==id);socChiudiPannello();toast("Regola eliminata");socRender()}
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
  return (A.length?A.map(card).join(""):`<div class="sempty"><b>Nessuna richiesta da decidere</b><p>Quando un mister chiede un campo (spostamento, allenamento in più, amichevole), la richiesta arriva qui.</p></div>`)+(St.length?`<h3 class="sh3">Storico</h3>${St.slice(0,30).map(card).join("")}`:"")}
function socMiniGriglia(q){const O=socOccupazioni(q.a_data).filter(o=>o.campo_id===q.a_campo_id&&o.k!=="q"),a=sMin(q.a_inizio),b=sMin(q.a_fine),t0=Math.max(0,a-120),t1=b+120,W=t1-t0;
  return `<div class="smini" aria-hidden="true">${O.map(o=>`<i style="left:${Math.max(0,(o.ini-t0)/W*100)}%;width:${Math.max(2,(Math.min(o.fin,t1)-Math.max(o.ini,t0))/W*100)}%"></i>`).join("")}<b style="left:${(a-t0)/W*100}%;width:${(b-a)/W*100}%"></b><span style="left:0">${sHHMM(t0)}</span><span style="right:0">${sHHMM(t1)}</span></div>`}
async function socRichDecidi(id,stato){const db=SOC.db,q=db.richieste.find(x=>x.id===id);if(!q)return;let risposta=null;
  if(stato==="rifiutata"){risposta=await sDomanda("Perché la rifiuti? Il mister lo leggerà.");if(!risposta)return}
  if(stato==="proposta"){risposta=await sDomanda("Quale orario proponi? (es. giovedì 18:30 campo B)");if(!risposta)return}
  if(stato==="approvata"){// ricontrollo: il campo deve essere ancora libero
    if(!socLibero(q.a_data,q.a_campo_id,q.a_meta,sMin(q.a_inizio),sMin(q.a_fine),q.regola_id)){toast("Il campo non è più libero in quell'orario: proponi un altro orario");return}
    if(q.regola_id&&q.da_data){const e=await socIns("eccezioni_campo",{regola_id:q.regola_id,data:q.da_data,tipo:"spostato",nuova_data:q.a_data,inizio:q.a_inizio,fine:q.a_fine,campo_id:q.a_campo_id,meta:q.a_meta});if(!e)return;db.eccezioni.push(e)}
    else{const r=await socIns("regole_campo",{tipo:/^Amichevole/.test(q.motivo||"")?"amichevole":/^Torneo/.test(q.motivo||"")?"evento":"allenamento",team_id:q.team_id,giorni:[sDow(q.a_data)],inizio:q.a_inizio,fine:q.a_fine,campo_id:q.a_campo_id,meta:q.a_meta,dal:q.a_data,al:q.a_data});if(!r)return;db.regole.push(r)}}
  const row={stato,risposta,deciso_il:new Date().toISOString(),deciso_da:(S.member&&S.member.email)||null};if(!await socUpd("richieste_spostamento",id,row))return;Object.assign(q,row);socRender();
  const sq=sSquadra(q.team_id),txt=`Richiesta di spostamento ${sq.nome}: ${stato==="approvata"?"approvata":stato==="rifiutata"?"rifiutata":"proposto un altro orario"} (${sGiorno(q.a_data)} ${q.a_inizio.slice(0,5)}).${risposta?" "+risposta:""}`;
  socPannello(`<h2>Fatto</h2><p class="sinfo2">${sEsc(txt)}</p><p class="snote">Il mister lo vede nella sua area. Puoi avvisarlo anche su WhatsApp.</p><div class="sacts"><a class="sp p wide" href="${waHref("",txt)}" target="_blank" rel="noopener">Avvisa su WhatsApp</a></div>`)}

// ---------- campi e orari
function socOrari(){const db=SOC.db;const R=db.regole.slice().sort((a,b)=>sSquadra(a.team_id).nome.localeCompare(sSquadra(b.team_id).nome));
  return `<h3 class="sh3">Campi</h3><div class="slist">${db.campi.map(c=>`<div class="srow"><b>${sEsc(c.nome)}</b><span>${sEsc([c.impianto,c.tipo?"a "+c.tipo:"",c.diviso?"diviso in due metà":"intero",c.illuminazione?"illuminato":"senza luci"].filter(Boolean).join(" · "))}</span><button class="sp sm" onclick="socCampoForm('${c.id}')">Modifica</button></div>`).join("")||`<p class="snote">Nessun campo.</p>`}</div>
   <h3 class="sh3">Chiusure</h3><div class="slist">${db.chiusure.map(c=>`<div class="srow"><b>${sEsc((db.campi.find(x=>x.id===c.campo_id)||{nome:"Tutti i campi"}).nome)}</b><span>${sEsc(sData(c.dal))}${c.al!==c.dal?" – "+sEsc(sData(c.al)):""}${c.motivo?" · "+sEsc(c.motivo):""}</span><button class="sp sm r" onclick="socChiusuraTogli('${c.id}')">Togli</button></div>`).join("")||`<p class="snote">Nessuna chiusura.</p>`}</div>
   <div class="sacts"><button class="sp" onclick="socChiudiCampo()">Chiudi campo</button><button class="sp" onclick="socCopiaStagione()">Copia sulla stagione nuova</button></div>`}
function socCampoForm(id){const c=id?SOC.db.campi.find(x=>x.id===id):{};socPannello(`<h2>${id?"Modifica campo":"Aggiungi campo"}</h2>${socF("cfN","Nome del campo",c.nome||"","text",'placeholder="Es. Campo A"')}${socF("cfI","Impianto",c.impianto||"","text",'placeholder="Es. Stadio comunale"')}
  <label class="sfld"><span>Tipo</span><select id="cfT">${["11","9","7","5"].map(t=>`<option value="${t}" ${c.tipo===t?"selected":""}>Calcio a ${t}</option>`).join("")}</select></label>
  <label class="schk"><input type="checkbox" id="cfD" ${c.diviso?"checked":""}><span>Diviso in due metà (nord e sud)</span></label><label class="schk"><input type="checkbox" id="cfL" ${c.illuminazione!==false?"checked":""}><span>Illuminato</span></label>
  <div class="sacts">${id?`<button class="sp r" onclick="socCampoTogli('${id}')">Elimina campo</button>`:""}<button class="sp p wide" onclick="socCampoSalva(${id?`'${id}'`:"null"})">Salva</button></div>`)}
async function socCampoSalva(id){const row={nome:socV("cfN"),impianto:socV("cfI"),tipo:socV("cfT"),diviso:socV("cfD"),illuminazione:socV("cfL")};if(!row.nome){toast("Scrivi il nome del campo");return}
  if(id){if(!await socUpd("campi",id,row))return;Object.assign(SOC.db.campi.find(x=>x.id===id),row)}else{const c=await socIns("campi",{...row,ordine:SOC.db.campi.length});if(!c)return;SOC.db.campi.push(c)}socChiudiPannello();toast("Fatto: campo salvato");socRender()}
async function socCampoTogli(id){if(!await sConferma("Eliminare questo campo e tutte le sue prenotazioni?"))return;if(!await socDel("campi",id))return;SOC.db.campi=SOC.db.campi.filter(x=>x.id!==id);SOC.db.regole=SOC.db.regole.filter(x=>x.campo_id!==id);socChiudiPannello();toast("Campo eliminato");socRender()}
async function socChiusuraTogli(id){if(!await sConferma("Togliere questa chiusura?"))return;if(!await socDel("chiusure_campo",id))return;SOC.db.chiusure=SOC.db.chiusure.filter(x=>x.id!==id);toast("Chiusura tolta");socRender()}
async function socCopiaStagione(){const db=SOC.db,st=db.stagioni.find(s=>s.id===SOC.stagione);if(!st){toast("Nessuna stagione");return}
  const R=db.regole.filter(r=>r.dal>=st.inizio&&r.al<=st.fine);if(!R.length){toast("Nessuna regola da copiare in questa stagione");return}
  if(!await sConferma(`Copiare ${R.length} regole sulla stagione successiva (stessi giorni e orari, un anno dopo)?`))return;const piu=d=>{const x=new Date(d+"T12:00");x.setFullYear(x.getFullYear()+1);return x.toISOString().slice(0,10)};
  let n=0;for(const r of R){const {id,club_id,created_at,creato_da,...row}=r;const x=await socIns("regole_campo",{...row,dal:piu(r.dal),al:piu(r.al)});if(x){db.regole.push(x);n++}}toast(`Fatto: ${n} regole copiate`);socRender()}
function socStampaSett(){const db=SOC.db,d=SOC.giorno||sOggi(),lun=sAdd(d,1-sDow(d)),club=db.club||{};
  const pag=db.campi.map(c=>`<section><header>${club.stemma?`<img src="${sEsc(club.stemma)}" alt="">`:""}<div><b>${sEsc(club.nome||"")}</b><span>${sEsc(c.nome)} · settimana dal ${sEsc(sData(lun))} al ${sEsc(sData(sAdd(lun,6)))}</span></div></header>
    <table><tr>${[0,1,2,3,4,5,6].map(i=>`<th>${sEsc(sGiorno(sAdd(lun,i)))}</th>`).join("")}</tr><tr>${[0,1,2,3,4,5,6].map(i=>{const g=sAdd(lun,i);return `<td>${socOccupazioni(g).filter(o=>o.campo_id===c.id).sort((a,b)=>a.ini-b.ini).map(o=>`<p><b>${sHHMM(o.ini)}–${sHHMM(o.fin)}</b> ${o.k==="c"?"Chiuso":o.k==="p"?"Partita vs "+sEsc(o.partita.avversario):o.k==="q"?"Richiesta":sEsc(sSquadra(o.team_id).nome)}${o.meta?" (metà "+o.meta+")":""}</p>`).join("")||"—"}</td>`}).join("")}</tr></table></section>`).join("");
  const w=window.open("","_blank");if(!w){toast("Consenti le finestre per stampare");return}
  w.document.write(`<!doctype html><html lang="it"><head><meta charset="utf-8"><title>Campi · settimana</title><style>@page{size:A4 landscape;margin:12mm}body{font:12px -apple-system,BlinkMacSystemFont,"SF Pro Text","Helvetica Neue",system-ui,sans-serif;color:#14181F}section{page-break-after:always}header{display:flex;gap:10px;align-items:center;margin-bottom:10px}header img{width:40px;height:40px;object-fit:contain}header b{display:block;font-size:16px}table{width:100%;border-collapse:collapse;table-layout:fixed}th,td{border:1px solid #E4E7EC;padding:6px;vertical-align:top;text-align:left}th{background:#F5F6F8}p{margin:0 0 4px}</style></head><body>${pag}<script>print()<\/script></body></html>`);w.document.close()}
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

// ---------- Giorno da telefono: una colonna con le ore, card leggibili, filtri per tipo, riepilogo in fondo
function calTipoOcc(o){return o.k==="p"?"par":o.k==="q"?"ric":(o.r&&o.r.tipo&&o.r.tipo!=="allenamento")||(o.tipo&&o.tipo!=="allenamento")?"eve":"all"}
const CAL_IC={all:'<path d="M12 4l5 15H7z"/><path d="M4 20h16"/>',par:'<circle cx="12" cy="12" r="8.5"/><path d="M12 8l3 2.2-1.1 3.6h-3.8L9 10.2z"/>',eve:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M8 3v4M16 3v4M3.5 10h17"/>',ric:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',campo:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14"/><circle cx="12" cy="12" r="2.5"/>'};
const calI=(k,z)=>`<svg viewBox="0 0 24 24" width="${z||20}" height="${z||20}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CAL_IC[k]}</svg>`;
function calGiornoTel(d,lun,oggi){const x=new Date(d+"T12:00"),F=SOC.tipoF||"tutte";
  const strip=`<div class="kgstrip">${[0,1,2,3,4,5,6].map(i=>{const g=sAdd(lun,i),n=new Date(g+"T12:00").getDate(),has=calOcc(g).some(o=>o.k!=="c")||calPartiteFuori(g).length;return `<button class="${g===d?"sel":""} ${g===oggi?"oggi":""}" onclick="SOC.giorno='${g}';socRender()"><span>${GIORNI[i+1]}</span><b>${n}</b><i class="${has?"on":""}"></i></button>`}).join("")}</div>`;
  const tutte=calOcc(d),ch=tutte.filter(o=>o.k==="c"),O=tutte.filter(o=>o.k!=="c").sort((a,b)=>a.ini-b.ini);
  const PF=calPartiteFuori(d);const cnt=k=>O.filter(o=>calTipoOcc(o)===k).length+(k==="par"?PF.length:0),campi=new Set(O.map(o=>o.campo_id).filter(Boolean)).size;
  const V=O.filter(o=>F==="tutte"||calTipoOcc(o)===F);
  const tit=GIORNI_L[sDow(d)][0].toUpperCase()+GIORNI_L[sDow(d)].slice(1)+" "+x.getDate()+" "+MESI[x.getMonth()];
  const filtri=`<div class="kgf">${[["tutte","Tutte",""],["all","Allenamenti","all"],["par","Partite","par"],["eve","Eventi","eve"]].map(([k,l,i])=>`<button class="${F===k?"on":""}" onclick="SOC.tipoF='${k}';socRender()">${i?calI(i,17):""}${l}</button>`).join("")}</div>`;
  const card=o=>{const t=calTipoOcc(o),sq=o.team_id?sSquadra(o.team_id):null;
    const nm=t==="par"?"Partita vs "+(o.partita&&o.partita.avversario||""):t==="ric"?"Richiesta in attesa":(t==="eve"?(sTipo(o.r&&o.r.tipo)||"Evento"):"Allenamento")+(sq?" – "+sq.nome:"");
    const dove=[calCampo(o.campo_id),o.meta?"metà "+o.meta:""].filter(Boolean).join(" · ");
    const fn=t==="ric"?"SOC.sub.campi='richieste';socRender()":`socBloccoInfo('${d}','${o.id}')`;
    return `<button class="kgc ${t}" onclick="${fn}"><span class="kgci">${calI(t,22)}</span><span class="kgct"><b>${sEsc(nm)}</b><small>${sHHMM(o.ini)}–${sHHMM(o.fin)}${dove?" · "+sEsc(dove):""}</small></span>${o.doppio?`<em class="kgdop" title="Stesso orario di un altro allenamento" aria-label="Stesso orario di un altro allenamento">!</em>`:""}</button>`};
  const PV=F==="tutte"||F==="par"?PF:[];const sqN=id=>sSquadra(id).nome;
  const parte=PV.length?`<div class="kgcampo"><div class="kgch">${calI("par",18)}<b>Partite</b><span>${PV.length}</span></div>${PV.map(p=>`<div class="kgc par"><span class="kgtm"><b>${p.ora?sEsc(p.ora.slice(0,5)):"—"}</b><small>${p.ora?"":"ora da<br>definire"}</small></span><span class="kgct"><b>${sEsc(sqN(p.team_id))} ${p.casa?"vs":"@"} ${sEsc(p.avversario||"")}</b><small>${p.casa?"In casa":"In trasferta"}${p.camp&&p.camp!==sqN(p.team_id)?" · "+sEsc(p.camp):""}${p.gf!=null&&p.gf!==""?" · finita "+sEsc(p.gf)+"–"+sEsc(p.gs):""}</small></span><span class="kgci">${calI("par",20)}</span></div>`).join("")}</div>`:"";
  let corpo="";
  if(!V.length&&!PV.length)corpo=`<div class="kgv">${calI("eve",36)}<b>${F==="tutte"?"Nessuna attività":"Niente in questo giorno"}</b><p>${ch.length?"I campi sono chiusi: "+ch.map(c=>sEsc(calCampo(c.campo_id))).join(", ")+".":"Tocca + per prenotare un campo."}</p></div>`;
  else if(V.length){const campi=[...new Set(V.map(o=>(o.campo_id||"")+"|"+(o.meta||"")))].sort((x,y)=>{const m=k=>Math.min(...V.filter(o=>(o.campo_id||"")+"|"+(o.meta||"")===k).map(o=>o.ini));return m(x)-m(y)||x.localeCompare(y)});
    corpo=campi.map(k=>{const [cid,meta]=k.split("|");const L=V.filter(o=>(o.campo_id||"")===cid&&(o.meta||"")===meta);
      const slot={};L.forEach(o=>{const t=calTipoOcc(o),key=o.ini+"-"+o.fin+"-"+(t==="par"||t==="ric"?o.id:t);(slot[key]=slot[key]||[]).push(o)});
      const cards=Object.values(slot).sort((x,y)=>x[0].ini-y[0].ini).map(G=>{const o=G[0],t=calTipoOcc(o);
        const nm=t==="par"?"Partita vs "+(o.partita&&o.partita.avversario||""):t==="ric"?"Richiesta in attesa":t==="eve"?(sTipo(o.r&&o.r.tipo)||"Evento"):"Allenamento";
        const sq=G.map(x=>x.team_id?sSquadra(x.team_id).nome:"").filter(Boolean);
        const fn=t==="ric"?"SOC.sub.campi='richieste';socRender()":G.length===1?`socBloccoInfo('${d}','${o.id}')`:`calSlot('${d}','${G.map(x=>x.id).join(",")}')`;
        return `<button class="kgc ${t}" onclick="${fn}"><span class="kgtm"><b>${sHHMM(o.ini)}</b><small>${sHHMM(o.fin)}</small></span><span class="kgct"><b>${sEsc(nm)}</b><small>${sEsc(sq.join(" · ")||"")}</small>${G.length>1?`<em class="kginsieme">${G.length} squadre insieme</em>`:""}</span><span class="kgci">${calI(t,20)}</span></button>`}).join("");
      return `<div class="kgcampo"><div class="kgch">${calI("campo",18)}<b>${sEsc(calCampo(cid)||"Senza campo")}${meta?` <small>· metà ${sEsc(meta)}</small>`:""}</b><span>${L.length}</span></div>${cards}</div>`}).join("")}
  const rie=`<div class="kgr">${[["all",cnt("all"),"Allenamenti"],["par",cnt("par"),"Partite"],["eve",cnt("eve"),"Eventi"],["campo",campi,"Campi occupati"]].map(([i,n,l])=>`<div class="${n&&i==="all"?"on":""}">${calI(i,20)}<span><b>${n}</b>${l}</span></div>`).join("")}</div>`;
  const tot=O.length+PF.length;return strip+`<div class="kgd"><h3>${sEsc(tit)}</h3><span>${calI("eve",15)} ${tot} attività</span></div>`+filtri+parte+corpo+(tot?rie:"")}

function calSlot(d,ids){const L=ids.split(",").map(id=>calOcc(d).find(o=>o.id===id)).filter(Boolean);socPannello(`<h2>${sHHMM(L[0].ini)}–${sHHMM(L[0].fin)}</h2><p class="snote">${sEsc(calCampo(L[0].campo_id))}${L[0].meta?" · metà "+sEsc(L[0].meta):""}</p><div class="slist saltro">${L.map(o=>`<button class="srow" onclick="socChiudiPannello();socBloccoInfo('${d}','${o.id}')"><b>${sEsc(o.team_id?sSquadra(o.team_id).nome:"Attività")}</b><span class="sch">›</span></button>`).join("")}</div>`)}

// ---------- partite dai calendari ufficiali, aggiunte da sole al calendario della società
function socClubKey(n){return tkey(String(n||"").toLowerCase().replace(/\(.*?\)/g," ").replace(/\b(a\.?s\.?d\.?|s\.?s\.?d\.?|u\.?s\.?d?\.?|a\.?c\.?|f\.?c\.?|calcio|polisportiva|sporting|club|football|asd|ssd|srl|19\d\d|20\d\d)\b/g," "))}
function socCatMatch(nome,c){const t=(c.categoria||"").toLowerCase(),n=String(nome||"").toLowerCase();if(/femminil/.test(t)!==/femminil/.test(n))return false;if(/calcio a 5|futsal/.test(t))return /calcio a 5|futsal/.test(n);
  if(/junior/.test(n))return /junior/.test(t);
  let u=(n.match(/under\s*(\d+)/)||[])[1];if(!u&&/allievi/.test(n))u="17";if(!u&&/giovanissimi/.test(n))u="15";
  if(u)return t.includes("under "+u)||(u==="17"&&/allievi/.test(t))||(u==="15"&&/giovanissimi/.test(t));
  if(/junior/.test(n))return /junior/.test(t);
  if(/esordienti|pulcini|piccoli|primi calci|scuola/.test(n))return false;
  return campLiv(c)<=8&&!/under|junior|allievi|giovanissimi/.test(t)}
async function socAutoPartite(){const db=SOC.db;SOC._autoDb=db;if(!db||db.demo)return;let C;try{C=await pubLoad()}catch(e){return}if(!C||!C.length||SOC.db!==db)return;
  const ck=socClubKey((db.club&&db.club.nome)||S.clubName);if(ck.length<4)return;const nos=k=>k&&(k===ck||(k.length>=4&&(k.startsWith(ck)||ck.startsWith(k))));
  const gia=new Set(db.tutte.map(p=>p.team_id+"|"+p.data));let n=0;
  (db.squadre||[]).filter(s=>!SOC.stagione||!s.season_id||s.season_id===SOC.stagione).forEach(s=>{const cat=(db.categorie.find(x=>x.id===s.categoria_id)||{}).nome||"";
    C.filter(c=>socCatMatch(cat+" "+s.nome,c)).forEach(c=>{const d=c.dati||{};[...(d.risultati||[]),...(d.programma||[])].forEach(m=>{const hc=nos(tkey(m.casa)),ho=nos(tkey(m.ospite));if(!(hc||ho)||!m.data||gia.has(s.id+"|"+m.data))return;gia.add(s.id+"|"+m.data);
      const p={team_id:s.id,data:m.data,ora:m.ora||"",avversario:hc?m.ospite:m.casa,casa:hc,gf:m.gc==null?null:(hc?m.gc:m.go),gs:m.gc==null?null:(hc?m.go:m.gc),auto:true,camp:campNome(c).n};db.tutte.push(p);if(hc)db.partite.push({team_id:s.id,data:m.data,ora:m.ora||"",avversario:m.ospite,luogo:"",auto:true});n++})})});
  if(n&&SOC.db===db)socRender()}

function calPartiteFuori(d){const casa=socCampoPartite();return (SOC.db.tutte||[]).filter(p=>p.data===d&&!(p.casa&&p.ora&&casa)&&(SOC.categoria==="tutte"||sSquadra(p.team_id).categoria_id===SOC.categoria)).sort((a,b)=>(a.ora||"99").localeCompare(b.ora||"99"))}

// ---------- Settimana da telefono: un giorno sotto l'altro, righe compatte
function calSettTel(d,lun,oggi){const sqN=id=>sSquadra(id).nome;
  return `<div class="kgw">${[0,1,2,3,4,5,6].map(i=>{const g=sAdd(lun,i),x=new Date(g+"T12:00");
    const O=calOcc(g).filter(o=>o.k!=="c"&&o.k!=="p").sort((a,b)=>a.ini-b.ini),ch=calOcc(g).filter(o=>o.k==="c");
    const slot={};O.forEach(o=>{const t=calTipoOcc(o),k=o.ini+"-"+o.fin+"-"+(o.campo_id||"")+"-"+(o.meta||"")+"-"+(t==="ric"?o.id:t);(slot[k]=slot[k]||[]).push(o)});
    const righe=Object.values(slot).map(G=>{const o=G[0],t=calTipoOcc(o);return {ini:o.ini,h:`<div class="kgwr ${t}"><span class="kgwt">${sHHMM(o.ini)}<small>${sHHMM(o.fin)}</small></span><span class="kgwx"><b>${t==="ric"?"Richiesta in attesa":t==="eve"?sEsc(sTipo(o.r&&o.r.tipo)||"Evento"):"Allenamento"}</b><small>${sEsc(G.map(x=>x.team_id?sqN(x.team_id):"").filter(Boolean).join(" · "))}${o.campo_id?" — "+sEsc(calCampo(o.campo_id))+(o.meta?" metà "+sEsc(o.meta):""):""}</small></span></div>`}});
    const casa=socCampoPartite();(SOC.db.tutte||[]).filter(p=>p.data===g&&(SOC.categoria==="tutte"||sSquadra(p.team_id).categoria_id===SOC.categoria)).forEach(p=>righe.push({ini:p.ora?sMin(p.ora):9999,h:`<div class="kgwr par"><span class="kgwt">${p.ora?sEsc(p.ora.slice(0,5)):"—"}<small>${p.ora?"partita":"da definire"}</small></span><span class="kgwx"><b>${sEsc(sqN(p.team_id))} ${p.casa?"vs":"@"} ${sEsc(p.avversario||"")}</b><small>${p.casa?"In casa":"In trasferta"}</small></span></div>`}));
    righe.sort((a,b)=>a.ini-b.ini);
    const lab=GIORNI_L[sDow(g)][0].toUpperCase()+GIORNI_L[sDow(g)].slice(1)+" "+x.getDate();
    return `<div class="kgwd${g===oggi?" oggi":""}"><button class="kgwh" onclick="SOC.giorno='${g}';SOC.vista='giorno';socRender()"><b>${lab}</b>${g===oggi?"<em>Oggi</em>":""}<span>${righe.length?righe.length+(righe.length===1?" attività":" attività"):ch.length?"Campi chiusi":"Libero"}</span><span class="sch">›</span></button>${righe.map(r=>r.h).join("")}</div>`}).join("")}</div>`}
