function check(){
 const assert=(ok,label)=>{if(!ok)throw Error(label)};
 const tick=t=>{for(let i=0;i<t*30&&!ended;i++)update(1/30)};
 const h=ridge.hero;
 if(process.argv.includes('--geography')){
  assert(ridge.groups.some(g=>g.p.x===64&&g.p.z===30),'fixed squad');
  for(const a of ridge.groups)for(const b of ridge.groups)if(a!==b)assert(D(a.p,b.p)>=36,'squad spacing');
  for(const x of ridge.ramps){
   const start=groundV(x,ridge.foot+1),end=groundV(x,ridge.crest-1);
   for(const radius of [.29,tk(1.18)]){
    const path=ridgeRoute(start,end,radius);
    if(radius>1&&(x===-61||x===-28)){
     assert(!path.length||path.some(p=>Math.abs(p.x-x)>13),'tank must detour');continue
    }
    assert(path.length&&D(path.at(-1),end)<1&&path.every(p=>Math.abs(p.x-x)<13),'pass '+[x,radius,JSON.stringify(path)])
   }
  }
  for(const x of ridge.alcoves){
   focus.copy(groundV(x,-44));
   const c=crossing(-1);
   assert(c?.cliff&&c.a.x===x&&c.path(4)[1]>-42,'cliff den '+x)
  }
  return
 }
 if(process.argv.includes('--triage')){
  tick(13);
  const g=ridge.groups[0],[patient,medic]=g.members.slice(2);
  assert(patient.hp===38&&medic.aid.patient===patient,'waiting for contact');
  h.p.copy(g.p);tick(1.5);
  assert(g.found&&patient.hp===68,'treatment completed');return
 }
 if(process.argv.includes('--edges')){
  // Right behind a cactus he is drawn but can't be aimed at. Behind a wall he is neither.
  tick(16);const e=units.find(u=>u.enemy&&alive(u)&&!u.tank),at=b=>{const r=b.w/2+.35;e.p.copy(groundV(b.x-r,b.z));h.p.copy(groundV(b.x+6,b.z));e.exposed=h.exposed=e.edgeAt=null;e.kneel=0;return [canSee(h,sight(e),e),shows([h],e)].join()};
  const open=b=>!b.destroyed&&blocks.every(o=>o===b||Math.abs(o.z-b.z)>o.d/2+1||o.x+o.w/2<b.x-3||o.x-o.w/2>b.x+8),cactus=blocks.find(b=>b.saguaro!==undefined&&open(b)),wall=blocks.find(b=>b.h>2.5&&b.d>2&&b.w<1&&!b.wire&&!b.tree);
  assert(cactus&&at(cactus)==='false,true','edge of a soldier behind a cactus '+(cactus&&at(cactus)));
  assert(wall&&at(wall)==='false,false','soldier behind a wall '+(wall&&at(wall)));return
 }
 if(process.argv.includes('--bigfoot')){
  tick(16);const b=ridge.bigfoot,{x,z}=thicket;
  assert(!b.root.visible&&!eggStatus().includes('Secret'),'secret at spawn');
  // Watched from every side it can be reached from, with room to be seen.
  let spots=0;for(let a=0;a<6.28;a+=.2){const p=V(x+12*Math.sin(a),z+12*Math.cos(a));if(!insideMap(p.x,p.z,1)||hit(p.x,p.z,.4))continue;h.p.copy(p);focus.set(0,0,90);camera();b.root.visible=false;tick(3);spots+=b.root.visible;h.p.copy(V(0,90));tick(2);assert(!b.root.visible,'left in view')}
  console.log('Seen from',spots,'spots at 12 m');assert(spots>3,'never in view');assert(!b.found,'spotted off screen');
  const p=[...Array(63).keys()].map(i=>V(x+9*Math.sin(i*.1),z+9*Math.cos(i*.1))).find(p=>insideMap(p.x,p.z,1)&&!hit(p.x,p.z,.4)&&route(h.p,p).length);
  h.p.copy(p);focus.copy(V(x,z));camera();tick(4);
  assert(b.found&&eggStatus().includes('Super Secret Easter Egg'),'spotted');
  for(let i=0;i<300&&!b.gone;i++){const q=b.root.position;assert(!insideMap(q.x,q.z)||!hit(q.x,q.z,.2),'ran through a tree');update(1/30);assert(b.gone||b.root.visible,'flickered on the run')}
  assert(b.gone&&!b.root.visible&&eggStatus().includes('0/1'),'got away, and not counted with the others');return
 }
 if(process.argv.includes('--guest')){
  tick(16);
  const p=ridge.hideout;
  assert(p&&!ridge.butler&&route(h.p,p.clone()).length,'reachable hideout');
  assert(eggStatus().includes('0/1'),'hidden Bell');
  h.p.copy(p).z-=8;tick(.2);
  assert(eggStatus().includes('1/1'),'expanded Bell discovery');
  const guest=ridge.butler;
  assert(guest&&guest.hp===100&&!guest.carbine.visible&&team().includes(guest),'guest recruited');
  const v=units.find(o=>o.defender&&!o.tank);
  // He runs upright on the squad's own stride, with his polished shoes on the ground.
  for(let i=0;i<40;i++){guest.step=(i*.03)%1;pose(guest,null,true,1/30);guest.root.updateMatrixWorld(true);const y=n=>worldPos(guest.bones[n]).y-guest.p.y;assert(y('head')>1.35&&y('head')-y('pelvis')>.5&&Math.min(y('foot.L'),y('foot.R'))<.24,'Bell runs upright '+[y('head'),y('foot.L'),y('foot.R')])}
  h.p.copy(V(0,90));v.p.copy(V(9,12));
  const other=units.find(w=>w.defender&&!w.tank&&w!==v);
  other.p.copy(V(9,13));other.holdFire=other.watch=v.holdFire=v.watch=true;
  guest.p.copy(V(3,12));select([guest]);
  assert(guest.line.text==='Master Wayne.'&&guest.bones.head.getObjectByName('Bell portrait'),'Bell greeting and portrait');
  bellLine();assert(guest.line.text.includes('tangerine'),'T line');
  select([guest]);assert(guest.line.text==='Master Wayne.','reselection');toggleThrow();
  assert(thrower===guest&&guest.toss.m.name==='Tangerine','fruit equipped');
  order(v.p,v,false);tick(3);
  assert(v.hp===99&&other.hp===100&&!guest.frags&&!thrower,'one damage, no splash');
  v.hp=100;other.p.copy(V(12,-72));
  v.cd=99;v.watch=true;v.holdFire=true;
  guest.p.copy(V(3,12));select([guest]);order(v.p,v,false);tick(6);
  console.log(p,guest.p,v.hp,guest.hp);
  assert(v.hp<=0&&guest.hp===100&&!shots.some(s=>s.u===guest),'close combat');
  damage(guest,110);tick(2);assert(!guest.drop&&!guest.carbine.visible,'unarmed fall');return
 }
 if(process.argv.includes('--objectives')){
  tick(16);const enemies=units.filter(v=>v.enemy&&alive(v));
  assert(enemies.length&&ridge.remaining===enemies.length,'remaining');
  for(const v of enemies)v.lost=true;
  ridgeTick(.03);ridgeBrief();assert(ridge.cleared&&ridgeObjectives().optional.some(row=>row[0]==='Clear all enemies'&&row[1]),'logged');
  for(const v of enemies)v.lost=false;
  damage(h,999,h.p);tick(.9);assert(!ended&&!alive(h),'grace');tick(.2);assert(ended,'defeat');return
 }
 if(process.argv.includes('--close')){
  tick(16);assert(phase,'opening');
  const enemy=units.find(v=>v.defender&&!v.tank);
  for(const v of units)if(v!==h&&v!==enemy)v.lost=true;
  h.p.copy(groundV(1,-82));h.root.rotation.y=-.59;h.watch=false;
  enemy.holdFire=true;enemy.post=true;
  for(const d of [.78,1,1.25,1.5,2,2.5,3,4]){
   enemy.p.copy(groundV(1,-82+d));h.ammo=50;h.cd=0;enemy.hp=1000;
   order(enemy.p,enemy,false);tick(1.6);
   assert(h.ammo<50&&enemy.hp<1000,'Commander failed at '+d)
  }
  console.log('Plateau contact shots passed');return
 }
 if(process.argv.includes('--exit')){
  tick(12);
  const g=ridge.groups.find(v=>v.armor),tank=g.members.find(v=>v.tank);
  const origin=tank.p.clone();
  h.p.copy(g.p);tick(.2);assert(g.found,'armor squad contact');
  select(g.members);order(V(0,14),null,false);
  for(let i=0;i<1200&&tank.p.z>22;i++){
   update(1/30);
   assert(!hit(tank.p.x,tank.p.z,tk(1.14)),'hull clipping')
  }
  console.log('Armor',origin.toArray(),'to',tank.p.toArray());
  assert(tank.p.z<=22,'tank trapped');
  const wall=scenery.find(b=>b.kind==='sand'&&!b.sand);
  assert([...wall.meshes[0].children,...ridge.sentry.bags.children].every(m=>sackCloth.includes(m.material)),'sandbag materials differ');
  for(const b of [wall,ridge.works[0]]){
   blastScenery(groundV(b.x,b.z));
   assert(b.destroyed&&b.rubble.visible&&b.row.filter(v=>v.destroyed).length===1,'local breach')
  }
  return
 }
 if(process.argv.includes('--debug')){
  assert(!phase&&ridge.sentry.lost,'opening');
  tick(12);visibility();
  assert(phase&&team().length===19+!!ridge.butler&&chosen().length===1&&h.selected&&ridge.radio,'handover');
  assert(units.filter(u=>u.defender).every(u=>u.root.visible),'fog off');
  clearFog=false;autoContact=false;syncEnemyVisibility();visibility();
  assert(team().length===19+!!ridge.butler&&units.some(u=>u.defender&&!u.root.visible),'restore');
  console.log('Ambush debug passed');return
 }
 if(process.argv.includes('--supply')){
  tick(12);assert(h.frags===5&&!ridge.sentry.frags,'loadouts');
  assert(!blocks.some(b=>b.kind==='wall')&&slots.some(s=>s.b.tree),'forest cover');
  assert(units.filter(v=>v.enemy&&v.tank).every(v=>v.circle.visible===false),'no enemy rings');
  h.p.copy(cargo.zone);h.frags=1;tick(5);assert(h.frags===5,'commander restock');
  assert(crossing(1)&&crossing(-1),'both habitats');
  console.log('Ambush cover, habitats and supply passed');return
 }
 if(process.argv.includes('--pins')){
  tick(12);assert(units.filter(u=>u.lost).every(u=>!u.root.visible),'hidden');
  h.p.copy(ridge.groups[0].p);tick(.1);
  assert(ridge.groups[0].members.every(u=>!u.lost&&u.root.visible),'contact');
  console.log('Squad discovery passed');return
 }
 if(process.argv.includes('--crowd')){
  tick(12);
  const squad=ridge.groups.flatMap(g=>g.members).filter(u=>!u.tank).slice(0,11);
  const tank=ridge.groups.flatMap(g=>g.members).find(u=>u.tank);
  for(const u of units)if(!squad.includes(u)&&u!==h&&u!==tank){u.lost=true;u.root.visible=false}
  h.p.copy(groundV(18,-82));tank.lost=false;tank.p.copy(groundV(0,-89));
  const goal=groundV(0,-83);
  function report(label){
   const active=squad.filter(u=>u.path.length||u.moving);
   const gap=Math.min(...squad.flatMap(u=>squad.filter(v=>v!==u).map(v=>D(u.p,v.p))));
   console.log(label,'walking',active.length,'min spacing',gap.toFixed(2),'farthest',Math.max(...squad.map(u=>D(u.p,goal))).toFixed(2));
   return active.length
  }
  squad.forEach((u,i)=>{
   u.lost=false;u.hp=u.max;u.p.copy(groundV(i*.7-3.5,-78));u.path=[goal.clone()]
  });
  tick(7);const stuck=report('shared point');
  select([...squad,tank]);order(goal,null,false);tick(7);const group=report('regroup');
  select(squad);order(groundV(0,-90),null,false);tick(8);const passing=report('past tank');
  assert(!stuck&&!group&&!passing,'infantry still walking');return
 }
 if(process.argv.includes('--pickup')){
  tick(14);
  const friend=ridge.groups[0].members[0],enemy=units.find(u=>u.defender&&alive(u));
  friend.lost=false;friend.p.copy(ridge.pad);
  enemy.p.copy(ridge.pad);enemy.p.x=10;
  ridgeTick(6);assert(!ridge.progress&&!ridge.flight,'infantry cannot start hold');
  h.p.copy(ridge.pad);ridgeTick(1);assert(ridge.progress===1,'Commander starts hold');
  h.p.x=6;ridgeTick(1);assert(!ridge.progress,'leaving resets even with a squadmate present');
  h.p.x=0;ridgeTick(1);enemy.p.x=0;
  ridgeTick(1);assert(ridge.contested&&!ridge.progress,'contested pad');
  enemy.p.x=10;ridgeTick(1.9);assert(!ridge.flight,'full hold required');
  ridgeTick(.1);
  assert(ridge.flight&&!ridge.outline.visible,'pickup starts');
  assert(alive(enemy)&&!enemy.root.visible,'pickup perimeter clear without kill credit');
  tick(6.4);assert(ridge.flight.root.position.y-ridge.pad.y<.1&&!ended,'landed');
  tick(3.8);assert(h.seat?.k===1&&h.root.visible&&!ended,'boarded');
  tick(6);assert(ended&&ridge.flight.root.position.y>10,'departed');
  console.log('Contested, reset, hold, pickup, boarding and departure passed');return
 }
 if(process.argv.includes('--intro')){
  const fps=+process.argv[5]||30;
  // With --god nobody in the squad dies, and the opening still has to end.
  if(process.argv.includes('--god')){
   godMode=true;for(let f=0;f<fps*40&&!phase;f++)update(1/fps);
   assert(phase&&ridge.intro<8,'the opening stalls, alive: '+ridge.story.filter(alive).map(u=>(u.enemy?'SSF ':'')+u.role));
   console.log('Opening ends in god mode',clock.toFixed(2));return
  }
  seed=ridge.seed;let spraySeen=false;
  for(let f=0;f<fps*14&&!phase;f++){
   update(1/fps);if(wounded.size)spraySeen=true;
   if(process.argv.includes('--trace')&&f%Math.round(fps*.5)===0)console.log(clock.toFixed(2),h.ammo,ridge.story.map(u=>u.hp).join(','))
  }
  assert(phase&&ridge.intro<8&&h.hp>=90&&h.hp<180&&h.ammo<40&&ridge.story.filter(alive).length===1,'live opening');
  assert(spraySeen!==kids,'intro wounds');
  assert($('hint').textContent===(kids?'Press C to blow bubbles and heal':'Press C to smoke Cigar and heal'),'separate heal hint');
  assert(h.line.text==="We've been ambushed! I need to regroup with surrounding squads..."&&notice>clock,'regroup line and prompt');
  console.log(fps,ridge.seed,phase,clock.toFixed(2),h.hp,h.ammo,ridge.story.filter(alive).length,spraySeen);
  return
 }
 if(process.argv.includes('--impact')){
  const r=units.find(u=>u.defender&&u.role==='rifle');
  r.p.copy(groundV(1,-44));r.root.visible=true;
  detonate(r.p.clone(),{enemy:false});
  const parts=effects.filter(e=>e.debris);
  assert(kids?!effects.some(e=>e.billow):effects.some(e=>e.bits)&&effects.some(e=>e.kind==='soot'),'shell effects');
  if(kids){assert(!parts.length&&!effects.some(e=>e.blood),'clean splash');return}
  assert(parts.some(e=>e.region==='helmet'),'helmet separated');
  assert(parts.length>=6&&effects.some(e=>e.blood),'shell impact');
  for(let i=0;i<120;i++)for(const e of parts)stepPiece(e,1/30);
  for(const e of parts){
   assert(e.rest,'comes to rest');
   const gap=Math.min(...e.contact.map(p=>{
    const v=p.clone().applyQuaternion(e.m.quaternion).add(e.m.position);
    return v.y-heightAt(v.x,v.z)
   }));
   assert(Math.abs(gap)<.001,'slope contact')
  }
  console.log('Tank shell on ramp passed',parts.length);return
 }
 if(process.argv.includes('--wildlife')){
  focus.set(0,0,65);assert(!crossing(),'no forest trail');
  for(const z of [-10,-68]){
   focus.z=z;rangeSnake.next=clock;rangeWildlife();clock+=1.6;rangeWildlife();
   assert(rangeSnake.group.visible&&snakeHit(snakePoint(rangeSnake,20)),'desert crossing');
   hitSnake(rangeSnake.target);clock+=12;rangeWildlife()
  }
  const tree=scenery.find(o=>o.tree);
  blastScenery(groundV(tree.x,tree.z),true);
  assert(tree.destroyed&&tree.instances.length&&!hit(tree.x,tree.z,.01),'cleared tree');
  console.log('Passed mixed biome and tree checks');return
 }
 assert(ridge.groups.map(g=>g.members.length).join()==='4,4,4,5','roster');
 assert(units.filter(u=>u.defender&&u.tank).length===2,'armor');
 assert(units.filter(u=>u.defender&&u.role==='gunner'&&u.watch).length===4,'MG');
 assert(units.filter(u=>u.defender&&u.role==='rifle').length===16,'Blue riflemen');
 // The opening fight uses live rounds, so its length varies by a few seconds.
 let spoke=false;
 for(let i=0;i<450&&(i<210||!phase);i++){
  update(1/30);assert(h.kick<=.042,'Commander recoil');spoke||=h.line?.until>clock
 }
 assert(spoke,'Commander dialogue');
 assert(phase&&team().length===1&&h.hp>=90&&h.hp<180&&h.ammo<40&&ridge.story.filter(alive).length===1,'ambush');
 assert(ridge.sentry.hp===ridge.sentry.max/2&&ridge.sentry.watch,'last stand');
 assert(Math.abs(ridge.width*ridge.depth/(115.2*100)-1.30)<.0001,'map area');
 if(process.argv.includes('--sight')){
  const tank=units.find(v=>v.defender&&v.tank);
  assert(tank.p.z<=-75&&units.filter(v=>v.defender).every(v=>v.p.z<=-60),'landing space');
  h.p.copy(groundV(tank.p.x,tank.p.z+15));h.watch=true;tank.cd=0;
  assert(canSee(h,tank.p)&&D(tank.p,h.p)<unitRange(tank),'spot before tank range');
  tank.root.visible=false;
  for(let i=0;i<75;i++)tankPose(tank,h,1/30);
  assert(!shots.some(s=>s.u===tank),'hidden tank fired');
  h.p.copy(groundV(tank.p.x,tank.p.z+13));tank.root.visible=canSee(h,tank.p);
  for(let i=0;i<37;i++)tankPose(tank,h,1/30);
  assert(!shots.some(s=>s.u===tank),'missing warning');
  for(let i=0;i<3;i++)tankPose(tank,h,1/30);
  assert(shots.filter(s=>s.u===tank).length===2,'visible tank did not engage');
  console.log('Landing space, map area, hidden fire and warning passed');return
 }
 if(process.argv.includes('--kit')){
  const medic=ridge.groups[0].members[3],gunner=ridge.sentry;
  for(const u of [medic,gunner]){
   u.lost=false;cancelAid(u);u.p.copy(V(8,12));u.root.rotation.y=0;u.watch=false;u.slot=null;u.cd=0;u.reaction=0;
   const weapon=u===medic?'M1911':'M249';
   assert(u.carbine.name===weapon&&!u.model.getObjectByName('Carbine'),'replacement '+weapon);
   const target={p:V(11.336,16.98),model:{position:V(0,0)}};
   shots.length=0;
   // Inspect the launch socket before pose() applies post-shot recoil.
   for(let i=0;i<60&&!shots.length;i++){clock+=1/30;aimPose(u,target,false,1/30)}
   assert(shots.length&&shots[0].m.position.distanceTo(u.muzzle.getWorldPosition(V(0,0)))<.001,weapon+' muzzle');
   if(u===medic){
    const hand=u.bones['hand.L'].getWorldPosition(V(0,0));
    assert(u.carbine.worldToLocal(hand).distanceTo(new T.Vector3(...pistolWrists.L).multiplyScalar(.001))<.005,'two handed grip');
    assert(u.bones.chest.getObjectByName('Field pack'),'pack')
   }
   select([u]);toggleThrow();assert(!u.toss&&!grenading&&u.carbine.parent===u.bones['hand.R'],'non-carrier keeps weapon');
   u.p.copy(V(-8,15))
  }
  changeMode(true);assert([medic,gunner].every(u=>u.carbine.name==='Water blaster'),'toys');
  changeMode(false);assert(medic.carbine.name==='M1911'&&gunner.carbine.name==='M249','restore');
  console.log('Both weapons, firing sockets, grip, pack, grenade restrictions and live mode swap passed');return
 }
 if(process.argv.includes('--systems')){
  assert(ridge.convoy[3].hp===0,'opening wreck');
  h.hp=h.max;useCigar();assert(h.recovery,'full HP activation');
  const medics=units.filter(u=>u.role==='medic');
  const [m,m2]=medics;
  m.lost=m2.lost=false;m.hp=m2.hp=30;
  m.p.copy(V(20,5));m2.p.copy(V(22,5));
  m2.watch=true;tick(.2);assert(m2.hp===30&&m.aid,'approach patient first');
  tick(2);assert(m.hp===30&&m2.hp===60&&D(m.p,m2.p)<.93,'heal another medic');
  tick(5);assert(m2.hp===60,'aid cooldown');
  tick(1.5);assert(m2.hp===90,'aid pulse');
  const g=ridge.sentry;g.lost=false;g.p.copy(V(11,16));g.root.rotation.y=-.59;
  select([g]);deployBags();
  const fort=ridge.works.at(-1),anchor=fort.mesh.position.clone();
  assert(g.watch&&g.slot?.b===fort&&protection(g.slot,V(11,25)),'deployed');
  order(V(11,21),null,false);tick(2);
  assert(D(anchor,fort.mesh.position)<.001&&g.p.z>19,'walk across and leave bags');
  const r=ridge.groups[0].members[0];r.lost=false;r.p.copy(V(11,13));
  select([r]);order(V(11,16.5),null,false);tick(3); // He climbs over to the covered side.
  assert(r.slot?.b.row===fort.row&&r.sheltered,'other infantry use bags');
  retreat(r,V(11,20));assert(r.fleeing&&team().includes(r),'select retreating soldier');
  select([r]);order(V(17,14),null,false);
  assert(!r.fleeing&&!r.holdBack&&r.selected&&D(r.path.at(-1),V(17,14))<.01,'override');
  const t=ridge.groups[3].members.at(-1);
  t.p.copy(V(20,12));t.root.rotation.y=t.lastYaw=0;
  t.root.rotation.y=.2;driveTank(t,.03,0);
  const [l,rr]=t.tracks;
  assert(l.distance>0&&rr.distance<0,'pivot');
  const start=[l.distance,rr.distance];t.root.rotation.y+=.01;driveTank(t,.03,.06);
  assert(l.distance-start[0]>rr.distance-start[1]&&rr.distance>start[1],'differential');
  const e=units.find(u=>u.defender);e.p.copy(V(30,12));t.cd=0;
  t.bearing=t.root.rotation.y;
  for(let i=0;i<25;i++)tankPose(t,e,1/30,.04);
  assert(!t.cd&&Math.abs(t.turret.rotation.y-25*1.3/30)<.001,'slower traverse');
  for(let i=0;i<15&&!t.cd;i++)tankPose(t,e,1/30,.04);
  assert(shots.filter(s=>s.u===t).length===2&&Math.abs(t.turret.rotation.y)>1,'moving broadside');
  assert(t.guns.every(tip=>tip.parent.position.z<-.39)&&Math.abs(t.rollKick)>1,'recoil');
  const shotBearing=t.bearing;
  clock+=2.99;t.root.rotation.y-=.3;tankPose(t,null,1/30);
  assert(t.bearing===shotBearing,'hold world bearing after firing');
  tankPose(t,{p:t.p.clone().add(V(0,8)),ground:true},1/30);
  assert(t.bearing<shotBearing,'new target takes priority');
  const tracked=t.bearing;clock+=.02;tankPose(t,null,1/30);
  assert(t.bearing<tracked,'resume centering after three seconds');
  console.log('Full HP cigar, medic pulse, sandbags, retreat override, pivot, differential steering and paired broadside passed');return
 }
 if(process.argv.includes('--recovery')){
  const near=(a,b)=>Math.abs(a-b)<.001;
  h.hp=60;useCigar();const first=h.recovery;
  tick(6);assert(near(h.hp,105),'halfway healing');
  damage(h,1);assert(near(first.end-clock,2),'interruption duration');
  tick(1);damage(h,1);tick(1);
  assert(!h.recovery&&near(h.hp,125.5),'half remaining heal, once');
  if(!kids)assert(butts.some(b=>b.m===first.stick&&b.m.parent===scene),'dropped cigar');
  else assert(!first.stick&&!butts.length,'no tobacco');
  tick(1);if(!kids)assert(near(first.stick.position.y,.022),'landed');
  useCigar();assert(!h.recovery,'cooldown');
  tick(21);h.hp=60;useCigar();tick(11);assert(h.recovery,"still smoking");tick(1);
  assert(!h.recovery&&near(h.hp,150),'full heal after cooldown');
  console.log('Recovery totals, cooldown and drop passed, kids =',kids);return
 }
 for(const x of ridge.ramps){
  const routeUp=route(V(x,ridge.foot),groundV(x,ridge.crest),x<-20?.29:tk(1.18));
  assert(routeUp.length&&routeUp.at(-1).y===ridge.rise,'top of ramp');
  assert(routeUp.every(v=>Math.abs(v.x-x)<11),'local approach');
  assert(Math.abs(heightAt(passX(x,-45),-45)-ridge.rise/2)<1,'ramp '+[x,heightAt(passX(x,-45),-45)])
 }
 assert(!clear(V(10,-22),groundV(10,-54)),'cliff blocked');
 const toggles=process.argv.includes('--toggle');
 if(toggles){const mode=kids;changeMode(!mode);tick(.25);changeMode(mode);tick(.25);assert(team().length===1&&units.length===57,'live mode change')}
 for(const g of ridge.groups){
  if(g.found)continue;
  select([h]);order(g.p,null,false);
  for(let i=0;i<1300&&!g.found;i++)update(1/30);
  if(!g.found)console.log('debug',h.p.toArray(),g.p.toArray(),h.path.length,h.path[0]?.toArray(),hit(h.p.x,h.p.z,.29)?.kind,h.hp);
  assert(g.found,'could not reach squad '+g.members[0].squad);
 }
 // On some seeds the way to a squad passes Bell's hideout, and he comes along.
 assert(team().length===18+!!ridge.butler&&team().filter(u=>u.role==='medic').length===4,'reinforcements');
 const go=(x,z,sec)=>{select(team());order(groundV(x,z),null,false);tick(sec);if(process.argv.includes('--trace'))console.log('go',x,z,h.p.toArray(),h.hp,h.path.length,h.path[0]?.toArray(),h.slot?.b.kind)};
 const last=ridge.groups.at(-1).members[3];
 select([h]);order(last.p.clone().add(V(2.1,1)),null,false);tick(10);

 go(0,-33,52);
 assert(ridge.radio&&team().length===19+!!ridge.butler,'gunner '+[!!ridge.radio,team().length,!!ridge.butler,team().map(u=>u.role)]);
 assert(h.hp>108,'healing '+h.hp);
 console.log('Ambush',ridge.seed,'recruited',team().length);
 if(process.argv.includes('--short'))return;
 go(-26,-31,16);go(-29,-47,9);go(-26,-56,12);
 // Lead the plateau push with armor instead of sending the Commander first.
 const armor=team().find(v=>v.tank);
 if(armor){select([armor]);order(groundV(-23,-63),null,false);tick(6)}
 go(-21,-64,12);go(-11,-73,12);go(-4,-81,10);go(-4,-91,10);go(0,ridge.pad.z,16);
 if(ridge.flight){assert(!ended,'early win');tick(16);assert(h.seat?.k===1,'boarded')}
 console.log('LZ',ridge.progress,'survivors',team().length,'remaining defenders',units.filter(u=>u.defender&&alive(u)).length);
 assert(ended&&ridge.progress>=2,'LZ not secured')
}