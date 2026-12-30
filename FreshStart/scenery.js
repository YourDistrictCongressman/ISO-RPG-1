'use strict';
// Shared scenery kit: planting, stone, buildings, vehicles, tanks and pipework.
// Shapes here use x, y (up), z and width, height, depth. Everything in one
// sculpt becomes a single flat-shaded mesh with its colors in the vertices.
const sceneryRandom=seed=>{let s=Math.abs(Math.round(seed*7919))%2147483646+1;return ()=>((s=s*16807%2147483647)/2147483647)};
let sceneryPaint;
function plantPaint(){return sceneryPaint??=new T.MeshStandardMaterial({vertexColors:true,roughness:.9,side:T.DoubleSide})}
function sculpt(seed=1){
 const pos=[],rgb=[],roll=sceneryRandom(seed),q=new T.Quaternion(),e=new T.Euler(),m=new T.Matrix4();
 const palette=new Map(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
 const linear=color=>{if(!palette.has(color))palette.set(color,new T.Color(color).convertSRGBToLinear());return palette.get(color)};
 const s={roll,
  tri(p,o,r,color,shade=1){
   const k=linear(color);
   for(const v of [p,o,r]){pos.push(v.x,v.y,v.z);rgb.push(k.r*shade,k.g*shade,k.b*shade)}
  },
  quad(p,o,r,t,color,shade=1){s.tri(p,o,r,color,shade);s.tri(p,r,t,color,shade)},
  // Paint is a color, or a function of the face center and normal.
  geo(g,x,y,z,w,h,d,color,rx=0,ry=0,rz=0,vary=.05){
   m.compose(new T.Vector3(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),new T.Vector3(w,h,d));
   const p=g.attributes.position,ids=g.index?.array,n=ids?ids.length:p.count;
   for(let i=0;i<n;i+=3){
    const [A,B,C]=[a,b,c].map((v,j)=>v.fromBufferAttribute(p,ids?ids[i+j]:i+j).applyMatrix4(m).clone());
    s.tri(A,B,C,typeof color==='function'?color(A.clone().add(B).add(C).multiplyScalar(1/3),B.clone().sub(A).cross(C.clone().sub(A)).normalize()):color,1-vary+vary*2*roll())
   }
   return s
  },
  box(x,y,z,w,h,d,color,rx,ry,rz){return s.geo(sceneryBox,x,y,z,w,h,d,color,rx,ry,rz,.025)},
  rod(x,y,z,w,h,color,rx,ry,rz){return s.geo(sceneryRod,x,y,z,w,h,w,color,rx,ry,rz,.03)},
  // A round bar from one point to another.
  bar(p,o,w,color){
   const v=new T.Vector3(o[0]-p[0],o[1]-p[1],o[2]-p[2]),l=v.length();
   const r=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));
   return s.geo(sceneryRod,(p[0]+o[0])/2,(p[1]+o[1])/2,(p[2]+o[2])/2,w,l,w,color,r.x,r.y,r.z,.03)
  },
  // Join rings of matching point counts, then close the ends if asked.
  loft(rings,color,cap=true,vary=.03){
   for(let i=1;i<rings.length;i++)for(let j=0,n=rings[i].length;j<n;j++){
    const k=(j+1)%n,tone=typeof color==='function'?color(i,j):color;
    if(tone==null)continue;
    s.quad(rings[i-1][j],rings[i][j],rings[i][k],rings[i-1][k],tone,1-vary+2*vary*roll())
   }
   if(cap)for(const [ring,flip] of [[rings[0],false],[rings.at(-1),true]]){
    const mid=ring.reduce((v,p)=>v.add(p),new T.Vector3()).multiplyScalar(1/ring.length);
    ring.forEach((p,j)=>{const o=ring[(j+1)%ring.length],tone=typeof color==='function'?color(flip?rings.length:0,j)??color(1,j):color;s.tri(mid,flip?o:p,flip?p:o,tone)})
   }
   return s
  },
  // Turned shape around a vertical axis. Rows are [height, radius, color].
  turned(x,z,rows,color,n=16){
   const rings=rows.map(([y,r])=>Array.from({length:n},(_,j)=>new T.Vector3(x+r*Math.sin(j*2*Math.PI/n),y,z+r*Math.cos(j*2*Math.PI/n))));
   for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
    const k=(j+1)%n;s.quad(rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j],rows[i][2]??color,.97+.06*roll())
   }
   return s
  },
  get count(){return pos.length/3},
  build(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   g.computeVertexNormals();return g
  },
  mesh(parent=scene){
   plantPaint();
   const o=new T.Mesh(s.build(),sceneryPaint);o.castShadow=o.receiveShadow=true;parent.add(o);return o
  }
 };
 return s
}
const sceneryBox=new THREE.BoxGeometry(),sceneryRod=new THREE.CylinderGeometry(.5,.5,1,8),sceneryBall=new THREE.IcosahedronGeometry(1,1),sceneryStone=new THREE.IcosahedronGeometry(1,2);
// Leaves catch light on their upper faces and fall into shade underneath.
const leafTone=tones=>(p,n)=>tones[n.y>.55?2:n.y>-.1?1:0];
function leafBall(s,x,y,z,r,tones,flat=.82){
 const g=sceneryBall.clone(),p=g.attributes.position,seen=new Map();
 for(let i=0;i<p.count;i++){
  const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(2)).join();
  if(!seen.has(key))seen.set(key,.8+.36*s.roll());
  const k=seen.get(key);p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k)
 }
 s.geo(g,x,y,z,r,r*flat,r,leafTone(tones),0,s.roll()*6,0,.08)
}
const plantForms={
 // Heights are one metre. Instances scale them up.
 pine(s,v){
  const tones=[[0x23402f,0x35593b,0x4f7547],[0x29473a,0x3e6347,0x5c8052],[0x2f4a30,0x4a6b3c,0x71894a]][v%3];
  s.turned(0,0,[[0,.044],[.06,.031],[.3,.026],[.8,.008]],0x5f432e,7);
  const tiers=6;
  for(let j=0;j<tiers;j++){
   const y=.17+j*.128,r=(.225-.032*j)*(.92+.16*s.roll()),h=.21-.012*j,n=11,turn=s.roll()*6;
   const tip=new T.Vector3(.012*(s.roll()-.5),y+h,.012*(s.roll()-.5));
   const ring=Array.from({length:n*2},(_,i)=>{
    const a=turn+i*Math.PI/n,k=i%2?.7:1,w=r*k*(.9+.2*s.roll());
    return new T.Vector3(w*Math.sin(a),y-(i%2?-.012:.024)-.02*s.roll(),w*Math.cos(a))
   });
   ring.forEach((p,i)=>{
    const o=ring[(i+1)%ring.length],mid=p.clone().lerp(o,.5).lerp(tip,.45);
    s.tri(p,o,mid,tones[1],.94+.14*s.roll());s.tri(p,mid,tip,tones[2],.86+.16*s.roll());s.tri(o,tip,mid,tones[2],.8+.16*s.roll());
    s.tri(new T.Vector3(0,y+.03,0),o,p,tones[0],.9)
   })
  }
 },
 // Old growth. The trunk is bare for the first third and the crown stays narrow, so men
 // walking underneath are not lost in the branches.
 giant(s,v){
  const tones=[[0x203b2c,0x315239,0x4a6e44],[0x264336,0x3a5c42,0x55774d],[0x2c4530,0x456339,0x688044]][v%3],bark=[0x6b4632,0x74503a,0x5f4331][v%3];
  s.turned(0,0,[[0,.056],[.018,.043],[.07,.034],[.3,.029],[.62,.019],[.93,.004]],bark,9);
  for(let i=0;i<5;i++){const a=i*1.26+v;s.bar([.03*Math.sin(a),.035,.03*Math.cos(a)],[.068*Math.sin(a),-.004,.068*Math.cos(a)],.022,shadeHex(bark,.86))}
  // Dead limbs below the crown.
  for(let i=0;i<5;i++){const a=i*2.4+v,y=.17+.033*i,k=.05+.03*s.roll();s.bar([0,y,0],[k*Math.sin(a),y+.012,k*Math.cos(a)],.007,shadeHex(bark,1.15))}
  const tiers=9;
  for(let j=0;j<tiers;j++){
   const k=j/(tiers-1),y=.34+.07*j,r=(.118-.082*k**1.25)*(.82+.32*s.roll()),h=.125-.035*k,n=9,turn=s.roll()*6,ox=.014*(s.roll()-.5),oz=.014*(s.roll()-.5);
   const tip=new T.Vector3(ox*.3,y+h,oz*.3);
   const ring=Array.from({length:n*2},(_,i)=>{const a=turn+i*Math.PI/n,w=r*(i%2?.62:1)*(.82+.34*s.roll());return new T.Vector3(ox+w*Math.sin(a),y-(i%2?-.006:.02)-.014*s.roll(),oz+w*Math.cos(a))});
   ring.forEach((p,i)=>{
    const o=ring[(i+1)%ring.length],mid=p.clone().lerp(o,.5).lerp(tip,.45);
    s.tri(p,o,mid,tones[1],.92+.16*s.roll());s.tri(p,mid,tip,tones[2],.84+.18*s.roll());s.tri(o,tip,mid,tones[2],.78+.18*s.roll());
    s.tri(new T.Vector3(0,y+.02,0),o,p,tones[0],.9)
   })
  }
 },
 oak(s,v){
  const tones=[[0x3d5229,0x5f7a37,0x8b9d4b],[0x3f4a26,0x6b7434,0x9c9a4a],[0x34502f,0x55773d,0x7f9b50]][v%3];
  // Broad enough to stand behind.
  s.turned(0,0,[[0,.098],[.035,.078],[.1,.066],[.3,.06],[.42,.05],[.56,.02]],0x6a4d36,9);
  for(let i=0;i<4;i++){const a=i*1.6+v;s.bar([.05*Math.sin(a),.05,.05*Math.cos(a)],[.12*Math.sin(a),-.005,.12*Math.cos(a)],.04,0x60452f)}
  const n=7+v%3;
  for(let i=0;i<3;i++){const a=i*2.1+v;s.bar([0,.3,0],[.17*Math.sin(a),.56,.17*Math.cos(a)],.044,0x60452f)}
  leafBall(s,0,.79,0,.2,tones);
  for(let i=0;i<n;i++){
   const a=i*2.4+v,r=.12+.1*s.roll();
   leafBall(s,r*1.25*Math.sin(a),.5+.23*s.roll(),r*1.25*Math.cos(a),.13+.07*s.roll(),tones)
  }
 },
 mesquite(s,v){
  const tones=[[0x4a5528,0x737a38,0xa3a052],[0x55552c,0x80793b,0xb0a258]][v%2];
  for(let i=0;i<3;i++){
   const a=i*2.1+v*.8,x=.2*Math.sin(a),z=.2*Math.cos(a),k=.05*Math.sin(a+1);
   s.bar([.02*Math.sin(a),0,.02*Math.cos(a)],[x*.45+k,.26,z*.45],.075,0x5b4230);s.bar([x*.45+k,.25,z*.45],[x*1.25,.56,z*1.25],.032,0x674b35);
   for(let j=0;j<4;j++)leafBall(s,x*1.3+.24*(s.roll()-.5),.6+.24*s.roll(),z*1.3+.24*(s.roll()-.5),.12+.06*s.roll(),tones,.5)
  }
  leafBall(s,0,.84,0,.17,tones,.55)
 },
 bush(s,v){
  const tones=[[0x34502c,0x55753a,0x81964a],[0x3a5632,0x5f8145,0x92a75a],[0x48542b,0x717b38,0x9f9c4c]][v%3];
  for(let i=0;i<6;i++){
   const a=i*2.4+v,r=i?.33:0,h=i?.36+.12*s.roll():.62;
   leafBall(s,r*Math.sin(a),h,r*Math.cos(a),i?.27+.07*s.roll():.38,tones,.92)
  }
  for(let i=0;i<9;i++){
   // Loose sprigs break up the outline.
   const a=i*2.1+v,r=.38+.2*s.roll(),y=.42+.42*s.roll();
   s.geo(leaf,r*Math.sin(a),y,r*Math.cos(a),.12,.3,.12,tones[i%3],1.1*Math.cos(a),0,-1.1*Math.sin(a),.1)
  }
  if(v===1)for(let i=0;i<16;i++){
   const a=i*2.4,r=.34+.3*s.roll(),y=.5+.36*s.roll();
   s.geo(sceneryBall,r*Math.sin(a),y,r*Math.cos(a),.036,.036,.036,i%3?0xf4d6de:0xd9718c,0,0,0,.05)
  }
 },
 scrub(s,v){
  const tones=[[0x5f5b35,0x89814a,0xb5a865],[0x4f5a39,0x78824f,0xa4a76c]][v%2];
  for(let i=0;i<17;i++){
   const a=i*2.4+v,r=.1+.2*s.roll(),h=.5+.5*s.roll();
   s.geo(leaf,r*Math.sin(a)*1.6,h*.42,r*Math.cos(a)*1.6,.1,h,.1,tones[i%3],.75*Math.cos(a),0,-.75*Math.sin(a),.1)
  }
 },
 corn(s,v){
  const g=[0x55712f,0x7a9240,0xa3ad52];
  s.bar([0,0,0],[.02,.92,0],.03,g[1]);
  for(let i=0;i<8;i++){
   const a=i*2.7+v,y=.12+i*.095,l=.32-.018*i;
   const d=(k,h,w)=>[new T.Vector3(k*Math.sin(a)-w*Math.cos(a),h,k*Math.cos(a)+w*Math.sin(a)),new T.Vector3(k*Math.sin(a)+w*Math.cos(a),h,k*Math.cos(a)-w*Math.sin(a))];
   const A=d(0,y,.018),B=d(l*.55,y+.13,.03),C=d(l,y+.02,.003);
   s.quad(A[0],A[1],B[1],B[0],g[1],.9+.2*s.roll());s.quad(B[0],B[1],C[1],C[0],g[2],.9+.2*s.roll())
  }
  s.geo(leaf,.05,.5,.02,.06,.17,.06,0xd9bb58,0,0,.3);for(let i=0;i<3;i++)s.geo(leaf,.02,.97,0,.03,.17,.03,0xc9a35a,.5*Math.cos(i*2),0,.5*Math.sin(i*2))
 },
 sorghum(s,v){
  const g=[0x6b6a32,0x8f8a40,0xb39e4c];
  for(let j=0;j<3;j++){
   const x=.18*(j-1),z=.06*Math.sin(j*3+v);
   s.bar([x,0,z],[x+.02,.72,z],.024,g[1]);
   for(let i=0;i<4;i++){const a=i*2.4+j+v;s.geo(leaf,x+.09*Math.sin(a),.22+i*.11,z+.09*Math.cos(a),.05,.3,.05,g[1+i%2],1*Math.cos(a),0,-1*Math.sin(a),.1)}
   s.geo(sceneryBall,x+.02,.8,z,.05,.13,.05,j%2?0xa4552e:0xb96a35,0,0,0,.1)
  }
 },
 palm(s,v){
  let p=[0,0,0];
  for(let i=1;i<=7;i++){const o=[.018*i*i*.12*(v%2?1:-1),i*.115,.004*i];s.bar(p,o,.05-.003*i,i%2?0x8d6f4c:0x7b5f42);p=o}
  for(let i=0;i<13;i++){
   const a=i*2.4,l=.34+.07*s.roll(),lift=.16-.011*i;let last=null;
   for(let j=0;j<=4;j++){
    const k=j/4,r=l*k,y=p[1]+lift*Math.sin(k*2.2)-.2*k*k*(i>6?1.5:.8),w=.045*Math.sin(Math.PI*(.12+.82*k));
    const c=new T.Vector3(p[0]+r*Math.sin(a),y,p[2]+r*Math.cos(a)),n=new T.Vector3(Math.cos(a),0,-Math.sin(a)).multiplyScalar(w);
    const now=[c.clone().sub(n).setY(y-.02),c,c.clone().add(n).setY(y-.02)];
    if(last){s.quad(last[0],last[1],now[1],now[0],i>9?0x9a8a4a:0x4f7838,.88+.2*s.roll());s.quad(last[1],last[2],now[2],now[1],i>9?0xad9a55:0x6a9244,.88+.2*s.roll())}
    last=now
   }
  }
 },
 snag(s,v){
  s.turned(0,0,[[0,.05],[.3,.032],[.82,.012]],0x7b6652,6);
  for(let i=0;i<6;i++){const a=i*2.3+v,y=.3+i*.09,l=.26-.024*i;s.bar([0,y,0],[l*Math.sin(a),y+.15,l*Math.cos(a)],.02,0x857059);s.bar([l*.6*Math.sin(a),y+.09,l*.6*Math.cos(a)],[l*Math.sin(a+.5),y+.06,l*Math.cos(a+.5)],.01,0x8f7a63)}
 }
};
const plantShapes=new Map(),plantings=new Map();
function plantShape(kind,v){
 const key=kind+v;
 if(!plantShapes.has(key)){const s=sculpt(11+v*17+kind.length);plantForms[kind](s,v);plantShapes.set(key,s.build())}
 return plantShapes.get(key)
}
// Queue a plant for its batch. Spread is its width against its natural shape.
function plant(kind,x,z,h,spread=1,y=0){
 const k=Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1,v=Math.floor(k*3);
 const key=kind+':'+v;
 if(!plantings.has(key))plantings.set(key,[]);
 plantings.get(key).push([x,y,z,h,spread,k*40])
}
function flushPlants(parent=scene){
 plantPaint();
 const o=new T.Object3D(),tint=new T.Color(),out=[];
 for(const [key,list] of plantings){
  const [kind,v]=key.split(':'),m=new T.InstancedMesh(plantShape(kind,+v),sceneryPaint,list.length);
  list.forEach(([x,y,z,h,spread,k],i)=>{
   o.position.set(x,y-.02*h,z);o.rotation.set(.05*Math.sin(k*3),k,.05*Math.cos(k*5));o.scale.set(h*spread,h,h*spread);o.updateMatrix();m.setMatrixAt(i,o.matrix);
   const t=.88+.2*(k*7%1);m.setColorAt(i,tint.setRGB(t*(.97+.07*(k*3%1)),t,t*.96))
  });
  m.castShadow=m.receiveShadow=true;m.name='Planting '+kind;parent.add(m);out.push(...plotBatch(m,42))
 }
 plantings.clear();return out
}
// Real cover: a thicket or trunk with its own footprint.
function plantCover(kind,x,z,h,spread,w,d=w,block=1){
 plant(kind,x,z,h,spread);
 const b={x,z,w,d,h:block};blocks.push(b);return b
}
// Boulders are cut by random planes, which gives broad worn facets.
function stone(s,x,y,z,w,h,d,color,dust,detail=sceneryStone){
 const planes=Array.from({length:11},(_,i)=>{
  const u=1-2*(i+.5)/11,a=i*2.4+s.roll(),r=Math.sqrt(1-u*u);
  return [new T.Vector3(r*Math.sin(a),u,r*Math.cos(a)),.58+.36*s.roll()]
 });
 const g=detail.clone(),p=g.attributes.position,v=new T.Vector3();
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i);let k=1;
  for(const [n,l] of planes){const c=n.dot(v);if(c>.01)k=Math.min(k,l/c)}
  p.setXYZ(i,v.x*k,v.y*k,v.z*k)
 }
 const base=new T.Color(color),low=base.clone().multiplyScalar(.74).getHex(),mid=base.getHex(),top=dust??base.clone().lerp(new T.Color(0xf2d9ae),.32).getHex();
 return s.geo(g,x,y,z,w/2,h/2,d/2,(c,n)=>n.y>.72?top:c.y<y-h*.16||n.y<-.15?low:mid,.16*(s.roll()-.5),s.roll()*6,.16*(s.roll()-.5),.07)
}
// One plain boulder for pebbles, rubble and other single-colored rocks.
function cutStone(){
 const s=sculpt(23),g=new T.BufferGeometry();
 stone(s,0,0,0,1,1,1,0xffffff,undefined,sceneryBall);
 const built=s.build();g.setAttribute('position',built.attributes.position);g.setAttribute('normal',built.attributes.normal);
 g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(built.attributes.position.count*2),2));
 g.computeBoundingBox();const b=g.boundingBox,c=b.getCenter(new T.Vector3()),d=b.getSize(new T.Vector3());
 g.translate(-c.x,-c.y,-c.z);g.scale(1/d.x,1/d.y,1/d.z);return g
}
// A natural outcrop: one main rock, leaning neighbours and scree at the foot.
function outcrop(x,z,w,d,h,color,solid=true,parent=scene){
 const s=sculpt(x*3+z*7+w),g=new T.Group();g.name='Outcrop';g.position.set(x,0,z);parent.add(g);
 const long=Math.max(w,d),n=Math.max(1,Math.round(long/Math.min(w,d)*1.2));
 for(let i=0;i<n;i++){
  const k=n>1?(i/(n-1)-.5)*.62:0,a=w>=d?[k*w,(s.roll()-.5)*d*.2]:[(s.roll()-.5)*w*.2,k*d];
  const f=1-.3*Math.abs(k)-.2*s.roll();
  stone(s,a[0],h*f*.36,a[1],(w>=d?w/n*1.75:w*1.16),h*f*1.3,(w>=d?d*1.16:d/n*1.75),color)
 }
 for(let i=0;i<7+n*3;i++){
  const a=s.roll()*6.28,r=.2+.5*s.roll();
  stone(s,(w/2+.25)*Math.sin(a),r*.2,(d/2+.25)*Math.cos(a),r,r*.7,r*.9,color)
 }
 s.mesh(g);
 if(solid)blocks.push({x,z,w:w*.94,d:d*.94,h:h*.95});
 return g
}
// ---------------------------------------------------------------- Buildings
const shadeHex=(c,k)=>{const t=new T.Color(c).multiplyScalar(k);return t.setRGB(Math.min(1,t.r),Math.min(1,t.g),Math.min(1,t.b)).getHex()};
function windowUnit(s,x,y,z,w,h,face,{frame=ivory,glass=0x2b4552,shutter,sill=true,bars=1,lit}={}){
 // Face is the yaw of the outward normal: 0 front, half pi right, pi rear.
 const c=Math.cos(face),n=Math.sin(face),put=(u,v,o,ww,hh,dd,col)=>s.box(x+u*c+o*n,y+v,z-u*n+o*c,ww,hh,dd,col,0,face,0);
(s.panes??=[]).push([x,y,z,w,h,face]);
 put(0,0,.02,w+.17,h+.17,.07,frame);put(0,0,.045,w,h,.045,lit||glass);
 // Pale curtains and a slanting reflection keep the pane from reading flat.
 for(const q of [-1,1])put(q*w*.38,.02,.07,w*.2,h*.92,.012,lit?0xffe3a4:0x8f9c94);
 put(-w*.05,h*.2,.074,w*.4,h*.05,.008,0x7b9ca4);
 for(let i=1;i<=bars;i++)put(w*(i/(bars+1)-.5),0,.085,.045,h,.03,frame);
 put(0,0,.085,w,.045,.03,frame);
 if(sill)put(0,-h/2-.1,.09,w+.3,.07,.17,frame);
 if(shutter)for(const q of [-1,1]){put(q*(w/2+.2),0,.05,.24,h+.14,.055,shutter);for(let i=0;i<6;i++)put(q*(w/2+.2),-h/2+(i+.5)*h/6,.085,.18,.04,.02,shadeHex(shutter,.72))}
}
function rooftopUnit(s,x,y,z,k=1,yaw=0){
 const cy=Math.cos(yaw),sy=Math.sin(yaw),at=(u,o)=>[x+(u*cy+o*sy)*k,z+(-u*sy+o*cy)*k];
 const put=(u,v,o,w,h,d,c)=>{const p=at(u,o);s.box(p[0],y+v*k,p[1],w*k,h*k,d*k,c,0,yaw,0)};
 const case_=0xb9b8aa,dark=0x3a3c3a;
 for(const o of [-.42,.42])put(0,.05,o,1.5,.1,.09,0x5b5a54);
 put(0,.44,0,1.5,.68,1.02,case_);put(0,.8,0,1.56,.05,1.08,0x9c9b90);
 for(let i=0;i<9;i++){put(-.33,.2+i*.062,.52,.74,.028,.03,dark);put(-.33,.2+i*.062,-.52,.74,.028,.03,dark)}
 put(.42,.44,.515,.5,.56,.02,0xa6a598);put(.6,.46,.535,.05,.1,.03,0x5f5e58);put(.4,.62,.53,.17,.09,.012,0xd9a13c);
 for(let i=0;i<7;i++)put(-.77,.2+i*.08,0,.03,.035,.8,dark);
 // Twin fan cowls with guards.
 for(const u of [-.36,.36]){
  const p=at(u,0);s.turned(p[0],p[1],[[y+.82*k,.31*k],[y+.93*k,.31*k],[y+.93*k,.27*k],[y+.85*k,.26*k],[y+.85*k,.001]],dark,14);
  s.turned(p[0],p[1],[[y+.82*k,.32*k],[y+.9*k,.32*k]],0xa3a297,14);
  for(let i=0;i<4;i++){s.box(p[0],y+.93*k,p[1],.56*k,.016*k,.02*k,0x8f8e84,0,yaw+i*Math.PI/4,0);s.box(p[0],y+.88*k,p[1],.48*k,.02*k,.1*k,0x57584f,.3,yaw+i*Math.PI/2+.4,0)}
 }
 // Curbed duct returning into the roof.
 put(1.02,.3,.2,.56,.3,.34,0xaaa99c);put(1.27,.12,.2,.34,.46,.4,0xaaa99c);put(1.27,.02,.2,.5,.06,.56,0x6b6961);
 const e=at(.76,-.36);s.bar([e[0],y+.3*k,e[1]],[at(1.2,-.36)[0],y+.3*k,at(1.2,-.36)[1]],.05*k,0x8d4f34);s.bar([at(1.2,-.36)[0],y+.3*k,at(1.2,-.36)[1]],[at(1.2,-.36)[0],y,at(1.2,-.36)[1]],.05*k,0x8d4f34)
}
function roofVent(s,x,y,z,k=1){
 s.turned(x,z,[[y,.13*k],[y+.34*k,.13*k],[y+.34*k,.22*k],[y+.42*k,.24*k],[y+.54*k,.17*k],[y+.58*k,.001]],0x9a998d,12);
 for(let i=0;i<10;i++){const a=i*Math.PI/5;s.box(x+.17*k*Math.sin(a),y+.42*k,z+.17*k*Math.cos(a),.03*k,.15*k,.05*k,0x67665e,0,a+.5,0)}
}
// Every building keeps its door at the middle of the +Z side and fills the
// same box as its collision, so wall fighting still matches what is drawn.
function buildingShell(s,w,d,c,roof,style,seed=1){
 const eave=2.62,dark=shadeHex(c,.78),lite=shadeHex(c,1.1);
 const walls=(top,ribs)=>{
  s.box(0,top/2,0,w-.06,top,d-.06,c);s.box(0,.17,0,w+.05,.34,d+.05,0x70685c);
  if(ribs==='boards')for(let y=.44;y<top;y+=.2){
   for(const f of [-1,1]){s.box(0,y,f*(d/2-.012),w-.02,.165,.04,y*5%2<1?c:lite,f*.07);s.box(f*(w/2-.012),y,0,.04,.165,d-.02,y*5%2<1?c:lite,0,0,-f*.07)}
  }else if(ribs==='metal'){
   const nx=Math.round(w/.36),nz=Math.round(d/.36);
   for(let i=0;i<=nx;i++)for(const f of [-1,1])s.box((i/nx-.5)*(w-.1),top/2+.14,f*(d/2-.02),.12,top-.3,.05,i%2?c:lite);
   for(let i=0;i<=nz;i++)for(const f of [-1,1])s.box(f*(w/2-.02),top/2+.14,(i/nz-.5)*(d-.1),.05,top-.3,.12,i%2?c:lite)
  }else{
   for(const f of [-1,1]){s.box(0,1.0,f*(d/2-.01),w,.07,.05,dark);for(const q of [-1,1])s.box(q*(w/2-.13),top/2,f*(d/2-.01),.26,top,.06,lite)}
   for(let i=0;i<9;i++){const x=(s.roll()-.5)*w*.86,y=.45+s.roll()*(top-.7),f=s.roll()<.5?1:-1;s.box(x,y,f*(d/2-.025),.3+s.roll()*.5,.1+.16*s.roll(),.03,s.roll()<.5?dark:lite)}
  }
 };
 const gable=(rise,shingle,over=.26)=>{
  const slope=Math.atan2(rise,d/2),run=Math.hypot(rise,d/2)+over;
  for(const f of [-1,1]){
   const q=(u,o,ww,hh,l,col)=>s.box(u,eave+rise-Math.sin(slope)*o+Math.cos(slope)*.04,f*(Math.cos(slope)*o),ww,hh,l,col,f*slope);
   q(0,run/2,w+.5,.1,run,roof);
   if(shingle)for(let o=.12;o<run;o+=.24){q(0,o,w+.52,.13,.13,shadeHex(roof,o*8%2<1?.86:1.08));for(let i=0;i<w/1.1;i++)q((s.roll()-.5)*w,o+.05,.34,.138,.17,shadeHex(roof,.74+.5*s.roll()))}
   else for(let i=0;i<=w/.42;i++)q((i/(w/.42)-.5)*(w+.4),run/2,.07,.17,run,shadeHex(roof,1.16));
   q(0,run-.04,w+.54,.18,.07,ivory);
   // Gable ends.
   const A=new T.Vector3(f*(w/2-.03),eave,-d/2+.03),B=new T.Vector3(f*(w/2-.03),eave,d/2-.03),C=new T.Vector3(f*(w/2-.03),eave+rise,0);s.tri(A,B,C,c);
   s.box(f*(w/2+.02),eave+rise*.42,0,.05,.42,.34,0x4b463e);for(let i=0;i<4;i++)s.box(f*(w/2+.045),eave+rise*.42-.15+i*.1,0,.04,.04,.34,ivory);
   s.bar([f*(w/2+.15),.1,d/2+.06],[f*(w/2+.15),eave-.08,d/2+.06],.075,ivory)
  }
  s.box(0,eave+rise+.07,0,w+.54,.1,.24,shadeHex(roof,.8));
  for(const f of [-1,1])s.box(0,eave-.07,f*(d/2+.2),w+.5,.11,.12,ivory)
 };
 const door=(x,col,canopy,wide=.98)=>{
  s.box(x,1.02,d/2+.01,wide+.2,2.16,.1,ivory);s.box(x,1,d/2+.05,wide,2.04,.07,col);
  if(style==='metal'||style==='office'){s.box(x,1.55,d/2+.09,wide*.5,.5,.02,0x2f4750);s.box(x,.3,d/2+.09,wide*.86,.28,.015,0x9a9787)}
  else for(const v of [.55,1.45])for(const u of [-.22,.22])s.box(x+u,v,d/2+.088,.3,.66,.02,shadeHex(col,1.25));
  s.geo(sceneryBall,x+wide*.38,1,d/2+.14,.045,.045,.045,0xe4ab49);
  s.box(x,.06,d/2+.22,wide+.5,.12,.4,0x9b9384);
  if(canopy){s.box(x,2.36,d/2+.26,wide+.62,.07,.58,canopy,.12);for(const q of [-1,1])s.bar([x+q*(wide/2+.2),2.02,d/2+.03],[x+q*(wide/2+.2),2.33,d/2+.42],.04,0x4b463e)}
  s.box(x+wide/2+.3,1.95,d/2+.1,.12,.2,.14,0x38352f);s.box(x+wide/2+.3,1.9,d/2+.14,.09,.1,.1,0xffd98a)
 };
 if(style==='house'){
  walls(eave,'boards');gable(Math.max(.8,d*.2),true);door(0,[0x7c3528,0x2f5361,0x4d5a35,0x6b4427][seed%4],roof);
  const shutters=[0x3f5a5f,0x6b3428,0x4c5b36,0x354058][seed%4];
  for(const q of [-1,1]){
   for(const f of [0,Math.PI])windowUnit(s,q*w*.31*(f?-1:1),1.5,f?-d/2:d/2,w*.17,1.06,f,{shutter:shutters});
   for(const z of [-.24,.24])windowUnit(s,q*w/2,1.5,z*d,.78,1.02,q*Math.PI/2,{})
  }
  windowUnit(s,0,1.62,-d/2,.62,.62,Math.PI,{bars:0});
  // Brick chimney with corbelled cap, flashing and pots.
  const x=w*(seed%2?.27:-.27),z=-d*.12;s.box(x,3.15,z,.62,1.75,.62,0x8c4a38);
  for(let y=2.5;y<4;y+=.12)s.box(x,y,z,.635,.02,.635,0xb58a72);
  s.box(x,3.98,z,.76,.12,.76,0x74402f);s.box(x,4.07,z,.68,.08,.68,0xa7a294);for(const q of [-.14,.14])s.turned(x+q,z,[[4.1,.09],[4.34,.075],[4.34,.001]],0xa9603f,8);
  roofVent(s,-x*.7,2.9,-d*.2,.6);
  // Flower boxes, meter and hose bib belong to somebody. Geraniums stand in the box and ivy
  // hangs over its front, so it reads as planting from the default camera.
  for(const q of [-1,1]){
   const bx=q*w*.31,bw=w*.19,z=d/2+.21,y=.84;
   s.box(bx,y,z-.12,bw,.2,.03,0x7a5436);s.box(bx,y,z+.12,bw,.2,.03,0x8a6241);for(const e of [-1,1]){s.box(bx+e*bw/2,y,z,.03,.2,.27,0x7a5436);s.box(bx+e*bw*.36,y-.17,z-.06,.05,.16,.14,0x5c3f29)}
   s.box(bx,y+.1,z+.135,bw+.05,.03,.03,ivory);s.box(bx,y+.05,z,bw-.03,.06,.21,0x3f2d20);
   const n=Math.max(4,Math.round(bw/.2));
   for(let i=0;i<n;i++){
    const u=bx+((i+.5)/n-.5)*(bw-.08),tall=.17+.07*s.roll(),bloom=[0xc9402f,0xe7dccb,0xd6577a][(i+(q>0?1:0))%3];
    for(let k=0;k<6;k++){const a=k*1.05+i;s.geo(leaf,u+.055*Math.sin(a),y+.13+.03*(k%3),z+.05*Math.cos(a),.11,.03,.16,k%2?0x4c7034:0x638a40,.55,a)}
    // Each flower head is a tuft of petals on its own stem.
    for(const [o,v,h] of [[-.035,-.03,tall],[.045,.035,tall-.05]]){s.bar([u,y+.1,z],[u+o,y+.1+h,z+v],.014,0x55773a);for(let k=0;k<5;k++){const a=k*1.257;s.geo(rock,u+o+.028*Math.sin(a),y+.115+h+.012*(k%2),z+v+.028*Math.cos(a),.05,.04,.05,shadeHex(bloom,k%2?.86:1.05),a,a)}}
    if(i%2)for(let k=0;k<4;k++)s.geo(leaf,u+.03*Math.sin(k*2+i),y+.06-k*.065,z+.155,.08,.03,.1,k%2?0x5a7f3b:0x47682f,1.2,k)
   }
  }
  s.box(-w/2-.05,1.2,d*.4,.12,.36,.26,0x8c9088)
 }else if(style==='metal'){
  walls(eave,'metal');gable(Math.max(.45,d*.13),false,.2);door(0,0x46565b,0x59605e);
  for(const q of [-1,1])if(w>7){
   // Roll-up freight doors beside the crew entrance.
   const x=q*w*.31;s.box(x,1.18,d/2+.02,w*.24,2.36,.08,0x55534b);
   for(let i=0;i<11;i++)s.box(x,.16+i*.2,d/2+.07,w*.22,.18,.05,i%2?0xb9ae95:0xa99e86);
   s.box(x,.06,d/2+.12,w*.22,.09,.06,0xe0aa35);for(const k of [-1,1])s.rod(x+k*(w*.12+.12),.5,d/2+.24,.13,1,0xe0aa35)
  }else windowUnit(s,q*w*.31,1.6,d/2,w*.2,.8,0,{frame:0x5b6260,bars:2});
  for(const q of [-1,1]){
   windowUnit(s,q*w*.28,1.75,-d/2,w*.18,.62,Math.PI,{frame:0x5b6260,bars:2});windowUnit(s,q*w/2,1.75,0,d*.34,.62,q*Math.PI/2,{frame:0x5b6260,bars:2})
  }
  for(const q of [-.25,.25])roofVent(s,q*w,eave+Math.max(.45,d*.13)-.02,0,1.05)
 }else{
  // Flat-roofed office with a parapet and rooftop plant.
  walls(eave,'plaster');s.box(0,eave,0,w-.1,.08,d-.1,0x8a8478);
  for(const f of [-1,1]){s.box(0,eave+.16,f*(d/2-.08),w+.06,.36,.2,c);s.box(0,eave+.37,f*(d/2-.08),w+.14,.08,.28,roof);s.box(f*(w/2-.08),eave+.16,0,.2,.36,d+.02,c);s.box(f*(w/2-.08),eave+.37,0,.28,.08,d+.1,roof)}
  s.box(0,2.3,d/2+.02,w,.12,.09,roof);s.box(0,2.3,-d/2-.02,w,.12,.09,roof);door(0,0x4b5f66,roof,1.05);
  for(const q of [-1,1]){
   for(const f of [0,Math.PI])windowUnit(s,q*w*.31*(f?-1:1),1.52,f?-d/2:d/2,w*.2,1.02,f,{frame:0xd8d0bb,bars:2});
   for(const z of d>4.5?[-.26,.26]:[0])windowUnit(s,q*w/2,1.52,z*d,Math.min(1.3,d*.27),1.02,q*Math.PI/2,{frame:0xd8d0bb})
  }
  rooftopUnit(s,-w*.2,eave+.04,-d*.1,Math.min(1,d*.2));roofVent(s,w*.27,eave+.04,d*.12,.8);roofVent(s,w*.16,eave+.04,-d*.22,.6);
  s.box(w*.33,eave+.12,-d*.2,.72,.2,.72,0x99958a);s.bar([-w/2-.06,.1,-d*.33],[-w/2-.06,eave+.3,-d*.33],.09,0x8b8a80);
  // Conduit and a breaker box by the corner.
  s.box(w/2+.06,1.2,d*.4,.14,.6,.42,0x858c86);s.bar([w/2+.05,1.5,d*.4],[w/2+.05,eave,d*.4],.05,0x858c86)
 }
}
// ---------------------------------------------------------------- Vehicles
const carShapes={
 // [x, sill height, deck height, half width] along the body, nose at +X.
 sedan:{wheel:.335,axles:[-1.42,1.43],body:[[-2.36,.44,.76,.78],[-2.28,.33,.9,.86],[-1.9,.29,.95,.89],[-1,.27,.97,.905],[.4,.27,.95,.905],[1.05,.27,.93,.9],[1.9,.3,.84,.87],[2.24,.34,.77,.84],[2.36,.42,.66,.77]],
  cab:[-1.62,1.06,-1.06,.42],roof:1.46,belt:.95,posts:[-.36]},
 suv:{wheel:.42,axles:[-1.44,1.5],body:[[-2.36,.5,.95,.86],[-2.3,.42,1.12,.93],[-1.9,.4,1.16,.95],[.9,.38,1.16,.95],[1.15,.38,1.14,.945],[2.05,.42,1.08,.93],[2.3,.46,1,.9],[2.38,.52,.8,.84]],
  cab:[-2.24,1.02,-2.06,.5],roof:1.92,belt:1.15,posts:[-1.3,-.3],rack:true},
 pickup:{wheel:.42,axles:[-1.42,1.52],body:[[-2.36,.52,.95,.86],[-2.3,.44,1.08,.92],[-.62,.4,1.1,.93],[.9,.4,1.1,.93],[1.15,.4,1.09,.925],[2.08,.42,1.03,.91],[2.3,.46,.95,.88],[2.38,.52,.78,.82]],
  cab:[-.62,1.03,-.46,.46],roof:1.84,belt:1.09,posts:[],bed:true},
 van:{wheel:.39,axles:[-1.45,1.5],body:[[-2.36,.48,1.02,.88],[-2.31,.4,1.18,.93],[-1.8,.36,1.2,.94],[1,.36,1.2,.94],[1.5,.38,1.16,.93],[2.1,.42,1.02,.9],[2.3,.46,.88,.86],[2.38,.52,.74,.8]],
  cab:[-2.28,1.62,-2.2,.86],roof:2.1,belt:1.18,posts:[-1.05,.18],solid:true}
};
const carCache=new Map();
// Flipped wrecks keep the bonnet shut and drop their debris on the ground they lie on.
function carShape(type,paint,wrecked,flipped=false){
 const key=type+paint+wrecked+flipped;if(carCache.has(key))return carCache.get(key);
 const f=carShapes[type],s=sculpt(paint%97+type.length+(wrecked?31:0)),V3=(x,y,z)=>new T.Vector3(x,y,z);
 const chrome=wrecked?0x6d655a:0xc9c6b6,black=0x1f1f20,glass=wrecked?0x151517:0x2a434d,seam=shadeHex(paint,.5),lite=shadeHex(paint,1.13),low=shadeHex(paint,.8);
 const at=(x,k)=>{const b=f.body;let i=1;while(i<b.length-1&&b[i][0]<x)i++;const a=b[i-1],c=b[i],t=clamp((x-a[0])/(c[0]-a[0]),0,1);return a[k]+(c[k]-a[k])*t};
 const burn=(tone,y)=>wrecked?new T.Color(tone).lerp(new T.Color(s.roll()<.35?0x74432a:0x2f2723),.5+.22*s.roll()).getHex():tone;
 // Rounded flanks: tucked sill, full shoulder, then a crowned deck.
 const xs=[];for(let i=0;i<f.body.length-1;i++){const [a]=f.body[i],[b]=f.body[i+1],n=Math.max(1,Math.round((b-a)/.32));for(let j=0;j<n;j++)xs.push(a+(b-a)*j/n)}xs.push(f.body.at(-1)[0]);
 const deck=wrecked?.64:.4,bay=wrecked&&!flipped?[f.cab[1]+.12,f.body.at(-1)[0]-.3]:null;
 if(bay)xs.push(...bay),xs.sort((a,b)=>a-b);
 const rings=xs.map(x=>{
  const y0=at(x,1),y1=at(x,2),w=at(x,3),h=y1-y0;
  // Lift the sill over each wheel to open the arch.
  let sill=y0;for(const a of f.axles){const k=Math.abs(x-a)/(f.wheel+.11);if(k<1)sill=Math.max(sill,f.wheel+(f.wheel+.09)*Math.sqrt(1-k*k)-.02)}
  sill=Math.min(sill,y1-.12);const mid=Math.max(sill+.03,y0+h*.42),shoulder=Math.max(mid+.02,y1-.13);
  return [[-w*.93,sill],[-w,mid],[-w*.985,shoulder],[-w*.87,y1-.015],[-w*deck,y1+.022],[w*deck,y1+.022],[w*.87,y1-.015],[w*.985,shoulder],[w,mid],[w*.93,sill],[w*.6,sill],[-w*.6,sill]].map(([z,y])=>V3(x,y,z))
 });
 s.loft(rings,(i,j)=>j===4&&bay&&xs[i]>bay[0]+.001&&xs[i]<=bay[1]+.001?null:j>=9?black:burn(j===0||j===8?low:j===2||j===6?lite:paint));
 // Cabin: glass between painted posts under a crowned roof.
 const [r0,f0,r1,f1]=f.cab,b=f.belt,top=f.roof-.07,wb=at(0,3)*.9,wt=wb-(f.solid?.1:.17);
 const base=[V3(r0,b,-wb),V3(f0,b,-wb),V3(f0,b,wb),V3(r0,b,wb)],roof=[V3(r1,top,-wt),V3(f1,top,-wt),V3(f1,top,wt),V3(r1,top,wt)];
 const lerp=(p,q,t)=>p.clone().lerp(q,t),post=(p,q,w)=>s.bar(p.toArray(),q.toArray(),w,burn(paint));
 if(!wrecked){
  for(let i=0;i<4;i++){const k=(i+1)%4;if(i===3&&f.solid)s.quad(base[i],base[k],roof[k],roof[i],paint);else s.quad(base[i],base[k],roof[k],roof[i],glass)}
  // Sky reflections run diagonally across the panes.
  for(const [i,k] of [[0,1],[2,3],[1,2]]){const o=n=>p=>p,A=lerp(base[i],roof[i],.12),B=lerp(base[k],roof[k],.12),C=lerp(base[k],roof[k],.9),D=lerp(base[i],roof[i],.9),out=lerp(base[i],base[k],.5).setY(0).sub(V3((r0+f0)/2,0,0)).normalize().multiplyScalar(.012);
   const p=(u,v)=>lerp(lerp(A,B,u),lerp(D,C,u),v).add(out);s.quad(p(.3,0),p(.42,0),p(.6,1),p(.48,1),0x6f929b);s.quad(p(.47,0),p(.5,0),p(.68,1),p(.65,1),0x86a5aa)}
  if(f.solid)for(const z of [-1,1]){const i=z<0?0:3,k=z<0?1:2,p=(u,v)=>lerp(lerp(base[i],base[k],u),lerp(roof[i],roof[k],u),v).add(V3(0,0,z*.014));s.quad(p(0,0),p(.62,0),p(.62,1),p(0,1),paint)}
 }else{s.box((r0+f0)/2,b+.02,0,f0-r0-.2,.04,wb*1.8,0x191615);for(const x of [f0-.85,f0-1.5]){s.box(x,b-.02,-.36,.5,.5,.46,0x241c19,0,0,.1);s.box(x,b-.02,.36,.5,.5,.46,0x2b211c,0,0,.14)}}
 for(let i=0;i<4;i++){post(base[i],roof[i],.085);post(roof[i],roof[(i+1)%4],.075);post(base[i],base[(i+1)%4],.05)}
 for(const x of f.posts)for(const [i,k] of [[0,1],[3,2]]){const t=(x-r0)/(f0-r0);post(lerp(base[i],base[k],t),lerp(roof[i],roof[k],(x-r1)/(f1-r1)),.09)}
 const crown=(k,y)=>[[r1-.02*k,-wt*k],[f1*1.0+.02,-wt*k],[f1+.02,wt*k],[r1-.02,wt*k]].map(([x,z])=>V3(x*(k<1?.94+.06*k:1),y,z));
 if(!wrecked||type!=='sedan')s.loft([crown(1.02,top-.01),crown(1.02,top+.03),crown(.9,top+.075),crown(.5,top+.095)],burn(lite));
 else s.loft([crown(1.02,top-.12),crown(.98,top-.08),crown(.8,top-.2)],burn(lite));
 // Seams, trim, handles and mirrors.
 for(const z of [-1,1]){
  const edge=x=>z*(at(x,3)+.004),doors=[f0-.12,...f.posts,r0+.34].filter((x,i,a)=>x<f0&&(type!=='pickup'||x>r0));
  for(const x of doors){const y0=at(x,1)+.1,y1=at(x,2)-.07;s.box(x,(y0+y1)/2,edge(x),.016,y1-y0,.02,seam);s.box(x+.2,y1-.1,edge(x+.2)+z*.012,.17,.035,.03,chrome)}
  s.box(0,at(0,1)+.25,edge(0)+z*.004,f.axles[1]-f.axles[0]-f.wheel*2.5,.05,.03,wrecked?seam:type==='van'?0x9b3a2a:chrome);
  s.box(0,at(0,1)+.03,z*at(0,3)*.95,f.axles[1]-f.axles[0]-f.wheel*2.4,.07,.05,black);
  if(!wrecked){s.box(f0-.2,b+.09,z*(wb+.14),.1,.13,.2,paint);s.box(f0-.255,b+.09,z*(wb+.15),.012,.1,.16,0x8fa9ad)}
  // Head, tail and marker lamps in bezels.
  const nose=f.body.at(-1),tail=f.body[0],ny=(nose[1]+nose[2])/2+.06,ty=(tail[1]+tail[2])/2+.08;
  s.box(nose[0]-.01,ny,z*nose[3]*.76,.06,.2,.3,chrome);s.geo(sceneryRod,nose[0]+.02,ny,z*nose[3]*.76,.17,.03,.17,wrecked?0x2c2926:0xfff4cf,0,0,Math.PI/2);s.box(nose[0]-.03,ny-.15,z*nose[3]*.78,.05,.06,.22,wrecked?0x4b2c1d:0xe88a26);
  s.box(tail[0]+.01,ty,z*tail[3]*.8,.05,type==='van'||type==='suv'?.3:.15,.2,wrecked?0x40211b:0xb7281a);s.box(tail[0]+.005,ty-.1,z*tail[3]*.8,.052,.05,.14,0xe7dfcb)
 }
 const nose=f.body.at(-1),tail=f.body[0],ny=(nose[1]+nose[2])/2+.05;
 s.box(nose[0]-.01,ny,0,.05,.2,nose[3]*1.1,black);for(let i=0;i<5;i++)s.box(nose[0]+.018,ny-.08+i*.04,0,.014,.014,nose[3]*1.08,chrome);
 s.box(nose[0]+.02,ny,0,.02,.09,.12,chrome);
 for(const [x,d,w] of [[nose[0]+.07,1,nose[3]],[tail[0]-.07,-1,tail[3]]]){
  s.box(x,nose[1]+.02,0,.12,.15,w*2+.06,chrome);for(const z of [-1,1])s.box(x-d*.16,nose[1]+.02,z*(w+.05),.32,.14,.06,chrome);
  s.box(x+d*.065,nose[1]+.03,0,.012,.1,.34,0xe9e2c8);for(const z of [-.42,.42])s.box(x+d*.05,nose[1]+.05,z,.05,.17,.09,black)
 }
 // Bonnet creases, wipers and an aerial.
 const hood=(f0+nose[0])/2,hy=at(hood,2)+.03;
 if(bay)engineBay(s,bay,at(bay[0],3)*deck,at(bay[1],2),paint,burn);
 else if(wrecked);
 else{for(const z of [-1,1]){s.box(hood,hy-.012,z*.46,nose[0]-f0-.35,.022,.035,lite);s.bar([f0+.05,b+.03,z*.36],[f0-.18,b+.17,z*.08],.018,black)}
  s.box(f0+.16,at(f0+.16,2)+.02,0,.1,.02,1.1,black);s.bar([f0+.3,at(f0+.3,2),.66],[f0+.24,at(f0,2)+.75,.66],.014,0x3b3b3b)}
 if(f.rack&&!wrecked){for(const z of [-1,1])s.bar([r1+.2,top+.17,z*wt*.8],[f1-.25,top+.17,z*wt*.8],.035,black);for(let i=0;i<4;i++)s.bar([r1+.3+i*.6,top+.15,-wt*.8],[r1+.3+i*.6,top+.15,wt*.8],.03,black)}
 if(f.bed){
  // Recess the cargo bed and give it ribs, rails and a load.
  s.box(-1.48,1.125,0,1.62,.012,1.42,0x2b2926);for(const z of [-1,1])s.box(-1.48,1.16,z*.81,1.72,.1,.1,burn(lite));for(const x of [-2.27,-.68])s.box(x,1.16,0,.08,.1,1.6,burn(lite));
  for(let i=0;i<7;i++)s.box(-1.48,1.134,-.6+i*.2,1.56,.012,.07,0x47423b);
  if(!wrecked){s.box(-1.9,1.3,.3,.5,.34,.6,0x8c6238);s.box(-1.9,1.48,.3,.53,.03,.63,0xa67846);s.geo(sceneryRod,-1.2,1.3,-.35,.44,.17,.44,black);s.geo(sceneryRod,-1.2,1.3,-.35,.24,.19,.24,0x8b887c);s.bar([-2.1,1.2,-.1],[-.9,1.32,.52],.04,0x9c7347)}
 }
 // Wheels: rounded tyres, a dished rim and lug nuts.
 for(const [i,x] of f.axles.entries())for(const z of [-1,1]){
  const r=f.wheel,o=z*(at(x,3)-.12),flat=wrecked?.06:0,rows=[[-.115,r*.62],[-.115,r*.9],[-.075,r],[.075,r],[.115,r*.9],[.115,r*.64],[.07,r*.6],[.05,r*.32],[.095,r*.28],[.1,.001]],n=18;
  const ring=rows.map(([d,k])=>Array.from({length:n},(_,j)=>{const a=j*2*Math.PI/n,y=r+k*Math.cos(a);return V3(x+k*Math.sin(a),Math.max(y-flat,.004),o+z*d)}));
  if(wrecked&&(i+(z>0?1:0))%3===0)continue;
  s.loft(ring,(k)=>k<=5?black:k===6?chrome:k===7?0x4a4a45:chrome,false);
  for(let j=0;j<5;j++){const a=j*1.2566;s.box(x+r*.46*Math.sin(a),r-flat+r*.46*Math.cos(a),o+z*.075,.05,r*.34,.03,chrome,0,0,-a);s.geo(sceneryRod,x+r*.2*Math.sin(a),r-flat+r*.2*Math.cos(a),o+z*.105,.03,.03,.03,black,Math.PI/2)}
  s.box(x,f.wheel+.25,z*(at(x,3)-.3),f.wheel*2.1,f.wheel*1.1,.3,0x141414)
 }
 s.box(0,at(0,1)+.02,0,3.6,.1,1.2,black);s.bar([tail[0]-.04,.3,-.5],[tail[0]+.6,.32,-.5],.06,0x5b5750);
 // A flipped wreck shows its belly: axles, driveshaft, exhaust, tank and crossmembers.
 if(flipped){
  const y=at(0,1)-.03,[a,b]=f.axles,rust=0x5b3a28,steel=0x45413b;
  for(const x of f.axles)s.bar([x,f.wheel-.02,-at(x,3)+.2],[x,f.wheel-.02,at(x,3)-.2],.09,steel);
  s.geo(sceneryBall,a,f.wheel-.05,0,.15,.13,.15,steel);s.bar([a,f.wheel-.05,0],[b-.35,y,0],.075,0x6a6358);s.box(b-.3,y,0,.75,.12,.34,steel);s.box(b+.05,y,0,.42,.08,.46,0x37332e);
  s.bar([b-.2,y-.01,.3],[a+.55,y-.01,.36],.06,rust);s.box(a+.62,y-.01,.36,.62,.1,.24,rust);s.bar([a+.3,y,.36],[tail[0]+.06,y+.06,.5],.055,rust);s.box(a-.5,y+.02,-.12,.5,.1,.8,0x4e4a43);
  for(const x of [a+.45,0,b-.8])s.box(x,y+.015,0,.09,.05,1.3,0x36322d)
 }
 if(wrecked)for(let i=0;i<14;i++){const a=i*2.4,r=1.2+s.roll(),x=r*1.6*Math.sin(a);s.box(x,flipped?1.43-.05*x:.03,r*.75*Math.cos(a),.08+.3*s.roll(),.03,.06+.2*s.roll(),i%3?0x3a302a:burn(paint),0,a,.1)}
 const g=s.build();carCache.set(key,g);return g
}
const carTypes={sedan:'sedan',suv:'suv',pickup:'pickup',van:'van'};
// What shows with the bonnet up: a scorched V8 between the inner wings, with its
// air cleaner, radiator, battery, brake servo, belts and hoses.
function engineBay(s,[x0,x1],w,y,paint,burn){
 const L=x1-x0,mid=(x0+x1)/2,soot=0x1c1917,iron=0x3f3a34,alloy=0x77736a,rust=0x6d4027,rubber=0x24211f,floor=y-.42;
 s.box(mid,floor,0,L,.03,w*2,soot);
 for(const q of [-1,1]){s.box(mid,y-.2,q*(w+.005),L,.42,.03,shadeHex(paint,.34));s.geo(sceneryRod,mid+.12,y-.13,q*(w-.07),.17,.2,.17,0x2e2a26);s.geo(sceneryRod,mid+.12,y-.02,q*(w-.07),.1,.03,.1,alloy)}
 s.box(x0,y-.19,0,.03,.42,w*2,0x2b2723);s.box(x1,y-.2,0,.03,.4,w*2,soot);
 // Block, cylinder heads, ribbed rocker covers and exhaust manifolds.
 const e=mid-.06;s.box(e,y-.29,0,.6,.22,.34,iron);
 for(const q of [-1,1]){
  s.box(e,y-.19,q*.17,.58,.12,.17,0x4d463e,q*.6);s.box(e,y-.115,q*.205,.55,.07,.13,rust,q*.6);
  for(let i=0;i<4;i++){const x=e-.2+i*.135;s.box(x,y-.075,q*.222,.02,.02,.11,0x8a5334,q*.6);s.bar([x,y-.2,q*.25],[x-.03,y-.29,q*.33],.05,0x5a3c2b);s.bar([x+.03,y-.13,q*.27],[e+.3,y-.09,q*.06],.012,rubber)}
  s.bar([e-.27,y-.3,q*.34],[e+.24,y-.3,q*.34],.065,0x68452f)
 }
 // Intake, carburettor and a round air cleaner with its wing nut.
 s.box(e,y-.14,0,.42,.07,.18,alloy);s.rod(e,y-.09,0,.13,.08,0x8b8575);
 s.geo(new T.CylinderGeometry(.5,.5,1,20),e,y-.025,0,.36,.075,.36,0x37322d);s.geo(new T.CylinderGeometry(.5,.5,1,20),e,y+.016,0,.31,.012,.31,0x5c544a);s.rod(e,y+.03,0,.03,.03,alloy);s.bar([e+.14,y-.02,.06],[e+.36,y-.03,.2],.075,0x37322d);
 // Fan, pulleys and belt behind the radiator.
 const f=e+.35;s.geo(sceneryRod,f,y-.24,0,.17,.04,.17,alloy,0,0,Math.PI/2);s.geo(sceneryRod,f,y-.13,.15,.11,.04,.11,alloy,0,0,Math.PI/2);s.geo(sceneryRod,f,y-.15,-.16,.1,.04,.1,alloy,0,0,Math.PI/2);
 for(const [a,b] of [[[f,y-.32,.03],[f,y-.18,.2]],[[f,y-.155,-.03],[f,y-.08,.13]],[[f,y-.155,.03],[f,y-.1,-.14]],[[f,y-.32,-.03],[f,y-.2,-.19]]])s.bar(a,b,.018,rubber);
 for(let i=0;i<5;i++){const a=i*1.257;s.box(f+.05,y-.2+.09*Math.cos(a),.09*Math.sin(a),.012,.15,.055,0x4d4a44,-a,.3)}
 s.box(x1-.06,y-.19,0,.06,.32,w*1.45,0x2d2a27);for(let i=0;i<9;i++)s.box(x1-.095,y-.19,(i-4)*w*.165,.008,.28,.012,0x5b554b);
 s.box(x1-.06,y-.025,0,.09,.04,w*1.5,0x57503f);s.rod(x1-.06,y+.008,-w*.35,.05,.03,alloy);
 s.bar([x1-.09,y-.06,w*.3],[f-.05,y-.05,.16],.05,rubber);s.bar([f-.05,y-.05,.16],[e+.16,y-.09,.07],.05,rubber);s.bar([x1-.09,y-.31,-w*.3],[f,y-.3,-.12],.05,rubber);
 // Battery, washer bottle, brake servo and the heater hoses.
 const b=x1-.24;s.box(b,y-.17,-w+.16,.2,.17,.14,0x26262a);s.box(b,y-.08,-w+.16,.21,.02,.15,0x3a3a3e);s.rod(b-.06,y-.06,-w+.13,.03,.035,0xa05a3a);s.rod(b+.06,y-.06,-w+.13,.03,.035,0x9a978c);s.bar([b-.06,y-.05,-w+.13],[e+.2,y-.12,-.22],.02,0x6b2a1f);
 s.box(b,y-.15,w-.13,.16,.17,.1,0xa39a83);s.rod(b,y-.055,w-.13,.05,.03,0x37586a);
 s.geo(sceneryRod,x0+.09,y-.11,w-.17,.21,.1,.21,0x38342e,0,0,Math.PI/2);s.box(x0+.2,y-.11,w-.17,.14,.06,.06,alloy);
 for(const q of [0,1])s.bar([x0+.02,y-.08-.05*q,-.12-.07*q],[e-.22,y-.1-.04*q,-.05-.07*q],.03,rubber);
 // The bonnet stands on its stay, hinged at the scuttle, with bracing underneath.
 const tilt=.86,len=L+.24,up=(d,h=0)=>[x0-.08+d*Math.cos(tilt)-h*Math.sin(tilt),y+.04+d*Math.sin(tilt)+h*Math.cos(tilt)],lid=(d,z,l,t,h,wide,c)=>{const p=up(d,h);s.box(p[0],p[1],z,l,t,wide,c,0,0,tilt)};
 lid(len/2,0,len,.03,0,w*2.14,burn(paint));
 for(const z of [-w*.92,0,w*.92])lid(len/2,z,len*.94,.03,-.028,.06,0x2f2a25);for(const d of [.07,len*.5,len-.07])lid(d,0,.06,.03,-.028,w*1.9,0x2f2a25);
 const top=up(len*.72,-.03);s.bar([x1-.08,y,w*.8],[top[0],top[1],w*.82],.018,alloy)
}
function civilianVehicle(root,type,length,paint){
 const spot=Math.abs(Math.round(root.position.x*3+root.position.z*5)),wreck=type==='wreck';
 const form=wreck?['sedan','pickup','sedan','suv'][spot%4]:carTypes[type]||'sedan';
 plantPaint();
 const m=new T.Mesh(carShape(form,paint,wreck,wreck&&spot%4===2),sceneryPaint);m.castShadow=m.receiveShadow=true;m.name='Vehicle '+form;m.userData.car={form,paint,wreck};
 // A wreck keeps a full car's proportions. The heat only sags it a little wider.
 m.scale.set(wreck?clamp(length/4.86,.95,1.05):length/4.86,1,wreck?1.06:1);
 // Some wrecks went over. The rest burned where they stopped.
 if(wreck&&spot%4===2){m.rotation.x=Math.PI;m.position.y=1.46;m.rotation.z=.05}
 else if(wreck){m.rotation.z=.03*(spot%3-1);m.rotation.x=.04*(spot%2?1:-1);m.position.y=-.03}
 root.add(m);return m
}
// ---------------------------------------------------------------- Industry
function pipeRun(s,points,r,color,flange=true){
 for(let i=1;i<points.length;i++){
  s.bar(points[i-1],points[i],r*2,color);
  if(i<points.length-1)s.geo(sceneryBall,...points[i],r*1.04,r*1.04,r*1.04,color,0,0,0,.03);
  if(flange){
   const [a,b]=[points[i-1],points[i]].map(p=>new T.Vector3(...p)),l=a.distanceTo(b),n=Math.max(1,Math.floor(l/2.6));
   for(let j=0;j<n;j++){const c=a.clone().lerp(b,(j+.5)/n),v=b.clone().sub(a).normalize().multiplyScalar(.05);s.bar(c.clone().sub(v).toArray(),c.clone().add(v).toArray(),r*3,shadeHex(color,.76))}
  }
 }
}
function handwheel(s,x,y,z,r,color,yaw=0){
 const n=12;for(let i=0;i<n;i++){const p=k=>{const a=k*2*Math.PI/n;return [x+r*Math.sin(a)*Math.cos(yaw),y+r*Math.cos(a),z-r*Math.sin(a)*Math.sin(yaw)]};s.bar(p(i),p(i+1),r*.17,color);if(i%4===0)s.bar([x,y,z],p(i),r*.12,color)}
 s.geo(sceneryBall,x,y,z,r*.2,r*.2,r*.2,0x4a463f)
}
// Welded storage tank with plate courses, a stair, rails, manway and valve.
function storageTank(s,x,z,r,h,color,{stair=1,dome=.16,band,logo}={}){
 const n=28,dark=shadeHex(color,.8),lite=shadeHex(color,1.09),steel=0x6d6a60;
 s.turned(x,z,[[0,r+.22],[.16,r+.22,0xa39b8b],[.16,r,0xa39b8b]],0xa39b8b,n);
 const rows=[[.16,r]];const courses=Math.max(3,Math.round(h/1.1));
 for(let i=1;i<=courses;i++){const y=.16+(h-.16)*i/courses;rows.push([y-.05,r,i%2?color:lite],[y-.04,r+.03,dark],[y,r+.03,dark],[y+.005,r,dark])}
 rows.push([h+.02,r+.06,steel],[h+.1,r+.06,steel],[h+.1,r-.05,dark],[h+dome*r*.55,r*.6,lite],[h+dome*r*.94,r*.2,lite],[h+dome*r,.001,lite]);
 s.turned(x,z,rows,color,n);
 if(band)s.turned(x,z,[[h*.62,r+.012],[h*.78,r+.012]],band,n);
 for(let i=0;i<courses;i++)for(let j=0;j<6;j++){const a=j*Math.PI/3+i*.52;s.box(x+(r+.004)*Math.sin(a),.16+(h-.16)*(i+.5)/courses,z+(r+.004)*Math.cos(a),.035,(h-.16)/courses,.02,dark,0,a,0)}
 for(let i=0;i<5;i++){const a=s.roll()*6.28,y=h*(.35+.5*s.roll());s.box(x+(r+.008)*Math.sin(a),y,z+(r+.008)*Math.cos(a),.06+.06*s.roll(),h*.22,.02,shadeHex(color,.7),0,a,0)}
 // Spiral stair with a handrail, ending at the roof rail.
 const steps=Math.round(h/.21),sweep=Math.min(5.4,h*1.55/r);let last;
 for(let i=0;i<steps;i++){
  const a=stair+sweep*i/steps,y=.3+i*(h-.2)/steps,p=k=>[x+(r+k)*Math.sin(a),z+(r+k)*Math.cos(a)],m=p(.33),o=p(.6);
  s.box(m[0],y,m[1],.24,.045,.58,i%2?steel:0x7c786c,0,a,0);
  if(i%3===0){s.bar([o[0],y,o[1]],[o[0],y+.86,o[1]],.035,0xd6a63d);if(last)s.bar(last,[o[0],y+.86,o[1]],.035,0xd6a63d);last=[o[0],y+.86,o[1]]}
 }
 const posts=Math.max(12,Math.round(r*7)),gate=(stair+sweep+.12)*posts/(2*Math.PI)%posts;
 for(let i=0;i<posts;i++){const p=k=>[x+(r-.02)*Math.sin(k*2*Math.PI/posts),z+(r-.02)*Math.cos(k*2*Math.PI/posts)],a=p(i),b=p(i+1);s.bar([a[0],h+.08,a[1]],[a[0],h+.8,a[1]],.035,0xd6a63d);if(Math.floor(gate)!==i)for(const y of [.45,.8])s.bar([a[0],h+y,a[1]],[b[0],h+y,b[1]],.03,0xd6a63d)}
 // Bolted manway and outlet valve at the foot of the stair.
 const a=stair-.6,q=(k,b=a)=>[x+(r+k)*Math.sin(b),z+(r+k)*Math.cos(b)];
 s.bar([q(-.02)[0],.86,q(-.02)[1]],[q(.14)[0],.86,q(.14)[1]],.8,dark);s.bar([q(.13)[0],.86,q(.13)[1]],[q(.19)[0],.86,q(.19)[1]],.96,steel);
 for(let i=0;i<10;i++){const t=i*.628;s.geo(sceneryBall,q(.21)[0]+.4*Math.sin(t)*Math.cos(a),.86+.4*Math.cos(t),q(.21)[1]-.4*Math.sin(t)*Math.sin(a),.035,.035,.035,0x44423c)}
 const v=a-.7/r-.35;pipeRun(s,[[q(-.1,v)[0],.5,q(-.1,v)[1]],[q(.75,v)[0],.5,q(.75,v)[1]],[q(.75,v)[0],.05,q(.75,v)[1]]],.13,0x9a5a3a,false);
 handwheel(s,q(.42,v)[0],.98,q(.42,v)[1],.2,0xb5352a,v);s.bar([q(.42,v)[0],.5,q(.42,v)[1]],[q(.42,v)[0],.98,q(.42,v)[1]],.06,steel)
}
// Electric pump on a skid: finned motor, guarded coupling, volute, valves.
function pumpSet(s,x,z,yaw=0,color=0x3f7f84,k=1){
 const c=Math.cos(yaw),n=Math.sin(yaw),P=(u,v,o)=>[x+(u*c+o*n)*k,v*k,z+(-u*n+o*c)*k];
 const put=(u,v,o,w,h,d,col)=>{const p=P(u,v,o);s.box(...p,w*k,h*k,d*k,col,0,yaw,0)},bar=(a,b,w,col)=>s.bar(P(...a),P(...b),w*k,col);
 const steel=0x5a5850,dark=shadeHex(color,.72);
 put(0,.1,0,2.7,.2,1.1,0x9d9585);for(const o of [-.36,.36])put(0,.27,o,2.4,.14,.13,steel);
 bar([-1.05,.78,0],[-.12,.78,0],.74,color);for(let i=0;i<12;i++){const a=i*Math.PI/6;if(Math.cos(a)>-.7)put(-.6,.78+.38*Math.cos(a),.38*Math.sin(a),.82,.05,.05,dark)}
 bar([-1.2,.78,0],[-1.05,.78,0],.8,steel);for(let i=0;i<5;i++)put(-1.21,.52+i*.13,0,.03,.05,.6,0x2f2e2b);
 put(-.6,1.24,0,.36,.2,.32,dark);bar([-.6,1.3,.16],[-.6,.2,.62],.05,0x33322e);for(const u of [-.95,-.25])put(u,.42,0,.13,.3,.7,steel);
 bar([-.12,.78,0],[.36,.78,0],.12,0xb9b6a7);put(.12,.86,0,.4,.36,.42,0xe2aa34);
 bar([.42,.78,-.18],[.42,.78,.18],1.02,color);bar([.42,.78,-.24],[.42,.78,.24],.62,dark);put(.42,.36,0,.36,.3,.5,steel);
 bar([.42,.78,0],[.98,.78,0],.34,color);bar([.94,.78,0],[1.02,.78,0],.52,steel);
 bar([.7,1.15,0],[.7,1.62,0],.3,color);bar([.7,1.6,0],[.7,1.68,0],.48,steel);
 const h=P(.7,1.98,.2);bar([.7,1.68,0],[.7,1.98,0],.26,0x8c4a34);bar([.7,1.98,0],[.7,1.98,.2],.07,steel);handwheel(s,...h,.24*k,0xb5352a,yaw);
 const d=P(.98,1.18,.1);bar([.98,.9,0],[.98,1.1,0],.04,steel);s.geo(sceneryRod,...d,.2*k,.05*k,.2*k,0xf2ead2,Math.PI/2,yaw)
}

// ---------------------------------------------------------------- Beyond the map
// Smooth value noise in world metres.
function terrainNoise(x,z,scale,seed=0){
 x=x/scale+seed*17.3;z=z/scale-seed*9.1;
 const i=Math.floor(x),j=Math.floor(z),u=smooth(x-i),v=smooth(z-j);
 const at=(a,b)=>{const k=Math.sin(a*127.1+b*311.7)*43758.5453;return k-Math.floor(k)};
 return (at(i,j)*(1-u)+at(i+1,j)*u)*(1-v)+(at(i,j+1)*(1-u)+at(i+1,j+1)*u)*v
}
// A road, track or stream given once for the whole map. Inside the edge it is
// painted on the ground. Outside it is draped over the hills until it leaves view.
function routeLine(points,width,kind='asphalt',inside=true){
 const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal'),n=Math.round(curve.getLength()/1.5);
 return {kind,width,inside,list:curve.getSpacedPoints(n)}
}
const nearRoute=(routes,x,z)=>{let d=99;for(const r of routes)for(const p of r.list){const k=Math.hypot(p.x-x,p.z-z)-r.width/2;if(k<d)d=k}return d};
function onGround(draw,middle=0,depth=groundSpan){
 dc.save();dc.scale(2048/groundSpan,2048/depth);dc.translate(groundSpan/2,depth/2-middle);draw(dc);dc.restore()
}
// Loose stone and dry weeds along a railway, thick between the rails and thin outside.
function ballastSpeck(g,x,z,i,roll){
 const o=(roll()+roll()+roll()-1.5)*2.5,a=roll()*1.5,far=Math.abs(o)>1.7,w=far&&i%9===0?.16+.2*roll():.06+.12*roll();
 g.fillStyle=far&&i%9===0?['#a3984a70','#8b8a4870'][i%2]:['#b3a78fb0','#6a6153a0','#cabd9fa0','#544d4290'][i%4];
 g.fillRect(x(o,a),z(o,a),w,w*(.6+.4*roll()))
}
// The brushwork for every kind of road, on any canvas. The ground and the strips
// that carry each road out of the map share it, so they look the same.
function roadBrush(g){
 const path=(r,o=0)=>{g.beginPath();r.list.forEach((p,i)=>{const a=r.list[Math.max(0,i-1)],b=r.list[Math.min(r.list.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;g.lineTo(p.x+o*(b.z-a.z)/l,p.z-o*(b.x-a.x)/l)})};
 const line=(r,w,c,o=0,dash=[])=>{path(r,o);g.setLineDash(dash);g.lineWidth=w;g.strokeStyle=c;g.stroke();g.setLineDash([])};
 // Ballast fades into the dirt in thin coats, with no edge of its own.
 const bed=r=>{for(const [w,a] of [[6.2,'14'],[5.5,'1c'],[4.9,'26'],[4.3,'30'],[3.8,'3c'],[3.3,'48']])line(r,w,'#83786a'+a)};
 return [
  r=>r.kind==='rail'?bed(r):r.kind==='asphalt'?line(r,r.width+.72,'#ae9877'):r.kind==='runway'||r.kind==='taxi'?line(r,r.width+1,'#9a8a6c'):line(r,r.width+.7,r.kind==='gravel'?'#b58b5988':'#a87b4c77'),
  r=>r.kind!=='rail'&&line(r,r.width,{asphalt:'#595857',taxi:'#68665f',runway:'#5f5e59',gravel:'#ad7950d8',dirt:'#b58554c8'}[r.kind]),
  r=>{if(r.kind!=='rail')for(const q of [-1,1])if(r.kind==='asphalt')line(r,.2,'#514e4a',q*r.width*.29);else if(r.kind!=='runway'&&r.kind!=='taxi')for(let j=0;j<4;j++)line(r,.09,j%2?'#8a5f3a77':'#92683f88',q*(r.width*.22+j*.12))},
  r=>{if(r.kind==='asphalt'&&r.width>4)line(r,.1,'#efda92',0,[1.25,1.25]);if(r.kind==='taxi')line(r,.16,'#e8b53f');if(r.kind==='runway'){line(r,.24,'#f0e6c8',0,[3,3]);for(const q of [-1,1])line(r,.2,'#f0e6c8',q*(r.width/2-.5))}}
 ]
}
function paintRoutes(routes){
 const roll=sceneryRandom(91);
 onGround(()=>{
  dc.lineCap='butt';dc.lineJoin='round';
  // Tracks go down after the paved shoulders and before the tarmac. They run
  // right up to the edge of a road, and only the road crosses the junction.
  const paved=r=>/asphalt|taxi|runway/.test(r.kind),stages=[[paved,0],[r=>!paved(r),0],[r=>!paved(r),1],[r=>!paved(r),2],[paved,1],[paved,2],[paved,3]];
  const layers=roadBrush(dc);
  // Center lines stop short of a junction instead of crossing in the middle of it.
  const joints=[];
  for(const r of routes)if(r.kind==='asphalt')for(const p of [r.list[0],r.list.at(-1)])for(const q of routes)if(q!==r&&q.kind==='asphalt'&&nearRoute([q],p.x,p.z)<0)joints.push([p.x,p.z,Math.max(q.width,r.width)/2+1.1]);
  for(const [group,i] of stages){
   dc.save();
   // One clip for each junction. Two junctions side by side overlap, and in a single even-odd
   // path the overlap would let the lines through again.
   if(i===3)for(const [x,z,r] of joints){dc.beginPath();dc.rect(-999,-999,1998,1998);dc.moveTo(x+r,z);dc.arc(x,z,r,0,7);dc.clip('evenodd')}
   for(const r of routes)if(r.inside&&group(r))layers[i](r);
   dc.restore()
  }
  // Wheels carry a little grit onto the tarmac, thinning out within a stride.
  const roads=routes.filter(r=>r.inside&&paved(r));
  for(const r of routes)if(r.inside&&!paved(r))for(const p of r.list){
   const into=-nearRoute(roads,p.x,p.z);if(into<-r.width||into>r.width)continue;
   for(let j=0;j<190;j++){
    const x=p.x+(roll()-.5)*(r.width+.8),z=p.z+(roll()-.5)*(r.width+.8),k=-nearRoute(roads,x,z);
    if(k<-.5||k>1.5||roll()<k/1.5)continue;
    const w=.05+.16*roll();dc.fillStyle=j%3?'#ad7950b0':'#8f623fa0';dc.fillRect(x,z,w,w*.7)
   }
  }
  for(const r of routes)if(r.inside&&r.kind==='rail')r.list.forEach((p,i)=>{
   const q=r.list[Math.min(i+1,r.list.length-1)],l=Math.hypot(q.x-p.x,q.z-p.z)||1,u=(q.x-p.x)/l,v=(q.z-p.z)/l;
   if(Math.max(Math.abs(p.x),Math.abs(p.z))<groundSpan/2+3)for(let j=0;j<150;j++)ballastSpeck(dc,(o,a)=>p.x+u*a-v*o,(o,a)=>p.z+v*a+u*o,j,roll)
  });else if(r.inside)for(const p of r.list)for(let j=0;j<16;j++){
   dc.fillStyle=j%2?'#ffe9c11c':'#1d15102a';dc.fillRect(p.x+(roll()-.5)*r.width,p.z+(roll()-.5)*r.width,.1+roll()*.5,.06+roll()*.14)
  }
 })
}
let soilPatch,soilTone;
let soilArea;
function captureSoil(){
 // The outer land uses this ground at its full detail, laid so the grain runs on
 // across the edge. The two largest maps repeat a quarter of theirs.
 const part=dirtSize>2048?2:1,n=dirtSize/part,wide=creek?creekLand.wide:groundSpan,deep=creek?creekLand.deep:groundSpan;
 soilArea={x:(creek?creekLand.x:0)-wide/2,z:(creek?creekLand.z:0)-deep/2,wide:wide/part,deep:deep/part};
 soilPatch=document.createElement('canvas');soilPatch.width=soilPatch.height=n;
 soilPatch.getContext('2d').drawImage(dirt,0,0,n,n,0,0,n,n);
 if(typeof Image==='undefined'){soilTone=0xb08a58;return}
 const small=document.createElement('canvas');small.width=small.height=64;
 const g=small.getContext('2d');g.drawImage(soilPatch,0,0,64,64);
 const d=g.getImageData(0,0,64,64).data,t=[0,0,0];
 for(let i=0;i<d.length;i+=4)for(let j=0;j<3;j++)t[j]+=d[i+j]/4096;
 soilTone=new T.Color(t[0]/255,t[1]/255,t[2]/255).getHex()
}
// The land outside the playable square. It begins with the map's own soil, so
// there is no seam, then rises into the theme's hills. Slopes stay low enough
// that they never hide a unit standing at the edge.
function horizon({limitX=fieldLimit+.4,limitZ=limitX,height,tone,routes=[],reach=84,flatten=5}){
 const map=new T.CanvasTexture(soilPatch);map.encoding=T.sRGBEncoding;map.wrapS=map.wrapT=T.MirroredRepeatWrapping;map.anisotropy=4;
 const outside=(x,z)=>Math.max(Math.abs(x-(horizon.across||0))-limitX,Math.abs(z-(horizon.middle||0))-limitZ);
 const clearance=(x,z)=>nearRoute(routes,x,z);
 const ground=(x,z)=>{
  const d=outside(x,z);if(d<=0)return .012+(creek?heightAt(x,z):0);
  const calm=smooth((clearance(x,z)-1)/flatten)*.96+.04,k=Math.max(0,d-6*terrainNoise(x,z,9,6)*Math.min(1,18/d));
  const h=height(x,z,k);
  // Shores drop away at once. Hills wait for the edge of play to clear.
  const y=h<0?.012+h*smooth(d/1.1):.012+smooth((k-.3)/6)*Math.min(k*.62,h)*calm;
  return operation?.shelf?operation.shelf(x,z,y):y
 };
 horizon.ground=ground;horizon.outside=outside;horizon.clearance=clearance;horizon.surface=ground;
 const steps=[0,1.1,2.4,4,6,8.5,11.5,15,19,23.5,28.5,34,40,47,55,64,74,reach,reach+26],n=176,rows=[];
 const roll=sceneryRandom(limitX*3+7);
 for(const [i,d] of steps.entries()){
  const row=[];
  for(let j=0;j<n;j++){
   // Walk the perimeter evenly, with corners that round off with distance.
   const a=j*2*Math.PI/n+(i%2)*Math.PI/n,c=Math.cos(a),s=Math.sin(a),k=1/Math.max(Math.abs(c),Math.abs(s));
   const round=Math.min(1,d/60),wob=i?(terrainNoise(c*30,s*30,5,i)-.5)*d*.12:0;
   const f=k*(1-round)+(1+.2*round)*round;
   const x=(horizon.across||0)+(limitX+d+wob)*Math.min(k,f)*s,z=(horizon.middle||0)+(limitZ+d+wob)*Math.min(k,f)*c;
   row.push(new T.Vector3(x,ground(x,z),z))
  }
  rows.push(row)
 }
 const pos=[],rgb=[],uv=[],colorAt=(p,ny)=>new T.Color(tone(p.x,p.z,outside(p.x,p.z),p.y,ny)).convertSRGBToLinear();
 const base=new T.Color(soilTone).convertSRGBToLinear();
 const face=(a,b,c)=>{
  const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize(),mid=a.clone().add(b).add(c).multiplyScalar(1/3);
  const d=outside(mid.x,mid.z),blend=smooth((d-1)/7),k=.95+.1*roll(),col=colorAt(mid,normal.y);
  // The texture already carries the soil color, so tint relative to it.
  const t=(col,blend)=>['r','g','b'].map(q=>(1-blend+blend*Math.min(3,col[q]/Math.max(.02,base[q])))*(1+(k-1)*blend)),flat=t(col,blend),crisp=smooth((d-14)/22);
  // Close to the map the ground shades corner to corner, as soft as the painted
  // soil beside it. The bold facets only come in with the hills.
  for(const p of [a,b,c]){
   const e=outside(p.x,p.z),near=e<34?t(colorAt(p,1-(1-normal.y)*.6),smooth((e-1.5)/16)*(1-.35*(1-crisp))):flat;
   pos.push(p.x,p.y,p.z);uv.push((p.x-soilArea.x)/soilArea.wide,1-(p.z-soilArea.z)/soilArea.deep);rgb.push(...flat.map((v,i)=>near[i]+(v-near[i])*crisp))
  }
 };
 for(let i=1;i<rows.length;i++)for(let j=0;j<n;j++){
  const k=(j+1)%n,a=rows[i-1],b=rows[i];
  if(i%2){face(a[j],b[j],a[k]);face(a[k],b[j],b[k])}else{face(a[j],b[k],a[k]);face(a[j],b[j],b[k])}
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 // Round the light over the first rises too, then let the facets show farther out.
 {const n=g.attributes.normal,sum=new Map(),key=i=>pos[i*3].toFixed(2)+','+pos[i*3+2].toFixed(2),v=new T.Vector3(),f=new T.Vector3();
  for(let i=0;i<n.count;i++){const k=key(i);if(!sum.has(k))sum.set(k,new T.Vector3());sum.get(k).add(v.fromBufferAttribute(n,i))}
  for(let i=0;i<n.count;i++){const e=outside(pos[i*3],pos[i*3+2]);if(e>34)continue;f.fromBufferAttribute(n,i);v.copy(sum.get(key(i))).normalize();if(e<=.01)v.set(0,1,0);v.lerp(f,smooth((e-14)/20)).normalize();n.setXYZ(i,v.x,v.y,v.z)}}
 const land=new T.Mesh(g,new T.MeshStandardMaterial({map,vertexColors:true,roughness:1}));land.receiveShadow=land.castShadow=true;land.name='Horizon';scene.add(land);
 // Height of the finished facets. Anything draped over the land follows these,
 // so a ridge between two samples can never poke through it.
 const cells=new Map(),cell=(x,z)=>Math.floor(x/4)+':'+Math.floor(z/4);
 for(let i=0;i<pos.length;i+=9){
  const [ax,ay,az,bx,by,bz,cx,cy,cz]=pos.slice(i,i+9),x1=Math.max(ax,bx,cx),z1=Math.max(az,bz,cz);
  for(let x=Math.floor(Math.min(ax,bx,cx)/4);x<=x1/4;x++)for(let z=Math.floor(Math.min(az,bz,cz)/4);z<=z1/4;z++){const k=x+':'+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(i)}
 }
 // Extra ground laid over the hills in the same soil and colors, lit smoothly.
 horizon.skin=tris=>{
  const pos=[],rgb=[],uv=[];
  for(const t of tris)for(const p of t){
   const col=colorAt(p,1),k=smooth((outside(p.x,p.z)-1.5)/16);pos.push(p.x,p.y,p.z);uv.push((p.x-soilArea.x)/soilArea.wide,1-(p.z-soilArea.z)/soilArea.deep);
   rgb.push(...['r','g','b'].map(q=>1-k+k*Math.min(3,col[q]/Math.max(.02,base[q]))))
  }
  const g=new T.BufferGeometry(),n=new Float32Array(pos.length),sum=new Map(),key=i=>pos[i*3].toFixed(2)+','+pos[i*3+2].toFixed(2);
  tris.forEach(([a,b,c],i)=>{const f=b.clone().sub(a).cross(c.clone().sub(a));for(let j=0;j<3;j++){const k=key(i*3+j);sum.set(k,(sum.get(k)||new T.Vector3()).add(f))}});
  for(const v of sum.values())v.normalize();
  for(let i=0;i<pos.length/3;i++){const v=sum.get(key(i));n[i*3]=v.x;n[i*3+1]=v.y;n[i*3+2]=v.z}
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const m=new T.Mesh(g,land.material);m.receiveShadow=m.castShadow=true;scene.add(m);return m
 };
 horizon.surface=(x,z)=>{
  if(outside(x,z)<=0)return .012+(creek?heightAt(x,z):0);
  let top=-Infinity;
  for(const i of cells.get(cell(x,z))||[]){
   const ax=pos[i],az=pos[i+2],bx=pos[i+3]-ax,bz=pos[i+5]-az,cx=pos[i+6]-ax,cz=pos[i+8]-az,det=bx*cz-cx*bz;if(Math.abs(det)<1e-9)continue;
   const u=((x-ax)*cz-(z-az)*cx)/det,v=((z-az)*bx-(x-ax)*bz)/det;
   if(u>-.001&&v>-.001&&u+v<1.001)top=Math.max(top,pos[i+1]+u*(pos[i+4]-pos[i+1])+v*(pos[i+7]-pos[i+1]))
  }
  return top>-Infinity?top:ground(x,z)
 };
 const lines=sculpt(3);
 for(const r of [...routes].sort((a,b)=>/asphalt|county/.test(a.kind)-/asphalt|county/.test(b.kind))){
  if(r.hidden)continue;
  if(/asphalt|gravel|dirt|taxi|runway|county/.test(r.kind)){roadOut(r,outside,reach);continue}
  if(r.kind==='rail')roadOut(r,outside,reach);
  // Start one step inside the edge so the painted and draped halves overlap.
  let run=[];const flush=()=>{if(run.length>1)layRoute(lines,{...r,list:run},horizon.surface);run=[]};
  r.list.forEach((p,i)=>{
   const near=[r.list[i-1],p,r.list[i+1]].some(q=>q&&outside(q.x,q.z)>0);
   if(near&&outside(p.x,p.z)<reach+12)run.push(p);else flush()
  });flush()
 }
 const m=lines.mesh();m.castShadow=false;m.name='Routes out';
 m.material=m.material.clone();
 // The same grit and wear as the painted roads inside the map.
 const xyz=m.geometry.attributes.position,st=new Float32Array(xyz.count*2);for(let i=0;i<xyz.count;i++){st[i*2]=xyz.getX(i)/13;st[i*2+1]=xyz.getZ(i)/13}
 m.geometry.setAttribute('uv',new T.BufferAttribute(st,2));m.material.map=roadGrain();Object.assign(m.material,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6});
 return land
}
// A road leaving the map keeps the paint, grit and lane lines it had inside. One
// long tile is painted with the same brush at the same scale, then laid over the
// hills. It fades in where the painted ground ends, so there is no join to see.
function roadOut(r,outside,reach){
 const L=r.kind==='runway'||r.kind==='taxi'?24:25,W=r.width+(r.kind==='rail'?4.6:2.4),dense=dirtSize/(creek?creekLand.wide:groundSpan),c=document.createElement('canvas');
 const across=c.width=Math.round(W*dense),along=c.height=Math.round(L*dense);
 const g=c.getContext('2d'),roll=sceneryRandom(r.width*9+7);
 g.scale(across/W,along/L);g.translate(W/2,0);g.lineCap='butt';
 const grit=(n,wide,draw)=>{for(let i=0;i<n;i++){const x=(roll()-.5)*wide,z=roll()*L,mark=draw(i);for(const o of [-L,0,L])g.fillRect(x,z+o,...mark)}};
 if(r.kind==='county')countyRoad(g,L,roll,grit);
 else{
  const straight={...r,list:[-L,0,L,2*L].map(z=>V(0,z))};
  for(const layer of roadBrush(g))layer(straight);
  if(r.kind==='rail')for(let i=0;i<L*100;i++){const z=roll()*(L-1.6);ballastSpeck(g,o=>o,(o,a)=>z+a,i,roll)}
  else grit(Math.round(L/1.5*16),r.width,i=>{g.fillStyle=i%2?'#ffe9c11c':'#1d15102a';return [.1+roll()*.5,.06+roll()*.14]})
 }
 const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.wrapT=T.RepeatWrapping;map.anisotropy=8;
 const pos=[],uv=[],shade=[],ids=[],n=Math.max(2,Math.round(W/(r.kind==='rail'?.34:.8))),lift=/asphalt|county/.test(r.kind)?.05:.025;
 let run=0,last=null;
 for(let i=1;i<r.list.length;i++){
  const a=r.list[i-1],b=r.list[i],l=a.distanceTo(b),near=[a,b].some(p=>outside(p.x,p.z)>-r.width)&&outside(a.x,a.z)<reach+12;
  if(near){
   const side=k=>{const p=r.list[Math.max(0,k-1)],q=r.list[Math.min(r.list.length-1,k+1)];return new T.Vector3(q.z-p.z,0,p.x-q.x).normalize()},sa=side(i-1),sb=side(i),steps=Math.max(1,Math.ceil(l/.75));
   for(let k=last===i-1?1:0;k<=steps;k++){
    const t=k/steps,p=a.clone().lerp(b,t),s=sa.clone().lerp(sb,t);
    for(let j=0;j<=n;j++){
     const o=(j/n-.5)*W,x=p.x+s.x*o,z=p.z+s.z*o,d=outside(x,z),y=horizon.surface(x,z);
     // Loose stone lies in the bed of a cutting. It does not climb the walls.
     const lie=r.kind==='rail'?1-smooth((Math.abs(y-horizon.surface(p.x,p.z))-.1)/.28):1;
     pos.push(x,y+(d>0?lift*smooth(d/2)+.012:.012),z);uv.push(j/n,1-(run+l*t)/L);shade.push(1,1,1,smooth((d+.5)/.45)*lie)
    }
    const e=pos.length/3-n-1;
    if(k||last===i-1)for(let j=0;j<n;j++){const u=e+j,v=u-n-1;ids.push(v,u,v+1,v+1,u,u+1)}
   }
   last=i
  }
  run+=l
 }
 if(!ids.length)return;
 const shape=new T.BufferGeometry();shape.setAttribute('position',new T.Float32BufferAttribute(pos,3));shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2));shape.setAttribute('color',new T.Float32BufferAttribute(shade,4));shape.setIndex(ids);shape.computeVertexNormals();
 const m=new T.Mesh(shape,new T.MeshStandardMaterial({map,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6}));
 m.receiveShadow=true;m.name='Road out';m.renderOrder=/asphalt|county/.test(r.kind)?-1:-2;scene.add(m)
}
// Drape a track, stream or railway over the outer ground.
let grain;
function roadGrain(){
 if(grain)return grain;
 const c=document.createElement('canvas'),n=c.width=c.height=1024,g=c.getContext('2d'),r=sceneryRandom(77),k=n/13;
 g.fillStyle='#f4f4f4';g.fillRect(0,0,n,n);
 for(let i=0;i<2000;i++){const w=(.1+r()*.5)*k,h=(.06+r()*.14)*k,x=r()*n,y=r()*n;g.fillStyle=i%2?'rgba(255,255,255,.35)':'rgba(70,58,48,.085)';for(const ox of [0,-n])for(const oy of [0,-n])g.fillRect(x+ox,y+oy,w,h)}
 grain=new T.CanvasTexture(c);grain.encoding=T.sRGBEncoding;grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.anisotropy=8;return grain
}
function layRoute(s,{list,width,kind},ground){
 const side=list.map((p,i)=>{const a=list[Math.max(0,i-1)],b=list[Math.min(list.length-1,i+1)];return new T.Vector3(b.z-a.z,0,a.x-b.x).normalize()});
 const lift=.03;
 const at=(i,o,h)=>{const p=list[i].clone().addScaledVector(side[i],o);p.y=ground(p.x,p.z)+h+lift;return p};
 const band=(a,b,h,color,every=1,from=0,span=1)=>{
  const n=Math.max(1,Math.round((b-a)/1.1));
  for(let i=from;i<list.length-1;i+=every){
   const e=Math.min(list.length-1,i+span),tone=.97+.06*s.roll();if(e<=i)continue;
   for(let k=0;k<n;k++){const u=a+(b-a)*k/n,v=a+(b-a)*(k+1)/n;s.quad(at(i,u,h),at(i,v,h),at(e,v,h),at(e,u,h),color,tone)}
  }
 };
 const w=width/2;
 if(kind==='wash'){
  // Same wandering banks and churned gravel as the painted bed inside the map.
  const bank=i=>1.78+.39*Math.sin(list[i].z*.59)+.1*Math.sin(list[i].z*7.3),lip=list.map(()=>.34+.5*s.roll());
  const cell=(i,a,b,h,color)=>s.quad(at(i,a(i),h),at(i,b(i),h),at(i+1,b(i+1),h),at(i+1,a(i+1),h),color,.97+.05*s.roll());
  for(let i=0;i<list.length-1;i++){
   for(const q of [-1,1])cell(i,j=>q>0?bank(j)-.1:-bank(j)-lip[j],j=>q>0?bank(j)+lip[j]:.1-bank(j),.02,0x9c6540);
   for(let k=0;k<6;k++)cell(i,j=>bank(j)*(k/3-1),j=>bank(j)*((k+1)/3-1),.035,s.roll()<.3?0xcf9a65:0xd7a16c)
  }
 }else if(kind==='rail'){
  // Sleepers and rail only. The ballast under them is brushed on like a road.
  let run=0;
  for(let i=0;i<list.length-1;i++){
   const a=at(i,0,0),b=at(i+1,0,0),l=a.distanceTo(b),v=b.clone().sub(a),turn=-Math.atan2(v.z,v.x),tip=Math.asin(clamp(v.y/(l||1),-1,1));
   for(;run<l;run+=.75){const p=a.clone().lerp(b,run/l);s.geo(sceneryBox,p.x,p.y+.04,p.z,.22,.1,3.08,s.roll()<.5?iron:shadeHex(iron,1.1),0,turn,tip)}
   run-=l
  }
  for(const q of [-1,1])for(let i=0;i<list.length-1;i++){const a=at(i,q*.85,.115),b=at(i+1,q*.85,.115),v=b.clone().sub(a),l=v.length();s.geo(sceneryBox,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,l+.03,.11,.104,0x817e74,0,-Math.atan2(v.z,v.x),Math.asin(clamp(v.y/(l||1),-1,1)))}
 }
}
// Scatter planting and rock over the outer land, away from its roads.
function wild(list,seed=1){
 const roll=sceneryRandom(seed),rocks=sculpt(seed+5);let stones=0;
 for(const {kind,count,near=5,far=62,size=[1,2],spread=1,gap=1.4,color,where} of list)for(let i=0,tries=0;i<count&&tries<count*6;tries++){
  const reach=(horizon.reach||fieldLimit)+far,x=(horizon.across||0)+(roll()*2-1)*reach,z=(horizon.middle||0)+(roll()*2-1)*reach,d=horizon.outside(x,z);
  if(d<near||d>far||horizon.clearance(x,z)<gap+size[1]*(kind==='stone'?.6:.22)||where&&!where(x,z,d)||operation?.inField?.(x,z))continue;
  // Keep the first rows short so they cannot cover the edge of play.
  const h=(size[0]+(size[1]-size[0])*roll())*(kind==='stone'?1:Math.min(1,.45+d/22));i++;
  const y=horizon.ground(x,z);
  if(kind==='stone'){stone(rocks,x,y+h*.16,z,h*(1+roll()*.7),h*.85,h*(1+roll()*.5),color);stones++}
  else plant(kind,x,z,h,spread,y)
 }
 if(stones)rocks.mesh().name='Far stone';
 flushPlants()
}
// Low growth and broken rock along the inside edge, clear of anything built.
function softenEdge(kinds,count,seed=4,inner=3.4){
 const roll=sceneryRandom(seed+fieldLimit);
 for(let i=0;i<count;i++){
  const a=roll()*4,side=Math.floor(a),t=(a-side)*2-1,depth=roll()**1.6*inner,l=fieldLimit+.8;
  const [x,v]=[[t*l,l-depth],[t*l,depth-l],[l-depth,t*l],[depth-l,t*l]][side],z=v>0?v*(fieldSouth+.8)/l:v;
  if(horizon.clearance(x,z)<.9||operation?.paved?.(x,z)||operation?.inField?.(x,z)||blocks.some(b=>Math.abs(b.x-x)<b.w/2+.4&&Math.abs(b.z-z)<b.d/2+.4))continue;
  const [kind,lo,hi]=kinds[Math.floor(roll()*kinds.length)];plant(kind,x,z,lo+(hi-lo)*roll())
 }
}

// ---------------------------------------------------------------- Regions
const terraces=(k,steps)=>{const v=k*steps,i=Math.floor(v);return (i+smooth((v-i-.55)/.4))/steps};
const inSun=(list,x,z,scale=5)=>list[Math.floor(terrainNoise(x,z,scale,3)*list.length*.999)];
const regions={
 // Mesas and washes of the open desert.
 desert:{
  height:(x,z,d)=>{const m=terrainNoise(x,z,31,1)*.7+terrainNoise(x,z,13,2)*.3;return .7+1.5*terrainNoise(x,z,10,4)+15*terraces(smooth((m-.42)/.42),3)*smooth((d-9)/26)},
  tone:(x,z,d,y,n)=>n<.8?[0x94543a,0xb06b43,0x844a34,0xa6603c][Math.floor(y*1.15+terrainNoise(x,z,16))%4]:y>6?inSun([0xbc8a55,0xa97a4a],x,z):inSun([0xb98d55,0xad8049,0xa6864f,0x9c8450],x,z,7),
  wild:[{kind:'stone',count:90,near:2,size:[.8,2.6],color:0xa9693f},{kind:'mesquite',count:70,near:4,size:[2,3.4]},{kind:'scrub',count:260,near:1.5,far:40,size:[.5,1.1]},{kind:'snag',count:10,near:6,size:[2.4,3.6]}],
  edge:[['scrub',.4,.95],['scrub',.4,.95],['mesquite',1.3,2.1]]
 },
 // Rolling fields in strips, broken by windbreaks.
 farmland:{
  height:(x,z,d)=>.3+3.4*terrainNoise(x,z,33,2)*smooth((d-3)/24)+.5*terrainNoise(x,z,9,1)+5*smooth((d-44)/40)*terrainNoise(x,z,24,5),
  tone:(x,z,d)=>{
   const i=Math.floor((x+6*Math.sin(z*.03))/27),j=Math.floor((z+5*Math.sin(x*.04))/21),k=Math.abs(Math.sin(i*12.3+j*45.1)*999)%1,row=((j+i)%2?x:z)*.62;
   return d<4?0x9c8a4c:k<.26?(Math.floor(row)%2?0xc6a04c:0xb58e40):k<.5?(Math.floor(row)%2?0x7f8c40:0x6f7d39):k<.72?(Math.floor(row)%2?0x9f7447:0x8f673f):inSun([0x8f9348,0x9c9a50],x,z)
  },
  wild:[{kind:'oak',count:60,near:5,size:[4.2,6.6]},{kind:'bush',count:80,near:2,far:50,size:[.8,1.5]},{kind:'scrub',count:120,near:1,far:26,size:[.5,1]},{kind:'stone',count:14,near:4,size:[.7,1.4],color:0x9a8a70}],
  edge:[['scrub',.4,.9],['bush',.6,1.1]]
 },
 // A pass between forested mountains.
 mountains:{
  height:(x,z,d)=>1+2*terrainNoise(x,z,11,2)+Math.min(34,d*.6)*(.42+.8*terrainNoise(x,z,24,1))+3*terrainNoise(x,z,7,5)*smooth((d-14)/10),
  tone:(x,z,d,y,n)=>n<.72||y>19?inSun([0x7d7262,0x8d8170,0x6e6558,0x978a74],x,z,4):y>11?inSun([0x6f7547,0x7c7a4e,0x857b58],x,z):inSun([0x71803f,0x65763b,0x7f8347],x,z),
  wild:[{kind:'pine',count:430,near:4.5,far:60,size:[4,7.2],spread:1.15,gap:.8},{kind:'stone',count:80,near:2,size:[1,3.6],color:0x85796a},{kind:'bush',count:80,near:1.5,far:24,size:[.6,1.2]},{kind:'scrub',count:90,near:1,far:20,size:[.4,.9]}],
  edge:[['bush',.6,1.1],['scrub',.4,.9],['pine',1.5,2.6]]
 },
 // Broken hills behind an old rail town.
 badlands:{
  height:(x,z,d)=>.6+1.6*terrainNoise(x,z,10,4)+Math.min(17,d*.42)*(.3+.95*terrainNoise(x,z,22,2)),
  tone:(x,z,d,y,n)=>n<.78?inSun([0x7f6146,0x8f6d4c,0x70563f],x,z,4):inSun([0x9b8559,0x8d7a50,0xa38a58,0x837a4c],x,z,7),
  wild:[{kind:'mesquite',count:90,near:4,size:[2,3.6]},{kind:'stone',count:70,near:2,size:[.8,2.8],color:0x8d7558},{kind:'scrub',count:240,near:1,far:40,size:[.5,1.1]},{kind:'snag',count:12,near:5,size:[2.6,4]}],
  edge:[['scrub',.4,1],['mesquite',1.2,2]]
 },
 // Grassy river bluffs with oaks along the water.
 bluffs:{
  height:(x,z,d)=>.5+1.4*terrainNoise(x,z,11,4)+Math.min(13,d*.42)*terraces(.25+.8*terrainNoise(x,z,26,2),2),
  tone:(x,z,d,y,n)=>n<(x<-44&&x>-80?.35:.8)?inSun([0xb08c5e,0x9c7a51,0xbc9868],x,z,4):inSun([0x87904a,0x7a8644,0x959a52,0x8c8a4c],x,z,8),
  wild:[{kind:'oak',count:110,near:4.5,size:[4,6.8]},{kind:'bush',count:120,near:1.5,far:44,size:[.7,1.5]},{kind:'stone',count:50,near:2,size:[.8,2.4],color:0xa8875f},{kind:'scrub',count:120,near:1,far:26,size:[.5,1]}],
  edge:[['scrub',.4,.9],['bush',.6,1.2],['bush',.6,1.2]]
 },
 // Dunes behind the beach, falling away under the Gulf.
 coast:{
  height:(x,z,d)=>{const s=z-operation.coast(x);return s<0?-.35-1.6*smooth(-s/(Math.abs(x)<91?1:9)):.05+.35*smooth(s/5)+(.5*terrainNoise(x,z,9,4)+4.4*terrainNoise(x,z,21,2)*smooth((d-7)/22))*smooth((s-4)/14)},
  tone:(x,z,d,y)=>{const s=z-operation.coast(x);return s<2.5?0xb39a70:s<9?inSun([0xdcc394,0xd4b988],x,z,5):y>2.4?inSun([0xd2b884,0xc4a873],x,z,5):inSun([0xa1965a,0x8f8c4d,0xaf9c5e,0x87884a],x,z,8)},
  wild:[{kind:'palm',count:80,near:5,size:[5,8]},{kind:'scrub',count:420,near:1.5,far:60,size:[.5,1.2]},{kind:'mesquite',count:70,near:5,size:[1.8,3]},{kind:'stone',count:40,near:2,size:[.8,2],color:0xa08c6c}],
  edge:[['scrub',.4,1],['scrub',.4,1],['scrub',.5,1.1],['bush',.5,1]]
 },
 // Back lots, then wooded hills, around a small town.
 suburb:{
  height:(x,z,d)=>.12+.4*terrainNoise(x,z,12,4)+smooth((d-22)/26)*Math.min(12,d*.3)*(.4+.8*terrainNoise(x,z,22,2)),
  tone:(x,z,d)=>inSun(d<24?[0x7d8a48,0x72803f,0x8a9150,0x808347]:[0x66763c,0x5c6d38,0x758044],x,z,8),
  wild:[{kind:'oak',count:170,near:7,size:[4.4,7],gap:1.6},{kind:'pine',count:90,near:20,size:[5,8]},{kind:'bush',count:140,near:2,far:40,size:[.7,1.4]}],
  edge:[['bush',.6,1.1],['bush',.6,1.1],['scrub',.3,.7]]
 }
};
// Lay the country around a map, then plant it.
function layHorizon(name,routes=[],extra={}){
 const r=regions[name];
 horizon({...r,routes,...extra});
 wild([...r.wild,...(extra.wild||[])].map(w=>extra.where?{...w,where:extra.where}:w),fieldLimit*7+name.length)
}
// Easter egg hint. One short glint every few seconds. Set to false to make players search unaided.
const eggGlints=true;
function glint(x,y,z,seed=0){
 const m=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));
 m.name='Glint';m.position.set(x,y,z);m.visible=eggGlints;scene.add(m);
 if(!glint.map){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.translate(32,32);
  const f=g.createRadialGradient(0,0,0,0,0,13);f.addColorStop(0,'#fff');f.addColorStop(.3,'#ffe9b0aa');f.addColorStop(1,'#ffe9b000');g.fillStyle=f;g.fillRect(-32,-32,64,64);
  g.fillStyle='#fff8e2';for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.beginPath();g.moveTo(0,i%2?-20:-31);g.lineTo(2.2,-2);g.lineTo(-2.2,-2);g.fill()}
  glint.map=new T.CanvasTexture(c)
 }
 if(typeof Image!=="undefined")m.material.map=glint.map;m.scale.setScalar(.001);
 m.onBeforeRender=()=>{const t=(performance.now()/1000+seed*1.7)%4.2,k=t<.7?Math.sin(t/.7*Math.PI):0;m.scale.setScalar(.001+1.15*k*k);m.material.rotation=.5*t};
 return m
}
// ---------------------------------------------------------------- Dry Creek storefronts
// A two-line painted board. The second line is smaller and looks added later.
function shopSign(root,title,note,x,y,z,w,back,ink='#ffeec6'){
 const c=document.createElement('canvas'),tall=note?208:144;c.width=768;c.height=tall;
 const g=c.getContext('2d');g.fillStyle=back;g.fillRect(0,0,768,tall);
 g.strokeStyle=ink;g.lineWidth=6;g.strokeRect(9,9,750,tall-18);g.textAlign='center';g.fillStyle=ink;
 g.font='bold 96px Georgia, serif';g.fillText(title,384,note?100:106,710);
 if(note){g.font='italic 46px Georgia, serif';g.fillText(note,384,174,600);g.fillRect(120,142,70,3);g.fillRect(578,142,70,3)}
 // Sun-bleached paint and flaking.
 for(let i=0;i<260;i++){g.fillStyle=i%3?'#fff2d414':'#1d120c22';g.fillRect(Math.random()*768,Math.random()*tall,2+Math.random()*26,1+Math.random()*3)}
 const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.anisotropy=4;
 const m=new T.Mesh(new T.PlaneGeometry(w,w*tall/768),new T.MeshStandardMaterial({map,roughness:.9}));
 m.position.set(x,y,z);root.add(m);return m
}
function storefront(g,w,d,name,trim){
 const s=sculpt(name.length*7),f=d/2,feed=name.startsWith('FEED'),diner=name==='DINER',parts=name.startsWith('AUTO'),radio=name.startsWith('RADIO'),gas=name.startsWith('LONE');
 const wall=feed?0x9b6b45:diner?0xe9dfc8:parts?0xb0603f:radio?0xc3b9a0:0xe6c79d,dark=shadeHex(wall,.8),lite=shadeHex(wall,1.1),trimDark=shadeHex(trim,.72),h=feed?3.5:3,cap=feed?0x5b4a3a:0x6b6358;
 s.box(0,h/2,0,w,h,d,wall);s.box(0,.2,0,w+.1,.4,d+.1,feed?0x6d5a49:0x8d7763);
 const each=(fn)=>{for(const q of [-1,1])fn(q)};
 if(feed){
  // Board and batten walls behind a tall false front.
  for(let i=0;i<=30;i++){const x=(i/30-.5)*w;for(const q of [-1,1])s.box(x,h/2+.2,q*f,.05,h-.4,.05,i%2?dark:lite)}
  for(let i=0;i<=20;i++){const z=(i/20-.5)*d;each(q=>s.box(q*w/2,h/2+.2,z,.05,h-.4,.05,i%2?dark:lite))}
  for(let i=0;i<9;i++)s.box(0,2.62+i*.235,f+.07,w+.16,.215,.12,[0x8f623f,0xa0714a,0x966844][i%3],0,0,.0015*Math.sin(i*5));
  s.box(0,4.76,f+.09,w+.5,.16,.3,ivory);s.box(0,4.6,f+.06,w+.3,.12,.2,trim);each(q=>{s.box(q*(w/2+.02),3.62,f+.1,.2,2.2,.16,ivory);s.bar([q*2.2,3.4,f-.1],[q*2.2,h+.1,f-1.5],.08,0x6d5137)});
 }else{
  // Parapet with a flashing cap keeps the roof deck low behind it.
  each(q=>{s.box(0,h+.2,q*(f-.08),w,.42,.16,wall);s.box(q*(w/2-.08),h+.2,0,.16,.42,d,wall);s.box(0,h+.43,q*(f-.08),w+.12,.07,.26,ivory);s.box(q*(w/2-.08),h+.43,0,.26,.07,d+.12,ivory);
   s.box(0,h-.12,q*(f+.02),w+.08,.2,.07,trim);s.box(q*(w/2+.02),h-.12,0,.07,.2,d+.08,trim)})
 }
 // Gravel roof deck, seams, patches and rooftop plant.
 s.box(0,h+.04,0,w-.3,.08,d-.3,cap);for(let i=1;i<6;i++)s.box((i/6-.5)*w,h+.09,0,.05,.02,d-.4,shadeHex(cap,.86));for(let i=0;i<5;i++)s.box((s.roll()-.5)*(w-1.6),h+.095,(s.roll()-.5)*(d-1.4),.5+s.roll()*.7,.015,.4+s.roll()*.5,shadeHex(cap,i%2?.8:1.14));
 for(let i=0;i<60;i++)s.box((s.roll()-.5)*(w-.7),h+.09,(s.roll()-.5)*(d-.7),.05,.025,.05,shadeHex(cap,i%2?.7:1.3));
 rooftopUnit(s,-1.35,h+.08,-.55,1,feed?0:.0);roofVent(s,1.7,h+.08,-.9,1.1);roofVent(s,2.25,h+.08,.35,.75);
 s.bar([-.1,h+.2,-.4],[1.1,h+.2,-.4],.07,0x8d4f34);s.bar([1.1,h+.2,-.4],[1.1,h+.2,-1.5],.07,0x8d4f34);for(const x of [.2,.8])s.box(x,h+.13,-.4,.16,.1,.16,0x6b4b30);
 s.box(.7,h+.2,.75,.8,.24,.8,0x8d9290);s.box(.7,h+.34,.75,.88,.05,.88,0x7b807d);s.box(.98,h+.38,.75,.05,.06,.24,0x44413b);
 // Entrance.
 const lit=0x31464d;
 const pane=(x,wide,low=.78,high=2.18)=>{const m=(low+high)/2,t=high-low;s.box(x,m,f+.05,wide+.18,t+.18,.12,trim);s.box(x,m,f+.1,wide,t,.06,lit);s.box(x-wide*.18,m+t*.12,f+.135,wide*.12,t*.62,.01,0x4b6a72,0,0,-.35);for(const u of [-.5,0,.5])s.box(x+u*wide,m,f+.13,.05,t,.05,ivory);s.box(x,high-.38,f+.13,wide,.045,.05,ivory);s.box(x,low-.12,f+.14,wide+.28,.1,.26,shadeHex(wall,1.12))};
 const awning=(x,wide,a,b)=>{const n=Math.round(wide/.24);for(let i=0;i<n;i++)s.box(x+((i+.5)/n-.5)*wide,2.4,f+.42,wide/n,.06,.84,i%2?a:b,.42);for(let i=0;i<n;i++)s.box(x+((i+.5)/n-.5)*wide,2.15,f+.8,wide/n,.16,.03,i%2?a:b);for(const q of [-.5,.5])s.bar([x+q*wide,2.05,f+.05],[x+q*wide,2.22,f+.78],.03,0x4b463e)};
 const door=x=>{s.box(x,1.1,f+.05,1.2,2.24,.12,trimDark);s.box(x,1.06,f+.1,.98,2.08,.07,trim);s.box(x,1.42,f+.14,.7,1.12,.03,lit);s.box(x-.1,1.5,f+.158,.12,.8,.01,0x4b6a72,0,0,-.35);s.box(x,.42,f+.14,.76,.3,.02,trimDark);s.box(x+.38,1.02,f+.18,.05,.3,.07,ivory);s.box(x,.07,f+.32,1.5,.14,.56,0x95816b);s.box(x+.05,1.62,f+.16,.32,.17,.012,0xe9dcc0)};
 if(parts){
  door(-1.95);
  // Roll-up bay with oil stains, tires and a jack out front.
  s.box(.95,1.22,f+.04,3.2,2.5,.14,trimDark);s.box(.95,1.18,f+.1,2.9,2.3,.06,0x8f9791);for(let i=0;i<11;i++)s.box(.95,.18+i*.205,f+.14,2.9,.03,.04,0x6f7772);for(const u of [-.8,0,.8])s.box(.95+u,1.72,f+.14,.52,.3,.03,lit);s.box(.95,.3,f+.17,.34,.07,.06,0x3a3c3a);
  s.box(.95,2.52,f+.2,3.1,.24,.36,0x7b827d);
  for(let i=0;i<4;i++){s.geo(sceneryRod,2.82,.12+i*.2,f+.5,.62,.19,.62,0x23231f);s.geo(sceneryRod,2.82,.12+i*.2,f+.5,.3,.2,.3,0x494a44)}s.geo(sceneryRod,2.35,.34,f+.42,.62,.19,.62,0x23231f,Math.PI/2-.2);s.geo(sceneryRod,2.35,.34,f+.45,.3,.2,.3,0x8b8c84,Math.PI/2-.2);
  for(let r=0;r<9;r++)for(let i=0;i<12;i++)if(s.roll()<.3)s.box((i/11-.5)*(w-.5)+(r%2?.12:0),.55+r*.26,-f-.005,.42,.2,.02,s.roll()<.5?dark:lite);
  if(w<10)shopSign(g,name,'',0,3.07,f+.14,3.7,'#7c3122');
  else{
   // The long store: a display window, a second bay and a full-width sign.
   pane(-4.25,2.7,.62,2.2);awning(-4.25,3.1,trim,ivory);
   for(let i=0;i<9;i++){s.geo(sceneryRod,-5.3+i*.27,.98+(i%3)*.3,f-.16+.24,.24,.05,.24,[0x2b2b28,0xa5a69c,0xb4542f][i%3],Math.PI/2);s.box(-5.3+i*.27,1.95,f+.12,.14,.2,.02,[0xd9b23c,0x3f6f8a,0xc84a32][i%3])}
   s.box(4.5,1.22,f+.04,2.7,2.5,.14,trimDark);s.box(4.5,1.18,f+.1,2.4,2.3,.06,0x8f9791);for(let i=0;i<11;i++)s.box(4.5,.18+i*.205,f+.14,2.4,.03,.04,0x6f7772);for(const u of [-.6,0,.6])s.box(4.5+u,1.72,f+.14,.42,.3,.03,lit);s.box(4.5,2.52,f+.2,2.6,.24,.36,0x7b827d);
   for(const u of [-.75,2.62,3.05,5.92]){s.rod(u,.42,f+.62,.16,.84,0xe0a436);s.rod(u,.6,f+.62,.17,.1,0x37332f)}
   // Painted brick piers divide the front.
   for(const u of [-5.94,-2.72,5.94])s.box(u,1.6,f+.05,.2,2.8,.14,dark);
   // Backing board and braces carry the sign over the parapet.
   s.box(-.4,3.72,f+.02,7.5,1.95,.12,0x5b3024);for(const u of [-3.6,-1.4,.8,3])s.bar([u,3.2,f-1.3],[u,4.5,f-.04],.07,0x6e6257);
   shopSign(g,name,'Tires  •  Batteries  •  Mufflers',-.4,3.72,f+.1,6.9,'#7c3122');
   // More plant on the bigger roof, an exhaust stack and a tire rack out back.
   rooftopUnit(s,3.4,h+.08,1.3,1,0);roofVent(s,-3.9,h+.08,1.2,1);roofVent(s,-4.5,h+.08,-1.8,.8);roofVent(s,4.6,h+.08,-2.3,.9);s.bar([3.4,h+.2,.5],[1.7,h+.2,-.9],.07,0x8d4f34);
   s.box(-3.7,h+.12,-.4,1.7,.12,1.2,0x86a2a8);s.box(-3.7,h+.05,-.4,1.9,.14,1.4,0x4f5352);
   for(let r=0;r<2;r++)for(let i=0;i<8;i++)s.geo(sceneryRod,-4.9+i*.32,.42+r*.72,-f-.42,.64,.22,.64,i%3?0x23231f:0x2f2f2a,0,0,Math.PI/2);for(const y of [.08,.82])for(const q of [-.58,-.26])s.bar([-5.2,y,-f+q],[-2.4,y,-f+q],.05,0x77736a);for(const u of [-5.2,-2.4])for(const q of [-.58,-.26])s.bar([u,0,-f+q],[u,1.5,-f+q],.05,0x77736a)
  }
 }else{
  door(0);each(q=>{pane(q*1.86,1.5,diner?.62:.78);if(!radio&&!gas)awning(q*1.86,1.86,feed?ivory:trim,feed?trim:ivory)});
  if(feed){
   // Sacks, a hand cart, salt blocks and hay on the plank porch.
   s.box(0,.08,f+.5,w+.1,.16,1,0x7c5c3f);for(let i=0;i<15;i++)s.box(-w/2+.2+i*.4,.17,f+.5,.36,.03,.98,i%2?0x8a6848:0x765639);
   for(const [x,y,z,a] of [[-2.5,.3,.55,0],[-2.48,.52,.52,.1],[-1.94,.3,.6,.2],[-2.2,.74,.55,-.1]])s.geo(sceneryBall,x,y,f+z,.6,.23,.4,[0xcdb98c,0xb9a273,0xd8c69d][Math.round(y*9)%3],0,a,0),s.box(x,y+.125,f+z,.26,.014,.2,trim,0,a,0);
   s.box(2.2,.42,f+.55,.92,.48,.5,0xd9ac49);for(const q of [-.25,.25])s.box(2.2+q,.42,f+.55,.04,.5,.52,0x7b5a35);s.box(2.3,.86,f+.55,.86,.42,.48,0xcf9f3e,0,.12);
   shopSign(g,name,'formerly Chuck’s',0,3.72,f+.15,4.9,'#3f4d29')
  }else if(diner){
   for(const y of [2.62,2.76])s.box(0,y,f+.06,w+.06,.07,.08,0xb8402f);for(let i=0;i<24;i++)s.box((i/23-.5)*(w-.1),.4,f+.03,.12,.42,.05,i%2?0xb9c2c2:0x929c9d);
   s.box(0,3.72,f-.35,3.5,.1,.14,0x4b5559);each(q=>s.bar([q*1.5,h,f-.35],[q*1.5,3.8,f-.35],.09,0x4b5559));s.box(0,4.2,f-.35,3.7,.98,.16,0x2f4654);shopSign(g,name,'Open all night',0,4.2,f-.26,3.5,'#a3382a')
  }else shopSign(g,name,'',0,radio?2.64:2.62,f+.16,3.3,'#'+trimDark.toString(16).padStart(6,'0'));
  if(radio){s.bar([2.3,h,-1.6],[2.3,h+2.1,-1.6],.08,0x8c8f8a);for(let i=0;i<4;i++)s.bar([1.9,h+.9+i*.36,-1.6],[2.7,h+.9+i*.36,-1.6],.03,0xc9c7ba);s.geo(sceneryRod,-2.3,h+.52,1,.72,.09,.72,0xc9c5b5,1.05);s.bar([-2.3,h+.52,1],[-2.3,h+.72,1.32],.03,0x5b5f5c);s.box(-2.3,h+.2,.8,.1,.4,.1,0x5b5f5c)}
 }
 // Side and rear walls: windows, meter box, downspouts, crates by the back door.
 each(q=>{for(const z of [-d*.22,d*.22])windowUnit(s,q*w/2,1.5,z,1.05,1.05,q*Math.PI/2,{frame:trim});s.bar([q*(w/2-.12),.1,-f-.08],[q*(w/2-.12),h-.1,-f-.08],.09,0x776556)});
 s.box(-1.2,1.02,-f-.03,1.05,2.12,.08,trimDark);s.box(-1.2,1,-f-.07,.9,2,.05,0x7d7f78);s.box(-1.2,.05,-f-.3,1.3,.1,.6,0x95816b);
 s.box(1.1,1.4,-f-.1,.42,.6,.2,0x7f8580);s.rod(1.1,1.5,-f-.22,.22,.05,0xd3d6cf,Math.PI/2);s.bar([1.1,1.7,-f-.1],[1.1,h,-f-.1],.05,0x5f6560);
 windowUnit(s,2.1,1.6,-f,.9,.7,Math.PI,{frame:trim,bars:3});
 for(const [x,y,z,k] of [[-2.3,.26,-.45,.5],[-2.35,.74,-.42,.42]])s.box(x,y,-f+z,k,k,k,0x9a7448,0,x*2);
 // Blown sand along the footing.
 for(let i=0;i<26;i++){const a=(s.roll()-.5),q=i%2?1:-1;if(i%4<2)s.geo(sceneryBall,a*w,.03,q*(f+.12),.5+s.roll()*.7,.16,.3,0xc18c58);else s.geo(sceneryBall,q*(w/2+.12),.03,a*d,.3,.16,.5+s.roll()*.6,0xc18c58)}
 s.mesh(g);return h
}
