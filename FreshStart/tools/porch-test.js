function check(){
 const inRoad=blocks.filter(b=>Math.abs(b.x)<2.8+b.w/2||[-1,0,1].some(k=>nearRoute(operation.routes,b.x+k*b.w/2,b.z+k*b.d/2)<0));
 if(inRoad.some(b=>!b.barricade))throw Error('Road blocked '+inRoad.map(b=>(b.kind||'')+[b.x,b.z,b.w,b.d]).join(' | '));
 if(process.argv.includes('--garage')){
  const u=ridge.hero,entry=operation.penEntry,door=hit(-26,6.1),table=scene.getObjectByName('Model railroad');
  if(!door||table.visible||!eggStatus().includes('0/1')||operation.gateAt(...at(entry)))throw Error('Garage exposed at spawn');
  u.p.copy(V(-22.5,8));focus.copy(u.p);camera();
  if(!operation.gateAt(...at(entry)))throw Error('Cannot press garage button');
  operation.toggleGate();
  if(operation.eggFound())throw Error('Garage opened without power');
  operation.repairAt(V(-18.1,3)).done=true;operation.runGarage(1/30);operation.toggleGate();
  if(operation.eggFound())throw Error('Garage opened before anyone reached the button');
  for(let i=0;i<240&&!operation.eggFound();i++)update(1/30);if(!operation.eggFound())throw Error('Nobody pressed the garage button');
  if(team().some(v=>v.press&&v.carbine.visible&&v.press.k>.5))throw Error('Rifle in the pressing hand');
  const train=table.children.find(m=>m.isGroup);
  for(let i=0;i<45;i++)operation.tick(1/30);
  const p=train.position.clone();
  if(!table.visible||!door.destroyed||!eggStatus().includes('1/1')||operation.gateAt(...at(entry)))throw Error('Garage discovery');
  if(!clear(V(-26,7),V(-26,5)))throw Error('Garage entrance blocked');
  const loop=[V(-27.95,4.75),V(-27.95,-.85),V(-24.05,-.85),V(-24.05,4.75)];
  for(let i=0;i<4;i++)if(!clear(loop[i],loop[(i+1)%4],.32))throw Error('Blocked train aisle '+i);
  for(let i=0;i<30;i++)operation.tick(1/30);
  if(D(train.position,p)<.5)throw Error('Locomotive stalled');
  u.p.copy(V(0,24));operation.tick(1/30);
  if(table.visible||!eggStatus().includes('1/1'))throw Error('Garage fog or lost credit');
  return
 }
 if(process.argv.includes('--moving')){
  const e=team().find(u=>u.role==='engineer'),t=units.find(u=>u.enemy);
  for(const u of units){u.holdFire=true;u.patrol=null}
  t.actor=true;t.p.copy(V(0,-5));t.hp=t.max=5000;
  e.p.copy(V(0,0));e.root.rotation.y=Math.PI;e.holdFire=false;e.path=[V(0,-8)];
  for(let i=0;i<15&&!e.cycle;i++)update(1/30);
  if(!e.moving||!e.cycle||baseSpread(e)>.095)throw Error('Moving shotgun acquisition');
  return
 }
 if(process.argv.includes('--shotgun')){
  const e=team().find(u=>u.role==='engineer'),t=units.find(u=>u.enemy);
  for(const u of units){u.holdFire=true;u.patrol=null}
  t.actor=true;t.p.copy(V(0,-3));t.hp=t.max=5000;
  e.p.copy(V(0,0));select([e]);order(t.p,t,false);
  let pulled=false,inserted=false,empty=false;
  for(let i=0;i<480;i++){
   update(1/30);
   if(e.foreEnd.position.z<.32)pulled=true;
   if(!e.ammo)empty=true;
   if(empty&&e.ammo===2)inserted=true;
   if(empty&&e.ammo===5)break
  }
  if(e.foreEnd.position.z<.36||!pulled||!inserted||e.ammo!==5||t.hp>4700||clock<10||pelletDamage(7)<8||pelletDamage(9)>2)throw Error('shotgun '+[pulled,inserted,e.ammo,t.hp,clock]);
  return
 }
 if(process.argv.includes('--routes')){
  const yard=V(9,31);
  for(const [x,z] of [[0,0],[-18,3],[-20,-21],[6,-19],[28,-31],[-30,-32],[0,-46],[46,40],[-45,38]]){
   const path=route(V(x,z),yard);
   if(!path.length||D(path.at(-1),yard)>.1)throw Error('Incomplete route '+[x,z])
  }
  if(!route(V(5,31),V(8,31)).some(p=>p.crossing))throw Error('Cannot vault pickets');
  return
 }
 const van=scene.getObjectByName('Ambulance');
 let cleared=false;
 const sequence=process.argv.indexOf('--sequence');
 if(sequence!==-1){
  const engineer=team().find(u=>u.role==='engineer');
  const sites=[[-18.1,3],[24.3,1],[-20.5,-21.5]].map(p=>operation.repairAt(V(...p)));
  const step=n=>{for(let i=0;i<n&&!ended;i++)update(1/30)};
  const expect=(ok,msg)=>{if(!ok)throw Error(msg)};
  for(const u of units)if(u.enemy)damage(u,500,ridge.hero.p);
  ridge.hero.p.copy(sites[0].work);step(95);
  expect(!sites[0].elapsed,'Commander repaired a substation');
  ridge.hero.p.copy(V(0,19));
  for(const id of process.argv[sequence+1]){
   if(id==='x'){
    const powered=sites.filter(c=>c.done).length;
    damage(engineer,500,ridge.hero.p,false,true);step(3);
    expect(!!ended===(powered<2),'wrong engineer loss outcome');
    expect(ended?operation.result.includes('engineers lost'):operation.objectives().optional[0][2],'loss status');
    return
   }
   const c=sites[id];
   engineer.p.copy(c.work);select([engineer]);order(V(c.x,c.z),null,false);step(22);
   expect(engineer.repairing===c&&c.tool.visible&&engineer.kneel>.99,'missing repair pose '+id);
   const progress=c.elapsed;
   select([engineer]);order(V(c.x+3,c.z),null,false);step(4);
   expect(!engineer.repairing&&!c.tool.visible&&engineer.carbine.visible&&c.elapsed===progress,'interrupted repair');
   select([engineer]);order(V(c.x-1.8,c.z),null,false);step(75);
   expect(c.done&&!c.tool.visible,'failed repair '+id)
  }
  expect(operation.objectives().optional[0][1],'third repair omitted');
  return
 }
 const go=(x,z,t)=>{
  if(ended)return;
  select(team());order(V(x,z),null,false);
  for(let i=0;i<t*30&&!ended;i++){
   if(!operation.cinematic&&van.visible&&process.argv.includes('--lane')){
    team().filter(u=>u!==ridge.hero).forEach((u,j)=>u.p.copy(V(1,-21+j)))
   }
   update(1/30);
   if(operation.cinematic&&!cleared){
    cleared=true;
    if(!van.visible)throw Error('Ambulance missing')
   }
   if(van.visible&&units.some(u=>alive(u)&&Math.abs(u.p.z-van.position.z)<2.76&&Math.abs(u.p.x-van.position.x)<1.38))throw Error('Ambulance intersects soldier');
   if(process.argv.includes('--verbose')&&i%30===29){
    const e=team().find(u=>u.role==='engineer');
    if(e)console.log(clock.toFixed(),e.p.x.toFixed(2),e.p.z.toFixed(2),e.path.length,!!e.slot,!!e.reload,!!e.fleeing,!!e.forced,operation.markers().map(m=>m[2]).join())
   }
  }
  console.log(Math.round(clock),team().length,ridge.hero.hp,operation.goal())
 };
 if(process.argv.includes('--all')){
  go(14,12,12);go(24.3,1,14);
  if(operation.repairAt(V(24.3,1)))throw Error('Oak not repaired');
  go(1,16,12);
 }
 go(-9,16,11);go(-18.1,3,12);go(-20.5,-21.5,16);go(-4,-12,10);go(6,-19,54);
 if(process.argv.includes('--all')&&!operation.objectives().optional[0][1])throw Error('third repair missing');
 if(process.argv.includes('--lane')&&team().some(u=>u!==ridge.hero&&Math.abs(u.p.x)<2.8))throw Error('Soldier left in lane');
 if(!cleared||van.position.z<48)throw Error('Ambulance stopped short');
 if(!ended||operation.result!=='Ambulance clear')throw Error(operation.result||'incomplete')
}