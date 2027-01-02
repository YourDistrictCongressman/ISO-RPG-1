'use strict';
// The Federation's own armor. behemoth() builds an enemy tank from these parts in place of its own, in
// the same units and on the same treads, so size, clearances, wrecks and crushing work as on a Behemoth.
const FED={steel:0x57525a,lite:0x6a656a,low:0x3c393f,worn:0x8a6a4c,dark:0x2b2a2e,black:0x141417,cobalt:0x1f46c8,gold:0xe9ad35,canvas:0x6b6443,strap:0x6a4326,log:0x8a5a30,glass:0xffdf9a};
// Scuffed plate: short streaks and flecks worked out from where a spot lies on the part, so no picture is needed.
let ssfPaint;
function ssfSteel(){
 if(ssfPaint)return ssfPaint;
 const mat=ssfPaint=new T.MeshStandardMaterial({vertexColors:true,roughness:.66,metalness:.14});
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 plateP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplateP=position;');
  s.fragmentShader=`varying vec3 plateP;
   float plateHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 q=plateP+vec3(7.31,3.17,9.43);
   float wide=plateHash(floor(q*vec3(7.,3.1,7.))),thin=plateHash(floor(q*vec3(19.,5.3,19.)+2.));
   diffuseColor.rgb*=.84+.2*wide+.14*thin;
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.35,1.06,.8),step(.86,thin)*.55);
  `)
 };
 return mat
}
function ssfKit(seed){
 const s=sculpt(seed),P=(x,y,z)=>new T.Vector3(x,y,z),Q=Math.PI/2;
 const k=Object.assign(s,{P,
  // Bands round the gun's axis. Rows are [distance, radius, colour].
  pipe(x,y,z,rows,color,n=14){
   const rings=rows.map(([d,r])=>Array.from({length:n},(_,i)=>P(x+r*Math.sin(i*4*Q/n),y+r*Math.cos(i*4*Q/n),z+d)));
   for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){const o=(j+1)%n;s.quad(rings[i-1][j],rings[i][j],rings[i][o],rings[i-1][o],rows[i][2]??color,.95+.1*s.roll())}
   return s
  },
  // Rows: height, half width, rear, front, corner cut, colour.
  hull(rows){return s.loft(rows.map(([y,w,b,f,c])=>[[-w,b+c],[-w+c,b],[w-c,b],[w,b+c],[w,f-c],[w-c,f],[-w+c,f],[-w,f-c]].map(([x,z])=>P(x,y,z))),(i)=>rows[Math.min(i,rows.length-1)][5])},
  // The star in its gear, laid on any surface. at(u,v) gives the point u across and v up from its middle.
  badge(at,r){
   const put=(a,b,c,t)=>{s.tri(a,b,c,t);s.tri(a,c,b,t)},spot=(a,q,up)=>at(q*Math.sin(a),q*Math.cos(a),up),n=48;
   for(let i=0;i<n;i++){const a=i*4*Q/n,b=(i+1)*4*Q/n,o=i%4<2?r:r*.84,m=spot(a,o,.014),e=spot(b,o,.014),f=spot(a,r*.64,.014),g=spot(b,r*.64,.014);put(f,m,e,FED.gold);put(f,e,g,FED.gold)}
   for(let i=0;i<10;i++)put(at(0,0,.02),spot(i*Q*.4,r*(i%2?.23:.56),.014),spot((i+1)*Q*.4,r*(i%2?.56:.23),.014),FED.gold)
  },
  // A plate cut to an outline of [z, y] points, clockwise seen from its left, between two x.
  slab(pts,x0,x1,color,edge=color){
   const a=pts.map(([z,y])=>P(x0,y,z)),b=pts.map(([z,y])=>P(x1,y,z)),n=pts.length,flat=new T.Vector3().subVectors(a[1],a[0]).cross(new T.Vector3().subVectors(a[2],a[1])).x<0===x0<x1;
   const put=(p,q,o,c)=>flat?s.tri(p,q,o,c):s.tri(p,o,q,c);
   for(let i=1;i<n-1;i++){put(a[0],a[i],a[i+1],color);put(b[0],b[i+1],b[i],color)}
   for(let i=0;i<n;i++){const j=(i+1)%n;put(a[i],b[i],b[j],edge);put(a[i],b[j],a[j],edge)}
  },
  cupola(x,y,z,k=1){
   s.turned(x,z,[[y,.33*k],[y+.2,.33*k],[y+.22,.35*k,FED.worn],[y+.27,.35*k,FED.worn],[y+.29,.27*k],[y+.36,.24*k],[y+.39,.2*k,FED.worn],[y+.4,0]],FED.steel,16);
   for(let i=0;i<8;i++){const a=i*Q/2;s.box(x+.33*k*Math.sin(a),y+.16,z+.33*k*Math.cos(a),.13*k,.06,.03,FED.black,0,a)}
  },
  lamp(x,y,z){
   s.pipe(x,y,z,[[-.13,0],[-.13,.1],[.03,.13,FED.worn],[.05,.11,FED.worn]],FED.low,10);s.pipe(x,y,z,[[.05,.11],[.07,.06],[.075,0]],FED.glass,10);
   for(const d of [-.15,.15]){s.box(x+d,y,z+.04,.022,.28,.24,FED.worn);s.box(x+d*.34,y,z+.15,.018,.26,.018,FED.worn)}
   for(const d of [-.13,.13])s.box(x,y+d,z+.1,.3,.02,.12,FED.worn);s.box(x,y-.16,z-.02,.2,.08,.2,FED.low)
  },
  slit(x,y,z,tilt=0){s.box(x,y,z,.25,.13,.15,FED.worn,tilt);s.box(x,y+.012,z+.045,.19,.08,.08,FED.black,tilt)},
  hook(x,y,z){for(const d of [-.06,.06])s.box(x+d,y-.06,z+.04,.03,.17,.04,FED.worn);s.box(x,y-.15,z+.04,.15,.035,.045,FED.worn);s.box(x,y+.03,z,.1,.08,.1,FED.low)},
  done(name){const m=new T.Mesh(s.build(),ssfSteel());m.castShadow=m.receiveShadow=true;m.name=name;return m}
 });
 return k
}
const ssfArmor=new Map();
// Five wheels on each side, spaced like the drawing: big dishes with a worn rim.
function fedWheels(){
 if(ssfArmor.has('wheels'))return ssfArmor.get('wheels');
 const C=FED,Q=Math.PI/2,s=ssfKit(62);
 for(const g of [-1,1]){
  const x=1.27*g;s.box(x-g*.1,.6,0,.34,.5,3.5,C.black);
  for(const [z,y,r] of [[-1.704,.57,.385],[-.86,.5,.405],[0,.5,.405],[.86,.5,.405],[1.704,.57,.385]]){
   const disc=(r,w,out,c)=>s.geo(new T.CylinderGeometry(r,r,w,16),x+g*out,y,z,1,1,1,c,0,0,Q);
   disc(r,.5,0,C.dark);disc(r*.84,.03,.255,C.worn);disc(r*.74,.03,.265,C.low);disc(r*.4,.06,.28,C.steel);disc(r*.2,.1,.3,C.worn);
   for(let i=0;i<6;i++){const a=i*Q*2/3;s.rod(x+g*.29,y+r*.57*Math.cos(a),z+r*.57*Math.sin(a),.05,.03,C.worn,0,0,Q)}
  }
 }
 const m=s.done('Federation wheels');ssfArmor.set('wheels',m);return m
}
// Dome-turret tank: low sloped hull, five big wheels a side, one long gun.
function domeArmor(link){
 if(ssfArmor.has('dome'))return ssfArmor.get('dome');
 const C=FED,Q=Math.PI/2;
 let s=ssfKit(61);
 s.hull([[.22,.8,-1.9,1.7,.13,C.low],[.7,.856,-2.22,2.3,.1,C.low],[.8,.856,-2.22,2.3,.1,C.worn],[1.4,.856,-2.14,1.2,.1,C.steel],[1.43,.845,-2.11,1.16,.1,C.worn],[1.44,.83,-2.09,1.13,.1,C.steel]]);
 s.hull([[1.16,1.2,-1.95,1.12,.1,C.low],[1.38,1.17,-1.92,1.06,.1,C.steel],[1.42,1.14,-1.89,1.01,.1,C.worn],[1.43,1.11,-1.86,.98,.1,C.steel]]);
 // Front plate: seams, vision blocks, lamps and towing eyes.
 const tilt=Math.atan2(.6,1.1);
 for(const x of [-.5,.5])s.box(x,1.12,1.765,.03,.03,1.2,C.worn,tilt);
 for(const x of [-.3,.3])s.slit(x,1.33,1.38,.35);
 for(const x of [-.62,.62]){s.lamp(x,1.16,1.83);s.hook(x,.72,2.33)}
 s.box(0,.98,2.03,.7,.05,.2,C.lite,tilt);
 // Engine deck with its grilles, and the stowage behind the turret.
 for(const x of [-.42,.42]){s.box(x,1.46,-1.62,.62,.05,.6,C.low);for(let i=0;i<6;i++)s.box(x,1.49,-1.86+i*.095,.54,.03,.035,C.dark)}
 for(let i=-4;i<=4;i++)s.box(i*.16,1.08,-2.24,.08,.3,.05,C.black);s.box(0,1.27,-2.22,1.55,.05,.1,C.worn);
 for(const g of [-1,1]){
  const x=g*1.27;
  // Long fenders over the treads, bent down at both ends.
  s.box(x,1.2,0,.74,.05,3.5,C.steel);s.box(x+g*.36,1.175,0,.035,.1,3.5,C.worn);
  for(const e of [-1,1]){s.box(x,1.135,e*1.93,.74,.05,.46,C.steel,e*.32);s.box(x,.94,e*2.24,.74,.05,.36,C.steel,e*.95);s.box(x,.815,e*2.345,.75,.05,.045,C.worn,e*.95);s.box(x+g*.36,1.11,e*1.93,.035,.1,.46,C.worn,e*.32)}
  // Boxes ahead, and the ditching log or a spare fuel drum behind.
  s.box(x,1.3,1,.52,.17,.5,C.lite);s.box(x,1.395,1,.56,.03,.54,C.steel);
  if(g>0){s.pipe(x+.06,1.37,-1.55,[[0,0],[0,.15],[2.15,.15],[2.15,.11,0xc79a5c],[2.15,0,0xb98a50]],C.log,9);for(const z of [-1.2,-.4,.3])s.pipe(x+.06,1.37,z,[[0,.15],[0,.17],[.09,.17],[.09,.15]],C.strap,9)}
  else{for(const z of [-.05,-.85]){s.box(x,1.32,z,.52,.2,.6,C.canvas);s.box(x,1.43,z,.54,.03,.62,C.worn);for(const d of [-.17,.17])s.box(x,1.33,z+d,.56,.23,.05,C.strap)}}
  for(let i=0;i<5;i++)s.rod(x+g*.385,1.18,-1.4+i*.7,.05,.03,C.worn,0,0,Q)
 }
 // Two fuel drums across the tail.
 for(const g of [-1,1]){const at=.47*g;s.geo(new T.CylinderGeometry(.25,.25,.86,12),at,1.74,-2.02,1,1,1,C.canvas,0,0,Q);for(const d of [-.3,.3])s.geo(new T.CylinderGeometry(.262,.262,.05,12),at+d,1.74,-2.02,1,1,1,C.strap,0,0,Q);s.geo(new T.CylinderGeometry(.2,.2,.03,12),g*.905,1.74,-2.02,1,1,1,C.worn,0,0,Q)}
 const hull=s.done('Federation hull');
 const bogies=fedWheels();
 // The dome. Rows run up the casting; a spot on it is an angle and a distance up that line.
 s=ssfKit(63);
 const rows=[[.05,1.06],[.1,1.15],[.24,1.17],[.42,1.1],[.58,.96],[.71,.76],[.8,.5],[.84,.22],[.85,0]],long=[0];
 rows.forEach(([y,r],i)=>{if(i)long.push(long[i-1]+Math.hypot(y-rows[i-1][0],r-rows[i-1][1]))});
 const spot=(a,d)=>{let i=1;while(i<rows.length-1&&long[i]<d)i++;const k=(d-long[i-1])/(long[i]-long[i-1]),y=rows[i-1][0]+k*(rows[i][0]-rows[i-1][0]),r=rows[i-1][1]+k*(rows[i][1]-rows[i-1][1]);return s.P(r*.97*Math.sin(a),y,r*1.06*Math.cos(a)-.06)};
 const N=32,blue=j=>j>=7&&j<12||j>=20&&j<25;
 for(let i=1;i<rows.length;i++)for(let j=0;j<N;j++){const a=j*4*Q/N,b=(j+1)*4*Q/N;s.quad(spot(a,long[i-1]),spot(b,long[i-1]),spot(b,long[i]),spot(a,long[i]),i>1&&i<6&&blue(j)?C.cobalt:i===1?C.worn:C.steel,.96+.08*s.roll())}
 for(const g of [-1,1]){
  const mid=g*9.5*4*Q/N,rise=.52,r=.27;
  s.badge((u,v,up)=>{const d=rise+v,o=spot(mid,rise),w=Math.hypot(o.x,o.z),p=spot(mid+g*u/w,d),n=s.P(p.x*.8,.45,p.z*.8).normalize();return p.addScaledVector(n,up)},r);
  for(const j of [7,12]){const a=g*j*4*Q/N;for(let i=2;i<6;i++){const p=spot(a,long[i-1]),q=spot(a,long[i]);s.bar([p.x,p.y+.01,p.z],[q.x,q.y+.01,q.z],.035,C.worn)}}
 }
 s.turned(0,0,[[-.03,1.02],[.06,1.05]],C.dark,24);
 // Commander's cupola with its ring of vision slots, loader's hatch, aerial and lifting eyes.
 s.cupola(-.34,.66,-.3);
 s.turned(.4,.06,[[.7,.24],[.83,.24],[.85,.22,C.worn],[.87,0,C.steel]],C.worn,14);s.box(.4,.89,.06,.2,.03,.05,C.low);
 s.rod(.5,.78,-.62,.09,.2,C.low);s.rod(.5,1.45,-.62,.022,1.3,C.dark);
 for(const [x,z] of [[-.62,.5],[.62,.5],[0,-.92]])s.box(x,.68,z,.07,.11,.1,C.worn);
 s.box(0,.36,-1.32,1.1,.3,.34,C.low);s.box(0,.53,-1.32,1.14,.04,.38,C.steel);for(const x of [-.3,.3])s.box(x,.37,-1.5,.06,.3,.03,C.strap);
 // Collar the gun rides in.
 s.pipe(0,.343,.92,[[0,.38],[.18,.36],[.24,.33,C.worn],[.27,.24,C.worn]],C.low,14);
 const turret=s.done('Dome turret');
 s=ssfKit(64);
 s.pipe(0,0,0,[[-.1,.2],[.5,.2],[.54,.215,C.worn],[.6,.215,C.worn],[.62,.16],[1,.15],[1.03,.165,C.worn],[1.09,.165,C.worn],[1.1,.115],[2.14,.1],[2.18,.12,C.worn],[2.34,.19],[2.56,.19],[2.68,.13,C.worn],[2.76,.12],[2.78,.155,C.worn],[3.04,.155],[3.06,.145,C.worn],[3.06,.085,C.worn],[2.9,.08,C.black],[2.9,0,C.black]],C.steel,14);
 const gun=s.done('Long gun');
 const made={hull,bogies,turret,gun,link,single:true};ssfArmor.set('dome',made);return made
}
// Siege tank: skirted hull, a tall slab turret and a short gun as wide as a man.
function siegeArmor(link){
 if(ssfArmor.has('siege'))return ssfArmor.get('siege');
 const C=FED,Q=Math.PI/2;
 let s=ssfKit(71);
 s.hull([[.22,.8,-1.9,1.7,.13,C.low],[.66,.856,-2.25,2.2,.1,C.low],[.95,.856,-2.25,2.3,.1,C.steel],[1.48,.856,-2.2,1.35,.1,C.steel],[1.5,.83,-2.16,1.3,.1,C.steel]]);
 s.hull([[1.16,1.58,-2.1,1.3,.12,C.low],[1.42,1.56,-2.06,1.25,.12,C.steel],[1.48,1.5,-2,1.2,.12,C.worn],[1.49,1.47,-1.97,1.17,.12,C.steel]]);
 for(const x of [-.36,.36])s.slit(x,1.36,1.62,.5);
 for(const x of [-.5,.5]){s.box(x,1.02,2.29,.2,.1,.1,C.worn);s.hook(x,.86,2.31);s.box(x,1.24,1.86,.05,.05,1.05,C.worn,.51)}
 for(const x of [-.5,.5]){s.box(x,1.51,-1.75,.7,.05,.42,C.low);for(let i=0;i<4;i++)s.box(x,1.54,-1.89+i*.1,.6,.03,.035,C.dark)}
 for(let i=-4;i<=4;i++)s.box(i*.16,1.08,-2.27,.08,.34,.05,C.black);
 for(const g of [-1,1]){
  const x=g*1.27,out=g*1.66;
  // Armored noses over the front of the treads, each with a caged lamp.
  s.slab([[1.05,1.12],[1.05,1.46],[1.7,1.46],[2.2,1.16],[2.34,.86],[2.22,.72],[2.06,1.0]],x-g*.37,x+g*.37,C.steel);
  s.box(x,1.475,1.38,.76,.03,.66,C.worn);s.box(x,1.318,1.955,.77,.03,.05,C.worn,.54);s.box(x,.79,2.285,.77,.16,.035,C.worn,-.7);s.lamp(x,1.5,1.85);
  s.slab([[-1.95,1.12],[-1.95,1.44],[-2.3,1.2],[-2.38,.86],[-2.26,.72],[-2.1,1]],x-g*.37,x+g*.37,C.steel);
  // Six hanging plates with straps across the gaps.
  for(let i=0;i<6;i++){const z=1.46-i*.63,w=.3;s.slab(i?[[z-w,.5],[z-w,1.34],[z+w,1.34],[z+w,.5]]:[[z-w,.5],[z-w,1.34],[z+w-.12,1.34],[z+w,1.18],[z+w,.72],[z+w-.2,.5]],out,out+g*.06,i%2?C.steel:C.lite,C.worn);s.rod(out+g*.07,1.24,z-.16,.05,.03,C.worn,0,0,Q);s.rod(out+g*.07,.62,z+.06,.05,.03,C.worn,0,0,Q)}
  for(let i=0;i<5;i++)for(const y of [.66,1.2])s.box(out+g*.065,y,1.145-i*.63,.05,.17,.13,C.worn);
  for(let i=0;i<4;i++)s.box(out+g*.01,1.38,1.3-i*.95,.16,.11,.12,C.worn)
 }
 const hull=s.done('Siege hull');
 s=ssfKit(73);
 s.turned(0,0,[[-.03,1.02],[.07,1.05]],C.dark,24);
 const rows=[[.05,1.07,-1.36,.98,.26,C.low],[.12,1.19,-1.46,1.08,.3,C.worn],[.15,1.2,-1.47,1.08,.3,C.worn],[.8,1,-1.3,.72,.26,C.steel],[1,.8,-1.1,.46,.2,C.lite],[1.02,.77,-1.07,.43,.2,C.steel]];s.hull(rows);
 // The cobalt panel and its badge, flat on each sloping cheek.
 for(const g of [-1,1]){
  const on=(z,y,up=0)=>{const k=(y-.15)/.65;return s.P(g*(1.2-.2*k+up),y+up*.3,z)},side=(a,b,c,d,t)=>g>0?s.quad(a,b,c,d,t):s.quad(d,c,b,a,t);
  side(on(-.1,.17,.012),on(-1.12,.17,.012),on(-1.02,.79,.012),on(-.18,.79,.012),C.cobalt);
  for(const [a,b] of [[-.1,-.18],[-1.12,-1.02]]){const p=on(a,.17,.012),q=on(b,.79,.012);s.bar([p.x,p.y,p.z],[q.x,q.y,q.z],.035,C.worn)}
  s.badge((u,v,up)=>on(-.6-g*u,.47+v,up+.014),.27);
  for(const z of [.1,.62])s.box(g*1.12,.5,z,.05,.1,.08,C.worn);
  // Lifting rings.
  for(const z of [.42,-.95]){const a=[0,1,2,3,4,5,6].map(i=>[g*.72,1.06+.09*Math.sin(i*Q/1.5),z+.09*Math.cos(i*Q/1.5)]);for(let i=1;i<7;i++)s.bar(a[i-1],a[i],.045,C.worn)}
 }
 s.cupola(-.3,1,-.3,1.1);s.box(.36,1.05,-.25,.42,.07,.42,C.low);s.box(.36,1.1,-.25,.36,.04,.36,C.steel);s.slit(.36,1.08,.12);
 s.rod(.6,1.1,-.85,.09,.2,C.low);s.rod(.6,1.65,-.85,.022,1,C.dark);
 // Kit strapped on behind.
 s.box(0,.3,-1.62,1.5,.07,.5,C.low);for(const [y,z,r,c] of [[.5,-1.62,.19,C.canvas],[.8,-1.5,.15,C.low]]){s.geo(new T.CylinderGeometry(r,r,1.35,10),0,y,z,1,1,1,c,0,0,Q);for(const x of [-.42,0,.42])s.geo(new T.CylinderGeometry(r+.012,r+.012,.06,10),x,y,z,1,1,1,C.strap,0,0,Q)}
 // The square frame the gun rides in.
 s.box(0,.343,.98,1.04,.78,.34,C.low);for(const g of [-1,1]){s.box(g*.5,.343,1.14,.1,.84,.14,C.worn);s.box(0,.343+g*.38,1.14,1.1,.1,.14,C.worn)}
 const turret=s.done('Siege turret');
 s=ssfKit(74);
 s.pipe(0,0,0,[[-.2,.34],[.28,.34],[.3,.37,C.worn],[.38,.37,C.worn],[.4,.31],[1.02,.29],[1.04,.35,C.worn],[1.3,.35],[1.33,.33,C.worn],[1.33,.24,C.worn],[.9,.23,C.black],[.9,0,C.black]],C.steel,18);
 const gun=s.done('Siege gun');
 const made={hull,bogies:fedWheels(),turret,gun,link,single:true,tip:1.34};ssfArmor.set('siege',made);return made
}
// Slow, thick and heavy-handed: one shell that wrecks a building's front, then a long wait.
const SIEGE={id:'Siege Tank',tag:'SIEGE',own:true,shoot:()=>false,speed:2.3,turn:1.1,swing:.6,range:18,hit:1.3,armor:208,reach:4,wait:10,loud:1.3,thin:.7};
function siegeTank(u){return Object.assign(u,{kind:{...SIEGE},hp:620,max:620})}

// ---- Eight-wheeled carrier. Troops ride inside (u.cargo, a list of roles) until unloadCarrier lets them out.
const CARRIER={id:'Troop Carrier',tag:'APC',own:true,shoot:(u,t)=>spray50(u,t),speed:6.5,turn:2.2,swing:2.6,range:13.5,dip:.5,thin:2,power:[14,4],wide:1.7,tall:1.4};
function carrierArmor(){
 if(ssfArmor.has('carrier'))return ssfArmor.get('carrier');
 const C=FED,Q=Math.PI/2;
 let s=ssfKit(81);
 // Cross sections from tail to nose: [z, floor, its half width, belt, its half width, roof, its half width].
 const ribs=[[-2.72,1,.66,1.3,1.06,1.72,.72],[-2.2,.64,.78,1.26,1.27,2.02,.82],[1.2,.64,.78,1.26,1.27,2.02,.82],[2.02,.76,.72,1.22,1.2,1.46,.94],[2.68,1.02,.5,1.16,.92,1.22,.84]];
 s.loft(ribs.map(([z,a,w,b,v,c,t])=>[[-t,c],[t,c],[v,b],[w,a],[-w,a],[-v,b]].map(([x,y])=>s.P(x,y,z))),(i,j)=>j===0?C.lite:j===1||j===5?C.steel:j===3?C.dark:C.low);
 // Worn edges along every fold.
 const fold=(f)=>{for(let i=1;i<ribs.length;i++)for(const g of [-1,1]){const [p,q]=[ribs[i-1],ribs[i]].map(r=>f(r,g));s.bar(p,q,.045,C.worn)}};
 fold((r,g)=>[g*r[4],r[3],r[0]]);fold((r,g)=>[g*r[6],r[5],r[0]]);
 for(const r of [ribs[1],ribs[2],ribs[3]]){s.bar([-r[6],r[5],r[0]],[r[6],r[5],r[0]],.04,C.worn);for(const g of [-1,1])s.bar([g*r[6],r[5],r[0]],[g*r[4],r[3],r[0]],.04,C.worn)}
 for(let i=0;i<7;i++)s.box(-.48+i*.16,1.5,-2.63,.09,.32,.05,C.black,.17);
 // Front: two shuttered windows, caged lamps, towing eyes.
 const tilt=Math.atan2(.56,.82);
 for(const g of [-1,1]){s.box(g*.4,1.78,1.6,.56,.05,.5,C.worn,tilt);s.box(g*.4,1.802,1.6,.46,.05,.38,C.black,tilt);s.box(g*.4,1.93,1.42,.6,.05,.16,C.steel,tilt*.4);s.lamp(g*.8,1.53,2.02);s.hook(g*.42,1.05,2.7)}
 // The leaning side wall, by height and distance along. Hatches, the cobalt panel and the grab rails sit on it.
 for(const g of [-1,1]){
  const on=(z,y,up=0)=>{const k=(y-1.26)/.76;return s.P(g*(1.27-.45*k+up),y+up*.55,z)},quad=(z0,z1,y0,y1,c,up)=>{const q=[on(z1,y0,up),on(z0,y0,up),on(z0,y1,up),on(z1,y1,up)];g>0?s.quad(...q,c):s.quad(...q.reverse(),c)};
  const line=(p,q,w,c=C.worn)=>s.bar([p.x,p.y,p.z],[q.x,q.y,q.z],w,c);
  quad(-.78,.22,1.3,2.02,C.cobalt,.012);{const q=[[.22,.825],[-.78,.825],[-.78,.5],[.22,.5]].map(([z,x])=>s.P(g*x,2.034,z));g>0?s.quad(...q,C.cobalt):s.quad(...q.reverse(),C.cobalt)}s.badge((u,v,up)=>on(-.28-g*u,1.65+v*.86,up+.016),.27);for(const z of [-.78,.22])line(on(z,1.3,.01),on(z,1.98,.01),.035);
  for(const z of [.66,-1.34]){
   quad(z-.36,z+.36,1.36,1.88,C.black,.012);
   s.box(g*1.1,1.45,z,.16,.12,.64,0x6f3f24);s.box(g*.98,1.62,z,.08,.24,.64,0x5b321d);
   for(const e of [-.38,.38])line(on(z+e,1.33,.03),on(z+e,1.9,.03),.06);for(const y of [1.33,1.9])line(on(z-.38,y,.03),on(z+.38,y,.03),.06);
   // The door folded down below its opening.
   s.box(g*1.43,1.2,z,.38,.05,.7,C.steel,0,0,-g*.75);s.box(g*1.56,1.07,z,.06,.06,.72,C.worn);s.bar([g*1.4,1.27,z-.2],[g*1.4,1.27,z+.2],.03,C.worn);for(const e of [-.33,.33])line(on(z+e,1.62,.03),s.P(g*1.5,1.13,z+e),.02,C.dark)
  }
  line(on(1.22,1.5,.07),on(1.22,1.85,.07),.04);line(on(-2.02,1.5,.07),on(-2.02,1.85,.07),.04);
  for(let i=0;i<4;i++)s.box(g*.95,.98,[1.66,.58,-.5,-1.6][i],.35,.16,.16,C.dark)
 }
 // Roof: hatches, a railed rack with its bundle, and the aerial.
 s.box(-.4,2.05,-.25,.5,.05,.5,C.steel);s.box(.4,2.05,-.25,.5,.05,.5,C.steel);for(const g of [-1,1])s.box(g*.4,2.09,-.25,.22,.03,.05,C.worn);
 for(const g of [-1,1]){s.bar([g*.7,2.26,-.85],[g*.7,2.26,-2.1],.04,C.worn);for(const z of [-.85,-1.47,-2.1])s.bar([g*.7,2,z],[g*.7,2.26,z],.035,C.worn)}for(const z of [-.85,-2.1])s.bar([-.7,2.26,z],[.7,2.26,z],.04,C.worn);
 s.box(0,2.2,-1.48,1.16,.3,1,C.canvas);s.box(0,2.37,-1.48,1,.1,.84,C.canvas);for(const z of [-1.75,-1.2]){s.box(0,2.2,z,1.19,.33,.08,C.strap);s.box(0,2.385,z,1.03,.11,.08,C.strap)}
 s.rod(-.62,2.1,-.62,.1,.2,C.low);s.rod(-.62,2.75,-.62,.024,1.2,C.dark);
 const hull=s.done('Carrier hull');
 // One wheel, turned about for the other side: a fat ribbed tire and a dished hub.
 s=ssfKit(82);const tire=new T.CylinderGeometry(1,1,1,18),ring=(r,w,x,c)=>s.geo(tire,x,0,0,r,w,r,c,0,0,Q);
 ring(.46,.36,0,0x3a332c);for(let i=0;i<16;i++){const a=i*Q/4;for(const d of [-.1,.1])s.box(d,.475*Math.cos(a+d*.9),.475*Math.sin(a+d*.9),.17,.06,.1,0x4c4238,a+d*.9)}
 for(const e of [-1,1]){ring(.29,.03,e*.175,C.worn);ring(.25,.03,e*.185,C.low);ring(.13,.1,e*.19,C.steel);ring(.06,.1,e*.22,C.worn);for(let i=0;i<6;i++){const a=i*Q*2/3;s.rod(e*.205,.19*Math.cos(a),.19*Math.sin(a),.045,.03,C.worn,0,0,Q)}}
 const wheel=s.done('Carrier wheel');
 s=ssfKit(83);
 s.turned(0,0,[[0,.68],[.16,.68],[.18,.65,C.worn],[.5,.38],[.54,.35,C.worn],[.56,0,C.steel]],C.steel,16);s.turned(-.02,-.05,[[.54,.17],[.62,.17],[.64,.14,C.worn],[.66,0,C.steel]],C.steel,12);
 for(let i=0;i<10;i++){const a=i*Q*.4+.3;s.box(.66*Math.sin(a),.09,.66*Math.cos(a),.2,.07,.06,C.black,0,a)}
 const turret=s.done('Carrier turret');
 s=ssfKit(84);s.box(0,0,.02,.22,.24,.34,C.low);s.box(0,.13,.02,.24,.03,.36,C.worn);
 s.pipe(0,0,.18,[[0,.085],[.1,.085],[.12,.07,C.worn],[.14,.06],[.62,.06],[.64,.045],[.92,.045],[.94,.065,C.worn],[1.06,.065],[1.07,.03,C.black],[1,0,C.black]],C.low,10);for(let i=0;i<5;i++)for(let j=0;j<5;j++){const a=j*Q*.8+i*.5;s.box(.06*Math.sin(a),.06*Math.cos(a),.4+i*.09,.03,.03,.045,C.black,0,0,-a)}
 const gun=s.done('Carrier gun');
 const made={hull,wheel,turret,gun};ssfArmor.set('carrier',made);return made
}
function spawnCarrier(x,z){
 const made=carrierArmor(),root=new T.Group(),model=new T.Group(),body=new T.Group(),turret=new T.Group(),cradle=new T.Group(),slide=new T.Group(),tip=new T.Object3D(),mag=new T.Object3D(),tracks=[],o=new T.Object3D();
 // armorHit tests the first child of the model, the body and the turret. Each row of wheels is a track.
 for(const g of [1,-1]){
  const row=new T.InstancedMesh(made.wheel.geometry,made.wheel.material,4);row.castShadow=row.receiveShadow=true;row.frustumCulled=false;row.position.set(g*1.08,.5,0);row.distance=0;
  row.roll=()=>{[1.66,.58,-.5,-1.6].forEach((d,i)=>{o.position.set(0,0,d);o.rotation.set(row.distance/.5%(2*Math.PI),i<2?root.userData.lock*(i?.55:1)||0:0,0,'YXZ');o.updateMatrix();row.setMatrixAt(i,o.matrix)});row.instanceMatrix.needsUpdate=true};
  row.roll();tracks.push(row);model.add(row)
 }
 model.add(body);body.add(made.hull.clone(),turret);turret.position.set(0,2.02,.72);turret.add(made.turret.clone(),cradle);cradle.position.set(0,.27,.44);cradle.add(slide);slide.position.z=-.09;slide.add(made.gun.clone(),tip,mag);tip.position.z=1.28;mag.position.set(-.1,.05,.1);
 root.add(model);scene.add(root);root.position.copy(groundV(x,z));
 const u=tankUnit({root,model,body,tracks,turret,cradle,guns:[tip],rise:2.02},true,0x2776e4);
 return Object.assign(u,{kind:{...CARRIER},mag,hp:300,max:300,cargo:[]})
}
// Everybody out: they step down beside the hull, two doors a side. Returns the men.
function unloadCarrier(u){
 const a=u.root.rotation.y,out=u.cargo.splice(0).map((role,i)=>{
  const s=i%2?-1:1,d=[.66,-1.34,-.3,1.6][(i>>1)%4],r=2+.7*(i>>3),e=fieldUnit(role,u.p.x+s*r*Math.cos(a)+d*Math.sin(a),u.p.z-s*r*Math.sin(a)+d*Math.cos(a),true,a+s*Math.PI/2);e.post=false;return e
 });
 if(out.length)report('gate',u.p,'',.8);return out
}

// ---- Attack helicopter. It flies over everything, so it steers itself and never joins the traffic on the ground.
// It circles whoever it is after, with a chin gun and a salvo of rockets for armor and buildings.
// u.seek() says where to look for work. Shells burst on the ground beneath it without reaching it.
const HELI={id:'Attack Helicopter',tag:'HELI',own:true,speed:8.5,swing:3,range:14,dip:1.1,power:[11,3],rocket:[70,45],wait:10,high:5.4,tall:6.9,top:9.4,wide:2,
 shoot(u,t){
  if(t.tank&&clock>=(u.salvo||0)){
   u.pod=(u.pod||0)+1;const tip=u.pods[u.pod%2],a=tip.getWorldPosition(V(0,0)),aim=t.p.clone().addScaledVector(Y,t.aimHeight??(t.tank?tk(.92):1)),dir=aim.sub(a).normalize();
   dir.x+=(rand()-.5)*.05;dir.z+=(rand()-.5)*.05;dir.normalize();
   const m=prop(a.x,a.z,a.y,.1,.1,.36,iron,pole);m.scale.set(.1,.36,.1);m.lookAt(a.clone().add(dir));m.rotateX(Math.PI/2);
   shots.push({m,u,forced:u.forced,v:dir.multiplyScalar(30),ttl:(unitRange(u)+4)/30,rocket:true,power:u.kind.rocket});barrelSmoke(a,dir.clone().normalize());report('grenade',a);
   u.salvo=u.pod%4?0:clock+u.kind.wait;u.cd=.22;return true
  }
  return spray50(u,t)
 },
 fly(u,dt){
  const F=u.flight??={v:V(0,0),side:1,look:0,sway:rand()*6},k=u.kind;u.cd-=dt;
  if(clock>=F.look||F.t&&!alive(F.t)){
   F.look=clock+.5;
   F.t=u.holdFire||u.absorbed?null:units.filter(o=>alive(o)&&o.enemy!==u.enemy&&!o.lost&&!(o.dummy&&o.kind&&!o.kind.structure)&&D(u.p,o.p)<k.range).sort((a,b)=>D(a.p,u.p)+plainWalls(a)-D(b.p,u.p)-plainWalls(b))[0]||null
  }
  const t=u.aware=F.t,to=t?.p||u.seek?.();let want=V(0,0);
  if(to){
   // Round the target at nine metres, a little ahead of where it is now. Turns back at the edge of the map.
   const a=Math.atan2(u.p.x-to.x,u.p.z-to.z)+(t?.42*F.side:0),goal=groundV(to.x+9*Math.sin(a),to.z+9*Math.cos(a));if(t&&outOfPlay(goal)>-2&&clock>(F.turned||0)){F.side*=-1;F.turned=clock+3}
   want=goal.sub(u.p).setY(0);const d=want.length();if(d)want.setLength(Math.min(t?3.6:k.speed,d*.9))
  }
  const push=want.sub(F.v),most=dt*5;if(push.length()>most)push.setLength(most);F.v.add(push);u.p.addScaledVector(F.v,dt);u.p.y=heightAt(u.p.x,u.p.z);u.moving=F.v.length()>.3;
  const yaw=t?Math.atan2(t.p.x-u.p.x,t.p.z-u.p.z):F.v.length()>.6?Math.atan2(F.v.x,F.v.z):u.root.rotation.y;
  u.root.rotation.y+=clamp(wrap(yaw-u.root.rotation.y),-dt*1.7,dt*1.7);
  // restHull() adds base to the ground's height, so the shared aiming code works from up here.
  u.rest=null;u.base=(u.base??0)+clamp(k.high-(u.base??0),-dt*3,dt*3);tankPose(u,t,dt);
  const s=Math.sin(u.root.rotation.y),c=Math.cos(u.root.rotation.y),w=F.sway+clock;
  u.model.position.y+=.12*Math.sin(w*1.3);u.model.rotation.set(.045*(F.v.x*s+F.v.z*c)+.02*Math.sin(w),0,-.05*(F.v.x*c-F.v.z*s)+.03*Math.sin(w*.7));
  u.rotor.rotation.y+=dt*23;u.tail.rotation.x+=dt*37;rotorBeat(u,clock,.8*clamp(1-Math.hypot(u.p.x-focus.x,u.p.z-focus.z)/38,0,1))
 },
 // Shot down: it spins to the ground and burns there as any wreck does. True while it is still falling.
 fall(u,w){
  if(w.down)return false;
  const last=1.3,t=w.settled?last:clock-w.at,k=Math.min(1,t/last);w.yaw0??=u.root.rotation.y;
  if(k<1){u.model.position.y=(u.base||0)*(1-k*k);u.model.rotation.set(.22*k,0,w.sign*.4*k);u.root.rotation.y=w.yaw0+w.sign*4.4*k*k;u.rotor.rotation.y=clock*17;return true}
  w.down=true;u.base=0;u.model.position.y=-.12;w.slope.set(.07,0,w.sign*.16);w.posed=null;u.rotor.rotation.set(.1,1,.07);
  if(!w.settled){explosion(u.p.clone().setY(u.p.y+.6),true,u.station);report('blast',u.p)}return false
 }
};
function heliArmor(){
 if(ssfArmor.has('heli'))return ssfArmor.get('heli');
 const C=FED,Q=Math.PI/2,GLASS=0x3c2c26;
 let s=ssfKit(91);
 // Ribs from tail to nose: [z, belly, top, half width].
 const ribs=[[-5.1,1.78,2.12,.15],[-4.1,1.66,2.12,.2],[-3.5,1.58,2.12,.24],[-2.5,1.3,2.16,.4],[-1.5,.92,2.3,.66],[-.7,.74,2.36,.8],[.7,.72,2.2,.8],[1.75,.76,1.78,.68],[2.6,.86,1.46,.5],[3.05,1,1.28,.26]],fold=[];
 const rings=ribs.map(([z,a,b,w])=>{const h=b-a,r=[[-w*.55,b],[w*.55,b],[w,b-h*.3],[w,a+h*.3],[w*.6,a],[-w*.6,a],[-w,a+h*.3],[-w,b-h*.3]].map(([x,y])=>s.P(x,y,z));fold.push(r);return r});
 s.loft(rings,(i,j)=>i===2?C.cobalt:j===0?C.lite:j===4?C.low:C.steel);
 for(let i=4;i<fold.length;i++)for(const j of [2,3,6,7])s.bar(fold[i-1][j].toArray(),fold[i][j].toArray(),.035,C.worn);
 for(const i of [2,3,5,6,7,8])for(let j=0;j<8;j++)s.bar(fold[i][j].toArray(),fold[i][(j+1)%8].toArray(),.03,C.worn);
 // Two stepped cockpits. Rows: [z, foot, its half width, top, its half width].
 for(const rows of [[[2.72,1.42,.42,1.46,.36],[2.2,1.55,.52,1.98,.3],[1.5,1.7,.56,2.12,.32],[1.3,1.8,.56,2.1,.32]],[[1.42,1.85,.56,2.02,.36],[.9,2,.58,2.56,.32],[.1,2.1,.6,2.66,.34],[-.35,2.2,.56,2.4,.34]]]){
  const R=rows.map(([z,a,w,b,v])=>[[-v,b],[v,b],[w,a],[-w,a]].map(([x,y])=>s.P(x,y,z))).reverse();s.loft(R,GLASS);
  for(let i=0;i<4;i++){for(const j of [0,1,2,3])if(i)s.bar(R[i-1][j].toArray(),R[i][j].toArray(),.05,C.worn);for(const [p,q] of [[0,1],[1,2],[3,0]])s.bar(R[i][p].toArray(),R[i][q].toArray(),.05,C.worn)}
 }
 for(const g of [-1,1]){
  // Cobalt panel with the badge, flat on the widest part of the side.
  const x=g*.815,q=[[.68,1.2],[-.5,1.2],[-.5,1.88],[.68,1.88]].map(([z,y])=>s.P(x,y,z));g>0?s.quad(...q,C.cobalt):s.quad(...q.reverse(),C.cobalt);s.badge((u,v,up)=>s.P(x+g*up,1.54+v,(.16)-g*u),.27);
  // Engine pods, stub wings and the rocket pods under them.
  s.pipe(g*.74,2.34,-1.5,[[0,0],[0,.2,C.black],[.02,.27,C.worn],[.5,.34],[1.5,.36],[1.55,.38,C.worn],[1.68,.37,C.worn],[1.68,.28,C.worn],[1.3,.24,C.black],[1.3,0,C.black]],C.steel,14);s.pipe(g*.74,2.34,-.7,[[0,.36],[0,.375],[.07,.375],[.07,.36]],C.worn,14);s.box(g*.45,2.25,-.6,.5,.3,1.1,C.low);
  s.slab([[-1.2,1.26],[-1.15,1.42],[-.35,1.46],[-.15,1.36],[-.35,1.28]],g*.5,g*2.25,C.steel,C.lite);s.box(g*2.27,1.36,-.67,.08,.26,1.15,C.worn);
  s.pipe(g*1.72,1.02,-1.3,[[0,0],[0,.18],[.12,.27],[1.15,.27],[1.17,.285,C.worn],[1.27,.285,C.worn],[1.27,.01,C.low]],C.steel,12);s.box(g*1.72,1.27,-.7,.1,.14,.5,C.low);
  for(let i=0;i<7;i++){const a=i*Q*2/3,r=i<6?.17:0;s.pipe(g*1.72+r*Math.sin(a),1.02+r*Math.cos(a),-.03,[[0,.058],[.006,.058],[.006,0]],C.black,8)}
  // Landing gear.
  s.bar([g*.5,.85,.5],[g*1.02,.3,.2],.1,C.low);s.bar([g*.55,.85,-.3],[g*1.02,.34,.14],.07,C.worn);for(const [r,w,o,c] of [[.3,.2,0,C.dark],[.17,.22,.01,C.steel],[.08,.26,.01,C.worn]])s.geo(new T.CylinderGeometry(r,r,w,14),g*(1.16+o),.3,.18,1,1,1,c,0,0,Q);
  for(const [r,w,c] of [[.21,.1,C.dark],[.1,.13,C.worn]])s.geo(new T.CylinderGeometry(r,r,w,12),g*.1,.21,1.75,1,1,1,c,0,0,Q);
  s.slab([[-4.95,1.95],[-4.85,2],[-4.45,2],[-4.3,1.93]],g*.14,g*.95,C.worn,C.steel)
 }
 s.bar([0,.85,1.7],[0,.22,1.75],.09,C.low);
 // Fin, its lower half, and the mast.
 s.slab([[-4.35,2.08],[-5.15,3.3],[-5.6,3.34],[-5.2,1.85]],-.07,.07,C.steel,C.worn);s.slab([[-5.2,1.9],[-5.55,1.2],[-5.3,1.2],[-4.6,1.8]],-.05,.05,C.steel,C.worn);s.geo(new T.CylinderGeometry(.13,.13,.3,10),.12,3.06,-5.25,1,1,1,C.low,0,0,Q);
 s.turned(0,-.35,[[2.3,.34],[2.5,.3],[2.52,.33,C.worn],[2.6,.33,C.worn],[2.62,.16],[3,.14]],C.low,14);
 const hull=s.done('Helicopter hull');
 const blade=(s,n,r,w,y,tip)=>{for(let i=0;i<n;i++){const a=i*4*Q/n+.4,f=(d,e)=>{const p=s.P(d*Math.sin(a)+e*Math.cos(a),y-.0045*d*d,d*Math.cos(a)-e*Math.sin(a));return p};
   s.bar([0,y,0],f(.9,0).toArray(),.1,C.low);const sec=[.7,1.2,r*.9,r].map(d=>[[-w,.0],[-w*.3,.035],[w,0],[-w*.3,-.03]].map(([e,h])=>f(d,e).add(s.P(0,h,0))));
   for(let j=1;j<4;j++)for(let m=0;m<4;m++){const o=(m+1)%4,c=j===3?C.gold:tip;s.quad(sec[j-1][m],sec[j][m],sec[j][o],sec[j-1][o],c);s.quad(sec[j-1][o],sec[j][o],sec[j][m],sec[j-1][m],c)}}};
 s=ssfKit(92);blade(s,4,4.1,.19,0,C.low);s.turned(0,0,[[-.14,.17],[-.06,.3,C.worn],[.06,.3,C.worn],[.14,.22],[.2,0]],C.steel,14);const rotor=s.done('Helicopter rotor');
 s=ssfKit(93);for(let i=0;i<4;i++){const a=i*Q+.5;s.box(0,.45*Math.cos(a),.45*Math.sin(a),.03,.72,.14,C.low,a);s.box(0,.83*Math.cos(a),.83*Math.sin(a),.032,.12,.14,C.gold,a)}s.geo(new T.CylinderGeometry(.1,.1,.16,10),0,0,0,1,1,1,C.worn,0,0,Q);const tail=s.done('Tail rotor');
 s=ssfKit(94);s.turned(0,0,[[-.16,.2],[0,.25],[.1,.25,C.worn],[.12,0]],C.low,12);const turret=s.done('Chin turret');
 s=ssfKit(95);s.pipe(0,0,-.2,[[0,0],[0,.14],[.4,.17],[.42,.13,C.worn]],C.steel,10);for(let i=0;i<5;i++){const a=i*Q*.8;s.pipe(.07*Math.sin(a),.07*Math.cos(a),.2,[[0,.03],[.72,.03],[.72,0,C.black]],C.dark,6)}for(const z of [.5,.82])s.pipe(0,0,z,[[0,0],[0,.115],[.06,.115],[.06,0]],C.worn,10);const gun=s.done('Chin gun');
 const made={hull,rotor,tail,turret,gun};ssfArmor.set('heli',made);return made
}
function spawnHeli(x,z){
 const made=heliArmor(),root=new T.Group(),model=new T.Group(),body=new T.Group(),turret=new T.Group(),cradle=new T.Group(),slide=new T.Group(),tip=new T.Object3D(),mag=new T.Object3D(),put=(m,p,...at)=>{const o=m.clone();o.position.set(...at);p.add(o);return o};
 // armorHit tests the first child of the model, the body and the turret.
 const rotor=put(made.rotor,model,0,3.08,-.35);model.add(body);put(made.hull,body,0,0,0);body.add(turret);turret.position.set(0,.74,2.3);put(made.turret,turret,0,0,0);turret.add(cradle);cradle.position.set(0,-.14,.1);cradle.add(slide);slide.position.z=-.09;put(made.gun,slide,0,0,0);slide.add(tip,mag);tip.position.z=.95;
 const tail=put(made.tail,body,.3,3.06,-5.25),pods=[-1,1].map(g=>{const p=new T.Object3D();p.position.set(g*1.72,1.02,.15);body.add(p);return p});
 root.add(model);scene.add(root);root.position.copy(groundV(x,z));
 const u=tankUnit({root,model,body,tracks:[],turret,cradle,guns:[tip],rise:.74},true,0x2776e4);
 return Object.assign(u,{kind:{...HELI},mag,rotor,tail,pods,hp:520,max:520,base:HELI.high,aimHeight:HELI.high+1.45})
}
