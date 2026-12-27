/* Golazo · Area Società (rifatta da zero)
   Stato, dati, router (#soc-…), menu, barra Stagione/Categoria e pezzi comuni.
   Non usa nessuna schermata del mister (VIEWS_GEST). */
"use strict";
const SOC={stagione:null,categoria:"tutte",schermata:"panoramica",sub:{},sel:new Set(),q:"",filtri:{},db:null,carico:false,err:null};
try{Object.assign(SOC,JSON.parse(localStorage.getItem("gz_soc")||"{}"),{sel:new Set(),db:null,carico:false})}catch(e){}
function socSalvaStato(){try{localStorage.setItem("gz_soc",JSON.stringify({stagione:SOC.stagione,categoria:SOC.categoria,schermata:SOC.schermata,sub:SOC.sub}))}catch(e){}}
const SOC_VOCI=[["panoramica","Dashboard","home"],["campi","Campi","cal"],["tesserati","Tesserati","people"],["quote","Quote","euro"],["messaggi","Messaggi","chat"],["staff","Staff e contratti","badge"],["stampe","Stampe","print"],["societa","Società","building"]];
const SOC_IC={camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M9 11h2l1-2 1.5 4 1-2H16"/>',doc:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',avviso:'<path d="M12 3.5 2.8 19.5h18.4z"/><path d="M12 10v4.5M12 17.2v.3"/>',home:'<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5V14h4v5.5"/>',cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18"/>',people:'<circle cx="9" cy="8" r="3.4"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17.2" cy="9" r="2.6"/><path d="M17.6 14c2.2.3 3.6 2 4 4.6"/>',
  euro:'<circle cx="12" cy="12" r="9"/><path d="M15 8.6a4 4 0 1 0 0 6.8M7.6 11h6M7.6 13.4h6"/>',chat:'<path d="M4 5.5h16v10H9l-5 4z"/>',badge:'<rect x="4" y="3.5" width="16" height="17" rx="3"/><circle cx="12" cy="10" r="2.8"/><path d="M7.5 17c.8-2 2.4-3 4.5-3s3.7 1 4.5 3"/>',
  print:'<path d="M7 8V3.5h10V8"/><rect x="3.5" y="8" width="17" height="8.5" rx="2.5"/><path d="M7 14h10v6.5H7z"/>',building:'<path d="M4 21V7l8-4 8 4v14"/><path d="M9 21v-5h6v5M8 10h2M14 10h2"/>',
  altro:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',search:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  ok:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',plus:'<path d="M12 5v14M5 12h14"/>',folder:'<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',dots:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>'};
const sIc=(k,sz)=>`<svg viewBox="0 0 24 24" width="${sz||20}" height="${sz||20}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SOC_IC[k]||""}</svg>`;
const sEsc=s=>esc(s==null?"":String(s));
const sEuro=v=>(+v||0).toLocaleString("it-IT",{style:"currency",currency:"EUR"});
const sData=d=>d?new Date(d+"T12:00").toLocaleDateString("it-IT",{day:"numeric",month:"short",year:"numeric"}):"";
const sOggi=()=>todayISO();
const sTel=()=>window.matchMedia("(max-width:999px)").matches;
function sFatto(msg,annulla){if(annulla)toastAz(msg||"Fatto","Annulla",annulla);else toast(msg||"Fatto")}

// ---------- chi entra nell'area società
function socAttiva(){return !!(S.isSoc&&S.mode!=="gioc"&&!senzaPermessi()&&S.club)}
const socDemo=()=>!SB||S.demo||!S.fcore||S.club==="demo";
const socPuo=p=>!S.perms||can(p);

// ---------- dati (tabelle vere su Supabase; in demo: dati di esempio dichiarati)
// dati riservati della società (codice fiscale del legale rappresentante, firma): solo a chi gestisce la società
const CLUB_PUB="id,nome,tipo,codice_fiscale,partita_iva,sede,email,telefono,matricola_figc,stato,piano,created_at,abbonamento,forma_giuridica,rasd,sede_legale,impianto,pec,legale_nome,legale_carica,comitato,delegazione,colori,stemma,chiave_pubblica,creato_da,prova_dal,iban,safeguarding,soglia_compensi";
async function socRiservati(cl){try{if(!cl||!cl.id||!(typeof can==="function"&&can("societa.gestire")))return;let r=await SB.rpc("club_riservati",{c:cl.id});
  if(r.error)r=await SB.from("clubs").select("legale_cf,firma").eq("id",cl.id).maybeSingle();const d=Array.isArray(r.data)?r.data[0]:r.data;if(d){cl.legale_cf=d.legale_cf;cl.firma=d.firma}}catch(e){}}
async function socCarica(force){if(SOC.carico&&!force)return;SOC.carico=true;SOC.err=null;
  if(socDemo()){SOC.db=socDemoDb();SOC.carico="ok";socRender();return}
  const c=S.club,q=(t,sel)=>SB.from(t).select(sel||"*").eq("club_id",c);
  try{const R=await Promise.all([SB.from("seasons").select("*").eq("club_id",c).order("inizio",{ascending:false}),SB.from("teams").select("*").eq("club_id",c),q("categorie"),q("tesserati"),q("tesseramenti"),q("genitori"),q("certificati"),q("documenti"),q("consensi"),
      q("piani_quota"),q("quote"),q("incassi"),q("campi"),q("regole_campo"),q("eccezioni_campo"),q("chiusure_campo"),q("richieste_spostamento"),q("staff_soc"),q("contratti"),q("compensi"),q("messaggi"),SB.from("clubs").select(CLUB_PUB).eq("id",c).maybeSingle(),q("famiglie"),q("movimenti")]);
    const k=["stagioni","squadre","categorie","tesserati","tesseramenti","genitori","certificati","documenti","consensi","piani","quote","incassi","campi","regole","eccezioni","chiusure","richieste","staff","contratti","compensi","messaggi","club","famiglie","movimenti"];
    const db={};R.forEach((r,i)=>{db[k[i]]=r.error?(k[i]==="club"?null:[]):r.data||(k[i]==="club"?null:[])});db.club=db.club||{id:c,nome:S.clubName};SOC.db=db;await socRiservati(db.club);
    if(!SOC.stagione||!db.stagioni.some(s=>s.id===SOC.stagione))SOC.stagione=(db.stagioni.find(s=>s.attiva)||db.stagioni[0]||{}).id||null;
    await socPartite();SOC.carico="ok"}catch(e){SOC.err="Non riesco a caricare i dati della società";SOC.carico=false}
  socRender()}
// partite in casa: dal calendario delle squadre (solo data, ora, avversario: niente convocazioni)
async function socPartite(){const db=SOC.db;db.partite=[];db.tutte=[];
  try{const r=await SB.from("docs").select("team_id,data").eq("club_id",S.club).eq("col","matches");(r.data||[]).forEach(x=>{const m=x.data||{};if(m.data)db.tutte.push({team_id:x.team_id,data:m.data,ora:m.ora||"",avversario:m.avversario||"",casa:!!m.casa,gf:m.golFatti,gs:m.golSubiti});if(m.casa&&m.data)db.partite.push({team_id:x.team_id,data:m.data,ora:m.ora||"",avversario:m.avversario||"",luogo:m.luogo||""})})}catch(e){}}
function socDemoDb(){const T=(S.teams&&S.teams.length?S.teams:[{id:S.team||"demo",nome:gzTeamName()||"Squadra"}]);const sid="demo-stagione";
  const db={demo:true,club:{id:S.club,nome:S.clubName||"Società di esempio",stato:"prova"},stagioni:[{id:sid,nome:"2026/2027",inizio:"2026-07-01",fine:"2027-06-30",attiva:true}],
    categorie:[],squadre:[],tesserati:[],tesseramenti:[],genitori:[],certificati:[],documenti:[],consensi:[],piani:[],quote:[],incassi:[],campi:[{id:"c1",nome:"Campo A",impianto:"Comunale",tipo:"11",diviso:true},{id:"c2",nome:"Campo B",impianto:"Comunale",tipo:"7",diviso:false}],
    regole:[],eccezioni:[],chiusure:[],richieste:[],staff:[],contratti:[],compensi:[],messaggi:[],famiglie:[],partite:[],tutte:[],movimenti:[]};
  T.forEach((t,i)=>{const cid="cat"+i;db.categorie.push({id:cid,nome:t.categoria||t.nome,fascia:/under|allievi|giov/i.test(t.categoria||t.nome)?"Giovanili":"Prima squadra",formato:11,ordine:i});db.squadre.push({id:t.id,nome:t.nome,categoria_id:cid,season_id:sid});
    const d=gzDati(t.id);(d.players||[]).forEach(p=>{const id="t"+p.id;db.tesserati.push({id,nome:p.nome||"",cognome:p.cognome||"",numero:p.numero,ruolo:p.ruolo,nascita:p.nascita||null,telefono:p.telefono||""});db.tesseramenti.push({tesserato_id:id,season_id:sid,team_id:t.id,stato:"bozza"});
      if(p.certScad)db.certificati.push({id:"ce"+p.id,tesserato_id:id,tipo:"agonistico",scadenza:p.certScad});if(p.telGenitore)db.genitori.push({id:"g"+p.id,tesserato_id:id,relazione:"Genitore",nome:"",telefono:p.telGenitore,riferimento:true})});
    (d.matches||[]).filter(m=>m.casa).forEach(m=>db.partite.push({team_id:t.id,data:m.data,ora:m.ora,avversario:m.avversario}));
    db.regole.push({id:"r"+i,team_id:t.id,campo_id:"c1",meta:i%2?"sud":"nord",giorni:[2,4],inizio:i%2?"17:00":"18:30",fine:i%2?"18:30":"20:00",dal:"2026-09-01",al:"2027-05-31"})});
  if(S.demo){let k=0;const rnd=()=>{k=(k*9301+49297)%233280;return k/233280};const dd=n=>{const x=new Date();x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};
    T.forEach((t,i)=>{const dt=gzDati(t.id),eur=/piccoli|pulcini/i.test(t.categoria||t.nome)?240:/prima/i.test(t.nome)?0:360;
      (dt.matches||[]).forEach(m=>db.tutte.push({team_id:t.id,data:m.data,ora:m.ora||"",avversario:m.avversario||"",casa:!!m.casa,gf:m.golFatti,gs:m.golSubiti}));
      const pid="pi"+i;if(eur)db.piani.push({id:pid,season_id:sid,team_id:t.id,nome:"Quota "+t.nome,importo:eur,rate:[{importo:eur/3,scadenza:dd(-70)},{importo:eur/3,scadenza:dd(-10)},{importo:eur/3,scadenza:dd(50)}]});
      (dt.players||[]).forEach((p,j)=>{const id="t"+p.id,r=rnd();
        DOC_RICHIESTI.forEach(([tp])=>{if(rnd()<.95)db.documenti.push({id:"d"+id+tp,tesserato_id:id,tipo:tp,stato:"ok"})});
        if(eur){const qid="q"+id;db.quote.push({id:qid,tesserato_id:id,piano_id:pid});const pag=r<.6?3:r<.85?2:r<.95?1:0;for(let x=0;x<pag;x++)db.incassi.push({id:"in"+id+x,season_id:sid,quota_id:qid,rata:x,tesserato_id:id,importo:eur/3,data:dd(-75+x*30),metodo:"Contanti",numero:db.incassi.length+1})}
        if(!db.genitori.some(g=>g.tesserato_id===id)&&/^20(0[89]|1)/.test(p.nascita||""))db.genitori.push({id:"g"+id,tesserato_id:id,relazione:"Genitore",nome:"Genitore di "+p.nome,telefono:"",riferimento:true})})});
    [["uscita",420,"Affitto campi","Comune","Bonifico",-40],["entrata",1500,"Sponsor","Pizzeria del porto","Bonifico",-35],["uscita",180,"Arbitri e tasse gara","Delegazione","Bonifico",-21],["uscita",640,"Materiale sportivo","Negozio sport","Carta",-60],["entrata",300,"Torneo o evento","Torneo di Natale","Contanti",-7],["uscita",95,"Visite mediche","Centro medico","Bonifico",-14]].forEach(([tipo,importo,causale,controparte,metodo,n],i)=>db.movimenti.push({id:"mvd"+i,tipo,importo,causale,controparte,metodo,data:dd(n),season_id:sid}));
    db.richieste=[{id:"rq1",team_id:T[4]?T[4].id:T[0].id,stato:"attesa",da_data:dd(2),da_inizio:"18:30",a_data:dd(2),a_inizio:"17:00",a_fine:"18:30",a_campo:"c1",a_meta:"nord",motivo:"Partita spostata, serve il campo prima"},{id:"rq2",team_id:T[6]?T[6].id:T[0].id,stato:"attesa",da_data:dd(4),da_inizio:"19:00",a_data:dd(5),a_inizio:"19:00",a_fine:"20:30",a_campo:"c2",motivo:"Recupero allenamento"}]}
  SOC.stagione=sid;return db}
// righe della stagione/categoria scelte
function socSquadreCat(cat){const db=SOC.db;return db.squadre.filter(t=>(!t.season_id||t.season_id===SOC.stagione)&&(cat==null||cat==="tutte"||t.categoria_id===cat))}
function socTesseratiCat(cat){const db=SOC.db,teams=new Set(socSquadreCat(cat).map(t=>t.id));
  const ids=new Set(db.tesseramenti.filter(x=>x.season_id===SOC.stagione&&(cat==="tutte"||teams.has(x.team_id))).map(x=>x.tesserato_id));
  return db.tesserati.filter(t=>ids.has(t.id)&&!t.archiviato)}
function socCatDi(tid){const db=SOC.db,ts=db.tesseramenti.find(x=>x.tesserato_id===tid&&x.season_id===SOC.stagione);const sq=ts&&db.squadre.find(t=>t.id===ts.team_id);return sq?db.categorie.find(c=>c.id===sq.categoria_id):null}
const socNome=t=>[t.cognome,t.nome].filter(Boolean).join(" ")||"Senza nome";
const socSolaLettura=()=>{const s=SOC.db&&SOC.db.stagioni.find(x=>x.id===SOC.stagione);return !!(s&&!s.attiva)};

// stati scritti a parole
function socStatoCert(tid){const c=SOC.db.certificati.filter(x=>x.tesserato_id===tid).sort((a,b)=>(b.scadenza||"").localeCompare(a.scadenza||""))[0];
  if(!c||!c.scadenza)return {k:"r",t:"Mancante",c};const n=Math.round((new Date(c.scadenza)-new Date(sOggi()))/864e5);return n<0?{k:"r",t:"Scaduto",c}:n<=30?{k:"y",t:"Scade il "+sData(c.scadenza),c}:{k:"g",t:"In regola",c}}
const DOC_RICHIESTI=[["identita","Documento d'identità"],["tesseramento","Modulo di tesseramento"],["privacy","Consenso privacy"],["foto","Consenso foto e video"],["uscite","Consenso uscite e trasporto"]];
function socStatoDoc(tid){const d=SOC.db.documenti.filter(x=>x.tesserato_id===tid&&x.stato!=="mancante"),c=SOC.db.consensi.filter(x=>x.tesserato_id===tid);
  const ok=DOC_RICHIESTI.filter(([k])=>d.some(x=>x.tipo===k)||c.some(x=>x.tipo===k)).length,manca=DOC_RICHIESTI.length-ok;
  return manca?{k:manca===DOC_RICHIESTI.length?"r":"y",t:manca===1?"Manca 1 documento":"Mancano "+manca+" documenti",manca}:{k:"g",t:"Completi",manca:0}}
function socRate(q){const db=SOC.db,p=db.piani.find(x=>x.id===q.piano_id);if(!p)return [];let R=(p.rate||[]).map((r,i)=>({i,importo:+r.importo||0,scadenza:r.scadenza}));
  const tot=R.reduce((a,r)=>a+r.importo,0)||+p.importo||0;if(!R.length)R=[{i:0,importo:+p.importo||0,scadenza:null}];
  const v=+q.variazione||0;if(v&&R.length){R[R.length-1].importo=Math.max(0,R[R.length-1].importo+v)}
  const inc=db.incassi.filter(x=>x.quota_id===q.id&&!x.stornato);R.forEach(r=>{r.pagato=inc.filter(x=>x.rata===r.i).reduce((a,x)=>a+(+x.importo||0),0);r.resto=Math.max(0,r.importo-r.pagato)});return R}
function socStatoQuota(tid){const q=SOC.db.quote.find(x=>x.tesserato_id===tid&&SOC.db.piani.some(p=>p.id===x.piano_id&&p.season_id===SOC.stagione));
  if(!q)return {k:"n",t:"Nessun piano"};const R=socRate(q),oggi=sOggi();const ritardo=R.filter(r=>r.resto>0&&r.scadenza&&r.scadenza<oggi);const resto=R.reduce((a,r)=>a+r.resto,0);
  return ritardo.length?{k:"r",t:"In ritardo · "+sEuro(ritardo.reduce((a,r)=>a+r.resto,0)),resto}:resto>0?{k:"y",t:"Da pagare · "+sEuro(resto),resto}:{k:"g",t:"Pagata",resto:0}}
const sTag=s=>`<span class="stag ${s.k}">${sEsc(s.t)}</span>`;
function socRiferimento(tid){const G=SOC.db.genitori.filter(g=>g.tesserato_id===tid);return G.find(g=>g.riferimento)||G[0]||null}

// ---------- router
function socRoute(){if(SOC.sel)SOC.sel.clear();SOC_AZ=null;try{if(sessionStorage.getItem("gz_dash")){sessionStorage.removeItem("gz_dash");if(innerWidth<1000)history.replaceState(null,"","#soc-panoramica")}}catch(e){}const h=location.hash.slice(1);if(!h.startsWith("soc-")){history.replaceState(null,"","#soc-"+(SOC.schermata||"panoramica"))}
  const v=(location.hash.slice(5)||"panoramica").split("/")[0];SOC.schermata=SOC_VOCI.some(x=>x[0]===v)||v==="altro"||v==="avvisi"?v:"panoramica";socSalvaStato();socRender();window.scrollTo(0,0)}
function socVai(v){location.replace("#soc-"+v)}
const SOC_VIEWS={};
function socRender(){if(!socAttiva())return;document.body.classList.add("soc-on");socMenu();const app=$("#app");
  if(!SOC.carico){app.innerHTML=`<div class="sv"><div class="sskel"></div><div class="sskel"></div></div>`;socCarica();return}
  if(SOC.carico!=="ok"){app.innerHTML=`<div class="sv"><div class="sempty"><b>${sEsc(SOC.err||"Caricamento…")}</b><button class="sp p" onclick="SOC.carico=false;socCarica(true)">Riprova</button></div></div>`;return}
  if(typeof socAutoPartite==="function"&&SOC._autoDb!==SOC.db)socAutoPartite();
  const f=SOC_VIEWS[SOC.schermata]||SOC_VIEWS.campi;let body="";try{body=f()}catch(e){console.error(e);body=`<div class="sempty"><b>Qualcosa non ha funzionato</b><p>${sEsc(e.message)}</p></div>`}
  app.innerHTML=`<div class="sv">${socBarra()}${body}</div>${socSelBar()}`;const fab=$("#fab");if(fab)fab.hidden=true}
const SOC_ORD=["panoramica","campi","tesserati","quote","contabilita","messaggi","stampe","staff","societa"],SOC_LAB={panoramica:"Dashboard",campi:"Calendario",tesserati:"Tesserati",quote:"Quote e pagamenti",contabilita:"Amministrazione",messaggi:"Comunicazioni",stampe:"Documenti",staff:"Staff",societa:"Impostazioni"},SOC_LABM={campi:"Campi",quote:"Quote"};
function socMenu(){const nav=$("#nav");if(!nav)return;nav.style.display="";const tel=sTel();const voci=SOC_ORD.map(k=>SOC_VOCI.find(v=>v[0]===k)).filter(Boolean).filter(([k])=>(k!=="quote"&&k!=="contabilita")||socPuo("cassa.leggere")).map(([k,l,i])=>[k,(tel&&SOC_LABM[k])||SOC_LAB[k]||l,i]);
  const k="soc:"+tel+voci.map(x=>x[0])+":"+SOC.schermata+":"+(SOC.db&&SOC.db.club&&SOC.db.club.nome);if(nav.dataset.m===k)return;nav.dataset.m=k;
  const club=SOC.db&&SOC.db.club||{nome:S.clubName};const mob=[];
  nav.innerHTML=`<div class="snclub">${club.stemma?`<img src="${sEsc(club.stemma)}" alt="">`:`<span class="sini">${sEsc((club.nome||"S").slice(0,1))}</span>`}<span><b>${sEsc(club.nome||"La tua società")}</b><small>Area società</small></span></div>`
   +[["partite","Home",'<path d="M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>'],["live","Live",'<circle cx="12" cy="12" r="2"/><path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8"/>'],["notizie","Notizie",'<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8 9h8M8 13h8M8 17h5"/>'],["cerca","Cerca",'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>']].map(([k,l,ic])=>`<a href="#" class="m" onclick="event.preventDefault();socEsci();pubGo('${k}')"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ic}</svg><span>${l}</span></a>`).join("")
   +`<a href="#soc-panoramica" class="m on" onclick="event.preventDefault();location.replace('#soc-panoramica')"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg><span>Account</span></a>`
   +voci.map(([v,l,i])=>`<a href="#soc-${v}" data-v="${v}" onclick="event.preventDefault();location.replace('#soc-${v}')" class="${mob.includes(v)?"m":"d"} ${SOC.schermata===v||(v==="panoramica"&&SOC.schermata==="avvisi")?"on":""}" ${SOC.schermata===v?'aria-current="page"':""}>${sIc(i,22)}<span>${l}</span></a>`).join("")
   +`<a href="#soc-altro" data-v="altro" onclick="event.preventDefault();location.replace('#soc-altro')" class="x ${["staff","stampe","societa","altro","messaggi","contabilita"].includes(SOC.schermata)?"on":""}">${sIc("altro",22)}<span>Altro</span></a>`
   +(S.demo?`<button class="snout" onclick="location.href=location.pathname">${sIc("home",20)}<span>Esci dalla prova</span></button>`:`<a href="#" class="d snapp" onclick="event.preventDefault();socEsci()"><img src="assets/golazo-icona.svg" alt="" width="22" height="22"><span>Torna all'app</span></a>`)}
function socEsci(){document.body.classList.remove("soc-on");toGolazo()}
// barra fissa: Categoria a sinistra, Stagione a destra
function socBarra(){const db=SOC.db;const cats=db.categorie.slice().sort((a,b)=>(a.ordine||0)-(b.ordine||0)||a.nome.localeCompare(b.nome));
  const st=db.stagioni.find(s=>s.id===SOC.stagione);
  return `<div class="sbar"><label class="ssel"><select aria-label="Categoria" onchange="SOC.categoria=this.value;SOC.sel.clear();socSalvaStato();socRender()"><option value="tutte">Tutta la società</option>${cats.map(c=>`<option value="${c.id}" ${SOC.categoria===c.id?"selected":""}>${sEsc(c.nome)}</option>`).join("")}</select></label>
    <label class="ssel r"><select aria-label="Stagione" onchange="SOC.stagione=this.value;socSalvaStato();socRender()">${db.stagioni.map(s=>`<option value="${s.id}" ${SOC.stagione===s.id?"selected":""}>${sEsc(String(s.nome).replace(/^(\d{4})\/\d{2}(\d{2})$/,"$1/$2"))}</option>`).join("")||`<option>Nessuna stagione</option>`}</select></label>${gzAvatarBtn("sbav")}</div>
   ${socSolaLettura()?`<div class="swarn">Stai guardando la stagione ${sEsc(st.nome)}: è in sola lettura.</div>`:""}
   ${db.demo?``:""}`}
// testata comune
function socTesta(tit,sotto,prim,altro){const ro=socSolaLettura();SOC._altro=altro||null;
  const pb=prim&&!ro?`<button class="sp p${/^\+ /.test(prim[0])?" spiu":""}" onclick="${prim[1]}" aria-label="${sEsc(prim[0].replace(/^\+ /,""))}">${/^\+ /.test(prim[0])?sIc("plus",20)+`<span>${sEsc(prim[0].slice(2))}</span>`:prim[0]}</button>`:"";
  const ab=altro&&altro.length?`<span class="saltro-d">${altro.map(([l,f])=>`<button class="sp" onclick="${f}">${l}</button>`).join("")}</span><button class="sp sdotsb" onclick="socAltroMenu()" aria-label="Altre azioni">${sIc("dots",20)}</button>`:"";
  const bk=SOC.schermata!=="panoramica"?`<button class="sback" onclick="location.replace('#soc-panoramica')">${sIc("home",18)}<span>Account</span></button>`:"";
  return bk+`<div class="shead"><div><h1>${sEsc(tit)}</h1>${sotto?`<p>${sotto}</p>`:""}</div>${pb||ab?`<div class="shbtn">${ab}${pb}</div>`:""}</div>`}
function socAltroMenu(){const a=SOC._altro||[];socPannello(`<h2>Altre azioni</h2><div class="slist saltro">${a.map(([l,f])=>`<button class="srow" onclick="socChiudiPannello();${f}"><b>${l}</b><span class="sch">›</span></button>`).join("")}</div>`)}
const SOC_DESC={"campi:fissi":"Gli orari che si ripetono ogni settimana per tutta la stagione. Se cambi un orario, scegli da che giorno vale: il calendario si aggiorna da solo.","campi:richieste":"I mister chiedono di spostare un allenamento: tu approvi, rifiuti o proponi un altro orario.","campi:orari":"I campi dell'impianto e i giorni in cui sono chiusi.",
 "tesserati:elenco":"Tutti i ragazzi tesserati. Tocca un nome per aprire la scheda con dati, genitori, documenti e quote.","tesserati:cert":"Certificati medici scaduti o in scadenza: senza certificato valido il ragazzo non può giocare.","tesserati:doc":"Documenti che mancano a ogni ragazzo (documento d'identità, moduli firmati, consensi).","tesserati:iscr":"Iscrizioni della stagione ancora da completare.",
 "quote:da":"Le rate che i genitori devono ancora pagare. Tocca \"Incassa\" quando ricevi i soldi: la ricevuta si crea da sola.","quote:pagate":"Tutti i pagamenti ricevuti, con la ricevuta da ristampare o mandare su WhatsApp.","quote:piani":"Quanto costa l'iscrizione di ogni categoria e in quante rate si paga.",
 "messaggi:nuovo":"Scegli a chi scrivere e il testo: poi mandi su WhatsApp una persona alla volta, o un'email a tutti.","messaggi:storico":"I messaggi già inviati.",
 "staff:persone":"Mister, dirigenti e collaboratori, con le scadenze dei loro attestati.","staff:contratti":"Gli accordi con lo staff: crei il contratto, lo stampi e carichi la copia firmata.","staff:compensi":"I rimborsi e compensi pagati a ogni persona nell'anno.","staff:permessi":"Con \"Invita persona\" fai entrare qualcuno nell'app.",
 "societa:dati":"I dati ufficiali della società: compaiono sulle ricevute e sulle stampe.","societa:stagioni":"Le stagioni, le categorie, le squadre con il loro mister, e il passaggio alla stagione nuova."};
const socTabs=(k,L)=>{const cur=SOC.sub[k]||L[0][0];return `<div class="stabs n${L.length}" role="tablist">${L.map(([v,l])=>`<button role="tab" aria-selected="${cur===v}" class="${cur===v?"on":""}" onclick="SOC.sub['${k}']='${v}';SOC.sel.clear();socSalvaStato();socRender()">${l}</button>`).join("")}</div>${SOC_DESC[k+":"+cur]?`<p class="sdesc">${SOC_DESC[k+":"+cur]}</p>`:""}`};
const socTabsOld=(k,L)=>`<div class="stabs" role="tablist">${L.map(([v,l])=>`<button role="tab" aria-selected="${(SOC.sub[k]||L[0][0])===v}" class="${(SOC.sub[k]||L[0][0])===v?"on":""}" onclick="SOC.sub['${k}']='${v}';SOC.sel.clear();socSalvaStato();socRender()">${l}</button>`).join("")}</div>`;
// selezione multipla: barra scura a pillola
let SOC_AZ=null;
function socSelBar(){if(!SOC.sel.size||!SOC_AZ)return "";return `<div class="sselbar" role="toolbar"><b>${SOC.sel.size} selezionati</b><button onclick="SOC_AZ.tutti()">Seleziona tutti (${SOC_AZ.n})</button>${SOC_AZ.az.map(([l,f],i)=>`<button onclick="SOC_AZ.az[${i}][1]()">${l}</button>`).join("")}<button aria-label="Togli selezione" onclick="SOC.sel.clear();socRender()">${sIc("x",18)}</button></div>`}
function socSel(id,on){on?SOC.sel.add(id):SOC.sel.delete(id);socRender()}
// pannello laterale (computer) o pagina intera (telefono)
function socPannello(html){let p=$("#spanel");if(!p){p=document.createElement("div");p.id="spanel";document.body.appendChild(p);const sc=document.createElement("div");sc.id="spscrim";sc.onclick=socChiudiPannello;document.body.appendChild(sc)}
  p.innerHTML=`<button class="spx" aria-label="Chiudi" onclick="socChiudiPannello()">${sIc("x",20)}</button><div class="spbody">${html}</div><div class="spfoot"></div>`;
  const b=p.querySelector(".spbody"),f=p.querySelector(".spfoot"),last=b.lastElementChild,piede=b.querySelector(".ssave")||(last&&last.classList.contains("sacts")?last:null);
  if(piede){f.appendChild(piede);piede.classList.add("inpiede")}else f.remove();p.classList.add("on");$("#spscrim").classList.add("on");b.scrollTop=0}
function socChiudiPannello(){const p=$("#spanel");if(p)p.classList.remove("on");const s=$("#spscrim");if(s)s.classList.remove("on")}
// scrittura sul database con avviso "Fatto · Annulla"
async function socIns(t,row){if(socDemo()){toast("Nella prova i dati di esempio non si salvano");return null}const {data,error}=await SB.from(t).insert({club_id:S.club,...row}).select().single();if(error){toast("Non salvato: "+(error.message||"errore"));return null}return data}
async function socUpd(t,id,row){if(socDemo()){toast("Nella prova i dati di esempio non si salvano");return false}const {data,error}=await SB.from(t).update(row).eq("id",id).select("id");if(error){toast("Non salvato: "+(error.message||"errore"));return false}if(!data||!data.length){toast("Non hai il permesso per farlo");return false}return true}
async function socDel(t,id){if(socDemo()){toast("Nella prova i dati di esempio non si salvano");return false}const {data,error}=await SB.from(t).delete().eq("id",id).select("id");if(error){toast("Non cancellato");return false}if(!data||!data.length){toast("Non hai il permesso per farlo");return false}return true}
const socF=(id,l,v,tipo,extra)=>`<label class="sfld"><span>${l}</span><input id="${id}" type="${tipo||"text"}" value="${sEsc(v)}" ${extra||""}></label>`;
const socV=id=>{const e=document.getElementById(id);return e?(e.type==="checkbox"?e.checked:e.value.trim()):""};
// file in archivio privato, foto compresse nel browser (circa 150 KB)
async function socComprimi(f){if(!/^image\//.test(f.type))return f;const img=await createImageBitmap(f);let w=img.width,h=img.height;const m=1600;if(Math.max(w,h)>m){const r=m/Math.max(w,h);w=Math.round(w*r);h=Math.round(h*r)}
  const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(img,0,0,w,h);let q=.82,b;do{b=await new Promise(r=>c.toBlob(r,"image/jpeg",q));q-=.12}while(b.size>160000&&q>.3);return b}
async function socCaricaFile(f,cartella){if(socDemo()){toast("Nella prova i file non si caricano");return null}const b=await socComprimi(f);const ext=b.type==="image/jpeg"?"jpg":(f.name.split(".").pop()||"bin");
  const path=`${S.club}/${cartella}/${Date.now().toString(36)}.${ext}`;const {error}=await SB.storage.from("documenti").upload(path,b,{contentType:b.type||f.type});if(error){toast("File non caricato");return null}return path}
async function socApriFile(path){if(!path)return;const {data,error}=await SB.storage.from("documenti").createSignedUrl(path,300);if(error||!data){toast("File non disponibile");return}window.open(data.signedUrl,"_blank","noopener")}
// esportazione CSV (Excel la apre)
function socCSV(nome,righe){const csv=righe.map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(";")).join("\r\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["﻿"+csv],{type:"text/csv"}));a.download=nome+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
// "Altro" sul telefono
SOC_VIEWS.altro=()=>socTesta("Altro","Le altre sezioni della società")+`<div class="slist">${[["contabilita","Amministrazione","euro","Entrate, uscite, prima nota e rendiconto"],["messaggi","Comunicazioni","chat","Scrivi ai genitori, ai ragazzi e allo staff"],["stampe","Documenti","print","Documenti pronti, elenchi, schede e ricevute"],["staff","Staff","badge","Mister e dirigenti, contratti, compensi, chi può fare cosa"],["societa","Impostazioni","building","Dati della società, stagioni, categorie e squadre"]].map(([v,l,i,d])=>`<button class="srow" onclick="socVai('${v}')">${sIc(i,22)}<span class="srt2"><b>${l}</b><small>${d}</small></span><span class="sch">›</span></button>`).join("")}</div>`+`<div class="slist" style="margin-top:12px"><button class="srow" onclick="socEsci()">${sIc("home",22)}<span class="srt2"><b>Torna a Golazo</b><small>Partite, classifiche e notizie</small></span><span class="sch">›</span></button></div>`;

// finestre di conferma e di domanda dell'app (niente finestre del browser)
function sDialogo(html,setup){return new Promise(res=>{let d=document.getElementById("sdlg");if(!d){d=document.createElement("div");d.id="sdlg";document.body.appendChild(d)}
  d.innerHTML=`<div class="sdlg-s"></div><div class="sdlg-b" role="dialog" aria-modal="true">${html}</div>`;d.classList.add("on");const fine=v=>{d.classList.remove("on");d.innerHTML="";document.removeEventListener("keydown",k,true);res(v)};
  const k=e=>{if(e.key==="Escape"){e.preventDefault();fine(null)}};document.addEventListener("keydown",k,true);d.querySelector(".sdlg-s").onclick=()=>fine(null);setup(d,fine)})}
function sConferma(testo,o){o=o||{};const rosso=o.rosso||/^(Elimina|Togli|Archivia|Annulla|Esci)/i.test(testo);
  return sDialogo(`<p class="sdlg-t">${sEsc(testo)}</p><div class="sdlg-a"><button class="sp" data-x>${sEsc(o.no||"No")}</button><button class="sp p ${rosso?"rr":""}" data-ok>${sEsc(o.ok||"Sì")}</button></div>`,(d,fine)=>{
    d.querySelector("[data-x]").onclick=()=>fine(false);const b=d.querySelector("[data-ok]");b.onclick=()=>fine(true);b.focus()}).then(v=>!!v)}
function sDomanda(testo,pred){return sDialogo(`<label class="sfld"><span class="sdlg-t">${sEsc(testo)}</span><input id="sdlgI" value="${sEsc(pred==null?"":pred)}"></label><div class="sdlg-a"><button class="sp" data-x>Annulla</button><button class="sp p" data-ok>Conferma</button></div>`,(d,fine)=>{
    const i=d.querySelector("#sdlgI");d.querySelector("[data-x]").onclick=()=>fine(null);d.querySelector("[data-ok]").onclick=()=>fine(i.value);i.onkeydown=e=>{if(e.key==="Enter")fine(i.value)};setTimeout(()=>i.focus(),50)})}
