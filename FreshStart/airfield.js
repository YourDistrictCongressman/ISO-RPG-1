'use strict';
// Airbase pieces shared by the courier strip and the radar base.
// The outside stair climbs to the gallery. With open set, the door leads up inside to the control room.
function controlTower(x,z,label='ATC  •  RELAY',open=true){
 const chalk=0xeedfc5,navy=0x2a4149;
 const mast=site(x,z,4.8,4.8,10);mast.name='Control tower';
 // The roof is its own group, so it can fade over anyone in the control room.
 const roof=[],cap=new T.Group(),deck=(y,d,h,c,into=mast)=>prop(0,0,y,d,d,h,c,new T.CylinderGeometry(.5,.5,1,8,1,false,Math.PI/8),into);
 deck(3.18,5.1,6.36,0xaea994);
 for(const y of [.3,3.3,5.97])deck(y,5.32,.22,navy);
 deck(6.32,8.3,.38,chalk);deck(6.54,7.55,.22,navy);
 deck(9.18,8.28,.26,chalk,cap);deck(9.36,7.85,.14,navy,cap);
 const panes=new T.Group();mast.add(panes);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,side=new T.Group();mast.add(side);side.rotation.y=a;
  const pane=vehicleGlass(prop(3.31*Math.sin(a),3.31*Math.cos(a),7.89,2.74,.038,2.44,navy,box,panes));
  pane.rotation.y=a;
  prop(1.37,3.31,7.87,.168,.17,2.55,chalk,box,side);
  prop(0,3.31,7.04,2.77,.133,.81,0x4b5555,box,side);
  prop(0,3.33,8.84,2.77,.085,.058,navy,box,side);
  prop(0,2.37,7.48,1.92,.74,.116,0x756450,box,side);
  for(const s of [-1,1])prop(.79*s,2.36,7.06,.082,.57,.82,navy,box,side);
  prop(0,2.53,7.85,.78,.39,.61,0x30393e,box,side);
  for(const z of [2.32,2.736])prop(0,z,7.87,.65,.024,.46,i%2?0x5cafa2:0x638595,box,side);
  prop(0,2.05,7.57,.62,.22,.05,0xd2cbb8,box,side);
  prop(0,1.45,7.08,.57,.55,.18,navy,box,side);
  prop(0,1.2,7.37,.57,.1,.67,navy,box,side);
  prop(0,1.45,6.86,.12,.12,.49,iron,pole,side);
  prop(0,2.37,4.23,.87,.07,1.44,navy,box,side);
  batchParts(side)
 }
 prop(0,0,10.32,.13,.13,2.02,iron,pole,cap);
 const beacon=prop(0,0,11.4,.42,.42,.45,0xd04a29,ball,mast);
 for(const s of [-1,1])prop(1.6*s,.59,10,.07,.07,1.63,navy,pole,cap);
 // A hinged steel door in front of an unlit stairwell.
 prop(0,2.375,1.24,1.24,.05,2.44,0x101516,box,mast).castShadow=false;
 for(const q of [-1,1])prop(.7*q,2.43,1.27,.14,.16,2.56,navy,box,mast);
 prop(0,2.43,2.55,1.54,.16,.14,navy,box,mast);
 const door=new T.Group();mast.add(door);door.position.set(-.62,0,2.47);door.name='Tower door';
 prop(.62,0,1.24,1.22,.07,2.42,0x3d5f69,box,door);prop(.62,.045,1.85,.62,.03,.5,navy,box,door);
 for(const q of [-1,1])prop(1.1,.07*q,1.12,.07,.09,.26,0xd6a63d,box,door);
 for(const y of [.4,1.24,2.1])prop(.03,.03,y,.1,.1,.2,0x24292b,box,door);
 // One facet of the shaft is just under two metres wide.
 signBoard(mast,label,0,2.52,2.84,1.86).scale.y=1.35;
 // Gallery rail, floodlights and an outside stair.
 const s=sculpt(x*3+z);
 for(let i=0;i<8;i++){const p=k=>[4.05*Math.sin(k*Math.PI/4+Math.PI/8),4.05*Math.cos(k*Math.PI/4+Math.PI/8)],a=p(i),b=p(i+1);s.bar([a[0],6.5,a[1]],[a[0],7.4,a[1]],.07,0xd6a63d);if(i===1)s.bar([a[0],6.5,.45],[a[0],7.4,.45],.07,0xd6a63d);for(const y of [6.95,7.4])i===1?s.bar([a[0],y,.45],[b[0],y,-1.55],.05,0xd6a63d):s.bar([a[0],y,a[1]],[b[0],y,b[1]],.05,0xd6a63d)}
 const z0=-4.4,z1=.5,sx=4.42;for(let i=0;i<24;i++)s.box(sx,.25+i*.262,z0+(i+.5)*(z1-z0)/24,.9,.06,.3,i%2?0x5a6468:0x66716f);for(const u of [-.45,.45])s.bar([sx+u,.05,z0-.05],[sx+u,6.42,z1],.09,0x4b5559);
 for(const u of [-.45,.45])s.bar([sx+u,1.05,z0],[sx+u,7.4,z1],.05,0xd6a63d);for(let i=1;i<24;i+=4)for(const u of [-.45,.45]){const v=i/24,b=z0+v*(z1-z0);s.bar([sx+u,6.4*v,b],[sx+u,6.4*v+1,b],.04,0xd6a63d)}
 s.box(sx,6.46,1.02,.96,.09,1.1,0x5a6468);for(const y of [6.95,7.4]){s.bar([sx+.45,y,z1],[sx+.45,y,1.55],.05,0xd6a63d);s.bar([sx+.45,y,1.55],[sx-.6,y,1.55],.05,0xd6a63d)}for(const b of [z1,1.5])s.bar([sx+.42,0,b],[sx+.42,7.4,b],.1,0x4b5559);s.bar([sx+.42,3.2,1.5],[2.4,3.2,.8],.08,0x4b5559);
 blocks.push({x:x+sx,z:z-1.35,w:.95,d:5.9,h:2.4});
 const at=(a,b,y=0)=>V(x+a,z+b,y);
 addTower({name:'Tower gallery',base:0,away:V(0,-1),way:[{p:at(sx,z0-.6)},{p:at(sx,z0,.25)},{p:at(sx,z1,6.5)},{p:at(sx,1,6.51)},{p:at(3.72,1,6.51)}],spots:[[3.62,-.5],[2.6,2.6],[0,3.68]].map(([a,b])=>at(a,b,6.51)),
  boxes:[new T.Box3(at(sx-.6,z0-.6),at(sx+.6,1.6,6.6)),new T.Box3(at(3.4,-3,6.5),at(4.2,3,7.6))]});
 if(open)addTower({name:'Control room',base:0,yaw:Math.PI,away:V(0,1),swing:door,roof,way:[{p:at(0,3.35)},{p:at(0,1.3)},{p:at(0,1.3,6.66),ladder:true},{p:at(0,.75,6.66)}],spots:[[.5,.3],[-.5,.3],[0,-.6]].map(([a,b])=>at(a,b,6.66)),
  boxes:[new T.Box3(at(-.75,2.2),at(.75,2.7,2.6)),new T.Box3(at(-2.9,-2.9,6.7),at(2.9,2.9,9))]});
 const top=sculpt(z);rooftopUnit(top,0,9.42,-1.7,.8);for(const q of [-1,1]){top.bar([q*2.4,9.4,1.8],[q*2.4,10,1.8],.07,0x4b5559);top.box(q*2.4,10.1,1.95,.5,.34,.22,0x33393b);top.box(q*2.4,10.1,2.07,.42,.26,.02,0xffe9b0)}
 s.mesh(mast);batchParts(mast);top.mesh(cap);batchParts(cap);mast.add(cap);cap.traverse(m=>{if(m.isMesh){m.material=m.material.clone();roof.push(m)}});
 return {mast,beacon,door,panes}
}
// Woven fence on steel posts. Soldiers can see and shoot through it.
let wovenWire;
function chainlink(points,h=2.15){
 if(!wovenWire){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.strokeStyle='#c3c7c1';g.lineWidth=3.4;
  for(let i=-64;i<=128;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+64,64);g.moveTo(i+64,0);g.lineTo(i,64);g.stroke()}
  const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
  wovenWire=new T.MeshStandardMaterial({map,transparent:true,alphaTest:.12,side:T.DoubleSide,roughness:.7,depthWrite:false})
 }
 // One mesh holds the posts and rails, another the wire. Each panel keeps its share of both, so a tank can bend it.
 const s=sculpt(points.length*7),steel=0x8d948f,pos=[],uv=[],nor=[],panels=[],up=6,over=6;
 for(let i=1;i<points.length;i++){
  const [ax,az]=points[i-1],[bx,bz]=points[i],l=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(l/2.5)),along=Math.abs(bx-ax)>Math.abs(bz-az),ux=(bx-ax)/l,uz=(bz-az)/l,row=[];
  const post=j=>{
   const x=ax+(bx-ax)*j/n,z=az+(bz-az)*j/n;s.rod(x,.05,z,.3,.12,0x9d9585);const from=s.count;
   for(let k=0;k<4;k++)s.rod(x,(k+.5)*(h+.06)/4,z,j&&j<n?.075:.12,(h+.06)/4,steel);s.bar([x,h,z],[x+(along?0:.24),h+.3,z+(along?.24:0)],.04,steel);return [from,s.count]
  };
  for(let j=0;j<n;j++){
   const a={x:ax+(bx-ax)*j/n,z:az+(bz-az)*j/n},len=l/n,steelParts=[post(j)],from=s.count,wire=pos.length/3;
   const strip=(y,o,t,color,cuts)=>{for(let k=0;k<cuts;k++){const c=(k+.5)*len/cuts,x=a.x+ux*c+(along?0:o),z=a.z+uz*c+(along?o:0);s.box(x,y,z,along?len/cuts:t,t,along?t:len/cuts,color)}};
   strip(h,0,.055,steel,5);strip(.1,0,.03,steel,2);for(const o of [.1,.2,.3])strip(h+o,o*.8,.02,0x6e756f,3);
   steelParts.push([from,s.count]);if(j===n-1)steelParts.push(post(n));
   for(let p=0;p<over;p++)for(let q=0;q<up;q++)for(const [c,d] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
    const t=(p+c)/over*len,y=(q+d)/up*h;pos.push(a.x+ux*t,y,a.z+uz*t);uv.push((j*len+t)/.62,y/.62);nor.push(along?0:1,0,along?1:0)
   }
   const block={x:a.x+ux*len/2,z:a.z+uz*len/2,w:along?len:.16,d:along?.16:len,h,wire:true};
   const panel={block,a,ux,uz,len,h,angle:0,left:0,right:0,sign:1,steel:steelParts,wire:[[wire,pos.length/3]]};
   block.crush={tall:true,push:(sign,k)=>bendPanel(panel,sign*(along?ux:-uz),k),fell:sign=>fellPanel(panel,sign*(along?ux:-uz))};
   blocks.push(block);row.push(panel);panels.push(panel);wirePanels.push(panel)
  }
  row.forEach((p,k)=>{p.before=row[k-1];p.after=row[k+1]})
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));
 const m=new T.Mesh(g,wovenWire),frame=s.mesh(scene);m.name='Chainlink';scene.add(m);
 for(const p of panels){p.meshes=[[m,p.wire],[frame,p.steel]];p.rest=p.meshes.map(([o,parts])=>parts.map(([from,to])=>[from,o.geometry.attributes.position.array.slice(from*3,to*3),o.geometry.attributes.normal.array.slice(from*3,to*3)]))}
}
// Lean every point of a panel by its height: the wire curls over from the ground, and a neighbour only
// gives way near the post it shares.
function shapePanel(p){
 const lean=(t,y)=>{
  const near=k=>Math.max(0,1-k/(p.len*.62))**2,own=p.angle*(.9+.1*Math.sin(Math.PI*clamp(t/p.len,0,1)));
  return Math.max(own,p.left*near(t),p.right*near(p.len-t))
 };
 p.meshes.forEach(([mesh],i)=>{
  const {position,normal}=mesh.geometry.attributes;
  for(const [from,at,facing] of p.rest[i])for(let k=0;k<at.length;k+=3){
   const x=at[k]-p.a.x,z=at[k+2]-p.a.z,t=x*p.ux+z*p.uz,o=x*-p.uz+z*p.ux,y=at[k+1],full=lean(t,y);
   // Integrate the curl up from the foot. The angle grows with height until the panel lies flat.
   let out=0,high=0,a=0;const steps=4,flat=clamp((full-1.1)/.4,0,1);
   for(let j=0;j<steps;j++){const v=(j+.5)/steps*y/p.h;a=full*(flat+(1-flat)*(.35+.65*Math.min(1,v*1.25)));out+=Math.sin(a)*y/steps;high+=Math.cos(a)*y/steps}
   const crumple=flat*(.05+.05*Math.sin(t*5+y*3)+.035*Math.sin(y*9+t*2));
   const side=p.sign*(out+o*p.sign*Math.cos(a)),px=p.a.x+p.ux*t-p.uz*side,pz=p.a.z+p.uz*t+p.ux*side,index=(from*3+k);
   position.array[index]=px;position.array[index+1]=Math.max(.02,high-o*p.sign*Math.sin(a)+crumple);position.array[index+2]=pz;
   const nx=facing[k],ny=facing[k+1],nz=facing[k+2],no=(-p.uz*nx+p.ux*nz)*p.sign,nt=p.ux*nx+p.uz*nz,ro=no*Math.cos(a)+ny*Math.sin(a),ry=ny*Math.cos(a)-no*Math.sin(a);
   normal.array[index]=p.ux*nt-p.uz*ro*p.sign;normal.array[index+1]=ry;normal.array[index+2]=p.uz*nt+p.ux*ro*p.sign
  }
  position.needsUpdate=normal.needsUpdate=true;mesh.frustumCulled=false
 })
}
// An explosion tears one section out between its posts. The wire and its rails whip away
// from the blast, tumble and land crumpled some way off. The posts stay, bent outward.
const wirePanels=[];
let lastBreach={at:-9};
function blastFence(p){
 // Twin shells and a drum beside a grenade still open a single gap.
 if(clock-lastBreach.at<.5&&D(lastBreach.p,p)<4)return;
 let best,near=1.7;
 for(const q of wirePanels){const b=q.block;if(b.destroyed||p.y-heightAt(b.x,b.z)>b.h+.8)continue;const d=distanceFromProp(p,b);if(d<near){near=d;best=q}}
 if(best){lastBreach={at:clock,p:p.clone()};blowPanel(best,p)}
}
function blowPanel(p,from){
 const b=p.block,sign=((from.x-b.x)*-p.uz+(from.z-b.z)*p.ux)>0?-1:1,far=1.5+.7*Math.random(),spin=(Math.random()<.5?-1:1)*(.25+.35*Math.random()),slide=(Math.random()-.5)*.9,life=.8;
 b.destroyed=true;sceneryVersion++;
 const pose=k=>{
  const go=1-(1-k)**2.2,crush=smooth(k*4),roll=1.5*Math.PI*go,sr=Math.sin(roll),cr=Math.cos(roll),sy=Math.sin(spin*go),cy=Math.cos(spin*go),rise=p.h/2+(.06-p.h/2)*k*k+1.5*4*k*(1-k),lean=.3*smooth(k*3),sl=Math.sin(lean),cl=Math.cos(lean);
  p.meshes.forEach(([mesh],i)=>{
   const {position,normal}=mesh.geometry.attributes,last=p.rest[i].length-1;
   p.rest[i].forEach(([start,at,facing],part)=>{
    const post=i===1&&(part===0||part===2);
    for(let j=0;j<at.length;j+=3){
     const x=at[j]-p.a.x,z=at[j+2]-p.a.z,t=x*p.ux+z*p.uz,o=(x*-p.uz+z*p.ux)*sign,y=at[j+1],nt=facing[j]*p.ux+facing[j+2]*p.uz,no=(facing[j]*-p.uz+facing[j+2]*p.ux)*sign,ny=facing[j+1];
     let along,out,high,mt=nt,mo,my;
     if(post){along=t;out=o*cl+y*sl;high=y*cl-o*sl;mo=no*cl+ny*sl;my=ny*cl-no*sl}
     else{
      const u=(t-p.len/2)*(1-.2*crush),v=(y-p.h/2)*(1-.2*crush),w=o+crush*(.17*Math.sin(t*4.3+y*2.9)+.11*Math.sin(y*6.1-t*3.7)),q=v*sr+w*cr;
      along=p.len/2+slide*go+u*cy-q*sy;out=far*go+q*cy+u*sy;high=rise+v*cr-w*sr;mo=ny*sr+no*cr;my=ny*cr-no*sr
     }
     const n=start*3+j,side=out*sign;
     position.array[n]=p.a.x+p.ux*along-p.uz*side;position.array[n+1]=Math.max(.02,high);position.array[n+2]=p.a.z+p.uz*along+p.ux*side;
     normal.array[n]=p.ux*mt-p.uz*mo*sign;normal.array[n+1]=my;normal.array[n+2]=p.uz*mt+p.ux*mo*sign
    }
   });
   position.needsUpdate=normal.needsUpdate=true;mesh.frustumCulled=false
  })
 };
 effects.push({m:new T.Object3D(),ttl:life,step(e,dt,done){
  const k=done?1:clamp(1-e.ttl/life,0,1);pose(k);
  // The cut edges of the wire on either side curl the same way.
  for(const [q,edge] of [[p.before,'right'],[p.after,'left']])if(q&&!q.block.destroyed&&q[edge]<.3){if(!q.angle&&!q.left&&!q.right)q.sign=sign;q[edge]=.3*smooth(k*3);shapePanel(q)}
 }});
 const at=groundV(b.x,b.z);at.y+=.9;sparks(at,12,0xe8e2c8);report('gate',at,'',1.4)
}
function bendPanel(p,sign,k){
 if(p.block.destroyed||k<=p.angle)return;
 if(!p.angle)p.sign=sign;
 p.angle=k;shapePanel(p);
 const tug=.42*k;
 if(p.before&&!p.before.block.destroyed&&p.before.right<tug){if(!p.before.angle)p.before.sign=p.sign;p.before.right=tug;shapePanel(p.before)}
 if(p.after&&!p.after.block.destroyed&&p.after.left<tug){if(!p.after.angle)p.after.sign=p.sign;p.after.left=tug;shapePanel(p.after)}
}
function fellPanel(p,sign){
 if(p.block.destroyed)return;
 if(!p.angle)p.sign=sign;
 p.block.destroyed=true;sceneryVersion++;
 const from=p.angle;let time=0;
 // The wire snaps free and slaps down. The panels beside it spring back a little.
 effects.push({m:new T.Object3D(),ttl:.42,step(e,dt,done){
  time=done?1:clamp(1-e.ttl/.42,0,1);p.angle=from+(1.52-from)*time*time;shapePanel(p);
  for(const [q,edge] of [[p.before,'right'],[p.after,'left']])if(q&&!q.block.destroyed){q[edge]=Math.max(q[edge],.4)*(1-.012*Math.sin(time*9));shapePanel(q)}
 }});
 const at=groundV(p.block.x,p.block.z);at.y+=.6;sparks(at,7,0xc3c7c1);report('metal',at,'',2)
}
// A small aircraft on its wheels, nose towards +z. low adds a second wing under the first. bare leaves
// the engine cowling off. Its measurements come from the span, so it can be fitted to a hangar.
function lightPlane(g,{span=8,low=false,color=0xe9dfc8,trim=0xb53125,mark,bare=false}={}){
 const s=sculpt(span*7+low),clear=sculpt(9),dark=0x2b2f30,glassy=0x3a5663,V3=(x,y,z)=>new T.Vector3(x,y,z),n=14;
 const rows=[[2.42,1.34,.3,.3],[2.3,1.35,.46,.46],[1.62,1.35,.52,.54],[1.6,1.35,.5,.52],[1.2,1.355,.51,.56],[.7,1.36,.52,.6],[-.5,1.34,.5,.56],[-1.7,1.24,.33,.4],[-2.9,1.12,.17,.25],[-3.75,1.05,.05,.16]];
 const ring=([z,y,w,h])=>Array.from({length:n},(_,j)=>{const a=j*2*Math.PI/n,p=Math.sin(a),q=Math.cos(a);return V3(w*Math.sign(p)*Math.abs(p)**.75,y+h*Math.sign(q)*Math.abs(q)**.75,z)});
 // The top of the body is open under a glazed cabin.
 const hull=rows.slice(bare?3:0);
 s.loft(hull.map(ring),(i,j)=>{const a=(j+.5)*2*Math.PI/n;return !low&&hull[i]?.[0]<1&&hull[i][0]>-1&&Math.cos(a)>.35?null: Math.abs(Math.cos(a)+.12)<.2?trim:color});
 // An airfoil, from section to section. Each is [x, height, chord, middle].
 const wing=(list,k,c)=>s.loft(list.map(([x,y,l,m])=>[[.5,0],[.34,.09],[.05,.12],[-.5,.01],[-.2,-.03],[.3,-.05]].map(([o,q])=>V3(x,y+q*l*k,m+o*l))),(i,j)=>i===1||i===list.length-1?trim:c),h=span/2;
 const deck=low?2.42:2.06,plane=(half,y,l,m)=>[[-half,y+.06,l*.62,m],[-half+.45,y+.05,l,m],[0,y,l,m],[half-.45,y+.05,l,m],[half,y+.06,l*.62,m]];
 wing(plane(h,deck,1.3,.55),1,color);if(low)wing(plane(h*.8,.92,1.2,.35),1,color);
 wing(plane(1.45,1.22,.8,-3.35),.7,color);
 s.loft([-.04,.04].map(x=>[[-2.75,1.2],[-3.35,2.05],[-3.75,2.12],[-3.98,1.2],[-3.7,1]].map(([z,y])=>V3(x,y,z))),trim);
 if(low){
  // Two open cockpits with windscreens, and the struts and wires between the wings.
  for(const z of [.35,-.65]){s.geo(sceneryBall,0,1.9,z,.34,.07,.36,dark);s.box(0,2,z+.36,.5,.24,.02,glassy,-.5);s.box(0,1.9,z-.36,.42,.2,.08,0x6b4630,.15)}
  for(const q of [-1,1]){for(const z of [.05,1]){s.bar([q*h*.66,.98,z-.15],[q*h*.7,2.44,z],.06,trim);s.bar([q*.32,1.8,z],[q*.5,2.44,z],.05,dark)}
   for(const z of [.2,.8]){s.bar([q*.45,1,z],[q*h*.69,2.42,z],.014,0x8e9492);s.bar([q*.5,2.42,z],[q*h*.66,1,z],.014,0x8e9492)}}
 }else{
  // A glazed cabin under the wing, with lift struts.
  s.box(0,1.62,.35,.86,.03,1.7,0x3a342b);s.box(0,1.76,1,.8,.24,.06,dark);for(const q of [-1,1]){s.box(q*.21,1.8,.3,.34,.36,.08,0x7a5638,-.12);s.box(q*.21,1.67,.52,.34,.1,.4,0x6b4a30)}
  for(const q of [-1,1]){clear.box(q*.47,1.82,.95,.03,.36,.62,glassy,0,0,q*.1);clear.box(q*.46,1.82,.22,.03,.36,.62,glassy,0,0,q*.1);clear.box(q*.43,1.8,-.42,.03,.3,.46,glassy,0,0,q*.12);s.bar([q*.48,1,.62],[q*h*.56,2.05,.62],.07,color);s.bar([q*.48,1,.3],[q*h*.56,2.05,.3],.05,color);
   s.box(q*.525,1.35,.55,.015,.72,.7,shadeHex(color,.9));s.box(q*.54,1.42,.28,.02,.04,.12,dark)}
  s.box(0,1.95,.3,.84,.28,1.5,shadeHex(color,.92));clear.box(0,1.88,1.22,.8,.4,.03,glassy,-.55)
 }
 // Engine, or its cowling with a cooling slot, then the spinner and propeller.
 if(bare){s.box(0,1.35,1.95,.42,.4,.62,0x4b5152);for(const q of [-1,1])for(let i=0;i<3;i++){s.rod(q*.32,1.38,1.75+i*.22,.17,.26,0x7d8584,0,0,Math.PI/2);for(let k=0;k<3;k++)s.rod(q*(.25+k*.07),1.38,1.75+i*.22,.21,.02,0x9aa19f,0,0,Math.PI/2)}for(const q of [-1,1])s.bar([q*.3,1.15,1.7],[q*.34,.98,2.3],.06,0x8a5a3a);s.bar([-.2,1.6,1.7],[.2,1.62,2.1],.03,0xb8301f)}
 else for(const q of [-1,1]){s.box(q*.2,1.42,2.44,.2,.16,.03,dark);s.bar([q*.3,.9,1.9],[q*.32,.82,1.4],.07,0x6b6f6c)}
 s.geo(sceneryBall,0,1.34,2.6,.15,.15,.2,trim);for(const q of [-1,1]){s.box(q*.07,1.34+q*.5,2.6,.15,.92,.03,dark,0,q*.3,-q*.14);s.box(q*.14,1.34+q*.97,2.6,.14,.12,.032,0xe2b23c,0,q*.3,-q*.14)}
 for(const q of [-1,1]){s.bar([q*.3,.95,1.05],[q*.88,.34,1.25],.08,trim);s.bar([q*.3,.95,.5],[q*.88,.34,1.2],.05,trim);s.rod(q*.95,.29,1.22,.58,.17,0x26282a,0,0,Math.PI/2);s.rod(q*.95,.29,1.22,.26,.19,0xd8d2bd,0,0,Math.PI/2);for(const e of [-1,1])s.box(q*.95,.07,1.22+e*.36,.3,.12,.13,0xe2b23c)}
 s.bar([0,1,-3.5],[0,.16,-3.75],.05,dark);s.rod(0,.13,-3.78,.24,.08,0x26282a,0,0,Math.PI/2);
 if(mark)for(const q of [-1,1]){s.rod(q*h*.66,deck+.2,.55,.8,.012,0xf4efe2);s.rod(q*h*.66,deck+.215,.55,.42,.012,mark);s.rod(q*.36,1.28,-1.55,.46,.02,0xf4efe2,0,0,Math.PI/2);s.rod(q*.375,1.28,-1.55,.24,.02,mark,0,0,Math.PI/2)}
 if(clear.count)paintedGlass(clear.build(),g);
 const m=s.mesh(g);m.material=m.material.clone();m.material.side=T.DoubleSide;m.material.shadowSide=T.BackSide;return m
}
// Arched hangar with four sliding leaves and a button beside them. Face 0 opens south, 1 east, 2 north, 3 west.
// inside(L,t,F,P) furnishes it, where t draws and F places things as seen from outside, looking in at the back wall.
// tall is the height of the doors. The eaves and the roof go up with them.
function hangar(x,z,w,d,face,label,color=0x8d9a91,inside,tall=3.3){
 const turn=face*Math.PI/2,c=Math.round(Math.cos(turn)),n=Math.round(Math.sin(turn)),to=(u,o)=>[u*c+o*n,o*c-u*n],q=face%2,dark=0x39464a,lite=shadeHex(color,1.12),eave=tall-.7,rise=2.5,gap=w/2-1.9,m=16;
 const side=k=>'FRBL'[(face+k)%4],front=side(0),back=side(2),H=openHouse(label,x,z,q?d:w,q?w:d,[eave]),L=H.levels[0],P=([u,y],o)=>{const [a,b]=to(u,o);return new T.Vector3(a,y,b)};
 L.shell(color,shadeHex(color,1.06),{[front]:[{c:0,w:gap*2,top:eave}]});H.h=eave+rise;
 for(const k of [1,2,3]){const long=k===2?w:d,N=Math.round(long/.5);for(let i=0;i<=N;i++)L.clad(side(k),(i/N-.5)*(long-.2),.09,.28,eave,.02,.05,i%2?lite:shadeHex(color,.94));L.clad(side(k),0,long+.1,0,.28,.03,.07,0x8a8272)}
 for(const e of [-1,1])L.clad(front,to(e*(w/2+gap)/2,0)[q?1:0],w/2-gap,0,.28,.03,.07,0x8a8272);
 for(const k of [1,3])for(const v of [-.27,.27])L.window(side(k),v*d,1.7,1.2,.8,{frame:0x5b6260,bars:2,curtains:false});
 // The arch: ribs and sheets fade together, and each gable goes with its own wall.
 const arc=t=>{const a=Math.PI*t;return [-Math.cos(a)*w/2,eave+Math.sin(a)*rise]},r=H.lid;
 for(let i=0;i<m;i++){
  const a=arc(i/m),b=arc((i+1)/m);r.quad(P(a,d/2),P(b,d/2),P(b,-d/2),P(a,-d/2),i%2?0x77837e:0x7f8b85);
  for(let j=0;j<=6;j++){const o=(j/6-.5)*d,v=p=>{const h=P([p[0]*1.004,p[1]+.02],o);return [h.x,h.y,h.z]};r.bar(v(a),v(b),.09,0x68746f)}
  for(const f of [-1,1]){
   const s=L.s[f>0?front:back],lo=v=>f>0&&Math.abs(v)<gap+.01?tall:eave,o=f*(d/2-.05),A=P([a[0],Math.min(a[1],lo(a[0]))],o),B=P([b[0],Math.min(b[1],lo(b[0]))],o),C=P(b,o),D=P(a,o),k=i%2?lite:color;
   f>0?s.quad(A,B,C,D,k):s.quad(B,A,D,C,k);const A2=P([a[0],Math.min(a[1],lo(a[0]))],o-f*.05),B2=P([b[0],Math.min(b[1],lo(b[0]))],o-f*.05),C2=P(b,o-f*.05),D2=P(a,o-f*.05);f>0?s.quad(B2,A2,D2,C2,shadeHex(k,.9)):s.quad(A2,B2,C2,D2,shadeHex(k,.9));
   const p=P(a,f*(d/2+.03)),e=P(b,f*(d/2+.03));s.bar([p.x,p.y,p.z],[e.x,e.y,e.z],.2,ivory)
  }
 }
 const s=pieceTool(L.s[front],0,0,turn),low=pieceTool(L.s.base,0,0,turn),top=pieceTool(r,0,0,turn);
 for(const e of [-1,1]){s.box(e*(gap+.08),tall/2+.5,d/2-.06,.16,tall-1,.26,dark);low.box(e*(gap+.08),.5,d/2-.06,.16,1,.26,dark)}
 s.box(0,tall+.08,d/2-.02,w*.86,.16,.26,dark);s.box(0,tall+1.32,d/2+.06,.34,.3,.16,dark);s.box(0,tall+1.27,d/2+.16,.26,.2,.03,0xffe3a0);
 for(const v of [-.28,0,.28]){const [a,b]=to(0,v*d);roofVent(r,a,eave+rise-.02,b,1.3)}
 low.box(0,.012,d/2+.6,gap*2,.02,1.1,0x8a8474);
 const X=H.w/2-wallThick,Z=H.d/2-wallThick;L.floor([0x918b7c,0x8a8475],-X,X,-Z,Z,2.2,2.2,.03);
 // The leaves hang from two tracks inside the wall and stack up behind the ends of it.
 const o=L.door(!q,to(0,d/2-wallThick/2)[1-q],0,gap*2,eave,{kind:'slide',side:front,trim:false,draw:()=>{}}),hung=new T.Group(),wide=gap/2,leaves=[];
 hung.rotation.y=turn;hung.position.copy(o.leaf.position).negate().applyAxisAngle(new T.Vector3(0,1,0),-o.leaf.rotation.y);hung.rotation.y-=o.leaf.rotation.y;o.leaf.add(hung);
 for(const e of [-1,1])for(const i of [0,1]){
  const leaf=new T.Group(),k=sculpt(73+e+i),from=e*wide*(i+.5),far=e*(w/2-.12-wide/2);hung.add(leaf);leaves.push([leaf,from,far]);leaf.position.set(from,0,d/2-.3-i*.13);
  k.box(0,tall/2+.03,0,wide,tall-.06,.07,i?0xa7a594:0xb3b19f);for(let j=0;j<=5;j++)for(const f of [-1,1])k.box((j/5-.5)*(wide-.1),tall/2+.03,f*.045,.06,tall-.1,.03,j%2?0x9a9988:0x8f8e7f);
  k.box(0,2.6,.07,wide*.64,.5,.02,0x3b5058);k.box(0,.42,.066,wide,.32,.02,0xd6a63d);for(let j=0;j<4;j++)k.box((j/4-.36)*wide,.42,.078,.18,.32,.01,0x2b2f30,0,0,.5);
  if(!i)k.box(-e*(wide/2-.16),1.35,.09,.07,.46,.06,0x3a4144);const m=k.mesh(leaf);m.material=m.material.clone()
 }
 o.move=k=>{for(const [leaf,from,far] of leaves)leaf.position.x=from+(far-from)*k};
 // The button is in a hooded box outside. A second one works from the inside.
 const at=(u,b,y=0)=>{const [i,j]=to(u,b);return V(x+i,z+j,y)},u=gap+1.05,g=new T.Group(),grip=new T.Object3D();g.position.set(x,0,z);g.rotation.y=turn;scene.add(g);
 const buttons=[[u,d/2,0],[w/2-wallThick,d/2-1.6,-Math.PI/2]].map(([a,b,yaw],i)=>{const h=new T.Group();h.position.set(a,1.35,b);h.rotation.y=yaw;g.add(h);prop(0,.1,0,.46,.18,.62,0x4b5559,box,h);prop(0,.2,.36,.54,.32,.05,0x30373a,box,h);const m=prop(0,.22,0,.3,.3,.11,0xe84621,pole,h);m.rotation.x=Math.PI/2;m.material=m.material.clone();return m});
 scene.add(grip);o.spots=[at(u,d/2+.95),at(w/2-1.15,d/2-1.6)];o.button=at(u,d/2+.1,1.35);
 // A locked door says why, once somebody has walked up and tried it.
 o.hand=handyman(o.spots,p=>{const m=buttons[+(p===o.spots[1])];m.getWorldPosition(grip.position);return Math.atan2(grip.position.x-p.x,grip.position.z-p.z)},.45,()=>{if(o.locked)return say(o.locked);o.held=!o.open;moveDoor(o,!o.open,o.hand.spot())},grip);
 H.tick=()=>{if(o.lit!==o.open){o.lit=o.open;for(const {material:m} of buttons){m.color.setHex(o.open?0x75ff68:0xe84621);m.emissive.setHex(o.open?0x217622:0x991600)}}};
 // Work lamps under the ribs, then whatever this one is used for.
 for(const v of [-.22,.22]){top.rod(0,eave+rise-.55,v*d,.5,.12,0x2f4d45);top.ball(0,eave+rise-.64,v*d,.22,.12,.22,0xffe9b0)}
 const F=furnish(L),room=F.room(-X,X,-Z,Z),line=(k,list)=>F.line(room,side(k),list),spot=(kind,a,b,yaw=0,...more)=>{const [i,j]=to(a,b);return F.at(room,kind,i,j,yaw+turn,...more)};
 const keep=(a0,a1,b0,b1)=>{const [i,j]=to(a0,b0),[k,l]=to(a1,b1);F.keep(Math.min(i,k),Math.max(i,k),Math.min(j,l),Math.max(j,l))};
 const solid=(a,b,ww,dd,h)=>{const [i,j]=to(a,b);keep(a-ww/2,a+ww/2,b-dd/2,b+dd/2);L.solid(i,j,q?dd:ww,q?ww:dd,h)};
 const park=(o,a=0,b=0,yaw=0)=>{const h=new T.Group();[h.position.x,h.position.z]=to(a,b);h.rotation.y=turn+yaw;L.groups.in.add(h);lightPlane(h,o);solid(a,b-.55,1.1,6.5,1.9);for(const e of [-1,1])solid(a+e*.85,b+1.2,.5,.9,.7);if(o.low)for(const e of [-1,1]){const l=o.span*.4-.55;solid(a+e*(.55+l/2),b+.35,l,1.1,1.1);keep(...[l+.5,l+1.45].map(v=>a+e*v).sort((m,n)=>m-n),b-.6,b+1.3)}solid(a,b-3.3,2.8,.9,1.4)};
 keep(-gap,gap,d/2-1.5,d/2);keep(w/2-1.4,w/2,d/2-2.2,d/2);
 const t=pieceTool(L.s.in,0,0,turn);inside?.({L,t,line,spot,keep,solid,park,room});
 signBoard(L.groups[front],label,...to(0,d/2+.12),tall+.75,Math.min(w*.46,4.2),'#2a4149').rotation.y=turn;
 return finishHouse(H)
}
// Holding office with a barred cell. The south door is open and the roof fades once the squad can see in.
function holdingHouse(x,z,label){
 const w=9.6,d=7.4,h=2.72,c=0xbcb27e,dark=0x3b4a4e,trim=0x6d6a55,g=site(x,z),roof=site(x,z),s=sculpt(x*3+z),lid=sculpt(9),lite=shadeHex(c,1.1);
 roof.name='Holding roof';
 const wall=(a,b,l,k)=>{
  blocks.push({x:x+a,z:z+b,w:l,d:k,h:h+.2});s.box(a,h/2,b,l,h,k,c);s.box(a,.16,b,l+.05,.32,k+.05,0x70685c);
  const long=l>k,n=Math.round(Math.max(l,k)/.36);
  for(let i=0;i<=n;i++){const o=(i/n-.5)*(Math.max(l,k)-.1);for(const f of [-1,1])s.box(a+(long?o:f*l/2),h/2+.12,b+(long?f*k/2:o),long?.11:.04,h-.3,long?.04:.11,i%2?c:lite)}
 };
 // The doorway leaves two metres clear.
 s.box(0,.02,0,w,.06,d,0x8b8371);for(let i=-4;i<=4;i++)s.box(i*1.05,.052,0,.03,.01,d-.2,0x6f6859);
 wall(0,-d/2,w,.18);wall(-w/2,0,.18,d);wall(w/2,0,.18,d);wall(-2.05,d/2,5.5,.18);wall(3.8,d/2,2,.18);
 for(const q of [.7,2.8])s.box(q+(q<1?.06:-.06),1.15,d/2,.14,2.3,.28,ivory);s.box(1.75,2.5,d/2,2.2,.44,.2,c);s.box(1.75,2.3,d/2,2.2,.12,.28,ivory);
 // Door leaf folded back against the outside wall.
 s.box(3.72,1.12,d/2+.17,1.8,2.16,.08,dark);s.box(3.72,1.6,d/2+.22,.9,.5,.02,0x2f4750);s.geo(sceneryBall,4.44,1.05,d/2+.26,.08,.08,.08,0xe4ab49);
 s.box(1.75,.05,d/2+.42,2.3,.1,.7,0x9b9384);
 windowUnit(s,-3.1,1.6,d/2+.09,1.3,.86,0,{frame:0x5b6260});windowUnit(s,-w/2-.09,1.75,.4,1,.5,-Math.PI/2,{frame:0x5b6260,bars:3});
 windowUnit(s,w/2+.09,1.6,-1,1.3,.86,Math.PI/2,{frame:0x5b6260});for(const q of [-1,2.6])windowUnit(s,q,1.6,-d/2-.09,1.3,.86,Math.PI,{frame:0x5b6260});
 // Cell bars run front to back with a gap for the gate.
 const cell=-1.9,bars=(a,b)=>{blocks.push({x:x+cell,z:z+(a+b)/2,w:.12,d:b-a,h:2.4,wire:true});for(let q=a;q<=b+.01;q+=.24)s.rod(cell,1.2,q,.05,2.4,0x41484a);for(const y of [.12,1.2,2.4])s.box(cell,y,(a+b)/2,.08,.07,b-a,0x353b3d)};
 bars(-d/2+.12,-.75);bars(.75,d/2-.12);s.box(cell,2.4,0,.08,.07,1.5,0x353b3d);
 const gate=new T.Group(),leaf=sculpt(4);g.add(gate);gate.name='Cell gate';gate.position.set(cell,0,-.75);
 for(let q=.1;q<1.5;q+=.24)leaf.rod(0,1.2,q,.05,2.3,0x596164);for(const y of [.1,1.15,2.3])leaf.box(0,y,.74,.07,.06,1.46,0x474e50);leaf.box(.03,1.1,1.3,.16,.26,.24,0x8a7440);leaf.mesh(gate);
 // A sliding bolt with a knob, worked from the guard's side.
 const bolt=new T.Group(),slide=sculpt(5);bolt.name='Cell bolt';gate.add(bolt);bolt.position.set(.14,1.1,1.3);
 slide.bar([0,0,-.2],[0,0,.24],.045,0x9ba2a0);slide.bar([0,0,-.1],[.1,0,-.1],.035,0xb9bfba);slide.geo(sceneryBall,.11,0,-.1,.032,.032,.032,0xb9bfba);slide.mesh(bolt);
 const grip=new T.Object3D();grip.position.set(.11,0,-.1);bolt.add(grip);
 // Bunk, bucket and tally marks in the cell.
 s.box(-4.1,.38,-.3,1.15,.1,2.5,0x4b5559);for(const a of [-4.6,-3.6])for(const b of [-1.4,.8])s.box(a,.18,b,.07,.36,.07,0x4b5559);
 s.box(-4.1,.48,-.3,1.05,.13,2.4,0x8f9a86);s.box(-4.1,.59,-1.2,.8,.14,.5,0xd8d2bd);s.rod(-4.3,.2,2.6,.4,.4,0x6d777a);
 for(let i=0;i<9;i++)s.box(-4.68,1.5+(i>4?.32:0),2.2-(i%5)*.12,.02,.22,.025,0xe9dfc4,i%5===4?.9:0);
 // Guard's desk with a lamp, radio, ledger and chair. Lockers and a notice board line the walls.
 s.box(3.4,.78,-2.3,2,.08,.95,0x7a5637);for(const q of [2.65,4.15])s.box(q,.38,-2.3,.42,.76,.85,0x694a30);s.box(3,.84,-2.2,.44,.03,.32,0xeee3c9);s.box(3.02,.86,-2.2,.02,.02,.3,0x7c3528);
 s.box(3.95,.98,-2.5,.6,.32,.3,0x47533e);for(let i=0;i<3;i++)s.rod(3.76+i*.18,1,-2.34,.08,.04,0xd9cfb4,Math.PI/2);s.bar([4.2,1.1,-2.55],[4.36,2,-2.6],.02,0x22282a);
 s.rod(2.62,.86,-2.55,.2,.06,0x2f3a3c);s.bar([2.62,.86,-2.55],[2.7,1.22,-2.45],.03,0x2f3a3c);s.geo(sceneryBall,2.76,1.24,-2.38,.22,.14,.22,0x3f6b52);
 s.box(3.3,.5,-1.3,.52,.07,.52,0x5b6260);s.box(3.3,.82,-1.06,.5,.6,.06,0x5b6260);for(const a of [-.2,.2])for(const b of [-.2,.2])s.box(3.3+a,.25,-1.3+b,.05,.5,.05,0x33393b);
 for(let i=0;i<3;i++){s.box(-1.2+i*.62,1,-d/2+.36,.58,1.9,.5,i%2?0x66776f:0x5d6f68);for(let k=0;k<3;k++)s.box(-1.2+i*.62,1.62-k*.07,-d/2+.62,.34,.025,.02,0x36423f);s.box(-1+i*.62,1.05,-d/2+.63,.04,.14,.03,0xc7bf9f)}
 s.box(w/2-.12,1.65,1.6,.05,.9,1.3,0x9a7448);for(const [a,b,k] of [[1.75,1.3,0xf2e8cf],[1.6,1.75,0xe3c56a],[1.85,2,0xf2e8cf]])s.box(w/2-.16,a,b,.02,.32,.26,k);
 s.box(4.2,.3,2.4,.8,.6,.8,0x8a6a42);s.box(4.2,.62,2.4,.84,.05,.84,0x6b4f30);s.rod(4.1,.76,2.3,.12,.24,0xc9d2cc);
 blocks.push({x:x+3.4,z:z-2.3,w:2,d:.95,h:1},{x:x-.58,z:z-d/2+.36,w:1.9,d:.5,h:2},{x:x+4.2,z:z+2.4,w:.8,d:.8,h:.7},{x:x-4.1,z:z-.3,w:1.1,d:2.5,h:.55});
 s.mesh(g);
 // Shallow metal roof with ribs, eaves and a vent.
 lid.box(0,h+.12,0,w+.6,.2,d+.7,0x6d4234);for(let i=0;i<=24;i++)lid.box((i/24-.5)*(w+.5),h+.25,0,.07,.08,d+.7,0x8a5545);
 for(const f of [-1,1]){lid.box(0,h+.12,f*(d/2+.37),w+.66,.26,.07,ivory);lid.box(f*(w/2+.32),h+.12,0,.07,.26,d+.76,ivory)}
 rooftopUnit(lid,2.4,h+.22,-1.4,.8);roofVent(lid,-2.6,h+.22,.6,1.2);lid.mesh(roof);
 signBoard(roof,label,-2.1,d/2+.42,h+.36,3.2);
 const skins=[];roof.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.transparent=true;skins.push(m)}});
 const view=roofView(x,z,w,d,[V(x+1.75,z+d/2-.5,1.2)]);
 return {gate,bolt,grip,inside:p=>Math.abs(p.x-x)<w/2&&Math.abs(p.z-z)<d/2,
  sync(allies,dt){
   const see=view(allies);
   for(const {material:m} of skins){m.opacity+=((see?.07:1)-m.opacity)*Math.min(1,dt*12);m.depthWrite=!see}
  }}
}
// The sleeve hangs from a ring on the mast in five hoops, and every hoop follows the one before it.
const windsocks=[];
function windsock(x,z){
 const s=sculpt(5),g=site(x,z,.4,.4,3),hoops=[];s.bar([0,0,0],[0,4.7,0],.12,0xeedfc5);s.rod(0,.1,0,.8,.2,0x9d9585);s.mesh(g);
 for(let i=0,parent=g;i<5;i++){
  const hoop=new T.Group(),r=.28-.035*i,p=sculpt(6+i);parent.add(hoop);hoop.position.set(i?.42:.07,i?0:4.5,0);
  p.geo(new T.CylinderGeometry(r-.03,r,.44,12,1,true),.21,0,0,1,1,1,i%2?0xeedfc5:0xd8622d,0,0,-Math.PI/2);
  p.geo(new T.CylinderGeometry(r,r-.03,.43,12,1,true).scale(-1,1,1),.21,0,0,.97,1,.97,i%2?0xc4b79f:0xa5481f,0,0,Math.PI/2);
  p.mesh(hoop);hoops.push(hoop);parent=hoop
 }
 windsocks.push({hoops,phase:x*.7+z})
}
function blowSocks(){
 for(const {hoops,phase} of windsocks){
  const t=clock+phase,gust=.55+.3*Math.sin(t*.43)+.15*Math.sin(t*1.1+2);
  hoops.forEach((h,i)=>{
   h.rotation.y=i?.075*Math.sin(t*4.2-i*1.15)*(1.3-gust*.5):.3*Math.sin(t*.37)+.12*Math.sin(t*1.3);
   h.rotation.z=(i?-.16:-.1)*(1.15-gust)-.03*Math.sin(t*5.1-i*1.3)
  })
 }
}
// Concrete slabs with joints, oil and tyre marks.
function slab(points,color='#9c9482',step=3.4){
 onGround(()=>{
  dc.save();dc.beginPath();for(const [x,z] of points)dc.lineTo(x,z);dc.closePath();dc.fillStyle=color;dc.fill();dc.clip();
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
  dc.strokeStyle='#5e584b88';dc.lineWidth=.07;for(let x=x0;x<=x1;x+=step){dc.beginPath();dc.moveTo(x,z0);dc.lineTo(x,z1);dc.stroke()}for(let z=z0;z<=z1;z+=step){dc.beginPath();dc.moveTo(x0,z);dc.lineTo(x1,z);dc.stroke()}
  for(let i=0;i<(x1-x0)*(z1-z0)*4;i++){dc.fillStyle=i%2?'#fff3cf1e':'#1f1a1626';dc.fillRect(x0+rand()*(x1-x0),z0+rand()*(z1-z0),.1+rand()*.4,.1)}
  for(let i=0;i<(x1-x0)*(z1-z0)/40;i++){dc.fillStyle='#2e29241c';dc.beginPath();dc.ellipse(x0+rand()*(x1-x0),z0+rand()*(z1-z0),.3+rand()*1.3,.2+rand()*.8,rand()*3,0,7);dc.fill()}
  dc.restore()
 })
}
// One hand on the bolt, then a heave on the bars with the whole back.
function openCell(u,remember){
 const j=u.stationJob,t=j.elapsed,k=smooth(t*7)*(1-smooth((t-.86)/.12)),pull=smooth((t-.42)/.3);
 u.model.position.y=0;u.carbine.visible=k<.05;
 const turn=(axis,r)=>swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(axis.applyQuaternion(u.root.quaternion),r));
 turn(X.clone(),(.2-.34*pull)*k);turn(Y.clone(),(.25-.7*pull)*k);
 reachLeft(u,remember,worldPos(j.grip),k,V(-.8,0,-1),'R')
}
const beaconRed=()=>new T.MeshBasicMaterial({color:0xd04a29});
function airfieldMission(){
 let jail,freed,friend,door,doorTime=0,ladder,rolled=0,offscreen=0,pilot,prison,fuel,tower,launch,cache,plane,flightPath,beacon,valve,departure,roll,gantry,aboard=false,attack=false;
 const routes=[
  routeLine([[0,38],[0,-122]],12.4,'runway'),
  routeLine([[5,27],[13,26],[19,21],[20,12],[19.4,-2],[19,-20],[14,-29],[5,-33]],5.4,'taxi'),
  routeLine([[-118,34],[-84,22],[-60,28],[-46,22.6],[-30,21],[-16,20.6],[-7,20]],4.4,'gravel'),
  routeLine([[-17,20],[-16,8],[-16.6,-8],[-20,-18],[-29,-22.8],[-39,-26.4],[-48,-37],[-66,-56],[-82,-84],[-90,-118]],4,'gravel'),
  routeLine([[35.6,30.6],[36.6,34.2],[40.5,36.2],[47,35.4],[66,46],[92,40],[118,52]],4.4,'gravel')
 ];
 const spinners=[],lamps=[],chalk=0xeedfc5,navy=0x2a4149,paint=0xd04a29;
 function transport(display=false){
  plane=site(0,8,display?0:2.05,10,2.5);
  plane.name="Courier";
  const add=(x,z,y,w,d,h,c,g)=>prop(x,z,y,w,d,h,c,g,plane);
  // Section profiles run nose to tail. The paint follows the skin around both sides.
  function hull(rows,c,offset=0,across=false){
   const xyz=[],uv=[],idx=[],n=24;
   for(const [i,[a,y,w,h,sweep=0]] of rows.entries()){
    for(let j=0;j<n;j++){
     const t=2*Math.PI*j/n,b=w*Math.sin(t),p=y+h*Math.cos(t);
     xyz.push(...(across?[a,p,b+sweep]:[offset+b,p,a]));
     uv.push((a+5.5)/11,1-Math.min(j,n-j)*2/n);
     const l=i*n+j,r=i*n+(j+1)%n;
     if(i)idx.push(l-n,l,r,r,r-n,l-n)
    }
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
   const m=add(0,0,0,1,1,1,c,geo);
   m.material=m.material.clone();m.material.side=T.DoubleSide;return m
  }
  const ivory=0xfff6df,blue=0x174478;
  const skin=hull([[-5.5,1.24,0,0],[-5.39,1.25,.43,.22],[-5,1.28,.71,.35],[-4.22,1.39,.88,.53],[-3.9,1.47,.94,.65],[-3.22,1.71,1,.97],[-2.65,1.77,1.025,1.08],[-1.8,1.77,1.03,1.1],[1.4,1.77,1.03,1.1],[2.2,1.81,.925,.96],[3.42,1.97,.65,.7],[4.95,2.17,.29,.35],[5.5,2.21,0,0]],0xffffff);
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=384;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff6df';ctx.fillRect(0,0,1024,384);
  function shape(color,points){
   ctx.fillStyle=color;ctx.beginPath();for(const p of points)ctx.lineTo(...p);ctx.closePath();ctx.fill()
  }
  shape('#ae2f29',[[16,232],[264,242],[527,208],[810,96],[900,23],[794,134],[582,215],[269,249]]);
  shape('#153e73',[[16,230],[228,236],[382,182],[461,91],[695,115],[811,76],[759,123],[611,186],[380,230],[245,242]]);
  shape('#b53125',[[378,170],[449,84],[695,106],[804,65],[695,116],[455,96]]);
  shape('#242e3a',[[112,0],[199,0],[229,90],[148,135],[125,116]]);
  shape('#232e3c',[[157,142],[234,95],[280,105],[278,163],[167,176]]);
  ctx.globalCompositeOperation='destination-out';
  shape('#ffffff',[[122,3],[193,3],[218,87],[150,125],[133,111]]);
  shape('#ffffff',[[174,141],[235,103],[273,111],[271,155],[174,167]]);
  ctx.globalCompositeOperation='source-over';
  for(const x of [306,402,488,574,650]){
   for(const [r,c] of [[24,'#eee3c9'],[21,'#29384a'],[18,'#ffffff']]){
    ctx.globalCompositeOperation=r===18?'destination-out':'source-over';
    ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,151,r,r+7,0,0,7);ctx.fill()
   }
  }
  ctx.globalCompositeOperation='source-over';
  ctx.fillStyle='#424043';ctx.fillRect(319,201,18,5);
  skin.material.map=new T.CanvasTexture(canvas);skin.material.map.encoding=T.sRGBEncoding;
  skin.material.map.anisotropy=4;skin.material.alphaTest=.45;
  // Split out the port cabin panel on existing profile seams so the paint lines up.
  const frame=[],panel=[],geo=skin.geometry,idx=geo.index.array;
  for(let j=0;j<idx.length;j+=6){
   const row=Math.floor(j/144),arc=j/6%24;
   (row===6&&arc>=15&&arc<21?panel:frame).push(...idx.slice(j,j+6))
  }
  door=new T.Group();door.name='Forward door';plane.add(door);door.position.set(-.953,1.77,-2.65);
  const leaf=new T.Mesh(geo.clone(),skin.material);leaf.geometry.setIndex(panel);
  door.add(leaf);leaf.position.copy(door.position).negate();geo.setIndex(frame);
  for(const part of [skin,leaf]){
   const glass=vehicleGlass(new T.Mesh(part.geometry));
   glass.name='Cabin glazing';glass.scale.set(.995,.995,.995);part.add(glass)
  }
  add(0,-.4,1.005,1.2,5.3,.067,navy);
  for(const s of [-1,1]){
   for(const z of [-2.94,-.91,.12,1.16]){
    add(.419*s,z,1.32,.55,.48,.114,navy);
    add(.419*s,z+.24,1.67,.55,.095,.76,navy)
   }
   add(.36*s,-3.68,1.673,.63,.32,.21,0x36373b);
   add(.36*s,-3.51,1.692,.34,.024,.115,0x749c98)
  }
  // A rope ladder lives rolled up inside the sill: two ropes and four flat rungs.
  ladder=new T.Group();ladder.name='Rope ladder';ladder.position.set(-1.03,1,-2.21);plane.add(ladder);
  {const cord=0x1d1f22,rung=0x2b2e31,ropes=[],rungs=[],coil=prop(0,0,0,.2,.2,.52,rung,wheelDisk,ladder);coil.rotation.x=Math.PI/2;
   for(const z of [-.25,.25])for(const x of [-.028,.028]){const m=prop(x,z,0,.022,.022,1,cord,box,ladder);m.userData.x=x;ropes.push(m)}
   for(let i=0;i<4;i++){const g=new T.Group();ladder.add(g);rungs.push(g);prop(0,0,0,.1,.5,.042,rung,box,g);prop(0,0,.024,.05,.36,.008,0x4a4e52,box,g);for(const z of [-.25,.25])prop(0,z,0,.13,.065,.07,cord,box,g);batchParts(g)}
   ladder.userData.roll=(k,sway=0)=>{
    ladder.visible=k>.01;if(!ladder.visible)return;
    const l=.965*k;ladder.rotation.z=sway;
    for(const m of ropes){m.scale.y=l;m.position.y=-l/2}
    rungs.forEach((g,i)=>{const at=.23*(i+1);g.visible=at<=l+.02;g.position.y=-at});
    // The part still rolled up drops with the free end and gets smaller.
    const r=.05+.2*Math.sqrt(1-k);coil.visible=k<.97;coil.scale.set(r,coil.scale.y,r);coil.position.y=-l
   };
   ladder.userData.roll(0)
  }
  // Swept high wing, stabilizer and fin.
  for(const s of [-1,1]){
   hull([[0,2.77,1.12,.18,-.3],[s*3,2.8,1.03,.15,-.25],[s*6.95,2.97,.64,.086,.05],[s*7.22,3.03,.49,.061,.09],[s*7.27,3.05,0,0,.09]],ivory,0,true);
   hull([[0,2.19,.75,.1,4.15],[s*2.48,2.29,.46,.054,4.53],[s*2.57,2.31,0,0,4.61]],ivory,0,true);
   add(s*7.12,.07,3,.21,.98,.12,s>0?0x2ba484:paint,ball);
   add(s*5,.59,2.91,3.69,.035,.03,navy).rotation.y=.012*s;
   hull([[-2.39,2.58,0,0],[-2.12,2.58,.49,.48],[-1.78,2.61,.54,.52],[-.47,2.63,.53,.43],[.57,2.69,.39,.31],[1.42,2.78,0,0]],blue,s*2.85);
   add(s*2.85,-2.15,2.58,.95,.95,.075,iron,wheelDisk).rotation.x=Math.PI/2;
   add(s*2.85,-1.89,2.61,1.045,1.045,.11,paint,wheelDisk).rotation.x=Math.PI/2;
   const spin=new T.Group();plane.add(spin);spinners.push(spin);spin.position.set(s*2.85,2.58,-2.36);
   add(s*2.85,-2.45,2.58,.41,.62,.41,navy,ball);
   for(let k=0;k<4;k++){
    const a=k*Math.PI/2+.67;
    for(const [r,h,c] of [[.67,1.15,0x262934],[1.26,.092,ivory]])
     prop(-r*Math.sin(a),0,r*Math.cos(a),.155,.062,h,c,box,spin).rotation.set(0,.2,a,'ZYX')
   }
   batchParts(spin);
   // Fixed main gear: a tapered stub fairing grows out of the belly, a strut runs
   // from it up to the wing, and the wheel sits outboard on a short axle.
   hull([[s*.62,1.06,.98,.34,.5],[s*.92,.98,.8,.27,.54],[s*1.2,.8,.56,.19,.58],[s*1.38,.64,.36,.14,.6],[s*1.44,.58,0,0,.6]],ivory,0,true);
   const gear=sculpt(4);
   gear.bar([s*1.02,.95,.45],[s*2.72,2.72,.02],.15,ivory);gear.bar([s*1.02,.95,.62],[s*2.72,2.72,.19],.13,0xe6dcc4);
   gear.bar([s*1.34,.66,.6],[s*1.44,.36,.6],.12,0x4b5254);gear.bar([s*1.36,.36,.6],[s*1.66,.36,.6],.09,0x4b5254);
   gear.bar([s*1.3,.62,.78],[s*1.42,.38,.64],.05,0x7c8486);
   gear.mesh(plane)
  }
  for(const [x,z,r] of [[0,-3.75,.269],[-1.6,.6,.37],[1.6,.6,.37]]){
   if(!x){add(0,z+.05,.8,.1,.1,.6,iron,pole).rotation.x=.14;for(const q of [-1,1])add(.15*q,z,.42,.035,.09,.36,0x4b5254);add(0,z,.59,.33,.11,.05,0x4b5254)}
   add(x,z,r,r*2,r*2,x?.27:.214,0x26282a,wheelDisk).rotation.z=Math.PI/2;
   add(x,z,r,r,r,x?.29:.23,chalk,wheelDisk).rotation.z=Math.PI/2
  }
  const fin=new T.Shape();
  fin.moveTo(3.12,2.32);fin.lineTo(4.45,4.55);fin.lineTo(5.27,4.63);fin.lineTo(5.08,2.23);
  add(.084,0,0,1,1,1,blue,new T.ExtrudeGeometry(fin,{depth:.168,bevelEnabled:false})).rotation.y=-Math.PI/2;
  for(const s of [-1,1]){
   add(s*.087,4.56,3.37,.69,.69,.03,ivory,wheelDisk).rotation.z=Math.PI/2;
   add(s*.11,4.56,3.37,.39,.39,.03,paint,wheelDisk).rotation.z=Math.PI/2
  }
  batchParts(plane);return plane
 }
 function build(){
  // The strip runs on past the playable edge for the takeoff camera.
  slab([[17,3],[39,3],[39,31],[22,31],[17,26]]);slab([[27.4,-31],[44.2,-31],[44.2,-12.8],[27.4,-12.8]],'#958b77');slab([[21.6,-19.7],[27.4,-19.7],[27.4,-15.3],[21.6,-15.3]],'#958b77');slab([[-38,9],[-25,9],[-25,13.6],[-38,13.6]],'#a1957b',2.6);slab([[-31.6,-31.6],[-20.4,-31.6],[-20.4,-26],[-31.6,-26]],'#9c9482',2.8);
  onGround(()=>{
   dc.fillStyle='#eedfc5';for(const s of [-1,1])for(let i=1;i<=5;i++)dc.fillRect(i*s-.32+.02,30,.62,4);
   dc.save();dc.translate(0,27.4);dc.font='bold 3px Arial';dc.textAlign='center';dc.fillText('36',0,0);dc.restore();
   for(const s of [-1,1])for(const z of [14,-14])dc.fillRect(s*3.6-.5,z,1,4.6);
   // Rubber laid down by years of landings.
   for(let i=0;i<150;i++){dc.fillStyle='#1b191816';dc.fillRect((i%2?1:-1)*(1.5+.5*Math.sin(i*7))-.2,6+22*(.5+.5*Math.sin(i*3.7)),.34,3+3*Math.sin(i))}
   dc.strokeStyle='#e8b53f';dc.lineWidth=.14;for(const [x,z] of [[27,12],[27,23]]){dc.beginPath();dc.arc(x,z,2.4,0,7);dc.moveTo(x-6,z);dc.lineTo(x+2.4,z);dc.stroke()}
  });
  for(const s of [-1,1])for(let z=-74;z<=34;z+=4)lamps.push(prop(s*6.6,z,z<-48?.22:.1,.23,.23,.2,navy,pole));
  for(const [x,z,k] of [[-11,14,0],[-10.6,-1,0],[-12,-16,0],[-11,-27,1],[11,17,0],[12,5,0],[10.6,-9,0],[11.4,-22,0],[24,-2,1],[-22,2,0],[-31,-19.6,0],[22,-26,0],[-19,29,0]])fieldProp('sand',x,z,k);
  hangar(34.4,10,10,9,3,'HANGAR 2',undefined,({line,spot,park})=>{
   park({span:7.8,low:true,color:0xe2b23c,trim:0x2a4149},0,.35);
   line(2,[['bench',2.2],['chest']]);line(1,[['barrels',3,0x7d3f35],['tires',4]]);line(3,[['shelf',1.8,1.8],['lockers',2]])});
  hangar(34.4,22.4,10,9,3,'HANGAR 3',0xa39b80,({t,line,park,solid})=>{
   park({span:8.6,color:0xe9dfc8,trim:0xb53125,bare:true},0,.2);
   // Its cowling waits on trestles by the wall.
   for(const e of [-.45,.45]){t.box(-3.9,.5,1.1+e,.7,.06,.08,0x7a5638);for(const q of [-1,1])t.bar([-3.9+q*.3,.02,1.1+e],[-3.9+q*.18,.5,1.1+e],.05,0x7a5638)}
   t.rod(-3.9,.8,1.1,.01,.01,0xe9dfc8);for(let i=0;i<7;i++){const a=i*Math.PI/6;t.box(-3.9+.4*Math.cos(a),.55+.36*Math.sin(a),1.1,.24,.03,.95,i===3?0xb53125:0xe9dfc8)}
   solid(-3.9,1.1,.9,1.2,1);
   line(2,[['bench',2.4],['chest'],['deskset',1.2]]);line(1,[['shelf',1.8,1.8],['barrels',2,0x3f6f73]]);line(3,[['crates',4]])});
  cabin(25,34.4,7,4.2,0xaa815a,'DISPATCH',0x5b6357);
  // Holding compound to the southwest. The tower stands far off to the northwest.
  jail=holdingHouse(-32.7,5.2,'HOLDING');
  chainlink([[-24.5,8],[-24.5,.5],[-41,.5],[-41,17],[-34,17]]);chainlink([[-29,17],[-24.5,17],[-24.5,13]]);
  cabin(-40,-20,7,4.2,0x9aa08a,'RADIO',0x5b6357);
  // Fuel farm inside its own fence.
  chainlink([[27,-20],[27,-31.4],[44.6,-31.4],[44.6,-12.4],[37,-12.4]]);chainlink([[31,-12.4],[27,-12.4],[27,-15]]);
  windsock(12.4,30);windsock(-10.4,-37);
  for(const [x,z] of [[-17,-34],[-36,-35],[-44,-10],[-43,27],[-34,31],[-26,36],[-15,38],[-38,41],[14,-38],[24,-38],[33,-42],[42,-38],[46,-4],[43,33],[14,40],[-45,3],[-19,-45],[-35.4,-43.4],[24,-7],[-10,42]])fieldProp('tree',x,z);
  for(const [x,z] of [[-14,33],[-21,-14],[-37,-12],[-12,-41],[17,-34],[39,-7],[20,43],[-46,14],[30,-35]])fieldProp('rock',x,z);
  outcrop(-29,-43,6,4,2.8,0xa9693f);outcrop(40,-44,8,4,2.8,0xa9693f);outcrop(-44,38,5,5,2.6,0xa9693f);outcrop(40,43.4,5,4,2.4,0xa9693f);
  for(const [k,x,z,q] of [['suv',-21,15.4,1],['pickup',25.4,-11,0],['van',25,16.8,1],['sedan',41.6,32.8,0],['pickup',-35,-29,1],['wreck',-13.4,-34,1]])fieldProp(k,x,z,q);
  for(const [x,z] of [[28,4.4],[28,6.1],[37,-1],[-39,14.6],[-22,-27]])fieldProp('crate',x,z);
  for(const [x,z] of [[23.4,28.6],[24.3,28.9],[-38.6,11.8],[31,28.4],[41,-14]])fieldProp('drum',x,z);
  fieldProp('fuel',14,-10);fieldProp('fuel',-15,-6);fieldProp('fuel',29.6,-26);
  {
   // Tail dollies, chocks and an engine stand left on the ramp.
   const s=sculpt(33),g=site(0,0);
   for(const [x,z,c] of [[23.6,8,0xd6a63d],[23.2,20.6,0x5f7f86]]){s.box(x,.55,z,1.9,.12,1,c);for(const a of [-.7,.7])for(const b of [-.4,.4])s.rod(x+a,.22,z+b,.42,.14,0x24282a,Math.PI/2);s.bar([x-.95,.5,z],[x-2,.28,z],.07,0x4b5559);for(let i=0;i<4;i++)s.box(x-.5+i*.42,.8,z+.1*Math.sin(i*4),.36,.4,.6,[0x7a4a37,0x384d5a,0x8c6238,0x5a6448][i])}
   s.box(29,.5,18.2,1.5,.12,1.1,0x5a6468);s.bar([28.4,.5,18.2],[28.6,1.2,18.2],.1,0x5a6468);s.bar([29.6,.5,18.2],[29.4,1.2,18.2],.1,0x5a6468);s.bar([28.3,1.3,18.2],[29.7,1.3,18.2],.8,0x858a86);for(let i=0;i<8;i++){const a=i*.785;s.bar([28.7,1.3,18.2],[28.7,1.3+.62*Math.cos(a),18.2+.62*Math.sin(a)],.16,0x3b4042)}
   for(let i=0;i<6;i++)s.box(17.6+i*1.2,.35,30.2-.0*i,1,.7,.36,i%2?0xc9c1ac:0xd8622d);
   s.mesh(g);blocks.push({x:23.6,z:8,w:2,d:1.1,h:1},{x:23.2,z:20.6,w:2,d:1.1,h:1},{x:29,z:18.2,w:1.6,d:1.4,h:1.5},{x:20.6,z:30.2,w:7,d:.4,h:.75})
  }
  const control=controlTower(-26,-34,undefined,false);beacon=control.beacon;gantry=control;
  {
   const s=sculpt(61),g=site(0,0);
   storageTank(s,33,-25,2,3.4,0xe3d6bb,{band:paint,stair:2.6});storageTank(s,39.6,-24.6,2.3,4.2,0xe3d6bb,{band:paint,stair:3.4});storageTank(s,36,-29,1.4,2.4,0xd1c6ad,{band:navy,stair:2});climbTanks.push([{x:33,z:-25,r:2,h:3.4},2.6],[{x:39.6,z:-24.6,r:2.3,h:4.2},3.4],[{x:36,z:-29,r:1.4,h:2.4},2]);
   pipeRun(s,[[33,.4,-22.9],[33,.4,-20.9]],.12,0xd6a63d);pipeRun(s,[[39.6,.4,-22.2],[39.6,.4,-21.2],[33.5,.4,-21.2]],.12,0xd6a63d);
   for(const [x,z,w,d] of [[36.4,-22.2,11,.3],[42.1,-26.4,.3,8.6],[30.8,-26.4,.3,8.6]])s.box(x,.25,z,w,.5,d,0xa39b88);
   s.mesh(g);blocks.push({x:33,z:-25,w:3.7,d:3.7,h:3.4},{x:39.6,z:-24.6,w:4.2,d:4.2,h:4.2},{x:36,z:-29,w:2.5,d:2.5,h:2.4},{x:37.6,z:-22.2,w:8.4,d:.4,h:.5});
   for(const [x,z,r,y] of [[33,-25,2,1.9],[39.6,-24.6,2.3,2.2]]){const at=site(x,z);signBoard(at,'AVGAS',0,0,y,2.2).geometry=new T.CylinderGeometry(r+.04,r+.04,.55,18,1,true,-.55,1.1)}
  }
  transport();cache=fieldCache(29.6,28.4,'Mechanic’s locker');
  pilot=courierPilot(-36.3,5);pilot.root.rotation.y=Math.PI/2;
  prison=Object.assign(holdSite(-32.5,5.2,2.15,'Free the pilot',false,'free the pilot'),{dock:V(-33.98,6.12),yaw:-Math.PI/2-.12,seconds:2.6,grip:jail.grip,pose:openCell,marker(){return [this.x,this.z,this.label]}});fuel=holdSite(33,-17.4,2.33,'Turn fuel valve',false,'turn the fuel valve');
  const pipe=site(33,-19.75,1.05,.62,1.24);
  prop(0,-.72,.38,.22,.22,1.9,iron,pole,pipe).rotation.x=Math.PI/2;
  prop(0,0,.67,.27,.27,1.34,iron,pole,pipe);
  for(const y of [.37,.82,1.3])prop(0,0,y,.42,.42,.09,0xdba539,wheelDisk,pipe);
  valve=new T.Group();pipe.add(valve);valve.position.set(0,1.1,.41);
  valve.add(new T.Mesh(new T.TorusGeometry(.32,.048,7,24),new T.MeshStandardMaterial({color:0xdf3416})));
  for(let i=0;i<3;i++)prop(0,0,0,.64,.06,.046,paint,box,valve).rotation.z=i*Math.PI/3;
  prop(0,-.17,0,.17,.17,.49,iron,pole,valve).rotation.x=Math.PI/2;
  fuel.grip=prop(.3,.1,0,.084,.084,.23,0xffca46,pole,valve);fuel.grip.rotation.x=Math.PI/2;
  fuel.dock=V(33,-18.79);fuel.yaw=Math.PI-.45;
  tower=Object.assign(holdSite(-26,-29.65,1.98,'Seize relay',false,'seize the tower relay'),{dock:V(-26,-31.02),yaw:Math.PI,work:climbTower,pose:u=>{u.model.position.y=0}});launch=holdSite(-3.7,12,2.15,'Launch',false,'guard the launch');launch.hold=true;
  launch.circle.visible=false
 }
 function deploy(){
  fieldSquad(23,38,['commander','gunner','medic','engineer','scout','rifle','rifle','bazooka']);
  for(const x of [-31,-33])patrolUnit(fieldUnit('rifle',x,21,true),[[x,21],[x+9,20]]);
  if(onHard())dugIn(15.4,9.6,-Math.PI/2);
  sentries([[-12.6,6],[14.6,2.6],[-9.4,-12],[9,-11],[-34,13.6],[-27.4,14.8],[-29.6,4.6],[35.6,-16.4],[-20,-5,'rifle',[[-19,4],[-19,-14]]],
   [0,-12,'rifle',[[6,-5],[-7,-5]]],[22,-4,'rifle',[[15,-1],[8,3],[24,-6]]],[29.4,-10.4],
   [-7,-20],[7.6,-20],[-29.4,-27.6],[-20.6,-30.4,'gunner']]);
  speak(ridge.hero,'The pilot has the radar logs. Get him airborne before they close the runway.',5)
 }
 // He lowers himself into the left seat and stays there, head under the glass.
 let settle=0;
 function takeSeat(dt){
  settle=Math.min(1,settle+dt*2);const k=smooth(settle);
  pilot.root.scale.setScalar(.88-.09*k);pilot.root.position.set(-.41,1.02-.01*k,-2.96+.1*k);pilot.pose(clock,false,'seat')
 }
 // One soldier goes in through the tower door, takes over the relay upstairs and
 // comes back out. Orders given meanwhile wait until they are outside again.
 const visit={open:.45,enter:1.5,shut:2.1,leave:5,out:6.3};
 function climbTower(u,dt){
  const t=tower.visit;
  if(t===undefined)return workAtStation(u,dt);
  const inside=t>=visit.enter&&t<visit.leave,depth=t<visit.enter?smooth((t-visit.open)/(visit.enter-visit.open)):1-smooth((t-visit.leave)/(visit.out-visit.leave));
  const moving=!inside&&t>visit.open;
  u.p.set(tower.dock.x,0,tower.dock.z-1.95*depth);u.moving=moving;u.cd-=dt;
  if(t<visit.leave)face(u,Math.PI,dt);else u.root.rotation.y=0;
  u.stride=1.6;u.step=(u.step+dt*1.35)%1;pose(u,null,moving,dt);
  u.root.visible=depth<.8;
  u.circle.position.copy(u.p);u.circle.position.y+=.048;u.circle.visible=!!u.selected&&u.root.visible
 }
 function seizeRelay(dt){
  const j=tower;
  gantry.door.rotation.y=-1.85*(j.visit===undefined?0:smooth(j.visit/visit.open)-smooth((j.visit-visit.enter)/.5)+smooth((j.visit-visit.leave+.4)/.45)-smooth((j.visit-visit.out)/.5));
  if(j.done){if(j.visit<visit.out+.6)j.visit+=dt;return false}
  if(j.visit===undefined){
   const u=j.worker;j.update=()=>!!j.ready;
   if(!operatePanel(j,dt))return false;
   j.guest=u;u.stationJob=j;j.visit=0;report('gate',V(-26,-31.6),'',.5);return false
  }
  const u=j.guest,before=j.visit;
  if(!alive(u)){u.stationJob=null;j.visit=undefined;j.elapsed=0;return false}
  j.visit+=dt;j.elapsed=Math.min(.99,j.visit/visit.out);
  const passed=t=>before<t&&j.visit>=t;
  if(passed(visit.shut-.2)||passed(visit.leave-.4))report('gate',V(-26,-31.6),'',.5);
  if(passed(3))report('signal',V(-26,-34),'',.8);
  if(j.visit>3)beacon.material=relayLamp[+(j.visit>4.4||j.visit*7%1<.5)];
  if(j.visit<visit.out)return false;
  u.root.visible=true;u.stationJob=null;j.done=true;j.circle.visible=false;sound(740,.08,.36);return true
 }
 const clearing=[],relayLamp=[beaconRed(),new T.MeshBasicMaterial({color:0x73ff76})];
 function tick(dt){
  if(departure){
   const t=clock-departure;
   const clear=clearStripStep(clearing,dt);
   if(!roll&&t>=.89&&clear)roll=clock;
   const run=roll?clock-roll:0,lift=Math.max(0,run-2.84);
   for(const p of spinners)p.rotation.z+=Math.min(39,t*24)*dt;
   plane.position.z=8-1.89*run*run;plane.position.y=lift*lift*1.65;
   plane.rotation.x=.24*smooth(lift);plane.rotation.z=-.16*smooth(lift-.43);
   focus.z=Math.max(-20,plane.position.z-2);focus.y=Math.min(6,plane.position.y+1.67);
   if(run>4){
    const bounds=new T.Sphere(plane.position.clone().add(V(0,0,2)),8.2);
    const view=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    offscreen=view.intersectsSphere(bounds)?0:offscreen+dt;
    if(offscreen>.17)fieldWin('Courier airborne')
   }
   return
  }
  cache();
  if(!departure&&seizeRelay(dt)){
   beacon.material=relayLamp[1];
   say('Relay seized. A Texan Demolitions Expert is on the way.');
   friend=fieldUnit('bazooka',-14,45);friend.path=route(friend.p,V(-4,23),.4);
   speak(friend,'Heard you on the tower radio. I brought rockets.',5);refresh()
  }
  if(operatePanel(prison,dt)){
   freed=clock;
   flightPath=[V(-35.3,5.2),V(-33.6,5.2),...route(V(-33.4,5.2),V(-1.9,5.79),.45),V(-1.32,5.79),V(-1.32,5.79,.98),V(-.53,5.79,1.02),V(-.41,5.04,1.02)];
   say('Cell open! The pilot is heading for the aircraft.')
  }
  // Slide the bolt, then pull. The gate swings the rest of the way by itself.
  const drawn=smooth((prison.elapsed-.2)/.18),heave=smooth((prison.elapsed-.42)/.44);
  if(drawn>0&&!jail.drawn){jail.drawn=true;report('lock',V(-34.4,5.7),'',.8)}
  if(heave>0&&!jail.swung){jail.swung=true;report('gate',V(-34.4,5.7))}
  jail.bolt.position.z=1.3-.17*drawn;
  jail.gate.rotation.y=.8*heave+(freed?.85*smooth(clamp((clock-freed)*1.5,0,1)):0);
  const p=pilot.root.position;
  const boarding=flightPath&&!aboard&&flightPath.length<=4,climbing=boarding&&flightPath.length===3;
  // Door, then ladder on the way in. Ladder, then door on the way out.
  if(boarding||!rolled)doorTime=clamp(doorTime+(boarding?1:-1)*dt*1.55,0,1);
  const drop=rolled;rolled=clamp(rolled+(boarding&&doorTime===1?1.5:-1.2)*dt,0,1);
  if(!drop&&rolled)report('flick',V(-1.1,5.8));
  ladder.userData.roll(boarding?rolled**1.6:smooth(rolled),climbing?.03*Math.sin(clock*7):(1-rolled)*.18*Math.sin(clock*9)*(boarding?1:.4));
  door.rotation.y=-1.62*smooth(doorTime);
  if(!aboard){
   const waiting=!flightPath||clock-freed<.6;
   pilot.pose(clock,!waiting&&!(boarding&&rolled<1),waiting?'seat':climbing?'climb':boarding&&flightPath.length<3?'aisle':boarding&&rolled<1&&flightPath.length===4?'safe':null);
   if(!waiting&&(!boarding||rolled===1)){
    const target=flightPath[0],d=p.distanceTo(target),step=dt*(climbing?.8:boarding?1.45:3);
    pilot.root.rotation.y=climbing?Math.PI/2:Math.atan2(target.x-p.x,target.z-p.z);
    p.lerp(target,Math.min(1,step/(d||1)));
    if(d<=step)flightPath.shift();
    if(!flightPath.length){
     aboard=true;plane.attach(pilot.root);pilot.root.rotation.set(0,Math.PI,0);
     settle=0;takeSeat(0)
    }
   }
  }else takeSeat(dt)
  const fueled=operatePanel(fuel,dt);
  valve.rotation.z=-Math.PI*2*smooth(fuel.elapsed);
  if(fueled){
   raidFrom(7,-45,[[4,8,'tank']]);say('Fuel alarm! SSF tank inbound from the north.');
   const lit=new T.MeshBasicMaterial({color:0xffe165});
   for(const lamp of lamps)lamp.material=lit
  }
  if(!prison.done||!fuel.done)return;
  if(!attack){
   attack=true;launch.circle.visible=true;
   raidFrom(-6,-45,[[-5,11],[-4,12],[-3,11]]);
   raidFrom(40,37,[[-3,11],[0,10]]);
   speak(ridge.hero,'SSF coming from the north and east! Cover the pilot!',4)
  }
  if(aboard&&!doorTime&&launch.update(dt,10)){
   clearStrip(clearing,7.8,-46,38);departure=clock;this.cinematic=true;rangeView(V(0,8,1.67),19,-1.04,22);
   sound(118,.2,.61)
  }
 }
 return {work:(u,dt)=>(u.stationJob.work||workAtStation)(u,dt),workPose:(u,r)=>(u.stationJob.pose||panelPose)(u,r),transport,title:'Last Flight Out',ground:0xaf985d,region:'desert',routes,tree:['mesquite'],stone:0xa9693f,paved:(x,z)=>x>17&&x<44&&z>-30&&z<31&&(z>3||x>24&&z<-15)||x<-25&&x>-38&&z>9&&z<13.6,
  brief:'Our coastal radars are reporting empty skies. A courier pilot recorded SSF flights over the Gulf, but their troops detained him before he could deliver the logs. He is locked in the cell inside Holding. Free him, open the fuel valve and defend the plane for 10 seconds. The fuel alarm brings an SSF tank. Take the control tower first and you can radio for a Demolitions Expert to help stop it.',
  build,deploy,tick,syncSight:(allies,dt)=>jail?.sync(allies,dt),
  objectives(){
   return {main:[['Free the pilot from the cell in Holding',prison.done],['Infantry • Turn fuel valve · 4 s',fuel.done],prison.done&&['Get the pilot aboard',aboard],
    attack&&['Protect the launch crew · 10 s',launch.done]],
    optional:[['Send a soldier into the tower to seize the relay · Calls in a Demolitions Expert',tower.done]]}
  },
  goal(){
   if(departure)return roll?'Courier cleared for takeoff.':'Hold for runway clearance.';
   if(attack)return aboard?'Hold the launch ring for 10 s. Keep the SSF clear.':'Return to the launch ring. Pilot en route.';
   return [!prison.done&&'Go inside Holding and open the cell',!fuel.done&&'Turn the fuel valve (4 s)',!tower.done&&'Optional · send a soldier into the tower to seize the relay'].filter(Boolean).join(' • ')
  },
  markers(){return [prison,fuel,tower,launch].filter(c=>c.circle.visible).map(c=>c.marker())}
 }
}
