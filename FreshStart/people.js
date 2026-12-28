'use strict';
// Civilians share the soldiers' sculpted body. The helmet, pack and pouches
// come off, the build is slimmed down and each trade gets its own painted
// clothes. Joints are plain groups, so scripted poses can turn them directly.
const personJoints={hip:.9525,thigh:[.1105,.341],shin:.426,ankle:.1916,torso:1.045,shoulder:[.262,1.402],upper:.2525,fore:.224,head:1.5};
const personBuilds={
 lean:{chest:.83,waist:.86,seat:.86,depth:.93,belly:0,arm:.77,leg:.88,calf:.8},
 tidy:{chest:.86,waist:.83,seat:.84,depth:.92,belly:0,arm:.75,leg:.83,calf:.76,straight:true},
 stout:{chest:.88,waist:1.02,seat:.96,depth:1.02,belly:.05,arm:.84,leg:.94,calf:.84},
 portly:{chest:.88,waist:1.02,seat:.96,depth:1.02,belly:.05,arm:.82,leg:.94,calf:.8,straight:true}
};
const personShapes=new Map(),personPaint=new Map(),undressed=[];
let personFolds;
function person(x,z,look){
 const J=personJoints,root=new T.Group(),figure=new T.Group(),bones=[],arms=[],legs=[];
 root.name='Ranch hand';root.position.set(x,0,z);root.add(figure);scene.add(root);
 figure.scale.setScalar(look.scale||.96);
 const joint=(parent,x,y,z=0)=>{const b=new T.Bone();b.position.set(x,y,z);parent.add(b);bones.push(b);return b};
 const body=joint(figure,0,0),torso=joint(body,0,J.torso),head=joint(torso,0,J.head-J.torso,.004);
 const build=personBuilds[look.build||'lean'],across=J.shoulder[0]*build.chest-.004;
 for(const s of [-1,1]){
  const arm=joint(torso,s*across,J.shoulder[1]-J.torso),elbow=joint(arm,0,-J.upper),hand=joint(elbow,0,-J.fore);
  arms.push({arm,elbow,hand});
  const thigh=joint(body,s*J.thigh[0]*.93,J.hip),knee=joint(thigh,0,-J.thigh[1]),ankle=joint(knee,0,-J.shin);
  legs.push({thigh,knee,ankle})
 }
 const p={root,figure,body,torso,head,arms,legs,joints:bones,look,pose:(t,moving,mood)=>personPose(p,t,moving,mood)};
 headgear(p);p.pose(0,false);
 if(soldierAsset)dressPerson(p);else undressed.push(p);
 return p
}
// Maps and their casts are built before the infantry model has loaded.
function dressPeople(){while(undressed.length)dressPerson(undressed.pop())}
function dressPerson(p){
 const {look,root,figure,joints:bones}=p,kind=look.build||'lean',J=personJoints;
 if(!personShapes.has(kind))personShapes.set(kind,personShape(personBuilds[kind]));
 const mat=new T.MeshStandardMaterial({map:personCloth(look),roughness:.84,side:T.DoubleSide,skinning:true});
 const mesh=new T.SkinnedMesh(personShapes.get(kind),mat);
 mesh.name='Civilian';mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;figure.add(mesh);
 // The shape was sculpted with straight limbs. Bind it to that stance.
 const parent=root.parent,at=root.position.clone(),turn=root.quaternion.clone(),size=root.scale.clone();
 const held=bones.map(b=>[b.position.clone(),b.quaternion.clone()]);
 parent?.remove(root);root.position.set(0,0,0);root.quaternion.identity();root.scale.setScalar(1);
 p.body.position.y=0;for(const b of bones)b.quaternion.identity();
 root.updateMatrixWorld(true);
 mesh.bind(new T.Skeleton(bones),mesh.matrixWorld);
 root.position.copy(at);root.quaternion.copy(turn);root.scale.copy(size);
 bones.forEach((b,i)=>{b.position.copy(held[i][0]);b.quaternion.copy(held[i][1])});
 parent?.add(root);root.updateMatrixWorld(true);
 fogObject(mesh)
}
// Build one body from the infantry mesh. Triangles are kept by atlas island.
function personShape(build){
 const J=personJoints,meshes=[];
 soldierAsset.scene.updateMatrixWorld(true);
 soldierAsset.scene.traverse(m=>{if(m.isSkinnedMesh)meshes.push(m)});
 const S=1.8/977,at=(x,h,z=0)=>new T.Vector3(x*S,(990-h)*S,z*S);
 const across=J.shoulder[0]*build.chest-.004,stance=J.thigh[0]*.93;
 // Each infantry bone keeps its shape around one joint of the new stance.
 const index={pelvis:0,spine:1,chest:1,neck:2,head:2},moves={};
 for(const [i,s,side] of [[0,-1,'R'],[1,1,'L']]){
  const base=3+i*6,down=new T.Vector3(0,-1,0);
  const add=(name,id,a,b,to,k)=>{
   index[name+'.'+side]=base+id;
   a.x*=s;b.x*=s;
   moves[name+'.'+side]={from:a,to,k,q:new T.Quaternion().setFromUnitVectors(b.clone().sub(a).normalize(),down)}
  };
  const y=J.shoulder[1];
  add('upper_arm',0,at(149,220),at(209,343),new T.Vector3(s*across,y,0),build.arm);
  add('forearm',1,at(209,343),at(267,450,5),new T.Vector3(s*across,y-J.upper,0),build.arm+.03);
  add('hand',2,at(267,450,5),at(277,519,8),new T.Vector3(s*across,y-J.upper-J.fore,0),.93);
  add('thigh',3,at(60,473),at(93,655,9),new T.Vector3(s*stance,J.hip,0),build.leg);
  add('shin',4,at(93,655,9),at(99,886),new T.Vector3(s*stance,J.hip-J.thigh[1],0),build.calf);
  add('foot',5,at(99,886),at(99,986),new T.Vector3(s*stance,J.ankle,0),.93)
 }
 const pos=[],normal=[],uv=[],skins=[],weights=[],faces=[];
 const p=new T.Vector3(),n=new T.Vector3(),v=new T.Vector3(),r=new T.Vector3();
 for(const m of meshes){
  const g=m.geometry,a=g.attributes,names=m.skeleton.bones.map(b=>b.name.replace(/([LR])$/,(x,s,i,full)=>full[i-1]==='.'?s:'.'+s));
  const map=new Map(),ids=g.index.array;
  const part=i=>{
   const u=a.uv.getX(i)*1024,w=a.uv.getY(i)*1024;
   if(names[a.skinIndex.getX(i)].startsWith('strap'))return null;
   if(u>823&&w>240&&w<325)return 'swatch';
   if(u>558)return w<119?'face':w<236?null:w<326?'neck':w<680&&u>655?'leg':null;
   return w<326?'torso':w<680?'arm':w<894&&u<365?'boot':null
  };
  for(let i=0;i<ids.length;i+=3){
   const kind=part(ids[i]);
   if(!kind||kind!==part(ids[i+1])||kind!==part(ids[i+2]))continue;
   for(let j=0;j<3;j++){
    const k=ids[i+j];
    if(!map.has(k)){
     map.set(k,pos.length/3);
     p.fromBufferAttribute(a.position,k);n.fromBufferAttribute(a.normal,k);
     if(kind==='face'){
      const jaw=clamp((1.658-p.y)/.08,0,1);
      p.x*=1+jaw*(build===personBuilds.tidy?-.13:build.belly?.035:-.06);
      p.y-=jaw*(build.straight?.004:0)
     }
     if(kind==='torso'||kind==='neck'){
      const f=(a,b)=>smooth((p.y-a)/(b-a)),lower=f(.93,1.07),upper=f(1.1,1.34);
      const seat=build.seat*.94,wide=seat+(build.waist-seat)*lower+(build.chest-build.waist)*upper;
      if(kind==='torso')p.x*=wide;else p.x*=.86;
      // The jacket hem narrows into a trouser waistband.
      p.z*=kind==='neck'?.92:build.depth*(1-.07*(1-lower));
      if(p.z>0)p.z+=build.belly*Math.sin(Math.PI*clamp((p.y-.94)/.36,0,1))*(1-Math.abs(p.x)*2.6)
     }
     let q=[];
     for(let c=0;c<4;c++){
      const w=[a.skinWeight.getX(k),a.skinWeight.getY(k),a.skinWeight.getZ(k),a.skinWeight.getW(k)][c];
      if(w<.004)continue;
      const name=names[[a.skinIndex.getX(k),a.skinIndex.getY(k),a.skinIndex.getZ(k),a.skinIndex.getW(k)][c]];
      // The lower back bends between the hips and chest, the neck between chest and head.
      if(name==='spine')q.push([name,0,w*.5],[name,1,w*.5]);
      else if(name==='neck')q.push([name,1,w*.5],[name,2,w*.5]);
      else q.push([name,index[name]??0,w])
     }
     v.set(0,0,0);r.set(0,0,0);let sum=0;
     for(const [name,,w] of q){
      const move=moves[name],t=p.clone(),h=n.clone();
      if(move){
       t.sub(move.from).applyQuaternion(move.q);let k=move.k;
       // Civilian sleeves sit lower on the shoulder than padded uniforms.
       if(name.startsWith('upper'))k*=.8+.2*smooth((-t.y-.01)/.13);
       // Straight trouser legs fall over the ankle instead of blousing.
       if(build.straight&&kind==='boot')k*=1+.42*smooth((t.y+(name.startsWith('shin')?J.shin:0)+.02)/.05);
       t.x*=k;t.z*=k;t.add(move.to);h.applyQuaternion(move.q)
      }
      v.addScaledVector(t,w);r.addScaledVector(h,w);sum+=w
     }
     v.multiplyScalar(1/sum);r.normalize();
     if(kind==='arm'){const side=Math.sign(v.x);v.x-=side*across;v.y-=J.shoulder[1];shoulderSlope(v,side);v.x+=side*across;v.y+=J.shoulder[1]}
     const joints=new Map();
     for(const [,id,w] of q)joints.set(id,(joints.get(id)||0)+w/sum);
     const top=[...joints].sort((a,b)=>b[1]-a[1]).slice(0,4),total=top.reduce((a,b)=>a+b[1],0);
     while(top.length<4)top.push([0,0]);
     pos.push(v.x,v.y,v.z);normal.push(r.x,r.y,r.z);uv.push(a.uv.getX(k),a.uv.getY(k));
     skins.push(...top.map(t=>t[0]));weights.push(...top.map(t=>t[1]/total))
    }
    faces.push(map.get(k))
   }
  }
 }
 for(const s of [-1,1])easyHand({pos,normal,uv,skins,weights,faces},index['hand.'+(s<0?'R':'L')],s,new T.Vector3(s*across,J.shoulder[1]-J.upper-J.fore,0));
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(skins,4));
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 g.setIndex(faces);return g
}
// The infantry hands are molded round a rifle, trigger finger and all. Civilians
// get an open hand that hangs easily: palm to the thigh, fingers a little curled.
function easyHand(shape,id,side,wrist){
 const {pos,normal,uv,skins,weights,faces}=shape;
 const held=k=>{let w=0;for(let c=0;c<4;c++)if(skins[k*4+c]===id)w+=weights[k*4+c];return w>.6&&pos[k*3+1]<wrist.y-.014};
 let skin=null,low=0;
 const kept=[];
 for(let i=0;i<faces.length;i+=3){
  const tri=faces.slice(i,i+3);
  if(!tri.every(held)){kept.push(...tri);continue}
  // Sample the paint from the middle of the back of the old hand.
  for(const k of tri){const d=-Math.abs(pos[k*3+1]-wrist.y+.05)+Math.abs(pos[k*3]-wrist.x)*.3;if(!skin||d>low){low=d;skin=[uv[k*2],uv[k*2+1]]}}
 }
 if(!skin)return;
 faces.length=0;for(const k of kept)faces.push(k);
 const face=(...points)=>{
  const n=points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0])).normalize();
  for(let i=1;i<points.length-1;i++)for(const p of [points[0],points[i],points[i+1]]){
   faces.push(pos.length/3);pos.push(p.x,p.y,p.z);normal.push(n.x,n.y,n.z);uv.push(...skin);skins.push(id,0,0,0);weights.push(1,0,0,0)
  }
 };
 // Each part is a six-sided tube through [toward the palm, down, forward, width, thickness].
 const tube=rows=>{
  const rings=rows.map(([x,y,z,w,t],i)=>{
   const a=rows[Math.max(0,i-1)],b=rows[Math.min(rows.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;
   return [[1,0],[.55,1],[-.55,1],[-1,0],[-.55,-1],[.55,-1]].map(([q,r])=>
    new T.Vector3(wrist.x-side*(x+r*t*dy/l),wrist.y-(y-r*t*dx/l),wrist.z+z+q*w))
  });
  const put=(...p)=>face(...(side>0?p:p.reverse()));
  for(let i=1;i<rings.length;i++)for(let j=0;j<6;j++){const k=(j+1)%6;put(rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j])}
  put(...rings[0].slice().reverse());put(...rings.at(-1))
 };
 tube([[0,-.014,0,.033,.027],[-.001,.012,.001,.036,.024],[-.002,.03,.002,.037,.02],[-.004,.06,.002,.042,.018],[-.001,.092,0,.041,.014]]);
 // Fore, middle, ring and little finger. The curl grows toward the little finger.
 for(const [z,l,c] of [[.031,.07,.3],[.0105,.078,.38],[-.0105,.072,.47],[-.03,.056,.55]]){
  const rows=[];let x=-.001,y=.084,a=c*.35;
  for(const [k,w,t] of [[0,.0105,.0115],[.44,.0105,.0108],[.32,.0097,.0098],[.24,.007,.0068]]){
   x+=Math.sin(a)*k*l;y+=Math.cos(a)*k*l;rows.push([x,y,z*(1-.12*(y-.084)/l),w,t]);if(k)a+=c*.95
  }
  tube(rows)
 }
 tube([[.004,.018,.024,.013,.014],[.013,.044,.043,.0135,.0135],[.02,.069,.05,.0115,.0115],[.024,.088,.05,.0075,.0075]])
}
// Uniform sleeves end in a padded cap. Draw it in to a rounded deltoid that
// runs on from the slope of the collar.
function shoulderSlope(t,side){
 if(t.y>0)t.y*=.62;
 const h=t.y,limit=h<-.05?.062+.005*smooth((h+.17)/.12):.067*Math.sqrt(Math.max(.02,1-((h+.05)/.118)**2));
 const r=Math.hypot(t.x,t.z/1.28),k=r>limit?(limit+(r-limit)*.16*smooth((-.02-h)/.14))/r:1,w=smooth((h+.2)/.08);
 t.x*=1+(k-1)*w;t.z*=1+(k-1)*w;
 t.x-=side*.026*smooth((h+.09)/.13)
}
// Repaint the uniform atlas. The folds come from the soldiers' own trousers,
// so the cloth has the same brushwork whatever its color.
function personCloth(look){
 let source;
 soldierAsset.scene.traverse(m=>{if(m.isSkinnedMesh&&m.material?.map?.image)source??=m.material.map});
 if(!source||typeof Image==='undefined')return null;
 const key=JSON.stringify(look);
 if(personPaint.has(key))return personPaint.get(key);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const c=canvas.getContext('2d');c.drawImage(source.image,0,0,1024,1024);
 if(!personFolds){
  const w=344,h=150,tile=document.createElement('canvas');tile.width=w;tile.height=h*2;
  const t=tile.getContext('2d');t.drawImage(canvas,664,524,w,h,0,0,w,h);
  t.save();t.translate(0,h*2);t.scale(1,-1);t.drawImage(canvas,664,524,w,h,0,0,w,h);t.restore();
  const data=t.getImageData(0,0,w,h*2),d=data.data;let mean=0;
  for(let i=0;i<d.length;i+=4){d[i+3]=(d[i]*.3+d[i+1]*.59+d[i+2]*.11);mean+=d[i+3]}
  mean/=d.length/4;
  personFolds={};
  // Heavy trouser cloth keeps deep creases. Shirts take a fainter copy.
  for(const [name,depth] of [['deep',.72],['soft',.34]]){
   const copy=document.createElement('canvas'),out=t.createImageData(w,h*2);copy.width=w;copy.height=h*2;
   for(let i=0;i<d.length;i+=4){out.data[i]=out.data[i+1]=out.data[i+2]=Math.min(255,190*(d[i+3]/mean)**depth);out.data[i+3]=255}
   copy.getContext('2d').putImageData(out,0,0);personFolds[name]=copy
  }
 }
 const hex=v=>'#'+new T.Color(v).getHexString();
 const lift=v=>{const k=new T.Color(v);return '#'+k.multiplyScalar(1.34).getHexString()};
 // Fill a region with folded cloth, optionally clipped to a drawn shape.
 const pants=look.pants||0x3f4a5c;
 const cloth=(x,y,w,h,color,shape,zoom=1)=>{
  c.save();c.beginPath();if(shape)shape();else c.rect(x,y,w,h);c.clip();
  const k=new T.Color(color).multiplyScalar(1.34);
  c.fillStyle='rgb('+[k.r,k.g,k.b].map(v=>Math.min(255,Math.round(v*255))).join()+')';c.fillRect(x,y,w,h);
  c.globalCompositeOperation='multiply';
  for(let j=0;j<h;j+=300*zoom)for(let i=0;i<w;i+=344*zoom)c.drawImage(personFolds[color===pants?'deep':'soft'],x+i,y+j,344*zoom,300*zoom);
  c.restore()
 };
 const line=(points,color,width)=>{c.strokeStyle=color;c.lineWidth=width;c.lineJoin=c.lineCap='round';c.beginPath();points.forEach((p,i)=>c[i?'lineTo':'moveTo'](...p));c.stroke()};
 // A strap or hem has a shadow below, a body and a lit upper edge.
 const strap=(points,color,width)=>{
  line(points.map(([x,y])=>[x+2,y+3]),'#0007',width+3);line(points,hex(color),width);
  line(points.map(([x,y])=>[x-width*.32,y-1]),'#fff3',2);line(points.map(([x,y])=>[x+width*.36,y]),'#0004',2)
 };
 const seam=points=>{line(points,'#0006',3);line(points.map(([x,y])=>[x+2.5,y+1]),'#fff2',1.5)};
 const button=(x,y,r,color)=>{c.fillStyle='#0008';c.beginPath();c.arc(x+1,y+2,r+1,0,7);c.fill();c.fillStyle=hex(color);c.beginPath();c.arc(x,y,r,0,7);c.fill();c.fillStyle='#fff6';c.beginPath();c.arc(x-r*.3,y-r*.3,r*.35,0,7);c.fill()};
 const tint=(x,y,w,h,color)=>{c.save();c.globalCompositeOperation='multiply';c.fillStyle=hex(color);c.fillRect(x,y,w,h);c.restore()};
 const skin=look.skin||0xffffff,shirt=look.shirt,hair=look.hair;
 const front=141.5,back=416.5,waist=226;
 // Torso. The front seam is at a quarter of the wrap and the spine at three.
 cloth(0,0,558,waist+4,shirt,null,.8);
 const shade=c.createLinearGradient(0,0,558,0);
 for(const [k,a] of [[0,.24],[.12,0],[.25,.04],[.38,0],[.5,.24],[.63,.03],[.75,.13],[.87,.03],[1,.24]])shade.addColorStop(k,'rgba(20,12,6,'+a+')');
 c.fillStyle=shade;c.fillRect(0,0,558,waist);
 const low=c.createLinearGradient(0,130,0,waist);low.addColorStop(0,'#0000');low.addColorStop(1,'#0005');c.fillStyle=low;c.fillRect(0,130,558,waist-130);
 cloth(0,waist,558,102,pants);
 if(look.kind==='dock'||look.kind==='deck'){
  const vest=look.vest,tape=0xe6ead8;
  // A mesh safety vest over the work shirt, closed with a zip.
  const edge=(m,s)=>{c.moveTo(m-s*17,0);c.lineTo(m-s*70,0);c.quadraticCurveTo(m-s*88,58,m-s*140,92);c.lineTo(m-s*140,waist-6);c.lineTo(m,waist-6);c.lineTo(m,48);c.closePath()};
  for(const m of [front,back])for(const s of [-1,1]){
   cloth(0,0,558,waist,vest,()=>edge(m,s),.55);
   line([[m-s*70,0],[m-s*84,54],[m-s*140,92]],'#0006',5);
   strap([[m-s*48,2],[m-s*48,128]],tape,15)
  }
  strap([[0,134],[558,134]],tape,17);strap([[0,178],[558,178]],tape,17);
  line([[front,48],[front,waist-6]],'#4b4b46',4);line([[front-17,0],[front,48],[front+17,0]],'#0006',4);
  line([[0,waist-6],[558,waist-6]],'#0008',5);
  for(const side of [-1,1]){
   const x=front+side*63;
   c.fillStyle='#453f2444';c.fillRect(x-27,88,54,41);
   seam([[x-27,88],[x-27,128],[x+27,128],[x+27,88]]);
   strap([[x-29,87],[x+29,87]],vest,12);button(x,90,3,0x524633)
  }
  strap([[back-59,85],[back+59,85]],0x414645,33);
  for(let i=-2;i<=2;i++)line([[back+i*19-6,95],[back+i*19+6,75]],hex(tape),8)
 }else if(look.kind==='pilot'){
  const gold=0xf4bd4c;
  c.fillStyle='#f4f1e8';c.beginPath();c.moveTo(front-32,0);c.lineTo(front+32,0);c.lineTo(front,120);c.fill();
  c.fillStyle='#1d2a4c';c.beginPath();c.moveTo(front-7,10);c.lineTo(front+7,10);c.lineTo(front+10,108);c.lineTo(front,122);c.lineTo(front-10,108);c.fill();
  c.fillStyle='#2b3b66';c.fillRect(front-9,4,18,13);
  for(const s of [-1,1]){
   cloth(0,0,300,waist,look.trim,()=>{c.moveTo(front+s*30,0);c.lineTo(front+s*58,14);c.lineTo(front+s*66,46);c.lineTo(front+s*52,52);c.lineTo(front+s*60,62);c.lineTo(front,128);c.closePath()},.5);
   line([[front+s*30,0],[front,128]],'#0009',3);line([[front+s*58,14],[front+s*66,46],[front+s*52,52],[front+s*60,62],[front,128]],'#0008',3);
   for(const y of [138,166,194])button(front+s*24,y,5,gold);
   seam([[front+s*52,176],[front+s*98,172]]);seam([[front+s*52,190],[front+s*98,186]])
  }
  line([[front,128],[front,waist]],'#0009',3);
  // Service wings above the pocket.
  line([[front+38,82],[front+88,76]],'#000a',8);line([[front+38,80],[front+88,74]],hex(gold),6);button(front+63,77,6,gold);
  cloth(0,waist,558,102,shirt);line([[0,waist+12],[558,waist+12]],'#0007',4);
  line([[front,waist],[front+5,328]],'#0009',4);line([[back,60],[back,328]],'#0006',3)
 }else{
  // Placket, collar points, chest pockets and yoke.
  if(look.check)for(let i=0;i<558;i+=17){
   c.fillStyle=hex(look.check)+'55';c.fillRect(i,0,7,waist);if(i<waist)c.fillRect(0,i,558,7)
  }
  c.fillStyle=hex(look.under||0xe8dcc3);c.beginPath();c.moveTo(front-15,0);c.lineTo(front+15,0);c.lineTo(front,38);c.fill();
  line([[front-6,36],[front-6,waist]],'#0005',2.5);line([[front+7,34],[front+7,waist]],'#0006',3);
  for(let y=54;y<waist-10;y+=33)button(front,y,3.6,look.buttons||0xf3ead1);
  for(const s of [-1,1]){
   cloth(0,0,300,60,shirt,()=>{c.moveTo(front+s*13,0);c.lineTo(front+s*44,0);c.lineTo(front+s*36,33);c.lineTo(front+s*2,30);c.closePath()},.5);
   line([[front+s*44,0],[front+s*36,33],[front+s*3,31]],'#0008',4);
   if(look.pockets!==false){
    const x=front+s*57;
    seam([[x-21,72],[x-21,114],[x,122],[x+21,114],[x+21,72]]);
    line([[x-22,70],[x-22,81],[x,88],[x+22,81],[x+22,70],[x-22,70]],'#0007',3);button(x,82,3,look.buttons||0xf3ead1)
   }
   if(look.braces){
    for(const offset of [-5,5])line([[front+s*50+offset,0],[front+s*40+offset,waist]],'#0004',4);
    strap([[front+s*50,0],[front+s*46,90],[front+s*40,waist]],look.braces,14);
    strap([[back+s*52,0],[back+s*8,112],[back+s*36,waist]],look.braces,14);
    button(front+s*40,waist-7,4,0xd0a35a);
    c.fillStyle='#d8ab5b';c.fillRect(front+s*47-9,96,18,13);c.fillStyle='#5b4222';c.fillRect(front+s*47-5,99,10,7)
   }
  }
  line([[back-120,46],[back,58],[back+120,46]],'#0005',3);
  if(look.waistcoat)for(const [m,s] of [[front,-1],[front,1],[back,-1],[back,1]]){
   const w=m===front?28:0;
   cloth(0,0,558,waist+20,look.waistcoat,()=>{c.moveTo(m+s*w,0);c.lineTo(m+s*76,0);c.quadraticCurveTo(m+s*92,52,m+s*140,84);c.lineTo(m+s*140,waist+4);c.lineTo(m+s*26,waist+4);c.lineTo(m,waist+22);c.lineTo(m,m===front?100:0);c.closePath()},.6);
   line([[m+s*76,0],[m+s*90,48],[m+s*140,84]],'#0007',4);
   if(m===front){line([[m+s*28,0],[m,100],[m,waist+20]],'#0009',4);seam([[m+s*36,176],[m+s*74,170]])}
  }
  if(look.waistcoat)for(let y=112;y<waist;y+=27)button(front+7,y,4,0xe0b45c)
 }
 if(look.kind!=='pilot'){
  // Belt, loops and buckle above the trouser seams.
  strap([[0,waist+3],[558,waist+3]],look.belt||0x4a2f1f,17);
  for(const x of [front-62,front+62,back-50,back+50])strap([[x,waist-8],[x,waist+15]],pants,8);
  c.fillStyle='#0008';c.fillRect(front-14,waist-9,30,26);c.strokeStyle='#d9b26a';c.lineWidth=5;c.strokeRect(front-13,waist-8,26,21);line([[front-9,waist+2],[front+9,waist+2]],'#e8c98a',3);
  seam([[front,waist+16],[front+3,328]]);
  for(const s of [-1,1]){seam([[front+s*38,waist+14],[front+s*70,waist+52]]);
   line([[back+s*30,waist+30],[back+s*30,waist+76],[back+s*56,waist+84],[back+s*80,waist+76],[back+s*80,waist+30],[back+s*30,waist+30]],'#0006',3)}
 }
 // Sleeves. Rolled cuffs leave the forearm bare.
 for(const x of [0,329]){
  const long=look.sleeve==='long',end=long?655:536;
  tint(x,500,328,178,skin);
  cloth(x,328,328,end-328,shirt,()=>{
   c.moveTo(x,328);c.lineTo(x+328,328);
   for(let i=0;i<=16;i++)c.lineTo(x+328-i*20.5,end+(long?0:9*Math.sin(i*1.9)));
   c.closePath()
  },.7);
  const gradient=c.createLinearGradient(x,0,x+328,0);
  for(const [k,a] of [[0,.05],[.25,.02],[.55,.27],[.8,.16],[1,.05]])gradient.addColorStop(k,'rgba(20,12,6,'+a+')');
  c.fillStyle=gradient;c.fillRect(x,328,328,end-334);
  if(look.check)for(let i=0;i<328;i+=17){c.fillStyle=hex(look.check)+'55';c.fillRect(x+i,328,7,end-340);if(i<end-340)c.fillRect(x,328+i,328,7)}
  line([[x,352],[x+328,352]],'#0005',4);
  if(long){strap([[x,end-14],[x+328,end-14]],shirt,24);if(look.kind==='pilot')for(const y of [592,608,624])line([[x,y],[x+328,y]],'#f0b948',6)}
  else for(const y of [end-26,end-8])strap([[x,y],[x+82,y+5],[x+164,y-3],[x+246,y+5],[x+328,y]],shirt,17);
  if(look.kind==='pilot'){strap([[x+60,350],[x+130,350]],look.trim,22);for(const i of [74,86,98])line([[x+i,342],[x+i,358]],'#f0b948',5)}
 }
 // Trousers, with side seams and a worn knee.
 cloth(656,328,364,350,pants,null,1.02);
 for(const x of [659,838,1017])seam([[x,330],[x,676]]);
 const knee=c.createRadialGradient(748,520,5,748,520,62);knee.addColorStop(0,'#ffffff33');knee.addColorStop(1,'#fff0');c.fillStyle=knee;c.fillRect(686,458,124,124);
 if(look.kind==='dock'||look.kind==='deck')for(const y of [566,600])strap([[656,y],[1020,y]],0xe6ead8,15);
 // Shoes are the same footwear in the wearer's own leather.
 tint(0,680,365,214,look.boots||0xffffff);
 if(look.kind==='dock'||look.kind==='deck'){
  for(const x of [747,929]){
   c.fillStyle='#151a2677';c.fillRect(x-42,445,84,85);
   seam([[x-42,445],[x-42,530],[x+42,530],[x+42,445],[x-42,445]]);
   for(let j=0;j<3;j++)line([[x-31,471+j*14],[x+31,471+j*14]],'#ffffff30',3)
  }
 }
 if(personBuilds[look.build]?.straight){cloth(0,680,365,112,pants);seam([[94,680],[94,790]]);seam([[276,680],[276,790]]);line([[0,790],[365,790]],'#000a',7)}
 // Face. Clear the helmet's painted brow and add the hair under the hat.
 tint(558,0,400,120,skin);
 const flesh=new T.Color(0xf09a5c).multiply(new T.Color(skin));
 const brow=c.createLinearGradient(0,0,0,34);brow.addColorStop(0,'#'+flesh.getHexString());brow.addColorStop(.6,'#'+flesh.getHexString());brow.addColorStop(1,'#'+flesh.getHexString()+'00');
 c.fillStyle=brow;c.fillRect(558,0,400,34);
 const locks=c.createLinearGradient(0,0,0,100);locks.addColorStop(0,hex(hair));locks.addColorStop(1,'#'+new T.Color(hair).multiplyScalar(.66).getHexString());
 c.fillStyle=locks;c.beginPath();c.moveTo(560,0);c.lineTo(560,62);c.lineTo(590,54);c.lineTo(592,16);c.lineTo(728,16);c.lineTo(731,54);c.lineTo(757,62);c.lineTo(768,96);c.lineTo(948,96);c.lineTo(958,62);c.lineTo(958,0);c.fill();
 c.save();c.clip();for(let i=0;i<150;i++)line([[560+i*2.7,0],[560+i*2.7+4*Math.sin(i*5),98]],i%3?'#0002':'#fff2',1.6);c.restore();
 if(look.beard){
  // Whiskers follow the jaw and leave the cheeks and lips clear.
  c.save();c.globalAlpha=look.beard;c.fillStyle=hex(hair);
  c.beginPath();c.moveTo(590,54);c.quadraticCurveTo(606,84,634,78);c.quadraticCurveTo(660,68,686,78);c.quadraticCurveTo(714,84,731,54);c.lineTo(740,120);c.lineTo(580,120);c.fill();c.clip();
  for(let j=0;j<57;j++){
   const x=592+2.4*j,y=76+9*Math.sin(j*2.5)+.12*Math.abs(x-660);
   line([[x,y],[x+(660-x)*.08,y+12+j%8]],j%3?'#170e0955':'#fff4',1.6)
  }
  c.restore();line([[646,89],[660,87],[674,89]],'#6b3423',4)
 }
 // Neck and open collar.
 tint(558,238,266,86,skin);
 cloth(558,288,266,38,look.kind==='pilot'?0xf4f1e8:shirt,()=>{c.moveTo(558,292);c.lineTo(606,292);c.lineTo(625,322);c.lineTo(644,292);c.lineTo(824,284);c.lineTo(824,326);c.lineTo(558,326);c.closePath()},.5);
 c.fillStyle='#'+flesh.getHexString();c.fillRect(692,238,132,48);
 line([[558,292],[606,292],[625,322],[644,292],[824,285]],'#0007',4);
 for(const [x,y,w,h] of [[826,246,130,48],[826,298,70,25]])tint(x,y,w,h,skin);
 const map=new T.CanvasTexture(canvas);map.encoding=source.encoding;map.flipY=source.flipY;map.anisotropy=4;
 personPaint.set(key,map);return map
}
// Hats, hair and beards sit on the head joint. Heights are measured from it.
function headgear(p){
 const {look,head,torso}=p,g=new T.Group();g.name='Headgear';head.add(g);
 // Rings run bottom to top as [height, half width, half depth, forward shift, color].
 const turned=(rows,color,n=22,parent=g)=>{
  const pos=[],rgb=[],ids=[];
  rows.forEach(([y,w,d,z=0,c=color],i)=>{
   const paint=new T.Color(c).convertSRGBToLinear();
   for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n;pos.push(w*Math.sin(a),y,z+d*Math.cos(a));rgb.push(paint.r,paint.g,paint.b);
    if(i){const k=i*n+j,l=i*n+(j+1)%n;ids.push(k-n,l-n,k,k,l-n,l)}
   }
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(ids);geo.computeVertexNormals();
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide}));
  m.castShadow=m.receiveShadow=true;parent.add(m);return m
 };
 const dark=(c,k)=>new T.Color(c).multiplyScalar(k).getHex();
 const hair=look.hair,b=.222;// Hat band height.
 turned([[.13,.099,.092,-.014],[.175,.104,.104,-.01],[b+.02,.103,.108,-.004]],hair);
 if(look.hat==='straw'||look.hat==='felt'){
  const c=look.hatColor||0xe0b064,rim=dark(c,.62),felt=look.hat==='felt';
  turned([[b-.004,.108,.119],[b-.012,.17,.176,0,dark(c,.8)],[b+.016,.213,.205,.004,rim],[b+.022,.213,.205,.004,rim],[b+.004,.168,.176,0,dark(c,.92)],
   [b+.01,.113,.124],[b+.014,.115,.126,0,look.band||0x3a2a22],[b+.04,.112,.123,0,look.band||0x3a2a22],[b+.042,.11,.12],[b+.092,.1,.112,.002],[b+.124,.083,.1,.004],[b+.129,.05,.08,.004,dark(c,.86)],[b+.116,.008,.06,.004,dark(c,.74)]],c,28);
  if(!felt)for(let i=0;i<5;i++)turned([[b+.05+i*.012,.1105-i*.0024,.1215-i*.0024],[b+.053+i*.012,.1105-i*.0024,.1215-i*.0024]],dark(c,.7),28)
  if(!felt){
   for(let j=0;j<3;j++){
    const w=.182+j*.01;
    turned([[b+.006+j*.004,w,w-.006,.004],[b+.009+j*.004,w+.003,w-.003,.004]],dark(c,.72),28)
   }
   prop(-.109,.046,b+.027,.028,.062,.027,0x432d1f,box,g).rotation.y=.44
  }
 }else if(look.hat==='hard'){
  const c=look.hatColor??(look.vest===0xff681a?0xf2f0e6:0xffb322);
  turned([[b-.012,.107,.118,0,0x2b2723],[b-.006,.119,.132,0,dark(c,.8)],[b-.004,.132,.162,.022,dark(c,.8)],[b+.004,.133,.163,.022],[b+.013,.118,.132,.002],[b+.05,.113,.127],[b+.09,.093,.108],[b+.116,.055,.068],[b+.124,.001,.001]],c,24);
  const detail=sculpt(18);
  for(const x of [-.039,0,.039]){
   const y=b+.124-Math.abs(x)*.19;
   detail.box(x,y,0,.017,.013,.122,dark(c,.94));
   for(const s of [-1,1])detail.box(x,y-.028,s*.087,.018,.017,.091,c,s*.72)
  }
  for(const s of [-1,1]){
   detail.box(.113*s,b+.008,-.012,.022,.049,.043,0x363938);
   detail.bar([.118*s,b,.008],[.134*s,.142,-.01],.013,0x353633);
   detail.geo(sceneryBall,.113*s,.127,-.009,.04,.063,.052,0x272727);
   detail.geo(sceneryBall,.134*s,.128,-.009,.031,.052,.044,0xb94719);
   detail.box(.164*s,.128,-.008,.006,.051,.023,0x413d36)
  }
  detail.mesh(g);
 }else if(look.hat==='pilot'||look.hat==='conductor'){
  const c=look.hatColor,gold=0xf4bd4c;
  turned([[b-.012,.11,.121,0,0x14151c],[b+.03,.112,.124,.001,0x14151c],[b+.032,.113,.125,.001,gold],[b+.042,.114,.127,.002,gold],[b+.044,.114,.127,.002],[b+.078,.15,.166,.012],[b+.092,.151,.168,.014],[b+.104,.128,.142,.008],[b+.107,.001,.001,.004]],c,26);
  // The visor slopes from the band and curves with the face.
  const visor=new T.CylinderGeometry(.113,.172,.024,14,1,true,-1.05,2.1);
  const v=prop(0,.004,b-.012,1,1.1,1,0x15161d,visor,g);v.material.side=T.DoubleSide;v.rotation.x=.06;
  const brass=sculpt(4);
  brass.geo(sceneryBall,0,b+.065,.173,.019,.022,.007,gold);
  for(const s of [-1,1]){
   for(let i=0;i<3;i++)brass.box(s*.031,b+.072-i*.007,.17,.046-i*.009,.006,.007,gold,0,s*.15,s*.16);
   brass.geo(sceneryBall,s*.099,b+.021,.067,.01,.01,.01,gold);
   if(look.hat==='pilot'){
    brass.geo(sceneryBall,s*.048,.146,.116,.045,.033,.012,0x222933,0,s*.27,s*.09);
    brass.bar([s*.085,.149,.102],[s*.107,.144,.003],.006,0x604b2d)
   }
  }
  if(look.hat==='pilot')brass.box(0,.154,.126,.031,.006,.006,gold);
  brass.mesh(g);
 }else if(look.hat==='knit'){
  const c=look.hatColor||0x3c4853;
  turned([[b-.034,.111,.12,-.004,dark(c,.8)],[b-.028,.118,.127,-.004],[b+.004,.119,.128,-.004],[b+.01,.112,.121,-.004,dark(c,.8)],[b+.056,.108,.116,-.006],[b+.094,.082,.09,-.012],[b+.114,.04,.046,-.018],[b+.118,.001,.001,-.02]],c,20);
  for(let i=0;i<20;i++){const a=i*Math.PI/10;prop(.119*Math.sin(a),.128*Math.cos(a)-.004,b-.012,.012,.012,.034,dark(c,1.12),box,g).rotation.y=a}
 }else if(look.hat==='flat'){
  const c=look.hatColor||0x6a5a48;
  turned([[b-.01,.109,.119],[b+.014,.113,.126,.002],[b+.04,.127,.15,.014],[b+.062,.118,.142,.016],[b+.076,.07,.09,.012],[b+.079,.001,.001,.01]],c,22);
  const peak=prop(0,.142,b+.004,.17,.1,.018,dark(c,.8),ball,g);peak.rotation.x=.22
 }
 if(look.beard===1&&look.longBeard){
  // A combed beard hangs off the jaw in one mass, with a parted moustache.
  turned([[-.052,.012,.012,.098],[-.032,.04,.03,.09],[.006,.062,.044,.074],[.044,.082,.062,.052],[.078,.092,.078,.026]],hair,16);
  for(let j=-4;j<=4;j++){
   const x=j*.013;
   const tuft=prop(x,.11-.006*Math.abs(j),.01+.01*Math.abs(j),.023,.019,.112-.011*Math.abs(j),dark(hair,j%2?.77:.93),ball,g);
   tuft.rotation.z=-j*.112
  }
  for(const s of [-1,1]){const m=prop(s*.021,.124,.098,.046,.022,.017,dark(hair,1.05),ball,g);m.rotation.z=-s*.34}
 }
 if(!look.scarf){
  const pilot=look.kind==='pilot',cloth=pilot?0xf1eee1:look.shirt;
  turned([[.43,.113,.106,.004,dark(cloth,.69)],[.445,.105,.1],[.488,.091,.09],[.49,.078,.079]],cloth,16,torso);
 }
 if(look.kind==='dock'){
  const radio=sculpt(85),caseColor=0x222832;
  radio.box(-.105,.283,.14,.074,.104,.043,caseColor,-.11,-.19);
  radio.bar([-.128,.317,.149],[-.137,.431,.147],.009,caseColor);
  radio.box(-.092,.333,.139,.019,.017,.019,0x464c50);
  for(let j=0;j<4;j++)radio.box(-.102,.267+j*.011,.164,.051,.005,.005,0x515350,-.11,-.19);
  radio.box(-.112,.314,.159,.02,.009,.007,0xc66422);
  radio.mesh(torso).position.z=look.build==='stout'?.035:.014
 }
 if(look.kind==='pilot'||look.kind==='conductor'){
  const rank=sculpt(59);
  for(const s of [-1,1]){
   rank.box(s*.152,.41,.006,.117,.022,.071,0x1c2234,0,0,-s*.36);
   for(let i=0;i<3;i++)rank.box(s*(.152+.016*i),.422-.006*i,.006,.009,.004,.071,0xf4bd4c,0,0,-s*.36);
   rank.geo(sceneryBall,s*.112,.437,.006,.008,.006,.008,0xe4ad46)
  }
  rank.mesh(torso).position.y=.038
 }
 if(look.scarf){
  // A knotted neckerchief lies over the collar.
  const y=personJoints.head-personJoints.torso;
  const m=turned([[-.046,.108,.1,.006,dark(look.scarf,.75)],[-.02,.1,.094,.008],[.012,.088,.084,.008],[.028,.079,.075,.008,dark(look.scarf,.8)]],look.scarf,18,torso);m.position.y=y;
  prop(.012,.112,y-.034,.045,.035,.04,look.scarf,ball,torso);
  for(const s of [-1,1])prop(.012+s*.02,.118,y-.078,.034,.016,.09,dark(look.scarf,.88),ball,torso).rotation.z=s*.3
 }
 batchParts(g)
}
// Walk, idle, frightened and seated stances. Feet stay planted because the
// hips are raised to whichever leg reaches lower.
function personPose(p,t,moving,mood){
 const {body,torso,head,arms,legs}=p,J=personJoints;
 const phase=t*10,swing=moving?.48*Math.sin(phase):0;
 const seated=mood==='seat',afraid=mood==='fear',breath=Math.sin(t*3.3);
 torso.rotation.set(moving?.15:.012+.012*Math.sin(t*2),swing*.21,.018*Math.sin(t*1.7));
 head.rotation.set(moving?-.12:-.02+.025*Math.sin(t*2),.16*Math.sin(t*1.2),0);
 let hip=0;
 for(const [i,{arm,elbow,hand}] of arms.entries()){
  const s=i?1:-1,step=s*swing,wave=!moving&&i;
  arm.rotation.set(wave?-1.05:-step+.08,0,s*(wave?.96:.13));
  elbow.rotation.set(wave?-2.11+.24*Math.sin(t*5):moving?-.89:-.26,0,wave?.73:0);
  hand.rotation.set(-.12,0,0);
  const {thigh,knee,ankle}=legs[i];
  const lean=afraid?.18:.05,stride=moving?step-.09:s*.07-lean;
  const bend=moving?.17+.68*Math.max(0,-s*Math.cos(phase)):2*lean;
  const lift=moving?.42*Math.max(0,-s*Math.cos(phase)):0,spread=moving?.03:.075;
  thigh.rotation.set(stride,s*.09,s*spread,'YZX');
  knee.rotation.set(bend,0,0);
  ankle.rotation.set(lift-stride-bend,s*.12,-s*spread);
  const height=(J.thigh[1]*Math.cos(stride)+J.shin*Math.cos(stride+bend))*Math.cos(spread);
  hip=Math.max(hip,height+J.ankle*Math.cos(lift)+.2*Math.sin(lift))
 }
 body.position.y=hip-J.hip;
 if(!mood)return;
 if(mood==='aisle'){torso.rotation.x+=.5;head.rotation.x+=.14;return}
 torso.rotation.x+=afraid?.27+.026*breath:seated?.05:.05;
 head.rotation.x+=afraid?.16:.03;head.rotation.y+=.34*Math.sin(1.81*t);
 for(const [i,{arm,elbow}] of arms.entries()){
  const s=i?1:-1;
  if(seated){
   legs[i].thigh.rotation.set(-1.51,0,s*.05);legs[i].knee.rotation.x=1.5;
   legs[i].ankle.rotation.set(.01,0,0);
   body.position.y=.585-J.hip
  }
  if(!moving||afraid){
   arm.rotation.set(afraid?-.56:seated?-.39:.04,0,s*(afraid?.45:.12));
   elbow.rotation.set(afraid?-2.18+.07*breath:seated?-1.05:-.42,0,-s*(afraid?.37:.1))
  }
 }
}
const tradeLooks={
 pilot:{kind:'pilot',shirt:0x2a3350,trim:0x232b45,pants:0x2a3350,build:'tidy',sleeve:'long',hat:'pilot',hatColor:0x2a3350,boots:0x4a4648},
 conductor:{kind:'conductor',shirt:0xd9d3c2,waistcoat:0x2c3a55,pants:0x2f3646,sleeve:'long',hat:'conductor',hatColor:0x2c3a55,build:'portly',beard:.9,pockets:false,boots:0x6a5a54,buttons:0xe0b45c},
 hopper:{kind:'hopper',shirt:0x71808a,check:0x33404a,pants:0x5a4b3b,sleeve:'long',hat:'knit',hatColor:0x51603f,scarf:0xa94127,beard:1,longBeard:true,boots:0xb49a80},
 driver:{kind:'driver',shirt:0x91a7ac,pants:0x4a4238,hat:'flat',hatColor:0x5d6870,build:'portly',beard:.85,waistcoat:0x6f5237}
};
// Ranch hands differ in hat, build and whiskers as well as shirt color.
const ranchLooks=[
 {hat:'straw',braces:0x5a3524,beard:1,longBeard:true,pants:0x3f4e69},
 {hat:'felt',hatColor:0x6d4a31,check:0x2f4b63,pants:0x4d4438,scarf:0xb8402a,beard:.45},
 {hat:'straw',hatColor:0xd5a24e,braces:0x2f2a28,build:'stout',pants:0x4b5a70,beard:.8},
 {hat:'felt',hatColor:0xb39a72,pants:0x3c4860,scarf:0x3e6d78,skin:0xc99a80}
];
function ranchHand(x,z,shirt,hair=0xd4cdc1,trade){
 const style=trade?0:hair===0x644436?1:hair===0x897566?2:hair===0x574438?3:0;
 const base=trade==='dock'?{kind:'dock',hat:'hard',vest:hair===0x302523?0xff681a:0xd8ea35,pants:0x454b52,sleeve:'long',build:hair===0x302523?'lean':'stout',beard:hair===0x302523?0:.28,skin:hair===0x302523?0xb98a70:0xffffff,boots:0xc9a884}:tradeLooks[trade]||{kind:'ranch',...ranchLooks[style]};
 return person(x,z,{shirt,...base,hair})
}
