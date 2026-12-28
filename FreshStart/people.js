'use strict';
// Civilian shirts, faces and arms have their own skinned profiles. The lower
// body uses the infantry trouser and boot islands on the civilian stance.
const personJoints={hip:.9525,thigh:[.1105,.341],shin:.426,ankle:.1916,torso:1.045,shoulder:[.262,1.402],upper:.2525,fore:.224,head:1.5};
const personBuilds={
 lean:{chest:.83,waist:.86,seat:.86,depth:.93,belly:0,arm:.77,leg:.88,calf:.8},
 tidy:{chest:.86,waist:.83,seat:.84,depth:.92,belly:0,arm:.75,leg:.83,calf:.76,straight:true},
 stout:{chest:.88,waist:1.02,seat:.96,depth:1.02,belly:.05,arm:.84,leg:.94,calf:.84},
 portly:{chest:.88,waist:1.02,seat:.96,depth:1.02,belly:.05,arm:.82,leg:.94,calf:.8,straight:true}
};
const personShapes=new Map(),personPaint=new Map(),undressed=[];
let personFolds,civilianFaces;
function loadCivilianFaces(){
 civilianFaces=new Image();
 civilianFaces.src='art/civilian-faces.jpg';
 return civilianFaces.decode()
}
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
 const id=civilianPortrait(look),key=kind+id;
 if(!personShapes.has(key))personShapes.set(key,personShape(personBuilds[kind],id));
 const mat=new T.MeshStandardMaterial({map:personCloth(look),roughness:.84,side:T.DoubleSide,skinning:true});
 if(p.beard)p.beard.material.map=mat.map;
 if(p.collar)p.collar.material.map=mat.map;
 const mesh=new T.SkinnedMesh(personShapes.get(key),mat);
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
// Horizontal cuts through each portrait. Widths and landmark heights are in
// source pixels, depths in mm from the head joint. Columns follow the nasal
// bridge, alar crease, eyelids, cheekbone and temple out to the jaw hinge.
const civilianHeads=[
 // centre, eye line, eye spacing (half), nose half-width, mm/px, nose projection
 [326,212,95,58,.44,4],
 [950,223,96,54,.45,0],
 [329,841,105,72,.445,2],
 [950,850,98,55,.44,-2]
];
function civilianPortrait(look){
 return look.longBeard||look.kind==='conductor'?0:look.kind==='pilot'?1:
  look.kind==='dock'?(look.build==='lean'?3:2):look.kind==='driver'||look.build==='stout'?2:look.hair===0x574438?1:3
}
function faceSections(id){
 const [cx,eye,spacing,ala,scale,projection]=civilianHeads[id];
 const nose=[335,341,955,975][id],mouth=[412,414,1047,1059][id],chin=[572,552,1204,1203][id];
 // Coordinates at the bottom and top of the portrait taper into the neck and hat.
 const cuts=[
  [chin+7,[66,65,85,60], 69,68,67,66,65,64,62,59,55,51,46,40,35],
  [chin-17,[114,109,132,98], 98,98,97,96,95,93,91,87,82,74,65,53,28],
  [chin-48,[143,147,177,143], 108,108,107,106,104,102,99,94,87,77,64,47,16],
  [mouth+55,[161,176,198,162], 101,101,101,100,99,97,94,90,83,74,62,43,8],
  [mouth+24,[168,183,204,172], 109,109,108,106,104,102,99,95,88,78,65,45,5],
  [mouth+10,[170,184,205,176], 112,112,111,109,106,103,99,96,90,80,66,46,4],
  [mouth,[172,185,206,179], 109,109,108,107,105,102,99,96,91,81,67,47,3],
  [mouth-15,[174,186,207,182], 113,114,112,109,107,104,101,98,92,82,68,47,2],
  [mouth-35,[178,187,208,187], 109,111,110,108,105,102,101,99,94,84,69,48,1],
  [nose+14,[182,189,209,190], 114,113,110,108,106,103,102,101,96,86,71,49,0],
  [nose,[186,190,210,194], 126,121,112,116,113,104,103,102,98,88,73,50,0],
  [nose-13,[189,192,211,197], 136,134,125,121,116,105,104,103,99,90,74,51,0],
  [nose-30,[192,194,213,200], 138,136,129,119,112,105,105,104,101,92,76,52,0],
  [nose-53,[196,195,215,203], 133,130,119,111,107,105,106,106,103,94,78,53,0],
  [eye+39,[201,197,216,205], 124,120,110,105,102,101,103,105,102,93,77,52,0],
  [eye+19,[201,197,216,205], 119,115,105,100,98,99,101,101,98,89,74,51,0],
  [eye,[199,196,215,203], 116,111,101,96,95,99,102,100,94,86,71,49,0],
  [eye-15,[197,194,214,201], 114,110,102,99,100,102,104,102,96,86,70,48,0],
  [eye-34,[197,195,214,200], 115,114,112,112,113,113,112,109,103,90,72,49,0],
  [eye-54,[199,197,214,202], 115,115,115,114,113,112,110,107,101,89,72,49,0],
  [eye-100,[203,200,216,206], 113,113,112,111,110,109,107,104,98,86,70,48,0],
  [eye-172,[202,202,210,206], 106,106,105,104,103,102,100,96,90,78,63,42,0],
  [eye-214,[170,174,178,176], 84,84,83,82,81,80,78,75,70,60,49,33,0]
 ];
 // Extra cuts isolate the fold above each lid, the nostril and the lip seam.
 const fine=[];
 for(const [i,row] of cuts.entries()){
  fine.push(row);
  if([4,5,6,9,10,15,16,17].includes(i)){
   const next=cuts[i+1];
   fine.push(row.map((v,j)=>j===1?v.map((x,k)=>(x+next[j][k])/2):(v+next[j])/2))
  }
 }
 return fine.map(([py,widths,...depth])=>{
  const w=widths[id],y=148+(eye-py)*scale*(py>eye?.87:1);
  const e=Math.min(spacing,w*.53),a=Math.min(ala,e*.72);
  const xs=[0,a*.26,a*.5,a*.76,a,(a+e)/2,e,e+(w-e)*.24,e+(w-e)*.46,w*.86,w*.94,w*.985,w];
  const falloff=x=>Math.exp(-x*x);
  for(let j=0;j<12;j++){
   const x=xs[j],r=x/w;
   const lid=(x-spacing)/48,arc=Math.max(0,1-lid*lid),dy=py-eye;
   const lip=py-mouth-7*(x/85)**2;
   depth[j]+=projection*(1-r)**5*falloff((py-nose+25)/62)
    +[-5,0,4,-2][id]*Math.sin(r*Math.PI)*falloff((py-mouth)/132)
    +falloff(lid)*([0,3,1,2][id]+3*falloff((dy+14*arc)/6)+2*falloff((dy-12*arc)/6)
      -4*falloff((dy+24*arc)/7)-2*falloff((dy-27)/9))*falloff(dy/37)
    -5*falloff((x-ala*.52)/14)*falloff((py-nose)/8)
    +falloff(x/76)*(1.3*falloff((lip+10)/6)+1.3*falloff((lip-10)/6)-1.7*falloff(lip/4))
  }
  return {py,w,y,xs,depth,scale,cx}
 })
}
// Retarget the trouser and boot islands before joining the tailored upper body.
function personShape(build,id){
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
   if(w>=328&&w<680&&u>655)return 'leg';
   return w>=680&&w<894&&u<365?'boot':null
  };
  for(let i=0;i<ids.length;i+=3){
   const kind=part(ids[i]);
   if(!kind||kind!==part(ids[i+1])||kind!==part(ids[i+2]))continue;
   for(let j=0;j<3;j++){
    const k=ids[i+j];
    if(!map.has(k)){
     map.set(k,pos.length/3);
     p.fromBufferAttribute(a.position,k);n.fromBufferAttribute(a.normal,k);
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
       // Straight trouser legs fall over the ankle instead of blousing.
       if(build.straight&&kind==='boot')k*=1+.42*smooth((t.y+(name.startsWith('shin')?J.shin:0)+.02)/.05);
       t.x*=k;t.z*=k;t.add(move.to);h.applyQuaternion(move.q)
      }
      v.addScaledVector(t,w);r.addScaledVector(h,w);sum+=w
     }
     v.multiplyScalar(1/sum);r.normalize();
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
 // Civilian tailoring. Each strip shares its elbow rings across the bend.
 const strip=(rows,n,vertex,omit)=>{
  const start=pos.length/3;
  rows.forEach((row,i)=>{
   for(let j=0;j<=n;j++){
    const t=j/n,a=(t-.25)*Math.PI*2;
    const [x,y,z,u,v,b,next=b,mix=0]=vertex(row,Math.sin(a),Math.cos(a),t);
    pos.push(x,y,z);normal.push(0,0,0);uv.push(u/1024,v/1024);
    skins.push(b,next,0,0);weights.push(1-mix,mix,0,0);
    if(i&&j&&!omit?.(i,j)){
     const k=start+i*(n+1)+j;
     faces.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
    }
   }
  })
 };
 const chestStart=pos.length/3;
 strip([[.868,.169,.107,322],[.936,.204,.129,283],[1.026,.192,.122,238],
  [1.064,.193,.124,219],[1.095,.2,.129,204],[1.15,.195,.127,176],
  [1.23,.203,.132,138],[1.277,.202,.131,116],[1.32,.222,.141,95],[1.377,.23,.132,65],
  [1.414,.256,.116,43],[1.449,.228,.103,25],[1.47,.152,.087,9],[1.478,.088,.078,4]],
  20,([y,w,d,v],s,c,t)=>{
   const taper=smooth((y-1.07)/.29),width=build.waist+(build.chest-build.waist)*taper;
   const belly=build.belly*Math.max(0,1-((y-1.15)/.26)**2);
   const opening=smooth((y-1.403)/.056)*Math.max(c,0)**7;
   return [w*width*s,y-.009*s*s*smooth((y-1.36)/.07)-.016*opening,d*build.depth*c-.026*opening+belly*Math.max(c,0),4+t*550,v,0,1,smooth((y-.94)/.18)]
  },(i,j)=>i>=8&&i<=11&&(j<=2||j>=19||j>=9&&j<=12));
 // The neck fans out at the clavicles. Move the sternomastoid ridge
 // from behind the ear toward the hollow between the collar points.
 strip([[1.41,.076,.085],[1.44,.079,.108],[1.455,.078,.094],
  [1.482,.067,.071],[1.506,.061,.062],[1.535,.059,.064],[1.594,.071,.069]],
  24,([y,w,d],s,c,t)=>{
   const h=smooth((y-1.428)/.116),ridge=Math.exp(-((Math.abs(s)-.28-.64*h)**2)/.023);
   const relief=.0035*ridge+.003*Math.max(0,c)**12*Math.exp(-((y-1.497)**2)/.00028);
   return [s*(w+relief)*(id===2?1.06:1),y,c*(d+relief)-.009*h-.018*Math.min(c,0)*(1-h),
    578+420*t,284-(y-1.388)*450,1,2,smooth((y-1.489)/.077)]
  });
 for(const side of [-1,1]){
  const arm=side<0?3:9;
  strip([[0,0,331],[.052,.064,369],[.092,.067,401],[.149,.064,441],[.208,.065,480],[.229,.07,496],
   [.2525,.065,517],[.277,.064,530],[.284,.061,534],[.29,.052,544],
   [.325,.051,566],[.383,.042,602],[.446,.033,643],[.469,.034,653],[.484,.028,669]],
   16,([h,r,v],s,c,t)=>{
    const u=(side<0?4:333)+320*t;
    if(!r){
     // Stitch the sleeve to the four edges of the armhole. Duplicate
     // only the UV seam, with the same positions and weights as the shirt.
     const j=Math.round(t*16),k=side>0?j:Math.abs(j-8);
     const row=7+Math.min(4,Math.max(0,Math.min(k,16-k)-2));
     const col=(side>0?10:0)+(c>0?-side:side)*Math.min(2,k,Math.abs(k-8),16-k);
     const p=chestStart+row*21+(col+20)%20;
     return [pos[p*3],pos[p*3+1],pos[p*3+2],u,v,1]
    }
    const k=r*build.arm/.82,bend=smooth((h-.195)/.117);
    const seam=1-smooth((h-.052)/.085),outer=side*s;
    const anchor=seam*(.41-.08*outer);
    return [side*(across-.011*seam)+s*k*(1-.25*seam),
     J.shoulder[1]-h+outer*.064*seam,c*k*(1.05+.27*seam),
     u,v,arm,anchor>0?1:arm+1,anchor||bend]
   });
  easyHand({pos,normal,uv,skins,weights,faces},arm+2,side,new T.Vector3(side*across,J.shoulder[1]-J.upper-J.fore,0))
 }
 // Front vertices project directly into the portrait. The back half of
 // each ring turns behind the ears and blends into the nape.
 const jawStart=pos.length/3;
 strip(faceSections(id),48,({y,w,xs,depth,scale,py},s,c,t)=>{
  const index=Math.round(t*48)-12,j=Math.abs(index),side=Math.sign(index);
  const v=692+(py-civilianHeads[id][1]+216)*.53;
  // Set back the temples, taper under the cheekbone and round the
  // occiput into the nape. Keep the portrait coordinates independent.
  const jaw=1-smooth((y-20)/99),temple=Math.exp(-((y-163)**2)/570);
  const width=w*scale*(1-jaw*[.095,.055,.03,.12][id]-.026*temple-.053*smooth((y-186)/56));
  const lift=jaw*16;
  if(j<=12){
   const r=xs[j]/w;
   const cheek=[5,4,5,5][id]*Math.exp(-((y-118-12*r)**2)/397)*Math.sin(r*Math.PI);
   const brow=[7,5,7,4][id]*Math.exp(-((y-163-(r-.45)*[-7,3,10,-10][id])**2)/52)
    *Math.exp(-((r-.46)**2)/.088);
   const hollow=[5,2,1,4][id]*Math.exp(-((y-92)**2)/510-((r-.78)**2)/.037);
   const chin=[4,5,2,3][id]*Math.exp(-((y-43)**2)/165-((r/.49)**2));
   const z=depth[j]+cheek+brow+chin-hollow-12*r*r*(.6+jaw)-8*smooth((y-171)/66);
   return [side*r*width/1000,J.head+(y+lift*r*r)/1000,z/1000,
    690+side*(j<=9?r*216:186+22*(j-9)),v,2]
  }
  const angle=(j-12)*Math.PI/24,back=Math.sin(angle);
  const nape=smooth((y-30)/96),z=depth[12]-12*(.6+jaw)-8*smooth((y-171)/66);
  const rear=29+82*nape-.0038*(y-150)**2*nape;
  return [width*Math.cos(angle)/1000,J.head+(y+lift+(1-nape)*32*back)/1000,
   (z-(rear+z)*back)/1000,690+side*Math.min(270,252+6*(j-12)),v,2]
 });
 // Round the crown under the hats and close the underside of the jaw.
 const crownStart=pos.length/3-49;
 for(const top of [false,true]){
  const rim=top?crownStart:jawStart;
  const rings=top?[[.77,.256],[.41,.267],[0,.271]]:[[0,.022]];
  let prev=rim;
  for(const [radius,height] of rings){
   const start=pos.length/3;
   for(let i=0;i<=48;i++){
    const k=rim+i;
    pos.push(pos[3*k]*radius,J.head+height,pos[3*k+2]*radius);
    normal.push(0,0,0);uv.push(uv[2*k],top?.67:uv[2*k+1]);
    skins.push(2,0,0,0);weights.push(1,0,0,0);
    if(i){
     const a=prev+i,b=start+i;
     if(top)faces.push(a-1,a,b,a-1,b,b-1);
     else faces.push(a-1,b,a,a-1,b-1,b)
    }
   }
   prev=start
  }
 }
 // Recessed concha, raised helix and lobe. Both ears use the ear
 // beside this portrait, in a separate island beside the head UVs.
 for(const side of [-1,1]){
  const base=[.081,.08,.088,.081][id];
  strip([[0,.006],[.36,.006],[.54,.012],[.69,.009],[.85,.014],[1,.01],[.7,-.006]],20,
   ([r,h],s,c)=>{
    const up=c*r,out=s*r*side;
    return [side*(base+h+.004*up+.009*out),J.head+.112+.034*up,
     .003-.019*out*(1+.18*up)-.006*up,400+15*out,955-41*up,2]
   })
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(skins,4));
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 g.setIndex(faces);g.computeVertexNormals();return g
}
// The infantry hands are molded round a rifle, trigger finger and all. Civilians
// get an open hand that hangs easily: palm to the thigh, fingers a little curled.
function easyHand(shape,id,side,wrist){
 const {pos,normal,uv,skins,weights,faces}=shape;
 const skin=[841/1024,310/1024];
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
  line([[x,352],[x+328,352]],'#0002',2);
  if(long){strap([[x,end-14],[x+328,end-14]],shirt,24);if(look.kind==='pilot')for(const y of [592,608,624])line([[x,y],[x+328,y]],'#f0b948',6)}
  else for(const y of [end-26,end-8])strap([[x,y],[x+82,y+5],[x+164,y-3],[x+246,y+5],[x+328,y]],shirt,17);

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
 // Use the same contours as the mesh so the eyes and mouth stay at
 // their painted widths. Extend the temple colour into the hairline.
 const id=civilianPortrait(look),sections=faceSections(id),{cx}=sections[0];
 const eye=civilianHeads[id][1];
 const flesh=new T.Color(0xdc9057).multiply(new T.Color(skin));
 const tone=k=>'#'+flesh.clone().multiplyScalar(k).getHexString();
 c.fillStyle=hex(hair);c.fillRect(372,680,652,344);
 c.save();c.filter='brightness(112%) saturate(95%)';
 for(let i=1;i<sections.length;i++){
  const {py,w}=sections[i],end=sections[i-1];
  const start=692+(py-eye+216)*.53,stop=start+(end.py-py)*.53;
  for(let v=Math.ceil(start);v<stop;v++){
   const k=(v-start)/(stop-start),r=w+(end.w-w)*k;
   const sy=py+k*(end.py-py);
   c.drawImage(civilianFaces,cx-r,sy,2*r,2,474,v,432,1)
  }
 }
 c.restore();
 // The front view supplies very few pixels at grazing angles. Carry
 // a swatch from each cheek around the side, under the sideburns.
 for(const s of [-1,1]){
  c.save();c.filter='brightness(108%)';
  for(let x=177;x<266;x++){
   c.globalAlpha=smooth((x-177)/35);
   c.drawImage(civilianFaces,cx+s*(107+(x-177)*.65),eye+50,2,60,690+s*x,690,1,334)
  }
  c.restore();
  const fade=c.createLinearGradient(690+s*210,800,690+s*250,789);
  fade.addColorStop(0,hex(hair)+'00');fade.addColorStop(1,hex(hair));
  c.fillStyle=fade;c.fillRect(s<0?424:860,690,96,334);
  const edge=c.createLinearGradient(690+s*247,0,690+s*266,0);
  edge.addColorStop(0,hex(hair)+'00');edge.addColorStop(1,hex(hair));
  c.fillStyle=edge;c.fillRect(s<0?424:937,690,20,334)
 }
 tint(424,690,532,334,skin);
 const [ex,ey,ew,eh]=[[535,238,58,149],[1156,227,42,147],[545,849,56,169],[1157,853,54,154]][id];
 c.drawImage(civilianFaces,ex,ey,ew,eh,382,909,36,92);
 tint(382,909,36,92,skin);
 if(look.longBeard){
  c.drawImage(civilianFaces,211,483,224,81,560,0,336,180);
  c.fillStyle='#c8beab';c.globalCompositeOperation='screen';c.globalAlpha=.28;c.fillRect(560,0,336,180);
  c.globalAlpha=1;c.globalCompositeOperation='source-over'
 }
 // Neutral fabric grain for the folded collar. Its vertex colors supply the dye.
 c.fillStyle='#ffffff';c.fillRect(904,0,116,180);
 c.save();c.globalAlpha=.34;c.drawImage(personFolds.soft,904,0,116,180);c.restore();
 // Carry actual painted skin from below the eyes around the neck.
 c.save();c.filter='brightness(108%) saturate(94%)';
 for(let i=0;i<5;i++){
  c.save();c.translate(566+i*90+(i%2?90:0),0);c.scale(i%2?-1:1,1);
  c.drawImage(civilianFaces,cx+87,eye+49,65,64,0,185,90,107);c.restore()
 }
 c.restore();tint(566,185,450,107,skin);
 const shadow=c.createLinearGradient(0,194,0,284);
 for(const [k,a] of [[0,.45],[.27,.39],[.47,.18],[.68,.06],[1,.28]])shadow.addColorStop(k,'rgba(47,15,6,'+a+')');
 c.fillStyle=shadow;c.fillRect(566,185,450,107);
 for(const s of [-1,1]){
  line([[683+s*79,208],[683+s*47,235],[683+s*17,265]],'#45170432',11);
  line([[683+s*75,208],[683+s*42,235],[683+s*13,265]],'#ffcf9326',7)
 }
 c.fillStyle=tone(.93);c.fillRect(826,298,70,25);
 if(look.sleeve!=='long'){
  c.fillStyle=tone(.96);c.fillRect(0,542,656,135);
  for(const x of [0,329])line([[x,543],[x+326,543]],'#7b391d88',4)
 }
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
 // Tuck the hair under the hat, leaving the nape to the head mesh.
 turned([[.148,.08,.074,-.022],[.187,.092,.085,-.016],[.217,.096,.092,-.008],[b+.02,.09,.089,-.004]],hair);
 if(look.hat==='straw'||look.hat==='felt'){
  const c=look.hatColor||0xe0b064,rim=dark(c,.62),felt=look.hat==='felt';
  turned([[b-.004,.108,.119],[b-.012,.17,.176,0,dark(c,.8)],[b+.016,.213,.205,.004,rim],[b+.022,.213,.205,.004,rim],[b+.004,.168,.176,0,dark(c,.92)],
   [b+.01,.113,.124],[b+.014,.115,.126,0,look.band||0x3a2a22],[b+.04,.112,.123,0,look.band||0x3a2a22],[b+.042,.11,.12],[b+.092,.1,.112,.002],[b+.124,.083,.1,.004],[b+.129,.05,.08,.004,dark(c,.86)],[b+.116,.008,.06,.004,dark(c,.74)],[b+.115,0,0,.004,dark(c,.74)]],c,28);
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
  const crown=turned([[b-.012,.11,.121,0,0x14151c],[b+.03,.112,.124,.001,0x14151c],[b+.032,.113,.125,.001,gold],[b+.042,.114,.127,.002,gold],[b+.044,.114,.127,.002],[b+.078,.15,.166,.012],[b+.092,.151,.168,.014],[b+.104,.128,.142,.008],[b+.107,.001,.001,.004]],c,26);
  // The visor slopes from the band and curves with the face.
  const brass=sculpt(4);
  // Solid peak with a turned-down lip and piping around the crown.
  const peak=(j,t,drop=0)=>{
   const a=j*Math.PI/24,arch=Math.cos(a);
   return new T.Vector3((.109+t*.009)*Math.sin(a),b-.006-t*(.021+.007*arch)-drop,.011+.103*arch+t*.081*arch)
  };
  for(let j=-12;j<12;j++){
   for(const depth of [0,.009])brass.quad(peak(j,0,depth),peak(j,1,depth),peak(j+1,1,depth),peak(j+1,0,depth),depth?0x10121a:0x282a35);
   brass.quad(peak(j,1),peak(j,1,.009),peak(j+1,1,.009),peak(j+1,1),0x11121a);
   brass.bar(peak(j,.9).toArray(),peak(j+1,.9).toArray(),.002,0x55545a)
  }
  const piping=turned([[b+.09,.152,.169,.014],[b+.095,.151,.168,.014]],0xc5c4be,26);
  for(const m of [crown,piping]){
   const v=m.geometry.attributes.position;
   for(let i=0;i<v.count;i++)v.setY(i,v.getY(i)+.17*v.getZ(i)*smooth((v.getY(i)-b-.044)/.045));
   m.geometry.computeVertexNormals()
  }
  brass.geo(sceneryBall,0,b+.089,.173,.019,.022,.007,gold);
  for(const s of [-1,1]){
   for(let i=0;i<3;i++)brass.box(s*.031,b+.096-i*.007,.17,.046-i*.009,.006,.007,gold,0,s*.15,s*.16);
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
 if(look.longBeard){
  // Taper the painted whiskers under the jaw, leaving the lip exposed.
  const beard=p.beard=turned([[-.055,.012,.014,.089],[-.035,.041,.033,.083],[-.009,.057,.045,.073],[.014,.063,.05,.063],[.04,.071,.052,.045]],0xffffff,20);
  const uv=[],pos=beard.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i);
   pos.setY(i,y+.011*Math.sin(i*4.8)*smooth((.04-y)/.07)+.041*(x/.071)**2*smooth((y+.02)/.06));
   uv.push((728+1780*x)/1024,(12+(.073-y)*1230)/1024)
  }
  beard.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  beard.geometry.computeVertexNormals()
 }
 if(!look.scarf){
  const pilot=look.kind==='pilot',cloth=pilot?0xf1eee1:look.shirt;
  // Two mirrored folds, with a shadow hem and an inside facing.
  const join=pilot?.008:.016;
  const leaf=[[join,.39,.133],[.06,.357,.143],[.084,.385,.123],[.108,.413,.084],
   [.115,.425,.036],[.113,.43,0],[.109,.428,-.043],[.091,.426,-.075],
   [.062,.423,-.089],[.032,.421,-.095],[0,.42,-.096]];
  const fold=[[pilot?.016:.035,.423,.113],[.049,.435,.097],[.063,.445,.079],
   [.073,.45,.056],[.078,.454,.027],[.078,.455,0],[.075,.455,-.031],
   [.063,.455,-.054],[.045,.455,-.07],[.024,.455,-.078],[0,.455,-.081]];
  const n=leaf.length*2-1;
  const uv=[],collar=p.collar=turned([[0,0,0,0,dark(cloth,.54)],[0,0,0],[0,0,0],
   [0,0,0,0,dark(cloth,.84)],[0,0,0,0,dark(cloth,.48)]],cloth,n,torso);
  const geo=collar.geometry,v=geo.attributes.position;
  geo.setIndex(Array.from(geo.index.array).filter((_,i)=>Math.floor(i/6)%n!==n-1));
  for(let i=0;i<v.count;i++){
   const j=i%n,k=Math.min(j,n-1-j),edge=Math.floor(i/n);
   const [x,y,z]=(edge<2?leaf:fold)[k],s=j<leaf.length?1:-1;
   const scale=[.98,1,1,.95,.92][edge];
   uv.push([.983,.978,.922,.915,.897][edge],(9+k*16)/1024);
   v.setXYZ(i,s*x*scale,y+[-.004,0,0,.002,-.034][edge],z*scale)
  }
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.computeVertexNormals();
  if(pilot){
   const tie=prop(0,.129,.391,.032,.02,.035,0x243255,box,torso);
   tie.rotation.x=-.4;tie.rotation.z=Math.PI/4
  }
 }
 if(look.kind==='dock'){
  const radio=sculpt(85),caseColor=0x222832;
  radio.box(-.105,.283,.14,.074,.104,.043,caseColor,-.11,-.19);
  radio.bar([-.128,.317,.149],[-.137,.431,.147],.009,caseColor);
  radio.box(-.092,.333,.139,.019,.017,.019,0x464c50);
  for(let j=0;j<4;j++)radio.box(-.102,.267+j*.011,.164,.051,.005,.005,0x515350,-.11,-.19);
  radio.box(-.112,.314,.159,.02,.009,.007,0xc66422);
  radio.mesh(torso).position.z=look.build==='stout'?-.007:-.03
 }
 if(look.kind==='pilot'||look.kind==='conductor'){
  const rank=sculpt(59);
  for(const s of [-1,1]){
   rank.box(s*.152,.41,.006,.117,.022,.071,0x1c2234,0,0,-s*.36);
   for(let i=0;i<3;i++)rank.box(s*(.152+.016*i),.422-.006*i,.006,.009,.004,.071,0xf4bd4c,0,0,-s*.36);
   rank.geo(sceneryBall,s*.112,.437,.006,.008,.006,.008,0xe4ad46)
  }
  rank.mesh(torso).position.y=.008
 }
 if(look.scarf){
  // A knotted neckerchief lies over the collar.
  const y=personJoints.head-personJoints.torso;
  const m=turned([[-.046,.108,.1,.006,dark(look.scarf,.75)],[-.02,.1,.094,.008],[-.004,.088,.084,.008],[.003,.079,.075,.008,dark(look.scarf,.8)]],look.scarf,18,torso);m.position.y=y-.012;
  const scarf=m.geometry.attributes.position;
  for(let i=0;i<scarf.count;i++){
   const front=Math.max(0,Math.cos(i*Math.PI/9))**5;
   scarf.setY(i,scarf.getY(i)-front*(i<18?.029:.008));
   scarf.setZ(i,scarf.getZ(i)+front*(i<18?.02:.005))
  }
  m.geometry.computeVertexNormals();
  prop(.012,.124,y-.059,.045,.035,.04,look.scarf,ball,torso);
  for(const s of [-1,1])prop(.012+s*.02,.124,y-.099,.034,.016,.09,dark(look.scarf,.88),ball,torso).rotation.z=s*.3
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
