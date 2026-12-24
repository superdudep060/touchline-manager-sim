/* Season dates, dressing-room conversations and season awards. */
window.TouchlineCareer=(function(){
'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const value=x=>Math.round(x*10)/10;
function init(s){
 if(!s.calendar)s.calendar={year:2026,day:0,total:0};
 if(!s.calendar.total)s.calendar.total=0;
 if(s.calendar.year==null)s.calendar.year=2026;
 if(s.calendar.day==null)s.calendar.day=0;
 if(!s.people)s.people={mood:{},promise:{},holiday:{}};
 if(!s.people.mood)s.people.mood={};
 if(!s.people.promise)s.people.promise={};
 if(!s.people.holiday)s.people.holiday={};
 if(!s.inbox)s.inbox=[];
 if(!s.awards)s.awards={week:[],month:[],season:[],currentMonth:0};
 if(!s.seasonStats)s.seasonStats={};
 if(!s.recentRatings)s.recentRatings=[];
 if(!Number.isFinite(s.managerTrust))s.managerTrust=68;
 return s;
}
const date=(s,offset=0)=>{
 let d=new Date(Date.UTC(s.calendar.year,7,1+s.calendar.day+offset));
 return d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
};
const mood=(s,id)=>s.people.mood[id]??68;
const setMood=(s,id,n)=>s.people.mood[id]=clamp(n,15,99);
function notice(s,text,type='update',p=null){
 let entry={id:'n'+s.calendar.total+'-'+Math.random().toString(36).slice(2,8),date:date(s),type,player:p?.id||null,name:p?.name||null,text,status:'Open'};
 s.inbox.unshift(entry);s.inbox=s.inbox.slice(0,80);return entry;
}
const getPlayer=(s,id)=>Object.values(s.rosters).flat().find(p=>p.id===id);
function topForWeek(results){
 let pool=results.flatMap(r=>r.performances||[]);
 const positions={GK:['GK'],CB:['CB'],FB:['FB'],DM:['DM'],CM:['CM'],AM:['AM'],W:['W'],ST:['ST']};
 let used=new Set(),selected=[];
 function best(slots,n){
  let xs=pool.filter(x=>!used.has(x.id)&&slots.includes(x.role)).sort((a,b)=>b.rating-a.rating);
  for(let x of xs.slice(0,n)){used.add(x.id);selected.push(x)}
 }
 best(positions.GK,1);best(['CB'],2);best(['FB'],2);best(['DM','CM'],3);best(['AM','W'],3);best(['ST'],2);
 while(selected.length<11){let x=pool.filter(p=>!used.has(p.id)).sort((a,b)=>b.rating-a.rating)[0];if(!x)break;used.add(x.id);selected.push(x)}
 return selected.sort((a,b)=>b.rating-a.rating);
}
function generateRequest(s){
 if(s.inbox.filter(n=>n.status==='Open'&&n.type!=='update'&&n.type!=='award').length>=3)return;
 let eligible=Object.values(s.rosters[s.club]||[]).filter(p=>{
  if(s.people.holiday[p.id]>s.calendar.total)return false;
  let last=s.people.lastTalk?.[p.id]??-50;
  return s.calendar.total-last>=25;
 });
 if(!eligible.length)return;
 let starters=new Set(s.xi),bench=eligible.filter(p=>p.ovr>=78&&!starters.has(p.id)&&p.role!=='GK');
 let candidate=bench.length?bench.sort((a,b)=>b.ovr-a.ovr)[Math.floor(Math.random()*Math.min(4,bench.length))]:eligible[Math.floor(Math.random()*eligible.length)];
 let promise=s.people.promise[candidate.id],m=mood(s,candidate.id);
 if(promise&&promise.until<=s.calendar.total&&!starters.has(candidate.id)){
  delete s.people.promise[candidate.id];
  notice(s,candidate.name+' says the promised playing time has not arrived. They want a clear decision about their future.','ultimatum',candidate);
 }else if(bench.length&&Math.random()<.55){
  notice(s,candidate.name+' is concerned about their playing time and asks what role they have in your plans.','playing-time',candidate);
 }else if(Math.random()<.48){
  notice(s,candidate.name+' asks for a short break to recover and spend time with family.','holiday',candidate);
 }else{
  notice(s,candidate.name+' wants a private meeting. Their morale is '+Math.round(m)+' and they want to discuss their place in the squad.','meeting',candidate);
 }
}
function applyReply(s,n,reply){
 if(!n||n.status!=='Open')return 'This conversation has already been answered.';
 let p=getPlayer(s,n.player);
 if(!p){n.status='Resolved';return 'The player has left the club.'}
 s.people.lastTalk=s.people.lastTalk||{};s.people.lastTalk[p.id]=s.calendar.total;n.status='Resolved';n.reply=reply;
 if(n.type==='playing-time'){
  if(reply==='promise'){s.people.promise[p.id]={until:s.calendar.total+28};setMood(s,p.id,mood(s,p.id)+9);return 'You promised '+p.name+' regular opportunities over the next four weeks.'}
  if(reply==='explain'){setMood(s,p.id,mood(s,p.id)+3);return 'You explained the competition for places. '+p.name+' accepted the discussion.'}
  setMood(s,p.id,mood(s,p.id)-9);return p.name+' was disappointed by your response.';
 }
 if(n.type==='holiday'){
  if(reply==='approve'){s.people.holiday[p.id]=s.calendar.total+12;setMood(s,p.id,mood(s,p.id)+8);return p.name+' has been granted 12 days away from the club.'}
  setMood(s,p.id,mood(s,p.id)-8);return 'You declined the holiday request. '+p.name+' is unhappy.';
 }
 if(n.type==='ultimatum'){
  if(reply==='agree'){
   let x=s.market.players[p.id],raise=Math.max(2,Math.round(x.wage*.08));
   x.wage+=raise;s.market.clubs[s.club].wageLimit+=raise;setMood(s,p.id,mood(s,p.id)+12);s.managerTrust=clamp(s.managerTrust-1,20,99);
   return 'You agreed to '+p.name+'\'s terms and raised their weekly wage by €'+raise+'k.';
  }
  setMood(s,p.id,mood(s,p.id)-15);s.market.players[p.id].wantsMove=true;return p.name+' will consider offers from other clubs after your refusal.';
 }
 if(reply==='support'){setMood(s,p.id,mood(s,p.id)+8);return 'The private meeting went well. '+p.name+' appreciated your support.'}
 setMood(s,p.id,mood(s,p.id)-5);return 'The conversation ended without an agreement.';
}
function afterRound(s,results){
 let wk=topForWeek(results);
 if(wk.length){let award={date:date(s),matchday:s.day,players:wk};s.awards.week.unshift(award);s.awards.week=s.awards.week.slice(0,48);
  if(wk[0])notice(s,'Team of the Week announced. '+wk[0].name+' leads the selection with a '+wk[0].rating.toFixed(1)+' match rating.','award');
 }
 let from=s.calendar.total;
 for(let r of results)for(let perf of r.performances||[]){
  s.recentRatings.push({...perf,date:s.calendar.total+7});
  let state=s.seasonStats[perf.id]||(s.seasonStats[perf.id]={apps:0,goals:0,totalRating:0,awards:0});
  state.apps++;state.goals+=perf.goals;state.totalRating+=perf.rating;
 }
 s.recentRatings=s.recentRatings.filter(x=>x.date>=from-21);
 s.calendar.total+=7;s.calendar.day+=7;
 if(s.calendar.day>=365){s.calendar.year++;s.calendar.day-=365}
 let started=new Set(s.xi);
 for(let p of s.rosters[s.club]){
  let promise=s.people.promise[p.id];
  if(promise&&started.has(p.id))promise.until=Math.max(promise.until,s.calendar.total+7);
  if(s.people.holiday[p.id]>from)p.fitness=Math.min(100,(p.fitness||75)+10);
 }
 for(let a of wk){if(a.club===s.club){let st=s.seasonStats[a.id];if(st)st.awards=(st.awards||0)+1}}
 s.managerTrust=clamp(s.managerTrust+(results.some(r=>r.h===s.club||r.a===s.club)?(results.filter(r=>(r.h===s.club||r.a===s.club)&&((r.h===s.club?r.hg:r.ag)>(r.h===s.club?r.ag:r.hg))).length?1:-.4):0),20,99);
 let month=Math.floor(s.calendar.total/28);
 if(month>s.awards.currentMonth){
  s.awards.currentMonth=month;
  let pool=s.recentRatings.filter(p=>p.club===s.club),averages=Object.values(pool.reduce((o,p)=>{let a=o[p.id]||(o[p.id]={...p,rating:0,runs:0});a.rating+=p.rating;a.runs++;return o},{})).map(p=>({...p,rating:p.rating/p.runs})).sort((a,b)=>b.rating-a.rating);
  let player=averages[0];
  if(player){
   let award={date:date(s),name:player.name,id:player.id,club:s.club,rating:player.rating.toFixed(1),runs:player.runs};
   s.awards.month.unshift(award);s.awards.month=s.awards.month.slice(0,30);
   let st=s.seasonStats[player.id];if(st)st.awards=(st.awards||0)+1;
   notice(s,player.name+' is your Player of the Month with a '+player.rating.toFixed(1)+' rating.','award',getPlayer(s,player.id));
  }
  generateRequest(s);
 }
 let promises=Object.entries(s.people.promise).filter(([id,p])=>p.until<=s.calendar.total&&!started.has(id));
 for(let [id] of promises){let p=getPlayer(s,id);if(p&&!s.inbox.some(n=>n.type==='ultimatum'&&n.player===id&&n.status==='Open'))notice(p.name+' says the club has not kept its playing-time promise. They have issued an ultimatum.','ultimatum',p)}
 return {week:wk,from,total:s.calendar.total};
}
function seasonEnd(s){
 let all=Object.values(s.rosters).flat().map(p=>{
  let st=s.seasonStats[p.id]||{apps:0,goals:0,totalRating:0,awards:0},avg=st.apps?st.totalRating/st.apps:0;
  return {...p,club:Object.keys(s.rosters).find(c=>s.rosters[c].some(x=>x.id===p.id)),apps:st.apps,goals:st.goals,avg,awards:st.awards||0,
   score:p.ovr*.32+avg*4+Math.min(st.goals,35)*.42+Math.min(st.awards||0,8)*.8};
 });
 let ballon=all.filter(p=>p.apps>4).sort((a,b)=>b.score-a.score)[0];
 let positions={GK:['GK'],CB:['CB'],FB:['FB'],DM:['DM'],CM:['CM'],AM:['AM'],W:['W'],ST:['ST']},best=[];
 for(let [role,n] of Object.entries(positions)){
  let p=all.filter(x=>x.role===role&&x.apps>1).sort((a,b)=>b.score-a.score)[0];
  if(p)best.push({role,name:p.name,id:p.id,club:p.club,ovr:p.ovr,rating:p.avg.toFixed(1)});
 }
 let result={season:s.calendar.year+'/'+String(s.calendar.year+1).slice(-2),date:date(s),ballon:ballon?{name:ballon.name,id:ballon.id,club:ballon.club,ovr:ballon.ovr,rating:ballon.avg.toFixed(1)}:null,positions:best,champion:s.leagueChampion||null};
 s.awards.season.unshift(result);s.awards.season=s.awards.season.slice(0,20);
 if(ballon)notice(s,'Ballon d’Or: '+ballon.name+' of '+ballon.club+' wins after a '+ballon.avg.toFixed(1)+' average rating and '+ballon.goals+' goals.','award',getPlayer(s,ballon.id));
 for(let p of best)notice(s,p.name+' ('+p.club+') named '+p.role+' of the season.','award',getPlayer(s,p.id));
 s.leagueChampion=null;
 // Close the playing year, move through summer and start the next campaign.
 s.calendar.total+=365-s.calendar.day;s.calendar.year++;s.calendar.day=0;s.day=0;s.awards.currentMonth=Math.floor(s.calendar.total/28);
 s.seasonStats={};
 s.table=Object.fromEntries(Object.keys(s.rosters).map(c=>[c,{p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0}]));
 s.xi=s.xi.filter(id=>s.rosters[s.club].some(p=>p.id===id));
 return result;
}
return {init,date,mood,setMood,notice,applyReply,afterRound,seasonEnd,topForWeek};
})();
