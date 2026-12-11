/* Golazo · Area Società (Fase 1)
   Home "Oggi", scheda società, ruoli e permessi, menu laterale da computer.
   Si appoggia alle funzioni di index.html (S, SB, header, gzDati, gzTodo, …). */
(function(){
"use strict";
const PERMS=[ // permessi mostrati nella tabella, in italiano semplice
  ["anagrafica.leggere","Dati personali dei tesserati"],["rosa.modificare","Modificare tesserati"],["documenti.gestire","Documenti e certificati"],
  ["cassa.leggere","Vedere quote e cassa"],["cassa.gestire","Incassare e registrare spese"],["comunicazioni.inviare","Inviare comunicazioni"],
  ["partite.gestire","Partite e risultati"],["allenamenti.gestire","Allenamenti e presenze"],["convocazioni.gestire","Convocazioni"],
  ["salute.leggere","Dati sanitari"],["utenti.gestire","Invitare persone"]];
const RUOLI_SOC=[["segretario","Segreteria"],["tesoriere","Tesoriere"],["direttore_sportivo","Direttore sportivo"],["resp_giovanile","Resp. settore giovanile"],
  ["allenatore","Mister"],["dirigente","Dirigente accompagnatore"],["medico","Medico / fisioterapista"]];
// permessi di partenza, uguali a quelli del database (role_perms)
const BASE={segretario:["rosa.leggere","rosa.modificare","anagrafica.leggere","statistiche.leggere","comunicazioni.inviare","cassa.leggere","cassa.gestire","documenti.gestire"],
  tesoriere:["rosa.leggere","anagrafica.leggere","cassa.leggere","cassa.gestire","statistiche.leggere"],
  direttore_sportivo:["rosa.leggere","rosa.modificare","anagrafica.leggere","partite.gestire","risultati.inserire","statistiche.leggere","comunicazioni.inviare"],
  resp_giovanile:["rosa.leggere","rosa.modificare","anagrafica.leggere","allenamenti.gestire","presenze.gestire","partite.gestire","convocazioni.gestire","statistiche.leggere","comunicazioni.inviare","documenti.gestire"],
  allenatore:["rosa.leggere","allenamenti.gestire","presenze.gestire","partite.gestire","convocazioni.gestire","formazioni.gestire","risultati.inserire","statistiche.leggere","comunicazioni.inviare","salute.disponibilita"],
  dirigente:["rosa.leggere","rosa.modificare","anagrafica.leggere","presenze.gestire","partite.gestire","convocazioni.gestire","risultati.inserire","statistiche.leggere","comunicazioni.inviare","cassa.leggere","cassa.gestire","salute.disponibilita"],
  medico:["rosa.leggere","salute.leggere","salute.scrivere","salute.disponibilita"]};
const IC={scheda:'<path d="M4 21V6l8-3 8 3v15"/><path d="M9 21v-5h6v5M9 10h.01M15 10h.01"/>',permessi:'<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  altro:'<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',certificati:'<path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z"/><path d="M12 9v5M9.5 11.5h5"/>',
  quote:'<circle cx="12" cy="12" r="9"/><path d="M15 8.5a4 4 0 1 0 0 7M7.5 11h6M7.5 13.5h6"/>',segreteria:'<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>'};
const isSocArea=()=>S.mode!=="gioc"&&S.isSoc&&!senzaPermessi();

// ---------- menu: laterale da computer, in basso da telefono
const _navFor=window.navFor;
window.navFor=function(){document.body.classList.toggle("soc-area",isSocArea());if(!isSocArea())return _navFor();
  const nav=$("#nav");if(!nav)return;
  const all=[["home","Oggi","home"],["rosa","Tesserati","rosa"],...(canQuote()?[["quote","Quote","quote"]]:[]),["certificati","Certificati","certificati"],["calendario","Calendario campi","calendario"],
    ...(canSeg()?[["segreteria","Segreteria","segreteria"]]:[]),["scheda","Scheda società","scheda"],...(can("societa.gestire")?[["permessi","Ruoli e permessi","permessi"]]:[])];
  const key="soc:"+all.map(x=>x[0]).join()+":"+(S.clubRow?S.clubRow.nome:"");if(nav.dataset.m===key)return;nav.dataset.m=key;
  const ic=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]||GZI[k]||""}</svg>`;
  const mob=["home","rosa","quote","calendario"].filter(k=>all.some(x=>x[0]===k));
  nav.innerHTML=`<div class="sclub">${clubStemma()?`<img src="${esc(clubStemma())}" alt="">`:`<span class="sini">${esc((clubNome()||"S").slice(0,1))}</span>`}<span><b>${esc(clubNome()||"La tua società")}</b><small>Area società</small></span></div>`
    +all.map(([k,l,i])=>`<a href="#${k}" data-v="${k}" class="${mob.includes(k)?"mob":"dsk"}">${ic(i)}${l}</a>`).join("")
    +`<a href="#altro" data-v="altro" class="mob">${ic("altro")}Altro</a>`};

// ---------- Home "Oggi"
function datiSoc(){const T=S.teams&&S.teams.length?S.teams:[{id:S.team,nome:gzTeamName()}];const f=S.socF||"tutte";
  const sel=f==="tutte"?T:T.filter(t=>t.id===f);let cassa=0,daInc=0,cert=0,incomplete=0,nP=0;
  sel.forEach(t=>{const d=gzDati(t.id);const P=d.players||[];nP+=P.length;
    (d.cassa||[]).forEach(c=>{const v=+c.importo||0;if(c.tipo==="uscita")cassa-=v;else if(c.tipo==="entrata"||c.pagato)cassa+=v});
    daInc+=gzDebiti(d.cassa||[],P).reduce((a,x)=>a+x.tot,0);
    cert+=P.filter(p=>{const s=certSem(p);return s.k==="r"||s.k==="y"}).length;
    incomplete+=P.filter(p=>!p.nascita||!(p.cf||p.codiceFiscale)).length});
  return {T,sel,cassa,daInc,cert,incomplete,nP}}
window.vHomeSoc=function(){
  if(loading(["players","matches","trainings"]))return `<div class="view">${header("")}<div class="skel"></div><div class="skel"></div></div>`;
  if(SB&&S.fcore&&!S.clubDocs)gzClubLoad();if(SB&&S.fcore&&can("societa.gestire")&&!S.clubTeams&&!S._clL){S._clL=1;loadClubAll()}
  if(SB&&S.fcore&&!S.clubRow&&!S._crL)clubCarica();
  const D=datiSoc();const multi=D.T.length>1;
  const nm=(S.member&&(S.member.nome||"").split(" ")[0])||"";const h=new Date().getHours();
  const prova=S.clubRow&&S.clubRow.stato==="prova";
  const kpi=(v,l,cl,on)=>`<button class="sk ${cl||""}" onclick="${on}"><b>${v}</b><span>${l}</span></button>`;
  const ev=gzEventi(7).filter(e=>D.sel.some(t=>t.id===e.t.id));
  const giorni={};ev.forEach(e=>{(giorni[e.x.data]=giorni[e.x.data]||[]).push(e)});
  const todo=gzTodo().filter(()=>true);
  return `<div class="view soc">${header(gzOggi()+(multi?" · "+D.T.length+" squadre":""),(h<13?"Buongiorno":h<18?"Buon pomeriggio":"Buonasera")+(nm?", "+nm:""))}
  ${prova?`<div class="sprova"><b>Sei in prova</b><span>Puoi usare subito il gestionale. L'abbonamento si attiva dopo il controllo dei dati della società.</span><button class="btn sm" onclick="go('scheda')">Completa la scheda società</button></div>`:""}
  ${multi?`<div class="chips" role="tablist" aria-label="Filtro"><button class="chip ${(S.socF||"tutte")==="tutte"?"on":""}" onclick="S.socF='tutte';render()">Tutta la società</button>${D.T.map(t=>`<button class="chip ${S.socF===t.id?"on":""}" onclick="S.socF='${esc(t.id)}';render()">${esc(t.nome)}</button>`).join("")}</div>`:""}
  <div class="skpi">
    ${can("cassa.leggere")?kpi(euro(D.cassa),"in cassa","","S.staffTab='cassa';go('staff')"):""}
    ${canQuote()?kpi(euro(D.daInc),"da incassare",D.daInc?"y":"","go('quote')"):""}
    ${kpi(D.cert,"certificati scaduti o in scadenza",D.cert?"r":"","go('certificati')")}
    ${kpi(D.incomplete,"schede senza data di nascita o codice fiscale",D.incomplete?"y":"","S.segTab='tes';go('segreteria')")}
  </div>
  <h3>Da fare</h3>${gzTodoHTML(todo.filter(t=>!/^Convoca/.test(t.t||t.titolo||"")),"Tutto in regola per oggi")}
  <h3>Settimana dei campi</h3>
  ${ev.length?`<div class="sweek">${Object.keys(giorni).sort().map(d=>`<div class="sday"><div class="sdh">${esc(quandoG(d))}</div>${giorni[d].map(e=>{const x=e.x,m=e.k==="m";
      return `<div class="sev ${m?"m":"t"}"><span class="sora">${esc(x.ora||"—")}</span><span class="stx"><b>${m?(x.casa?"Partita in casa":"Trasferta")+" · "+esc(x.avversario||""):esc(x.tipo||"Allenamento")}</b><small>${esc(e.t.nome)}${x.luogo?" · "+esc(x.luogo):""}</small></span></div>`}).join("")}</div>`).join("")}</div>`
    :`<div class="gzempty">${gzIc("calendario",30)}<b>Nessun campo occupato nei prossimi 7 giorni</b><p>Allenamenti e partite delle squadre compaiono qui.</p></div>`}
  </div>`};

// ---------- dati della società
async function clubCarica(){S._crL=1;try{const r=await SB.from("clubs").select("*").eq("id",S.club).maybeSingle();if(!r.error&&r.data){S.clubRow=r.data;if(r.data.nome)S.clubName=r.data.nome;if(r.data.stemma)S.clubStemmaImg=r.data.stemma}}catch(e){}S._crL=0;render()}
window.clubCarica=clubCarica;
const _stemma=window.clubStemma;window.clubStemma=function(){return S.clubStemmaImg||(_stemma?_stemma():"")};

const CAMPI=[["Denominazione",[["nome","Denominazione esatta","text","Es. A.S.D. Riviera Calcio",1]]],
  ["Dati legali",[["forma_giuridica","Forma giuridica","sel",["ASD","SSD a r.l.","Altro"]],["codice_fiscale","Codice fiscale della società","text","11 cifre",1],["partita_iva","Partita IVA (se c'è)","text",""],
    ["matricola_figc","Matricola FIGC-LND","text",""],["rasd","N° iscrizione RASD","text","Registro attività sportive dilettantistiche"]]],
  ["Sedi e contatti",[["sede_legale","Sede legale","text","Via, numero, CAP, città"],["impianto","Indirizzo dell'impianto","text","Dove si gioca"],["pec","PEC","email",""],["email","Email","email",""],["telefono","Telefono","tel",""]]],
  ["Legale rappresentante",[["legale_nome","Nome e cognome","text",""],["legale_cf","Codice fiscale","text",""],["legale_carica","Carica","text","Es. Presidente"]]],
  ["Federazione",[["comitato","Comitato regionale","text","Es. Liguria"],["delegazione","Delegazione","text","Es. Imperia"]]],
  ["Colori",[["colori","Colori sociali","text","Es. Bianco e blu"]]]];
window.vScheda=function(){
  if(SB&&S.fcore&&!S.clubRow&&!S._crL)clubCarica();
  const c=S.clubRow||{nome:clubNome()},ed=can("societa.gestire")&&SB&&S.fcore;
  const fld=([k,l,t,ph,req])=>t==="sel"?`<label class="sf"><span>${l}</span><select id="sc_${k}" ${ed?"":"disabled"}><option value=""></option>${ph.map(o=>`<option ${c[k]===o?"selected":""}>${o}</option>`).join("")}</select></label>`
    :`<label class="sf"><span>${l}${req?" *":""}</span><input id="sc_${k}" type="${t}" value="${esc(c[k]||"")}" placeholder="${esc(ph||"")}" ${ed?"":"readonly"} ${k.includes("cf")||k==="codice_fiscale"?'style="text-transform:uppercase"':""}></label>`;
  return `<div class="view soc">${header(ed?"I dati compaiono su ricevute e stampe":"Solo il presidente può modificarla","Scheda società")}
  <div class="card sstem">${clubStemma()?`<img src="${esc(clubStemma())}" alt="Stemma">`:`<span class="sini lg">${esc((c.nome||"S").slice(0,1))}</span>`}<div><b>${esc(c.nome||"Società")}</b><small>${c.stato==="prova"?"In prova":c.stato==="attiva"?"Abbonamento attivo":c.stato==="sospesa"?"Sospesa":""}</small></div>
   ${ed?`<label class="btn sm">${clubStemma()?"Cambia stemma":"Carica stemma"}<input type="file" accept="image/*" hidden onchange="schedaStemma(this.files[0])"></label>`:""}</div>
  ${CAMPI.map(([g,L])=>`<h3>${g}</h3><div class="card sform">${L.map(fld).join("")}</div>`).join("")}
  <p class="snote">Da verificare con il commercialista: quali dati sono obbligatori sulle ricevute per la detrazione 730.</p>
  ${ed?`<div class="sacts"><button class="btn p wide" onclick="schedaSalva()">Salva la scheda</button></div>`:""}</div>`};
window.schedaSalva=async function(){const row={};CAMPI.forEach(([,L])=>L.forEach(([k])=>{const el=$("#sc_"+k);if(el)row[k]=el.value.trim()||null}));
  ["codice_fiscale","legale_cf","partita_iva"].forEach(k=>{if(row[k])row[k]=row[k].toUpperCase().replace(/\s/g,"")});
  if(!row.nome){toast("Scrivi la denominazione");return}
  if(row.codice_fiscale&&!/^([0-9]{11}|[A-Z0-9]{16})$/.test(row.codice_fiscale)){toast("Codice fiscale della società: 11 cifre (o 16 caratteri)");return}
  if(row.legale_cf&&!cfValido(row.legale_cf)){toast("Codice fiscale del legale rappresentante non valido");return}
  if(row.pec&&!/^\S+@\S+\.\S+$/.test(row.pec)){toast("PEC non valida");return}
  const prima={...(S.clubRow||{})};
  const {error}=await SB.from("clubs").update(row).eq("id",S.club);
  if(error){toast(/column/i.test(error.message)?"Il database va aggiornato: approva l'aggiornamento della Fase 1":"Salvataggio non riuscito");return}
  S.clubRow={...prima,...row};S.clubName=row.nome;$("#nav").dataset.m="";
  toastAz("Scheda salvata","Annulla",async()=>{const back={};Object.keys(row).forEach(k=>back[k]=prima[k]??null);await SB.from("clubs").update(back).eq("id",S.club);S.clubRow=prima;render()});render()};
window.schedaStemma=async function(f){if(!f)return;try{const img=await logoPrep(f);if(img.length>390000){toast("Immagine troppo grande");return}
  const {error}=await SB.from("clubs").update({stemma:img}).eq("id",S.club);if(error){toast("Stemma non salvato");return}S.clubStemmaImg=img;(S.clubRow||{}).stemma=img;$("#nav").dataset.m="";toast("Stemma salvato");render()}catch(e){toast("Immagine non valida")}};
// controllo del codice fiscale di una persona (carattere di controllo)
function cfValido(cf){cf=String(cf||"").toUpperCase();if(!/^[A-Z]{6}[0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/.test(cf))return false;
  const D={0:1,1:0,2:5,3:7,4:9,5:13,6:15,7:17,8:19,9:21,A:1,B:0,C:5,D:7,E:9,F:13,G:15,H:17,I:19,J:21,K:2,L:4,M:18,N:20,O:11,P:3,Q:6,R:8,S:12,T:14,U:16,V:10,W:22,X:25,Y:24,Z:23};
  let s=0;for(let i=0;i<15;i++){const ch=cf[i];s+=i%2===0?D[ch]:(/[0-9]/.test(ch)?+ch:ch.charCodeAt(0)-65)}return String.fromCharCode(65+s%26)===cf[15]}
window.cfValido=cfValido;

// ---------- Ruoli e permessi (modificabili dal presidente)
async function permCarica(){S._prL=1;try{const r=await SB.from("club_role_perms").select("ruolo,perms").eq("club_id",S.club);S.clubPerms={};if(!r.error)(r.data||[]).forEach(x=>S.clubPerms[x.ruolo]=x.perms);else S.clubPermsErr=true}catch(e){S.clubPerms={};S.clubPermsErr=true}S._prL=0;render()}
window.vPermessi=function(){
  if(!can("societa.gestire"))return `<div class="view soc">${header("","Ruoli e permessi")}<div class="gzempty"><b>Solo il presidente gestisce i permessi</b></div></div>`;
  if(SB&&S.fcore&&!S.clubPerms&&!S._prL)permCarica();
  const P=S.clubPerms||{},has=(r,p)=>(P[r]||BASE[r]||[]).includes(p);
  return `<div class="view soc">${header("Chi può fare cosa nella società","Ruoli e permessi")}
  ${S.clubPermsErr?`<div class="sprova"><b>Aggiornamento del database in attesa</b><span>Per salvare le modifiche serve l'aggiornamento della Fase 1. Intanto vedi i permessi di partenza.</span></div>`:""}
  <p class="snote" style="margin-top:0">Il presidente ha sempre tutti i permessi. Una persona può avere più ruoli: chi ne ha più di uno trova "Cambia area" nel menu.</p>
  <div class="card sperm"><table><thead><tr><th>Permesso</th>${RUOLI_SOC.map(([,l])=>`<th>${l}</th>`).join("")}</tr></thead><tbody>
  ${PERMS.map(([p,l])=>`<tr><th>${l}</th>${RUOLI_SOC.map(([r,rl])=>`<td><button class="tgl ${has(r,p)?"on":""}" role="switch" aria-checked="${has(r,p)}" aria-label="${esc(rl)}: ${esc(l)}" onclick="permCambia('${r}','${p}')"></button></td>`).join("")}</tr>`).join("")}
  </tbody></table></div>
  <p class="snote">Il Mister vede contatti e semaforo del certificato dei suoi giocatori, ma non documenti, codici fiscali e dati economici: lo controlla il database, non solo lo schermo.</p>
  <div class="sacts"><button class="btn" onclick="permDefault()">Ripristina i permessi di partenza</button><button class="btn p" onclick="S.segTab='home';go('segreteria')">Invita una persona</button></div></div>`};
window.permCambia=async function(r,p){if(S.clubPermsErr){toast("Serve prima l'aggiornamento del database");return}
  const P=S.clubPerms=S.clubPerms||{};const prima=(P[r]||BASE[r]||[]).slice();const ora=prima.includes(p)?prima.filter(x=>x!==p):[...prima,p];
  if(p==="rosa.modificare"&&ora.includes(p)&&!ora.includes("anagrafica.leggere"))ora.push("anagrafica.leggere"); // chi modifica deve vedere tutto, altrimenti cancellerebbe dati
  if(p==="anagrafica.leggere"&&!ora.includes(p)&&ora.includes("rosa.modificare")){toast("Chi modifica i tesserati deve vedere i loro dati");return}
  P[r]=ora;render();const {error}=await SB.from("club_role_perms").upsert({club_id:S.club,ruolo:r,perms:ora,updated_at:new Date().toISOString()});
  if(error){P[r]=prima;render();toast("Non salvato");return}
  toastAz("Permesso aggiornato","Annulla",async()=>{P[r]=prima;await SB.from("club_role_perms").upsert({club_id:S.club,ruolo:r,perms:prima});render()})};
window.permDefault=async function(){if(!confirm("Rimettere i permessi di partenza per tutti i ruoli?"))return;const {error}=await SB.from("club_role_perms").delete().eq("club_id",S.club);if(error){toast("Non riuscito");return}S.clubPerms={};toast("Permessi di partenza ripristinati");render()};

// ---------- "Altro" da telefono
window.vAltroSoc=function(){return `<div class="view soc">${header("","Altro")}<div class="list gzmenu">
  ${gzRow("cert","Certificati medici","Semaforo e avvisi ai genitori","go('certificati')")}
  ${canSeg()?gzRow("doc","Segreteria","Tesserati, promemoria, rosa pubblica","go('segreteria')"):""}
  ${gzRow("pub","Scheda società","Dati legali, sede, stemma","go('scheda')")}
  ${can("societa.gestire")?gzRow("doc","Ruoli e permessi","Chi può fare cosa","go('permessi')"):""}
  </div></div>`};

VIEWS_GEST.scheda=()=>window.vScheda();VIEWS_GEST.permessi=()=>window.vPermessi();VIEWS_GEST.altro=()=>window.vAltroSoc();
// il menu "Altro" e le pagine nuove illuminano la voce giusta
if(typeof route==="function"&&/^(scheda|permessi|altro)$/.test(location.hash.slice(1)))route();else if(typeof render==="function"&&S.view)render();
})();
