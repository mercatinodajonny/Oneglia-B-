/* Messaggi: destinatari per categoria o selezione, modelli pronti, WhatsApp per ogni persona (padre e madre separati), email, storico. */
"use strict";
const MODELLI={generale:["Comunicazione generale",""],quota:["Quota in scadenza","Ciao {nome}, ti ricordiamo la quota di {ragazzo} ancora da pagare. Grazie! {societa}"],
  cert:["Certificato in scadenza","Ciao {nome}, il certificato medico di {ragazzo} è scaduto o sta per scadere: senza certificato non può giocare. Grazie! {societa}"],
  doc:["Documenti mancanti","Ciao {nome}, mancano alcuni documenti di {ragazzo} (documento d'identità, moduli o consensi). Puoi portarli o caricarli? Grazie! {societa}"]};
SOC_VIEWS.messaggi=function(){const sub=SOC.sub.messaggi||"nuovo";const tabs=socTabs("messaggi",[["nuovo","Nuovo messaggio"],["storico","Storico"]]);
  if(sub==="storico"){const M=SOC.db.messaggi.slice().sort((a,b)=>(b.inviato_il||"").localeCompare(a.inviato_il||""));
    return socTesta("Messaggi",M.length+" inviati")+tabs+(M.length?`<div class="slist">${M.map(m=>`<div class="srow"><b>${sEsc(m.destinatari||"")}</b><span>${sEsc(new Date(m.inviato_il).toLocaleString("it-IT"))} · ${sEsc(m.canale||"")} · ${m.n} ${m.n===1?"persona":"persone"}</span><p class="smsg">${sEsc(m.testo)}</p></div>`).join("")}</div>`:`<div class="sempty"><b>Nessun messaggio inviato</b></div>`)}
  const mod=SOC.msgModello||"generale",chi=SOC.msgChi||"genitori",sel=SOC.msgSel||null;
  const D=socDestinatari(chi,sel);
  return socTesta("Messaggi",sel?`${sel.length} ${sel.length===1?"ragazzo scelto":"ragazzi scelti"} in Tesserati`:SOC.categoria==="tutte"?"A tutta la società":"Alla categoria scelta in alto")+tabs+
   `<div class="scard"><div class="sfld"><span>A chi</span><div class="spills">${[["genitori","Solo genitori"],["giocatori","Solo giocatori"],["staff","Solo staff"],["tutti","Genitori e giocatori"]].map(([v,l])=>`<button class="${chi===v?"on":""}" onclick="SOC.msgChi='${v}';socRender()">${l}</button>`).join("")}${sel?`<button onclick="SOC.msgSel=null;socRender()">Togli la selezione ✕</button>`:""}</div></div>
    <div class="sfld"><span>Modello</span><div class="spills">${Object.entries(MODELLI).map(([k,[l]])=>`<button class="${mod===k?"on":""}" onclick="SOC.msgModello='${k}';SOC.msgTesto=null;socRender()">${l}</button>`).join("")}</div></div>
    <label class="sfld"><span>Testo</span><textarea id="msT" rows="5" oninput="SOC.msgTesto=this.value">${sEsc(SOC.msgTesto??MODELLI[mod][1])}</textarea><small class="snote">{nome} diventa il nome di chi riceve, {ragazzo} il nome del ragazzo.</small></label></div>
   <h3 class="sh3">${D.length} ${D.length===1?"destinatario":"destinatari"}</h3>
   ${D.length?`<div class="sacts2"><button class="sp" onclick="socMsgEmail()">Invia email (${D.filter(d=>d.email).length})</button><button class="sp" onclick="socMsgSalva('whatsapp')">Segna come inviato</button></div>
   <div class="slist">${D.map((d,i)=>`<div class="srow"><b>${sEsc(d.nome||"Senza nome")}</b><span>${sEsc(d.rel)}${d.ragazzo?" di "+sEsc(d.ragazzo):""}${d.tel?" · "+sEsc(d.tel):" · nessun telefono"}</span>${d.tel?`<a class="sp sm p" target="_blank" rel="noopener" href="#" onclick="this.href=socWa(${i});socMsgSalva('whatsapp',true)">Apri WhatsApp</a>`:""}</div>`).join("")}</div>`:`<div class="sempty"><b>Nessun destinatario con questi filtri</b><p>Inserisci i genitori nella scheda di ogni ragazzo (scheda Genitori).</p></div>`}`};
function socDestinatari(chi,sel){const db=SOC.db,T=sel?db.tesserati.filter(t=>sel.includes(t.id)):socTesseratiCat(SOC.categoria),out=[];
  if(chi==="staff"){db.staff.forEach(s=>out.push({nome:s.nome,rel:s.ruolo||"Staff",tel:s.telefono,email:s.email}));return out}
  T.forEach(t=>{if(chi!=="giocatori")db.genitori.filter(g=>g.tesserato_id===t.id).forEach(g=>out.push({nome:g.nome,rel:g.relazione||"Genitore",ragazzo:socNome(t),tel:g.telefono,email:g.email}));
    if(chi==="giocatori"||chi==="tutti")out.push({nome:socNome(t),rel:"Giocatore",tel:t.telefono,email:t.email})});SOC._dest=out;return out}
function socTestoPer(d){const t=(document.getElementById("msT")||{}).value||SOC.msgTesto||"";return t.replace(/\{nome\}/g,(d.nome||"").split(" ")[0]).replace(/\{ragazzo\}/g,d.ragazzo||"").replace(/\{societa\}/g,(SOC.db.club||{}).nome||"")}
function socWa(i){const d=SOC._dest[i];return waHref(d.tel,socTestoPer(d))}
function socMsgEmail(){const E=(SOC._dest||[]).filter(d=>d.email);if(!E.length){toast("Nessuna email inserita");return}const t=(document.getElementById("msT")||{}).value||"";
  location.href=`mailto:?bcc=${encodeURIComponent(E.map(d=>d.email).join(","))}&subject=${encodeURIComponent((SOC.db.club||{}).nome||"Comunicazione")}&body=${encodeURIComponent(t.replace(/\{nome\}|\{ragazzo\}/g,"").replace(/\{societa\}/g,(SOC.db.club||{}).nome||""))}`;socMsgSalva("email",true)}
async function socMsgSalva(canale,muto){const t=(document.getElementById("msT")||{}).value||"";if(!t.trim()){toast("Scrivi il testo");return}const key=canale+t;if(SOC._msgUlt===key)return;SOC._msgUlt=key;
  const m=await socIns("messaggi",{destinatari:SOC.msgSel?SOC.msgSel.length+" ragazzi scelti":SOC.categoria==="tutte"?"Tutta la società":(SOC.db.categorie.find(c=>c.id===SOC.categoria)||{}).nome,testo:t,canale,n:(SOC._dest||[]).length});
  if(m){SOC.db.messaggi.push(m);if(!muto)toast("Fatto: messaggio nello storico")}}
