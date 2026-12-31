'use strict';
// The UH-1D Huey on Ambush, flying and wrecked. The nose points down -x, the
// port side is +z and the skids touch y = 0. Body skin is lofted through ribs
// that share eleven rows from keel to roof, so windows and doors are gaps in
// the skin and the cabin behind them is real.
const hueyPaint={olive:0x4d5136,shade:0x3e422c,black:0x23251f,iron:0x34373a,steel:0x8b9092,cabin:0x59604f,seat:0x7a6a44,red:0xb8342a,white:0xe9e4d6,orange:0xf0792a,soot:0x1d1a18,bare:0x8f8a7c};
// Ribs: x, keel, belt width, roof, then how far each row above the belt leans.
function hueyRibs(){
 const rib=(x,rows)=>({x,rows});
 // An egg shaped section for the nose and the tail boom.
 const egg=(x,y,h,w,k=1)=>rib(x,Array.from({length:11},(_,i)=>{const a=i*Math.PI/10,c=Math.cos(a),q=Math.sin(a);return [x,y-h*Math.sign(c)*Math.abs(c)**k,w*q**k]}));
 const cabin=(x,b=.5,w=1.2,top=2.52,rake=null)=>rib(x,[[0,b],[.52,b],[.84,b+.06],[.975,b+.25],[1,1.02],[1,1.36],[.975,2.02],[.88,2.26],[.66,top-.1],[.34,top-.02],[0,top]].map(([z,y])=>[rake?rake(y):x,y,z*w]));
 // The screen leans back from the hood to the front of the roof.
 const lean=y=>-2.5+.62*clamp((y-1.36)/1.1,0,1)+.04*clamp((1-y)/.5,0,1);
 return [
  egg(-3.62,.98,.02,.02),egg(-3.57,.98,.2,.24),egg(-3.42,.97,.34,.48),egg(-3.2,.97,.43,.72),
  rib(-2.88,[[0,.5],[.44,.51],[.74,.57],[.91,.76],[.97,1.02],[.95,1.26],[.87,1.36],[.72,1.43],[.52,1.48],[.27,1.51],[0,1.52]].map(([z,y])=>[-2.88,y,z])),
  cabin(-2.4,.49,1.13,2.47,lean),cabin(-1.56,.48,1.19),cabin(-1.28,.48,1.2),cabin(-.86,.48,1.2),cabin(.2,.48,1.2),cabin(1.26,.49,1.2),cabin(1.55,.55,1.18),
  rib(2.05,[[0,.7],[.42,.71],[.74,.79],[.93,.97],[1,1.22],[1,1.5],[.95,1.98],[.83,2.22],[.61,2.38],[.32,2.46],[0,2.48]].map(([z,y])=>[2.05,y,z*1.06])),
  egg(2.6,1.69,.76,.8,.88),egg(3.1,1.82,.57,.56,.9),egg(3.7,1.92,.43,.4,.9),egg(4.7,2.02,.32,.3,.92),egg(5.9,2.12,.24,.21,.95),egg(6.35,2.17,.19,.14)
 ]
}
// Average normals across shallow folds so the skin reads as curved metal.
function softNormals(g,fold=.62){
 const p=g.attributes.position,n=p.count,faces=[],at=new Map(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*500)).join();
 for(let i=0;i<n;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);const f=b.clone().cross(c),l=f.length()||1;faces.push({f,u:f.clone().divideScalar(l)});for(let j=0;j<3;j++){const k=key(i+j);at.has(k)?at.get(k).push(i/3):at.set(k,[i/3])}}
 const out=new Float32Array(n*3);
 for(let i=0;i<n;i++){const me=faces[i/3|0],v=new T.Vector3();for(const k of at.get(key(i)))if(faces[k].u.dot(me.u)>fold)v.add(faces[k].f);v.normalize();out.set([v.x,v.y,v.z],i*3)}
 g.setAttribute('normal',new T.BufferAttribute(out,3));return g
}
const hueyBall=new THREE.SphereGeometry(.5,12,8);
let hueySkin;const hueyGlass={};
function hueyMaterial(tint){
 if(!tint)return hueySkin??=new T.MeshStandardMaterial({vertexColors:true,roughness:.58,metalness:.12,side:T.DoubleSide});
 if(hueyGlass[tint])return hueyGlass[tint];
 const m=new T.MeshStandardMaterial({color:new T.Color(tint).convertSRGBToLinear(),roughness:.12,metalness:.1,transparent:true,opacity:.24,side:T.DoubleSide,depthWrite:false});
 // Clear head on, bright with sky at a glancing angle.
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\n float rim=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),2.6);\n gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.8,.9,.95),rim*.75);gl_FragColor.a=mix(gl_FragColor.a,.82,rim);')};
 return hueyGlass[tint]=m
}
// A pilot in the seat at that side of the pedestal, boots on the pedals, one hand on
// the cyclic and the other on the collective. The head turns on its own.
function aircrew(root,z,side){
 const p=person(0,0,{model:side>0?'pilot':'copilot'}),{J,head,torso,arms,legs}=p;p.root.name='Helicopter pilot';p.from=null;
 p.body.position.set(0,0,0);p.body.rotation.set(0,0,0);torso.rotation.set(.07,0,0);
 p.root.position.set(0,0,0);p.root.updateMatrixWorld(true);
 const down=new T.Vector3(0,-1,0),aim=v=>new T.Quaternion().setFromUnitVectors(down,v.clone().normalize());
 for(const [i,{arm,elbow,hand}] of arms.entries()){
  const s=i?1:-1,{thigh,knee,ankle}=legs[i];
  thigh.rotation.set(-1.55,0,s*.05);knee.rotation.set(.8,0,0);ankle.rotation.set(.4,0,0);
  const goal=torso.worldToLocal(new T.Vector3(...(s*side<0?[s*.25,J.hip+.07,.2]:[s*.05,J.hip+.17,.34]))).sub(arm.position),d=Math.min(goal.length(),J.upper+J.fore-.004),dir=goal.normalize();
  const along=(J.upper**2+d*d-J.fore**2)/(2*d),pole=new T.Vector3(s*.7,-.6,-.4).addScaledVector(dir,-dir.dot(new T.Vector3(s*.7,-.6,-.4))).normalize();
  const bend=dir.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,J.upper**2-along*along)));
  arm.quaternion.copy(aim(bend));elbow.quaternion.copy(arm.quaternion).invert().multiply(aim(dir.multiplyScalar(d).sub(bend)));hand.rotation.set(0,0,0)
 }
 root.add(p.root);p.root.position.set(-1.5,1.03-J.hip,z);p.root.rotation.y=-Math.PI/2;
 return {side,head,look(t){head.rotation.set(.04,side*(.12+.42*Math.sin(t*.55+side*1.3)*Math.sin(t*.31)),.05*Math.sin(t*.8+side))}}
}
function huey({wreck=false}={}){
 const crew=[],root=new T.Group(),boom=new T.Group(),door=new T.Group(),main=new T.Group(),tail=new T.Group(),C=hueyPaint;
 root.name=wreck?'Huey wreck':'Huey';root.add(boom,door,main);boom.add(tail);
 const ribs=hueyRibs(),scorch=sculpt(91),P=(x,y,z)=>new T.Vector3(x,y,z);
 // The wreck is burnt around the engine and its nose is stove in.
 const burn=p=>wreck?smooth(1.15-Math.hypot(p.x-1.3,p.y-2.4,p.z*.8)/1.8+.35*Math.sin(p.x*5+p.z*7)*Math.sin(p.y*6)):0;
 const warp=p=>{if(wreck){const k=smooth((-2.2-p.x)/1.3);p.x+=.3*k;p.y+=.1*k*Math.sin(p.z*5+1)-.06*k;p.z+=.09*k*Math.sin(p.y*6)+.05*Math.sin(p.x*4)*Math.sin(p.y*5);p.y-=.12*Math.exp(-((p.x-.4)**2)/.5)*smooth((p.y-1.9)/.6)}return p};
 const burnt=new T.Color(C.soot),mixed=new T.Color();
 const tone=(c,p)=>{const k=burn(p);return k>.02?mixed.set(c).lerp(burnt,k).getHex():c};
 const finish=(s,parent,mat)=>{
  const g=s.build();softNormals(g);const m=new T.Mesh(g,mat||hueyMaterial());m.castShadow=!mat;m.receiveShadow=!mat;if(mat)m.renderOrder=3;parent.add(m);return m
 };
 const pt=(i,k,side)=>{const [x,y,z]=ribs[i].rows[k];return warp(P(x,y,z*side))};
 const face=(s,a,b,c,d,color,side)=>{const mid=a.clone().add(c).multiplyScalar(.5),t=tone(color,mid);side>0?s.quad(a,b,c,d,t):s.quad(a,d,c,b,t)};
 const skin=sculpt(3),tailSkin=sculpt(4),clear=sculpt(5),green=sculpt(6),chin=sculpt(7);
 // One panel of skin: which rib gap and which row gap, on one side.
 const pane=(i,k,side)=>{
  if(i===4&&k>=5)return 'clear';                      // windscreen and quarter light
  if(i===5&&k===5)return 'clear';                     // crew door
  if(i===5&&(k===7||k===8))return 'green';            // roof lights
  if((i===2||i===3)&&(k===2||k===3))return 'chin';             // chin bubbles
  if((i===8||i===9)&&k>=3&&k<=6)return null;          // cargo doorway
  return 'skin'
 };
 for(const side of [-1,1])for(let i=0;i<ribs.length-1;i++)for(let k=0;k<10;k++){
  const kind=pane(i,k,side);if(!kind)continue;
  const p=[pt(i,k,side),pt(i,k+1,side),pt(i+1,k+1,side),pt(i+1,k,side)];
  if(kind!=='skin'){
   // Most of the glass did not survive the crash.
   if(wreck&&(kind==='clear'?(k*7+i*3+side)%4!==0:side>0))continue;
   face(kind==='clear'?clear:kind==='green'?green:chin,...p,0xffffff,side);continue
  }
  const nose=i<=3&&k>=5,walk=i>=6&&i<=11&&k>=8;
  const band=i===6&&k>=5;
  face(i>=14?tailSkin:skin,...p,band?C.white:nose||walk?C.black:k<=1&&i<13?C.shade:C.olive,side)
 }
 // Red centre of the roof stripe, and frames around the glass.
 const line=(list,w,color,s=skin)=>{for(let j=1;j<list.length;j++){const a=list[j-1],b=list[j];s.bar([a.x,a.y,a.z],[b.x,b.y,b.z],w,tone(color,a))}};
 const across=(i,j,t,k,side,out=.006)=>{const v=pt(i,k,side).lerp(pt(j,k,side),t);v.z+=out*side*(k<9);v.y+=k>6?out:0;return v};
 for(const side of [-1,1]){
  for(let k=5;k<10;k++){const a=across(6,7,.3,k,side,.012),b=across(6,7,.3,k+1,side,.012),c=across(6,7,.7,k+1,side,.012),d=across(6,7,.7,k,side,.012);face(skin,a,b,c,d,C.red,side)}
  line([5,6,7,8,9,10].map(k=>pt(4,k,side)),.05,C.black);
  line([pt(2,4,side),pt(3,4,side),pt(4,4,side),pt(4,3,side),pt(4,2,side),pt(3,2,side),pt(2,2,side),pt(2,4,side)],.03,C.shade);
  line([5,6,7,8,9,10].map(k=>pt(5,k,side)),.055,C.olive);
  line([pt(4,5,side),pt(5,5,side),pt(6,5,side)],.05,C.olive);line([pt(5,6,side),pt(6,6,side)],.045,C.olive);
  line([pt(4,6,side),pt(5,6,side)],.045,C.olive);
  line([pt(4,10,side),pt(5,10,side)],.07,C.olive);
  line([pt(5,7,side),pt(6,7,side)],.035,C.shade);line([pt(5,9,side),pt(6,9,side)],.035,C.shade);
  // Vent pane bar in the crew door, door seams and grab handles.
  line([pt(5,5,side).lerp(pt(6,5,side),.42),pt(5,6,side).lerp(pt(6,6,side),.28)],.03,C.black);
  for(const i of [6,7])line([1,2,3,4,5].map(k=>across(i,i+1,0,k,side)),.016,C.black);
  line([2,3,4,5].map(k=>across(5,6,.12,k,side)),.016,C.black);
  for(const i of [11,12,13])line([1,2,3,4,5,6,7].map(k=>across(i,i+1,0,k,side)),.014,C.shade);
  line([8,9,10].map(i=>across(i,i,0,3,side,.02)),.05,C.black);line([8,9,10,11,12].map(i=>across(i,i,0,7,side,.03)),.045,C.shade);
  for(const i of [8,10])line([3,4,5,6,7].map(k=>pt(i,k,side)),.05,C.shade);
  const h=across(6,7,.4,4,side,.03);skin.box(h.x,h.y+.1,h.z,.16,.035,.03,C.iron);
  skin.box(1.75,1.2,side*1.13,.24,.2,.03,C.shade);skin.box(1.8,1.75,side*1.1,.18,.14,.03,C.shade);
  // Landing lights, position lights and the pitot over the cabin.
  skin.geo(hueyBall,1.4,2.36,side*.98,.1,.08,.08,side>0?0xe23a2c:0x3fbf6a)
 }
 // Cabin: floor, rear bulkhead, transmission wall, troop bench and crew.
 {
  const s=skin,at=(x,y,z,w,h,d,c,rx,ry,rz)=>s.box(x,y,z,w,h,d,tone(c,P(x,y,z)),rx,ry,rz);
  at(-.5,.58,0,3.5,.05,1.96,0x4a4d42);for(let i=0;i<9;i++)at(-.7+i*.24,.612,0,.03,.015,2,0x6d7164);
  at(1.24,1.4,0,.06,1.7,2.16,C.cabin);at(-.35,2.38,0,3.2,.04,1.5,C.cabin);
  for(const q of [-.75,-.25,.25,.75]){at(1.2,1.5,q,.03,1.3,.03,0x6f7663);at(1.04,.98,q,.42,.07,.46,C.seat);at(1.19,1.34,q,.06,.6,.46,C.seat,0,0,-.08)}
  for(const q of [-1,1])for(const x of [.86,1.18])s.bar([x,.6,q*.95],[x,.95,q*.95],.03,C.steel);
  // Panel shroud, pedestal and two armoured seats.
  at(-2.62,1.26,0,.3,.4,1.5,C.black);at(-2.46,1.24,0,.03,.3,1.36,0x15181a);
  for(let i=0;i<9;i++)s.geo(sceneryRod,-2.435,1.2+(i%2)*.11,-.56+i*.14,.09,.02,.09,i%3?0x9fb0a4:0xd6a63c,0,0,Math.PI/2);
  at(-2.1,.86,0,.62,.5,.3,C.black);
  for(const q of [-1,1]){
   const z=q*.56;at(-1.58,.9,z,.5,.12,.5,C.seat);at(-1.34,1.32,z,.09,.86,.52,0x53584a,0,0,-.1);for(const e of [-1,1])at(-1.5,1.14,z+e*.28,.42,.4,.04,0x53584a);
   s.bar([-1.98,.62,z],[-2.02,1.08,z],.035,C.black);
   if(!wreck){
    s.bar([-2.02,1.08,z],[-1.84,1.22,z+q*.04],.03,C.black);s.bar([-1.3,.86,z-q*.25],[-1.72,1.11,z-q*.25],.03,C.black);
    crew.push(aircrew(root,z,q))
   }
  }
 }
 // Transmission fairing and engine cowl on the roof.
 {
  const ring=(x,w,h,y)=>Array.from({length:18},(_,i)=>{const a=i*Math.PI/9;return warp(P(x,y+h*Math.cos(a),w*Math.sin(a)))});
  const cowl=[[-1.12,.05,.04,2.5],[-1.05,.26,.16,2.5],[-.82,.47,.33,2.5],[-.45,.6,.47,2.5],[.1,.64,.53,2.5],[.55,.6,.54,2.52],[1.3,.52,.5,2.56],[2.05,.42,.41,2.6],[2.3,.35,.34,2.62]].map(v=>ring(...v));
  for(let i=1;i<cowl.length;i++)for(let j=0;j<18;j++){const a=cowl[i-1][j],b=cowl[i][j],c=cowl[i][(j+1)%18],d=cowl[i-1][(j+1)%18];skin.quad(a,b,c,d,tone(i>=8?C.iron:C.olive,a))}
  const pipe=[[2.3,.3,.29,2.63],[2.62,.27,.26,2.66],[2.62,.22,.21,2.66],[2.2,.2,.19,2.63]].map(v=>ring(...v));
  for(let i=1;i<4;i++)for(let j=0;j<18;j++)skin.quad(pipe[i-1][j],pipe[i][j],pipe[i][(j+1)%18],pipe[i-1][(j+1)%18],i>1?0x12100f:0x5d4f45);
  for(const q of [-1,1]){
   skin.box(.42,2.66,q*.585,.42,.36,.05,tone(0x191b17,P(.42,2.66,q*.6)));for(let i=0;i<6;i++)skin.box(.42,2.52+i*.056,q*.615,.4,.018,.04,tone(0x5c6146,P(.42,2.6,q*.6)),q*.5);
   for(const x of [.95,1.4])skin.box(x,2.64,q*(.565-.07*(x-.9)),.3,.24,.03,tone(C.shade,P(x,2.6,q*.5)));
   for(let i=0;i<5;i++)skin.box(.85+i*.13,2.985-.012*i,q*.24,.05,.02,.2,tone(C.black,P(1,2.9,q*.3)),q*.52)
  }
  skin.rod(1.86,3.03,0,.12,.07,C.iron);skin.geo(hueyBall,1.86,3.1,0,.12,.17,.12,0xe5301f);
  skin.bar([-1.3,2.5,.35],[-1.42,2.74,.35],.03,C.steel);skin.bar([-1.42,2.74,.35],[-1.72,2.74,.35],.026,C.steel);
  if(!wreck)skin.bar([-3.35,1.28,0],[-3.75,1.42,0],.025,C.steel);
  skin.bar([-.2,.5,.0],[-.35,.22,0],.03,C.black)
 }
 // Skids hang from two arched cross tubes.
 for(const x of [-1.35,.95]){
  const arch=[[-1.27,.09],[-1.18,.3],[-.92,.5],[-.45,.56],[.45,.56],[.92,.5],[1.18,.3],[1.27,.09]];
  if(!wreck||x>0)for(let i=1;i<arch.length;i++)skin.bar([x,arch[i-1][1],arch[i-1][0]],[x,arch[i][1],arch[i][0]],.085,C.shade)
 }
 for(const q of [-1,1]){
  if(wreck&&q>0)continue;
  const t=[[2,.075],[-1.95,.075],[-2.25,.12],[-2.45,.24],[-2.52,.36]];for(let i=1;i<t.length;i++)skin.bar([t[i-1][0],t[i-1][1],q*1.27],[t[i][0],t[i][1],q*1.27],.105,C.iron);
  for(const x of [-1.35,.95])skin.box(x,.12,q*1.27,.26,.1,.14,C.shade)
 }
 finish(skin,root);finish(clear,root,hueyMaterial(0xa9c7cc));finish(green,root,hueyMaterial(0x2f9a78));finish(chin,root,hueyMaterial(0x6d8488));
 // Sliding cargo doors: the same curve as the skin, held just outside it.
 for(const side of [-1,1]){
  if(wreck&&side>0)continue;
  const s=sculpt(12),glass=sculpt(13),row=(x,k)=>{const [, y,z]=ribs[9].rows[k];return warp(P(x,y,(z+.045)*side))};
  const xs=[-.86,-.7,-.02,.2,.42,1.1,1.26],win=i=>i===1||i===4;
  // Rows run floor, belt, sill, window top, rail. Windows start above the sill.
  for(let i=0;i<6;i++)for(let k=3;k<7;k++){
   const p=[row(xs[i],k),row(xs[i],k+1),row(xs[i+1],k+1),row(xs[i+1],k)];
   if(k===5&&win(i)){if(!wreck||i===1)face(glass,...p,0xffffff,side);line([...p,p[0]],.045,C.black,s);continue}
   face(s,...p,C.olive,side)
  }
  for(const x of [-.86,1.26])line([3,4,5,6,7].map(k=>row(x,k)),.03,C.shade,s);
  line([row(-.86,3),row(1.26,3)],.04,C.shade,s);line([row(-.86,7),row(1.26,7)],.05,C.shade,s);line([row(.2,3),row(.2,4),row(.2,5)],.014,C.shade,s);
  const h=row(-.76,4);s.box(h.x,h.y+.16,h.z+.03*side,.05,.2,.035,C.iron);
  const g=new T.Group();door.add(g);finish(s,g);finish(glass,g,hueyMaterial(0xa9c7cc))
 }
 // Tail boom, swept fin, tailplane and tail rotor.
 {
  const s=tailSkin,foil=(x,y,len,w)=>[[-.5,0],[-.32,.8],[0,1],[.5,.12],[.5,-.12],[0,-1],[-.32,-.8]].map(([a,b])=>P(x+a*len,y,b*w));
  s.loft([foil(5.95,2.2,1.15,.1),foil(6.3,2.75,.86,.085),foil(6.72,3.4,.72,.07),foil(6.98,3.82,.62,.06),foil(7.03,3.9,.42,.04)],(i)=>i===3?C.white:C.olive,true,0);
  s.loft([foil(6.735,3.44,.725,.076),foil(6.85,3.62,.69,.072)],()=>C.red,false,0);
  s.loft([foil(6.25,1.98,.7,.05),foil(6.45,1.72,.32,.03)],()=>C.olive,true,0);s.bar([6.45,1.85,0],[7.1,1.78,0],.035,C.steel);
  const wing=(z,len)=>[[-.5,0],[-.25,.05],[.5,.01],[.5,-.01],[-.25,-.05]].map(([a,b])=>P(5.15+a*len+.1*Math.abs(z),2.06+b,z));
  for(const q of [-1,1])s.loft([.18,.62,.98,1.06,1.16,1.24,1.42].map(z=>q>0?wing(z,.62-.07*z):wing(-z,.62-.07*z).reverse()),i=>[0,C.olive,C.olive,C.white,C.red,C.white,C.olive][i]??C.olive,true,0);
  s.box(5.05,2.05,.245,.55,.08,.012,C.red,0,-.055,.08);
  s.geo(hueyBall,6.95,3.62,.13,.24,.24,.2,C.steel);s.rod(6.95,3.62,.24,.07,.22,C.steel,Math.PI/2);
  finish(s,boom);
  // Unit name on both sides of the boom.
  if(typeof document!=='undefined'&&document.createElement){
   const c=document.createElement('canvas');c.width=512;c.height=80;const g=c.getContext('2d');if(g?.fillText){g.font='bold 60px "Arial Narrow", Arial';g.textAlign='center';g.fillStyle='#14160f';g.fillText('TEXAS  RESCUE',256,60,500)}
   const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.anisotropy=4;
   for(const q of [-1,1]){const m=new T.Mesh(new T.PlaneGeometry(1.55,.24),new T.MeshStandardMaterial({map,transparent:true,roughness:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));m.position.set(4.25,1.98,q*.392);m.rotation.y=q>0?.09:Math.PI-.09;boom.add(m)}
  }
  tail.position.set(6.95,3.62,.36);
  const t=sculpt(15);t.rod(0,0,0,.13,.1,C.steel,Math.PI/2);for(const q of [-1,1]){t.box(q*.16,0,0,.24,.07,.05,C.steel);t.box(q*.64,0,0,.78,.13,.03,C.iron);t.box(q*.97,0,0,.13,.132,.033,C.orange)}finish(t,tail)
 }
 // Two blades, the stabilizer bar set across them, mast and pitch links.
 {
  const mast=sculpt(17);mast.rod(-.18,3.2,0,.13,.62,C.steel);mast.rod(-.18,2.99,0,.34,.1,C.iron);mast.rod(-.18,3.12,0,.27,.05,C.steel);
  for(const q of [-1,1]){mast.bar([-.18+q*.15,3.02,.05*q],[-.18+q*.2,3.5,.12*q],.028,C.steel);mast.bar([-.18,3.02,q*.15],[-.18,3.42,q*.2],.025,C.steel)}
  finish(mast,root);main.position.set(-.18,3.52,0);
  const r=sculpt(18);r.box(0,0,0,.5,.13,.2,C.steel);r.rod(0,.1,0,.14,.12,C.iron);
  for(const q of [-1,1]){
   r.box(q*.46,0,0,.6,.1,.17,C.steel);r.box(q*.78,0,0,.18,.075,.36,C.steel);
   // Blades droop at rest and lift under load. Each is a thin foil.
   const foil=x=>[[-.2,0],[-.1,.03],[.2,.004],[.2,-.004],[-.1,-.022]].map(([a,b])=>P(q*x,b+.012*x*(wreck?-1:1),a*q));
   r.loft([.72,2.6,4.6,5.5,5.53,5.92].map(foil).map(v=>q>0?v:v.reverse()),i=>i===5?C.orange:C.iron,true,0);
   r.bar([0,.17,0],[.0,.17,q*1.35],.034,C.steel);r.bar([0,.17,q*1.32],[0,.17,q*1.58],.075,C.steel);r.box(0,.17,q*1.62,.08,.08,.05,C.black)
  }
  if(!wreck)finish(r,main);
  else{
   // One blade snapped off, the other folded down to the ground.
   const b=sculpt(19);b.box(0,0,0,.5,.13,.2,C.steel);b.box(.5,0,0,.6,.1,.17,C.steel);b.box(-.45,0,0,.5,.1,.17,C.steel);
   b.box(-.95,-.05,0,.7,.05,.4,C.iron,.2,0,.12);b.box(1.75,-.12,0,2,.05,.4,C.iron,0,0,-.13);b.box(3.5,-.7,.1,1.7,.05,.4,C.iron,.3,.1,-.55);b.box(4.7,-1.4,.2,1,.05,.4,C.orange,.5,.1,-.5);
   b.bar([0,.17,-1.2],[0,.17,.4],.034,C.steel);finish(b,main)
  }
 }
 if(!wreck){
  const disk=new T.Mesh(new T.CircleGeometry(5.9,64),new T.MeshBasicMaterial({transparent:true,opacity:.06,color:0x403d33,side:T.DoubleSide,depthWrite:false}));
  disk.rotation.x=-Math.PI/2;disk.position.y=.04;main.add(disk);
  const lamp=new T.Mesh(hueyBall,new T.MeshStandardMaterial({color:0xfffaca,emissive:0xffd278}));lamp.scale.set(.2,.14,.2);lamp.position.set(-2.2,.47,0);root.add(lamp)
 }
 return {root,boom,door,main,tail,crew}
}
