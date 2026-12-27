// Golazo · area società: Panoramica. La prima schermata dice cosa c'è da sistemare; ogni numero apre l'elenco già filtrato.
function socPanVai(f){SOC.filtri={...f};SOC.categoria="tutte";socVai("tesserati")}
function socPanTile(n,t,sub,k,fn,ic){return `<button class="span-t ${n?k:"ok"}" onclick="${fn}"><span class="span-i">${sIc(ic,20)}</span><b>${n}</b><span class="span-l">${t}</span><small>${sub}</small></button>`}
function socSettAll(){const o=new Date(sOggi()+"T12:00");const lun=new Date(o);lun.setDate(o.getDate()-((o.getDay()+6)%7));let n=0;
  for(let i=0;i<7;i++){const d=new Date(lun);d.setDate(lun.getDate()+i);const iso=d.toISOString().slice(0,10);try{n+=socOccupazioni(iso).filter(x=>(x.tipo||"allenamento")==="allenamento").length}catch(e){}}return n}
SOC_VIEWS.panoramica=()=>{const db=SOC.db,oggi=sOggi();const T=(db.tesserati||[]).filter(t=>!t.archiviato);
  const cert=T.map(t=>socStatoCert(t.id)),scad=cert.filter(c=>c.k==="r").length,inScad=cert.filter(c=>c.k==="y").length;
  const puoQ=socPuo("cassa.leggere");const quo=puoQ?T.map(t=>socStatoQuota(t.id)):[],rit=quo.filter(q=>q.k==="r"),sRit=rit.reduce((a,q)=>a+(q.resto||0),0);
  let res=0;if(puoQ&&typeof socQuoteCat==="function")socQuoteCat().forEach(q=>socRate(q).forEach(r=>{res+=r.resto||0}));
  const docM=T.filter(t=>socStatoDoc(t.id).manca).length;const rich=(db.richieste||[]).filter(r=>r.stato==="attesa").length;
  const nAvv=typeof avvLista==="function"?avvLista().filter(x=>x.k!=="co").length:0;
  const nSq=(db.squadre||[]).filter(s=>!SOC.stagione||!s.season_id||s.season_id===SOC.stagione).length;
  const nome=((S.member&&S.member.nome)||"").trim().split(/\s+/)[0];const club=db.club||{};
  const sq=id=>(db.squadre.find(s=>s.id===id)||{}).nome||"";
  const P=(db.tutte||[]).filter(p=>p.data>=oggi).sort((a,b)=>(a.data+(a.ora||"")).localeCompare(b.data+(b.ora||"")));const p0=P[0];
  const noi=club.nome||S.clubName||"Noi";const stN=club.stemma?`<img src="${sEsc(club.stemma)}" alt="" class="dsh-cr">`:badge(noi,48);
  const dd=d=>new Date(d+"T12:00").toLocaleDateString("it-IT",{weekday:"short",day:"numeric",month:"short"}).replace(/^./,c=>c.toUpperCase());
  const chv=`<span class="ios-ch" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></span>`;
  const prox=p0?`<button class="ios-sh" onclick="socVai('campi')"><b>Prossima partita</b>${chv}</button><button class="ios-match" onclick="socVai('campi')"><span class="ios-mc">${sEsc(sq(p0.team_id))}${p0.camp?" · "+sEsc(p0.camp):""}</span>
    <span class="ios-vs"><span>${p0.casa?stN:badge(p0.avversario,48)}<b>${sEsc(p0.casa?noi:p0.avversario||"")}</b></span><span class="ios-t"><small>${sEsc(dd(p0.data))}</small><b>${sEsc(p0.ora?p0.ora.slice(0,5):"--:--")}</b></span><span>${p0.casa?badge(p0.avversario,48):stN}<b>${sEsc(p0.casa?p0.avversario||"":noi)}</b></span></span>
    <span class="ios-loc">${p0.casa?"In casa":"In trasferta"}</span></button>`:"";
  const ult=(db.tutte||[]).filter(p=>p.data<oggi&&p.gf!=null&&p.gf!=="").sort((a,b)=>b.data.localeCompare(a.data))[0];
  const row=(ic,l,n,fn,rosso)=>`<button class="ios-row" onclick="${fn}"><span class="ios-ri">${sIc(ic,22)}</span><span class="ios-rl">${l}</span>${n?`<em class="${rosso?"r":""}">${n}</em>`:""}${chv}</button>`;
  const grp=(t,L)=>`<div class="ios-list">${L.filter(Boolean).map(([ic,l,n,fn,r])=>row(ic,l,n,fn,r&&n)).join("")}</div>`;
  const fare=[[scad,"heart","Certificati medici","socPanVai({cert:'Scaduto'})"],puoQ?[rit.length,"euro","Quote in ritardo","socPanVai({quota:'In ritardo'})"]:null,[docM,"doc","Documenti mancanti","socPanVai({doc:'Mancanti'})"],[rich,"cal","Richieste di campo","SOC.sub.campi='richieste';socVai('campi')"],[nAvv,"chat","Avvisi da mandare","socVai('avvisi')"]].filter(x=>x&&x[0]);
  const _sez=[["people","Tesserati",T.length,"socVai('tesserati')"],["cal","Calendario","", "socVai('campi')"],puoQ?["euro","Quote e pagamenti","","socVai('quote')"]:null,puoQ?["euro","Amministrazione","","socVai('contabilita')"]:null,["chat","Comunicazioni","","socVai('messaggi')"],["print","Documenti","","socVai('stampe')"],["badge","Staff","","socVai('staff')"],["building","Impostazioni","","socVai('societa')"]].filter(Boolean);
  const stG=club.stemma?`<img src="${sEsc(club.stemma)}" alt="" class="ios-cst">`:badge(noi,84);
  const pr=p0?`${sEsc(dd(p0.data))}${p0.ora?" · "+sEsc(p0.ora.slice(0,5)):""}`:"";
  const rn=(typeof GZ_RN!=="undefined"&&S.member&&GZ_RN[S.member.ruolo])||"Società",pf=typeof PUB!=="undefined"&&PUB.prof,un=(pf&&[pf.nome,pf.cognome].filter(Boolean).join(" "))||[S.member&&S.member.nome,S.member&&S.member.cognome].filter(Boolean).join(" ")||nome||"",ini=un.split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join("").toUpperCase()||"?";
  return `<div class="ios-dash"><h1 class="ios-acc">Account</h1><button class="ios-me" onclick="socVai('societa')"><span class="ios-mef">${pf&&pf.foto?`<img class="gzavi" src="${sEsc(pf.foto)}" alt="">`:`<span class="gzavi ini">${sEsc(ini)}</span>`}</span><span class="ios-met"><b>${sEsc(un)}</b><span>${sEsc(rn)} · ${sEsc(noi)}</span><small>${SOC.stagioneNome?"Stagione "+sEsc(SOC.stagioneNome)+" · ":""}dati della società</small></span>${chv}</button>
   <div class="ios-list"><button class="ios-row" onclick="socVai('campi')"><span class="ios-ri">${sIc("cal",22)}</span><span class="ios-rl">Partite<small>${p0?"Prossima: "+sEsc(p0.casa?p0.avversario||"":p0.avversario||"")+" · "+pr:"Nessuna partita in programma"}</small></span>${chv}</button></div>
   ${grp("La squadra",[["people","Tesserati",T.length,"socVai('tesserati')",0],["badge","Staff","","socVai('staff')",0]])}
   ${grp("Segreteria",[["heart","Certificati medici",scad,"socPanVai({cert:'Scaduto'})",1],["folder","Documenti",docM,"socVai('stampe')",1],puoQ?["euro","Quote e pagamenti",rit.length,"socVai('quote')",1]:null,puoQ?["building","Amministrazione","","socVai('contabilita')",0]:null])}
   ${grp("Organizzazione",[["cal","Calendario e campi",rich,"socVai('campi')",1],["chat","Comunicazioni",nAvv,"socVai('messaggi')",1],["building","Impostazioni società","","socVai('societa')",0],["altro","Impostazioni account","","gzAcctApri(this)",0]])}<div id="gzmodi"></div>${(setTimeout(()=>gzModi("gzmodi"),0),"")}
</div>`};


// altre aree dello stesso account (giocatore, mister…): "Passa a…" in fondo alla dashboard
async function socModi(){const box=document.getElementById("smodi");if(!box||typeof ambientiDi!=="function")return;
  try{if(!PUB.acc&&typeof SB!=="undefined"&&SB){const r=await SB.rpc("my_access");PUB.acc=r.data||[]}}catch(e){}
  const cur=typeof gzAttuale==="function"?gzAttuale():null,A=ambientiDi().filter(x=>x.key!==cur&&!(x.k==="soc"&&!((PUB.acc||[])[x.i]||{}).team_id&&(((PUB.acc||[])[x.i]||{}).club_id===S.club)));SOC._amb=A;if(!A.length||!document.getElementById("smodi"))return;
  const chv='<span class="ios-ch" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></span>';
  box.innerHTML=`<div class="ios-gt">Cambia modalità</div><div class="ios-list">${A.map((x,i)=>{const z=gzArea(x);return `<button class="ios-row" onclick="gzVai(SOC._amb[${i}])"><span class="ios-ri"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h11l-3-3M17 17H6l3 3"/></svg></span><span class="ios-rl">Passa a ${sEsc(z.l.toLowerCase())}<small>${sEsc(z.sub||"")}</small></span>${chv}</button>`}).join("")}</div>`}
