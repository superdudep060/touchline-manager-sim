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
 if(s.market?.version===1){if(!s.market.negotiations)s.market.negotiations={};if(!s.market.loans)s.market.loans=[];for(let c of clubs){if(!s.market.clubs[c.name]){let [prestige,budget,policy]=clubData[c.name]||[c.prestige||68,Math.max(10,Math.round((c.prestige||68)*.65)),'Market trader'];s.market.clubs[c.name]={heritage:prestige,prestige,budget,policy,trophies:0,wins:0,wageLimit:0,manager:{name:'Manager '+c.name,skill:55+Math.round((c.prestige||65)*.25),philosophy:c.style||'Pragmatic'}}}if(!s.market.clubs[c.name].manager)s.market.clubs[c.name].manager={name:'Manager '+c.name,skill:65,philosophy:c.style||'Pragmatic'};for(let p of s.rosters[c.name]||[]){let x=s.market.players[p.id];if(!x){let seed=clubs.flatMap(z=>z.players).find(z=>z.id===p.id)?.marketSeed||p.marketSeed,value=seed?.value>0?seed.value:valueEstimate(p);x=s.market.players[p.id]={value:round(value),initial:round(value),source:seed?.source||null,kind:seed?.kind||'Game estimate',wage:Math.round(5+value*1.6+Math.max(0,p.ovr-82)*2.5),years:round(1.7+rand(p.id+'contract')*3.2),form:6.7,apps:0,goals:0,assists:0,ambition:.35+rand(p.id+'ambition')*.65,loyalty:rand(p.id+'loyalty'),role:'Rotation',lastMove:-100}}if(!x.agent)x.agent={name:['Marta Costa','Elliot Marsh','Nadia El Amrani','Luca De Santis','Ravi Patel','Sophie Laurent'][Math.floor(rand(p.id+'agent')*6)],strictness:Math.round(rand(p.id+'agent-tone')*100)};if(!Number.isFinite(x.releaseClause))x.releaseClause=p.contract?.releaseClause||0}if(!s.market.clubs[c.name].wageLimit)s.market.clubs[c.name].wageLimit=Math.round((s.rosters[c.name]||[]).reduce((n,p)=>n+(s.market.players[p.id]?.wage||0),0)*1.18+80)}return}
 window.TouchlineClubs=clubs;let oldBudget=s.budget??80;
 let m={version:1,week:existing?s.day:0,clubs:{},players:{},bids:[],news:[],scouted:{},negotiations:{},loans:[],cup:null};
 for(let c of clubs){
  let [prestige,budget,policy]=clubData[c.name]||[75,40,'Market trader'];
  let cash=c.name===s.club&&existing?Math.max(0,budget+oldBudget-80):budget;
  m.clubs[c.name]={heritage:prestige,prestige,budget:round(cash),policy,trophies:0,wins:0,manager:{name:['Alex Rowe','Nico Vidal','Samira Lowe','Tomas Vale','Jules Martin','Elliot Byrne'][Math.floor(rand(c.name+'manager')*6)],skill:55+Math.floor(rand(c.name+'skill')*35),philosophy:c.players[0]?.traits?.[0]||'Pragmatic',formation:undefined}};
  for(let p of s.rosters[c.name]||[]){
   let seed=clubs.flatMap(x=>x.players).find(x=>x.id===p.id)?.marketSeed||p.marketSeed;
   let value=seed?.value>0?seed.value:valueEstimate(p);
   m.players[p.id]={value:round(value),initial:round(value),source:seed?.source||null,kind:seed?.kind||'Game estimate',
    wage:Math.round(5+value*1.6+Math.max(0,p.ovr-82)*2.5),
    years:round(1.7+rand(p.id+'contract')*3.2),form:6.7,apps:0,goals:0,assists:0,
    ambition:.35+rand(p.id+'ambition')*.65,loyalty:rand(p.id+'loyalty'),agent:{name:['Marta Costa','Elliot Marsh','Nadia El Amrani','Luca De Santis','Ravi Patel','Sophie Laurent'][Math.floor(rand(p.id+'agent')*6)],strictness:Math.round(rand(p.id+'agent-tone')*100)},role:'Rotation',lastMove:-100};
  }
 }
 for(let c of clubs){
  let wages=(s.rosters[c.name]||[]).reduce((n,p)=>n+m.players[p.id].wage,0);
  m.clubs[c.name].wageLimit=Math.round(wages*1.18+80);
 }
 let country=clubs.find(c=>c.name===s.club)?.country,seeded=clubs.filter(c=>c.country===country).slice().sort((a,b)=>m.clubs[b.name].prestige-m.clubs[a.name].prestige).map(c=>c.name);
 m.cup={remaining:seeded.slice(0,12),preliminary:seeded.slice(12),round:0,champion:null};
 s.market=m;s.budget=m.clubs[s.club].budget;
 addNews(s,'Transfer department ready. Published market values are starting estimates for this career.');
}
function addNews(s,text,meta={}){s.market.news.unshift({week:s.market.week,text,...meta});s.market.news=s.market.news.slice(0,100)}
function transferNotice(s,text,type,p,meta={}){if(!s.inbox)return null;let n=window.TouchlineCareer.notice(s,text,type,p);Object.assign(n,meta);return n}
function registerPlayer(s,p){
 let value=valueEstimate(p);
 s.market.players[p.id]={value,initial:value,source:null,kind:'Game estimate',wage:Math.round(5+value*1.6+Math.max(0,p.ovr-82)*2.5),years:4,form:6.7,apps:0,goals:0,assists:0,ambition:.75,loyalty:.5,role:'Prospect',lastMove:-100};
 return s.market.players[p.id];
}
function owner(s,id){return Object.keys(s.rosters).find(c=>s.rosters[c].some(p=>p.id===id))}
function player(s,c,id){return s.rosters[c]?.find(p=>p.id===id)}
function payroll(s,c){return s.rosters[c].reduce((n,p)=>n+(s.market.players[p.id]?.wage||0),0)}
function windowOpen(s){let day=s.calendar?.day;return Number.isFinite(day)?day<42||(day>=168&&day<203):s.day<8||(s.day>=18&&s.day<24)}
function expectedRole(s,to,p){
 let same=s.rosters[to].filter(x=>x.role===p.role).sort((a,b)=>b.ovr-a.ovr);
 let better=same.filter(x=>x.ovr>=p.ovr+2).length;
 return better===0&&p.ovr>=84?'Star':better===0?'Important':p.age<=21&&better>=2?'Prospect':better>=2?'Rotation':'Important';
}
function demand(s,p){let x=s.market.players[p.id];return Math.max(3,Math.round(x.wage*(1.06+x.ambition*.12)*(1+(x.agent?.strictness||0)/100*.08)))}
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
 let scoutBoost=to===s.club?(s.staff?.scout?.skill||0)*.035+(s.staff?.scout?.focus==='Recruitment'?.8:0):0;
 let rw={'Star':4,'Important':2,'Rotation':-1,'Prospect':p.age<=21?1:-5};
 let shortfall=roleWeight[role]<roleWeight[wanted]-.06?-5:roleWeight[role]>roleWeight[wanted]+.08?-7:0;
 return 50+(dest.prestige-origin.prestige)*x.ambition*.70+(wage/demand(s,p)-1)*20+(rw[role]||0)+shortfall-x.loyalty*3+(x.wantsMove?9:0)+scoutBoost;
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
 let options=Object.keys(m.clubs).filter(c=>c!==from&&(c!==s.club||from===s.club)).map(c=>{
  let q=quote(s,from,p,c),w=Math.round(q.wage*(1.02+rand(k+c+'w')*.20)),fee=round(q.ask*(.98+rand(k+c+'f')*.20));
  let role=q.role,score=interest(s,p,from,c,w,role);
  return {c,fee,wage:w,role,score,priority:score+rand(k+c)*8};
 }).filter(b=>canAfford(s,b.c,p,b.fee,b.wage)&&b.score>=43).sort((a,b)=>b.priority-a.priority);
 let count=rand(k+'count')<.35?0:rand(k+'count')<.80?1:2;
 for(let b of options.slice(0,count))m.bids.push({player:p.id,from,to:b.c,fee:b.fee,wage:b.wage,role:b.role,score:b.score,status:'Open',expires:m.week+2});
}
function complete(s,from,to,p,fee,wage,role,contractYears=4,terms={}){
 if(!player(s,from,p.id)||from===to||!available(s,from,p)||!canAfford(s,to,p,fee,wage))return {ok:false,text:'The deal is no longer affordable or the squad cannot release this player.'};
 let m=s.market,x=m.players[p.id];
 s.rosters[from].splice(s.rosters[from].findIndex(q=>q.id===p.id),1);s.rosters[to].push(p);
 let sellOn=x.futureSellOn,owed=sellOn?round(fee*(sellOn.percent||0)/100):0;m.clubs[to].budget=round(m.clubs[to].budget-fee);m.clubs[from].budget=round(m.clubs[from].budget+fee-owed);if(owed&&m.clubs[sellOn.club])m.clubs[sellOn.club].budget=round(m.clubs[sellOn.club].budget+owed);
 x.wage=wage;x.years=contractYears;x.role=role;x.lastMove=m.week;p.contract={...(p.contract||{}),years:contractYears,releaseClause:x.releaseClause,agent:x.agent?.name||p.contract?.agent||null,clauses:[...(p.contract?.clauses||[]),...(x.futureSellOn?[{type:"Sell-on",club:x.futureSellOn.club,percent:x.futureSellOn.percent}]:[])]};x.form=6.7;x.listing=null;x.releaseClause=Number(terms.releaseClause)||0;x.futureSellOn=Number(terms.sellOn)>0?{club:from,percent:Math.min(30,Number(terms.sellOn))}:null;
 for(let b of active(s,p.id))b.status=b.to===to?'Accepted':'Closed';
 s.budget=m.clubs[s.club].budget;
 addNews(s,p.name+' joined '+to+' from '+from+' for €'+fee.toFixed(1)+'m.');
 return {ok:true,text:p.name+' signed for €'+fee.toFixed(1)+'m.'};
}
function negotiate(s,from,p,to,fee,wage,role,preview=false,contractYears=4,terms={}){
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
 return complete(s,from,to,p,fee,wage,role,contractYears,terms);
}
function talkKey(from,p,to){return from+'|'+p.id+'|'+to}
function responseDays(s,from,p,stage,role){
 let profile=stage==='fee'?(s.market.clubs[from]?.policy||'Market trader'):null,base=stage==='fee'?({'Protective':3,'Developer':2,'Market trader':2,'Financially focused':1}[profile]||2):1+Math.floor((s.market.players[p.id]?.ambition||.5)*2);
 let top=s.rosters[from].slice().sort((a,b)=>b.ovr-a.ovr).findIndex(x=>x.id===p.id);
 if(top===0)base+=2;else if(top<3)base++;
 if(stage==='fee'&&s.market.players[p.id].years>3)base++;
 if(stage==='wage'&&s.market.players[p.id].loyalty>.78)base++;
 if(stage==='wage'&&role==='Star')base=Math.max(1,base-1);
 return Math.max(1,Math.min(7,base));
}
function openTalk(s,from,p,to,type='Permanent'){
 if(!s.market.negotiations)s.market.negotiations={};
 let key=talkKey(from,p,to),talk=s.market.negotiations[key];
 if(!talk||!talk.from||['signed','cancelled'].includes(talk.stage))talk=s.market.negotiations[key]={key,week:s.market.week,count:0,from,to,player:p.id,type,stage:'fee',role:expectedRole(s,to,p),fee:null,wage:null,pending:null,reply:''};
 return talk;
}
function talkFor(s,from,id,to){return s.market.negotiations[talkKey(from,{id},to)]}
function submitFee(s,from,p,to,amount,type='Permanent'){
 if(!windowOpen(s))return {ok:false,text:'The transfer window is closed.'};
 if(!Number.isFinite(amount)||amount<0)return {ok:false,text:'Enter a valid transfer fee.'};
 let t=openTalk(s,from,p,to,type);
 if(t.pending)return {ok:false,text:'The other club has not responded yet.'};
 if(t.stage!=='fee')return {ok:false,text:'The club fee stage is already complete.'};
 let days=responseDays(s,from,p,'fee',t.role);
 t.pending={stage:'fee',amount,readyAt:s.calendar.total+days};t.reply='Your '+(type==='Loan'?'loan offer':'transfer fee offer')+' is with the club. Their response is expected in '+days+' days.';
 return {ok:true,days,text:t.reply};
}
function submitWage(s,from,p,to,amount,role,years=4){
 if(!windowOpen(s))return {ok:false,text:'The transfer window is closed.'};
 if(!Number.isFinite(amount)||amount<0||!roles.includes(role)||!Number.isFinite(years)||years<1||years>5)return {ok:false,text:'Enter a valid wage, contract length and squad role.'};
 let t=openTalk(s,from,p,to);
 if(t.pending)return {ok:false,text:'The player has not responded yet.'};
 if(t.stage!=='wage')return {ok:false,text:'The transfer fee still needs to be agreed.'};
 let days=responseDays(s,from,p,'wage',role);
 t.pending={stage:'wage',amount,role,years,readyAt:s.calendar.total+days};t.reply='Your wage, contract length and playing role offer is with the player. Expect a response in '+days+' days.';
 return {ok:true,days,text:t.reply};
}
function advanceTalks(s){
 for(let t of Object.values(s.market.negotiations||{})){
  let pending=t?.pending;if(!pending||pending.readyAt>s.calendar.total)continue;
  let p=player(s,t.from,t.player);
  if(!p||!windowOpen(s)){t.stage='cancelled';t.pending=null;t.reply='The transfer window closed before the talks finished.';continue}
  let q=quote(s,t.from,p,t.to);t.pending=null;
  if(pending.stage==='fee'){
   let min=t.type==='Loan'?Math.max(.2,round(q.min*.16)):q.min*(1+Math.min(.06,(t.count||0)*.015));
   if(pending.amount>=min){t.fee=pending.amount;t.stage='wage';t.reply='The club accepted your '+(t.type==='Loan'?'loan fee':'transfer fee')+'. Now negotiate the player’s wages and squad role.'}
   else if(pending.amount>=min*.62){t.counterFee=round(min*(1.04+Math.min(.12,(t.count||0)*.02)));t.stage='fee';t.count=(t.count||0)+1;t.reply='The club rejected your offer and made a counteroffer. You can edit the next offer yourself.'}
   else{t.stage='fee';t.count=(t.count||0)+1;t.reply='The club rejected the offer as too low. It may take longer to consider your next approach.'}
  }else{
   let score=interest(s,p,t.from,t.to,pending.amount,pending.role);
   let target=q.wage*(s.market.players[p.id].wantsMove?.9:1);
   let rivals=active(s,p.id).filter(b=>b.to===t.to?false:true);
   if(!canAfford(s,t.to,p,t.type==='Loan'?t.fee:t.fee,pending.amount)){
    t.stage='wage';t.reply='That wage offer exceeds your current wage budget. Rework the offer or budget.';
   }else if(pending.amount<target){
    t.counterWage=Math.ceil(target*1.04);t.stage='wage';t.count=(t.count||0)+1;t.reply='The player turned down the wage offer and requested improved terms.';
   }else if(score<42||rivals.length&&score<=rivals.sort((a,b)=>b.score-a.score)[0].score+1){
    t.counterWage=Math.ceil(Math.max(target,pending.amount+target*.08));t.stage='wage';t.count=(t.count||0)+1;t.reply='The player is weighing a stronger rival offer. Improve the wage or squad role.';
  }else{t.wage=pending.amount;t.role=pending.role;t.years=pending.years||4;t.stage='ready';t.reply='The player accepted the wages, contract length and squad role. Review the completed terms before confirming.'}
  }
   addNews(s,t.reply,{type:'negotiation',player:p?.name||'',club:t.from});
   if(t.to===s.club&&!s.inbox.some(n=>n.status==='Open'&&n.negotiationKey===t.key))transferNotice(s,t.reply,'transfer-negotiation',p,{negotiationKey:t.key,from:t.from});
 }
}
function completeLoan(s,from,to,p,fee,wage,role,days=90,terms={}){
 if(!player(s,from,p.id)||from===to||!available(s,from,p)||!canAfford(s,to,p,fee,wage))return {ok:false,text:'The loan is no longer affordable or the player cannot move.'};
 let m=s.market,x=m.players[p.id],originalWage=x.wage,originalRole=x.role;
 s.rosters[from].splice(s.rosters[from].findIndex(q=>q.id===p.id),1);s.rosters[to].push(p);
 m.clubs[to].budget=round(m.clubs[to].budget-fee);m.clubs[from].budget=round(m.clubs[from].budget+fee);
 x.wage=wage;x.role=role;x.lastMove=m.week;x.form=6.7;x.listing=null;
 let loan={id:'loan-'+p.id+'-'+m.week,player:p.id,name:p.name,from,to,fee,wage,originalWage,originalRole,start:s.calendar.total,end:s.calendar.total+days,status:'Active',purchaseOption:Math.max(0,Number(terms.purchaseOption)||0),purchaseObligation:Math.max(0,Number(terms.purchaseObligation)||0)};
 m.loans.push(loan);for(let b of active(s,p.id))b.status=b.to===to?'Accepted':'Closed';s.budget=m.clubs[s.club].budget;
 addNews(s,p.name+' joined '+to+' on loan from '+from+'.');
 return {ok:true,text:p.name+' joined on loan for '+days+' days.'};
}
function processLoans(s){
 for(let l of s.market.loans||[])if(l.status==='Active'&&l.end<=s.calendar.total){
  let p=player(s,l.to,l.player);
  if(!p){l.status='Ended';continue}
  if(s.rosters[l.from].length>=34){l.end=s.calendar.total+7;continue}
  s.rosters[l.to].splice(s.rosters[l.to].findIndex(x=>x.id===p.id),1);s.rosters[l.from].push(p);
  let x=s.market.players[p.id];x.wage=l.originalWage;x.role=l.originalRole;x.lastMove=s.market.week;l.status='Returned';l.returned=s.calendar.total;
  addNews(s,p.name+' returned to '+l.from+' after the loan.');
 }
}
function exerciseLoanOption(s,id){let l=(s.market.loans||[]).find(x=>x.id===id&&x.status==='Active'&&x.to===s.club),p=l&&player(s,l.to,l.player);if(!l||!p||!l.purchaseOption)return {ok:false,text:'This loan has no purchase option.'};let fee=l.purchaseOption;if(!canAfford(s,s.club,p,fee,s.market.players[p.id]?.wage||0))return {ok:false,text:'The purchase exceeds your available budget or squad limit.'};s.rosters[l.to].splice(s.rosters[l.to].findIndex(x=>x.id===p.id),1);s.rosters[s.club].push(p);s.market.clubs[s.club].budget=round(s.market.clubs[s.club].budget-fee);s.market.clubs[l.from].budget=round(s.market.clubs[l.from].budget+fee);s.market.players[p.id].lastMove=s.market.week;s.market.players[p.id].years=3;l.status='Purchased';l.returned=s.calendar.total;addNews(s,p.name+' completed a permanent move from loan for €'+fee.toFixed(1)+'m.');return {ok:true,text:p.name+' signed permanently from loan.'}}
function incoming(s){return s.market.bids.filter(b=>b.from===s.club&&b.status==='Open'&&b.expires>s.market.week)}
function bidKey(b){return [b.player,b.to,b.expires,b.fee].join('|')}
function notifyIncoming(s){for(let b of incoming(s)){let key=bidKey(b);if(s.inbox.some(n=>n.bidKey===key))continue;let p=player(s,b.from,b.player);if(p)transferNotice(s,b.to+' have made a '+(b.type==='Loan'?'loan offer':'transfer offer')+' of €'+b.fee.toFixed(1)+'m for '+p.name+'. They propose €'+b.wage+'k per week'+(b.type==='Loan'?' for '+(b.days||90)+' days':'')+' and the offer expires in '+(b.expires-s.market.week)+' matchdays.','transfer-bid',p,{bidKey:key,from:b.from})}}
function respond(s,index,accept){
 let b=s.market.bids[index];if(!b||b.status!=='Open'||b.expires<=s.market.week||b.from!==s.club)return {ok:false,text:'This offer has expired.'};
 if(accept&&!windowOpen(s)){b.status='Expired';return {ok:false,text:'The transfer window has closed.'}}
 if(!accept){b.status='Rejected';return {ok:true,text:'Offer declined.'}}
 let p=player(s,b.from,b.player);if(!p)return {ok:false,text:'Player has already moved.'};
 return b.type==='Loan'?completeLoan(s,b.from,b.to,p,b.fee,b.wage,b.role,b.days||90):complete(s,b.from,b.to,p,b.fee,b.wage,b.role);
}
function allocate(s,amount){
 // Positive amounts move transfer funds into an annual wage allowance.
 if(!Number.isFinite(amount)||Math.abs(amount)>1000)return {ok:false,text:'Enter a valid amount in millions.'};
 let c=s.market.clubs[s.club],weekly=Math.round(amount*1000/52),cash=round(c.budget-amount),limit=c.wageLimit+weekly;
 if(cash<0||limit<payroll(s,s.club))return {ok:false,text:'The allocation would exceed available funds or reduce wages below commitments.'};
 c.budget=cash;c.wageLimit=limit;s.budget=cash;return {ok:true,text:'Club budgets updated.'};
}
function cupRound(s,simulate,day=s.day){
 let clubs=window.TouchlineClubs,cup=s.market.cup,weeks=window.TouchlineWorld?window.TouchlineWorld.schedule(0,window.TouchlineWorld.leagueClubs(s.club,s,clubs)).length:38,cupDays=[.08,.22,.4,.58,.76,.96].map(p=>Math.floor((weeks-1)*p));if(cup.champion||!cupDays.includes(day))return;
 let entrants=cup.round===0?cup.preliminary:cup.remaining;
 let winners=[];
 for(let i=0;i<entrants.length;i+=2){
  let a=entrants[i],b=entrants[i+1];if(!b){winners.push(a);continue}
  let r=simulate(a,b,false),win=r.hg===r.ag?(rand(s.market.week+a+b)>.5?a:b):r.hg>r.ag?a:b;
  winners.push(win);
  if(a!==s.club&&b!==s.club)window.TouchlineCareer.recordMatches(s,[{...r,h:a,a:b}]);
  if(a===s.club||b===s.club){r.competition='Domestic Cup';addNews(s,'Cup: '+a+' '+r.hg+'–'+r.ag+' '+b+'. '+win+' advance.');window.TouchlineWorld.record(s,r);window.TouchlineWorld.marketUpdate(s,clubs,r.performances||[]);window.TouchlineCareer.afterRound(s,[r],{competition:'Domestic Cup',advanceCalendar:false});s.history.push({h:r.h,a:r.a,hg:r.hg,ag:r.ag,day:s.day,cup:'Domestic Cup',shots:r.shots,stats:r.stats,events:(r.events||[]).map(e=>({m:e.m,kind:e.kind,club:e.club,playerId:e.playerId,assistId:e.assistId,xG:e.xG,x:e.x,y:e.y,text:e.text})).slice(0,80)})}
 }
 cup.remaining=cup.round===0?cup.remaining.concat(winners):winners;cup.round++;
 if(cup.remaining.length===1){cup.champion=cup.remaining[0];s.market.clubs[cup.champion].trophies++;addNews(s,cup.champion+' won '+(window.TouchlineWorld?.leagueFor(s.club,s)?.country||'National')+' Cup.')}
}
function catchup(s,simulate){let weeks=window.TouchlineWorld?window.TouchlineWorld.schedule(0,window.TouchlineWorld.leagueClubs(s.club,s,clubs)).length:38;for(let day of [.08,.22,.4,.58,.76,.96].map(p=>Math.floor((weeks-1)*p)))if(day<=s.day)cupRound(s,simulate,day)}
function nextSeason(s,clubs){
 let country=clubs.find(c=>c.name===s.club)?.country,ordered=clubs.filter(c=>c.country===country).slice().sort((a,b)=>(s.market.clubs[b.name]?.prestige||0)-(s.market.clubs[a.name]?.prestige||0));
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
 let seasonWeeks=window.TouchlineWorld?window.TouchlineWorld.schedule(0,window.TouchlineWorld.leagueClubs(s.club,s,clubs)).length:38;if(s.day===seasonWeeks){
  let champion=Object.entries(s.table).sort((a,b)=>b[1].pts-a[1].pts||(b[1].gf-b[1].ga)-(a[1].gf-a[1].ga))[0][0];
  m.clubs[champion].trophies++;m.clubs[champion].prestige=Math.min(99,m.clubs[champion].prestige+2);
  addNews(s,champion+' won '+(window.TouchlineWorld?.leagueFor(s.club,s)?.name||'the league')+'.');
 }
 // The rest of the league moves too: renewals, unsettled stars and academy growth.
 for(let c of Object.keys(s.rosters).filter(n=>n!==s.club))if(rand(c+'world-pulse'+m.week)<.075){let team=s.rosters[c],renewals=team.filter(p=>(m.players[p.id]?.years||4)<1.4).sort((a,b)=>b.ovr-a.ovr),young=team.filter(p=>p.age<=22&&p.ovr<p.potential).sort((a,b)=>b.potential-a.potential),bench=team.filter(p=>p.ovr>=82&&!results.some(r=>r.lineups?.some(l=>l.club===c&&l.players?.includes(p.id))));let action=rand(c+'world-kind'+m.week);if(action<.4&&renewals.length){let p=renewals[0],x=m.players[p.id];x.years=round(2.2+rand(p.id+m.week)*2);x.wage=Math.round(x.wage*1.08);addNews(s,c+' agreed a new contract with '+p.name+'.',{club:c,player:p.name})}else if(action<.74&&young.length){let p=young[0],gain=rand(p.id+'growth'+m.week)>.7?1:0;p.ovr=Math.min(p.potential,p.ovr+gain);if(gain&&m.players[p.id])m.players[p.id].value=round(m.players[p.id].value*1.035);addNews(s,c+' academy report: '+p.name+' is progressing in first-team training.',{club:c,player:p.name})}else if(bench.length){let p=bench[0];m.players[p.id].wantsMove=true;addNews(s,p.name+' is weighing their future at '+c+' after limited first-team minutes.',{club:c,player:p.name})}}
 // Resolve AI offers after a short decision period. Human-owned players require approval.
 let due=m.bids.filter(b=>b.status==='Open'&&b.expires<=m.week);
 for(let b of due){
  if(b.from===s.club||!windowOpen(s)){b.status='Expired';continue}
  let p=player(s,b.from,b.player);if(!p){b.status='Closed';continue}
  let q=quote(s,b.from,p,b.to);
  if(b.fee>=q.min&&b.wage>=q.wage&&b.score>=42){let result=complete(s,b.from,b.to,p,b.fee,b.wage,b.role);if(!result.ok)b.status='Expired'}else b.status='Rejected';
 }
 if(windowOpen(s)){
  let candidates=Object.keys(s.rosters).flatMap(c=>s.rosters[c].filter(p=>p.ovr>=75).map(p=>({c,p,k:rand(p.id+m.week+'target')}))).sort((a,b)=>a.k-b.k).slice(0,28);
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
  s.budget=m.clubs[s.club].budget;notifyIncoming(s);
}
 return {init,quote,negotiate,complete,advance,survey,active,incoming,notifyIncoming,bidKey,respond,allocate,owner,player,payroll,windowOpen,policies,roles,demand,interest,catchup,nextSeason,registerPlayer,openTalk,talkFor,submitFee,submitWage,advanceTalks,completeLoan,processLoans,exerciseLoanOption};
})();
