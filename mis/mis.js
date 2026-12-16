// Golazo · area mister ricostruita (Oggi, Calendario, Partita, Rosa) sul design system comune (ds/golazo.css).
// Usa le funzioni del gestionale già esistenti per salvare: convSheet, formationSheet, distintaSheet, editMatch, editTraining, openTraining, openPlayer.
const MIS={tab:"imp",wk:0,passati:false,fil:"tutti",rtab:"g"};
const misE=s=>esc(s==null?"":String(s));
const MIS_IC={cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',ball:'<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10z"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.6c2 .6 3.2 2.4 3.5 5.4"/>',heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M9 11h2l1-2 1.5 4 1-2H16"/>',msg:'<path d="M4 5h16v11H9l-5 4z"/>',wa:'<path d="M5 19l1.2-3.6A7.5 7.5 0 1 1 9 18.4z"/><path d="M9.5 9.5c.3 2 2 3.8 4 4.2l1-1.2 1.6.8c-.2 1-1 1.7-2 1.6-3.3-.3-5.8-2.9-6-6.1-.1-1 .6-1.8 1.6-2l.8 1.6z" fill="currentColor" stroke="none"/>',plus:'<path d="M12 5v14M5 12h14"/>',left:'<path d="M15 5l-7 7 7 7"/>',right:'<path d="M9 5l7 7-7 7"/>',more:'<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',pin:'<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',doc:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',shirt:'<path d="M8.5 3.5 4 6l1.6 4.2L8 9v11h8V9l2.4 1.2L20 6l-4.5-2.5c-.6 1.7-2 2.6-3.5 2.6S9.1 5.2 8.5 3.5z"/>',whistle:'<circle cx="9" cy="15" r="4.6"/><path d="M12.8 12.4 20 9.5v3.4l-5.6 1.4"/>',trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM5 5h3v3a3 3 0 0 1-3-3zM19 5h-3v3a3 3 0 0 0 3-3zM12 13v4M8 20h8M9.5 17h5"/>'};
const misIc=(k,s)=>`<svg viewBox="0 0 24 24" width="${s||20}" height="${s||20}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MIS_IC[k]||""}</svg>`;
const MIS_GG=["dom","lun","mar","mer","gio","ven","sab"];
function misDow(d){return new Date(d+"T12:00:00").getDay()}
function misLun(off){const t=new Date(todayISO()+"T12:00:00");const g=(t.getDay()+6)%7;t.setDate(t.getDate()-g+7*off);return t}
function misIso(t){return t.toISOString().slice(0,10)}
function misGiorno(d){const n=daysTo(d);if(n===0)return "Oggi";if(n===1)return "Domani";if(n===-1)return "Ieri";const s=fmtD(d).replace(/\s\d{4}$/,"");return MIS_GG[misDow(d)]+" "+s}
function misEventi(){const E=[];(S.trainings||[]).forEach(t=>t.data&&E.push({k:"t",id:t.id,data:t.data,ora:t.ora||"",fine:t.fine||"",tit:t.tipo&&t.tipo!=="Allenamento"?t.tipo:"Allenamento",luogo:t.luogo||"",o:t}));
  (S.matches||[]).forEach(m=>m.data&&E.push({k:"m",id:m.id,data:m.data,ora:m.ora||"",tit:(m.casa?"vs ":"@ ")+(m.avversario||"Avversario"),luogo:m.luogo||(m.casa?"In casa":"In trasferta"),o:m}));
  return E.sort((a,b)=>(a.data+(a.ora||"99")).localeCompare(b.data+(b.ora||"99")))}
function misRisposte(e){const dm=dispMap(e.k==="m"?"m":"t",e.id)||{};const base=e.k==="m"&&(e.o.convocati||[]).length?e.o.convocati:(S.players||[]).map(p=>p.id);const si=base.filter(id=>dm[id]==="si").length,no=base.filter(id=>dm[id]==="no").length;return {si,no,nr:Math.max(0,base.length-si-no)}}
function misCnt(e){const r=misRisposte(e);return `<div class="g-cnt" role="group" aria-label="Risposte dei giocatori"><span class="y"><b>${r.si}</b>ci sono</span><span class="n"><b>${r.no}</b>non ci sono</span><span><b>${r.nr}</b>senza risposta</span></div>`}
function misCrest(n,px){return `<span class="g-crest" style="width:${px}px;height:${px}px">${badge(n,px)}</span>`}
function misVs(m){const noi=TEAM,lor=m.avversario||"Avversario",[h,a]=m.casa?[noi,lor]:[lor,noi];const pl=isPlayed(m);const hs=m.casa?m.golFatti:m.golSubiti,as=m.casa?m.golSubiti:m.golFatti;
  return `<div class="g-vs"><div class="g-sq">${misCrest(h,52)}<b>${misE(h)}</b></div><span class="g-vsx${pl?" ris":""}">${pl?`${misE(hs)}–${misE(as)}`:"VS"}</span><div class="g-sq">${misCrest(a,52)}<b>${misE(a)}</b></div></div>`}
function misWaTxt(e){if(e.k==="m")return typeof convWA==="function"?convWA(e.o):"";return `Allenamento ${TEAM}: ${quandoG(e.data).toLowerCase()}${e.ora?" alle "+e.ora:""}${e.luogo?" · "+e.luogo:""}.\nDite se ci siete nell'app: ${appLink()}`}
function misRow(ic,tit,sub,on,dx,cls){return `<button class="g-row" onclick="${on}"><span class="g-ri ${cls||""}">${misIc(ic,20)}</span><span class="g-rt"><b>${tit}</b>${sub?`<small>${sub}</small>`:""}</span>${dx||`<span class="g-chev">${misIc("right",18)}</span>`}</button>`}
function misSett(off){const L=misLun(off),E=misEventi();let h="";for(let i=0;i<7;i++){const d=new Date(L);d.setDate(L.getDate()+i);const iso=misIso(d),ev=E.filter(e=>e.data===iso);
  h+=`<button class="${iso===todayISO()?"oggi":""}" onclick="MIS.wk=${off};MIS.giorno='${iso}';location.hash='partite'" aria-label="${misE(misGiorno(iso))}${ev.length?", "+ev.length+" impegni":""}"><span>${MIS_GG[d.getDay()]}</span><b>${d.getDate()}</b><i class="g-dots">${ev.slice(0,3).map(e=>`<i class="${e.k}"></i>`).join("")}</i></button>`}
  return `<div class="g-wk">${h}</div><p class="g-leg"><span><i></i>Allenamento</span><span><i class="m"></i>Partita</span></p>`}

// ---------- Oggi ----------
function misOggi(){if(loading(["players","matches","trainings","disp"]))return `<div class="view">${header("")}<div class="skel"></div><div class="skel"></div></div>`;
  const nome=(S.member&&(S.member.nome||"").split(" ")[0])||"";const E=misEventi().filter(e=>e.data>=todayISO()&&!(e.k==="m"&&isPlayed(e.o)));const e=E[0];
  let big="";
  if(e){const m=e.k==="m";const azPri=m?`<button class="g-btn pri" onclick="misApri('${e.id}')">${cw("matches")?"Prepara la partita":"Apri la partita"}</button>`:`<button class="g-btn pri" onclick="openTraining('${e.id}')">${cw("trainings")&&daysTo(e.data)<=0?"Fai l'appello":"Vedi chi viene"}</button>`;
    big=`<section class="g-card g-ev ${e.k}" aria-label="Prossimo impegno"><span class="g-kick">${m?"Partita"+(e.o.giornata?" · "+misE(e.o.giornata):""):"Allenamento"}</span>
      ${m?misVs(e.o):`<b class="g-big">${misE(misGiorno(e.data))}${e.ora?" · "+misE(e.ora):""}</b>`}
      ${m?`<p class="g-when">${misE(misGiorno(e.data))}${e.ora?" · "+misE(e.ora):""}</p>`:""}${e.luogo?`<p class="g-where">${misIc("pin",15)}${misE(e.luogo)}</p>`:""}
      ${misCnt(e)}<div class="g-acts">${azPri}${cw("matches")||cw("trainings")||can("comunicazioni.inviare")?`<a class="g-btn wa" href="${waHref("",misWaTxt(e))}" target="_blank" rel="noopener" aria-label="Avvisa la squadra su WhatsApp">${misIc("wa",20)}Avvisa</a>`:""}</div></section>`}
  else big=`<section class="g-empty">${misIc("cal",30)}<b>Nessun impegno in programma</b><p>${cw("matches")||cw("trainings")?"Aggiungi la prossima partita o un allenamento.":"Li inserisce lo staff."}</p>${cw("matches")||cw("trainings")?`<button class="g-btn pri" onclick="misNuovo()">Aggiungi</button>`:""}</section>`;
  const nm=upcoming(S.matches).filter(m=>!isPlayed(m))[0];const app=cw("trainings")?past(S.trainings).find(x=>daysTo(x.data)>=-7&&!(x.presenze&&Object.keys(x.presenze).length)):null;
  const dd=discipline(),NO=S.players.filter(p=>misStato(p,dd).k==="r");const inf=NO.filter(p=>p.stato==="infortunato").length,sq=NO.filter(p=>p.stato==="squalificato"||(dd[p.id]||{}).squalificato).length,cs=NO.length-inf-sq;
  const F=[];
  if(nm&&cw("matches")&&!(nm.convocati||[]).length&&daysTo(nm.data)<=7)F.push(misRow("check","Scegli i convocati",`${misE(misGiorno(nm.data))} ${nm.casa?"vs ":"@ "}${misE(nm.avversario)}`,`convSheet('${nm.id}')`,`<span class="g-chip pri">Scegli</span>`,"a"));
  if(app)F.push(misRow("check","Segna chi c'era",`Allenamento di ${misE(misGiorno(app.data).toLowerCase())}`,`openTraining('${app.id}')`,`<span class="g-chip pri">Appello</span>`,"a"));
  if(NO.length)F.push(misRow("users",NO.length===1?"1 giocatore non può giocare":`${NO.length} giocatori non possono giocare`,[cs?`${cs} certificat${cs===1?"o":"i"} scadut${cs===1?"o":"i"} o mancant${cs===1?"e":"i"}`:"",inf?`${inf} infortunat${inf===1?"o":"i"}`:"",sq?`${sq} squalificat${sq===1?"o":"i"}`:""].filter(Boolean).join(" · "),"MIS.fil='fuori';location.hash='rosa'",`<span class="g-chip r">${NO.length}</span>`,"r"));
  if(cw("news"))F.push(misRow("msg","Scrivi alla squadra","Arriva a giocatori e genitori","newsSheet()"));
  const poi=E.slice(1,4);
  return `<div class="view">${header(gzOggi(),nome?"Ciao, "+nome:"La tua squadra")}<div class="g-2col"><div>${big}
   ${F.length?`<h3 class="g-h3">Da fare</h3><div class="g-list">${F.join("")}</div>`:""}</div>
   <div><h3 class="g-h3">Questa settimana <a href="#partite" onclick="MIS.wk=0">Calendario</a></h3>${misSett(0)}
   ${poi.length?`<h3 class="g-h3">Dopo</h3><div class="g-list">${poi.map(misRigaEv).join("")}</div>`:""}</div></div></div>`}

// ---------- Calendario ----------
function misSeg(){return `<div class="g-seg" role="tablist"><button role="tab" aria-selected="${MIS.tab!=="cla"}" class="${MIS.tab!=="cla"?"on":""}" onclick="MIS.tab='imp';render()">Impegni</button><button role="tab" aria-selected="${MIS.tab==="cla"}" class="${MIS.tab==="cla"?"on":""}" onclick="MIS.tab='cla';render()">Classifica</button></div>`}
function misRigaEv(e){const m=e.k==="m",pl=m&&isPlayed(e.o);let dx="";
  if(m&&pl){const hs=e.o.casa?e.o.golFatti:e.o.golSubiti,as=e.o.casa?e.o.golSubiti:e.o.golFatti;const r=+e.o.golFatti>+e.o.golSubiti?"g":+e.o.golFatti<+e.o.golSubiti?"r":"";dx=`<span class="g-pill ${r}">${misE(hs)}–${misE(as)}</span>`}
  else if(m){const nc=(e.o.convocati||[]).length;dx=nc?`<span class="g-pill">${nc} convocati</span>`:(cw("matches")&&daysTo(e.data)<=7?`<span class="g-pill a">Convocati da fare</span>`:"")}
  else if(e.data<todayISO()){const p=e.o.presenze||{};const n=Object.values(p).filter(x=>x==="P").length;dx=Object.keys(p).length?`<span class="g-pill">${n} presenti</span>`:(cw("trainings")?`<span class="g-pill a">Appello da fare</span>`:"")}
  else{const r=misRisposte(e);dx=r.si?`<span class="g-pill g">${r.si} confermat${r.si===1?"o":"i"}</span>`:""}
  return `<button class="g-er ${e.k}" onclick="${m?`misApri('${e.id}')`:`openTraining('${e.id}')`}"><span class="g-et"><b>${misE(e.ora||"–")}</b>${e.fine?`<small>${misE(e.fine)}</small>`:""}</span><span class="g-eb"></span><span class="g-rt"><b>${misE(e.tit)}</b><small>${misE(misGiorno(e.data))}${e.luogo?" · "+misE(e.luogo):""}</small></span>${dx}</button>`}
function misCal(){if(loading(["matches","trainings","info"]))return `<div class="view">${header("","Calendario")}<div class="skel"></div></div>`;
  if(MIS.tab==="cla"){S.matchTab="cla";const h=vPartite();const i=h.indexOf("<!--/hd-->");const seg=misSeg();return i<0?seg+h:h.slice(0,i+10).replace(/<h1 class="gzh1">[\s\S]*?<\/h1>/,'<h1 class="gzh1">Calendario</h1>').replace(/<p class="gzsub">[\s\S]*?<\/p>/,'')+seg+h.slice(i+10)}
  const E=misEventi(),L=misLun(MIS.wk),fine=new Date(L);fine.setDate(L.getDate()+7);const a=misIso(L),b=misIso(fine);
  const sett=E.filter(e=>e.data>=a&&e.data<b),poi=MIS.wk===0?E.filter(e=>e.data>=b&&daysTo(e.data)<=35):[],gia=MIS.wk===0?E.filter(e=>e.data<a).reverse().slice(0,MIS.passati?30:0):[];
  const tit=MIS.wk===0?"Questa settimana":MIS.wk===1?"Prossima settimana":MIS.wk===-1?"Settimana scorsa":`Settimana del ${fmtD(a).replace(/\s\d{4}$/,"")}`;
  const lista=L=>`<div class="g-list">${L.map(misRigaEv).join("")}</div>`;
  return `<div class="view">${header("","Calendario")}${misSeg()}
   ${cw("matches")||cw("trainings")?`<button class="g-btn sec wide g-add" onclick="misNuovo()">${misIc("plus",18)}Aggiungi partita o allenamento</button>`:""}
   <div class="g-wkbar"><button class="g-btn ico" onclick="MIS.wk--;render()" aria-label="Settimana precedente">${misIc("left",20)}</button><b>${misE(tit)}</b><button class="g-btn ico" onclick="MIS.wk++;render()" aria-label="Settimana successiva">${misIc("right",20)}</button>${MIS.wk!==0?`<button class="g-btn sec sm" onclick="MIS.wk=0;render()">Oggi</button>`:""}</div>
   ${misSett(MIS.wk)}
   ${sett.length?lista(sett):`<div class="g-empty sm"><p>Nessun impegno in questa settimana.</p></div>`}
   ${poi.length?`<h3 class="g-h3">Più avanti</h3>${lista(poi)}`:""}
   ${MIS.wk===0?(MIS.passati&&gia.length?`<h3 class="g-h3">Già fatti</h3>${lista(gia)}`:`<button class="g-btn sec wide" onclick="MIS.passati=true;render()">Mostra impegni passati</button>`):""}
   ${cw("trainings")&&typeof misCampi==="function"?`<h3 class="g-h3">Orari e campi</h3><div class="g-list">${misRow("pin","Campi e orari fissi","Assegnati dalla società, richieste di campo","openSheet('<h2>Orari e campi</h2>'+misCampi())")}</div>`:""}
   ${typeof icsBoxG==="function"?`<div class="g-ics">${icsBoxG()}</div>`:""}</div>`}
function misNuovo(){const T=[];if(cw("matches"))T.push(`<button class="g-row" onclick="closeSheet();editMatch()"><span class="g-ri r">${misIc("ball",20)}</span><span class="g-rt"><b>Partita</b><small>Avversario, data, ora e campo</small></span></button>`);
  if(cw("trainings")){T.push(`<button class="g-row" onclick="closeSheet();editTraining()"><span class="g-ri">${misIc("cal",20)}</span><span class="g-rt"><b>Allenamento</b><small>Una data sola</small></span></button>`);T.push(`<button class="g-row" onclick="closeSheet();weekSheet()"><span class="g-ri">${misIc("clock",20)}</span><span class="g-rt"><b>Allenamenti fissi</b><small>Giorni e orari di ogni settimana</small></span></button>`);
}
  openSheet(`<h2>Aggiungi</h2><div class="g-list">${T.join("")}</div><div class="actions"><button class="btn" onclick="closeSheet()">Chiudi</button></div>`)}

// ---------- Partita ----------
function misApri(id){S.misMatch=id;if(location.hash==="#partita"){render();scrollTo(0,0)}else location.hash="partita"}
function misPartita(){if(loading(["matches","players","disp"]))return `<div class="view"><div class="skel"></div></div>`;
  const m=(S.matches||[]).find(x=>x.id===S.misMatch);if(!m){setTimeout(()=>location.replace("#partite"),0);return ""}
  const st=cw("matches"),pl=isPlayed(m),e={k:"m",id:m.id,data:m.data,ora:m.ora,o:m};const nc=(m.convocati||[]).length,f=m.formazione&&(m.formazione.slots||[]).some(Boolean),rit=!!(m.ritrovo||m.ritrovoOra||m.info);
  let primo=true;const step=(n,ok,t,sub,az,fn)=>{const pri=!ok&&primo;if(pri)primo=false;return `<div class="g-step"><span class="g-sn ${ok?"ok":""}" aria-label="${ok?"Fatto":"Da fare"}">${ok?misIc("check",16):n}</span><span class="g-rt"><b>${t}</b><small>${sub}</small></span>${st?`<button class="g-chip ${pri?"pri":"sec"}" onclick="${fn}">${az}</button>`:""}</div>`};
  const passi=pl?[
    step(1,m.golFatti!=null&&m.golFatti!=="","Risultato",m.golFatti!=null&&m.golFatti!==""?`${m.casa?m.golFatti:m.golSubiti}–${m.casa?m.golSubiti:m.golFatti}`:"Da inserire",m.golFatti!=null&&m.golFatti!==""?"Modifica":"Inserisci",`resultSheet('${m.id}')`),
    step(2,!!(m.marcatori&&m.marcatori.length)||!!m.report,"Marcatori e report",m.report?"Report scritto":"Gol, cartellini, minuti, voti","Apri",`openMatch('${m.id}')`)]
   :[step(1,nc>0,"Convocati",nc?`${nc} scelti · ${m.convPubblici?"visibili ai giocatori":"non ancora pubblicati"}`:"Scegli chi viene",nc?"Modifica":"Scegli",`convSheet('${m.id}')`),
    step(2,!!f,"Formazione",f?`Modulo ${misE(m.formazione.modulo||"")}${m.formPubblica?" · pubblicata":""}`:"Schiera i titolari",f?"Modifica":"Fai",`formationSheet('${m.id}')`),
    step(3,rit,"Ritrovo e messaggio",rit?misE([m.ritrovoOra,m.ritrovo].filter(Boolean).join(" · ")||"Messaggio scritto"):"Ora e luogo del ritrovo",rit?"Modifica":"Scrivi",`editMatch('${m.id}')`),
    step(4,false,"Distinta per l'arbitro",nc&&f?"Pronta da stampare":nc?"Si completa con la formazione":"Prima scegli i convocati","Apri",`distintaSheet('${m.id}')`)];
  const fatti=pl?null:[nc>0,!!f,rit].filter(Boolean).length;
  return `<div class="view g-pg"><div class="g-top"><button class="g-btn ico" onclick="history.length>1?history.back():location.replace('#partite')" aria-label="Indietro">${misIc("left",20)}</button><span class="g-rt"><b>${m.giornata?misE(/^\d+$/.test(m.giornata)?"Giornata "+m.giornata:m.giornata):"Partita"}</b><small>${misE(misGiorno(m.data))}${m.ora?" · "+misE(m.ora):""}</small></span>${st?`<button class="g-btn ico" onclick="misAltro('${m.id}')" aria-label="Altre azioni">${misIc("more",20)}</button>`:"<span></span>"}</div>
   <section class="g-card g-ev m">${misVs(m)}<p class="g-where">${misIc("pin",15)}${misE(m.luogo||(m.casa?"In casa":"In trasferta"))}${m.ritrovoOra?" · ritrovo "+misE(m.ritrovoOra):""}</p></section>
   <div class="g-2col"><div><h3 class="g-h3">${pl?"Dopo la partita":"Prepara la partita"}${fatti!=null?` <span class="g-mut">${fatti} di 4</span>`:""}</h3><div class="g-list">${passi.join("")}</div>
   </div><div>${pl?"":`<h3 class="g-h3">Risposte dei convocati</h3><div class="g-card">${misCnt(e)}</div>`}
   ${!pl&&st&&nc?`<a class="g-btn pri wide g-mt" href="${waHref("",convWA(m))}" target="_blank" rel="noopener" onclick="gzPubConv('${m.id}')">${misIc("wa",20)}${m.convPubblici?"Manda la convocazione":"Pubblica e manda su WhatsApp"}</a>`:""}
   <button class="g-btn sec wide g-mt" onclick="openMatch('${m.id}')">Lista per l'arbitro, copia convocati e altro</button></div></div></div>`}
function misAltro(id){openSheet(`<h2>Partita</h2><div class="g-list"><button class="g-row" onclick="closeSheet();editMatch('${id}')"><span class="g-ri">${misIc("doc",20)}</span><span class="g-rt"><b>Modifica la partita</b><small>Data, ora, campo, ritrovo</small></span></button><button class="g-row" onclick="closeSheet();openMatch('${id}')"><span class="g-ri">${misIc("ball",20)}</span><span class="g-rt"><b>Tutti i dettagli</b><small>Lista per l'arbitro, copia convocati, risultato</small></span></button></div><div class="actions"><button class="btn" onclick="closeSheet()">Chiudi</button></div>`)}

// ---------- Rosa ----------
function misStato(p,dd){const c=certSem(p);if(p.stato==="infortunato")return {k:"r",t:"Infortunato"+(p.rientro?" · rientro "+fmtD(p.rientro).replace(/\s\d{4}$/,""):"")};if(p.stato==="squalificato"||(dd[p.id]||{}).squalificato)return {k:"r",t:"Squalificato"};
  if(c.k==="r"&&c.n<0)return {k:"r",t:"Certificato scaduto"};if((dd[p.id]||{}).diffidato)return {k:"a",t:"Diffidato"};if(c.k==="a"||(c.k==="r"&&c.n>=0))return {k:"a",t:"Certificato in scadenza"};return {k:"g",t:""}}
function misRosa(){if(loading(["players"]))return `<div class="view">${header("","Rosa")}<div class="skel"></div></div>`;
  const dd=discipline(),q=(S.q||"").toLowerCase(),P=sortedPlayers();const fuori=P.filter(p=>misStato(p,dd).k==="r").length,disp=P.length-fuori;
  const L=P.filter(p=>(!q||fullName(p).toLowerCase().includes(q))&&(MIS.fil==="tutti"||(MIS.fil==="disp"?misStato(p,dd).k!=="r":misStato(p,dd).k==="r")));
  const seg=`<div class="g-seg" role="tablist"><button role="tab" aria-selected="${MIS.rtab!=="s"}" class="${MIS.rtab!=="s"?"on":""}" onclick="MIS.rtab='g';render()">Giocatori</button><button role="tab" aria-selected="${MIS.rtab==="s"}" class="${MIS.rtab==="s"?"on":""}" onclick="MIS.rtab='s';render()">Statistiche</button></div>`;
  const srch=`<label class="g-srch">${misIc("search",18)}<input id="misQ" type="search" placeholder="Cerca un giocatore" value="${misE(S.q||"")}" oninput="S.q=this.value;renderKeep('misQ')" aria-label="Cerca un giocatore"></label>`;
  if(MIS.rtab==="s")return `<div class="view">${header(`${P.length} giocatori`,"Rosa")}${seg}${srch}${rosaStats(L)}</div>`;
  const fil=`<div class="g-fil">${[["tutti","Tutti",P.length],["disp","Disponibili",disp],["fuori","Non disponibili",fuori]].map(([k,l,n])=>`<button class="${MIS.fil===k?"on":""}" onclick="MIS.fil='${k}';render()">${l} <i>${n}</i></button>`).join("")}</div>`;
  const ORD=["POR","DIF","CEN","ATT"],RR=ROLES.slice().sort((a,b)=>(ORD.indexOf(a.k)<0?9:ORD.indexOf(a.k))-(ORD.indexOf(b.k)<0?9:ORD.indexOf(b.k)));const grp=RR.map(r=>({r,ps:L.filter(p=>p.ruolo===r.k)})).filter(g=>g.ps.length);const altri=L.filter(p=>!ROLES.some(r=>r.k===p.ruolo));if(altri.length)grp.push({r:{l:"Senza ruolo"},ps:altri});
  const riga=p=>{const s=misStato(p,dd);return `<button class="g-row" onclick="openPlayer('${p.id}')">${avatar(p)}<span class="g-rt"><b>${misE(fullName(p))}</b><small>${misE(s.t||"Disponibile")}</small></span><span class="g-dot ${s.k}" aria-label="${s.k==="g"?"Disponibile":s.t}"></span></button>`};
  return `<div class="view">${header(`${P.length} giocatori · ${disp} disponibili`,"Rosa")}${seg}${srch}${fil}
   ${grp.length?grp.map(g=>`<h3 class="g-h3">${misE(g.r.l)}</h3><div class="g-list">${g.ps.map(riga).join("")}</div>`).join(""):`<div class="g-empty"><p>${q?"Nessun giocatore con questo nome.":"Nessun giocatore in questo filtro."}</p></div>`}
   ${cw("players")?`<button class="g-btn sec wide g-mt" onclick="editPlayer()">${misIc("plus",18)}Aggiungi un giocatore</button>`:""}</div>`}

// ---------- aggancio al gestionale ----------
(function(){const R=window.render;if(typeof R==="function")window.render=function(){const x=R.apply(this,arguments);try{document.body.classList.toggle("mis2",S.mode!=="gioc"&&!(window.socAttiva&&socAttiva())&&!(window.gioAttiva&&gioAttiva())&&!!S.member)}catch(e){}return x}})();
(function(){if(typeof VIEWS_GEST==="undefined")return;VIEWS_GEST.home=misOggi;VIEWS_GEST.partite=misCal;VIEWS_GEST.allenamenti=misCal;VIEWS_GEST.rosa=misRosa;VIEWS_GEST.partita=misPartita;
  if(typeof TITLES!=="undefined"){TITLES.partita="Partita";TITLES.home="Oggi"}
  const F=window.fabFor;if(typeof F==="function")window.fabFor=function(){if(S.mode!=="gioc"&&!senzaPermessi()&&["partite","allenamenti"].includes(S.view))return cw("matches")||cw("trainings")?["Aggiungi",()=>misNuovo()]:null;if(S.view==="rosa")return null;return F.apply(this,arguments)}})();
