'use strict';
// What things leave behind. Models break along their own panels, trees topple,
// and boulders split, so nothing is swapped for a generic heap.
let lastBlast=null;
const blastAway=(b,spread=0)=>{
 const fresh=lastBlast&&clock-lastBlast.at<.3,a=fresh?Math.atan2(b.x-lastBlast.p.x,b.z-lastBlast.p.z):b.x*2.7+b.z*1.3;
 return a+spread
};
// Cut the visible model into pieces around scattered seeds and throw them outward.
function shatter(b,count,{power=1,burnt=false,floor=0,parent,whole=.7}={}){
 const seeds=[],cells=[],box=new T.Box3(),A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),mid=new T.Vector3();
 for(const m of b.meshes){m.updateWorldMatrix(true,true);box.expandByObject(m)}
 // Instanced parts do not report their true extent, so trust the footprint too.
 const foot=groundV(b.x,b.z);box.expandByPoint(foot.clone().add(new T.Vector3(-b.w/2,0,-b.d/2)));box.expandByPoint(foot.clone().add(new T.Vector3(b.w/2,b.h,b.d/2)));
 const size=box.getSize(new T.Vector3()),roll=sceneryRandom(Math.round(b.x*13+b.z*7)+5);
 for(let i=0;i<count;i++)seeds.push(new T.Vector3(box.min.x+size.x*roll(),box.min.y+size.y*(i+.5)/count,box.min.z+size.z*roll()));
 for(const root of b.meshes)root.traverse(m=>{
  if(!m.isMesh)return;
  const g=m.geometry,p=g.attributes.position,ids=g.index?.array,n=ids?ids.length:p.count,mats=[].concat(m.material);
  // Repeated parts of a model share one instanced mesh.
  const links=joined(g),copies=m.isInstancedMesh?m.count:1,world=new T.Matrix4();
  for(let copy=0;copy<copies;copy++){
   if(m.isInstancedMesh){m.getMatrixAt(copy,world);world.premultiply(m.matrixWorld)}else world.copy(m.matrixWorld);
   // Boards, dials and brackets stay in one piece. Only large panels tear.
   const spans=new Map();
   for(let i=0;i<n;i+=3){
    const key=links[i/3],span=spans.get(key)||spans.set(key,new T.Box3()).get(key);
    for(let j=0;j<3;j++)span.expandByPoint(A.fromBufferAttribute(p,ids?ids[i+j]:i+j).applyMatrix4(world))
   }
   for(let i=0;i<n;i+=3){
   const at=[0,1,2].map(j=>ids?ids[i+j]:i+j),span=spans.get(links[i/3]);
   [A,B,C].forEach((v,j)=>v.fromBufferAttribute(p,at[j]).applyMatrix4(world));
   if(span.min.distanceTo(span.max)<whole)span.getCenter(mid);else mid.copy(A).add(B).add(C).multiplyScalar(1/3);
   if(mid.y<box.min.y+floor)continue;
   let best=0,near=1e9;seeds.forEach((s,k)=>{const d=s.distanceToSquared(mid);if(d<near){near=d;best=k}});
   const group=g.groups.find(q=>i>=q.start&&i<q.start+q.count),mat=mats[group?.materialIndex||0]||mats[0];
   const cell=cells[best]??=new Map();
   if(!cell.has(mat))cell.set(mat,{pos:[],rgb:[],uv:[]});
   const part=cell.get(mat);
   for(const [j,v] of [A,B,C].entries()){
    part.pos.push(v.x,v.y,v.z);
    if(g.attributes.color)part.rgb.push(g.attributes.color.getX(at[j]),g.attributes.color.getY(at[j]),g.attributes.color.getZ(at[j]));
    if(g.attributes.uv)part.uv.push(g.attributes.uv.getX(at[j]),g.attributes.uv.getY(at[j]))
   }
   }
  }
 });
 for(const cell of cells){
  if(!cell)continue;
  const bounds=new T.Box3(),g=new T.Group(),contact=[];
  for(const {pos} of cell.values())for(let i=0;i<pos.length;i+=3)bounds.expandByPoint(A.set(pos[i],pos[i+1],pos[i+2]));
  const center=bounds.getCenter(new T.Vector3());g.position.copy(center);
  for(const [mat,{pos,rgb,uv}] of cell){
   const o=new T.BufferGeometry();
   for(let i=0;i<pos.length;i+=3){pos[i]-=center.x;pos[i+1]-=center.y;pos[i+2]-=center.z}
   const step=Math.max(1,Math.ceil(pos.length/3/20))*3;
   for(let i=0;i<pos.length;i+=step)contact.push(new T.Vector3(pos[i],pos[i+1],pos[i+2]));
   o.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   if(rgb.length===pos.length)o.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   if(uv.length*3===pos.length*2)o.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   o.computeVertexNormals();
   // A torn panel shows both faces.
   const skin=torn(burnt&&!kids&&roll()<.6?char(mat):mat),m=new T.Mesh(o,skin);
   m.castShadow=m.receiveShadow=true;g.add(m)
  }
  (parent||scene).add(g);fogObject(g);
  const out=center.clone().sub(groundV(b.x,b.z)).setY(0),a=blastAway(b,(roll()-.5)*2.4);
  const v=out.normalize().multiplyScalar(1.1+roll()).add(V(Math.sin(a),Math.cos(a)).multiplyScalar(1+1.3*roll())).multiplyScalar(power);v.y=(2.2+3*roll())*power;
  effects.push({m:g,contact,debris:true,v,spin:V(8*(roll()-.5),8*(roll()-.5),5*(roll()-.5)),ttl:7})
 }
}
// Label each triangle with the connected part it belongs to.
const partLabels=new WeakMap();
function joined(g){
 if(partLabels.has(g))return partLabels.get(g);
 const p=g.attributes.position,ids=g.index?.array,n=ids?ids.length:p.count,seen=new Map(),up=[],find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};
 for(let i=0;i<n;i++){
  const k=ids?ids[i]:i,key=[p.getX(k),p.getY(k),p.getZ(k)].map(v=>v.toFixed(3)).join();
  const t=Math.floor(i/3);if(i%3===0)up[t]=t;
  if(seen.has(key))up[find(t)]=find(seen.get(key));else seen.set(key,t)
 }
 const labels=up.map((_,i)=>find(i));partLabels.set(g,labels);return labels
}
const tornPaint=new WeakMap();
function torn(mat){
 if(mat.side===T.DoubleSide)return mat;
 if(!tornPaint.has(mat)){const c=mat.clone();c.side=T.DoubleSide;tornPaint.set(mat,c)}
 return tornPaint.get(mat)
}
function brokenFixture(b){
 const g=new T.Group();scene.add(g);
 shatter(b,b.barricade||b.h<.6?8:14,{parent:g,power:b.h<.6?.8:1,whole:b.barricade?9:.7});
 const s=sculpt(Math.round(b.x*5+b.z*9)+3),tone=b.kind==='crate'?[0xb5763f,0xe9e2d2,0xd9691f]:[0x8b8f8d,0x5c5f5e,0xd8d2bf];
 for(let i=0;i<18;i++){const a=i*2.4,r=.25+.5*s.roll(),x=r*(b.w+.4)*Math.sin(a),z=r*(b.d+.4)*Math.cos(a);s.box(x,heightAt(b.x+x,b.z+z)-heightAt(b.x,b.z)+.015,z,.05+.14*s.roll(),.02,.03+.08*s.roll(),tone[i%3],0,a,.2*s.roll())}
 s.mesh(g).position.copy(groundV(b.x,b.z));return g
}
// Petrol pump: torn stump on its plinth, sprung pipework, a hose, and a fire that burns out.
function pumpRemains(b){
 const g=new T.Group(),root=b.meshes[0],s=sculpt(Math.round(b.x*7+b.z*5)+11),soot=c=>kids?c:shadeHex(c,.28+.35*s.roll());
 scene.add(g);
 shatter(b,11,{power:1.5,burnt:true,floor:.3,parent:g});
 const base=new T.Group();g.add(base);base.position.copy(root.position);base.quaternion.copy(root.quaternion);
 s.box(0,.08,0,.81,.16,.69,0x77746a);
 // Casing walls, ripped to different heights and splayed outward.
 const n=22,ring=[];
 for(let i=0;i<=n;i++){
  const a=i%n/n*Math.PI*2,k=1/Math.max(Math.abs(Math.sin(a))/.325,Math.abs(Math.cos(a))/.26),h=.24+.36*Math.abs(Math.sin(i%n*2.3))+.1*s.roll();
  ring.push([new T.Vector3(k*Math.sin(a),.16,k*Math.cos(a)),new T.Vector3(k*1.16*Math.sin(a),i===n?ring[0][1].y:h,k*1.16*Math.cos(a))])
 }
 for(let i=0;i<n;i++){
  const [p,q]=ring[i],[o,r]=ring[i+1],c=soot(i%4?0xc02a1c:0x8a8578);
  s.quad(p,o,r,q,c);s.quad(p,q,r,o,soot(0x4a3a31))
 }
 s.rod(-.09,.36,.03,.09,.5,soot(0x7a766c),.16,0,.2);s.rod(.1,.3,-.05,.07,.36,soot(0x7a766c),-.3,0,-.24);
 s.box(.02,.24,.02,.3,.16,.24,soot(0x5c5a52),.2,.5,.1);s.rod(-.02,.36,.06,.2,.06,soot(0x86733e),.5,0,.3);
 // The hose lands in loops with its nozzle at the end.
 let from=[.36,.2,.1];for(let i=1;i<=26;i++){const a=i*.42,r=.52+.018*i,to=[.42+r*Math.sin(a)*.8,.032+(i<3?.1/i:0),.25+r*Math.cos(a)*.62];s.bar(from,to,.05,0x23201e);from=to}
 s.box(from[0]+.1,.05,from[2],.24,.07,.07,0x7b776c,0,.4);s.box(from[0]+.21,.045,from[2]+.05,.12,.05,.09,0x2d7f79,0,.4);
 for(let i=0;i<24;i++){const a=i*2.4,r=.55+.95*s.roll();s.box(r*Math.sin(a),.012,r*Math.cos(a),.04+.12*s.roll(),.016,.03+.08*s.roll(),i%4===0?0x9fb6b4:soot([0xc02a1c,0xe5ddc6,0x5b5850][i%3]),.2*s.roll(),a,.2*s.roll())}
 s.mesh(base);scorch({x:b.x,z:b.z,w:2.5,d:2.1},base);
 if(!kids)burnOut(base,groundV(b.x,b.z).setY(root.position.y+.4),15);
 return g
}
// A small fire that shrinks to a wisp of smoke, then stops.
const smallFires=[];
function burnOut(owner,p,life){
 smallFires.push({p,owner,until:clock+life});
 let flame=0,smoke=0;
 effects.push({m:new T.Object3D(),ttl:life,step(e,dt,done){
  if(done||!owner.parent?.visible)return;
  const k=e.ttl/life;
  if((flame-=dt)<=0&&k>.25){flame=.1;billow(p.clone().add(V((Math.random()-.5)*.3,(Math.random()-.5)*.3)),V(.05,.03,1.2),'flame',.4+.5*k*Math.random(),.45,.9)}
  if((smoke-=dt)<=0){smoke=.3;billow(p.clone().setY(p.y+.3),V(.4,.1,1),'soot',.6+1.1*k,2.4,.25+.4*k)}
 }})
}
// Colour of the rock itself, whether it is a mesh or part of a batch.
function stoneTone(b){
 const c=new T.Color(),i=b.instances[0],m=b.meshes[0];let mesh=null;
 if(i?.m.instanceColor)c.fromArray(i.m.instanceColor.array,i.i*3);
 else{
  m?.traverse(o=>{if(o.isMesh)mesh??=o});
  if(!mesh)return operation?.stone||0xa8693f;
  const paint=mesh.geometry.attributes.color;
  if(paint){const n=Math.min(paint.count,300);c.setRGB(0,0,0);for(let k=0;k<n;k++){c.r+=paint.getX(k)/n;c.g+=paint.getY(k)/n;c.b+=paint.getZ(k)/n}}
  else c.copy(mesh.material.color)
 }
 return c.convertLinearToSRGB().getHex()
}
function splitStone(b){
 const g=new T.Group(),s=sculpt(Math.round(b.x*11+b.z*3)+17),tone=stoneTone(b),w=Math.min(b.w,3.6),d=Math.min(b.d,3.2),size=Math.min(w,d);
 scene.add(g);g.position.copy(groundV(b.x,b.z));
 const drop=(x,z)=>heightAt(b.x+x,b.z+z)-g.position.y;
 // Halves lie apart with their fresh, paler faces showing.
 const n=size>.9?6:4;
 for(let i=0;i<n;i++){
  const a=b.x+i*2.4,r=i<2?.24:.5,x=r*w*Math.sin(a),z=r*d*Math.cos(a),q=size*(i<2?.52:.2+.2*s.roll()),h=Math.min(.46,q*.7);
  stone(s,x,drop(x,z)+h*.22,z,q*1.35,h,q,tone)
 }
 for(let i=0;i<26;i++){
  const a=i*2.4+b.z,r=.3+.55*Math.sqrt(s.roll()),x=r*(w+.5)*Math.sin(a),z=r*(d+.5)*Math.cos(a),q=.05+.17*s.roll();
  s.geo(sceneryBall,x,drop(x,z)+q*.22,z,q*.75,q*.45,q*.6,i%3?tone:shadeHex(tone,1.22),.4,a,.3)
 }
 s.mesh(g);
 for(let i=0;i<9;i++){
  const q=.1+.14*s.roll()*Math.min(1.6,size),k=sculpt(i+Math.round(b.x)),m=new T.Group(),a=i*.7;
  stone(k,0,0,0,q*2,q*1.4,q*1.6,i%3?tone:shadeHex(tone,1.2),undefined,sceneryBall);k.mesh(m);
  m.position.copy(g.position).add(V(.3*w*Math.sin(a),.3*d*Math.cos(a),Math.min(b.h,1.2)*.6));scene.add(m);
  const p=m.children[0].geometry.attributes.position,contact=[];for(let j=0;j<p.count;j+=9)contact.push(new T.Vector3().fromBufferAttribute(p,j));
  g.userData.loose=(g.userData.loose||[]);g.userData.loose.push(m);
  const v=V((1.5+2.4*s.roll())*Math.sin(a),(1.5+2.4*s.roll())*Math.cos(a),2.5+2.5*s.roll());
  effects.push({m,contact,debris:true,v,spin:V(7*(s.roll()-.5),7*(s.roll()-.5),5),ttl:7})
 }
 for(let i=0;i<5;i++)billow(g.position.clone().add(V(.3*w*Math.sin(i*1.3),.3*d*Math.cos(i*1.3),.3)),V(1.3*Math.sin(i*1.3),1.3*Math.cos(i*1.3),.5),'dust',1+size*.7,1.1,.6);
 return g
}
// The trunk snaps and goes over away from the blast. The crown bursts where it lands.
function felledTree(b){
 const g=new T.Group(),s=sculpt(Math.round(b.x*3+b.z*11)+23),at=groundV(b.x,b.z),a=blastAway(b,.5*(s.roll()-.5)),box=new T.Box3();
 let plant=null;b.meshes[0]?.traverse(m=>{if(m.isMesh)plant??=m});
 b.meshes[0]?.updateWorldMatrix(true,true);if(b.meshes[0])box.setFromObject(b.meshes[0]);
 const tall=b.meshes[0]?box.max.y-box.min.y:b.h*1.6,form=b.meshes[0]?.userData.form||'pine',r=form==='mesquite'?.13:form==='pine'?tall*.028:tall*.034,bark=form==='palm'?0x8c7350:form==='pine'?tall>12?0x6b4632:0x5f432e:0x6b5238;
 const leaf={pine:[0x2b4835,0x3e6347,0x587d50],oak:[0x35522a,0x4c6d33,0x6d8b41],mesquite:[0x4d6535,0x6b8042,0x8a9c56],palm:[0x3f5f30,0x5d7e3b,0x829a4c]}[form];
 scene.add(g);g.position.copy(at);
 // Splintered stump.
 const t=sculpt(31),n=11,cut=.42;
 t.turned(0,0,[[-.05,r*1.7],[.1,r*1.25],[cut,r*1.05]],bark,n);t.rod(0,cut-.02,0,r*2,.04,0xb98d58);
 for(let i=0;i<n;i++){const q=i*2*Math.PI/n,h=.1+.3*t.roll();t.geo(sceneryRod,r*.85*Math.sin(q),cut+h/2,r*.85*Math.cos(q),r*.42,h,r*.24,i%3?0xc79a62:bark,.14*Math.cos(q),0,-.14*Math.sin(q))}
 t.mesh(g);
 // Trunk, limbs and crushed greenery on the ground, built along +z.
 const down=new T.Group(),long=Math.min(tall*.7,tall>12?10.5:5.6),lie=z=>heightAt(at.x+z*Math.sin(a),at.z+z*Math.cos(a))-at.y;
 g.add(down);down.rotation.y=a;
 const parts=5,point=i=>{const z=.55+i*long/parts;return [.1*Math.sin(i*1.9),lie(z)+r*(1-.12*i)*.85,z]};
 for(let i=0;i<parts;i++)s.bar(point(i),point(i+1),2*r*(1-.13*i),i%2?bark:shadeHex(bark,1.12));
 for(let i=0;i<6;i++){const q=i*2.4+1;s.geo(sceneryRod,.7*r*Math.sin(q),lie(.5)+r*.9+.7*r*Math.cos(q),.44,r*.4,.36,r*.26,0xc79a62,Math.PI/2+.2*Math.cos(q),0,.2*Math.sin(q))}
 for(let i=0;i<(form==='palm'?11:12);i++){
  const side=i%2?1:-1,palm=form==='palm',z=palm?long+.4:long*(.38+.055*i),x=side*(.45+.55*s.roll()),e=[palm?1.5*Math.sin(i*.6-3):x,lie(z)+.07+.12*s.roll(),palm?z+1.5*Math.cos(i*.6-3)*.8:z+.45*s.roll()+.25];
  s.bar([0,lie(z)+r*.7,z],e,palm?.05:.07,palm?leaf[1]:bark);
  if(palm){for(let j=1;j<7;j++)for(const q of [-1,1]){const k=j/6;s.box(e[0]*k+.1*q,e[1]*k+.05,z+(e[2]-z)*k,.3,.012,.07,leaf[j%3],.1,q*.6+i*.6,q*.15)}}
  else if(form==='pine')for(let j=0;j<5;j++){const k=.35+.16*j;s.geo(sceneryBall,e[0]*k+.14*Math.sin(j*2),e[1]+.03,z+(e[2]-z)*k+.14*Math.cos(j*2),.24,.08,.1,leafTone(leaf),0,j*1.3,0,.1)}
  else for(let j=0;j<3;j++)leafBall(s,e[0]*(.7+.3*j),e[1]+.05,e[2]+.25*(j-1),.2+.13*s.roll(),leaf,.5)
 }
 for(let i=0;i<34;i++){const q=i*2.4,k=Math.sqrt(s.roll())*1.5,x=k*Math.sin(q),z=long*.75+k*1.2*Math.cos(q);s.box(x,lie(z)+.012,z,.08+.1*s.roll(),.012,.04+.05*s.roll(),i%4?leaf[i%3]:bark,0,q,0)}
 s.mesh(down);
 if(!plant)return g;
 down.visible=false;
 const fall=new T.Group(),top=b.meshes[0].clone(),axis=V(Math.cos(a),-Math.sin(a)),time=.75+tall*.075;g.add(fall);fall.position.y=cut;
 top.visible=true;top.position.set(0,-cut,0);fall.add(top);
 effects.push({m:new T.Object3D(),ttl:time,step(e,dt,done){
  if(!fall.visible)return;
  const k=done?1:1-e.ttl/time;fall.quaternion.setFromAxisAngle(axis,1.5*k**2.3);
  if(!done&&k<.995)return;
  fall.visible=false;g.remove(fall);down.visible=true;
  if(!g.visible)return;
  for(let i=0;i<46;i++){
   const q=i*2.4,z=long*(.35+.75*Math.random()),p=at.clone().add(V(z*Math.sin(a)+.9*Math.sin(q),z*Math.cos(a)+.9*Math.cos(q),.3+1.3*Math.random()));
   const m=prop(p.x,p.z,p.y,.07,.12,.05,leaf[i%3],rock);fogObject(m);
   effects.push({m,v:V(2.4*Math.sin(q),2.4*Math.cos(q),2+2.5*Math.random()),spin:V(6,8,5),ttl:.5+.5*Math.random()})
  }
  for(let i=0;i<5;i++){const z=long*(.2+.2*i);billow(at.clone().add(V(z*Math.sin(a),z*Math.cos(a),.15)),V((i%2?1:-1)*1.6*Math.cos(a),(i%2?-1:1)*1.6*Math.sin(a),.4),'dust',1.7,1,.5)}
 }});
 return g
}
// ---- Glass breaks on High and Ultra (the "Breakable glass" choice in quality.js). It is looks only: a
// broken window still stops sight and rounds, so the graphics level never changes a fight.
// Clear panes are found by their material. Painted ones are found by these colours in the model's paint.
const paneTones=[0x2b4552,0x234651,0x22343d,0x1c2d36,0x3c2c26,0x31464d,0xffd98a],glintTones=[0x7b9ca4,0x7ea0a4];
const glassOf=new WeakMap(),paneShapes=[new WeakMap(),new WeakMap()],glassRoll=sceneryRandom(77);
let glassList=[],glassListed=-9,strays=0,toneList;
const clearPane=m=>!!m.userData.glass||m.material===vehicleGlass.material||m.material.name==='glass'||Object.values(hueyGlass).includes(m.material);
// Connected triangles of glass in a shape: [{tris, box, kind}], in the shape's own space.
function panesIn(g,clear){
 const kept=paneShapes[+clear];if(kept.has(g))return kept.get(g);
 const p=g.attributes.position,c=g.attributes.color,ids=g.index?.array,tris=[],kinds=[],out=new Map(),v=new T.Vector3();
 toneList??=[...paneTones,...glintTones].map(t=>new T.Color(t).convertSRGBToLinear());
 for(let i=g.drawRange.start,end=Math.min(i+g.drawRange.count,ids?ids.length:p.count);i<end;i+=3){
  let kind=clear?0:-1;
  if(!clear&&c){const j=ids?ids[i]:i,r=c.getX(j),n=c.getY(j),b=c.getZ(j);kind=toneList.findIndex(t=>{const k=n/t.g;return k>.9&&k<1.1&&Math.abs(r/t.r-k)<.01&&Math.abs(b/t.b-k)<.01})}
  if(kind>=0){tris.push(i);kinds.push(clear?'clear':kind<paneTones.length?'painted':'glint')}
 }
 if(tris.length){
  const only=new T.BufferGeometry(),xyz=[];for(const i of tris)for(let j=0;j<3;j++)xyz.push(...v.fromBufferAttribute(p,ids?ids[i+j]:i+j).toArray());
  only.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  joined(only).forEach((label,n)=>{
   const key=label+kinds[n];if(!out.has(key))out.set(key,{tris:[],box:new T.Box3(),kind:kinds[n]});
   const q=out.get(key);q.tris.push(tris[n]);for(let j=0;j<3;j++)q.box.expandByPoint(v.fromArray(xyz,n*9+j*3))
  })
 }
 const list=[...out.values()];kept.set(g,list);return list
}
function glassEntry(m,unit){
 let e=glassOf.get(m);if(e&&(e.own||e.shape===m.geometry))return e;
 const clear=clearPane(m);let panes;
 if(m.isInstancedMesh){
  if(!clear)return null;
  const g=m.geometry,at=new T.Matrix4();if(!g.boundingBox)g.computeBoundingBox();
  panes=Array.from({length:m.count},(_,i)=>{m.getMatrixAt(i,at);return {copy:i,box:g.boundingBox.clone().applyMatrix4(at),kind:'clear'}})
 }else panes=panesIn(m.geometry,clear).map(q=>({...q,tris:q.tris.slice(),box:q.box.clone()}));
 if(!panes.length)return null;
 const ball=panes.reduce((b,q)=>b.union(q.box),new T.Box3()).getBoundingSphere(new T.Sphere());
 // The parts of a closed building are hidden behind one joined mesh that uses the same points.
 e={m,unit,panes,ball,shape:m.geometry,part:m.geometry.drawRange.count!==Infinity,was:new Map(),cracks:[]};
 glassOf.set(m,e);return e
}
function listGlass(){
 glassListed=clock;glassList=[];
 const owner=new Map(units.filter(u=>u.tank).map(u=>[u.root,u]));
 const walk=(o,u)=>{
  if(o.name.endsWith(' closed'))return;
  u=owner.get(o)||u;
  if(o.isMesh&&!o.isSkinnedMesh&&!o.userData.batch&&!Array.isArray(o.material)){const e=glassEntry(o,u);if(e)glassList.push(e)}
  for(const c of o.children)walk(c,u)
 };
 walk(scene,null)
}
// Every sheet of glass in view that reaches within r of a point.
function glassNear(p,r){
 if(clock-glassListed>2||clock<glassListed)listGlass();
 const c=new T.Vector3();
 return glassList.filter(e=>{
  if(c.copy(e.ball.center).applyMatrix4(e.m.matrixWorld).distanceTo(p)>r+e.ball.radius*e.m.matrixWorld.getMaxScaleOnAxis())return false;
  if(!e.part)for(let o=e.m;o;o=o.parent)if(!o.visible)return false;
  return true
 })
}
// A round that stopped at p flying along v. Says whether it met glass, which takes no bullet hole. On a vehicle in the fight it may pass the canopy first.
function strikeGlass(p,v,reach=.5,unit=null,back=unit?2.4:.5,sheets=null){
 if(!graphics.breaking)return false;
 sheets??=glassNear(p,back+reach).filter(e=>e.unit===unit);
 const way=v.clone().normalize(),from=p.clone().addScaledVector(way,-back),line=new T.Ray(),inv=new T.Matrix4(),at=new T.Vector3();
 let best=null,far=back+reach;
 const near=(e,q,point,d)=>{if(d<far){far=d;best={e,q,at:point.clone()}}};
 for(const e of sheets){
  line.set(from,way).applyMatrix4(inv.copy(e.m.matrixWorld).invert());
  for(const q of e.panes)if(!q.gone&&q.kind!=='glint'&&line.intersectBox(q.box.clone().expandByScalar(.03),at)){const local=at.clone();near(e,q,local,at.applyMatrix4(e.m.matrixWorld).distanceTo(from))}
 }
 // Fire on the hull sends a splinter into the cockpit now and then.
 if(!best&&unit&&back&&++strays%5===0){
  far=1.8;for(const e of sheets)for(const q of e.panes)if(!q.gone&&q.kind!=='glint'){const mid=q.box.getCenter(new T.Vector3());near(e,q,mid,mid.clone().applyMatrix4(e.m.matrixWorld).distanceTo(p))}
 }
 if(!best)return false;
 const {e,q}=best;
 // Cockpits are armored glass: three rounds craze a pane and the fourth breaks it.
 if(unit&&(q.left=(q.left??4)-1)>0)crackGlass(e,q,best.at);else smashGlass(e,q,best.at,way,9);
 return true
}
// A round still in the air, on its next step: it can go in one side of a canopy and out of the other.
function crossGlass(s,p,length){
 if(!graphics.breaking||s.rocket)return;
 for(const u of units)if(u.tank&&u!==s.u&&!u.lost&&(u.enemy!==s.u.enemy||u===s.forced)&&D(u.p,p)<length+3){
  const sheets=glassNear(p,length).filter(e=>e.unit===u);if(sheets.length)strikeGlass(p,s.v,length,u,0,sheets)
 }
}
function blastGlass(p,r){
 if(!graphics.breaking)return;
 const mid=new T.Vector3(),inv=new T.Matrix4(),at=new T.Vector3();
 for(const e of glassNear(p,r)){
  inv.copy(e.m.matrixWorld).invert();at.copy(p).applyMatrix4(inv);
  for(const q of e.panes){
   if(q.gone||q.kind==='glint')continue;
   const hit=q.box.clampPoint(at,new T.Vector3()),d=mid.copy(hit).applyMatrix4(e.m.matrixWorld).distanceTo(p);if(d>r)continue;
   if(e.unit&&(q.left=(q.left??4)-3)>0){crackGlass(e,q,q.box.getCenter(new T.Vector3()));continue}
   smashGlass(e,q,hit,mid.sub(p).normalize().clone(),5,Math.max(.55,r-d))
  }
 }
}
const crackPaint=new THREE.LineBasicMaterial({color:0xe6f3f5,transparent:true,opacity:.75});
// The flat side of a pane that faces back along `way`: its triangles, middle and normal.
function paneFace(e,tris,way){
 const p=e.m.geometry.attributes.position,ids=e.m.geometry.index?.array,corner=(t,j)=>new T.Vector3().fromBufferAttribute(p,ids?ids[t+j]:t+j);
 const faces=tris.map(t=>{const pts=[0,1,2].map(j=>corner(t,j)),n=pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])),area=n.length();n.divideScalar(area||1);return {t,pts,n,area}});
 const top=faces.reduce((a,b)=>b.area*(way&&b.n.dot(way)>0?.9:1)>a.area*(way&&a.n.dot(way)>0?.9:1)+1e-6?b:a);
 const flat=faces.filter(f=>f.n.dot(top.n)>.99&&Math.abs(f.pts[0].clone().sub(top.pts[0]).dot(top.n))<.01),mid=new T.Vector3();
 for(const f of flat)for(const v of f.pts)mid.addScaledVector(v,1/(flat.length*3));
 return {flat,faces,mid,n:top.n}
}
function crackGlass(e,q,at){
 if(!q.tris)return;
 const {flat,mid,n}=paneFace(e,q.tris),up=Math.abs(n.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0),a=up.cross(n).normalize(),b=n.clone().cross(a),xyz=[],size=.5*Math.sqrt(flat.reduce((s,f)=>s+f.area/2,0));
 const c=at.clone().addScaledVector(n,-at.clone().sub(mid).dot(n)).lerp(mid,.5);
 for(const side of [-1,1])for(let i=0,turn=glassRoll()*6;i<8;i++){
  let from=c.clone().addScaledVector(n,side*.006);
  for(let k=1;k<3;k++){const t=turn+i*.785+.35*(glassRoll()-.5),to=c.clone().addScaledVector(n,side*.006).addScaledVector(a,size*k*.4*Math.cos(t)).addScaledVector(b,size*k*.4*Math.sin(t));xyz.push(...from.toArray(),...to.toArray());from=to}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 const m=new T.LineSegments(g,crackPaint);m.name='Cracked glass';e.m.add(m);e.cracks.push({m,q});report('impact',at.clone().applyMatrix4(e.m.matrixWorld))
}
// Knock a pane out. Its own triangles turn into the teeth left in the frame, so nothing is added to
// the scene and putting it back is a copy.
function smashGlass(e,q,at,way,chips,r=.3){
 const {m}=e,world=m.matrixWorld,inward=way?.clone().transformDirection(new T.Matrix4().copy(world).invert());let face;
 for(const c of e.cracks.filter(c=>c.q===q)){m.remove(c.m);c.m.geometry.dispose()}
 e.cracks=e.cracks.filter(c=>c.q!==q);
 if(q.copy!==undefined){
  const old=new T.Matrix4(),n=new T.Vector3(0,0,1);m.getMatrixAt(q.copy,old);e.was.set('i'+q.copy,old);
  m.setMatrixAt(q.copy,new T.Matrix4().makeTranslation(0,-1000,0));m.instanceMatrix.needsUpdate=true;q.gone=true;
  face={box:q.box,n:inward?.negate()||n}
 }else{
  // Shapes are shared between copies of a model, so a broken one gets its own.
  if(!e.part&&!e.own){e.own=true;m.geometry=e.shape.index?e.shape.toNonIndexed():e.shape.clone()}
  const g=m.geometry,pos=g.attributes.position,nor=g.attributes.normal,rgb=g.attributes.color,mid=new T.Vector3(),v=new T.Vector3();
  const centre=t=>{mid.set(0,0,0);for(let j=0;j<3;j++)mid.add(v.fromBufferAttribute(pos,t+j));return mid.divideScalar(3)};
  // A box or a flat sheet goes whole. Windows joined at the corners, as on a car or a canopy, go one by one.
  let gone=q.tris;const joint=gone.length>2&&gone.length!==12;
  if(joint){
   const first=gone.reduce((a,b)=>centre(b).distanceTo(at)<centre(a).distanceTo(at)?b:a),{flat}=paneFace(e,[first]),f=flat[0];
   const level=t=>[0,1,2].every(j=>Math.abs(v.fromBufferAttribute(pos,t+j).sub(f.pts[0]).dot(f.n))<.03);
   gone=gone.filter(t=>centre(t).distanceTo(at)<=r||level(t))
  }
  const cut=new Set(gone);q.tris=q.tris.filter(t=>!cut.has(t));q.gone=!q.tris.length;
  const {flat,faces,mid:heart,n}=paneFace(e,gone,inward),painted=q.kind==='painted',whole=painted&&joint,keep=new Set(whole?gone:painted?flat.map(f=>f.t):[]),key=p=>p.toArray().map(x=>x.toFixed(3)).join();
  const edges=(whole?faces:flat).flatMap(f=>[0,1,2].map(j=>{const a=f.pts[j],b=f.pts[(j+1)%3];return {a,b,n:f.n,heart:whole?f.pts[0].clone().add(f.pts[1]).add(f.pts[2]).divideScalar(3):heart,k:[key(a),key(b)].sort().join('|')}}));
  const open=edges.filter(o=>!edges.some(w=>w!==o&&w.k===o.k&&w.n.dot(o.n)>.99)),rim=open.length?open:edges;
  // What is left of a pane that was already flattened has no edge to break along.
  if(!rim.length)return;
  // A tooth of glass standing on an edge of the frame.
  const tooth=({a,b,n,heart})=>{
   const long=a.distanceTo(b),wide=Math.min(.9,(.1+.2*glassRoll())/long),from=(1-wide)*glassRoll(),tip=from+wide*glassRoll();
   return [a.clone().lerp(b,from),a.clone().lerp(b,from+wide),a.clone().lerp(b,tip).lerp(heart,.2+.35*glassRoll())].map(o=>o.addScaledVector(n,painted?.004:0))
  };
  // A painted canopy needs all its own triangles for the dark inside, so its teeth are a piece of their own.
  if(whole&&rgb){
   const xyz=[],tone=[],lit=[],c=[0,1,2].map(i=>Math.min(1,rgb.array[gone[0]*3+i]*3));
   for(const o of rim)for(let i=0;i<2;i++)for(const v of tooth(o)){xyz.push(v.x,v.y,v.z);lit.push(o.n.x,o.n.y,o.n.z);tone.push(...c)}
   const g=new T.BufferGeometry();for(const [name,list] of [['position',xyz],['normal',lit],['color',tone]])g.setAttribute(name,new T.Float32BufferAttribute(list,3));
   const o=new T.Mesh(g,m.material);o.name='Broken glass';o.receiveShadow=true;m.add(o);e.cracks.push({m:o,q:null})
  }
  const save=t=>{if(!e.was.has(t))e.was.set(t,[pos,nor,rgb].map(a=>a&&a.array.slice(t*3,t*3+9)))};
  // Whatever lies on the pane, such as its painted shine, goes with it.
  const room=new T.Box3();for(const f of faces)for(const o of f.pts)room.expandByPoint(o);room.expandByScalar(.05);
  for(const o of e.panes)if(o!==q&&!o.gone&&o.tris&&room.containsBox(o.box)&&(o.kind==='glint'||o.tris.length<3)){o.gone=true;for(const t of o.tris){save(t);for(let j=1;j<3;j++)pos.setXYZ(t+j,pos.getX(t),pos.getY(t),pos.getZ(t))}}
  const teeth=gone.filter(t=>!keep.has(t)),pairs=teeth.length>3;
  for(const t of gone)save(t);
  for(const t of keep)for(let j=0;j<3;j++)rgb.setXYZ(t+j,.006,.008,.01);
  teeth.forEach((t,i)=>{
   if(pairs&&i%2){for(let j=0;j<3;j++){const from=teeth[i-1]+2-j;pos.setXYZ(t+j,pos.getX(from),pos.getY(from),pos.getZ(from));nor?.setXYZ(t+j,-n.x,-n.y,-n.z)}return}
   for(const [j,o] of tooth(rim[(pairs?i/2:i*2+1)%rim.length]).entries()){pos.setXYZ(t+j,o.x,o.y,o.z);nor?.setXYZ(t+j,n.x,n.y,n.z)}
   // Edges of glass catch the light, which the painted kind needs help with.
   if(painted)for(let j=0;j<3;j++)rgb.setXYZ(t+j,Math.min(1,rgb.getX(t+j)*3),Math.min(1,rgb.getY(t+j)*3),Math.min(1,rgb.getZ(t+j)*3))
  });
  for(const a of [pos,nor,rgb])if(a)a.needsUpdate=true;
  const box=new T.Box3();for(const f of flat)for(const o of f.pts)box.expandByPoint(o);
  face={box,n}
 }
 if(e.unit)e.unit.glassBroken=true;
 // Splinters, and the sound of it.
 const size=face.box.getSize(new T.Vector3()),push=face.n.clone().transformDirection(world);if(way&&push.dot(way)<0)push.negate();
 const heart=face.box.getCenter(new T.Vector3()).applyMatrix4(world);
 for(let i=0;i<chips&&effects.length<400;i++){
  const p=face.box.min.clone().add(size.clone().multiply(new T.Vector3(glassRoll(),glassRoll(),glassRoll()))).applyMatrix4(world),k=.045+.08*glassRoll(),c=prop(p.x,p.z,p.y,k,k*.7,.012,i%3?0xbccbca:0xe9f0ee);
  c.castShadow=false;c.rotation.set(6*glassRoll(),6*glassRoll(),0);
  const v=push.clone().multiplyScalar((i%3?1:-.7)*(.6+1.6*glassRoll())).add(new T.Vector3(1.4*(glassRoll()-.5),.4+1.4*glassRoll(),1.4*(glassRoll()-.5))),spin=8*(glassRoll()-.5);
  effects.push({m:c,ttl:1.1,step(o,dt,done){
   if(done)return void scene.remove(o.m);
   if(o.m.position.y>heightAt(o.m.position.x,o.m.position.z)+.02){o.m.position.addScaledVector(v,dt);v.y-=10*dt;o.m.rotation.x+=spin*dt;o.m.rotation.z+=spin*dt}
  }})
 }
 glassSound(heart)
}
function mendGlass(root){
 root.traverse(m=>{
  const e=glassOf.get(m);if(!e)return;
  for(const c of e.cracks){m.remove(c.m);c.m.geometry.dispose()}
  const g=m.geometry,list=[g.attributes.position,g.attributes.normal,g.attributes.color];
  if(m.isInstancedMesh){for(const q of e.panes){const was=e.was.get('i'+q.copy);if(was)m.setMatrixAt(q.copy,was)}m.instanceMatrix.needsUpdate=true}
  else if(e.own){g.dispose();m.geometry=e.shape}
  else for(const [t,was] of e.was)was.forEach((v,i)=>{if(v){list[i].array.set(v,t*3);list[i].needsUpdate=true}});
  glassOf.delete(m);glassListed=-9
 })
}
// A vehicle that is lost loses all its glass. One that is fully repaired gets new panes.
function tendGlass(){
 if(!graphics.breaking&&glassListed===-9)return;
 // The first look at a map takes a moment, so it happens before anybody fires.
 if(glassListed===-9)listGlass();
 for(const u of units){
  if(!u.tank)continue;
  if(u.hp<=0){if(!u.glassLost){u.glassLost=true;shedGlass(u.root)}}
  else if((u.glassBroken||u.glassLost)&&u.hp>=(u.max||u.hp)){u.glassBroken=u.glassLost=false;mendGlass(u.root)}
 }
}
function shedGlass(root){
 if(!graphics.breaking)return;
 listGlass();
 for(const e of glassList){
  let o=e.m;while(o&&o!==root)o=o.parent;if(!o)continue;
  for(const q of e.panes)if(!q.gone&&q.kind!=='glint')smashGlass(e,q,q.box.getCenter(new T.Vector3()),null,3,99)
 }
}
