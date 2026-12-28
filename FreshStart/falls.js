'use strict';
// Living water for Twin Falls: the river from end to end, both falls, the pond,
// the east ford and its spillway, and one good fishing spot.
const tint=c=>new T.Color(c).convertSRGBToLinear();
const rippleSheet=(draw,w=256,h=256)=>{
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d');draw(g,w,h);
 const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return map
};
// Rows of [x, y, z, u, v] joined into one textured sheet.
function waterSheet(rows,material,name){
 const pos=[],uv=[],ids=[],n=rows[0].length;
 for(const r of rows)for(const [x,y,z,u,v] of r){pos.push(x,y,z);uv.push(u,v)}
 for(let i=1;i<rows.length;i++)for(let j=1;j<n;j++){const a=(i-1)*n+j,b=i*n+j;ids.push(a-1,a,b,a-1,b,b-1)}
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();
 const m=new T.Mesh(g,material);m.name=name;m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m
}
const waterTones=[0x2b7280,0x438987,0x78ab96,0xbb945b,0xd9b67c];
function fishModel(back,side,belly,fin){
 const s=sculpt(17),g=new T.Group();
 // Nose along +z, one metre long.
 const rows=[[-.42,.02,.05],[-.3,.05,.09],[-.05,.1,.16],[.18,.1,.16],[.36,.07,.1],[.47,.02,.03]];
 const rings=rows.map(([z,w,h])=>Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return new T.Vector3(w*Math.sin(a),h*Math.cos(a),z)}));
 s.loft(rings,(i,j)=>j<1||j>6?back:j===3||j===4?belly:side);
 const v=(x,y,z)=>new T.Vector3(x,y,z),flap=(a,b,c)=>{s.tri(a,b,c,fin);s.tri(a,c,b,fin,.9)};
 flap(v(0,0,-.38),v(0,.17,-.58),v(0,0,-.5));flap(v(0,0,-.38),v(0,0,-.5),v(0,-.16,-.58));
 flap(v(0,.14,.1),v(0,.26,-.06),v(0,.13,-.12));
 for(const q of [-1,1]){flap(v(q*.08,-.06,.2),v(q*.22,-.12,.08),v(q*.08,-.08,.08));s.geo(sceneryBall,q*.062,.03,.37,.017,.017,.017,0x111614)}
 s.mesh(g);return g
}
// The catch, seen close: a coho salmon with scales, gill plates, jaws and rayed fins.
function salmonModel(){
 const s=sculpt(29),g=new T.Group(),v=(x,y,z)=>new T.Vector3(x,y,z),n=20;
 // [z, half width, height above and below the midline], nose along +z, one metre long.
 const rows=[[-.4,.018,.036,.034],[-.36,.02,.038,.036],[-.3,.028,.05,.047],[-.22,.043,.074,.07],[-.13,.058,.1,.096],[-.03,.068,.119,.115],[.07,.072,.125,.122],[.16,.071,.12,.118],[.23,.068,.111,.11],[.29,.063,.1,.099],[.35,.054,.083,.082],[.4,.043,.065,.063],[.445,.029,.043,.043],[.475,.014,.02,.022]];
 const fine=[];for(let i=1;i<rows.length;i++)for(let k=0;k<3;k++)fine.push(rows[i-1].map((a,j)=>a+(rows[i][j]-a)*k/3));fine.push(rows.at(-1));
 const rings=fine.map(([z,w,up,low])=>Array.from({length:n},(_,i)=>{const a=(i+.5)*2*Math.PI/n,c=Math.cos(a);return v(w*Math.sin(a),(c>0?up:low)*c,z)}));
 const head=i=>!fine[i]||fine[i][0]>.262,skin=(i,j)=>{
  const a=Math.abs(((j+1)*2*Math.PI/n+Math.PI)%(2*Math.PI)-Math.PI),mark=(i*7+j*5+i*j)%9;
  if(a<.75)return head(i)?0x34504a:mark<2?0x16211f:[0x3b5b52,0x34524b,0x43665b][(i+j)%3];
  if(a<1.2)return head(i)?0x5e7a70:mark===4?0x23302d:[0x66877c,0x5b7b72][(i+j)%2];
  if(a<1.85)return head(i)?0xb9a79b:[0xd79a8e,0xcf8c82,0xe0aa9c][(i*2+j)%3];
  if(a<2.45)return head(i)?0xd3d3c8:[0xd2dad6,0xc0cbc8,0xe2e8e4][(i+j*2)%3];
  return 0xf4f1e6
 };
 s.loft(rings,skin,true,.02);
 // Gill plate, cheek line, eye and mouth on each side.
 for(const q of [-1,1]){
  const at=(z,y,out=.003)=>{let i=1;while(i<fine.length-1&&fine[i][0]<z)i++;const [a,b]=[fine[i-1],fine[i]],k=clamp((z-a[0])/(b[0]-a[0]),0,1),w=a[1]+(b[1]-a[1])*k,h=(y>0?a[2]+(b[2]-a[2])*k:a[3]+(b[3]-a[3])*k);return v(q*(w*Math.sqrt(Math.max(.02,1-(y/h)**2))+out),y,z)};
  const line=(points,w,c)=>{for(let i=1;i<points.length;i++)s.bar(points[i-1].toArray(),points[i].toArray(),w,c)};
  line(Array.from({length:9},(_,i)=>{const a=-1.25+i*.29;return at(.3-.052*Math.cos(a),.075*Math.sin(a))}),.011,0x3f4d48);
  line(Array.from({length:7},(_,i)=>{const a=-1+i*.33;return at(.335-.04*Math.cos(a),.05*Math.sin(a))}),.006,0x8f8d80);
  const eye=at(.39,.022,0);s.geo(sceneryBall,eye.x,eye.y,eye.z,.012,.016,.016,0xe3c56a);s.geo(sceneryBall,eye.x+q*.006,eye.y,eye.z,.008,.01,.01,0x0c0f0f);s.geo(sceneryBall,eye.x+q*.012,eye.y+.005,eye.z+.004,.003,.003,.003,0xffffff);
  line([at(.472,-.006),at(.44,-.013),at(.405,-.022),at(.38,-.03)],.007,0x2a2422);
  // The lateral line runs the length of the body.
  line(Array.from({length:12},(_,i)=>at(.25-i*.056,.012-.001*i,.001)),.005,0x7a6f68)
 }
 s.geo(sceneryBall,0,-.024,.452,.017,.014,.035,0xdad6c8);
 // Fins are fans of rays with the skin stretched between them.
 const fan=(roots,tips,web,ray)=>{for(let i=0;i<roots.length;i++){if(i){for(const flip of [0,1]){const a=[roots[i-1],roots[i],tips[i],tips[i-1]];s.quad(...(flip?a.reverse():a),web,.92+.1*(i%2))}}s.bar(roots[i].toArray(),tips[i].toArray(),.006,ray)}};
 const row=(count,f)=>Array.from({length:count},(_,i)=>f(i/(count-1)));
 fan(row(9,k=>v(0,.118-.012*k,.1-.17*k)),row(9,k=>v(0,.215-.075*k-.02*(1-k)**4,.045-.2*k)),0x5a7468,0x31463f);
 fan(row(4,k=>v(0,.064-.008*k,-.235-.03*k)),row(4,k=>v(0,.093-.012*k,-.262-.03*k)),0x5a7468,0x31463f);
 fan(row(7,k=>v(0,-.078+.022*k,-.185-.1*k)),row(7,k=>v(0,-.155+.05*k,-.235-.09*k)),0xc79a8c,0x8a6459);
 fan(row(13,k=>v(0,.034-.068*k,-.395)),row(13,k=>v(0,.15-.3*k,-.555+.075*(1-Math.abs(2*k-1))**1.2)),0x546d63,0x2c3f39);
 for(const q of [-1,1]){
  fan(row(7,k=>v(q*(.062-.004*k),-.05-.012*k,.235-.025*k)),row(7,k=>v(q*(.15-.045*k),-.12-.02*k,.12-.02*k)),0xb79c8e,0x6f5a51);
  fan(row(5,k=>v(q*.035,-.112+.003*k,-.02-.03*k)),row(5,k=>v(q*(.08-.02*k),-.17+.008*k,-.095-.02*k)),0xc9a596,0x8a6459)
 }
 const shape=s.build(),m=new T.Mesh(shape,new T.MeshStandardMaterial({vertexColors:true,roughness:.34,metalness:.12}));m.castShadow=m.receiveShadow=true;g.add(m);
 // The spine bends in a travelling wave that grows toward the tail.
 const p=shape.attributes.position,rest=p.array.slice();
 g.userData.flex=(t,power)=>{for(let i=0;i<p.count;i++){const z=rest[i*3+2],k=clamp((.3-z)/.85,0,1);p.array[i*3]=rest[i*3]+power*.16*k*k*Math.sin(t*20+z*3.4)}p.needsUpdate=true};
 return g
}
function twinFallsWater(bend){
 const lip={x:-49.2,y:8.7},cliff={x:-45.6,top:8.6,mid:-7},upper=x=>-7.1-4*smooth((-x-58)/24)+3*smooth((-x-88)/26);
 const pond={x:50.4,z:-7.6,rx:5.6,rz:4.3},ford={x:34,z:-20.8,open:3.4,path:null,wide:2.55};
 ford.path=routeLine([[40.6,-47],[39.6,-41],[37.4,-34],[34.9,-27],[34,-20.8],[33.6,-13],[33.8,-5],[34.6,2.4]],5.8,'channel').list;
 const at=z=>{const l=ford.path;for(let i=1;i<l.length;i++)if(l[i].z>=z){const a=l[i-1],b=l[i],k=clamp((z-a.z)/(b.z-a.z),0,1);return a.x+(b.x-a.x)*k}return l.at(-1).x};
 // How far the upper bluff reaches along z.
 const rise=z=>smooth((z+37)/7)*(1-smooth((z-3.5)/7));
 const pondD=(x,z)=>Math.hypot((x-pond.x)/pond.rx,(z-pond.z)/pond.rz);
 const hidden=(points,width)=>({...routeLine(points,width,'none',false),hidden:true});
 const routes=[
  hidden([[43,bend(43)],[60,bend(60)],[78,bend(78)],[98,bend(98)],[120,bend(120)]],12.5),
  hidden([[-49,upper(-49)],[-70,upper(-70)],[-95,upper(-95)],[-124,upper(-124)]],11),
  hidden([[-46,-37],[-46,11]],7),hidden([[pond.x-2.4,pond.z],[pond.x+2.4,pond.z]],10),hidden([[40.6,-49],[39.4,-42]],7)
 ];
 // Outside the map the banks lie flat, the pond has a level rim, and the bluff
 // stands straight up behind the falls.
 function shelf(x,z,y){
  if(x<-42){
   const w=rise(z)*smooth((-x-49.8)/2.4),u=smooth((Math.abs(z-upper(x))-5.5)/8);
   return y*(1-rise(z)*(x>-56?1:0))*(1-w)+w*(cliff.top+u*(.35+.5*y))
  }
  const river=smooth((Math.abs(z-bend(x))-6.6)/7),pool=smooth((pondD(x,z)-1.25)/1),gate=z<-40&&x<50?smooth((Math.abs(x-40)-4)/5):1;
  return .012+(y-.012)*Math.min(river,pool,gate)
 }
 const ticks=[],sparkle=0xd8efe6;
 let flow,sheets=[],flood,flooding=0,fishing,frogs=[],chaseTank=null;
 function build(){
  flow=rippleSheet((g,w,h)=>{
   const r=sceneryRandom(5);
   for(let i=0;i<150;i++){
    const x=r()*w,y=r()*h,l=16+r()*46,t=.7+1.7*r();g.strokeStyle=i%4?`rgba(214,240,232,${.16+.34*r()})`:`rgba(18,64,78,${.2+.25*r()})`;g.lineWidth=t;g.lineCap='round';
    for(const o of [-w,0,w]){g.beginPath();g.moveTo(x+o,y);g.quadraticCurveTo(x+o+l/2,y+(r()-.5)*5,x+o+l,y);g.stroke()}
   }
  });
  river();bluff();falls();pondLife();spillway();buoys();fishingSpot()
 }
 function skin(map,extra){return new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.45,side:T.DoubleSide,...extra})}
 function river(){
  // One shoreline runs from the plunge pool to the far country.
  const s=sculpt(23),bank=site(0,0),step=.6,x0=-45.4,x1=119;
  const edge=(d,x,q)=>{const k=Math.hypot(1,bend(x+.5)-bend(x-.5));return bend(x)+q*k*(d===5.42?d:d+(d<1?0:.19*Math.sin(x*.93+q*d)+.11*Math.cos(x*2.7)+.057*Math.sin(11*x)))};
  const depths=[0,2.36,3.26,3.8,4.23,5.42];
  for(let x=x0;x<x1;x+=step)for(const q of [-1,1])for(let i=1;i<depths.length;i++){
   const p=(a,d)=>new T.Vector3(a,.03,edge(d,a,q)),b=x+step,[lo,hi]=q>0?[depths[i-1],depths[i]]:[depths[i],depths[i-1]];
   s.quad(p(x,lo),p(x,hi),p(b,hi),p(b,lo),waterTones[i-1],i>3?.95+.1*s.roll():1)
  }
  const n=Math.ceil((x1+44)/2);
  for(let i=0;i<n;i++){
   const x=i*2-43;if(Math.abs(x)<4)continue;
   const slope=bend(x+1)-bend(x-1),yaw=-Math.atan2(slope,2),k=Math.hypot(1,slope/2);
   if(Math.abs(x)<44)blocks.push({x,z:bend(x),w:2,d:10.8*k,h:.48});
   for(const f of [-1,1]){
    const z=bend(x)+f*5.15*k;
    if(f<0&&Math.abs(x-at(1))<3)continue;
    s.box(x,.2,z,2.04*k,.52,.5,i%2?0x9a927f:0x918976,0,yaw);s.box(x,.48,z,2.06*k,.07,.6,0xb0a893,0,yaw);
    if(i%3===1)s.rod(x,.72,z,.16,.44,0x3c4041);
    if(i%5===2)for(let j=0;j<4;j++)s.box(x,.1+j*.11,z-f*.3,.4,.03,.05,0x5a4a38,0,yaw);
    if(i%4===0)s.box(x,.27,z-f*.262,.5*k,.34,.02,0x6f7a5a,0,yaw);
    if(!(x>37&&x<42&&f<0))for(let j=0;j<6;j++){const a=x-1+j*.36+.2*s.roll(),h=.4+.6*s.roll(),b=bend(a)+f*(3.5+.3*Math.sin(a))*k;s.bar([a,0,b],[a+.12*s.roll(),h,b+.1*s.roll()],.04,j%2?0x7f8341:0x6d7438);if(j%3===2)s.rod(a+.06,h+.05,b+.05,.075,.24,0x7a4d31)}
    if(i%2)stone(s,x+.5,.06,bend(x)+f*4.4*k,.5,.3,.4,0xa8875f)
   }
  }
  s.mesh(bank);
  const rows=[];for(let x=x0;x<=x1;x+=1.5){const r=[];for(let j=0;j<=6;j++)r.push([x,.042,edge(3.5*Math.abs(j-3)/3,x,j<3?-1:1),x/11,j/6*1.1]);rows.push(r)}
  waterSheet(rows,skin(flow),'River flow');
  const count=430,mesh=new T.InstancedMesh(box,new T.MeshStandardMaterial({color:tint(0xa9d8cf),roughness:.6}),count),o=new T.Object3D();
  mesh.frustumCulled=false;mesh.name='Current';scene.add(mesh);
  ticks.push(()=>{
   flow.offset.x=-clock*.16%1;
   for(let i=0;i<count;i++){
    const lane=(i%23)/22*2-1,x=(i*7.31+clock*(2.7-1.3*Math.abs(lane)))%160-43;
    o.position.set(x,.046,bend(x)+lane*3.1+.09*Math.sin(clock*2+i));o.rotation.y=-Math.atan2(bend(x+.5)-bend(x-.5),1);
    o.scale.set(.25+.3*(1+Math.sin(i*3.4)),.012,.03+.02*(i%3));o.updateMatrix();mesh.setMatrixAt(i,o.matrix)
   }
   mesh.instanceMatrix.needsUpdate=true
  })
 }
 const mouths=[-10,-4.3];
 // Stepped sandstone, cut back into a bowl where the water comes over.
 function bluff(){
  const s=sculpt(71),levels=[0,.7,1.7,1.85,3.3,3.5,5,5.2,6.7,6.95,8.1,8.72],cols=[];
  for(let z=-37;z<=11;z+=.85)cols.push(z);
  const bowl=z=>1-Math.min(1,Math.abs((z-cliff.mid)/7.6))**2,ledge=[0,.12,.2,.55,.65,1.05,1.12,1.6,1.7,2.05,2.15,2.5];
  const p=(i,j)=>{
   const z=cols[j],y=levels[i],jag=(terrainNoise(z*1.9,y*2.3,2,8)-.5)*(i===levels.length-1?.4:1.5);
   return new T.Vector3(cliff.x-ledge[i]-1.7*Math.max(0,bowl(z))-jag,y*rise(z)-.05,z+(terrainNoise(z,y*3,2,4)-.5)*.5)
  };
  const tones=[0x8f6f4c,0xa8875f,0xc4a273,0x9c7a51,0xb8946a,0xa58258];
  for(let i=1;i<levels.length;i++)for(let j=1;j<cols.length;j++){
   const wet=mouths.some(m=>Math.abs(cols[j]-m)<2.1),flat=[3,5,7,9].includes(i);
   s.quad(p(i-1,j),p(i-1,j-1),p(i,j-1),p(i,j),flat?(wet?0x5f7348:0x9aa05a):wet?[0x5e5643,0x6b6149][j%2]:tones[Math.floor(i/2)%6],.9+.18*s.roll())
  }
  for(let j=1;j<cols.length;j++){
   const a=p(levels.length-1,j-1),b=p(levels.length-1,j),back=v=>new T.Vector3(-55,v.y-.12,v.z);
   s.quad(a,b,back(b),back(a),0x87904a,.97+.05*s.roll());s.quad(back(a),back(b),b,a,0x87904a)
  }
  // Fallen blocks at the foot, a split rock between the falls and boulders in the pool.
  for(let i=0;i<34;i++){const z=-33+i*1.24,r=.6+1.5*s.roll();if(Math.abs(z-cliff.mid)<7||rise(z)<.3)continue;stone(s,cliff.x+.6+.9*s.roll(),r*.24,z,r*1.2,r,r*1.1,0xa8875f)}
  stone(s,-49,8.9,-7.15,2.6,2.2,2.5,0x9c7a51);stone(s,-48.2,6.7,-7.2,2.2,4.4,2.3,0x8f6f4c);stone(s,-47.4,3.4,-7,2.3,4.4,2.5,0x86684a);stone(s,-46.5,.9,-7.1,2.7,2.6,2.5,0x7b6247);
  for(const [x,z,r] of [[-45.2,-12.4,1.7],[-45.4,-1.6,1.9],[-43.6,-8.4,.9],[-44.2,-5.2,.8],[-44.4,-10.4,1],[-43.2,-3,.9]])stone(s,x,r*.2,z,r*1.2,r*.9,r,0x7b6a52);
  s.mesh().name='Falls bluff';
  for(let i=0;i<26;i++){const z=-33+i*1.6;if(mouths.some(m=>Math.abs(z-m)<2.6)||rise(z)<.7)continue;const k=s.roll();plant(i%4===1?'pine':i%3?'bush':'scrub',-51.4-2.4*k,z,i%4===1?4+3*k:.7+.8*k,1,8.5)}
  for(let i=0;i<16;i++){const z=-32+i*2.6,l=[1.85,3.5,5.2,6.95][i%4];if(mouths.some(m=>Math.abs(z-m)<2.4)||rise(z)<.95)continue;plant('bush',cliff.x-ledge[[3,5,7,9][i%4]]-1.7*Math.max(0,bowl(z))+.1,z,.45+.3*s.roll(),1,l)}
 }
 function falls(){
  // The upper river slides to the brink in one bed.
  const bed=sculpt(29);
  for(let x=-49.6;x>-122;x-=1.6)for(const [a,b,c] of [[-4.6,-3.9,0xbb945b],[-3.9,-2.6,0x78ab96],[-2.6,2.6,0x438987],[2.6,3.9,0x78ab96],[3.9,4.6,0xbb945b]]){
   const v=(x,o)=>new T.Vector3(x,cliff.top+.16,upper(x)+o+(Math.abs(o)>2?.18*Math.sin(x*1.3):0));
   bed.quad(v(x-1.6,a),v(x-1.6,b),v(x,b),v(x,a),c)
  }
  // Plunge pool.
  const ring=(k,y)=>Array.from({length:40},(_,i)=>{const a=i*Math.PI/20,w=1+.05*Math.sin(a*5)+.04*Math.cos(a*9);return new T.Vector3(-45.6+4*k*w*Math.sin(a),y,cliff.mid+7*k*w*Math.cos(a))});
  const pool=(a,b,y,c)=>{const o=ring(a,y),n=ring(b,y);for(let i=0;i<40;i++){const j=(i+1)%40;bed.quad(n[i],o[i],o[j],n[j],c,.98+.04*bed.roll())}};
  pool(1.08,.9,.022,0xbb945b);pool(.93,.8,.036,0x78ab96);pool(.8,.5,.036,0x5f9d95);pool(.5,.001,.036,0x4a918d);
  bed.mesh().name='Upper river';
  const up=[];for(let x=-122;x<=-49.4;x+=1.6)up.push([-3.6,0,3.6].map((o,i)=>[x,cliff.top+.2,upper(x)+o,x/11,i*.45]));
  waterSheet(up,skin(flow),'Upper flow');
  const strands=rippleSheet((g,w,h)=>{
   const r=sceneryRandom(9);g.fillStyle='rgba(150,205,205,.62)';g.fillRect(0,0,w,h);
   for(let i=0;i<210;i++){
    const x=r()*w,y=r()*h,l=40+r()*150;g.strokeStyle=i%5?`rgba(244,255,252,${.25+.5*r()})`:`rgba(58,124,134,${.25+.3*r()})`;g.lineWidth=1+3.4*r();g.lineCap='round';
    for(const o of [-h,0,h]){g.beginPath();g.moveTo(x,y+o);g.quadraticCurveTo(x+(r()-.5)*5,y+o+l/2,x,y+o+l);g.stroke()}
   }
  });
  const veil=strands.clone();veil.needsUpdate=true;veil.repeat.set(1.7,.6);
  for(const [i,z] of mouths.entries())for(const [front,map] of [[0,strands],[.24,veil]]){
   const rows=[],path=[[-52.6,cliff.top+.23],[-50.6,cliff.top+.23],[lip.x-.4,cliff.top+.2],[lip.x,cliff.top+.06]];
   for(let k=1;k<=15;k++){const t=k/15;path.push([lip.x+(3.2+front)*t,(lip.y-.05)*(1-t*t)+.06])}
   let run=0;path.forEach(([x,y],k)=>{
    if(k)run+=Math.hypot(x-path[k-1][0],y-path[k-1][1]);
    const w=1.55+.35*smooth((k-3)/14);
    rows.push(Array.from({length:9},(_,j)=>{const q=j/4-1;return [x+front*(k>3?1:0)+.2*(1-q*q)*(k>3?1:0)+.09*Math.sin(j*2.3+i),y+front*.1,z+q*w+.07*Math.sin(k*1.4+j),j/8,-run/6]}))
   });
   const m=waterSheet(rows,skin(map,{opacity:front?.55:.96,depthWrite:!front,emissive:tint(0x203c3e)}),'Falls');m.castShadow=false
  }
  ticks.push(()=>{strands.offset.y=clock*.62%1;veil.offset.y=clock*.94%1});
  // Churned water at the foot, rings running out over the pool and drifting mist.
  const foam=240,puffs=new T.InstancedMesh(sceneryBall,new T.MeshStandardMaterial({color:tint(0xf1fbf7),roughness:1}),foam),o=new T.Object3D();
  puffs.frustumCulled=false;puffs.name='Foam';scene.add(puffs);
  ticks.push(()=>{
   for(let i=0;i<foam;i++){
    const z=mouths[i%2],a=i*2.39,t=(clock*(.5+.2*Math.sin(i))+i*.37)%1,r=.35+1.5*t;
    o.position.set(-45.6+.15*Math.sin(i*5)+.9*r*Math.max(-.35,Math.sin(a)),.04+.34*Math.sin(Math.PI*t)*(1-t),z+1.05*r*Math.cos(a)+.7*Math.sin(i*1.7));
    o.scale.setScalar((.05+.11*(i%7)/6)*Math.sin(Math.PI*Math.min(1,t+.12)));o.updateMatrix();puffs.setMatrixAt(i,o.matrix)
   }
   puffs.instanceMatrix.needsUpdate=true
  });
  const soft=rippleSheet(g=>{const f=g.createRadialGradient(64,64,0,64,64,64);f.addColorStop(0,'rgba(240,250,248,.75)');f.addColorStop(.5,'rgba(236,248,246,.28)');f.addColorStop(1,'rgba(236,248,246,0)');g.fillStyle=f;g.fillRect(0,0,128,128)},128,128),halo=rippleSheet(g=>{g.strokeStyle='rgba(240,252,248,.85)';g.lineWidth=5;g.beginPath();g.ellipse(64,64,54,54,0,0,7);g.stroke()},128,128);
  ripple.map=halo;
  const lace=rippleSheet((g,w)=>{const r=sceneryRandom(3);for(let i=0;i<420;i++){const a=r()*7,d=(w/2-12)*Math.sqrt(r()),q=1.5+6*r()*(1-d/w*1.6);g.fillStyle=`rgba(244,254,250,${(.25+.6*r())*(1-d/(w/2))+.05})`;g.beginPath();g.ellipse(w/2+d*Math.sin(a),w/2+d*Math.cos(a),q,q*.7,a,0,7);g.fill()}});
  for(const z of mouths)for(const f of [-1,1]){const m=new T.Mesh(new T.PlaneGeometry(1,1),skin(lace,{opacity:.85}));m.name='Foam lace';m.rotation.x=-Math.PI/2;m.position.set(-45,.05+.003*f,z);scene.add(m);ticks.push(()=>{m.rotation.z=f*clock*.35;m.scale.setScalar(4.3+.4*Math.sin(clock*2.2+f))})}
  for(let i=0;i<14;i++){
   const m=new T.Mesh(new T.PlaneGeometry(1,1),skin(soft,{emissive:tint(0x5a6a68),opacity:.4}));m.name='Mist';m.renderOrder=3;fogObject(m);scene.add(m);const z=mouths[i%2]+(i%5-2)*.6;
   ticks.push(()=>{const t=(clock*.13+i/14)%1;m.position.set(-45.3+2.6*t,.5+2.6*t,z+1.4*t*Math.sin(i*2));m.quaternion.copy(cam.quaternion);m.scale.setScalar(1.6+3.4*t);m.material.opacity=.5*Math.sin(Math.PI*t)})
  }
  for(let i=0;i<6;i++){const m=ripple();ticks.push(()=>{const t=(clock*.33+i/6)%1;m.position.set(-45.2,.056,mouths[i%2]);m.scale.set(1.4+4.2*t,1.4+3.4*t,1);m.material.opacity=.6*(1-t)})}
 }
 function ripple(){const m=new T.Mesh(new T.PlaneGeometry(1,1),skin(ripple.map,{opacity:0}));m.rotation.x=-Math.PI/2;m.name='Ripple';fogObject(m);scene.add(m);return m}
 function pondLife(){
  const s=sculpt(37),{x,z,rx,rz}=pond;
  const ring=(k,y)=>Array.from({length:44},(_,i)=>{const a=i*Math.PI/22,w=1+.07*Math.sin(a*3+1)+.05*Math.cos(a*7);return new T.Vector3(x+rx*k*w*Math.sin(a),y,z+rz*k*w*Math.cos(a))});
  const band=(a,b,h0,h1,c)=>{const o=ring(a,h0),n=ring(b,h1);for(let i=0;i<44;i++){const j=(i+1)%44;s.quad(n[i],o[i],o[j],n[j],c,.95+.1*s.roll())}};
  // A muddy rim, then green shallows over dark water.
  band(1.24,1.12,.03,.17,0x7d7a42);band(1.12,1,.17,.06,0x6b5a3a);band(1,.86,.06,.06,0x6f8452);band(.86,.66,.06,.06,0x4d7458);band(.66,.38,.06,.06,0x37635a);band(.38,.001,.06,.06,0x2c5553);
  const pads=[];
  for(let i=0;i<26;i++){
   const a=i*2.4,k=.22+.62*Math.sqrt((i+.5)/26),px=x+rx*k*Math.sin(a),pz=z+rz*k*Math.cos(a),r=.2+.2*s.roll(),turn=s.roll()*6,c=new T.Vector3(px,.085,pz);
   for(let j=0;j<10;j++){const v=q=>new T.Vector3(px+r*Math.sin(turn+q*.58),.092+.012*(q%2),pz+r*Math.cos(turn+q*.58));s.tri(c,v(j),v(j+1),[0x5c8a3a,0x6f9a44,0x4f7c39][i%3],.92+.16*s.roll())}
   if(i%5===1)for(let j=0;j<9;j++){const b=j*.7,q=j<6?.09:.04;s.geo(leaf,px+q*Math.sin(b),.17,pz+q*Math.cos(b),.07,.17,.07,j<6?0xf2c4d4:0xfbe6ea,.7*Math.cos(b),0,-.7*Math.sin(b))}
   if(r>.29)pads.push([px,pz])
  }
  for(let i=0;i<120;i++){
   const a=(i%5)*1.25+.5*s.roll()+(i%3)*.2,k=.95+.2*s.roll(),h=.5+.8*s.roll(),px=x+rx*k*Math.sin(a),pz=z+rz*k*Math.cos(a);
   s.bar([px,.02,pz],[px+.16*(s.roll()-.5),h,pz+.16*(s.roll()-.5)],.035,i%2?0x7f8a3f:0x66763a);if(i%4===0)s.rod(px,h+.06,pz,.085,.26,0x6f4630)
  }
  for(let i=0;i<13;i++){const a=i*2.1,r=.35+.6*s.roll();stone(s,x+rx*1.13*Math.sin(a),.1,z+rz*1.13*Math.cos(a),r*1.2,r*.8,r,i%3?0x8d8468:0x77705a)}
  // A drowned log for the frogs.
  s.bar([x-3.4,.02,z+1.4],[x-.7,.3,z+2.5],.36,0x66503a);s.bar([x-1.6,.2,z+2.1],[x-1.4,.72,z+1.7],.1,0x6f5840);for(let i=0;i<5;i++)s.geo(sceneryBall,x-3+i*.5,.2+i*.05,z+1.55+i*.2,.16,.07,.14,0x6c8a3e);
  s.mesh().name='Pond';
  const rows=[];for(let i=0;i<=8;i++)rows.push(Array.from({length:9},(_,j)=>{const a=j*Math.PI/4,k=i/8*.9;return [x+rx*k*Math.sin(a),.068,z+rz*k*Math.cos(a),(x+rx*k*Math.sin(a))/9,(z+rz*k*Math.cos(a))/9]}));
  const still=flow.clone();still.needsUpdate=true;waterSheet(rows,skin(still,{opacity:.35}),'Pond glint');ticks.push(()=>still.offset.set(.03*Math.sin(clock*.4),.03*Math.cos(clock*.33)));
  // Koi-bright fish circle just under the surface and one leaps now and then.
  for(let i=0;i<7;i++){
   const f=fishModel(...[[0xc9682f,0xe08a45,0xf0d6b0,0xd77a3a],[0xe9e2cf,0xd9743b,0xf4efe0,0xe6b48c],[0x5b6b4a,0x7f8c5c,0xb9b88a,0x55643f]][i%3]);scene.add(f);f.scale.setScalar(.62+.1*(i%3));f.traverse(m=>m.castShadow=false);
   const ringing=ripple(),dir=i%2?1:-1;
   ticks.push(()=>{
    const a=dir*clock*(.2+.03*i)+i*1.7,k=.4+.07*i+.06*Math.sin(clock*.7+i),cycle=(clock+i*5.3)%23,leap=cycle<.9?cycle/.9:0;
    const p=q=>[x+rx*k*Math.sin(q)*.86,z+rz*k*Math.cos(q)*.86],[fx,fz]=p(a),[nx,nz]=p(a+dir*.05);
    f.position.set(fx,leap?.05+1.05*Math.sin(Math.PI*leap):.035,fz);
    f.rotation.set(leap?-1.1*Math.cos(Math.PI*leap):0,Math.atan2(nx-fx,nz-fz)+.16*Math.sin(clock*7+i),0,'YXZ');
    if(cycle<.9)ringing.position.set(fx,.075,fz);const t=(cycle-.75)/1.3;ringing.visible=t>0&&t<1;if(ringing.visible){ringing.scale.setScalar(.5+1.8*t);ringing.material.opacity=.7*(1-t)}
   })
  }
  // Frogs sit on the pads, puff their throats and hop to another.
  for(let i=0;i<5;i++){
   const g=new T.Group(),q=sculpt(61+i),green=[0x6a9a3a,0x7fae48,0x5a8436][i%3];
   q.geo(sceneryBall,0,.09,0,.1,.075,.14,green);q.geo(sceneryBall,0,.12,.1,.08,.055,.075,green);for(const e of [-1,1]){q.geo(sceneryBall,e*.05,.175,.11,.028,.03,.028,0xd9c25a);q.geo(sceneryBall,e*.057,.178,.128,.014,.018,.014,0x15180f);q.geo(sceneryBall,e*.095,.055,-.07,.045,.05,.1,shadeHex(green,.84));q.bar([e*.11,.02,-.12],[e*.15,.02,.02],.035,shadeHex(green,.8));q.bar([e*.07,.08,.08],[e*.1,.01,.14],.03,shadeHex(green,.9))}
   q.mesh(g);g.scale.setScalar(1.5);scene.add(g);
   const throat=prop(0,.12,.075,.1,.07,.1,0xd8d79a,sceneryBall,g),wave=ripple();let from=pads[i%pads.length],to=from,start=-9,next=2+i*1.9;
   ticks.push(()=>{
    if(clock>next){from=to;const near=pads.filter(p=>p!==from&&Math.hypot(p[0]-from[0],p[1]-from[1])<2.7);to=near.length?near[Math.floor(clock*7+i)%near.length]:from;start=clock;next=clock+3.5+(i*1.3+clock)%4}
    const t=clamp((clock-start)/.55,0,1);g.position.set(from[0]+(to[0]-from[0])*t,.09+.62*Math.sin(Math.PI*t),from[1]+(to[1]-from[1])*t);
    if(t<1)g.rotation.y=Math.atan2(to[0]-from[0],to[1]-from[1]);g.scale.set(1.5,1.5,1.5*(1+.35*Math.sin(Math.PI*t)));
    throat.scale.setScalar(.05+.035*Math.max(0,Math.sin(clock*5+i*2)));
    const w=(clock-start-.5)/1.1;wave.visible=w>0&&w<1;if(wave.visible){wave.position.set(to[0],.076,to[1]);wave.scale.setScalar(.5+1.1*w);wave.material.opacity=.55*(1-w)}
   })
  }
 }
 // Orange floats across the river say the water beyond is out of bounds.
 function buoys(){
  for(const x of [-41.6,41.9]){
   const s=sculpt(x*3),g=site(x,bend(x));
   for(let i=0;i<9;i++){s.geo(sceneryBall,0,.12,-3.8+i*.95,.24,.2,.3,i%2?0xf3ead6:0xe8661f);if(i)s.bar([0,.12,-4.75+i*.95+.2],[0,.12,-3.8+i*.95-.2],.05,0x33383a)}
   for(const q of [-1,1]){s.bar([0,.12,q*3.9],[0,.75,q*5.1],.05,0x33383a);s.box(0,.85,q*5.15,.16,1,.16,0xe8661f);s.box(0,1.36,q*5.15,.2,.1,.2,0xf3ead6)}
   s.mesh(g);ticks.push(()=>{g.position.y=.035*Math.sin(clock*1.7+x)})
  }
 }
 // A lined channel carries overflow from the north gate down to the river. The
 // east road crosses it at a low ford.
 function spillway(){
  const s=sculpt(83),path=ford.path,side=path.map((p,i)=>{const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],v=new T.Vector3(b.z-a.z,0,a.x-b.x).normalize();return v});
  const p=(i,o,y=.034)=>new T.Vector3(path[i].x+side[i].x*o,y,path[i].z+side[i].z*o),W=ford.wide;
  const low=i=>Math.abs(path[i].z-ford.z)<ford.open,strip=(i,a,b,c,y,k=1)=>s.quad(p(i,b,y),p(i,a,y),p(i+1,a,y),p(i+1,b,y),c,k);
  for(let i=0;i<path.length-1;i++){
   if(path[i].z>1.2)break;
   const road=low(i)&&low(i+1),mid=(path[i].z+path[i+1].z)/2,foot=Math.abs(mid+6)<1.2;
   // Shaded walls and a stained floor make the bed read as sunk.
   const rows=road?[[-W,-1.5,0x968c76],[-1.5,-.4,0x8a7f69],[-.4,.5,0x6f6e5a],[.5,W,0x9a907a]]:[[-W,-W+.62,0x57544a],[-W+.62,-1.2,0x8a8472],[-1.2,-.35,0x7b7663],[-.35,.45,0x5d6350],[.45,1.3,0x7f7a68],[1.3,W-.3,0x948d7a],[W-.3,W,0xb3ab96]];
   for(const [a,b,c] of rows)strip(i,a,b,c,.034,.95+.09*s.roll());
   if(!road){for(const q of [-1,1])if(!foot){
     const a=p(i,q*(W+.2)),b=p(i+1,q*(W+.2)),yaw=Math.atan2(b.x-a.x,b.z-a.z),l=a.distanceTo(b);
     s.box((a.x+b.x)/2,.22,(a.z+b.z)/2,.42,.56,l+.06,i%2?0x9a927f:0x918976,0,yaw);s.box((a.x+b.x)/2,.52,(a.z+b.z)/2,.54,.08,l+.08,0xb0a893,0,yaw);
     if(Math.abs(mid)<43)blocks.push({x:(a.x+b.x)/2,z:mid,w:.5,d:l,h:.54})
    }
    if(i%3===0)s.quad(p(i,W-.3,.036),p(i,.6-W,.036),p(i,.6-W,.036).add(V(0,.07)),p(i,W-.3,.036).add(V(0,.07)),0x4b493f);
    if(i%2)for(let j=0;j<3;j++){const q=(s.roll()-.5)*3.4,c=p(i,q);stone(s,c.x,.05,c.z,.2+.2*s.roll(),.16,.2,0x8d8468)}
   }else{for(const [u,d] of [[-1.15,.3],[1.15,.3]]){const z=ford.z+u;if(z>=path[i].z&&z<path[i+1].z)s.box(at(z),.036,z,2*W,.006,d*2,0xa07850)}}
   if(road)for(let j=0;j<5;j++){const c=p(i,(s.roll()-.5)*4.6);stone(s,c.x,.045,c.z,.16+.2*s.roll(),.12,.2,0x9c8a6a)}
   // The bed goes under water here once both pumps run.
   if(mid>-43)blocks.push({x:at(mid),z:mid,w:2*W-.1,d:path[i+1].z-path[i].z+.02,h:.1,destroyed:true,ford:true,foot})
  }
  // Depth gauges and warning boards stand at each corner of the crossing.
  for(const q of [-1,1])for(const f of [-1,1]){
   const x=at(ford.z)+q*(W+.35),z=ford.z+f*(ford.open+.2);
   for(let i=0;i<7;i++)s.box(x,.14+i*.26,z,.15,.26,.15,i%2?0xf3ead6:0xc8412f);s.box(x,1.98,z,.2,.08,.2,0x3c4041);blocks.push({x,z,w:.3,d:.3,h:1.9})
  }
  // Headgate at the north end.
  const [gx,gz]=[at(-44.4),-44.6];s.box(gx,.9,gz,7.6,1.9,.7,0x9a927f);s.box(gx,1.92,gz,7.9,.18,.95,0xb0a893);for(const q of [-1.6,1.6]){s.rod(gx+q,.95,gz+.42,1.5,.3,0x4b5a5e,Math.PI/2);s.rod(gx+q,.95,gz+.5,1.16,.3,0x1c2628,Math.PI/2);s.bar([gx+q,1.9,gz],[gx+q,2.9,gz],.09,0x5a5850);handwheel(s,gx+q,2.9,gz+.08,.32,0xb5352a)}
  for(let i=0;i<4;i++)s.box(gx-3.6+i*2.4,2.4,gz-.3,.07,.9,.07,0xd6a63d);s.box(gx,2.8,gz-.3,7.3,.06,.06,0xd6a63d);
  // Timber footbridge for troops.
  const bx=at(-6);for(let i=0;i<17;i++){const x=bx-3.9+i*.49,k=smooth((4.05-Math.abs(x-bx))/1.5),k2=smooth((4.05-Math.abs(x+.1-bx))/1.5);s.box(x,.42*k+.02,-6,.47,.09,1.7,[0x8a6847,0x7a5a3c,0x937050][i%3],0,0,Math.atan((k2-k)*4.2))}
  for(const q of [-1,1]){for(const f of [-1,1])s.bar([bx+f*4,.02,-6+q*.7],[bx+f*2.7,.36,-6+q*.7],.12,0x5f4632);s.bar([bx-2.9,.36,-6+q*.7],[bx+2.9,.36,-6+q*.7],.14,0x5f4632);for(const x of [-3,-1,1,3])s.box(bx+x,.85,-6+q*.86,.1,.95,.1,0x6b4f36);s.bar([bx-3.1,1.3,-6+q*.86],[bx+3.1,1.3,-6+q*.86],.09,0x8a6847)}
  s.mesh().name='Spillway';
  const g=site(at(ford.z)-W-1.5,ford.z+ford.open+1.1),post=sculpt(4);post.box(0,.8,0,.1,1.6,.1,0x5a5850);post.mesh(g);signBoard(g,'EAST FORD',0,.07,1.5,1.7);
  // Water arrives as a surge, then settles at depth.
  const n=path.findIndex(v=>v.z>1),rows=[],top=[];
  for(let i=0;i<=n;i++){const w=low(i)?W+.35:W;rows.push([-1,-.55,0,.55,1].map(o=>{const v=p(i,o*w);return [v.x,0,v.z,i/12,.5]}));top.push([-1,-.5,0,.5,1].map((o,j)=>{const v=p(i,o*w*.97);return [v.x,.016,v.z,i/14,j/4*.8]}))}
  const deep=waterSheet(rows,new T.MeshStandardMaterial({color:tint(0x2f7884),roughness:.35,side:T.DoubleSide}),'Ford water'),race=flow.clone();race.needsUpdate=true;
  const chop=waterSheet(top,skin(race),'Ford flow'),whites=new T.InstancedMesh(sceneryBall,new T.MeshStandardMaterial({color:tint(0xeef9f4),roughness:1}),150),o=new T.Object3D();whites.frustumCulled=false;scene.add(whites);
  const jets=[-1.6,1.6].map(q=>waterSheet(Array.from({length:7},(_,i)=>{const t=i/6;return [-.5,-.2,.2,.5].map((a,j)=>[gx+q+a,.95-.85*t*t+.1*(1-t),gz+.6+1.9*t,j/3,-t*.6])}),skin(race,{color:tint(0xe6f6f2)}),'Gate jet'));
  for(const m of [deep,chop,whites,...jets])m.visible=false;
  flood={begin(){
    if(flooding)return;flooding=clock;for(const m of [deep,chop,whites,...jets])m.visible=true;report('surge',ford)
   },
   get full(){return !!flooding&&clock-flooding>3.4},
   tick(dt){
    if(!flooding)return;
    const t=clock-flooding,k=clamp(t/2.8,0,1),i=Math.round(k*n),level=.05+.12*smooth((t-2)/2.4);
    deep.geometry.setDrawRange(0,i*24);chop.geometry.setDrawRange(0,i*24);deep.position.y=level;chop.position.y=level+.012;race.offset.x=-clock*.42%1;
    for(let j=0;j<150;j++){
     // A boiling front first, then broken water against the four gauges.
     const front=k<1,u=(clock*1.7+j*.31)%1,r=j*.618%1,q=j*.377%1,lag=Math.min(6,-Math.log(1-r*.98)*1.5);
     const v=front?p(clamp(Math.round(k*n-lag),0,n),(q*2-1)*(W-.2)):V(at(ford.z)+(j%2?1:-1)*(W+.12+.3*u),ford.z+(j%4<2?1:-1)*(ford.open+.2)+(q-.5)*.8+.5*u);
     if(front)v.z+=(r-.5)*.8;
     o.position.set(v.x,level+(front?.04+.3*Math.exp(-lag)*Math.sin(Math.PI*u):.01),v.z);o.scale.setScalar((front?(.05+.15*q)*Math.exp(-lag*.35):j<60?.03+.05*q:0)*Math.sin(Math.PI*u)+.0001);o.updateMatrix();whites.setMatrixAt(j,o.matrix)
    }
    whites.instanceMatrix.needsUpdate=true;
    // Anyone caught in the bed is carried to the nearer bank before it closes.
    if(!flood.shut)for(const u of units)if(alive(u)&&u.p.z<1&&Math.abs(u.p.z+6)>1.2){const c=at(u.p.z),r=u.tank?1.3:.45;if(Math.abs(u.p.x-c)<W+r&&t>1.6){u.p.x+=Math.sign(u.p.x-c||1)*dt*4.5;if(u.path.length)u.path=[]}}
    if(!flood.shut&&t>3.4){flood.shut=true;for(const b of blocks)if(b.ford&&!b.foot)b.destroyed=false;sceneryVersion++}
   }}
 }
 // Blue armor tries the ford. It turns back if the water is up.
 function armorAtFord(dt){
  const c=chaseTank;if(!c)return;
  const u=c.u;if(!alive(u)){chaseTank=null;return}
  c.t+=dt;u.root.visible=c.t<9;
  const line=[[52,-23.4],[41.4,-22.4]],stop=line[1],go=(x,z,speed,back)=>{const d=Math.hypot(x-u.p.x,z-u.p.z);if(d<.1)return true;const l=Math.min(d,speed*dt),yaw=Math.atan2(x-u.p.x,z-u.p.z);u.p.x+=(x-u.p.x)/d*l;u.p.z+=(z-u.p.z)/d*l;u.p.y=horizon.surface(u.p.x,u.p.z);face(u,back?yaw+Math.PI:yaw,dt);driveTank(u,dt,back?-l:l);return false};
  if(!c.halt){if(go(...stop,Math.min(4.6,Math.max(1.2,1.4*Math.hypot(stop[0]-u.p.x,stop[1]-u.p.z)+.4)))){c.halt=c.t;speak(u,'Too deep! We cannot get across. Back up!',3.2)}}
  else if(c.t-c.halt>1.7&&go(...line[0],3.6,true)){scene.remove(u.root,u.circle);units.splice(units.indexOf(u),1);chaseTank=null;return}
  u.circle.position.copy(u.p)
 }
 function stopArmor(){const u=fieldUnit('tank',52,-23.4,true,-Math.PI/2);u.actor=u.holdFire=true;chaseTank={u,t:0}}
 // The best seat on the river. A lawn chair, a rod already cast and a cooler.
 function fishingSpot(){
  const x=39.5,z=.1,shore=bend(x)-5.15,g=site(x-.55,z-.35),s=sculpt(8),pale=0xe4e2d6;
  g.rotation.y=.25;
  for(const q of [-1,1]){s.bar([q*.3,0,-.3],[q*.3,.44,.28],.035,pale);s.bar([q*.3,0,.3],[q*.3,.44,-.26],.035,pale);s.bar([q*.3,.42,-.24],[q*.3,1.02,-.5],.035,pale);s.bar([q*.34,.66,-.34],[q*.34,.66,.24],.045,0xb98a5b);s.bar([q*.34,.44,.24],[q*.34,.66,.24],.03,pale)}
  for(let i=0;i<6;i++){s.box(0,.43,-.22+i*.095,.6,.018,.075,i%2?0xf2ead2:0x2f8f7a);s.box(0,.5+i*.095,-.275-i*.041,.6,.075,.018,i%2?0x2f8f7a:0xf2ead2,-.42)}
  s.mesh(g);
  const c=site(x-1.45,z-.2),b=sculpt(9);b.box(0,.2,0,.62,.4,.42,0xc8412f);b.box(0,.43,0,.66,.08,.46,0xf3ead6);b.bar([-.3,.3,.24],[.3,.3,.24],.03,0xf3ead6);b.box(.5,.06,.1,.22,.12,.3,0x4f7f4a);b.mesh(c);
  for(const q of [-.13,.13]){const f=sculpt(3);f.bar([q,0,0],[q*.1,.5,0],.035,0x6b4f36);f.bar([q*.1,.5,0],[q*.9,.62,0],.03,0x6b4f36);f.mesh(site(x+.28,shore-.42))}
  // The rod is a chain, so it can bow under load.
  const rod=new T.Group(),links=[];scene.add(rod);rod.name='Fishing rod';
  const grip=sculpt(2);grip.bar([0,0,-.34],[0,0,.12],.05,0x9a6b42);grip.bar([0,0,-.36],[0,0,-.33],.06,0x26292a);grip.rod(0,-.09,.06,.15,.07,0x9aa1a2,0,0,Math.PI/2);grip.mesh(rod);
  const crank=new T.Group();crank.position.set(.06,-.09,.06);rod.add(crank);prop(.03,0,0,.03,.03,.14,0x33383a,box,crank);prop(.06,.06,0,.06,.035,.035,0xf3ead6,box,crank);
  let last=rod;for(let i=0;i<7;i++){const l=new T.Group();l.position.z=i?.3:.12;last.add(l);const m=sculpt(i+1);m.bar([0,0,0],[0,0,.31],.03-.0033*i,i%2?0x27596b:0x2f6f80);if(i)m.rod(0,.022,0,.03,.02,0xd8d8d0,Math.PI/2);m.mesh(l);links.push(l);last=l}
  const tip=new T.Object3D();tip.position.z=.3;last.add(tip);
  const line=prop(0,0,0,.013,.013,1,0xf4f6f2);line.castShadow=false;
  const bob=new T.Group();scene.add(bob);prop(0,0,.05,.13,.13,.1,0xd8392b,sceneryBall,bob);prop(0,0,0,.12,.12,.08,0xf5f1e4,sceneryBall,bob);
  const fish=salmonModel();fish.scale.setScalar(.88);scene.add(fish);fish.visible=false;
  const rings=[ripple(),ripple(),ripple()],spray=Array.from({length:14},()=>{const m=prop(0,0,-1,.07,.07,.07,0xdff4ee,sceneryBall);m.visible=false;m.castShadow=false;return m});
  const spark=glint(x+.3,1.5,z+.3,8),rest={p:V(x+.28,shore-.95,.42),yaw:-.75,tilt:-.5},cast=V(x-1.75,shore+2.2,.06);
  const job={x,z,r:1.7,dock:V(x+.32,z-.12),yaw:-.35,time:0,found:false,again:0,worker:null,
   pose(u,remember){
    const t=job.time,k=smooth(t/.55)*(1-smooth((t-5.5)/.5)),pull=t>2.2&&t<4.2?1:0,fwd=X.clone().applyQuaternion(u.root.quaternion);
    u.model.position.y=0;u.carbine.visible=k<.08;
    swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(fwd,(t<.6?.3*smooth(t/.4):.06-.2*pull*(.6+.4*Math.sin(t*6)))*k));
    const hold=rod.localToWorld(V(0,-.22,0)),wind=t<4.4?crank.localToWorld(V(.09,.0,.06)):t<5.7?fish.localToWorld(V(-.02,.3,-.03)):hold;
    reachLeft(u,remember,hold,k,V(-.8,0,-1),'R');reachLeft(u,remember,wind,k*smooth((t-.7)/.3),V(.8,0,-1),'L')
   }};
  const splash=(p,from)=>spray.forEach((m,i)=>{const t=(job.time-from-.02*(i%3))/.62;if(from<0||t<0||t>1){if(from===3.95)m.visible=false;return}m.visible=true;const a=i*2.4;m.position.set(p.x+.65*t*Math.sin(a),.08+(1+.3*(i%4))*t*(1-t)*2.4,p.z+.65*t*Math.cos(a));m.scale.setScalar(.09*(1-t)+.02)});
  const ease=(a,b,t)=>smooth((t-a)/(b-a));
  fishing={job,glint:spark,found:()=>job.found,tick(dt){
   const squad=team(),free=v=>alive(v)&&!v.tank&&!v.toss&&!v.climb&&!v.reload&&!v.fleeing&&!v.openCase&&!v.aid&&D(v.p,job)<job.r;
   const danger=units.some(v=>v.enemy&&alive(v)&&!v.actor&&D(v.p,job)<6);
   const drop=()=>{const u=job.worker;u.carbine.visible=true;u.stationJob=job.worker=null};
   if(job.worker&&(!free(job.worker)||danger||job.worker.path.length&&job.time<5.4)){if(job.worker.path.length)job.worker.skipJob=job;drop();job.time=0;fish.visible=false;for(const m of spray)m.visible=false}
   for(const v of squad)if(v.skipJob===job&&(!v.path.length||D(v.p,job)>job.r))v.skipJob=null;
   if(!job.worker&&!danger&&clock>job.again){
    const u=squad.find(v=>free(v)&&!v.stationJob&&v.skipJob!==job&&staysIn(v,job,job.r)&&(!job.found||v.hp<v.max));
    if(u){takeControl(u);u.slot=u.focus=null;u.watch=false;u.path=[];u.stationJob=job;job.worker=u;job.time=0}
   }
   const u=job.worker;
   if(u&&D(u.p,job.dock)<=.05){
    const before=job.time,t=job.time+=dt,past=a=>before<a&&t>=a;
    if(past(.3))speak(u,job.found?'One more cast.':'Hold on. I have a bite!',2.2);
    if(past(3.95))report('splash',u.p);
    if(past(5.1)){u.hp=Math.min(u.max,u.hp+30);sound(780,.05,.3);say(job.found?'Another salmon • +30 HP':'Easter egg found: gone fishing • Salmon for lunch, +30 HP');if(!job.found){job.found=true;spark.visible=false}refresh()}
    if(t>=6){drop();job.time=0;job.again=clock+20;fish.visible=false}
   }
   const t=job.time,held=u&&t>0?ease(.15,.7,t)*(1-ease(5.45,6,t)):0;
   if(held){const hand=u.p.clone().add(V(.18,.42,1.02));rod.position.copy(rest.p).lerp(hand,held)}else rod.position.copy(rest.p);
   const fight=t>1&&t<4.3?ease(1,1.5,t)*(1-ease(4,4.3,t)):0,tug=Math.sin(clock*13)*.35+Math.sin(clock*7.3)*.3;
   rod.rotation.set(rest.tilt-held*(.2+.42*fight+.12*fight*Math.sin(t*5)),rest.yaw+.3*held,0,'YXZ');
   for(const l of links)l.rotation.x=.012+fight*(.13+.035*tug);
   if(fight)crank.rotation.x=t*13;
   rod.updateMatrixWorld(true);
   const end=tip.getWorldPosition(new T.Vector3()),nibble=.02*Math.sin(clock*2.1)+(Math.sin(clock*.9)>.93?-.05:0);
   let hook=cast.clone();hook.y+=nibble;
   if(t>.9&&t<3.95){const k=ease(1.2,3.95,t);hook.set(cast.x+.9*k+.6*Math.sin(t*3.1)*(1-k),.02,cast.z-.85*k+.2*Math.sin(t*5)*(1-k))}
   if(t>=3.95){
    // Out of the water, over the wall and into the hand.
    const from=V(cast.x+.9,cast.z-.85,.05),palm=u?u.p.clone().add(V(-.2,.6,.93)):from,k=ease(3.95,4.75,t);
    fish.visible=t<5.75;fish.position.copy(from).lerp(palm,k);fish.position.y+=1.15*Math.sin(Math.PI*k);
    fish.rotation.set(-1.35+.25*Math.sin(clock*19)*(1-ease(5,5.4,t)),.5+.3*Math.sin(clock*23)*(1-ease(5,5.4,t)),1.25*ease(4.2,4.8,t),'YXZ');
    fish.userData.flex(clock,1-.75*ease(4.9,5.4,t));
    hook=fish.position.clone();hook.y+=.3;if(t>5.4)hook.lerp(cast,ease(5.4,6,t))
   }else if(!u)fish.visible=false;
   bob.position.copy(hook);bob.visible=t<3.95||t>5.6;bob.rotation.z=.2*Math.sin(clock*1.6);
   const v=hook.clone().sub(end),len=v.length();line.position.copy(end).addScaledVector(v,.5);line.scale.y=len;line.quaternion.setFromUnitVectors(Y,v.normalize());
   splash(V(cast.x+.9,cast.z-.85),u?3.95:-1);
   rings.forEach((m,i)=>{const speed=fight?1.7:.4,w=(clock*speed+i/3)%1;m.position.set(hook.x,.058,t>=3.95?cast.z-.85:hook.z);m.scale.setScalar(.2+(fight?1.4:.8)*w);m.material.opacity=(fight?.8:.4)*(1-w)*(t>4.9?0:1)})
  }}
 }
 return {routes,shelf,build,ford,at,pond,get flood(){return flood},get fishing(){return fishing},get chase(){return chaseTank},stopArmor,
  bridgeAt:(x,z)=>Math.abs(z+6)<.95&&Math.abs(x-at(-6))<4.1?.46*smooth((4.05-Math.abs(x-at(-6)))/1.5):0,
  tick(dt){for(const f of ticks)f(dt);flood.tick(dt);fishing.tick(dt);armorAtFord(dt)}}
}
