window.TouchlineMarket=(function(){
'use strict';
const clubData={
 'Real Madrid':[98,185,'Protective'],'Barcelona':[96,145,'Financially focused'],'Bayern Munich':[95,165,'Protective'],'Manchester City':[94,180,'Market trader'],
 'Liverpool':[94,155,'Market trader'],'Arsenal':[92,145,'Protective'],'Paris Saint-Germain':[94,170,'Protective'],'Inter Milan':[89,105,'Financially focused'],
 'Chelsea':[89,150,'Market trader'],'Manchester United':[90,145,'Market trader'],'Atlético Madrid':[88,105,'Protective'],'Tottenham Hotspur':[85,115,'Market trader'],
 'Borussia Dortmund':[86,85,'Developer'],'Bayer Leverkusen':[85,85,'Developer'],'Aston Villa':[83,95,'Market trader'],'Roma':[82,70,'Financially focused'],
 'Porto':[80,55,'Developer'],'Sporting CP':[81,60,'Developer'],'Atalanta':[81,65,'Developer'],'Club Brugge':[76,38,'Developer']
};
const policies={
 'Protective':{premium:1.38,star:.22,description:'Protects key players and demands a premium.'},
 'Financially focused':{premium:1.10,star:.12,description:'More willing to sell when finances improve.'},
 'Market trader':{premium:1.23,star:.16,description:'Negotiates actively and values a profitable deal.'},
 'Developer':{premium:1.30,star:.19,description:'Develops talent and seeks a strong return on young players.'}
};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const round=n=>Math.round(n*10)/10;
const hash=x=>[...String(x)].reduce((a,c)=>(Math.imul(a,31)+c.charCodeAt(0))>>>0,17);
const rand=x=>(hash(x)%10000)/10000;
const roleWeight={'Star':1.17,'Important':1.08,'Rotation':1,'Prospect':.94};
const roles=Object.keys(roleWeight);
const valueEstimate=p=>round(Math.max(.2,15*Math.exp((p.ovr-78)/7.4)*(p.age<=23?1.2:p.age>=32?.45:p.age>=29?.75:1)));
function init(s,clubs,existing=false){
 if(s.market?.version===1)return;
 let oldBudget=s.budget??80;
 let m={version:1,week:existing?s.day:0,clubs:{},players:{},bids:[],news:[],scouted:{},cup:null};
 for(let c of clubs){
  let [prestige,budget,policy]=clubData[c.name]||[75,40,'Market trader'];
  let cash=c.name===s.club&&existing?Math.max(0,budget+oldBudget-80):budget;
  m.clubs[c.name]={heritage:prestige,prestige,budget:round(cash),policy,trophies:0,wins:0};
  for(let p of s.rosters[c.name]||[]){
   let seed=clubs.flatMap(x=>x.players).find(x=>x.id===p.id)?.marketSeed||p.marketSeed;
   let value=seed?.value>0?seed.value:valueEstimate(p);
   m.players[p.id]={value:round(value),initial:round(value),source:seed?.source||null,kind:seed?.kind||'Game estimate',
    wage:Math.round(5+value*1.6+Math.max(0,p.ovr-82)*2.5),
    years:round(1.7+rand(p.id+'contract')*3.2),form:6.7,apps:0,goals:0,assists:0,
    ambition:.35+rand(p.id+'ambition')*.65,loyalty:rand(p.id+'loyalty'),role:'Rotation',lastMove:-100};
  }
 }
 for(let c of clubs){
  let wages=(s.rosters[c.name]||[]).reduce((n,p)=>n+m.players[p.id].wage,0);
  m.clubs[c.name].wageLimit=Math.round(wages*1.18+80);
 }
 let seeded=clubs.slice().sort((a,b)=>m.clubs[b.name].prestige-m.clubs[a.name].prestige).map(c=>c.name);
 m.cup={remaining:seeded.slice(0,12),preliminary:seeded.slice(12),round:0,champion:null};
 s.market=m;s.budget=m.clubs[s.club].budget;
 addNews(s,'Transfer department ready. Published market values are starting estimates for this career.');
}
function addNews(s,text){s.market.news.unshift({week:s.market.week,text});s.market.news=s.market.news.slice(0,100)}
function owner(s,id){return Object.keys(s.rosters).find(c=>s.rosters[c].some(p=>p.id===id))}
function player(s,c,id){return s.rosters[c]?.find(p=>p.id===id)}
function payroll(s,c){return s.rosters[c].reduce((n,p)=>n+(s.market.players[p.id]?.wage||0),0)}
function windowOpen(s){let day=s.calendar?.day;return Number.isFinite(day)?day<42||(day>=168&&day<203):s.day<8||(s.day>=18&&s.day<24)}
function expectedRole(s,to,p){
 let same=s.rosters[to].filter(x=>x.role===p.role).sort((a,b)=>b.ovr-a.ovr);
 let better=same.filter(x=>x.ovr>=p.ovr+2).length;
 return better===0&&p.ovr>=84?'Star':better===0?'Important':p.age<=21&&better>=2?'Prospect':better>=2?'Rotation':'Important';
}
function demand(s,p){let x=s.market.players[p.id];return Math.max(3,Math.round(x.wage*(1.06+x.ambition*.12)))}
function quote(s,from,p,to){
 let m=s.market,x=m.players[p.id],seller=m.clubs[from],buyer=m.clubs[to],pol=policies[seller.policy];
 let sorted=s.rosters[from].slice().sort((a,b)=>b.ovr-a.ovr),rank=sorted.findIndex(q=>q.id===p.id);
 let importance=rank<3?1:rank<11?.55:.15;
 let contract=x.years<1.2?.65:x.years<2?.84:x.years>3?1.08:1;
 let rivalry=byCountry(from)===byCountry(to)?1.08:1;
 let protection=rank===0?.18:rank<3?.12:rank<11?.045:0;
 let price=round(Math.max(.3,x.value*(pol.premium+pol.star*importance+protection)*contract*rivalry));
 let min=round(price*(rank<3?.98:seller.policy==='Protective'?.95:seller.policy==='Financially focused'?.88:.92));
 let reason=seller.policy==='Protective'&&importance>.5?'Key player under contract. The club wants strong compensation.':
 seller.policy==='Developer'&&p.age<=23?'The club wants a premium for a developing player.':
 x.years<1.2?'Short contract reduces the asking price.':seller.policy==='Financially focused'?'The club will consider a financially attractive offer.':'The club values the player’s squad importance and contract.';
 return {ask:price,min,wage:demand(s,p),profile:seller.policy,reason,role:expectedRole(s,to,p)};
}
// Country is supplied at initialization through the fixed competition membership.
let countries={'Real Madrid':'Spain','Barcelona':'Spain','Atlético Madrid':'Spain','Bayern Munich':'Germany','Borussia Dortmund':'Germany','Bayer Leverkusen':'Germany','Manchester City':'England','Liverpool':'England','Arsenal':'England','Chelsea':'England','Manchester United':'England','Tottenham Hotspur':'England','Aston Villa':'England','Paris Saint-Germain':'France','Inter Milan':'Italy','Roma':'Italy','Atalanta':'Italy','Porto':'Portugal','Sporting CP':'Portugal','Club Brugge':'Belgium'};
function byCountry(c){return countries[c]||c}
function interest(s,p,from,to,wage,role){
 let x=s.market.players[p.id],dest=s.market.clubs[to],origin=s.market.clubs[from],wanted=expectedRole(s,to,p);
 let rw={'Star':4,'Important':2,'Rotation':-1,'Prospect':p.age<=21?1:-5};
 let shortfall=roleWeight[role]<roleWeight[wanted]-.06?-5:roleWeight[role]>roleWeight[wanted]+.08?-7:0;
 return 50+(dest.prestige-origin.prestige)*x.ambition*.70+(wage/demand(s,p)-1)*20+(rw[role]||0)+shortfall-x.loyalty*3;
}
function available(s,from,p){
 let squad=s.rosters[from],last=s.market.players[p.id].lastMove;
 return (last<0||s.market.week-last>=3)&&squad.length>14&&(p.role!=='GK'||squad.filter(q=>q.role==='GK').length>1);
}
function canAfford(s,to,p,fee,wage){
 let c=s.market.clubs[to];return s.rosters[to].length<32&&fee<=c.budget&&payroll(s,to)+wage<=c.wageLimit;
}
function active(s,id){return s.market.bids.filter(b=>b.player===id&&b.status==='Open'&&b.expires>s.market.week)}
function survey(s,from,p){
 let m=s.market,k=p.id+':'+m.week;if(!windowOpen(s)||m.scouted[k])return;
 m.scouted[k]=true;
 if(!available(s,from,p)||active(s,p.id).length)return;
 let options=Object.keys(m.clubs).filter(c=>c!==from&&c!==s.club).map(c=>{
  let q=quote(s,from,p,c),w=Math.round(q.wage*(1.02+rand(k+c+'w')*.20)),fee=round(q.ask*(.98+rand(k+c+'f')*.20));
  let role=q.role,score=interest(s,p,from,c,w,role);
  return {c,fee,wage:w,role,score,priority:score+rand(k+c)*8};
 }).filter(b=>canAfford(s,b.c,p,b.fee,b.wage)&&b.score>=43).sort((a,b)=>b.priority-a.priority);
 let count=rand(k+'count')<.35?0:rand(k+'count')<.80?1:2;
 for(let b of options.slice(0,count))m.bids.push({player:p.id,from,to:b.c,fee:b.fee,wage:b.wage,role:b.role,score:b.score,status:'Open',expires:m.week+2});
}
function complete(s,from,to,p,fee,wage,role){
 if(!player(s,from,p.id)||from===to||!available(s,from,p)||!canAfford(s,to,p,fee,wage))return {ok:false,text:'The deal is no longer affordable or the squad cannot release this player.'};
 let m=s.market,x=m.players[p.id];
 s.rosters[from].splice(s.rosters[from].findIndex(q=>q.id===p.id),1);s.rosters[to].push(p);
 m.clubs[to].budget=round(m.clubs[to].budget-fee);m.clubs[from].budget=round(m.clubs[from].budget+fee);
 x.wage=wage;x.years=4;x.role=role;x.lastMove=m.week;x.form=6.7;
 for(let b of active(s,p.id))b.status=b.to===to?'Accepted':'Closed';
 s.budget=m.clubs[s.club].budget;
 addNews(s,p.name+' joined '+to+' from '+from+' for €'+fee.toFixed(1)+'m.');
 return {ok:true,text:p.name+' signed for €'+fee.toFixed(1)+'m.'};
}
function negotiate(s,from,p,to,fee,wage,role,preview=false){
 if(!windowOpen(s))return {ok:false,text:'The transfer window is closed.'};
 if(!player(s,from,p.id)||!available(s,from,p))return {ok:false,text:'The selling club cannot release this player.'};
 if(!Number.isFinite(fee)||!Number.isFinite(wage)||fee<0||wage<0||!roles.includes(role))return {ok:false,text:'Enter a valid fee, wage and squad role.'};
 if(!canAfford(s,to,p,fee,wage))return {ok:false,text:'Offer exceeds the transfer or wage budget.'};
 let q=quote(s,from,p,to);
 let key=from+'|'+p.id+'|'+to,log=s.market.negotiations||(s.market.negotiations={});
 let history=log[key],failed=history&&history.week===s.market.week?history.count:0;
 function refuse(text){log[key]={week:s.market.week,count:failed+1};return {ok:false,text}}
 let minimum=round(q.min*(1+Math.min(.04,failed*.01)));
 if(fee<minimum){
  if(fee<minimum*.72)return refuse('The club rejected the offer as far too low.');
  return refuse('The club wants a higher transfer fee. '+q.reason);
 }
 if(wage<q.wage){
  return refuse(wage<q.wage*.75?'The player rejected the wage offer.':'The player wants a higher weekly wage.');
 }
 let score=interest(s,p,from,to,wage,role),rivals=active(s,p.id).filter(b=>b.to!==to).sort((a,b)=>b.score-a.score);
 if(score<42)return refuse('The player is not interested in this move. Consider the squad role and wages.');
 if(rivals.length&&score<=rivals[0].score+1){
  let nextW=Math.ceil(wage+q.wage*(rivals[0].score+2-score)/20);
  if(nextW>q.wage*2.3)return refuse('The player prefers a rival club.');
  return refuse('The player prefers a rival offer. Improve the wage or squad role.');
 }
 if(preview)return {ok:true,ready:true,text:'The club and player have accepted your terms.'};
 return complete(s,from,to,p,fee,wage,role);
}
function incoming(s){return s.market.bids.filter(b=>b.from===s.club&&b.status==='Open'&&b.expires>s.market.week)}
function respond(s,index,accept){
 let b=s.market.bids[index];if(!b||b.status!=='Open'||b.expires<=s.market.week||b.from!==s.club)return {ok:false,text:'This offer has expired.'};
 if(accept&&!windowOpen(s)){b.status='Expired';return {ok:false,text:'The transfer window has closed.'}}
 if(!accept){b.status='Rejected';return {ok:true,text:'Offer declined.'}}
 let p=player(s,b.from,b.player);if(!p)return {ok:false,text:'Player has already moved.'};
 return complete(s,b.from,b.to,p,b.fee,b.wage,b.role);
}
function allocate(s,amount){
 // Positive amounts move transfer funds into an annual wage allowance.
 if(!Number.isFinite(amount)||Math.abs(amount)>1000)return {ok:false,text:'Enter a valid amount in millions.'};
 let c=s.market.clubs[s.club],weekly=Math.round(amount*1000/52),cash=round(c.budget-amount),limit=c.wageLimit+weekly;
 if(cash<0||limit<payroll(s,s.club))return {ok:false,text:'The allocation would exceed available funds or reduce wages below commitments.'};
 c.budget=cash;c.wageLimit=limit;s.budget=cash;return {ok:true,text:'Club budgets updated.'};
}
function cupRound(s,simulate,day=s.day){
 let cup=s.market.cup;if(cup.champion||![4,12,20,28,36].includes(day))return;
 let entrants=cup.round===0?cup.preliminary:cup.remaining;
 let winners=[];
 for(let i=0;i<entrants.length;i+=2){
  let a=entrants[i],b=entrants[i+1];if(!b){winners.push(a);continue}
  let r=simulate(a,b,false),win=r.hg===r.ag?(rand(s.market.week+a+b)>.5?a:b):r.hg>r.ag?a:b;
  winners.push(win);
  if(a===s.club||b===s.club)addNews(s,'Cup: '+a+' '+r.hg+'–'+r.ag+' '+b+'. '+win+' advance.');
 }
 cup.remaining=cup.round===0?cup.remaining.concat(winners):winners;cup.round++;
 if(cup.remaining.length===1){cup.champion=cup.remaining[0];s.market.clubs[cup.champion].trophies++;addNews(s,cup.champion+' won the Touchline Cup.')}
}
function catchup(s,simulate){for(let day of [4,12,20,28,36])if(day<=s.day)cupRound(s,simulate,day)}
function nextSeason(s,clubs){
 let ordered=clubs.slice().sort((a,b)=>(s.market.clubs[b.name]?.prestige||0)-(s.market.clubs[a.name]?.prestige||0));
 s.market.cup={remaining:ordered.slice(0,12).map(c=>c.name),preliminary:ordered.slice(12).map(c=>c.name),round:0,champion:null};
}
function advance(s,clubs,results,getXI,simulate){
 let m=s.market;m.week++;
 for(let r of results){
  for(let c of [r.h,r.a]){
   let won=(c===r.h?r.hg:r.ag)>(c===r.h?r.ag:r.hg);
   let ids=new Set(getXI(c));
   for(let p of s.rosters[c]){
    let x=m.players[p.id],played=ids.has(p.id),goals=(r.events||[]).filter(e=>e.kind==='Goal'&&e.text.startsWith(p.name+' scores for '+c+' ·')).length;
    if(played||goals){x.apps++;x.goals+=goals}
    let performance=played||goals?clamp(6.4+(won?.25:0)+goals*.65+(rand(p.id+m.week+'form')-.5)*.8,5.6,9.3):6.35;
    x.form=+(x.form*.78+performance*.22).toFixed(2);
    let ageFactor=p.age<=23?1.0015:p.age>=32?.9965:1;
    let trend=clamp(1+(x.form-6.7)*.007+(played?.001:-.002),.984,1.016);
    x.value=Math.round(clamp(x.value*ageFactor*trend,.1,350)*100)/100;
    x.years=Math.max(.1,Math.round((x.years-1/38)*100)/100);
   }
   let state=m.clubs[c];state.budget=round(state.budget+(won?2.2:1.4));
   let table=s.table[c],pct=table.p?table.pts/(table.p*3):.5;
   let top=s.rosters[c].slice().sort((a,b)=>b.ovr-a.ovr).slice(0,11);
   let strength=top.reduce((n,p)=>n+p.ovr,0)/Math.max(1,top.length);
   let trophyScore=Math.min(100,55+state.trophies*15);
   let target=state.heritage*.55+strength*.25+(55+pct*45)*.12+trophyScore*.08;
   state.prestige=round(clamp(state.prestige*.88+target*.12,35,99));
  }
 }
 cupRound(s,simulate);
 if(s.day===38){
  let champion=Object.entries(s.table).sort((a,b)=>b[1].pts-a[1].pts||(b[1].gf-b[1].ga)-(a[1].gf-a[1].ga))[0][0];
  m.clubs[champion].trophies++;m.clubs[champion].prestige=Math.min(99,m.clubs[champion].prestige+2);
  addNews(s,champion+' won the exhibition league.');
 }
 // Resolve AI offers after a short decision period. Human-owned players require approval.
 let due=m.bids.filter(b=>b.status==='Open'&&b.expires<=m.week);
 for(let b of due){
  if(b.from===s.club||!windowOpen(s)){b.status='Expired';continue}
  let p=player(s,b.from,b.player);if(!p){b.status='Closed';continue}
  let q=quote(s,b.from,p,b.to);
  if(b.fee>=q.min&&b.wage>=q.wage&&b.score>=42){let result=complete(s,b.from,b.to,p,b.fee,b.wage,b.role);if(!result.ok)b.status='Expired'}else b.status='Rejected';
 }
 if(windowOpen(s)){
  let candidates=Object.keys(s.rosters).flatMap(c=>s.rosters[c].filter(p=>p.ovr>=75).map(p=>({c,p,k:rand(p.id+m.week+'target')}))).sort((a,b)=>a.k-b.k).slice(0,8);
  for(let {c,p} of candidates){
   if(c===s.club){
    if(active(s,p.id).length||!available(s,c,p))continue;
    let to=Object.keys(m.clubs).filter(n=>n!==c).sort((a,b)=>m.clubs[b].prestige-m.clubs[a].prestige)[Math.floor(rand(p.id+m.week)*8)];
    if(!to)continue;
    let q=quote(s,c,p,to),fee=round(q.ask*1.05),wage=Math.round(q.wage*1.12),role=q.role;
    if(canAfford(s,to,p,fee,wage))m.bids.push({player:p.id,from:c,to,fee,wage,role,score:interest(s,p,c,to,wage,role),status:'Open',expires:m.week+2});
   }else survey(s,c,p);
  }
 }
 m.bids=m.bids.filter(b=>b.status==='Open'||b.expires>m.week-8).slice(-250);
 for(let k of Object.keys(m.scouted))if(+k.split(':').pop()<m.week-2)delete m.scouted[k];
 s.budget=m.clubs[s.club].budget;
}
return {init,quote,negotiate,complete,advance,survey,active,incoming,respond,allocate,owner,player,payroll,windowOpen,policies,roles,demand,interest,catchup,nextSeason};
})();

(function(){
'use strict';
const market=window.TouchlineMarket;
const dev=window.TouchlineDevelopment;
const career=window.TouchlineCareer;
const clubs=window.FOOTBALL_DB.clubs;
const app=document.getElementById('app'), key='touchline-manager-v1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const byName=n=>clubs.find(c=>c.name===n);
const money=n=>'€'+Number(n).toFixed(1)+'m';
const pos=p=>p.role||(/GK/.test(p.position)?'GK':/CB/.test(p.position)?'CB':/LB|RB|WB/.test(p.position)?'FB':/DM/.test(p.position)?'DM':/CM|MF/.test(p.position)?'CM':/ST|CF|FW/.test(p.position)?'ST':/LW|RW|W/.test(p.position)?'W':'AM');
const ovr=p=>p.ovr;
const shapes={'4-3-3':['GK','FB','CB','CB','FB','DM','CM','CM','W','ST','W'],'4-2-3-1':['GK','FB','CB','CB','FB','DM','CM','W','AM','W','ST'],'3-4-3':['GK','CB','CB','CB','FB','CM','CM','FB','W','ST','W'],'4-4-2':['GK','FB','CB','CB','FB','W','CM','CM','W','ST','ST']};
let s=null,view='Overview',modal=null,live=null,filter='',message='';
function squad(c){return s.rosters[c]||[]}
function availableForMatch(p){return !s?.people?.holiday||(s.people.holiday[p.id]??0)<=(s.calendar?.total??0)}
function selectXI(c,shape){let available=squad(c).filter(availableForMatch);if(available.length<11)available=squad(c);available=available.slice().sort((a,b)=>ovr(b)-ovr(a));const used=new Set();return shapes[shape].map(r=>{let p=available.find(x=>!used.has(x.id)&&pos(x)===r)||available.find(x=>!used.has(x.id)&&((r==='GK')===(pos(x)==='GK')));if(p)used.add(p.id);return p?.id}).filter(Boolean)}
function schedule(seed=0){let a=clubs.map(c=>c.name),rounds=[];if(a.length%2)a.push(null);let shift=(Math.max(0,seed)*3)%a.length;a=a.slice(shift).concat(a.slice(0,shift));for(let r=0;r<a.length-1;r++){let pairs=[];for(let i=0;i<a.length/2;i++){let h=a[i],v=a[a.length-1-i];if(h&&v)pairs.push((r+i+seed)%2?[v,h]:[h,v])}rounds.push(pairs);a.splice(1,0,a.pop())}return rounds.concat(rounds.map(r=>r.map(([h,a])=>[a,h])))}
let fixtures=schedule();
function fresh(name){s={version:1,club:name,day:0,rosters:Object.fromEntries(clubs.map(c=>[c.name,c.players.map(p=>({...p,fitness:100}))])),table:Object.fromEntries(clubs.map(c=>[c.name,{p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0}])),shape:'4-3-3',mentality:'Balanced',press:'Standard',tempo:'Standard',training:'Balanced',budget:80,history:[],xi:[]};career.init(s);fixtures=schedule(s.calendar.year-2026);s.xi=selectXI(name,s.shape);live=null;market.init(s,clubs);save()}
function save(){try{localStorage.setItem(key,JSON.stringify(s))}catch(e){message='Browser storage is unavailable.'}}
try{let saved=JSON.parse(localStorage.getItem(key));if(saved?.version===1&&byName(saved.club)&&saved.rosters&&saved.table)s=saved}catch(e){}
if(!s)fresh(clubs[0].name);
career.init(s);
fixtures=schedule(s.calendar.year-2026);
if(s.ratingRevision!==window.FOOTBALL_DB.ratingRevision){const updated=new Map(clubs.flatMap(c=>c.players).map(p=>[p.id,p]));for(const list of Object.values(s.rosters))for(const p of list){let n=updated.get(p.id);if(n){let fitness=p.fitness;Object.assign(p,JSON.parse(JSON.stringify(n)));p.fitness=fitness}}s.ratingRevision=window.FOOTBALL_DB.ratingRevision;save();}
if(!s.market){market.init(s,clubs,true);market.catchup(s,simulate);save()}
function find(c,id){return squad(c).find(p=>p.id===id)}
function rating(c){let ids=c===s.club?s.xi:selectXI(c,'4-3-3');let ps=ids.map(id=>find(c,id)).filter(Boolean);return ps.length?ps.reduce((n,p)=>n+ovr(p)*(0.83+0.17*p.fitness/100),0)/ps.length:65}
function league(){return Object.entries(s.table).sort((a,b)=>b[1].pts-a[1].pts||(b[1].gf-b[1].ga)-(a[1].gf-a[1].ga)||b[1].gf-a[1].gf||a[0].localeCompare(b[0]))}
function next(){return fixtures[s.day]?.find(pair=>pair.includes(s.club))}


function simulate(h,a,managed=false,options={}){
 let events=options.prior?.events?.slice()||[],hg=options.prior?.hg||0,ag=options.prior?.ag||0,config=dev.config(s);
 const sides=[h,a].map(c=>{
  let own=c===s.club,shape=own?s.shape:'4-3-3',ids=own?s.xi:selectXI(c,shape),slots=shapes[shape].slice();
  let players=ids.map(id=>find(c,id)).filter(Boolean);
  return {c,own,players,participants:players.slice(),participantSlots:new Map(players.map((p,i)=>[p.id,slots[i]])),slots,choices:own?config.roles.slice():[],bench:squad(c).filter(p=>!ids.includes(p.id)&&availableForMatch(p)).sort((x,y)=>y.ovr-x.ovr),cards:new Set(),shots:options.prior?.shots?.[h===c?0:1]||0};
 });
 const form=p=>(s.market?.players[p.id]?.form??6.7)+(career.mood(s,p.id)-68)*.035;
 function assess(side){side.metrics=dev.team(side.players,side.slots,side.choices,form,side.own?config.instructions:{})}
 sides.forEach(assess);
 function sub(side,m){
  let i=side.players.findIndex((p,j)=>side.slots[j]!=='GK'&&p.age>=28);
  if(i<0)i=side.players.findIndex((p,j)=>side.slots[j]!=='GK');
  if(i<0)return;
  let old=side.players[i],slot=side.slots[i],j=side.bench.findIndex(p=>dev.familiarity(p,slot)===1);
  if(j<0)j=side.bench.findIndex(p=>pos(p)!=='GK');
  if(j<0)return;
  let p=side.bench.splice(j,1)[0];side.players[i]=p;side.participants.push(p);side.participantSlots.set(p.id,slot);assess(side);
  events.push({m,kind:'Substitution',text:side.c+': '+p.name+' replaces '+old.name});
 }
 for(let m=options.from||1;m<=(options.to||90);m++){
  if(m===61||m===76)for(let side of sides)sub(side,m);
  for(let i=0;i<2;i++){
   let side=sides[i],other=sides[1-i],user=side.own,opponentUser=other.own;
   let attack=side.metrics.attack,defence=other.metrics.defence;
   let fatigue=1-(m/90)*(user&&s.press==='High'?.13:.06);
   let tactic=user?(s.mentality==='Attacking'?1.17:s.mentality==='Defensive'?.84:1)*(s.tempo==='Fast'?1.05:s.tempo==='Slow'?.96:1)*(s.press==='High'?1.05:s.press==='Low'?.96:1):1;
   let protection=opponentUser?(s.mentality==='Attacking'?1.13:s.mentality==='Defensive'?.88:1):1;
   let encouragement=user?(options.userBonus||0):opponentUser?(options.opponentBonus||0):0;
   let goal=Math.max(.001,Math.min(.045,(i===0?1.48:1.13)*Math.exp((attack-defence)/27)*fatigue*tactic*protection*(1+encouragement*.012)/90));
   let r=Math.random();
   if(r<goal){
    let pool=side.players.flatMap((p,j)=>side.slots[j]==='GK'?[]:Array(Math.max(1,Math.round((p.attributes?.Finishing??p.ovr)/25*side.metrics.details[j].impact[0]*2))).fill(p));
    let p=pool[Math.floor(Math.random()*pool.length)];if(i===0)hg++;else ag++;side.shots++;
    events.push({m,kind:'Goal',text:(p?.name||side.c)+' scores for '+side.c+' · '+hg+'–'+ag});
   }else if(r<goal+.075){side.shots++;events.push({m,kind:'Chance',text:side.c+' create a chance. The goalkeeper saves.'})}
   if(Math.random()<.009){let out=side.players.filter((p,j)=>side.slots[j]!=='GK'),p=out[Math.floor(Math.random()*out.length)];if(p&&!side.cards.has(p.id)){side.cards.add(p.id);events.push({m,kind:'Yellow card',text:p.name+' is booked.'})}}
  }
 }
 let result={h,a,hg,ag,events,shots:sides.map(x=>x.shots)};
 if((options.to||90)>=90){
  result.performances=sides.flatMap(side=>side.participants.map(p=>{
   let slot=side.participantSlots.get(p.id);
   let goals=events.filter(e=>e.kind==='Goal'&&e.text.startsWith(p.name+' scores for '+side.c+' ·')).length;
   let cards=events.filter(e=>e.kind==='Yellow card'&&e.text.startsWith(p.name+' ')).length;
   let win=(side.c===h?hg>ag:ag>hg),draw=hg===ag,keeper=slot==='GK';
   let score=6.1+(win?.45:draw?.12:-.28)+goals*.85-cards*.55+(keeper&&((side.c===h?ag:hg)===0)?.55:0)+(Math.random()-.5)*.65+(career.mood(s,p.id)-68)*.012;
   return {id:p.id,name:p.name,club:side.c,role:slot||pos(p),rating:Math.max(4,Math.min(10,score)),goals};
  }));
 }
 return result;
}
function record(r){for(const [c,g,k] of [[r.h,r.hg,r.ag],[r.a,r.ag,r.hg]]){let t=s.table[c];t.p++;t.gf+=g;t.ga+=k;if(g>k){t.w++;t.pts+=3}else if(g===k){t.d++;t.pts++}else t.l++}}
function start(){
 let pair=next();if(!pair||live)return;
 if(s.xi.some(id=>!availableForMatch(find(s.club,id))))s.xi=selectXI(s.club,s.shape);
 live={r:null,minute:0,phase:'pre',pair,bonus:0};view='Match';render();
}
function matchTalk(kind,choice){
 if(!live)return;
 let pair=live.pair,opponent=pair[0]===s.club?pair[1]:pair[0],players=s.xi.map(id=>find(s.club,id)).filter(Boolean);
 if(kind==='pre'){
  let effect=choice==='confident'?2:choice==='demanding'?1:choice==='calm'?0:-1;
  players.forEach(p=>career.setMood(s,p.id,career.mood(s,p.id)+(choice==='demanding'?-1:choice==='confident'?3:choice==='encourage'?4:0)));
  live.bonus=effect;live.r=simulate(pair[0],pair[1],true,{from:1,to:45,userBonus:effect});live.minute=45;live.phase='half';
  message=choice==='calm'?'You asked the team to stay composed.':choice==='demanding'?'You challenged the squad to set the tempo.':'You addressed the squad before kick-off.';
 }else if(kind==='half'){
  let effect=choice==='demanding'?2:choice==='encourage'?1:choice==='adjust'?0:-1;
  players.forEach(p=>career.setMood(s,p.id,career.mood(s,p.id)+(choice==='demanding'?-1:choice==='encourage'?4:choice==='calm'?2:0)));
  live.r=simulate(pair[0],pair[1],true,{from:46,to:90,prior:live.r,userBonus:effect});live.minute=90;live.phase='post';live.bonus+=effect;
  message='Half time talk delivered. The second half has been simulated.';
 }else{
  let r=live.r,scored=r.h===s.club?r.hg:r.ag,conceded=r.h===s.club?r.ag:r.hg;
  let effect=scored>conceded?choice==='praise'?6:choice==='standards'?2:0:scored===conceded?choice==='united'?4:choice==='standards'?-1:1:choice==='support'?5:choice==='apologise'?2:-3;
  players.forEach(p=>career.setMood(s,p.id,effect+(choice==='standards'&&scored<conceded?-2:0)));
  s.managerTrust=Math.max(20,Math.min(99,s.managerTrust+(effect>3?1:effect< -1?-2:0)));
  finish();
 }
 save();render();
}
function advance(n){if(!live)return;live.minute=Math.min(90,live.minute+n);render()}
function finish(){if(!live||live.phase!=='post')return;let r=live.r,round=fixtures[s.day],results=[];for(const [h,a] of round){let result=h===r.h&&a===r.a?r:simulate(h,a);record(result);results.push(result);s.history.push({h:result.h,a:result.a,hg:result.hg,ag:result.ag,day:s.day})}s.day++;market.advance(s,clubs,results,c=>c===s.club?s.xi:selectXI(c,'4-3-3'),simulate);dev.train(s,squad(s.club),s.xi);career.afterRound(s,results);let season=null;if(s.day>=fixtures.length){s.leagueChampion=league()[0]?.[0]||null;season=career.seasonEnd(s);fixtures=schedule(s.calendar.year-2026);market.nextSeason(s,clubs);message='Season complete. '+(season?.ballon?season.ballon.name+' won the Ballon d’Or.':'A new season begins.')}else message='Matchday completed · '+r.h+' '+r.hg+'–'+r.ag+' '+r.a+' · time advances one week';save();live=null;view='Overview';render()}
function shell(content){let nav=['Overview','Squad','Tactics','Match','League','Transfers','Training','Manager office','Save & settings'];return '<aside><div class="brand">◈ Touchline</div><small>Manager studio</small><div class="sidehead">MANAGEMENT</div>'+nav.map(n=>'<button class="nav '+(n===view?'active':'')+'" data-nav="'+esc(n)+'">'+esc(n)+(n==='Manager office'&&s.inbox.some(x=>x.status==='Open')?' · '+s.inbox.filter(x=>x.status==='Open').length:'')+'</button>').join('')+'<div class="asidefoot sidehead">'+esc(s.calendar.year)+'/'+String(s.calendar.year+1).slice(-2)+' · '+esc(career.date(s))+'</div></aside><main><div class="top"><div><div class="eyebrow">Manager career · '+esc(career.date(s))+'</div><strong>'+esc(s.club)+'</strong> <span class="pill">Season '+esc(s.calendar.year)+'/'+String(s.calendar.year+1).slice(-2)+' · Matchday '+Math.min(s.day+1,fixtures.length)+' / '+fixtures.length+'</span></div><select id="clubSelect" aria-label="Choose club">'+clubs.map(c=>'<option '+(c.name===s.club?'selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select></div>'+ (message?'<div class="notice">'+esc(message)+' <button data-act="dismiss">Dismiss</button></div>':'')+content+'</main>'+modal}
function overview(){let p=next(),rank=league().findIndex(([c])=>c===s.club)+1,c=byName(s.club),last=s.history.filter(r=>r.h===s.club||r.a===s.club).slice(-5).reverse(),potm=s.awards.month[0];return '<section class="hero"><div class="eyebrow">Club headquarters · '+esc(career.date(s))+'</div><h1>'+esc(s.club)+'</h1><p>'+esc(c.league)+' · UEFA rank '+(c.rank||'—')+' · '+esc(c.country)+'</p><div class="row"><button class="primary" data-act="start" '+(!p?'disabled':'')+'>Prepare next match</button><button data-nav="Tactics">Prepare tactics</button><button data-nav="Manager office">Inbox & awards'+(s.inbox.some(x=>x.status==='Open')?' · '+s.inbox.filter(x=>x.status==='Open').length:'')+'</button></div></section><div class="grid">'+[['Club prestige',s.market.clubs[s.club].prestige.toFixed(1)],['Manager trust',Math.round(s.managerTrust)+' / 100'],['League position',rank+' / '+clubs.length],['Squad strength',Math.round(rating(s.club))],['Transfer budget',money(s.budget)],['Next fixture',p?esc(p[0]===s.club?p[1]:p[0]):'Season complete'],['Player of the month',potm?esc(potm.name):'—']].map(([a,b])=>'<div class="card"><small>'+a+'</small><div class="number">'+b+'</div></div>').join('')+'</div><div class="split"><section class="card"><h2>Club identity</h2><p>'+esc(c.style)+'</p><h3>Strengths</h3>'+c.strengths.map(x=>'<span class="pill">'+esc(x)+'</span>').join('')+'<h3 style="margin-top:15px">Risks</h3>'+c.risks.map(x=>'<span class="pill">'+esc(x)+'</span>').join('')+'<p><small>'+esc(c.sourceNote||'Scouting interpretation')+'</small></p></section><section class="card"><h2>Recent results</h2>'+(last.length?last.map(r=>'<p>'+esc(r.h)+' <b>'+r.hg+'–'+r.ag+'</b> '+esc(r.a)+'</p>').join(''):'<p class="muted">Your season starts with the next match.</p>')+'</section></div>'}
function squadView(){let ps=squad(s.club).slice().sort((a,b)=>b.ovr-a.ovr);return '<h1>Squad</h1><p class="muted">Select a player to view attributes, traits, potential and morale. Player conversations appear in the Manager office.</p><div class="card scroll"><table><thead><tr><th>Player</th><th>Role</th><th>Age</th><th>OVR</th><th>POT</th><th>Fitness</th><th>Morale</th><th>Status</th></tr></thead><tbody>'+ps.map(p=>'<tr><td><button data-player="'+esc(p.id)+'">'+esc(p.name)+'</button></td><td>'+esc(p.position)+'</td><td>'+p.age+'</td><td><b>'+p.ovr+'</b></td><td>'+p.potential+'</td><td>'+p.fitness+'%</td><td>'+Math.round(career.mood(s,p.id))+'</td><td>'+(s.people.holiday[p.id]>s.calendar.total?'Holiday':s.xi.includes(p.id)?'Starting XI':'Squad')+'</td></tr>').join('')+'</tbody></table></div>'}

const human=k=>String(k).replace(/([A-Z])/g,' $1');
const options=(values,selected)=>values.map(v=>'<option value="'+esc(v)+'" '+(v===selected?'selected':'')+'>'+esc(v)+'</option>').join('');
function tactics(){
 let slots=shapes[s.shape],ps=squad(s.club),d=dev.config(s),metrics=dev.team(s.xi.map(id=>find(s.club,id)).filter(Boolean),slots,d.roles,p=>s.market.players[p.id]?.form??6.7,d.instructions);
 let controls=[['shape','Formation',Object.keys(shapes)],['mentality','Mentality',['Defensive','Balanced','Attacking']],['press','Press',['Low','Standard','High']],['tempo','Tempo',['Slow','Standard','Fast']]];
 let extra=[['width','Attacking width',['Narrow','Standard','Wide']],['build','Passing',['Short','Mixed','Direct']],['line','Defensive line',['Deep','Standard','High']],['transition','Transition',['Balanced','Counter','Counter press']]];
 let field=(label,attr,vals,val)=>'<label>'+label+'<br><select '+attr+'>'+options(vals,val)+'</select></label>';
 return '<h1>Tactics</h1><section class="card"><h2>Team instructions</h2><div class="row">'+controls.map(([k,l,v])=>field(l,'data-setting="'+k+'"',v,s[k])).join('')+extra.map(([k,l,v])=>field(l,'data-instruction="'+k+'"',v,d.instructions[k])).join('')+'</div></section>'+
 '<div class="grid">'+[['Attack',metrics.attack],['Defence',metrics.defence],['Creation',metrics.creation],['Press',metrics.press]].map(([l,v])=>'<div class="card"><small>'+l+'</small><div class="number">'+Math.round(v)+'</div></div>').join('')+'</div>'+
 '<div class="split"><section class="pitch">'+(s.shape==='4-2-3-1'?[[0],[1,2,3,4],[5,6],[7,8,9],[10]]:s.shape==='3-4-3'?[[0],[1,2,3],[4,5,6,7],[8,9,10]]:s.shape==='4-4-2'?[[0],[1,2,3,4],[5,6,7,8],[9,10]]:[[0],[1,2,3,4],[5,6,7],[8,9,10]]).map(line=>'<div class="line">'+line.filter(i=>i<slots.length).map(i=>'<div class="playerdot">'+esc(slots[i])+'<br>'+esc(find(s.club,s.xi[i])?.name||'Empty')+'<br><small>'+esc(dev.getRole(slots[i],d.roles[i]).name)+'</small></div>').join('')+'</div>').join('')+'</section>'+
 '<section class="card"><h2>Starting eleven and roles</h2><p class="muted">Role skills, positional familiarity, form and fitness affect match performance. Duties change the balance of attacking and defensive work.</p>'+
 slots.map((slot,i)=>{
  let p=find(s.club,s.xi[i]),role=dev.getRole(slot,d.roles[i]),fit=p?dev.playerRole(p,slot,d.roles[i],s.market.players[p.id]?.form??6.7):null;
  return '<div class="tactic-row"><b>'+i+' · '+slot+'</b> <select aria-label="Player in slot '+i+'" data-slot="'+i+'">'+ps.filter(q=>(slot==='GK')===dev.positions(q).has('GK')).map(q=>'<option value="'+esc(q.id)+'" '+(s.xi[i]===q.id?'selected':'')+'>'+esc(q.name)+' · '+q.ovr+'</option>').join('')+'</select>'+
   '<div class="row"><label>Role <select data-role-slot="'+i+'">'+options(dev.roleList(slot).map(r=>r[0]),role.name)+'</select></label><label>Duty <select data-duty-slot="'+i+'">'+options(dev.dutyOptions(slot),role.duty)+'</select></label></div>'+
   (fit?'<small>Role quality '+Math.round(fit.quality)+' · Familiarity '+Math.round(fit.fit*100)+'% · Form '+(s.market.players[p.id]?.form??6.7).toFixed(1)+' · '+esc(role.keys.map(human).join(', '))+'</small>':'')+'</div>';
 }).join('')+'</section></div>';
}
function matchView(){
 if(!live)return '<h1>Match centre</h1><div class="hero"><div class="eyebrow">'+esc(career.date(s))+'</div><h2>'+(next()?esc(next().join(' vs ')):'Season complete')+'</h2><p>The match will simulate in two halves, with a team talk before kick-off, one at half time, and a post match debrief.</p><button class="primary" data-act="start" '+(!next()?'disabled':'')+'>Prepare team</button></div>';
 let {r,phase}=live,pair=live.pair,h=pair[0],a=pair[1],ev=r?.events||[],label=phase==='pre'?'Pre match team talk':phase==='half'?'Half time · 45′':'Full time · 90′';
 let score=r?h+' '+r.hg+'–'+r.ag+' '+a:'';
 let actions=phase==='pre'?'<p>Choose your message before the team takes the pitch.</p><div class="row"><button class="primary" data-talk="pre" data-choice="confident">Back the team</button><button data-talk="pre" data-choice="calm">Keep it calm</button><button data-talk="pre" data-choice="demanding">Demand a fast start</button></div>':
 phase==='half'?'<div class="card"><h2>'+esc(score)+'</h2><p>Make one change to the team’s mood before the second half is simulated.</p><div class="row"><button class="primary" data-talk="half" data-choice="encourage">Encourage the team</button><button data-talk="half" data-choice="adjust">Reinforce the game plan</button><button data-talk="half" data-choice="demanding">Demand more</button></div></div>':
 '<div class="card"><h2>'+esc(score)+'</h2><p>Address the result and set expectations for the squad.</p><div class="row"><button class="primary" data-talk="post" data-choice="'+(r.hg===r.ag?'united':r.hg>r.ag?'praise':'support')+'">'+(r.hg===r.ag?'Keep the group together':r.hg>r.ag?'Praise the performance':'Support the players')+'</button><button data-talk="post" data-choice="standards">Set higher standards</button><button data-talk="post" data-choice="apologise">Take responsibility</button></div></div>';
 return '<h1>Match centre</h1><div class="hero"><div class="eyebrow">'+label+' · '+esc(career.date(s))+'</div>'+(r?'<h2>'+esc(score)+'</h2>':'<h2>'+esc(h)+' vs '+esc(a)+'</h2>')+actions+'</div>'+
 (ev.length?'<section class="card"><h2>Match events</h2><div class="log">'+ev.slice().reverse().map(e=>'<p><b>'+e.m+'′</b> · '+esc(e.text)+'</p>').join('')+'</div></section>':'');
}
function leagueView(){return '<h1>League table</h1><p class="muted">Cross-league exhibition competition · home and away</p><div class="card scroll"><table><tr><th>#</th><th>Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr>'+league().map(([n,t],i)=>'<tr><td>'+ (i+1)+'</td><td>'+esc(n)+'</td><td>'+t.p+'</td><td>'+t.w+'</td><td>'+t.d+'</td><td>'+t.l+'</td><td>'+(t.gf-t.ga)+'</td><td><b>'+t.pts+'</b></td></tr>').join('')+'</table></div>'}
let marketDraft=null,marketTab='Market';
function marketNav(){
 return '<div class="row" style="margin:14px 0">'+['Market','Offers','Club profiles','Transfer news','Cup'].map(t=>'<button data-mkt="tab" data-tab="'+esc(t)+'" class="'+(marketTab===t?'primary':'')+'">'+esc(t)+(t==='Offers'?' ('+market.incoming(s).length+')':'')+'</button>').join('')+'</div>';
}
function transfers(){
 let state=s.market,me=state.clubs[s.club],open=market.windowOpen(s);
 let nextWindow=open?(s.calendar.day<42?career.date(s,42-s.calendar.day):career.date(s,203-s.calendar.day)):s.calendar.day<168?career.date(s,168-s.calendar.day):career.date(s,365-s.calendar.day);
 let head='<h1>Transfer centre</h1><div class="grid">'+[
  ['Transfer budget',money(me.budget)],['Weekly wages','€'+market.payroll(s,s.club)+'k / '+me.wageLimit+'k'],
  ['Club prestige',me.prestige.toFixed(1)+' / 100'],['Window',open?'Open':'Closed']
 ].map(([a,b])=>'<div class="card"><small>'+esc(a)+'</small><div class="number">'+esc(b)+'</div></div>').join('')+'</div>'+
 '<p class="muted">'+(open?'Negotiations are open until '+esc(nextWindow)+'.':'The next window opens '+esc(nextWindow)+'.')+' Summer and winter windows. Market values change with form and playing time.</p><button data-mkt="budget">Adjust budgets</button>'+marketNav();
 if(marketTab==='Offers'){
  let bids=market.incoming(s);
  return head+'<section class="card"><h2>Offers for your players</h2>'+(bids.length?bids.map(b=>{
   let p=market.player(s,b.from,b.player),i=state.bids.indexOf(b);
   return '<div class="card" style="margin:10px 0"><h3>'+esc(p?.name||'Player')+' · '+money(b.fee)+'</h3><p>'+esc(b.to)+' · €'+b.wage+'k/week · expires in '+(b.expires-state.week)+' matchdays</p><div class="row"><button class="primary" data-mkt="accept" data-index="'+i+'">Accept offer</button><button data-mkt="decline" data-index="'+i+'">Decline</button></div></div>';
  }).join(''):'<p class="muted">No active offers for your players.</p>')+'</section>';
 }
 if(marketTab==='Club profiles'){
  return head+'<div class="card scroll"><table><tr><th>Club</th><th>Prestige</th><th>Negotiation approach</th><th>Trophies</th></tr>'+
   Object.entries(state.clubs).sort((a,b)=>b[1].prestige-a[1].prestige).map(([c,x])=>'<tr><td>'+esc(c)+'</td><td>'+x.prestige.toFixed(1)+'</td><td>'+esc(x.policy)+'<br><small>'+esc(market.policies[x.policy].description)+'</small></td><td>'+x.trophies+'</td></tr>').join('')+'</table></div>';
 }
 if(marketTab==='Transfer news'){
  return head+'<div class="card"><h2>Transfer news</h2>'+state.news.map(n=>'<p><small>Matchday '+n.week+'</small><br>'+esc(n.text)+'</p>').join('')+'</div>';
 }
 if(marketTab==='Cup'){
  let cup=state.cup;
  return head+'<div class="card"><h2>Touchline Cup</h2><p>'+(cup.champion?'Winners · '+esc(cup.champion):'Round '+(cup.round+1)+' · '+cup.remaining.length+' clubs in the main draw')+'</p><p class="muted">Cup wins increase club prestige.</p>'+cup.remaining.map(c=>'<span class="pill">'+esc(c)+'</span>').join('')+'</div>';
 }
 let pool=clubs.filter(c=>c.name!==s.club).flatMap(c=>squad(c.name).map(p=>({...p,from:c.name}))).filter(p=>!filter||(p.name+' '+p.from).toLowerCase().includes(filter.toLowerCase())).sort((a,b)=>state.players[b.id].value-state.players[a.id].value).slice(0,100);
 return head+'<input id="search" placeholder="Search player or club" value="'+esc(filter)+'"><div class="card scroll" style="margin-top:14px"><table><tr><th>Player</th><th>Club</th><th>OVR</th><th>Market value</th><th>Interest</th><th></th></tr>'+
 pool.map(p=>{
  let x=state.players[p.id],b=market.active(s,p.id).length;
  return '<tr><td>'+esc(p.name)+'</td><td>'+esc(p.from)+'</td><td>'+p.ovr+'</td><td>'+money(x.value)+'</td><td>'+(b?b+' rival bid'+(b===1?'':'s'):'—')+'</td><td><button data-mkt="open" data-id="'+esc(p.id)+'" data-from="'+esc(p.from)+'" '+(!open?'disabled':'')+'>Negotiate</button></td></tr>';
 }).join('')+'</table></div><p class="muted">Market values change during the season. Enter your own offer to begin negotiations.</p>';
}
function draftModal(){
 let d=marketDraft,p=market.player(s,d.from,d.id);if(!p){modal=null;return}
 let x=s.market.players[p.id],b=market.active(s,p.id);
 modal='<div class="overlay"><section class="modal"><div class="row spread"><div class="eyebrow">Transfer negotiation</div><button data-mkt="close">Close</button></div>'+
 '<h2>'+esc(p.name)+'</h2><p>'+esc(d.from)+' · OVR '+p.ovr+' · '+money(x.value)+' market value</p>'+
 '<p><span class="pill">'+esc(s.market.clubs[d.from].policy)+'</span> · Contract remaining '+x.years.toFixed(1)+' years</p>'+
 (x.source?'<p><a class="link" target="_blank" rel="noopener" href="'+esc(x.source)+'">Transfermarkt starting value</a> · '+money(x.initial)+'</p>':'<p class="muted">Starting value estimated by the game.</p>')+
 '<h3>Rival interest</h3>'+(b.length?b.map(v=>'<p class="pill">'+esc(v.to)+' interested</p>').join(''):'<p class="muted">No competing bids currently known.</p>')+
 '<div class="grid"><label>Transfer fee (€m)<br><input id="mkt-fee" type="number" min="0" step=".1" placeholder="Your offer" value="'+esc(d.fee)+'"></label>'+
 '<label>Weekly wage (€k)<br><input id="mkt-wage" type="number" min="0" step="1" placeholder="Your offer" value="'+esc(d.wage)+'"></label>'+
 '<label>Squad role<br><select id="mkt-role">'+market.roles.map(r=>'<option '+(d.role===r?'selected':'')+'>'+r+'</option>').join('')+'</select></label></div>'+
 (d.reply?'<div class="notice">'+esc(d.reply)+'</div>':'')+
 '<button class="primary" data-mkt="submit">Submit offer</button></section></div>';
}
function signingScreen(p,d,signed=false){
 modal='<div class="overlay"><section class="modal"><div class="eyebrow">'+(signed?'Transfer completed':'Final confirmation')+'</div>'+
 '<h2>'+(signed?esc(p.name)+' signed':'Confirm signing')+'</h2><p>'+(signed?esc(p.name)+' has joined '+esc(s.club)+'.':'The club and player accepted your terms. Review them before completing the transfer.')+'</p>'+
 '<div class="grid">'+[['Player',p.name],['From',d.from],['To',s.club],['Transfer fee',money(d.fee)],['Weekly wage','€'+d.wage+'k'],['Squad role',d.role]].map(([k,v])=>'<div class="card"><small>'+esc(k)+'</small><div><b>'+esc(v)+'</b></div></div>').join('')+'</div>'+
 (signed?'<div class="row"><button class="primary" data-mkt="done">Back to transfers</button><button data-mkt="squad">View squad</button></div>':
 '<div class="row"><button class="primary" data-mkt="confirm">Confirm signing</button><button data-mkt="edit">Edit offer</button></div>')+'</section></div>';
}
function marketClick(d){
 if(!d.mkt)return false;
 if(d.mkt==='budget'){
  modal='<div class="overlay"><section class="modal"><div class="row spread"><h2>Adjust budgets</h2><button data-mkt="close">Close</button></div><p>Move funds between transfer spending and annual wages. Enter a positive amount to increase the weekly wage limit, or a negative amount to return funds to transfers.</p><label>Amount (€m) <input id="mkt-allocation" type="number" step=".1" value="5"></label><p><button class="primary" data-mkt="allocate">Apply allocation</button></p></section></div>';render();return true;
 }
 if(d.mkt==='allocate'){
  let result=market.allocate(s,Number(document.getElementById('mkt-allocation').value));modal=null;message=result.text;save();render();return true;
 }
 if(d.mkt==='tab'){marketTab=d.tab;modal=null;render();return true}
 if(d.mkt==='open'){
  let p=market.player(s,d.from,d.id);if(!p)return true;
  market.survey(s,d.from,p);let q=market.quote(s,d.from,p,s.club);
  marketDraft={id:p.id,from:d.from,fee:'',wage:'',role:q.role};draftModal();save();render();return true;
 }
 if(d.mkt==='close'){modal=null;marketDraft=null;render();return true}
 if(d.mkt==='edit'&&marketDraft){draftModal();render();return true}
 if(d.mkt==='done'||d.mkt==='squad'){modal=null;marketDraft=null;if(d.mkt==='squad')view='Squad';render();return true}
 if(d.mkt==='confirm'&&marketDraft){
  let t=marketDraft,p=market.player(s,t.from,t.id);
  if(!p){modal=null;marketDraft=null;message='The player has moved.';render();return true}
  let result=market.negotiate(s,t.from,p,s.club,t.fee,t.wage,t.role);
  if(result.ok){signingScreen(p,t,true);save();render();return true}
  t.reply=result.text;draftModal();save();render();return true;
 }
 if(d.mkt==='submit'&&marketDraft){
  let t=marketDraft,p=market.player(s,t.from,t.id);
  if(!p){modal=null;message='The player has moved.';render();return true}
  let fee=document.getElementById('mkt-fee').value.trim(),wage=document.getElementById('mkt-wage').value.trim();
  t.fee=fee;t.wage=wage;t.role=document.getElementById('mkt-role').value;
  if(!fee||!wage){t.reply='Enter a transfer fee and weekly wage.';draftModal();render();return true}
  let result=market.negotiate(s,t.from,p,s.club,Number(fee),Number(wage),t.role,true);
  if(result.ok){t.fee=Number(fee);t.wage=Number(wage);signingScreen(p,t);save();render();return true}
  t.reply=result.text;draftModal();save();render();return true;
 }
 if(d.mkt==='accept'||d.mkt==='decline'){
  let result=market.respond(s,+d.index,d.mkt==='accept');message=result.text;
  if(result.ok)s.xi=selectXI(s.club,s.shape);
  save();render();return true;
 }
 return true;
}


function office(){
 let open=s.inbox.filter(n=>n.status==='Open'),closed=s.inbox.filter(n=>n.status!=='Open').slice(0,8),week=s.awards.week[0],years=s.awards.season||[];
 function replies(n){
  if(n.type==='playing-time')return [['promise','Promise regular chances'],['explain','Explain the competition'],['decline','Say no']];
  if(n.type==='holiday')return [['approve','Approve 12 day break'],['decline','Decline request']];
  if(n.type==='ultimatum')return [['agree','Accept their terms'],['decline','Refuse ultimatum']];
  if(n.type==='meeting')return [['support','Listen and support'],['decline','End the meeting']];
  return [['read','Dismiss']];
 }
 return '<h1>Manager office</h1><p class="muted">Your calendar, dressing room and season honours. Conversations affect player morale and future transfer decisions.</p><div class="grid">'+[['Calendar date',career.date(s)],['Manager trust',Math.round(s.managerTrust)+' / 100'],['Messages',open.length],['Transfer window',market.windowOpen(s)?'Open':'Closed']].map(([a,b])=>'<div class="card"><small>'+a+'</small><div class="number">'+esc(b)+'</div></div>').join('')+'</div>'+
 '<section class="card"><h2>Inbox</h2>'+(open.length?open.map(n=>'<article class="office-note"><div class="row spread"><b>'+esc(n.name||'Club news')+'</b><small>'+esc(n.date)+'</small></div><p>'+esc(n.text)+'</p>'+(n.type==='holiday'?'<p class="muted">While away, the player will miss selection and recover extra fitness.</p>':'')+'<div class="row">'+replies(n).map(([act,label])=>'<button class="'+(act==='promise'||act==='approve'||act==='agree'||act==='support'?'primary':'')+'" data-office-reply="'+act+'" data-note="'+esc(n.id)+'">'+label+'</button>').join('')+'</div></article>').join(''):'<p class="muted">No new messages. Players may contact you about playing time, rest or their future.</p>')+'</section>'+
 '<div class="split" style="margin-top:15px"><section class="card"><h2>Latest Team of the Week</h2>'+(week?'<p class="muted">'+esc(week.date)+'</p>'+week.players.map((p,i)=>'<p><b>'+String(i+1).padStart(2,'0')+' · '+esc(p.role)+'</b> · '+esc(p.name)+' · '+p.rating.toFixed(1)+'</p>').join(''):'<p class="muted">The first selection arrives after matchday one.</p>')+'</section><section class="card"><h2>Player of the Month</h2>'+(s.awards.month.length?s.awards.month.slice(0,6).map(a=>'<article class="office-note"><b>'+esc(a.name)+'</b> · '+esc(a.club)+'<p class="muted">'+esc(a.date)+' · '+a.rating+' average across '+a.runs+' appearances</p></article>').join(''):'<p class="muted">The first award is decided after four matchweeks.</p>')+'</section></div>'+
 '<section class="card" style="margin-top:15px"><h2>Season honours</h2>'+(years.length?years.map(y=>'<article class="office-note"><h3>'+esc(y.season)+' · League champions '+esc(y.champion||'—')+'</h3>'+(y.ballon?'<p><b>Ballon d’Or · '+esc(y.ballon.name)+'</b> · '+esc(y.ballon.club)+' · '+y.ballon.rating+' average</p>':'')+(y.positions||[]).map(x=>'<span class="pill">'+esc(x.role)+' · '+esc(x.name)+' ('+esc(x.club)+')</span>').join('')+'</article>').join(''):'<p class="muted">The Ballon d’Or and position awards are handed out at the end of the season.</p>')+'</section>'+
 (closed.length?'<section class="card" style="margin-top:15px"><h2>Recent conversations</h2>'+closed.map(n=>'<p><small>'+esc(n.date)+'</small> · '+esc(n.text)+' <span class="pill">'+esc(n.reply||'Read')+'</span></p>').join('')+'</section>':'');
}
function training(){
 let d=dev.config(s),players=squad(s.club).slice().sort((a,b)=>b.ovr-a.ovr);
 let planNames=Object.keys(dev.plans),intensities=Object.keys(dev.intensities);
 return '<h1>Training</h1><section class="card"><h2>Squad defaults</h2><div class="row"><label>Development plan<br><select data-dev-default="defaultPlan">'+options(planNames,d.defaultPlan)+'</select></label><label>Intensity<br><select data-dev-default="intensity">'+options(intensities,d.intensity)+'</select></label></div><p class="muted">Individual plans override the squad default. Training is applied after each matchday. Intense work develops faster and costs more fitness.</p></section>'+
 '<section class="card" style="margin-top:15px"><h2>Individual development</h2><div class="scroll"><table><thead><tr><th>Player</th><th>Plan</th><th>Intensity</th><th>Position target</th><th>Effects</th></tr></thead><tbody>'+
 players.map(p=>{
  let {r,plan,intensity}=dev.planFor(s,p),spec=dev.plans[plan];
  return '<tr><td><b>'+esc(p.name)+'</b><br><small>'+esc(p.role)+' · '+p.ovr+' OVR · '+Math.round(p.fitness)+'% fit</small></td>'+
  '<td><select data-dev-plan="'+esc(p.id)+'">'+options(['Team default',...planNames],r.plan)+'</select></td>'+
  '<td><select data-dev-intensity="'+esc(p.id)+'">'+options(['Team default',...intensities],r.intensity)+'</select></td>'+
  '<td>'+(plan==='Retrain'?'<select aria-label="Position target for '+esc(p.name)+'" data-dev-target="'+esc(p.id)+'">'+options([...new Set([r.target,...dev.targets(p)])],r.target)+'</select><br><small>'+Math.round(r.progress||0)+'% trained</small>':'—')+'</td>'+
  '<td><small>'+esc(spec.desc)+'<br><span class="gain">+ '+esc(spec.up.map(human).join(', ')||'Fitness')+'</span>'+(spec.down.length?'<br><span class="loss">− '+esc(spec.down.map(human).join(', '))+'</span>':'')+'</small></td></tr>';
 }).join('')+'</tbody></table></div></section>'+
 '<section class="card" style="margin-top:15px"><h2>Development plans</h2><div class="grid">'+planNames.map(n=>'<div><b>'+esc(n)+'</b><p class="muted">'+esc(dev.plans[n].desc)+'</p></div>').join('')+'</div><p class="muted">Attributes develop gradually. Trade-offs can lower attributes over time. Progress depends on age, intensity and potential. Plans only affect attributes the player has. Position retraining keeps the old position and makes the new one primary at 100%.</p></section>'+
 (d.lastChanges?.length?'<section class="card" style="margin-top:15px"><h2>Last training changes</h2>'+d.lastChanges.map(x=>'<p>'+esc(x)+'</p>').join('')+'</section>':'');
}
function settings(){return '<h1>Save & settings</h1><div class="card"><p>Career saves automatically in this browser.</p><div class="row"><button data-act="save">Save now</button><button data-act="export">Export career</button><label>Import career <input type="file" id="import" accept=".json"></label></div><p class="muted">Changing clubs starts a new career. Export first to keep your current save.</p><button data-act="reset">Restart career</button></div><div class="card" style="margin-top:14px"><h2>About this database</h2><p>Independent football simulation. Attributes and potential are scouting estimates on a shared global scale. 90+ elite, 86–89 world class, 82–85 strong top-league starter, 78–81 starter, 74–77 rotation, 70–73 depth. Squad sources and available statistics appear in player profiles. The exhibition league, negotiations, wages and changing values are simulated. Initial market values are sourced from Transfermarkt where available.</p><a class="link" href="https://www.uefa.com/nationalassociations/uefarankings/club/">UEFA club rankings</a></div>'}
function profile(id){let p=find(s.club,id);if(!p)return;modal='<div class="overlay"><section class="modal"><div class="row spread"><div class="eyebrow">Player profile</div><button data-act="close">Close</button></div><h2>'+esc(p.name)+'</h2><p>'+esc(p.position)+' · Age '+p.age+' · OVR '+p.ovr+' · POT '+p.potential+'</p><h3>Playstyles and traits</h3>'+[...(p.playstyles||[]),...(p.traits||[])].map(t=>'<span class="pill">'+esc(t)+'</span>').join('')+'<h3 style="margin-top:15px">Attributes</h3><div class="attrs">'+Object.entries(p.attributes||{}).map(([k,v])=>'<div class="attr">'+esc(k.replace(/([A-Z])/g,' $1'))+' <b>'+v+'</b><div class="bar"><i style="width:'+v+'%"></i></div></div>').join('')+'</div><h3 style="margin-top:15px">Season evidence</h3><p class="muted">'+esc(JSON.stringify(p.observed||{}))+'</p><small>'+esc(p.source||'Scouting estimates')+'</small></section></div>';render()}
function render(){let pages={'Overview':overview,'Squad':squadView,'Tactics':tactics,'Match':matchView,'League':leagueView,'Transfers':transfers,'Training':training,'Manager office':office,'Save & settings':settings};app.innerHTML=shell(pages[view]())}
app.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;let d=b.dataset;if(marketClick(d))return;if(d.nav){view=d.nav;modal=null;message='';render();return}if(d.talk){matchTalk(d.talk,d.choice);return}if(d.officeReply){let n=s.inbox.find(x=>x.id===d.note);message=career.applyReply(s,n,d.officeReply);save();render();return}if(d.player){profile(d.player);return}if(d.buy){let list=squad(d.from),p=list.find(x=>x.id===d.buy);if(p&&fee(p)<=s.budget){s.budget=+(s.budget-fee(p)).toFixed(1);list.splice(list.indexOf(p),1);s.rosters[s.club].push(p);message=p.name+' signed.';save();render()}return}switch(d.act){case 'start':start();return;case 'advance':advance(15);return;case 'skip':advance(90);return;case 'finish':finish();return;case 'close':modal=null;break;case 'dismiss':message='';break;case 'save':save();message='Career saved.';break;case 'reset':if(!confirm('Restart this career? Export your save first if you want to keep it.'))return;fresh(s.club);view='Overview';message='Career restarted.';break;case 'export':{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));a.download='touchline-career.json';a.click();URL.revokeObjectURL(a.href);return}}render()});
app.addEventListener('change',async e=>{let t=e.target;if(t.id==='clubSelect'){if(t.value!==s.club&&confirm('Start a new career at '+t.value+'?')){fresh(t.value);view='Overview';message='New career started.'}render();return}if(t.dataset.setting){s[t.dataset.setting]=t.value;if(t.dataset.setting==='shape'){s.xi=selectXI(s.club,s.shape);dev.config(s).roles=[];}save();render();return}if(t.dataset.instruction){dev.config(s).instructions[t.dataset.instruction]=t.value;save();render();return}if(t.dataset.roleSlot!==undefined||t.dataset.dutySlot!==undefined){let d=dev.config(s),i=+(t.dataset.roleSlot??t.dataset.dutySlot),slot=shapes[s.shape][i],r=dev.getRole(slot,d.roles[i]);d.roles[i]={name:t.dataset.roleSlot!==undefined?t.value:r.name,duty:t.dataset.dutySlot!==undefined?t.value:r.duty};save();render();return}if(t.dataset.devDefault){dev.config(s)[t.dataset.devDefault]=t.value;save();render();return}if(t.dataset.devPlan||t.dataset.devIntensity||t.dataset.devTarget){let id=t.dataset.devPlan||t.dataset.devIntensity||t.dataset.devTarget,p=find(s.club,id);if(!p)return;let r=dev.record(s,p);if(t.dataset.devPlan){r.plan=t.value}if(t.dataset.devIntensity){r.intensity=t.value}if(t.dataset.devTarget&&r.target!==t.value){r.target=t.value;r.progress=0}save();render();return}if(t.dataset.slot!==undefined){let i=+t.dataset.slot,j=s.xi.indexOf(t.value);if(j>=0)s.xi[j]=s.xi[i];s.xi[i]=t.value;save();render();return}if(t.id==='import'&&t.files[0]){try{let v=JSON.parse(await t.files[0].text());if(v.version!==1||!byName(v.club)||!v.rosters||!v.table||!shapes[v.shape]||!Array.isArray(v.xi))throw Error();s=v;career.init(s);fixtures=schedule(s.calendar.year-2026);if(!s.market){market.init(s,clubs,true);market.catchup(s,simulate)}live=null;view='Overview';save();message='Career imported.'}catch(err){message='This save could not be imported.'}render()}});
app.addEventListener('input',e=>{if(e.target.id==='search'){filter=e.target.value;let caret=e.target.selectionStart;render();let el=document.getElementById('search');el.focus();el.setSelectionRange(caret,caret)}});
render();
})();
