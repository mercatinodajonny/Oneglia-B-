/* Area giocatore / genitore: documenti da caricare, consensi da confermare, ricevute delle quote pagate.
   Legge le tabelle della società solo per il proprio figlio (regole del database: mio_tesserato). */
"use strict";
const GZ_DOC=[["identita","Documento d'identità","foto o PDF"],["tesseramento","Modulo di tesseramento","firmato"]],GZ_CONS=[["privacy","Consenso privacy"],["foto","Consenso foto e video"],["uscite","Consenso uscite e trasporto"]];
function gzMioDati(pid){const k=(S.accKey||"")+"|"+pid;if(PUB.mt&&PUB.mt.k===k)return PUB.mt;
  if(!SB||(PUB.mtL===k))return null;PUB.mtL=k;
  (async()=>{const out={k,t:null,docs:[],cons:[],inc:[],club:null};try{const p=S.players.find(x=>x.id===pid)||{};
    let r=await SB.from("tesserati").select("*").eq("legacy_pid",pid);let t=(r.data||[])[0];
    if(!t){r=await SB.from("tesserati").select("*");const L=r.data||[];t=L.find(x=>tkey(x.nome+x.cognome)===tkey((p.nome||"")+(p.cognome||"")))||(L.length===1?L[0]:null)}
    out.t=t||null;if(t){const [d,c,i,cl]=await Promise.all([SB.from("documenti").select("*").eq("tesserato_id",t.id),SB.from("consensi").select("*").eq("tesserato_id",t.id),SB.from("incassi").select("*").eq("tesserato_id",t.id).order("data",{ascending:false}),SB.from("clubs").select("*").eq("id",t.club_id).maybeSingle()]);
      out.docs=d.data||[];out.cons=c.data||[];out.inc=(i.data||[]).filter(x=>!x.stornato);out.club=cl.data||null}}catch(e){}PUB.mt=out;PUB.mtL=null;pubRender()})();return null}
function gzDaFare(pid){const m=gzMioDati(pid);if(!m||!m.t)return 0;return GZ_DOC.filter(([k])=>!m.docs.some(d=>d.tipo===k&&d.stato!=="mancante")).length+GZ_CONS.filter(([k])=>!m.cons.some(c=>c.tipo===k)).length}
function gzCardDoc(pid){const n=gzDaFare(pid);if(!n)return "";return `<button class="mcard mdoc" onclick="mioApri('doc')"><span class="mk">Documenti</span><b>${n===1?"1 cosa da fare":n+" cose da fare"}</b><small>${PUB._gen?"Carica i documenti e conferma i consensi di tuo figlio":"Carica i documenti e conferma i consensi"}</small><span class="chev" aria-hidden="true">›</span></button>`}
function gzDocView(pid,head){const m=gzMioDati(pid);if(!m)return head+`<div class="mcard"><p class="sub" style="margin:0">Carico i documenti…</p></div>`;
  if(!m.t)return head+`<div class="mcard"><b>Documenti non ancora disponibili</b><p class="sub" style="margin:6px 0 0">La società non ha ancora inserito la tua scheda nel nuovo archivio.</p></div>`;
  const doc=([k,l,sub])=>{const d=m.docs.filter(x=>x.tipo===k&&x.stato!=="mancante").sort((a,b)=>String(b.caricato_il).localeCompare(String(a.caricato_il)))[0];
    return `<div class="mlr mdr"><span class="mrn"><b>${l}</b><small>${d?(d.stato==="ok"?"Controllato dalla società":"Caricato il "+esc(fmtD(String(d.caricato_il).slice(0,10)))):"Da caricare · "+sub}</small></span>${d?`<span class="mtag">${d.stato==="ok"?"Ok":"Caricato"}</span>`:""}<label class="cfav on gzup">${d?"Sostituisci":"Carica"}<input type="file" accept="image/*,application/pdf" capture="environment" hidden onchange="gzDocCarica('${k}',this.files[0])"></label></div>`};
  const con=([k,l])=>{const c=m.cons.find(x=>x.tipo===k);return `<div class="mlr mdr"><span class="mrn"><b>${l}</b><small>${c?"Confermato il "+esc(fmtD(String(c.firmato_il).slice(0,10))):"Da confermare"}</small></span>${c?`<span class="mtag">Fatto</span>`:`<button class="cfav on" onclick="gzConsenso('${k}','${esc(l)}')">Confermo</button>`}</div>`};
  return head+`<h2>Da caricare</h2><div class="mcard mlist">${GZ_DOC.map(doc).join("")}</div><p class="mnote">Puoi fare una foto con il telefono: la società la controlla.</p>
    <h2>Consensi</h2><div class="mcard mlist">${GZ_CONS.map(con).join("")}</div><p class="mnote">${PUB._gen?"Confermi come genitore. ":""}Il testo completo dei consensi te lo dà la società.</p>`}
async function gzDocCarica(tipo,f){const m=PUB.mt;if(!f||!m||!m.t)return;if(f.size>15e6){toast("File troppo grande (massimo 15 MB)");return}toast("Carico il file…");
  try{const b=await socComprimi(f);const ext=b.type==="image/jpeg"?"jpg":(f.name.split(".").pop()||"bin");const path=`${m.t.club_id}/tesserati/${m.t.id}/${Date.now()}.${ext}`;
    const up=await SB.storage.from("documenti").upload(path,b,{contentType:b.type||f.type});if(up.error){toast("Non hai il permesso di caricare: chiedi alla società");return}
    const {data,error}=await SB.from("documenti").insert({club_id:m.t.club_id,tesserato_id:m.t.id,tipo,path,stato:"caricato"}).select().single();if(error){toast("Non salvato: chiedi alla società");return}
    m.docs.push(data);toast("Fatto: documento caricato");pubRender()}catch(e){toast("Non riuscito, riprova")}}
async function gzConsenso(tipo,l){const m=PUB.mt;if(!m||!m.t)return;if(!await sConferma(`${l}: ${PUB._gen?"confermi come genitore":"confermi"} di averlo letto e di accettarlo?`,{ok:"Confermo",no:"Annulla"}))return;
  const {data,error}=await SB.from("consensi").insert({club_id:m.t.club_id,tesserato_id:m.t.id,tipo,firmato_da:gzEmail()||null}).select().single();if(error){toast("Non salvato, riprova");return}m.cons.push(data);toast("Fatto: consenso confermato");pubRender()}
function gzRicevute(pid){const m=gzMioDati(pid);if(!m||!m.inc.length)return "";return `<h2>Ricevute</h2><div class="mcard mlist">${m.inc.map(x=>`<div class="mlr mdr"><span class="mrn"><b>${esc(euro(+x.importo||0))}</b><small>Pagata il ${esc(fmtD(String(x.data||"").slice(0,10)))}${x.numero?" · n. "+esc(x.numero):""}</small></span><button class="cfav on" onclick="gzRicevuta('${x.id}')">Ricevuta</button></div>`).join("")}</div>`}
async function gzRicevuta(id){const m=PUB.mt;if(!m)return;const prima=SOC.db;SOC.db={incassi:m.inc,tesserati:[m.t],club:m.club||{}};try{await socRicevutaPDF(id)}finally{SOC.db=prima}}
