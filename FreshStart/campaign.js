'use strict';
const campaignIds=['dry','ambush','ranch','rail','base','locks','porch','airfield','radar','harbor'];
const fieldDispatch={
 ambush:'The helicopter crew spotted a county bus at Copper Ranch. Four ranch hands are still missing.',
 ranch:'A ranch hand recognized the freight cars on the north line. Train 404 is carrying our missing supplies.',
 rail:'The cargo is ours again. Fort Switchback has enough gear to train replacements, if we can hold the pass.',
 base:'The convoy made it through. The drivers report a raised bridge at Twin Falls. That crossing is our only way into town.',
 locks:'The road is open. We just picked up a distress call from the clinic across the canal. The entire neighborhood has gone dark.',
 porch:'The ambulance brought out a flight mechanic. He says Blue is holding a courier pilot at the county airstrip.',
 airfield:'The courier’s logs confirm it. Blue hacked two of our coastal radar stations. Take them back so our pilots can cover the fleet.',
 radar:'Air patrols report the channel is clear. Two shore guns still command the harbor. The relief fleet is standing by.',
 harbor:'The destroyer has her brow down on the pier and both frigates are standing by. The county bus is waiting on the quay to take the first relief crews inland. Welcome home, Commander.'
};
// Three-by-three painted atlas. Inset each swatch so filtering stays inside it.
function fieldAtlas(){
 if(!fieldAtlas.map){
  const map=typeof Image==='undefined'?new T.Texture():new T.TextureLoader().load('models/field-atlas.png');
  map.encoding=T.sRGBEncoding;map.magFilter=T.NearestFilter;fieldAtlas.map=map
 }
 return fieldAtlas.map
}
function paintedMetal(root,paint){
 const mats=new Map(),shapes=new Map();
 root.traverse(m=>{
  const tile=paint.get(m.material);
  if(!m.isMesh||!tile)return;
  if(!mats.has(m.material)){
   const material=m.material.clone();material.map=fieldAtlas();
   if(tile===7)material.color.setHex(0xffffff);
   else material.color.multiplyScalar(3.2);
   mats.set(m.material,material)
  }
  const key=m.geometry.uuid+tile;
  if(!shapes.has(key)){
   const g=m.geometry.clone(),uv=g.attributes.uv;
   for(let i=0;i<uv.count;i++)uv.setXY(i,(tile===7?.345:.678)+uv.getX(i)*.31,.012+uv.getY(i)*.31);
   shapes.set(key,g)
  }
  m.material=mats.get(m.material);m.geometry=shapes.get(key)
 })
}
function fieldUnit(role,x,z,enemy=false,yaw=enemy?0:Math.PI){
 const u=layoutSoldier({type:role,x,z,enemy,turn:yaw/(Math.PI/2)});
 u.selected=false;
 if(role==='commander'&&!enemy){ridge.hero=u;u.hp=u.max=180;u.selected=true}
 return u
}
function fieldProp(type,x,z,turn=0){return buildLayoutProp({type,x,z,turn})}
function fieldZone(x,z,r,color=0xffce51){
 const m=ring(r,color);m.userData.fieldZone=true;m.position.set(x,.051,z);return m
}
function patrolUnit(u,points,loop=true){
 u.watch=u.post=false;u.path=[];u.patrol={points,loop,index:0,next:clock}
}
function fieldTick(dt){
 if(!alive(ridge.hero))return;
 for(const u of units){
  const p=u.patrol;
  if(!p||!alive(u)||u.path.length||u.aware||u.investigate||u.fleeing||u.climb||clock<p.next)continue;
  // Scenery can sit on a waypoint. Getting as close as the ground allows counts,
  // or the guard would shuttle beside it forever.
  if(D(u.p,p.end||V(...p.points[p.index]))<.95){
   p.end=null;
   if(++p.index===p.points.length){
    if(!p.loop){u.patrol=null;continue}
    p.index=0
   }
  }
  u.slot=null;u.autoPath=null;u.path=route(u.p,V(...p.points[p.index]),u.tank?1.18:.31);p.end=(u.path.at(-1)||u.p).clone();p.next=clock+1
 }
 const filming=operation.cinematic;
 operation.tick(dt);
 if(!filming&&operation.cinematic){
  for(const m of scene.children)if(m.userData.fieldZone)m.visible=false;
  for(const u of units)u.circle.visible=false;
  for(const s of shots)if(s.m)s.m.visible=false
 }
}
function fieldWin(text){if(!ended){operation.result=text;finish(true)}}
function fieldLoss(text){if(!ended){operation.result=text;finish(false)}}
function fieldBuild(){
 const color=operation.ground||0xc98e50;
 dc.globalCompositeOperation='source-atop';dc.fillStyle='#'+color.toString(16).padStart(6,'0');dc.globalAlpha=.74;dc.fillRect(0,0,2048,2048);dc.globalAlpha=1;
 dc.globalCompositeOperation='source-over';
 for(let i=0;i<16500;i++){
  dc.fillStyle=i%2?'#ffddaa16':'#362c281a';
  dc.fillRect(rand()*2048,rand()*2048,rand()*12,rand()*7)
 }
 const saved0=seed,routes=operation.routes||[];
 if(operation.soil)onGround(()=>operation.soil());
 captureSoil();
 if(harbor)horizon.middle=2;
 paintRoutes(routes);layHorizon(operation.region||'desert',routes,operation.country);
 seed=saved0;
 operation.build();
 // Keep set dressing independent from combat rolls and mission placement.
 const saved=seed,grass=site(0,0);
 dc.save();dc.scale(2048/groundSpan,2048/groundSpan);dc.translate(groundSpan/2,groundSpan/2);
 for(let i=0;i<(harbor?1100:450);i++){
  const x=(rand()-.5)*fieldLimit*2,z=(rand()-.5)*fieldLimit*2;
  if(operation.inField?.(x,z)||nearRoute(routes,x,z)<.5)continue;
  dc.fillStyle=i%3?'#43271007':'#ffedb00c';
  dc.beginPath();dc.ellipse(x,z,.4+rand()*2.7,.25+rand()*.94,rand()*3,0,7);dc.fill();
  if(blocks.some(b=>Math.abs(b.x-x)<b.w/2+.15&&Math.abs(b.z-z)<b.d/2+.15))continue;
  if(operation.paved?.(x,z))continue;
  for(let j=-1;j<=1;j++){
   const h=.11+rand()*.26;
   prop(x+.06*j,z+rand()*.21,h*.4,.085,.11,h,j===1?0xb3a856:0x817736,leaf,grass).rotation.z=-j*.48
  }
  prop(x+.33,z,.03,.16,.13,.11,0x88684c,rock,grass)
 }
 dc.restore();batchParts(grass,true);seed=saved;
 softenEdge(regions[operation.region||'desert'].edge,fieldLimit*(harbor?7:4));
 closeRoads(routes);
 flushPlants();tex.needsUpdate=true
}
function fieldMarkers(){
 const scale=mapScale();
 const placed=[];
 for(const [x,z,label,color,warning] of operation.markers?.()||[]){
  const p=groundV(x,z);
  if(!warning){mini.fillStyle=color||'#ffdf62';mini.fillRect(145+x*scale,145+z*scale,10,10)}
  pin(p,label,color,placed,warning)
 }
}

function replacePack(u,type){
 const chest=u.bones.chest,roll=chest.getObjectByName('Canvas roll');
 if(roll)chest.remove(roll);
 if(type)chest.add(equipment(type))
}
// The face was painted in the shade of a helmet these two don't wear.
function bareFace(u){
 u.model.traverse(m=>{if(m.isSkinnedMesh&&m.name!=='Uniform'){m.material=m.material.clone();m.material.map=uncoveredHead(m.material.map)}})
}
// Teardrop lenses in thin gold wire, with a double bridge.
function aviators(head){
 let set=equipmentCache.get('Aviators');
 if(!set){
  set=new T.Group();const gold=new T.MeshStandardMaterial({color:new T.Color(0xd9ab4c).convertSRGBToLinear(),roughness:.35,metalness:.3}),glass=new T.MeshStandardMaterial({color:new T.Color(0x1d2a22).convertSRGBToLinear(),roughness:.12,metalness:.25,side:T.DoubleSide});
  const wire=(points,r,closed=false)=>set.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points,closed),points.length*(closed?2:3),r,5,closed),gold));
  // The lenses wrap back a little toward the temples.
  const face=(s,x,y)=>new T.Vector3(s*x,y,.125-.0022*(y-.1)*8-3.6*Math.max(0,x-.018)**2);
  for(const s of [-1,1]){
   const rim=[[.0125,.119],[.026,.1235],[.044,.1235],[.0605,.119],[.0675,.108],[.0655,.094],[.056,.0815],[.043,.0765],[.029,.0805],[.018,.093]].map(([x,y])=>face(s,x,y));
   const curve=new T.CatmullRomCurve3(rim,true).getPoints(24),p=[],mid=face(s,.041,.102).add(new T.Vector3(0,0,.004));
   for(let i=0;i<24;i++)for(const q of s>0?[mid,curve[i+1],curve[i]]:[mid,curve[i],curve[i+1]])p.push(q.x,q.y,q.z);
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.computeVertexNormals();set.add(new T.Mesh(g,glass));
   wire(rim,.0016,true);wire([face(s,.0665,.113),new T.Vector3(s*.083,.113,.093),new T.Vector3(s*.1,.112,.04),new T.Vector3(s*.101,.107,-.012)],.0018)
  }
  for(const y of [.12,.109])wire([face(-1,.014,y),new T.Vector3(0,y+.002,.13),face(1,.014,y)],.0014);
  set.traverse(m=>{m.castShadow=m.isMesh});equipmentCache.set('Aviators',set)
 }
 head.add(set.clone())
}
// Keep the soldier's original face UVs and animated hand sockets.
function scoutKit(u){
 removeHelmet(u);
 const hat=new T.Group(),khaki=0x997945,web=0x514f31,steel=0x252828;
 u.bones.head.add(hat);
 const brim=new T.CylinderGeometry(.166,.169,.011,22);
 const p=brim.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i);
  p.setXYZ(i,x,p.getY(i)+.66*x*x-.07*z,z*1.09)
 }
 brim.computeVertexNormals();
 prop(0,0,.146,1,1,1,khaki,brim,hat);
 prop(0,0,.184,.226,.261,.089,khaki,new T.CylinderGeometry(.44,.51,1,14),hat);
 prop(0,0,.164,.233,.269,.031,web,pole,hat);
 for(let i=0;i<14;i++){
  const a=i*Math.PI/7;
  prop(.114*Math.sin(a),.132*Math.cos(a),.165,.021,.012,.034,i%3?0xb09760:web,box,hat).rotation.y=a
 }
 for(const s of [-1,1]){
  prop(s*.106,0,.198,.009,.023,.012,steel,ball,hat);
 }
 batchParts(hat);aviators(hat);
 if(kids)return;
 const old=u.carbine,g=new T.Group();
 g.name='Scout DMR';g.position.copy(old.position);g.quaternion.copy(old.quaternion);
 old.parent.add(g);old.parent.remove(old);u.carbine=g;
 const block=(z,y,w,d,h,c,x=0)=>prop(x,z,y,w,d,h,c,box,g);
 const tube=(z,y,r,l,c)=>{prop(0,z,y,r,r,l,c,pole,g).rotation.x=Math.PI/2};
 block(-.157,.013,.058,.284,.093,web).rotation.x=-.16;
 block(-.299,-.009,.065,.025,.114,steel);
 block(-.16,.063,.062,.167,.033,khaki);
 block(.023,-.011,.044,.061,.144,web).rotation.x=.29;
 block(.128,.058,.068,.304,.081,steel);
 // Slim where the supporting hand closes round it.
 block(.3,.058,.044,.15,.066,khaki);block(.46,.053,.074,.173,.083,khaki);
 for(let i=0;i<5;i++)for(const s of [-1,1])block(.396+.032*i,.066,.006,.019,.021,steel,s*.037);
 tube(.709,.081,.032,.375,steel);tube(.925,.081,.046,.094,steel);
 for(const z of [.898,.925,.952])block(z,.081,.048,.012,.015,0x111313);
 for(const z of [.065,.213])block(z,.118,.047,.033,.068,steel);
 tube(.136,.157,.045,.35,web);tube(.282,.157,.083,.093,khaki);
 tube(-.012,.157,.061,.078,steel);tube(.33,.157,.066,.005,0x13343e);
 prop(0,.145,.184,.048,.048,.047,steel,pole,g);
 batchParts(g);fitMagazine(u);
 u.mag.scale.set(1.35,.53,1.54);
 u.socketPos.set(0,-.016,.175);u.mag.position.copy(u.socketPos);
 prop(0,.175,.026,.066,.112,.034,steel,box,g);
 u.muzzle=new T.Object3D();u.muzzle.position.set(0,.081,.973);g.add(u.muzzle)
}
function specialistKit(u){
 bareFace(u);
 const scout=u.role==='scout',pack=new T.Group();
 u.bones.chest.add(pack);
 if(scout){
  scoutKit(u);
  for(const side of [-1,1]){
   const x=.049*side;
   for(const [y,r,h,c] of [[.09,.086,.12,0x252a26],[.16,.059,.042,0x343831],[.027,.089,.018,0x171b20],[.016,.067,.008,0x41838a]])
    prop(x,.153,y,r,r,h,c,pole,pack);
  }
  prop(0,.15,.11,.128,.042,.034,0x393830,box,pack)
 }else{
  engineerKit(u);
  replacePack(u,'Tool pack');
 }
 batchParts(pack)
}
function serviceTeam(){
 const group=chosen().filter(u=>u.role==='engineer');
 const engineer=group.find(u=>!(u.serviceUntil>clock));
 if(!engineer)return say('Tools ready in '+Math.ceil(Math.min(...group.map(u=>u.serviceUntil))-clock)+'s');
 let helped=0;
 for(const u of team()){
  if(u.station!==engineer.station||D(u.p,engineer.p)>4||!clear(u.p,engineer.p,.01,true))continue;
  if(u.tank&&u.hp<u.max){u.hp=Math.min(u.max,u.hp+155);helped++}
  if(u.frags<fragLimit(u)){u.frags++;helped++}
 }
 if(!helped)return say('Move within 4 m of damaged armor or a soldier short of grenades.');
 engineer.serviceUntil=clock+24;
 speak(engineer,'Back in business!',3);sound(640,.04,.23);refresh()
}

function clearStrip(clearing,width,minZ,maxZ){
  const live=units.filter(alive),onStrip=u=>u.p.z>=minZ&&u.p.z<=maxZ&&Math.abs(u.p.x)<width+(u.tank?1.2:0);
  const parked=live.filter(u=>!onStrip(u)).map(u=>({p:u.p,tank:u.tank}));
  for(const u of live.filter(onStrip).sort((a,b)=>Number(b.tank)-Number(a.tank))){
   const r=u.tank?1.18:.3,side=Math.sign(u.p.x)||1;
   const spots=[];
   for(let x=width+(u.tank?1.6:.3);x<=width+6.2;x+=1.25)for(let z=minZ;z<=maxZ;z++){
    const p=V(side*x,z);
    if(!hit(p.x,p.z,r)&&parked.every(v=>D(v.p,p)>r+(v.tank?1.4:.55)))spots.push(p)
   }
   spots.sort((a,b)=>D(a,u.p)-D(b,u.p));
   const p=spots.find(v=>clear(u.p,v,r))||spots[0],path=route(u.p,p,r);
   if(path.at(-1)!==p)path.push(p);
   parked.push({p,tank:u.tank});clearing.push({u,path})
  }
 }
function clearStripStep(clearing,dt){
   for(const {u,path} of clearing){
    if(!path.length)continue;
    const delta=path[0].clone().sub(u.p),d=delta.length(),move=Math.min(d,dt*(u.tank?2.6:3.85));
    u.p.add(delta.setLength(move));face(u,Math.atan2(delta.x,delta.z),dt);
    if(u.tank)driveTank(u,dt,move);
    else{u.step=(u.step+move/strideLength(u,move/dt))%1;pose(u,null,move<d||path.length>1,dt)}
    if(move>=d)path.shift()
   }
 return clearing.every(v=>!v.path.length)
}
