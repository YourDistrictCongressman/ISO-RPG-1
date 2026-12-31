'use strict';
// Queued orders. With queueing on (V), orders are written down instead of carried out,
// then Enter starts them all together. Orders stay immediate the rest of the time.
//
// A step is one order for one group: {units, kind, p, target, label, run, done}. Every
// soldier works through his own steps in order, and a group starts its next step
// once everyone still in it has finished the last one.
//
// Each soldier's queue remembers where he will be standing when it starts. It can only
// be started within planRadius of that spot, so a nudge, a dodge into cover or a small
// adjustment is fine. Past planLimit the queue is thrown away.
const planRadius=10,planLimit=30,overwatchHold=4;
let planMode=false,plotting=null,acting=null,planned=[],running=[];
const planning=()=>planMode&&!acting&&!tutorial;
const planSteps=u=>planned.filter(s=>s.units.includes(u));
const planUnits=()=>[...new Set(planned.flatMap(s=>s.units))].filter(alive);
// Distance from the spot, or from the walk to it if the soldier was still on the way.
function planDrift(u){
 const s=u.planStart;if(!s)return Infinity;
 if(!s.from)return D(u.p,s.p);
 const x=s.p.x-s.from.x,z=s.p.z-s.from.z,k=clamp(((u.p.x-s.from.x)*x+(u.p.z-s.from.z)*z)/(x*x+z*z||1),0,1);
 return Math.hypot(u.p.x-s.from.x-x*k,u.p.z-s.from.z-z*k)
}
const planReady=u=>planDrift(u)<=planRadius;
// Where the soldier will be after everything queued for him so far.
function planSpot(u,steps=planSteps(u)){
 for(let i=steps.length-1;i>=0;i--)if(steps[i].kind==='move')return steps[i].spots?.get(u)||steps[i].p;
 return u.planStart?.p||u.p
}
// Where the next leg of an order starts from.
function legStart(u,queue){return planning()&&planSteps(u).length?planSpot(u):queue&&u.path.length?u.path.at(-1):u.p}
// The place each unit will take when a queued move is carried out. Only for showing: the
// order itself is worked out when it runs, and steps around anything in the way.
function moveSpots(p,list){
 if(p.coverTank||p.tower)return new Map(list.map(u=>[u,p]));
 if(p.line)return lineUp(list,p.line,false);
 const parts=squadParts(p,null,false,list);
 if(parts)return new Map(parts.flatMap(g=>[...moveSpots(g.p,g.men)]));
 const cover=coverPlan(p,list),squad=wholeSquad(list),march=squad?squadFormation(list,p,false,squad):marchFormation(list,p,false);
 const wide=list.filter(u=>!u.tank&&u.spreadOut),apart=wide.length>1?spreadOffsets(wide):null;
 return new Map(list.map((u,i)=>{
  if(cover[i])return [u,cover[i].p];
  const o=march?.offsets.get(u)||apart?.get(u)||gridOffset(i,list.length),q=p.clone().add(o);
  return [u,groundV(q.x,q.z)]
 }))
}
function standingSpot(u){
 const move=running.filter(s=>s.units.includes(u)&&s.kind==='move').at(-1);
 if(move)return move.p.clone();
 return u.path.length&&u.path!==u.autoPath&&u.path!==u.pursuing&&u.path!==u.aid?.route&&!u.fleeing?u.path.at(-1).clone():null
}
function addStep(units,step){
 for(const u of units)if(!planSteps(u).length){
  const p=standingSpot(u);
  u.planStart={p:p||u.p.clone(),from:p&&u.p.clone()}
 }
 planned.push({units:units.slice(),...step});
 notice=0;sound(620,.03,.07);refresh();planPanel()
}
function dropPlan(list){
 for(const s of planned)s.units=s.units.filter(u=>!list.includes(u));
 planned=planned.filter(s=>s.units.length);
 for(const u of list)u.planStart=null
}
function togglePlan(){
 if(tutorial)return say('Queued orders are available once training is over.');
 plotting=null;planMode=!planMode;
 if(planMode&&grenading)cancelThrow();
 notice=0;refresh();planPanel()
}
// ---- Writing orders down. Each returns true when it has taken the order.
function planOrder(p,target){
 if(!planning())return false;
 const list=chosen();
 if(!list.length){say('Select a rifleman first. F selects the section.');return true}
 if(!target&&!p.coverTank&&!p.tower&&outOfPlay(p)>boundSlack){refuseOrder(p);return true}
 if(target){
  addStep(list,{kind:'attack',label:kids?'Splash':'Attack',p:target.p.clone(),target,
   // Out of sight by the time his turn comes: go and look where it was last seen.
   run(){order(this.p,target.root.visible?target:null,false)},
   done:u=>!alive(target)||u.focus!==target});
  return true
 }
 const goal=p.coverTank||p.tower?p:Object.assign(p.clone(),{top:p.top,line:p.line});
 addStep(list,{kind:'move',label:p.tower?'Climb':'Move',p:goal,spots:moveSpots(goal,list),
  run(){if(goal.coverTank)goal.copy(goal.coverTank.p);order(goal,null,false)},
  done(u){
   if(u.slot?.escort)return D(u.p,u.slot.p)<.9;
   if(u.climb||u.tower&&u.tower.state!=='stay')return false;
   return !u.path.length||u.path!==u.stepPath
  }});
 return true
}
function planForce(list,t){
 if(!planning())return false;
 if(!t){say('Ctrl + right-click cover with AT or a tank, or sandbags with anyone. Only tanks can target bare ground.');return true}
 const spot=t.p.clone();
 addStep(list,{kind:'force',label:'Fire',p:spot,target:t.ground?null:t,
  run(units){forceOrder(units,t)},
  // Bare ground never dies, so one salvo is enough if there is more to do.
  done:u=>u.forced!==t||t.ground&&!t.b&&shots.some(s=>s.u===u&&s.shell),
  leave(u){if(u.forced===t&&t.ground)u.forced=null}});
 return true
}
function planAid(list,v){
 if(!planning())return false;
 const m=list.filter(u=>treatable(u,v)).sort((a,b)=>D(planSpot(a),v.p)-D(planSpot(b),v.p))[0];
 if(m)addStep([m],{kind:'aid',label:v.tank?'Repair':'Heal',p:v.p.clone(),target:v,
  run(){if(treatable(m,v))assignMedic([m],v,false)},
  done:()=>!m.patients?.includes(v)&&m.aid?.patient!==v});
 return true
}
const fragsLeft=u=>(u.frags||0)-planned.filter(s=>s.kind==='throw'&&s.units.includes(u)).length;
function plotter(p){
 const list=chosen().filter(u=>fragsLeft(u)>0),far=u=>Number(D(planSpot(u),p)>throwRange(u));
 return list.sort((a,b)=>far(a)-far(b)||D(planSpot(a),p)-D(planSpot(b),p))[0]
}
// G while queueing marks a target. Nobody draws a grenade until the order is run.
function planThrow(){
 if(!planning())return false;
 if(plotting)plotting=null;
 else if(plotter(focus))plotting={};
 else say(chosen().some(fragLimit)?(kids?'No balloon left to queue.':'No grenade left to queue.'):'Select a rifleman or the Commander.');
 notice=clock+(plotting?0:4);refresh();return true
}
function plotThrow(x,y){
 const p=throwPoint(x,y),u=p&&plotter(p);
 plotting=null;if(!u)return refresh();
 addStep([u],{kind:'throw',label:kids?'Balloon':'Grenade',p:p.clone(),
  run(){
   if(!u.frags)return;
   equipThrow(u);order(this.p.clone(),null,false);
   if(grenading)cancelThrow()
  },
  done:()=>!u.toss})
}
// Abilities. The group in the step stands in for the selection while it runs.
function planAbility(label,units,run,hold=0,busy){
 if(!planning())return false;
 if(units.length)addStep(units,{kind:'ability',label,run,done:(u,t)=>t>=hold&&!busy?.(u)});
 return true
}
// What a toggle will read by the time the queue reaches it.
function plannedState(u,key,now){
 for(const s of planSteps(u).reverse())if(s.sets&&key in s.sets)return s.sets[key];
 return !!now
}
function planToggle(name,key,units,now,run,hold=0){
 if(!planning())return false;
 if(!units.length)return true;
 const on=units.some(u=>!plannedState(u,key,now(u)));
 addStep(units,{kind:'ability',label:name+(on?'':' off'),sets:key==='watch'?{watch:on,prone:false}:{[key]:on},
  run(list){acting=list.filter(u=>!!now(u)!==on);if(acting.length)run()},
  done:(u,t)=>t>=(on?hold:0)});
 return true
}
// ---- Running them.
function runPlan(only=null){
 if(paused||ended)return;
 const wanted=planUnits().filter(u=>!only||only.includes(u));
 if(!wanted.length)return say(planMode?'Nothing queued yet. Right-click to add an order.':'Nothing queued. Press V to queue orders.');
 const go=wanted.filter(planReady),far=wanted.length-go.length;
 if(!go.length)return say(farText(far));
 for(const u of go)cancelRun(u);
 const steps=[];
 for(const s of planned){
  const units=s.units.filter(u=>go.includes(u));
  if(units.length)steps.push({...s,units,state:null})
 }
 dropPlan(go);running.push(...steps);
 if(!only||!planned.length)planMode=false;
 plotting=null;report('click');queueTick();refresh();planPanel();
 say(far?farText(far):'Go!')
}
const farText=n=>(n===1?'1 unit is':n+' units are')+' too far from where the orders were queued. Move back to the ring or clear them.';
// A fresh order, an automatic retreat or death takes a soldier out of a running queue.
function cancelRun(u){
 for(const s of running)s.units=s.units.filter(v=>v!==u)
}
function interruptRun(u){if(!acting&&running.length)cancelRun(u)}
function queueTick(){
 if(planned.length){
  for(const s of planned){
   s.units=s.units.filter(alive);
   // Follow a target only while the squad can see it.
   if(s.target&&(s.target.root?.visible||s.target.snake)&&s.target.p)s.p.copy(s.target.p)
  }
  planned=planned.filter(s=>s.units.length);
  const lost=[];
  for(const u of planUnits()){
   if(u.planStart.from&&D(u.p,u.planStart.p)<1.5)u.planStart.from=null;
   if(planDrift(u)>planLimit)lost.push(u)
  }
  if(lost.length){dropPlan(lost);say('Queued orders dropped. '+(lost.length===1?'1 unit is':lost.length+' units are')+' a long way from where they were set.')}
 }
 if(planned.length)planPanel();
 if(!running.length)return;
 for(const s of running){
  s.units=s.units.filter(u=>alive(u)&&!u.fleeing);
  if(s.target&&s.target.root?.visible&&s.target.p)s.p.copy(s.target.p)
 }
 const held=new Set();
 for(const s of running){
  if(s.units.length&&!s.units.some(u=>held.has(u))){
   if(!s.state&&!s.units.some(u=>u.climb||u.toss||u.building)&&!(s.kind==='throw'&&thrower)){
    s.state={at:clock,left:new Set(s.units),track:new Map()};
    acting=s.units;
    try{s.run(s.units)}finally{acting=null}
    for(const u of s.units){u.stepPath=u.path;s.state.track.set(u,{p:u.p.clone(),at:clock,hp:s.target?.hp,towered:!!u.tower})}
    refresh()
   }else if(s.state)for(const u of s.state.left){
    if(!s.units.includes(u)){s.state.left.delete(u);continue}
    const t=s.state.track.get(u);
    // Climbing down hands the soldier a new route to the same place.
    if(t.towered&&!u.tower){t.towered=false;u.stepPath=u.path}
    if(D(t.p,u.p)>.25||s.target?.hp!==t.hp||u.climb||u.tower&&u.tower.state!=='stay'){t.p.copy(u.p);t.at=clock;t.hp=s.target?.hp}
    // Nobody waits forever on a blocked path or a target that cannot be hit.
    if(s.done(u,clock-s.state.at)||clock-t.at>(s.kind==='move'?5:12)&&s.kind!=='aid'){
     s.state.left.delete(u);
     if(running.some(o=>o!==s&&!o.state&&o.units.includes(u)))s.leave?.(u)
    }
   }
  }
  if(!s.state||s.state.left.size)for(const u of s.units)held.add(u)
 }
 running=running.filter(s=>s.units.length&&(!s.state||s.state.left.size));
 planPanel()
}
function undoPlan(){
 const list=chosen(),i=planned.findLastIndex(s=>!list.length||s.units.some(u=>list.includes(u)));
 if(i<0)return;
 const [s]=planned.splice(i,1);
 for(const u of s.units)if(!planSteps(u).length)u.planStart=null;
 sound(330,.03,.07);refresh();planPanel()
}
function clearPlan(){dropPlan(planUnits());plotting=null;sound(250,.03,.09);refresh();planPanel()}
// True when the key belonged to the queue.
function planKey(e,k){
 if(k==='v'){togglePlan();return true}
 if(k==='enter'){e.preventDefault();runPlan(e.shiftKey?chosen():null);return true}
 if(k==='backspace'&&planned.length){e.preventDefault();undoPlan();return true}
 return false
}
// Escape puts away the marker, then leaves queueing with the orders kept.
function planEscape(){
 if(plotting){plotting=null;refresh();return true}
 if(planMode){togglePlan();return true}
 return false
}
// ---- What the player sees.
function planPanel(){
 const units=planUnits(),far=units.filter(u=>!planReady(u)).length,mine=chosen().filter(u=>units.includes(u)).length;
 const put=(id,key,value)=>{const el=$(id);if(key==='textContent'&&window.touchLabel)value=touchLabel(value);if(el[key]!==value)el[key]=value};
 put('plan','hidden',tutorial||ambush&&!phase);
 put('planMode','className',planMode?'active':'');
 put('planMode','textContent',planMode?'V  Queueing':'V  Queue orders');
 put('planRun','hidden',!units.length);put('planEdit','hidden',!units.length);
 put('planRun','textContent','Enter  Execute '+planned.length);
 put('planRun','disabled',units.length>0&&far===units.length);
 put('planSome','hidden',!mine||mine===units.length);
 put('planNote','hidden',!units.length&&!running.length&&!planMode);
 put('planNote','className',far?'far':'');
 put('planNote','textContent',far?far+' of '+units.length+' too far from the start':
  units.length?units.length+(units.length===1?' unit':' units')+' ready':
  running.length?'Carrying out '+running.length+(running.length===1?' order':' orders'):'Right-click to add orders')
}
function bindPlan(){
 for(const [id,fn] of [['planMode',togglePlan],['planRun',()=>runPlan()],['planSome',()=>runPlan(chosen())],['planUndo',undoPlan],['planClear',clearPlan]])$(id).onclick=()=>fn()
}
function groundRing(p,r,color,dash){
 ctx.beginPath();
 for(let i=0;i<=56;i++){const a=i*Math.PI/28,xy=at(groundV(p.x+r*Math.cos(a),p.z+r*Math.sin(a)),.05);if(i)ctx.lineTo(...xy);else ctx.moveTo(...xy)}
 ctx.setLineDash([]);ctx.lineWidth=4;ctx.strokeStyle='#10201dbb';ctx.stroke();
 ctx.setLineDash(dash?[9,7]:[]);ctx.lineWidth=2;ctx.strokeStyle=color;ctx.stroke();ctx.setLineDash([])
}
function planOverlay(){
 if(!planned.length&&!running.length&&!plotting)return;
 const mint='#7fe6d4',amber='#ffb23b',fire='#ff8a63';
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.textAlign='center';
 const spots=new Map(),turns=new Map(),pins=[];
 const middle=(units,where)=>units.reduce((a,u)=>a.add(where(u)),V(0,0)).divideScalar(units.length);
 for(const s of [...running,...planned]){
  if(!s.units.length)continue;
  const waiting=!running.includes(s),live=!!s.state;
  const home=u=>spots.get(u)||(waiting?u.planStart.p:u.p),from=middle(s.units,home),p=s.p||from;
  const n=waiting?1+Math.max(...s.units.map(u=>turns.get(u)||0)):0,off=waiting&&!s.units.some(planReady);
  const color=off?'#b3a48c':s.kind==='attack'||s.kind==='force'||s.kind==='throw'?fire:mint;
  if(waiting)for(const u of s.units)turns.set(u,n);
  // Everyone gets a line of their own, to the place they will stand.
  const legs=s.p?s.units.map(u=>[home(u),s.spots?.get(u)||p]):[];
  if(s.kind==='move')s.units.forEach((u,i)=>spots.set(u,legs[i][1]));
  if(live)continue;
  ctx.beginPath();
  for(const [a,b] of legs)if(D(a,b)>.4){ctx.moveTo(...at(a,.05));ctx.lineTo(...at(b,.05))}
  ctx.setLineDash([]);ctx.lineWidth=5;ctx.strokeStyle='#10201dbb';ctx.stroke();
  ctx.setLineDash([4,9]);ctx.lineWidth=2.5;ctx.strokeStyle=color;ctx.stroke();ctx.setLineDash([]);
  if(s.kind==='move')s.units.forEach((u,i)=>spotMark(legs[i][1],u.tank));
  pins.push([p,n,s.label,color])
 }
 // Steps that share a spot stack upward instead of covering each other.
 const taken=[];
 for(const [p,n,label,color] of pins){
  let [x,y]=at(p,.05);ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,4,0,7);ctx.fill();
  const text=(n?n+'  ':'')+label;ctx.font='bold 12px Segoe UI';
  const w=(ctx.measureText(text).width||60)+16;y-=20;
  while(taken.some(([a,b,c])=>Math.abs(a-x)<(c+w)/2&&Math.abs(b-y)<20))y-=21;
  taken.push([x,y,w]);chip(x-w/2,y-10,w,20,'#10201dee',4);
  ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.strokeRect(x-w/2,y-10,w,20);ctx.fillStyle=color;ctx.fillText(text,x,y+4)
 }
 // Show the limit to anyone who is getting close to it.
 const rings=[];
 for(const u of planUnits()){
  const d=planDrift(u);if(d<planRadius*.6)continue;
  const s=u.planStart.p,far=d>planRadius;
  if(!rings.some(r=>D(r,s)<2)){rings.push(s);groundRing(s,planRadius,far?amber:mint,true)}
  if(far){ctx.beginPath();ctx.moveTo(...at(u.p,.05));ctx.lineTo(...at(s,.05));ctx.setLineDash([3,8]);ctx.lineWidth=2;ctx.strokeStyle=amber;ctx.stroke();ctx.setLineDash([])}
 }
 if(plotting&&pointer){
  const p=throwPoint(pointer.x,pointer.y),u=p&&plotter(p);
  if(u){
   const from=planSpot(u),far=D(from,p)>throwRange(u),color=far?amber:kids?'#9bffff':'#ffe889';
   rangeRings([{p:from,r:throwRange(u)}]);groundRing(p,outer,color);groundRing(p,inner,color);
   const [x,y]=at(p,.05),text=far?'Will move to throw':'Click to queue';
   ctx.font='bold 13px Segoe UI';const w=(ctx.measureText(text).width||90)+16;
   chip(x-w/2,y-42,w,22,'#171c1bee');ctx.fillStyle=color;ctx.fillText(text,x,y-26)
  }
 }
 ctx.restore()
}
