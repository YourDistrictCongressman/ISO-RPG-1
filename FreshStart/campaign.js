'use strict';
const campaignIds=['dry','ambush','ranch','rail','base','locks','porch','airfield','radar','harbor'];
const fieldDispatch={
 ambush:'The helicopter crew spotted a county bus at Copper Ranch. Four ranch hands are still missing.',
 ranch:'A ranch hand recognized the freight cars on the north line. Train 404 is carrying the supplies the SSF took from our convoy.',
 rail:'The cargo is ours again. Fort Switchback has enough gear to train replacements, if we can hold the pass.',
 base:'The convoy made it through. The drivers report a raised bridge at Twin Falls. That crossing is our only way into town.',
 locks:'The road is open. We just picked up a distress call from the clinic across the canal. The entire neighborhood has gone dark.',
 porch:'The ambulance brought out a flight mechanic. He says the SSF is holding a courier pilot at the county airstrip.',
 airfield:'The courier’s logs confirm it. The SSF hacked two of our coastal radar stations. Take them back so our pilots can cover the fleet.',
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
// A machine gunner behind sandbags, facing yaw.
function dugIn(x,z,yaw=0){
 const u=fieldUnit('gunner',x,z,true,yaw);u.post=true;emplace(u,yaw,true);return u
}
function patrols(){
 for(const u of units){
  const p=u.patrol;
  if(!p||!alive(u)||u.path.length||u.aware||u.investigate||u.react||u.contact||u.fleeing||u.climb||clock<p.next)continue;
  // Scenery can sit on a waypoint. Getting as close as the ground allows counts,
  // or the guard would shuttle beside it forever.
  if(D(u.p,p.end||V(...p.points[p.index]))<.95){
   p.end=null;
   if(++p.index===p.points.length){
    if(!p.loop){u.patrol=null;continue}
    p.index=0
   }
  }
  u.slot=null;u.autoPath=null;u.path=route(u.p,V(...p.points[p.index]),u.tank?girth(u):.31);p.end=(u.path.at(-1)||u.p).clone();p.next=clock+1
 }
}
function fieldTick(dt){
 if(!alive(ridge.hero))return;
 patrols();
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

const bareBack=new WeakMap();
function replacePack(u,type){
 const chest=u.bones.chest,roll=chest.getObjectByName('Canvas roll');
 if(roll)chest.remove(roll);
 u.model.traverse(m=>{
  if(!m.isSkinnedMesh)return;
  const src=m.geometry;
  if(!bareBack.has(src)){
   const {uv,position:p}=src.attributes,ids=src.index.array,keep=[];
   // The field pack occupies an isolated rear panel of the uniform atlas.
   const pack=i=>uv.getY(i)>.66&&uv.getY(i)<.84&&uv.getX(i)>.35&&uv.getX(i)<.71&&p.getZ(i)<-.08&&p.getY(i)>1.15;
   for(let i=0;i<ids.length;i+=3)if(!pack(ids[i])||!pack(ids[i+1])||!pack(ids[i+2]))keep.push(ids[i],ids[i+1],ids[i+2]);
   const g=src.clone();g.setIndex(keep);bareBack.set(src,g)
  }
  m.geometry=bareBack.get(src)
 });
 chest.add(equipment(type))
}
// Draw directly on the sleeve UVs so the insignia bends with the arm.
function shoulderMark(g,kind,enemy){
 const team=enemy?'#316bc9':'#db392a',edge='#29261a',gold='#e6c98c';
 function shape(points,color,width=0){
  g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.closePath();
  g.fillStyle=color;g.fill();
  if(width){g.lineWidth=width;g.strokeStyle=edge;g.stroke()}
 }
 if(kind==='plate'){
  // Two overlapping panels from the harness to the deltoid.
  const shade=enemy?'#193b78':'#8c211f',shine=enemy?'#76b4ff':'#ff8870';
  shape([[-86,-82],[86,-82],[94,-41],[79,-3],[51,7],[0,-3],[-51,7],[-79,-3],[-94,-41]],shade,4);
  shape([[-84,-80],[84,-80],[91,-42],[76,-8],[50,1],[0,-10],[-50,1],[-76,-8],[-91,-42]],team);
  shape([[-89,-44],[0,-54],[89,-44],[88,-40],[0,-50],[-88,-40]],shade);
  shape([[-88,-39],[0,-49],[88,-39],[88,-37],[0,-47],[-88,-37]],shine);
  for(const s of [-1,1]){
   g.fillStyle=shade;g.fillRect(68*s-3,-20,6,6);
   g.fillStyle=shine;g.fillRect(68*s-2,-20,4,2)
  }
 }else if(kind==='armor'){
  g.fillStyle=edge;g.fillRect(-159,11,318,18);
  g.fillStyle='#554932';g.fillRect(-159,14,318,12);
  shape([[-19,-57],[19,-57],[48,-26],[50,42],[34,53],[-34,53],[-50,42],[-48,-26]],'#83754c',5);
  g.strokeStyle='#ceb57a';g.lineWidth=1.8;g.stroke();
  shape([[-14,-78],[14,-78],[12,-39],[-12,-39]],'#493c29',2);
  g.fillStyle='#be9650';g.fillRect(-16,-57,32,9);
  g.fillStyle=edge;g.fillRect(-12,-55,24,4);
  for(const s of [-1,1]){
   shape([[s*3,-31],[s*19,-31],[s*27,37],[s*3,37]],team,2);
   shape([[s*28,-24],[s*42,-12],[s*32,3]],'#443d2d');
  }
  g.fillStyle=edge;g.fillRect(-51,11,102,18);
  g.fillStyle='#b49958';g.fillRect(-17,15,34,12);
  g.fillStyle='#534732';g.fillRect(-13,17,26,8)
 }else{
  g.translate(0,-14);g.scale(1.42,1.24);
  const shield=[[-33,-28],[0,-36],[33,-28],[30,10],[21,24],[0,40],[-21,24],[-30,10]];
  shape(shield,team,6);g.strokeStyle=gold;g.lineWidth=2;g.stroke();
  g.scale(.76,.76);
  if(kind==='at'){
   shape([[-18,2],[0,-14],[18,2],[18,12],[0,-3],[-18,12]],gold,2)
  }else if(kind==='medic'){
   g.fillStyle='#fff4dc';g.fillRect(-7,-22,14,42);g.fillRect(-21,-8,42,14)
  }else shape(Array.from({length:10},(_,i)=>{
   const a=i*Math.PI/5,r=i%2?9:22;return [r*Math.sin(a),-r*Math.cos(a)]
  }),gold,2)
 }
}
// Jaw width, chin drop and nose projection. Do not stretch the eye strip.
const faceCuts={
 rifle:[0,0,0],gunner:[0,0,0],medic:[-.19,.003,-.006],
 commander:[-.06,.006,.004],scout:[-.13,.002,.002],engineer:[-.155,.008,.003],bazooka:[-.12,.005,-.003]
};
function faceDetail(g,role){
 g.save();g.translate(661,0);
 function stroke(color,w,...points){
  g.beginPath();g.strokeStyle=color;g.lineWidth=w;g.lineCap='round';
  for(const [x,y] of points)g.lineTo(x,y);
  g.stroke()
 }
 if(role==='engineer'){
  for(const side of [-1,1]){
   stroke('#8c472c',1.6,[side*21,58],[side*34,55],[side*39,53]);
   stroke('#b4653c',2,[side*19,68],[side*26,77]);
   stroke('#713c26',2,[side*12,90],[side*20,88]);
   stroke('#401f15',4,[side*12,43],[side*31,39],[side*44,41])
  }
 }else if(role==='medic'){
  for(const s of [-1,1]){
   stroke('#703820',2,[s*14,41],[s*29,38],[s*40,41]);
   for(let i=0;i<6;i++)stroke('#99452288',1.6,[s*(25+4*i),58+i%3],[s*(26+4*i),59+i%3])
  }
 }else if(role==='bazooka'){
  stroke('#9b4729',2,[36,54],[29,69]);stroke('#ffc082',1,[38,54],[31,69])
 }
 g.restore()
}
function fatigueMap(src,enemy,kind,maps,role){
 if(!src?.image)return src;
 if(maps.has(src))return maps.get(src);
 const c=document.createElement('canvas');c.width=src.image.width;c.height=src.image.height;
 const ctx=c.getContext('2d');ctx.drawImage(src.image,0,0);
 const pixels=ctx.getImageData(0,0,c.width,c.height),p=pixels.data;

 // Paint the role fabric before insignia. Keep the throat, webbing and hands on separate islands.
 const roll=sceneryRandom(51);
 if(role==='medic'){
  for(let y=128;y<230;y++)for(let x=560;x<1018;x++){
   const i=(1024*y+x)*4;
   if(p[i]>1.36*p[i+1]||p[i+2]>p[i+1])continue;
   const tone=85+p[i+1]*1.23;
   p[i]=tone;p[i+1]=tone*.99;p[i+2]=tone*.91
  }
 }
 if(role==='commander'||role==='scout'){
  for(let y=685;y<890;y++)for(let x=0;x<355;x++){
   const i=(1024*y+x)*4;
   p[i]*=.56;p[i+1]*=.66;p[i+2]*=.74
  }
 }
 const cuff={medic:594,engineer:618,gunner:468,scout:565,commander:548}[role];
 if(cuff)for(let y=455;y<676;y++)for(let x=0;x<656;x++){
  const i=(1024*y+x)*4,u=x%329/329*6.283;
  const d=y-cuff+5*Math.cos(u)+3*Math.sin(3*u);
  if(d>0){
   if(role==='gunner'&&y<555){
    const src=4*(1024*(563+Math.floor((y-455)*.65))+x);
    for(let j=0;j<3;j++)p[i+j]=p[src+j]*(.94+.07*Math.sin(d*.047))
   }
   continue
  }
  if(y<490&&d< -18)continue;
  const dye=role==='engineer'&&y<579?[91,82,53]:role==='medic'?[106,104,63]:[133,112,57];
  const shade=(.88+.14*Math.sin(u*2+y*.04)+.065*Math.sin(d*.24)+roll()*.09)*
    (d> -3?.48:d> -16?1.22:d> -19?.66:1);
  for(let j=0;j<3;j++)p[i+j]=dye[j]*shade
 }
 if(role==='engineer'||role==='gunner'){
  for(let y=298;y<324;y++)for(let x=826;x<895;x++){
   const i=(1024*y+x)*4;
   const f=(role==='engineer'?1:.74)*(.82+roll()*.26+.18*Math.cos(x*.57))*(y===304||y===317?.5:1);
   p[i]=119*f;p[i+1]=86*f;p[i+2]=54*f
  }
  // A continuous cuff spans the two forearm UV islands.
  for(let y=637;y<678;y++)for(let x=0;x<656;x++){
   const i=(1024*y+x)*4,edge=y<641||y>655&&y<660;
   const f=(edge?.33:y===643||y===653?1.19:.76)*(.92+roll()*.16)*(role==='gunner'?.74:1);
   p[i]=120*f;p[i+1]=88*f;p[i+2]=58*f
  }
 }
 for(let y=328;y<502;y++)for(let x=0;x<656;x++){
  const i=4*(y*c.width+x),u=(x%329)/318*Math.PI*2;
  const crease=y+7*Math.cos(u)+3*Math.sin(3*u);
  const seam=Math.abs(crease-432)<2||Math.abs(crease-477)<2;
  const s=(.9+.12*Math.sin(u*3+y*.043)+.05*Math.sin(crease*.23)+.09*roll())*(seam?.61:1);
  const dye=role==='medic'?[106,104,63]:[129,111,54];
  if(role==='gunner'&&crease>449)continue;
  for(let j=0;j<3;j++)p[i+j]+=clamp((502-y)/16,0,1)*(dye[j]*s-p[i+j])
 }
 ctx.putImageData(pixels,0,0);
 const map=src.clone();map.image=c;map.needsUpdate=true;
 for(const x of [163,492]){
  ctx.save();ctx.translate(x,414);ctx.scale(.93,1);shoulderMark(ctx,kind,enemy);ctx.restore()
 }
 if(role==='scout'){
  ctx.save();ctx.beginPath();ctx.rect(0,331,655,204);ctx.rect(0,38,557,106);ctx.clip();
  for(let i=0;i<410;i++){
   ctx.fillStyle=['#302f1bd0','#646231bb','#b59d5880'][i%3];
   ctx.beginPath();ctx.ellipse(655*roll(),i<125?38+106*roll():331+205*roll(),5+17*roll(),3+roll()*6,roll()*2,0,7);ctx.fill()
  }
  ctx.restore()
 }
 faceDetail(ctx,role);
 maps.set(src,map);return map
}
// The basic rifle kit is installed at spawn. Specialists use the untouched
// source so neither the paint nor the shoulder offset gets applied twice.
const rifleSources=new WeakMap(),uniforms=new Map();
function fitSleeves(u,role){
 const kind=role==='rifle'||role==='gunner'||role==='commander'?'plate':role==='engineer'?'armor':role==='medic'?'medic':'patch';
 const key=kids&&role==='medic'?'medic-water':role;
 if(!uniforms.has(key))uniforms.set(key,{maps:new WeakMap(),cache:new WeakMap()});
 const {maps,cache}=uniforms.get(key);
 u.model.traverse(m=>{
  if(!m.isSkinnedMesh)return;
  const src=rifleSources.get(m.geometry)||m.geometry,atlas=rifleSources.get(m.material.map)||m.material.map;
  m.material.map=fatigueMap(atlas,u.enemy,kind,maps,role);
  if(!cache.has(src)){
   const g=src.clone(),{position:p,uv}=g.attributes;
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),v=uv.getY(i);
    if((role==='engineer'||role==='gunner')&&Math.abs(x)>.39&&y<1.03&&uv.getX(i)>.8&&v<.32){
     uv.setXY(i,(830+60*clamp((z+.04)/.13,0,1))/1024,(300+21*clamp((1.015-y)/.145,0,1))/1024);
     continue
    }
    if(v<.12&&uv.getX(i)>.545&&y>1.55){
     // Taper only below the eye sockets. Keep eyelids on their original UVs.
     const jaw=clamp((1.66-y)/.085,0,1),nose=Math.max(0,1-Math.abs(y-1.645)/.025)*clamp((z-.1)/.03,0,1);
     const [width,length,bridge]=faceCuts[role]||faceCuts.rifle;
     p.setXYZ(i,x*(1+width*jaw),y-length*jaw,z+bridge*nose);
     continue
    }
    // Ease the jacket's outer corners into the armhole under the straps.
    if(v<.1&&uv.getX(i)<.545&&y>1.39&&Math.abs(x)>.17){
     const ease=clamp((Math.abs(x)-.17)/.08,0,1);
     p.setXYZ(i,x*(1-.024*ease),y-.012*ease,z*(1-.035*ease));
     continue
    }
    if(v<.319||v>.49||uv.getX(i)>.645||y<1.24||Math.abs(x)<.1)continue;
    const k=clamp((y-1.27)/.153,0,1),outer=clamp((Math.abs(x)-.22)/.105,0,1);
    const d=Math.abs(uv.getX(i)*1024-(x<0?163:492));
    const lift=kind==='plate'?clamp((101-d)/30,0,1)*clamp((427-v*1024)/23,0,1):
     kind==='armor'?clamp((64-d)/20,0,1)*clamp((v*1024-345)/27,0,1)*clamp((483-v*1024)/24,0,1):0;
    p.setXYZ(i,x+Math.sign(x)*(.011*lift-.043*k*outer),y-.015*k*outer+.009*lift+.009*k*(1-outer),z*(1-.12*k)*(1+.105*lift)*(role==='gunner'?1+.12*(1-k):1))
   }
   if(role==='medic'){
    // Isolated right hip pouch. Leave the trouser pocket and left pouch intact.
    const keep=[];
    for(const part of garments(g).parts){
     if(part.hi[0]<-.12&&part.lo[1]>.88&&part.hi[1]<1.11&&part.v>.73)continue;
     // The medic's pistol hand has its own web and thumb on the wrist bone.
     if(!kids&&part.lo[0]<-.49&&part.hi[0]<-.4&&part.lo[2]>.03&&part.hi[1]<1)continue;
     for(const i of part.ids)keep.push(i)
    }
    g.setIndex(keep)
   }
   g.computeVertexNormals();cache.set(src,g)
  }
  m.geometry=cache.get(src);
  if(role==='rifle'){
   rifleSources.set(m.geometry,src);
   if(atlas)rifleSources.set(m.material.map,atlas)
  }
 })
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
  p.setXYZ(i,x,p.getY(i)+.66*x*x+.06*z,z*1.09)
 }
 brim.computeVertexNormals();
 prop(0,0,.146,1,1,1,khaki,brim,hat);
 prop(0,0,.184,.226,.261,.089,khaki,new T.CylinderGeometry(.44,.51,1,14),hat);
 prop(0,0,.164,.233,.269,.031,web,pole,hat);
 for(let i=0;i<14;i++){
  const a=i*Math.PI/7;
  prop(.114*Math.sin(a),.132*Math.cos(a),.165,.021,.012,.034,i%3?0xb09760:web,box,hat).rotation.y=a
 }
 for(const s of [-1,1])prop(s*.106,0,.198,.009,.023,.012,steel,ball,hat);
 if(!scoutKit.glasses){
  const frame=sculpt(5),wire=0x343638;
  for(const s of [-1,1]){
   const lens=[[11,112],[17,120],[34,125],[60,126],[79,122],[87,113],[89,97],[85,81],[75,71],[65,69],[52,72],[36,82],[21,93],[12,103]]
    .map(([x,y])=>new T.Vector3(s*x/1000,y/1000,.129-x*.00035));
   const center=new T.Vector3(.051*s,.098,.114);
   lens.forEach((v,i)=>{
    const next=lens[(i+1)%lens.length];
    frame.tri(center,s>0?next:v,s>0?v:next,i<5?0x435558:0x20282b);
    frame.bar(v.toArray(),next.toArray(),.004,wire)
   });
   frame.bar([s*.087,.107,.099],[s*.105,.109,.014],.004,wire);
   frame.bar([s*.105,.109,.014],[s*.104,.079,-.018],.007,wire);
   frame.bar([s*.011,.111,.126],[0,.116,.131],.004,wire)
  }
  frame.bar([-.034,.125,.118],[.034,.125,.118],.0035,wire);
  scoutKit.glasses=frame.mesh(hat);scoutKit.glasses.name='Aviators'
 }else hat.add(scoutKit.glasses.clone());
 // A small sprig tucked into the scout's hat band.
 for(let j=0;j<5;j++){
  const leaf=prop(.108+j*.006,.033-j*.019,.188+j*.006,.025,.016,.071+j*.006,j%2?0x53532e:0x79733c,ball,hat);
  leaf.rotation.set(-.16*j,0,-.18-j*.1)
 }
 batchParts(hat);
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
 // A tapered octagonal fore-end. Rounded ports follow the two side flats.
 const fore=sculpt(67);
 const rings=[[.223,.038,.044],[.255,.043,.048],[.505,.034,.036],[.538,.029,.032]].map(([z,w,h])=>
  [[-.64,1],[.64,1],[1,.53],[1,-.51],[.65,-1],[-.65,-1],[-1,-.51],[-1,.53]].map(([x,y])=>new T.Vector3(w*x,.057+h*y,z)));
 fore.loft(rings,(i,j)=>j===0?0x544731:j===4?web:khaki);
 for(let i=0;i<7;i++){
  const z=.278+.034*i;
  for(const s of [-1,1]){
   const x=s*(.043-(z-.255)*.036);
   fore.bar([x,.061,z-.007],[x,.061,z+.007],.012,0x30291f)
  }
  fore.box(0,.108-i*.0016,z,.045,.008,.016,steel,.047)
 }
 fore.bar([0,.081,.5],[0,.081,.558],.048,steel);
 for(const z of [.065,.213]){
  fore.box(0,.116,z,.058,.038,.028,steel);
  fore.bar([0,.157,z-.013],[0,.157,z+.013],.063,steel);
  for(const s of [-1,1])fore.geo(sceneryRod,s*.029,.124,z,.012,.009,.012,0x8b8378,0,0,Math.PI/2)
 }
 fore.bar([0,.157,.217],[0,.157,.249],.057,web);
 fore.bar([0,.157,.282],[0,.157,.304],.087,web);
 fore.bar([0,.155,.144],[.046,.155,.144],.032,steel);
 fore.bar([-.029,.072,.1],[-.066,.057,.073],.012,steel);
 fore.geo(sceneryBall,-.065,.056,.073,.012,.012,.016,steel);
 const sling=[[-.027,-.024,-.246],[-.047,-.105,-.15],[-.059,-.15,.017],[-.057,-.156,.184],[-.052,-.105,.369],[-.03,.042,.498]];
 for(let i=1;i<sling.length;i++)fore.bar(sling[i-1],sling[i],.016,0x68462b);
 fore.mesh(g);
 tube(.709,.081,.032,.375,steel);tube(.925,.081,.046,.094,steel);
 for(const z of [.898,.925,.952])block(z,.081,.048,.012,.015,0x111313);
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
 u.model.traverse(m=>{if(m.isSkinnedMesh)m.material.map=uncoveredHead(m.material.map)});
 const scout=u.role==='scout',pack=new T.Group();
 u.bones.chest.add(pack);
 if(scout){
  scoutKit(u);
  for(const side of [-1,1]){
   const x=.049*side;
   for(const [y,r,h,c] of [[.09,.086,.12,0x252a26],[.16,.059,.042,0x343831],[.027,.089,.018,0x171b20],[.016,.067,.008,0x41838a]])
    prop(x,.178,y-.047,r,r,h,c,pole,pack);
   const cord=prop(.09*side,.198,.168,.013,.01,.134,0x493821,box,pack);
   cord.rotation.z=-side*.65;cord.rotation.x=-.24
  }
  prop(0,.178,.063,.128,.042,.034,0x393830,box,pack)
 }else{
  engineerKit(u);
  replacePack(u,'Tool pack');
 }
 batchParts(pack)
}
function serviceTeam(){
 const group=chosen().filter(u=>u.role==='engineer');
 if(planAbility('Service',group,serviceTeam,.5,u=>u.patients?.length))return;
 const engineer=group.find(u=>!(u.serviceUntil>clock));
 if(!engineer)return say('Tools ready in '+Math.ceil(Math.min(...group.map(u=>u.serviceUntil))-clock)+'s');
 let helped=0;
 for(const u of team()){
  if(u.station!==engineer.station||D(u.p,engineer.p)>4||!clear(u.p,engineer.p,.01,true))continue;
  if(u.tank&&u.hp<u.max){u.hp=Math.min(u.max,u.hp+155);helped++}
  if(u.frags<fragLimit(u)){u.frags++;helped++}
 }
 const hurt=team().filter(v=>treatable(engineer,v)&&D(v.p,engineer.p)<24).sort((a,b)=>D(a.p,engineer.p)-D(b.p,engineer.p))[0];
 if(hurt)assignMedic([engineer],hurt,false);
 if(!helped)return say(hurt?'On the way to the tank.':'No damaged armor nearby, and nobody within 4 m is short of grenades.');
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
