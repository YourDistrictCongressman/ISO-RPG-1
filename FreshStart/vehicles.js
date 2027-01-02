'use strict';
// Vehicles soldiers can get into. A vehicle is a tank unit whose kind has seats. Empty, it is a dummy that
// waits. Anybody on foot who is sent to it walks there, climbs in and leaves the unit list until he is out again.
// Sent without a seat, the first man drives and the second takes the gun. A man on his own drives, and stands up to
// the gun when he stops. A man given a seat (loadSeat, giveSeat) stays in it, and takes it from one who was not.
// A gun that cannot move (kind.fixed), such as the Gun Nest, has only a gunner's seat. It is never selected.
// Another vehicle needs only a build function and its own kind: seats, speed and shoot.
const cars=[];
const HUMVEE={
 id:'Humvee',short:'HMV',speed:10,turn:2.4,swing:2.6,range:14.5,dip:.5,flash:.3,thin:3,circle:4.4,
 // Metres from the middle of the body, or of the gun ring when on:'turret'. drop is how far a seated man sinks.
 seats:[{at:[.56,.42,-.1],wheel:[.56,1.37,.17]},{at:[0,-1.03,-.17],on:'turret',gun:true},{at:[-.56,.42,-.1]},{at:[.56,.42,-.88]},{at:[-.56,.42,-.88]}],
 doors:[[2.05,.1],[-2.05,.1],[2.05,-1],[-2.05,-1],[0,-3.3]],
 // A burst from the .50, then a breath.
 shoot(u,t){return !(gunReady(u)||u.byHand)||spray50(u,t)},
 // Wheels cannot turn on the spot. He swings round in an arc, or backs up when there is no room ahead.
 steer(u,path,yaw,dt){
  const err=wrap(yaw-u.root.rotation.y);
  if(!u.swinging){if(Math.abs(err)<.5)return null;u.swinging={way:1,until:0,begun:clock}}
  const s=u.swinging,side=Math.sign(err)||1,R=3.9,h=u.root.rotation.y,x=Math.sin(h),z=Math.cos(h);
  const done=()=>{const end=path.at(-1);u.swinging=null;path.splice(0,path.length,...route(u.p,end,girth(u)));return null};
  if(Math.abs(err)<.14)return u.pace>=0?done():(u.pace=0,done());
  const free=way=>!hit(u.p.x+x*way*.7,u.p.z+z*way*.7,girth(u)-.05)&&(!(ambush||harbor)||insideMap(u.p.x+x*way*.7,u.p.z+z*way*.7,girth(u)));
  if(clock>s.until||!free(s.way)){
   // Whatever lies inside the turning circle cannot be reached going forward.
   let far=path.at(-1);for(const p of path)if(D(p,u.p)>9){far=p;break}
   const near=Math.hypot(u.p.x+side*R*z-far.x,u.p.z-side*R*x-far.z)<R*1.05,way=near?-1:1;
   s.way=free(way)?way:free(-way)?-way:0;s.until=clock+.7
  }
  // Boxed in, or going round for too long: shuffle round where he stands.
  if(!s.way||clock-s.begun>9){u.pace=0;s.way=0;face(u,yaw,dt);return 0}
  const top=Math.min(3.4,u.kind.speed);u.pace=(u.pace||0)+clamp(s.way*top-(u.pace||0),-dt*8,dt*8);
  const d=u.pace*dt;u.root.rotation.y+=side*Math.min(Math.abs(d)/R,Math.abs(err));u.p.x+=x*d;u.p.z+=z*d;return d
 },
 tip:'Select soldiers and press Load driver, Load gunner or Load passengers. Or right-click the Humvee: the first drives, the second takes the .50 caliber and three ride.'
};
// One round of a vehicle's machine gun, in bursts of seven.
function spray50(u,t){
 const tip=u.guns[0],a=tip.getWorldPosition(V(0,0)),dir=t.p.clone().addScaledVector(Y,t.aimHeight??(t.tank?tk(.92):1+(t.model?.position.y||0))).sub(a).normalize(),spread=u.pace>1?.085:.05;
 dir.applyAxisAngle(Y,(rand()-.5)*spread);dir.y+=(rand()-.5)*spread*.5;dir.normalize();
 const m=prop(a.x,a.z,a.y,.05,.8,.05,0xffdd66);m.castShadow=false;m.material=glow;m.geometry=tracer;
 if(kids){m.geometry=ball;m.scale.set(.13,.13,.65);m.material=waterMat}
 m.lookAt(a.clone().add(dir));
 ejectCase(u,dir);if(!kids)muzzleFlash(u,tip);
 shots.push({m,u,forced:u.forced,v:dir.clone().multiplyScalar(weapons.bullet),ttl:(unitRange(u)+2)/weapons.bullet,power:u.kind.power||[26,8]});
 report('gunner',a,'',1.25);gunfire(u);if(!(clock<u.nextNoise)){hearNoise(u.p,23,u);u.nextNoise=clock+1.2}
 tip.parent.position.z=-.15;u.spring-=.05*Math.cos(u.turret.rotation.y);u.holdBearingUntil=clock+3;
 u.burst=(u.burst||0)+1;u.cd=u.burst%7?.11:.45;return true
}
// ---- The gun. Built facing +z about the pin it tilts on.
function heavyGun(parent){
 const s=sculpt(50),steel=kids?0x1689c9:0x34373a,dark=kids?0x0f5c96:0x1d2022,worn=kids?0xffd23c:0x6d7072,brass=kids?0x4ceaff:0xd9a348,can=kids?0xff7026:0x4d583a,lid=kids?0xffa52b:0x5f6b48;
 const along=(x,y,z,d,l,c)=>s.rod(x,y,z,d,l,c,Math.PI/2);
 // Receiver with its top cover, feed tray, side plates and rivets.
 s.box(0,.02,.0,.105,.15,.46,steel);s.box(0,.108,-.02,.112,.03,.4,dark);s.box(0,.13,.07,.09,.02,.2,steel);along(0,.128,.19,.034,.115,worn);s.rod(0,.13,-.2,.03,.12,worn,0,0,Math.PI/2);
 for(const q of [-1,1]){s.box(q*.056,-.005,.0,.012,.1,.42,dark);for(let i=0;i<6;i++)s.rod(q*.063,.035-(i%2)*.075,-.17+i*.068,.014,.008,worn,0,0,Math.PI/2)}
 // Back plate, two spade grips and the trigger between them.
 s.box(0,.02,-.245,.125,.19,.03,dark);along(0,.02,-.275,.05,.04,worn);
 for(const y of [-.055,.095])s.box(0,y,-.31,.2,.022,.03,steel);for(const q of [-1,1]){s.bar([q*.06,.095,-.25],[q*.085,.095,-.31],.02,steel);s.bar([q*.06,-.055,-.25],[q*.085,-.055,-.31],.02,steel);s.rod(q*.09,.02,-.315,.038,.13,kids?0xff7026:0x5a3b22);for(const y of [-.03,.02,.07])s.rod(q*.09,y,-.315,.042,.008,dark)}
 s.box(0,.035,-.297,.07,.05,.012,worn);
 // Charging handle on the right, and the chute the brass leaves by.
 s.box(-.066,.03,-.05,.012,.024,.26,worn);s.rod(-.1,.03,-.1,.026,.075,dark,0,0,Math.PI/2);s.box(-.03,-.075,.09,.06,.05,.1,dark);
 // Vented jacket, heavy barrel with its carry handle, and the flash hider.
 along(0,.03,.27,.094,.1,dark);along(0,.03,.44,.078,.26,steel);for(let i=0;i<5;i++)for(let j=0;j<6;j++){const a=j*Math.PI/3+(i%2)*.52;s.box(.037*Math.sin(a),.03+.037*Math.cos(a),.345+i*.047,.018,.01,.026,0x0b0c0d,0,0,-a)}
 along(0,.03,.58,.07,.03,worn);along(0,.03,.98,.046,.84,dark);for(const z of [.66,.95,1.22])along(0,.03,z,.054,.02,steel);
 s.bar([0,.05,.69],[0,.115,.69],.016,steel);s.bar([0,.05,.86],[0,.115,.86],.016,steel);along(0,.12,.775,.032,.2,kids?0xff7026:0x5a3b22);
 along(0,.03,1.44,.064,.1,steel);for(let i=0;i<3;i++)along(0,.03,1.41+i*.028,.068,.008,0x0b0c0d);along(0,.03,1.492,.03,.006,0x08090a);
 // Sights.
 s.box(0,.155,-.13,.05,.05,.008,worn);s.box(0,.155,-.128,.022,.026,.012,dark);s.box(0,.085,.6,.012,.05,.012,worn);
 // Ammunition can on the left, and the belt that climbs out of it.
 s.box(.235,-.05,.05,.17,.2,.31,can);s.box(.235,.054,.05,.18,.018,.32,lid);for(const z of [-.05,.05,.15])s.box(.323,-.05,z,.008,.16,.02,lid);s.box(.235,.074,.05,.02,.02,.12,dark);s.box(.105,-.06,.05,.11,.03,.16,dark);
 for(let i=0;i<9;i++){const k=i/8,x=.2-.155*k,y=.075+.075*Math.sin(Math.PI*k)-.03*k;along(x,y,.045,.021,.1,brass);along(x,y,.11,.013,.035,kids?0xffffff:0xb4622f);s.box(x,y,.03,.022,.008,.018,dark)}
 return s.mesh(parent)
}
// The ring, the forked mount and the armored shield all turn with the gunner. y is the roof.
function gunMount(parent,paint){
 const s=sculpt(51),low=shadeHex(paint,.8),lite=shadeHex(paint,1.14),dark=kids?0x0f5c96:0x24272a,worn=0x6d7072;
 s.turned(0,0,[[.015,.47],[.075,.47],[.085,.45],[.085,.375],[.02,.365]],low,24);for(let i=0;i<24;i++){const a=i*Math.PI/12;s.box(.478*Math.sin(a),.045,.478*Math.cos(a),.03,.03,.022,i%2?dark:worn,0,a)}
 s.turned(0,0,[[.022,.366],[.024,.001]],0x15170f,24);
 // The hatch lid, thrown back on its hinge.
 s.box(0,.115,-.68,.62,.42,.035,lite,-1.25);s.box(0,.135,-.673,.5,.3,.03,low,-1.25);s.rod(0,.05,-.455,.04,.5,dark,0,0,Math.PI/2);s.bar([-.14,.185,-.7],[.14,.185,-.7],.025,dark);
 s.box(0,.1,.42,.2,.07,.16,dark);s.rod(0,.18,.42,.075,.16,worn);s.box(0,.25,.42,.17,.03,.1,dark);for(const q of [-1,1])s.box(q*.075,.31,.42,.018,.14,.08,dark);s.rod(0,.35,.42,.032,.2,worn,0,0,Math.PI/2);
 // Two plates with a slot for the barrel, a sloped brow and bolted stays.
 for(const q of [-1,1]){
  const p=[[.1,.1],[.52,.1],[.58,.3],[.54,.66],[.1,.7]],v=(o,z)=>new T.Vector3(q*o[0],o[1],z-.35*Math.max(0,o[0]-.1)),f=p.map(o=>v(o,.64)),b=p.map(o=>v(o,.615));
  const put=(k,c)=>{for(let i=2;i<k.length;i++)s.tri(k[0],k[i-1],k[i],c)};put(q>0?f:f.slice().reverse(),paint);put(q>0?b.slice().reverse():b,low);
  for(let i=0;i<5;i++){const j=(i+1)%5;const e=[b[i],b[j],f[j],f[i]];q>0?s.quad(...e,lite):s.quad(...e.reverse(),lite)}
  s.bar([q*.3,.2,.54],[q*.24,.08,.36],.03,dark);for(const [x,y] of [[.16,.16],[.46,.16],[.5,.58],[.16,.62]])s.rod(q*x,y,.645-.35*(x-.1),.028,.014,worn,Math.PI/2)
 }
 s.box(0,.665,.6,.2,.05,.03,paint);
 return s.mesh(parent)
}
// The whole gun for a Humvee nobody drives. The base model faces +x.
function parkedGun(root,paint){
 const g=new T.Group(),tilt=new T.Group();g.position.set(-.32,1.875,0);g.rotation.y=Math.PI/2;tilt.position.set(0,.35,.42);root.add(g);gunMount(g,paint);g.add(tilt);heavyGun(tilt)
}
// A flat five-pointed star, for the hood and the doors.
function starMark(s,c,u,v,r,color){
 const at=(a,k)=>c.clone().addScaledVector(u,k*Math.sin(a)).addScaledVector(v,k*Math.cos(a));
 for(let i=0;i<10;i++)s.tri(c,at((i+1)*Math.PI/5,i%2?r:r*.4),at(i*Math.PI/5,i%2?r*.4:r),color)
}
function spawnHumvee(x,z,yaw=0,station){
 const paint=kids?0x23abae:0x566443,raw=new T.Group(),root=new T.Group(),model=new T.Group(),body=new T.Group(),turret=new T.Group(),cradle=new T.Group(),slide=new T.Group(),tip=new T.Object3D(),mag=new T.Object3D(),tracks=[];
 humvee(raw,'open',paint);raw.updateMatrixWorld(true);
 const turned=new T.Matrix4().makeRotationY(-Math.PI/2),take=(m,parent)=>{m.geometry.applyMatrix4(turned);parent.add(m);return m};
 root.add(model);for(const m of [...raw.children].filter(m=>m.isMesh))take(m,body);
 for(const hub of raw.userData.wheels){
  // Each wheel is a track of its own, so distance and hits work as they do on a tank.
  const w=take(hub.children[0],model);w.position.copy(hub.position).applyMatrix4(turned);w.rotation.order='YXZ';w.distance=0;w.front=w.position.z>0;
  w.roll=()=>w.rotation.set((w.distance/.47)%(2*Math.PI),w.front?root.userData.lock||0:0,0);tracks.push(w)
 } // armorHit tests the first child of the model, the body and the gun ring.
 model.add(body);

 const s=sculpt(52),ivory=0xf1e6c8,red=kids?0xffae31:0xb93526;
 starMark(s,new T.Vector3(0,1.226,1.2),new T.Vector3(1,0,0),new T.Vector3(0,.12,-1).normalize(),.3,ivory);
 for(const q of [-1,1]){starMark(s,new T.Vector3(q*1.12,.99,.12),new T.Vector3(0,0,-q),new T.Vector3(0,1,0),.17,ivory);s.box(q*1.075,1.09,-1.65,.012,.07,1.0,red);s.box(q*.9,1.108,1.65,.3,.008,.3,red)}
 s.mesh(body);
 body.add(turret);turret.position.set(0,1.875,-.32);gunMount(turret,paint);turret.add(cradle);cradle.position.set(0,.35,.42);cradle.add(slide);slide.position.z=-.09;
 heavyGun(slide).position.z=.09;tip.position.set(0,.03,1.59);mag.position.set(-.05,-.06,.18);slide.add(tip,mag);
 scene.add(root);root.position.copy(groundV(x,z));root.rotation.y=yaw;
 const u=tankUnit({root,model,body,tracks,turret,cradle,guns:[tip],rise:1.875},false,0xe53426);
 Object.assign(u,{kind:{...HUMVEE},mag,crew:[],hp:260,max:260,dummy:true,station,post:false,seed:3});
 tankPose(u,null,.01);u.root.updateMatrixWorld(true);cars.push(u);return u
}
// ---- Getting in and out.
const boarders=u=>units.filter(e=>e.mounting?.u===u),seatWorld=(u,seat)=>(seat.on==='turret'?u.turret:u.body).localToWorld(new T.Vector3(...seat.at));
const roomIn=u=>u.hp>0&&!u.enemy&&!u.leaving?u.kind.seats.length-u.crew.length-boarders(u).length:0;
const inSeat=(u,i)=>u.crew.some(r=>r.seat===i&&r.k>=1&&!r.out),gunReady=u=>u.crew.some(r=>u.kind.seats[r.seat].gun&&r.k>=1&&!r.out);
const doorSpots=u=>u.kind.doors.map(([x,z])=>{const a=u.root.rotation.y;return groundV(u.p.x+x*Math.cos(a)+z*Math.sin(a),u.p.z-x*Math.sin(a)+z*Math.cos(a))}).filter(p=>!hit(p.x,p.z,.3)&&outOfPlay(p)<=0);
const canRide=u=>!u.tank&&u.role!=='butler'&&!u.tower&&!u.climb;
function carAt(x,y){return cars.filter(u=>u.hp>0&&u.root.visible&&near(u,x,y)).sort((a,b)=>{const d=u=>{const [i,j]=at(u.p,.95);return Math.hypot(i-x,j-y)};return d(a)-d(b)})[0]}
// What each seat is for, and how many a new man can still have. One who got in without a choice gives way.
const seatKind=s=>s.wheel?'driver':s.gun?'gunner':'passenger';
const hasSeat=u=>u.hp>0&&!u.enemy&&!u.leaving&&u.crew.length<u.kind.seats.length;
const seatsFor=(u,want)=>!hasSeat(u)?0:Math.min(u.kind.seats.length-u.crew.length,u.kind.seats.filter((s,i)=>seatKind(s)===want&&!u.crew.some(r=>r.seat===i&&r.given)).length-boarders(u).filter(e=>e.mounting.want===want).length);
const openSeat=(u,want)=>u.kind.seats.findIndex((s,i)=>(!want||seatKind(s)===want)&&!u.crew.some(r=>r.seat===i));
function slideTo(u,r,seat){r.from=u.body.worldToLocal(r.e.p.clone());r.slid=r.seat;r.seat=seat;r.k=0}
// Puts the next man in a seat. Whoever had it takes his.
function giveSeat(u,want){
 const i=u.kind.seats.findIndex(s=>seatKind(s)===want),now=u.crew.find(r=>r.seat===i);
 if(u.leaving||u.crew.some(r=>r.k<1))return say('Wait until they are seated.');
 const after=[...u.crew].sort((a,b)=>(a.seat-i+99)%99-(b.seat-i+99)%99).find(r=>r!==now);if(!after)return;
 const old=after.seat;slideTo(u,after,i);after.given=true;if(now){slideTo(u,now,old);now.given=true}report('click');refresh()
}
function boardOrder(x,y){const u=carAt(x,y);return !!u&&sendAboard(u,chosen())}
// The nearest vehicle these men could get into.
const carFor=list=>cars.filter(u=>hasSeat(u)&&u.root.visible&&list.some(e=>(e.station||null)===(u.station||null))).sort((a,b)=>D(a.p,list[0].p)-D(b.p,list[0].p))[0];
function loadSeat(want){const list=chosen().filter(canRide),u=list.length&&carFor(list);if(u)sendAboard(u,list,want)}
function sendAboard(u,men,want){
 const list=men.filter(e=>canRide(e)&&(e.station||null)===(u.station||null)&&(want?e.mounting?.want!==want:e.mounting?.u!==u));
 if(!list.length)return false;
 const room=want?seatsFor(u,want):roomIn(u);if(room<=0){say(want?'The '+want+(want==='passenger'?' seats are':'\'s seat is')+' taken.':'No room left in there.');return true}
 const spots=doorSpots(u);let sent=0;
 for(const e of list.sort((a,b)=>D(a.p,u.p)-D(b.p,u.p)).slice(0,room)){
  for(const p of [...spots].sort((a,b)=>D(a,e.p)-D(b,e.p))){
   const path=D(e.p,p)<.4?[]:route(e.p,p,.29);if(!path.length&&D(e.p,p)>=.4)continue;
   takeControl(e);e.slot=null;e.watch=e.prone=e.post=false;e.focus=e.pursuing=null;e.path=path;e.mounting={u,path,want};sent++;break
  }
 }
 say(!sent?'No way to reach it.':list.length>room?(want?'Sending '+room+'. ':'')+'Room for '+room+(want?' '+want+(room>1?'s':'')+'.':' in there.'):'On the way.');if(sent)report('click');refresh();return true
}
function vehicleHint(x,y){
 const u=carAt(x,y);if(!u||!chosen().some(canRide))return false;
 const [a,b]=at(u.p,3.1),room=roomIn(u),free=w=>!u.kind.seats.some(s=>seatKind(s)===w)||u.crew.some(r=>seatKind(u.kind.seats[r.seat])===w)?'':w+', ',seats=(free('driver')+free('gunner')),msg=room>0?u.kind.fixed?'Right-click to man the gun':'Right-click to get in. Open: '+(seats||room+' passenger, ').slice(0,-2):u.kind.fixed?'Manned':'Full';
 ctx.save();ctx.textAlign='center';ctx.font='bold 13px Segoe UI';const w=ctx.measureText(msg).width+20;
 ctx.fillStyle='#1b211df0';ctx.fillRect(a-w/2,b-16,w,22);ctx.fillStyle='#fff1ca';ctx.fillText(msg,a,b);ctx.restore();canvas.style.cursor='pointer';return true
}
const crewTag=u=>{if(!u.kind.fixed)u.kind.tag=u.kind.short+' '+u.crew.length+'/'+u.kind.seats.length};
function climbAboard(e,u,want){
 takeControl(e);e.mounting=null;e.path=[];e.pace=0;e.kneel=0;e.reload=null;units.splice(units.indexOf(e),1);e.circle.visible=false;const own=e.selected;e.selected=false;
 let seat=openSeat(u,want);
 if(seat<0){const r=u.crew.find(r=>!r.given&&!r.out&&seatKind(u.kind.seats[r.seat])===want);if(r){seat=r.seat;slideTo(u,r,openSeat(u))}else{seat=openSeat(u);want=null}}
 u.crew.push({e,seat,given:!!want,k:0,from:e.p.clone(),yaw:e.root.rotation.y,gun:{p:e.carbine.position.clone(),q:e.carbine.quaternion.clone()}});
 if(u.dummy&&!u.kind.fixed){u.dummy=false;u.cd=.5;u.bearing=undefined}
 crewTag(u);
 // The last one through the door hands the selection to the vehicle.
 if(own&&!u.kind.fixed&&!chosen().length)select([u]);else refresh()
}
function climbDown(u){
 if(!u.crew.length||u.leaving)return;
 if(!doorSpots(u).length)return say('No room to climb out here.');
 u.leaving=true;u.path=[];u.focus=u.forced=null;u.swinging=null;refresh()
}
// Puts a man back on his feet beside the vehicle.
function setDown(u,r,p){
 const e=r.e;u.crew.splice(u.crew.indexOf(r),1);restore(e);e.seat=null;e.carbine.visible=true;e.carbine.position.copy(r.gun.p);e.carbine.quaternion.copy(r.gun.q);e.model.position.y=0;
 e.p.copy(p);e.root.rotation.set(0,u.root.rotation.y,0);e.root.visible=true;e.path=[];e.pace=0;e.aware=null;units.push(e);return e
}
// An empty vehicle is solid, so that routes go round it.
function parkCar(u,on){
 if(!!u.blocks===on)return;
 if(on){
  u.blocks=[-1.5,0,1.5].map(k=>({x:u.p.x+k*Math.sin(u.root.rotation.y),z:u.p.z+k*Math.cos(u.root.rotation.y),w:1.9,d:1.9,h:.9,kind:'parked'}));
  for(const [k,l] of cellGrid(u.blocks)){if(!cells.has(k))cells.set(k,[]);cells.get(k).push(...l)}
 }else{for(const l of cells.values())for(let i=l.length;i--;)if(u.blocks.includes(l[i]))l.splice(i,1);u.blocks=null}
}
function scrapCar(u){parkCar(u,false);for(const r of u.crew)scene.remove(r.e.root,r.e.circle);u.crew=[];cars.splice(cars.indexOf(u),1)}
function vehicleTick(dt){
 if(!cars.length)return;
 for(const e of [...units]){
  const b=e.mounting;if(!b)continue;
  // Any later order drops this one.
  if(!alive(e)||b.u.hp<=0||b.u.leaving||e.fleeing||e.path!==b.path&&e.path.length)e.mounting=null;
  else if(!e.path.length){if(D(e.p,b.u.p)<3.9&&b.u.crew.length<b.u.kind.seats.length&&!(Math.abs(b.u.pace)>.5))climbAboard(e,b.u,b.want);else e.mounting=null}
 }
 for(const u of [...cars]){
  if(u.hp<=0){
   // Everybody is thrown clear, and hurt.
   const spots=doorSpots(u);u.leaving=false;
   for(const [i,r] of [...u.crew].entries()){const e=setDown(u,r,(spots[i%spots.length]||u.p).clone());damage(e,45+Math.round(rand()*30),u.p.clone(),true)}
   parkCar(u,false);continue
  }
  const crew=u.crew;
  // Somebody without a given seat slides across to the wheel, or to the gun when he is on his own.
  if(crew.length&&!u.leaving&&crew.every(r=>r.k>=1)){
   const r=crew.find(r=>!r.given),want=u.path.length||u.byHand?0:crew.length===1?u.kind.seats.findIndex(s=>s.gun):-1;
   if(want>=0&&!crew.some(r=>r.seat===want)){
    if(r)slideTo(u,r,want);
    else if(!want&&!boarders(u).some(e=>e.mounting.want==='driver')){u.path=[];u.forced=null;if(u.selected)say('Nobody is driving. Load a driver first.')}
   }
  }
  let next=u.leaving&&!crew.some(r=>r.out&&r.k>.55)&&Math.abs(u.pace||0)<.3;
  for(const r of [...crew]){
   if(next&&!r.out&&r.k>=1){const spots=doorSpots(u).filter(p=>!units.some(v=>!v.tank&&alive(v)&&D(v.p,p)<.6));if(spots.length){r.out=true;r.slid=null;r.from=spots.sort((a,b)=>D(a,r.e.p)-D(b,r.e.p))[0];r.yaw=u.root.rotation.y;next=false}}
   r.k=clamp(r.k+(r.out?-dt/.8:dt/(r.slid!=null?.6:1)),0,1);
   if(r.out&&r.k<=0){
    const e=setDown(u,r,r.from);(u.landed??=[]).push(e);
    if(!crew.length){const own=u.selected,list=u.landed;u.landed=null;u.leaving=false;u.dummy=true;u.selected=false;u.circle.visible=false;u.pace=0;if(own)select(list);else refresh()}
   }
  }
  if(u.kind.fixed)continue;
  // Nobody at the wheel, no driving.
  u.kind.speed=inSeat(u,0)&&!u.leaving?HUMVEE.speed:.001;u.holdFire=!gunReady(u);
  crewTag(u);
  const turn=wrap(u.root.rotation.y-(u.wasYaw??u.root.rotation.y))/dt,v=u.pace||0;u.wasYaw=u.root.rotation.y;
  const lock=Math.abs(v)>.2?clamp(Math.atan(3.3*turn/v),-.55,.55):0;u.root.userData.lock=(u.root.userData.lock||0)+(lock-(u.root.userData.lock||0))*Math.min(1,dt*9);
  if(v)u.tracks.forEach(setTrack);
  parkCar(u,!!u.dummy)
 }
}
// After everything has moved: put each man in his place and his hands on the wheel or the gun.
function crewPose(dt){
 for(const u of cars){
  if(!u.crew.length)continue;u.root.updateMatrixWorld(true);
  const hull=u.body.getWorldQuaternion(new T.Quaternion()),level=new T.Quaternion(),spin=(y,q)=>q.clone().multiply(new T.Quaternion().setFromAxisAngle(Y,y));
  for(const r of u.crew){
   const {e}=r,seat=u.kind.seats[r.seat],k=smooth(r.k),stand=seat.gun,to=seatWorld(u,seat),from=r.slid!=null?u.body.localToWorld(r.from.clone()):r.from;
   e.p.lerpVectors(from,to,k);e.p.y+=(r.slid!=null?.12:.8)*Math.sin(Math.PI*k);
   // Standing soldiers face .59 off their root. Seated ones face straight ahead.
   const at=stand?spin(u.turret.rotation.y-.3,hull):hull,was=r.slid!=null?hull:spin(r.yaw,level);
   e.root.quaternion.copy(was).slerp(at,k);e.root.visible=u.root.visible;
   e.moving=false;e.seat=stand?null:{...e.seat,k:smooth((r.k-.45)/.55),drop:.51};e.kneel=0;e.watch=e.prone=false;pose(e,null,false,dt);e.carbine.visible=false;
   if(r.k<.6)continue;
   const remember=b=>{if(!e.rest.has(b))e.rest.set(b,b.quaternion.clone());return b},w=smooth((r.k-.6)/.4);e.root.updateMatrixWorld(true);
   for(const s of ['L','R']){
    const q=s==='L'?1:-1;
    if(stand)reachLeft(e,remember,u.guns[0].parent.localToWorld(new T.Vector3(q*(u.kind.grip?.[0]??.09),u.kind.grip?.[1]??.03,u.kind.grip?.[2]??-.24)),w,V(.8*q,-.4,-.5),s);
    else if(seat.wheel){const [x,y,z]=seat.wheel;reachLeft(e,remember,u.body.localToWorld(new T.Vector3(x+q*.17,y+.04,z-.02)),w,V(.8*q,0,-.6),s)}
    else reachLeft(e,remember,u.body.localToWorld(new T.Vector3(seat.at[0]+q*.16,seat.at[1]+.62,seat.at[2]+.36)),w,V(.8*q,0,-.6),s)
   }
  }
 }
}
const manName={rifle:'Rifleman',gunner:'Machine gunner',medic:'Medic',scout:'Scout',engineer:'Engineer',bazooka:'Demolitions',commander:'Commander',pilot:'Mech pilot',radio:'Radio operator'};
function vehicleButtons(button){
 const list=chosen().filter(u=>u.crew?.length),foot=chosen().filter(canRide),car=foot.length&&carFor(foot);
 if(car)for(const [want,name] of car.kind.fixed?[['gunner','Man the gun']]:[['driver','Load driver'],['gunner','Load gunner'],['passenger','Load passengers']]){
  const n=seatsFor(car,want),b=button(name+(n>0?want==='passenger'?' · '+n+' free':'':' · taken'),()=>loadSeat(want),foot.some(e=>e.mounting?.want===want));
  b.disabled=n<=0&&!foot.some(e=>e.mounting?.want===want);b.title=want==='driver'?'The nearest selected soldier walks over and drives':want==='gunner'?'The nearest selected soldier walks over and takes the '+(car.kind.fixed?'gun':'roof gun'):'The selected soldiers walk over and ride along'
 }
 if(list.length===1){
  const u=list[0],count=w=>u.crew.filter(r=>seatKind(u.kind.seats[r.seat])===w);
  for(const [want,name] of [['driver','Driver'],['gunner','Gunner']]){
   const r=count(want)[0],b=button(name+': '+(r?manName[r.e.role]||'Rifleman':'nobody'),()=>giveSeat(u,want));
   b.disabled=u.leaving||!(u.crew.length>(r?1:0));b.title='Press to put the next man in this seat. They trade places.'
  }
  const b=button('Passengers: '+count('passenger').length+' of '+u.kind.seats.filter(s=>seatKind(s)==='passenger').length,()=>{});b.disabled=true
 }
 if(list.length)button('Climb out',()=>list.forEach(climbDown),list.every(u=>u.leaving)).title='Everybody gets out and the vehicle waits here'
}
// ---- A pen to try it in, on the empty ground behind the drills.
const motorPool={name:'Humvee',manual:true,x:18,z:-49,half:24,deep:12,yaw:0,view:52,walls:[],
 red:[[-15,4.6],[-13.4,4.6,'gunner'],[-11.8,4.6,'engineer'],[-10.2,4.6,'medic'],[-8.6,4.6]],
 blue:[[13,-7],[14.6,-7.6],[16.2,-7],[19,2,'gunner'],[20.4,2.8],[-4,-9.4],[-2.6,-9.4],[17,-2.5,'tank']],
 restock(){if(this.car)scrapCar(this.car);const u=this.car=spawnHumvee(this.x-19,this.z-1,Math.PI/2,this);this.units.push(u)},
 result(){
  const u=this.car,down=this.units.filter(v=>v.enemy&&!alive(v)).length;
  if(u.hp<=0)return 'Humvee lost. Reset Humvee for a new one.';
  if(!u.crew.length)return HUMVEE.tip;
  return (u.crew.length===1?'One man drives, or fires when he stops. Send a second for the gun. ':'Right-click the ground to drive and a Blue unit to fire. ')+down+' of '+this.blue.length+' down.'
 }};
if(!tutorialRange())drills.push(motorPool);
function tutorialRange(){return new URLSearchParams(window.location?.search).get('tutorial')==='1'}
