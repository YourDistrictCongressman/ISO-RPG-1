function check(){
 const tank=team().find(u=>u.tank),scout=team().find(u=>u.role==='scout');
 if(scout.hp!==85||scout.ammo!==5||bulletDamage(scout,false)!==54||unitRange(scout)!==21)throw Error('Scout kit');
 if(units.some(u=>u.enemy&&D(u.p,tank.p)<=unitRange(tank)))throw Error('Spawn contact');
 if(process.argv.includes('--patrol')){
  // A beat is walked with stops of every kind. Contact brings back full speed, and a raid never strolls.
  const u=units.find(v=>v.patrol&&!v.patrol.run),stops={};let fast=0,last;
  for(let i=0;i<30*600;i++){update(1/30);fast=Math.max(fast,u.pace||0);if(u.pause&&u.pause!==last){last=u.pause;stops[last.kind]=(stops[last.kind]||0)+1}}
  const total=Object.values(stops).reduce((a,b)=>a+b,0);console.log('patrol',fast.toFixed(2)+' m/s',stops);
  if(fast>1.3||total<15||!stops.smoke||!stops.stretch||!stops.look||stops.smoke>total*.3)throw Error('Patrol beat');
  engage(u,V(0,30),true);
  if(infantrySpeed(u)<3)throw Error('Strolling under fire');
  raidFrom(-9,-22.6,[[-13,9]]);if(infantrySpeed(units.at(-1))<3)throw Error('Strolling raid');
  return
 }
 if(process.argv.includes('--prone')){
  const target=units.find(u=>u.enemy);
  for(const u of units){u.holdFire=true;u.patrol=null}
  target.actor=true;target.p.copy(V(0,10));target.hp=target.max=2000;
  scout.p.copy(V(0,29));tank.p.copy(V(-10,26));
  select([scout]);toggleProne();order(target.p,target,false);
  for(let i=0;i<90;i++)update(1/30);
  if(scout.flat!==1||Math.abs(unitRange(scout)-27.3)>.001||baseSpread(scout)>=handling.crouchSpread||target.hp===2000)throw Error('Prone '+[scout.flat,scout.ammo,target.hp,scout.p.z]);
  order(V(0,26),null,false);
  for(let i=0;i<26;i++)update(1/30);
  if(scout.flat!==1||scout.p.z>=28.9||scout.p.z<27)throw Error('No prone crawl '+[scout.flat,scout.p.z]);
  toggleProne();
  for(let i=0;i<40;i++)update(1/30);
  if(scout.flat||unitRange(scout)!==21)throw Error('Still prone after Z');
  return
 }
 if(process.argv.includes('--dmr')){
  const target=units.find(u=>u.enemy);
  for(const u of units){u.holdFire=true;u.patrol=null}
  target.actor=true;target.p.copy(V(0,15));target.hp=target.max=2000;
  scout.p.copy(V(0,29));tank.p.copy(V(-10,26));
  select([scout]);order(target.p,target,false);
  const times=[];
  for(let i=0;i<270;i++){
   const prev=scout.ammo;update(1/30);
   if(scout.ammo<prev){
    if(scout.kneel<.99)throw Error('Scout fired standing on a clear lane');
    times.push(clock)
   }
   if(times.length===5&&!scout.reload)break
  }
  if(times.length!==5||times[4]-times[0]<2.3||scout.ammo!==5)throw Error('DMR cycle '+times+' '+scout.ammo);
  // A waist-high obstacle in the same lane blocks a kneeling shot.
  const wall={x:0,z:27,w:4,d:.5,h:1.17};
  for(const k of [-95,5])cells.set(k,[...(cells.get(k)||[]),wall]);
  const ammo=scout.ammo;
  for(let i=0;i<50&&scout.ammo===ammo;i++)update(1/30);
  if(scout.kneel||scout.ammo===ammo)throw Error('Scout failed to stand and fire '+[scout.kneel,scout.ammo,scout.p.x,scout.p.z]);
  return
 }
 if(process.argv.includes('--pursuit')){
  const group=team().filter(u=>u.role==='rifle'),target=units.find(u=>u.enemy);
  for(const u of units){u.holdFire=true;u.patrol=null}
  target.actor=true;target.p.copy(V(0,19));target.hp=target.max=2000;
  group.forEach((u,i)=>u.p.copy(V(i*1.5,28)));
  target.root.visible=true; // The fog skips an actor, and an order on someone hidden is dropped.
  select(group);order(target.p,target,false);
  for(let i=0;i<195;i++){
   target.p.z=19-Math.min(11,i*.095);update(1/30)
  }
  if(group.some(u=>u.p.z>27||D(u.p,target.p)>unitRange(u)||u.focus!==target||u.ammo===capacity(u)))throw Error('Pursuit '+group.map(u=>[u.p.z,u.ammo,u.focus===target]));
  order(V(0,28),null,false);
  for(let i=0;i<90;i++)update(1/30);
  if(group.some(u=>u.focus||u.p.z<26))throw Error('Cannot break pursuit');
  return
 }
 if(process.argv.includes('--loss')){
  damage(tank,5000,ridge.hero.p);update(1/30);
  if(!ended||operation.result!=='Behemoth destroyed')throw Error('Missing escort loss');
  return
 }
 for(const x of [-4,0,4]){
  if(!hit(x,0,.3))throw Error("Open channel before the bridge lowered")
 }
 if(process.argv.includes('--west')){
  for(const u of units)if(u.enemy)damage(u,500,ridge.hero.p);
  ridge.hero.p.copy(V(...operation.markers()[0]));
  for(let i=0;i<280;i++)update(1/30);
  for(const r of [.29,1.18]){
   const west=V(-17,-20.6),path=route(V(0,2),west,r);
   if(!path.length||D(path.at(-1),west)>.2)throw Error('West exit blocked '+r)
  }
  const squad=team().filter(u=>!u.tank);
  squad.forEach((u,i)=>u.p.copy(V(i%3-1,Math.floor(i/3))));
  select(squad);order(V(-17,-20.6),null,false);
  for(let i=0;i<700;i++)update(1/30);
  if(squad.some(u=>u.p.x>-13||u.p.z>-9))throw Error('Soldier stuck on bridge');
  return
 }
 let engaged=0,at;
 const men=()=>team().filter(u=>!u.tank),wait=t=>{
  // Everyone but the Commander turns on Blue armor when it shows, as a player would.
  for(let i=0;i<t*30&&!ended;i++){
   const armor=units.find(u=>u.enemy&&u.tank&&alive(u)&&u.root.visible);
   if(armor&&!engaged){engaged=clock;select(team().filter(u=>u!==ridge.hero));order(armor.p,armor,false)}
   // Do not chase it far: back to where the squad was going.
   if(engaged>0&&(!armor||clock>engaged+10)){engaged=-1;select(team().filter(u=>u!==ridge.hero));order(at,null,false)}
   update(1/30)
  }
 };
 // The Commander walks at the back. Then everyone stops for the medic and the cigar.
 function go(x,z,t){
  if(ended)return;
  const hero=ridge.hero;at=V(x,z);
  select(men().filter(u=>u!==hero));order(V(x,z),null,false);wait(1.5);
  select([hero]);order(V(x,z),null,false);wait(t-1.5);
  if(hero.hp<130){select([hero]);useCigar()}
  for(let i=0;i<12&&!ended&&men().some(u=>u.role==='medic')&&men().some(u=>u.hp<.75*u.max);i++)wait(2);
  console.log(clock.toFixed(1),x,z,operation.goal(),team().map(u=>[Math.round(u.p.x),Math.round(u.p.z),u.hp|0].join('/')).join(' '),units.filter(u=>u.enemy&&alive(u)).map(u=>(u.tank?'T':'')+u.hp).join())
 }
 const drive=(x,z)=>{select([tank]);order(V(x,z),null,false)};
 go(-10,17,5);go(-19.4,7.3,12);go(-2,18,9);go(20,17,9);go(25.4,14.8,9);go(4,20,9);
 // The Behemoth takes the bridge first and the others cross behind it.
 drive(0,2);wait(10);go(0,8,8);drive(0,-4);wait(8);go(0,3,8);wait(12);go(0,-6,10);drive(0,-9);go(0,-12,14);go(-4,-19,6);go(6,-21,10);go(6,-28,8);
 if(ended)throw Error('Infantry cannot finish alone. '+operation.result);
 select([tank]);order(V(3.6,-34.6),null,false);
 for(let i=0;i<900&&!ended;i++){
  update(1/30);
  if(D(tank.p,V(3.6,-34.6))<1.5&&!operation.cinematic)throw Error('Tank waiting at exit')
 }
 console.log('escort',tank.hp,tank.p,operation.result);
 if(!ended||!ridge.hero.hp||!operation.result.includes('secured'))throw Error('Locks '+operation.result)
}