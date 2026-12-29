'use strict';
// Keeps the 3D view alive on phones. Loaded last.
//
// A phone's browser can drop a page's graphics when it is given too much at once. The
// map then turns blank and the next one is refused graphics too. So on phones a map is
// prepared a few parts at a time, and the view is rebuilt if the graphics drop anyway.
let graphicsDown=false,graphicsLosses=0,guardStep='starting',preparing=false;
// The browser reports a loss a moment after it happens, so ask it as well.
viewGone=()=>graphicsDown||renderer.getContext().isContextLost();
const nextFrame=()=>new Promise(go=>requestAnimationFrame(go));
// Draw `roots` over several frames into one picture. Each step is small enough to finish
// at once, and leaves its shapes, textures and shaders ready for play.
async function drawInSteps(roots,eye,target,name){
 const every=[],parts=[],wanted=new Set(),gl=renderer.getContext(),pixel=new Uint8Array(4);
 const drawn=o=>o.isMesh||o.isSprite||o.isPoints||o.isLine;
 scene.traverse(o=>{if(drawn(o)&&o.layers.mask)every.push(o,o.layers.mask)});
 for(const r of roots)r.traverseVisible(o=>{if(drawn(o)&&o.layers.mask&&!wanted.has(o)){wanted.add(o);parts.push(o)}});
 // A new kind of surface needs a shader built, and a new picture is slow to send.
 const kinds=new Set(),sent=new Set();
 const fresh=o=>{
  let n=0;
  for(const m of [].concat(o.material)){
   const kind=[m.type,!!m.map,!!m.vertexColors,!!m.bumpMap,!!m.normalMap,!!m.transparent,m.side,o.isInstancedMesh,o.isSkinnedMesh,m.flatShading,m.alphaTest>0,m.fog,m.onBeforeCompile&&m.customProgramCacheKey?.()].join();
   if(!kinds.has(kind)){kinds.add(kind);n=1e6}
   for(const k of ['map','bumpMap','normalMap','roughnessMap','emissiveMap','alphaMap']){const i=m[k];if(i?.image&&!sent.has(i)){sent.add(i);n+=(i.image.width*i.image.height||0)/60000}}
  }
  return n
 };
 const clear=o=>[].concat(o.material).some(m=>m.transparent),cost=o=>1+(o.geometry?.attributes.position?.count||0)*(o.isInstancedMesh?o.count:1)/8000;
 // See-through parts go over the finished ground.
 parts.sort((a,b)=>clear(a)-clear(b)||a.renderOrder-b.renderOrder);
 // At most about 120 frames, however slow each one is.
 const least=parts.reduce((n,o)=>n+cost(o),0)/120,back=scene.background,auto=renderer.autoClear;
 for(let i=0;i<every.length;i+=2)every[i].layers.mask=0;
 const masks=new Map();for(let i=0;i<every.length;i+=2)masks.set(every[i],every[i+1]);
 let size=Math.max(4,least),at=0,first=true;
 try{
  while(at<parts.length&&!viewGone()){
   const now=[];let sum=0;
   while(at<parts.length&&(!now.length||sum<size)){
    const o=parts[at],n=cost(o);if(now.length&&sum+n>size)break;
    sum+=n+fresh(o);now.push(o);at++
   }
   guardStep=name+' '+at+'/'+parts.length;
   for(const o of now)o.layers.mask=masks.get(o);
   const began=performance.now();
   if(!first){scene.background=null;renderer.autoClear=false}
   renderer.setRenderTarget(target);renderer.render(scene,eye);
   // Wait for the graphics chip, so work never piles up behind this step.
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
   scene.background=back;renderer.autoClear=auto;renderer.setRenderTarget(null);first=false;
   for(const o of now)o.layers.mask=0;
   const took=performance.now()-began;size=took<10?size*1.6:took>30?Math.max(least,size/2):size;
   const text=$('loading')?.querySelector('b');if(text&&name==='map')text.textContent='LOADING '+Math.round(at/parts.length*100)+'%';
   await nextFrame()
  }
 }catch(e){
  // Half-built shaders fail when the graphics drop. prepareGraphics starts over.
  if(!viewGone())throw e
 }finally{
  scene.background=back;renderer.autoClear=auto;renderer.setRenderTarget(null);
  for(let i=0;i<every.length;i+=2)every[i].layers.mask=every[i+1]
 }
}
// Everything play will show: the map from above, then the soldiers and vehicles on it.
async function prepareGraphics(chartToo){
 const losses=graphicsLosses;preparing=chartToo;
 if(chartToo)await primeEffects(true);
 if(chartToo&&!practice)await drawChart(true);
 else await fromAbove([scene],'map');
 const shown=units.filter(u=>!u.root.visible);
 for(const u of shown)u.root.visible=true;
 try{await fromAbove(units.map(u=>u.root),'units')}finally{for(const u of shown)u.root.visible=false}
 // Dropped while loading: wait for the graphics to return, then prepare them again.
 if(preparing&&(viewGone()||losses!==graphicsLosses)){while(viewGone())await nextFrame();return prepareGraphics(true)}
 preparing=false;
 guardStep='playing'
}
async function fromAbove(roots,name){
 const span=150,eye=new T.OrthographicCamera(-span,span,span,-span,.1,400),target=new T.WebGLRenderTarget(64,64);
 eye.position.set(0,180,0);eye.up.set(0,0,-1);eye.lookAt(0,0,0);eye.updateMatrixWorld();target.texture.encoding=T.sRGBEncoding;
 try{await drawInSteps(roots,eye,target,name)}finally{target.dispose()}
}
function graphicsNotice(text,button){
 let box=$('graphicsNotice');
 if(!text)return box?.remove();
 if(!box){
  box=document.createElement('div');box.id='graphicsNotice';box.setAttribute('role','alert');
  box.style.cssText='position:fixed;inset:0;z-index:30;display:grid;place-content:center;justify-items:center;gap:14px;padding:24px;text-align:center;background:#1b1511;color:#fff2ce;font:16px/1.5 system-ui,sans-serif';
  document.body.append(box)
 }
 box.innerHTML='<div>'+text+'</div>'+(button?'<button onclick="location.reload()" style="min-height:46px;padding:10px 18px">Restart mission</button>':'')+
  '<small style="opacity:.7">'+graphicsNotice.where+'</small>'
}
let guardChip='';
try{const g=renderer.getContext(),info=g.getExtension('WEBGL_debug_renderer_info');guardChip=String(g.getParameter(info?info.UNMASKED_RENDERER_WEBGL:g.RENDERER))}catch{}
let guardTimer,leaving=false;
canvas.addEventListener('webglcontextlost',()=>{
 if(leaving)return;
 graphicsDown=true;graphicsLosses++;
 graphicsNotice.where=(fieldId||'dry')+' · '+guardStep+' · '+guardChip.replace(/[<>&]/g,'')+' · '+graphicsLosses;
 graphicsNotice('The graphics stopped. Getting them back…');
 clearTimeout(guardTimer);guardTimer=setTimeout(()=>graphicsNotice('The graphics have not come back.<br>Restart the mission, or reload the page if that fails.',true),6000)
});
canvas.addEventListener('webglcontextrestored',async()=>{
 clearTimeout(guardTimer);
 if(graphicsLosses>2){graphicsNotice('The graphics keep stopping on this map.<br>Closing other tabs may help.',true);return}
 const loss=graphicsLosses;
 if(!preparing)try{await prepareGraphics(false)}catch(e){console.warn(e)}
 if(loss!==graphicsLosses)return;
 graphicsDown=false;graphicsNotice()
});
// Hand the graphics back as soon as a mission is closed, so the next one has them all.
if(onPhone)addEventListener('pagehide',e=>{if(!e.persisted){leaving=true;renderer.forceContextLoss()}});
