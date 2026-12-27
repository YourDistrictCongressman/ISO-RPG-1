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
  ['c',0,.09,-.08,.24,0,.3,.36,.145,.1],['e',0,-.06,.1,.045,.2,.22,.08],['e',0,.09,.32,.035,.13,.14,.07],['e',0,.38,.44,.125,.1,.1,.07],['e',0,.34,.54,.125,.12,.14,.06],
  ['c',0,.31,.58,.105,0,.13,.85,.078,.06],['e',0,.1,.9,.094,.07,.06,.04],['c',0,.21,.55,.085,0,.05,.82,.055,.05],
  ...both([['e',.095,.39,.57,.045,.04,.06,.04],['e',.095,.24,.57,.035,.07,.08,.05],['e',.055,.125,.93,.032,.03,.025,.02]])
 ],.024,face)).geometry.userData;
 const s=sculpt(hide%50+3);
 for(const q of [-1,1]){
  animalEye(head,q,flank(.335,.625)-.004,.335,.625,1.12,.034,hide,true);
  // Long horns sweep out, forward, then up to dark tips.
  taper(s,[[q*.07,.44,.44],[q*.26,.46,.45],[q*.5,.45,.54],[q*.68,.58,.6],[q*.76,.78,.56]],[.046,.043,.036,.025,.006],t=>t>.86?0x3b2d24:t>.62?0xb59a72:0xe2d2ac);
  taper(s,[[q*.11,.36,.43],[q*.2,.35,.4],[q*.3,.31,.39],[q*.36,.27,.4]],[.022,.062,.05,.006],(t,j)=>j>2&&j<7?hide:pink,.35);
  s.geo(sceneryBall,q*.05,.115,.957,.017,.013,.012,0x2a1b18);
  s.box(q*.15,.3,.39,.012,.05,.04,0xe0a93b)
 }
 for(let i=0;i<11;i++)s.geo(leaf,(s.roll()-.5)*.11,.47+.03*s.roll(),.5+.07*s.roll(),.035,.13,.035,i%3?hide:lite,1.9+.5*s.roll(),(s.roll()-.5)*1.4,0);
 s.mesh(head);
 const t=sculpt(8);taper(t,[[0,0,0],[0,-.1,-.1],[0,-.42,-.12],[0,-.68,-.1]],[.044,.036,.026,.022],hide);for(let i=0;i<12;i++){const a=i*2.4;t.geo(leaf,.022*Math.sin(a),-.8-.05*s.roll(),-.1+.022*Math.cos(a),.05,.3,.05,i%3?dark:cream,.12*Math.cos(a),0,-.12*Math.sin(a))}t.mesh(tail);
 for(const q of [-1,1])for(const f of [1,-1]){
  const leg=new T.Group();legs.push(leg);cow.add(leg);leg.position.set(q*.205,.87,f>0?.52:-.74);
  const ground=y=>y-.87,stock=(x,y,z,up)=>y<-.77?hoof:y<-.44?[cream,y<-.7?.85:1]:coat(q*.2+x,y+.87,z+(f>0?.52:-.74),up);
  skinMesh(leg,skin('cow leg'+f+hide,f>0?[['c',0,.1,-.01,.125,0,-.22,.0,.082,.05],['c',0,-.2,0,.08,0,-.4,.015,.06,.04],['e',0,-.42,.02,.062,.07,.066,.04],['c',0,-.45,.012,.05,0,-.68,.002,.042,.03],['e',0,-.7,.004,.055,.05,.056,.03],['c',0,-.7,.005,.048,0,-.78,.04,.052,.03],...both([['c',.03,-.79,.045,.044,.034,-.825,.062,.05,.012]])]:
   [['c',0,.12,-.02,.15,0,-.12,.06,.115,.07],['c',0,-.1,.05,.11,0,-.36,-.09,.058,.05],['e',0,-.38,-.105,.055,.075,.062,.04],['c',0,-.42,-.095,.05,0,-.68,-.05,.043,.03],['e',0,-.7,-.045,.055,.05,.056,.03],['c',0,-.7,-.045,.048,0,-.78,-.01,.052,.03],...both([['c',.03,-.79,-.005,.044,.034,-.825,.012,.05,.012]])],.024,stock))
 }
 function tick(t){
  const pace=t*.57+yaw,step=.47*Math.sin(pace);
  cow.position.set(x+step*Math.sin(yaw),0,z+step*Math.cos(yaw));
  head.rotation.x=.62+.6*Math.sin(t*.81+x)+.03*Math.sin(t*6);
  head.rotation.y=.25*Math.sin(t*.69);
  tail.rotation.z=.45*Math.sin(3*t)*Math.cos(.68*t);
  legs.forEach((p,i)=>p.rotation.x=(i===0||i===3?1:-1)*.17*Math.cos(pace)*Math.sin(4*t))
 }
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
function sasquatch(x,z,trail){
 const root=site(x,z),body=new T.Group(),head=new T.Group(),arms=[],legs=[],fur=0x5a3a24,dark=0x3a2517,lite=0x7b5434,skinTone=0x4a352b;
 root.name='Sasquatch';root.add(body);body.position.y=1.12;
 const coat=(px,py,pz,up)=>{const n=terrainNoise(px*9+3,py*4+pz*7,1,5);return [n>.62?lite:n<.36||up<-.45?dark:fur,.9+.16*up]};
 skinMesh(body,skin('sasquatch',[
  ['e',0,.02,0,.27,.24,.2,.12],['e',0,.36,.0,.3,.34,.22,.14],['e',0,.72,-.03,.42,.28,.25,.14],['e',0,.92,-.1,.26,.17,.2,.12],['e',0,.42,.12,.24,.26,.14,.1],
  ...both([['e',.36,.84,-.02,.17,.17,.17,.1],['e',.15,.74,.15,.17,.14,.1,.08],['e',.13,-.08,-.1,.15,.16,.15,.1]])],.04,coat,.012));
 head.position.set(0,1.03,.06);body.add(head);
 const mug=(px,py,pz,up)=>pz>.135&&py>-.03&&py<.2&&Math.abs(px)<.115+.02*Math.sin(py*30)?[skinTone,1+.1*up]:coat(px,py+2,pz,up);
 skinMesh(head,skin('sasquatch head',[
  ['e',0,.12,.02,.165,.21,.17,.06],['e',0,.27,-.02,.1,.13,.12,.09],['e',0,.15,.15,.13,.035,.045,.04],['e',0,.02,.13,.1,.075,.075,.05],['e',0,.08,.18,.035,.045,.03,.02],['e',0,-.1,.09,.12,.14,.09,.08],['e',0,-.02,-.08,.18,.14,.14,.1]],.022,mug,.007));
 for(const q of [-1,1]){
  prop(q*.058,.172,.108,.04,.022,.03,0x120b08,ball,head);prop(q*.05,.185,.114,.01,.008,.01,0xffe2a0,ball,head);
  const arm=new T.Group(),fore=new T.Group();arm.position.set(q*.44,.86,0);fore.position.set(q*.05,-.56,0);arm.add(fore);body.add(arm);arms.push({arm,fore});
  skinMesh(arm,skin('sasquatch arm',[['e',0,-.05,0,.15,.17,.15,.08],['c',0,-.05,0,.135,.02,-.55,0,.095,.06]],.036,coat,.012));
  skinMesh(fore,skin('sasquatch fore',[['c',0,0,0,.1,0,-.48,.04,.078,.05],['e',0,-.58,.05,.062,.11,.075,.05],['c',0,-.62,.06,.03,0,-.76,.07,.022,.03],['c',.05,-.6,.09,.022,.05,-.68,.13,.018,.02]],.03,(a,b,c,up)=>b<-.55?skinTone:coat(a,b,c,up),.009));
  const leg=new T.Group(),shin=new T.Group();leg.position.set(q*.17,-.06,-.02);shin.position.set(0,-.52,.02);leg.add(shin);body.add(leg);legs.push({leg,shin});
  skinMesh(leg,skin('sasquatch leg',[['e',0,-.06,0,.17,.19,.18,.1],['c',0,-.06,0,.16,0,-.52,.02,.105,.08]],.036,coat,.012));
  skinMesh(shin,skin('sasquatch shin',[['c',0,0,0,.105,0,-.4,-.02,.08,.05],['e',0,-.2,-.04,.1,.15,.1,.06],['e',0,-.485,.1,.095,.062,.2,.05],['e',.04,-.5,.27,.05,.04,.05,.03]],.032,(a,b,c,up)=>b<-.44&&c>.18?skinTone:coat(a,b,c,up),.009))
 }
 // The stolen crate, hugged to the chest until company arrives.
 const crate=fieldCase(0,0,false,true);crate.name='Stolen supplies';scene.remove(crate);body.add(crate);crate.position.set(0,.34,.4);
 for(const b of [root])b.traverse(m=>m.isMesh&&fogObject(m));
 // Footprints three times the size of a boot wander off from the cache.
 onGround(()=>{
  const path=new T.CatmullRomCurve3(trail.map(([a,b])=>V(a,b))),n=Math.floor(path.getLength()/1.15);
  for(let i=0;i<=n;i++){const p=path.getPoint(i/n),d=path.getTangent(i/n),s=i%2?1:-1;
   dc.save();dc.translate(p.x+d.z*s*.26,p.z-d.x*s*.26);dc.rotate(Math.atan2(-d.x,d.z)+s*-.12);
   for(const [c,o] of [['#d9c78e66',.04],['#33240fbb',0]]){dc.fillStyle=c;dc.beginPath();dc.ellipse(o,.05+o,.17,.34,0,0,7);dc.fill();dc.beginPath();dc.ellipse(o,-.26+o,.13,.15,0,0,7);dc.fill();for(let k=0;k<5;k++){dc.beginPath();dc.ellipse(s*(-.14+k*.07)+o,.46-k*k*.012+o,.045-.004*k,.06,0,0,7);dc.fill()}}
   dc.restore()}
 });
 const spark=glint(x+.2,1.5,z+.5,2),yaw=.75;root.rotation.y=yaw;
 const s={found:false,root,
  update(dt,friends){
   if(!s.found){
    const seen=friends.find(u=>D(u.p,root.position)<7.5&&clear(u.p,root.position,.1));
    if(seen){s.found=true;s.at=clock;s.face=Math.atan2(seen.p.x-x,seen.p.z-z);spark.visible=false;sound(92,.3,.5);sound(70,.3,.7);speak(seen,'Nobody at headquarters is going to believe this.',5)}
   }
   const t=s.found?clock-s.at:0,walk=Math.max(0,t-4.6),rise=smooth(clamp(t/1.1,0,1)),breath=Math.sin(clock*1.9);
   if(walk>9){root.visible=false;return}
   const giveUp=s.given,away=-2.36;
   if(t>2.1&&!giveUp){s.given=true;scene.attach(crate);crate.position.set(x+Math.sin(s.face)*1.1,0,z+Math.cos(s.face)*1.1);crate.rotation.set(0,s.face,0);report('punch',crate.position)}
   if(s.given&&!s.taken){const near=friends.some(u=>D(u.p,crate.position)<1.5);if(near)s.opening??=clock;if(s.opening!==undefined){openSupply(crate,(clock-s.opening)*3);if(!crate.userData.contents.visible){s.taken=true;return true}}}
   root.rotation.y=!s.found?yaw+.16*Math.sin(clock*.7):walk?s.face+Math.atan2(Math.sin(away-s.face),Math.cos(away-s.face))*smooth(clamp(walk,0,1)):yaw+(s.face-yaw)*rise;
   if(walk>.6){const v=dt*1.9;root.position.x+=Math.sin(away)*v;root.position.z+=Math.cos(away)*v}
   const stride=walk>.6?.62*Math.sin(walk*4.4):0,squat=1-rise,hold=t<2.1?1:0,wave=clamp(Math.min(t-2.6,4.4-t)*3,0,1);
   body.position.y=1.12-.38*squat+.015*breath-.04*Math.abs(stride);body.rotation.x=.12+.3*squat+(hold?0:.02);
   head.rotation.set(-.08-.22*squat,.3*Math.sin(clock*.9)*(s.found?.3:1),0);
   legs.forEach(({leg,shin},i)=>{const w=(i?1:-1)*stride;leg.rotation.x=w-.95*squat-body.rotation.x*.8;shin.rotation.x=Math.max(0,-w)*.7+1.35*squat+.1});
   arms.forEach(({arm,fore},i)=>{const q=i?1:-1,up=i?wave:0;arm.rotation.set(hold?-.75:-(i?1:-1)*stride*.8-.1-2.5*up,0,q*(hold?.05:.12+.35*up));fore.rotation.set(hold?-.95:-.25-.3*up,0,-q*(hold?.62:0)+up*.45*Math.sin(clock*7))});
  }};
 return s
}
