'use strict';
function airfieldMission(){
 let door,doorTime=0,offscreen=0,pilot,prison,fuel,tower,launch,cache,plane,flightPath,beacon,valve,departure,roll,aboard=false,attack=false;
 const spinners=[],lamps=[],chalk=0xeedfc5,navy=0x2a4149,paint=0xd04a29;
 function transport(display=false){
  plane=site(0,8,display?0:2.05,10,2.5);
  plane.name="Courier";
  const add=(x,z,y,w,d,h,c,g)=>prop(x,z,y,w,d,h,c,g,plane);
  // Section profiles run nose to tail. The paint follows the skin around both sides.
  function hull(rows,c,offset=0,across=false){
   const xyz=[],uv=[],idx=[],n=24;
   for(const [i,[a,y,w,h,sweep=0]] of rows.entries()){
    for(let j=0;j<n;j++){
     const t=2*Math.PI*j/n,b=w*Math.sin(t),p=y+h*Math.cos(t);
     xyz.push(...(across?[a,p,b+sweep]:[offset+b,p,a]));
     uv.push((a+5.5)/11,1-Math.min(j,n-j)*2/n);
     const l=i*n+j,r=i*n+(j+1)%n;
     if(i)idx.push(l-n,l,r,r,r-n,l-n)
    }
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
   const m=add(0,0,0,1,1,1,c,geo);
   m.material=m.material.clone();m.material.side=T.DoubleSide;return m
  }
  const ivory=0xfff6df,blue=0x174478;
  const skin=hull([[-5.5,1.24,0,0],[-5.39,1.25,.43,.22],[-5,1.28,.71,.35],[-4.22,1.39,.88,.53],[-3.9,1.47,.94,.65],[-3.22,1.71,1,.97],[-2.65,1.77,1.025,1.08],[-1.8,1.77,1.03,1.1],[1.4,1.77,1.03,1.1],[2.2,1.81,.925,.96],[3.42,1.97,.65,.7],[4.95,2.17,.29,.35],[5.5,2.21,0,0]],0xffffff);
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=384;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff6df';ctx.fillRect(0,0,1024,384);
  function shape(color,points){
   ctx.fillStyle=color;ctx.beginPath();for(const p of points)ctx.lineTo(...p);ctx.closePath();ctx.fill()
  }
  shape('#ae2f29',[[16,232],[264,242],[527,208],[810,96],[900,23],[794,134],[582,215],[269,249]]);
  shape('#153e73',[[16,230],[228,236],[382,182],[461,91],[695,115],[811,76],[759,123],[611,186],[380,230],[245,242]]);
  shape('#b53125',[[378,170],[449,84],[695,106],[804,65],[695,116],[455,96]]);
  shape('#242e3a',[[112,0],[199,0],[229,90],[148,135],[125,116]]);
  shape('#232e3c',[[157,142],[234,95],[280,105],[278,163],[167,176]]);
  ctx.globalCompositeOperation='destination-out';
  shape('#ffffff',[[122,3],[193,3],[218,87],[150,125],[133,111]]);
  shape('#ffffff',[[174,141],[235,103],[273,111],[271,155],[174,167]]);
  ctx.globalCompositeOperation='source-over';
  for(const x of [306,402,488,574,650]){
   for(const [r,c] of [[24,'#eee3c9'],[21,'#29384a'],[18,'#ffffff']]){
    ctx.globalCompositeOperation=r===18?'destination-out':'source-over';
    ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,151,r,r+7,0,0,7);ctx.fill()
   }
  }
  ctx.globalCompositeOperation='source-over';
  ctx.fillStyle='#424043';ctx.fillRect(319,201,18,5);
  skin.material.map=new T.CanvasTexture(canvas);skin.material.map.encoding=T.sRGBEncoding;
  skin.material.map.anisotropy=4;skin.material.alphaTest=.45;
  // Split out the port cabin panel on existing profile seams so the paint lines up.
  const frame=[],panel=[],geo=skin.geometry,idx=geo.index.array;
  for(let j=0;j<idx.length;j+=6){
   const row=Math.floor(j/144),arc=j/6%24;
   (row===6&&arc>=15&&arc<21?panel:frame).push(...idx.slice(j,j+6))
  }
  door=new T.Group();door.name='Forward door';plane.add(door);door.position.set(-.953,1.77,-2.65);
  const leaf=new T.Mesh(geo.clone(),skin.material);leaf.geometry.setIndex(panel);
  door.add(leaf);leaf.position.copy(door.position).negate();geo.setIndex(frame);
  for(const part of [skin,leaf]){
   const glass=vehicleGlass(new T.Mesh(part.geometry));
   glass.name='Cabin glazing';glass.scale.set(.995,.995,.995);part.add(glass)
  }
  add(0,-.56,1.005,1.37,5.71,.067,navy);
  for(const s of [-1,1]){
   for(const z of [-2.94,-.91,.12,1.16]){
    add(.419*s,z,1.32,.55,.48,.114,navy);
    add(.419*s,z+.24,1.67,.55,.095,.76,navy)
   }
   add(.36*s,-3.68,1.673,.63,.32,.21,0x36373b);
   add(.36*s,-3.51,1.692,.34,.024,.115,0x749c98)
  }
  add(-.94,-2.21,.943,.28,.82,.077,navy);
  add(-1.13,-2.21,.57,.28,.72,.075,iron);
  for(const z of [-2.51,-1.91])add(-1.04,z,.76,.052,.054,.44,navy).rotation.z=-.46;
  // Swept high wing, stabilizer and fin.
  for(const s of [-1,1]){
   hull([[0,2.77,1.12,.18,-.3],[s*3,2.8,1.03,.15,-.25],[s*6.95,2.97,.64,.086,.05],[s*7.22,3.03,.49,.061,.09],[s*7.27,3.05,0,0,.09]],ivory,0,true);
   hull([[0,2.19,.75,.1,4.15],[s*2.48,2.29,.46,.054,4.53],[s*2.57,2.31,0,0,4.61]],ivory,0,true);
   add(s*7.12,.07,3,.21,.98,.12,s>0?0x2ba484:paint,ball);
   add(s*5,.59,2.91,3.69,.035,.03,navy).rotation.y=.012*s;
   hull([[-2.39,2.58,0,0],[-2.12,2.58,.49,.48],[-1.78,2.61,.54,.52],[-.47,2.63,.53,.43],[.57,2.69,.39,.31],[1.42,2.78,0,0]],blue,s*2.85);
   add(s*2.85,-2.15,2.58,.95,.95,.075,iron,wheelDisk).rotation.x=Math.PI/2;
   add(s*2.85,-1.89,2.61,1.045,1.045,.11,paint,wheelDisk).rotation.x=Math.PI/2;
   const spin=new T.Group();plane.add(spin);spinners.push(spin);spin.position.set(s*2.85,2.58,-2.36);
   add(s*2.85,-2.45,2.58,.41,.62,.41,navy,ball);
   for(let k=0;k<4;k++){
    const a=k*Math.PI/2+.67;
    for(const [r,h,c] of [[.67,1.15,0x262934],[1.26,.092,ivory]])
     prop(-r*Math.sin(a),0,r*Math.cos(a),.155,.062,h,c,box,spin).rotation.set(0,.2,a,'ZYX')
   }
   batchParts(spin);
   add(s*1.07,.58,.98,1.42,1.12,.32,ivory,ball).rotation.z=-s*.16;
   add(s*1.48,.59,.66,.115,.115,.7,iron,pole).rotation.z=s*.27
  }
  for(const [x,z,r] of [[0,-3.75,.269],[-1.56,.6,.336],[1.56,.6,.336]]){
   if(!x)add(0,z,.64,.097,.097,.79,iron,pole).rotation.x=.14;
   add(x,z,r,r*2,r*2,.214,0x26282a,wheelDisk).rotation.z=Math.PI/2;
   add(x,z,r,r,r,.23,chalk,wheelDisk).rotation.z=Math.PI/2
  }
  const fin=new T.Shape();
  fin.moveTo(3.12,2.32);fin.lineTo(4.45,4.55);fin.lineTo(5.27,4.63);fin.lineTo(5.08,2.23);
  add(.084,0,0,1,1,1,blue,new T.ExtrudeGeometry(fin,{depth:.168,bevelEnabled:false})).rotation.y=-Math.PI/2;
  for(const s of [-1,1]){
   add(s*.087,4.56,3.37,.69,.69,.03,ivory,wheelDisk).rotation.z=Math.PI/2;
   add(s*.11,4.56,3.37,.39,.39,.03,paint,wheelDisk).rotation.z=Math.PI/2
  }
  batchParts(plane);return plane
 }
 function build(){
  // Carry the strip past the playable boundary for the takeoff camera.
  const apron=ground.clone();apron.position.z=-76;apron.rotation.z=Math.PI;scene.add(apron);
  stripe(0,-17,12.4,108,0x646365);
  for(let i=-68;i<33;i+=4)stripe(0,i,.18,2.42,chalk,.029);
  for(const s of [-1,1]){
   stripe(s*5.68,-17,.14,108,chalk,.03);
   for(let i=1;i<=5;i++)stripe(i*s,20,.64,3.34,chalk,.034);
   for(let z=-63;z<=26;z+=4)lamps.push(prop(s*6,z,.085,.23,.23,.17,navy,pole));
   for(const z of [16,3,-8,-21])fieldProp('sand',s*11,z);
   for(const z of [15,18,22,-18,-14,26,-25,-28])fieldProp('tree',s*28,z);
   fieldProp('suv',s*18,17,1);fieldProp('crate',s*24,3);fieldProp('drum',s*25,4);
   fieldProp('fuel',s*14,-10);
   fieldProp('rock',s*17,11);
   fieldProp('drum',s*24,-9)
  }
  cabin(-20,-14,6.2,4.6,0xbcb27e,'HOLDING');
  cabin(22,9,5.4,4,0xaa815a,'DISPATCH');
  const mast=site(-20,-23,4.8,4.8,10);mast.name='Control tower';
  const deck=(y,d,h,c)=>prop(0,0,y,d,d,h,c,new T.CylinderGeometry(.5,.5,1,8,1,false,Math.PI/8),mast);
  deck(3.18,5.1,6.36,0xaea994);
  for(const y of [.3,3.3,5.97])deck(y,5.32,.22,navy);
  deck(6.32,8.3,.38,chalk);deck(6.54,7.55,.22,navy);
  deck(9.18,8.28,.26,chalk);deck(9.36,7.85,.14,navy);
  const panes=new T.Group();mast.add(panes);
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,side=new T.Group();mast.add(side);side.rotation.y=a;
   const pane=vehicleGlass(prop(3.31*Math.sin(a),3.31*Math.cos(a),7.89,2.74,.038,2.44,navy,box,panes));
   pane.rotation.y=a;
   prop(1.37,3.31,7.87,.168,.17,2.55,chalk,box,side);
   prop(0,3.31,7.04,2.77,.133,.81,0x4b5555,box,side);
   prop(0,3.33,8.84,2.77,.085,.058,navy,box,side);
   prop(0,2.37,7.48,1.92,.74,.116,0x756450,box,side);
   for(const s of [-1,1])prop(.79*s,2.36,7.06,.082,.57,.82,navy,box,side);
   prop(0,2.53,7.85,.78,.39,.61,0x30393e,box,side);
   for(const z of [2.32,2.736])prop(0,z,7.87,.65,.024,.46,i%2?0x5cafa2:0x638595,box,side);
   prop(0,2.05,7.57,.62,.22,.05,0xd2cbb8,box,side);
   prop(0,1.45,7.08,.57,.55,.18,navy,box,side);
   prop(0,1.2,7.37,.57,.1,.67,navy,box,side);
   prop(0,1.45,6.86,.12,.12,.49,iron,pole,side);
   prop(0,2.37,4.23,.87,.07,1.44,navy,box,side);
   batchParts(side)
  }
  prop(0,0,10.32,.13,.13,2.02,iron,pole,mast);
  beacon=prop(0,0,11.4,.42,.42,.45,paint,ball,mast);
  for(const s of [-1,1])prop(1.6*s,.59,10,.07,.07,1.63,navy,pole,mast);
  prop(0,2.4,1.24,1.34,.12,2.48,navy,box,mast);
  signBoard(mast,'ATC  •  RELAY',0,2.49,2.88,3.04);batchParts(mast);
  for(const x of [19,23]){
   const drum=site(x,-15,3.55,3.55,3.2);
   prop(0,0,1.6,3.6,3.6,3.2,chalk,wheelDisk,drum);
   for(const y of [.28,2.58,3.12])prop(0,0,y,3.65,3.65,.19,paint,wheelDisk,drum);
   prop(0,0,3.28,.65,.65,.18,iron,pole,drum);
   signBoard(drum,'AVGAS',0,0,1.68,2.23).geometry=new T.CylinderGeometry(1.82,1.82,.55,18,1,true,-.63,.63);batchParts(drum)
  }
  transport();cache=fieldCache(19,1,'Mechanic’s locker');
  pilot=courierPilot(-20,-11);
  prison=holdSite(-19,-8.75,2.1,'Pilot');fuel=holdSite(20,-10,2.33,'Turn fuel valve');
  const pipe=site(20,-12.35,1.05,.62,1.24);
  prop(0,-.72,.38,.22,.22,1.9,iron,pole,pipe).rotation.x=Math.PI/2;
  prop(0,0,.67,.27,.27,1.34,iron,pole,pipe);
  for(const y of [.37,.82,1.3])prop(0,0,y,.42,.42,.09,0xdba539,wheelDisk,pipe);
  valve=new T.Group();pipe.add(valve);valve.position.set(0,1.1,.41);
  valve.add(new T.Mesh(new T.TorusGeometry(.32,.048,7,24),new T.MeshStandardMaterial({color:0xdf3416})));
  for(let i=0;i<3;i++)prop(0,0,0,.64,.06,.046,paint,box,valve).rotation.z=i*Math.PI/3;
  prop(0,-.17,0,.17,.17,.49,iron,pole,valve).rotation.x=Math.PI/2;
  fuel.grip=prop(.3,.1,0,.084,.084,.23,0xffca46,pole,valve);fuel.grip.rotation.x=Math.PI/2;
  fuel.dock=V(20,-11.39);fuel.yaw=Math.PI-.45;
  tower=holdSite(-20,-18.65,1.98,'Seize relay');launch=holdSite(-3.7,12,2.15,'Launch');
  launch.circle.visible=false
 }
 function deploy(){
  fieldSquad(-2,27,['commander','gunner','medic','engineer','scout','rifle','rifle','bazooka']);
  sentries([[-11,5],[11,1],[-9,-10],[9,-10],[-21,-10],[22,-11],
   [0,-12,'rifle',[[6,-5],[-7,-5]]],[17,-3,'rifle',[[13,-1],[5,3],[17,-2]]],
   [-7,-18],[7,-18],[-23,-18],[-15,-20,'gunner']]);
  speak(ridge.hero,'The pilot has the radar logs. Get him airborne before they close the runway.',5)
 }
 const clearing=[];
 function tick(dt){
  if(departure){
   const t=clock-departure;
   const clear=clearStripStep(clearing,dt);
   if(!roll&&t>=.89&&clear)roll=clock;
   const run=roll?clock-roll:0,lift=Math.max(0,run-2.84);
   for(const p of spinners)p.rotation.z+=Math.min(39,t*24)*dt;
   plane.position.z=8-1.89*run*run;plane.position.y=lift*lift*1.65;
   plane.rotation.x=.24*smooth(lift);plane.rotation.z=-.16*smooth(lift-.43);
   focus.z=Math.max(-20,plane.position.z-2);focus.y=Math.min(6,plane.position.y+1.67);
   if(run>4){
    const bounds=new T.Sphere(plane.position.clone().add(V(0,0,2)),8.2);
    const view=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    offscreen=view.intersectsSphere(bounds)?0:offscreen+dt;
    if(offscreen>.17)fieldWin('Courier airborne')
   }
   return
  }
  cache();
  if(!fuel.done&&tower.update(dt,5)){
   beacon.material=new T.MeshBasicMaterial({color:0x73ff76});
   say('False all-clear sent. Blue armor standing down.');
   const tank=fieldUnit('tank',5,20);
   tank.path=route(tank.p,V(5,15),1.18);
   speak(tank,'Relay secure. Texan armor rolling in!',5);refresh()
  }
  if(prison.update(dt,3)){
   flightPath=[...route(pilot.root.position,V(-1.76,5.83),.45),V(-1.13,5.83,.59),V(-.53,5.83,1.02),V(-.41,5.04,1.02)];
   say('Pilot free! Heading for the aircraft.')
  }
  const p=pilot.root.position;
  const boarding=flightPath&&!aboard&&flightPath.length<=3;
  doorTime=clamp(doorTime+(boarding?1:-1)*dt*1.55,0,1);
  door.rotation.y=-1.62*smooth(doorTime);
  if(!aboard){
   pilot.pose(clock,!!flightPath,boarding?'aisle':null);
   if(flightPath&&(!boarding||doorTime===1)){
    const target=flightPath[0],d=p.distanceTo(target),step=dt*(boarding?1.45:3);
    pilot.root.rotation.y=Math.atan2(target.x-p.x,target.z-p.z);
    p.lerp(target,Math.min(1,step/(d||1)));
    if(d<=step)flightPath.shift();
    if(!flightPath.length){
     aboard=true;plane.attach(pilot.root);pilot.root.rotation.y=Math.PI;
     pilot.root.scale.setScalar(.88);pilot.pose(clock,false,'seat')
    }
   }
  }
  const fueled=operatePanel(fuel,dt);
  valve.rotation.z=-Math.PI*2*smooth(fuel.elapsed);
  if(fueled){
   tower.circle.visible=false;
   if(!tower.done){raidFrom(7,-30,[[4,8,'tank']]);say('Fuel alarm! Reserve tank inbound.')}
   else say('Fuel flowing. Runway lights on.');
   const lit=new T.MeshBasicMaterial({color:0xffe165});
   for(const lamp of lamps)lamp.material=lit
  }
  if(!prison.done||!fuel.done)return;
  if(!attack){
   attack=true;launch.circle.visible=true;
   raidFrom(-6,-30,[[-5,11],[-4,12],[-3,11]]);
   raidFrom(22,20,[[-3,11],[0,10]]);
   speak(ridge.hero,'Blue coming from the north and east! Cover the pilot!',4)
  }
  if(aboard&&!doorTime&&launch.update(dt,10)){
   clearStrip(clearing,7.8,-32,32);departure=clock;this.cinematic=true;rangeView(V(0,8,1.67),19,-1.04,22);
   sound(118,.34,.61)
  }
 }
 return {work:workAtStation,workPose:panelPose,transport,title:'Last Flight Out',ground:0xaf985d,edge:0x9d714f,clearEdge:(x,z)=>Math.abs(x)<11,
  brief:'Our coastal radars are reporting empty skies. A courier pilot recorded enemy flights over the Gulf, but Blue detained him before he could deliver the logs. Free him at Holding, open the fuel valve and defend the plane for 10 seconds. The fuel alarm summons Blue armor. Capture the control tower relay first to fake an all-clear and radio for our tank.',
  build,deploy,tick,
  objectives(){
   return {main:[['Free the pilot',prison.done],['Infantry • Turn fuel valve · 4 s',fuel.done],prison.done&&['Get the pilot aboard',aboard],
    attack&&['Protect the launch crew · 10 s',launch.done]],
    optional:[['Seize relay before fueling · 5 s · Friendly tank instead of enemy armor',tower.done,fuel.done&&!tower.done]]}
  },
  goal(){
   if(departure)return roll?'Courier cleared for takeoff.':'Hold for runway clearance.';
   if(attack)return aboard?'Hold the launch ring for 10 s. Keep Blue clear.':'Return to the launch ring. Pilot en route.';
   return [!prison.done&&'Free the pilot (3 s)',!fuel.done&&'Turn the fuel valve (4 s)',!fuel.done&&!tower.done&&'Optional · seize relay before fueling (5 s)'].filter(Boolean).join(' • ')
  },
  markers(){return [prison,fuel,tower,launch].filter(c=>c.circle.visible).map(c=>c.marker())}
 }
}
