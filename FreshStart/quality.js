// Graphics quality, shared by the menu and the missions. The slider picks a preset
// and each control can then be changed on its own. High is the game's standard look.
// Code can pick a level too: quality=0 to 3 in a mission address, or setQuality(0).
const qualityNames=['Low','Medium','High','Ultra'],standardQuality=2;
// Per control: its label, its choices, and the choice each level makes.
const qualityControls={
 resolution:['Render resolution',{50:'50%',65:'65%',80:'80%',100:'100%',150:'150%',200:'200%'},[65,80,100,150]],
 shadowDetail:['Shadows',{0:'Off',1:'Basic',2:'Standard',3:'Fine'},[0,1,2,3]],
 smoothing:['Edge smoothing *',{0:'Off',1:'On'},[0,1,1,1]],
 textures:['Ground and textures *',{0:'Low',1:'Standard',2:'Sharp'},[0,1,1,2]],
 smoke:['Smoke and debris',{0:'Less',1:'Standard',2:'More'},[0,1,1,2]],
 smallProps:['Tiny props when zoomed out',{0:'Hide',1:'Hide the smallest',2:'Show all'},[0,1,2,2]],
 frameCap:['Frame rate limit',{30:'30 FPS',60:'60 FPS',0:'None'}]
};
// The frame rate limit is about battery and heat, so no level changes it.
const qualityPreset=level=>Object.fromEntries(Object.entries(qualityControls).filter(([,c])=>c[2]).map(([k,c])=>[k,c[2][level]]));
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
 return `<label>Graphics quality <output id="gfxRead"></output><input id="gfxLevel" type="range" min="0" max="3" step="1" aria-label="Graphics quality"></label>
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
 const look=map.enabled+'/'+map.type,fresh=shadowLook!==look;shadowLook=look;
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
 return g.boundingSphere.radius*k*m.matrixWorld.getMaxScaleOnAxis()
}
// Solid scenery and gear only. Markers, shots and anything see-through always draw.
function listSmallParts(){
 const flying=new Set(shots.map(s=>s.m)),out=[];
 const walk=o=>{
  if(!o.visible||flying.has(o))return;
  if(o.isMesh&&!o.isSkinnedMesh&&o.material.isMeshStandardMaterial&&!o.material.transparent&&(o.castShadow||o.receiveShadow)){
   const r=meshRadius(o);if(r>.004&&r<.6)out.push({m:o,r})
  }
  for(const c of o.children)walk(c)
 };
 for(const o of scene.children)walk(o);
 return out.sort((a,b)=>a.r-b.r)
}
// One frame of the mission view. Parts too small to see are left out for this draw
// alone, so copies made from them elsewhere are never affected.
const leftOut=[],unshaded=[];
function renderView(){
 if(graphics.shadowDetail===1&&++shadowTurn%2)renderer.shadowMap.needsUpdate=true;
 const pixels=[3,1.5,0][graphics.smallProps],basic=graphics.shadowDetail===1;
 if((pixels||basic)&&!insert&&!operation?.cinematic&&!ridge.flight){
  const now=performance.now();
  if(now>=trimNext){trimList=listSmallParts();trimNext=now+2000}
  const tiny=pixels*zoom/height/2,faint=basic?1.6*shadowReach/1024:0,end=Math.max(tiny,faint);
  for(const {m,r} of trimList){
   if(r>=end)break;
   if(r<tiny){if(m.layers.mask){leftOut.push(m,m.layers.mask);m.layers.mask=0}}
   else if(m.castShadow){unshaded.push(m);m.castShadow=false}
  }
 }
 renderer.render(scene,cam);
 for(let i=0;i<leftOut.length;i+=2)leftOut[i].layers.mask=leftOut[i+1];
 for(const m of unshaded)m.castShadow=true;
 leftOut.length=unshaded.length=0
}
