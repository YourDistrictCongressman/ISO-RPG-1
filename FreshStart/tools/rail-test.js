function check(){
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 const tick=seconds=>{for(let i=0;i<seconds*30&&!ended;i++)update(1/30)};
 const move=(list,x,z,secs)=>{select(list);order(V(x,z),null,false);tick(secs)};
 const status=label=>console.log(label,Math.round(clock),team().map(u=>u.role[0]+Math.round(u.hp)).join(' '),units.filter(u=>u.enemy&&alive(u)).length,operation.markers().map(m=>m[2]).join(' '),ridge.hero.p.toArray().map(Math.round));
 const west=process.argv.includes('--west');
 const a=west?[-26.6,1.6]:[15.8,-21.7],b=west?[15.8,-21.7]:[-26.6,1.6];
 const train=scene.getObjectByName('Freight 404'),stop=train.position.x;
 const wheel=train.getObjectByName('Wheelset');
 assert(wheel&&train.getObjectByName('Conductor'),'crew and running gear');
 operation.intro();tick(1);const angleAtOne=wheel.rotation.z;assert(train.position.x<stop-8&&clock===0,'arrival before combat');
 tick(5);assert(wheel.rotation.z!==angleAtOne,'wheels roll');assert(!insert&&train.position.x===stop&&D(focus,ridge.hero.p)<.01,'platform and camera reset');
 if(process.argv.includes('--crates')){
  const b=scenery.find(b=>b.kind==='crate');
  blastScenery(groundV(b.x,b.z));
  assert(b.destroyed&&b.rubble.children.length===20,'splintered slats');
  tick(3);
  assert(b.rubble.children.every(m=>m.position.y<.45)&&!hit(b.x,b.z),'passable wreckage');return
 }
 if(process.argv.includes('--kit')){
  const h=ridge.hero;
  for(const u of units)if(u.enemy)u.cd=10;
  h.p.copy(V(-31.5,-15.8));h.hp-=40;h.frags=0;
  tick(.8);assert(h.openCase&&h.kneel>.9&&!h.carbine.visible,'opening kit');
  tick(.7);assert(!h.openCase&&h.hp===h.max-5&&!h.frags,'HP only '+[h.openCase?.t,h.frags,h.hp,h.max]);return
 }
 if(process.argv.includes('--boxcar')){
  const h=ridge.hero;
  select([h]);h.p.copy(V(-34,29.1));
  const ground=V(-34,25.37);
  focus.copy(ground);camera();
  assert(Math.abs(Math.atan2(cam.position.x-focus.x,cam.position.z-focus.z)-Math.PI/90)<.0001,'camera offset');
  order(orderPoint(...at(ground)),null,false);tick(5);
  assert(!h.slot&&D(h.p,ground)<.15,'stay on ground by hopper '+h.p.toArray());
  const door=V(-34,25.12);
  order(door,null,false);tick(4);
  assert(h.slot?.full&&!h.slot.out&&D(h.p,door)<.15,'hold center of boxcar '+h.p.toArray());
  return
 }
 if(process.argv.includes('--hopper')){
  const h=ridge.hero,guest=operation.speaker;
  assert(!guest.root.visible,'hopper hidden behind door frame at spawn');
  assert(eggStatus().includes('0/2')&&route(h.p,V(-34,28.1)).at(-1).z>27,'hidden and accessible');
  h.p.copy(V(-33,29));h.frags=0;h.hp-=20;const hp=h.hp;tick(3);
  const gap=()=>{guest.root.updateMatrixWorld(true);return guest.arms[0].elbow.localToWorld(new T.Vector3(0,-.4,0)).distanceTo(guest.head.localToWorld(new T.Vector3(-.15,.24,.17)))};
  assert(guest.root.visible&&eggStatus().includes('1/2')&&guest.line.until>clock,'awake and talking');
  assert(gap()>.5,'arms at rest before the salute '+gap());
  tick(5);assert(gap()<.14,'salute '+gap());tick(4);assert(gap()>.5,'back to rest');
  assert(!h.frags&&h.hp===hp&&!scene.getObjectByName('Hopper supplies'),'no early supplies');return
 }
 // The safe over Stores: locked until the man in the boxcar gives the numbers. Then the toy train
 // inside scouts, gets noticed, gets shot, and stays out of closed buildings.
 if(process.argv.includes('--safe')){
  const h=ridge.hero,t=toyTrain,stores=houses.find(H=>H.name==='STORES'),go=()=>{camera();operation.toggleGate()};
  for(let i=units.length;i--;)if(units[i].enemy){scene.remove(units[i].root,units[i].circle);units.splice(i,1)}
  select([h]);h.p.copy(V(19.3,27.5));for(const u of team())if(u!==h)u.p.copy(V(-30+units.indexOf(u),34));
  assert(!t.owned,'nothing found yet');go();tick(22);
  assert(storeyOf(h.p)===stores.up&&h.line?.text.startsWith('Locked')&&!t.owned&&!h.openCase,'tried the locked safe '+[h.p.toArray(),h.line?.text]);
  const medic=team().find(u=>u!==h);medic.p.copy(V(-33,29));tick(14);
  assert(operation.objectives().optional.some(o=>o&&/4-0-4/.test(o[0])&&!o[1]),'combination in the log');
  go();tick(9);assert(t.owned&&eggStatus().includes('2/2')&&operation.objectives().optional[1][1],'train found '+eggStatus());
  assert(alive(h)&&!h.openCase&&h.carbine.visible,'back on his feet');
  trainKey();assert(!t.out,'not from upstairs');
  select([medic]);medic.path=[];medic.p.copy(V(-24,29));trainKey();tick(1.5);assert(t.out&&t.on&&!chosen().length&&medic.carbine.visible,'set down');
  driveTrain(V(0,29));tick(9);assert(D(t.p,V(0,29))<.1,'drives '+t.p.toArray());
  const far=fieldUnit('rifle',11,29,true,Math.PI/2);far.holdFire=true;tick(.2);
  assert(far.root.visible&&inTeamSight([],far.p,far)&&!inTeamSight([],V(30,29)),'scouts, but not far');
  for(const o of stores.doors)assert(!o.open,'doors shut');driveTrain(V(stores.x,stores.z+1));tick(9);assert(!inFootprint(stores,t.p),'cannot open doors '+t.p.toArray());
  select([medic]);medic.p.copy(V(t.p.x-4,t.p.z+2));far.p.copy(V(-38,-38));liftTrain();tick(5);assert(!t.out&&!medic.openCase,'picked up');
  trainKey();tick(1.5);const a=V(t.p.x,t.p.z);far.holdFire=false;for(let i=0;i<12;i++){const p=V(a.x+6*Math.sin(i),a.z+6*Math.cos(i));if(clear(p,a,.29)){far.p.copy(p);break}}far.ammo=30;medic.p.copy(V(-30,34));h.hp=h.max;
  let n=0;for(;n<900&&t.out;n++)tick(1/30);assert(!t.out&&t.lost&&n>60,'noticed, then shot after '+[n/30,far.p.toArray(),t.p.toArray()]);assert(far.forced!==t&&far.turnTo==null,'lets it go');
  select([medic]);trainKey();tick(1.5);assert(!t.out,'one a mission');return
 }
 // The freight platform: up every flight, all the way round, and fire across its edge.
 if(process.argv.includes('--platform')){
  for(let i=units.length;i--;)if(units[i].enemy){scene.remove(units[i].root,units[i].circle);units.splice(i,1)}
  const h=ridge.hero,rest=team().filter(u=>u!==h),deck=heightAt(24,-22.4),put=(u,x,z)=>{takeControl(u);u.slot=null;u.path=[];u.p.copy(groundV(x,z))};
  assert(deck>1&&heightAt(30,-6)===0,'raised deck '+deck);rest.forEach((u,i)=>put(u,-30+i,34));
  for(const [name,x,z] of [['west',15,-18.3],['truck side',21.3,-7],['east end',38.2,-7]]){
   put(h,x,z);let last=h.p.y,jump=0;select([h]);order(groundV(26,-22.2),null,false);
   for(let i=0;i<600;i++){tick(1/30);jump=Math.max(jump,Math.abs(h.p.y-last));last=h.p.y}
   assert(D(h.p,V(26,-22.2))<1.2&&Math.abs(h.p.y-deck)<.01,name+' stairs '+h.p.toArray());assert(jump<.12,name+' climbs smoothly '+jump)
  }
  for(const [x,z] of [[34,-22.4],[38.7,-17],[33,-13.2],[21,-14],[21,-22.5]]){order(groundV(x,z),null,false);for(let i=0;i<540;i++){tick(1/30);assert(h.p.y>deck-.01,'stays on the deck '+h.p.toArray())}assert(D(h.p,V(x,z))<1.2,'round the shed '+[x,z]+' at '+h.p.toArray())}
  // Nobody steps off the edge or up the side. The way on or off is the stairs.
  assert(!clear(V(27,-13),V(27,-10))&&!clear(V(16,-22.4),V(21,-22.4))&&!clear(V(18.4,-15.6),V(18.4,-18)),'edges hold');
  for(const [mx,mz,ex,ez] of [[21,-15,16,-7],[16,-7,21,-15],[28,-6,28,-13.2],[28,-13.2,28,-6]]){
   put(h,mx,mz);h.root.rotation.y=Math.atan2(ex-mx,ez-mz);h.ammo=30;const foe=fieldUnit('rifle',ex,ez,true);foe.holdFire=true;foe.hp=foe.max=60;h.hp=h.max;
   let n=0;for(;n<900&&alive(foe);n++)tick(1/30);assert(!alive(foe),'hits across the edge '+[mx,mz,ex,ez]);
   for(let i=units.length;i--;)if(units[i].enemy){scene.remove(units[i].root,units[i].circle);units.splice(i,1)}
  }
  return
 }
 // The walk tests the objectives. An unlucky seed must not kill the Commander, whom the boarding needs.
 ridge.hero.hp=ridge.hero.max=600;
 status('deployed');
 move(team(),west?-15:14,west?12:12,15);status('first');
 move(team(),...a,20);status('station A');
 tick(9);status('patrol');
 if(west){
  move(team(),-31.5,-15.4,14);
  assert(operation.objectives().optional[0][1],'medical case opened');
  move(team(),-15,-16,12);select([ridge.hero]);useCigar();tick(8);move(team(),0,-19,14)
 }else move(team(),1,-6,17);status('center');
 move(team(),...b,24);status('station B');
 move(team(),4,-18,17);status('yard');
 move([ridge.hero],5,-21.7,18);status('train');
 assert(ridge.hero.root.visible&&ridge.hero.p.y>1.2&&D(ridge.hero.p,V(train.position.x+.36,-26))<.4,'Commander aboard');
 assert(operation.result==='Freight 404 recovered',operation.result||'failed extraction')
}

