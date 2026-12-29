'use strict';
function radarMission(){
 // The receivers sit in separate compounds. The flight line keeps the east side.
 const plan={LARK:{x:-24,z:-17,room:[-37,-1],turned:true},KITE:{x:14,z:-22,room:[23,-7],turned:false}};
 const routes=[
  routeLine([[8,118],[3,88],[-5,70],[-1,54],[0,40],[0,8],[0,-10],[-3,-24],[-3.6,-37]],5.4,'asphalt'),
  routeLine([[-118,20],[-88,28],[-64,16],[-46,12.6],[-24,14],[0,12]],5.2,'asphalt'),
  routeLine([[0,12],[14,11.4],[26,14],[35,15]],5.2,'asphalt'),
  routeLine([[49,-121],[49,121]],14,'runway'),
  routeLine([[43,-46],[37,-44],[35,-36],[35,0],[35,30],[37.4,40],[43,42]],6,'taxi'),
  routeLine([[-3.6,-30],[-16,-34],[-29,-33],[-43,-37],[-64,-52],[-84,-48],[-118,-66]],4,'gravel')
 ];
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
  // Life size next to the troops: eleven metres long.
  jet.scale.setScalar(1.75);jet.position.set(-6.5,0,-5);flight.add(jet);
  const wingman=jet.clone();wingman.position.set(6.5,.9,5);flight.add(wingman);
  jets={flight,t:0};roar();
  cutaway(4,()=>{},()=>fieldWin('Air corridor open'),true)
 }
 // Up the road from the south, low over Air Control and away to the north. The
 // same path runs on behind the mission report until both jets are long gone.
 let jets;
 function flyJets(dt,titles){
  if(!jets)return;
  const last=jets.t,t=jets.t+=dt,{flight}=jets,away=Math.max(0,t-3.4);
  flight.visible=t<9;
  flight.position.set(-1+5*away*away*.5,9+1.5*away*away,96-44*t-3*away*away);
  flight.rotation.set(.05*away,-.16*away,.1*Math.sin(1.7*t)*(1-smooth(away))-.34*smooth(away/1.2),'YXZ');
  if(titles&&t>7)return;
  if(!last){jets.from={p:focus.clone(),angle,zoom,rise:cameraRise}}
  const k=smooth(t/1.1),turn=smooth((t-.5)/3.2);
  focus.lerpVectors(jets.from.p,V(-3,34-128*smooth(t/5.2),3),k);
  angle=goalAngle=T.MathUtils.lerp(jets.from.angle,2.5-1.95*turn,k);zoom=T.MathUtils.lerp(jets.from.zoom,30+13*turn,k);cameraRise=T.MathUtils.lerp(jets.from.rise,30,k);camera()
 }
 // Filtered noise that swells as the jets close and drops in pitch as they leave.
 function roar(){
  if(!ac||!volume)return;
  const n=ac.sampleRate*7,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let v=0;
  for(let i=0;i<n;i++){v=v*.86+(Math.random()*2-1)*.14;d[i]=v*3}
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;
  s.buffer=b;f.type='lowpass';f.frequency.setValueAtTime(260,t);f.frequency.exponentialRampToValueAtTime(2600,t+1.9);f.frequency.exponentialRampToValueAtTime(520,t+3.2);f.frequency.exponentialRampToValueAtTime(140,t+6.8);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.42*volume,t+1.9);g.gain.exponentialRampToValueAtTime(.12*volume,t+3.6);g.gain.exponentialRampToValueAtTime(.0001,t+6.8);
  s.connect(f);f.connect(g);g.connect(limiter);s.start(t);s.stop(t+7)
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
  const {x,z,room,turned}=plan[name],base=site(x,z,5,5,4),steel=0x849194,cream=0xe5e2ce;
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
  const target=holdSite(room[0],room[1],1.68,name+' • Engineer'),fuel=fieldProp('fuel',x+4*side,z+3);
  target.prompt='Send an engineer inside to reclaim this radar.';
  const roof=controlRoom(name,target,lamp.material,turned);
  dishes.push({x,side,name,target,fuel,rotor,lamp,roof})
 }
 // Air Control's field set: a transmitter on a trestle with a whip aerial.
 function transmitter(){
  const g=site(-7,-38.3,1.5,.6,1.1),s=sculpt(19),olive=0x4d5a3c,dark=0x23292a;
  for(const q of [-1,1])for(const z of [-.2,.2])s.bar([q*.62,0,z*1.3],[q*.54,.78,z],.07,0x6b5237);
  s.box(0,.81,0,1.5,.06,.58,0x86694a);
  s.box(-.2,1.03,-.04,.72,.38,.4,olive);s.box(-.2,1.03,.17,.66,.32,.03,0x353f2b);
  for(let i=0;i<3;i++)s.rod(-.42+i*.17,.95,.2,.09,.04,dark,Math.PI/2);
  s.box(-.27,1.12,.19,.34,.11,.02,0xffd98a);for(let i=0;i<5;i++)s.box(-.4+i*.065,1.12,.203,.008,.08,.01,dark);
  s.box(.4,.96,0,.3,.24,.36,0x3a4630);for(let i=0;i<4;i++)s.box(.4,.89+i*.05,.19,.22,.016,.02,dark);
  s.bar([-.5,1.2,-.16],[-.62,3.1,-.3],.02,0xc9c2b0);s.bar([.1,.86,.1],[.24,.9,.12],.02,dark);
  s.bar([.5,.85,-.24],[.9,.04,-.7],.03,dark);s.bar([.9,.04,-.7],[1.1,.04,-1.95],.03,dark);
  s.mesh(g);
  uplink.lamp=prop(.07,.205,1.15,.045,.03,.045,0xff5a2a,ball,g);uplink.lamp.material=new T.MeshBasicMaterial({color:0xff5a2a});
  uplink.grip=prop(-.08,.24,.95,.07,.05,.07,dark,pole,g);uplink.grip.rotation.x=Math.PI/2
 }
 // The engineer tunes the set, calls it in on their handset and listens for the reply.
 function transmit(u,remember){
  if(kids)return panelPose(u,remember);
  if(!u.handset){u.handset=fieldHandset(u);u.handset.call(0,b=>b)}
  u.model.position.y=0;u.returnCall=false;u.callTime=clamp(uplink.elapsed*12.3,.001,12.3);
  u.handset.call(u.callTime,remember)
 }
 function restore(d){
  d.lamp.material.color.setHex(0x5aff9a);
  if(dishes.every(e=>e.target.done)){
   uplink.circle.visible=true;
   raidFrom(-8,-58,[[-4,-38,'gunner'],[-9,-35],[1,-36]]);
   speak(ridge.hero,'Both radars back under Texan control. Get our Engineer to the radio at Air Control!',4)
  }else{
   raidFrom(-16,-42,[[d.target.x+(d.side<0?7:-7),8],[d.target.x*.5,5,'gunner'],[d.target.x+(d.side<0?8:-8),-4]]);
   speak(ridge.hero,d.name+' back online! Patrol incoming from the north.',4)
  }
 }
 return {
  title:'Dead Air',brief:'The SSF hacked our coastal radar. Send an engineer inside LARK and KITE to lock them out. Keep the red drums intact to avoid alerting armor. Then have an engineer radio the all-clear from Air Control.',
  ground:0xbb966b,region:'desert',routes,tree:['mesquite'],stone:0xa9693f,paved:(x,z)=>x>18&&x<33&&z>-50&&z<-32||x<-44&&x>-60&&z>-28&&z<4,work:workAtStation,workPose:(u,r)=>(u.stationJob.pose||panelPose)(u,r),
  repairAt(p){return dishes.find(d=>!d.target.done&&D(p,d.target)<=d.target.r)?.target},
  build(){
   const chalk='#f7e9ce',s=sculpt(81),yard=site(0,0);
   slab([[16,-52],[33,-52],[33,-30],[16,-30]]);slab([[-60,-28],[-44,-28],[-44,6],[-60,6]],'#a8977a',4);
   slab([[-10,-39.6],[3,-39.6],[3,-34],[-10,-34]],'#9c9482',2.6);slab([[31,11],[41,11],[41,19],[31,19]],'#8f8976');
   for(const [x,z,w,d] of [[-31,-22.6,23,30],[21,-14.6,24,30]])onGround(()=>{dc.fillStyle='#8d7a5c55';dc.fillRect(x-w/2,z-d/2+4,w,d);for(let i=0;i<900;i++){dc.fillStyle=i%2?'#e2cb9d33':'#4a392833';dc.fillRect(x+(rand()-.5)*w,z+4+(rand()-.5)*d,.3,.12)}});
   onGround(()=>{
    dc.fillStyle=chalk;
    for(const [z,k] of [[-52,1],[52,-1]]){for(const q of [-1,1])for(let j=1;j<=5;j++)dc.fillRect(49+q*j*1.12-.33,z-2.3,.66,4.6)}
    for(const z of [-38,-30,30,38])for(const q of [-1,1])dc.fillRect(49+q*4-.6,z-2.4,1.2,4.8);
    for(const [z,l,a] of [[45.6,'36',0],[-45.6,'18',Math.PI]]){dc.save();dc.translate(49,z);dc.rotate(a);dc.font='bold 3.6px Arial';dc.textAlign='center';dc.textBaseline='middle';dc.fillText(l,0,0);dc.restore()}
    for(let i=0;i<240;i++){dc.fillStyle='#1b191814';dc.fillRect(49+(i%2?1:-1)*(1.7+.6*Math.sin(i*7))-.2,(i%4<2?1:-1)*(20+20*Math.abs(Math.sin(i*3.7))),.34,3+3*Math.sin(i))}
    // Hold-short bars and parking tees on the flight line.
    dc.fillStyle='#e8b53f';for(const z of [-44.6,41])for(const o of [0,.34])dc.fillRect(40.6+o,z-3,.14,6);
    dc.fillStyle='#e6dcc0';
    // Crosswalks at the main junction lie square to the road they cross.
    for(const [road,at] of [[1,-5.2],[2,5.2],[0,17],[0,6.6]]){
     const l=routes[road].list,far=p=>road?Math.abs(p.x-at):Math.abs(p.z-at),i=l.reduce((b,p,i)=>far(p)<far(l[b])?i:b,1),a=l[Math.max(0,i-1)],b=l[Math.min(l.length-1,i+1)],w=routes[road].width-.7;
     dc.save();dc.translate(l[i].x,l[i].z);dc.rotate(Math.atan2(b.z-a.z,b.x-a.x));for(let j=0;j<7;j++)dc.fillRect(-.7,(j/6-.5)*w-.17,1.4,.34);dc.restore()
    }
    for(let i=0;i<5;i++)dc.fillRect(-59+i*2.8,-3,.1,5)
   });
   for(const q of [-1,1])for(let z=-94;z<=94;z+=4)prop(49+q*7.5,z,Math.abs(z)>62?.24:.1,.23,.23,.2,0xffc84f,pole);
   for(const side of [-1,1])station(side,side<0?'LARK':'KITE');
   caches.push(medicalSupplies(-40.6,-19.6),medicalSupplies(27,-26));
   // Two receiver compounds, the motor pool and the flight line are each fenced.
   chainlink([[-29,10],[-19,10],[-19,2]]);chainlink([[-19,-5],[-19,-25],[-43,-25],[-43,10],[-36.4,10]]);
   chainlink([[9.4,-10],[9.4,-28],[29.8,-28],[29.8,-12]]);chainlink([[29.8,-5],[29.8,.6],[26.8,.6]]);chainlink([[18.8,.6],[9.4,.6],[9.4,-3]]);
   chainlink([[-44.6,-16],[-44.6,-29],[-60.4,-29],[-60.4,7.6],[-44.6,7.6],[-44.6,-9]]);
   chainlink([[39.6,-34],[39.6,-10]]);chainlink([[39.6,-2],[39.6,8]]);chainlink([[39.6,22],[39.6,36]]);
   // Quarters and mess to the west, hangars facing the taxiway.
   cabin(-52,-23.4,12,5,0xccbe98,'BARRACKS',0x626c5a);
   cabin(-55.6,-14,7,5,0xbfae88,'BARRACKS B',0x626c5a,1,'metal');
   cabin(-54,-3,9,6,0xbda482,'MESS HALL',0x854b35);
   hangar(22,-46,11,9,1,'MAINTENANCE',0xbfb9a3);hangar(22,-35.4,9,9,1,'HANGAR 1');
   // Air Control clears the road. A second tower watches the runway.
   cabin(-8.6,-42.4,6.9,4,0xc9bd9e,'AIR CONTROL',0x384b51);
   const main=controlTower(.4,-43.6,'AIR CONTROL'),east=controlTower(35.6,-54,'NORTH TOWER');for(const c of [main,east])c.beacon.material=new T.MeshBasicMaterial({color:0xffb44a});
   cabin(26,24.6,7.4,4.6,0xa6a184,'FIRE CREW',0x7c3528,1,'metal');
   windsock(39.8,46);windsock(58.6,-20);
   storageTank(s,23,38,2.3,3.6,0xd9cdb0,{band:0x3b5a66,stair:1});storageTank(s,28.6,38.6,2,3.2,0xd9cdb0,{band:0x3b5a66,stair:2});pipeRun(s,[[23,.4,35.6],[28.6,.4,35.6],[33,.4,35.6]],.13,0xd6a63d);
   blocks.push({x:23,z:38,w:4.2,d:4.2,h:3.6},{x:28.6,z:38.6,w:3.7,d:3.7,h:3.2});
   // Gatehouse with a raised boom, radar masts and trailer generators.
   s.box(5.4,.06,44,2.6,.12,2.6,0x9d9585);s.box(5.4,1.25,44,2,2.3,2,0xb9ad8d);s.box(5.4,2.5,44,2.6,.16,2.6,0x384b51);for(const q of [-1,1]){s.box(5.4+q*1.01,1.55,44,.04,.8,1.4,0x2f4650);s.box(5.4,1.55,44+q*1.01,1.4,.8,.04,0x2f4650)}
   s.box(3.8,.55,42.4,.4,1.1,.4,0x4b5559);for(let i=0;i<9;i++)s.bar([3.7-i*.1,1.05+i*.55,42.4],[3.6-i*.1,1.6+i*.55,42.4],.13,i%2?0xd4482f:0xf0e6c8);blocks.push({x:5.4,z:44,w:2,d:2,h:2.5});
   for(const [x,z,h] of [[-41,-22.6,7],[20.6,-26.6,6],[-13.4,-46,8]]){for(const [a,b] of [[-.4,-.35],[.4,-.35],[0,.45]])s.bar([x+a,0,z+b],[x+a*.3,h,z+b*.3],.07,0xc75a38);for(let y=.6;y<h;y+=.7){const k=1-.7*y/h;for(const [a,b,c,d] of [[-.4,-.35,.4,-.35],[.4,-.35,0,.45],[0,.45,-.4,-.35]])s.bar([x+a*k,y,z+b*k],[x+c*k,y+.4,z+d*k],.035,y%1.4<.7?0xf0e6c8:0xc75a38)}s.bar([x,h,z],[x,h+1.4,z],.04,0x3a4347);s.box(x+.3,h-.6,z,.5,.5,.06,0xcfcab6,0,.6)}
   for(const [x,z] of [[-30,-20.6],[25.4,-23]]){s.box(x,.85,z,2.4,1.1,1.2,0x5e6a4a);s.box(x,1.44,z,2.5,.1,1.3,0x4a553c);for(let i=0;i<8;i++)s.box(x-.8+i*.2,.9,z+.61,.1,.7,.03,0x3c4530);for(const a of [-.7,.7])s.rod(x+a,.32,z+.62,.6,.2,0x24282a,Math.PI/2);s.bar([x+.8,1.4,z],[x+.8,2,z],.12,0x3a3a36);blocks.push({x,z,w:2.5,d:1.3,h:1.5});s.bar([x-1.2,.1,z],[x-4,.1,z+2],.09,0x24282a)}
   s.mesh(yard);
   for(const [x,z] of [[-5.4,-28],[5,20],[-5,30],[32,-26],[39.4,14]]){const g=site(x,z,.3,.3,3),l=sculpt(3);l.bar([0,0,0],[0,4.4,0],.12,0x3c4247);l.box(0,4.4,0,1.5,.12,.12,0x3c4247);for(const q of [-.5,.5]){l.box(q,4.5,.1,.5,.36,.3,0x33393b);l.box(q,4.48,.27,.4,.26,.03,0xffdf9f)}l.mesh(g)}
   for(const [type,x,z,q] of [
    ['sand',5.4,5,1],['sand',14,5.6],['sand',9,17],['sand',-9,7.4],['sand',-14,18.6],['sand',-13,-8,1],['sand',-10,-21],['sand',5.6,-18,1],['sand',4,-32],['sand',-12.4,-33],['sand',26,-1.6],['sand',-39.6,13.6],['sand',38.4,-15,1],
    ['crate',27,-4.6],['crate',-23,6],['crate',-21.4,5],['crate',30.6,-30.6],['crate',29,-41],['crate',-46.4,-19],['crate',-57.6,4],
    ['drum',31.4,-39],['drum',31.4,-40],['drum',-46.4,3],['drum',19.6,-29.4],
    ['suv',6.6,26],['wreck',-8,17.6],['pickup',-48,-1,1],['sedan',-51,14.6],['van',30,-50.6],['pickup',19.6,18.6],['suv',-46.8,-32.6],['van',-22,-28.6],
    ['tree',-28,24],['tree',-42,22],['tree',-56,20],['tree',-50,34],['tree',-34,40],['tree',-18,46],['tree',-26,-42],['tree',-20,-52],['tree',-38,-50],['tree',-52,-40],['tree',12,30],['tree',14,50],['tree',30,52],['tree',10,-36],['tree',12,-55],['tree',-58,50],['tree',58,8],['tree',59.4,-44],['tree',58.4,40],['tree',-6,-56],['tree',18,29],
    ['rock',-16,27],['rock',-23,36],['rock',9,38],['rock',-44,46],['rock',6,-50],['rock',-32,-46],['rock',58,24],['rock',-14,-27],['cactus',-19,22],['cactus',-37,31],['cactus',18,46],['cactus',-9,40],['cactus',-46,-56],['cactus',7.4,33],['cactus',57,-6],['cactus',-12,53]
   ])fieldProp(type,x,z,q);
   outcrop(-46,54,9,5,3.2,0xa9693f);outcrop(-58,-37,4,5,3,0xa9693f);outcrop(-28,53,5,4,2.4,0xa9693f);outcrop(20,56.6,7,4,2.6,0xa9693f);outcrop(-58,31,4,5,2.6,0xa9693f);
   uplink=Object.assign(holdSite(-7,-37,2.3,'Transmit • Engineer'),{dock:V(-7,-37.42),yaw:Math.PI,seconds:7,pose:transmit});uplink.circle.visible=false;uplink.prompt='Send an engineer to transmit the all-clear.';transmitter()
  },
  deploy(){
   fieldSquad(0,46,['commander','rifle','medic','engineer','scout','gunner','rifle','bazooka']);
   fieldUnit('tank',-6,43);
   for(const x of [42,44])patrolUnit(fieldUnit('rifle',x,34,true),[[x,36],[x,-22]]);
   dugIn(3.6,1);
   sentries([[-22,8],[-30,12.4],[17,9],[28.6,3.6],[-20.6,-1.6],[16,-6.6],[-1,-36,'gunner'],[-9,-34],[-3,-29],[-46,-12.6],[27,-32],
    [-7,-2,'rifle',[[7,-2],[-7,-2]]],[7,-14,'rifle',[[-14,-16],[7,-14]]],[33.6,-20,'rifle',[[33.6,-34],[33.6,4]]]])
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
  life(dt){for(const d of dishes)d.rotor.rotation.y=clock*.39+d.side;flyJets(dt,ended)},
  tick(dt){
   for(const cache of caches)cache();
   if(!uplink.done&&!team().some(u=>u.role==='engineer'))return fieldLoss(dishes.every(d=>d.target.done)?'Engineer lost. Nobody can send the all-clear.':'Engineer lost. Radar control cannot be restored.');
   for(const d of dishes){
    d.rotor.rotation.y=clock*.39+d.side;
    if(d.target.done)continue;
    d.lamp.material.color.setHex(clock%1<.25?0xff9462:0xe34012);
    if(!alarm&&d.fuel.destroyed){
     alarm=true;raidFrom(6,-46,[[d.side<0?-18:8,6,'tank']]);say('Blast detected! SSF armor incoming.')
    }
    d.target.grip.position.z=-1+.05*Math.sin(80*d.target.elapsed);
    if(operatePanel(d.target,dt,true))restore(d)
   }
   if(!uplink.circle.visible)return;
   const before=uplink.elapsed,sent=operatePanel(uplink,dt,true),passed=t=>before<t&&uplink.elapsed>=t;
   uplink.lamp.material.color.setHex(uplink.elapsed>.33?clock%.4<.2?0x8dffa0:0x2f8a4a:0xff5a2a);
   if(passed(.3))report('click',uplink.dock);
   if(passed(.36)){report('signal',uplink.dock,'',.8);speak(uplink.worker,'All stations, this is Air Control. The sky belongs to Texas.',4)}
   if(sent)flyover()
  },
  markers(){return uplink.circle.visible?[uplink.marker()]:dishes.filter(d=>!d.target.done).map(d=>d.target.marker())},
  objectives(){
   const restored=dishes.every(d=>d.target.done);
   return {main:[...dishes.map(d=>['Engineer • Reclaim '+d.name+' · 4 s',d.target.done]),restored&&['Engineer • Radio the all-clear at Air Control',uplink.done]],
    optional:[['Reclaim both radars without detonating nearby fuel drums',restored&&!alarm,alarm]]}
  },
  goal(){return uplink.done?'Air corridor open.':uplink.circle.visible?'Engineer • Radio the all-clear at Air Control.':'Engineer • Use each radar terminal (4 s). '+(alarm?'Alarm raised.':'Fuel blasts alert armor.')}
 }
}

