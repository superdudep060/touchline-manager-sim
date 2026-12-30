/* Season dates, dressing-room conversations and season awards. */
window.TouchlineCareer=(function(){
'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const value=x=>Math.round(x*10)/10;
const stableHash=x=>[...String(x||'')].reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,19);
const personalityTypes=[['Professional',28,35,88],['Ambitious',52,58,70],['Loyal',18,33,76],['Temperamental',72,68,46],['Leader',56,55,82],['Arrogant',90,84,44]];
function personalityFor(p){if(!p)return null;if(!p.personality?.type){let h=[...String(p.id||p.name)].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7),base=personalityTypes[h%personalityTypes.length];p.personality={type:base[0],publicity:Math.min(99,Math.max(5,base[1]+h%13-6)),assertiveness:Math.min(99,Math.max(5,base[2]+(h>>>4)%13-6)),professionalism:Math.min(99,Math.max(5,base[3]+(h>>>8)%13-6)),ambition:Math.min(99,Math.max(5,(base[0]==='Ambitious'?76:48)+(h>>>12)%25-12))}}ensurePlayerModel(p);return p.personality}

function ensurePlayerModel(p){if(!p||!p.id)return p;let h=stableHash(p.id),ovr=clamp(Math.round(Number(p.ovr)||40),35,99),potential=clamp(Math.round(Number(p.potential)||ovr),ovr,99);p.ovr=ovr;p.potential=potential;if(!Number.isFinite(p.hiddenPotential))p.hiddenPotential=clamp(potential+Math.max(0,(h%9)-4),ovr,99);p.hiddenPotential=clamp(Math.round(p.hiddenPotential),potential,99);p.currentAbility=ovr;p.consistency=Number.isFinite(p.consistency)?clamp(Math.round(p.consistency),1,20):10+h%10;p.bigMatchTemperament=Number.isFinite(p.bigMatchTemperament)?clamp(Math.round(p.bigMatchTemperament),1,20):8+((h>>>5)%11);p.injurySusceptibility=Number.isFinite(p.injurySusceptibility)?clamp(Math.round(p.injurySusceptibility),1,20):4+((h>>>9)%12);p.naturalFitness=Number.isFinite(p.naturalFitness)?clamp(Math.round(p.naturalFitness),1,20):10+((h>>>13)%8);p.attributeScale=p.attributeScale||'0-100';p.contract=p.contract&&typeof p.contract==='object'?p.contract:{};if(!Array.isArray(p.contract.clauses))p.contract.clauses=[];if(!Array.isArray(p.positionHistory))p.positionHistory=[];return p}

function init(s){
 if(!s.calendar)s.calendar={year:2026,day:0,total:0};
 if(!s.calendar.total)s.calendar.total=0;
 if(s.calendar.year==null)s.calendar.year=2026;
 if(s.calendar.day==null)s.calendar.day=0;
 if(!s.people)s.people={mood:{},promise:{},holiday:{},familiarity:{}};
 if(!s.people.mood)s.people.mood={};
 if(!s.people.promise)s.people.promise={};
 if(!s.people.holiday)s.people.holiday={};
 if(!s.people.familiarity)s.people.familiarity={};
 if(!s.people.injury)s.people.injury={};
 if(!s.people.suspension)s.people.suspension={};
 if(!s.people.relationships)s.people.relationships={};
 if(!s.people.groups)s.people.groups={};
 if(!s.people.reasons)s.people.reasons={};
 let squad=s.rosters?.[s.club]||[];if(squad.length){let leaders=squad.slice().sort((a,b)=>((b.ovr||0)+(b.age||18)*.35+(personalityFor(b).professionalism||50)*.08)-((a.ovr||0)+(a.age||18)*.35+(personalityFor(a).professionalism||50)*.08));s.people.captain=s.people.captain&&squad.some(p=>p.id===s.people.captain)?s.people.captain:leaders[0]?.id;s.people.viceCaptain=s.people.viceCaptain&&squad.some(p=>p.id===s.people.viceCaptain)?s.people.viceCaptain:leaders[1]?.id;for(const p of squad){let tier=p.id===s.people.captain?'Captain':p.id===s.people.viceCaptain?'Vice-captain':p.age<21?'Youngster':p.ovr>=82?'Team leader':p.ovr>=77?'Influential':'Squad member';s.people.groups[p.id]||=tier;s.people.reasons[p.id]||={playingTime:s.xi?.includes(p.id)?'Regular selection':'Competing for a place',training:'No current concern',treatment:'No current concern',club:'No current concern',management:'No current concern'};for(const q of squad)if(p.id<q.id){let key=[p.id,q.id].sort().join('|'),seed=[...key].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,7);s.people.relationships[key]??={score:seed%61+20,type:seed%9===0?'Rivalry':seed%3===0?'Friendship':'Professional'};}}}
 if(!s.inbox)s.inbox=[];
 if(!s.awards)s.awards={week:[],month:[],season:[],currentMonth:0};
 if(!s.seasonStats)s.seasonStats={};
 for(let p of Object.values(s.seasonStats)){
  if(!Number.isFinite(p.assists))p.assists=0;
  if(!Number.isFinite(p.shots))p.shots=0;
  if(!Number.isFinite(p.yellowCards))p.yellowCards=0;
  if(!Number.isFinite(p.minutes))p.minutes=0;
 }
 if(!s.recentRatings)s.recentRatings=[];
 for(let team of Object.values(s.rosters||{}))for(let p of team)personalityFor(p);
 for(let p of s.academy?.players||[])personalityFor(p);
 s.playerHistory||={};s.competitionStats||={};
 if(!s.eventCooldown)s.eventCooldown={};
 if(!s.media)s.media={pressure:0,journalistTrust:50,history:[]};if(!s.media.history)s.media.history=[];
 if(!Number.isFinite(s.managerTrust))s.managerTrust=68;
 return s;
}
const date=(s,offset=0)=>{
 let d=new Date(Date.UTC(s.calendar.year,7,1+s.calendar.day+offset));
 return d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
};
const mood=(s,id)=>s.people.mood[id]??68;
const setMood=(s,id,n)=>{const now=mood(s,id),delta=n-now,p=(s.rosters?.[s.club]||[]).find(x=>x.id===id);return s.people.mood[id]=clamp(Math.round((now+delta*(p?moraleSwing(s,p,delta):1))*10)/10,15,99)};
// How strongly one player reacts: mentally strong players sink less and recover better
const MENTAL=['Composure','Decisions','WorkRate','Concentration','Leadership','Teamwork'];
const attr=(p,k)=>p.attributes?.[k]??p.ovr??65;
const mentality=p=>MENTAL.reduce((n,k)=>n+attr(p,k),0)/MENTAL.length;
function moraleSwing(s,p,delta){const gap=(mentality(p)-72)/40;let swing=delta<0?clamp(1.1-gap,.55,1.7):clamp(1.25+gap*.7,.8,1.7);
 if(delta<0){const captain=(s.rosters[s.club]||[]).find(x=>x.id===s.people.captain);if(captain)swing*=1-clamp((captaincy(s,captain).score-60)/150,-.2,.25)}return swing}
// Newcomers and self-centred players make poor captains
function captaincy(s,p){const who=personalityFor(p),mine=(s.rosters?.[s.club]||[]).some(x=>x.id===p.id),since=s.people?.since?.[p.id],fresh=mine&&since!=null&&(s.calendar.total-since)<180,selfish=attr(p,'Teamwork')<68||(who.ambition>=70&&who.professionalism<60);
 let score=attr(p,'Leadership')*.55+attr(p,'Teamwork')*.2+attr(p,'Composure')*.15+who.professionalism*.1+clamp((p.age||24)-25,-6,8);
 if(fresh)score=Math.min(45,score-15);if(selfish)score=Math.min(45,score-15);
 return {score:Math.round(clamp(score,10,99)),fresh,selfish}}
function syncLeaders(s){const squad=s.rosters?.[s.club]||[];if(!squad.length)return;s.people.since=s.people.since||{};
 // the squad you take over counts as established; anyone arriving later is new
 if(s.people.sinceClub!==s.club){s.people.sinceClub=s.club;s.people.since=Object.fromEntries(squad.map(p=>[p.id,-1000]));s.people.leaders=null}
 for(const p of squad)if(s.people.since[p.id]==null)s.people.since[p.id]=s.calendar.total;
 const has=id=>squad.some(p=>p.id===id);
 if(!s.people.leaders){const best=squad.slice().sort((a,b)=>captaincy(s,b).score-captaincy(s,a).score).map(p=>p.id);s.people.leaders=[...new Set([s.people.captain,s.people.viceCaptain,...best].filter(has))].slice(0,5)}
 s.people.leaders=s.people.leaders.filter(has);s.people.captain=s.people.leaders[0]||null;s.people.viceCaptain=s.people.leaders[1]||null}
function notice(s,text,type='update',p=null){
 let entry={id:'n'+s.calendar.total+'-'+Math.random().toString(36).slice(2,8),date:date(s),type,player:p?.id||null,name:p?.name||null,text,status:'Open'};
 s.inbox.unshift(entry);s.inbox=s.inbox.slice(0,80);return entry;
}
const getPlayer=(s,id)=>Object.values(s.rosters).flat().find(p=>p.id===id)||(s.academy?.players||[]).find(p=>p.id===id);
const KEYS=['goals','assists','xG','xA','shots','tackles','interceptions','cleanSheet'];
function addTally(store,x){const o=store[x.id]||(store[x.id]={apps:0,rating:0});o.apps++;o.rating+=x.rating||6;for(const k of KEYS)o[k]=(o[k]||0)+(+x[k]||0);return o}
function awardScore(t,role){const n=Math.max(1,t.apps),per=k=>(t[k]||0)/n,r=t.rating/n;if(['ST','W','AM'].includes(role))return r+per('goals')*.8+per('assists')*.5+per('xG')*.6+per('xA')*.6+per('shots')*.1;if(['CM','DM'].includes(role))return r+per('goals')*.6+per('assists')*.6+per('xA')*.7+per('tackles')*.15+per('interceptions')*.12;return r+per('cleanSheet')*1.1+per('tackles')*.18+per('interceptions')*.14+per('goals')*.6}
function bestOfMonth(tallies,byId){const list=Object.entries(tallies).filter(([id])=>byId.has(id)),most=Math.max(1,...list.map(([,t])=>t.apps));return list.filter(([,t])=>t.apps>=Math.ceil(most/2)).map(([id,t])=>({id,name:byId.get(id).name,t,score:awardScore(t,byId.get(id).role)})).sort((a,b)=>b.score-a.score)[0]}
const playerMap=s=>new Map(Object.values(s.rosters).flat().map(p=>[p.id,p]));
function withCleanSheets(results){for(const r of results)for(const x of r.performances||[])x.cleanSheet=(x.club===r.h?r.ag:r.hg)===0&&x.minutes!==0?1:0}
function trackLeagues(s,results,league){const byId=playerMap(s),club=new Map();for(const [c,list] of Object.entries(s.rosters))for(const p of list)club.set(p.id,c);const month=Math.floor(s.calendar.total/28);s.leagueStats=s.leagueStats||{};s.monthStats=s.monthStats||{month,players:{}};s.leagueAwards=s.leagueAwards||{};
 if(month>s.monthStats.month){const groups={};for(const [id,t] of Object.entries(s.monthStats.players)){const league=s.world.teams[club.get(id)]?.leagueId;if(league)(groups[league]||(groups[league]={}))[id]=t}for(const [league,tallies] of Object.entries(groups)){const w=bestOfMonth(tallies,byId);if(w){const list=s.leagueAwards[league]||(s.leagueAwards[league]=[]);list.unshift({date:date(s),name:w.name,club:club.get(w.id),rating:(w.t.rating/w.t.apps).toFixed(1),goals:w.t.goals,assists:w.t.assists});s.leagueAwards[league]=list.slice(0,10)}}s.monthStats={month,players:{}}}
 for(const r of results)for(const x of r.performances||[])if(byId.has(x.id)){if(league)addTally(s.leagueStats,x);addTally(s.monthStats.players,x)}}
function recordMatches(s,matches,league){withCleanSheets(matches);trackLeagues(s,matches,league);const pool=s.weekPerf||(s.weekPerf=[]);for(const r of matches)for(const x of r.performances||[])pool.push({id:x.id,name:x.name,club:x.club,rating:x.rating,goals:x.goals,assists:x.assists,xG:x.xG,xA:x.xA,shots:x.shots,tackles:x.tackles,interceptions:x.interceptions,cleanSheet:x.cleanSheet})}
function topForWeek(results,s){
 const byId=playerMap(s),pool=results.flatMap(r=>r.performances||[]).filter(x=>byId.has(x.id));
 const P={GK:['GK','GK',50,90],LB:['LB,LWB','FB',13,73],RB:['RB,RWB','FB',87,73],CBL:['CB','CB',36,75],CBR:['CB','CB',64,75],CBM:['CB','CB',50,77],CBW:['CB','CB',23,75],CBE:['CB','CB',77,75],DM:['CDM,CM','DM',50,58],DML:['CDM,CM','DM',36,58],DMR:['CDM,CM','DM',64,58],CML:['CM,CDM,CAM','CM',30,44],CMR:['CM,CAM,CDM','CM',70,44],LM:['LM,LW','W',13,44],RM:['RM,RW','W',87,44],AM:['CAM,CM','AM',50,31],LW:['LW,LM','W',15,19],RW:['RW,RM','W',85,19],ST:['ST,CF','ST',50,11],STL:['ST,CF','ST',36,13],STR:['ST,CF','ST',64,13]};
 const shapes={'4-3-3':'GK LB CBL CBR RB DM CML CMR LW ST RW','4-2-3-1':'GK LB CBL CBR RB DML DMR LW AM RW ST','4-4-2':'GK LB CBL CBR RB LM CML CMR RM STL STR','3-4-3':'GK CBW CBM CBE LM CML CMR RM LW ST RW'};
 const LEAGUE_BONUS={eng:1.5,esp:1.35,ita:1.25,ger:1.25,fra:.9,por:.55,ned:.45,bra:.3,ksa:.1,mls:0},leagueWeight=club=>LEAGUE_BONUS[s.world.teams[club]?.leagueId]||0;
 let best=null;
 for(const [formation,keys] of Object.entries(shapes)){const used=new Set(),players=[];let total=0;for(const key of keys.split(' ')){const [natural,role,x,y]=P[key],want=natural.split(','),has=v=>String(byId.get(v.id).position||'').split(',').map(p=>p.trim()),score=v=>awardScore(addTally({},v),byId.get(v.id).role)+(has(v)[0]===want[0]?.25:0)+leagueWeight(v.club),free=pool.filter(v=>!used.has(v.id));let list=free.filter(v=>has(v).some(p=>want.includes(p)));if(!list.length)list=free.filter(v=>byId.get(v.id).role===role);const pick=list.sort((a,b)=>score(b)-score(a))[0];if(pick){used.add(pick.id);total+=score(pick);players.push({...pick,name:byId.get(pick.id).name,slot:want[0],x,y})}}if(!best||total>best.score)best={formation,players,score:total}}
 return best;
}
function generateRequest(s){
 if(s.inbox.filter(n=>n.status==='Open'&&n.type!=='update'&&n.type!=='award').length>=3)return;
 let eligible=Object.values(s.rosters[s.club]||[]).filter(p=>s.people.holiday[p.id]<=s.calendar.total&&(s.calendar.total-(s.people.lastTalk?.[p.id]??-50)>=25));if(!eligible.length)return;
 let starters=new Set(s.xi),bench=eligible.filter(p=>p.ovr>=78&&!starters.has(p.id)&&p.role!=='GK'),candidate=bench.length?bench.sort((a,b)=>b.ovr-a.ovr)[Math.floor(Math.random()*Math.min(4,bench.length))]:eligible[Math.floor(Math.random()*eligible.length)],promise=s.people.promise[candidate.id],m=mood(s,candidate.id),persona=personalityFor(candidate),x=s.market.players[candidate.id];
 let issue=promise&&promise.until<=s.calendar.total&&!starters.has(candidate.id)?'ultimatum':x?.wantsMove||m<42?'transfer':candidate.age>=34&&Math.random()<.18?'retirement':bench.length?'playing-time':Math.random()<.45?'position':'wellbeing';
 let publicMove=persona.publicity>=68&&persona.assertiveness>=62&&Math.random()<.72;
 if(publicMove){let copy={ultimatum:'has taken their playing-time ultimatum to the media',transfer:'has publicly stated they want a move',retirement:'has called a press conference to announce they are considering retirement', 'playing-time':'has criticised their lack of minutes in a press conference',position:'has publicly asked to be used in a different position',wellbeing:'has spoken publicly about their treatment at the club'}[issue];let n=notice(s,candidate.name+' '+copy+'. Their '+persona.type.toLowerCase()+' personality makes a direct public response more likely than a private approach.','player-press',candidate);n.issue=issue;n.publicity=persona.publicity;n.personality=persona.type;return}
 if(issue==='ultimatum'){delete s.people.promise[candidate.id];notice(s,candidate.name+' says the playing-time promise has not arrived and asks for a clear decision about their future.','ultimatum',candidate)}
 else if(issue==='transfer')notice(s,candidate.name+' asked to speak privately about their future and possible transfer.','departure',candidate);
 else if(issue==='retirement')notice(s,candidate.name+' wants to discuss whether they should continue playing next season.','meeting',candidate);
 else if(issue==='playing-time')notice(s,candidate.name+' is concerned about playing time and asks what role they have in your plans.','playing-time',candidate);
 else if(issue==='position')notice(s,candidate.name+' would like to discuss a different position and training plan.','meeting',candidate);
 else if(issue==='wellbeing'&&Math.random()<.4)notice(s,candidate.name+' asks for a short break to recover and spend time with family.','holiday',candidate);
 else notice(s,candidate.name+' wants a private meeting about their place in the squad. Morale is '+Math.round(m)+'.','meeting',candidate);
}
function randomEvent(s){
 let kinds=['board','injury','rumour','wonderkid','conflict','sponsor','contract','poll'];
 let played=s.table[s.club]?.p||0,rank=Object.entries(s.table||{}).sort((a,b)=>b[1].pts-a[1].pts).findIndex(([c])=>c===s.club)+1;if(played>=6&&(s.managerTrust<54||rank>Object.keys(s.table).length*.65))kinds.push('fans');
 if(window.TouchlineMarket.windowOpen(s))kinds.push('rival');
 let cooldown=s.eventCooldown||(s.eventCooldown={}),available=kinds.filter(k=>(cooldown[k]||0)<=s.calendar.total);if(!available.length)return;let kind=available[Math.floor(Math.random()*available.length)],durations={board:70,injury:42,rumour:45,wonderkid:110,conflict:56,sponsor:84,contract:40,poll:56,fans:70,rival:35};cooldown[kind]=s.calendar.total+(durations[kind]||56);let team=s.rosters[s.club]||[];
 if(kind==='board'){
  let amount=10+Math.floor(Math.random()*16),board=s.market.clubs[s.club];
  board.budget+=amount;s.budget=board.budget;board.wageLimit+=Math.round(amount*2.2);s.managerTrust=clamp(s.managerTrust+3,20,99);
  notice(s,'The board has released an additional €'+amount+'m for transfers after a strong run of results.','board');return;
 }
 if(kind==='poll'){let prompts=['Which player should lead the line next match?','Should the club prioritise youth or experience this season?','Which tactical identity do supporters want to see?'],choices=[['Start the leading scorer','Give the academy striker a chance'],['Invest in young players','Sign an experienced starter'],['Press high and take risks','Defend compactly and counter']];s.media.polls||=[];let index=Math.floor(Math.random()*prompts.length),options=choices[index],winner=options[Math.random()<.5?0:1];s.media.polls.unshift({date:date(s),question:prompts[index],options,votes:4000+Math.floor(Math.random()*8000),winner,source:'Supporter forum'});s.media.polls=s.media.polls.slice(0,12);notice(s,'Supporters opened a poll: “'+prompts[index]+'” Early votes favour “'+winner+'”.','social');return}
 if(kind==='conflict'){let low=team.slice().sort((a,b)=>mood(s,a.id)-mood(s,b.id)).slice(0,2);if(low.length<2)return;low.forEach(p=>setMood(s,p.id,mood(s,p.id)-7));notice(s,low[0].name+' and '+low[1].name+' clashed during training. Both players’ morale has fallen.','meeting',low[0]);return}
 if(kind==='sponsor'){let board=s.market.clubs[s.club],delta=s.managerTrust<48?-8:6;board.budget=Math.max(0,board.budget+delta);s.budget=board.budget;notice(s,delta>0?'A local sponsor added €6m after the club’s positive results.':'A sponsor reduced support by €8m after a run of poor results.','board');return}
 if(kind==='contract'){let p=team.filter(p=>p.ovr>=78&&(s.market.players[p.id]?.years||4)<1.5).sort((a,b)=>b.ovr-a.ovr)[0];if(!p)return;s.market.players[p.id].wantsMove=true;notice(s,p.name+' has asked for an improved contract before the final year. Their agent says other clubs are monitoring the situation.','ultimatum',p);return}
 if(kind==='fans'){s.managerTrust=clamp(s.managerTrust-2,20,99);for(let p of team.filter(p=>s.xi.includes(p.id)))setMood(s,p.id,mood(s,p.id)-2);notice(s,'Supporters protested after '+played+' league matches with the club in '+rank+' place. Board confidence and squad morale have dipped slightly.','board');return}
 if(kind==='injury'){
  let physio=s.staff?.physio;if(physio?.focus==='Injury prevention'&&Math.random()<(physio.skill||0)/100*.45)return;
  let starters=team.filter(p=>s.xi.includes(p.id));if(!starters.length)return;
  let p=starters[Math.floor(Math.random()*starters.length)],days=14+Math.floor(Math.random()*29);
  s.people.injury[p.id]={until:s.calendar.total+days,reason:['a muscle strain','an ankle knock','a training ground injury'][Math.floor(Math.random()*3)]};
  p.fitness=Math.max(35,(p.fitness||70)-24);
  notice(s,p.name+' suffered '+s.people.injury[p.id].reason+' and is expected to miss about '+days+' days.','injury',p);return;
 }
 if(kind==='rumour'){
  let stars=team.filter(p=>p.ovr>=84).sort((a,b)=>b.ovr-a.ovr),p=stars[Math.floor(Math.random()*Math.min(4,stars.length))];
  if(!p)return;
  s.market.players[p.id].wantsMove=true;setMood(s,p.id,mood(s,p.id)-9);
  notice(s,p.name+' is considering a move. Try to convince them to stay or acknowledge their transfer request.','departure',p);return;
 }
 if(kind==='rival'){
  let stars=team.filter(p=>p.ovr>=77).sort((a,b)=>b.ovr-a.ovr),p=stars[Math.floor(Math.random()*Math.min(6,stars.length))];
  if(p){window.TouchlineMarket.survey(s,s.club,p);notice(s,'A rival scout has made an unexpected approach for '+p.name+'. Check the offers screen.','rival',p)}return;
 }
 let roles=['GK','CB','FB','DM','CM','AM','W','ST'],role=roles[Math.floor(Math.random()*roles.length)],template=team.find(p=>p.role===role)||team.find(p=>p.role!=='GK');
 let roster=window.FOOTBALL_DB.clubs.flatMap(c=>c.players),first=roster[Math.floor(Math.random()*roster.length)].name.split(' ')[0],last=roster[Math.floor(Math.random()*roster.length)].name.split(' ').at(-1),name=first+' '+last;
 let used=new Set(Object.values(s.rosters).flat().map(p=>p.name));while(used.has(name))name=first+' '+last+' '+(Math.floor(Math.random()*90)+10);
 let ovr=61+Math.floor(Math.random()*10),potential=Math.min(96,84+Math.floor(Math.random()*13)),attributes={...(template?.attributes||{})};
 for(let key of Object.keys(attributes))attributes[key]=clamp(attributes[key]-8+Math.floor(Math.random()*9),42,ovr+9);
 let p={id:'wonderkid-'+s.calendar.year+'-'+Math.random().toString(36).slice(2,8),name,age:16+Math.floor(Math.random()*4),position:role,role,ovr,potential,attributes,playstyles:['Academy prospect'],traits:['Eager to develop'],observed:{},source:'Club generated youth intake',sourceNote:'Fictional academy prospect created for this game.'};
 personalityFor(p);s.rosters[s.club].push(p);window.TouchlineMarket.registerPlayer(s,p);setMood(s,p.id,79);
 notice(s,'A new academy prospect, '+name+', has broken into the first team. Age '+p.age+' · '+role+' · potential '+potential+'.','wonderkid',p);
}
function applyReply(s,n,reply){
 if(!n||n.status!=='Open')return 'This conversation has already been answered.';
 if(reply==='read'){n.status='Read';n.reply='Read';return 'Club update marked as read.'}
 let p=getPlayer(s,n.player);
 if(!p){n.status='Resolved';return 'The player has left the club.'}
 s.people.lastTalk=s.people.lastTalk||{};s.people.lastTalk[p.id]=s.calendar.total;n.status='Resolved';n.reply=reply;
 if(n.type==='player-press'){let issue=n.issue||'wellbeing',x=s.market.players[p.id];if(reply==='private'){notice(s,p.name+' agreed to continue the discussion privately after their press conference.','meeting',p);setMood(s,p.id,mood(s,p.id)+2);return 'You moved the public issue into a private meeting.'}if(reply==='support'){setMood(s,p.id,mood(s,p.id)+8);if(issue==='transfer')x.wantsMove=false;return 'You publicly supported '+p.name+' and lowered the temperature around the story.'}if(reply==='delay'&&issue==='retirement'){setMood(s,p.id,mood(s,p.id)+5);return 'You asked '+p.name+' to postpone a retirement decision until the end of the season.'}if(reply==='accept-retirement'&&issue==='retirement'){let team=s.rosters[s.club],i=team.findIndex(q=>q.id===p.id);if(i>=0)team.splice(i,1);s.xi=s.xi.filter(id=>id!==p.id);s.retiredPlayers||=[];s.retiredPlayers.push({id:p.id,name:p.name,club:s.club,date:date(s),age:p.age,reason:'Announced retirement'});return p.name+' has retired. Their career record has been added to club history.'}if(issue==='transfer'||issue==='ultimatum')x.wantsMove=true;setMood(s,p.id,mood(s,p.id)-9);s.managerTrust=clamp(s.managerTrust-1,20,99);return 'Your public response disappointed '+p.name+' and raised the pressure around the issue.'}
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
 if(n.type==='departure'){
  if(reply==='support'){delete s.market.players[p.id].wantsMove;setMood(s,p.id,mood(s,p.id)+12);return 'You convinced '+p.name+' to put the transfer request aside for now.'}
  if(reply==='agree'){s.market.players[p.id].wantsMove=true;return p.name+' will be available for offers in the next transfer window.'}
  setMood(s,p.id,mood(s,p.id)-8);return p.name+' remains unsettled and continues to consider a move.';
 }
 if(reply==='support'){setMood(s,p.id,mood(s,p.id)+8);return 'The private meeting went well. '+p.name+' appreciated your support.'}
 setMood(s,p.id,mood(s,p.id)-5);return 'The conversation ended without an agreement.';
}
function afterRound(s,results,options={}){
 let userResult=results.find(r=>r.h===s.club||r.a===s.club);if(userResult){let gf=userResult.h===s.club?userResult.hg:userResult.ag,ga=userResult.h===s.club?userResult.ag:userResult.hg,scorers=(userResult.events||[]).filter(e=>e.kind==='Goal'&&e.club===s.club).map(e=>getPlayer(s,e.playerId)?.name).filter(Boolean),text=gf>ga?'Supporters celebrate a '+gf+'–'+ga+' win'+(()=>{const best=(userResult.performances||[]).filter(x=>(s.rosters[s.club]||[]).some(p=>p.id===x.id)).sort((a,b)=>b.rating-a.rating)[0],star=best&&getPlayer(s,best.id)?.name;return (scorers.length?', praising goals from '+[...new Set(scorers)].join(', '):'')+(star?(scorers.length?' and':', praising')+' '+star+' as their best player ('+best.rating.toFixed(1)+')':'')+'.'})():gf<ga?'Supporters react to a '+gf+'–'+ga+' defeat and question the team’s response.':'Supporters call the '+gf+'–'+ga+' draw a missed opportunity.';let post=notice(s,text,'social');post.status='Read';post.score={for:gf,against:ga,scorers:[...new Set(scorers)]}}
 recordMatches(s,results.concat(options.others||[]),!options.competition);let teamWeek=options.competition?{players:[]}:topForWeek([{performances:s.weekPerf}],s),wk=teamWeek.players;
 if(wk.length){let award={date:date(s),matchday:s.day,formation:teamWeek.formation,players:wk};s.awards.week.unshift(award);s.awards.week=s.awards.week.slice(0,48);s.weekPerf=[];
  if(wk[0])notice(s,'Team of the Week in '+teamWeek.formation+' announced. '+wk[0].name+' leads the selection with a '+wk[0].rating.toFixed(1)+' match rating.','award');
 }
 let from=s.calendar.total;
 for(let r of results)for(let perf of r.performances||[]){
  let competition=r.competition||options.competition||'League',cp=s.competitionStats||(s.competitionStats={}),byPlayer=cp[perf.id]||(cp[perf.id]={}),comp=byPlayer[competition]||(byPlayer[competition]={apps:0,minutes:0,goals:0,assists:0,shots:0,xG:0,xA:0,passes:0,completedPasses:0,tackles:0,interceptions:0,dribbles:0,keyPasses:0,yellowCards:0,totalRating:0});comp.apps++;comp.minutes+=perf.minutes||90;for(const k of ['goals','assists','shots','xG','xA','passes','tackles','interceptions','dribbles','keyPasses','yellowCards'])comp[k]=(comp[k]||0)+(perf[k]||0);comp.completedPasses=(comp.completedPasses||0)+Math.round((perf.passes||0)*(perf.passAccuracy||0)/100);comp.totalRating=(comp.totalRating||0)+(perf.rating||0);
  s.recentRatings.push({...perf,date:s.calendar.total+7});
  let state=s.seasonStats[perf.id]||(s.seasonStats[perf.id]={apps:0,goals:0,totalRating:0,awards:0});
  state.apps++;state.goals+=perf.goals||0;state.assists=(state.assists||0)+(perf.assists||0);state.shots=(state.shots||0)+(perf.shots||0);state.xG=(state.xG||0)+(perf.xG||0);state.xA=(state.xA||0)+(perf.xA||0);state.passes=(state.passes||0)+(perf.passes||0);state.completedPasses=(state.completedPasses||0)+Math.round((perf.passes||0)*(perf.passAccuracy||0)/100);state.tackles=(state.tackles||0)+(perf.tackles||0);state.interceptions=(state.interceptions||0)+(perf.interceptions||0);state.dribbles=(state.dribbles||0)+(perf.dribbles||0);state.keyPasses=(state.keyPasses||0)+(perf.keyPasses||0);state.yellowCards=(state.yellowCards||0)+(perf.yellowCards||0);state.minutes=(state.minutes||0)+(perf.minutes||90);state.totalRating+=perf.rating;
  state.lastMatch={date:date(s),rating:perf.rating,goals:perf.goals||0,assists:perf.assists||0,shots:perf.shots||0,xG:perf.xG||0,passes:perf.passes||0,passAccuracy:perf.passAccuracy||0,tackles:perf.tackles||0,dribbles:perf.dribbles||0,yellowCards:perf.yellowCards||0,minutes:perf.minutes||90};
  if(perf.club===s.club&&perf.yellowCards){let p=getPlayer(s,perf.id);if(p){p.yellowCards=(p.yellowCards||0)+perf.yellowCards;if(p.yellowCards>=5){p.yellowCards=0;s.people.suspension[p.id]=Math.max(1,s.people.suspension[p.id]||0);notice(s,p.name+' has reached the competition’s yellow-card threshold and is suspended for the next league match.','update',p)}}}
  if(perf.club===s.club&&perf.role&&perf.role!=='GK'){
   let p=getPlayer(s,perf.id);
   if(p&&!window.TouchlineDevelopment.positions(p).has(perf.role)){
    let map=s.people.familiarity[perf.id]||(s.people.familiarity[perf.id]={}),before=map[perf.role]||0;
    map[perf.role]=Math.min(100,before+(perf.rating>=6.5?(perf.rating-5.5)*1.4:.2));
    if(before<100&&map[perf.role]>=100){
     p.trainedPositions=[...new Set([...(p.trainedPositions||[]),perf.role])];
     p.position=[...new Set([...(p.position||'').split(','),perf.role])].filter(Boolean).join(',');
     notice(s,p.name+' has adapted to playing '+perf.role+' after a run of solid appearances.','update',p);
    }
   }
  }
 }
 s.recentRatings=s.recentRatings.filter(x=>x.date>=from-21);
 if(options.advanceCalendar!==false)advanceDays(s,7);
 let started=new Set(s.xi);
 for(let p of s.rosters[s.club]){
  let promise=s.people.promise[p.id];
  if(promise&&started.has(p.id))promise.until=Math.max(promise.until,s.calendar.total+7);
  if(s.people.holiday[p.id]>from)p.fitness=Math.min(100,(p.fitness||75)+10);
  let injury=s.people.injury?.[p.id];
  if(injury&&injury.until<=s.calendar.total){delete s.people.injury[p.id];notice(s,p.name+' has been cleared to return to training.','return',p)}
  else if(injury)p.fitness=Math.min(100,(p.fitness||50)+2);
 }
 for(let a of wk){if(a.club===s.club){let st=s.seasonStats[a.id];if(st)st.awards=(st.awards||0)+1}}
 let trustDelta=results.some(r=>r.h===s.club||r.a===s.club)?(results.filter(r=>(r.h===s.club||r.a===s.club)&&((r.h===s.club?r.hg:r.ag)>(r.h===s.club?r.ag:r.hg))).length?1:-.4):0;
 if(s.vision?.goal){let rank=Object.entries(s.table).sort((a,b)=>b[1].pts-a[1].pts||(b[1].gf-b[1].ga)-(a[1].gf-a[1].ga)).findIndex(([c])=>c===s.club)+1,userResults=results.filter(r=>r.h===s.club||r.a===s.club),goals=userResults.reduce((n,r)=>n+(r.h===s.club?r.hg:r.ag),0),youngPlayed=results.some(r=>(r.performances||[]).some(x=>x.club===s.club&&getPlayer(s,x.id)?.age<=21)),goal=s.vision.goal;
  if(goal==='Win the league')trustDelta+=rank===1 ? .65 : rank<=3 ? .25 : rank>10 ? -.35 : 0;
  else if(goal==='Qualify for Champions League')trustDelta+=rank<=4 ? .45 : rank>10 ? -.3 : 0;
  else if(goal==='Develop academy players')trustDelta+=youngPlayed ? .55 : -.12;
  else if(goal==='Improve club finances')trustDelta+=(s.market.clubs[s.club].budget>=80&&window.TouchlineMarket.payroll(s,s.club)<=s.market.clubs[s.club].wageLimit) ? .25 : -.15;
  else if(goal==='Play attacking football')trustDelta+=goals>=2 ? .4 : goals===0 ? -.15 : 0;
  let style=s.vision.style||'Balanced',devCfg=window.TouchlineDevelopment.config(s),aligned=(style==='High pressing'&&s.press==='High')||(style==='Possession football'&&devCfg.instructions.build==='Short')||(style==='Counterattacking'&&devCfg.instructions.transition==='Counter')||(style==='Low block'&&s.press==='Low'&&devCfg.instructions.line==='Deep');
  if(aligned)trustDelta+=.2;
 }
 s.managerTrust=clamp(s.managerTrust+trustDelta,20,99);
 let month=Math.floor(s.calendar.total/28);
 if(month>s.awards.currentMonth){
  s.awards.currentMonth=month;
  const tallies={};for(const p of s.recentRatings.filter(p=>p.club===s.club&&p.date>s.calendar.total-35))addTally(tallies,p);
  const win=bestOfMonth(tallies,playerMap(s)),player=win&&{id:win.id,name:win.name,rating:win.t.rating/win.t.apps,runs:win.t.apps,line:['ST','W','AM'].includes(getPlayer(s,win.id).role)?win.t.goals+' goals, '+win.t.assists+' assists, '+win.t.xG.toFixed(1)+' xG, '+win.t.xA.toFixed(1)+' xA, '+win.t.shots+' shots':win.t.tackles+' tackles, '+win.t.interceptions+' interceptions, '+win.t.cleanSheet+' clean sheets'};
  if(player){
   let award={date:date(s),name:player.name,id:player.id,club:s.club,rating:player.rating.toFixed(1),runs:player.runs,line:player.line};
   s.awards.month.unshift(award);s.awards.month=s.awards.month.slice(0,30);
   let st=s.seasonStats[player.id];if(st)st.awards=(st.awards||0)+1;
   notice(s,player.name+' is your Player of the Month with a '+player.rating.toFixed(1)+' rating ('+player.line+').','award',getPlayer(s,player.id));
  }
  generateRequest(s);
  if(Math.random()<.68)randomEvent(s);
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
 for(const [club,roster] of Object.entries(s.rosters||{}))for(const p of roster){let st=s.seasonStats[p.id];if(!st)continue;let history=s.playerHistory[p.id]||(s.playerHistory[p.id]=[]);history.unshift({season:result.season,club,apps:st.apps||0,minutes:st.minutes||0,goals:st.goals||0,assists:st.assists||0,shots:st.shots||0,xG:st.xG||0,xA:st.xA||0,passes:st.passes||0,completedPasses:st.completedPasses||0,tackles:st.tackles||0,interceptions:st.interceptions||0,dribbles:st.dribbles||0,keyPasses:st.keyPasses||0,yellowCards:st.yellowCards||0,redCards:st.redCards||0,totalRating:st.totalRating||0,averageRating:st.apps?Number((st.totalRating/st.apps).toFixed(2)):0,awards:st.awards||0,competitions:JSON.parse(JSON.stringify(s.competitionStats?.[p.id]||{}))});s.playerHistory[p.id]=history.slice(0,20)}
 if(ballon)notice(s,'Ballon d’Or: '+ballon.name+' of '+ballon.club+' wins after a '+ballon.avg.toFixed(1)+' average rating and '+ballon.goals+' goals.','award',getPlayer(s,ballon.id));
 for(let p of best)notice(s,p.name+' ('+p.club+') named '+p.role+' of the season.','award',getPlayer(s,p.id));
 s.leagueChampion=null;
 // Close the playing year, move through summer and start the next campaign.
 s.calendar.total+=365-s.calendar.day;s.calendar.year++;s.calendar.day=0;s.day=0;s.awards.currentMonth=Math.floor(s.calendar.total/28);
 for(let team of Object.values(s.rosters))for(let p of team)p.age=(p.age||18)+1;
 s.seasonStats={};
 s.competitionStats={};
 s.table=Object.fromEntries(Object.keys(s.rosters).map(c=>[c,{p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0}]));
 s.xi=s.xi.filter(id=>s.rosters[s.club].some(p=>p.id===id));
 return result;
}
function advanceDays(s,n=1){
 init(s);
 for(let i=0;i<n;i++){s.calendar.total++;s.calendar.day++;if(s.calendar.day>=365){s.calendar.year++;s.calendar.day=0}for(const list of Object.values(s.rosters||{}))for(const p of list)if((p.fitness??100)<100)p.fitness=Math.min(100,p.fitness+(s.people.injury?.[p.id]?2:6*Math.max(.8,Math.min(1.25,1+((p.attributes?.Stamina??70)-70)/120))));let physio=s.staff?.physio;if(physio)for(let injury of Object.values(s.people.injury||{}))injury.until-=Math.max(0,physio.skill||0)*.004+(physio.focus==='Recovery'?.15:physio.focus==='Injury prevention'?.06:0)}
 for(let [id,injury] of Object.entries(s.people.injury||{}))if(injury.until<=s.calendar.total){delete s.people.injury[id];let p=getPlayer(s,id);if(p)notice(s,p.name+' has recovered and is available for training.','return',p)}
 return date(s);
}
return {captaincy,syncLeaders,recordMatches,init,date,mood,setMood,notice,applyReply,afterRound,seasonEnd,topForWeek,advanceDays,personalityFor,ensurePlayerModel};
})();
