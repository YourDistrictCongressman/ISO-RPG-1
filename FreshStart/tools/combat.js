function check(){
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 // These lanes were laid out for the old start: put the first soldier back there and lift out the parked Humvee
 const parked=blocks.find(b=>b.x===-7.6&&b.z===14.7);
 if(parked){blocks.splice(blocks.indexOf(parked),1);for(const list of cells.values())if(list.includes(parked))list.splice(list.indexOf(parked),1);units[0].p.copy(V(-15,17));[[-10,4],[-8.5,3.6],[-7,4]].forEach(([x,z],i)=>units[i+1].p.copy(V(x,z)));for(const v of units)if(v.role==='medic'&&!v.enemy)v.p.copy(V(-11.4,3.5))}
 const u=units[0],e=units[4],w=units[5];
 for(const v of units)v.absorbed=null; // Nobody is busy with a map or a radio in these lanes.
 const tick=n=>{while(n--)update(1/30)};
 if(process.argv.includes('--frag-retreat')){
  phase=1;
  const target=V(-10,17);
  for(const mode of ['aim','windup','cancel','heal','override','fatal']){
   u.frags=2;const count=u.frags;
   takeControl(u);u.path=[];u.p.copy(V(-15,17));u.hp=100;select([u]);
   toggleThrow();tick(26);
   if(mode==='windup')order(target,null,false);
   damage(u,85,target);
   assert(u.hp===15&&!u.fleeing&&u.toss&&!u.toss.cancel,'protected '+mode);
   if(mode==='fatal'){damage(u,20,target);assert(!u.toss&&!u.fleeing&&u.frags<=count,'death');break}
   if(mode==='aim'){
    tick(100);assert(grenading&&u.toss.m.visible&&u.selected&&!u.fleeing,'hold aim');
    order(target,null,false)
   }else if(mode!=='windup'){
    cancelThrow();
    if(mode==='heal')u.hp=45;
    if(mode==='override')order(V(-15,14),null,false)
   }
   for(let i=0;i<90&&u.toss;i++)tick(1);
   const spent=mode==='aim'||mode==='windup';
   assert(!u.toss&&u.frags===count-Number(spent),'inventory '+mode);
   assert(!!u.fleeing===(spent||mode==='cancel'),'retreat '+mode);
   tick(30)
  }
  console.log('Throw, cancel, heal, manual override and death passed');return
 }
 if(process.argv.includes('--noise')){
  oldReach=true; // At today's ranges the two would see the shooter from here.
  phase=1;for(const v of units)if(v!==u&&v!==e&&v!==w)v.lost=true;
  u.p.copy(V(0,19));e.p.copy(V(0,-1));w.p.copy(V(1,-1));w.watch=true;
  hearNoise(u.p,19,u);assert(!e.investigate,'outside earshot');
  hearNoise(u.p,20.5,u);assert(e.investigate?.noise&&e.line&&!w.investigate,'sound and sentry');
  const spot=e.investigate.p.clone();u.p.x=-8;
  clock+=.6;investigate(e);assert(e.path.length&&D(e.investigate.p,spot)===0,'investigate last sound');
  e.aware=u;investigate(e);assert(!e.investigate&&!e.path.length,'engage on contact');
  e.aware=null;clock+=11;hearNoise(V(0,17),19);assert(e.investigate?.noise,'blast');
  console.log('Earshot, callout, sentry, position memory and contact passed');return
 }
 if(process.argv.includes('--wreck')){
  oldReach=true; // This lane is measured for the original ranges.
  phase=1;clearFog=false;
  const victim=units[7],guard=units[6];
  for(const v of units)if(![u,victim,guard].includes(v))v.lost=true;
  const scout=units[1];scout.lost=false;scout.p.copy(V(9,-23));scout.watch=true;
  u.p.copy(V(-5,-10));select([u]);toggleThrow();order(V(-1.85,-23),null,false);
  assert(u.toss?.approach,'approaching');
  for(let i=0;i<240&&victim.hp>0;i++)tick(1);
  assert(victim.hp<=0&&guard.hp>0&&(guard.contact||guard.warned),'survivor reacts');
  tick(36);assert(!u.toss&&!grenading&&D(guard.p,V(-4,-23))>1,'scatter and release');
  assert(guard.root.visible&&!canSee(u,guard.p,guard)&&canSee(scout,guard.p,guard),'only scout sees guard beyond wreck');
  order(guard.p,guard,false);
  assert(u.path.length,'find firing position');
  const ammo=u.ammo;
  for(let i=0;i<210&&u.ammo===ammo;i++)tick(1);
  assert(u.ammo<ammo,'fires around wreck');
  console.log('Wreck approach and attack passed');return
 }
 if(process.argv.includes('--approach')){
  phase=1;const g=V(0,17);
  select([u]);toggleThrow();order(g,null,false);tick(30);
  assert(u.moving&&u.toss.approach,'walking to throw');
  order(V(-14,19),null,false);tick(40);assert(!u.toss&&u.frags===2,'interrupt');
  toggleThrow();order(g,null,false);
  for(let i=0;i<220&&!shots.some(s=>s.bomb);i++)tick(1);
  const bomb=shots.find(s=>s.bomb);
  assert(bomb&&D(bomb.origin,g)<=8.75&&D(bomb.origin,g)>8&&u.frags===1,'first valid arc');
  console.log('Distant throw passed');return
 }
 if(process.argv.includes('--remains')){
  const old=Math.random;Math.random=()=>.2;
  e.p.copy(V(0,17));damage(e,200);fall(e,3);Math.random=old;
  assert(pickups.length===1,'single drop');
  u.frags=1;u.p.copy(pickups[0].p);collectFrags([u]);assert(!pickups.length&&u.frags===2,'collect');
  u.p.copy(V(-15,17));const at=worldPos(e.bones.pelvis);
  detonate(at);detonate(at,u);
  assert(e.shattered&&effects.filter(p=>p.region==='helmet').length===1&&effects.filter(p=>p.region==='body').length===1,'one set of pieces');
  const cut=effects.find(p=>p.region==='head').m.getObjectByName('Crew cut');
  assert(cut&&cut.geometry.attributes.position.array.every(Number.isFinite),'detached head retains haircut');
  console.log('Pickup and repeat blast passed');return
 }
 if(process.argv.includes('--push')){
  select([u]);order(V(-7,17),null,false);
  const target=V(-6,17);
  toggleThrow();assert(!previewThrow(u,target).valid,'initial range');
  tick(29);
  assert(u.moving&&u.toss.m.visible&&D(u.p,u.circle.position)<.001,'moving draw');
  const arc=previewThrow(u,target),origin=u.p.clone();
  assert(arc.valid&&u.path.length,'range moved');
  order(target,null,false);
  for(let i=0;i<40&&!shots.length;i++)tick(1);
  const bomb=shots.find(s=>s.bomb);
  assert(bomb&&D(origin,u.p)<.001&&arc.position(0).distanceTo(bomb.arc.position(0))<.015,'throw from preview');
  tick(30);assert(D(origin,u.p)>.4&&!thrower,'resume');
  toggleThrow();cancelThrow();tick(12);assert(!thrower&&u.moving,'keep moving on cancel');
  console.log('Grenade push passed',kids);return
 }
 const goal=V(-10,17);
 toggleThrow();tick(32);
 assert(u.toss.m.visible&&u.toss.f===279&&u.carbine.parent===u.bones['hand.L'],'ready');
 order(V(-5,17),null,false);
 assert(u.toss.approach&&u.path.length&&!u.toss.goal,'move first');
 cancelThrow();tick(20);
 assert(!thrower&&u.frags===2&&u.carbine.parent===u.bones['hand.R'],'cancel');
 toggleThrow();tick(28);
 const arc=previewThrow(u,goal);
 assert(arc.valid,'preview');
 order(goal,null,false);
 for(let i=0;i<30&&!shots.length;i++)tick(1);
 const bomb=shots.find(s=>s.bomb);
 assert(bomb&&u.frags===1,'launch');
 assert(arc.position(0).distanceTo(bomb.arc.position(0))<.015,'release position');
 assert(bomb.arc.position(1).distanceTo(goal)<.001,'impact position');
 tick(Math.ceil(bomb.arc.time*30));
 assert(kids?effects.some(v=>v.water===2):['flame','soot','dust'].every(kind=>effects.some(v=>v.billow&&v.kind===kind))&&effects.some(v=>v.bits),'explosion');
 assert(blastDamage(0)===130&&blastDamage(inner)===130&&blastDamage(2.3)<100&&!blastDamage(outer),'falloff');
 tick(21);assert(!thrower&&u.carbine.parent===u.bones['hand.R'],'recover');
 phase=1;u.p.copy(V(0,20));
 e.p.copy(V(0,-6));w.p.copy(V(0,-13));
 // A witness hears about it a moment later and answers in his own way.
 damage(e,10,u.p);assert(w.warned,'witness');tick(33);
 assert(w.react||w.investigate||w.slot||w.path.length||w.fleeing,'witness reacts');
 // Nobody sees it through the station.
 for(const v of [e,w])Object.assign(v,{warned:null,react:null,investigate:null,contact:null,slot:null,path:[],aware:null,fleeing:false,holdBack:false,prone:false,hunker:0});
 w.p.copy(V(-14,-14));e.p.copy(V(-14,-5));
 damage(e,5,u.p);assert(!w.warned&&!w.investigate,'occluded');
 u.p.copy(V(-10,5.6));u.watch=true;
 damage(u,80,V(-10,2));assert(!u.fleeing,'20 percent');
 damage(u,1,V(-10,2));assert(u.fleeing&&!u.watch&&u.path.at(-1).z>5.6,'fall back');
 e.p.copy(V(-10,7.75));e.root.rotation.y=0;
 damage(e,200);
 for(let i=0;i<70;i++){
  tick(1);
  e.root.updateMatrixWorld(true);
  e.model.traverse(m=>{
   if(!m.isSkinnedMesh)return;
   m.skeleton.update();
   const q=V(0,0);
   for(let j=0;j<m.geometry.attributes.position.count;j+=5){
    m.boneTransform(j,q).applyMatrix4(m.matrixWorld);
    if(q.y<.94)assert(q.z>=7.235,'wall collision')
   }
  })
 }
 console.log('Throw, blast, witness, retreat and wall checks passed')
}