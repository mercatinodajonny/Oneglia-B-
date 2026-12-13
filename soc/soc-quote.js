/* Quote: piani per categoria e stagione, rate, sconto fratelli, incasso in 3 tocchi, ricevuta, storno, esportazione.
   Le multe del mister non compaiono mai qui (stanno nella tabella "multe"). */
"use strict";
const METODI=[["contanti","Contanti"],["pos","POS"],["bonifico","Bonifico"],["satispay","Satispay"],["paypal","PayPal"]];
function socQuoteCat(){const T=new Set(socTesseratiCat(SOC.categoria).map(t=>t.id)),db=SOC.db;const piani=new Set(db.piani.filter(p=>p.season_id===SOC.stagione).map(p=>p.id));
  return db.quote.filter(q=>T.has(q.tesserato_id)&&piani.has(q.piano_id))}
SOC_VIEWS.quote=function(){if(!socPuo("cassa.leggere"))return `<div class="sempty"><b>Non hai il permesso di vedere le quote</b></div>`;
  const sub=SOC.sub.quote||"da",db=SOC.db,oggi=sOggi();const Q=socQuoteCat();let inc=0,da=0,rit=0;
  const tes=new Set(socTesseratiCat(SOC.categoria).map(t=>t.id));db.incassi.filter(i=>!i.stornato&&i.season_id===SOC.stagione&&(!i.tesserato_id||tes.has(i.tesserato_id))).forEach(i=>inc+=+i.importo);
  Q.forEach(q=>socRate(q).forEach(r=>{da+=r.resto;if(r.resto>0&&r.scadenza&&r.scadenza<oggi)rit+=r.resto}));
  const riga=`<p class="striga">Incassato <b>${sEuro(inc)}</b> · Da incassare <b>${sEuro(da)}</b> · In ritardo <b class="${rit?"r":""}">${sEuro(rit)}</b></p>`;
  const tabs=socTabs("quote",[["da","Da incassare"],["pagate","Pagate e ricevute"],["piani","Piani quota"]]);
  if(sub==="pagate")return socTesta("Quote","Incassi della stagione")+riga+tabs+socPagate();
  if(sub==="piani")return socTesta("Quote","Un piano per categoria e stagione",["+ Nuovo piano","socPiano()"])+riga+tabs+socPiani();
  return socTesta("Quote","Rate ancora da incassare")+riga+tabs+socDaIncassare(Q)}
function socDaIncassare(Q){const db=SOC.db,oggi=sOggi();const L=[];Q.forEach(q=>{const t=db.tesserati.find(x=>x.id===q.tesserato_id);socRate(q).forEach(r=>{if(r.resto>0)L.push({q,t,r})})});
  L.sort((a,b)=>(a.r.scadenza||"9").localeCompare(b.r.scadenza||"9"));
  if(!L.length)return `<div class="sempty"><b>${db.piani.some(p=>p.season_id===SOC.stagione)?"Niente da incassare":"Nessun piano quota"}</b><p>${db.piani.some(p=>p.season_id===SOC.stagione)?"Tutte le rate di questa scelta sono pagate.":"Crea un piano quota per categoria nella scheda Piani quota: si assegna a tutti i ragazzi della categoria."}</p></div>`;
  SOC_AZ={n:L.length,tutti:()=>{L.forEach(x=>SOC.sel.add(x.q.id+":"+x.r.i));socRender()},az:[["Invia promemoria",()=>{SOC.msgSel=[...new Set([...SOC.sel].map(k=>db.quote.find(q=>q.id===k.split(":")[0]).tesserato_id))];SOC.msgModello="quota";socVai("messaggi")}],["Stampa ricevute",()=>socStampaRicevute()]]};
  const stato=r=>r.scadenza&&r.scadenza<oggi?{k:"r",t:"In ritardo"}:r.pagato?{k:"y",t:"Pagata in parte"}:{k:"n",t:"Da pagare"};
  return `<div class="stab"><table><thead><tr><th class="ck"></th><th>Tesserato</th><th>Rata</th><th class="num">Importo</th><th>Scadenza</th><th>Stato</th><th></th></tr></thead><tbody>${L.map(({q,t,r})=>{const k=q.id+":"+r.i;
    return `<tr class="${SOC.sel.has(k)?"sel":""}"><td class="ck"><input type="checkbox" aria-label="Seleziona" ${SOC.sel.has(k)?"checked":""} onchange="socSel('${k}',this.checked)"></td><td><button class="slink" onclick="SOC.schedaTab='quote';socScheda('${t.id}','quote')">${sEsc(socNome(t))}</button></td><td>${r.i+1}ª rata</td><td class="num">${sEuro(r.resto)}</td><td>${r.scadenza?sEsc(sData(r.scadenza)):"—"}</td><td>${sTag(stato(r))}</td>
     <td class="acts">${socSolaLettura()?"":`<button class="sp sm p" onclick="socIncassa('${q.id}',${r.i})">Incassa</button><button class="sp sm" onclick="socIncassa('${q.id}',${r.i},true)">Incassa una parte</button>`}</td></tr>`}).join("")}</tbody></table></div>`}
// incasso in 3 tocchi: Incassa (importo già scritto) → metodo → Conferma; poi ricevuta PDF e WhatsApp
function socIncassa(qid,i,parte){const db=SOC.db,q=db.quote.find(x=>x.id===qid),t=db.tesserati.find(x=>x.id===q.tesserato_id),r=socRate(q).find(x=>x.i===i),g=socRiferimento(t.id)||{};SOC._met=SOC._met||"contanti";
  socPannello(`<h2>Incassa</h2><p class="sinfo2">${sEsc(socNome(t))} · ${i+1}ª rata</p>${socF("icI","Importo",(parte?"":r.resto.toFixed(2)),"number",`step="0.01" min="0.01" max="${r.resto}" ${parte?"autofocus":""}`)}
   <div class="sfld"><span>Metodo</span><div class="spills">${METODI.map(([v,l])=>`<button class="${SOC._met===v?"on":""}" onclick="SOC._met='${v}';this.parentNode.querySelectorAll('button').forEach(b=>b.classList.remove('on'));this.classList.add('on')">${l}</button>`).join("")}</div></div>
   <div class="s2">${socF("icPN","Chi paga",g.nome||"")}${socF("icPC","Codice fiscale di chi paga",g.cf||"")}</div>
   <div class="sacts"><button class="sp p wide" onclick="socIncassaOk('${qid}',${i})">Conferma</button></div>`)}
async function socIncassaOk(qid,i){const db=SOC.db,q=db.quote.find(x=>x.id===qid),r=socRate(q).find(x=>x.i===i),imp=+socV("icI");if(!(imp>0)||imp>r.resto+0.001){toast("Importo non valido (massimo "+sEuro(r.resto)+")");return}
  const t=db.tesserati.find(x=>x.id===q.tesserato_id);const row={season_id:SOC.stagione,tesserato_id:t.id,quota_id:qid,rata:i,importo:imp,metodo:SOC._met||"contanti",causale:`Quota associativa attività sportiva calcio stagione ${(db.stagioni.find(s=>s.id===SOC.stagione)||{}).nome||""} · ${i+1}ª rata`,pagante_nome:socV("icPN"),pagante_cf:socV("icPC").toUpperCase()||null};
  const x=await socIns("incassi",row);if(!x)return;db.incassi.push(x);socRender();socRicevutaPannello(x.id)}
function socRicevutaPannello(iid){const db=SOC.db,x=db.incassi.find(y=>y.id===iid),t=db.tesserati.find(y=>y.id===x.tesserato_id)||{},g=socRiferimento(t.id)||{};
  const txt=`Ciao${g.nome?" "+g.nome.split(" ")[0]:""}, abbiamo ricevuto ${sEuro(x.importo)} per ${socNome(t)} (ricevuta n. ${x.numero}). Grazie! ${(db.club||{}).nome||""}`;
  socPannello(`<h2>Fatto: incasso registrato</h2><p class="sinfo2">${sEuro(x.importo)} · ${sEsc((METODI.find(m=>m[0]===x.metodo)||[0,""])[1])} · ricevuta n. ${x.numero}</p>
   <div class="sacts"><button class="sp p" onclick="socRicevutaPDF('${x.id}')">Ricevuta PDF</button>${g.telefono?`<a class="sp" href="${waHref(g.telefono,txt)}" target="_blank" rel="noopener">Invia su WhatsApp</a>`:`<span class="snote">Nessun telefono del genitore di riferimento.</span>`}</div>`)}
function socPagate(){const db=SOC.db,tes=new Set(socTesseratiCat(SOC.categoria).map(t=>t.id));const L=db.incassi.filter(i=>i.season_id===SOC.stagione&&(!i.tesserato_id||tes.has(i.tesserato_id))).sort((a,b)=>(b.numero||0)-(a.numero||0));
  if(!L.length)return `<div class="sempty"><b>Nessun incasso</b><p>Gli incassi registrati compaiono qui con la loro ricevuta.</p></div>`;
  return `<div class="sacts2"><button class="sp" onclick="socEsportaIncassi()">Esporta per il commercialista</button></div><div class="stab"><table><thead><tr><th class="num">N.</th><th>Data</th><th>Tesserato</th><th>Metodo</th><th class="num">Importo</th><th>Stato</th><th></th></tr></thead><tbody>${L.map(x=>{const t=db.tesserati.find(y=>y.id===x.tesserato_id)||{};
    return `<tr><td class="num">${x.numero}</td><td>${sEsc(sData(x.data))}</td><td>${sEsc(socNome(t))}</td><td>${sEsc((METODI.find(m=>m[0]===x.metodo)||[0,""])[1])}</td><td class="num">${sEuro(x.importo)}</td><td>${x.stornato?`<span class="stag r">Stornato</span>`:`<span class="stag g">Incassato</span>`}</td>
    <td class="acts"><button class="sp sm" onclick="socRicevutaPDF('${x.id}')">Ristampa</button>${x.stornato||socSolaLettura()?"":`<button class="sp sm r" onclick="socStorna('${x.id}')">Storna</button>`}</td></tr>`}).join("")}</tbody></table></div><p class="snote">Gli incassi non si cancellano: si stornano scrivendo il motivo.</p>`}
async function socStorna(id){const m=await sDomanda("Perché storni questo incasso? (obbligatorio)");if(!m||m.trim().length<3){if(m!==null)toast("Scrivi il motivo");return}if(!await socUpd("incassi",id,{stornato:true,motivo_storno:m.trim()}))return;Object.assign(SOC.db.incassi.find(x=>x.id===id),{stornato:true,motivo_storno:m.trim()});toast("Fatto: incasso stornato");socRender()}
function socEsportaIncassi(){const db=SOC.db;socCSV("incassi",[["Data","Numero ricevuta","Nome","Causale","Metodo","Importo","Stornato"],...db.incassi.filter(i=>i.season_id===SOC.stagione).map(x=>{const t=db.tesserati.find(y=>y.id===x.tesserato_id)||{};return [x.data,x.numero,socNome(t),x.causale||"",(METODI.find(m=>m[0]===x.metodo)||[0,x.metodo])[1],String(x.importo).replace(".",","),x.stornato?"Sì: "+(x.motivo_storno||""):""]})]);toast("Fatto: file scaricato")}
// piani quota
function socPiani(){const db=SOC.db,P=db.piani.filter(p=>p.season_id===SOC.stagione&&(SOC.categoria==="tutte"||p.categoria_id===SOC.categoria));
  if(!P.length)return `<div class="sempty"><b>Nessun piano quota</b><p>Crea un piano per ogni categoria: importo, rate con le date e cosa comprende. Si assegna da solo a tutti i ragazzi della categoria.</p><button class="sp p" onclick="socPiano()">+ Nuovo piano</button></div>`;
  return `<div class="slist">${P.map(p=>{const c=db.categorie.find(x=>x.id===p.categoria_id)||{nome:""},n=db.quote.filter(q=>q.piano_id===p.id).length;
    return `<div class="srow"><b>${sEsc(c.nome)}${p.nome?" · "+sEsc(p.nome):""}</b><span>${sEuro(p.importo)} in ${(p.rate||[]).length||1} ${(p.rate||[]).length===1?"rata":"rate"}${p.comprende?" · "+sEsc(p.comprende):""} · assegnato a ${n}${(p.sconti||[]).length?" · sconti: "+p.sconti.map(s=>sEsc(s.nome)+" "+s.perc+"%").join(", "):""}</span><button class="sp sm" onclick="socAssegna('${p.id}')">Assegna ai nuovi</button></div>`}).join("")}</div>
   <p class="snote">Niente importi liberi sul singolo ragazzo: si fa una variazione con il motivo dalla sua scheda (scheda Quote).</p>`}
function socPiano(){const db=SOC.db;if(!db.categorie.length){toast("Prima crea le categorie in Società");return}const st=db.stagioni.find(s=>s.id===SOC.stagione)||{};
  socPannello(`<h2>Nuovo piano quota</h2><label class="sfld"><span>Categoria</span><select id="pqC">${db.categorie.map(c=>`<option value="${c.id}" ${SOC.categoria===c.id?"selected":""}>${sEsc(c.nome)}</option>`).join("")}</select></label>
   ${socF("pqN","Nome (facoltativo)","","text",'placeholder="Es. Quota annuale"')}<div class="s2">${socF("pqI","Importo totale","","number",'step="0.01" min="0"')}${socF("pqR","Numero di rate","2","number",'min="1" max="10"')}</div>
   ${socF("pqP","Prima scadenza",st.inizio&&st.inizio>sOggi()?st.inizio:sOggi(),"date")}${socF("pqM","Mesi tra una rata e l'altra","3","number",'min="1" max="6"')}${socF("pqW","Cosa comprende","","text",'placeholder="Es. kit, assicurazione, tesseramento"')}
   <div class="s2">${socF("pqS2","Sconto 2° fratello (%)","","number",'min="0" max="100"')}${socF("pqS3","Sconto 3° fratello (%)","","number",'min="0" max="100"')}</div>
   <div class="sacts"><button class="sp p wide" onclick="socPianoOk()">Crea e assegna alla categoria</button></div>`)}
async function socPianoOk(){const imp=+socV("pqI"),n=Math.max(1,+socV("pqR")||1),mesi=+socV("pqM")||3,p1=socV("pqP");if(!(imp>0)){toast("Scrivi l'importo");return}
  const rate=[];let res=imp;for(let i=0;i<n;i++){const d=new Date(p1+"T12:00");d.setMonth(d.getMonth()+i*mesi);const v=i===n-1?Math.round(res*100)/100:Math.round(imp/n*100)/100;res-=v;rate.push({importo:v,scadenza:d.toISOString().slice(0,10)})}
  const sconti=[[socV("pqS2"),"2° fratello",2],[socV("pqS3"),"3° fratello",3]].filter(([v])=>+v>0).map(([v,nome,ord])=>({nome,perc:+v,ordine:ord}));
  const p=await socIns("piani_quota",{season_id:SOC.stagione,categoria_id:socV("pqC"),nome:socV("pqN"),importo:imp,rate,comprende:socV("pqW"),sconti});if(!p)return;SOC.db.piani.push(p);const n2=await socAssegna(p.id,true);socChiudiPannello();toast(`Fatto: piano creato e assegnato a ${n2}`);socRender()}
// assegna il piano ai ragazzi della categoria che non l'hanno; sconto fratelli in base alla famiglia
async function socAssegna(pid,muto){const db=SOC.db,p=db.piani.find(x=>x.id===pid);const T=socTesseratiCat(p.categoria_id).filter(t=>!db.quote.some(q=>q.tesserato_id===t.id&&q.piano_id===pid));let n=0;
  for(const t of T){let variazione=0,motivo=null;if(t.famiglia_id&&(p.sconti||[]).length){const fr=db.tesserati.filter(x=>x.famiglia_id===t.famiglia_id&&!x.archiviato).sort((a,b)=>(a.nascita||"").localeCompare(b.nascita||""));const pos=fr.findIndex(x=>x.id===t.id)+1;
      const sc=(p.sconti||[]).filter(s=>s.ordine<=pos).sort((a,b)=>b.ordine-a.ordine)[0];if(sc&&pos>=2){variazione=-Math.round(p.importo*sc.perc)/100;motivo="Sconto "+sc.nome}}
    const q=await socIns("quote",{tesserato_id:t.id,piano_id:pid,variazione,motivo});if(q){db.quote.push(q);n++}}
  if(!muto){toast(`Fatto: assegnato a ${n}`);socRender()}return n}
// quote nella scheda del tesserato, con variazione motivata
function socQuoteTesserato(tid){const db=SOC.db,Q=db.quote.filter(q=>q.tesserato_id===tid&&db.piani.some(p=>p.id===q.piano_id&&p.season_id===SOC.stagione));
  if(!socPuo("cassa.leggere"))return `<p class="snote">Non hai il permesso di vedere le quote.</p>`;
  if(!Q.length)return `<div class="sempty"><b>Nessun piano quota</b><p>Assegna un piano dalla sezione Quote, scheda Piani quota.</p></div>`;
  return Q.map(q=>{const p=db.piani.find(x=>x.id===q.piano_id),R=socRate(q),I=db.incassi.filter(x=>x.quota_id===q.id);
    return `<div class="scard"><h3>${sEsc(p.nome||"Quota")} · ${sEuro(p.importo)}</h3>${q.variazione?`<p class="snote">Variazione ${sEuro(q.variazione)}: ${sEsc(q.motivo||"")}</p>`:""}
     ${R.map(r=>`<div class="srow"><b>${r.i+1}ª rata</b><span>${sEuro(r.importo)}${r.scadenza?" · entro il "+sEsc(sData(r.scadenza)):""}</span><span class="stag ${r.resto?(r.scadenza&&r.scadenza<sOggi()?"r":"y"):"g"}">${r.resto?(r.pagato?"Pagata in parte":"Da pagare"):"Pagata"}</span>${r.resto&&!socSolaLettura()?`<button class="sp sm p" onclick="socIncassa('${q.id}',${r.i})">Incassa</button>`:""}</div>`).join("")}
     ${I.map(x=>`<div class="srow"><b>Ricevuta n. ${x.numero}</b><span>${sEsc(sData(x.data))} · ${sEuro(x.importo)}${x.stornato?" · stornata":""}</span><button class="sp sm" onclick="socRicevutaPDF('${x.id}')">Ricevuta</button></div>`).join("")}
     ${socSolaLettura()?"":`<div class="sacts"><button class="sp" onclick="socVariazione('${q.id}')">Variazione</button></div>`}</div>`}).join("")}
async function socVariazione(qid){const q=SOC.db.quote.find(x=>x.id===qid);const v=await sDomanda("Variazione in euro (es. -50 per uno sconto, 20 per un aumento):",q.variazione||"");if(v===null)return;const m=await sDomanda("Motivo della variazione (obbligatorio, resta nello storico):",q.motivo||"");if(!m||m.trim().length<3){toast("Scrivi il motivo");return}
  const row={variazione:+String(v).replace(",",".")||0,motivo:m.trim()};if(!await socUpd("quote",qid,row))return;const prima={variazione:q.variazione,motivo:q.motivo};Object.assign(q,row);sFatto("Fatto: variazione salvata",async()=>{if(await socUpd("quote",qid,prima)){Object.assign(q,prima);socRender()}});socRender();socScheda(q.tesserato_id,"quote")}
// ricevuta per la detrazione 730 (testo da far verificare al commercialista)
async function socRicevutaPDF(iid,inDoc){let J;if(!inDoc){try{J=(await loadJsPDF()).jsPDF}catch(e){toast("Serve internet per creare il PDF");return}}const db=SOC.db,x=db.incassi.find(y=>y.id===iid),t=db.tesserati.find(y=>y.id===x.tesserato_id)||{},c=db.club||{};
  const doc=inDoc||new J({unit:"mm",format:"a4"});if(inDoc&&inDoc._pagine++)doc.addPage();let y=20;if(c.stemma){try{doc.addImage(c.stemma,"PNG",15,12,18,18)}catch(e){}}
  doc.setFontSize(14);doc.text(c.nome||"",c.stemma?38:15,y);doc.setFontSize(9);doc.text([c.forma_giuridica||"",c.sede_legale||c.sede||"",c.codice_fiscale?"Codice fiscale "+c.codice_fiscale:"",c.partita_iva?"Partita IVA "+c.partita_iva:""].filter(Boolean).join(" · "),c.stemma?38:15,y+6);
  y=45;doc.setFontSize(16);doc.text(`Ricevuta n. ${x.numero} del ${sData(x.data)}`,15,y);doc.setFontSize(11);y+=12;
  const L=[["Ricevuto da",(x.pagante_nome||"—")+(x.pagante_cf?" · CF "+x.pagante_cf:"")],["Per l'atleta",socNome(t)+(t.nascita?" · nato il "+sData(t.nascita):"")+(t.cf?" · CF "+t.cf:"")],["Causale",x.causale||"Quota associativa attività sportiva calcio"],["Attività","Calcio"],["Importo",sEuro(x.importo)],["Metodo di pagamento",(METODI.find(m=>m[0]===x.metodo)||[0,x.metodo])[1]]];
  L.forEach(([a,b])=>{doc.setFont(undefined,"bold");doc.text(a,15,y);doc.setFont(undefined,"normal");doc.text(doc.splitTextToSize(String(b),130),65,y);y+=9});
  y+=4;doc.setFontSize(9);if(x.metodo==="contanti"){doc.text("Pagamento in contanti: secondo le regole attuali non è detraibile nella dichiarazione dei redditi.",15,y);y+=6}
  if(x.stornato){doc.setTextColor(200,16,46);doc.text("Incasso stornato: "+(x.motivo_storno||""),15,y);doc.setTextColor(0);y+=6}
  if(c.firma){try{doc.addImage(c.firma,"PNG",130,y+6,55,22)}catch(e){}}doc.text("Il legale rappresentante"+(c.legale_nome?" · "+c.legale_nome:""),130,y+34);
  if(!inDoc)doc.save(`ricevuta-${x.numero}.pdf`)}
