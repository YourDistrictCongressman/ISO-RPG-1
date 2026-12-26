function check(){
 const tank=team().find(u=>u.tank),scout=team().find(u=>u.role==='scout');
 if(scout.hp!==85||scout.ammo!==5||bulletDamage(scout,false)!==54||unitRange(scout)!==15)throw Error('Scout kit');
 if(units.some(u=>u.enemy&&D(u.p,tank.p)<=unitRange(tank)))throw Error('Spawn contact');
 if(process.argv.includes('--prone')){
  const target=units.find(u=>u.enemy);
  for(const u of units){u.holdFire=true;u.patrol=null}
  target.actor=true;target.p.copy(V(0,10));target.hp=target.max=2000;
  scout.p.copy(V(0,29));tank.p.copy(V(-10,26));
  select([scout]);toggleProne();order(target.p,target,false);
  for(let i=0;i<90;i++)update(1/30);
  if(scout.flat!==1||unitRange(scout)!==19.5||baseSpread(scout)>=handling.crouchSpread||target.hp===2000)throw Error('Prone '+[scout.flat,scout.ammo,target.hp,scout.p.z]);
  order(V(0,26),null,false);
  for(let i=0;i<26;i++)update(1/30);
  if(scout.flat||unitRange(scout)!==15)throw Error('Still prone after moving');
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
  select(group);order(target.p,target,false);
  for(let i=0;i<195;i++){
   target.p.z=19-Math.min(11,i*.095);update(1/30)
  }
  if(group.some(u=>u.p.z>19||u.ammo===capacity(u)))throw Error('Pursuit '+group.map(u=>[u.p.z,u.ammo,u.focus===target]));
  order(V(0,28),null,false);
  for(let i=0;i<90;i++)update(1/30);
  if(group.some(u=>u.focus||u.p.z<22))throw Error('Cannot break pursuit');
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
  ridge.hero.p.copy(V(-13,9));
  for(let i=0;i<165;i++)update(1/30);
  for(const r of [.29,1.18]){
   const west=V(-16,-8),path=route(V(0,2),west,r);
   if(!path.length||D(path.at(-1),west)>.2)throw Error('West exit blocked '+r)
  }
  const squad=team().filter(u=>!u.tank);
  squad.forEach((u,i)=>u.p.copy(V(i%3-1,Math.floor(i/3))));
  select(squad);order(V(-16,-8),null,false);
  for(let i=0;i<420;i++)update(1/30);
  if(squad.some(u=>u.p.x>-10||u.p.z>-5.4))throw Error('Soldier stuck on bridge');
  return
 }
 function go(x,z,t){
  if(ended)return;
  select(team().filter(u=>!u.tank));order(V(x,z),null,false);
  for(let i=0;i<t*30&&!ended;i++)update(1/30);
  console.log(clock.toFixed(1),x,z,operation.goal(),team().map(u=>[Math.round(u.p.x),Math.round(u.p.z),u.hp].join('/')).join(' '))
 }
 go(-10,17,4);go(-13,9,11);go(0,8,6);go(13,8,11);go(4,8,5);select(team().filter(u=>u.tank));order(V(0,-8),null,false);for(let i=0;i<330&&!ended;i++)update(1/30);go(0,6,5);go(0,-7,8);go(-5,-13,5);go(7,-16,10);
 if(ended)throw Error('Infantry cannot finish alone');
 select([tank]);order(V(0,-31),null,false);
 for(let i=0;i<720&&!ended;i++){
  update(1/30);
  if(D(tank.p,V(0,-31))<1.54&&!ended)throw Error('Tank waiting at exit')
 }
 console.log('escort',tank.hp,tank.p,operation.result);
 if(!ended||!ridge.hero.hp||!operation.result.includes('secured'))throw Error('Locks '+operation.result)
}