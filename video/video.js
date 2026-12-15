// Golazo · Video analisi. Video su YouTube (anche "non in elenco") o Google Drive: Golazo salva solo il link.
// Dati (tabella docs): video {titolo,url,data,match}, clip {video,t,fine,tag,pids,nota,dis}, pres {titolo,items,squadra,data}
const VA={vid:null,tab:"clip",tool:null,col:"#FFD60A",str:[],cur:null,yt:null,ytOk:false,pres:null,pi:0,filtro:""};
const VA_TAG=[["Gol","g"],["Tiro","t"],["Occasione","t"],["Assist","g"],["Bella giocata","g"],["Recupero","g"],["Pressing","b"],["Errore","r"],["Palla persa","r"],["Fallo","r"],["Calcio piazzato","b"],["Parata","g"]];
const VA_COL=["#FFD60A","#FF3B30","#FFFFFF","#0A84FF"];
const vaE=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function vaSorg(url){url=String(url||"").trim();let m=url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})/);if(m)return {k:"yt",id:m[1]};
  m=url.match(/drive\.google\.com\/(?:file\/d\/|open\?id=)([\w-]{20,})/);if(m)return {k:"dr",id:m[1]};return null}
const vaM=c=>c.m!=null?c.m:c.t;
const vaMin=s=>{s=Math.max(0,Math.round(+s||0));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
const vaSec=t=>{const m=String(t||"").trim().match(/^(\d+)(?:[:.,](\d{1,2}))?$/);return m?(+m[1])*60+(+(m[2]||0)):null};
const vaPuo=()=>typeof cw==="function"&&cw("video");
function vaVideo(){return (S.video||[]).slice().sort((a,b)=>String(b.data||"").localeCompare(String(a.data||"")))}
function vaClipDi(vid){return (S.clip||[]).filter(c=>c.video===vid).sort((a,b)=>a.t-b.t)}
function vaNomi(pids){return (pids||[]).map(id=>{const p=(S.players||[]).find(x=>x.id===id);return p?fullName(p):""}).filter(Boolean).join(", ")}
const VA_IC={play:'<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',pen:'<path d="M4 20l4-1 11-11-3-3L5 16z"/>',piu:'<path d="M12 5v14M5 12h14"/>',del:'<path d="M5 7h14M10 11v6M14 11v6M7 7l1 13h8l1-13M9 7V4h6v3"/>',freccia:'<path d="M5 19L19 5M10 5h9v9"/>',cerchio:'<circle cx="12" cy="12" r="8"/>',mano:'<path d="M4 16c3-6 6 2 9-4s5-3 7-6"/>',annulla:'<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',pres:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/>',video:'<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>'};
const vaIc=(k,s)=>`<svg viewBox="0 0 24 24" width="${s||20}" height="${s||20}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${VA_IC[k]}</svg>`;

// ---------- vista del mister ----------
function vVideo(){
  if(loading(["video"]))return header("Video")+`<div class="skel"></div><div class="skel"></div>`;
  if(VA.pres)return vaPresVista();
  if(VA.vid){const v=(S.video||[]).find(x=>x.id===VA.vid);if(v)return vaVista(v);VA.vid=null}
  const L=vaVideo(),P=(S.pres||[]).slice().sort((a,b)=>String(b.data||"").localeCompare(String(a.data||"")));
  const seg=`<div class="va-seg" role="tablist"><button role="tab" aria-selected="${VA.tab!=="pres"}" class="${VA.tab!=="pres"?"on":""}" onclick="VA.tab='clip';render()">Video</button><button role="tab" aria-selected="${VA.tab==="pres"}" class="${VA.tab==="pres"?"on":""}" onclick="VA.tab='pres';render()">Presentazioni</button></div>`;
  if(VA.tab==="pres")return header("Clip in fila da mostrare alla squadra","Video")+seg+(vaPuo()?`<button class="va-cta" onclick="vaPresNuova()">${vaIc("piu",18)}Nuova presentazione</button>`:"")
    +(P.length?`<div class="va-list">${P.map(p=>`<button class="va-row" onclick="vaPresApri('${p.id}')"><span class="va-ico">${vaIc("pres")}</span><span class="va-tx"><b>${vaE(p.titolo)}</b><small>${(p.items||[]).length} clip${p.squadra?" · visibile alla squadra":" · solo staff"}</small></span><span class="va-chev">›</span></button>`).join("")}</div>`
      :`<div class="va-vuoto"><b>Nessuna presentazione</b><span>Apri un video, segna i momenti chiave e mettili in fila qui.</span></div>`);
  return header("Partite e allenamenti filmati","Video")+seg+(vaPuo()?`<button class="va-cta" onclick="vaNuovo()">${vaIc("piu",18)}Aggiungi un video</button>`:"")
    +(L.length?`<div class="va-list">${L.map(v=>{const n=vaClipDi(v.id).length,s=vaSorg(v.url);return `<button class="va-row" onclick="vaApri('${v.id}')"><span class="va-th">${s&&s.k==="yt"?`<img src="https://i.ytimg.com/vi/${s.id}/mqdefault.jpg" alt="" loading="lazy">`:vaIc("video",22)}</span><span class="va-tx"><b>${vaE(v.titolo)}</b><small>${v.data?vaE(fmtD(v.data))+" · ":""}${n} moment${n===1?"o":"i"} segnat${n===1?"o":"i"}</small></span><span class="va-chev">›</span></button>`}).join("")}</div>`
      :`<div class="va-vuoto"><b>Ancora nessun video</b><span>Carica la partita su YouTube come «non in elenco» (gratis) oppure su Google Drive, poi incolla qui il link.</span></div>`);
}
function vaNuovo(v){v=v||{};const ms=(S.matches||[]).filter(m=>m.data&&m.data<=todayISO()).sort((a,b)=>a.data<b.data?1:-1).slice(0,12);
  openSheet(`<h2>${v.id?"Modifica video":"Aggiungi un video"}</h2>
   <label class="fld"><span>Link YouTube o Google Drive</span><input id="vaU" inputmode="url" placeholder="https://youtu.be/…" value="${vaE(v.url||"")}"></label>
   <p class="muted small">YouTube: carica il video come «Non in elenco». Drive: condividi con «Chiunque abbia il link».</p>
   <label class="fld"><span>Titolo</span><input id="vaT" placeholder="Es. Oneglia – Taggia, secondo tempo" value="${vaE(v.titolo||"")}"></label>
   <label class="fld"><span>Partita</span><select id="vaM"><option value="">Nessuna (allenamento o altro)</option>${ms.map(m=>`<option value="${m.id}" ${v.match===m.id?"selected":""}>${vaE(fmtD(m.data))} · ${vaE(m.avversario||"")}</option>`).join("")}</select></label>
   <p class="pmsg err" id="vaErr"></p>
   <div class="actions"><button class="btn" onclick="closeSheet()">Annulla</button><button class="btn pri" onclick="vaSalva('${v.id||""}')">Salva</button></div>`)}
async function vaSalva(id){const url=$("#vaU").value.trim(),s=vaSorg(url),e=$("#vaErr");if(!s){e.textContent="Il link non sembra di YouTube o di Google Drive";return}
  const m=(S.matches||[]).find(x=>x.id===$("#vaM").value);const tit=$("#vaT").value.trim()||(m?`Partita con ${m.avversario||""}`:"Video");
  const old=id?(S.video||[]).find(x=>x.id===id):null;const nid=id||uid();
  if(await save("video",nid,{...(old||{}),titolo:tit,url,match:m?m.id:"",data:m?m.data:(old&&old.data)||todayISO()})){closeSheet();VA.vid=nid;render()}}
function vaApri(id){VA.vid=id;VA.cur=null;VA.tool=null;VA.str=[];render();window.scrollTo(0,0)}
function vaChiudi(){vaStop();VA.vid=null;VA.tool=null;render()}
function vaStop(){try{VA.yt&&VA.yt.destroy&&VA.yt.destroy()}catch(e){}VA.yt=null;clearInterval(VA._fine);document.querySelectorAll("#vaPl").forEach(p=>{delete p.dataset.v})}

// ---------- pagina del video ----------
function vaVista(v){const s=vaSorg(v.url),C=vaClipDi(v.id),puo=vaPuo();const q=VA.filtro;
  const CL=q?C.filter(c=>c.tag===q||(c.pids||[]).includes(q)):C;
  const tags=[...new Set(C.map(c=>c.tag))];
  setTimeout(()=>vaMonta(v),0);
  return `<div class="va-top"><button class="va-back" onclick="vaChiudi()" aria-label="Torna ai video">‹</button><div class="va-tt"><b>${vaE(v.titolo)}</b><small>${v.data?vaE(fmtD(v.data)):""}${s&&s.k==="dr"?" · Google Drive":" · YouTube"}</small></div>${puo?`<button class="va-ib" onclick="vaNuovo((S.video||[]).find(x=>x.id==='${v.id}'))" aria-label="Modifica video">${vaIc("pen",18)}</button>`:""}</div>
  <div class="va-stage" id="vaStage" data-host="1"></div>${VA.tool?`<div class="va-bar">${["freccia","cerchio","mano"].map(k=>`<button class="${VA.tool===k?"on":""}" onclick="VA.tool='${k}';vaAgg()" aria-label="${k}">${vaIc(k,18)}</button>`).join("")}${VA_COL.map(c=>`<button class="va-c${VA.col===c?" on":""}" style="--c:${c}" onclick="VA.col='${c}';vaAgg()" aria-label="Colore"></button>`).join("")}<button onclick="VA.str.pop();vaDis()" aria-label="Annulla l'ultimo segno">${vaIc("annulla",18)}</button></div>`:""}
  ${s&&s.k==="dr"?`<p class="va-nota">Con Google Drive non posso leggere il minuto: scrivilo tu quando segni un momento.</p>`:""}
  ${VA.tool?`<div class="va-acts"><button class="va-p" onclick="VA.tool=null;VA.str=[];render()">Annulla</button><button class="va-p pri" onclick="vaDisSalva()">Salva il disegno</button></div>`
   :puo?`<h3 class="va-h">Segna un momento</h3><div class="va-tags">${VA_TAG.map(([t,k])=>`<button class="va-tag ${k}" onclick="vaSegna('${t}')">${t}</button>`).join("")}</div>
   <div class="va-acts"><button class="va-p" onclick="vaDisegna()">${vaIc("pen",18)}Disegna sul fermo immagine</button></div>`:""}
  <h3 class="va-h">Momenti segnati <small>${C.length}</small></h3>
  ${tags.length>1?`<div class="va-fil"><button class="${!q?"on":""}" onclick="VA.filtro='';render()">Tutti</button>${tags.map(t=>`<button class="${q===t?"on":""}" onclick="VA.filtro='${vaE(t)}';render()">${vaE(t)}</button>`).join("")}</div>`:""}
  ${CL.length?`<div class="va-list">${CL.map(c=>vaRigaClip(c,puo)).join("")}</div>`:`<div class="va-vuoto"><span>${puo?"Guarda il video e tocca un pulsante qui sopra quando succede qualcosa: diventa una clip da rivedere.":"Il mister non ha ancora segnato momenti."}</span></div>`}
  ${puo?`<div class="va-acts" style="margin-top:20px"><button class="va-p rosso" onclick="vaElimina('${v.id}')">${vaIc("del",18)}Elimina il video</button></div>`:""}`}
function vaRigaClip(c,puo){return `<div class="va-clip${VA.cur===c.id?" on":""}"><button class="va-pb" onclick="vaPlay('${c.id}')" aria-label="Guarda la clip">${vaIc("play",16)}</button>
  <button class="va-ctx" onclick="vaPlay('${c.id}')"><b><span class="va-min">${vaMin(vaM(c))}</span>${vaE(c.tag)}${c.dis&&c.dis.length?` <i class="va-dis" title="Con disegno">${vaIc("pen",13)}</i>`:""}</b><small>${vaE([vaNomi(c.pids),c.nota].filter(Boolean).join(" · ")||"Nessun giocatore")}</small></button>
  ${puo?`<button class="va-ib" onclick="vaClipEdit('${c.id}')" aria-label="Modifica">${vaIc("pen",17)}</button>`:""}</div>`}
function vaAgg(){render();setTimeout(vaDis,30)}

// il player del mister sta in #vaHost (fuori da #app) e si appoggia sopra il segnaposto #vaStage
function vaHost(){let h=document.getElementById("vaHost");if(!h){h=document.createElement("div");h.id="vaHost";h.className="va-stage va-host";h.innerHTML=`<div id="vaPl" class="va-pl"></div><canvas id="vaCv" class="va-cv"></canvas>`;document.body.appendChild(h)}return h}
function vaPos(){const st=document.querySelector('#app #vaStage[data-host]'),h=document.getElementById("vaHost");
  if(!st){if(h&&h.style.display!=="none"){h.style.display="none";vaStop();const pl=h.querySelector("#vaPl");if(pl){pl.innerHTML="";delete pl.dataset.v}}return}
  const H=vaHost(),r=st.getBoundingClientRect();H.style.display="";H.style.top=(r.top+scrollY)+"px";H.style.left=(r.left+scrollX)+"px";H.style.width=r.width+"px";H.style.height=r.height+"px";
  H.querySelector("#vaCv").classList.toggle("on",!!VA.tool);vaDis()}
addEventListener("resize",()=>vaPos());
(function(){const R=window.render;if(typeof R!=="function")return;window.render=function(){const x=R.apply(this,arguments);try{vaPos()}catch(e){}return x}})();
// player YouTube (API ufficiale gratuita) o anteprima di Drive
function vaYTapi(){return new Promise(r=>{if(window.YT&&YT.Player)return r();const prev=window.onYouTubeIframeAPIReady;window.onYouTubeIframeAPIReady=()=>{prev&&prev();r()};if(!document.getElementById("ytapi")){const s=document.createElement("script");s.id="ytapi";s.src="https://www.youtube.com/iframe_api";document.head.appendChild(s)}})}
async function vaMonta(v){if(document.querySelector("#app #vaStage[data-host]"))vaPos();const el=document.getElementById("vaPl");if(!el||el.dataset.v===v.id+"|"+v.url)return;const s=vaSorg(v.url);if(!s){el.innerHTML=`<div class="va-err">Link non valido</div>`;return}
  vaStop();el.dataset.v=v.id+"|"+v.url;
  if(s.k==="dr"){el.innerHTML=`<iframe src="https://drive.google.com/file/d/${s.id}/preview" allow="autoplay; fullscreen" allowfullscreen title="Video"></iframe>`;VA.yt=null;vaDis();return}
  el.innerHTML=`<div id="vaYT"></div>`;await vaYTapi();if(!document.getElementById("vaYT"))return;VA.ytOk=false;
  VA.yt=new YT.Player("vaYT",{videoId:s.id,playerVars:{playsinline:1,rel:0,modestbranding:1},events:{onReady:()=>{VA.ytOk=true;if(VA._dopo){const f=VA._dopo;VA._dopo=null;f()}}}});vaDis()}
function vaOra(){try{return VA.yt&&VA.yt.getCurrentTime?VA.yt.getCurrentTime():null}catch(e){return null}}
function vaVai(t,fine,ferma){const f=()=>{try{VA.yt.seekTo(Math.max(0,t),true);if(ferma)VA.yt.pauseVideo();else VA.yt.playVideo()}catch(e){}clearInterval(VA._fine);if(fine&&!ferma)VA._fine=setInterval(()=>{const o=vaOra();if(o!=null&&o>=fine){try{VA.yt.pauseVideo()}catch(e){}clearInterval(VA._fine)}},300)};
  if(VA.yt&&VA.yt.seekTo)f();else VA._dopo=f}
function vaPlay(id){const c=(S.clip||[]).find(x=>x.id===id);if(!c)return;VA.cur=id;const v=(S.video||[]).find(x=>x.id===c.video);
  document.querySelectorAll(".va-clip").forEach(e=>e.classList.toggle("on",e.querySelector(`[onclick="vaPlay('${id}')"]`)!=null));
  VA.str=c.dis&&c.dis.length?c.dis.slice():[];vaDis();
  const st=document.getElementById("vaStage");st&&st.scrollIntoView({block:"start"});
  if(v&&vaSorg(v.url).k==="dr"){toast(`Vai al minuto ${vaMin(vaM(c))}`);return}
  if(VA.str.length){vaVai(c.t,0,true);toastAz("Fermo immagine con disegno","Continua",()=>{VA.str=[];vaDis();vaVai(c.t,c.fine)})}else vaVai(Math.max(0,c.t),c.fine)}

// segna un momento: clip da 8 secondi prima a 4 dopo, poi giocatori e nota
function vaSegna(tag){const v=(S.video||[]).find(x=>x.id===VA.vid);if(!v)return;const s=vaSorg(v.url);const o=vaOra();
  if(s&&s.k==="dr"||o==null){vaClipEdit(null,{tag,t:null});return}
  const t=Math.max(0,o-8),fine=o+4,id=uid();save("clip",id,{video:v.id,m:Math.round(o),t:Math.round(t),fine:Math.round(fine),tag,pids:[],nota:"",creato:new Date().toISOString()});
  toastAz(`${tag} al minuto ${vaMin(o)}`,"Chi era?",()=>vaClipEdit(id))}
function vaClipEdit(id,nuova){const c=id?(S.clip||[]).find(x=>x.id===id):{...nuova,pids:[],nota:""};if(!c)return;const P=sortedPlayers();VA._sel=new Set(c.pids||[]);
  openSheet(`<h2>${vaE(c.tag)}</h2>
   <label class="fld"><span>Minuto del video</span><input id="vaMin" inputmode="numeric" placeholder="12:30" value="${c.t!=null?vaMin(vaM(c)):""}"></label>
   <p class="va-lab">Giocatori coinvolti (vedranno la clip nella loro area)</p>
   <div class="va-chips">${P.map(p=>`<button class="${VA._sel.has(p.id)?"on":""}" onclick="vaSel(this,'${p.id}')">${p.numero?`<i>${vaE(p.numero)}</i>`:""}${vaE(fullName(p))}</button>`).join("")||`<span class="muted small">Nessun giocatore in rosa</span>`}</div>
   <label class="fld"><span>Commento del mister</span><textarea id="vaNota" rows="3" placeholder="Es. Accorcia prima sul portatore di palla">${vaE(c.nota||"")}</textarea></label>
   <div class="actions">${id?`<button class="btn rosso" onclick="vaClipDel('${id}')">Elimina</button>`:`<button class="btn" onclick="closeSheet()">Annulla</button>`}<button class="btn pri" onclick="vaClipSalva('${id||""}','${vaE(c.tag)}')">Salva</button></div>`)}
function vaSel(b,id){VA._sel.has(id)?VA._sel.delete(id):VA._sel.add(id);b.classList.toggle("on")}
async function vaClipSalva(id,tag){const t=vaSec($("#vaMin").value);if(t==null){toast("Scrivi il minuto, per esempio 12:30");return}
  const old=id?(S.clip||[]).find(x=>x.id===id):null;const nid=id||uid();const d=old?{...old}:{video:VA.vid,tag,creato:new Date().toISOString()};
  if(!old||vaM(old)!==t){d.m=t;if(d.dis&&d.dis.length){d.t=t;d.fine=t+6}else{d.t=Math.max(0,t-8);d.fine=t+4}}
  d.pids=[...VA._sel];d.nota=$("#vaNota").value.trim();delete d.id;if(await save("clip",nid,d)){closeSheet();render()}}
async function vaClipDel(id){if(!(await sConfermaV("Eliminare questo momento?")))return;await remove("clip",id);(S.pres||[]).filter(p=>(p.items||[]).includes(id)).forEach(p=>save("pres",p.id,{...p,items:p.items.filter(x=>x!==id)}));closeSheet();render()}
async function vaElimina(id){if(!(await sConfermaV("Eliminare il video e tutti i suoi momenti? Il video su YouTube o Drive resta dov'è.")))return;for(const c of vaClipDi(id))await remove("clip",c.id);await remove("video",id);vaChiudi()}
function sConfermaV(t){return window.sConferma?sConferma(t,{ok:"Elimina",rosso:true}):Promise.resolve(confirm(t))}

// disegni sul fermo immagine (frecce, cerchi, tratti) sopra il video in pausa
function vaDisegna(){const v=(S.video||[]).find(x=>x.id===VA.vid);const o=vaOra();try{VA.yt&&VA.yt.pauseVideo()}catch(e){}VA._t=o;VA.tool="freccia";VA.str=[];render();setTimeout(vaCanvas,50)}
function vaCanvas(){const cv=document.getElementById("vaCv");if(!cv||cv.dataset.b)return;cv.dataset.b=1;let d=null;
  const pt=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
  cv.addEventListener("pointerdown",e=>{if(!VA.tool)return;e.preventDefault();cv.setPointerCapture(e.pointerId);d={k:VA.tool,c:VA.col,p:[pt(e)]};VA.str.push(d);vaDis()});
  cv.addEventListener("pointermove",e=>{if(!d)return;const p=pt(e);if(d.k==="mano")d.p.push(p);else d.p[1]=p;vaDis()});
  const fine=()=>{if(d&&d.p.length<2)VA.str.pop();d=null;vaDis()};cv.addEventListener("pointerup",fine);cv.addEventListener("pointercancel",fine)}
function vaDis(){const cv=document.getElementById("vaCv");if(!cv)return;const r=cv.getBoundingClientRect(),k=window.devicePixelRatio||1;cv.width=r.width*k;cv.height=r.height*k;const x=cv.getContext("2d");x.scale(k,k);x.clearRect(0,0,r.width,r.height);
  const W=r.width,H=r.height,lw=Math.max(3,W/160);x.lineCap="round";x.lineJoin="round";
  VA.str.forEach(s=>{x.strokeStyle=s.c;x.fillStyle=s.c;x.lineWidth=lw;x.shadowColor="rgba(0,0,0,.45)";x.shadowBlur=4;const P=s.p.map(([a,b])=>[a*W,b*H]);if(P.length<2)return;
    if(s.k==="mano"){x.beginPath();x.moveTo(...P[0]);P.slice(1).forEach(p=>x.lineTo(...p));x.stroke()}
    else if(s.k==="cerchio"){const [a,b]=P;x.beginPath();x.ellipse((a[0]+b[0])/2,(a[1]+b[1])/2,Math.abs(b[0]-a[0])/2||1,Math.abs(b[1]-a[1])/2||1,0,0,7);x.stroke()}
    else{const [a,b]=P,an=Math.atan2(b[1]-a[1],b[0]-a[0]),h=lw*4;x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke();x.beginPath();x.moveTo(b[0],b[1]);x.lineTo(b[0]-h*Math.cos(an-.45),b[1]-h*Math.sin(an-.45));x.lineTo(b[0]-h*Math.cos(an+.45),b[1]-h*Math.sin(an+.45));x.closePath();x.fill()}});
  if(VA.tool)vaCanvas()}
async function vaDisSalva(){if(!VA.str.length){toast("Disegna almeno una freccia o un cerchio");return}const v=(S.video||[]).find(x=>x.id===VA.vid);let t=VA._t;
  if(t==null){const m=window.sDomanda?await sDomanda("Minuto del fermo immagine (es. 12:30)",""):null;t=vaSec(m);if(t==null){toast("Scrivi il minuto, per esempio 12:30");return}}
  const id=uid();if(await save("clip",id,{video:v.id,m:Math.round(t),t:Math.round(t),fine:Math.round(t)+6,tag:"Fermo immagine",pids:[],nota:"",dis:VA.str.slice(),creato:new Date().toISOString()})){VA.tool=null;render();setTimeout(()=>vaClipEdit(id),100)}}

// ---------- presentazioni ----------
function vaPresNuova(){openSheet(`<h2>Nuova presentazione</h2><label class="fld"><span>Titolo</span><input id="vaPT" placeholder="Es. Pressing alto – cosa migliorare"></label>
  <label class="va-sw"><input type="checkbox" id="vaPS" checked><span>Visibile a giocatori e genitori della squadra</span></label>
  <div class="actions"><button class="btn" onclick="closeSheet()">Annulla</button><button class="btn pri" onclick="vaPresCrea()">Crea</button></div>`)}
async function vaPresCrea(){const t=$("#vaPT").value.trim();if(!t){toast("Scrivi un titolo");return}const id=uid();if(await save("pres",id,{titolo:t,items:[],squadra:$("#vaPS").checked,data:todayISO()})){closeSheet();VA.pres=id;VA.pi=0;render()}}
function vaPresApri(id){VA.pres=id;VA.pi=0;VA._pp=null;render();window.scrollTo(0,0)}
function vaPresVista(){const p=(S.pres||[]).find(x=>x.id===VA.pres);if(!p){VA.pres=null;return vVideo()}const puo=vaPuo();
  const I=(p.items||[]).map(id=>(S.clip||[]).find(c=>c.id===id)).filter(Boolean);const i=Math.min(VA.pi,Math.max(0,I.length-1));const c=I[i];
  const v=c&&(S.video||[]).find(x=>x.id===c.video);if(v&&VA._pp!==p.id+"|"+c.id){VA._pp=p.id+"|"+c.id;setTimeout(()=>{vaMonta(v);setTimeout(()=>vaPlay(c.id),400)},0)}else if(v)setTimeout(()=>vaMonta(v),0);
  const tutte=(S.clip||[]).filter(x=>!(p.items||[]).includes(x.id)).sort((a,b)=>(a.video+a.t)<(b.video+b.t)?-1:1);
  return `<div class="va-top"><button class="va-back" onclick="vaStop();VA.pres=null;render()" aria-label="Indietro">‹</button><div class="va-tt"><b>${vaE(p.titolo)}</b><small>${I.length} clip${p.squadra?" · visibile alla squadra":" · solo staff"}</small></div>${puo?`<button class="va-ib" onclick="vaPresDel('${p.id}')" aria-label="Elimina presentazione">${vaIc("del",18)}</button>`:""}</div>
   ${c?`<div class="va-stage" id="vaStage" data-host="1"></div>
   <div class="va-step"><button class="va-ar" ${i?"":"disabled"} onclick="VA.pi=${i-1};render()" aria-label="Clip precedente">‹</button><div><b>${i+1} di ${I.length} · ${vaE(c.tag)}</b><small>${vaE([vaNomi(c.pids),c.nota].filter(Boolean).join(" · "))}</small></div><button class="va-ar" ${i<I.length-1?"":"disabled"} onclick="VA.pi=${i+1};render()" aria-label="Clip successiva">›</button></div>`
     :`<div class="va-vuoto"><b>Presentazione vuota</b><span>${puo?"Aggiungi qui sotto i momenti segnati nei video.":"Il mister non ha ancora aggiunto clip."}</span></div>`}
   ${I.length?`<h3 class="va-h">In fila</h3><div class="va-list">${I.map((x,j)=>`<div class="va-clip${j===i?" on":""}"><button class="va-pb" onclick="VA.pi=${j};render()">${j+1}</button><button class="va-ctx" onclick="VA.pi=${j};render()"><b>${vaE(x.tag)} <span class="va-min">${vaMin(vaM(x))}</span></b><small>${vaE(((S.video||[]).find(y=>y.id===x.video)||{}).titolo||"")}</small></button>${puo?`<button class="va-ib" onclick="vaPresTogli('${p.id}','${x.id}')" aria-label="Togli">${vaIc("del",17)}</button>`:""}</div>`).join("")}</div>`:""}
   ${puo&&tutte.length?`<h3 class="va-h">Aggiungi momenti</h3><div class="va-list">${tutte.slice(0,60).map(x=>`<div class="va-clip"><button class="va-pb add" onclick="vaPresAgg('${p.id}','${x.id}')" aria-label="Aggiungi">${vaIc("piu",16)}</button><div class="va-ctx"><b>${vaE(x.tag)} <span class="va-min">${vaMin(vaM(x))}</span></b><small>${vaE(((S.video||[]).find(y=>y.id===x.video)||{}).titolo||"")}${x.pids&&x.pids.length?" · "+vaE(vaNomi(x.pids)):""}</small></div></div>`).join("")}</div>`:""}`}
function vaPresAgg(pid,cid){const p=(S.pres||[]).find(x=>x.id===pid);if(p)save("pres",pid,{...p,items:[...(p.items||[]),cid]})}
function vaPresTogli(pid,cid){const p=(S.pres||[]).find(x=>x.id===pid);if(p)save("pres",pid,{...p,items:(p.items||[]).filter(x=>x!==cid)})}
async function vaPresDel(id){if(!(await sConfermaV("Eliminare la presentazione? Le clip restano nei video.")))return;await remove("pres",id);vaStop();VA.pres=null;render()}

// ---------- per giocatore e genitore (area giocatore, scheda Io → Video) ----------
function vaPerGiocatore(pid){const C=(S.clip||[]).filter(c=>(c.pids||[]).includes(pid)).sort((a,b)=>String(b.creato||"").localeCompare(String(a.creato||"")));
  const P=(S.pres||[]).filter(p=>p.squadra&&(p.items||[]).length);
  if(!C.length&&!P.length)return `<div class="gvuoto">Qui troverai le clip in cui il mister ti segna e le presentazioni per la squadra.</div>`;
  return (C.length?`<p class="gmesel">Le tue clip</p><div class="glist">${C.map(c=>{const v=(S.video||[]).find(x=>x.id===c.video);return `<button class="gev" onclick="vaGioPlay('${c.id}')"><span class="gt"><b>${vaMin(vaM(c))}</b></span><span class="gx"><b>${vaE(c.tag)}</b><small>${vaE([v&&v.titolo,c.nota].filter(Boolean).join(" · "))}</small></span><em class="ok">Guarda</em></button>`}).join("")}</div>`:"")
   +(P.length?`<p class="gmesel">Presentazioni del mister</p><div class="glist">${P.map(p=>`<button class="gev" onclick="vaGioPres('${p.id}')"><span class="gt">${vaIc("pres")}</span><span class="gx"><b>${vaE(p.titolo)}</b><small>${(p.items||[]).length} clip</small></span><em class="ok">Guarda</em></button>`).join("")}</div>`:"")}
function vaGioPlay(id){const c=(S.clip||[]).find(x=>x.id===id),v=c&&(S.video||[]).find(x=>x.id===c.video);if(!v)return;
  openSheet(`<h2>${vaE(c.tag)} · ${vaMin(vaM(c))}</h2><div class="va-stage" id="vaStage"><div id="vaPl" class="va-pl"></div><canvas id="vaCv" class="va-cv"></canvas></div>${c.nota?`<p class="va-com"><b>Il mister:</b> ${vaE(c.nota)}</p>`:""}<div class="actions"><button class="btn" onclick="vaStop();closeSheet()">Chiudi</button></div>`);
  setTimeout(()=>{vaMonta(v);setTimeout(()=>vaPlay(id),300)},50)}
function vaGioPres(id){VA.pres=id;VA.pi=0;const p=(S.pres||[]).find(x=>x.id===id);if(!p)return;const I=(p.items||[]).map(i=>(S.clip||[]).find(c=>c.id===i)).filter(Boolean);
  const sh=()=>{const c=I[VA.pi],v=c&&(S.video||[]).find(x=>x.id===c.video);openSheet(`<h2>${vaE(p.titolo)}</h2><div class="va-stage" id="vaStage"><div id="vaPl" class="va-pl"></div><canvas id="vaCv" class="va-cv"></canvas></div>
    <div class="va-step"><button class="va-ar" ${VA.pi?"":"disabled"} onclick="VA.pi--;vaGioPres._s()">‹</button><div><b>${VA.pi+1} di ${I.length} · ${vaE(c.tag)}</b><small>${vaE(c.nota||"")}</small></div><button class="va-ar" ${VA.pi<I.length-1?"":"disabled"} onclick="VA.pi++;vaGioPres._s()">›</button></div>
    <div class="actions"><button class="btn" onclick="vaStop();VA.pres=null;closeSheet()">Chiudi</button></div>`);setTimeout(()=>{vaMonta(v);setTimeout(()=>vaPlay(c.id),300)},50)};
  vaGioPres._s=()=>{vaStop();sh()};sh()}
