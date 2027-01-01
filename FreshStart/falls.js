'use strict';
// Living water for Twin Falls: the river from end to end, both falls, the pond,
// and one good fishing spot.
const tint=c=>new T.Color(c).convertSRGBToLinear();
const rippleSheet=(draw,w=256,h=256)=>{
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d');draw(g,w,h);
 const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;return map
};
// Rows of [x, y, z, u, v] joined into one textured sheet. A sixth value fades a
// point out and a seventh lifts it toward white.
function waterSheet(rows,material,name){
 const pos=[],uv=[],ids=[],shade=[],n=rows[0].length;
 for(const r of rows)for(const [x,y,z,u,v,a=1,k=1] of r){pos.push(x,y,z);uv.push(u,v);shade.push(k,k,k,a)}
 for(let i=1;i<rows.length;i++)for(let j=1;j<n;j++){const a=(i-1)*n+j,b=i*n+j;ids.push(a-1,a,b,a-1,b,b-1)}
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();if(rows[0][0].length>5){g.setAttribute('color',new T.Float32BufferAttribute(shade,4));material.vertexColors=true}
 const m=new T.Mesh(g,material);m.name=name;m.receiveShadow=true;m.frustumCulled=false;scene.add(m);return m
}
const waterTones=[0x2b7280,0x438987,0x78ab96,0xbb945b,0xd9b67c];
// Koi, each with its own patches laid over pale scales.
function koi(i){
 const [base,patch,ink,fin]=[[0xf3ece0,0xe0561f,0x23262a,0xf6e3cf],[0xe98a2b,0xf2b04a,0x9c4a1c,0xf3bd72],[0xf4efe6,0xd8402a,0xd8402a,0xf5ece2],[0x2b3036,0xd96a26,0xf0e6d6,0x474d54],[0xf0c64c,0xf7dc86,0xc88f2c,0xf5dc98]][i%5];
 const r=sceneryRandom(i*7+3),spots=Array.from({length:4},(_,k)=>[7+k*9+5*r(),r()*2-1,4+4*r(),k%2?ink:patch]);
 return salmonModel({fin,ray:shadeHex(fin,.78),skin:(ring,a,j,head)=>{
  const side=j<10?1:-1,scale=(ring+j)%2?1:.93;
  if(a>2.3)return shadeHex(base,.98);
  for(const [at,lean,size,c] of spots)if(Math.hypot(ring-at,(side*a-lean)*4.2)<size)return shadeHex(c,scale);
  return shadeHex(base,head?1:scale)
 }})
}
// A tree frog with folding legs, a throat that fills and eyes that blink.
function frog(i){
 const g=new T.Group(),body=new T.Group(),q=sculpt(61+i),[skin,dark,pale]=[[0x6fa83a,0x4c7d2b,0xe2e0a4],[0x8aa83c,0x5f7a2a,0xe9dfa8],[0x4f9148,0x356a35,0xdde2ae],[0x93853d,0x665c2b,0xe6d9a6]][i%4];
 g.add(body);
 q.geo(sceneryBall,0,.088,-.02,.098,.068,.13,skin);q.geo(sceneryBall,0,.108,.085,.082,.052,.075,skin);q.geo(sceneryBall,0,.066,.03,.082,.05,.12,pale);
 for(let k=0;k<7;k++)q.geo(sceneryBall,.06*Math.sin(k*2.3),.145-.012*(k%3),-.09+.026*k,.017,.009,.02,dark);
 for(const e of [-1,1]){
  q.bar([e*.066,.13,.07],[e*.075,.105,-.12],.012,shadeHex(skin,1.18));q.bar([e*.012,.098,.158],[e*.074,.095,.1],.008,dark);
  q.geo(sceneryBall,e*.05,.158,.095,.033,.032,.034,skin);q.geo(sceneryBall,e*.063,.164,.108,.024,.025,.022,0xe6bd3c);q.geo(sceneryBall,e*.074,.165,.117,.012,.009,.014,0x11130e);q.geo(sceneryBall,e*.018,.118,.156,.006,.005,.005,dark);
  q.bar([e*.075,.075,.07],[e*.115,.045,.09],.026,skin);q.bar([e*.115,.045,.09],[e*.1,.008,.13],.02,skin);for(const t of [-.03,0,.03])q.bar([e*.1,.006,.13],[e*.1+t,.004,.162-Math.abs(t)*.3],.009,shadeHex(skin,1.1))
 }
 q.mesh(body);
 const throat=prop(0,.076,.115,.06,.045,.055,pale,sceneryBall,body),tongue=prop(0,.09,.2,.012,.012,.1,0xd9707a,box,body),lids=[-1,1].map(e=>prop(e*.063,.17,.107,.027,.022,.025,shadeHex(skin,.92),sceneryBall,body));
 // Thigh, shin and long foot fold flat on the pad and stretch out behind in flight.
 const legs=[-1,1].map(e=>{
  const hip=new T.Group(),knee=new T.Group(),ankle=new T.Group();hip.position.set(e*.07,.06,-.08);knee.position.set(0,0,.15);ankle.position.set(0,0,.15);body.add(hip);hip.add(knee);knee.add(ankle);
  const a=sculpt(4),b=sculpt(5),c=sculpt(6);a.bar([0,0,0],[0,0,.15],.042,skin);a.bar([0,.018,.03],[0,.018,.12],.03,dark);a.mesh(hip);b.bar([0,0,0],[0,0,.15],.028,shadeHex(skin,.94));b.mesh(knee);
  c.bar([0,0,0],[0,0,.08],.018,shadeHex(skin,.9));for(const t of [-.035,0,.035])c.bar([0,0,.07],[t,0,.135],.011,shadeHex(skin,1.08));c.mesh(ankle);
  return (k)=>{hip.rotation.y=e*(.75+2.25*k);knee.rotation.y=-e*(2.75-2.6*k);ankle.rotation.y=e*(2.55-2.5*k);hip.rotation.x=.12*k}
 });
 g.traverse(m=>m.castShadow=false);
 return {g,body,throat,tongue,lids,legs}
}
// One koi and its lap of a pond. The zoo in the Test Range has some too.
function pondKoi(i,{x,z,rx,rz,level},ripple){
 const f=koi(i),size=.72+.13*(i*2%4),dir=i%2?1:-1,rings=[ripple(),ripple()],drops=Array.from({length:7},()=>{const m=prop(0,-1,0,.05,.05,.05,0xdff4ee,sceneryBall);m.castShadow=false;return m});
 let end;scene.add(f);f.scale.setScalar(size);f.traverse(m=>m.castShadow=false);
 const lap=dir*(.13+.017*i),k=.3+.056*i,period=19+i*2.7;
 const p=a=>{const c=k+.07*Math.sin(a*2.3+i);return [x+rx*c*Math.sin(a),z+rz*c*Math.cos(a)]};
 // Shot: belly up at the surface. Blown up: out of the water in two halves.
 quarry(f,f,'fish',.42,.02,(source,blast)=>{
  for(const m of [...rings,...drops])m.visible=false;
  end={t:0,roll:f.rotation.z,y:f.position.y};plop(f.position.clone().setY(level+.27),blast?1.3:.7);
  if(blast&&!kids)burst(f,f.children[0],[],source,3.2)
 });
 return dt=>{
  if(Math.hypot(focus.x-x,focus.z-z)>zoom+22)return;
  if(end){
   end.t+=dt;const k=smooth(end.t/1.2);
   f.position.y=end.y+(level-.03*size-end.y)*k+.012*Math.sin(clock*1.4+i);f.rotation.set(0,f.rotation.y+.05*dt*dir,end.roll+(Math.PI*.94-end.roll)*k+.05*Math.sin(clock*.9+i),'YXZ');
   f.userData.flex(0,.2*(1-k));return
  }
  const surge=.5*Math.sin(clock*.8+i*2),a=clock*lap+i*1.7+surge*Math.sign(lap)*.22,cycle=(clock+i*5.3)%period,leap=cycle<1?cycle:0,[fx,fz]=p(a),[nx,nz]=p(a+dir*.04),[bx,bz]=p(a-dir*.12);
  const yaw=Math.atan2(nx-fx,nz-fz),bend=wrap(yaw-Math.atan2(fx-bx,fz-bz));
  f.position.set(fx,leap?.12+1.15*Math.sin(Math.PI*leap):.115+.012*Math.sin(clock*1.1+i),fz);
  f.rotation.set(leap?-1.15*Math.cos(Math.PI*leap):0,yaw,leap?dir*.9*Math.sin(Math.PI*leap):-.35*bend,'YXZ');
  // Add up the beat, so easing the pace never whips the tail.
  const step=clamp(clock-(f.userData.last??clock),0,.1);f.userData.last=clock;
  f.userData.flex(f.userData.beat=(f.userData.beat??i)+step*(leap?.62:.2+.018*i+.07*Math.cos(clock*.8+i*2)),leap?.9:.75);
  // One ring as it breaks the surface and a splash where it comes down.
  rings.forEach((m,j)=>{const t=(cycle-(j?.96:.03))/1.5;m.visible=t>0&&t<1;if(!m.visible)return;if(cycle<1||j&&!m.userData.set){m.position.set(fx,level+.012,fz);m.userData.set=j}if(t>.9)m.userData.set=0;m.scale.setScalar(.4+(j?2.6:1.5)*t);m.material.opacity=.75*(1-t)});
  drops.forEach((m,j)=>{const t=(cycle-.97)/.5;m.visible=t>0&&t<1;if(m.visible){const b=j*.9,o=rings[1].position;m.position.set(o.x+.5*t*Math.sin(b),level+(1+.4*(j%3))*2.2*t*(1-t)*.5,o.z+.5*t*Math.cos(b));m.scale.setScalar(.06*(1-t)+.012)}})
 }
}
// One frog and the pads it may land on.
function pondFrog(i,landing,level,ripple){
 const {g,body,throat,tongue,lids,legs}=frog(i),wave=ripple(),size=1.45+.2*(i%3),r=sceneryRandom(i+11);
 scene.add(g);let from=landing[i*2%landing.length],to=from,start=-9,next=1.5+i*1.3,yaw=r()*6,want=yaw,croak=r()*5,snap=3+r()*6;
 while(from.frog)from=landing[(landing.indexOf(from)+1)%landing.length];from.frog=g;to=from;
 // A bang sends it to the next pad. Shot: flat on its back. Blown up: legs everywhere.
 let end;const limbs=[...body.children].filter(o=>o.isGroup);
 const target=quarry(g,body,'frog',.26,.12,(source,blast)=>{
  end={t:0,y:g.position.y};wave.visible=tongue.visible=false;from.frog=to.frog=null;report('splat',g.position,'',.5);
  if(blast&&!kids)burst(g,body.children[0],limbs,source,3);else if(!kids)spray(g.position.clone().add(V(0,0,.15)),false,.35,source)
 });
 target.awebo.scare=(q,radius)=>{if(D(q,g.position)<radius)next=Math.min(next,clock+.1*(i%4))};
 return dt=>{
  if(end){
   end.t+=dt;const k=smooth(end.t/.35),rest=from.g.position.y+.02,h=clamp(end.t/.45,0,1);
   g.position.y=end.y+(rest-end.y)*h+.35*Math.sin(Math.PI*h);body.rotation.x=0;g.rotation.z=Math.PI*k;g.scale.setScalar(size);g.position.y+=.17*size*k;
   for(const pose of legs)pose(.55*k+.04*Math.sin(end.t*30)*Math.max(0,1-end.t));for(const l of lids)l.visible=true;return
  }
  if(clock>next){
   const near=landing.filter(p=>!p.frog&&Math.hypot(p.x-from.x,p.z-from.z)<3.1);
   if(near.length){to=near[Math.floor(r()*near.length)];to.frog=g;want=Math.atan2(to.x-from.x,to.z-from.z);start=clock+.75;next=clock+4+5*r()}else{want=yaw+(r()-.5)*2;next=clock+1.5+2*r()}
  }
  // Turn to face the jump, crouch, spring with legs trailing, then settle.
  const t=clock-start,far=Math.hypot(to.x-from.x,to.z-from.z),air=.34+.1*far,u=clamp(t/air,0,1),flying=t>0&&u<1;
  const crouch=t<0?smooth((t+.3)/.26):0,squash=t>air?Math.max(0,1-(t-air)/.3):0;
  yaw+=clamp(wrap(want-yaw),-dt*5,dt*5);
  if(u>=1&&from!==to){from.frog=null;from=to;to.dip=1;croak=clock+.8+2*r()}
  const base=(flying?level+.03:from.g.position.y+.016);
  g.position.set(from.x+(to.x-from.x)*(from===to?0:u),base+(flying?(.3+.2*far)*Math.sin(Math.PI*u):0),from.z+(to.z-from.z)*(from===to?0:u));
  g.rotation.set(flying?-.75*Math.cos(Math.PI*u):0,yaw,0,'YXZ');
  const breath=.03*Math.sin(clock*3.2+i);g.scale.set(size*(1+.12*crouch+.16*squash),size*(1-.24*crouch-.3*squash+breath*.6),size*(1+(flying?.14*Math.sin(Math.PI*u):0)));
  const kick=flying?smooth(u/.18)*(1-smooth((u-.66)/.3)):0;for(const pose of legs)pose(kick);
  body.rotation.x=-.12-.16*crouch+.02*Math.sin(clock*1.3+i);
  // A run of croaks, then quiet. Eyes shut for a moment every few seconds.
  if(clock>croak+2.2)croak=clock+3+6*r();
  const c=clock>croak&&!flying?Math.max(0,Math.sin((clock-croak)*8.6)):0;throat.scale.set(.055+.024*c,.037+.018*c,.045+.024*c);throat.position.set(0,.069-.021*c,.117+.01*c);
  const blink=(clock+i*1.37)%3.4<.13||flying&&u>.75;for(const l of lids)l.visible=blink;
  if(clock>snap+.24)snap=clock+4+7*r();const lick=clock>snap&&!flying&&t>air?Math.sin(Math.PI*(clock-snap)/.24):0;tongue.visible=lick>.05;tongue.scale.z=.2*lick+.001;tongue.position.z=.15+.1*lick;
  const w=(t-air)/1.1;wave.visible=w>0&&w<1;if(wave.visible){wave.position.set(from.x,level+.01,from.z);wave.scale.setScalar(from.r*2+1.5*w);wave.material.opacity=.6*(1-w)}
 }
}
// The catch, seen close: a coho salmon with scales, gill plates, jaws and rayed fins.
function salmonModel(coat){
 const s=sculpt(29),g=new T.Group(),v=(x,y,z)=>new T.Vector3(x,y,z),n=20;
 // [z, half width, height above and below the midline], nose along +z, one metre long.
 const rows=[[-.4,.018,.036,.034],[-.36,.02,.038,.036],[-.3,.028,.05,.047],[-.22,.043,.074,.07],[-.13,.058,.1,.096],[-.03,.068,.119,.115],[.07,.072,.125,.122],[.16,.071,.12,.118],[.23,.068,.111,.11],[.29,.063,.1,.099],[.35,.054,.083,.082],[.4,.043,.065,.063],[.445,.029,.043,.043],[.475,.014,.02,.022]];
 const fine=[];for(let i=1;i<rows.length;i++)for(let k=0;k<3;k++)fine.push(rows[i-1].map((a,j)=>a+(rows[i][j]-a)*k/3));fine.push(rows.at(-1));
 const rings=fine.map(([z,w,up,low])=>Array.from({length:n},(_,i)=>{const a=(i+.5)*2*Math.PI/n,c=Math.cos(a);return v(w*Math.sin(a),(c>0?up:low)*c,z)}));
 const head=i=>!fine[i]||fine[i][0]>.262,skin=(i,j)=>{
  if(coat)return coat.skin(i,Math.abs(((j+1)*2*Math.PI/n+Math.PI)%(2*Math.PI)-Math.PI),j,head(i));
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
  if(coat)for(const [y,l] of [[-.03,.06],[-.045,.035]])s.bar(at(.455,y).toArray(),[q*(.03+l*.7),y-.03,.47+l*.3],.006,coat.ray);
  // The lateral line runs the length of the body.
  if(!coat)line(Array.from({length:12},(_,i)=>at(.25-i*.056,.012-.001*i,.001)),.005,0x7a6f68)
 }
 s.geo(sceneryBall,0,-.024,.452,.017,.014,.035,0xdad6c8);
 // Fins are fans of rays with the skin stretched between them.
 const fan=(roots,tips,web,ray)=>{if(coat){web=coat.fin;ray=coat.ray}for(let i=0;i<roots.length;i++){if(i){for(const flip of [0,1]){const a=[roots[i-1],roots[i],tips[i],tips[i-1]];s.quad(...(flip?a.reverse():a),web,.92+.1*(i%2))}}s.bar(roots[i].toArray(),tips[i].toArray(),.006,ray)}};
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
function twinFallsWater(bend,exits){
 const lip={x:-49.2,y:8.52},cliff={x:-45.6,top:8.6,mid:-7},upper=x=>-7.1-4*smooth((-x-58)/24)+3*smooth((-x-88)/26);
 const pond={x:48.6,z:-11,rx:9.6,rz:6.5};
 // One unbroken ridge. It stands tallest at the falls, rolls a little on its
 // way south and sinks into the hills at both ends.
 const rise=z=>(1-smooth((-z-66)/18))*(1-smooth((z-56)/34))*(1-.24*smooth((z-4)/30)+.1*(terrainNoise(z,7,13,9)-.5)*smooth((Math.abs(z+7)-9)/9));
 // The face wanders in and out, but never into the falls.
 const set=z=>3.4*terrainNoise(z,3,11,5)*smooth((Math.abs(z+7)-9)/9);
 const pondD=(x,z)=>Math.hypot((x-pond.x)/pond.rx,(z-pond.z)/pond.rz);
 const hidden=(points,width)=>({...routeLine(points,width,'none',false),hidden:true});
 const routes=[
  hidden([[43,bend(43)],[60,bend(60)],[78,bend(78)],[98,bend(98)],[120,bend(120)]],12.5),
  hidden([[-49,upper(-49)],[-70,upper(-70)],[-95,upper(-95)],[-124,upper(-124)]],11),
  hidden([[-46,-70],[-46,84]],7),hidden([[pond.x-3.6,pond.z],[pond.x+3.6,pond.z]],15)
 ];
 // Outside the map the banks lie flat, the pond has a level rim, and the bluff
 // stands straight up behind the falls.
 function shelf(x,z,y){
  if(x<-42){
   const k=rise(z),w=k*smooth((-x-set(z)-49.8)/2.4),u=smooth((Math.abs(z-upper(x))-5.5)/8);
   return y*(1-(k>.02?1:0)*(x>-56-set(z)?1:0))*(1-w)+w*(cliff.top-.6*(1-smooth((Math.abs(z-upper(x))-4.9)/2))*smooth((x+61)/5)+u*(.35+.5*y))
  }
  const river=smooth((Math.abs(z-bend(x))-6.6)/7),pool=smooth((pondD(x,z)-1.3)/.8),road=z<0?smooth((nearRoute(exits,x,z)-3)/8):1;
  return .012+(y-.012)*Math.min(river,pool,road)
 }
 const ticks=[],sparkle=0xd8efe6;
 let flow,fishing;
 function build(){
  flow=rippleSheet((g,w,h)=>{
   const r=sceneryRandom(5);
   for(let i=0;i<150;i++){
    const x=r()*w,y=r()*h,l=16+r()*46,t=.7+1.7*r();g.strokeStyle=i%4?`rgba(214,240,232,${.16+.34*r()})`:`rgba(18,64,78,${.2+.25*r()})`;g.lineWidth=t;g.lineCap='round';
    for(const o of [-w,0,w]){g.beginPath();g.moveTo(x+o,y);g.quadraticCurveTo(x+o+l/2,y+(r()-.5)*5,x+o+l,y);g.stroke()}
   }
  });
  river();bluff();falls();pondLife();fishingSpot()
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
    s.box(x,.2,z,2.04*k,.52,.5,i%2?0x9a927f:0x918976,0,yaw);s.box(x,.48,z,2.06*k,.07,.6,0xb0a893,0,yaw);
    if(i%3===1)s.rod(x,.72,z,.16,.44,0x3c4041);
    if(i%5===2)for(let j=0;j<4;j++)s.box(x,.1+j*.11,z-f*.3,.4,.03,.05,0x5a4a38,0,yaw);
    if(i%4===0)s.box(x,.27,z-f*.262,.5*k,.34,.02,0x6f7a5a,0,yaw);
    if(!(x>36&&x<42&&f<0))for(let j=0;j<6;j++){const a=x-1+j*.36+.2*s.roll(),h=.4+.6*s.roll(),b=bend(a)+f*(3.5+.3*Math.sin(a))*k;s.bar([a,0,b],[a+.12*s.roll(),h,b+.1*s.roll()],.04,j%2?0x7f8341:0x6d7438);if(j%3===2)s.rod(a+.06,h+.05,b+.05,.075,.24,0x7a4d31)}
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
  for(let z=-84;z<=90;z+=.95)cols.push(z);
  const bowl=z=>1-Math.min(1,Math.abs((z-cliff.mid)/7.6))**2,ledge=[0,.12,.2,.55,.65,1.05,1.12,1.6,1.7,2.05,2.15,2.5];
  const p=(i,j)=>{
   const z=cols[j],y=levels[i],jag=(terrainNoise(z*1.9,y*2.3,2,8)-.5)*(i===levels.length-1?.4:1.5);
   return new T.Vector3(cliff.x-set(z)-ledge[i]-1.7*Math.max(0,bowl(z))-jag,(y-(i>levels.length-3?.6*(1-smooth((Math.abs(z+7.1)-5)/1.4)):0))*rise(z)-.05,z+(terrainNoise(z,y*3,2,4)-.5)*.5)
  };
  const tones=[0x8f6f4c,0xa8875f,0xc4a273,0x9c7a51,0xb8946a,0xa58258];
  const open=j=>rise(cols[j-1])>.01||rise(cols[j])>.01;
  for(let i=1;i<levels.length;i++)for(let j=1;j<cols.length;j++)if(open(j)){
   const wet=mouths.some(m=>Math.abs(cols[j]-m)<2.1),flat=[3,5,7,9].includes(i);
   s.quad(p(i-1,j),p(i-1,j-1),p(i,j-1),p(i,j),flat?(wet?0x5f7348:0x9aa05a):wet?[0x5e5643,0x6b6149][j%2]:tones[Math.floor(i/2)%6],.9+.18*s.roll())
  }
  // The turf starts at the brink and settles onto the hills behind, painted with
  // the same ground, so no edge shows where the two meet.
  const across=[0,.5,1.4,2.6,4,5.6,7.4,9.4,11.6,14],turf=(i,j)=>{
   const e=p(levels.length-1,j);if(!i)return e;
   const x=e.x-across[i],z=cols[j]+(e.z-cols[j])*(1-i/9),k=smooth((across[i]-1)/11),y=horizon.surface(x,z),wet=smooth((7-Math.abs(z-upper(x)))/1.6);
   return new T.Vector3(x,T.MathUtils.lerp(Math.max(T.MathUtils.lerp(e.y+.25*smooth(across[i]/3)*(terrainNoise(x,z,5,3)),y,k),y+.04+.3*Math.sin(Math.PI*i/9)),Math.min(e.y,T.MathUtils.lerp(e.y,y,k)),wet)-(i===9?.3:0),z)
  },sod=cols.map((_,j)=>across.map((_,i)=>turf(i,j))),faces=[];
  for(let j=1;j<cols.length;j++)if(open(j))for(let i=1;i<across.length;i++){const [a,b,c,d]=[sod[j-1][i-1],sod[j][i-1],sod[j][i],sod[j-1][i]];faces.push([a,c,b],[a,d,c])}
  horizon.skin(faces).name='Falls turf';
  // Fallen blocks gather in heaps at the foot, with gaps of bare ground between.
  for(let i=0;i<150;i++){
   const z=-76+i*1.08+.8*s.roll(),k=s.roll(),heap=terrainNoise(z,2,6,12),r=(.35+1.5*k*k)*(.6+.7*heap);
   if(Math.abs(z-cliff.mid)<7||rise(z)<.25||heap<.36&&k<.75)continue;stone(s,cliff.x-set(z)+.3+(r>1?.5:2.6*s.roll()),r*.22,z,r*(1+.4*s.roll()),r*(.7+.4*s.roll()),r*(.9+.4*s.roll()),[0xa8875f,0x9c7a51,0xb8946a][i%3])
  }
  stone(s,-49,8.9,-7.15,2.6,2.2,2.5,0x9c7a51);stone(s,-48.2,6.7,-7.2,2.2,4.4,2.3,0x8f6f4c);stone(s,-47.4,3.4,-7,2.3,4.4,2.5,0x86684a);stone(s,-46.5,.9,-7.1,2.7,2.6,2.5,0x7b6247);
  for(const [x,z,r] of [[-45.2,-12.4,1.7],[-45.4,-1.6,1.9],[-43.6,-8.4,.9],[-44.2,-5.2,.8],[-44.4,-10.4,1],[-43.2,-3,.9]])stone(s,x,r*.2,z,r*1.2,r*.9,r,0x7b6a52);
  s.mesh().name='Falls bluff';
  for(let i=0;i<96;i++){const z=-74+i*1.65+1.2*s.roll(),k=s.roll(),x=cliff.x-set(z)-5-11*s.roll();if(Math.abs(z-upper(x))<6.5||rise(z)<.5)continue;plant(i%5===1?'pine':i%7===3?'oak':i%3?'bush':'scrub',x,z,i%5===1?4+3*k:i%7===3?4+1.6*k:.6+.8*k,1,horizon.surface(x,z)+.02)}
  for(let i=0;i<50;i++){const z=-66+i*2.6,l=[1.85,3.5,5.2,6.95][i%4];if(mouths.some(m=>Math.abs(z-m)<2.4)||rise(z)<.7)continue;plant('bush',cliff.x-set(z)-ledge[[3,5,7,9][i%4]]-1.7*Math.max(0,bowl(z))+.1,z,.45+.3*s.roll(),1,l*rise(z))}
 }
 function falls(){
  // The upper river slides to the brink in one bed.
  // It drops a little and speeds up before it goes over.
  const bed=sculpt(29),slide=x=>-.26*smooth((x+55.4)/6.2)**1.4,wide=x=>1+.17*smooth((x+58)/8);
  for(let x=lip.x+.1;x>-122;x-=x>-58?.8:1.6)for(const [a,b,c] of [[-4.6,-3.9,0xbb945b],[-3.9,-2.6,0x78ab96],[-2.6,2.6,0x438987],[2.6,3.9,0x78ab96],[3.9,4.6,0xbb945b]]){
   const v=(x,o)=>new T.Vector3(x,cliff.top+.16+slide(x),upper(x)+o*wide(x)+(Math.abs(o)>2?.18*Math.sin(x*1.3):0)),d=x>-58?.8:1.6;
   bed.quad(v(x-d,a),v(x-d,b),v(x,b),v(x,a),c)
  }
  // Plunge pool.
  const ring=(k,y)=>Array.from({length:40},(_,i)=>{const a=i*Math.PI/20,w=1+.05*Math.sin(a*5)+.04*Math.cos(a*9);return new T.Vector3(-45.6+4*k*w*Math.sin(a),y,cliff.mid+7*k*w*Math.cos(a))});
  const pool=(a,b,y,c)=>{const o=ring(a,y),n=ring(b,y);for(let i=0;i<40;i++){const j=(i+1)%40,x=(o[i].x+n[j].x)/2,z=(o[i].z+n[j].z)/2;if(x>-45&&Math.abs(z-bend(x))<4.3)continue;bed.quad(n[i],o[i],o[j],n[j],c,.98+.04*bed.roll())}};
  pool(1.08,.9,.022,0xbb945b);pool(.93,.8,.036,0x78ab96);pool(.8,.55,.036,0x438987);pool(.55,.001,.036,0x2f7683);
  bed.mesh().name='Upper river';
  const up=[];for(let x=-122;x<=-51;x+=x<-58?1.6:.8)up.push([-3.8,0,3.8].map((o,i)=>[x,cliff.top+.2+slide(x),upper(x)+o*wide(x),x/11,i*.45,1-smooth((x+55)/3.8)]));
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
   // One sheet runs from quiet water, over the brink and down to the pool. The
   // streaks fade in as the river quickens and stretch as it falls.
   const rows=[],path=[];
   for(let k=0;k<14;k++){const x=-58.4+k*(lip.x+58.4)/14;path.push([x,cliff.top+.215+slide(x)])}
   for(let k=0;k<=18;k++){const t=k/18;path.push([lip.x+(3.2+front)*t,(lip.y+.03)*(1-.12*t-.88*t*t)+.05])}
   let run=0;path.forEach(([x,y],k)=>{
    const f=clamp((k-13)/18,0,1),fast=.62+1.05*smooth((x+57)/9);
    if(k)run+=Math.hypot(x-path[k-1][0],y-path[k-1][1])/fast;
    const near=smooth((x+58)/8),w=T.MathUtils.lerp(2.75,2.1,smooth((x+57)/8))+.4*smooth(f*1.2),mid=T.MathUtils.lerp(upper(x)+(i?2.4:-2.4),z,near);
    rows.push(Array.from({length:13},(_,j)=>{
     const q=j/6-1,edge=1-Math.abs(q)**(3+9*smooth((x+52.5)/3)),start=front?smooth((f-.02)/.14):smooth((x+57.6)/6.4),foam=smooth((x+53)/4)*(1-smooth(f*5));
     return [x+front*f+.2*(1-q*q)*smooth(f*4)+.09*Math.sin(j*2.3+i)*smooth(f*4),y+front*.1*f,mid+q*w+.07*Math.sin(k*1.4+j)*f,.5+q*w*.24,-run/6,start*edge,1+.35*foam]
    }))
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
  const s=sculpt(37),{x,z,rx,rz}=pond,level=.21,seg=60;
  const edge=(a,k)=>{const w=1+.07*Math.sin(a*3+1)+.05*Math.cos(a*7)+.02*Math.sin(a*17);return [x+rx*k*w*Math.sin(a),z+rz*k*w*Math.cos(a)]};
  const ring=(k,y)=>Array.from({length:seg},(_,i)=>{const [a,b]=edge(i*2*Math.PI/seg,k);return new T.Vector3(a,y,b)});
  const band=(a,b,h0,h1,c)=>{const o=ring(a,h0),n=ring(b,h1);for(let i=0;i<seg;i++){const j=(i+1)%seg;s.quad(n[i],o[i],o[j],n[j],c,.95+.1*s.roll())}};
  // A grassy bank, a muddy lip, then a bed that drops away under clear water.
  band(1.3,1.19,.014,.2,0x858a45);band(1.19,1.09,.2,.3,0x7a7440);band(1.09,.98,.3,.17,0x6b5a3a);band(.98,.86,.17,.1,0x86794c);band(.86,.7,.1,.06,0x66805a);band(.7,.46,.06,.04,0x47705c);band(.46,.22,.04,.03,0x35615a);band(.22,.001,.03,.03,0x2d5654);
  for(let i=0;i<46;i++){const a=i*2.4,k=.95*Math.sqrt((i+.5)/46),[px,pz]=edge(a,k),r=.1+.22*s.roll();if(k>.35)stone(s,px,.06+.03*k,pz,r*1.2,r*.45,r,[0x8d8468,0x77705a,0x9a8a63][i%3])}
  // Pads keep clear of each other, so every frog has somewhere of its own.
  const pads=[];
  for(let i=0;i<150&&pads.length<40;i++){
   const [px,pz]=edge(i*2.4+.3*s.roll(),.2+.7*Math.sqrt(s.roll())),r=.2+.26*s.roll();
   if(pads.some(p=>Math.hypot(p.x-px,p.z-pz)<p.r+r+.12)||Math.hypot(px-x+3.4,pz-z-3)<2.2)continue;
   const g=new T.Group(),m=sculpt(i+90),turn=s.roll()*6,tone=[0x5c8a3a,0x6f9a44,0x4f7c39][i%3],n=14;g.position.set(px,level+.012,pz);
   const rim=k=>new T.Vector3(r*Math.sin(turn+k*.42),.014+.012*Math.sin(k*2.1+i),r*Math.cos(turn+k*.42));
   for(let k=0;k<n;k++){m.tri(new T.Vector3(0,0,0),rim(k),rim(k+1),k%2?tone:shadeHex(tone,.93));const a=rim(k),b=a.clone().multiplyScalar(.15);m.bar([b.x,.008,b.z],[a.x*.93,a.y+.004,a.z*.93],.009,shadeHex(tone,1.22))}
   if(i%6===1&&r<.4)for(let k=0;k<16;k++){const b=k*.79,t=k<8?.1:k<13?.055:.02,c=k<8?0xf2b9cb:k<13?0xf9dbe4:0xf0c43e;m.geo(leaf,t*Math.sin(b),.075+(k<8?0:.03),t*Math.cos(b),.055,k<13?.17:.07,.05,c,.8*Math.cos(b)*(k<8?1:.45),0,-.8*Math.sin(b)*(k<8?1:.45))}
   m.mesh(g);g.traverse(o=>o.castShadow=false);scene.add(g);
   pads.push({x:px,z:pz,r,g,dip:0,solid:!(i%6===1&&r<.4)})
  }
  for(let i=0;i<230;i++){
   const a=(i%8)*.79+.42*s.roll()+(i%3)*.12,[px,pz]=edge(a,.94+.2*s.roll()),h=.6+.9*s.roll();
   s.bar([px,.05,pz],[px+.2*(s.roll()-.5),h,pz+.2*(s.roll()-.5)],.035,[0x7f8a3f,0x66763a,0x8f9a4c][i%3]);if(i%5===0)s.rod(px,h+.06,pz,.085,.26,0x6f4630)
  }
  for(let i=0;i<26;i++){const a=i*2.1,r=.3+.65*s.roll(),[px,pz]=edge(a,1.12);stone(s,px,.18,pz,r*1.2,r*.8,r,i%3?0x8d8468:0x77705a)}
  // A drowned log, green on top.
  s.bar([x-5.4,.1,z+1.9],[x-1.7,.4,z+3.6],.4,0x66503a);s.bar([x-3.2,.3,z+3],[x-2.9,.95,z+2.5],.11,0x6f5840);for(let i=0;i<7;i++)s.geo(sceneryBall,x-5+i*.52,.31+i*.042,z+2.06+i*.24,.2,.07,.16,0x6c8a3e);
  s.mesh().name='Pond';
  const sheet=k0=>{const rows=[];for(let i=0;i<=9;i++)rows.push(Array.from({length:seg+1},(_,j)=>{const [a,b]=edge(j*2*Math.PI/seg,i/9*1.03);return [a,level+k0,b,a/9,b/9]}));return rows};
  waterSheet(sheet(0),new T.MeshStandardMaterial({color:tint(0x2f7f7c),transparent:true,opacity:.4,depthWrite:false,roughness:.25,side:T.DoubleSide}),'Pond water');
  const still=flow.clone();still.needsUpdate=true;waterSheet(sheet(.004),skin(still,{opacity:.3}),'Pond glint');ticks.push(()=>still.offset.set(.03*Math.sin(clock*.4),.03*Math.cos(clock*.33)));
  // Nobody wades in from the playable side.
  for(let i=0;i<seg;i++){const [px,pz]=edge(i*2*Math.PI/seg,1.06);if(px<45&&px<x)blocks.push({x:(px+46)/2,z:pz,w:46-px,d:.9,h:.32})}
  // Koi cruise under the surface, bank into their turns and leap now and then.
  for(let i=0;i<9;i++)ticks.push(pondKoi(i,{...pond,level},ripple));
  // Each frog claims its next pad before it jumps, so two never share one.
  const landing=pads.filter(p=>p.solid&&p.r>.25);
  for(let i=0;i<Math.min(6,landing.length-2);i++)ticks.push(pondFrog(i,landing,level,ripple));
  ticks.push(dt=>{for(const [i,p] of pads.entries()){p.dip=Math.max(0,p.dip-dt*1.1);p.g.position.y=level+.012+.006*Math.sin(clock*1.2+i)-.045*p.dip*Math.cos((1-p.dip)*11);p.g.rotation.z=.05*p.dip*Math.sin(p.dip*14)}})
 }
 // The best seat on the river. A lawn chair, a rod already cast and a cooler.
 function fishingSpot(){
  const x=39.5,z=.1,shore=bend(x)-5.15,g=site(x-.55,z-.35),s=sculpt(8),pale=0xe4e2d6;
  g.rotation.y=.25;
  for(const q of [-1,1]){s.bar([q*.3,0,-.3],[q*.3,.44,.28],.035,pale);s.bar([q*.3,0,.3],[q*.3,.44,-.26],.035,pale);s.bar([q*.3,.42,-.24],[q*.3,1.02,-.5],.035,pale);s.bar([q*.34,.66,-.34],[q*.34,.66,.24],.045,0xb98a5b);s.bar([q*.34,.44,.24],[q*.34,.66,.24],.03,pale)}
  for(let i=0;i<6;i++){s.box(0,.43,-.22+i*.095,.6,.018,.075,i%2?0xf2ead2:0x2f8f7a);s.box(0,.5+i*.095,-.275-i*.041,.6,.075,.018,i%2?0x2f8f7a:0xf2ead2,-.42)}
  s.mesh(g);
  const c=site(x-1.6,z-.2),b=sculpt(9),shell=0xc8412f,liner=0xf3ead6,trim=0x9d2f21,steel=0xb9bdb8;
  // The cooler stands open for the catch: thick walls, a pale liner, ice and two bottles, the lid tipped back on its hinges.
  b.box(0,.05,0,.84,.06,.46,shell);for(const q of [-1,1]){b.box(0,.23,q*.225,.88,.38,.05,shell);b.box(q*.415,.23,0,.05,.38,.5,shell);b.box(0,.24,q*.19,.78,.37,.025,liner);b.box(q*.38,.24,0,.025,.37,.4,liner);b.box(0,.43,q*.215,.9,.03,.07,liner);b.box(q*.41,.43,0,.07,.03,.5,liner);
   b.box(0,.12,q*.253,.86,.025,.01,trim);for(const a of [-1,1])b.box(a*.37,.02,q*.17,.09,.04,.09,0x2a2c2c);
   b.box(q*.447,.33,0,.02,.07,.2,steel);b.bar([q*.47,.33,-.08],[q*.47,.33,.08],.025,0x2a2c2c);b.box(q*.25,.44,-.25,.1,.05,.03,steel)}
  b.box(0,.24,.256,.34,.13,.008,liner);b.box(0,.24,.262,.26,.05,.006,0x2f6f80);b.box(0,.39,.262,.09,.07,.02,steel);b.bar([.36,.08,.25],[.36,.08,.29],.05,liner);
  b.box(0,.25,0,.74,.05,.36,0xbfdde0);for(let i=0;i<34;i++)b.box((b.roll()-.5)*.68,.28+.05*b.roll(),(b.roll()-.5)*.3,.07,.06,.07,[0xe6f4f4,0xcfe8ea,0xf6fbfa][i%3],b.roll()*3,b.roll()*3,b.roll());
  for(const [x,z,k] of [[.3,-.1,.3],[.31,.07,-.25]]){b.bar([x,.27,z],[x+.05*k,.43,z],.07,0x6a4320);b.bar([x+.05*k,.43,z],[x+.08*k,.5,z],.032,0x6a4320);b.bar([x+.08*k,.5,z],[x+.085*k,.52,z],.04,0xe0b13a)}
  {const a=-.32,at=(y,z)=>[.46+y*Math.cos(a)-z*Math.sin(a),-.27+y*Math.sin(a)+z*Math.cos(a)],slab=(x,y,z,w,h,d,t)=>{const [v,k]=at(y,z);b.box(x,v,k,w,h,d,t,a)};
   slab(0,.25,-.03,.9,.5,.05,liner);slab(0,.25,.002,.76,.38,.02,0xfffaf0);slab(0,.25,-.06,.8,.4,.015,0xe3d9c2);slab(0,.47,-.03,.2,.04,.07,trim)}
  // A tackle box beside it.
  b.box(.72,.09,.06,.3,.16,.2,0x4f7f4a);b.box(.72,.185,.06,.32,.035,.22,0x3e6a3b);b.bar([.63,.235,.06],[.81,.235,.06],.022,0x26292a);for(const q of [-.09,.09])b.bar([.72+q,.2,.06],[.72+q,.235,.06],.02,0x26292a);b.box(.72,.16,.168,.05,.05,.012,steel);b.mesh(c);
  for(const q of [-.13,.13]){const f=sculpt(3);f.bar([q,0,0],[q*.1,.5,0],.035,0x6b4f36);f.bar([q*.1,.5,0],[q*.9,.62,0],.03,0x6b4f36);f.mesh(site(x+.28,shore-.42))}
  // The rod is a chain, so it can bow under load.
  const rod=new T.Group(),links=[];scene.add(rod);rod.name='Fishing rod';
  const grip=sculpt(2);grip.bar([0,0,-.34],[0,0,.12],.05,0x9a6b42);grip.bar([0,0,-.36],[0,0,-.33],.06,0x26292a);grip.rod(0,-.09,.06,.15,.07,0x9aa1a2,0,0,Math.PI/2);grip.mesh(rod);
  const crank=new T.Group();crank.position.set(.06,-.09,.06);rod.add(crank);prop(.03,0,0,.03,.03,.14,0x33383a,box,crank);prop(.06,.06,0,.06,.035,.035,0xf3ead6,box,crank);
  let last=rod,reeled=false;for(let i=0;i<7;i++){const l=new T.Group();l.position.z=i?.3:.12;last.add(l);const m=sculpt(i+1);m.bar([0,0,0],[0,0,.31],.03-.0033*i,i%2?0x27596b:0x2f6f80);if(!i)m.bar([0,0,.02],[0,0,.24],.046,0x9a6b42);if(i)m.rod(0,.022,0,.03,.02,0xd8d8d0,Math.PI/2);m.mesh(l);links.push(l);last=l}
  const tip=new T.Object3D();tip.position.z=.3;last.add(tip);
  const line=prop(0,0,0,.013,.013,1,0xf4f6f2);line.castShadow=false;
  const bob=new T.Group();scene.add(bob);prop(0,0,.05,.13,.13,.1,0xd8392b,sceneryBall,bob);prop(0,0,0,.12,.12,.08,0xf5f1e4,sceneryBall,bob);
  const fish=salmonModel();fish.scale.setScalar(.88);scene.add(fish);fish.visible=false;
  // What was landed stays on the ice, its tail over the rim.
  const kept=salmonModel();kept.scale.setScalar(.8);kept.position.set(-.06,.4,0);kept.rotation.set(-.1,Math.PI/2+.12,1.35,'YXZ');kept.visible=false;c.add(kept);
  const rings=[ripple(),ripple(),ripple()],spray=Array.from({length:14},()=>{const m=prop(0,0,-1,.07,.07,.07,0xdff4ee,sceneryBall);m.visible=false;m.castShadow=false;return m});
  const spark=glint(x+.3,1.5,z+.3,8),rest={p:V(x+.28,shore-.95,.42),yaw:-.75,tilt:-.5},cast=V(x-1.75,shore+2.2,.06);
  // Pick up, wait, strike, three pumps of the rod, lift the fish clear, unhook it,
  // hold it up, toss it in the cooler and put the rod back.
  const beat={strike:1.7,fight:1.95,lift:6.45,grab:7.2,free:8.2,toss:9.3,rest:9.8,end:10.6},pump=1.5;
  const ease=(a,b,t)=>smooth((t-a)/(b-a));
  // How hard the rod is hauled and whether the reel is turning.
  const work=t=>{
   if(t<beat.fight||t>=beat.lift)return {pull:0,wind:0,on:0};
   const c=(t-beat.fight)/pump,k=c%1;return {pull:smooth(k/.42)*(1-smooth((k-.5)/.42)),wind:ease(.46,.56,k)*(1-ease(.9,1,k)),on:ease(0,.2,c),gain:(Math.floor(c)+.35*smooth(k/.42)+.65*smooth((k-.46)/.5))/3}
  };
  const turned=(u,side,out,up)=>u.p.clone().add(new T.Vector3(side,up,out).applyQuaternion(u.root.quaternion));
  const job={x,z,r:1.7,dock:V(x+.32,z-.12),yaw:-.35,time:0,found:false,again:0,worker:null,
   pose(u,remember){
    const t=job.time,k=ease(.05,.6,t)*(1-ease(beat.end-.5,beat.end,t)),{pull,wind,on}=work(t),fwd=X.clone().applyQuaternion(u.root.quaternion),lift=ease(beat.lift,beat.lift+.5,t)*(1-ease(beat.grab,beat.free,t));
    u.model.position.y=0;u.carbine.visible=k<.08;
    const stoop=.3*ease(0,.4,t)*(1-ease(.5,1,t))+.3*ease(beat.rest,beat.rest+.3,t)*(1-ease(beat.end-.35,beat.end,t));
    swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(fwd,(stoop+.09*on-.22*pull-.1*lift)*k));
    if(t>beat.toss-.25&&t<beat.rest)swivel(u.spine,new T.Quaternion().setFromAxisAngle(Y,-.5*Math.sin(Math.PI*clamp((t-beat.toss+.25)/(beat.rest-beat.toss+.25),0,1))));
    // Both hands grip through each haul. The left drops to the crank to reel,
    // then lets go of the rod to take the fish.
    const crankAt=crank.localToWorld(V(.09,0,.06)),fore=rod.localToWorld(new T.Vector3(.01,-.05,.13)),fishAt=fish.localToWorld(new T.Vector3(0,-.05,.04)),take=ease(beat.lift+.35,beat.grab,t)*(1-ease(beat.toss+.12,beat.toss+.4,t));
    reachLeft(u,remember,rod.localToWorld(new T.Vector3(.02,-.03,-.11)),k,V(-.8,0,-1),'R');
    reachLeft(u,remember,fore.lerp(crankAt,wind).lerp(fishAt,take),k*ease(.6,1,t),V(.8,0,-1),'L')
   }};
  const splash=(p,from)=>spray.forEach((m,i)=>{const t=(job.time-from-.02*(i%3))/.62;if(from<0||t<0||t>1){if(from===beat.lift)m.visible=false;return}m.visible=true;const a=i*2.4;m.position.set(p.x+.65*t*Math.sin(a),.08+(1+.3*(i%4))*t*(1-t)*2.4,p.z+.65*t*Math.cos(a));m.scale.setScalar(.055*(1-t)+.015)});
  taskSite({x,z,r:job.r,act:'try the fishing rod',dock:job.dock,open:()=>!job.found&&!job.worker&&inTeamSight(team(),groundV(x,z))});
  fishing={job,glint:spark,found:()=>job.found,tick(dt){
   const squad=team(),free=v=>alive(v)&&!v.tank&&!v.toss&&!v.climb&&!v.reload&&!v.fleeing&&!v.openCase&&!v.aid&&D(v.p,job)<job.r;
   const danger=units.some(v=>v.enemy&&alive(v)&&!v.actor&&D(v.p,job)<6);
   const drop=()=>{const u=job.worker;u.carbine.visible=true;u.stationJob=job.worker=null};
   if(job.worker&&(!free(job.worker)||danger||busyElsewhere(job.worker)&&job.time<beat.rest)){if(busyElsewhere(job.worker))job.worker.skipJob=job;drop();job.time=0;fish.visible=false;for(const m of spray)m.visible=false}
   for(const v of squad)if(v.skipJob===job&&(!busyElsewhere(v)||D(v.p,job)>job.r))v.skipJob=null;
   if(!job.worker&&!danger&&clock>job.again){
    const u=squad.find(v=>free(v)&&!v.stationJob&&!v.focus&&!v.forced&&v.skipJob!==job&&staysIn(v,job,job.r)&&(!job.found||v.hp<v.max));
    if(u){takeControl(u);u.slot=u.focus=null;u.watch=false;u.path=[];u.stationJob=job;job.worker=u;job.time=0}
   }
   const u=job.worker;spark.visible=!u&&!job.found;
   if(u&&D(u.p,job.dock)<=.05){
    const before=job.time,t=job.time+=dt,past=a=>before<a&&t>=a;
    if(past(.9))speak(u,job.found?'One more cast.':'Hold on. I have a bite!',2.4);
    for(let i=0;i<3;i++)if(past(beat.fight+(i+.46)*pump))report('reel',u.p);
    if(past(beat.lift)){report('splash',u.p);reeled=true}
    if(past(beat.free+.1)){u.hp=Math.min(u.max,u.hp+30);sound(780,.05,.3);say(job.found?'Another salmon • +30 HP':'Easter egg found: gone fishing • Salmon for lunch, +30 HP');if(!job.found){job.found=true;spark.visible=false;speak(u,'Look at the size of that!',2)}refresh()}
    if(past(beat.rest-.03))kept.visible=true;
    if(t>=beat.end){drop();job.time=0;job.again=clock+20;fish.visible=false}
   }
   const t=job.time,held=u&&t>0?ease(.2,.9,t)*(1-ease(beat.rest,beat.end-.15,t)):0,{pull,wind,on,gain=0}=work(t);
   // The butt sits at the belt. Each haul lifts the tip and loads the whole rod,
   // and the reel only turns as the tip comes back down.
   const lift=ease(beat.lift,beat.lift+.55,t),strike=ease(beat.strike,beat.strike+.18,t)*(1-ease(beat.fight,beat.fight+.4,t)),heavy=t<beat.lift?0:1-ease(beat.lift+.2,beat.grab,t);
   const tug=on*(Math.sin(clock*13)*.35+Math.sin(clock*7.3)*.3),low=t>beat.free?ease(beat.free,beat.free+.5,t):0;
   const tilt=.42+.3*strike+.62*pull+.62*lift*(1-.35*low);
   rod.rotation.set(T.MathUtils.lerp(rest.tilt,-tilt,held),rest.yaw+.42*held,0,'YXZ');
   rod.position.copy(rest.p);
   if(held){const belt=turned(u,-.05,.2,1.03).add(new T.Vector3(0,0,.3).applyEuler(rod.rotation));rod.position.lerp(belt,held)}
   const bow=on*(.09+.15*pull+.03*tug)+.13*strike+.16*heavy*lift*(t<beat.free?1:0)+(t>=beat.grab&&t<beat.free?.03:0);
   for(const [i,l] of links.entries())l.rotation.x=.012+bow*(.55+.13*i);
   crank.rotation.x=(t>=beat.fight&&t<beat.lift?(gain*3-.35*Math.floor(gain*3))*9.5:0);
   rod.updateMatrixWorld(true);
   const end=tip.getWorldPosition(new T.Vector3()),nibble=.02*Math.sin(clock*2.1)+(Math.sin(clock*.9)>.93?-.05:0)-(u&&t>1.1&&t<beat.strike?.1*Math.abs(Math.sin(t*9)):0);
   let hook=cast.clone();hook.y+=nibble;const near=V(cast.x+1.05,cast.z-1.05,.03);
   if(t>=beat.strike&&t<beat.lift){hook.lerp(near,gain);hook.y=.02;hook.x+=.55*Math.sin(t*2.7)*(1-gain)*on;hook.z+=.2*Math.sin(t*4.3)*(1-gain)*on}
   if(t>=beat.lift){
    // Clear of the water it swings in on the line, and the free hand meets it.
    const chest=u?turned(u,-.2,.62,1.52):near,k=ease(beat.lift,beat.grab,t),away=ease(beat.free,beat.free+.25,t);
    const mouth=near.clone().lerp(chest,k);mouth.y+=.5*Math.sin(Math.PI*k);
    const thrash=1-ease(beat.grab,beat.free,t),show=ease(beat.free+.05,beat.free+.45,t);
    const hang=new T.Quaternion().setFromEuler(new T.Euler(-1.42+.2*Math.sin(clock*17)*thrash,job.yaw+1.3+.35*Math.sin(clock*21)*thrash,0,'YXZ')),flat=new T.Quaternion().setFromEuler(new T.Euler(-.12,job.yaw+1.45,.15,'YXZ'));
    fish.quaternion.copy(hang).slerp(flat,show);
    fish.position.copy(mouth).sub(new T.Vector3(0,0,.42).applyQuaternion(fish.quaternion));
    if(u&&show)fish.position.lerp(turned(u,.06,.4,1.3),show);
    const go=ease(beat.toss,beat.rest,t);if(go){fish.position.lerp(V(x-1.6,z-.2,.34),go);fish.position.y+=.7*Math.sin(Math.PI*go);fish.rotateX(go*5)}
    fish.visible=t<beat.rest-.03;fish.userData.flex(clock,.25+.75*thrash);
    hook=mouth.clone();if(away){const dangle=end.clone();dangle.y-=.55;hook.lerp(dangle,away)}
   }else if(!u||t<beat.lift)fish.visible=false;
   // Once a fish is landed the line stays reeled in, and the rod just rests in
   // its forks until somebody casts again.
   if(reeled&&(t>beat.rest||t<beat.strike)){
    const idle=end.clone().add(new T.Vector3(.03*Math.sin(clock*1.3),-.55,.03*Math.cos(clock*1.1))),k=u&&t<beat.strike?ease(.75,1.35,t):0;
    hook=idle.lerp(cast,k);hook.y+=1.1*Math.sin(Math.PI*k);if(k>=1){reeled=false;report('splash',cast)}
   }
   const fight=on;
   bob.position.copy(hook);bob.visible=t<beat.lift||t>beat.rest||reeled&&!u;bob.rotation.z=.2*Math.sin(clock*1.6);
   const v=hook.clone().sub(end),len=v.length();line.position.copy(end).addScaledVector(v,.5);line.scale.y=len;line.quaternion.setFromUnitVectors(Y,v.normalize());
   splash(V(cast.x+1.05,cast.z-1.05),u?beat.lift:-1);
   rings.forEach((m,i)=>{const speed=fight?1.7:.4,w=(clock*speed+i/3)%1;m.position.set(hook.x,.058,t>=beat.lift&&t<beat.rest?cast.z-1.05:hook.z);m.scale.setScalar(.2+(fight?1.4:.8)*w);m.material.opacity=(fight?.8:.4)*(1-w)*(reeled&&(t>beat.grab||t<beat.strike)?0:1)})
  }}
 }
 return {routes,shelf,build,pond,wet:(x,z)=>Math.abs(z-bend(x))<5.4||pondD(x,z)<1.2,get fishing(){return fishing},
  tick(dt){for(const f of ticks)f(dt);fishing.tick(dt)}}
}
