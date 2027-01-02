'use strict';
// Ambush: horizontal distances in metres. North is negative Z.
const ridge={ramps:[-61,-28,0,37],rise:6,foot:-33,crest:-55,alcoves:[-44,-14,17,48.5],groups:[],intro:0,story:[],pad:null,progress:0,seed:0,radio:false,
 width:115.2*130/114,depth:114,scale:1.12,works:[]};
// Four ways up, and no two alike. Each has its own line, width and banks, a worn
// track that wanders inside it, and ledges where harder rock crosses the floor.
// t runs from 0 at the foot to 1 on the plateau. Banks are west, then east.
const passes={
 // An old rockslide with a goat track picked across it.
 '-61':{from:-35,to:-54,x:t=>-61.5+4.1*Math.sin(5.6*t+.4)*(1-.3*t),wide:t=>1.12+1.5*(1-t)**3,bank:[4.4,2.6],steps:4,step:.45,worn:.12,rough:.2,track:t=>.2*Math.sin(9*t),tread:.42},
 // A dry waterfall. Broken ledges, on foot only.
 '-28':{from:-38.5,to:-53,x:t=>-30.6+3.4*t+2.5*Math.sin(5.2*t),wide:t=>1.16+2.4*(1-t)**4+.9*t**5,bank:[1.5,3.1],steps:6,step:.92,worn:.05,rough:.12,track:t=>.35*Math.sin(7*t+1),tread:.4},
 // The wash the wagons used: a cut wall on the west, a slumped bank on the east.
 0:{from:-33,to:-56,x:t=>.4+3.3*Math.sin(3.3*t)-1.9*Math.sin(6*t),wide:t=>3.5+3.3*(1-t)**3+2.2*t**4+.35*Math.sin(11*t),bank:[1.4,4.8],steps:3,step:.3,worn:.34,rough:.17,track:t=>-.9+1.5*Math.sin(4.4*t+.5),tread:1.25},
 // A bench that climbs slantwise across the face under an overhanging lip. tkRoom keeps it wide enough for a tank.
 37:{from:-33.5,to:-55,x:t=>37.6+7.4*Math.cos(Math.PI*smooth(t*.92+.04)),wide:t=>2.05+2.8*tkRoom+1.4*(1-t)**3+1.3*t**4,bank:[3.6,1.5],steps:5,step:.35,worn:.2,rough:.14,track:t=>.3*Math.sin(8*t),tread:.95}
};
const passT=(r,z)=>{const p=passes[r];return clamp((p.from-z)/(p.from-p.to),0,1)};
function passX(r,z){return passes[r].x(passT(r,z))}
function passWidth(r,z){
 // Widen the cross section where the trail runs diagonally.
 const slope=(passX(r,z+.25)-passX(r,z-.25))*2;
 return (passes[r].wide(passT(r,z))+.24*Math.sin(z*1.3+r)+.14*Math.cos(z*2.1-r))*Math.sqrt(1+slope*slope)
}
const passBank=(r,z,east)=>passes[r].bank[+east]*(1+.28*Math.sin(z*.9+r+3*east)+.14*Math.sin(z*2.3-r));
function nearestPass(x){return x<-44?-61:x<-14?-28:x<17?0:37}
// The floor of a pass: a climb broken by ledges, with the track worn down into it.
function passFloor(r,x,z){
 const p=passes[r],t=clamp((p.from-z)/(p.from-p.to)+.022*Math.sin(x*1.7+r)+.014*Math.sin(x*3.9-z),0,1);
 if(t<=0||t>=1)return ridge.rise*t;
 const n=t*p.steps,f=n-Math.floor(n),ledge=(Math.floor(n)+smooth((f-.6)/.32))/p.steps,mid=Math.sin(Math.PI*t);
 const off=Math.abs(x-p.x(t)-p.track(t)),berm=smooth((off-p.tread)/1.1);
 return ridge.rise*(smooth(t)*(1-p.step)+ledge*p.step)+Math.min(1,mid*2.4)*(p.worn*berm+p.rough*berm*(Math.sin(x*2.3+z*1.1)*.6+Math.sin(z*2.9-x*1.3)*.4))
}
function edgeZ(x){
 const edge=-46+2.1*Math.sin(x*.22)+1.24*Math.sin(x*.49)+.58*Math.cos(1.17*x);
 const d=Math.min(...ridge.alcoves.map(a=>Math.abs(x-a)));
 return edge+(-46-edge)*smooth(1-d/3)
}
function heightAt(x,z){
 if(operation?.height)return operation.height(x,z);
 if(creek)return creekHeight(x,z);
 if(!ambush||z>=ridge.foot)return 0;
 if(z<=ridge.crest)return ridge.rise;
 const r=nearestPass(x),o=x-passX(r,z),gap=Math.abs(o)-passWidth(r,z);
 if(gap<=0)return passFloor(r,x,z);
 const k=smooth(gap/passBank(r,z,o>0)),cliff=ridge.rise*smooth(.5+(edgeZ(x)-z)/3.25);
 return k>=1?cliff:passFloor(r,x,z)*(1-k)+cliff*k
}
function insideMap(x,z,r=0){
 if(harbor)return Math.abs(x)+r<90&&z+r<90&&z-r> -86;
 if(Math.abs(x)/ridge.width+Math.abs(z)/ridge.depth>=1-r*.018)return false;
 if(z>=ridge.foot||z<=ridge.crest)return true;
 const pass=nearestPass(x),o=x-passX(pass,z),gap=Math.abs(o)-passWidth(pass,z);
 if(gap<=-r)return true;
 if(Math.abs(z-edgeZ(x))<=2.4+r)return false;
 // A bank only stops anyone where the pass and the ground beside it stand apart.
 return gap>=passBank(pass,z,o>0)+r||Math.abs(passFloor(pass,x,z)-(z<edgeZ(x)?ridge.rise:0))<.45
}
function groundV(x,z){return V(x,z,heightAt(x,z))}
function mountainSight(a,b,ground=heightAt){
 const n=Math.ceil(D(a,b)*3),ay=heightAt(a.x,a.z)+lift(a)+1.36,by=heightAt(b.x,b.z)+lift(b)+1.36;
 for(let i=1;i<n;i++){
  const k=i/n,x=a.x+(b.x-a.x)*k,z=a.z+(b.z-a.z)*k,y=ay+(by-ay)*k;
  // No ground stands above the plateau's bumpy edge, so a line that high is clear.
  if(y<ridge.rise+1&&ground(x,z)>y)return false
 }
 return true
}
function terrainPoint(){
 const planeHit=ray.ray.intersectPlane(plane,new T.Vector3());
 const [high,low]=creek?[1.4,-1.3]:[operation?operation.rise:ridge.rise,0];
 for(let y=high;y>=low;y-=.075){
  const p=planeHit.clone().addScaledVector(ray.ray.direction,y/ray.ray.direction.y);
  if(heightAt(p.x,p.z)>=y-.04)return groundV(p.x,p.z)
 }
 return planeHit
}
// A metre grid with a heap frontier. String-pull the result so long
// squad orders only keep bends around trees, cliff edges and obstacles.
function routeHeap(){
 const open=[];
 function push(node){
  let i=open.length;
  while(i>0){
   const parent=(i-1)>>1;if(open[parent].f<=node.f)break;
   open[i]=open[parent];i=parent
  }
  open[i]=node
 }
 function pop(){
  const first=open[0],last=open.pop();
  if(open.length){
   let i=0;
   while(i*2+1<open.length){
    let child=i*2+1;
    if(open[child+1]&&open[child+1].f<open[child].f)child++;
    if(open[child].f>=last.f)break;
    open[i]=open[child];i=child
   }
   open[i]=last
  }
  return first
 }
 return {open,push,pop}
}
function ridgeRoute(a,b,r=.29,scale=1){
 const ok=(x,z)=>insideMap(x,z,r)&&!hit(x,z,r);
 const direct=(p,q)=>clear(p,q,r);
 let dest=groundV(b.x,b.z);
 if(!ok(dest.x,dest.z)){
  let best=Infinity;
  for(let z=1-ridge.depth;z<ridge.depth;z++)for(let x=-Math.floor(ridge.width);x<=ridge.width;x++){
   const cost=(x-b.x)**2+(z-b.z)**2;
   if(cost<best&&ok(x,z)){best=cost;dest=groundV(x,z)}
  }
 }
 if(direct(a,dest))return [dest];
 const {open,push,pop}=routeHeap(),costs=new Map();
 let best={p:a,g:0,f:D(a,dest)};push(best);
 while(open.length){
  const n=pop(),p=n.p;
  if(D(p,dest)<D(best.p,dest))best=n;
  if(D(p,dest)<1.6&&direct(p,dest)){best={p:dest,prev:n};break}
  // Doorways are narrower than a metre, so steps are half as long in and around a house.
  const fine=r<.6&&houses.some(H=>inFootprint(H,p,1.2))?2:scale;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const x=(Math.round(p.x*fine)+i)/fine,z=(Math.round(p.z*fine)+j)/fine,key=x*512+z;
   const g=n.g+Math.hypot(p.x-x,p.z-z);
   if((costs.get(key)??Infinity)<=g||!ok(x,z))continue;
   const q=groundV(x,z);
   if(!direct(p,q))continue;
   costs.set(key,g);push({p:q,g,f:g+1.15*D(q,dest),prev:n})
  }
  if(!n.prev&&(!open.length||open.length===1&&open[0].g<.71)){
   for(const q of escapeGrid(a,scale,v=>direct(a,v),r)){
    const g=D(a,q);costs.set(q.x*512+q.z,g);push({p:q,g,f:g+1.15*D(q,dest),prev:n})
   }
  }
 }
 // Preserve the fast wide-area search. A tank gap can fall between metre grid lines.
 if(scale===1&&r>=1&&best.p!==dest)return ridgeRoute(a,dest,r,2);
 const path=[];
 while(best.prev){path.push(best.p);best=best.prev}
 const out=[];let p=a;
 while(path.length){
  let i=0;while(i<path.length-1&&!direct(p,path[i]))i++;
  p=path[i];out.push(p);path.length=i
 }
 return out
}
// Continue the terrain beyond the last navigable metre. This mesh never
// enters the obstacle grid. Keep its randomness independent of deployment.
function rimAt(side,z){
 const x=side*ridge.width*(1-Math.abs(z)/ridge.depth),forest=smooth((z-19)/14),high=smooth((-z-39)/12);
 const roll=Math.sin(.37*z+side)+.42*Math.sin(z*1.7)+.21*Math.cos(4*z);
 const base=heightAt(x,z),lip=1.86+.69*roll;
 const point=(r,y)=>[x*(1+r/88),y,z*(1+r/88)];
 const layers=[point(0,base),point(lip,base+.10*roll),point(lip+.56,base+.18-high*2.1+.19*roll),
  point(lip+1.3,base+.4-high*4.5+.36*roll),point(lip+1.76,base+.72-high*6.7+.39*roll),
  point(lip+3.2,base+1-high*9+.48*roll),point(9+roll,base+1.6+roll-high*12),
  point(16+roll,base+2.3+1.5*roll-high*15),point(26+roll*2,base+3.5+roll-high*18),
  point(38+roll*2,base+roll-high*20-6),point(41+roll*2,-34)];
 return {layers,forest,high,roll,base,point}
}
// Height of the ground on either side of the map edge.
function rimHeight(x,z){
 const k=Math.abs(x)/ridge.width+Math.abs(z)/ridge.depth;if(k<=1)return heightAt(x,z);
 const {layers}=rimAt(Math.sign(x)||1,z/k),i=Math.max(1,layers.findIndex(p=>Math.abs(p[0])>=Math.abs(x))),a=layers[i-1],b=layers[i];
 return a[1]+(b[1]-a[1])*clamp((x-a[0])/(b[0]-a[0]),0,1)
}
function ridgeBorder(batch,vertices,colors){
 let state=6211;
 const noise=()=>((state=state*16807%2147483647)/2147483647);
 function face(a,b,c,hex){
  const tint=new T.Color(hex).convertSRGBToLinear().multiplyScalar(.88+noise()*.23);
  for(const v of [a,b,c]){vertices.push(...v);colors.push(...tint.toArray())}
 }
 const rim=[];
 for(let side of [1,-1])for(let i=0;i<456;i++){
  const {layers,forest,high,roll,base,point}=rimAt(side,side*(i*.5-ridge.depth));
  rim.push({layers,forest,high});
  if(i%3)continue;
  const stone=(pos,size,rise,tint)=>batch(rock,tint,pos[0],pos[2],pos[1],size*1.22,size,rise,noise()*.4,noise()*4,noise()*.3);
  if(high>.45){
   if(noise()<.48)stone(layers[1],.45+noise(),.38+noise()*.51,0xb38755);
   stone(layers[4],2.3+noise()*1.9,3+noise()*3.6,noise()<.5?0x88513a:0xaa7249);
   stone(layers[6],3.2+noise()*3.5,2+noise()*4,0x734836)
  }else{
   const size=1.8+noise()*2.5;
   stone(layers[2],size,size*(.62+noise()*.53),forest>.5?0x756550:noise()<.45?0xb17a54:0x976444);
   stone(layers[1],.44+noise()*.91,.64+noise()*.55,forest>.5?0x897355:0xce9961);
   if(noise()<.68)stone(layers[6],4+noise()*5,3+noise()*4,forest>.5?0x635644:0x89533c)
  }
  for(let j=0;j<6;j++){
   const r=3+noise()*19;
   const [xx,,zz]=point(r,0);
   if(noise()<forest){
    const h=3+noise()*3.6,y=r*.13+roll*.6;
    pineTree(batch,xx,zz,h*1.05,noise,y-.3)
   }else if(j<2&&r>10){
    const size=5+noise()*8;
    stone(point(r,base+1+roll-high*(r*.45+9)),size,size*.81,noise()<.5?0x884f3a:0x996342)
   }
  }
 }
 for(let i=0;i<rim.length;i++){
  const {layers:a,forest,high}=rim[i],b=rim[(i+1)%rim.length].layers;
  const terrain=high>.45?[0xa89862,0xb68150,0x935537,0xbb7849,0x804733,0xa36142,0x81503b,0x744934,0x694431,0x593a32]:
   forest>.5?[0x819447,0x748247,0x637240,0x50663b,0x475c34,0x425435,0x3e5333,0x344733,0x304135,0x273b36]:
   [0xbfa967,0xc39c61,0xb48a55,0xb98957,0xa87346,0x99613e,0x875336,0x845137,0x744637,0x633d2d];
  for(let j=0;j<a.length-1;j++){
   face(a[j],b[j],a[j+1],terrain[j]);face(b[j],b[j+1],a[j+1],terrain[j])
  }
 }
}
// Places worth walking to between the forest road and the ridge, and the ground
// each lost squad has been holding. Nothing here draws on the battle's own dice.
function landmarks(){
 ridge.caches=[];
 const olive=0x56604a,dark=0x3a4234,soot=0x25211e,wood=0x7c5f43;
 const stand=(x,z,yaw=0)=>{const g=new T.Group();g.position.set(x,0,z);g.rotation.y=yaw;scene.add(g);return g};
 const block=(x,z,w,d,h)=>blocks.push({x,z,w,d,h});
 {
  // The first Huey, down on its side with the tail boom snapped off behind it.
  const x=47,z=-11,s=sculpt(5),g=stand(x,z,.5),olive=hueyPaint.olive,settle=(o,sink,part=o)=>{o.updateMatrixWorld(true);o.position.y-=new T.Box3().setFromObject(part).min.y+sink};
  const {root:hull,boom,door,main}=huey({wreck:true});
  hull.remove(boom,door);
  const lie=new T.Group();lie.add(hull);hull.position.y=-1.4;lie.rotation.set(1.12,.06,.05);g.add(lie);hull.remove(main);settle(lie,.2);hull.add(main);
  boom.position.set(-4.6,-2,0);const drop=new T.Group();drop.add(boom);drop.position.set(5.9,0,1.5);drop.rotation.set(.24,.42,-.075);g.add(drop);settle(drop,.12);
  const flat=new T.Group();flat.add(door);door.position.set(-.2,-1.3,1.2);flat.position.set(-1.6,0,4.1);flat.rotation.set(-1.5,0,.5);g.add(flat);settle(flat,.04);
  for(let i=0;i<20;i++){const a=i*2.4,k=2.8+s.roll()*3.6;s.box(k*Math.sin(a),.05,k*Math.cos(a),.15+.5*s.roll(),.03,.12+.3*s.roll(),[olive,hueyPaint.soot,hueyPaint.bare][i%3],.3*s.roll(),a,.2)}
  // Torn earth where it slid in, and broken glass by the nose.
  for(let i=0;i<30;i++){const u=-1+i*.36,q=.5*Math.sin(i*.4);s.geo(hueyBall,u,.01,q,1.5,.07,.9+.6*s.roll(),i%2?0x9a7a46:0x8c6d3e);for(const e of [-1,1])s.geo(hueyBall,u+.3*s.roll(),.03,q+e*(.75+.2*s.roll()),.7,.2+.16*s.roll(),.34,i%3?0xb08f55:0x9f7f4b)}
  for(let i=0;i<24;i++)s.box(-3.6+1.9*s.roll(),.04,-1.2+3*s.roll(),.05+.12*s.roll(),.012,.05+.1*s.roll(),0xb9d2d3,s.roll(),i,.2);
  s.mesh(g);block(x+.2,z,5.4,3.6,2.1);block(x+4.7,z-2.7,3.4,2.4,1);
  ridge.wreckSmoke=V(x-1,z+.4,2.2);ridge.caches.push(fieldCache(x-5.4,z+3.2,'Crew survival kit'))
 }
 {
  // An abandoned line shack with its dry windpump and what is left of a corral.
  const x=-50,z=-9,s=sculpt(12),g=stand(x,z);
  cabin(x,z,6,4.6,0x9a8468,'',0x6b5340,1,'house');
  const post=(a,b,h,t=0)=>s.bar([a,0,b],[a+t,h,b+t*.4],.15,wood);
  for(const [a,b,c,d,down] of [[5,-3,8.4,-3.2],[8.4,-3.2,11.8,-3],[11.8,-3,12,.4,1],[12,.4,12,3.8],[5,-3,5,.3,1],[12,3.8,8.6,4]]){post(a,b,1.3,.06);post(c,d,1.25,-.05);for(const y of down?[.45]:[.5,1])s.bar([a,y,b],[c,down?.05:y+.03,d],.1,0x8f7050);if(!down)block(x+(a+c)/2,z+(b+d)/2,Math.max(.3,Math.abs(a-c)),Math.max(.3,Math.abs(b-d)),1.1)}
  s.box(8.6,.32,.6,2.2,.6,.9,0x8a7e6c);s.box(8.6,.6,.6,1.9,.05,.6,0x4d3f2e);block(x+8.6,z+.6,2.2,.9,.65);
  const px=-6.6,pz=2.4,top=6.6;for(const a of [-1,1])for(const b of [-1,1]){s.bar([px+a,0,pz+b],[px+a*.16,top,pz+b*.16],.13,wood);for(const y of [0,2.1])s.bar([px+a*(1-y*.13),y+.2,pz-b*(1-y*.13)],[px+a*(1-(y+2)*.13),y+2,pz+b*(1-(y+2)*.13)],.06,wood)}
  for(let i=0;i<12;i++)if(i%5!==3){const a=i*Math.PI/6;s.box(px+1.05*Math.sin(a),top+.2+1.05*Math.cos(a),pz+.4,.34,1.3,.05,i%2?0xa7a294:0x8f8a7c,0,.35,-a)}
  s.bar([px,top+.2,pz-1.6],[px,top+.2,pz+.45],.09,0x5a564c);s.box(px,top+.25,pz-1.9,.05,.8,1.1,0x9c4a30);block(x+px,z+pz,2.2,2.2,3);blocks.at(-1).open=true;
  s.mesh(g);ridge.caches.push(fieldCache(x+1.2,z+4.6,'Line shack stores'))
 }
 {
  // A forest lookout standing over the tree line.
  const x=26,z=17,s=sculpt(31),g=stand(x,z,.2),top=8.6;
  for(const a of [-1,1])for(const b of [-1,1]){s.bar([a*2,0,b*2],[a*1.35,top,b*1.35],.26,wood);s.box(a*2,.1,b*2,.7,.24,.7,0x9b9384)}
  for(const y of [0,2.9,5.7]){const k=y=>2-.075*y,p=k(y+.1),q=k(y+2.7);for(const f of [-1,1]){s.bar([-p,y+.1,f*p],[q,y+2.7,f*q],.1,wood);s.bar([p,y+.1,f*p],[-q,y+2.7,f*q],.1,wood);s.bar([f*p,y+.1,-p],[f*q,y+2.7,q],.1,wood);s.bar([-q,y+2.7,f*q],[q,y+2.7,f*q],.13,wood);s.bar([f*q,y+2.7,-q],[f*q,y+2.7,q],.13,wood)}}
  for(let i=0;i<9;i++)s.box(-2.1+i*.525,top+.1,0,.5,.12,4.7,i%2?0x93734f:0x84664a);
  // The cabin is open inside, with a doorway at the head of the ladder. Its
  // upper half is a mesh of its own, so it can fade while someone is in there.
  const lid=sculpt(32),half=(a,u,w)=>s.box(1.55*Math.sin(a)+u*Math.cos(a),top+.65,1.55*Math.cos(a)-u*Math.sin(a),w,1,.1,0x8f7a55,0,a);
  for(let i=0;i<4;i++){const a=i*Math.PI/2;if(i)half(a,0,3.2);else{half(a,-.7,1.8);half(a,1.3,.6)}}
  for(let i=0;i<4;i++){const a=i*Math.PI/2;for(const u of i?[-1.5,-.5,.5,1.5]:[-1.5,-.5,1.5])lid.box(1.6*Math.sin(a)+u*Math.cos(a),top+1.7,1.6*Math.cos(a)-u*Math.sin(a),.1,1.2,.1,0x6a4f36,0,a);
   const rail=(u,y,v,w)=>s.bar([2.25*Math.sin(a)+u*Math.cos(a),top+y,2.25*Math.cos(a)-u*Math.sin(a)],[2.25*Math.sin(a)+v*Math.cos(a),top+w,2.25*Math.cos(a)-v*Math.sin(a)],.08,wood);
   for(const u of i?[-2.2,0,2.2]:[-2.2,.05,.95,2.2])rail(u,.1,u,1.1);
   if(i)rail(-2.2,1.1,2.2,1.1);else{rail(-2.2,1.1,.05,1.1);rail(.95,1.1,2.2,1.1)}}
  lid.loft([[2.35,2.3],[.12,3.6]].map(([w,y])=>[[-w,-w],[w,-w],[w,w],[-w,w]].map(([a,b])=>new T.Vector3(a,top+y,b))),(i,j)=>j%2?0x5d6b4a:0x6d7b55);
  for(let i=0;i<16;i++)s.box(.5,.4+i*.52,2.5-i*.052,.62,.06,.1,wood);for(const u of [.2,.8])s.bar([u,.1,2.56],[u,top+.4,1.66],.08,wood);
  lid.bar([1.2,top+3,1.2],[1.2,top+5.4,1.2],.05,0x3a3f40);s.mesh(g);
  const cap=new T.Group();lid.mesh(cap);g.add(cap);cap.traverse(m=>{if(m.isMesh)m.material=m.material.clone()});
  g.updateMatrixWorld(true);const spot=(a,y,b)=>g.localToWorld(new T.Vector3(a,y,b));
  const lookout=addTower({name:'',base:0,gap:.52,guard:.6,yaw:.2+Math.PI,away:V(Math.sin(.2),Math.cos(.2)),
   way:[{p:spot(.5,0,3.02)},{p:spot(.5,top+.16,2.12),ladder:true},{p:spot(.5,top+.16,1.2)}],
   spots:[spot(-.75,top+.16,.75),spot(.8,top+.16,-.8),spot(-.8,top+.16,-.8),spot(.95,top+.16,.7)],
   boxes:[new T.Box3(V(x-2.4,z-2.4,top-.3),V(x+2.4,z+2.4,top+3.4)),new T.Box3(V(x-.5,z+1.6),V(x+1.9,z+3.4,top))]});
  ridge.lookoutCap=()=>{cap.traverse(m=>{if(m.isMesh)lookout.roof.push(m)})};ridge.lookoutCap();
  for(const a of [-1,1])for(const b of [-1,1])block(x+a*1.95+b*.38,z+b*1.95-a*.38,.72,.72,3);
  ridge.caches.push(fieldCache(x+.2,z,'Ranger locker'))
 }
 // Burnt trucks where the column was caught, strung along the forest road.
 for(const [x,z,t] of [[-4.8,33,1],[5.4,8,1]])fieldProp('wreck',x,z,t);
 // The four holdouts. Everyone made do with what the convoy left.
 for(const [i,g] of ridge.groups.entries()){
  const {x,z}=g.p,s=sculpt(40+i),r=stand(x,z),crate=(a,b,c=0x6a7048)=>{s.box(a,.26,b,.95,.5,.6,c,0,a);s.box(a,.53,b,1,.06,.64,shadeHex(c,.75),0,a)};
  const tarp=(a,b,w,c)=>{for(const q of [-1,1]){s.bar([a+q*w/2,0,b-1],[a+q*w/2,1.75,b-1],.09,wood);s.bar([a+q*w/2,0,b+1.2],[a+q*w/2,.5,b+1.2],.08,wood)}
   // The canvas sags between its poles, with seams, a hem, ropes and pegs.
   const n=8,m=6,rope=0xc2b184,at=(i,j)=>{const u=i/n,v=j/m,dip=Math.sin(u*Math.PI)*(.1+.12*Math.sin(v*Math.PI))+.1*Math.sin(v*Math.PI);return new T.Vector3(a+(u-.5)*(w+.4),1.8-1.33*v-dip,b-1.1+2.6*v)};
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){const p=[at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j)];s.quad(...p,shadeHex(c,(j===0||j===m-1?.8:1)*(i%4===0?.9:(i+j)%2?1:.95)));s.quad(...p.map(v=>v.clone().setY(v.y-.02)).reverse(),shadeHex(c,.6))}
   const xyz=v=>[v.x,v.y+.01,v.z];for(const i of [0,4,8])for(let j=0;j<m;j++)s.bar(xyz(at(i,j)),xyz(at(i,j+1)),.03,shadeHex(c,.65));for(const j of [0,m])for(let i=0;i<n;i++)s.bar(xyz(at(i,j)),xyz(at(i+1,j)),.035,shadeHex(c,.65));
   for(const q of [-1,1]){const e=a+q*w/2;for(const [y,z0,z1] of [[1.75,b-1,b-1.75],[.5,b+1.2,b+1.95]]){s.bar([e,y,z0],[e+q*.3,.03,z1],.022,rope);s.bar([e+q*.27,0,z1],[e+q*.33,.18,z1],.05,wood)}s.bar([e,1.5,b-1],[e,1.6,b-1],.12,rope)}
block(x+a,z+b,w,2.4,1.6)};
  const fire=(a,b)=>{for(let j=0;j<8;j++)stone(s,a+.5*Math.sin(j*.785),.1,b+.5*Math.cos(j*.785),.3,.24,.28,0x7d766a);for(let j=0;j<4;j++)s.bar([a+.35*Math.sin(j*1.6),.05,b+.35*Math.cos(j*1.6)],[a-.1*Math.sin(j*1.6),.3,b-.1*Math.cos(j*1.6)],.1,soot)};
  if(i===0){tarp(3.9,-1.4,2.8,0x7b8058);s.box(3.8,.35,-1.2,1.9,.07,.62,0xb7b08c);for(const q of [-.27,.27])s.bar([2.7,.36,-1.2+q],[4.9,.36,-1.2+q],.06,wood);s.box(3.1,.45,-1.2,.4,.12,.5,0xe5dfca);crate(-3.6,-1.2,0xd9d2bd);s.box(-3.6,.57,-1.2,.34,.02,.1,0xb8322a,0,-3.6);s.box(-3.6,.572,-1.2,.1,.02,.34,0xb8322a,0,-3.6);crate(-3.2,2.9);block(x-3.6,z-1.2,1,.8,.6);block(x-3.2,z+2.9,1,.8,.6)}
  else if(i===1){for(const [a,b,l,y] of [[3.6,-2,3.4,.28],[3.6,-1.65,3,.28],[3.6,-1.85,3.2,.72],[-1,-3.8,3.6,.28],[-1.2,-3.5,3,.28]]){s.bar([a-l/2,y,b],[a+l/2,y,b],.46,0x6f5138);for(const q of [-1,1])s.bar([a+q*l/2-.02,y,b],[a+q*l/2+.02,y,b],.4,0xc7a071)}block(x+3.6,z-1.84,3.4,.8,.9);block(x-1.1,z-3.65,3.6,.8,.55);for(const [a,b,k] of [[5,3.6,1.3],[-4.6,3.4,1]]){s.turned(a,b,[[.02,k*.9],[.16,k*.72],[.04,k*.4],[.03,.001]],0x4b3d2c,12);for(let j=0;j<9;j++)stone(s,a+k*Math.sin(j*.7),.08,b+k*Math.cos(j*.7),.3,.2,.26,0x5e4a35)}}
  else if(i===2){fire(2.9,2.5);tarp(-3.9,-.8,2.7,0x6c6a4e);s.box(3.6,.72,-1.5,1.5,.07,.8,wood);for(const a of [-.62,.62])for(const b of [-.3,.3])s.bar([3.6+a,0,-1.5+b],[3.6+a,.7,-1.5+b],.07,wood);s.box(3.4,.96,-1.55,.7,.42,.4,0x4c5640);s.box(3.4,.98,-1.34,.5,.24,.02,0x23292a);for(let j=0;j<3;j++)s.rod(3.24+j*.16,.98,-1.32,.07,.03,0xd6d0ba,Math.PI/2);s.bar([3.72,1.1,-1.7],[4.1,4.4,-1.8],.03,0x3a3f40);block(x+3.6,z-1.5,1.6,.9,.8);for(const [a,b] of [[4.3,2.9],[2.6,3.9]]){s.bar([a-.7,.22,b],[a+.7,.22,b+.3],.42,0x6f5138);block(x+a,z+b+.15,1.5,.6,.44)}}
  else{for(const [a,b,c] of [[4.4,-1,0x6b7048],[5,-.2,0x6b7048],[4.2,.1,0x9c4a30]]){s.turned(x*0+a,b,[[.02,.3],[.3,.3],[.32,.32],[.36,.3],[.62,.3],[.64,.32],[.68,.3],[.92,.3],[.93,.001]],c,12);block(x+a,z+b,.62,.62,.92)}crate(-4.4,-2.2);crate(-4.3,-1.2,0x7a5436);block(x-4.4,z-1.7,1.1,1.8,.6);for(let j=0;j<9;j++)s.box(-4.4+j*.31,.07,1.9+.05*Math.sin(j*3),.26,.09,.62,j%2?0x3b3a36:0x4b4841)}
  s.mesh(r)
 }
}
function pineTree(batch,x,z,h,roll,y=0){
 const v=Math.floor(roll()*3)%3,turn=roll()*6.28;roll();roll();
 batch(plantShape('pine',v),0xffffff,x,z,y,h*1.35,h*1.35,h*1.08,0,turn)
}
function giantTree(batch,x,z,h,roll,y=0){
 const v=Math.floor(roll()*3)%3,turn=roll()*6.28;
 batch(plantShape('giant',v),0xffffff,x,z,y,h,h,h,0,turn)
}
// Rock along each way up. Beds of broken slab stand out of the steep banks,
// boulders have come to rest on the gentle ones, and the floor is littered.
function dressPasses(batch,solid,own){
 const beds=[0x8f5239,0xa8653f,0xbd7f52,0x9b5a3b,0xc98f5e],pick=l=>l[Math.floor(rand()*l.length)];
 const put=(x,z,w,d,h,c,lift=0,tilt=.06,turn=rand()*3)=>batch(rock,c,x,z,heightAt(x,z)+lift,w,d,h,(rand()-.5)*tilt*2,turn,(rand()-.5)*tilt*2);
 const boulder=(x,z,k)=>{own(solid({x,z,w:k*1.15,d:k*1.05,h:k*.72},'stone'));put(x,z,k*1.4,k*1.25,k,pick(beds),k*.16,.3);own(null)};
 for(const r of ridge.ramps){
  const p=passes[r],at=t=>p.from+(p.to-p.from)*t,edge=(z,east,o)=>passX(r,z)+(east?1:-1)*(passWidth(r,z)+o);
  for(const east of [false,true]){
   const steep=p.bank[+east]<2,n=steep?13:9;
   for(let i=0;i<n;i++){
    const z=at(.1+.84*(i+rand()*.7)/n),bank=passBank(r,z,east);
    if(Math.abs(heightAt(edge(z,east,bank),z)-heightAt(edge(z,east,0),z))<.7)continue;
    if(steep){
     // Two to four beds, each set back from the one beneath.
     const w=1.5+rand()*1.7,x=edge(z,east,.75),turn=Math.PI/2+(rand()-.5)*.6,layers=2+Math.floor(rand()*2.6),base=heightAt(edge(z,east,.2),z);
     own(solid({x:edge(z,east,1.05),z,w:1.1,d:w*.8,h:1.5},'stone'));
     for(let k=0;k<layers;k++){const xx=edge(z,east,.72+k*.42);batch(rock,beds[(k+i)%5],xx,z+(rand()-.5)*.5,base+.16+k*.5,w*(1.1-.1*k),1.5-.12*k,.62,(rand()-.5)*.08,turn,(rand()-.5)*.1)}
     own(null)
    }else for(let k=0;k<3;k++){const o=.7+rand()*bank*.85,s=.45+rand()*1.15;boulder(edge(z,east,o),z+(rand()-.5)*1.6,s)}
   }
  }
  // Lips of rock across the floor wherever it steps up.
  for(let k=1;k<=p.steps;k++){
   const z=at((k-.24)/p.steps),w=passWidth(r,z),n=Math.ceil(w*1.5);
   for(let i=0;i<n;i++){const o=(i+.5)/n*2-1,x=passX(r,z)+o*w,s=.7+rand()*.6;if(!r&&Math.abs(o*w-p.track(passT(r,z)))<p.tread+.5)continue;batch(rock,pick(beds),x,z+(rand()-.5)*.5,heightAt(x,z)-.12,s*1.5,s,.42,(rand()-.5)*.12,rand()*.7-.35,(rand()-.5)*.12)}
  }
  for(let i=0;i<70;i++){const z=at(-.12+1.2*rand()),o=(rand()*2-1),x=passX(r,z)+Math.sign(o)*Math.abs(o)**.6*(passWidth(r,z)+.7),s=.08+rand()**2*.34;if(Math.abs(x-passX(r,z)-p.track(passT(r,z)))>p.tread*.8||s<.13)put(x,z,s*1.3,s,s*.8,pick(beds),0,.4)}
  for(let i=0;i<9;i++){const east=rand()<.5,z=at(rand()),x=edge(z,east,.2+rand()*2);if(insideMap(x,z)||rand()<.5){const h=.35+rand()*.5;batch(plantShape('scrub',i%2),0xffffff,x,z,heightAt(x,z)-.02,h,h,h,0,rand()*6)}}
 }
 // Fallen blocks narrow the wash without closing it to a tank.
 for(const [t,o,k] of [[.2,4.2,1.5],[.27,3.4,.8],[.46,-3.1,1.2],[.72,3.3,1.3],[.78,3.9,.7],[-.06,-5.6,1.4],[-.1,5.4,.9]]){const p=passes[0],z=p.from+(p.to-p.from)*t;boulder(passX(0,z)+o,z,k)}
}
function buildRidge(){
 ground.visible=false;
 focus.set(0,0,91);angle=goalAngle=0;zoom=19;camera();
 sun.position.set(-72,120,48);Object.assign(sun.shadow.camera,{left:-136,right:136,top:136,bottom:-136,far:300});sun.shadow.camera.updateProjectionMatrix();
 // Diamond base and raised northern triangle.
 const vertices=[],colors3=[];
 function tri(a,b,c,color){
  // Around the passes every corner carries its own tone, so colors melt together.
  const k=.92+rand()*.16,near=[a,b,c].every(p=>p[2]<ridge.foot+5&&p[2]>ridge.crest-9),shade=near?null:new T.Color(color).convertSRGBToLinear().multiplyScalar(k);
  for(const p of [a,b,c]){vertices.push(...p);colors3.push(...(near?slopeTone(p[0],p[2],p[1],color).multiplyScalar(.5+.5*k):shade).toArray())}
 }
 const paint=c=>new T.Color(c).convertSRGBToLinear(),strata=[0x8c4c36,0x9f5c3d,0xb4734a,0x7f4532,0xa8643f].map(paint),gravel=paint(0xb18a58),grit=paint(0x9c7448),dust=paint(0xdcb67c),road=paint(0xc69558);
 function slopeTone(x,z,y,base){
  const c=paint(base),r=nearestPass(x),p=passes[r],t=passT(r,z),o=x-passX(r,z),gap=Math.abs(o)-passWidth(r,z),n=terrainNoise(x,z,2.3,5),m=terrainNoise(x,z,.9,8);
  const reach=1-smooth(Math.max(0,z-p.from-1,p.to-z-1)/6),floor=(1-smooth((gap+.5*n)/1.3))*reach;
  c.lerp(m>.55?grit:gravel,floor*(.55+.4*n));
  c.lerp(dust,(1-smooth((Math.abs(o-p.track(t))-p.tread*(.75+.5*n))/.75))*(1-smooth(Math.max(0,z-p.from-2,p.to-z-2)/8))*.85);
  // The dirt road fades in down the foot of the centre pass instead of starting at a line.
  if(!r)c.lerp(road,(1-smooth((Math.abs(x-1.8*Math.sin(z*.19))-2.9+.8*n)/1.3))*smooth((z-ridge.foot+7)/7));
  // Steep faces show the beds of rock, tilted a little across the cliff.
  const e=.3,steep=Math.hypot(heightAt(x+e,z)-heightAt(x-e,z),heightAt(x,z+e)-heightAt(x,z-e))/(2*e);
  const bed=(y*1.9+x*.045+.5*n+20)%strata.length;
  return c.lerp(strata[Math.floor(bed)],smooth((steep-.62)/.7)*.95)
 }
 const widthAt=z=>ridge.width*(1-Math.abs(z)/ridge.depth);
 // Adjacent strips share their boundary samples, including the cliff lip.
 const row=z=>{
  const w=widthAt(z),n=Math.max(1,Math.ceil(2*w/(z>=ridge.crest-1&&z<=ridge.foot+1?.53:1.65)));
  return Array.from({length:n+1},(_,i)=>{const x=w*(2*i/n-1);return [x,heightAt(x,z),z]})
 };
 let last=row(-ridge.depth);
 for(let z=-ridge.depth;z<ridge.depth;){
  z+=z>=ridge.crest-1&&z<ridge.foot+1?.5:1;
  const next=row(z);
  let i=0,j=0;
  while(i<last.length-1||j<next.length-1){
   const a=last[i],b=next[j],c=(i+1)/(last.length-1)<=(j+1)/(next.length-1)?last[++i]:next[++j];
   const x=(a[0]+b[0]+c[0])/3,zz=(a[2]+b[2]+c[2])/3;
   // Ragged edges between grass, scrub and dry flats.
    const drift=zz+15*(terrainNoise(x,zz,17,2)-.5)+7*(terrainNoise(x,zz,5,1)-.5);
    let col=zz<ridge.crest?0xa89862:drift>32?0x819447:drift>25?0x98a050:drift>8?0xb0ac59:drift>2?0xb8aa60:0xbfa967;
   if(zz<ridge.foot&&zz>ridge.crest){
    col=zz<edgeZ(x)?0xa89862:0xbfa967
   }else if(Math.abs(x-1.8*Math.sin(zz*.19))<(Math.abs(zz+44)<16?3.85:2.8))col=0xc69558;
      else if(zz>ridge.foot&&zz<6&&Math.abs(x)>10){
    const wash=zz+17+5*Math.sin(.134*x)+2*Math.cos(.26*x);
    if(Math.abs(wash)<1.5+.7*Math.sin(x))col=0xcba86a;
    else if(Math.sin(x*.27+zz*.42)+Math.cos(x*.4-zz*.18)>1.38)col=0xb9a25e
   }
   tri(a,b,c,col)
  }
  last=next
 }
 let owner=null;
 const groups=new Map();
 function batch(geo,c,x,z,y,w,d,h,rx=0,ry=0,rz=0){
  if(!groups.has(geo))groups.set(geo,[]);
  const o=new T.Object3D();o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.updateMatrix();groups.get(geo).push([o.matrix,new T.Color(c).convertSRGBToLinear(),owner])
 }
 for(let i=0;i<860;i++){
  const x=rand()*160-80,z=edgeZ(x)+rand()*5.5-2.5;
  if(Math.abs(x)>widthAt(z)||ridge.alcoves.some(a=>Math.abs(a-x)<2.25)||ridge.ramps.some(r=>Math.abs(x-passX(r,z))<passWidth(r,z)+1.6))continue;
  const size=.55+rand()*1.9;
  owner=destructible({x,z,w:size,d:size,h:size*.7},"stone");
  batch(rock,[0x8b5940,0x996342,0xb47f55,0xce9961][i%4],x,z,heightAt(x,z)-size*.14,size*1.45,size,size*1.3,rand()*.38,rand()*3,rand()*.42)
 }
 // The rest of the map keeps its layout: the trails draw from their own rolls.
 {const saved=886519935;seed=saved;dressPasses(batch,destructible,o=>owner=o);seed=saved;for(let i=0;i<2800;i++)rand()}
 // Dry flats and plateau have their own small clusters away from the passes.
 for(const [ox,oz] of [[-4,-2],[13,-14],[-18,-18],[4,-28],[-9,-65],[9,-75],[-10,-87],[6,-93],[-60,-8],[55,-15],[-95,-6],[91,-16],[-34,-25],[68,-24],[-78,-19],[19,-9]]){
  for(const [dx,dz,sz] of [[-2,0,1.2],[1.8,1,1.05],[3.4,.5,.67],[-.6,-1,.48]]){
   const x=ox+dx,z=oz+dz;
   if(!insideMap(x,z,.8))continue;
   owner=destructible({x,z,w:sz*1.32,d:sz,h:sz*.68},"stone");
   batch(rock,0xad7648,x,z,heightAt(x,z)+sz*.16,sz*1.32,sz,sz,.25,x,.12)
  }
 }
 owner=null;
 ridgeBorder(batch,vertices,colors3);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors3,3));
 geo.computeVertexNormals();
 const floor=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1}));floor.userData.terrain=true;floor.receiveShadow=true;scene.add(floor);
 // Randomized squad positions drawn from clearings, with a corridor through the trees.
 ridge.seed=Number(options.get('seed'))||Math.floor(Math.random()*2147483645)+1;
 let state=Math.abs(Math.trunc(ridge.seed))%2147483647||1;
 const roll=()=>((state=state*16807%2147483647)/2147483647);
 const locations=[[64,30],[-73+roll()*17,22+roll()*14]];
 for(let i=0;i<2;i++){
  let x,z;
  do{
   x=roll()*92-46;z=24+roll()*54
  }while(!insideMap(x,z,5)||Math.abs(x)<9||Math.hypot(x,z-91)<25||Math.hypot(x-26,z-17)<13||locations.some(([a,b])=>Math.hypot(x-a,z-b)<36));
  locations.push([x,z])
 }
 for(let i=3;i>0;i--){const j=Math.floor(roll()*(i+1));[locations[i],locations[j]]=[locations[j],locations[i]]}
 ridge.groups=locations.map(([x,z],i)=>({p:V(x,z),armor:i===3,members:[],found:false}));
 landmarks();
 // Leave a winding firebreak from the armor clearing to the plains.
 // Keep clearance for the hull, trunk and the route grid's rounded waypoints.
 const armorStart=ridge.groups.find(g=>g.armor).p;
 function firebreak(x,z){
  const length=armorStart.z-3;
  if(z>armorStart.z)return false;
  const k=clamp((armorStart.z-z)/length,0,1);
  const center=armorStart.x+Math.sin(k*Math.PI*2)*length*.052;
  return Math.abs(x-center)<3.2+.35*Math.cos(z*.62)
 }
 const trailStart=ridge.groups.find(g=>g.p.x< -50).p;
 // Open old forest: a few very large trees with room around them, then younger pines
 // between. Trunks stay closer together beside the road, where the squad needs cover.
 let grown=20461;const grow=()=>((grown=grown*16807%2147483647)/2147483647),woods=[];
 const plant=(giant,tries,most)=>{
  for(let i=0,n=0;i<tries&&n<most;i++){
   const x=grow()*194-97,z=grow()*107+3,road=Math.abs(x)<13;
   if(grow()>smooth(clamp((z-3)/40,0,1))||D({x,z},V(-86,21))<8||x<trailStart.x&&Math.abs(z-20-(x+86)*(trailStart.z-20)/(trailStart.x+86))<3.2)continue;
   const room=giant?1:0;
   if(!insideMap(x,z,1+room)||Math.abs(x)<4.8+room||firebreak(x+room,z)||firebreak(x-room,z)||D({x,z},V(0,91))<10.8+room||ridge.groups.some(g=>D(g.p,{x,z})<6.1+room)||blocks.some(b=>D({x,z},b)<2.25+room)||houses.some(H=>inFootprint(H,{x,z},.4+room)))continue;
   // Keep the big crowns from hanging in front of a squad.
   if(giant&&ridge.groups.some(g=>Math.abs(g.p.x-x)<5&&z>g.p.z&&z-g.p.z<17))continue;
   if(woods.some(t=>D(t,{x,z})<(giant?t.giant?9.5:4:t.giant?4.2:road?3:4.3)))continue;
   const h=giant?13+7*grow():grow()<.2?7+2*grow():4.4+2.4*grow(),w=giant?1.24:.86;
   owner=destructible({x,z,w,d:w,h:h*.65,tree:true},"tree");blocks.push(owner);woods.push({x,z,giant});n++;
   (giant?giantTree:pineTree)(batch,x,z,h,grow)
  }
 };
 plant(true,1200,54);plant(false,3700,210);
 // The far east corner grows thick around one old tree, on dice of its own so the rest of
 // the forest stays put. The small glade keeps crowns from hanging in front of that trunk.
 {
  const {x:tx,z:tz}=thicket;let state=7331;const sprout=()=>((state=state*16807%2147483647)/2147483647);
  const tree=(x,z,h,giant)=>{const w=giant?1.24:.86;owner=destructible({x,z,w,d:w,h:h*.65,tree:true},"tree");blocks.push(owner);woods.push({x,z,giant});(giant?giantTree:pineTree)(batch,x,z,h,sprout);return owner};
  thicket.tree=tree(tx,tz,15,true);
  for(let i=0;i<900;i++){
   const x=tx-3+17*(sprout()*2-1),z=tz+1+12*(sprout()*2-1),low=i%3===0,p={x,z};
   if(!insideMap(x,z,1)||D(p,thicket)<(low?2.6:6.4)||blocks.some(b=>D(p,b)<(low?.9:2)))continue;
   if(low){owner=null;const h=.5+.7*sprout();batch(plantShape(i%2?'bush':'scrub',i%3),0xffffff,x,z,0,h,h,h,0,sprout()*6);continue}
   if(!woods.some(t=>D(t,p)<(t.giant?3.4:2.5)))tree(x,z,4.6+3.4*sprout())
  }
 }
 owner=null;
 for(let i=0;i<112;i++){
  const x=105*Math.sin(i*23.83),z=-14+18*Math.sin(i*6.93);
  if(!insideMap(x,z,1)||Math.abs(x)<4||Math.abs(x-8)<2&&z<-17)continue;
  for(let j=0;j<7;j++){
   const a=2.4*j+i,r=.07*j;
   batch(leaf,j%2?0x8a914b:0xb6a860,x+r*Math.sin(a),z+r*Math.cos(a),.15,.16,.15,.31+.19*Math.sin(a),.42,a,.22)
  }
  batch(rock,0xb36e46,x+.35,z+.34,.07,.49,.36,.29,.2,i)
 }
 for(let i=0;i<23660;i++){
  const z=(rand()*2-1)*(ridge.depth-1),x=(rand()*2-1)*widthAt(z);
  if(!insideMap(x,z,0)||Math.abs(x)<3||z< -94||z<ridge.foot&&z>=ridge.crest)continue;
  const h=rand()*.42+.07;
  batch(leaf,z>30?0xcbc867:0xe7bd64,x,z,heightAt(x,z)+h*.43,.13,.16,h,rand()-.5,rand())
 }
 // Low fighting positions along the plateau lip. Leave the passes open.
 for(const [x,z,w] of [[-19,-58.6,5],[24,-57,5],[1,-60,5],[-14,-71,4],[9,-74,4],[-36,-60.4,4],[40,-60,4],[27,-69,4],[-3,-83,5]])roadside(x,z,w,.65);
 cargoTruck();
 owner=null;
 ridge.pad=groundV(0,-100);
 landingZone();
 for(const [geo,rows] of groups){
  // Plants carry their own paint; everything else is tinted row by row.
  if(geo.attributes.color)for(const row of rows)row[1]=null;
  layPlots(geo,geo.attributes.color?plantPaint():new T.MeshStandardMaterial(),rows,42)
 }
}

// Super Secret Easter Egg. Something in the thick trees leans out and watches whoever
// comes near. Nothing points to it. Once a soldier has it in view and the player has it
// on screen for a while, it runs over the rim and is gone. It never blinks in or out: it leans
// back behind its tree when nobody sees it, and once found it stays in view for the whole run.
const thicket={x:101,z:13};
function secretBigfoot(){
 const model=sasquatchModel(thicket.x,thicket.z),{root}=model,tree=thicket.tree;
 fogObject(root);root.visible=false;
 const s={root,found:false},post=V(0,0),eye=V(0,0);let side=1,lean=0,stare=0,watched=0,seenAt=-9,fled,way,gait=0;
 // The far side of the trunk from the player's own view, leaning out toward the visitor.
 const hide=u=>{
  const d=cam.position.clone().sub(focus).setY(0).normalize(),across=V(d.z,-d.x);
  side=across.x*(u.p.x-tree.x)+across.z*(u.p.z-tree.z)<0?-1:1;
  post.set(tree.x-d.x*1.15,0,tree.z-d.z*1.15);eye.copy(post).addScaledVector(across,side*1.1);
  root.position.copy(post);root.rotation.y=Math.atan2(d.x,d.z)
 };
 const onScreen=()=>{const [x,y]=at(root.position,1.5);return x>0&&x<width&&y>0&&y<height};
 s.tick=(dt,allies)=>{
  if(s.gone)return;
  const near=allies.reduce((a,b)=>!a||D(b.p,tree)<D(a.p,tree)?b:a,null);if(!near)return;
  if(fled===undefined){
   if(lean<.02)hide(near);
   const close=D(near.p,tree);if(partSeen(allies,eye,.4))seenAt=clock;const seen=clock-seenAt<.6;
   stare=clamp(wrap(Math.atan2(near.p.x-root.position.x,near.p.z-root.position.z)-root.rotation.y),-1.1,1.1);
   lean=clamp(lean+(close<24&&(clearFog||seen)?dt*.8:-dt),0,1);root.visible=lean>0;
   watched=lean>.3&&seen&&onScreen()?watched+dt:0;
   if(watched>(close<4?.5:close<10?2.5:6)||tree.destroyed){
    fled=clock;s.found=watched>0;
    // Through the trees to the edge, then over the rim beyond it.
    const out=[1.03,1.17,1.3].map(k=>V(118*k,8*k));way=[...ridgeRoute(root.position,V(115,8),.5),...out]
   }
  }else{
   if(!s.found&&partSeen(allies,root.position,.4)){seenAt=clock;s.found=onScreen()}
   root.visible=clearFog||s.found||clock-seenAt<.6;
   lean=Math.max(0,lean-dt*4);
   while(way.length&&D(root.position,way[0])<.25)way.shift();
   if(!way.length){s.gone=true;root.visible=false;return}
   const speed=6*smooth((clock-fled)/.6),d=way[0].clone().sub(root.position).setY(0),step=Math.min(d.length(),speed*dt);
   root.position.addScaledVector(d.normalize(),step);root.position.y=rimHeight(root.position.x,root.position.z);
   root.rotation.y+=wrap(Math.atan2(d.x,d.z)-root.rotation.y)*Math.min(1,dt*9);gait+=step/model.stride(speed)
  }
  if(!root.visible)return;
  const speed=fled===undefined?0:6*smooth((clock-fled)/.6),peek=model.lean(1,side);
  // A little farther out than the plain lean, so the face clears this trunk. The eyes stay on the visitor.
  peek.sx+=side*.15;peek.head[1]+=stare;
  model.apply(model.mix(fled===undefined?model.idle(clock):model.run(gait,speed),peek,smooth(lean)))
 };
 return s
}

// Role attachments share the rifleman's hands, shoulders and animation rig.
function kit(u,role){
 u.role=role;u.frags=fragLimit(u);u.ammo=capacity(u);
 if(inFederation(u,role)){federationKit(u);return u}
 if(role!=='rifle'&&faceCuts[role])(u.body?fitRole:fitSleeves)(u,role);
 if(role==='scout')replacePack(u,'Trail pack');
 if(role==='commander')replacePack(u,'Dispatch case');
 if(role==='radio')replacePack(u,'Field radio');
 if(role==='gunner'&&!kids)replacePack(u,'Ammunition frame');
 if(role==='bazooka'&&!kids)u.bones.chest.add(equipment('Rocket carrier'));
 if(role==='butler')butlerKit(u);
 if(role==='bazooka'){bombSuit(u);if(!kids)bazookaKit(u)}
 if(role==='scout'||role==='engineer')specialistKit(u);
 if(role==='engineer')giveWrench(u);
 if(role==='commander'){commanderKit(u);if(!kids)equipWeapon(u,'M249')}
 // The hands come off the soldier's body, so the pistol goes in first.
 if(role==='pilot'){
  if(!kids){
   equipWeapon(u,'M1911');pistolHolster(u);
   // Bring the hands to the color of his own face.
   const skin=kit.pilotHands||=u.skin.clone();skin.color.setRGB(.84,.92,1.12);u.model.traverse(m=>{if(m.material===u.skin)m.material=skin});u.skin=skin
  }
  castBody(u,'pilot','Mech pilot',!kids)
 }
 if(role==='medic'){
  replacePack(u,'Field pack');
  const pack=u.bones.chest.getObjectByName('Field pack');
  pack.scale.setScalar(.8);pack.position.set(0,.025,-.031);
  u.bones.chest.add(equipment('Aid satchel'));
  if(!kids){equipWeapon(u,'M1911');pistolHolster(u)}
 }
 if(role==='gunner'){
  u.model.scale.set(1.18,1.05,1.13);
  if(!kids)equipWeapon(u,'M249');
  if(!kids)u.bones.chest.add(equipment('Bandolier'));
  u.watch=true;u.post=true;

 }
 return u
}
function ridgeDeploy(template,clips){
 function soldier(x,z,enemy=false,role='rifle',lost=false){
  const u=kit(spawn(template,clips,x,z,enemy,lost,false,role),role);u.p.y=heightAt(x,z);u.selected=false;
  u.max=u.hp=infantryHP(role);
  return u
 }
 const hero=ridge.hero=soldier(0,94,false,'commander');hero.selected=true;
 const convoy=[soldier(-2,92),soldier(2,94),soldier(3,92),behemoth(.5,89,false)];
 const attackers=[[-5,53],[-3,52],[4,51],[5,54],[6,57]].map(([x,z])=>soldier(x,z+35,true));
 ridge.story=[hero,...convoy,...attackers];
 for(const u of ridge.story)u.actor=true;
 // The convoy is already under fire when the camera arrives.
 for(const u of convoy.slice(0,3))u.hp=36;
 for(const u of attackers)u.hp=78;
 convoy[3].turret.rotation.y=-.52;wreck(convoy[3],true);
 ridge.convoy=convoy;ridge.attackers=attackers;
 for(const [i,g] of ridge.groups.entries()){
  const {x,z}=g.p;
  for(let j=0;j<4;j++)g.members.push(soldier(x+(j%2-.5)*1.7,z+Math.floor(j/2)*1.6,false,j===3?'medic':'rifle',true));
  if(g.armor)g.members.push(behemoth(x,z-2.9,false));
  if(i===0){
   const [patient,medic]=g.members.slice(2);
   patient.hp=38;patient.triage=medic.triage=true;
   medic.p.x=patient.p.x+.81;medic.root.rotation.y=-Math.PI/2-.38;
   medic.aid={patient,elapsed:0,yaw:medic.root.rotation.y}
  }else if(i===1){
   const fallen=soldier(x-2.8,z+.4,true);damage(fallen,110);fall(fallen,3)
  }
  for(const u of g.members){u.lost=true;u.squad=i+1}
 }
 const mg=ridge.sentry=soldier(0,-33,false,'gunner',true);mg.hp=mg.max/2;
 mg.root.rotation.y=Math.PI-.59;emplace(mg,Math.PI,true);
 for(const [x,z,enemy] of [[-2,-24,true],[2,-22,false],[3,-25,true],[-3,-21,false],[-1,-20,true],[4,-20,true]]){
  const u=soldier(x,z-10,enemy);u.root.rotation.y=rand()*6;
  damage(u,110);fall(u,3);u.root.visible=true
 }
 // One strong post covers each way up. The gunner's side has the most guns.
 for(const [x,z] of [[-37,-62],[-30,-65],[-22,-61.4],[-16,-62],[-5,-61.6],[6,-62],[13,-66],[21,-60.6],[28,-60.4],[42,-63],[-26,-74],[-12,-75],[4,-71],[11,-78],[24,-73],[-4,-85.6]]){
  if(layout){layout.defaults.push({type:'rifle',x,z,turn:0,enemy:true});continue}
  const u=soldier(x,z,true);u.defender=true;u.root.visible=false
 }
 for(const [x,z] of [[-33,-66],[-9,-64.4],[17,-65],[33,-63]]){
  if(layout){layout.defaults.push({type:'gunner',x,z,turn:0,enemy:true,bags:true});continue}
  const u=soldier(x,z,true,'gunner');u.defender=true;u.root.visible=false;emplace(u,0,true)
 }
 for(const [x,z] of [[-18,-82],[13,-87]]){
  if(layout){layout.defaults.push({type:'tank',x,z,turn:0,enemy:true,guard:true});continue}
  const u=behemoth(x,z,true);u.defender=true;u.root.visible=false
 }
 if(onHard())for(const [x,z] of [[-63.2,-58.4],[-58.8,-58],[-62.6,-29],[-59,-28.4]]){
  const u=soldier(x,z,true);u.defender=u.watch=u.post=true;u.root.visible=false
 }
 // Pick a clear patch at the western treeline without reseeding the forest.
 for(let x=-86;x<=-60&&!ridge.hideout;x++)for(let z=20;z<=25;z++){
  if(insideMap(x,z,2)&&!hit(x,z,2.4)&&clear(V(x,z),V(x,18),.35)){
   ridge.hideout=groundV(x,z);ridge.glint=glint(x,ridge.hideout.y+1.1,z,3);
   const west=ridge.groups.reduce((a,b)=>a.p.x<b.p.x?a:b);
   const trail=new T.Group();scene.add(trail);
   // It starts well before the western squad and thins out to one every few steps.
   for(let k=0;k<9;k++){
    const p=west.p.clone().lerp(ridge.hideout,-.3+1.22*k/8);
    p.z+=1.2*Math.sin(k*2.3);
    for(let n=1;n<12&&hit(p.x,p.z,.38);n++){p.x+=.5*Math.sin(n*2.4);p.z+=.5*Math.cos(n*2.4)}
    if(hit(p.x,p.z,.38)||!insideMap(p.x,p.z,1))continue;
    prop(p.x,p.z,.14,.31,.29,.29,0xff7608,rock,trail);
    prop(p.x+.07,p.z,.29,.17,.09,.05,0x617535,rock,trail);
    if(k===1||k===6){
     const crate=new T.Group();trail.add(crate);crate.position.copy(p);crate.rotation.set(.1,k,.43);
     prop(0,0,.17,1,.7,.09,0x764020,box,crate);
     for(const side of [-1,1]){
      prop(.46*side,0,.37,.08,.7,.42,0xba7d41,box,crate);
      prop(0,.33*side,.38,1,.06,.31,0xd19751,box,crate);
      prop(.23*side,0,.5,.41,.41,.4,0xff7906,rock,crate)
     }
    }
    for(let j=0;j<2;j++){
     const peel=prop(p.x+.19*Math.cos(j*1.6+k),p.z+.17*Math.sin(j*1.6+k),.055,.22,.11,.08,0xff8114,rock,trail);
     peel.rotation.set(.32,j*1.6+k,.32)
    }
   }
   batchParts(trail);fogObject(trail);break
  }
 }
 if(!layout)ridge.bigfoot=secretBigfoot();
 // Mr. Bell, the three from the trees and the five in the Machine Gunner's scene.
 if(!layout){if(ridge.hideout)setAside('butler');for(let i=0;i<8;i++)setAside('rifle',true)}
}

function butlerPose(u,t,remember){
 if(u.punch&&clock-u.punch.start>.54)u.punch=null;
 if(!u.punch&&t&&!t.tank&&u.cd<=0&&!u.moving&&Math.abs(wrap(Math.atan2(t.p.x-u.p.x,t.p.z-u.p.z)-u.root.rotation.y-.59))<.4){
  u.punch={target:t,start:clock};u.cd=.94
 }
 const target=u.punch?.target;
 const age=u.punch?clock-u.punch.start:0;
 const swing=smooth(age/.19)*(1-smooth((age-.19)/.35));
 const guard=t||u.punch;
 const rest=!guard&&!u.moving&&!u.kneel;
 // On the run he squares up and his arms swing against his legs.
 const run=u.moving&&!guard,turn=run?0:.59,forward=V(Math.sin(turn),Math.cos(turn)).applyQuaternion(u.root.quaternion);
 const side=V(forward.z,-forward.x);
 swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(side,swing*.32));
 for(const s of [-1,1]){
  const hit=s===-1?swing:0,walk=run?-.21*Math.cos(u.step*2*Math.PI)*s:0;
  const goal=u.p.clone().addScaledVector(side,s*(rest?.055:guard?.19:.25)*(1-hit)).addScaledVector(forward,rest?-.24:guard?.31+.53*hit:.09+walk);
  goal.y+=(rest?1.04+s*.035:guard?1.37-.11*hit:1.04+.35*Math.max(0,walk))+u.model.position.y;
  reachLeft(u,remember,goal,1,V(.64*s,rest?-.36:0,-1),s===-1?'R':'L')
 }
 if(target&&age>=.19&&!u.punch.hit){
  u.punch.hit=true;
  if(alive(target)&&D(u.p,target.p)<unitRange(u)&&clear(u.p,target.p,.01)&&clearArmor(u,target)){
   damage(target,35,u.p);report('punch',target.p)
  }
 }
}
function tankPose(u,t,dt,travel=0){
 driveTank(u,dt,travel);
 // Store traverse in world space. A hull turn under a tracked target
 // should not drag the sight off it.
 const yaw=u.root.rotation.y;
 if(u.bearing===undefined)u.bearing=yaw;
 const aim=t?Math.atan2(t.p.x-u.p.x,t.p.z-u.p.z):clock<u.holdBearingUntil?u.bearing:yaw;
 const swing=dt*(u.byHand?u.mech?7:Math.max(2.4,2*(u.kind?.swing||1.3)):u.kind?.swing||1.3),arc=u.kind?.arc;
 u.bearing+=clamp(wrap(aim-u.bearing),-swing,swing);
 // Some tanks on the Tank Test map can only swing part of the way. The hull turns for the rest.
 u.hullAim=null;
 if(arc){u.bearing=yaw+clamp(wrap(u.bearing-yaw),-arc,arc);if(t&&Math.abs(wrap(aim-yaw))>arc*.9)u.hullAim=aim}
 u.turret.rotation.y=wrap(u.bearing-yaw);
 const readyPitch=aimBarrels(u,u.kind?.over?null:t,dt);
 for(const tip of u.guns){
  tip.parent.position.z=Math.min(-.09,tip.parent.position.z+dt*1.35);
  if(!kids&&u.root.visible&&clock<tip.userData.ventUntil&&clock>=tip.userData.ventAt){
   const v=tip.getWorldDirection(new T.Vector3()).multiplyScalar(.24);v.y+=.34;
   wisp(tip.getWorldPosition(new T.Vector3()),v,0,.52,1.09,.64*(tip.userData.ventUntil-clock));
   tip.userData.ventAt=clock+.105
  }
 }
 // Give the squad time to spot a defending tank before its first salvo.
 if(ambush&&u.enemy&&u.defender){
  u.seenFor=u.root.visible?(u.seenFor||0)+dt:0;
  if(u.seenFor<1.25)return
 }
 if(!t||!readyPitch||Math.abs(wrap(aim-u.bearing))>(u.byHand?.12:.045)+(u.kind?.swivel||0)||u.cd>0)return;
 if(u.kind&&(u.kind.shoot||conceptTanks.shoot)(u,t))return;
 const volley={target:t,hits:new Map(),power:u.kind?.hit,reach:u.kind?.reach,armor:u.kind?.armor||(!u.kind&&u.guns.length<2?160:80)};
 const axis=u.guns[0].getWorldDirection(new T.Vector3());
 for(const tip of u.guns){
  const start=tip.getWorldPosition(V(0,0)),end=t.p.clone().addScaledVector(Y,t.aimHeight??(t.tank?tk(.92):1+(t.model?.position.y||0)));
  if(!t.tank&&!t.ground){end.x+=rand()*1.44-.72;end.z+=rand()*1.44-.72}
  const time=Math.max(.0275,start.distanceTo(end)/weapons.shell);
  const m=shellModel();scene.add(m);m.position.copy(start);m.lookAt(end);
  if(kids)m.scale.set(.34,.34,.42);
  shots.push({u,m,bomb:true,shell:true,volley,origin:start,ttl:time,arc:{time,position:k=>{
   const p=start.clone().lerp(end,k);p.y+=.045*k*(1-k);return p
  }}});
  if(!kids){muzzleFlash(u,tip);cannonBlast(start,axis,u.station,u.kind?.flash)}
  else{
  const plume=new T.Group();scene.add(plume);plume.position.copy(start);plume.lookAt(start.clone().add(axis));
  for(let i=0;i<8;i++){
   const core=i===0,angle=i*Math.PI*2/7;
   const flame=prop(core?0:.22*Math.sin(angle),core?.61:.46,core?0:.22*Math.cos(angle),
    core?.49:.22,core?1.74:.92+i*.073,core?.49:.22,0xffcb4c,ball,plume);
   flame.material=waterMat;
   flame.castShadow=false;
   if(!core)flame.rotation.set(-.54*Math.cos(angle),.54*Math.sin(angle),0)
  }
  effects.push({m:plume,flash:true,ttl:.145});
  }
  barrelSmoke(start,axis);
  tip.userData.ventUntil=clock+1.55;tip.userData.ventAt=clock+.13;
  sparks(start,6,0xffb239);
  tip.parent.position.z=-.44
 }
 if(kids)illuminate(worldPos(u.guns[0]),0x47dfff,5,5.4,.11);
 u.spring-=1.44*Math.cos(u.turret.rotation.y);
 u.rollKick-=1.44*Math.sin(u.turret.rotation.y);
 if(u.forced===t)u.forced=null;
 if(u.station===drills[9])u.focus=null;
 u.holdBearingUntil=clock+3;
 u.cd=u.kind?.wait||weapons.tankDelay[+!!u.enemy];
 hearNoise(u.p,23.5,u);report('tank',u.p,'',u.kind?.loud||1)
}
// Sandbags are traversable low cover. They have their own local axes so
// a diagonal emplacement is not approximated by a wide impassable box.
function bagDistance(b,p){
 const dx=p.x-b.x,dz=p.z-b.z;
 return Math.max(Math.abs(dx*b.side.x+dz*b.side.z)-b.w/2,Math.abs(dx*b.front.x+dz*b.front.z)-.29)
}
function bagsAt(p,margin=0){return ridge.works.find(b=>!b.destroyed&&bagDistance(b,p)<=margin)}
// A pinched sack with a raised stitched welt around the equator.
const sackShapes=[],sackCloth=[];
function sandSack(style){
 if(!sackCloth.length){
  const c=document.createElement('canvas');c.width=256;c.height=128;
  const g=c.getContext('2d');
  g.fillStyle='#e2d6bc';g.fillRect(0,0,256,128);
  for(let y=0;y<128;y+=2)for(let x=0;x<256;x+=2){
   g.fillStyle=(x+y)%4?'#49241155':'#fffdeb77';g.fillRect(x,y,1,2);
   g.fillStyle='rgba(62,33,11,'+Math.random()*.22+')';g.fillRect(x,y,2,1)
  }
  for(let x=0;x<256;x+=4){g.fillStyle='#735033';g.fillRect(x,63,3,3);g.fillStyle='#ffffcf';g.fillRect(x,63,2,1)}
  const map=new T.CanvasTexture(c);map.wrapS=T.RepeatWrapping;map.repeat.x=3;
  // The last cloth is plain: finished walls carry their dye in the vertices.
  for(const color of [0xc6ab7e,0xcbb186,0xbfa376,0xc3a980,0xffffff])sackCloth.push(new T.MeshStandardMaterial({map,color:new T.Color(color).convertSRGBToLinear(),vertexColors:true,roughness:1}))
 }
 if(!sackShapes[style]){
  const pos=[],uv=[],tints=[],idx=[],n=26;
  const rows=[-1,-.9,-.66,-.33,-.07,0,.07,.33,.66,.9,1];
  const rounded=x=>Math.sign(x)*Math.abs(x)**.52;
  rows.forEach((v,j)=>{
   for(let i=0;i<=n;i++){
    const a=i*2*Math.PI/n,w=Math.sqrt(1-v*v),welt=v===0?.042:0;
    const x=rounded(Math.cos(a)),z=rounded(Math.sin(a)),fold=Math.sin(9*a+style+v*2);
    const end=Math.abs(x)**7;
    const y=v*(.164-w*.048*end)+w*(.008*fold+.012*Math.sin(x*4+style)+.009*z);
    pos.push(.363*x*(w**.36+welt+w*end*.031),y,.293*z*(w**.51+welt)*(1-.11*end+.044*fold));
    uv.push(i/n,(v+1)*.5);
    const value=(v===0?1.19:Math.abs(v)<.08?.68:1)*(.86+.11*v+.06*fold);
    tints.push(value,value,value);
    const k=j*(n+1)+i;
    if(j&&i<n)idx.push(k-n-1,k,k+1,k-n-1,k+1,k-n)
   }
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(tints,3));g.setIndex(idx);g.computeVertexNormals();sackShapes[style]=g
 }
 const m=new T.Mesh(sackShapes[style],sackCloth[style]);m.castShadow=m.receiveShadow=true;return m
}
// A finished wall never moves a single sack, so each bay is one mesh.
function mergeSacks(part){
 const sacks=part.children.filter(m=>sackShapes.includes(m.geometry));if(sacks.length<2)return;
 const pos=[],normal=[],uv=[],color=[],index=[];
 for(const m of sacks){
  m.updateMatrix();
  const g=m.geometry.clone().applyMatrix4(m.matrix),a=g.attributes,base=pos.length/3,dye=m.material.color;
  for(const v of a.position.array)pos.push(v);
  for(const v of a.normal.array)normal.push(v);
  for(const v of a.uv.array)uv.push(v);
  for(let i=0;i<a.color.count;i++)color.push(a.color.getX(i)*dye.r,a.color.getY(i)*dye.g,a.color.getZ(i)*dye.b);
  for(const i of g.index.array)index.push(base+i);
  part.remove(m)
 }
 const g=new T.BufferGeometry();
 for(const [name,list,n] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['color',color,3]])g.setAttribute(name,new T.Float32BufferAttribute(list,n));
 g.setIndex(index);
 const m=new T.Mesh(g,sackCloth[4]);m.castShadow=m.receiveShadow=true;part.add(m)
}
function stackBags(u){
 const {b,start}=u.building;
 const elapsed=clock-start,done=elapsed>=1.72||!alive(u)||u.path.length||b.destroyed;
 for(const bag of b.mesh.children){
  const {section}=bag.userData;if(!section||section.destroyed||section.worn)continue;
  const {home,delay}=bag.userData;
  const k=done?1:clamp((elapsed-delay)/.33,0,1);
  bag.visible=k>0;bag.position.copy(home);
  if(k<1){
   bag.position.z-=.39*(1-smooth(k));bag.position.y+=.22*Math.sin(Math.PI*k)+.17*(1-k);
   bag.scale.y=1-.15*Math.sin(Math.PI*Math.max(0,k-.7)/.3)
  }else bag.scale.y=1
 }
 if(done){u.building=null;if(alive(u)&&!b.destroyed)speak(u,'Sandbags deployed!')}
}
function buildPose(u,remember){
 const {b,start}=u.building,t=clock-start;
 const weight=smooth(t/.21)*smooth((1.72-t)/.23);
 const beat=2*Math.PI*(t-.11)/.435,press=.5-.5*Math.cos(beat);
 const axis=Y.clone().cross(b.front);
 swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(axis,weight*(.16+.27*press)));
 swivel(remember(u.bones.neck),new T.Quaternion().setFromAxisAngle(axis,weight*.22));
 swivel(remember(u.bones['upper_arm.R']),new T.Quaternion().setFromAxisAngle(axis,.54*weight));
 const palm=u.p.clone().addScaledVector(b.front,.36+.32*press).addScaledVector(b.side,.17+.22*Math.sin(beat*.5));
 palm.y+=.71+.24*t-.29*press;
 reachLeft(u,remember,palm,weight)
}
function emplace(u,yaw,initial=false){
 const front=V(Math.sin(yaw),Math.cos(yaw)),side=V(front.z,-front.x);
 const center=u.p.clone().addScaledVector(front,.93);
 const b={x:center.x,z:center.z,front,side,w:2.78,d:.58,h:.81,sand:true};
 if(!initial){
  for(const x of [-1.25,-.62,0,.62,1.25]){
   const v=center.clone().addScaledVector(side,x);
   if(!insideMap(v.x,v.z,.35)||hit(v.x,v.z,.31)||bagsAt(v,.34)||Math.abs(heightAt(v.x,v.z)-u.p.y)>.32)return false
  }
 }
 const bags=new T.Group();scene.add(bags);
 bags.position.copy(center);bags.position.y=heightAt(b.x,b.z);bags.rotation.y=yaw;
 for(let j=0;j<3;j++){
  const count=j===1?5:4;
  for(let i=0;i<count;i++){
   const half=count===5&&(i===0||i===4);
   const x=half?(i===0?-1.19:1.19):(i-(count-1)/2)*.68;
   const y=heightAt(b.x+x*side.x,b.z+x*side.z)-bags.position.y;
   const bag=sandSack((i+j)%4);bags.add(bag);
   bag.position.set(x,.122+j*.247+y,-.095*x*x+.018*Math.sin(17*i+j));
   bag.rotation.set(.032*Math.sin(i+j),x*.16+.044*Math.sin(9*i+j),.027*Math.cos(i*3+j));
   bag.scale.x=half?.55:1;
   bag.userData={home:bag.position.clone(),delay:.1+j*.435+Math.abs(x)*.27};
   bag.visible=initial
  }
 }
 if(!initial)u.building={b,start:clock};
 const row=[];
 b.w/=3;
 for(const index of [-1,1,0]){
  const section=index?{...b,x:center.x+index*b.w*side.x,z:center.z+index*b.w*side.z}:b;
  const parts=bags.children.filter(m=>Math.round(m.position.x/b.w)===index);
  for(const m of parts)m.userData.section=section;
  section.row=row;row.push(section);ridge.works.push(destructible(section,'sand',parts))
 }
 b.mesh=bags;u.bags=bags;
 for(const sign of [-1,1])for(const offset of [0,-.98,.98]){
  const normal=front.clone().multiplyScalar(sign);
  const p=center.clone().addScaledVector(normal,.93).addScaledVector(side,offset);
  if(!insideMap(p.x,p.z,.28)||hit(p.x,p.z,.28))continue;
  p.y=heightAt(p.x,p.z);
  const slot={p,b:offset?row[offset<0?0:1]:b,normal,full:false,out:offset?side.clone().multiplyScalar(Math.sign(offset)):null};slots.push(slot);
  if(sign===-1&&!offset)u.slot=slot
 }
 u.watch=true;u.path=[];u.fleeing=u.holdBack=false;
 return true
}
function deployBags(){
 if(!(operation||ambush||practice||layout)||!phase||paused||ended)return;
 const gunner=chosen().find(v=>v.role==='gunner');
 if(!gunner)return say('Select the machine gunner to deploy sandbags.');
 if(planAbility('Sandbags',[gunner],deployBags,.2,u=>u.building))return;
 if(gunner.building||gunner.climb||gunner.toss||gunner.reload)return;
 if(!emplace(gunner,gunner.root.rotation.y+.59))return say('Find clear ground in front of the gunner.');
 takeControl(gunner);speak(gunner,'Digging in!');refresh()
}
// A player order owns its route. Drop temporary destinations before queuing.
function cancelAid(u){
 if(u.welder)u.welder.flame.visible=false;
 if(u.aid?.route===u.path)u.path=[];
 u.aid=null
}
function takeControl(u){
 interruptRun(u);
 if(u.patients)u.patients.length=0;
 if(u.toss?.approach)cancelThrow(u);
 leaveTruck(u);
 if(u.toss)u.toss.retreatFrom=null;
 if(u.slot?.escort)releaseEscort(u);
 u.forced=u.mount=null;
 if(u.role==='medic'||u.role==='engineer')u.declined=u.aid?{unit:u.aid.patient,hp:u.aid.patient.hp}:null;
 if(u.yielding)u.ignoreTraffic=u.yielding.tank;
 if(u.fleeing||u.holdBack||u.investigate||u.autoPath===u.path)u.path=[];
 u.yielding=u.investigate=u.autoPath=u.threat=null;
 u.fleeing=u.holdBack=false;u.fleeUntil=0;
 cancelAid(u);u.manualUntil=clock+1.25
}
function tankLane(t,u){
 if(!alive(t)||!t.path.length||D(t.p,u.p)>5.8)return null;
 let last=t.p,remaining=3.85;
 for(const goal of t.path){
  const len=D(last,goal);if(len<.001)continue;
  const dir=V((goal.x-last.x)/len,(goal.z-last.z)/len);
  const side=V(dir.z,-dir.x),offset=u.p.clone().sub(last);
  const along=offset.dot(dir),across=offset.dot(side);
  if(along>=-tkEnd(1.75)&&along<=Math.min(remaining,len)+tkEnd(1.65)&&Math.abs(across)<tkSide(1.64))return {dir,side,across};
  remaining-=len;if(remaining<=0)break;last=goal
 }
 return null
}
function traffic(u,tanks){
 if(u.tank||u.toss||u.watch||u.fleeing||u.post)return;
 if(u.ignoreTraffic&&!tankLane(u.ignoreTraffic,u))u.ignoreTraffic=null;
 if(u.yielding){
  const y=u.yielding;
  if(alive(y.tank)&&clock<y.until&&(y.path.length||y.tank.path.length&&D(y.tank.p,u.p)<tkEnd(3.2)))return;
  u.yielding=null;
  // Resume the original waypoints, reconnecting around a corner if necessary.
  if(u.path.length&&!clear(u.p,u.path[0]))u.path.splice(0,1,...route(u.p,u.path[0]));
 }
 if(clock<u.manualUntil)return;
 for(const tank of tanks){
  if(tank.enemy!==u.enemy||tank===u.ignoreTraffic||tank===u.slot?.b.tank)continue;
  const lane=tankLane(tank,u);if(!lane)continue;
  const {side,dir,across}=lane,sign=across<0?-1:1;
  for(const s of [sign,-sign])for(const shift of [0,.9,-.9,1.7]){
   const p=u.p.clone().addScaledVector(side,s*tkSide(1.94)-across).addScaledVector(dir,shift);
   if(!clear(u.p,p)||!clear(p,u.p)||units.some(v=>v!==u&&alive(v)&&D(v.yielding?.path[0]||v.p,p)<(v.tank?tkSide(1.68):.74)))continue;
   cancelAid(u);u.slot=null;
   u.yielding={tank,path:[p],until:clock+2.6};return
  }
 }
}
function treatable(m,v){
 return (v.tank?m.role==='engineer':m.role==='medic')&&m!==v&&!m.tower&&!v.tower&&m.station===v.station&&!v.enemy&&alive(v)&&v.hp<v.max
}
function assignMedic(list,v,queue){
 if(planAid(list,v))return;
 const m=list.filter(u=>treatable(u,v)).sort((a,b)=>D(a.p,v.p)-D(b.p,v.p))[0];
 if(!m)return;
 if(!queue||!m.patients?.length){
  const path=queue&&m.path!==m.aid?.route?m.path:[];
  const current=queue&&m.aid?.patient;
  takeControl(m);m.path=path;m.slot=m.focus=m.declined=null;m.watch=false;m.manualUntil=0;
  m.patients=current&&current!==v?[current]:[]
 }
 m.patients.push(v);confirmed=v;confirmUntil=clock+.8;refresh()
}
// A parked tank or mech is a block of its own (`park`), which must not count as something in the way of reaching it.
function besides(v,test){
 const own=[v.block,...v.blocks||[]].filter(Boolean);for(const b of own)b.destroyed=true;
 try{return test()}finally{for(const b of own)b.destroyed=false}
}
function support(u,dt){
 // Medics look after soldiers. Engineers do the same for armor once it stands still.
 const wrench=u.role==='engineer';
 if(!wrench&&u.role!=='medic'||u.enemy||u.station&&!u.station.started&&!u.patients?.length)return;
 if(u.watch||u.yielding||u.fleeing||u.holdBack||u.toss||u.reload||u.focus||u.forced||clock<u.manualUntil||u.path.length&&u.path!==u.aid?.route){
  cancelAid(u);return
 }
 const line=u.patients;
 while(line?.length&&!treatable(u,line[0]))line.shift();
 if(line?.length&&u.aid?.patient!==line[0]){cancelAid(u);u.aid={patient:line[0],elapsed:0,manual:true}}
 const skip=u.declined;
 if(skip&&(skip.unit.hp!==skip.hp||D(skip.unit.p,u.p)>=5.6))u.declined=null;
 const canHelp=v=>v!==u.declined?.unit&&alive(v)&&!!v.tank===wrench&&(!wrench||!v.path.length&&clock-(u.lastCombat||0)>2&&!u.aware&&!u.repairing)&&v!==u&&v.hp<v.max&&D(u.p,v.p)<(wrench?7:5.6)&&besides(v,()=>clear(u.p,v.p,.01,true));
 const duration=wrench?1.3:.94;
 if(u.aid&&(u.aid.manual?!line?.length:!canHelp(u.aid.patient)))cancelAid(u);
 if(!u.aid){
  if(clock+duration<(u.nextAid||0)||clock<u.aidScan)return;
  u.aidScan=clock+.24;
  const v=(u.station?u.station.units.filter(o=>!o.enemy):practice?[patient]:wrench?units.filter(o=>o.tank&&!o.enemy&&(!o.dummy||o.kind?.enter||o.crew)):team()).filter(canHelp).sort((a,b)=>a.hp/a.max-b.hp/b.max||D(u.p,a.p)-D(u.p,b.p))[0];
  if(!v)return;
  u.aid={patient:v,elapsed:0};u.slot=null
 }
 const a=u.aid,v=a.patient,d=D(u.p,v.p),near=wrench?besideHull(v):.8,arm=near+(wrench?.19:.12);
 a.yaw=Math.atan2(v.p.x-u.p.x,v.p.z-u.p.z)-.38;
 if(d>arm||!besides(v,()=>clear(u.p,v.p,.05))){
  a.elapsed=0;
  if(clock<a.plan)return;
  a.plan=clock+.23;
  const offset=u.p.clone().sub(v.p);offset.y=0;offset.normalize();
  for(const turn of [0,.85,-.85,1.6,-1.6,Math.PI]){
   const q=v.p.clone().addScaledVector(offset.clone().applyAxisAngle(Y,turn),near);
   if(!besides(v,()=>clear(v.p,q,.07))||hit(q.x,q.z)||units.some(o=>o!==u&&o!==v&&alive(o)&&D(o.p,q)<(o.tank?tkSide(1.6):.72)))continue;
   const path=route(u.p,q);
   if(path.length&&D(path.at(-1),q)<.15){u.path=a.route=path;return}
  }
  if(a.manual){line.shift();say(wrench?"Engineer cannot reach the tank.":"Medic cannot reach patient.")}
  cancelAid(u);u.aidScan=clock+.55;return
 }
 if(a.route===u.path)u.path=[];
 if(Math.abs(wrap(a.yaw-u.root.rotation.y))>.29)return;
 // Under 70% armor the job needs the welder as well as the wrench.
 if(wrench&&!a.elapsed){a.weld=v.hp<.7*v.max;operation?.repairing?.(u,v)}
 if(u.welder?.flame.visible&&!(clock<u.spark)){u.spark=clock+.09;sparks(worldPos(u.welder.flame),1,0xffe2a0)}
 a.elapsed+=dt;
 if(a.elapsed+1e-7<duration||clock+1e-7<u.nextAid)return;
 if(wrench){
  // One turn of the wrench at a time until the armor is whole.
  v.hp=Math.min(v.max,v.hp+.07*v.max);a.elapsed=.3;v.healed=clock+.95;
  const p=hullSide(u,v);sparks(p,4,0xffd27a);report('metal',p);
  if(v.hp>=v.max){speak(u,operation?.repaired?.(v)||'Good as new!',operation?4:2.4);if(a.manual)line.shift();cancelAid(u)}
  refresh();return
 }
 v.hp=Math.min(v.max,v.hp+.3*v.max);
 if(a.manual)line.shift();
 fadeStains(v);v.healed=clock+.95;u.nextAid=clock+6.5;cancelAid(u);
 const mark=new T.Group();scene.add(mark);mark.position.copy(v.p);mark.position.y+=2.18;
 for(const [w,h] of [[.42,.126],[.126,.42]])prop(0,0,0,w,.075,h,0x4dff99,box,mark);
 effects.push({m:mark,ttl:.84,aid:true,station:u.station});refresh()
}
// A real wrench and a compact welder ride on the bag. fieldPose puts them in his hands for work on armor.
function giveWrench(u){
 const w=sculpt(16),steel=0xb4bcc0,g=u.wrench=new T.Group();g.name='Wrench';
 w.box(0,0,0,.034,.3,.018,steel);w.box(0,-.09,0,.042,.13,.026,0xc1361f);
 w.box(0,.165,0,.092,.05,.026,steel);for(const s of [-1,1])w.box(s*.034,.205,0,.024,.06,.026,steel);
 w.mesh(g);g.scale.setScalar(1.2);stowWrench(u);
 if(u.enemy)return;
 // A hand torch on its own small gas bottle. The flame leaves the nozzle along +Y.
 const s=sculpt(17),brass=0xc79a45,k=u.welder=new T.Group();k.name='Welder';
 s.rod(0,-.05,0,.088,.2,0x2f6f9c);s.rod(0,-.15,0,.094,.02,0x23282a);s.rod(0,.02,0,.091,.022,0xe8e0c8);s.rod(0,.063,0,.056,.03,0x23282a);
 s.rod(0,.1,0,.034,.05,brass);s.box(.03,.1,0,.03,.026,.026,0xc1361f);s.bar([0,.12,0],[0,.24,0],.02,brass);s.rod(0,.255,0,.034,.04,steel);
 s.mesh(k);
 const f=k.flame=new T.Group();f.position.y=.275;f.visible=false;k.add(f);
 for(const [w,h,c] of [[.05,.15,0x4aa8ff],[.026,.08,0xf4fbff]]){const m=new T.Mesh(giveWrench.cone??=new T.ConeGeometry(.5,1,8),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.85,depthWrite:false}));m.scale.set(w,h,w);m.position.y=h/2;f.add(m)}
 stowWelder(u)
}
function stowWelder(u){if(!u.welder)return;u.welder.flame.visible=false;u.bones.chest.add(u.welder);u.welder.position.set(.235,.06,-.3);u.welder.rotation.set(0,0,-.1)}
function stowWrench(u){u.bones.chest.add(u.wrench);u.wrench.position.set(-.21,.14,-.27);u.wrench.rotation.set(0,Math.PI/2,.12)}
// How far from its middle an engineer stands to work. A mech is narrower than a tank.
const besideHull=v=>v.mech?1.95:tkEnd(1.86);
// Where an engineer's hands meet the hull.
function hullSide(u,tank){
 const way=u.p.clone().sub(tank.p).setY(0).normalize();
 return tank.p.clone().addScaledVector(way,besideHull(tank)-(tank.mech?.66:.54)).setY(tank.p.y+(tank.mech?1.25:.92))
}
function fieldPose(u,remember){
 if(u.aid?.elapsed&&u.aid.patient.tank){
  const a=u.aid,k=smooth(a.elapsed/.26),p=hullSide(u,a.patient),turn=.13*Math.sin(clock*7),axis=X.clone().applyQuaternion(u.root.quaternion),side=axis.clone();
  u.carbine.visible=k<.5;swivel(remember(u.bones.chest),new T.Quaternion().setFromAxisAngle(axis,.34*k));
  // Back to the bag for the wrench, then forward to a bolt on the hull.
  u.wrenching||=clock;
  const t=clock-u.wrenching,out=smooth((t-.4)/.4),bag=worldPos(u.wrench.parent===u.bones.chest?u.wrench:u.bones.chest);
  const grip=p.clone().addScaledVector(side,-.12+turn*.4).add(V(0,0,.34+turn*.5)).add(u.p.clone().sub(a.patient.p).setY(0).setLength(.1));
  reachLeft(u,remember,bag.lerp(grip,out),smooth(t/.3),V(-.8,0,-1),'R');
  const hull=a.patient.p.clone().sub(u.p).setY(0).setLength(.3),hold=(w,s,at)=>{
   const hand=u.bones['hand.'+s],palm=worldPos(hand).lerp(worldPos(u.bones['forearm.'+s]),-.35),way=at.sub(palm).normalize();
   if(w.parent!==hand)hand.add(w);
   w.position.copy(hand.worldToLocal(palm.addScaledVector(way,.09)));
   w.quaternion.copy(hand.getWorldQuaternion(new T.Quaternion()).invert().multiply(new T.Quaternion().setFromUnitVectors(Y,way)))
  };
  // On a bigger job the left hand brings the welder round and runs it along a seam. Otherwise it steadies him.
  const weld=a.weld&&u.welder,seam=p.clone().addScaledVector(side,.2+.05*Math.sin(clock*1.7));
  if(weld)reachLeft(u,remember,worldPos(weld.parent===u.bones.chest?weld:u.bones.chest).lerp(seam.clone().addScaledVector(hull,-.5),out),smooth(t/.3));
  else{reachLeft(u,remember,p.clone().addScaledVector(side,.16),k);if(u.welder?.parent===u.bones['hand.L'])stowWelder(u)}
  if(t>.4){
   hold(u.wrench,'R',p.clone().addScaledVector(side,-.12).add(hull).setY(p.y+.24));
   if(weld){hold(weld,'L',seam.add(hull).setY(p.y+.05));weld.flame.visible=t>.85;weld.flame.scale.setScalar(.85+.25*Math.sin(clock*61))}
  }
  return
 }
 if(u.wrenching){u.wrenching=0;u.carbine.visible=true;stowWrench(u);stowWelder(u)}
 if(u.aid?.elapsed){
  const a=u.aid,k=smooth(a.elapsed/.26)*smooth((.95-a.elapsed)/.24);
  const axis=X.clone().applyQuaternion(u.root.quaternion);
  swivel(remember(u.bones.chest),new T.Quaternion().setFromAxisAngle(axis,.29*k));
  swivel(remember(u.bones['upper_arm.R']),new T.Quaternion().setFromAxisAngle(axis,.66*k));
  const p=a.patient.p.clone().addScaledVector(Y,1.16+a.patient.model.position.y+.065*Math.sin(15*a.elapsed));
  const near=u.p.clone().sub(a.patient.p);near.y=0;
  reachLeft(u,remember,p.addScaledVector(near.normalize(),.28),k)
 }
 if(u.moving&&!u.climb){
  const b=bagsAt(u.p,.46);
  if(b)u.model.position.y+=.74*smooth((.46-bagDistance(b,u.p))/.61)
 }
}
function opening(dt){
 ridge.intro+=dt;
 const {hero,attackers,convoy,story}=ridge;
 const escorts=convoy.filter(alive),foes=attackers.filter(alive);
 if(foes.length===1)ridge.lastStand??=ridge.intro;
 // Direct the actors' attention only. The normal rig fires live rounds,
 // resolves spread and collisions, consumes magazines and animates hits.
 for(const u of story){
  if(!alive(u))continue;
  // The last attacker has the initiative until the Commander takes a hit, for a moment at most.
  const near=(a,b)=>D(u.p,a.p)-D(u.p,b.p);
  const targets=u.enemy?[...escorts.sort(near),hero]:
   foes.length===1&&ridge.intro-ridge.lastStand<1.2&&(escorts.length||hero.hp===hero.max)?[]:foes.sort(near);
  // The wreck stands between some of them. Shoot at the nearest one it does not hide.
  const t=targets.find(v=>clearArmor(u,v))||targets[0];
  u.cd-=dt;
  if(t)face(u,Math.atan2(t.p.x-u.p.x,t.p.z-u.p.z)-.59,dt);
  const aim=acquire(u,t,false,dt);
  checkReload(u,t);pose(u,aim,false,dt)
 }
 if(!foes.length){
  ridge.quietSince??=ridge.intro;
  if(ridge.intro-ridge.quietSince<.83)return;
  phase=1;for(const u of [hero,...escorts])u.actor=false;hero.selected=true;hero.focus=null;
  contactSeparatedUnits();
  speak(hero,"We've been ambushed! I need to regroup with surrounding squads...",7);
  say(kids?'Press C to blow bubbles and heal':'Press C to smoke Cigar and heal');
  ridge.cigarCue=ridge.healHint=notice=clock+9;refresh()
 }
}
// Bake a pair of curled density maps once. Sprites share the maps and
// drift in world space after release, independent of the moving emitter.
const wispMaps=[],wispPool=[];
function wispMap(kind){
 if(wispMaps[kind])return wispMaps[kind];
 const n=192,data=new Uint8Array(4*n*n);
 let state=84658+kind;
 const grid=Float32Array.from({length:4096},()=>((state=state*16807%2147483647)/1073741824-1));
 const at=(x,y)=>grid[(x&63)+64*(y&63)];
 function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);
  return (1-b)*((1-a)*at(i,j)+a*at(i+1,j))+b*((1-a)*at(i,j+1)+a*at(i+1,j+1))
 }
 for(let i=0;i<n*n;i++){
  const x=(i%n+.5)/n-.5,y=(Math.floor(i/n)+.5)/n;
  const fine=noise(x*27,y*27)*.26+noise(x*57,y*57)*.12;
  const billow=noise(x*7+2,y*6)+.52*noise(x*14,y*14)+fine;
  const swirl=noise(x*4,y*5+16)+billow*.33;
  const u=x+.082*swirl+.09*Math.sin(y*10+kind)*y;
  let alpha;
  if(kind){
   const r=Math.hypot(u*2.25,(y-.5)*2.38);
   alpha=smooth(1-r+.31*billow)*(.74+.26*swirl)
  }else{
   const width=.026+.22*y,offset=(u+.046*Math.sin(13*y))*1/width;
   alpha=.44*Math.exp(-offset*offset);
   for(let j=-1;j<=1;j++){
    const d=offset-.64*Math.sin(9*y+1.4*j+swirl)-.23*j;
    alpha+=.47*Math.exp(-11*d*d)
   }
   alpha*=smooth(y*9)*smooth((1-y)*1.7)*(.76+.28*billow)
  }
  if(kind>=2){
   const k=i*4,r=Math.hypot(x*2,(y-.5)*2),f=noise(x*35+6,y*35+18)*.095;
   const density=1-r+.54*billow+f;
   const light=clamp(.68+billow*1.3+f*1.4+(y-.5)*.66,0,1);
   const heat=clamp(.96-r*.79+billow*.78+f,0,1);
   data[k]=kind===3?255:75+180*light;
   data[k+1]=kind===3?40+215*smooth(heat*1.35):75+180*light;
   data[k+2]=kind===3?7+230*heat**2:75+180*light;
   data[k+3]=255*smooth((density+.075)*2.45)*smooth((1-r)*4.9);
   continue
  }
  const k=i*4,shade=clamp(224+26*billow,155,255);
  data[k]=shade;data[k+1]=shade;data[k+2]=Math.min(255,shade+5);
  data[k+3]=255*clamp(alpha,0,1)*smooth((.5-Math.abs(x))*11)*smooth(Math.min(y,1-y)*10)
 }
 const map=new T.DataTexture(data,n,n,T.RGBAFormat);
 map.minFilter=T.LinearMipMapLinearFilter;map.magFilter=T.LinearFilter;
 map.generateMipmaps=true;map.needsUpdate=true;
 return wispMaps[kind]=map
}
function wisp(p,v,kind,size,duration,strength,station){
 if(kids)return;
 const m=wispPool.pop()||new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}));
 m.material.map=wispMap(kind);
 m.material.opacity=0;m.material.rotation=(Math.random()-.5)*(kind?6:.45);
 m.position.copy(p);scene.add(m);
 effects.push({m,v,kind,size,duration,strength,station,spin:(Math.random()-.5)*(kind?1.5:.77),ttl:duration,wisp:true})
}
function drift(e,dt){
 const k=1-e.ttl/e.duration,m=e.m;
 m.position.addScaledVector(e.v,dt);
 e.v.x+=(.11-e.v.x)*dt*2.4;e.v.y+=.12*dt;e.v.z*=Math.exp(-2.3*dt);
 m.material.rotation+=dt*e.spin;
 m.material.opacity=e.strength*smooth(k*10)*smooth((1-k)*1.45);
 const width=e.size*(e.kind?.48+.91*k:.45+.54*k);
 m.scale.set(width,width*(e.kind?1:1.48),1);
 if(e.ttl<=dt)wispPool.push(m)
}
function smallArmsSmoke(u,start){
 // Short gas jet on each shot. Leave one slower curl per MG burst.
 const mg=machineGun(u),pistol=sidearm(u);
 const axis=u.muzzle.getWorldDirection(new T.Vector3());
 const jet=axis.clone().multiplyScalar(pistol?.84:1.34);
 jet.y+=.32;
 wisp(start,jet,1,pistol?.28:mg?.43:.37,mg?.39:.48,mg?.33:.5,u.station);
 if(!mg||u.ammo===1||(capacity(u)-u.ammo+1)%weapons.burst===0){
  const curl=axis.multiplyScalar(.18);curl.y+=.27;
  wisp(start,curl,0,pistol?.21:mg?.42:.31,mg?1.12:.81,.65,u.station)
 }
}
function barrelSmoke(start,axis){
 if(kids)return;
 for(let i=0;i<6;i++){
  const v=axis.clone().multiplyScalar(.24+i*.58);
  v.y=.43+.12*Math.cos(i);v.x+=.19*Math.sin(i*5);
  wisp(start,v,1,.64+.11*i,1.05+.13*i,.56)
 }
 wisp(start,V(.08,.04,.33),0,.65,1.77,.73)
}
// The cooldown starts on activation. Recovery runs on simulation time,
// independently of the arm pose, selection, or orders.
// Toy pipe shares the recovery clock with the field kit, including interruption.
let soapMaterial;
function equipPipe(h){
 const c=h.recovery,pipe=c.pipe=new T.Group();
 h.bones.head.add(pipe);pipe.position.set(-.022,.038,.085);
 pipe.visible=false;
 prop(0,.099,0,.026,.026,.198,0xffc332,pole,pipe).rotation.x=Math.PI/2;
 prop(0,.19,.018,.088,.088,.081,0x00cff2,pole,pipe);
 c.rim=prop(0,.19,.06,.108,.108,.023,0xff8b22,pole,pipe);
 prop(0,.19,.073,.078,.078,.006,0x0873a3,pole,pipe);
 c.next=Math.max(clock,c.start+1.25)
}
function blowBubbles(c){
 if(clock<c.next)return;
 const age=clock-c.start;
 c.next=clock+.27;
 if((age-1.25)%2.6>1.76&&c.interrupted===undefined)return;
 if(!soapMaterial){
  const n=96,pixels=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
   const x=(i%n+.5)/n*2-1,y=(Math.floor(i/n)+.5)/n*2-1,d=Math.hypot(x,y);
   const rim=smooth((d-.65)/.31),shine=Math.hypot(x+.38,y-.48)<.14||Math.hypot(x+.18,y-.72)<.063;
   const rgb=shine?[255,255,255]:y<-.28?[255,177,225]:x>.45?[255,245,161]:[131,238,255];
   pixels.set([...rgb,(shine?251:40+213*rim)*smooth((1-d)*25)],i*4)
  }
  const map=new T.DataTexture(pixels,n,n,T.RGBAFormat);
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  soapMaterial=new T.SpriteMaterial({map,depthWrite:false,transparent:true})
 }
 const m=new T.Sprite(soapMaterial),v=c.pipe.getWorldDirection(new T.Vector3()).multiplyScalar(.29);
 v.y=.47+.11*Math.sin(11*age);
 m.position.copy(worldPos(c.rim));m.scale.setScalar(.03);scene.add(m);
 effects.push({m,v,bubble:true,ttl:1.85,size:.144+.062*Math.cos(age*8)})
}
function floatSoap(e,dt){
 const t=1.85-e.ttl;
 e.m.position.addScaledVector(e.v,dt);e.m.position.x+=dt*.15*Math.sin(5*t+e.size*40);
 e.m.scale.setScalar(e.size*smooth((t+.04)/.28)*smooth(e.ttl/.11))
}
function activeHero(){if(layout)return chosen().find(u=>u.role==='commander')||ridge.hero;if(tutorial)return ridge.hero;if(activeDrill)return null;return practice?trainees[3+rangeBank*5]:ridge.hero}
function cigarButton(){
 const h=activeHero(),b=$('recover');
 if(!b||!h)return;
 const seconds=Math.ceil(Math.max(0,(h.readyAt||0)-clock-1e-7));
 let label=(kids?'C  Bubbles':'C  Cigar')+(seconds?'  '+seconds+'s':'');if(window.touchLabel)label=touchLabel(label);
 if(b.textContent!==label)b.textContent=label;
 b.disabled=!!seconds||h.hp<=0||!phase;
 // He never lights up by himself, so the button blinks once until it is used.
 b.classList.toggle('cue',clock<ridge.cigarCue&&clock%.8<.45);
 b.title='Recover half of maximum HP over 12 seconds. Combat halves the remaining heal. 30 second cooldown.'
}
function useCigar(){
 const h=activeHero();
 if(phase&&!paused&&!ended&&h&&alive(h)&&planAbility(kids?'Bubbles':'Cigar',[h],useCigar,.5))return;
 if(!(operation||ambush||practice||layout)||!phase||paused||ended||!h||!alive(h)||h.recovery||h.toss||h.reload||clock+1e-7<h.readyAt)return;
 if(ambush&&notice===ridge.healHint)notice=0;
 h.readyAt=clock+30;ridge.cigarCue=0;
 h.recovery={start:clock,end:clock+12,last:clock,next:clock,rate:h.max/24};
 if(kids)equipPipe(h);else equipCigar(h);
 if(h.aware)interruptCigar(h);
 cigarButton();sound(390,.045,.09)
}
function equipCigar(h){
 const c=h.recovery,stick=c.stick=new T.Group();
 h.bones.head.add(stick);stick.position.set(-.022,.038,.085);
 stick.rotation.set(.15,-.29,0);
 const part=(z,length,r,color)=>{
  const m=prop(0,z,0,r,r,length,color,pole,stick);
  m.rotation.x=Math.PI/2;return m
 };
 part(.063,.126,.034,0x69351c);part(.046,.023,.036,0xffad38);
 part(.128,.008,.035,0xa3977a);
 c.ember=part(.134,.009,.033,0xff5e14);
 c.ember.material.emissive.setHex(0xe43b08);
 c.ember.visible=false;
 const lighter=c.lighter=new T.Group();h.model.add(lighter);
 prop(0,0,0,.059,.037,.076,0xc08a40,box,lighter);
 prop(0,0,.045,.035,.026,.023,0x939594,box,lighter);
 prop(.044,0,.028,.031,.039,.055,0xd79f4a,box,lighter).rotation.z=-1.22;
 c.flame=prop(0,0,.083,.025,.024,.067,0xffbd32,ball,lighter);
 c.flame.material=glow;c.flame.visible=false;c.flame.castShadow=false;
 lighter.visible=false
}
function interruptCigar(h){
 const c=h.recovery;
 if(!c||c.interrupted!==undefined)return;
 // Compress the remaining half-heal into at most two hands-free seconds.
 const remaining=Math.max(0,c.end-clock),tail=Math.min(2,remaining*.5);
 if(c.lighter)c.lighter.visible=false;c.interrupted=clock;c.end=clock+tail;
 if(tail)c.rate*=remaining*.5/tail
}
function recover(h){
 const c=h.recovery;
 if(!c)return;
 const stop=Math.min(clock,c.end);
 if(h.hp>0){
  h.hp=Math.min(h.max,h.hp+(stop-c.last)*c.rate);
  h.healed=clock+.15;c.last=stop
 }
 if(c.pipe)blowBubbles(c);
 if(c.stick){
  const age=clock-c.start;
  c.ember.visible=age>=1||c.interrupted!==undefined;
  if(clock>=c.next&&c.ember.visible){
   c.next=clock+.145;
   const tip=c.ember.getWorldPosition(new T.Vector3());
   wisp(tip,V(.06+.045*Math.sin(clock*4),.05,.29),0,.35,1.41,.52);
   const cycle=age%4;
   if(cycle>1.6&&cycle<2.14){
    const breath=c.stick.getWorldDirection(new T.Vector3());
    breath.y=.34;
    wisp(tip,breath.multiplyScalar(.94),1,.48,1.64,.55)
   }
  }
 }
 if(h.hp<=0||clock+1e-7>=c.end){
  if(c.pipe)c.pipe.parent.remove(c.pipe);
  if(c.stick){
   c.lighter.parent.remove(c.lighter);scene.attach(c.stick);c.flame.visible=false;
   butts.push({m:c.stick,vy:0,station:h.station,cigar:true})
  }
  h.recovery=null;refresh()
 }else if(clock>=(c.ui||0)){
  c.ui=clock+.2;refresh()
 }
}
function cigarPose(h,remember){
 const c=h.recovery;
 if(c?.pipe){
  const age=clock-c.start,pipe=c.pipe,head=h.bones.head;
  const draw=smooth((age-.38)/.84);
  const vest=localPoint(h.bones.chest,V(.138,.19,.064));
  const lip=localPoint(head,V(-.022,.085,.038));
  const mouth=head.getWorldQuaternion(new T.Quaternion()).multiply(new T.Quaternion().setFromEuler(new T.Euler(.08+.06*Math.sin(age*2.42),.23,0)));
  const rotation=h.root.quaternion.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(-1.28,.25,0))).slerp(mouth,draw);
  const bowl=lip.add(V(0,.19,.018).applyQuaternion(mouth));
  const grip=vest.lerp(bowl,draw).add(V(.08,.15,0).multiplyScalar(Math.sin(draw*Math.PI)).applyQuaternion(h.root.quaternion));
  pipe.visible=age>=.32;
  pipe.position.copy(head.worldToLocal(grip.clone().sub(V(0,.19,.018).applyQuaternion(rotation))));
  pipe.quaternion.copy(head.getWorldQuaternion(new T.Quaternion()).invert().multiply(rotation));
  if(!h.toss&&c.interrupted===undefined){
   grip.add(V(.064,-.055,-.042).applyQuaternion(h.root.quaternion));
   reachLeft(h,remember,grip,smooth(age/.33)*smooth((c.end-clock)/.36))
  }
  return
 }
 if(!c?.stick)return;
 const t=clock-c.start,l=c.lighter;
 if(h.toss||c.interrupted!==undefined||t>=2.35){l.visible=false;return}
 const vest=localPoint(h.bones.chest,V(.142,.165,.054));
 const tip=worldPos(c.ember);
 const up=smooth((t-.46)/.54)*(1-smooth((t-1.52)/.49));
 const weight=smooth(t/.42)*(1-smooth((t-2)/.35));
 const offset=V(.065,-.064,-.023).applyQuaternion(h.root.quaternion);
 const grip=vest.lerp(tip.addScaledVector(Y,-.097),up);
 reachLeft(h,remember,grip.add(offset),weight);
 l.visible=t>=.39&&t<2.04;
 l.position.copy(h.model.worldToLocal(worldPos(h.bones['hand.L']).sub(offset)));
 l.quaternion.copy(h.model.getWorldQuaternion(new T.Quaternion()).invert().multiply(h.root.quaternion));
 c.flame.visible=t>.96&&t<1.49;
 c.flame.scale.y=.068+.013*Math.sin(53*t);
 if(t>.96&&!c.struck){c.struck=true;report('flick',h.p)}
}
const bellGreeting='audio/MasterWayne.wav',bellTangerine='Tangerine.wav';
function bellLine(selected=false){
 const guest=ridge.butler;
 if(!guest||!alive(guest)||paused||ended)return;
 speak(guest,selected?'Master Wayne.':'The size of a tangerine.',2);
 guest.voice?.pause();
 if(!volume||typeof Audio==='undefined')return;
 const voice=guest.voice=selected?(guest.greeting??=new Audio(bellGreeting)):(guest.tangerine??=new Audio(bellTangerine));
 // Match the selection recording to Tangerine.wav (-17.7 dB).
 voice.volume=volume*(selected?.13:1);voice.currentTime=0;voice.play().catch(()=>{})
}
function ridgeTick(dt){
 if(!phase){opening(dt);return}
 const allies=team();
 // Wait for actual exploration, even with automatic squad contact enabled.
 if(ridge.hideout&&!ridge.butler&&allies.some(u=>D(u.p,ridge.hideout)<9*Math.sqrt(3)&&canSee(u,ridge.hideout))){
  const p=ridge.hideout;
  const guest=ridge.butler=recruit('butler',p.x,p.z);
  ridge.glint.visible=false;guest.p.y=heightAt(p.x,p.z);guest.max=100;guest.selected=false;
  guest.root.rotation.y=1.15;refresh();
  bellLine()
 }
 ridge.bigfoot?.tick(dt,allies);
 cigarButton();for(const f of ridge.caches)f();
 for(const g of ridge.groups)if(!g.found&&allies.some(u=>D(u.p,g.p)<9.5)){
  g.found=true;
  for(const v of g.members){v.lost=false;v.selected=true}
  speak(g.members.find(v=>v.role==='medic'),['Just in time, Commander. He was fading, but he can walk now.','They came out of the trees and we sent them back. Ready to move, Commander.','Radio has been dead since the road blew. We are with you, Commander.','Behemoth is fueled and running. Medic aboard, ready to roll.'][g.members[0].squad-1],7);sound(600,.05,.21);refresh()
 }
 // Leaving the woods draws three riflemen out of the trees to the east.
 if(!ridge.flankers&&!layout&&allies.some(u=>u.p.z<34)){
  const lead=allies.reduce((a,b)=>a.p.z<b.p.z?a:b),z=clamp(lead.p.z-4,8,30);let x=lead.p.x+44;
  while(x>lead.p.x+24&&!insideMap(x,z,4))x-=1;
  ridge.flankers=[-2,0,2].map(d=>{
   let sx=x,n=0;while(hit(sx,z+d,.5)&&n++<20)sx-=.5;
   const u=layoutSoldier({type:'rifle',x:sx,z:z+d,enemy:true,turn:0});u.root.visible=false;u.path=route(u.p,V(lead.p.x+9,z+d*1.4));return u
  })
 }
 const mg=ridge.sentry;
 const join=()=>{
  mg.lost=false;mg.selected=true;ridge.radio=true;
  speak(mg,'The SSF took the LZ! Take a flank and watch for armor.',9);
  refresh();sound(710,.06,.18)
 };
 if(mg.lost&&sceneOn('gunner')){if(allies.some(u=>D(u.p,mg.p)<26))return gunnerScene(mg,join)}
 else if(mg.lost&&allies.some(u=>D(u.p,mg.p)<9.5))join();
 if(!alive(ridge.hero))return;
 const remaining=units.filter(u=>u.enemy&&alive(u)).length;
 if(!remaining&&!ridge.cleared){
  ridge.cleared=true;say('Optional objective complete • Area secured');sound(880,.05,.22)
 }
 ridge.remaining=remaining;
 const onPad=alive(ridge.hero)&&D(ridge.hero.p,ridge.pad)<landingRadius;
 ridge.sock.rotation.y=.23*Math.sin(clock*1.5);
 const contested=units.some(u=>alive(u)&&u.enemy&&D(u.p,ridge.pad)<7);
 ridge.lzKnown ||= ridge.radio||onPad;
 ridge.contested=contested&&onPad;
 ridge.progress=onPad&&!contested?Math.min(2,ridge.progress+dt):0;
 ridge.outline.material.color.setHex(ridge.contested?0xff5743:ridge.progress?0x5dffac:0xffcb38);
 if(ridge.progress>=2)beginPickup()
}
function ridgeObjectives(){
 const count=ridge.groups.filter(g=>g.found).length;
 return {main:[['Survive the ambush',phase],
  (ridge.lzKnown||ridge.flight)&&['Get the Commander to the LZ for extraction',ridge.flight]],
  optional:[phase&&['Find the plateau gunner',ridge.radio],phase&&['Regroup with squads · '+count+'/'+ridge.groups.length,count===ridge.groups.length],
   phase&&['Clear all enemies'+(ridge.cleared?'':' · '+(ridge.remaining??units.filter(u=>u.enemy&&alive(u)).length)+' left'),ridge.cleared]]}
}
function ridgeBrief(){
 // The short stop on the pad needs no words, only what is in its way.
 $('repair').hidden=!phase||!ridge.contested;
 write('repairLabel','Landing zone');
 $('percent').textContent='';$('progress').value=0;
 write('detail','Contested! Clear nearby enemies.')
}
function ridgeMap(){
 const pos=x=>150+x*ridge.scale;
 mini.fillStyle='#948957';mini.beginPath();mini.moveTo(150,pos(-ridge.depth));mini.lineTo(pos(ridge.width),150);mini.lineTo(150,pos(ridge.depth));mini.lineTo(pos(-ridge.width),150);mini.fill();
 for(const side of [-1,1]){
  mini.fillStyle=side===1?'#465f37':'#765038';
  const z=side===1?17:-46,x=ridge.width*(1-Math.abs(z)/ridge.depth);
  mini.beginPath();mini.moveTo(pos(-x),pos(z));mini.lineTo(pos(x),pos(z));mini.lineTo(150,pos(side*ridge.depth));mini.fill()
 }
 mini.fillStyle='#e8bc72';for(const r of ridge.ramps)for(let z=ridge.crest;z<=ridge.foot;z++){const w=passWidth(r,z)*ridge.scale;mini.fillRect(pos(passX(r,z))-w,pos(z),2*w,2)}
 mini.fillStyle='#ffe678';mini.font='bold 18px Segoe UI';mini.fillText('H',143,pos(ridge.pad.z+3));
}
function ridgePins(){
 if(!phase)return;
 for(const g of ridge.groups)if(!g.found)contactPin(g.p);
 for(const u of units)if(u.enemy&&u.tank&&alive(u))contactPin(u.p,true,3.7);
 if(!ridge.radio)contactPin(ridge.sentry.p,true);
 const [x,y]=at(ridge.pad,3.6);
 if(x>74&&x<width-74&&y>120&&y<height-114)pin(ridge.pad,'HELIPAD')
}
// Practice lanes use the campaign units and weapons. Only the targets and
// their timers live here. The medic's patient never joins the selectable team.
const lanes=['Rifleman','Gunner','Medic','Commander','Behemoth'];
const trainees=[],targets=[];
let rangeVisitors,patient,rangeBank=0;
// The range is viewed from +X. Negative Z is the right-hand column.
const drills=[
 // Each roster entry is [lateral offset, depth, optional role, starting HP].
 {name:'Cover',matched:true,x:-51,z:-29,walls:[[0,.5,4.6]],red:[[0,5.4]],blue:[[0,-4.3]],
  tip:'Cover is extremely important to surviving fights. Send your unit behind cover and engage the enemy. To see the difference, reset and engage in the open.'},
 {name:'Grenades',x:-34,z:-29,walls:[[0,0,6,1.86]],red:[[0,3.1]],blue:[[-1.05,-2.88],[0,-2.88],[1.05,-2.88]],mark:[0,-2.88],
  tip:'Press G and click the gold ring behind the wall. Rotate with Q or E for a clear view.'},
 {name:'Flanking',x:-17,z:-29,walls:[[0,-2,3.4,1.07],[-2,3,3.4,.98],[1.65,.4,2.8,2.1],[3.86,-2.8,.5,.94,3.4]],red:[[-2,3.64,'gunner'],[2.4,2.4]],blue:[[0,-2.64,'gunner']],mark:[4.5,-2.8],
  tip:'Engage the enemy gunner with your machine gunner at the low wall. When he fires back, send your rifleman around the tall wall to the gold ring.'},
 {name:'Overwatch',x:0,z:-29,walls:[[-3.85,0,3.1,2.2],[3.85,0,3.1,2.2]],red:[[0,4]],blue:[[-5,-3]],
  tip:'Press O for Overwatch! You’ll hold position and react faster, ready to catch approaching enemies off guard. Crouching improves your accuracy and makes you a smaller target.'},
 {name:'Extraction',x:17,z:-29,walls:[[-3,3,4,2.3],[2,1,3]],red:[[-1,-.8,'rifle',38],[2,1.64],[-3,5,'medic']],blue:[[-2,-5],[2,-5]],mark:[-3,4.8],
  tip:'Moving the wounded rifleman starts the fight. Get him behind the tall wall to the medic. Hold the low wall with his teammate.'},
 {name:'Suppression',x:34,z:-29,walls:[[-2,3,3.4],[2,-2.5,3.4],[0,-5.2,4.4,.96]],red:[[-2,3.64,'gunner'],[2,5.55]],blue:[[-.55,-5.84,'gunner'],[.55,-5.84,'gunner']],mark:[2,-1.86],
  tip:'Start drill. Let the machine gunner pin both enemies, then move your rifleman to the gold ring while they’re suppressed.'},
 {name:'Armor',x:51,z:-29,walls:[],red:[[0,1,'tank'],[-tkSide(.72),tkEnd(3.48)],[tkSide(.72),tkEnd(3.48)],[0,tkEnd(3.96)]],blue:[[-.7,-25,'gunner'],[.7,-25,'gunner']],mark:[0,-18],length:25,
  tip:'Move the tank to gold. The outside pair can fire on the move. Stop for better accuracy. The middle rifleman stays down. Move him out to fight. Right-click the tank to rejoin.'},
 {name:'Breach',x:-17,z:-49,walls:[[0,0,5,1.86]],red:[[-1,5],[3,6,'tank']],blue:[[0,-4]],mark:[0,1],
  tip:'Select the tank, hold Ctrl and right-click the wall to destroy it. Or select the rifleman, press G and click the gold ring. Take out the exposed guard.'},
 {name:'Tank test',manual:true,x:40,z:8,walls:[],
  red:[[-5,5,'tank'],[-2.6,2,'rifle'],[-1.3,2,'gunner'],[0,2,'medic'],[1.3,2,'commander'],[2.6,2,'scout'],[3.9,2,'engineer'],[5.2,2,'bazooka']],blue:[[0,-4,'tank']],
  tip:'Select one or more shooters and right-click the passive tank. Reset to compare.'},
 {name:'Splash',manual:true,x:55,z:8,walls:[],red:[[0,5,'tank']],
  blue:Array.from({length:9},(_,i)=>[(i%3-1)*.94,-4+(Math.floor(i/3)-1)*.94]),
  tip:'Right-click a rifleman or fire one salvo at the center. Reset to restore the formation.'},
 {name:'AT splash',manual:true,x:70,z:8,walls:[],red:[[0,5,'bazooka']],
  blue:Array.from({length:9},(_,i)=>[(i%3-1)*.94,-4+(Math.floor(i/3)-1)*.94]),
  // One bay of sandbags beside the group takes the near miss.
  build:d=>d.props.push(...roadside(d.x+2.05,d.z-3.6,1.48,.58,.94).row),
  tip:'Right-click a rifleman for a direct hit. Near miss hits the sandbags beside them. Reset to restore the formation.'}
];
// Both trials use the same firing positions. Only the wall changes.
function coverTrial(covered){
 const d=drills[0];
 openDrill(d,true);
 const [red,blue]=d.units,wall=d.props[0];
 const slot=slots.find(s=>s.b===wall&&!s.out&&s.normal.z===1);
 red.p.copy(slot.p);blue.p.x=red.p.x;
 if(covered)red.slot=slot;
 else setBroken(wall,true,true);
 for(const u of d.units)pose(u,null,false,.32);
 startDrill(d)
}
function startDrill(d){
 if(d.started)return;
 d.started=true;d.time=clock;
 if(d.matched)for(const u of d.units){
  u.cd=0;u.firstShot=null
 }
 if(d===drills[5]&&activeDrill===d&&!tutorial)select([d.units[1]]);
 if(d===drills[5]&&tutorial)d.duel=true;
 if(d===drills[3]){
  const patrol=d.units.find(u=>u.enemy);
  patrol.path=[V(d.x+5,d.z-3),V(d.x-5,d.z-3)]
 }
 refresh()
}
function drillResult(d){
 if(d.steps)return penBrief(d);
 const red=d.units.filter(u=>!u.enemy),blue=d.units.filter(u=>u.enemy);
 if(d===drills[7])return !d.props[0].destroyed?d.tip:alive(blue[0])?'Breach open! Take out the exposed guard.':'Guard down. Reset to repeat.';
 if(d===zoo)return zooCount();
 if(d.result)return d.result();
 if(d.manual){
  const hp=blue.reduce((n,u)=>n+Math.max(u.hp,0),0),loss=blue.reduce((n,u)=>n+u.max,0)-hp;
  if(!d.started)return d.tip;
  if(d===drills[9]||d===drills[10])return blue.filter(u=>!alive(u)).length+' down · '+blue.filter(u=>alive(u)&&u.hp<u.max).length+' wounded · '+loss+' damage. Reset '+d.name+' to repeat.';
  return hp+' / '+blue[0].max+' HP · '+loss+' damage · '+(hp?'Elapsed ':'Destroyed in ')+((d.finish??clock)-d.time).toFixed(2)+' s'
 }
 if(d.matched&&d.started){
  const r=red[0],b=blue[0];
  const title=!alive(r)&&!alive(b)?'Draw':!alive(r)?'SSF wins':!alive(b)?'Texans win':r.sheltered?'Behind cover':'In the open';
  const lead=r.firstShot==null&&b.firstShot==null?'Nobody has fired yet.':r.firstShot===b.firstShot?'Simultaneous first shots.':(r.firstShot??Infinity)<(b.firstShot??Infinity)?'Texans fired first.':'SSF fired first.';
  return title+'   |   Texans '+Math.max(0,r.hp)+' HP   /   SSF '+Math.max(0,b.hp)+' HP. '+lead
 }
 if(!red.some(alive))return 'Team down. Reset to repeat.';
 if(d===drills[5]&&d.started){
  const runner=red[1];
  if(!alive(runner))return 'Rifleman down. Reset and wait for covering fire.';
  if(d.boundHP!=null)return 'Forward cover reached with '+d.boundHP+' HP. '+(d.coveredBound?'Good use of suppression!':'Reset and try moving under suppressing fire.');
  if(red[0].holdFire)return 'MG holding fire. Move to the gold ring to test an unsupported crossing.';
  if(!blue.some(alive))return 'Lane clear. Move the rifleman to the gold ring.';
  if(blue.filter(alive).every(suppressed))return 'Move now! Right-click the gold ring with the rifleman.';
  return 'Watch for Suppressed above both enemies, then move the rifleman to gold.'
 }
 if(d===drills[4]&&red[0].hp<=0)return 'Wounded rifleman down. Reset to retry.';
 if(d===drills[4]&&red[0].healed)return 'Rifleman treated. Keep the squad together.';
 if(d===drills[3]&&d.started&&alive(blue[0])&&!blue[0].path.length)return 'Patrol escaped. Reset and try Overwatch.';
 if(d===drills[3]&&d.first!=null)return 'First shot after '+d.first.toFixed(2)+' s of contact. Reset to compare.';
 if(!blue.some(alive))return 'Clear. Team HP '+red.reduce((n,u)=>n+Math.max(0,u.hp),0)+' / '+red.reduce((n,u)=>n+u.max,0)+'. Reset to repeat.';

 return d.tip
}
let activeDrill=null;
function trainingGround(){
 penCenter.x=-26;penCenter.z=-6;
 drills[0].walls=[[1.5,.5,3,.94],[-1.5,.5,3,1.86]];
 drills[0].red[0][0]=drills[0].blue[0][0]=1.5;
 // One gunner across the lane, with a low wall on his flank to rush.
 Object.assign(drills[5],{walls:[[-2,3,3.4],[2.7,-5.4,.5,.94,3],[-1.5,-5.2,3,.96]],blue:[[-1.5,-5.84,'gunner']],mark:[3.35,-5.4]});
 ground.visible=false;scene.background=new T.Color(0x322b28);
 // Keep the old range floor and its camera apron out of training.
 for(const s of [-1,1]){
  blocks.push({x:s*62,z:-29,w:6,d:70,h:.1,natural:true});
  blocks.push({x:0,z:-29+s*32,w:126,d:4,h:.1,natural:true})
 }
 for(const x of [-51,-40,-29])baseMission().barracks(x,-54);
 cabin(-14,-54,9,5,0xb59b73,'QUARTERMASTER',0x635744);
 for(const x of [-20,-7,0,7]){
  const truck=cargoTruck(true);truck.position.set(x,0,-46);
  blocks.push({x,z:-49.4,w:2.45,d:6.9,h:2.52});
  fieldProp('crate',x+2,-46)
 }
 for(const x of [15,22])harborMission().container(x,-51,0x776748,x===15?2:1);
 for(const x of [-52,-41,-30])fieldProp('drum',x,-50);
 for(const [i,d] of course.entries()){
  if(i){d.x=basics.x+i*13;d.z=-29}

  for(const side of [-1,1])prop(d.x+side*4,-19,.027,4,.11,.022,0xffc76a);
  if(d.x!==penCenter.x){
   for(const side of [-1,1])for(let j=0;j<8;j++)prop(d.x+side*3,-13+j,.026,.08,.55,.022,ivory);
   prop(d.x,-13,.029,5.9,.1,.02,0xffda6a)
  }
 }
 dressRange(({outcrop,cactus,pear,scrub,add,roll})=>{
  function rim(x,z){
   outcrop(x,z,1+roll()*1.6);scrub(x+1.6,z-.5,1.3);
   if(roll()<.62)cactus(x-1.3,z+.5,1.9+roll()*2.6);else pear(x-1.2,z+.6,1.4)
  }
  for(let x=-60;x<=60;x+=4){
   rim(x,1+roll()*2);rim(x,-59-roll()*1.5)
  }
  for(const s of [-1,1])for(let z=-56;z<=0;z+=4)rim(60*s,z);
  for(const x of [29,49])for(let z=-45;z>=-54;z-=4)rim(x,z);
  for(const side of [-1,1])for(let i=0;i<=78;i++){
   const x=i*1.58-61.62,r=3.15+roll()*1.9;
   add(rock,i%2?0x9a583c:0xb47450,x,-29+side*(31+roll()),.47,r,4.65,1.9+roll()*2,0,roll()*3);
   if(i%2===0)add(rock,0xa65c3f,side*(60.6+roll()),x*.51-29,.5,4.8,r,1.6+roll()*2,0,roll()*3)
  }
  for(let i=0;i<1500;i++){
   const x=roll()*118-59,z=-roll()*39,r=.026+roll()*.108;
   add(rock,i%2?0xb3754c:0xc88957,x,z,.025,r*1.3,r,r*.72)
  }
  for(let x=-45.5;x<55;x+=13){

   if(Math.abs(x-penCenter.x)>7)rim(x,-8)
  }
 });
 for(const x of [-45,6,29,54])hollowSaguaro(x,-3,Math.PI,1);
 focus.copy(V(-53,-15));zoom=17;angle=goalAngle=Math.PI/2;camera()
}
let penSand;
function buildDrills(){
 // Reuse the sand grain before range-specific markings are painted.
 const tile=document.createElement('canvas');tile.width=tile.height=1024;
 const paint=tile.getContext('2d');paint.drawImage(dirt,0,0,892,892,0,0,1024,1024);
 for(let j=0;j<23000;j++){
  paint.fillStyle=j%2?'#69402735':'#ffd5774f';
  paint.fillRect(rand()*1024,rand()*1024,rand()*7,rand()*3)
 }
 const surface=new T.CanvasTexture(tile);surface.encoding=T.sRGBEncoding;
 surface.wrapS=surface.wrapT=T.RepeatWrapping;surface.repeat.set(7,2.2);surface.anisotropy=4;
 penSand=surface.clone();penSand.repeat.set(1.3,1.2);penSand.needsUpdate=true;
 if(!tutorial){
 const desert=surface.clone();desert.repeat.set(16,16);desert.needsUpdate=true;
 const surround=new T.Mesh(new T.PlaneGeometry(420,420),new T.MeshStandardMaterial({map:desert,color:0xbca489}));
 surround.position.y=-.07;surround.rotation.x=-Math.PI/2;surround.receiveShadow=true;scene.add(surround);
 }
 const pad=new T.Mesh(new T.PlaneGeometry(tutorial?124:122,tutorial?64:44),new T.MeshStandardMaterial({map:surface}));
 pad.position.set(0,.003,tutorial?-29:-41);pad.rotation.x=-Math.PI/2;pad.receiveShadow=true;scene.add(pad);
 if(tutorial)trainingGround();
 for(const d of tutorial?course:drills){
  d.units=[];d.props=[];
  const {x,z}=d;
  if(!tutorial&&z===-29){
  for(let i=0;i<17;i++){
   const r=.35+rand()*1.36,m=prop(x+rand()*16-8,z-33-rand()*2,r*.2,r*1.5,r,r*.86,i%2?0xbe7952:0x9d5635,rock);m.rotation.y=rand()*6;
   destructible({x:m.position.x,z:m.position.z,w:r*1.22,d:r*1.15,h:r*.62},'stone',[m])
  }

  }
  const half=tutorial?5.85:d.half||(d.manual?6.6:7.3);
  const back=z-(d.length?28:d.deep||8),front=z+8;
  if(d.manual||d.steps){
   const map=d.half?penSand.clone():penSand;if(d.half){map.repeat.set(half*.255,(front-back)*.128);map.needsUpdate=true}
   const sand=new T.Mesh(new T.PlaneGeometry(half*2,front-back),new T.MeshStandardMaterial({map}));
   sand.rotation.x=-Math.PI/2;sand.position.set(x,.008,(front+back)/2);sand.receiveShadow=true;scene.add(sand)
  }
  const fence=new T.Group();scene.add(fence);
  lowFence(fence,x,back,half*2,true);
  for(const side of [-1,1]){
   lowFence(fence,x+side*half,(front+back)/2,front-back,false);
   lowFence(fence,x+side*(half+2)/2,front,half-2,true)
  }
  batchParts(fence);
  for(const [dx,dz,w,h,depth=.5] of d.walls)d.props.push(wall(x+dx,z+dz,w,depth,h));
  if(d!==basics)for(let j=0;j<5;j++)prop(x-2+j,z+4.9,.016,.88,.09,.021,0xffe08b);
  if(d.mark){
   const mark=ring(d===drills[2]?.72:1.2,0xffb129);mark.position.set(x+d.mark[0],.04,z+d.mark[1])
  }
  for(const [dx,dz] of d.rings||[])ring(1.2,0xffb129).position.set(x+dx,.04,z+dz);
  d.build?.(d)
 }
}
function clearDrill(d){
 if(d.steps)resetPenSteps(d);
 clearCases(d);
 for(let i=pickups.length-1;i>=0;i--)if(pickups[i].station===d){
  const {m,marker}=pickups.splice(i,1)[0];scene.remove(m,marker);marker.geometry.dispose();marker.material.dispose()
 }
 for(let i=butts.length-1;i>=0;i--)if(butts[i].station===d){scene.remove(butts[i].m);butts.splice(i,1)}
 for(const b of d.props)setBroken(b,false);
 if(d.guide)d.guide.line=null;
 for(const [key,call] of nearbyCalls)if(call.station===d)nearbyCalls.delete(key);
 if(thrower?.station===d)endThrow(thrower);
 for(const list of [shots,effects])for(let i=list.length-1;i>=0;i--){
  const e=list[i];
  if(e.u?.station!==d&&e.station!==d&&e.wreck?.station!==d)continue;
  if(list===effects)retireEffect(e);else scene.remove(e.m);list.splice(i,1)
 }
 for(const u of d.units){
  clearHandset(u);scene.remove(u.root,u.circle);if(u.drop)scene.remove(u.carbine);
  u.circle.geometry.dispose();u.circle.material.dispose();
  if(u.tank)for(const track of u.tracks)track.dispose?.();
  if(u.enemy)u.model.traverse(m=>{if(m.isSkinnedMesh)m.material.dispose()});
  if(units.includes(u))units.splice(units.indexOf(u),1)
 }
 d.units=[];d.started=d.inCover=false;d.finish=null;d.first=d.contact=d.boundHP=null;d.moveNow=d.coveredBound=d.ordered=d.duel=d.lost=d.mopUp=false
}
function drillCamera(d){
 if(tutorial)return rangeView(V(d.x-1,d.z+(d.length?-8:1)),Math.max(17,(d.length?48:30)*height/width),d===drills[0]?2.36:Math.PI/2);
 rangeView(V(d.x,d.z-(d.length?d.length/2-3:d.deep?3:0)),Math.max(d.deep?25:16,(d.length?d.length+17:d.view||22)*height/width),d.yaw??Math.PI/2)
}
function openDrill(d,reset=false){
 // Queueing left on from another pen would swallow every order in this one.
 if(planMode&&(reset||d!==activeDrill))togglePlan();
 if(reset)clearDrill(d);
 activeDrill=d;if(!d.manual)penMenu=!!d.steps;
 populateDrill(d);
 drillCamera(d);select(tutorial||d.steps?[]:d.units.filter(u=>!u.enemy&&alive(u)))
}
function populateDrill(d){
 if(!d.units.length){
  d.restock?.();
  for(const enemy of [false,true])for(const [dx,dz,role='rifle',hp] of enemy?d.blue:d.red){
   const x=d.x+dx,z=d.z+dz;
   const u=role==='tank'?behemoth(x,z,enemy):kit(spawn(soldierAsset.scene,soldierAsset.animations,x,z,enemy,false,false,role),role);
   Object.assign(u,{station:d,max:u.tank?u.hp:infantryHP(role),post:enemy||!!d.matched,selected:false});
   if(d.manual&&enemy)u.holdFire=true;
   u.hp=hp||u.max;
   u.root.rotation.y=(enemy?0:Math.PI)-(u.tank?0:.59);
   if(!u.tank)u.slot=slots.find(s=>D(s.p,u.p)<.19);
   if(d===drills[5]&&!enemy)u.watch=false;
   if(d===drills[6]&&!enemy&&!u.tank){
    if(tutorial)u.p.set(x+dx*2,0,z+1.8);
    else u.slot=rearSlot(d.units[0],-Math.sign(dx))
   }
   d.units.push(u);if(!u.tank)pose(u,null,false,.32)
  }
 }
}
// Keep the active station reachable even when the starting line is off screen.
function drillLabels(click){
 if(!tutorial&&neighborLabels(click))return true;
 if(!tutorial&&!click)zooLabels();
 // The drill in progress keeps its place. Its neighbors give way.
 let mine;
 for(const d of tutorial?[...new Set([live||course[0],...course])]:drills){
  const [sx,sy]=tutorial?at(V(d.x+5,d.z+6.5)):at(V(d.x,d.z+8.7));
  const pinned=tutorial?d===live:d===activeDrill;
  // The zoo's stays between the names on its front fence, or right above the panel. Any higher and it would cover the pond.
  const wide=pinned&&d===zoo;
  const x=pinned?clamp(sx-(wide?0:79),86,width*.5):sx-79;
  const y=pinned?clamp(sy,Math.min(208,height*.45),wide?$('rangeTools').getBoundingClientRect().top-16:Math.max(height*.46,height*.72-74)):sy;
  if(!pinned&&(x<74||x>width-74||y<14||y>height-14))continue;
  if(tutorial){if(pinned)mine={x,y};else if(mine&&Math.abs(mine.x-x)<156&&Math.abs(mine.y-y)<30)continue}
  if(click){
   if(Math.abs(click.y-y)>14||click.x<x-74||click.x>x+74)continue;
   if(tutorial){
    if(click.x<=x+16&&d===live)return false;
    beginDrill(d,click.x>x+16)
   }else openDrill(d,click.x>x+16);
   return true
  }
  ctx.save();ctx.textAlign='center';ctx.font='bold 12px Segoe UI';
  ctx.fillStyle='#19201cf5';ctx.fillRect(x-74,y-13,90,26);
  ctx.fillStyle='#ffb457';ctx.fillRect(x+16,y-13,58,26);
  ctx.fillStyle='#fff1ca';ctx.fillText((d.steps&&d.done?'✓ ':'')+d.name,x-29,y+4,86);
  ctx.fillStyle='#251e13';ctx.fillText('Reset',x+45,y+4);ctx.restore()
 }
 return false
}
let penMenu=false;
function stationButtons(button){
 // The two sets of pens take turns on the panel, so that it fits a small window.
 button('Control pens',()=>{penMenu=!penMenu;refresh()},penMenu);
 for(const d of drills.filter(d=>!d.manual&&!!d.steps===penMenu)){
  button(d.name,()=>openDrill(d),d===activeDrill);
  if(d===activeDrill)button('Reset '+d.name,()=>openDrill(d,true))
 }
 if(!activeDrill)return false;
 if(activeDrill.matched){
  button('In the open',()=>coverTrial(false));
  button('Behind cover',()=>coverTrial(true))
 }
 if(activeDrill===drills[5]){
  const mg=activeDrill.units[0];
  button(mg.holdFire?'MG resume fire':'MG hold fire',()=>{
   mg.holdFire=!mg.holdFire;mg.focus=null;refresh()
  },!!mg.holdFire)
 }
 if(activeDrill.blast)for(const wide of [false,true])button(wide?'Blast spread out':'Blast bunched up',()=>blastTrial(activeDrill,wide));
 if(activeDrill===drills[9]||activeDrill===drills[10])button(activeDrill===drills[9]?'Fire one salvo':'Direct hit',()=>{
  const d=activeDrill,t=d.units[5];
  if(!alive(t))return say('Reset '+d.name+' for a fresh group.');
  select([d.units[0]]);order(t.p,t,false)
 });
 if(activeDrill===drills[10])button('Near miss',()=>{
  const d=activeDrill,[b]=d.props,u=d.units[0];
  if(b.destroyed)return say('Reset '+d.name+' to put the sandbags back.');
  select([u]);forceOrder([u],{ground:true,b,hp:1,p:groundV(b.x,b.z),aimHeight:.5});startDrill(d)
 });
 if(activeDrill===drills[8])button('Fire selected',()=>{
  const tank=activeDrill.units.at(-1);
  if(alive(tank))order(tank.p,tank,false)
 });
 if(!activeDrill.manual&&!activeDrill.steps&&![drills[3],drills[4],drills[7]].includes(activeDrill)&&!activeDrill.started&&activeDrill.units.some(u=>u.enemy&&alive(u)))button('Start drill',()=>startDrill(activeDrill),true);
 button('Overview',()=>{activeDrill=null;select([]);rangeOverview()});
 return true
}
// A wide screen has room to slide the pens clear of the panels.
const rangeOverview=()=>width>1.5*height?rangeView(V(14,30),144,Math.PI/2):rangeView(V(3,-3),Math.max(112,116*height/width),Math.PI/2);
function drillBrief(){
 if(tutorial)return '';
 const d=activeDrill;
 if(!d&&D(focus,flockPen)<6)return 'Awebo pen · Right-click inside to send in a visitor. The birds are harmless.';
 if(!d&&D(focus,penCenter)<6)return 'Snake pen   ·   Q / E orbit   ·   Wheel to zoom   ·   Use 0.25× to study a coil.';
 if(!d&&rangeBank===2)return 'Scout • 26 m sight, 15 m fire, 5-round DMR. Engineer • Service restores armor and grenades within 4 m every 24 s. Demolitions Expert • Bomb suit shrugs off most of a blast. Slow reload, strongest against rear armor.';
 if(!d&&zoom>=38)return 'Click a station name to visit, or Reset for a fresh team.';
 if(!d)return 'Fire lane or Fire 10x to shoot. Click a gold Instructor on the right for a drill. Scroll or use Overview to see them all.';
 return drillResult(d)
}
function buildRange(){
 if(options.has("portrait"))return;
 const originalSeed=seed;buildDrills();seed=originalSeed
 if(tutorial)return;
 const before=scene.children.length;dressRange();fusePlots(scene.children.slice(before).filter(m=>m.geometry===box));
 if(!options.has("portrait")){
  picket(54,-17,10);
  penFence(flockPen);
  const litter=new T.Group();scene.add(litter);
  for(let i=0;i<110;i++){
   const x=Math.sin(i*13.17)*4.58,z=Math.cos(i*4.04)*4.16;
   prop(flockPen.x+x,flockPen.z+z,.016,.026,.14,.012,i%2?0xe2b565:0xad773c,box,litter).rotation.y=i*1.75
  }
  batchParts(litter);
  const flock={center:flockPen,positions:[],voices:[],defenders:0,quietUntil:0};
  for(let i=0;i<12;i++){
   const a=i*2.4,r=1.05+i*.216;
   flockPen.birds.push(ptarmigan(flockPen.x+r*Math.sin(a),flockPen.z+r*Math.cos(a),flock))
  }
 }
 focus.set(-17,0,-14);zoom=Math.max(32,53*height/width);angle=goalAngle=Math.PI/2;camera();
 for(let i=0;i<=10;i++){
  const x=(i-5)*5.8;
  for(let j=-6;j<=6;j++)prop(x,j,.012,.046,.52,.015,0xf9d994);
  for(const z of [-6.7,6.7]){
   prop(x,z,.33,.14,.14,.66,iron);
   prop(x,z,.58,.15,.15,.12,ivory)
  }
 }
 for(let i=0;i<10;i++){
  const x=(i-4.5)*5.8;
  prop(x,2.05,.013,4.45,.09,.021,0xffde91);
  for(const side of [-1,1])prop(x+side*2.19,2.33,.013,.09,.64,.021,0xffde91)
 }
 for(const x of [33.5,38.5,43.5,48.5]){
  for(let j=0;j<9;j++)prop(x,-10-j,.02,.07,.46,.018,ivory);
  prop(x,-19,.42,.16,.16,.84,iron);prop(x,-19,.83,.21,.21,.21,red)
 }
 for(const x of [36,41,46])prop(x,-11,.021,4,.09,.018,0xffdb73);
 rails.push({rail:true,x:0,z:-7.7,w:63,d:.84,h:.97});
 for(let i=-31;i<=31;i++){
  prop(i,-7.7,.39,.99,.83,.8,0x73543a);
  prop(i,-7.7,.88,.96,.84,.18,i%2?0xf1b445:0x322d29)
 }
}
function rangeDummy(x,z,heal=false){
 const root=new T.Group(),model=new T.Group();
 scene.add(root);root.position.set(x,0,z);root.add(model);
 const unit={root,model,p:root.position,hp:100,max:100,enemy:!heal,dummy:true,heal,resetAt:heal?3:0};
 const part=(y,w,h,d,c)=>prop(0,0,y,w,d,h,c,box,model);
 prop(0,0,.07,.76,.53,.14,iron,box,root);
 part(.42,.135,.75,.14,iron);part(.995,.66,.77,.105,0x55372a);
 part(1.52,.37,.36,.111,0x55372a);
 for(const s of [-1,1]){
  prop(0,s*.061,1,.595,.024,.70,ivory,box,model);
  prop(0,s*.061,1.52,.314,.024,.308,ivory,box,model);
  if(heal){
   for(const [w,h] of [[.43,.14],[.14,.43]])prop(0,s*.083,1,w,.021,h,0x0c9167,box,model)
  }else{
   for(const [i,r] of [.51,.36,.23,.1].entries())
    prop(0,s*(.086+i*.015),1,r,r,.016,i%2?ivory:0xb52620,pole,model).rotation.x=Math.PI/2
  }
 }
 units.push(unit);return unit
}
// Normal targets occupy the first row of slots, endurance targets the second.
function laneIndex(lane,heavy=false){
 return lane>=10?lane+10+(heavy?3:0):lane+(heavy?10:0)
}
function laneTarget(slot){
 if(slot>=20){
  const lane=10+(slot-20)%3,heavy=slot>=23;
  const d=rangeDummy(trainees[lane].p.x+(heavy?1:-1),heavy?-18.6:-16.5);
  d.lane=lane;d.targetSlot=slot;d.endurance=heavy;if(heavy)d.max=d.hp=1000;return d
 }
 const i=slot%10,heavy=slot>=10,role=trainees[i].role;
 const side=heavy?1:-1;
 const x=(i-4.5)*5.8+side*(role==='tank'?tkSide(1.35):1.06);
 // Keep both boards in pistol range and separate the tanks by more than a blast radius.
 const z=role==='medic'?(heavy?-2.72:-1.62):role==='tank'?(heavy?-5.52:-1.52):heavy?-5.24:-3.54;
 const d=i<5?rangeDummy(x,z):rangeBlue(i,x,z);
 d.lane=i;d.targetSlot=slot;d.endurance=heavy;
 if(heavy)d.hp=d.max=d.max*10;
 return d
}
function rangeBlue(i,x,z){
 const v=i===9?behemoth(x,z,true):kit(spawn(soldierAsset.scene,soldierAsset.animations,x,z,true,false,false,'rifle'),'rifle');
 v.rangeBlue=true;v.post=true;v.selected=false;v.max=v.hp;v.root.rotation.y=v.tank?0:-.59;
 return v
}
const rangeRemains=[];
function resetBlue(v){
 for(let i=effects.length-1;i>=0;i--)if(effects[i].wreck===v){retireEffect(effects[i]);effects.splice(i,1)}
 // Retain the old pose while a new target takes its place.
 scene.remove(v.circle);v.circle.geometry.dispose();v.circle.material.dispose();
 if(!v.shattered)rangeRemains.push(v);
 units.splice(units.indexOf(v),1);
 targets[v.targetSlot]=laneTarget(v.targetSlot)
}
function stopLane(d,delay){
 d.resetAt=clock+delay;
 for(const u of trainees)if(u.focus===d){
  u.focus=u.aware=null;u.path=[]
 }
}
function showBank(n){
 activeDrill=null;
 if(n===2){select(trainees.slice(10));rangeView(V(41,-14),19,Math.PI/2);return}
 rangeBank=n;rangeView(V(n?14.5:-14.5,-.45),Math.max(25,23*height/width),Math.PI/2);
 select(trainees.slice(n*5,n*5+5))
}
// Instructors use the soldier rig but stay outside combat, selection and AI.
function rangeInstructor(d){
 const u=spawn(soldierAsset.scene,soldierAsset.animations,d.x+(tutorial?(d===basics?-2:0):4.6),d.z+(tutorial?10.5:6.95));
 units.pop();scene.remove(u.circle);u.circle.geometry.dispose();u.circle.material.dispose();
 u.root.rotation.y=1.16;u.selected=false;u.carbine.visible=false;
 u.mixer.setTime(.37);
 u.actor=true;u.kneel=0;u.seed=d.x*.73+45;u.role="instructor";
 instructorKit(u);instructorIdle(u,.2);
 const ringMarker=ring(.62,0xffc74f);ringMarker.position.copy(u.p);ringMarker.position.y=.048;
 return u
}
function instructorAt(x,y){
 // In the range, a soldier standing by the instructor is the one being clicked.
 if(tutorial?!expectedStaff():friendAt(x,y))return;
 for(const d of tutorial?course:drills){
  const u=d.guide;
  if(!u)continue;
  const [a,b]=at(u.p,2.34);
  if(near(u,x,y)||Math.abs(x-a)<(zoom>36?14:48)&&Math.abs(y-b)<13)return d
 }
}
function briefDrill(d){
 if(tutorial){
  if(d!==expectedStaff())return;
  else if(passed)nextLesson();
  else reportToStaff();
  return
 }
 openDrill(d);
 const words=kids?d.tip.replace('rifleman','teammate').replace('rifles','team'):d.tip;
 instructorLine(d,words,9)
}
const said=[];
function instructorLine(d,words,seconds){
 d.guide.briefAt=clock;
 if(!tutorial)return speak(d.guide,words,seconds);
 // The newest instruction and the one before it. A finished drill leaves its last word.
 const log=$('sergeant'),text=foeText(words);
 if(log.speaker!==d.guide||seconds==='last')said.length=0;
 log.speaker=d.guide;
 if(said.at(-1)===text)return;
 said.push(text);if(said.length>2)said.shift();
 log.replaceChildren(...said.map((line,i)=>{
  const div=document.createElement('div');div.textContent=line;div.className=i<said.length-1?'past':'';return div
 }))
}
// Make the floating drill labels and the range target's HP plate actionable too.
function basicOrderAt(x,y){
 if(live!==basics||basics.done||!basics.stage||!ridge.hero.selected)return;
 const d=basics.target;
 for(const [p,target,shown] of [[d.p,d,!shotDone],[practiceMark.position,null,practiceMark.visible],[exitMark.position,null,shotDone||ridge.hero.orders?.length]]){
  const [a,b]=pinPosition(p);
  const [cx,cy]=at(p,1.94),bottom=at(p)[1];
  if(shown&&Math.abs(a-x)<69&&y>b-14&&y<b+21||
     target&&alive(target)&&Math.abs(cx-x)<Math.max(28,.52*height/zoom)&&y>cy-13&&y<bottom+7||
     !target&&(shown||p===exitMark.position)&&Math.abs(cx-x)<height/zoom&&Math.abs(bottom-y)<.65*height/zoom)return {p,target}
 }
}
function instructorLabels(){
 if(tutorial){
  const step=nextClick();if(step&&!paused&&!insert){clickArrow(step);if(step.also)clickArrow(step.also)}
  const guide=(expectedStaff()||staff()).guide;
  const log=$('sergeant');
  if(log.childElementCount){
   const [x,y]=at(log.speaker.p,2.35),half=log.offsetWidth/2;
   const brief=$('brief').getBoundingClientRect(),controls=$('top').getBoundingClientRect();
   const center=clamp(x,half+6,width-half-6);
   const clearance=c=>Math.max(2,c-half<brief.right?brief.bottom:0,c+half>controls.left?controls.bottom:0)+6;
   const dock=x<20||x>width-20||y>height||y-18-log.offsetHeight<clearance(center);
   log.classList.toggle('docked',dock);
   const dockX=Math.min(width-half-6,Math.max(width/2,brief.right+half+6));
   log.style.setProperty('--arrow',(x-center)+'px');
   log.style.left=(dock?dockX:center)+'px';log.style.top=(dock?clearance(dockX):y-18)+'px'
  }
  if(guide.calling)pin(guide.p,'Over here!');
  else if(step?.at!==guide&&(!log.childElementCount||guide!==log.speaker))pin(guide.p,expectedStaff()?'REPORT HERE':'SERGEANT');
  return
 }
 penGuide();
 for(const d of drills){
  if(!d.guide||d.guide.line?.until>clock)continue;
  const [x,y]=at(d.guide.p,2.34);
  if(x<0||x>width||y<0||y>height)continue;
  const small=zoom>36,w=small?22:96;
  ctx.save();ctx.textAlign='center';ctx.font='bold 12px Segoe UI';
  ctx.fillStyle='#ffc455';ctx.fillRect(x-w/2,y-11,w,22);ctx.fillStyle='#241909';
  ctx.fillText(small?'?':'?  Instructor',x,y+4);ctx.restore()
 }
}
function newTrainee(i,template,clips){
 const role=i>=10?['scout','engineer','bazooka'][i-10]:['rifle','gunner','medic','commander','tank'][i%5];
 const x=i>=10?36+5*(i-10):(i-4.5)*5.8;
 const u=role==='tank'?behemoth(x,4,false):kit(spawn(template,clips,x,i>=10?-10:4,false,false,false,role),role);
 if(!u.tank)u.max=u.hp=infantryHP(role);
 u.root.rotation.y=Math.PI-(u.tank?0:.59);
 u.watch=u.post=false;u.garrison=null;u.selected=false;u.lane=i;
 if(i===3)ridge.hero=u;
 return u
}
function restoreTrainee(u){
 if(u.tank)for(const track of u.tracks)track.dispose?.();
 scene.remove(u.circle);if(!u.shattered)rangeRemains.push(u);
 u.circle.geometry.dispose();u.circle.material.dispose();
 units.splice(units.indexOf(u),1);
 trainees[u.lane]=newTrainee(u.lane,soldierAsset.scene,soldierAsset.animations);
 refresh()
}
const neighbors=[];
function buildNeighbors(){
 const add=(name,make)=>{
  const i=neighbors.length,p=make(48+i%5*3,-15+Math.floor(i/5)*3.8);
  neighbors.push({name,root:p.root});
  return p
 };
 const people=[
  add('Ranch 1',(x,z)=>ranchHand(x,z,0xebe4d4)),
  add('Ranch 2',(x,z)=>ranchHand(x,z,0x93acb4,0x644436)),
  add('Ranch 3',(x,z)=>ranchHand(x,z,0xb5bda4,0x897566)),
  add('Ranch 4',(x,z)=>ranchHand(x,z,0xc4b697,0x574438)),
  add('Bus driver',(x,z)=>ranchHand(x,z,0x91a7ac,0x83736a,'driver')),
  add('Pilot',courierPilot),
  add('Conductor',(x,z)=>ranchHand(x,z,0xd9d3c2,0x604537,'conductor')),
  add('Freight hopper',(x,z)=>ranchHand(x,z,0x71808a,0xb3aba1,'hopper')),
  add('Dock lime',(x,z)=>ranchHand(x,z,0x374459,0x655239,'dock')),
  add('Dock orange',(x,z)=>ranchHand(x,z,0x374459,0x302523,'dock')),
  ...navyLooks.map((look,i)=>add(['Seaman','Signalman','Gun crew','Boatswain','Quartermaster','Navy officer'][i],(x,z)=>sailor(x,z,i)))
 ];
 return dt=>{
  for(const p of people)p.pose(clock,false,p.look.kind==='pilot'?null:'idle')
 }
}
function showNeighbors(){
 activeDrill=null;select([]);
 rangeView(V(54,-10.4,1),Math.max(17,20*height/width),0,44)
}
function neighborLabels(click){
 if(zoom>Math.max(21,20*height/width))return false;
 for(const {name,root} of neighbors){
  const p=root.position,[x,y]=at(p,2.18);
  if(x<0||x>width||y<0||y>height)continue;
  const w=8+name.length*3.7;
  if(click){
   if(Math.abs(click.x-x)>w||Math.abs(click.y-y)>11)continue;
   rangeView(V(p.x,p.z,1.08),3.55,.32,15);
   return true
  }
  ctx.save();ctx.font='bold 12px Segoe UI';ctx.textAlign='center';
  ctx.fillStyle='#19201cef';ctx.fillRect(x-w,y-11,2*w,22);
  ctx.fillStyle='#ffc455';ctx.fillText(name,x,y+4);ctx.restore()
 }
 return false
}
function deployRange(template,clips){
 if(tutorial){
  for(const d of course){
   if(d!==basics)populateDrill(d);
   d.guide=rangeInstructor(d);
   if(d.x!==penCenter.x)for(const dx of [-1.75,1.75]){
    const target=rangeDummy(d.x+dx,-5.6);target.root.rotation.y=.62;targets.push(target)
   }
  }
  const h=ridge.hero=kit(spawn(template,clips,-57,-17,false,false,false,'commander'),'commander');
  h.max=h.hp=180;
  function square(x,z,color){
   const g=new T.Group();scene.add(g);g.position.set(x,.055,z);g.visible=false;
   for(const side of [-1,1]){
    prop(side*1.15,0,0,.14,2.42,.03,color,box,g);
    prop(0,side*1.15,0,2.42,.14,.03,color,box,g)
   }
   return g
  }
  basics.target=rangeDummy(basics.x,-34);basics.target.root.rotation.y=1.15;targets.push(basics.target);
  practiceMark=square(basics.x,-25,0xffb129);
  exitMark=square(-49,-18,0x55ff82);
  basics.open=true;reportToStaff();return
 }
 if(options.has('portrait')){
  for(let i=0;i<5;i++)trainees.push(newTrainee(i,template,clips));
  return
 }
 for(let i=0;i<13;i++)trainees.push(newTrainee(i,template,clips));
 trainees[0].selected=true;
 for(let i=0;i<26;i++)targets.push(laneTarget(i));
 patient=rangeDummy(-14.5+2.03,2.98,true);
 if(!options.has("portrait")){
  const saved=seed;
  for(const d of drills){populateDrill(d);d.guide=rangeInstructor(d)}
  rangeVisitors=buildNeighbors();
  seed=saved;
  buildSoundRange(template,clips);creekCabinet(61,-4.2)
 }

}
function rangeTick(dt){
 penTick();
 if(activeDrill===drills[7]&&!activeDrill.started&&activeDrill.props[0].destroyed){
  startDrill(activeDrill);
  const guard=activeDrill.units.at(-1);
  if(alive(guard)){
   guard.cd=1.6;
   if(!tutorial)instructorLine(activeDrill,'He has no cover now! Fire through the gap!',3);
   // A wall brought down by a grenade opens the lane for the tank as well.
   const tank=activeDrill.units.find(u=>u.tank&&!u.enemy);
   if(tank&&alive(tank))tank.focus=guard
  }
 }
 if(tutorial)trainingTick();
 if(!tutorial)zooTick(dt);
 rangeVisitors?.(dt);soundRange?.tick(dt);arcade?.tick();
 if(flockPen.birds.length){
  const visitors=trainees.filter(u=>alive(u)&&!u.tank&&D(u.p,flockPen)<18);
  for(const bird of flockPen.birds)bird(dt,visitors)
 }
 const drill=drills[5];
 if(drill.started&&drill.boundHP==null){
  const runner=drill.units[1];

  if(drill.ordered&&alive(runner)&&runner.sheltered&&runner.slot?.b===drill.props[1]&&D(runner.p,V(drill.x+drill.mark[0],drill.z+drill.mark[1]))<1.2){
   drill.boundHP=runner.hp;
   if(!tutorial)instructorLine(drill,drill.coveredBound?'Good timing! You moved under covering fire.':'Forward cover secured.',4)
  }
 }
 for(const d of tutorial?course:drills)if(d.guide)instructorIdle(d.guide,dt);
 for(const u of trainees)if(u.hp<=0&&clock>=u.resetAt)restoreTrainee(u);
 cigarButton();
 for(const d of targets){
  if(d.rangeBlue){if(d.hp<=0&&clock+1e-7>=d.resetAt)resetBlue(d);continue}
  if(!d.hp&&clock+1e-7>=d.resetAt)d.hp=d.max;
  d.model.rotation.x+=((d.hp?0:-1.48)-d.model.rotation.x)*Math.min(1,dt*16)
 }
 if(patient?.hp===100){
  if(!patient.resetAt)patient.resetAt=clock+3;
  if(clock+1e-7>=patient.resetAt){patient.hp=50;patient.resetAt=0}
 }
}
function hitDummy(d,power){
 if(!d.hp||d.heal)return;
 d.hp=Math.max(0,d.hp-power);
 sparks(d.p.clone().add(V(0,0,1)),4,0xffbc63);
 if(d.hp)return;
 if(tutorial&&live===basics&&basics.stage&&!shotDone&&d===basics.target){
  // Stopping just short of the gold square must not waste a queued shot.
  basics.stage=2;practiceMark.visible=false;
  shotDone=true;instructorLine(basics,trainingTip());refresh()
 }
 stopLane(d,2)
}
function inspectLane(i){
 activeDrill=null;
 const u=trainees[i+5*rangeBank];if(!u)return;select([u]);
 rangeView(u.p.clone().add(V(0,-3.3)),Math.max(12,15*height/width),Math.PI/2)
}
function resetPen(){
 for(let i=effects.length-1;i>=0;i--)if(effects[i].snakePen){
  retireEffect(effects[i]);effects.splice(i,1)
 }
 for(const s of penSnakes){
  for(const b of s.pen)if(b.destroyed)setBroken(b,false,true);
  if(s.target)s.target.hp=0;
  s.reverse=penSnakes.indexOf(s)===0;s.down=null;s.group.visible=false;s.next=clock+penSnakes.indexOf(s)*1.85
 }
}
function practiceButtons(button){
 if(tutorial){
  if(course.every(d=>d.passed))button('Finish training',()=>location.assign('index.html#campaign'),true);
  else if(expectedStaff())button(passed?'Next sergeant':'Report to sergeant',()=>passed?nextLesson():reportToStaff(),true);
  button('Commander',()=>{select([ridge.hero]);rangeView(ridge.hero.p,17,Math.PI/2)});
  return
 }
 button('Dummies',()=>showBank(0),!activeDrill&&!rangeBank);button('SSF',()=>showBank(1),!activeDrill&&rangeBank===1);
 button('Specialists',()=>showBank(2),!activeDrill&&rangeBank===2);
 for(const d of drills.filter(d=>d.manual)){
  button(d.name,()=>openDrill(d),d===activeDrill);
  if(d===activeDrill)button('Reset '+d.name,()=>openDrill(d,true))
 }
 if(soundRange)button('Sound range',soundRange.show);
 button('Neighbors',showNeighbors);if(arcade)button('Arcade',arcade.show);

 button('Snake pen',showPen);
 button('Reset snakes',resetPen);
 button('Awebo pen',showFlock);
 if(stationButtons(button))return;
 for(const [i,u] of trainees.slice(rangeBank*5,rangeBank*5+5).entries())button((i+1)+' '+(rangeBank===2?['Scout','Engineer','Demolitions'][i]:lanes[i]),()=>inspectLane(i),u.selected);
 button('Close-up',()=>{
  const u=chosen()[0];if(!u)return say('Select one unit to inspect.');
  const point=u.p.clone();point.y=u.tank?tk(.81):u.role==='commander'?1.59:1.30;
  rangeView(point,u.tank?tk(6.35):3.68,u.root.rotation.y+(u.tank?.95:u.role==='commander'?1.18:.44),16)
 });
 const engage=offset=>{
  if(grenading)cancelThrow();
  const list=chosen();
  for(const u of list){
   const d=targets[laneIndex(u.lane,offset)];if(!d||d.hp<=0)continue;
   select([u]);order(d.p,d,false)
  }
  select(list)
 };
 button('Fire lane',()=>engage(0));
 button('Fire 10x',()=>engage(10));
 button('Cease fire',()=>{for(const u of chosen()){takeControl(u);u.focus=u.aware=null;u.path=[]}});
 button('Overview',rangeOverview)
}
function dummyLabel(d){
 const [x,y]=at(d.p,d.hp>0?(d.endurance?2.32:1.94):.55);
 const compact=height/zoom<26;
 const label=d.kind&&d.dummy?d.kind.id+' empty':compact?(d.hp>0?(d.heal?'+ ':'')+d.hp:Math.ceil(d.resetAt-clock)+'s'):d.hp>0?(d.heal?'Aid  ':d.endurance?'10x  ':'')+d.hp+' HP':'Reset '+Math.ceil(d.resetAt-clock)+'s';
 ctx.save();ctx.font=compact?'bold 11px Segoe UI':'bold 12px Segoe UI';ctx.textAlign='center';
 const w=ctx.measureText(label).width+(compact?6:14);
 ctx.fillStyle='#1c2324';ctx.fillRect(x-w/2,y-11,w,23);
 ctx.fillStyle=d.heal?'#8dffce':d.endurance?'#ffcf55':d.hp>0?'#fff4d6':'#ffae56';ctx.fillText(label,x,y+4);
 ctx.fillRect(x-w/2,y+10,w*Math.max(0,d.hp)/d.max,2);ctx.restore()
}
// Decorative geometry never enters the pathfinding or line of sight grids.
// A private random stream keeps the practice shot sequence reproducible.
let rangeSnake,farSnake;
function roamingPair(){
 rangeSnake=makeRattler();rangeSnake.end=-1;
 farSnake=makeRattler();farSnake.end=1;farSnake.next=22
}
function habitat(b){
 if(practice||battle)return b.x<0?-1:1;
 return b.z<(ambush?-52:-24)?1:-1
}
function desertShelters(){
 // Recess the dark mouths beneath ledges in the vertical rock face.
 for(const x of ridge.alcoves){
  const den=rockDen(x,-44,1),root=den.meshes[0];
  den.den=0;den.cliff=true;
  for(const s of [-1,1]){
   prop(s*1.16,-.54,.94,1.37,2.1,2.76,0x975a3e,rock,root);
   prop(s*.82,-.86,2.41,1.93,1.67,1.95,0xad704a,rock,root)
  }
  prop(0,-.66,1.36,2.85,1.99,1.03,0xc48757,rock,root);
  den.h=3.3
 }
 for(const [x,z,s] of [[-33,-13,-1],[-71,-23,-1],[-84,-10,-1],[-101,-7,-1],[-93,-20,-1],[-58,3,-1],[31,-21,1],[58,-27,1],[66,-7,1],[79,-18,1],[94,-13,1],[108,-3,1],[38,5,1],[-30,-78,-1],[-48,-61,-1],[34,-77,1],[51,-61.5,1],[21,-92,1]]){
  if(!insideMap(x,z,2))continue;
  hollowSaguaro(x,z,s*.65,Math.abs(x)%4);
  rockDen(x+2.6*s,z+1,1).pen=false;
  plantAt('pear',x-1.65*s,z+.5,1.45,s)
 }
 for(const [x,z,sign] of [[-15,-35.7,1],[19,-35.7,1],[-14,-55.5,-1],[19,-55.5,-1],[-22,-17,1],[25,-6,1],[-11,1,1],[14,-11,1]]){
  const den=rockDen(x,z,sign);den.pen=false;den.den=sign>0?0:Math.PI;
  const back=z+4.76*sign;
  hollowSaguaro(x,back,sign>0?Math.PI:0,Math.round(Math.abs(x))%4);
  if(z< -34){
   const root=den.meshes[0];
   prop(0,-.51*sign,.85,2.06,1.18,1.45,0x995536,rock,root);
   prop(.21,-.31*sign,1.37,1.7,1.05,.66,0xbc7750,rock,root);
   den.h=1.65
  }
 }
}
const fallenSnakes=[],penSnakes=[],penCenter={x:-46,z:0};
const flockPen={x:-46,z:11,birds:[]};
function showFlock(){
 activeDrill=null;
 const visitors=chosen().filter(u=>trainees.includes(u)&&!u.tank);
 select(visitors.length?visitors:trainees.filter(u=>alive(u)&&!u.tank).slice(0,1));
 rangeView(V(flockPen.x,flockPen.z+1.58,.1),Math.max(12.4,14*height/width),0,49)
}
function showPen(){
 activeDrill=null;select([]);
 rangeView(V(penCenter.x,0,.48),Math.max(10.8,12.8*height/width),0,51)
}
function penTrail(s){
 const [left,right]=s.pen;
 if(left.destroyed||right.destroyed)return null;
 const [a,b]=s.reverse?[right,left]:[left,right];
 s.reverse=!s.reverse;
 const length=D(a,b);
 return {a,b,length,path(t){
  const f=t/length;
  return [a.x+(b.x-a.x)*f+.29*Math.sin(Math.PI*f)*Math.sin(4*t),a.z+(b.z-a.z)*f]
 }}
}
function penFence({x,z:base}){
 // The pen sits on the outer range apron, level with the firing lanes.
 const ground=new T.Mesh(new T.PlaneGeometry(10.2,9.4),new T.MeshStandardMaterial({map:penSand}));
 ground.rotation.x=-Math.PI/2;ground.position.set(x,.008,base);ground.receiveShadow=true;scene.add(ground);
 const fence=new T.Group();scene.add(fence);
 for(const side of [-1,1]){
  lowFence(fence,x,base+4.6*side,10,true);
  lowFence(fence,x+5*side,base,9.2,false)
 }
 batchParts(fence)
}
function lowFence(group,x,z,len,alongX){
 const w=alongX?len:.17,d=alongX?.17:len;
 rails.push({rail:true,x,z,w,d,h:.46});
 for(const y of [.15,.38])prop(x,z,y,alongX?w:.085,alongX?.085:d,.105,0x966039,box,group);
 const steps=Math.ceil(len/2.5);
 for(let i=0;i<=steps;i++){
  const offset=len*(i/steps-.5);
  prop(x+(alongX?offset:0),z+(alongX?0:offset),.3,.16,.16,.6,0x68432b,box,group)
 }
}
function snakePen(){
 penFence(penCenter);
 const {x,z:base}=penCenter;
 const gravel=new T.Group();scene.add(gravel);
 for(const side of [-1,1]){
  const denX=x+side*2.05;
  const front=rockDen(denX,base+3.12,-1);
  const back=side===1?hollowSaguaro(denX,base-3.12,0):rockDen(denX,base-3.12,1);
  back.pen=true;const s=makeRattler();s.pen=[front,back];s.next=side===1?0:1.85;
  s.reverse=side<0;penSnakes.push(s);
  for(let j=0;j<28;j++){
   const size=.05+.22*(.5+.5*Math.cos(j*17));
   prop(x+side*(3.8+.65*Math.sin(j*8)),base+3.94*Math.cos(j*9),size*.17,size*1.36,size,size*.8,j%2?0xb26a41:0xdb9b62,rock,gravel)
  }
 }
 batchParts(gravel,true)
}
function rockDen(x,z,sign){
 const root=new T.Group();root.position.copy(groundV(x,z));scene.add(root);
 for(const side of [-1,1]){
  prop(.53*side,0,.18,.69,1.12,.65,side>0?0x955134:0xb46843,rock,root);
  prop(.7*side,.43*sign,.07,.38,.33,.26,0xd79960,rock,root)
 }
 prop(0,-.22*sign,.18,1,.55,.5,0x341f1c,rock,root);
 prop(0,0,.52,1.74,1.31,.48,0xc37c52,rock,root).rotation.z=.09;
 prop(-.15,-.12*sign,.69,1.26,.96,.43,0xd08d59,rock,root);weld(root);
 const b=destructible({x,z,w:1.65,d:1.2,h:.9,pen:true},'stone',[root]);
 blocks.push(b);return b
}
const cactusModels=[],brokenCacti=[],saguaroHeights=[4.55,5.3,5.1,4.35];
function hollowSaguaro(x,z,yaw,variant=0){
 const root=(cactusModels[variant]??=buildSaguaro(variant)).clone();
 root.position.copy(groundV(x,z));root.rotation.y=yaw;scene.add(root);
 const b=destructible({x,z,w:1.08,d:1.08,h:saguaroHeights[variant],den:yaw,saguaro:variant},'brush',[root]);
 blocks.push(b);return b
}
function buildSaguaro(variant){
 const root=new T.Group();
 const part=(x,z,y,w,d,h,c,g=pole)=>prop(x,z,y,w,d,h,c,g,root);
 const green=0x537d43,light=0x90ac53;
 // Wrap a scar around the base, then taper the opening into the trunk.
 // Match the 38 vertices of the first stem ring. Leave an eight-rib
 // opening whose perimeter connects directly to the irregular scar.
 const mouth=[],bark=[],wood=[],throat=[],inside=[];
 const basePoint=(j,k)=>{
  const a=j*Math.PI/19,r=(.51-.04*k/8)*(j%2?.886:1);
  return [r*Math.sin(a),.61*k/8,r*Math.cos(a)]
 };
 const skirt=new T.BufferGeometry(),points=[],skirtIndices=[],shades=[];
 for(let k=0;k<=8;k++)for(let j=4;j<=34;j++){
  const p=basePoint(j,k),i=points.length/3;
  points.push(...p);
  const tint=new T.Color(0x77603b).convertSRGBToLinear().multiplyScalar((j%2?.44:1.08)*(.82+.022*k+.07*Math.sin(j*23+k)));
  shades.push(...tint.toArray());
  if(k&&j>4)skirtIndices.push(i-32,i-31,i-1,i-31,i,i-1);
  if(j%2===0&&(k===2||k===6))part(p[0],p[2],p[1],.022,.022,.032,0xe1cd86,budGeo())
 }
 skirt.setAttribute('position',new T.Float32BufferAttribute(points,3));
 skirt.setAttribute('color',new T.Float32BufferAttribute(shades,3));
 skirt.setIndex(skirtIndices);skirt.computeVertexNormals();part(0,0,0,1,1,1,green,skirt);
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16,c=Math.cos(a),s=Math.sin(a);
  const uneven=1+.081*Math.sin(3*a+.6)+.046*Math.cos(7*a)+.033*Math.sin(11*a);
  const u=.435*c*uneven+.061*s,v=.189*s*uneven+.022*c;
  const skin=(az,y,inset=0)=>{
   const r=.51-.04*y/.63-inset;
   return [r*Math.sin(az),y,r*Math.cos(az)]
  };
  const j=i<=4?4:i<=12?8-i:i<=20?-4:i<=28?i-24:4;
  const k=i<=4?4+i:i<=12?8:i<=20?20-i:i<=28?0:i-28;
  bark.push(basePoint(j,k));
  wood.push(skin(1.19*u,.27+1.21*v,-.006));
  mouth.push(skin(u,.27+v,.015));
  throat.push([.186*c*uneven,.249+.159*s*uneven,.358]);
  inside.push([.15*c,.23+.135*s,.074])
 }
 function band(outer,inner,color){
  const g=new T.BufferGeometry(),faces=[];
  g.setAttribute('position',new T.Float32BufferAttribute([...outer,...inner].flat(),3));
  for(let i=0;i<32;i++){
   const j=(i+1)%32;
   faces.push(i,j,i+32,j,j+32,i+32)
  }
  g.setIndex(faces);g.computeVertexNormals();
  part(0,0,0,1,1,1,color,g)
 }
 band(bark,wood,0x706733);
 band(wood,mouth,0xb18645);
 band(mouth,throat,0x5d3822);
 band(throat,inside,0x271510);
 band(inside,inside.map(()=>[0,.23,.04]),0x120c09);
 // Keep the skirt and the snake hollow as the standing stump.
 const pieces=[root.children.slice()];
 // Sweep fluted rings around each elbow. Keep the grooves continuous to the crown.
 const h=saguaroHeights[variant];
 const stem=(...args)=>flutedStem(part,pieces,[0x93aa55,0x709767,0x96ad68,0x779851][variant],...args,basePoint);
 stem(new T.CubicBezierCurve3(V(0,0,.61),V(0,0,1.4),V(.04,0,h*.71),V(.035*(variant-1),.04,h-.47)),.47,19,true);
 const arms=[
  [[-1.55,1.52,1.12,3.65],[1.48,1.22,1.03,2.85],[2.75,2.1,.84,4.05]],
  [[1.61,2.42,.93,4.15],[-1.35,1.6,1.18,3.65]],
  [[-.9,1.47,1.2,3.93],[.66,1.14,1.12,3.1],[2.06,1.74,1.34,4.63],[-2.52,1.25,1.05,3.27],[1.25,3.25,.81,4.2]],
  [[-1.36,2.24,.87,3.39]]
 ][variant];
 for(const [az,y,width,tip] of arms){
  const at=(d,v)=>V(Math.sin(az)*d,Math.cos(az)*d,v);
  const curve=new T.CatmullRomCurve3([at(.24,y),at(width*.66,y+.07),at(width*.92,y+.34),at(width,y+.65),at(width*1.055,tip)]);
  stem(curve,.23,12,false);
  if(variant===0||tip<3.2)for(let j=0;j<5;j++){
   const p=curve.getPoint(1);pieces.at(-1).push(part(p.x+.09*Math.sin(j*1.26),p.z+.09*Math.cos(j*1.26),tip+.217,.091,.091,.135,j%2?0xffdfa1:0xed6733,ball))
  }
 }
 brokenCacti[variant]=pieces.map(bakeCactus);
 return bakeCactus(root.children)
}
function flutedStem(part,pieces,hex,curve,radius,ribs,trunk,basePoint){
  const young=!basePoint;
  // Retain about two thirds of each stem, including its rounded tip.
  const cuts=young?(trunk?[[4,9],[12,19]]:[[2,15]]):trunk?[[2,6],[10,14],[18,28]]:[[1,7],[13,24]];
  const sections=cuts.map(()=>[]);
  const steps=young?(trunk?14:10):trunk?23:19,frames=curve.computeFrenetFrames(steps,false);
  const pos=[],tint=[],faces=[],n=ribs*2;
  const skin=new T.Color(hex).convertSRGBToLinear();
  const base=new T.Color(0x77603b).convertSRGBToLinear();
  for(let k=0;k<=steps+5;k++){
   const i=Math.min(steps,k),t=i/steps,cap=(k-i)*Math.PI/10;
   const center=curve.getPointAt(t).addScaledVector(frames.tangents[i],radius*Math.sin(cap));
   const r=radius*(trunk?1-.16*t:.81+.2*Math.sin(t*2.6))*(1+.023*Math.sin(13*t))*Math.cos(cap);
   for(let j=0;j<n;j++){
    const a=j*Math.PI/ribs+.035*Math.sin(t*7);
    const normal=frames.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[i],Math.sin(a));
    if(trunk){
     normal.set(Math.sin(a),0,Math.cos(a));
     normal.addScaledVector(frames.tangents[i],-normal.dot(frames.tangents[i])).normalize()
    }
    const p=center.clone().addScaledVector(normal,r*(j%2?(young?.82:.886):1));
    if(basePoint&&trunk&&k===0)p.fromArray(basePoint(j,8));
    const color=skin.clone().lerp(base,clamp(((young?.42:1.44)-p.y+.16*Math.sin(j*5))*.98,0,1)).multiplyScalar((j%2?.44:1.08)*(.94+.09*Math.sin(j*23+k)));
    pos.push(...p.toArray());tint.push(...color.toArray());
    if(k){
     const x=(k-1)*n+j,y=(k-1)*n+(j+1)%n;
     faces.push(x,y,x+n,y,y+n,x+n)
    }
    if(!(j%2)&&k>0&&k<steps+3&&(k+j)%2===0){
     const size=young?(trunk?.032:.024):trunk?.022:.016;
     const thorn=part(p.x,p.z,p.y,size,size,size*1.55,0xe1cd86,budGeo());
     cuts.forEach(([lo,hi],i)=>{if(k>lo&&k<hi)sections[i].push(thorn)})
    }
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
  g.setIndex(faces);g.computeVertexNormals();
  const whole=part(0,0,0,1,1,1,hex,g);
  if(trunk){
   const stump=whole.clone();stump.geometry=cutRings(g,n,0,2,0xd8d889);
   pieces[0].push(stump)
  }
  cuts.forEach(([lo,hi],i)=>{
   const cut=whole.clone();
   cut.geometry=cutRings(g,n,lo,hi,0xd8d889,true);
   sections[i].push(cut);pieces.push(sections[i])
  })
 }

function budGeo(){return budGeo.mesh??=new T.OctahedronGeometry(.5)}
// Shared, full-colour meshes for the editor, range batches and broken plants.
const desertModels=new Map();
function desertPlant(kind,v){
 const key=kind+v;
 if(desertModels.has(key))return desertModels.get(key);
 const root=new T.Group(),parts=[];
 const add=(x,z,y,w,d,h,c,g)=>prop(x,z,y,w,d,h,c,g,root);
 function bloom(p,r,pink){
  for(let i=0;i<7;i++){
   const a=i*Math.PI*2/7;
   const petal=add(p.x+r*.45*Math.sin(a),p.z+r*.45*Math.cos(a),p.y,r*.8,r*.7,r*1.45,
    pink?(i%2?0xf93864:0xc91f4f):(i%2?0xffae30:0xff7936),budGeo());
   petal.rotation.set(.8*Math.cos(a),0,-.8*Math.sin(a))
  }
  add(p.x,p.z,p.y+r*.29,r*.91,r*.91,r*.95,0xffdf66,rock)
 }
 if(kind==='stalk'){
  // Narrow, glaucous stems. The low branches fan out before turning upright.
  const stem=(points,r,n,main=false)=>flutedStem(add,parts,[0x62a17a,0x78a453,0x669b64][v],new T.CatmullRomCurve3(points),r,n,main);
  parts.push([]);
  stem([V(0,0,-.035),V(0,0,1),V(.03,0,2),V(.06*(v-1),0,2.8)],.222,12,true);
  for(const side of [-1,1]){
   const y=side<0?.67+.25*v:1.3-.27*v,x=side*(.63+.06*v),z=side*(v-1)*.18;
   const top=(side<0?[2.33,1.93,2.72]:[2.12,2.55,1.79])[v];
   const end=V(x*1.08,z,top);
   stem([V(side*.11,0,y),V(x*.64,z*.6,y+.095),V(x*.92,z,y+.31),end],.146,8);
   if(v!==1&&side===(v?1:-1))bloom(end.clone().add(V(0,0,.168)),.097,false)
  }
 }else{
  // Broad, tapered pads with staggered areoles on both faces.
  for(let j=-1;j<=1;j++){
   const start=root.children.length;
   let p=V(j*.092,0,-.034);
   for(let k=0;k<(j===0&&v!==1?3:2);k++){
    const h=(j?[.405,.34]:[.47,.35,.251])[k],w=h*(k?.69:.78),d=w*.36;
    const angle=j*(k?.35:.68)+.17*Math.sin(v*4+j+k),yaw=j*.52+.47*Math.sin(k*4+v*2);
    const pad=add(p.x,p.z,p.y,w,d,h,0xffffff,new T.SphereGeometry(.5,12,8));
    pad.rotation.set(.11*Math.sin(j+v),yaw,-angle,'YXZ');
    const g=pad.geometry,pos=g.attributes.position,tint=[];
    const skin=new T.Color([0x487657,0x779a4c,0xa7b954][k]).convertSRGBToLinear();
    for(let i=0;i<pos.count;i++){
     const t=pos.getY(i);
     pos.setX(i,pos.getX(i)*(1+.38*t));
     tint.push(...skin.clone().multiplyScalar(.94+.48*t+.09*Math.sin(i*17)).toArray())
    }
    g.setAttribute('color',new T.Float32BufferAttribute(tint,3));g.computeVertexNormals();
    const axis=V(0,0,1).applyQuaternion(pad.quaternion);
    pad.position.addScaledVector(axis,h*.45);
    for(const face of [-1,1])for(let row=-2;row<=2;row++)for(let col=-1;col<=1;col++){
     const a=.59*col+.19*(row%2),b=.34*row,c=1-a*a-b*b;
     if(c<.08)continue;
     const q=V(a*w*(1+.19*b)*.49,face*d*.49*Math.sqrt(c),b*h*.5).applyQuaternion(pad.quaternion).add(pad.position);
     const spine=add(q.x,q.z,q.y,.015,.031,.016,0xf7dc95,budGeo());
     spine.quaternion.copy(pad.quaternion)
    }
    p=pad.position.clone().addScaledVector(axis,h*.46);
    if(k&&k===(j===0&&v!==1?2:1)){
     if((v+j)%2)bloom(p,.063,true);
     else for(const s of [-1,1]){
      const q=V(s*.048,0,.027).applyQuaternion(pad.quaternion).add(p);
      add(q.x,q.z,q.y,.083,.08,.13,s<0?0xc42c4b:0xed5634,rock).rotation.z=-angle-s*.32;
      add(q.x,q.z,q.y+.061,.042,.039,.022,0x762934,budGeo())
     }
    }
   }
   parts.push(root.children.slice(start))
  }
 }
 const model={mesh:bakeCactus(root.children),pieces:parts.map(bakeCactus)};
 desertModels.set(key,model);return model
}
function plantVariant(x,z){return Math.abs(Math.round(x*7+z*11))%3}
function plantAt(kind,x,z,h,yaw=0,batch){
 const stalk=kind==='stalk',scale=stalk?h/3:h;
 const model=desertPlant(kind,plantVariant(x,z));
 const w=stalk?h*.5:h,d=stalk?h*.2:h*.5;
 const b={x,z,w,d,h,cactus:kind,plant:model,scale,yaw};
 if(Math.abs(Math.sin(yaw))>.71)[b.w,b.d]=[d,w];
 if(batch){batch(model.mesh.geometry,scale,b);return}
 const m=model.mesh.clone();m.position.copy(groundV(x,z));m.rotation.y=yaw;m.scale.setScalar(scale);scene.add(m);
 return destructible(b,'brush',[m])
}
function bakeCactus(parts){
 const geometry=new T.BufferGeometry(),vertices=[],normals=[],tints=[],indices=[];
 for(const m of parts){
  m.updateMatrix();
  const g=m.geometry.clone().applyMatrix4(m.matrix),base=vertices.length/3;
  vertices.push(...g.attributes.position.array);normals.push(...g.attributes.normal.array);
  if(g.attributes.color)tints.push(...g.attributes.color.array);
  else for(let i=0;i<g.attributes.position.count;i++)tints.push(...m.material.color.toArray());
  if(g.index){for(const i of g.index.array)indices.push(base+i)}
  else for(let i=0;i<g.attributes.position.count;i++)indices.push(base+i)
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3));
 geometry.setIndex(indices);
 const model=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.87}));
 model.castShadow=model.receiveShadow=true;return model
}
function shelterShadows(custom){
 const dens=custom||scenery.filter(b=>(b.kind==='stone'||b.kind==='brush')&&b.h>.38&&(practice||dryGround(b.x,b.z)));
 if(!dens.length)return;
 const c=document.createElement('canvas');c.width=c.height=96;
 const ctx=c.getContext('2d'),shade=ctx.createRadialGradient(48,48,0,48,48,48);
 shade.addColorStop(0,'#1b100bfa');shade.addColorStop(.43,'#29160bdc');shade.addColorStop(.73,'#411e0f74');shade.addColorStop(1,'#53270600');
 ctx.fillStyle=shade;ctx.fillRect(0,0,96,96);
 // Unlit brown would shine in unexplored ground, so darken it to black.
 const m=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),color:0,opacity:.72,transparent:true,depthWrite:false}),dens.length);
 const o=new T.Object3D();o.rotation.x=-Math.PI/2;
 dens.forEach((b,i)=>{
  o.position.copy(groundV(b.x,b.z));o.position.y+=.017;
  // Pears are open plants and throw only a small pool of shade.
  const pear=b.cactus==='pear';o.scale.set(pear?b.w*.95:b.w*1.23+.68,pear?b.d*1.1:b.d*1.23+.7,1);o.updateMatrix();
  m.setMatrixAt(i,o.matrix);if(!custom)bindInstance(b,m,i,o.matrix.clone())
 });
 scene.add(m)
}

function dressRange(compose){
 let state=1602;
 const roll=()=>((state=state*16807%2147483647)/2147483647);
 let owner=null;
 const batches=new Map(),o=new T.Object3D();
 function add(g,c,x,z,y,w,d,h,rx=0,ry=0,rz=0){
  if(!batches.has(g))batches.set(g,[]);
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.updateMatrix();
  batches.get(g).push([o.matrix.clone(),new T.Color(c).convertSRGBToLinear(),owner])
 }
 dc.save();dc.translate(1024,1024);dc.scale(2048/76,2048/76);
 function wash(x,z,r,rgba){
  const grad=dc.createRadialGradient(x,z,0,x,z,r);
  grad.addColorStop(0,rgba);grad.addColorStop(1,'#9e583400');
  dc.fillStyle=grad;dc.fillRect(x-r,z-r,r*2,r*2)
 }
 for(let i=0;i<830;i++)wash(roll()*70-35,roll()*37-18,.3+roll()*2.6,i%2?'#eeca872a':'#983f2326');
 if(!compose){
 // Sun-bleached numbers, churned sand, old tread prints and loose gravel.
 dc.textAlign='center';dc.font='900 0.78px sans-serif';
 for(let i=0;i<10;i++){
  const x=(i-4.5)*5.8;
  wash(x,3.9,3.1,'#ffe0a867');wash(x,-4,2.3,'#a2532852');
  dc.fillStyle='#fff2beac';dc.fillText(String(i+1).padStart(2,'0'),x,1.68);
  if(i%5!==4)continue;
  for(const side of [-1,1])for(let j=0;j<68;j++){
   const z=j*.205+2.5;
   dc.save();dc.translate(x+.87*side+.008*(z-4)**2,z);dc.rotate(-.016*(z-4));
   dc.fillStyle='#72381630';dc.fillRect(-.25,0,.5,.125);
   dc.fillStyle='#fff3af44';dc.fillRect(-.23,.11,.46,.043);dc.restore()
  }
 }
 }
 function scrub(x,z,s){
  for(let i=0;i<9;i++){
   const a=i*2.4,h=s*(.17+.3*roll());
   add(leaf,i%3?0xe7b756:0xa58c42,x+.14*s*Math.sin(a),z+.14*s*Math.cos(a),h*.32,.061*s,.057*s,h,.9*Math.cos(a),0,-.88*Math.sin(a))
  }
 }
 const stones=[],plants=[];
 function plant(kind,x,z,h,yaw){plants.push({kind,x,z,h,yaw})}
 function placePlant({kind,x,z,h,yaw}){
  const radius=kind==='pear'?h*.42:h*.12;
  // Wait for the whole border, including rocks placed after this plant.
  const fits=(a,b)=>stones.every(s=>Math.hypot((a-s.x)/1.35,b-s.z)>s.r+radius);
  if(!fits(x,z)){
   let found=false;
   for(let i=1;i<=120;i++){
    const r=.22*Math.sqrt(i),a=x+r*Math.cos(i*2.4),b=z+r*Math.sin(i*2.4);
    if(!compose&&Math.abs(b)<7.2&&Math.abs(a)<29||compose&&z>0&&b<.4)continue;
    if(fits(a,b)){x=a;z=b;found=true;break}
   }
   if(!found)return
  }
  if(stones.length)stones.push({x,z,r:radius});
  plantAt(kind,x,z,h,yaw,(geo,size,b)=>{
   owner=destructible(b,'brush');
   add(geo,0xffffff,x,z,0,size,size,size,0,yaw)
  })
 }
 function pear(x,z,s){plant('pear',x,z,s,Math.sin(x+z)*.54)}
 function cactus(x,z,h){
  // Keep the two seeded draws so surrounding rock and cover positions stay fixed.
  plant('stalk',x,z,h,(roll()-roll())*.58)
 }
 function outcrop(x,z,s){
  owner=destructible({x,z,w:s*2,d:s,h:s,stones:[]},'stone');
  wash(x,z,s*2.5,'#76371b99');
  for(let j=0;j<8;j++){
   const size=s*(j===0?1.4:.25+.64*roll()),a=x+(j?roll()-.5:0)*2.6*s,b=z+(roll()-.5)*s;
   const rise=size*(.51+roll()*.42);
   stones.push({x:a,z:b,r:size*.51});
   if(rise>.37)owner.stones.push({x:a,z:b,w:size*1.3,d:size*1.22,h:rise*.72});
   add(rock,[0xb26d49,0xcb8859,0xa95938,0xd59561][j%4],a,b,rise*.25,size*1.44,size,rise,.16+roll()*.35,roll()*3,.13*roll());
   scrub(a+size*.63,b+.24,1)
  }
  owner=null
 }
 if(compose)compose({pear,cactus,outcrop,scrub,add,roll});else {
 for(let i=0;i<2000;i++){
  const x=roll()*68-34,z=roll()*32-16;
  if(Math.abs(z)<6&&Math.abs(x)<29&&Math.abs(x/5.8-Math.round(x/5.8))>.13)continue;
  const s=.035+roll()**3*.195;
  add(rock,i%2?0x975438:0xe9ae75,x,z,.015,s*1.43,s,s*.72,0,roll()*6);
  if(i%7===0)scrub(x,z,.45+roll()*.45)
 }
 for(let i=-5;i<=5;i++){
  const x=i*5.8;
  outcrop(x,-11.7,1.7+roll()*1.75);
  cactus(x+1.54,-9.57,1.74+roll()*2.1);pear(x-.46,-8.88,1.16);
  outcrop(x,8.62,.67+roll()*.72);pear(x-.78,7.5,.92+roll()*.56);
  if(i%2===0)cactus(x+.89,9.12,1.91+roll());
  for(const z of [-5.89,.64,5.92]){
   owner=destructible({x,z,w:.55,d:.5,h:.3},"brush");
   scrub(x+.25,z,.85);scrub(x-.22,z-.27,1.04);
   add(rock,0xc77f48,x,z,.058,.51,.42,.31,.2,i,.23)
  }
 }
 for(const s of [-1,1])for(let i=0;i<14;i++){
  const x=(roll()-.5)*64;
  outcrop(x,s*(14+roll()*(s<0?3:9)),1.7+roll()*2.1);
  if(i<5){outcrop(31*s,3.6*i-6.5,1.32);cactus(30.2*s,3.6*i-5.3,2.45)}
 }
 }
 plants.forEach(placePlant);
 dc.restore();tex.needsUpdate=true;
 const mat=new T.MeshStandardMaterial({roughness:.96}),plantMat=new T.MeshStandardMaterial({roughness:.91,vertexColors:true});
 for(const [geometry,items] of batches){
  layPlots(geometry,geometry.attributes.color?plantMat:mat,items.map(([matrix,color,b])=>[matrix,color,b]),24)
 }
 if(!compose)roamingPair()
}
// Each cross-section follows the same winding trail a little after the head.
// The body tapers into a banded tail with a vibrating rattle.
// Paint overlapping keeled scales. Across runs from the spine (0) to the middle
// of the belly (1), so both flanks share one side and no seam runs down the back.
function scaleSkin(w,h,across,along,shade,seed){
 const cv=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const paint=cv(),relief=cv(),p=paint.getContext('2d'),r=relief.getContext('2d');
 const noise=()=>((seed=seed*16807%2147483647)/2147483647);
 const css=(c,k)=>'#'+[16,8,0].map(n=>Math.round(clamp((c>>n&255)*k,0,255)).toString(16).padStart(2,'0')).join('');
 p.fillStyle='#6b4526';p.fillRect(0,0,w,h);r.fillStyle='#101010';r.fillRect(0,0,w,h);
 const sw=w/across,sh=h/along;
 // Start at the tail so every scale laps over the one behind it.
 for(let j=along+1;j>=-1;j--)for(let i=-1;i<=across;i++){
  const x=(i+(j&1?.5:0)+.5)*sw,y=(j+.3)*sh,u=clamp(x/w,0,1),v=clamp(y/h,0,1);
  const [color,belly]=shade(u,v);if(belly)continue;
  const k=.96+.08*noise(),a=sw*.56,b=sh*1.12;
  for(const [g,rim,fill] of [[p,css(color,.8),css(color,k)],[r,'#5a5a5a','#9a9a9a']]){
   const leaf=n=>{g.beginPath();g.moveTo(x,y-b*.62*n);g.quadraticCurveTo(x+a*1.15*n,y-b*.3*n,x+a*.8*n,y+b*.25*n);
    g.quadraticCurveTo(x+a*.45*n,y+b*.72*n,x,y+b*.95*n);g.quadraticCurveTo(x-a*.45*n,y+b*.72*n,x-a*.8*n,y+b*.25*n);
    g.quadraticCurveTo(x-a*1.15*n,y-b*.3*n,x,y-b*.62*n);g.fill()};
   g.fillStyle=rim;leaf(1.04);g.fillStyle=fill;leaf(.84);
  }
 }
 // Broad plates cross the underside from flank to flank.
 for(let j=0;j<along;j+=2)for(let i=0;i<8;i++){
  const u=(i+.5)/8,v=(j+1)/along,[color,belly]=shade(u,v);
  if(!belly)continue;
  const x=i*w/8,y=j*sh;
  p.fillStyle=css(color,.97+.05*noise());p.fillRect(x,y,w/8+1,sh*2);p.fillStyle=css(color,.82);p.fillRect(x,y+sh*1.75,w/8+1,sh*.25);
  r.fillStyle='#8c8c8c';r.fillRect(x,y,w/8+1,sh*2);r.fillStyle='#666';r.fillRect(x,y+sh*1.75,w/8+1,sh*.25)
 }
 return {paint,relief,finish(){
  return [paint,relief].map((c,i)=>{const t=new T.CanvasTexture(c);t.flipY=false;t.anisotropy=8;if(!i)t.encoding=T.sRGBEncoding;return t})
 }}
}
const rattlerRows=50,rattlerSkin={};
function rattlerMaterial(part){
 const [map,bumpMap]=rattlerSkin[part]??=part==='body'?bodySkin():headSkin();
 return new T.MeshStandardMaterial({map,bumpMap,bumpScale:.003,vertexColors:true,side:T.DoubleSide,roughness:.72})
}
function bodySkin(){
 const skin=scaleSkin(256,2048,8,84,(u,v)=>{
  const row=v/.98*rattlerRows;
  if(row>=42)return [(row-42)%4<2?0x2c211b:0xf5e6c2,u>.8];
  if(u>.76)return [0xf3d9a4,true];
  const step=Math.abs((row+1.5)%7-3.5)/3.5,m=step+u/.4;
  if(m<.42)return [0x8a5630];if(m<.86)return [0x4b2816];if(m<1.02)return [0x23110a];if(m<1.24)return [0xffe0a0];
  // Smaller side blotches sit between the diamonds.
  if(Math.hypot((1-step)*1.5,(u-.6)/.11)<1)return [0x6a3b1d];
  return [u>.66?0xdcae6c:0xc68a48]
 },91);
 // White ends let cut faces use the same material without any scales.
 const g=skin.paint.getContext('2d');g.fillStyle='#fff';g.fillRect(0,2020,256,28);
 const r=skin.relief.getContext('2d');r.fillStyle='#777';r.fillRect(0,2020,256,28);
 return skin.finish()
}
// v runs from the neck (0) to the snout (1).
function headSkin(){
 const skin=scaleSkin(512,512,11,15,(u,v)=>{
  if(u>.74)return [0xf6dfb0,true];
  if(u>.60)return [0xf0cf94];
  // Pale lines edge the dark stripe that runs from the eye to the jaw.
  const line=.38+.03*Math.sin(v*5);
  if(v<.66&&u>line)return [0x3f2113];
  if(v<.7&&u>line-.07)return [0xffdf9f];
  if(v>.66&&v<.78&&u>.3)return [0xe9c486];
  if(v<.42&&u>.07&&u<.2)return [0x5a3219];
  if(v<.5&&u<.26)return [0xb07840];
  return [(v>.8?0xb98a4e:0xcb9550)]
 },37);
 const g=skin.paint.getContext('2d'),r=skin.relief.getContext('2d');
 for(const [c,color] of [[g,'#2a120a'],[r,'#000']]){
  c.strokeStyle=color;c.lineWidth=9;c.beginPath();c.moveTo(345,120);c.quadraticCurveTo(352,300,322,512);c.stroke()
 }
 return skin.finish()
}
// The skull narrows into the neck, inside the first rings of the body.
// The existing trail still drives its yaw and tongue.
function rattlerHead(head){
 const key=[[-.168,.034,.034],[-.137,.05,.046],[-.12,.065,.053],[-.092,.104,.063],[-.055,.133,.074],[-.018,.136,.078],[.03,.117,.075],[.075,.098,.07],[.115,.086,.063],[.146,.066,.052],[.163,.041,.036],[.17,.003,.004]];
 const rings=[];
 for(let i=0;i<key.length-1;i++)for(let k=0;k<3;k++){
  const [a,b,c,d]=[-1,0,1,2].map(j=>key[clamp(i+j,0,key.length-1)]),t=k/3;
  rings.push(b.map((_,m)=>.5*(2*b[m]+(c[m]-a[m])*t+(2*a[m]-5*b[m]+4*c[m]-d[m])*t*t+(3*b[m]-a[m]-3*c[m]+d[m])*t**3)))
 }
 rings.push(key.at(-1));
 const xyz=[],uvs=[],tints=[],indices=[],count=40,white=new T.Color(0xffffff);
 rings.forEach(([z,w,h],i)=>{
  for(let j=0;j<count;j++){
   const phi=j*Math.PI*2/count,c=Math.cos(phi),s=Math.sin(phi);
   // Flat crown, full cheeks, shallow jaw.
   // A ridge of the same skin overhangs each eye, with a shallow socket under it.
   const around=Math.min(phi,Math.PI*2-phi),near=Math.exp(-(((z-.058)/.034)**2)),brow=1+.2*near*Math.exp(-(((around-.98)/.2)**2))-.1*near*Math.exp(-(((around-1.42)/.2)**2));
   xyz.push(brow*w*Math.sign(s)*Math.pow(Math.abs(s),.86),brow*h*Math.sign(c)*Math.pow(Math.abs(c),c>0?.72:.8)*(c<0?.86:1),z);
   uvs.push(Math.min(j,count-j)/(count/2),(z+.168)/.338);tints.push(...white.toArray());
   const a=i*count+j,b=i*count+(j+1)%count;
   if(i)indices.push(a-count,a,b,b,b-count,a-count)
  }
 });
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
 geo.setAttribute('color',new T.Float32BufferAttribute(tints,3));geo.setIndex(indices);geo.computeVertexNormals();
 const skull=new T.Mesh(geo,rattlerMaterial('head'));head.add(skull);skull.castShadow=true;
 const details=[],o=new T.Object3D();
 function spot(x,z,y,w,d,h,c,yaw=0,tilt=0){
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(0,yaw,tilt,'YXZ');o.updateMatrix();
  details.push([o.matrix.clone(),new T.Color(c).convertSRGBToLinear()])
 }
 for(const sign of [-1,1]){
  const yaw=-sign*.44;
  // One amber eye with a slit, sunk into its socket.
  spot(.086*sign,.062,.02,.04,.052,.042,0x2f1a10,yaw);
  spot(.09*sign,.063,.02,.038,.042,.034,0xd9a23c,yaw);
  spot(.107*sign,.069,.02,.006,.009,.027,0x1a0d08,yaw);
  spot(.072*sign,.122,.006,.017,.02,.015,0x2a130a,yaw);
  spot(.036*sign,.152,.022,.012,.014,.01,0x2a130a)
 }
 const scales=new T.InstancedMesh(ball,new T.MeshStandardMaterial({roughness:.5}),details.length);
 details.forEach(([m,c],i)=>{scales.setMatrixAt(i,m);scales.setColorAt(i,c)});head.add(scales)
}
function makeRattler(){
 const group=new T.Group();scene.add(group);group.visible=false;
 const rows=rattlerRows,n=20,g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array((rows+1)*n*3),3);
 pos.setUsage(T.DynamicDrawUsage);
 const faces=[],colors=[],uvs=[];
 for(let i=0;i<=rows;i++)for(let j=0;j<n;j++){
  const a=i*n+j,b=i*n+(j+1)%n;
  if(i<rows)faces.push(a,b,a+n,b,b+n,a+n);
  colors.push(1,1,1);uvs.push(Math.min(j,n-j)/(n/2),i/rows*.98)
 }
 g.setAttribute('position',pos);g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(faces);
 const body=new T.Mesh(g,rattlerMaterial('body'));
 body.frustumCulled=false;body.castShadow=true;group.add(body);
 const head=new T.Group();group.add(head);
 rattlerHead(head);
 const tongue=new T.Group();head.add(tongue);
 tongue.position.set(0,-.01,.146);
 prop(0,.034,0,.017,.075,.012,0xcc3941,box,tongue);
 for(const s of [-1,1]){
  prop(s*.013,.099,0,.01,.068,.009,0xb92a35,box,tongue).rotation.y=s*.4
 }
 // Interlocked horn buttons, wider than tall, the oldest and smallest last.
 const rattle=new T.Group();group.add(rattle);
 for(let i=0;i<8;i++){
  const w=.094-i*.0065;
  prop(0,-.004-i*.025,0,w,.034,w*.74,i%2?0xb88a4c:0xe2c284,ball,rattle);
  prop(0,-.016-i*.025,0,w*.7,.03,w*.5,0x7d5527,ball,rattle)
 }
 fogObject(group);
 return {group,head,tongue,rattle,body,pos,rows,n,next:9,side:1}
}
// Only the splash portrait has a hand-authored trail. Elsewhere pick
// dry ground near the view, including the high desert above the Ambush passes.
function dryGround(x,z){
 if(!ambush)return (creek?x>creekArea[0]&&x<creekArea[1]&&Math.abs(x-creekCenter(z))>5:Math.abs(x)<23.5)&&z<23.5&&z>(creek?-71.5:-23.5);
 return insideMap(x,z,.35)&&(z<=ridge.crest||z>=ridge.foot&&z<=5)
}
// Favor short routes along the margins of nearby rock and cactus patches.
function crossing(end){
 if(ambush&&end===-1){
  const den=scenery.find(b=>b.cliff&&!b.destroyed&&D(b,focus)<16);
  if(den){
   const length=8,path=t=>[den.x+.62*Math.sin(4*Math.PI*clamp(t/length,0,1)),den.z+4*Math.sin(Math.PI*clamp(t/length,0,1))];
   return {a:den,b:den,length,path,cliff:true}
  }
 }
 const shelters=scenery.filter(b=>!b.pen&&!b.destroyed&&(b.kind==='stone'||b.kind==='brush'&&b.h>.55)&&
  (end?habitat(b)===end:D(b,focus)<Math.max(16,Math.min(32,zoom*.8)))&&(practice||dryGround(b.x,b.z)));
 const routes=[];
 for(const a of shelters){
  let taken;
  for(const b of shelters){
   // Most pairs are far apart. Drop those before anything slower.
   if(Math.abs(a.x-b.x)>6.8||Math.abs(a.z-b.z)>6.8)continue;
   if(taken??=units.some(u=>alive(u)&&D(u.p,a)<1.9))break;
   const length=D(a,b);
   if(length<3.2||length>6.8||Math.max(a.w,b.w)>length*1.15)continue;
   if(practice&&a.z*b.z<0)continue;
   const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length;
   if(a.den!=null&&dx*Math.sin(a.den)+dz*Math.cos(a.den)<.87)continue;
   if(b.den!=null&&dx*Math.sin(b.den)+dz*Math.cos(b.den)>-.87)continue;
   const path=t=>{
    const sway=(.27*Math.sin(t*1.4)+.13*Math.sin(t*4))*Math.sin(Math.PI*clamp(t/length,0,1));
    return [a.x+dx*t-dz*sway,a.z+dz*t+dx*sway]
   };
   let exposed=0,valid=true;
   for(let t=.15;t<length;t+=.24){
    const [x,z]=path(t),obstacle=hit(x,z,.1);
    if(!practice&&!dryGround(x,z)||obstacle&&(obstacle.owner||obstacle)!==a&&(obstacle.owner||obstacle)!==b||bagsAt(groundV(x,z))||
       practice&&Math.abs(z+7.7)<.52&&Math.abs(x)<31.5){
     valid=false;break
    }
    if(!shelters.some(s=>distanceFromProp({x,z},s)<1.45))exposed+=.24
   }
   if(valid&&exposed<2.8)routes.push({a,b,length,path,score:exposed*3+length*.3+(end?Math.min(24,D(focus,a)):D(focus,a))*.24+Math.random()*4})
  }
 }
 return routes.sort((a,b)=>a.score-b.score)[0]
}
// Store distance along the head's path. Every vertebra consumes exactly
// the same trail, including the curved entry, rest and departure.
function coilTrail(track){
 const {a,b,length,path}=track;
 const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length;
 const edge=Math.min(b.w/(2*Math.abs(dx)),b.d/(2*Math.abs(dz)));
 const turn=Math.max(1.1,length-edge-.72);
 const points=[],arc=[];
 function add(x,z){
  const last=points.at(-1);
  arc.push(last?arc.at(-1)+Math.hypot(x-last[0],z-last[1]):0);
  points.push([x,z])
 }
 const hand=dx<0||!dx&&dz<0?-1:1;
 function local(t,v){
  add(a.x+t*dx-v*dz*hand,a.z+t*dz+v*dx*hand)
 }
 for(let i=0;i<90;i++){
  const t=turn*i/90,[x,z]=path(t),k=smooth((t/turn-.62)/.38);
  add(x+(a.x+t*dx-x)*k,z+(a.z+t*dz-z)*k)
 }
 const outer=.445,inner=.232;
 for(let i=0;i<=110;i++){
  const f=i/110,theta=2*Math.PI*f,r=outer+(inner-outer)*smooth(f);
  local(turn+r*Math.sin(theta),outer-r*Math.cos(theta))
 }
 const stop=arc.at(-1);
 // Ease the last bend into the mouth of the den.
 const offset=outer-inner;
 for(let i=1;i<=60;i++){
  const k=i/60;
  local(turn+(length-turn)*k,offset*(1-smooth(k)))
 }
 return {stop,length:arc.at(-1),path(t){
  if(t<=0)return points[0];
  if(t>=arc.at(-1))return points.at(-1);
  let l=0,r=arc.length-1;
  while(r-l>1){const mid=(l+r)>>1;if(arc[mid]<t)l=mid;else r=mid}
  const p=points[l],q=points[r],k=(t-arc[l])/(arc[r]-arc[l]);
  return [p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k]
 }}
}
// A single editor den works even when the map has no second shelter.
function denTrail(home){
 if(home.destroyed)return null;
 const dx=Math.sin(home.den),dz=Math.cos(home.den);
 for(const reach of [3,2.3,1.65]){
  const length=reach*2.45;
  function path(t){
   const a=Math.PI*clamp(t/length,0,1),f=Math.sin(a);
   const forward=reach*f,side=f*(.68*Math.sin(2*a)+.12*Math.sin(7*a));
   return [home.x+dx*forward+dz*side,home.z+dz*forward-dx*side]
  }
  let clear=true;
  for(let i=1;i<48;i++){
   const [x,z]=path(length*i/48),b=hit(x,z,.13);
   if((b&&b!==home)||bagsAt(groundV(x,z))||(ambush?!insideMap(x,z,.2):!dryGround(x,z))){clear=false;break}
  }
  if(clear)return {a:home,b:home,length,path}
 }
 return null
}
// A rattler shakes its tail now and then while soldiers are near, and keeps at
// it when one comes too close.
function rattleTick(){
 if(kids)return;
 for(const s of [rangeSnake,farSnake,...penSnakes]){
  if(!s||s.down||!s.group.visible||!s.target?.hp||clock<(s.warnAt||0))continue;
  const p=s.target.p,near=Math.min(99,...units.map(u=>alive(u)&&!u.tank&&u.station===undefined||practice?D(u.p,p):99));
  if(near>15){s.warnAt=clock+.5;continue}
  // Loud at a soldier's feet, faint from across the wash.
  report('rattle',p,'',1/(1+(near/5)**2));
  s.warnAt=clock+(near<4.5?2.6+1.4*Math.random():near<9?5+4*Math.random():8+8*Math.random())
 }
}
const neckRows=13,neckPoint=new THREE.Vector3();
function rangeWildlife(trail,s=rangeSnake){
 if(!s||clock<s.next)return;
 if(s.down?.broken){
  if(s.pen||s.home||clock-s.down.at<=10)return;
  s.down=s.target=null;s.next=clock+20;return
 }
 if(!s.group.visible){
  if(!trail){
   s.track=s.home?denTrail(s.home):s.pen?penTrail(s):crossing(s.end);
   if(!s.track){s.next=clock+3;return}
   s.restFor=s.home||s.track.cliff?0:s.pen?4+Math.random()*3:Math.random()<.46?6+Math.random()*9:0;
   s.arrival=null
  }
  s.side=focus.x<0?-1:focus.x>0?1:-s.side;
  s.start=clock;s.group.visible=true;s.target={snake:s,hp:1,p:V(0,0),aimHeight:.1}
 }
 // Keep the spine on its trail while the recoil wave travels toward the tail.
 const elapsed=s.down?clock-s.down.at:0;
 if(elapsed>10&&!s.pen&&!s.home){
  // Keep the old mesh frozen. A different snake can now use the trail.
  fallenSnakes.push({...s});Object.assign(s,makeRattler(),{down:null,target:null,next:clock+20});return
 }
 if(elapsed>1.6)return;
 const settle=s.down?smooth(elapsed/.78):0;
 const age=s.down?s.down.age+.12*(1-Math.exp(-elapsed*7)):clock-s.start;
 const route=s.track&&s.restFor?(s.track.coil??=coilTrail(s.track)):s.track;
 const distance=route?.length??12;
 let travel=age*1.65-.53*Math.sin(Math.min(Math.PI*2,age*1.3)),curl=0;
 if(route?.stop){
  const stop=route.stop;
  if(travel>=stop){
   s.arrival??=age;
   const t=age-s.arrival,b=s.track.b;
   if(!s.down&&(b.destroyed||!s.pen&&units.some(u=>alive(u)&&D(u.p,b)<1.6)))s.restFor=Math.min(s.restFor,t+.12);
   const exit=Math.max(0,t-s.restFor);
   travel=stop+1.65*(exit-.24*(1-Math.exp(-exit/.24)))
  }else{
   // Brake over the final half metre without sliding the tail.
   const f=clamp(1-(stop-travel)/.5,0,1);
   travel+=.5*f*f*(1-f)
  }
  curl=smooth(1-Math.abs(travel-stop)/2.15)
 }
 s.curl=curl;
 if(!s.down&&travel>(s.track?distance+2.15:24.5)){if(s.target)s.target.hp=0;s.group.visible=false;s.next=s===denPrize?.s?Infinity:clock+(s.home?6+Math.random()*9:s.pen?1.5:34+Math.random()*38);return}
 const {head,tongue,rattle,body,pos,rows,n,side}=s;
 const aimRow=s.track?clamp(Math.round((travel-clamp(travel-.86,.38,distance-.38))/.043),0,rows):20;
 let x0,z0;
 for(let i=-1;i<=rows;i++){
  const a=travel-i*.043;
  let x=side*(11.6+a);
  let z=6.23+2.39*(1-smooth(a/2.7))+.35*Math.sin(a*1.14)+.18*Math.sin(4*a);
  if(route)[x,z]=route.path(a);
  if(trail)z=trail(x,z);
  // A short kick leads the roll down the spine. Keep a coiled snake
  // on its own trail instead of dragging the tail across the loop.
  const wave=Math.max(0,elapsed-Math.max(i,0)*.009);
  const flip=s.down&&!kids?smooth((wave-.06)/.59):0;
  const roll=flip*(Math.PI+.10*Math.sin(i*.19))+.29*Math.sin(flip*Math.PI*2);
  const arch=Math.sin(flip*Math.PI);
  if(s.down&&!kids){
   z+=(1-.8*curl)*(.105*Math.sin(wave*18)*Math.exp(-wave*4)+.085*settle*Math.cos(i*.15));
   x+=side*.058*arch
  }
  if(i>=0){
   const yaw=Math.atan2(x0-x,z0-z),cs=Math.cos(yaw),sn=Math.sin(yaw);
   const ground=s.track?heightAt(x,z):0;
   const den=s.track&&(a<distance/2?s.track.a:s.track.b);
   const gap=Math.min(a,distance-a);
   // Slide over the lower lip before descending inside a hollow cactus.
   const burrow=den?.den!=null
    ? .38*(1-smooth(gap/.29))-.13*smooth(1-Math.abs(gap-.46)/.41)
    : s.track ? .38*(1-smooth(gap/.44)) : 0;
   const neck=smooth(1-(i-3)/7),tail=smooth((i-42)/8);
   const y=ground+.076+.12*arch+(.089-.071*settle+curl*(1-settle)*(.022+.009*Math.sin(age*2.4)))*neck+(.076-.106*settle)*tail-burrow;
   if(i===aimRow&&s.target)s.target.p.set(x,ground,z);
   if(!i){
    head.position.set(x,y,z);
    head.rotation.set(-.19*arch,yaw+.16*curl*Math.sin(age*1.57),roll+(kids?.14*settle:0),'YXZ');
    tongue.visible=s.down?flip>.24:age%2.1<.28;
    tongue.rotation.x=-.46*flip;
    tongue.scale.z=s.down?1.58*flip:.81+.21*Math.sin(43*age)
   }
   // Point the skull along the neck behind it, so the two meet on a tight bend.
   if(i===3)head.rotation.y=Math.atan2(head.position.x-x,head.position.z-z)+.16*curl*Math.sin(age*1.57);
   if(i===rows){rattle.position.set(x,y,z);rattle.rotation.set(.4*(1-settle)+.22*arch,yaw+.29*Math.sin(age*46)*(1-settle)*(1-curl),roll,'YXZ')}
   // Slim behind the jaws, thickest a third of the way down.
   const radius=(.047+.033*smooth((i-4)/8))*(1-.52*smooth((i-24)/26));
   for(let j=0;j<n;j++){
    const phi=j*2*Math.PI/n-roll,offset=radius*Math.sin(phi);
    pos.setXYZ(i*n+j,x+cs*offset,y+radius*Math.cos(phi),z-sn*offset)
   }
  }
  x0=x;z0=z
 }
 // The neck leaves the skull rigidly and only then eases onto the trail, so
 // no turn, nod or roll of the head can open a gap behind the jaws.
 head.updateMatrix();
 for(let i=0;i<neckRows;i++){
  const free=smooth((i-3)/(neckRows-3)),radius=.047+.033*smooth((i-4)/8);
  for(let j=0;j<n;j++){
   const phi=j*2*Math.PI/n,k=i*n+j;
   neckPoint.set(radius*1.06*Math.sin(phi),radius*Math.cos(phi),-.02-i*.043).applyMatrix4(head.matrix);
   pos.setXYZ(k,neckPoint.x+(pos.getX(k)-neckPoint.x)*free,neckPoint.y+(pos.getY(k)-neckPoint.y)*free,neckPoint.z+(pos.getZ(k)-neckPoint.z)*free)
  }
 }
 pos.needsUpdate=true;body.geometry.computeVertexNormals()
}

// Ambush finale. The painted touchdown circle and capture check share a radius.
const landingRadius=4.6;
function landingZone(){
 const pad=ridge.pad,base=new T.Group();scene.add(base);base.position.copy(pad);
 const c=document.createElement('canvas');c.width=c.height=1024;
 const g=c.getContext('2d');let seed=617;
 const noise=()=>((seed=seed*16807%2147483647)/2147483647);
 g.fillStyle='#464747';g.fillRect(0,0,1024,1024);
 for(let x=0;x<4;x++)for(let y=0;y<4;y++){
  const shade=Math.floor(100+noise()*18);
  g.fillStyle='rgb('+shade+','+(shade+3)+','+(shade+2)+')';
  g.fillRect(x*256+1,y*256+1,253,253);
  g.fillStyle='#ffffff24';g.fillRect(x*256+2,y*256+2,251,2)
 }
 g.strokeStyle='#fff1c3';g.lineWidth=12;g.strokeRect(30,30,964,964);
 g.beginPath();g.arc(512,512,345,0,Math.PI*2);g.lineWidth=23;g.stroke();
 g.fillStyle='#fff4d2';
 for(const x of [357,593])g.fillRect(x,300,74,424);
 g.fillRect(400,478,215,68);
 g.font='bold 65px Arial';g.textAlign='center';g.fillText('LZ   02',512,950);
 for(let i=0;i<65000;i++){
  g.fillStyle=i%2?'#3c301d26':'#e6e1bb16';g.fillRect(noise()*1024,noise()*1024,noise()*6,noise()*3)
 }
 const tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;tex.anisotropy=4;
 const slab=new T.Mesh(new T.PlaneGeometry(10.4,10.4),new T.MeshStandardMaterial({map:tex,roughness:.94}));
 slab.rotation.x=-Math.PI/2;slab.position.y=.018;slab.receiveShadow=true;base.add(slab);
 const rim=ridge.outline=ring(landingRadius,0xffcb38);base.add(rim);rim.position.y=.047;
 for(const s of [-1,1])for(const v of [-1,1]){
  for(const k of [0,1]){
   const x=s*(k?3.65:4.98),z=v*(k?4.98:3.65);
   prop(x,z,.057,.27,.27,.112,0x313942,pole,base);
   const light=prop(x,z,.15,.169,.169,.15,0x46ffbc,ball,base);
   light.material.emissive.setHex(0x157a58)
  }
 }
 const sock=new T.Group();base.add(sock);sock.position.set(-6,0,-5.3);
 prop(0,0,1.92,.07,.07,3.84,0x36382f,pole,sock);
 for(let j=0;j<6;j++){
  const sleeve=prop(.16+j*.31,0,3.72-.018*j*j,1,1,1,j%2?0xfff2cf:0xea5924,new T.CylinderGeometry(.25-j*.028,.222-j*.028,.34,12),sock);
  sleeve.rotation.z=Math.PI/2-.108*j
 }
 ridge.sock=sock
}
function rescueShip(){const ship=huey();scene.add(ship.root);return ship}
function beginPickup(){
 const pad=ridge.pad,h=ridge.hero;
 ridge.outline.visible=false;
 // The low pickup camera sees past the playable plateau into the valley.
 const hills=new T.PlaneGeometry(170,110,68,44);
 hills.rotateX(-Math.PI/2);
 const vert=hills.attributes.position,tones=[];
 for(let i=0;i<vert.count;i++){
  const a=vert.getX(i),b=vert.getZ(i)-32;
  const depth=Math.max(0,-b+.83*Math.abs(a)-15);
  const d=1-Math.exp(-depth*.11);
  const summit=5*Math.sin(a*.21+b*.12)+3*Math.cos(b*.42)+1.4*Math.sin(a*.65-b*.8);
  vert.setY(i,-1.5+d*(summit-1));
  const hue=new T.Color(0xb17e51).lerp(new T.Color(0x849cab),.8*d).multiplyScalar(.75+.024*summit);
  tones.push(hue.r,hue.g,hue.b)
 }
 hills.setAttribute('color',new T.Float32BufferAttribute(tones,3));hills.computeVertexNormals();
 const valley=new T.Mesh(hills,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}));
 valley.position.set(0,0,pad.z-32);scene.add(valley);
 if(grenading)cancelThrow();
 const crew=team().filter(u=>u!==h&&D(u.p,pad)<6.2);
 crew.sort((a,b)=>Math.atan2(a.p.z-pad.z,a.p.x)-Math.atan2(b.p.z-pad.z,b.p.x));
 const waiting=pad.clone().add(V(.08,2.75));
 const x=ridge.flight={...rescueShip(),t:0,from:focus.clone(),angle,zoom,rise:cameraRise,passengers:[]};
 for(const u of units){
  u.circle.visible=false;
  if(u.enemy&&alive(u)&&D(u.p,pad)<22)u.root.visible=false
 }
 for(const u of [...crew,h]){
  takeControl(u);u.watch=false;u.slot=u.focus=u.aware=null;u.raise=u.kick=0;u.path=[];
  const a=crew.length?Math.atan2(u.p.z-pad.z,u.p.x)*.65+((crew.indexOf(u)+.5)*2/crew.length-1)*Math.PI*.35:0;
  const goal=u===h?waiting:pad.clone().add(V(6.9*Math.cos(a),5*Math.sin(a)));
  if(u!==h){
   if(goal.x>4.5&&Math.abs(goal.z-pad.z)<2)goal.z=pad.z+(a<0?-2:2);
   if(goal.z>pad.z&&Math.abs(goal.x)<1.8)goal.x=goal.x<0?-1.8:1.8;
   if(u.tank)goal.z=pad.z+(u.p.z<pad.z?-6:6)
  }
  x.passengers.push({u,goal})
 }
 viewMove=drag=pointer=null;select([]);
 for(const s of shots)scene.remove(s.m);shots.length=0;
 document.body.classList.add('pickup');
 for(const e of effects)retireEffect(e);washAway();effects.length=0;
 const dust=new T.Group();scene.add(dust);dust.position.copy(pad);x.dust=dust;
 for(let j=0;j<24;j++){
  const m=new T.Sprite(new T.SpriteMaterial({map:wispMap(1),color:0xdfb584,transparent:true,opacity:0,depthWrite:false}));
  dust.add(m)
 }
}
// One blade slap at a time, held on x so each helicopter keeps its own rhythm.
function rotorBeat(x,t,level){
 if(ac&&volume&&ac.state==='running'&&t>=(x.beat||0)){
  // A short rotor pulse can decay naturally even if the player pauses or skips.
  x.beat=t+.106;
  if(!x.pulse){
   x.pulse=ac.createBuffer(1,Math.floor(ac.sampleRate*.22),ac.sampleRate);
   const data=x.pulse.getChannelData(0);
   let wind=0;
   for(let i=0;i<data.length;i++){
    const sec=i/ac.sampleRate;
    wind+=Math.min(1,1350/ac.sampleRate)*(Math.random()*2-1-wind);
    data[i]=(wind*2+.36*Math.sin(sec*410))*Math.min(1,sec*125)*Math.exp(-sec*24)
   }
  }
  const src=ac.createBufferSource(),gain=ac.createGain();
  gain.gain.value=volume*.29*level;
  src.buffer=x.pulse;src.connect(gain);gain.connect(ac.destination);src.start()
 }
}
function pickupTick(dt){
 const x=ridge.flight,pad=ridge.pad,h=ridge.hero;
 const t=x.t+=dt,step=(a,b)=>smooth((t-a)/(b-a));
 const arrive=step(.35,6.1),depart=step(11,15.8);
 const approach=1-arrive,board=step(7.3,8.9);
 const ship=x.root;
 ridge.sock.rotation.y=.23*Math.sin(clock*1.5)+.53*arrive*(1-depart);
 ship.position.copy(pad).add(V(24*approach-30*depart*depart,-15*approach-12*depart,.03+7.1*(1-step(2,6.32))+9*depart));
 ship.rotation.z=.12*Math.sin(Math.PI*arrive)-.15*Math.sin(Math.PI*depart);
 ship.rotation.y=-.51*approach-.43*depart;
 x.main.rotation.y=t*29;x.tail.rotation.z=-t*47;
 // The doors slide shut once the Commander is seated, before the skids lift.
 x.door.position.x=1.72*step(6.2,7.15)*(1-step(10.1,10.85));
 if(t>10.75&&!x.shut){x.shut=true;report('lock',ship.position,'',1)}
 for(const c of x.crew)c.look(t);
 const wash=step(3.5,6)*(1-step(11.2,13.6));
 x.dust.children.forEach((m,j)=>{
  const f=(t*.67+j*.619)%1,r=1.7+5.4*f,a=j*2.4+t*.14;
  m.position.set(r*Math.cos(a),.2+.48*f,.86*r*Math.sin(a));
  m.scale.set(1.5+f*3,.64+1.2*f,1);
  m.material.opacity=wash*.28*Math.sin(f*Math.PI)
 });
 rotorBeat(x,t,.08+arrive-depart);
 for(const {u,goal} of x.passengers){
  if(!alive(u)||!u.root.visible)continue;
  if(u===h){
   // Up over the skid, across the floor, then down onto the bench facing forward.
   if(t>=8.4){
    x.boarded??={p:ship.worldToLocal(u.p.clone()),yaw:u.root.rotation.y-ship.rotation.y};
    const walk=step(8.4,9.25),turn=step(8.8,9.5),yaw=x.boarded.yaw+wrap(-Math.PI/2-x.boarded.yaw)*turn;
    const sit=step(9.35,10.05);u.seat={gun:u.seat?.gun,k:sit,drop:.51,stoop:step(7.9,8.5)*(1-sit)};
    u.p.copy(ship.localToWorld(x.boarded.p.clone().lerp(new T.Vector3(.72,.605,.25),walk).add(new T.Vector3(.27*sit,0,0))));
    ship.updateMatrixWorld(true);
    u.root.quaternion.copy(ship.quaternion).multiply(new T.Quaternion().setFromAxisAngle(Y,yaw));
    const stride=x.boarded.p.distanceTo(new T.Vector3(.72,.605,.25))*(walk-(x.boarded.walk||0));x.boarded.walk=walk;
    u.step=(u.step+stride/1.4)%1;
    pose(u,null,stride>.001,dt);continue
   }
   goal.z=pad.z+2.75-2.32*board;
   u.p.y=pad.y+.02+.59*step(7.73,8.23)
  }
  const delta=goal.clone().sub(u.p);delta.y=0;
  const move=Math.min(delta.length(),dt*(u.tank?2.5:3.3));
  if(move>.00001)u.p.add(delta.setLength(move));
  const dir=move>.00001?delta:pad.clone().sub(u.p);
  if(u.tank){if(move)face(u,Math.atan2(dir.x,dir.z),dt);driveTank(u,dt,move);continue}
  face(u,Math.atan2(dir.x,dir.z)-.59,dt);
  u.step=(u.step+move/strideLength(u,move/dt))%1;
  pose(u,null,move>.00001,dt)
 }
 const cut=step(0,1.45),close=step(4.6,7.65)*(1-step(10.2,13));
 focus.copy(x.from).lerp(pad.clone().add(V(2.4*approach+.52*(1-close)-4*depart,.95*close)),cut);
 angle=x.angle+wrap(-.49-x.angle)*cut+.34*close;
 cameraRise=x.rise+(32-x.rise)*cut-16*close;
 zoom=x.zoom+(Math.max(14,17*height/width)-x.zoom)*cut-5.8*close;
 x.lift=cut*(1.55+2.9*approach+3.5*depart);
 camera();
 if(t>=15.65)finish(true)
}
