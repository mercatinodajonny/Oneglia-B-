/* Documenti pronti: modelli compilati in automatico con i dati della società e del tesserato, firmati dal presidente. */
"use strict";
const SOC_DOCS=[
 ["730","Detrazione spese sportive (730)","Quote pagate nell'anno"],
 ["scuola","Crediti scolastici o formativi","Per la scuola"],
 ["assenza","Giustificazione di assenza","Partita o torneo"],
 ["uscita","Uscita anticipata da scuola","Gara o trasferta"],
 ["iscr","Dichiarazione di tesseramento","Stagione in corso"]];
{const base=SOC_VIEWS.stampe;
 const cartella=(ic,t,d,n,fn)=>`<button class="ios-row" onclick="${fn}"><span class="ios-ri">${sIc(ic,24)}</span><span class="ios-rl">${t}<small>${d}</small></span>${n?`<em class="r">${n}</em>`:""}<span class="ios-ch">›</span></button>`;
 SOC_VIEWS.stampe=function(){const sub=SOC.sub.stampe||"";const ind=`<button class="ios-back" onclick="SOC.sub.stampe='';socRender()">‹ Documenti</button>`;
  if(sub==="pronti")return ind+socTesta("Documenti pronti","Si compilano da soli e hanno la firma del presidente")+`<div class="ios-list">${SOC_DOCS.map(([k,t,d])=>cartella("doc",t,d,0,`socDocApri('${k}')`)).join("")}</div>`;
  if(sub==="stampe")return ind+base().replace(socTesta("Documenti",SOC.categoria==="tutte"?"Tutta la società":(SOC.db.categorie.find(c=>c.id===SOC.categoria)||{}).nome),socTesta("Stampe ed elenchi",""));
  const T=socTesseratiCat(SOC.categoria),cs=T.filter(t=>socStatoCert(t.id).k==="r").length,dm=T.filter(t=>socStatoDoc(t.id).manca).length;
  return socTesta("Documenti","",["+ Carica","socDocCarica()"])+`<div class="ios-list">
   ${cartella("heart","Certificati medici",cs?cs+" scaduti o mancanti":"Tutti in regola",cs,"SOC.sub.tesserati='cert';socVai('tesserati')")}
   ${cartella("folder","Documenti dei tesserati",dm?dm+" con documenti mancanti":"Identità, moduli, privacy",dm,"SOC.sub.tesserati='doc';socVai('tesserati')")}
   ${cartella("doc","Documenti pronti",SOC_DOCS.length+" modelli: 730, scuola, assenze, tesseramento",0,"SOC.sub.stampe='pronti';socRender()")}
   ${cartella("print","Stampe ed elenchi","Elenchi, schede, ricevute, settimana dei campi",0,"SOC.sub.stampe='stampe';socRender()")}</div>`}}
function socDocCarica(){socPannello(`<h2>Carica un documento</h2><p class="snote">Scegli cosa caricare: si apre l'elenco dei tesserati, tocca il ragazzo e carica il file nella sua scheda.</p><div class="slist saltro">${[["Certificato medico","cert"],["Documento d'identità","doc"],["Modulo di iscrizione","doc"],["Privacy e liberatorie","doc"]].map(([l,k])=>`<button class="srow" onclick="socChiudiPannello();SOC.sub.tesserati='${k}';socVai('tesserati')"><b>${l}</b><span class="sch">›</span></button>`).join("")}</div>`)}
function socDocApri(k,tid){const D=SOC_DOCS.find(x=>x[0]===k),db=SOC.db,T=socTesseratiCat(SOC.categoria).slice().sort((a,b)=>socNome(a).localeCompare(socNome(b)));
  const t=tid?db.tesserati.find(x=>x.id===tid):null,g=t?socRiferimento(t.id):null,anno=new Date().getFullYear()-(new Date().getMonth()<3?1:0);
  const inp=(id,l,v,ty)=>`<label class="sfld"><span>${l}</span><input id="${id}" type="${ty||"text"}" value="${sEsc(v||"")}"></label>`;
  let campi="";
  if(t){if(k==="730")campi=inp("dPag","Chi ha pagato (nome e cognome)",g?g.nome:"")+inp("dPagCf","Codice fiscale di chi ha pagato",g?g.cf:"")+inp("dAnno","Anno solare",anno,"number");
    else if(k==="assenza")campi=inp("dData","Giorno dell'assenza",sOggi(),"date")+inp("dMot","Motivo","Partita di campionato");
    else if(k==="uscita")campi=inp("dData","Giorno",sOggi(),"date")+inp("dOra","Uscita alle ore","12:00","time")+inp("dMot","Motivo","Trasferta per la partita");
    else if(k==="scuola")campi=inp("dAs","Anno scolastico",anno+"/"+(anno+1))+inp("dOre","Ore di attività a settimana","4","number");}
  openSheet(`<h2>${sEsc(D[1])}</h2><p class="snote">${sEsc({"730":"Attestato delle quote pagate nell'anno, per la detrazione del 19% dei ragazzi da 5 a 18 anni (fino a 210 €).",scuola:"Attesta che il ragazzo fa attività sportiva continuativa con la società.",assenza:"Da consegnare a scuola per un'assenza dovuta a partita, torneo o raduno.",uscita:"Da consegnare a scuola per uscire prima per una gara o una trasferta.",iscr:"Attesta il tesseramento per la stagione in corso."}[k])}</p>
   <label class="sfld"><span>Tesserato</span><select id="dTes" onchange="socDocApri('${k}',this.value)"><option value="">Scegli…</option>${T.map(x=>`<option value="${x.id}"${x.id===tid?" selected":""}>${sEsc(socNome(x))}</option>`).join("")}</select></label>
   ${campi}${t?`<button class="sp p wide" onclick="socDocCrea('${k}','${t.id}')">Crea e stampa</button>`:""}`)}
function socDocCrea(k,tid){const db=SOC.db,c=db.club||{},t=db.tesserati.find(x=>x.id===tid);if(!t)return;const v=id=>{const e=document.getElementById(id);return e?e.value.trim():""};
  const nome=[t.nome,t.cognome].filter(Boolean).join(" "),nato=t.nascita?`nato/a il ${sData(t.nascita)}${t.luogo_nascita?" a "+t.luogo_nascita:""}`:"",cf=t.cf?`codice fiscale ${t.cf}`:"";
  const chi=`${nome}${nato?", "+nato:""}${cf?", "+cf:""}`,pres=c.legale_nome||"il legale rappresentante",car=c.legale_carica||"Presidente";
  const cat=(db.categorie.find(x=>x.id===t.categoria_id)||{}).nome||"",sta=(db.stagioni||[]).find(s=>s.id===SOC.stagione);const stag=sta?sta.nome:"";
  const firma=`<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:40px"><span>${sEsc([c.sede||c.sede_legale,sData(sOggi())].filter(Boolean).join(", "))}</span><span style="text-align:center">${sEsc(car)}<br>${c.firma?`<img src="${sEsc(c.firma)}" alt="" style="height:60px;display:block;margin:6px auto">`:`<br><br>______________________<br>`}${sEsc(pres)}</span></div>`;
  const P=s=>`<p style="font-size:13px;line-height:1.6">${s}</p>`;let tit="",corpo="";
  if(k==="730"){const an=+v("dAnno")||new Date().getFullYear(),pag=v("dPag"),pcf=v("dPagCf");
    const L=db.incassi.filter(i=>i.tesserato_id===tid&&!i.stornato&&(i.data||"").slice(0,4)===String(an)),tot=L.reduce((a,i)=>a+(+i.importo||0),0);
    if(!tot){toast(`Nessun pagamento registrato nel ${an}`);return}if(!pag||!pcf){toast("Servono nome e codice fiscale di chi ha pagato");return}
    tit="Attestazione spese sportive "+an;corpo=`<h2>Attestazione delle spese per attività sportiva dei ragazzi</h2>`+P(`La società <b>${sEsc(c.nome||"")}</b>${c.codice_fiscale?", codice fiscale "+sEsc(c.codice_fiscale):""}${c.sede_legale?", con sede in "+sEsc(c.sede_legale):""}, dichiara di aver ricevuto da <b>${sEsc(pag)}</b>, codice fiscale <b>${sEsc(pcf)}</b>, le somme qui sotto per l'iscrizione e la frequenza all'attività sportiva dilettantistica di calcio di <b>${sEsc(chi)}</b>, nell'anno ${an}.`)+
     `<table><tr><th>Data</th><th>Causale</th><th>Pagato con</th><th class="num">Importo</th></tr>${L.map(i=>`<tr><td>${sEsc(sData(i.data))}</td><td>Quota di iscrizione e frequenza${cat?" – "+sEsc(cat):""}</td><td>${sEsc(i.metodo||"")}</td><td class="num">${sEuro(+i.importo)}</td></tr>`).join("")}<tr><th colspan="3">Totale</th><th class="num">${sEuro(tot)}</th></tr></table>`+
     P(`Spesa detraibile al 19% fino a 210 € per ragazzo dai 5 ai 18 anni (art. 15, comma 1, lettera i-quinquies del TUIR; D.M. 28 marzo 2007).`)}
  else if(k==="assenza"){const d=v("dData");tit="Giustificazione di assenza";corpo=`<h2>Alla Dirigenza scolastica</h2>`+P(`Si dichiara che <b>${sEsc(chi)}</b>, tesserato/a con la nostra società${cat?" nella categoria "+sEsc(cat):""}, il giorno <b>${sEsc(sData(d))}</b> è stato/a impegnato/a con la squadra per: ${sEsc(v("dMot"))}.`)+P("Si chiede di giustificarne l'assenza. Si ringrazia per la collaborazione.")}
  else if(k==="uscita"){tit="Richiesta di uscita anticipata";corpo=`<h2>Alla Dirigenza scolastica</h2>`+P(`Si comunica che <b>${sEsc(chi)}</b>, tesserato/a con la nostra società${cat?" nella categoria "+sEsc(cat):""}, il giorno <b>${sEsc(sData(v("dData")))}</b> dovrà uscire da scuola alle ore <b>${sEsc(v("dOra"))}</b> per: ${sEsc(v("dMot"))}.`)+P("L'uscita va autorizzata anche dal genitore o da chi ne fa le veci.")}
  else if(k==="scuola"){tit="Attestato di attività sportiva";corpo=`<h2>Attestato per crediti scolastici o formativi</h2>`+P(`Si attesta che <b>${sEsc(chi)}</b> è regolarmente tesserato/a con la società <b>${sEsc(c.nome||"")}</b>${c.matricola_figc?" (matricola FIGC "+sEsc(c.matricola_figc)+")":""}${cat?" nella categoria "+sEsc(cat):""} e nell'anno scolastico <b>${sEsc(v("dAs"))}</b> svolge attività sportiva continuativa di calcio, con circa ${sEsc(v("dOre"))} ore di allenamento a settimana e la partecipazione al campionato.`)+P("Il presente attestato si rilascia su richiesta dell'interessato per gli usi consentiti dalla legge.")}
  else{tit="Dichiarazione di tesseramento";corpo=`<h2>Dichiarazione di tesseramento</h2>`+P(`Si dichiara che <b>${sEsc(chi)}</b> è tesserato/a con la società <b>${sEsc(c.nome||"")}</b>${c.matricola_figc?" (matricola FIGC "+sEsc(c.matricola_figc)+")":""}${stag?" per la stagione sportiva "+sEsc(stag):""}${cat?", categoria "+sEsc(cat):""}.`)+P("La presente si rilascia su richiesta dell'interessato.")}
  closeSheet();socDocStampa(tit,corpo+firma)}
