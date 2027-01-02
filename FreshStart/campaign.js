'use strict';
const campaignIds=['dry','ambush','ranch','rail','base','locks','porch','airfield','radar','harbor'];
// Played from the main menu. menu.js can lock it until the campaign is won.
const bonusIds=['bigfoot','bigbattle','mech'];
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
 // Once the mission runs, a wreck or a new building can lie on the spot. Then the nearest open ground will do.
 if(clock>0)for(let i=0,a=x,b=z;hit(x,z)&&i<600;i++){const d=.42*Math.sqrt(i);x=a+d*Math.sin(i*2.4);z=b+d*Math.cos(i*2.4)}
 const u=layoutSoldier({type:role,x,z,enemy,turn:yaw/(Math.PI/2)});
 u.selected=false;
 if(role==='commander'&&!enemy){ridge.hero=u;u.hp=u.max=180;u.selected=true}
 return u
}
function fieldProp(type,x,z,turn=0){return buildLayoutProp({type,x,z,turn})}
function fieldZone(x,z,r,color=0xffce51){
 const m=ring(r,color);m.userData.fieldZone=true;m.position.set(x,.051,z);return m
}
// A guard on a beat walks it and stops at every point. Pass run for ground wide enough
// to need it. A one-way trip is an attack, and always runs.
function patrolUnit(u,points,loop=true,run=!loop){
 u.watch=u.post=false;u.garrison=null;u.path=[];u.patrol={points,loop,run,index:0,next:clock}
}
// What he does with a stop: mostly looks about or stretches, and one time in eight
// has a cigarette. These rolls stay off the mission's own dice.
function patrolStop(u){
 const r=Math.random(),kind=r<.125&&!kids?'smoke':r<.5?'stretch':'look';
 u.pause={kind,at:clock,yaw:u.root.rotation.y+(Math.random()-.5)*1.5};
 return kind==='smoke'?9.4:kind==='stretch'?5.6:3.2+2.4*Math.random()
}
// A machine gunner behind sandbags, facing yaw.
function dugIn(x,z,yaw=0){
 const u=fieldUnit('gunner',x,z,true,yaw);u.post=true;emplace(u,yaw,true);return u
}
function patrols(){
 for(const u of units){
  const p=u.patrol;
  if(!p||!alive(u)||u.path.length||u.aware||u.investigate||u.react||u.contact||u.fleeing||u.climb){if(u.pause)u.pause=null;continue}
  if(clock<p.next)continue;
  // Scenery can sit on a waypoint. Getting as close as the ground allows counts,
  // or the guard would shuttle beside it forever.
  // Two walking the same beat settle a little apart.
  if(D(u.p,p.end||V(...p.points[p.index]))<(p.run?.95:1.9)){
   p.end=null;
   if(++p.index===p.points.length){
    if(!p.loop){u.patrol=null;continue}
    p.index=0
   }
   if(!p.run){p.next=clock+patrolStop(u);continue}
  }
  u.pause=null;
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
 horizon.middle=harbor?2:(fieldSouth-fieldLimit)/2;
 paintRoutes(routes);layHorizon(operation.region||'desert',routes,operation.country);
 seed=saved0;
 operation.build();
 // Keep set dressing independent from combat rolls and mission placement.
 const saved=seed,grass=site(0,0);
 dc.save();dc.scale(2048/groundSpan,2048/groundSpan);dc.translate(groundSpan/2,groundSpan/2);
 for(let i=0;i<(harbor?1100:450);i++){
  const x=(rand()-.5)*fieldLimit*2,z=(rand()-.5)*(fieldLimit+fieldSouth)+(fieldSouth-fieldLimit)/2;
  if(operation.inField?.(x,z)||nearRoute(routes,x,z)<.5)continue;
  dc.fillStyle=i%3?'#43271007':'#ffedb00c';
  dc.beginPath();dc.ellipse(x,z,.4+rand()*2.7,.25+rand()*.94,rand()*3,0,7);dc.fill();
  if(houseAt({x,z})||blocks.some(b=>Math.abs(b.x-x)<b.w/2+.15&&Math.abs(b.z-z)<b.d/2+.15))continue;
  if(operation.paved?.(x,z))continue;
  for(let j=-1;j<=1;j++){
   const h=.11+rand()*.26;
   prop(x+.06*j,z+rand()*.21,h*.4+heightAt(x,z),.085,.11,h,j===1?0xb3a856:0x817736,leaf,grass).rotation.z=-j*.48
  }
  prop(x+.33,z,.03+heightAt(x,z),.16,.13,.11,0x88684c,rock,grass)
 }
 dc.restore();batchParts(grass,true);seed=saved;
 softenEdge(regions[operation.region||'desert'].edge,fieldLimit*(harbor?7:4));
 closeRoads(routes);
 flushPlants();tex.needsUpdate=true
}
function fieldMarkers(){
 const scale=mapScale();
 const placed=operation.taken?.()||[];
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
   // The Rifleman's bedroll sits below it.
   const low=u.body?1.03:.84;
   const pack=i=>uv.getY(i)>.66&&uv.getY(i)<low&&uv.getX(i)>.35&&uv.getX(i)<.71&&p.getZ(i)<-.08&&p.getY(i)>1.15;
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
// The Rifleman's body has its own sheet: one sleeve and forearm for both arms,
// the plate at the shoulder, and the face on the lower half.
const roleCuff={medic:606,engineer:626,scout:584,commander:568};
// Each arm's lower leaf moves to a spare strip, so an insignia appears once.
const leafStrip=[588,8];
function roleInsignia(g,role,enemy){
 const team=enemy?'#3168c4':'#d6382a',deep=enemy?'#193b78':'#841d19',gold='#e9c069',edge='#272117';
 const [sx,sy]=leafStrip,w=318,h=116;
 const poly=(points,color,line)=>{
  g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.closePath();
  if(line){g.lineWidth=line;g.strokeStyle=edge;g.lineJoin='round';g.stroke()}
  g.fillStyle=color;g.fill()
 };
 // The strip starts as a copy of the finished team plate.
 g.drawImage(g.canvas,333,333,w,h,sx,sy,w,h);
 const mid=[sx+159,sy+56];
 if(role==='engineer'||role==='scout'){
  // Khaki under-plate, team colour on the outer one.
  const at=g.getImageData(333,333,w,h),p=at.data;
  for(let i=0;i<p.length;i+=4){
   const s=Math.max(p[i],p[i+2])/235;
   const c=role==='engineer'?[142,120,70]:[111,103,53];
   for(let k=0;k<3;k++)p[i+k]=Math.min(255,c[k]*s*1.08)
  }
  g.putImageData(at,333,333)
 }
 g.save();g.translate(...mid);
 if(role==='medic'){
  poly([[-25,-46],[25,-46],[25,-20],[57,-20],[57,21],[25,21],[25,47],[-25,47],[-25,21],[-57,21],[-57,-20],[-25,-20]],'#f4ead2',5);
  g.fillStyle='#ffffff66';g.fillRect(-20,-42,40,5);g.fillStyle='#6b56342e';g.fillRect(-20,34,40,10)
 }else if(role==='scout'){
  // Paired chevrons, point up toward the neck.
  for(const y of [-23,12])poly([[-62,y+24],[0,y-17],[62,y+24],[62,y+40],[0,y],[-62,y+40]],gold,4)
 }else if(role==='engineer'){
  // Gear wheel and a hazard band along the lip.
  const tooth=[];
  for(let i=0;i<32;i++){const a=(i+.5)*Math.PI/16,r=i%4<2?41:31;tooth.push([1.14*r*Math.sin(a),-7+r*Math.cos(a)])}
  poly(tooth,gold,4);g.fillStyle=deep;g.beginPath();g.ellipse(0,-7,17,15,0,0,7);g.fill();
  g.fillStyle=edge;g.fillRect(-145,39,290,14);g.fillStyle='#e5b53d';
  for(let x=-145;x<145;x+=30)poly([[x,53],[x+13,39],[x+27,39],[x+14,53]],'#e5b53d')
 }else if(role==='bazooka'){
  // A rocket climbing toward the collar.
  g.save();g.rotate(.5);g.scale(1.45,1.05);
  poly([[-13,22],[-32,45],[-13,38]],gold,4);poly([[13,22],[32,45],[13,38]],gold,4);
  poly([[0,-49],[14,-26],[14,36],[-14,36],[-14,-26]],gold,4);
  g.fillStyle=deep;g.fillRect(-14,-15,28,8);g.fillStyle='#fff0ba99';g.fillRect(-10,-5,6,38);
  g.restore()
 }else if(role==='commander'){
  const star=Array.from({length:10},(_,i)=>{const a=i*Math.PI/5,r=i%2?18:42;return [1.15*r*Math.sin(a),-r*Math.cos(a)]});
  poly(star,gold,5);
  star.forEach((p,i)=>poly([p,star[(i+1)%10],[0,0]],i%2?'#ffdf91':'#c08a35'));
 }
 g.restore();
 if(role==='commander')for(const [x,y] of [[333,333],leafStrip]){
  g.fillStyle=gold;g.fillRect(x+4,y+100,w-8,8);g.fillStyle='#7c5621';g.fillRect(x+4,y+108,w-8,3)
 }
}
function roleFace(g,role){
 const line=(color,w,...points)=>{
  g.beginPath();g.strokeStyle=color;g.lineWidth=w;g.lineCap=g.lineJoin='round';
  for(const [x,y] of points)g.lineTo(x,y);
  g.stroke()
 };
 g.save();g.translate(421,547);
 if(role==='gunner'){
  // Set his eyes wider apart and narrow them, keeping the nose as it is.
  const w=170,h=52,x0=336,y0=520,from=g.getImageData(x0,y0,w,h),to=g.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const d=x+x0-421,a=Math.abs(d),fade=smooth(y/9)*smooth((h-1-y)/14);
   // Up to six pixels outward across the eye, none at the bridge or temple.
   const u=x-Math.sign(d)*fade*6.5*smooth((a-9)/24)*smooth((84-a)/22);
   const v=y+fade*(y-29)*.16*Math.exp(-(((y-29)/13)**2));
   const i=Math.floor(clamp(u,0,w-2)),j=Math.floor(clamp(v,0,h-2)),f=clamp(u-i,0,1),k=clamp(v-j,0,1);
   for(let c=0;c<4;c++){
    const at=(m,n)=>from.data[(n*w+m)*4+c];
    to.data[(y*w+x)*4+c]=(at(i,j)*(1-f)+at(i+1,j)*f)*(1-k)+(at(i,j+1)*(1-f)+at(i+1,j+1)*f)*k
   }
  }
  g.putImageData(to,x0,y0);
  // Full cheeks, a day's beard, thick brows and an old scar through one of them.
  for(const q of [-1,1]){
   g.save();g.translate(q*57,29);g.scale(1,1.3);
   const fill=g.createRadialGradient(0,0,2,0,0,23);
   fill.addColorStop(0,'#e58a51d0');fill.addColorStop(.55,'#e0854c90');fill.addColorStop(1,'#e0854c00');
   g.fillStyle=fill;g.fillRect(-23,-23,46,46);g.restore();
   // Low, tapering brows, thick at the bridge and winging out past the eyes.
   g.beginPath();g.moveTo(q*11,-7);g.lineTo(q*13,-15);g.lineTo(q*42,-25);g.lineTo(q*66,-24);g.lineTo(q*73,-15);g.lineTo(q*63,-16);g.lineTo(q*42,-14);g.lineTo(q*22,-6);g.closePath();
   g.fillStyle=g.strokeStyle='#22120b';g.lineWidth=2;g.lineJoin='round';g.fill();g.stroke();
   line('#4d2d1a',1.8,[q*20,-15],[q*43,-22],[q*63,-21])
  }
  g.fillStyle='#33211a48';g.filter='blur(3px)';
  g.beginPath();g.moveTo(-78,22);g.quadraticCurveTo(-52,56,-38,34);g.quadraticCurveTo(0,20,38,34);g.quadraticCurveTo(52,56,78,22);g.lineTo(70,92);g.lineTo(42,118);g.lineTo(-42,118);g.lineTo(-70,92);g.closePath();
  g.moveTo(-31,49);g.lineTo(31,49);g.lineTo(26,59);g.lineTo(-26,59);g.closePath();g.fill('evenodd');g.filter='none';
  const roll=sceneryRandom(8);g.fillStyle='#24150e58';
  for(let i=0;i<700;i++){const x=150*roll()-75,y=34+80*roll();if(Math.abs(x)<33&&y>43&&y<62||Math.abs(x)>76-(y-34)*.35)continue;g.fillRect(x,y,.8,1.5)}
  line('#8f3f22',4,[49,-32],[45,-13]);line('#8f3f22',4,[42,13],[34,36]);line('#ffc293',1.5,[52,-32],[48,-13]);line('#ffc293',1.5,[45,13],[37,36])
 }else if(role==='medic'){
  // A lean, thoughtful face: the heavy frown painted out, light straight brows
  // set higher, hollow cheeks and a clean chin.
  g.filter='blur(2.5px)';
  for(const q of [-1,1]){
   g.fillStyle='#c4693a';g.beginPath();g.moveTo(q*3,-9);g.lineTo(q*5,-29);g.lineTo(q*68,-31);g.lineTo(q*68,-13);g.lineTo(q*46,-11);g.lineTo(q*22,-9);g.closePath();g.fill();
   g.fillStyle='#8a432452';g.beginPath();g.moveTo(q*56,24);g.lineTo(q*47,44);g.lineTo(q*50,66);g.lineTo(q*60,50);g.closePath();g.fill()
  }
  g.fillStyle='#c4693a';g.fillRect(-9,-28,18,18);g.filter='none';
  for(const q of [-1,1]){
   g.beginPath();g.moveTo(q*14,-14);g.lineTo(q*16,-19.5);g.lineTo(q*38,-24.5);g.lineTo(q*60,-19);g.lineTo(q*38,-20);g.closePath();g.fillStyle='#5b3820';g.fill();
   line('#8a4728',2.2,[q*20,-8],[q*36,-12.5],[q*54,-6]);line('#a8562f',1.4,[q*24,13],[q*37,16],[q*50,11])
  }
  line('#a5532e',1.6,[-22,-33],[0,-35],[22,-33])
 }
 g.restore()
}
// Soldiers who keep their original head on the Rifleman's body. Their painted
// face wraps around in one strip, so the back of it goes underneath the front.
const headSeam=757;
function paintHead(g,role,src){
 // Lay the ear on its side in the gap beside the nape.
 g.save();g.transform(0,1,1,0,536-551,642-552);g.drawImage(src.image,549,548,28,62,549,548,28,62);g.restore();
 const c=document.createElement('canvas');c.width=c.height=1024;
 const own=c.getContext('2d');let face;
 soldierAsset.scene.traverse(m=>{if(m.isSkinnedMesh&&m.material.map?.image)face??=m.material.map});
 own.drawImage(uncoveredHead(face).image,0,0);faceDetail(own,role);
 g.imageSmoothingQuality='high';
 g.drawImage(c,560,0,197,120,326.5,452,295.5,180);
 g.drawImage(c,headSeam,0,198,120,331,632,198,43)
}
// Hook the index finger down and round the trigger. Angles are about the
// knuckle and the middle joint, in the gun's own axes.
function hookFinger(g,u,mesh){
 const hand=mesh.skeleton.bones.indexOf(u.bones['hand.R']),{position,skinIndex}=g.attributes;
 u.carbine.updateMatrix();
 const local=mesh.skeleton.boneInverses[hand].clone().multiply(mesh.bindMatrix);
 const gun=u.carbine.matrix.clone().invert().multiply(local),back=gun.clone().invert();
 const p=new T.Vector3(),q=new T.Vector3(),knuckle=new T.Vector3(-.041,.007,.053),down=new T.Vector3(1,0,0),up=new T.Vector3(0,1,0);
 for(let i=0;i<position.count;i++){
  if(skinIndex.getX(i)!==hand)continue;
  p.fromBufferAttribute(position,i);q.copy(p).applyMatrix4(local);
  if(q.x>.03||q.y<.106)continue;
  p.applyMatrix4(gun).sub(knuckle);
  const reach=p.z,first=smooth(reach/.012),second=smooth((reach-.018)/.012);
  // The far section turns about the middle joint before the whole finger does.
  p.z-=.025;p.applyAxisAngle(up,.85*second);p.z+=.025;
  p.applyAxisAngle(up,.45*first).applyAxisAngle(down,.58*first);
  p.add(knuckle).applyMatrix4(back);position.setXYZ(i,p.x,p.y,p.z)
 }
}
// The top of the palm runs down into that finger, so nothing stands above it.
function slimPalm(g,u,mesh){
 const hand=mesh.skeleton.bones.indexOf(u.bones['hand.R']),{position,skinIndex,uv}=g.attributes;
 u.carbine.updateMatrix();
 const gun=u.carbine.matrix.clone().invert().multiply(mesh.skeleton.boneInverses[hand]).multiply(mesh.bindMatrix),back=gun.clone().invert(),p=new T.Vector3();
 for(let i=0;i<position.count;i++){
  const a=uv.getX(i)*1024,b=uv.getY(i)*1024;
  if(skinIndex.getX(i)!==hand||a<876||a>1012||b<710||b>763)continue;
  p.fromBufferAttribute(position,i).applyMatrix4(gun);
  const top=p.z>-.035?.0245:.014;
  if(p.y>top)p.y=top+(p.y-top)*.12;
  p.applyMatrix4(back);position.setXYZ(i,p.x,p.y,p.z)
 }
}
// The Medic's large service spectacles.
let spectacles;
function medicGlasses(u){
 if(!spectacles){
  const frame=sculpt(5),rim=0xb99a66,dark=0x6d5130;
  for(const s of [-1,1]){
   const v=(x,y,k=0)=>[s*x,y,.1245-Math.max(0,x-.012)*.23+k];
   const lens=[[.0085,.113],[.014,.1225],[.052,.1235],[.0615,.117],[.0625,.102],[.0565,.086],[.043,.0785],[.027,.0785],[.0145,.085],[.0085,.098]];
   lens.forEach(([x,y],i)=>{const [a,b]=lens[(i+1)%lens.length];frame.bar(v(x,y),v(a,b),i===1?.0066:.0052,i===1?dark:rim)});
   // One slanted glint on each lens, and clear glass otherwise.
   const at=(x,y)=>new T.Vector3(...v(x,y,.0008)),q=(...c)=>{const p=c.map(([x,y])=>at(s>0?x:.071-x,y));if(s<0)p.reverse();frame.quad(...p,0xfff1d6)};
   q([.045,.0875],[.049,.0885],[.0565,.1125],[.0515,.1125]);
   frame.bar(v(.0615,.112),[s*.0835,.111,.088],.0055,rim);
   frame.bar([s*.0835,.111,.088],[s*.0885,.108,.004],.005,rim)
  }
  frame.bar([-.0085,.110,.1245],[.0085,.110,.1245],.0056,dark);
  const kit=new T.Group();spectacles=frame.mesh(kit);spectacles.name='Spectacles'
 }
 u.bones.head.add(spectacles.clone())
}
function graftHead(g){
 let old;soldierAsset.scene.traverse(m=>{if(m.isSkinnedMesh&&m.name==='Infantry_1')old=m.geometry});
 fitUniformMesh(old);
 const ownHead=q=>garmentKind(q)==='head'&&q.hi[0]-q.lo[0]<.2&&!(q.hi[0]<0&&q.lo[1]<1.56)&&!(q.lo[0]>0&&q.lo[1]<1.56)&&q.hi[1]<1.79;
 const ids=[],add=new Map(),from=[];
 // The Rifleman's ears stay, moved out to the wider skull. Their paint gets its own patch.
 const ear=q=>q.ids.length<190&&q.lo[1]>1.59&&q.hi[1]<1.69&&q.hi[2]<.02,at=g.attributes;
 for(const q of garments(g).parts){
  if(!ownHead(q)||ear(q))for(const i of q.ids)ids.push(i);
  if(ownHead(q)&&ear(q))for(const i of q.verts){
   const u=at.uv.getX(i)*1024,v=at.uv.getY(i)*1024;at.uv.setXY(i,(536+v-551)/1024,(642+u-552)/1024);
   const s=Math.sign(at.position.getX(i));at.position.setXYZ(i,at.position.getX(i)*1.12-s*.003,1.64+(at.position.getY(i)-1.642)*1.08,-.028+(at.position.getZ(i)+.029)*1.12)
  }
 }
 const base=g.attributes.position.count,uv=old.attributes.uv,p=old.attributes.position;
 for(const q of garments(old).parts){
  if(!ownHead(q)||ear(q))continue;
  for(let j=0;j<q.ids.length;j+=3){
   const tri=q.ids.slice(j,j+3),back=tri.reduce((n,i)=>n+uv.getX(i)*1024,0)/3>headSeam;
   for(const i of tri){
    const k=i+(back?.5:0);
    if(!add.has(k)){add.set(k,base+from.length);from.push([i,back])}
    ids.push(add.get(k))
   }
  }
 }
 for(const name of ['position','normal','uv','skinIndex','skinWeight']){
  const a=g.attributes[name],b=old.attributes[name],n=a.itemSize,out=new a.array.constructor((base+from.length)*n);
  out.set(a.array);
  from.forEach(([i],j)=>{for(let k=0;k<n;k++)out[(base+j)*n+k]=b.array[i*n+k]});
  g.setAttribute(name,new T.BufferAttribute(out,n,a.normalized))
 }
 from.forEach(([i,back],j)=>{
  const u=uv.getX(i)*1024,v=uv.getY(i)*1024;
  // The ears sample plain skin swatches.
  if(v<126){const [x,y]=back?[331+Math.max(u,headSeam+1)-headSeam,632+v*.36]:[331+(Math.min(u,headSeam)-563)*1.5,452+v*1.5];g.attributes.uv.setXY(base+j,x/1024,y/1024)}
 });
 g.setIndex(ids);return [base,from.length]
}
// Near-black leather, with a cool shine on the toe.
// With `sole`, only the outsole under the stitched welt goes black.
function blackBoots(g,sole){
 const im=g.getImageData(0,680,365,214),p=im.data;
 for(let i=0;i<p.length;i+=4)if(p[i]>p[i+1]*1.12||p[i]<70){
  const x=i/4%365;
  // The welt rides higher around the heel.
  if(sole&&(i/4-x)/365<200-8*smooth((x-176)/34)*(1-smooth((x-336)/24)))continue;
  const s=(p[i]*.45+p[i+1]*.4+p[i+2]*.15)/255,v=16+92*s*s+26*s;p[i]=v*1.03;p[i+1]=v*.99;p[i+2]=v*.98
 }
 g.putImageData(im,0,680)
}
function rolePaint(src,enemy,role){
 const c=document.createElement('canvas');c.width=c.height=1024;
 const g=c.getContext('2d');g.drawImage(src.image,0,0);
 const cuff=roleCuff[role],roll=sceneryRandom(51);
 if(cuff){
  // Bring the folded cloth down the forearm to a rolled cuff.
  g.drawImage(src.image,664,524,346,142,0,519,328,cuff-519);
  const shade=g.createLinearGradient(0,519,0,cuff);
  shade.addColorStop(0,'#191806aa');shade.addColorStop(.3,'#19180633');shade.addColorStop(1,'#19180600');
  g.fillStyle=shade;g.fillRect(0,519,328,cuff-519);
  g.drawImage(src.image,664,600,346,26,0,cuff-19,328,17);
  g.fillStyle='#cdb76a4a';g.fillRect(0,cuff-19,328,4);
  g.fillStyle='#1c180bb0';g.fillRect(0,cuff-22,328,3);g.fillRect(0,cuff-3,328,3);
  g.fillStyle='#5a260e73';g.fillRect(0,cuff,328,5)
 }
 const all=g.getImageData(0,0,1024,1024),p=all.data;
 function area(x0,y0,x1,y1,paint){
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const i=(1024*y+x)*4;paint(i,x,y)
  }
 }
 const cloth=i=>p[i]<p[i+1]*1.36&&p[i+2]<p[i+1];
 if(role==='medic'){
  area(560,125,1018,234,i=>{
   if(!cloth(i))return;
   const tone=85+p[i+1]*1.23;p[i]=tone;p[i+1]=tone*.99;p[i+2]=tone*.91
  })
 }
 // Grey under the Commander's hat, to match the rest of his hair.
 if(role==='commander'){
  const grey=i=>{if(p[i]<112){const s=78+p[i]*1.1;p[i]=s;p[i+1]=s*.96;p[i+2]=s*.95}};
  area(334,452,508,488,grey);area(512,452,652,628,grey)
 }
 if(role==='engineer'||role==='gunner'||role==='bazooka'){
  const tint=(i,f)=>{const s=(p[i]*.5+p[i+1]*.35+p[i+2]*.15)/160*f;const [r,b,l]=role==='bazooka'?[150,126,84]:[118,84,55];p[i]=r*s;p[i+1]=b*s;p[i+2]=l*s};
  area(0,640,328,678,(i,x,y)=>{
   const f=(y<644||y>661&&y<665?.42:y===645||y===659?1.25:.92)*(role==='gunner'?.8:1);tint(i,f)
  });
  for(const [x0,y0,x1,y1] of [[868,680,1020,764],[446,950,577,1024],[826,296,896,326]])area(x0,y0,x1,y1,i=>tint(i,role==='gunner'?.8:role==='bazooka'?.92:1.05))
 }
 if(role==='scout'){
  // Brush camouflage onto the cloth only.
  const blot=document.createElement('canvas');blot.width=blot.height=1024;
  const b=blot.getContext('2d');
  for(let i=0;i<620;i++){
   b.fillStyle=['#2f2d19','#7d7437','#b39a56'][i%3];
   const y=i%5<2?30+190*roll():i%5<4?330+260*roll():333+116*roll(),x=(i%5<2?560:i%5<4?328:0)*roll()+(i%5===4?333+318*roll():0);
   b.beginPath();b.ellipse(x,y,7+15*roll(),4+roll()*6,roll()*2,0,7);b.fill()
  }
  const q=b.getImageData(0,0,1024,1024).data;
  g.camo=q;
  const dab=(i,k)=>{if(q[i+3]>127&&cloth(i)){const s=.55+p[i+1]/190;for(let j=0;j<3;j++)p[i+j]+=(q[i+j]*s-p[i+j])*k}};
  area(0,30,560,220,i=>dab(i,.62));area(0,330,328,cuff-19,i=>dab(i,.7))
 }
 g.putImageData(all,0,0);
 roleInsignia(g,role,enemy);
 if(role==='gunner')openThroat(g,true);
 if(role==='engineer'||role==='bazooka')blackBoots(g);
 if(role==='scout'){
  const at=g.getImageData(333,333,318,116),d=at.data;
  for(let y=0;y<116;y++)for(let x=0;x<318;x++){const i=(318*y+x)*4,j=(1024*(y+333)+x+333)*4;if(g.camo[j+3]>127)for(let k=0;k<3;k++)d[i+k]+=(g.camo[j+k]*.9-d[i+k])*.75}
  g.putImageData(at,333,333)
 }
 if(oldHeads.has(role)){paintHead(g,role,src);dullEyes(g,[[411,516,30,16],[521,516,30,16]])}else roleFace(g,role);
 const map=src.clone();map.image=c;map.needsUpdate=true;return map
}
const neckTone='#c97842';
// The neck is a separate tube pushed into the chest. Light both as one surface where they meet,
// curving from the side of the neck to the top of the chest.
function joinNeck(g){
 const {position:p,normal:n,uv}=g.attributes;
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),a=uv.getX(i)*1024,b=uv.getY(i)*1024;
  if(y<1.47||y>1.55)continue;
  const neck=a>560&&a<821&&b>279&&b<323,chest=a<559&&b<7;
  if(!neck&&!chest)continue;
  const x=p.getX(i),z=p.getZ(i)+(neck?.006:.015),r=Math.hypot(x,z)||1,up=.6;
  n.setXYZ(i,x/r*.8,up,z/r*.8)
 }
 n.needsUpdate=true
}
// The painted neck: skin where the art showed a shirt or orange sides, the throat's own detail elsewhere.
function cleanNeck(g){
 const x0=560,y0=236,w=262,h=87,im=g.getImageData(x0,y0,w,h),d=im.data,src=d.slice();
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const v=y+y0,a=Math.abs(x+x0-627),edge=Math.min(43,v<280?43:24+Math.max(0,316-v)*.9),side=smooth((a-edge+7)/8)*smooth((v-240)/14);
  // Tan at the sides, a little darker round the back.
  const i=(y*w+x)*4,s=(.99-.12*smooth((a-50)/55))*(.76+.24*smooth((v-244)/32));
  // The art is coarse here. Soften its stepped edges and take the orange glare off the throat.
  const low=smooth((v-262)/10)*smooth((56-a)/8),glare=.45*low*smooth((src[i]-205)/45);
  for(let c=0;c<3;c++){
   let sum=0,n=0;
   for(let q=-2;q<=2;q++)for(let r=-1;r<=1;r++){const X=x+q,Y=y+r;if(X<0||X>=w||Y<0||Y>=h)continue;const k=(3-Math.abs(q))*(2-Math.abs(r));sum+=k*src[(Y*w+X)*4+c];n+=k}
   d[i+c]=src[i+c]+(sum/n-src[i+c])*low;
   d[i+c]+=glare*([214,130,76][c]-d[i+c])
  }
  const tone=d[i]*.5+d[i+1]*.4+d[i+2]*.1;
  for(let c=0;c<3;c++){
   d[i+c]+=.75*low*(tone*[1.29,.775,.44][c]-d[i+c]);
   d[i+c]+=side*([204,122,69][c]*s-d[i+c])
  }
 }
 g.putImageData(im,x0,y0);return im
}
// The upper chest, 152 across and 54 down from the join. It starts as the bottom of the neck, so the
// throat and its two muscles run on down to the notch between the collarbones and fade into the chest.
function chestSkin(neck){
 const c=document.createElement('canvas');c.width=152;c.height=54;
 const g=c.getContext('2d'),shape=(color,...points)=>{g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.closePath();g.fillStyle=color;g.fill()};
 const base=g.createLinearGradient(0,4,0,50);base.addColorStop(0,neckTone);base.addColorStop(.5,'#d58045');base.addColorStop(1,'#d98548');
 g.fillStyle=base;g.fillRect(0,0,152,54);g.translate(76,0);
 for(const s of [-1,1]){
  // Collarbone: shade above it, light along it, shade below. Then the rise of the chest muscle.
  g.filter='blur(1.5px)';
  shape('#8f4a2680',[s*8,20],[s*30,13],[s*60,9],[s*60,13],[s*30,17.5],[s*9,24]);
  g.filter='blur(.9px)';
  shape('#f0a76bcc',[s*5,24],[s*14,20.5],[s*32,16.5],[s*58,13],[s*58,15.5],[s*32,20],[s*14,24.5],[s*6,26.5]);
  g.filter='blur(1.3px)';
  shape('#97502a90',[s*6,27.5],[s*15,25.5],[s*33,21],[s*58,17],[s*58,20],[s*33,24.5],[s*14,29.5]);
  g.filter='blur(2.6px)';
  shape('#eca06390',[s*5,33],[s*17,30],[s*33,27],[s*24,38],[s*7,46]);
  shape('#93492868',[s*34,24],[s*52,20],[s*52,34],[s*8,54],[s*4,51]);
  // Two strands of muscle fanning out below the bone.
  g.filter='blur(1px)';
  shape('#a55a3058',[s*8,38],[s*25,29.5],[s*25.6,30.6],[s*8.6,39.4]);
  shape('#a55a3048',[s*6,44],[s*20,36],[s*20.5,37],[s*6.6,45.2])
 }
 g.filter='blur(1px)';
 shape('#8a432470',[-1.6,29],[1.6,29],[1.1,52],[-1.1,52]);
 shape('#7d3c2090',[-4.5,22.5],[4.5,22.5],[2,28],[-2,28]);g.filter='none';
 const im=g.getImageData(0,0,152,54),d=im.data,roll=sceneryRandom(91);
 const at=(x,y,c)=>{const i=clamp(Math.floor(x),0,neck.width-2),j=clamp(Math.floor(y),0,neck.height-2),f=clamp(x-i,0,1),k=clamp(y-j,0,1),q=(a,b)=>neck.data[(b*neck.width+a)*4+c];return (q(i,j)*(1-f)+q(i+1,j)*f)*(1-k)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*k};
 for(let y=0;y<54;y++)for(let x=0;x<152;x++){
  const i=(152*y+x)*4,from=(1-smooth((y-10)/15)),out=smooth((Math.abs(x-75.5)-50)/20)*(1-smooth((y-12)/10)),grain=.985+.03*roll();
  for(let k=0;k<3;k++){
   const above=from&&at(67+(x-75.5)*16/34,48.5+Math.max(0,y-4.5)*1.45,k);
   d[i+k]=(d[i+k]+(above-d[i+k])*from)*grain;d[i+k]+=out*([201,120,66][k]-d[i+k])
  }
 }
 g.putImageData(im,0,0);return c
}
// The shirt is open at the neck. The Gunner wears an undershirt below it.
function openThroat(g,vest){
 const shape=(color,...points)=>{g.beginPath();for(const [x,y] of points)g.lineTo(x,y);g.closePath();g.fillStyle=color;g.fill()};
 g.save();g.translate(141.75,0);
 g.fillStyle='#65652f';g.fillRect(-76,1,152,40);
 shape('#2f2b14',[-74,1],[74,1],[52,22],[3,54],[-3,54],[-52,22]);
 // The skin runs out under the collar, and round the whole neck: a strip of painted shirt there
 // reads as a second collar.
 g.fillStyle=neckTone;g.fillRect(76,1,341,10);g.fillRect(-141.75,1,66,10);
 const chest=chestSkin(cleanNeck(g));
 g.save();g.beginPath();for(const [x,y] of [[-76,1],[76,1],[76,11],[60,16],[49,22],[0,50],[-49,22],[-60,16],[-76,11]])g.lineTo(x,y);g.closePath();g.clip();
 g.drawImage(chest,-76,0);g.restore();
 // Undershirt across the bottom of the opening.
 if(vest){shape('#c9bb93',[-37,28],[0,33],[37,28],[0,50]);shape('#8b7d59',[-37,28],[0,33],[37,28],[34,30],[0,35.5],[-34,30]);}
 // Button band below it.
 g.fillStyle='#2f2b14';g.fillRect(-6,50,1.4,24);g.fillStyle='#8a8443';g.fillRect(-4.6,50,1.2,24);
 g.restore()
}
const roleSkins=new Map();
function fitRole(u,role){
 const key=(kids?'kids ':'')+role;
 if(!roleSkins.has(key))roleSkins.set(key,{maps:new WeakMap(),cuts:new WeakMap()});
 const helmetLift={gunner:.009,medic:.013}[role];
 if(helmetLift)indexHelmet(u);
 if(role==='medic')medicGlasses(u);
 const {maps,cuts}=roleSkins.get(key),[width,length,bridge]=faceCuts[role];
 u.model.traverse(m=>{
  if(!m.isSkinnedMesh)return;
  const src=m.geometry,atlas=m.material.map;
  if(atlas?.image){
   if(!maps.has(atlas))maps.set(atlas,rolePaint(atlas,u.enemy,role));
   m.material.map=maps.get(atlas)
  }
  if(!cuts.has(src)){
   const g=src.clone(),head=m.skeleton.bones.indexOf(u.bones.head),old=oldHeads.has(role);
   if(m.name==='Infantry_1'){if(role!=='medic'||kids){slimPalm(g,u,m);hookFinger(g,u,m)}if(old)graftHead(g)}
   const {position:p,uv,skinIndex:s}=g.attributes;
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=uv.getX(i)*1024,b=uv.getY(i)*1024;
    if(a>335&&a<640&&b>334&&b<444){
     // The lower leaf sits farther out at each of its three rows.
     const row=Math.round((b-337)/52);
     if(Math.abs(x)>[.197,.24,.272][row])uv.setXY(i,(a-333+leafStrip[0])/1024,(b-333+leafStrip[1])/1024);
     continue
    }
    if(old){
     if(s.getX(i)===head&&a<640&&b>452&&y>1.5){
      const jaw=clamp((1.66-y)/.085,0,1),nose=Math.max(0,1-Math.abs(y-1.645)/.025)*clamp((z-.1)/.03,0,1);
      p.setXYZ(i,x*(1+width*jaw),y-length*jaw,z+bridge*nose)
     }
     continue
    }
    if(role==='gunner'){
     if(y>1.5&&(s.getX(i)===head||y<1.625&&z<.08&&Math.abs(x)<.1)){
      // A broad, heavy head: wide cheeks and jaw, thick neck and a flat nose.
      const shell=y>1.69?1.05:1.09,jaw=Math.max(0,1-Math.abs(y-1.578)/.04)*clamp((z+.05)/.05,0,1);
      const nose=Math.max(0,1-Math.abs(y-1.642)/.022)*clamp((z-.105)/.02,0,1);
      p.setXYZ(i,x*(shell+.04*jaw+.18*nose),y,z*1.03-.003*nose)
     }
     continue
    }
    if(s.getX(i)===head&&y<1.665&&y>1.5){
     const jaw=clamp((1.655-y)/.08,0,1),nose=Math.max(0,1-Math.abs(y-1.64)/.025)*clamp((z-.1)/.03,0,1);
     p.setXYZ(i,x*(1+width*.8*jaw),y-length*jaw*clamp((z+.02)/.08,0,1),z+bridge*nose)
    }
   }
   if(helmetLift)helmetVertices.get(src)?.forEach((on,i)=>{if(on)p.setY(i,(role==='medic'?1.66+(p.getY(i)-1.66)*.82:p.getY(i))+helmetLift)});
   g.computeVertexNormals();joinNeck(g);
   // The medic's holster takes the place of the right hip pouch.
   if(role==='medic'&&!kids)g.setIndex(garments(g).parts.filter(q=>!(q.hi[0]<-.12&&q.lo[1]>.88&&q.hi[1]<1.11&&q.v>.73)).flatMap(q=>q.ids));
   cuts.set(src,g)
  }
  m.geometry=cuts.get(src)
 })
}
// Keep the soldier's original face UVs and animated hand sockets.
function scoutKit(u){
 removeHelmet(u);
 const hat=new T.Group(),khaki=0x997945,web=0x514f31,steel=0x252828;
 u.bones.head.add(hat);
 const curve=g=>{
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i);
   p.setXYZ(i,x,p.getY(i)+.66*x*x+.06*z,z*1.09)
  }
  g.computeVertexNormals();return g
 };
 // Sun-faded cloth, a bound edge and one row of stitching round the brim.
 const cloth=scoutKit.cloth??=fieldHelmetCloth('#a5834c',['#8d7040','#b5935a','#7e6a3c','#a88a54']);
 const brim=prop(0,0,.146,1,1,1,khaki,curve(new T.CylinderGeometry(.166,.169,.011,22)),hat);brim.material=cloth;
 prop(0,0,.146,1,1,1,0x5f4a27,curve(new T.CylinderGeometry(.1705,.1705,.0065,22)),hat);
 const thread=new T.RingGeometry(.1485,.1515,22);thread.rotateX(-Math.PI/2).translate(0,.0066,0);prop(0,0,.146,1,1,1,0x6d552c,curve(thread),hat);
 // A soft crown with a dished top, pinched at the front.
 const top=new T.CylinderGeometry(.44,.51,1,20,4),q=top.attributes.position;
 for(let i=0;i<q.count;i++){
  const x=q.getX(i),y=q.getY(i),z=q.getZ(i),r=Math.hypot(x,z),k=Math.max(0,y+.1)/.6;
  const pinch=k*Math.max(0,z/.5)**2*(1-Math.min(1,Math.abs(x)/.24));
  q.setXYZ(i,x*(1+.05*Math.sin(Math.PI*(y+.5))),y-(y>.49?.2*(1-Math.min(1,r/.42))+.05*Math.cos(3*Math.atan2(x,z)):0),z-.13*pinch)
 }
 top.computeVertexNormals();
 const crown=prop(0,0,.186,.226,.261,.095,khaki,top,hat);crown.material=cloth;
 prop(0,0,.164,.233,.269,.031,web,pole,hat);
 for(let i=0;i<14;i++){
  const a=i*Math.PI/7;
  prop(.114*Math.sin(a),.132*Math.cos(a),.165,.021,.012,.034,i%3?0xb09760:web,box,hat).rotation.y=a;
  prop(.120*Math.sin(a),.1385*Math.cos(a),.165,.004,.003,.026,i%3?0x7d6739:0x2f2e1c,box,hat).rotation.y=a
 }
 // Two brass eyelets each side.
 for(const s of [-1,1])for(const z of [-.017,.017]){
  prop(s*.1105,z,.199,.006,.0155,.0155,0xc39a4f,ball,hat);prop(s*.1125,z,.199,.005,.008,.008,0x1d1b14,ball,hat)
 }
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
 // A barred feather and a shorter one behind it, tucked into the hat band.
 const plume=sculpt(61);
 for(const [z0,tall,back,wide,out,bars] of [[.022,.135,.115,.0185,.000,[0xa98a55,0x4a3520]],[-.004,.082,.098,.0145,.006,[0x77733c,0x3f3f25]]]){
  const at=t=>new T.Vector3(.1165+out+.020*t+.010*t*t,.156+tall*t-.022*t*t,z0-back*t*(.55+.45*t));
  const rows=[];
  for(let i=0;i<=22;i++){
   const t=i/22,p=at(t),d=at(t+.01).sub(at(t-.01)).normalize(),side=new T.Vector3(1,0,0).cross(d).normalize();
   // Barbs step back from the quill at two splits, and the tip rounds off.
   const w=wide*Math.sin(Math.PI*Math.min(1,.10+.86*t**.85))**.62*(i%7===4?.72:1);
   rows.push([p.clone().addScaledVector(side,-w).add(new T.Vector3(-.004,-.003,0)),p,p.clone().addScaledVector(side,w*.72).add(new T.Vector3(-.003,-.002,0))])
  }
  for(let i=0;i<22;i++){
   const color=i>18?0xe2d1a0:bars[(i>>1)%2],a=rows[i],b=rows[i+1];
   for(let j=0;j<2;j++){plume.quad(a[j],a[j+1],b[j+1],b[j],color);plume.quad(a[j],b[j],b[j+1],a[j+1],color)}
   const q=new T.Vector3(.0012,0,.0011),n=new T.Vector3(.0012,0,-.0011);
   if(i<20)plume.quad(a[1].clone().add(n),a[1].clone().add(q),b[1].clone().add(q),b[1].clone().add(n),0xe9d8ab)
  }
 }
 plume.mesh(hat);
 prop(.119,.012,.164,.010,.030,.018,0x6b4a26,box,hat);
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
 block(.066,-.032,.014,.082,.007,steel);block(.107,-.006,.014,.007,.055,steel);
 block(.057,.004,.009,.008,.034,0x8a8a80).rotation.x=.25;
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
 if(!u.body)u.model.traverse(m=>{if(m.isSkinnedMesh)m.material.map=uncoveredHead(m.material.map)});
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
  const live=units.filter(alive),onStrip=u=>u.p.z>=minZ&&u.p.z<=maxZ&&Math.abs(u.p.x)<width+(u.tank?tkSide(1.2):0);
  const parked=live.filter(u=>!onStrip(u)).map(u=>({p:u.p,tank:u.tank}));
  for(const u of live.filter(onStrip).sort((a,b)=>Number(b.tank)-Number(a.tank))){
   const r=u.tank?tk(1.18):.3,side=Math.sign(u.p.x)||1;
   const spots=[];
   for(let x=width+(u.tank?tkSide(1.6):.3);x<=width+6.2;x+=1.25)for(let z=minZ;z<=maxZ;z++){
    const p=V(side*x,z);
    if(!hit(p.x,p.z,r)&&parked.every(v=>D(v.p,p)>r+(v.tank?tkSide(1.4):.55)))spots.push(p)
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
