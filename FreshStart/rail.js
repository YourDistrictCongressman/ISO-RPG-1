'use strict';
// Dead Freight. The runners can work opposite sides of the yard at once.
function railMission(){
 const brass=0xd8992d,steel=0x323b3e,rust=0x97472e,cream=0xf2dcac,glass=0x234651;
 const jobs=[
  {x:-21,z:3,name:'SWITCH',time:0},
  {x:21,z:-7,name:'MANIFEST',time:0},
  {x:5,z:-15.7,name:'BOARD 404',time:0}
 ];
 // The highway bends into the yard. A dirt service road crosses it.
 const routes=[
  routeLine([[-30,118],[-26,84],[-15,60],[-12,42],[-7,28],[-1,16],[0,5],[0,-8.5]],7,'asphalt'),
  routeLine([[-118,20],[-80,10],[-56,14],[-34,9],[-19,8],[-6,5],[8,5.5],[20,9],[34,6],[52,-1],[80,5],[118,-4]],4.8,'dirt'),
  routeLine([[21,9],[25,2],[24,-6],[18,-10]],3.6,'dirt'),
  {...routeLine([[-120,-20],[120,-20]],3,'rail'),inside:false},
  {...routeLine([[-120,-26],[-20,-26],[24,-26],[60,-31],[120,-52]],3,'rail'),inside:false},
  {...routeLine([[-120,-6],[-76,2],[-52,14],[-36,20],[-29,20.35],[-18.5,20.35]],3,'rail'),inside:false}
 ];
 let train,light,lever,ledger,stash,startPoint,viewStart,door;
 let departure=0,raidAt=0,raidSide=0,platformRaid=0;
 const exhaust=[],axles=[];
 function axle(car,x,r){
  const group=new T.Group();group.name='Wheelset';group.position.set(x,.18+r,0);car.add(group);
  group.userData.radius=r;axles.push(group);
  for(const s of [-1,1]){
   const disk=(z,d,w,c)=>prop(0,z*s,0,d,d,w,c,wheelDisk,group).rotation.x=Math.PI/2;
   disk(.85,2*r,.27,0x1b2022);disk(1,r*1.67,.064,0x77736b);
   disk(1.05,r*1.35,.058,steel);disk(1.1,r*.62,.12,iron);
   for(let j=0;j<5;j++){
    const a=j*2*Math.PI/5;
    prop(.49*r*Math.cos(a),1.09*s,.49*r*Math.sin(a),.058,.045,.058,0xc8ae7e,box,group).rotation.z=a
   }
   prop(0,1.09*s,.48*r,.052,.022,.13,cream,box,group)
  }
  batchParts(group)
 }
 function shed(x,z,name,color){
  const g=site(x,z,7,4,3.7);
  const put=(a,b,y,w,d,h,c)=>prop(a,b,y,w,d,h,c,box,g);
  put(0,0,1.76,7,4,3.52,color);
  put(0,0,.3,7.1,4.1,.6,0x726b61);
  for(let i=0;i<4;i++)put(0,0,3.59+i*.15,7,4-i*.97,.16,color);
  for(const side of [-1,1]){
   put(side*3.5,0,1.8,.14,4.1,3.6,cream);
   put(0,side*1.09,3.88,7.62,2.36,.16,steel).rotation.x=side*.3;
   for(let j=-7;j<=7;j++)put(j*.5,side*1.09,3.97,.038,2.35,.04,0x666e6b).rotation.x=side*.3;
   put(side*2.39,2.04,1.87,1.39,.15,1.33,cream);
   for(const a of [-1,1])for(const b of [-1,1])put(side*2.39+.32*a,2.13,1.87+.29*b,.58,.04,.52,glass)
  }
  put(0,2.06,1.35,2.83,.15,2.7,iron);
  for(let i=0;i<11;i++)put(0,2.16,.35+i*.211,2.56,.09,.189,i%2?0x8f8874:0x9f987d);
  signBoard(g,name,0,2.12,3.05,3.35,'#263633');
  batchParts(g)
 }
 function railcar(x,engine){
  const car=new T.Group();if(train)train.add(car);car.position.x=x;
  const put=(a,b,y,w,d,h,c,geo)=>prop(a,b,y,w,d,h,c,geo,car);
  if(!engine){
  put(0,0,.94,8,2.55,.38,steel);put(0,0,.76,8.58,.48,.29,iron);
   for(const bogie of [-2.49,2.49]){
    for(const side of [-1,1])put(bogie,side*.78,.69,2.13,.29,.31,iron);
    for(const wheel of [-.61,.61])axle(car,bogie+wheel,.415)
   }
  }
  if(engine){
   const yellow=0xe4a424,band=0xb73924,roof=0x565758;
   put(-.76,0,.94,11.72,2.72,.39,steel);
   put(-.76,0,1.21,11.74,2.8,.16,yellow);
   put(-.76,0,1.11,11.74,2.84,.073,band);
   put(-.71,0,.65,3.3,2.02,.71,iron);
   put(-3.32,0,2.31,6.17,1.93,2.09,yellow);
   for(const s of [-1,1])put(.35,s*.93,2.31,1.18,.08,2.09,yellow);
   put(.33,0,1.32,1.18,1.8,.06,steel);
   put(.32,0,3.54,1.2,1.89,.36,steel);
   put(-2.74,0,3.39,7.37,1.99,.081,band);
   put(-2.74,0,3.66,7.4,2.07,.49,roof);
   put(-1.65,0,4.03,.55,.45,.35,iron);
   for(const x of [-5.59,-4.42,-3.25]){
    put(x,0,3.95,1.04,1.04,.15,iron,pole);
    for(let i=-3;i<=3;i++)put(x+i*.12,0,4.04,.034,.85,.035,roof)
   }
   // Narrow cab door opens onto the steps, directly above the boarding point.
   put(3.19,0,2,.14,2.52,1.45,yellow);
   for(const s of [-1,1])put(.92,.89*s,2.48,.12,.74,2.42,yellow);
   put(.92,0,3.51,.12,1.05,.36,steel);
   put(.28,-.68,1.66,.84,.4,.62,0x684838);
   put(.28,-.68,2,.94,.45,.09,0x926647);
   put(.31,.74,2.24,.68,.28,1.84,steel);
   put(2.38,.65,1.71,.44,.42,.84,iron);
   put(2.38,.65,2.15,.61,.61,.12,0x584536);
   put(2.1,.65,2.46,.1,.62,.72,0x584536);
   const driver=ranchHand(0,0,0xd9d3c2,0x604537,'conductor');
   driver.root.name='Conductor';car.add(driver.root);driver.root.position.set(2.37,1.73,.65);
   driver.root.rotation.y=Math.PI/2;driver.pose(0,false,'seat');
   for(const {arm,elbow} of driver.arms){arm.rotation.x=-.85;elbow.rotation.x=-1.18}
   for(const s of [-1,1]){
    put(2.91,.62+s*.16,2.75,.04,.04,.28,iron,pole).rotation.z=.35;
    put(2.86,.62+s*.16,2.89,.08,.08,.08,red,ball)
   }
   put(2.94,0,2.57,.42,2.18,.16,steel);
   for(const x of [-4.58,3.36])for(const dx of [-1,0,1])axle(car,x+dx,.455);
   for(const z of [-1.18,0,1.18])put(3.226,z,3.19,.12,.079,1,roof);
   put(2.05,0,3.71,2.49,2.57,.085,band);
   put(2.05,0,3.84,2.65,2.8,.2,roof);
   put(2.05,0,4.09,2.65,2.06,.35,roof);
   const hood=box.clone(),pos=hood.attributes.position;
   for(let i=0;i<pos.count;i++)if(pos.getX(i)>0){
    if(pos.getY(i)>0)pos.setY(i,.24);
    pos.setZ(i,pos.getZ(i)*.84)
   }
   hood.computeVertexNormals();put(4,0,1.98,1.5,1.92,1.37,yellow,hood);
   put(4.81,0,1.05,.25,2.63,.89,steel);
   put(5.09,0,.78,.6,.43,.39,iron);
   for(const s of [-1,1]){
    put(2.05,1.12*s,4,2.65,.77,.17,roof).rotation.x=s*.58;
    vehicleGlass(put(3.25,.59*s,3.18,.036,1.13,.96,glass));
    put(3.323,.56*s,3.3,.05,.028,.72,iron).rotation.x=.48;
    put(2.49,s*1.19,2.02,1.53,.14,1.5,yellow);
    for(const x of [1.78,3.16])put(x,s*1.19,3.18,.16,.14,1,yellow);
    vehicleGlass(put(2.47,1.21*s,3.17,1.25,.035,1,glass));
    put(2.44,1.4*s,3.64,1.46,.53,.071,roof).rotation.x=s*.2;
    if(s<0)put(1.35,s*1.2,2.23,.8,.12,1.95,yellow);
    put(1.35,s*1.2,3.46,.81,.12,.46,yellow);
    for(const x of [.963,1.73]){
     put(x,s*1.47,.84,.065,.16,.94,steel);
     put(x,s*1.36,1.86,.054,.055,1.64,cream);
     for(const y of [1.2,2.65])put(x,s*1.29,y,.065,.26,.067,cream)
    }
    for(let i=0;i<3;i++)put(1.34,s*1.47,.44+i*.29,.82,.36,.086,steel);
    put(-2.71,s*1.36,1.74,.048,.048,.98,cream);
    for(let j=0;j<9;j++){
     put(-6.32+j*.86,s*1.36,1.78,.046,.046,.98,cream);
     put(-6.25+j*.81,s*.976,2.24,.028,.032,1.81,rust);
     put(-6.09+j*.81,s*1.001,2.94,.17,.045,.052,iron)
    }
    put(-2.85,1.36*s,2.27,7.02,.055,.06,cream);
    for(let j=0;j<3;j++){
     put(-5.52+j*1.47,s*1.04,3.59,1.37,.13,.57,iron);
     for(let k=-2;k<=2;k++)put(-5.52+j*1.47,s*1.119,3.58+k*.094,1.31,.03,.024,roof)
    }
    for(const x of [-4.58,3.36])put(x,s*.76,.69,3.09,.29,.27,steel);
    put(4.04,s*1.28,2.21,1.74,.06,.068,cream);
    for(const x of [3.35,4.82])put(x,s*1.28,1.75,.064,.064,.98,cream);
    put(4.79,s*.48,2.04,.43,.43,.12,iron,pole).rotation.z=Math.PI/2;
    put(4.86,s*.48,2.04,.31,.31,.09,0xfff1bc,pole).rotation.z=Math.PI/2;
    put(1.64,s*.45,4.37,.29,.29,.72,iron,pole).rotation.z=Math.PI/2;
    const number=signBoard(car,'404',3.39,s*.52,4.025,.77,'#151d25');
    number.rotation.y=Math.PI/2;number.scale.y=2
   }
   door=new T.Group();car.add(door);door.position.set(1.025,1.3,1.336);
   prop(.35,0,.62,.71,.07,1.24,yellow,box,door);
   for(const x of [.04,.66])prop(x,0,1.58,.082,.07,.72,yellow,box,door);
   prop(.35,0,1.91,.71,.08,.09,yellow,box,door);
   vehicleGlass(prop(.35,0,1.56,.56,.035,.63,glass,box,door));
   prop(.53,.075,.91,.058,.08,.23,iron,box,door);
   signBoard(car,'G U L F   •   4 0 4',-2.87,1.042,2.63,5.36,'#9b3323');
   signBoard(car,'404',2.46,1.295,2.25,.93,'#8d301c').scale.y=1.8;
   paintedMetal(car,new Map([[colors[yellow],7],[colors[roof],8],[colors[steel],8]]))
  }else{
   put(0,0,2.45,7.78,2.49,2.64,rust);put(0,0,3.85,7.94,2.63,.19,iron);
   for(const s of [-1,1]){
    for(let i=-7;i<=7;i++)put(i*.53,s*1.25,2.44,.065,.087,2.59,iron);
    put(0,s*1.33,2.43,2.43,.14,2.46,0x79351f);
    for(let i=0;i<8;i++)put(0,s*1.41,1.39+i*.3,2.33,.07,.069,iron);
    put(0,s*1.46,2.48,.12,.09,.83,cream)
   }
   for(let i=-7;i<=7;i++)put(i*.53,0,3.97,.08,2.57,.059,0x785645);
   signBoard(car,'RED LINE',-2.56,1.32,2.98,1.97,'#8d3527').scale.y=1.52
  }
  batchParts(car);return car
 }
 // A retired boxcar on a short, disconnected siding.
 let hopper,woke,reward,spark,smelled;
 function siding(){
  const car=site(-24,20.35,7.5,2.52,3.65);
  const put=(x,z,y,w,d,h,c,geo)=>prop(x,z,y,w,d,h,c,geo,car);
  for(let i=-7;i<=7;i++)put(i*.72,0,.05,.2,3,.1,iron);
  put(0,0,.86,7.5,2.55,.22,steel);
  put(0,-1.19,2.25,7.46,.12,2.62,rust);
  put(0,0,3.61,7.64,2.66,.16,iron);
  for(const s of [-1,1]){
   put(0,s*.84,.15,10.6,.1,.12,steel);
   put(s*3.68,0,2.25,.14,2.5,2.62,rust);
   put(s*2.54,1.19,2.25,2.36,.13,2.61,rust);
   for(let j=0;j<6;j++)put(s*(1.4+j*.45),1.27,2.26,.065,.08,2.63,iron);
   for(const x of [-3,-2,2,3]){
    put(x,s*.88,.54,.79,.79,.27,iron,wheelDisk).rotation.x=Math.PI/2;
    put(x,s*1.04,.54,.37,.37,.09,steel,wheelDisk).rotation.x=Math.PI/2
   }
  }
  put(-2.57,1.37,2.2,2.36,.12,2.44,0x714034);
  for(let i=0;i<10;i++)put(-2.57,1.45,1.16+i*.23,2.32,.06,.035,iron);
  put(-1,1.42,3.47,5.8,.1,.08,steel);
  put(0,.86,1.16,.81,.73,.43,0x715236);
  put(0,.86,1.4,.88,.73,.15,0x77734a,rock);
  put(.93,.43,1.22,.65,.6,.62,0xa33e2c,rock);
  put(.91,.45,1.68,.06,.06,1.49,0x916234,pole).rotation.z=-.49;
  put(1.08,.43,1.56,.16,.16,.13,cream,rock);
  paintedMetal(car,new Map([[colors[rust],8]]));batchParts(car);
  const man=ranchHand(-24,21.64,0x71808a,0xb3aba1,'hopper');
  man.root.name='Freight hopper';man.root.position.y=.97;
  hopper=operation.speaker={...man,p:man.root.position,model:man.body,hp:1};
  hopper.root.visible=false;spark=glint(-24,2.3,21.9,4)
 }
 // The hopper sits just inside the open door. A grazing view down the
 // outside of the car must not reveal him through the sliding panels.
 function throughDoor(u,p){
  return u.p.z>p.z&&(D(u.p,p)<4.55||u.p.z-p.z>Math.abs(u.p.x-p.x)*.5)&&canSee(u,p)
 }
 function syncSight(squad){
  hopper.root.visible=clearFog||squad.some(u=>throughDoor(u,hopper.p));
  if(reward)reward.visible=clock-woke>.83&&inTeamSight(squad,reward.position)
 }
 function visit(squad){
  const {p,torso,arms,head,legs,body}=hopper;
  const nearby=squad.some(u=>D(u.p,p)<4.55&&throughDoor(u,p));
  if(woke===undefined&&nearby){
   woke=clock;spark.visible=false;speak(hopper,"All that racket for one train? Here, take these.",3.3);
   reward=fieldCase(p.x,p.z,false,true,0x101216);fogObject(reward);reward.name='Hopper supplies';reward.visible=false
  }
  if(!smelled&&clock>24&&woke===undefined){const u=squad.find(v=>v!==ridge.hero&&!v.tank);if(u){smelled=true;speak(u,'I smell beans cooking. Is somebody living in that old boxcar on the south siding?',5)}}
  const t=woke===undefined?0:clock-woke;
  const rise=smooth(t/.85),reach=smooth((t-.8)/.55)*(1-smooth((t-1.45)/.48));
  const salute=smooth((t-2.1)/.42)*(1-smooth((t-3.76)/.52));
  hopper.pose(clock,false,'safe');
  const bend=1.5*(1-rise);
  for(const {thigh,knee,ankle} of legs){
   thigh.rotation.x=-bend;knee.rotation.x=bend;ankle.rotation.x=0
  }
  body.position.y=-personJoints.thigh[1]*(1-Math.cos(bend));
  torso.rotation.x+=.6*(1-rise)+.3*reach;
  head.rotation.x+=.44*(1-rise)-.11*salute;
  head.rotation.y*=1-salute;
  for(const [i,{arm,elbow}] of arms.entries()){
   arm.rotation.x-=1.07*reach+.41*(1-rise);
   elbow.rotation.x-=.34*reach+1.3*(1-rise);
   if(!i&&salute){
    const down=V(0,0,-1),upper=new T.Quaternion().setFromUnitVectors(down,new T.Vector3(-.76,.4,.23).normalize());
    const lower=new T.Quaternion().setFromUnitVectors(down,new T.Vector3(.83,.55,.06).normalize());
    arm.quaternion.slerp(upper,salute);
    elbow.quaternion.slerp(upper.invert().multiply(lower),salute)
   }
  }
  if(!reward)return;
  const drop=clamp((t-1.39)/.62,0,1);
  reward.position.set(p.x, (2.08+.14*reach)*(1-drop*drop),p.z+.53*reach*(1-drop)+2.98*drop);
  if(t<2.02||!reward.opened&&!squad.some(u=>D(u.p,reward.position)<1.24))return;
  reward.opened??=clock;openSupply(reward,(clock-reward.opened)*2);
  if(reward.userData.contents.visible)return;
  reward=null;
  for(const u of squad){u.frags=fragLimit(u);u.hp=Math.min(u.max,u.hp+35)}
  say('Boxcar supplies • Grenades refilled and up to 35 HP restored.');refresh()
 }
 function industry(){
  // Boiler feed tower and insulated power lines continue beyond the fence.
  const tower=site(19,-30.5,4,4,8);
  for(const x of [-1.3,1.3])for(const z of [-1.3,1.3]){
   prop(x,z,2.36,.27,.27,4.72,iron,box,tower);
   prop(x,0,2.4,.12,.17,4.76,rust,box,tower).rotation.x=x*.444;
   prop(0,z,2.4,.17,.12,4.76,rust,box,tower).rotation.z=z*.444
  }
  prop(0,0,4.62,3.98,3.98,.19,steel,box,tower);
  prop(0,0,6.38,3.8,3.8,3.4,teal,wheelDisk,tower);
  for(const h of [4.91,5.6,7.18,7.84,8.06])prop(0,0,h,3.91,3.91,.13,steel,wheelDisk,tower);
  prop(0,0,8.72,4.47,4.47,1.38,steel,new T.ConeGeometry(.5,1,28),tower);
  prop(0,0,6.33,3.84,3.84,.72,cream,wheelDisk,tower);
  const label=signBoard(tower,'WATER',0,0,6.33,2.45);
  label.geometry=new T.CylinderGeometry(1.94,1.94,.58,16,1,true,-.64,1.28);
  batchParts(tower);
  const yard=site(0,0);
  for(let i=-3;i<=3;i++){
   const x=13*i-3;
   prop(x,-23.1,2.98,.2,.2,5.96,iron,pole,yard);
   prop(x,-23,5.53,.19,2.84,.17,iron,box,yard);
   for(const s of [-1,1]){
    prop(x,-23+s,5.74,.16,.16,.32,cream,pole,yard);
    if(i<3)for(let j=0;j<6;j++){
     const y=k=>5.86-.73*Math.sin(k*Math.PI/6),a=y(j),b=y(j+1);
     prop(x+(j+.5)*13/6,-23+s,(a+b)/2,Math.hypot(13/6,b-a),.033,.033,steel,box,yard).rotation.z=Math.atan2(b-a,13/6)
    }
   }
  }
  // Keep scattered ballast, weeds and lumber out of the fighting lanes.
  for(let i=0;i<170;i++){
   const x=(i%2?1:-1)*(28+5*Math.abs(Math.sin(23.3*i))),z=31*Math.sin(i*43.5);
   for(let k=0;k<3;k++)prop(x+.14*k,z,.12,.1,.1,.32+.14*Math.cos(i+k),k?0xa7a14e:0x7d7d3f,leaf,yard).rotation.z=(1-k)*.6;
   prop(x,z+.47,.07,.31,.26,.21,0x8e6943,rock,yard)
  }
  for(const [x,z] of [[-7,20.2],[15,-5],[10,-9],[-14,-9],[7,15.6],[28,-3]])for(let j=0;j<5;j++){
   prop(x,z,.044+.074*j,1.94,.57,.071,j%2?0x96673d:0x70472e,box,yard).rotation.y=.074*Math.sin(j*46)
  }
  batchParts(yard,true)
 }
 // Coal heaps, a loader, fuel tanks and a crane over the main line.
 function coalYard(){
  const s=sculpt(31),g=site(0,0),coal=0x2b2a29;
  for(const [x,z,r,h] of [[-27,-30.6,3.4,2.1],[-21.5,-31.2,3,1.8],[-15.6,-30.6,2.6,1.4]]){
   s.turned(x,z,[[0,r],[h*.3,r*.78],[h*.66,r*.42],[h*.94,r*.14],[h,.001]],coal,15);
   for(let i=0;i<46;i++){const a=s.roll()*6.28,q=r*(.35+.75*s.roll()),y=Math.max(.06,h*(1-q/r));s.geo(rock,x+q*Math.sin(a),y,z+q*Math.cos(a),.18+.24*s.roll(),.16+.16*s.roll(),.2+.2*s.roll(),i%3?0x343230:0x3f3c39,a,a)}
  }
  for(const x of [-30.9,-24.3,-18.5,-12.6]){s.box(x,.75,-31,.24,1.5,5.2,0x8c8676);s.box(x,1.52,-31,.32,.08,5.3,0xa49d8c)}
  storageTank(s,1.5,-31,2.4,4.4,0xb9ad92,{band:0x9b3b27,stair:0});storageTank(s,7.6,-31.4,2.1,3.8,0xaca38c,{band:0x9b3b27,stair:.4});
  pipeRun(s,[[1.5,.55,-28.3],[7.6,.55,-28.3],[12.5,.55,-28.3],[12.5,2.9,-28.3],[12.5,2.9,-24.6]],.13,0x9a5a3a);
  // Travelling gantry with a chain hoist.
  const steel=0xb8862f,x=-13;
  for(const z of [-17.55,-23.4]){for(const q of [-1,1])s.bar([x+q*1.3,0,z],[x+q*.45,6.1,z],.24,steel);for(const y of [1.6,3.4])s.box(x,y,z,2.4-y*.26,.13,.13,steel);for(const q of [-1.3,1.3])s.box(x+q,.18,z,.7,.36,.5,0x35352f)}
  for(const q of [-.45,.45]){s.box(x+q,6.2,-20.5,.2,.44,7.3,steel);for(let i=0;i<9;i++)s.bar([x-.45,6.2,-23.6+i*.76],[x+.45,6.2,-23.2+i*.76],.07,0x8c6726)}
  s.box(x,6.55,-19.2,1.2,.5,1,0x4a5552);s.bar([x,6.3,-19.2],[x,4.9,-19.2],.05,0x2c2c29);s.box(x,4.8,-19.2,.3,.34,.2,0xb5352a);
  // Buffer stop, relay cabinets and stacked spare sleepers.
  for(const z of [19.6,21.1])s.bar([-18.2,0,z],[-18.2,1.1,z],.2,0x5a4c3c);s.box(-18.35,1,20.35,.28,.34,2.3,0x9b3323);
  for(const [a,b] of [[-26.6,-7],[27.4,-10]]){s.box(a,.75,b,1.1,1.5,.7,0x7f897f);s.box(a,1.54,b,1.2,.09,.8,0x5f685f);s.box(a,.8,b+.37,.02,1.3,.03,0x4c534d);for(let i=0;i<4;i++)s.box(a-.28,1.2+i*.06,b+.36,.36,.025,.03,0x4c534d)}
  blocks.push({x:-26.6,z:-7,w:1.2,d:.8,h:1.6},{x:27.4,z:-10,w:1.2,d:.8,h:1.6});
  blocks.push({x:-21.7,z:-31,w:19,d:6,h:2},{x:4.4,z:-31,w:12,d:6,h:4});
  for(const q of [-1.3,1.3])blocks.push({x:x+q,z:-17.55,w:.6,d:.45,h:3});
  s.mesh(g);
  // Two stock cars wait on the back road.
  for(const at of [-3,24]){const old=railcar(at,false);if(old.parent)old.parent.remove(old);scene.add(old);old.position.set(at,0,-26)}
 }
 function build(){
  industry();
  // Cinder ballast, a loading apron and the scars of old sidings.
  onGround(()=>{
   const patch=(points,c)=>{dc.fillStyle=c;dc.beginPath();for(const [x,z] of points)dc.lineTo(x,z);dc.fill()};
   patch([[-36,-34],[36,-34],[36,-22],[-36,-22]],'#6a6354aa');
   dc.fillStyle='#4d4b42';dc.fillRect(-36,-22.4,72,4.7);dc.fillStyle='#565045';dc.fillRect(-36,-28,72,4.1);
   patch([[-19,-17.7],[20,-17.7],[26,-14],[26,-7.5],[8,-6.6],[-9,-7.4],[-19,-10]],'#706d61');
   for(let i=0;i<260;i++){
    const x=34*Math.sin(11*i),z=-14+8*Math.cos(3*i);
    dc.fillStyle=i%2?'#79472222':'#b89b7226';dc.fillRect(x,z,.41+i%3,.26)
   }
   for(let i=0;i<22000;i++){
    dc.fillStyle=i%2?'#fff2bd26':'#1711122c';
    const z=i%4?rand()*30-22:i%8?rand()*4.6-22.3:rand()*12-34;
    dc.fillRect(rand()*72-36,z,.05+rand()*.18,.09)
   }
   dc.fillStyle='#e1c680';
   for(let i=-3;i<=5;i++)dc.fillRect(i*2.88+1,-10.4,.094,2.6);
   dc.fillRect(-15,-17.55,34,.15);
   dc.translate(1.5,-17.45);dc.transform(1,0,.65,1,0,0);
   for(let j=-17;j<18;j++)dc.fillRect(j*.9,0,.37,.57)
  });
  const track=new T.Group();scene.add(track);
  for(let i=-46;i<=46;i++)prop(i*.75,-20,.053,.22,3.08,.106,iron,box,track);
  for(const side of [-1,1])prop(0,-20+side*.85,.128,70,.104,.11,0x817e74,box,track);
  batchParts(track);blocks.push({x:0,z:-21.2,w:70,d:6.2,h:3.7});
  const spurs=sculpt(6);
  for(const line of routes.slice(-2))layRoute(spurs,{...line,list:line.list.filter(p=>Math.abs(p.x)<36)},()=>0);
  spurs.mesh();
  train=new T.Group();scene.add(train);train.position.set(3.66,0,-20);
  railcar(0,true);railcar(-10.93,false);railcar(-19.23,false);train.name="Freight 404";
  for(let i=0;i<12;i++){
   const puff=prop(0,0,0,1,1,1,steel,rock);
   puff.material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0x4d4945});
   puff.castShadow=false;exhaust.push(puff)
  }
  shed(-22,-3.6,'SIGNALS',0x496b66);
  shed(20.5,-13,'FREIGHT',0xac603c);
  shed(-7,15.5,'WELDING',0x876946);
  shed(13,19.5,'STORES',0x5d6a55);
  coalYard();
  // Weighted semaphore arm and the shipping desk are visible from the rings.
  prop(-23.72,3,1.78,.19,.19,3.56,steel,pole);
  lever=new T.Group();lever.position.set(-23.72,3.42,3);scene.add(lever);
  prop(.81,0,0,1.88,.15,.34,red,box,lever);
  prop(1.47,0,0,.35,.16,.35,cream,box,lever);
  light=prop(-23.72,3.14,3.42,.38,.22,.38,red,ball);
  light.material=new T.MeshBasicMaterial({color:0xff310b});
  prop(23.8,-7,.52,1.35,.85,1.04,iron);
  const stand=site(-23.14,3,.55,.54,.71);
  prop(0,0,.33,.55,.54,.66,steel,box,stand);
  const handle=jobs[0].handle=new T.Group();stand.add(handle);handle.position.y=.65;
  prop(0,0,.28,.063,.063,.56,iron,pole,handle);
  jobs[0].grip=prop(0,0,.56,.32,.12,.12,red,box,handle);
  handle.rotation.x=-.78;
  ledger=site(23.41,-7);ledger.position.y=1.07;ledger.rotation.y=.17;
  prop(0,0,0,.36,.46,.04,cream,box,ledger);
  signBoard(ledger,'MANIFEST',0,-.161,.022,.31).rotation.x=-Math.PI/2;
  for(let i=0;i<7;i++)prop(-.022,-.091+i*.039,.022,i%3?.24:.18,.01,.003,steel,box,ledger);
  prop(.112,.155,.024,.058,.05,.004,red,box,ledger);
  blocks.push({x:23.8,z:-7,w:1.35,d:.85,h:1.04},{x:-23.72,z:3,w:.24,d:.24,h:3.56});
  for(const [x,z,turn] of [[-4,11,0],[-17,6.5,0],[13,2.6,0],[-5,-3,0],[4.5,-2,0],[0,-10,0],[10,-12,0],[-13,-12,0],[-14,0,1],[17.4,-3,1],[27,-1,0],[3,22,0]])fieldProp('sand',x,z,turn);
  for(const [x,z,k] of [[-9,4,1],[8,8,1],[7,-7,1],[-9,-6,1],[26,13,0],[-26,11,0],[14.6,-9,0]])fieldProp('crate',x,z,k);
  fieldProp('pickup',7,13,1);fieldProp('wreck',2.6,1.4);fieldProp('sedan',-14,-7.4,1);fieldProp('van',17,14.6);
  for(const [x,z] of [[-11,8.4],[11,-1.2],[-4,-8.6],[14,-14.8],[27,4]]){fieldProp('fuel',x,z);fieldProp('drum',x+.83,z)}
  for(const [x,z] of [[-30,5],[-31,13],[-28,28],[-20,29],[-16,25],[-26,31],[30,13],[27,21],[31,26],[22,29],[-31,-2],[-29,-9],[31,-5],[30,-14],[5,31],[15,28],[-17,13]])fieldProp('tree',x,z);
  for(const [x,z] of [[-28,1],[29,9],[20,24],[-13,30],[8,27],[-31,-14],[-19,17]])fieldProp('rock',x,z);
  outcrop(31,20,4,7,2.4,0x8d7558);outcrop(-31.5,25,3,5,2.2,0x8d7558);outcrop(24,32,7,3,2.3,0x8d7558);
  siding();stash=medicalSupplies(-28,-12.6)
 }

 function deploy(){
  for(const [role,x,z] of [['commander',-7,27.6],['gunner',-5,28.8],['medic',-7.4,30],['scout',-8.6,25.8],['rifle',-4.6,25.6],['rifle',-9.4,28.6]])fieldUnit(role,x,z);
  for(const [x,z] of [[-23,.6],[-16.6,-1],[17.4,-9.6],[24.6,-3.8],[-11,-14],[10,-14.6],[28.4,-7]])fieldUnit('rifle',x,z,true).post=true;
  const gun=fieldUnit('gunner',0,-11.3,true);gun.post=gun.watch=true;
  patrolUnit(fieldUnit('rifle',-6,3,true),[[-17,5],[-8,-2],[4,1],[-6,3]]);
  patrolUnit(fieldUnit('rifle',9,3,true),[[16,3],[24,8],[9,3]]);
  jobs.forEach((j,i)=>{j.zone=fieldZone(j.x,j.z,2);j.zone.visible=i<2});
  speak(ridge.hero,'Train 404 has our supplies. Switch the track and get that manifest.',5)
 }
 function seize(j,u){
  j.done=true;j.zone.visible=false;sound(750,.055,.37);
  if(j===jobs[2]){
   departure=clock;operation.cinematic=true;
   startPoint=u.p.clone();viewStart={p:focus.clone(),angle,zoom,tilt:cameraRise};
   clearFog=true;viewMove=wheelGoal=null;
   takeControl(u);u.watch=false;u.slot=u.focus=u.aware=null;u.path=[];
   for(const v of units)v.circle.visible=false;
   return
  }
  if(j===jobs[0])light.material.color.setHex(0x49ff63);
  else scene.remove(ledger);
  if(jobs[0].done&&jobs[1].done){
   jobs[2].zone.visible=true;
   platformRaid=clock+3;
   say('Incoming! Enemy reinforcements from the '+(raidSide<0?'west':'east')+'!')
   speak(u,'Dispatch cleared us. Get the Commander to the cab!',5)
  }else{
   raidAt=clock+5;raidSide=Math.sign(j.x);
   speak(u,j===jobs[0]?'Green light. We need the paperwork!':'Manifest secure. Throw the switch!',4);
   say('Incoming! Enemy patrol on the '+(raidSide<0?'west':'east')+' service road!')
  }
 }
 function boarding(dt){
  const u=ridge.hero,t=clock-departure,roll=Math.max(0,t-2.45),travel=.87*roll*roll;
  const k=smooth(t/1.65),rise=smooth((t-1.32)/.86);
  door.rotation.y=-1.66*(smooth((t-.58)/.76)-smooth((t-2.83)/.57));
  const enter=smooth((t-2)/.93),turn=smooth((t-2.63)/.81);
  u.p.lerpVectors(startPoint,V(5,-18.35),k);
  u.p.y=rise*1.29;u.p.z-=rise*.47+enter*1.22;u.p.x+=travel-turn*.98;
  u.root.rotation.y=Math.PI-.59+turn*Math.PI/2;u.step=(u.step+dt*1.55)%1;
  pose(u,null,t<3.44,dt);u.carbine.visible=t<1.48;u.root.visible=true;
  if(t>=1.8&&t-dt<1.8||t>=2.36&&t-dt<2.36){
   horn([285,339,422],.16,.95)
  }
  train.position.x=3.66+travel;
  const pan=smooth(t/1.6),wide=smooth(roll/4.7);
  focus.lerpVectors(viewStart.p,V(5+travel*.37,-19.42,1.51),pan);
  angle=goalAngle=viewStart.angle+wrap(.64-viewStart.angle)*pan-wide*.98;
  cameraRise=viewStart.tilt+(17-viewStart.tilt)*pan+9*wide;
  zoom=viewStart.zoom+(7.4-viewStart.zoom)*pan+8*wide;camera();
  if(t>=7.65)fieldWin('Freight 404 recovered')
 }
 function diesel(time){
  for(const a of axles)a.rotation.z=-train.position.x/a.userData.radius;
  lever.rotation.z=.79*smooth(jobs[0].time/2);
  for(let i=0;i<exhaust.length;i++){
   const m=exhaust[i],t=(time*.55+i/exhaust.length)%1;
   m.position.set(train.position.x-1.65-t*(1.25+(departure?Math.max(0,clock-departure-2.45)*2.4:0)),4.09+2.73*t,-20+.22*Math.sin(4*t+i));
   m.scale.setScalar(.23+t*.97);m.material.opacity=.41*(1-t)
  }
 }
 function intro(){
  const stop=train.position.x;
  cutaway(5.4,(t,prev)=>{
   const remaining=Math.max(0,1-t/4.55);
   train.position.x=stop-42*remaining*remaining;
   diesel(t);
   focus.set(train.position.x+2.4-3.1*smooth(t/5),1.93,-19.8);
   angle=goalAngle=1.06-.61*smooth(t/5.4);cameraRise=14+8*smooth(t/5);
   zoom=8.7+3.4*smooth(t/5);
   if(prev<.45&&t>=.45||prev<1.39&&t>=1.39)horn([227,284,341],.16,.73);
   if(prev<4.42&&t>=4.42)report('gate')
  },()=>{
   train.position.x=stop;diesel(0);focus.copy(ridge.hero.p);angle=goalAngle=0;
   zoom=22;cameraRise=46;camera()
  })
 }
 function workPose(u,remember){
  const j=u.stationJob,t=j.time,k=smooth(t/.38)*(1-smooth((t-1.68)/.32));
  u.model.position.y=0;u.carbine.visible=t<.1;
  swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(X.clone().applyQuaternion(u.root.quaternion),.38*k));
  reachLeft(u,remember,j.handle?worldPos(j.grip):ledger.position.clone(),k,V(-.8,0,-1),'R')
 }
 function tick(dt){
  if(departure)boarding(dt);
  diesel(clock);
  if(departure)return;
  if(platformRaid&&clock>=platformRaid){
   platformRaid=0;
   raidFrom(raidSide<0?-32:32,-15.8,[[3,-15.3],[7,-15.5]])
  }
  if(raidAt&&clock>=raidAt){
   raidAt=0;
   for(let i=0;i<3;i++){
    const z=(raidSide<0?7.6:4.8)+i*1.2;
    const guard=fieldUnit('rifle',raidSide*32,z,true,-raidSide*Math.PI/2);
    patrolUnit(guard,[[raidSide*27,raidSide<0?6:2],[raidSide*20,raidSide<0?3:-7],[0,-4]],false)
   }
  }
  const squad=team();
  visit(squad);stash();
  for(const j of jobs){
   if(!j.zone.visible)continue;
   const contested=units.some(v=>v.enemy&&alive(v)&&D(v.p,j)<3);
   const eligible=v=>v.skipJob!==j&&alive(v)&&!v.tank&&!v.toss&&!v.climb&&!v.reload&&!v.fleeing&&D(v.p,j)<2;
   const board=j===jobs[2];
   for(const v of squad)if(v.skipJob===j&&(!v.path.length||D(v.p,j)>2))v.skipJob=null;
   if(j.worker&&(!eligible(j.worker)||contested||j.worker.path.length)){
    if(j.worker.path.length)j.worker.skipJob=j;
    j.worker.carbine.visible=true;j.worker.stationJob=null;j.worker=null;j.time=0;
    if(j.handle)j.handle.rotation.x=-.78;
    else {ledger.position.set(23.41,1.07,-7);ledger.scale.setScalar(1)}
   }
   const u=j.worker||squad.find(v=>eligible(v)&&staysIn(v,j,2)&&(!board||v===ridge.hero));
   j.blocked=u&&contested;
   if(!u||contested)continue;
   if(!board){
    if(!j.worker){
     takeControl(u);u.slot=u.focus=null;u.path=[];u.watch=false;
     j.worker=u;u.stationJob=j;j.dock=V(j.handle?-22.49:22.74,j.z)
    }
    if(D(u.p,j.dock)>.04)continue;
    const pull=smooth((j.time-.48)/.85);
    if(j.handle)j.handle.rotation.x=-.78+1.56*pull;
    else {
     ledger.position.set(23.41-.46*pull,1.07+.33*Math.sin(pull*2.5),-7);
     ledger.scale.setScalar(1-smooth((j.time-1.37)/.34))
    }
   }
   j.time+=dt;
   if(j.time>=2){
    if(!board){u.carbine.visible=true;u.stationJob=null;j.worker=null}
    seize(j,u)
   }
  }
 }
 function goal(){
  if(departure)return 'Train 404 departing.';
  if(jobs[2].zone.visible)return 'Move the Commander into the platform ring for two seconds to board Train 404.';
  return (jobs[0].done?'Secure the manifest.':jobs[1].done?'Throw the switch.':'Secure the manifest and throw the switch in either order.')+' Hold each ring clear for two seconds.'+(raidAt?' Patrol inbound in '+Math.ceil(raidAt-clock)+' s.':'')
 }
 function markers(){
  const points=jobs.filter(j=>j.zone.visible).map(j=>[j.x,j.z,j.blocked?'CONTESTED':j.name+(j.time?' '+Math.floor(j.time*50)+'%':'')]);
  if(raidAt)points.push([raidSide*32,6,'INCOMING  !','#ff4832',true]);
  if(platformRaid)points.push([raidSide*32,-16,'INCOMING  !','#ff4832',true]);
  return points
 }
 function objectives(){
  return {main:[['Throw the switch',jobs[0].done],['Secure the manifest',jobs[1].done],
   jobs[0].done&&jobs[1].done&&['Board Train 404 with the Commander',jobs[2].done]],
   optional:[['Collect medical supplies by the west fence',stash.collected]]}
 }
 return {syncSight,eggFound:()=>woke!==undefined,work:workAtStation,workPose,objectives,railcar,title:'Dead Freight',brief:'Reclaim our stolen supplies aboard Train 404. Take both yard controls and escort the Commander to the cab.',ground:0x8c7d5d,edge:0x6f6250,region:'badlands',stone:0x8d7558,tree:['mesquite','oak'],routes,country:{limitZ:34.4},paved:(x,z)=>z<-7&&Math.abs(x)<26||z<-18,clearEdge:(x,z)=>Math.abs(z+20)<5,build,deploy,intro,tick,goal,markers}
}

