/* Avvisi: chi va avvisato oggi (quote scadute o in scadenza, certificati, compleanni), con il messaggio WhatsApp già scritto. */
"use strict";
const AVV_TIPI=[["qs","Quote scadute"],["qp","Quote in scadenza"],["ce","Certificati scaduti o in scadenza"],["co","Compleanni"]];
function avvImp(){let o={};try{o=JSON.parse(localStorage.getItem("gz_avv_"+(SOC.db.club||{}).id)||"{}")}catch(e){}return {gg:10,off:[],...o}}
function avvSalva(o){try{localStorage.setItem("gz_avv_"+(SOC.db.club||{}).id,JSON.stringify(o))}catch(e){}}
function avvLista(){const db=SOC.db,I=avvImp(),oggi=sOggi(),gg=d=>Math.round((new Date(d)-new Date(oggi))/864e5),club=(db.club||{}).nome||"la società",L=[];
  const T=socTesseratiCat(SOC.categoria),tel=t=>{const g=socRiferimento(t.id);return (g&&g.telefono)||t.telefono||""},nm=t=>[t.nome,t.cognome].filter(Boolean).join(" ");
  if(typeof socQuoteCat==="function")socQuoteCat().forEach(q=>{const t=db.tesserati.find(x=>x.id===q.tesserato_id);if(!t)return;socRate(q).filter(r=>r.resto>0&&r.scadenza).forEach(r=>{const n=gg(r.scadenza);
    if(n<0&&!I.off.includes("qs"))L.push({k:"qs",t,d:`${r.i+1}ª rata di ${sEuro(r.resto)} scaduta il ${sData(r.scadenza)}`,m:`Ciao, ti ricordiamo che la ${r.i+1}ª rata della quota di ${nm(t)} (${sEuro(r.resto)}) è scaduta il ${sData(r.scadenza)}. Grazie, ${club}`});
    else if(n>=0&&n<=I.gg&&!I.off.includes("qp"))L.push({k:"qp",t,d:`${r.i+1}ª rata di ${sEuro(r.resto)} entro il ${sData(r.scadenza)}`,m:`Ciao, ti ricordiamo che entro il ${sData(r.scadenza)} va pagata la ${r.i+1}ª rata della quota di ${nm(t)}: ${sEuro(r.resto)}. Grazie, ${club}`})})});
  if(!I.off.includes("ce"))T.forEach(t=>{const s=socStatoCert(t.id);if(s.k!=="g")L.push({k:"ce",t,d:"Certificato medico: "+s.t.toLowerCase(),m:s.t==="Mancante"?`Ciao, per ${nm(t)} ci manca il certificato medico sportivo: senza non può giocare. Puoi farcelo avere? Grazie, ${club}`:`Ciao, il certificato medico di ${nm(t)} ${s.t==="Scaduto"?"è scaduto":s.t.toLowerCase()}: serve la nuova visita per continuare a giocare. Grazie, ${club}`})});
  if(!I.off.includes("co"))T.forEach(t=>{if(!t.nascita)return;const y=+oggi.slice(0,4),c=y+t.nascita.slice(4),n=gg(c);if(n>=0&&n<=6)L.push({k:"co",t,d:n===0?"Compie gli anni oggi":"Compleanno il "+sData(c),m:`Tanti auguri ${t.nome||""} da tutta la ${club}!`})});
  return L.map(x=>({...x,tel:tel(x.t)}))}
{const base=SOC_VIEWS.panoramica;SOC_VIEWS.panoramica=function(){const L=avvLista(),n=L.filter(x=>x.k!=="co").length;
  return base().replace('<div class="span-g">',`<button class="span-avv" onclick="socVai('avvisi')"><span>${sIc("chat",22)}</span><span><b>${n?n+" avvis"+(n===1?"o":"i")+" da mandare":"Nessun avviso da mandare"}</b><small>Quote, certificati e compleanni, con il messaggio già pronto</small></span><span class="sch">›</span></button><div class="span-g">`)}}
SOC_VIEWS.avvisi=function(){const L=avvLista(),I=avvImp();
  const grp=AVV_TIPI.map(([k,l])=>({k,l,x:L.filter(a=>a.k===k)})).filter(g=>g.x.length);
  return socTesta("Avvisi","Chi avvisare oggi, con il messaggio WhatsApp già scritto")+
   (grp.length?grp.map(g=>`<h3 class="sh3">${g.l} <span class="snote" style="display:inline">${g.x.length}</span></h3><div class="slist">${g.x.map(a=>`<div class="srow avv"><span class="avvn"><b>${sEsc(socNome(a.t))}</b><span>${sEsc(a.d)}</span></span>${a.tel?`<a class="sp avvwa" href="${waHref(a.tel,a.m)}" target="_blank" rel="noopener">Avvisa</a>`:`<span class="snote">Manca il telefono</span>`}</div>`).join("")}</div>`).join("")
    :`<div class="sempty"><b>Tutto in regola</b><p>Nessuna quota o certificato da sollecitare e nessun compleanno questa settimana.</p></div>`)+
   `<h3 class="sh3">Quali avvisi mostrare</h3><div class="slist">${AVV_TIPI.map(([k,l])=>`<label class="srow avv"><span class="avvn"><b>${l}</b>${k==="qp"?`<span>Da ${I.gg} giorni prima della scadenza</span>`:""}</span><input type="checkbox" ${I.off.includes(k)?"":"checked"} onchange="avvTog('${k}',this.checked)"></label>`).join("")}
    <label class="srow avv"><span class="avvn"><b>Preavviso quote</b><span>Giorni prima della scadenza</span></span><select onchange="const o=avvImp();o.gg=+this.value;avvSalva(o);socRender()">${[3,5,7,10,15,30].map(g=>`<option ${g===I.gg?"selected":""}>${g}</option>`).join("")}</select></label></div>`};
function avvTog(k,on){const o=avvImp();o.off=o.off.filter(x=>x!==k);if(!on)o.off.push(k);avvSalva(o);socRender()}
