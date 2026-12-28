/* Tactical roles and individual development for Touchline Manager. */
window.TouchlineDevelopment=(function(){
'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const roles={
 GK:[
  ['Goalkeeper','Reflexes Handling Positioning',[0,1,0,0,0]],
  ['Sweeper Keeper','Reflexes OneOnOnes Distribution',[0,1,.15,0,.1]]],
 CB:[
  ['Central Defender','DefensiveAwareness Marking Tackling Aerial',[0,1,0,0,0]],
  ['Ball Playing Defender','ShortPassing LongPassing Decisions',[.05,.85,.35,0,0]],
  ['Stopper','Tackling Aggression Strength',[0,1.15,0,0,.25]],
  ['Cover Defender','Pace Anticipation Positioning',[0,1.1,0,0,0]]],
 FB:[
  ['Full Back','Tackling Positioning Stamina',[.2,1,.15,.35,.15]],
  ['Wing Back','Crossing Stamina Pace',[.4,.8,.25,.8,.25]],
  ['Inverted Full Back','ShortPassing Decisions PressResistance',[.2,.85,.5,.05,.2]],
  ['Attacking Full Back','Crossing BallCarrying Acceleration',[.55,.65,.3,.9,.25]]],
 DM:[
  ['Anchor','DefensiveAwareness Interceptions Positioning',[0,1.2,.1,0,.15]],
  ['Deep Lying Playmaker','Vision ShortPassing LongPassing',[.15,.85,.8,0,.1]],
  ['Ball Winning Midfielder','Tackling WorkRate Aggression',[.1,1.05,.15,0,.8]],
  ['Half Back','Positioning Marking ShortPassing',[0,1.15,.3,0,.1]]],
 CM:[
  ['Central Midfielder','ShortPassing Decisions Teamwork',[.35,.65,.5,.1,.3]],
  ['Box to Box','Stamina WorkRate BallCarrying',[.55,.75,.4,.15,.55]],
  ['Advanced Playmaker','Vision ShortPassing PressResistance',[.4,.35,.9,.1,.2]],
  ['Mezzala','OffBallMovement Dribbling Technique',[.65,.4,.65,.45,.25]],
  ['Ball Winning Midfielder','Tackling Interceptions WorkRate',[.15,1,.25,0,.8]]],
 AM:[
  ['Attacking Midfielder','Vision FirstTouch OffBallMovement',[.7,.25,.75,.15,.3]],
  ['Shadow Striker','Finishing OffBallMovement Acceleration',[1,.2,.3,0,.4]],
  ['Advanced Playmaker','Vision ShortPassing Technique',[.45,.25,1,.2,.15]]],
 W:[
  ['Winger','Crossing Pace Dribbling',[.65,.2,.55,1,.3]],
  ['Inside Forward','Finishing Dribbling OffBallMovement',[1,.2,.4,.25,.35]],
  ['Inverted Winger','Vision Dribbling ShortPassing',[.6,.2,.85,.45,.3]],
  ['Wide Playmaker','Vision Technique Crossing',[.35,.25,1,.65,.2]]],
 ST:[
  ['Advanced Forward','Finishing Pace OffBallMovement',[1,.1,.25,.1,.35]],
  ['Poacher','Finishing Anticipation Composure',[1.2,.05,.1,0,.1]],
  ['False Nine','FirstTouch Vision ShortPassing',[.55,.15,1,.15,.25]],
  ['Target Forward','Strength Heading FirstTouch',[.8,.15,.5,.1,.2]],
  ['Pressing Forward','WorkRate Stamina Aggression',[.75,.35,.2,0,1]]]
};
const dutyMods={Defend:[.68,1.23,.83,.78,.85],Support:[1,1,1,1,1],Attack:[1.25,.76,1.05,1.12,1.12]};
const dutyOptions=slot=>slot==='GK'?['Support']:slot==='CB'?['Defend','Support']:['Defend','Support','Attack'];
function roleList(slot){return roles[slot]||roles.CM}
function defaultRole(slot){return {name:roleList(slot)[0][0],duty:slot==='CB'||slot==='GK'?'Defend':'Support'}}
function getRole(slot,choice){
 let list=roleList(slot),r=list.find(x=>x[0]===choice?.name)||list[0];
 let duty=dutyOptions(slot).includes(choice?.duty)?choice.duty:(slot==='CB'?'Defend':'Support');
 return {name:r[0],keys:r[1].split(' '),mods:r[2],duty};
}
const positionMap={GK:'GK',CB:'CB',LCB:'CB',RCB:'CB',LB:'FB',RB:'FB',LWB:'FB',RWB:'FB',FB:'FB',DM:'DM',CDM:'DM',DMC:'DM',CM:'CM',MC:'CM',AM:'AM',CAM:'AM',AMC:'AM',W:'W',LW:'W',RW:'W',LM:'W',RM:'W',ST:'ST',CF:'ST',FW:'ST',SS:'ST'};
function positions(p){
 return new Set([p.role,...String(p.position||'').toUpperCase().split(/[,/ ]+/),...(p.trainedPositions||[])].map(x=>positionMap[x]).filter(Boolean));
}
function familiarity(p,slot,learned=0){
 if(positions(p).has(slot))return 1;
 let near={GK:[],CB:['FB','DM'],FB:['CB','W','DM'],DM:['CM','CB'],CM:['DM','AM'],AM:['CM','W','ST'],W:['FB','AM','ST'],ST:['AM','W']};
 let base=(near[slot]||[]).some(x=>positions(p).has(x))?.93:.78;
 return Math.min(1,base+Math.max(0,Math.min(100,learned))/100*(1-base));
}
function attr(p,k){return p.attributes?.[k]??p.ovr??70}
function playerRole(p,slot,choice,form=6.7,learned=0){
 let r=getRole(slot,choice),d=dutyMods[r.duty],fit=familiarity(p,slot,learned);
 let skill=r.keys.reduce((n,k)=>n+attr(p,k),0)/r.keys.length;
 let naturalFitness=.94+clamp(p.naturalFitness??10,1,20)/20*.06;
 let quality=(skill*.72+(p.ovr||skill)*.28)*fit*clamp(1+(form-6.7)*.015,.96,1.04)*(.91+.09*(p.fitness??100)/100)*naturalFitness;
 return {...r,fit,skill,quality,impact:r.mods.map((v,i)=>v*d[i])};
}
function team(players,slots,choices,form,instructions={},learned=()=>0){
 let totals=[0,0,0,0,0],weights=[0,0,0,0,0],details=[];
 players.forEach((p,i)=>{
  let slot=slots[i]||p.role||'CM',r=playerRole(p,slot,choices?.[i],form(p),learned(p,slot));details.push(r);
  let instruction=instructions.players?.[p.id],impact=r.impact.slice();
  if(instruction==='Stay wide'){impact[3]+=.55;impact[2]+=.08}
  if(instruction==='Cut inside'){impact[0]+=.35;impact[2]+=.14;impact[3]-=.2}
  if(instruction==='Press more')impact[4]+=.55;
  if(instruction==='Hold position'){impact[1]+=.35;impact[0]-=.12}
  if(instruction==='Roam'){impact[2]+=.45;impact[1]-=.12}
  if(instruction==='Overlap'){impact[0]+=.24;impact[3]+=.3;impact[4]+=.16}
  r.instruction=instruction||'Balanced';r.impact=impact;
  impact.forEach((v,j)=>{if(j===1&&slot==='GK')v=1.4;if(v>0){totals[j]+=r.quality*v;weights[j]+=v}});
 });
 let [attack,defence,creation,width,press]=totals.map((v,i)=>weights[i]?v/weights[i]:65);
 // Role balance changes the number of players contributing to each phase.
 let count=players.length||11;
 let coverage=weights.map(w=>w/count);
 attack+=(coverage[0]-.42)*12+(creation-75)*.12;
 defence+=(coverage[1]-.65)*10+(press-75)*.08;
 let widthSetting=instructions.width||'Standard',build=instructions.build||'Mixed',line=instructions.line||'Standard',transition=instructions.transition||'Balanced';
 attack+=(widthSetting==='Wide'?(width-75)*.09:widthSetting==='Narrow'?(creation-75)*.08:0)
  +(build==='Short'?(creation-75)*.12:build==='Direct'?(attack-75)*.08:0)+(transition==='Counter'?(attack-75)*.08:transition==='Counter press'?(press-75)*.07:0);
 defence+=(line==='High'?(press-75)*.10-1:line==='Deep'?1-(press-75)*.05:0)+(transition==='Counter press'?(press-75)*.07:0);
 return {attack,defence,creation,width,press,details,coverage};
}
const plans={
 Balanced:{up:['FirstTouch','ShortPassing','Decisions','Stamina'],down:[],desc:'Steady all-round development.'},
 Finishing:{up:['Finishing','Composure','OffBallMovement','ShotPower'],down:['LongPassing','DefensiveAwareness'],desc:'Improves scoring. Less time on distribution and defending.'},
 Dribbling:{up:['Dribbling','BallCarrying','Agility','BallControl'],down:['Strength','LongPassing'],desc:'Improves carrying. Strength and long passing can decline.'},
 Playmaking:{up:['Vision','ShortPassing','LongPassing','PressResistance'],down:['Finishing','Strength'],desc:'Improves chance creation. Finishing and strength can decline.'},
 Defending:{up:['Tackling','Marking','Interceptions','DefensiveAwareness'],down:['Dribbling','Finishing'],desc:'Improves defensive technique. Attacking skills can decline.'},
 Speed:{up:['Pace','Acceleration','Agility'],down:['Strength','Aerial'],desc:'Improves acceleration and agility. Strength and aerial work receive less attention.'},
 Strength:{up:['Strength','Jumping','Aerial','Heading'],down:['Acceleration','Agility'],desc:'Improves physical duels. Mobility can decline.'},
 Endurance:{up:['Stamina','WorkRate','Recovery'],down:['Strength'],desc:'Builds stamina. Strength can decline.'},
 Goalkeeping:{up:['Reflexes','Handling','OneOnOnes','Positioning'],down:[],desc:'Develops goalkeeper shot stopping.'},
 Distribution:{up:['Distribution','ShortPassing','LongPassing','FirstTouch'],down:['Handling','Reflexes'],desc:'Develops distribution. Shot stopping can decline for keepers.'},
 Recovery:{up:[],down:[],desc:'Restores fitness and pauses attribute development.'},
 Retrain:{up:['Decisions','Positioning','Teamwork'],down:[],desc:'Builds familiarity in a new position. Other development is slower.'}
};
const intensities={Light:.65,Normal:1,Intense:1.4};
function config(s){
 if(!s.development||s.development.version!==1){
  let legacy={Technical:'Playmaking',Physical:'Endurance',Recovery:'Recovery',Balanced:'Balanced'};
  s.development={version:1,defaultPlan:legacy[s.training]||'Balanced',intensity:'Normal',players:{},roles:[],playerInstructions:{},setPieces:{corners:null,freeKicks:null,penalties:null,throwIns:null},instructions:{width:'Standard',build:'Mixed',line:'Standard',transition:'Balanced'}};
 }
 if(!s.development.playerInstructions)s.development.playerInstructions={};
 if(!s.development.setPieces)s.development.setPieces={corners:null,freeKicks:null,penalties:null,throwIns:null};
 const setPieceSkills={corners:['SetPieces','Crossing'],freeKicks:['SetPieces','LongShots'],penalties:['Penalties'],throwIns:['LongThrows']},squad=s.rosters?.[s.club]||[];
 for(const [key,skills] of Object.entries(setPieceSkills))if(!squad.some(p=>p.id===s.development.setPieces[key]))s.development.setPieces[key]=squad.slice().sort((a,b)=>skills.reduce((n,k)=>n+(b.attributes?.[k]??b.ovr),0)-skills.reduce((n,k)=>n+(a.attributes?.[k]??a.ovr),0))[0]?.id||null;
 return s.development;
}
function targets(p){
 let near={GK:['CB'],CB:['DM','FB'],FB:['W','CB'],DM:['CM','CB'],CM:['DM','AM'],AM:['CM','W'],W:['AM','ST'],ST:['W','AM']};
 return [...new Set([...(near[p.role]||[]),'CB','FB','DM','CM','AM','W','ST','GK'])].filter(x=>!positions(p).has(x));
}
function record(s,p){let d=config(s);return d.players[p.id]||(d.players[p.id]={plan:'Team default',intensity:'Team default',target:targets(p)[0]||'CM',progress:0,credits:{}})}
function planFor(s,p){
 let d=config(s),r=record(s,p),plan=plans[r.plan]?r.plan:d.defaultPlan;
 return {r,plan,intensity:intensities[r.intensity]?r.intensity:d.intensity};
}
function train(s,players,xi){
 let d=config(s),changes=[];
 for(let p of players){
  let {r,plan,intensity}=planFor(s,p),spec=plans[plan]||plans.Balanced,level=intensities[intensity]||1;
  if(s.people?.holiday?.[p.id]>s.calendar.total){p.fitness=clamp((p.fitness??75)+12,55,100);continue}
  p.fitness=clamp((p.fitness??100)-(xi.includes(p.id)?5:1)+(plan==='Recovery'?8:2)-(level>1?2:0),55,100);
  if(plan==='Recovery')continue;
  let age=p.age<=21?1.3:p.age<=25?1.05:p.age<=29?.75:.45;
  let staff=s.staff?.assistant,staffBonus=staff?.skill?staff.skill/100*.25:0;if(staff?.focus==='Technical coaching')staffBonus*=1.2;if(staff?.focus==='Tactical preparation')staffBonus*=.85;if(p.isYouth&&staff?.focus==='Youth development')staffBonus+=.35;let rate=.32*level*age*(plan==='Retrain'?.65:1)*(1+staffBonus);
  if(plan==='Retrain'&&r.target&&positionMap[r.target]&&!positions(p).has(r.target)){
   r.progress=clamp((r.progress||0)+2.8*level*age,0,100);
   if(r.progress>=100){
    p.trainedPositions=[...new Set([...(p.trainedPositions||[]),r.target])];
    for(let role of roleList(r.target))for(let k of role[1].split(' ')){
     if(p.attributes[k]==null)p.attributes[k]=Math.max(35,p.ovr-18);
    }
    p.role=r.target;p.position=[...new Set([...(p.position||'').split(','),r.target])].join(',');
    changes.push(p.name+' learned '+r.target+'.');r.progress=100;
   }
  }
  let gained=0,lost=0;
  for(let k of spec.up){
   if(p.attributes?.[k]==null)continue;
   r.credits[k]=(r.credits[k]||0)+rate;
   while(r.credits[k]>=1&&p.attributes[k]<99){
    p.attributes[k]++;r.credits[k]--;gained++;
   }
   if(p.attributes[k]>=99)r.credits[k]=0;
  }
  for(let k of spec.down){
   if(p.attributes?.[k]==null)continue;
   let key='loss:'+k;r.credits[key]=(r.credits[key]||0)+rate*.24;
   while(r.credits[key]>=1&&p.attributes[k]>35){p.attributes[k]--;r.credits[key]--;lost++}
  }
  r.ovrCredit=(r.ovrCredit||0)+(gained-lost)/12;
  let ceiling=p.hiddenPotential||p.potential;
  while(r.ovrCredit>=1&&p.ovr<ceiling){p.ovr++;r.ovrCredit--}
  while(r.ovrCredit<=-1&&p.ovr>40){p.ovr--;r.ovrCredit++}
  if(p.ovr>=ceiling&&r.ovrCredit>0)r.ovrCredit=0;
  if(gained&&p.ovr>=p.potential-1&&p.potential<ceiling){r.potentialCredit=(r.potentialCredit||0)+.18*level;if(r.potentialCredit>=1){p.potential++;r.potentialCredit--}}
  p.currentAbility=p.ovr;
  if(gained||lost)changes.push(p.name+' · +'+gained+' / −'+lost+' attribute points');
 }
 d.lastChanges=changes;return changes;
}
return {roles,plans,intensities,dutyOptions,roleList,defaultRole,getRole,positions,targets,familiarity,playerRole,team,config,record,planFor,train};
})();
