'use strict';
function radarMission(){
 const dishes=[],caches=[];
 let uplink,alarm=false;
 function flyover(){
  const flight=site(0,0);
  const alloy=0xd3d9d9,night=0x202c40;
  const jet=new T.Group();jet.name='P-80';
  const add=(x,z,y,w,d,h,c,g)=>prop(x,z,y,w,d,h,c,g,jet);
  const fuselage=new T.LatheGeometry([[0,-3.64],[.12,-3.58],[.26,-3.32],[.39,-2.78],[.46,-1.6],[.49,-.45],[.45,.68],[.32,2.26],[.25,3.34],[0,3.34]].map(([r,z])=>new T.Vector2(r,z)),20);
  add(0,0,0,1,1,1,alloy,fuselage).rotation.x=Math.PI/2;
  add(0,-3.604,0,.17,.11,.17,night,ball);
  add(0,-1.4,.37,.65,1.49,.63,0x213844,ball);
  add(0,-1.71,.383,.627,.043,.60,alloy,ball).rotation.x=.32;
  add(0,-1.97,.545,.027,.46,.028,alloy).rotation.x=-.47;
  add(0,3.34,0,.47,.47,.11,iron,pole).rotation.x=Math.PI/2;
  add(0,3.41,0,.35,.05,.35,0xff923b,ball);
  function foil(points,depth){
   const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,z)));
   const geo=new T.ExtrudeGeometry(shape,{depth,bevelSegments:2,bevelSize:.032,bevelThickness:.036});
   geo.translate(0,0,-depth/2);return geo
  }
  const fin=foil([[.09,1.54],[1.28,2.66],[1.36,2.94],[1.31,3.08],[.09,3.25]],.05);
  add(0,0,0,1,1,1,alloy,fin).rotation.set(Math.PI/2,Math.PI/2,0);
  for(const s of [-1,1]){
   const wing=foil([[.28,-.91],[3.48,-.28],[3.57,.41],[.28,.87]].map(([x,z])=>[x*s,z]),.064);
   add(0,0,-.14,1,1,1,alloy,wing).rotation.x=Math.PI/2;
   const tail=foil([[.12,2.08],[1.47,2.82],[1.39,3.04],[.1,3.02]].map(([x,z])=>[x*s,z]),.036);
   add(0,0,.16,1,1,1,alloy,tail).rotation.x=Math.PI/2;
   add(.468*s,-.49,-.056,.49,1.96,.52,alloy,ball);
   add(.517*s,-1.36,-.06,.328,.16,.368,night,ball).rotation.y=-s*.33;
   add(3.51*s,-.06,-.22,.42,1.69,.45,alloy,ball);
   add(2.74*s,.44,-.066,1.31,.02,.012,0x798584).rotation.y=s*.14;
   add(.34*s,1.98,.02,.035,.93,.154,night);
   add(.345*s,1.98,.02,.065,.463,.46,night,ball)
  }
  add(2.27,0,-.061,1.22,.194,.018,night);
  add(2.27,0,-.049,.68,.68,.018,night,pole);
  const star=new T.Shape(Array.from({length:10},(_,i)=>{
   const r=i%2?.126:.307;return new T.Vector2(r*Math.sin(i*Math.PI/5),r*Math.cos(i*Math.PI/5))
  }));
  const badge=new T.ShapeGeometry(star);
  add(2.27,0,-.036,1,1,1,ivory,badge).rotation.x=-Math.PI/2;
  for(const s of [-1,1]){
   add(s*.383,1.98,.02,.68,.68,.68,ivory,badge).rotation.y=s*Math.PI/2;
   add(2.27+s*.452,0,-.043,.245,.126,.012,ivory)
  }
  batchParts(jet);
  jet.position.set(-3.9,0,-2.7);flight.add(jet);
  const wingman=jet.clone();wingman.position.set(3.9,.42,2.7);flight.add(wingman);
  cutaway(3.2,(t,prev)=>{
   flight.position.set(0,8+t*.66,9-14*t);flight.rotation.z=.17*Math.sin(2*t);
   focus.set(0,7.4,-7-t*3);angle=goalAngle=2.55-.17*t;zoom=16;cameraRise=37;
   if(prev<1&&t>=1)sound(93,.06,1.05)
  },()=>fieldWin('Air corridor open'))
 }
 function controlRoom(name,target,status,turned){
  const {x,z}=target;
  const obstacle=(a,b,w,d,h)=>blocks.push(turned?{x:x+b,z:z-a,w:d,d:w,h}:{x:x+a,z:z+b,w,d,h});
  const room=site(x,z),roof=site(x,z),dark=0x26323b,trim=0x52656b;
  if(turned)room.rotation.y=roof.rotation.y=Math.PI/2;
  target.work=target.dock=localPoint(room,V(0,-.32));target.yaw=Math.PI-.48+room.rotation.y;
  roof.name=name+' roof';
  const part=(a,b,y,w,d,h,c,g)=>prop(a,b,y,w,d,h,c,g,room);
  function wall(a,b,w,d){
   obstacle(a,b,w,d,3);
   part(a,b,1.52,w,d,3,0xcabfa4);
   part(a,b,.32,w+.04,d+.04,.6,trim)
  }
  part(0,0,.01,11,8,.048,0x958f80);
  wall(0,-3.9,11,.2);
  for(const s of [-1,1]){
   wall(5.4*s,-1.6,.2,4.6);wall(5.4*s,3.5,.2,1);wall(3.66*s,3.9,3.68,.2);
   part(5.4*s,1.85,2.8,.2,2.3,.44,trim);
   part(3.68*s,4.02,1.82,2.8,.08,1.1,dark);
   for(let i=-1;i<=1;i++)part(3.68*s+i*.9,4.07,1.82,.82,.04,.94,0x587687);
   part(1.86*s,4.04,1.37,.15,.17,2.74,trim);
   part(1.86*s,4.04,2.6,.2,.2,.25,ivory).material=status;
   part(4.64*s,-2.46,1.21,1,1.7,2.42,trim);
   for(let k=0;k<9;k++)part(4.64*s,-1.59,.32+k*.23,.85,.07,.15,dark)
  }
  part(0,3.9,2.81,3.66,.23,.53,trim);
  signBoard(room,name+'  /  RADAR',0,4.04,2.8,2.69);
  prop(0,0,3.15,11.53,8.49,.27,trim,box,roof);
  for(let i=-10;i<=10;i++)prop(i*.53,0,3.31,.06,8.48,.07,0x758381,box,roof);
  batchParts(roof);
  for(const m of roof.children){m.material=m.material.clone();m.material.transparent=true}
  obstacle(0,-2.51,10.2,2.98,2.2);
  const face=document.createElement('canvas');face.width=face.height=256;
  const ctx=face.getContext('2d');ctx.fillStyle='#091829';ctx.fillRect(0,0,256,256);
  ctx.translate(128,128);ctx.strokeStyle='#478da8';ctx.lineWidth=2;
  for(let i=1;i<=6;i++){ctx.beginPath();ctx.arc(0,0,i*20,0,Math.PI*2);ctx.stroke()}
  for(let i=0;i<12;i++){ctx.rotate(Math.PI/6);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,118);ctx.stroke()}
  ctx.fillStyle='#4cc4e477';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,118,-1,-.48);ctx.fill();
  ctx.fillStyle='#ffdc81';for(const [a,b] of [[38,16],[-20,-71],[75,-46],[-88,56]])ctx.fillRect(a,b,8,5);
  const display=new T.MeshBasicMaterial({map:new T.CanvasTexture(face)});
  part(0,-2.28,1.15,8,1.4,2.3,dark);
  part(0,-1.42,.93,8,.88,.12,trim);
  part(0,-1.52,2.31,8,.55,.27,trim).rotation.x=.23;
  for(let i=-2;i<=2;i++){
   const a=i*1.57;
   part(a,-1.51,1.52,1.05,.34,1,trim).rotation.x=-.18;
   const screen=part(a,-1.325,1.52,.89,.025,.84,dark);
   screen.rotation.x=-.18;screen.material=display;
   part(a,-1.16,1.01,.86,.32,.045,ivory);
   for(let j=0;j<3;j++)part(a,-1.27+j*.1,1.04,.78,.032,.014,trim);
   for(let k=0;k<6;k++)part(a+.64,-1.545,1.16+k*.13,.21,.085,.072,k===0?red:ivory)
   part(a,-1.54,2.11,.89,.1,.08,ivory).material=status;
   if(!i)continue;
   obstacle(a,-.47,.64,.8,1);
   part(a,-.47,.27,.11,.11,.54,iron,pole);
   part(a,-.47,.53,.57,.55,.13,trim);
   part(a,-.19,.85,.54,.11,.58,trim).rotation.x=.16;
   for(const yaw of [0,Math.PI/2])part(a,-.47,.09,.68,.08,.09,iron).rotation.y=yaw
  }
  batchParts(room);
  target.grip=part(.14,-1,1.07,.16,.12,.09,red);
  return roof
 }
 function station(side,name){
  const x=14*side,base=site(x,-12,5,5,4),steel=0x849194,cream=0xe5e2ce;
  const add=(z,y,r,h,c)=>prop(0,z,y,r,r,h,c,pole,base);
  add(0,.21,5.7,.42,steel);add(0,1.15,5,1.5,cream);add(0,2,5.25,.25,steel);
  add(0,2.6,3.7,1,ivory);add(0,3.15,4.25,.24,iron);add(0,3.4,4.5,.32,cream);
  for(let j=0;j<16;j++){
   const a=Math.PI*j/8;
   prop(Math.sin(a)*2.46,Math.cos(a)*2.46,1.32,.71,.14,.58,0x345160,box,base).rotation.y=a
  }
  batchParts(base);
  const rotor=new T.Group(),pan=new T.Group();
  base.add(rotor);rotor.position.y=3.55;rotor.add(pan);pan.position.y=3.13;
  function brace(parent,a,b,w,c){
   const mid=a.clone().lerp(b,.5);
   prop(mid.x,mid.z,mid.y,w,w,a.distanceTo(b),c,box,parent).quaternion.setFromUnitVectors(V(0,0,1),b.sub(a).normalize())
  }
  for(const s of [-1,1]){
   for(const k of [-1,1])brace(rotor,V(s*1.28,k*1.36),V(s*1.28,0,2.26),.32,cream);
   prop(s*1.28,0,2.21,.79,.79,.6,steel,pole,rotor).rotation.z=Math.PI/2
  }
  prop(0,0,2.21,.53,.53,3.42,iron,pole,rotor).rotation.z=Math.PI/2;
  batchParts(rotor);
  pan.rotation.x=.74;
  const dish=new T.Mesh(new T.LatheGeometry(Array.from({length:10},(_,i)=>new T.Vector2(i*.5,i*i*.019)),36),
   new T.MeshStandardMaterial({color:cream,side:T.DoubleSide,flatShading:true}));
  pan.add(dish);dish.castShadow=true;
  for(const [r,h] of [[4.5,1.54],[4.5,1.21],[3,.31],[1.5,-.34]]){
   const rim=new T.Mesh(new T.TorusGeometry(r,.052,5,36),colors[steel]);
   rim.position.y=h;rim.rotation.x=Math.PI/2;pan.add(rim)
  }
  for(let j=0;j<18;j++){
   const point=(r,h,i=j)=>V(r*Math.cos(i*Math.PI/9),r*Math.sin(i*Math.PI/9),h);
   for(const [r,h,t] of [[1.5,-.34,.17],[3,.31,.68],[4.5,1.21,1.54]]){
    brace(pan,point(r,h),point(r,t-.065),.06,steel);
    brace(pan,point(r,h),point(r,t-.065,j+1),.045,steel);
    if(r>1.5)brace(pan,point(r,h),point(r-1.5,r===3?-.34:.31),.075,steel)
   }
   if(j%6===0)brace(pan,point(3.73,1.04),point(.22,3.43),.082,steel)
  }
  prop(0,0,-.26,2.94,2.94,.55,steel,pole,pan);
  prop(0,0,.53,.38,.38,1.12,ivory,pole,pan);
  prop(0,0,3.14,.8,.8,.23,iron,pole,pan);
  prop(0,0,3.46,.58,.58,.55,cream,pole,pan);
  batchParts(pan);
  const lamp=prop(0,0,3.82,.29,.29,.32,ivory,ball,pan);
  lamp.material=new T.MeshBasicMaterial({color:0xff4f20});
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   prop(2.11*Math.cos(a),2.11*Math.sin(a),3.62,.2,.2,.23,ivory,ball,base).material=lamp.material
  }
  const target=holdSite(side<0?-23:x,side<0?1:0,1.68,name+' • Engineer'),fuel=fieldProp('fuel',x+4*side,-9);
  target.prompt='Send an engineer inside to reclaim this radar.';
  const roof=controlRoom(name,target,lamp.material,side<0);
  dishes.push({x,side,name,target,fuel,rotor,lamp,roof})
 }
 function restore(d){
  d.lamp.material.color.setHex(0x5aff9a);
  if(dishes.every(e=>e.target.done)){
   uplink.circle.visible=true;
   raidFrom(5,-46,[[1,-32,'gunner'],[-4,-30],[4,-30]]);
   speak(ridge.hero,'Both radars back under Texan control. Get me to Air Control!',4)
  }else{
   raidFrom(-8,-32,[[d.x,5],[d.x*.6,4,'gunner'],[d.x,-3]]);
   speak(ridge.hero,d.name+' back online! Patrol incoming from the north.',4)
  }
 }
 return {
  title:'Dead Air',brief:'Blue hacked our coastal radar. Send an engineer inside LARK and KITE to lock them out. Keep the red drums intact to avoid alerting armor. Have the Commander transmit the all-clear at Air Control.',
  ground:0xbb966b,edge:0x906a50,work:workAtStation,workPose:panelPose,
  repairAt(p){return dishes.find(d=>!d.target.done&&D(p,d.target)<=d.target.r)?.target},
  clearEdge:(x,z)=>Math.abs(x-36)<9||Math.abs(z-10)<6||Math.abs(x)<6,
  inField:(x,z)=>Math.abs(x-36)<8||Math.abs(z-10)<3.4||Math.abs(x)<3.4,
  build(){
   // Each approach ends at the edge of the unmarked junction.
   stripe(0,10,6,6,0x595858,.018);
   road(-29,10,5.32,52,true);road(15.75,10,5.32,25.5,true);
   road(0,34,5.32,42);road(0,-14,5.32,42);
   const white=0xf7e9ce;
   stripe(36,0,15,110,0x484a4c);
   for(let z=-45;z<=45;z+=5)stripe(36,z,.23,2.75,white,.028);
   for(const s of [-1,1]){
    stripe(36+s*6.7,0,.17,110,white,.03);
    for(let z=-52;z<=52;z+=4)prop(36+s*7.24,z,.1,.23,.23,.19,0xffc84f,pole);
    for(let j=1;j<=5;j++)stripe(36+s*j,43,.65,4.6,white,.03);
    for(const z of [-35,33])stripe(36+s*3.9,z,1.2,5,white,.03);
    station(s,s<0?'LARK':'KITE');
    caches.push(medicalSupplies(s<0?-31:17,s<0?-12:-15));
    for(let j=0;j<4;j++)stripe(s*(8+j*.54),10,.24,4.32,0xcab892,.037);
    const g=site(s*5,-25);
    prop(0,0,2,.12,.12,4,iron,pole,g);
    prop(0,0,4,1.4,.48,.62,iron,box,g);
    for(const x of [-.34,.34])prop(x,.25,4,.53,.055,.43,0xffdf9f,box,g);
    batchParts(g)
   }
   // Crew quarters west of the receiver, maintenance on the runway apron.
   stripe(-36,-6,15,26,0xaf9776);
   cabin(-36,-16,12,5,0xccbe98,'BARRACKS',0x626c5a);
   cabin(-38,-1,9,7,0xbda482,'MESS HALL',0x854b35);
   stripe(-31,2,2.4,10,0xae9675);
   stripe(20,-26,17,20,0x958e7e);
   const shop=cabin(19,-30,13,9,0xbfb9a3,'MAINTENANCE',0x455863);
   for(const a of [-3.8,3.8]){
    prop(a,4.62,1.14,3.76,.18,2.26,0x51585a,box,shop);
    for(let i=0;i<7;i++)prop(a,4.73,.22+i*.3,3.66,.035,.06,0x828782,box,shop)
   }
   for(const [type,x,z,r] of [
    ['sand',12,14],['sand',7,5,1],['sand',11,-6],['sand',6,-20],['sand',14,-19,1],
    ['crate',21,5],['drum',22,4],['drum',22,1],['rock',18,17],['cactus',18,22],['rock',10,24],
    ['suv',7,18],['crate',8,-10],['crate',9.5,-11],['crate',14,-23],['drum',15,-23],['suv',22,-21,1],
    ['wreck',-7,17],['sand',-15,12.7],['sand',-11,3,1],['sand',-19,-6],['sand',-8,-23],
    ['tree',-28,16],['tree',-39,5],['tree',-44,-9],['tree',-30,-24],['tree',-24,-26],
    ['crate',-35,-9],['crate',-37,-10],['drum',-38,-9],['sedan',-31,-4],['sedan',-24,-17,1],
    ['rock',-14,-27],['rock',-21,22],['cactus',-19,19],['cactus',-16,28],['cactus',-9,-32]
   ])fieldProp(type,x,z,r);
   cabin(0,-37.1,6.9,4,0xc9bd9e,'AIR CONTROL',0x384b51);
   uplink=holdSite(0,-32,2.3,'Transmit');uplink.circle.visible=false
  },
  deploy(){
   fieldSquad(0,35,['commander','rifle','medic','engineer','scout','gunner','rifle','bazooka']);
   fieldUnit('tank',-6,34);
   sentries([[-13,7],[-18,3],[13,8],[17,6],[-23,-7],[15,-5],[3,-31,'gunner'],[-4,-31],[0,-28],
    [-7,-2,'rifle',[[7,-2],[-7,-2]]],[9,-17,'rifle',[[-12,-19],[9,-17]]]])
  },
  syncSight(allies,dt){
   for(const d of dishes){
    const reveal=units.some(u=>alive(u)&&Math.abs(u.p.x-d.target.x)<(d.side<0?4:5.5)&&Math.abs(u.p.z-d.target.z)<(d.side<0?5.5:4)&&(!u.enemy||inTeamSight(allies,sight(u))));
    for(const {material:m} of d.roof.children){
     m.opacity+=((reveal?.09:1)-m.opacity)*Math.min(1,dt*16);
     m.depthWrite=!reveal
    }
   }
  },
  tick(dt){
   for(const cache of caches)cache();
   if(!dishes.every(d=>d.target.done)&&!team().some(u=>u.role==='engineer'))return fieldLoss('Engineer lost. Radar control cannot be restored.');
   for(const d of dishes){
    d.rotor.rotation.y=clock*.39+d.side;
    if(d.target.done)continue;
    d.lamp.material.color.setHex(clock%1<.25?0xff9462:0xe34012);
    if(!alarm&&d.fuel.destroyed){
     alarm=true;raidFrom(9,-34,[[d.x,6,'tank']]);say('Blast detected! Enemy armor incoming.')
    }
    d.target.grip.position.z=-1+.05*Math.sin(80*d.target.elapsed);
    if(operatePanel(d.target,dt,true))restore(d)
   }
   if(uplink.circle.visible&&uplink.update(dt,4,u=>u===ridge.hero))flyover()
  },
  markers(){return uplink.circle.visible?[uplink.marker()]:dishes.filter(d=>!d.target.done).map(d=>d.target.marker())},
  objectives(){
   const restored=dishes.every(d=>d.target.done);
   return {main:[...dishes.map(d=>['Engineer • Reclaim '+d.name+' · 4 s',d.target.done]),restored&&['Transmit at Air Control · 4 s',uplink.done]],
    optional:[['Reclaim both radars without detonating nearby fuel drums',restored&&!alarm,alarm]]}
  },
  goal(){return uplink.done?'Air corridor open.':uplink.circle.visible?'Commander • Transmit the all-clear at Air Control (4s).':'Engineer • Use each radar terminal (4 s). '+(alarm?'Alarm raised.':'Fuel blasts alert armor.')}
 }
}

