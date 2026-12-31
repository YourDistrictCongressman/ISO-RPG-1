'use strict';
// The zoo: every flavor animal in one yard beside the snake and awebo pens on the Test Range,
// with a rifleman to shoot them, grenades that do not run out, and a Reset that brings them all back.
// It is an ordinary drill, so its button, label, camera and Reset work like the others.
const zoo={name:'Zoo',manual:true,x:-66,z:8,half:13,deep:12,yaw:0,view:26,walls:[],red:[[0,1.5]],blue:[],holes:[[[7.2,5.8],[11.8,6.2]],[[7.3,2.6],[11.7,2.7],[9.5,5]]],stock:[],ticks:[],
 tip:'Hold Ctrl and right-click an animal to shoot it, or press G to throw a grenade. The grenades do not run out. Reset Zoo brings every animal back.'};
drills.push(zoo);
// What stands in the yard for good: fences, the pond and the perches.
zoo.build=d=>{
 const {x,z}=d,fence=new T.Group(),s=sculpt(71),level=.16;scene.add(fence);
 lowFence(fence,x,z-4.6,26,true);for(const q of [-1,1])lowFence(fence,x+4.35*q,z-8.3,7.4,false);lowFence(fence,x+5.7,z+1.7,12.6,false);batchParts(fence);
 zoo.pond={x:x-8,z:z+2,rx:3.7,rz:3.7,level};zoo.pads=[];
 const p=zoo.pond,rim=(k,y)=>Array.from({length:28},(_,i)=>{const a=i*Math.PI/14;return new T.Vector3(p.x+p.rx*k*Math.sin(a),y,p.z+p.rz*k*Math.cos(a))});
 // Listed from the outside in, so the faces look up.
 s.loft([rim(1.2,.012),rim(1.1,.24),rim(1,.2),rim(.94,.05),rim(.5,.03),rim(.01,.025)],(i,j)=>[0x7d7a45,0x8a7450,0x6f6245,0x47705c,0x35615a][i-1]??null,false);
 for(let i=0;i<26;i++){const a=i*Math.PI/13,k=.13+.12*s.roll();s.geo(gem(),p.x+p.rx*1.09*Math.sin(a),.2,p.z+p.rz*1.09*Math.cos(a),k*1.5,k,k*1.2,i%3?0x9a8a68:0x7d7059,0,a,0)}
 for(let i=0;i<9;i++){
  const a=i*2.4,r=.9+.8*Math.sqrt(i),m=sculpt(80+i),g=new T.Group(),w=.34+.05*(i%3);g.position.set(p.x+r*Math.sin(a),level+.012,p.z+r*Math.cos(a));
  for(let k=0;k<11;k++){const e=j=>new T.Vector3(w*Math.sin(a+j*.53),.012+.01*Math.sin(j*2),w*Math.cos(a+j*.53));m.tri(new T.Vector3(),e(k),e(k+1),k%2?0x6f9a44:0x5c8a3a)}
  m.mesh(g).castShadow=false;scene.add(g);zoo.pads.push({x:g.position.x,z:g.position.z,r:w,g})
 }
 const water=new T.Mesh(new T.CircleGeometry(p.rx*.99,28),new T.MeshStandardMaterial({color:tint(0x2f7f7c),transparent:true,opacity:.45,depthWrite:false,roughness:.25}));water.rotation.x=-Math.PI/2;water.position.set(p.x,level,p.z);scene.add(water);
 zoo.perches=[[7.6,-2.9,1.15],[11.4,-2.3,.8],[9.5,.6,0,1]].map(([a,b,y,roam])=>{if(y){s.rod(x+a,y/2,z+b,.34,y,0x6f5138);s.rod(x+a,y+.01,z+b,.37,.05,0xb08a5c)}return {x:x+a,y:y&&y+.035,z:z+b,roam,yaw:.4,sky:{x:x+4,z:z-1,r:7,h:7},bird:null}});
 // Holes for the crabs.
 for(const [a,b] of zoo.holes.flat()){s.geo(gem(),x+a+.1,.0,z+b+.14,.36,.05,.28,0xe6b878,0,a,0);s.geo(gem(),x+a,.012,z+b,.17,.045,.13,0x2a1e14)}
 s.mesh();// Its rim stops boots like a low fence does, and lets a grenade in.
 for(const q of [-1,1]){rails.push({rail:true,x:p.x+q*p.rx*.86,z:p.z,w:.3,d:p.rz*1.4,h:.24},{rail:true,x:p.x,z:p.z+q*p.rz*.86,w:p.rx*1.4,d:.3,h:.24});for(const r of [-1,1])rails.push({rail:true,x:p.x+q*p.rx*.72,z:p.z+r*p.rz*.72,w:1,d:1,h:.24})}
};
// Puts a fresh set of animals in the yard and takes the old ones away, dead or alive.
zoo.restock=()=>{
 for(let i=effects.length-1;i>=0;i--){const e=effects[i],q=e.m?.position;if(q&&Math.abs(q.x-zoo.x)<16&&Math.abs(q.z-zoo.z+2)<14){retireEffect(e);effects.splice(i,1)}}
 for(const o of zoo.stock){scene.remove(o);o.traverse(m=>m.geometry?.dispose())}
 for(const t of zoo.animals||[])awebos.splice(awebos.indexOf(t),1);
 for(const p of zoo.perches)p.bird=null;for(const p of zoo.pads)p.frog=null;
 const {x,z,pond}=zoo,objects=new Set(scene.children),known=awebos.length;zoo.ticks=[zooCow(x-8.7,z-8.3),zooDog(x,z-8.2),zooBigfoot(x+8.7,z-8.4)];
 const ripple=()=>{const m=new T.Mesh(zoo.ring??=new T.RingGeometry(.4,.47,24),new T.MeshBasicMaterial({color:0xe6f4f0,transparent:true,opacity:0,depthWrite:false}));m.rotation.x=-Math.PI/2;scene.add(m);return m};
 for(let i=0;i<5;i++)zoo.ticks.push(pondKoi(i,pond,ripple));for(let i=0;i<4;i++)zoo.ticks.push(pondFrog(i,zoo.pads,pond.level,ripple));
 const wet=(a,b)=>Math.hypot(a-pond.x,b-pond.z)<pond.rx,shore={perches:zoo.perches,wet,surface:()=>pond.level,busy:()=>true,open:()=>false,tall:()=>[]};
 zoo.perches.forEach((p,i)=>zoo.ticks.push(pelican(p,shore,i)));
 zoo.holes.forEach((spots,kind)=>{const legs=crabLegs(kind,spots.length);spots.forEach(([a,b],i)=>zoo.ticks.push(crab(x+a,z+b,kind,legs,i,shore)))});
 zoo.animals=awebos.slice(known);zoo.stock=scene.children.filter(o=>!objects.has(o))
};
function zooTick(dt){
 if(D(focus,V(zoo.x,zoo.z))>zoom+30)return;
 for(const f of zoo.ticks)f(dt);
 for(const u of zoo.units)if(alive(u))u.frags=fragLimit(u)
}
const zooCount=()=>{const down=zoo.animals.filter(t=>!t.hp).length;return down?down+' of '+zoo.animals.length+' animals down. Reset Zoo to bring them back.':zoo.tip};
function zooLabels(){
 if(zoom>60)return;
 ctx.save();ctx.font='bold 12px Segoe UI';ctx.textAlign='center';
 for(const [name,a,b] of [['Cow',-8.7,-4.3],['Dog',0,-4.3],['Bigfoot',8.7,-4.3],['Fish and frogs',-8,7.4],['Pelicans and crabs',9.4,7.4]]){
  const [x,y]=at(V(zoo.x+a,zoo.z+b)),w=ctx.measureText(name).width/2+7;ctx.fillStyle='#19201cef';ctx.fillRect(x-w,y-11,2*w,22);ctx.fillStyle='#ffc455';ctx.fillText(name,x,y+4)
 }
 ctx.restore()
}
const handle=(root,y)=>{const o=new T.Object3D();o.position.y=y;root.add(o);return o};
function zooCow(x,z){
 const cow=ranchCow(x,z,.9,0x7c3520);let fell,side,torn;
 quarry(cow.root,handle(cow.root,1),'cow',.8,1,(p,blast)=>{fell=clock;side=Math.random()<.5?-1:1;if(blast&&!kids){torn=true;cow.tear(p)}},3);
 return ()=>fell==null?cow(clock):torn||cow.fall(clock-fell,side)
}
function zooDog(x,z){
 const dog=yardDog(x,z),{root}=dog,trunk=root.children.find(o=>o.isMesh),limbs=root.children.filter(o=>o.isGroup);let t=0,side=0,torn;
 quarry(root,handle(root,.52),'dog',.42,.52,(p,blast)=>{side=Math.random()<.5?-1:1;if(blast&&!kids){torn=true;burst(root,trunk,limbs,p,3)}else if(!kids)spray(root.localToWorld(new T.Vector3(0,.5,0)),false,.6,p)});
 return dt=>{
  if(!side)return dog(dt);if(torn)return;
  // Over on its side: legs give way first, the head lands last.
  t+=dt;const k=clamp(t/.5,0,1)**2,slack=smooth(t/.8),shake=t>.5?Math.exp(-7*(t-.5))*Math.sin(20*(t-.5)):0;
  root.rotation.order='YXZ';root.rotation.z=side*(1.5*k-.06*Math.abs(shake));root.position.y=.1*k;
  const [head,tail,...legs]=limbs;head.rotation.set(.3*slack+.06*shake,0,side*.25*slack);tail.rotation.set(-.3*slack,.3*side*slack,0);legs.forEach((l,i)=>l.rotation.x=slack*(i%2?-.35:.3)+.1*shake)
 }
}
// Out of the woods and on show: it paces, looks at whoever comes close and waves.
function zooBigfoot(x,z){
 const {root,body,head,arms,legs,stand,HEEL}=sasquatchModel(x,z);root.name='Bigfoot';let t=0,gait=0,pace=0,wave=0,way=1,flinch=0,end,torn;root.rotation.y=.2;
 quarry(root,handle(body,.45),'bigfoot',.75,1.35,(p,blast)=>{
  end=0;if(blast&&!kids){torn=true;burst(root,body.children.find(o=>o.isMesh),[head,...arms.map(a=>a.arm),...legs.map(l=>l.leg)],p,3.4,'y')}else{sound(70,.4,.7);if(!kids)spray(body.localToWorld(new T.Vector3(0,.5,.2)),false,1,p)}
 },6,()=>{flinch=1;sound(92,.2,.5)});
 return dt=>{
  if(torn)return;t+=dt;
  if(end!=null){
   // Straight back like a felled tree, arms thrown wide.
   end+=dt;const k=clamp((end-.25)/.75,0,1)**2,e=smooth(end/.8),bump=end>1?Math.exp(-6*(end-1))*Math.abs(Math.sin(14*(end-1))):0;
   root.rotation.order='YXZ';root.rotation.x=-1.5*k+.05*bump;root.position.y=.26*k;body.rotation.set(0,0,0);head.rotation.set(-.3*e,.3*e,0);
   arms.forEach(({arm,fore},i)=>{const q=i?1:-1;arm.rotation.set(-.4*e,0,q*(.1+1.25*e));fore.rotation.set(-.3,0,0)});legs.forEach(({leg,shin,foot},i)=>{leg.rotation.x+=((i?-.25:-.05)-leg.rotation.x)*e;shin.rotation.x+=((i?.4:.12)-shin.rotation.x)*e;foot.rotation.x+=(.35-foot.rotation.x)*e});return
  }
  const guest=shoreVisitor(root.position,8),beat=t%14,walking=!guest&&beat>6;
  pace=near1(pace,walking?1:0,dt*1.6);wave=near1(wave,guest&&guest.d<6.5&&t%5<2.4?1:0,dt*3);flinch=Math.max(0,flinch-dt*1.8);
  if(walking&&Math.abs(root.position.x-x)>2.4&&Math.sign(root.position.x-x)===way)way=-way;
  const aim=guest?Math.atan2(guest.u.p.x-root.position.x,guest.u.p.z-root.position.z):walking?way*Math.PI/2:.2,before=root.rotation.y;root.rotation.y=turnTo(before,aim,dt*2.2);
  const off=Math.abs(wrap(aim-root.rotation.y)),turning=clamp(off*2,0,1),v=1.15*pace*(1-turning);root.position.x+=v*dt*Math.sin(root.rotation.y);root.position.z+=(z-root.position.z)*Math.min(1,dt*pace);
  gait+=dt*(v/1.2+.8*turning*(off>.05?1:0));const stride=.3*pace*(1-turning),lean=.1+.12*flinch,height=1.08+.012*Math.sin(t*1.9)-.03*pace-.1*flinch;
  body.position.y=height;body.rotation.x=lean;body.rotation.z=.04*Math.sin(t*.62)*(1-pace)+.03*Math.sin(gait*2*Math.PI)*pace;
  for(const i of [0,1]){const u=(gait+i*.5)%1,s=u<.5?0:(u-.5)*2,lift=Math.sin(Math.PI*s)*(.18*pace+.1*turning);stand(i,{f:stride*(u<.5?1-4*u:2*smooth(s)-1),u:HEEL+lift},-.25*lift,lean,height)}
  const swing=.5*pace*Math.sin(gait*2*Math.PI);head.rotation.set(-.12-.3*flinch,guest?0:.5*Math.sin(t*.7)*(1-pace),0);
  arms.forEach(({arm,fore,hand},i)=>{const q=i?1:-1,up=i?wave:0,s=q*swing;arm.rotation.set(s-.02-2.5*up,0,q*(.1+.35*up));fore.rotation.set(-.3-.35*Math.max(0,-s)-.3*up,0,up*.45*Math.sin(t*7));hand.rotation.set(.12,0,-q*.12+up*.2*Math.sin(t*7-.6))})
 }
}
