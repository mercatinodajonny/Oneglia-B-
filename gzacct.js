/* Golazo · un solo tasto account (avatar in alto a destra) uguale in tutte le aree.
   Apre "Il tuo account": nome ed email, Entra nella tua area, Cambia ruolo, Cambia figlio, Impostazioni, Esci. */
"use strict";
const GZ_RUOLO={proprietario:"Società",presidente:"Società",amministratore:"Società",segretario:"Società",tesoriere:"Società",direttore_sportivo:"Società",resp_giovanile:"Società",allenatore:"Mister",vice_allenatore:"Mister",preparatore_atletico:"Staff",preparatore_portieri:"Staff",dirigente:"Dirigente",medico:"Staff",giocatore:"Giocatore",genitore:"Genitore"};
const GZ_PERSONA='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>';
function gzLoggato(){return !!((typeof S!=="undefined"&&S.session)||(typeof PUB!=="undefined"&&PUB.loggato))}
function gzEmail(){return (typeof PUB!=="undefined"&&PUB.email)||(S.session&&S.session.user&&S.session.user.email)||(S.member&&S.member.email)||""}
function gzNome(){try{const n=accNome("");if(n&&n!=="Il tuo account")return n}catch(e){}return (S.member&&S.member.nome)||gzEmail().split("@")[0]||"Il tuo account"}
function gzAvHTML(sz){let f=null;try{f=accFotoSrc()}catch(e){}if(f)return `<img class="gzavi" src="${f}" alt="" style="width:${sz}px;height:${sz}px">`;
  const ini=gzNome().split(/[\s.@_]+/).filter(Boolean).slice(0,2).map(w=>w[0]).join("").toUpperCase()||"?";return `<span class="gzavi ini" style="width:${sz}px;height:${sz}px;font-size:${Math.round(sz*.4)}px">${esc(ini)}</span>`}
function gzAvatarBtn(cls){return gzLoggato()?`<button type="button" class="gzav ${cls||""}" onclick="gzAcctApri(this)" aria-label="Il tuo account" aria-haspopup="menu">${gzAvHTML(36)}</button>`
  :`<button type="button" class="gzav anon ${cls||""}" onclick="gzAcctApri(this)" aria-label="Accedi" aria-haspopup="menu">${GZ_PERSONA}</button>`}
function gzInPub(){const p=document.querySelector("#pub");return !!(p&&p.classList.contains("on"))}
function gzApriPub(){document.body.classList.remove("soc-on");if(!gzInPub())toGolazo()}
const GZ_RN={proprietario:"Proprietario",presidente:"Presidente",amministratore:"Amministratore",segretario:"Amministrazione",tesoriere:"Tesoriere",direttore_sportivo:"Direttore sportivo",resp_giovanile:"Resp. settore giovanile",allenatore:"Mister",vice_allenatore:"Vice allenatore",preparatore_atletico:"Preparatore atletico",preparatore_portieri:"Preparatore dei portieri",dirigente:"Dirigente",medico:"Medico",giocatore:"Giocatore",genitore:"Genitore"};
const GZ_IC={soc:'<path d="M12 2.8 19.5 5.6v5.6c0 4.7-3.2 8.3-7.5 10-4.3-1.7-7.5-5.3-7.5-10V5.6z"/><path d="M8.6 11.8l2.4 2.4 4.4-4.6"/>',mis:'<rect x="5" y="4.5" width="14" height="16.5" rx="3"/><circle cx="9.5" cy="11" r="1.3"/><path d="M14 10l2.5 2.5M16.5 10 14 12.5M9 17h6"/>',gio:'<path d="M8.5 3.5 4 6l1.6 4.2L8 9v11h8V9l2.4 1.2L20 6l-4.5-2.5c-.6 1.7-2 2.6-3.5 2.6S9.1 5.2 8.5 3.5z"/>',gen:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.7-3.3 3-5.2 6-5.2s5.3 1.9 6 5.2"/><circle cx="17" cy="10" r="2.3"/><path d="M15.6 15.2c2.6.1 4.6 1.8 5.4 4.8"/>',arb:'<path d="M3 12a5 5 0 0 0 5 5h4l7-5-7-5H8a5 5 0 0 0-5 5z"/><circle cx="8" cy="12" r="1.6"/>',bor:'<circle cx="12" cy="12" r="2"/><path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8"/>',add:'<path d="M12 5v14M5 12h14"/>',set:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'};
const gzIco=k=>`<span class="gza-i" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${GZ_IC[k]||GZ_IC.soc}</svg></span>`;
const GZ_QUI='<span class="gza-qui"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Sei qui</span>',GZ_CH='<span class="gza-ch" aria-hidden="true">›</span>';
// nome chiaro di ogni area: "Area società · Oneglia Calcio · Presidente"
function gzArea(x){if(x.k==="arb")return {ic:"arb",l:"Area arbitro",sub:"Le tue partite da arbitrare"};if(x.k==="bor")return {ic:"bor",l:"Bordocampo",sub:"Scrivi i risultati dal campo"};
  const a=(PUB.acc||[])[x.i]||{},r=a.ruolo||"",rn=GZ_RN[r]||r;
  if(x.k==="mis"&&x.virt)return {ic:"mis",l:"Area mister",sub:[a.club,"tutte le squadre"].filter(Boolean).join(" · ")};
  if(r==="genitore")return {ic:"gen",l:"Area genitore"+(a.nome?" di "+a.nome.split(" ")[0]:""),sub:[a.team,a.club].filter(Boolean).join(" · ")};
  if(r==="giocatore")return {ic:"gio",l:"Area giocatore",sub:[a.team,a.club].filter(Boolean).join(" · ")};
  if(!a.team_id)return {ic:"soc",l:"Area società",sub:[a.club,rn].filter(Boolean).join(" · ")};
  return {ic:"mis",l:r==="allenatore"||r==="vice_allenatore"?"Area mister":"Area "+rn.toLowerCase(),sub:[a.team,a.club].filter(Boolean).join(" · ")}}
function gzAttuale(){const pub=gzInPub();let last=null;try{last=localStorage.getItem("og_acc")}catch(e){}
  if(!pub)return S.misVirt&&S.accKey?S.accKey+"|mis":(S.accKey||last);if(PUB.vista==="arbitro")return "arb";if(PUB.vista==="bordo")return "bor";return null}
function gzVai(x){window.gzMenuChiudi&&gzMenuChiudi();const acc=PUB.acc;if(x.k==="soc"||x.k==="mis"){const a=acc&&acc[x.i];if(a&&!GIOC_RUOLI.includes(a.ruolo)){try{if(x.virt)localStorage.setItem("og_mis","1");else localStorage.removeItem("og_mis")}catch(e){}toast("Apro "+gzArea(x).l.toLowerCase()+"…");return entraCome(x.i)}}
  gzApriPub();PUB.acc=acc;ambEntra(x)}
function gzEntraArea(){const acc=PUB.acc,A=ambientiDi();if(!A.length){gzApriPub();PUB.acc=acc;PUB.vista="account";PUB.scegli=true;return pubRender()}let last=null;try{last=localStorage.getItem("og_acc")}catch(e){}gzVai(A.find(x=>x.key===last)||A[0])}
async function gzAcctApri(btn){
  if(btn&&btn.getAttribute("aria-expanded")==="true"){window.gzMenuChiudi&&gzMenuChiudi();return}
  if(!gzLoggato()){gzApriPub();PUB.chiSel=false;return pubGo("entra")}
  if(btn&&btn.disabled)return;btn&&(btn.disabled=true);
  try{if(!PUB.acc&&SB){try{const r=await SB.rpc("my_access");PUB.acc=r.data||[]}catch(e){PUB.acc=[]}}
    if((PUB.mr===undefined||PUB.mr===null)&&SB){try{const r=await SB.from("ruoli_richiesti").select("id,ruolo,stato").eq("user_id",(await accUserId())||"");PUB.mr=r.data||[]}catch(e){PUB.mr=[]}}}finally{btn&&(btn.disabled=false)}
  const A=ambientiDi(),cur=gzAttuale(),att=A.find(x=>x.key===cur),gen=A.filter(x=>x!==att&&x.k==="gio"&&((PUB.acc||[])[x.i]||{}).ruolo==="genitore"),altri=A.filter(x=>x!==att&&!gen.includes(x)),G=[];
  const riga=(x,extra)=>{const z=gzArea(x);return {ico:gzIco(z.ic),l:z.l,sub:z.sub,dopo:GZ_CH,fn:()=>gzVai(x),...extra}};
  if(att){const z=gzArea(att);G.push({voci:[{ico:gzIco(z.ic),l:z.l,sub:z.sub,cls:"attuale",dopo:GZ_QUI,fn:()=>{if(gzInPub())gzVai(att)}}]})}
  else if(A.length){let last=null;try{last=localStorage.getItem("og_acc")}catch(e){}const x=A.find(y=>y.key===last)||A[0],z=gzArea(x);G.push({voci:[{ico:gzIco(z.ic),l:"Vai alla mia area",sub:z.l+(z.sub?" · "+z.sub:""),cls:"vaipill",dopo:GZ_CH,fn:()=>gzVai(x)}]});const k=altri.indexOf(x);if(k>=0)altri.splice(k,1)}
  if(altri.length)G.push({label:"Passa a un'altra area",voci:altri.map(x=>riga(x))});
  if(gen.length)G.push({label:gen.length>1?"Passa a un altro figlio":"Area genitore",voci:gen.map(x=>riga(x))});
  // mister: impostazioni e registri della squadra, fuori dalla barra
  try{if(!gzInPub()&&S.mode!=="gioc"&&!(window.socAttiva&&socAttiva())&&S.session){const V=[];
    if(cw("matches"))V.push({ico:gzIco("set"),l:"Impostazioni squadra",sub:"Staff, classifica, sponsor, regole cartellini",dopo:GZ_CH,fn:()=>{S.adminTab="home";go("admin")}});
    if(cw("matches"))V.push({ico:gzIco("set"),l:"Disponibilità",sub:"Infortuni, squalifiche e certificati",dopo:GZ_CH,fn:()=>{S.adminTab="disp";go("admin")}});
    else V.push({ico:gzIco("set"),l:"Certificati medici",sub:"Scadenze",dopo:GZ_CH,fn:()=>go("certificati")});
    if(typeof canInf==="function"&&canInf())V.push({ico:gzIco("set"),l:"Infortuni",sub:"Chi è in recupero e quando rientra",dopo:GZ_CH,fn:()=>{S.staffTab="inf";go("staff")}});
    V.push({ico:gzIco("set"),l:"Staff tecnico",sub:"Allenatori e dirigenti",dopo:GZ_CH,fn:()=>{S.staffTab="staff";go("staff")}});
    G.push({label:"La squadra",voci:V})}}catch(e){}
  G.push({sep:true,voci:[{ico:gzIco("add"),l:"Aggiungi un'altra area",sub:"Arbitro, bordocampo o un'altra squadra",cls:"grigio",dopo:GZ_CH,fn:()=>{gzApriPub();PUB.chiSel=false;pubGo("entra")}},
    {ico:gzIco("set"),l:"Il mio profilo e la password",sub:"Nome, foto, email e password",cls:"grigio",dopo:GZ_CH,fn:()=>{gzApriPub();PUB.delStep=0;pubGo("impostazioni")}},
    {l:"Esci dall'account",cls:"rosso",dopo:"",fn:gzEsciConferma}]});
  gzMenu(btn,{titolo:"Il mio profilo",cls:"gzacc",destra:true,larg:340,chiudiTesto:"Chiudi",testa:`<div class="gzm-acc">${gzAvHTML(48)}<span><b>${esc(gzNome())}</b><small>${esc(gzEmail())}</small></span></div>`,gruppi:G})}
// tasto indietro del telefono nella prima schermata di un'area: chiede conferma prima di uscire
let GZ_USC=0;function gzPremiAncora(){const n=Date.now();if(n-GZ_USC<2500)return true;GZ_USC=n;toast("Premi di nuovo indietro per uscire");return false}
async function gzEsciConferma(){if(await sConferma("Vuoi davvero uscire dal tuo account?",{ok:"Sì, esco",no:"No, resto",rosso:true}))logout()}

// "Cambia modalità": lo stesso blocco in ogni area (giocatore, genitore, mister, società)
async function gzModi(id){const box=document.getElementById(id);if(!box||typeof ambientiDi!=="function")return;
  try{if(!PUB.acc&&typeof SB!=="undefined"&&SB){const r=await SB.rpc("my_access");PUB.acc=r.data||[]}}catch(e){}
  const cur=gzAttuale(),me=(typeof S!=="undefined"&&S.member)||{},A=ambientiDi().filter(x=>{if(x.key===cur)return false;const a=(PUB.acc||[])[x.i]||{};if(!me.ruolo)return true;return !(a.ruolo===me.ruolo&&(a.team_id||null)==(me.team_id||null)&&(a.club_id==null||a.club_id===S.club))});
  window.GZ_AMB=A;if(!A.length||!document.getElementById(id)){box.innerHTML="";return}
  const ic='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7h11l-3-3M17 17H6l3 3"/></svg>',ch='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  box.innerHTML=`<p class="gzm-t">Cambia modalità</p><div class="gzm-l">${A.map((x,i)=>{const z=gzArea(x);return `<button class="gzm-r" onclick="gzVai(GZ_AMB[${i}])"><span class="gzm-i">${ic}</span><span class="gzm-x"><b>Passa a ${esc(z.l.toLowerCase())}</b><small>${esc(z.sub||"")}</small></span><span class="gzm-c">${ch}</span></button>`}).join("")}</div>`}
