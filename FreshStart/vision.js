'use strict';
const groundRange=u=>u.role==='butler'?1.26:u.tank?u.kind?.range||16:u.role==='bazooka'?15:u.role==='scout'?(u.watch&&u.prone?19.5:15):u.role==='engineer'?10:machineGun(u)?13.4:sidearm(u)?7:10.7;
// Everyone sees half again as far and shoots 40% farther than the figures above.
// The drills are laid out for the plain figures, and a cheat brings those back.
const farSight=()=>practice||oldReach?1:1.5,farFire=()=>practice||oldReach?1:1.4;
// A tower sees and shoots farther. Both are measured along the ground.
// Driven by hand, a gun reaches as far as the player can aim, and the sight goes with it.
// By hand anything reaches as far as he can see, except a flamethrower.
function unitRange(u){return u.byHand&&u.kind?.gun!=='flame'?300:groundRange(u)*(u.role==='butler'?1:farFire())*(aloft(u)?towerRange:1)}
function visionRange(u){return (u.role==='toy'?12:u.role==='scout'||u.role==='radio'?26:u.byHand?50:u.tank?22.5:17.5)*farSight()*(aloft(u)?towerSight:1)*(operation?.sight||1)}
// Smoke stands as a row of round puffs. Nobody sees or aims through one from either side, though
// two people within arm's reach still see each other. Bullets, blasts and throws pass through.
const screens=[],smokeReach=2;
function smoked(a,b){
 if(!screens.length||D(a,b)<smokeReach)return false;
 const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz;
 return screens.some(s=>{
  if(!s.on)return false;
  const k=clamp(((s.x-a.x)*dx+(s.z-a.z)*dz)/len,0,1);
  return Math.hypot(a.x+dx*k-s.x,a.z+dz*k-s.z)<s.r
 })
}
const sightline=(a,b,r)=>clear(a,b,r,true)&&!smoked(a,b);
// How far a ray along the unit direction x, z gets before it meets smoke, for the drawn outlines.
function smokeEdge(a,x,z,r){
 for(const s of screens){
  if(!s.on)continue;
  const cx=s.x-a.x,cz=s.z-a.z,along=cx*x+cz*z,half=s.r*s.r-cx*cx-cz*cz+along*along;
  if(half>0&&along+Math.sqrt(half)>0)r=Math.min(r,Math.max(smokeReach,along-Math.sqrt(half)))
 }
 return r
}
// The outlines redraw when sceneryVersion moves, so smoke arriving or clearing counts as scenery.
function screenTick(){
 for(let i=screens.length-1;i>=0;i--){
  const s=screens[i];
  if(clock>=s.until){screens.splice(i,1);sceneryVersion++}
  else if(!s.on&&clock>=s.from){s.on=true;sceneryVersion++}
 }
}
function canSee(u,p,v){return D(u.p,p)<visionRange(u)&&sightline(sight(u),p,.01)&&(!v||clearArmor(u,v))}
// Someone climbing in or out is on nobody's list for a moment, so the vehicle looks out for him.
const lookouts=()=>[...operation?.lookouts||[],...(conceptTanks?.climbing()||[]).filter(u=>!u.enemy)];
function inTeamSight(friends,p,v){return clearFog||friends.some(u=>canSee(u,p,v))||lookouts().some(u=>canSee(u,p,v))||toyTrain.out&&canSee(toyTrain,p,v)}
// Whether any fair part of somebody shows: the middle, or `half` to either side of it.
// For drawing only. Aiming needs the middle, so cover protects both sides as before.
function partSeen(friends,p,half,v,tall=1.25){
 return [...friends,...lookouts(),...toyTrain.out?[toyTrain]:[]].some(u=>{
  const a=sight(u),d=D(u.p,p);if(d>=visionRange(u))return false;
  const x=(p.z-a.z)/(d||1)*half,z=(a.x-p.x)/(d||1)*half;
  return [0,1,-1].some(k=>{
   const q=p.clone();q.x+=x*k;q.z+=z*k;
   if(!clear(a,q,.01,tall)||smoked(a,q))return false;
   const up=o=>o.tank?tk(1.42):1.22;
   return !v||!armorHit(a.clone().addScaledVector(Y,up(u)),q.addScaledVector(Y,up(v)),u,v)
  })
 })
}
// An enemy shows once any fair part of him does. His edges are looked at eight times a second.
// Standing up, his head clears anything up to 1.65, such as a car. The beasts of Night Training keep their glimpses.
function shows(friends,u){
 if(inTeamSight(friends,sight(u),u))return true;
 if(u.beast)return false;
 if(!(clock<u.edgeAt)||u.edgeAt>clock+.2){
  u.edgeAt=clock+.1+.01*(u.root.id%5);
  u.edged=partSeen(friends,sight(u),u.tank?tkSide(1.1):.32,u,!u.tank&&(u.prone||u.kneel>.3)?1.25:1.65)
 }
 return u.edged
}
// Every lit material dims with the sight map by default, so nothing spawned later
// (rubble, torn sacks, cloned wreckage) can glow in the dark. A surface that lights
// itself opts out with userData.selfLitInSight.
const daylight=new THREE.DataTexture(new Uint8Array([255,255,255]),1,1,THREE.RGBFormat),sightMap={value:daylight},sightSpan={value:80};
daylight.needsUpdate=true;
const openShadows=THREE.ShaderChunk?.lights_fragment_begin.replace(/\? (getShadow\( directionalShadowMap.*?\)) : 1\.0;/,'? mix( 1.0, $1, seen ) : 1.0;');
function addSight(shader){
 shader.uniforms.sightMap=sightMap;shader.uniforms.sightSpan=sightSpan;
 shader.vertexShader='varying vec2 mapSight;uniform float sightSpan;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 sightPoint = vec4(transformed,1.);
      #ifdef USE_INSTANCING
       sightPoint = instanceMatrix * sightPoint;
      #endif
      mapSight = (modelMatrix*sightPoint).xz / sightSpan + .5;`);
 // Ground out of sight carries no shadows, so none can pop in there as the view moves.
 shader.fragmentShader='uniform sampler2D sightMap; varying vec2 mapSight;\n'+shader.fragmentShader.replace('#include <lights_fragment_begin>','float seen = texture2D(sightMap,mapSight).r;\n'+openShadows).replace('#include <tonemapping_fragment>',`
      vec3 shade = vec3(.17,.25,.36)*mix(gl_FragColor.rgb,vec3(dot(gl_FragColor.rgb,vec3(.3,.5,.2))),.43);
      gl_FragColor.rgb = mix(shade,gl_FragColor.rgb,seen);
      #include <tonemapping_fragment>`)
}
// Without shine a surface needs far less work per pixel. Most of the game is matte already.
const dullPars=THREE.ShaderChunk?.lights_physical_pars_fragment.replace(/reflectedLight\.directSpecular \+= \( 1\.0 - clearcoatDHR \) \* irradiance \* BRDF_Specular_GGX\([^;]*;/,'');
function dullLight(shader){shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_pars_fragment>',dullPars)}
// A material's own shader edits still run first.
Object.defineProperty(THREE.MeshStandardMaterial.prototype,'onBeforeCompile',{configurable:true,
 get(){return this.sightHook??=(shader,renderer)=>{this.ownShader?.call(this,shader,renderer);if(!graphics.lighting)dullLight(shader);if(!this.userData.selfLitInSight)addSight(shader)}},
 set(edit){this.ownShader=edit}
});
THREE.MeshStandardMaterial.prototype.customProgramCacheKey=function(){return (this.ownShader||'')+(this.userData.selfLitInSight?'':'-fog')+(graphics.lighting?'':'-dull')};
const fogObject=root=>root.traverse(m=>{
 if(m.userData.selfLitInSight&&m.material?.isMeshStandardMaterial&&!m.material.userData.selfLitInSight){m.material=m.material.clone();m.material.userData.selfLitInSight=true}
});
// The fog redraw samples the Ambush cliff over 100,000 times, and heightAt is slow there.
// It reads this table of heights instead. Combat sight still uses the exact ground.
function cliffTable(){
 const s=.25,x0=-ridge.width-2,z0=ridge.crest,nx=Math.ceil(-2*x0/s)+1,nz=Math.ceil((ridge.foot-z0)/s)+1,h=new Float32Array(nx*nz);
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)h[j*nx+i]=heightAt(x0+i*s,z0+j*s);
 return (x,z)=>z>=ridge.foot?0:z<=z0?ridge.rise:h[Math.min(nz-1,Math.round((z-z0)/s))*nx+clamp(Math.round((x-x0)/s),0,nx-1)]
}
let cliff=null;
function installVision(){
 if(ambush)cliff=cliffTable();
 const mask=document.createElement('canvas'),size=harbor||ambush||creek||operation?512:256,span=harbor?232:ambush?272:creek?160:operation?fieldSouth*2+20:80;
 mask.width=mask.height=size;
 const c=mask.getContext('2d'),texture=new T.CanvasTexture(mask);
 texture.flipY=false;texture.minFilter=T.LinearFilter;texture.generateMipmaps=false;
 sightMap.value=texture;sightSpan.value=span;fogObject(scene);
 let next=-1,signature='',job=null;
 const outlines=new WeakMap();
 // What one soldier can see, as a closed outline. Kept until they or the scenery move.
 function outline(u){
  const a=sight(u),radius=visionRange(u),key=[sceneryVersion,Math.round(a.x*5),Math.round(a.z*5),radius].join(),old=outlines.get(u);
  if(old?.key===key)return;
  const points=new Float32Array(288),up=storeyOf(a),top=up?1.25:1.25+lift(a),nearby=[];
  for(const b of up?up.solids:blocks){
   const x=b.x-a.x,z=b.z-a.z;
   if(Math.abs(x)<radius+b.w/2&&Math.abs(z)<radius+b.d/2&&b.h>top&&!b.wire&&!b.open&&!b.destroyed)nearby.push({x,z,w:b.w*.5+.01,d:b.d*.5+.01})
  }
  // Nothing on the cliff stands taller than someone already on the plateau.
  const climbs=ambush&&a.y+1.36<ridge.rise+.5&&Math.abs(a.z+44)<radius+8;
  for(let i=0;i<144;i++){
   const x=Math.cos(i*Math.PI/72)||1e-9,z=Math.sin(i*Math.PI/72)||1e-9,ax=Math.abs(x),az=Math.abs(z);
   let r=radius;
   for(const b of nearby){
    const tx=b.x/x,tz=b.z/z,hx=b.w/ax,hz=b.d/az,enter=Math.max(tx-hx,tz-hz);
    if(enter>0&&enter<r&&enter<=Math.min(tx+hx,tz+hz))r=enter+.1
   }
   r=smokeEdge(a,x,z,r);
   if(climbs)for(let d=.4;d<r;d+=.4)if(cliff(a.x+x*d,a.z+z*d)>a.y+1.36){r=d;break}
   points[2*i]=a.x+x*r;points[2*i+1]=a.z+z*r
  }
  outlines.set(u,{key,points})
 }
 return ()=>{
  if(clearFog||insert||operation?.cinematic){
   if(signature!=='clear'){
    c.fillStyle='white';c.fillRect(0,0,size,size);texture.needsUpdate=true;
    signature='clear';next=-1
   }
   job=null;return
  }
  if(!job){
   if(clock<next)return;
   next=clock+.12;
   const observers=toyTrain.out?[...team(),toyTrain]:team().concat(lookouts());
   const key=sceneryVersion+':'+observers.map(u=>[Math.round(sight(u).x*5),Math.round(sight(u).z*5),visionRange(u)].join(',')).join('|');
   if(key===signature)return;
   job={observers,at:0,whole:!signature||signature==='clear'};signature=key
  }
  // A few soldiers a frame, so a big squad on the move never holds up one frame.
  const stop=performance.now()+1.5;
  while(job.at<job.observers.length){
   outline(job.observers[job.at++]);
   if(!job.whole&&performance.now()>=stop)return
  }
  c.fillStyle='black';c.fillRect(0,0,size,size);
  c.save();c.translate(size/2,size/2);c.scale(size/span,size/span);
  c.fillStyle='white';c.shadowColor='white';c.shadowBlur=size/span*1.45;
  for(const u of job.observers){
   const p=outlines.get(u).points;
   c.beginPath();for(let i=0;i<288;i+=2)c.lineTo(p[i],p[i+1]);
   c.closePath();c.fill()
  }
  c.restore();texture.needsUpdate=true;job=null
 }
}

// Debug outlines use world-space samples so camera motion and facing
// changes don't invalidate them. Contact lines still use combat sight.
const contacts=new WeakMap(),visionSamples=new WeakMap(),visionRays=Array.from({length:96},(_,i)=>{
 const a=i*Math.PI/48,x=Math.sin(a)||1e-10,z=Math.cos(a)||1e-10;
 return {x,z,ix:1/x,iz:1/z}
});
let visionCursor=0;
const visionProjection=new THREE.Matrix4();
function sampleVision(u,state,tanks){
 const a=sight(u),radius=visionRange(u);
 if(!state.job){
  // Only include armor that can actually occlude this observer's rays.
  let armor='';
  for(const t of tanks)if(t!==u&&t.station===u.station&&D(a,t.p)<radius+2.5)
   armor+=t.root.id+':'+[t.p.x,t.p.z,t.root.rotation.y,t.turret.rotation.y,t.turret.position.y].map(v=>Math.round(v*12)).join(',')+';';
  if(state.version===sceneryVersion&&state.armor===armor&&state.origin.distanceToSquared(a)<.0225)return true;
  const nearby=[];
  for(const b of blocks){
   if(b.destroyed||b.h<=1.25+lift(a)||b.wire)continue;
   const x=b.x-a.x,z=b.z-a.z,w=b.w*.5+.01,d=b.d*.5+.01;
   if(Math.abs(x)<=radius+w&&Math.abs(z)<=radius+d)nearby.push({x,z,w,d})
  }
  state.job={a:a.clone(),center:u.p.clone(),nearby,armor,version:sceneryVersion,index:0}
 }
 const job=state.job,o=job.a,ox=o.x-job.center.x,oz=o.z-job.center.z;
 const eye=o.clone().addScaledVector(Y,u.tank?tk(1.42):1.22+u.model.position.y+.35*(u.kneel||0));
 const end=job.index+12;
 for(;job.index<end;job.index++){
  const {x,z,ix,iz}=visionRays[job.index],p=state.back[job.index];
  const dot=ox*x+oz*z;
  let r=Math.sqrt(radius*radius-ox*ox-oz*oz+dot*dot)-dot;
  // Intersect tall walls analytically instead of repeatedly walking
  // the whole ray through the collision grid during a binary search.
  for(const b of job.nearby){
   const tx=b.x*ix,tz=b.z*iz,hx=b.w*Math.abs(ix),hz=b.d*Math.abs(iz);
   const enter=Math.max(tx-hx,tz-hz);
   if(enter<r&&Math.min(tx+hx,tz+hz)>=Math.max(0,enter))r=Math.max(0,enter)
  }
  r=smokeEdge(o,x,z,r);
  p.set(o.x+x*r,0,o.z+z*r);
  if(ambush&&Math.min(o.z,p.z)<ridge.foot&&Math.max(o.z,p.z)>ridge.crest&&!mountainSight(o,p,cliff)){
   let lo=0,hi=r;
   for(let k=0;k<7;k++){
    const mid=(lo+hi)*.5;
    p.set(o.x+x*mid,0,o.z+z*mid);
    if(mountainSight(o,p,cliff))lo=mid;else hi=mid
   }
   p.set(o.x+x*lo,0,o.z+z*lo)
  }
  p.y=heightAt(p.x,p.z);
  if(job.armor){
   const hit=armorHit(eye,p.clone().addScaledVector(Y,1.22),u);
   if(hit)p.set(hit.point.x,heightAt(hit.point.x,hit.point.z),hit.point.z)
  }
 }
 if(end<visionRays.length)return false;
 state.origin=o;state.armor=job.armor;state.version=job.version;
 const old=state.points;state.points=state.back;state.back=old;state.job=null;
 return true
}
function drawEnemyVision(){
 const selected=chosen(),visible=[],tanks=[];
 for(const u of units){
  if(u.tank&&!u.lost)tanks.push(u);
  if(!u.enemy||!alive(u)||!u.root.visible||u.dummy||u.rangeBlue)continue;
  if(practice&&activeDrill&&u.station!==activeDrill)continue;
  const [x,y]=at(sight(u)),margin=(visionRange(u)+5)*height/zoom;
  if(x< -margin||x>width+margin||y< -margin||y>height+margin)continue;
  visible.push(u)
 }
 if(!visible.length)return;
 const group=selected.map(v=>v.root.id).join();
 // Never expire every enemy at once. Finish a small batch, then yield
 // to the next frame if the overlay has used its CPU budget.
 const deadline=performance.now()+1.5;
 for(let n=0;n<visible.length;){
  visionCursor%=visible.length;
  const u=visible[visionCursor];
  let state=visionSamples.get(u);
  if(!state){
   state={points:visionRays.map(()=>V(0,0)),back:visionRays.map(()=>V(0,0))};
   visionSamples.set(u,state)
  }
  if(sampleVision(u,state,tanks)){visionCursor++;n++}
  if(performance.now()>=deadline)break
 }
 const m=visionProjection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).elements;
 ctx.save();ctx.lineJoin='round';
 for(const u of visible){
  const a=sight(u),[x,y]=at(a),state=visionSamples.get(u);
  if(state?.origin){
   ctx.beginPath();
   for(const p of state.points)ctx.lineTo(
    (1+m[0]*p.x+m[4]*p.y+m[8]*p.z+m[12])*width*.5,
    (1-m[1]*p.x-m[5]*p.y-m[9]*p.z-m[13])*height*.5);
   ctx.closePath();ctx.fillStyle='rgba(255,110,40,.052)';ctx.fill();
   ctx.strokeStyle='#ffac4be0';ctx.lineWidth=1.6;ctx.stroke()
  }
  ctx.setLineDash([5,5]);ctx.strokeStyle='#ff793d';
  // Who sees whom is checked ten times a second. The lines still follow every frame.
  let look=contacts.get(u);
  if(look?.group!==group||clock>=look.until||clock<look.until-.1)contacts.set(u,look={group,until:clock+.1,seen:selected.filter(v=>v.station===u.station&&canSee(u,sight(v),v))});
  for(const v of look.seen){
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(...at(sight(v)));ctx.stroke()
  }
  ctx.setLineDash([]);
  const yaw=u.root.rotation.y+(u.tank?u.turret.rotation.y:.59);
  const length=u.tank?tk(3.1):1.45;
  ctx.beginPath();
  for(const k of [-1,0,1]){
   const d=length*(k?.71:1),angle=yaw+k*.26;
   ctx.lineTo(...at(V(a.x+d*Math.sin(angle),a.z+d*Math.cos(angle),a.y+.04)))
  }
  ctx.lineWidth=4;ctx.strokeStyle='#351f12';ctx.stroke();
  ctx.lineWidth=2;ctx.strokeStyle='#ffe187';ctx.stroke()
 }
 ctx.restore()
}

 // Use the main depth buffer. Soldiers and tanks draw after the scenery and mark their
 // visible pixels as they do, so the far arm doesn't tint the chest. Then blend each
 // obscured pixel at most once.
function unitSilhouettes(){
 // Ground and droplets can cover the soles but never count as cover. Draw
 // them after opaque scenery so only depth-tested, visible pixels get marked.
 for(const m of scene.children)if(m===ground||m.userData.terrain){
  m.renderOrder=1;
  Object.assign(m.material,{stencilWrite:true,stencilRef:1,stencilZPass:THREE.ReplaceStencilOp})
 }
 const layer=new THREE.Scene(),cache=new WeakMap();
 layer.autoUpdate=false;
 const styles=[false,true,false].map(skinning=>{
  const base={skinning,side:THREE.DoubleSide,depthWrite:false,stencilWrite:true};
  return [0xff6752,0x54b6ff].map(color=>new THREE.MeshBasicMaterial({...base,
   color:new THREE.Color(color).convertSRGBToLinear(),transparent:true,opacity:.66,
   depthFunc:THREE.GreaterDepth,stencilFunc:THREE.EqualStencilFunc,stencilZPass:THREE.IncrementStencilOp}))
 });
 // Scenery shares some of this paint, so the mark is on only while the unit's own part draws.
 const unmark=(r,s,c,g,mat)=>{mat.stencilWrite=false};
 function include(m,u,riding){
  if(m.onAfterRender!==unmark){
   m.renderOrder=.5;m.onAfterRender=unmark;
   m.onBeforeRender=(r,s,c,g,mat)=>{if(alive(u)){mat.stencilWrite=true;mat.stencilRef=1;mat.stencilZPass=THREE.ReplaceStencilOp}}
  }
  // Trees hide a beast for real, and nobody shows through the hands that hold them.
  if(u.beast||u.beheld||riding)return;
  // Tread links and small attachments occlude the hull, but never
  // generate a second silhouette of their own.
  if(m.isInstancedMesh||!m.castShadow||!m.material.isMeshStandardMaterial)return;
  let copy=cache.get(m);
  if(!copy){
   const mat=styles[m.isSkinnedMesh?1:0][+!!u.enemy];
   copy=m.isSkinnedMesh?new THREE.SkinnedMesh(m.geometry,mat):new THREE.Mesh(m.geometry,mat);
   if(m.isSkinnedMesh){
    copy.skeleton=m.skeleton;copy.bindMatrix=m.bindMatrix;copy.bindMatrixInverse=m.bindMatrixInverse
   }
   copy.matrixWorld=m.matrixWorld;copy.frustumCulled=false;
   cache.set(m,copy)
  }
  copy.geometry=m.geometry;layer.add(copy);
  // The bones were just worked out and sent for the body itself.
  if(copy.skeleton)copy.skeleton.frame=renderer.info.render.frame
 }
 // One of each outline, so the first soldier behind cover loads nothing.
 const samples=()=>{
  const body=units.find(u=>!u.tank&&!u.dummy)?.model.getObjectByProperty('isSkinnedMesh',true),out=[new THREE.Mesh(box,styles[0][0]),new THREE.InstancedMesh(box,styles[2][0],1)];
  if(body){const m=new THREE.SkinnedMesh(body.geometry,styles[1][0]);m.bind(body.skeleton,body.bindMatrix);out.push(m)}
  return out
 };
 return Object.assign(()=>{
  if(operation?.noOutline)return;
  for(const u of units){
   if(!alive(u)||!u.root.visible||u.dummy||!u.model.visible||operation?.unseen?.(u))continue;
   const [x,y]=at(u.p,1),margin=(u.tank?6:1.6)*height/zoom;
   if(x< -margin||y< -margin||x>width+margin||y>height+margin)continue;
   const solid=m=>{if(m.isMesh&&!batched.has(m)&&m.material.depthWrite&&!m.material.transparent)include(m,u)};
   u.root.traverseVisible(solid);
   // Whoever rides in a vehicle hides its outline, and gets none of his own.
   for(const {e} of u.crew||[])e.root.traverseVisible(m=>{if(m.isMesh&&!batched.has(m))include(m,e,true)});
   // A radio in the hand belongs to the soldier, not to the cover in front.
   if(u.callTime)u.handset.radio.traverseVisible(solid)
  }
  // Gear under three pixels across adds nothing to the outline of the soldier who wears it.
  const least=1.5*zoom/height;
  for(const b of batches.values()){
   if(!b.live||b.set||!b.casts||!b.mesh.count||b.widest<least)continue;
   if(!b.outline)b.outline=batchMesh(b,styles[b.skinned?1:2][+b.enemy],0);
   b.outline.geometry=b.mesh.geometry;b.outline.instanceMatrix=b.mesh.instanceMatrix;b.outline.count=b.mesh.count;layer.add(b.outline)
  }
  if(!layer.children.length)return;
  renderer.autoClear=false;
  renderer.render(layer,cam);
  renderer.autoClear=true;layer.clear()
 },{samples,styles})
}
