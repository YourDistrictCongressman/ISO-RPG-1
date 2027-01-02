// The Tank Test map: every tank drives and hurts something, and every manned one can be entered and left.
function check(){
 const assert=(v,msg)=>{if(!v)throw Error(msg)},run=(s,f)=>{for(let i=0;i<s*30;i++){update(1/30);if(f?.())return true}return false};
 const all=units.filter(u=>u.kind&&!u.crew),manned=all.filter(u=>u.kind.enter);
 assert(all.length===49&&manned.length===18,'Tanks '+all.length+' '+manned.length);
 run(.3);
 const lane=V(0,8),foe=()=>units.find(u=>u.rangeBlue&&u.tank&&alive(u));
 // --mechs or --tanks checks half of them, so the two can run side by side.
 const half=process.argv.includes('--mechs')?u=>u.mech:process.argv.includes('--tanks')?u=>!u.mech:()=>true;
 // The mechs below borrow riflemen from the Humvee's squad. They go back to their places before its turn.
 const squad=units.filter(u=>!u.enemy&&!u.tank&&u.p.x>40).map(e=>[e,e.p.clone()]);
 for(const u of process.argv.includes('--charge')?[]:all.filter(half)){
  const name=u.kind.id+' '+u.kind.name;let e;
  if(u.dummy){
   e=units.find(v=>(u.mech?/rifle|pilot/:/engineer/).test(v.role||'')&&!v.enemy&&alive(v));assert(e,'No driver for '+name);
   select([e]);e.p.copy(groundV(u.p.x+3.2,u.p.z+3.4));
   conceptTanks.board(e,u);assert(run(14,()=>{assert(!u.dummy||units.includes(e)||conceptTanks.climbing().includes(u),name+': nobody keeps the fog away');return !u.dummy}),name+': nobody got in');
   assert(!units.includes(e)&&u.driver===e&&u.selected,name+': driver')
  }else select([u]);
  run(.1);assert(!u.block,name+': still parked');
  // Drive to open ground.
  const from=u.p.clone();u.path=route(u.p,V(0,5),girth(u));assert(u.path.length,name+': no way out');
  const spun=u.tracks[0].distance;let t=0;assert(run(40,()=>(t+=1/30,!u.path.length)),name+': stuck at '+u.p.toArray().map(n=>n.toFixed(1)));
  assert(D(u.p,V(0,5))<1.5,name+': stopped '+D(u.p,V(0,5)));if(u.kind.id!=='A')assert(u.tracks[0].distance!==spun,name+': tracks still');
  // Shoot a tank and a soldier from within reach.
  for(const heavy of [true,false]){
   const v=units.find(v=>v.rangeBlue&&!!v.tank===heavy&&alive(v)&&v.p.z<0&&Math.abs(v.p.x)<40);v.hp=v.max=1e4;
   const gap=Math.min(unitRange(u)-1.5,12);u.p.copy(groundV(v.p.x+gap*.6,v.p.z+gap*.8));u.path=[];u.focus=v;u.cd=0;
   const hurt=run(16,()=>{for(const s of shots)assert(s.m.geometry!==tracer||s.m.scale.z>s.m.scale.y,name+': tracer flies sideways');return v.hp<1e4});assert(hurt,name+': no hit on '+(heavy?'tank':'man'));u.focus=null;v.hp=v.max=heavy?350:100
  }
  assert(u.hp===u.max,name+': hurt itself');
  u.p.copy(from);u.path=[];
  if(e){conceptTanks.climbOut(u);assert(run(9,()=>units.includes(e)),name+': stayed in');assert(u.dummy&&!u.driver&&!e.seat&&Math.abs(e.p.y)<.01&&!hit(e.p.x,e.p.z,.28),name+': bad exit '+[u.dummy,!!u.driver,!!e.seat,...e.p.toArray().map(n=>n.toFixed(2)),!!hit(e.p.x,e.p.z,.28)])}
  select([]);run(.2)
 }
 // An Engineer repairs what is parked: one click on an empty one mends it, and does not put him in the seat.
 if(!process.argv.includes('--charge'))for(const u of all.filter(u=>half(u)&&(u.mech?u.kind.mech==='norther':u.kind.id==='2B'||u.kind.id==='F'))){
  const e=units.find(v=>v.role==='engineer');u.hp=Math.round(u.max*.6);select([e]);e.p.copy(groundV(u.p.x+1,u.p.z+6));e.path=[];run(.3);
  orderAt(...at(u.p,u.kind.tall||.95),false);let lit=false;assert(run(15,()=>{lit||=e.welder.flame.visible&&e.welder.parent===e.bones['hand.L'];return u.hp>=u.max})&&units.includes(e),'Engineer does not repair the '+u.kind.name+' '+[u.hp,D(e.p,u.p).toFixed(2),units.includes(e)]);
  run(.2);assert(lit&&!e.welder.flame.visible&&e.welder.parent===e.bones.chest,'welder '+lit)
 }
 // Driven by hand: W walks it, the guns tilt onto what the mouse is on, and the shot lands far past its normal range.
 if(half({mech:true})&&!process.argv.includes('--charge'))for(const mode of ['twin','shoulder']){
  const u=all.find(u=>u.kind.mech==='norther'&&u.kind.enter),e=units.find(v=>v.role==='pilot'),normal=unitRange(u),from=u.p.clone(),v=foe();conceptTanks.seatPilot(e,u);select([u]);run(.1);
  assert(conceptTanks.takeOver(mode)&&u.byHand,'No '+mode);const g=conceptTanks.grip,drive=(s,end=()=>false)=>run(s,()=>{conceptTanks.steer();conceptTanks.follow();camera();return end()});
  g.held.w=true;drive(1);assert(D(u.p,from)>1.5,mode+': W does not walk');g.held={};
  // A clear line to a target well past its normal range.
  const home=v.p.clone();let set=false;for(let a=0;a<6.3&&!set;a+=.1){const p=groundV(u.p.x+Math.sin(a)*(normal+9),u.p.z+Math.cos(a)*(normal+9));if(Math.abs(p.x)<60&&Math.abs(p.z)<60&&!hit(p.x,p.z,2)&&sightline(u.p,p,0)&&units.every(o=>o===u||o===v||!alive(o)||D(o.p,p)>4)){v.p.copy(p);set=true}}
  assert(set,mode+': no clear lane');v.hp=v.max=9999;
  const aim=()=>{if(mode==='twin'){const [x,y]=at(v.p,1);pointer={x,y}}else{g.yaw=Math.atan2(v.p.x-u.p.x,v.p.z-u.p.z);g.pitch=-.05}};
  aim();drive(1.5,()=>{aim()});const level=u.cradle.rotation.x;g.fire=true;assert(drive(5,()=>{aim();return v.hp<9999}),mode+': no hit at '+D(u.p,v.p).toFixed(0)+' m');g.fire=false;
  if(mode==='twin'){const near=groundV(u.p.x+2,u.p.z+3);pointer=(([x,y])=>({x,y}))(at(near,0));drive(1.5,()=>{pointer=(([x,y])=>({x,y}))(at(near,0))});assert(u.cradle.rotation.x>level+.2,'Guns do not tilt '+[level,u.cradle.rotation.x]);assert(u.mech.arms.every(A=>A.q*A.yaw<-.15),'Guns do not turn in '+u.mech.arms.map(A=>A.yaw))}
  // The view leans to the mouse, and he stays in it.
  if(mode==='twin')for(const [x,y] of [[0,0],[1,0],[0,1],[1,1]]){pointer={x:x*width,y:y*height};conceptTanks.follow(9);camera();const [a,b]=at(u.p,1.5);assert(a>width*.1&&a<width*.9&&b>height*.05&&b<height*.95&&(a>width/2)!==!!x,'Out of view '+[x,y,a/width,b/height])}
  conceptTanks.takeOver(mode);assert(!u.byHand&&!conceptTanks.grip&&unitRange(u)===normal,mode+' does not end');v.p.copy(home);v.hp=v.max;u.p.copy(from);run(1);conceptTanks.climbOut(u);
  // He sinks with the cockpit as it squats.
  const r=conceptTanks.riders.at(-1),high=()=>u.mech.torso.worldToLocal(worldPos(e.root)).y,sat=high();run(3,()=>{if(!r.t)assert(Math.abs(high()-sat)<.02,'He leaves his seat as it squats '+[sat,high()]);return r.t>0});assert(run(9,()=>units.includes(e)),'Driver stayed in')
 }
 // On this map everything can be driven by hand, both ways. It goes forward, backs up, turns, and its gun goes off.
 if(!process.argv.includes('--charge'))for(const u of [...all.filter(half),...half({})?cars:[]])for(const mode of ['twin','shoulder']){
  const name=u.kind.name||u.kind.id,from=u.p.clone(),yaw=u.root.rotation.y;let e=null;
  if(u.kind.seats){e=units.find(v=>v.role==='engineer');const d=e.p.clone();select([e]);e.p.copy(groundV(u.p.x+2.2,u.p.z));loadSeat('driver');assert(run(6,()=>u.crew.length&&u.crew[0].k===1),name+': nobody got in');e.home=d}
  else if(u.kind.enter){e=units.find(v=>v.role==='engineer');conceptTanks.seatPilot(e,u);run(.1)}
  // Selected, so that it is not parked where it stood.
  const go=p=>{u.selected=true;run(.1);u.p.copy(p)};go(groundV(0,5));u.root.rotation.y=Math.PI;u.chargeAt=0;if(u.mech)u.was.p.copy(u.p);select([u]);run(1);
  assert(conceptTanks.takeOver(mode)&&u.byHand,name+': no '+mode);const g=conceptTanks.grip,drive=(s,f)=>run(s,()=>{if(mode==='twin')pointer=(([x,y])=>({x,y}))(at(groundV(u.p.x,u.p.z-9),1));else{g.yaw=Math.PI;g.pitch=-.1}conceptTanks.steer();conceptTanks.follow();camera();return f?.()});
  pointer={x:width/2,y:height/4};drive(.3);let a=u.p.clone();
  g.held.w=true;drive(2.5);const gone=D(a,u.p);assert(gone>1.5,name+' '+mode+': W moves it '+gone);g.held={};drive(1);a=u.p.clone();g.held.s=true;drive(1.5);assert(D(a,u.p)>.4,name+' '+mode+': S does not back it up');g.held={};drive(1);
  const turn=u.root.rotation.y,x=u.p.x;g.held.a=true;if(u.kind.steer)g.held.w=true;drive(1.5);assert(Math.abs(wrap(u.root.rotation.y-turn))>.2||Math.abs(u.p.x-x)>.5,name+' '+mode+': A does nothing');g.held={};
  const n=shots.length;let fired=false;g.fire=true;drive(6,()=>fired=u.cd>.03);assert(fired,name+' '+mode+': does not fire '+[u.cd,u.turret.rotation.y]);g.fire=false;
  conceptTanks.takeOver(mode);assert(!u.byHand&&!conceptTanks.grip,name+': does not give it back');run(.3);
  if(u.kind.seats){climbDown(u);assert(run(6,()=>units.includes(e)),name+': driver stayed in');e.p.copy(e.home)}else if(e){conceptTanks.climbOut(u);assert(run(9,()=>units.includes(e)),name+': driver stayed in')}
  go(from);u.selected=false;u.root.rotation.y=yaw;u.bearing=undefined;if(u.mech)u.was.p.copy(u.p);run(.2)
 }
 // A rocket rocks a mech and moves it. Bullets don't, and a second rocket right behind adds no second step.
 if(half({mech:true})&&!process.argv.includes('--charge'))for(const id of ['norther','tinstar']){
  const u=all.find(u=>u.kind.mech===id&&!u.dummy)||all.find(u=>u.kind.mech===id),from=u.p.clone(),was=u.dummy,src=groundV(from.x,from.z+12);u.dummy=false;u.p.copy(groundV(0,6));src.copy(groundV(0,18));u.path=[];run(.5);
  const home=u.p.clone();damage(u,6,src,false,true,u.p.clone());run(.5);assert(!u.jolt&&D(u.p,home)<.05,id+' staggers from a bullet');
  let tilt=0;damage(u,150,src,false,true,u.p.clone());run(.3,()=>{tilt=Math.max(tilt,Math.abs(u.mech.torso.rotation.x));});damage(u,150,src,false,true,u.p.clone());run(3);
  const gone=D(u.p,home);assert(tilt>.12&&gone>.4&&gone<1.2&&u.p.z<home.z,id+' stagger '+[tilt,gone]);assert(Math.abs(u.jolt.x)<.02,id+' still sways');u.hp=u.max;u.dummy=was;u.p.copy(from);u.jolt=null;run(.3)
 }
 // A destroyed Norther throws its pilot clear. He gets up, and neither he nor a gun's flash burns black with it.
 if(half({mech:true})&&!process.argv.includes('--charge')){
  const u=all.find(u=>u.kind.mech==='norther'&&u.kind.enter),e=units.find(v=>v.role==='pilot');assert(e,'No mech pilot');const held=()=>[e.carbine.parent.name,...e.carbine.position.toArray(),...e.carbine.quaternion.toArray()].map(n=>n.toFixed?.(3)??n).join(),grip=held();conceptTanks.seatPilot(e,u);units.splice(units.indexOf(u),1);units.push(u);run(.1);
  const skins=[];e.model.traverse(m=>{if(m.isMesh)skins.push([m,m.material])});if(!kids)muzzleFlash(u,u.guns[0]);
    conceptTanks.takeOver('shoulder');damage(u,9999,V(0,0),true);conceptTanks.steer();assert(!conceptTanks.grip&&!u.byHand,'Still driving a wreck');run(.1);const spot=e.p.clone();let top=0;
  assert(alive(e)&&units.includes(e)&&!u.driver&&e.dodge,'Pilot not thrown');
  assert(skins.every(([m,was])=>!m.material.isMeshStandardMaterial||m.material.map===was.map&&!!m.material.skinning===!!was.skinning),'Pilot burned black');
  run(4,()=>{top=Math.max(top,e.p.y);return !e.dodge});assert(!e.dodge&&top>1&&D(spot,e.p)>1.5&&Math.abs(e.p.y)<.01&&!e.climbSeat&&!hit(e.p.x,e.p.z,.28),'Pilot landed badly '+[top,D(spot,e.p),e.p.y]);
  run(1);assert(e.kneel<.01&&!e.prone,'Pilot stayed down');assert(held()===grip,'He holds his pistol wrong '+[held(),grip]);assert(muzzlePool.every(m=>m.material.isMeshBasicMaterial),'A black muzzle flash')
 }
 // The Tin Star's rocket follows a tank that drives off, hurts it badly, and has to be reloaded.
 if(half({mech:true})&&!process.argv.includes('--charge')){
  const u=all.find(u=>u.kind.rocket),from=u.p.clone(),v=foe(),home=v.p.clone();v.hp=v.max=1e4;u.p.copy(groundV(v.p.x+6,v.p.z+14));u.path=[];select([u]);u.focus=v;u.cd=99;fireRocket();
  assert(u.rocketAt>clock&&!hit(v.p.x+4,v.p.z,1),'Rocket did not start');run(.5,()=>{u.cd=99;v.p.x+=.12});assert(!u.mech.rocket.visible,'Rocket still on its back');
  assert(run(5,()=>{u.cd=99;return v.hp<1e4})&&v.hp<9800,'Rocket missed '+v.hp);console.log('Rocket took '+(1e4-v.hp));const hp=v.hp;fireRocket();run(3,()=>{u.cd=99});assert(v.hp===hp,'Rocket has no cooldown');
  v.p.copy(home);v.hp=v.max=350;u.p.copy(from);u.focus=null;select([]);run(.2)
 }
 // The charge kills a man, hurts a tank, breaks a wall, stops, and then has to wait.
 for(const u of all.filter(u=>half(u)&&u.kind.charge&&!u.kind.enter)){
  const from=u.p.clone(),say=u.kind.name+' charge: ',at=(x,z)=>{u.p.copy(groundV(x,z));u.path=[];u.focus=u.forced=null;u.chargeAt=0;run(.1)};select([u]);
  const man=units.find(v=>v.rangeBlue&&!v.tank&&alive(v)&&v.p.x>11);at(man.p.x,man.p.z+9);u.focus=man;const wall=scenery.filter(b=>!b.destroyed&&b.z>man.p.z&&b.z<man.p.z+6&&Math.abs(b.x-man.p.x)<3);conceptTanks.charge(u);assert(u.charge,say+'did not start');
  assert(run(6,()=>!u.charge),say+'never ended');assert(man.hp<=0,say+'missed the man '+[u.p.x-man.p.x,u.p.z-man.p.z].map(n=>n.toFixed(1)));console.log(say+wall.filter(b=>b.destroyed).length+' of '+wall.length+' walls down');
  conceptTanks.charge(u);assert(!u.charge,say+'no cooldown');
  run(2);const v=foe();v.hp=v.max=350;at(v.p.x+7,v.p.z+7);u.focus=v;conceptTanks.charge(u);assert(run(6,()=>!u.charge)&&v.hp<350&&v.hp>0,say+'tank '+v.hp);assert(D(u.p,v.p)>1.5,say+'inside the tank');
  u.p.copy(from);run(1);select([])
 }
 // The Humvee: four people and a gunner, loaded seat by seat.
 if(half({})){
  for(const [e,p] of squad){e.p.copy(p);e.path=[]}
  // Glass: three rounds craze a canopy pane and the fourth breaks it, repair puts it back, and Medium leaves it alone. On a new Norther, since a check above wrecks the other.
  {const u=conceptTanks.buildMech({...conceptTanks.mechs.find(k=>k.mech==='norther')},0,40),broken=()=>{let n=0;u.model.traverse(m=>{if(glassOf.get(m)?.panes.some(q=>q.gone))n++});return n};
   scene.updateMatrixWorld(true);listGlass();const e=glassList.find(e=>e.unit===u),p=e.panes[0].box.getCenter(V(0,0)).applyMatrix4(e.m.matrixWorld),hits=n=>{for(let i=0;i<n;i++)strikeGlass(p,V(0,-1),.8,u)},was=graphics.breaking;
   graphics.breaking=0;hits(4);assert(!broken(),'Glass broke on Medium');graphics.breaking=1;hits(3);assert(!broken(),'Canopy broke early');hits(1);assert(broken()===1,'Canopy held');
   const hp=u.hp;u.hp=u.max;tendGlass();assert(!broken(),'Canopy stayed broken');u.hp=hp;graphics.breaking=was;scene.remove(u.root,u.circle);if(units.includes(u))units.splice(units.indexOf(u),1)}
  const car=cars[0],men=units.filter(u=>!u.enemy&&!u.tank&&u.p.x>40);assert(car&&men.length===5,'Humvee squad '+men.length);
  for(const [list,want] of [[men.slice(0,1),'driver'],[men.slice(1,2),'gunner'],[men.slice(2),'passenger']]){select(list);loadSeat(want);assert(run(15,()=>list.every(e=>car.crew.some(r=>r.e===e&&r.k===1&&seatKind(car.kind.seats[r.seat])===want))),'Humvee '+want)}
  select([car]);order(V(34,2),null,false);assert(run(25,()=>!car.path.length)&&D(car.p,V(34,2))<1.5,'Humvee stopped at '+car.p.toArray());
  const t=units.filter(u=>u.rangeBlue&&!u.tank&&alive(u)).sort((a,b)=>D(a.p,car.p)-D(b.p,car.p))[0],hp=t.hp;order(t.p,t,false);assert(run(20,()=>t.hp<hp),'Humvee gun');
  climbDown(car);assert(run(12,()=>car.dummy)&&men.every(e=>units.includes(e)),'Humvee exit')
 }
 // Targets come back.
 const v=conceptTanks.targets[0];damage(v,999,V(0,0));assert(v.hp<=0,'Target lives');run(9);assert(conceptTanks.targets[0]!==v&&alive(conceptTanks.targets[0]),'Target stayed down');
 assert(!ended,'Mission ended');
 console.log('Tank Test: '+all.filter(half).length+' of '+all.length+' drive and shoot, '+manned.filter(half).length+' can be entered and left')
}
