'use strict';
// The recon train: a clockwork toy with a periscope, found in the safe at Stores on Dead Freight.
// Once found it comes along on every mission. A soldier sets it down and picks it up, the player
// drives it, the squad sees what it sees, and the enemy shoots it when they notice it.

// Easter eggs found so far, as a list of short names in the order they turned up.
function foundEggs(){try{const list=JSON.parse(localStorage.getItem('oa.eggs'));return Array.isArray(list)?list:[]}catch{return []}}
// False if this browser would not save it.
function findEgg(id){
 const list=foundEggs();if(list.includes(id))return true;
 try{localStorage.setItem('oa.eggs',JSON.stringify([...list,id]));return true}catch{return false}
}
// Posed like a unit where sight and aiming are concerned, but never in `units`.
const toyTrain={role:'toy',hp:1,aimHeight:.2,model:{position:{y:0}},p:new THREE.Vector3(),path:[],trail:[],pace:0,run:0,out:false,on:false,lost:false,owned:foundEggs().includes('train')};
const toyScale=1.3,toySpeed=4.6,toyWide=.19; // Narrower than .2, so a shut door stops it: it cannot reach the handle.

// Engine, tender and caboose on their own groups, nose towards +z, standing on y 0.
function toyTrainModel(){
 const g=new T.Group(),black=0x22262a,orange=0xe8842a,brass=0xd8ae4e,red=0xb23a28,cream=0xeadfbf,cars=[],rods=[];g.name='Recon train';
 const car=(z,draw)=>{const c=new T.Group(),s=sculpt(404+cars.length);draw(s);s.mesh(c);c.scale.setScalar(toyScale);c.position.z=z*toyScale;c.userData.z=z;g.add(c);cars.push(c);return c};
 const wheels=(s,list,r)=>{for(const z of list)for(const q of [-1,1]){s.rod(q*.095,r,z,r*2,.03,red,0,0,Math.PI/2);s.rod(q*.112,r,z,r*.8,.012,brass,0,0,Math.PI/2)}};
 const engine=car(0,s=>{
  wheels(s,[.02,-.13],.062);wheels(s,[.19,.27],.04);
  s.box(0,.09,.02,.15,.04,.6,black);s.box(0,.075,.325,.21,.04,.03,red);for(const q of [-1,1])s.rod(q*.06,.08,.345,.04,.02,brass,Math.PI/2);
  s.rod(0,.19,.1,.165,.38,black,Math.PI/2);for(const z of [-.05,.09,.22])s.rod(0,.19,z,.172,.018,brass,Math.PI/2);s.rod(0,.19,.295,.14,.02,0x3b4145,Math.PI/2);
  s.rod(0,.31,.22,.05,.1,black);s.rod(0,.365,.22,.075,.025,orange);s.geo(sceneryBall,0,.285,.09,.035,.035,.035,brass);s.geo(sceneryBall,0,.285,-.02,.03,.03,.03,brass);
  s.rod(0,.29,.3,.05,.035,brass,Math.PI/2);s.rod(0,.29,.32,.038,.012,0xfff3c4,Math.PI/2);
  s.box(0,.2,-.2,.2,.2,.2,orange);s.box(0,.315,-.2,.24,.03,.25,black);for(const q of [-1,1]){s.box(q*.101,.235,-.2,.006,.08,.11,0x9fc0c6);s.box(q*.101,.14,-.2,.006,.02,.19,cream)}
  // The winding key.
  s.rod(.13,.17,-.2,.014,.07,brass,0,0,Math.PI/2);s.box(.17,.17,-.2,.012,.09,.035,brass)
 });
 for(const q of [-1,1]){const r=new T.Group(),s=sculpt(9);s.box(0,0,0,.012,.018,.19,brass);s.mesh(r);r.position.set(q*.122,.062,-.055);engine.add(r);rods.push(r)}
 car(-.52,s=>{wheels(s,[.09,-.09],.04);s.box(0,.085,0,.15,.03,.36,black);s.box(0,.165,0,.19,.14,.33,orange);s.box(0,.165,0,.194,.025,.334,cream);for(let i=0;i<9;i++)s.geo(sceneryBall,(i%3-1)*.05,.24,(Math.floor(i/3)-1)*.09,.04,.03,.05,0x17191b)});
 car(-.95,s=>{
  wheels(s,[.12,-.12],.04);s.box(0,.085,0,.16,.03,.44,black);s.box(0,.18,0,.19,.17,.36,red);s.box(0,.275,0,.23,.025,.44,black);for(const z of [-.09,.09])for(const q of [-1,1])s.box(q*.097,.2,z,.006,.07,.08,0xf0d48a);
  // The periscope, and the lens that does the looking.
  s.box(0,.32,0,.11,.08,.13,red);s.rod(0,.46,0,.032,.24,0x4c555a);s.box(0,.6,.02,.075,.065,.12,0x39413e);s.rod(0,.6,.085,.052,.02,brass,Math.PI/2);s.rod(0,.6,.097,.04,.006,0x86d6e8,Math.PI/2)
 });
 // Side rods go round with the wheels: d is how far it has rolled.
 g.userData={cars,roll(d){const a=d/(.062*toyScale);for(const [i,r] of rods.entries()){r.position.y=.062+.03*Math.cos(a+i*1.57);r.position.z=-.055+.03*Math.sin(a+i*1.57)}}};
 return g
}

// ---- A soldier crouches and works at something with his right hand. Ends early if he is hurt or sent away.
const stoops=[];
function stoop(u,p,act,wait=0,during){
 takeControl(u);u.focus=u.slot=null;u.watch=false;u.path=[];
 const g=new T.Object3D(),lid=new T.Object3D();lid.position.set(0,-.52,-.08);g.add(lid);g.position.copy(p);g.userData.lid=lid;
 u.openCase={g,t:0,low:true,wait,act,during,u};stoops.push(u.openCase)
}
function stoopTick(dt){
 for(let i=stoops.length;i--;){
  const c=stoops[i],{u}=c,mine=u.openCase===c;
  if(mine&&alive(u)&&!u.path.length){
   c.t+=dt;
   if(c.wait>0&&c.t>.6){c.wait-=dt;c.t=.6;c.during?.(c.wait)}
   if(c.t>.6&&!c.done){c.done=true;c.act(u)}
   if(c.t<1.22)continue
  }
  if(mine){u.openCase=null;u.carbine.visible=true}
  stoops.splice(i,1)
 }
}
const canStoop=u=>alive(u)&&!u.tank&&!u.tower&&!u.toss&&!u.climb&&!u.fleeing&&!u.openCase&&!u.stationJob&&u.role!=='butler';

// ---- Setting it down, driving it and picking it up
function winTrain(u){
 toyTrain.owned=true;const kept=findEgg('train');
 speak(u,'It is a toy train. Somebody put a periscope on it.',5);sound(760,.06,.4);
 say(kept?'Recon train found. Press N to set it down. It comes along on every mission now.':'Recon train found, but this browser would not save it. It is yours for this mission.');notice=clock+9;refresh()
}
function setTrain(){
 const t=toyTrain,men=chosen().filter(u=>!u.tank),u=men.find(canStoop);
 if(!t.owned||practice||t.out)return;
 if(t.lost)return say('The recon train is wrecked. You will have another on the next mission.');
 if(!u)return say(men.some(v=>v.tower)?'He has to be on the ground to set the train down.':'Select a soldier on foot to set the train down.');
 // A free strip of ground in front of him, or as near to that as there is.
 let at=null;
 for(let i=0;i<8&&!at;i++){
  const a=u.root.rotation.y+(i%2?-1:1)*Math.ceil(i/2)*Math.PI/4,c=groundV(u.p.x+.62*Math.sin(a),u.p.z+.62*Math.cos(a)),dir=V(Math.cos(a),-Math.sin(a));
  const ends=[-1,1].map(k=>c.clone().addScaledVector(dir,k));
  if(!hit(c.x,c.z,toyWide)&&clear(ends[0],ends[1],toyWide)&&ends.every(p=>!hit(p.x,p.z,toyWide)))at={c,dir}
 }
 if(!at)return say('No room for the train here.');
 stoop(u,at.c,()=>{
  if(!t.g){t.g=toyTrainModel();scene.add(t.g)}
  t.p.copy(at.c).addScaledVector(at.dir,1);t.trail=[at.c.clone().addScaledVector(at.dir,-1)];t.path=[];t.pace=0;t.out=true;
  poseTrain();report('click',t.p);horn([1320,1660],.035,.4);selectTrain();sceneryVersion++
 })
}
function selectTrain(){select([]);toyTrain.on=true;refresh()}
function driveTrain(p){
 const t=toyTrain;t.hand?.stop();t.hand=null;
 t.path=route(t.p,groundV(p.x,p.z),toyWide);
 if(!t.path.length||D(t.path.at(-1),p)>1.2)say('The train cannot get all the way there.');
 sound(480,.03,.09)
}
function liftTrain(){
 const t=toyTrain,spots=[];if(!t.out)return;
 t.path=[];
 for(let i=0;i<8;i++){const p=groundV(t.p.x+.62*Math.sin(i*Math.PI/4),t.p.z+.62*Math.cos(i*Math.PI/4));if(!hit(p.x,p.z,.29)&&clear(p,t.p,.05))spots.push(p)}
 t.hand=handyman(spots,p=>Math.atan2(t.p.x-p.x,t.p.z-p.z),.1,u=>stoop(u,t.p,()=>{if(!t.out)return;stowTrain();say('Train picked up.')}));
 if(!t.hand.send()){t.hand=null;say('Nobody can reach the train.')}
}
function stowTrain(){const t=toyTrain;t.out=t.on=false;t.hand=null;t.g.visible=false;watchOff();sceneryVersion++;refresh()}
function wreckTrain(){
 const t=toyTrain;if(!t.out)return;
 t.out=t.on=false;t.lost=true;t.hand?.stop();t.hand=null;watchOff();
 for(const [i,c] of t.g.userData.cars.entries()){c.rotateY(.5-i*.4);c.rotateZ(i%2?-1.5:1.5);c.position.y+=.1;c.position.x+=.12*(i-1)}
 sparks(t.p.clone().setY(t.p.y+.2),9,0xffc76b);report('metal',t.p,'',1.6);sceneryVersion++;
 say('The recon train is wrecked. You will have another on the next mission.');refresh()
}
// Where the train was d metres back from its nose.
function trailAt(d){
 const t=toyTrain;let a=t.p;
 for(const b of t.trail){const l=D(a,b);if(d<=l)return a.clone().lerp(b,l?d/l:0);d-=l;a=b}
 return a.clone()
}
function poseTrain(){
 const {g,run,moving}=toyTrain,{cars,roll}=g.userData;g.visible=true;roll(run);
 for(const c of cars){
  const mid=(.34-c.userData.z)*toyScale,front=trailAt(mid-.2),back=trailAt(mid+.2);
  c.position.copy(front).add(back).multiplyScalar(.5);c.lookAt(front);if(moving)c.rotateZ(.025*Math.sin(run*19+mid*5))
 }
}

// ---- What the enemy makes of it. The nearest man who notices stops, stares, then shoots.
let toyWatch=null;
function watchOff(){
 if(!toyWatch)return;
 const {u,path}=toyWatch;toyWatch=null;u.turnTo=null;if(u.forced===toyTrain)u.forced=null;
 if(alive(u)&&!u.path.length&&!u.aware&&!u.focus)u.path=path
}
function toyNoticed(){
 // It is low enough to pass behind anything a round would not get over.
 const t=toyTrain,sees=(u,r)=>alive(u)&&!u.fleeing&&!u.climb&&!u.tower&&!u.absorbed&&!u.react&&(!u.aware||u.aware===t)&&!suppressed(u)&&D(u.p,t.p)<r&&clear(u.p,t.p,.02)&&!smoked(u.p,t.p);
 if(toyWatch){
  const {u}=toyWatch;if(!sees(u,11))return watchOff();
  u.turnTo=Math.atan2(t.p.x-u.p.x,t.p.z-u.p.z)-.59;u.coverCheck=Math.max(u.coverCheck||0,.2);
  // His beat, and any wish to close on the squad, wait until he is done with it.
  u.scan=1;if(u.patrol)u.patrol.next=Math.max(u.patrol.next,clock+.5);if(u.path.length)u.path=[];
  if(clock>toyWatch.at+2.6&&u.forced!==t){u.forced=t;speak(u,kids?'Got it!':'Shoot it!',2)}
  return
 }
 let best=null,near=8;
 for(const u of units)if(u.enemy&&!u.tank&&!u.actor&&!u.lost&&!u.dummy&&!u.forced&&!u.beast&&D(u.p,t.p)<near&&sees(u,near)){best=u;near=D(u.p,t.p)}
 if(!best)return;
 toyWatch={u:best,at:clock,path:best.path};best.path=[];speak(best,'Is that... a toy train?',2.6)
}
function toyTick(dt){
 const t=toyTrain;stoopTick(dt);t.hand?.step(dt);
 if(!t.out)return;
 let left=0,a=t.p;for(const p of t.path){left+=D(a,p);a=p}
 t.pace=left?Math.min(toySpeed,t.pace+6*dt,Math.sqrt(9*left)+.05):0;
 let step=t.pace*dt;const was=t.run;
 while(step>1e-4&&t.path.length){
  const p=t.path[0],d=D(t.p,p),k=d?Math.min(1,step/d):1,x=t.p.x+(p.x-t.p.x)*k,z=t.p.z+(p.z-t.p.z)*k;
  // A door shut in its face.
  if(hit(x,z,toyWide)&&!hit(t.p.x,t.p.z,toyWide)){t.path=[];break}
  if(D(t.trail[0],t.p)>.08){t.trail.unshift(t.p.clone());if(t.trail.length>40)t.trail.pop()}
  t.p.copy(groundV(x,z));t.run+=d*k;step-=d*k;if(k===1)t.path.shift()
 }
 t.moving=t.run!==was;
 if(t.moving||t.shaken)poseTrain();t.shaken=t.moving;
 if(Math.floor(t.run/.42)!==Math.floor(was/.42))report('click',t.p,'',.4);
 // Tracks do not swerve for toys.
 if(units.some(u=>u.tank&&alive(u)&&u.path.length&&D(u.p,t.p)<1.5))return wreckTrain();
 toyNoticed()
}

// ---- Pointing at it
function trainAt(x,y){if(!toyTrain.out)return false;const [i,j]=at(trailAt(.9),.25);return Math.hypot(x-i,y-j)<Math.max(20,.8*height/zoom)}
// True if the click was for the train.
function trainOrder(x,y){
 const t=toyTrain;if(!t.out)return false;
 if(!t.on){if(!trainAt(x,y)||!chosen().some(u=>!u.tank))return false;liftTrain();return true}
 if(operation?.gateAt?.(x,y)||doorAt(x,y))return false;
 driveTrain(orderPoint(x,y));return true
}
function trainButtons(button,list){
 const t=toyTrain;if(!t.owned||t.lost||practice)return;
 if(!t.out){if(list.some(u=>!u.tank))button('N  Recon train',setTrain).title='A soldier sets the toy train on the ground. Drive it with move orders. The squad sees what it sees.';return}
 button('N  Recon train',trainKey,t.on).title='Drive the train. Right-click where it should go.';
 if(t.on)button('Pick up train',liftTrain).title='The nearest soldier fetches it.'
}
function trainKey(){
 if(!toyTrain.out)return setTrain();
 selectTrain();focus.copy(toyTrain.p);viewMove=viewBack=null
}
function trainHud(){
 const t=toyTrain;if(!t.out)return;
 const k=mapScale();mini.fillStyle='#1d1812';mini.fillRect(145+t.p.x*k,145+(t.p.z-(creek?creekMid:0))*k,10,10);mini.fillStyle='#ffd23f';mini.fillRect(147+t.p.x*k,147+(t.p.z-(creek?creekMid:0))*k,6,6);
 const mid=trailAt(.9),[x,y]=at(mid,1.05);
 ctx.save();ctx.font='bold 11px Segoe UI';ctx.textAlign='center';ctx.fillStyle='#231d16e0';ctx.fillRect(x-24,y-10,48,16);ctx.fillStyle=t.on?'#ffdb70':'#d9cfae';ctx.fillText('TRAIN',x,y+2);
 if(t.on){
  const [i,j]=at(mid,.03),r=1.2*height/zoom;ctx.strokeStyle='#ffdb70';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(i,j,r,r*.7,0,0,Math.PI*2);ctx.stroke();
  if(t.path.length){ctx.setLineDash([9,8]);ctx.beginPath();ctx.moveTo(...at(t.p));for(const p of t.path)ctx.lineTo(...at(p));ctx.lineWidth=3;ctx.strokeStyle='#ffe586';ctx.stroke()}
 }
 ctx.restore();
 if(!pointer||paused||grenading||plotting)return;
 if(trainAt(pointer.x,pointer.y)){canvas.style.cursor='pointer';if(!t.on)taskChip(mid,!leftOrders&&chosen().some(u=>!u.tank)?'Right-click to pick up':'Click to drive')}
 else if(t.on&&!drag)spotMark(orderPoint(pointer.x,pointer.y))
}
