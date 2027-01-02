'use strict';
const T=THREE,$=id=>document.getElementById(id),canvas=$('world'),ctx=$('overlay').getContext('2d'),mini=$('map').getContext('2d');
const scene=new T.Scene(),cam=new T.OrthographicCamera(-10,10,10,-10,-60,180),graphics=readQuality(k=>new URLSearchParams(window.location?.search).get(k)),renderer=new T.WebGLRenderer({canvas,antialias:!!graphics.smoothing});
renderer.outputEncoding=T.sRGBEncoding;renderer.shadowMap.enabled=graphics.shadowDetail>0;renderer.shadowMap.type=T.PCFSoftShadowMap;
scene.background=new T.Color(0xf8ca8d);
const V=(x,z,h=0)=>new T.Vector3(x,h,z),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
let seed=81;function rand(){seed=16807*seed%2147483647;return seed/2147483647}
const options=new URLSearchParams(window.location?.search);
let showAllUnits=options.get('showAllUnits')==='true';
let clearFog=options.get('clearFog')==='true',autoContact=options.get('autoContact')==='true';
const practice=options.get('mission')==='range';
const tutorial=practice&&options.get('tutorial')==='1';
// The south edge of the test range. Raise it to add another row of pens.
const rangeSouth=74;
// West leaves room for the zoo, and east for the AT splash pen.
const rangeWest=tutorial?61:81,rangeEast=tutorial?61:78;
const ambush=options.get('mission')==='ambush';
// Blank maps made in the level editor play as a plain skirmish.
const battle=!practice&&(tankTest||(options.get('editor')||options.get('test'))==='blank');
let leftOrders=options.get('leftOrders')==='true',autoWatch=options.get('autoWatch')==='true';
let showFPS=options.get('fps')==='true',showVision=options.get('enemyVision')==='true',showRange=options.get('reachLine')!=='false';
// Cheats stay out of Settings until the FPS counter has been switched five times.
let cheats=options.get('cheats')==='true',godMode=options.get('godMode')==='true',oldReach=options.get('oldReach')==='true';
// Easy, Medium and Hard change only how much the player's own units can take.
const levels=[['Easy',1.2],['Medium',1],['Hard',.8],['Very Hard',.8]];
// Some groups only turn out on Hard and Very Hard. The level when the map starts decides.
const onHard=()=>difficulty>1&&!layout;
let difficulty=[0,1,2,3].includes(+(options.get('difficulty')||1))?+(options.get('difficulty')||1):1;
function toughen(u){
 const k=battle?1:levels[difficulty][1],old=u.tough||1;
 if(k===old)return;
 u.max=(u.max||u.hp)*k/old;u.hp=u.hp*k/old;u.max=Math.round(u.max);u.hp=Math.max(1,Math.round(u.hp));u.tough=k
}
const godDamage=(u,power)=>u.enemy?u.hp:Math.min(1,power);
let kids=options.get('kids')==='true',volume=clamp(Number(options.get('volume')??70),0,100)/100;
const fieldId=options.get('mission');
const fieldLimit=({locks:42,airfield:48,ranch:47,porch:52,radar:62,base:48,rail:43,harbor:90,tanks:62,ssf:48,bigfoot:84,bigbattle:100,mech:110})[fieldId]||22;
// Twin Falls runs a little farther to the south than to the other sides.
const fieldSouth=({locks:50})[fieldId]||fieldLimit,fieldScale=150/(fieldSouth+2);
const harbor=fieldId==='harbor';
const operation=typeof campaignIds!=='undefined'&&(campaignIds.indexOf(fieldId)>=2||bonusIds.includes(fieldId))?
 ({ranch:()=>ranchMission(),rail:()=>railMission(),base:()=>baseMission(),locks:()=>locksMission(),porch:()=>porchMission(),airfield:()=>airfieldMission(),radar:()=>radarMission(),harbor:()=>harborMission(),bigfoot:()=>huntMission(),bigbattle:()=>bigBattle(),mech:()=>mechBattle()})[fieldId]():null;
const creek=!ambush&&!practice&&!battle&&!operation;
const layout=readLayout(options);
if(layout?.editing||tankTest||fieldId==='mech')clearFog=true;
if(layout)options.set('seed','43');
const ball=new T.SphereGeometry(.5,14,10);
function waterBlaster(original){
 const toy=equipment('Water blaster');
 original.parent.add(toy);toy.position.copy(original.position);toy.quaternion.copy(original.quaternion);
 original.parent.remove(original);
 return toy
}
function snooze(u){
 const [x,y]=at(u.bones.head.getWorldPosition(V(0,0)),u.tank?tk(.84):.16);
 const size=u.tank?tk(1.85):1;
 ctx.save();ctx.textAlign='center';ctx.lineWidth=3*size;ctx.strokeStyle='#184773';ctx.fillStyle='#ddffff';
 for(let i=0;i<3;i++){
  const k=((clock+(u.seed||0))*.46+i/3)%1;
  ctx.globalAlpha=Math.min(1,(1-k)*5);ctx.font='bold '+Math.round((11+12*k)*size)+'px Segoe UI';
  const a=x+(10+16*k+4*Math.sin(7*k))*size,b=y-48*k*size;
  ctx.strokeText('Z',a,b);ctx.fillText('Z',a,b)
 }
 ctx.restore()
}
let width,height,cameraRise=46,zoom=21,focus=V(-11.8,10.8),angle=.62,goalAngle=.62;
const cameraOffset=layout?.editing?0:Math.PI/90;
// Set while a mech is driven by hand from over its shoulder (tanktest.js). It places the camera itself.
let handView=null;
function camera(){
 if(ambush){
  const extent=Math.abs(focus.x)/ridge.width+Math.abs(focus.z)/ridge.depth;
  if(!ridge.flight&&extent>1){focus.x/=extent;focus.z/=extent}
  // One long ramp over the slope. The real ground has ledges and ruts, and following them shook the view.
  focus.y=ridge.rise*smooth((-30-focus.z)/30)+(ridge.flight?.lift||0)
 }
 let a=zoom*width/height/2;Object.assign(cam,{left:-a,right:a,top:zoom/2,bottom:-zoom/2});
 const yaw=angle+cameraOffset;
 // Zoomed far out, stand farther back. Otherwise the bottom of the view starts under the ground.
 const back=Math.max(1,zoom/105);cam.far=180*back;
 cam.position.copy(focus).add(V(55*Math.sin(yaw),55*Math.cos(yaw),cameraRise).multiplyScalar(back));cam.lookAt(focus);cam.updateProjectionMatrix();cam.updateMatrixWorld();handView?.()
}
onresize=()=>{width=innerWidth;height=innerHeight;renderer.setSize(width,height);ctx.canvas.width=width;ctx.canvas.height=height;camera()};onresize();
const sun=new T.DirectionalLight(0xffdfad,.79);sun.position.set(-23,32,16);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-33,right:33,top:33,bottom:-33,near:.2,far:100});sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.026;sun.shadow.bias=-.00025;
scene.add(sun,new T.HemisphereLight(0xfff1de,0xb49bb1,.47));
const box=new T.BoxGeometry(),rock=cutStone(),pole=new T.CylinderGeometry(.5,.5,1,10),leaf=new T.ConeGeometry(.5,1,4),colors={};
function vehicleGlass(pane){
 pane.material=vehicleGlass.material??=new T.MeshStandardMaterial({color:0x76aec1,transparent:true,opacity:.24,roughness:.18,depthWrite:false});
 pane.castShadow=false;return pane
}
// Panes built in a sculpture carry their own tints and share one material. A car in a garage gets
// its own copy, which follows the building.
function paintedGlass(geometry,parent){
 const m=new T.Mesh(geometry,paintedGlass.material??=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.24,roughness:.25,side:T.DoubleSide,depthWrite:false}));
 m.name='Vehicle glass';m.userData.glass=true;m.receiveShadow=true;parent.add(m);return m
}
// Glass in vehicles follows the same setting as windows. Switched off, it is a dark pane.
function glassSetting(){
 const see=!!graphics.glass,list=[[vehicleGlass.material,.24],[paintedGlass.material,.24],...Object.values(hueyGlass).map(m=>[m,.24])];
 for(const [m,clearness] of list){
  if(!m||m.userData.see===see)continue;
  m.userData.see=see;m.userData.sheen??=m.roughness;m.roughness=see?m.userData.sheen:.9;m.transparent=see;m.opacity=see?clearness:1;m.depthWrite=!see;
  const c=m.userData.tint??=m.color.clone();if(!m.vertexColors)see?m.color.copy(c):m.color.set(0x2a434d).convertSRGBToLinear()
 }
}
const plainPaint=new Set();
function plainColor(c){
 const m=new T.MeshStandardMaterial({color:new T.Color(c).convertSRGBToLinear(),roughness:.87});plainPaint.add(m);return m
}
function prop(x,z,y,w,d,h,c,g=box,parent=scene){
 const m=new T.Mesh(g,colors[c]??=plainColor(c));
 m.position.set(x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;parent.add(m);return m
}
const dirt=document.createElement('canvas'),dirtSize=(harbor||creek)&&graphics.textures?4096:2048;dirt.width=dirt.height=dirtSize;
const dc=dirt.getContext('2d');dc.scale(dirtSize/2048,dirtSize/2048);dc.fillStyle='#cf955c';dc.fillRect(0,0,2048,2048);
// The convoy paints its own close-up terrain.
if(!options.has("portrait")){
for(let i=0;i<44000;i++){dc.fillStyle=i%2?'#f9ce8718':'#8a4b3015';dc.beginPath();dc.arc(rand()*2048,rand()*2048,rand()**5*17+1,0,7);dc.fill()}
if(!creek)for(let i=0;i<400;i++){dc.fillStyle='#fcd29209';dc.fillRect(924+rand()*195,0,rand()*28,2048)}
for(let i=0;i<140000;i++){dc.fillStyle=i%2?'#ffd99338':'#8b4c313d';dc.fillRect(rand()*2048,rand()*2048,rand()*4,rand()*2)}
}
const tex=new T.CanvasTexture(dirt);tex.encoding=T.sRGBEncoding;tex.anisotropy=4;
// The painted ground stops just past the edge, where the open country begins.
const groundSpan=operation?fieldSouth*2+12:tankTest?136:76;
let ground=new T.Mesh(creek?creekGround():new T.PlaneGeometry(groundSpan,groundSpan),new T.MeshStandardMaterial({map:tex}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
if(ambush){
 const map=new T.CanvasTexture(dirt);
 const earth=new T.Mesh(new T.PlaneGeometry(560,560),new T.MeshBasicMaterial({map,color:0x473c34}));
 earth.rotation.x=-Math.PI/2;earth.position.y=-16;scene.add(earth)
}
if(ambush||operation||creek)scene.background=new T.Color(0x322b28);
if(creek)captureSoil();
if(harbor){
 // The port stops at the quay wall, with open water beyond.
 const {position:p,uv}=ground.geometry.attributes;
 for(let i=0;i<p.count;i++)if(p.getY(i)>86){p.setY(i,86);uv.setY(i,.5+86/groundSpan)}
}
if(creek){
 ground.position.set(creekLand.x,0,creekLand.z);
 paintCreek();tex.needsUpdate=true;
 for(const side of [-1,1])prop(side*2.94,-24,.007,.07,200,.004,0xd0ab78).castShadow=false
}
let blocks=[];
let relayLamp;
const rails=[];
// Block walls share one grain map and use two batches per intact wall.
let concrete;
function masonry(b,broken){
 let state=1+Math.abs(Math.round(b.x*137+b.z*331));
 const roll=()=>((state=state*16807%2147483647)/2147483647);
 if(!concrete){
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d');g.fillStyle='#ede8de';g.fillRect(0,0,128,128);
  for(let i=0;i<7400;i++){
   g.fillStyle=i%3?'#54443425':'#fffef1a0';
   g.fillRect(roll()*128,roll()*128,.6+2*roll(),.5+roll()*1.3)
  }
  const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.anisotropy=4;
  concrete=new T.MeshStandardMaterial({map,roughness:.98})
 }
 const root=new T.Group(),length=Math.max(b.w,b.d),depth=Math.min(b.w,b.d);
 root.position.set(b.x,heightAt(b.x,b.z),b.z);if(b.d>b.w)root.rotation.y=Math.PI/2;
 const n=Math.ceil(length/.79),rows=Math.round(b.h/.31),w=length/n,h=b.h/rows;
 const blocks=[],chips=[],o=new T.Object3D();
 const place=(list,x,y,z,sx,sy,sz,color,tilt=0)=>{
  o.position.set(x,y,z);o.scale.set(sx,sy,sz);
  o.rotation.set((roll()-.5)*tilt,(roll()-.5)*tilt,(roll()-.5)*tilt);
  o.updateMatrix();list.push([o.matrix.clone(),new T.Color(color).convertSRGBToLinear()])
 };
 const shades=[0xc7b799,0xafa493,0xc9bba7,0xd5c6aa,0xc0ae93];
 const tint=()=>shades[Math.floor(roll()*shades.length)];
 const courses=broken?Math.max(1,Math.round(rows*.33)):rows;
 for(let j=0;j<courses;j++){
  for(let i=0;i<n+j%2;i++){
   const lo=Math.max(0,(i-.5*(j%2))*w),hi=Math.min(length,lo+w*(j%2&&i===0?.5:1));
   const x=(lo+hi-length)/2,y=h*(j+.5),span=hi-lo;
   if(broken&&Math.abs(x)<.72+j*.45)continue;
   place(blocks,x,y,0,span-.019,h-.017,depth,tint(),broken?.13:.016);
   if(j===courses-1){
    const slots=span>.5?2:1;
    for(let k=0;k<slots;k++){
     const px=x+span*((k+.5)/slots-.5);
     place(blocks,px,y+h/2-.007,0,span/slots*.64,.012,depth*.58,0x786a57);
     place(blocks,px,y+h/2,0,span/slots*.52,.009,depth*.45,0x43382b)
    }
   }
  }
 }
 if(!broken)place(blocks,0,b.h*.49,0,length-.045,b.h*.97,depth-.044,0x786c59);
 for(let i=0;i<n*(broken?18:3);i++){
  const x=(roll()-.5)*length,z=(roll()-.5)*(broken?1.65:depth+.24);
  const r=broken?.075+roll()**2*.36:.035+roll()*.08;
  place(chips,x,r*.23,z,r*1.4,r*.75,r,tint(),2);
  if(broken&&i%6===0)place(blocks,x,r*.34,z,r*1.6,r*.72,r,tint(),1.2)
 }
 for(const [geo,list] of [[box,blocks],[rock,chips]]){
  if(!list.length)continue;
  const m=new T.InstancedMesh(geo,concrete,list.length);
  list.forEach(([matrix,col],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,col)});
  m.castShadow=m.receiveShadow=true;root.add(m)
 }
 scene.add(root);return root
}
function wall(x,z,w,d,h=.94){
 const b={x,z,w,d,h};blocks.push(b);
 return destructible(b,'wall',[masonry(b,false)])
}
// This Three build never culls instances. Bound the whole batch in local space,
// sharing vertex buffers but never changing the source mesh bounds.
function boundBatch(m){
 const source=m.geometry,g=new T.BufferGeometry(),box=new T.Box3(),part=new T.Box3(),at=new T.Matrix4();
 if(!source.boundingBox)source.computeBoundingBox();
 for(let i=0;i<m.count;i++){m.getMatrixAt(i,at);box.union(part.copy(source.boundingBox).applyMatrix4(at))}
 g.attributes=source.attributes;g.index=source.index;
 g.boundingSphere=box.getBoundingSphere(new T.Sphere());
 // The size of one copy, for leaving out parts too small to see.
 g.partRadius=source.partRadius??source.boundingBox.getSize(new T.Vector3()).length()/2;
 m.geometry=g;m.frustumCulled=true;return m
}
// Cut a batch that covers the map into square plots, so only the plots in view are drawn.
function plotBatch(m,size){
 const plots=new Map(),at=new T.Matrix4(),tint=new T.Color(),parent=m.parent||scene;
 for(let i=0;i<m.count;i++){
  const a=m.instanceMatrix.array,key=Math.floor(a[i*16+12]/size)+','+Math.floor(a[i*16+14]/size);
  if(!plots.has(key))plots.set(key,[]);
  plots.get(key).push(i)
 }
 m.parent?.remove(m);
 return [...plots.values()].map(list=>{
  const p=new T.InstancedMesh(m.geometry,m.material,list.length);
  list.forEach((i,k)=>{m.getMatrixAt(i,at);p.setMatrixAt(k,at);if(m.instanceColor){m.getColorAt(i,tint);p.setColorAt(k,tint)}});
  p.name=m.name;p.castShadow=m.castShadow;p.receiveShadow=m.receiveShadow;parent.add(p);return boundBatch(p)
 })
}
// Draw a scattered batch in square plots. Each row is [matrix,color,owner].
function layPlots(geo,mat,rows,size){
 const plots=new Map(),tint=new T.Color();
 for(const row of rows){
  const e=row[0].elements,key=Math.floor(e[12]/size)+','+Math.floor(e[14]/size);
  if(!plots.has(key))plots.set(key,[]);
  plots.get(key).push(row)
 }
 for(const list of plots.values()){
  const m=new T.InstancedMesh(geo,mat,list.length);
  list.forEach(([matrix,color,owner],i)=>{m.setMatrixAt(i,matrix);if(color!=null)m.setColorAt(i,tint.set(color));bindInstance(owner,m,i,matrix)});
  m.castShadow=m.receiveShadow=true;if(geo===leaf)m.name='Grass';scene.add(boundBatch(m))
 }
}
// Join plain painted parts that never move apart into one mesh, with the paint in
// its vertices. A part keeps its own mesh if it has a name, a texture or children.
const fusedPaint=new T.MeshStandardMaterial({roughness:.87,vertexColors:true});
function weld(group,parts=group.children){
 const list=parts.filter(m=>m.isMesh&&m.visible&&!m.name&&!m.children.length&&!m.isSkinnedMesh&&m.castShadow&&plainPaint.has(m.material));
 if(list.length<2)return;
 const pos=[],normal=[],color=[],index=[],at=new T.Matrix4(),turn=new T.Matrix3(),v=new T.Vector3();
 for(const m of list){
  const g=m.geometry,p=g.attributes.position,q=g.attributes.normal,dye=m.material.color;m.updateMatrix();
  for(let k=0;k<(m.isInstancedMesh?m.count:1);k++){
   const base=pos.length/3;
   if(m.isInstancedMesh){m.getMatrixAt(k,at);at.premultiply(m.matrix)}else at.copy(m.matrix);
   turn.getNormalMatrix(at);
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(at);pos.push(v.x,v.y,v.z);
    v.fromBufferAttribute(q,i).applyMatrix3(turn).normalize();normal.push(v.x,v.y,v.z);
    color.push(dye.r,dye.g,dye.b)
   }
   const n=g.index?g.index.count:p.count;for(let i=0;i<n;i++)index.push(base+(g.index?g.index.getX(i):i))
  }
  group.remove(m)
 }
 const g=new T.BufferGeometry();
 for(const [name,data] of [['position',pos],['normal',normal],['color',color]])g.setAttribute(name,new T.Float32BufferAttribute(data,3));
 g.setIndex(index);
 const m=new T.Mesh(g,fusedPaint);m.castShadow=m.receiveShadow=true;group.add(m);return m
}
// A stud or buckle is smaller than the shadow map can show, so skip its shadow.
function trimShadows(root){
 root.updateMatrixWorld(true);
 root.traverse(m=>{
  if(!m.isMesh||!m.castShadow||m.isInstancedMesh||m.isSkinnedMesh)return;
  if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere();
  if(m.geometry.boundingSphere.radius*m.matrixWorld.getMaxScaleOnAxis()<.055)m.castShadow=false
 })
}
// Loose rocks and ground markings, joined in square plots.
function fusePlots(meshes,size=24){
 const plots=new Map();
 for(const m of meshes){
  const key=Math.floor(m.position.x/size)+','+Math.floor(m.position.z/size);
  if(!plots.has(key))plots.set(key,[]);
  plots.get(key).push(m)
 }
 for(const list of plots.values())weld(scene,list)
}
// Batch repeated parts locally so each obstacle can still be destroyed.
function batchParts(group,looseRocks=false){
 const sets=new Map();
 for(const m of group.children){
  if(!m.isMesh)continue;
  const key=m.geometry.uuid+m.material.uuid;
  if(!sets.has(key))sets.set(key,[]);
  sets.get(key).push(m)
 }
 for(const list of sets.values())if(list.length>1){
  const m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
  list.forEach((p,i)=>{p.updateMatrix();m.setMatrixAt(i,p.matrix);group.remove(p)});
  if(looseRocks&&m.geometry===rock)for(let i=0;i<m.count;i++)looseStones.push({m,i});
  boundBatch(m);
  m.castShadow=m.receiveShadow=true;group.add(m)
 }
}
const wheelDisk=new T.CylinderGeometry(.5,.5,1,28);
const carWheel=new T.TorusGeometry(.18,.02,4,12);
let hazardLabel;
function fuelLabel(){
 if(hazardLabel)return hazardLabel;
 const c=document.createElement('canvas');c.width=c.height=128;
 const g=c.getContext('2d');
 g.translate(64,64);g.rotate(Math.PI/4);g.fillStyle='#211818';g.fillRect(-45,-45,90,90);
 g.fillStyle='#ffdf60';g.fillRect(-40,-40,80,80);g.rotate(-Math.PI/4);
 g.fillStyle='#251913';g.beginPath();g.moveTo(-1,-39);
 g.quadraticCurveTo(0,-26,-12,-11);g.lineTo(-17,-21);g.bezierCurveTo(-32,6,-19,18,-6,20);g.quadraticCurveTo(-10,9,1,-3);g.quadraticCurveTo(0,7,9,18);g.quadraticCurveTo(25,11,19,-5);
 g.lineTo(12,-16);g.lineTo(9,-6);g.quadraticCurveTo(13,-24,-3,-37);g.fill();
 g.fillRect(-19,23,38,4);
 const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;
 return hazardLabel=new T.MeshStandardMaterial({map,alphaTest:.5,roughness:.96})
}
const drumShapes={};
function oilDrum(x,z,fuel,turn=0){
 const root=new T.Group();scene.add(root);root.position.copy(groundV(x,z));root.rotation.y=turn*Math.PI/2;
 const color=fuel?0xec2314:teal;
 if(!drumShapes[color]){
  // A steel drum: rolled hoops, a chime round each end, a sunken lid with two bungs, and wear along the edges.
  const s=sculpt(color%97),hoop=0x4b4640,lid=shadeHex(color,.6),worn=shadeHex(color,.84),band=h=>[[h-.03,.345],[h-.018,.362,hoop],[h+.018,.362,hoop],[h+.03,.345,hoop]];
  s.turned(0,0,[[0,.335],[.008,.36,hoop],[.045,.36,hoop],[.055,.345,hoop],[.1,.345,worn],...band(.22),...band(.78),[.93,.345],[.955,.345,worn],[.962,.36,hoop],[1,.36,hoop],[1.004,.345,hoop],[1,.33,hoop],[.965,.328,hoop],[.965,.001,lid]],color,20);
  for(const [x,z,r] of [[.19,.1,.055],[-.2,-.08,.036]]){s.turned(x,z,[[.965,r+.018],[.985,r+.016],[.99,r],[1.006,r],[1.007,.001]],0x8d8778,10);s.box(x,1.008,z,r*1.5,.012,.018,iron,0,.7)}
  for(const [a,y,w,h] of [[.95,.14,.1,.05],[2.5,.86,.13,.06],[4.2,.13,.16,.05],[5.4,.5,.06,.12],[2.2,.62,.05,.08]])s.box(.343*Math.sin(a),y,.343*Math.cos(a),w,h,.012,0x7a4a30,0,a);
  drumShapes[color]=s.build()
 }
 const body=new T.Mesh(drumShapes[color],plantPaint());body.castShadow=body.receiveShadow=true;root.add(body);
 if(fuel)for(const side of [-1,0,1]){
  const sign=new T.Mesh(side?new T.CylinderGeometry(.349,.349,.49,16,1,true,-.7,1.4):new T.PlaneGeometry(.49,.49),fuelLabel());root.add(sign);sign.receiveShadow=true;
  sign.position.set(0,side?.5:1.016,0);
  if(!side)sign.rotation.x=-Math.PI/2;else if(side<0)sign.rotation.y=Math.PI
 }
 const b=destructible({x,z,w:.7,d:.7,h:1.02,fuel},'fixture',[root]);
 blocks.push(b);
 if(layout?.collect)layout.props.push({b,item:{type:fuel?'fuel':'drum',x,z,turn}});
 return b
}
const burningCars=[];
function wreckPlumes(){
 tendGlass();
 for(const car of burningCars){
  // Cars that catch fire during play burn on their own clock.
  const age=clock-(car.lit||0);
  if(car.destroyed||age>=300)continue;
  const p=car.fireOrigin??=localPoint(car.meshes[0],V(-Math.max(car.w,car.d)*.32,0,1.08).applyAxisAngle(Y,quarterTurn(car)));
  if(age<60&&clock>=car.flameAt){
   car.flameAt=clock+.085;
   const q=p.clone().add(V(Math.random()-.5,Math.random()-.5));
   billow(q,V(.12,.04,1.9),'flame',.86+Math.random()*.46,Math.min(.59,60-age),.94).wreck=car
  }
  if(clock>=car.smokeAt){
   const thick=age<120;
   car.smokeAt=clock+(thick?.21:.79);
   billow(p.clone(),V(.64,.1,1.15),'soot',thick?2.7:1.45,Math.min(thick?4.6:3,300-age),thick?.81:.26).wreck=car
  }
 }
}
// Where the cabin stands between the trunk and the hood, along the body with the nose
// at +X. Behind the cabin a man can stand; hood and trunk only hide him kneeling.
const carBodies={sedan:[-1.3,.8,.93],pickup:[-.68,1.03,1.08],suv:[-2.36,1.1,1.12]};
function carBlocks(b,[tail,front,low],long,L){
 const k=L/4.72,part=(from,to,h)=>{
  const at=(from+to)/2*k,size=(to-from)*k,p={x:b.x+(long?0:at),z:b.z-(long?at:0),w:long?b.w:size,d:long?size:b.d,car:b};
  Object.defineProperty(p,'h',{get:()=>h?Math.min(h,b.h):b.h});
  Object.defineProperty(p,'destroyed',{get:()=>!!b.destroyed});
  return p
 };
 return [part(tail,front,0),part(front,2.36,low),...(tail>-2.3?[part(-2.36,tail,low)]:[])]
}
function roadside(x,z,w,d,h=.94,style='wreck',paint){
 const g=new T.Group(),long=d>w,L=Math.max(w,d),thick=Math.min(w,d);
 g.position.copy(groundV(x,z));if(long)g.rotation.y=Math.PI/2;scene.add(g);
 const put=(a,b,c,l,r,t,color,geo=box)=>prop(a,b,c,l,r,t,color,geo,g);
 let kind='sand';
 if(h<1.3){
  for(let k=0;k<4;k++){
   const n=Math.round(L/.7)+(k%2),span=L/n;
   for(let j=0;j<n;j++){
    const m=sandSack((k+j)%4);g.add(m);
    m.position.set((j+.5)*span-L/2,.125+k*.231,.025*Math.cos(3*j+k));
    m.scale.set(span/.68,.84,thick/.58);m.rotation.y=.095*Math.sin(j*4+k)
   }
  }
 }else if(style==='ice'){
  kind='fixture';
  // Roadside ice lockers with double doors, compressor vents and raised lettering.
  put(0,0,.91,L,.86,1.78,ivory);put(0,0,1.81,L+.08,.92,.11,teal);
  for(const side of [-1,1]){
   put(side*L*.244,.444,.8,L*.466,.05,1.35,iron);
   put(side*L*.244,.478,.8,L*.45,.05,1.28,0xfff4d3);
   put(side*.18,.535,.84,.065,.09,.31,teal);
   for(let j=0;j<5;j++)put(side*(L*.41-j*.074),.445,1.63,.036,.04,.18,teal)
  }
  for(const [i,bits] of ['111010010010111','111100100100111','111100110100111'].entries())
   for(let j=0;j<15;j++)if(bits[j]==='1')put((i-1)*.21+(j%3-1)*.05,.45,1.63+(2-Math.floor(j/3))*.05,.051,.04,.051,teal)
 }else{
  kind='wreck';
  paint??=style==='suv'?0xeee9d8:style==='sedan'?0xb55c2d:z===-17.25||z===-45?0x9b4529:z===-37.25?0x587775:0x766744;
  civilianVehicle(g,style,L,paint);
  h=style==='suv'?1.98:style==='van'?2.1:style==='pickup'?1.84:style==='sedan'?1.53:1.61
 }
 if(kind==='sand'&&!layout?.collect&&!layout?.editing){
  const n=Math.max(1,Math.round(L/1.48)),span=L/n,row=[];
  for(let i=0;i<n;i++){
   const offset=(i+.5)*span-L/2,part=new T.Group();g.add(part);
   for(const m of [...g.children])if(m.isMesh&&m.position.x<offset+span/2)part.add(m);
   mergeSacks(part);
   const b=destructible({x:x+(long?0:offset),z:z-(long?offset:0),w:long?w:span,d:long?span:d,h,side:V(long?0:1,long?-1:0),row},kind,[part]);
   blocks.push(b);row.push(b)
  }
  return row[Math.floor(n/2)]
 }
 batchParts(g);
 const r=style==='suv'||style==='van'||style==='pickup'?2.04:style==='sedan'?1.86:kind==='wreck'?1.94:kind==='fixture'?1:thick;
 const b=destructible({x,z,w:long?r:w,d:long?d:r,h,side:V(long?0:1,long?1:0)},kind,[g]);
 if(style==='wreck'&&kind==='wreck'&&!layout?.editing&&!layout?.collect){
  b.flameAt=b.smokeAt=0;burningCars.push(b)
 }
 const shape=kind==='wreck'&&!layout&&carBodies[style];
 if(shape)blocks.push(...carBlocks(b,shape,long,L));else blocks.push(b);
 if(layout?.collect)layout.props.push({b,item:{type:kind==='wreck'?style:kind==='fixture'?'ice':kind,x,z,turn:long?1:0,length:L,depth:thick,paint}});
 return b
}
const cargo={};
// With `troops` it is the long olive one, with benches, a canvas top and wheels that turn.
function cargoTruck(display=false,troops=false){
 const g=new T.Group();scene.add(g);
 const x=ambush?8:-6,z=ambush?-21:-26.7;
 if(!display){
 g.position.set(x,0,z);
 cargo.dock=V(x,z+.64);cargo.zone=V(x,z+1.7);
 blocks.push({x,z:z-3.4,w:2.45,d:6.9,h:2.52});
 }
 const [tan,edge,dark]=troops?[0x5d6644,0x747d57,0x3f462f]:[0xc8a476,0xe4c091,0x876844],steel=0x423d35,black=0x232222,glass=0x2c444c,shine=0x6f929b,chrome=0xa9a597;
 const put=(x,z,y,w,d,h,c=tan,geo=box,parent=g)=>prop(x,z,y,w,d,h,c,geo,parent);
 const s=sculpt(troops?61:60),clear=sculpt(5),V3=(x,y,z)=>new T.Vector3(x,y,z),low=shadeHex(tan,.84);
 const pane=(a,b,c,d,t=glass)=>clear.quad(V3(...a),V3(...b),V3(...c),V3(...d),t);
 // Frame rails, crossmembers, drive shaft, axles on leaf springs, and the gearbox.
 for(const q of [-1,1]){s.box(q*.42,.84,-3.2,.13,.26,6.5,steel);for(const z of [-.74,-2.01,-5.8]){for(let i=0;i<3;i++)s.box(q*.56,.68-i*.035,z,.09,.03,1.05-i*.26,black);s.box(q*.56,.62,z,.14,.14,.14,steel)}}
 for(let i=0;i<6;i++)s.box(0,.84,-.15-i*1.2,.8,.16,.1,steel);s.bar([0,.6,-.74],[0,.74,-4.3],.09,chrome);s.box(0,.78,-4.5,.5,.4,.8,black);
 for(const z of [-.74,-2.01,-5.8]){s.bar([-.9,.56,z],[.9,.56,z],.13,steel);s.geo(sceneryBall,0,.56,z,.2,.2,.2,steel)}
 // The bed: planks on sills, pressed steel sides with ribs, stake pockets, a top rail and rope hooks.
 s.box(0,1.03,-1.7,2.36,.14,3.42,dark);for(let j=-5;j<=5;j++)s.box(j*.208,1.16,-1.7,.196,.05,3.36,j%2?0x856441:0x997550);
 for(const z of [-.2,-1.7,-3.2])s.box(0,1.19,z,2.2,.012,.05,steel);
 for(const q of [-1,1]){
  s.box(q*1.13,1.45,-1.71,.05,.58,3.4,tan);s.bar([q*1.14,1.76,-.01],[q*1.14,1.76,-3.42],.09,edge);s.box(q*1.17,1.19,-1.71,.06,.08,3.42,low);
  for(let j=0;j<6;j++){const z=-.08-j*.66;s.box(q*1.18,1.47,z,.07,.56,.1,low);s.box(q*1.2,1.68,z,.07,.12,.13,edge);if(j<5){s.box(q*1.165,1.47,z-.33,.02,.34,.4,edge);s.box(q*1.18,1.47,z-.33,.012,.26,.31,tan);s.bar([q*1.2,1.12,z-.33],[q*1.27,1.07,z-.33],.03,steel)}}
  // Mud flaps, tail lamps and a reflector.
  s.box(q*.99,.55,-.12,.44,.5,.025,black);s.box(q*.96,.91,.01,.34,.19,.07,black);s.box(q*1.04,.91,.055,.13,.12,.03,red);s.box(q*.88,.91,.055,.11,.12,.03,0xe0862a);s.box(q*1.2,1.0,-2.9,.02,.07,.13,0xe0862a)
 }
 s.box(0,1.53,-3.4,2.3,.78,.06,tan);for(let i=-2;i<=2;i++)s.box(i*.46,1.53,-3.36,.07,.74,.04,low);s.bar([-1.14,1.94,-3.4],[1.14,1.94,-3.4],.08,edge);
 s.box(0,.72,.06,2.23,.16,.14,steel);s.box(0,.72,.17,.26,.22,.08,black);s.bar([-.06,.66,.26],[.06,.66,.26],.1,chrome);s.box(.5,1.0,.02,.34,.15,.02,0xe7dfc4);s.box(.5,1.0,.032,.24,.06,.01,black);
 // The cab: a boxy tub with inset doors, a firewall and an open-backed floor.
 s.box(0,1.1,-4.22,2.1,.1,1.5,dark);s.box(0,1.45,-4.95,2.08,.8,.07,tan);s.box(0,1.6,-3.5,2.1,1.06,.07,tan);s.box(0,1.86,-4.96,2.14,.08,.16,edge);
 for(const q of [-1,1]){
  s.box(q*1.06,1.48,-4.23,.06,.78,1.5,tan);s.box(q*1.1,1.46,-4.28,.03,.72,1.06,edge);s.box(q*1.117,1.4,-4.28,.014,.44,.84,tan);
  for(const y of [1.24,1.7])s.bar([q*1.13,y-.06,-4.83],[q*1.13,y+.06,-4.83],.045,steel);s.bar([q*1.14,1.68,-3.98],[q*1.14,1.68,-3.82],.035,black);s.box(q*1.09,1.88,-4.23,.09,.05,1.46,low);
  // Window posts, side glass part wound down, mirror on its tube bracket, and the step.
  s.bar([q*1.05,1.88,-4.95],[q*1.0,2.52,-4.78],.085,tan);s.bar([q*1.05,1.88,-3.5],[q*1.02,2.52,-3.5],.1,tan);s.bar([q*1.06,1.9,-4.5],[q*1.02,2.5,-4.5],.035,low);
  pane([q*1.055,1.9,-4.48],[q*1.055,1.9,-3.55],[q*1.035,2.28,-3.55],[q*1.035,2.28,-4.48]);pane([q*1.055,1.9,-4.52],[q*1.055,1.9,-4.9],[q*1.01,2.48,-4.78],[q*1.01,2.48,-4.52]);
  s.bar([q*1.1,1.84,-4.84],[q*1.36,1.94,-4.9],.03,black);s.bar([q*1.1,2.4,-4.8],[q*1.36,2.32,-4.9],.03,black);s.bar([q*1.36,1.9,-4.9],[q*1.36,2.36,-4.9],.03,black);s.box(q*1.34,2.14,-4.88,.2,.34,.05,black);s.box(q*1.34,2.14,-4.85,.16,.29,.01,0x8fa9ad);
  s.box(q*1.05,.68,-4.42,.38,.05,.72,steel);for(let i=0;i<4;i++)s.box(q*1.05,.715,-4.68+i*.17,.34,.02,.035,chrome);for(const z of [-4.7,-4.14])s.bar([q*1.0,.68,z],[q*.9,1.06,z],.05,steel);
  // White star on each door.
  for(let i=0;i<10;i++){const p=k=>{const a=k*Math.PI/5,r=k%2?.065:.17;return V3(q*1.127,1.41+r*Math.cos(a),-4.3+r*Math.sin(a))};s.tri(V3(q*1.127,1.41,-4.3),p(i),p(i+1),0xece5cf)}
 }
 // Split windshield with wipers, a back window, and a pressed roof with a visor.
 for(const q of [-1,1]){pane([q*.04,1.92,-4.94],[q*1.0,1.92,-4.94],[q*.96,2.48,-4.79],[q*.04,2.48,-4.79]);pane([q*.3,1.95,-4.945],[q*.42,1.95,-4.945],[q*.7,2.45,-4.81],[q*.58,2.45,-4.81],shine);s.bar([q*.2,1.93,-4.97],[q*.55,2.26,-4.89],.02,black)}
 s.bar([0,1.9,-4.95],[0,2.5,-4.79],.06,tan);s.bar([-1.02,2.5,-4.79],[1.02,2.5,-4.79],.08,tan);s.box(0,2.48,-3.5,2.08,.12,.07,tan);for(const q of [-1,1])s.box(q*.76,2.28,-3.5,.56,.38,.07,tan);pane([-.48,2.12,-3.5],[.48,2.12,-3.5],[.48,2.42,-3.5],[-.48,2.42,-3.5]);
 s.loft([[-4.98,2.5,1.0],[-4.9,2.57,1.07],[-4.2,2.62,1.1],[-3.5,2.57,1.07],[-3.42,2.5,1.02]].map(([z,y,w])=>[[-w,2.47],[-w,y-.03],[-w+.14,y+.03],[w-.14,y+.03],[w,y-.03],[w,2.47]].map(([x,h])=>V3(x,h,z))),(i,j)=>j===2?dark:shadeHex(dark,.88));
 for(const x of [-.55,0,.55])s.box(x,2.655,-4.2,.05,.03,1.1,shadeHex(dark,1.15));s.box(0,2.46,-5.04,1.96,.03,.22,dark,.3);for(const x of [-.5,0,.5])s.geo(sceneryBall,x,2.63,-4.82,.05,.04,.05,0xe0862a);
 // Two seats, the dash with its gauges, levers and the wheel show through the glass.
 for(const x of [-.5,.5]){s.box(x,1.97,-4.12,.72,.11,.5,0x6b553b);s.box(x,2.14,-3.82,.72,.46,.12,0x5f4a33,.1);for(const k of [-.18,0,.18])s.box(x+k,2.15,-3.89,.015,.4,.02,0x4a3927,.1)}
 s.box(0,1.95,-4.78,1.98,.18,.18,black);for(let i=0;i<3;i++)s.rod(-.68+i*.16,1.98,-4.68,.11,.02,0xe7dfc4,Math.PI/2);s.bar([-.5,1.9,-4.7],[-.5,2.08,-4.54],.04,black);s.geo(carWheel,-.5,2.08,-4.54,1.1,1.1,1.1,black,-.5);for(const x of [-.08,.06])s.bar([x,1.5,-4.5],[x,2.04,-4.36],.03,chrome);
 // A long hood that tapers to the radiator, split down the middle, with louvred sides and latches.
 const nose=[[-4.92,.84,1.88],[-5.2,.82,1.87],[-6.2,.74,1.77],[-6.52,.72,1.7],[-6.6,.71,1.6]];
 s.loft(nose.map(([z,w,y])=>[[-w,1.0],[-w,y-.17],[-w+.06,y-.05],[-w+.2,y],[w-.2,y],[w-.06,y-.05],[w,y-.17],[w,1.0]].map(([x,h])=>V3(x,h,z))),(i,j)=>j===3?edge:j===7?black:j===2||j===4?edge:tan);
 s.bar([0,1.885,-4.95],[0,1.775,-6.2],.035,low);s.rod(0,1.77,-6.42,.14,.08,chrome);for(const q of [-1,1]){
  for(let j=0;j<9;j++)s.box(q*(.815-j*.008),1.42,-5.2-j*.12,.035,.28,.05,low,0,q*.35);s.bar([q*.83,1.66,-5.1],[q*.755,1.57,-6.35],.03,low);for(const z of [-5.12,-6.3])s.box(q*(z<-6?.765:.835),1.6,z,.05,.1,.06,steel);
  // Flat fenders bent down over the front wheel, with a brace and a marker lamp on top.
  const line=[[-5.0,.74],[-5.14,1.02],[-5.3,1.22],[-5.5,1.27],[-6.3,1.27],[-6.5,1.22],[-6.66,1.02]];
  s.loft(line.map(([z,y])=>[[.7,y],[1.24,y],[1.27,y-.06],[1.24,y-.045],[.7,y-.045]].map(([x,h])=>V3(q*x,h,z))),(i,j)=>j===0?edge:j<3?low:dark);
  s.box(q*.72,1.13,-5.8,.03,.34,1.5,black);s.geo(sceneryBall,q*1.12,1.33,-6.36,.06,.06,.06,0xe0862a);
  // Headlamps in their own buckets behind guards.
  s.geo(sceneryRod,q*.98,1.1,-6.66,.32,.16,.32,low,Math.PI/2);s.geo(sceneryRod,q*.98,1.1,-6.75,.3,.04,.3,chrome,Math.PI/2);s.geo(sceneryRod,q*.98,1.1,-6.765,.24,.03,.24,0xfff2c8,Math.PI/2);for(const k of [-.07,.07])s.bar([q*.98+k,.94,-6.8],[q*.98+k,1.26,-6.8],.018,black);
  s.bar([q*.62,.66,-6.86],[q*.62,.8,-6.9],.05,black);s.bar([q*.62,.8,-6.9],[q*.62,.86,-6.84],.05,black)
 }
 // Radiator behind upright bars, a winch and a channel bumper.
 s.box(0,1.3,-6.6,1.36,.66,.06,black);s.box(0,1.64,-6.62,1.44,.06,.1,low);s.box(0,.97,-6.62,1.44,.06,.1,low);for(const q of [-1,1])s.box(q*.7,1.3,-6.62,.06,.72,.1,low);for(let i=-6;i<=6;i++)s.box(i*.1,1.3,-6.65,.036,.62,.05,edge);
 s.box(0,.78,-6.79,2.42,.26,.06,low);for(const y of [.66,.9])s.box(0,y,-6.75,2.42,.03,.14,edge);for(const x of [-1.02,-.3,.3,1.02])s.rod(x,.78,-6.83,.05,.02,chrome,Math.PI/2);s.bar([-.24,.98,-6.74],[.24,.98,-6.74],.13,chrome);for(const x of [-.28,.28])s.box(x,.96,-6.74,.05,.18,.18,black);
 // Fuel tank with straps one side, tool box and a jerrycan on the other, and the exhaust stack.
 s.geo(sceneryRod,.98,.72,-3.14,.5,1.15,.5,tan,Math.PI/2);for(const z of [-3.5,-2.78]){s.geo(sceneryRod,.98,.72,z,.53,.06,.53,dark,Math.PI/2)}s.rod(1.14,.98,-3.14,.13,.07,chrome);
 s.box(-.98,.74,-3.0,.44,.46,.8,low);s.box(-.98,.98,-3.0,.47,.04,.83,edge);for(const z of [-3.2,-2.8])s.box(-1.21,.86,z,.02,.12,.06,chrome);s.box(-.98,.78,-3.56,.4,.44,.18,0x4b5638);s.box(-1.19,.78,-3.56,.02,.3,.11,0x59654a);s.bar([-1.08,1.03,-3.56],[-.88,1.03,-3.56],.03,0x3b442d);
 s.bar([.8,.9,-3.9],[1.18,1.0,-3.45],.11,steel);s.turned(1.18,-3.45,[[.95,.06],[1.2,.06],[1.22,.1],[2.3,.1],[2.32,.06],[2.86,.06]],black,10);for(let i=0;i<8;i++)s.rod(1.18,1.3+i*.13,-3.45,.225,.03,steel);s.box(1.18,2.9,-3.49,.13,.015,.15,chrome,.35);
 // Ten tires: singles in front, pairs behind, with lugs, dished rims and bolted hubs. Each axle turns.
 g.userData.wheels=[-.74,-2.01,-5.8].map(z=>{
  const hub=new T.Group(),w=sculpt(3),front=z<-5,n=20,r=.56;hub.position.set(0,r,z);g.add(hub);
  const ring=(q,rows,c)=>w.loft(rows.map(([x,k])=>Array.from({length:n},(_,j)=>{const a=j*2*Math.PI/n;return V3(q*x,k*Math.cos(a),k*Math.sin(a))})),c,false);
  for(const q of [-1,1]){
   if(!front)ring(q,[[.74,.3],[.74,.49],[.78,.55],[.92,.55],[.96,.49],[.96,.3]],0x1d1d1b);
   const x0=front?.9:1.0,x1=x0+.25;ring(q,[[x0,.3],[x0,.49],[x0+.04,.545],[x1-.04,.545],[x1,.49],[x1,.33]],0x1f1f1d);
   ring(q,front?[[x1,.33],[x1+.01,.31],[x1-.02,.28],[x1+.03,.2],[x1+.05,.13],[x1+.1,.11],[x1+.1,.001]]:[[x1,.33],[x1+.01,.31],[x1-.14,.28],[x1-.16,.18],[x1-.02,.13],[x1+.04,.11],[x1+.04,.001]],k=>k===1?edge:k<4?tan:low);
   for(let j=0;j<n;j++){const a=(j+.5)*2*Math.PI/n;for(const e of [-1,1])w.box(q*((x0+x1)/2+e*.065),.548*Math.cos(a+e*.06),.548*Math.sin(a+e*.06),.12,.04,.08,0x2a2926,a)}
   for(let j=0;j<8;j++){const a=j*Math.PI/4;w.geo(sceneryRod,q*(front?x1+.04:x1-.14),.17*Math.cos(a)*(front?1:1.35),.17*Math.sin(a)*(front?1:1.35),.035,.05,.035,chrome,0,0,Math.PI/2)}
  }
  w.mesh(hub);return hub
 });
 if(troops){
  // A slatted bench down each side, and canvas over five bows: it dips between them, is laced to the
  // hooks, closed in front and rolled up at the back.
  const canvas=0x77714d,bow=[[-1.13,1.76],[-1.15,2.66],[-1.02,2.98],[-.6,3.16],[0,3.21],[.6,3.16],[1.02,2.98],[1.15,2.66],[1.13,1.76]];
  for(const q of [-1,1]){for(let i=0;i<3;i++)s.box(q*(.74+i*.13),1.57,-1.68,.11,.05,3.2,0x7a6446);for(const z of [-.25,-1.2,-2.15,-3.1])s.bar([q*.72,1.18,z],[q*.86,1.55,z],.05,steel)}
  for(let i=0;i<5;i++)for(let j=1;j<9;j++)s.bar([bow[j-1][0]*.98,bow[j-1][1]-.03,-.06-i*.83],[bow[j][0]*.98,bow[j][1]-.03,-.06-i*.83],.05,0x4c4a34);
  s.loft(Array.from({length:9},(_,i)=>bow.map(([x,y])=>V3(x*(i%2?.975:1),y-(i%2&&y>2?.045:0),-.01-i*.424))),(i,j)=>j===8?null:j===3||j===4?shadeHex(canvas,i%2?1.1:1.06):shadeHex(canvas,i%2?1:.94),false);
  s.loft([bow.map(([x,y])=>V3(x,y,-3.4)),bow.map(([x,y])=>V3(x,y,-3.42))],shadeHex(canvas,.85));
  for(const q of [-1,1])for(let i=0;i<9;i++)s.bar([q*1.14,1.84,-.1-i*.4],[q*1.2,1.62,-.1-i*.4],.018,0xc9bd92);
  s.bar([-.98,2.94,.0],[.98,2.94,.0],.15,shadeHex(canvas,.9));for(const x of [-.6,0,.6])s.bar([x,2.84,.02],[x,3.12,.02],.05,0xc9bd92);
  for(const q of [-1,1])put(q*.98,-6.79,1.1,.22,.02,.22,0xfff3c4).material=new T.MeshBasicMaterial({color:0xfff3c4})
 }else for(const x of [-.65,.65])for(const z of [-2.7,-1.73,-.77]){
  // Ammunition crates: a lid, cleats, steel straps, rope handles and a stencil.
  s.box(x,1.43,z,.72,.5,.82,0x61603c);s.box(x,1.7,z,.76,.06,.86,0x797344);for(const y of [1.3,1.5])s.box(x,y,z,.735,.02,.835,0x4b4a2e);
  for(const q of [-1,1]){s.box(x,1.46,z+q*.42,.76,.07,.04,0x797344);s.box(x+q*.21,1.47,z,.05,.55,.9,steel);s.bar([x-.1,1.4,z+q*.45],[x+.1,1.4,z+q*.45],.03,0xc2b184);s.box(x+q*.3,1.735,z,.06,.02,.8,0x6b683f)}
  s.box(x,1.732,z,.2,.006,.3,0xd8cfa6)
 }
 s.mesh(g).name='Vehicle truck';paintedGlass(clear.build(),g);
 const gate=new T.Group();g.add(gate);gate.position.y=1.14;
 if(troops)gate.rotation.x=Math.PI*.98;
 put(0,0,.28,2.21,.09,.56,tan,box,gate);
 for(const x of [-.94,-.47,0,.47,.94])put(x,.06,.28,.086,.06,.53,dark,box,gate);for(const y of [.03,.53])put(0,.06,y,2.1,.05,.06,edge,box,gate);for(const x of [-.7,.7]){put(x,.1,.5,.05,.05,.12,steel,box,gate);put(x,0,.02,.16,.14,.07,steel,box,gate)}
 batchParts(g);for(const hub of g.userData.wheels||[])batchParts(hub);
 if(display){g.position.z=3.4;return g}
 cargo.gate=gate;
 cargo.case=new T.Group();scene.add(cargo.case);
 put(0,0,0,.39,.23,.2,0x606039,box,cargo.case);
 put(0,0,.1,.405,.24,.032,0x89845b,box,cargo.case);
 put(0,.121,.024,.064,.028,.09,edge,box,cargo.case);
 cargo.home=V(x,z-.32,1.29);cargo.case.position.copy(cargo.home)
}
function leaveTruck(u){
 if(cargo.runner!==u)return;
 cargo.runner=null;cargo.gate.rotation.x=0;cargo.case.scale.setScalar(1);
 cargo.case.position.copy(cargo.home);u.model.position.set(0,0,0);
 if(cargo.grip){
  const {parent,pos,rot}=cargo.grip;
  parent.add(u.carbine);u.carbine.position.copy(pos);u.carbine.quaternion.copy(rot);cargo.grip=null
 }
 u.carbine.visible=true;u.nextSupply=clock+1;u.mode=null
}
// On Dry Creekbed the truck only holds the fuse. Elsewhere it restocks grenades.
const truckOpen=()=>!!cargo.zone&&!!phase&&(!creek||phase===1);
function supplyTick(friends,dt){
 if(!cargo.dock||!truckOpen())return;
 const dock=cargo.dock;
 if(!cargo.runner){
  const candidate=friends.filter(u=>!u.tank&&!u.toss&&!u.watch&&!u.fleeing&&!u.focus&&!u.aid&&!u.climb&&!u.tower&&!u.reload&&!u.recovery&&!u.building&&!u.path.length&&
   !(clock<u.nextSupply)&&D(u.p,cargo.zone)<2.6&&clear(u.p,dock,.26)&&(creek||u.frags<fragLimit(u)))
   .sort((a,b)=>D(a.p,dock)-D(b.p,dock))[0];
  if(!candidate)return;
  const u=cargo.runner=candidate;u.slot=null;u.exposed=null;clearHandset(u);cargo.elapsed=0;
  u.path=[dock.clone()]
 }
 const u=cargo.runner;
 if(!alive(u)||u.toss||u.fleeing||u.watch){leaveTruck(u);return}
 if(!cargo.elapsed&&D(u.p,dock)>.09){
  if(!u.path.length)u.path=[dock.clone()];
  advance(u,Math.PI,dt);u.step=(u.step+dt*infantrySpeed(u)/strideLength(u,infantrySpeed(u)))%1;pose(u,null,true,dt)
 }else{
  u.p.copy(dock);u.path=[];u.moving=false;face(u,Math.PI,dt);
  if(Math.abs(wrap(u.root.rotation.y-Math.PI))<.1)cargo.elapsed+=dt;
  pose(u,null,false,dt)
 }
 u.circle.position.copy(u.p);u.circle.position.y+=.048;u.circle.visible=!!u.selected&&!u.enemy;
 if(cargo.elapsed<2.6)return;
 leaveTruck(u);
 const refill=creek?0:fragLimit(u)-u.frags;
 if(creek){
  phase=2;takeFuse(u)
 }else u.frags=fragLimit(u);
 if(refill)say('+'+refill+(kids?' water balloon':' grenade')+(refill>1?'s':''));
 refresh();sound(860,.06,.28)
}
function supplyPose(u,remember){
 const t=cargo.elapsed,span=(a,b)=>smooth((t-a)/(b-a));
 const step=span(.46,.97)*(1-span(1.74,2.22)),reach=span(.14,.51)*(1-span(2.09,2.5));
 const grab=span(.82,1.21)*(1-span(1.41,1.87)),pull=span(1.24,1.83);
 cargo.gate.rotation.x=Math.PI*span(.16,.56)*(1-span(2.14,2.52));

 u.model.position.set(0,.39*step,.32*step);
 const axis=X.clone().applyQuaternion(u.root.quaternion);
 const bend=(b,a)=>swivel(remember(b),new T.Quaternion().setFromAxisAngle(axis,a));
 bend(u.spine,.27*reach+.57*grab);bend(u.bones.neck,.15*reach);
 for(const side of ['L','R']){
  const k=side==='L'?span(.23,.59)*(1-span(2.12,2.42))-step*.72:step*.47;
  bend(u.bones['thigh.'+side],-1.38*k);bend(u.bones['shin.'+side],1.45*k)
 }
 // Sling the weapon along the pack to free both hands for the crate.
 if(!cargo.grip){
  cargo.grip={parent:u.carbine.parent,pos:u.carbine.position.clone(),rot:u.carbine.quaternion.clone()};
  u.root.add(u.carbine)
 }
 const {parent,pos,rot}=cargo.grip,gun=u.carbine;
 const sling=span(0,.34)*(1-span(2.24,2.58));
 const back=u.root.worldToLocal(worldPos(u.bones.chest)).add(V(-.19,-.28,-.07));
 gun.position.copy(u.root.worldToLocal(parent.localToWorld(pos.clone()))).lerp(back,sling);
 gun.quaternion.copy(u.root.quaternion).invert().multiply(parent.getWorldQuaternion(new T.Quaternion())).multiply(rot)
  .slerp(new T.Quaternion().setFromEuler(new T.Euler(-1.53+.63*grab,0,-.44,"ZXY")),sling);
 const parcel=cargo.case;
 parcel.position.copy(cargo.home).add(V(0,.57*pull,.29*Math.sin(pull*Math.PI)+.25*pull));
 parcel.scale.setScalar(1-span(1.82,2.1));
 for(const side of ['L','R']){
  const sign=side==='L'?1:-1;
  const hand=cargo.dock.clone().add(V(0,-.43,1.43)).lerp(parcel.position,span(.5,1.15)*(1-span(1.8,2.2)));
  hand.x-=sign*.21;
  reachLeft(u,remember,hand,reach,V(sign*.72,0,-1),side)
 }
}
function latticeTower(o,h,w,top,part,beam,iron,legs=0x754427){
  for(const a of [-1,1])for(const b of [-1,1]){
   beam(o,[a*w,b*w,0],[a*top,b*top,h],.104,legs);
   for(let j=0;j<4;j++){
    const y=h*j/4,r=w-(w-top)*j/4,t=r-(w-top)/4;
    beam(o,[a*r,b*r,y],[-a*t,b*t,y+h/4],.042,iron);
    beam(o,[a*r,b*r,y],[a*t,-b*t,y+h/4],.043,iron)
   }
  }
  for(let j=1;j<=4;j++){
   const r=w-(w-top)*j/4;
   for(const a of [-1,1]){
    part(o,0,r*a,h*j/4,2*r+.16,.068,.086,legs);
    part(o,r*a,0,h*j/4,.068,2*r+.16,.086,legs)
   }
  }
 }

function windPump(mill,part,beam,iron,red,cream,brass){
 const group=(x,z,y,parent)=>{const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g};
 latticeTower(mill,3.36,.77,.18,part,beam,iron);
 part(mill,0,0,1.98,.054,.054,3.96,iron,pole);
 part(mill,0,0,3.4,.87,.71,.083,0x884222);
 // Clear the deck and tapered front legs at the bottom of the sweep.
 part(mill,0,.32,3.96,.11,.11,.72,iron,pole).rotation.x=Math.PI/2;
 const wheel=group(0,.64,3.96,mill);
 for(const r of [.45,.94,1.12])part(wheel,0,0,0,1,1,1,iron,new T.TorusGeometry(r,.014,6,48));
 for(let i=0;i<18;i++){
  const a=i*Math.PI/9,blade=group(0,0,0,wheel);blade.rotation.z=a;
  part(blade,0,0,.56,.028,.036,1.12,iron);
  const m=part(blade,0,.032,.865,.3,.05,.67,[0xb86231,0xd7b788,0x955134][i%3],new T.CylinderGeometry(.58,.29,1,4));
  m.rotation.y=-.52;
  part(blade,0,.054,1.12,.29,.03,.087,i%3?red:cream).rotation.y=-.47
 }
 part(wheel,0,.06,0,.34,.33,.34,iron,ball);part(wheel,0,.23,0,.17,.16,.17,brass,ball);
 return wheel
}
function gasPump(g){
 const add=(x,z,y,w,d,h,c)=>prop(x,z,y,w,d,h,c,box,g);
 const steel=0x89867b,rubber=0x292726;
 add(0,0,.08,.81,.69,.16,steel);
 add(0,0,.54,.65,.52,.84,red);
 add(0,0,1.21,.75,.61,.63,ivory);
 add(0,0,1.55,.79,.65,.095,red);
 for(const s of [-1,1]){
  add(0,s*.265,.54,.55,.017,.66,0xac301c);
  add(0,s*.28,.54,.5,.018,.6,red);
  add(0,s*.31,1.25,.63,.025,.39,steel);
  add(0,s*.33,1.25,.57,.022,.34,rubber);
  for(const y of [1.18,1.33]){
   for(let j=-2;j<=2;j++)add(j*.081,s*.345,y,.063,.014,.094,ivory);
   add(0,s*.355,y,.44,.009,.022,iron)
  }
  for(let j=-1;j<=1;j++)add(j*.15,s*.32,.985,.11,.033,.064,[teal,0xde9725,red][j+1]);
  add(s*.337,0,.86,.025,.54,.04,steel)
 }
 add(.39,0,1.18,.09,.19,.36,rubber);
 add(.47,0,1.24,.23,.11,.067,steel).rotation.z=-.48;
 add(.545,0,1.08,.084,.104,.31,teal).rotation.z=-.21;
 batchParts(g);
 const hose=new T.CatmullRomCurve3([[.36,1.43],[.65,1.42],[.75,.64],[.61,.24],[.46,.36],[.515,.97]].map(([x,y])=>V(x,0,y)));
 const tube=new T.Mesh(new T.TubeGeometry(hose,22,.032,6,false),colors[rubber]);
 tube.castShadow=true;g.add(tube)
}
function radioMast(g){
 const add=(x,z,y,w,d,h,c,geo)=>prop(x,z,y,w,d,h,c,geo,g);
  const steel=0x94a6ae,rail=0xd2dee0;
  latticeTower(g,5,.78,.15,(o,a,b,c,w,d,h,col,geo)=>prop(a,b,c,w,d,h,col,geo,o),(o,a,b,r,c)=>{
   const p=V(...a),q=V(...b),mid=p.clone().lerp(q,.5);
   prop(mid.x,mid.z,mid.y,r,r,p.distanceTo(q),c,box,o).quaternion.setFromUnitVectors(V(0,0,1),q.sub(p).normalize())
  },steel,rail);
  for(const a of [-1,1]){
   for(const b of [-1,1]){
    add(a*.78,b*.78,.17,.42,.42,.34,0x898787);
    add(a*.78,b*.78,.36,.32,.32,.06,steel)
   }
   add(a*.19,0,2.65,.045,.045,5.3,rail);
   for(let i=0;i<3;i++)add(a*.38,0,5.9+i*.31,.04,.04,.65,steel)
  }
  for(let i=0;i<18;i++)add(0,0,.18+i*.29,.39,.04,.04,steel);
  add(0,0,4.89,1.04,1.04,.12,steel);
  add(-.46,0,3.92,.6,.16,.16,steel);
  add(-.8,0,3.92,.95,.95,.19,rail,pole).rotation.z=1.36;
  add(-1.01,0,4,.45,.048,.048,steel);
  add(-1.24,0,4,.14,.14,.14,0x364855);
  add(0,0,5,.085,.085,4,rail);const beacon=add(0,0,6.9,.38,.38,.38,red,rock);
  for(let j=0;j<4;j++)add(0,0,5+j*.43,2.8-.5*j,.09,.075,steel);
  batchParts(g);
  return beacon
}
function millWheel(mill){
const part=(o,x,z,y,w,d,h,c,g)=>prop(x,z,y,w,d,h,c,g,o);
const wheel=windPump(mill,part,(o,a,b,r,c)=>{
 const p=V(...a),q=V(...b),mid=p.clone().lerp(q,.5);
 part(o,mid.x,mid.z,mid.y,r,r,p.distanceTo(q),c).quaternion.setFromUnitVectors(V(0,0,1),q.sub(p).normalize())
},iron,red,ivory,0xe39946);
batchParts(mill);batchParts(wheel);return wheel
}
const lots=[];
function onLot(x,z){
 return houses.some(H=>inFootprint(H,{x,z},.8))||lots.some(l=>Math.abs(x-l.x)<l.half&&z>l.z-.8&&z<l.lane+2.8||
  x*Math.sign(l.x)>2.4&&Math.abs(x)<Math.abs(l.x)&&Math.abs(z-l.lane)<2.45)
}
const awning=[];let previewStation=false,rotor=new T.Group();
const teal=0x3a8881,ivory=0xffe4ac,red=0xc44929,iron=0x523c32;
if(operation)fieldBuild();else if(layout?.map==="blank"){focus.set(0,0,0);zoom=33;angle=goalAngle=0;camera()}else if(practice)buildRange();else if(!ambush){
for(let a of [[-10,7,5,.47],[-6,8,.5,3],[-13,1.6,4,.6],[-5.4,1.9,4.4,.48],[4,3,.52,4],[8,-3,5,.5],[-8,-9,4,.5],[2.05,-9.3,4,.6],[12,-8,.5,4],[10,-16,4,.5]])roadside(...a);
function house(x,z,w,d,name,trim){
 const front=d/2;townHouse(x,z,w,d,name,trim);
 if(creek){
  if(name==='LONE STAR GAS'){
   lots.push({x:-12.8,z:z+front,lane:forecourt.z1-2.4,half:10});paintForecourt();tex.needsUpdate=true;return
  }
  const lane=z+front+2.65,pad=Math.max(4,w/2+.6);
  const side=Math.sign(x),reach=Math.abs(x),depth=lane-z-front+2;
  lots.push({x,z:z+front,lane,half:pad+.8});
  dc.save();dc.scale(2048/creekLand.wide,2048/creekLand.deep);dc.translate(creekLand.wide/2-creekLand.x,creekLand.deep/2-creekLand.z+lane);dc.scale(side,1);
  // Clip the gravel and tire wear to one continuous apron and driveway.
  dc.beginPath();dc.moveTo(3.08,-1.98);
  dc.quadraticCurveTo(3.4,-1.53,4,-1.53);
  dc.arcTo(reach-pad,-1.53,reach-pad,2-depth,.74);
  dc.arcTo(reach-pad,2-depth,reach,2-depth,.6);
  dc.arcTo(reach+pad,2-depth,reach+pad,2,.65);
  dc.arcTo(reach+pad,2,reach,2,.82);
  dc.lineTo(reach-pad+1,2);dc.bezierCurveTo(reach-pad,2,reach-pad,1.53,reach-pad-1,1.53);
  dc.lineTo(4,1.53);dc.quadraticCurveTo(3.4,1.53,3.08,1.98);
  dc.closePath();dc.clip();dc.fillStyle='#937052';dc.fill();
  let grain=173+Math.abs(z);
  const roll=()=>((grain=grain*16807%2147483647)/2147483647);
  for(let i=0;i<2100;i++){
   dc.fillStyle=i%2?'#ffdcad30':'#522d2129';
   dc.fillRect(3+roll()*(reach+pad-3),2-depth*roll(),.19*roll(),.13*roll())
  }
  for(const s of [-1,1]){
   dc.fillStyle='#52321626';dc.fillRect(3,s*.72-.12,reach-4,.24);
   dc.fillStyle='#eed4a996';dc.fillRect(reach+s*1.45,2-depth+.26,.084,1.65)
  }
  dc.restore();tex.needsUpdate=true
 }
}
house(-14.4,-10.7,8,6.6,'LONE STAR GAS',teal);house(18.4,-20.4,12,8,'AUTO PARTS',0x954530);house(20,4.5,10,8,'DINER',0x466478);
awning.push(...gasForecourt(g=>gasPump(g)));
for(const m of awning){m.material=m.material.clone();m.material.transparent=true}
const mill=new T.Group();scene.add(mill);mill.position.set(-15,0,6);mill.scale.setScalar(1.31);
rotor=millWheel(mill);
blocks.push({x:-15,z:6,w:2,d:2,h:4.5,open:true});
if(creek){
 house(-12.2,-30.2,9,5.4,'FEED & SEED',0x536438);house(17.5,-62.75,9,6.5,'RADIO KCTX',0x424d67);
 // Stagger the barricades so the road has short crossings and the wash
 // has exits onto the side of each position. Tall screens stop sight.
 roadside(-9.89,-11.6,.9,3.45,1.86,'ice');
 for(const [x,z,w,d,type] of [
  [-1,-3,3.6,.55,'sedan'],[5.65,-10.4,.55,4.7,'suv'],[-4,-17.25,5,.55,'wreck'],
  [-3,-37.25,5.4,.55,'wreck'],[4.85,-45,.55,4.8,'suv'],[1,-53,4,.55,'wreck'],
  // Two ways to close on the relay gunner: throw over the wreck, or flank along the sedan.
  [9,-52.2,5,.55,'wreck'],[14.4,-57.6,3.6,.55,'sedan']
 ])roadside(x,z,w,d,1.86,type);
 for(const a of [
  [-7,-14,5,.55],[2,-15,4,.5],[-4,-21.2,4,.55],[5,-20,4,.5],
  [-10,-21,.55,4],[1,-29,4,.55],[-9,-34,4,.5],[6,-34,5,.5],
  [3,-40,4,.6],[8,-41,.55,4],[-10,-46,5,.55],[2,-49,4,.6],
  [13,-51,4,.6],[2,-57,4,.55],[11,-64,4,.55],[-7,-56,5,.6]
 ])roadside(...a);
 cargoTruck();
 blocks.push({x:9,z:-62,w:1.5,d:1.5,h:5});
 prop(9,-61.25,.63,1.5,.52,1.26,teal);
 prop(9,-60.98,.81,1.19,.06,.57,iron);
 for(let j=0;j<4;j++)prop(8.63+.24*j,-60.93,.81,.12,.055,.16,ivory);
}
const mast=creek?-62:-14;
const beacon=radioMast(site(9,mast));
if(creek){relayLamp=beacon.material=new T.MeshBasicMaterial({color:0xff4122});beacon.castShadow=false}

}else buildRidge();
// Authored encounter layout, independent of scenery and combat randomness.
const starts=[
 // The Commander's scout walks in from the south. The squad waits behind its Humvee.
 creek?[2.2,42.5]:[-15,17],
 ...(creek?[[-8.35,17.75,0,1],[-7.5,19.2,0,1],[-6.6,17.7,0,1]]:[[-10,4,0,1],[-8.5,3.6,0,1],[-7,4,0,1]]),
 [5.2,-5,1],[6.8,-5.2,1],
 [-4,-23,1],[-2.4,-23,1],[8,-28,1],
 [-3.7,-41.8,1],[-2.1,-41.9,1],[15,-43,1],[-9,-64,1],[9,-59.5,1,0,'gunner'],
 creek?[-8.6,18.8,0,1,'medic']:[-11.4,3.55,0,1,'medic'],
 // Dug-in groups behind sandbags. Rifle fire mostly hits the bags, so they reward grenades.
 [-5.3,-22.9,1],
 [2,-41.4,1],[3.3,-41.5,1],
 [2.2,-58.4,1]
];
function deploy(scene,clips){
 dressPeople();
 if(practice)return deployRange(scene,clips);
 if(operation){
  operation.deploy();focus.copy(ridge.hero.p);zoom=22;angle=goalAngle=0;camera();syncEnemyVisibility();return
 }
 roamingPair();
 if(ambush){ridgeDeploy(scene,clips);if(layout)deployLayout();syncEnemyVisibility();return}
 if(layout?.map==='blank'){deployLayout();if(tankTest)conceptTanks.deploy();return}
 for(const [x,z,enemy,lost,role] of starts){
  if(layout&&enemy){layout.defaults.push({type:role||'rifle',x,z,turn:0,enemy:true,guard:z<=-20,bags:role==='gunner'});continue}
  // Easy leaves out the third man at the first sandbags and the one east of the radio.
  if(creek&&!difficulty&&(x===-5.3||x===15))continue;
  const u=spawn(scene,clips,x,z,!!enemy,!!lost,false,role||'rifle');
  u.max=u.hp;if(role)kit(u,role);
  if(role==='gunner'){
   u.hp=u.max=140;u.root.rotation.y=-.59;emplace(u,0,true)
  }
  // The guards stay at their posts instead of joining the previous fight.
  if(creek&&enemy&&z<=-20)u.post=true
 }
 if(creek){
  if(!layout){
   grenadeDen();
   const guard=(x,z)=>units.find(u=>u.enemy&&D(u.p,V(x,z))<.1),look=(u,p)=>u.root.rotation.y=Math.atan2(p.x-u.p.x,p.z-u.p.z)-.59;
   // Three posts are not paying attention: a pair lost in a road map behind the
   // sedan, a lone smoker watching the wrong way and a pair round a radio.
   for(const [kind,x,z,...posts] of [['map',6,-5.9,[5.2,-5],[6.8,-5.2]],['radio',-2.9,-42.7,[-3.7,-41.8],[-2.1,-41.9]]]){
    const desk=idleCrate(x,z,kind),pair=posts.map(p=>guard(...p));
    distract(kind,...pair);for(const u of pair){u.absorbed.desk=desk;look(u,desk)}
   }
   const smoker=guard(8,-28);distract('smoke',smoker);look(smoker,V(11,-40))
  }
  if(!layout){
   // The easier levels bring more of the squad.
   for(const [x,z,role] of [[-6.45,18.9,'rifle'],[-7.5,17.15,'medic'],[-9.3,17.1,'rifle']].slice(0,3-difficulty)){const u=spawn(scene,clips,x,z,false,true,false,role);u.max=u.hp;if(role==='medic')kit(u,role)}
   stashSupplies()
  }
  if(onHard()){
   for(let z=-2,n=0;n<difficulty-1&&z>-20;z-=1.4){if(hit(creekCenter(z),z,.5))continue;n++;const u=spawn(scene,clips,creekCenter(z),z,true);u.max=u.hp;patrolUnit(u,[[creekCenter(9),9+z/2],[creekCenter(-22),-22+z/2]])}
  }
  briefingHuddle();focus.copy(units[0].p);
  speak(units[0],'The line is cut all the way in. The squad should be parked just short of town.',7)
 }
 if(layout)deployLayout();
 contactSeparatedUnits();syncEnemyVisibility()
}
// Debug visibility affects rendering and the minimap only. AI still uses canSee.
function syncEnemyVisibility(){
 if(practice)return;
 const friends=team();
 syncScenerySight(friends,1);
 for(const u of units)if(u.lost)u.root.visible=clearFog;else if(alive(u)&&!u.actor){
  u.root.visible=!u.enemy||shows(friends,u)
 }
}
function contactSeparatedUnits(){
 if(operation||!autoContact||practice||battle||ambush&&!phase)return;
 // Leave the current selection alone so distant squads don't all move at once.
 if(ambush){
  for(const g of ridge.groups){
   g.found=true;
   for(const u of g.members)u.lost=false
  }
  ridge.sentry.lost=false;ridge.radio=true
 }else{
  for(const u of units)if(!u.enemy)u.lost=false;
  phase=Math.max(phase,1);flag.visible=true;flag.position.copy(checkpoints[phase]);flag.position.y=.04
 }
 syncEnemyVisibility();
 if(ready)refresh()
}
if(!operation&&!ambush&&!practice&&layout?.map!=="blank"){
for(let i=0;i<(creek?96:46);i++){
 let x=creek?rand()*62-35:rand()*47-24,z=rand()*(creek?93:47)-(creek?71:24);if(Math.abs(x)<5||creek&&Math.abs(Math.abs(x-creekCenter(z))-creekBed(z)-1.1)<1.5||creek&&(onLot(x,z)||Math.hypot(x+6,z+25)<4||Math.hypot(x-9,z+60)<4)||blocks.some(b=>D({x,z},b)<4)||starts.some(([px,pz])=>Math.hypot(x-px,z-pz)<2.4))continue
 let s=.5+rand()*.72;const stone=prop(x,z,.33*s+heightAt(x,z),1.4*s,s,.89*s,0xb17a54,rock);stone.rotation.y=rand()*5;
 blocks.push(destructible({x,z,w:1.1*s,d:.89*s,h:.83*s},"stone",[stone]))
}
if(creek){
 southRoad();creekWild();relayBox();const kept=seed,wash=[];for(let z=-190;z<150;z+=.6)wash.push([creekCenter(z),z]);
 horizon.middle=creekLand.z;horizon.across=creekLand.x;
 layHorizon('desert',[{...routeLine([[0,150],[0,creekArea[3]],[0,-70],[0,-130],[8,-160],[14,-190]],6.2,'county',false)},{...routeLine(wash,4,'wash',false)}],{limitX:38.6,limitZ:creekLand.deep/2-1.4});
 const lanes=[routeLine([[0,90],[0,creekArea[3]],[0,-70],[0,-96]],6.2,'county'),{...routeLine(wash.filter(p=>p[1]>-90&&p[1]<64),8.6,'wash',false)}];closeRoads(lanes);creekEdges();
 seed=kept
}
// Batch desert grasses and scattered debris.
let dummy=new T.Object3D();
// These stones are a hand wide. The full cut stone would spend 80 faces on each.
const pebble=new T.IcosahedronGeometry(.5,0);
for(let k=0;k<3;k++){
 let batch=new T.InstancedMesh(k==2?pebble:leaf,new T.MeshStandardMaterial({color:new T.Color([0xb67d29,0xedbc56,0x966340][k]).convertSRGBToLinear()}),2400);
 for(let i=0;i<2400;i++){let x=creek?rand()*68-39:rand()*51-25,z=rand()*(creek?154:51)-(creek?88:25);if(creek&&Math.abs(x-creekCenter(z))<3.4)x+=7;if(Math.abs(x)<4)x+=x<0?-5:5;
 if(onLot(x,z))x+=creek?200:Math.sign(x)*24;
 let s=rand()*.3+.07;dummy.position.set(x,heightAt(x,z),z);dummy.scale.set(.11,k==2?.15:s*1.55,.13);dummy.rotation.set(rand()-.5,rand()*6,rand()-.5);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix)}
 batch.name=k<2?'Grass':'Pebbles';
 for(const m of plotBatch(batch,24))if(k===2)for(let i=0;i<m.count;i++)looseStones.push({m,i})
}
// Prickly pears and worn markings break up the roadside.
// Dry Creekbed keeps its road verges cleared, as a county crew would.
for(let [x,z] of [[-10.8,10],[-18.8,7.4],[-6,12],[-4,6],[-3,9],[5,8],[3,4],[-16,3],[13.7,-8.2],[11,-17],[3,-6],[13.4,1]]){
 if(creek&&Math.abs(x)<8.4)x=Math.sign(x)*(8.4+Math.abs(z)%1.7);
 if(onLot(x,z)||creek&&blocks.some(b=>Math.abs(b.x-x)<b.w/2+.8&&Math.abs(b.z-z)<b.d/2+.8))continue;
 const b=plantAt('pear',x,z,.98,.4*Math.sin(x+z));
 b.w=1.24;b.d=.6;b.h=.9;
 }
const dashes=new T.Group();scene.add(dashes);
for(let j=creek?-127:-22;j<(creek?93:23);j+=3.5)prop(.03,j,.006,.1,1.4,.012,0xe1bc83,box,dashes);
batchParts(dashes);

for(let i=0;i<3;i++)oilDrum(-20.6+i*.73,-9.2,i!==1);

}
if(!options.has('portrait')){
 if(practice){
  snakePen();
  if(!tutorial)hollowSaguaro(-29.6,11.64,Math.PI,1);
  if(!tutorial)hollowSaguaro(29,11.65,Math.PI,2)
 }else if(ambush){
  desertShelters();
  hollowSaguaro(11,-18,.13,2);
  hollowSaguaro(-11,-69,.12,3)
 }else if(creek){
  for(const [x,z] of [[-13,-18],[13,-28],[-14,-40],[17,-47],[-10,-63],[24,-67]])hollowSaguaro(x,z,x*.6,1+Math.abs(z)%3);
  hollowSaguaro(-18,11,2.53,1);
  hollowSaguaro(21,-9.8,-.64,3)
 }
 if(layout)loadLayoutProps();
 registerDesertObstacles();
 shelterShadows()
}
// Link collision to the same scenery owner used by explosions. An outcrop
// has several independently positioned stones with gaps between them.
function registerDesertObstacles(){
 const existing=new Set(blocks);
 for(const b of scenery){
  if(existing.has(b)||b.h<.38||!(b.kind==='stone'||b.kind==='brush'))continue;
  if(!b.stones){b.natural=true;blocks.push(b);continue}
  for(const stone of b.stones)blocks.push({...stone,owner:b,natural:true,get destroyed(){return b.destroyed}})
 }
}
{
 const owned=new Set(scenery.flatMap(b=>b.meshes));
 fusePlots(scene.children.filter(m=>m.isMesh&&(m.geometry===rock||practice&&m.geometry===box)&&!owned.has(m)))
}
// Dim scenery and persistent remains. The sight texture is shared across materials.
const visibility=tutorial?trainingFog():practice?()=>{}:installVision();
const showSilhouettes=unitSilhouettes();
const speeds=[.25,.5,1,2,3,4];
const units=[],shots=[],effects=[],keys={},ray=new T.Raycaster(),plane=new T.Plane(V(0,0,1),0);
let paused=false,ended=false,ready=false,midFrame=false,drag=null,rate=speeds.includes(+options.get("speed"))?+options.get("speed"):1,phase=battle||practice||operation?1:0,hold=0,clock=0,notice=0,grenading=false,ac;
const rally=creek?V(-7.5,18.4):V(-8.5,4),fuse=V(-6,-25),radio=V(9,-59.5),checkpoints=[rally,fuse,radio];
function ring(radius,c){
 let obj=new T.Mesh(new T.RingGeometry(radius-(radius>1?.14:.067),radius,48),new T.MeshBasicMaterial({color:c,side:T.DoubleSide}));
 obj.rotation.x=-Math.PI/2;scene.add(obj);return obj
}
const flag=ring(2.6,0xff9900);flag.visible=false;
function at(p,dy=0){let v=p.clone();v.y+=dy;v.project(cam);if(v.z>1&&cam.isPerspectiveCamera)return [-9999,-9999];return [(v.x+1)*width/2,(1-v.y)*height/2]}
const lowWalls=blocks.filter(b=>(b.kind==='wall'||b.kind==='sand')&&b.h<=1.25);
function cellGrid(list){
 const cells=new Map();
 for(const b of list)for(let x=Math.floor((b.x-b.w/2-2)/5);x<=Math.floor((b.x+b.w/2+2)/5);x++)for(let z=Math.floor((b.z-b.d/2-2)/5);z<=Math.floor((b.z+b.d/2+2)/5);z++){
 const k=x*100+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(b)
 }
 return cells
}
const cells=cellGrid(blocks);
// Tanks drive over sandbags and fences (crushAhead in behemoth.js), so those never block a hull.
const crushable=b=>!!b.crush||b.kind==='sand'&&!layout?.editing,tankSized=r=>r>tk(1.1)&&r<tk(1.2);
// The player's tanks plan with a hull a centimetre slimmer than the enemy's. That marks a
// search as theirs, and theirs go round any run of sandbags a squadmate is using as cover.
const girth=u=>u.tank?u.enemy?tk(1.18):tk(1.17):.29,ours=r=>r===tk(1.17)||r===tk(1.14),bagRuns=new Map(),keeping=new Set();
let keptAt=-1;
function bagRun(b){
 if(bagRuns.has(b))return bagRuns.get(b);
 const run=[b],bags=lowWalls.concat(b.row||[]).filter(o=>o.kind==='sand');
 for(const a of run)for(const o of bags)if(!run.includes(o)&&(a.row?.includes(o)||Math.abs(a.x-o.x)<(a.w+o.w)/2+.4&&Math.abs(a.z-o.z)<(a.d+o.d)/2+.4))run.push(o);
 for(const a of run)bagRuns.set(a,run);return run
}
// A wall, fence or sandbags the player has built (b.owned) also stop the player's own tanks.
function kept(b){
 if(b.owned)return true;
 if(keptAt!==clock){
  keptAt=clock;keeping.clear();
  for(const u of units)if(!u.enemy&&!u.tank&&u.slot?.b.kind==='sand'&&alive(u))for(const o of bagRun(u.slot.b))keeping.add(o)
 }
 return keeping.has(b)
}
// A machine gunner's sandbags lie at any angle, so they are not on the grid. They stop whoever the ones
// on the maps stop: soldiers, who vault them, and the player's tanks while a squadmate is using them.
function bagBlock(a,b,r){
 const mine=ours(r);if(!mine&&!(r>.2&&r<.5))return;
 const far=r+.6,x0=Math.min(a.x,b.x)-far,x1=Math.max(a.x,b.x)+far,z0=Math.min(a.z,b.z)-far,z1=Math.max(a.z,b.z)+far;
 return ridge.works.find(w=>{
  if(w.x<x0||w.x>x1||w.z<z0||w.z>z1||w.destroyed||mine&&!kept(w))return false;
  const along=(x,z,v)=>x*v.x+z*v.z,X=along(a.x-w.x,a.z-w.z,w.side),Z=along(a.x-w.x,a.z-w.z,w.front),dx=along(b.x-a.x,b.z-a.z,w.side),dz=along(b.x-a.x,b.z-a.z,w.front),W=w.w/2+r,H=w.d/2+r;
  // Somebody already too close may still step away.
  if(Math.abs(X)<W&&Math.abs(Z)<H)return !(dx||dz)||(Math.abs(X)-W>=Math.abs(Z)-H?dx*X<0:dz*Z<0);
  return Math.abs(X+dx/2)<W+Math.abs(dx)/2&&Math.abs(Z+dz/2)<H+Math.abs(dz)/2&&Math.abs(dx*Z-dz*X)<Math.abs(dx)*H+Math.abs(dz)*W
 })
}
function hit(x,z,r=.28){const over=tankSized(r),mine=ours(r);const p={x,z};return bagBlock(p,p,r)||(storey||cells).get(Math.floor(x/5)*100+Math.floor(z/5))?.find(b=>!b.destroyed&&!walksThrough(b,r)&&!(over&&crushable(b)&&!(mine&&kept(b)))&&Math.abs(b.x-x)<b.w/2+r&&Math.abs(b.z-z)<b.d/2+r)}
// What is drawn of a tree or cactus is much slimmer than its footprint, and a tank on legs (open) hides nobody.
const seenPast=(o,x,z)=>o.open||(o.tree||o.kind==='brush')&&Math.hypot((x-o.x)/o.w,(z-o.z)/o.d)>.24;
// `tall` asks for a line of sight. A number there is the height that hides someone, and looks past slim things.
function clear(a,b,r=.28,tall=false){
 if((ambush||operation?.hills)&&tall&&!mountainSight(a,b))return false;
 if(tall&&houses.length){
  const up=storeyOf(a);if(up!==storeyOf(b))return false;
  if(up&&storey!==up.cells)return inStorey(up,()=>clear(a,b,r,tall))
 }
 const high=tall&&towers.length&&Math.max(lift(a),lift(b))>1;
 // Test the whole swept segment against each nearby footprint. Point
 // samples could miss corners and keep replanning the same blocked turn.
 if(!tall){
  const dx=b.x-a.x,dz=b.z-a.z,ax=Math.abs(dx),az=Math.abs(dz);
  const n=Math.max(1,Math.ceil(Math.max(ax,az)));
  let last;const heavy=tankSized(r),mine=ours(r);
  for(let i=0;i<n;i++){
   const k=(i+.5)/n,x=a.x+dx*k,z=a.z+dz*k;
   const near=(storey||cells).get(Math.floor(x/5)*100+Math.floor(z/5));
   if(!near||near===last)continue;
   last=near;
   for(const o of near){
    if(o.destroyed||walksThrough(o,r)||heavy&&crushable(o)&&!(mine&&kept(o)))continue;
    const w=o.w/2+r,h=o.d/2+r,ox=o.x-a.x,oz=o.z-a.z;
    if(Math.abs(ox-dx/2)>=w+ax/2||Math.abs(oz-dz/2)>=h+az/2)continue;
    // Crowd separation can leave a unit just inside the planning margin.
    if(Math.abs(ox)<w&&Math.abs(oz)<h&&
     (Math.abs(ox)-w>=Math.abs(oz)-h?dx*ox<=0:dz*oz<=0))continue;
    if(Math.abs(dx*oz-dz*ox)<ax*h+az*w)return false
   }
  }
  if(bagBlock(a,b,r))return false;
  if(!ambush&&!harbor)return true;
  // Sandbags in use were judged above, where a hull beside them may still pull away.
  if(mine)r=tk(1.18)
 }
 let n=Math.ceil(D(a,b)*6)
 for(let i=1;i<=n;i++){let k=i/n,x=a.x+(b.x-a.x)*k,z=a.z+(b.z-a.z)*k;if((ambush||harbor)&&!tall&&!insideMap(x,z,r))return false;let o=hit(x,z,r);if(o&&(!tall||o.h>(tall===true?1.25:tall)&&!o.wire&&!(tall!==true&&seenPast(o,x,z)))&&!(high&&o.h+heightAt(o.x,o.z)<(a.y||0)+1.4+((b.y||0)-(a.y||0))*k))return false}return true
}
// Half-meter grid, octile neighborhood, line-of-sight shortcut after search.
// Use the search grid only to find gaps. Keep the actual destination and
// round each bend only when the swept path clears terrain and cover.
function roundRoute(start,path,r){
 const out=[];
 for(let i=0;i<path.length-1;i++){
  const a=path[i-1]||start,b=path[i],c=path[i+1],ab=D(a,b),bc=D(b,c);
  let curve;
  for(let d=Math.min(1.35,.45*ab,.45*bc);d>.13;d*=.5){
   const p=b.clone().lerp(a,d/ab),q=b.clone().lerp(c,d/bc);
   const pts=[p];
   for(let j=1;j<=5;j++){
    const t=j/5;
    const v=p.clone().lerp(b,t).lerp(b.clone().lerp(q,t),t);
    v.y=heightAt(v.x,v.z);pts.push(v)
   }
   if(pts.every((v,j)=>!j||clear(pts[j-1],v,r))){curve=pts;break}
  }
  out.push(...(curve||[b]))
 }
 if(path.length)out.push(path.at(-1));
 return out
}
const tankTopSpeed=4.5;
// Crawling costs most of a Scout's speed.
const crawlSpeed=1.25;
function infantrySpeed(u){return strolling(u)?strollSpeed:u.flat?T.MathUtils.lerp(4.4,crawlSpeed,smooth(u.flat*1.6)):u.role==='gunner'?2.84:u.role==='scout'?4.4:3.55}
// Look ahead for facing. Spend one continuous distance budget across
// waypoints, even when a single frame crosses several short segments.
function resolveCrowd(u,dt){
 const point=u.path[0];
 if(!point){u.progress=null;return}
 const d=D(u.p,point),s=u.progress;
 if(!s||D(point,s.goal)>.1||d<s.best-.07){
  u.progress={goal:point,best:d,delay:0};return
 }
 if((s.delay+=dt)<.55)return;
 s.delay=0;
 const nearby=units.filter(v=>v!==u&&!v.tower&&alive(v)&&D(u.p,v.p)<(v.tank?tkSide(2.35):1.15));
 if(!nearby.length)return;
 if(!point.crossing&&u.path.length>1&&clear(u.p,u.path[1])){u.path.shift();return}
 if(!point.crossing&&u.path.length===1&&d<1.85&&!u.slot){
  // A squadmate has taken the destination. Settle in the nearest free gap.
  u.path.length=0;u.pace=0;return
 }
 const side=point.clone().sub(u.p);side.set(side.z,0,-side.x).normalize();
 for(const length of [.95,1.9,2.65])for(const sign of [1,-1]){
  const q=u.p.clone().addScaledVector(side,sign*length);
  if(clear(u.p,q)&&clear(q,point)&&nearby.every(v=>D(q,v.p)>(v.tank?tkSide(1.7):.77))){
   if(point.march)q.march=point.march;u.path.unshift(q);return
  }
 }
}
function moveUnit(u,aim,dt){
  const escort=u.slot?.escort&&u.slot.b.tank;
  const before=u.p.clone();
  if(u.tank)crushAhead(u,dt);
  // Somebody may have taken cover in the way since this drive was planned.
  if(u.tank&&!u.enemy&&u.path.length&&!(clock<u.bagCheck)){
   u.bagCheck=clock+.25;
   if([...keeping].some(b=>D(b,u.p)<9)&&!clear(u.p,u.path[0],tk(1.17))&&clear(u.p,u.path[0],tk(1.18)))u.path=route(u.p,u.path.at(-1),tk(1.17))
  }
  const travel=advance(u,aim,dt);
  if(escort){
   const gap=u.p.clone().sub(escort.p);gap.y=0;
   if(gap.length()<tkEnd(2.53)&&gap.lengthSq()){
    const safe=escort.p.clone().add(gap.setLength(tkEnd(2.53)));
    if(clear(u.p,safe))u.p.copy(safe)
   }
  }
  // Nobody stands inside a hull, live or burnt out.
  for(let a of units)if(!a.tower&&!(a.kind?.fly&&alive(a))&&!u.watch&&(!u.tank||a.tank)&&a!==u&&(alive(a)||a.tank&&!u.tank&&!a.lost)&&D(u.p,a.p)<(a.tank||u.tank?tkSide(1.64):.78)){
   // An enemy tank on the move does not shove a man aside. It rolls over him.
   if(a.tank&&a.enemy!==u.enemy&&a.pace>1.2&&alive(a))continue;
   const gap=(a.tank||u.tank?tkSide(1.64):.78)-D(u.p,a.p);
   const away=u.p.clone().sub(a.p);away.y=0;
   if(!away.lengthSq())away.set(Math.sin(u.seed||1),0,Math.cos(u.seed||1));
   const p=u.p.clone().addScaledVector(away.normalize(),dt*Math.min(u.tank||a.tank||u.kneel<.5?1.5:.5,gap*6));
   const r=u.tank?girth(u):.28;
   if(!hit(p.x,p.z,r)&&(!(ambush||harbor)||insideMap(p.x,p.z,r)))u.p.copy(p)
  }
  if(!u.tank&&!escort&&!u.climb&&!u.watch)stepClear(u,dt);
  const stride=travel?D(before,u.p):0;
  if(!u.tank&&!escort&&!u.climb&&!u.yielding)resolveCrowd(u,dt);
  u.step=(u.step+stride/(escort||kids?u.stride=escort?1.56:1.88:strideLength(u,stride/dt)))%1;
  // Someone nudged aside on their feet takes real steps, backward if need be.
  if(!travel&&!u.tank&&!kids){
   const x=u.p.x-before.x,z=u.p.z-before.z,push=Math.hypot(x,z);
   if(push>dt*.3&&u.kneel<.5&&!u.flat){
    const ahead=x*Math.sin(u.root.rotation.y)+z*Math.cos(u.root.rotation.y)>-push*.3?1:-1;
    u.step=(u.step+ahead*push/strideLength(u,push/dt)+1)%1;u.nudged=clock+.12
   }
  }
  u.p.y=heightAt(u.p.x,u.p.z);
  u.moving=stride>.0001;
  return travel
}
function advance(u,aim,dt,path=u.yielding?.path||u.path){
 if(!path.length){face(u,u.tank?u.hullAim??u.root.rotation.y:aim,dt);u.pace=0;return 0}
 let look=u.tank?1.4:.64,prev=u.p,goal=path.at(-1);
 for(const p of path){
  const d=D(prev,p);
  if(d>=look){goal=prev.clone().lerp(p,look/d);break}
  look-=d;prev=p
 }
 const yaw=Math.atan2(goal.x-u.p.x,goal.z-u.p.z);
 if(u.kind?.steer){const swung=u.kind.steer(u,path,yaw,dt);if(swung!=null)return swung;if(!path.length)return 0}
 const error=Math.abs(face(u,yaw,dt));
 let top=u.tank?u.kind?.speed||tankTopSpeed:infantrySpeed(u);
 const march=path[0].march;
 if(march?.squad){if(march.squad.together)top=squadPace(u,march,top)}
 else if(march&&rearRank(u)){
  // Let the riflemen pass on a reversal. Keep making progress on detours.
  let lead=Infinity;
  for(const v of march.line)if(alive(v)&&v.path[0]?.march===march&&D(u.p,v.p)<8)
   lead=Math.min(lead,v.p.dot(march.dir)-u.p.dot(march.dir));
  if(Number.isFinite(lead)&&goal.clone().sub(u.p).dot(march.dir)>.01)top*=clamp((lead+.15)/march.gap,.15,1)
 }
 if(u.protectSpeed)top=Math.min(top,u.protectSpeed);
 if(u.strain)top*=u.strain;
 // A hull only rolls the way it points. It swings round first, then drives.
 const turn=u.tank?clamp((.55-error)/.35,0,1):clamp(1.35-error,0,1);
 let stop=top;
 if(u.tank){
  let length=0,last=u.p;
  // Count short waypoints through the entire braking distance.
  const braking=2.7,brakingDistance=top*top/(2*braking);
  for(const p of path){length+=D(last,p);last=p;if(length>=brakingDistance)break}
  stop=Math.sqrt(2*braking*length)
 }else if(path.length===1&&!path[0].crossing){
  const remaining=D(u.p,path[0]);
  if(remaining<.0001){path.shift();u.pace=0;return 0}
  stop=Math.sqrt(36*remaining)
 }
 const speed=Math.min(top*turn,stop);
 u.pace=(u.pace||0)+clamp(speed-(u.pace||0),-dt*(u.tank?turn<.5||u.strain<1?9:3:24),dt*(u.tank?u.kind?.speed*.55||tankTopSpeed/4:16));
 if(u.protectSpeed)u.pace=Math.min(u.pace,top);
 let budget=u.pace*dt,moved=0;
 while(path.length&&budget>0){
  const p=path[0],d=D(u.p,p);
  const fraction=d?Math.min(1,budget/d):1;
  const block=hit(u.p.x+(p.x-u.p.x)*fraction,u.p.z+(p.z-u.p.z)*fraction,u.tank?u.enemy?tk(1.15):tk(1.14):.27);
  if(block&&!hit(u.p.x,u.p.z,u.tank?u.enemy?tk(1.15):tk(1.14):.27)){
   const end=path.at(-1);
   path.splice(0,path.length,...route(u.p,end,girth(u)));
   break
  }
  if(d>budget){u.p.lerp(p,budget/d);moved+=budget;break}
  moved+=d;budget-=d;u.p.copy(p);path.shift();
  if(p.crossing&&!p.crossing.wall.destroyed&&path[0]===p.crossing.end){u.climb={...p.crossing,t:0};break}
 }
 return moved
}
// Only cross the short dimension of a low obstacle, and only with
// clear approaches and a clear landing. Leave ordinary routing intact.
function crossingRoute(a,b,r){
 const spans=[];
 const ray=b.clone().sub(a);ray.y=0;
 for(const wall of [...lowWalls,...rails,...ridge.works]){
  if(wall.destroyed||wall.h>1.25||!(wall.kind==='wall'||wall.kind==='sand'||wall.rail||wall.sand))continue;
  const alongX=wall.w>wall.d;
  const normal=wall.front||(alongX?V(0,1):V(1,0)),side=wall.side||V(normal.z,-normal.x);
  const half=(wall.sand?wall.d:Math.min(wall.w,wall.d))/2;
  const mid=V(wall.x,wall.z),dist=mid.clone().sub(a).dot(normal),reach=ray.dot(normal);
  if(Math.abs(reach)<.001||dist/reach<=0||dist/reach>=1)continue;
  const center=a.clone().lerp(b,dist/reach);
  if(Math.abs(center.clone().sub(mid).dot(side))>Math.max(wall.w,wall.d)/2)continue;
  const dir=normal.clone().multiplyScalar(Math.sign(reach));
  const gap=half+.52;
  if(Math.min(Math.abs(dist),Math.abs(reach-dist))<half+.28)continue;
  const start=center.clone().addScaledVector(dir,-Math.min(gap,Math.abs(dist)));
  const end=center.clone().addScaledVector(dir,Math.min(gap,Math.abs(reach-dist)));
  start.y=heightAt(start.x,start.z);end.y=heightAt(end.x,end.z);
  if(Math.abs(start.y-end.y)>.35||hit(end.x,end.z,r)||hit(start.x,start.z,r))continue;
  if((ambush||harbor)&&(!insideMap(start.x,start.z,r)||!insideMap(end.x,end.z,r)))continue;
  spans.push({wall,start,end,dir,k:dist/reach})
 }
 if(!spans.length)return;
 const points=[];let prev=a;
 for(const span of spans.sort((x,y)=>x.k-y.k)){
  if(!clear(prev,span.start,r))return;
  span.start.crossing={...span,start:span.start.clone()};
  points.push(span.start,span.end);
  prev=span.end
 }
 if(clear(prev,b,r))return [...points,b]
}
// Places where a trooper can vault each low wall or fence, about a metre
// apart. Used only when no walking route exists, such as out of a pen.
function vaultPoints(r){
 const list=[];
 for(const wall of [...lowWalls,...rails]){
  if(wall.destroyed||wall.h>1.25||wall.front||!(wall.kind==='wall'||wall.kind==='sand'||wall.rail||wall.sand))continue;
  const alongX=wall.w>wall.d,long=alongX?wall.w:wall.d,gap=(alongX?wall.d:wall.w)/2+.52;
  const n=Math.max(1,Math.floor(long));
  for(let i=0;i<n;i++){
   const t=(i+.5)/n*long-long/2;
   const a=groundV(wall.x+(alongX?t:-gap),wall.z+(alongX?-gap:t));
   const b=groundV(wall.x+(alongX?t:gap),wall.z+(alongX?gap:t));
   if(Math.abs(a.y-b.y)>.35||[a,b].some(p=>Math.max(Math.abs(p.x),-p.z)>fieldLimit||p.z>fieldSouth||hit(p.x,p.z,r)))continue;
   list.push({wall,start:a,end:b},{wall,start:b,end:a})
  }
 }
 return list
}
function climbStep(u,dt){
 const c=u.climb,yaw=Math.atan2(c.dir.x,c.dir.z);
 const error=face(u,yaw,dt);
 if(Math.abs(error)<.32||c.t>0)c.t=Math.min(1,c.t+dt/(c.wall.h<.65?.68:1.03));
 const k=c.t;
 u.p.lerpVectors(c.start,c.end,smooth(k));
 u.moving=true;u.exposed=null;u.sheltered=false;u.aware=null;u.lean=0;
 pose(u,null,true,dt);
 if(k===1){
  if(u.path[0]===c.end)u.path.shift();
  u.climb=null;u.pace=.8
 }
}
function climbPose(u,remember){
 const {t,wall,dir,start,end}=u.climb;
 const high=wall.h>.65;
 const phase=(a,b)=>smooth((t-a)/(b-a));
 const weight=phase(0,.17)*(1-phase(.81,1));
 const lift=phase(.12,.48)*(1-phase(.57,.91));
 const axis=Y.clone().cross(dir);
 const bend=(bone,angle)=>swivel(remember(bone),new T.Quaternion().setFromAxisAngle(axis,angle));
 for(const [bone,q] of u.neutral)remember(bone).quaternion.slerp(q,weight);
 u.bones.pelvis.position.y+=(u.hipY-u.bones.pelvis.position.y)*weight;
 u.model.position.y=lift*(wall.h*(high?.78:.49))-.08*Math.sin(Math.PI*phase(.77,1));
 const brace=phase(0,.22)*(1-phase(.45,.83));
 bend(u.spine,(high?.64:.31)*brace);bend(u.bones.neck,-.29*brace);
 for(const side of ['L','R']){
  const lead=side==='L',p=lead?t:1-t;
  const tuck=phase(.02,.2)*(1-phase(.8,.98))*(1-smooth((p-.44)/.32));
  const knee=(high?1.47:1.18)*tuck;
  const thigh=lead?-knee:-.52*knee;
  bend(u.bones['thigh.'+side],thigh);
  bend(u.bones['shin.'+side],knee*1.45);
  bend(u.bones['foot.'+side],-thigh-knee*1.45)
 }
 if(high){
  const palm=start.clone().lerp(end,.44).addScaledVector(axis,.28);
  palm.y+=wall.h+.055;
  reachLeft(u,remember,palm,phase(.04,.22)*(1-phase(.35,.6)))
 }
}
// Only expand the first ring when narrow cover cuts off all adjacent grid nodes.
function escapeGrid(a,scale,valid,r){
 const exits=[];
 for(let ring=2;ring<=4&&!exits.length;ring++){
  for(let i=-ring;i<=ring;i++)for(let j=-ring;j<=ring;j++){
   if(Math.max(Math.abs(i),Math.abs(j))!==ring)continue;
   const q=groundV((Math.round(a.x*scale)+i)/scale,(Math.round(a.z*scale)+j)/scale);
   if(valid(q))exits.push(q)
  }
 }
 // A narrow passage can lie entirely between grid lines. Follow its
 // axis from the actual position until a regular neighbour is reachable.
 if(!exits.length)for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  for(let i=1;i<=12*scale;i++){
   const p=groundV(a.x+dx*i/scale,a.z+dz*i/scale);
   if(!valid(p))break;
   const q=groundV(Math.round(p.x*scale)/scale,Math.round(p.z*scale)/scale);
   if(valid(q)){exits.push(q);break}
   if(!hit(q.x,q.z,r)&&clear(p,q,r)){
    const next=p.clone().add(V(dx/scale,dz/scale));
    if(valid(next))exits.push(next);
    else exits.push(p);
    break
   }
  }
 }
 return exits
}
function route(a,b,r=.29){
 if(creek){b.x=clamp(b.x,creekArea[0],creekArea[1]);b.z=clamp(b.z,creekArea[2],creekArea[3])}
 // The toy train cannot climb.
 if(ambush||harbor){
  const path=roundRoute(a,ridgeRoute(a,b,r),r);
  return r<.5&&r>.2?quickRoute(a,b,path,r):path
 }
 b.x=clamp(b.x,practice?-rangeWest:creek?creekArea[0]:-fieldLimit,practice?rangeEast:creek?creekArea[1]:fieldLimit);b.z=clamp(b.z,practice?-65:creek?-70:-fieldLimit,practice?rangeSouth:creek?creekArea[3]:fieldSouth);
 if(clear(a,b,r))return [b]
 const path=gridRoute(a,b,r);
 if(r>=.5||r<.2)return path;
 if(creek||practice||path.whole||hit(b.x,b.z,r))return quickRoute(a,b,path,r);
 // Walled in on foot. Look again with every low fence as a possible step.
 const over=gridRoute(a,b,r,vaultPoints(r));
 return over.whole?over:path
}
// Metres of walking that take as long as climbing one obstacle, including the
// turn to face it and getting back up to speed.
const climbCost=wall=>wall.h<.65?3:4.3;
// Compare walking around low cover with climbing over it, and take whichever
// gets there sooner. The walking path is tried from every few metres, so one
// climb can also cut a corner in the middle of a long trip.
function quickRoute(a,b,path,r){
 const short=path.length&&D(path.at(-1),b)>.6&&!hit(b.x,b.z,r)&&crossingRoute(a,b,r);
 if(short)return short;
 const nodes=[a],walked=[0];
 for(const p of path){
  const from=nodes.at(-1),d=D(from,p),n=Math.max(1,Math.ceil(d/3));
  for(let i=1;i<=n;i++){nodes.push(i===n?p:groundV(from.x+(p.x-from.x)*i/n,from.z+(p.z-from.z)*i/n));walked.push(walked.at(-1)+d/n)}
 }
 let best;
 const stride=Math.max(1,Math.ceil(nodes.length/36)),last=nodes.length-1;
 for(let i=0;i<last;i+=stride)for(let j=last;j>i;j-=stride){
  const spare=walked[j]-walked[i]-D(nodes[i],nodes[j]);
  if(spare<=Math.max(1,best?.saved||0))continue;
  const over=crossingRoute(nodes[i],nodes[j].clone(),r);if(!over)continue;
  const saved=spare-over.reduce((n,p)=>n+(p.crossing?climbCost(p.crossing.wall)-D(p,p.crossing.end):0),0);
  if(saved>(best?.saved||0))best={saved,i,j,over}
 }
 if(!best)return path;
 // Keep the walk up to the climb and the walk after it.
 const before=nodes.slice(1,best.i+1),after=nodes.slice(best.j+1);
 return [...before,...best.over,...after]
}
function gridRoute(a,b,r,vaults){
 const {open,push,pop}=routeHeap(),seen=new Map();
 let best={p:a,c:0,f:0};push(best);
 // A long detour between houses can explore most of a neighborhood.
 const budget=!hit(b.x,b.z,r)?(fieldLimit*4+1)*(creek?330:fieldLimit*4+1):2600;
 for(let n=0;n<budget&&open.length;){
  const cur=pop(),p=cur.p;
  if(cur.c>seen.get(cur.key))continue;
  n++;
  if(D(p,b)<D(best.p,b))best=cur;
  if(D(p,b)<.44&&clear(p,b,r)){best=cur;break}
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   if(!i&&!j)continue;
   let x=Math.round(2*p.x)+i,z=Math.round(2*p.z)+j,key=x*512+z,q=V(x/2,z/2),c=cur.c+D(p,q);
   if((practice?x<-2*rangeWest||x>2*rangeEast:creek?x<creekArea[0]*2||x>creekArea[1]*2:Math.abs(x)>fieldLimit*2)||(practice?z< -130||z>2*rangeSouth:creek?z< -140||z>creekArea[3]*2:z< -fieldLimit*2||z>fieldSouth*2)||(seen.get(key)??Infinity)<=c||!clear(p,q,r))continue;
   seen.set(key,c);push({p:q,c,key,f:c+1.14*D(q,b),prev:cur})
  }
  if(vaults)for(const v of vaults){
   if(D(p,v.start)>.8||!clear(p,v.start,r))continue;
   const c=cur.c+D(p,v.start)+climbCost(v.wall),key=Math.round(2*v.end.x)*512+Math.round(2*v.end.z)+.5;
   if((seen.get(key)??Infinity)<=c)continue;
   const start=v.start.clone(),dir=v.end.clone().sub(v.start).setY(0).normalize();
   seen.set(key,c);push({p:v.end.clone(),c,key,vault:{wall:v.wall,start,end:v.end,dir},f:c+1.14*D(v.end,b),prev:cur})
  }
  if(!cur.prev&&!open.length){
   for(const q of escapeGrid(a,2,v=>(creek?v.x>=creekArea[0]&&v.x<=creekArea[1]:v.x>=(practice?-rangeWest:-fieldLimit)&&v.x<=(practice?rangeEast:fieldLimit))&&v.z>=(practice?-65:creek?-70:-fieldLimit)&&v.z<=(practice?rangeSouth:creek?creekArea[3]:fieldSouth)&&clear(a,v,r),r)){
    const c=D(a,q),key=q.x*1024+q.z*2;seen.set(key,c);push({p:q,c,key,f:c+1.14*D(q,b),prev:cur})
   }
  }
 }
 const nodes=[];while(best.prev){nodes.unshift(best);best=best.prev}
 const whole=clear(nodes.at(-1)?.p||a,b,r);
 if(whole)nodes.push({p:b});
 // Straighten each walked stretch, keeping the exact steps over a fence.
 const path=[];let from=a,list=[];
 const walk=()=>{
  const leg=[],start=from;
  for(let i=0;i<list.length;){
   let j=list.length-1;
   while(j>i&&!clear(from,list[j],r))j--;
   from=list[j];leg.push(from);i=j+1
  }
  path.push(...roundRoute(start,leg,r));list=[]
 };
 for(const n of nodes){
  if(n.vault){
   const start=n.vault.start.clone();
   list.push(start);walk();
   start.crossing={...n.vault,end:n.p};path.push(n.p);from=n.p
  }else list.push(n.p)
 }
 walk();path.whole=whole;
 return path
}
function speak(unit,text,seconds=5){
 unit.line={text:foeText(text),until:clock+seconds}
}
// Limit chatter locally. Scripted dialogue and retreat notices have priority.
const nearbyCalls=new Map();
function callOut(u,key,text,priority){
 const last=nearbyCalls.get(key);
 if(last&&last.until>clock&&last.station===u.station&&D(u.p,last.p)<12)return false;
 if(u.line?.until>clock&&(u.line.priority??10)>=priority)return false;
 speak(u,text,2.35);u.line.priority=priority;
 nearbyCalls.set(key,{p:u.p.clone(),station:u.station,until:clock+(key==='contact'?5:2.5)});
 return true
}
function fieldCalls(u){
 if(u.tank||u.enemy||u.actor||u.fleeing||practice&&!u.station||clock<u.nextCallCheck)return;
 u.nextCallCheck=clock+.2;
 const contact=units.some(v=>v.enemy&&v.station===u.station&&alive(v)&&canSee(u,sight(v),v));
 const fresh=contact&&!(clock<u.contactUntil);
 if(contact)u.contactUntil=clock+3;
 if(u.hp<.4*(u.max||100)&&!(clock<u.docAfter)&&units.some(m=>
  m!==u&&m.role==='medic'&&!m.enemy&&m.station===u.station&&alive(m)&&canSee(m,u.p))){
  if(callOut(u,'medic',kids?'A little help, doc?':"I'm hurt, doc!",3))u.docAfter=clock+15;
 }else if(u.hitNotice>clock&&!(clock<u.hitAfter)){
  if(callOut(u,'hit',kids?"I'm soaked!":"I'm hit!",2))u.hitAfter=clock+8
 }else if(fresh)callOut(u,'contact',kids?'Blue team spotted!':'Enemy spotted!',1)
}
function dialogue(){
 const boxes=[],talking=(practice?[...units,...(tutorial?course:drills).map(d=>d.guide).filter(Boolean)]:operation?.speaker?.line?.until>clock?[...units,operation.speaker]:units).filter(u=>!u.fleeing&&u.line&&u.line.until>clock&&alive(u)&&u.root.visible);
 if(!talking.length)return; // Setting the font alone costs a slow device a quarter of a millisecond.
 ctx.save();ctx.font='bold 14px Segoe UI';ctx.textAlign='center';
 for(const u of talking){
  const [x,y]=at(u.p,(u.role==='commander'?2.34:2.02)+u.model.position.y);
  if(x<0||x>width||y<0||y>height)continue;
  // An instructor in the range talks beside his pen, clear of the men in it.
  const beside=u.role==='instructor'&&x>200,wrap=Math.min(268,beside?x-65:width-40);
  const lines=[''];
  for(const word of u.line.text.split(' ')){
   const next=(lines.at(-1)+' '+word).trim();
   if(ctx.measureText(next).width>wrap)lines.push(word);
   else lines[lines.length-1]=next
  }
  const w=Math.ceil(Math.max(...lines.map(l=>ctx.measureText(l).width)))+24,h=lines.length*19+14;
  const aside=beside&&x-w-34>=6;
  const left=aside?x-w-34:clamp(x-w/2,6,width-6-w);
  let bottom=aside?y+h/2+12:y-(u.watch||u.fleeing||practice?41:23);
  for(const b of boxes.sort((a,b)=>b.top-a.top)){
   if(left<b.right&&left+w>b.left&&bottom>b.top&&bottom-h<b.bottom)bottom=b.top-6
  }
  const top=Math.max(6,bottom-h);
  boxes.push({left,right:left+w,top,bottom:top+h});
  ctx.globalAlpha=Math.min(1,(u.line.until-clock)*4);
  ctx.fillStyle='#1b211df5';ctx.fillRect(left,top,w,h);
  const tip=clamp(x,left+11,left+w-11);
  const mid=aside&&top+h/2;
  ctx.beginPath();for(const [a,b] of aside?[[left+w,mid-7],[left+w+8,mid],[left+w,mid+7]]:[[tip-7,top+h],[tip,top+h+8],[tip+7,top+h]])ctx.lineTo(a,b);ctx.fill();
  ctx.fillStyle='#ffa641';ctx.fillRect(left,top,w,2);
  ctx.fillStyle='#fff3d3';lines.forEach((l,i)=>ctx.fillText(l,left+w/2,top+22+i*19))
 }
 ctx.restore()
}
// The story's enemy is the SSF. Kid's mode calls them the blue team.
function foeText(t){return kids?t.replace(/\b([Tt]he )?SSF\b(’s)?/g,(m,the,own)=>(the?the:'')+'blue team'+(own||'')).replace(/^b/,'B'):t}
// The same words written again would still make the browser lay the page out again.
function write(id,t){const e=$(id);t=mouseWords(t);if(e.textContent!==t)e.textContent=t}
function say(t){t=foeText(t);if(kids)t=t.replace('a rifleman','a friend');$('hint').textContent=t;notice=clock+4}
// Cache one sound per weapon. A short transient, pitched body and filtered
// noise tail are mixed once, then played with slight pitch variation.
// Keep the light count constant so volleys never change the shader variant.
const flashes=Array.from({length:2},()=>{
 const light=new T.PointLight(0xffffff,0,3);scene.add(light);
 return {light,until:0}
});
function illuminate(p,color,intensity,radius,duration){
 const f=flashes.reduce((a,b)=>a.until<b.until?a:b);
 if(f.until>clock&&f.light.intensity>intensity)return;
 f.light.position.copy(p);f.light.color.setHex(color);f.light.intensity=intensity;
 f.light.distance=radius;f.until=clock+duration
}
function primeEffects(steps){
 const preview=new T.Group(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,5);
 readyBlastMarks();readyBulletMarks();preview.add(shellModel());scene.add(preview);preview.position.y=1000;camera.position.set(0,1000,2);
 for(const [geometry,material] of [[tracer,glow],[ball,waterMat],[shock,new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false})]]){
  preview.add(new T.Mesh(geometry,material))
 }
 for(const kind of [0,1,2,3]){
  const sprite=new T.Sprite(new T.SpriteMaterial({map:wispMap(kind),transparent:true,depthWrite:false}));
  preview.add(sprite);if(kind<2)wispPool.push(sprite);else burstPool.push(sprite)
 }
 // Compile both wound variants before the first shot and keep them cached.
 if(!kids){
  // First impacts need the instanced brass, dropped grenade and fogged casualty variants.
  preview.add(new T.InstancedMesh(box,casingFinish,1),throwable());
  const casualty=new T.Group();
  const hair=crewCut();
  casualty.add(hair,new T.Mesh(box,new T.MeshStandardMaterial()),new T.Mesh(hair.geometry,new T.MeshStandardMaterial({vertexColors:true})));
  const flare=newFlare();preview.add(flare);muzzlePool.push(flare);
  const tank=units.find(u=>u.tank);
  if(tank)preview.add(new T.Mesh(tank.body.children[0].geometry,burntArmor()));
  primeEffects.fabric=[];
  const actor=units.find(u=>!u.tank&&!u.dummy);
  actor?.model.traverse(m=>{
   if(!m.isSkinnedMesh)return;
   const skin=stainedMaterial(m.material,freshMarks());
   const piece=stainedMaterial(m.material,freshMarks(),true);
   piece.skinning=false;piece.side=T.DoubleSide;
   const sample=new T.SkinnedMesh(m.geometry,skin);
   sample.bind(m.skeleton,m.bindMatrix);
   preview.add(sample,new T.Mesh(m.geometry,piece));
   primeEffects.fabric.push(skin,piece);
   const body=new T.SkinnedMesh(m.geometry,skin);
   body.bind(m.skeleton,m.bindMatrix);
   casualty.add(body,new T.Mesh(m.geometry,piece))
  });
  // Soldiers with painted heads use the same wounds over vertex colors.
  const painted=stainedMaterial(new T.MeshStandardMaterial({skinning:true,vertexColors:true,side:T.DoubleSide}),freshMarks());
  actor?.model.traverse(m=>{
   if(!m.isSkinnedMesh||casualty.painted)return;
   const head=casualty.painted=new T.SkinnedMesh(m.geometry,painted);head.bind(m.skeleton,m.bindMatrix);casualty.add(head)
  });
  fogObject(casualty);preview.add(casualty);
  // Rehearse a few hits, so the code for a wound is already quick when the first bullet lands.
  if(actor){for(let i=0;i<12;i++)markHit(actor,sight(actor).clone().add(V(0,0,.3+.1*i)));clearStains(actor)}
  // Phones skip this: every kind keeps a few megabytes of pictures.
  if(!steps&&primeEffects.fabric.length)rehearseDeaths(preview,primeEffects.fabric[0])
 }
 // Soldiers and tanks waiting out of sight are drawn too, so meeting them loads nothing.
 const waiting=[],shown=[],culled=[];
 if(!practice)preview.add(...showSilhouettes.samples());
 if(!steps)for(const u of [...units,...reserve.map(r=>r.u)])waiting.push(u.root);
 if(!steps)for(const s of [rangeSnake,farSnake,...penSnakes])if(s)waiting.push(s.group);
 for(const r of waiting){
  shown.push(r.visible);r.visible=true;
  r.traverse(m=>{if(m.isMesh&&m.frustumCulled){m.frustumCulled=false;culled.push(m)}})
 }
 const done=()=>{
  waiting.forEach((r,i)=>r.visible=shown[i]);for(const m of culled)m.frustumCulled=true;
  for(const {u} of reserve)scene.remove(u.root);
  scene.remove(preview);
  // Keep the double-sided blast program cached for later volleys.
  primeEffects.blast=preview.children[3].material;
  preview.clear()
 };
 if(steps)return drawInSteps([preview],camera,null,'effects').then(done);
 listBatches(true);for(const b of batches.values()){b.mesh.count=1;b.mesh.visible=true}
 const hurt=woundedBatches();if(hurt.length)scene.add(...hurt);
 renderer.render(scene,camera);for(const b of batches.values())b.mesh.visible=false;batchNext=0;
 for(const m of hurt){scene.remove(m);m.dispose()}
 done()
}
// A batch owns both airborne and settled shells. Only airborne indices tick.
const brassBatches=new Map();
let casingShape;
const casingFinish=new T.MeshStandardMaterial({color:0xdeaa50,roughness:.36,metalness:.35});
function ejectCase(u,dir){
 if(kids)return;
 const key=u.station||null;
 let batches=brassBatches.get(key);
 if(!batches)brassBatches.set(key,batches=[]);
 let batch=batches.at(-1);
 if(!batch||batch.count===512){
  casingShape??=new T.LatheGeometry([[0,-.5],[.52,-.5],[.52,-.44],[.42,-.43],[.42,-.37],[.5,-.36],[.47,.5],[.37,.5],[.37,.18],[0,.18]].map(([x,y])=>new T.Vector2(x,y)),9);
  batch=new T.InstancedMesh(casingShape,casingFinish,512);batch.frustumCulled=false;batch.count=0;
  batches.push(batch);scene.add(batch)
 }
 const side=dir.clone().cross(Y).normalize(),pistol=sidearm(u);
 const m=new T.Object3D();
 m.position.copy(worldPos(u.mag)).addScaledVector(side,.054);m.position.y+=pistol?.085:.095;
 if(u.foreEnd)m.scale.set(.023,.066,.023);else m.scale.set(.013,pistol?.026:.046,.013);
 const e={batch,index:batch.count++,m,station:key,v:side.multiplyScalar(1.2+Math.random()*.9).addScaledVector(dir,-.35+Math.random()*.65),yaw:Math.random()*6.28};
 e.v.y=1.1+Math.random()*.8;
 airborne.push(e);writeCase(e)
}
const airborne=[];
function writeCase(e){
 e.m.updateMatrix();e.batch.setMatrixAt(e.index,e.m.matrix);e.batch.instanceMatrix.needsUpdate=true
}
function stepCases(dt){
 for(let i=airborne.length-1;i>=0;i--){
  const e=airborne[i],m=e.m,p=m.position;
  e.v.y-=dt*10;p.addScaledVector(e.v,dt);m.rotation.set(clock*23,e.yaw,clock*17);
  const y=heightAt(p.x,p.z)+.009;
  if(p.y<=y){
   p.y=y;e.v.multiplyScalar(.36);e.v.y*=-1;
   if(e.v.y<.5){m.rotation.set(0,e.yaw,Math.PI/2,'YXZ');airborne.splice(i,1)}
  }
  writeCase(e)
 }
}
function clearCases(station){
 for(const [key,batches] of brassBatches)if(!station||station===key){
  for(const b of batches){scene.remove(b);b.dispose()}
  brassBatches.delete(key)
 }
 for(let i=airborne.length-1;i>=0;i--)if(!station||airborne[i].station===station)airborne.splice(i,1)
}
function sparks(p,n,c){
 if(kids)c=0x62deff;
 for(let i=0;i<n;i++){
  let m=prop(p.x,p.z,p.y,.085,.085,.085,c,kids?ball:rock);effects.push({m,v:V(rand()*4-2,rand()*4-2,rand()*4),ttl:.18+rand()*.3})
 }
}
// The two GLB materials share an atlas. Their triangle boundaries do not
// follow the painted stripe. Mask only the helmet and shoulder UV islands.
const factionPaint={Blue:[43,138,246],Green:[49,190,94]};
const fieldSkins=new WeakMap();
// Field atlas, 1024 square. Keep the throat and hands out of the sleeve repaint.
const fieldShirts=new WeakMap();
// Shade the whites of the eyes, most under the upper lid, and take the shine off them. Bright whites
// made the soldiers look drawn beside everyone else.
function dullEyes(g,boxes){
 for(const [x0,y0,w,h] of boxes){
  const im=g.getImageData(x0,y0,w,h),d=im.data;
  for(let x=0;x<w;x++){
   let top=-1;
   for(let y=0;y<h;y++){
    const i=(y*w+x)*4,[r,k,b]=d.subarray(i,i+3),white=smooth((b-62)/60)*smooth((1.95-r/Math.max(1,b))/.5);
    if(white<.05)continue;if(top<0)top=y;
    const lum=(r+k+b)/765,shade=(.42+.2*smooth((y-top)/6))*Math.min(1,lum*1.25);
    for(let c=0;c<3;c++)d[i+c]+=white*([236,182,142][c]*shade-d[i+c])
   }
  }
  g.putImageData(im,x0,y0)
 }
}
function fieldShirt(src,rifle){
 if(!src?.image)return src;
 if(fieldShirts.has(src))return fieldShirts.get(src);
 const map=src.clone(),c=document.createElement('canvas');c.width=c.height=1024;
 const g=c.getContext('2d');g.drawImage(src.image,0,0);
 const roll=sceneryRandom(37),im=g.getImageData(0,0,558,97),p=im.data;
 for(let y=0;y<97;y++)for(let x=0;x<558;x++){
  const i=(558*y+x)*4,t=clamp((97-y)/32,0,1);
  const fold=Math.sin(.13*x+.22*y)+.5*Math.sin(.21*x-.36*y);
  const s=.92+.09*Math.cos(.046*x)+.04*fold+.08*roll()-.18*y/97;
  for(let j=0;j<3;j++)p[i+j]+=t*([134,119,59][j]*s-p[i+j])
 }
 g.putImageData(im,0,0);handPaint(g);
 // The Rifleman's body has a modelled collar, so nothing is painted under it.
 if(rifle){dullEyes(g,[[358,538,48,18],[436,538,48,18]]);openThroat(g);blackBoots(g,true);mendCrown(g);mendRoll(g)}
 else{
 // Preserve the painted throat and collarbones inside the new lapels.
 g.save();g.beginPath();g.moveTo(96,0);g.lineTo(188,0);g.lineTo(161,27);
 g.quadraticCurveTo(142,39,123,27);g.closePath();g.clip();
 g.drawImage(src.image,0,0);g.restore();
 g.beginPath();g.moveTo(119,24);g.quadraticCurveTo(142,41,165,24);
 g.strokeStyle='#a18b4a';g.lineWidth=3;g.stroke();
 }
 // Palm and knuckle islands beside the neck, with padding for mipmaps.
 if(!rifle){
 g.fillStyle='#f49152';g.fillRect(826,298,32,26);
 g.fillStyle='#dc7740';g.fillRect(863,298,32,26);
 }
 map.image=c;map.needsUpdate=true;fieldShirts.set(src,map);return map
}
// The source art breaks up where the helmet's faction stripe crosses the crown. Repaint
// the top rows from the shape of the shell, so the stripe runs straight over it.
const stripeEdge=.032;
// Half width of the shell at each corner from the side to the front, on the crown's
// rim and the two rings below it.
const crownRings=[[128.5,[.032,.0296,.0227,.0123,0]],[142.9,[.0654,.0604,.0462,.025,0]],[157.4,[.0875,.0809,.0619,.0335,0]]];
function mendCrown(g){
 const x0=560,y0=122,w=459,h=36,im=g.getImageData(x0,y0,w,h),p=im.data,src=p.slice();
 const mix=(a,b,t)=>a+(b-a)*t;
 for(let y=0;y<29;y++)for(let x=0;x<w;x++){
  // Columns run a full turn from the left side, sixteen corners at 28.19 apart.
  const c=((x+x0+.5-563.5)/28.19+16)%16,k=c%8,q=k<4?k:8-k,j=Math.min(3,Math.floor(q));
  const v=Math.max(128.5,y+y0+.5),r=v<142.9?0:1,[a,A]=crownRings[r],[b,B]=crownRings[r+1];
  const across=mix(mix(A[j],A[j+1],q-j),mix(B[j],B[j+1],q-j),(v-a)/(b-a));
  // Clean paint from just below, further out on the same line down the shell.
  const from=(w*Math.round(29+(28-y)*.24)+x)*4,to=(w*y+x)*4;
  const red=smooth((stripeEdge+.0006-across)/.0012),line=smooth((stripeEdge+.0036-across)/.0012);
  const low=smooth(y/28),front=c>1&&c<7?[255,45,45]:[212,18,17];
  for(let n=0;n<3;n++){
   const steel=mix(n?src[from+n]:Math.min(src[from],src[from+1]*1.12),[38,38,24][n],line);
   p[to+n]=mix(steel,mix([226,24,22][n],front[n],low),red)
  }
 }
 g.putImageData(im,x0,y0)
}
// The art behind the bedroll shows through along its top edge. Fold clean canvas over it.
function mendRoll(g){
 const c=document.createElement('canvas');c.width=345;c.height=13;
 c.getContext('2d').drawImage(g.canvas,370,871,345,13,0,0,345,13);
 g.save();g.translate(370,871);g.scale(1,-1);g.drawImage(c,0,0);g.restore()
}
// Bring the crown's rim in to the edge of the stripe, so its flat top is all stripe.
function trimCrown(model){
 model.traverse(m=>{
  if(!m.isSkinnedMesh)return;
  const g=m.geometry,{position:p,uv}=g.attributes,rim=[];
  for(let i=0;i<p.count;i++)if(p.getY(i)>1.8&&Math.abs(uv.getY(i)*1024-128.5)<1&&uv.getX(i)>.545){rim[i]=true;p.setX(i,p.getX(i)*.87)}
  // The flat top spans the whole width of the art. Give it corners of its own on one
  // clean spot of the stripe, or its triangles pick up everything between.
  const ids=Array.from(g.index.array),from=[],count=p.count;
  for(let j=0;j<ids.length;j+=3)if(rim[ids[j]]&&rim[ids[j+1]]&&rim[ids[j+2]])for(let k=j;k<j+3;k++){
   let n=from.indexOf(ids[k]);if(n<0)n=from.push(ids[k])-1;ids[k]=count+n
  }
  if(!from.length)return;
  for(const [name,a] of Object.entries(g.attributes)){
   const n=a.itemSize,out=new a.array.constructor((count+from.length)*n);out.set(a.array);
   from.forEach((i,j)=>{for(let k=0;k<n;k++)out[(count+j)*n+k]=name==='uv'?[676.5/1024,133/1024][k]:a.array[i*n+k]});
   g.setAttribute(name,new T.BufferAttribute(out,n,a.normalized))
  }
  g.setIndex(ids)
 })
}
function factionSkin(source,faction,rifle){
 if(!source?.image||!factionPaint[faction])return source;
 if(!fieldSkins.has(source))fieldSkins.set(source,{});
 const cache=fieldSkins.get(source);
 if(cache[faction])return cache[faction];
 const c=document.createElement('canvas'),image=source.image;
 c.width=image.width;c.height=image.height;
 const g=c.getContext('2d');g.drawImage(image,0,0);
 const pixels=g.getImageData(0,0,c.width,c.height),data=pixels.data;
 const rgb=factionPaint[faction];
 for(let y=0;y<c.height*.44;y++)for(let x=0;x<c.width;x++){
  const u=x/c.width,v=y/c.height;
  const helmet=u>.545&&v>.119&&v<.225;
  const pads=rifle?u>.32&&u<.64&&v>.32&&v<.44:u<.645&&v>.319&&v<.436;
  if(!helmet&&!pads)continue;
  const i=(y*c.width+x)*4,r=data[i],green=data[i+1],blue=data[i+2];
  const mask=clamp((r-green*1.3-3)/16,0,1)*clamp((blue-green*.52+9)/10,0,1);
  const shade=Math.min(green,blue);
  for(let k=0;k<3;k++)data[i+k]+=mask*(shade+(r-shade)*rgb[k]/244-data[i+k])
 }
 g.putImageData(pixels,0,0);
 const map=source.clone();map.image=c;map.needsUpdate=true;
 return cache[faction]=map
}
// Project the flat boot caps onto an unused strip below the uniform islands.
function bootTread(map){
 if(!map?.image||map.hasTread)return;
 const c=document.createElement('canvas');c.width=c.height=1024;
 const g=c.getContext('2d');g.drawImage(map.image,0,0);
 g.fillStyle='#211e19';g.fillRect(379,952,330,72);
 g.fillStyle='#514a3e';g.translate(403,988);g.transform(1,0,.21,1,0,0);
 for(const x of [-10,24,100,140,180,220,260]){
  for(const y of [-32,-13,16])g.fillRect(x,y,x<100?29:34,y===-13?25:15)
 }
 map.image=c;map.needsUpdate=true;map.hasTread=true
}
const fittedMeshes=new WeakSet();
function fitUniformMesh(g){
 if(fittedMeshes.has(g))return;
 fittedMeshes.add(g);
 const {position:p,normal,uv}=g.attributes;
 // Bring each finger root inside its palm, preserving the distal grip and
 // trigger fingertip. The two hands have different curls in the bind pose.
 for(const part of garments(g).parts){
  if(garmentKind(part)!=='glove'||part.hi[1]>.98||part.lo[2]>.018)continue;
  const left=part.lo[0]>0;
  for(const i of part.verts){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const root=smooth((y-part.hi[1]+.048)/.036);
   const center=left?.504:-.494;
   p.setXYZ(i,x+(center-x)*root*.23,y+root*.012,z+(.012-z)*root*.27)
  }
 }
 // The old roll shares the pack texture but its end caps sample the strap.
 const roll=i=>p.getY(i)>1.449&&p.getZ(i)<-.08&&uv.getY(i)>.84&&uv.getY(i)<.926;
 const index=g.index.array,ids=[];
 for(let j=0;j<index.length;j+=3){
  const a=index[j],b=index[j+1],c=index[j+2];
  if(!roll(a)||!roll(b)||!roll(c))ids.push(a,b,c)
 }
 if(ids.length!==index.length)g.setIndex(ids);
 for(let i=0;i<p.count;i++){
  if(p.getY(i)<.005&&normal.getY(i)<-.9){
   uv.setXY(i,(403+970*(p.getZ(i)+.088))/1024,(988+410*(Math.abs(p.getX(i))-.19))/1024);
   continue
  }
  const v=uv.getY(i)*1024;
  // The ear rings share three cartilage swatches. Tuck the front and
  // lobe into the cheek, leaving a thin, swept-back rim at the top.
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(y>1.59&&Math.abs(v-270)<.1&&uv.getX(i)>.81&&uv.getX(i)<.88){
   const rise=clamp((y-1.60)/.061,0,1);
   const width=.077+(Math.abs(x)-.08)*.56+.012*rise-.29*z;
   const fold=smooth((Math.abs(x)-.099)/.009);
   // Pull the outer rim back from the ear canal.
   const sweep=.009*rise+.005*fold;
   p.setXYZ(i,Math.sign(x)*width,y+.004*rise,z-sweep);
   continue
  }
  // Soften the abrupt step from brow to eye socket on the painted face.
  if(y>1.64&&z>0&&uv.getX(i)>.545&&v>40&&v<54){
   const edge=smooth(z/.085);
   p.setZ(i,z+edge*(v<48?-.007:.007))
  }
  if(v<125||v>232||uv.getX(i)<.545||p.getY(i)<1.62)continue;
  if(normal.getY(i)<-.06||v>225)uv.setXY(i,(595+160*x)/1024,(178+90*z)/1024);
  else uv.setXY(i,(675+4*clamp((149-v)/21,0,1)+860*x)/1024,(141+(v-128)*.69)/1024)
 }
 p.needsUpdate=uv.needsUpdate=true;g.computeVertexNormals()
}
let rifleModel;
// Soldiers on the Rifleman's body. The rest keep the older shared one.
const bodyRoles=new Set(['rifle','gunner','medic','scout','engineer','commander','bazooka','pilot','officer','radio']);
// These keep their original head on it.
const oldHeads=new Set(['scout','commander','engineer','bazooka']);
function spawn(template,clips,x,z,enemy=false,lost=false,wardrobe=false,role){
 const rifle=bodyRoles.has(role);
 if(rifle)template=rifleModel;
 const model=T.SkeletonUtils.clone(template),root=new T.Group();root.add(model);scene.add(root);root.position.set(x,0,z);
 if(!rifle)model.traverse(o=>{if(o.isSkinnedMesh){fitUniformMesh(o.geometry);bootTread(o.material.map)}});
 if(!wardrobe&&hit(x,z))throw Error('Blocked mission spawn '+x+','+z)
 const mixer=new T.AnimationMixer(model);
 let carbine,skeleton;const bones={};
 model.traverse(o=>{
 if(o.name==='Carbine')carbine=o; if(o.isBone)bones[o.name.replace(/([LR])$/,'.$1').replace('..','.')]=o;
 if(!o.isMesh)return;
 o.castShadow=true;o.frustumCulled=!o.isSkinnedMesh;
 if(o.isSkinnedMesh)o.material=o.material.clone();
 // The two parts of a body bend with the same bones, so one set of them will do.
 if(o.isSkinnedMesh){if(skeleton)o.skeleton=skeleton;else skeleton=o.skeleton}
 if(o.isSkinnedMesh){
  const shirt=fieldShirt(o.material.map,rifle);
  o.material.map=inBlue(enemy)?factionSkin(shirt,'Blue',rifle):shirt
 }
 });
 if(kids)carbine=waterBlaster(carbine);
 const clip=clips[0];if(clip)mixer.clipAction(clip).play();
 mixer.setTime(255.2/30);
 const neutral=Object.entries(bones).filter(([name])=>/^(thigh|shin|foot)/.test(name)).map(([,b])=>[b,b.quaternion.clone()]);
 const hipY=bones.pelvis.position.y;
 mixer.setTime(.2);const circle=ring(.61,0xffd754),u={root,model,mixer,clip,neutral,hipY,carbine,bones,muzzle:socket(carbine),pivot:0,turnSpeed:0,rest:new Map(),twist:0,trim:new T.Quaternion(),spine:model.getObjectByName("spine"),circle,p:root.position,enemy,lost,hp:100,frags:2,cd:rand()*.45,path:[],selected:!enemy&&!lost,ammo:weapons.capacity,focus:null,auto:false,scan:0,step:(units.length*.381966)%1};
 u.body=rifle;u.slim=rifle&&!oldHeads.has(role);
 if(rifle)u.bones.chest.add(equipment(role==='gunner'?'Gunner harness':'Rifle harness'));
 else{
  fitSleeves(u,'rifle');
  u.bones.chest.add(equipment('Canvas roll'),equipment('Field harness'))
 }
 fitMagazine(u);u.seed=units.length*5.37+1;u.relax=u.quiet=0;u.nextSmoke=24+((units.length*37+17)%68);
 circle.visible=false;root.rotation.y=enemy?-.525:Math.PI-.825;units.push(u);return u
}
// Soldiers who walk on later are dressed while the map loads. Making one takes a quarter of a second at worst.
const reserve=[];
function setAside(role,enemy=false){
 const dice=seed,u=kit(spawn(soldierAsset.scene,soldierAsset.animations,0,0,enemy,false,true,role),role);
 seed=dice;units.pop();u.root.visible=false;reserve.push({role,enemy,u})
}
function recruit(role,x,z,enemy=false,wardrobe=false){
 const i=wardrobe?-1:reserve.findIndex(r=>r.role===role&&r.enemy===enemy&&(!net.duel||r.u.side===(enemy?3-view:view)));
 if(i<0)return kit(spawn(soldierAsset.scene,soldierAsset.animations,x,z,enemy,false,wardrobe,role),role);
 const [{u}]=reserve.splice(i,1);units.push(u);scene.add(u.root);u.p.set(x,0,z);u.root.visible=true;return u
}
// A building that cannot shoot is everybody's last choice of target.
const plainWalls=u=>u.kind?.structure&&!u.kind.armed?1000:0;
const alive=u=>u.hp>0&&!u.lost,team=()=>units.filter(u=>alive(u)&&!u.enemy&&!u.dummy),chosen=()=>acting?acting.filter(alive):team().filter(u=>u.selected&&net.owns(u));
// Frame numbers in the Blender timeline. Supply is spent at hand release.
function fragLimit(u){
 return u.tank||u.dummy?0:u.role==='commander'?5:!u.role||u.role==='rifle'?2:0
}
const pickups=[];
let denPrize,fragTip=false,sneakTip=false,medicTip=0;
function grenadeDen(){
 // The nest lies in the bed of the dry wash about halfway up the map, so the
 // flanking route pays off before the roadblock. The rock sits against the west bank.
 for(const z of [-24,-22,-26,-20,-28,-30,-18]){
  const dx=-1,x=creekCenter(z)-.35;
  if(hit(x,z,1.6)||hit(x-2*dx,z,1.25)||!route(units[0].p,V(x,z),.3).length)continue;
  const a={x:x-4*dx,z:z-.445},b={x:x+dx*1.72,z:z-.445,w:2,d:1};
  const s=makeRattler();penSnakes.push(s);
  const den=prop(b.x,b.z,.32+heightAt(b.x,b.z),1.55,1.32,1.15,0xad6943,rock);fogObject(den);destructible(b,'stone',[den]);b.h=1; b.pen=true;
  s.next=0;s.track={a,b,length:5.72,path:t=>[a.x+dx*t,a.z]};
  s.restFor=Infinity;s.arrival=0;s.home=b;s.group.visible=true;s.start=clock-5;
  s.target={snake:s,hp:1,p:V(x,z),aimHeight:.1};
  denPrize={s,p:groundV(x,z),eggs:[]};
  // A heaped clutch: seven on the sand, three resting in the hollows, one on top.
  const nest=[[0,0,.066]];
  for(let i=0;i<6;i++)nest.push([i*Math.PI/3+.2,.128+.012*(i%2),.064]);
  for(let i=0;i<3;i++)nest.push([i*2*Math.PI/3+.72,.074,.158]);nest.push([1.9,.012,.238]);
  for(const [i,[a,r,h]] of nest.entries()){
   const m=throwable(),p=groundV(x+r*Math.sin(a),z+r*Math.cos(a));
   m.position.copy(p);m.position.y+=h;m.rotation.set(i%3*.5-.4,a*1.7+i*2.1,1.12+.5*Math.sin(i*2.3),'YXZ');
   scene.add(m);fogObject(m);denPrize.eggs.push({p,m})
  }
  denPrize.glint=glint(x,.42+heightAt(x,z),z,1);
  return
 }
}
function dropFrag(u){
 if(!u.frags||Math.random()>=1/3)return;
 const m=throwable(),a=Math.random()*Math.PI*2;
 const p=u.p.clone();
 for(let i=0;i<8;i++){
  const x=u.p.x+.62*Math.cos(a+i*.79),z=u.p.z+.62*Math.sin(a+i*.79);
  if(!hit(x,z,.1)&&clear(u.p,V(x,z),0,true)){p.copy(groundV(x,z));break}
 }
 m.position.copy(p);m.position.y+=.08;m.rotation.z=1.22;
 scene.add(m);
 const marker=ring(.24,0xffdc69);marker.position.copy(p);marker.position.y+=.035;
 pickups.push({m,p,marker,station:u.station});u.frags--
}
function syncScenerySight(friends,dt){
 operation?.syncSight?.(friends,dt);houseTick(friends,dt);
 if(!denPrize)return;
 const {s,p,eggs}=denPrize;
 // The snake's group visibility controls spawning. Hide its meshes independently.
 const seen=inTeamSight(friends,p);
 for(const {m,marker} of eggs){
  m.visible=seen;if(marker)marker.visible=seen
 }
 s.head.visible=s.body.visible=s.rattle.visible=denPrize.found?inTeamSight(friends,s.target.p):seen
}
function collectFrags(friends){
 if(denPrize&&!denPrize.found){
  const {s,p,eggs}=denPrize;
  const near=friends.some(v=>D(v.p,p)<3.35&&canSee(v,p));
  if(near){
   denPrize.found=true;s.warnAt=0;
   s.restFor=clock-s.start;
   for(const egg of eggs){
    egg.marker=ring(.085,0xffdc69);egg.marker.position.copy(egg.p);egg.marker.position.y+=.035;
    pickups.push(egg)
   }
   denPrize.glint.visible=false;say(kids?'A nest of hidden balloons!':'A rattler was guarding a clutch of grenades!')
  }
 }
 for(let i=pickups.length-1;i>=0;i--){
  const {p,m,marker,station}=pickups[i];
  const u=friends.find(v=>v.station===station&&v.frags<fragLimit(v)&&D(v.p,p)<.88&&clear(v.p,p,0,true));
  if(!u)continue;
  u.frags++;scene.remove(m,marker);marker.geometry.dispose();marker.material.dispose();pickups.splice(i,1);
  say(kids?'+1 water balloon':'+1 grenade');refresh()
 }
}
function blastBodies(p,shell,station){
 if(kids)return;
 for(const u of operation?.civilians||[])if(u.livestock&&!u.hp&&!u.torn&&D(u.p,p)<outer*.7)tearLivestock(u,p);
 for(const list of [units,rangeRemains])for(const u of list){
  if(u.hp>0||u.shattered||u.tank||u.dummy||!u.death||practice&&u.station!==station)continue;
  const center=worldPos(u.bones.pelvis);
  if(D(center,p)>(shell?1.65:inner)||!clear(p,center,0,true))continue;
  if(!u.drop&&u.role!=='butler')u.drop=releaseGun(scene,u.carbine,1,u.p.y);
  u.drop?.(3);spray(center,false,.86,p,u.station);breakApart(u,false,true)
 }
}
function throwRange(u){return u.role==='commander'?12.5:8.75}
const inner=1.2,outer=3.3,releaseFrame=294;
let fragModel,thrower=null;
function citrus(){
 const m=new T.Group();m.name='Tangerine';
 prop(0,0,0,.148,.148,.13,0xff840c,ball,m);
 prop(0,0,.065,.023,.025,.027,0x88522c,pole,m);
 prop(.032,.004,.075,.085,.039,.016,0x609436,ball,m).rotation.z=.28;
 return m
}
function fruitImpact(s,p){
 let victim=null,best=.46;
 for(const v of units)if(alive(v)&&v.enemy&&D(v.p,p)<best){victim=v;best=D(v.p,p)}
 if(victim)damage(victim,1,s.origin);
 sparks(p.clone().addScaledVector(Y,.13),6,0xff9826);report('splat',p)
}
function throwable(){
 return kids?waterBalloon(false):fragModel.clone()
}
// Clicking solid cover lands the grenade at its base on the thrower's side.
function grenadePoint(x,y){
 const p=point(x,y);
 if(!thrower||!p)return p;
 const b=hit(p.x,p.z,.07);
 if(!b?.kind)return p;
 const from=grenadierAt(p).p;
 const dx=from.x-b.x,dz=from.z-b.z;
 if(Math.abs(dx)-b.w/2>Math.abs(dz)-b.d/2)p.x=b.x+Math.sign(dx)*(b.w/2+.2);
 else p.z=b.z+Math.sign(dz)*(b.d/2+.2);
 return groundV(p.x,p.z)
}
function throwPoint(x,y){
 // A standing target can obscure the drill marker in the isometric view.
 if(practice&&activeDrill===drills[1]){
  const d=activeDrill,center=V(d.x+d.mark[0],d.z+d.mark[1]);
  if(D(point(x,y),center)<=1.25)return center
 }
 return orderTargetAt(x,y)?.p.clone()||grenadePoint(x,y)
}
function aimPoint(){
 if(!pointer)return null;
 return throwPoint(pointer.x,pointer.y)
}
function grenadierAt(p){
 if(!p||thrower===ridge.butler)return thrower;
 return chosen().reduce((best,u)=>{
  if(!u.frags||u.reload||u.climb||u===ridge.butler)return best;
  const d=D(u.p,p),current=D(best.p,p);
  const inRange=d<=throwRange(u),ready=current<=throwRange(best);
  return (inRange!==ready?inRange:d<current)?u:best
 },thrower)
}
function toggleThrow(fruitOnly=false){
 if(fruitOnly!==true&&planThrow())return;
 if(thrower){if(grenading||thrower.toss.approach)cancelThrow();return}
 const available=chosen().filter(v=>!v.reload&&!v.climb),p=aimPoint();
 const list=fruitOnly===true?[]:available.filter(v=>v.frags>0);
 if(!list.length&&available.includes(ridge.butler))list.push(ridge.butler);
 if(!list.length)return say(chosen().some(fragLimit)?(kids?'No balloon ready.':'No grenade ready.'):'Select a rifleman or the Commander.');
 if(p)list.sort((a,b)=>Number(D(a.p,p)>throwRange(a))-Number(D(b.p,p)>throwRange(b))||D(a.p,p)-D(b.p,p));
 equipThrow(list[0])
}
function equipThrow(u){
 thrower=u;
 const gun=u.carbine;
 clearHandset(u);takeControl(u);grenading=true;notice=0;
 const from=snapshot(u);
 restore(u);
 // At neutral the two palms grip the stock. Transfer the rifle to the
 // supporting hand so it follows that arm while the other draws the frag.
 const grip={hand:gun.parent,pos:gun.position.clone(),rot:gun.quaternion.clone()};
 u.mixer.setTime(0);
 u.bones['hand.L'].attach(gun);
 if(gun.name==='M1911')pistolToLeft(gun);
 const m=u===ridge.butler?citrus():throwable();
 u.bones['hand.R'].add(m);if(u===ridge.butler)m.position.set(.084,.114,-.012);else m.position.set(.046,.087,-.012);m.visible=false;
 u.mixer.setTime((releaseFrame-1)/30);
 const release=u.root.worldToLocal(m.getWorldPosition(new T.Vector3()));
 u.toss={m,grip,from,release,f:256,elapsed:0};
 u.exposed=null;u.lean=0;u.aware=null;u.kick=0;
 animateThrow(u,0);refresh()
}
function cancelThrow(u=thrower){
 if(!u?.toss)return;
 if(u===thrower)grenading=false;
 const a=u.toss;
 if(a.approach){u.path=[];a.approach=null}
 if(!a.launched){a.cancel=true;a.goal=null}
 refresh()
}
function endThrow(u){
 const {m,grip,launched,retreatFrom}=u.toss;
 if(!launched)m.parent.remove(m);
 grip.hand.add(u.carbine);u.carbine.position.copy(grip.pos);u.carbine.quaternion.copy(grip.rot);
 u.toss=null;if(thrower===u){thrower=null;grenading=false}u.mode=null;u.rawHip=null;
 u.cd=Math.max(.18,u.cd);
 if(retreatFrom&&alive(u)&&u.hp<20)retreat(u,retreatFrom);
 refresh()
}
function pathOfThrow(start,goal){
 const flight=.65+.063*D(start,goal),time=flight*weapons.fragTime;
 const position=t=>{
  const p=start.clone().lerp(goal,t);
  p.y+=4.905*flight*flight*t*(1-t);return p
 };
 let end=1;
 for(let i=1;i<=64;i++){
  const q=position(i/64),b=hit(q.x,q.z,.06);
  if((b&&q.y<b.h+heightAt(q.x,q.z)+.045)||q.y<heightAt(q.x,q.z)-.02){end=(i-1)/64;break}
 }
 return {position,time,end,impact:position(end)}
}
function previewThrow(u,goal,origin=u.p){
 const yaw=Math.atan2(goal.x-origin.x,goal.z-origin.z);
 const start=(u.toss||thrower.toss).release.clone().applyAxisAngle(Y,yaw).add(origin);
 const arc=pathOfThrow(start,goal);
 arc.valid=D(origin,goal)<=throwRange(u)&&arc.end===1&&clear(origin,start,.02,true)&&!roofBlocks(origin,goal);
 return arc
}
// Search from the near edge of the throw circle, then try wider angles.
function approachThrow(u,goal){
 const bearing=Math.atan2(u.p.x-goal.x,u.p.z-goal.z);
 for(const inset of [.22,1.45,2.75])for(const turn of [0,.32,-.32,.7,-.7,1.2,-1.2,1.8,-1.8,Math.PI]){
  const r=throwRange(u)-inset;
  const spot=groundV(goal.x+r*Math.sin(bearing+turn),goal.z+r*Math.cos(bearing+turn));
  if(hit(spot.x,spot.z,.33)||(ambush||harbor)&&!insideMap(spot.x,spot.z,.33)||!previewThrow(u,goal,spot).valid)continue;
  const path=route(u.p,spot.clone());
  if(!path.length||D(path.at(-1),spot)>.42)continue;
  u.slot=u.focus=null;u.watch=false;u.path=path;
  u.toss.approach=goal.clone();u.toss.progress=clock;u.toss.last=u.p.clone();
  grenading=false;refresh();return true
 }
 return false
}
function advanceThrow(u){
 const a=u.toss;
 if(D(u.p,a.approach)<=throwRange(u)&&previewThrow(u,a.approach).valid){
  a.goal=a.approach;a.approach=null;u.path=[];return
 }
 if(D(u.p,a.last)>.23){a.last.copy(u.p);a.progress=clock}
 if(!u.path.length||clock-a.progress>3){cancelThrow(u);say('No clear throw from here.')}
}
function animateThrow(u,dt){
 const a=u.toss;
 if(a.approach)advanceThrow(u);
 const dest=a.goal||a.approach||(grenading&&thrower===u&&aimPoint());
 const yaw=dest?Math.atan2(dest.x-u.p.x,dest.z-u.p.z):u.root.rotation.y;
 // Travel in the direction of the route while drawing. Plant the feet
 // at the preview origin for the committed throw, then resume the route.
 const walking=!a.goal&&u.path.length>0;
 if(walking)moveUnit(u,yaw,dt);
 else {u.moving=false;u.pace=0}
 const error=walking?0:face(u,yaw,dt);
 a.elapsed+=dt;
 if(a.cancel)a.f=Math.max(256,a.f-dt*48);
 else if(a.f<279)a.f=Math.min(279,a.f+dt*36);
 else if(a.goal&&Math.abs(error)<.005)a.f=Math.min(316,a.f+dt*36);
 const release=a.f>=releaseFrame&&!a.launched;
 if(release)a.f=releaseFrame;
 // Sample the normal stride for the legs only. The release pose must
 // match previewThrow exactly, so fade out before the wind-up ends.
 a.stride=clamp((a.stride||0)+(u.moving?1:-1)*dt*9,0,1);
 if(a.stride){
  a.legs??=Object.entries(u.bones).filter(([name])=>/^(pelvis|thigh|shin|foot|toe)/.test(name)).map(([,b])=>[b,new T.Quaternion()]);
  u.mixer.setTime(32/30+u.step);
  for(const [b,q] of a.legs)q.copy(b.quaternion);
  a.hip??=new T.Vector3();a.hip.copy(u.bones.pelvis.position)
 }
 u.mixer.setTime((a.f-1)/30);
 if(a.stride){
  for(const [b,q] of a.legs)b.quaternion.slerp(q,a.stride);
  u.bones.pelvis.position.lerp(a.hip,a.stride)
 }
 const k=smooth(a.elapsed/.19);
 blend(u,a.from,k);
 u.model.position.y=a.from.height*(1-k);
 a.m.visible=a.f>=266;
 cigarette(u,false);
 if(release){
  const start=a.m.getWorldPosition(new T.Vector3()),arc=pathOfThrow(start,a.goal);
  if(D(u.p,a.goal)>throwRange(u)||arc.end<1||!clear(u.p,start,.02,true)){cancelThrow(u);return}
  scene.attach(a.m);a.launched=true;
  const fruit=u===ridge.butler;if(!fruit)u.frags--;
  shots.push({m:a.m,bomb:true,fruit,arc,u,origin:u.p.clone(),ttl:arc.time});
  refresh()
 }
 if(a.f>=316||a.cancel&&a.f<=256)endThrow(u)
}
function throwOverlay(){
 if(!thrower)return;
 const a=thrower.toss;
 if(a.cancel||a.launched)return;
 const goal=a.goal||a.approach||aimPoint();
 const u=grenading?grenadierAt(goal):thrower;
 ctx.save();ctx.lineJoin='round';
 const circle=(p,r,color,fill)=>{
  ctx.beginPath();
  for(let j=0;j<=64;j++){
   const theta=j*Math.PI/32;
   const xy=at(groundV(p.x+r*Math.cos(theta),p.z+r*Math.sin(theta)),.055);
   if(j)ctx.lineTo(...xy);else ctx.moveTo(...xy)
  }
  if(fill){ctx.fillStyle=fill;ctx.fill()}
  ctx.lineWidth=4;ctx.strokeStyle='#16190ebb';ctx.stroke();
  ctx.lineWidth=2;ctx.strokeStyle=color;ctx.stroke()
 };
 rangeRings([{p:u.p,r:throwRange(u)}]);
 if(goal){
  const arc=previewThrow(u,goal);
  const distant=D(u.p,goal)>throwRange(u)||!!a.approach;
  const color=distant?'#ffb23b':arc.valid?(kids?'#9bffff':'#ffe889'):'#ff5855';
  const p=distant?goal:arc.impact;
  if(u===ridge.butler)circle(p,.46,color,'#ff981f44');else{
  circle(p,outer,color,kids?'#00b7ff29':'#ff833024');
  circle(p,inner,kids?'#e9ffff':'#ff6243',kids?'#00abff66':'#f946284d');
  }
  ctx.beginPath();
  if(distant){ctx.setLineDash([7,6]);ctx.moveTo(...at(u.p,.09));for(const q of (a.approach?u.path:[]))ctx.lineTo(...at(q,.09));ctx.lineTo(...at(goal,.09))}
  else if(u===thrower&&a.m.visible)ctx.moveTo(...at(a.m.getWorldPosition(new T.Vector3()),0));
  if(!distant)for(let i=0;i<=36;i++)ctx.lineTo(...at(arc.position(arc.end*i/36),.04));
  ctx.lineWidth=5;ctx.strokeStyle='#1e1a15bd';ctx.stroke();
  ctx.lineWidth=2.5;ctx.strokeStyle=color;ctx.stroke();
  const [x,y]=at(p,.06);
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,5,0,7);ctx.fill();
  const label=distant?(a.approach?'Moving to throw · Esc cancels':'Out of range · Move to throw'):!arc.valid?'Blocked':D(u.p,goal).toFixed(1)+' m';
  const w=distant?206:94,tx=clamp(x+w/2+9,w/2+5,width-w/2-5),ty=clamp(y-16,16,height-16);
  ctx.fillStyle='#171c1bdd';ctx.fillRect(tx-w/2,ty-12,w,24);
  ctx.font='bold 13px Segoe UI';ctx.fillStyle=color;ctx.textAlign='center';ctx.fillText(label,tx,ty+4)
 }
 ctx.restore()
}
function blastDamage(distance,shell=false,radius=shell?weapons.shellRadius:outer){
 const core=shell?weapons.shellCore:inner;
 return weapons.blast*clamp((radius-distance)/(radius-core),0,1)
}
// Hull direction is independent of the turret. A grenade landing on the
// center of the hull uses the thrower's position at release.
function armorFactor(tank,from){
 const dx=from.x-tank.p.x,dz=from.z-tank.p.z,d=Math.hypot(dx,dz);
 if(d<.001)return 1;
 const yaw=tank.root.rotation.y,front=(dx*Math.sin(yaw)+dz*Math.cos(yaw))/d;
 return front>.7071?1:front<-.7071?2:1.5
}
// Measure the horizontal angle from this barrel's flight path, not the moving hull.
function shellSplash(p,origin,q,distance){
 if(!origin||!distance)return 1;
 const dx=p.x-origin.x,dz=p.z-origin.z;
 const forward=(dx*(q.x-p.x)+dz*(q.z-p.z))/(Math.hypot(dx,dz)*distance);
 if(forward>=Math.cos(Math.PI/6))return 1+clamp(2-distance,0,1);
 return Math.abs(forward)<.5?1.15:1
}
function detonate(p,shell=null,visual=false,station,origin,volley){
 const grenadeTrial=practice&&(!tutorial||kids)&&!visual&&!shell&&station===drills[1]&&station.units.some(v=>v.enemy&&alive(v));
 const reach=volley?.reach||(shell?.tank?weapons.tankSplash.radius:shell?weapons.shellRadius:outer);
 if(!visual)blastBodies(p,shell,station);
 const first=!blasting;blasting??={};
 if(!visual)for(const u of operation?.civilians?units.concat(operation.civilians):units){
  if(!alive(u)||practice&&u.station!==station||shell&&u.enemy===shell.enemy)continue;
  const distance=u.tower?p.distanceTo(u.p):u.kind?.fly?p.distanceTo(u.p.clone().setY(u.p.y+u.aimHeight)):Math.max(0,D(p,u.p)-(u.tank?tkSide(0):0));
  if(distance>=reach||!clear(p,u.p,0,true))continue;
  let power=blastDamage(distance,shell,reach)*(volley?.power||1);
  // It takes a lot of bullets, and a blast counts for as many.
  if(u.beast){u.hurt(Math.ceil(power*weapons.beastBlast),p,true);continue}
  if(volley&&!u.tank){
   // Twin barrels share one casualty and one damage budget per soldier.
   const direct=u===volley.target;
   const total=Math.ceil(power*(direct?.92:weapons.tankSplash.share*shellSplash(p,origin,u.p,distance)));
   const prior=volley.hits.get(u)||0;
   if(total<=prior)continue;
   volley.hits.set(u,total);power=total-prior;
   u.stagger=clock+.42
  }else if(u.tank)power*=volley?(volley.armor||80)/weapons.blast:shell?1.1:.85*armorFactor(u,distance<.5&&origin?origin:p);
  else if(shell)power*=shell.enemy?.62:.95;
  // Artillery hurts everyone inside its circle at least as much as the rim of a grenade.
  if(shell?.floor)power=Math.max(power,shell.floor);
  damage(u,Math.ceil(power),p,!!shell||distance<=inner)
 }
 if(first){const {redraw}=blasting;blasting=null;if(redraw)refresh()}
 if(grenadeTrial&&!station.units.some(v=>v.enemy&&alive(v))&&station.units.some(v=>!v.enemy&&alive(v))){
  instructorLine(station,kids?'There you go! Great splash!':'There you go! Right over the wall.',4)
 }
 if(!visual){blastScenery(p,shell);reactToBlast(p,reach,shell?.tank?'tank':!shell&&origin?'grenade':'blast');hearNoise(p,shell?24.5:22.5);if(volley&&!volley.charred){volley.charred=true;charWall(p)}}
 illuminate(p.clone().addScaledVector(Y,.85),kids?0x66eeff:0xffb239,9,7,.16);
 if(kids)return balloonBurst(p,station);
 explosion(p,shell,station);
 report('blast',p)
}
// Everyone near a rocket's impact, except the man it struck, who took the full hit. Like a tank
// shell it spares its own side. Tanks only feel a rocket that hits them.
function rocketSplash(p,s){
 const {splash,core,radius}=weapons.rocket;
 for(const v of units){
  if(!alive(v)||v===s.struck||v.tank||v.enemy===s.u.enemy||v.station!==s.u.station)continue;
  const d=v.tower?p.distanceTo(v.p):D(p,v.p);
  if(d<radius&&clear(p,v.p,0,true))damage(v,Math.ceil(splash*clamp((radius-d)/(radius-core),0,1)),p,true)
 }
 reactToBlast(p,radius,'rocket')
}
const shock=new T.RingGeometry(.92,1,52);
// Witnesses remember a location, never a hidden shooter's coordinates.
// A burst has one location and a short memory, independent of sound volume.
const heardSites=[];
// A nearby blast overrides routine sound investigation, even for posted guards.
// Scatter from the impact without revealing the hidden attacker.
function reactToBlast(p,radius,cause){
 if(practice||ambush&&!phase||ridge.flight)return;
 startleNear(p,radius+13);if(D(p,toyTrain.p)<2.4)wreckTrain();
 const source=hunch(p);
 for(const u of units){
  if(!u.enemy||!alive(u)||u.actor||u.tank||u.fleeing||u.climb)continue;
  const d=D(u.p,p);
  if(d>radius+9||d>radius+1.5&&!sightline(sight(u),p,.01))continue;
  if(u.absorbed||clock<u.startled||d>radius+1.5)warn(u,source,.3);
  else{u.warned=null;react(u,source,true,p,cause)}
 }
}
function hearNoise(p,radius,shooter){
 if(!practice)startleNear(p,radius*.85);
 if(practice||!phase||ridge.flight||shooter?.enemy)return;
 for(let i=heardSites.length-1;i>=0;i--)if(heardSites[i].until<=clock)heardSites.splice(i,1);
 if(heardSites.some(site=>site.radius>=radius&&D(p,site.p)<6))return;
 const listeners=units.filter(u=>u.enemy&&alive(u)&&!u.tank&&!u.actor&&!u.aware&&!u.focus&&!u.fleeing&&!u.holdBack&&!u.watch&&!u.post&&!u.absorbed&&!u.investigate&&!u.contact&&!u.climb&&!suppressed(u)&&!(clock<u.heardUntil)&&D(u.p,p)<radius&&!canSee(u,p,shooter))
  .sort((a,b)=>D(a.p,p)-D(b.p,p)).slice(0,2);
 if(!listeners.length)return;
 heardSites.push({p:p.clone(),radius,until:clock+5});
 for(const [i,u] of listeners.entries()){
  const d=D(u.p,p);
  if(d<2)continue;
  const point=u.p.clone().lerp(p,Math.min(1,Math.min(6.5,d-1)/d));
  point.x+=(i?1:-1)*.47;
  if(offPost(u,point))continue;
  u.investigate={p:point,noise:true,at:clock+.46+i*.24,until:clock+6};
  u.heardUntil=clock+10;
  callOut(u,'heard',Math.random()<.5?'What was that?':'Did you hear that?',1)
 }
}
function alertWitnesses(victim){
 startleNear(victim.p,8);
 if(!phase)return;
 for(const u of units){
  if(!u.enemy||u.defender&&u.tank||!alive(u)||u===victim||u.aware||u.investigate)continue;
  if(D(u.p,victim.p)>visionRange(u)||!sightline(sight(u),sight(victim),.01))continue;
  if(outside(u)&&D(u.p,victim.p)<16){warn(u,hunch(victim.p),.35);continue}
  if(u.holdBack||u.watch||offPost(u,victim.p))continue;
  u.investigate={p:victim.p.clone(),at:clock+.32,until:clock+7}
 }
}
function investigate(u){
 const incident=u.investigate;
 if(!incident)return;
 const d=D(u.p,incident.p);
 if(incident.noise&&u.root.visible&&!incident.seen){
  incident.seen=true;
  if(!u.line||u.line.until<clock)callOut(u,'heard','What was that?',1)
 }
 if(u.aware||d<(incident.scatter?.24:1.65)||clock>=incident.until||u.watch||u.fleeing){
  if(incident.started)u.path=[];
  u.investigate=null;u.scan=1;return
 }
 if(clock<incident.at||incident.started)return;
 incident.started=true;
 u.slot=null;
 const stop=incident.p.clone().lerp(u.p,incident.scatter?0:1.1/d);
 u.path=route(u.p,stop);
 if(incident.noise){
  // Do not take a long detour around a cliff just to check a sound.
  let from=u.p,budget=8;
  for(let i=0;i<u.path.length;i++){
   budget-=D(from,u.path[i]);from=u.path[i];
   if(budget<0){u.path.length=i;break}
  }
 }
}
// Which way each of the falls lays him down.
const fallWays=[V(0,-1),V(1,.2).normalize(),V(-1,.05).normalize()];
function chooseFall(u){
 if(kids)return [189,62,2.1];
 if(u.rolled){
  // Away from the hull and toward its nearer track, by whichever fall needs the least turn.
  const {x,z,side}=u.rolled,a=Math.asin(clamp((tk(.91)-Math.abs(side))/.85,0,.95))*(side<0?-1:1),yaw=Math.atan2(x,z)+a;
  const turns=fallWays.map(v=>wrap(yaw-Math.atan2(v.x,v.z)-u.root.rotation.y)),i=turns.indexOf(turns.reduce((m,t)=>Math.abs(t)<Math.abs(m)?t:m));
  u.fallTurn={start:u.root.rotation.y,yaw:turns[i]};return falls[i]
 }
 const first=casualties++%falls.length;
 // Prefer a fall with room for the torso and head.
 for(const yaw of [0,.52,-.52,1.04,-1.04])for(let j=0;j<3;j++){
  const i=(first+j)%3;
  const dir=fallWays[i].clone().applyAxisAngle(Y,u.root.rotation.y+yaw);
  const end=u.p.clone().addScaledVector(dir,1.56);
  if(!clear(u.p,end,.39)||[.45,.95,1.45].some(d=>bagsAt(u.p.clone().addScaledVector(dir,d),.39)))continue;
  if(yaw)u.fallTurn={start:u.root.rotation.y,yaw};
  return falls[i]
 }
 return falls[first]
}
const fallPoints=[],fallVertex=new THREE.Vector3();
function guardFall(u){
 const walls=u.walls.filter(w=>!w.b.destroyed);
 if(!walls.length)return;
 // Only casualties within reach of cover need this pass. Clamp the
 // actual skinned silhouette to its original side of each nearby face.
 // Posing a vertex is the slow part, so every third one is posed, once for all faces.
 u.root.updateMatrixWorld(true);
 const q=fallVertex;let n=0,dx=0,dz=0;
 u.model.traverse(m=>{
  if(!m.isSkinnedMesh)return;
  const pose=poser(m);
  for(let i=0;i<m.geometry.attributes.position.count;i+=3){
   pose(i,q);
   fallPoints[n++]=q.x;fallPoints[n++]=q.y;fallPoints[n++]=q.z
  }
 });
 for(const {b,normal,limit,half} of walls){
  let move=0;
  for(let i=0;i<n;i+=3){
   const x=fallPoints[i]+dx,y=fallPoints[i+1],z=fallPoints[i+2]+dz,over=limit-x*normal.x-z*normal.z;
   // The ground lookup is slow too, so only vertices past the face reach it.
   if(over<=move||Math.abs((x-b.x)*normal.z-(z-b.z)*normal.x)>half||y>b.h+heightAt(x,z)+.04)continue;
   move=over
  }
  if(move>0){u.p.addScaledVector(normal,move);dx+=normal.x*move;dz+=normal.z*move}
 }
 if(dx||dz)u.root.updateMatrixWorld(true)
}
function fallWalls(u){
 const walls=[];
 for(const b of [...blocks,...ridge.works]){
  if(b.destroyed)continue;
  const x=u.p.x-b.x,z=u.p.z-b.z;
  const dx=b.side?x*b.side.x+z*b.side.z:x,dz=b.front?x*b.front.x+z*b.front.z:z;
  const edgeX=Math.abs(dx)-b.w/2,edgeZ=Math.abs(dz)-b.d/2;
  if(Math.max(edgeX,edgeZ)>1.85)continue;
  const across=edgeX>edgeZ;
  const normal=(across?b.side||V(1,0):b.front||V(0,1)).clone().multiplyScalar(Math.sign(across?dx:dz)||1);
  const limit=b.x*normal.x+b.z*normal.z+(across?b.w:b.d)/2+(b.kind==='sand'?.155:.075);
  walls.push({b,normal,limit,half:(across?b.d:b.w)/2+.07})
 }
 return walls
}
function retreat(u,from){
 if(u.tower||u.calling)return;
 leaveTruck(u);
 // Preserve the thrower's route and aim until the hands are free.
 if(u.toss){u.toss.retreatFrom=from.clone();return}
 cancelAid(u);u.yielding=null;
 const away=u.p.clone().sub(from);away.y=0;
 if(away.lengthSq()<.001)away.set(0,0,u.enemy?-1:1);
 away.normalize();
 u.watch=u.prone=false;u.hunker=0;u.react=null;u.forced=null;u.focus=null;u.investigate=null;u.slot=null;u.path=[];
 const candidates=[];
 for(const s of slots){
  if(s.b.destroyed)continue;
  const advance=s.p.clone().sub(u.p).dot(away),distance=D(u.p,s.p);
  if(advance<1||distance>8||!vacant(u,s)||!protection(s,from))continue;
  candidates.push({s,score:advance-distance*.72+(s.full?2:0)+(clear(u.p,s.p)?2:0)})
 }
 candidates.sort((a,b)=>b.score-a.score);
 for(const {s} of candidates.slice(0,4)){
  const path=route(u.p,s.p),last=path.at(-1);
  if(!last||D(last,s.p)>.55||path[0].clone().sub(u.p).dot(away)<-.4)continue;
  if(!last.equals(s.p)&&clear(last,s.p))path.push(s.p.clone());
  u.path=path;u.slot=s;break
 }
 if(!u.path.length){
  let best=0;
  for(const a of [0,.52,-.52,1,-1,1.45,-1.45]){
   const d=away.clone().applyAxisAngle(Y,a);
   for(let r=5.5;r>.45;r-=.5){
    const p=u.p.clone().addScaledVector(d,r);
    if((ambush||harbor?!insideMap(p.x,p.z):u.station?Math.abs(p.x-u.station.x)>7.5||Math.abs(p.z-u.station.z)>7.5:outOfPlay(p)>0)||!clear(u.p,p))continue;
    if(r*Math.cos(a)>best){best=r*Math.cos(a);u.path=[p]}
    break
   }
  }
 }
 u.retreatThreat=from.clone();
 u.fleeing=true;u.fleeUntil=clock+2.1;u.holdBack=true;u.scan=6;
 if(!u.enemy)refresh()
}
function fightingPosition(s,t){
 if(s.full&&!s.out)return false;
 const origin=s.out?s.p.clone().addScaledVector(s.out,.24):s.p;
 return protection(s,t.p)&&D(origin,t.p)<10.6&&sightline(origin,sight(t),.025)
}
// Only a blast has no point of impact. It leaves pieces, and so does a second one.
function tearLivestock(u,p){if(u.torn)return;u.torn=true;u.tear(p||u.p)}
// A blast tears one body apart or marks one wound at once. The rest wait their turn, one a frame.
let blasting=null;const afterBlast=[];
function blastWork(job){
 if(blasting?.busy)afterBlast.push(job);else{if(blasting)blasting.busy=true;job()}
}
function damage(u,power,source,heavy=false,forced=false,impact=null){
 // Nobody on the player's side gets hurt while a scene has the controls.
 if(insert&&!u.enemy)return;
 if(u.beast)return u.hurt(power,source);
 if(u.civilian){
  if(u.hp<=0)return;
  if(u.livestock){
   // They stand a lot of rifle fire. A blast is as deadly as to anyone.
   if(!impact)power*=u.max/100;
   u.hp=Math.max(0,u.hp-power);
   if(impact)spray(impact,kids,.92,source);
   if(!u.hp){
    u.fell=clock;u.side=source&&(source.x-u.p.x)*Math.cos(u.root.rotation.y)-(source.z-u.p.z)*Math.sin(u.root.rotation.y)<0?-1:1;
    if(!impact&&!kids)tearLivestock(u,source)
   }
   return
  }
  u.hp=Math.max(0,u.hp-power);u.flinch=clock+.45;
  if(!u.hp){u.root.rotation.x=-1.5;fieldLoss('A ranch hand was lost')}
  return
 }
 if(practice&&!u.station){
  if(u.dummy)return hitDummy(u,power);
  if(!u.rangeBlue&&!forced)return;
  if(u.hp>0&&power>=u.hp){if(u.rangeBlue)stopLane(u,7);else u.resetAt=clock+7}
 }
 if(u.hp<=0)return;
 if(source)u.shotAt=clock;
 // Rounds arrive with a point of impact. Blasts don't.
 if(u.role==='bazooka'&&source)power=Math.ceil(power*(impact?weapons.suit[1]:weapons.suit[0]));
 if(u.absorbed)startle(u,source);
 if(!practice&&u.enemy&&!u.actor){
  if(!u.tank&&!heavy&&source&&impact&&phase){if(power<u.hp)underFire(u,source);else warnNearby(u,source)}
  else alertWitnesses(u)
 }
 if(u.mech)conceptTanks.jolt(u,power,source);
 if(u.tank){u.hp-=godMode&&source?godDamage(u,power):power;if(u.hp<=0){if(u.enemy&&u.station?.manual)u.station.finish=clock;wreck(u)}else if(!u.enemy)refresh();return}
 if(!heavy&&source&&u.slot&&!u.slot.b.tank&&D(u.p,u.slot.p)<.28&&protection(u.slot,source)){
  if(!u.slot.full&&u.kneel>.6){
   // A high round that clears the lip and hits exposed shoulders does full damage.
   const high=impact&&impact.y-u.p.y>u.slot.b.h+.23;
   if(!high)power=Math.ceil(power*(u.lean>.6?.83:.72))
  }
 }
 if(!heavy&&source&&aloft(u))power=Math.ceil(power*u.tower.t.guard);
 markCombat(u);
 // The opening is a survival scene. Incoming fire can wound the hero down to half HP.
 if(ambush&&!phase&&u===ridge.hero)power=Math.min(power,u.hp-u.max/2);
 if(tutorial)power=trainingFloor(u,power);
 if(power<=0)return;
 if(godMode&&source)power=godDamage(u,power);
 const old=u.hp;
 u.hp-=power;
 if(clock-u.lastHit<=1.6)u.hitNotice=clock+1.25;
 u.lastHit=clock;
 if(u.recovery){interruptCigar(u);if(u.hp<=0)recover(u)}
 if(u.hp>0&&phase&&!u.post&&!u.rangeBlue){
  u.coverCheck=0;
  const danger=source||u.aware?.p||units.filter(v=>alive(v)&&v.enemy!==u.enemy).sort((a,b)=>D(u.p,a.p)-D(u.p,b.p))[0]?.p;
  if(old>=20&&u.hp<20&&danger&&!u.tower)retreat(u,danger);
  else if(danger){u.threat={p:danger.clone(),expires:clock+1.8}}
 }
 if(!u.enemy||u.station)refresh();
 const burst=heavy&&!kids&&u.hp<=0&&!u.rolled;
 const wound=impact||sight(u).clone().add(V(0,0,1.18+u.model.position.y));
 if(!impact&&source&&!burst){
  const toward=source.clone().sub(wound);toward.y=0;
  wound.addScaledVector(toward.normalize(),.24)
 }
 if(!burst&&!kids&&source){if(u.hp>0)blastWork(()=>{if(alive(u))markHit(u,wound)});else markHit(u,wound)}
 spray(wound,kids,burst?1.44:.92,source,u.station);
 if(u.hp<=0){if(u.role==='bazooka'&&u.mag)u.mag.visible=false;u.reload=null;u.selected=false;u.circle.visible=false;u.path=[];u.fall=0;u.slot=null;
  if((operation||ambush)&&u===ridge.hero)u.defeatAt=clock+1;
  if(u.enemy)operation?.drop?.(u.p);
  leaveTruck(u);cancelAid(u);dropFrag(u);clearHandset(u);u.impact=snapshot(u);if(u.toss)endThrow(u);
  if(burst){u.settled=true;blastWork(()=>{if(u.root.parent&&!u.shattered)breakApart(u,false,false,u.rent)});refresh();return}
  if(!kids&&detachHelmets&&!fixedHelmet(u))breakApart(u,true);
  clearHandset(u);fogObject(u.root);u.death=chooseFall(u);u.walls=fallWalls(u);restore(u);cigarette(u,false);refresh()}
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const Y=new T.Vector3(0,1,0),X=new T.Vector3(1,0,0);
function swivel(bone,rotation){
 const parent=bone.parent.getWorldQuaternion(new T.Quaternion());
 bone.quaternion.premultiply(parent.clone().invert().multiply(rotation).multiply(parent));
}
// The carbine's last vertex ring defines its muzzle in local space.
function socket(gun){
 if(kids){const tip=new T.Object3D();tip.name='Spout';tip.position.set(0,.081,.655);gun.add(tip);return tip}
 const pos=gun.geometry.attributes.position;
 gun.geometry.computeBoundingBox();
 const z=gun.geometry.boundingBox.max.z, rim=new T.Box3();
 for(let i=0;i<pos.count;i++)if(pos.getZ(i)>z-.0001)rim.expandByPoint(new T.Vector3().fromBufferAttribute(pos,i));
 const tip=new T.Object3D();tip.name='Muzzle';rim.getCenter(tip.position);gun.add(tip);return tip
}
const handling={
 reaction:.38, movingReaction:.58, gunnerSpread:.30,blueSpread:1.44,movingSpread:.145,
 standingSpread:.085, crouchSpread:.071
};
function toggleProne(){
 const scouts=chosen().filter(u=>u.role==='scout');
 if(planToggle('Prone','prone',scouts,u=>u.prone,toggleProne,.8))return;
 if(!scouts.length)return;
 const down=scouts.some(u=>!u.prone);
 for(const u of scouts){
  // A man already on his way keeps going, just lower or higher.
  if(!u.path.length){takeControl(u);u.focus=u.slot=null}
  u.prone=down;u.watch=down&&!u.path.length
 }
 refresh()
}
function overwatch(){
 const group=chosen().filter(v=>!v.tank);
 if(!group.length)return say('Select a rifleman first.');
 if(planToggle('Overwatch','watch',group,u=>u.watch&&!u.prone,overwatch,overwatchHold))return;
 const enabled=group.some(u=>!u.watch);
 if(grenading)cancelThrow();
 for(const u of group){
  takeControl(u);u.prone=false;u.watch=enabled;
  if(enabled){
   u.path=[];u.focus=null;
   if(u.slot&&D(u.slot.p,u.p)>.29)u.slot=null;
   if(practice&&u.station===drills[3])startDrill(u.station);
  }
 }
 speak(group[0],enabled?'Holding position.':'Moving out.',2.5);
 refresh()
}
// Auto Overwatch is each soldier's own switch. Until his is clicked he goes by the setting.
const autoOn=u=>u.autoWatch??autoWatch;
// With it on, anyone who has stood still for a second counts as being on
// Overwatch. It is not the same as `watch`: medics still treat, and nobody blocks a tank.
function resting(u){
 return (autoOn(u)||u.squadUp?.watch)&&!tutorial&&!u.enemy&&!u.tank&&u.role!=='butler'&&!u.path.length&&clock-u.stillAt>1&&
  !(u.fleeing||u.holdBack||u.yielding||u.aid||u.climb||u.tower||u.toss||u.recovery||u.stationJob||u.slot&&(u.slot.escort||u.slot.full&&!u.slot.out))
}
const onWatch=u=>u.watch||resting(u);
function toggleAutoWatch(){
 const group=chosen().filter(u=>!u.tank&&u.role!=='butler');
 if(tutorial||!group.length)return;
 if(planToggle('Auto Overwatch','autoWatch',group,autoOn,toggleAutoWatch))return;
 const on=group.some(u=>!autoOn(u));
 for(const u of group)u.autoWatch=on;
 refresh()
}
// Combat stance. On Hold Fire, a unit shoots at what it is ordered to, or at anyone
// for a few seconds after being hit or narrowly missed.
const returnTime=6;
// A squad answers as one: a shot at any of them lets them all shoot back.
const holding=(u,t)=>u.passive&&t!==u.focus&&!squadmates(u).some(v=>clock-v.shotAt<returnTime);
function toggleReturnFire(){
 const group=chosen().filter(u=>u.role!=='butler');
 if(tutorial||!group.length)return;
 if(planToggle('Hold Fire','passive',group,u=>u.passive,toggleReturnFire))return;
 const on=group.some(u=>!u.passive);
 for(const u of group){
  u.passive=on;if(!on)continue;
  if(u.pursuing&&u.path===u.pursuing)u.path=[];
  u.focus=u.pursuing=null
 }
 speak(group[0],on?'Holding fire.':kids?'Splash away!':'Weapons free.',2.5);refresh()
}
// Count each passing round once per soldier, using only the segment it
// actually travelled before terrain, armor or a body stopped it.
const suppressionDuration=1.35;
// Medics keep their heads down while anyone is shooting close by.
function gunfire(u){for(const v of units)if(v.role==='medic'&&alive(v)&&D(v.p,u.p)<13)v.alarm=clock+2.8}
function suppressed(u){return clock<u.suppressedUntil}
function suppressAlong(s,a,b){
 const delta=b.clone().sub(a),length2=delta.lengthSq();
 if(!length2)return;
 for(const v of units){
  if(!alive(v)||v.tank||v.dummy||v.actor||v.rangeBlue||v.enemy===s.u.enemy||v.station!==s.u.station||s.passed?.has(v))continue;
  const center=sight(v).clone().addScaledVector(Y,1.18+v.model.position.y);
  const k=clamp(center.clone().sub(a).dot(delta)/length2,0,1);
  const near=a.clone().addScaledVector(delta,k);
  if(near.distanceToSquared(center)>1.55**2||!clear(near,center,0,true)||armorHit(near,center,s.u,v))continue;
  (s.passed??=new Set()).add(v);v.shotAt=clock;
  if(clock-v.lastRound>.52)v.pressure=0;
  v.lastRound=clock;v.pressure=(v.pressure||0)+1;
  if(v.pressure<3)continue;
  if(!suppressed(v))v.cd=Math.max(v.cd,.32);
  v.suppressedUntil=clock+suppressionDuration;
  if(v.enemy)react(v,s.u.p,false)
 }
}
const movingArc=95*Math.PI/180;
function bearing(u,t){
 return wrap(Math.atan2(t.p.x-u.p.x,t.p.z-u.p.z)-u.root.rotation.y)
}
function acquire(u,t,moving,dt){
 if(u.aware!==t){
  u.aware=t;
  u.reaction=t?(suppressed(u)?.35:0)+(moving?(u.role==='engineer'?.14:handling.movingReaction):handling.reaction):0
 }
 u.reaction=onWatch(u)&&!suppressed(u)?0:Math.max(0,u.reaction-dt);
 return u.reaction>0?null:t
}
const turnRate=16.5;
function face(u,yaw,dt){
 const diff=wrap(yaw-u.root.rotation.y);
 let step=0;
 if(u.tank){
  // Tracks bite and let go gradually, so the hull eases into and out of a turn.
  const goal=Math.sign(diff)*Math.min(u.kind?.turn||2.1,Math.sqrt(2*5.5*Math.abs(diff)));
  u.yawSpeed=(u.yawSpeed||0)+clamp(goal-(u.yawSpeed||0),-dt*7,dt*7);
  step=u.yawSpeed*dt;if(Math.abs(step)>=Math.abs(diff)&&step*diff>=0){step=diff;u.yawSpeed=0}
 }
 else{
  // Ramp up from the current velocity, then brake within the remaining
  // angle. Short substeps keep small corrections smooth at low frame rates.
  let speed=u.yawSpeed||0;
  const n=Math.max(1,Math.ceil(dt*120)),h=dt/n;
  for(let i=0;i<n;i++){
   const left=diff-step;
   const goal=Math.sign(left)*Math.min(turnRate,Math.sqrt(2*220*Math.abs(left)));
   const next=speed+clamp(goal-speed,-290*h,290*h);
   const delta=(speed+next)*.5*h;
   if(Math.abs(left)<.0001||delta*left>0&&Math.abs(delta)>=Math.abs(left)){
    step=diff;speed=0;break
   }
   step+=delta;speed=next
  }
  u.yawSpeed=speed
 }
 u.root.rotation.y+=step;
 u.pivot+=Math.abs(step)*3.7;
 u.turnSpeed+=(step/Math.max(dt,.0001)-u.turnSpeed)*Math.min(1,dt*14);
 return diff-step
}
function kickDuration(u){return machineGun(u)?.042:.133}
function pose(u,t,moving,dt){
 u.posed=clock;
 if(!wholePose(u))mendPose(u);
 aimPose(u,t,moving,dt);
 if(u.absorbed&&!moving)absorbedPose(u,b=>{if(!u.rest.has(b))u.rest.set(b,b.quaternion.clone());return b});
 if(u.perch&&!t&&!u.reload&&!u.toss&&!u.aid&&!u.climb&&!u.repairing){
  const k=u.perch.phase,swat=smooth((k-.38)/.19)*(1-smooth((k-.68)/.2));
  const remember=b=>{if(!u.rest.has(b))u.rest.set(b,b.quaternion.clone());return b};
  const turn=smooth((k-.21)/.18)*(1-smooth((k-.65)/.22));
  remember(u.bones.head).rotateY(-.62*turn).rotateZ(-.16*swat);
  const hand=worldPos(u.bones['upper_arm.R']).add(V(-.28*smooth((k-.54)/.14),.12,.16).applyQuaternion(u.root.quaternion));
  reachLeft(u,remember,hand,swat)
 }
 if(u.stagger>clock){
  const f=(u.stagger-clock)/.42,k=Math.sin(Math.PI*f)*f;
  if(!u.rest.has(u.spine))u.rest.set(u.spine,u.spine.quaternion.clone());
  swivel(u.spine,new T.Quaternion().setFromAxisAngle(X.clone().applyQuaternion(u.root.quaternion),-.48*k));
  u.model.position.y-=.21*k
 }
 // Apply the visual impulse after aiming so the solver never chases recoil.
 if(!u.recoil)return;
 const r=u.recoil,mg=machineGun(u),k=mg?35:22;
 const decay=Math.exp(-k*dt),v=r.speed+k*r.back;
 r.back=(r.back+dt*v)*decay;r.speed=(r.speed-k*dt*v)*decay;
 if(r.back<.0002&&Math.abs(r.speed)<.01){u.recoil=null;return}
 const chest=u.bones.chest;
 // The arms yield a little farther than the torso as the stock seats.
 const dir=u.muzzle.getWorldDirection(new T.Vector3());
 u.recoilRest=[chest,u.bones['upper_arm.R'],u.bones['upper_arm.L']].map(b=>{
  const rest=b.position.clone(),local=dir.clone().applyQuaternion(b.parent.getWorldQuaternion(new T.Quaternion()).invert());
  b.position.addScaledVector(local,-r.back*(b===chest?.72:.34));
  return [b,rest]
 });
 if(!u.rest.has(u.spine))u.rest.set(u.spine,u.spine.quaternion.clone());
 swivel(u.spine,new T.Quaternion().setFromAxisAngle(X.clone().applyQuaternion(u.root.quaternion),-.26*r.back))
}
// Seated on a bench: knees bent, back straight, weapon across the lap.
function seatPose(u,remember){
 const {k,stoop=0,recline=0}=u.seat,axis=X.clone().applyQuaternion(u.root.quaternion),bend=(b,a)=>swivel(remember(b),new T.Quaternion().setFromAxisAngle(axis,a));
 // The Commander is taller than the rest. He sinks until his hips are where theirs would be.
 u.model.position.y=-(u.seat.drop+.89*(u.model.scale.y-1))*k;
 bend(u.spine,(.34*Math.sin(Math.PI*k)+.03-recline)*k+.5*stoop);bend(u.bones.neck,(.8*recline-.05)*k-.3*stoop);
 for(const side of ['L','R']){bend(u.bones['thigh.'+side],-1.47*k-.38*stoop);bend(u.bones['shin.'+side],1.5*k+.7*stoop);bend(u.bones['foot.'+side],-.03*k-.32*stoop)}
 u.model.position.y-=.07*stoop;if(k<=0)return;
 const gun=u.carbine,rest=u.seat.gun??={p:gun.position.clone(),q:gun.quaternion.clone()};
 gun.position.copy(rest.p);gun.quaternion.copy(rest.q);u.root.updateMatrixWorld(true);
 // Muzzle to the left and a little up, clear of the door.
 const lap=u.p.clone().add(new T.Vector3(-.2,.73,.3).multiply(u.model.scale).applyQuaternion(u.root.quaternion));
 const across=u.root.getWorldQuaternion(new T.Quaternion()).multiply(new T.Quaternion().setFromEuler(new T.Euler(-.16,1.42,.25,'YXZ')));
 const at=gun.getWorldPosition(new T.Vector3()).lerp(lap,k),turn=gun.getWorldQuaternion(new T.Quaternion()).slerp(across,k);
 gun.position.copy(gun.parent.worldToLocal(at));gun.quaternion.copy(gun.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(turn));gun.updateMatrixWorld(true);
 reachLeft(u,remember,localPoint(gun,V(.03,.34,.06)),k,V(.8,-.2,-.6));reachLeft(u,remember,localPoint(gun,V(-.03,-.05,-.02)),k,V(-.8,-.2,-.6),'R')
}
function aimPose(u,t,moving,dt){
 const remember=b=>{if(!u.rest.has(b))u.rest.set(b,b.quaternion.clone());return b};
 u.kick=Math.max(0,(u.kick||0)-dt);
 const peek=corner(u);
 u.raise=clamp((u.raise||0)+(t||onWatch(u)||peek?dt:-dt),0,.133);
 sample(u,moving,remember);
 if(u.seat){seatPose(u,remember);return}
 if(u.stationJob&&!moving){(u.stationJob.own?relayPose:operation.workPose)(u,remember);return}
 if(u.press&&!moving){
  const k=u.press.k;u.model.position.y=0;u.carbine.visible=k<.08;
  swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(X.clone().applyQuaternion(u.root.quaternion),.12*k));
  reachLeft(u,remember,worldPos(u.press.grip),k,V(-.8,-.2,-.6),'R');return
 }
 if(cargo.runner===u&&cargo.elapsed){supplyPose(u,remember);return}
 if(u.climb){clearHandset(u);climbPose(u,remember);return}
 if(u.tower&&(u.tower.rungs||u.tower.hold)){clearHandset(u);if(ladderPose(u,remember))return}
 const busy=!!(t||u.aware||u.kick||suppressed(u)||clock-u.lastHit<1.6||clock-u.lastRound<1.6||clock-u.lastCombat<1.6);
 const bones=u.bones;stance(u,t,dt,moving,remember);
 if(u.openCase&&!u.openCase.dock){
  const {g,t,low}=u.openCase,k=smooth(t/.42)*(1-smooth((t-.94)/.28));
  u.carbine.visible=k<.12;
  swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(X.clone().applyQuaternion(u.root.quaternion),(low?.64:.29)*k));
  reachLeft(u,remember,localPoint(g.userData.lid,V(0,.52,.08)),k,V(-.8,0,-1),'R');return
 }
 if(u.repairing){
  const c=u.repairing,k=smooth(u.kneel);
  swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(X.clone().applyQuaternion(u.root.quaternion),.23*k));
  reachLeft(u,remember,worldPos(c.grip),k,V(-.8,0,-1),'R');
  reachLeft(u,remember,V(c.x-1,c.z+.22,1.14),k);
  return
 }
 if(!kids&&u.kneel<.5&&(u.gait||0)<1)standPose(u,remember,1-smooth(u.kneel*2));
 u.gait=(u.gait||0)+clamp((moving?1:0)-(u.gait||0),-6*dt,5*dt);
 u.ease=clamp((u.ease||0)+(strolling(u)?4*dt:-4*dt),0,1);
 if(u.gait){
  // The long, loose stride tightens as the rifle comes up to fire.
  const up=smooth(u.raise/.133);
  if(!kids)runPose(u,remember,smooth(u.gait)*(1-u.kneel),t?up:0);
  const k=u.gait*(1-u.kneel)*(t||u.aid?.elapsed||u.reload ? .38 : 1);
  if(kids){
  const phase=u.step*Math.PI*2,roll=Math.sin(phase),twist=Math.cos(phase);
  const bend=(b,x,y,z)=>swivel(remember(b),new T.Quaternion().setFromEuler(new T.Euler(x*k,y*k,z*k)).premultiply(u.root.quaternion).multiply(u.root.quaternion.clone().invert()));
  bend(u.spine,.16+.025*Math.sin(2*phase),.087*twist,.052*roll);
  bend(bones.chest,.034,.048*twist,-.018*roll);
  bend(bones.neck,-.119,-.088*twist,-.032*roll)
  }else carryPose(u,remember,k,dt,1-(t?.95:.45)*up)
 }else u.push=u.bank=0,u.lastPace=u.pace||0;
 if(u.role==='butler')return butlerPose(u,t,remember);
 if(ridge.flight&&u===ridge.hero){
  const duck=smooth((ridge.flight.t-7.55)/.72);
  const axis=X.clone().applyQuaternion(u.root.quaternion);
  swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(axis,.52*duck));
  swivel(remember(bones.neck),new T.Quaternion().setFromAxisAngle(axis,.14*duck));
 }escortPose(u,moving,dt,remember);
 lean(u,u.rearAim?u.slot:u.sheltered?peek:null,dt,remember,busy,!!t);
 if(!moving&&u.kneel<.05&&Math.abs(u.turnSpeed)>.03){
  // Each foot takes a short step while the other leg carries the weight.
  const amount=Math.min(1,Math.abs(u.turnSpeed)/turnRate);
  const across=X.clone().applyQuaternion(u.root.quaternion);
  for(const [side,sign] of [['L',1],['R',-1]]){
   const lift=Math.max(0,Math.sin(u.pivot)*sign)*amount;
   const leg=remember(bones['thigh.'+side]);
   swivel(leg,new T.Quaternion().setFromAxisAngle(Y,-.15*sign*Math.cos(u.pivot)*u.turnSpeed/turnRate));
   swivel(leg,new T.Quaternion().setFromAxisAngle(across,-.32*lift));
   swivel(remember(bones['shin.'+side]),new T.Quaternion().setFromAxisAngle(across,.62*lift));
   swivel(remember(bones['foot.'+side]),new T.Quaternion().setFromAxisAngle(across,-.3*lift))
  }
 }
 if(sidearm(u)&&!kids){
  u.handset?.ready();
  pistolGrip(u,remember);
  // Only the medic carries a radio.
  if(u.role!=='medic');
  else if(u.reload||u.aid?.elapsed)clearHandset(u);
  else if(radioIdle(u,remember,dt,!busy&&!u.aid&&!moving&&!u.path.length&&!u.watch&&!u.kneel&&!u.slot))return;
  if(!u.reload)u.bolt.position.z=-.046*u.kick/kickDuration(u)
 }
 if(u.role==='engineer'&&!kids&&!u.enemy){
  if(u.reload||u.cycle||u.building)clearHandset(u);
  else if(radioIdle(u,remember,dt,!busy&&!moving&&!u.path.length&&!u.watch&&!u.kneel&&!u.slot&&!u.stationJob&&!u.repairing&&!u.openCase))return
 }
 idleMotion(u,!busy&&!u.aid&&!u.reload&&!peek&&!moving&&!u.path.length&&!onWatch(u)&&(!u.kneel||u.sheltered)&&Math.abs(u.turnSpeed)<.05,dt,remember);
 if(operation||ambush||practice||creek||layout)fieldPose(u,remember);
 if(u.building){buildPose(u,remember);return}
 if(u.role==='bazooka'&&!kids){
  bazookaPose(u,remember);
  if(u.reload)return
 }
 if(u.cycle)cycleShotgun(u);
 if(u.foreEnd&&(!u.reload||u.cycle)){
  const hand=bones['hand.R'];
  if(moving){
   const hip=worldPos(hand).addScaledVector(Y,-.115);
   reachLeft(u,remember,hip,1,V(-.8,0,-1),'R')
  }
  // When the fore-end is past the left arm's reach, the gun comes back to it.
  const fore=()=>localPoint(u.foreEnd,V(.051,-.052,-.012)),[s,j,w]=['upper_arm.L','forearm.L','hand.L'].map(n=>worldPos(bones[n])),way=s.clone().sub(fore()),over=way.length()-.98*(s.distanceTo(j)+j.distanceTo(w));
  if(over>0)reachLeft(u,remember,worldPos(hand).addScaledVector(way.normalize(),over),1,V(-.8,0,-1),'R');
  reachLeft(u,remember,fore(),1)
 }
 // His arms are shorter than the clip's, so a hand that should be on the fore-end is brought to it.
 if(u.federation&&!u.reload&&/rifle|gun/.test(u.carbine.name)&&!u.foreEnd){const fore=localPoint(u.carbine,V(.064,.217,-.03));reachLeft(u,remember,fore,1-smooth((fore.distanceTo(worldPos(bones['hand.L']))-.16)/.1))}
 if(u.reload){reloadPose(u,remember);return}
 if(u.recovery)cigarPose(u,remember);
 const target=t?V(sight(t).x,sight(t).z,t.p.y+(t.aimHeight??(1.22+t.model.position.y+.35*(t.kneel||0)-.52*(t.flat||0)))):null;
 // The ready pose points 34 degrees off the stride axis. Measure the
 // running arc from the stride, then compensate for the rig when aiming.
 const angle=t?bearing(u,t):0;
 const tracking=t&&(moving?Math.abs(angle)<=movingArc:Math.abs(wrap(angle-.59))<1.02);
 const offset=t&&(!moving||tracking)?wrap(angle-.59):0;
 const lead=moving?clamp(offset*.65,-1.42,1.42):clamp(offset,-.53,.53);
 const turn=dt*(moving?4:3);
 u.twist+=clamp(lead-u.twist,-turn,turn);
 // Share wide turns with the hips while keeping both legs on course.
 const hip=u.twist-clamp(u.twist,-.85,.85);
 if(hip){
  swivel(remember(bones.pelvis),new T.Quaternion().setFromAxisAngle(Y,hip));
  const back=new T.Quaternion().setFromAxisAngle(Y,-hip);
  for(const side of ['L','R'])swivel(remember(bones['thigh.'+side]),back)
 }
 swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(Y,u.twist-hip));
 u.gaze=(u.gaze||0)+clamp(clamp(offset-u.twist,-.32,.32)-(u.gaze||0),-dt*4,dt*4);
 swivel(remember(bones.head),new T.Quaternion().setFromAxisAngle(Y,u.gaze));
 if(tracking&&u.kick>0){remember(bones.chest).quaternion.premultiply(u.trim);return}
 if(!tracking||u.raise<.133){
  u.trim.rotateTowards(new T.Quaternion(),dt*3.8);
  remember(bones.chest).quaternion.premultiply(u.trim);return
 }
 // Converge on the target around the chest pivot, since the muzzle moves
 // as the shoulders swing. Limit angular speed while running and turning.
 const chest=remember(bones.chest);
 const start=chest.quaternion.clone();
 const close=D(u.p,t.p)<4;
 const pivot=close&&chest.getWorldPosition(new T.Vector3());
 for(let i=0;i<(close?2:3);i++){
  const tip=u.muzzle.getWorldPosition(new T.Vector3());
  const dir=u.muzzle.getWorldDirection(new T.Vector3());
  // At short range the muzzle can swing past the target. Rotate the
  // point on the barrel axis at the target's radius about the chest.
  if(close){
   const r=tip.sub(pivot),along=r.dot(dir);
   const travel=Math.sqrt(Math.max(0,pivot.distanceToSquared(target)-r.lengthSq()+along*along))-along;
   const aim=r.addScaledVector(dir,travel).normalize();
   swivel(chest,new T.Quaternion().setFromUnitVectors(aim,target.clone().sub(pivot).normalize()));
   continue
  }
  const wanted=target.clone().sub(tip).normalize();
  swivel(chest,new T.Quaternion().setFromUnitVectors(dir,wanted))
 }
 // Scaled rigs can leave the world-to-chest correction slightly non-unit.
 // rotateTowards then rounds a small remaining angle to zero at high FPS.
 const correction=chest.quaternion.clone().multiply(start.clone().invert()).normalize();
 u.trim.normalize().rotateTowards(correction,dt*5.6).normalize();
 chest.quaternion.copy(start).premultiply(u.trim);
 const a=u.muzzle.getWorldPosition(new T.Vector3());
 const dir=u.muzzle.getWorldDirection(new T.Vector3());
 const delta=target.sub(a),along=dir.dot(delta);
 const aligned=close?along>-.72&&delta.lengthSq()-along*along<.055**2:dir.dot(delta.normalize())>.9997;
 if((!peek||!peek.full||peek.b.tank||u.lean>.72)&&!u.reaction&&u.cd<=0&&aligned){
  // Do not let a weapon extending through nearby cover bypass it.
  const shoulder=u.bones["upper_arm.R"].getWorldPosition(new T.Vector3());
  if(u.role==='scout'&&!moving){
   if(u.kneel>0&&u.kneel<1||u.prone&&u.flat<1)return;
   if(!scoutLane(u,t,a.y-u.p.y)){if(u.prone&&!u.enemy)callOut(u,'lane','No clear shot from down here.',6);else balk(u,t);return}
  }
  if(operation||practice||ambush||layout){
   const end=a.clone().addScaledVector(dir,close?Math.max(0,along):a.distanceTo(t.p));
   const obstruction=armorHit(shoulder,a,u,t)||!u.forced&&armorHit(a,end,u,t);
   if(obstruction){
    if(obstruction.tank===u.slot?.b.tank)clearEscortLane(u,t,shoulder,a,end);
    balk(u,t);return
   }
  }
  for(let i=1;i<=12;i++){
   const q=shoulder.clone().lerp(a,i/12),b=hit(q.x,q.z,0);
   if(b&&b!==t.b&&!b.wire&&b.h+heightAt(q.x,q.z)>q.y){balk(u,t);return}
  }
  fire(u,t,a,dir,dt,close?Math.min(0,along-.15):0)
 }
}
function baseSpread(u){
 if(u.sure)return 0;
 if(u.watch&&u.prone)return .043;
 if(u.moving&&u.role==='engineer')return .09;
 if(u.moving&&u.role==='scout')return .36;
 if(u.moving&&(u.slot?.escort||u.role!=='commander'))return u.role==='gunner'?handling.gunnerSpread:handling.movingSpread;
 return T.MathUtils.lerp(handling.standingSpread,handling.crouchSpread,smooth(u.kneel||0))
}
// A round fired up or down a tower travels farther than its distance on the map.
const reachFor=(u,t)=>aloft(u)||t?.tower?1.7:1;
function fire(u,t,a,dir,dt=0,contactOffset=0){
 if(!u.enemy&&t?.enemy)shotAt(t,u);
 if(u.station?.matched||tutorial&&u.station===drills[6])u.firstShot??=clock;
 if(practice&&u.station===drills[3]&&!u.enemy)u.station.first??=clock-u.station.contact;
 u.kick=kickDuration(u);u.balked=null;
 if(!kids&&!sidearm(u)){
  u.recoil??={back:0,speed:0};
  u.recoil.speed+=u.foreEnd?3.8:machineGun(u)?2.65:2.4
 }
 let spread=baseSpread(u)*(u.enemy&&!battle?handling.blueSpread:1);
 if(suppressed(u))spread+=.19;
 if(u.station?.duel)spread=.02;
 // Spread perpendicular to the line of fire, independent of map heading.
 dir.applyAxisAngle(Y,(rand()-.5)*spread);
 dir.y+=(rand()-.5)*spread*.5;
 // Demonstration fire goes wide of the man and never runs dry.
 if(u.station?.duel){dir.applyAxisAngle(Y,(rand()<.5?-1:1)*(.07+.05*rand()));u.ammo=Math.max(u.ammo,weapons.burst+1)}
 // If the muzzle overlaps a target, start collision sampling inside the barrel.
 const origin=contactOffset?a.clone().addScaledVector(dir,contactOffset):a;
 let m=prop(origin.x,origin.z,origin.y,.037,.63,.037,0xffdd66);m.material=glow;m.lookAt(a.clone().add(dir));dir.normalize();m.geometry=tracer;
 if(kids){m.geometry=ball;m.scale.set(.103,.103,.59);m.material=waterMat}
 if(!u.enemy&&!(clock<u.nextNoise)){
  hearNoise(u.p,sidearm(u)?19:machineGun(u)?21.5:20.5,u);
  u.nextNoise=clock+1.2
 }
 gunfire(u);
 if(u.enemy&&!practice&&!(clock<u.nextNoise)){startleNear(u.p,16);u.nextNoise=clock+.8}
 if(u.role==='bazooka'){
  if(!kids){m.geometry=pole;m.scale.set(.086,.31,.086);m.rotateX(Math.PI/2);m.material=colors[iron];muzzleFlash(u,u.muzzle);smallArmsSmoke(u,a)}
  shots.push({m,u,forced:u.forced,v:dir.multiplyScalar(32),ttl:Math.max(18,unitRange(u)+1)/32*reachFor(u,t),rocket:true});
  report('grenade',a);u.ammo=0;startReload(u);if(u.station===drills[10])u.focus=null;return
 }
 if(u.role==='engineer'){
  const start=u.p.clone();
  for(let i=0;i<8;i++){
   const pellet=i?m.clone():m,theta=i*2.4,r=.073*Math.sqrt(i/7);
   const v=dir.clone().applyAxisAngle(Y,r*Math.cos(theta));v.y+=r*Math.sin(theta);
   pellet.scale.setScalar(kids?.07:.024);pellet.scale.z=.19;
   if(i)scene.add(pellet);
   shots.push({m:pellet,u,forced:u.forced,v:v.normalize().multiplyScalar(weapons.bullet),ttl:10.3/weapons.bullet*reachFor(u,t),pelletOrigin:start})
  }
  if(!kids){muzzleFlash(u,u.muzzle);smallArmsSmoke(u,a);u.cycle={start:clock}}
  report(kids?'rifle':'shotgun',a);u.cd=1.55;
  if(!--u.ammo)startReload(u);
  return
 }
 ejectCase(u,dir);
 shots.push({m,u,forced:u.forced,v:dir.multiplyScalar(weapons.bullet),ttl:Math.max(16,unitRange(u)+1)/weapons.bullet*reachFor(u,t)});report(u.role==='scout'&&!kids?'dmr':machineGun(u)?'gunner':sidearm(u)?'medic':'rifle',a);
 if(!kids){muzzleFlash(u,u.muzzle);smallArmsSmoke(u,a)}
 u.ammo--;
 if(!u.ammo){startReload(u);return}
 const interval=machineGun(u)?((capacity(u)-u.ammo)%weapons.burst?weapons.gap:weapons.pause):weapons.delay[battle?2:u.enemy?1:0]+rand()*weapons.jitter;
 u.cd=interval*(u.role==='scout'?weapons.scoutPace:1)*(suppressed(u)?1.45:1)+(u.cd>=-dt?Math.min(u.cd,0):0);
}
const waterMat=new T.MeshBasicMaterial({color:0x4ceaff});
const tracer=box.clone().translate(0,0,-.5);
let glow=new T.MeshBasicMaterial({color:0xffe8a4});
// Each usable edge has a set of shared firing positions and an outward normal.
const slots=[];
function coverSlots(list){for(const b of list){
 if(b.h<.54||b.natural||b.wire||b.door)continue;
 for(const axis of ['x','z'])for(const side of [-1,1]){
  const full=b.h>1.35,along=axis==='x'?b.d:b.w;
  if(along<.65)continue;
  const count=Math.max(1,Math.floor(along/.94));
  for(let i=0;i<count;i++){
   const end=count>1&&(i===0||i===count-1);
   const offset=end?(i===0?-1:1)*(along/2-.065):along*((i+.5)/count-.5);
   const out=b.tree?(axis==='x'?V(0,side):V(side,0)):end?(axis==='x'?V(0,Math.sign(offset)):V(Math.sign(offset),0)):null;
   const normal=axis==='x'?V(side,0):V(0,side);
   const p=V(b.x,b.z).addScaledVector(normal,(axis==='x'?b.w:b.d)/2+(full?.36:.39));
   p[axis==='x'?'z':'x']+=offset;
   p.y=heightAt(p.x,p.z);if(!hit(p.x,p.z,.3)&&!houseAt(p))slots.push({b,p,normal,full,out})
  }
 }
}}
coverSlots(blocks);
// The end slots let the upper body clear a corner while feet stay inside.
function corner(u){
 return u.slot?.out&&!u.slot.center&&!u.path.length&&D(u.p,u.slot.p)<.15?u.slot:null
}
function sight(u){return u.exposed||u.p}
function lean(u,slot,dt,remember,busy,aiming){
 const d=slot?.out;
 if(slot!==u.peekSlot){
  u.peekSlot=slot;u.peeking=true;u.peekAt=clock+1.9+Math.random()*1.6
 }
 if(slot&&busy)u.peekAt=clock+1.2;
 if(slot&&!busy&&clock>=u.peekAt){
  u.peeking=!u.peeking;u.peekAt=clock+(u.peeking?1.8+Math.random()*2:slot.full?.6+Math.random()*.75:1.5+Math.random()*1.3)
 }
 // Outside escorts can lean around the hull while advancing. The idle scan must
 // never interrupt a burst or expose someone ducking under fire.
 const amount=slot&&!u.reload&&(u.rearAim||!slot.escort&&(busy?slot.full&&!slot.b.tank&&(aiming||u.aware||!(clock-u.lastHit<1.6)&&!suppressed(u)):u.peeking));
 if(slot)u.lowPeek=!u.rearAim&&(!slot.full||!!slot.b.tank);
 const duration=u.lowPeek?(amount?.86:.72):.25;
 u.lean=clamp((u.lean||0)+(amount?1:-1)*dt/duration,0,1);
 u.exposed=null;
 if(!u.lean)return;
 if(d)u.out=d;
 const k=smooth(u.lean);
 const axis=Y.clone().cross(u.out);
 const tilt=(bone,a)=>swivel(remember(bone),new T.Quaternion().setFromAxisAngle(axis,a*k));
 if(u.lowPeek){
  // The planted knee is the anchor. Look first, then follow with the shoulders.
  const lead=smooth(u.lean*1.45),follow=smooth((u.lean-.13)/.87);
  const scan=busy?0:(.12+.065*Math.sin(clock*1.65+u.seed))*lead;
  const side=u.out.dot(X.clone().applyQuaternion(u.root.quaternion));
  swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(axis,.205*follow));
  tilt(u.bones.chest,.065);
  swivel(remember(u.bones.neck),new T.Quaternion().setFromAxisAngle(axis,.12*lead-.22*follow));
  swivel(remember(u.bones.head),new T.Quaternion().setFromAxisAngle(Y,side*scan));
 }else{
 // Transfer weight over the outside boot before bending at the waist.
 const shift=u.out.clone().applyQuaternion(u.root.quaternion.clone().invert());
 u.bones.pelvis.position.addScaledVector(shift,.145*k);
 for(const side of ['L','R']){
  tilt(u.bones['thigh.'+side],.19);tilt(u.bones['foot.'+side],-.19)
 }
 // The right shoulder needs extra reach on the left side of the hull.
 const reach=u.rearAim&&slot.side>0?.44:0;
 tilt(u.spine,.49+reach*.45);tilt(u.bones.chest,-.22+reach*.55);tilt(u.bones.neck,-.15-reach*.7);
 }
 if(slot){
  u.exposed=u.bones.chest.getWorldPosition(V(0,0));u.exposed.y=u.p.y
 }
}
function protection(slot,from){
 // The threat ray must cross this edge inside its endpoints.
 const {p,b,normal:n}=slot;
 const dir=from.clone().sub(p),approach=-dir.dot(n);
 if(b.sand){
  if(approach<=.25)return false;
  const cross=p.clone().addScaledVector(dir,.93/approach);
  return b.row.some(v=>!v.destroyed&&bagDistance(v,cross)<=.001)
 }
 if(b.tank)return approach>2&&dir.dot(slot.out)<.15;
 const gap=slot.full?.36:.39;
 if(approach<=gap)return false;
 const cross=p.clone().addScaledVector(dir,gap/approach);
 if(b.row)return b.row.some(v=>!v.destroyed&&Math.abs(cross.x-v.x)<=v.w/2+.015&&Math.abs(cross.z-v.z)<=v.d/2+.015);
 return Math.abs(cross.x-b.x)<=b.w/2+.015&&Math.abs(cross.z-b.z)<=b.d/2+.015
}
function vacant(u,s,mates){
 return !units.some(v=>v!==u&&!mates?.includes(v)&&v.hp>0&&(v.slot===s||D(s.p,v.p)<.83))
}
function chooseCover(u,near,radius,enemy,wall,edge,reserved,mates){
 let best,score=Infinity;
 for(const s of slots){
  if(s.b.destroyed)continue;
  const d=D(s.p,near);
  if(reserved?.has(s)||d>radius||wall&&wall!==s.b&&!wall.row?.includes(s.b)||edge&&edge.dot(s.normal)<.99||!vacant(u,s,mates))continue;
  // A ground order beside a building should stay put until a threat appears.
  if(!wall&&!enemy&&s.full&&!u.enemy)continue;
  if(enemy&&!fightingPosition(s,enemy))continue;
  if(!wall&&!clear(u.p,s.p))continue;
  const cost=d+(enemy?Math.max(0,D(s.p,enemy.p)-D(u.p,enemy.p))*1.4:0)+(wall?D(u.p,s.p)*.075:0);
  if(cost<score){score=cost;best=s}
 }
 return best
}
// A parked hull offers the two edges that face away from the threat.
// Stop at a rear corner with the muzzle clear, never walk through the hull.
function hullSlot(u,t){
 let best,cost=tkEnd(4.8);
 for(const tank of units){
  if(!tank.tank||tank.enemy!==u.enemy||!alive(tank)||tank.path.length||D(u.p,tank.p)>tkEnd(6)||tank.station!==u.station)continue;
  const forward=V(0,1).applyQuaternion(tank.root.quaternion),side=V(1,0).applyQuaternion(tank.root.quaternion);
  const delta=t.p.clone().sub(tank.p);
  const end=Math.abs(delta.dot(forward))>=Math.abs(delta.dot(side));
  const normal=(end?forward:side).clone();
  if(delta.dot(normal)>0)normal.negate();
  for(const sign of [-1,1]){
   const out=(end?side:forward).clone().multiplyScalar(sign);
   const p=tank.p.clone().addScaledVector(normal,end?tkEnd(2.43):tkSide(1.82)).addScaledVector(out,end?tkSide(.53):tkEnd(1.29));
   p.y=heightAt(p.x,p.z);
   const d=D(p,u.p);
   if(d>cost||!clear(u.p,p,.31)||!sightline(p.clone().addScaledVector(out,.28),t.p,0)||D(p,t.p)>unitRange(u))continue;
   if(t.model&&!clearArmor({...u,p,exposed:p.clone().addScaledVector(out,.28)},t))continue;
   const slot={p,normal,out,full:true,b:{tank,origin:tank.p.clone(),yaw:tank.root.rotation.y}};
   if(!vacant(u,slot)||!protection(slot,t.p))continue;
   const path=p.clone().sub(u.p);
   const nearest=u.p.clone().addScaledVector(path,clamp(tank.p.clone().sub(u.p).dot(path)/(path.lengthSq()||1),0,1));
   if(D(nearest,tank.p)<tkSide(1.65))continue;
   best=slot;cost=d
  }
 }
 return best
}
// Rear corners use the hull's axes, independent of the gun bearing.
// Solve a short lateral step only when the actual aimed shot hits our escort.
function clearEscortLane(u,t,shoulder,muzzle,end){
 const s=u.slot;
 if(!s?.escort||s.center||u.lean<.96||clock<s.nextProbe)return;
 s.nextProbe=clock+.22;
 for(let i=1;i<=10;i++){
  const shift=i*.14,offset=(s.offset||0)+shift;
  if(offset>tkSide(1.42))break;
  const delta=s.out.clone().multiplyScalar(shift);
  const goal=s.p.clone().add(delta);
  if(!clear(s.p,goal,.31)||!vacant(u,{p:goal})||D(goal,t.p)>=unitRange(u))break;
  const tip=muzzle.clone().add(delta);
  if(armorHit(shoulder.clone().add(delta),tip,u,t)||armorHit(tip,end,u,t))continue;
  if(!clear(tip,end,0,true))continue;
  s.offset=offset;s.firingAt=t;
  return
 }
}
function escortPace(tank){
 let count=0,limit=tankTopSpeed;
 for(const u of units)if(u.slot?.escort&&u.slot.b.tank===tank&&alive(u)){
  count++;limit=Math.min(limit,infantrySpeed(u))
 }
 if(count>(tank.protecting||0))speak(tank,'Protecting.',2.1);
 else if(!count&&tank.line?.text==='Protecting.')tank.line=null;
 tank.protecting=count;tank.protectSpeed=count?limit:0
}
function rearSlot(tank,sign){
 const s={escort:true,side:sign,center:sign===0,normal:V(0,0),out:V(0,0),p:V(0,0),full:true,b:{tank}};
 alignRear(s);return s
}
function alignRear(s){
 const t=s.b.tank,q=t.root.quaternion;
 s.normal.set(0,0,-1).applyQuaternion(q);
 s.out.set(s.side,0,0).applyQuaternion(q);
 s.p.copy(t.p).addScaledVector(s.normal,s.center?tkEnd(2.96):tkEnd(2.48)).addScaledVector(s.out,tkSide(.72)+(s.offset||0));
 s.p.y=heightAt(s.p.x,s.p.z)
}
function rearPlan(t,list){
 const free=[-1,1,0].filter(sign=>!units.some(v=>alive(v)&&!list.includes(v)&&v.slot?.b.tank===t&&v.slot.side===sign));
 return list.map(u=>{
  if(u.tank||u.station!==t.station||!free.length)return;
  const side=Math.sign(u.p.clone().sub(t.p).dot(X.clone().applyQuaternion(t.root.quaternion)));
  // Fill the firing positions first, then the recessed passenger position.
  const index=side&&free.includes(side)?free.indexOf(side):0;
  return rearSlot(t,free.splice(index,1)[0])
 })
}
function releaseEscort(u){
 if(u.autoPath===u.path)u.path=[];
 u.autoPath=u.slot=u.exposed=null;u.sheltered=false;u.coverCheck=0
}
function followRear(u,s){
 const tank=s.b.tank;
 if(!alive(tank)||u.watch||u.fleeing||u.toss)return releaseEscort(u);
 if(s.offset){
  const t=s.firingAt;
  if(u.reload||!alive(t)||u.focus&&u.focus!==t||D(u.p,t.p)>=unitRange(u)||
     !canSee(tank,sight(t),t)&&!canSee(u,sight(t),t)){
   s.offset=0;s.firingAt=null
  }
 }
 alignRear(s);
 // Walk a tangent around the tracks when joining from the front or pivoting.
 const a=u.p.clone().sub(tank.p),b=s.p.clone().sub(tank.p);
 const turn=wrap(Math.atan2(b.x,b.z)-Math.atan2(a.x,a.z));
 let goal=s.p.clone();
 if(Math.abs(turn)>1.05){
  const yaw=Math.atan2(a.x,a.z)+Math.sign(turn)*.64;
  goal=tank.p.clone().add(V(tkEnd(3)*Math.sin(yaw),tkEnd(3)*Math.cos(yaw)))
 }
 if(clear(u.p,goal,.31)){
  u.autoPath=u.path=D(u.p,goal)>.035?[goal]:[];
  s.retry=0
 }else if(!s.retry||clock>=s.retry){
  s.retry=clock+.42;
  u.autoPath=u.path=route(u.p,goal);
  // A wall keeps him from the tank. The whole map was searched to learn that, so don't ask again right away.
  if(D(u.path.at(-1)||u.p,goal)>1)s.retry=clock+4
 }
}
function escortPose(u,moving,dt,remember){
 const s=u.slot;
 const follow=moving&&s?.escort&&D(u.p,s.p)<1.65;
 u.duck=clamp((u.duck||0)+(follow?1:-1)*dt*4.5,0,1);
 if(!u.duck)return;
 const k=smooth(u.duck)*(1-u.kneel),axis=X.clone().applyQuaternion(u.root.quaternion);
 const bend=(bone,r)=>swivel(remember(bone),new T.Quaternion().setFromAxisAngle(axis,r*k));
 u.model.position.y-=k*(.084+.012*Math.cos(u.step*4*Math.PI));
 for(const side of ['L','R']){
  bend(u.bones['thigh.'+side],-.31);bend(u.bones['shin.'+side],.57);bend(u.bones['foot.'+side],-.26)
 }
 bend(u.spine,.27);bend(u.bones.neck,-.21);
 if(follow)swivel(remember(u.bones.head),new T.Quaternion().setFromAxisAngle(Y,s.side*k*(.21+.1*Math.sin(clock*3))))
}
function releaseHull(u){
 if(u.slot?.escort)return followRear(u,u.slot);
 const b=u.slot?.b,t=b?.tank;
 if(!t||alive(t)&&!t.path.length&&D(t.p,b.origin)<.12&&Math.abs(wrap(t.root.rotation.y-b.yaw))<.05)return;
 if(u.autoPath===u.path)u.path=[];
 u.slot=null;u.exposed=null;u.sheltered=false;u.coverCheck=0
}
function takeCover(u,t){
 if(u.role==='engineer'&&operation?.repairAt?.(u.p))return;
 if(u.slot?.escort)return;
 if(onWatch(u)||u.holdBack||u.tank||u.actor||u.aid||u.yielding||clock<u.manualUntil)return;
 if(practice&&u.station===drills[5]&&!u.station.ordered)return;
 if(!t&&u.threat?.expires>clock)t=u.threat;
 if(!t&&u.aware)return;
 if(u.path.length||u.coverCheck>0)return;
 u.coverCheck=.45;
 if(u.slot&&D(u.p,u.slot.p)>.28)u.slot=null;
 if((t||u.enemy)&&u.slot?.full&&!u.slot.out){
  const edge=u.slot;
  const end=slots.filter(s=>s.b===edge.b&&s.out&&s.normal.equals(edge.normal)&&vacant(u,s)&&clear(u.p,s.p)&&!units.some(v=>v!==u&&alive(v)&&D(v.p,s.p)<D(u.p,s.p)&&v.slot?.b===edge.b&&v.slot.normal.equals(edge.normal)&&v.p.clone().sub(u.p).dot(s.out)>0)).sort((a,b)=>D(a.p,u.p)-D(b.p,u.p))[0];
  if(end){u.slot=end;u.autoPath=u.path=[end.p.clone()];return}
 }
 if(u.slot&&(!t||fightingPosition(u.slot,t)))return;
 const s=chooseCover(u,u.p,t?3.9:1.13,t)||(t&&hullSlot(u,t));
 if(!s){if(u.slot?.b.tank)u.slot=null;return}
 u.slot=s;
 if(D(u.p,s.p)>.095)u.autoPath=u.path=[s.p.clone()]
}
// A man told to attack who has a sight line but cannot take the shot from where he
// stands gives it a moment, then walks to the nearest place that has one.
function balk(u,t){if(u.focus===t&&!u.enemy&&!u.prone&&!u.tower&&!u.slot?.escort)u.balked??=clock}
function shotSpot(u,t){
 const reach=unitRange(u)-.6,up=V(0,0,1.25),open=p=>D(p,t.p)<reach&&sightline(p,t.p,0)&&scoutLane({p},t,1.25)&&!armorHit(p.clone().add(up),t.p.clone().add(up),u,t);
 const spots=[];for(const r of [1.2,2.2,3.5,5,7,10])for(let i=0;i<16;i++){const a=i*Math.PI/8;spots.push(groundV(u.p.x+r*Math.sin(a),u.p.z+r*Math.cos(a)))}
 return spots.find(p=>outOfPlay(p)<0&&!hit(p.x,p.z,.34)&&!units.some(v=>v!==u&&alive(v)&&D(v.p,p)<.7)&&open(p)&&route(u.p,p).length)
}
function scoutLane(u,t,h){
 const n=Math.ceil(D(u.p,t.p)*5),end=t.p.y+(t.aimHeight??1.22);
 for(let i=1;i<n;i++){
  const p=u.p.clone().lerp(t.p,i/n),b=hit(p.x,p.z,0);
  const y=u.p.y+h+(end-u.p.y-h)*i/n-heightAt(p.x,p.z);
  if(y<0||b&&b!==t.b&&!b.wire&&b.h>=y||y<.79&&(bagsAt(p)||t.b)!==t.b)return false
 }
 return true
}
function stance(u,t,dt,moving,remember){
 if(u.prone&&!(u.role==='scout'&&!u.enemy)&&!(u.hunker>clock)&&(!u.watch||moving))u.prone=false;
 const s=u.slot;
 const settled=s&&!moving&&!u.path.length&&D(u.p,s.p)<.29;
 u.sheltered=s?.escort?D(u.p,s.p)<.65:!!settled&&(s.full||!t||protection(s,t.p));
 u.rearAim=!!(u.sheltered&&s.escort&&!s.center&&(t||u.aware)&&!u.reload);
 const low=settled&&(!s.full||s.b.tank)&&!u.rearAim;
 const brace=!moving&&!s?.full&&(u.holdBack&&!u.path.length||suppressed(u)||clock<(u.alarm||0)&&!u.tower||u.role==='gunner'&&(t||u.aware));
 const mark=t||u.aware,scout=u.role==='scout'&&mark&&!moving;
 const down=u.prone||u.repairing||u.openCase?.low&&!moving||onWatch(u)||brace||low||scout&&!s?.full;
 const kneel=down&&(!scout||u.prone||scoutLane(u,mark,.935));
 u.kneel=clamp((u.kneel||0)+(kneel?dt:-dt)*3.6,0,1);
 u.flat=clamp((u.flat||0)+(u.prone?dt:-dt)*2.7,0,1);
 if(!u.kneel){u.flat=0;u.model.position.y=0;return}
 const base=smooth(u.kneel*2);
 for(const [bone,q] of u.neutral)remember(bone).quaternion.slerp(q,base);
 u.bones.pelvis.position.y+=(u.hipY-u.bones.pelvis.position.y)*base;
 const axis=X.clone().applyQuaternion(u.root.quaternion);
 // Right knee on the ground, left boot planted. The hips stay over the same tile.
 const k=u.kneel*u.kneel*(3-2*u.kneel);
 const flat=smooth(u.flat);
 u.model.position.y=-.457*k-.247*flat+(u.shortLegs||0)*k*(1-flat);

 for(const side of ['L','R']){
  const right=side==='R';
  const hipAngle=k*(1-flat)*(right?.08:-1.57);
  const calfAngle=k*(1-flat)*(right?1.63:.65);
  for(const [part,r] of [['thigh',hipAngle],['shin',calfAngle-hipAngle],['foot',(right?1.54*k*(1-flat):0)-calfAngle]]){
   swivel(remember(u.bones[part+'.'+side]),new T.Quaternion().setFromAxisAngle(axis,r))
  }
 }
 swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(axis,.08*k*(1-flat)));
 if(flat)pronePose(u,remember,flat)
}
function smooth(x){x=clamp(x,0,1);return x*x*(3-2*x)}
const falls=[[76,41,.91],[119,30,.78],[154,28,.7]];
let casualties=0;
function snapshot(u){
 return {joints:Object.values(u.bones).map(b=>[b,b.quaternion.clone()]),hip:u.bones.pelvis.position.clone(),height:u.model.position.y}
}
function blend(u,source,k,remember){
 if(k>=1)return;
 for(const [b,q] of source.joints){
  if(remember)remember(b);
  b.quaternion.slerp(q,1-k)
 }
 u.bones.pelvis.position.lerp(source.hip,1-k)
}
function restore(u){
 if(u.gripRest){u.carbine.position.copy(u.gripRest);u.gripRest=null}
 if(u.recoilRest){for(const [b,p] of u.recoilRest)b.position.copy(p);u.recoilRest=null}
 for(const [b,q] of u.rest)b.quaternion.copy(q);
 u.rest.clear();
 if(u.rawHip)u.bones.pelvis.position.copy(u.rawHip)
}
function sample(u,moving,remember){
 const mode=moving?'stride':u.raise?'ready':'rest';
 const change=mode!==u.mode;
 restore(u);
 if(change){
  u.source=snapshot(u);u.changed=clock;u.mode=mode
 }
 u.mixer.setTime(moving?32/30+u.step:u.kick&&(kids||sidearm(u))?2.2+.133-u.kick*.133/kickDuration(u):u.raise?2.067+u.raise:(clock+u.seed)%1);
 u.rawHip=u.bones.pelvis.position.clone();
 blend(u,u.source,smooth((clock-u.changed)/(mode==='ready'?.095:.16)),remember)
}
// Shared alternate atlas for the painted face. Keep the team tint and
// any active wound shader local to the casualty.
const closedAtlases=new WeakMap();
function closeEyes(u){
 // The butler's face is modelled, not painted, so his get lids.
 const bell=u.bones.head.getObjectByName('Bell portrait');
 if(bell){
  if(!bell.userData.shut)for(const s of [-1,1]){prop(s*33,92,80,38,12,16,0xc08a63,ball,bell).rotation.y=s*.35;prop(s*33,102,75,30,4,2.6,0x4a2a1e,ball,bell).rotation.y=s*.35}
  bell.userData.shut=true;return
 }
 const mesh=u.model.getObjectByName('Infantry_1'),map=mesh?.material.map;
 if(!map?.image||map.closedEyes)return;
 let closedAtlas=closedAtlases.get(map);
 if(!closedAtlas){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d');c.drawImage(map.image,0,0);
  for(const side of [-1,1]){
   c.save();
   // The Rifleman has his own face on the lower half of the sheet.
   if(u.body&&!u.slim)c.translate(476.5+side*43.5,523);else if(u.role==='gunner')c.translate(421+side*42.5,547);else if(u.body)c.translate(421+side*36.5,547);else c.translate(660+side*29,47);
   c.scale(side,1);
   const lid=c.createLinearGradient(0,-6,0,8);
   lid.addColorStop(0,'#301505');lid.addColorStop(.56,'#af5b29');lid.addColorStop(1,'#e38647');
   c.fillStyle=lid;c.beginPath();c.moveTo(-17,-3);c.quadraticCurveTo(4,-8,19,-4);
   c.quadraticCurveTo(17,8,1,7);c.quadraticCurveTo(-17,7,-17,-3);c.fill();
   c.strokeStyle='#401d10';c.lineWidth=2.7;c.beginPath();c.moveTo(-15,2);
   c.quadraticCurveTo(-1,6,16,1);c.stroke();c.restore()
  }
  closedAtlas=map.clone();closedAtlas.image=canvas;closedAtlas.needsUpdate=true;closedAtlas.closedEyes=true;closedAtlases.set(map,closedAtlas)
 }
 const original=u.fabrics?.get(mesh)||mesh.material,rest=original.clone();
 rest.map=closedAtlas;
 if(u.fabrics?.has(mesh)){u.fabrics.set(mesh,rest);mesh.material.map=closedAtlas}
 else {mesh.material=rest;fogObject(mesh)}
}
// Both hands are sculpted around a rifle. Open them in bind space once, sharing the relaxed mesh across
// casualties: the trigger finger curls in, the other fingers uncurl at the knuckles, the thumbs stay.
const looseHands=new WeakMap();
function relaxGrip(u){
 const m=u.model.getObjectByName('Infantry_1');
 if(!m)return;
 const base=m.geometry;
 if(looseHands.has(base)){m.geometry=looseHands.get(base);return}
 const p=V(0,0),g=base.clone(),{skinIndex,position}=g.attributes;
 for(const side of ['R','L']){
  const hand=m.skeleton.bones.indexOf(u.bones['hand.'+side]),local=m.skeleton.boneInverses[hand].clone().multiply(m.bindMatrix),bind=local.clone().invert();
  // Turn what lies past a knuckle about it. `k` eases in from the joint.
  const bend=(at,axis,angle,k)=>p.sub(at).applyAxisAngle(axis,angle*smooth(k)).add(at);
  for(let i=0;i<position.count;i++){
   if(skinIndex.getX(i)!==hand)continue;
   p.fromBufferAttribute(position,i).applyMatrix4(local);const {x,y,z}=p;
   if(side==='R'){
    if(y>.106&&z>-.005)bend(new T.Vector3(0,.106,0),new T.Vector3(0,0,1),-.98,(y-.106)/.065);
    else if(z<.004&&x>.012&&y>.03)bend(new T.Vector3(.012,.07,0),new T.Vector3(0,0,1),.75,(x-.012)/.05);
    else continue
   }else if(y>(x<-.03?.082:.1)&&!(x>.028&&z<-.012&&y<.14))bend(new T.Vector3(0,.112,.018),X,.5,(.018-z)/.05);
   else continue;
   p.applyMatrix4(bind);position.setXYZ(i,p.x,p.y,p.z)
  }
 }
 g.computeVertexNormals();joinNeck(g);
 looseHands.set(base,g);looseHands.set(g,g);m.geometry=g
}
// The first death of each kind of soldier builds his bare head, shut eyes and loose hand, and sends
// them to the graphics card. Do that at load, on every kind present, and put him back as he was.
function rehearseDeaths(stage,skin){
 const seen=new Set();
 for(const u of units){
  if(u.tank||u.dummy||u.civilian||!u.bones?.head)continue;
  const was=[];u.model.traverse(m=>{if(m.isSkinnedMesh)was.push([m,m.geometry,m.material])});
  const kind=was.map(([,g,m])=>g.uuid+m.map?.uuid).join();
  if(!was.length||seen.has(kind))continue;
  seen.add(kind);
  const bare=detachHelmets&&!fixedHelmet(u);
  const uncover=()=>{for(const [m] of was){m.material=m.material.clone();m.material.map=uncoveredHead(m.material.map)}};
  const load=()=>{for(const [m] of was){if(m.material.map?.image)renderer.initTexture(m.material.map);const s=new T.SkinnedMesh(m.geometry,skin);s.bind(m.skeleton,m.bindMatrix);stage.add(s)}};
  const back=()=>{for(const [m,g,mat] of was){m.geometry=g;m.material=mat}};
  // Shot: the helmet comes off, then the eyes shut, then the hand lets go.
  if(bare){indexHelmet(u);if(!u.slim)uncover();removeHelmet(u);load()}
  closeEyes(u);relaxGrip(u);load();back();
  // Blown apart: the eyes shut first.
  if(bare){closeEyes(u);relaxGrip(u);indexHelmet(u);if(!u.body)uncover();load();back()}
 }
}
function settleLimbs(u,start,k){
 const back=start===76,yaw=u.root.rotation.y;
 const dir=(x,y,z)=>V(x,z,y).normalize().applyAxisAngle(Y,yaw);
 const curl=Math.sin(u.seed*3.1+start);
 const roll=(bone,axis,angle)=>swivel(bone,new T.Quaternion().setFromAxisAngle(axis,angle));
 const b=u.bones,settle=smooth((k-.49)/.51);
 // Let the hips settle below the backpack, preserving the shoulder height.
 const axis=back?dir(1,0,0):dir(0,0,start===119?1:-1);
 b.pelvis.position.y-=(back?.07:.09)*settle;
 const lift=(back?.34:start===119?.52:.34)*settle;
 roll(b.spine,axis,lift);
 roll(b.chest,axis,-lift);
 if(back){
  roll(b.head,dir(0,0,-1),(.38+.19*Math.abs(curl))*Math.sign(curl)*settle);
  roll(b.neck,dir(1,0,0),-.26*settle)
 }else{
  // Roll the top shoulder forward, letting the head follow onto the lower arm.
  const sign=start===119?1:-1;
  roll(b.chest,dir(sign,0,0),.34*settle);
  roll(b.neck,dir(0,0,sign),-.61*settle);
  roll(b.head,dir(sign,0,0),.32*settle)
 }
 for(const side of ['L','R']){
  const sign=side==='L'?1:-1,lower=(start===119)===(side==='L');
  if(back){
   roll(b['thigh.'+side],axis,-(sign>0?.073:.1)*settle)
  }else{
   roll(b['shin.'+side],axis,(start===119?(lower?.09:.19):(lower?.13:.27))*settle)
  }
  const arm=b['upper_arm.'+side],elbow=b['forearm.'+side],hand=b['hand.'+side];
  const weight=delay=>smooth((k-delay)/(1-delay));
  function point(bone,child,to,amount){
   const from=child?worldPos(child).sub(worldPos(bone)).normalize():Y.clone().applyQuaternion(bone.getWorldQuaternion(new T.Quaternion()));
   const turn=new T.Quaternion().setFromUnitVectors(from,to);
   swivel(bone,new T.Quaternion().slerp(turn,amount))
  }
  const s=sign*curl;
  let upper,fore;
  if(back){
   const out=.48+.37*s;
   upper=dir(sign*.14*Math.sin(out),-.21,.14*Math.cos(out));
   fore=dir(sign*(.51-.39*s),-.13,.83+.2*s)
  }else if(lower){
   upper=dir(-sign*(.31+.23*s),-.04,1);
   fore=dir(sign*(.18+.32*s),-.11,1)
  }else{
   upper=dir(sign*.47,-.27,.92);
   fore=dir(sign*.72,-.79,.31+.13*s)
  }
  point(arm,elbow,upper,weight(.2+.035*sign));
  point(elbow,hand,fore,weight(.28-.04*sign));
  const palm=fore.clone().applyAxisAngle(Y,.23*s);
  palm.y=back||lower?-.06:-.75;
  point(hand,null,palm.normalize(),weight(.61+.04*sign));
  // Some land palm up and some palm down.
  roll(hand,palm,1.2*Math.sin(u.seed*5.3+sign*1.9+start)*weight(.61+.04*sign))
 }
}
// The slope under a body, and how far its plane sits above his feet. Null on level ground.
function fallSlope(u){
 if(Math.abs(heightAt(u.p.x,u.p.z)-u.p.y)>.3)return null;
 // The best line from his boots to past his head, then the lean from side to side.
 const yaw=u.root.rotation.y+(u.fallTurn?.yaw||0),dir=(fallWays[falls.indexOf(u.death)]||V(0,1)).clone().applyAxisAngle(Y,yaw),side=V(dir.z,-dir.x),spots=[-.1,.35,.8,1.25,1.7];
 const high=(a,b)=>heightAt(u.p.x+dir.x*a+side.x*b,u.p.z+dir.z*a+side.z*b)-u.p.y,h=spots.map(a=>high(a,0));
 const along=clamp(h.reduce((n,y,i)=>n+y*(spots[i]-.8),0)/2.025,-.9,.9),across=clamp(spots.reduce((n,a)=>n+high(a,.3)-high(a,-.3),0)/3,-.9,.9);
 if(Math.hypot(along,across)<.02)return null;
 const foot=h.reduce((n,y)=>n+y,0)/5-.8*along,bump=Math.max(...h.map((y,i)=>y-foot-along*spots[i]));
 const normal=dir.multiplyScalar(-along).addScaledVector(side,-across).add(Y).normalize().applyAxisAngle(Y,-yaw);
 return {tilt:new T.Quaternion().setFromUnitVectors(Y,normal),lift:clamp(foot+Math.max(0,bump-.05),-.4,.4)}
}
function fall(u,dt){
 const [start,count,duration]=u.death;
 if(u.rolled)dt=carryDown(u,dt);
 if(u.slope===undefined)u.slope=fallSlope(u);
 u.model.quaternion.identity();
 if(!kids&&!u.drop&&u.role!=='butler'){
  u.drop=releaseGun(scene,u.carbine,start===119?-1:1,u.p.y);
  u.carbine.visible=u.root.visible
 }
 if(!kids&&u.drop)u.drop(u.fall+dt);
 u.fall=Math.min(duration,u.fall+dt);
 const k=u.fall/duration;
 if(u.fallTurn)u.root.rotation.y=u.fallTurn.start+u.fallTurn.yaw*smooth(k/.55);
 // Catch up with a buckling pose sooner when hit in cover.
 const low=clamp(-u.impact.height/.457,0,1);
 const frame=k+(1-k)*low*.34;
 // The mixer skips unchanged tracks. Undo the last frame's adjustments
 // first so the head and hands cannot accumulate rotations at high FPS.
 if(u.fallBase)blend(u,u.fallBase,0);
 u.mixer.setTime((start+count*frame)/30);
 u.fallBase=k<1?snapshot(u):null;
 const weight=smooth(k/.21);
 blend(u,u.impact,weight);
 u.model.position.y=u.impact.height*(1-weight);
 if(k>=.16)closeEyes(u);
 // His weapon is already falling.
 if(k>=.1)relaxGrip(u);
 if(!kids&&k>.16)settleLimbs(u,start,k);
 if(u.slope){
  const lie=smooth((k-.15)/.6);
  u.model.quaternion.slerp(u.slope.tilt,lie);u.model.position.y+=u.slope.lift*lie
 }
 guardFall(u);
 if(k===1){u.settled=true;u.impact=null}
}
function lightUp(u){
 if(u.role==='bazooka')return;
 const stick=new T.Group();
 u.bones.head.add(stick);
 stick.position.set(.021,.036,.089);
 stick.rotation.set(.2,.26,0);
 prop(0,.012,0,.014,.024,.014,0xba7640,box,stick);
 prop(0,.055,0,.013,.064,.013,0xffeed4,box,stick);
 const ember=prop(0,.089,0,.014,.008,.014,0xff5e14,box,stick);
 ember.material.emissive.setHex(0xe43b08);
 u.smoke={stick,ember,until:clock+7,next:clock,lit:clock};
 u.nextSmoke=clock+65+38*Math.abs(Math.sin(u.seed+clock))
}
const butts=[];
function cigarette(u,idle){
 const c=u.smoke;
 if(!c)return;
 if(!idle&&!c.interrupted){c.interrupted=clock;c.until=clock+2.6}
 if(u.hp<=0)c.until=Math.min(c.until,clock+.24);
 if(clock>=c.until){
  scene.attach(c.stick);
  c.stick.visible=u.root.visible;
  butts.push({m:c.stick,vy:c.flick?.y||0,flick:c.flick,station:u.station});
  u.smoke=null;return
 }
 if(clock>=c.next&&u.root.visible){
  c.next=clock+.17;
  const p=c.ember.getWorldPosition(new T.Vector3());
  wisp(p,V(.045+.04*Math.sin(6*clock),.012,.22),0,.235,1.14,.44)
 }
}
function litter(dt){
 for(let i=butts.length-1;i>=0;i--){
  const b=butts[i];
  if(b.rest)continue;
  const floor=heightAt(b.m.position.x,b.m.position.z)+(b.cigar?.022:.009);
  if(b.m.position.y<=floor)continue;
  b.vy-=9.81*dt;b.m.position.y+=dt*b.vy;b.m.position.x+=(b.flick?.x??.11)*dt;b.m.position.z+=(b.flick?.z||0)*dt;b.m.rotateX(dt*7);
  if(b.m.position.y<=floor){b.rest=true;b.m.position.y=floor;b.m.rotation.set(0,clock,0)}
 }
}
function idleMotion(u,idle,dt,remember){
 u.quiet=idle?u.quiet+dt:0;
 u.relax=clamp(u.relax+(idle?dt*1.7:-dt*6),0,1);
 if(!kids&&!u.actor&&u.role!=="commander"&&u.role!=='bazooka'&&!u.smoke&&(u.pause?u.pause.kind==='smoke'&&!u.pause.lit&&u.quiet>.8:u.quiet>6&&clock>=u.nextSmoke)){lightUp(u);if(u.pause)u.pause.lit=true}
 cigarette(u,idle);
 if(!u.relax)return;
 const t=clock+u.seed,w=smooth(u.relax);
 const pulse=(time,len)=>smooth(time/.8)*smooth((len-time)/.8);
 const stop=u.pause,since=stop&&clock-stop.at;
 const stretch=stop?stop.kind==='stretch'?1.5*pulse(since-1,3.6):0:pulse(t%16-9,3.1),look=stop?stop.kind==='smoke'?0:pulse(since-.4,stop.kind==='stretch'?1:3)*Math.sin(since*1.9+u.seed):u.sheltered||u.role==="instructor"?pulse(t%9-2,3.5)*Math.cos(Math.floor(t/9)*3.1):0;
 const c=u.smoke;
 const draw=c?pulse(((c.interrupted||clock)-c.lit)%4,1.95)*(c.interrupted?1-smooth((clock-c.interrupted)/.16):1):0;
 const sway=Math.sin(t*1.24)*w;
 const shift=(stop?.066:.043)*sway*(1-u.kneel);
 u.bones.pelvis.position.x+=shift;
 const roll=new T.Quaternion().setFromAxisAngle(V(0,1).applyQuaternion(u.root.quaternion),-shift/.77);
 for(const side of ['L','R']){
  swivel(remember(u.bones['thigh.'+side]),roll);
  swivel(remember(u.bones['foot.'+side]),roll.clone().invert())
 }
 const tilt=(name,x,y,z)=>{
  const b=remember(u.bones[name]);
  b.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(x*w,y*w,z*w)))
 };
 // Counter-rotate the torso above the belt so both boots stay planted.
 tilt('spine',-.12*stretch+.026*Math.sin(t*1.6),.09*look,.1*sway);
 tilt('chest',-.08*stretch+.014*Math.sin(t*2.4),-.08*stretch,-.04*sway);
 tilt('neck',-.12*stretch,.16*look,.12*stretch);
 tilt('head',.08*Math.sin(.9*t)-.12*draw, .43*look+(u.sheltered||u.role==="instructor"?.07*Math.sin(2*t):0),-.08*sway);
 // On a stop the free arm goes up over his head as he arches his back.
 if(stop&&stretch)reachLeft(u,remember,worldPos(u.bones.head).add(V(.17,.03,.47).applyQuaternion(u.root.quaternion)),stretch/1.5*w,V(1,.1,-.3));
 if(draw){
  // The hand comes up to the cigarette on a bent elbow and takes it between two fingers.
  const grip=u.smoke.stick.localToWorld(new T.Vector3(0,.05,0)),k=draw*w;
  reachLeft(u,remember,grip.clone().add(V(.062,.07,-.115).applyQuaternion(u.root.quaternion)),k,V(.8,.1,-1));
  // Fingertips point at the lips, palm toward the face.
  const hand=u.bones['hand.L'],from=new T.Vector3(0,1,0).applyQuaternion(hand.getWorldQuaternion(new T.Quaternion())),to=grip.sub(worldPos(hand)).normalize();
  swivel(hand,new T.Quaternion().slerp(new T.Quaternion().setFromUnitVectors(from,to),k))
 }
}
let workers=0,contested=false;
function missionObjectives(){
 if(tutorial)return {main:trainingObjectives(),optional:[]};
 if(operation)return operation.objectives();
 if(ambush)return ridgeObjectives();
 const medic=units.find(u=>u.role==='medic'&&!u.enemy);
 return {main:[['Find the separated squad',phase],
  phase&&['Recover the fuse from the truck',phase>=2],
  phase>=2&&relay.dropped&&['Pick up the dropped fuse',false],
  phase>=2&&['Repair the radio relay with the fuse carrier',hold>=6]],
  optional:[phase&&medic&&['Keep the medic alive',medic.hp>0&&hold>=6,medic.hp<=0],['Clear all enemies',!units.some(u=>u.enemy&&alive(u))]]}
}
// Only authored labels and numeric counters go into this markup.
function objectiveLog(final=false){
 const {main,optional}=missionObjectives();
 const rows=list=>list.filter(Boolean).map(([name,done,missed])=>done?
  '<div class="done">✓ <s>'+name+'</s></div>':missed||final?
  '<div class="missed">× '+name+' · '+(missed?'Missed':'Incomplete')+'</div>':
  '<div>□ '+name+'</div>').join('');
 const extras=rows(optional);
 return rows(main)+(extras?'<strong>Optional</strong>'+extras:'')
}
function briefing(){
 smokeButton();
 if((!practice||tutorial)&&!battle){
  const log=$('missionLog'),html=objectiveLog();
  if(log.lastHTML!==html){log.innerHTML=html;log.lastHTML=html;log.parentElement.hidden=false}
 }
 if(operation||practice||layout){
  if(operation||layout)cigarButton();
  const service=$('service');
  if(service){
   const remaining=Math.ceil(Math.min(...chosen().filter(u=>u.role==='engineer').map(u=>u.serviceUntil||0))-clock);
   service.disabled=remaining>0;
   const label=remaining>0?'Service • '+remaining+'s':'Service';
   if(service.textContent!==label)service.textContent=label
  }
 }
 if(operation){write('goal',foeText(operation.goal()));return}
 if(practice){
  write('goal',drillBrief());$('goal').hidden=tutorial;
  $('repair').hidden=true;return
 }
 if(ambush){$('goal').hidden=true;return ridgeBrief()}
 if(tankTest){write('goal',conceptTanks.brief());return}
 if(battle){
  write('goal',team().length+' Texans / '+units.filter(v=>v.enemy&&alive(v)).length+foeText(' SSF')+' remaining. '+(kids?'Splash the blue team.':'Clear the opposing team.'));
  return
 }
 write('goal',[
  "They cut the relay and set a trap for our convoy. Follow the road north to your squad.",
  "Recover a spare fuse from the cargo truck up the road. Take the roadblock head-on or follow the dry wash on the left. Two of the buildings have supplies inside.",
  "Flank the relay gunner or press G to throw over the wreck. Bring the fuse carrier to the gold ring to fix the radio."
 ][phase]);
 if(phase===2&&relay.dropped)write('goal','The fuse carrier is down. Pick up the fuse at the gold marker, then take it to the relay.');
 $('repair').hidden=phase!==2;
 if(phase!==2)return;
 write('repairLabel',hold===6?'Warning sent':contested?'Contested':relay.dropped?'Fuse dropped':!workers?(hold?'Repair paused':'Fuse carrier needed'):'Repairing radio');
 $('detail').classList.toggle('tell',phase===2&&(contested||!!relay.dropped));
 $('progress').value=hold;
 write('percent',Math.floor(100*hold/6)+'%');
 write('detail',hold===6?'Transmission sent':contested?foeText('SSF within 4 m. Check behind the mast.'):relay.dropped?'Send someone to pick it up.':!workers?'Only the soldier with the fuse can fix it.':'Fitting the new fuse');
}
// A short camera insert freezes orders, combat and objective timers together.
let insert=null;
function cutaway(duration,animate,done,ending=false){
 let elapsed=0;
 insert=dt=>{
  const prior=elapsed;
  elapsed=Math.min(duration,elapsed+dt);
  animate(elapsed,prior);camera();
  // The game clock stands still here, so lend the idle poses this scene's time.
  const held=clock;clock+=elapsed;operation?.life?.(dt);carryOn(dt,ending);worldLife(dt);clock=held;
  if(elapsed>=duration){
   insert=null;document.body.classList.remove('sceneEnd');done()
  }
 }
}
// Scenes only move the actors they need. Everyone else keeps breathing, shifting
// and finishing what they were doing, and the fallen finish falling.
function carryOn(dt,scene=true){
 for(const u of units){
  if(u.dummy||u.tank||u.posed===clock)continue;
  if(u.hp<=0){if(!u.settled&&!u.actor)fall(u,dt);continue}
  if(u.actor||u.lost||u.climb||u.dodge||!u.root.visible||!alive(u)||!scene&&(u.path.length||u.moving))continue;
  if(u.toss){animateThrow(u,dt);continue}
  u.moving=false;pose(u,null,false,dt)
 }
}
function relaySignal(){
 const waves=[0,1,2].map(()=>{
  const m=ring(1,0x8affb7);m.material.transparent=true;m.position.set(9,6.91,-62);return m
 });
 flag.visible=false;
 // The first thing the repaired set sends is Morse. The clip carries its own fade.
 report('signal',null);
 cutaway(4.6,t=>{
  focus.set(9,3.6,-62);angle=goalAngle=.72-t*.11;zoom=10+t*.8;cameraRise=24;
  waves.forEach((m,i)=>{
   const k=t<i*.48?0:(t-i*.48)/1.8%1;
   m.visible=k>0;m.scale.setScalar(.4+8*k);m.material.opacity=.87*(1-k)
  })
 },()=>finish(true),true)
}
function stepEffects(dt){
 for(let i=effects.length-1;i>=0;i--){let e=effects[i];if(e.rest||e.dry)continue;if(e.step)e.step(e,dt);else if(e.spill)settleBags(e);else if(e.bubble){floatSoap(e,dt)}else if(e.mag){fallMagazine(e,dt)}else if(e.wisp){drift(e,dt)}else if(e.flare){fadeFlare(e)}else if(e.flash){e.m.scale.setScalar(Math.min(1,e.ttl*10))}else if(e.aid){e.m.position.y+=dt*.77;e.m.rotation.y=angle+cameraOffset;e.m.scale.setScalar(smooth(e.ttl/.32))}else if(e.debris){stepPiece(e,dt);if(e.straps)flopStraps(e,dt)}else if(e.particles)stepSpray(e,dt);else if(e.water!==undefined)stepWater(e,dt);else if(e.billow)stepBillow(e,dt);else if(e.bits)stepGrit(e,dt);else if(e.puff){e.m.position.addScaledVector(e.v,dt);e.m.scale.addScalar(dt*.037)}else if(e.v){e.m.position.addScaledVector(e.v,dt);e.v.y-=10*dt}if((e.ttl-=dt)<=0){retireEffect(e);effects.splice(i,1)}}
}
// Live rounds: travel, cover, armor and hits.
function stepShots(dt){
 marksLeft=3;
 for(let i=shots.length-1;i>=0;i--){
  let s=shots[i],p=s.m.position;
  if(net.duel)setView(s.u.side);
  if(s.bomb){
    const was=s.shell&&vats.length?p.clone():null;
    s.ttl-=dt;p.copy(s.arc.position(Math.min(1,1-s.ttl/s.arc.time)));
    // Shells burst on the skin of a storage tank, not in the middle of it.
    if(was&&vatSkin(was,p))s.ttl=0;
    if(!s.shell){s.m.rotateX(dt*7);s.m.rotateZ(dt*3)}
    if(s.ttl<=0){
     if(s.shell)markShell(s,p);
     if(s.fruit)fruitImpact(s,p);else detonate(p,s.shell?s.u:null,false,s.u.station,s.origin,s.volley)
    }
  }else{
   const span=Math.min(dt,s.ttl),steps=Math.ceil(span*s.v.length()/.135);
   const armor=(operation||practice||ambush||layout)&&armorHit(p,p.clone().addScaledVector(s.v,span),s.u);
   const stride=span*s.v.length()/steps;
   if(!armor)crossGlass(s,p,span*s.v.length());
   const from=(machineGun(s.u)||s.u.crew)&&!s.u.actor?p.clone():null;
   for(let j=0;j<steps;j++){
    if(armor&&armor.distance<=(j+1)*stride){
     const {tank,point}=armor;p.copy(point);
     if(alive(tank)&&!s.pelletOrigin&&(tank.enemy!==s.u.enemy||tank===s.forced))
      damage(tank,Math.round((s.power?s.power[1]:bulletDamage(s.u,true))*armorFactor(tank,point.clone().sub(s.v))*(tank.kind?.thin||1)),s.u.p,false,s.forced===tank,point);
     if(s.rocket||!strikeGlass(point,s.v,.8,tank))markRound(s,point,null,tank);sparks(point,3,0xffc76b);report("impact",point);s.ttl=0;break
    }
    p.addScaledVector(s.v,span/steps);let b=hit(p.x,p.z,0);
    if((p.y<heightAt(p.x,p.z)+.79&&bagsAt(p))||(b&&(!b.wire||s.rocket&&s.forced?.b===b)&&b.h+heightAt(p.x,p.z)>p.y)||!creek&&heightAt(p.x,p.z)>p.y){if(b?.fuel&&p.y<heightAt(b.x,b.z)+b.h)setBroken(b,true);if(b?.vat)strikeVat(b,p,s);const bag=b?.kind==='sand'?b:p.y<heightAt(p.x,p.z)+.79&&bagsAt(p);if(s.rocket||bag||!b||!strikeGlass(p,s.v,b.kind==='wreck'?1.8:.6))markRound(s,p,bag||b);if(bag||b)wearCover(bag||b,s);sparks(p,3,0xffc76b);report(b&&(b.fuel||b.vat||b.kind==='wreck')?'metal':'impact',p);s.ttl=0;break}
    if(s.forced===toyTrain&&D(toyTrain.p,p)<.3&&p.y<toyTrain.p.y+.5){wreckTrain();s.ttl=0;break}
    if(s.forced?.snake&&s.forced.hp&&snakeHit(p,s.forced.snake)){hitSnake(s.forced);s.ttl=0;break}
    // Wild animals also stop stray rounds. The rest are only hit on purpose.
    const prey=awebos.find(t=>(t.wild||t===s.forced)&&t.hp&&D(t.p,p)<.8&&aweboHit(t,p));if(prey){prey.awebo.kill(s.u.p);s.ttl=0;break}
    let victim=units.find(o=>alive(o)&&(o.enemy!==s.u.enemy||o===s.forced)&&o.station===s.u.station&&!o.tank&&!(o.tower&&p.y<o.p.y-.05)&&(o.exposed&&p.y>o.p.y+1?D(o.exposed,p)<.225:D(o.p,p)<(o.beast?.55:.34-.035*(o.kneel||0))));
    victim??=operation?.civilians?.find(w=>alive(w)&&D(w.p,p)<(w.livestock?.52:.27)&&p.y>w.p.y);
    if(victim){
      if(p.y<victim.p.y+(victim.beast?2.4:victim.livestock?1.48:1.79+victim.model.position.y-.5*(victim.flat||0))){
       const power=Math.round((s.pelletOrigin?pelletDamage(D(s.pelletOrigin,p)):s.power?s.power[0]:bulletDamage(s.u,false))*(s.rocket?victim.role==='bazooka'?weapons.suit[0]/weapons.suit[1]:1:hitMultiplier(victim,p,s.v)));
       damage(victim,power,s.u.p,false,s.forced===victim,p);s.struck=victim
      }
      else continue;
      s.ttl=0;break
    }
   }
   // Collisions zero the timer. A rocket fading at maximum range has no impact.
   if(s.rocket&&s.ttl===0){blastCover(p,true);rocketSplash(p,s)}
   s.ttl-=dt;
   if(s.rocket&&s.ttl<=0)detonate(p,null,true,s.u.station);
   if(from)suppressAlong(s,from,p)
  }
  if(s.ttl<=0){if(!s.bomb&&!s.u.enemy)nearMiss(p,s.u.p);scene.remove(s.m);shots.splice(i,1)}
 }
 setView(net.me)
}
// Everything that lives without orders: fire, smoke, brass, blood, birds and snakes.
// It runs through scenes and on behind the report once a mission is over.
function worldLife(dt,live=false){
 for(const f of flashes)if(clock>=f.until)f.light.intensity=0;
 wreckPlumes();barricadeTick();stepCases(dt);updateStains();rotor.rotation.z+=dt*.46;
 rangeWildlife();rangeWildlife(null,farSnake);rattleTick();
 for(const s of penSnakes)rangeWildlife(null,s);
 for(const u of units)if(u.wreckState)updateWreck(u);
 litter(dt);
 // Rounds already in the air finish their flight without hurting anyone.
 if(live)stepShots(dt);
 else for(let i=shots.length-1;i>=0;i--){
  const s=shots[i],p=s.m.position;s.ttl-=dt;
  if(s.bomb){p.copy(s.arc.position(Math.min(1,1-s.ttl/s.arc.time)));if(s.ttl<=0&&!s.fruit)detonate(p,s.shell?s.u:null,true,s.u.station)}
  else p.addScaledVector(s.v,dt);
  const b=!s.bomb&&hit(p.x,p.z,0);if(s.ttl<=0||b&&!b.wire&&b.h>p.y){scene.remove(s.m);shots.splice(i,1)}
 }
 stepEffects(dt)
}
function update(dt){
 // Two animation frames can carry the same timestamp. Dividing by that zero once
 // left soldiers with broken poses, so no simulation step is ever empty.
 if(!(dt>0))return;
 if(insert){insert(dt);return}
 for(const f of flashes)if(clock>=f.until)f.light.intensity=0;
 clock+=dt;screenTick();
 if(!ridge.flight&&!operation?.cinematic){wreckPlumes();barricadeTick();stepCases(dt);updateStains();rotor.rotation.z+=dt*.46}
 if(ridge.flight){pickupTick(dt);carryOn(dt);worldLife(dt);return}
 if((operation||ambush)&&ridge.hero.defeatAt&&clock+1e-7>=ridge.hero.defeatAt){
  if(operation)fieldLoss(team().length?'Commander lost':'Squad Lost');else finish(false);
  return
 }
 if(creek)patrols();
 if(operation){fieldTick(dt);if(operation.cinematic){carryOn(dt);worldLife(dt)}if(ended||operation.cinematic)return}
 if(practice)rangeTick(dt);else if(ambush)ridgeTick(dt);
 if(ridge.flight)return;
 rangeWildlife();rangeWildlife(null,farSnake);rattleTick();
 for(const s of penSnakes)rangeWildlife(null,s);
 for(const u of units)if(u.wreckState)updateWreck(u);
 if(ended)return;
 vehicleTick(dt);
 let friends=team(),rolls=net.duel&&net.rolls();
 queueTick();
 if(layout)for(const tick of layout.ticks)tick(dt,friends);
 // Keep the last casualty on screen until the fall has settled.
 litter(dt);collectFrags(friends);syncScenerySight(friends,dt);
 for(const u of units)if(!u.dummy&&u.hp<=0&&!u.settled){fall(u,dt);cigarette(u,false)}
 if(!net.duel&&!friends.length&&!ridge.hero?.defeatAt){if(!tutorial&&!units.some(u=>!u.enemy&&!u.settled))finish(false);return}
 if(!ambush&&!phase&&friends.some(u=>D(u.p,rally)<5.75)){
  const medic=units.find(u=>u.lost&&u.role==='medic'),lead=units.find(u=>u.lost&&u.absorbed?.lead)||units.find(u=>u.lost);
  phase=1;for(let u of units)if(u.lost){u.lost=u.absorbed=null;u.selected=true}
  if(creek){speak(lead,'The SSF took the town and blew the relay. We take the town back, find a fuse and fix that radio.',7);medicTip=clock+7.2}
  else speak(medic,"Bogeys up ahead! If you get wounded, I can patch you up.",6);sound(680,.04,.4);refresh()
 }
 supplyTick(friends,dt);
 const trafficTanks=(operation||ambush||practice||layout)?units.filter(v=>v.tank&&alive(v)&&v.path.length):[];
 flag.visible=!operation&&!!phase&&!battle&&!ambush&&!practice;
 flag.position.copy(checkpoints[phase]);flag.position.y=.04;
 for(const u of units)if(!u.enemy&&!u.dummy&&u.hp>0)toughen(u);
 for(let u of units){
  if(rolls){setView(u.side);friends=rolls[view]}
  if(cargo.runner===u)continue;
  if(u.building){stackBags(u);if(u.building){u.moving=false;pose(u,null,false,dt);continue}}
  if(u.dummy||u.actor||ambush&&!phase)continue;
  if(u.station&&!u.climb&&!u.station.started&&u.station!==activeDrill&&!u.path.length&&!u.toss&&!u.forced&&!u.reload)continue;
  if(u.lost){if(u.triage&&u.aid)u.aid.elapsed=.45+.15*Math.sin(clock*4);u.root.visible=clearFog||!!((u.triage||u.absorbed)&&friends.some(v=>D(v.p,u.p)<(creek?17:12)&&canSee(v,u.p)));if(u.root.visible&&!u.tank)pose(u,null,false,dt);if(u.root.visible&&u.absorbed?.kind==='huddle')huddleTalk(u)}if(!alive(u))continue;
  if(u.rangeBlue){if(!u.tank)pose(u,null,false,dt);continue}
  u.root.visible=!!u.station||!u.enemy||shows(friends,u);
  if(rolls)net.spot(u,rolls);
  if(u.stationJob){(u.stationJob.own?workAtStation:operation.work)(u,dt);continue}
  if(u.repairing||u.openCase){
   const dock=u.openCase?.dock,p=dock||u.openCase?.g.position;
   u.cd-=dt;u.moving=false;
   if(dock)stepTo(u,dock,dt,u.root.rotation.y);else face(u,p?Math.atan2(p.x-u.p.x,p.z-u.p.z):-Math.PI/2,dt);
   pose(u,null,u.moving,dt);
   u.circle.position.copy(u.p);u.circle.position.y+=.048;u.circle.visible=!!u.selected;continue
  }
  if(u.tank&&!u.enemy)escortPace(u);
  if(u.byHand){u.byHand(dt);continue}
  if(u.kind?.fly){u.kind.fly(u,dt);continue}
  if(u.climb||u.dodge){u.cd-=dt;(u.climb?climbStep:dodgeStep)(u,dt);u.circle.position.copy(u.p);u.circle.position.y+=.048;u.circle.visible=!!u.selected&&!u.enemy;continue}
  if(towers.length&&towerStep(u,dt))continue;
  if(!u.tower&&(operation||ambush||practice||layout||u.role==="medic"||u.role==="engineer")){releaseHull(u);traffic(u,trafficTanks);support(u,dt)}
  fieldCalls(u);
  if(u.recovery)recover(u);
  if(u.path.length)u.stillAt=clock;else u.stillAt??=clock;
  u.cd-=dt;u.scan-=dt;u.coverCheck=(u.coverCheck||0)-dt;
  if(u.toss){
   animateThrow(u,dt);u.circle.position.copy(u.p);u.circle.position.y+=.048;u.circle.visible=!!u.selected&&!u.enemy;continue
  }
  if(u.fleeing&&!u.path.length){
   // Another squad member may have taken the planned slot during the run.
   if(!u.slot||!vacant(u,u.slot)){
    const s=chooseCover(u,u.p,2.2,{p:u.retreatThreat});
    if(s&&protection(s,u.retreatThreat)&&D(s.p,u.p)>.12){u.slot=s;u.path=[s.p.clone()]}
   }
   if(clock>=u.fleeUntil)u.fleeing=false
  }
  let t=u.focus;
  // A beast slips behind trunk after trunk. An order to shoot it outlasts that.
  if(t&&(!alive(t)||!t.root.visible&&!(t.beast&&!t.parked&&clock-t.spotted<3))){
   if(u.pursuing&&u.path===u.pursuing&&!alive(t))u.path=[];
   u.pursuing=null;t=u.focus=null
  }
  const rear=u.slot,spotter=rear?.escort&&rear.b.tank;
  const supported=spotter&&alive(spotter)&&D(u.p,rear.p)<1.65;
  if(t&&!u.tower&&!u.enemy&&!practice&&!u.fleeing&&!u.yielding&&!u.climb&&!u.toss&&u.role!=='butler'){
   const ready=D(u.p,t.p)<unitRange(u)&&clearArmor(u,t)&&(u.kind?.over||sightline(sight(u),sight(t),0)||corner(u)&&fightingPosition(u.slot,t));
   if(ready&&!(u.path.length&&u.path===u.stepping)){
    if(u.pursuing===u.path)u.path=[];
    u.pursuing=null;
    if(!u.path.length&&u.balked&&clock-u.balked>.9){
     const spot=shotSpot(u,t);u.balked=null;
     if(spot){u.watch=false;u.slot=null;u.path=u.stepping=route(u.p,spot,.29)}
     else callOut(u,'lane','No clear shot from here.',6)
    }
   }else if(!ready&&clock>=(u.chaseAt||0)&&(!u.path.length||!u.lastAim||D(u.lastAim,t.p)>.65)){
    const path=firingRoute(u,u.p,t,girth(u));
    if(path.length){
     u.watch=u.post=false;if(u.slot?.escort)releaseEscort(u);
     u.slot=null;u.path=u.pursuing=path
    }
    u.chaseAt=clock+.45;u.lastAim=t.p.clone()
   }
  }
  if(u.role==='butler'&&u.focus&&!u.fleeing&&!u.yielding){
   const v=u.focus;
   if(D(u.p,v.p)<unitRange(u)&&clear(u.p,v.p,.02)&&clearArmor(u,v))u.path=[];
   else if(clock>=u.chaseAt){
    u.path=firingRoute(u,u.p,v,.29);u.chaseAt=clock+.5
   }
  }
  let targets=u.slot?.center?[]:units.filter(o=>alive(o)&&o.enemy!==u.enemy&&o.station===u.station&&!(o.dummy&&o.kind&&!o.kind.structure)&&(!o.beast||o.root.visible)&&D(u.p,o.p)<unitRange(u)&&(u.kind?.over||sightline(sight(u),sight(o),0))&&(clearArmor(u,o)||supported&&canSee(spotter,sight(o),o))).sort((a,b)=>D(a.p,u.p)+plainWalls(a)-D(b.p,u.p)-plainWalls(b));
  if(u.role==="butler")targets=targets.filter(v=>!v.tank);
  if(u.moving&&u.path.length&&!u.tank&&u.role!=='butler'&&!u.focus&&!u.forced)
   targets=targets.filter(v=>Math.abs(bearing(u,v))<=movingArc);
  // Finish the burst on a visible target before tracking a closer runner.
  if(!t&&u.enemy&&u.role==='gunner'&&u.ammo>0&&(capacity(u)-u.ammo)%weapons.burst!==0&&targets.includes(u.aware))t=u.aware;
  if(!t||!targets.includes(t))t=(u.tank&&targets.find(o=>o.tank&&!plainWalls(o)))||targets[0];
  if(practice&&(!u.station?.started||u.station.manual||u.tank))t=u.focus&&targets.includes(u.focus)?u.focus:null;
  if(u.absorbed){absorbedTick(u,friends,dt);if(u.absorbed)t=null}
  if(u.holdFire||clock<u.startled||holding(u,t))t=null;
  if(u.forced)t=forceAim(u);
  // Flat on the ground he settles in place again before he shoots.
  if(u.prone&&u.role==='scout'&&!u.enemy){if(u.path.length)t=null;else if(!u.fleeing)u.watch=true}
  if(t&&practice&&u.station===drills[3]&&!u.enemy)u.station.contact??=clock;
  checkReload(u,t);
  if(t&&u.recovery)interruptCigar(u);
  t=acquire(u,u.aid||u.fleeing&&u.path.length?null:t,!!u.path.length,dt);
  if(u.enemy)reactTick(u,t);
  investigate(u);
  if(!u.react&&!u.tower&&u.role!=='butler'&&!u.station?.matched&&!u.station?.manual&&!u.forced&&!u.investigate&&!u.absorbed&&!(u.pause&&!t)&&(!practice||u.station?.started&&!u.enemy))takeCover(u,t);
  if(!practice&&!u.post&&!u.absorbed&&!u.holdBack&&!u.watch&&!u.path.length&&u.enemy&&!u.aware&&!u.investigate&&!u.react&&!u.contact&&!u.pause&&u.scan<=0&&phase){
   u.scan=1.5;let q=friends.find(f=>D(f.p,u.p)<13);
   if(q&&D(q.p,u.p)>9&&!offPost(u,q.p))u.path=route(u.p,q.p.clone()).slice(0,4)
  }
  
  const normal=u.slot?.normal;
  const peek=corner(u);
  const threat=u.holdBack&&u.retreatThreat;
  const rest=threat?Math.atan2(threat.x-u.p.x,threat.z-u.p.z)-.59:peek&&!u.watch?Math.atan2(.46*peek.out.x-normal.x,.46*peek.out.z-normal.z)-.59:normal?Math.atan2(normal.x,normal.z)+(u.slot.full&&!u.slot.center?0:Math.PI)-.59:u.root.rotation.y+(u.pause?clamp(wrap(u.pause.yaw-u.root.rotation.y),-.9*dt,.9*dt):0);
  const seen=t||u.aware||(normal&&!u.tank&&(!practice||u.station)&&units.find(v=>v.enemy!==u.enemy&&v.station===u.station&&alive(v)&&v.root.visible&&canSee(u,sight(v),v)));
  const aim=u.turnTo!=null?u.turnTo:u.aid?u.aid.yaw:seen?Math.atan2(seen.p.x-u.p.x,seen.p.z-u.p.z)-.59:u.investigate?Math.atan2(u.investigate.p.x-u.p.x,u.investigate.p.z-u.p.z):rest;
  if(u.tower){face(u,aim,dt);u.moving=false}
  const travel=u.tower?0:moveUnit(u,aim,dt);
  // Someone nobody can see, with nobody in their sights, is posed five times a second. Soldiers who
  // are small on screen take turns, half of them on each frame.
  u.unposed=(u.unposed||0)+dt;
  if(u.tank)tankPose(u,t,dt,travel);
  else if(!midFrame&&(!soldiersSmall()||(u.turn=!(u.turn??units.indexOf(u)%2))||u.unposed>.045)&&(!u.away&&(u.root.visible||!u.enemy)||t||u.aware||u.unposed>.2)){pose(u,t,u.moving||u.nudged>clock,u.unposed);u.unposed=0}
  u.circle.position.copy(u.p);u.circle.position.y+=.048;u.circle.visible=!!u.selected&&!u.enemy
 }
 setView(net.me);crewPose(dt);towerTick(dt);toyTick(dt);if(creek)relayShow();
 operation?.afterMove?.();
 if(ended)return;
 stepShots(dt);
 stepEffects(dt);
 if(battle){
  if(!tankTest&&!units.some(v=>v.enemy&&(alive(v)||!v.settled)))finish(team().length>0)
  return
 }
 if(medicTip&&clock>medicTip){
  const m=team().find(u=>u.role==='medic');medicTip=0;if(m)speak(m,'Stay close and I can patch you up.',4)
 }
 // Say so once when the squad first spots a guard who has not noticed it.
 if(creek&&phase&&!sneakTip){
  const lazy=units.find(u=>u.absorbed&&alive(u)&&u.root.visible),caller=lazy&&team().find(u=>u.role!=='medic'&&canSee(u,sight(lazy),lazy));
  if(caller){sneakTip=true;speak(caller,lazy.absorbed.kind==='smoke'?'That one has his back to us. Get close before he turns round.':'Those two have not seen us. Stay behind cover and press G to throw one over.',6)}
 }
 // Point out the first bunched group, once, while someone can still throw.
 if(creek&&phase&&!fragTip){
  const pack=units.filter(u=>u.enemy&&alive(u)&&u.p.z<-20&&u.root.visible),grouped=pack.some(u=>pack.filter(v=>D(v.p,u.p)<3.2).length>2);
  const caller=grouped&&team().find(u=>u.frags);
  if(caller){fragTip=true;speak(caller,'They are bunched up behind those bags. Press G and send them a grenade!',6)}
 }
 if(creek&&phase===2){
  relayTick(team(),dt);if(ended)return;
  if(hold>=6){
   relayLamp.color.setHex(0x63ff84);
   relaySignal()
  }
 }
}
function keepBack(){for(const u of chosen())if(u.role==='commander')u.keepBack=!u.keepBack;refresh()}
function toggleSpread(){
 const group=chosen().filter(u=>!u.tank);
 if(!group.length)return;
 if(planToggle('Spread out','spreadOut',group,u=>u.spreadOut,toggleSpread))return;
 const wide=group.some(u=>!u.spreadOut);
 for(const u of group)u.spreadOut=wide;
 if(wholeSquad(group)){reshape(group);return refresh()}
 // Do not break cover, escort, or ongoing orders when changing spacing.
 const free=group.filter(u=>!u.slot&&!u.path.length&&!u.watch&&!u.toss&&!u.aid&&!u.focus);
 if(wide&&free.length>1){
  const center=free.reduce((p,u)=>p.add(u.p),V(0,0)).divideScalar(free.length);
  const offsets=spreadOffsets(free);
  for(const u of free){
   const p=center.clone().add(offsets.get(u));
   if(!clear(u.p,p,.31)||hit(p.x,p.z,.31))continue;
   takeControl(u);u.path=route(u.p,p)
  }
 }
 refresh()
}
// Use the queued leg's start when turning a formation around a waypoint.
// Rear ranks apply to formation moves only. Explicit attacks, cover and solo orders win.
function rearRank(u){return u.role==='medic'||!!u.keepBack}
function marchFormation(list,p,queue){
 const foot=list.filter(u=>!u.tank&&!u.slot?.escort);
 const rear=foot.filter(rearRank),line=foot.filter(u=>!rearRank(u));
 if(!rear.length||!line.length)return;
 const start=u=>legStart(u,queue);
 const center=foot.reduce((a,u)=>a.add(start(u)),V(0,0)).divideScalar(foot.length);
 const dir=p.clone().sub(center);dir.y=0;
 if(dir.length()<1)return;
 dir.normalize();
 const side=V(dir.z,-dir.x),spacing=foot.some(u=>u.spreadOut)?2.6:1.28;
 const offsets=new Map(),cols=Math.ceil(Math.sqrt(line.length)),rows=Math.ceil(line.length/cols);
 const rank=(row,depth)=>{
  row.sort((a,b)=>start(a).dot(side)-start(b).dot(side));
  row.forEach((u,j)=>offsets.set(u,side.clone().multiplyScalar((j-(row.length-1)/2)*spacing).addScaledVector(dir,-depth)))
 };
 line.sort((a,b)=>start(b).dot(dir)-start(a).dot(dir));
 for(let i=0;i<rows;i++)rank(line.slice(i*cols,(i+1)*cols),(i-(rows-1)/2)*spacing);
 const gap=Math.max(2.3,spacing);
 rank(rear,(rows-1)/2*spacing+gap);
 return {offsets,dir,side,line,gap}
}
// Room one unit takes up along a line.
const frontage=u=>u.tank?tkSide(1.95):u.spreadOut?2.6:1.28;
// Places along a line the player has drawn. The front rank fills the whole line, and anyone
// it has no room for forms up behind it, on the side the group is coming from.
function lineUp(list,{from,to},queue){
 const start=u=>legStart(u,queue);
 const men=list.filter(u=>!(u.slot?.escort&&list.includes(u.slot.b.tank))).sort((a,b)=>rearRank(a)-rearRank(b));
 const spots=new Map(),along=to.clone().sub(from);along.y=0;
 const length=along.length();along.normalize();
 const back=V(along.z,-along.x),center=men.reduce((a,u)=>a.add(start(u)),V(0,0)).divideScalar(men.length||1);
 if(center.sub(from).dot(back)<0)back.negate();
 const free=(u,q)=>!hit(q.x,q.z,girth(u))&&outOfPlay(q)<=0&&(!(ambush||harbor)||insideMap(q.x,q.z,1))&&[...spots].every(([o,p])=>D(p,q)>(u.tank||o.tank?tkSide(1.92):.88));
 const gap=(a,b)=>(frontage(a)+frontage(b))/2;
 let depth=0,slack=Infinity;
 while(men.length){
  const row=[men.shift()];
  for(let wide=0;men.length&&(wide+=gap(row.at(-1),men[0]))<=length+.01;)row.push(men.shift());
  row.sort((a,b)=>start(a).dot(along)-start(b).dot(along));
  const wide=row.slice(1).reduce((n,u,i)=>n+gap(row[i],u),0);
  slack=Math.min(slack,row.length>1?Math.max(0,(length-wide)/(row.length-1)):Infinity);
  let x=(length-wide-(row.length>1?slack*(row.length-1):0))/2;
  row.forEach((u,i)=>{
   if(i)x+=gap(row[i-1],u)+slack;
   const q=from.clone().addScaledVector(along,x).addScaledVector(back,depth);
   // Blocked places move back first, so nobody ends up on the far side of a wall.
   let spot=q;
   for(let j=1;j<=70&&!free(u,spot);j++)spot=j<=8?q.clone().addScaledVector(back,j*.4):q.clone().add(V(Math.sin(j*2.4),Math.cos(j*2.4)).multiplyScalar(.52*Math.sqrt(j-8)));
   spots.set(u,groundV(spot.x,spot.z))
  });
  depth+=Math.max(...row.map(frontage))
 }
 return spots
}
function spreadOffsets(group){
 const cols=Math.ceil(Math.sqrt(group.length)),rows=Math.ceil(group.length/cols);
 const sorted=group.slice().sort((a,b)=>a.p.z-b.p.z);
 const result=new Map();
 for(let i=0;i<rows;i++){
  const row=sorted.slice(i*cols,(i+1)*cols).sort((a,b)=>a.p.x-b.p.x);
  row.forEach((u,j)=>result.set(u,V((j-(row.length-1)/2)*2.6,(i-(rows-1)/2)*2.6)))
 }
 return result
}
// Tab walks the roster in the order its buttons are drawn: squad by squad in Ambush,
// joining order elsewhere. The camera only follows when the unit is out of view.
function nextUnit(step){
 let list=selectableUnits();
 if(ambush){const rows=[...new Set(list.map(u=>u.squad||0))];list=rows.flatMap(id=>list.filter(u=>(u.squad||0)===id))}
 if(!list.length)return;
 const held=list.filter(u=>u.selected),i=list.indexOf(held[0]);
 // From a whole group, the first press picks its first member.
 const u=held.length>1?held[step>0?0:held.length-1]:list[i<0?(step>0?0:list.length-1):(i+step+list.length)%list.length];
 select([u]);activeDrill?.memo?.tabs?.add(u);
 bringNear(u.p)
}
// Slide the view until a point is inside the middle half of the screen each way, and no
// farther. A point already in there leaves the camera alone.
const centerZone=.5;
function bringNear(p){
 const from=focus.clone(),goal=viewMove?viewMove.point.clone():from.clone(),before=[zoom,angle],size=viewMove?.size??wheelGoal??zoom;
 let moved=false;
 // Judge by where the view is heading: the end of a turn, a zoom or an earlier slide.
 zoom=size;angle=goalAngle;
 // Ambush ties the view's height to the ground below it, so a second look settles it.
 for(let i=0;i<4;i++){
  focus.copy(goal);camera();
  const [x,y]=at(p,.95),a=width*(1-centerZone)/2,b=height*(1-centerZone)/2,sx=clamp(x,a,width-a),sy=clamp(y,b,height-b);
  if(Math.hypot(sx-x,sy-y)<.5)break;
  moved=true;
  const level=new T.Plane(new T.Vector3(0,1,0),-p.y-.95),spot=(x,y)=>{ray.setFromCamera({x:x/width*2-1,y:1-y/height*2},cam);return ray.ray.intersectPlane(level,new T.Vector3())};
  const here=spot(x,y),there=spot(sx,sy);if(!here||!there)break;
  goal.x+=here.x-there.x;goal.z+=here.z-there.z
 }
 focus.copy(from);[zoom,angle]=before;camera();
 if(!moved)return;
 viewBack=wheelGoal=null;viewMove={start:from,point:goal,from:zoom,size,tilt:viewMove?.tilt??cameraRise,fromTilt:cameraRise,time:0,span:.35}
}
function selectableUnits(){return practice?team().filter(u=>(u.station||null)===activeDrill):team().filter(net.owns)}
function refresh(){
 if(acting)return; // One redraw follows once a queued step has been handed out.
 if(blasting){blasting.redraw=true;return} // And one once a blast has hurt everyone it reaches.
 endLoneSquads();
 planPanel();
 const roster=$('roster'),actions=$('abilities'),range=$('rangeTools');
 for(const panel of [roster,actions,range])panel.replaceChildren();
 let el=roster;
 if(ambush&&!phase)return;
 function button(name,fn,on){let b=document.createElement('button');b.innerHTML=name;b.onclick=fn;if(on)b.className='active';el.append(b);return b}
 const list=chosen(),foot=list.filter(u=>!u.tank);
 button('Select all · F',()=>select(selectableUnits()));
 const rosterUnits=selectableUnits(),rows=new Map();
 roster.classList.toggle('squads',ambush);
 rosterUnits.forEach((u,i)=>{
  if(!showAllUnits&&!u.selected)return;
  if(ambush){
   const id=u.squad||0;
   if(!rows.has(id)){
    const row=document.createElement('div');rows.set(id,row);roster.append(row);
    row.textContent=id||'★';row.title=id?'Squad '+id:'Command'
   }
   el=rows.get(id)
  }
  const label=u.role==='butler'?'Mr. Bell':({scout:'SC',bazooka:'AT',engineer:'ENG',tank:u.kind?.tag||'TANK',gunner:'MG',commander:'CO',medic:'MED',pilot:'PLT',radio:'RAD'}[u.role]||'R')+(ambush||u.crew?'':String(i+1).padStart(2,'0'))+(u.squadUp?' ['+u.squadUp.n+']':'');
  button(label+(creek&&relay.carrier===u&&hold<6?' · Fuse':'')+'<i style="width:'+100*u.hp/(u.max||100)+'%"></i>',()=>{if(doubled(u)&&!u.squadUp)return select(sameType(u));select([u]);focus.copy(u.p);viewMove=viewBack=null},u.selected)
 });
 if(practice){el=range;practiceButtons(button)}
 el=actions;
 if(operation)operation.actions?.(button);
 layout?.buttons?.(button);
 trainButtons(button,list);
 if(!list.length)return;
 conceptTanks?.actions(button);
 vehicleButtons(button);squadButtons(button,list);
 if((operation||ambush||practice||layout)&&phase&&list.includes(activeHero())){button('',useCigar).id='recover';cigarButton()}
 if((operation||ambush||practice||layout)&&foot.some(v=>v.role==='gunner'))button('B  Sandbags',deployBags);
 if(foot.some(u=>u.role==='engineer')){
  const service=button('Service',serviceTeam);service.id='service';
  service.title='Patches up nearby armor, restores one grenade to each soldier within 4 m, then keeps repairing the closest damaged tank. 24 s cooldown. Right-click a damaged tank to repair it any time.'
 }
 if(practice&&foot.length){
  button('R Reload',reloadSelected);
  if(!activeDrill&&foot.some(u=>u.frags<fragLimit(u)))button(kids?'Refill balloons':'Refill grenades',()=>{
   for(const u of foot)u.frags=fragLimit(u);
   refresh()
  })
 }
 const commander=foot.find(u=>u.role==='commander');
 if(commander&&!practice)button('Stay back',keepBack,commander.keepBack).title='Keep the Commander in the rear on future group moves';
 if(foot.length)button('X  Spread out',toggleSpread,foot.every(u=>u.spreadOut));
 if(foot.length)button('O  Overwatch',overwatch,foot.every(u=>u.watch&&!u.prone)).title='Crouch, hold this exact spot and react at once. He will not run to cover or step aside until you move him.';
 if(!tutorial){
  const armed=list.filter(u=>u.role!=='butler');
  if(armed.length)button('H  Hold Fire',toggleReturnFire,armed.every(u=>u.passive)).title='Your men only fire if fired upon. Attack orders still work.';
  const watchers=foot.filter(u=>u.role!=='butler');
  if(watchers.length)button('Auto Overwatch',toggleAutoWatch,watchers.every(autoOn)).title='The selected soldiers go on Overwatch by themselves whenever they stop moving. Settings has the default for everyone. They react at once but hold their spot instead of running to cover.'
 }
 if(!tutorial&&list.some(hasSmoke)){button('',popSmoke).id='smoke';smokeButton()}
 const scouts=foot.filter(u=>u.role==='scout');
 if(scouts.length)button('Z  Prone',toggleProne,scouts.every(u=>u.prone)).title='Lie down for 30% more range. Orders make him crawl until you press Z again.';
 const carriers=(thrower?[thrower]:foot).filter(fragLimit);
 if(list.includes(ridge.butler)){
  button('T  Tangerine line',()=>bellLine());
  button((carriers.some(u=>u.frags)?'':'G  ')+'Throw tangerine',()=>toggleThrow(true),thrower===ridge.butler)
 }
 if(carriers.length)button((kids?'G Balloon  ':'G Frag  ')+(carriers.length===1?carriers[0].frags+'/'+fragLimit(carriers[0]):carriers.filter(u=>u.frags).length+' ready'),toggleThrow,grenading)
}
// A second click on the same soldier takes everyone of that type on the screen. In a
// squad the first click takes all of it and the second only him.
let lastPick=null;
function doubled(u){
 const now=performance.now(),again=lastPick?.u===u&&now-lastPick.at<380;
 lastPick=again?null:{u,at:now};return again
}
const unitType=u=>u.tank?'tank':u.role||'rifle';
function sameType(u){
 return selectableUnits().filter(v=>{
  if(v===u)return true;
  const [x,y]=at(v.p,.94);
  return !v.squadUp&&unitType(v)===unitType(u)&&x>=0&&x<=width&&y>=0&&y<=height
 })
}
function select(list){
 toyTrain.on=false;
 if(ridge.butler&&list.includes(ridge.butler)&&(list.length===1||!ridge.butler.selected))bellLine(true);
 // Selecting anyone in a pen that has been opened hands that pen back to the player.
 if(tutorial){
  const other=list.find(u=>u.station?.open);
  if(other&&!list.some(u=>u.station&&u.station===activeDrill))activeDrill=other.station;
  list=list.filter(u=>u===ridge.hero||u.station===activeDrill)
 }
 if(practice&&!tutorial&&list.length)activeDrill=list[0].station||null;if(practice&&list.length&&list.every(v=>v.lane>=10))rangeBank=2;else if(practice&&list.length&&list.every(v=>v.lane>=5))rangeBank=1;else if(practice&&list.length&&list.every(v=>v.lane<5))rangeBank=0;if(grenading&&!list.includes(thrower))cancelThrow();for(let u of team())u.selected=list.includes(u);refresh()}
function point(x,y){ray.setFromCamera({x:x/width*2-1,y:1-y/height*2},cam);const d=ray.ray.direction;if(d.y>-.03){d.y=-.03;d.normalize()}return ambush||creek||operation?.height?terrainPoint():ray.ray.intersectPlane(plane,new T.Vector3())}
const controlGroups=[];
function groupKey(n,save){
 if(save){
  const squad=chosen();
  controlGroups[n]=squad.length?squad:null;
  say(squad.length?'Group '+n+' saved · '+squad.length+' units':'Group '+n+' cleared');return
 }
 const squad=controlGroups[n]?.filter(alive)??team().filter(u=>u.squad===n);
 if(!squad.length)return say('Group '+n+' is empty.');
 select(squad);focus.copy(squad[0].p)
}
let pointer=null,confirmed=null,confirmUntil=0;
function orderTargetAt(x,y,medics=null){
 let best=null,d=Infinity;
 for(const u of units)if((medics?medics.some(m=>treatable(m,u)):u.enemy)&&alive(u)&&u.root.visible&&near(u,x,y)){
  const [a,b]=at(u.p,.95+u.model.position.y*.55);
  const dist=Math.hypot(x-a,(y-b)*.65);
  if(dist<d){d=dist;best=u}
 }
 return best
}
// Which side of the cover an order means. A click on a face means that face. The top of a
// wall, or a row of sandbags, could mean either side, so enemies in view decide.
function coverSide(p,wall,need){
 const foes=p.top||wall.sand?units.filter(v=>v.enemy&&!v.lost&&alive(v)&&v.root.visible&&D(v.p,p)<45):[],sides=[];
 for(const s of slots){
  if(s.b.destroyed||s.b!==wall&&!wall.row?.includes(s.b))continue;
  const d=D(s.p,p);if(d>3.5)continue;
  let e=sides.find(e=>e.normal.dot(s.normal)>.99);
  if(!e)sides.push(e={normal:s.normal,d:Infinity,room:0});
  e.room++;if(d<e.d){e.d=d;e.at=s.p}
 }
 // A narrow end with too little room for the group gives way to the long side beside it.
 for(const e of sides)e.cost=e.d+Math.min(1,.3*Math.max(0,need-e.room))+(p.top?3:1.2)*foes.filter(v=>v.p.clone().sub(p).dot(e.normal)>0).length/(foes.length||1);
 return sides.sort((a,b)=>a.cost-b.cost)[0]
}
// Everyone the wall has no room for stays on the same side of it: first at other cover close
// by that faces the same way, then in rows behind the wall. A tree, a post or anything else too
// narrow for a row gets a loose wedge behind it, never one long file.
function coverSpares(plan,list,side,wall,reserved){
 const {normal,at}=side,across=V(normal.z,-normal.x),taken=[...reserved].map(s=>s.p);
 const parts=wall.row||[wall],ends=parts.flatMap(b=>{const c=V(b.x,b.z).sub(at).dot(across),h=Math.abs(across.x)*b.w/2+Math.abs(across.z)*b.d/2;return [c-h,c+h]});
 const low=Math.min(...ends)+.3,high=Math.max(low,Math.max(...ends)-.3),narrow=high-low<2.3;
 const free=q=>taken.every(o=>D(o,q)>.83)&&!units.some(v=>!list.includes(v)&&alive(v)&&D(v.p,q)<.83)&&clear(at,q,.01);
 const rows=[];
 for(let row=1;row<=8;row++)for(let i=0;i<(narrow?row+1:9);i++){
  // A wedge's rows hold two, three, four and so on, each filled from its middle outwards.
  const x=(i%2?-1:1)*(narrow?(row%2?i|1:2*Math.ceil(i/2))*.8:Math.ceil(i/2)*1.15);if(!narrow&&i&&(x<low||x>high))continue;
  const q=at.clone().addScaledVector(normal,row*1.2).addScaledVector(across,narrow?x:clamp(x,low,high));
  if(!hit(q.x,q.z,.31)&&(!(ambush||harbor)||insideMap(q.x,q.z,1))&&outOfPlay(q)<=0)rows.push(groundV(q.x,q.z))
 }
 list.forEach((u,i)=>{
  if(u.tank||plan[i])return;
  const s=slots.filter(s=>!s.b.destroyed&&s.normal.dot(normal)>.99&&D(s.p,at)<(narrow?7:5.5)&&s.p.clone().sub(at).dot(normal)>-1.2&&!reserved.has(s)&&free(s.p)).sort((a,b)=>D(a.p,at)-D(b.p,at))[0];
  if(s){plan[i]=s;reserved.add(s);taken.push(s.p);return}
  const q=rows.find(free);
  if(q){plan[i]={spare:true,p:q};taken.push(q)}
 })
}
function coverPlan(p,list){
 if(list.some(u=>!u.tank)){
  const t=p.coverTank||units.find(v=>v.tank&&!v.enemy&&alive(v)&&v.station===list[0].station&&D(v.p,p)<tkSide(1.55));
  if(t)return rearPlan(t,list)
 }
 const wall=hit(p.x,p.z,.72)||bagsAt(p,.83);
 if(!wall||!list.length)return [];
 if(wall.h>1.35&&(Math.abs(p.x-wall.x)>wall.w/2+.42||Math.abs(p.z-wall.z)>wall.d/2+.42))return [];
 const foot=list.filter(u=>!u.tank);
 const side=coverSide(p,wall,foot.length);
 if(!side)return [];
 // The group's own soldiers never block a place, since they are all about to move. Medics pick last.
 const reserved=new Set(),plan=list.map(()=>undefined);
 for(const u of foot.sort((a,b)=>rearRank(a)-rearRank(b))){
  const s=chooseCover(u,side.at,Math.max(1.65,list.length*1.15),null,wall,side.normal,reserved,list);
  if(s){reserved.add(s);plan[list.indexOf(u)]=s}
 }
 coverSpares(plan,list,side,wall,reserved);
 plan.anchor=side.at;return plan
}
// Pick the actual surface under the mouse. A ground-plane projection alone
// can land several metres behind a building at this camera angle.
const faces=blocks.concat(houses.map(H=>H.hull)).filter(b=>b.h>=.54&&!b.wire&&!b.door).map(b=>({
 b,hull:houses.find(H=>H.hull===b),box:new T.Box3(V(b.x-b.w/2,b.z-b.d/2,heightAt(b.x,b.z)),V(b.x+b.w/2,b.z+b.d/2,b.h+heightAt(b.x,b.z)))
}));
function orderPoint(x,y){
 const ground=point(x,y);
 const list=chosen();
 if(list.some(u=>!u.tank))for(const t of units){
  if(t.tank&&!t.enemy&&alive(t)&&t.station===list[0].station&&near(t,x,y)){
   ground.coverTank=t;return ground
  }
 }
 const floor=storeyPoint(x,y,list);point(x,y);
 if(floor?.down)return floor.down;
 if(floor){ground.tower=floor.t;ground.spot=floor.p;return ground}
 if(list.some(u=>!u.tank)){const t=towerAt(x,y);if(t){ground.tower=t;return ground}}
 let nearest=Infinity,result=ground;
 const p=new T.Vector3();
 for(const {b,box,hull} of faces){
  if(b.destroyed||faceHidden(b,hull))continue;
  if(!ray.ray.intersectBox(box,p))continue;
  const dist=ray.ray.origin.distanceToSquared(p);
  if(dist>=nearest)continue;
  nearest=dist;
  const dx=p.x-b.x,dz=p.z-b.z;
  const horizontal=b.w/2-Math.abs(dx)<b.d/2-Math.abs(dz);
  result=horizontal?V(b.x+Math.sign(dx||1)*(b.w/2+.36),p.z):V(p.x,b.z+Math.sign(dz||1)*(b.d/2+.36));
  result.top=p.y>box.max.y-.001
 }
 return result
}
function shieldAnchor(s){
 const p=s.p.clone(),b=s.b;
 // Project onto the face, just inside the corner, above the stance point.
 if(s.escort)return b.tank.p.clone().addScaledVector(s.normal,tkEnd(1.55)).addScaledVector(s.out,tkSide(.84)).add(V(0,0,1.18));
 else if(b.tank)p.addScaledVector(s.normal,-.5);
 else if(b.sand)p.addScaledVector(s.normal,-.93);
 else if(s.normal.x)p.x=b.x+s.normal.x*b.w/2;
 else p.z=b.z+s.normal.z*b.d/2;
 if(s.out)p.addScaledVector(s.out,-.32);
 p.y=heightAt(p.x,p.z)+(s.full?1.43:b.h*.55);
 return p
}
function shield(s,preview=false){
 const [x,y]=at(shieldAnchor(s),0);
 const color=s.full?'#51ffd1':'#ffc45b';
 const scale=clamp(height/zoom/42,.7,1)*(preview?1.25:.94);
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.lineJoin='round';
 ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(12,-9);ctx.lineTo(11,1);
 ctx.quadraticCurveTo(10,9,0,15);ctx.quadraticCurveTo(-10,9,-11,1);
 ctx.lineTo(-12,-9);ctx.closePath();
 ctx.strokeStyle='#111d23';ctx.lineWidth=5;ctx.stroke();
 ctx.fillStyle='#152329';ctx.fill();ctx.strokeStyle='#fffbe5';ctx.lineWidth=1.8;ctx.stroke();
 ctx.clip();
 ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(9,-7);ctx.lineTo(8,1);
 ctx.quadraticCurveTo(7,7,0,12);ctx.quadraticCurveTo(-7,7,-8,1);
 ctx.lineTo(-9,-7);ctx.closePath();ctx.clip();
 ctx.fillStyle=color;ctx.fillRect(-10,s.full?-11:0,20,25);
 ctx.fillStyle='#06232144';ctx.fillRect(0,-12,12,25);
 if(!s.full){ctx.fillStyle='#fff4d3';ctx.fillRect(-10,-1,20,1.5)}
 ctx.restore();
}
// A ring on the ground where one unit will stand.
function spotMark(p,tank){
 const [x,y]=at(p,.05),r=Math.max(5,(tank?tk(1.2):.42)*height/zoom);
 ctx.beginPath();ctx.ellipse(x,y,r,r*cameraRise/Math.hypot(55,cameraRise),0,0,7);
 ctx.fillStyle='#ffe58633';ctx.fill();ctx.strokeStyle='#321e10ce';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='#ffe586';ctx.lineWidth=2.5;ctx.stroke()
}
// Range rings for weapons, grenades and queued throws, drawn the same way for all of them.
// Where several overlap only the outside is drawn.
function rangeRings(list){
 ctx.save();ctx.lineJoin='round';ctx.beginPath();
 for(const c of list){
  const n=Math.max(64,Math.ceil(2*Math.PI*c.r/.9));let open=false;
  for(let i=0;i<=n;i++){
   const a=i*2*Math.PI/n,x=c.p.x+c.r*Math.cos(a),z=c.p.z+c.r*Math.sin(a);
   if(list.some(o=>o!==c&&Math.hypot(x-o.p.x,z-o.p.z)<o.r)){open=false;continue}
   const xy=at(groundV(x,z),.055);if(open)ctx.lineTo(...xy);else ctx.moveTo(...xy);open=true
  }
 }
 ctx.setLineDash([9,7]);ctx.lineWidth=4;ctx.strokeStyle='#16190ebb';ctx.stroke();
 ctx.lineWidth=2;ctx.strokeStyle='#fff2aa';ctx.stroke();ctx.restore()
}
function targetMark(u,active){
 const [x,y]=at(u.p,.92+u.model.position.y*.55);
 const h=clamp(height/zoom*.77,19,115),w=h*.67;
 const c=kids?'#4af3ff':'#ff3737';
 ctx.save();ctx.lineJoin='round';ctx.beginPath();
 const [a,b]=at(u.p,.06);
 ctx.ellipse(a,b,Math.max(14,.61*height/zoom),Math.max(8,.39*height/zoom),0,0,7);
 for(const i of [-1,1])for(const j of [-1,1]){
  ctx.moveTo(x+i*w,y+j*(h-9));ctx.lineTo(x+i*w,y+j*h);ctx.lineTo(x+i*(w-9),y+j*h)
 }
 ctx.strokeStyle='#241517';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle=c;ctx.lineWidth=2.8;ctx.stroke();
 const msg=active?(kids?'Splash!':'Target assigned'):planning()?'Right-click to queue attack':(kids?'Right-click to splash':'Right-click to attack');
 const cx=clamp(x,92,width-92),cy=y-h>64?y-h-33:y+h+26;
 ctx.fillStyle='#1e1414';ctx.fillRect(cx-84,cy-13,168,26);
 ctx.fillStyle=c;ctx.fillRect(cx-84,cy-13,4,26);
 ctx.font='bold 14px Segoe UI';ctx.textAlign='center';ctx.fillStyle='#fff9ea';ctx.fillText(msg,cx,cy+5);ctx.restore()
}
function hoverOrders(){
 if(conceptTanks?.reticle()){previewStation=false;highlightObject(null);return}
 previewStation=false;
 if(grab||drawing()){highlightObject(null);canvas.style.cursor=grab?'grabbing':'crosshair';if(!grab&&!paused)lineOverlay();return}
 const list=chosen();
 const aim=pointer&&list.length&&!paused&&!drag&&!grenading&&!plotting;
 if(practice&&pointer&&!paused&&!drag&&!grenading&&instructorAt(pointer.x,pointer.y)){highlightObject(null);canvas.style.cursor='pointer';return}
 const forcing=aim&&(keys.control||pointer.ctrlKey);
 const drillOrder=aim&&tutorial&&!forcing&&basicOrderAt(pointer.x,pointer.y);
 const target=aim&&!forcing?drillOrder?.target||orderTargetAt(pointer.x,pointer.y):null;
 const forced=forcing?forcePick(pointer.x,pointer.y,list):aim&&!target?sceneryPick(pointer.x,pointer.y,false):null;
 if(aim&&!forcing&&!forced&&!target&&list.some(u=>u.role==='medic')){
  const v=orderTargetAt(pointer.x,pointer.y,list);
  if(v){
   highlightObject(v,true);canvas.style.cursor='pointer';
   const [x,y]=at(v.p,2.8);
   ctx.save();ctx.textAlign='center';ctx.font='bold 13px Segoe UI';
   ctx.fillStyle='#11362e';ctx.fillRect(x-81,y-17,162,22);ctx.fillStyle='#86ffbb';
   ctx.fillText(keys.shift||planning()?'Queue treatment':'Right-click to heal',x,y);ctx.restore();return
  }
 }
 const ack=confirmed&&clock<confirmUntil&&alive(confirmed)&&confirmed.root.visible&&list.length&&!paused;
 const patient=ack&&!confirmed.enemy&&list.some(m=>treatable(m,confirmed)&&m.patients?.includes(confirmed))?confirmed:null;
 const mark=target||(ack&&confirmed.enemy?confirmed:null);
 // Stains and closed eyes save and restore materials long after hover ends.
 // Keep all targeting color on the temporary overlay.
 highlightObject(forced||mark||patient,!!patient&&!forced&&!mark);
 if(forcing||forced){
  canvas.style.cursor='crosshair';objectBrackets(forced);forceCursor(forced,pointer.x,pointer.y);return
 }
 canvas.style.cursor=target||grenading||plotting?'crosshair':aim&&boundsFrame.out?noEntryCursor:'default';
 if(aim&&boundsFrame.out&&!target)return;
 if(mark)targetMark(mark,ack&&confirmed===mark);
 if(!aim||target)return;
 if(operation?.gateAt?.(pointer.x,pointer.y)||doorAt(pointer.x,pointer.y)||storeyHint(pointer.x,pointer.y))return;
 if(conceptTanks?.hint(pointer.x,pointer.y)||vehicleHint(pointer.x,pointer.y)||towerHint(pointer.x,pointer.y))return;
 const goal=orderPoint(pointer.x,pointer.y),slots=coverPlan(goal,list),taker=taskHint(goal,list);
 if(taker)slots[list.indexOf(taker)]=undefined;
 const plan=slots.filter(Boolean);
 previewStation=plan.some(s=>s.b?.x===-10&&s.full);
 if(!plan.length)squadPreview(goal,list);
 for(let i=plan.length-1;i>=0;i--)if(plan[i].spare)spotMark(plan[i].p);else shield(plan[i],true)
}
// An in-range target can still be hidden by a wreck. Walk only as far
// along a real route as necessary to get a clear shot.
function firingRoute(u,from,target,r){
 // Hulls are dynamic and absent from the terrain grid. Find a clear
 // shoulder on this side before considering an approach through the hull.
 if(!u.tank&&D(from,target.p)<unitRange(u)&&!clearArmor({...u,p:from,exposed:null},target)){
  const side=Y.clone().cross(target.p.clone().sub(from)).normalize();
  for(let i=1;i<=14;i++)for(const sign of [-1,1]){
   const p=from.clone().addScaledVector(side,sign*i*.5);p.y=heightAt(p.x,p.z);
   if(D(p,target.p)>=unitRange(u)-.1||!clear(from,p,r)||!sightline(p,sight(target),.1))continue;
   const probe={...u,p,exposed:null};
   if(clearArmor(probe,target)&&clearArmor({...u,p:from,exposed:null},probe))return [p]
  }
  return []
 }
 const path=route(from,target.p.clone(),r),leg=[];
 let a=from;
 for(const b of path){
  const steps=a.crossing?1:Math.ceil(D(a,b)/.28);
  for(let j=1;j<=steps;j++){
   const p=j===steps?b:a.clone().lerp(b,j/steps);
   if(D(p,target.p)>unitRange(u)-.25||D(p,target.p)<(u.role==="butler"?.66:1)||!sightline(p,sight(target),.12))continue;
   if(!clearArmor({...u,p,exposed:null},target))continue;
   return [...leg,p]
  }
  leg.push(b);a=b
 }
 return []
}
// Where the i-th of n units stands around the point of an ordinary group move.
function gridOffset(i,n){
 if(n===1)return V(0,0);
 const cols=n>4?Math.ceil(Math.sqrt(n)):2;
 return V((i%cols-(cols-1)*.5)*1.25,Math.floor(i/cols)*1.24-(n>4?Math.floor((n-1)/cols)*.62:.4))
}
function order(p,target,queue,pendingHero=null){
 if(ridge.flight)return;
 if(ambush&&!phase)return;
 if(!pendingHero&&!grenading&&planOrder(p,target))return;
 const list=pendingHero?[pendingHero]:chosen();if(!list.length)return say('Select a rifleman first. F selects the section.');
 if(!target&&!pendingHero&&!grenading&&operation?.service?.(p,list))return;
 if(!pendingHero&&!grenading&&orderSquads(p,target,queue))return;
 if(tutorial&&activeDrill===drills[6]&&list.includes(activeDrill.units[0])){
  if(target)return say('Tank guns disabled for this drill.');
  if(!activeDrill.started&&!p.coverTank&&D(p,activeDrill.units[0].p)>=tkSide(1.55))return say('Place all three riflemen behind the tank first.')
 }
 if(tutorial&&activeDrill===drills[5]&&!activeDrill.started&&(!target||!list.includes(activeDrill.units[0])))return instructorLine(activeDrill,trainingTip(activeDrill));
 if(tutorial&&target&&list.some(u=>u.station!==target.station))return say("Select the team assigned to this station.");
 if(grenading){
  const u=grenadierAt(p);
  if(u!==thrower){endThrow(thrower);equipThrow(u)}
  if(u.climb)return say('Finish climbing first.');
  if(D(u.p,p)>throwRange(u)){if(!approachThrow(u,p))say('No reachable throwing position.');return}
  if(!previewThrow(u,p).valid)return say('Throw blocked by cover.');
  u.toss.goal=p.clone();grenading=false;notice=0;refresh();return
 }
 // Preserve the attack between queued moves, even if the Commander is deselected.
 if(tutorial&&!pendingHero&&list.length===1&&list[0]===ridge.hero){
  const h=ridge.hero;
  if(!queue)h.orders=[];
  else if(h.path.length||h.focus||h.orders.length){
   h.orders.push({p:p.clone(),target});return
  }
 }
 if(!target&&!pendingHero&&!p.coverTank&&!p.tower&&outOfPlay(p)>boundSlack)return refuseOrder(p);
 if(p.tower&&!target)return p.tower.cells?storeyOrder(p.tower,list,queue,p):towerOrder(p.tower,list,queue);
 const line=!target&&p.line&&lineUp(list,p.line,queue);
 const resupply=!target&&!line&&truckOpen()&&D(p,cargo.zone)<2.6;
 const repair=!target&&!line&&(relayOrder(p,list)||operation?.repairAt?.(p)||taskOrder(p,list)),worker=repair&&(repair.by||list.find(u=>repair.fuse?u===relay.carrier:u.role==='engineer'));
 if(repair&&!worker)say(repair.prompt||'Send an engineer to repair this substation.');
 const plan=target||resupply||worker&&!repair.fuse||line?[]:coverPlan(p,list);
 if(repair?.fuse)plan[list.indexOf(worker)]=undefined;
 // Nobody in a group is sent to the other side of a wall from where it was ordered.
 const anchor=plan.anchor||p,walled=!hit(anchor.x,anchor.z,.01);
 const squad=wholeSquad(list);
 const march=!target&&!resupply&&!plan.some(s=>s?.escort)&&(squad?squadFormation(list,p,queue,squad):!line&&marchFormation(list,p,queue));
 if(squad&&march&&!line){squad.dir=march.dir;squad.goal=p.clone()}

 const destinations=[];
 if(target&&activeDrill&&target.station===activeDrill){
  if(tutorial&&activeDrill===drills[0]&&!activeDrill.started&&!activeDrill.inCover)return instructorLine(activeDrill,trainingTip(activeDrill));
  if(tutorial&&activeDrill===drills[6]&&!activeDrill.started)return say('Take cover behind the tank first.');
  if(activeDrill===drills[3]&&!activeDrill.started)return say('Press O to start the patrol.');
  startDrill(activeDrill)
 }
 const wide=list.filter(u=>!u.tank&&u.spreadOut&&!(u.slot?.escort&&list.includes(u.slot.b.tank)));
 const spacing=!target&&wide.length>1?spreadOffsets(wide):null;
 // Keep left-to-right order as the squad approaches in an arc.
 let approach;
 if(target&&wide.length>1){
  approach=wide.reduce((v,u)=>v.add(u.p),V(0,0)).divideScalar(wide.length).sub(target.p);
  approach.y=0;
  if(!approach.lengthSq())approach.z=1;
  const across=Y.clone().cross(approach);
  wide.sort((a,b)=>a.p.dot(across)-b.p.dot(across))
 }
 confirmed=target;confirmUntil=clock+.8;
 list.forEach((u,i)=>{
  if(!target&&u.slot?.escort&&list.includes(u.slot.b.tank))return;
  if(plan[i]?.escort){
   takeControl(u);u.watch=false;u.focus=null;u.post=false;u.slot=plan[i];followRear(u,u.slot);return
  }
  if(p.coverTank)return;
  if(target&&u.role==='butler'){
   if(target.tank){if(list.length===1)say('Mr. Bell cannot damage armor.');return}
   takeControl(u);u.slot=null;u.watch=false;u.focus=target;u.chaseAt=0;
   if(!queue)u.path=[];
   return
  }
  if(target)u.holdFire=false;
  if(target&&u.slot?.escort&&D(u.p,target.p)<unitRange(u)&&sightline(sight(u),sight(target),0)){
   u.forced=null;u.focus=u.slot.center?null:target;return
  }
  if(target&&u.tower){takeControl(u);u.focus=target;if(D(u.p,target.p)>unitRange(u)&&list.length===1)say('Out of range from up here.');return}
  takeControl(u);u.focus=target;u.pursuing=null;u.lastAim=target?.p.clone();u.chaseAt=clock+.45;u.balked=null;
  if(target&&(u.watch||u.slot)&&clearArmor(u,target)&&D(u.p,target.p)<unitRange(u)&&(sightline(sight(u),sight(target),0)||corner(u)&&fightingPosition(u.slot,target)))return;
  u.watch=false;u.slot=null;u.coverCheck=0;if(!queue)u.path=[];
  if(u.role==='gunner')u.post=false;
  let q=p.clone().add(gridOffset(i,list.length));if(list.length===1||u.tank&&list.every(v=>v===u||v.slot?.b.tank===u))q=p.clone();
  if(march?.offsets?.has(u))q=p.clone().add(march.offsets.get(u));
  else if(spacing?.has(u))q=p.clone().add(spacing.get(u));
  if(target){
   const delta=u.p.clone().sub(target.p);
   if(delta.length()<unitRange(u)-.1&&sightline(sight(u),sight(target),0)&&clearArmor(u,target))return;
   if(approach&&wide.includes(u)){
    const rank=wide.indexOf(u)-(wide.length-1)/2;
    delta.copy(approach).applyAxisAngle(Y,rank*Math.min(2.6/(unitRange(u)-2),Math.PI/wide.length))
   }
   q=target.p.clone().addScaledVector(delta.normalize(),unitRange(u)-2)
  }
  if(plan[i]&&!u.tank){q=plan[i].p.clone();if(!plan[i].spare)u.slot=plan[i]}
  if(line&&line.has(u))q=line.get(u).clone();
  if(practice&&u.station===drills[5]&&u===u.station.units[1]){
   const d=u.station,foes=d.units.filter(v=>v.enemy&&alive(v));
   d.ordered=d.started&&u.slot?.b===d.props[1];
   d.coveredBound=!!(d.ordered&&foes.length&&foes.every(suppressed))
  }
  if(u===worker)q=repair.work.clone();
  else if(!plan[i]&&!line&&list.length>1){
   const available=v=>(target||!walled||clear(anchor,v,.01))&&(!worker||D(v,repair.work)>.88)&&!hit(v.x,v.z,girth(u))&&(!(ambush||harbor)||insideMap(v.x,v.z,1))&&destinations.every(o=>D(v,o.p)>(u.tank||o.tank?tkSide(1.92):.88));
   if(!available(q))for(let j=1;j<=160;j++){
    const trial=q.clone().add(V(Math.sin(j*2.4),Math.cos(j*2.4)).multiplyScalar(.52*Math.sqrt(j)));
    if(available(trial)){q=trial;break}
   }
  }
  destinations.push({p:q,tank:u.tank});
  const from=u.path.at(-1)||u.climb?.end||(u.tower?.t.foot||u.p);
  const radius=girth(u);
  let leg;
  if(target&&!practice&&(!clearArmor(u,target)||!sightline(q,sight(target),.06)||hit(q.x,q.z,radius)||!sightline(from,sight(target),0))){
   leg=firingRoute(u,from,target,radius);
   if(!leg.length)say('No clear firing position.')
  }else leg=route(from,q,radius);
  if(march&&!march.squad&&rearRank(u)&&march.line.some(v=>{
   const rel=v.p.clone().sub(from);
   return rel.dot(march.dir)<0&&Math.abs(rel.dot(march.side))<.76&&rel.length()<4
  })){
   for(const sign of [1,-1]){
    const step=from.clone().addScaledVector(march.side,sign*1.1);
    if(!clear(from,step)||!clear(step,q)||units.some(v=>v!==u&&alive(v)&&D(v.p,step)<.8))continue;
    leg=[step,q];break
   }
  }
  if(!leg.length&&!target&&D(from,q)>.35)say('No path from here.');
  if(march&&march.offsets.has(u))for(const point of leg)point.march=march;
  u.path.push(...leg);
  if(practice&&leg.length&&(activeDrill===drills[4]&&u===activeDrill.units[0]||tutorial&&activeDrill===drills[2]))startDrill(activeDrill);
  const last=u.path.at(-1)||u.p;
  if(!u.tank&&plan[i]&&D(last,q)>.001&&clear(last,q))u.path.push(q)
 });
 refresh();report('click')
}
window.addEventListener?.('pointerdown',unlockSound);
window.addEventListener?.('keydown',unlockSound);
canvas.onpointermove=e=>pointer={x:e.clientX,y:e.clientY,ctrlKey:e.ctrlKey};
canvas.onpointerleave=()=>pointer=null;
canvas.oncontextmenu=e=>e.preventDefault();
// Middle button held: the ground follows the mouse. Right button held: a formation line.
let grab=null,drawn=null;
canvas.onmousedown=e=>{if(e.button===1)e.preventDefault()};
const drawing=()=>drawn&&Math.hypot(drawn.x-drawn.a,drawn.y-drawn.b)>=14;
// A right press on open ground or cover with a group waits for the release, in case it turns into a line.
function canDraw(x,y){
 const list=chosen();
 return !tutorial&&list.length>1&&!orderTargetAt(x,y)&&!operation?.gateAt?.(x,y)&&!doorAt(x,y)&&!storeyPoint(x,y,list)&&!sceneryPick(x,y,false)&&!(leftOrders?friendAt(x,y):orderTargetAt(x,y,list))
}
function drawnLine(){
 const from=point(drawn.x,drawn.y),to=point(drawn.a,drawn.b),p=from.clone().lerp(to,.5);
 p.line={from,to};return p
}
function lineOverlay(){
 const {line}=drawnLine();
 ctx.save();ctx.beginPath();ctx.moveTo(...at(line.from,.05));ctx.lineTo(...at(line.to,.05));
 ctx.strokeStyle='#321e10ce';ctx.lineWidth=6;ctx.stroke();ctx.setLineDash([9,7]);ctx.strokeStyle='#ffe586';ctx.lineWidth=3;ctx.stroke();ctx.setLineDash([]);
 for(const [u,p] of lineUp(chosen(),line,drawn.queue))spotMark(p,u.tank);
 ctx.restore()
}
canvas.onpointerdown=e=>{
 if(insert||operation?.cinematic||paused||!ready||ridge.flight||ambush&&!phase)return;

 let x=e.clientX,y=e.clientY;
 if(operation?.press?.(e.button,x,y))return;
 if(e.button===1){grab={x,y};return}
 if(plotting){drag=null;return plotThrow(x,y)}
 if(e.ctrlKey&&!grenading&&(e.button===0||e.button===2)){
  const list=chosen();drag=null;
  if(list.length)forceOrder(list,forcePick(x,y,list));else say('Select a shooter first.');
  return
 }
 if(tutorial&&!grenading&&(e.button===2||e.button===0&&e.shiftKey)){
  const cmd=basicOrderAt(x,y);
  if(cmd)return order(cmd.p,cmd.target,e.shiftKey)
 }
 if(practice&&(e.button===0||tutorial&&e.button===2)&&!grenading){
  if(soundRange?.click(x,y)||arcade?.click(x,y)||drillLabels({x,y}))return
  const instructor=instructorAt(x,y);
  if(instructor){briefDrill(instructor);return}
 }
 if(grenading)return order(throwPoint(x,y),orderTargetAt(x,y),false);
 if(e.button===2){
  if(!e.finger&&canDraw(x,y)){drawn={x,y,a:x,b:y,queue:e.shiftKey};return}
  // With left-click orders, the right button only does something to a friend.
  if(leftOrders&&!onPhone&&!e.finger&&!(chosen().length&&friendAt(x,y))){select([]);return}
  orderAt(x,y,e.shiftKey)
 }else drag={x,y,a:x,b:y}
}
function orderAt(x,y,queue){
 // An Engineer sent on his own to a damaged mech or vehicle repairs it before he would climb in.
 const wrenches=chosen(),broken=wrenches.length&&wrenches.every(u=>u.role==='engineer')&&!orderTargetAt(x,y)&&orderTargetAt(x,y,wrenches);
 if(broken)return assignMedic(wrenches,broken,queue);
 if(conceptTanks?.orderAt(x,y)||boardOrder(x,y)||trainOrder(x,y))return;
 let t=orderTargetAt(x,y);
 if(!t){
  if(operation?.gateAt?.(x,y))return operation.toggleGate();
  const door=doorAt(x,y);if(door)return workDoor(door);
  const barrel=sceneryPick(x,y,false);
  if(barrel&&chosen().length)return forceOrder(chosen(),barrel);
  const medics=chosen().filter(u=>u.role==='medic'||u.role==='engineer');
  const v=medics.length&&orderTargetAt(x,y,medics);
  if(v)return assignMedic(medics,v,queue)
 }
 order(t?t.p:orderPoint(x,y),t,queue)
}
const friendAt=(x,y)=>team().find(u=>near(u,x,y));
function near(u,x,y){
 if(u.fleeing){
  const [fx,fy]=at(u.p,(u.role==="commander"?2.34:2.02)+u.model.position.y);
  if(Math.abs(fx-x)<53&&y>=fy-29&&y<fy+7)return true
 }
 if(u.beast){const [i,j]=at(u.p,1.15);return Math.hypot(x-i,(y-j)*.6)<Math.max(24,.85*height/zoom)}
 let [i,j]=at(u.p,u.kind?.tall||.95+u.model.position.y*.55);return Math.hypot(x-i,(y-j)*.65)<Math.max(17,(u.kind?.wide||(u.kind?.tall?1.7:u.tank?tk(1.36):.56))*height/zoom)}
// Zoom affects only the orthographic scale. Explicit range presets own pitch and framing.
let wheelGoal=null,viewMove=null,viewBack=null;
function rangeView(point,size,yaw=0,tilt=46,span=.58){
 wheelGoal=null;
 viewMove={start:focus.clone(),point,from:zoom,size,tilt,fromTilt:cameraRise,time:0,span};
 turnFrom=angle;turnClock=0;turnDuration=span;goalAngle=angle+wrap(yaw-angle)
}
// Look at something for a moment, then hand the view back where it was. Any
// camera input from the player keeps them where they are instead.
function glance(point,size,yaw=0,hold=2.8,tilt=46){
 const back=viewBack||{focus:focus.clone(),zoom:wheelGoal??zoom,yaw:goalAngle,tilt:cameraRise};
 rangeView(point,size,yaw,tilt);viewBack={...back,at:clock+hold}
}
// The view gathers speed while a key is held and coasts briefly after it is let go.
const glide={x:0,z:0};
function pan(x,z,dt){
 const long=Math.hypot(x,z)||1,held=x||z,k=1-Math.exp(-dt*(held?4.2:9.5));
 glide.x+=(x/long*1.12-glide.x)*k;glide.z+=(z/long*1.12-glide.z)*k;
 if(!held&&(Math.hypot(glide.x,glide.z)<.004||viewMove))glide.x=glide.z=0;
 if(glide.x||glide.z)focus.addScaledVector(V(glide.x,glide.z).applyAxisAngle(Y,angle+cameraOffset),dt*zoom)
}
// The shadow map covers the whole view at any zoom, so nothing gains a shadow at its edge.
let shadowReach=ambush?0:33;
const sunward=ambush?V(-19.2,12.8,32):V(-23,16,32);
function sunFollows(){
 const reach=Math.max(33,8*Math.ceil(Math.hypot(zoom*width/height,zoom*Math.hypot(55,cameraRise)/cameraRise)/16));
 if(reach!==shadowReach){
  shadowReach=reach;Object.assign(sun.shadow.camera,{left:-reach,right:reach,top:reach,bottom:-reach,far:3.1*reach});sun.shadow.camera.updateProjectionMatrix()
 }
 sun.target.position.copy(focus);sun.target.updateMatrixWorld();sun.position.copy(sunward).multiplyScalar(reach/33).add(focus)
}
function easeView(dt){
 if(viewBack&&clock>=viewBack.at){const b=viewBack;viewBack=null;rangeView(b.focus,b.zoom,b.yaw,b.tilt)}
 if(viewMove){
  const v=viewMove;
  v.time+=dt;
  const k=smooth(v.time/v.span);
  focus.lerpVectors(v.start,v.point,k);
  cameraRise=v.fromTilt+(v.tilt-v.fromTilt)*k;
  zoom=v.from+(v.size-v.from)*k;
  if(k===1)viewMove=null
 }
 if(wheelGoal!==null){
  zoom+=(wheelGoal-zoom)*(1-Math.exp(-dt*19));
  if(Math.abs(zoom-wheelGoal)<.001){zoom=wheelGoal;wheelGoal=null}
 }
}
window.onpointermove=e=>{
 if(drag){drag.a=e.clientX;drag.b=e.clientY}
 if(grab&&!(e.buttons&4))grab=null;
 if(drawn&&!(e.buttons&2))drawn=null;
 if(drawn){drawn.a=e.clientX;drawn.b=e.clientY}
 if(grab){
  if(!paused&&!insert&&!operation?.cinematic){viewMove=viewBack=null;dragView(e.clientX-grab.x,e.clientY-grab.y)}
  grab.x=e.clientX;grab.y=e.clientY
 }
};
window.onpointerup=e=>{
 if(operation?.lift?.())return;
 if(grab){grab=null;return}
 if(drawn){
  const {x,y,queue}=drawn,p=drawing()&&drawnLine();drawn=null;
  if(paused||ended||operation?.cinematic||!chosen().length)return;
  if(p)order(p,null,queue);else if(leftOrders)select([]);else orderAt(x,y,queue);
  return
 }
 if(!drag)return;let {x,y,a,b}=drag;drag=null;
 const click=Math.hypot(x-a,y-b)<6;
 let arr=team().filter(u=>{let [i,j]=at(u.p,.94);return click?near(u,x,y):(i-a)*(i-x)<=0&&(j-b)*(j-y)<=0});
 if(click&&arr.length){
  const u=arr.sort((p,q)=>{const [a,b]=at(p.p,.94),[c,d]=at(q.p,.94);return Math.hypot(a-x,b-y)-Math.hypot(c-x,d-y)})[0];
  arr=doubled(u)?u.squadUp?[u]:sameType(u):withSquad(arr)
 }else{lastPick=null;arr=withSquad(arr)}
 if(click&&!arr.length&&trainAt(x,y))return selectTrain();
 if(click&&!arr.length&&!(leftOrders&&chosen().length)&&operation?.pick?.(x,y))return;
 // A plain left click away from the squad is an order.
 const asked=click&&leftOrders&&!onPhone&&!e.finger&&tutorial&&nextClick();
 if(asked&&asked.text==='RIGHT-CLICK'){const [i,j]=at(asked.p,Math.min(asked.rise,1));if(Math.hypot(i-x,j-y)<30)return orderAt(x,y,e.shiftKey)}
 if(click&&!arr.length&&leftOrders&&!onPhone&&!e.finger){
  const cmd=tutorial&&basicOrderAt(x,y);
  if(cmd)return order(cmd.p,cmd.target,e.shiftKey);
  if(chosen().length||toyTrain.on||operation?.gateAt?.(x,y)||doorAt(x,y))orderAt(x,y,e.shiftKey);
  return
 }
 select(e.shiftKey?[...chosen(),...arr]:arr)
}
canvas.onwheel=e=>{
 if(paused||insert||operation?.cinematic)return;
 const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?height:1);
 viewBack=null;
 const size=clamp((viewMove?.size??wheelGoal??zoom)*Math.exp(delta*.001),practice||ssfTest?1.35:4.5,ambush||harbor?83:practice?Math.max(144,116*height/width):Math.max(41,fieldLimit*1.05));
 if(viewMove)viewMove.size=size;else wheelGoal=size
};
function mapScale(){return harbor?300/192:ambush?ridge.scale:practice?300/(tutorial?146:156):creek?2.5:fieldScale}
$('map').onclick=e=>{
 viewMove=viewBack=null;
 const r=e.target.getBoundingClientRect(),span=300/mapScale();
 focus=V(((e.clientX-r.left)/r.width-.5)*span,(practice?tutorial?-13:-2:creek?creekMid:0)+((e.clientY-r.top)/r.height-.5)*span)
};
function speedUI(){
 $('speed').value=speeds.indexOf(rate);
 $('speedText').textContent=rate+'x'
}
$('speed').oninput=e=>{rate=speeds[+e.target.value];speedUI();savePrefs()};
let creekScore;
function pause(show){
 if(ended)return;
 if(!show&&operation?.intro){operation.intro();operation.intro=null}
 paused=show;$('dialog').hidden=!show;$('pause').textContent=show?'Resume':'Pause';
 if(show||!volume)creekScore?.pause();
 else if(creek&&typeof Audio!=='undefined'){
  creekScore??=new Audio('audio/Hold-the-Frequency.mp3');
  creekScore.loop=true;
  creekScore.volume=.32*volume;
  creekScore.play().catch(()=>{});
 }
 if(show){
 $('dialog').innerHTML='<small>FIELD MANUAL &nbsp; / &nbsp; PAUSED</small><h2>Dry Creekbed</h2>Find the scouts and medic at the star. Stop at the cargo truck’s tailgate to retrieve the fuse, then restore the north relay to warn the convoy. The medic automatically treats nearby wounded allies when free. Stay inside the gold ring for six seconds. Each extra soldier adds 50% speed. Leaving or nearby enemies pause repairs.<p><b>Left click / drag</b> select · <b>Double-click</b> every unit of that type on screen · <b>F</b> select all · <b>Tab</b> next unit, <b>Shift + Tab</b> previous<br><b>Right click</b> move or target · <b>Shift</b> add a waypoint · <b>Hold right and drag</b> draw a line for the group to form up on<br><b>V</b> queue orders for later: move, attack, throw and use abilities as usual and each order is numbered instead of carried out. <b>Enter</b> executes them all together, <b>Shift + Enter</b> only the selection. <b>Backspace</b> undoes the last one. A unit must be within '+planRadius+' m of where its orders start.<br><b>Medic</b> right-click a green-marked ally to heal. Shift + right-click to queue patients.<br><b>Right-click red barrels</b> to ignite them.<br><b>Ctrl + click</b> force fire. Infantry can target friends, snakes or sandbags. Tanks can bombard terrain.<br><b>U</b> tie the selected units into a squad, or split it up · <b>Y</b> change the squad’s shape. One click takes the whole squad, a double-click takes one soldier.<br><b>X</b> toggle wide infantry spacing · <b>O</b> toggle Overwatch. Kneel, aim and hold position. Move to release. Auto Overwatch makes the selected soldiers do it whenever they stop.<br><b>H</b> toggle Return fire only. Those units stay quiet until shot at.<br><b>G</b> then click to throw a grenade within 8.75 m (Commander 12.5 m). Amber targets order a move into range. Riflemen carry two and the Commander carries five. Walk over gold pickups to restock. Inner ring has full effect, fading to zero at the outer edge. Esc cancels.<br><b>K</b> Behemoth smoke. A half circle in front of the turret hides both sides from each other for '+smokeTime+' seconds. Ready again after a minute.<br><b>WASD</b> or <b>hold the middle button</b> pan · <b>Q / E</b> rotate 45° · <b>Wheel</b> zoom<br><b>Ctrl or Shift + 1–4</b> save a group · <b>1–4</b> recall (missions)<br><b>Space</b> center on selection · <b>Esc</b> pause</p>Riflemen fire automatically. Right-click a wall to spread out along that side of it. Anyone it has no room for waits behind on the same side. Half shields mark kneeling cover. Full shields mark standing cover. At corners, soldiers lean out to aim. Flank to get a clear shot.<p><button id="resume" class="active">Resume</button><button id="settings">Settings</button><button onclick="location.reload()">Restart</button><button onclick="location.assign(document.getElementById(&quot;escapeGame&quot;).href)">Main menu</button></p>';
 if(operation)$('dialog').innerHTML=$('dialog').innerHTML.replace(/Dry Creekbed<\/h2>.*?<p>/,operation.title+'</h2>'+foeText(operation.brief)+'<p>'+(operation.howto||'Keep the Commander alive. C heals the Commander. B deploys gunner sandbags.')+'<br>');
 if(ambush)$('dialog').innerHTML=$('dialog').innerHTML.replace(/Dry Creekbed<\/h2>.*?<p>/,'Ambush</h2>Find the four squads and the gunner. Medics move beside their patients to restore 30% every 6.5 seconds. Select the gunner and press B to build permanent sandbags. Use the Behemoth and grenades to break through. Stop at the cargo truck’s tailgate to refill grenades. Keep the Commander alive. Keep the Commander inside the LZ for two uninterrupted seconds. Clear enemies within seven metres.<p><b>C</b> Commander '+(kids?'bubble pipe':'cigar')+' heals up to 50% over 12 seconds. Combat halves the remaining recovery. Cooldown is 30 seconds.<br>');
 if(tutorial)$('dialog').innerHTML=$('dialog').innerHTML.replace(/Dry Creekbed<\/h2>.*?<p>/,'Squad training</h2>Take the Commander to each sergeant and follow his orders. Reset beside a drill restores it, any time you like. Space centers the camera on the selected soldier. Tab switches to the next one.<p>');
 else if(practice)$('dialog').innerHTML=$('dialog').innerHTML.replace(/Dry Creekbed<\/h2>.*?<p>/,'Test Range</h2>Control pens has a lesson for each of the newer controls. 1-5 inspect units. Snake pen visits the rattlesnakes. Reset snakes restores the snakes and their shelters. Choose Awebo pen and right-click inside to visit the flock. Fire lane attacks the left target. Fire 10x attacks the right target with ten times the HP. Dummies reset after two seconds. Specialists opens the Scout, Engineer and Demolitions lanes. Neighbors shows the ranch hands, pilot, cow and dog. SSF targets in the original lanes never fire and return after seven seconds. Choose a tactics station to the right. Position the team, then Start drill for live opposition. Reset restarts just that station. The medic automatically heals the green target, which loses 50 HP three seconds after a full heal. B deploys sandbags. C activates recovery.<p>');
 if(battle)$('dialog').innerHTML=$('dialog').innerHTML.replace(/Dry Creekbed<\/h2>.*?<p>/,layout.name+'</h2>Keep your team standing. <p>');
 if(kids)$('dialog').innerHTML=$('dialog').innerHTML.replace('riflemen','friends').replaceAll('grenade','water balloon').replace('Riflemen fire','Friends splash').replace('Soldiers','Friends').replace('Flank to get a clear shot.','');
 // A mission with its own controls leaves out the squad manual.
 if(operation?.howto)$('dialog').innerHTML=$('dialog').innerHTML.replace(/(<p>WASD[^]*?<br>)[^]*?(?=<p><button id="resume")/,'$1');
 $('dialog').innerHTML=mouseWords($('dialog').innerHTML);
 $('settings').onclick=gameSettings;
 $('resume').onclick=()=>pause(false)
 }}
$('help').onclick=$('pause').onclick=()=>pause(!paused);
// Append playable mission ids in campaign order. An empty slot ends progression.
function nextMission(win,ids=campaignIds){
 const i=ids.indexOf(options.get('mission')||'dry');
 if(!win||layout||battle||practice||i<0||i>=9||!ids[i+1])return null;
 const params=new URLSearchParams(options);
 params.set('mission',ids[i+1]);
 return 'mission.html?'+params
}
function checkpoint(id){
 if(!layout&&!battle&&options.get('campaign')==='texans'&&campaignIds.includes(id)){
  try{localStorage.setItem('oa.texans',id)}catch{say('Campaign save unavailable',4)}
 }
}
function eggStatus(){
 const found=denPrize?!!denPrize.found:ambush?!!ridge.butler:operation?.eggFound?.();
 const total=operation?.eggTotal||1,line=(text,done)=>'<p'+(done?' style="color:#b5d399"':'')+'>'+text+'</p>';
 // A Super Secret Easter Egg is only ever named once it has been found.
 return (found===undefined?'':line('Easter Eggs Found '+Number(found)+'/'+total,found>=total))+(ridge.bigfoot?.found?line('Super Secret Easter Egg Found: Bigfoot',true):'')
}
// The campaign is won. The main menu looks for this once Night Training is locked.
function unlockBonus(){
 let kept=true;try{localStorage.setItem('oa.bonus','1')}catch{kept=false}
 $('dialog').querySelector('h2').insertAdjacentHTML('afterend','<p class="bonus" style="border:1px solid #ffb14f;padding:10px 12px"><strong style="color:#ffb14f">Bonus mission unlocked</strong><br>'+(kept?'You finished the campaign, so Night Training is yours to keep. It’s on the main menu.':'You finished the campaign, but this browser would not save the unlock. Allow site storage and win again to keep it.')+'</p>')
}
function finish(win){
 const next=nextMission(win);
 if(next)checkpoint(campaignIds[campaignIds.indexOf(fieldId)+1]);
 ended=paused=true;$('dialog').hidden=false;
 creekScore?.pause();
 $('dialog').innerHTML='<small>AFTER ACTION &nbsp; / &nbsp; '+(operation?operation.title:ambush?'AMBUSH':battle?'SKIRMISH':'DRY CREEKBED')+'</small><h2>'+(!win&&!kids&&!team().length?'Squad Lost':operation?operation.result:win?ambush?'Commander extracted':battle?'Texans win':'Warning sent':kids?'Nap time!':ambush&&!alive(ridge.hero)?'Commander lost':'Section lost')+'</h2>'+(win&&creek?'<p><b>Convoy radio</b> &nbsp; “Copy, Dry Creek. Four squads diverted. The Commander’s lead vehicles are already in the pass. We’ve lost contact.”</p>':'')+team().length+' standing &nbsp; · &nbsp; '+(operation?.downed?.()??units.filter(u=>u.enemy&&!alive(u)).length)+(kids?' friends napping':' enemies defeated')+' &nbsp; · &nbsp; '+Math.floor(clock)+' seconds'+eggStatus()+'<p>'+(next?'<button class="active" id="nextMission">Next Mission</button>':'')+'<button onclick="location.reload()">Play again</button><button onclick="location.assign(document.getElementById(&quot;escapeGame&quot;).href)">Main menu</button></p>';
 if(!practice&&!battle)$('dialog').querySelector('h2').insertAdjacentHTML('afterend','<div class="objectives"><strong>Mission log</strong>'+objectiveLog(true)+'</div>');
 if(win&&fieldDispatch[fieldId]){
  const message=document.createElement('p');
  message.textContent='Radio • '+foeText(fieldDispatch[fieldId]);
  $('dialog').querySelector('h2').after(message)
 }
 if(win&&fieldId==='harbor'&&!layout&&options.get('campaign')==='texans')unlockBonus();
 if(next)$('nextMission').onclick=()=>location.assign(next)
}
let turnFrom=angle,turnClock=0,turnDuration=.72;
function turn(direction){
 if(paused)return;
 turnFrom=angle;turnClock=0;goalAngle+=direction*Math.PI/4;
 turnDuration=Math.max(.28,.72*Math.abs(goalAngle-angle)/(Math.PI/2))
}
function rotateCamera(dt){
 turnClock=Math.min(turnDuration,turnClock+dt);
 const k=turnClock/turnDuration;
 angle=turnFrom+(goalAngle-turnFrom)*k*k*(3-2*k)
}
bindPlan();watchWords();
$('left').onclick=()=>turn(-1);
$('right').onclick=()=>turn(1);
onkeydown=e=>{
 let k=e.key.toLowerCase();keys[k]=true;
 if(k==='tab'&&!paused)e.preventDefault();
 if(e.repeat)return;
 if(insert){if(k===' ')insert(Infinity);return}
 if(k==='escape'){if(drawn){drawn=null;return}if(!paused&&planEscape())return;if(grenading||thrower?.toss?.approach){cancelThrow()}else pause(!paused)}
 if(paused)return;
 if(operation?.cinematic)return;
 if(ridge.flight){if(k===' ')finish(true);return}
 if(ambush&&!phase)return;
 if((k==='j'||k==='m')&&conceptTanks?.takeOver(k==='j'?'shoulder':'twin'))return;
 if(planKey(e,k))return;
 if(k==='tab'){if(!e.altKey&&!e.ctrlKey&&!e.metaKey)nextUnit(e.shiftKey?-1:1);return}
 if(practice&&!tutorial&&/^[1-5]$/.test(k))inspectLane(+k-1);
 if(!practice&&/^Digit[1-4]$/.test(e.code)){
  e.preventDefault();groupKey(+e.code.at(-1),e.ctrlKey||e.shiftKey);return
 }
 if(!e.repeat&&operation?.key?.(k))return;
 if(k==='f'&&!e.shiftKey)select(selectableUnits());
 if(k==='x'){toggleSpread();return}
 if(k==='z'&&!e.repeat){toggleProne();return}
 if(k==='u'){toggleSquad();return}
 if(k==='y'){nextShape();return}
 if(k==='o'){overwatch();return}
 if(k==='h'){toggleReturnFire();return}
 if(k==='b'&&(operation||ambush||practice||layout))deployBags();
 if(k==='c'&&(operation||ambush||practice||layout))useCigar();
 if(k==='r'&&!e.repeat)reloadSelected();
 if(k==='t'&&chosen().includes(ridge.butler))bellLine();
 if(k==='g')toggleThrow();
 if(k==='n')trainKey();
 if(k==='k')popSmoke();
 if(k==='q'||k==='e'){e.preventDefault();turn(k==='q'?-1:1)}
 if(k===' '&&chosen().length){viewMove=viewBack=null;focus.copy(chosen()[0].p);if(practice)focus.y=1}
 refresh()
}
onkeyup=e=>{keys[e.key.toLowerCase()]=false;if(pointer&&e.key==='Control')pointer.ctrlKey=false};onblur=()=>{pointer=grab=drawn=null;for(let k in keys)keys[k]=false;drag=null};
function contactPin(p,danger=false,lift=2.5,screen){
 const [x,y]=screen||at(p,lift+.18*Math.sin(clock*2.6+p.x));
 function draw(c,x,y,r){
  c.save();c.translate(x,y);c.scale(r,r);c.lineJoin='round';
  c.beginPath();
  if(danger){
   c.moveTo(-.28,-1);c.lineTo(.28,-1);c.lineTo(.15,.31);c.lineTo(-.15,.31);c.closePath();
   c.moveTo(.23,.77);c.arc(0,.77,.23,0,Math.PI*2)
  }else{
   if(c===ctx)c.rotate(clock*.87);
   for(let i=0;i<10;i++){
    const a=Math.PI*i/5,d=i%2?.47:1;
    c.lineTo(Math.sin(a)*d,-Math.cos(a)*d)
   }
   c.closePath()
  }
  c.lineWidth=.27;c.strokeStyle='#351e12';c.stroke();
  c.lineWidth=.09;c.strokeStyle=danger?'#ffd2a4':'#fff4b3';c.stroke();
  c.fillStyle=danger?'#ff3223':'#ffbd21';c.fill();c.restore()
 }
 draw(ctx,x,y,18);
 const scale=mapScale();
 draw(mini,150+p.x*scale,150+(p.z+(creek?-creekMid:0))*scale,9)
}
function pinPosition(p){
 const [x,y]=at(p,tutorial&&p===exitMark?.position?1.65:3.6);
 return [clamp(x,100,width-100),clamp(y,121,height-134)]
}
// Whether the browser has dropped the 3D view (graphics-guard.js).
let viewGone=()=>false;
// One look straight down at the finished map, taken before play starts.
// Phones draw it in steps (graphics-guard.js), because all at once can cost them the view.
let chart;
function drawChart(steps){
 if(practice||typeof Image==='undefined')return;
 const span=150/mapScale(),n=600,eye=new T.OrthographicCamera(-span,span,span,-span,.1,400),mid=creek?creekMid:0;
 eye.position.set(0,180,mid);eye.up.set(0,0,-1);eye.lookAt(0,0,mid);eye.updateMatrixWorld();
 const target=new T.WebGLRenderTarget(n,n),hidden=[],fog=clearFog,shadows=renderer.shadowMap.enabled;target.texture.encoding=T.sRGBEncoding;
 const hide=m=>{if(m?.visible){m.visible=false;hidden.push(m)}};
 const restore=()=>{
  renderer.setRenderTarget(null);target.dispose();for(const m of hidden)m.visible=true;
  clearFog=fog;renderer.shadowMap.enabled=shadows;renderer.shadowMap.needsUpdate=true;visibility()
 };
 const read=()=>{
  const data=new Uint8Array(n*n*4);renderer.readRenderTargetPixels(target,0,0,n,n,data);
  const c=document.createElement('canvas');c.width=c.height=n;
  const g=c.getContext('2d'),image=g.createImageData(n,n);
  // Rows come back bottom first. Settle the colors so markers stand out.
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=(y*n+x)*4,j=((n-1-y)*n+x)*4,grey=(data[i]+data[i+1]+data[i+2])/3;
   for(let k=0;k<3;k++)image.data[j+k]=(data[i+k]*.8+grey*.2)*.78;image.data[j+3]=255
  }
  g.putImageData(image,0,0);chart=c
 };
 try{
  clearFog=true;visibility();
  for(const u of units){hide(u.root);hide(u.circle)}
  for(const m of scene.children)if(m.userData.fieldZone)hide(m);
  sun.target.position.set(0,0,mid);sun.target.updateMatrixWorld();
  renderer.shadowMap.needsUpdate=true;
  if(steps)return drawInSteps([scene],eye,target,'map').then(read).catch(e=>console.warn('Map chart unavailable',e)).then(restore);
  renderer.setRenderTarget(target);renderer.render(scene,eye);read()
 }catch(e){console.warn('Map chart unavailable',e)}
 restore()
}
function chip(x,y,w,h,fill,r=4){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
// Role letters sit on the health bar. Crowded tags step up out of the way.
function unitTag(u,x,y,col,tags){
 const role=u.healed>clock?'+':({commander:'CO',scout:'SC',bazooka:'AT',engineer:'EN',tank:u.crew?'H':u.mech?'M':'B',medic:'+',gunner:'MG',pilot:'PL',officer:'OF',radio:'RO'})[u.role],badge=u.role&&(operation||ambush||u.station||['bazooka','medic','engineer','scout','pilot'].includes(u.role))?role:'';
 const w=badge?46:30,h=badge?13:6;
 for(let i=0;i<4&&tags.some(t=>Math.abs(t[0]-x)<(t[2]+w)/2-5&&Math.abs(t[1]-y)<(t[3]+h)/2);i++)y-=7;
 tags.push([x,y,w,h]);
 chip(x-w/2,y-h/2,w,h,'#1b1a16d9',3);
 const bar=badge?x-w/2+20:x-14,full=badge?w-23:28,k=clamp(u.hp/(u.max||100),0,1);
 ctx.fillStyle='#4a4234';ctx.fillRect(bar,y-2,full,4);ctx.fillStyle=col;ctx.fillRect(bar,y-2,full*k,4);
 if(badge){
  ctx.fillStyle=badge==='+'?'#75ffc1':u.enemy?'#bfe4ff':'#fff1b6';ctx.font='bold 10px Segoe UI';ctx.textAlign='center';ctx.fillText(badge,x-w/2+10,y+3.5)
 }
 if(u.passive){const i=x+w/2+(u.prone?14:4);ctx.fillStyle='#1b1a16d9';ctx.fillRect(i-1,y-6,10,12);ctx.fillStyle='#ffc45b';ctx.fillRect(i+1,y-4,2,8);ctx.fillRect(i+5,y-4,2,8)}
 if(onWatch(u)){ctx.strokeStyle='#7ff0d6';ctx.lineWidth=1.5;ctx.strokeRect(x-w/2-1,y-h/2-1,w+2,h+2);if(u.prone){ctx.fillStyle='#7ff0d6';ctx.font='bold 10px Segoe UI';ctx.textAlign='center';ctx.fillText('Z',x+w/2+7,y+3.5)}}
 if(creek&&relay.carrier===u&&hold<6)fuseBadge(x,y-h/2-13);
 if(u.squadUp)squadBadge(u,x-w/2-9,y);
 return y
}
function pin(p,label,color='#ffbf4b',placed,warning=false){
 let [i,j]=pinPosition(p);
 const [rx,ry]=at(p,2),away=rx<20||rx>width-20||ry<70||ry>height-60;
 ctx.font='bold 12px Segoe UI';ctx.textAlign='center';
 const w=Math.min(190,Math.max(44,(ctx.measureText(label).width||90)+(warning?38:20)));
 if(placed){
  const brief=placed.brief??=$('brief').getBoundingClientRect(),top=placed.top??=$('top').getBoundingClientRect();
  i=clamp(i,w/2+10,width-w/2-10);
  const floor=Math.max(75,i-w/2-4<brief.right?brief.bottom+22:0,i+w/2+4>top.left?top.bottom+22:0);
  j=Math.max(j,floor);
  const step=j>height/2&&j>floor+65?-28:28;
  while(placed.some(([a,b,c])=>Math.abs(a-i)<(c+w)/2+4&&Math.abs(b-j)<27))j+=step;
  if(j<floor||j>height-84)return;
  placed.push([i,j,w])
 }
 chip(i-w/2,j-12,w,24,'#231d16e0',5);ctx.fillStyle=color;ctx.fillRect(i-w/2+5,j+8,w-10,2);
 ctx.fillText(label,i+(warning?10:0),j+3,w-12);
 ctx.beginPath();
 if(away){
  // Out of view: the arrow turns to face the objective.
  const a=Math.atan2(ry-j,rx-i),c=Math.cos(a),n=Math.sin(a),k=Math.min((w/2+9)/Math.max(.001,Math.abs(c)),21/Math.max(.001,Math.abs(n))),x=i+c*k,y=j+n*k;
  ctx.moveTo(x+8*c,y+8*n);ctx.lineTo(x-4*c-6*n,y-4*n+6*c);ctx.lineTo(x-4*c+6*n,y-4*n-6*c)
 }else{ctx.moveTo(i-6,j+13);ctx.lineTo(i+6,j+13);ctx.lineTo(i,j+20)}
 ctx.closePath();ctx.fill();
 if(warning)contactPin(p,true,0,[i-w/2+15,j+2*Math.sin(clock*3)])
}
function hud(){
 const medics=grenading?[]:chosen().filter(u=>u.role==='medic'||u.role==='engineer');
 ctx.clearRect(0,0,width,height);
 if(showVision)drawEnemyVision();
 if((showRange||activeDrill?.rangeLine)&&!grenading&&!plotting)rangeRings(chosen().filter(u=>!u.byHand).map(u=>({p:u.p,r:unitRange(u)})));
 if(truckOpen()&&(clearFog||team().some(u=>D(u.p,cargo.zone)<visionRange(u)))){
  const [x,y]=at(cargo.zone,.1);
  const label=cargo.runner?'Retrieving supplies…':creek?'Recover fuse':kids?'Refill balloons':'Refill grenades';
  ctx.save();ctx.font='bold 12px Segoe UI';ctx.textAlign='center';
  ctx.fillStyle='#231d16';ctx.fillRect(x-64,y+11,128,22);
  ctx.fillStyle='#ffdb70';ctx.fillText(label,x,y+26);ctx.restore()
 }
 mini.fillStyle='#342e23';mini.fillRect(0,0,300,300);
 const scale=mapScale(),mz=z=>150+(z-(practice?tutorial?-13:-2:creek?creekMid:0))*scale,mx=x=>150+(x)*scale;if(chart)mini.drawImage(chart,0,0,300,300);else if(ambush)ridgeMap();
 if(creek&&!chart){mini.fillStyle="#ae8050";mini.fillRect(75,0,150,300);mini.fillStyle="#76533b";mini.fillRect(140,0,20,300)}
 if(!chart)for(let b of blocks){if(b.destroyed)continue;mini.fillStyle='#997f57';mini.fillRect(mx(b.x-b.w/2),mz(b.z-b.d/2),b.w*scale,b.d*scale)}
 if(flag.visible){mini.strokeStyle='#ffce45';mini.lineWidth=3;mini.beginPath();mini.arc(mx(flag.position.x),mz(flag.position.z),creek?8:16,0,7);mini.stroke()}
 mini.strokeStyle='#fffc';mini.lineWidth=2;mini.beginPath();for(let [x,y] of [[0,0],[width,0],[width,height],[0,height]]){let p=point(x,y);mini.lineTo(mx(p.x),mz(p.z))}mini.closePath();mini.stroke();
 const tags=[];
 for(const u of [...units].sort((a,b)=>at(b.p)[1]-at(a.p)[1])){
 if(medics.length&&u.root.visible&&medics.some(m=>treatable(m,u))){
  const [x,y]=at(u.p,(u.role==='commander'?2.34:2.02)+u.model.position.y),n=medics.find(m=>m.patients?.includes(u))?.patients.indexOf(u);
  ctx.save();ctx.strokeStyle='#62ffad';ctx.lineWidth=2;ctx.strokeRect(x-19,y-4,38,10);
  ctx.fillStyle='#10392c';ctx.fillRect(x-39,y-10,19,20);ctx.fillStyle='#90ffba';ctx.font='bold 15px Segoe UI';ctx.textAlign='center';ctx.fillText(n==null?'+':n+1,x-30,y+5);ctx.restore()
 }
 if(practice&&zoom>=38){
  if(alive(u)){mini.fillStyle=inBlue(u.enemy)?'#52b6ff':'#ff7546';mini.fillRect(mx(u.p.x)-2,mz(u.p.z)-2,4,4)}
  continue
 }
 if(practice&&zoom<5&&u.selected)continue;
 if(u.kind?.structure){operation.plate(u);continue}
 if(operation?.unseen?.(u))continue;
 if(u.dummy||u.rangeBlue){
  if(u.rangeBlue&&u.hp>0){mini.fillStyle='#52b6ff';mini.fillRect(mx(u.p.x)-4,mz(u.p.z)-4,8,8)}
  dummyLabel(u);
  if(kids&&u.settled&&u.root.visible)snooze(u);
  continue
 }
 if(kids&&u.settled&&u.root.visible)snooze(u);
 if(u.hp<=0||!u.root.visible||u.lost)continue;
 let [x,y]=at(u.p,(u.kind?.top||(u.kind?.tall?2*u.kind.tall:u.role==="commander"?2.34:2.02))+u.model.position.y);
 let col=inBlue(u.enemy)?'#52b6ff':u.lost?'#ffdd65':net.owns(u)?'#ff7546':'#ffb347';
 mini.fillStyle='#1d1812';mini.fillRect(mx(u.p.x)-5,mz(u.p.z)-5,10,10);mini.fillStyle=col;mini.fillRect(mx(u.p.x)-3.5,mz(u.p.z)-3.5,7,7);
 y=unitTag(u,x,y,col,tags);
 if(u.selected&&fragLimit(u)&&!u.enemy&&zoom<42){
  for(let i=0;i<fragLimit(u);i++){
   ctx.fillStyle='#261e12';ctx.fillRect(x-17+i*6,y+8,6,6);
   ctx.fillStyle=i<u.frags?'#ffdc6d':'#6f624c';ctx.fillRect(x-16+i*6,y+9,4,4)
  }
 }
 if(u.station?.matched&&zoom<38){
  const hp=u.hp+' HP',ammo=u.reload?'Reloading':u.ammo+' rounds';
  ctx.save();ctx.font='bold 12px Segoe UI';ctx.textAlign='center';
  ctx.fillStyle='#172024';ctx.fillRect(x-45,y-39,90,34);
  ctx.fillStyle=col;ctx.fillText(hp,x,y-26);
  ctx.fillStyle='#fff4d6';ctx.fillText(ammo,x,y-11);ctx.restore()
 }else if(practice&&u.selected&&!u.tank&&(!u.station?.manual||chosen().length===1)){
  const label=u.reload?'Reload '+Math.max(0,u.reload.duration-clock+u.reload.start).toFixed(1)+'s':'Ammo '+u.ammo+' / '+capacity(u);
  ctx.save();ctx.font='bold 12px Segoe UI';ctx.textAlign='center';
  const w=ctx.measureText(label).width+10;
  ctx.fillStyle='#1c2324';ctx.fillRect(x-w/2,y-22,w,18);
  ctx.fillStyle=u.reload?'#ffcf55':'#fff4d6';ctx.fillText(label,x,y-9);ctx.restore()
 }
 if(u.fleeing){
   ctx.save();ctx.font='bold 13px Segoe UI';ctx.textAlign='center';ctx.fillStyle='#391c13';ctx.fillRect(x-51,y-27,102,21);
   ctx.fillStyle='#ffcc68';ctx.fillText('Falling back!',x,y-12);ctx.restore()
 }
  if(suppressed(u)){
   const top=y-(u.fleeing||practice&&u.selected?49:27);
   ctx.save();ctx.font='bold 11px Segoe UI';ctx.textAlign='center';
   ctx.fillStyle='#302115';ctx.fillRect(x-39,top,78,19);
   ctx.fillStyle='#ffcc62';ctx.fillText('Suppressed',x,top+12);
   ctx.fillRect(x-38,top+16,76*clamp((u.suppressedUntil-clock)/suppressionDuration,0,1),2);ctx.restore()
  }
  const trainee=tutorial&&u===ridge.hero;
  if(u.selected&&(u.path.length||trainee&&(u.focus||u.orders?.length))){
   ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.setLineDash([13,11]);
   let from=at(u.p);
   function leg(points,attack){
    ctx.beginPath();ctx.moveTo(...from);
    for(const p of points){from=at(p,attack?1:0);ctx.lineTo(...from)}
    ctx.strokeStyle='#321e10ce';ctx.lineWidth=7;ctx.stroke();
    ctx.strokeStyle=attack?'#ff6849':'#ffe586';ctx.lineWidth=4;ctx.stroke();
    ctx.setLineDash([]);ctx.beginPath();ctx.arc(...from,7,0,Math.PI*2);ctx.fillStyle='#492715';ctx.fill();
    ctx.lineWidth=3;ctx.stroke();ctx.setLineDash([13,11])
   }
   if(u.path.length)leg(u.path);
   if(trainee){
    if(u.focus?.p)leg([u.focus.p],true);
    for(const o of u.orders||[])leg([o.target?.p||o.p],o.target)
   }
   ctx.restore()
  }
 }
 if(!paused&&!grenading&&!plotting)taskPromises();
 doorHint();
 if(pointer&&operation?.gateAt?.(pointer.x,pointer.y)){
  const spot=operation.gateSpot?.();if(spot&&!paused)taskMark(spot);
  pin(operation.penEntry,operation.gateLabel())
 }
 for(const w of operation?.civilians||[])if(!w.seated&&w.hp>0&&w.hp<w.max&&(clearFog||team().some(v=>canSee(v,w.p)))){
  const [x,y]=at(w.p,2.1);
  ctx.fillStyle='#241e18';ctx.fillRect(x-17,y-2,34,6);
  ctx.fillStyle='#ffda72';ctx.fillRect(x-16,y-1,32*w.hp/w.max,4)
 }
 for(const u of units)if(alive(u)&&u.root.visible&&u.slot&&(!practice||zoom<38||u.station===activeDrill)&&(u.sheltered||u.selected&&u.path.length))shield(u.slot);
 briefing();
 if(operation)fieldMarkers();else if(ambush)ridgePins();else if(!battle&&!practice){if(phase===2&&relay.dropped)pin(relay.dropped.p,'DROPPED FUSE');if(phase)pin(flag.position,phase===1?"02   SPARE FUSE":relay.stuck>1.5?"CONTESTED":"03   NORTH RELAY");else contactPin(rally);
  const gun=units.find(u=>u.enemy&&u.role==="gunner"&&alive(u));if(gun&&!layout)contactPin(gun.p,true,3.2)}
 if(kids)for(const s of [rangeSnake,farSnake,...penSnakes])if(s?.down&&clock-s.down.at<9)snooze({bones:{head:s.head}});
 hoverOrders();trainHud();throwOverlay();planOverlay();if(!practice||zoom<38)dialogue();
 if(practice){drillLabels();instructorLabels();soundRange?.labels()}
 arcade?.label();
 if(drag){ctx.strokeStyle='#fff1b3';ctx.strokeRect(drag.x,drag.y,drag.a-drag.x,drag.b-drag.y)}
 $('hint').hidden=practice&&clock>=notice&&!grenading&&!planMode;
 if(harbor&&operation.impact())write('hint',operation.goal());
 else if(conceptTanks?.driving()&&(clock>notice||!operation?.steerKey))write('hint',conceptTanks.driving());
 else if(clock>notice)write('hint',plotting?'Click to mark the throw   |   Esc cancels':planMode?'Orders are being queued   |   Enter execute   |   Backspace undo   |   V back to immediate orders':grenading&&thrower===ridge.butler?'Tangerine   |   Direct hit · 1 damage   |   Esc cancels':grenading?'Click to throw   |   '+throwRange(grenadierAt(aimPoint()))+' m range   |   Inner ring = full effect   |   Esc cancels':'Right-click order   |   Right-drag line   |   Tab next unit   |   V queue orders   |   O overwatch   |   Q / E rotate 45°   |   Esc pause');
}
function frame(dt){
 afterBlast.shift()?.();
 if(!ridge.flight)boundsFrame();
 ambienceTick();
 if(ridge.flight){
  if(!paused)update(dt);
  sunFollows();ctx.clearRect(0,0,width,height);renderView();return
 }
 if(insert&&!paused)insert(dt);
 else if(!paused){
 const byHand=conceptTanks?.steer();
 rotateCamera(dt);easeView(dt);
 if(byHand){conceptTanks.follow(dt);camera()}else{
 let x=+!!(keys.d||keys.arrowright)-+!!(keys.a||keys.arrowleft),z=+!!(keys.s||keys.arrowdown)-+!!(keys.w||keys.arrowup);
 if(operation?.cinematic)x=z=0;
 if(x||z)viewMove=viewBack=null;
 pan(x,z,dt);
 if(harbor){focus.x=clamp(focus.x,-92,92);focus.z=clamp(focus.z,-104,92)}
 else focus.x=clamp(focus.x,ambush?-ridge.width:practice?-rangeWest:creek?creekArea[0]-2:-fieldLimit-2,ambush?ridge.width:practice?rangeEast:creek?creekArea[1]+2:fieldLimit+2);
 if(!harbor)focus.z=clamp(focus.z,ambush?-ridge.depth:tutorial?-59:practice?(soundRange?-125:-65):creek?-72:-fieldLimit-2,ambush?ridge.depth:tutorial?1:practice?rangeSouth:creek?creekArea[3]+1:fieldSouth+2);camera()
 }
 const step=operation?.cinematic?dt:dt*rate;
 // Only the last step of a slow frame is seen, so only that one poses the soldiers.
 const n=Math.max(1,Math.ceil(step*30-.1));for(let i=0;i<n&&!ended;i++){midFrame=i<n-1;update(step/n)}midFrame=false;
 if(byHand){conceptTanks.follow();camera()}
 }
 // Whatever was leaving when the mission was won keeps going behind the report.
 if(ended&&!practice){clock+=dt;operation?.epilogue?.(dt);operation?.life?.(dt);carryOn(dt);worldLife(dt)}
 const fade=previewStation||units.some(u=>u.root.visible&&((u.slot?.full&&u.slot.b.vat===undefined&&Math.abs(u.slot.b.z-forecourt.pumps)<.1&&u.slot.b.x<-9)||(Math.abs(u.p.x+12.8)<6&&Math.abs(u.p.z-forecourt.pumps)<5.4)));
 for(const m of awning)m.material.opacity+=( (fade?.12:1)-m.material.opacity)*Math.min(1,dt*16);
 if(operation||practice||creek||ambush)sunFollows();
 visibility();blowSocks();renderView();
 if(insert||operation?.cinematic){document.body.classList.add('sceneEnd');if(insert?.talk||operation?.talk){ctx.clearRect(0,0,width,height);dialogue()}if(tutorial)instructorLabels();return}
 showSilhouettes();hud()
}
function fpsMeter(el,enabled,start){
 if(!el)return ()=>{};
 el.hidden=!enabled;
 let frames=0;
 return now=>{
  if(!enabled)return;
  frames++;
  if(now-start>=500){
   el.textContent=Math.round(frames*1000/(now-start))+' FPS';
   frames=0;start=now
  }
 }
}
function loadGLB(data){
 return new Promise((resolve,reject)=>new T.GLTFLoader().parse((Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),c=>c.charCodeAt(0))).buffer,'',resolve,reject))
}
Promise.all([loadGLB(window.INFANTRY),loadGLB(window.FRAG),loadGLB(window.RIFLE),loadCivilianFaces(),loadCast()]).then(async([g,frag,rifle])=>{
 rifleModel=rifle.scene;trimCrown(rifleModel);
 for(const s of [rifleModel,g.scene])s.traverse(m=>{if(m.isSkinnedMesh&&m.name==='Infantry_1')recutHand(m.geometry)});
 rifleModel.traverse(m=>{if(m.isSkinnedMesh)joinNeck(m.geometry)});
 fragModel=frag?.scene;soldierAsset=g;

 net.wire();deploy(g.scene,g.animations);applyGraphics();
 if(layout?.editing){openEditor();return}
 checkpoint(fieldId);
 trimShadows(scene);ready=true;speedUI();if(kids)$('brief').querySelector('small').textContent='SPLASH TEAM  /  01';refresh();let last=performance.now();
 if(operation){
  document.querySelector('#brief h1').textContent=operation.title;
  $('brief').querySelector('small').textContent=operation.series||'TEXANS CAMPAIGN / '+String(campaignIds.indexOf(fieldId)+1).padStart(2,'0');
  document.title='Orange Alarm / '+operation.title
 }
 if(creek){document.body.classList.add('creek');if(!kids)$('brief').querySelector('small').textContent='TEXANS CAMPAIGN / 01'}
 if(ambush){
  document.body.classList.add('battle','ambush');document.querySelector('#brief h1').textContent='Ambush';
  $('brief').querySelector('small').textContent=kids?'SPLASH TEAM / 02':'TEXANS CAMPAIGN / 02';document.title='Orange Alarm / Ambush'
 }
 if(practice){
  document.body.classList.add('battle','practice');document.querySelector('#brief h1').textContent='Test Range';
  $('brief').querySelector('small').textContent='FIELD TEST  /  13 LANES + '+drills.length+' DRILLS';document.title='Orange Alarm / Test Range';
  if(tutorial){document.querySelector('#brief h1').textContent='Squad training';$('brief').querySelector('small').textContent='TEXANS  /  TUTORIAL';document.title='Orange Alarm / Tutorial'}
 }
 if(battle){
  document.body.classList.add('battle');document.querySelector('#brief h1').textContent=layout.name;
  $('brief').querySelector('small').textContent=tankTest?'TEMPORARY MAP':'SKIRMISH';document.title='Orange Alarm / '+layout.name
 }
 let countFrame,due=0;resetMeter=()=>{countFrame=fpsMeter($('fps'),showFPS,performance.now())};resetMeter();
 function loop(now){
  if(now<=last||viewGone()){requestAnimationFrame(loop);return}
  if(graphics.frameCap){
   if(now<due-1.5){requestAnimationFrame(loop);return}
   due=Math.max(due+1000/graphics.frameCap,now)
  }
  countFrame(now);
  frame(clamp((now-last)/1000,0,.05));last=now;requestAnimationFrame(loop)}
 if(practice&&!kids&&options.get('portrait')==='1'){convoyMap();return}
 if(onPhone)await prepareGraphics(true);else{primeEffects();drawChart()}
 const start=()=>{last=performance.now()-16; loop(last+16)};
 if(operation?.open)operation.open();
 else if(operation||!layout&&(creek||ambush)){
  const title=operation?.title||(ambush?'Ambush':'Dry Creekbed');
  const brief=operation?.brief||(ambush?
   'Your warning reached the convoy too late, and the SSF was waiting in the pass. Survive the ambush, regroup with the scattered squads and reach the plateau. Hold the helipad with the Commander for two seconds.':
   'The north relay went silent halfway through a warning. SSF troops have crossed the border from Mexico. Our maps mark them in blue. You were walking the line alone. Meet your squad at its Humvee south of town, then get the warning out.');
  pause(true);
  $('dialog').innerHTML='<small>'+(operation?.series||'TEXANS CAMPAIGN &nbsp; / &nbsp; '+String(ambush?2:creek?1:campaignIds.indexOf(fieldId)+1).padStart(2,'0'))+'</small><h2>'+title+'</h2>'+foeText(brief)+'<p>'+(creek?'Find the gold star. Right-click to move.':'Keep the Commander alive. Press C to heal.')+' Esc opens the field manual.</p><button id="resume" class="active">Begin mission</button>';
  $('resume').onclick=()=>pause(false)
 }
 if(net.on)net.start();
 start();
 // Keep the snake turning until the first full frame has reached the screen.
 requestAnimationFrame(()=>$('loading')?.classList.add('done'))
},err=>{$('loading')?.remove();$('goal').textContent=String(err)});



