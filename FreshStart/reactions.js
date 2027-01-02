// How a soldier answers being shot at. A man who can shoot back does. One who is
// outranged picks between cover, the ground, falling back and rushing the shooter,
// and warns whoever is close by.
function answers(u,p){return D(u.p,p)<unitRange(u)&&sightline(sight(u),p,0)}
// Last Tide is left out: its guards held together are much harder to beat.
// Guards fight close to their posts and a posted gunner keeps to his gun. Anyone a mission sends somewhere leaves his post.
function postOf(u){
 if(!u.garrison&&u.enemy&&u.post&&!u.tank&&!u.patrol&&!u.staged&&!practice&&!layout&&!harbor)u.garrison={p:u.p.clone(),yaw:u.root.rotation.y,watch:!!u.watch,post:true};
 return u.garrison
}
function offPost(u,p){const g=postOf(u);return !!g&&D(g.p,p)>(u.role==='gunner'?2:9)}
function outside(u){return u.enemy&&alive(u)&&!u.tank&&!u.actor&&!u.absorbed&&!u.climb&&!u.dummy&&!practice&&!(ambush&&!phase)}
function shelter(u,source,radius){
 const list=[];
 for(const s of slots){
  if(s.b.destroyed||D(s.p,u.p)>radius||D(s.p,source)<5||offPost(u,s.p)||!vacant(u,s)||!protection(s,source))continue;
  list.push({s,cost:D(s.p,u.p)+(s.full?0:1.3)+.3*Math.max(0,D(u.p,source)-D(s.p,source))})
 }
 list.sort((a,b)=>a.cost-b.cost);
 for(const {s} of list.slice(0,3)){
  if(D(s.p,u.p)<.2)return {s,path:[]};
  const path=route(u.p,s.p.clone()),last=path.at(-1);
  if(!last||D(last,s.p)>.5)continue;
  let far=0,from=u.p;for(const p of path){far+=D(from,p);from=p}
  if(far<radius*1.7)return {s,path:D(last,s.p)>.05?[...path,s.p.clone()]:path}
 }
}
function chargers(p){return units.filter(v=>v.enemy&&alive(v)&&v.investigate?.charge&&D(v.p,p)<14).length}
function charge(u,source,delay=.15){
 const path=route(u.p,source.clone());
 let far=0,from=u.p;for(const p of path){far+=D(from,p);from=p}
 if(!path.length||D(from,source)>2||far>2*D(u.p,source)+4)return false;
 u.watch=u.post=u.holdBack=false;u.slot=null;u.path=[];u.prone=false;u.hunker=0;u.react=null;
 u.investigate={p:source.clone(),at:clock+delay,until:clock+9,charge:true};
 callOut(u,'charge',kids?'Get them!':'Rush him!',4);return true
}
function duck(u,source,seconds){
 u.hunker=clock+seconds;u.react={kind:'hide',source:source.clone(),until:u.hunker};
 u.investigate={p:source.clone(),at:Infinity,until:u.hunker}
}
// What to shout about a blast, by what made it.
const blastCalls={
 grenade:['Grenade! Move!','Grenade! Scatter!','Balloon! Move!'],tank:['Tank! Get to cover!','Tank fire! Scatter!','Big splash! Move!'],
 rocket:['Rocket! Get to cover!','Rockets! Scatter!','Big splash! Move!'],blast:['Explosion! Move!','Explosion! Scatter!','Big splash! Move!']
};
function react(u,source,direct,blast,cause='blast'){
 if(u.calling)return;
 if(!outside(u)||u.fleeing||u.toss||u.reactAt>clock)return;
 const away=D(u.p,source),aid=units.filter(v=>v!==u&&v.enemy&&alive(v)&&!v.tank&&!v.actor&&D(v.p,u.p)<14).length;
 u.reactAt=clock+(direct?1.1:2.2);
 u.threat={p:source.clone(),expires:clock+2.5};
 u.alarm=clock+2.2;engage(u,source,direct&&!blast);
 if(!blast&&answers(u,source))return;
 if(u.investigate?.charge&&u.hp>.35*(u.max||100))return;
 // An escort or a man on a set route picks it up again afterwards.
 const goal=u.path.length&&!u.investigate&&!u.react?u.path.at(-1).clone():u.react?.goal;
 const fixed=u.contact.home.watch||u.contact.home.post,hurt=u.hp<.45*(u.max||100),luck=rand();
 u.rattled=(u.rattled||0)+1;
 // A manned gun stays put until it has been hit twice.
 if(fixed&&(u.role==='gunner'||u.tower)&&u.rattled<2||u.tower){duck(u,source,2.2+luck*1.6);callOut(u,'duck',kids?'Duck!':'Get down!',5);return}
 if(hurt&&luck<.45){callOut(u,'back',kids?'Time out!':'Falling back!',5);retreat(u,source);return}
 if(!blast&&!hurt&&u.role!=='gunner'&&away<24&&luck<(aid>1?.4:.16)*(creek?.45:1)&&chargers(u.p)<3&&!offPost(u,source)&&charge(u,source))return;
 const cover=luck<.92&&shelter(u,source,direct?11:9);
 if(cover){
  u.watch=u.post=u.holdBack=false;u.prone=false;u.hunker=0;u.investigate=null;
  u.slot=cover.s;u.path=cover.path;u.react={kind:'cover',source:source.clone(),until:clock+7,goal};
  callOut(u,blast?'blast':'cover',blast?blastCalls[cause][kids?2:0]:away>17?kids?'Long-range squirter!':'Sniper! Find cover!':kids?'Find cover!':'Taking fire!',5);return
 }
 if(blast&&scatter(u,blast)){callOut(u,'blast',kids?'Splash!':blastCalls[cause][1],5);return}
 if(luck<.72||fixed&&u.rattled<2){
  u.path=[];duck(u,source,2.4+luck*2);u.react.goal=goal;
  callOut(u,'duck',kids?'Duck!':'Get down!',5);return
 }
 callOut(u,'back',kids?'Time out!':'Falling back!',5);retreat(u,source)
}
// Run from the spot where it landed when there is nothing to get behind.
function scatter(u,p){
 const away=Math.atan2(u.p.x-p.x,u.p.z-p.z);
 for(const reach of [4.6,2.7])for(const turn of [0,.8,-.8,1.5,-1.5]){
  const q=groundV(u.p.x+reach*Math.sin(away+turn),u.p.z+reach*Math.cos(away+turn));
  if(!clear(u.p,q,.32)||outOfPlay(q)>0||units.some(v=>v!==u&&alive(v)&&D(v.p,q)<.85))continue;
  u.watch=u.post=u.holdBack=false;u.slot=null;u.path=[];u.investigate={p:q,at:clock+.1,until:clock+3,scatter:true};return true
 }
}
// Everyone near the man who was hit hears about it a moment later.
function warnNearby(u,source){
 if(!phase||practice)return;
 startleNear(u.p,8);
 for(const v of units){
  if(v===u||!outside(v)||v.aware||v.react||v.fleeing||v.investigate?.charge||v.reactAt>clock||D(v.p,u.p)>13)continue;
  if(D(v.p,u.p)>6&&!clear(sight(v),sight(u),.01,true))continue;
  if(v.role==='gunner'&&(v.watch||v.post)&&!answers(v,source)){v.alarm=clock+3;continue}
  warn(v,source,.25)
 }
}
function underFire(u,source){
 if(!outside(u))return;
 react(u,source,true);
 callOut(u,'underFire',kids?'Splashed!':'Under fire!',4);warnNearby(u,source)
}
// Rounds that land beside a man count as well as ones that hit him.
function nearMiss(p,source){
 if(practice||!phase)return;
 for(const u of units)if(outside(u)&&!(u.reactAt>clock)&&D(u.p,p)<2.1&&Math.abs(u.p.y-p.y)<2.6){react(u,source,false);warnNearby(u,source);return}
}
// A soldier who is aimed at hears the round go by. One makes him look up a moment
// later. A second one is no accident.
function shotAt(u,shooter){
 if(!outside(u)||u.aware)return;
 u.shotsNear=clock-(u.shotLast??-9)<3.5?u.shotsNear+1:1;u.shotLast=clock;
 if(u.shotsNear>1)react(u,shooter.p,false);else warn(u,shooter.p,.6)
}
function warn(u,source,delay){
 if(u.warned)return;
 u.warned={at:Math.max(clock+delay+.09*(u.seed%7),(u.startled||0)+.1),source:source.clone()}
}
function reactTick(u,t){
 if(u.warned&&clock>=u.warned.at){const w=u.warned;u.warned=null;if(!u.aware)react(u,w.source,false)}
 const r=u.react;
 if(!r){if(u.prone&&u.enemy&&!u.watch)u.prone=false;if(!u.forced?.livestock&&t!==toyTrain)contactTick(u,t);return}
 // Somebody in reach matters more than the shooter out of sight.
 if(t&&D(u.p,t.p)<9||u.fleeing){u.react=null;u.hunker=0;u.prone=false;return}
 if(r.kind==='cover'&&!u.path.length){
  // Behind something low, keep the whole body down before looking again.
  duck(u,r.source,2.4+rand()*2.4);u.react.goal=r.goal;return
 }
 if(r.kind==='hide'){
  const hidden=u.hunker>clock;
  u.prone=hidden&&!u.slot?.full&&!u.tower;
  if(hidden&&u.slot?.full){u.peeking=false;u.peekAt=u.hunker+.2}
 }
 if(clock<r.until)return;
 u.react=null;u.prone=false;u.hunker=0;
 if(u.aware||u.path.length)return;
 if(r.goal&&!u.patrol?.loop){u.slot=u.contact=null;u.path=route(u.p,r.goal);return}
}

// Combat contact. Once something has happened a soldier stays in the fight: after
// the first scramble the men close together settle on one plan and carry it out.
//  form up   the group is strung out, so gather on one man before going forward
//  push      enough men in good shape: move up from cover to cover, half at a time
//  search    nobody knows where it came from: work toward the likely spot and look
//  hold      not enough to go forward: stay down and watch
//  fall back few and hurt: pull away
// They keep at it for `searchTime` after the last sign of an enemy, looking round the spot once they
// reach it. Only then do they call it off and walk back to their posts.
const searchTime=30;
const onFoot=u=>outside(u)&&!u.tower&&!u.calling;
const manned=u=>u.role==='gunner'&&(u.contact?.home.post||u.contact?.home.watch);
// Nobody is told where a hidden enemy stands. They guess, a few metres out.
function hunch(p){
 let best,near=34;
 for(const v of team()){const d=D(v.p,p);if(d<near){near=d;best=v}}
 if(!best)return p.clone();
 const a=rand()*6.283,r=1.5+3.5*rand();
 return groundV(best.p.x+r*Math.cos(a),best.p.z+r*Math.sin(a))
}
// A man sent to take a place fights on the way there and never settles for holding.
const assaulting=u=>!!u.patrol&&!u.patrol.loop;
function engage(u,source,known){
 const c=u.contact??={home:postOf(u)||{p:u.p.clone(),yaw:u.root.rotation.y,watch:!!u.watch,post:!!u.post},steps:0,next:0};
 if(c.returning){c.returning=false;c.steps=0;c.plan=null}
 c.source=source.clone();c.known=!!known;c.until=clock+searchTime;c.spot=null
}
function getMoving(u){u.watch=u.post=u.holdBack=u.prone=false;u.hunker=0;u.investigate=null}
// The next piece of cover on the way there, or a short dash if there is none.
function pressOn(u,goal,side=0){
 const span=D(u.p,goal),list=[];
 for(const s of slots){
  const d=D(s.p,u.p),left=D(s.p,goal);
  if(s.b.destroyed||d>10||d<1||left>span-2.5||left<4||offPost(u,s.p)||!vacant(u,s)||!protection(s,goal))continue;
  list.push({s,cost:d+.6*left})
 }
 list.sort((a,b)=>a.cost-b.cost);
 for(const {s} of list.slice(0,2)){
  const path=route(u.p,s.p.clone()),last=path.at(-1);
  if(!last||D(last,s.p)>.5||path.length>5)continue;
  getMoving(u);u.slot=s;u.path=path;return true
 }
 const yaw=Math.atan2(goal.x-u.p.x,goal.z-u.p.z);
 for(const turn of [.35*side,0,.6,-.6,1.1,-1.1]){
  const r=Math.min(6,Math.max(1.5,span-2.5)),q=groundV(u.p.x+r*Math.sin(yaw+turn),u.p.z+r*Math.cos(yaw+turn));
  if(outOfPlay(q)>0||offPost(u,q)||hit(q.x,q.z,.32)||!clear(u.p,q,.31))continue;
  getMoving(u);u.slot=null;u.path=[q];return true
 }
}
const boldest=()=>onHard()?5:difficulty?2:1;
function makePlan(u,c){
 const group=units.filter(v=>v.contact&&!v.contact.returning&&onFoot(v)&&!manned(v)&&D(v.p,u.p)<15);
 const shared=group.find(v=>v.contact.plan?.until>clock&&!(v.contact.plan.kind==='search'&&c.known)&&D(v.contact.source,c.source)<14)?.contact.plan;
 if(shared)return shared;
 const strength=group.reduce((n,v)=>n+Math.max(0,v.hp)/(v.max||100),0),bold=creek?.6:1;
 const facing=c.known?Math.max(1,team().filter(v=>D(v.p,c.source)<9&&group.some(e=>canSee(e,sight(v),v))).length):0;
 const wide=group.some(v=>D(v.p,u.p)>6.5);
 let kind='hold';
 if(strength<1.1&&u.hp<.6*(u.max||100))kind='back';
 else if(!c.known)kind=c.spot||group.length>1||rand()<.5*bold?'search':'hold';
 else if(group.length>1&&strength>=facing*.8&&rand()<.7*bold)kind=wide&&group.length>2?'form':'push';
 const text={
  back:kids?'Run for it!':'Fall back!',search:kids?'Where are they?':'Spread out. Find them!',
  hold:kids?'Stay down!':'Hold here!',form:kids?'Huddle up!':'Form up on me!',push:kids?'Go, go, go!':'Push up! Go!'}[kind];
 callOut(u,'plan',text,6);
 return {kind,lead:u,made:clock,until:clock+14}
}
function contactTick(u,t){
 const c=u.contact;
 if(!c){if(t&&onFoot(u))engage(u,t.p,true);return}
 if(!onFoot(u)){if(!u.tower)u.contact=null;return}
 if(t){
  c.source=t.p.clone();c.known=true;c.returning=false;c.steps=0;c.until=clock+searchTime;c.spot=null;c.next=clock+1.4;
  // Caught in the open with somebody shooting back: get behind something first.
  if(!manned(u)&&!u.path.length&&!u.slot&&!(clock<c.dash)&&D(u.p,t.p)>(assaulting(u)?11:5)){
   c.dash=clock+(assaulting(u)?12:5);
   const cover=shelter(u,t.p,8);
   if(cover?.path.length){getMoving(u);u.slot=cover.s;u.path=cover.path;callOut(u,'cover',kids?'Find cover!':'Contact! Get to cover!',4)}
  }
  return
 }
 if(u.fleeing||u.investigate||u.path.length||u.warned||clock<c.next)return;
 if(assaulting(u)&&!u.react){u.slot=u.contact=null;callOut(u,'plan',kids?'Go, go, go!':'Push up! Go!',6);return}
 if(c.returning){
  // Back where he stood, facing the way he faced.
  const h=c.home;u.watch=h.watch;u.post=h.post;u.slot=null;u.rattled=0;u.contact=null;
  u.investigate={p:groundV(h.p.x+6*Math.sin(h.yaw),h.p.z+6*Math.cos(h.yaw)),at:Infinity,until:clock+1.2};
  if(h.watch)u.root.rotation.y=h.yaw;
  return
 }
 if(manned(u)){if(clock>c.until-20){if(u.garrison)standDown(u,c);else{u.contact=null;u.rattled=0}}return}
 if(clock>c.until){standDown(u,c);return}
 // He has reached the spot, or cannot get nearer. Look somewhere close by until the time is up.
 if(c.steps>4||D(u.p,c.source)<3.2){
  c.spot??=c.source;c.next=clock+1.2+1.6*rand();u.alarm=clock+1;
  const a=rand()*6.283,r=4+5*rand(),p=groundV(c.spot.x+r*Math.cos(a),c.spot.z+r*Math.sin(a));
  if(outOfPlay(p)<=0&&!hit(p.x,p.z,.32)){c.source=p;c.known=false;c.steps=0}
  return
 }
 const plan=c.plan=c.plan?.until>clock&&!(c.plan.kind==='search'&&c.known)?c.plan:makePlan(u,c);
 c.steps++;
 if(plan.kind==='form'){
  if(clock>plan.made+4||plan.lead===u&&clock>plan.made+2.6||!alive(plan.lead)){plan.kind='push';callOut(alive(plan.lead)?plan.lead:u,'plan',kids?'Go, go, go!':'Push up! Go!',6)}
  else{
   c.steps--;c.next=clock+.8;u.alarm=clock+1.2;
   if(plan.lead!==u&&D(u.p,plan.lead.p)>4&&!offPost(u,plan.lead.p)){const p=plan.lead.p.clone(),path=route(u.p,p);if(path.length){getMoving(u);u.slot=null;path[path.length-1]=path.at(-1).clone().lerp(path.length>1?path.at(-2):u.p,Math.min(.8,2.2/Math.max(2.3,D(path.at(-1),path.length>1?path.at(-2):u.p))));u.path=path}}
   return
  }
 }
 if(plan.kind==='back'){c.next=c.until;retreat(u,c.source);return}
 if(plan.kind==='hold'){u.alarm=clock+3.4;c.next=clock+3.2;return}
 // Half of them go while the other half watch.
 const second=u.seed%2>1&&plan.lead!==u;
 if(second&&c.wait!==plan){c.wait=plan;c.steps--;c.next=clock+1.7;u.alarm=clock+1.8;callOut(u,'coverMe',kids?'I am watching!':'Go! I have you covered!',3);return}
 // Only so many leave cover for the squad at once. The rest keep their heads down and watch.
 if(units.filter(v=>v!==u&&alive(v)&&v.contact?.advance>clock).length>=boldest()){c.steps--;c.next=clock+1.6;u.alarm=clock+1.8;return}
 c.advance=clock+3.5;
 c.next=clock+(plan.kind==='push'?.5:1.5)+.6*rand();u.alarm=clock+2;
 if(!pressOn(u,c.source,second?-1:1))c.steps+=2
}
function standDown(u,c){
 callOut(u,'clear',kids?'All clear!':'Nobody here. Back to your post.',3);
 u.react=null;u.prone=u.holdBack=false;u.hunker=0;
 c.returning=true;c.plan=null;c.next=clock+.6;u.slot=null;
 if(D(u.p,c.home.p)>.6)u.path=route(u.p,c.home.p.clone())
}
