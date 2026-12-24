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
  const stat=(ic,l,n,sub,fn)=>`<button class="dsh-k" ${fn?`onclick="${fn}"`:"disabled"}><span class="dsh-ki">${sIc(ic,22)}</span><span class="dsh-kl">${l}</span><b>${n}</b>${sub?`<small>${sub}</small>`:""}${fn?`<span class="dsh-kc">›</span>`:""}</button>`;
  const sq=id=>(db.squadre.find(s=>s.id===id)||{}).nome||"";
  const P=(db.tutte||[]).filter(p=>p.data>=oggi).sort((a,b)=>(a.data+(a.ora||"")).localeCompare(b.data+(b.ora||"")));const p0=P[0];
  const noi=club.nome||S.clubName||"Noi";const stN=club.stemma?`<img src="${sEsc(club.stemma)}" alt="" class="dsh-cr">`:badge(noi,56);
  const dd=d=>new Date(d+"T12:00").toLocaleDateString("it-IT",{weekday:"short",day:"numeric",month:"short"}).replace(/^./,c=>c.toUpperCase());
  const prox=p0?`<div class="dsh-pp"><div class="dsh-ppt"><b>Prossima partita</b><span>${sEsc(sq(p0.team_id)||"")}</span></div>
    <div class="dsh-vs"><div>${p0.casa?stN:badge(p0.avversario,56)}<b>${sEsc(p0.casa?noi:p0.avversario||"Avversario")}</b></div><div class="dsh-or"><small>${sEsc(dd(p0.data))}</small><b>${sEsc(p0.ora||"--:--")}</b></div><div>${p0.casa?badge(p0.avversario,56):stN}<b>${sEsc(p0.casa?p0.avversario||"Avversario":noi)}</b></div></div>
    <div class="dsh-ppf"><span>${p0.casa?"In casa":"In trasferta"}</span><a href="#soc-campi" onclick="event.preventDefault();socVai('campi')">Calendario ›</a></div></div>`
   :`<div class="dsh-pp vuoto"><div class="dsh-ppt"><b>Prossima partita</b></div><p>Nessuna partita in programma. Le inseriscono i mister delle squadre.</p></div>`;
  const fare=[[nAvv,"chat","Avvisi da mandare","Quote, certificati e compleanni","socVai('avvisi')"],[scad,"heart","Certificati scaduti o mancanti",inScad?`e ${inScad} in scadenza entro 30 giorni`:"Visite mediche","socPanVai({cert:'Scaduto'})"],
    puoQ?[rit.length,"euro","Quote in ritardo",rit.length?sEuro(sRit)+" da incassare":"Tutte in regola","socPanVai({quota:'In ritardo'})"]:null,[docM,"doc","Documenti mancanti","Identità, moduli, privacy","socPanVai({doc:'Mancanti'})"],[rich,"cal","Richieste di campo","Da decidere","SOC.sub.campi='richieste';socVai('campi')"]].filter(x=>x&&x[0]);
  const lista=fare.length?fare.map(([n,ic,t,s,fn])=>`<button class="dsh-r" onclick="${fn}"><span class="dsh-ri">${sIc(ic,20)}</span><span class="dsh-rt"><b>${t}</b><small>${s}</small></span><em>${n}</em><span class="sch">›</span></button>`).join("")
   :`<div class="dsh-ok">${sIc("ok",20)}<span>Tutto in regola</span></div>`;
  const altre=P.slice(1,4).map(p=>`<button class="dsh-r" onclick="socVai('campi')"><span class="dsh-dt"><small>${sEsc(new Date(p.data+"T12:00").toLocaleDateString("it-IT",{weekday:"short"}))}</small><b>${sEsc(new Date(p.data+"T12:00").toLocaleDateString("it-IT",{day:"numeric",month:"short"}))}</b></span><span class="dsh-lg">${badge(p.avversario,30)}</span><span class="dsh-rt"><b>${p.casa?"vs ":"@ "}${sEsc(p.avversario||"Avversario")}</b><small>${sEsc(sq(p.team_id))}</small></span><em class="o">${sEsc(p.ora||"")}</em></button>`).join("");
  const rapidi=[["people","Nuovo tesserato","socScheda()"],puoQ?["euro","Registra pagamento","socVai('quote')"]:null,["cal","Calendario campi","socVai('campi')"],["chat","Scrivi ai genitori","socVai('messaggi')"],["print","Stampe e documenti","socVai('stampe')"],["building","Dati società","socVai('societa')"]].filter(Boolean);
  return `<div class="dsh-h"><h1>${nome?"Bentornato, "+sEsc(nome):"La tua società"}</h1><p>Ecco la situazione della ${sEsc(noi)}.</p></div>
   <div class="dsh-ks">${stat("people","Tesserati",T.length,"","socVai('tesserati')")}${stat("badge","Squadre",nSq,"","socVai('societa')")}${stat("cal","Allenamenti",socSettAll(),"questa settimana","socVai('campi')")}${puoQ?stat("euro","Quote da incassare","€ "+Math.round(res).toLocaleString("it-IT",{useGrouping:"always"}),rit.length?rit.length+" in ritardo":"","socVai('quote')"):""}</div>
   <div class="dsh-2"><div class="dsh-col">${prox}${altre?`<div class="dsh-c dsh-pi"><div class="dsh-ct"><b>Prossimi impegni</b><a href="#soc-campi" onclick="event.preventDefault();socVai('campi')">Calendario ›</a></div>${altre}</div>`:""}</div><div class="dsh-c"><div class="dsh-ct"><b>Da sistemare</b><a href="#soc-avvisi" onclick="event.preventDefault();socVai('avvisi')">Vedi tutto ›</a></div>${lista}</div></div>
   <h2 class="dsh-h2">Accessi rapidi</h2><div class="dsh-q">${rapidi.map(([ic,l,fn])=>`<button onclick="${fn}">${sIc(ic,24)}<span>${l}</span></button>`).join("")}</div>`};
