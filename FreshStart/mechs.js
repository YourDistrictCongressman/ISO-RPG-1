'use strict';
// ---- Twelve concept walking mechs for the Tank Test map, which is temporary. Dead Air and Big Battle use the Norther, and
// Big Battle the Tin Star, so those stay. Each has a self-driven and a crewed version, except the Norther, which is crewed only,
// and the Tin Star, which drives itself.
// Models and poses only. tanktest.js makes them into units.
// Metres, +y up, front is +z, the machine's left is +x. The colours and helpers below are its own on purpose:
// several share a name with something in the game.
function makeMechs(){
const T=THREE,made={};
const sceneryBox=new T.BoxGeometry(),sceneryRod=new T.CylinderGeometry(.5,.5,1,10),sceneryBall=new T.IcosahedronGeometry(1,1);
const mechPaint=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.06,side:T.DoubleSide});
const mechGlass=new T.MeshStandardMaterial({color:0x76aec1,transparent:true,opacity:.26,roughness:.2,side:T.DoubleSide,depthWrite:false,name:'glass'});
const glow=c=>new T.MeshBasicMaterial({color:new T.Color(c).convertSRGBToLinear()});
const V3=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI,Q=PI/2,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,k)=>a+(b-a)*k,ease=k=>{k=clamp(k,0,1);return k*k*(3-2*k)};
const TAN=0x9d8449,LITE=0xc4a365,SHADE=0x685a39,RED=0xd8392a,METAL=0x4d4b45,DARK=0x2b2b2c,BLACK=0x17191a,BOLT=0xd8bf85,BONE=0xe9dfc6,CHROME=0xc9c8bf,WOOD=0x7b4a28,BRASS=0xc8952f,YELLOW=0xe0a02c,CREAM=0xe4d6b4,RUST=0x7f4c2a,LEATHER=0x6b4326;
function sculpt(seed=1){
 const pos=[],rgb=[];let n=Math.abs(Math.round(seed*7919))%2147483646+1;const roll=()=>((n=n*16807%2147483647)/2147483647);
 const q=new T.Quaternion(),e=new T.Euler(),m=new T.Matrix4(),pal=new Map(),a=V3(),b=V3(),c=V3();
 const lin=k=>{if(!pal.has(k))pal.set(k,new T.Color(k).convertSRGBToLinear());return pal.get(k)};
 const at=(ax,x,y,z,d,r,t)=>ax==='x'?V3(x+d,y+r*Math.cos(t),z+r*Math.sin(t)):ax==='z'?V3(x+r*Math.sin(t),y+r*Math.cos(t),z+d):V3(x+r*Math.sin(t),y+d,z+r*Math.cos(t));
 const s={roll,
  tri(p,o,r,color,f=1){const k=lin(color);for(const v of [p,o,r]){pos.push(v.x,v.y,v.z);rgb.push(k.r*f,k.g*f,k.b*f)}},
  quad(p,o,r,t,color,f=1){s.tri(p,o,r,color,f);s.tri(p,r,t,color,f)},
  geo(g,x,y,z,w,h,d,color,rx=0,ry=0,rz=0,vary=.03){m.compose(V3(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),V3(w,h,d));const p=g.attributes.position,ids=g.index?.array,n=ids?ids.length:p.count;
   for(let i=0;i<n;i+=3){for(const [v,k] of [[a,0],[b,1],[c,2]])v.fromBufferAttribute(p,ids?ids[i+k]:i+k).applyMatrix4(m);s.tri(a,b,c,color,1-vary+vary*2*roll())}},
  box(x,y,z,w,h,d,color,rx,ry,rz){s.geo(sceneryBox,x,y,z,w,h,d,color,rx,ry,rz,.02)},
  ball(x,y,z,r,color,h=r,d=r){s.geo(sceneryBall,x,y,z,r,h,d,color)},
  bar(p,o,w,color){const v=V3(o[0]-p[0],o[1]-p[1],o[2]-p[2]),l=v.length(),r=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V3(0,1,0),v.normalize()));s.geo(sceneryRod,(p[0]+o[0])/2,(p[1]+o[1])/2,(p[2]+o[2])/2,w,l,w,color,r.x,r.y,r.z)},
  loft(rings,color,cap=true){for(let i=1;i<rings.length;i++)for(let j=0,n=rings[i].length;j<n;j++){const k=(j+1)%n,t=typeof color==='function'?color(i,j):color;if(t!=null)s.quad(rings[i-1][j],rings[i][j],rings[i][k],rings[i-1][k],t,.97+.06*roll())}
   if(cap)for(const [ring,i] of [[rings[0],1],[rings[rings.length-1],rings.length-1]]){const mid=ring.reduce((v,p)=>v.add(p),V3()).multiplyScalar(1/ring.length);ring.forEach((p,j)=>{const t=typeof color==='function'?color(i,j,true):color;if(t!=null)s.tri(mid,p,ring[(j+1)%ring.length],t)})}},
  // Turned shape about an axis. Rows are [distance along it, radius, colour].
  lathe(ax,x,y,z,rows,color,n=16,turn=0){for(let i=1;i<rows.length;i++)for(let j=0;j<n;j++){const [d,r]=rows[i-1],[o,p,k]=rows[i],t=turn+j*2*PI/n,u=turn+(j+1)*2*PI/n;s.quad(at(ax,x,y,z,d,r,t),at(ax,x,y,z,d,r,u),at(ax,x,y,z,o,p,u),at(ax,x,y,z,o,p,t),k??color,.97+.06*roll())}},
  drum(ax,x,y,z,r,w,color,n=16){const k=Math.min(.03,r*.2);s.lathe(ax,x,y,z,[[-w/2,0],[-w/2,r-k],[-w/2+k,r],[w/2-k,r],[w/2,r-k],[w/2,0]],color,n)},
  // Plates cut to a profile: side() takes [z,y] between two x, front() takes [x,y] between two z.
  side(pts,x0,x1,color,edge=color){s.cut(pts.map(([z,y])=>[V3(x0,y,z),V3(x1,y,z)]),color,edge)},
  front(pts,z0,z1,color,edge=color){s.cut(pts.map(([x,y])=>[V3(x,y,z0),V3(x,y,z1)]),color,edge)},
  cut(p,color,edge){for(const w of [0,1]){const mid=p.reduce((v,o)=>v.add(o[w]),V3()).multiplyScalar(1/p.length);p.forEach((o,i)=>s.tri(mid,o[w],p[(i+1)%p.length][w],color))}p.forEach((o,i)=>{const r=p[(i+1)%p.length];s.quad(o[0],r[0],r[1],o[1],edge,.98+.04*roll())})},
  // Rows: height, half width, rear, front, corner cut, colour. An open casting has no lid.
  cast(rows,open){s.loft(rows.map(([y,w,r,f,k])=>[[-w,r+k],[-w,f-k],[-w+k,f],[w-k,f],[w,f-k],[w,r+k],[w-k,r],[-w+k,r]].map(([x,z])=>V3(x,y,z))),(i,j,cap)=>cap&&open&&i===rows.length-1?null:rows[i][5])},
  // A bent, tapering tube.
  tube(pts,radii,color,n=10){const P=pts.map(p=>V3(...p));s.loft(P.map((p,i)=>{const t=P[Math.min(P.length-1,i+1)].clone().sub(P[Math.max(0,i-1)]).normalize(),u=Math.abs(t.y)>.9?V3(1,0,0):V3(0,1,0),v=V3().crossVectors(t,u).normalize(),w=V3().crossVectors(v,t),r=typeof radii==='number'?radii:radii[i];return Array.from({length:n},(_,j)=>p.clone().addScaledVector(v,r*Math.cos(j*2*PI/n)).addScaledVector(w,r*Math.sin(j*2*PI/n)))}),typeof color==='function'?color:()=>color)},
  bolts(ax,list,r=.022,color=BOLT){for(const [x,y,z] of list)s.lathe(ax,x,y,z,[[-r*.7,r],[r*.7,r],[r*.7,0]],color,6)},
  star(x,y,z,r,color,face='z',t=.012){const pts=Array.from({length:10},(_,i)=>{const a=i*PI/5,k=i%2?r*.4:r;return [k*Math.sin(a),k*Math.cos(a)]});if(face==='z')s.front(pts.map(([a,b])=>[x+a,y+b]),z-t,z+t,color);else s.side(pts.map(([a,b])=>[z+a,y+b]),x-t,x+t,color)},
  vents(x,y,z,n,w,step,face='z'){for(let i=0;i<n;i++){const o=(i-(n-1)/2)*step;if(face==='z')s.box(x,y+o,z,w,step*.5,.03,BLACK,.4);else s.box(x,y+o,z,.03,step*.5,w,BLACK,0,0,.4)}},
  mesh(parent,name){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();const o=new T.Mesh(g,mechPaint);o.castShadow=o.receiveShadow=true;o.name=name||'';parent.add(o);return o}};
 return s}
const G=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g};
const part=(parent,seed,f,...a)=>{const s=sculpt(seed);f(s,...a);return s.mesh(parent)};
const pane=(parent,...p)=>{const g=new T.BufferGeometry(),v=[];for(let i=2;i<p.length;i++)v.push(...p[0],...p[i-1],...p[i]);g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();const o=new T.Mesh(g,mechGlass);parent.add(o);return o};
const lamp=(parent,x,y,z,r,c=0xfff0c0,sq)=>{const o=new T.Mesh(sq?new T.BoxGeometry(sq,r,.02):new T.CylinderGeometry(r,r,.02,16),glow(c));if(!sq)o.rotation.x=Q;o.position.set(x,y,z);parent.add(o);return o};

// The moving frame every mech shares: legs that plant their feet, arms that recoil, rams that follow.
function frame(o){
 const root=new T.Group(),torso=G(root),M={root,torso,o,legs:[],arms:[],rams:[],hatches:[],spins:[],crouch:0,aim:0,lift:0,open:0};
 // o.pair: a second pair of legs, half that length behind and ahead of the middle. They walk in diagonal pairs.
 M.leg=(f)=>{for(const z of o.pair?[o.pair/2,-o.pair/2]:[0])for(const q of [1,-1]){const L={q,x:q*o.stance,z,dir:z<0?-o.dir:o.dir},g=L.g=[G(root),G(root),G(root),G(root)];['thigh','shin','hock','foot'].forEach((n,i)=>part(g[i],7+i+q,f[n],q));M.legs.push(L)}};
 M.arm=(f)=>{for(const q of [1,-1]){const [x,y,z]=f.at,[ex,ey,ez]=f.elbow,up=G(torso,q*x,y,z),yoke=f.yoke&&G(up,q*ex,ey,ez),fore=yoke?G(yoke):G(up,q*ex,ey,ez),gun=G(fore);part(up,21+q,f.upper,q);if(yoke)part(yoke,29+q,f.yoke,q);part(fore,23+q,f.mount,q);part(gun,25+q,f.gun,q);const A={q,up,yoke,fore,gun,yaw:0,tip:0,kick:0,muzzles:f.muzzles,flash:[]};
   if(f.spin){A.spin=G(gun,...f.spin.at);part(A.spin,27,f.spin.build,q);A.turn=0}
   for(const m of f.muzzles){const p=G(gun,m[0]*q,m[1],m[2]);const c=new T.Mesh(new T.ConeGeometry(.17,.75,7),glow(0xffb43a));c.rotation.x=Q;c.position.z=.36;const h=new T.Mesh(new T.IcosahedronGeometry(.16,0),glow(0xfff1b8));p.add(c,h);p.visible=false;A.flash.push(p)}
   M.arms.push(A)}};
 M.ram=(a,p,b,r,w=.05)=>{const g=G(root),s=sculpt(3),t=sculpt(4),l=.5;s.lathe('y',0,0,0,[[0,0],[0,w],[l,w],[l,w*1.25],[l+.05,w*1.25],[l+.05,0]],SHADE,10);const c=s.mesh(g);t.lathe('y',0,0,0,[[0,w*.55],[1,w*.55]],CHROME,8);const d=t.mesh(g);M.rams.push({a,p:V3(...p),b,r:V3(...r),g,c,d})};
 const w1=V3(),w2=V3(),up=V3(0,1,0);
 // Two-bone reach from hip to hock in the side plane. dir 1 bends the knee forward, -1 back.
 function plant(L,hy,hz,fy,fz,pitch){
  const [a,b,c]=o.bones,t=o.tilt+pitch*.5,ky=fy+c*Math.cos(t),kz=fz-c*Math.sin(t),dy=ky-hy,dz=kz-hz,d=clamp(Math.hypot(dy,dz),Math.abs(a-b)+.02,a+b-.005),base=Math.atan2(-dz,-dy),k=Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1)),r=base-L.dir*k;
  const ny=hy-a*Math.cos(r),nz=hz-a*Math.sin(r),r2=Math.atan2(-(kz-nz),-(ky-ny));
  const [g,h,i,f]=L.g;g.position.set(L.x,hy,hz);g.rotation.x=r;h.position.set(L.x,ny,nz);h.rotation.x=r2;i.position.set(L.x,ky,kz);i.rotation.x=-t;f.position.set(L.x,fy,fz);f.rotation.x=pitch}
 // phase in steps, go 0..1 how much of a walk, t seconds
 M.pose=(phase,go,t)=>{
  const S=o.stride,hip=mix(o.hip,o.low,ease(M.crouch)),bob=go*o.bob*Math.cos(phase*4*PI)+(1-go)*.008*Math.sin(t*1.7),hy=hip+bob;
  for(const L of M.legs){const p=(phase+(L.q>0?0:.5)+(L.z<0?.5:0))%1,st=.6;let z,y=0,r=0;if(p<st){z=S/2-S*p/st;if(p>.48)r=(p-.48)/.12*.35;}else{const k=(p-st)/(1-st);z=-S/2+S*ease(k);y=o.lift*Math.sin(PI*k);r=.35*(1-k)*(1-k)-.22*Math.sin(PI*k)*k}
   plant(L,hy,(o.hipz||0)+L.z,o.ankle+go*(y+(r>0?r*.12:0)),(o.footz||0)*(L.z<0?-1:1)+L.z+go*z+(1-go)*L.q*.08,go*r)}
  torso.position.set(go*.05*Math.sin(phase*2*PI),hy+o.waist,o.hipz||0);torso.rotation.set(go*(.03+.02*Math.cos(phase*4*PI+.6)),go*.05*Math.sin(phase*2*PI),go*-.028*Math.sin(phase*2*PI));
  for(const A of M.arms){A.up.rotation.x=go*A.q*.07*Math.sin(phase*2*PI);const raise=(o.raiseBoth||A.q>0)?ease(M.lift)*o.raise:0;A.fore.rotation.x=-raise+(1-M.aim)*(1-ease(M.lift))*(o.droop??.22)+.02*Math.sin(t*1.3+A.q);A.gun.position.z=-A.kick*o.recoil;if(A.spin)A.spin.rotation.z=A.turn}
  for(const h of M.hatches)h.g.rotation[h.ax]=h.by*ease((M.open-(h.from||0))/(1-(h.from||0)));
  M.extra?.(phase,go,t);root.updateMatrixWorld(true);
  for(const R of M.rams){root.worldToLocal(R.a.localToWorld(w1.copy(R.p)));root.worldToLocal(R.b.localToWorld(w2.copy(R.r)));const l=w1.distanceTo(w2);R.g.position.copy(w1);R.g.quaternion.setFromUnitVectors(up,w2.clone().sub(w1).normalize());R.c.scale.y=l*1.1;R.d.scale.y=l}
 };
 return M}

// Seat, floor and two sticks at the soldier's own proportions. y is the cockpit floor.
function seat(s,y,z,wheel){s.box(0,y+.02,z+.18,.8,.04,1,DARK);s.box(0,y+.36,z-.02,.5,.14,.5,LEATHER);s.box(0,y+.24,z-.02,.4,.12,.4,METAL);s.box(0,y+.8,z-.34,.5,.8,.1,LEATHER,-.08);for(let i=0;i<4;i++)s.box(-.17+i*.113,y+.8,z-.285,.012,.74,.02,0x4a2d18,-.08);
 if(!wheel)for(const q of [-1,1]){s.bar([q*.33,y+.05,z+.52],[q*.33,y+.74,z+.5],.035,METAL);s.ball(q*.33,y+.77,z+.5,.045,BLACK)}}

// ---- Shared military fittings. Everything here does a job: armour tiles, sights, feeds, steps, smoke, lights.
const OCHRE=0xb0852f,OCHL=0xd0a548,RUBBER=0x222423;
// A sloped face between two heights. at(u, out) gives [y, z] on it, u from 0 at the foot to 1 at the top.
const slope=(y0,z0,y1,z1)=>{const a=Math.atan2(z0-z1,y1-y0),n=[Math.sin(a),Math.cos(a)];return {rx:-a,len:Math.hypot(y1-y0,z1-z0),at:(u,o=0)=>[y0+(y1-y0)*u+n[0]*o,z0+(z1-z0)*u+n[1]*o]}};
function tile(s,f,u,x,w,h,t,c,bolts=true){const [y,z]=f.at(u,t/2);s.box(x,y,z,w,h,t,c,f.rx);if(bolts)for(const a of [-1,1])for(const b of [-1,1]){const [p,q]=f.at(u+b*(h/2-.045)/f.len,t+.006);s.box(x+a*(w/2-.045),p,q,.034,.034,.018,BOLT,f.rx)}}
function sidePlate(s,q,x,y,z,h,d,c,t=.05){s.box(q*(x+t/2),y,z,t,h,d,c);for(const a of [-1,1])for(const b of [-1,1])s.bolts('x',[[q*(x+t+.005),y+a*(h/2-.05),z+b*(d/2-.05)]],.02)}
function belt(s,pts,w=.15,n=18){const c=new T.CatmullRomCurve3(pts.map(p=>V3(...p))),m=new T.Matrix4(),e=new T.Euler(),l=c.getLength()/n;for(let i=0;i<n;i++){const u=(i+.5)/n,p=c.getPointAt(u),t=c.getTangentAt(u);e.setFromRotationMatrix(m.lookAt(V3(),t,Math.abs(t.y)>.95?V3(0,0,1):V3(0,1,0)));s.box(p.x,p.y,p.z,w,.055,l*.78,i%2?METAL:DARK,e.x,e.y,e.z);s.box(p.x,p.y,p.z,w*.72,.085,l*.34,BRASS,e.x,e.y,e.z)}}
function vision(s,f,u,xs,w=.17){for(const x of xs){tile(s,f,u,x,w+.06,.12,.07,DARK,false);const [y,z]=f.at(u,.075);s.box(x,y,z,w,.06,.012,0x7fc0d0,f.rx)}}
function smoke(s,q,x,y,z){s.box(q*x,y,z,.08,.1,.34,DARK);for(let i=0;i<3;i++){const a=[q*(x+.03),y,z-.11+i*.11];s.bar(a,[a[0]+q*.13,a[1]+.15,a[2]+.08],.085,METAL);s.bar([a[0]+q*.12,a[1]+.14,a[2]+.075],[a[0]+q*.135,a[1]+.157,a[2]+.084],.09,RED)}}
function guardLamp(s,M,x,y,z){s.box(x,y,z-.05,.17,.15,.1,DARK);for(const a of [-1,1])s.bar([x+a*.1,y-.09,z+.02],[x+a*.1,y+.09,z+.02],.016,METAL);s.bar([x-.1,y+.09,z+.02],[x+.1,y+.09,z+.02],.016,METAL);lamp(M.torso,x,y,z+.008,.06)}
function aerial(s,x,y,z,h=1){s.lathe('y',x,y,z,[[0,.06],[.06,.06],[.07,.035],[.16,.03],[.16,0]],DARK,10);s.bar([x,y+.1,z],[x-.04,y+h,z-.12],.014,BLACK)}
function louvre(s,x,y,z,w,h,n,face){if(face==='z'){s.box(x,y,z,w+.06,h+.06,.04,SHADE);for(let i=0;i<n;i++)s.box(x,y-h/2+(i+.5)*h/n,z-.02,w,h/n*.55,.03,BLACK,-.5)}else{s.box(x,y,z,.04,h+.06,w+.06,SHADE);for(let i=0;i<n;i++)s.box(x+face*.02,y-h/2+(i+.5)*h/n,z,.03,h/n*.55,w,BLACK,0,0,face*.5)}}
// Stencilled unit number, seven strokes a digit, on a side (face x) or the front (face z).
function stencil(s,txt,x,y,z,h,face='z',c=BONE){const on={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abfgcd'},w=h*.52,t=h*.15,step=w*1.5;[...txt].forEach((d,i)=>{const o=(i-(txt.length-1)/2)*step;for(const k of on[d]){const [a,b,p,r]={a:[0,h/2,w,t],g:[0,0,w,t],d:[0,-h/2,w,t],b:[w/2,h/4,t,h*.42],c:[w/2,-h/4,t,h*.42],f:[-w/2,h/4,t,h*.42],e:[-w/2,-h/4,t,h*.42]}[k];if(face==='z')s.box(x+o+a,y+b,z,p,r,.01,c);else s.box(x,y+b,z-face*(o+a),.01,r,p,c)}})}
function rungs(s,q,x,y,z,n,w=.3,step=.27){for(let i=0;i<n;i++){const h=y+i*step;s.bar([q*x,h,z-w/2],[q*x,h,z+w/2],.035,LITE);for(const a of [-1,1])s.bar([q*x,h,z+a*w/2],[q*(x-.12),h,z+a*w/2],.03,LITE)}}
function rearRungs(s,y,z,n,w=.4,step=.27){for(let i=0;i<n;i++){const h=y+i*step;s.bar([-w/2,h,z],[w/2,h,z],.035,LITE);for(const a of [-1,1])s.bar([a*w/2,h,z],[a*w/2,h,z+.14],.03,LITE)}}
function stack(s,x,y,z,h=.55){s.lathe('y',x,y,z,[[0,.075],[h*.3,.075],[h*.3,.1],[h*.75,.1],[h*.75,.07],[h,.07],[h,.05],[h*.9,.045]],METAL,12);for(let i=0;i<4;i++)s.box(x,y+h*.36+i*h*.095,z-.1,.11,.022,.02,BLACK);s.box(x,y+h+.02,z-.05,.13,.016,.13,0x3a3833,.5)}
function hullPelvis(s,w){s.lathe('y',0,-.13,0,[[-.06,.3],[.05,.44],[.15,.44]],DARK,22);for(let i=0;i<14;i++){const a=i*PI/7;s.bolts('y',[[.39*Math.sin(a),.035,.39*Math.cos(a)]],.02)}s.cast([[-.3,w*.8,-.2,.2,.06,DARK],[-.2,w,-.25,.25,.07,METAL],[-.02,w,-.25,.25,.07,METAL],[.02,w*.9,-.2,.2,.06,DARK]]);s.box(0,-.17,.27,.3,.2,.05,SHADE);for(const q of [-1,1])s.tube([[q*.2,-.1,-.3],[q*.34,-.2,-.38],[q*w*.9,-.16,-.3]],.03,BLACK,8)}
// Legs made the way an excavator's arm is: boxed plate, pinned joints, rams outside the armour.
function joint(s,q,r,w,c=LITE){s.drum('x',0,0,0,r,w,DARK,18);s.drum('x',q*w*.5,0,0,r*.74,.05,c,18);for(let i=0;i<6;i++)s.bolts('x',[[q*(w*.5+.03),r*.5*Math.cos(i*PI/3),r*.5*Math.sin(i*PI/3)]],.016);s.drum('x',q*w*.5,0,0,r*.22,.09,METAL,10)}
function heavyLeg(c=TAN,cl=LITE,o={}){const w=o.w||1;return {
  thigh(s,q){joint(s,q,.25,.44*w);s.side([[-.2,.02],[.14,.12],[.24,0],[.21,-.6],[.1,-.8],[-.1,-.8],[-.19,-.55]],-.16*w,.16*w,c,SHADE);
   // Bolted applique box on the front, team panel outboard.
   s.side([[.16,.16],[.3,.12],[.37,-.02],[.34,-.46],[.24,-.58],[.14,-.5]],-.2*w,.2*w,cl,c);for(const a of [-1,1])for(const y of [0,-.4])s.bolts('z',[[a*.15*w,y,.365-Math.abs(y)*.05]],.02);s.box(0,-.2,.362,.24*w,.03,.02,SHADE);
   s.box(q*.18*w,-.34,.02,.04,.34,.24,RED);s.bolts('x',[[q*.205*w,-.2,-.06],[q*.205*w,-.2,.1],[q*.205*w,-.48,-.06],[q*.205*w,-.48,.1]],.018);s.box(0,-.36,-.19,.2,.36,.04,DARK);s.tube([[-q*.17*w,-.05,-.1],[-q*.22*w,-.3,-.16],[-q*.18*w,-.66,-.1]],.022,BLACK,7)},
  shin(s,q){joint(s,q,.19,.42*w);s.side([[-.13,-.02],[.13,.1],[.17,-.1],[.13,-.66],[.06,-.78],[-.08,-.78],[-.15,-.5]],-.12*w,.12*w,c,SHADE);
   s.side([[.12,.2],[.25,.14],[.27,-.04],[.18,-.2],[.12,-.16]],-.19*w,.19*w,DARK,METAL);s.side([[.15,-.22],[.21,-.24],[.17,-.62],[.11,-.64]],-.15*w,.15*w,cl,c);for(const y of [-.3,-.54])for(const a of [-1,1])s.bolts('z',[[a*.11*w,y,.215-(-y-.24)*.1]],.018);
   s.box(q*.135*w,-.38,-.02,.03,.36,.14,SHADE);s.bar([q*.15*w,-.1,-.1],[q*.15*w,-.7,-.07],.03,BLACK);s.bar([q*.15*w,-.1,-.06],[q*.15*w,-.7,-.03],.022,RED)},
  hock(s,q){joint(s,q,.15,.34*w);s.side([[-.11,.03],[.09,.03],[.1,-.42],[-.08,-.42]],-.095*w,.095*w,c,SHADE);s.lathe('y',0,-.46,0,[[0,.09],[.2,.09],[.2,.11],[.24,.11]],CHROME,12)},
  foot:o.foot||(s=>{s.ball(0,.05,0,.13,METAL,.11);s.cast([[-.13,.3,-.3,.3,.1,RUBBER],[-.08,.3,-.3,.3,.1,DARK],[.0,.24,-.24,.22,.08,c],[.06,.15,-.14,.14,.05,c]]);
   for(const a of [-1,1]){s.side([[.14,-.13],[.14,.05],[.34,.02],[.52,-.06],[.55,-.13]],a*.04,a*.27,c,cl);s.box(a*.155,-.118,.35,.25,.03,.44,RUBBER);s.box(a*.155,-.03,.5,.2,.07,.04,METAL,-.9);s.drum('x',a*.155,.0,.16,.06,.25,METAL,10)}s.side([[-.26,-.13],[-.26,0],[-.38,-.04],[-.44,-.13]],-.13,.13,c,cl)})}}
function legRams(M,w=1){for(const L of M.legs){for(const a of [-1,1])M.ram(L.g[0],[a*.1*w,-.14,-.21],L.g[1],[a*.09*w,-.36,-.15],.042);M.ram(L.g[1],[0,-.34,-.13],L.g[2],[0,-.16,-.1],.036)}}
// The machine's own eyes, used wherever the crew hatch would be.
function sensor(M,x,y,z,c=TAN){const g=G(M.torso,x,y,z);part(M.torso,31,s=>{s.lathe('y',x,y-.04,z,[[0,.27],[.06,.27],[.06,.22]],DARK,20)});part(g,32,s=>{s.lathe('y',0,.02,0,[[0,.2],[.06,.2],[.06,0]],METAL,18);s.cast([[.08,.2,-.22,.2,.06,SHADE],[.14,.25,-.26,.24,.07,c],[.34,.25,-.26,.2,.07,c],[.4,.19,-.2,.12,.05,LITE]]);for(const q of [-1,1]){s.box(q*.275,.23,-.02,.05,.26,.34,LITE);s.bolts('x',[[q*.305,.32,-.13],[q*.305,.14,.09]],.016)}
   s.lathe('z',-.09,.235,.2,[[0,.1],[.1,.095],[.1,.07],[.04,.065]],BLACK,16);s.lathe('z',.12,.27,.2,[[0,.055],[.07,.05],[.07,.035]],BLACK,12);s.box(.12,.17,.22,.11,.06,.05,BLACK);s.box(-.09,.35,.26,.22,.02,.14,METAL)});
 M.eye=lamp(g,-.09,.235,.25,.063,0xff3b22);lamp(g,.12,.27,.262,.03,0xffb43a);M.scan=g;return g}
// A gun cradle: trunnion, boxed receiver, feed port, recoil cylinders, case chute, sight.
function cradle(s,q,c,l=.5){s.drum('x',0,0,0,.17,.44,DARK,18);s.cast([[-.19,.14,-.42,l-.06,.04,SHADE],[-.13,.19,-.48,l,.05,c],[.13,.19,-.48,l,.05,c],[.2,.14,-.42,l-.08,.04,LITE]]);
 s.box(q*.205,0,-.06,.035,.2,.5,RED);s.bolts('x',[[q*.228,.07,-.26],[q*.228,-.07,-.26],[q*.228,.07,.14],[q*.228,-.07,.14]],.018);s.box(-q*.205,.0,-.1,.04,.18,.26,METAL);s.box(q*.1,-.24,-.14,.12,.12,.2,DARK,.3);s.box(0,.235,.05,.12,.07,.24,DARK);s.box(0,.245,.175,.07,.04,.012,0x7fc0d0);
 s.box(0,0,-.5,.26,.2,.05,METAL);for(let i=0;i<3;i++)s.box(0,-.06+i*.06,-.53,.2,.025,.02,BLACK)}
const buffer=(s,x,y,z,l,r=.05)=>s.lathe('z',x,y,z,[[0,0],[0,r],[l*.5,r],[l*.52,r*1.25],[l*.6,r*1.25],[l*.6,r*.55],[l,r*.55],[l,0]],SHADE,12);

// The Ranger's five-barrel rotary cannon, belt fed from the hull behind it. The Norther carries the same pair.
const rotaryArm=at=>({at,elbow:[.38,-.3,.06],muzzles:[[0,0,1.5]],
  upper(s,q){s.drum('x',q*.06,0,0,.19,.26,DARK,18);s.box(q*.2,-.06,0,.14,.4,.32,TAN);s.side([[-.3,.12],[-.24,.26],[.24,.26],[.34,.1],[.34,.04],[-.3,.04]],q*.08,q*.5,LITE,TAN);s.box(q*.5,.13,0,.04,.2,.56,RED);s.bolts('x',[[q*.525,.17,-.2],[q*.525,.17,.2]],.02);s.box(q*.16,-.3,.06,.1,.22,.24,SHADE);
   belt(s,[[-q*.06,.02,-.62],[q*.16,.12,-.6],[q*.3,-.02,-.44],[q*.34,-.26,-.22],[q*.34,-.3,-.02]],.15,15)},
  mount(s,q){cradle(s,q,TAN,.42);buffer(s,-q*.13,.15,.2,.5);buffer(s,q*.13,.15,.2,.5);s.lathe('z',0,0,.4,[[0,.18],[.05,.19],[.16,.19],[.18,.15]],DARK,18);s.tube([[q*.1,-.14,.3],[q*.12,-.24,.45],[q*.06,-.2,.62]],.022,BLACK,7)},
  gun(s){s.lathe('z',0,0,.56,[[0,.12],[.1,.12],[.12,.06]],METAL,14)},
  spin:{at:[0,0,.6],build(s){for(let i=0;i<5;i++){const a=i*2*PI/5,x=.088*Math.sin(a),y=.088*Math.cos(a);s.lathe('z',x,y,0,[[0,.034],[.86,.03],[.86,.018,BLACK],[.7,.016,BLACK]],0x45484b,8)}for(const z of [.02,.34,.66])s.lathe('z',0,0,z,[[0,0],[0,.135],[.05,.135],[.05,0]],DARK,16);s.lathe('z',0,0,-.02,[[0,.03],[.8,.03]],METAL,8)}}});
// The Norther's own mount for the same gun. It stands on a turntable out on a bracket, far enough forward to turn in across the bow.
const swivelArm=Object.assign(rotaryArm([.64,.36,.24]),{elbow:[.56,.38,.14],
  upper(s,q){s.drum('x',q*.03,0,0,.2,.22,DARK,18);s.side([[-.3,-.1],[-.24,.07],[.34,.07],[.4,-.03],[.22,-.15],[-.16,-.17]],q*.1,q*.56,TAN,LITE);s.side([[-.2,-.07],[-.16,.03],[.26,.03],[.3,-.03],[.18,-.1],[-.12,-.11]],q*.56,q*.6,RED);s.bolts('x',[[q*.605,-.03,-.1],[q*.605,-.03,.2]],.02);
   s.lathe('y',q*.56,0,.14,[[-.13,.1],[-.1,.2],[.05,.23],[.09,.23],[.09,.19],[.09,0]],METAL,22);for(let i=0;i<12;i++){const a=i*PI/6;s.bolts('y',[[q*.56+.205*Math.sin(a),.1,.14+.205*Math.cos(a)]],.014)}
   s.bar([q*.04,-.2,-.2],[q*.42,-.12,-.05],.05,METAL);s.tube([[q*.06,.1,-.24],[q*.2,.16,-.2],[q*.34,.11,-.1],[q*.4,.07,-.02]],.022,BLACK,7)},
  // Turns on the table: a base plate and two cheeks that carry the trunnion.
  yoke(s,q){s.drum('y',0,-.265,0,.18,.05,DARK,22);for(const a of [-1,1]){s.side([[-.17,-.26],[-.07,.08],[.07,.08],[.17,-.26]],a*.24,a*.285,LITE,TAN);s.drum('x',a*.29,0,0,.075,.05,METAL,12);s.bolts('x',[[a*.29,-.2,-.1],[a*.29,-.2,.1]],.016)}s.box(0,-.25,0,.5,.05,.3,TAN)}});
// A feed chute of steel links with the rounds showing. It bends to follow the gun. from and to are [x,y,z] on the hull and on the gun.
function feedChute(M,A,from,to,n=20){
 const s=sculpt(51);s.box(0,-.045,0,.26,.018,.05,METAL);for(const a of [-1,1]){s.box(a*.13,0,0,.018,.1,.05,DARK);s.box(a*.1,.05,0,.06,.016,.04,METAL)}s.lathe('x',-.115,0,0,[[0,0],[0,.026],[.15,.026],[.17,.014],[.22,.008],[.23,0]],BRASS,7);
 const one=s.mesh(M.torso);M.torso.remove(one);const m=new T.InstancedMesh(one.geometry,mechPaint,n);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;M.torso.add(m);
 const a=V3(...from),b=V3(),u=V3(),v=V3(),k=new T.Matrix4(),f=new T.Matrix4(),x0=V3(1,0,0),x1=V3(),x=V3(),y=V3(),z=V3(),p=V3();
 return ()=>{
  f.identity();for(let o=A.fore;o!==M.torso;o=o.parent){o.updateMatrix();f.premultiply(o.matrix)}
  b.set(...to).applyMatrix4(f);const l=a.distanceTo(b)*1.15;u.set(A.q*.3,.75,.9).normalize().multiplyScalar(l);v.set(0,-.75,.9).normalize().transformDirection(f).multiplyScalar(l);x1.set(1,0,0).transformDirection(f);
  for(let i=0;i<n;i++){const t=(i+.5)/n,g=t*t,h=g*t;
   p.copy(a).multiplyScalar(2*h-3*g+1).addScaledVector(u,h-2*g+t).addScaledVector(b,3*g-2*h).addScaledVector(v,h-g);
   z.copy(a).multiplyScalar(6*g-6*t).addScaledVector(u,3*g-4*t+1).addScaledVector(b,6*t-6*g).addScaledVector(v,3*g-2*t).normalize();
   x.lerpVectors(x0,x1,t);y.crossVectors(z,x).normalize();x.crossVectors(y,z);k.makeBasis(x,y,z).setPosition(p);m.setMatrixAt(i,k)}
  m.instanceMatrix.needsUpdate=true}}
(()=>{
// ---- 1. RANGER: the standard walker. Twin rotary cannons, and a door in the back.
function ranger(crew){
 const M=frame({stance:.56,hip:1.56,low:.92,waist:.14,bones:[.76,.74,.48],tilt:.42,dir:1,hipz:-.1,footz:.0,ankle:.13,stride:1.25,lift:.3,bob:.045,raise:0,recoil:.05,cadence:.72,droop:.16,gun:{n:26,wait:.055}}),{torso}=M,lo=slope(.2,.56,.72,.8),mid=slope(.72,.8,1.14,.66),hi=slope(1.14,.66,1.62,.22);
 M.leg(heavyLeg());legRams(M);
 const rows=[[.04,.42,-.44,.42,.12,SHADE],[.2,.6,-.64,.56,.14,TAN],[.72,.7,-.74,.8,.16,TAN],[1.14,.68,-.74,.66,.16,TAN],[1.62,.48,-.62,.22,.12,LITE]];
 part(torso,2,s=>{hullPelvis(s,.5);
  s.loft(rows.map(([y,w,r,f,k])=>[[-w,r+k],[-w,f-k],[-w+k,f],[w-k,f],[w,f-k],[w,r+k],[w-k,r],[-w+k,r]].map(([x,z])=>V3(x,y,z))),(i,j,cap)=>cap?(i===1?SHADE:crew?null:LITE):crew&&j===6?null:rows[i][5]);if(crew)seat(s,.1,-.1);
  // Front armour: lower tile, two upper tiles with a gap for the sight, vision blocks above.
  tile(s,lo,.52,0,.84,.4,.05,LITE);for(const q of [-1,1])tile(s,mid,.5,q*.27,.44,.36,.06,LITE);s.box(0,.99,.77,.09,.3,.04,DARK,mid.rx);
  tile(s,hi,.32,0,.86,.17,.05,DARK,false);if(crew)vision(s,hi,.36,[-.27,0,.27]);else{tile(s,hi,.34,0,.7,.16,.08,LITE)}tile(s,hi,.77,0,.6,.2,.04,TAN);
  s.star(-.27,.93,.825,.11,BONE);stencil(s,'21',.27,.93,.825,.16);for(const q of [-1,1]){s.tube([[q*.3,.24,.6],[q*.3,.2,.68],[q*.3,.3,.7],[q*.3,.34,.64]],.022,METAL,7)}
  for(const q of [-1,1]){
   sidePlate(s,q,.68,.68,.3,.5,.5,LITE,.06);sidePlate(s,q,.68,.72,-.34,.56,.56,SHADE,.04);louvre(s,q*.73,.74,-.34,.4,.36,6,q);smoke(s,q,.56,1.34,.1);}
 });
 // Side power packs leave the back free for the door.
 for(const q of [-1,1])part(G(torso,q*.6,0,-.66),12+q,s=>{s.cast([[.22,.14,-.3,.2,.05,SHADE],[.3,.18,-.36,.24,.06,TAN],[1.16,.18,-.36,.24,.06,TAN],[1.26,.13,-.3,.18,.05,LITE]]);louvre(s,0,.8,-.37,.22,.44,7,'z');s.box(0,.4,-.375,.26,.18,.03,RED);s.bolts('z',[[-.1,.46,-.395],[.1,.46,-.395],[-.1,.34,-.395],[.1,.34,-.395]],.016);stack(s,0,1.24,-.05,.5);s.box(q*.19,.62,-.06,.03,.4,.34,SHADE);s.bar([q*.215,.5,.05],[q*.215,.74,.05],.03,DARK)});
 // Back door. Crewed: it drops into a ramp with treads. Self-driven: a fixed plate with the ammunition locker.
 const door=G(torso,0,.14,-.68);part(door,6,s=>{s.box(0,.5,-.03,.74,1.0,.07,LITE);s.box(0,.5,-.075,.6,.84,.03,TAN);for(const y of [.14,.86])for(const a of [-1,1])s.bolts('z',[[a*.31,y,-.08]],.022);s.star(0,.66,-.1,.13,RED);for(const a of [-1,1])s.drum('x',a*.28,0,-.03,.045,.14,METAL,10);if(crew){for(let i=0;i<4;i++)s.box(0,.14+i*.23,.02,.56,.035,.05,METAL);s.bar([-.16,.4,-.12],[.16,.4,-.12],.03,DARK)}else{s.box(0,.32,-.15,.5,.34,.14,DARK);s.box(0,.32,-.225,.42,.04,.02,BRASS)}});
 if(crew){M.hatches.push({g:door,ax:'x',by:-2.15});const lid=G(torso,0,1.62,.2);part(lid,7,s=>{s.cast([[-.02,.49,-.86,.04,.1,SHADE],[.05,.47,-.84,.02,.1,LITE]]);s.cast([[.05,.28,-.66,-.16,.1,DARK],[.1,.26,-.64,-.18,.1,TAN]]);s.bar([-.1,.14,-.42],[.1,.14,-.42],.03,METAL);for(const a of [-1,1])s.drum('x',a*.3,.03,.03,.045,.18,METAL,10);s.box(-.36,.12,-.24,.13,.13,.13,DARK);s.box(-.36,.13,-.17,.09,.06,.012,0x7fc0d0)});M.hatches.push({g:lid,ax:'x',by:.95})}
 else sensor(M,0,1.66,-.2);
 part(torso,9,s=>{aerial(s,-.6,1.26,-.5,1.15);for(const q of [-1,1]){guardLamp(s,M,q*.44,1.22,.69)}});
 M.arm(rotaryArm([.74,1.06,-.02]));
 M.extra=(p,g,t)=>{if(M.scan)M.scan.rotation.y=.6*Math.sin(t*.8)};
 M.info={seatY:.1-.34,seatZ:-.1,path:[[0,-3.1],[0,-1.95]],yaw:0,climb:[[0,0,-1.95],[0,'T-.3',-1.5],[0,'T.08',-1.05],[0,'T.12',-.62]]};return M}

// ---- 2. MAVERICK: the heavy. A plain armoured hull with a full set of long horns across the bow.
function maverick(crew){
 const M=frame({stance:.68,hip:1.52,low:1.0,waist:.14,bones:[.76,.72,.46],tilt:.4,dir:1,hipz:-.1,footz:.02,ankle:.13,stride:1.05,lift:.27,bob:.04,raise:0,recoil:.34,cadence:.6,droop:.1}),{torso}=M,lo=slope(.2,.72,.62,.98),hi=slope(.62,.98,1.2,.6),top=slope(1.2,.6,1.5,.32);
 M.leg(heavyLeg(TAN,LITE,{w:1.18}));legRams(M,1.15);
 const rows=[[.04,.5,-.56,.54,.14,SHADE],[.2,.78,-.82,.72,.16,TAN],[.62,.9,-.95,.98,.18,TAN],[1.2,.84,-.92,.6,.18,TAN],[1.5,.62,-.78,.32,.14,LITE]];
 part(torso,2,s=>{hullPelvis(s,.62);s.cast(rows,crew);if(crew)seat(s,.02,-.16);
  // Bow plates, then the horns on a steel ram beam with a boss at the root of each.
  tile(s,lo,.5,0,1.1,.36,.06,SHADE);for(const q of [-1,1])tile(s,hi,.36,q*.36,.62,.42,.07,LITE);tile(s,hi,.83,0,1.14,.15,.05,DARK,false);if(crew)vision(s,hi,.84,[-.38,-.13,.13,.38],.15);else tile(s,hi,.84,0,1.0,.15,.08,LITE);tile(s,top,.5,0,.8,.26,.04,TAN);
  // The beam sits low so the horns sweep out under the howitzers and turn up outside them.
  s.box(0,.42,1.05,1.36,.2,.16,DARK);s.box(0,.42,1.14,1.2,.1,.03,METAL);for(const a of [-.45,-.15,.15,.45])s.bolts('z',[[a,.42,1.165]],.026);
  for(const q of [-1,1]){s.box(q*.5,.42,.9,.16,.18,.3,DARK);s.lathe('x',q*.66,.42,1.05,q>0?[[0,.15],[.08,.16],[.14,.15],[.16,.11]]:[[0,.15],[-.08,.16],[-.14,.15],[-.16,.11]],METAL,16);
   s.tube([[.78,.42,1.05],[1.06,.38,1.09],[1.4,.38,1.18],[1.7,.48,1.32],[1.88,.72,1.47],[1.93,1.0,1.6],[1.9,1.16,1.66]].map(([x,y,z])=>[q*x,y,z]),[.12,.12,.11,.092,.066,.034,.008],i=>i<2?0xb39b70:i<4?BONE:i<5?0xcfc3a4:METAL,14);s.lathe('x',q*.86,.41,1.06,q>0?[[0,.125],[0,.14],[.05,.14],[.05,.125]]:[[0,.125],[0,.14],[-.05,.14],[-.05,.125]],METAL,14);
   sidePlate(s,q,.88,.62,.22,.5,.72,LITE,.06);sidePlate(s,q,.88,.62,-.52,.5,.5,LITE,.06);stencil(s,'07',q*.95,.64,-.52,.22,q);s.star(q*.95,.64,.24,.15,BONE,'x',.01);smoke(s,q,.66,1.4,.06);
   s.tube([[q*.42,.3,.9],[q*.42,.24,1.0],[q*.42,.36,1.03],[q*.42,.4,.95]],.026,METAL,7);stack(s,q*.44,1.3,-.9,.62);s.box(q*.44,1.24,-.9,.24,.16,.24,DARK)}
  // Engine deck and tail plate.
  louvre(s,0,.5,-.96,.84,.34,6,'z');for(const q of [-1,1]){s.box(q*.62,.82,-.97,.22,.26,.08,DARK);s.box(q*.62,.82,-1.02,.16,.08,.02,RED)}rearRungs(s,.1,-1.1,5,.42,.27);
  for(const q of [-1,1])s.lathe('z',q*.66,1.2,-.66,[[0,0],[0,.13],[.02,.14],[.62,.14],[.64,.13],[.64,0]],SHADE,14)});
 if(crew){for(const q of [-1,1]){const g=G(torso,q*.6,1.5,-.24);part(g,8+q,s=>{s.box(-q*.3,.02,0,.59,.06,1.06,TAN);s.box(-q*.3,.065,0,.44,.03,.8,LITE);s.bar([-q*.46,.12,-.14],[-q*.46,.12,.14],.03,METAL);for(const z of [-.36,.36])s.drum('z',0,.03,z,.05,.2,METAL,10);if(q>0){s.box(-.22,.14,.3,.15,.14,.13,DARK);s.box(-.22,.15,.37,.11,.07,.012,0x7fc0d0)}});M.hatches.push({g,ax:'z',by:-q*1.9})}}
 else{part(torso,10,s=>{s.box(0,1.53,-.26,1.1,.07,1.0,TAN)});sensor(M,0,1.6,-.16)}
 part(torso,9,s=>{aerial(s,.68,1.34,-.3,1.2);for(const q of [-1,1])guardLamp(s,M,q*.66,1.06,.78)});
 M.arm({at:[.94,1.06,-.1],elbow:[.42,-.1,.02],muzzles:[[0,0,1.38]],
  upper(s,q){s.drum('x',q*.06,0,0,.22,.3,DARK,18);s.box(q*.22,-.06,0,.16,.46,.4,TAN);s.side([[-.4,.1],[-.34,.3],[.3,.3],[.44,.12],[.44,.05],[-.4,.05]],q*.06,q*.62,LITE,TAN);s.box(q*.63,.17,0,.04,.24,.7,RED);s.bolts('x',[[q*.655,.22,-.26],[q*.655,.22,.26],[q*.655,.1,-.26],[q*.655,.1,.26]],.02);s.bar([q*.2,.34,-.24],[q*.5,.34,-.24],.03,METAL)},
  mount(s,q){cradle(s,q,TAN,.44);
   // Six-round autoloader drum under the breech, with its rammer.
   s.drum('x',0,-.34,-.2,.24,.34,DARK,20);for(const a of [-1,1]){s.drum('x',a*.18,-.34,-.2,.2,.03,SHADE,20);for(let i=0;i<6;i++){const t=i*PI/3;s.drum('x',a*.2,-.34+.125*Math.cos(t),-.2+.125*Math.sin(t),.045,.02,BRASS,10)}}s.box(0,-.2,-.34,.2,.2,.18,METAL,.4);for(const a of [-1,1])buffer(s,a*.12,.2,.1,.72,.058);s.lathe('z',0,0,.42,[[0,.2],[.08,.21],[.22,.21],[.26,.17]],DARK,18)},
  gun(s){s.lathe('z',0,0,.5,[[0,.14],[.42,.13],[.44,.155],[.5,.155],[.52,.14],[.6,.14],[.62,.19],[.84,.19],[.86,.17],[.86,.11,BLACK],[.5,.105,BLACK],[.5,0,BLACK]],METAL,18);for(const a of [-1,1])for(let i=0;i<2;i++)s.box(a*.18,0,1.18+i*.09,.05,.15,.045,BLACK)}});
 M.extra=(p,g,t)=>{if(M.scan)M.scan.rotation.y=.6*Math.sin(t*.7)};
 M.info={seatY:.02-.34,seatZ:-.16,path:[[0,-3],[0,-1.62]],yaw:0,climb:[[0,0,-1.55],[0,'T.1',-1.5],[0,'T.8',-1.45],[0,'T1.35',-1.1]]};return M}

// ---- 3. GUNSLINGER: long-legged overwatch walker. The brim is overhead armour, the revolvers are revolver cannon.
function gunslinger(crew){
 const M=frame({stance:.44,hip:1.98,low:1.12,waist:.13,bones:[.94,.92,.0],tilt:0,dir:1,hipz:-.04,footz:.0,ankle:.2,stride:1.35,lift:.26,bob:.045,raise:0,recoil:.2,cadence:.62,droop:.42,gun:{n:8,wait:.16}}),{torso}=M,lo=slope(.2,.4,.62,.6),mid=slope(.62,.6,1.12,.58),hi=slope(1.12,.58,1.36,.42);
 M.leg({
  thigh(s,q){joint(s,q,.2,.32);s.side([[-.13,-.02],[.12,.06],[.17,-.16],[.14,-.78],[.07,-.92],[-.08,-.92],[-.14,-.6]],-.12,.12,TAN,SHADE);s.side([[.1,.06],[.22,.02],[.26,-.1],[.22,-.62],[.12,-.72]],-.16,.16,LITE,TAN);for(const y of [-.06,-.56])for(const a of [-1,1])s.bolts('z',[[a*.12,y,.255+y*.05]],.018);s.box(0,-.32,.245,.2,.025,.02,SHADE);s.box(q*.135,-.42,.02,.04,.42,.16,RED);s.bolts('x',[[q*.16,-.26,.02],[q*.16,-.58,.02]],.018);s.tube([[-q*.13,-.1,-.08],[-q*.17,-.4,-.13],[-q*.13,-.8,-.06]],.02,BLACK,7)},
  shin(s,q){joint(s,q,.17,.36);s.side([[.1,.2],[.22,.16],[.26,.0],[.2,-.18],[.1,-.16]],-.17,.17,DARK,METAL);s.side([[-.1,-.04],[.1,-.04],[.12,-.5],[.08,-.92],[-.07,-.92],[-.12,-.5]],-.1,.1,TAN,SHADE);s.side([[.1,-.22],[.18,-.24],[.16,-.74],[.09,-.78]],-.14,.14,LITE,TAN);for(const y of [-.32,-.64])for(const a of [-1,1])s.bolts('z',[[a*.1,y,.19]],.018);s.side([[-.2,-.34],[-.1,-.28],[-.08,-.76],[-.16,-.72]],-.09,.09,SHADE);s.lathe('y',0,-.96,0,[[0,.1],[.1,.1],[.1,.13],[.16,.13]],CHROME,12);s.bar([q*.12,-.08,-.06],[q*.12,-.84,-.04],.026,BLACK)},
  hock(){},
  foot(s){s.ball(0,.02,0,.14,METAL,.11);s.cast([[-.2,.2,-.2,.24,.07,RUBBER],[-.14,.2,-.2,.24,.07,DARK],[-.05,.16,-.16,.18,.06,TAN],[.0,.11,-.1,.1,.04,TAN]]);s.side([[.16,-.2],[.16,-.05],[.36,-.08],[.5,-.14],[.53,-.2]],-.17,.17,TAN,LITE);s.box(0,-.185,.36,.32,.03,.34,RUBBER);s.box(0,-.1,.47,.26,.07,.04,METAL,-.9);
   // Recoil spur: a spade that digs in behind the heel when the guns fire.
   for(const a of [-1,1]){s.bar([a*.13,-.06,-.12],[a*.08,-.08,-.4],.045,METAL);s.drum('x',a*.13,-.06,-.12,.05,.06,DARK,10)}s.side([[-.38,.0],[-.34,-.02],[-.42,-.2],[-.5,-.2]],-.15,.15,LITE,METAL)}});
 for(const L of M.legs)for(const a of [-1,1])M.ram(L.g[0],[a*.08,-.3,-.14],L.g[1],[a*.07,-.34,-.12],.036);
 const rows=[[.06,.34,-.36,.32,.1,SHADE],[.2,.46,-.5,.4,.12,TAN],[.62,.6,-.58,.6,.15,TAN],[1.12,.64,-.6,.58,.15,TAN],[1.36,.5,-.5,.42,.13,LITE]];
 part(torso,2,s=>{hullPelvis(s,.4);
  s.loft(rows.map(([y,w,r,f,k])=>[[-w,r+k],[-w,f-k],[-w+k,f],[w-k,f],[w,f-k],[w,r+k],[w-k,r],[-w+k,r]].map(([x,z])=>V3(x,y,z))),(i,j,cap)=>cap?(i===1?SHADE:crew?null:LITE):crew&&j===2?null:rows[i][5]);if(crew)seat(s,.16,-.14);
  for(const q of [-1,1]){sidePlate(s,q,.61,.86,.02,.44,.62,LITE,.05);stencil(s,'45',q*.668,.88,.02,.2,q);louvre(s,q*.56,.42,-.1,.36,.16,3,q);smoke(s,q,.48,1.34,.16)}
  // Back pack: engine between two drums that feed the arms.
  s.cast([[.24,.24,-.9,-.5,.05,SHADE],[.32,.28,-.94,-.5,.06,TAN],[1.1,.28,-.94,-.5,.06,TAN],[1.2,.22,-.88,-.5,.05,LITE]]);louvre(s,0,.72,-.95,.4,.5,7,'z');for(const q of [-1,1]){s.lathe('y',q*.48,.42,-.74,[[0,0],[0,.19],[.03,.21],[.26,.21],[.28,.225],[.32,.225],[.34,.21],[.6,.21],[.63,.19],[.63,0]],SHADE,18);s.box(q*.48,.72,-.955,.16,.2,.02,RED);stack(s,q*.14,1.16,-.74,.34)}
  // Cupola under the brim: the slot runs right round the front.
  s.cast([[1.36,.42,-.42,.34,.12,DARK],[1.56,.42,-.42,.34,.12,BLACK]],crew);for(const q of [-1,1])for(const z of [-.3,.1])s.box(q*.43,1.46,z,.05,.2,.07,METAL)});
 if(crew)for(const [x,z,r] of [[0,.347,0],[-.26,.345,0],[.26,.345,0]])lamp(torso,x,1.47,z,.085,0x8fd0de,.2);else{lamp(torso,0,1.47,.345,.03,0x5a1410,.56);M.eye=lamp(torso,0,1.47,.36,.05,0xff3b22);for(const q of [-1,1])lamp(torso,q*.35,1.47,.3,.03,0xffb43a)}
 // Chest: for the crewed one it drops to make the step.
 const chest=crew?G(torso,0,.2,.38):torso,f=(a,b)=>crew?slope(a.at(0)[0]-.2,a.at(0)[1]-.38,a.at(1)[0]-.2,a.at(1)[1]-.38):a,cy=crew?-.2:0,cz=crew?-.38:0;
 part(chest,4,s=>{const L=f(lo),C=f(mid);if(crew)s.loft([[.2,.4,.34],[.62,.6,.45],[1.12,.58,.49],[1.36,.42,.37]].map(([y,z,w])=>[V3(-w,y+cy,z+cz),V3(w,y+cy,z+cz),V3(w*.95,y+cy,z+cz-.06),V3(-w*.95,y+cy,z+cz-.06)]),(i,j)=>i===3?LITE:TAN);
  tile(s,L,.5,0,.62,.36,.05,SHADE);for(const q of [-1,1])tile(s,C,.5,q*.225,.42,.42,.06,LITE);s.star(-.225,.88+cy,.665+cz,.12,BONE);s.box(.225,.88+cy,.66+cz,.2,.05,.02,RED);tile(s,f(hi),.5,0,.56,.2,.04,LITE);if(crew)for(let i=0;i<4;i++)s.box(0,.3+i*.24+cy,.44+i*.03+cz-.02,.56,.035,.06,METAL);for(const q of [-1,1])s.drum('x',q*.22,.2+cy,.4+cz,.045,.14,METAL,10)});
 const hat=G(torso,0,1.57,-.42);part(hat,5,s=>{
  // Overhead plate with folded edges: shrapnel and top-down fire meet this first.
  const P=(x,y,z)=>V3(x,y,z+.42),in0=[[-.5,.66],[.5,.66],[.66,.44],[.66,-.46],[.5,-.66],[-.5,-.66],[-.66,-.46],[-.66,.44]],out=[[-.6,.94,-.03],[.6,.94,-.03],[.96,.6,.14],[.96,-.58,.14],[.6,-.9,-.02],[-.6,-.9,-.02],[-.96,-.58,.14],[-.96,.6,.14]];
  s.loft([in0.map(([x,z])=>P(x,0,z)),out.map(([x,z,y])=>P(x,y,z)),out.map(([x,z,y])=>P(x*.995,y+.055,z*.995)),in0.map(([x,z])=>P(x,.07,z))],(i,j,cap)=>cap?(i===1?SHADE:TAN):i===1?SHADE:i===2?METAL:j%2?LITE:TAN);
  for(const [x,z,y] of out)s.bolts('y',[[x*.9,y*.8+.07,z*.9+.42]],.024);for(const q of [-1,1])for(const z of [-.34,.34])s.box(q*.8,.125,z+.42,.3,.03,.05,SHADE,0,0,q*.42);
  // Low crown with the hatch, and the squadron band round it.
  s.cast([[.07,.44,-.44,.4,.14,RED],[.15,.44,-.44,.4,.14,RED],[.3,.38,-.38,.33,.13,TAN],[.33,.34,-.34,.29,.12,LITE]].map(r=>[r[0],r[1],r[2]+.42,r[3]+.42,r[4],r[5]]));s.star(0,.115,.83,.055,BONE);s.lathe('y',0,.33,.4,[[0,.22],[.03,.22],[.04,.19],[.04,0]],SHADE,18);s.bar([-.08,.4,.4],[.08,.4,.4],.026,METAL);s.box(.26,.38,.58,.11,.11,.11,DARK);s.box(.26,.39,.64,.08,.05,.012,0x7fc0d0);aerial(s,-.3,.32,.12,.85)});
 if(crew)M.hatches.push({g:chest,ax:'x',by:2.0},{g:hat,ax:'x',by:-.8});
 part(torso,9,s=>{for(const q of [-1,1])guardLamp(s,M,q*.42,1.22,.56)});
 M.arm({at:[.7,1.1,-.02],elbow:[.24,-.52,.04],muzzles:[[0,.1,1.98]],
  upper(s,q){s.drum('x',q*.06,0,0,.17,.26,DARK,18);s.box(q*.2,-.05,0,.13,.34,.28,TAN);s.side([[-.26,.06],[-.22,.2],[.2,.2],[.3,.08],[.3,.03],[-.26,.03]],q*.06,q*.4,LITE,TAN);s.box(q*.41,.11,0,.035,.15,.46,RED);s.side([[-.11,-.14],[.11,-.14],[.1,-.52],[-.08,-.52]],q*.14,q*.27,TAN,SHADE);s.drum('x',q*.2,-.52,.04,.13,.16,DARK,16);
   belt(s,[[-q*.22,-.28,-.72],[q*.02,-.2,-.74],[q*.2,-.26,-.56],[q*.24,-.44,-.34],[q*.24,-.5,-.14]],.13,15)},
  mount(s,q){// Open frame round the revolving chamber: feed at the back, top strap and recoil sleds.
   s.drum('x',0,0,0,.14,.4,DARK,16);s.cast([[-.17,.12,-.42,.04,.04,SHADE],[-.11,.16,-.46,.08,.04,TAN],[.13,.16,-.46,.08,.04,TAN],[.2,.11,-.4,.02,.03,LITE]]);s.box(q*.178,0,-.2,.03,.16,.34,RED);s.bolts('x',[[q*.197,.05,-.32],[q*.197,.05,-.08],[q*.197,-.05,-.32],[q*.197,-.05,-.08]],.016);s.box(0,.25,.3,.13,.07,.66,0x585b5e);s.box(0,-.23,.3,.16,.08,.66,0x585b5e);s.cast([[-.27,.15,.58,.72,.03,0x585b5e],[.28,.15,.58,.72,.03,0x6a6d70]]);s.box(0,.31,.1,.09,.06,.22,DARK);s.box(0,.32,.215,.06,.035,.01,0x7fc0d0);for(const a of [-1,1])buffer(s,a*.1,-.24,.6,.56,.04);s.box(0,0,-.48,.2,.16,.05,METAL)},
  gun(s){s.lathe('z',0,.1,.66,[[0,.095],[.1,.095],[.12,.075],[.5,.07],[.5,.085],[.56,.085],[.56,.066],[1.08,.06],[1.08,.095],[1.3,.095],[1.3,.05,BLACK],[1.0,.045,BLACK],[1.0,0,BLACK]],0x44474b,14);for(const a of [-1,1])for(let i=0;i<3;i++)s.box(a*.09,.1,1.78+i*.06,.03,.1,.03,BLACK);for(let i=0;i<5;i++)s.lathe('z',0,.1,.8+i*.07,[[0,.07],[0,.088],[.025,.088],[.025,.07]],DARK,14)},
  spin:{at:[0,.0,.31],build(s){s.lathe('z',0,0,-.22,[[0,0],[0,.18],[.03,.2],[.42,.2],[.45,.18],[.45,0]],0x74777c,20);for(let i=0;i<5;i++){const a=i*2*PI/5;s.lathe('z',.12*Math.sin(a),.12*Math.cos(a),.235,[[0,.042],[.01,.042],[.01,0]],BLACK,10);const b=a+PI/5;s.box(.192*Math.sin(b),.192*Math.cos(b),.04,.05,.05,.3,0x4a4d51,0,0,-b)}}}});
 M.extra=(p,g,t)=>{if(!crew)M.eye.position.x=.2*Math.sin(t*2)};
 M.info={seatY:.16-.34,seatZ:-.14,path:[[0,3.1],[0,1.75]],yaw:PI,climb:[[0,0,1.75],[0,'T-.4',1.2],[0,'T.16',.75],[0,'T.16',.28]]};return M}

// ---- 4. ROUGHNECK: a siege and recovery walker built on oilfield hydraulics.
function roughneck(crew){
 const M=frame({stance:.76,hip:1.4,low:.94,waist:.14,bones:[.7,.68,.2],tilt:0,dir:1,hipz:0,footz:.02,ankle:.13,stride:.98,lift:.24,bob:.035,raise:1.45,recoil:.42,cadence:.66,droop:.1}),{torso}=M,Y=OCHRE,YL=OCHL;
 const legs=heavyLeg(Y,YL,{w:1.25,foot(s){s.ball(0,.05,0,.15,METAL,.12);s.cast([[-.13,.36,-.38,.46,.13,RUBBER],[-.07,.36,-.38,.46,.13,DARK],[.0,.28,-.28,.34,.1,OCHRE],[.06,.17,-.17,.2,.06,OCHRE]]);for(const a of [-1,1]){s.side([[-.22,-.06],[-.16,.04],[.2,.04],[.3,-.06]],a*.3,a*.36,DARK);s.box(a*.42,-.1,.04,.14,.05,.34,METAL);s.bar([a*.3,.06,.04],[a*.44,-.08,.04],.05,CHROME)}for(let i=0;i<5;i++)s.box(-.22+i*.11,-.035,.435,.05,.05,.03,i%2?BLACK:OCHL,-.5,0,.3);s.bolts('y',[[-.2,.02,.24],[.2,.02,.24],[-.2,.02,-.2],[.2,.02,-.2]],.026)}});
 M.leg(legs);for(const L of M.legs){for(const a of [-1,1])M.ram(L.g[0],[a*.13,-.14,-.21],L.g[1],[a*.12,-.36,-.15],.05);M.ram(L.g[0],[L.q*.27,-.12,.1],L.g[1],[L.q*.25,-.3,.06],.045)}
 const cf=slope(.34,1.1,.86,1.16),cw=slope(.86,1.16,1.66,.84);
 part(torso,2,s=>{hullPelvis(s,.66);
  // Welded chassis: two box rails, cross members, deck, and bumpers you can winch from.
  for(const q of [-1,1]){s.box(q*.58,.16,0,.2,.26,2.16,Y);s.box(q*.69,.16,0,.03,.14,1.9,SHADE);for(let i=0;i<6;i++)s.bolts('x',[[q*.71,.16,-.85+i*.34]],.022);}
  s.box(0,.16,0,1.0,.2,2.0,DARK);s.box(0,.3,0,1.38,.04,2.14,DARK);for(const [z,k] of [[1.1,1],[-1.1,-1]]){s.box(0,.16,z,1.46,.3,.1,DARK);for(const q of [-1,1]){for(let i=0;i<3;i++)s.front([[q*(.36+i*.13),.03],[q*(.42+i*.13),.03],[q*(.48+i*.13),.29],[q*(.42+i*.13),.29]],z+k*.05,z+k*.062,YL);s.tube([[q*.2,.08,z+k*.05],[q*.2,.06,z+k*.14],[q*.2,.2,z+k*.16],[q*.2,.22,z+k*.06]],.026,METAL,7)}}s.drum('x',0,.16,1.14,.09,.26,METAL,14);
  // Powerpack under a bolted cowl, with cooler, filters and stacks.
  s.cast([[.32,.58,-1.02,-.22,.08,SHADE],[.44,.62,-1.06,-.2,.1,Y],[1.02,.62,-1.06,-.2,.1,Y],[1.18,.52,-.96,-.28,.09,YL]]);louvre(s,0,.72,-1.07,.84,.44,7,'z');for(const q of [-1,1]){louvre(s,q*.625,.74,-.6,.5,.36,5,q);stack(s,q*.42,1.14,-.82,.62);s.lathe('y',q*.2,1.16,-.5,[[0,.11],[.05,.13],[.2,.13],[.24,.08],[.24,0]],METAL,16);s.bolts('y',[[q*.44,1.19,-.36],[q*.1,1.19,-.9]],.022)}
  // Folded lattice jib over the back, for lifting wrecks and swapping its own guns.
  const J=(a,b,u)=>[a*.14,1.5+b*.11-.18*u,-.3-1.12*u];for(const a of [-1,1])for(const b of [-1,1])s.bar(J(a,b,0),J(a,b,1),.038,YL);for(let i=0;i<6;i++){const u=i/5;for(const [a,b,c,d] of [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]]){s.bar(J(a,b,u),J(c,d,u),.026,Y);if(i<5)s.bar(J(a,b,u),J(c,d,u+.2),.02,Y)}}
  for(const a of [-1,1])s.bar([a*.2,1.14,-.3],[a*.14,1.52,-.3],.07,DARK);s.drum('x',0,1.32,-1.46,.1,.1,RED,16);s.bar([0,1.24,-1.5],[0,.98,-1.5],.02,BLACK);s.tube([[0,.98,-1.5],[.05,.92,-1.5],[.03,.84,-1.5],[-.05,.86,-1.5]],.022,METAL,7);s.drum('x',0,1.28,-.34,.12,.28,METAL,16);
  // Ready ammunition lockers beside the cab.
  for(const q of crew?[-1]:[-1,1]){s.box(q*.58,.56,.3,.24,.48,.7,SHADE);s.box(q*.705,.6,.3,.02,.3,.56,Y);s.bar([q*.73,.6,.2],[q*.73,.6,.4],.025,DARK)}
  if(crew){seat(s,.3,.36);
   // Armoured cab: plate to the waist, barred glass above, roof you can stand on.
   const P=(x,y,z)=>[x*.48,y,z];tile(s,cf,.5,0,.94,.5,.06,Y);s.star(0,.6,1.215,.15,BONE);for(const x of [-1,1]){s.bar(P(x,.34,1.1),P(x,.86,1.14),.08,Y);s.bar(P(x,.86,1.14),P(x,1.72,.82),.08,Y);s.bar(P(x,.34,-.04),P(x,1.72,-.04),.09,Y)}
   s.box(-.48,.6,.52,.05,.54,1.1,Y);s.box(0,1.05,-.1,.94,1.4,.05,SHADE);s.cast([[1.72,.54,-.1,.9,.08,Y],[1.79,.54,-.1,.92,.08,YL],[1.84,.44,-.02,.78,.08,YL]]);for(let i=0;i<5;i++){const x=-.32+i*.16,a=cw.at(.04,.03),b=cw.at(.98,.03);s.bar([x,a[0],a[1]],[x,b[0],b[1]],.026,DARK)}for(const u of [.02,.5]){const a=cw.at(u,.03);s.bar([-.48,a[0],a[1]],[.48,a[0],a[1]],.035,DARK)}
   for(let i=0;i<3;i++)s.bar([-.49,.98+i*.24,.0],[-.49,.98+i*.24,1.06-i*.1],.026,DARK);s.lathe('y',-.14,1.84,.34,[[0,.2],[.03,.2],[.04,.17],[.04,0]],SHADE,18);rungs(s,1,.84,-.42,.36,3,.34,.27);s.bar([.5,.34,-.1],[.5,1.6,-.1],.035,LITE)}
  else{// Gun-laying block where the cab would be.
   s.cast([[.32,.44,.02,1.06,.1,SHADE],[.44,.48,-.02,1.12,.12,Y],[.84,.48,-.02,1.08,.12,Y],[1.06,.36,.06,.78,.1,YL]]);const k=slope(.44,1.12,.84,1.08),t=slope(.84,1.08,1.06,.78);tile(s,k,.5,0,.68,.32,.06,YL);s.star(0,.64,1.17,.12,BONE);tile(s,t,.5,0,.5,.24,.04,Y);for(const q of [-1,1])sidePlate(s,q,.47,.64,.5,.3,.7,YL,.04);stencil(s,'12',.5+.03,.64,.5,.18,1);stencil(s,'12',-.5-.03,.64,.5,.18,-1)}
  aerial(s,-.56,1.16,-.3,1.1)});
 if(crew){pane(torso,[-.46,.88,1.13],[.46,.88,1.13],[.46,1.7,.82],[-.46,1.7,.82]);pane(torso,[-.47,.88,0],[-.47,.88,1.12],[-.47,1.7,.82],[-.47,1.7,0]);
  const d=G(torso,.5,0,1.08);part(d,5,s=>{s.box(0,.6,-.54,.06,.54,1.02,Y);s.box(.035,.6,-.54,.02,.4,.84,YL);s.bolts('x',[[.05,.76,-.18],[.05,.76,-.9],[.05,.44,-.18],[.05,.44,-.9]],.02);stencil(s,'12',.05,.6,-.54,.2,1);s.bar([.06,.78,-.94],[.06,.66,-.94],.03,DARK);for(let i=0;i<3;i++)s.bar([0,.98+i*.24,-1.02],[0,.98+i*.24,-.06-i*.1],.026,DARK);s.bar([0,.86,-1.04],[0,1.68,-1.04],.045,Y);s.bar([0,1.68,-1.04],[0,1.68,-.3],.045,Y);s.bar([0,.86,.02],[0,1.68,-.3],.045,Y);for(const y of [.44,.76])s.drum('y',0,y,0,.045,.14,METAL,10)});pane(d,[0,.88,-1.02],[0,.88,0],[0,1.66,-.29],[0,1.66,-1.02]);M.hatches.push({g:d,ax:'y',by:-1.7,from:.25})}
 else{sensor(M,0,1.1,.36,Y)}
 part(torso,9,s=>{for(const q of [-1,1])guardLamp(s,M,q*(crew?.4:.36),crew?1.95:.44+.52,crew?.86:1.1)});
 M.arm({at:[.72,.62,-.16],elbow:[.5,.1,.0],muzzles:[[0,0,2.22]],
  upper(s,q){s.box(0,-.08,0,.12,.52,.5,DARK);s.drum('x',q*.2,.1,0,.2,.36,METAL,18);s.bolts('x',[[q*.065,-.26,.18],[q*.065,-.26,-.18]],.03);s.side([[-.3,-.3],[-.26,-.1],[.2,-.1],[.26,-.3]],q*.06,q*.3,Y,YL)},
  mount(s,q){// Long-recoil cradle: the barrel runs back half a metre through the lattice sleeve.
   s.drum('x',0,0,0,.2,.48,DARK,18);s.cast([[-.24,.17,-.62,.36,.05,SHADE],[-.17,.23,-.7,.42,.06,Y],[.17,.23,-.7,.42,.06,Y],[.25,.17,-.62,.34,.05,YL]]);s.box(q*.245,0,-.2,.035,.24,.6,RED);s.bolts('x',[[q*.268,.08,-.44],[q*.268,-.08,-.44],[q*.268,.08,.04],[q*.268,-.08,.04]],.02);s.box(0,0,-.74,.3,.26,.08,METAL);for(const a of [-1,1]){buffer(s,a*.12,.29,-.3,1.5,.066);s.box(a*.12,.27,-.24,.1,.08,.1,DARK)}
   const r=.2,C=(a,z)=>[r*Math.sin(a),r*Math.cos(a),z];for(let i=0;i<6;i++){const a=i*PI/3;s.bar(C(a,.4),C(a,1.14),.03,YL);for(let j=0;j<3;j++)s.bar(C(a,.42+j*.24),C(a+PI/3,.66+j*.24),.02,Y)}for(const z of [.4,1.1])s.lathe('z',0,0,z,[[0,.16],[0,.235],[.07,.235],[.07,.16]],DARK,18);s.box(0,-.32,-.3,.28,.2,.44,SHADE);s.box(0,-.33,-.075,.2,.1,.02,BRASS);s.tube([[q*.16,-.1,-.5],[q*.3,-.3,-.46],[q*.06,-.48,-.3],[-q*.26,-.36,-.12]],.035,BLACK,8)},
  gun(s){s.lathe('z',0,0,.3,[[0,.12],[.86,.12],[.88,.1],[1.18,.095],[1.2,.13],[1.3,.13],[1.32,.095],[1.56,.09],[1.58,.15],[1.9,.15],[1.92,.13],[1.92,.08,BLACK],[1.5,.075,BLACK],[1.5,0,BLACK]],METAL,18);for(const a of [-1,1])for(let i=0;i<3;i++)s.box(a*.14,0,1.96+i*.085,.05,.14,.04,BLACK)}});
 M.extra=(p,g,t)=>{if(M.scan)M.scan.rotation.y=.55*Math.sin(t*.7)};
 M.info={seatY:.3-.34,seatZ:.36,path:[[2.9,.9],[1.5,.36]],yaw:-Q,climb:[[1.45,0,.36],[1.24,'T-.1',.36],[.62,'T.3',.36]]};return M}

Object.assign(made,{maverick,gunslinger,roughneck,ranger})
})();
// Four more.
(()=>{
// ---- MUSTANG: the light scout. Reverse knees, a caged cockpit, and a lightweight autocannon on each arm.
function mustang(crew){
 const M=frame({stance:.42,hip:1.66,low:.86,waist:.12,bones:[.78,.94,.2],tilt:0,dir:-1,hipz:-.06,footz:.04,ankle:.11,stride:1.5,lift:.36,bob:.06,raise:0,recoil:.16,cadence:.95,droop:.12,gun:{n:10,wait:.11}}),{torso}=M;
 M.leg({
  thigh(s,q){joint(s,q,.19,.3);s.side([[-.14,.02],[.13,.06],[.15,-.2],[.05,-.78],[-.07,-.78],[-.16,-.4]],-.1,.1,TAN,SHADE);s.side([[.09,.06],[.19,0],[.19,-.2],[.1,-.56],[.06,-.5]],-.14,.14,LITE,TAN);s.box(q*.115,-.3,0,.03,.34,.15,RED);s.bolts('x',[[q*.135,-.17,0],[q*.135,-.43,0]],.018);s.tube([[-q*.11,-.06,-.1],[-q*.15,-.36,-.15],[-q*.12,-.7,-.06]],.018,BLACK,7)},
  shin(s,q){joint(s,q,.15,.3);s.side([[-.09,-.02],[.09,0],[.08,-.5],[.05,-.9],[-.05,-.9],[-.1,-.5]],-.075,.075,TAN,SHADE);s.side([[.06,-.1],[.13,-.16],[.12,-.56],[.06,-.64]],-.105,.105,LITE,TAN);s.lathe('y',0,-.94,0,[[0,.07],[.1,.07],[.1,.095],[.15,.095]],CHROME,12);s.bar([q*.1,-.1,-.05],[q*.1,-.84,-.03],.024,BLACK);
   // Leaf springs down the back of the shin soak up a run.
   for(let i=0;i<3;i++)s.box(0,-.44-.02*i,-.125-.022*i,.11,.66-.16*i,.016,METAL,.05)},
  hock(s){s.drum('x',0,0,0,.085,.19,DARK,14);s.lathe('y',0,-.22,0,[[0,.065],[.2,.065],[.22,.05]],METAL,12)},
  foot(s){s.ball(0,.03,0,.1,METAL,.09);s.cast([[-.11,.15,-.15,.17,.05,RUBBER],[-.06,.15,-.15,.17,.05,DARK],[.02,.1,-.1,.1,.04,TAN]]);for(const a of [-1,1]){s.side([[.1,-.11],[.1,.02],[.28,-.01],[.44,-.07],[.46,-.11]],a*.03,a*.15,TAN,LITE);s.box(a*.09,-.1,.3,.13,.024,.3,RUBBER)}s.side([[-.14,-.11],[-.14,0],[-.3,-.05],[-.34,-.11]],-.07,.07,TAN,LITE)}});
 for(const L of M.legs)for(const a of [-1,1])M.ram(L.g[0],[a*.07,-.1,-.13],L.g[1],[a*.06,-.22,-.1],.032);
 const nose=slope(.16,.58,.5,.74),win=slope(.52,.72,1.3,.28);
 part(torso,2,s=>{hullPelvis(s,.38);
  // A shallow tub: armour to the elbows, and steel tube above it.
  s.cast([[.04,.3,-.4,.4,.1,SHADE],[.16,.42,-.5,.58,.12,TAN],[.5,.5,-.54,.74,.14,TAN],[.58,.46,-.5,.68,.12,LITE]],true);if(crew)seat(s,.08,-.1);else s.box(0,.55,.06,.84,.05,1.0,SHADE);
  tile(s,nose,.5,0,.56,.26,.05,LITE);s.star(-.3,.38,.73,.09,BONE);stencil(s,'88',.3,.38,.735,.13);
  for(const q of [-1,1]){sidePlate(s,q,.49,.36,.08,.3,.62,LITE,.045);stencil(s,'88',q*.545,.37,.08,.16,q);s.tube([[q*.24,.14,.58],[q*.24,.1,.66],[q*.24,.2,.69],[q*.24,.24,.62]],.02,METAL,7);
   // Cage: front posts, roof rails and rear hoop.
   s.tube([[q*.45,.56,.64],[q*.4,1.28,.26],[q*.4,1.4,.12],[q*.4,1.42,-.4],[q*.43,1.1,-.52],[q*.45,.56,-.52]],.034,DARK,9);s.bar([q*.42,1.05,.38],[q*.44,1.05,-.5],.032,DARK)}
  for(const z of [[1.3,.24],[1.42,-.1],[1.42,-.42]])s.bar([-.4,z[0],z[1]],[.4,z[0],z[1]],.046,DARK);
  // Roof plate against shrapnel, with the lamp bar on its front edge.
  s.cast([[1.43,.43,-.5,.12,.1,SHADE],[1.48,.42,-.49,.1,.1,TAN]]);
  // Engine pack low on the back, twin intakes, one big exhaust.
  s.cast([[.18,.34,-.98,-.5,.08,SHADE],[.28,.4,-1.04,-.5,.1,TAN],[.82,.4,-1.02,-.5,.1,TAN],[.94,.3,-.92,-.52,.08,LITE]]);louvre(s,0,.56,-1.04,.52,.36,6,'z');for(const q of [-1,1]){s.lathe('z',q*.3,.98,-.9,[[0,0],[0,.1],[.03,.115],[.34,.115],[.38,.09],[.38,0]],METAL,14);s.box(q*.41,.56,-.77,.02,.3,.3,RED)}stack(s,0,.94,-.84,.5);aerial(s,.3,1.48,-.4,1.1)});
 if(crew){pane(torso,[-.43,.6,.7],[.43,.6,.7],[.39,1.28,.3],[-.39,1.28,.3]);
  // The side bar and its light door swing down as one step.
  const d=G(torso,.5,.52,.1);part(d,5,s=>{s.box(.02,.24,0,.05,.42,.84,LITE);s.box(.05,.24,0,.02,.3,.66,TAN);s.bar([.02,.47,-.44],[.02,.47,.44],.04,DARK);for(const z of [-.3,.3])s.drum('z',0,.01,z,.04,.14,METAL,10);for(let i=0;i<2;i++)s.box(-.02,.14+i*.2,0,.04,.035,.6,METAL)});M.hatches.push({g:d,ax:'z',by:-2.4})}
 else{sensor(M,0,.62,.14);part(torso,7,s=>{s.box(0,.76,-.3,.6,.34,.34,DARK);for(let i=0;i<3;i++)s.box(0,.68+i*.09,-.12,.5,.03,.02,BRASS)})}
 part(torso,9,s=>{for(const q of [-1,1]){guardLamp(s,M,q*.3,1.5,.16);guardLamp(s,M,q*.34,.5,.78)}});
 M.arm({at:[.56,.74,-.08],elbow:[.24,-.16,.06],muzzles:[[0,0,1.62]],
  upper(s,q){s.drum('x',q*.04,0,0,.14,.2,DARK,16);s.box(q*.14,-.04,0,.1,.24,.22,TAN);s.side([[-.22,.06],[-.18,.17],[.2,.17],[.3,.05],[-.22,.03]],q*.04,q*.34,LITE,TAN);s.box(q*.345,.1,0,.03,.1,.34,RED)},
  mount(s,q){s.drum('x',0,0,0,.12,.32,DARK,16);s.cast([[-.12,.09,-.36,.32,.03,SHADE],[-.08,.12,-.4,.36,.03,TAN],[.08,.12,-.4,.36,.03,TAN],[.13,.08,-.34,.3,.03,LITE]]);
   // Pan magazine on top, sight beside it.
   s.lathe('y',0,.13,-.08,[[0,0],[0,.19],[.03,.21],[.12,.21],[.15,.19],[.15,0]],SHADE,18);for(let i=0;i<8;i++){const a=i*PI/4;s.box(.14*Math.sin(a),.287,-.08+.14*Math.cos(a),.03,.012,.1,METAL,0,a)}s.box(q*.15,.05,.18,.07,.09,.2,DARK);s.box(q*.15,.05,.285,.05,.05,.01,0x7fc0d0);buffer(s,0,-.15,-.1,.6,.04)},
  gun(s){s.lathe('z',0,0,.34,[[0,.07],[.2,.07],[.22,.048],[1.02,.042],[1.02,.07],[1.26,.07],[1.26,.038,BLACK],[1.0,.034,BLACK],[1.0,0,BLACK]],0x44474b,12);for(let i=0;i<6;i++)s.lathe('z',0,0,.6+i*.07,[[0,.045],[0,.064],[.03,.064],[.03,.045]],DARK,12);for(const a of [-1,1])for(let i=0;i<3;i++)s.box(a*.066,0,1.41+i*.06,.02,.07,.03,BLACK)}});
 M.extra=(p,g,t)=>{if(M.scan)M.scan.rotation.y=.8*Math.sin(t*1.1)};
 M.info={seatY:.08-.34,seatZ:-.1,path:[[2.7,.5],[1.45,.1]],yaw:-Q,climb:[[1.4,0,.1],[1.05,'T-.35',.1],[.6,'T.1',.05]]};return M}

// ---- DIAMONDBACK: the siege gun. Four legs, a low armoured back, and the longest barrels of any of them.
function diamondback(crew){
 const M=frame({stance:.94,pair:1.5,hip:1.2,low:.74,waist:.1,bones:[.68,.72,.14],tilt:0,dir:1,hipz:0,footz:.2,ankle:.13,stride:.86,lift:.22,bob:.02,raise:0,recoil:.5,cadence:.62,droop:.02,gun:{n:2,wait:.9}}),{torso}=M,nose=slope(.14,1.12,.46,1.4),brow=slope(.46,1.4,.86,.86);
 const foot=s=>{s.ball(0,.05,0,.13,METAL,.11);s.lathe('y',0,-.13,0,[[0,0],[0,.3],[.05,.31],[.09,.25],[.15,.14],[.15,0]],DARK,12);for(let i=0;i<4;i++){const a=PI/4+i*Q;s.side([[.12,-.1],[.12,.0],[.3,-.05],[.36,-.13]],-.06,.06,TAN);s.box(.3*Math.sin(a),-.1,.3*Math.cos(a),.11,.05,.16,METAL,0,a)}};
 M.leg(heavyLeg(TAN,LITE,{w:.9,foot}));for(const L of M.legs)for(const a of [-1,1])M.ram(L.g[0],[a*.08,-.14,L.z<0?.2:-.2],L.g[1],[a*.08,-.32,L.z<0?.14:-.14],.04);
 part(torso,2,s=>{
  // One long low casting, with the hips hung from two cross beams.
  for(const z of [-.75,.75]){s.box(0,-.08,z,1.6,.24,.34,DARK);for(const q of [-1,1]){s.box(q*.66,-.08,z,.12,.34,.44,METAL);s.bolts('x',[[q*.73,.02,z-.14],[q*.73,.02,z+.14]],.024)}}
  s.cast([[-.36,.4,-.5,.9,.1,DARK],[.0,.5,-1.3,1.02,.14,SHADE],[.14,.66,-1.5,1.12,.18,TAN],[.46,.74,-1.56,1.4,.22,TAN],[.86,.56,-1.36,.86,.2,TAN],[.96,.48,-1.26,.74,.18,LITE]],crew);if(crew)seat(s,-.34,.12);
  tile(s,nose,.5,0,.8,.3,.06,SHADE);for(const q of [-1,1])tile(s,brow,.34,q*.3,.5,.34,.06,LITE);tile(s,brow,.76,0,.92,.14,.05,DARK,false);if(crew)vision(s,brow,.77,[-.3,-.1,.1,.3],.14);
  // Diamond armour tiles down each flank.
  for(const q of [-1,1]){for(let i=0;i<5;i++){const z=-1.14+i*.46,d=.21,at=(a,b)=>V3(q*(.665+.08*(b/.3+.5)+.0),.31+b,z+a),n=V3(q*.05,0,0),P=[at(0,-.15),at(d,0),at(0,.15),at(-d,0)];for(const k of [0,1]){const A=P.map(v=>v.clone().addScaledVector(n,k));s.quad(...A,i%2?RED:LITE)}P.forEach((v,k)=>{const w=P[(k+1)%4];s.quad(v,w,w.clone().add(n),v.clone().add(n),SHADE)});s.bolts('x',[[q*.765,.31,z]],.026)}
   smoke(s,q,.5,.98,.5);s.tube([[q*.36,.12,1.1],[q*.36,.06,1.2],[q*.36,.18,1.26],[q*.36,.24,1.2]],.026,METAL,7)}
  // Powerpack and louvres aft, with the ready rounds in a segmented tail locker that carries its own counterweight.
  louvre(s,0,.3,-1.55,.7,.3,5,'z');for(const q of [-1,1])stack(s,q*.34,.92,-1.1,.5);
  for(let i=0;i<5;i++){const w=.34-i*.03,z=-1.6-i*.15,y=.5+i*i*.018;s.cast([[y-.16+i*.012,w-.05,z-.08,z+.08,.04,SHADE],[y-.1,w,z-.085,z+.085,.05,i%2?SHADE:TAN],[y+.1,w,z-.085,z+.085,.05,i%2?SHADE:TAN],[y+.16-i*.012,w-.05,z-.08,z+.08,.04,LITE]])}s.tube([[0,.44,-1.5],[0,.46,-1.8],[0,.6,-2.05],[0,.78,-2.22]],[.16,.13,.1,.06],DARK,10);aerial(s,-.4,.96,-.6,1.2)});
 if(crew){const lid=G(torso,0,.96,-.42);part(lid,7,s=>{s.cast([[0,.46,.02,1.12,.14,SHADE],[.07,.42,.05,1.06,.14,LITE]]);for(const a of [-1,1])s.drum('x',a*.28,.03,0,.05,.2,METAL,10);s.box(.2,.14,.84,.15,.14,.13,DARK);s.box(.2,.15,.91,.11,.07,.012,0x7fc0d0);s.bar([-.24,.13,.5],[-.24,.13,.74],.03,METAL)});M.hatches.push({g:lid,ax:'x',by:-1.35});part(torso,8,s=>{s.cast([[.96,.46,-1.24,-.42,.14,TAN],[1.03,.42,-1.2,-.44,.12,LITE]]);rungs(s,1,-.06,-.02,3,.3,.0)})}
 else{part(torso,8,s=>{s.cast([[.96,.46,-1.24,.72,.16,TAN],[1.03,.42,-1.2,.66,.14,LITE]])});sensor(M,0,1.08,.3)}
 part(torso,9,s=>{for(const q of [-1,1])guardLamp(s,M,q*.5,.5,1.37)});
 M.arm({at:[.7,.84,.1],elbow:[.36,.12,.1],muzzles:[[0,0,2.74]],
  upper(s,q){s.drum('x',q*.06,0,0,.2,.3,DARK,18);s.side([[-.3,-.1],[-.24,.16],[.2,.28],[.34,.16],[.34,-.06],[.1,-.16]],q*.08,q*.2,TAN,SHADE);s.bolts('x',[[q*.21,.02,-.1],[q*.21,.1,.14]],.026)},
  mount(s,q){s.drum('x',0,0,0,.18,.44,DARK,18);s.cast([[-.22,.16,-.72,.5,.05,SHADE],[-.15,.21,-.8,.56,.06,TAN],[.15,.21,-.8,.56,.06,TAN],[.23,.15,-.7,.46,.05,LITE]]);s.box(q*.225,0,-.16,.035,.22,.66,RED);s.bolts('x',[[q*.248,.07,-.42],[q*.248,-.07,-.42],[q*.248,.07,.1],[q*.248,-.07,.1]],.02);s.box(0,0,-.84,.28,.24,.1,METAL);for(const a of [-1,1])buffer(s,a*.11,.27,-.2,1.2,.06);s.box(q*.02,.33,-.42,.13,.1,.28,DARK);s.box(q*.02,.34,-.275,.08,.05,.01,0x7fc0d0);s.lathe('z',0,0,.54,[[0,.18],[.08,.19],[.3,.19],[.34,.15]],DARK,18);s.box(0,-.3,-.34,.3,.16,.4,SHADE)},
  gun(s){s.lathe('z',0,0,.6,[[0,.13],[.5,.12],[.52,.1],[1.0,.095],[1.02,.13],[1.3,.13],[1.32,.09],[1.78,.082],[1.8,.145],[2.12,.145],[2.14,.12],[2.14,.075,BLACK],[1.7,.07,BLACK],[1.7,0,BLACK]],METAL,18);for(const a of [-1,1])for(let i=0;i<3;i++)s.box(a*.135,0,2.47+i*.09,.05,.13,.045,BLACK);for(let i=0;i<4;i++)s.lathe('z',0,0,1.68+i*.055,[[0,.13],[0,.14],[.02,.14],[.02,.13]],i%2?RED:BONE,16)}});
 M.extra=(p,g,t)=>{if(M.scan)M.scan.rotation.y=.5*Math.sin(t*.6)};
 M.info={seatY:-.34-.34,seatZ:.12,path:[[2.9,-.5],[1.62,-.02]],yaw:-Q,climb:[[1.5,0,-.02],[1.14,'T.0',-.02],[.84,'T.5',-.02],[.5,'T.94',.05]]};return M}

// The Norther's cockpit, fitted round a seated man. Floor at y .1, seat at .53, sill at .82.
const CAB=0x56624f,CABL=0x7b8a6f,PAD=0x7b4526,STITCH=0x3b2010,cabLight=new T.MeshBasicMaterial({vertexColors:true});
// A flight stick after Matt's picture: a curved black grip with a red trigger and buttons, in a stitched leather boot.
// It tips about its foot, and the boot goes with it. grip is where the wrist goes, turned as a hand
// round the stick: its Y runs along the fingers and its X across the palm.
function stick(parent,q){
 const foot=G(parent,q*.28,.51,.37),boot=G(foot),g=G(foot),HIDE=0x1c1a19,SEAM=0x4a4440;
 const ring=(y,x,z,a,b,f=1)=>Array.from({length:16},(_,i)=>{const t=(i+.5)*PI/8,k=1/(Math.abs(Math.cos(t))**f+Math.abs(Math.sin(t))**f)**(1/f),w=1;return V3(x+a*k*w*Math.cos(t),y,z+b*k*w*Math.sin(t))});
 part(boot,51,s=>{s.loft([ring(0,0,0,.08,.095,6),ring(.018,0,0,.082,.097,6),ring(.03,0,0,.064,.074,4),ring(.05,0,0,.068,.078,3.4),ring(.066,0,0,.048,.055,3),ring(.09,0,0,.05,.055,2.6),ring(.105,0,0,.036,.038,2),ring(.15,0,0,.029,.031,2)],(i)=>i%2?HIDE:0x2b2826);
  for(const a of [-1,1])for(const b of [-1,1])s.bar([a*.066,.03,b*.074],[a*.026,.135,b*.028],.006,SEAM);s.lathe('y',0,.145,0,[[0,.033],[.014,.033],[.014,0]],BLACK,14)});
 part(g,52,s=>{
  s.loft([ring(.15,0,0,.024,.03,2.4),ring(.175,0,.002,.028,.036,2.4),ring(.2,0,.0,.022,.03,2.4),ring(.235,0,-.008,.025,.034,2.4),ring(.27,0,-.01,.026,.034,2.4),ring(.3,0,-.004,.024,.031,2.4),ring(.325,0,.006,.029,.038,2.6),ring(.35,0,.016,.032,.046,2.8),ring(.366,0,.02,.026,.04,2.8)],BLACK);
  s.box(0,.165,.034,.05,.012,.03,0x2e3032);
  // Trigger, pickle button, a hat switch and a knob.
  s.tube([[0,.315,.04],[0,.295,.056],[0,.27,.054],[0,.255,.064]],[.011,.011,.01,.006],RED,8);s.lathe('z',0,.215,.022,[[0,.011],[.02,.011],[.02,0]],RED,10);
  s.lathe('y',.012,.362,.042,[[0,.014],[.014,.014],[.018,.01],[.018,0]],RED,12);s.box(-.004,.37,.014,.022,.012,.018,0x8a8f94);s.lathe('y',0,.362,-.014,[[0,.01],[.012,.01],[.012,.017],[.024,.017],[.024,0]],0x8c98a6,12)});
 const grip=new T.Object3D(),f=V3(-q*.08,-.3,1).normalize(),x=V3(1,0,0).addScaledVector(f,q*.08*f.z).normalize();x.addScaledVector(f,-x.dot(f)).normalize();
 grip.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,f,x.clone().cross(f)));grip.position.set(q*.008,.27,-.01).addScaledVector(f,-.085);g.add(grip);return {q,foot,boot,g,grip}}
function northerCab(M){
 const {torso}=M,lit=sculpt(41),GREEN=0x7dff9a,AMBER=0xffb640,HOT=0xff4a32,ICE=0x8fe3ff;
 part(torso,14,s=>{
  // Floor: tread plate, seat rails and two pedals.
  s.box(0,.11,.14,1.0,.04,1.04,DARK);for(let i=0;i<7;i++)s.box(0,.137,-.3+i*.14,.86,.014,.03,METAL);
  for(const q of [-1,1]){s.box(q*.16,.17,.02,.05,.07,.7,METAL);s.box(q*.17,.25,.58,.15,.19,.03,METAL,-.5);for(let i=0;i<3;i++)s.box(q*.17,.2+i*.05,.55+i*.026,.13,.014,.02,BLACK,-.5)}
  // Seat: stitched leather, side wings, headrest and a red harness.
  s.box(0,.32,.04,.42,.16,.44,METAL);s.cast([[.4,.27,-.24,.3,.06,0x4a2a17],[.46,.29,-.26,.33,.08,PAD],[.53,.27,-.24,.31,.08,PAD]]);
  s.box(0,.9,-.31,.54,.86,.07,METAL,-.08);s.box(0,.86,-.265,.44,.7,.08,PAD,-.08);for(let i=0;i<5;i++)s.box(0,.6+i*.13,-.205-i*.0105,.42,.014,.014,STITCH,-.08);
  s.box(0,1.33,-.34,.3,.17,.1,PAD,-.08);for(const q of [-1,1]){s.box(q*.25,.82,-.23,.08,.58,.15,PAD,-.08,q*.35);s.bar([q*.09,1.2,-.35],[q*.09,1.34,-.37],.025,CHROME);
   s.box(q*.12,.95,-.208,.055,.56,.014,RED,-.08);s.box(q*.12,.84,-.195,.075,.05,.018,CHROME,-.08);s.box(q*.15,.545,.0,.2,.014,.055,RED,0,q*.5)}s.box(0,.555,.05,.09,.03,.09,CHROME);
  // Ribbed liner and a grab rail down each wall.
  for(const q of [-1,1]){s.box(q*.59,.48,.08,.03,.62,1.02,CAB);for(let i=0;i<5;i++)s.box(q*.57,.48,-.36+i*.22,.03,.6,.04,CABL);s.tube([[q*.6,.8,-.24],[q*.57,.88,-.18],[q*.57,.88,.2],[q*.6,.8,.26]],.017,OCHL,7)}
  // Dashboard, tipped up at him: a hooded radar scope between two gauge panels.
  s.side([[.5,.6],[.5,.7],[.72,.86],[.74,.6]],-.5,.5,CAB,CABL);s.side([[.68,.84],[.66,.9],[.76,.88],[.76,.82]],-.5,.5,PAD,STITCH);
  const D=(x,u,o=0)=>[x,.7+.16*u+.81*o,.5+.22*u-.59*o],face=(x,u,r,c,o)=>{const [a,y,z]=D(x,u,o);s.box(a,y,z,r,.02,r,c,-.63)};
  for(const q of [-1,1]){face(q*.33,.5,.27,DARK,.005);for(const [x,u] of [[.265,.72],[.395,.72],[.265,.28],[.395,.28]]){const [a,y,z]=D(q*x,u,.02);s.geo(sceneryRod,a,y,z,.115,.02,.115,CHROME,-.63);const [b,v,w]=D(q*x,u,.032);s.geo(sceneryRod,b,v,w,.092,.008,.092,0xf4ead0,-.63);const [d,e,f]=D(q*x+.012,u+.04,.04);s.box(d,e,f,.01,.006,.055,RED,-.63,.7*q)}}
  const [sx,sy,sz]=D(0,.5,.02);s.geo(sceneryRod,sx,sy,sz,.3,.05,.3,BLACK,-.63);for(let i=0;i<8;i++){const a=i*PI/4,[x,y,z]=D(.155*Math.sin(a),.5+.155*Math.cos(a)/.272,.045);s.box(x,y,z,.022,.022,.022,BOLT,-.63)}
  // Compass.
  s.ball(.3,.925,.7,.045,BLACK);s.lathe('y',.3,.87,.7,[[0,.05],[.03,.04]],BRASS,10);
  // Bulkhead behind him: breaker panel, conduit, extinguisher, and a horseshoe for luck.
  s.box(0,1.12,-.415,1.0,.58,.03,CAB);for(const q of [-1,1]){s.box(q*.38,1.18,-.39,.2,.32,.04,DARK);for(let i=0;i<3;i++)for(let j=0;j<2;j++)s.box(q*.38-.045+j*.09,1.09+i*.09,-.365,.025,.045,.02,i===1?RED:BONE);
   s.tube([[q*.27,1.38,-.37],[q*.22,1.2,-.37],[q*.3,.95,-.37],[q*.46,.86,-.3]],.022,q>0?0x8c2f22:BLACK,7)}
  s.lathe('y',.5,.66,-.28,[[0,0],[0,.055],[.24,.055],[.28,.03],[.32,.03],[.32,0]],RED,12);s.box(.5,.99,-.26,.05,.03,.1,BLACK);
  s.tube(Array.from({length:11},(_,i)=>{const a=-2.5+i*.5;return [.065*Math.sin(a),1.5,-.44+.065*Math.cos(a)]}),.013,CHROME,6);
 });
 // Side consoles, each with a control stick at the front. Behind his left: switches and the throttle. His right: the radio.
 for(const q of [-1,1])part(G(torso,q*.46,0,.02),15+q,s=>{
  s.cast([[.14,.085,-.32,.44,.02,DARK],[.52,.085,-.32,.44,.02,CAB],[.56,.1,-.34,.46,.02,CABL]]);
  // The stick stands on a shelf off the console, beside his knee. Bright frame round its boot.
  const o=-q*.18;s.box(o+q*.03,.485,.35,.25,.04,.22,CAB);s.bar([o+q*.1,.36,.35],[o,.47,.35],.03,METAL);
  for(const a of [-1,1]){s.box(o+a*.085,.507,.35,.014,.018,.2,CHROME);s.box(o,.507,.35+a*.1,.184,.018,.014,CHROME);for(const b of [-1,1])s.bolts('y',[[o+a*.085,.52,.35+b*.1]],.009,CHROME)}
  if(q>0){s.box(0,.572,.06,.15,.02,.2,DARK);s.box(0,.583,.06,.018,.006,.17,BLACK);s.bar([0,.58,.08],[0,.69,.11],.02,METAL);s.ball(0,.705,.115,.032,RED);
   for(let i=0;i<5;i++){s.box(-.04,.585,-.08-i*.05,.03,.03,.03,CHROME);s.bar([-.04,.59,-.08-i*.05],[-.04,.635,-.07-i*.05],.01,BONE);s.box(.04,.59,-.08-i*.05,.04,.035,.03,i%2?RED:OCHL,-.3)}}
  else{s.box(0,.64,-.19,.17,.16,.26,DARK);s.box(0,.725,-.19,.14,.012,.22,METAL);for(const z of [-.26,-.13])s.lathe('y',-.03,.73,z,[[0,.035],[.035,.03],[.035,0]],BONE,10);for(let i=0;i<4;i++)s.box(.045,.735,-.27+i*.05,.035,.012,.028,BLACK);
   // Handset on its cradle, and the coiled cord.
   s.box(0,.6,.06,.05,.035,.17,BLACK);for(const z of [-.015,.135])s.box(0,.585,z,.08,.055,.05,BLACK);s.tube(Array.from({length:25},(_,i)=>[.06+.016*Math.cos(i*1.6),.6+.016*Math.sin(i*1.6),.13-i*.009]),.007,BLACK,5)}
 });
 M.sticks=[1,-1].map(q=>stick(torso,q));
 // Everything that glows is one mesh: scope, warning lamps, rounds left and the dial of the radio.
 const P=(x,u,w,d,c,o=.03)=>lit.box(x,.7+.16*u+.81*o,.5+.22*u-.59*o,w,.008,d,c,-.63);
 lit.geo(sceneryRod,0,.78+.81*.046,.61-.59*.046,.25,.006,.25,0x0f5a35,-.63);for(const r of [.06,.1])for(let i=0;i<20;i++){const a=i*PI/10;P(r*Math.sin(a),.5+r*Math.cos(a)/.272,.012,.008,GREEN,.05)}P(.05,.66,.018,.018,BONE,.052);P(-.06,.3,.018,.018,BONE,.052);
 for(const q of [-1,1])for(let i=0;i<4;i++)P(q*(.24+i*.06),.98,.03,.022,[GREEN,GREEN,AMBER,HOT][i],.02);
 for(const q of [-1,1])for(let i=0;i<3;i++)lit.box(q*.38-.06+i*.06,1.33,-.368,.022,.022,.012,[GREEN,AMBER,GREEN][i]);
 lit.box(-.46,.66,-.037,.11,.03,.008,AMBER);
 lit.mesh(torso).material=cabLight;
 // The sweep on the scope.
 const tilt=G(torso,0,.78+.81*.056,.61-.59*.056);tilt.rotation.x=-.63;const arm=M.sweep=G(tilt),w=sculpt(42);w.tri(V3(0,0,0),V3(-.05,0,.11),V3(.0,0,.12),0x46d67c);w.box(0,.002,.06,.008,.004,.12,0xd8ffe0);w.mesh(arm).material=cabLight}

// The ladder frame on the bow. Its lower half hangs on a hinge, stows upward in front, and drops when he wants in.
function bowLadder(s){
 for(const q of [-1,1]){s.bar([q*.21,.06,.94],[q*.21,.68,.94],.036,OCHL);for(const [y,z] of [[.1,.48],[.64,.76]])s.bar([q*.21,y,.94],[q*.21,y,z],.034,OCHL);
  s.tube([[q*.34,.8,.74],[q*.34,.96,.8],[q*.34,1.0,.86],[q*.34,.96,.88],[q*.34,.7,.84]],.018,OCHL,8)}
 for(const y of [.17,.4,.62])s.bar([-.21,y,.94],[.21,y,.94],.034,LITE)}
// How he gets in, in shares of the whole climb, measured from the torso. body: [when, height of his feet, z, lean].
// A limb moves from one hold to the next: [start, end, x, y, z, how far it swings up, how far it swings out].
// y null is the ground. He faces the hull, so his left is on the minus side until he turns round inside.
const BOARD={time:5,turn:[.77,.88],sit:[.88,1],
 body:[[0,null,1.5,0],[.08,null,1.42,0],[.17,null,1.38,.06],[.24,-.82,1.36,.1],[.33,-.5,1.35,.1],[.43,-.22,1.34,.1],[.52,.1,1.32,.12],[.6,.36,1.22,.3],[.66,.66,.96,.5],[.72,.6,.6,.3],[.78,.2,.36,.1],[.88,.1,.34,0],[1,.1,.06,0]],
 legL:[[.13,.18,-.1,-.48,1.08],[.27,.32,-.1,.02,1.06],[.43,.48,-.1,.5,1.04],[.56,.62,-.12,.95,.72,.1,.04],[.71,.77,-.12,.24,.42,.12,0],[.79,.84,.13,.24,.44,.06,0],[.9,.96,.16,.35,.33,.03,0]],
 legR:[[.19,.24,.1,-.23,1.06],[.35,.4,.1,.27,1.04],[.5,.55,.1,.72,1.02],[.63,.7,.12,.63,.2,.3,0],[.77,.82,.1,.24,.36,.08,0],[.83,.88,-.13,.24,.44,.06,0],[.92,.98,-.16,.35,.33,.03,0]],
 armL:[[.07,.12,-.12,.42,1.02],[.24,.28,-.12,.64,1.02],[.38,.43,-.34,.98,.9],[.7,.75,-.57,.92,.2,.1,0],[.79,.85,.57,.92,.16,.1,0],[.92,.98,'stick']],
 armR:[[.1,.15,.12,.64,1.02],[.32,.37,.34,.98,.9],[.66,.71,.57,.92,.2,.1,0],[.81,.87,-.57,.92,.16,.1,0],[.94,1,'stick']]};
// Armor round the glass. It covers him to the shoulder from the sides and behind, and leaves his face and hands in view.
// On the hull: a collar outside the sill, a splinter plate on the bow, and wings either side of his head.
function cabArmor(s){
 s.box(0,.875,.8,.62,.13,.05,TAN,-.15);for(const a of [-1,1])s.bolts('z',[[a*.26,.9,.826],[a*.26,.85,.832]],.018);
 for(const q of [-1,1]){s.side([[-.46,.78],[.66,.78],[.58,.96],[-.1,1.0],[-.46,1.0]],q*.625,q*.675,TAN,LITE);s.bolts('x',[-.38,0,.25,.5].map(z=>[q*.68,.88,z]),.02);
  s.side([[-.46,1.0],[-.12,1.0],[-.24,1.38],[-.34,1.46],[-.46,1.46]],q*.625,q*.675,LITE,TAN);s.bolts('x',[[q*.68,1.1,-.24],[q*.68,1.34,-.36]],.02)}}
// Where the bubble meets the block behind it: a post each side and a hinge beam across, so nothing shows between them.
function hingeFrame(s){
 s.box(0,1.435,-.43,1.3,.06,.2,TAN);s.box(0,1.475,-.44,.9,.03,.14,LITE);for(const q of [-1,1]){s.side([[-.62,.74],[-.4,.74],[-.4,1.4],[-.46,1.46],[-.56,1.46],[-.62,1.4]],q*.47,q*.655,TAN,LITE);s.bolts('x',[.9,1.1,1.3].map(y=>[q*.66,y,-.53]),.018);s.box(q*.3,1.48,-.4,.22,.03,.12,METAL);s.bolts('y',[[q*.23,1.5,-.42],[q*.37,1.5,-.42]],.014)}}
// On the bubble: cheek plates, a lip along the front, a cap behind his head, and bolts down the thick frame.
function lidArmor(s){
 const f=slope(0,1.12,.34,.9);tile(s,f,.2,0,.98,.13,.05,LITE);s.box(0,.6,.2,.62,.035,.17,LITE,-.05);for(const a of [-1,1])for(const z of [.15,.25])s.bolts('y',[[a*.27,.62,z]],.016);
 for(const q of [-1,1]){s.side([[.04,-.01],[1.1,-.01],[1.0,.17],[.82,.2],[.08,.2]],q*.555,q*.595,LITE,TAN);s.bolts('x',[.16,.42,.68,.94].map(z=>[q*.6,.09,z]),.018)}}

// ---- NORTHER: the anti-air walker. The Ranger's rotary cannons, a search radar behind, and a glazed bubble to see the sky.
function norther(crew){
 const M=frame({stance:.54,hip:1.62,low:.94,waist:.14,bones:[.8,.78,.46],tilt:.42,dir:1,hipz:-.1,footz:.0,ankle:.13,stride:1.2,lift:.28,bob:.045,raise:0,recoil:.05,cadence:.68,droop:-.5,gun:{n:26,wait:.055}}),{torso}=M,lo=slope(.2,.56,.6,.82);
 M.leg(heavyLeg(TAN,LITE,{w:.95}));legRams(M,.95);
 part(torso,2,s=>{hullPelvis(s,.48);
  // Splinter-proof tub, open at the top for the bubble, and a taller electronics block behind.
  s.cast([[.04,.4,-.46,.42,.11,SHADE],[.2,.58,-.66,.56,.14,TAN],[.6,.68,-.74,.82,.17,TAN],[.82,.62,-.72,.74,.16,LITE]],true);if(!crew) s.box(0,.8,.1,1.1,.05,1.1,SHADE);
  tile(s,lo,.5,0,.8,.3,.06,LITE);s.star(-.31,.42,.77,.075,BONE);s.star(.31,.42,.77,.075,BONE);if(crew){bowLadder(s);cabArmor(s);hingeFrame(s)}
  for(const q of [-1,1]){sidePlate(s,q,.66,.52,.22,.38,.6,LITE,.05);s.box(q*.72,.52,.22,.02,.1,.44,RED);louvre(s,q*.67,.52,-.4,.36,.3,5,q);s.tube([[q*.28,.22,.6],[q*.28,.18,.68],[q*.28,.28,.7],[q*.28,.32,.64]],.022,METAL,7);smoke(s,q,.6,.86,-.1)}
  s.cast([[.3,.5,-1.06,-.5,.1,SHADE],[.42,.56,-1.12,-.46,.12,TAN],[1.3,.54,-1.08,-.42,.12,TAN],[1.46,.42,-.98,-.48,.1,LITE]]);louvre(s,0,.72,-1.12,.7,.44,7,'z');s.box(0,1.14,-1.11,.5,.22,.04,DARK);for(let i=0;i<4;i++)s.box(-.18+i*.12,1.14,-1.135,.07,.12,.01,i===1?RED:BRASS);for(const q of [-1,1])stack(s,q*.34,1.4,-.86,.34);
  // Whip aerials on the rear corners, outside the sweep of the radar.
  for(const q of [-1,1]){s.box(q*.58,1.14,-1.06,.14,.05,.14,DARK);s.lathe('y',q*.63,1.16,-1.08,[[0,.05],[.05,.05],[.06,.03],[.2,.026],[.2,0]],METAL,10);for(let i=0;i<4;i++)s.lathe('y',q*.63,1.23+i*.03,-1.08,[[0,.036],[.014,.036]],BLACK,10);s.tube([[q*.63,1.34,-1.08],[q*.65,1.8,-1.11],[q*.7,q>0?2.2:2.45,-1.2]],[.011,.009,.005],BLACK,6)}
  s.lathe('y',0,1.44,-.72,[[0,.16],[.08,.16],[.08,.1],[.3,.09],[.3,0]],METAL,16)});
 // Search radar: a mesh paddle that turns all the time, with a horn on a boom that looks back into it.
 const dish=G(torso,0,1.74,-.72);M.dish=dish;part(dish,11,s=>{const X=i=>-.6+i*.2,f=i=>.2-.15*(1-(X(i)/.6)**2);s.drum('y',0,.03,0,.13,.1,DARK,16);s.bolts('y',[0,1,2,3,4,5].map(i=>[.1*Math.sin(i*PI/3),.085,.1*Math.cos(i*PI/3)]),.012);s.bar([0,.06,-.02],[0,.3,-.0],.07,METAL);s.box(0,.3,.02,.12,.16,.06,DARK);
  for(let i=0;i<7;i++)s.bar([X(i),.1,f(i)],[X(i),.58,f(i)],.024,LITE);for(let j=0;j<7;j++)for(let i=0;i<6;i++)s.bar([X(i),.1+j*.08,f(i)],[X(i+1),.1+j*.08,f(i+1)],j%6?.012:.028,j%6?TAN:LITE);
  s.tube([[0,.05,.06],[0,.05,.26],[0,.12,.42],[0,.25,.47],[0,.34,.44]],.02,METAL,8);s.lathe('z',0,.34,.47,[[0,0],[0,.028],[-.07,.03],[-.14,.065],[-.14,.05],[-.08,.02]],DARK,12);s.lathe('z',0,.34,.34,[[0,.07],[-.012,.07]],BRASS,12);for(const q of [-1,1])s.bar([q*.2,.1,f(4)],[0,.14,.43],.012,METAL);
  s.bar([0,.06,-.05],[0,.06,-.2],.04,METAL);s.box(0,.06,-.24,.2,.09,.08,SHADE)});
 if(crew){northerCab(M);
  // The bubble hinges on its top back edge and stands straight up, clear of the radar and of his head.
  const lid=G(torso,0,1.42,-.3),c=G(lid,0,-.58,-.14),P=[[0,1.12,.56],[.34,.9,.5],[.56,.52,.4],[.58,.14,.3]];part(c,7,s=>{for(const q of [-1,1]){s.tube(P.map(([y,z,x])=>[q*x,y,z]),.046,TAN,6);s.bar([q*.56,0,.04],[q*.56,0,1.1],.045,DARK);s.bar([q*.5,.34,.9],[q*.32,.58,.14],.026,DARK)}for(const [y,z,x] of P)s.tube([[-x,y,z],[x,y,z]],.03,TAN,6);lidArmor(s);for(const a of [-1,1])s.drum('x',a*.3,.58,.06,.045,.2,METAL,10);// The reflector sight comes up with the bubble.
   for(const a of [-1,1])s.tube([[a*.05,0,1.12],[a*.05,.1,1.02],[a*.05,.24,.94]],.012,DARK,6);s.box(0,.11,1.02,.12,.04,.08,DARK);s.bar([-.05,.24,.94],[.05,.24,.94],.014,DARK)});pane(c,[-.05,.13,1.0],[.05,.13,1.0],[.05,.24,.94],[-.05,.24,.94]);
  for(let i=1;i<P.length;i++){const [a,b,w]=P[i-1],[d,e,x]=P[i];pane(c,[-w,a,b],[w,a,b],[x,d,e],[-x,d,e])}for(const q of [-1,1])pane(c,[q*.56,0,1.12],[q*.5,.34,.9],[q*.4,.56,.52],[q*.3,.58,.14],[q*.56,0,.1]);const step=G(torso,0,.1,1.0);part(step,12,s=>{for(const q of [-1,1])s.bar([q*.17,0,0],[q*.17,.72,0],.036,OCHL);for(const y of [.18,.43,.68])s.bar([-.17,y,0],[.17,y,0],.034,LITE);for(const q of [-1,1])s.drum('x',q*.17,0,0,.035,.06,METAL,10)});M.hatches.push({g:step,ax:'x',by:PI});M.hatches.push({g:lid,ax:'x',by:-1.8,from:.25})}
 else{part(torso,7,s=>{s.cast([[.82,.5,-.44,.62,.14,DARK],[1.02,.44,-.44,.5,.13,TAN],[1.1,.36,-.4,.38,.1,LITE]])});sensor(M,0,1.14,.1)}
 part(torso,9,s=>{for(const q of [-1,1])guardLamp(s,M,q*.5,.72,.84)});
 M.arm(swivelArm);
 // Ready ammunition. A chute runs from the mouth of each box to its gun and bends with it.
 for(const q of [-1,1])part(G(torso,q*.74,0,-.76),10+q,s=>{s.cast([[.66,.15,-.24,.2,.04,SHADE],[.74,.19,-.28,.24,.05,TAN],[1.2,.19,-.28,.24,.05,TAN],[1.27,.16,-.24,.2,.04,LITE]]);s.box(q*.195,.97,-.02,.02,.18,.36,RED);s.bolts('x',[-.16,.12].flatMap(z=>[[q*.208,.91,z],[q*.208,1.03,z]]),.016);stencil(s,'50',q*.195,.8,-.02,.1,q);for(const z of [-.16,.1])s.box(q*.2,1.19,z,.03,.09,.05,METAL);s.tube([[-.07,1.26,-.1],[-.07,1.31,-.08],[.07,1.31,-.08],[.07,1.26,-.1]],.014,DARK,6);
  s.box(0,1.14,.25,.32,.17,.05,DARK);s.box(0,1.23,.27,.34,.03,.1,LITE);for(const y of [.8,.88])s.box(0,y,.245,.24,.025,.02,SHADE)});
 const feeds=M.arms.map(A=>feedChute(M,A,[A.q*.74,1.14,-.5],[0,.3,-.24]));M.feed=()=>feeds.forEach(f=>f());M.feed();
 // The radar turns while he is in. It parks facing aft before the bubble opens, which needs the room.
 let last=0;M.extra=(p,g,t)=>{const dt=clamp(t-last,0,.1),y=dish.rotation.y,park=Math.ceil((y-PI)/(2*PI)-.001)*2*PI+PI;last=t;dish.rotation.y=crew&&(M.crouch||M.open)?Math.min(park,y+dt*9):y+dt*1.4;if(M.sweep)M.sweep.rotation.y-=dt*(M.open?0:2.4);if(M.scan)M.scan.rotation.y=.7*Math.sin(t*.9)};
 M.info={seatY:.1-.34,seatZ:.06,path:[[0,3],[0,1.6]],yaw:PI,climb:[],board:BOARD};return M}

Object.assign(made,{mustang,diamondback,norther})
})();
// The first four designs.
(()=>{
// ---- 1. BRAHMA: a humpbacked bull. Rear hump swings up and he drops in from behind.
function brahma(crew){
 const M=frame({stance:.62,hip:1.62,low:1.05,waist:.12,bones:[.78,.76,.5],tilt:.42,dir:1,hipz:-.12,footz:.02,ankle:.13,stride:1.15,lift:.3,bob:.045,raise:0,recoil:.3,cadence:.62}),{torso}=M;
 M.leg({
  thigh(s,q){s.drum('x',0,0,0,.27,.44,METAL,18);s.drum('x',q*.2,0,0,.19,.12,LITE);s.drum('x',q*.26,0,0,.08,.05,BOLT,8);
   s.side([[-.24,.1],[.2,.2],[.36,-.05],[.33,-.62],[.12,-.84],[-.12,-.8],[-.24,-.4]],-.2,.2,TAN,LITE);s.side([[.05,.12],[.24,.16],[.42,-.06],[.39,-.52],[.24,-.66]],-.23,.23,RED,0xb42d20);
   s.side([[-.14,-.1],[.18,-.05],[.2,-.5],[.02,-.66],[-.12,-.44]],q*.2,q*.235,SHADE,LITE);s.bolts('x',[[q*.24,-.14,.12],[q*.24,-.14,-.07],[q*.24,-.5,.12],[q*.24,-.5,-.04]]);s.bolts('z',[[-.17,-.1,.42],[.17,-.1,.42],[-.17,-.48,.4],[.17,-.48,.4]]);s.box(0,-.3,-.23,.3,.4,.05,SHADE)},
  shin(s,q){s.drum('x',0,0,0,.2,.46,DARK,16);s.drum('x',q*.23,0,0,.12,.06,LITE,12);s.side([[-.13,-.02],[.16,.12],[.23,0],[.17,-.6],[.09,-.78],[-.1,-.78],[-.17,-.5]],-.14,.14,TAN,SHADE);s.side([[.1,.18],[.3,.1],[.27,-.24],[.14,-.34]],-.18,.18,LITE,TAN);for(const y of [-.42,-.52,-.62])s.box(0,y,.17,.22,.04,.05,SHADE,.1);s.bar([q*.17,-.1,-.12],[q*.17,-.7,-.1],.035,BLACK);s.bar([q*.17,-.1,-.07],[q*.17,-.7,-.05],.025,RUST)},
  hock(s,q){s.drum('x',0,0,0,.16,.38,DARK,14);s.drum('x',q*.19,0,0,.09,.05,LITE,10);s.side([[-.13,.05],[.1,.04],[.12,-.4],[.08,-.5],[-.09,-.5],[-.12,-.3]],-.11,.11,TAN,LITE);s.side([[-.2,-.06],[-.12,.06],[-.1,-.3],[-.16,-.26]],-.07,.07,RED)},
  foot(s){s.drum('x',0,.03,0,.12,.3,METAL,12);for(const q of [-1,1]){s.side([[-.2,-.13],[-.16,.03],[.02,.1],[.22,.05],[.36,-.05],[.38,-.13]],q*.03,q*.25,DARK,BLACK);s.side([[-.02,.1],[.22,.06],[.33,-.03],[.2,0],[.0,.06]],q*.05,q*.23,METAL);s.side([[-.21,-.13],[-.21,-.09],[.39,-.09],[.39,-.13]],q*.02,q*.265,0x3d3a33)}s.box(0,-.04,-.24,.2,.16,.14,DARK,.3)}});
 for(const L of M.legs){M.ram(L.g[0],[L.q*.1,-.18,-.24],L.g[1],[L.q*.08,-.42,-.16],.055);M.ram(L.g[1],[0,-.3,.2],L.g[2],[0,-.2,.1],.04)}
 part(M.torso,2,s=>{
  s.lathe('y',0,-.12,0,[[-.06,.3],[.1,.42],[.16,.42]],DARK,20);s.box(0,-.12,0,1.1,.28,.42,METAL);
  // Barrel chest, open at the top for the crewed one.
  s.cast([[.02,.46,-.5,.52,.14,SHADE],[.22,.68,-.74,.78,.18,TAN],[.62,.8,-.86,.98,.22,TAN],[1.0,.79,-.86,.9,.22,TAN],[1.08,.74,-.82,.82,.2,LITE]],crew);
  s.cast([[1.08,.6,-.7,.7,.12,DARK],[1.1,.6,-.7,.7,.12,DARK]],true);
  for(const q of [-1,1]){
   s.side([[-.5,.5],[.42,.5],[.5,.72],[.42,.96],[-.5,.96],[-.6,.72]],q*.78,q*.83,SHADE,LITE);s.star(q*.84,.73,-.04,.19,BONE,'x');s.bolts('x',[[q*.84,.55,-.46],[q*.84,.91,-.46],[q*.84,.55,.4],[q*.84,.91,.4]]);
   s.vents(q*.69,.33,-.3,4,.4,.055,'x');s.tube([[q*.42,.75,-.85],[q*.42,.85,-1],[q*.42,1.2,-1.06],[q*.42,1.62,-1.04],[q*.44,1.74,-1.12]],[.075,.075,.075,.075,.07],i=>i>3?0x34302b:RUST,10);s.tube([[q*.42,1.05,-1.045],[q*.42,1.45,-1.05]],.1,METAL,10);
   for(let i=0;i<5;i++)s.box(q*.42,1.08+i*.08,-1.14,.1,.03,.02,BLACK)}
  s.box(0,.5,-.86,.62,.5,.1,SHADE);for(let i=0;i<7;i++)s.box(-.24+i*.08,.5,-.92,.035,.42,.03,BLACK);
  // Rungs up the back and the grab rail.
  for(let i=0;i<3;i++){s.bar([-.2,.24+i*.3,-1.0],[.2,.24+i*.3,-1.0],.035,LITE);for(const q of [-1,1])s.bar([q*.2,.24+i*.3,-1],[q*.2,.24+i*.3,-.8],.03,LITE)}
  // Neck and the low head.
  s.cast([[.34,.36,.6,1.0,.1,DARK],[.95,.4,.55,1.04,.1,DARK]]);for(let i=0;i<4;i++)s.box(0,.42+i*.14,1.03,.62,.05,.06,METAL);
  if(crew)seat(s,.12,-.14)});
 const head=M.head=G(torso,0,.78,1.06);
 part(head,5,s=>{
  const ring=(z,w,t,b,k)=>[[-w,b+k],[-w,t-k],[-w+k,t],[w-k,t],[w,t-k],[w,b+k],[w-k,b],[-w+k,b]].map(([x,y])=>V3(x,y,z));
  s.loft([ring(-.12,.36,.3,-.26,.08),ring(.12,.4,.34,-.28,.1),ring(.34,.34,.26,-.3,.09),ring(.62,.23,.05,-.32,.07),ring(.76,.22,.0,-.33,.07),ring(.8,.18,-.04,-.29,.05)],(i,j)=>j===2?LITE:i>3?SHADE:TAN);
  s.box(0,.37,.06,.5,.1,.32,RED);s.box(0,.075,.64,.2,.05,.2,RED,.62);for(const q of [-1,1]){s.box(q*.11,-.15,.8,.09,.1,.04,BLACK);s.side([[.0,-.1],[.4,-.12],[.5,-.24],[.1,-.3]],q*.35,q*.4,METAL);
   s.lathe('x',q*.36,.22,.04,q>0?[[0,.15],[.12,.14],[.12,.11]]:[[0,.15],[-.12,.14],[-.12,.11]],METAL,14);
   // Steel-capped horns, near a metre each.
   s.tube([[.4,.22,.04],[.62,.21,.08],[.86,.24,.17],[1.02,.36,.29],[1.08,.54,.4],[1.08,.66,.47]].map(([x,y,z])=>[q*x,y,z]),[.115,.112,.095,.07,.04,.008],i=>i<2?0xb8a27a:i<4?BONE:METAL,12);
   s.bolts('x',[[q*.41,.02,.02],[q*.41,-.1,.14]])}
  s.tube(Array.from({length:13},(_,i)=>[.1*Math.sin(i*PI/6),-.33+.1*Math.cos(i*PI/6),.82]),.018,BRASS,6);
  if(crew)s.box(0,.2,.45,.5,.06,.2,BLACK,.62);else s.lathe('z',0,.19,.3,[[0,.18],[.2,.17],[.22,.15],[.22,.115],[.15,.11]],BLACK,16)});
 if(crew)lamp(head,0,.225,.47,.09,0x9edfe9,.42).rotation.x=-.95;else M.eye=lamp(head,0,.19,.47,.105,0xff3b22);
 for(const q of [-1,1])lamp(head,q*.25,.37,.23,.035,0xfff0c0,.09);
 const hump=crew?G(torso,0,1.08,.56):torso,z=crew?-.56:0,y=crew?-1.08:0;
 part(hump,8,s=>{s.loft([[1.08,.74,-.82,.8],[1.2,.78,-.86,.66],[1.45,.68,-.82,.34],[1.66,.46,-.68,.05],[1.74,.26,-.52,-.14]].map(([h,w,r,f])=>Array.from({length:12},(_,i)=>{const a=(i+.5)*PI/6;return V3(w*Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.7),h+y,(r+f)/2+(f-r)/2*Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.7)+z)})),(i,j)=>i===1?LITE:i>3?LITE:TAN);
  for(let i=0;i<3;i++)s.box(0,1.49+i*.1+y,.36-i*.14+z,.5-.08*i,.03,.1,SHADE,.7);s.bar([.3,1.6+y,-.5+z],[.3,2.5+y,-.62+z],.016,BLACK);s.box(.3,1.6+y,-.5+z,.1,.1,.1,DARK);
  if(crew){for(const q of [-1,1])s.bar([q*.2,1.3+y,-.9+z],[q*.2,1.5+y,-.86+z],.03,LITE);s.bar([-.2,1.5+y,-.86+z],[.2,1.5+y,-.86+z],.03,LITE);for(const q of [-1,1])s.drum('x',q*.42,1.08+y,.56+z,.06,.2,METAL,10)}
  else{s.lathe('y',0,1.72,-.3,[[0,.16],[.08,.16],[.1,.12],[.2,.12],[.24,.0]],DARK,14);for(const q of [-1,1])s.cast([[1.2,.12,-.2,.2,.03,DARK],[1.5,.12,-.2,.2,.03,METAL]].map(r=>[r[0],r[1],r[2]-.62,r[3]-.62,r[4],r[5]]))}});
 if(crew)M.hatches.push({g:hump,ax:'x',by:1.15});else M.extra=(p,g,t)=>{head.rotation.y=.16*Math.sin(t*.7)};
 M.arm({at:[.92,.98,-.02],elbow:[.3,-.38,.1],muzzles:[[0,0,1.32]],
  upper(s,q){s.ball(0,0,0,.24,DARK);s.loft([[-.02,.24,.3],[.12,.36,.4],[.26,.33,.38],[.3,.2,.26]].map(([h,w,d])=>Array.from({length:8},(_,i)=>{const a=(i+.5)*PI/4;return V3(q*.16+w*Math.sin(a),h,d*Math.cos(a))})),i=>i<2?TAN:RED);s.box(q*.3,-.18,.02,.18,.42,.26,TAN,-.2);s.drum('x',q*.3,-.38,.1,.17,.24,METAL)},
  mount(s,q){s.side([[-.5,-.16],[-.55,.08],[-.4,.24],[.3,.24],[.44,.12],[.44,-.14],[.3,-.24],[-.36,-.24]],-.2,.2,TAN,LITE);s.side([[-.3,-.1],[-.3,.12],[.2,.12],[.2,-.1]],q*.2,q*.23,RED);s.drum('x',q*.02,-.36,-.12,.27,.34,DARK,18);s.drum('x',q*.2,-.36,-.12,.2,.03,LITE,18);s.bolts('x',Array.from({length:6},(_,i)=>[q*.22,-.36+.14*Math.cos(i*PI/3),-.12+.14*Math.sin(i*PI/3)]));s.box(0,.27,-.05,.12,.06,.5,SHADE);s.bolts('x',[[q*.21,.18,.34],[q*.21,-.17,.34],[q*.21,.18,-.38]])},
  gun(s){s.lathe('z',0,0,.36,[[0,.16],[.1,.17],[.12,.14],[.5,.13],[.52,.17],[.6,.17],[.62,.15],[.74,.15],[.76,.2],[.94,.2],[.96,.17],[.96,.115,BLACK],[.6,.11,BLACK],[.6,0,BLACK]],METAL,18);for(let i=0;i<3;i++)s.lathe('z',0,0,.58+i*.09,[[0,.14],[0,.155],[.03,.155],[.03,.14]],DARK,18);for(const q of [-1,1])for(let i=0;i<2;i++)s.box(q*.19,0,1.16+i*.08,.05,.12,.04,BLACK)}});
 M.info={seatY:.12-.34,seatZ:-.12,path:[[0,-2.6],[0,-1.42]],yaw:0,climb:[[0,.0,-1.4],[0,'T.45',-1.34],[0,'T.95',-1.2],[0,'T.95',-.75]]};return M}

// ---- 2. HALF-TON: a ranch pickup that learned to walk. He uses the driver's door.
function halfton(crew){
 const M=frame({stance:.6,hip:1.5,low:.98,waist:.1,bones:[.72,.86,.22],tilt:0,dir:-1,hipz:-.05,footz:.02,ankle:.1,stride:1.25,lift:.34,bob:.05,raise:1.35,recoil:.22,cadence:.75,droop:.1}),{torso}=M,PAINT=0xb8402c,LOW=CREAM;
 M.leg({
  thigh(s,q){// The hip is a whole truck wheel.
   s.lathe('x',q*.02,0,0,[[-.12,.2],[-.13,.3],[-.09,.34],[.09,.34],[.13,.3],[.12,.2]],BLACK,22);for(let i=0;i<22;i++){const a=i*PI/11;s.box(q*.02,.335*Math.cos(a),.335*Math.sin(a),.2,.03,.045,0x26282a,a)}s.lathe('x',0,0,0,q>0?[[.1,.2],[.13,.2],[.1,.12],[.16,.08],[.19,.07],[.19,0]]:[[-.1,.2],[-.13,.2],[-.1,.12],[-.16,.08],[-.19,.07],[-.19,0]],CHROME,18);
   for(let i=0;i<5;i++)s.bolts('x',[[q*.14,.12*Math.cos(i*1.257),.12*Math.sin(i*1.257)]],.018,METAL);s.side([[-.16,-.2],[.16,-.2],[.13,-.66],[.06,-.8],[-.08,-.8],[-.14,-.6]],-.15,.15,PAINT,0x8d3022);s.side([[-.1,-.32],[.1,-.32],[.08,-.58],[-.08,-.58]],q*.15,q*.17,LOW)},
  shin(s,q){s.drum('x',0,0,0,.16,.36,METAL,14);s.drum('x',q*.18,0,0,.1,.06,CHROME,12);s.side([[-.12,.06],[.1,.06],[.11,-.3],[.07,-.86],[-.06,-.86],[-.1,-.4]],-.1,.1,LOW,0xb9a985);
   for(let i=0;i<5;i++)s.box(0,-.2-i*.085,-.15-.012*i,.16,.055,.05,i%2?METAL:DARK,.1);s.bar([q*.12,-.04,.08],[q*.12,-.78,.05],.03,BLACK);s.side([[.09,.02],[.2,-.06],[.16,-.46],[.09,-.5]],-.13,.13,PAINT)},
  hock(s,q){s.drum('x',0,0,0,.13,.3,DARK,14);s.lathe('y',0,-.2,0,[[0,.09],[.2,.09]],METAL,12);for(let i=0;i<4;i++)s.lathe('y',0,-.19+i*.045,0,[[0,.1],[.015,.13],[.03,.1]],CHROME,12)},
  foot(s){s.ball(0,.02,0,.14,METAL,.1);for(const [a,l] of [[-.42,.5],[0,.56],[.42,.5],[PI,.34]]){const c=Math.cos(a),n=Math.sin(a),p=(d,x,y)=>V3(n*d+c*x,y,c*d-n*x);s.loft([[.02,.1,.06],[l*.55,.1,.03],[l,.085,-.03],[l+.05,.07,-.08]].map(([d,w,h])=>[p(d,-w,-.1),p(d,-w,h),p(d,w,h),p(d,w,-.1)]),i=>i>2?METAL:BLACK);for(let i=0;i<4;i++){const v=p(.14+i*l*.2,0,.035-i*.012);s.box(v.x,v.y,v.z,.2,.035,.04,0x2d3032,0,a)}}}});
 for(const L of M.legs)M.ram(L.g[0],[0,-.3,.16],L.g[1],[0,-.3,.12],.045);
 const hoodY=.88,roof=1.62;
 part(torso,2,s=>{
  s.lathe('y',0,-.1,0,[[-.06,.26],[.08,.36],[.12,.36]],DARK,18);s.box(0,-.08,0,1.0,.22,.34,METAL);for(const q of [-1,1])s.box(q*.34,.03,.1,.12,.12,2.5,DARK);
  // Fenders and hood, square like a seventies half-ton.
  for(const q of [-1,1]){s.side([[.42,.12],[.42,.84],[1.2,.8],[1.3,.7],[1.3,.2],[1.2,.12],[1.1,.12],[1.02,.36],[.72,.36],[.62,.12]],q*.5,q*.74,PAINT,0x8d3022);s.side([[.42,.36],[.42,.6],[1.28,.6],[1.28,.4],[1.04,.4],[1,.42],[.74,.42],[.7,.36]],q*.735,q*.755,LOW);s.box(q*.757,.61,.86,.012,.025,.86,CHROME);s.box(q*.757,.7,1.18,.012,.05,.12,0xf09a2a)}
  s.side([[.42,.3],[.42,.9],[.8,.89],[1.22,.83],[1.3,.76],[1.3,.3]],-.52,.52,PAINT,PAINT);s.box(0,.895,.8,.4,.05,.72,0x8d3022,.075);for(const q of [-1,1])s.box(q*.4,.875,.82,.03,.03,.7,0xd9614b,.075);s.vents(0,.9,.5,1,.8,.05);
  // Grille, lamps, bumper with a push bar, a steer skull on the nose.
  s.box(0,.55,1.31,1.4,.36,.05,CHROME);s.box(0,.55,1.335,.86,.28,.03,BLACK);for(let i=0;i<5;i++)s.box(0,.44+i*.055,1.352,.86,.018,.02,CHROME);for(let i=0;i<4;i++)s.box(-.3+i*.2,.55,1.352,.018,.28,.02,CHROME);
  for(const q of [-1,1]){s.lathe('z',q*.56,.57,1.33,[[0,.125],[.035,.125],[.04,.1]],CHROME,18);s.box(q*.56,.41,1.34,.18,.04,.03,0xf09a2a)}
  s.box(0,.2,1.42,1.62,.18,.12,CHROME);s.box(0,.2,1.485,1.5,.05,.02,METAL);for(const q of [-1,1]){s.bar([q*.36,.14,1.52],[q*.36,.82,1.5],.06,DARK);s.bar([q*.36,.82,1.5],[q*.36,.86,1.38],.05,DARK)}for(const h of [.42,.74])s.bar([-.36,h,1.51],[.36,h,1.51],.05,DARK);
  s.loft([[.0,.05,.02],[.03,.075,.02],[.12,.06,.03],[.2,.03,.02]].map(([d,w,h])=>[[-w,h],[w,h],[w,-h],[-w,-h]].map(([x,z])=>V3(x,.83-d,1.555+z))),BONE);for(const q of [-1,1])s.tube([[q*.06,.82,1.55],[q*.2,.82,1.56],[q*.34,.86,1.57],[q*.42,.96,1.58]],[.03,.028,.02,.004],BONE,8);
  // Cab floor, back wall, pillars, roof.
  s.box(0,.16,-.02,1.46,.08,.9,DARK);s.box(0,.5,-.46,1.48,.72,.06,PAINT);s.box(0,.86,-.46,1.48,.05,.08,CHROME);s.box(0,.62,.44,1.4,.56,.05,DARK);s.box(0,.86,.36,1.38,.1,.16,0x33291f);for(let i=0;i<3;i++)s.lathe('z',.2+i*.13,.87,.27,[[0,.045],[.02,.045],[.02,0]],i?BLACK:METAL,10);
  for(const q of [-1,1]){s.bar([q*.7,.86,.43],[q*.6,roof,.16],.065,PAINT);s.bar([q*.7,.86,-.45],[q*.62,roof,-.42],.085,PAINT)}
  s.cast([[roof-.03,.68,-.5,.26,.05,PAINT],[roof+.05,.67,-.49,.24,.07,LOW],[roof+.1,.58,-.42,.15,.08,LOW]]);for(let i=0;i<5;i++){s.box(-.44+i*.22,roof+.09,.2,.07,.05,.06,0xf09a2a)}
  if(!crew){}else{s.box(0,.52,-.05,1.3,.16,.5,LEATHER);s.box(0,.92,-.36,1.3,.7,.12,LEATHER,-.08);for(let i=0;i<9;i++)s.box(-.56+i*.14,.92,-.29,.012,.62,.02,0x4a2d18,-.08)}
  // Far door is fixed. So is the near one when nobody needs it.
  for(const q of crew?[-1]:[-1,1])door(s,q,q*.72,0);
  // Short bed: planks, drum of shells, spare tyre, roll bar and work lamps.
  s.box(0,.14,-.86,1.36,.06,.76,DARK);for(let i=0;i<8;i++)s.box(-.56+i*.16,.19,-.86,.14,.03,.74,WOOD);for(const q of [-1,1]){s.side([[-.5,.14],[-.5,.72],[-1.24,.72],[-1.24,.14]],q*.66,q*.72,PAINT,0xd9614b);s.box(q*.725,.48,-.87,.02,.22,.72,LOW);s.bar([q*.58,.2,-.56],[q*.58,1.78,-.56],.07,DARK);s.bar([q*.58,1.72,-.58],[q*.58,.72,-1.12],.05,DARK)}
  s.box(0,.44,-1.24,1.42,.56,.06,PAINT);s.star(0,.46,-1.28,.17,CREAM);s.bar([-.6,1.78,-.56],[.6,1.78,-.56],.07,DARK);for(let i=0;i<4;i++)s.lathe('z',-.42+i*.28,1.9,-.6,[[0,0],[0,.08],[.1,.1],[.11,.085]],BLACK,14);
  for(const x of [-.3,.3])s.lathe('y',x,.2,-.92,[[0,.24],[.02,.25],[.22,.25],[.24,.27],[.26,.25],[.48,.25],[.5,.27],[.52,.25],[.7,.25],[.7,0]],x>0?0x4a6b6b:0x8a3020,16);
  for(const q of [-1,1]){s.tube([[q*.5,.3,-1.2],[q*.56,.3,-1.34],[q*.56,.6,-1.4],[q*.56,1.7,-1.4],[q*.58,1.8,-1.46]],.055,i=>i>2?CHROME:RUST,10)}
  s.bar([-.66,.9,.42],[-.7,2.35,.2],.014,BLACK);
  if(!crew){// The driver: a tape-reel brain buckled into the bench.
   s.box(0,.48,-.05,1.3,.16,.5,LEATHER);s.box(0,.86,-.36,1.3,.66,.12,LEATHER,-.08);s.box(.3,.86,-.08,.44,.58,.36,0x8d9488);s.box(.3,.86,.105,.38,.5,.02,DARK);for(const y of [.96,.76])for(const x of [.21,.39])s.lathe('z',x,y,.12,[[0,.075],[.02,.075],[.02,.03,BLACK],[.03,.0]],CHROME,14);s.side([[-.27,.58],[-.29,1.16],[.13,1.16],[.13,.58],[.11,.6],[.11,1.13],[-.26,1.13]],.27,.33,RED);
   s.lathe('y',.1,roof+.1,-.2,[[0,.1],[.1,.1],[.12,.04],[.22,.04]],DARK,12);s.box(-.38,roof+.16,-.2,.3,.12,.24,0x8d9488)}});
 function door(s,q,x,z0){// Skin, armrest strip, handle, mirror. Hinge line is at z .42.
  s.side([[.41-z0,.2],[.41-z0,.86],[-.43-z0,.86],[-.43-z0,.2]],x-.025,x+.025,PAINT,0xd9614b);s.side([[.4-z0,.36],[.4-z0,.6],[-.42-z0,.6],[-.42-z0,.36]],x+q*.02,x+q*.04,LOW);s.box(x+q*.042,.61,-.01-z0,.012,.025,.82,CHROME);s.box(x+q*.05,.7,-.32-z0,.03,.035,.14,CHROME);s.star(x+q*.045,.48,0-z0,.1,PAINT,'x');
  for(const [a,b] of [[[.0,.86,.4],[-q*.1,roof-.04,.14]],[[-q*.1,roof-.04,.14],[-q*.1,roof-.04,-.4]],[[-q*.1,roof-.04,-.4],[0,.86,-.42]]])s.bar([x+a[0],a[1],a[2]-z0],[x+b[0],b[1],b[2]-z0],.035,CHROME);
  s.bar([x,.92,.36-z0],[x+q*.22,1.0,.4-z0],.022,CHROME);s.box(x+q*.26,1.04,.4-z0,.13,.2,.04,CHROME)}
 pane(torso,[-.68,.9,.42],[.68,.9,.42],[.59,roof-.03,.17],[-.59,roof-.03,.17]);pane(torso,[-.66,.9,-.45],[.66,.9,-.45],[.6,roof-.03,-.43],[-.6,roof-.03,-.43]);
 const glassSide=(g,x,q,z0)=>pane(g,[x,.87,.38-z0],[x-q*.1,roof-.05,.13-z0],[x-q*.1,roof-.05,-.38-z0],[x,.87,-.4-z0]);glassSide(torso,-.72,-1,0);
 const wheel=G(torso,crew?.34:.3,crew?.93:1.0,crew?.36:.34);wheel.rotation.x=-.9;const wh=G(wheel);part(wh,3,s=>{s.tube(Array.from({length:17},(_,i)=>[.17*Math.sin(i*PI/8),.17*Math.cos(i*PI/8),0]),.016,BLACK,6);for(let i=0;i<3;i++)s.bar([0,0,0],[.16*Math.sin(i*2.094),.16*Math.cos(i*2.094),0],.02,CHROME)});
 if(crew){const d=G(torso,.72,0,.42);part(d,4,s=>door(s,1,0,.42));glassSide(d,0,1,.42);M.hatches.push({g:d,ax:'y',by:-1.15,from:.3})}else glassSide(torso,.72,1,0);
 for(const q of [-1,1])lamp(torso,q*.56,.57,1.37,.1);for(let i=0;i<4;i++)lamp(torso,-.42+i*.28,1.9,-.49,.083,0xffdf9a);
 const dish=G(torso,.1,roof+.32,-.2);if(!crew){part(dish,6,s=>{s.lathe('z',0,.12,0,[[0,.03],[.02,.12],[.07,.2],[.12,.25],[.11,.25],[.05,.12],[.04,0]],CREAM,16);s.bar([0,.12,.02],[0,.12,.2],.015,DARK);s.ball(0,.12,.2,.03,RED)});lamp(torso,.3,1.09,.045,.03,0xff3b22,.3)}
 M.extra=(p,g,t)=>{wh.rotation.z=.25*Math.sin(p*2*PI)*g+(crew?0:.1*Math.sin(t*.9));dish.rotation.y=t*.8};
 M.arm({at:[.72,.92,-.86],elbow:[.38,.12,0],muzzles:[[-.115,0,1.98],[.115,0,1.98]],
  upper(s,q){s.drum('x',q*.12,.12,0,.2,.34,METAL,18);s.box(q*.02,-.04,0,.16,.34,.3,DARK);s.drum('x',q*.3,.12,0,.13,.1,CHROME,14)},
  mount(s,q){// Side-by-side: walnut stock, blued receiver, twin barrels.
   s.drum('x',0,0,0,.16,.42,METAL,16);s.side([[-.5,-.2],[-.52,.1],[-.2,.13],[-.14,-.1]],-.13,.13,WOOD,0x935c34);s.box(0,-.05,-.52,.28,.34,.04,BLACK);s.side([[-.16,-.15],[-.2,.12],[.34,.16],[.44,.1],[.44,-.14],[.1,-.2]],-.21,.21,METAL,0x6a675e);s.side([[-.06,-.1],[-.06,.08],[.3,.08],[.3,-.1]],q*.21,q*.225,BRASS);s.star(q*.23,-.01,.12,.07,METAL,'x');for(const x of [-.08,.08])s.side([[-.16,.12],[-.24,.24],[-.18,.26],[-.06,.13]],x-.025,x+.025,CHROME);
   s.side([[.44,-.2],[.44,-.06],[1.12,-.06],[1.2,-.1],[1.1,-.18]],-.2,.2,WOOD,0x935c34);for(let i=0;i<6;i++)s.box(0,-.12,.55+i*.09,.41,.07,.02,0x5b341b)},
  gun(s){for(const x of [-.115,.115])s.lathe('z',x,0,.4,[[0,.115],[.3,.105],[1.5,.095],[1.5,.11],[1.58,.11],[1.58,.075,BLACK],[1.1,.07,BLACK],[1.1,0,BLACK]],0x3c3f43,16);s.box(0,.085,1.1,.05,.03,1.5,DARK);s.ball(0,.125,1.9,.022,BRASS);s.box(0,0,1.86,.4,.05,.06,CHROME)}});
 M.info={seatX:.34,seatY:.60-.82,seatZ:-.06,path:[[2.6,.5],[1.35,-.02]],yaw:-Q,climb:[[1.3,0,-.02],[1.12,'T.1',-.02],[.7,'T.2',-.02]],turn:true};return M}

// ---- 3. GUNSLINGER: tall and lean under a steel hat, with a revolver for each hand.
function gunslinger(crew){
 const M=frame({stance:.42,hip:1.95,low:1.12,waist:.1,bones:[.94,.92,.0],tilt:0,dir:1,hipz:-.04,footz:.0,ankle:.2,stride:1.35,lift:.26,bob:.05,raise:0,recoil:.12,cadence:.6,droop:.5}),{torso}=M,COAT=0x6d5638,COATL=0x8c7048;
 M.leg({
  thigh(s,q){s.drum('x',0,0,0,.2,.32,METAL,16);s.drum('x',q*.17,0,0,.12,.06,BRASS,14);s.side([[-.14,-.06],[.14,.06],[.2,-.2],[.17,-.78],[.08,-.94],[-.1,-.94],[-.16,-.6]],-.14,.14,TAN,SHADE);s.side([[.08,.02],[.22,-.04],[.25,-.6],[.12,-.76]],-.17,.17,LITE,TAN);s.bolts('z',[[-.12,-.14,.23],[.12,-.14,.23],[-.12,-.54,.245],[.12,-.54,.245]]);s.side([[-.1,-.2],[.1,-.2],[.1,-.6],[-.08,-.56]],q*.14,q*.165,COAT,COATL)},
  shin(s,q){s.drum('x',0,0,0,.16,.34,DARK,16);s.front([[-.13,.16],[.13,.16],[.17,.02],[.1,-.18],[-.1,-.18],[-.17,.02]],.13,.23,RED,0xb42d20);s.star(0,.0,.235,.08,BONE);
   // Boot shaft with its scalloped top and stitching.
   s.side([[-.1,-.05],[.1,-.05],[.13,-.4],[-.12,-.4]],-.1,.1,METAL);s.loft([[-.3,.17,.19],[-.38,.19,.21],[-.72,.15,.18],[-.92,.15,.17]].map(([y,w,d],i)=>Array.from({length:12},(_,j)=>{const a=j*PI/6;return V3(w*Math.sin(a),y+(i<2?.07*Math.cos(2*a):0),d*Math.cos(a))})),i=>i<2?0x8f5a33:LEATHER);for(const y of [-.46,-.54,-.62])for(const k of [-1,1])s.bar([k*.02,y-.05,.215],[k*.12,y+.03,.165],.016,BOLT)},
  hock(){},
  foot(s){s.loft([[-.2,.12,.04],[-.06,.15,.12],[.1,.155,.1],[.3,.14,.0],[.44,.09,-.07],[.5,.03,-.11]].map(([z,w,h])=>[[-w,-.16],[-w,h-.03],[-w*.5,h+.03],[w*.5,h+.03],[w,h-.03],[w,-.16]].map(([x,y])=>V3(x,y,z))),LEATHER);s.box(0,-.155,.12,.33,.045,.76,BLACK);s.box(0,-.13,-.17,.26,.14,.16,BLACK);s.box(0,-.07,.42,.16,.12,.08,METAL,-.2);
   // Spur
   for(const q of [-1,1])s.bar([q*.15,-.02,-.05],[q*.05,-.02,-.3],.025,BRASS);s.star(0,-.02,-.37,.1,BRASS,'x',.01)}});
 for(const L of M.legs)M.ram(L.g[0],[0,-.34,-.15],L.g[1],[0,-.3,-.1],.045);
 const O=crew;
 part(torso,2,s=>{
  s.lathe('y',0,-.1,0,[[-.1,.22],[.06,.3],[.14,.3]],DARK,18);s.box(0,-.1,0,.76,.24,.32,METAL);
  // Gun belt with shells and a buckle.
  s.cast([[.02,.42,-.34,.34,.12,LEATHER],[.17,.45,-.37,.37,.12,LEATHER]]);s.box(0,.095,.385,.2,.16,.04,BRASS);s.star(0,.095,.41,.06,BONE);for(let i=0;i<4;i++)for(const q of [-1,1])s.lathe('y',q*(.16+i*.055),.04,.385-i*.006,[[0,.02],[.09,.02],[.13,.0]],BRASS,8);
  // Coffin chest. The crewed one is hollow with an open front.
  const rows=[[.17,.42,-.4,.36,.1,SHADE],[.55,.6,-.5,.52,.13,TAN],[1.25,.7,-.54,.56,.15,TAN],[1.42,.6,-.5,.46,.15,LITE]];
  if(!O)s.cast(rows);else{s.loft(rows.map(([y,w,r,f,k])=>[[-w,r+k],[-w,f-k],[-w+k,f],[w-k,f],[w,f-k],[w,r+k],[w-k,r],[-w+k,r]].map(([x,z])=>V3(x,y,z))),(i,j,cap)=>j===2||cap?null:rows[i][5]);s.box(0,.2,0,.8,.05,.7,DARK);seat(s,.2,-.12)}
  for(const q of [-1,1]){s.side([[-.3,.62],[.3,.62],[.36,1.18],[-.34,1.18]],q*.63,q*.7,SHADE,LITE);s.vents(q*.69,.9,-.02,5,.34,.07,'x');s.bar([q*.5,1.36,-.48],[q*.5,1.36,.36],.05,METAL)}
  s.box(0,.85,-.56,.6,.66,.14,SHADE);for(let i=0;i<5;i++)s.box(0,.62+i*.11,-.64,.46,.05,.03,BLACK,.4);for(const q of [-1,1])s.lathe('y',q*.4,.45,-.6,[[0,0],[0,.09],[.02,.1],[.7,.1],[.76,.05],[.76,0]],METAL,12);
  // Collar and the dark gap under the hat.
  s.cast([[1.42,.5,-.44,.36,.1,DARK],[1.62,.44,-.4,.32,.1,BLACK]],O);for(const q of [-1,1]){s.side([[-.5,1.36],[-.5,1.72],[.1,1.6],[.42,1.42]],q*.52,q*.57,COATL,COAT)}s.box(0,1.5,-.47,1.04,.4,.05,COATL,-.1);
  // Duster: two long plates and shorter side flaps, hung from the belt.
  for(const q of [-1,1]){for(let i=0;i<4;i++){const w=.24+.03*i;s.box(q*(.04+w/2),-.02-i*.3,-.46-i*.055,w,.29,.045,i%2?COAT:COATL,.17);s.bolts('z',[[q*.09,.05-i*.3,-.49-i*.05],[q*(w-.02),.05-i*.3,-.49-i*.05]],.016)}for(let i=0;i<3;i++)s.box(q*(.5+i*.03),-.02-i*.29,-.22-.03*i,.045,.28,.34,i%2?COAT:COATL,.06,0,q*.08)}});
 const chest=O?G(torso,0,.2,.4):torso,cz=O?-.4:0,cy=O?-.2:0;
 part(chest,4,s=>{
  const f=(y,z,w)=>V3(w,y+cy,z+cz);s.loft([[.17,.37,.31],[.55,.53,.46],[1.25,.57,.55],[1.42,.47,.45]].map(([y,z,w])=>[f(y,z,-w),f(y,z,w),f(y,z+.05,w*.94),f(y,z+.05,-w*.94)]),(i,j)=>i===3?LITE:TAN);
  s.box(0,.9+cy,.62+cz,.62,.44,.04,LITE,.06);s.box(0,.9+cy,.645+cz,.54,.36,.02,TAN,.06);
  // Lawman's star, then the bandolier.
  s.star(-.2,1.12+cy,.665+cz,.13,BONE);s.lathe('z',-.2,1.12+cy,.665+cz,[[0,.05],[.02,.05],[.02,0]],BRASS,12);
  // It runs from the left shoulder to the right hip, shells across the strap.
  s.bar([.5,1.36+cy,.6+cz],[-.44,.36+cy,.58+cz],.05,LEATHER);for(let i=0;i<12;i++){const k=(i+.5)/12,x=mix(.5,-.44,k),y=mix(1.36,.36,k)+cy,z=mix(.63,.6,k)+cz;s.box(x,y,z,.12,.17,.05,LEATHER,0,0,-.75);s.bar([x-.075,y+.07,z+.045],[x+.06,y-.056,z+.045],.055,BRASS);s.bar([x+.06,y-.056,z+.045],[x+.085,y-.08,z+.045],.035,RED)}
  s.box(-.3,.42+cy,.6+cz,.14,.08,.03,RED);
  if(O)for(let i=0;i<4;i++)s.box(0,.4+i*.26+cy,.5+cz-.02+i*.005,.6,.03,.07,METAL)});
 const hat=G(torso,0,1.62,-.4);
 part(hat,5,s=>{
  // Brim dips front and back and curls at the sides. The crown is pinched.
  const n=28,ring=(r,h,d)=>Array.from({length:n},(_,i)=>{const a=i*2*PI/n,x=Math.sin(a),z=Math.cos(a);return V3(x*r*1.0,h+.2*Math.pow(Math.abs(x),3)*Math.max(0,(r-.45)/.55)-.05*Math.pow(Math.abs(z),2)*Math.max(0,(r-.45)/.5),z*r*1.02+.4+d)});
  s.loft([ring(.4,.03,0),ring(.72,.03,0),ring(.94,.06,0),ring(.96,.1,0),ring(.72,.09,0),ring(.46,.1,0)],i=>i===3?BRASS:i<3?SHADE:TAN,false);
  s.loft([ring(.46,.1,0),ring(.47,.2,0),ring(.45,.22,0),ring(.42,.44,0)].concat([[.36,.54],[.2,.5],[.04,.46]].map(([r,h])=>ring(r,h,0).map((p,i)=>{const z=p.z-.4;return V3(p.x*.9,h-(r<.3?.04:0)+(r>.3?.03*Math.abs(Math.cos(i*2*PI/n)):0),z+.4)}))),i=>i<2?LEATHER:i<4?TAN:LITE,false);
  s.box(0,.16,.88,.12,.1,.03,BRASS);s.star(0,.32,.835,.09,BONE);for(let i=0;i<8;i++){const a=(i+.5)*PI/4;s.bolts('y',[[.8*Math.sin(a),.13+.1*Math.pow(Math.abs(Math.sin(a)),3)*.9,.4+.8*Math.cos(a)]],.022)}
  s.bar([-.3,.4,.15],[-.34,1.25,.0],.014,BLACK)});
 if(O){M.hatches.push({g:chest,ax:'x',by:1.95},{g:hat,ax:'x',by:-.85});lamp(torso,0,1.55,.345,.07,0x9edfe9,.62)}
 else{lamp(torso,0,1.54,.335,.035,0x5a1410,.7);M.eye=lamp(torso,0,1.54,.35,.05,0xff3b22);M.extra=(p,g,t)=>{M.eye.position.x=.24*Math.sin(t*2.1);hat.rotation.y=0}}
 // Bandana plate
 part(torso,6,s=>s.front([[-.42,1.5],[.42,1.5],[.22,1.36],[0,1.2],[-.22,1.36]],.5,.55,RED,0xb42d20)).visible=!O;
 M.arm({at:[.82,1.22,0],elbow:[.12,-.72,.04],muzzles:[[0,.09,1.62]],
  upper(s,q){s.ball(0,0,0,.2,DARK);s.loft([[-.06,.16,.24],[.1,.27,.32],[.2,.22,.27],[.24,.1,.14]].map(([h,w,d])=>Array.from({length:8},(_,i)=>{const a=(i+.5)*PI/4;return V3(q*.08+w*Math.sin(a),h,d*Math.cos(a))})),i=>i<2?RED:0xb42d20);s.side([[-.13,-.1],[.13,-.1],[.11,-.6],[-.09,-.6]],q*.1-.1,q*.1+.1,TAN,LITE);for(let i=0;i<4;i++)s.box(q*.21,-.2-i*.1,0,.03,.03,.26,BOLT);s.drum('x',q*.12,-.72,.04,.15,.28,METAL,16);s.drum('x',q*.27,-.72,.04,.09,.05,BRASS,12)},
  mount(s,q){// Frame, grip, guard and hammer of a single-action revolver.
   s.side([[-.3,-.2],[-.34,.02],[-.24,.2],[.02,.22],[.02,-.2]],-.12,.12,0x5b5e62,0x6e7176);s.side([[-.3,-.16],[-.12,-.2],[-.22,-.56],[-.36,-.62],[-.46,-.52]],-.1,.1,BONE,0xcabf9f);s.star(q*.105,-.36,-.28,.06,RED,'x');
   s.box(0,.24,.3,.12,.07,.68,0x5b5e62);s.box(0,-.22,.3,.16,.07,.66,0x5b5e62);s.box(0,.02,.62,.2,.52,.1,0x5b5e62);s.tube([[0,-.22,.0],[0,-.38,.02],[0,-.42,.16],[0,-.36,.28],[0,-.24,.3]],.022,BRASS,8);s.box(0,-.3,.12,.03,.12,.03,METAL,.3);s.side([[-.3,.14],[-.44,.34],[-.36,.4],[-.2,.2]],-.035,.035,CHROME)},
  gun(s){s.lathe('z',0,.09,.6,[[0,.12],[.08,.12],[.1,.1],[.94,.09],[.94,.12],[1.02,.12],[1.02,.065,BLACK],[.6,.06,BLACK],[.6,0,BLACK]],0x44474b,8,PI/8);s.lathe('z',0,-.09,.66,[[0,.045],[.6,.045],[.6,0]],0x5b5e62,10);s.box(0,.2,1.5,.03,.08,.1,BRASS);s.box(0,.19,.72,.05,.04,.1,DARK)},
  spin:{at:[0,.01,.3],build(s){s.lathe('z',0,0,-.24,[[0,0],[0,.2],[.03,.225],[.45,.225],[.48,.2],[.48,0]],0x74777c,18);for(let i=0;i<6;i++){const a=i*PI/3;s.lathe('z',.135*Math.sin(a),.135*Math.cos(a),.235,[[0,.05],[.012,.05],[.012,0]],BLACK,10);s.lathe('z',.135*Math.sin(a),.135*Math.cos(a),-.25,[[0,.052],[-.012,.052],[-.012,0]],BRASS,10);const b=a+PI/6;s.box(.215*Math.sin(b),.215*Math.cos(b),.06,.05,.05,.32,0x4a4d51,0,0,-b)}}}});
 M.info={seatY:.2-.34,seatZ:-.1,path:[[0,3.1],[0,1.75]],yaw:PI,climb:[[0,0,1.75],[0,'T-.4',1.2],[0,'T.2',.75],[0,'T.2',.3]],turn:PI};return M}

// ---- 4. ROUGHNECK: oilfield iron. Self-driven, a pumpjack nods where the driller's cage would be.
function roughneck(crew){
 const M=frame({stance:.72,hip:1.36,low:.9,waist:.12,bones:[.66,.64,.16],tilt:0,dir:1,hipz:0,footz:.02,ankle:.13,stride:.95,lift:.24,bob:.04,raise:1.4,recoil:.34,cadence:.7,droop:.12}),{torso}=M,Y=YELLOW,YL=0xf0bb52,YD=0xa9741d;
 M.leg({
  thigh(s,q){s.drum('x',0,0,0,.24,.46,METAL,18);s.drum('x',q*.24,0,0,.16,.06,Y,16);s.bolts('x',Array.from({length:6},(_,i)=>[q*.275,.1*Math.cos(i*PI/3),.1*Math.sin(i*PI/3)]));for(const k of [-1,1])s.side([[-.16,0],[.16,.04],[.17,-.56],[.1,-.72],[-.08,-.72],[-.15,-.5]],k*.13,k*.19,Y,YL);s.box(0,-.36,0,.26,.4,.2,DARK);for(let i=0;i<3;i++)s.box(0,-.22-i*.13,.13,.24,.03,.05,YD)},
  shin(s,q){s.drum('x',0,0,0,.18,.46,DARK,16);s.drum('x',q*.23,0,0,.11,.05,BOLT,12);s.lathe('y',0,-.64,0,[[0,.15],[.06,.17],[.1,.14],[.5,.14],[.54,.18],[.64,.18]],Y,16);s.lathe('y',0,-.44,0,[[0,.145],[.0,.16],[.12,.16],[.12,.145]],BLACK,16);for(let i=0;i<8;i++){const a=i*PI/4;s.bolts('y',[[.165*Math.sin(a),-.1,.165*Math.cos(a)]],.018)}s.front([[-.17,.14],[.17,.14],[.2,-.1],[.1,-.3],[-.1,-.3],[-.2,-.1]],.17,.23,RED,0xb42d20)},
  hock(s){s.drum('x',0,0,0,.13,.34,METAL,14);s.box(0,-.08,0,.2,.16,.2,DARK)},
  foot(s){s.cast([[-.13,.34,-.36,.44,.12,BLACK],[-.06,.34,-.36,.44,.12,DARK],[-.02,.3,-.32,.4,.12,Y],[.03,.18,-.2,.24,.08,Y]]);for(let i=0;i<6;i++)s.front([[-.27+i*.09,-.055],[-.225+i*.09,-.055],[-.195+i*.09,-.02],[-.24+i*.09,-.02]],.41,.425,i%2?BLACK:Y);s.bolts('y',[[-.22,.0,.26],[.22,.0,.26],[-.22,0,-.2],[.22,0,-.2]],.03);s.ball(0,.06,0,.15,METAL,.1)}});
 for(const L of M.legs){M.ram(L.g[0],[L.q*.24,-.1,.12],L.g[1],[L.q*.2,-.3,.1],.045);M.ram(L.g[0],[0,-.2,-.16],L.g[1],[0,-.34,-.15],.05)}
 part(torso,2,s=>{
  s.lathe('y',0,-.12,0,[[-.06,.36],[.1,.5],[.16,.5]],DARK,24);s.box(0,-.12,0,1.2,.26,.4,METAL);for(let i=0;i<16;i++){const a=i*PI/8;s.bolts('y',[[.46*Math.sin(a),.05,.46*Math.cos(a)]],.022)}
  // I-beam skid with tread-plate deck and hazard edge.
  for(const q of [-1,1]){s.box(q*.62,.16,0,.05,.24,2.1,Y);for(const y of [.05,.27])s.box(q*.62,y,0,.2,.04,2.1,YL);for(let i=0;i<5;i++)s.box(q*.62,.16,-.84+i*.42,.18,.2,.03,YD)}s.box(0,.29,0,1.34,.04,2.08,DARK);for(let i=0;i<7;i++)for(let j=0;j<6;j++)s.box(-.54+i*.18,.315,.15+j*.16,.07,.012,.02,METAL,0,(i+j)%2?.8:-.8);
  for(const [z,k] of [[1.05,1],[-1.05,-1]]){s.box(0,.16,z,1.44,.26,.06,Y);for(let i=0;i<9;i++)s.front([[-.7+i*.16,.05],[-.62+i*.16,.05],[-.54+i*.16,.27],[-.62+i*.16,.27]],z+k*.03,z+k*.042,BLACK)}
  // Diesel: block, heads, fan and stacks.
  s.box(0,.66,-.62,.62,.62,.72,0x5d6a58);for(const q of [-1,1]){s.box(q*.22,1.03,-.62,.22,.14,.7,0x74836d,0,0,-q*.3);for(let i=0;i<4;i++){s.tube([[q*.3,.86,-.88+i*.17],[q*.42,.84,-.88+i*.17],[q*.46,.96,-.86+i*.16]],.032,RUST,8);s.bolts('y',[[q*.22,1.12,-.88+i*.17]],.025)}s.tube([[q*.46,.96,-.95],[q*.46,.98,-.3]],.06,RUST,10);s.tube([[q*.46,.98,-.62],[q*.46,1.5,-.62],[q*.46,1.86,-.64],[q*.5,1.94,-.72]],[.055,.055,.055,.05],i=>i>1?CHROME:RUST,10)}s.lathe('y',0,1.08,-.6,[[0,.16],[.04,.2],[.16,.2],[.2,.12],[.2,0]],CHROME,18);
  s.box(0,.66,-1.0,.76,.66,.08,Y);s.lathe('z',0,.66,-1.05,[[0,.27],[-.03,.27],[-.03,.24]],YL,20);for(let i=0;i<9;i++)s.box(0,.42+i*.06,-1.06,.5,.014,.02,BLACK);
  // Barrels of shells, one each side.
  for(const q of [-1,1]){s.lathe('y',q*.52,.31,-.02,[[0,.2],[.02,.21],[.2,.21],[.22,.23],[.24,.21],[.42,.21],[.44,.23],[.46,.21],[.62,.21],[.62,0]],q>0&&crew?RED:RED,16);s.star(q*.735,.63,-.02,.08,BONE,'x',.01)}
  // Derrick mast over the engine.
  const w=y=>.42-.13*(y-.3),top=2.75,P=(a,b,y)=>[a*w(y),y,-.5+b*w(y)];for(const a of [-1,1])for(const b of [-1,1])s.bar(P(a,b,1.15),P(a,b,top),.05,Y);let lv=[1.15,1.6,2.02,2.4,top];
  for(let i=0;i<lv.length;i++)for(const [a,b,c,d] of [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]]){s.bar(P(a,b,lv[i]),P(c,d,lv[i]),.032,YL);if(i)s.bar(P(a,b,lv[i-(i%2)]),P(c,d,lv[i-1+(i%2)]),.024,YD)}
  for(const a of [-1,1])for(const b of [-1,1])s.bar([a*.34,.3,-.5+b*.42],P(a,b,1.15),.05,Y);
  s.box(0,top+.03,-.5,.34,.06,.34,DARK);s.drum('x',0,top+.14,-.5,.11,.08,RED,16);for(const q of [-1,1])s.box(q*.07,top+.12,-.5,.03,.2,.16,METAL);s.bar([.02,top+.05,-.4],[.02,1.3,-.3],.014,BLACK);
  s.tube([[-.24,top,-.62],[-.24,top+.34,-.62]],.035,METAL,8);
  if(crew){// Driller's cage: seat, hoops, roof, side gate left open for the hatch part.
   seat(s,.32,.34);const c=(x,y,z)=>[x*.46,y,z];for(const x of [-1,1]){s.bar(c(x,.3,.98),c(x,1.5,.98),.05,DARK);s.bar(c(x,1.5,.98),c(x,1.84,.72),.05,DARK);s.bar(c(x,1.84,.72),c(x,1.84,.0),.05,DARK);s.bar(c(x,.3,.0),c(x,1.84,.0),.05,DARK)}for(const [y,z] of [[1.5,.98],[1.84,.72],[1.84,0],[.96,.98]])s.bar(c(-1,y,z),c(1,y,z),.045,DARK);
   for(const y of [.62,.96,1.3])s.bar(c(-1,y,.02),c(-1,y,.96),.035,DARK);s.box(0,1.88,.34,1.02,.05,.84,Y);s.box(0,1.91,.34,.8,.03,.6,YL);s.box(0,.62,1.0,.94,.6,.05,Y);s.star(0,.64,1.03,.17,RED);for(let i=0;i<4;i++)s.bar(c(-.6+i*.4,.96,.99),c(-.6+i*.4,1.5,.99),.022,METAL);
   s.box(.36,1.96,.7,.14,.12,.1,BLACK);s.box(-.36,1.96,.7,.14,.12,.1,BLACK);for(let i=0;i<2;i++){s.bar([.78,-.12-i*.28,.2],[.78,-.12-i*.28,.52],.04,YL)}for(const z of [.2,.52])s.bar([.78,-.42,z],[.68,.12,z],.035,YL)}
  else{// Samson post for the walking beam, with its control box.
   for(const q of [-1,1]){s.bar([q*.3,.3,.02],[q*.07,1.5,.3],.07,Y);s.bar([q*.3,.3,.66],[q*.07,1.5,.34],.07,Y);s.bar([q*.24,.64,.12],[q*.24,.64,.56],.04,YL)}s.drum('x',0,1.52,.32,.1,.3,METAL,14);s.box(0,.52,.36,.36,.4,.3,0x8d9488);s.box(0,.56,.515,.28,.22,.02,BLACK);s.box(0,.55,.96,.9,.44,.08,Y);s.star(0,.55,1.005,.15,RED)}});
 lamp(torso,-.4,.17,1.09,.06);lamp(torso,.4,.17,1.09,.06);
 const flame=new T.Mesh(new T.ConeGeometry(.075,.34,7),glow(0xff9a2a)),core=new T.Mesh(new T.ConeGeometry(.04,.2,6),glow(0xffe9a0));flame.position.set(-.24,3.26,-.62);core.position.set(-.24,3.2,-.62);torso.add(flame,core);
 let beam,crank;
 if(crew){lamp(torso,.36,1.96,.76,.09,0xfff0c0,.11);lamp(torso,-.36,1.96,.76,.09,0xfff0c0,.11);const g=G(torso,.46,0,.98);part(g,5,s=>{for(const y of [.42,.8,1.2])s.bar([0,y,-.02],[0,y,-.96],.035,YL);for(const z of [-.04,-.5,-.94])s.bar([0,.42,z],[0,1.2,z],.035,YL);s.box(.02,.62,-.5,.03,.34,.8,Y);for(let i=0;i<4;i++)s.side([[-.86+i*.2,.46],[-.76+i*.2,.46],[-.66+i*.2,.78],[-.76+i*.2,.78]],.034,.044,BLACK)});M.hatches.push({g,ax:'y',by:1.75,from:.25})}
 else{beam=G(torso,0,1.6,.32);part(beam,6,s=>{s.box(0,.02,.04,.12,.2,1.56,Y);for(const y of [-.08,.12])s.box(0,y,.04,.2,.035,1.58,YL);s.box(0,0,-.84,.32,.36,.22,DARK);
    // Horsehead: the curved nose, with the sensor eye in it.
    s.side([[.7,.24],[.86,.42],[1.02,.34],[1.12,.12],[1.14,-.14],[1.08,-.4],[.98,-.56],[.86,-.4],[.76,-.1]],-.15,.15,RED,0xb42d20);s.side([[1.0,.38],[1.15,.12],[1.17,-.15],[1.1,-.42],[1.0,-.58],[1.06,-.42],[1.12,-.14],[1.1,.12]],-.18,.18,METAL);for(const q of [-1,1]){s.lathe('x',q*.15,.06,.92,q>0?[[0,.11],[.05,.1],[.05,.07],[.03,.06]]:[[0,.11],[-.05,.1],[-.05,.07],[-.03,.06]],BLACK,16)}s.lathe('z',0,-.02,1.14,[[0,.13],[.09,.12],[.09,.085],[.05,.08]],BLACK,16)});
   M.eye=lamp(beam,0,-.02,1.2,.08,0xff3b22);for(const q of [-1,1]){const e=lamp(beam,q*.19,.06,.92,.06,0xffb43a);e.rotation.set(0,0,Q)}
   crank=G(torso,0,1.22,-.42);for(const q of [-1,1])part(crank,7,s=>{s.side([[-.1,-.1],[.1,-.1],[.16,.3],[0,.38],[-.16,.3]],q*.44,q*.5,DARK,METAL)})}
 M.extra=(p,g,t)=>{const k=.9+.25*Math.sin(t*17)+.12*Math.sin(t*29);flame.scale.set(1,k,1);core.scale.set(1,k,1);const a=g?p*4*PI:t*.9;if(beam){beam.rotation.x=.17*Math.sin(a)+.03;crank.rotation.x=a}};
 M.arm({at:[.78,.62,.12],elbow:[.42,.12,.0],muzzles:[[0,0,1.86]],
  upper(s,q){s.box(-q*.04,-.06,0,.16,.5,.4,Y);s.drum('x',q*.2,.12,0,.19,.4,METAL,18);s.bolts('x',[[q*.05,-.22,.14],[q*.05,-.22,-.14]],.03);s.drum('x',q*.42,.12,0,.12,.36,DARK,14)},
  mount(s,q){// Breech housing with a mud-pump recoil cylinder and a lattice cradle.
   s.cast([[-.2,.17,-.5,.3,.05,YD],[-.14,.21,-.54,.34,.06,Y],[.16,.21,-.54,.34,.06,Y],[.22,.16,-.48,.28,.05,YL]]);s.drum('z',0,0,-.6,.15,.16,METAL,16);for(let i=0;i<4;i++)s.front([[-.2+i*.1,-.13],[-.15+i*.1,-.13],[-.09+i*.1,.15],[-.14+i*.1,.15]],.34,.35,BLACK);
   s.lathe('z',0,.3,-.4,[[0,0],[0,.08],[.6,.08],[.62,.1],[.68,.1],[.68,.045],[1.2,.045],[1.2,0]],RED,14);const r=.19,C=(a,z)=>[r*Math.sin(a),r*Math.cos(a),z];for(let i=0;i<4;i++){const a=PI/4+i*Q;s.bar(C(a,.3),C(a,1.16),.03,YL);for(let j=0;j<3;j++)s.bar(C(a,.34+j*.27),C(a+Q,.61+j*.27),.02,YD)}s.lathe('z',0,0,1.12,[[0,.16],[0,.22],[.08,.22],[.08,.16]],Y,16);s.tube([[q*.2,-.1,-.3],[q*.34,-.3,-.3],[q*.1,-.5,-.25],[-q*.3,-.4,-.15]],.055,BLACK,8)},
  gun(s){s.lathe('z',0,0,.2,[[0,.11],[.56,.11],[.58,.145],[.7,.145],[.72,.1],[1.24,.1],[1.26,.14],[1.38,.14],[1.4,.115],[1.5,.115],[1.52,.17],[1.64,.18],[1.66,.15],[1.66,.09,BLACK],[1.2,.085,BLACK],[1.2,0,BLACK]],METAL,18);for(let i=0;i<8;i++){const a=i*PI/4;s.box(.17*Math.sin(a),.17*Math.cos(a),1.8,.05,.06,.12,BRASS,0,0,-a)}}});
 M.info={seatY:.32-.34,seatZ:.36,path:[[2.7,.9],[1.42,.38]],yaw:-Q,climb:[[1.4,0,.38],[1.12,'T-.1',.38],[.62,'T.32',.38]],turn:true};return M}

Object.assign(made,{firstBrahma:brahma,firstGunslinger:gunslinger,firstRoughneck:roughneck,firstHalfTon:halfton})
})();
(()=>{
// ---- TIN STAR: a parade robot from 1953, back on duty. Nobody sits in it. A rotary gun in the belly, claws for
// hands, and one fat rocket on its back (rocketOff in tanktest.js).
const TIN=0xb4bab9,TINL=0xd6dad6,TIND=0x7d8585,NAVY=0x27477c;
const oval=(y,w,d,z=0,n=20)=>Array.from({length:n},(_,i)=>{const a=(i+.5)*2*PI/n;return V3(w*Math.sin(a),y,z+d*Math.cos(a))});
const ribs=(s,x,y,z,r,n,step)=>{for(let i=0;i<n;i++)s.lathe('y',x,y-i*step,z,[[0,r*.84],[-step*.25,r],[-step*.75,r],[-step,r*.84]],i%2?METAL:DARK,14)};
const rivets=(s,y,w,d,n,r=.026)=>{for(let i=0;i<n;i++){const a=(i+.5)*2*PI/n;s.geo(sceneryBall,w*Math.sin(a),y,d*Math.cos(a),r,r,r,TINL)}};
// A hat brim that dips front and back and curls up at the sides.
const brim=s=>{const ring=(r,h)=>Array.from({length:32},(_,i)=>{const a=i*PI/16,x=Math.sin(a),k=clamp((r-.45)/.3,0,1);return V3(x*r,h+k*(.17*Math.abs(x)**3-.05*Math.cos(a)**2),Math.cos(a)*r*1.02)});
 s.loft([ring(.42,.36),ring(.62,.36),ring(.76,.37),ring(.78,.395),ring(.75,.415),ring(.6,.4),ring(.45,.4)],i=>i<3?TIND:i===4?BRASS:TINL,false)};
function tinstar(){
 const M=frame({stance:.56,hip:1.84,low:1.2,waist:.2,bones:[.84,.8,0],tilt:0,dir:1,hipz:-.04,footz:.02,ankle:.26,stride:1.45,lift:.32,bob:.06,raise:0,recoil:.04,cadence:.6,droop:0}),{torso}=M;
 M.leg({
  thigh(s,q){s.ball(0,0,0,.27,TIND);s.drum('x',q*.2,0,0,.19,.12,TINL,18);s.star(q*.27,0,0,.12,RED,'x');ribs(s,0,-.18,0,.17,5,.085);s.lathe('y',0,-.6,0,[[0,.19],[-.05,.22],[-.16,.22],[-.2,.17]],TIN,16)},
  shin(s,q){s.ball(0,0,0,.22,TIND);s.drum('x',0,0,0,.17,.5,TINL,18);s.front([[-.14,.16],[.14,.16],[.18,0],[0,-.2],[-.18,0]],.17,.27,RED);
   // Stovepipe boots: narrow under the knee, wide at the floor.
   s.loft([oval(-.14,.18,.18),oval(-.24,.25,.26),oval(-.62,.34,.37,.01),oval(-.76,.35,.38,.01),oval(-.8,.3,.32,.01)],(i,j)=>i===1?TINL:i===3?TIND:(j<4||j>15)&&i===2?NAVY:TIN);rivets(s,-.27,.265,.275,12,.022);rivets(s,-.7,.352,.392,14,.024);s.star(0,-.48,.375,.1,BONE)},
  hock(){},
  foot(s){s.ball(0,.06,-.02,.2,METAL,.15);s.loft([[-.34,.24,-.02],[-.2,.3,.1],[.06,.33,.13],[.34,.34,.07],[.54,.29,-.03],[.64,.17,-.12]].map(([z,w,h])=>[[-w,-.25],[-w,h-.09],[-w*.6,h],[w*.6,h],[w,h-.09],[w,-.25]].map(([x,y])=>V3(x,y,z))),i=>i>3?TINL:i===1?TIND:TIN);s.box(0,-.235,.14,.72,.05,1.0,BLACK);for(const a of [-1,1])s.box(a*.15,-.2,.63,.2,.07,.06,METAL)}});
 for(const L of M.legs)M.ram(L.g[0],[0,-.1,-.24],L.g[1],[0,-.28,-.24],.05);
 part(torso,2,s=>{
  s.box(0,-.2,0,.86,.3,.5,TIND);s.drum('x',0,-.2,0,.22,1.0,METAL,18);ribs(s,0,.3,0,.42,4,.09);
  // A boiler of a chest, in riveted bands.
  const B=[[.28,.5,.44,DARK],[.36,.66,.56,TIND],[.66,.94,.76,TIN],[.74,.97,.79,TINL],[1.3,1.02,.84,TIN],[1.38,1.02,.84,TINL],[1.72,.88,.72,TIN],[1.92,.56,.5,TINL],[1.98,.44,.42,DARK]];
  s.loft(B.map(([y,w,d])=>oval(y,w,d,0,28)),i=>B[i][3]);rivets(s,.7,.965,.785,26);rivets(s,1.34,1.03,.85,26);
  for(const q of [-1,1]){louvre(s,q*.97,1.04,-.12,.42,.34,5,q);s.lathe('y',q*.42,1.5,-.72,[[0,.1],[.5,.1],[.52,.13],[.62,.13],[.62,.08]],METAL,12);s.box(q*.42,1.44,-.68,.26,.3,.26,TIND)}
  // The badge, a little proud of the chest.
  s.drum('z',0,1.37,.84,.3,.12,BRASS,28);s.drum('z',0,1.37,.88,.25,.1,NAVY,28);s.star(0,1.37,.95,.235,BONE,'z',.02);
  for(let i=0;i<5;i++){const a=i*2*PI/5;s.geo(sceneryBall,.232*Math.sin(a),1.37+.232*Math.cos(a),.95,.034,.034,.034,BONE)}
  stencil(s,'53',.56,1.06,.73,.17,'z',NAVY);
  s.drum('z',0,.82,.72,.29,.22,TIND,22);s.lathe('z',0,.82,.82,[[0,.3],[.05,.3],[.05,.21]],BRASS,22);
  // Rocket rack.
  for(const y of [.72,1.34])s.box(0,y,-.86,.5,.1,.34,DARK);for(const q of [-1,1])s.box(q*.2,1.05,-.98,.06,1.0,.1,TIND)});
 // The belly gun stands in for a pair of arms: it tilts and kicks as theirs do.
 {const up=G(torso,0,.82,.74),fore=G(up),gun=G(fore),spin=G(gun,0,0,.1);part(fore,23,s=>{s.ball(0,0,0,.2,METAL)});
  part(spin,27,s=>{for(let i=0;i<6;i++){const a=i*PI/3,x=.095*Math.sin(a),y=.095*Math.cos(a);s.lathe('z',x,y,0,[[0,.036],[.72,.032],[.72,.02,BLACK],[.6,.018,BLACK]],0x45484b,8)}for(const z of [.1,.5])s.lathe('z',0,0,z,[[0,0],[0,.145],[.05,.145],[.05,0]],BRASS,16)});
  M.arms.push({q:1,up,fore,gun,spin,kick:0,turn:0,muzzles:[[0,0,.86]],flash:[]})}
 // Arms and claws.
 const limbs=[-1,1].map(q=>{const up=G(torso,q*1.13,1.5,0),fore=G(up,q*.1,-.82,0),hand=G(fore,0,-.86,0);
  part(up,21,s=>{s.ball(0,0,0,.28,TIND);s.loft([oval(-.08,.37,.4),oval(.04,.4,.43),oval(.22,.32,.34),oval(.34,.14,.15)].map(r=>r.map(p=>p.add(V3(q*.06,0,0)))),i=>i===1?TINL:q>0?NAVY:RED);s.star(q*.455,.0,0,.13,BONE,'x',.03);ribs(s,q*.1,-.24,0,.15,5,.085);s.drum('x',q*.1,-.82,0,.2,.42,TINL,18)});
  part(fore,23,s=>{s.loft([oval(-.1,.17,.17),oval(-.2,.25,.26),oval(-.66,.31,.33),oval(-.76,.31,.33),oval(-.82,.2,.2)],i=>i===1?TINL:i===3?TIND:TIN);rivets(s,-.24,.265,.275,12,.022);rivets(s,-.71,.32,.34,14,.022);s.box(q*.3,-.44,0,.05,.34,.3,q>0?NAVY:RED);s.drum('y',0,-.84,0,.16,.1,DARK,16)});
  // Three jaws round a palm, like a drill chuck.
  const jaws=[0,1,2].map(i=>{const t=G(hand);t.rotation.y=q*Q+i*2*PI/3;const j=G(t,0,-.02,.13);part(j,31+i,s=>{s.drum('x',0,0,0,.07,.17,METAL,12);s.side([[-.04,0],[.06,.04],[.2,-.2],[.13,-.26],[.05,-.14]],-.065,.065,TINL,TIN);s.side([[.13,-.2],[.2,-.2],[.1,-.5],[.0,-.58],[.04,-.44]],-.05,.05,TIND,METAL)});return j});
  part(hand,35,s=>{s.ball(0,-.02,0,.13,METAL)});return {q,up,fore,jaws}});
 // Head: a dome under a flat steel brim, with one eye that runs along a slot.
 const head=G(torso,0,2.0,0);M.scan=head;
 part(head,5,s=>{s.lathe('y',0,-.04,0,[[0,.4],[.1,.4],[.12,.34]],DARK,24);s.lathe('y',0,.06,0,[[0,.36],[.0,.44],[.08,.46,TIND],[.24,.46,BLACK],[.3,.46,TIND]],TIN,28);
  s.lathe('y',0,.36,0,[[0,.42],[.02,.45]],TIND,32);brim(s);s.lathe('y',0,.42,0,[[0,.45],[.1,.44,RED],[.24,.38],[.36,.27],[.43,.14],[.45,0]],TIN,28);  for(const a of [-1,1]){s.box(a*.3,.2,.36,.05,.18,.06,TIND,0,a*.7);s.drum('x',a*.46,.2,0,.15,.1,BRASS,16);s.bar([a*.5,.2,0],[a*.5,.92,-.02],.035,METAL);for(let i=0;i<3;i++)s.drum('y',a*.5,.56+i*.09,-.01,.07,.03,0x8a4b2c,12);s.ball(a*.5,.96,-.02,.065,BRASS)}});
 M.eye=lamp(head,0,.2,.45,.07,0xff3b22);
 const spark=new T.InstancedMesh(new T.BoxGeometry(.026,.026,1),glow(0xa6ecff),9),jag=Array.from({length:10},()=>V3(0,0,0)),link=new T.Object3D();spark.frustumCulled=false;head.add(spark);
 const R=M.rocket=G(torso,0,.42,-1.16);part(R,41,s=>{s.lathe('y',0,0,0,[[0,.0],[0,.14,BLACK],[.1,.17,METAL],[.22,.2],[.34,.27],[1.16,.27],[1.2,.275,BRASS],[1.28,.27,BRASS],[1.5,.22],[1.68,.12],[1.78,0]],RED,20);s.lathe('y',0,.62,0,[[0,.274],[.2,.274]],BONE,20);for(let i=0;i<4;i++){const a=PI/4+i*Q,c=Math.cos(a),n=Math.sin(a),p=(r,y,o)=>V3(n*r+c*o,y,c*r-n*o);s.cut([[.2,.5],[.27,.52],[.5,.16],[.5,-.1],[.16,.1]].map(([r,y])=>[p(r,y,-.018),p(r,y,.018)]),NAVY,BONE)}});
 let arc=-1;
 M.extra=(p,g,t)=>{const c=Math.cos(p*2*PI),snap=Math.pow(Math.max(0,Math.sin(t*.55)),24)*Math.abs(Math.sin(t*9));
  for(const L of limbs){L.up.rotation.set(g*L.q*.42*c-.06,0,L.q*(.1+.04*Math.sin(t*1.1)));L.fore.rotation.x=-.34-g*.2+g*L.q*.14*c;for(const j of L.jaws)j.rotation.x=-.12-.5*snap+.06*Math.sin(t*1.4+L.q)}
  const a=.62*Math.sin(t*1.3);M.eye.position.set(.465*Math.sin(a),.2,.465*Math.cos(a));M.eye.rotation.set(Q,0,-a,'XYZ');head.rotation.y=.22*Math.sin(t*.6);
  // The spark climbs the two rods, and jumps sixteen times a second.
  const n=Math.floor(t*16);spark.visible=!M.crouch;if(n!==arc){arc=n;const h=.6+.34*(t*.9%1);jag.forEach((v,i)=>{const k=i/9,w=Math.sin(PI*k);v.set(-.5+k,h+w*(.24+.3*(Math.random()-.5)),w*.2*(Math.random()-.5))});
   for(let i=0;i<9;i++){const a=jag[i],b=jag[i+1];link.position.copy(a).add(b).multiplyScalar(.5);link.scale.z=a.distanceTo(b);link.lookAt(b);link.updateMatrix();spark.setMatrixAt(i,link.matrix)}spark.instanceMatrix.needsUpdate=true}};
 M.info={};return M}
Object.assign(made,{tinstar})
})();
return made
}
