/* Golazo · selettore a pillola: sostituisce in automatico ogni <select> dell'app.
   Il <select> resta nascosto (tiene il valore e lancia "change"), sopra c'è la pillola.
   Da computer: menu sotto la pillola. Da telefono: foglio dal basso. Tastiera: frecce, Invio, Esc. */
"use strict";
(function(){
const CHEV='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
const CHECK='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const esc=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);
const tel=()=>matchMedia("(max-width:699px)").matches;
let aperto=null;
function chiudi(focus){if(!aperto)return;const a=aperto;aperto=null;a.el.remove();if(a.scrim)a.scrim.remove();document.removeEventListener("mousedown",fuori,true);document.removeEventListener("keydown",tasti,true);
  if(a.btn){a.btn.setAttribute("aria-expanded","false");if(focus&&document.body.contains(a.btn))a.btn.focus()}if(a.o&&a.o.fine)a.o.fine()}
function fuori(e){if(aperto&&!aperto.el.contains(e.target)&&e.target!==aperto.btn&&!(aperto.btn&&aperto.btn.contains(e.target)))chiudi()}
function tasti(e){if(!aperto)return;const L=[...aperto.el.querySelectorAll("[role=option]:not([aria-disabled=true]),[role=menuitemcheckbox]")];let i=L.indexOf(document.activeElement);
  if(e.key==="Escape"){e.preventDefault();chiudi(true)}else if(e.key==="ArrowDown"){e.preventDefault();(L[i+1]||L[0]).focus()}else if(e.key==="ArrowUp"){e.preventDefault();(L[i-1]||L[L.length-1]).focus()}
  else if(e.key==="Home"){e.preventDefault();L[0]&&L[0].focus()}else if(e.key==="End"){e.preventDefault();L[L.length-1]&&L[L.length-1].focus()}else if(e.key==="Tab")chiudi()}
/* menu generico: gruppi di voci; multi=true resta aperto (voci spuntabili) */
function gzMenu(btn,o){chiudi();const mob=tel(),multi=!!o.multi;
  const voci=o.gruppi.map((g,gi)=>`${g.sep?`<div class="gzm-sep" role="presentation"></div>`:""}${g.label?`<div class="gzm-g" role="presentation">${esc(g.label)}</div>`:""}${g.voci.map((v,vi)=>`<button type="button" role="${multi?"menuitemcheckbox":"option"}" ${multi?`aria-checked="${!!v.sel}"`:`aria-selected="${!!v.sel}"`} ${v.dis?'aria-disabled="true" disabled':""} class="gzm-v${v.sel?" on":""}${v.cls?" "+v.cls:""}" data-g="${gi}" data-v="${vi}">${v.ico||""}<span>${esc(v.l)}${v.sub?`<small>${esc(v.sub)}</small>`:""}</span>${v.dopo!=null?v.dopo:`<i>${v.sel?CHECK:""}</i>`}</button>`).join("")}`).join("");
  const el=document.createElement("div");el.className="gzm"+(mob?" gzm-sheet":"");el.setAttribute("role",multi?"menu":"listbox");if(o.titolo)el.setAttribute("aria-label",o.titolo);
  el.innerHTML=mob?`<div class="gzm-grab"></div><div class="gzm-h"><b>${esc(o.titolo||"Scegli")}</b><button type="button" class="gzm-ok">${o.chiudiTesto||"Fatto"}</button></div><div class="gzm-l">${o.testa||""}${voci}</div>`:`<div class="gzm-l">${o.testa||""}${voci}</div>`;if(o.cls)el.classList.add(o.cls);
  let scrim=null;if(mob){scrim=document.createElement("div");scrim.className="gzm-scrim";scrim.onclick=()=>chiudi(true);document.body.appendChild(scrim)}
  document.body.appendChild(el);aperto={el,scrim,btn,o};btn&&btn.setAttribute("aria-expanded","true");
  if(!mob&&btn){const r=btn.getBoundingClientRect(),h=el.offsetHeight,w=Math.max(r.width,o.larg||220);el.style.minWidth=w+"px";let top=r.bottom+6;if(top+h>innerHeight-8&&r.top-h-6>8)top=r.top-h-6;
    el.style.top=Math.max(8,top)+"px";el.style.left=Math.max(8,Math.min(o.destra?r.right-el.offsetWidth:r.left,innerWidth-el.offsetWidth-8))+"px"}
  el.addEventListener("click",e=>{const b=e.target.closest(".gzm-v");if(b&&!b.disabled){const v=o.gruppi[+b.dataset.g].voci[+b.dataset.v];
      if(multi){v.sel=!v.sel;b.classList.toggle("on",v.sel);b.setAttribute("aria-checked",v.sel);b.querySelector("i").innerHTML=v.sel?CHECK:"";v.fn&&v.fn(v.sel)}else{chiudi(true);v.fn&&v.fn()}}
    if(e.target.closest(".gzm-ok"))chiudi(true)});
  setTimeout(()=>{document.addEventListener("mousedown",fuori,true);document.addEventListener("keydown",tasti,true);const s=el.querySelector(".gzm-v.on")||el.querySelector(".gzm-v");s&&s.focus({preventScroll:true});if(s&&!mob)s.scrollIntoView({block:"nearest"})},0)}
window.gzMenu=gzMenu;window.gzMenuChiudi=chiudi;
/* pillola al posto del <select> */
function testo(sel){const o=sel.options[sel.selectedIndex];return o?o.text:""}
function titolo(sel){if(sel.getAttribute("aria-label"))return sel.getAttribute("aria-label");const lb=sel.closest("label");const sp=lb&&lb.querySelector("span");if(sp)return sp.textContent.trim();if(sel.id){const l=document.querySelector(`label[for="${sel.id}"]`);if(l)return l.textContent.trim()}return "Scegli"}
function apri(sel,btn){const gruppi=[];let cur=null;[...sel.children].forEach(n=>{if(n.tagName==="OPTGROUP"){cur={label:n.label,voci:[]};gruppi.push(cur);[...n.children].forEach(op=>cur.voci.push(voce(sel,op)));cur=null}
    else if(n.tagName==="OPTION"){if(!cur||cur.label){cur={label:"",voci:[]};gruppi.push(cur)}cur.voci.push(voce(sel,n))}});
  gzMenu(btn,{titolo:titolo(sel),gruppi})}
function voce(sel,op){return {l:op.text,sel:op.selected&&sel.value===op.value,dis:op.disabled,fn:()=>{if(sel.value===op.value)return;sel.value=op.value;aggiorna(sel);sel.dispatchEvent(new Event("input",{bubbles:true}));sel.dispatchEvent(new Event("change",{bubbles:true}))}}}
function aggiorna(sel){const b=sel._gzs;if(b){b.querySelector("span").textContent=testo(sel)||"Scegli";b.disabled=sel.disabled}}
function potenzia(sel){if(sel.dataset.gzs)return;sel.dataset.gzs="1";const b=document.createElement("button");b.type="button";
  b.className="gzs"+(sel.closest("label,.sfld,.fld,.f")?" full":"")+(sel.className?" "+sel.className.split(/\s+/).filter(c=>c&&c!=="spsel").map(c=>"x-"+c).join(" "):"");
  b.setAttribute("aria-haspopup","listbox");b.setAttribute("aria-expanded","false");b.setAttribute("aria-label",titolo(sel)+": "+testo(sel));
  b.innerHTML=`<span></span>${CHEV}`;sel._gzs=b;aggiorna(sel);sel.classList.add("gzs-h");sel.tabIndex=-1;sel.setAttribute("aria-hidden","true");sel.after(b);
  b.addEventListener("click",()=>{aggiorna(sel);apri(sel,b)});
  b.addEventListener("keydown",e=>{if(["ArrowDown","ArrowUp"].includes(e.key)){e.preventDefault();apri(sel,b)}});
  sel.addEventListener("change",()=>{aggiorna(sel);b.setAttribute("aria-label",titolo(sel)+": "+testo(sel))})}
function scan(root){(root.querySelectorAll?root:document).querySelectorAll("select:not([data-gzs])").forEach(potenzia)}
let pend=false;const mo=new MutationObserver(()=>{if(pend)return;pend=true;queueMicrotask(()=>{pend=false;scan(document);if(aperto&&aperto.btn&&!document.body.contains(aperto.btn)&&!aperto.el.classList.contains("gzm-sheet"))chiudi()})});
function avvia(){scan(document);mo.observe(document.body,{childList:true,subtree:true})}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",avvia);else avvia();
addEventListener("resize",()=>{if(aperto&&!aperto.el.classList.contains("gzm-sheet"))chiudi()});
addEventListener("scroll",e=>{if(aperto&&!aperto.el.classList.contains("gzm-sheet")&&!aperto.el.contains(e.target))chiudi()},true);
})();
