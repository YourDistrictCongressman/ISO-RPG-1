'use strict';
// The Federation's own armor. behemoth() builds an enemy tank from these parts in place of its own, in
// the same units and on the same treads, so size, clearances, wrecks and crushing work as on a Behemoth.
const FED={steel:0x62616a,lite:0x77757c,low:0x45444b,worn:0x86705a,dark:0x2b2a2e,black:0x141417,cobalt:0x1f46c8,gold:0xe9ad35,canvas:0x6b6443,strap:0x6a4326,log:0x8a5a30,glass:0xffdf9a};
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
