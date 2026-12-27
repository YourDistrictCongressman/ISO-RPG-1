function check(){
 const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
 const tick=seconds=>{for(let i=0;i<seconds*30&&!ended;i++)update(1/30)};
 const move=(list,x,z,secs)=>{select(list);order(V(x,z),null,false);tick(secs)};
 const status=label=>console.log(label,Math.round(clock),team().map(u=>u.role[0]+Math.round(u.hp)).join(' '),units.filter(u=>u.enemy&&alive(u)).length,operation.markers().map(m=>m[2]).join(' '),ridge.hero.p.toArray().map(Math.round));
 const west=process.argv.includes('--west');
 const a=west?[-21,3]:[21,-7],b=west?[21,-7]:[-21,3];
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
  h.p.copy(V(-28,-11.8));h.hp-=40;h.frags=0;
  tick(.8);assert(h.openCase&&h.kneel>.9&&!h.carbine.visible,'opening kit');
  tick(.7);assert(!h.openCase&&h.hp===h.max-5&&!h.frags,'HP only '+[h.openCase?.t,h.frags,h.hp,h.max]);return
 }
 if(process.argv.includes('--boxcar')){
  const h=ridge.hero;
  select([h]);h.p.copy(V(-24,26));
  const ground=V(-24,22.22);
  focus.copy(ground);camera();
  assert(Math.abs(Math.atan2(cam.position.x-focus.x,cam.position.z-focus.z)-Math.PI/90)<.0001,'camera offset');
  order(orderPoint(...at(ground)),null,false);tick(5);
  assert(!h.slot&&D(h.p,ground)<.15,'stay on ground by hopper '+h.p.toArray());
  const door=V(-24,21.97);
  order(door,null,false);tick(4);
  assert(h.slot?.full&&!h.slot.out&&D(h.p,door)<.15,'hold center of boxcar '+h.p.toArray());
  return
 }
 if(process.argv.includes('--hopper')){
  const h=ridge.hero,guest=operation.speaker;
  assert(!guest.root.visible,'hopper hidden behind door frame at spawn');
  assert(eggStatus().includes('0/1')&&route(h.p,V(-24,25)).at(-1).z>24,'hidden and accessible');
  h.p.copy(V(-23,25.9));h.frags=0;tick(1.25);
  const pack=scene.getObjectByName('Hopper supplies');
  assert(guest.root.visible&&eggStatus().includes('1/1')&&pack.visible&&pack.position.y>1,'supply drop');
  tick(1.5);
  guest.root.updateMatrixWorld(true);
  const hand=guest.arms[0].elbow.localToWorld(new T.Vector3(0,-.4,0));
  assert(pack.position.y===0&&hand.distanceTo(guest.head.localToWorld(new T.Vector3(-.15,.24,.17)))<.14,'salute after landing');
  h.p.copy(pack.position);tick(.7);assert(pack.parent&&!pack.userData.contents.visible&&h.frags===fragLimit(h),'collected');
  h.frags=0;tick(4);assert(!h.frags&&pack.userData.lid.rotation.x<-1.8,'once only');return
 }
 status('deployed');
 move(team(),a[0]*.7,11,12);status('first');
 move(team(),...a,16);status('station A');
 tick(9);status('patrol');
 if(west){
  move(team(),-28,-11.4,12);
  assert(operation.objectives().optional[0][1],'medical case opened');
  move(team(),-15,-13.4,10);select([ridge.hero]);useCigar();tick(8);move(team(),0,-13,12)
 }else move(team(),1,-4,14);status('center');
 move(team(),...b,19);status('station B');
 move(team(),4,-12,13);status('yard');
 move([ridge.hero],5,-15.7,16);status('train');
 assert(ridge.hero.root.visible&&ridge.hero.p.y>1.2&&D(ridge.hero.p,V(train.position.x+.36,-20))<.4,'Commander aboard');
 assert(operation.result==='Freight 404 recovered',operation.result||'failed extraction')
}

