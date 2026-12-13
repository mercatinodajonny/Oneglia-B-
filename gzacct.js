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
function gzAmbLabel(x){if(x.k==="arb")return ["Arbitro","Le tue gare"];if(x.k==="bor")return ["Bordocampo","Risultati dal campo"];const a=(PUB.acc||[])[x.i]||{};
  return [(GZ_RUOLO[a.ruolo]||a.ruolo||"")+(a.ruolo==="genitore"&&a.nome?" di "+a.nome:""),a.team||a.club||""]}
function gzAttuale(){if(document.body.classList.contains("soc-on")||(!gzInPub()&&S.accKey))return S.accKey||null;if(gzInPub()&&PUB.vista==="account"&&!PUB.scegli)return S.accKey||null;if(gzInPub()&&PUB.vista==="arbitro")return "arb";if(gzInPub()&&PUB.vista==="bordo")return "bor";return null}
function gzVai(x){window.gzMenuChiudi&&gzMenuChiudi();if(x.k==="soc"){const a=PUB.acc[x.i];if(a&&!GIOC_RUOLI.includes(a.ruolo))return entraCome(x.i)}gzApriPub();ambEntra(x)}
function gzEntraArea(){const A=ambientiDi();if(!A.length){gzApriPub();PUB.vista="account";PUB.scegli=true;return pubRender()}let last=null;try{last=localStorage.getItem("og_acc")}catch(e){}gzVai(A.find(x=>x.key===last)||A[0])}
async function gzAcctApri(btn){
  if(!gzLoggato()){gzApriPub();PUB.chiSel=false;return pubGo("entra")}
  if(!PUB.acc&&SB){btn.disabled=true;try{const r=await SB.rpc("my_access");PUB.acc=r.data||[]}catch(e){PUB.acc=[]}btn.disabled=false}
  if((PUB.mr===undefined||PUB.mr===null)&&SB){try{const r=await SB.from("ruoli_richiesti").select("id,ruolo,stato").eq("user_id",(await accUserId())||"");PUB.mr=r.data||[]}catch(e){PUB.mr=[]}}
  const A=ambientiDi(),cur=gzAttuale(),gen=A.filter(x=>x.k==="gio"&&((PUB.acc||[])[x.i]||{}).ruolo==="genitore"),altri=A.filter(x=>!gen.includes(x)),G=[];
  if(gzInPub()&&!(PUB.vista==="account"&&!PUB.scegli)&&A.length)G.push({voci:[{l:"Entra nella tua area",cls:"verde",fn:gzEntraArea}]});
  if(A.length>1&&altri.length)G.push({label:"Cambia ruolo",voci:altri.map(x=>{const [l,sub]=gzAmbLabel(x);return {l,sub,sel:cur===x.key,fn:()=>gzVai(x)}})});
  if(gen.length>1)G.push({label:"Cambia figlio",voci:gen.map(x=>{const a=PUB.acc[x.i]||{};return {l:a.nome||"Figlio",sub:a.team||a.club||"",sel:cur===x.key,fn:()=>gzVai(x)}})});
  else if(gen.length===1&&A.length>1)G[G.length-1].voci.push(...gen.map(x=>{const [l,sub]=gzAmbLabel(x);return {l,sub,sel:cur===x.key,fn:()=>gzVai(x)}}));
  G.push({voci:[{l:"Impostazioni account",sub:"Nome, foto, email e password",fn:()=>{gzApriPub();PUB.delStep=0;pubGo("impostazioni")}},{l:"Aggiungi un ruolo",sub:"Arbitro, bordocampo, un'altra squadra",fn:()=>{gzApriPub();PUB.chiSel=false;pubGo("entra")}},
    {l:"Esci dall'account",cls:"rosso",fn:gzEsciConferma}]});
  gzMenu(btn,{titolo:"Il tuo account",cls:"gzacc",destra:true,larg:290,chiudiTesto:"Chiudi",testa:`<div class="gzm-acc">${gzAvHTML(44)}<span><b>${esc(gzNome())}</b><small>${esc(gzEmail())}</small></span></div>`,gruppi:G})}
// tasto indietro del telefono nella prima schermata di un'area: chiede conferma prima di uscire
let GZ_USC=0;function gzPremiAncora(){const n=Date.now();if(n-GZ_USC<2500)return true;GZ_USC=n;toast("Premi di nuovo indietro per uscire");return false}
async function gzEsciConferma(){if(await sConferma("Vuoi uscire dal tuo account?",{ok:"Esci",no:"Resta",rosso:true}))logout()}
