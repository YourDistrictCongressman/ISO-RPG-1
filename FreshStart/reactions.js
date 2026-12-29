// How a soldier answers being shot at. A man who can shoot back does. One who is
// outranged picks between cover, the ground, falling back and rushing the shooter,
// and warns whoever is close by.
function answers(u,p){return D(u.p,p)<unitRange(u)&&clear(sight(u),p,0,true)}
function outside(u){return u.enemy&&alive(u)&&!u.tank&&!u.actor&&!u.absorbed&&!u.climb&&!u.dummy&&!practice&&!(ambush&&!phase)}
function shelter(u,source,radius){
 const list=[];
 for(const s of slots){
  if(s.b.destroyed||D(s.p,u.p)>radius||D(s.p,source)<5||!vacant(u,s)||!protection(s,source))continue;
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
function react(u,source,direct){
 if(u.calling)return;
 if(!outside(u)||u.fleeing||u.toss||u.reactAt>clock)return;
 const away=D(u.p,source),aid=units.filter(v=>v!==u&&v.enemy&&alive(v)&&!v.tank&&!v.actor&&D(v.p,u.p)<14).length;
 u.reactAt=clock+(direct?1.1:2.2);
 u.threat={p:source.clone(),expires:clock+2.5};
 u.alarm=clock+2.2;
 if(answers(u,source))return;
 if(u.investigate?.charge&&u.hp>.35*(u.max||100))return;
 // An escort or a man on a set route picks it up again afterwards.
 const goal=u.path.length&&!u.investigate&&!u.react?u.path.at(-1).clone():u.react?.goal;
 const fixed=u.watch||u.post,hurt=u.hp<.45*(u.max||100),luck=rand();
 u.rattled=(u.rattled||0)+1;
 // A manned gun stays put until it has been hit twice.
 if(fixed&&(u.role==='gunner'||u.tower)&&u.rattled<2||u.tower){duck(u,source,2.2+luck*1.6);callOut(u,'duck',kids?'Duck!':'Get down!',5);return}
 if(hurt&&luck<.45){callOut(u,'back',kids?'Time out!':'Falling back!',5);retreat(u,source);return}
 if(!hurt&&u.role!=='gunner'&&away<24&&luck<(aid>1?.4:.16)*(creek?.45:1)&&chargers(u.p)<3&&charge(u,source))return;
 const cover=luck<.88&&shelter(u,source,direct?10:7);
 if(cover){
  u.watch=u.post=u.holdBack=false;u.prone=false;u.hunker=0;u.investigate=null;
  u.slot=cover.s;u.path=cover.path;u.react={kind:'cover',source:source.clone(),until:clock+7,goal};
  callOut(u,'cover',away>17?kids?'Long-range squirter!':'Sniper! Find cover!':kids?'Find cover!':'Taking fire!',5);return
 }
 if(luck<.72||fixed&&u.rattled<2){
  u.path=[];duck(u,source,2.4+luck*2);u.react.goal=goal;
  callOut(u,'duck',kids?'Duck!':'Get down!',5);return
 }
 callOut(u,'back',kids?'Time out!':'Falling back!',5);retreat(u,source)
}
// Everyone near the man who was hit hears about it a moment later.
function warnNearby(u,source){
 if(!phase||practice)return;
 startleNear(u.p,8);
 for(const v of units){
  if(v===u||!outside(v)||v.aware||v.react||v.fleeing||v.investigate?.charge||v.reactAt>clock||D(v.p,u.p)>13)continue;
  if(D(v.p,u.p)>6&&!clear(sight(v),sight(u),.01,true))continue;
  if(v.role==='gunner'&&(v.watch||v.post)&&!answers(v,source)){v.alarm=clock+3;continue}
  v.warned={at:clock+.25+.09*(v.seed%7),source:source.clone()}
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
function reactTick(u,t){
 if(u.warned&&clock>=u.warned.at){const w=u.warned;u.warned=null;if(!u.aware)react(u,w.source,false)}
 const r=u.react;
 if(!r){if(u.prone&&u.enemy&&!u.watch)u.prone=false;return}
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
 if(r.goal){u.slot=null;u.path=route(u.p,r.goal);return}
 if(!answers(u,r.source)&&u.hp>.45*(u.max||100)&&u.role!=='gunner'&&rand()<(creek?.2:.45)&&chargers(u.p)<3)charge(u,r.source,.1)
}
