// Graphics quality, shared by the menu and the missions. The slider picks a preset
// and each control can then be changed on its own. High is the game's standard look
// and the default on a computer.
// Code can pick a level too: quality=0 to 4 in a mission address, or setQuality(0).
// A phone draws several real pixels for each layout pixel, so 100% is already light there
// and lower would blur. It also starts on Ultra Low until the player picks something.
const onPhone=!!globalThis.matchMedia?.('(pointer: coarse)').matches,phoneResolution=[100,100,150,200,200];
// Pictures painted in a mission stay in ordinary memory on phones. By default Android keeps
// every one of them in graphics memory as well, over 100 MB on each map.
const painted=[];
if(onPhone&&globalThis.document?.getElementById?.('world')){
 const paint=HTMLCanvasElement.prototype.getContext;
 HTMLCanvasElement.prototype.getContext=function(kind,options){
  if(kind!=='2d'||this.id)return paint.call(this,kind,options);
  if(!this.painted){this.painted=true;painted.push(new WeakRef(this))}
  return paint.call(this,kind,{...options,willReadFrequently:true})
 }
}
const qualityNames=['Ultra Low','Low','Medium','High','Ultra'],standardQuality=onPhone?0:3;
// Per control: its label, its choices, and the choice each level makes.
const qualityControls={
 resolution:['Render resolution',{50:'50%',65:'65%',80:'80%',100:'100%',150:'150%',200:'200%'},[50,65,80,100,150]],
 shadowDetail:['Shadows',{0:'Off',1:'Basic',2:'Standard',3:'Fine'},[0,0,1,2,3]],
 smoothing:['Edge smoothing *',{0:'Off',1:'On'},[0,0,1,1,1]],
 textures:['Ground and textures *',{0:'Low',1:'Standard',2:'Sharp'},[0,0,1,1,2]],
 smoke:['Smoke and debris',{0:'Less',1:'Standard',2:'More'},[0,0,1,1,2]],
 grass:['Grass and scrub',{0:'Off',1:'On'},[0,1,1,1,1]],
 lighting:['Surface shine',{0:'Off',1:'On'},[0,1,1,1,1]],
 glass:['See-through windows',{0:'Off',1:'On'},[0,0,1,1,1]],
 smallProps:['Tiny props when zoomed out',{0:'Hide',1:'Hide the smallest',2:'Show all'},[0,0,1,2,2]],
 frameCap:['Frame rate limit',{30:'30 FPS',60:'60 FPS',0:'None'}]
};
// The frame rate limit is about battery and heat, so no level changes it.
const qualityPreset=level=>Object.fromEntries(Object.entries(qualityControls).filter(([,c])=>c[2]).map(([k,c])=>[k,k==='resolution'&&onPhone?phoneResolution[level]:c[2][level]]));
// `get` returns a saved or requested value by name, or nothing.
function readQuality(get){
 const asked=get('quality'),level=asked!=null&&qualityNames[asked]?+asked:standardQuality,out={...qualityPreset(level),frameCap:0};
 for(const k in out){const v=get(k);if(v!=null&&v!==''&&Object.hasOwn(qualityControls[k][1],v))out[k]=+v}
 // Shadows used to be a plain switch.
 if(get('shadowDetail')==null&&String(get('shadows'))==='false')out.shadowDetail=0;
 return out
}
const qualityLevel=values=>qualityNames.findIndex((_,i)=>Object.entries(qualityPreset(i)).every(([k,v])=>values[k]===v));
function qualityPanel(open=false){
 return `<label>Graphics quality <output id="gfxRead"></output><input id="gfxLevel" type="range" min="0" max="4" step="1" aria-label="Graphics quality"></label>
 <details id="gfxMore"${open?' open':''}><summary>Graphics options</summary>`+Object.entries(qualityControls).map(([k,[label,choices]])=>
  `<label>${label}<select id="gfx-${k}">`+Object.entries(choices).sort((a,b)=>k==='frameCap'?(+a[0]||999)-(+b[0]||999):a[0]-b[0]).map(([v,text])=>`<option value="${v}">${text}</option>`).join('')+'</select></label>').join('')+
 '<p><small>* Finishes changing when the next map loads.</small></p></details>'
}
function wireQuality(values,changed){
 const el=id=>document.getElementById(id),slider=el('gfxLevel');if(!slider)return;
 const show=()=>{
  const level=qualityLevel(values);
  el('gfxRead').value=qualityNames[level]||'Custom';if(level>=0)slider.value=level;
  for(const k in qualityControls)el('gfx-'+k).value=values[k]
 };
 const pick=()=>{if(qualityLevel(values)===+slider.value)return;Object.assign(values,qualityPreset(+slider.value));show();changed()};
 // A click also counts where the handle already is, to leave Custom.
 slider.oninput=slider.onclick=pick;
 for(const k in qualityControls)el('gfx-'+k).onchange=e=>{values[k]=+e.target.value;show();changed()};
 slider.value=standardQuality;show()
}

// Everything below runs inside a mission.
// Send a soldier's bones to the graphics card only when they moved. The dead lie still, and the
// outlines draw everyone a second time in the same pose.
if(globalThis.THREE){
 const bones=THREE.Skeleton.prototype,update=bones.update;
 bones.update=function(){
  const now=this.boneMatrices,picture=this.boneTexture,version=picture?.version;update.call(this);
  if(!picture)return;
  let old=this.sent;const n=now.length;
  if(old?.picture!==picture){old=this.sent=new Float32Array(n).fill(NaN);old.picture=picture}
  let i=0;while(i<n&&now[i]===old[i])i++;
  if(i===n)picture.version=version;else old.set(now)
 }
}
const authoredSharpness=new WeakMap();
let shadowLook,shadowTurn=0,trimList=[],trimNext=0;
const smokeScale=()=>[.5,1,1.5][graphics.smoke];
function setQuality(level){Object.assign(graphics,qualityPreset(level));applyGraphics();savePrefs()}
function applyGraphics(){
 const ratio=graphics.resolution/100;
 if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
 const s=graphics.shadowDetail,map=renderer.shadowMap,size=Math.min([1024,1024,2048,4096][s],renderer.capabilities.maxTextureSize);
 // Basic shadows refresh every second frame. The editor draws on its own schedule.
 map.enabled=s>0;map.autoUpdate=s!==1||!!layout?.editing;map.needsUpdate=true;
 map.type=s===1?T.PCFShadowMap:T.PCFSoftShadowMap;
 if(sun.shadow.mapSize.x!==size){
  sun.shadow.mapSize.set(size,size);sun.shadow.map?.dispose();sun.shadow.map=null;
  // A coarser map needs a larger offset to keep surfaces from shading themselves.
  sun.shadow.normalBias=.026*2048/size
 }
 const look=map.enabled+'/'+map.type+'/'+graphics.lighting,fresh=shadowLook!==look;shadowLook=look;
 scene.traverse(o=>{
  if(o.material)for(const m of [].concat(o.material)){
   if(fresh)m.needsUpdate=true;
   for(const k in m){
    const t=m[k];
    if(!t?.isTexture||!t.image||t===sightMap.value||t.minFilter===T.LinearFilter||t.minFilter===T.NearestFilter)continue;
    if(!authoredSharpness.has(t))authoredSharpness.set(t,t.anisotropy);
    const want=[1,authoredSharpness.get(t),16][graphics.textures];
    if(t.anisotropy!==want){t.anisotropy=want;t.needsUpdate=true}
   }
  }
 });
 trimNext=0
}
// Widest radius of a mesh in metres, counting every copy in a batch.
const batchScale=new WeakMap();let trimMatrix;
function meshRadius(m){
 const g=m.geometry;if(!g.boundingSphere)g.computeBoundingSphere();
 let k=1;
 if(m.isInstancedMesh){
  trimMatrix??=new T.Matrix4();k=batchScale.get(m);
  if(k===undefined){k=0;for(let i=0;i<m.count;i++){m.getMatrixAt(i,trimMatrix);k=Math.max(k,trimMatrix.getMaxScaleOnAxis())}batchScale.set(m,k)}
 }
 return (g.partRadius??g.boundingSphere.radius)*k*m.matrixWorld.getMaxScaleOnAxis()
}
// Growth that only decorates. Wheat keeps one stalk pattern in three.
const looseGrowth=new Set(['Grass','Salt grass','Planting scrub','Wheat extra']);
// Solid scenery and gear only. Markers, shots and anything see-through always draw.
function listSmallParts(){
 const flying=new Set(shots.map(s=>s.m)),out=[];
 const walk=o=>{
  if(!o.visible||flying.has(o))return;
  if(o.isMesh&&!o.isSkinnedMesh&&o.material.isMeshStandardMaterial&&!o.material.transparent&&(o.castShadow||o.receiveShadow)){
   const r=!graphics.grass&&looseGrowth.has(o.name)?.005:meshRadius(o);if(r>.004&&r<.6)out.push({m:o,r})
  }
  for(const c of o.children)walk(c)
 };
 for(const o of scene.children)walk(o);
 return out.sort((a,b)=>a.r-b.r)
}
// The shadow map reaches well past the view. Leave out whatever could only shade ground off screen:
// follow each caster down the sunlight to 14 m below the ground it stands on, farther than any drop
// in the game, and see whether that path crosses the view.
let viewEdges,viewMatrix,casterAt,casterEnd,sunFall;
const shadowTest={intersectsObject(m){
 if(!shadowTest.all.intersectsObject(m))return false;
 const g=m.geometry;casterAt.copy(g.boundingSphere.center).applyMatrix4(m.matrixWorld);
 return reaches(g.boundingSphere.radius*m.matrixWorld.getMaxScaleOnAxis())
}};
// Whether a ball of radius r at casterAt is in view, or can shade something that is.
function reaches(r){
 if(graphics.shadowDetail)casterEnd.copy(casterAt).addScaledVector(sunFall,Math.max(0,casterAt.y-heightAt(casterAt.x,casterAt.z))+14);
 else casterEnd.copy(casterAt);
 return viewEdges.planes.every(p=>p.distanceToPoint(casterAt)>-r||p.distanceToPoint(casterEnd)>-r)
}
// Gear, dropped weapons, sandbags and other solid things that share a shape and paint are drawn
// together, one batch for each kind. The things themselves stay as they were for everything else.
const batches=new Map(),batched=new Set(),hidden=[];let batchNext=0;
function listBatches(all=false){
 for(const b of batches.values())b.list.length=0;
 const flying=new Set(shots.map(s=>s.m)),owner=new Map(units.map(u=>[u.root,u]));
 const walk=(o,u)=>{
  if(!o.visible||flying.has(o)||o.userData.batch)return;
  const m=o.material;u=owner.get(o)||u;
  if(o.isMesh&&!o.isSkinnedMesh&&!o.isInstancedMesh&&m.isMeshStandardMaterial&&!m.transparent&&!m.ownShader&&!o.customDepthMaterial
   &&(!o.renderOrder||o.renderOrder===.5&&u)&&o.matrixWorld.determinant()>0){
   // unitSilhouettes marks a living soldier's gear the first time it is drawn on its own. Batched any
   // sooner, it would let the red or blue outline of the body behind show through.
   const living=!!u&&alive(u)&&!u.dummy,live=living&&o.renderOrder===.5;
   if(living&&!live&&!all)return;
   const key=[o.geometry.id,m.id,o.renderOrder,live&&(u.enemy?2:1),o.receiveShadow].join();
   if(!batches.has(key))batches.set(key,{list:[],live,enemy:live&&!!u.enemy,order:o.renderOrder,geometry:o.geometry,material:m,mesh:null});
   batches.get(key).list.push([o,u])
  }
  for(const c of o.children)walk(c,u)
 };
 for(const o of scene.children)walk(o,null);
 for(const [key,b] of batches){
  if(!all&&b.list.length<3){if(b.mesh){scene.remove(b.mesh);b.mesh.dispose()}batches.delete(key);continue}
  if(b.mesh?.instanceMatrix.count>=b.list.length)continue;
  if(b.mesh){scene.remove(b.mesh);b.mesh.dispose()}
  // Its own copy of the paint: switching one between batches and single things is slow. The
  // living also mark their pixels, as unitSilhouettes does for the rest of them.
  if(!b.paint){b.paint=b.material.clone();if(b.live)Object.assign(b.paint,{stencilWrite:true,stencilRef:1,stencilZPass:THREE.ReplaceStencilOp})}
  const m=b.mesh=new THREE.InstancedMesh(b.geometry,b.paint,b.list.length+8);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.userData.batch=true;m.matrixAutoUpdate=m.frustumCulled=m.visible=false;
  m.receiveShadow=b.list[0][0].receiveShadow;m.renderOrder=b.order;
  scene.add(m)
 }
}
const onStage=o=>{while(o&&o!==scene){if(!o.visible)return false;o=o.parent}return !!o};
function fillBatches(){
 batched.clear();
 const now=performance.now();if(now>=batchNext){listBatches();batchNext=now+1000}
 for(const b of batches.values()){
  const mesh=b.mesh,g=b.geometry;let n=0;if(!g.boundingSphere)g.computeBoundingSphere();
  for(const [m,u] of b.list){
   if(m.geometry!==g||m.material!==b.material||m.renderOrder!==b.order||!m.layers.mask||n&&m.castShadow!==mesh.castShadow||b.live&&(!alive(u)||u.beast||u.beheld)||!onStage(m))continue;
   hidden.push(m,m.layers.mask);batched.add(m);m.layers.mask=0;
   casterAt.copy(g.boundingSphere.center).applyMatrix4(m.matrixWorld);
   if(!reaches(g.boundingSphere.radius*m.matrixWorld.getMaxScaleOnAxis()))continue;
   mesh.castShadow=m.castShadow;mesh.setMatrixAt(n++,m.matrixWorld)
  }
  mesh.count=n;mesh.visible=n>0;mesh.instanceMatrix.updateRange.count=n*16;mesh.instanceMatrix.needsUpdate=true
 }
}
function drawView(){
 const s=sun.shadow;
 if(!viewEdges){
  viewEdges=new THREE.Frustum();viewMatrix=new THREE.Matrix4();[casterAt,casterEnd,sunFall]=[0,0,0].map(()=>new THREE.Vector3());
  shadowTest.all=s.getFrustum()
 }
 cam.updateMatrixWorld();viewEdges.setFromProjectionMatrix(viewMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
 sunFall.copy(sun.target.position).sub(sun.position);sunFall.divideScalar(-sunFall.y);
 scene.updateMatrixWorld();fillBatches();
 // A soldier who is out of view, and whose shadow is too, is left out whole.
 const away=units.filter(u=>u.root.visible&&!u.tank&&!reaches((casterAt.setFromMatrixPosition((u.bones?.pelvis||u.root).matrixWorld),2.6)));
 for(const u of units)u.away=false;
 for(const u of away){u.away=true;u.root.visible=false}
 s.getFrustum=()=>shadowTest;scene.autoUpdate=false;renderer.render(scene,cam);scene.autoUpdate=true;delete s.getFrustum;
 for(const u of away)u.root.visible=true;
 for(let i=0;i<hidden.length;i+=2)hidden[i].layers.mask=hidden[i+1];
 for(const b of batches.values())b.mesh.visible=false;
 hidden.length=0
}
// One frame of the mission view. Parts too small to see are left out for this draw
// alone, so copies made from them elsewhere are never affected.
const leftOut=[],unshaded=[];
function renderView(){
 if(graphics.shadowDetail===1&&++shadowTurn%2)renderer.shadowMap.needsUpdate=true;
 const pixels=[3,1.5,0][graphics.smallProps],basic=graphics.shadowDetail===1;
 if((pixels||basic||!graphics.grass)&&!insert&&!operation?.cinematic&&!ridge.flight){
  const now=performance.now();
  if(now>=trimNext){trimList=listSmallParts();trimNext=now+2000}
  const tiny=Math.max(pixels*zoom/height/2,graphics.grass?0:.0051),faint=basic?1.6*shadowReach/1024:0,end=Math.max(tiny,faint);
  for(const {m,r} of trimList){
   if(r>=end)break;
   if(r<tiny){if(m.layers.mask){leftOut.push(m,m.layers.mask);m.layers.mask=0}}
   else if(m.castShadow){unshaded.push(m);m.castShadow=false}
  }
 }
 for(const u of units)u.hands?.();
 drawView();
 for(let i=0;i<leftOut.length;i+=2)leftOut[i].layers.mask=leftOut[i+1];
 for(const m of unshaded)m.castShadow=true;
 leftOut.length=unshaded.length=0
}
