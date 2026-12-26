'use strict';
// A destructible owns either individual meshes or entries in a scenery batch.
// Keep its collision record for drill resets, but ignore it while destroyed.
const scenery=[];
// Loose gravel shares world-space batches. Keep it out of cover, picking and snake habitat.
const looseStones=[];
let sceneryVersion=0;
function destructible(b,kind,meshes=[]){
 const max={wall:105,stone:92,tree:74,brush:32,hay:54,crate:105,sand:65,wreck:165,fixture:105}[kind];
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
 const {position,color}=g.attributes;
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
   const a=base+i,b=base+(i+1)%n;
   if(row===lo)ids.push(base+n,b,a);else ids.push(base+n,a,b)
  }
  xyz.push(...center.divideScalar(n).toArray());rgb.push(...flesh.clone().multiplyScalar(.56).toArray())
 }
 piece.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 piece.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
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
// Keep a low, passable visual remnant after the gameplay blocker is gone.
function remains(b){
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
    piece.rotation.z=a;effects.push({m:piece,v:V(2*r*Math.sin(a),2*r*Math.cos(a),1+i%4),ttl:.4+i%4*.14})
   }
  }
  batchParts(g);return g
 }
 if(b.kind==='wall')return masonry(b,true);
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
 const tree=b.kind==='tree',brush=b.kind==='brush';
 const count=tree?7:6;
 const chips=new T.InstancedMesh(tree?pole:rock,concrete,count);
 const o=new T.Object3D(),scale=Math.min(1.6,b.w);
 for(let i=0;i<count;i++){
  const angle=i*2.4+b.x,reach=i?scale*(.25+.11*i):0;
  let x=b.x+Math.cos(angle)*reach,z=b.z+Math.sin(angle)*reach;
  if(tree){
   o.scale.set(i?.09:.46,i?.73:.38,i?.09:.46);o.rotation.set(i?1.5:0,angle,0)
  }else{
   const s=scale*(i?.16:.32);
   o.scale.set(s*1.3,s*.69,s);o.rotation.set(.2,angle,.28)
  }
  o.position.set(x,heightAt(x,z)+(tree&&i?.046:o.scale.y*.34),z);
  o.updateMatrix();chips.setMatrixAt(i,o.matrix);
  chips.setColorAt(i,new T.Color(tree?0x705136:brush?0x607632:0xa87353).convertSRGBToLinear())
 }
 chips.castShadow=chips.receiveShadow=true;scene.add(chips);return chips
}
function setBroken(b,broken,silent=false){
 b.destroyed=broken;b.integrity=broken?0:b.durability;
 for(const m of b.meshes)m.visible=!broken;
 for(const {m,i,matrix} of b.instances){
  m.setMatrixAt(i,broken?new T.Matrix4().makeTranslation(0,-1000,0):matrix);
  m.instanceMatrix.needsUpdate=true
 }
 if(broken&&!silent&&!b.rubble)b.rubble=remains(b);
 if(b.rubble)b.rubble.visible=broken&&!silent;
 sceneryVersion++;
 if(!broken)return;
 for(const u of units){
  if(u.slot?.b===b){
   if(u.autoPath===u.path)u.path=[];
   u.slot=null;u.autoPath=null;u.coverCheck=0;u.sheltered=false;u.exposed=null
  }
  if(u.bags===b.mesh&&b.mesh)u.bags=null
 }
 if(silent)return;
 if(b.fuel)detonate(groundV(b.x,b.z));
 const p=groundV(b.x,b.z);p.y+=.3;
 sparks(p,10,b.kind==='tree'||b.kind==='brush'?0x719041:0xba8153)
}
function distanceFromProp(p,b){
 if(b.sand)return Math.max(0,bagDistance(b,p));
 return Math.hypot(Math.max(0,Math.abs(p.x-b.x)-b.w/2),Math.max(0,Math.abs(p.z-b.z)-b.d/2))
}
function blastCover(p,shell){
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
  b.integrity-=blastDamage(gap,shell)*(shell?1.35:1);
  if(b.integrity<=0)setBroken(b,true);
  else sparks(groundV(b.x,b.z).addScaledVector(Y,.4),3,0xc19b71)
 }
 return radius
}
function blastScenery(p,shell){
 const radius=blastCover(p,shell);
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
 let best,dist=Infinity;
 for(const u of units){
  if(u.tank||u.dummy||!alive(u)||!u.root.visible||!near(u,x,y))continue;
  const [a,b]=at(u.p,.94+u.model.position.y*.6),d=Math.hypot(x-a,y-b);
  if(d<dist){best=u;dist=d}
 }
 if(best)return best;
 for(const w of operation?.civilians||[])if(!w.seated&&near(w,x,y))return w;
 return sceneryPick(x,y,list.some(u=>u.tank),list.some(u=>u.role==='bazooka'))
}
function sceneryPick(x,y,tank,atUnit=false){
 let best,dist=Infinity;
 const ground=point(x,y);
 if(!ground)return null;
 const q=V(0,0);
 for(const b of scenery){
  if(b.destroyed||!tank&&!atUnit&&!b.fuel)continue;
  if(!b.pickBox){
   const h=heightAt(b.x,b.z);
   b.pickBox=new T.Box3(V(b.x-b.w/2,b.z-b.d/2,h),V(b.x+b.w/2,b.z+b.d/2,h+b.h))
  }
  if(!ray.ray.intersectBox(b.pickBox,q))continue;
  const d=ray.ray.origin.distanceToSquared(q);
  if(d<dist){dist=d;best=b}
 }
 if(!best&&!tank)return null;
 const p=best?groundV(best.x,best.z):ground;
 return {ground:true,b:best,hp:1,p,aimHeight:best?Math.min(.8,best.h*.65):.05}
}
function forceOrder(list,t){
 if(!t)return say('Ctrl + right-click cover with AT or a tank. Only tanks can target bare ground.');
 let count=0;
 for(const u of list){
  if(tutorial&&u.tank&&u.station===drills[6])continue;
  if(u.role==="butler"||u===t||u.toss||!u.tank&&t.ground&&!t.b?.fuel&&!(u.role==='bazooka'&&t.b)||u.tank&&!t.ground&&!t.enemy)continue;
  if(!t.ground&&!t.snake&&u.station!==t.station)continue;
  takeControl(u);u.focus=null;u.forced=t;u.path=[];u.watch=false;u.post=false;
  if(D(u.p,t.p)>=unitRange(u)){
   const dir=u.p.clone().sub(t.p);dir.y=0;
   const stop=t.p.clone().addScaledVector(dir.normalize(),unitRange(u)-1.6);
   u.slot=null;u.path=route(u.p,stop,u.tank?1.18:.29)
  }
  count++
 }
 if(!count)return say('Select another shooter in this area.');
 refresh();sound(480,.03,.09)
}
function forceAim(u){
 const t=u.forced;
 if(!t)return null;
 if(t.hp<=0||t.b?.destroyed||t.root&&!t.root.visible||!t.ground&&!t.snake&&!t.civilian&&!units.includes(t)){
  u.forced=null;u.path=[];return null
 }
 if(D(u.p,t.p)>=unitRange(u)){
  if(!u.path.length)u.forced=null;
  return null
 }
 if(!t.ground&&!clear(sight(u),sight(t),0,true))return null;
 return t
}
function forceCursor(t,x,y){
 const label=t?.ground?(t.b?.fuel?'Right-click to ignite':t.b?'Demolish':'Fire salvo'):t?.snake?'Target snake':t?(t.enemy?'Force attack':'Friendly fire'):'No target';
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
function highlightObject(t,healing=false){
 const key=t?.ground?t.b:t;
 if(key!==outlined){
  for(const [m] of overlays){scene.remove(m);if(m.isInstancedMesh)m.dispose()}
  overlays.length=0;outlined=key;
  const add=(m,local)=>{
   let copy;
   if(m.isSkinnedMesh){
    copy=new T.SkinnedMesh(m.geometry,skinWash);copy.bind(m.skeleton,m.bindMatrix)
   }else if(m.isInstancedMesh&&!local){
    copy=new T.InstancedMesh(m.geometry,wash,m.count);
    copy.instanceMatrix.copy(m.instanceMatrix)
   }else copy=new T.Mesh(m.geometry,wash);
   copy.frustumCulled=false;copy.matrixAutoUpdate=false;copy.renderOrder=3;
   scene.add(copy);overlays.push([copy,m,local])
  };
  if(t?.b){
   for(const root of t.b.meshes)root.traverse(m=>{if(m.isMesh)add(m)});
   for(const {m,matrix} of t.b.instances)add(m,matrix)
  }else if(t?.snake)t.snake.group.traverse(m=>{if(m.isMesh)add(m)});
  else if(t?.model)t.model.traverse(m=>{if(m.isSkinnedMesh)add(m)})
 }
 if(!overlays.length)return;
 wash.color.setHex(healing?0x62ffad:kids?0x00edff:0xff1010);skinWash.color.copy(wash.color);
 for(const [copy,m,local] of overlays){
  copy.visible=m.visible;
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
