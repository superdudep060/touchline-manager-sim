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
 if(s.market?.version===1){if(!s.market.negotiations)s.market.negotiations={};if(!s.market.loans)s.market.loans=[];for(let c of clubs)if(s.market.clubs?.[c.name]&&!s.market.clubs[c.name].manager)s.market.clubs[c.name].manager={name:'Manager '+c.name,skill:65,philosophy:c.style||'Pragmatic'};return}
 let oldBudget=s.budget??80;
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
    ambition:.35+rand(p.id+'ambition')*.65,loyalty:rand(p.id+'loyalty'),role:'Rotation',lastMove:-100};
  }
 }
 for(let c of clubs){
  let wages=(s.rosters[c.name]||[]).reduce((n,p)=>n+m.players[p.id].wage,0);
  m.clubs[c.name].wageLimit=Math.round(wages*1.18+80);
 }
 let country=byName(s.club)?.country,seeded=clubs.filter(c=>c.country===country).slice().sort((a,b)=>m.clubs[b.name].prestige-m.clubs[a.name].prestige).map(c=>c.name);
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
 x.wage=wage;x.years=contractYears;x.role=role;x.lastMove=m.week;x.form=6.7;x.listing=null;x.releaseClause=Number(terms.releaseClause)||0;x.futureSellOn=Number(terms.sellOn)>0?{club:from,percent:Math.min(30,Number(terms.sellOn))}:null;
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
 let cup=s.market.cup,weeks=window.TouchlineWorld?window.TouchlineWorld.schedule(0,window.TouchlineWorld.leagueClubs(s.club,s,clubs)).length:38,cupDays=[.08,.22,.4,.58,.76,.96].map(p=>Math.floor((weeks-1)*p));if(cup.champion||!cupDays.includes(day))return;
 let entrants=cup.round===0?cup.preliminary:cup.remaining;
 let winners=[];
 for(let i=0;i<entrants.length;i+=2){
  let a=entrants[i],b=entrants[i+1];if(!b){winners.push(a);continue}
  let r=simulate(a,b,false),win=r.hg===r.ag?(rand(s.market.week+a+b)>.5?a:b):r.hg>r.ag?a:b;
  winners.push(win);
  if(a===s.club||b===s.club)addNews(s,'Cup: '+a+' '+r.hg+'–'+r.ag+' '+b+'. '+win+' advance.');
 }
 cup.remaining=cup.round===0?cup.remaining.concat(winners):winners;cup.round++;
 if(cup.remaining.length===1){cup.champion=cup.remaining[0];s.market.clubs[cup.champion].trophies++;addNews(s,cup.champion+' won '+(window.TouchlineWorld?.leagueFor(s.club,s)?.country||'National')+' Cup.')}
}
function catchup(s,simulate){let weeks=window.TouchlineWorld?window.TouchlineWorld.schedule(0,window.TouchlineWorld.leagueClubs(s.club,s,clubs)).length:38;for(let day of [.08,.22,.4,.58,.76,.96].map(p=>Math.floor((weeks-1)*p)))if(day<=s.day)cupRound(s,simulate,day)}
function nextSeason(s,clubs){
 let country=byName(s.club)?.country,ordered=clubs.filter(c=>c.country===country).slice().sort((a,b)=>(s.market.clubs[b.name]?.prestige||0)-(s.market.clubs[a.name]?.prestige||0));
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

(function(){
'use strict';
const market=window.TouchlineMarket;
const dev=window.TouchlineDevelopment;
const career=window.TouchlineCareer;
const world=window.TouchlineWorld;
const clubs=world.makeClubs(window.FOOTBALL_DB.clubs);
const app=document.getElementById('app'), key='touchline-manager-v1';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const byName=n=>clubs.find(c=>c.name===n);
const money=n=>'€'+Number(n).toFixed(1)+'m';
const pos=p=>p.role||(/GK/.test(p.position)?'GK':/CB/.test(p.position)?'CB':/LB|RB|WB/.test(p.position)?'FB':/DM/.test(p.position)?'DM':/CM|MF/.test(p.position)?'CM':/ST|CF|FW/.test(p.position)?'ST':/LW|RW|W/.test(p.position)?'W':'AM');
const ovr=p=>p.ovr;
const shapes={'4-3-3':['GK','FB','CB','CB','FB','DM','CM','CM','W','ST','W'],'4-2-3-1':['GK','FB','CB','CB','FB','DM','CM','W','AM','W','ST'],'3-4-3':['GK','CB','CB','CB','FB','CM','CM','FB','W','ST','W'],'4-4-2':['GK','FB','CB','CB','FB','W','CM','CM','W','ST','ST']};
let s=null,view='Overview',modal=null,live=null,filter='',message='',selectedInboxId=null,officeTab='Inbox',setupMode=false,hasSavedCareer=false,calendarBusy=false,calendarProgress={done:0,total:0,label:''};
function squad(c){return s.rosters[c]||[]}
function availableForMatch(p){let total=s.calendar?.total??0,holiday=s.people?.holiday?.[p.id]||0,injury=s.people?.injury?.[p.id]?.until||0,suspended=(s.people?.suspension?.[p.id]||0)>0;return holiday<=total&&injury<=total&&!suspended}
function selectXI(c,shape,pool=null){
 let available=(pool||squad(c)).filter(availableForMatch);
 let used=new Set();
 return shapes[shape].map((slot,index)=>{
  let pool=available.filter(p=>!used.has(p.id)&&(slot==='GK')===dev.positions(p).has('GK'));
  if(!pool.length&&slot!=='GK')pool=available.filter(p=>!used.has(p.id)&&!dev.positions(p).has('GK'));
  pool.sort((a,b)=>{
   let role=dev.config(s).roles[index]||dev.defaultRole(slot);
   let quality=p=>{let learned=s.people.familiarity?.[p.id]?.[slot]||0,form=(s.market?.players[p.id]?.form??6.7)+(career.mood(s,p.id)-68)*.035;
    return dev.playerRole(p,slot,role,form,learned).quality*.58+p.ovr*.32+(p.fitness??80)*.1};
   return quality(b)-quality(a);
  });
  let p=pool[0];if(p)used.add(p.id);return p?.id;
 }).filter(Boolean);
}
function aiTactics(club,opponent,scoreDiff=0,minute=0){let info=byName(club),style=(info?.style||'Balanced').toLowerCase(),manager=s.market?.clubs?.[club]?.manager||{},shape=manager.formation||'4-3-3',press='Standard',mentality='Balanced',build='Mixed',transition='Balanced',line='Standard';if(/low block|deep|defensive|protect/.test(style)){shape='4-2-3-1';press='Low';mentality='Defensive';line='Deep'}else if(/counter|direct|fast transition/.test(style)){shape='4-4-2';transition='Counter';line='Standard'}else if(/wide|wing|overlap/.test(style)){shape='3-4-3';build='Mixed'}else if(/possession|short pass|control/.test(style)){shape='4-3-3';build='Short';press='Standard'}else if(/high press|gegenpress|attacking/.test(style)){shape='4-3-3';press='High';mentality='Attacking';line='High'}let observed=s.world?.tactics;if(club!==s.club&&observed?.matches>=3&&manager.skill>=70){if(observed.press/observed.matches>.55){transition='Counter';line='Deep'}if(observed.possession/observed.matches>.55)press='High';if(observed.counter/observed.matches>.35){line='Deep';shape='4-2-3-1'}}if(minute>56&&scoreDiff<0){mentality='Attacking';press='High';if(shape==='4-2-3-1')shape='4-3-3'}else if(minute>70&&scoreDiff>0){mentality='Defensive';press='Low';line='Deep';if(shape==='3-4-3')shape='4-4-2'}return {shape,press,mentality,instructions:{width:/wide|wing/.test(style)?'Wide':'Standard',build,line,transition},identity:manager.philosophy||style}}
function schedule(seed=0,teams=clubs){return world.schedule(seed,teams)}
let fixtures=[],matchTimer=null;
const academyFirst=['Luca','Mateo','Jude','Ethan','Noah','Rafael','Gabriel','Theo','Milo','Enzo','Amir','Leo','Nico','Oscar','Ibrahim','Kai','Daniel','Santiago','Tomas','Alex'];
const academyLast=['Silva','Costa','Marin','Vega','Moretti','Novak','Diallo','Bennett','Rossi','Kovac','Santos','Reyes','Mori','Petrov','Ndiaye','Fischer','Fernandez','Pereira','Hughes','Conti'];
function initBackroom(st){if(st.staff)return;let names={assistant:['Marco Vieri','Daniel Hart','Paulo Mendes','Luis Navarro'],scout:['Tomás Weber','Amadou Fall','Nicolás Pereira','Jamie Clarke'],physio:['Dr. Elena Rossi','Dr. Samira Khan','Dr. Miguel Costa','Dr. Hannah Weiss']};st.staff={};for(let [k,list] of Object.entries(names)){let skill=58+Math.floor(Math.random()*29);st.staff[k]={name:list[Math.floor(Math.random()*list.length)],skill,focus:k==='assistant'?'Balanced':k==='scout'?'Recruitment':'Recovery',training:skill,summary:k==='assistant'?'Turns training time into technical, tactical and youth development.':k==='scout'?'Finds talent and improves the club’s pull in recruitment.':'Manages recovery time and player availability.'}}}
function generateIntake(st,count=9,label='Annual intake'){let youth=st.academy||(st.academy={players:[],intakes:[],nextIntake:st.calendar.year+1}),club=byName(st.club),roles=['GK','CB','FB','DM','CM','AM','W','ST'],batch=[];for(let i=0;i<count;i++){let role=roles[Math.floor(Math.random()*roles.length)],pool=club.players.filter(p=>p.role===role),base=pool[Math.floor(Math.random()*Math.max(1,pool.length))]||club.players[Math.floor(Math.random()*club.players.length)],age=15+Math.floor(Math.random()*4),id='y-'+st.club.toLowerCase().replace(/[^a-z0-9]/g,'')+'-'+st.calendar.year+'-'+Math.random().toString(36).slice(2,8),potential=Math.min(91,Math.max(63,68+Math.floor(Math.random()*20)+Math.round((st.staff.scout.skill-65)*.08)+(st.staff.scout.focus==='Youth discovery'?3:0))),ovr=Math.min(potential-5,48+Math.floor(Math.random()*13)+(age-15)*2),name=academyFirst[Math.floor(Math.random()*academyFirst.length)]+' '+academyLast[Math.floor(Math.random()*academyLast.length)],attributes=JSON.parse(JSON.stringify(base.attributes||{}));for(let k of Object.keys(attributes))attributes[k]=Math.max(34,Math.min(78,attributes[k]-12+Math.floor(Math.random()*9)));let positions={GK:'GK',CB:'CB',FB:'LB,RB',DM:'DM',CM:'CM',AM:'AM,AMC',W:'LW,RW',ST:'ST'};let p={id,name,role,position:positions[role],age,ovr,potential,fitness:90,attributes,playstyles:(base.playstyles||[]).slice(0,1),traits:(base.traits||[]).slice(0,1),sourceNote:'Generated by the '+club.name+' youth academy. Potential and development are uncertain.',academyYear:st.calendar.year,isYouth:true};career.personalityFor(p);youth.players.push(p);batch.push(p)}youth.intakes.push({year:st.calendar.year,label,count:batch.length,players:batch.map(p=>p.id)});career.notice(st,'Youth academy intake: '+batch.length+' new prospects have arrived for assessment.','wonderkid',batch.slice().sort((a,b)=>b.potential-a.potential)[0]);return batch}
function ensureCareerSystems(st){world.ensure(st,clubs);initBackroom(st);if(!st.academy){st.academy={players:[],intakes:[],nextIntake:st.calendar.year+1};generateIntake(st,9,'Opening intake')}else{st.academy.players||=[];st.academy.intakes||=[]}}
function academyPage(){let ps=(s.academy?.players||[]).slice().sort((a,b)=>b.potential-a.potential),avg=ps.length?Math.round(ps.reduce((n,p)=>n+p.potential,0)/ps.length):0;return '<div class="eyebrow">Player pathway · '+esc(career.date(s))+'</div><h1>Youth academy</h1><p class="muted">A new intake of nine fictional prospects arrives every season. Training, playing time and staff shape how they grow. Potential is a ceiling estimate, not a promise.</p><div class="grid">'+[['Academy players',ps.length],['Average potential',avg],['Next intake','Season '+(s.calendar.year+1)],['Youth coach',s.staff.assistant.skill+' / 100']].map(([a,b])=>'<section class="card"><small>'+a+'</small><div class="number">'+esc(b)+'</div></section>').join('')+'</div><section class="card scroll" style="margin-top:14px"><h2>Academy squad</h2><table><tr><th>Prospect</th><th>Age</th><th>Position</th><th>OVR</th><th>Potential</th><th>Development plan</th><th></th></tr>'+ps.map(p=>{let r=dev.record(s,p);return '<tr><td><button data-player="'+esc(p.id)+'">'+esc(p.name)+'</button></td><td>'+p.age+'</td><td>'+esc(p.position)+'</td><td>'+p.ovr+'</td><td>'+p.potential+'</td><td><select data-dev-plan="'+esc(p.id)+'">'+options(Object.keys(dev.plans),r.plan==='Team default'?dev.config(s).defaultPlan:r.plan)+'</select></td><td><button data-youth="promote" data-id="'+esc(p.id)+'">Promote</button> <button data-youth="release" data-id="'+esc(p.id)+'">Release</button></td></tr>'}).join('')+'</table>'+(ps.length?'':'<p class="muted">No academy players currently. The next intake arrives at season rollover.</p>')+'</section><div class="split" style="margin-top:14px"><section class="card"><h2>Recent intakes</h2>'+((s.academy?.intakes||[]).slice(-5).reverse().map(x=>'<p>'+esc(x.label)+' · '+esc(x.year)+' · '+x.count+' prospects</p>').join('')||'<p>No intake records yet.</p>')+'</section><section class="card"><h2>Development pathway</h2><p>Assign individual training plans here. Academy players train after matchdays with your assistant coach’s development bonus.</p><button data-nav="Staff">Review academy and coaching staff</button></section></div>'}
function managerProfile(){let w=s.world,m=w.manager,seasons=w.seasons.slice().reverse(),hall=w.hallOfFame||[],wins=m.wins||0,matches=m.matches||0;return '<div class="eyebrow">Career record · '+esc(s.managerName||'Manager')+'</div><h1>Manager legacy</h1><p class="muted">Your reputation moves with results, trophies and the strength of your club. The record follows the career across seasons.</p><div class="grid">'+[['Reputation',world.reputation(s)+' / 100'],['Matches',matches],['Wins',wins+' · '+(matches?Math.round(wins/matches*100):0)+'%'],['League titles',m.trophies.length],['Goals managed',m.records.goals||0],['Biggest win',m.records.biggestWin||0]].map(([a,b])=>'<section class="card"><small>'+a+'</small><div class="number">'+esc(b)+'</div></section>').join('')+'</div><div class="split"><section class="card"><h2>Season history</h2>'+(seasons.length?'<div class="scroll"><table><tr><th>Season</th><th>Club</th><th>Finish</th><th>Points</th><th>Reputation</th></tr>'+seasons.map(x=>'<tr><td>'+x.year+'</td><td>'+esc(x.club)+'</td><td>'+esc(x.position===1?'Champions':'#'+x.position)+'</td><td>'+x.points+'</td><td>'+x.reputation+'</td></tr>').join('')+'</table></div>':'<p class="muted">Your first season is ready to begin.</p>')+'</section><section class="card"><h2>Hall of fame</h2>'+(hall.length?hall.slice().reverse().map(x=>'<p class="office-note"><b>'+esc(x.competition)+'</b> · '+x.season+' · '+esc(x.club)+' · '+esc(x.manager)+'</p>').join(''):'<p class="muted">Win a league or cup to enter the club’s honours record.</p>')+'</section></div><section class="card" style="margin-top:12px"><h2>Tactical evolution</h2><p>Current identity: '+esc(w.tactics.identity||'Unformed')+' · '+w.tactics.matches+' matches observed</p><div class="grid">'+[['High pressing',w.tactics.press],['Possession',w.tactics.possession],['Counterattacking',w.tactics.counter]].map(([k,v])=>'<section class="card"><small>'+k+'</small><div class="number">'+(w.tactics.matches?Math.round(v/w.tactics.matches*100):0)+'%</div></section>').join('')+'</div></section>'}
function managerJobsPage(){let w=s.world.jobs||(s.world.jobs={applications:[],offers:[]}),reputation=world.reputation(s),history=w.applications||[],vacancies=clubs.filter(c=>c.name!==s.club).map(c=>({club:c,prestige:s.market.clubs[c.name]?.prestige||55})).filter(x=>reputation>=x.prestige-20).sort((a,b)=>b.prestige-a.prestige).slice(0,35);return '<div class="eyebrow">Career opportunities</div><h1>Manager jobs</h1><p class="muted">Apply to clubs that match your reputation. Applications take several days; clubs assess your record, reputation and their own expectations.</p><div class="grid">'+[['Manager reputation',reputation],['Applications',history.filter(x=>x.status==='Pending').length+' pending'],['Offers',w.offers.filter(x=>x.status==='Open').length+' open'],['Current job',s.club]].map(([a,b])=>'<section class="card"><small>'+a+'</small><div class="number">'+esc(b)+'</div></section>').join('')+'</div><section class="card scroll"><h2>Vacancies accepting applications</h2><table><tr><th>Club</th><th>League</th><th>Prestige</th><th>Expectation</th><th>Application</th></tr>'+vacancies.map(({club:c,prestige})=>{let active=history.find(x=>x.club===c.name&&x.status==='Pending');return '<tr><td>'+esc(c.name)+'</td><td>'+esc(c.league)+'</td><td>'+prestige.toFixed(1)+'</td><td>'+esc(prestige>85?'Challenge for honours':'Build a competitive squad')+'</td><td>'+(active?'Decision due '+esc(career.date(s,active.readyAt-s.calendar.total)):'<button data-job-apply="'+esc(c.name)+'">Apply</button>')+'</td></tr>'}).join('')+'</table></section><section class="card" style="margin-top:12px"><h2>Application history</h2>'+(history.length?history.slice().reverse().slice(0,14).map(a=>'<p class="office-note"><b>'+esc(a.club)+'</b> · '+esc(a.status)+' · '+esc(a.expectation)+' · '+(a.status==='Pending'?'response '+esc(career.date(s,a.readyAt-s.calendar.total)):'')+'</p>').join(''):'<p class="muted">No applications yet.</p>')+'</section>'}
function applyForJob(name){let c=byName(name),jobs=s.world.jobs||(s.world.jobs={applications:[],offers:[]});jobs.applications||=[];if(!c||name===s.club||jobs.applications.some(a=>a.club===name&&a.status==='Pending'))return;let prestige=s.market.clubs[name]?.prestige||55,prob=Math.max(.08,Math.min(.94,.58+(world.reputation(s)-prestige)*.012+(s.world.manager.wins||0)*.002)),expectation=prestige>85?'Challenge for honours':'Build a competitive squad';jobs.applications.push({club:name,applied:s.calendar.total,readyAt:s.calendar.total+2+Math.floor(Math.random()*4),probability:prob,status:'Pending',expectation});message='Application sent to '+name+'. The club will respond after reviewing your record.';career.notice(s,'You applied for the manager vacancy at '+name+'.','job-update')}
function acceptJobOffer(id){let offer=s.world.jobs?.offers?.find(x=>x.id===id&&x.status==='Open'&&x.expires>=s.calendar.total);if(!offer)return;let name=offer.club;if(!byName(name))return;offer.status='Accepted';s.world.manager.history||=[];s.world.manager.history.push({club:s.club,left:s.calendar.total,season:s.calendar.year});s.club=name;s.world.manager.history.push({club:name,joined:s.calendar.total,season:s.calendar.year});s.managerTrust=65;s.xi=selectXI(name,s.shape);fixtures=schedule(s.calendar.year-2026,world.leagueClubs(name,s,clubs));s.day=0;s.dailyActions={date:s.calendar.total,used:0};s.budget=s.market.clubs[name].budget;view='Overview';message='You accepted the offer and became manager of '+name+'. Your career record was preserved.';career.notice(s,'You are the new manager of '+name+'. Board expectation: '+offer.expectation+'.','job-update');save()}
function fresh(name,managerName=''){s={version:1,club:name,managerName:managerName.trim(),managerSetupDone:!!managerName.trim(),setupComplete:!!managerName.trim(),day:0,rosters:Object.fromEntries(clubs.map(c=>[c.name,c.players.map(p=>({...p,fitness:100}))])),table:Object.fromEntries(clubs.map(c=>[c.name,{p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0}])),shape:'4-3-3',mentality:'Balanced',press:'Standard',tempo:'Standard',training:'Balanced',budget:80,history:[],xi:[]};career.init(s);world.ensure(s,clubs);market.init(s,clubs);fixtures=schedule(s.calendar.year-2026,world.leagueClubs(name,s,clubs));s.xi=selectXI(name,s.shape);live=null;initBackroom(s);s.academy={players:[],intakes:[],nextIntake:s.calendar.year+1};generateIntake(s,9,'Opening intake');career.notice(s,'Your new season is under way. Review the squad, set your tactical approach and prepare for the opening fixture.','update');save()}
function save(){try{localStorage.setItem(key,JSON.stringify(s))}catch(e){message='Browser storage is unavailable.'}}
const DAILY_ACTION_LIMIT=10;
function dailyActions(){if(!s.dailyActions||s.dailyActions.date!==s.calendar.total)s.dailyActions={date:s.calendar.total,used:0};return s.dailyActions}
function resolveJobApplications(){let jobs=s.world.jobs||(s.world.jobs={applications:[],offers:[]});for(let a of jobs.applications||[])if(a.status==='Pending'&&a.readyAt<=s.calendar.total){a.status=a.probability>=.38?'Offered':'Declined';if(a.status==='Offered'){let offer={id:'job-'+a.club+'-'+s.calendar.total,club:a.club,expires:s.calendar.total+10,salary:a.salary,expectation:a.expectation,status:'Open'};jobs.offers.unshift(offer);let note=career.notice(s,a.club+' have invited you to become their manager. Their expectation is '+a.expectation+'. Respond within 10 days.','job-offer');note.jobId=offer.id;}else career.notice(s,a.club+' have decided not to progress your managerial application.','job-update');}}
function advanceCalendarDay(forced=false){if(live)return false;career.advanceDays(s,1);world.financeDay(s,clubs);world.scoutDays(s);market.advanceTalks(s);market.processLoans(s);resolveJobApplications();s.dailyActions={date:s.calendar.total,used:0};message=forced?'Daily action limit reached. The calendar moved to '+career.date(s)+'.':'Calendar advanced to '+career.date(s)+'.';save();return true}
function nextCalendarEvent(){let events=[],now=s.calendar.total,day=s.calendar.day;for(let t of Object.values(s.market?.negotiations||{}))if(t.pending?.readyAt>=now)events.push({at:t.pending.readyAt,label:(market.player(s,t.from,t.player)?.name||'Transfer')+' negotiation response'});for(let a of s.world.jobs?.applications||[])if(a.status==='Pending'&&a.readyAt>=now)events.push({at:a.readyAt,label:a.club+' manager application response'});for(let [id,x] of Object.entries(s.people.injury||{}))if(x.until>=now)events.push({at:x.until,label:(find(s.club,id)?.name||'Player')+' injury recovery'});for(let l of s.market?.loans||[])if(l.status==='Active'&&l.end>=now)events.push({at:l.end,label:l.name+' loan decision'});events.push({at:now+7,label:'Next matchweek'});for(let edge of [42,168,203])if(edge>day)events.push({at:now+edge-day,label:edge===42?'Summer transfer window closes':edge===168?'Winter transfer window opens':'Winter transfer window closes'});let monthTarget=Math.floor(day/28+1)*28;if(monthTarget<365)events.push({at:now+monthTarget-day,label:'Monthly review and player decisions'});return events.filter(x=>x.at>=now).sort((a,b)=>a.at-b.at)[0]||null}
async function advanceToCalendarEvent(){if(live||calendarBusy)return;let event=nextCalendarEvent(),days=Math.max(1,event?event.at-s.calendar.total:1);if(days>35&&!confirm('Advance '+days+' days to '+event.label+'? Player and club events can happen along the way.'))return;calendarBusy=true;calendarProgress={done:0,total:days,label:event?.label||'next event'};message='Advancing toward '+calendarProgress.label+'…';render();for(let i=0;i<days;i++){await new Promise(resolve=>setTimeout(resolve,38));career.advanceDays(s,1);world.financeDay(s,clubs);world.scoutDays(s);market.advanceTalks(s);market.processLoans(s);resolveJobApplications();calendarProgress.done=i+1;if((i+1)%5===0||i===days-1){save();render()}}s.dailyActions={date:s.calendar.total,used:0};message='Reached key event: '+calendarProgress.label+' · '+career.date(s)+'. Check Inbox for decisions that arrived during the advance.';calendarBusy=false;save();render()}
function registerDailyAction(label,cost=1){if(!cost)return true;let d=dailyActions();if(d.used+cost>DAILY_ACTION_LIMIT){if(live){message='Today’s action limit is full. Finish the match before moving the calendar.';return false}let ok=confirm('Today’s action limit is reached. Advance one day to '+career.date(s,1)+' before '+label.toLowerCase()+'?');if(!ok){message='Calendar stayed on '+career.date(s)+'. The action was not made.';render();return false}advanceCalendarDay(true);d=dailyActions()}d.used=+(Math.min(DAILY_ACTION_LIMIT,d.used+cost)).toFixed(2);if(d.used>=DAILY_ACTION_LIMIT)message='Today’s 10 action points are used. The next action will ask before advancing the calendar.';save();return true}
function worldAction(d){let f=s.world.teams[s.club];if(d.world==='scout-add'){let country=document.getElementById('scout-country')?.value,position=document.getElementById('scout-position')?.value;if(country&&!s.world.scouting.assignments.some(a=>a.country===country&&a.position===(position==='All positions'?'':position))){s.world.scouting.assignments.push({country,position:position==='All positions'?'':position,days:0});message='Scout assigned to '+country+(position==='All positions'?'':' · '+position)+'.'}else message='That scouting assignment already exists.'}else if(d.world==='scout-remove'){s.world.scouting.assignments.splice(+d.index,1);message='Scouting assignment removed.'}else if(d.world==='ticket-price'){let price=Number(String(d.value||'').replace(/[^0-9]/g,''));f.ticketPrice=price;f.fanMood=Math.max(25,Math.min(95,f.fanMood+(price<=22?2:-2)));message='Ticket price updated. Attendance and fan mood will respond over time.'}else if(d.world==='upgrade'||d.world==='stadium'){let facility=d.world==='stadium'?'stadium':d.facility,cost=facility==='stadium'?35:f.facilities[facility]*4+8,days=facility==='stadium'?60:14+f.facilities[facility]*5;if(f.balance<cost){message='The club balance cannot cover this project. Improve revenue or arrange finance first.';return true}if(f.buildQueue.some(j=>j.facility===facility)){message='That project is already in progress.';return true}f.balance-=cost;f.buildQueue.push({facility,cost,daysLeft:days,amount:2000});message=facility[0].toUpperCase()+facility.slice(1)+' project started. It completes in '+days+' days.'}else if(d.world==='loan'){f.balance+=50;f.debt+=55;message='A €50k bank loan was approved. €55k principal and interest will be repaid through weekly instalments.'}else if(d.world==='sponsor'){f.sponsorOffers=[{name:'Regional partner',weekly:Math.max(2,Math.round((f.sponsor.weekly||4)*1.15)),bonus:10,years:1},{name:'National brand',weekly:Math.max(3,Math.round((f.sponsor.weekly||4)*1.35)),bonus:20,years:2},{name:'Performance partner',weekly:Math.max(1,Math.round((f.sponsor.weekly||4)*.8)),bonus:45,years:1}];modal='<div class="overlay"><section class="modal"><div class="row spread"><h2>Sponsorship proposals</h2><button data-act="close">Close</button></div><p>Compare guaranteed weekly income, performance bonus and commitment length.</p>'+f.sponsorOffers.map((o,i)=>'<article class="active-talk"><div><b>'+esc(o.name)+'</b><small>€'+o.weekly+'k per week · €'+o.bonus+'k performance bonus · '+o.years+' season'+(o.years===1?'':'s')+'</small></div><button class="primary" data-world="sponsor-accept" data-index="'+i+'">Accept proposal</button></article>').join('')+'</section></div>';message='Review the sponsorship proposals and choose one.'}else if(d.world==='sponsor-accept'){let offer=f.sponsorOffers?.[+d.index];if(offer){f.sponsor={name:offer.name,weekly:offer.weekly,bonus:offer.bonus,until:s.calendar.year+offer.years};delete f.sponsorOffers;modal=null;message=offer.name+' signed through '+f.sponsor.until+'.'}}else return false;save();render();return true}
function takeoverAction(d){let f=s.world.teams[s.club];if(d.world==='takeover'){f.takeoverOffers=[{name:'Northstar Football Group',investment:38+Math.round(f.fanMood*.18),expectation:'Reach continental qualification within two seasons'},{name:'Community Sports Trust',investment:16+Math.round(f.fanMood*.09),expectation:'Protect club identity and develop academy players'}];modal='<div class="overlay"><section class="modal"><div class="row spread"><h2>Ownership proposals</h2><button data-act="close">Close</button></div><p>Compare investment, sporting expectations and supporter impact before recommending an owner.</p>'+f.takeoverOffers.map((o,i)=>'<article class="active-talk"><b>'+esc(o.name)+'</b><p>Investment: €'+o.investment+'m · '+esc(o.expectation)+'</p><button class="primary" data-world="takeover-accept" data-index="'+i+'">Recommend this takeover</button></article>').join('')+'</section></div>';message='The board has received ownership proposals.'}else{let o=f.takeoverOffers?.[+d.index];if(!o)return;f.balance+=o.investment*1000;s.market.clubs[s.club].budget=Math.min(9999,s.market.clubs[s.club].budget+o.investment);s.budget=s.market.clubs[s.club].budget;f.owner=o.name;f.ownerExpectation=o.expectation;f.fanMood=Math.max(20,Math.min(99,f.fanMood+(o.name.includes('Community')?8:-4)));career.notice(s,o.name+' completed the club takeover. '+o.expectation+'.','board');delete f.takeoverOffers;modal=null;message=o.name+' took ownership of the club.'}save();render()}
try{let saved=JSON.parse(localStorage.getItem(key));if(saved?.version===1&&byName(saved.club)&&saved.rosters&&saved.table){s=saved;hasSavedCareer=true}}catch(e){}
if(!s)fresh(clubs[0].name);
if(s&&hasSavedCareer&&!s.managerSetupDone){s.managerName=s.managerName||'Manager';s.setupComplete=false;save()}
career.init(s);
ensureCareerSystems(s);
if(!s.inbox.length&&s.day===0&&!(s.history||[]).length)career.notice(s,'Your new season is under way. Review the squad, set your tactical approach and prepare for the opening fixture.','update');
fixtures=schedule(s.calendar.year-2026,world.leagueClubs(s.club,s,clubs));
if(s.ratingRevision!==window.FOOTBALL_DB.ratingRevision){const updated=new Map(clubs.flatMap(c=>c.players).map(p=>[p.id,p]));for(const list of Object.values(s.rosters))for(const p of list){let n=updated.get(p.id);if(n){let fitness=p.fitness;Object.assign(p,JSON.parse(JSON.stringify(n)));p.fitness=fitness}}s.ratingRevision=window.FOOTBALL_DB.ratingRevision;save();}
if(!s.market){market.init(s,clubs,true);market.catchup(s,simulate);save()}
market.notifyIncoming(s);save();
function find(c,id){let p=squad(c).find(p=>p.id===id)||(c===s.club?s.academy?.players||[]:[]).find(p=>p.id===id);if(p&&c===s.club)career.personalityFor(p);return p}
function rating(c){let ids=c===s.club?s.xi:selectXI(c,'4-3-3');let ps=ids.map(id=>find(c,id)).filter(Boolean);return ps.length?ps.reduce((n,p)=>n+ovr(p)*(0.83+0.17*p.fitness/100),0)/ps.length:65}
function league(){return world.leagueClubs(s.club,s,clubs).map(c=>[c.name,s.table[c.name]]).filter(x=>x[1]).sort((a,b)=>b[1].pts-a[1].pts||(b[1].gf-b[1].ga)-(a[1].gf-a[1].ga)||b[1].gf-a[1].gf||a[0].localeCompare(b[0]))}
function next(){return fixtures[s.day]?.find(pair=>pair.includes(s.club))}


function simulate(h,a,managed=false,options={}){
 let seed=[...String(h+a+s.calendar.total)].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,11),weather=['Clear','Light rain','Heavy rain','Windy'][seed%4],homeState=s.world.teams[h],atmosphere=Math.max(0,Math.min(100,Math.round((homeState?.fanMood||65)*.55+(homeState?.capacity||26000)/1000*.45))),weatherPass=weather==='Heavy rain'?.94:weather==='Windy'?.97:1,events=options.prior?.events?.slice()||[],hg=options.prior?.hg||0,ag=options.prior?.ag||0,config=dev.config(s);
 const sides=[h,a].map(c=>{
  let own=c===s.club,previous=options.prior?.lineups?.find(x=>x.club===c),ai=own?null:aiTactics(c,own?s.club:'',0,options.to||0),shape=own?s.shape:(previous?.shape||ai.shape),ids=previous?.players||(own?s.xi:selectXI(c,shape)),slots=previous?.slots||shapes[shape].slice();
  let players=ids.map(id=>find(c,id)).filter(Boolean);
  let participants=previous?.participants?.map(x=>find(c,x.id)).filter(Boolean)||players.slice();
  let participantSlots=new Map(previous?.participants?.map(x=>[x.id,x.slot])||players.map((p,i)=>[p.id,slots[i]]));
  let bench=previous?.bench?.map(id=>find(c,id)).filter(Boolean)||squad(c).filter(p=>!ids.includes(p.id)&&availableForMatch(p)).sort((x,y)=>y.ovr-x.ovr);
  let playerStats={...(previous?.playerStats||{})};for(const p of participants)if(!playerStats[p.id])playerStats[p.id]={passes:0,completedPasses:0,tackles:0,interceptions:0,dribbles:0,shots:0,shotsOnTarget:0,xG:0,xA:0,goals:0,assists:0};
  return {c,own,ai,players,participants,participantSlots,slots,choices:previous?.choices||(own?config.roles.slice():[]),bench,cards:new Set(previous?.cards||[]),subsUsed:previous?.subsUsed||[],subTimes:previous?.subTimes||[57+(c.length%7),72+(c.length%6),82],minutesByPlayer:{...(previous?.minutesByPlayer||Object.fromEntries(players.map(p=>[p.id,90])))},playerStats,stats:{...(previous?.stats||{shots:0,shotsOnTarget:0,xG:0,corners:0,passes:0,completedPasses:0,tackles:0,interceptions:0,dribbles:0})},possession:previous?.possession||0,shots:options.prior?.shots?.[h===c?0:1]||0};
 });
 const form=p=>(s.market?.players[p.id]?.form??6.7)+(career.mood(s,p.id)-68)*.035;
 function pacyAttack(players){return players.some(p=>p.role==='W'||p.role==='ST')&&players.filter(p=>p.role==='W'||p.role==='ST').some(p=>(p.attributes?.Pace||p.ovr)>=75)}
 function assess(side){side.metrics=dev.team(side.players,side.slots,side.choices,form,side.own?{...config.instructions,players:config.playerInstructions}:side.ai.instructions,(p,slot)=>s.people.familiarity?.[p.id]?.[slot]||0)}
 sides.forEach(assess);
 function sub(side,m,scoreDiff){if(side.subsUsed.length>=5)return;let candidates=side.players.map((p,i)=>({p,i,slot:side.slots[i],fatigue:(m/90)*(side.own?(s.press==='High'?1.45:1):(side.ai.press==='High'?1.45:1)),rating:form(p),card:side.cards.has(p.id)?2:0,fitness:(p.fitness??75)/100})).filter(x=>x.slot!=='GK');candidates.sort((a,b)=>((a.rating-a.fatigue*1.7+a.fitness-a.card)-(b.rating-b.fatigue*1.7+b.fitness-b.card)));let target=candidates[0];if(!target)return;let j=side.bench.map((p,i)=>({p,i,fit:dev.familiarity(p,target.slot),quality:p.ovr*.035+(p.fitness??75)*.05})).filter(x=>pos(x.p)!=='GK').sort((a,b)=>(b.fit*2+b.quality)-(a.fit*2+a.quality))[0]?.i;if(j==null)return;let old=side.players[target.i],slot=target.slot,p=side.bench.splice(j,1)[0];side.minutesByPlayer[old.id]=m;side.minutesByPlayer[p.id]=90-m;side.players[target.i]=p;side.participants.push(p);side.participantSlots.set(p.id,slot);side.subsUsed.push(m);assess(side);events.push({m,kind:'Substitution',text:side.c+': '+p.name+' replaces '+old.name});}
 for(let m=options.from||1;m<=(options.to||90);m++){
  for(let side of sides)if(!side.own&&side.subsUsed.length<3&&side.subTimes.includes(m)){let diff=side.c===h?hg-ag:ag-hg;sub(side,m,diff)}
  let possession0=Math.max(24,Math.min(76,50+(sides[0].metrics.creation-sides[1].metrics.creation)*.34+(sides[0].ai?.instructions?.build==='Short'?2:0)-(sides[1].ai?.instructions?.build==='Short'?2:0)));sides[0].possession+=possession0;sides[1].possession+=100-possession0;
  for(let i=0;i<2;i++){
   let side=sides[i],other=sides[1-i],user=side.own,opponentUser=other.own;
   let attack=side.metrics.attack,defence=other.metrics.defence;
   let attackingSetup=user?{mentality:s.mentality,press:s.press,tempo:s.tempo}:{mentality:side.ai.mentality,press:side.ai.press,tempo:'Standard'},defendingSetup=opponentUser?{mentality:s.mentality,press:s.press,line:config.instructions.line}:{mentality:other.ai.mentality,press:other.ai.press,line:other.ai.instructions.line};
   let fatigue=1-(m/90)*(attackingSetup.press==='High'?.13:.06);
   let tactic=(attackingSetup.mentality==='Attacking'?1.17:attackingSetup.mentality==='Defensive'?.84:1)*(attackingSetup.tempo==='Fast'?1.05:attackingSetup.tempo==='Slow'?.96:1)*(attackingSetup.press==='High'?1.05:attackingSetup.press==='Low'?.96:1);
   let protection=(defendingSetup.mentality==='Attacking'?1.13:defendingSetup.mentality==='Defensive'?.88:1)*(defendingSetup.line==='High'&&pacyAttack(other.players)?1.08:1);
   let encouragement=user?(options.userBonus||0):opponentUser?(options.opponentBonus||0):0;
   let passer=side.players.filter(p=>side.slots[side.players.indexOf(p)]!=='GK').sort((x,y)=>(y.attributes?.ShortPassing||y.ovr)-(x.attributes?.ShortPassing||x.ovr)),minutePasses=2+Math.round((i===0?possession0:100-possession0)/18);for(let j=0;j<minutePasses;j++){let p=passer[(m*3+j*5+i)%Math.max(1,passer.length)];if(p){let ps=side.playerStats[p.id]||(side.playerStats[p.id]={passes:0,completedPasses:0,tackles:0,interceptions:0,dribbles:0,shots:0,shotsOnTarget:0,xG:0,xA:0,goals:0,assists:0}),accuracy=Math.max(.68,Math.min(.96,(.74+(p.attributes?.ShortPassing||p.ovr)*.0022+(user&&config.instructions.build==='Short'?.025:0))*weatherPass));ps.passes++;side.stats.passes++;if(Math.random()<accuracy){ps.completedPasses++;side.stats.completedPasses++}}}
   if(Math.random()<.19){let defenders=other.players.filter((p,j)=>/CB|LB|RB|FB|DM/.test(other.slots[j]||''));let p=defenders[Math.floor(Math.random()*Math.max(1,defenders.length))];if(p){let ps=other.playerStats[p.id];ps.tackles++;other.stats.tackles++}}
   if(Math.random()<.115){let defenders=other.players.filter((p,j)=>/CB|LB|RB|FB|DM/.test(other.slots[j]||''));let p=defenders[Math.floor(Math.random()*Math.max(1,defenders.length))];if(p){let ps=other.playerStats[p.id];ps.interceptions++;other.stats.interceptions++}}
   if(Math.random()<.1){let dribbler=side.players.filter((p,j)=>/W|LW|RW|AM/.test(side.slots[j]||''))[Math.floor(Math.random()*Math.max(1,side.players.filter((p,j)=>/W|LW|RW|AM/.test(side.slots[j]||'')).length))];if(dribbler){side.playerStats[dribbler.id].dribbles++;side.stats.dribbles++}}
   let venue=i===0?1+atmosphere*.00018:1,weatherChance=weather==='Heavy rain'?.96:weather==='Clear'?1.02:1,goal=Math.max(.001,Math.min(.045,(i===0?1.48:1.13)*venue*weatherChance*Math.exp((attack-defence)/27)*fatigue*tactic*protection*(1+encouragement*.012)/90));
   let r=Math.random();
   if(r<goal){
    let pool=side.players.flatMap((p,j)=>side.slots[j]==='GK'?[]:Array(Math.max(1,Math.round((p.attributes?.Finishing??p.ovr)/25*side.metrics.details[j].impact[0]*2))).fill(p));
     let p=pool[Math.floor(Math.random()*pool.length)],shotXg=+(Math.max(.05,Math.min(.55,.2+(p?.attributes?.Finishing||p?.ovr||65)/700+(Math.random()-.5)*.1))).toFixed(2);if(i===0)hg++;else ag++;side.shots++;side.stats.shots++;side.stats.shotsOnTarget++;side.stats.xG+=shotXg;if(p){let ps=side.playerStats[p.id];ps.shots++;ps.shotsOnTarget++;ps.xG+=shotXg;ps.goals++;}
     let helpers=side.players.filter(x=>x.id!==p?.id&&side.slots[side.players.indexOf(x)]!=='GK'),helper=helpers.length&&Math.random()<.78?helpers[Math.floor(Math.random()*helpers.length)]:null;
     if(helper){side.playerStats[helper.id].assists++;side.playerStats[helper.id].xA+=shotXg*.42}
     events.push({m,kind:'Goal',playerId:p?.id||null,assistId:helper?.id||null,club:side.c,xG:shotXg,text:(p?.name||side.c)+' scores for '+side.c+' · '+hg+'–'+ag});
    }else if(r<goal+.075){side.shots++;let shooters=side.players.filter((p,j)=>side.slots[j]!=='GK'),p=shooters[Math.floor(Math.random()*shooters.length)],shotXg=+(Math.max(.04,Math.min(.48,.13+(p?.attributes?.Finishing||p?.ovr||65)/900+(Math.random()-.5)*.1))).toFixed(2);side.stats.shots++;side.stats.shotsOnTarget++;side.stats.xG+=shotXg;if(p){let ps=side.playerStats[p.id];ps.shots++;ps.shotsOnTarget++;ps.xG+=shotXg}events.push({m,kind:'Chance',playerId:p?.id||null,club:side.c,xG:shotXg,text:(p?.name||side.c)+' has a shot, but the goalkeeper saves.'});if(Math.random()<.22){side.stats.corners++;events.push({m,kind:'Corner',club:side.c,text:side.c+' win a corner.'})}}
    if(Math.random()<.009){let out=side.players.filter((p,j)=>side.slots[j]!=='GK'),p=out[Math.floor(Math.random()*out.length)];if(p&&!side.cards.has(p.id)){side.cards.add(p.id);events.push({m,kind:'Yellow card',playerId:p.id,club:side.c,text:p.name+' is booked.'})}}
  }
 }
  let result={h,a,hg,ag,weather,atmosphere,events,shots:sides.map(x=>x.shots),stats:sides.map(x=>({...x.stats,poss:Math.round(x.possession/Math.max(1,options.to||90))})),lineups:sides.map(x=>({club:x.c,shape:x.own?s.shape:x.ai.shape,players:x.players.map(p=>p.id),slots:x.slots.slice(),subsUsed:x.subsUsed.slice(),subTimes:x.subTimes.slice(),cards:[...x.cards],participants:x.participants.map(p=>({id:p.id,slot:x.participantSlots.get(p.id)})),minutesByPlayer:{...x.minutesByPlayer},playerStats:x.playerStats,stats:x.stats,possession:x.possession,bench:x.bench.map(p=>p.id),choices:x.choices.slice()}))};
 if((options.to||90)>=90){
  result.performances=sides.flatMap(side=>side.participants.map(p=>{
   let slot=side.participantSlots.get(p.id);
    let goals=events.filter(e=>e.kind==='Goal'&&e.playerId===p.id).length,assists=events.filter(e=>e.kind==='Goal'&&e.assistId===p.id).length;
    let cards=events.filter(e=>e.kind==='Yellow card'&&e.playerId===p.id).length,shots=events.filter(e=>['Goal','Chance'].includes(e.kind)&&e.playerId===p.id).length;
   let win=(side.c===h?hg>ag:ag>hg),draw=hg===ag,keeper=slot==='GK';
   let score=6.1+(win?.45:draw?.12:-.28)+goals*.85-cards*.55+(keeper&&((side.c===h?ag:hg)===0)?.55:0)+(Math.random()-.5)*.65+(career.mood(s,p.id)-68)*.012;
    let ps=side.playerStats[p.id]||{},passes=ps.passes||0,completedPasses=ps.completedPasses||0,passAccuracy=passes?Math.round(completedPasses/passes*100):0,xG=+(ps.xG||0).toFixed(2),xA=+(ps.xA||0).toFixed(2),tackles=ps.tackles||0,interceptions=ps.interceptions||0,dribbles=ps.dribbles||0,keyPasses=assists;return {id:p.id,name:p.name,club:side.c,role:slot||pos(p),rating:Math.max(4,Math.min(10,score)),goals,assists,shots:ps.shots||0,shotsOnTarget:ps.shotsOnTarget||0,xG,xA,passes,completedPasses,passAccuracy,tackles,interceptions,dribbles,keyPasses,yellowCards:cards,minutes:side.minutesByPlayer[p.id]??90};
  }));
 }
 return result;
}
function record(r){for(const [c,g,k] of [[r.h,r.hg,r.ag],[r.a,r.ag,r.hg]]){let t=s.table[c];t.p++;t.gf+=g;t.ga+=k;if(g>k){t.w++;t.pts+=3}else if(g===k){t.d++;t.pts++}else t.l++}}
function start(){
 let pair=next();if(!pair||live)return;
 if(s.xi.length!==11||new Set(s.xi).size!==11||s.xi.some(id=>!find(s.club,id)||!availableForMatch(find(s.club,id))))s.xi=selectXI(s.club,s.shape);
 live={r:null,minute:0,phase:'pre',pair,bonus:0,commentary:[],substitutions:0};view='Match';render();
}
function stopMatchClock(){if(matchTimer){clearInterval(matchTimer);matchTimer=null}if(live)live.running=false}
function instantResult(){if(!next())return;if(!live)start();if(!live)return;let {h,a}=live.pair;if(live.phase==='pre'){live.r=simulate(h,a,true,{from:1,to:90});live.minute=90}else if(['first','second','half'].includes(live.phase)){live.r=simulate(h,a,true,{from:live.minute+1,to:90,prior:live.r||undefined,userBonus:live.bonus||0});live.minute=90}else return;live.phase='post';live.commentary=(live.r.events||[]).filter(e=>['Goal','Chance','Yellow card','Substitution','Red card','Corner'].includes(e.kind)).map(e=>({minute:e.m,text:e.text})).slice(-48);stopMatchClock();message='The match was simulated to full time. Review the stats and deliver your post-match talk.';view='Match';save();render()}
function playMatchClock(){
 stopMatchClock();if(!live||!['first','second'].includes(live.phase))return;
 live.running=true;let speed=Math.max(1,Number(s.matchSpeed)||5);
 matchTimer=setInterval(()=>{
  if(!live||!['first','second'].includes(live.phase)){stopMatchClock();return}
  let {h,a}=live.pair,from=live.minute+1,limit=live.phase==='first'?45:90,to=Math.min(limit,from);
  let old=live.r,priorEvents=old?.events?.length||0;
  live.r=simulate(h,a,true,{from,to,prior:old||undefined,userBonus:live.bonus||0});
  live.minute=to;
  let added=live.r.events.slice(priorEvents).filter(e=>e.m===to);
  if(added.length)for(let e of added)live.commentary.push({minute:to,text:e.text});
  else if(!s.matchHighlights&&to%3===0){
   let team=to%2? h:a,lines=['keep the ball moving in midfield','probe for space behind the defence','switch play toward the far side','press high to win possession','slow the tempo and hold their shape','carry the ball into the final third'];
   live.commentary.push({minute:to,text:team+' '+lines[Math.floor(Math.random()*lines.length)+0]+'.'});
  }
  live.commentary=live.commentary.slice(-48);
  if(to===45){live.phase='half';message='Half time. The first half has been simulated.';stopMatchClock()}
  else if(to===90){live.phase='post';message='Full time. Deliver your post match talk.';stopMatchClock()}
  save();if(view==='Match')render();
 },Math.max(80,Math.floor(1000/speed)));
}
function useSubstitution(){
 if(!live||!['first','second','half'].includes(live.phase)||live.substitutions>=5)return;
 let team=live.r.lineups.find(x=>x.club===s.club),out=s.matchSubOut,inId=s.matchSubIn;
 let index=team?.players.indexOf(out),player=find(s.club,inId),old=find(s.club,out);
 if(index==null||index<0||!player||!old||!team.bench.includes(inId)||!availableForMatch(player)){message='Choose an available player from the bench and a player currently on the pitch.';render();return}
  let slot=team.slots[index];team.minutesByPlayer[out]=live.minute;team.minutesByPlayer[inId]=90-live.minute;team.players[index]=inId;team.bench=team.bench.filter(id=>id!==inId);team.bench.push(out);
 if(!team.participants.some(x=>x.id===inId))team.participants.push({id:inId,slot});
 team.participants=team.participants.map(x=>x.id===inId?{...x,slot}:x);
 s.xi=team.players.slice();live.r.events.push({m:live.minute,kind:'Substitution',text:s.club+': '+player.name+' replaces '+old.name});
 live.commentary.push({minute:live.minute,text:player.name+' comes on for '+old.name+'.'});live.commentary=live.commentary.slice(-48);
 live.substitutions++;message=player.name+' replaces '+old.name+'. '+(5-live.substitutions)+' substitutions remain.';save();render();
}
function changeLiveFormation(shape){
 if(!live||!['first','second','half'].includes(live.phase))return;
 let lineup=live.r.lineups.find(x=>x.club===s.club);if(!lineup)return;
 let pool=lineup.players.map(id=>find(s.club,id)).filter(Boolean);
 dev.config(s).roles=[];s.shape=shape;s.xi=selectXI(s.club,shape,pool);
 let availableIds=[...new Set([...lineup.players,...lineup.bench])],old= new Set(lineup.players);
 lineup.players=s.xi.slice();lineup.slots=shapes[shape].slice();
 lineup.bench=availableIds.filter(id=>!s.xi.includes(id));
 for(let i=0;i<lineup.players.length;i++){
  let id=lineup.players[i],found=lineup.participants.find(x=>x.id===id);
  if(found)found.slot=lineup.slots[i];else lineup.participants.push({id,slot:lineup.slots[i]});
 }
 lineup.choices=[];
 live.commentary.push({minute:live.minute,text:'The team changes shape to '+shape+'.'});live.commentary=live.commentary.slice(-48);
 message='Formation changed to '+shape+'.';save();render();
}
function matchTalk(kind,choice){
 if(!live)return;
 let pair=live.pair,opponent=pair[0]===s.club?pair[1]:pair[0],players=s.xi.map(id=>find(s.club,id)).filter(Boolean);
 if(kind==='pre'){
  let effect=choice==='confident'?2:choice==='demanding'?1:choice==='calm'?0:-1;
  players.forEach(p=>career.setMood(s,p.id,career.mood(s,p.id)+(choice==='demanding'?-1:choice==='confident'?3:choice==='encourage'?4:0)));
  live.bonus=effect;live.r={h:pair[0],a:pair[1],hg:0,ag:0,events:[],shots:[0,0],lineups:[]};live.minute=0;live.phase='first';
  message=choice==='calm'?'You asked the team to stay composed.':choice==='demanding'?'You challenged the squad to set the tempo.':'You addressed the squad before kick-off.';
   message='Kick-off. The match is under way.';save();render();playMatchClock();return;
 }else if(kind==='half'){
  let effect=choice==='demanding'?2:choice==='encourage'?1:choice==='adjust'?0:-1;
  players.forEach(p=>career.setMood(s,p.id,career.mood(s,p.id)+(choice==='demanding'?-1:choice==='encourage'?4:choice==='calm'?2:0)));
  live.bonus+=effect;live.phase='second';message='Half time talk delivered. The second half is under way.';
   message='Team talk delivered. The second half is under way.';save();render();playMatchClock();return;
 }else{
  let r=live.r,scored=r.h===s.club?r.hg:r.ag,conceded=r.h===s.club?r.ag:r.hg;
  let effect=scored>conceded?choice==='praise'?6:choice==='standards'?2:0:scored===conceded?choice==='united'?4:choice==='standards'?-1:1:choice==='support'?5:choice==='apologise'?2:-3;
  let involved=live.r.lineups.find(x=>x.club===s.club)?.participants.map(x=>find(s.club,x.id)).filter(Boolean)||players;
  involved.forEach(p=>career.setMood(s,p.id,effect+(choice==='standards'&&scored<conceded?-2:0)));
  s.managerTrust=Math.max(20,Math.min(99,s.managerTrust+(effect>3?1:effect< -1?-2:0)));
  live.phase='complete';live.talkChoice=choice;message='Post-match talk delivered. Player morale and manager trust have been updated. Continue when you are ready to advance the calendar.';
  save();render();return;
 }
 save();render();
}
function finish(){if(!live||live.phase!=='complete'||live.recorded)return;live.recorded=true;let r=live.r,round=fixtures[s.day],results=[];s.world.tactics.current={...dev.config(s).instructions};for(const [h,a] of round){let result=h===r.h&&a===r.a?r:simulate(h,a);record(result);world.record(s,result);world.marketUpdate(s,clubs,result.performances||[]);results.push(result);s.history.push({h:result.h,a:result.a,hg:result.hg,ag:result.ag,day:s.day,shots:result.shots,stats:result.stats})}for(let id of Object.keys(s.people.suspension||{}))if(s.people.suspension[id]>0)s.people.suspension[id]--;world.simulateOutsideWeek(s,clubs,s.day);s.day++;market.advance(s,clubs,results,c=>c===s.club?s.xi:selectXI(c,'4-3-3'),simulate);dev.train(s,[...squad(s.club),...(s.academy?.players||[])],s.xi);career.afterRound(s,results);s.dailyActions={date:s.calendar.total,used:0};market.advanceTalks(s);market.processLoans(s);let season=null,lid=world.leagueFor(s.club,s)?.id;if(lid==='sco'&&s.day===33){let ranked=league().map(([n])=>n);fixtures=fixtures.slice(0,33).concat(world.splitSchedule(ranked.slice(0,6),ranked.slice(6,12)))}if(lid==='aut'&&s.day===22){let ranked=league().map(([n])=>n);fixtures=fixtures.slice(0,22).concat(world.splitSchedule(ranked.slice(0,6),ranked.slice(6,12),true))}if(s.day>=fixtures.length){s.leagueChampion=league()[0]?.[0]||null;world.seasonEnd(s,clubs);season=career.seasonEnd(s);for(let p of s.academy?.players||[])p.age=(p.age||15)+1;generateIntake(s,9,'Season '+s.calendar.year+' intake');market.advanceTalks(s);market.processLoans(s);fixtures=schedule(s.calendar.year-2026,world.leagueClubs(s.club,s,clubs));market.nextSeason(s,clubs);message='Season complete. '+(season?.ballon?season.ballon.name+' won the Ballon d’Or.':'A new season begins.')}else message='Calendar advanced to '+career.date(s)+'. Matchday completed: '+r.h+' '+r.hg+'–'+r.ag+' '+r.a+'.';save();live=null;view='Overview';render()}
function shell(content){let nav=[['Home','Overview','⌂','Career'],['Inbox','Manager office','▣','Career'],['Squad','Squad','♟','Team'],['Youth Academy','Youth Academy','⚽','Team'],['Squad Planner','Tactics','▤','Team'],['Dynamics','Dynamics','♧','Team'],['Tactics','Tactics','⚑','Team'],['Training','Training','⚒','Team'],['Medical Centre','Medical Centre','✚','Team'],['Transfers','Transfers','⟳','Transfers'],['Scouting','Scouting','⌕','Transfers'],['Data Hub','Data Hub','◉','Club'],['Staff','Staff','♙','Club'],['Schedule','Schedule','▦','Club'],['Competitions','Competitions','♜','Club'],['Club Info','Club Info','⬟','Club'],['Club Vision','Club Vision','◈','Club'],['Finances','Finances','▣','Club'],['Dev. Centre','Dev. Centre','↗','Club'],['Manager Profile','Manager Profile','★','Career'],['Manager Jobs','Manager Jobs','◇','Career']];let inboxCount=s.inbox.filter(x=>x.status==='Open').length,p=next(),d=dailyActions(),opponent=p?(p[0]===s.club?p[1]:p[0]):'Season complete',primary={Overview:'Home','Manager office':'Inbox',Tactics:'Tactics',League:'Competitions',Transfers:'Transfers',Training:'Training',Squad:'Squad'}[view]||view;return '<aside><div class="brand"><span class="brand-mark">◈</span><span>TOUCHLINE</span></div><div class="side-caption">FOOTBALL MANAGEMENT</div><nav class="main-nav">'+nav.map(([label,target,icon,group],i)=>(i===0||group!==nav[i-1][3]?'<div class="side-caption nav-group">'+group+'</div>':'')+'<button class="nav '+(primary===label?'active':'')+'" aria-label="'+esc(label)+'" title="'+esc(label)+'" data-nav="'+esc(target)+'"><span class="nav-icon">'+icon+'</span><span>'+esc(label)+'</span>'+(label==='Inbox'&&inboxCount?'<b class="nav-badge">'+inboxCount+'</b>':'')+'</button>').join('')+'</nav><div class="asidefoot"><span class="live-dot"></span> Career active<br><small>'+esc(career.date(s))+'</small></div></aside><main><header class="top"><div class="club-heading"><div class="club-crest">'+esc(s.club.split(/\s+/).map(x=>x[0]).join('').slice(0,3))+'</div><div><div class="eyebrow">'+esc(byName(s.club).league)+' · '+esc(career.date(s))+'</div><strong>'+esc(s.club)+'</strong><small class="top-sub">Manager '+esc(s.managerName||'Manager')+' · Next match: '+esc(opponent)+' · Matchday '+Math.min(s.day+1,fixtures.length)+'</small></div></div><div class="top-actions"><span class="date-chip">Season '+esc(s.calendar.year)+'/'+String(s.calendar.year+1).slice(-2)+'<br><b>'+esc(career.date(s))+'</b></span><span class="action-counter" title="Daily limit: 10 points. Training edits cost less; talks and deals cost more.">Actions '+d.used+'/'+DAILY_ACTION_LIMIT+'</span><button data-act="next-event" '+((live||calendarBusy)?'disabled':'')+'>'+(calendarBusy?'Advancing '+calendarProgress.done+'/'+calendarProgress.total+' days…':'Next key event')+'</button><button class="inbox-shortcut" data-nav="Manager office">INBOX'+(inboxCount?' · '+inboxCount:'')+'</button><select id="clubSelect" aria-label="Choose club">'+clubs.map(c=>'<option '+(c.name===s.club?'selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select></div></header>'+(message?'<div class="notice">'+esc(message)+' <button data-act="dismiss">Dismiss</button></div>':'')+'<div class="page-content">'+content+'</div></main>'+modal}
function overview(){let p=next(),rank=league().findIndex(([c])=>c===s.club)+1,c=byName(s.club),last=s.history.filter(r=>r.h===s.club||r.a===s.club).slice(-5).reverse(),potm=s.awards.month[0];return '<section class="hero"><div class="eyebrow">Club headquarters · '+esc(career.date(s))+'</div><h1>'+esc(s.club)+'</h1><p>'+esc(c.league)+' · UEFA rank '+(c.rank||'—')+' · '+esc(c.country)+'</p><div class="row"><button class="primary" data-act="start" '+(!p?'disabled':'')+'>Prepare next match</button><button data-nav="Tactics">Prepare tactics</button><button data-nav="Manager office">Inbox & awards'+(s.inbox.some(x=>x.status==='Open')?' · '+s.inbox.filter(x=>x.status==='Open').length:'')+'</button></div></section><div class="grid">'+[['Club prestige',s.market.clubs[s.club].prestige.toFixed(1)],['Manager trust',Math.round(s.managerTrust)+' / 100'],['League position',rank+' / '+league().length],['Squad strength',Math.round(rating(s.club))],['Transfer budget',money(s.budget)],['Next fixture',p?esc(p[0]===s.club?p[1]:p[0]):'Season complete'],['Player of the month',potm?esc(potm.name):'—']].map(([a,b])=>'<div class="card"><small>'+a+'</small><div class="number">'+b+'</div></div>').join('')+'</div><div class="split"><section class="card"><h2>Club identity</h2><p>'+esc(c.style)+'</p><h3>Strengths</h3>'+c.strengths.map(x=>'<span class="pill">'+esc(x)+'</span>').join('')+'<h3 style="margin-top:15px">Risks</h3>'+c.risks.map(x=>'<span class="pill">'+esc(x)+'</span>').join('')+'<p><small>'+esc(c.sourceNote||'Scouting interpretation')+'</small></p></section><section class="card"><h2>Recent results</h2>'+(last.length?last.map(r=>'<p>'+esc(r.h)+' <b>'+r.hg+'–'+r.ag+'</b> '+esc(r.a)+'</p>').join(''):'<p class="muted">Your season starts with the next match.</p>')+'</section></div>'}
function squadView(){let ps=squad(s.club).slice().sort((a,b)=>b.ovr-a.ovr);return '<h1>Squad</h1><p class="muted">Select a player to view attributes, traits, potential and morale. Player conversations appear in the Manager office.</p><div class="card scroll"><table><thead><tr><th>Player</th><th>Role</th><th>Age</th><th>OVR</th><th>POT</th><th>Fitness</th><th>Morale</th><th>Status</th></tr></thead><tbody>'+ps.map(p=>{let injury=s.people.injury?.[p.id];return '<tr><td><button data-player="'+esc(p.id)+'">'+esc(p.name)+'</button></td><td>'+esc(p.position)+'</td><td>'+p.age+'</td><td><b>'+p.ovr+'</b></td><td>'+p.potential+'</td><td>'+p.fitness+'%</td><td>'+Math.round(career.mood(s,p.id))+'</td><td>'+(injury?'Injured · '+Math.max(0,injury.until-s.calendar.total)+' days':s.people.holiday[p.id]>s.calendar.total?'Holiday':s.xi.includes(p.id)?'Starting XI':'Squad')+'</td></tr>'}).join('')+'</tbody></table></div>'}

const human=k=>String(k).replace(/([A-Z])/g,' $1');
const options=(values,selected)=>values.map(v=>'<option value="'+esc(v)+'" '+(v===selected?'selected':'')+'>'+esc(v)+'</option>').join('');
function tactics(){
 if(s.xi.length!==11||new Set(s.xi).size!==11||s.xi.some(id=>!find(s.club,id)||!availableForMatch(find(s.club,id)))){s.xi=selectXI(s.club,s.shape);save()}
 let slots=shapes[s.shape],ps=squad(s.club),d=dev.config(s),metrics=dev.team(s.xi.map(id=>find(s.club,id)).filter(Boolean),slots,d.roles,p=>(s.market.players[p.id]?.form??6.7)+(career.mood(s,p.id)-68)*.035,{...d.instructions,players:d.playerInstructions},(p,slot)=>s.people.familiarity?.[p.id]?.[slot]||0);
 let controls=[['shape','Formation',Object.keys(shapes)],['mentality','Mentality',['Defensive','Balanced','Attacking']],['press','Press',['Low','Standard','High']],['tempo','Tempo',['Slow','Standard','Fast']]];
 let extra=[['width','Attacking width',['Narrow','Standard','Wide']],['build','Passing',['Short','Mixed','Direct']],['line','Defensive line',['Deep','Standard','High']],['transition','Transition',['Balanced','Counter','Counter press']]];
 let field=(label,attr,vals,val)=>'<label>'+label+'<br><select '+attr+'>'+options(vals,val)+'</select></label>';
 let fixture=next(),opponent=fixture?(fixture[0]===s.club?fixture[1]:fixture[0]):null,opp=opponent?byName(opponent):null,oppRecent=opponent?s.history.filter(r=>r.h===opponent||r.a===opponent).slice(-3).reverse():[],oppUnavailable=opponent?squad(opponent).filter(p=>!availableForMatch(p)):[];
 let analysis=opp?'<section class="card"><h2>Opposition analysis · '+esc(opponent)+'</h2><p>'+esc(opp.style)+'</p><p><b>Strengths:</b> '+opp.strengths.map(esc).join(' · ')+'<br><b>Risks to target:</b> '+opp.risks.map(esc).join(' · ')+'</p><p><b>Likely approach:</b> '+esc(opp.style)+' · '+(rating(opponent)>=rating(s.club)?'They rate stronger on paper; protect space and pick transition moments.':'You rate stronger on paper; use width and keep their counter route closed.')+'</p><p><b>Recent results:</b> '+(oppRecent.length?oppRecent.map(r=>esc(r.h)+' '+r.hg+'–'+r.ag+' '+esc(r.a)).join(' · '):'No completed fixtures')+'</p>'+(oppUnavailable.length?'<p><b>Unavailable:</b> '+oppUnavailable.map(p=>esc(p.name)).join(', ')+'</p>':'<p><b>Unavailable:</b> none reported</p>')+'</section>':'<section class="card"><h2>Opposition analysis</h2><p>Season complete. No next opponent to scout.</p></section>';
 return '<div class="row spread"><h1>Tactics</h1><button class="primary" data-act="best-team">Auto pick best team</button></div>'+analysis+'<section class="card"><h2>Team instructions</h2><div class="row">'+controls.map(([k,l,v])=>field(l,'data-setting="'+k+'"',v,s[k])).join('')+extra.map(([k,l,v])=>field(l,'data-instruction="'+k+'"',v,d.instructions[k])).join('')+'</div></section>'+
 '<div class="grid">'+[['Attack',metrics.attack],['Defence',metrics.defence],['Creation',metrics.creation],['Press',metrics.press]].map(([l,v])=>'<div class="card"><small>'+l+'</small><div class="number">'+Math.round(v)+'</div></div>').join('')+'</div>'+
 '<div class="split"><section class="pitch">'+(s.shape==='4-2-3-1'?[[0],[1,2,3,4],[5,6],[7,8,9],[10]]:s.shape==='3-4-3'?[[0],[1,2,3],[4,5,6,7],[8,9,10]]:s.shape==='4-4-2'?[[0],[1,2,3,4],[5,6,7,8],[9,10]]:[[0],[1,2,3,4],[5,6,7],[8,9,10]]).map(line=>'<div class="line">'+line.filter(i=>i<slots.length).map(i=>'<div class="playerdot">'+esc(slots[i])+'<br>'+esc(find(s.club,s.xi[i])?.name||'Empty')+'<br><small>'+esc(dev.getRole(slots[i],d.roles[i]).name)+'</small></div>').join('')+'</div>').join('')+'</section>'+
 '<section class="card"><h2>Starting eleven and roles</h2><p class="muted">Role skills, positional familiarity, form and fitness affect match performance. Duties change the balance of attacking and defensive work.</p>'+
 slots.map((slot,i)=>{
  let p=find(s.club,s.xi[i]),learned=p?(s.people.familiarity?.[p.id]?.[slot]||0):0,role=dev.getRole(slot,d.roles[i]),fit=p?dev.playerRole(p,slot,d.roles[i],s.market.players[p.id]?.form??6.7,learned):null;
  let instruction=p?(d.playerInstructions[p.id]||'Balanced'):'Balanced';
  let choices=ps.filter(q=>(slot==='GK')===dev.positions(q).has('GK')&&availableForMatch(q)).map(q=>({q,fit:dev.familiarity(q,slot,s.people.familiarity?.[q.id]?.[slot]||0)})).sort((a,b)=>b.fit-a.fit||b.q.ovr-a.q.ovr);
  return '<div class="tactic-row"><b>'+i+' · '+slot+'</b> <select aria-label="Player in slot '+i+'" data-slot="'+i+'">'+choices.map(({q,fit})=>'<option value="'+esc(q.id)+'" '+(s.xi[i]===q.id?'selected':'')+'>'+esc(q.name)+' · '+q.ovr+' · '+Math.round(fit*100)+'% familiar</option>').join('')+'</select>'+
   '<div class="row"><label>Role <select data-role-slot="'+i+'">'+options(dev.roleList(slot).map(r=>r[0]),role.name)+'</select></label><label>Duty <select data-duty-slot="'+i+'">'+options(dev.dutyOptions(slot),role.duty)+'</select></label><label>Player instruction <select data-player-instruction="'+esc(p?.id||'')+'">'+options(['Balanced','Stay wide','Cut inside','Press more','Hold position','Roam','Overlap'],instruction)+'</select></label></div>'+
   (fit?'<small>Role quality '+Math.round(fit.quality)+' · Familiarity '+Math.round(fit.fit*100)+'% · Form '+(s.market.players[p.id]?.form??6.7).toFixed(1)+' · '+esc(role.keys.map(human).join(', '))+'</small>':'')+'</div>';
 }).join('')+'</section></div>';
}
function matchView(){
 if(!live)return '<h1>Match centre</h1><div class="hero"><div class="eyebrow">'+esc(career.date(s))+'</div><h2>'+(next()?esc(next().join(' vs ')):'Season complete')+'</h2><p>The match will simulate in two halves, with a team talk before kick-off, one at half time, and a post match debrief.</p><button class="primary" data-act="start" '+(!next()?'disabled':'')+'>Prepare team</button> <button data-act="instant-result" '+(!next()?'disabled':'')+'>Instant result</button></div>';
  let {r,phase}=live,pair=live.pair,h=pair[0],a=pair[1],ev=r?.events||[],ownStats=r?.stats?.[h===s.club?0:1]||{},otherStats=r?.stats?.[h===s.club?1:0]||{},label=phase==='pre'?'Pre match team talk':phase==='half'?'Half time · 45′':['post','complete'].includes(phase)?'Full time · 90′':(live.minute+'′ · '+(phase==='first'?'First half':'Second half'));
 let score=r?h+' '+r.hg+'–'+r.ag+' '+a:'';
 let actions=phase==='pre'?'<p>Choose your message before the team takes the pitch.</p><div class="row"><button class="primary" data-talk="pre" data-choice="confident">Back the team</button><button data-talk="pre" data-choice="calm">Keep it calm</button><button data-talk="pre" data-choice="demanding">Demand a fast start</button></div>':
 phase==='half'?'<div class="card"><h2>'+esc(score)+'</h2><p>Your players have a short break. Set your tone, adjust the shape and make substitutions before the second half.</p><div class="row"><label>Formation <select data-match-formation>'+options(Object.keys(shapes),s.shape)+'</select></label><label>Sub off <select data-sub-out>'+(live.r.lineups.find(x=>x.club===s.club)?.players||[]).map(id=>'<option value="'+esc(id)+'" '+(s.matchSubOut===id?'selected':'')+'>'+esc(find(s.club,id)?.name||'Player')+'</option>').join('')+'</select></label><label>Sub on <select data-sub-in>'+(live.r.lineups.find(x=>x.club===s.club)?.bench||[]).map(id=>'<option value="'+esc(id)+'" '+(s.matchSubIn===id?'selected':'')+'>'+esc(find(s.club,id)?.name||'Player')+'</option>').join('')+'</select></label><button data-act="sub" '+(live.substitutions>=5?'disabled':'')+'>Substitute · '+(5-live.substitutions)+' left</button></div><div class="row" style="margin-top:12px"><button class="primary" data-talk="half" data-choice="encourage">Encourage the team</button><button data-talk="half" data-choice="adjust">Reinforce the game plan</button><button data-talk="half" data-choice="demanding">Demand more</button></div></div>':
  phase==='post'?'<div class="card"><h2>'+esc(score)+'</h2><p>Address the result and set expectations for the squad.</p><div class="row"><button class="primary" data-talk="post" data-choice="'+(r.hg===r.ag?'united':r.hg>r.ag?'praise':'support')+'">'+(r.hg===r.ag?'Keep the group together':r.hg>r.ag?'Praise the performance':'Support the players')+'</button><button data-talk="post" data-choice="standards">Set higher standards</button><button data-talk="post" data-choice="apologise">Take responsibility</button></div></div>':
  phase==='complete'?'<div class="card"><h2>'+esc(score)+'</h2><p>Post-match talk delivered. Player ratings and season statistics are recorded when you continue.</p><div class="row"><button class="primary" data-act="finish">Continue to next matchday</button></div></div>':
  '<div class="live-controls"><div class="row"><button data-act="pause">'+(live.running?'Pause':'Resume')+'</button><label>Speed <select data-match-speed>'+options(['1','2','5','10'],String(s.matchSpeed||5))+'</select></label><label><input type="checkbox" data-match-highlights '+(s.matchHighlights?'checked':'')+'> Key events only</label><b>'+esc(score)+'</b><span>'+live.minute+' / 90 minutes</span><button data-act="instant-result">Instant result</button></div><progress max="90" value="'+live.minute+'"></progress><div class="row"><label>Formation <select data-match-formation>'+options(Object.keys(shapes),s.shape)+'</select></label><label>Sub off <select data-sub-out>'+(live.r.lineups.find(x=>x.club===s.club)?.players||[]).map(id=>'<option value="'+esc(id)+'" '+(s.matchSubOut===id?'selected':'')+'>'+esc(find(s.club,id)?.name||'Player')+'</option>').join('')+'</select></label><label>Sub on <select data-sub-in>'+(live.r.lineups.find(x=>x.club===s.club)?.bench||[]).map(id=>'<option value="'+esc(id)+'" '+(s.matchSubIn===id?'selected':'')+'>'+esc(find(s.club,id)?.name||'Player')+'</option>').join('')+'</select></label><button data-act="sub" '+(live.substitutions>=5?'disabled':'')+'>Make substitution · '+(5-live.substitutions)+' left</button></div></div>';
 let commentary=live.commentary||[];
 return '<h1>Match centre</h1><div class="hero"><div class="eyebrow">'+label+' · '+esc(career.date(s))+'</div>'+(r?'<h2>'+esc(score)+'</h2>':'<h2>'+esc(h)+' vs '+esc(a)+'</h2>')+(r?'<p class="muted">Conditions: '+esc(r.weather||'Clear')+' · '+(h===s.club?'Home':'Away')+' atmosphere '+(r.atmosphere??65)+'/100. Weather affects passing and chance frequency; home support affects the venue edge.</p>':'')+actions+'</div>'+
 (r?'<section class="card"><h2>Match statistics</h2><div class="match-stat-grid">'+[['Shots',ownStats.shots||0,otherStats.shots||0],['On target',ownStats.shotsOnTarget||0,otherStats.shotsOnTarget||0],['Expected goals',(ownStats.xG||0).toFixed(2),(otherStats.xG||0).toFixed(2)],['Possession',(ownStats.poss||0)+'%',(otherStats.poss||0)+'%'],['Passes',ownStats.passes||0,otherStats.passes||0],['Pass accuracy',ownStats.passes?Math.round(ownStats.completedPasses/ownStats.passes*100)+'%':'—',otherStats.passes?Math.round(otherStats.completedPasses/otherStats.passes*100)+'%':'—'],['Corners',ownStats.corners||0,otherStats.corners||0],['Tackles',ownStats.tackles||0,otherStats.tackles||0]].map(([k,x,y])=>'<div class="match-stat"><b>'+esc(x)+'</b><span>'+esc(k)+'</span><b>'+esc(y)+'</b></div>').join('')+'</div></section>':'')+
 (commentary.length?'<section class="card"><h2>Live commentary</h2><div class="log live-commentary">'+commentary.slice(-9).reverse().map(e=>'<p><b>'+e.minute+'′</b> · '+esc(e.text)+'</p>').join('')+'</div></section>':'')+
 (ev.length?'<section class="card"><h2>Important match events</h2><div class="log">'+ev.filter(e=>['Goal','Chance','Yellow card','Substitution','Red card','Penalty','Corner'].includes(e.kind)).slice().reverse().map(e=>'<p><b>'+e.m+'′</b> · '+esc(e.text)+(e.xG?' · xG '+e.xG:'')+'</p>').join('')+'</div></section>':'');
}
function leagueView(){return '<h1>League table</h1><p class="muted">Domestic league · '+esc(world.leagueFor(s.club,s)?.name||'League')+' · '+league().length+' clubs</p><div class="card scroll"><table><tr><th>#</th><th>Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr>'+league().map(([n,t],i)=>'<tr><td>'+ (i+1)+'</td><td>'+esc(n)+'</td><td>'+t.p+'</td><td>'+t.w+'</td><td>'+t.d+'</td><td>'+t.l+'</td><td>'+(t.gf-t.ga)+'</td><td><b>'+t.pts+'</b></td></tr>').join('')+'</table></div>'}
function sectionPage(name){
 let team=squad(s.club),open=s.inbox.filter(n=>n.status==='Open'),club=byName(s.club),marketClub=s.market.clubs[s.club];
 if(name==='Dynamics'){
  let sorted=team.slice().sort((a,b)=>career.mood(s,a.id)-career.mood(s,b.id)),low=sorted.filter(p=>career.mood(s,p.id)<58),high=sorted.filter(p=>career.mood(s,p.id)>=78),avg=Math.round(sorted.reduce((n,p)=>n+career.mood(s,p.id),0)/Math.max(1,sorted.length)),relationships=Object.entries(s.people.relationships||{}).map(([key,r])=>({key,r,pair:key.split('|').map(id=>find(s.club,id)).filter(Boolean)})).filter(x=>x.pair.length===2).sort((a,b)=>b.r.score-a.r.score);
  return '<div class="eyebrow">Dressing room</div><h1>Dynamics</h1><p class="muted">Morale, playing time, promises, squad hierarchy, player concerns and social ties.</p><div class="grid">'+[['Average morale',avg+' / 100'],['Positive relationships',relationships.filter(x=>x.r.type==='Friendship').length],['Players concerned',low.length],['Messages needing reply',open.length]].map(([a,b])=>'<section class="card"><small>'+a+'</small><div class="number">'+b+'</div></section>').join('')+'</div><section class="card scroll"><h2>Squad dynamics</h2><table><tr><th>Player</th><th>Hierarchy</th><th>Selection</th><th>Morale</th><th>Current concern</th><th>Conversation</th></tr>'+sorted.map(p=>{let mood=career.mood(s,p.id),promise=s.people.promise[p.id],reason=promise?'Playing-time promise':s.people.reasons?.[p.id]?.playingTime||'No active concern';return '<tr><td><button data-player="'+esc(p.id)+'">'+esc(p.name)+'</button></td><td>'+esc(s.people.groups?.[p.id]||'Squad member')+'</td><td>'+(s.xi.includes(p.id)?'Regular starter':'Squad')+'</td><td>'+mood+'<div class="bar"><i style="width:'+mood+'%"></i></div></td><td>'+esc(reason)+'</td><td>'+(open.some(n=>n.player===p.id)?'<button data-nav="Manager office">Reply in inbox</button>':'—')+'</td></tr>'}).join('')+'</table></section><div class="split" style="margin-top:12px"><section class="card"><h2>Squad relationships</h2>'+(relationships.length?relationships.slice(0,12).map(x=>'<p class="office-note"><b>'+esc(x.pair[0].name)+' & '+esc(x.pair[1].name)+'</b> · '+esc(x.r.type)+' · '+x.r.score+'/100</p>').join(''):'<p class="muted">Relationships are forming as the squad shares training and matchdays.</p>')+'</section><section class="card"><h2>Leadership group</h2><p>Captain · <b>'+esc(find(s.club,s.people.captain)?.name||'—')+'</b></p><p>Vice-captain · <b>'+esc(find(s.club,s.people.viceCaptain)?.name||'—')+'</b></p><button data-nav="Manager office">Open all conversations</button></section></div>';
 }
 if(name==='Data Hub'){
  let rows=s.history.filter(r=>r.h===s.club||r.a===s.club),gf=rows.reduce((n,r)=>n+(r.h===s.club?r.hg:r.ag),0),ga=rows.reduce((n,r)=>n+(r.h===s.club?r.ag:r.hg),0),shots=rows.reduce((n,r)=>n+(r.shots?.[r.h===s.club?0:1]||0),0),xg=team.reduce((n,p)=>n+(s.seasonStats[p.id]?.xG||0),0),passes=team.reduce((n,p)=>n+(s.seasonStats[p.id]?.passes||0),0),completed=team.reduce((n,p)=>n+(s.seasonStats[p.id]?.completedPasses||0),0),leaders=team.map(p=>({p,st:s.seasonStats[p.id]||{apps:0,goals:0,totalRating:0}})).filter(x=>x.st.apps).sort((a,b)=>b.st.totalRating/Math.max(1,b.st.apps)-a.st.totalRating/Math.max(1,a.st.apps));
  return '<div class="eyebrow">Performance intelligence</div><h1>Data Hub</h1><p class="muted">Match results and player output for this season.</p><div class="grid">'+[['Matches',rows.length],['Goals for',gf],['Goals against',ga],['Shots',shots],['xG',xg.toFixed(1)],['Pass completion',passes?Math.round(completed/passes*100)+'%':'—'],['Goal difference',gf-ga],['League place',league().findIndex(([c])=>c===s.club)+1]].map(([a,b])=>'<section class="card"><small>'+a+'</small><div class="number">'+b+'</div></section>').join('')+'</div><div class="split"><section class="card"><h2>Recent form</h2>'+(rows.length?'<div class="form-strip">'+rows.slice(-8).map(r=>{let x=r.h===s.club?r.hg:r.ag,y=r.h===s.club?r.ag:r.hg,k=x>y?'W':x===y?'D':'L';return '<span class="form-result form-'+k.toLowerCase()+'">'+k+'</span>'}).join('')+'</div>'+rows.slice(-6).reverse().map(r=>'<p class="office-note">'+esc(r.h)+' '+r.hg+'–'+r.ag+' '+esc(r.a)+'</p>').join(''):'<p class="muted">Play your first match to populate this dashboard.</p>')+'</section><section class="card"><h2>Player ratings</h2>'+(leaders.length?leaders.slice(0,10).map(({p,st})=>'<p class="office-note"><b>'+esc(p.name)+'</b> · '+st.apps+' apps · '+st.goals+' goals · '+(st.totalRating/st.apps).toFixed(2)+'</p>').join(''):'<p class="muted">Player performance leaders appear after matchday one.</p>')+'</section></div>';
 }
 if(name==='Staff'){let roles=[['assistant','Assistant coach','training','Training focus',['Balanced','Youth development','Technical coaching','Tactical preparation']],['scout','Chief scout','focus','Recruitment focus',['Recruitment','Youth discovery','Market intelligence']],['physio','Head physio','focus','Medical focus',['Recovery','Injury prevention','Fitness']]];return '<div class="eyebrow">Club operations</div><h1>Backroom staff</h1><p class="muted">Specialists improve first-team development, academy progress, recruitment and recovery. Focus changes take effect immediately.</p><div class="grid">'+roles.map(([key,title,field,label,choices])=>{let x=s.staff[key];return '<section class="card"><div class="staff-avatar">'+title[0]+'</div><small>'+esc(title)+'</small><h2>'+esc(x.name)+'</h2><div class="number">'+x.skill+' <small>/ 100</small></div><p>'+esc(x.summary)+'</p><label>'+label+'<br><select data-staff-focus="'+key+'" data-staff-field="'+field+'">'+options(choices,x[field])+'</select></label></section>'}).join('')+'</div><div class="split" style="margin-top:14px"><section class="card"><h2>Current effects</h2><p>Assistant coach: '+(Math.round(s.staff.assistant.skill*.25))+'% faster attribute training'+(s.staff.assistant.focus==='Youth development'?' plus an extra 35% academy training rate.':'.')+'</p><p>Chief scout: '+(Math.round(s.staff.scout.skill*.035*10)/10)+' recruitment interest and '+(s.staff.scout.focus==='Youth discovery'?'improved youth potential.':'better player knowledge.')+'</p><p>Head physio: '+(Math.round((.3+s.staff.physio.skill*.008)*100)/100)+' days of injury recovery per calendar day.</p></section><section class="card"><h2>Department links</h2><button data-nav="Youth Academy">Youth academy</button> <button data-nav="Training">Training</button> <button data-nav="Medical Centre">Medical centre</button> <button data-nav="Scouting">Scouting</button></section></div>';}
 if(name==='Medical Centre'){
  let injured=team.filter(p=>s.people.injury[p.id]),watch=team.filter(p=>!s.people.injury[p.id]&&p.fitness<80);
  return '<div class="eyebrow">Health and availability</div><h1>Medical Centre</h1><p class="muted">Injury status and recovery estimates.</p><div class="grid">'+[['Injured',injured.length],['Fitness watch',watch.length],['Available',team.length-injured.length]].map(([a,b])=>'<section class="card"><small>'+a+'</small><div class="number">'+b+'</div></section>').join('')+'</div><section class="card"><h2>Injury room</h2>'+(injured.length?'<div class="scroll"><table><tr><th>Player</th><th>Injury</th><th>Recovery estimate</th><th>Fitness</th></tr>'+injured.map(p=>'<tr><td><button data-player="'+esc(p.id)+'">'+esc(p.name)+'</button></td><td>'+esc(s.people.injury[p.id].reason||'Injury')+'</td><td>'+Math.max(0,s.people.injury[p.id].until-s.calendar.total)+' days</td><td>'+p.fitness+'%</td></tr>').join('')+'</table></div>':'<p class="muted">No injuries right now. Injury and return-to-training updates will be posted to Inbox.</p>')+'</section><section class="card" style="margin-top:12px"><h2>Fitness watch</h2>'+(watch.length?watch.map(p=>'<p>'+esc(p.name)+' · '+p.fitness+'%</p>').join(''):'<p class="muted">All available players are above 80% fitness.</p>')+'<button data-nav="Training">Assign recovery plans</button></section>';
 }
 if(name==='Schedule'){
  let fixturesForClub=[];for(let i=s.day;i<Math.min(fixtures.length,s.day+12);i++){let pair=fixtures[i].find(x=>x.includes(s.club));if(pair)fixturesForClub.push({day:i,pair})}let recent=s.history.filter(r=>r.h===s.club||r.a===s.club).slice(-8).reverse();
  return '<div class="eyebrow">Season calendar</div><h1>Schedule</h1><p class="muted">Upcoming league fixtures and completed results.</p><div class="split"><section class="card"><h2>Upcoming fixtures</h2>'+(fixturesForClub.length?'<div class="scroll"><table><tr><th>Date</th><th>Competition</th><th>Fixture</th><th></th></tr>'+fixturesForClub.map(({day,pair})=>'<tr><td>'+esc(career.date(s,(day-s.day)*7))+'</td><td>League</td><td>'+esc(pair[0])+' vs '+esc(pair[1])+'</td><td>'+(day===s.day?'<button class="primary" data-act="start">Prepare</button>':'')+'</td></tr>').join('')+'</table></div>':'<p>Season complete.</p>')+'</section><section class="card"><h2>Recent results</h2>'+(recent.length?recent.map(r=>'<p class="office-note">'+esc(r.h)+' <b>'+r.hg+'–'+r.ag+'</b> '+esc(r.a)+'</p>').join(''):'<p class="muted">No matches played yet.</p>')+'</section></div>';
 }
 if(name==='Competitions'){
  let cup=s.market.cup||{remaining:[],round:0},europe=s.world.competitions.europe.history?.[0];return '<div class="eyebrow">League and cup</div><h1>Competitions</h1><div class="split"><section class="card scroll"><h2>'+esc(world.leagueFor(s.club,s)?.name||'Domestic league')+'</h2><table><tr><th>#</th><th>Club</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr>'+league().map(([n,t],i)=>'<tr class="'+(n===s.club?'highlight-row':'')+'"><td>'+(i+1)+'</td><td>'+esc(n)+'</td><td>'+t.p+'</td><td>'+t.w+'</td><td>'+t.d+'</td><td>'+t.l+'</td><td>'+(t.gf-t.ga)+'</td><td><b>'+t.pts+'</b></td></tr>').join('')+'</table></section><section class="card"><h2>Domestic Cup</h2><div class="number">'+(cup.champion?'🏆':'Round '+(cup.round+1))+'</div><p>'+(cup.champion?'Winners: '+esc(cup.champion):cup.remaining.length+' clubs remain in the draw')+'</p><p class="muted">Cup progress and prestige are updated through the competition news feed.</p><button data-nav="Manager office">Competition news</button></section></div><section class="card" style="margin-top:12px"><h2>European competitions · '+(europe?europe.season:'Qualification starts after your first season')+'</h2>'+(europe?'<div class="grid">'+europe.competitions.map(c=>'<article class="card"><h3>'+esc(c.name)+'</h3><div class="number">🏆</div><p><b>'+esc(c.winner)+'</b> beat '+esc(c.runner||'the finalist')+'</p><small>36 clubs · 8-match league phase · knockout rounds</small><p class="muted">'+(c.participants.includes(s.club)?'Your club qualified.':'Your club did not qualify this season.')+'</p></article>').join('')+'</div>':'<p class="muted">Qualification is drawn from domestic league placement after the season ends.</p>')+'</section>';
 }
 if(name==='Scouting'){
  let windowOpen=market.windowOpen(s),pool=world.scout(s,clubs,filter).filter(x=>x.club!==s.club).slice(0,24),assign=s.world.scouting.assignments, countries=[...new Set(clubs.map(c=>c.country))].sort(),positions=['All positions','GK','CB','FB','DM','CM','AM','W','ST'];
  return '<div class="eyebrow">Recruitment department</div><h1>Scouting</h1><p class="muted">Assign staff to a country and position. Knowledge and confidence improve with time; scout skill accelerates discovery.</p><div class="grid">'+[['Targets shown',pool.length],['Active assignments',assign.length],['Rival bids',s.market.bids.filter(b=>b.status==='Open'&&b.expires>s.market.week).length],['Window',windowOpen?'Open':'Closed']].map(([a,b])=>'<section class="card"><small>'+a+'</small><div class="number">'+b+'</div></section>').join('')+'</div><section class="card"><h2>Scout assignments</h2><div class="row"><label>Country<br><select id="scout-country">'+options(countries,countries[0])+'</select></label><label>Position<br><select id="scout-position">'+options(positions,'All positions')+'</select></label><button class="primary" data-world="scout-add">Assign scout</button></div>'+(assign.length?'<div class="row" style="margin-top:12px">'+assign.map((a,i)=>'<span class="pill">'+esc(a.country)+' · '+esc(a.position||'All positions')+' · '+(a.days||0)+' days <button data-world="scout-remove" data-index="'+i+'">×</button></span>').join('')+'</div>':'<p class="muted">No active assignments. Search still shows basic estimates; assignments add knowledge over time.</p>')+'</section><input id="search" placeholder="Scout player, club or position" value="'+esc(filter)+'"><section class="card scroll" style="margin-top:12px"><table><tr><th>Player</th><th>Club</th><th>Age</th><th>Position</th><th>OVR estimate</th><th>POT estimate</th><th>Confidence</th><th>Market value</th><th></th></tr>'+pool.map(x=>{let p=x.player;return '<tr><td><button data-player="'+esc(p.id)+'">'+esc(p.name)+'</button></td><td>'+esc(x.club)+'</td><td>'+p.age+'</td><td>'+esc(p.position)+'</td><td>'+p.ovr+'</td><td>'+p.potential+'</td><td>'+x.confidence+'%</td><td>'+money(x.value)+'</td><td><button data-mkt="open" data-type="Permanent" data-id="'+esc(p.id)+'" data-from="'+esc(x.club)+'" '+(!windowOpen?'disabled':'')+'>Negotiate</button></td></tr>'}).join('')+'</table></section>';
 }
 if(name==='Club Info'){
  let t=s.table[s.club],rank=league().findIndex(([n])=>n===s.club)+1;return '<div class="eyebrow">Club profile</div><h1>'+esc(s.club)+'</h1><div class="grid">'+[['League',club.league],['Country',club.country],['UEFA rank',club.rank||'—'],['Prestige',marketClub.prestige.toFixed(1)+' / 100'],['Trophies',marketClub.trophies],['League position',rank+' / '+league().length]].map(([a,b])=>'<section class="card"><small>'+a+'</small><div class="number">'+esc(b)+'</div></section>').join('')+'</div><div class="split"><section class="card"><h2>Football identity</h2><p>'+esc(club.style)+'</p><h3>Strengths</h3>'+club.strengths.map(x=>'<span class="pill">'+esc(x)+'</span>').join('')+'<h3>Risks</h3>'+club.risks.map(x=>'<span class="pill">'+esc(x)+'</span>').join('')+'</section><section class="card"><h2>Season record</h2><p>'+t.p+' played · '+t.w+' wins · '+t.d+' draws · '+t.l+' losses</p><p>'+t.gf+' goals scored · '+t.ga+' conceded · '+t.pts+' points</p><button data-nav="Finances">Club finances</button> <button data-nav="Club Vision">Club vision</button></section></div>';
 }
 if(name==='Club Vision'){
  let goals=['Win the league','Qualify for Champions League','Develop academy players','Improve club finances','Play attacking football'];if(!s.vision){s.vision={goal:goals[1],style:'Balanced'};save()}return '<div class="eyebrow">Boardroom</div><h1>Club Vision</h1><p class="muted">Set this save’s long-term objective and football identity.</p><div class="split"><section class="card"><h2>Board objective</h2><label>Primary objective<br><select data-vision="goal">'+options(goals,s.vision.goal)+'</select></label><p class="muted" style="margin-top:12px">Your objective is saved with this career and gives the season a clear target.</p></section><section class="card"><h2>Football identity</h2><label>Preferred style<br><select data-vision="style">'+options(['Balanced','Possession football','High pressing','Counterattacking','Low block'],s.vision.style)+'</select></label><p class="muted" style="margin-top:12px">Match the identity through your formation, pressing, defensive line and transition settings.</p><button data-nav="Tactics">Align tactics</button></section></div><section class="card" style="margin-top:12px"><h2>Current vision</h2><div class="number">'+esc(s.vision.goal)+'</div><p>Preferred identity: '+esc(s.vision.style)+'</p></section>';
 }
 if(name==='Finances'){
  let payroll=market.payroll(s,s.club),players=team.slice().sort((a,b)=>s.market.players[b.id].wage-s.market.players[a.id].wage),f=s.world.teams[s.club],income=f.season.income||0,expenses=f.season.expenses||0,ffp=expenses>income*1.08||f.balance< -100;
  return '<div class="eyebrow">Club accounts</div><h1>Finances</h1><p class="muted">All amounts are simulation estimates in €000. Price, sponsorship, facilities and borrowing affect the club balance over calendar time.</p><div class="grid">'+[['Transfer budget',money(marketClub.budget)],['Club balance','€'+Math.round(f.balance).toLocaleString()+'k'],['Weekly payroll','€'+payroll+'k'],['Wage limit','€'+marketClub.wageLimit+'k'],['Season income','€'+Math.round(income).toLocaleString()+'k'],['Season costs','€'+Math.round(expenses).toLocaleString()+'k'],['Debt','€'+Math.round(f.debt).toLocaleString()+'k'],['Ticket price','€'+(f.ticketPrice||22)]].map(([a,b])=>'<section class="card"><small>'+a+'</small><div class="number">'+esc(b)+'</div></section>').join('')+'</div>'+(ffp?'<section class="card warning"><b>Financial monitoring:</b> spending is running ahead of income. Reduce costs or improve revenue to avoid a transfer restriction and board review.</section>':'')+'<div class="split"><section class="card"><h2>Matchday pricing</h2><label>Adult ticket price<br><select data-world="ticket-price">'+options(['€15','€22','€30','€40'],['€15','€22','€30','€40'][[15,22,30,40].indexOf(f.ticketPrice||22)])+'</select></label><p class="muted">Higher prices increase gate income but can lower attendance and fan mood.</p><h2>Facility projects</h2>'+['training','youth','medical','scouting'].map(k=>'<p>'+k[0].toUpperCase()+k.slice(1)+' · level '+f.facilities[k]+' / 10 · <button data-world="upgrade" data-facility="'+k+'">Start upgrade · €'+(f.facilities[k]*4+8)+'k · '+(14+f.facilities[k]*5)+' days</button></p>').join('')+'<p>Stadium capacity '+f.capacity.toLocaleString()+' · <button data-world="stadium">Add 2,000 seats · €35k · 60 days</button></p></section><section class="card"><h2>Financing and partners</h2><p>Current sponsor: <b>'+esc(f.sponsor.name)+'</b> · €'+f.sponsor.weekly+'k/week · through '+f.sponsor.until+'</p><button data-world="sponsor">Request sponsorship offers</button> <button data-world="takeover">Review takeover offers</button> <button data-world="loan">Borrow €50k</button>'+ (f.sponsorOffers?.length?'<div class="offer-list">'+f.sponsorOffers.map((o,i)=>'<p><b>'+esc(o.name)+'</b> · €'+o.weekly+'k/week · €'+o.bonus+'k performance bonus · '+o.years+' years <button data-world="sponsor-accept" data-index="'+i+'">Accept</button></p>').join('')+'</div>':'')+'<p>Current debt: €'+f.debt+'k · interest and weekly repayment are applied automatically.</p><p>Estimated season income: €'+Math.round(income)+'k · spending: €'+Math.round(expenses)+'k · net: €'+Math.round(income-expenses)+'k.</p><button class="primary" data-mkt="budget">Adjust transfer and wage budgets</button></section></div><section class="card scroll" style="margin-top:12px"><h2>Contracts and wages</h2><table><tr><th>Player</th><th>OVR</th><th>Role</th><th>Weekly wage</th><th>Contract</th></tr>'+players.map(p=>{let x=s.market.players[p.id];return '<tr><td><button data-player="'+esc(p.id)+'">'+esc(p.name)+'</button></td><td>'+p.ovr+'</td><td>'+esc(x.role)+'</td><td>€'+x.wage+'k</td><td>'+x.years.toFixed(1)+' years</td></tr>'}).join('')+'</table></section>';
 }
 if(name==='Dev. Centre'){
  let d=dev.config(s),rows=team.map(p=>({p,r:dev.record(s,p)})),individual=rows.filter(x=>x.r.plan!=='Team default').length,retraining=rows.filter(x=>x.r.plan==='Retrain');return '<div class="eyebrow">Player growth</div><h1>Development Centre</h1><p class="muted">Monitor individual development, potential and position retraining.</p><div class="grid">'+[['Squad plan',d.defaultPlan],['Intensity',d.intensity],['Individual plans',individual],['Retraining',retraining.length]].map(([a,b])=>'<section class="card"><small>'+a+'</small><div class="number">'+esc(b)+'</div></section>').join('')+'</div><section class="card scroll"><table><tr><th>Player</th><th>Age</th><th>OVR / POT</th><th>Plan</th><th>Position progress</th></tr>'+rows.map(({p,r})=>'<tr><td><button data-player="'+esc(p.id)+'">'+esc(p.name)+'</button></td><td>'+p.age+'</td><td>'+p.ovr+' / '+p.potential+'</td><td>'+esc(r.plan==='Team default'?d.defaultPlan:r.plan)+'</td><td>'+(r.plan==='Retrain'?esc(r.target)+' · '+Math.round(r.progress||0)+'%':'—')+'</td></tr>').join('')+'</table></section><section class="card" style="margin-top:12px"><h2>Recent training changes</h2>'+(d.lastChanges?.length?d.lastChanges.map(x=>'<p>'+esc(x)+'</p>').join(''):'<p class="muted">Growth updates after each matchday.</p>')+'<button data-nav="Training">Open training plans</button></section>';
 }
 return '<h1>'+esc(name)+'</h1><p class="muted">This area is ready for the next management module.</p>';
}
let marketDraft=null,marketTab='Market';
function stateLoans(){return (s.market.loans||[]).filter(l=>l.status==='Active'&&(l.to===s.club||l.from===s.club))}
function marketNav(){
  return '<nav class="transfer-tabs" aria-label="Transfer centre sections">'+['Market','Offers','Loans','Club profiles','Transfer news','Cup'].map(t=>'<button data-mkt="tab" data-tab="'+esc(t)+'" class="transfer-tab '+(marketTab===t?'selected':'')+'" aria-pressed="'+(marketTab===t)+'">'+esc(t)+(t==='Offers'?' <b>'+market.incoming(s).length+'</b>':t==='Loans'?' <b>'+stateLoans().length+'</b>':'')+'</button>').join('')+'</nav>';
}
function transfers(){
 let state=s.market,me=state.clubs[s.club],open=market.windowOpen(s);
 let nextWindow=open?(s.calendar.day<42?career.date(s,42-s.calendar.day):career.date(s,203-s.calendar.day)):s.calendar.day<168?career.date(s,168-s.calendar.day):career.date(s,365-s.calendar.day);
  let head='<section class="transfer-hero"><div><div class="eyebrow">Recruitment department · '+esc(career.date(s))+'</div><h1>Transfer centre</h1><p>'+(open?'Negotiations are open until '+esc(nextWindow)+'.':'The next window opens '+esc(nextWindow)+'.')+' Market values move with form, playing time and contracts.</p></div><div class="transfer-hero-actions"><span class="window-pill '+(open?'window-open':'window-closed')+'">'+(open?'Window open':'Window closed')+'</span><button data-mkt="budget">Adjust budgets</button><button data-nav="Manager office">Transfer inbox'+(market.incoming(s).length?' · '+market.incoming(s).length:'')+'</button></div></section><div class="grid transfer-metrics">'+[
  ['Transfer budget',money(me.budget)],['Weekly wages','€'+market.payroll(s,s.club)+'k / '+me.wageLimit+'k'],
  ['Club prestige',me.prestige.toFixed(1)+' / 100'],['Window',open?'Open':'Closed']
 ].map(([a,b])=>'<div class="card"><small>'+esc(a)+'</small><div class="number">'+esc(b)+'</div></div>').join('')+'</div>'+
  marketNav();
 if(marketTab==='Offers'){
  let bids=market.incoming(s);
   return head+'<section class="card transfer-section"><div class="transfer-section-head"><div><div class="eyebrow">Club approaches</div><h2>Offers for your players</h2></div><span class="pill">'+bids.length+' active</span></div>'+(bids.length?bids.map(b=>{
   let p=market.player(s,b.from,b.player),i=state.bids.indexOf(b);
    return '<article class="transfer-offer"><div class="offer-club"><div class="club-crest small-crest">'+esc(b.to.split(/\s+/).map(x=>x[0]).join('').slice(0,3))+'</div><div><small>APPROACH FROM</small><h3>'+esc(b.to)+'</h3><span class="muted">Expires in '+(b.expires-state.week)+' matchdays</span></div></div><div class="offer-player"><small>PLAYER</small><b>'+(p?'<button data-player="'+esc(p.id)+'">'+esc(p.name)+'</button>':'Player')+'</b><small>'+esc(p?.position||'Squad player')+' · OVR '+(p?.ovr??'—')+'</small></div><div class="offer-terms"><div><small>Offer type</small><b>'+(b.type==='Loan'?'Loan':'Transfer')+'</b></div><div><small>Fee</small><b>'+money(b.fee)+'</b></div><div><small>Weekly wage</small><b>€'+b.wage+'k</b></div></div><div class="row offer-actions"><button class="primary" data-mkt="accept" data-index="'+i+'">Accept</button><button data-mkt="decline" data-index="'+i+'">Reject</button></div></article>';
   }).join(''):'<div class="transfer-empty"><span>↗</span><h3>No active approaches</h3><p>Offers for your players will appear here and in the Inbox.</p></div>')+'</section>';
 }
 if(marketTab==='Loans'){
  let loans=stateLoans();
  return head+'<section class="card"><h2>Loan register</h2>'+(loans.length?loans.map(l=>'<article class="office-note"><b>'+esc(l.name)+'</b> · '+(l.to===s.club?'On loan to your club':'Loaned out from your club')+'<p>'+esc(l.from)+' → '+esc(l.to)+' · '+money(l.fee)+' loan fee · €'+l.wage+'k/week · returns '+esc(career.date(s,l.end-s.calendar.total))+'</p>'+(l.purchaseObligation?'<p class="muted">Purchase obligation recorded: '+money(l.purchaseObligation)+'</p>':'')+(l.purchaseOption&&l.to===s.club?'<p>Purchase option: '+money(l.purchaseOption)+' <button class="primary" data-mkt="exercise-loan" data-id="'+esc(l.id)+'">Exercise purchase option</button></p>':'')+'</article>').join(''):'<p class="muted">No current loans. Loan talks can include an optional or obligatory permanent purchase fee.</p>')+'</section>';
 }
 if(marketTab==='Club profiles'){
  return head+'<div class="card scroll"><table><tr><th>Club</th><th>Prestige</th><th>Negotiation approach</th><th>Trophies</th></tr>'+
   Object.entries(state.clubs).sort((a,b)=>b[1].prestige-a[1].prestige).map(([c,x])=>'<tr><td>'+esc(c)+'</td><td>'+x.prestige.toFixed(1)+'</td><td>'+esc(x.policy)+'<br><small>'+esc(market.policies[x.policy].description)+'</small></td><td>'+x.trophies+'</td></tr>').join('')+'</table></div>';
 }
 if(marketTab==='Transfer news'){
   return head+'<section class="card transfer-section"><div class="transfer-section-head"><div><div class="eyebrow">Around the market</div><h2>Transfer news</h2></div><button data-nav="Manager office">Open Inbox feed</button></div>'+(state.news.length?state.news.map(n=>'<article class="transfer-news-item"><span class="news-mark">↗</span><div><small>Matchday '+n.week+(n.club?' · '+esc(n.club):'')+'</small><p>'+esc(n.text)+'</p></div></article>').join(''):'<div class="transfer-empty"><h3>No transfer updates yet</h3><p>Negotiation responses, offers and completed moves appear here.</p></div>')+'</section>';
 }
 if(marketTab==='Cup'){
  let cup=state.cup;
  return head+'<div class="card"><h2>Touchline Cup</h2><p>'+(cup.champion?'Winners · '+esc(cup.champion):'Round '+(cup.round+1)+' · '+cup.remaining.length+' clubs in the main draw')+'</p><p class="muted">Cup wins increase club prestige.</p>'+cup.remaining.map(c=>'<span class="pill">'+esc(c)+'</span>').join('')+'</div>';
 }
  let pool=clubs.filter(c=>c.name!==s.club).flatMap(c=>squad(c.name).map(p=>({...p,from:c.name}))).filter(p=>!filter||(p.name+' '+p.from).toLowerCase().includes(filter.toLowerCase())).sort((a,b)=>state.players[b.id].value-state.players[a.id].value).slice(0,100),talks=Object.values(state.negotiations||{}).filter(t=>t.to===s.club&&!['signed','cancelled'].includes(t.stage));
  let activeTalks=talks.length?'<section class="card transfer-section" style="margin-top:16px"><div class="transfer-section-head"><div><div class="eyebrow">Your active discussions</div><h2>Negotiations in progress</h2></div><span class="pill">'+talks.length+' open</span></div>'+talks.map(t=>{let p=market.player(s,t.from,t.player);return '<article class="active-talk"><div><b>'+(p?esc(p.name):'Player')+'</b><small>'+esc(t.from)+' · '+(t.type==='Loan'?'Loan':'Permanent')+' · '+esc(t.stage)+'</small></div><p>'+esc(t.reply||'You have started discussions.')+'</p><button class="primary" data-mkt="resume" data-from="'+esc(t.from)+'" data-id="'+esc(t.player)+'">Resume discussion</button></article>'}).join('')+'</section>':'';
  let ownListings=squad(s.club).filter(p=>state.players[p.id]?.listing),listingRows=squad(s.club).slice().sort((a,b)=>b.ovr-a.ovr);
  let listedUi='<section class="card transfer-section" style="margin-top:16px"><div class="transfer-section-head"><div><div class="eyebrow">Squad sales and loans</div><h2>Manage player listings</h2></div><span class="pill">'+ownListings.length+' listed</span></div><p class="muted">Choose a transfer listing or loan listing. Interested clubs will send offers to your Inbox; listed players are never moved without your decision.</p><div class="scroll"><table><tr><th>Player</th><th>Position</th><th>OVR</th><th>Value</th><th>Listing status</th><th>Action</th></tr>'+listingRows.map(p=>{let status=state.players[p.id]?.listing||'';return '<tr><td><button data-player="'+esc(p.id)+'">'+esc(p.name)+'</button></td><td>'+esc(p.position)+'</td><td>'+p.ovr+'</td><td>'+money(state.players[p.id]?.value||0)+'</td><td>'+(status?esc(status)+' listed':'Not listed')+'</td><td><button data-mkt="listing" data-id="'+esc(p.id)+'" data-listing="Transfer">Transfer list</button> <button data-mkt="listing" data-id="'+esc(p.id)+'" data-listing="Loan">Loan list</button> '+(status?'<button data-mkt="listing" data-id="'+esc(p.id)+'" data-listing="None">Remove</button>':'')+'</td></tr>'}).join('')+'</table></div></section>';
  return head+activeTalks+listedUi+'<section class="transfer-section market-search"><div class="transfer-section-head"><div><div class="eyebrow">Recruitment targets</div><h2>Find your next signing</h2></div><span class="pill">'+pool.length+' shown</span></div><input id="search" placeholder="Search player or club" value="'+esc(filter)+'"></section><div class="card scroll transfer-market-table" style="margin-top:12px"><table><tr><th>Player</th><th>Club</th><th>OVR</th><th>Market value</th><th>Interest</th><th></th></tr>'+
 pool.map(p=>{
  let x=state.players[p.id],b=market.active(s,p.id).length;
  return '<tr><td>'+esc(p.name)+'</td><td>'+esc(p.from)+'</td><td>'+p.ovr+'</td><td>'+money(x.value)+'</td><td>'+(b?b+' rival bid'+(b===1?'':'s'):'—')+'</td><td><button data-mkt="open" data-type="Permanent" data-id="'+esc(p.id)+'" data-from="'+esc(p.from)+'" '+(!open?'disabled':'')+'>Permanent</button> <button data-mkt="open" data-type="Loan" data-id="'+esc(p.id)+'" data-from="'+esc(p.from)+'" '+(!open?'disabled':'')+'>Loan</button></td></tr>';
 }).join('')+'</table></div><p class="muted">Market values change during the season. Enter your own offer to begin negotiations.</p>';
}
function draftModal(){
 let d=marketDraft,p=market.player(s,d.from,d.id);if(!p){modal=null;return}
 let x=s.market.players[p.id],b=market.active(s,p.id),t=market.talkFor(s,d.from,d.id,s.club)||market.openTalk(s,d.from,p,s.club,d.type||'Permanent'),pending=t.pending;
 modal='<div class="overlay"><section class="modal"><div class="row spread"><div class="eyebrow">Transfer negotiation</div><button data-mkt="close">Close</button></div>'+
 '<h2>'+esc(p.name)+'</h2><p>'+esc(d.from)+' · OVR '+p.ovr+' · '+money(x.value)+' market value</p>'+
 '<p><span class="pill">'+esc(s.market.clubs[d.from].policy)+'</span> · '+(t.type==='Loan'?'Loan discussion':'Permanent transfer')+' · Contract remaining '+x.years.toFixed(1)+' years</p>'+
 (x.source?'<p><a class="link" target="_blank" rel="noopener" href="'+esc(x.source)+'">Transfermarkt starting value</a> · '+money(x.initial)+'</p>':'<p class="muted">Starting value estimated by the game.</p>')+
 '<h3>Rival interest</h3>'+(b.length?b.map(v=>'<p class="pill">'+esc(v.to)+' interested</p>').join(''):'<p class="muted">No competing bids currently known.</p>')+
  '<div class="negotiation-reply">'+esc(t.reply||'Fee and wage discussions happen separately. Each club and player takes time to respond.')+'</div>'+
 (pending?'<p><b>Response due '+esc(career.date(s,pending.readyAt-s.calendar.total))+'</b> · '+Math.max(0,pending.readyAt-s.calendar.total)+' days remain.</p><div class="row"><button data-mkt="one-day">Advance one day</button><button class="primary" data-mkt="wait">Advance to response</button></div>':
 t.stage==='fee'?'<h3>'+(t.type==='Loan'?'Loan fee negotiation':'Transfer fee negotiation')+'</h3><div class="row"><label>'+(t.type==='Loan'?'Loan fee':'Transfer fee')+' (€m)<br><input id="mkt-fee" type="number" min="0" step=".1" placeholder="Your offer" value="'+esc(d.fee||'')+'"></label>'+(t.type==='Loan'?'<label>Purchase option (€m)<br><input id="mkt-loan-option" type="number" min="0" step=".1" value="'+esc(t.loanTerms?.purchaseOption||'')+'"></label><label>Purchase obligation (€m)<br><input id="mkt-loan-obligation" type="number" min="0" step=".1" value="'+esc(t.loanTerms?.purchaseObligation||'')+'"></label>':'')+'<button class="primary" data-mkt="submit-fee">Submit fee offer</button>'+(t.counterFee?'<button data-mkt="use-counter" data-counter="'+t.counterFee+'">Use club counter · '+money(t.counterFee)+'</button>':'')+'</div>':
 t.stage==='wage'?'<h3>Player contract and wages</h3><div class="grid"><label>Weekly wage (€k)<br><input id="mkt-wage" type="number" min="0" step="1" placeholder="Your offer" value="'+esc(d.wage||'')+'"></label><label>Contract length (years)<br><input id="mkt-years" type="number" min="1" max="5" step="1" value="'+esc(d.years||4)+'"></label><label>Squad role<br><select id="mkt-role">'+market.roles.map(r=>'<option '+((d.role||t.role)===r?'selected':'')+'>'+r+'</option>').join('')+'</select></label><button class="primary" data-mkt="submit-wage">Submit contract offer</button>'+(t.counterWage?'<button data-mkt="use-wage-counter" data-counter="'+t.counterWage+'">Use player counter · €'+t.counterWage+'k/week</button>':'')+'</div><p class="muted">The player considers wages, contract length, role, ambition, loyalty and rival interest. They respond after a separate discussion.</p>':
 t.stage==='ready'?'<p>Transfer fee agreed · €'+Number(t.fee).toFixed(1)+'m<br>Wages agreed · €'+t.wage+'k/week · '+esc(t.role)+'<br>Contract length · '+(t.years||4)+' years</p><button class="primary" data-mkt="terms">Review final terms</button>':
 '<p>The discussion is '+esc(t.stage)+'.</p><button data-mkt="close">Close discussion</button>')+'</section></div>';
}
function signingScreen(p,d,signed=false){
 modal='<div class="overlay"><section class="modal"><div class="eyebrow">'+(signed?'Transfer completed':'Final confirmation')+'</div>'+
 '<h2>'+(signed?esc(p.name)+' signed':'Confirm signing')+'</h2><p>'+(signed?esc(p.name)+' has joined '+esc(s.club)+'.':'The club and player accepted your terms. Review them before completing the transfer.')+'</p>'+
 '<div class="grid">'+[['Player',p.name],['From',d.from],['To',s.club],['Transfer fee',money(d.fee)],['Weekly wage','€'+d.wage+'k'],['Contract length',(d.years||4)+' years'],['Squad role',d.role]].map(([k,v])=>'<div class="card"><small>'+esc(k)+'</small><div><b>'+esc(v)+'</b></div></div>').join('')+'</div>'+(!signed&&d.type!=='Loan'?'<div class="row"><label>Release clause (€m)<br><input id="mkt-release-clause" type="number" min="0" step=".1" value="'+esc(d.releaseClause||'')+'"></label><label>Sell-on clause to '+esc(d.from)+' (%)<br><input id="mkt-sell-on" type="number" min="0" max="30" step="1" value="'+esc(d.sellOn||'')+'"></label></div>':'')+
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
 if(d.mkt==='listing'){let p=market.player(s,s.club,d.id),x=s.market.players[d.id];if(p&&x){x.listing=d.listing==='None'?null:d.listing;message=x.listing?p.name+' added to the '+x.listing.toLowerCase()+' list. Interested clubs can approach you.':p.name+' removed from your lists.';save()}render();return true}
 if(d.mkt==='exercise-loan'){let result=market.exerciseLoanOption(s,d.id);message=result.text;if(result.ok)s.xi=selectXI(s.club,s.shape);save();render();return true}
  if(d.mkt==='resume'){
   let p=market.player(s,d.from,d.id),t=market.talkFor(s,d.from,d.id,s.club);
   if(!p||!t){message='This negotiation is no longer available.';render();return true}
   marketDraft={id:p.id,from:d.from,type:t.type,fee:t.fee??'',wage:t.wage??'',role:t.role,years:t.years||4};draftModal();save();render();return true;
  }
 if(d.mkt==='open'){
  let p=market.player(s,d.from,d.id);if(!p)return true;
  if(d.type==='Loan'&&!market.windowOpen(s)){message='The transfer window is closed.';render();return true}
  market.survey(s,d.from,p);let q=market.quote(s,d.from,p,s.club),type=d.type||'Permanent';
  marketDraft={id:p.id,from:d.from,type,fee:'',wage:'',role:q.role};market.openTalk(s,d.from,p,s.club,type);draftModal();save();render();return true;
 }
 if(d.mkt==='close'){modal=null;marketDraft=null;render();return true}
 if(d.mkt==='edit'&&marketDraft){draftModal();render();return true}
 if(d.mkt==='done'||d.mkt==='squad'){modal=null;marketDraft=null;if(d.mkt==='squad')view='Squad';render();return true}
 if(d.mkt==='confirm'&&marketDraft){
  let t=market.talkFor(s,marketDraft.from,marketDraft.id,s.club),p=market.player(s,marketDraft.from,marketDraft.id);
  if(!p){modal=null;marketDraft=null;message='The player has moved.';render();return true}
  if(t?.stage!=='ready'){message='Both the transfer fee and player contract must be agreed first.';draftModal();render();return true}
  let terms=t.type==='Loan'?(t.loanTerms||{}):{releaseClause:Number(document.getElementById('mkt-release-clause')?.value)||0,sellOn:Number(document.getElementById('mkt-sell-on')?.value)||0};
  let result=t.type==='Loan'?market.completeLoan(s,t.from,s.club,p,t.fee,t.wage,t.role,90,terms):market.negotiate(s,t.from,p,s.club,t.fee,t.wage,t.role,false,t.years||4,terms);
  if(result.ok){t.stage='signed';t.reply='The deal is complete.';career.notice(s,p.name+' has joined '+s.club+'. Review the signing in the squad.', 'transfer-signed',p);signingScreen(p,{...t,from:t.from},true);save();render();return true}
  t.reply=result.text;draftModal();save();render();return true;
 }
 if(['submit-fee','submit-wage','one-day','wait','use-counter','use-wage-counter','terms'].includes(d.mkt)&&marketDraft){
  let draft=marketDraft,p=market.player(s,draft.from,draft.id),t=market.talkFor(s,draft.from,draft.id,s.club);
  if(!p||!t){modal=null;message='Negotiation is no longer available.';render();return true}
  if(d.mkt==='submit-fee'){
   let amount=Number(document.getElementById('mkt-fee')?.value);
   if(!Number.isFinite(amount)||amount<0){t.reply='Enter a non-negative fee offer.';draft.fee='';draftModal();render();return true}
   if(t.type==='Loan')t.loanTerms={purchaseOption:Number(document.getElementById('mkt-loan-option')?.value)||0,purchaseObligation:Number(document.getElementById('mkt-loan-obligation')?.value)||0};
   draft.fee=amount;let res=market.submitFee(s,draft.from,p,s.club,amount,t.type);t.reply=res.text||t.reply;
  }else if(d.mkt==='submit-wage'){
   let amount=Number(document.getElementById('mkt-wage')?.value),years=Number(document.getElementById('mkt-years')?.value),role=document.getElementById('mkt-role')?.value||'Rotation';
   if(!Number.isFinite(amount)||amount<0){t.reply='Enter a non-negative weekly wage.';draftModal();render();return true}
   draft.wage=amount;draft.years=years;draft.role=role;let res=market.submitWage(s,draft.from,p,s.club,amount,role,years);t.reply=res.text||t.reply;
  }else if(d.mkt==='use-counter'){draft.fee=Number(d.counter);}
  else if(d.mkt==='use-wage-counter'){draft.wage=Number(d.counter);}
  else if(d.mkt==='terms'){
   if(t.stage!=='ready'){t.reply='The fee and contract stages both need agreement before final review.'}
   else {signingScreen(p,{...t,from:draft.from});save();render();return true}
  }else{
   let n=d.mkt==='wait'?Math.max(1,(t.pending?.readyAt||s.calendar.total+1)-s.calendar.total):1;
   career.advanceDays(s,n);market.advanceTalks(s);market.processLoans(s);
  }
  draftModal();save();render();return true;
 }
 if(d.mkt==='accept'||d.mkt==='decline'){
  let result=market.respond(s,+d.index,d.mkt==='accept');message=result.text;
  if(result.ok)s.xi=selectXI(s.club,s.shape);
  save();render();return true;
 }
 return true;
}


function office(){
  let list=s.inbox.slice(),openCount=list.filter(n=>n.status==='Open').length,transferCount=list.filter(n=>n.status==='Open'&&['transfer-bid','transfer-negotiation','transfer-signed'].includes(n.type)).length,week=s.awards.week[0],years=s.awards.season||[];
  if(!selectedInboxId||(officeTab!=='Transfer Window News'&&!list.some(n=>n.id===selectedInboxId)))selectedInboxId=list.find(n=>n.status==='Open')?.id||list[0]?.id||null;
 let selected=list.find(n=>n.id===selectedInboxId),weeklyPitch='';
 if(week){let lines=week.formation==='4-2-3-1'?[[0],[1,2,3,4],[5,6],[7,8,9],[10]]:week.formation==='3-4-3'?[[0],[1,2,3],[4,5,6,7],[8,9,10]]:week.formation==='4-4-2'?[[0],[1,2,3,4],[5,6,7,8],[9,10]]:[[0],[1,2,3,4],[5,6,7],[8,9,10]];let picked=new Set(),ordered=(shapes[week.formation]||shapes['4-3-3']).map(slot=>{let i=week.players.findIndex((p,j)=>!picked.has(j)&&p.slot===slot);if(i<0)i=week.players.findIndex((p,j)=>!picked.has(j)&&slot!=='GK'&&p.slot!=='GK');if(i>=0)picked.add(i);return week.players[i]});weeklyPitch='<div class="pitch weekly-pitch">'+lines.map(row=>'<div class="line">'+row.map(i=>ordered[i]?'<div class="playerdot">'+esc(ordered[i].name)+'<br><small>'+esc(ordered[i].slot)+' · '+ordered[i].rating.toFixed(1)+'</small></div>':'').join('')+'</div>').join('')+'</div>'}
 function replies(n){
  if(n.type==='playing-time')return [['promise','Promise regular chances'],['explain','Explain the competition'],['decline','Say no']];
  if(n.type==='holiday')return [['approve','Approve 12 day break'],['decline','Decline request']];
  if(n.type==='ultimatum')return [['agree','Accept their terms'],['decline','Refuse ultimatum']];
  if(n.type==='player-press')return n.issue==='retirement'?[['delay','Ask them to wait until season end'],['accept-retirement','Accept their retirement'],['private','Move this to a private meeting']]:[['support','Back the player publicly'],['private','Move this to a private meeting'],['reject','Reject their position']];
  if(n.type==='departure')return [['support','Convince them to stay'],['agree','Accept the transfer request'],['decline','Reject the request']];
  if(n.type==='rival')return [['read','Check transfer news']];
  if(n.type==='injury'||n.type==='wonderkid'||n.type==='board'||n.type==='return'||n.type==='award')return [['read','Acknowledge']];
  if(n.type==='meeting')return [['support','Listen and support'],['decline','End the meeting']];
  if(n.type==='job-offer')return [['accept-job','Accept job'],['decline-job','Decline offer']];
  if(n.type==='transfer-bid')return [['accept','Accept offer'],['decline','Reject offer']];
   if(n.type==='transfer-negotiation')return [['resume','Continue negotiations']];
   if(n.type==='transfer-signed')return [['view-squad','View player in squad']];
   if(n.type==='transfer-news')return [['read','Acknowledge']];
  return [['read','Dismiss']];
 }
 let tabs=['Inbox','Social Feed','News','Leagues in Focus','Around the World','Transfer Window News','Awards','Press Room'];
  let tabbar='<div class="office-tabs">'+tabs.map(t=>'<button class="office-tab '+(officeTab===t?'selected':'')+'" data-office-tab="'+esc(t)+'">'+esc(t)+(t==='Inbox'&&openCount?' <b>'+openCount+'</b>':t==='Transfer Window News'&&transferCount?' <b>'+transferCount+'</b>':'')+'</button>').join('')+'</div>';
 if(officeTab==='Press Room'){let last=s.history.filter(r=>r.h===s.club||r.a===s.club).slice(-1)[0],nextPair=next(),opponent=nextPair?(nextPair[0]===s.club?nextPair[1]:nextPair[0]):'the next season',headline=last?(last.h===s.club?last.hg:last.ag)+'–'+(last.h===s.club?last.ag:last.hg)+' against '+(last.h===s.club?last.a:last.h):'the opening fixture';return '<div class="office-head"><div><div class="eyebrow">Media room · '+esc(career.date(s))+'</div><h1>Press conference</h1></div><span class="pill">Media pressure '+Math.round(s.media?.pressure||0)+' / 100</span></div>'+tabbar+'<div class="split"><section class="card"><h2>Current story</h2><p>'+(last?'The last result was '+esc(headline)+'.':'Your first match is approaching against '+esc(opponent)+'.')+'</p><p class="muted">Your answer changes player morale, supporter reaction, media pressure and board confidence within modest limits.</p><div class="row"><button class="primary" data-press="honest">Give an honest assessment</button><button data-press="confident">Show confidence</button><button data-press="cautious">Lower expectations</button><button data-press="protect">Defend the squad</button></div></section><section class="card"><h2>Press relations</h2><div class="number">'+Math.round(s.media?.journalistTrust||50)+' / 100</div><p>Journalist relationships change as you answer. Repeated claims that conflict with results can increase pressure.</p></section></div><section class="card" style="margin-top:12px"><h2>Recent statements</h2>'+((s.media?.history||[]).slice(-8).reverse().map(x=>'<article class="office-note"><b>'+esc(x.date)+'</b> · '+esc(x.text)+'<p class="muted">'+esc(x.effect)+'</p></article>').join('')||'<p class="muted">No press conferences held yet.</p>')+'</section>'}
 if(officeTab==='Awards')return '<div class="office-head"><div><div class="eyebrow">Club communications</div><h1>News & Inbox</h1></div><span class="pill">'+openCount+' items need attention</span></div>'+tabbar+'<div class="split awards-view"><section class="card"><h2>Latest Team of the Week · '+esc(week?.formation||'—')+'</h2>'+(week?'<p class="muted">'+esc(week.date)+' · 11 players selected by performance and formation fit</p>'+weeklyPitch:'<p class="muted">The first selection arrives after matchday one.</p>')+'</section><section class="card"><h2>Player of the Month</h2>'+(s.awards.month.length?s.awards.month.slice(0,6).map(a=>'<article class="office-note"><b>'+esc(a.name)+'</b> · '+esc(a.club)+'<p class="muted">'+esc(a.date)+' · '+a.rating+' average across '+a.runs+' appearances</p></article>').join(''):'<p class="muted">The first award is decided after four matchweeks.</p>')+'</section></div><section class="card awards-history"><h2>Season honours</h2>'+(years.length?years.map(y=>'<article class="office-note"><h3>'+esc(y.season)+' · League champions '+esc(y.champion||'—')+'</h3>'+(y.ballon?'<p><b>Ballon d’Or · '+esc(y.ballon.name)+'</b> · '+esc(y.ballon.club)+' · '+y.ballon.rating+' average</p>':'')+(y.positions||[]).map(x=>'<span class="pill">'+esc(x.role)+' · '+esc(x.name)+' ('+esc(x.club)+')</span>').join('')+'</article>').join(''):'<p class="muted">Season awards will appear here.</p>')+'</section>';
  let feed=list.filter(n=>officeTab==='Inbox'||(officeTab==='Transfer Window News'?['rival','departure','player-press','transfer-bid','transfer-negotiation','transfer-signed','transfer-news'].includes(n.type):officeTab==='News'?['award','board','wonderkid','injury','return'].includes(n.type):true));
  if(officeTab==='Transfer Window News'){let marketItems=s.market.news.map((n,i)=>({id:'market-news-'+n.week+'-'+i,date:'Matchday '+n.week,name:n.player||'Transfer desk',text:n.text,status:'Read',type:'transfer-news',marketNews:true}));feed=[...feed,...marketItems]}
 let title=officeTab==='Inbox'?'All Items':officeTab==='Transfer Window News'?'Transfer and contract news':officeTab==='Leagues in Focus'?'League updates':officeTab==='Around the World'?'World football':officeTab;
  let active=feed.find(n=>n.id===selectedInboxId)||feed.find(n=>n.id===selected?.id)||feed[0];
 let itemList=feed.length?feed.map(n=>'<button class="inbox-item '+(active?.id===n.id?'chosen':'')+'" data-office-select="'+esc(n.id)+'"><span class="item-author">'+esc(n.name||'Club briefing')+'<time>'+esc(n.date)+'</time></span><b>'+esc(n.text.split(/[.!?]/)[0])+'</b><small>'+esc(n.status==='Open'?'Must respond':'Read')+' · '+esc(n.type.replace(/-/g,' '))+'</small></button>').join(''):'<div class="empty-state">Nothing to show yet.<br><small>Club updates and conversations appear here as your career develops.</small></div>';
  let detail=active?'<div class="inbox-detail"><div class="message-meta"><div class="sender-crest">'+esc((active.name||'CL').split(/\s+/).map(x=>x[0]).join('').slice(0,2))+'</div><div><small>'+esc(active.name||'Club briefing')+' · '+esc(active.date)+'</small><h2>'+esc(active.text.split(/[.!?]/)[0])+'</h2></div><span class="pill">'+esc(active.type.replace(/-/g,' '))+'</span></div><p class="message-body">'+esc(active.text)+'</p>'+(active.type==='player-press'?'<p class="message-fact">Game personality: '+esc(active.personality||'Unspecified')+' · Publicity '+(active.publicity||0)+' / 100 · Issue: '+esc(active.issue||'club concern')+'</p>':'')+(active.type==='holiday'?'<p class="muted">While away, the player will miss selection and recover extra fitness.</p>':'')+(active.type==='injury'&&active.player&&s.people.injury[active.player]?'<p class="message-fact">Expected recovery: '+Math.max(0,s.people.injury[active.player].until-s.calendar.total)+' days</p>':'')+(active.status==='Open'?'<div class="contract-panel"><h3>'+(['transfer-bid','transfer-negotiation','transfer-signed'].includes(active.type)?'TRANSFER ACTION':'MANAGER RESPONSE')+'</h3><div class="expectation-copy">'+(active.type==='transfer-bid'?'Review the terms and respond to the club here.':active.type==='transfer-negotiation'?'Pick up your fee or contract discussion where it currently stands.':'Choose how to respond. Your decision can affect morale, squad harmony and future transfer interest.')+'</div><div class="row response-actions">'+replies(active).map(([act,label])=>'<button class="'+(['promise','approve','agree','support','accept','resume','view-squad'].includes(act)?'primary':'')+'" data-office-reply="'+act+'" data-note="'+esc(active.id)+'">'+label+'</button>').join('')+'</div></div>':'<div class="read-status">✓ This item has been read or resolved.</div>')+'</div>':'<div class="empty-state">Select a message to read its details.</div>';
 return '<div class="office-head"><div><div class="eyebrow">Club communications · '+esc(career.date(s))+'</div><h1>News & Inbox</h1></div><div class="manager-status"><span class="live-dot"></span> '+esc(s.club)+'<br><small>Manager trust '+Math.round(s.managerTrust)+' / 100</small></div></div>'+tabbar+'<section class="inbox-shell"><div class="inbox-list-head"><span>⌕ &nbsp;'+esc(title)+'</span><span>'+feed.length+' items⌄</span></div><div class="inbox-scroll">'+itemList+'</div>'+detail+'</section>';
}
function managerPress(choice){let media=s.media||(s.media={pressure:0,journalistTrust:50,history:[]}),last=s.history.filter(r=>r.h===s.club||r.a===s.club).slice(-1)[0],won=last&&(last.h===s.club?last.hg>last.ag:last.ag>last.hg),lost=last&&(last.h===s.club?last.hg<last.ag:last.ag<last.hg);let copy={honest:'You gave a direct assessment of the team’s recent performance.',confident:'You backed the squad and said the club is ready for the next challenge.',cautious:'You lowered expectations and stressed that progress takes time.',protect:'You defended your players and asked the media to keep criticism proportionate.'}[choice]||'You spoke to the press.';if(choice==='honest'){media.journalistTrust=Math.min(99,media.journalistTrust+4);media.pressure=Math.max(0,media.pressure-2);if(won)s.managerTrust=Math.min(99,s.managerTrust+1);else if(lost)s.managerTrust=Math.max(20,s.managerTrust-1)}else if(choice==='confident'){media.pressure=Math.max(0,media.pressure-1);for(let id of s.xi)career.setMood(s,id,career.mood(s,id)+1)}else if(choice==='cautious'){media.journalistTrust=Math.max(0,media.journalistTrust-1);media.pressure=Math.min(99,media.pressure+1)}else if(choice==='protect'){media.journalistTrust=Math.max(0,media.journalistTrust-2);for(let id of s.xi)career.setMood(s,id,career.mood(s,id)+2)}media.history.push({date:career.date(s),text:copy,effect:'Press relationship '+Math.round(media.journalistTrust)+' · Pressure '+Math.round(media.pressure)});media.history=media.history.slice(-40);let post=career.notice(s,'Manager '+(s.managerName||'Manager')+': '+copy,'social');post.status='Read';message='Press conference complete. Your comments affected media pressure and the dressing room.';view='Manager office';officeTab='Press Room';save();render()}
function handleTransferInbox(n,action){
 if(n.type==='transfer-bid'){
  let bid=s.market.bids.find(b=>market.bidKey(b)===n.bidKey),index=bid?s.market.bids.indexOf(bid):-1;
  if(index<0){n.status='Resolved';n.reply='This offer has expired or was withdrawn.';message=n.reply;return}
  let result=market.respond(s,index,action==='accept');n.status='Resolved';n.reply=result.text;message=result.text;
  if(action==='accept'&&result.ok){s.xi=selectXI(s.club,s.shape);let p=find(s.club,n.player);if(p)career.notice(s,p.name+' has joined '+s.club+' after the club accepted '+bid.to+'’s offer.','transfer-signed',p)}
  return;
 }
 if(n.type==='transfer-negotiation'&&action==='resume'){
  let t=market.talkFor(s,n.from,n.player,s.club),p=market.player(s,n.from,n.player);
  if(!t||!p){n.status='Resolved';n.reply='This negotiation is no longer available.';message=n.reply;return}
  n.status='Resolved';n.reply='Negotiation reopened.';marketDraft={id:p.id,from:n.from,type:t.type,fee:t.fee??'',wage:t.wage??'',role:t.role,years:t.years||4};marketTab='Market';view='Transfers';draftModal();message='Negotiation reopened from Inbox.';return;
 }
 if(n.type==='transfer-signed'&&action==='view-squad'){n.status='Resolved';view='Squad';let p=find(s.club,n.player);if(p)profile(p.id);message='Opened '+(p?.name||'the new signing')+' in your squad.';return}
 n.status='Resolved';n.reply='Read';message='Transfer update marked as read.';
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
 function settings(){return '<h1>Save & settings</h1><div class="card"><p>Career saves automatically in this browser.</p><div class="row"><button data-act="save">Save now</button><button data-act="export">Export career</button><label>Import career <input type="file" id="import" accept=".json"></label></div><p class="muted">Changing clubs starts a new career. Export first to keep your current save.</p><button data-act="new-career">Start a new career</button></div><div class="card" style="margin-top:14px"><h2>About this database</h2><p>Independent football simulation. Attributes and potential are scouting estimates on a shared global scale. 90+ elite, 86–89 world class, 82–85 strong top-league starter, 78–81 starter, 74–77 rotation, 70–73 depth. Squad sources and available statistics appear in player profiles. The exhibition league, negotiations, wages and changing values are simulated. Initial market values are sourced from Transfermarkt where available.</p><a class="link" href="https://www.uefa.com/nationalassociations/uefarankings/club/">UEFA club rankings</a></div>'}
function profile(id){let p=find(s.club,id);if(!p)return;let evidence=Object.entries(p.observed||{}).filter(([,v])=>v!==null&&v!==''),stats=s.seasonStats[p.id]||{},last=stats.lastMatch;let groups={'Physical':['Pace','Acceleration','Agility','Balance','Stamina','Strength','Jumping','NaturalFitness','Recovery'],'Technical':['FirstTouch','BallControl','Dribbling','Technique','BallCarrying','PressResistance','LongThrows'],'Passing & vision':['ShortPassing','LongPassing','Vision','Crossing','SetPieces','Distribution'],'Attacking':['Finishing','ShotPower','LongShots','Heading','OffBallMovement','Penalties'],'Defending':['Tackling','Interceptions','Marking','DefensiveAwareness','Aerial','Positioning'],'Mental & goalkeeping':['Decisions','Composure','Anticipation','WorkRate','Teamwork','Aggression','Concentration','Leadership','Bravery','Reflexes','Handling','OneOnOnes','AerialCommand']};let attrs=Object.entries(p.attributes||{}),known=new Set(Object.values(groups).flat()),other=attrs.filter(([k])=>!known.has(k));if(other.length)groups['Other attributes']=other.map(x=>x[0]);let attributeCards=Object.entries(groups).map(([group,keys])=>{let rows=attrs.filter(([k])=>keys.includes(k));return rows.length?'<section class="attribute-group"><h4>'+esc(group)+'</h4>'+rows.map(([k,v])=>'<div class="attr"><span>'+esc(k.replace(/([A-Z])/g,' $1'))+'</span><b>'+v+'</b><div class="bar"><i style="width:'+Math.max(0,Math.min(100,Number(v)||0))+'%"></i></div></div>').join('')+'</section>':''}).join('');modal='<div class="overlay"><section class="modal"><div class="row spread"><div class="eyebrow">Player profile</div><button data-act="close">Close</button></div><h2>'+esc(p.name)+'</h2><p>'+esc(p.position)+' · Age '+p.age+' · OVR '+p.ovr+' · POT '+p.potential+'</p><p><span class="pill">'+esc(p.personality?.type||'Game profile')+'</span> <small>Personality is a simulation trait.</small></p><h3>Playstyles and traits</h3>'+[...(p.playstyles||[]),...(p.traits||[])].map(t=>'<span class="pill">'+esc(t)+'</span>').join('')+'<h3 style="margin-top:15px">Attributes</h3><div class="attribute-groups">'+attributeCards+'</div><h3 style="margin-top:15px">Game season record</h3><div class="grid">'+[['Appearances',stats.apps||0],['Goals',stats.goals||0],['Assists',stats.assists||0],['Shots',stats.shots||0],['Yellow cards',stats.yellowCards||0],['xG',(stats.xG||0).toFixed(2)],['Pass completion',stats.passes?Math.round((stats.completedPasses||0)/stats.passes*100)+'%':'—'],['Average rating',stats.apps?(stats.totalRating/stats.apps).toFixed(2):'—']].map(([k,v])=>'<div class="card"><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>'+(last?'<p class="muted">Last match: '+esc(last.date)+' · '+last.minutes+' minutes · '+last.rating.toFixed(1)+' rating · '+last.goals+' goals · '+last.assists+' assists</p>':'<p class="muted">No match stats recorded yet. Season records update after each completed matchday.</p>')+'<h3 style="margin-top:15px">Season evidence</h3>'+(evidence.length?'<div class="evidence-list">'+evidence.map(([k,v])=>'<div><span>'+esc(k.replace(/([A-Z])/g,' $1'))+'</span><b>'+esc(typeof v==='number'?Number.isInteger(v)?v:v.toFixed(2):v)+'</b></div>').join('')+'</div>':'<p class="muted">No external season figures were available for this player.</p>')+'<p><small>'+esc(p.sourceNote||'Scouting estimates')+'</small>'+(p.source?'<br><a class="link" target="_blank" rel="noopener" href="'+esc(p.source)+'">Open source profile</a>':'')+'</p></section></div>';render()}
function setupScreen(){return '<main class="setup-screen"><form id="career-start" class="setup-card"><div class="brand-mark">◈</div><div class="eyebrow">Your career starts here</div><h1>Build your club story</h1><p class="muted">Choose a club and enter the name you want players and staff to know.</p><label>Manager name<input name="manager" maxlength="40" required placeholder="e.g. Alex Morgan" autocomplete="name"></label><label>Choose your club<select name="club">'+clubs.map(c=>'<option '+(hasSavedCareer&&c.name===s.club?'selected':'')+'>'+esc(c.name)+'</option>').join('')+'</select></label>'+(hasSavedCareer?'<button class="primary" type="submit" name="mode" value="continue">Continue saved career</button><button type="submit" name="mode" value="fresh">Start a new career</button>':'<button class="primary" type="submit" name="mode" value="fresh">Start career</button>')+'<small>Each new career gets its own squad, calendar, finances and match history.</small></form></main>'}
function render(){if(setupMode||!s.setupComplete){app.innerHTML=setupScreen();return}let aside=document.querySelector('aside'),nav=document.querySelector('.main-nav'),main=document.querySelector('main'),scroll={aside:aside?.scrollTop||0,nav:nav?.scrollTop||0,left:nav?.scrollLeft||0,main:main?.scrollTop||0};let pages={'Overview':overview,'Home':overview,'Squad':squadView,'Youth Academy':academyPage,'Squad Planner':tactics,'Tactics':tactics,'Match':matchView,'League':leagueView,'Competitions':sectionPage.bind(null,'Competitions'),'Transfers':transfers,'Training':training,'Manager office':office,'Inbox':office,'Save & settings':settings,'Dynamics':sectionPage.bind(null,'Dynamics'),'Data Hub':sectionPage.bind(null,'Data Hub'),'Staff':sectionPage.bind(null,'Staff'),'Medical Centre':sectionPage.bind(null,'Medical Centre'),'Schedule':sectionPage.bind(null,'Schedule'),'Scouting':sectionPage.bind(null,'Scouting'),'Club Info':sectionPage.bind(null,'Club Info'),'Club Vision':sectionPage.bind(null,'Club Vision'),'Finances':sectionPage.bind(null,'Finances'),'Dev. Centre':sectionPage.bind(null,'Dev. Centre'),'Manager Profile':managerProfile,'Manager Jobs':managerJobsPage};app.innerHTML=shell((pages[view]||overview)());let newAside=document.querySelector('aside'),newNav=document.querySelector('.main-nav'),newMain=document.querySelector('main');if(newAside)newAside.scrollTop=scroll.aside;if(newNav){newNav.scrollTop=scroll.nav;newNav.scrollLeft=scroll.left;let active=newNav.querySelector('.nav.active');if(active&&window.matchMedia('(max-width:720px)').matches)newNav.scrollLeft=Math.max(0,active.offsetLeft-newNav.clientWidth/2+active.clientWidth/2)}if(newMain)newMain.scrollTop=scroll.main}
app.addEventListener('submit',e=>{if(e.target.id!=='career-start')return;e.preventDefault();let form=new FormData(e.target),name=String(form.get('manager')||'').trim(),club=String(form.get('club')||clubs[0].name),mode=e.submitter?.value||'fresh';if(!name)return;if(mode!=='continue'&&hasSavedCareer&&!confirm('Start a new career? This will replace the career currently saved in this browser. Export it first if you want to keep it.'))return;stopMatchClock();setupMode=false;if(mode==='continue'&&hasSavedCareer){s.managerName=name;s.managerSetupDone=true;s.setupComplete=true;save();view='Overview';message='Welcome back, '+name+'. Your '+s.club+' career is ready.'}else{fresh(club,name);hasSavedCareer=true;view='Overview';message='Welcome, '+name+'. Your '+club+' career is ready.'}render()});
app.addEventListener('click',e=>{let b=e.target.closest('button');if(!b||b.closest('#career-start'))return;let d=b.dataset;if(d.press&&!registerDailyAction('Press conference',1)){e.preventDefault();e.stopImmediatePropagation();return}if(d.youth&&!registerDailyAction('Academy decision',d.youth==='release'?1:2)){e.preventDefault();e.stopImmediatePropagation();return}if(d.talk&&!registerDailyAction('Team talk',2)){e.preventDefault();e.stopImmediatePropagation();return}if(d.officeReply&&!registerDailyAction('Player conversation',2)){e.preventDefault();e.stopImmediatePropagation();return}if(d.buy&&!registerDailyAction('Transfer signing',3)){e.preventDefault();e.stopImmediatePropagation();return}if(d.world&&!registerDailyAction('Club operation',d.world==='sponsor'?1:d.world==='upgrade'||d.world==='stadium'||d.world==='loan'?2:.25)){e.preventDefault();e.stopImmediatePropagation();return}if(d.mkt&&!registerDailyAction('Transfer business',({listing:0,open:1,'submit-fee':2,'submit-wage':2,confirm:3,accept:2,decline:1,allocate:1,'use-counter':.25,'use-wage-counter':.25,terms:.25}[d.mkt]||0))){e.preventDefault();e.stopImmediatePropagation();return}if(d.act&&!registerDailyAction(d.act,({start:1,sub:1,'instant-result':1,'best-team':1,'new-career':0,finish:0,'next-event':0,reset:0,save:0,export:0}[d.act]||0))){e.preventDefault();e.stopImmediatePropagation();return}},true);
app.addEventListener('change',e=>{let t=e.target;if(t.closest('#career-start'))return;if(t.dataset.world)registerDailyAction('Ticket price change',.1);else if(t.dataset.vision)registerDailyAction('Club vision change',1);else if(t.dataset.matchFormation)registerDailyAction('Match formation change',.5);else if(t.dataset.setting||t.dataset.instruction||t.dataset.playerInstruction)registerDailyAction('Tactical instruction change',1);else if(t.dataset.roleSlot!==undefined||t.dataset.dutySlot!==undefined)registerDailyAction('Player role change',.5);else if(t.dataset.devPlan||t.dataset.devIntensity||t.dataset.devTarget||t.dataset.devDefault)registerDailyAction('Training plan adjustment',.25);else if(t.dataset.staffFocus)registerDailyAction('Staff focus adjustment',.5);else if(t.dataset.slot!==undefined)registerDailyAction('Starting XI change',.5);else if(t.dataset.matchSpeed)registerDailyAction('Match speed adjustment',.1)},true);
app.addEventListener('click',e=>{let b=e.target.closest('button');if(!b||b.closest('#career-start'))return;let d=b.dataset;if(marketClick(d))return;if(d.jobApply){applyForJob(d.jobApply);save();render();return}if(d.world==='takeover'||d.world==='takeover-accept'){takeoverAction(d);return}if(d.world){worldAction(d);return}if(d.press){managerPress(d.press);return}if(d.youth){let i=(s.academy?.players||[]).findIndex(p=>p.id===d.id);if(i<0)return;let p=s.academy.players[i];if(d.youth==='promote'){s.rosters[s.club].push({...p,isYouth:false});market.registerPlayer(s,p);s.academy.players.splice(i,1);message=p.name+' promoted to the senior squad.';career.notice(s,p.name+' has been promoted from the youth academy to the first team.','update',p)}else if(d.youth==='release'){if(!confirm('Release '+p.name+' from the youth academy?'))return;s.academy.players.splice(i,1);message=p.name+' released from the academy.'}save();render();return}if(d.officeTab){officeTab=d.officeTab;render();return}if(d.officeSelect){selectedInboxId=d.officeSelect;render();return}if(d.nav){view=d.nav;modal=null;message='';render();return}if(d.talk){matchTalk(d.talk,d.choice);return}if(d.officeReply){let n=s.inbox.find(x=>x.id===d.note);if(!n)return;if(n.type==='job-offer'){if(d.officeReply==='accept-job')acceptJobOffer(n.jobId);else{let j=s.world.jobs?.offers?.find(x=>x.id===n.jobId);if(j)j.status='Declined';n.status='Resolved';message='You declined the managerial offer.'}}else if(n.type.startsWith('transfer-'))handleTransferInbox(n,d.officeReply);else message=career.applyReply(s,n,d.officeReply);save();render();return}if(d.player){profile(d.player);return}if(d.buy){let list=squad(d.from),p=list.find(x=>x.id===d.buy);if(p&&fee(p)<=s.budget){s.budget=+(s.budget-fee(p)).toFixed(1);list.splice(list.indexOf(p),1);s.rosters[s.club].push(p);message=p.name+' signed.';save();render()}return}switch(d.act){case 'start':start();return;case 'next-event':advanceToCalendarEvent();render();return;case 'sub':useSubstitution();return;case 'finish':finish();return;case 'new-career':setupMode=true;render();return;case 'close':modal=null;break;case 'dismiss':message='';break;case 'save':save();message='Career saved.';break;case 'reset':if(!confirm('Restart this career? Export your save first if you want to keep it.'))return;stopMatchClock();hasSavedCareer=false;fresh(s.club);view='Overview';message='Enter your manager name and choose a club to begin.';render();break;case 'export':{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));a.download='touchline-career.json';a.click();URL.revokeObjectURL(a.href);return}}render()});
app.addEventListener('change',async e=>{let t=e.target;if(t.dataset.world==='ticket-price'){worldAction({world:'ticket-price',value:t.value});return}if(t.id==='clubSelect'){ if(t.value!==s.club&&confirm('Start a new career at '+t.value+'?')){stopMatchClock();fresh(t.value);view='Overview';message='New career started.'}render();return}if(t.dataset.vision){if(!s.vision)s.vision={goal:'Qualify for Champions League',style:'Balanced'};s.vision[t.dataset.vision]=t.value;save();render();return}if(t.dataset.matchHighlights!==undefined){s.matchHighlights=t.checked;save();render();return}if(t.dataset.matchSpeed){s.matchSpeed=Number(t.value);if(live?.running)playMatchClock();save();render();return}if(t.dataset.matchFormation){changeLiveFormation(t.value);return}if(t.dataset.subOut){s.matchSubOut=t.value;return}if(t.dataset.subIn){s.matchSubIn=t.value;return}if(t.dataset.playerInstruction){let id=t.dataset.playerInstruction;dev.config(s).playerInstructions[id]=t.value;save();render();return}if(t.dataset.setting){s[t.dataset.setting]=t.value;if(t.dataset.setting==='shape'){dev.config(s).roles=[];s.xi=selectXI(s.club,s.shape);}save();render();return}if(t.dataset.instruction){dev.config(s).instructions[t.dataset.instruction]=t.value;save();render();return}if(t.dataset.roleSlot!==undefined||t.dataset.dutySlot!==undefined){let d=dev.config(s),i=+(t.dataset.roleSlot??t.dataset.dutySlot),slot=shapes[s.shape][i],r=dev.getRole(slot,d.roles[i]);d.roles[i]={name:t.dataset.roleSlot!==undefined?t.value:r.name,duty:t.dataset.dutySlot!==undefined?t.value:r.duty};save();render();return}if(t.dataset.staffFocus){s.staff[t.dataset.staffFocus][t.dataset.staffField]=t.value;save();render();return}if(t.dataset.devDefault){dev.config(s)[t.dataset.devDefault]=t.value;save();render();return}if(t.dataset.devPlan||t.dataset.devIntensity||t.dataset.devTarget){let id=t.dataset.devPlan||t.dataset.devIntensity||t.dataset.devTarget,p=find(s.club,id);if(!p)return;let r=dev.record(s,p);if(t.dataset.devPlan){r.plan=t.value}if(t.dataset.devIntensity){r.intensity=t.value}if(t.dataset.devTarget&&r.target!==t.value){r.target=t.value;r.progress=0}save();render();return}if(t.dataset.slot!==undefined){let i=+t.dataset.slot,j=s.xi.indexOf(t.value);if(j>=0&&j!==i){let old=s.xi[i];s.xi[i]=t.value;s.xi[j]=old}else if(j<0)s.xi[i]=t.value;if(s.xi[i]&&!availableForMatch(find(s.club,s.xi[i]))){message='That player is unavailable. They are recovering from an injury or on leave.';s.xi[i]=j>=0?s.xi[i]:undefined}else message='Starting XI updated.';save();render();return}if(t.id==='import'&&t.files[0]){try{let v=JSON.parse(await t.files[0].text());if(v.version!==1||!byName(v.club)||!v.rosters||!v.table||!shapes[v.shape]||!Array.isArray(v.xi))throw Error();stopMatchClock();s=v;career.init(s);fixtures=schedule(s.calendar.year-2026,world.leagueClubs(s.club,s,clubs));if(!s.market){market.init(s,clubs,true);market.catchup(s,simulate)}ensureCareerSystems(s);s.xi=Array.isArray(s.xi)?s.xi:selectXI(s.club,s.shape);live=null;view='Overview';save();message='Career imported.'}catch(err){message='This save could not be imported.'}render()}});
app.addEventListener('input',e=>{if(e.target.id==='search'){filter=e.target.value;let caret=e.target.selectionStart;render();let el=document.getElementById('search');el.focus();el.setSelectionRange(caret,caret)}});
app.addEventListener('click',e=>{let b=e.target.closest('button');if(b?.dataset.act==='best-team'){s.xi=selectXI(s.club,s.shape);message='Best available XI selected using position fit, role skills, form and fitness.';save();render()}if(b?.dataset.act==='instant-result')instantResult()});
render();
})();
