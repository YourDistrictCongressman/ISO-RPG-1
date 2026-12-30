function check(){
 if(process.argv.includes('--vehicles')){
  // Every vehicle, hit in every order: it ends as itself, a burnt hull or pieces, never two at once.
  for(const u of units)if(u.enemy)damage(u,9999);
  const crew=team().find(u=>u.tank),cars=scenery.filter(b=>b.kind==='wreck'&&!b.destroyed);
  for(const u of units)u.p.set(-90,heightAt(-90,60),60);
  const inScene=m=>{for(;m;m=m.parent)if(m===scene)return true;return false};
  const hits={
   far(b){const o=b.w>b.d;detonate(V(b.x+(o?0:b.w/2+2.4),b.z+(o?b.d/2+2.4:0),.1))},
   near(b){detonate(V(b.x+(b.w>b.d?0:b.w/2+.4),b.z+(b.w>b.d?b.d/2+.4:0),.1))},
   rocket(b){const p=V(b.x+(b.w>b.d?0:b.w/2),b.z+(b.w>b.d?b.d/2:0),.8);blastCover(p,true);detonate(p,null,true)},
   shell(b){for(let i=0;i<2;i++)detonate(V(b.x,b.z,.8),crew,false,undefined,V(b.x+9,b.z),{hits:new Map()})}
  };
  // The hull and the pieces lie along the vehicle, whichever way it was modelled and parked.
  const lies=m=>{m.updateMatrixWorld(true);const s=new T.Box3().setFromObject(m).getSize(new T.Vector3());return s.x-s.z};
  for(const b of cars){
   const way=b.w-b.d;if(Math.abs(way)<1)continue;
   const kept=b.meshes[0];if(lies(kept)*way<0)throw Error('model across its own block at '+[b.x,b.z]);
   hits.rocket(b);const hull=carOf(b)?.wreck?null:b.meshes[0];if(b.burnt&&lies(hull||b.meshes[0])*way<0)throw Error('burnt hull turned at '+[b.x,b.z]);
   if(!b.destroyed)hits.rocket(b);
   if(lies(b.rubble)*way<0)throw Error('pieces turned at '+[b.x,b.z]);
   setBroken(b,false);b.rubble.visible=false;scene.remove(b.rubble);b.rubble=null
  }
  let n=0;
  for(const b of cars)for(const wait of [0,1,45])for(const [list,want] of [['far','itself'],['near','pieces'],['rocket','hull'],['shell','pieces'],['far rocket','hull'],['rocket far','hull'],['rocket rocket','pieces'],['near far','pieces'],['far near','pieces'],['far shell','pieces'],['shell far','pieces'],['near rocket','pieces'],['rocket near','pieces']]){
   setBroken(b,false);const own=b.meshes.slice(),was=!!carOf(b)?.wreck;b.rubble=null;
   effects.length=0;const steps=list.split(' ');
   for(const [i,k] of steps.entries()){hits[k](b);if(i<steps.length-1)for(let j=0;j<wait;j++)update(1/30)}
   update(1/30);
   const seen=[own.some(m=>inScene(m)&&m.visible)&&'itself',b.burnt&&inScene(b.meshes[0])&&b.meshes[0].visible&&'hull',b.rubble&&b.rubble.visible&&inScene(b.rubble)&&'pieces'].filter(Boolean).join('+');
   if(list==='rocket'&&!was&&effects.some(e=>e.debris))throw Error('pieces thrown beside a burnt hull');
   const right=was&&want==='hull'?'pieces':want;
   if(seen!==right)throw Error('vehicle at '+[b.x,b.z]+' after '+list+' '+wait+' ticks apart: '+seen+', not '+right);
   if(b.rubble)scene.remove(b.rubble);n++
  }
  console.log(cars.length+' vehicles, '+n+' blast orders, one result each');return
 }
 if(process.argv.includes('--repair')){
  const need=(ok,why)=>{if(!ok)throw Error(why)},run=(n,until)=>{for(let i=0;i<n*30&&!until?.();i++)update(1/30)};
  for(const u of units)if(u.enemy)damage(u,9999);
  const tank=team().find(u=>u.tank),e=team().find(u=>u.role==='engineer'),hero=ridge.hero;
  // Close by, the Engineer starts without an order. Farther off he waits for one.
  tank.p.copy(V(40,60));tank.path=[];tank.hp=200;e.p.copy(V(40,65));e.path=[];run(30,()=>tank.hp===tank.max);
  need(tank.hp===tank.max,'automatic tank repair '+tank.hp);
  tank.hp=200;e.p.copy(V(40,73));e.path=[];run(4);need(tank.hp===200,'repaired from too far');
  select([e]);assignMedic([e],tank,false);run(40,()=>tank.hp===tank.max);need(tank.hp===tank.max,'ordered tank repair '+tank.hp);
  // Everyone inside the shell circle is hurt, nobody outside it.
  hero.p.copy(V(40,50));hero.path=[];const full=hero.hp;
  detonate(V(42.3,50),{enemy:true,floor:35});need(full-hero.hp>=20,'artillery rim '+(full-hero.hp));
  const now=hero.hp;detonate(V(43,50),{enemy:true,floor:35});need(hero.hp===now,'artillery outside its circle');
  // A plain grenade writes off a parked car.
  const car=blocks.find(b=>b.kind==='wreck'&&!b.destroyed);need(car,'no car');detonate(V(car.x,car.z,.3));need(car.destroyed,'grenade against a car');
  console.log('repairs, artillery rim, grenade against car ok');return
 }
 const assert=(v,msg)=>{if(!v)throw Error(msg)};
 if(process.argv.includes('--shore')){
  // Pelicans and crabs: calm habits, flight from noise and boots, and every way to die.
  for(const u of units)if(u.enemy)damage(u,9999);
  const {birds,crabs,perches}=operation.shore,run=(n,until)=>{for(let i=0;i<n*30&&!until?.();i++)update(1/30);return !until||until()};
  const doing=t=>t.root.userData.action,shells=awebos.filter(t=>t.label==='crab'),finite=()=>{for(const t of awebos)assert([t.p.x,t.p.y,t.p.z,t.root.rotation.y].every(Number.isFinite),'lost '+t.label)};
  assert(birds.length===11&&crabs.length===18&&shells.length===18,'cast');
  for(const t of shells)assert(!hit(t.p.x,t.p.z,.1),'crab inside a prop at '+[t.p.x,t.p.z]);
  for(const q of perches)assert(q.y!==0||!hit(q.x,q.z,.3),'perch inside a prop at '+[q.x,q.z]);
  const seen=new Set();run(90,()=>{for(const t of awebos)seen.add(doing(t));finite();return false});
  for(const k of ['look','preen','stretch','yawn','shake','walk','fly','plunge','swim','forage'])assert(seen.has(k),'never saw '+k+': '+[...seen]);
  // Gunfire empties the quay, and it fills again once it is quiet.
  const quay=birds.slice(5).map(b=>b.target);startleNear(V(0,-80),200);run(2);
  assert(quay.every(t=>!['look','preen','stretch','yawn','shake','walk'].includes(doing(t))),'stayed put: '+quay.map(doing));
  assert(shells.slice(0,10).every(t=>['run','sink','hid'].includes(doing(t))),'crabs stayed: '+shells.slice(0,10).map(doing));
  assert(run(90,()=>quay.every(t=>t.p.y<4&&doing(t)!=='fly')),'never came back: '+quay.map(t=>doing(t)+t.p.y.toFixed()));
  const homes=perches.filter(q=>q.bird);assert(new Set(homes.map(q=>q.bird)).size===homes.length,'one bird on two perches');
  // An order to shoot, a stray round, a grenade and a tank.
  const man=team().find(u=>u.role==='rifle'),stand=(u,x,z)=>{u.p.set(x,0,z);u.path=[];u.slot=null};
  assert(run(60,()=>['forage','walk'].includes(doing(shells[4]))),'crab back');
  stand(man,shells[4].p.x+4.5,shells[4].p.z+4);select([man]);forceOrder([man],shells[4]);run(20,()=>!shells[4].hp||doing(shells[4])==='hid'&&!man.forced);
  if(shells[4].hp){run(30,()=>['forage','walk'].includes(doing(shells[4])));shells[4].awebo.kill(man.p)}
  assert(!shells[4].hp,'crab outlived an order');stand(man,12,84);
  const bird=birds[0].target;assert(run(60,()=>bird.p.y<2),'bench bird');stand(man,bird.p.x-5,bird.p.z+1);forceOrder([man],bird);assert(run(25,()=>!bird.hp),'pelican outlived an order: '+doing(bird));
  const flier=birds[6].target;flier.awebo.scare(flier.p,9);run(4,()=>flier.p.y>5);assert(flier.p.y>5,'airborne');flier.awebo.kill(flier.p);run(5);assert(flier.p.y<3.2,'hangs in the air at '+flier.p.y);
  const prey=birds[7].target;run(60,()=>prey.p.y<2&&doing(prey)!=='swim'&&doing(prey)!=='fly');detonate(prey.p.clone().add(V(1,.6)));assert(!prey.hp&&(kids||!prey.root.visible),'grenade');
  assert(run(60,()=>['forage','walk'].includes(doing(shells[6]))),'crab six');
  const tank=team().find(u=>u.tank);stand(tank,shells[6].p.x,shells[6].p.z+1.2);tank.root.rotation.y=Math.PI;tank.path=[V(shells[6].p.x,-83)];tank.moving=true;run(1);assert(!shells[6].hp,'tank drove around a crab');
  run(10);finite();
  const t0=performance.now();for(let i=0;i<600;i++)operation.shore.tick(1/60);console.log('shore life ok',((performance.now()-t0)/600).toFixed(3)+' ms a frame');return
 }
 for(const [i,a] of blocks.entries())for(const b of blocks.slice(i+1)){
  // Walls and furniture of one building, and the corners of one fence, may touch.
  if(a.house&&a.house===b.house||a.crush&&b.crush)continue;
  assert(Math.abs(a.x-b.x)>=(a.w+b.w)/2-.02||Math.abs(a.z-b.z)>=(a.d+b.d)/2-.02,'overlapping port props at '+[a.x,a.z,b.x,b.z])
 }
 const side=process.argv.includes('--west')?-1:1;
 let warned=false;
 function go(x,z,t){
  if(ended)return;
  // The Commander walks at the back.
  let follow=0;const send=()=>{if(x===null)return;select(team().filter(u=>u!==ridge.hero));order(V(x,z),null,false);follow=clock+1.5};send();
  let dodged=0;
  for(let i=0;i<t*30&&!ended;i++){
   // Walk out of the red circle like a player would, then carry on.
   const pin=operation.impact()&&operation.markers()[0];
   if(pin&&dodged<clock){
    const c=V(pin[0],pin[1]),caught=team().filter(u=>D(u.p,c)<weapons.shellRadius+1);
    if(caught.length){dodged=clock+1.4;for(const u of caught){const a=Math.atan2(u.p.x-c.x,u.p.z-c.z),goal=[0,.8,-.8,1.6,-1.6,2.6].map(o=>V(c.x+(weapons.shellRadius+2.4)*Math.sin(a+o),c.z+(weapons.shellRadius+2.4)*Math.cos(a+o))).find(p=>!hit(p.x,p.z,.4));if(goal){select([u]);order(goal,null,false)}}}
   }else if(dodged&&!operation.impact()){dodged=0;send()}
   if(follow&&clock>=follow&&!dodged){follow=0;select([ridge.hero]);order(V(x,z),null,false)}
   update(1/30);if(operation.goal().includes('Move OUT'))warned=true
  }
  if(process.argv.includes('--verbose'))console.log(Math.round(clock),x,z,team().length,ridge.hero.hp,Math.round(ridge.hero.p.x),Math.round(ridge.hero.p.z),operation.goal())
 }
 // Stop for the medic and the cigar when anyone is badly hurt.
 function mend(){if(ridge.hero.hp<130)useCigar();for(let i=0;i<8&&!ended&&team().some(u=>u.role==='medic')&&team().some(u=>!u.tank&&u.hp<.7*u.max);i++)go(null,0,4)}
 function ignite(s){
  const b=scenery.find(b=>b.fuel&&b.x===(s<0?-60:52)&&b.z< -65);
  // Dodging a shell drops the order to fire, so give it again.
  for(let i=0;i<3&&!b.destroyed&&!ended;i++){
   focus.copy(groundV(b.x,b.z));camera();
   const t=sceneryPick(...at(focus,.55),false);
   assert(t?.b===b,'ordinary barrel pick');select(team());forceOrder(team(),t);go(null,0,7)
  }
  if(ended)return;
  go(null,0,2);assert(b.destroyed,'drum '+s)
 }
 // Work up one side of the farm, take that gun, then cross the quay.
 // The scripted squad wins about two runs in three. The seed shifts its first move,
 // so a different seed gives a different battle.
 const start=(Number(process.argv[3]||43)-43)*.3;
 if(side>0){go(24+start,50,14);go(29.2,37,9);go(42,24,9);go(42,2,12);useCigar();go(45,-26,13);mend();go(50,-48,11);mend();go(46,-64,8)}
 else{go(-14+start,54,14);go(-10,38,9);go(-48,27,18);go(-50,2,13);useCigar();go(-50,-28,13);mend();go(-54,-46,10);mend();go(-54,-61,8)}
 ignite(side);
 if(side>0){go(34,-70,10);mend();go(4,-70,13);useCigar();mend();go(-14,-65,10);mend();go(-44,-68,14);ignite(-1)}
 else{go(-44,-67,8);go(-14,-65,13);useCigar();mend();go(4,-70,10);mend();go(34,-70,14);ignite(1)}
 if(side<0){go(48,-46,10);go(42,22,27);go(29.2,37,12);go(42,14,14);go(45,-43,23);go(34,-70,13)}
 go(side>0?-14:14,-72,12);useCigar();go(0,-82,12);
 if(side<0){select([ridge.hero]);order(V(13,-82),null,false)}
 // Spend the setup time on positions: commander at the back, guns either side.
 for(const [i,u] of team().filter(u=>u!==ridge.hero&&!u.tank).entries()){select([u]);order(V((i%2?1:-1)*(3+1.6*Math.floor(i/2)),-80-(i%3)),null,false)}
 let quiet=0;
 for(let i=0;i<19&&!ended;i++){
  go(null,0,9);if(ridge.hero.hp<110)useCigar();
  // If someone is still about and nobody has him in view, send a man to look behind the wrecks.
  const near=units.filter(u=>u.enemy&&alive(u)&&D(u.p,V(0,-82))<14),lurker=near.length&&!near.some(u=>u.root.visible)&&near[0];
  quiet=lurker?quiet+1:0;
  const scout=quiet>1&&team().find(u=>u!==ridge.hero&&!u.tank);
  if(scout){select([scout]);order(V(lurker.p.x,lurker.p.z+2.5),null,false)}
 }
 // A late clearance can leave the non-interactive landing sequence in progress.
 if(operation.cinematic&&!ended)go(null,0,14);
 if(process.argv.includes('--verbose')&&!ended)for(const u of units)if(alive(u))console.log(u.enemy?'foe':'own',u.role,u.hp|0,Math.round(u.p.x),Math.round(u.p.z),u.path.length,!!u.aware,!!u.patrol,!!u.investigate,!!u.holdBack,!!u.focus);
 if(process.argv.includes('--verbose')&&!ended){const u=ridge.hero;for(const o of units)if(alive(o)&&o.enemy&&D(o.p,u.p)<9)console.log('SEE',D(u.p,o.p),unitRange(u),clear(sight(u),sight(o),0,true),clearArmor(u,o),u.station===o.station,u.holdFire,u.moving,u.path.length,u.reaction,u.climb,u.toss,o.root.visible,u.fleeing,JSON.stringify(u.slot&&u.slot.normal),units.filter(v=>v.tank&&D(v.p,u.p)<8).map(v=>[v.p.x,v.p.z,v.hp,v.enemy].join()).join(' | '))}
 const buried=!ended&&units.find(u=>u.enemy&&!u.tank&&alive(u)&&D(u.p,V(0,-82))<14&&units.some(t=>t.tank&&D(t.p,u.p)<1.2));
 if(buried)throw Error('The last wave cannot end: a rifleman stands inside a tank wreck at '+[buried.p.x.toFixed(1),buried.p.z.toFixed(1)]);
 console.log(operation.result,Math.round(clock)+'s',team().length+' survivors');
 assert(warned&&ended&&operation.result==='Fleet ashore • Campaign complete',operation.result||'Harbor incomplete')
}