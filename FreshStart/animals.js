'use strict';
// Livestock and dogs. Muscle and bone are laid out as rounded cones and
// ellipsoids, blended into one skin, then meshed once per part and shared.
// Prims: ['e',x,y,z,rx,ry,rz,blend] or ['c',x,y,z,r,x2,y2,z2,r2,blend].
function skinField(prims){
 return (x,y,z)=>{
  let d=9;
  for(const p of prims){
   let q,k;
   if(p[0]==='e'){
    const a=(x-p[1])/p[4],b=(y-p[2])/p[5],c=(z-p[3])/p[6],l=Math.sqrt(a*a+b*b+c*c),m=Math.sqrt(a*a/p[4]/p[4]+b*b/p[5]/p[5]+c*c/p[6]/p[6]);
    q=m>1e-6?l*(l-1)/m:-Math.min(p[4],p[5],p[6]);k=p[7]
   }else{
    const bx=p[5]-p[1],by=p[6]-p[2],bz=p[7]-p[3],ax=x-p[1],ay=y-p[2],az=z-p[3],t=clamp((ax*bx+ay*by+az*bz)/(bx*bx+by*by+bz*bz),0,1);
    q=Math.hypot(ax-bx*t,ay-by*t,az-bz*t)-(p[4]+(p[8]-p[4])*t);k=p[9]
   }
   k??=.05;const h=Math.max(k-Math.abs(d-q),0)/k;d=Math.min(d,q)-h*h*k*.25
  }
  return d
 }
}
const skins=new Map();
// Surface nets: one vertex in every cell the skin passes through.
function skin(key,prims,step,paint,ruffle=0){
 if(skins.has(key))return skins.get(key);
 const lo=[9,9,9],hi=[-9,-9,-9],grow=(p,r)=>p.forEach((v,i)=>{lo[i]=Math.min(lo[i],v-r[i]);hi[i]=Math.max(hi[i],v+r[i])});
 for(const p of prims)if(p[0]==='e')grow(p.slice(1,4),p.slice(4,7));else{grow(p.slice(1,4),[p[4],p[4],p[4]]);grow(p.slice(5,8),[p[8],p[8],p[8]])}
 const n=lo.map((v,i)=>Math.ceil((hi[i]-v)/step)+4),o=lo.map(v=>v-1.5*step),base=skinField(prims);
 const wave=(x,y,z)=>Math.sin(x*61+3*Math.sin(z*23))*Math.sin(z*47+y*21)*Math.sin(y*58+x*13),field=ruffle?(x,y,z)=>base(x,y,z)+ruffle*wave(x,y,z):base;
 const at=(i,j,k)=>i+n[0]*(j+n[1]*k),v=new Float32Array(n[0]*n[1]*n[2]);
 for(let k=0;k<n[2];k++)for(let j=0;j<n[1];j++)for(let i=0;i<n[0];i++)v[at(i,j,k)]=field(o[0]+i*step,o[1]+j*step,o[2]+k*step);
 const cell=new Int32Array(v.length).fill(-1),pos=[],nor=[],rgb=[],ids=[],tone=new T.Color(),tones=new Map();
 for(let k=0;k<n[2]-1;k++)for(let j=0;j<n[1]-1;j++)for(let i=0;i<n[0]-1;i++){
  let c=0,x=0,y=0,z=0;
  for(let e=0;e<12;e++){
   // Edges in x, y then z, four of each.
   const ax=e>>2,u=e&1,w=e>>1&1,a=ax===0?[0,u,w]:ax===1?[u,0,w]:[u,w,0],b=a.slice();b[ax]=1;
   const p=v[at(i+a[0],j+a[1],k+a[2])],q=v[at(i+b[0],j+b[1],k+b[2])];
   if(p<0===q<0)continue;
   const t=p/(p-q);x+=a[0]+(b[0]-a[0])*t;y+=a[1]+(b[1]-a[1])*t;z+=a[2]+(b[2]-a[2])*t;c++
  }
  if(!c)continue;
  const px=o[0]+(i+x/c)*step,py=o[1]+(j+y/c)*step,pz=o[2]+(k+z/c)*step,h=step*.6;
  const g=[field(px+h,py,pz)-field(px-h,py,pz),field(px,py+h,pz)-field(px,py-h,pz),field(px,py,pz+h)-field(px,py,pz-h)],l=Math.hypot(...g)||1;
  cell[at(i,j,k)]=pos.length/3;pos.push(px,py,pz);nor.push(g[0]/l,g[1]/l,g[2]/l);
  let hex=paint(px,py,pz,g[1]/l,g[0]/l),shade=1;if(Array.isArray(hex))[hex,shade]=hex;
  if(!tones.has(hex))tones.set(hex,tone.setHex(hex).convertSRGBToLinear().toArray());
  shade*=.93+.14*terrainNoise(px*90+7,pz*90+py*70,2,3);rgb.push(...tones.get(hex).map(f=>f*shade))
 }
 for(let k=1;k<n[2]-1;k++)for(let j=1;j<n[1]-1;j++)for(let i=1;i<n[0]-1;i++){
  const p=v[at(i,j,k)]<0;
  for(const [q,a,b,c,d] of [[v[at(i+1,j,k)],[0,-1,-1],[0,0,-1],[0,0,0],[0,-1,0]],[v[at(i,j+1,k)],[-1,0,-1],[-1,0,0],[0,0,0],[0,0,-1]],[v[at(i,j,k+1)],[-1,-1,0],[0,-1,0],[0,0,0],[-1,0,0]]]){
   if(q<0===p)continue;
   const f=[a,b,c,d].map(([x,y,z])=>cell[at(i+x,j+y,k+z)]);if(!p)f.reverse();ids.push(f[0],f[1],f[2],f[0],f[2],f[3])
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(ids);
 g.userData.flank=(y,z)=>{let a=0,b=.4;for(let i=0;i<24;i++){const m=(a+b)/2;if(field(m,y,z)<0)a=m;else b=m}return a};
 skins.set(key,g);return g
}
let hideMaterial;
function skinMesh(parent,g){
 hideMaterial??=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide});
 const m=new T.Mesh(g,hideMaterial);m.castShadow=m.receiveShadow=true;parent.add(m);return m
}
// Keep the part of a skin on the open side of each plane and close every cut
// with a ragged, recessed wound. Points stay in the skin's own space.
function sliceSkin(source,planes){
 const {position,normal,color}=source.attributes,ids=source.index?.array,n=ids?ids.length:position.count,read=(a,i)=>new T.Vector3().fromBufferAttribute(a,i);
 let tris=Array.from({length:n},(_,k)=>{const i=ids?ids[k]:k;return {p:read(position,i),n:read(normal,i),c:read(color,i)}});
 const deep=new T.Vector3(.1,.006,.005),raw=new T.Vector3(.33,.022,.016);
 for(const [o,axis] of planes){
  const kept=[],rim=[],gap=v=>v.p.clone().sub(o).dot(axis);
  for(let i=0;i<tris.length;i+=3){
   const face=[],ends=[];
   for(let j=0;j<3;j++){
    const a=tris[i+j],b=tris[i+(j+1)%3],da=gap(a),db=gap(b);
    if(da>=0)face.push(a);
    if(da>=0!==db>=0){
     const k=da/(da-db),q={p:a.p.clone().lerp(b.p,k),n:a.n.clone().lerp(b.n,k),c:a.c.clone().lerp(b.c,k)};
     q.p.addScaledVector(axis,.03*Math.sin(41*q.p.x+29*q.p.y)*Math.cos(37*q.p.z-17*q.p.y));face.push(q);ends.push(q)
    }
   }
   if(ends.length===2)rim.push(...ends);
   for(let j=2;j<face.length;j++)kept.push(face[0],face[j-1],face[j])
  }
  if(rim.length&&kept.length){
   const mid=rim.reduce((s,v)=>s.add(v.p),new T.Vector3()).multiplyScalar(1/rim.length),out=axis.clone().negate();
   const wound=(p,c)=>({p,n:out,c});
   for(let i=0;i<rim.length;i+=2){
    // Two rings: raw muscle at the edge, darker toward the middle.
    const [a,b]=[rim[i],rim[i+1]].map(v=>v.p),lump=p=>p.clone().lerp(mid,.45).addScaledVector(axis,.02+.03*Math.sin(53*p.x+61*p.y+47*p.z)),A=lump(a),B=lump(b);
    kept.push(wound(b,raw),wound(a,raw),wound(A,deep),wound(b,raw),wound(A,deep),wound(B,deep),wound(B,deep),wound(A,deep),wound(mid.clone().addScaledVector(axis,.05),raw))
   }
   for(const v of kept)if(!v.stained){const d=gap(v);if(d<.13&&v.n!==out){v.stained=true;v.c=v.c.clone().lerp(raw,.85*(1-d/.13))}}
  }
  tris=kept
 }
 const g=new T.BufferGeometry();
 for(const [name,key] of [['position','p'],['normal','n'],['color','c']])g.setAttribute(name,new T.Float32BufferAttribute(tris.flatMap(v=>v[key].toArray()),3));
 return g
}
// Throw one piece of an animal. Parts are [geometry, matrix, material].
function flingPiece(parts,p,power,region){
 const m=new T.Group(),bounds=new T.Box3(),contact=[];
 for(const [g,matrix,material] of parts){
  if(!g.attributes.position.count)continue;
  const o=new T.Mesh(g.clone().applyMatrix4(matrix),material.clone());o.castShadow=true;m.add(o);bounds.expandByObject(o)
 }
 if(!m.children.length)return;
 const center=bounds.getCenter(V(0,0)),total=m.children.reduce((s,o)=>s+o.geometry.attributes.position.count,0),stride=Math.ceil(total/160);
 for(const o of m.children){
  o.geometry.translate(-center.x,-center.y,-center.z);const a=o.geometry.attributes.position;
  for(let i=0;i<a.count;i+=stride)contact.push(new T.Vector3().fromBufferAttribute(a,i))
 }
 m.position.copy(center);scene.add(m);fogObject(m);
 const away=center.clone().sub(p);away.y=0;if(away.lengthSq()<.01)away.set(Math.random()-.5,0,Math.random()-.5);
 const a=Math.atan2(away.x,away.z)+(Math.random()-.5)*1.1,s=power*(.75+.6*Math.random());
 effects.push({m,region,contact,debris:true,ttl:7,v:V(Math.sin(a)*s,Math.cos(a)*s,power*(.9+.7*Math.random())),spin:V((Math.random()-.5)*9,(Math.random()-.5)*7,(Math.random()-.5)*9)});
 return m
}
// Blown apart: the trunk in two halves, the rest at the joints. Limbs are taken as they stand.
function burst(root,trunk,limbs,p,power,axis='z'){
 root.updateMatrixWorld(true);root.visible=false;
 const out=new T.Vector3(),at=new T.Vector3();trunk.geometry.computeBoundingBox();trunk.geometry.boundingBox.getCenter(at);out[axis]=1;
 const fling=(parts,k,name)=>{const m=flingPiece(parts,p,k,name);if(m)spray(m.position,false,.3+.3*Math.min(1,power-2.5),p)};
 for(const limb of limbs){const parts=[];limb.traverse(m=>{if(m.isMesh)parts.push([m.geometry,m.matrixWorld,m.material])});fling(parts,power*1.25,'shin')}
 for(const q of [-1,1])fling([[sliceSkin(trunk.geometry,[[at,out.clone().multiplyScalar(q)]]),trunk.matrixWorld,trunk.material]],power*.75,'chest');
 spray(trunk.localToWorld(at.clone()),false,1,p)
}
// Puts an animal on the list that clicks, bullets and blasts look through. It takes this many
// bullets, or one blast. `hurt` hears about the ones that do not finish it.
function quarry(root,body,label,size,aimHeight,die,bullets=1,hurt){
 const t={p:root.position,root,hp:bullets,max:bullets,aimHeight,size,label,wild:true};
 t.awebo={body,kill(source,blast){
  if(!t.hp)return;
  const from=source||t.p.clone().add(V(1,0));
  if(!blast&&--t.hp){if(!kids)spray(body.getWorldPosition(V(0,0)),false,.35,from);return hurt?.(from)}
  t.hp=0;die(from,!!blast)
 }};
 awebos.push(t);return t
}
const both=list=>list.flatMap(p=>{const q=p.slice();q[1]=-q[1];if(p[0]==='c')q[5]=-q[5];return [p,q]});
// A tapering horn, ear or tail switch along a curve.
function taper(s,points,radii,color,flat=1){
 const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),n=(points.length-1)*4,side=new T.Vector3(0,0,1),rings=[];
 for(let i=0;i<=n;i++){
  const t=i/n,p=curve.getPoint(t),d=curve.getTangent(t),a=d.clone().cross(side).normalize(),b=d.clone().cross(a).normalize(),k=t*(radii.length-1),j=Math.min(radii.length-2,Math.floor(k)),r=radii[j]+(radii[j+1]-radii[j])*(k-j);
  rings.push(Array.from({length:9},(_,q)=>{const w=q*2*Math.PI/9;return p.clone().addScaledVector(a,r*Math.cos(w)).addScaledVector(b,r*flat*Math.sin(w))}))
 }
 s.loft(rings,(i,j)=>typeof color==='function'?color(i/n,j):color,true,.02)
}
// ---------------------------------------------------------------- Longhorn
function ranchCow(x,z,yaw,hide){
 const cow=new T.Group(),head=new T.Group(),tail=new T.Group(),legs=[];
 scene.add(cow);cow.position.set(x,0,z);cow.rotation.y=yaw;cow.name='Cow';
 cow.add(head,tail);head.position.set(0,1.13,.62);tail.position.set(0,1.34,-1.01);
 const cream=0xf0e2c4,hoof=0x33241d,pink=0xc58f78,dark=shadeHex(hide,.62),lite=shadeHex(hide,1.22);
 // Broad paint patches break along the flanks, never quite mirrored.
 const patch=(x,y,z)=>terrainNoise(z*1.6+hide%7,y*1.9+(x>0?4.7:0),1,hide%11)+.22*terrainNoise(z*6,y*6+x*3,1,2);
 const coat=(x,y,z,up)=>{const k=patch(x,y,z);if(y<.74&&z<-.18&&z>-.66&&Math.abs(x)<.2)return pink;return k>.72||y<.72+.1*Math.sin(z*7)&&up<-.2?cream:[k>.68?lite:up<-.35?dark:hide,.92+.14*up]};
 skinMesh(cow,skin('cow'+hide,[
  ['e',0,1.03,-.1,.385,.4,.66,.1],['e',0,1.12,-.6,.31,.33,.36,.12],['e',0,1.05,.42,.31,.4,.33,.12],['e',0,.8,.62,.13,.17,.2,.1],
  ['c',0,1.36,-.86,.075,0,1.4,.3,.09,.12],['e',0,1.4,.36,.1,.1,.2,.1],['c',0,1.2,.52,.24,0,1.24,.72,.21,.12],['e',0,1.3,-.95,.1,.11,.1,.08],
  ...both([['e',.23,1.31,-.55,.075,.07,.1,.09],['e',.12,1.27,-.95,.06,.07,.07,.06],['e',.24,1.07,.44,.09,.3,.2,.09],['e',.19,.95,-.76,.14,.34,.24,.1],['e',.2,.86,.52,.1,.17,.13,.08]]),
  ['e',0,.7,-.4,.15,.12,.17,.05],...both([['c',.06,.63,-.34,.022,.065,.565,-.34,.016,.02],['c',.06,.63,-.46,.022,.065,.57,-.46,.016,.02]])
 ],.039,coat));
 const face=(x,y,z,up,s)=>{
  if(y<.17&&z>.79)return z>.9||y<.03?0x8a6458:pink;
  if(Math.abs(x)<.055+.03*Math.sin(z*19)&&up>-.2&&z>.42)return cream;
  return z<.35?coat(x,y+1.13,z+.62,up):[up<-.3?dark:hide,.94+.12*up]
 };
 const {flank}=skinMesh(head,skin('cow head'+hide,[
  // A broad skull: wide poll and brow, heavy cheeks, and a square muzzle.
  ['c',0,.09,-.08,.26,0,.3,.34,.185,.1],['e',0,-.06,.1,.06,.2,.22,.08],['e',0,.09,.32,.07,.15,.15,.07],['e',0,.38,.44,.175,.11,.12,.07],['e',0,.34,.54,.172,.13,.15,.06],
  ['c',0,.31,.58,.142,0,.14,.85,.108,.06],['e',0,.105,.9,.13,.082,.066,.04],['c',0,.2,.55,.125,0,.05,.82,.075,.05],
  ...both([['e',.13,.395,.57,.055,.045,.065,.04],['e',.125,.23,.54,.06,.095,.11,.05],['e',.08,.13,.93,.04,.036,.03,.02]])
 ],.024,face)).geometry.userData;
 const s=sculpt(hide%50+3);
 for(const q of [-1,1]){
  animalEye(head,q,flank(.335,.625)-.004,.335,.625,1.12,.037,hide,true);
  // Long horns sweep out, forward, then up to dark tips.
  taper(s,[[q*.11,.44,.44],[q*.28,.46,.45],[q*.5,.45,.54],[q*.68,.58,.6],[q*.76,.78,.56]],[.056,.05,.04,.027,.006],t=>t>.86?0x3b2d24:t>.62?0xb59a72:0xe2d2ac);
  taper(s,[[q*.15,.36,.43],[q*.24,.35,.4],[q*.34,.31,.39],[q*.4,.27,.4]],[.026,.066,.053,.006],(t,j)=>j>2&&j<7?hide:pink,.35);
  s.geo(sceneryBall,q*.072,.12,.968,.021,.015,.012,0x2a1b18);
  s.box(q*.2,.3,.39,.012,.05,.04,0xe0a93b)
 }
 for(let i=0;i<11;i++)s.geo(leaf,(s.roll()-.5)*.17,.47+.03*s.roll(),.5+.07*s.roll(),.035,.13,.035,i%3?hide:lite,1.9+.5*s.roll(),(s.roll()-.5)*1.4,0);
 s.mesh(head);
 const t=sculpt(8);taper(t,[[0,0,0],[0,-.1,-.1],[0,-.42,-.12],[0,-.68,-.1]],[.044,.036,.026,.022],hide);for(let i=0;i<12;i++){const a=i*2.4;t.geo(leaf,.022*Math.sin(a),-.8-.05*s.roll(),-.1+.022*Math.cos(a),.05,.3,.05,i%3?dark:cream,.12*Math.cos(a),0,-.12*Math.sin(a))}t.mesh(tail);
 for(const q of [-1,1])for(const f of [1,-1]){
  const leg=new T.Group();legs.push(leg);cow.add(leg);leg.position.set(q*.205,.87,f>0?.52:-.74);
  const ground=y=>y-.87,stock=(x,y,z,up)=>y<-.77?hoof:y<-.44?[cream,y<-.7?.85:1]:coat(q*.2+x,y+.87,z+(f>0?.52:-.74),up);
  // The shin hangs from its own joint, so the leg can fold when the animal drops.
  const shin=new T.Group(),bend=f>0?[-.42,.018]:[-.38,-.1],whole=f>0?[['c',0,.1,-.01,.125,0,-.22,.0,.082,.05],['c',0,-.2,0,.08,0,-.4,.015,.06,.04],['e',0,-.42,.02,.062,.07,.066,.04],['c',0,-.45,.012,.05,0,-.68,.002,.042,.03],['e',0,-.7,.004,.055,.05,.056,.03],['c',0,-.7,.005,.048,0,-.78,.04,.052,.03],...both([['c',.03,-.79,.045,.044,.034,-.825,.062,.05,.012]])]:
   [['c',0,.12,-.02,.15,0,-.12,.06,.115,.07],['c',0,-.1,.05,.11,0,-.36,-.09,.058,.05],['e',0,-.38,-.105,.055,.075,.062,.04],['c',0,-.42,-.095,.05,0,-.68,-.05,.043,.03],['e',0,-.7,-.045,.055,.05,.056,.03],['c',0,-.7,-.045,.048,0,-.78,-.01,.052,.03],...both([['c',.03,-.79,-.005,.044,.034,-.825,.012,.05,.012]])];
  // Both halves carry the joint itself. Everything past it belongs to the shin.
  const joint=2,high=whole.slice(0,joint+1),low=whole.slice(joint);
  skinMesh(leg,skin('cow thigh'+f+hide,high,.024,stock));
  leg.add(shin);shin.position.set(0,bend[0],bend[1]);leg.shin=shin;
  skinMesh(shin,skin('cow shin'+f+hide,low,.024,stock)).position.set(0,-bend[0],-bend[1])
 }
 function tick(t){
  const pace=t*.57+yaw,step=.47*Math.sin(pace);
  cow.position.set(x+step*Math.sin(yaw),0,z+step*Math.cos(yaw));
  head.rotation.x=.62+.6*Math.sin(t*.81+x)+.03*Math.sin(t*6);
  head.rotation.y=.25*Math.sin(t*.69);
  tail.rotation.z=.45*Math.sin(3*t)*Math.cos(.68*t);
  legs.forEach((p,i)=>p.rotation.x=(i===0||i===3?1:-1)*.17*Math.cos(pace)*Math.sin(4*t))
 }
 // Knees buckle, the hindquarters go, and the weight rolls onto one side. The
 // head and legs arrive late and settle on their own.
 let from;
 tick.fall=(t,side=1)=>{
  from??={head:head.quaternion.clone(),legs:legs.map(p=>p.rotation.x),tail:tail.rotation.z};
  const e=(a,b)=>smooth((t-a)/(b-a)),drop=(a,b)=>clamp((t-a)/(b-a),0,1)**2,ring=(at,rate,f)=>t<at?0:Math.exp(-rate*(t-at))*Math.sin(f*(t-at));
  const knees=e(0,.36),hips=e(.2,.62),roll=drop(.42,1.02),slack=e(.3,1.15),shake=ring(1.02,5,17);
  cow.rotation.order='YXZ';
  cow.rotation.z=side*(1.47*roll-.07*Math.abs(shake));cow.rotation.x=.24*knees*(1-hips);
  cow.position.y=(-.34*knees-.12*hips)*(1-roll)+.36*roll+.02*Math.abs(shake);
  legs.forEach((leg,i)=>{
   const front=i%2===0,upper=(i<2?-1:1)===side,k=front?knees:hips;
   const folded=front?[-.62,1.75]:[-.75,1.25],limp=front?(upper?[-.62,.75]:[-.2,.3]):(upper?[.02,.55]:[.3,.24]);
   leg.rotation.x=from.legs[i]*(1-k)+k*(folded[0]+(limp[0]-folded[0])*roll)+(upper?.2:.07)*shake;
   leg.shin.rotation.x=k*(folded[1]+(limp[1]-folded[1])*roll)-(upper?.3:.1)*shake;
   leg.rotation.z=-side*(upper?.33:.09)*e(.8,1.2)-side*(upper?.12:.03)*ring(1.2,6,19)
  });
  // The skull lies flatter than the ribs because the lower horn props it up.
  const lag=drop(.5,1.17),flop=ring(1.17,6,15),pose=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-side*(.78*lag+.05*flop));
  pose.multiply(new T.Quaternion().setFromEuler(new T.Euler(.34*slack-.5*knees*(1-hips)+.09*flop,-side*.34*lag,0)));
  head.quaternion.copy(from.head).slerp(pose,e(0,.4));
  tail.rotation.z=from.tail*(1-slack)-side*(.36*lag+.12*flop);tail.rotation.x=.35*slack
 };
 // A blast takes the animal apart at the neck, the ribs, and the joints. The
 // middle of the barrel and some of the legs do not survive it.
 tick.tear=p=>{
  cow.updateMatrixWorld(true);cow.visible=false;
  const at=(y,z)=>new T.Vector3(0,y,z),ahead=at(0,1),back=at(0,-1),heart=cow.localToWorld(at(1.03,-.1));
  const stub=(o,x,y,z,r,l,rx,rz)=>{const s=sculpt(5);s.rod(x,y,z,r,l,0xe6d8bd,rx,0,rz);s.geo(sceneryBall,x,y,z,r*1.5,r*1.3,r*1.5,0x7c1712);return [s.build(),o.matrixWorld,sceneryPaint]};
  const hidePart=(m,planes)=>[planes?sliceSkin(m.geometry,planes):m.geometry,m.matrixWorld,m.material],trunk=cow.children.find(o=>o.isMesh);
  const fling=(parts,power,name)=>{const m=flingPiece(parts,p,power,name);if(m)spray(m.position,false,.95,p);return m};
  const skull=[];head.traverse(m=>{if(m.isMesh)skull.push(m===head.children[0]?hidePart(m,[[at(.17,.13),at(.35,1).normalize()]]):hidePart(m))});
  fling([...skull,stub(head,0,.19,.15,.07,.22,1.35,0)],3.1,'head');
  fling([hidePart(trunk,[[at(1,.2),ahead]]),stub(cow,0,1.24,.16,.08,.24,1.57,0),...[-1,1].map(q=>stub(cow,q*.25,.95,.17,.035,.2,1.5,q*.2))],1.7,'chest');
  const rump=[hidePart(trunk,[[at(1,-.55),back]]),stub(cow,0,1.25,-.5,.08,.22,1.57,0)];tail.traverse(m=>{if(m.isMesh)rump.push(hidePart(m))});fling(rump,1.9,'rump');
  // One slab of ribs is all that is left of the barrel.
  const q=Math.random()<.5?-1:1;
  fling([hidePart(trunk,[[at(1,-.02),back],[at(1,-.34),ahead],[new T.Vector3(q*.2,1,0),new T.Vector3(q,0,0)]]),...[0,1,2].map(i=>stub(cow,q*.27,1.27,-.08-i*.1,.03,.26,0,q*.5))],2.7,'ribs');
  const lost=Math.floor(Math.random()*4);
  legs.forEach((leg,i)=>{
   if(i===lost)return;
   fling([hidePart(leg.shin.children[0]),stub(leg.shin,0,.03,0,.05,.16,0,0)],3.3,'shin');
   if(i!==(lost+2)%4)fling([hidePart(leg.children[0],[[at(.02,0),new T.Vector3(0,-1,0)]]),stub(leg,0,.03,0,.055,.18,0,0)],2.6,'thigh')
  });
  for(let i=0;i<13;i++){
   const s=sculpt(i+11),r=.05+.06*s.roll();s.geo(sceneryBall,0,0,0,r*1.4,r*.75,r,i%3?0x8c1d17:0x5e100e,0,0,0,.2);if(i%4===0)s.rod(0,r*.3,0,.03,r*3,0xe6d8bd,1.2,0,.4);
   const where=heart.clone().add(new T.Vector3(Math.random()-.5,.5*(Math.random()-.5),Math.random()-.5));
   flingPiece([[s.build(),new T.Matrix4().setPosition(where),sceneryPaint]],p,3.6,'meat')
  }
  spray(heart,false,1.9,p);spray(heart.clone().addScaledVector(Y,-.3),false,1.5)
 };
 tick.root=cow;return tick
}
// ---------------------------------------------------------------- Shepherd
function yardDog(x,z){
 const dog=site(x,z),head=new T.Group(),tail=new T.Group(),legs=[];
 dog.name='Yard dog';
 const tan=0xb27a45,gold=0xd9ab6d,dark=0x2f2723,black=0x171616,mid=0x7a5232;
 head.position.set(0,.79,.42);dog.add(head,tail);tail.position.set(0,.555,-.44);
 // A black saddle feathers into tan along the ribs.
 const saddle=(y,z)=>y+.03*Math.sin(z*31)+.022*Math.sin(z*67+y*40);
 skinMesh(dog,skin('dog',[
  ['e',0,.5,.17,.108,.158,.2,.06],['e',0,.525,-.08,.09,.115,.22,.07],['e',0,.555,-.3,.085,.095,.15,.06],['e',0,.57,-.4,.06,.06,.06,.05],['e',0,.635,.16,.055,.05,.13,.06],
  ['c',0,.6,.27,.1,0,.76,.41,.076,.07],['e',0,.5,.33,.07,.1,.07,.06],['e',0,.61,.38,.066,.1,.06,.05],
  ...both([['e',.07,.52,.22,.05,.13,.085,.05],['e',.065,.47,-.33,.052,.14,.1,.05]])
 ],.0125,(x,y,z,up)=>{const v=saddle(y,z);return v>.575-.05*smooth(Math.abs(z)/.4)&&z<.36?v<.6?dark:black:z>.27&&y>.68&&up>.1?dark:y<.43||z>.33&&y<.62?gold:v>.52?mid:tan},.0032));
 const {flank}=skinMesh(head,skin('dog head',[
  ['e',0,.025,.035,.079,.075,.09,.04],['e',0,-.055,-.03,.07,.08,.07,.05],['c',0,-.008,.09,.05,0,-.026,.225,.032,.03],['c',0,-.045,.07,.034,0,-.054,.195,.021,.015],['e',0,.045,.09,.05,.03,.04,.03],
  ...both([['e',.05,-.01,.03,.035,.05,.05,.03],['e',.032,.05,.088,.02,.016,.022,.015]])
 ],.0095,(x,y,z,up)=>z>.16&&y>-.052?black:z>.1?up>-.2?dark:tan:z<.0&&up>-.3?(Math.abs(x)>.055?mid:dark):y<-.03?gold:y>.05&&z<.07?dark:Math.abs(x)>.045&&y<.03?gold:mid,.0018)).geometry.userData;
 const s=sculpt(7);
 s.geo(sceneryBall,0,-.012,.257,.021,.017,.014,0x0d0d0d);s.box(0,-.058,.185,.03,.008,.1,0xc96a6c,.14);
 for(const q of [-1,1]){
  animalEye(head,q,flank(.03,.092)-.001,.03,.092,.9,.0165,mid);
  // Upright ears, pink inside.
  const V3=(a,b,c)=>new T.Vector3(q*a,b,c),A=V3(.022,.075,.03),B=V3(.078,.05,.015),C=V3(.068,.185,.02),D=V3(.056,.07,-.02),I=V3(.052,.085,.028);
  s.tri(A,C,D,black);s.tri(D,C,B,dark);s.tri(A,I,C,0x9a5f50);s.tri(I,B,C,0x84503f)
 }
 s.mesh(head);
 const c=sculpt(3);taper(c,[...Array(9)].map((_,i)=>{const a=i*Math.PI/4;return [.096*Math.sin(a),.685-.062*Math.cos(a),.35+.078*Math.cos(a)]}),[.014,.014],0xa33a24,.6);c.geo(sceneryRod,0,.6,.44,.034,.006,.034,0xe1b056,1.2);c.mesh(dog);
 skinMesh(tail,skin('dog tail',[['c',0,.02,.04,.034,0,-.05,-.08,.04,.03],['c',0,-.05,-.08,.042,0,-.2,-.2,.05,.04],['c',0,-.2,-.2,.048,0,-.27,-.33,.012,.03]],.012,(x,y,z,up)=>z<-.27?black:up>-.1?dark:tan,.006));
 for(const q of [-1,1])for(const f of [1,-1]){
  const leg=new T.Group();dog.add(leg);legs.push(leg);leg.position.set(q*.075,.48,f>0?.23:-.35);
  const foot=f>0?.022:-.022;
  skinMesh(leg,skin('dog leg'+f,[...(f>0?[['c',0,.03,0,.05,0,-.2,-.018,.032,.03],['c',0,-.2,-.018,.031,0,-.41,0,.024,.02]]:[['c',0,.02,0,.075,0,-.13,.05,.045,.03],['c',0,-.13,.05,.044,0,-.27,-.065,.025,.02],['c',0,-.27,-.065,.026,0,-.41,-.045,.023,.02]]),
   ['e',0,-.45,foot,.034,.028,.045,.02],...[-1,0,1].map(t=>['e',t*.021,-.458,foot+.038-.006*Math.abs(t),.013,.02,.024,.006])],.0105,(x,y,z)=>y<-.468?0x3a2c24:y<-.12?gold:tan,.0016))
 }
 let age=0;
 function tick(dt){
  age+=dt;
  const t=age*.81;
  dog.position.x=x+1.38*Math.sin(t);dog.rotation.y=1.52*Math.tanh(4*Math.cos(t));
  head.rotation.x=.073*Math.sin(t*7);head.rotation.y=.24*Math.sin(t*2);
  tail.rotation.y=.62*Math.sin(9*age);
  legs.forEach((leg,i)=>leg.rotation.x=(i===0||i===3?1:-1)*Math.sin(8*age)*.42*Math.abs(Math.cos(t)))
 }
 tick.root=dog;return tick
}
// ---------------------------------------------------------------- The thing in the timber
// Loose hair over a skin: single blades that hang down and away from it.
function shag(parent,g,count,long,seed,keep=()=>true){
 const roll=sceneryRandom(seed),{position:P,normal:N,color:C}=g.attributes,pos=[],nor=[],rgb=[];
 for(let k=0;k<count;k++){
  const i=Math.floor(roll()*P.count),x=P.getX(i),y=P.getY(i),z=P.getZ(i),n=[N.getX(i),N.getY(i),N.getZ(i)];
  if(!keep(x,y,z))continue;
  const l=long*(.6+.8*roll()),w=l*.2,side=new T.Vector3(-n[2],0,n[0]).normalize().multiplyScalar(w),shade=.75+.6*roll();
  const tip=[x+n[0]*l*.42+(roll()-.5)*l*.3,y+n[1]*l*.3-l*.8,z+n[2]*l*.42+(roll()-.5)*l*.3],o=.006;
  pos.push(x+side.x-n[0]*o,y+.01,z+side.z-n[2]*o,x-side.x-n[0]*o,y+.01,z-side.z-n[2]*o,...tip);
  for(let q=0;q<3;q++){nor.push(...n);rgb.push(C.getX(i)*shade,C.getY(i)*shade,C.getZ(i)*shade)}
 }
 const h=new T.BufferGeometry();h.setAttribute('position',new T.Float32BufferAttribute(pos,3));h.setAttribute('normal',new T.Float32BufferAttribute(nor,3));h.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 return skinMesh(parent,h)
}
// One print, three times the size of a boot. The canvas is centered on the sole.
function bigPrint(g,s){
 for(const [c,o] of [['#d9c78e66',.04],['#33240fbb',0]]){g.fillStyle=c;g.beginPath();g.ellipse(o,.05+o,.17,.34,0,0,7);g.fill();g.beginPath();g.ellipse(o,-.26+o,.13,.15,0,0,7);g.fill();for(let k=0;k<5;k++){g.beginPath();g.ellipse(s*(-.14+k*.07)+o,.46-k*k*.012+o,.045-.004*k,.06,0,0,7);g.fill()}}
}
function sasquatchModel(x,z){
 const root=site(x,z),body=new T.Group(),head=new T.Group(),arms=[],legs=[],fur=0x573720,dark=0x382417,lite=0x7b5634,hide=0x73574a,deep=0x4b352b,lip=0x5b3a33;
 root.name='Sasquatch';root.add(body);
 const coat=(px,py,pz,up)=>{const n=terrainNoise(px*9+3,py*4+pz*7,1,5);return [n>.62?lite:n<.36||up<-.45?dark:fur,.9+.16*up]};
 const torso=skin('sasquatch',[
  ['e',0,.02,0,.27,.24,.2,.12],['e',0,.36,.0,.3,.34,.22,.14],['e',0,.72,-.03,.42,.28,.25,.14],['e',0,.92,-.1,.26,.17,.2,.12],['e',0,.42,.12,.24,.26,.14,.1],
  ...both([['e',.36,.84,-.02,.17,.17,.17,.1],['e',.15,.74,.15,.17,.14,.1,.08],['e',.13,-.08,-.1,.15,.16,.15,.1]])],.04,coat,.012);
 skinMesh(body,torso);shag(body,torso,1100,.085,5);
 head.position.set(0,1.03,.06);body.add(head);
 // A bare face in a frame of hair: heavy brow, broad nose, long upper lip.
 const face=(px,py,pz)=>pz>.09&&py<.165&&py>-.062&&Math.abs(px)<(py>.05?.108:.082)-.012*Math.sin(py*70);
 const mug=(px,py,pz,up)=>{
  if(!face(px,py,pz))return coat(px,py+2,pz,up);
  const q=Math.abs(px),eye=Math.hypot(q-.052,(py-.122)*1.25);
  if(q<.056&&Math.abs(py+.004+q*q*1.6)<.0055)return [0x1c100c,1];
  if(Math.hypot(q-.02,(py-.056)*1.4)<.0095&&pz>.19)return [0x1c100c,1];
  if(q<.052&&py<.012&&py>-.027)return [lip,1.05+.1*up];
  if(eye<.032)return [deep,.85];
  const crease=q>.034&&q<.075&&Math.abs(py-.052+(q-.034)*1.1)<.005||py>.142&&Math.sin(py*330)>.7;
  return [hide,(crease?.72:1)*(.98+.14*up-.5*Math.max(0,q-.07))]
 };
 const skull=skin('sasquatch head',[
  ['e',0,.14,0,.152,.185,.165,.06],['e',0,.29,-.045,.075,.13,.125,.09],['e',0,-.02,-.08,.18,.14,.14,.1],
  ['c',-.085,.15,.142,.026,0,.163,.17,.03,.025],['c',.085,.15,.142,.026,0,.163,.17,.03,.025],
  ['c',0,.14,.165,.018,0,.078,.198,.03,.02],['e',0,.018,.142,.082,.052,.056,.035],['c',-.045,.012,.178,.014,.045,.012,.178,.014,.018],['c',-.036,-.018,.176,.014,.036,-.018,.176,.014,.016],
  ['e',0,-.06,.135,.06,.036,.045,.03],['e',0,-.13,.085,.115,.12,.075,.07],
  ...both([['e',.084,.077,.128,.044,.034,.038,.03],['e',.027,.063,.194,.02,.017,.02,.012],['e',.138,.03,.02,.05,.17,.09,.06]])],.0125,mug,.004);
 skinMesh(head,skull);shag(head,skull,1100,.06,6,(a,b,c)=>!face(a,b,c)&&!(c>.12&&b>-.07&&b<.2));
 for(const q of [-1,1]){
  prop(q*.052,.158,.121,.042,.034,.026,0x9c8a70,ball,head);prop(q*.05,.172,.12,.025,.014,.025,0x8a4a16,ball,head);prop(q*.05,.1775,.12,.013,.007,.013,0x0b0705,ball,head);prop(q*.05+.005,.18,.127,.005,.004,.005,0xfff4dc,ball,head);
  const arm=new T.Group(),fore=new T.Group(),hand=new T.Group();arm.position.set(q*.44,.86,0);fore.position.set(q*.05,-.56,0);hand.position.set(0,-.49,.035);arm.add(fore);fore.add(hand);body.add(arm);arms.push({arm,fore,hand});
  const upper=skin('sasquatch arm',[['e',0,-.05,0,.15,.17,.15,.08],['c',0,-.05,0,.135,.02,-.55,0,.095,.06]],.036,coat,.012),lower=skin('sasquatch fore',[['c',0,0,0,.1,0,-.46,.035,.066,.05]],.03,coat,.009);
  skinMesh(arm,upper);shag(arm,upper,300,.075,7);skinMesh(fore,lower);shag(fore,lower,380,.09,8);
  // Palms face the thighs. Fingers bend at two knuckles, thumb leads.
  const digits=[[-.052,.235,.017],[-.018,.262,.019],[.018,.252,.0185],[.05,.21,.0155]],bones=[['e',0,-.02,0,.045,.05,.052,.03],['e',0,-.085,0,.034,.075,.07,.03],['e',-q*.012,-.1,.045,.026,.04,.026,.02]];
  for(const [w,l,r] of digits){
   const kz=-w,y0=-.13,a=l-.13,p1=[-q*.008,y0-a*.48,kz],p2=[-q*(.026),y0-a*.8,kz*.98],p3=[-q*.05,y0-a*1.02,kz*.96];
   bones.push(['c',0,y0,kz,r*1.08,...p1,r,.008],['c',...p1,r*1.02,...p2,r*.94,.005],['c',...p2,r*.95,...p3,r*.8,.005])
  }
  bones.push(['c',-q*.012,-.06,.05,.026,-q*.024,-.115,.092,.021,.014],['c',-q*.024,-.115,.092,.021,-q*.04,-.165,.1,.0165,.006]);
  const grip=skin('sasquatch hand'+q,bones,.0095,(a,b,c,up,out)=>{
   if(b>-.03||out*q>.35&&b>-.1)return coat(a,b+4,c,up);
   const knuckle=out*q>.3&&(Math.abs(b+.132)<.01||Math.abs(b+.185)<.008);
   return [out*q>.2?deep:hide,(knuckle?1.3:1)*(.95+.12*up)]
  });
  skinMesh(hand,grip);shag(hand,grip,200,.035,9,(a,b)=>b>-.075);
  const leg=new T.Group(),shin=new T.Group(),foot=new T.Group();leg.position.set(q*.17,-.06,-.02);shin.position.set(0,-.52,0);foot.position.set(0,-.43,0);foot.scale.setScalar(1.22);leg.add(shin);shin.add(foot);body.add(leg);legs.push({leg,shin,foot});
  const thigh=skin('sasquatch leg',[['e',0,-.06,0,.17,.19,.18,.1],['c',0,-.06,0,.16,0,-.52,0,.105,.08]],.036,coat,.012),calf=skin('sasquatch shin',[['c',0,0,0,.105,0,-.42,0,.076,.05],['e',0,-.18,-.04,.1,.15,.1,.06]],.032,coat,.009);
  skinMesh(leg,thigh);shag(leg,thigh,400,.08,10);skinMesh(shin,calf);shag(shin,calf,380,.08,11);
  const sole=[['e',0,-.03,-.02,.078,.08,.09,.05],['e',0,-.075,.04,.082,.045,.15,.04],['e',0,-.082,.16,.09,.036,.08,.03],['e',0,-.08,-.075,.07,.04,.06,.03]];
  for(let k=0;k<5;k++)sole.push(['e',q*(-.068+k*.036),-.09,.262-k*k*.0055,.024-.0024*k,.024-.002*k,.034-.003*k,.008]);
  const tread=skin('sasquatch foot'+q,sole,.0125,(a,b,c,up)=>c>.13||b<-.095?[up>.5&&c>.255?0x8d7565:hide,.92+.14*up]:coat(a,b,c,up),.002);
  skinMesh(foot,tread);shag(foot,tread,200,.045,12,(a,b,c)=>c<.12&&b>-.07)
 }
 // Two bones from hip to ankle, in the plane it walks in.
 const THIGH=.52,CALF=.43,HEEL=.15;
 function stand(i,ankle,pitch,lean,height){
  const {leg,shin,foot}=legs[i],c=Math.cos(lean),n=Math.sin(lean),up=ankle.u-height,y=up*c+ankle.f*n+.06,f=-up*n+ankle.f*c+.02;
  const d=clamp(Math.hypot(y,f),.3,THIGH+CALF-.002),a=Math.atan2(f,-y),A=Math.acos((THIGH*THIGH+d*d-CALF*CALF)/(2*THIGH*d)),B=Math.acos((CALF*CALF+d*d-THIGH*THIGH)/(2*CALF*d));
  leg.rotation.x=-(a+A);shin.rotation.x=A+B;foot.rotation.x=pitch-lean-B+a
 }
 return {root,body,head,arms,legs,stand,HEEL}
}
// The trail is what it left on the way in. The way home runs from where it
// stands, up the hills and out of sight.
function sasquatch(x,z,trail,home){
 const {root,body,head,arms,legs,stand,HEEL}=sasquatchModel(x,z);
 // The stolen crate, hugged to the chest until company arrives.
 const crate=fieldCase(0,0,false,true);crate.name='Stolen supplies';scene.remove(crate);body.add(crate);crate.position.set(0,.42,.42);
 root.traverse(m=>m.isMesh&&fogObject(m));
 // Prints wander in from the cache.
 onGround(()=>{
  const path=new T.CatmullRomCurve3(trail.map(([a,b])=>V(a,b))),n=Math.floor(path.getLength()/1.15);
  for(let i=0;i<=n;i++){const p=path.getPoint(i/n),d=path.getTangent(i/n),s=i%2?1:-1;
   dc.save();dc.translate(p.x+d.z*s*.26,p.z-d.x*s*.26);dc.rotate(Math.atan2(-d.x,d.z)+s*-.12);dc.scale(.8,.8);bigPrint(dc,s);dc.restore()}
 });
 // Every step home is chosen now. Steps shorten as the slope steepens.
 const route=new T.CatmullRomCurve3([[x,z],...home].map(([a,b])=>V(a,b)),false,'centripetal'),span=route.getLength();
 const land=(a,b)=>horizon.surface(a,b),plants=[];
 for(let d=0;d<span;){
  const p=route.getPointAt(d/span),t=route.getTangentAt(d/span),y=land(p.x,p.z),slope=(land(p.x+t.x*.8,p.z+t.z*.8)-y)/.8;
  plants.push({x:p.x,z:p.z,y,turn:Math.atan2(t.x,t.z),slope});d+=1.02-.48*clamp(Math.abs(slope)/.8,0,1)
 }
 const footing=(k,i,turn=plants[k].turn)=>{const a=plants[k],q=i?1:-1,px=a.x+Math.cos(turn)*q*.15,pz=a.z-Math.sin(turn)*q*.15;return {x:px,z:pz,y:land(px,pz),turn,slope:a.slope}};
 const sheet=[-1,1].map(s=>{
  const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');g.translate(32,60);g.scale(104,104);bigPrint(g,s);
  const flat=new T.PlaneGeometry(64/104,128/104);flat.rotateX(-Math.PI/2);flat.translate(0,0,4/104);
  const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;
  const m=new T.InstancedMesh(flat,new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),plants.length);
  m.count=0;m.frustumCulled=false;m.receiveShadow=true;m.name='Sasquatch prints';scene.add(m);return m
 });
 const print=(k,i)=>{
  const f=footing(k,i),m=sheet[i],e=.4,n=new T.Vector3(land(f.x-e,f.z)-land(f.x+e,f.z),2*e,land(f.x,f.z-e)-land(f.x,f.z+e)).normalize();
  const turn=new T.Quaternion().setFromUnitVectors(V(0,0,1),n).multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),f.turn));
  m.setMatrixAt(m.count++,new T.Matrix4().compose(V(f.x,f.z,f.y+.03),turn,V(.8,.8,1)));m.instanceMatrix.needsUpdate=true
 };
 const spark=glint(x+.2,1.5,z+.5,2),yaw=.75,turnTo=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;root.rotation.y=yaw;
 // Turning on the spot takes real steps: one foot lifts and replants, then the
 // other. The body comes round in one sweep over a few long steps.
 const STEP=.16,strides=(a,b)=>Math.max(1,Math.ceil(Math.abs(wrap(b-a))/1.3)),pivot=(a,b,time)=>{
  const n=strides(a,b),way=wrap(b-a),first=way>0?1:0;
  return [0,1].map(i=>{
   const k=clamp((time/STEP-(i===first?0:1))/2,0,n),m=Math.min(n-1,Math.floor(k)),swing=clamp((k-m)*2,0,1);
   return {turn:a+way*(m+smooth(swing))/n,lift:.13*Math.sin(Math.PI*swing)}
  }).concat(a+way*smooth(clamp(time/(2*STEP*n+STEP*.5),0,1)))
 };
 let pace=0,height=.7;
 const facingHim=u=>Math.abs(wrap(Math.atan2(u.p.x-x,u.p.z-z)-yaw))<1.15;
 const s={found:false,root,plants,
  // Until somebody walks up on it, only the glint and the prints give it away.
  // He keeps to the trees, so he shows only close by, from the side that faces the
  // middle of the map, and with nothing in between.
  sync(friends){if(!s.gone)root.visible=clearFog||s.found||friends.some(u=>D(u.p,root.position)<10&&facingHim(u)&&canSee(u,root.position))},
  update(dt,friends){
   if(!s.found){
    const seen=friends.find(u=>D(u.p,root.position)<7.5&&facingHim(u)&&clear(u.p,root.position,.1));
    if(seen){s.found=true;s.at=clock;s.face=Math.atan2(seen.p.x-x,seen.p.z-z);s.late=Math.max(0,.25+2*STEP*strides(yaw,s.face)-1.9);s.leave=2*STEP*strides(s.face,plants[0].turn);spark.visible=false;sound(92,.3,.5);sound(70,.3,.7);speak(seen,'Nobody at headquarters is going to believe this.',5)}
   }
   const t=s.found?clock-s.at:0,walk=Math.max(0,t-4.6-(s.late||0)),rise=smooth(clamp(t/1.1,0,1)),breath=Math.sin(clock*1.9);
   // Idle: weight shifts, long looks left and right, a sniff at the wind and,
   // with its hands free, a slow scratch at the ribs.
   const still=1-clamp(pace,0,1),beat=clock%9,sway0=still*Math.sin(clock*.62),glance=still*(smooth(clamp((beat-1)*1.6,0,1))*(1-smooth(clamp((beat-3)*1.6,0,1)))-smooth(clamp((beat-4.2)*1.6,0,1))*(1-smooth(clamp((beat-6)*1.6,0,1))));
   const sniff=still*smooth(clamp((beat-6.6)*2,0,1))*(1-smooth(clamp((beat-8.2)*2,0,1))),scratch=still*smooth(clamp((beat-3.2)*2.5,0,1))*(1-smooth(clamp((beat-5.4)*2.5,0,1)));
   if(t>2.1+s.late&&!s.given){s.given=true;scene.attach(crate);crate.position.set(x+Math.sin(s.face)*1.1,0,z+Math.cos(s.face)*1.1);crate.rotation.set(0,s.face,0);report('punch',crate.position)}
   if(s.given&&!s.taken){const near=friends.some(u=>D(u.p,crate.position)<1.5);if(near)s.opening??=clock;if(s.opening!==undefined){openSupply(crate,(clock-s.opening)*3);if(!crate.userData.contents.visible){s.taken=true;return true}}}
   if(s.gone)return;
   // pace counts footfalls. Foot i is down for one count, then swings for one.
   const last=plants.length-1,now=Math.floor(pace);
   if(walk>s.leave){
    const here=plants[Math.min(now,last)],stepLong=now<last?Math.hypot(plants[now+1].x-here.x,plants[now+1].z-here.z):1;
    pace+=dt*(.6+.4*smooth(clamp((walk-s.leave)/.6,0,1)))*(2.1-.75*clamp(here.slope,0,1))/stepLong;
    for(let k=now+1;k<=Math.floor(pace)&&k<=last;k++)print(k,k%2);
    if(pace>=last-1){s.gone=true;root.visible=false;return}
   }
   // The weight goes over the first step as the foot leaves, with no pause.
   const b=pace<1?pace*pace/2:pace-.5,k=Math.floor(b),A=plants[k],B=plants[Math.min(last,k+1)],w=b-k;
   root.position.set(A.x+(B.x-A.x)*w,0,A.z+(B.z-A.z)*w);root.position.y=land(root.position.x,root.position.z);
   const shuffle=!s.found||pace>0?null:walk?pivot(s.face,plants[0].turn,walk):pivot(yaw,s.face,t-.25);
   root.rotation.y=!s.found?yaw+.05*Math.sin(clock*.7):shuffle?shuffle[2]:turnTo(plants[0].turn,turnTo(A.turn,B.turn,w),smooth(clamp(pace,0,1)));
   const facing=root.rotation.y,hold=!s.given,squat=1-rise,feet=[0,1].map(i=>{
    // Foot 1 leaves first: it lands on every odd count, foot 0 on every even one.
    const land0=Math.floor((pace-i)/2)*2+i,u=pace-land0,from=Math.max(0,land0),to=Math.min(last,land0+2),swing=clamp(u-1,0,1),e=smooth(swing);
    const a=from||pace>0?footing(from,i):footing(0,i,shuffle?shuffle[i].turn:facing),c=swing?footing(to,i):a,lift=swing?.2*Math.sin(swing*Math.PI):shuffle?shuffle[i].lift:0;
    const px=a.x+(c.x-a.x)*e-root.position.x,pz=a.z+(c.z-a.z)*e-root.position.z,peel=u>.55&&pace>0?smooth(clamp((u-.55)/.45,0,1))*(1-smooth(clamp(swing*1.8,0,1))):0;
    return {f:px*Math.sin(facing)+pz*Math.cos(facing),u:a.y+(c.y-a.y)*e+lift+HEEL+.13*peel-root.position.y,pitch:-Math.atan(a.slope+(c.slope-a.slope)*e)*(pace>0?1:0)+.62*peel-.3*Math.sin(clamp(swing,0,1)*Math.PI)*(swing>.4?1:0)}
   });
   const slope=pace>0?A.slope+(B.slope-A.slope)*w:0,lean=.1+.32*squat+.16*clamp(slope,0,1);
   // Stand as tall as the lower foot allows.
   let tall=1.1-.42*squat+.012*breath-(pace>0?.05:0);for(const f of feet)tall=Math.min(tall,f.u+.06+Math.sqrt(Math.max(.05,.88-(f.f+.02)**2)));
   height+=(tall-height)*Math.min(1,dt*14);if(height>tall)height=tall;
   body.position.y=height;body.rotation.x=lean;feet.forEach((f,i)=>{stand(i,f,f.pitch,lean,height);legs[i].foot.rotation.y=shuffle?wrap(shuffle[i].turn-facing):0});
   // Arms counter the legs. Once, on the first rise, it looks back over its shoulder.
   const gait=pace>0?clamp(pace,0,1):0,reach=(feet[1].f-feet[0].f)*.95*gait,wave=clamp(Math.min(t-2.6-(s.late||0),4.4+(s.late||0)-t)*3,0,1),back=smooth(clamp(Math.min(pace-12,20-pace)/1.6,0,1));
   body.rotation.y=-.18*reach+.5*back;body.rotation.z=.025*Math.sin(pace*Math.PI)*gait+.045*sway0;body.position.x=.035*sway0;
   head.rotation.set(-.06-.22*squat-lean*.5-.26*sniff-.03*sniff*Math.sin(clock*17),(s.found&&!s.given?.15:.62)*glance+.95*back+(shuffle?clamp(wrap((walk?plants[0].turn:s.face)-facing),-.6,.6)*smooth(clamp(t/.6,0,1)):0),0);
   arms.forEach(({arm,fore,hand},i)=>{const q=i?1:-1,up=i?wave:0,sway=i?reach:-reach;
    arm.rotation.set(hold?-.86:sway-.02-2.5*up,0,q*(hold?.2:.1+.35*up));fore.rotation.set(hold?-1.02:-.3-.35*Math.max(0,-sway)-.3*up,0,-q*(hold?.72:0)+up*.45*Math.sin(clock*7));hand.rotation.set(hold?-.5:.12,0,-q*.12+up*.2*Math.sin(clock*7-.6))})
   if(!hold&&scratch*(1-wave)>.01){const {arm,fore,hand}=arms[0],k=scratch*(1-wave),r=.09*Math.sin(clock*15);arm.rotation.x+=k*(-.42-arm.rotation.x);arm.rotation.z+=k*(-.3-arm.rotation.z);fore.rotation.x+=k*(-1.55+r-fore.rotation.x);fore.rotation.z+=k*(.95-fore.rotation.z);hand.rotation.x+=k*(-.4+2*r)}
   if(hold)for(const {fore,hand} of arms){fore.rotation.x+=.05*Math.sin(clock*1.9);hand.rotation.x+=.12*scratch*Math.sin(clock*11)}
  }};
 return s
}
