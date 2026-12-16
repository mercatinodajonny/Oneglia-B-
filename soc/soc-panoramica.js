// Golazo · area società: Panoramica. La prima schermata dice cosa c'è da sistemare; ogni numero apre l'elenco già filtrato.
function socPanVai(f){SOC.filtri={...f};SOC.categoria="tutte";socVai("tesserati")}
function socPanTile(n,t,sub,k,fn,ic){return `<button class="span-t ${n?k:"ok"}" onclick="${fn}"><span class="span-i">${sIc(ic,20)}</span><b>${n}</b><span class="span-l">${t}</span><small>${sub}</small></button>`}
SOC_VIEWS.panoramica=()=>{const db=SOC.db,oggi=sOggi();const T=(db.tesserati||[]).filter(t=>!t.archiviato);
  const cert=T.map(t=>socStatoCert(t.id)),scad=cert.filter(c=>c.k==="r").length,inScad=cert.filter(c=>c.k==="y").length;
  const quo=T.map(t=>socStatoQuota(t.id)),rit=quo.filter(q=>q.k==="r"),daPag=quo.filter(q=>q.k==="y"),sRit=rit.reduce((a,q)=>a+(q.resto||0),0),sDa=daPag.reduce((a,q)=>a+(q.resto||0),0);
  const docM=T.filter(t=>socStatoDoc(t.id).manca).length;const rich=(db.richieste||[]).filter(r=>r.stato==="attesa").length;
  const puoQ=socPuo("cassa.leggere");
  const tiles=[socPanTile(scad,"Certificati scaduti o mancanti",inScad?`e ${inScad} in scadenza entro 30 giorni`:"Nessuno in scadenza a breve",scad?"r":inScad?"y":"ok","socPanVai({cert:'Scaduto'})","heart"),
    puoQ?socPanTile(rit.length,"Quote in ritardo",rit.length?sEuro(sRit)+" da incassare":daPag.length?`${daPag.length} da pagare (${sEuro(sDa)}) non ancora scadute`:"Tutte in regola",rit.length?"r":daPag.length?"y":"ok","socPanVai({quota:'In ritardo'})","euro"):"",
    socPanTile(docM,"Tesserati con documenti mancanti","Identità, modulo, privacy, foto e uscite",docM?"y":"ok","socPanVai({doc:'Mancanti'})","doc"),
    socPanTile(rich,"Richieste di campo da decidere","Dai mister delle squadre",rich?"y":"ok","SOC.sub.campi='richieste';socVai('campi')","cal")].filter(Boolean);
  // prossime partite di tutte le squadre
  const sq=id=>(db.squadre.find(s=>s.id===id)||{}).nome||"";const P=(db.tutte||[]).filter(p=>p.data>=oggi).sort((a,b)=>(a.data+a.ora).localeCompare(b.data+b.ora)).slice(0,6);
  const R=(db.tutte||[]).filter(p=>p.data<oggi&&p.gf!=null&&p.gf!=="").sort((a,b)=>(b.data).localeCompare(a.data)).slice(0,4);
  const riga=p=>`<div class="srow span-r"><span class="span-d"><b>${sEsc(new Date(p.data+"T12:00").toLocaleDateString("it-IT",{weekday:"short",day:"numeric"}))}</b><small>${sEsc(p.ora||"")}</small></span><span class="srt2"><b>${p.casa?"vs ":"@ "}${sEsc(p.avversario||"Avversario")}</b><small>${sEsc(sq(p.team_id)||"Squadra")}${p.casa?" · in casa":" · in trasferta"}</small></span></div>`;
  const ris=p=>{const a=+p.gf,b=+p.gs;const k=a>b?"g":a<b?"r":"y";return `<div class="srow span-r"><span class="span-d"><b>${sEsc(new Date(p.data+"T12:00").toLocaleDateString("it-IT",{day:"numeric",month:"short"}))}</b></span><span class="srt2"><b>${p.casa?"vs ":"@ "}${sEsc(p.avversario||"")}</b><small>${sEsc(sq(p.team_id))}</small></span><span class="stag ${k}">${sEsc(p.gf)}–${sEsc(p.gs)}</span></div>`};
  // tesserati per categoria
  const cats=db.categorie.slice().sort((a,b)=>(a.ordine||0)-(b.ordine||0)||a.nome.localeCompare(b.nome));const perCat=cats.map(c=>({c,n:socTesseratiCat(c.id).filter(t=>!t.archiviato).length}));const max=Math.max(1,...perCat.map(x=>x.n));
  const nSq=(db.squadre||[]).filter(s=>!SOC.stagione||!s.season_id||s.season_id===SOC.stagione).length;
  return socTesta("Panoramica",`${T.length} tesserati · ${nSq} squadr${nSq===1?"a":"e"}${db.stagioni.find(s=>s.id===SOC.stagione)?" · stagione "+sEsc(db.stagioni.find(s=>s.id===SOC.stagione).nome):""}`)
   +`<div class="span-g"><div><h3 class="g-h3">Da sistemare</h3><div class="span-tiles">${tiles.join("")}</div>
     <h3 class="g-h3">Tesserati per categoria <a href="#soc-tesserati" onclick="event.preventDefault();socVai('tesserati')">Tutti</a></h3>
     ${perCat.length?`<div class="slist span-cat">${perCat.map(x=>`<button class="srow" onclick="SOC.filtri={};SOC.categoria='${sEsc(x.c.id)}';socVai('tesserati')"><span class="srt2"><b>${sEsc(x.c.nome)}</b><i class="span-bar"><i style="width:${Math.round(x.n/max*100)}%"></i></i></span><span class="span-n">${x.n}</span></button>`).join("")}</div>`
       :`<div class="sempty"><b>Nessuna categoria</b><p>Crea le categorie e le squadre della stagione.</p><button class="sp p" onclick="socVai('societa')">Crea le categorie</button></div>`}</div>
    <div><h3 class="g-h3">Prossime partite <a href="#soc-campi" onclick="event.preventDefault();socVai('campi')">Calendario</a></h3>
     ${P.length?`<div class="slist">${P.map(riga).join("")}</div>`:`<div class="sempty"><p>Nessuna partita in programma. Le inseriscono i mister delle squadre.</p></div>`}
     ${R.length?`<h3 class="g-h3">Ultimi risultati</h3><div class="slist">${R.map(ris).join("")}</div>`:""}</div></div>`};
