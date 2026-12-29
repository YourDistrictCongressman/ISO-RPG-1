// Rigid upper assembly and two independent tread loops. Bake small details into shared vertex-colored meshes.
const armorCache=new Map();
function makeArmor(team,toy){
 const key=team+':'+toy;
 if(armorCache.has(key))return armorCache.get(key);
 const olive=toy?0x23abae:0x8b743f,edge=toy?0xffae31:0xc4a365,shade=toy?0x187184:0x594c31,
 metal=0x4a4944,dark=0x28282a,black=0x15191b,bolt=0xd8bf85;
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,12),pin=new T.CylinderGeometry(1,1,1,6);
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.12});
 let xyz=[],rgb=[];
 function add(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz));
  m.scale(new T.Vector3(w,h,d));m.setPosition(x,y,z);
  const v=new T.Vector3(),color=new T.Color(c).convertSRGBToLinear();
  for(let i=0;i<(g.index?.count??g.attributes.position.count);i++){
   v.fromBufferAttribute(g.attributes.position,g.index?g.index.getX(i):i).applyMatrix4(m);
   xyz.push(v.x,v.y,v.z);rgb.push(color.r,color.g,color.b)
  }
 }
 function panel(c,...points){
  const col=new T.Color(c).convertSRGBToLinear();
  for(let i=2;i<points.length;i++)for(const p of [points[0],points[i-1],points[i]]){
   xyz.push(...p);rgb.push(col.r,col.g,col.b)
  }
 }
 // Each level describes the half-width, rear, nose, and corner cuts of the casting.
 function cast(rows){
  let prev;
  for(const [y,w,b,f,k,c] of rows){
   const row=[[-w,b+k],[-w,f-k],[-w+k,f],[w-k,f],[w,f-k],[w,b+k],[w-k,b],[-w+k,b]].map(([x,z])=>[x,y,z]);
   if(!prev)panel(c,...row.slice().reverse());
   else prev.forEach((p,i)=>{const j=(i+1)%8;panel(c,p,prev[j],row[j],row[i])});
   prev=row
  }
  panel(rows.at(-1)[5],...prev)
 }
 function bake(name){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
  const mesh=new T.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=true;mesh.name=name;
  xyz=[];rgb=[];return mesh
 }
 const block=(...args)=>add(cube,...args);
 const cyl=(c,x,y,z,r,h,rx=0,rz=0)=>add(r<.05?pin:round,c,x,y,z,r,h,r,rx,0,rz);
 const Q=Math.PI/2;
 // Low glacis, raised fighting compartment and a separate rear engine deck.
 cast([[.21,.84,-2,1.99,.13,shade],[.7,.856,-2.25,2.30,.1,olive],
       [1.09,.856,-2.2,1.49,.1,olive],[1.16,.854,-2.14,1.4,.09,edge]]);
 cast([[1.13,.83,-1.54,1.38,.09,shade],[1.43,1.17,-1.55,1.34,.09,olive],
       [1.48,1.14,-1.56,1.29,.09,edge]]);
 block(olive,0,.98,1.931,1.60,.074,1.12,.44);
 block(shade,0,.728,2.43,1.603,.073,.061,.44);
 block(olive,0,1.296,-1.847,1.65,.356,.637);
 block(metal,0,1.096,-2.183,1.725,.342,.255);
 for(let i=-7;i<=7;i++)block(dark,i*.115,1.097,-2.316,.064,.212,.022);
 for(const s of [-1,1]){
  const x=1.27*s;
  block(team,s*.968,1.511,-1.42,.39,.07,.484);
  block(shade,s*1.16,1.363,-.12,.037,.134,2.36);
  for(let i=0;i<5;i++)block(olive,s*1.18,1.365,.814-i*.47,.048,.109,.442);
  for(const z of [-1.59,-1.26])cyl(bolt,s*1.109,1.55,z,.026,.025);
  cyl(metal,s*.732,1.259,1.351,.086,.106,Q);
  cyl(edge,s*.732,1.259,1.41,.058,.018,Q);
  for(let i=0;i<3;i++)cyl(bolt,s*.738,.821+i*.13,2.349-.274*i,.023,.044,.44)
 }
 const hull=bake('Suspended hull');
 for(const s of [-1,1]){
  const x=1.27*s;
  // Short corner fenders leave the upper run and returning links exposed.
  block(olive,s*1.726,1.012,0,.097,.185,3.71);
  block(edge,s*1.726,1.111,0,.102,.027,3.71);
  for(let i=0;i<6;i++)cyl(bolt,s*1.778,1.012,i*.649-1.62,.024,.023,0,Q);
  for(const end of [-1,1]){
   const angle=end*.23;
   block(shade,x,1.251,1.90*end,.726,.085,.626,angle);
   block(team,x,1.331,1.90*end,.705,.077,.601,angle);
   for(const dx of [-.286,.286])for(const dz of [-.213,.213])
    cyl(bolt,x+dx,1.377-dz*angle,1.90*end+dz,.024,.029,angle)
  }
  block(black,x,.58,0,.52,.78,3.69);
  for(let i=-3;i<=3;i++){
   const y=Math.abs(i)===3?.56:.427,z=i*.566;
   cyl(dark,x,y,z,.311,.64,0,Q);
   cyl(shade,x+s*.32,y,z,.243,.03,0,Q);
   cyl(olive,x+s*.341,y,z,.19,.038,0,Q);
   cyl(metal,x+s*.367,y,z,.102,.056,0,Q);
   cyl(edge,x+s*.403,y,z,.052,.027,0,Q)
  }
 }
 const bogies=bake('Running gear');
 block(metal,0,0,0,.72,.115,.185);
 block(dark,0,-.065,0,.68,.04,.072);
 for(const side of [-1,1])block(0x8b8168,.34*side,0,0,.062,.072,.123);
 const link=bake('Track shoe');
 // The octagon, flat bustle and black mantlet form three distinct silhouettes.
 cyl(metal,0,.041,0,.948,.143);
 block(dark,0,.35,-1.408,1.459,.528,.848);
 block(toy?edge:0x47494b,0,.627,-1.424,1.478,.057,.838);
 for(let i=-5;i<=5;i++)block(black,i*.105,.361,-1.84,.067,.268,.027);
 for(const s of [-1,1]){
  block(metal,s*.735,.336,-1.509,.037,.379,.528);
  for(const z of [-1.696,-1.32])cyl(bolt,s*.757,.466,z,.021,.021,0,Q)
 }
 cast([[.065,1.057,-1.026,1.038,.607,shade],
       [.154,1.145,-1.127,1.122,.661,olive],
       [.547,1.109,-1.086,1.099,.637,olive],
       [.699,.985,-.968,.975,.565,edge]]);
 block(dark,0,.333,1.11,1.006,.492,.247);
 block(metal,0,.591,1.112,1.018,.052,.227);
 for(const s of [-1,1]){
  block(team,s*1.139,.354,.005,.048,.42,.882,0,0,s*.089);
  for(const z of [-.369,.371])for(const y of [.212,.49])cyl(bolt,s*(1.198-y*.089),y,z,.021,.035,0,Q);
  const x=s*.293;
  cyl(shade,x,.343,1.23,.176,.086,Q);
  cyl(edge,x,.343,1.281,.151,.05,Q);
  // Rear cheek launchers follow the swept-back corners.
  block(shade,s*.853,.413,-.792,.24,.218,.477,0,-s*.64);
  for(let i=0;i<3;i++){
   const z=-.611-.147*i,dx=s*(1.057-.141*i);
   cyl(metal,dx,.595,z,.069,.328,0,-s*.763);
   cyl(olive,dx+s*.095,.696,z,.074,.048,0,-s*.763);
   cyl(black,dx+s*.113,.716,z,.052,.018,0,-s*.763)
  }
 }
 cyl(shade,-.347,.722,-.394,.272,.06);
 cyl(metal,-.347,.786,-.394,.253,.082);
 cyl(toy?olive:0x535354,-.347,.835,-.394,.207,.021);
 block(dark,-.347,.858,-.418,.134,.038,.042);
 cyl(black,.384,.689,-1.517,.093,.098);
 cyl(dark,.384,1.32,-1.517,.016,1.23);
 block(metal,.362,.749,.553,.207,.103,.144);
 block(0x9edfe9,.362,.763,.629,.184,.071,.021);
 for(const x of [-.6,0,.6])for(let i=0;i<3;i++)block(shade,x,.707,-.66+i*.049,.134,.014,.022);
 // Flush service hatch, hinge pins and framed vision blocks.
 cyl(shade,.375,.709,-.213,.254,.029);
 cyl(olive,.375,.734,-.213,.231,.029);
 for(const s of [-1,1]){
  cyl(metal,.375+s*.089,.758,-.417,.025,.126,0,0,Q);
  block(shade,-.347+s*.059,.861,-.413,.021,.056,.034);
  block(metal,s*.563,.721,.256,.185,.055,.117,0,.27*s);
  block(0x415563,s*.577,.724,.306,.148,.035,.026,0,.27*s);
  for(let i=0;i<4;i++)cyl(bolt,s*.78,.704,-.36+.257*i,.017,.013)
 }
 block(metal,.375,.76,-.108,.122,.021,.033);
 const turret=bake('Octagonal turret');
 cyl(toy?0x37bfea:metal,0,0,1.514,.089,2.95,Q);
 cyl(olive,0,0,.448,.14,.732,Q);
 cyl(edge,0,0,.811,.144,.063,Q);
 cyl(dark,0,0,.856,.095,.034,Q);
 block(toy?0xff892b:dark,0,0,2.883,.256,.221,.352);
 block(toy?edge:metal,0,.115,2.882,.225,.019,.342);
 for(let i=0;i<3;i++)block(black,0,0,2.779+.09*i,.26,.096,.047);
 add(new T.RingGeometry(.069,.103,12),shade,0,0,3.061,1,1,1);
 cyl(toy?0x42faff:black,0,0,3.061,.068,.004,Q);
 const gun=bake('Recoil assembly');
 const result={hull,turret,gun,bogies,link};armorCache.set(key,result);return result
}
// Test a finite segment against the rendered armor. Ignore children such
// as muzzle flashes. Track links are only relevant for low shots.
function armorHit(a,b,owner,target){
 const dx=b.x-a.x,dz=b.z-a.z,len2=dx*dx+dz*dz;
 let closest=null,ray;
 for(const tank of units){
  if(!tank.tank||tank===owner||tank===target||tank.station!==owner.station||tank.lost)continue;
  const x=tank.p.x-a.x,z=tank.p.z-a.z;
  const k=clamp((x*dx+z*dz)/(len2||1),0,1);
  if((x-k*dx)**2+(z-k*dz)**2>5.76)continue;
  if(!ray)ray=new T.Raycaster(a,b.clone().sub(a).normalize(),0,a.distanceTo(b));
  if(tank.armorTime!==clock||tank.armorModel!==tank.model){
   tank.model.updateWorldMatrix(true,true);
   tank.armorTime=clock;tank.armorModel=tank.model
  }
  const meshes=[tank.body.children[0],tank.turret.children[0],tank.model.children[0]];
  if(Math.min(a.y,b.y)<tank.p.y+.94)meshes.push(...tank.tracks);
  const hit=ray.intersectObjects(meshes,false)[0];
  if(hit&&(!closest||hit.distance<closest.distance))closest={tank,distance:hit.distance,point:hit.point}
 }
 return closest
}
function clearArmor(u,v){
 if(!operation&&!practice&&!ambush&&!layout)return true;
 const aim=o=>sight(o).clone().addScaledVector(Y,o.tank?1.42:1.22+o.model.position.y+.35*(o.kneel||0));
 return !armorHit(aim(u),aim(v),u,v)
}

function behemoth(x,z,enemy){
 const root=new T.Group(),model=new T.Group(),turret=new T.Group(),guns=[];
 const teamColor=enemy?0x2776e4:0xe53426,parts=makeArmor(teamColor,kids);
 const body=new T.Group(),tracks=[];
 root.add(model);model.scale.set(.76,.663,.76);const bogies=parts.bogies.clone(),upper=parts.hull.clone();
 bogies.scale.x=upper.scale.x=.68/.76;
 bogies.scale.z=upper.scale.z=.945;
 model.add(bogies,body);
 body.add(upper,turret);scene.add(root);
 for(const sign of [-1,1]){
  const track=new T.InstancedMesh(parts.link.geometry,parts.link.material,50);
  track.scale.set(.68/.76,1,.945);track.position.x=sign*1.27*track.scale.x;track.distance=0;track.castShadow=track.receiveShadow=true;
  setTrack(track);tracks.push(track);model.add(track)
 }
 root.position.copy(groundV(x,z));root.rotation.y=enemy?0:Math.PI;
 turret.position.set(0,1.495,-.185);turret.add(parts.turret.clone());
 const cradle=new T.Group();cradle.name='Twin gun cradle';
 cradle.position.set(0,.343,1.23);turret.add(cradle);
 for(const s of [-1,1]){
  const gun=parts.gun.clone();cradle.add(gun);gun.position.set(s*.293,0,-.09);
  const tip=new T.Object3D();tip.position.z=3.063;gun.add(tip);guns.push(tip)
 }
 const u={p:root.position,root,model,body,tracks,spring:0,rollKick:0,velocity:0,lastYaw:root.rotation.y,turret,cradle,guns,enemy,selected:false,role:'tank',tank:true,hp:enemy?350:460,cd:1.5,path:[],circle:ring(1.84,teamColor),scan:0,coverCheck:0,step:0,turnSpeed:0,pivot:0,trim:new T.Quaternion(),post:enemy};
 u.max=u.hp;u.circle.visible=false;units.push(u);return u
}
// The lower run travels backwards relative to the hull. Each side integrates
// its own signed displacement, including pivot turns with no forward motion.
function setTrack(track){
 const straight=3.408,r=.493,arc=Math.PI*r,total=2*(straight+arc);
 const m=new T.Object3D();
 for(let i=0;i<track.count;i++){
  const d=((track.distance/(.76*track.scale.z)+i*total/track.count)%total+total)%total;
  let z,y,a;
  if(d<straight){a=0;z=1.704-d;y=.57-r}
  else if(d<straight+arc){a=(d-straight)/r;z=-1.704-r*Math.sin(a);y=.57-r*Math.cos(a)}
  else if(d<2*straight+arc){a=Math.PI;z=d-straight-arc-1.704;y=.57+r}
  else{a=(d-2*straight-arc)/r+Math.PI;z=1.704-r*Math.sin(a);y=.57-r*Math.cos(a)}
  m.position.set(0,y,z);m.rotation.x=a;m.updateMatrix();track.setMatrixAt(i,m.matrix)
 }
 track.instanceMatrix.needsUpdate=true
}
// ---- Tanks flatten what they drive over: sandbags and low fences at once, tall wire once it has bent far enough,
// and enemy soldiers. The hull rides up over each of them.
const crushLength=1.62,crushWidth=1.02;
function crushAhead(u,dt){
 u.strain=1;u.bumps=(u.bumps||[]).filter(b=>D(b,u.p)<4.2);
 const yaw=u.root.rotation.y,x=Math.sin(yaw),z=Math.cos(yaw),turning=Math.abs(u.yawSpeed||0)>.2;
 if((u.pace||0)<.12&&!turning||!alive(u))return;
 const seen=new Set();
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const b of cells.get((Math.floor(u.p.x/5)+i)*100+Math.floor(u.p.z/5)+j)||[]){
  if(b.destroyed||seen.has(b)||!crushable(b)||!u.enemy&&kept(b))continue;seen.add(b);
  if(Math.abs(b.x-u.p.x)>b.w/2+2.4||Math.abs(b.z-u.p.z)>b.d/2+2.4)continue;
  // Walk the length of the obstacle and find how deep the hull has gone into it.
  const long=b.w>b.d,n=Math.ceil(Math.max(b.w,b.d)/.2);let depth=0;
  for(let k=0;k<=n;k++){
   const o=k/n-.5,dx=b.x+(long?o*b.w:0)-u.p.x,dz=b.z+(long?0:o*b.d)-u.p.z,ahead=dx*x+dz*z,side=Math.abs(dx*z-dz*x);
   if(side<crushWidth&&Math.abs(ahead)<crushLength)depth=Math.max(depth,Math.min(crushLength-Math.abs(ahead),(crushWidth-side)*2+.2))
  }
  if(!depth)continue;
  const sign=(long?b.z-u.p.z:b.x-u.p.x)<0?-1:1;
  if(b.crush?.tall){
   const k=depth/1.05;u.strain=Math.min(u.strain,.3);
   let bump=u.bumps.find(v=>v.b===b);if(!bump)u.bumps.push(bump={b,x:b.x,z:b.z,h:0});
   // Take the point straight ahead, not the middle of the panel.
   bump.x=u.p.x+x*(crushLength-depth);bump.z=u.p.z+z*(crushLength-depth);bump.h=.44*Math.min(1,k);
   if(k<1)b.crush.push(sign,1.02*k);
   else{b.crush.fell(sign);bump.h=.44;if(!u.enemy||u.root.visible)report('gate',u.p,'',.9)}
  }else{
   u.strain=Math.min(u.strain,.62);
   if(depth<.12)continue;
   const sand=b.kind==='sand';u.bumps.push({x:u.p.x+x*(crushLength-depth),z:u.p.z+z*(crushLength-depth),h:sand?.24:.1,b});
   if(b.crush)b.crush.fell(sign);else{setBroken(b,true);report('impact',u.p,'',1.8)}
  }
 }
 // The hull stays slow until the wire has gone under its middle.
 for(const b of u.bumps)if(b.h>.3&&(b.x-u.p.x)*x+(b.z-u.p.z)*z>-.6)u.strain=Math.min(u.strain,.42);
 if(u.pace<1.2)return;
 for(const v of units){
  if(v.enemy===u.enemy||v.tank||v.tower||v.dummy||v.actor||v.climb||!alive(v)||v.station!==u.station||Math.abs(v.p.y-u.p.y)>.8)continue;
  const dx=v.p.x-u.p.x,dz=v.p.z-u.p.z,ahead=dx*x+dz*z;
  if(ahead<.2||ahead>crushLength+.12||Math.abs(dx*z-dz*x)>.92)continue;
  damage(v,9999,u.p.clone(),true);
  if(!kids)spray(v.p.clone().add(V(0,0,.4)),false,1.05,u.p,u.station);
  report(kids?'splash':'splat',v.p,'',1.3);u.bumps.push({x:v.p.x,z:v.p.z,h:.11})
 }
}
// Friends hurry out of the way of a tank that is coming at them.
function stepClear(u,dt){
 for(const a of units){
  if(!a.tank||a.enemy!==u.enemy||!alive(a)||!(a.pace>.8)||a.station!==u.station)continue;
  const yaw=a.root.rotation.y,x=Math.sin(yaw),z=Math.cos(yaw),dx=u.p.x-a.p.x,dz=u.p.z-a.p.z,ahead=dx*x+dz*z,side=dx*z-dz*x;
  if(ahead<-.6||ahead>1.7+a.pace*.62||Math.abs(side)>1.5)continue;
  const way=side<0?-1:1;
  for(const s of [way,-way]){
   const p=u.p.clone();p.x+=z*s*dt*3.1;p.z-=x*s*dt*3.1;
   if(!hit(p.x,p.z,.28)&&(!(ambush||harbor)||insideMap(p.x,p.z,.28))){u.p.copy(p);return}
  }
 }
}
function driveTank(u,dt,travel){
 const angle=u.root.rotation.y,delta=wrap(angle-u.lastYaw);
 u.lastYaw=angle;
 if(travel||delta)for(const track of u.tracks){
  track.distance+=travel-track.position.x*u.model.scale.x*delta;
  setTrack(track)
 }
 const x=Math.sin(angle),z=Math.cos(angle);
 const h=(a,b)=>heightAt(u.p.x+x*a+z*b,u.p.z+z*a-x*b);
 u.model.rotation.x=Math.atan2(h(-1.25,0)-h(1.25,0),2.5);
 u.model.rotation.z=Math.atan2(h(0,.8)-h(0,-.8),1.6);
 let rise=0;
 for(const b of u.bumps||[]){
  const s=(b.x-u.p.x)*x+(b.z-u.p.z)*z,k=b.h*Math.exp(-((s/1.15)**2));
  rise=Math.max(rise,k*(s>0?.62:1));u.model.rotation.x-=k*s*.92
 }
 u.model.position.y=rise;
 const v=travel/Math.max(dt,.0001),accel=clamp((v-u.velocity)/Math.max(dt,.0001),-5,5);
 u.velocity=v;
 const pitch=u.body.rotation.x;
 u.spring+=(-85*pitch-10*u.spring-1.24*accel)*dt;
 u.body.rotation.x=clamp(pitch+dt*u.spring,-.065,.075);
 const bank=-clamp(delta/Math.max(dt,.0001)*v*.009,-.04,.04);
 u.rollKick+=(85*(bank-u.body.rotation.z)-10*u.rollKick)*dt;
 u.body.rotation.z=clamp(u.body.rotation.z+dt*u.rollKick,-.10,.10)
}

// Share one projectile mesh across both guns and all salvos. Local +Z is forward.
let shellMesh;
function shellModel(){
 if(kids)return waterBalloon(true);
 if(!shellMesh){
  const rows=[[0,-.29],[.072,-.29],[.082,-.27],[.082,-.23],[.087,-.228],[.087,-.188],[.08,-.185],[.08,.085],[.078,.105],[.073,.125],[.061,.171],[.038,.227],[.012,.268],[0,.273]];
  const profile=rows.map(([r,z])=>new T.Vector2(r,z));
  const g=new T.LatheGeometry(profile,12).rotateX(Math.PI/2).toNonIndexed();
  const colors=[];
  for(let i=0;i<g.attributes.position.count;i+=6){
   const j=(i/6)%(rows.length-1);
   const c=new T.Color(j===4?0xd89042:j===7?0xf8bd48:j>=9?0x96999b:j<=1?0x393532:0x3a454b).convertSRGBToLinear();
   for(let k=0;k<6;k++)colors.push(c.r,c.g,c.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  shellMesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,metalness:.24,roughness:.46}));
  shellMesh.scale.set(.64,.64,.68);shellMesh.name='Banded steel shell'
 }
 return shellMesh.clone()
}
function aimBarrels(u,t,dt){
 const pivot=u.cradle;
 let pitch=0;
 if(t){
  // Solve in turret space so terrain, suspension and vertical scale are included.
  u.turret.updateWorldMatrix(true,false);
  const local=u.turret.worldToLocal(t.p.clone().addScaledVector(Y,t.aimHeight??(t.tank?.92:1+(t.model?.position.y||0)))).sub(pivot.position);
  pitch=clamp(-Math.atan2(local.y,Math.hypot(local.x,local.z)),-.37,.122)
 }
 pivot.rotation.x+=clamp(pitch-pivot.rotation.x,-dt*.88,dt*.88);
 return Math.abs(pitch-pivot.rotation.x)<.015
}

// Baked armor has vertex colors but no UVs. Sample soot in each part's
// local coordinates so the burn pattern stays fixed during the collapse.
function burntArmor(){
 if(burntArmor.mat)return burntArmor.mat;
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:.19});
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 wreckP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwreckP=position;');
  s.fragmentShader=`
   varying vec3 wreckP;
   float ashHash(vec3 p){
    p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
   }
   float ashNoise(vec3 p){
    vec3 a=floor(p),f=smoothstep(vec3(0.),vec3(1.),fract(p));
    vec3 x=vec3(1.,0.,0.),y=x.zxy,z=x.yzx;
    return mix(mix(mix(ashHash(a),ashHash(a+x),f.x),mix(ashHash(a+y),ashHash(a+x+y),f.x),f.y),
               mix(mix(ashHash(a+z),ashHash(a+x+z),f.x),mix(ashHash(a+y+z),ashHash(a+x+y+z),f.x),f.y),f.z);
   }
  `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   // Broad heat stains with a soft oxide margin. Keep the dark metal
   // of tracks and gun tubes darker than the stripped armor panels.
   float panel=smoothstep(.018,.14,dot(diffuseColor.rgb,vec3(.4,.45,.15)));
   vec3 p=wreckP+vec3(3.24,7.61,1.18);
   float heat=.68*ashNoise(p*1.32)+.24*ashNoise(p*3.7)+.08*ashNoise(p*9.);
   float oxide=smoothstep(.54,.72,heat)*(.22+.78*panel);
   vec3 steel=mix(vec3(.018,.017,.017),vec3(.098,.094,.087),smoothstep(.21,.66,heat));
   vec3 rust=mix(vec3(.143,.055,.025),vec3(.31,.127,.046),smoothstep(.58,.81,heat));
   diffuseColor.rgb=mix(steel,rust,oxide)*(.55+.45*panel);
  `);
 };
 return burntArmor.mat=mat
}
function dressWreck(u){
 u.bones={head:u.turret};
 if(!kids)u.model.traverse(m=>{if(m.isMesh)m.material=burntArmor()})
}
function wreck(u,settled=false){
 if(u.wreckState)return;
 u.hp=0;u.settled=true;u.selected=false;u.path=[];u.circle.visible=false;
 u.wreckState={at:clock,settled,next:clock,yaw:u.turret.rotation.y,pitch:u.cradle.rotation.x,
  slope:u.model.rotation.clone(),bank:u.body.rotation.clone(),guns:u.guns.map(g=>g.parent.position.z),
  tracks:u.tracks.map(t=>t.distance),speed:u.velocity,sign:Math.random()<.5?-1:1};
 dressWreck(u);fogObject(u.model);updateWreck(u);
 if(!kids&&!settled){
  const p=localPoint(u.body,V(0,-.48,1.7));
  explosion(p,true,u.station);illuminate(p,0xffb239,9,7,.16);report('blast',u.p)
 }
 refresh()
}
function updateWreck(u){
 const w=u.wreckState,age=clock-w.at,t=w.settled?2:age;
 if(t<1.7||w.posed!==u.model){
  const sink=smooth(t/.65),jump=Math.max(0,1-(t/.27-1)**2),kick=Math.sin(t*16)*Math.exp(-t*3.7)*(1-smooth(t- .7));
  u.model.rotation.copy(w.slope);
  u.body.rotation.copy(w.bank);
  u.turret.rotation.set(0,w.yaw,0);
  if(kids)u.model.rotation.z+=.08*sink;
  else{
   u.body.position.y=-.135*sink+.09*kick;
   u.body.rotation.x+=.092*kick+.028*sink;
   u.body.rotation.z+=w.sign*(.053*kick+.039*sink);
   u.turret.position.y=1.495+.48*jump-.118*sink+.11*kick;
   u.turret.rotation.y+=w.sign*(.57*smooth(t/.83)+.07*kick);
   u.turret.rotation.z=w.sign*(.17*sink+.1*jump-.06*kick);
   u.cradle.rotation.x=w.pitch*(1-sink)-.19*jump+.095*sink+.04*kick;
   u.guns.forEach((g,i)=>g.parent.position.z=w.guns[i]+((i?-.23:-.52)-w.guns[i])*smooth(t/(i?.36:.13)));
   u.tracks.forEach((track,i)=>{track.distance=w.tracks[i]+w.speed*(i?.11:.16)*sink;setTrack(track)})
  }
  w.posed=u.model
 }
 if(kids||age>=120||!u.root.visible)return;
 if(age<30&&clock>=(w.nextFire??0)){
  w.nextFire=clock+.055+Math.random()*.04;
  const heat=1-smooth((age-23)/7);
  const p=localPoint(u.turret,V(-w.sign*(.52+.26*Math.random()),-.74+Math.random()*.48,.25));
  const flame=billow(p,V(.18,Math.random()*.32-.16,1.6+Math.random()),'flame',
   (.43+Math.random()*.47)*heat,Math.min(.54,30-age),.88*heat,u.station);
  flame.wreck=u
 }
 if(clock<w.next)return;
 const strength=(1-.58*smooth((age-48)/16))*(1-smooth((age-103)/17));
 w.next=clock+.17+.13*Math.random()+.14*(1-strength);
 const p=Math.random()<.66?localPoint(u.body,V(.26,-1.65,1.48)):localPoint(u.turret,V(-.35,-.39,.84));
 const plume=billow(p,V(Math.random()-.4,Math.random()-.6,1.2),'soot',1.6+Math.random()*1.15,Math.min(4.1,120-age),.78*strength,u.station);
 plume.wreck=u
}
