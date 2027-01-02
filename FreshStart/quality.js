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
 breaking:['Breakable glass',{0:'Off',1:'On'},[0,0,0,1,1]],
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
 // Choices saved before glass could break follow the level the rest of them match.
 if(get('breaking')==null&&asked==null){const i=qualityNames.findIndex((_,i)=>Object.entries(qualityPreset(i)).every(([k,v])=>k==='breaking'||out[k]===v));if(i>=0)out.breaking=qualityPreset(i).breaking}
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
// Soldiers, gear, dropped weapons, sandbags and other solid things that share a shape and paint are
// drawn together, one batch for each kind, each thing in its own colour. The things themselves stay
// as they were for everything else. Each soldier owns copies of the same shapes and paints, so both
// are told apart by what is in them. Seen from far away a batch also takes a simpler shape.
const batches=new Map(),batched=new Set(),hidden=[];let batchNext=0,faintest=0;const unshaded=[];
const shapes=new Map(),shapeOf=new WeakMap();
function sameShape(g){
 const p=g.attributes.position,old=shapeOf.get(g);if(old&&old.version===p.version)return old.g;
 let h=5381,key=g.index?g.index.count+'i':'';
 const mix=a=>{const v=new Uint32Array(a.buffer,a.byteOffset,a.byteLength>>2);for(let i=0;i<v.length;i++)h=(h*33^v[i])|0};
 for(const k of Object.keys(g.attributes).sort()){const a=g.attributes[k];if(a.isInterleavedBufferAttribute||a.array.byteOffset&3)return g;key+=k+a.count+a.array.constructor.name;mix(a.array)}
 if(g.index)mix(g.index.array);
 key+=h+JSON.stringify(g.drawRange)+g.groups.length+Object.keys(g.morphAttributes).length;
 // The first of its kind stands for the rest, unless it has been changed since.
 let first=shapes.get(key)?.deref();if(!first||shapeOf.get(first)?.version!==first.attributes.position.version){first=g;shapes.set(key,new WeakRef(g))}
 shapeOf.set(g,{g:first,version:p.version});return first
}
const paintParts=['map','normalMap','roughnessMap','metalnessMap','bumpMap','aoMap','emissiveMap','alphaMap','envMap'],paintNumbers=['roughness','metalness','emissiveIntensity','bumpScale','opacity','side','shadowSide','vertexColors','flatShading','alphaTest','depthWrite','depthTest','skinning','polygonOffset','polygonOffsetFactor','visible','dithering','envMapIntensity'];
const paintLook=m=>[!!m.userData.marks,m.emissive.r,m.emissive.g,m.emissive.b,...paintParts.map(k=>m[k]?.uuid),...paintNumbers.map(k=>m[k]),m.normalScale.x,m.normalScale.y,!!m.userData.selfLitInSight].join();
// Spelling out a look takes a while, so it is kept until something that changes in play does.
const looks=new WeakMap();
function lookOf(m){
 const now=[m.map,m.emissive.getHex(),m.emissiveIntensity,m.opacity,m.roughness,m.metalness,m.side,m.visible,m.depthWrite,m.version],old=looks.get(m);
 if(old&&now.every((v,i)=>v===old.now[i]))return old.look;
 const look=paintLook(m);looks.set(m,{now,look});return look
}
// Whether a paint still looks as it did when the batch was made up.
const samePaint=(m,w)=>m===w||m.map===w.map&&m.emissive.equals(w.emissive)&&m.emissiveIntensity===w.emissiveIntensity&&m.opacity===w.opacity&&!m.transparent&&!!m.userData.marks===!!w.userData.marks&&(!m.ownShader||!!m.userData.marks);
// The wounds and bones of every soldier in a batch share one picture: two matrices' worth for the
// wounds, then the bones. An instance says where its own begin.
const boneWide=256,boneTall=128;let bonePicture,boneAt=0,boneSeats=new Map(),boneLent;
if(globalThis.THREE?.ShaderChunk)THREE.ShaderChunk.skinning_pars_vertex=THREE.ShaderChunk.skinning_pars_vertex.replace('mat4 getBoneMatrix( const in float i ) {\n\t\t\tfloat j = i * 4.0;',`#ifdef USE_INSTANCING
  attribute float boneStart;
  #endif
  mat4 getBoneMatrix( const in float i ) {
   #ifdef USE_INSTANCING
   float k = boneStart + 8.0 + i * 4.0, u = mod( k, ${boneWide}.0 ), v = ( floor( k / ${boneWide}.0 ) + .5 ) / ${boneTall}.0;
   return mat4( texture2D( boneTexture, vec2( ( u + .5 ) / ${boneWide}.0, v ) ), texture2D( boneTexture, vec2( ( u + 1.5 ) / ${boneWide}.0, v ) ), texture2D( boneTexture, vec2( ( u + 2.5 ) / ${boneWide}.0, v ) ), texture2D( boneTexture, vec2( ( u + 3.5 ) / ${boneWide}.0, v ) ) );
   #endif
   float j = i * 4.0;`);
function boneSeat(s){
 let at=boneSeats.get(s);if(at!==undefined)return at;
 const n=s.bones.length*4+8;if(boneAt+n>boneWide*boneTall)return -1;
 s.update();bonePicture.image.data.set(s.boneMatrices.subarray(0,n*4-32),boneAt*4+32);
 boneSeats.set(s,at=boneAt);boneAt+=n;return at
}
// One mesh for a whole batch. Skinned ones take their place from the bones alone.
function batchMesh(b,paint,room){
 const m=new THREE.InstancedMesh(b.geometry,paint,room);
 m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 if(room)m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(room*3),3).setUsage(THREE.DynamicDrawUsage);
 m.userData.batch=true;m.matrixAutoUpdate=m.frustumCulled=false;
 if(!b.skinned)return m;
 const one=new THREE.Matrix4();for(let i=0;i<room;i++)m.setMatrixAt(i,one);
 m.isSkinnedMesh=true;m.bindMatrix=m.bindMatrixInverse=one;m.skeleton=boneLent;return m
}
// The same attributes, plus where each soldier's bones begin.
function seatShape(b,g){
 if(!b.skinned)return g;
 let own=b.seated.get(g);
 if(!own){own=new THREE.BufferGeometry();own.attributes={...g.attributes,boneStart:b.starts};own.index=g.index;own.boundingSphere=g.boundingSphere;own.drawRange=g.drawRange;b.seated.set(g,own)}
 return own
}
// The dead who lie still and are drawn wholly in batches. Nobody has to look through their parts.
let lying=new Set();
function listBatches(all=false){
 lying=new Set(units.filter(u=>u.settled&&!u.tank&&!alive(u)));for(const u of lying){u.root.updateMatrixWorld();(u.restAt??=new THREE.Vector3()).copy(u.root.position)}
 for(const b of batches.values())b.list.length=b.room=0;
 const flying=new Set(shots.map(s=>s.m)),owner=new Map(units.map(u=>[u.root,u])),floats=renderer.capabilities.isWebGL2&&renderer.capabilities.floatVertexTextures;
 if(!bonePicture&&floats){
  bonePicture=new THREE.DataTexture(new Float32Array(boneWide*boneTall*4),boneWide,boneTall,THREE.RGBAFormat,THREE.FloatType);
  boneLent={bones:[],boneTexture:bonePicture,boneTextureSize:boneWide,update(){},frame:-1}
 }
 const walk=(o,u)=>{
  if(!o.visible||flying.has(o)||o.userData.batch)return;
  const m=o.material;u=owner.get(o)||u;let alone=!!m;
  // Rivets, pouches and other small sets on a soldier or a weapon join in, piece by piece.
  const set=!!o.isInstancedMesh;
  if(o.isMesh&&(!set||o.count<65&&(u||o.parent!==scene))&&m.isMeshStandardMaterial&&!m.transparent&&(!m.ownShader||o.isSkinnedMesh&&m.userData.marks)&&!o.customDepthMaterial
   &&(!o.renderOrder||o.renderOrder===.5)&&(!o.isSkinnedMesh||floats&&u&&o.skeleton.bones.length<64&&!o.morphTargetInfluences)&&o.matrixWorld.determinant()>0){
   // unitSilhouettes marks a living soldier's gear the first time it is drawn on its own. Batched any
   // sooner, it would let the red or blue outline of the body behind show through.
   const living=!!u&&alive(u)&&!u.dummy,live=living&&o.renderOrder===.5;
   if(living&&!live&&!all)return;
   const g=sameShape(o.geometry),skinned=!!o.isSkinnedMesh,casts=o.castShadow||unshaded.includes(o),key=[g.id,lookOf(m),o.renderOrder,live&&(u.enemy?2:1),o.receiveShadow,skinned,casts,set].join();
   if(!batches.has(key))batches.set(key,{list:[],live,enemy:live&&!!u.enemy,order:o.renderOrder,geometry:g,ball:null,material:m,mesh:null,skinned,casts,set,room:0,seated:new Map()});
   const b=batches.get(key);b.list.push([o,u,o.geometry,m]);b.room+=set?o.count:1;alone=false
  }
  if(alone)lying.delete(u);
  for(const c of o.children)walk(c,u)
 };
 for(const o of scene.children)walk(o,null);
 for(const [key,b] of batches){
  // Batches of soldiers are few and stay: their seats can't be freed without the shape they share.
  if(!all&&b.list.length<2&&!(b.skinned&&b.mesh)){if(b.mesh){scene.remove(b.mesh);b.mesh.dispose()}batches.delete(key);for(const [,u] of b.list)lying.delete(u);continue}
  if(b.mesh?.instanceMatrix.count>=b.room)continue;
  if(b.mesh){scene.remove(b.mesh);b.mesh.dispose();b.outline=null}
  // Its own copy of the paint: switching one between batches and single things is slow. The
  // living also mark their pixels, as unitSilhouettes does for the rest of them.
  if(!b.paint){b.paint=b.material.userData.marks?stainedMaterial(b.material,freshMarks()):b.material.clone();b.paint.color.setRGB(1,1,1);if(b.live)Object.assign(b.paint,{stencilWrite:true,stencilRef:1,stencilZPass:THREE.ReplaceStencilOp})}
  b.ball??=sizeUp(b.geometry);
  const room=b.skinned?Math.max(40,b.room*2):b.room+8;
  if(b.skinned){b.starts=new THREE.InstancedBufferAttribute(new Float32Array(room),1).setUsage(THREE.DynamicDrawUsage);b.seated.clear()}
  const m=b.mesh=batchMesh(b,b.paint,room);m.visible=false;
  m.receiveShadow=b.list[0][0].receiveShadow;m.renderOrder=b.order;
  scene.add(m)
 }
}
const sizeUp=g=>{const only=new THREE.BufferGeometry();only.attributes.position=g.attributes.position;only.computeBoundingSphere();return only.boundingSphere};
let pieceAt;
// How far the pieces of a set reach from its middle.
const spreads=new WeakMap();
function spread(m,r){
 let s=spreads.get(m);
 if(s===undefined){s=0;for(let i=0;i<m.count;i++){m.getMatrixAt(i,pieceAt);s=Math.max(s,Math.hypot(...pieceAt.elements.slice(12,15))+r*pieceAt.getMaxScaleOnAxis())}spreads.set(m,s+=.5)}
 return s*m.matrixWorld.getMaxScaleOnAxis()
}
// The wounded, the outlined and smoke, drawn together once while loading, so none has to be made ready in a fight.
function woundedBatches(){
 const out=[puffMesh(wispMap(2),2,1)],seen=new Set();
 for(const b of batches.values())if(b.skinned&&!b.material.userData.marks){
  const kind=[!!b.material.map,b.material.vertexColors,b.mesh.receiveShadow,b.material.side].join();if(seen.has(kind))continue;seen.add(kind);
  for(const paint of [!kids&&stainedMaterial(b.material,freshMarks()),!practice&&seen.size<2&&showSilhouettes.styles[1][0]])if(paint){
   const m=batchMesh(b,paint,1);m.geometry=seatShape(b,b.geometry);m.receiveShadow=b.mesh.receiveShadow;m.castShadow=true;out.push(m)
  }
 }
 return out
}
const onStage=o=>{while(o&&o!==scene){if(!o.visible)return false;o=o.parent}return !!o};
// Pixels a metre takes up.
const dotsPerMetre=()=>height/zoom*renderer.getPixelRatio(),soldiersSmall=()=>dotsPerMetre()<22;
// Simpler shapes for soldiers and gear that are small on screen. Corners within the same few
// centimetres become one, which moves nothing by more than about a pixel at that distance.
const coarse=[0,.025,.055],simpler=new WeakMap();let simplified=0,simplifying=null;
function* simplify(g,cell){
 const at=g.attributes,p=at.position,n=p.count,cells=new Map(),seats=new Map(),seat=new Int32Array(n),home=new Int32Array(n),from=[],sums=[];
 for(let i=0;i<n;i++){
  if(i%256===255)yield;
  const where=Math.round(p.getX(i)/cell)+','+Math.round(p.getY(i)/cell)+','+Math.round(p.getZ(i)/cell);
  let c=cells.get(where);if(c===undefined){cells.set(where,c=sums.length);sums.push([0,0,0,0])}
  const s=sums[c];s[0]+=p.getX(i);s[1]+=p.getY(i);s[2]+=p.getZ(i);s[3]++;home[i]=c;
  // Corners keep their own paint and facing where those differ.
  const mark=c+(at.uv?','+Math.round(at.uv.getX(i)*24)+','+Math.round(at.uv.getY(i)*24):'')+(at.normal?','+Math.round(at.normal.getX(i))+Math.round(at.normal.getY(i))+Math.round(at.normal.getZ(i)):'')+(at.color?','+Math.round(at.color.getX(i)*12)+','+Math.round(at.color.getY(i)*12)+','+Math.round(at.color.getZ(i)*12):'');
  let v=seats.get(mark);if(v===undefined){seats.set(mark,v=from.length);from.push(i)}seat[i]=v
 }
 const index=[],seen=new Set(),ids=g.index?.array,total=ids?ids.length:n;
 for(let i=0;i<total;i+=3){
  if(i%1536===1533)yield;
  const [a,b,c]=ids?[ids[i],ids[i+1],ids[i+2]]:[i,i+1,i+2],x=home[a],y=home[b],z=home[c];
  if(x===y||y===z||x===z)continue;
  const low=Math.min(x,y,z),key=x===low?x+','+y+','+z:y===low?y+','+z+','+x:z+','+x+','+y;
  if(seen.has(key))continue;seen.add(key);index.push(seat[a],seat[b],seat[c])
 }
 if(index.length>total*.75)return g;
 const out=new THREE.BufferGeometry();
 for(const k in at){
  const a=at[k],size=a.itemSize,array=new a.array.constructor(from.length*size);
  from.forEach((i,j)=>{for(let q=0;q<size;q++)array[j*size+q]=a.array[i*size+q]});
  out.setAttribute(k,new THREE.BufferAttribute(array,size,a.normalized))
 }
 from.forEach((i,j)=>{const s=sums[home[i]];out.attributes.position.setXYZ(j,s[0]/s[3],s[1]/s[3],s[2]/s[3])});
 out.setIndex(index);out.boundingSphere=g.boundingSphere;return out
}
// The shape to draw at this distance. New ones are worked out one by one, 1 ms of each frame.
function shapeAt(g,level){
 if(!level||g.groups.length>1||(g.index||g.attributes.position).count<120)return g;
 let made=simpler.get(g);if(!made)simpler.set(g,made=[]);
 if(made[level])return made[level];
 simplifying??={made,level,work:simplify(g,coarse[level])};
 while(simplifying&&performance.now()-simplified<1){
  const {done,value}=simplifying.work.next();if(done){simplifying.made[simplifying.level]=value;simplifying=null}
 }
 return made[level]||made[level-1]||g
}
function fillBatches(){
 pieceAt??=new THREE.Matrix4();
 batched.clear();boneSeats.clear();boneAt=0;
 const now=performance.now();if(now>=batchNext){listBatches();batchNext=now+1000}
 const dots=dotsPerMetre(),level=insert||operation?.cinematic||ridge.flight?0:dots*coarse[2]<1.1?2:dots*coarse[1]<1.1?1:0;
 simplified=performance.now();const near=new Map();
 for(const b of batches.values()){
  const {mesh,geometry:g,ball:{center,radius},set}=b;let n=0,widest=b.skinned?9:0;
  for(const [m,u,was,paint] of b.list){
   if(m.geometry!==was||m.material!==paint&&!samePaint(m.material,b.material)||!samePaint(paint,b.material)||m.renderOrder!==b.order||!m.layers.mask||b.live&&(!alive(u)||u.beast||u.beheld)||!onStage(m)){lying.delete(u);continue}
   let seat=0,seen;
   // A soldier's gear is in view when he is.
   if(u&&!u.tank){
    seen=near.get(u);if(seen===undefined){casterAt.setFromMatrixPosition((u.bones?.pelvis||u.root).matrixWorld);near.set(u,seen=reaches(2.6))}
   }else if(b.skinned){casterAt.setFromMatrixPosition(m.skeleton.bones[0].matrixWorld);seen=reaches(2.6)}
   else if(set)casterAt.setFromMatrixPosition(m.matrixWorld);
   else casterAt.copy(center).applyMatrix4(m.matrixWorld);
   // Someone in a seat counts as part of the vehicle, but is still posed by bones of his own.
   if(b.skinned&&seen&&(seat=boneSeat(m.skeleton))<0){lying.delete(u);continue}
   if(set&&n+m.count>mesh.instanceMatrix.count){lying.delete(u);continue}
   hidden.push(m,m.layers.mask);batched.add(m);m.layers.mask=0;
   const r=b.skinned?2.6:radius*m.matrixWorld.getMaxScaleOnAxis();if(!(seen??reaches(set?spread(m,radius):r)))continue;
   if(set){
    const tint=m.instanceColor?.array,{r:red,g:green,b:blue}=m.material.color;
    for(let i=0;i<m.count;i++,n++){
     m.getMatrixAt(i,pieceAt);if(widest<faintest)widest=Math.max(widest,r*pieceAt.getMaxScaleOnAxis());
     mesh.setMatrixAt(n,pieceAt.premultiply(m.matrixWorld));
     mesh.instanceColor.setXYZ(n,red*(tint?tint[i*3]:1),green*(tint?tint[i*3+1]:1),blue*(tint?tint[i*3+2]:1))
    }
    continue
   }
   m.material.color.toArray(mesh.instanceColor.array,n*3);
   if(b.skinned){
    b.starts.array[n++]=seat;
    m.material.userData.marks?.forEach((w,i)=>w.toArray(bonePicture.image.data,(seat+i)*4))
   }else{widest=Math.max(widest,r);mesh.setMatrixAt(n++,m.matrixWorld)}
  }
  mesh.count=n;mesh.visible=n>0;b.widest=widest;mesh.castShadow=b.casts&&widest>=faintest;mesh.geometry=seatShape(b,shapeAt(g,level));
  mesh.instanceColor.needsUpdate=true;
  if(b.skinned)b.starts.needsUpdate=true;else{mesh.instanceMatrix.updateRange.count=n*16;mesh.instanceMatrix.needsUpdate=true}
 }
 if(boneAt)bonePicture.needsUpdate=true
}
// Smoke, dust and flame that share a picture are drawn together too, farthest first.
const puffs=new Map();let puffPlane,puffTurn,puffAt;
function puffMesh(map,order,room){
 puffPlane??=new THREE.PlaneGeometry(1,1);
 const g=new THREE.BufferGeometry();g.index=puffPlane.index;Object.assign(g.attributes,puffPlane.attributes);
 g.setAttribute('faintness',new THREE.InstancedBufferAttribute(new Float32Array(room),1).setUsage(THREE.DynamicDrawUsage));
 const paint=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false});
 paint.onBeforeCompile=s=>{
  s.vertexShader='attribute float faintness;varying float faint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n faint=faintness;');
  s.fragmentShader='varying float faint;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.a*=faint;')
 };
 paint.customProgramCacheKey=()=>'puffs';
 const m=new THREE.InstancedMesh(g,paint,room);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
 m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(room*3),3).setUsage(THREE.DynamicDrawUsage);
 m.userData.batch=true;m.frustumCulled=m.matrixAutoUpdate=false;m.renderOrder=order;return m
}
function fillPuffs(){
 puffTurn??=new THREE.Matrix4();puffAt??=new THREE.Matrix4();
 for(const b of puffs.values())b.list.length=0;
 const view=cam.matrixWorldInverse.elements;
 for(const s of scene.children){
  if(!s.isSprite||!s.visible||!s.layers.mask)continue;
  const m=s.material,{x,y,z}=s.position;if(!m.map||m.blending!==THREE.NormalBlending||m.depthWrite||!m.depthTest||s.center.x!==.5||s.center.y!==.5)continue;
  const key=s.renderOrder+m.map.uuid;let b=puffs.get(key);if(!b)puffs.set(key,b={list:[],map:m.map,order:s.renderOrder,mesh:null});
  hidden.push(s,s.layers.mask);s.layers.mask=0;
  const r=.71*Math.max(s.scale.x,s.scale.y);casterAt.set(x,y,z);
  if(m.opacity>0&&viewEdges.planes.every(p=>p.distanceToPoint(casterAt)>-r))b.list.push([s,view[2]*x+view[6]*y+view[10]*z])
 }
 for(const b of puffs.values()){
  const list=b.list,n=list.length;if(b.mesh)b.mesh.visible=n>0;if(!n)continue;
  if(!b.mesh||b.mesh.instanceMatrix.count<n){
   if(b.mesh){scene.remove(b.mesh);b.mesh.geometry.attributes={faintness:b.mesh.geometry.attributes.faintness};b.mesh.geometry.index=null;b.mesh.geometry.dispose();b.mesh.material.dispose();b.mesh.dispose()}
   scene.add(b.mesh=puffMesh(b.map,b.order,n*2+30))
  }
  list.sort((p,q)=>p[1]-q[1]);
  // Its middle decides what it is drawn before and after, as for anything see-through.
  const mesh=b.mesh,mid=list[n>>1][0].position,fade=mesh.geometry.attributes.faintness;mesh.matrixWorld.setPosition(mid);
  list.forEach(([s],i)=>{
   const m=s.material;puffAt.extractRotation(cam.matrixWorld).multiply(puffTurn.makeRotationZ(m.rotation)).scale(s.scale);
   puffAt.setPosition(s.position.x-mid.x,s.position.y-mid.y,s.position.z-mid.z);
   mesh.setMatrixAt(i,puffAt);m.color.toArray(mesh.instanceColor.array,i*3);fade.array[i]=m.opacity
  });
  mesh.count=n;mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=fade.needsUpdate=true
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
 // Whoever lies still is left as he is, until the list is made again.
 const rest=[...lying].filter(u=>u.root.parent===scene&&u.settled&&u.root.position.equals(u.restAt));
 for(const u of rest)u.root.updateMatrixWorld=()=>{};
 scene.updateMatrixWorld();for(const u of rest)delete u.root.updateMatrixWorld;
 fillBatches();fillPuffs();stickMarks();
 // A soldier who is out of view, and whose shadow is too, is left out whole.
 const away=units.filter(u=>u.root.visible&&!u.tank&&!reaches((casterAt.setFromMatrixPosition((u.bones?.pelvis||u.root).matrixWorld),2.6)));
 for(const u of units)u.away=false;
 const still=[...lying].filter(u=>u.root.visible);for(const u of still)u.root.visible=false;
 for(const u of away){u.away=true;u.root.visible=false}
 s.getFrustum=()=>shadowTest;scene.autoUpdate=false;renderer.render(scene,cam);scene.autoUpdate=true;delete s.getFrustum;
 for(const u of away)u.root.visible=true;
 for(const u of still)u.root.visible=true;
 for(let i=0;i<hidden.length;i+=2)hidden[i].layers.mask=hidden[i+1];
 for(const b of batches.values())b.mesh.visible=false;
 for(const b of puffs.values())if(b.mesh)b.mesh.visible=false;
 hidden.length=0
}
// One frame of the mission view. Parts too small to see are left out for this draw
// alone, so copies made from them elsewhere are never affected.
const leftOut=[];
function renderView(){
 if(graphics.shadowDetail===1&&++shadowTurn%2)renderer.shadowMap.needsUpdate=true;
 const pixels=[3,1.5,0][graphics.smallProps];faintest=0;
 if(!insert&&!operation?.cinematic&&!ridge.flight){
  const now=performance.now();
  if(now>=trimNext){trimList=listSmallParts();trimNext=now+2000}
  const tiny=Math.max(pixels*zoom/height/2,graphics.grass?0:.0051),faint=faintest=1.6*shadowReach/sun.shadow.mapSize.x,end=Math.max(tiny,faint);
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
