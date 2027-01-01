function check(){
 // The quiet hangar: hidden from the usual view, opens at the button, one egg.
 if(process.argv.includes('--hangar')){
  const e=operation.penEntry,step=n=>{for(let i=0;i<n;i++)update(1/30)},press=()=>operation.gateAt(...at(e));
  for(let i=units.length;i--;)if(units[i].enemy){scene.remove(units[i].root);units.splice(i,1)}
  const u=team().find(v=>!v.tank),roof=scene.getObjectByName('Hangar S-4');
  u.path=route(u.p,V(33,-60.4));if(D(u.path.at(-1),V(33,-60.4))>1)throw Error('No way round to the hangar doors');
  if(press())throw Error('Button works from out of sight');
  u.p.copy(V(33,-60.4));u.path=[];step(5);angle=0;if(press())throw Error('Button works from the south');
  angle=Math.PI;if(!press())throw Error('Button does nothing from the north');
  const inside=V(31.6,-55.4);if(!route(u.p,inside).length||D(route(u.p,inside).at(-1),inside)<.6)throw Error('Closed doors let somebody in');
  operation.toggleGate();step(1);if(hit(35.6,-57.8)===false)throw Error('Doors opened by themselves');step(300);if(!operation.eggFound())throw Error('Saucer not found');
  u.path=route(u.p,inside);step(300);if(D(u.p,inside)>.8)throw Error('Nobody can walk in');
  let see=0;roof.traverse(m=>{if(m.material?.transparent&&m.material.opacity<.2)see++});if(!see)throw Error('Roof stays solid');
  for(const v of team())v.p.copy(V(0,40));step(120);see=0;roof.traverse(m=>{if(m.material?.transparent&&m.material.opacity>.9)see++});if(!see)throw Error('Roof never comes back');
  return console.log('hangar opens, egg found, roof clears and returns')
 }
 // Hangar 1 stays shut until both radars are back. Then a soldier opens it, the Norther walks out to the
 // strongpoint, and somebody on foot shuts the jammer down. --foot tries the strongpoint without it.
 if(process.argv.includes('--fort')){
  const run=(secs,until)=>{for(let i=0;i<secs*30&&!ended;i++){update(1/30);if(until?.())return true}return false},assert=(v,m)=>{if(!v)throw Error(m)};
  const walker=units.find(u=>u.mech),bay=houseDoors.find(o=>o.H.name==='HANGAR 1'),held=units.filter(u=>u.enemy&&u.p.x<-21&&u.p.z<-41),by=role=>team().find(u=>u.role===role);
  for(let i=units.length;i--;)if(units[i].enemy&&!held.includes(units[i])){scene.remove(units[i].root);units.splice(i,1)}
  assert(walker?.dummy&&held.length>6,'Norther or garrison missing '+held.length);
  const size=new T.Box3().setFromObject(walker.root).getSize(V(0,0));console.log('Norther',size.toArray().map(n=>n.toFixed(2)).join(' x '),'garrison',held.length);
  for(const [i,u] of team().entries())u.p.copy(groundV(33+i%3*1.5,-30-Math.floor(i/3)*1.5));
  const pilot=by('rifle'),engineer=by('engineer');
  select([pilot]);workDoor(bay);run(12);assert(!bay.open,'Hangar 1 opens too early');
  for(const [x,z] of [[-37,-1],[23,-7]]){engineer.p.copy(groundV(x,z));engineer.path=[];assert(run(12,()=>!operation.markers().some(m=>m[0]===x)),'Radar not reclaimed')}
  for(let i=units.length;i--;)if(units[i].enemy&&!held.includes(units[i])){scene.remove(units[i].root);units.splice(i,1)}
  const alone=process.argv.includes('--foot');
  if(!alone){
   select([pilot]);workDoor(bay);assert(run(15,()=>bay.k>=1),'Hangar 1 stays shut');
   select(team().filter(u=>!u.tank));assert(conceptTanks.orderAt(...at(walker.p,2.2)),'No order on the Norther');assert(run(25,()=>!walker.dummy),'Nobody climbs in');
   assert(!/engineer|commander/.test(walker.driver.role),'The '+walker.driver.role+' took the Norther');
   select([walker]);order(V(10,-52),null,false);assert(run(40,()=>!walker.path.length)&&D(walker.p,V(10,-52))<2,'Norther stuck at '+walker.p.toArray());
   if(process.argv.includes('--wreck')){const e=walker.driver;damage(walker,9999,V(0,0),true);run(6);assert(units.includes(e)&&D(e.p,walker.p)<6&&!walker.driver,'Pilot lost with his mech');return console.log('pilot thrown clear with',Math.round(e.hp),'HP')}
  }else scene.remove(walker.root);
  const squad=team().filter(u=>!u.tank&&u!==engineer),tank=team().find(u=>u.tank&&!u.mech);tank.p.copy(groundV(40,40));
  squad.forEach((u,i)=>{u.p.copy(groundV(3+i%3*1.4,-50-Math.floor(i/3)*1.4));u.path=[]});engineer.p.copy(groundV(3,-38));const from=clock,hp=u=>Math.round(u.hp);
  const left=()=>held.filter(alive).length;
  // It leads from stand-off range, a few steps at a time, and the squad keeps ten metres behind it.
  for(const x of [-2,-10,-17,-25]){
   if(!alone&&alive(walker)){select([walker]);order(V(x,-50.6),null,false);run(6)}
   select(squad.filter(alive));order(V(x+(alone?0:10),-50.6),null,false);run(14,()=>!left())
  }
  console.log('after',Math.round(clock-from),'s: garrison',left(),'squad',squad.filter(alive).length+'/'+squad.length,squad.map(hp).join(' '),'Norther',hp(walker));
  for(const u of held)if(alive(u))damage(u,999,u.p.clone());
  const last=squad.find(alive);if(!last)return;select([last]);order(V(-32.8,-50.6),null,false);assert(run(40,()=>operation.markers()[0]?.[2].startsWith('Transmit')),'Jammer not shut down, '+last.p.toArray()+' '+operation.goal());
  return console.log(operation.goal())
 }
 // A job never holds on to somebody with new orders, the man at a button turns at full speed,
 // and a control room shuts behind whoever walked in.
 if(process.argv.includes('--doors')){
  const step=n=>{for(let i=0;i<n;i++)update(1/30)},clean=keep=>{for(let i=units.length;i--;)if(units[i].enemy&&units[i]!==keep){scene.remove(units[i].root);units.splice(i,1)}};
  const e=team().find(u=>u.role==='engineer'),r=team().find(u=>u.role==='rifle'),foe=units.find(u=>u.enemy&&!u.tank);clean(foe);foe.p.copy(V(50,-50));foe.cd=1e9;foe.post=true;
  const roof=()=>scene.getObjectByName('LARK roof').children[0].material.opacity,doors=blocks.filter(b=>b.door&&!b.house),shut=()=>doors.every(b=>!b.destroyed);
  if(doors.length!==4||!shut())throw Error('Doors should start shut');
  for(const u of team())if(u!==e)u.p.copy(V(50,40));
  const go=(u,x,z)=>{select([u]);order(V(x,z),null,false)};
  e.p.copy(V(-30,1));e.path=[];step(20);if(roof()<.9)throw Error('A shut room shows its inside');
  go(e,-37,-1);let opened=false;for(let i=0;i<150;i++){update(1/30);opened=opened||!shut()}
  if(!opened||!shut())throw Error('The door does not open and shut again');if(!e.stationJob||roof()>.15)throw Error('Nobody at the console, or the roof is in the way');
  const d=e.stationJob;foe.p.copy(V(-37,3));foe.root.visible=true;step(1);select([e]);order(foe.p,foe,false);step(2);
  if(e.stationJob||e.focus!==foe)throw Error('An attack order is ignored at the console');
  clean();e.focus=null;step(3);if(e.stationJob!==d)throw Error('Nobody goes back to the console');
  e.watch=true;step(2);if(e.stationJob)throw Error('Overwatch is ignored at the console');e.watch=false;
  const b=operation.penEntry;angle=Math.PI;const spot=(operation.gateAt(...at(b)),operation.gateSpot()||V(b.x,b.z-.75));
  r.p.copy(spot);r.path=[];r.root.rotation.y=Math.PI;step(40);if(!operation.gateAt(...at(b)))throw Error('No button');
  operation.toggleGate();let n=0;while(!r.press&&n<90){update(1/30);n++}if(n>14)throw Error('Turning to the button takes '+(n/30).toFixed(1)+' s');
  return console.log('doors shut behind him, orders get through, button turn '+(n/30).toFixed(2)+' s')
 }
 // Tanks flatten wire, sandbags and enemy soldiers. Friends step aside. Radar doors only fit soldiers.
 if(process.argv.includes('--crush')){
  const quarters=units.filter(u=>u.enemy&&u.p.x<-43.4);if(quarters.length!==3)throw Error('Medium should put three men in the west base, found '+quarters.length);
  const foe=units.find(u=>u.enemy&&D(u.p,V(-22,8))<1.5),tank=units.find(u=>u.tank),pal=team().find(u=>u.role==='rifle');
  for(let i=units.length;i--;)if(units[i].enemy&&units[i]!==foe){scene.remove(units[i].root);units.splice(i,1)}
  for(const u of team())if(u!==tank){u.p.copy(V(50,40));u.path=[]}
  const run=(x,z,yaw,to,secs=8)=>{tank.p.copy(V(x,z));tank.root.rotation.y=tank.lastYaw=yaw;tank.pace=0;tank.path=route(tank.p,to,tk(1.18));let nose=0;for(let i=0;i<secs*30&&!ended;i++){update(1/30);nose=Math.min(nose,tank.model.rotation.x)}return nose};
  foe.p.copy(V(50,-50));foe.path=[];foe.cd=1e9;
  const wire=blocks.filter(b=>b.crush?.tall),down=()=>wire.filter(b=>b.destroyed).length;
  const lurch=run(-12,-12,-Math.PI/2,V(-26,-12));
  if(D(tank.p,V(-26,-12))>.6||!down()||down()>2)throw Error('Fence run failed, '+down()+' panels down');
  if(lurch>-.2)throw Error('No lurch over the fence '+lurch);
  if(!Number.isFinite(tank.model.position.y)||tank.model.position.y>.02)throw Error('Hull never settles');
  const bags=scenery.filter(b=>b.kind==='sand'&&Math.abs(b.x-9)<2.4&&Math.abs(b.z-17)<1);
  const hop=run(9,24,Math.PI,V(9,11));if(!bags.some(b=>b.destroyed))throw Error('Sandbags survive');if(hop>-.02||hop<lurch)throw Error('Sandbags should be a small bump '+hop);
  // A machine gunner's own bags, set at an angle: crushed with the same bump when nobody uses them, and driven round while a friend does.
  for(const b of bags)if(!b.destroyed)setBroken(b,true,true);
  const post={p:groundV(8.4,17.6),root:{rotation:{y:0}}};emplace(post,.7,true);const works=ridge.works.slice(-3);
  const hop2=run(9,24,Math.PI,V(9,11));if(!works.some(b=>b.destroyed))throw Error('Gunner sandbags survive');if(Math.abs(hop2-hop)>.12)throw Error('Gunner sandbags bump differently '+[hop,hop2]);
  const mg=team().find(u=>!u.tank&&u!==pal);mg.p.copy(groundV(8.4,17.6));mg.path=[];emplace(mg,.7,true);const held=ridge.works.slice(-3);if(!kept(held[0]))throw Error('Bags in use are not kept');
  tank.p.copy(V(9,24));tank.root.rotation.y=tank.lastYaw=Math.PI;tank.path=route(tank.p,V(9,9),girth(tank));for(let i=0;i<420;i++){tank.cd=1e9;mg.p.copy(groundV(8.4,17.6));mg.slot??=slots.find(s=>s.b===held[2]);update(1/30)}
  if(held.some(b=>b.destroyed)||D(tank.p,V(9,9))>1.5)throw Error('Tank does not go round a friend\'s bags '+[held.map(b=>b.destroyed),tank.p.toArray()]);
  // Soldiers vault them, as they do the ones on the maps.
  const past=groundV(8.4,17.6).add(V(2*Math.sin(.7),2*Math.cos(.7)));pal.hp=pal.max=100;pal.slot=null;pal.p.copy(groundV(8.4,17.6));mg.p.copy(V(50,40));mg.path=[];mg.slot=null;tank.p.copy(V(40,40));tank.path=[];
  pal.path=route(pal.p,past);if(!pal.path.some(p=>p.crossing?.wall.sand))throw Error('No vault over gunner sandbags '+pal.path.length);
  let vaulted=false,high=0;for(let i=0;i<150;i++){update(1/30);if(pal.climb){vaulted=true;high=Math.max(high,pal.model.position.y)}}
  if(!vaulted||D(pal.p,past)>.6||high>.8)throw Error('Vault failed '+[vaulted,high,pal.p.toArray()]);
  console.log('gunner bags',hop.toFixed(2),hop2.toFixed(2));for(const b of held)setBroken(b,true,true);mg.slot=null;mg.p.copy(V(50,40));mg.path=[];
  // Somebody asleep on his feet in the road, and a friend standing further on.
  foe.p.copy(V(0,20));foe.path=[];foe.watch=true;foe.hp=foe.max=100;pal.p.copy(V(.2,12));pal.path=[];pal.slot=null;
  let near=9;const real=D;tank.cd=1e9;tank.p.copy(V(0,28));tank.root.rotation.y=tank.lastYaw=Math.PI;tank.path=route(tank.p,V(0,4),tk(1.18));
  for(let i=0;i<240;i++){tank.cd=1e9;if(alive(foe)){foe.p.copy(V(0,20));foe.path=[]}update(1/30);near=Math.min(near,real(pal.p,tank.p))}
  if(alive(foe))throw Error('Enemy not run over '+foe.p.toArray()+' tank '+tank.p.toArray()+' '+tank.path.length);if(!alive(pal)||near<1.05)throw Error('Friend does not step aside '+near);
  // Under the hull a man is knocked down whole, carried along and flattened. At its very edge he rolls clear, on either side.
  for(const u of team())if(u!==tank)u.p.copy(V(50,40));
  quarters.forEach((v,i)=>{
   const off=[.3,1.1,-1.3][i];units.push(v);scene.add(v.root);tank.p.copy(V(0,28));tank.root.rotation.y=tank.lastYaw=Math.PI;tank.pace=0;tank.path=[V(0,4)];let rolled=false;
   for(let n=0;n<210;n++){if(alive(v)&&!v.dodge&&!rolled){v.p.copy(V(off,20));v.path=[];v.slot=null}for(const u of units)u.cd=1e9;update(1/30);rolled||=!!v.dodge;if(rolled&&!v.dodge)break}
   if(i?!rolled||!alive(v)||Math.abs(v.p.x)<1.9||v.p.x*off<0||v.model.rotation.z:rolled||alive(v)||v.shattered||v.flattened!==1||v.p.z>19.7)throw Error('Run over at '+off+': '+[rolled,v.hp,v.shattered,v.settled,v.flattened,v.p.toArray(),v.model.rotation.z,tank.p.z]);
   scene.remove(v.root);units.splice(units.indexOf(v),1)
  });
  for(const [name,x,z,out] of [['LARK',-37,-1,V(-30,-1)],['KITE',23,-7,V(23,0)]]){
   const inside=V(x,z).lerp(out,.22),big=route(out,inside,tk(1.18)).at(-1)||out,small=route(out,inside).at(-1)||out;
   if(D(big,inside)<1)throw Error('A tank fits into '+name);if(D(small,inside)>.5)throw Error('A soldier cannot enter '+name)
  }
  const cabinet=V(-48.1,-28.4),way=route(V(-46,11),cabinet);if(!way.length||D(way.at(-1),cabinet)>.6)throw Error('No way to the arcade');
  if(!route(V(-46,11),V(-46,-10),tk(1.18)).length||route(V(-46,11),V(-46,-10),tk(1.18)).some(p=>Math.abs(p.x+46)>1))throw Error('South gate is not a clear run');
  return console.log('fence, sandbags and soldiers crushed, doors too small for a tank, barracks reachable')
 }
 const s=process.argv.includes('--west')?-1:1;
 if(process.argv.includes('--loss')){
  team().find(u=>u.role==='engineer').hp=0;
  update(1/30);
  if(!operation.result?.includes('Engineer lost'))throw Error('Impossible mission still running');
  return
 }
 function move(list,x,z,secs){
  select(list);order(V(x,z),null,false);
  for(let i=0;i<secs*30&&!ended;i++){
   update(1/30);
   for(const u of team())if(u.stationJob&&u.stationJob.elapsed>.5&&/Engineer$/.test(u.stationJob.label)&&!u.stationJob.label.startsWith('Transmit')){
    const roof=scene.getObjectByName((u.p.x<0?'LARK':'KITE')+' roof');
    if(roof.children.some(m=>m.material.opacity>.15))throw Error('Roof obscures console')
   }
   if(team().some(u=>u.stationJob&&u.role!=='engineer'&&!u.stationJob.label.startsWith('Shut')))throw Error('Unauthorized radar operator')
  }
  console.log(operation.goal(),Math.round(clock),team().map(u=>u.role[0]+Math.round(u.hp)).join(' '),units.filter(u=>u.enemy&&alive(u)).length,operation.markers().map(m=>m[2]).join(' '),ridge.hero.p.toArray().map(Math.round))
 }
 move(team(),12*s,17,15);
 const reclaim=side=>move(team(),...(side<0?[-37,-1]:[23,-7]),30);
 reclaim(s);
 if(operation.markers().length!==1||operation.markers()[0][0]!==(s>0?-37:23))throw Error('Wrong station reclaimed');
 move(team(),0,9,18);
 reclaim(-s);
 move(team(),0,6,16);
 // Somebody takes the Norther out of Hangar 1 and leads the way through the strongpoint. The Engineer waits behind.
 const walker=units.find(u=>u.mech),bay=houseDoors.find(o=>o.H.name==='HANGAR 1'),pilot=()=>team().find(u=>u.role==='rifle'),foot=()=>team().filter(u=>u.role!=='engineer'&&!u.mech);
 move(team().filter(u=>u.tank),-1,-24,15);
 move(team(),0,-18,14);
 move([pilot()],30,-32,22);select([pilot()]);workDoor(bay);for(let i=0;i<1800&&bay.k<1;i++)update(1/30);
 select([pilot()]);if(!conceptTanks.orderAt(...at(walker.p,2.2)))throw Error('No order on the Norther');for(let i=0;i<600&&walker.dummy;i++)update(1/30);
 if(walker.dummy)throw Error('Nobody in the Norther '+[ended,operation.result,bay.open,pilot()?.p.toArray().map(n=>n.toFixed(1)),pilot()?.path.length,walker.p.toArray()]);
 move([walker],0,-51,24);
 for(const x of [-10,-17,-25]){move([walker],x,-50.6,6);move(foot(),x+9,-50.6,14)}
 move(foot(),-27,-50.6,22);
 const last=foot().find(u=>!u.tank);move([last],-32.8,-50.6,24);
 if(!operation.markers()[0]?.[2].startsWith('Transmit'))throw Error('Jammer still on');
 move(team(),-7,-37,24);
 if(!ended)move(team().filter(u=>u.role==='engineer'),-7,-37,14);
 if(operation.result!=='Air corridor open')throw Error('Failed transmission')
}
