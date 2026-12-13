/* Orari fissi (tutte le settimane, per tutta la stagione), prenotazioni di un giorno solo, ricerca degli orari liberi.
   Usato dalla società (Campi) e dal mister (Allenamenti). Gli orari fissi sono regole: il calendario calcola le date da solo. */
"use strict";
const TIPI_GIORNO=[["allenamento","Allenamento in più"],["amichevole","Amichevole"],["evento","Torneo o evento"],["altro","Altro"]];
const sTipo=t=>({amichevole:"Amichevole",evento:"Torneo o evento",altro:"Altro"})[t]||"";
const sFisso=r=>r.dal!==r.al;
const sStag=()=>SOC.db.stagioni.find(s=>s.id===SOC.stagione)||SOC.db.stagioni.find(s=>s.attiva)||{inizio:sOggi(),fine:sAdd(sOggi(),300)};
const sGiorniTxt=g=>g.slice().sort().map(x=>GIORNI[x]).join(" · ");
const sCampoNome=(id,meta)=>((SOC.db.campi.find(c=>c.id===id)||{}).nome||"Campo")+(meta?" · metà "+meta:"");
function sValidita(r){const st=sStag();if(r.dal<=st.inizio&&r.al>=st.fine)return "Tutta la stagione";if(r.dal<=sOggi()&&r.al>=st.fine)return "Fino a fine stagione";return "Dal "+sData(r.dal)+" al "+sData(r.al)}
// squadre che può gestire chi sta usando l'app: la società tutte, il mister la sua
const socSquadreMie=()=>socAttiva()?socSquadreCat("tutte"):SOC.db.squadre.filter(t=>t.id===S.team);

// ---------- scheda "Orari fissi" della società
function socFissi(){const db=SOC.db,oggi=sOggi(),sq=socSquadreCat(SOC.categoria);
  const R=db.regole.filter(r=>sFisso(r)&&r.al>=oggi&&sq.some(t=>t.id===r.team_id));
  const sett=[1,2,3,4,5,6,7].map(g=>{const L=R.filter(r=>r.giorni.includes(g)&&r.dal<=sAdd(oggi,6)).sort((a,b)=>a.inizio.localeCompare(b.inizio));
    return `<div class="fsday"><b>${GIORNI_L[g][0].toUpperCase()+GIORNI_L[g].slice(1)}</b><div>${L.length?L.map(r=>`<button class="fschip ${sFascia(r.team_id)}" onclick="socFisso('${r.id}')"><b>${r.inizio.slice(0,5)}–${r.fine.slice(0,5)}</b><span>${sEsc(sSquadra(r.team_id).nome)}</span><small>${sEsc(sCampoNome(r.campo_id,r.meta))}</small></button>`).join(""):`<span class="fsvuoto">Nessun allenamento</span>`}</div></div>`}).join("");
  const perSq=sq.map(t=>{const L=R.filter(r=>r.team_id===t.id).sort((a,b)=>a.dal.localeCompare(b.dal));
    return `<div class="scard fssq"><div class="fsh"><span class="scf2 ${sFascia(t.id)}"></span><b>${sEsc(t.nome)}</b>${t.mister?`<small>mister ${sEsc(t.mister)}</small>`:""}</div>
      ${L.length?L.map(r=>`<div class="fsr"><div><b>${sGiorniTxt(r.giorni)}</b><span>${r.inizio.slice(0,5)}–${r.fine.slice(0,5)} · ${sEsc(sCampoNome(r.campo_id,r.meta))}</span><small>${sEsc(sValidita(r))}</small></div>${socSolaLettura()?"":`<button class="sp sm" onclick="socFisso('${r.id}')">Cambia</button>`}</div>`).join(""):`<p class="snote">Nessun orario fisso.</p>`}
      ${socSolaLettura()?"":`<button class="fsadd" onclick="socFisso(null,'${t.id}')">+ Aggiungi orario fisso</button>`}</div>`}).join("");
  return `<h3 class="sh3">La settimana tipo</h3><div class="fsweek">${sett}</div><h3 class="sh3">Squadra per squadra</h3>${perSq||`<p class="snote">Nessuna squadra in questa categoria.</p>`}`}

// ---------- modulo orario fisso (nuovo o cambio da una certa data)
function socFisso(rid,teamId){const db=SOC.db,r=rid?db.regole.find(x=>x.id===rid):null,st=sStag(),sq=socSquadreMie();
  if(!db.campi.length){socAttiva()?socCampoForm():toast("La società non ha ancora inserito i campi");return}if(!sq.length){toast("Prima aggiungi le squadre nella sezione Società");return}
  const iniziata=r&&r.dal<sOggi(),dal=r?r.dal:(st.inizio>sOggi()?st.inizio:sOggi()),al=r?r.al:st.fine;
  socPannello(`<h2>${r?"Cambia orario fisso":"Nuovo orario fisso"}</h2><p class="snote">Si ripete tutte le settimane per il periodo che scegli. Il calendario si aggiorna da solo.</p>
   <label class="sfld"><span>Squadra</span><select id="fxT">${sq.map(t=>`<option value="${t.id}" ${(r?r.team_id:teamId||S.team)===t.id?"selected":""}>${sEsc(t.nome)}</option>`).join("")}</select></label>
   <div class="sfld"><span>Giorni della settimana</span><div class="sgiorni">${[1,2,3,4,5,6,7].map(g=>`<label><input type="checkbox" value="${g}" class="fxG" ${r&&r.giorni.includes(g)?"checked":""}><span>${GIORNI[g]}</span></label>`).join("")}</div></div>
   <div class="s2">${socF("fxI","Dalle",r?r.inizio.slice(0,5):"18:00","time")}${socF("fxF","Alle",r?r.fine.slice(0,5):"19:30","time")}</div>
   <div class="s2"><label class="sfld"><span>Campo</span><select id="fxC">${db.campi.map(c=>`<option value="${c.id}" ${r&&r.campo_id===c.id?"selected":""}>${sEsc(c.nome)}</option>`).join("")}</select></label>
   <label class="sfld"><span>Metà campo</span><select id="fxM"><option value="">Campo intero</option><option value="nord" ${r&&r.meta==="nord"?"selected":""}>Metà nord</option><option value="sud" ${r&&r.meta==="sud"?"selected":""}>Metà sud</option></select></label></div>
   <div class="sfld"><span>Per quanto tempo</span><div class="spills fxper">${[["tutto","Tutta la stagione",st.inizio>sOggi()?st.inizio:sOggi(),st.fine],["invernale","Orario invernale",(st.inizio.slice(0,4))+"-11-01",(+st.inizio.slice(0,4)+1)+"-03-31"],["estivo","Orario estivo",(+st.inizio.slice(0,4)+1)+"-04-01",st.fine]].map(([k,l,a,b])=>`<button type="button" class="${(r?r.periodo:"tutto")===k?"on":""}" onclick="socFxPer(this,'${k}','${a}','${b}')">${l}</button>`).join("")}</div><input type="hidden" id="fxP" value="${r?r.periodo||"tutto":"tutto"}"></div>
   <div class="s2">${socF("fxD","Dal",dal,"date")}${socF("fxA","Al",al,"date")}</div>
   ${iniziata?`<div class="fsda">${socF("fxV","Il cambio vale dal",sOggi(),"date")}<small>Le settimane prima di questa data restano come erano.</small></div>`:""}
   <div class="sacts">${r?`<button class="sp r" onclick="socFxStop('${r.id}')">Togli da una data</button>`:""}<button class="sp p wide" onclick="socFxSalva(${r?`'${r.id}'`:"null"})">${r?"Salva il cambio":"Salva orario fisso"}</button></div>`)}
function socFxPer(b,k,a,z){b.parentNode.querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));$("#fxP").value=k;$("#fxD").value=a<sOggi()?sOggi():a;$("#fxA").value=z}
async function socFxSalva(rid){const g=[...document.querySelectorAll(".fxG:checked")].map(x=>+x.value);
  const row={team_id:socV("fxT"),giorni:g,inizio:socV("fxI"),fine:socV("fxF"),campo_id:socV("fxC"),meta:socV("fxM")||null,dal:socV("fxD"),al:socV("fxA"),periodo:socV("fxP")||"tutto",tipo:"allenamento"};
  if(!g.length){toast("Scegli almeno un giorno");return}if(sMin(row.fine)<=sMin(row.inizio)){toast("L'ora di fine deve venire dopo l'inizio");return}if(!row.dal||!row.al||row.al<=row.dal){toast("Controlla le date: \"al\" deve venire dopo \"dal\"");return}
  const db=SOC.db,old=rid&&db.regole.find(x=>x.id===rid),da=socV("fxV");if(old&&da)row.dal=da>row.dal?da:row.dal;
  let conf=0;for(let d=row.dal,i=0;d<=row.al&&i<63;d=sAdd(d,1),i++)if(g.includes(sDow(d))&&!socLibero(d,row.campo_id,row.meta,sMin(row.inizio),sMin(row.fine),rid))conf++;
  if(conf&&!await sConferma(`In ${conf} ${conf===1?"data":"date"} il campo è già occupato da un'altra squadra (verrà segnato "Doppio"). Salvare lo stesso?`))return;
  if(old&&da&&old.dal<da){// il vecchio orario finisce il giorno prima, il nuovo parte dalla data scelta
    const fine=sAdd(da,-1);if(!await socUpd("regole_campo",rid,{al:fine}))return;old.al=fine;const n=await socIns("regole_campo",row);if(!n)return;db.regole.push(n)}
  else if(old){if(!await socUpd("regole_campo",rid,row))return;Object.assign(old,row)}
  else{const n=await socIns("regole_campo",row);if(!n)return;db.regole.push(n)}
  socChiudiPannello();toast("Fatto: orario fisso salvato, il calendario è aggiornato");socAggiorna()}
async function socFxStop(rid){const r=SOC.db.regole.find(x=>x.id===rid);const d=await sDomanda("Da che giorno non vale più? (scrivi la data, es. "+sData(sOggi())+")",sData(sOggi()));if(!d)return;
  const m=d.trim().match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);if(!m){toast("Scrivi la data come 13/12/2026");return}const iso=`${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`;
  if(iso<=r.dal){if(!await sConferma("L'orario non è ancora iniziato: lo elimino del tutto?"))return;if(!await socDel("regole_campo",rid))return;SOC.db.regole=SOC.db.regole.filter(x=>x.id!==rid)}
  else{const al=sAdd(iso,-1);if(!await socUpd("regole_campo",rid,{al}))return;r.al=al}socChiudiPannello();toast("Fatto: orario tolto dal "+sData(iso));socAggiorna()}
function socAggiorna(){if(socAttiva())socRender();else if(typeof render==="function")render()}

// ---------- orari liberi ("cerca un buco")
function socBuchi(d,campo,meta,durata){const t0=CAL_DA*60,t1=CAL_A*60,L=socOccupazioni(d).filter(o=>o.k!=="q"&&o.campo_id===campo&&!(o.meta&&meta&&o.meta!==meta)).sort((a,b)=>a.ini-b.ini);
  const out=[];let t=t0;L.forEach(o=>{if(o.ini-t>=durata)out.push([t,o.ini]);t=Math.max(t,o.fin)});if(t1-t>=durata)out.push([t,t1]);return out}
function socCercaBuco(){const db=SOC.db;if(!db.campi.length){toast("Nessun campo inserito");return}
  socPannello(`<h2>Cerca un orario libero</h2><p class="snote">Ti mostro i buchi liberi nei campi. Tocca un orario per prenotarlo.</p>
   <div class="s2">${socF("cbD","Dal giorno",SOC.giorno||sOggi(),"date",'onchange="socCbLista()"')}<label class="sfld"><span>Quanto dura</span><select id="cbL" onchange="socCbLista()">${[[60,"1 ora"],[90,"1 ora e mezza"],[120,"2 ore"]].map(([v,l])=>`<option value="${v}" ${v===90?"selected":""}>${l}</option>`).join("")}</select></label></div>
   <label class="sfld"><span>Campo</span><select id="cbC" onchange="socCbLista()"><option value="">Tutti i campi</option>${db.campi.map(c=>`<option value="${c.id}">${sEsc(c.nome)}</option>`).join("")}</select></label><div id="cbOut"></div>`);socCbLista()}
function socCbLista(){const d0=socV("cbD")||sOggi(),dur=+socV("cbL")||90,cid=socV("cbC"),C=SOC.db.campi.filter(c=>!cid||c.id===cid);let h="";
  for(let i=0;i<7;i++){const d=sAdd(d0,i);const righe=C.map(c=>{const B=socBuchi(d,c.id,null,dur);return B.length?`<div class="cbr"><span>${sEsc(c.nome)}</span><div>${B.map(([a,b])=>`<button onclick="socUnGiorno(null,{d:'${d}',ini:'${sHHMM(a)}',fin:'${sHHMM(Math.min(b,a+dur))}',campo:'${c.id}'})">${sHHMM(a)}–${sHHMM(b)}</button>`).join("")}</div></div>`:""}).join("");
    h+=`<div class="cbd"><b>${sEsc(GIORNI_L[sDow(d)])} ${sEsc(sData(d))}</b>${righe||`<p class="snote">Nessun buco libero.</p>`}</div>`}
  $("#cbOut").innerHTML=h}

// ---------- un giorno solo: amichevole, allenamento in più, evento
function socUnGiorno(rid,pre){pre=pre||{};const db=SOC.db,r=rid?db.regole.find(x=>x.id===rid):null,sq=socSquadreMie();if(!db.campi.length){toast("Nessun campo inserito");return}if(!sq.length){toast("Nessuna squadra");return}
  const d=r?r.dal:pre.d||SOC.giorno||sOggi(),ini=r?r.inizio.slice(0,5):pre.ini||"18:00",fin=r?r.fine.slice(0,5):pre.fin||sHHMM(sMin(ini)+90),campo=r?r.campo_id:pre.campo||db.campi[0].id;
  socPannello(`<h2>${r?"Modifica prenotazione":"Prenota un giorno solo"}</h2><p class="snote">Vale solo per la data scelta. Per un allenamento che si ripete ogni settimana usa <button class="slink2" onclick="socFisso(null)">Orario fisso</button>.</p>
   <label class="sfld"><span>Cosa</span><select id="ugK">${TIPI_GIORNO.map(([k,l])=>`<option value="${k}" ${(r?r.tipo:pre.tipo)===k?"selected":""}>${l}</option>`).join("")}</select></label>
   <label class="sfld"><span>Squadra</span><select id="ugT">${sq.map(t=>`<option value="${t.id}" ${(r?r.team_id:S.team)===t.id?"selected":""}>${sEsc(t.nome)}</option>`).join("")}</select></label>
   ${socF("ugD","Giorno",d,"date",'onchange="socUgBuchi()"')}<div class="s2">${socF("ugI","Dalle",ini,"time")}${socF("ugF","Alle",fin,"time")}</div>
   <div class="s2"><label class="sfld"><span>Campo</span><select id="ugC" onchange="socUgBuchi()">${db.campi.map(c=>`<option value="${c.id}" ${campo===c.id?"selected":""}>${sEsc(c.nome)}</option>`).join("")}</select></label>
   <label class="sfld"><span>Metà campo</span><select id="ugM" onchange="socUgBuchi()"><option value="">Campo intero</option><option value="nord" ${r&&r.meta==="nord"?"selected":""}>Metà nord</option><option value="sud" ${r&&r.meta==="sud"?"selected":""}>Metà sud</option></select></label></div>
   <div class="ugb"><span>Libero quel giorno</span><div id="ugB"></div></div>
   <div class="sacts">${r?`<button class="sp r" onclick="socUgTogli('${r.id}')">Elimina</button>`:""}<button class="sp p wide" onclick="socUgSalva(${r?`'${r.id}'`:"null"})">${socAttiva()?"Prenota":"Prenota"}</button></div>`);socUgBuchi()}
function socUgBuchi(){const el=$("#ugB");if(!el)return;const B=socBuchi(socV("ugD"),socV("ugC"),socV("ugM")||null,30);
  el.innerHTML=B.length?B.map(([a,b])=>`<button onclick="$('#ugI').value='${sHHMM(a)}';$('#ugF').value='${sHHMM(Math.min(b,a+90))}'">${sHHMM(a)}–${sHHMM(b)}</button>`).join(""):`<small>Il campo è pieno quel giorno.</small>`}
async function socUgSalva(rid){const d=socV("ugD"),row={tipo:socV("ugK"),team_id:socV("ugT"),giorni:[sDow(d)],inizio:socV("ugI"),fine:socV("ugF"),campo_id:socV("ugC"),meta:socV("ugM")||null,dal:d,al:d,periodo:"tutto"};
  if(!d){toast("Scegli il giorno");return}if(sMin(row.fine)<=sMin(row.inizio)){toast("L'ora di fine deve venire dopo l'inizio");return}
  if(!socLibero(d,row.campo_id,row.meta,sMin(row.inizio),sMin(row.fine),rid)&&!await sConferma("In quell'orario il campo è già occupato. Prenotare lo stesso (sarà segnato \"Doppio\")?"))return;
  const db=SOC.db;if(rid){if(!await socUpd("regole_campo",rid,row))return;Object.assign(db.regole.find(x=>x.id===rid),row)}else{const n=await socIns("regole_campo",row);if(!n)return;db.regole.push(n)}
  socChiudiPannello();toast("Fatto: prenotato il "+sData(d));socAggiorna()}
async function socUgTogli(rid){if(!await sConferma("Eliminare questa prenotazione?"))return;if(!await socDel("regole_campo",rid))return;SOC.db.regole=SOC.db.regole.filter(x=>x.id!==rid);socChiudiPannello();toast("Prenotazione eliminata");socAggiorna()}
// il "+" del calendario: due strade chiare
function socNuovo(d){socPannello(`<h2>Cosa vuoi prenotare?</h2><div class="slist">
  <button class="srow" onclick="socFisso(null)">${sIc("cal",22)}<span class="srt2"><b>Orario fisso</b><small>Gli allenamenti di ogni settimana, per tutta la stagione (es. martedì, giovedì e venerdì 9–11)</small></span><span class="sch">›</span></button>
  <button class="srow" onclick="socUnGiorno(null,{d:'${d}'})">${sIc("clock",22)}<span class="srt2"><b>Un giorno solo</b><small>Amichevole, allenamento in più, torneo o evento</small></span><span class="sch">›</span></button>
  <button class="srow" onclick="socCercaBuco()">${sIc("search",22)}<span class="srt2"><b>Cerca un orario libero</b><small>Trova i buchi liberi nei campi nei prossimi 7 giorni</small></span><span class="sch">›</span></button></div>`)}

// ---------- lato mister (Allenamenti): orari fissi della squadra, prossime date, richieste di campo
function misCampi(){if(!S.club||S.mode==="gioc")return "";
  if(!SOC.carico){SOC.carico=true;(async()=>{SOC.carico=false;await socCarica(true);if(typeof render==="function")render()})();return `<div class="card small muted">Carico gli orari dei campi…</div>`}
  if(SOC.carico!=="ok"||!SOC.db)return "";const db=SOC.db,oggi=sOggi(),R=db.regole.filter(r=>r.team_id===S.team&&r.al>=oggi);
  const fissi=R.filter(sFisso),prossimi=[];for(let i=0;i<14&&prossimi.length<6;i++){const d=sAdd(oggi,i);socOccupazioni(d).filter(o=>o.team_id===S.team&&(o.k==="r"||o.k==="e")).forEach(o=>prossimi.push({d,o}))}
  const pend=db.richieste.filter(q=>q.team_id===S.team&&q.stato!=="approvata").slice(-3);
  return `<h3>Orari fissi della squadra</h3><div class="card mcampi">${fissi.length?fissi.map(r=>`<div class="mcr"><div><b>${sGiorniTxt(r.giorni)}</b><span>${r.inizio.slice(0,5)}–${r.fine.slice(0,5)} · ${sEsc(sCampoNome(r.campo_id,r.meta))}</span><small>${sEsc(sValidita(r))}</small></div>${cw("trainings")?`<button class="btn sm" onclick="socFisso('${r.id}')">Cambia</button>`:""}</div>`).join(""):`<p class="muted small">Nessun orario fisso: aggiungi i giorni in cui la squadra si allena ogni settimana.</p>`}
   ${cw("trainings")?`<div class="row" style="margin-top:10px;flex-wrap:wrap;gap:8px"><button class="btn sm" onclick="socFisso(null)">+ Orario fisso</button><button class="btn sm" onclick="misChiedi()">Chiedi un campo</button></div>`:""}</div>
   ${prossimi.length?`<h3>Prossimi allenamenti sul campo</h3><div class="card mcampi">${prossimi.map(({d,o})=>`<div class="mcr"><div><b>${sEsc(GIORNI_L[sDow(d)])} ${sEsc(sData(d))}</b><span>${sHHMM(o.ini)}–${sHHMM(o.fin)} · ${sEsc(sCampoNome(o.campo_id,o.meta))}${o.r&&sTipo(o.r.tipo)?" · "+sEsc(sTipo(o.r.tipo)):""}${o.spostato?" · spostato":""}</span></div>${cw("trainings")&&o.k==="r"&&sFisso(o.r)?`<button class="btn sm" onclick="misAnnulla('${d}','${o.r.id}')">Annulla</button>`:""}</div>`).join("")}</div>`:""}
   ${pend.length?`<h3>Le tue richieste</h3><div class="card mcampi">${pend.map(q=>`<div class="mcr"><div><b>${sEsc(sGiorno(q.a_data))} ${q.a_inizio.slice(0,5)}–${q.a_fine.slice(0,5)}</b><span>${sEsc(q.motivo||"")}</span><small>${q.stato==="attesa"?"In attesa della società":q.stato==="rifiutata"?"Rifiutata"+(q.risposta?": "+sEsc(q.risposta):""):"La società propone: "+sEsc(q.risposta||"")}</small></div></div>`).join("")}</div>`:""}`}
async function misAnnulla(d,rid){if(!await sConferma("Annullare l'allenamento di "+sData(d)+"? Le altre settimane restano."))return;const e=await socIns("eccezioni_campo",{regola_id:rid,data:d,tipo:"annullato"});if(!e)return;SOC.db.eccezioni.push(e);toast("Fatto: allenamento annullato");render()}
function misChiedi(){const db=SOC.db;if(!db.campi.length){toast("La società non ha ancora inserito i campi");return}const mie=db.regole.filter(r=>r.team_id===S.team&&sFisso(r)&&r.al>=sOggi());
  socPannello(`<h2>Chiedi un campo</h2><p class="snote">La richiesta arriva alla società, che la approva o ti propone un altro orario. Sotto vedi quando il campo è libero.</p>
   <label class="sfld"><span>Cosa ti serve</span><select id="mqK" onchange="$('#mqDa').hidden=this.value!=='sposta'">${[["sposta","Spostare un allenamento"],["piu","Un allenamento in più"],["amichevole","Un campo per un'amichevole"],["evento","Un campo per un torneo o evento"]].map(([k,l])=>`<option value="${k}">${l}</option>`).join("")}</select></label>
   <div id="mqDa" ${mie.length?"":"hidden"}>${socF("mqDd","Allenamento da spostare (giorno)","","date")}</div>
   ${socF("ugD","Nuovo giorno",sOggi(),"date",'onchange="socUgBuchi()"')}<div class="s2">${socF("ugI","Dalle","18:00","time")}${socF("ugF","Alle","19:30","time")}</div>
   <div class="s2"><label class="sfld"><span>Campo</span><select id="ugC" onchange="socUgBuchi()">${db.campi.map(c=>`<option value="${c.id}">${sEsc(c.nome)}</option>`).join("")}</select></label><label class="sfld"><span>Metà campo</span><select id="ugM" onchange="socUgBuchi()"><option value="">Campo intero</option><option value="nord">Metà nord</option><option value="sud">Metà sud</option></select></label></div>
   <div class="ugb"><span>Libero quel giorno</span><div id="ugB"></div></div>${socF("mqN","Note per la società","","text",'placeholder="Es. amichevole con il Sanremo"')}
   <div class="sacts"><button class="sp p wide" onclick="misChiediOk2()">Invia richiesta</button></div>`);socUgBuchi()}
async function misChiediOk2(){const k=socV("mqK"),d=socV("ugD"),lab={sposta:"Spostamento",piu:"Allenamento in più",amichevole:"Amichevole",evento:"Torneo o evento"}[k];
  const row={team_id:S.team,a_data:d,a_inizio:socV("ugI"),a_fine:socV("ugF"),a_campo_id:socV("ugC"),a_meta:socV("ugM")||null,motivo:lab+(socV("mqN")?": "+socV("mqN"):"")};
  if(!d){toast("Scegli il giorno");return}if(sMin(row.a_fine)<=sMin(row.a_inizio)){toast("L'ora di fine deve venire dopo l'inizio");return}
  if(k==="sposta"){const dd=socV("mqDd");const o=dd&&socOccupazioni(dd).find(x=>x.team_id===S.team&&x.k==="r");if(!o){toast("In quel giorno la squadra non ha un allenamento fisso");return}row.regola_id=o.r.id;row.da_data=dd;row.da_inizio=o.r.inizio}
  const x=await socIns("richieste_spostamento",row);if(!x)return;SOC.db.richieste.push(x);socChiudiPannello();toast("Fatto: richiesta inviata alla società");render()}
