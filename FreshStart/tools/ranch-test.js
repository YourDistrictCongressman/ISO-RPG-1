function check(){
 const assert=(v,msg)=>{if(!v)throw Error(msg)};
 const east=process.argv.includes('--east'),debug=process.argv.includes('--verbose');
 const lane=process.argv.includes('--lane'),bus=scene.getObjectByName('County bus');
 if(process.argv.includes('--stance')){
  for(const npc of [ranchHand(0,0,0xebe4d4),ranchHand(0,0,0,0x644436),ranchHand(0,0,0,0x897566),ranchHand(0,0,0,0x574438),courierPilot(0,0),ranchHand(0,0,0x374459,0x302523,'dock')]){
   const body=npc.root.getObjectByName('Civilian');
   if(body){
    const {position,skinWeight,skinIndex}=body.geometry.attributes;
    const elbows=new Set();
    for(let i=0;i<position.count;i++){
     assert(Number.isFinite(position.getX(i)+position.getY(i)+position.getZ(i)),'invalid civilian vertex');
     if(skinWeight.getY(i)>.1&&skinWeight.getX(i)>.1)elbows.add(skinIndex.getY(i))
    }
    assert(elbows.has(4)&&elbows.has(10),'both elbows have blended rings')
   }
   for(let j=0;j<36;j++){
    npc.pose(j/30,j>=3,j===1?'fear':'safe');npc.root.updateMatrixWorld(true);
    // Soles sit a fixed distance below the ankle joint while a foot is flat.
    const heights=npc.legs.map(({ankle})=>ankle.getWorldPosition(new T.Vector3()).y-npc.J.ankle);
    assert(Math.min(...heights)>-.03&&Math.min(...heights)<.12,'feet off ground '+heights);
    if(j<3)assert(Math.max(...heights)<.035,'unbalanced stance '+heights)
   }
   for(let j=0;j<12;j++)npc.pose(1.2+j/30,false,'seat');
   assert(npc.legs.every(l=>Math.abs(l.thigh.rotation.x+l.knee.rotation.x+l.ankle.rotation.x)<.01),'seated feet')
  }
  return
 }
 let obstacle;
 const tick=steps=>{
  while(steps--&&!ended){
   if(lane&&!obstacle&&operation.goal().includes('20/21 s')){
    obstacle=fieldUnit('rifle',0,14);obstacle.watch=true
   }
   update(1/30);
   if(obstacle&&bus.position.z>6)assert(Math.abs(obstacle.p.x)>2.1,'road clear before departure');
   if(debug&&Math.floor(clock*30)%90===0)console.log(clock.toFixed(1),operation.goal(),team().map(u=>u.role+':'+u.hp+'@'+u.p.x.toFixed()+','+u.p.z.toFixed()).join(' '),'vs',units.filter(u=>u.enemy&&alive(u)).map(u=>u.hp+'@'+u.p.x.toFixed()+','+u.p.z.toFixed()).join(' '))
  }
 };
 const march=(x,z,seconds)=>{select(team());order(V(x,z),null,false);tick(30*seconds)};
 // Stop for the medic and the cigar between fights, as a player would.
 const mend=()=>{
  if(ridge.hero.hp<130){select([ridge.hero]);useCigar()}
  for(let i=0;i<12&&!ended&&team().some(u=>u.role==='medic')&&team().some(u=>u.hp<.75*u.max);i++)tick(60)
 };
 const points=()=>operation.markers().filter(m=>/Barn|Windpump/i.test(m[2]));
 assert(team().length===6&&points().length===2,'deployment');
 if(process.argv.includes('--alert')){
  const [guard,ally,far]=units.filter(v=>v.enemy),mg=units.find(v=>v.enemy&&v.role==='gunner');
  guard.watch=true;guard.p.copy(V(25,28));ally.p.copy(V(27,29));far.p.copy(V(39,28));mg.p.copy(V(22,28));
  ridge.hero.p.copy(V(25,40));
  damage(guard,15,ridge.hero.p,false,false,guard.p.clone().addScaledVector(Y,1.3));
  tick(36);const stirred=u=>u.react||u.slot||u.hunker>clock||u.aware||u.investigate||u.path.length||u.prone||u.fleeing;
  assert(stirred(guard)&&stirred(ally)&&!far.investigate&&!mg.investigate,'local alert and fixed gun');
  let engaged=0;for(let i=0;i<20&&!engaged;i++){tick(30);engaged=[guard,ally].some(u=>u.aware===ridge.hero||D(u.p,V(25,28))>2)}
  assert(engaged,'nobody stands still under fire');
  return
 }
 if(process.argv.includes('--retreat')){
  const h=ridge.hero;
  h.p.copy(V(35,29));
  retreat(h,V(35,24));tick(120);
  assert(!h.path.length&&!h.slot&&h.kneel>.95&&Math.abs(wrap(h.root.rotation.y-Math.PI+.59))<.1,'faces threat and crouches');
  select([h]);order(V(40,35),null,false);tick(20);
  assert(!h.holdBack&&!h.kneel,'new order releases crouch');return
 }
 if(process.argv.includes('--gate')){
  const clearGate=()=>clear(V(-9,12),V(-13,12));
  for(const u of units)if(u.enemy)damage(u,9999);
  // The nearest soldier has to walk over and work the latch.
  const hand=team().find(u=>!u.tank);hand.p.copy(V(-4,14));hand.path=[];
  assert(!clearGate(),'closed gate');operation.toggleGate();tick(15);assert(!clearGate()&&hand.path.length,'gate waits for a soldier');
  tick(240);assert(clearGate(),'open gate');assert(D(hand.p,V(-10.85,10.4))<1.3,'soldier at the latch');
  operation.toggleGate();tick(90);assert(!clearGate(),'closed again');
  // Another order on the way calls it off.
  hand.p.copy(V(-4,14));operation.toggleGate();tick(10);select([hand]);order(V(2,16));tick(200);assert(!clearGate(),'gate opened by nobody');
  const cow=operation.civilians.find(w=>w.livestock);
  detonate(cow.p.clone());tick(30);assert(!cow.hp&&!ended&&cow.torn&&!cow.root.visible&&effects.some(e=>e.region==='head'),'livestock casualty');return
 }
 // The real bus hold with the barn freed first, so the second group comes from the west.
 if(process.argv.includes('--rustlers')){
  const [,x=-4,z=6]=(process.argv.find(v=>v.startsWith('at='))||'').slice(3).split(',').length>1?[0,...process.argv.find(v=>v.startsWith('at=')).slice(3).split(',').map(Number)]:[];
  const purge=()=>{for(let i=units.length;i--;)if(units[i].enemy){scene.remove(units[i].root,units[i].circle);units.splice(i,1)}},go=(x,z)=>{team().forEach((u,i)=>{takeControl(u);u.slot=null;u.path=[];u.p.copy(V(x+(i%3-1)*.8,z+Math.floor(i/3)*.8))});select(team());order(V(x,z),null,false)};
  purge();go(-26,-9);tick(60);go(31,-7);tick(60);go(6.35,-30.5);for(let i=0;i<20;i++){tick(30);purge()}
  go(2.9,4.8);for(let i=0;i<9;i++){tick(30);purge()}
  go(x,z);let cows=operation.civilians.filter(w=>w.livestock),hit=0,near=99;const from=clock;
  for(let i=0;i<2400&&!ended;i++){tick(1);if(!hit&&cows.some(c=>c.hp<c.max))hit=clock-from;for(const u of units)if(u.enemy&&alive(u)&&u.p.x<-6)for(const c of cows)near=Math.min(near,D(u.p,c.p))}
  console.log('at',x,z,'result',operation.result,'first cow hit',hit.toFixed(1),'closest',near.toFixed(1),'cows',cows.map(c=>Math.round(c.hp)).join('/'),'squad',team().map(u=>u.hp).join('/'));
  assert(operation.result==='Copper Ranch evacuated','held the bus');if(x===-4&&z===6)assert(kids?!hit:hit,'cattle '+hit);
  return
 }
 // The western patrol passes the cattle on its way to the bus and finds nobody to shoot at.
 if(process.argv.includes('--cattle')){
  const cows=operation.civilians.filter(w=>w.livestock),remove=()=>{for(let i=units.length;i--;)if(units[i].enemy){scene.remove(units[i].root,units[i].circle);units.splice(i,1)}};
  const send=(contact)=>{remove();return [-2,1].map(z=>{const u=fieldUnit('rifle',-42,z-3,true,Math.PI/2);if(contact)u.sawFoe=clock;patrolUnit(u,[[-24,-4],[-10,z],[-3,4]],false);return u})};
  const away=()=>team().forEach((u,i)=>{takeControl(u);u.path=[];u.p.copy(V(38+i*1.2,36))}),heal=()=>cows.forEach(c=>{c.hp=c.max});
  tick(5);away();send(false);tick(900);assert(cows.every(c=>c.hp===c.max),'no contact, no grudge');
  away();heal();let foes=send(true),start=0,at=clock,end=0;
  for(let i=0;i<3000&&!end;i++){tick(1);if(!start&&cows.some(c=>c.hp<c.max))start=clock;if(cows.some(c=>!c.hp))end=clock}
  console.log('first hit after',(start-at).toFixed(1),'s, first cow down',(end-start).toFixed(1),'s later, foes at',foes.map(u=>u.p.x.toFixed(0)+','+u.p.z.toFixed(0)).join(' '));
  assert(start&&end-start>9,'time to react');
  // Somebody shows up: they turn on him at once and leave the cow.
  heal();foes=send(true);let cow;for(let i=0;i<1500&&!cow;i++){tick(1);cow=foes.map(u=>u.forced).find(Boolean)}
  assert(cow,'aims at a cow');tick(20);const h=ridge.hero;h.hp=h.max=9999;for(let a=0;a<6.3;a+=.2){h.p.copy(groundV(foes[0].p.x+7*Math.sin(a),foes[0].p.z+7*Math.cos(a)));if(!hit(h.p.x,h.p.z,.3)&&foes.every(u=>canSee(u,sight(h),h)))break}h.path=[];h.holdFire=true;tick(15);
  const left=cow.hp;assert(foes.every(u=>!u.forced),'drops the cow');tick(90);assert(cow.hp>left-60&&foes.some(u=>u.aware===h||u.react||h.hp<h.max),'turns on the soldier');
  return
 }
 if(process.argv.includes('--stores')){
  const h=ridge.hero;
  assert(scene.getObjectByName('Bus driver')?.parent?.position.z===6,'driver');
  assert(!blocks.some(b=>operation.inField(b.x,b.z)),'unobstructed crops');
  for(const u of units)if(u.enemy)u.cd=10;
  h.p.copy(V(20,8));h.frags=0;h.hp-=40;
  for(let i=0;i<120&&!(h.openCase?.g.userData.lid.rotation.x<0);i++)tick(1);
  const g=h.openCase.g;
  assert(g.userData.lid.rotation.x<0&&!h.frags&&g.parent,'open before collecting');
  tick(24);
  assert(g.parent&&!g.userData.contents.visible&&h.frags===fragLimit(h)&&h.hp===h.max-5&&operation.objectives().optional[0][1],'stores used '+[!!g.parent,h.frags,h.hp,h.max,h.openCase?.t,operation.objectives().optional[0][1]]);
  h.frags=0;tick(10);assert(!h.frags,'single use');return
 }
 if(process.argv.includes('--fog')){
  const h=ridge.hero,roof=scene.getObjectByName('Barn roof'),bird=scene.getObjectByName('Willow ptarmigan');
  const pattern=scene.getObjectByName('Crop circle'),wheat=scene.getObjectByName('Unflattened wheat');
  assert(!pattern.visible&&wheat.visible&&!bird.visible&&roof.children[0].material.opacity===1,'concealed at launch');
  clearFog=true;syncEnemyVisibility();
  assert(pattern.visible&&!wheat.visible&&bird.visible&&eggStatus().includes('0/2'),'debug reveals without credit');
  clearFog=false;syncEnemyVisibility();
  h.p.copy(V(-26,-5));tick(10);
  assert(roof.children[0].material.opacity<.14&&operation.civilians.every(w=>!w.path),'visible villagers open roof before rescue');
  h.p.copy(V(-26,-18));tick(45);
  assert(roof.children[0].material.opacity>.98,'back wall hides villagers');
  let calls=0;
  global.Audio=class{constructor(src){if(src==='audio/Arrival.wav')calls++}async play(){}};
  h.p.copy(V(32,-11));tick(1);
  assert(!calls&&!pattern.visible,'not from the windpump');
  // Standing wheat hides it until someone is close.
  h.p.copy(V(46,-18.6));tick(1);assert(!calls&&!pattern.visible,'not from the edge of the field');
  h.p.copy(V(48,-25));tick(1);
  assert(calls===1&&eggStatus().includes('1/2'),'sound and credit at first sight');
  assert(pattern.visible&&!wheat.visible,'one look reveals the entire circle');
  h.p.copy(V(46,-28));tick(1);
  assert(pattern.visible&&!wheat.visible&&calls===1,'no duplicate cue');
  h.p.copy(V(46,-31));tick(1);
  assert(eggStatus().includes('1/2'),'retained credit');
  h.p.copy(V(-3,17));tick(1);
  assert(pattern.visible&&!wheat.visible&&eggStatus().includes('1/2'),'found circle stays on the map');
  return
 }
 if(process.argv.includes('--bird')){
  const bird=scene.getObjectByName('Willow ptarmigan'),h=ridge.hero,actions=new Set();
  assert(bird&&!units.some(u=>u.root===bird),'wildlife outside combat roster');
  assert(eggStatus().includes('0/2')&&route(h.p,bird.position.clone()).length,'reachable hidden bird');
  h.p.copy(bird.position).x+=3.48;
  h.nextPerch=Infinity;
  tick(1);assert(bird.visible&&bird.userData.action==='rush','wider territory '+[bird.userData.action,D(h.p,bird.position),clear(h.p,bird.position,.1)]);
  for(let j=0;j<185;j++){tick(1);actions.add(bird.userData.action)}
  assert(['rush','kick','circle','peck','dash'].every(a=>actions.has(a)),'display '+[...actions]);
  h.nextPerch=0;
  const random=Math.random;
  let height=0;
  try{
   Math.random=()=>.04;
   for(let i=0;i<260;i++){
    tick(1);
    if(h.perch)height=Math.max(height,bird.children.find(o=>o.isGroup).position.y);
    else if(height)break
   }
  }finally{Math.random=random}
  assert(height>1.3&&!h.perch&&bird.userData.action==='circle','shoulder hop and safe landing');
  assert(h.hp===h.max&&!h.aware&&!h.focus,'noncombat display');
  h.p.copy(V(-3,17));tick(165);
  assert(!bird.visible&&eggStatus().includes('1/2'),'bird discovery retained');
  h.p.copy(V(46,-36.6));tick(1);assert(eggStatus().includes('2/2'),'crop circles found');
  assert(D(bird.position,V(-30,-29))<1.7,'returns home '+[bird.position.x,bird.position.z,bird.userData.action]);console.log([...actions]);return
 }
 const hands=scene.children.filter(m=>m.name==='Ranch hand');
 assert(hands.length===4&&hands.every(m=>m.visible&&!units.some(u=>u.root===m)),'four neutral farmers');
 if(process.argv.includes('--casualty')){
  const w=operation.civilians[0];
  assert(w.hp===100&&route(ridge.hero.p,V(30,28)).at(-1).x>29,'expanded ranch');
  const hay=scenery.find(b=>b.kind==='hay');
  blastScenery(groundV(hay.x,hay.z));
  assert(hay.destroyed&&hay.rubble.visible,'hay destroyed');
  detonate(w.p.clone());assert(ended&&operation.result==='A ranch hand was lost','hostage death');return
 }
 assert(operation.civilians.slice(0,3).every(w=>Math.abs(w.p.x+26)<4&&Math.abs(w.p.z+12)<3),'inside barn');
 assert(clear(V(-26,-7),V(-26,-12),.31)&&!clear(V(-31.4,-12),V(-26,-12),.31),'open aisle and solid walls');
 const start=units.find(v=>v.patrol),p=start.p.clone();
 tick(60);assert(D(start.p,p)>.5,'enemy patrol advances');
 // The Scout crawls up behind the bales and stops the radio call.
 const dmr=team().find(u=>u.role==='scout'),radioman=units.find(u=>u.enemy&&D(u.p,V(4.8,-13.8))<1.5);
 march(0,22,6);march(1.9,6,8);for(const v of units)if(v.enemy)v.holdFire=true;select([dmr]);order(V(1.6,1.9),null,false);tick(100);dmr.watch=dmr.prone=true;dmr.focus=radioman;
 for(let i=0;i<40&&alive(radioman);i++){if(!dmr.focus)dmr.focus=radioman;tick(30);}
 for(const v of units)if(v.enemy)v.holdFire=false;
 assert(!alive(radioman),'radio man in reach '+[radioman.hp,radioman.p.x,radioman.p.z,dmr.hp,dmr.p.x,dmr.p.z]);tick(2);
 assert(operation.objectives().optional.at(-1)[1],'call stopped '+clock);
 dmr.watch=dmr.prone=false;
 mend();
 if(east){march(6,10,5);march(20,6,7)}else march(-4,6,10);
 for(const sign of (east?[1,-1]:[-1,1])){
  const site=points().find(([x])=>Math.sign(x)===sign);
  if(!site)continue;
  mend();
  if(!(east&&sign===1))march(sign*12,.6,7);
  for(let i=0;i<8&&!ended&&points().some(m=>m[0]===site[0]);i++)march(site[0],site[1],7)
 }
 assert(!points().length&&!ended,'ranch hands released '+[operation.result,clock,...operation.civilians.map(w=>[w.hp,w.p.toArray()])]);
 mend();march(0,-20,14);
 for(let i=0;i<4&&operation.markers().some(m=>m[2].startsWith('Fill'));i++)march(6.35,-31.8,9);
 const can=scene.getObjectByName('Fuel can');
 assert(can.parent!==scene,'someone carries the can');
 mend();
 for(let i=0;i<8&&operation.markers().some(m=>m[2].startsWith('Fuel'));i++)march(2.9,4.4,8);
 assert(units.filter(v=>v.enemy).length===(onHard()?19:16),'north counterattack '+units.filter(v=>v.enemy).length+operation.goal());
 march(-4,6,9);
 for(let i=0;i<9&&!ended;i++)march(-4,6,8);
 console.log(east?'east first':'west first',operation.goal(),operation.result,clock.toFixed(1),team().map(u=>u.hp));
 assert(units.filter(v=>v.enemy).length===(onHard()?23:20),'all three waves');
 if(lane)assert(obstacle&&Math.abs(obstacle.p.x)>2.1,'blocked departure tested');
 assert(hands.every(m=>m.visible&&m.parent!==scene),'farmers boarded');
 assert(ended&&operation.result==='Copper Ranch evacuated','all aboard')
}
