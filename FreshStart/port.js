'use strict';
// Set pieces for Last Tide: storage tanks that burst, the curbed apron, coastal
// grass, the mobile guns, and the ships' wakes and crews.

// ------------------------------------------------------------ Storage tanks
const vats=[];
// Shrugs off small arms for a while, then leaks, burns and finally bursts.
function vat(x,z,r,h,color,options={}){
 const root=site(x,z),s=sculpt(x*3+z*7+r);
 storageTank(s,0,0,r,h,color,options);options.extra?.(s);s.mesh(root);
 if(options.name)signBoard(root,options.name,0,0,h*.42,2).geometry=new T.CylinderGeometry(r+.05,r+.05,.8,18,1,true,-.35,.7);
 const b=destructible({x,z,w:r*1.86,d:r*1.86,h},'vat',[root]);
 blocks.push(b);Object.assign(b,{vat:true,r,color,band:options.band,water:options.water,leaks:[],next:0,label:options.water?'Brine tank':'Storage tank'});
 vats.push(b);return b
}
// Rifle fire counts only when it was ordered, so a stray burst cannot light the farm.
function strikeVat(b,p,s){
 if(s.forced?.b!==b)return;
 b.integrity-=bulletDamage(s.u)*.55*(s.pelletOrigin?.5:1);vatHurt(b,p);
 if(b.integrity<=0)setBroken(b,true)
}
// Stop a shell where it meets the plates between two points, and leave a mark there.
function vatSkin(a,p){
 for(const b of vats){
  if(b.destroyed)continue;
  const n=Math.max(1,Math.ceil(a.distanceTo(p)/.12)),q=new T.Vector3();
  for(let i=0;i<=n;i++){
   q.lerpVectors(a,p,i/n);const d=D(q,b);if(d>b.r+.08||q.y>b.h+heightAt(b.x,b.z)+.1)continue;
   // A steep shell can come in through the roof. Otherwise push it back out to the wall.
   const wall=D(a,b)>=b.r?b.r+.1:null;p.copy(q);
   if(wall&&d<wall){const from=d>.3?q:a,k=wall/Math.max(.01,D(from,b));p.x=b.x+(from.x-b.x)*k;p.z=b.z+(from.z-b.z)*k}
   p.y=Math.max(p.y,heightAt(p.x,p.z)+.5);
   const out=V(p.x-b.x,p.z-b.z).normalize();
   sparks(p,16,0xffc76b);report('metal',p,'',3);
   if(!kids)for(let k=0;k<7;k++)billow(p,out.clone().multiplyScalar(3+k).add(V((Math.random()-.5)*3,(Math.random()-.5)*3,1+Math.random()*2)),k%3?'flame':'soot',1.5+.2*k,k%3?.4:1.8,.92,null,k*.012);
   b.leaks.length<2&&b.leaks.push({a:Math.atan2(out.x,out.z),y:Math.min(p.y,b.h*.8)});
   return true
  }
 }
 return false
}
function vatHurt(b,p){
 const limit=[.75,.5,.25].filter(k=>b.integrity<b.durability*k).length;
 while(b.leaks.length<limit*2){
  const a=p&&!b.leaks.length?Math.atan2(p.x-b.x,p.z-b.z):Math.random()*6.28;b.leaks.push({a,y:b.h*(.2+.5*Math.random())})
 }
 if(limit&&b.warned!==limit&&!b.water){b.warned=limit;if(limit===2)say('That tank is going to blow. Get everyone well back!')}
}
function vatTick(){
 if(kids)return;
 for(const b of vats){
  if(b.fuse&&clock>=b.fuse&&!b.destroyed){b.fuse=0;b.integrity-=b.durability*.42;vatHurt(b);if(b.integrity<=0)setBroken(b,true)}
  if(b.pyre){
   const t=clock-b.pyre;if(t>70||clock<b.next)continue;
   b.next=clock+(t<12?.055:.13);
   const a=Math.random()*6.28,r=b.r*.8*Math.sqrt(Math.random()),q=V(b.x+r*Math.sin(a),b.z+r*Math.cos(a),.4);
   if(t<55)billow(q.clone().setY(t<20?1.6:1.1),V(.3,-.1,3.4),'flame',(t<20?3.4:2.2)+Math.random(),.9,.92);
   if(Math.random()<.5)billow(q.clone().setY(2.4),V(1.5,.3,4.6),'soot',t<30?6:3.6,4.2,t<30?.86:.5);
   continue
  }
  if(b.destroyed||!b.leaks.length||clock<b.next)continue;
  b.next=clock+.09;
  for(const l of b.leaks){
   const out=V(Math.sin(l.a),Math.cos(l.a)),q=V(b.x+out.x*b.r,b.z+out.z*b.r,l.y);
   if(b.water){billow(q,out.multiplyScalar(2.6).setY(-1),'dust',.7,.5,.5);continue}
   billow(q,out.clone().multiplyScalar(1.5).setY(2.2),'flame',1+.5*Math.random(),.42,.92);
   if(Math.random()<.4)billow(q,out.clone().multiplyScalar(.8).setY(3.4),'soot',1.9,2,.7)
  }
 }
}
function burstVat(b){
 const p=groundV(b.x,b.z),reach=b.r+7.5;
 b.pyre=b.water?0:clock;b.leaks=[];
 report(b.water?'surge':'inferno',p);
 if(b.water){for(let i=0;i<26;i++){const a=i*2.4;billow(p.clone().setY(1+i%4),V(Math.sin(a)*7,Math.cos(a)*7,1.5),'dust',3.4,1.3,.7,null,i*.01)}}
 else{
  for(const u of units){
   if(!alive(u))continue;
   const d=D(u.p,p);if(d>=reach)continue;
   const k=clamp((reach-d)/(reach-b.r-1),0,1);damage(u,Math.ceil((u.tank?230:190)*k),p,true)
  }
  blastBodies(p,{enemy:null});blastAwebos(p,reach);reactToBlast(p,reach+5);hearNoise(p,40);
  for(const o of scenery)if(o!==b&&!o.destroyed&&!o.vat&&distanceFromProp(p,o)<b.r+4){o.integrity-=170;if(o.integrity<=0)setBroken(o,true)}
  // Heat works on the neighbours. A weakened one follows a moment later.
  for(const o of vats)if(o!==b&&!o.destroyed&&!o.water&&D(o,p)-o.r-b.r<4.5)o.fuse=clock+.7+.5*Math.random();
  if(!kids){
   illuminate(p.clone().setY(6),0xffb347,15,40,.45);
   const k=b.r/3.3;
   for(let i=0;i<46;i++){
    const a=i*2.4,o=(.25+.75*Math.random())*b.r,q=V(b.x+Math.sin(a)*o,b.z+Math.cos(a)*o,.6+Math.random()*b.h);
    billow(q,V(Math.sin(a)*(3+5*Math.random()),Math.cos(a)*(3+5*Math.random()),4+11*Math.random()),'flame',(4.4+3.4*Math.random())*k,.8+.75*Math.random(),.96,null,i*.012);
    if(i%2)billow(q,V(Math.sin(a)*5,Math.cos(a)*5,7+7*Math.random()),'soot',(6+4*Math.random())*k,3.4+1.6*Math.random(),.93,null,.25+i*.012)
   }
   // The rolling cap of the fireball, then a skirt of dust along the ground.
   for(let i=0;i<16;i++){const a=i*.393;billow(p.clone().setY(b.h+5),V(Math.sin(a)*4.6,Math.cos(a)*4.6,8),'flame',6.4*k,1.35,.95,null,.3);billow(p.clone().setY(b.h+7),V(Math.sin(a)*3.4,Math.cos(a)*3.4,8.6),'soot',8.4*k,4.8,.94,null,.75);billow(p.clone().setY(.5),V(Math.sin(a)*17,Math.cos(a)*17,.6),'dust',5.4,1.2,.6)}
   shockRing(p,reach*1.5)
  }
 }
 // The roof goes up whole. Wall plates peel off and tumble.
 const roof=sculpt(b.r*7),r=b.r,dark=shadeHex(b.color,.5);
 roof.turned(0,0,[[-.12,r*.96],[.03,r],[.1,r],[.16*r*.55,r*.6],[.16*r,.001]],dark,20);roof.turned(0,0,[[-.12,r*.96],[-.05,.001]],0x4a3429,20);for(let i=0;i<10;i++){const a=i*.628;roof.bar([0,-.12,0],[r*.94*Math.sin(a),-.16,r*.94*Math.cos(a)],.12,0x6b4a35)}
 const g=new T.Group();roof.mesh(g);g.position.copy(p).y+=b.h;
 const a=Math.random()*6.28;
 scene.add(g);fogObject(g);flyRoof(g,r,a,b.water?5:15.5,b);
 for(let i=0;i<9;i++){
  const q=i*.7+Math.random()*.4,w=.9+Math.random()*1.4,d=1+Math.random()*1.5,plate=sculpt(i+9),m=new T.Group();
  for(let j=0;j<4;j++)plate.box((j-1.5)*w/4,.05*Math.cos(j*1.3),0,w/4+.02,.05,d,j%2?dark:shadeHex(b.color,.36),0,0,.2*(j-1.5));plate.mesh(m);
  m.position.set(b.x+Math.sin(q)*r,b.h*(.3+.6*Math.random()),b.z+Math.cos(q)*r);m.rotation.y=q;
  throwPart(m,b,[-1,1].flatMap(u=>[-1,1].map(v=>new T.Vector3(u*w/2,0,v*d/2))),V(Math.sin(q)*(5+6*Math.random()),Math.cos(q)*(5+6*Math.random()),5+8*Math.random()),8);fogObject(m)
 }
}
// The roof turns over in the air, comes down on one edge, slaps flat, rocks once and lies still.
function flyRoof(m,r,a,lift,from){
 const g=9.8,start=m.position.clone(),land=lift>9?.5:.3;
 // Look for open ground first, so it does not come down through another tank or a building.
 let dir,pace,best=1e9;
 for(let i=0;i<48&&best>0;i++){
  const q=a+i*2.4,v=(4.4+i%4*1.1)*(lift>9?1:1.6),n=(lift+Math.sqrt(lift*lift+2*g*start.y))/g*v+.25*v,x=start.x+Math.sin(q)*n,z=start.z+Math.cos(q)*n;
  let bad=harbor&&z<-88?4:0;for(const o of blocks)if(o!==from&&!o.destroyed&&o.h>1){const k=r-Math.hypot(Math.max(0,Math.abs(o.x-x)-o.w/2),Math.max(0,Math.abs(o.z-z)-o.d/2));if(k>0)bad+=k}
  if(bad<best){best=bad;dir=V(Math.sin(q),Math.cos(q));pace=v}
 }
 const axis=new T.Vector3(dir.z,0,-dir.x),turn=new T.Quaternion(),spun=new T.Quaternion();
 let air=1;for(let i=0;i<6;i++){const x=start.x+dir.x*pace*air,z=start.z+dir.z*pace*air,drop=start.y-heightAt(x,z)-r*Math.sin(land)-.1;air=(lift+Math.sqrt(lift*lift+2*g*Math.max(0,drop)))/g}
 const turns=lift>9?Math.PI*2:0,yaw=1.1;let struck=0,time=0;
 const seat=(tilt,x,z)=>{turn.setFromAxisAngle(axis,tilt);m.quaternion.copy(turn).multiply(spun.setFromAxisAngle(Y,yaw*Math.min(1,time/air)));m.position.x=x;m.position.z=z};
 const slap=(k)=>{const p=m.position.clone();report('metal',p,'',2.4*k);if(k===1)report('impact',p,'',3);for(let i=0;i<14*k;i++){const a=i*6.283/14;billow(V(p.x+r*Math.sin(a),p.z+r*Math.cos(a),heightAt(p.x,p.z)+.2),V(Math.sin(a)*4,Math.cos(a)*4,.5),'dust',2*k+.6,.9,.6)}};
 effects.push({m,ttl:air+1.6,step(e,dt,done){
  time=done?air+1.6:Math.min(air+1.6,time+dt);
  if(time<air){const t=time;seat((turns+land)*t/air,start.x+dir.x*pace*t,start.z+dir.z*pace*t);m.position.y=start.y+lift*t-g*t*t/2;return}
  const t=time-air,slide=.25*pace*(1-Math.exp(-t*3.2)),x=start.x+dir.x*(pace*air+slide),z=start.z+dir.z*(pace*air+slide),fall=.34;
  // Down onto the far edge, a small rebound off the near one, then flat.
  const tilt=t<fall?land*(1-(t/fall)**2):t<fall+.42?-.09*Math.sin((t-fall)/.42*Math.PI):t<fall+.7?.03*Math.sin((t-fall-.42)/.28*Math.PI):0;
  seat(tilt,x,z);m.position.y=heightAt(x,z)+.17+r*Math.abs(Math.sin(tilt));
  if(!struck){struck=1;slap(.5)}else if(struck===1&&t>=fall){struck=2;slap(1);for(const o of scenery)if(!o.destroyed&&o.h<1.6&&!o.vat&&Math.hypot(o.x-x,o.z-z)<r)setBroken(o,true)}else if(struck===2&&t>=fall+.42){struck=3;slap(.3)}
 }})
}
function shockRing(p,size,color=0xffe7bd){
 const m=new T.Mesh(new T.RingGeometry(.86,1,60),new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.7}));
 m.rotation.x=-Math.PI/2;m.position.copy(p).y+=.3;scene.add(m);
 effects.push({m,ttl:.7,step(e,dt,done){if(done)return scene.remove(m);const k=1-Math.max(0,e.ttl)/.7;m.scale.setScalar(1+size*(1-(1-k)**2));m.material.opacity=.7*(1-k)}})
}
// Torn shell courses around a burnt floor.
function vatRemains(b){
 const g=new T.Group(),s=sculpt(b.x+b.z),n=26,r=b.r,soot=c=>shadeHex(c,.22+.2*s.roll());
 g.position.copy(groundV(b.x,b.z));scene.add(g);
 s.turned(0,0,[[0,r+.22],[.16,r+.22,0x5d564c],[.16,.001,0x201a17]],0x4d473f,n);
 const top=Array.from({length:n+1},(_,i)=>.35+1.9*s.roll()*(.55+.45*Math.sin(i*.9+b.x)));top[n]=top[0];
 for(let i=0;i<n;i++){
  const p=(k,y,o)=>{const a=k*2*Math.PI/n;return new T.Vector3((r+o)*Math.sin(a),y,(r+o)*Math.cos(a))},c=i%5===2?0x6e3a24:b.color;
  const o0=.5*top[i]*s.roll(),o1=.5*top[i+1]*s.roll(),m0=Math.min(.7,top[i]*.6),m1=Math.min(.7,top[i+1]*.6);
  s.quad(p(i,.1,0),p(i+1,.1,0),p(i+1,m1,0),p(i,m0,0),soot(c));s.quad(p(i,m0,0),p(i+1,m1,0),p(i+1,top[i+1],o1),p(i,top[i],o0),soot(c))
 }
 for(let i=0;i<34;i++){const a=i*2.4,q=r*Math.sqrt(s.roll())*.92;s.box(q*Math.sin(a),.2,q*Math.cos(a),.3+.9*s.roll(),.06,.2+.5*s.roll(),i%4?0x2c2320:0x74432a,.4*s.roll(),a,.5*s.roll())}
 for(let i=0;i<5;i++){const a=i*1.3+b.x;s.bar([Math.sin(a)*r*.7,.2,Math.cos(a)*r*.7],[Math.sin(a+.5)*r*1.1,.2+1.1*s.roll(),Math.cos(a+.5)*r*1.1],.09,0x3b332c)}
 s.mesh(g);
 onGround(()=>{for(let i=0;i<5;i++){dc.fillStyle='#120c0a'+['30','38','40','48','55'][i];dc.beginPath();dc.ellipse(b.x+(rand()-.5),b.z+(rand()-.5),r*(2-.23*i),r*(1.9-.22*i),i,0,7);dc.fill()}});tex.needsUpdate=true;
 return g
}
// ------------------------------------------------------- Apron, curb and grass
// Landward edge of the port concrete: straight runs with cut corners.
const apronLine=[[-98,-42.6],[-60,-42.6],[-57.4,-40],[-23,-40],[-20.4,-41.6],[21,-41.6],[23.6,-40],[98,-40]];
const apronEdge=x=>{for(let i=1;i<apronLine.length;i++){const [a,u]=apronLine[i-1],[b,v]=apronLine[i];if(x<=b)return u+(v-u)*clamp((x-a)/(b-a),0,1)}return apronLine.at(-1)[1]};
function apronCurb(gates){
 const s=sculpt(61),g=site(0,0);
 for(let i=1;i<apronLine.length;i++){
  const [a,u]=apronLine[i-1],[b,v]=apronLine[i],len=Math.hypot(b-a,v-u),n=Math.max(1,Math.round(len/1.5)),yaw=-Math.atan2(v-u,b-a);
  for(let j=0;j<n;j++){
   const k=(j+.5)/n,x=a+(b-a)*k,z=u+(v-u)*k,gate=Math.min(...gates.map(([c,w])=>Math.abs(x-c)-w));
   // Dropped curb across each road, painted ends beside it.
   if(gate<0){s.box(x,.025,z,len/n,.05,.34,0xaaa493,0,yaw);continue}
   s.box(x,.075,z,len/n-.03,.17,.34,gate<2?0xe2b13c:j%2?0xb5af9e:0xaba594,0,yaw);s.box(x,.166,z,len/n-.05,.02,.27,gate<2?0xeec158:0xc4beac,0,yaw);
   s.box(x,.02,z-.42,len/n,.035,.5,0x7f796c,0,yaw)
  }
 }
 s.mesh(g).name='Curb'
}
// Salt grass in drifts, thickest away from traffic and in the lee of the curb.
function coastGrass(routes,edge){
 const s=sculpt(12),tones=[0x77803f,0x8f9450,0x9d9a55,0x6a773c];
 for(let i=0;i<9;i++){
  const a=i*2.4,r=.05+.13*s.roll(),h=.24+.3*s.roll(),x=r*Math.sin(a),z=r*Math.cos(a),w=.035,q=a+1.57,tip=new T.Vector3(x+.16*Math.sin(a),h,z+.16*Math.cos(a)),c=tones[i%4];
  s.tri(new T.Vector3(x-w*Math.sin(q),0,z-w*Math.cos(q)),new T.Vector3(x+w*Math.sin(q),0,z+w*Math.cos(q)),tip,c,.85+.3*s.roll())
 }
 const roll=sceneryRandom(23),spots=[];
 onGround(()=>{
  for(let i=0;i<2600;i++){
   const x=(roll()-.5)*182,z=edge(x)+roll()*(92-edge(x)),n=terrainNoise(x,z,13,8);if(n<.36||z<edge(x)+.6||nearRoute(routes,x,z)<1.6)continue;
   dc.fillStyle=['#7f864a2c','#6d7a4028','#98955026'][i%3];dc.beginPath();dc.ellipse(x,z,.7+roll()*2.2,.5+roll()*1.4,roll()*3,0,7);dc.fill()
  }
  for(let i=0;i<900;i++){dc.fillStyle=i%2?'#78823f55':'#8e914f4d';const x=(roll()-.5)*182;if(nearRoute(routes,x,edge(x)+1)<.5)continue;dc.beginPath();dc.ellipse(x,edge(x)+.5+roll()*1.4,.5+roll(),.25+.4*roll(),0,0,7);dc.fill()}
 });
 for(let i=0,n=0;i<26000&&n<5200;i++){
  const lee=i%5===0,x=(roll()-.5)*181,z=lee?edge(x)+.35+roll()**2*2.4:edge(x)+roll()*(90-edge(x));
  if(z>90||!lee&&terrainNoise(x,z,13,8)<.3+.3*roll()||nearRoute(routes,x,z)<.35||operation?.paved?.(x,z)&&z>edge(x)+3||blocks.some(b=>Math.abs(b.x-x)<b.w/2+.12&&Math.abs(b.z-z)<b.d/2+.12))continue;
  spots.push([x,z,.7+.75*roll(),roll()*6.3]);n++
 }
 const m=new T.InstancedMesh(s.build(),plantPaint(),spots.length),o=new T.Object3D(),c=new T.Color();
 spots.forEach(([x,z,k,a],i)=>{o.position.set(x,heightAt(x,z),z);o.rotation.y=a;o.scale.setScalar(k);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.setScalar(.8+.35*((i*7)%10)/10))});
 m.receiveShadow=true;m.frustumCulled=false;m.name='Salt grass';scene.add(m)
}
// A pipe carried on posts, with a footing block under each.
function overheadLine(s,points,r,color,posts=[]){
 pipeRun(s,points,r,color);
 for(const [x,z,y] of posts){s.bar([x,0,z],[x,y-r,z],.16,0x6d6a60);s.box(x,y-r-.03,z,.5,.08,.5,0x5b594f);s.box(x,.1,z,.6,.22,.6,0x9d9585);blocks.push({x,z,w:.5,d:.5,h:2})}
}
// ------------------------------------------------------------ Mobile gun
// Eight-wheeled howitzer facing -z. The legs stand between the axles. Returns
// the parts that move: turret turns, cradle elevates, barrel recoils.
function howitzer(label){
 const g=new T.Group(),turret=new T.Group(),cradle=new T.Group(),barrel=new T.Group(),shields=[];scene.add(g);
 const V3=(x,y,z)=>new T.Vector3(x,y,z),olive=0x5f6b4c,deep=0x475139,lite=0x7a8560,sand=0x8d8760,iron2=0x34393a,dark=0x22272a,chrome=0xaeb2a6,glass=0x1c2d36,rubber=0x1d2022;
 const patch=(p,n)=>{const k=Math.sin(p.x*1.7+p.z*1.1)+Math.sin(p.z*1.9-p.y*2.1+1);return k>.95?deep:k<-1.05?sand:n.y>.6?lite:olive};
 const plate=(s,x,y,z,w,h,d,c=patch,rx=0,ry=0,rz=0)=>s.geo(sceneryBox,x,y,z,w,h,d,c,rx,ry,rz,.03);
 const block=(s,a,b,c=patch)=>s.loft([a,b],typeof c==='function'?(i,j)=>[olive,deep,olive,sand][j%4]:c);
 // ---- Hull
 const s=sculpt(71),axles=[-2.62,-1.32,1.02,2.3];
 plate(s,0,.98,-.1,1.5,.42,6.9);plate(s,0,1.24,-.1,2.56,.14,6.9);
 for(const f of [-1,1]){
  // Sponson boxes between the wheels, mudguards and handrails above.
  plate(s,f*1.08,.95,-.15,.5,.46,.62,iron2);for(const [z,w] of [[-1.97,2.4],[1.66,2.4]]){plate(s,f*1.24,1.33,z,.56,.05,w);plate(s,f*1.5,1.27,z,.05,.16,w,deep)}
  for(const z of [-3.25,3.2])plate(s,f*1.24,1.16,z,.52,.3,.05,rubber);
  for(const z of axles){
   const x=f*1.22,r=.56;s.rod(x,r,z,r*2,.44,rubber,0,0,Math.PI/2);
   for(let i=0;i<20;i++){const a=i*Math.PI/10;s.box(x+(i%2?.09:-.09),r+r*.985*Math.cos(a),z+r*.985*Math.sin(a),.24,.055,.09,0x2a2e30,a)}
   s.rod(x+f*.03,r,z,r*1.14,.44,deep,0,0,Math.PI/2);s.rod(x+f*.06,r,z,r*.72,.42,olive,0,0,Math.PI/2);s.rod(x+f*.1,r,z,r*.34,.42,iron2,0,0,Math.PI/2);
   for(let i=0;i<8;i++)s.rod(x+f*.285,r+.27*Math.cos(i*.785),z+.27*Math.sin(i*.785),.06,.05,chrome,0,0,Math.PI/2);
   s.bar([0,.62,z],[f*1,.58,z],.17,iron2);s.bar([f*.72,.66,z],[f*.72,1.1,z+.16],.1,iron2)
  }
  // Leg: a box beam out of the hull, a ram, a jack and a wide foot.
  for(const z of [-.15,3.08]){
   plate(s,f*1.7,1.02,z,1.7,.26,.28);plate(s,f*2.5,1.02,z,.5,.2,.22,iron2);s.box(f*2.05,1.02,z,.1,.31,.33,deep);
   s.bar([f*1.4,1.32,z],[f*2.62,1.3,z],.1,chrome);s.bar([f*1.4,1.32,z],[f*1.95,1.31,z],.17,iron2);
   s.rod(f*2.78,1.12,z,.3,.86,olive);s.rod(f*2.78,1.57,z,.34,.07,0xd79236);s.rod(f*2.78,.46,z,.17,.6,chrome);
   s.turned(f*2.78,z,[[.02,.52],[.1,.52],[.18,.2],[.3,.13]],iron2,14);for(let i=0;i<6;i++)s.box(f*2.78+.33*Math.sin(i*1.05),.13,z+.33*Math.cos(i*1.05),.05,.08,.24,deep,0,i*1.05);
   for(let i=0;i<4;i++)s.box(f*(1.05+i*.2),1.155,z,.09,.012,.27,i%2?0xe2b13c:0x23272a)
  }
  // Fuel tank, tool roll, shovel and steps.
  s.bar([f*.98,.72,-.02+.66],[f*.98,.72,.12],.4,iron2);s.bar([f*1.3,1.42,2.6],[f*1.3,1.42,1.1],.045,0x7a5b3a);s.box(f*1.3,1.42,2.75,.2,.03,.3,iron2);
  for(let i=0;i<2;i++)s.box(f*1.32,.62+i*.34,-2,.2,.04,.34,iron2)
 }
 // ---- Cab: sloped nose, three windows, grille, lamps, winch and mirrors.
 const cab=(w,list,c)=>s.loft([-1,1].map(k=>list.map(([z,y])=>V3(k*w,y,z))),c);
 cab(1.24,[[-3.72,1.1],[-3.86,1.62],[-3.42,2.36],[-2.1,2.42],[-1.98,1.3],[-2.1,1.1]],(i,j)=>j===1?deep:j===2?lite:j===0?olive:sand);
 for(const f of [-1,1]){
  s.box(f*.56,2.02,-3.645,1,.5,.05,iron2,.535);s.box(f*.56,2.02,-3.665,.86,.38,.05,glass,.535);
  s.box(f*1.25,2.02,-2.72,.04,.44,.78,iron2);s.box(f*1.265,2.02,-2.72,.04,.33,.66,glass);s.box(f*1.25,1.55,-2.6,.03,.9,1,deep);s.box(f*1.275,1.7,-2.2,.03,.05,.16,chrome);
  s.rod(f*.92,1.4,-3.85,.24,.1,iron2,Math.PI/2);s.rod(f*.92,1.4,-3.89,.18,.06,0xf3ead0,Math.PI/2);s.box(f*.92,1.6,-3.86,.3,.04,.14,deep);
  s.bar([f*1.24,2.2,-3.3],[f*1.5,2.24,-3.44],.03,iron2);s.box(f*1.52,2.08,-3.44,.03,.34,.17,iron2);s.box(f*.75,1.02,-3.84,.14,.2,.16,iron2)
 }
 for(let i=0;i<7;i++)s.box(-.42+i*.14,1.36,-3.82,.05,.34,.06,dark,-.2);s.box(0,1.08,-3.86,2.4,.2,.16,iron2);s.bar([-.3,.92,-3.78],[.3,.92,-3.78],.2,0x6d6a60);
 s.rod(-.55,2.44,-2.7,.62,.08,deep);s.rod(-.55,2.49,-2.7,.5,.05,olive);s.turned(.78,-2.3,[[2.4,.1],[2.56,.1],[2.58,.07]],0xe08a2c,8);
 for(let i=0;i<4;i++)s.box(.45,2.44,-2.9+i*.2,.5,.05,.08,iron2);
 // Engine deck, exhaust and the turret ring.
 plate(s,0,1.5,-1.42,2.3,.36,.96);for(let i=0;i<7;i++)s.box(-.72+i*.24,1.69,-1.42,.13,.03,.72,dark);s.bar([1.02,1.6,-1.7],[1.02,2.5,-1.76],.16,0x5a4634);s.bar([1.02,2.5,-1.76],[1.02,2.66,-1.9],.17,dark);
 s.turned(0,.95,[[1.3,1.3],[1.5,1.3],[1.5,1.12],[1.56,1.12]],iron2,26);for(let i=0;i<20;i++)s.rod(1.21*Math.sin(i*.314),1.51,.95+1.21*Math.cos(i*.314),.06,.05,chrome);
 plate(s,0,1.36,3.12,2.3,.12,.5);for(const f of [-.7,0,.7])s.turned(f,3.14,[[1.42,.15],[1.95,.15],[2.12,.08],[2.2,.001]],f?0x6c7a4e:0xb8a24c,10);
 s.mesh(g);
 // ---- Turret
 g.add(turret);turret.position.set(0,1.56,.95);turret.add(cradle);cradle.position.set(0,.86,-.95);cradle.add(barrel);
 const t=sculpt(72);
 block(t,[V3(-1.02,.02,-1.1),V3(1.02,.02,-1.1),V3(1.16,.02,1.5),V3(-1.16,.02,1.5)],[V3(-.72,1.24,-.62),V3(.72,1.24,-.62),V3(.86,1.36,1.42),V3(-.86,1.36,1.42)]);
 t.quad(V3(-.72,1.241,-.62),V3(-.86,1.361,1.42),V3(.86,1.361,1.42),V3(.72,1.241,-.62),lite);
 // Loading bustle with a rammer door and stowed charges.
 plate(t,0,.72,1.84,1.86,.98,.72);t.box(0,.7,2.215,1.2,.66,.04,iron2);for(const f of [-.52,.52])for(const y of [.5,.9])t.box(f,y,2.24,.14,.06,.05,chrome);
 for(let i=0;i<5;i++)t.bar([-.84+i*.42,1.24,1.84],[-.84+i*.42,1.4,1.84],.03,iron2);t.bar([-.92,1.38,2.12],[.92,1.38,2.12],.035,iron2);t.bar([-.7,1.36,1.95],[.4,1.36,1.95],.3,0x6b6242);t.box(.68,1.36,1.9,.36,.26,.44,0x565d3d);
 // Commander's cupola, periscopes, hatch, machine gun and sight.
 t.turned(.42,.5,[[1.28,.42],[1.46,.42],[1.46,.34],[1.5,.33],[1.53,.001]],deep,16);for(let i=0;i<7;i++){const a=i*.9;t.box(.42+.4*Math.sin(a),1.42,.5+.4*Math.cos(a),.15,.1,.06,glass,0,a)}
 t.turned(-.42,.62,[[1.3,.32],[1.38,.32],[1.4,.001]],deep,12);t.box(-.42,1.42,.42,.2,.05,.1,iron2);
 t.bar([.42,1.5,.18],[.42,1.78,.12],.06,iron2);t.box(.42,1.84,.14,.12,.15,.5,dark);t.bar([.42,1.86,-.1],[.42,1.88,-.94],.05,dark);t.box(.27,1.82,.12,.16,.18,.2,0x5b6340);
 t.box(-.5,1.36,-.2,.24,.3,.34,iron2);t.box(-.5,1.38,-.38,.17,.17,.03,0x2c5060);
 t.bar([-.78,1.3,1.3],[-.86,3.5,1.42],.028,dark);t.bar([.8,1.3,1.32],[.84,2.6,1.4],.024,dark);
 for(const f of [-1,1]){for(let i=0;i<4;i++)t.bar([f*.95,.86,-.5+i*.19],[f*1.15,1.02,-.6+i*.19],.12,iron2);t.bar([f*.93,1.02,.5],[f*.98,1.04,1.3],.04,iron2);
  t.bar([f*.56,.55,-1.02],[f*.56,1.12,-1.02],.28,iron2);t.rod(f*.44,.86,-.95,.62,.24,deep,0,0,Math.PI/2)}
 t.mesh(turret);
 // Bolt-on side armour is loose enough to be thrown clear by a magazine blast.
 for(const f of [-1,1]){
  const p=new T.Group(),q=sculpt(74+f);turret.add(p);p.position.set(f*1.16,.66,.3);shields.push(p);
  q.loft([[V3(0,-.52,-1.3),V3(0,-.52,1.2),V3(-f*.17,.5,1.1),V3(-f*.17,.5,-.95)],[V3(f*.09,-.5,-1.26),V3(f*.09,-.5,1.16),V3(-f*.08,.48,1.06),V3(-f*.08,.48,-.92)]],(i,j)=>i===0||i===2?olive:deep);
  for(let i=0;i<3;i++)for(const v of [-.3,.25])q.rod(f*(.06-.11*v),v,-.8+i*.8,.09,.08,chrome,0,0,Math.PI/2);q.box(f*.05,-.02,.2,.09,.3,.7,sand);
  q.mesh(p)
 }
 const tag=signBoard(turret,label,0,2.24,.68,1.1,'#3c4639');
 // ---- Cradle and barrel. The barrel slides back along the cradle.
 const c=sculpt(75);c.bar([0,0,.42],[0,0,-1.5],.66,olive);c.box(0,0,.02,.9,.72,.7,deep);c.box(0,-.38,-1,.36,.2,1.9,iron2);
 for(const f of [-1,1]){c.bar([f*.3,.3,.3],[f*.3,.3,-1.9],.19,iron2);c.bar([f*.3,.3,-1.9],[f*.3,.3,-2],.23,chrome);c.bar([f*.36,-.28,-.1],[f*.36,-.28,-1.7],.13,chrome)}
 for(const z of [-.6,-1.3])c.bar([0,0,z],[0,0,z-.12],.74,iron2);c.mesh(cradle);
 const b=sculpt(76),pipe=(z0,z1,w0,w1,col)=>b.loft([[z0,w0],[z1,w1]].map(([z,w])=>Array.from({length:14},(_,i)=>V3(w/2*Math.sin(i*.4488),w/2*Math.cos(i*.4488),z))),col);
 pipe(.9,.3,.6,.6,iron2);pipe(.3,-2.2,.44,.42,iron2);pipe(-2.2,-6.5,.37,.29,olive);pipe(-3.5,-3.62,.44,.44,iron2);pipe(-3.62,-4.4,.52,.52,deep);pipe(-4.4,-4.52,.44,.44,iron2);pipe(-6.5,-6.62,.4,.46,iron2);
 for(let i=0;i<3;i++){pipe(-6.62-.27*i,-6.76-.27*i,.5,.54,iron2);pipe(-6.76-.27*i,-6.89-.27*i,.34,.34,dark);for(const f of [-1,1])b.box(f*.21,0,-6.825-.27*i,.06,.4,.13,iron2)}
 pipe(-7.43,-7.47,.5,.44,iron2);pipe(-7.471,-7.48,.24,.24,0x070808);b.box(0,.12,.62,.4,.5,.4,dark);b.mesh(barrel);
 cradle.rotation.x=.16;
 return {g,turret,tube:cradle,barrel,shields,label:tag}
}
// The barrel stays up between rounds. Slew toward the target, fire, recoil, then settle for the next round.
function gunTick(b,dt){
 const {turret,tube,barrel}=b,o=b.order;
 const yaw=o?.yaw??b.rest??0,lift=1.02,near=(v,to,step)=>v+clamp(to-v,-step,step);
 const turn=Math.atan2(Math.sin(yaw-turret.rotation.y),Math.cos(yaw-turret.rotation.y));
 turret.rotation.y+=clamp(turn,-dt*1.25,dt*1.25);tube.rotation.x=near(tube.rotation.x,lift,dt*.62);
 if(o&&!o.fired&&clock>=o.at){o.fired=true;b.kick=clock;gunShot(b,o.target)}
 const t=b.kick===undefined?9:clock-b.kick;
 barrel.position.z=t<.07?1.05*t/.07:t<1.1?1.05*(1-smooth((t-.07)/1.03)):0;
 b.g.rotation.x=t<.6?-.018*Math.sin(t*16)*(1-t/.6):0;
 if(o?.fired&&clock>o.at+2.4){b.rest=o.yaw;b.order=null}
}
function aimGun(b,target,at){
 const d=target.clone().sub(b.g.position);
 b.order={target:target.clone(),at,yaw:Math.atan2(-d.x,-d.z),fired:false}
}
function gunShot(b,target){
 b.barrel.updateWorldMatrix(true,false);
 const p=localPoint(b.barrel,new T.Vector3(0,0,-7.6)),dir=p.clone().sub(localPoint(b.barrel,V(0,0))).normalize(),foot=b.g.position;
 report('tank',foot);
 if(!kids){
  illuminate(p,0xffc46a,9,20,.14);
  for(let i=0;i<9;i++)billow(p.clone().addScaledVector(dir,.3*i),dir.clone().multiplyScalar(9-i*.5),'flame',1.1+.26*i,.17+.02*i,.98,null,i*.006);
  for(let i=0;i<12;i++){const a=i*2.4;billow(p.clone().addScaledVector(dir,.4*(i%5)),dir.clone().multiplyScalar(2.4+i*.3).add(V(Math.sin(a),Math.cos(a),.5)),'soot',2.1+.12*i,1.5+.08*i,.5,null,.03)}
  for(let i=0;i<14;i++){const a=i*.449;billow(foot.clone().setY(.3),V(Math.sin(a)*7,Math.cos(a)*7,.5),'dust',3,1,.5)}
 }
 // The shell leaves a thin trail until it is out of sight.
 const m=prop(p.x,p.z,p.y,.17,.17,.6,0xffd27a,box);m.material=kids?waterMat:glow;m.lookAt(p.clone().add(dir));
 let puff=0;effects.push({m,ttl:1.5,step(e,dt,done){if(done)return scene.remove(m);m.position.addScaledVector(dir,34*dt);dir.y-=dt*.1;if(clock>=puff&&!kids){puff=clock+.03;billow(m.position.clone(),V(0,0,.2),'dust',.6,.8,.5)}}})
}
// The last half second: a dark shell drops steeply into the red circle.
function incomingShell(p,from,at){
 const m=prop(p.x,p.z,40,.2,.62,.2,0x2c2f2c,box),d=p.clone().sub(from).setY(0).normalize();m.visible=false;
 effects.push({m,ttl:at-clock+.05,step(e,dt,done){if(done)return scene.remove(m);const k=(at-clock)/.5;m.visible=k>0&&k<1;m.position.copy(p).addScaledVector(d,-9*k).setY(p.y+30*k);m.rotation.set(.3*d.z,0,-.3*d.x);if(m.visible&&!kids)billow(m.position.clone(),V(0,0,1),'dust',.7,.35,.5)}})
}
// ------------------------------------------------------------- Dock workers
// Hands trapped by the fighting. They ask whether the way out is clear, stay
// down while it is not, and run for it once it is.
function dockCrew(hands,exit,clearSay,threatSay){
 const voice={p:hands[0].root.position,root:hands[0].root,model:{position:{y:0}},role:'worker',hp:1};
 const crew={hands,state:'hide',safe:0,at:0,told:-99};
 const tell=(text,seconds)=>{operation.speaker=voice;speak(voice,text,seconds)};
 const near=r=>team().filter(u=>!u.tank&&D(u.p,voice.p)<r).sort((a,b)=>D(a.p,voice.p)-D(b.p,voice.p))[0];
 const threatened=()=>{
  const foes=units.filter(u=>u.enemy&&alive(u));
  if(foes.some(u=>D(u.p,voice.p)<20))return true;
  crew.way=crew.way||hands.map(w=>{const p=w.root.position;return [p.clone(),...route(p.clone(),V(...exit[0]),.3),...exit.slice(1).map(q=>V(...q))]});
  return foes.some(u=>crew.way[0].some((q,i,way)=>i&&segmentDistance(u.p,way[i-1],q)<10))
 };
 crew.tick=dt=>{
  if(crew.state==='gone')return;
  const soldier=near(crew.state==='hide'?6:15);
  if(crew.state==='hide'&&soldier){
   crew.state='ask';crew.at=clock+3.4;tell('Thank God, you’re ours! Is the coast clear?',3.2)
  }else if(crew.state==='ask'&&clock>=crew.at){
   crew.at=clock+1.2;
   if(threatened()){if(soldier&&clock>crew.told+16){crew.told=clock;tell(threatSay,5);say('The dock workers will leave once their way out is clear of enemies.')}}
   else{crew.state='run';crew.at=clock;crew.way=null;threatened();tell(clearSay,4);say('The dock workers are making a run for it.')}
  }
  let left=0;
  for(const [i,w] of hands.entries()){
   const p=w.root.position;
   if(w.away)continue;
   left++;
   if(crew.state==='run'&&clock>crew.at+.7+i*.55){
    const way=w.way||(w.way=crew.way[i].slice(1));
    let step=dt*4.1;
    while(step>0&&way.length){const d=D(p,way[0]);if(d<=step){p.x=way[0].x;p.z=way[0].z;way.shift();step-=d}else{const dx=(way[0].x-p.x)/d,dz=(way[0].z-p.z)/d;p.x+=dx*step;p.z+=dz*step;step=0;w.heading=Math.atan2(dx,dz)}}
    turnBody(w,w.heading??w.root.rotation.y,dt*9);
    if(!way.length){w.away=true;w.root.visible=false;crew.safe++;continue}
    if(D(focus,p)<zoom*1.6)w.pose(clock*1.12+i*.4,true)
   }else{
    if(soldier&&crew.state!=='hide')turnBody(w,Math.atan2(soldier.p.x-p.x,soldier.p.z-p.z),dt*4);
    if(D(focus,p)<zoom*1.6)w.pose(clock+i,false,crew.state==='hide'?'fear':'safe')
   }
  }
  if(!left)crew.state='gone'
 };
 return crew
}
function turnBody(w,yaw,k){const r=w.root.rotation;r.y+=Math.atan2(Math.sin(yaw-r.y),Math.cos(yaw-r.y))*Math.min(1,k)}
function segmentDistance(p,a,b){
 const x=b.x-a.x,z=b.z-a.z,k=clamp(((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1),0,1);
 return Math.hypot(p.x-a.x-x*k,p.z-a.z-z*k)
}
// ------------------------------------------------------ Foam behind a hull
// Lacy foam from the borders between random cells, tiling both ways.
let foamMap;
function foamTexture(){
 if(foamMap)return foamMap;
 const n=256,c=document.createElement('canvas');c.width=c.height=n;
 const x=c.getContext('2d'),image=x.createImageData(n,n),s=sculpt(77),layers=[[70,7],[260,4.2]].map(([k,edge])=>({edge,cells:Array.from({length:k},()=>[s.roll()*n,s.roll()*n])}));
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  let v=0;
  // Bend the cells so the threads curl like broken water.
  const c=Math.PI*2/n,bi=(i+7*Math.sin(j*c*3)+3.5*Math.sin(j*c*8+i*c*5)+n)%n,bj=(j+7*Math.sin(i*c*4+1)+3.5*Math.sin(i*c*9-j*c*4)+n)%n;
  const patch=.62+.38*Math.sin(i*c*2+2*Math.sin(j*c))*Math.sin(j*c*3+1.4*Math.sin(i*c*2));
  for(const {edge,cells} of layers){
   let a=1e9,b=1e9;
   for(const q of cells){let u=Math.abs(bi-q[0]),w=Math.abs(bj-q[1]);if(u>n/2)u=n-u;if(w>n/2)w=n-w;const d=Math.sqrt(u*u+w*w);if(d<a){b=a;a=d}else if(d<b)b=d}
   v=Math.max(v,1-(b-a)/edge)
  }
  const o=(j*n+i)*4;image.data[o]=image.data[o+1]=image.data[o+2]=255;image.data[o+3]=255*smooth(clamp(v*1.3*patch+.24*(patch-.5),0,1))
 }
 x.putImageData(image,0,0);
 foamMap=new T.CanvasTexture(c);foamMap.wrapS=foamMap.wrapT=T.RepeatWrapping;return foamMap
}
// A strip of foam laid over the water. Rows carry two edges and an opacity at
// each edge and the middle, so it can fade across as well as along. Foam never
// runs up over the quay.
function foamStrip(rows,ashore,color=0xf2faf6){
 const g=new T.BufferGeometry(),n=rows*3,ids=[];
 const pos=new Float32Array(n*3),uv=new Float32Array(n*2),rgba=new Float32Array(n*4).fill(1);
 for(let i=1;i<rows;i++)for(let j=0;j<2;j++){const a=(i-1)*3+j,b=i*3+j;ids.push(a,a+1,b,b,a+1,b+1)}
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(rgba,4));g.setIndex(ids);
 const m=new T.Mesh(g,new T.MeshBasicMaterial({map:foamTexture(),color,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));
 m.frustumCulled=false;m.renderOrder=2;scene.add(m);
 return {m,row(i,ax,az,bx,bz,edgeA,middle,edgeB){
  const y=.04;
  for(let j=0;j<3;j++){const k=j/2,o=i*3+j,x=ax+(bx-ax)*k,z=az+(bz-az)*k;pos.set([x,y,z],o*3);uv[o*2]=x*.12;uv[o*2+1]=z*.12;rgba[o*4+3]=ashore?.(x,z)?0:[edgeA,middle,edgeB][j]}
 },done(){for(const k of ['position','uv','color'])g.attributes[k].needsUpdate=true}}
}
// The wake follows the water the ship has actually crossed. `at(t)` gives the
// position, heading and speed at a time, `half(u)` the waterline half beam at a
// distance forward of midships.
function shipWake(length,beam,at,half,ashore){
 const trail=foamStrip(46,ashore),arms=[-1,1].map(()=>foamStrip(46,ashore)),skirts=[-1,1].map(()=>foamStrip(24,ashore));
 const strips=[trail,...arms,...skirts];
 return {strips,show(v){for(const s of strips)s.m.visible=v},update(t){
  const now=at(t),side=(q,u,v)=>[q.x+q.dx*u-q.dz*v,q.z+q.dz*u+q.dx*v];
  for(let i=0;i<46;i++){
   const age=i*.17,q=at(t-age),fade=(1-i/45)**1.3,power=clamp(q.speed/7,0,1);
   const w=beam*(.72+age*.17),stern=-length*.485,edge=.12*fade*power;
   trail.row(i,...side(q,stern,-w),...side(q,stern,w),edge,1.05*fade*power,edge);
   // Both arms spring from the shoulders of the bow and spread as they age.
   for(const [k,s] of [-1,1].entries()){
    const o=beam*.75+age*1.75,wide=.5+age*.42,a=.95*fade*power*smooth(clamp(i/3,0,1));
    arms[k].row(i,...side(q,length*.4,s*(o-wide)),...side(q,length*.4,s*(o+wide*.5)),0,a*.75,a)
   }
  }
  const power=clamp(now.speed/7,0,1);
  for(const [k,s] of [-1,1].entries())for(let i=0;i<24;i++){
   const u=length*(.505-i*.0435),b=half(u),bow=Math.exp(-i*.32),pulse=.85+.15*Math.sin(t*5-i*1.3);
   const wide=.28+power*(.55+1.5*bow*(i?1:.4)+.3*Math.sin(i*2.1+t*3)**2),a=(.3+.7*power)*pulse;
   skirts[k].row(i,...side(now,u,s*b*.72),...side(now,u-power*wide*.5,s*(b+wide)),a,a*(.55+.45*power),0,.05)
  }
  for(const s of strips)s.done()
 }}
}
// Sailors at work along a deck. Spots are [x, y, z, heading, job, reach].
// Dungarees and life jackets handle the lines, whites wave from the rail, and
// an officer walks the beat.
const stations={haul:[0,2,3],stand:[2,3,0,5],wave:[1,4],walk:[5]};
function deckCrew(ship,spots){
 const turns={},station=job=>{const list=stations[job]||[0];turns[job]=(turns[job]??-1)+1;return list[turns[job]%list.length]};
 const crew=new T.Group();crew.name='Deck crew';ship.add(crew);
 const hands=spots.map(([x,y,z,yaw,job,reach=0],i)=>{const p=sailor(0,0,station(job));crew.add(p.root);p.root.position.set(x,y,z);p.root.rotation.y=yaw;return {p,x,z,yaw,job,reach,phase:i*1.7}});
 return {crew,update(){
  for(const h of hands){
   const t=clock+h.phase;
   if(h.job==='walk'){
    // Walk a beat fore and aft, turning about at each end.
    const span=h.reach*2,k=(t*1.25)%(span*2),out=k<span,u=out?k:span*2-k;
    h.p.root.position.x=h.x-h.reach+u;h.p.root.rotation.y=out?Math.PI/2:-Math.PI/2;h.p.pose(t*.62,true)
   }else if(h.job==='wave')h.p.pose(t,false);
   else if(h.job==='haul'){h.p.pose(t,false,'aisle');const pull=Math.sin(t*2.2);h.p.torso.rotation.x+=.12*pull;for(const [i,a] of h.p.arms.entries()){a.arm.rotation.set(-1.15+.3*pull,0,(i?1:-1)*.1);a.elbow.rotation.set(-.5-.4*pull,0,0)}}
   else h.p.pose(t,false,'safe')
  }
 }}
}
