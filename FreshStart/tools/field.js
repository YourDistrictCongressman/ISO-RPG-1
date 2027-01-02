function check(){
 const assert=(ok,label)=>{if(!ok)throw Error(label)};
 const tick=n=>{while(n--)update(1/30)};
 // These checks place the first five by hand. Leave out the soldiers the easier levels add.
 for(const u of units.splice(starts.length))scene.remove(u.root);
 // The boulders beyond the playable edge intentionally form continuous ridges.
 for(const [i,a] of blocks.entries())for(const b of blocks.slice(i+1)){
  // Walls and furniture of one building meet. tools/houses-test.js checks those.
  if(a===b||a.natural&&b.natural||a.house&&a.house===b.house)continue;
  // Sandbags may be pressed against a wreck.
  const gap=a.kind==='sand'&&b.kind==='wreck'||a.kind==='wreck'&&b.kind==='sand'?.1:.001;
  assert(Math.abs(a.x-b.x)>=(a.w+b.w)/2-gap||Math.abs(a.z-b.z)>=(a.d+b.d)/2-gap,'overlap at '+a.x+','+a.z)
 }
 if(process.argv.includes('--plants')){
  const b=scenery.find(b=>b.plant);
  setBroken(b,true);
  const parts=b.rubble.children;
  assert(parts.length>1&&parts.length<=3,'broken cactus');
  tick(100);
  assert(parts.some(m=>D(b,m.position)>.5)&&parts.every(m=>m.position.y<.6),'scattered pads');
  return
 }
 if(process.argv.includes('--den')){
  const home=rockDen(1,14,1);home.den=0;
  const s=makeRattler();s.home=home;s.next=0;
  rangeWildlife(null,s);clock=2;rangeWildlife(null,s);
  assert(s.group.visible&&s.head.position.z>15,'snake exits den');
  clock=9;rangeWildlife(null,s);assert(!s.group.visible,'snake returned');
  clock=s.next+1;rangeWildlife(null,s);assert(s.group.visible,'second trip');
  hitSnake(s.target);clock+=20;rangeWildlife(null,s);
  assert(!s.target.hp&&s.down,'no respawn after death');
  console.log('Snake den passed');return
 }
 if(process.argv.includes('--barrels')){
  const u=units[0],fuel=scenery.filter(b=>b.fuel&&b.z===-9.2),safe=scenery.find(b=>b.fuel===false);
  assert(fuel.length===2&&safe,'station barrels');
  u.p.copy(V(-6.31,2));select([u]);focus.copy(u.p);camera();
  const b=fuel[0],p=V(b.x,b.z,.6),target=forcePick(...at(p),[u]);
  assert(target?.b===b,'target marked barrel');
  forceOrder([u],target);tick(90);
  assert(fuel.every(b=>b.destroyed)&&!u.forced,'ignition and chain');
  assert(!hit(b.x,b.z,.01),'barrel no longer blocks movement');
  for(const barrel of [...fuel,safe])setBroken(barrel,false);
  setBroken(safe,true);
  assert(fuel.every(b=>!b.destroyed),'ordinary drum did not ignite');
  detonate(p);
  assert(fuel.every(b=>b.destroyed),'blast ignition');
  console.log('Barrel targeting, chain, collision and safe drum passed');return
 }
 if(process.argv.includes('--debug')){
  tick(2);visibility();
  assert(phase&&team().length===5&&chosen().length===1,'contact');
  assert(units.filter(u=>u.enemy).every(u=>u.root.visible),'reveal');
  clearFog=false;autoContact=false;syncEnemyVisibility();visibility();
  assert(team().length===5&&units.some(u=>u.enemy&&!u.root.visible),'restore');
  console.log('Dry debug passed');return
 }
 assert(nextMission(true)?.includes('mission=ambush')&&!nextMission(false),'victory progression');
 for(const [index,id] of campaignIds.entries()){
  options.set('mission',id);
  const next=nextMission(true);
  assert(index===9?!next:next?.includes('mission='+campaignIds[index+1]),'progression from '+id);
  assert(!nextMission(false),'skip on loss')
 }
 const ids=Array.from({length:11},(_,i)=>String(i+1));
 options.set('mission','9');assert(nextMission(true,ids).includes('mission=10'),'ninth win');
 options.set('mission','10');assert(!nextMission(true,ids),'campaign end');options.delete('mission');
 const u=units[0],v=units[1],e=units[4];
 if(process.argv.includes('--supply')){
  phase=1;for(const foe of units)if(foe.enemy)foe.lost=true;
  assert(u.frags===2&&units.find(v=>v.role==='medic').frags===0,'kit');
  u.frags=0;u.p.copy(cargo.zone);tick(40);
  assert(cargo.runner===u&&phase===1,'no premature credit');
  order(V(-5,-19),null,false);assert(!cargo.runner&&u.frags===0&&u.carbine.visible,'cancel');
  u.path=[];u.p.copy(cargo.zone);tick(140);
  assert(phase===2&&u.frags===0&&!cargo.runner,'recover fuse without a refill');
  v.lost=false;v.frags=1;v.p.copy(cargo.zone);tick(140);
  assert(v.frags===1&&!cargo.runner,'truck stays shut');
  console.log('Truck interruption and fuse passed');return
 }
 if(process.argv.includes('--march')){
  const doc=units.find(x=>x.role==='medic');doc.lost=false;doc.p.copy(V(0,17));u.p.copy(V(-1,17));select([doc,u]);
  for(const sign of [1,-1]){
   order(V(sign*4,17),null,false);
   assert((u.path.at(-1).x-doc.path.at(-1).x)*sign>=1.99,'rear slot');
   tick(32);assert((u.p.x-doc.p.x)*sign>.35,'rear on march');tick(170)
  }
  select([doc]);order(V(0,19),null,false);assert(D(doc.path.at(-1),V(0,19))<.01,'manual');
  select([doc,u]);doc.spreadOut=u.spreadOut=true;
  order(V(0,13),null,false);order(V(0,20),null,true);
  assert(doc.path.at(-1).z<u.path.at(-1).z-2.4,'queued wide reversal');
  console.log('Rear formation and solo override passed');return
 }
 if(process.argv.includes('--throws')){
  const mg=units.find(x=>x.role==='gunner');
  assert(mg.enemy&&mg.watch&&mg.slot?.b.sand&&mg.hp===140,'relay emplacement');
  const bags=mg.slot.b;
  for(const [x,z,x2,z2] of [[-3.2,-15.4,-3.2,-23],[-2.75,-35.4,-2.75,-42],[9,-50.6,9,-59.3]]){
   const carrier=z===-50.6?v:u;carrier.lost=false;carrier.p.copy(V(x,z));select([carrier]);toggleThrow();tick(26);
   const goal=V(x2,z2);
   assert(!clear(u.p,goal,.01,true),'screen blocks fire');
   const arc=previewThrow(carrier,goal);
   assert(arc.valid,'clear arc from '+z);
   order(goal,null,false);tick(60);
   if(z!==-50.6)assert(units.filter(v=>v.enemy&&D(goal,v.p)<2&&v.hp<=0).length===2,'paired targets')
  }
  assert(bags.destroyed&&mg.hp===10&&u.frags===0&&v.frags===1,'dislodge gunner');console.log('Three protected throws passed');return
 }
 if(process.argv.includes('--creek')){
  const doc=units.find(x=>x.role==='medic');
  const go=(p,n)=>{
   const march=(p,n)=>{select(team());order(p.clone(),null,false);tick(n)};
   march(p,n);
   if(relay.dropped){march(relay.dropped.p,240);march(p,n)}
   // Hold in cover while the medic works, as a player would.
   if(phase){select(team());if(!chosen().every(u=>u.watch))overwatch();tick(420)}
   if(process.argv.includes("--trace"))console.log(p.x,p.z,team().map(v=>Math.round(v.hp)),units.filter(v=>alive(v)&&v.enemy).map(v=>Math.round(v.p.z)).join(","))
  };
  // Grenades for whoever is dug in around a point.
  const frag=(x,z,count)=>{
   while(count--&&!ended){
    const foe=units.find(u=>u.enemy&&alive(u)&&D(u.p,V(x,z))<4);if(!foe)return;
    select(team().filter(u=>u.frags));if(!chosen().length)return;
    toggleThrow();if(!grenading)return;
    order(foe.p.clone(),null,false);for(let i=0;i<240&&thrower;i++)tick(1)
   }
  };
  // The squad starts unhurt now, so give the medic something to do.
  v.hp=45;go(rally,270);assert(phase===1&&team().length===5&&doc.nextAid&&v.hp>55,'rally and heal');
  if(process.argv.includes('--wash')){
   go(V(-17,-10),290);go(V(-15,-20),200);go(fuse,260);
   go(V(-15,-20),160);go(V(-18,-37),265);go(V(-15,-52),240);frag(-3,-41.9,1);go(V(-7,-54),200);frag(2.2,-58.4,2);go(V(-3,-55),230);frag(9,-59.5,2);
   go(V(3,-61),280);go(radio,390);
  }else{
   go(V(-3,2),270);go(V(1,-5),280);go(V(-5,-12),270);go(fuse,300);assert(phase===2,'fuse');
   go(V(-8,-34),300);frag(3.2,-41.4,2);go(V(-5,-40),300);go(V(-2,-50),300);frag(2.2,-58.4,1);go(V(4,-55),300);frag(9,-59.5,1);go(radio,380);
  }
  if(!ended&&contested){go(V(6,-63),240);go(radio,360)}
  console.log('Relay',hold,'survivors',team().length);
  assert(ended&&hold===6&&phase===2,'warning and resupply');return
 }
 const rockProp=scenery.find(b=>b.kind==='stone');
 setBroken(rockProp,true);assert(!rockProp.meshes[0].visible,'rock removed');setBroken(rockProp,false);
 clock=rangeSnake.next;rangeWildlife();
 assert(rangeSnake.group.visible,'creek snake');
 rangeSnake.restFor=9;
 clock+=1.6;rangeWildlife();
 assert(snakeHit(snakePoint(rangeSnake,20)),'snake collision');
 for(let i=0;i<180;i++){clock+=1/30;rangeWildlife()}
 assert(rangeSnake.curl>.99&&D(rangeSnake.head.position,rangeSnake.rattle.position)<.65,'resting coil');
 for(let i=0;i<360;i++){clock+=1/30;rangeWildlife()}
 assert(!rangeSnake.group.visible,'burrow');
 clock=0;
 const base=u.p.clone(),enemy=e.p.clone();
 u.p.copy(radio);e.p.copy(V(22,22));
 const blockers=units.filter(x=>x.enemy&&D(x.p,radio)<4);
 for(const x of blockers)x.p.copy(V(22,22));
 // Only the soldier with the fuse can work on the relay.
 v.lost=false;phase=2;takeFuse(u);const work=(who,n)=>{for(let i=0;i<n*30;i++){repair(who,1/30);for(const w of who)if(w.stationJob)workAtStation(w,1/30)}};
 work([v],1);const bare=hold;u.path=[];work([u],2);const half=hold;assert(bare===0||workers,'carrier only');assert(half>1&&workers===1&&u.stationJob,'carrier repairs '+half);
 u.p.copy(base);work([u],1);assert(hold===half&&!workers,'empty ring');
 u.p.copy(V(0,0));const hp=u.hp;u.hp=0;relayTick([v],1/30);assert(relay.dropped&&!relay.carrier&&hold===half,'dropped fuse');
 v.p.copy(relay.dropped.p);relay.dropped.ready=0;relayTick([v],1/30);assert(relay.carrier===v&&!relay.dropped,'picked up');u.hp=hp;
 v.path=[];v.p.copy(radio);work([v],1);assert(hold>half&&v.stationJob,'replacement');
 const now=hold;e.p.copy(radio);work([v],1);assert(contested&&hold===now&&!v.stationJob,'contested');phase=0;v.lost=true;relay.carrier=null;relay.model.visible=false;
 hold=0;units.forEach((x,i)=>x.p.copy(V(...starts[i].slice(0,2))));
 // Out of everyone's sight, west of the road.
 u.p.copy(V(-15,17));base.copy(u.p);
 if(kids){
  u.nextSmoke=0;tick(210);assert(!u.smoke,'no cigarettes');
  console.log('Repair passed. Nobody smokes in Kid\'s Mode');return
 }
 u.nextSmoke=0;tick(210);
 const stick=u.smoke.stick;
 assert(stick.parent===u.bones.head,'mouth attachment');
 order(V(-15,13),null,false);tick(63);
 assert(u.smoke?.stick===stick&&D(u.p,base)>1,'movement interruption');
 tick(40);assert(!u.smoke&&stick.parent===scene&&stick.position.y<.02,'landed');
 lightUp(u);e.p.copy(V(-15,9));e.cd=10;e.watch=true;tick(30);
 assert(u.aware&&u.smoke,'combat interruption');tick(64);
 assert(!u.smoke,'combat drop');e.p.copy(enemy);
 for(const x of units.slice(1,4)){x.lost=false;damage(x,101)}
 tick(31);
 const fallen=units.slice(1,4);
 assert(fallen.every(x=>x.settled&&x.carbine.parent===scene&&x.carbine.position.y<.08),'landings');
 assert(new Set(fallen.map(x=>x.death)).size===3,'variety');
 console.log('Repair, smoking interruptions and all three landings passed')
}