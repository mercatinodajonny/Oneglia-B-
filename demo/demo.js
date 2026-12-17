// DEMO DI GOLAZO — società di prova creata solo nel browser.
// Nessun dato viene letto o scritto sul database: tutto resta in questa pagina e sparisce quando la chiudi.
window.gzDemo=function(role){
  let seed=7;const R=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646};const pick=a=>a[Math.floor(R()*a.length)];
  const d=n=>{const x=new Date();x.setDate(x.getDate()+n);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")};
  const COG=["Rossi","Bianchi","Ferrari","Russo","Romano","Gallo","Costa","Fontana","Conti","Ricci","Bruno","Moretti","Greco","Marino","Esposito","Colombo","Rizzo","Lombardi","Barbieri","Galli","Martini","Leone","Longo","Gentile","Martinelli","Vitale","Serra","Coppola","De Luca","Mancini","Caruso","Ferri","Testa","Villa","Fabbri","Marchetti","Bellini","Bassi","Sala","Grasso","Orlando","Parodi","Pastorino","Ghersi","Revelli","Lanteri","Amoretti","Rebaudo"];
  const NOM=["Luca","Marco","Andrea","Matteo","Davide","Simone","Federico","Riccardo","Alessandro","Lorenzo","Gabriele","Tommaso","Pietro","Edoardo","Francesco","Leonardo","Mattia","Giorgio","Samuele","Nicolò","Filippo","Diego","Christian","Emanuele","Giacomo","Elia","Daniele","Stefano","Michele","Alessio","Enea","Kevin","Youssef","Omar","Ivan","Thomas"];
  const AVV=["Sanremese","Ventimiglia","Taggia","Imperia","Pontelungo","Albenga","Ospedaletti","Vadese","Sestrese","Celle Varazze","Bordighera","Pietra Ligure","Camporosso","Dianese","Golfo Dianese","Arma","Ceriale","Loanesi"];
  const CAT=[
    {id:"pa",nome:"Piccoli Amici",categoria:"Piccoli Amici",anni:[2019,2020],n:12,ruoli:false},
    {id:"pul",nome:"Pulcini",categoria:"Pulcini",anni:[2016,2017],n:16,ruoli:false},
    {id:"eso",nome:"Esordienti",categoria:"Esordienti",anni:[2014,2015],n:18},
    {id:"u14",nome:"Under 14",categoria:"Giovanissimi Under 14",anni:[2013],n:20},
    {id:"u15",nome:"Under 15",categoria:"Giovanissimi Under 15",anni:[2012],n:22},
    {id:"u17",nome:"Under 17",categoria:"Allievi Under 17",anni:[2010],n:22},
    {id:"jun",nome:"Juniores",categoria:"Juniores Under 19",anni:[2008,2009],n:22},
    {id:"pri",nome:"Prima squadra",categoria:"Prima squadra",anni:[1992,2007],n:25}];
  const MISTER=["Paolo Verdi","Carlo Bianco","Sergio Gandolfo","Fabio Allavena","Marco Pisano","Luigi Novaro","Roberto Ardoino","Davide Calvini"];
  const docs={},teams=[],staffAll=[];let pc=0;
  CAT.forEach((c,ci)=>{
    const P=[],usati=new Set();
    for(let i=0;i<c.n;i++){let nm;do{nm=[pick(COG),pick(NOM)]}while(usati.has(nm.join()));usati.add(nm.join());
      const ru=c.ruoli===false?"":(i<2+(c.n>20?1:0)?"POR":i<Math.round(c.n*.38)?"DIF":i<Math.round(c.n*.72)?"CEN":"ATT");
      const y=c.anni.length>1?c.anni[0]+Math.floor(R()*(c.anni[1]-c.anni[0]+1)):c.anni[0];
      const cr=R(),cert=cr<.07?null:cr<.15?-Math.ceil(R()*40):cr<.27?Math.ceil(R()*25):30+Math.floor(R()*300);
      P.push({id:"p"+(pc++),cognome:nm[0],nome:nm[1],ruolo:ru,numero:String(i+1),nascita:y+"-"+String(1+Math.floor(R()*12)).padStart(2,"0")+"-"+String(1+Math.floor(R()*28)).padStart(2,"0"),
        certScad:cert==null?"":d(cert),tessera:R()<.9?"FIGC"+(200000+pc*37):"",telefono:R()<.8?"3"+(3000000000+Math.floor(R()*99999999)):"",telGenitore:y>2007&&R()<.85?"3"+(4000000000+Math.floor(R()*99999999)):"",stato:R()<.05?"infortunato":"ok"})}
    const ids=P.map(p=>p.id),M=[],T=[],cassa=[],disp=[];
    // partite giocate (con risultato) e prossime
    for(let g=1;g<=8;g++){const back=(9-g)*7+2,gf=Math.floor(R()*4),gs=Math.floor(R()*3),conv=ids.filter(()=>R()<.8).slice(0,18),mar={},ass={},min={};
      let r=gf;while(r>0){const k=pick(conv.length?conv:ids);mar[k]=(mar[k]||0)+1;if(R()<.6){const a=pick(conv.length?conv:ids);if(a!==k)ass[a]=(ass[a]||0)+1}r--}
      conv.slice(0,11).forEach(k=>min[k]=60+Math.floor(R()*31));conv.slice(11,15).forEach(k=>min[k]=10+Math.floor(R()*30));
      M.push({id:c.id+"m"+g,avversario:pick(AVV),data:d(-back),ora:pick(["10:30","15:00","15:30","17:00"]),casa:g%2===0,luogo:g%2===0?"Campo comunale":"",competizione:"Campionato",giornata:"Giornata "+g,convocati:conv,golFatti:gf,golSubiti:gs,marcatori:mar,assist:ass,minuti:min,formazione:{slots:conv.slice(0,11)}})}
    [3,10,17].forEach((n,k)=>{const conv=k===0?ids.filter(()=>R()<.8).slice(0,18):[];M.push({id:c.id+"n"+k,avversario:pick(AVV),data:d(n),ora:pick(["10:30","15:00","15:30","17:00"]),casa:k%2===0,luogo:k%2===0?"Campo comunale":"",competizione:"Campionato",giornata:"Giornata "+(9+k),convocati:conv,convPubblici:k===0,ritrovoOra:k===0?"14:30":"",ritrovo:k===0?"Spogliatoi":""})
      if(k===0)conv.forEach(p=>{const v=R();if(v<.75)disp.push({id:"m_"+c.id+"n0__"+p,ev:"m_"+c.id+"n0",pid:p,v:v<.62?"si":"no"})})});
    for(let w=-3;w<=1;w++)[1,3].forEach(gd=>{const n=w*7+gd,id=c.id+"t"+(w+3)+gd,t={id,data:d(n),ora:ci<2?"17:00":ci<5?"17:30":"19:00",luogo:"Campo comunale",tipo:"Allenamento"};
      if(n<0)t.presenze=Object.fromEntries(ids.map(p=>{const v=R();return [p,v<.8?"P":v<.9?"G":"A"]}));else ids.forEach(p=>{const v=R();if(v<.5)disp.push({id:"t_"+id+"__"+p,ev:"t_"+id,pid:p,v:v<.42?"si":"no"})});T.push(t)});
    const quota=ci<2?30:ci<7?45:0;
    if(quota)P.forEach((p,i)=>{["settembre","ottobre","novembre","dicembre"].forEach((ms,k)=>{const pag=k<2?R()<.95:k===2?R()<.75:R()<.45;cassa.push({id:c.id+"q"+i+k,tipo:"quota",pid:p.id,importo:quota,desc:"Quota "+ms,data:d(-90+k*30),scad:d(-80+k*30),pagato:pag})})});
    cassa.push({id:c.id+"e1",tipo:"entrata",importo:200+Math.floor(R()*600),desc:pick(["Sponsor bar","Sponsor pizzeria","Contributo comune","Torneo"]),data:d(-20),pagato:true});
    docs[c.id]={players:P,matches:M,trainings:T,cassa,disp,infortuni:P.filter(p=>p.stato==="infortunato").map((p,k)=>({id:c.id+"i"+k,pid:p.id,tipo:"Muscolare",zona:pick(["Coscia","Caviglia","Ginocchio"]),inizio:d(-6),rientro:d(10)}))};
    teams.push({id:c.id,nome:c.nome,categoria:c.categoria});
    const [mn,mc]=MISTER[ci].split(" ");staffAll.push({id:"s"+ci,cognome:mc,nome:mn,ruolo:"Allenatore",squadra:c.nome,telefono:"3"+(3300000000+ci*1234567)});
  });
  const main="u15",D=docs[main];
  S.players=D.players;S.matches=D.matches;S.trainings=D.trainings;S.cassa=D.cassa;S.disp=D.disp;S.infortuni=D.infortuni;
  S.staff=staffAll.concat([{id:"sd1",cognome:"Neri",nome:"Gianni",ruolo:"Direttore sportivo"},{id:"sd2",cognome:"Rebaudo",nome:"Anna",ruolo:"Segreteria"}]);
  S.news=[];S.info={};S.loaded={};COLS.forEach(c=>S.loaded[c]=true);
  S.offline=false;S.demo=true;S.club="demo";S.clubName="ASD Riviera Calcio (demo)";S.fcore=true;
  S.teams=teams;S.team=main;
  const PS=["societa.gestire","utenti.gestire","rosa.leggere","rosa.modificare","allenamenti.gestire","presenze.gestire","partite.gestire","convocazioni.gestire","formazioni.gestire","risultati.inserire","statistiche.leggere","comunicazioni.inviare","cassa.leggere","cassa.gestire","documenti.gestire","salute.leggere","salute.scrivere","registro.leggere"];
  const PM=["rosa.leggere","allenamenti.gestire","presenze.gestire","partite.gestire","convocazioni.gestire","formazioni.gestire","risultati.inserire","statistiche.leggere","comunicazioni.inviare","salute.disponibilita"];
  if(role==="mister"){S.access=[{club_id:"demo",club:S.clubName,team_id:main,team:"Under 15",ruolo:"allenatore",perms:PM,nome:"Marco Pisano"}];S.teams=[teams.find(t=>t.id===main)];S.member={email:"demo@golazo",ruolo:"allenatore",nome:"Marco Pisano"};S.role="allenatore";S.perms=new Set(PM);S.isManager=false;S.canWrite=true;S.mode="gest";S.clubDocs=null;S.cassa=[]}
  else{S.access=[{club_id:"demo",club:S.clubName,team_id:null,team:null,ruolo:"presidente",perms:PS,nome:"Presidente demo"}];S.member={email:"demo@golazo",ruolo:"presidente",nome:"Presidente"};S.role="presidente";S.perms=new Set(PS);S.isManager=true;S.canWrite=true;S.mode="gest";
    S.clubTeams=teams.map(t=>({...t}));S.clubMembers=MISTER.map((m,i)=>({id:"mm"+i,email:"allenatore"+(i+1)+"@esempio.it",nome:m,ruolo:"allenatore",club_id:"demo",team_id:teams[i].id,stato:i===6?"in_attesa":"attivo"}));S.members=S.clubMembers;S.clubDocs=docs}
  if(typeof gzRuolo==="function")gzRuolo();
};
