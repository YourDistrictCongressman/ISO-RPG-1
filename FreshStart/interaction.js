'use strict';
// A destructible owns either individual meshes or entries in a scenery batch.
// Keep its collision record for drill resets, but ignore it while destroyed.
const scenery=[];
// Loose gravel shares world-space batches. Keep it out of cover, picking and snake habitat.
const looseStones=[];
let sceneryVersion=0;
function destructible(b,kind,meshes=[]){
 const max={wall:105,stone:92,tree:74,brush:32,hay:54,crate:105,sand:65,wreck:165,fixture:105,vat:1700}[kind];
 Object.assign(b,{kind,integrity:max,durability:max,meshes,instances:[]});
 scenery.push(b);return b
}
function bindInstance(b,m,i,matrix){
 if(b)b.instances.push({m,i,matrix});
 else if(m.geometry===rock&&Math.hypot(...matrix.elements.slice(0,3))<2)looseStones.push({m,i})
}
// Both the rattler and saguaro use indexed rings with vertex colours.
function cutRings(g,n,lo,hi,inside,rounded=false){
 const piece=new T.BufferGeometry(),start=lo*n,end=(hi+1)*n;
 const {position,color,uv}=g.attributes,flat=uv&&Array.from(uv.array.subarray(start*2,end*2));
 const xyz=Array.from(position.array.subarray(start*3,end*3));
 const rgb=Array.from(color.array.subarray(start*3,end*3));
 const ids=Array.from(g.index.array.subarray(start*6,hi*n*6),i=>i-start);
 const flesh=new T.Color(inside).convertSRGBToLinear();
 for(const row of [lo,hi]){
  if(row===hi&&end===position.count&&rounded)continue;
  const center=V(0,0),base=xyz.length/3;
  for(let i=0;i<n;i++){
   const p=new T.Vector3().fromBufferAttribute(position,row*n+i);
   center.add(p);xyz.push(...p.toArray());
   rgb.push(...flesh.clone().multiplyScalar(i%2?.8:1.12).toArray());
   flat?.push(.5,.996);
   const a=base+i,b=base+(i+1)%n;
   if(row===lo)ids.push(base+n,b,a);else ids.push(base+n,a,b)
  }
  xyz.push(...center.divideScalar(n).toArray());rgb.push(...flesh.clone().multiplyScalar(.56).toArray());flat?.push(.5,.996)
 }
 piece.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 piece.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 if(flat)piece.setAttribute('uv',new T.Float32BufferAttribute(flat,2));
 piece.setIndex(ids);piece.computeVertexNormals();return piece
}
function groundFragment(m,x,z){
 const bounds=new T.Box3().setFromObject(m);
 m.position.copy(groundV(x,z)).sub(bounds.getCenter(V(0,0)));
 m.position.y+=(bounds.max.y-bounds.min.y)*.5
}
function settleBags(e){
 const t=1-clamp(e.ttl/.68,0,1),arc=Math.sin(Math.PI*t);
 for(let i=0;i<2;i++){
  const bag=e.bags[i],s=i?1:-1;
  bag.position.set(s*.31*t,.083+.46*(1-t)+.52*arc,s*.36*t);
  bag.rotation.set(.06+arc,s*1.12*t,.1+s*.8*arc)
 }
}
// A burst drum: the split shell on its side, its lid, hoops, a scorch or a puddle.
function drumRemains(b){
 const g=new T.Group(),fuel=!!b.fuel,paint=fuel?0xb32a1b:0x2f7d78,char=0x3d2d25,s=sculpt(Math.round(b.x*7+b.z*3)+90),turn=(b.x*3.7+b.z*1.9)%6.28;
 scene.add(g);g.position.copy(groundV(b.x,b.z));g.rotation.y=turn;
 const stain=new T.Mesh(new T.CircleGeometry(1,40),new T.MeshStandardMaterial({color:fuel?0x1c1512:0x3b2f22,transparent:true,opacity:fuel?.5:.36,depthWrite:false,roughness:fuel?1:.25}));
 stain.rotation.x=-Math.PI/2;stain.position.y=.014;stain.scale.set(fuel?1.5:1.15,fuel?1.25:.8,1);stain.receiveShadow=true;
 const edge=stain.geometry.attributes.position;for(let i=1;i<edge.count;i++){const a=(i-1)/(edge.count-2)*6.283,k=1+.17*Math.sin(a*5+turn)+.1*Math.sin(a*11);edge.setX(i,edge.getX(i)*k);edge.setY(i,edge.getY(i)*k)}g.add(stain);
 // Half cylinder lying on the ground, torn along both edges.
 const n=11,rows=6,at=(i,j,r)=>{const a=-.95+i/n*4.9,rag=i===0||i===n?.12*Math.sin(j*4.1+i):0;return new T.Vector3(r*Math.cos(a+rag)-.1,.33+r*Math.sin(a+rag)*-1*.96,(j/rows-.5)*1.02+(j===0||j===rows?.05*Math.sin(i*3.3):0))};
 for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
  const burnt=fuel&&(i<2||i>n-3||s.roll()<.14),hoop=j===1||j===4,c=burnt?shadeHex(char,1+.5*s.roll()):hoop?0x4b4640:paint;
  s.quad(at(i,j,.35),at(i,j+1,.35),at(i+1,j+1,.35),at(i+1,j,.35),c);s.quad(at(i,j,.325),at(i+1,j,.325),at(i+1,j+1,.325),at(i,j+1,.325),fuel?0x57382a:0x7f8984)
 }
 // Petals bent outward where it burst.
 for(let i=0;i<5;i++){const a=i*1.26+.4,r=.34;s.box(-.1+r*Math.cos(a),.36+r*Math.sin(a)*.9,.56+.05*(i%2),.17,.02,.24,i%2?paint:char,.7*Math.sin(a),0,a+1.57)}
 // Lid, base disc, loose hoop and curled scraps.
 s.rod(.82,.03,.3,.69,.035,paint,.05,0,.04);s.rod(.82,.052,.3,.6,.02,shadeHex(paint,.8),.05,0,.04);s.rod(.95,.08,.42,.09,.04,iron);s.rod(-.72,.13,-.62,.67,.035,fuel?char:0x55605c,.34,0,.2);
 for(let i=0;i<16;i++){const a=i*Math.PI/8,b=(i+1)*Math.PI/8;s.bar([.3+.36*Math.cos(a),.03+(i%3)*.012,-.86+.33*Math.sin(a)],[.3+.36*Math.cos(b),.03+((i+1)%3)*.012,-.86+.33*Math.sin(b)],.035,0x4b4640)}
 for(let i=0;i<11;i++){const a=i*2.4,r=.7+.55*s.roll();s.box(r*Math.cos(a),.03,r*Math.sin(a),.08+.16*s.roll(),.018,.06+.12*s.roll(),[paint,char,0x4b4640][i%3],.4*s.roll(),a,.5*s.roll())}
 s.mesh(g);
 for(const [w,h,c] of [[.66,.03,paint],[.2,.02,char],[.16,.02,paint],[.24,.02,0x4b4640]]){
  const m=prop(b.x,b.z,heightAt(b.x,b.z)+.9,w,w,h,c,w>.5?pole:box),a=Math.random()*6.28,k=w>.5?1.2:2.8;fogObject(m);
  effects.push({m,v:V(k*Math.sin(a),k*Math.cos(a),4+Math.random()*2.5),spin:V(9*Math.sin(a),5,8*Math.cos(a)),ttl:.75+Math.random()*.4})
 }
 return g
}
// Keep a low, passable visual remnant after the gameplay blocker is gone.
function remains(b){
 if(b.kind==='fixture'&&b.fuel&&b.h>1.4)return pumpRemains(b);
 if(b.barricade||b.kind==='fixture'&&!(b.w<.8&&b.h<1.1))return brokenFixture(b);
 if(b.kind==='tree')return felledTree(b);
 if(b.kind==='stone')return splitStone(b);
 if(b.kind==='crate'){
  const g=new T.Group();scene.add(g);
  for(let i=0;i<20;i++){
   const a=i*2.4,band=i%6===0,w=band?.055:.14,h=band?.025:.047,d=.36+Math.random()*.42;
   const m=prop(b.x+.42*Math.sin(a),b.z+.42*Math.cos(a),heightAt(b.x,b.z)+.3+i%4*.17,w,d,h,band?iron:[0xa27144,0x946139,0xb48150][i%3],box,g);
   const contact=[];
   for(const x of [-w/2,w/2])for(const y of [-h/2,h/2])for(const z of [-d/2,d/2])contact.push(V(x,z,y));
   m.rotation.y=a;
   const v=V(Math.sin(a),Math.cos(a),0).multiplyScalar(1+Math.random()*2.4);v.y=1+Math.random()*3;
   effects.push({m,contact,debris:true,v,spin:V(6*Math.sin(a),7*Math.cos(a),4),ttl:6})
  }
  return g
 }
 if(b.kind==='hay'||b.kind==='sand'){
  const g=new T.Group(),hay=b.kind==='hay';
  scene.add(g);g.position.copy(groundV(b.x,b.z));
  if(!hay){
   const bags=[];
   for(const s of [-1,1]){
    const bag=sandSack(s+1);g.add(bag);bag.scale.y=.65;
    bags.push(bag);
    prop(s*.13,-s*.17,.034,.98,.78,.18,0xcba46b,rock,g)
   }
   const spill={spill:true,bags,ttl:.68,m:g};
   effects.push(spill);settleBags(spill)
  }
  for(let i=0;i<(hay?92:24);i++){
   const a=i*2.4,r=.18+Math.random()*(hay?1.9:.93),c=hay?[0xd7a040,0xffdf78,0xa67530][i%3]:0xd5b582;
   const m=prop(r*Math.sin(a),r*Math.cos(a),.024,hay?.37:.09,hay?.033:.08,.038,c,box,g);
   m.rotation.y=i*1.79;
   if(i<24){
    const piece=m.clone();scene.add(piece);piece.position.copy(g.position).y+=.43;
    fogObject(piece);piece.rotation.z=a;effects.push({m:piece,v:V(2*r*Math.sin(a),2*r*Math.cos(a),1+i%4),ttl:.4+i%4*.14})
   }
  }
  batchParts(g);return g
 }
 if(b.vat)return vatRemains(b);
 if(b.kind==='wreck')return strippedFrame(b);
 if(b.kind==='wall')return masonry(b,true);
 if(b.kind==='fixture'&&b.w<.8&&b.h<1.1)return drumRemains(b);
 if(b.saguaro!=null){
  const rubble=new T.Group();scene.add(rubble);
  brokenCacti[b.saguaro].forEach((source,i)=>{
   const m=source.clone();rubble.add(m);
   if(!i){m.position.copy(groundV(b.x,b.z));m.rotation.y=b.den;return}
   const angle=b.den+i*2.4,reach=i<=3?1.15:1.96+.41*(i%3);
   m.rotation.set(.09*Math.sin(i),angle+(i<4?0:.42*i),Math.PI/2,'YXZ');
   groundFragment(m,b.x+reach*Math.sin(angle),b.z+reach*Math.cos(angle))
  });
  return rubble
 }
 if(b.plant){
  const rubble=new T.Group();scene.add(rubble);
  for(const [i,source] of b.plant.pieces.slice(-3).entries()){
   const a=b.yaw+i*2.4,m=source.clone(),scale=b.scale*(.51+i*.08);
   rubble.add(m);m.scale.setScalar(scale);
   // Recenter each branch so it tumbles about its own mass.
   m.geometry=source.geometry.clone().center();
   m.position.copy(groundV(b.x,b.z));m.position.y+=b.h*(.28+i*.18);
   const pos=m.geometry.attributes.position,contact=[];
   for(let j=0;j<pos.count;j+=Math.ceil(pos.count/72))contact.push(new T.Vector3().fromBufferAttribute(pos,j).multiplyScalar(scale));
   effects.push({m,contact,debris:true,v:V(2.5*Math.sin(a),2.5*Math.cos(a),1.4+i*.71),spin:V(6,-3+i*4,8),ttl:6})
  }
  for(let i=0;i<19;i++){
   const a=b.yaw+i*2.4;
   const m=prop(b.x,b.z,heightAt(b.x,b.z)+.44*b.h,.07,.1,.16,i%3?0x739447:0xc0cf75,rock);
   effects.push({m,v:V(3*Math.sin(a),3*Math.cos(a),1+i%5),ttl:.3+.06*(i%6)})
  }
  return rubble
 }
 // Low scrub breaks into twigs and leaves.
 const count=14,chips=new T.InstancedMesh(rock,concrete,count),o=new T.Object3D(),scale=Math.min(1.6,b.w);
 for(let i=0;i<count;i++){
  const angle=i*2.4+b.x,reach=scale*(.1+.045*i),x=b.x+Math.cos(angle)*reach,z=b.z+Math.sin(angle)*reach,s=scale*(.1+.07*(i%3)/2);
  o.scale.set(s*(i%3?.6:2.2),s*.3,s*(i%3?.9:.18));o.rotation.set(.2,angle,.28);
  o.position.set(x,heightAt(x,z)+o.scale.y*.34,z);
  o.updateMatrix();chips.setMatrixAt(i,o.matrix);
  chips.setColorAt(i,new T.Color(i%3?i%2?0x607632:0x7d8f45:0x6f5638).convertSRGBToLinear())
 }
 chips.castShadow=chips.receiveShadow=true;scene.add(chips);return chips
}
// ---- Vehicles go in two steps. The first hit that counts blows one apart and
// leaves a burnt hull, still good cover. The second leaves a stripped frame.
const charred=new WeakMap();
const char=m=>{if(!charred.has(m)){const c=m.clone();c.color.multiplyScalar(.2).lerp(new T.Color(0x1c120c),.25);c.map=null;c.roughness=1;charred.set(m,c)}return charred.get(m)};
function throwPart(m,b,contact,v,ttl=6){
 scene.add(m);effects.push({m,contact,debris:true,v,spin:V(5*(Math.random()-.5)+4,9*(Math.random()-.5),6*(Math.random()-.5)),ttl})
}
function carPart(kind,paint){
 const s=sculpt(Math.floor(Math.random()*999)+7),g=new T.Group(),burnt=c=>kids?c:shadeHex(s.roll()<.3?0x74432a:c,.34+.3*s.roll());
 let w=.92,h=.09,d=.6;
 if(kind==='door'){for(let i=0;i<3;i++)s.box(-.3+i*.3,0,.02,.31,.055,.56,burnt(paint));s.box(0,-.034,.02,.8,.02,.46,0x1b1816);for(const q of [-1,1])s.bar([q*.43,0,-.26],[q*.3,0,-.66],.05,burnt(paint));s.bar([-.3,0,-.66],[.3,0,-.66],.05,burnt(paint));s.box(.26,.04,-.14,.16,.03,.04,0xa8a294);d=.95}
 if(kind==='hood'){w=1.25;d=1.05;h=.2;for(let i=0;i<4;i++)s.box(-.47+i*.31,.05*Math.sin(i*1.1),0,.33,.04,1.02,burnt(paint),0,0,.22*Math.cos(i*1.1))}
 if(kind==='trunk'){w=.75;d=1.1;h=.14;for(let i=0;i<3;i++)s.box(-.24+i*.24,.03*Math.sin(i*1.5),0,.26,.04,1.08,burnt(paint),0,0,.2*Math.cos(i*1.5))}
 if(kind==='wheel'){w=.7;d=.7;h=.22;s.rod(0,0,0,.7,.2,0x1b1a19);s.rod(0,.02,0,.4,.2,kids?0xc9c6b6:0x5d574d);for(let i=0;i<5;i++)s.geo(sceneryBall,.13*Math.sin(i*1.26),.12,.13*Math.cos(i*1.26),.025,.02,.025,0x24211e)}
 if(kind==='bumper'){w=1.7;d=.14;h=.14;s.box(-.4,0,.02,.9,.13,.09,0x8d877a,0,.1);s.box(.42,0,0,.85,.13,.09,0x77715f,0,-.22)}
 s.mesh(g);
 const contact=[];for(const x of [-w/2,w/2])for(const y of [-h/2,h/2])for(const z of [-d/2,d/2])contact.push(new T.Vector3(x,y,z));
 return {m:g,contact}
}
const carOf=b=>{let c=null;b.meshes[0]?.traverse(m=>c??=m.userData.car);return c};
// Cars are modelled nose toward +X. Trucks, buses and forklifts are modelled nose toward -Z,
// so what is built for a car has to turn a quarter to lie along them.
const quarterTurn=b=>Math.abs(Math.cos(b.meshes[0].rotation.y))>.7===b.d>b.w?Math.PI/2:0;
function partsFrom(b,kinds,paint,power=1){
 const root=b.meshes[0],long=Math.max(b.w,b.d)/2;
 for(const [kind,x,z,y] of kinds){
  const {m,contact}=carPart(kind,paint),out=new T.Vector3(x*long*.5,0,z).applyAxisAngle(Y,quarterTurn(b)).applyQuaternion(root.quaternion);
  m.position.copy(groundV(b.x,b.z)).add(out);m.position.y+=y;m.rotation.set(z?1.5*z:0,root.rotation.y,0);
  const v=out.clone().setY(0).normalize().multiplyScalar((2.4+2.6*Math.random())*power);v.y=(3.2+3.4*Math.random())*power;throwPart(m,b,contact,v)
 }
 // Glass and flakes of trim.
 for(let i=0;i<26;i++){
  const a=i*2.4,m=prop(b.x+.7*Math.sin(a),b.z+.7*Math.cos(a),heightAt(b.x,b.z)+.8+.3*(i%3),.05+.09*(i%4)/3,.05+.06*(i%3),.02,i%3===0?0x8fb0b4:i%3===1?paint:0x2b2622,box);
  effects.push({m,v:V((2+3*Math.random())*Math.sin(a),(2+3*Math.random())*Math.cos(a),2+4*Math.random()),spin:V(9,7,8),ttl:.6+Math.random()*.6})
 }
}
function scorch(b,parent,turn=0){
 const stain=new T.Mesh(new T.CircleGeometry(1,44),new T.MeshStandardMaterial({color:0x14100d,transparent:true,opacity:kids?0:.5,depthWrite:false,roughness:1})),edge=stain.geometry.attributes.position;
 for(let i=1;i<edge.count;i++){const a=(i-1)/(edge.count-2)*6.283,k=1+.13*Math.sin(a*5+b.x)+.09*Math.sin(a*11);edge.setX(i,edge.getX(i)*k);edge.setY(i,edge.getY(i)*k)}
 stain.rotation.set(-Math.PI/2,0,turn);stain.position.y=.016;stain.scale.set(Math.max(b.w,b.d)*.68,Math.min(b.w,b.d)*.85,1);parent.add(stain)
}
function burnVehicle(b){
 const root=b.meshes[0],car=carOf(b),g=new T.Group(),hull=new T.Group(),light=!!car;
 shedGlass(root);
 g.position.copy(root.position);g.quaternion.copy(root.quaternion);g.add(hull);
 if(light){
  const m=carBody(car.form,car.paint,!kids);m.scale.set(Math.max(b.w,b.d)/4.86,.94,1);m.userData.car={...car,wreck:true};hull.add(m);
  // Dark openings where the doors were.
  const s=sculpt(3);for(const q of [-1,1])s.box(.15,.68,q*.9,.92,.5,.09,0x15110f);s.mesh(hull)
 }else{
  const copy=root.clone();copy.position.set(0,0,0);copy.quaternion.identity();if(!kids)copy.traverse(m=>{if(m.isMesh)m.material=Array.isArray(m.material)?m.material.map(char):char(m.material)});hull.add(copy)
 }
 scorch(b,g,quarterTurn(b));root.visible=false;scene.add(g);
 // Taken out of the scene, not only hidden, so nothing can show it over the hull again.
 for(const m of b.meshes){m.userData.home=m.parent;m.parent?.remove(m)}
 b.burnt={meshes:b.meshes,h:b.h};b.meshes=[g];b.h=light?Math.min(b.h,1.3):b.h*.92;b.integrity=b.durability*.85;sceneryVersion++;
 // The body kicks up on the blast, then drops onto its rims.
 const lean=(Math.random()<.5?-1:1)*(light?.055:.03),drop=light?-.1:-.05,power=light?1:.45;
 effects.push({m:new T.Object3D(),ttl:1.15,step(e,dt,done){
  const t=done?1.15:1.15-e.ttl,up=t<.62?4*.62*.62/.3844*(t/.62)*(1-t/.62):t<.86?.16*Math.sin((t-.62)/.24*Math.PI):0,k=clamp(t/.62,0,1);
  hull.position.y=drop*k+.62*up*power;hull.rotation.z=.2*power*Math.sin(Math.PI*k)+lean*.5*k;hull.rotation.x=lean*k-.24*power*Math.sin(Math.PI*k)
 }});
 // The hull stays, so nothing but glass and trim flies. The big pieces wait for the hull to go.
 partsFrom(b,[],car?.paint??0x6b6a55);
 const p=groundV(b.x,b.z);p.y+=.7;detonate(p,null,true);
 if(!kids){b.lit=clock;b.flameAt=b.smokeAt=clock+.25;b.fireOrigin=null;if(!burningCars.includes(b))burningCars.push(b)}
}
// What is left when even the hull goes: ladder frame, axles, engine and panels.
function strippedFrame(b){
 const g=new T.Group(),root=b.meshes[0],car=carOf(b),paint=car?.paint??0x6b6a55,L=Math.max(b.w,b.d),W=Math.min(b.w,b.d,2.6),s=sculpt(Math.round(b.x*5+b.z*3)+40);
 const rust=()=>kids?0x6d6a60:[0x3a2a21,0x4b3325,0x2a221e,0x5a3b28][Math.floor(s.roll()*4)],skin=()=>shadeHex(paint,kids?.9:.35+.25*s.roll());
 g.position.copy(root.position);g.quaternion.copy(root.quaternion);g.rotateY(quarterTurn(b));
 for(const q of [-1,1])s.bar([-L*.45,.1,q*W*.24],[L*.44,.13,q*W*.26],.12,rust());
 for(let i=0;i<5;i++)s.box(-L*.4+i*L*.2,.12,0,.12,.09,W*.55,rust(),0,.08*Math.sin(i*3));
 for(const x of [-.3,.31]){s.bar([x*L,.14,-W*.44],[x*L+.08,.12,W*.42],.1,rust());for(const q of [-1,1])if(s.roll()<.7){s.rod(x*L+.1*q,.09,q*W*.47,.66,.17,0x1a1918,.12*q);s.rod(x*L+.1*q,.11,q*W*.47,.36,.18,0x4a443c,.12*q)}}
 s.box(L*.33,.2,.03,.62,.3,.48,rust(),.1,.2,.12);for(let i=0;i<4;i++)s.rod(L*.33-.2+i*.13,.37,.05,.08,.1,0x57524a);
 for(let i=0;i<4;i++)s.box(-L*.2+i*.33,.075+.03*(i%2),-.1,.36,.03,W*.62,skin(),.05,0,.16*Math.cos(i*2));
 for(const q of [-1,1]){s.box(-.35,.13,q*.36,.5,.08,.42,0x2c211b,0,.2*q);s.bar([-.6,.1,q*.55],[-.72,.27,q*.2],.03,0x6b6358)}
 for(let i=0;i<22;i++){const a=i*2.4,r=.35+.5*s.roll();s.box(r*L*.62*Math.sin(a),.03,r*W*.95*Math.cos(a),.1+.3*s.roll(),.025,.08+.2*s.roll(),i%3?rust():skin(),.3*s.roll(),a,.4*s.roll())}
 s.mesh(g);scorch(b,g);scene.add(g);
 // A whole vehicle throws everything. A hull that burned first has less left to lose.
 const whole=!b.burnt&&!car?.wreck;
 partsFrom(b,whole?[['door',.2,1,.8],['door',.2,-1,.8],['hood',1.4,.1,1.1],['trunk',-1.6,-.1,1.1],['wheel',1.2,1,.5],['wheel',-1.2,-1,.5],['bumper',1.9,0,.5]]:[['door',.4,1,.6],['wheel',1,-1,.4],['trunk',-.8,.3,.7]],paint,whole?1:.8);
 const p=groundV(b.x,b.z);p.y+=.7;if(whole)detonate(p,null,true);p.y-=.3;if(!kids)for(let i=0;i<5;i++)billow(p.clone(),V(Math.sin(i*1.3)*1.4,Math.cos(i*1.3)*1.4,1.5),'soot',1.7,1.4,.8);
 return g
}
const bringBack=m=>{(m.userData.home||scene).add(m);delete m.userData.home};
// Soldiers work things in the world, not the player. A click sends the nearest free man to
// one of the spots; he turns to it, takes a moment, and only then does it act. Any other
// order, or losing him, calls it off.
// With a `grip` he reaches out and presses it, then lowers his arm.
function handyman(spots,yaw,hold,act,grip){
 let job=null;
 const drop=()=>{if(job?.u.press){job.u.press=null;job.u.carbine.visible=true}if(job)job.u.turnTo=null;job=null};
 const free=u=>alive(u)&&!u.tank&&!u.fleeing&&!u.toss&&!u.climb&&!u.tower&&!u.building&&!u.stationJob&&!u.lost;
 return {
  busy:()=>!!job,
  stop:drop,
  spot:()=>{
   if(job)return job.p;
   let best=null,far=Infinity;
   for(const u of team())if(free(u))for(const p of spots)if(D(u.p,p)<far){far=D(u.p,p);best=p}
   return best
  },
  seen:()=>team().some(u=>free(u)&&spots.some(p=>canSee(u,p))),
  send(){
   if(job)return true;
   const near=u=>Math.min(...spots.map(p=>D(u.p,p)));
   for(const u of team().filter(free).sort((a,b)=>near(a)-near(b)))for(const p of spots.slice().sort((a,b)=>D(u.p,a)-D(u.p,b))){
    const path=D(u.p,p)<.25?[]:route(u.p,p.clone(),.29);
    if(D(path.length?path[path.length-1]:u.p,p)>.4)continue;
    takeControl(u);u.watch=u.prone=u.post=false;u.focus=u.forced=u.slot=null;u.path=path;job={u,path,p,at:0};return true
   }
   return false
  },
  step(dt){
   if(!job)return;
   const {u,path,p}=job;
   if(!free(u)||u.focus||u.forced||u.path.length&&u.path!==path)return drop();
   // No sidestep to cover while he has a button to press.
   u.coverCheck=Math.max(u.coverCheck||0,.2);
   if(u.path.length)return;
   if(D(u.p,p)>.7)return drop();
   // The unit loop turns him. Turning him here as well made the two cancel out, at a crawl.
   u.turnTo=yaw(p);
   if(grip&&!job.at&&Math.abs(wrap(u.root.rotation.y-yaw(p)))>.15)return;
   job.at+=dt;
   if(grip)u.press={grip,k:smooth(job.at/hold)*(1-smooth((job.at-hold*1.35)/hold))};
   if(job.at>hold&&!job.acted){job.acted=true;act(job.u)}
   if(job.at>(grip?hold*2.4:hold))drop()
  }
 }
}
function setBroken(b,broken,silent=false){
 if(broken&&!silent&&b.kind==='wreck'&&!b.burnt&&!b.finish&&!b.destroyed&&!carOf(b)?.wreck&&!layout?.editing)return burnVehicle(b);
 if(!broken&&b.burnt){
  scene.remove(b.meshes[0]);b.meshes=b.burnt.meshes;for(const m of b.meshes)bringBack(m);b.h=b.burnt.h;b.burnt=null;
  if(burningCars.includes(b))burningCars.splice(burningCars.indexOf(b),1)
 }else if(!broken&&b.kind==='wreck')for(const m of b.meshes)if(!m.parent)bringBack(m);
 if(b.worn){b.worn.parent?.remove(b.worn);b.worn.traverse(m=>{if(m.name==='Torn sacks')m.geometry.dispose()});b.worn=null}
 b.destroyed=broken;b.integrity=broken?0:b.durability;
 for(const m of b.meshes){m.visible=!broken;if(!broken)mendGlass(m)}
 for(const {m,i,matrix} of b.instances){
  m.setMatrixAt(i,broken?new T.Matrix4().makeTranslation(0,-1000,0):matrix);
  m.instanceMatrix.needsUpdate=true
 }
 if(broken&&!silent&&!b.rubble){b.rubble=remains(b);fogObject(b.rubble)}
 if(broken&&!silent&&b.kind==='wreck')for(const m of b.meshes){m.userData.home=m.parent;m.parent?.remove(m)}
 if(b.rubble){b.rubble.visible=broken&&!silent;for(const m of b.rubble.userData.loose||[])m.visible=b.rubble.visible}
 sceneryVersion++;
 if(!broken)return;
 for(const u of units){
  if(u.slot&&(u.slot.b===b||u.slot.b.car===b)){
   if(u.autoPath===u.path)u.path=[];
   u.slot=null;u.autoPath=null;u.coverCheck=0;u.sheltered=false;u.exposed=null
  }
  if(u.bags===b.mesh&&b.mesh)u.bags=null
 }
 if(silent)return;
 if(b.fuel)detonate(groundV(b.x,b.z));
 if(b.vat)return burstVat(b);
 const p=groundV(b.x,b.z);p.y+=.3;
 sparks(p,10,b.kind==='tree'||b.kind==='brush'?0x719041:0xba8153)
}
// How fast bullets eat into cover, beside sandbags. What is only in `tough` gives way to guns on vehicles alone.
const soft={sand:1,crate:1.6,fixture:1.6,hay:1.6,brush:2},tough={wall:.5,tree:.5,wreck:.4,stone:.2};
function wearCover(b,s){
 b=b.owner||b.car||b;
 const heavy=!!s.power,k=soft[b.kind]||heavy&&tough[b.kind];
 // Supply cases and low scrub are not cover. Tanks of oil count their own hits.
 if(!k||b.destroyed||s.rocket||b.h<.5)return;
 b.integrity-=k*(heavy?weapons.wear.heavy:weapons.wear.small*(s.pelletOrigin?pelletDamage(D(s.pelletOrigin,s.m.position)):bulletDamage(s.u,false)));
 if(b.integrity<=0)setBroken(b,true);else if(b.kind==='sand')tearBags(b)
}
// Three quarters gone: the bay still gives full cover, but its top sacks have burst and sagged
// and sand lies at the foot of it on both sides. A copy takes the damage, so a reset brings the clean bay back.
function tearBags(b){
 if(b.worn||b.destroyed||b.integrity>b.durability*.25||!b.meshes.length)return;
 const g=b.worn=new T.Group();b.meshes[0].parent.add(g);
 // A placed wall is one mesh inside a group. A gunner's sacks are separate meshes.
 for(const m of b.meshes){
  for(const from of m.isMesh?[m]:m.children){
   const copy=new T.Mesh(from.geometry,from.material);copy.position.copy(from.position);copy.quaternion.copy(from.quaternion);copy.scale.copy(from.scale);
   copy.castShadow=copy.receiveShadow=true;g.add(copy)
  }
  m.visible=false
 }
 mergeSacks(g);
 const m=g.children.find(m=>m.isMesh&&m.geometry.attributes.color),size=27*11;
 if(!m)return;
 m.geometry=m.geometry.clone();m.name='Torn sacks';
 const pos=m.geometry.attributes.position,tint=m.geometry.attributes.color,box3=new T.Box3().setFromBufferAttribute(pos),top=box3.max.y;
 const sand=[];
 for(let i=0,k=0;i<pos.count;i+=size,k++){
  let x=0,y=0,z=0;for(let j=i;j<i+size;j++){x+=pos.getX(j)/size;y+=pos.getY(j)/size;z+=pos.getZ(j)/size}
  const high=y>top-.3,burst=high?k%2===0:k%4===1,side=k%2?1:-1;if(!burst)continue;
  // The top sacks empty out and leave a gap in the wall. One lower down splits at an end.
  for(let j=i;j<i+size;j++){
   const u=pos.getX(j)-x,v=pos.getY(j)-y,w=pos.getZ(j)-z,open=smooth((side*u+(high?.3:.05))/.3),sag=high?.5-.28*open:1-.35*open;
   pos.setXYZ(j,x+u*(1+.05*open),y+v*sag-(high?.05+.07*open:0),z+w*(high?1.12:1-.12*open));
   const dark=1-.8*open*(v>.02?1:.45);tint.setXYZ(j,tint.getX(j)*dark,tint.getY(j)*dark*.96,tint.getZ(j)*dark*.9)
  }
  sand.push(x+side*.2)
 }
 m.geometry.computeVertexNormals();
 const floor=box3.min.y,z0=(box3.min.z+box3.max.z)/2,deep=(box3.max.z-box3.min.z)/2;
 sand.slice(0,4).forEach((x,i)=>{
  const out=(i%2?1:-1)*deep;
  prop(x,z0+out*1.15,floor+.03,.7,.5,.13,0xcba46b,rock,g).rotation.y=i
 });
 fogObject(g)
}
function distanceFromProp(p,b){
 if(b.sand)return Math.max(0,bagDistance(b,p));
 return Math.hypot(Math.max(0,Math.abs(p.x-b.x)-b.w/2),Math.max(0,Math.abs(p.z-b.z)-b.d/2))
}
// One result, whatever the order: a wrecked hull can still go to pieces, and pieces are final.
function shredVehicle(b){b.finish=true;setBroken(b,true);b.finish=false}
function blastCover(p,shell){
 lastBlast={p:p.clone(),at:clock};
 const radius=shell?weapons.shellRadius:outer;
 for(const {m,i} of looseStones){
  const a=m.instanceMatrix.array,j=i*16+12;
  if((a[j]-p.x)**2+(a[j+1]-p.y)**2+(a[j+2]-p.z)**2<radius*radius){
   a[j+1]=-1000;m.instanceMatrix.needsUpdate=true
  }
 }
 for(const b of scenery){
  if(b.destroyed||Math.abs(p.x-b.x)>radius+b.w||Math.abs(p.z-b.z)>radius+b.d)continue;
  // A burst punches through the nearest bay, even on a twin-shell hit.
  if(b.row&&b.row.reduce((a,c)=>D(a,p)<=D(c,p)?a:c)!==b)continue;
  const gap=distanceFromProp(p,b);
  if(gap>=radius||Math.abs(p.y-heightAt(b.x,b.z))>b.h+radius)continue;
  b.integrity-=blastDamage(gap,shell)*(shell?1.35:1);if(b.vat)vatHurt(b,p);
  // A grenade that goes off against a car or a truck finishes it, driven or burnt out.
  if(!shell&&b.kind==='wreck'&&gap<1.3){shredVehicle(b);continue}
  if(b.integrity<=0)setBroken(b,true);
  else if(b.kind==='sand')tearBags(b);
  if(b.integrity>0)sparks(groundV(b.x,b.z).addScaledVector(Y,.4),3,0xc19b71)
 }
 blastFence(p);blastGlass(p,radius*1.25);
 return radius
}
function blastScenery(p,shell){
 const radius=blastCover(p,shell);blastAwebos(p,radius*.8);
 for(const s of [rangeSnake,farSnake,...penSnakes,...fallenSnakes]){
  if(!s?.group.visible||!s.target||D(s.target.p,p)>=radius)continue;
  const fallen=!!s.down;
  hitSnake(s.target);
  if(!kids)breakSnake(s,fallen)
 }
}
// Sample the actual winding centreline, so a click or a hit anywhere along
// the moving body counts. Aim near the middle rather than at a trailing tip.
function snakePoint(s,i){
 const j=i*s.n,k=j+s.n/2;
 // Opposite vertices bracket the center even as the belly rolls upward.
 return V((s.pos.getX(j)+s.pos.getX(k))*.5,(s.pos.getZ(j)+s.pos.getZ(k))*.5,(s.pos.getY(j)+s.pos.getY(k))*.5)
}
function hitSnake(t){
 if(!t.hp)return;
 t.hp=0;
 t.snake.down={at:clock,age:clock-t.snake.start};
 spray(t.p.clone().addScaledVector(Y,.12),kids,.65)
}
function snakeHit(p,s=rangeSnake){
 if(!s?.group.visible||!s.target?.hp||p.y>s.target.p.y+.36||D(s.target.p,p)>2.2)return false;
 for(let i=0;i<=s.rows;i+=2)if(snakePoint(s,i).distanceTo(p)<.165)return true;
 return false
}
function forcePick(x,y,list){
 for(const s of [rangeSnake,farSnake,...penSnakes])if(s?.group.visible&&s.body.visible&&s.target?.hp){
  for(let i=0;i<=s.rows;i+=2){
   const p=snakePoint(s,i);
   if(p.y<heightAt(p.x,p.z))continue;
   const [a,b]=at(p);
   if(Math.hypot(x-a,y-b)<Math.max(9,.15*height/zoom))return s.target
  }
 }
 for(const t of awebos)if(t.hp&&t.root.visible){const [a,b]=at(t.awebo.body.getWorldPosition(V(0,0)));if(Math.hypot(x-a,y-b)<Math.max(13,Math.max(.3,t.size||0)*height/zoom))return t}
 let best,dist=Infinity;
 for(const u of units){
  if(u.tank||u.dummy||!alive(u)||!u.root.visible||!near(u,x,y))continue;
  const [a,b]=at(u.p,.94+u.model.position.y*.6),d=Math.hypot(x-a,y-b);
  if(d<dist){best=u;dist=d}
 }
 if(best)return best;
 for(const w of operation?.civilians||[])if(!w.seated&&near(w,x,y))return w;
 return sceneryPick(x,y,list.some(u=>u.tank),list.some(u=>u.role==='bazooka'),true)
}
// Anyone can be told to shoot up sandbags, drums, crates and bales. A plain right-click on them still means take cover.
function sceneryPick(x,y,tank,atUnit=false,forcing=false){
 let best,dist=Infinity;
 const ground=point(x,y);
 if(!ground)return null;
 const q=V(0,0);
 for(const b of [...scenery,...wirePanels.map(p=>p.block)]){
  if(b.destroyed||!tank&&!atUnit&&!b.fuel&&!b.vat&&!(forcing&&smallArms(b)))continue;
  if(!b.pickBox){
   const h=heightAt(b.x,b.z);
   b.pickBox=new T.Box3(V(b.x-b.w/2,b.z-b.d/2,h),V(b.x+b.w/2,b.z+b.d/2,h+(b.wire?1.1:b.h)))
  }
  if(!ray.ray.intersectBox(b.pickBox,q))continue;
  const d=ray.ray.origin.distanceToSquared(q);
  if(d<dist){dist=d;best=b}
 }
 if(!best&&!tank)return null;
 const p=best?groundV(best.x,best.z):ground;
 return {ground:true,b:best,hp:1,p,aimHeight:best?Math.min(.8,best.h*.65):.05}
}
// The nearest place to stand with a clean line to a drum. Bullets leave a little
// to one side of the body, so both flanks of the line must be clear too.
const drumLane=(p,t)=>{
 const side=t.p.clone().sub(p).setY(0).normalize().cross(Y).multiplyScalar(.16);
 return [-1,0,1].every(q=>scoutLane({p:p.clone().addScaledVector(side,q)},t,.93))
};
function drumSpot(u,t,taken){
 const reach=unitRange(u)-.6,open=p=>D(p,t.p)<reach&&!taken.some(q=>D(p,q)<.7)&&drumLane(p,t);
 if(u.tower||open(u.p))return null;
 const from=Math.atan2(u.p.x-t.p.x,u.p.z-t.p.z),far=Math.min(reach-.4,Math.max(3.4,D(u.p,t.p))),spots=[];
 for(const r of [far,far*.75,far*.5,3.4])for(let i=0;i<24;i++){const a=from+i*Math.PI/12;spots.push(groundV(t.p.x+r*Math.sin(a),t.p.z+r*Math.cos(a)))}
 return spots.sort((a,b)=>D(a,u.p)-D(b,u.p)).find(p=>outOfPlay(p)<0&&!hit(p.x,p.z,.34)&&open(p)&&route(u.p,p).length)
}
// Scenery that bullets can finish.
const smallArms=b=>!!b&&(b.fuel||b.vat||!!soft[b.kind]&&b.kind!=='brush'&&b.h>=.5);
function forceOrder(list,t){
 if(planForce(list,t))return;
 if(!t)return say('Ctrl + right-click cover with AT or a tank, or sandbags, drums and crates with anyone. Only tanks can target bare ground.');
 let count=0;const taken=[];
 for(const u of list){
  if(tutorial&&u.tank&&u.station===drills[6])continue;
  if(u.role==="butler"||u===t||u.toss||!u.tank&&t.ground&&!smallArms(t.b)&&!(u.role==='bazooka'&&t.b)||u.tank&&!t.ground&&!t.enemy)continue;
  if(!t.ground&&!t.snake&&!t.awebo&&u.station!==t.station)continue;
  takeControl(u);u.focus=null;u.forced=t;u.path=[];u.watch=false;u.post=false;
  const spot=!u.tank&&smallArms(t.b)&&drumSpot(u,t,taken);
  if(spot){u.slot=null;u.path=route(u.p,spot,.29);taken.push(spot)}
  else if(D(u.p,t.p)>=unitRange(u)){
   const dir=u.p.clone().sub(t.p);dir.y=0;
   const stop=t.p.clone().addScaledVector(dir.normalize(),unitRange(u)-1.6);
   u.slot=null;u.path=route(u.p,stop,girth(u))
  }
  count++
 }
 if(!count)return say('Select another shooter in this area.');
 refresh();sound(480,.03,.09)
}
function forceAim(u){
 const t=u.forced;
 if(!t)return null;
 if(t.hp<=0||t.b?.destroyed||t.root&&!t.root.visible||!t.ground&&!t.snake&&!t.awebo&&!t.civilian&&!(t===toyTrain&&t.out)&&!units.includes(t)){
  u.forced=null;u.path=[];return null
 }
 if(D(u.p,t.p)>=unitRange(u)){
  if(!u.path.length)u.forced=null;
  return null
 }
 if(!t.ground&&!sightline(sight(u),sight(t),0))return null;
 return t
}
function forceCursor(t,x,y){
 const label=t?.ground?(t.b?.fuel?'Right-click to ignite':t.b?.vat||smallArms(t.b)?(t.b.label||{sand:'Sandbags',crate:'Crate',hay:'Hay'}[t.b.kind]||(t.b.w<.8?'Drum':'Cover'))+' • '+Math.ceil(100*t.b.integrity/t.b.durability)+'%':t.b?'Demolish':'Fire salvo'):t?.snake?'Target snake':t?.awebo?'Target '+(t.label||'awebo'):t?.livestock?'Target cow':t?(t.enemy?'Force attack':'Friendly fire'):'No target';
 const c=kids?'#89f5ff':'#ff9556';
 ctx.save();ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,13,0,7);ctx.stroke();
 for(const i of [-1,1]){
  ctx.beginPath();ctx.moveTo(x+7*i,y);ctx.lineTo(x+20*i,y);ctx.moveTo(x,y+7*i);ctx.lineTo(x,y+20*i);ctx.stroke()
 }
 const a=clamp(x,76,width-76),b=clamp(y-48,4,height-30);
 ctx.fillStyle='#1b211df5';ctx.fillRect(a-74,b,148,24);
 ctx.font='bold 13px Segoe UI';ctx.fillStyle=c;ctx.textAlign='center';ctx.fillText(label,a,b+17);ctx.restore()
}

// Highlight only the picked object, including individual entries in a batch.
// Overlay meshes share geometry and skeletons without recoloring other units.
let outlined=null;
const overlays=[],wash=new THREE.MeshBasicMaterial({transparent:true,opacity:.46,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
const skinWash=wash.clone();skinWash.skinning=true;
// Collars and other open cloth are drawn from both sides, so their wash must be too.
const openWash=wash.clone(),openSkinWash=skinWash.clone();openWash.side=openSkinWash.side=THREE.DoubleSide;
function highlightObject(t,healing=false){
 const key=t?.ground?t.b:t;
 if(key!==outlined){
  for(const [m] of overlays){scene.remove(m);if(m.isInstancedMesh)m.dispose()}
  overlays.length=0;outlined=key;
  const add=(m,local)=>{
   const open=m.material.side===T.DoubleSide,paint=open?openWash:wash;
   let copy;
   if(m.isSkinnedMesh){
    copy=new T.SkinnedMesh(m.geometry,open?openSkinWash:skinWash);copy.bind(m.skeleton,m.bindMatrix)
   }else if(m.isInstancedMesh&&!local){
    copy=new T.InstancedMesh(m.geometry,paint,m.count);
    copy.instanceMatrix.copy(m.instanceMatrix)
   }else copy=new T.Mesh(m.geometry,paint);
   copy.frustumCulled=false;copy.matrixAutoUpdate=false;copy.renderOrder=3;
   scene.add(copy);overlays.push([copy,m,local])
  };
  if(t?.b){
   for(const root of t.b.meshes)root.traverse(m=>{if(m.isMesh)add(m)});
   for(const {m,matrix} of t.b.instances)add(m,matrix)
  }else if(t?.snake)t.snake.group.traverse(m=>{if(m.isMesh)add(m)});
  else if(t?.awebo||t?.livestock||t?.beast)t.root.traverse(m=>{if(m.isMesh&&!m.material.transparent)add(m)});
  else if(t?.model)t.model.traverse(m=>{if(m.isSkinnedMesh||m.isMesh&&m.material.isMeshStandardMaterial&&!m.material.transparent)add(m)})
 }
 if(!overlays.length)return;
 wash.color.setHex(healing?0x62ffad:kids?0x00edff:0xff1010);for(const m of [skinWash,openWash,openSkinWash])m.color.copy(wash.color);
 for(const [copy,m,local] of overlays){
  copy.visible=m.visible;for(let q=m.parent;q&&copy.visible;q=q.parent)if(!q.visible)copy.visible=false;
  copy.matrix.copy(m.matrixWorld);
  if(local)copy.matrix.multiply(local);
  copy.matrixWorldNeedsUpdate=true
 }
}
function objectBrackets(t){
 if(!t?.snake&&!t?.b)return;
 let l=Infinity,r=-Infinity,top=Infinity,bottom=-Infinity;
 const include=p=>{
  const [x,y]=at(p);l=Math.min(l,x);r=Math.max(r,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
 };
 if(t.snake){
  for(let i=0;i<=t.snake.rows;i+=2)include(snakePoint(t.snake,i))
 }else{
  const {min,max}=t.b.pickBox;
  for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z])include(V(x,z,y))
 }
 const pad=clamp(.14*height/zoom,6,18);
 ctx.save();ctx.beginPath();
 for(const i of [-1,1])for(const j of [-1,1]){
  const x=(i<0?l:r)+pad*i,y=(j<0?top:bottom)+pad*j;
  ctx.moveTo(x-10*i,y);ctx.lineTo(x,y);ctx.lineTo(x,y-10*j)
 }
 ctx.lineWidth=5;ctx.strokeStyle='#321d12';ctx.stroke();
 ctx.lineWidth=2.7;ctx.strokeStyle=kids?'#4af3ff':'#ff3737';ctx.stroke();ctx.restore()
}
