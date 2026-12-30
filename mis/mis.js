// Golazo · area mister ricostruita (Oggi, Calendario, Partita, Rosa) sul design system comune (ds/golazo.css).
// Usa le funzioni del gestionale già esistenti per salvare: convSheet, formationSheet, distintaSheet, editMatch, editTraining, openTraining, openPlayer.
const MIS={tab:"imp",wk:0,passati:false,fil:"tutti",rtab:"g"};
const misE=s=>esc(s==null?"":String(s));
const MIS_IC={cone:'<path d="M12 4l5 15H7z"/><path d="M4 20h16M9.2 12.5h5.6"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',ball:'<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10z"/>',check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.6c2 .6 3.2 2.4 3.5 5.4"/>',heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M9 11h2l1-2 1.5 4 1-2H16"/>',msg:'<path d="M4 5h16v11H9l-5 4z"/>',wa:'<path d="M5 19l1.2-3.6A7.5 7.5 0 1 1 9 18.4z"/><path d="M9.5 9.5c.3 2 2 3.8 4 4.2l1-1.2 1.6.8c-.2 1-1 1.7-2 1.6-3.3-.3-5.8-2.9-6-6.1-.1-1 .6-1.8 1.6-2l.8 1.6z" fill="currentColor" stroke="none"/>',plus:'<path d="M12 5v14M5 12h14"/>',left:'<path d="M15 5l-7 7 7 7"/>',right:'<path d="M9 5l7 7-7 7"/>',more:'<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',pin:'<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',doc:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',shirt:'<path d="M8.5 3.5 4 6l1.6 4.2L8 9v11h8V9l2.4 1.2L20 6l-4.5-2.5c-.6 1.7-2 2.6-3.5 2.6S9.1 5.2 8.5 3.5z"/>',whistle:'<circle cx="9" cy="15" r="4.6"/><path d="M12.8 12.4 20 9.5v3.4l-5.6 1.4"/>',trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM5 5h3v3a3 3 0 0 1-3-3zM19 5h-3v3a3 3 0 0 0 3-3zM12 13v4M8 20h8M9.5 17h5"/>'};
const misIc=(k,s)=>`<svg viewBox="0 0 24 24" width="${s||20}" height="${s||20}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MIS_IC[k]||""}</svg>`;
const MIS_GG=["dom","lun","mar","mer","gio","ven","sab"];
function misDow(d){return new Date(d+"T12:00:00").getDay()}
function misLun(off){const t=new Date(todayISO()+"T12:00:00");const g=(t.getDay()+6)%7;t.setDate(t.getDate()-g+7*off);return t}
function misIso(t){return t.toISOString().slice(0,10)}
function misGiorno(d){const n=daysTo(d);if(n===0)return "Oggi";if(n===1)return "Domani";if(n===-1)return "Ieri";const s=fmtD(d).replace(/\s\d{4}$/,"");return MIS_GG[misDow(d)]+" "+s}
function misEventi(){const E=[];(S.trainings||[]).forEach(t=>t.data&&E.push({k:"t",id:t.id,data:t.data,ora:t.ora||"",fine:t.fine||"",tit:t.tipo&&t.tipo!=="Allenamento"?t.tipo:"Allenamento",luogo:t.luogo||"",o:t}));
  (S.matches||[]).forEach(m=>m.data&&E.push({k:"m",id:m.id,data:m.data,ora:m.ora||"",tit:(m.casa?"vs ":"@ ")+(m.avversario||"Avversario"),luogo:m.luogo||(m.casa?"In casa":"In trasferta"),o:m}));
  try{const db=typeof SOC!=="undefined"&&SOC.carico==="ok"&&SOC.db;if(db&&db.regole&&typeof socOccupazioni==="function"){const gia=new Set(E.filter(e=>e.k==="t").map(e=>e.data)),o=new Date(todayISO()+"T12:00:00");
    for(let i=-30;i<120;i++){const x=new Date(o);x.setDate(o.getDate()+i);const d=misIso(x);if(gia.has(d))continue;socOccupazioni(d).filter(q=>(q.k==="r"||q.k==="e")&&q.team_id===S.team).forEach(q=>E.push({k:"r",id:q.id+d,data:d,ora:sHHMM(q.ini),fine:sHHMM(q.fin),tit:q.r&&q.r.tipo==="amichevole"?"Amichevole":"Allenamento",luogo:((db.campi.find(c=>c.id===q.campo_id)||{}).nome||"")+(q.meta?" · metà "+q.meta:"")}))}}}catch(e){}
  try{const gm=new Set(E.filter(e=>e.k==="m").map(e=>e.data));misUfficiali().forEach(m=>{if(gm.has(m.data))return;gm.add(m.data);E.push({k:"a",id:"a"+m.data,data:m.data,ora:m.ora||"",tit:(m.casa?"vs ":"@ ")+m.avv,luogo:(m.casa?"In casa":"In trasferta")+(m.camp?" · "+m.camp:""),o:m})})}catch(e){}
  return E.sort((a,b)=>(a.data+(a.ora||"99")).localeCompare(b.data+(b.ora||"99")))}
// partite dal calendario ufficiale del campionato (comunicati LND / dati pubblici di Golazo)
function misNoiK(){if(MIS._nk&&MIS._nkT===TEAM+S.clubName)return MIS._nk;const B=[TEAM,typeof gzTeamName==="function"?gzTeamName():"",S.clubName].filter(Boolean);const K=new Set();B.forEach(n=>{K.add(tkey(n));K.add(tkey(String(n).toLowerCase().replace(/\(.*?\)/g," ").replace(/\b(a\.?s\.?d\.?|s\.?s\.?d\.?|asd|ssd|calcio|fc|ac|us|usd|polisportiva|sq\.?\s*[a-z]|squadra\s*[a-z])\b/g," ")))});K.delete("");MIS._nk=K;MIS._nkT=TEAM+S.clubName;return K}
function misNoi(n){const k=tkey(n);return !!k&&k.length>=4&&misNoiK().has(k)}
function misUfficiali(){const out=[],G=S.info&&S.info.girone,cid=S.info&&S.info.campionato&&S.info.campionato.id;
  const add=(L,camp)=>(L||[]).forEach(m=>{const hc=misNoi(m.casa),ho=misNoi(m.ospite);if(!(hc||ho)||!m.data)return;out.push({data:m.data,ora:m.ora||"",casa:hc,avv:hc?m.ospite:m.casa,gf:m.gc==null?null:(hc?m.gc:m.go),gs:m.gc==null?null:(hc?m.go:m.gc),giornata:m.giornata||"",camp})});
  if(G)add([...(G.risultati||[]),...(G.programma||[])],"");
  else if(cid){if(!PUB.camp){if(!MIS._ld){MIS._ld=1;pubLoad().then(()=>{MIS._ld=0;render()}).catch(()=>{MIS._ld=0})}return out}const c=PUB.camp.find(x=>x.id===cid);if(c)add([...((c.dati||{}).risultati||[]),...((c.dati||{}).programma||[])],campNome(c).n)}
  return out}
async function misCollegaCamp(){let C=PUB.camp;if(!C){toast("Carico i campionati…");try{C=await pubLoad()}catch(e){}}C=C||[];
  const L=C.filter(c=>[...((c.dati||{}).risultati||[]),...((c.dati||{}).programma||[])].some(m=>misNoi(m.casa)||misNoi(m.ospite)));
  const cur=S.info&&S.info.campionato&&S.info.campionato.id;
  openSheet(`<h2>Il tuo campionato</h2><p class="muted small" style="margin:4px 0 12px">Le partite e gli orari arrivano da soli nel calendario della squadra.</p>${L.length?`<div class="g-list">${L.map(c=>`<button class="g-row" onclick="misCollegaOk('${c.id}')"><span class="g-ri">${campBadge(c,26)}</span><span class="g-rt"><b>${misE(campNome(c).n)}</b><small>${misE(c.girone&&!/unico/i.test(c.girone)?"Girone "+c.girone:"")}</small></span>${cur===c.id?`<span class="g-pill g">Collegato</span>`:""}</button>`).join("")}</div>`:`<p>Non trovo campionati con il nome “${misE(TEAM)}”.</p>`}`)}
async function misCollegaOk(id){if(await save("info","campionato",{id})){S.info.campionato={id};toast("Campionato collegato: partite aggiunte al calendario");closeSheet();render()}}
function misRisposte(e){const dm=dispMap(e.k==="m"?"m":"t",e.id)||{};const base=e.k==="m"&&(e.o.convocati||[]).length?e.o.convocati:(S.players||[]).map(p=>p.id);const si=base.filter(id=>dm[id]==="si").length,no=base.filter(id=>dm[id]==="no").length;return {si,no,nr:Math.max(0,base.length-si-no)}}
function misCnt(e){const r=misRisposte(e);return `<div class="g-cnt" role="group" aria-label="Risposte dei giocatori"><span class="y"><b>${r.si}</b>presenti</span><span class="n"><b>${r.no}</b>assenti</span><span><b>${r.nr}</b>senza risposta</span></div>`}
function misCrest(n,px){return `<span class="g-crest" style="width:${px}px;height:${px}px">${badge(n,px)}</span>`}
function misVs(m){const noi=TEAM,lor=m.avversario||"Avversario",[h,a]=m.casa?[noi,lor]:[lor,noi];const pl=isPlayed(m);const hs=m.casa?m.golFatti:m.golSubiti,as=m.casa?m.golSubiti:m.golFatti;
  return `<div class="g-vs"><div class="g-sq">${misCrest(h,52)}<b>${misE(h)}</b></div><span class="g-vsx${pl?" ris":""}">${pl?`${misE(hs)}–${misE(as)}`:"VS"}</span><div class="g-sq">${misCrest(a,52)}<b>${misE(a)}</b></div></div>`}
function misWaTxt(e){if(e.k==="m")return typeof convWA==="function"?convWA(e.o):"";return `Allenamento ${TEAM}: ${quandoG(e.data).toLowerCase()}${e.ora?" alle "+e.ora:""}${e.luogo?" · "+e.luogo:""}.\nDite se ci siete nell'app: ${appLink()}`}
function misRow(ic,tit,sub,on,dx,cls){return `<button class="g-row" onclick="${on}"><span class="g-ri ${cls||""}">${misIc(ic,20)}</span><span class="g-rt"><b>${tit}</b>${sub?`<small>${sub}</small>`:""}</span>${dx||`<span class="g-chev">${misIc("right",18)}</span>`}</button>`}
function misSett(off,qui){const L=misLun(off),E=misEventi();let h="";for(let i=0;i<7;i++){const d=new Date(L);d.setDate(L.getDate()+i);const iso=misIso(d),ev=E.filter(e=>e.data===iso);
  h+=`<button class="${iso===todayISO()?"oggi":""} ${qui&&MIS.giorno===iso?"sel":""}" onclick="${qui?`MIS.giorno=MIS.giorno==='${iso}'?null:'${iso}';render()`:`MIS.cv='sett';MIS.wk=${off};MIS.giorno='${iso}';location.hash='partite'`}" aria-label="${misE(misGiorno(iso))}${ev.length?", "+ev.length+" impegni":""}"><span>${MIS_GG[d.getDay()]}</span><b>${d.getDate()}</b><i class="g-dots">${ev.slice(0,3).map(e=>`<i class="${e.k==="m"||e.k==="a"?"m":"t"}"></i>`).join("")}</i></button>`}
  return `<div class="g-wk">${h}</div>`}
function misOggi(){if(loading(["players","matches","trainings","disp"]))return `<div class="view">${header("")}<div class="skel"></div><div class="skel"></div></div>`;
  const nome=(S.member&&(S.member.nome||"").split(" ")[0])||"";const E=misEventi().filter(e=>e.k!=="r"&&e.k!=="a"&&e.data>=todayISO()&&!(e.k==="m"&&isPlayed(e.o)));const e=E[0];
  let big="";
  if(e){const m=e.k==="m";const azPri=m?`<button class="g-btn pri" onclick="misApri('${e.id}')">${cw("matches")?"Prepara la partita":"Apri la partita"}</button>`:`<button class="g-btn pri" onclick="openTraining('${e.id}')">${cw("trainings")&&daysTo(e.data)<=0?"Fai l'appello":"Presenze e assenze"}</button>`;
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
   ${F.length?`<h3 class="g-h3">Da fare</h3><div class="g-list">${F.join("")}</div>`:""}${innerWidth>=1000?misUltime()+misStatoRosa(dd):""}</div>
   ${innerWidth>=1000?`<div><h3 class="g-h3">Questa settimana <a href="#partite" onclick="MIS.wk=0">Calendario</a></h3>${misSett(0)}
   ${poi.length?`<h3 class="g-h3">Dopo</h3><div class="g-list">${poi.map(misRigaEv).join("")}</div>`:""}</div>`:""}</div></div>`}

// ---------- Calendario ----------
function misSeg(){return `<div class="g-seg" role="tablist"><button role="tab" aria-selected="${MIS.tab!=="cla"}" class="${MIS.tab!=="cla"?"on":""}" onclick="MIS.tab='imp';render()">Impegni</button><button role="tab" aria-selected="${MIS.tab==="cla"}" class="${MIS.tab==="cla"?"on":""}" onclick="MIS.tab='cla';render()">Classifica</button></div>`}
// riga di un impegno: orario a sinistra, titolo intero, sotto campo e stato in una riga sola (niente pillole che tagliano il titolo)
function misRigaEv(e,sov){const m=e.k==="m"||e.k==="a",st=[];
  if(e.k==="a"){const g=e.o.gf!=null&&e.o.gf!=="";if(g)st.push([`${e.o.casa?e.o.gf:e.o.gs}–${e.o.casa?e.o.gs:e.o.gf}`,+e.o.gf>+e.o.gs?"g":+e.o.gf<+e.o.gs?"r":""])}
  else if(e.k==="r")st.push(["Orario fisso",""]);
  else if(e.k==="m"&&isPlayed(e.o)){const hs=e.o.casa?e.o.golFatti:e.o.golSubiti,as=e.o.casa?e.o.golSubiti:e.o.golFatti;st.push([`${hs}–${as}`,+e.o.golFatti>+e.o.golSubiti?"g":+e.o.golFatti<+e.o.golSubiti?"r":""])}
  else if(e.k==="m"){const nc=(e.o.convocati||[]).length;if(nc)st.push([nc+" convocati",""]);else if(cw("matches")&&daysTo(e.data)<=7)st.push(["Convocati da fare","a"])}
  else if(e.data<todayISO()){const p=e.o.presenze||{},n=Object.values(p).filter(x=>x==="P").length;if(Object.keys(p).length)st.push([n+" presenti",""]);else if(cw("trainings"))st.push(["Appello da fare","a"])}
  else{const r=misRisposte(e);if(r.si)st.push([r.si+(r.si===1?" confermato":" confermati"),"g"]);if(r.no)st.push([r.no+(r.no===1?" assente":" assenti"),"r"])}
  if(sov)st.push(["Stesso orario di un'altra","a"]);
  const tag=e.k==="r"?"div":"button",click=e.k==="r"||e.k==="a"?"":`onclick="${e.k==="m"?`misApri('${e.id}')`:`openTraining('${e.id}')`}"`;
  return `<${tag} class="g-ev2${m?" m":""}" ${click}><span class="g-ev2t"><b>${misE(e.ora||"–")}</b>${e.fine?`<small>${misE(e.fine)}</small>`:e.ora?"":"<small>da definire</small>"}</span><span class="g-ev2x"><b>${m?`<i class="g-ev2b">${misIc("ball",14)}</i>`:""}${misE(e.tit)}</b><small>${misE(e.luogo||"Campo da definire")}</small>${st.length?`<span class="g-ev2s">${st.map(([t,c])=>`<em class="${c}">${misE(t)}</em>`).join("")}</span>`:""}</span>${tag==="button"?`<span class="g-ev2c">${misIc("right",18)}</span>`:""}</${tag}>`}
const MIS_MESI=["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
function misCal(){if(loading(["matches","trainings","info"]))return `<div class="view">${header("","Calendario")}<div class="skel"></div></div>`;
  if(MIS.tab==="cla"){S.matchTab="cla";const h=vPartite();return `<div class="view">${header("","Classifica")}<button class="g-btn sec sm" style="margin:0 0 12px" onclick="MIS.tab='imp';render()">${misIc("left",16)}Calendario</button>`+h.replace(/<div class="view">/,"").replace(/<h1 class="gzh1">[\s\S]*?<\/h1>/,"").replace(/<p class="gzsub">[\s\S]*?<\/p>/,"")+`</div>`}
  const cv=MIS.cv||(innerWidth>=1000?"sett":"pross"),flt=MIS.flt||"tutti",oggi=todayISO(),ok=e=>flt==="tutti"||(flt==="m"?(e.k==="m"||e.k==="a"):(e.k!=="m"&&e.k!=="a"));
  const E=misEventi().filter(ok);let a,b,tit,griglia;
  if(cv==="pross"){a=oggi;const f=new Date(oggi+"T12:00:00");f.setDate(f.getDate()+30);b=misIso(f);tit="Prossimi 30 giorni";griglia=""}
  else if(cv==="mese"){const o=new Date(oggi+"T12:00:00");o.setDate(1);o.setMonth(o.getMonth()+(MIS.mo||0));const f=new Date(o);f.setMonth(o.getMonth()+1);a=misIso(o);b=misIso(f);tit=MIS_MESI[o.getMonth()]+" "+o.getFullYear();
    const g0=(o.getDay()+6)%7,st=new Date(o);st.setDate(1-g0);let c="";for(let k=0;k<42;k++){const d=new Date(st);d.setDate(st.getDate()+k);const iso=misIso(d),ev=E.filter(e=>e.data===iso),fuori=iso<a||iso>=b;if(k>=35&&fuori&&iso>=b)break;
      c+=`<button class="${iso===oggi?"oggi":""} ${MIS.giorno===iso?"sel":""} ${fuori?"fuori":""}" onclick="MIS.giorno=MIS.giorno==='${iso}'?null:'${iso}';render()" aria-label="${misE(misGiorno(iso))}${ev.length?", "+ev.length+" impegni":""}"><b>${d.getDate()}</b><i class="g-dots">${ev.slice(0,3).map(e=>`<i class="${e.k==="m"||e.k==="a"?"m":"t"}"></i>`).join("")}</i>${ev.slice(0,2).map(e=>`<em class="${e.k==="m"||e.k==="a"?"m":""}">${misE((e.ora?e.ora+" ":"")+e.tit)}</em>`).join("")}</button>`}
    griglia=`<div class="g-mese"><div class="g-mh">${["lun","mar","mer","gio","ven","sab","dom"].map(x=>`<span>${x}</span>`).join("")}</div><div class="g-mg">${c}</div></div>`}
  else{const L=misLun(MIS.wk||0),f=new Date(L);f.setDate(L.getDate()+7);a=misIso(L);b=misIso(f);const fd=new Date(f);fd.setDate(f.getDate()-1);
    tit=L.getMonth()===fd.getMonth()?`${L.getDate()}–${fd.getDate()} ${MIS_MESI[L.getMonth()]}`:`${L.getDate()} ${MIS_MESI[L.getMonth()].slice(0,3)} – ${fd.getDate()} ${MIS_MESI[fd.getMonth()].slice(0,3)}`;griglia=misSett(MIS.wk||0,true)}
  if(MIS.giorno&&(MIS.giorno<a||MIS.giorno>=b))MIS.giorno=null;
  const qui=cv==="mese"?(MIS.mo||0)===0:(MIS.wk||0)===0,nav=d=>cv==="mese"?`MIS.mo=(MIS.mo||0)+${d};MIS.giorno=null;render()`:`MIS.wk=(MIS.wk||0)+${d};MIS.giorno=null;render()`;
  const giorni=[...new Set(E.filter(e=>e.data>=a&&e.data<b).map(e=>e.data))];if(cv!=="pross"&&oggi>=a&&oggi<b&&!giorni.includes(oggi))giorni.push(oggi);giorni.sort();
  const vis=MIS.giorno?[MIS.giorno]:giorni;
  const pcW=cv==="sett"&&innerWidth>=1000&&!MIS.giorno;
  if(pcW){const L0=misLun(MIS.wk||0);griglia=`<div class="g-wgrid">${[0,1,2,3,4,5,6].map(i=>{const d=new Date(L0);d.setDate(L0.getDate()+i);const iso=misIso(d),ev=E.filter(e=>e.data===iso).sort((x,y)=>(x.ora||"").localeCompare(y.ora||""));
    return `<div class="g-wcol${iso===oggi?" oggi":""}"><div class="g-wh"><span>${["lun","mar","mer","gio","ven","sab","dom"][i]}</span><b>${d.getDate()}</b></div>${ev.map(e=>{const m=e.k==="m"||e.k==="a";return `<button class="g-wev${m?" m":""}" onclick="${e.k==="m"?`misApri('${e.id}')`:e.k==="t"?`openTraining('${e.id}')`:`void 0`}"><b>${misE(e.ora||"–")}${e.fine?"–"+misE(e.fine):""}</b><span>${misE(e.tit)}</span><small>${misE(e.luogo||"")}</small></button>`}).join("")||`<p class="g-wv">Libero</p>`}</div>`}).join("")}</div>`}
  const gruppi=pcW?"":cv==="pross"?vis.map(d=>{const L=E.filter(e=>e.data===d);const x=new Date(d+"T12:00:00");
    return `<div class="g-agd"><div class="g-agn${d===oggi?" oggi":""}"><b>${x.getDate()}</b><span>${["dom","lun","mar","mer","gio","ven","sab"][x.getDay()]}</span></div><div class="g-agl"><p>${misE(misGiorno(d))}</p><div class="g-list">${L.map(e=>misRigaEv(e)).join("")||`<p class="g-vuoto">Nessun impegno</p>`}</div></div></div>`}).join(""):vis.map(d=>{const L=E.filter(e=>e.data===d);const ore={};L.forEach(e=>{if(e.ora)ore[e.ora]=(ore[e.ora]||0)+1});
    return `<h3 class="g-dh${d===oggi?" oggi":""}">${misE(misGiorno(d))}</h3>${L.length?`<div class="g-list">${L.map(e=>misRigaEv(e,ore[e.ora]>1)).join("")}</div>`:`<p class="g-vuoto">Nessun impegno</p>`}`}).join("");
  const add=cw("matches")||cw("trainings");
  return `<div class="view g-cal">${header("","Calendario")}
   <div class="g-calbar"><div class="g-seg">${[["pross","Prossimi"],["sett","Settimana"],["mese","Mese"]].map(([k,l])=>`<button class="${cv===k?"on":""}" onclick="MIS.cv='${k}';MIS.giorno=null;render()">${l}</button>`).join("")}</div>${add?`<button class="g-btn pri sm" onclick="misNuovo()">${misIc("plus",16)}Nuovo</button>`:""}</div>
   ${cv==="pross"?"":`<div class="g-wkbar"><button class="g-btn ico" onclick="${nav(-1)}" aria-label="Precedente">${misIc("left",20)}</button><b>${misE(tit)}</b><button class="g-btn ico" onclick="${nav(1)}" aria-label="Successivo">${misIc("right",20)}</button>${qui?"":`<button class="g-btn sec sm" onclick="MIS.wk=0;MIS.mo=0;MIS.giorno=null;render()">Oggi</button>`}</div>`}
   ${griglia}
   <div class="g-fil">${[["tutti","Tutti"],["m","Partite"],["t","Allenamenti"]].map(([k,l])=>`<button class="${flt===k?"on":""}" onclick="MIS.flt='${k}';render()">${l}</button>`).join("")}</div>
   ${pcW?"":gruppi||`<div class="g-empty sm"><p>Nessun impegno ${cv==="mese"?"in questo mese":cv==="pross"?"nei prossimi 30 giorni":"in questa settimana"}.</p></div>`}
   <h3 class="g-h3">Altro</h3><div class="g-list">${misRow("trophy","Classifica","La classifica del campionato","MIS.tab='cla';render()")}${cw("matches")&&!(S.info&&S.info.girone)?misRow("ball","Il tuo campionato",S.info&&S.info.campionato?"Collegato: partite e orari arrivano da soli":"Collegalo: partite e orari arrivano da soli","misCollegaCamp()"):""}${cw("trainings")&&typeof misCampi==="function"?misRow("pin","Orari dei campi","Assegnati dalla società, richieste di campo","openSheet('<h2>Orari dei campi</h2>'+misCampi())"):""}${typeof icsBoxG==="function"?misRow("cal","Aggiungi al calendario del telefono","Partite e allenamenti nel tuo calendario","openSheet('<h2>Calendario del telefono</h2>'+icsBoxG())"):""}</div></div>`}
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
  const F=window.fabFor;if(typeof F==="function")window.fabFor=function(){if(S.mode!=="gioc"&&!senzaPermessi()&&["partite","allenamenti"].includes(S.view))return null;if(S.view==="rosa")return null;return F.apply(this,arguments)}})();

// ---------- Ultime partite (barre) e stato della rosa, come una vera app da allenatore
function misUltime(){const L=[];(S.matches||[]).filter(m=>isPlayed(m)).forEach(m=>L.push({data:m.data,avv:m.avversario||"",gf:+m.golFatti,gs:+m.golSubiti}));
  const gia=new Set(L.map(x=>x.data));try{misUfficiali().filter(m=>m.gf!=null&&m.gf!==""&&!gia.has(m.data)).forEach(m=>L.push({data:m.data,avv:m.avv,gf:+m.gf,gs:+m.gs}))}catch(e){}
  const U=L.filter(x=>x.data<=todayISO()).sort((a,b)=>a.data.localeCompare(b.data)).slice(-10);if(U.length<2)return "";
  const v=U.filter(x=>x.gf>x.gs).length,n=U.filter(x=>x.gf===x.gs).length,p=U.length-v-n,mx=Math.max(1,...U.map(x=>Math.abs(x.gf-x.gs)));
  return `<h3 class="g-h3">Ultime ${U.length} partite <a href="#partite" onclick="MIS.tab='cla'">Classifica</a></h3><section class="g-card g-u10">
   <div class="g-u10b">${U.map(x=>{const d=x.gf-x.gs,h=d?Math.round(10+Math.abs(d)/mx*28):5;return `<span class="g-u10c" title="${misE((x.gf>x.gs?"Vinta ":x.gf<x.gs?"Persa ":"Pareggio ")+x.gf+"–"+x.gs+" con "+x.avv)}"><span class="g-u10u">${d>=0?`<i class="${d>0?"v":"n"}" style="height:${h}px"></i>`:""}</span><span class="g-u10d">${d<0?`<i class="p" style="height:${h}px"></i>`:""}</span><em>${misE(x.gf+"–"+x.gs)}</em><span class="g-u10l">${badge(x.avv,22)}</span></span>`}).join("")}</div>
   <div class="g-u10k"><span><i class="v"></i>Vinte ${v}</span><span><i class="n"></i>Pari ${n}</span><span><i class="p"></i>Perse ${p}</span></div></section>`}
function misStatoRosa(dd){const P=(S.players||[]).slice();if(!P.length)return "";const st=P.map(p=>({p,s:misStato(p,dd)}));const ord={r:0,a:1,g:2};st.sort((a,b)=>ord[a.s.k]-ord[b.s.k]||String(a.p.cognome||a.p.nome).localeCompare(String(b.p.cognome||b.p.nome)));
  const ok=st.filter(x=>x.s.k==="g").length;
  return `<h3 class="g-h3">Stato della rosa <a href="#rosa">Rosa</a></h3><section class="g-card g-sr"><p class="g-srt"><b>${ok}</b> disponibili su ${P.length}</p><div class="g-srl">${st.slice(0,30).map(({p,s})=>`<button class="g-sri ${s.k}" onclick="openPlayer('${p.id}')"><span class="g-sra">${avatar(p)}<i></i></span><b>${misE(p.nome||"")}</b><small>${s.k==="g"?"Disponibile":misE(s.t.split(" · ")[0])}</small></button>`).join("")}</div></section>`}

// ---------- Presenze agli allenamenti ----------
function misPresenze(){if(loading(["players","trainings"]))return `<div class="view">${header("","Presenze")}<div class="skel"></div></div>`;
  const oggi=todayISO(),T=(S.trainings||[]).filter(t=>t.data&&t.data<=oggi&&t.presenze&&Object.keys(t.presenze).length).sort((a,b)=>a.data.localeCompare(b.data)),ult=T.slice(-10);
  const R=(S.players||[]).map(p=>{let P=0,A=0,G=0;T.forEach(t=>{const v=t.presenze[p.id];if(v==="P")P++;else if(v==="A")A++;else if(v==="G")G++});const tot=P+A+G;return {p,P,A,G,pc:tot?Math.round(P*100/tot):null}}).sort((a,b)=>(b.pc??-1)-(a.pc??-1));
  const media=R.filter(r=>r.pc!=null);const med=media.length?Math.round(media.reduce((a,r)=>a+r.pc,0)/media.length):0;
  const dot=(t,p)=>{const v=t.presenze[p.id];return `<i class="g-pd ${v==="P"?"p":v==="A"?"a":v==="G"?"g":""}" title="${misE(t.data)}"></i>`};
  return `<div class="view g-pres">${header(`${T.length} allenamenti registrati · media presenze ${med}%`,"Presenze")}
   <div class="g-ptab"><div class="g-ptr g-pth"><span>Giocatore</span><span>Presenze</span><span class="solo-pc">Presente</span><span class="solo-pc">Giustificato</span><span class="solo-pc">Assente</span><span class="solo-pc">Ultimi ${ult.length}</span></div>
   ${R.map(r=>`<div class="g-ptr"><span class="g-pn">${misE([r.p.nome,r.p.cognome].filter(Boolean).join(" "))}</span><span class="g-pp"><b>${r.pc==null?"–":r.pc+"%"}</b><i class="g-pbar"><i style="width:${r.pc||0}%" class="${r.pc>=75?"ok":r.pc>=50?"me":"ko"}"></i></i></span><span class="solo-pc">${r.P}</span><span class="solo-pc">${r.G}</span><span class="solo-pc">${r.A}</span><span class="solo-pc g-pds">${ult.map(t=>dot(t,r.p)).join("")}</span></div>`).join("")}</div>
   <p class="g-leg"><i class="g-pd p"></i>Presente <i class="g-pd g"></i>Giustificato <i class="g-pd a"></i>Assente</p></div>`}
if(typeof VIEWS_GEST!=="undefined")VIEWS_GEST.presenze=misPresenze;

// Allenamenti e Partite: lo stesso calendario già filtrato, con il suo titolo (tasti in basso del mister)
function misCalF(k,tit){return function(){const o=MIS.flt;MIS.flt=k;let h=misCal();MIS.flt=o;return h.replace(/<div class="g-fil">[\s\S]*?<\/div>/,"").replace(/(<h1[^>]*>)Calendario(<\/h1>)/,"$1"+tit+"$2")}}
if(typeof VIEWS_GEST!=="undefined"){VIEWS_GEST.allenamenti=misCalF("t","Allenamenti");VIEWS_GEST.partite=misCalF("m","Partite");VIEWS_GEST.calendario=misCal;if(typeof TITLES!=="undefined"){TITLES.allenamenti="Allenamenti";TITLES.partite="Partite";TITLES.calendario="Calendario"}}

// ---------- Account del mister (telefono): come giocatore e società, tutto a cartelle ----------
function misIndietro(){return innerWidth<1000?`<button class="gback mback" onclick="location.replace('#home')"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg> Account</button>`:""}
function misAccount(){const nm=[S.member&&S.member.nome,S.member&&S.member.cognome].filter(Boolean).join(" ")||(typeof PUB!=="undefined"&&PUB.prof&&[PUB.prof.nome,PUB.prof.cognome].filter(Boolean).join(" "))||"Mister",ini=nm.split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase();
  const tn=typeof gzTeamName==="function"?gzTeamName():"",rl=(typeof GZ_RN!=="undefined"&&S.member&&GZ_RN[S.member.ruolo])||"Mister";
  const ch='<span class="gzm-c"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></span>';
  const ic=p=>`<span class="gzm-i"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg></span>`;
  const r=(fn,l,p,sub)=>`<button class="gzm-r" onclick="${fn}">${ic(p)}<span class="gzm-x"><b>${l}</b>${sub?`<small>${sub}</small>`:""}</span>${ch}</button>`,go=k=>`location.replace('#${k}')`;
  const E=misEventi().filter(e=>e.data>=todayISO()).sort((a,b)=>(a.data+(a.ora||"")).localeCompare(b.data+(b.ora||"")))[0];
  const nx=E?`${misE(E.tit)} · ${misE(misGiorno(E.data))}${E.ora?" "+misE(E.ora):""}`:"";
  return `<div class="view"><h1 class="ios-acc" style="font-size:34px;font-weight:800;letter-spacing:-.03em;margin:6px 2px 14px">Account</h1>
   <button class="gme" onclick="location.replace('#oggi')"><div class="gfoto"><span class="gzavi ini mav">${misE(ini)}</span></div><div class="gme-t"><h2>${misE(nm)}</h2><p>${misE(rl)} · ${misE(tn)}</p><small>Riepilogo della squadra</small></div>${ch}</button>
   <div class="gzm-l">${r(go("oggi"),"Oggi",'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',"Il riepilogo della squadra")+r(go("allenamenti"),"Allenamenti",'<path d="M12 3.5l6.5 16.5h-13z"/><path d="M8.3 13h7.4M6.8 17h10.4"/>',nx)+r(go("partite"),"Partite",'<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10z"/>')+r(go("calendario"),"Calendario",'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>')}</div>
   <div class="gzm-l">${r(go("rosa"),"Rosa",'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.8 3-6 6-6s5.4 2.2 6 6M16 5.5a3 3 0 0 1 0 6M18 14c1.8.6 3 2.5 3.3 5"/>')+r(go("presenze"),"Presenze agli allenamenti",'<path d="M9 11l2.5 2.5L16 9"/><rect x="3" y="4" width="18" height="17" rx="3"/>')+r(go("video"),"Video",'<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10l5-3v10l-5-3"/>')}</div>
   <div class="gzm-l">${(canQuote()?r(go("quote"),"Quote e pagamenti",'<circle cx="12" cy="12" r="8.5"/><path d="M15 9a4 4 0 1 0 0 6M7 11h6M7 13h6"/>'):"")+r(go("certificati"),"Certificati medici",'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>')}</div>
   <div class="gzm-l">${(S.teams||[]).length>1?r("gzTeamSheet()","Cambia squadra",'<path d="M7 7h11l-3-3M17 17H6l3 3"/>',misE(tn)):""}${r(go("admin"),"Impostazioni squadra",'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>')+r("gzAcctApri(this)","Impostazioni account",'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',"Notifiche, esci")}</div>
   <div id="gzmodi"></div>${(setTimeout(()=>gzModi("gzmodi"),0),"")}</div>`}
if(typeof VIEWS_GEST!=="undefined"){VIEWS_GEST.oggi=misOggi;const _h=VIEWS_GEST.home;VIEWS_GEST.home=function(){return innerWidth<1000?misAccount():_h.apply(this,arguments)};if(typeof TITLES!=="undefined")TITLES.oggi="Oggi"}
