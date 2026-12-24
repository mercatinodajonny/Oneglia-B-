/* Contabilità: entrate e uscite della società (quote incassate + altri movimenti), prima nota e rendiconto. */
"use strict";
const MOV_CAUS={entrata:["Sponsor","Contributo comune o enti","Torneo o evento","Bar e feste","Vendita materiale","Donazione","Altra entrata"],uscita:["Affitto campi","Arbitri e tasse gara","Iscrizioni e tesseramenti FIGC","Materiale sportivo","Rimborsi e compensi","Trasferte","Visite mediche","Assicurazione","Utenze","Altra uscita"]};
const MOV_MET=["Contanti","Bonifico","Carta","Assegno","Satispay"];
SOC_VOCI.splice(SOC_VOCI.findIndex(v=>v[0]==="quote")+1,0,["contabilita","Contabilità","euro"]);
function movStag(){const st=(SOC.db.stagioni||[]).find(s=>s.id===SOC.stagione);return st&&st.inizio?[st.inizio,st.fine||"9999"]:["0000","9999"]}
function movTutti(){const db=SOC.db,[a,b]=movStag(),ok=d=>d&&d>=a&&d<=b,R=[];
  const G={};(db.incassi||[]).filter(i=>!i.stornato&&ok(i.data)).forEach(i=>{const g=G[i.data]||(G[i.data]={id:"q"+i.data,q:1,data:i.data,tipo:"entrata",importo:0,causale:"Quote tesserati",n:0,met:new Set()});g.importo+=+i.importo;g.n++;if(i.metodo)g.met.add(i.metodo)});
  Object.values(G).forEach(g=>R.push({...g,controparte:g.n===1?"1 ricevuta":g.n+" ricevute",metodo:[...g.met].join(", ")}));
  (db.movimenti||[]).filter(m=>!m.stornato&&ok(m.data)).forEach(m=>R.push({...m,importo:+m.importo}));
  return R.sort((x,y)=>(y.data||"").localeCompare(x.data||""))}
SOC_VIEWS.contabilita=function(){const L=movTutti(),f=SOC.movF||"tutti",ent=L.filter(m=>m.tipo==="entrata").reduce((a,m)=>a+m.importo,0),usc=L.filter(m=>m.tipo==="uscita").reduce((a,m)=>a+m.importo,0);
  const V=L.filter(m=>f==="tutti"||m.tipo===f),scr=!socSolaLettura()&&(typeof can!=="function"||can("cassa.gestire")||socDemo());
  const riga=m=>`<tr><td class="num">${sEsc(sData(m.data))}</td><td><b>${sEsc(m.causale)}</b></td><td>${sEsc(m.controparte||"")}</td><td>${sEsc(m.metodo||"")}</td><td class="num mov-${m.tipo}">${m.tipo==="uscita"?"−":"+"} ${sEuro(m.importo)}</td><td class="ck">${!m.q&&scr?`<button class="sround sm" aria-label="Annulla movimento" onclick="movStorna('${m.id}')">${sIc("x",16)}</button>`:""}</td></tr>`;
  const card=m=>`<div class="mov-c"><span><b>${sEsc(m.causale)}</b><small>${sEsc([sData(m.data),m.controparte,m.metodo].filter(Boolean).join(" · "))}</small></span><b class="mov-${m.tipo}">${m.tipo==="uscita"?"−":"+"} ${sEuro(m.importo)}</b>${!m.q&&scr?`<button class="sround sm" aria-label="Annulla movimento" onclick="movStorna('${m.id}')">${sIc("x",16)}</button>`:""}</div>`;
  return socTesta("Amministrazione","Entrate e uscite della stagione",scr?["+ Nuovo movimento","movNuovo()"]:null)+
   `<div class="mov-tot"><div><span>Entrate</span><b class="mov-entrata">${sEuro(ent)}</b></div><div><span>Uscite</span><b class="mov-uscita">${sEuro(usc)}</b></div><div><span>Saldo</span><b>${sEuro(ent-usc)}</b></div></div>
   <div class="spills">${[["tutti","Tutti"],["entrata","Entrate"],["uscita","Uscite"]].map(([k,l])=>`<button class="${f===k?"on":""}" onclick="SOC.movF='${k}';socRender()">${l}</button>`).join("")}<button onclick="movPrimaNota()">Prima nota</button><button onclick="movRendiconto()">Rendiconto</button><button onclick="movCsv()">Esporta</button></div>
   ${!V.length?`<div class="sempty"><b>Nessun movimento</b><p>Le quote incassate compaiono qui da sole. Aggiungi sponsor, affitti, arbitri e le altre spese con "Nuovo movimento".</p></div>`
   :sTel()?`<div class="mov-l">${V.map(card).join("")}</div>`:`<div class="stab"><table><thead><tr><th>Data</th><th>Causale</th><th>Da / a chi</th><th>Pagato con</th><th class="num">Importo</th><th></th></tr></thead><tbody>${V.map(riga).join("")}</tbody></table></div>`}`};
function movNuovo(tipo){tipo=tipo||"uscita";openSheet(`<h2>Nuovo movimento</h2>
  <div class="spills seg">${["uscita","entrata"].map(t=>`<button class="${t===tipo?"on":""}" onclick="movNuovo('${t}')">${t==="uscita"?"Uscita":"Entrata"}</button>`).join("")}</div>
  <div class="s2"><label class="sfld"><span>Importo (€)</span><input id="mvI" type="number" inputmode="decimal" min="0" step="0.01"></label><label class="sfld"><span>Data</span><input id="mvD" type="date" value="${sOggi()}"></label></div>
  <label class="sfld"><span>Causale</span><select id="mvC">${MOV_CAUS[tipo].map(c=>`<option>${c}</option>`).join("")}</select></label>
  <label class="sfld"><span>${tipo==="uscita"?"Pagato a":"Ricevuto da"}</span><input id="mvP" placeholder="${tipo==="uscita"?"Es. Comune, arbitro, negozio":"Es. nome dello sponsor"}"></label>
  <div class="s2"><label class="sfld"><span>Pagato con</span><select id="mvM">${MOV_MET.map(m=>`<option>${m}</option>`).join("")}</select></label><label class="sfld"><span>Note</span><input id="mvN"></label></div>
  <button class="sp p wide" onclick="movSalva('${tipo}')">Salva</button>`)}
async function movSalva(tipo){const v=id=>(document.getElementById(id)||{}).value||"",imp=Math.round(parseFloat(String(v("mvI")).replace(",","."))*100)/100;
  if(!(imp>0)){toast("Scrivi l'importo");return}if(!v("mvD")){toast("Scegli la data");return}
  const m={club_id:S.club,season_id:SOC.stagione,data:v("mvD"),tipo,importo:imp,causale:v("mvC"),controparte:v("mvP").trim()||null,metodo:v("mvM"),note:v("mvN").trim()||null};
  if(socDemo()){SOC.db.movimenti.push({...m,id:"mv"+Date.now()});closeSheet();toast("Movimento salvato");socRender();return}
  const r=await SB.from("movimenti").insert(m).select().single();if(r.error){toast("Non salvato: "+r.error.message);return}
  SOC.db.movimenti.push(r.data);closeSheet();toast("Movimento salvato");socRender()}
async function movStorna(id){const m=SOC.db.movimenti.find(x=>x.id===id);if(!m)return;if(!await sConferma(`Annullare "${m.causale}" di ${sEuro(+m.importo)}? Resta nello storico come annullato.`))return;
  if(!socDemo()){const r=await SB.from("movimenti").update({stornato:true}).eq("id",id);if(r.error){toast("Non annullato, riprova");return}}m.stornato=true;toast("Movimento annullato");socRender()}
function movPrimaNota(){const L=movTutti().slice().reverse();let s=0;
  socDocStampa("Prima nota",`<h2>Prima nota</h2><table><tr><th>Data</th><th>Causale</th><th>Da / a chi</th><th>Metodo</th><th class="num">Entrata</th><th class="num">Uscita</th><th class="num">Saldo</th></tr>${L.map(m=>{s+=m.tipo==="entrata"?m.importo:-m.importo;return `<tr><td>${sEsc(sData(m.data))}</td><td>${sEsc(m.causale)}</td><td>${sEsc(m.controparte||"")}</td><td>${sEsc(m.metodo||"")}</td><td class="num">${m.tipo==="entrata"?sEuro(m.importo):""}</td><td class="num">${m.tipo==="uscita"?sEuro(m.importo):""}</td><td class="num">${sEuro(s)}</td></tr>`}).join("")}</table>`,true)}
function movRendiconto(){const L=movTutti(),g=t=>{const o={};L.filter(m=>m.tipo===t).forEach(m=>o[m.causale]=(o[m.causale]||0)+m.importo);return Object.entries(o).sort((a,b)=>b[1]-a[1])};
  const E=g("entrata"),U=g("uscita"),te=E.reduce((a,x)=>a+x[1],0),tu=U.reduce((a,x)=>a+x[1],0),tab=(t,R,tot)=>`<h3>${t}</h3><table>${R.map(([c,v])=>`<tr><td>${sEsc(c)}</td><td class="num">${sEuro(v)}</td></tr>`).join("")}<tr><th>Totale</th><th class="num">${sEuro(tot)}</th></tr></table>`;
  socDocStampa("Rendiconto economico",`<h2>Rendiconto economico della stagione</h2>${tab("Entrate",E,te)}${tab("Uscite",U,tu)}<p style="font-size:15px"><b>Risultato: ${sEuro(te-tu)}</b> (${te-tu>=0?"avanzo":"disavanzo"})</p>`)}
function movCsv(){const L=movTutti(),e=v=>`"${String(v==null?"":v).replace(/"/g,'""')}"`;const t=["Data;Tipo;Causale;Da o a chi;Metodo;Importo"].concat(L.map(m=>[m.data,m.tipo,m.causale,m.controparte,m.metodo,(m.tipo==="uscita"?-m.importo:m.importo).toFixed(2).replace(".",",")].map(e).join(";"))).join("\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+t],{type:"text/csv"}));a.download="movimenti.csv";a.click()}
