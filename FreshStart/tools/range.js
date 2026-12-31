function check(){
 const assert=(v,msg)=>{if(!v)throw Error(msg)};
 const tick=n=>{while(n--)update(1/30)};
 if(process.argv.includes('--neighbors')){
  tick(3);
  assert(neighbors.length===10+navyLooks.length,'campaign visitors');
  assert(new Set(neighbors.map(n=>n.name)).size===neighbors.length,'distinct labels');
  for(const {name,root} of neighbors)assert(name&&root.visible&&root.parent===scene&&root.position.length()<65,'placed '+name);
  return
 }
 if(process.argv.includes('--zoo')){
  // Every kind of animal: shot by the zoo's rifleman, blown up, then back again after a reset.
  const kinds=['cow','dog','bigfoot','fish','frog','pelican','crab'],of=k=>zoo.animals.filter(t=>t.label===k),run=(n,until)=>{for(let i=0;i<n*30&&!until?.();i++)tick(1);return !until||until()};
  openDrill(zoo,true);const first=zoo.animals.length,all=awebos.length,own=()=>scene.children.filter(o=>D(o.position,V(zoo.x,zoo.z))<20&&!effects.some(e=>e.m===o)).length,objects=own();run(20);
  for(const k of kinds)assert(of(k).length,'no '+k);
  for(const t of zoo.animals)assert([t.p.x,t.p.y,t.p.z].every(Number.isFinite)&&t.hp===t.max,'lost '+t.label);
  for(const k of kinds){
   openDrill(zoo,true);run(1);const u=zoo.units[0];
   const shown=()=>of(k).find(t=>t.hp&&t.root.visible&&t.p.y<3);let prey=shown();
   assert(run(60,()=>{if(!prey.hp)return true;if(!u.forced){prey=shown()||prey;select([u]);forceOrder([u],prey)}return false}),k+' outlived the rifleman');
   run(4);assert(zoo.animals.every(t=>[t.p.x,t.p.y,t.p.z,t.root.rotation.z].every(Number.isFinite)),k+' fell apart');
   openDrill(zoo,true);run(1);prey=of(k).find(t=>t.root.visible&&t.p.y<3);detonate(prey.p.clone().add(V(.5,.4,.1)),null,false,zoo);assert(!prey.hp,k+' outlived a grenade');run(4)
  }
  // The player's own throw, into the middle of the pond.
  openDrill(zoo,true);run(1);toggleThrow();tick(32);order(V(zoo.pond.x,zoo.pond.z),null,false);assert(run(12,()=>of('frog').concat(of('fish')).some(t=>!t.hp)),'the pond keeps grenades out');
  assert(zoo.units[0].frags===fragLimit(zoo.units[0]),'grenades run out');
  openDrill(zoo,true);assert(zoo.animals.length===first&&zoo.animals.every(t=>t.hp===t.max)&&awebos.length===all,'reset');
  // The Reset on the ground stays up while the zoo is open.
  zoo.animals[0].hp=0;const down=zoo.animals[0],rx=clamp(at(V(zoo.x,zoo.z+8.7))[0],86,width*.5)+45;
  assert(Array.from({length:Math.ceil(height/10)},(_,i)=>10*i).some(y=>drillLabels({x:rx,y}))&&!zoo.animals.includes(down)&&activeDrill===zoo,'no Reset by the zoo');
  run(9);openDrill(zoo,true);assert(own()<objects+12,'reset leaves '+(own()-objects)+' things behind');
  const t0=performance.now();for(let i=0;i<300;i++)zooTick(1/60);console.log('zoo ok, '+first+' animals',((performance.now()-t0)/300).toFixed(3)+' ms a frame');return
 }
 if(process.argv.includes('--scenery')){
  for(const kind of ['pear','stalk','stone']){
   const b=scenery.find(o=>!o.destroyed&&(kind==='stone'?o.stones:o.cactus===kind));
   assert(b?.instances.length,'registered '+kind);
   blastScenery(groundV(b.x,b.z),kind==='stone');
   assert(b.destroyed&&b.rubble.visible&&b.instances.every(({m,i})=>m.instanceMatrix.array[i*16+13]===-1000),'blast removes '+kind);
   setBroken(b,false);
   assert(b.instances.every(({m,i})=>m.instanceMatrix.array[i*16+13]>-100),'restore '+kind)
  }
  const {m,i}=looseStones.find(({m,i})=>m.instanceMatrix.array[i*16+13]>-100);
  const point=new T.Vector3().fromArray(m.instanceMatrix.array,i*16+12);
  blastScenery(point,false);
  assert(m.instanceMatrix.array[i*16+13]===-1000,'gravel cleared');
  return
 }
 if(process.argv.includes('--smoke')){
  // Out in the open on the empty side of the range, with the turret turned off the hull.
  const u=trainees.find(v=>v.tank),foe=units.find(v=>v.rangeBlue),at=(a,r)=>groundV(u.p.x+r*Math.sin(a),u.p.z+r*Math.cos(a));
  blocks.length=0;cells.clear();u.root.rotation.y=.4;u.turret.rotation.y=1.1;
  const yaw=1.5,seen=(a,r)=>[canSee(u,at(a,r)),canSee({...foe,p:at(a,r),exposed:null},u.p)],both=(a,r,on,msg)=>assert(seen(a,r).every(v=>v===on),msg+' '+seen(a,r));
  select([u]);both(yaw,12,true,'open before');
  popSmoke();assert(screens.length===13,'laid');both(yaw,12,true,'canisters in the air');
  const version=sceneryVersion;for(let i=0;i<48;i++){clock+=1/30;screenTick()}
  assert(sceneryVersion>version,'outlines told');
  for(const a of [-1.5,-.8,0,.8,1.5])both(yaw+a,12,false,'hidden at '+a);
  for(const a of [2,Math.PI,-2])both(yaw+a,12,true,'open behind '+a);
  both(yaw,4,true,'inside the ring');
  assert(sightline(at(yaw,7),at(yaw,8.2),0),'arm\'s reach');
  assert(clear(u.p,at(yaw,12),0,true),'blasts pass');
  for(let a=0;a<6.28;a+=.05){
   const r=smokeEdge(u.p,Math.sin(a),Math.cos(a),14);
   assert(canSee(u,at(a,r-.05))&&(r===14||!canSee(u,at(a,r+.1))),'drawn edge matches at '+a)
  }
  popSmoke();assert(screens.length===13&&smokeLeft([u])>50,'cooldown');
  for(let i=0;i<460;i++){clock+=1/30;screenTick()}
  both(yaw,12,true,'cleared');assert(!screens.length,'gone');
  clock=u.smokeAt+.01;popSmoke();assert(screens.length===13,'reloaded');
  console.log('Smoke screen passed');return
 }
 if(process.argv.includes('--hits')){
  const u=trainees[0],b=u.bones;
  select([u]);
  for(const kneeling of [false,true]){
   if(kneeling)overwatch();
   tick(30);
   const elbow=worldPos(b['forearm.R']),across=elbow.clone().sub(worldPos(b.chest));
   const v=V(-across.z,across.x).normalize();
   const checkHit=(point,factor)=>assert(hitMultiplier(u,point.clone().addScaledVector(v,-.34),v)===factor,'multiplier '+factor+' kneeling '+kneeling);
   checkHit(worldPos(b.head).addScaledVector(Y,.12),1.2);
   checkHit(worldPos(b.chest),1);
   checkHit(elbow,.8);
   checkHit(worldPos(b['shin.R']),.8);
   const shooter=trainees.find(o=>o!==u&&o.role==='rifle');
   for(const [bone,offset,loss] of [['head',.145,32],['chest',0,27],['pelvis',-.2,22]]){
    const m=new T.Group();
    m.position.copy(worldPos(b[bone])).addScaledVector(Y,offset).addScaledVector(v,-.6);
    shots.push({u:shooter,forced:u,m,v:v.clone().multiplyScalar(60),ttl:.03});
    u.hp=u.max;tick(1);
    assert(u.max-u.hp===loss,bone+' damage '+(u.max-u.hp)+' kneeling '+kneeling)
   }
  }
  return
 }
 if(tutorial){
  assert(!flockPen.birds.length,'no flock in training');
  assert(course.slice(1).every(d=>d.units.length===d.red.length+d.blue.length),'staffed pens');
  assert(course.findIndex(d=>d.name==='Flanking')===course.findIndex(d=>d.name==='Suppression')-1&&!drills.some(d=>/Crossfire|Bounding/.test(d.name)),'Flanking comes right before Suppression');
  const log=()=>missionObjectives().main,h=ridge.hero;
  assert(log().length===course.length&&log().every(r=>!r[1]),'every drill is an objective');
  for(let i=0;!live&&i<550;i++)tick(1);
  assert(live===basics&&!reporting,'first sergeant');
  for(const queue of [false,true]){
   if(queue)beginDrill(basics);
   select([h]);tick(1);assert(basics.stage===1,'selected');
   order(practiceMark.position,null,queue);
   if(!queue)tick(80);
   const dummy=basics.target;assert(dummy.p.z<practiceMark.position.z&&rails.some(r=>r.x===basics.x&&r.z===basics.z-8),'right fenced pen');
   const hit=basicOrderAt(...pinPosition(dummy.p));
   assert(hit?.target===dummy,'attack label');
   order(hit.p,hit.target,queue);
   if(!queue)tick(150);
   order(exitMark.position,null,queue);
   for(let i=0;!basics.atExit&&i<450;i++)tick(1);
   assert(!basics.done&&h.hp===h.max/2&&trainingTip().includes('Press C'),'heal prompt');
   useCigar();tick(10);
   assert(h.recovery&&h.hp>h.max/2,'healing in progress');
   assert(basics.done&&basics.passed&&passed&&shotDone&&lesson===0,'move attack exit '+queue)
  }
  const home=focus.clone(),size=zoom;
  assert(expectedStaff()===course[1],'next instructor');
  tick(300);briefDrill(course[0]);assert(!insert,'waiting and wrong click stay quiet');
  h.p.copy(V(h.p.x,-6));tick(1);h.p.copy(course[0].guide.p);tick(1);
  assert(insert,'entered wrong zone');tick(26);
  assert(D(focus,course[1].guide.p)<.01,'camera on instructor');tick(40);
  assert(!insert&&focus.distanceTo(home)<.001&&zoom===size&&passed,'camera restored');
  tick(300);assert(!insert,'no repeat while staying inside');
  for(let n=1;n<course.length;n++){
   nextLesson();for(let i=0;reporting&&i<550;i++)tick(1);assert(!reporting&&lesson===n&&live===course[n],'arrival '+n);
   const d=activeDrill,original=d.units[0];original.hp=0;
   const [sx,sy]=at(V(d.x+5,d.z+6.5));
   assert(drillLabels({x:clamp(sx-79,86,width*.5)+45,y:clamp(sy,Math.min(208,height*.45),Math.max(height*.46,height*.72-74))}),'world reset');
   const [u,e,t]=d.units,name=d.name;
   assert(u!==original&&alive(u)&&!d.started,'retry '+name);
   assert(!passed,'locked '+name);
   tick(2);assert(!chosen().length,'nobody is picked for the player '+name);
   const ask=nextClick();assert(ask?.text==='CLICK'&&d.units.some(v=>!v.enemy&&D(v.p,ask.p)<.1),'arrow on a soldier '+name);
   assert(name==='Breach'?ask.also&&D(ask.also.p,ask.p)>1:!ask.also,'two choices only for the breach');
   if(!['Flanking','Suppression','Armor'].includes(name))select([u]);
   if(name==='Cover'){
    assert(d.props.length===2&&d.props[0].h<1.25&&d.props[1].h>1.35,'split cover');
    order(e.p,e,false);assert(!d.started,'must take cover first');
    const wall=d.props[0];order(V(wall.x,wall.z+.25),null,false);tick(100);
    assert(d.inCover&&!d.started,'in cover before engagement');order(e.p,e,false)
   }
   if(name==='Grenades'){toggleThrow();tick(32);order(V(d.x,d.z-2.88),null,false)}
   if(name==='Flanking'){
    select([e]);order(V(d.x+d.mark[0],d.z+d.mark[1]),null,false);
    assert(d.started,'starts with the flanking order');
    assert(e.slot?.b===d.props[3]&&protection(e.slot,t.p)&&!protection(t.slot,e.slot.p),'protected flank past enemy cover');
    for(let i=0;i<120&&!e.sheltered;i++)tick(1);
    assert(e.sheltered&&clear(sight(e),sight(t),0,true),'rifleman reaches flank with firing lane');
    const ammo=e.ammo;
    for(let i=0;i<60&&e.ammo===ammo;i++)tick(1);
    assert(e.sheltered&&e.ammo<ammo,'fires from flank cover')
   }
   if(name==='Overwatch')overwatch();
   if(name==='Extraction'){select([u]);order(V(d.x-2.2,d.z+4.6),null,false);assert(d.started,'auto-start on wounded move')}
   if(name==='Suppression'){
    select([e]);order(V(d.x+d.mark[0],d.z+d.mark[1]),null,false);assert(!d.started&&!e.path.length,'machine gunner first');
    select([u]);order(t.p,t,false);assert(d.started&&d.duel,'machine gunner opens the drill');
    tick(600);assert(u.hp===u.max&&t.hp===t.max&&suppressed(t)&&suppressed(u)&&d.moveNow&&trainingTip().startsWith('Select your rifleman'),'twenty seconds of misses '+[u.hp,t.hp,suppressed(t),suppressed(u)]);
    select([e]);order(V(d.x+d.mark[0],d.z+d.mark[1]),null,false);tick(1);assert(!d.duel&&e.path.length,'real fire once he moves');
    for(let i=0;i<200&&d.boundHP==null;i++){tick(1);assert(!e.fleeing&&e.hp>=65&&alive(t),'the push holds '+[e.hp,t.hp])}
    assert(d.boundHP>=65&&!protection(t.slot||{p:t.p,b:d.props[2],normal:V(0,-1)},e.p),'on his flank')
   }
   if(name==='Breach'){
    assert(!clear(sight(u),sight(t),0,true),'guard behind wall');
    select([u]);toggleThrow();tick(32);order(V(d.x,d.z+1),null,false);
    for(let i=0;i<100&&!d.started;i++)tick(1);
    assert(d.props[0].destroyed&&alive(t)&&!passed&&clear(sight(u),sight(t),0,true),'guard exposed after breach');
    assert(e.focus===t,'the tank turns on him too');u.holdFire=true
   }
   if(name==='Armor'){
    assert(!escortsReady(),'unassigned');
    select([u]);order(V(d.x,d.z-18),null,false);assert(!u.path.length,'wait for escort');
    for(const v of d.units.slice(1,4)){select([v]);order(u.p,null,false)}
    tick(100);assert(d.started&&escortsReady()===3,'attached');
    assert(u.protecting===3&&u.protectSpeed===infantrySpeed(e)&&u.protectSpeed<tankTopSpeed,'protection speed cap');
    select([u]);order(V(d.x,d.z-18),null,false)
   }
   for(let i=0;!passed&&i<1200;i++){tick(1);if(d.mopUp&&i%30===0){const men=d.units.filter(v=>!v.enemy&&!v.tank&&alive(v)&&v.role!=='medic'),foe=d.units.find(v=>v.enemy&&alive(v));select(men);if(foe){const go=nextClick();assert(!go||go.text==='RIGHT-CLICK','finish them '+name);order(foe.p,foe,false)}}}
   assert(d.units.every(v=>!v.enemy||!alive(v)),'nobody left standing '+name);
   console.log(name,passed,d.units.map(v=>v.hp));
   if(name==='Armor')assert(d.units.slice(4).every(v=>v.firstShot!=null)&&u.hp<u.max&&!u.guns.some(g=>g.userData.ventUntil>0),'live MGs and silent tank');
   assert(passed&&d.passed&&log().filter(r=>r[1]).length===n+1,'lesson '+name)
  }
  // Any drill can be played again without losing the finished course.
  for(const d of course){
   beginDrill(d);assert(!d.done&&log().every(r=>r[1]),'replay keeps progress '+d.name);
   if(d!==basics)assert(d.units.every(alive)&&selectableUnits().length===d.red.length,'fresh team '+d.name)
  }
  beginDrill(drills[1]);select([drills[1].units[0]]);toggleThrow();tick(32);order(V(drills[1].x,drills[1].z-2.88),null,false);tick(200);
  assert(drills[1].done&&chosen().length,'replayed and still in hand');
  select([drills[4].units[1]]);assert(activeDrill===drills[4]&&chosen().length===1,'take back an earlier team');
  return
 }
 assert(team().filter(u=>!u.station).length===13&&targets.length===26,'roster');
 if(process.argv.includes('--groups')){
  const [a,b,c]=trainees;
  select([a,b]);groupKey(1,true);select([c]);groupKey(1,false);
  assert(chosen().length===2&&a.selected&&b.selected,'group recall');
  damage(a,500,b.p,false,true);groupKey(1,false);
  assert(chosen().length===1&&b.selected,'group excludes casualties');return
 }
 if(process.argv.includes('--handoff')){
  const [a,b]=trainees.filter(u=>u.frags);
  select([a,b]);toggleThrow();tick(25);
  const first=thrower,near=a===first?b:a,stock=first.frags;
  first.p.copy(near.p).x-=14;
  const target=near.p.clone().add(V(0,-5));
  order(target,null,false);
  assert(thrower===near&&!first.toss&&near.toss.goal&&!near.toss.approach,'switch on click');
  const count=near.frags;tick(75);
  assert(first.frags===stock&&near.frags===count-1,'only correct grenade spent');return
 }
 if(process.argv.includes('--aid')){
  const [a,b,m,c]=trainees;
  a.hp=40;b.hp=60;c.hp=50;
  a.p.copy(m.p).add(V(0,-10));b.p.copy(m.p).add(V(0,2));
  select([m]);focus.copy(a.p);zoom=8;camera();
  const [x,y]=at(a.p,.95);pointer={x,y};hoverOrders();
  assert(outlined===a&&overlays.length&&skinWash.color.getHex()===0x62ffad,'green patient hover');
  pointer=null;assignMedic([m],a,false);hoverOrders();
  assert(outlined===a,'heal confirmation');
  assignMedic([m],c,true);assignMedic([m],b,true);hoverOrders();
  assert(outlined===b,'queued patient highlighted');
  c.hp=c.max;tick(40);hoverOrders();assert(!outlined,'heal confirmation ends');a.p.x+=2;
  for(let i=0;i<350&&!a.healed;i++)tick(1);
  assert(a.hp===70&&b.hp===60,'distant first');tick(300);
  assert(b.hp===60+.3*b.max&&!m.patients.length,'queue advances');
  assignMedic([m],a,false);order(m.p.clone(),null,false);assert(!m.patients.length,'override');return
 }
 if(process.argv.includes('--pens')){
  const [wall,test,splash]=drills.slice(7);
  assert(test.z>0&&splash.z>0&&wall.z<0,'armor tests on firing apron');
  assert(drills.every(d=>rails.some(r=>r.x===d.x&&r.z===d.z-(d.length?28:d.deep||8))),'fenced stations');
  openDrill(wall,true);select([wall.units[1]]);forceOrder(chosen(),{ground:true,p:V(wall.x,wall.z),hp:1,aimHeight:.6});tick(120);
  assert(wall.props[0].destroyed&&wall.started&&wall.units[0].ammo<capacity(wall.units[0])&&!alive(wall.units[2]),'tank opens firing lane');
  openDrill(test,true);const t=test.units.at(-1);
  select([test.units[7]]);order(t.p,t,false);tick(450);assert(!alive(t),'tank kill');
  openDrill(splash,true);const v=splash.units[5];order(v.p,v,false);tick(220);
  assert(!alive(v)&&splash.units.filter(u=>!alive(u)).length===1,'single volley');
  openDrill(splash,true);assert(splash.units.every(u=>u.hp===u.max),'reset');return
 }
 if(process.argv.includes('--flock')){
  const birds=scene.children.filter(o=>o.name==='Willow ptarmigan');
  assert(birds.length===12,'dozen');
  showFlock();const [u]=chosen(),goal=V(flockPen.x,flockPen.z);
  order(goal,null,false);let max=0;
  for(let i=0;i<450;i++){
   tick(1);
   assert(birds.every(b=>Math.abs(b.position.x-goal.x)<5&&Math.abs(b.position.z-goal.z)<4.6),'contained');
   max=Math.max(max,birds.filter(b=>['kick','peck','dash','rush','circle'].includes(b.userData.action)).length)
  }
  console.log('visitor',D(u.p,goal),'active',max);
  assert(D(u.p,goal)<.25&&u.hp===u.max&&max>=5,'harmless flock');return
 }
 if(process.argv.includes('--at-cover')){
  const shooter=trainees[12],d=drills[7],wall=d.props[0];
  openDrill(d,true);
  shooter.station=d;shooter.p.copy(V(d.x,d.z+6));shooter.root.rotation.y=Math.PI-.59;
  const probe=(gap,vy)=>{
   const m=prop(wall.x,wall.z+wall.d/2+gap,.15,.05,.05,.05,iron);
   shots.push({u:shooter,m,rocket:true,v:V(0,0,vy),ttl:.01});tick(1)
  };
  probe(.5,32);
  assert(wall.integrity===wall.durability,'no damage when a rocket expires');
  probe(weapons.shellRadius-.3,-32);
  assert(wall.integrity>0&&wall.integrity<wall.durability,'near miss damages cover with falloff');
  setBroken(wall,false);
  select([shooter]);focus.copy(V(d.x,d.z));camera();
  const [x,y]=at(focus,.7);
  assert(!forcePick(x,y,[trainees[0]])?.b,'rifle cannot demolish');
  assert(forcePick(x,y,[shooter])?.b===wall,'AT can pick cover');
  ready=true;canvas.onpointerdown({button:2,ctrlKey:true,clientX:x,clientY:y});
  assert(shooter.forced?.b===wall,'AT force order');
  for(let i=0;i<100&&!wall.destroyed;i++)tick(1);
  assert(wall.destroyed&&wall.rubble.visible&&!hit(wall.x,wall.z),'AT breaches cover');
  tick(1);assert(!shooter.forced&&shooter.reload,'release and reload');
  return
 }
 if(process.argv.includes('--armor-balance')){
  const d=drills[8];
  openDrill(d,true);
  const tank=d.units[0],blue=d.units.at(-1);
  select([tank]);order(blue.p,blue,false);
  for(const hp of [190,30,0]){
   for(let i=0;blue.hp>hp&&i<260;i++)tick(1);
   assert(blue.hp===hp,'salvo '+blue.hp)
  }
  for(const hp of [300,140,0]){
   const volley={target:tank,hits:new Map()};
   for(let i=0;i<2;i++)detonate(tank.p.clone(),blue,false,d,blue.p,volley);
   assert(tank.hp===hp,'return salvo '+tank.hp)
  }
  assert(drills.every(d=>outOfPlay(V(d.x,d.z))<-6),'A pen is outside the field');
  const splash=drills[9],p=V(splash.x,splash.z-4),origin=V(p.x,p.z+6);
  const [gun,...group]=splash.units;
  const volley={target:group[4],hits:new Map()};
  group[0].p.copy(p).add(V(0,-1.5));
  for(let i=0;i<2;i++)detonate(p,gun,false,splash,origin,volley);
  const losses=group.map(u=>100-u.hp);
  console.log(losses);
  assert(losses[1]===69&&losses[7]===35&&losses[3]===40&&losses[0]===38,'splash direction');
  return
 }
 if(process.argv.includes('--volley')){
  const d=drills[2],[mg,rifle,enemy]=d.units;
  const pair=target=>{
   const volley={target,hits:new Map()};
   for(let i=0;i<2;i++)detonate(target.p.clone(),enemy,false,d,null,volley)
  };
  rifle.p.copy(mg.p).add(V(.8,0));pair(mg);
  assert(mg.hp===20&&mg.stagger>clock&&rifle.hp>=60,'survive paired shells');
  rifle.hp=100;mg.hp=140;pair(rifle);
  assert(!alive(rifle)&&mg.hp>=100,'one direct casualty');
  const at=trainees[12],tank=targets[9];tank.p.copy(at.p).add(V(0,-6));
  select([at]);order(tank.p,tank,false);tick(71);
  console.log('tank',tank.hp,at.ammo);
  assert(tank.hp<=235&&at.reload,'penetration and reload');
  tick(140);assert(tank.hp<=80,'second rocket');
  return
 }
 if(process.argv.includes('--uniform')){
  const [scout,engineer]=trainees.slice(10);
  const at=trainees[12],has=(u,name)=>!!u.model.getObjectByName(name);
  function shoulderWidth(u){
   let outer=0;
   u.model.traverse(m=>{
    if(!m.isSkinnedMesh)return;
    const {position:p,uv}=m.geometry.attributes;
    for(let i=0;i<p.count;i++)if(Math.abs(uv.getY(i)*1024-409)<1&&uv.getX(i)<.64)outer=Math.max(outer,Math.abs(p.getX(i)))
   });
   return outer
  }
  // Everyone wears the Rifleman's body and its shoulder plates.
  const width=shoulderWidth(trainees[0]);
  assert(width>.26&&width<.36,'plate width '+width);
  assert(at.body,'rocket man');
  for(const i of [1,2,3,10,11])assert(trainees[i].body&&shoulderWidth(trainees[i])===width,'shared plates '+i);
  for(const i of [0,5]){
   const u=trainees[i];let tris=0;
   u.model.traverse(m=>{if(m.isMesh)tris+=(m.geometry.index?.count||m.geometry.attributes.position.count)/3});
   assert(has(u,'Rifle harness')&&tris<(kids?7942:6574)*1.16,'rifle loadout budget '+tris)
  }
  assert(has(scout,'Aviators'),'scout glasses');
  assert(has(scout,'Rifle harness')&&has(engineer,'Rifle harness'),'field straps');
  for(const side of ['L','R'])assert(engineer.bones['shin.'+side].getObjectByName('Knee guard'),'engineer knee '+side);
  assert(has(engineer,'Shell carrier')===!kids,'shell belt');
  assert(has(at,'Visor')&&has(at,'Bomb suit')&&!has(at,'Field harness'),'EOD gear');
  assert(has(trainees[1],'Bandolier')===!kids,'gunner belts');
  for(const [i,name] of [[0,'Rifle harness'],[2,'Aid satchel'],[3,'Dispatch case'],[10,'Trail pack'],[11,'Tool pack']])
   assert(has(trainees[i],name)&&!has(trainees[i],'Canvas roll'),'loadout '+name);
  assert(has(trainees[1],'Ammunition frame')===!kids&&has(at,'Rocket carrier')===!kids,'heavy packs');
  assert(trainees[2].model.getObjectByName('Field pack').scale.x===.8&&!has(trainees[2],'Aid roll'),'compact medic pack');
  assert(has(trainees[2],'Pistol grip')===!kids,'medic wrist');
  lightUp(at);assert(!at.smoke,'sealed EOD helmet');
  if(!kids){
   at.reload={start:clock,duration:reloadTime(at),wait:0};
   const start=clock;
   for(let i=0;i<=30;i++){
    clock=start+3.6*i/30;pose(at,null,false,1/30);
    if(i===15)assert(at.mag.visible&&at.carbine.position.z>.37,'clearance at loading pose')
   }
   assert(!at.reload&&at.ammo===1&&!at.mag.visible,'AT reload completed')
  }
  console.log('Uniforms passed');return
 }
 if(process.argv.includes('--specialists')){
  showBank(2);
  assert(rangeBank===2&&chosen().length===3,'specialists');
  const [scout,engineer]=trainees.slice(10);
  assert(visionRange(scout)===26,'scout');
  const tank=trainees[4];tank.p.copy(engineer.p).add(V(2,0));tank.hp=300;
  select([engineer]);serviceTeam();serviceTeam();assert(tank.hp===455,'service cooldown');
  for(const u of [scout,engineer]){
   select([u]);const t=targets[10+u.lane];order(t.p,t,false);
   // A Scout works the trigger slowly.
   for(let i=0;i<120&&t.hp;i++)tick(1);
   assert(!t.hp,'live lane '+u.role)
  }
  console.log('Specialists passed');return
 }
 if(process.argv.includes('--moving-fire')){
  for(const u of [...trainees.slice(0,4),...trainees.slice(10)]){
   const t=targets[trainees.indexOf(u)],yaw=u.root.rotation.y;
   u.moving=true;
   for(const angle of [110,-90,90,-110]){
    u.reload=null;u.ammo=capacity(u);
    const before=u.ammo;
    t.p.copy(u.p).add(V(7*Math.sin(yaw+angle*Math.PI/180),7*Math.cos(yaw+angle*Math.PI/180)));
    u.cd=0;
    for(let i=0;i<60&&u.ammo===before;i++){
     clock+=1/60;u.step=(u.step+.03)%1;pose(u,t,true,1/60)
    }
    assert((u.ammo<before)===(Math.abs(angle)===90)&&u.root.rotation.y===yaw,u.role+' moving angle '+angle)
   }
  }
  return
 }
 if(process.argv.includes('--rifles')){
  for(const u of trainees.slice(0,2)){
   const t=targets[u.lane],dt=1/60;
   u.cd=10;
   const frames=n=>{while(n--){clock+=dt;pose(u,t,false,dt)}};
   frames(60);
   const tip=worldPos(u.muzzle),axis=u.muzzle.getWorldDirection(new T.Vector3());
   u.cd=0;frames(2);
   assert(worldPos(u.muzzle).sub(tip).dot(axis)<-.015,'stock travels back');
   assert(axis.angleTo(u.muzzle.getWorldDirection(new T.Vector3()))<.02,'steady barrel');
   frames(32);assert(worldPos(u.muzzle).distanceTo(tip)<.002,'recovery')
  }
  const u=trainees[0],home=u.carbine.position.clone(),z=u.bolt.position.z;
  for(const ammo of [1,0]){
   u.ammo=ammo;startReload(u);
   const sampleAt=f=>{clock=u.reload.start+u.reload.duration*f;pose(u,null,false,.02)};
   sampleAt(.86);
   assert(ammo?u.bolt.position.z===z:u.bolt.position.z<z-.07&&u.gripRest,'right hand rack on empty');
   sampleAt(1);
   assert(!u.reload&&u.bolt.position.z===z&&home.distanceTo(u.carbine.position)<1e-6,'grip restored')
  }
  console.log('Rifle recoil and carbine reload passed');return
 }
 if(process.argv.includes('--radio')){
  const doc=trainees[7];select([doc]);doc.nextCall=0;doc.nextSmoke=100;
  tick(225);assert(doc.callTime>3&&!doc.carbine.visible&&doc.handset.parked.visible,'holster');
  const radio=doc.handset.radio,head=doc.bones.head;
  const crown=localPoint(head,V(0,0,.107));
  assert(localPoint(radio,V(.035,0,.425)).distanceTo(crown)>.22,'extended antenna clear of head');
  const p=doc.p.clone();order(p.clone().add(V(0,2)),null,false);
  tick(8);assert(doc.returnCall&&D(p,doc.p)>.03,'stow on move');
  tick(35);assert(!doc.callTime&&doc.carbine.visible&&!doc.handset.parked.visible,'draw');
  const attached=()=>doc.handset.radio.parent===doc.handset.sleeve&&doc.handset.sleeve.parent===doc.bones.pelvis&&doc.holster.parent===doc.bones.pelvis;
  assert(attached(),'stowed while walking');
  tick(60);doc.nextCall=0;doc.nextSmoke=200;tick(225);assert(doc.callTime,'second call');
  assert(localPoint(radio,V(0,.039,.059)).distanceTo(localPoint(head,V(.116,.009,.079)))<.025,'speaker against ear');
  tick(360);assert(!doc.callTime&&attached(),'stowed after full call');
  order(p,null,false);tick(18);assert(attached()&&doc.moving,'walking after full call');
  console.log('Medic radio passed');return
 }
 if(process.argv.includes('--remains')){
  const v=targets.find(u=>u.rangeBlue&&!u.tank&&!u.endurance);
  damage(v,160,trainees[0].p);tick(30*15);
  const hat=effects.find(e=>e.region==='helmet');
  console.log('straps',hat?.straps?.length,'rest',hat?.rest);
  assert(hat?.rest&&hat.straps.length>=2&&v.root.parent===scene&&rangeRemains.includes(v),'resting helmet and body');
  for(const u of trainees.slice(0,4))ejectCase(u,V(0,1));
  tick(90);assert(!airborne.length&&brassBatches.get(null)[0].count===4,'spent cases');
  changeMode(true);assert(!brassBatches.size&&!rangeRemains.length,'cleanup');return
 }
 if(process.argv.includes('--climb')){
  const d=drills[0];openDrill(d,true);
  function cross(u,goal){
   select([u]);order(goal,null,false);let lifted=0;
   for(let i=0;i<150;i++){tick(1);if(u.climb)lifted=Math.max(lifted,u.model.position.y)}
   console.log('lift',lifted,'remaining',D(u.p,goal));assert(lifted>.1&&D(u.p,goal)<.4,'clamber')
  }
  // They only climb when it is quicker than walking around, so start close to the wall.
  d.units[0].p.set(d.x,0,d.z+1.5);cross(d.units[0],V(d.x,d.z-1));
  const f=drills[1];openDrill(f,true);
  assert(!route(V(f.x,f.z+3),V(f.x,f.z-3)).some(p=>p.crossing),'full wall');
  // A taller wall, by someone outside any drill.
  trainees[0].p.copy(V(-17,-29.5));cross(trainees[0],V(-17,-32.4));return
 }
 if(process.argv.includes('--highlight')){
  const d=drills[0];openDrill(d,true);
  const [red,blue]=d.units;
  select([red]);confirmed=blue;confirmUntil=clock+.8;hoverOrders();
  assert(outlined===blue&&overlays.length,'live target highlighted');
  damage(blue,110,red.p);hoverOrders();
  assert(!overlays.length&&!outlined,'target cleared on death');
  if(!kids)assert(wounded.has(blue),'hit saved fabrics');
  tick(90);showBank(0);clock+=24;updateStains();hoverOrders();
  assert(wounded.has(blue)===!kids&&blue.settled,'correct stains after leaving drill');
  blue.model.traverse(m=>{if(m.isSkinnedMesh)assert(!m.material.emissive.getHex(),'stale targeting tint')});
  console.log('First drill target, death and delayed material restoration passed');return
 }
 if(process.argv.includes('--pen')){
  showPen();easeView(1);rotateCamera(1);camera();
  const s=penSnakes[1],den=s.pen[1];
  let last=null,tail=null;
  for(let i=0;i<200;i++){
   tick(1);
   if(!s.group.visible)continue;
   const front=s.head.position,end=s.rattle.position;
   if(last&&front.y>0&&end.y>0){
    assert(D(last,front)<.1&&D(tail,end)<.1,'discontinuous motion');
    for(let j=1;j<=s.rows;j++){
     const spacing=D(snakePoint(s,j-1),snakePoint(s,j));
     assert(spacing>.039&&spacing<.045,'spine spacing '+spacing)
    }
   }
   last=front.clone();tail=end.clone()
  }
  assert(s.curl===1&&s.track.b===den,'coiled beside saguaro');
  const tank=trainees[4];tank.p.copy(groundV(den.x+7,den.z));select([tank]);
  forceOrder([tank],{p:groundV(den.x,den.z),b:den,ground:true,hp:1,aimHeight:.5});tick(130);
  assert(den.destroyed&&den.rubble.visible&&s.down,'shell destroys den');
  for(const kind of ['pear','stalk']){
   const cactus=scenery.find(b=>b.cactus===kind);
   setBroken(cactus,true);
   assert(cactus.rubble.children.length>=2&&Number.isFinite(new T.Box3().setFromObject(cactus.rubble).min.y),'broken '+kind);
   setBroken(cactus,false)
  }
  assert(den.rubble.children.length===10&&den.rubble.children.every(m=>m.geometry.attributes.color),'saguaro sections');
  if(!kids){
   const parts=effects.filter(e=>e.snakePen);
   assert(!s.group.visible&&parts.length===5&&parts.every(e=>e.rest),'broken snake settles');
   blastScenery(s.target.p,true);
   assert(effects.filter(e=>e.snakePen).length===5,'no duplicate gibs');
   resetPen();tick(70);
   assert(!effects.some(e=>e.snakePen),'pieces cleared');
   hitSnake(s.target);tick(40)
  }
  const mid=25*s.n;
  assert((s.pos.getY(mid+s.n/2)>s.pos.getY(mid))===!kids,'belly orientation');
  assert(s.tongue.visible===!kids,'tongue after roll');
  resetPen();tick(70);
  assert(!s.head.rotation.z&&!s.tongue.rotation.x,'live pose restored');
  assert(!den.destroyed&&!den.rubble.visible&&penSnakes.every(v=>v.target.hp&&v.group.visible),'pen reset');
  console.log('Snake pen, spine spacing, saguaro destruction and reset passed');return
 }
 if(process.argv.includes('--falls')){
  const d=drills[0],results=[];
  for(const fps of [30,60,144])for(const [i,clip] of falls.entries()){
   openDrill(d,true);const u=d.units[1];
   damage(u,110,null);u.death=clip;u.walls=[];
   for(let n=0;n<=fps&&!u.settled;n++)fall(u,1/fps);
   const b=u.bones,ends=['head','hand.L','hand.R','foot.L','foot.R'].map(n=>worldPos(b[n]));
   assert(u.settled&&ends.every(v=>Number.isFinite(v.y)),'landed');
   assert(ends[1].y<.14||ends[2].y<.14,'low hand');
   if(!i)assert(ends[1].y<.1&&ends[2].y<.1,'both wrists down');
   if(fps===30)results.push(ends);
   else ends.forEach((p,j)=>assert(p.distanceTo(results[i][j])<.003,'stable at '+fps));
  }
  console.log('All three poses consistent at 30, 60 and 144 fps');return
 }
 if(process.argv.includes('--balance')){
  const d=drills[6];openDrill(d,true);
  const [t]=d.units;
  assert(weapons.tankDelay.every(v=>v===6)&&blastDamage(.65,true)===130&&blastDamage(2.5,true)===0&&blastDamage(2.5)>0,'separate blast radii');
  for(const [x,z,hp] of [[0,-1,111],[1,0,166],[0,1,221]]){
   const before=t.hp=t.max;
   detonate(t.p.clone().add(V(x,z)),null,false,d);
   assert(before-t.hp===hp,'grenade armor '+hp)
  }
  openDrill(d,true);
  const group=d.units.slice(1,4);
  select(group);toggleSpread();
  assert(group.every(u=>u.slot?.escort&&u.spreadOut),'keep escorts');
  order(V(d.x,d.z-8),null,false);tick(165);
  for(const a of group)for(const b of group)if(a!==b)assert(D(a.p,b.p)>2.5,'spread move');
  toggleSpread();assert(group.every(u=>!u.spreadOut),'compact');
  toggleSpread();tick(45);assert(group.every(u=>!u.path.length),'idle dispersal');
  order(d.units[4].p,d.units[4],false);
  const goals=group.map(u=>u.path.at(-1));
  assert(goals.every(p=>p&&goals.every(q=>p===q||D(p,q)>2.5)),'spread attack');
  console.log('Armor and spacing passed',kids);return
 }
 if(process.argv.includes('--aim')){
  const d=drills[5];
  for(const fps of [60,90,144,240])for(const i of [2,3]){
   openDrill(d,true);const [a]=d.units;select([a]);tick(30);
   order(d.units[i].p,d.units[i],false);
   for(let n=0;n<fps*1.6;n++)update(1/fps);
   assert(a.ammo<=44,'aim at '+fps+' fps, target '+i)
  }
  return
 }
 if(process.argv.includes('--bounding')){
  const d=drills[5];openDrill(d,true);
  const [mg,runner,a,b]=d.units;
  assert(mg.role==='gunner'&&runner.role==='rifle'&&a.role==='gunner'&&b.role==='gunner','bounding team');
  startDrill(d);
  for(let j=0;j<55&&!(suppressed(a)&&suppressed(b));j++)tick(1);
  assert(suppressed(a)&&suppressed(b)&&!d.coveredBound,'burst before move');
  assert(chosen().length===1&&chosen()[0]===runner,'runner selected');
  tick(30);order(V(d.x+d.mark[0],d.z+d.mark[1]),null,false);
  for(let i=0;i<100&&d.boundHP==null;i++)tick(1);
  assert(alive(a)&&alive(b),'defenders survive a one-second delay and crossing');
  assert(d.boundHP>0&&d.coveredBound,'forward cover');
  console.log('Forward cover',d.boundHP,drillResult(d));
  openDrill(d,true);
  const [gun,,enemy]=d.units;
  const round=()=>({u:gun});
  const start=gun.p.clone().addScaledVector(Y,1.15),end=enemy.p.clone().addScaledVector(Y,1.15);
  const one=round();
  for(let j=0;j<5;j++)suppressAlong(one,start,end);
  assert(!suppressed(enemy),'one projectile');
  suppressAlong(round(),start,end);suppressAlong(round(),start,end);
  assert(suppressed(enemy)&&enemy.hp===enemy.max,'near misses');
  tick(45);assert(!suppressed(enemy),'recover');return
 }
 if(process.argv.includes('--bags')){
  for(const lane of [1,6]){
   const u=trainees[lane],board=targets[lane+10];
   select([u]);overwatch();tick(90);
   assert(!u.slot&&!u.lean&&u.kneel===1&&baseSpread(u)===handling.crouchSpread,'steady open overwatch');
   if(lane===6)deployBags();
   order(board.p,board,false);
   for(let j=0;j<60&&u.ammo===50;j++)tick(1);
   assert(u.ammo===49,'opening round');
   if(lane===1)deployBags();
   assert(u.focus===board&&u.slot?.b.sand,'target kept');
   let reload=false;
   for(let j=0;j<830&&alive(board);j++){
    tick(1);reload||=!!u.reload;
    assert(!u.lean,'steady fire')
   }
   assert(reload&&!alive(board)&&!u.focus,'endurance target');
   console.log('Sandbags lane',lane,'completed after reload')
  }
  return
 }
 if(process.argv.includes('--throwrange')){
  for(const [u,limit] of [[trainees[0],8.75],[trainees[3],12.5]]){
   select([u]);toggleThrow();tick(35);
   u.p.copy(V(-6,0));const goal=r=>u.p.clone().add(V(r,0));
   assert(previewThrow(u,goal(limit)).valid&&!previewThrow(u,goal(limit+.1)).valid,'preview');
   order(goal(limit+.1),null,false);assert(u.toss.approach,'approach over limit');cancelThrow();tick(22);toggleThrow();tick(35);
   order(goal(limit),null,false);assert(!grenading,'accept limit');tick(60)
  }
  console.log('Throw distances passed');return
 }
 if(process.argv.includes('--flash')){
  const guide=drills[0].guide,head=guide.bones.head;
  const outfit=guide.model.getObjectByName('Drill instructor');
  assert(outfit.isSkinnedMesh&&outfit.skeleton.bones.includes(head),'uniform rig');
  const before=head.getWorldQuaternion(new T.Quaternion());
  tick(90);
  assert(before.angleTo(head.getWorldQuaternion(new T.Quaternion()))>.02,'idle');
  for(const u of trainees.slice(0,5)){
   const tips=u.tank?u.guns:[u.muzzle];
   select([u]);order(targets[u.lane].p,targets[u.lane],false);
   // The barrel kicks after the shot, so note where the round left it.
   let left;const shoot=fire;fire=(...a)=>{left=a[2].clone();shoot(...a)};
   for(let j=0;j<160&&!shots.length&&!effects.some(e=>e.flare);j++)update(1/120);
   fire=shoot;const jets=effects.filter(e=>e.flare);
   assert(shots.length&&jets.length===(kids?0:tips.length),'jets '+u.role);
   if(!u.tank){
    const smoke=effects.filter(e=>e.wisp&&e.ttl>e.duration-.01);
    assert(smoke.length===(kids?0:machineGun(u)?1:2),'smoke '+u.role);
    assert(smoke.every(e=>e.m.position.distanceTo(left)<.02),'smoke origin')
   }
   for(const {m} of jets){
    const tip=m.parent;
    assert(tips.includes(tip)&&worldPos(m).distanceTo(worldPos(tip))<.0001,'bore');
    assert(m.getWorldDirection(V(0,0)).dot(tip.getWorldDirection(V(0,0)))>.999,'direction')
   }
   takeControl(u);u.focus=null;u.cd=2;tick(12);
   assert(jets.every(e=>!e.m.parent&&!effects.includes(e)),'retired')
  }
  console.log('Instructor and five firing lanes passed',kids);return
 }
 if(process.argv.includes('--wreck')){
  const d=drills[6];openDrill(d,true);
  const [t]=d.units,other=trainees[4],paint=other.body.children[0].material;
  const smoke=()=>effects.filter(e=>e.wreck===t&&e.kind==='soot').length;
  damage(t,600,null,true);tick(8);
  assert(t.hp===0&&t.settled&&other.body.children[0].material===paint,'single wreck');
  if(!kids)assert(t.turret.position.y>1.75&&smoke()&&t.body.children[0].material===burntArmor(),'kick');
  else assert(!smoke(),'sleep');
  tick(55);
  if(!kids)assert(t.turret.position.y<1.49&&t.cradle.rotation.x>0&&t.guns[0].parent.position.z!==t.guns[1].parent.position.z,'collapse');
  changeMode(!kids);tick(10);assert(t.model.visible&&(kids?!smoke():smoke()),'swap');
  changeMode(!kids);tick(40);
  const burning=()=>effects.some(e=>e.wreck===t&&e.kind==='flame');
  assert(burning()===!kids,'early fire');tick(810);assert(!burning(),'fire out');
  tick(847);
  assert(kids?!smoke():smoke(),'minute plume');tick(960);assert(kids?!smoke():smoke(),'thin plume');tick(910);assert(!smoke(),'smoke end');
  console.log('Wreck passed',kids);return
 }
 if(process.argv.includes('--centerline')){
  const d=drills[6];openDrill(d,true);startDrill(d);
  const [tank,l,r,c,e,w]=d.units;
  e.p.copy(tank.p).add(V(0,-6.5));e.hp=1000;e.holdFire=true;w.lost=true;
  tick(85);assert(l.ammo<14&&r.ammo<14&&c.ammo===15&&e.hp<900,'fire around armor');
  e.lost=true;tick(75);
  assert([l,r].every(v=>!v.slot.offset&&D(v.p,v.slot.p)<.15&&!v.lean),'return behind tank');
  console.log('Centerline and withdrawal passed');return
 }
 if(process.argv.includes('--escort')){
  const d=drills[6];openDrill(d,true);
  const [t,a,b,c]=d.units;
  const move=(list,p)=>{select(list);order(p,null,false)};
  const rear=u=>u.slot?.b.tank===t&&u.sheltered;
  tick(30);assert(rear(a)&&rear(b)&&rear(c)&&c.slot.center,'initial shields');
  move([t,a,b,c],V(d.x,d.z-18));
  let min=Infinity,protectedFrames=0;
  for(let j=0;j<285;j++){
   tick(1);min=Math.min(min,D(t.p,a.p),D(t.p,b.p));
   assert(t.velocity<=infantrySpeed(a)+.001,'match escort pace');
   if(rear(a)&&rear(b)&&rear(c)&&c.duck>.8&&a.duck>.8&&b.duck>.8)protectedFrames++
  }
  console.log('advance',min,protectedFrames,t.p,a.p,b.p);
  assert(a.ammo===15&&b.ammo===15,'no blind fire');
  assert(protectedFrames>150&&min>2.5&&D(t.p,V(d.x,d.z-18))<.2,'escort');
  move([t],V(d.x+5,d.z-18));
  for(let j=0;j<160;j++){tick(1);assert(Math.min(D(t.p,a.p),D(t.p,b.p))>=2.52,'track clearance')}
  assert(rear(a)&&rear(b)&&rear(c),'corner recovery');
  move([a],V(d.x-5,d.z-14));tick(100);assert(!a.slot&&rear(b),'override');
  assert(coverPlan(t.p,[a])[0]?.escort,'preview');move([a],t.p);tick(120);
  assert(rear(a)&&rear(b),'rejoin');
  move([c],V(d.x+4,d.z-12));tick(100);
  assert(!c.slot&&rear(a)&&rear(b),'center released');
  assert(coverPlan(t.p,[c])[0]?.center,'center available');
  move([c],t.p);tick(120);
  assert(rear(c)&&c.slot.center,'center rejoin');damage(t,600,null,true);tick(2);
  assert(!rear(a)&&!rear(b)&&!rear(c),'release');
  openDrill(d,true);startDrill(d);
  const [tank,l,r]=d.units;
  // Drive past the normal stop so both rifles have time to acquire targets in motion.
  move([tank],V(d.x,d.z-22));
  tick(60);assert(Math.abs(tank.velocity-2.25)<.01,'heavy start');
  tick(60);assert(Math.abs(tank.velocity-infantrySpeed(l))<.01,'tank-only selection still protects');
  const movingShots=new Set();
  for(let j=0;j<190;j++){
   const before=[l.ammo,r.ammo];tick(1);
   for(const [i,u] of [l,r].entries())if(u.ammo<before[i]&&tank.velocity>.5&&u.moving&&u.sheltered)movingShots.add(u);
  }
  assert(movingShots.size===2,'both escorts fire on the move: '+movingShots.size);
  // Beside the wider hull a man steps out farther to fire, and needs a moment to come back in.
  tick(20);
  assert(!tank.velocity&&D(tank.p,V(d.x,d.z-22))<.05&&l.sheltered&&r.sheltered,'braking and regroup');
  console.log('fight',d.units.map(u=>u.hp),l.ammo,r.ammo);
  const [,,,middle,left,right]=d.units;
  assert(middle.slot?.center&&middle.kneel===1&&!middle.lean&&middle.ammo===15,'center stays down');
  assert(tank.hp<tank.max&&l.ammo<14&&r.ammo<14,'both escorts return fire');
  select([l]);order(left.p,left,false);
  assert(l.slot?.b.tank===tank&&l.focus===left,'fire order keeps formation');
  const start=left.p.clone().addScaledVector(Y,1.09);
  const end=l.p.clone().addScaledVector(Y,1.09);
  const front=armorHit(start,end,left);
  assert(front?.tank===tank&&front.point.z<tank.p.z,'first point on front armor');
  assert(armorHit(end,start,l)?.tank===tank,'no shooting through friendly armor');
  assert(!armorHit(start.clone().addScaledVector(Y,2),end.clone().addScaledVector(Y,2),left),'high shot clears');
  left.p.copy(tank.p).add(V(-6,2));right.p.copy(tank.p).add(V(6,2));
  assert(clearArmor(left,l)&&clearArmor(r,right),'flanks exposed');
  select([middle]);order(left.p,left,false);
  tick(70);
  assert(middle.slot?.center&&middle.ammo===15,'center holds fire on clear flank');
  assert(l.ammo<15||r.ammo<15,'return fire from clear angle');
  console.log('Escort passed',kids);return
 }
 if(process.argv.includes('--compare')){
  const d=drills[0],n=+process.argv[4]||100;
  for(const cover of [false,true]){
   const stats={red:0,blue:0,draw:0,sameFrame:0,firstWins:0,redHP:0};
   for(let i=0;i<n;i++){
    seed=3907+i*15879;
    coverTrial(cover);
    const [r,b]=d.units;
    let first=null;
    for(let f=0;f<160&&alive(r)&&alive(b);f++){
     tick(1);
     if(!first&&(r.ammo<15||b.ammo<15))first=r.ammo===b.ammo?'same':r.ammo<b.ammo?r:b
    }
    tick(4);
    if(first==='same')stats.sameFrame++;
    else if(first&&alive(first))stats.firstWins++;
    stats[alive(r)?'red':alive(b)?'blue':'draw']++;
    stats.redHP+=Math.max(0,r.hp);
   }
   stats.redHP/=n;
   console.log(cover?'wall':'open',JSON.stringify(stats))
  }
  return
 }
 if(process.argv.includes('--duel')){
  const d=drills[0];
  for(const covered of [false,true]){
   let wins=0,ties=0,red=0,blue=0;
   for(let i=0;i<16;i++){
    coverTrial(covered);
    const [r,b]=d.units;
    assert(r.hp===100&&b.hp===100&&bulletDamage(r,false)===weapons.rifle[0]&&bulletDamage(b,false)===weapons.rifle[1],'same rifles as in the missions');
    seed=1234+i*15879;
    for(let f=0;f<240&&alive(r)&&alive(b);f++)tick(1);
    tick(4);
    red+=Math.max(0,r.hp);blue+=Math.max(0,b.hp);
    if(alive(r)&&!alive(b))wins++;
    if(alive(r)===alive(b))ties++;
   }
   console.log({covered,wins,ties,red:red/16,blue:blue/16})
  }
  return
 }
 if(process.argv.includes('--stains')){
  const d=drills[4];openDrill(d,true);
  const [u,partner,med,blue]=d.units;
  const hit=()=>damage(u,1,blue.p,false,false,u.bones['upper_arm.L'].getWorldPosition(V(0,0)));
  // Sample before live drill fire can also wound the control soldier.
  select([u]);order(V(d.x-2.2,d.z+4.6),null,false);tick(1);
  hit();
  if(kids){assert(!wounded.size,'no stains');console.log('Clean mode passed');return}
  assert(wounded.has(u)&&!wounded.has(partner),'individual hit');
  const first=u.stains.at(-1);
  startDrill(d);
  for(let i=0;i<150&&!u.healed;i++)tick(1);
  assert(u.healed&&first.treated!=null,'medic treats stain');
  hit();tick(40);
  assert(!first.mark.w&&u.stains.at(-1).mark.w>.8,'fresh hit after treatment');
  clock+=7;updateStains();assert(u.stains.at(-1).mark.w<=.5,'dry');
  clock+=16;updateStains();assert(wounded.has(u),'permanent');
  hit();changeMode(true);assert(!wounded.size,'switch mode');
  console.log('Hit, treatment, fresh hit, drying, persistence and mode switch passed');return
 }
 if(process.argv.includes('--force')){
  assert(drills.every(d=>d.guide&&d.units.length===d.red.length+d.blue.length),'populated stations');
  const d=drills[0];briefDrill(d);assert(d.guide.line?.text===d.tip,'instructor');
  const b=d.props[0];assert(hit(b.x,b.z)===b,'wall');
  const s=slots.find(s=>s.b===b);d.units[0].slot=s;
  detonate(V(b.x,b.z),null,false,d);
  assert(b.rubble?.visible,'rubble');
  assert(b.destroyed&&!hit(b.x,b.z)&&!d.units[0].slot&&b.meshes.every(m=>!m.visible),'destroy wall');
  openDrill(d,true);assert(!b.rubble.visible&&hit(b.x,b.z)===b&&b.meshes.every(m=>m.visible),'restore wall');
  const a=trainees[0],v=trainees[1];
  showBank(0);select([a]);tick(20);camera();
  const click=t=>{const [x,y]=at(t.p,1);canvas.onpointerdown({button:0,ctrlKey:true,clientX:x,clientY:y})};
  ready=true;click(v);assert(a.forced===v,'Ctrl click');
  tick(140);console.log('friendly',v.hp,a.ammo);assert(v.hp<=0&&!a.forced,'friendly fire');tick(220);
  assert(trainees[1]!==v&&trainees[1].hp===140,'trainee reset');
  const r=trainees[2];
  rangeSnake.group.visible=false;rangeSnake.next=clock;focus.set(-14,0,8);tick(35);
  const route=rangeSnake.track;
  assert(route&&[route.a,route.b].every(b=>!b.destroyed&&['stone','brush'].includes(b.kind)),'shelters');
  const [px,pz]=route.path(route.length/2);
  r.p.copy(V(px,pz-4.3));r.path=[];r.root.rotation.y=-.59;camera();
  const t=rangeSnake.target;select([r]);const [x,y]=at(snakePoint(rangeSnake,25));
  canvas.onpointerdown({button:0,ctrlKey:true,clientX:x,clientY:y});assert(r.forced===t,'body click');
  tick(70);console.log('snake',t.hp,r.ammo,r.p.toArray(),t.p.toArray());
  assert(!t.hp&&rangeSnake.group.visible&&rangeSnake.down,'snake settles');
  assert(forcePick(x,y,[r])!==t,'cannot target fallen snake');
  const fallen=rangeSnake.group;tick(340);assert(fallen.visible&&fallen.parent===scene,'snake remains');
  if(!kids){
   blastScenery(t.p,false);
   assert(!fallen.visible&&effects.some(e=>e.snakePiece),'blast of old snake corpse')
  }
  const tank=trainees[4],bush=scenery.find(o=>o.kind==='brush'&&D(tank.p,o)<8&&D(tank.p,o)>5&&!o.destroyed);
  select([tank]);const target={p:V(bush.x,bush.z),b:bush,ground:true,hp:1,aimHeight:.2};
  forceOrder([tank],target);tick(95);
  assert(bush.destroyed&&!tank.forced,'tank barrage');
  console.log('Force and destruction passed');return
 }
 if(process.argv.includes('--calls')){
  openDrill(drills[4],true);
  const [w,ally,med,a,b]=drills[4].units;
  w.p.set(drills[4].x-4,0,-24);med.p.set(drills[4].x-3,0,-24);
  tick(9);
  assert(w.line?.text.includes('doc'),'request within medic sight');
  openDrill(drills[0],true);
  const [u,e]=drills[0].units;
  u.p.z=drills[0].z+8;
  tick(12);
  assert(D(u.p,e.p)>unitRange(u)&&u.line?.text.includes('spotted')&&!u.aware,'spotted without engagement');
  damage(u,9,e.p);tick(9);assert(u.line.text.includes('spotted'),'single hit');
  damage(u,9,e.p);tick(9);assert(u.line.text.includes(kids?'soaked':'hit'),'consecutive hits');
  console.log('Unengaged contact, consecutive hits and medic calls passed');return
 }
 if(process.argv.includes('--drills')){
  for(const d of drills.slice(0,7)){
   openDrill(d,true);tick(2);
   assert(chosen().length===d.red.length,'selection '+d.name);
   if(d===drills[0]){
    order(V(d.x,d.z+.7),null,false);tick(70);
    const u=d.units[0];
    assert(u.kneel===1&&u.sheltered&&!u.watch&&baseSpread(u)===handling.crouchSpread,'accurate low stance');
    startDrill(d);tick(70);
    console.log('cover',u.hp,d.units[1].hp);
    assert(d.units[1].hp<100,'shoot over low cover');
    openDrill(d,true);order(V(d.x+2.24,d.z+.75),null,false);tick(78);
    assert(corner(d.units[0]),'low corner');let min=1,max=0;
    for(let i=0;i<160;i++){tick(1);min=Math.min(min,d.units[0].lean);max=Math.max(max,d.units[0].lean)}
    assert(max>.98&&min<.1,'peek cycle');
    const soldier=d.units[0],anchor=soldier.bones['foot.L'],head=soldier.bones.head;
    soldier.peeking=false;soldier.peekAt=clock+10;tick(32);
    const foot=anchor.getWorldPosition(V(0,0)),start=head.getWorldPosition(V(0,0));
    soldier.peeking=true;tick(9);
    assert(soldier.lean<.5,'gradual lean');tick(20);
    assert(foot.distanceTo(anchor.getWorldPosition(V(0,0)))<.01,'planted foot');
    assert(start.distanceTo(head.getWorldPosition(V(0,0)))>.05,'upper body lean')
   }else if(d===drills[1]){
    assert(chosen().length===1,'solo thrower');toggleThrow();tick(32);
    const p=V(d.x,d.z-2.88);assert(previewThrow(thrower,p).valid,'throw arc');
    order(p,null,false);tick(30);
    assert(d.units.filter(u=>u.enemy).every(u=>u.hp<=0),'wall throw');
    assert(d.guide.line?.text.startsWith('There you go!'),'instructor praise');
    const parts=effects.filter(e=>e.debris);console.log('pieces',parts.length);
    if(!kids)assert(parts.filter(e=>e.region==='helmet').length===3,'three helmets');
    assert(kids?!parts.length&&effects.some(e=>e.water===2):parts.length>=15&&parts.every(e=>e.m.children[0].geometry.attributes.uv),'impact');
    if(!kids){
     tick(90);
     assert(parts.every(e=>e.rest&&Math.abs(e.m.position.y-supportHeight(e,e.m.quaternion))<.001),'ground contact');
     assert(effects.filter(e=>e.blood&&e.dry&&e.particles.length>10).length===3,'splatter');
    }else assert(!effects.some(e=>e.blood),'no blood');
    changeMode(!kids);assert(!effects.length,'clean effects');changeMode(!kids)
   }else{
    if(d===drills[3]){
     assert(!d.started&&!d.units[1].path.length,'wait for overwatch');
     overwatch();assert(d.started&&d.units[1].path.length===2,'patrol triggered');
    }
    if(d===drills[4]){
     select([d.units[0]]);order(V(d.x-2.2,d.z+4.6),null,false);tick(85)
    }
    if(d!==drills[3])startDrill(d);tick(55);
    console.log(d.name,drillResult(d),d.units.map(u=>u.hp));
    if(d===drills[2]){
     const [mg,flank,enemy]=d.units;
     assert(mg.role==='gunner'&&enemy.role==='gunner'&&flank.role==='rifle','crossfire roles');
     assert(mg.ammo<50&&enemy.ammo<50,'gunners exchange fire')
    }
    if(d===drills[3])assert(Number.isFinite(d.first),'timed first shot');
    if(d===drills[4]){tick(60);assert(d.units[0].healed,'rescue')}
    if(d===drills[6]){
     const t=d.units[0];assert(d.units.some(u=>u.slot?.b.tank===t),'tank cover');
     select([t]);order(V(d.x,d.z-1),null,false);tick(2);assert(d.units.filter(u=>u.slot?.b.tank===t).length===3,'triple escort')
    }
   }
   openDrill(d,true);assert(!d.started&&d.units.length===d.red.length+d.blue.length,'clean reset');clearDrill(d)
  }
  console.log('Seven drills passed',kids);return
 }
 if(process.argv.includes('--automatic')){
  const u=trainees[0],target=targets[0];
  select([u]);order(target.p,target,false);
  for(let n=0;n<300&&target.hp;n++)tick(1);
  const partial=u.ammo;
  assert(!target.hp&&partial>0&&partial<capacity(u),'partial magazine');
  tick(209);assert(!u.reload&&u.ammo===partial,'early auto reload');
  for(let n=0;n<94&&!u.reload;n++)tick(1);
  assert(u.reload?.automatic&&u.reload.duration===(kids?2:1.5)&&clock-u.lastCombat<=10.04,'quiet reload');
  order(target.p,target,false);tick(1);
  assert(!u.reload&&u.ammo===partial,'keep partial mag when interrupted');
  for(let n=0;n<300&&target.hp;n++)tick(1);
  tick(370);assert(!u.reload&&u.ammo===capacity(u),'quiet refill');
  console.log('Cease fire, interrupted auto reload and refill passed');return
 }
 if(process.argv.includes('--sustained')){
  const commands={};
  practiceButtons((label,action)=>{commands[label]=action});
  select(trainees);commands['Fire 10x']();
  const lane=n=>targets[laneIndex(n,0)],large=trainees.map(u=>targets[laneIndex(u.lane,10)]),reloaded=new Set(),reset=new Set();
  for(const d of large){
   const u=trainees[d.lane];
   assert(d.max===10*lane(d.lane).max&&u.focus===d&&D(u.p,d.p)<unitRange(u),'10x target '+d.lane)
  }
  for(let frame=0;frame<4800&&reset.size<large.length;frame++){
   tick(1);
   for(const d of large){
    const u=trainees[d.lane];
    if(u.reload)reloaded.add(u);
    assert(lane(d.lane).hp===lane(d.lane).max,'unintended hit in '+d.lane);
    if(!d.resetAt)continue;
    assert(!u.focus,'firing after kill');
    const current=targets[d.targetSlot];
    if(clock+1e-7<d.resetAt)assert(current.hp<=0,'early respawn');
    else{assert(current.hp===d.max,'failed respawn '+d.lane);reset.add(d)}
   }
  }
  assert(reset.size===large.length&&reloaded.size===large.length-2,'resets '+reset.size+' reloads '+reloaded.size);
  tick(130);assert(targets.every(d=>d.hp===d.max)&&!shots.length,'resumed fire');
  console.log('13 sustained lanes, 11 infantry reloads, all resets and no stray hits. Kids = '+kids);
  return
 }
 if(process.argv.includes('--movement')){
  const m=trainees[2],r=trainees[0],tank=trainees[4];
  select([m]);tick(100);assert(m.aid&&m.path.length,'walk to patient');
  const point=m.p.clone().add(V(0,4));order(point,null,false);tick(55);
  assert(!m.aid&&patient.hp===50&&D(m.p,point)<.1,'cancel medic route');
  order(patient.p.clone().add(V(-.82,0)),null,false);
  for(let i=0;i<150&&!(m.aid?.elapsed>.25);i++)tick(1);
  assert(m.aid?.elapsed>.25&&patient.hp===50,'treatment started');
  order(point,null,false);tick(18);assert(!m.aid&&patient.hp===50,'cancel treatment');
  for(const override of [false,true]){
   tank.p.set(-20,0,6);tank.root.rotation.y=tank.lastYaw=Math.PI;tank.pace=0;
   r.p.set(-20,0,3);r.manualUntil=0;r.slot=null;r.path=[];
   select([tank]);order(V(-20,-3),null,false);select([r]);
   for(let i=0;i<38&&!r.yielding;i++)tick(1);
   assert(r.yielding,'infantry step aside');
   if(override){
    order(V(-24,1),null,false);tick(3);
    assert(!r.yielding&&r.path.at(-1).x===-24,'override sidestep')
   }
   tick(175);assert(D(tank.p,V(-20,-3))<.1&&Math.abs(r.p.x+20)>1.7,'clear traffic')
  }
  if(kids){
   showBank(1);const h=trainees[8];h.hp=65;useCigar();tick(13);
   const c=h.recovery;assert(c.pipe.visible&&!c.stick&&worldPos(c.rim).distanceTo(worldPos(h.bones.head))>.26,'pipe draw');
   tick(32);assert(effects.some(e=>e.bubble)&&c.pipe.position.distanceTo(V(-.022,.085,.038))<.001,'pipe in mouth');
   changeMode(false);assert(c.stick&&!c.pipe,'field gear');
   changeMode(true);tick(315);assert(!h.recovery&&Math.abs(h.hp-155)<.001,'12 second heal')
  }
  console.log('Treatment, traffic, command overrides and recovery passed');return
 }
 if(process.argv.includes('--reload')){
  const h=trainees[3],g=trainees[1];
  assert(g.max===140&&h.max===180&&machineGun(h)&&unitRange(h)===unitRange(g),'MG equipment');
  useCigar();tick(36);
  if(!kids){
   const c=h.recovery;
   assert(c.lighter.visible&&c.flame.visible&&worldPos(c.flame).distanceTo(worldPos(c.ember))<.046,'lighter contact')
  }
  tick(40);
  for(const u of trainees.slice(0,4)){
   const d=targets[u.lane+10];
   const stamps=[];let ammo=u.ammo;
   select([u]);order(d.p,d,false);
   for(let i=0;i<400&&!u.reload;i++){
    tick(1);
    if(u.ammo!==ammo){stamps.push(i);ammo=u.ammo}
   }
   const frames=(u===h?3:u===g?5:2)*30;
   assert(stamps.length===(machineGun(u)?50:15),'mag capacity');
   if(machineGun(u))assert(stamps[6]-stamps[0]>=28&&Math.abs(stamps[49]-stamps[0]-230.4)<1.1,'burst cadence');
   console.log(u.role,stamps.length,'rounds, reload',frames/30,'s');
   assert(u.reload&&u.ammo===0&&stamps.length===capacity(u),'empty');
   if(u===g)assert(g.kneel>.99&&!g.watch&&baseSpread(g)===handling.crouchSpread,'automatic brace');
   if(kids){
    assert(!u.mag&&!u.bolt&&u.pump.parent===u.carbine,'pump only');
    u.carbine.geometry.computeBoundingBox();
    assert(Math.abs(u.muzzle.position.z-u.carbine.geometry.boundingBox.max.z)<.001,'spout at orange tip');
    let max=0,min=1,error=0;
    for(let i=1;i<frames;i++){
     tick(1);
     assert(!u.ammo&&!effects.some(e=>e.mag),'premature refill or magazine drop');
     max=Math.max(max,u.pump.position.z);min=Math.min(min,u.pump.position.z);
     if(i/frames>.18&&i/frames<.88){
      const grip=localPoint(u.pump,new T.Vector3(.064,-.032,-.074));
      error=Math.max(error,grip.distanceTo(worldPos(u.bones['hand.L'])))
     }
    }
    console.log('pump travel',max-min,'grip error',error);
    assert(max-min>.1&&Math.abs(min-pumpRest)<.001&&error<.012,'pump stroke');
    assert(u.reload.beat===2*Math.round(u.reload.duration*1.5),'pump sound cues')
   }else{
    tick(Math.floor(frames*.23));assert(!u.mag.visible,'mag still seated');
    const dropped=effects.filter(e=>e.mag).at(-1);
    tick(frames/2-Math.floor(frames*.23));assert(u.mag.visible&&u.mag.position.distanceTo(u.socketPos)>.1,'waist draw');
    tick(frames/2-1);assert(dropped.rest&&u.reload.rack&&u.reload.lock&&u.ammo===0,'charge');
   }
   tick(1);assert(!u.reload&&u.ammo===capacity(u),'refill');
   u.focus=null;u.ammo--;reloadSelected();
   const swap=u.reload;
   assert(swap.duration===frames/30*(kids?1:.75),'partial duration');
   const end=Math.ceil(swap.duration*30);
   tick(end-1);assert(u.reload===swap,'early partial refill');
   tick(1);assert(!u.reload&&u.ammo===capacity(u),'manual reload');
   if(!kids)assert(swap.seat&&!swap.rack&&!swap.lock,'swap only')
  }
  return
 }
 const tank=trainees[4];
 const target=targets[4],anchor=tank.turret.position.clone();
 if(!kids){
  const dims=new T.Box3().setFromObject(shellModel()).getSize(V(0,0));
  assert(dims.x<.12&&dims.z<.4,'scaled shell')
 }
 for(const height of [-6,6]){
  target.p.y=height;
  for(let n=0;n<36;n++)aimBarrels(tank,target,1/30);
  assert(Math.sign(tank.cradle.rotation.x)===-Math.sign(height),'elevation direction');
  for(const tip of tank.guns)for(const recoil of [-.44,-.09]){
   const gun=tip.parent;gun.position.z=recoil;
   const points=gun.geometry.attributes.position;
   for(let i=0;i<points.count;i++){
    const v=new T.Vector3().fromBufferAttribute(points,i).add(gun.position).applyEuler(tank.cradle.rotation).add(tank.cradle.position);
    // Radial envelope covers the complete traverse including the rear engine deck.
    if(Math.hypot(v.x,v.z)<2.34)assert(v.y+anchor.y>1.563,'barrel intersects hull '+[height,recoil,v.x,v.y+anchor.y,v.z])
   }
  }
 }
 assert(tank.turret.position.equals(anchor),'turret moved vertically');
 target.p.y=0;tank.cradle.rotation.x=0;
 const turret=tank.turret.children[0],hull=tank.body.children[0];
 assert(turret.name==='Octagonal turret','turret mesh');
 const aerial=turret.geometry.attributes.position;
 let antenna=new T.Vector3();
 for(let i=0;i<aerial.count;i++)if(aerial.getY(i)>antenna.y)antenna.fromBufferAttribute(aerial,i);
 const base=antenna.clone().applyMatrix4(turret.matrix);
 const nose=hull.geometry.attributes.position;
 for(const pitch of [-.065,0,.075])for(const roll of [-.1,0,.1]){
  tank.body.rotation.set(pitch,0,roll);tank.body.updateMatrix();
  for(let i=0;i<nose.count;i++){
   const v=new T.Vector3().fromBufferAttribute(nose,i);
   if(v.z<1.56)continue;
   v.multiply(hull.scale).applyMatrix4(tank.body.matrix);
   assert(Math.abs(v.x)<.907*.68/.76||v.y<1.12,'front plate enters corner fender')
  }
  for(let j=0;j<=36;j++){
   tank.turret.rotation.y=j*Math.PI/18;
   tank.root.updateMatrixWorld(true);
   const actual=tank.body.worldToLocal(turret.localToWorld(antenna.clone())).sub(tank.turret.position);
   const expected=base.clone().applyAxisAngle(Y,tank.turret.rotation.y);
   assert(actual.distanceTo(expected)<.0001,'antenna detached')
  }
 }
 tank.turret.rotation.y=0;tank.body.rotation.set(0,0,0);
 console.log('Suspension clearance and antenna rotation passed');
 tick(89);assert(patient.hp===100,'early drain');tick(11);assert(patient.hp===50&&trainees[2].aid,'approach before heal');
 for(let i=0;i<110&&patient.hp===50;i++)tick(1);assert(patient.hp===80&&D(trainees[2].p,patient.p)<.93,'first heal');
 tick(194);assert(patient.hp===80,'early heal');tick(5);assert(patient.hp===100,'second heal');
 tick(91);assert(patient.hp===50,'repeat injury');
 assert(!shots.length&&targets.every(d=>d.hp===d.max),'fired without an order');
 for(const u of trainees){
  const slot=laneIndex(u.lane),d=targets[slot];
  assert(canSee(u,d.p)&&D(u.p,d.p)<unitRange(u),'lane out of range');
  select([u]);order(d.p,d,false);
  for(let i=0;i<700&&d.hp>0;i++)tick(1);
  assert(d.hp<=0&&!u.focus,'failed '+u.role+' HP '+d.hp);
  tick(d.rangeBlue?209:59);assert(d.hp<=0,'early reset');tick(2);assert(targets[slot].hp===d.max,'reset');
  tick(125);assert(targets[slot].hp===d.max&&!u.aware,'kept firing');
  console.log(u.lane,u.role,'passed')
 }
 changeMode(!kids);tick(15);assert(!ended&&team().filter(u=>!u.station).length===13,'mode switch')
}