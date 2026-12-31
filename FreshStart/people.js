'use strict';
// Civilian shirts, faces and arms have their own skinned profiles. The lower
// body uses the infantry trouser and boot islands on the civilian stance.
const personJoints={hip:.9525,thigh:[.1105,.341],shin:.426,ankle:.1916,torso:1.045,shoulder:[.262,1.402],upper:.2525,fore:.224,head:1.5};
const personBuilds={
 lean:{chest:.95,waist:.97,seat:.96,depth:1.02,belly:0,arm:.93,leg:1.01,calf:.94},
 tidy:{chest:.98,waist:.95,seat:.95,depth:1.02,belly:0,arm:.93,leg:.98,calf:.92,straight:true},
 stout:{chest:1,waist:1.12,seat:1.06,depth:1.1,belly:.05,arm:1,leg:1.06,calf:.98},
 portly:{chest:1,waist:1.12,seat:1.06,depth:1.1,belly:.05,arm:.98,leg:1.06,calf:.94,straight:true}
};
// Painted characters bring their own mesh, texture and joint positions (models/npcs.js).
const castModel=look=>window.NPCS?.[look.model];
function loadCast(){
 return Promise.all(Object.values(window.NPCS||{}).map(n=>{
  const image=new Image();image.src=n.paint;
  n.map=new T.Texture(image);n.map.flipY=false;n.map.encoding=T.sRGBEncoding;
  return image.decode().then(()=>{n.map.needsUpdate=true})
 }))
}
// Unpack the points, joints and paint positions, and work out the shading from the faces.
function castShape(n){
 if(n.shape)return n.shape;
 const raw=Uint8Array.from(atob(n.mesh),c=>c.charCodeAt(0)),[points,corners,faces]=n.size,at=3*(points+corners);
 const u=new Uint16Array(raw.buffer,0,at+3*faces),skin=raw.subarray(2*u.length),soft=Array.from({length:points},()=>new T.Vector3());
 const spots=soft.map((_,i)=>new T.Vector3(...[0,1,2].map(k=>n.lo[k]+n.span[k]*u[3*i+k]/65535)));
 const corner=i=>3*(points+u[at+i]),flat=[],a=new T.Vector3(),b=new T.Vector3();
 for(let f=0;f<faces;f++){
  const [x,y,z]=[0,1,2].map(k=>u[corner(3*f+k)]),face=a.subVectors(spots[y],spots[x]).cross(b.subVectors(spots[z],spots[x])).clone();
  for(const i of [x,y,z])soft[i].add(face);
  flat.push(face.normalize())
 }
 for(const s of soft)s.normalize();
 const position=[],normal=[],uv=[],skinIndex=[],skinWeight=[];let f=0;
 for(const [count,round] of n.runs)for(const end=f+count;f<end;f++)for(let k=0;k<3;k++){
  const c=corner(3*f+k),i=u[c],[j,l,p,q,r]=skin.subarray(5*i);
  position.push(...spots[i].toArray());normal.push(...a.copy(flat[f]).lerp(soft[i],round).normalize().toArray());
  uv.push(u[c+1]/65535,u[c+2]/65535);
  skinIndex.push(j&15,j>>4,l&15,l>>4);skinWeight.push((255-p-q-r)/255,p/255,q/255,r/255)
 }
 n.shape=new T.BufferGeometry();
 for(const [name,list,size] of [['position',position,3],['normal',normal,3],['uv',uv,2],['skinIndex',skinIndex,4],['skinWeight',skinWeight,4]])n.shape.setAttribute(name,new T.Float32BufferAttribute(list,size));
 return n.shape
}
const personShapes=new Map(),personPaint=new Map(),undressed=[];
let personFolds,civilianFaces;
function loadCivilianFaces(){
 civilianFaces=new Image();
 civilianFaces.src='art/civilian-faces.jpg';
 return civilianFaces.decode()
}
function person(x,z,look){
 const own=castModel(look),J=own?.joints||personJoints,root=new T.Group(),figure=new T.Group(),bones=[],arms=[],legs=[];
 root.name='Ranch hand';root.position.set(x,0,z);root.add(figure);scene.add(root);
 figure.scale.setScalar(look.scale||1);
 const joint=(parent,x,y,z=0)=>{const b=new T.Bone();b.position.set(x,y,z);parent.add(b);bones.push(b);return b};
 const body=joint(figure,0,0),torso=joint(body,0,J.torso),head=joint(torso,0,J.head-J.torso,.004);
 const build=personBuilds[look.build||'lean'],across=own?J.shoulder[0]:J.shoulder[0]*build.chest-.004;
 for(const s of [-1,1]){
  const arm=joint(torso,s*across,J.shoulder[1]-J.torso),elbow=joint(arm,0,-J.upper),hand=joint(elbow,0,-J.fore);
  arms.push({arm,elbow,hand});
  const thigh=joint(body,s*J.thigh[0]*.93,J.hip),knee=joint(thigh,0,-J.thigh[1]),ankle=joint(knee,0,-J.shin);
  legs.push({thigh,knee,ankle})
 }
 const p={J,root,figure,body,torso,head,arms,legs,joints:bones,look,pose:(t,moving,mood)=>personPose(p,t,moving,mood)};
 if(!own)headgear(p);p.pose(0,false);
 if(soldierAsset)dressPerson(p);else undressed.push(p);
 return p
}
// Maps and their casts are built before the infantry model has loaded.
function dressPeople(){while(undressed.length)dressPerson(undressed.pop())}
function dressPerson(p){
 const {look,root,figure,joints:bones}=p,kind=look.build||'lean',own=castModel(look);
 const id=civilianPortrait(look),key=kind+id+(look.longBeard?'beard':'');
 if(!own&&!personShapes.has(key))personShapes.set(key,personShape(personBuilds[kind],id,look.longBeard));
 const mat=new T.MeshStandardMaterial({map:own?own.map||null:personCloth(look),roughness:.84,side:own?T.FrontSide:T.DoubleSide,skinning:true});
 if(p.collar)p.collar.material.map=mat.map;
 const mesh=new T.SkinnedMesh(own?castShape(own):personShapes.get(key),mat);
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
 // centre, eye line, half eye spacing, nose width (half), nose base, lips, chin
 [326,212,95,58,335,412,572],
 [950,223,96,54,341,414,552],
 [329,841,105,72,955,1047,1204],
 [950,850,98,55,975,1059,1203]
];
function civilianPortrait(look){
 return look.portrait??(look.longBeard||look.kind==='conductor'?0:look.kind==='pilot'?1:
  look.kind==='dock'?(look.build==='lean'?3:2):look.kind==='driver'||look.build==='stout'?2:look.hair===0x574438?1:3)
}
function faceSections(id){
 const [cx,eye,,,nose,mouth,chin]=civilianHeads[id];
 // Each row follows a feature from the midline to the ear. The outer
 // landmarks climb toward the jaw hinge instead of slicing across the cheek.
 // Source Y, crop radii, centre Y, side Y, width, then depths to the temple.
 return [
  [chin+5,[72,68,90,67], 10,29,34, 87,86,85,83,80,76,69,61,49],
  [chin-23,[117,115,138,107], 18,39,54, 106,106,104,101,95,86,74,56,24],
  [chin-57,[144,150,182,140], 33,50,68, 112,112,109,105,97,85,69,48,7],
  [mouth+39,[165,180,199,168], 48,58,72, 102,103,102,99,94,83,68,45,-2],
  [mouth+15,[170,184,204,174], 59,65,73, 112,112,109,104,97,84,69,46,-5],
  [mouth,[172,185,206,179], 65,71,73, 108,108,106,103,98,85,69,46,-6],
  [mouth-16,[175,186,207,183], 71,77,74, 113,114,110,105,99,86,70,47,-7],
  [nose+18,[182,189,210,191], 88,87,75, 111,110,108,104,99,89,74,48,-8],
  [nose,[186,190,210,194], 95,94,76, 124,116,111,115,102,93,79,52,-9],
  [nose-20,[190,193,212,198], 104,103,78, 137,135,122,114,105,99,86,57,-9],
  [nose-56,[195,195,215,202], 119,116,82, 129,126,110,105,108,106,94,62,-9],
  [eye+40,[200,197,216,205], 132,128,85, 121,117,104,99,100,103,96,65,-9],
  [eye+15,[201,197,216,205], 142,138,84, 116,111,99,97,103,98,89,59,-9],
  [eye,[199,196,215,203], 148,148,83, 113,107,97,98,106,99,85,56,-9],
  [eye-15,[197,194,214,201], 155,155,82, 112,107,99,102,105,99,86,56,-9],
  [eye-24,[197,195,214,200], 159,161,82, 111,108,102,100,99,97,89,57,-9],
  [eye-38,[198,196,215,201], 165,169,83, 116,116,118,118,116,108,96,61,-9],
  [eye-61,[200,198,215,203], 175,180,85, 113,113,113,112,108,102,91,60,-9],
  [eye-117,[203,200,216,206], 201,202,87, 108,108,107,105,102,96,85,58,-8],
  [eye-174,[199,199,208,201], 222,222,83, 97,97,96,94,91,85,77,52,-7],
  [eye-214,[170,174,178,176], 240,239,71, 76,76,75,74,71,66,60,41,-6]
 ].map(([py,radii,y,sideY,width,...depth])=>({cx,py,w:radii[id],y,sideY,width,depth}))
}
// Retarget the trouser and boot islands before joining the tailored upper body.
function personShape(build,id,longBeard){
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
 const strip=(rows,n,vertex,omit,down)=>{
  const start=pos.length/3;
  rows.forEach((row,i)=>{
   for(let j=0;j<=n;j++){
    const t=j/n,a=(t-.25)*Math.PI*2;
    const [x,y,z,u,v,b,next=b,mix=0]=vertex(row,Math.sin(a),Math.cos(a),t);
    pos.push(x,y,z);normal.push(0,0,0);uv.push(u/1024,v/1024);
    skins.push(b,next,0,0);weights.push(1-mix,mix,0,0);
    if(i&&j&&!omit?.(i,j)){
     const k=start+i*(n+1)+j;
     // Rows that run downward wind the other way, or the cloth shades itself.
     if(down)faces.push(k-n-2,k,k-n-1,k-n-2,k-1,k);else faces.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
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
  [1.482,.067,.071],[1.506,.059,.059],[1.535,.057,.061],[1.594,.063,.065]],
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
   },undefined,true);
  easyHand({pos,normal,uv,skins,weights,faces},arm+2,side,new T.Vector3(side*across,J.shoulder[1]-J.upper-J.fore,0))
 }
 // Keep each portrait's eyes, nostrils and lips attached to its own planes.
 const jawStart=pos.length/3;
 const [,eye,spacing,ala]=civilianHeads[id];
 const profile=[
  // skull width, jaw breadth, chin length, nose projection, outer brow rise
  [.99,1.015,3,4,1],[1,1.04,2,0,4],[1.06,1.07,-2,2,6],[.98,.99,3,-2,-3]
 ][id];
 const [breadth,jaw,length,nose,brow]=profile;
 strip(faceSections(id),32,({py,w,y,sideY,width,depth},s,c,t)=>{
  const index=Math.round(t*32)-8,j=Math.abs(index),side=Math.sign(index);
  const v=692+(py-eye+216)*.53,lower=1-smooth((y-34)/91);
  const fullness=Math.max(0,1-Math.abs(y-94)/46);
  const radius=width*breadth*(1+(jaw-1)*lower)+[5,3,3,6][id]*fullness;
  if(j<=8){
   const e=Math.min(spacing/w,.54),a=Math.min(ala/w,e*.67);
   const r=[0,a*.4,a*.7,a,e,e+(1-e)*.35,.815,.95,1][j];
   const orbit=Math.max(0,1-Math.abs(j-4)/2);
   const lid=Math.max(0,1-Math.abs(y-148)/16);
   const arch=Math.max(0,1-Math.abs(y-165)/14);
   const h=y+(sideY-y)*r*r-length*lower*(1-r)
    +lid*(y-148)*.49*(orbit-1)+arch*(r-.35)*brow;
   const cheek=fullness*Math.max(0,1-Math.abs(r-.68)/.36);
   const crease=Math.max(0,1-r/.56)*(y===65?3:0);
   const z=depth[j]+nose*Math.max(0,1-Math.abs(y-112)/39)*Math.max(0,1-r/.3)
    +[4,3,4,6][id]*cheek+[1,2,3,1][id]*lower*Math.sin(Math.PI*r)-crease;
   // Grow the lower jaw rows into whiskers so the cheek and beard share normals.
   if(longBeard&&y<48){
    const drop=(48-y)/38,front=1-r*r;
    return [side*r*(radius+6*drop)/1000,
     J.head+(h-drop*front*(61+4*Math.sin(index*4)))/1000,
     (z+front*drop*(y===10?12:16))/1000,
     690+side*(j===8?252:r*216),v+13*drop,2]
   }
   return [side*r*radius/1000,J.head+h/1000,z/1000,
    690+side*(j<=6?r*216:j===7?217:252),v,2]
  }
  const angle=(j-8)*Math.PI/16,back=Math.sin(angle);
  const nape=1-smooth((sideY-47)/87);
  const rear=105-61*nape-.0033*Math.max(0,sideY-158)**2;
  return [radius*Math.cos(angle)/1000,J.head+(sideY+29*nape*back)/1000,
   (depth[8]-(rear+depth[8])*back)/1000,690+side*(245+25*smooth((sideY-67)/40)),v,2]
 });
 // Round the crown under the hats and close the underside of the jaw.
 const crownStart=pos.length/3-33;
 for(const top of [false,true]){
  const rim=top?crownStart:jawStart;
  const rings=top?[[.74,.254],[.38,.263],[0,.266]]:[[0,.022]];
  let prev=rim;
  for(const [radius,height] of rings){
   const start=pos.length/3;
   for(let i=0;i<=32;i++){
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
  const base=[.084,.084,.089,.083][id];
  strip([[0,.006],[.36,.006],[.54,.012],[.69,.009],[.85,.014],[1,.01],[.7,-.011]],20,
   ([r,h],s,c)=>{
    const up=c*r,out=s*r*side;
    return [side*(base+h+.004*up+.009*out),J.head+.121+.035*up,
     -.006-.019*out*(1+.18*up)-.006*up,400+15*out,955-41*up,2]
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
 // Cross-sections in mm, measured inward from the wrist and down the
 // finger. Align each section to its bend so the pads keep their volume.
 const ring=[[1,0],[.65,.82],[0,1],[-.65,.82],[-1,0],[-.56,-.84],[0,-1],[.56,-.84]];
 const tri=(a,b,c)=>side>0?faces.push(a,b,c):faces.push(a,c,b);
 const loft=rows=>{
  const start=pos.length/3;
  rows.forEach(([x,y,z,w,d,u],i)=>{
   const a=rows[Math.max(0,i-1)],b=rows[Math.min(rows.length-1,i+1)];
   const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);
   ring.forEach(([q,r],j)=>{
    const p=start+i*8+j,k=start+i*8+(j+1)%8;
    pos.push(wrist.x-side*(x+r*d*dy/l)/1000,wrist.y-(y-r*d*dx/l)/1000,wrist.z+(z+q*w)/1000);
    normal.push(0,0,0);uv.push(u/1024,(310+11*r)/1024);
    skins.push(id,0,0,0);weights.push(1,0,0,0);
    if(i){tri(p-8,k-8,k);tri(p-8,k,p)}
   })
  });
  const end=pos.length/3-8;
  for(let i=1;i<7;i++)tri(end,end+i,end+i+1)
 };
 // Heel, thumb mound, metacarpals, and the web behind the knuckles.
 loft([[0,-17,0,31,28,580],[0,4,0,32,24,600],[1,24,1,36,22,622],
  [0,48,2,40,19,652],[-2,68,2,42,16,686],[-2,80,3,40,13,703],[0,89,5,34,7,710]]);
 // Offset the knuckles in an arc. The little finger curls in the most.
 for(const [z,y,length,size,curl,spread] of [[31,74,81,1,.25,4],[11,76,88,1,.33,1],
  [-10,74,81,.97,.42,-2],[-29,70,67,.85,.53,-5]]){
  let x=-2,h=y;
  const rows=[];
  for(const [t,segment,radius,angle,u] of [[0,0,12,0,728],[.16,.16,11,.36,753],
   [.44,.28,9,.45,783],[.49,.05,10,.9,798],[.74,.25,8,1.46,829],
   [.8,.06,8.6,1.96,840],[.94,.14,7.5,2.25,870],[1,.06,4,2.25,883]]){
   x+=length*segment*Math.sin(angle*curl);h+=length*segment*Math.cos(angle*curl);
   rows.push([x,h,z+t*spread,radius*size,radius*size*1.05,u])
  }
  loft(rows)
 }
 loft([[2,16,17,15,15,613],[7,34,28,19,17,646],[13,48,37,15,15,720],
  [19,59,46,12,13,756],[24,72,52,11,11,800],[30,81,53,10,10,841],
  [37,88,53,8,9,870],[40,91,52,5,5,883]])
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
  const k=new T.Color(color).multiplyScalar(1.34),over=look.portrait===undefined?1:Math.max(1,k.r,k.g,k.b);
  k.multiplyScalar(1/over);
  c.fillStyle='rgb('+[k.r,k.g,k.b].map(v=>Math.min(255,Math.round(v*255))).join()+')';c.fillRect(x,y,w,h);
  c.globalCompositeOperation='multiply';c.globalAlpha=1-Math.min(.45,(over-1)*1.3);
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
 }else if(look.jumper){
  // Pullover jumper: a deep V, a square flap down the back and white piping.
  const flap=hex(look.jumper),white='#f6f3e8';
  const front2=s=>{c.moveTo(front+s*70,0);c.lineTo(front+s*17,0);c.lineTo(front,96);c.lineTo(front+s*6,104);c.quadraticCurveTo(front+s*62,62,front+s*70,0)};
  c.fillStyle='#f3efe4';c.beginPath();c.moveTo(front-18,0);c.lineTo(front+18,0);c.lineTo(front,94);c.fill();
  line([[front-15,20],[front+15,20]],flap,5);
  for(const s of [-1,1]){
   cloth(0,0,300,120,look.jumper,()=>{front2(s);c.closePath()},.5);
   for(const k of [6,12])line([[front+s*(68-k),0],[front+s*(60-k),44],[front+s*(14-k*.4),92-k*.4]],white,1.8);
   line([[front+s*70,0],[front+s*62,48],[front+s*6,105]],'#0007',3)
  }
  cloth(0,0,558,100,look.jumper,()=>{c.rect(back-70,0,140,82)},.5);
  line([[back-71,0],[back-71,84],[back+71,84],[back+71,0]],'#0008',4);
  for(const k of [7,14])line([[back-70+k,0],[back-70+k,82-k],[back+70-k,82-k],[back+70-k,0]],white,2);
  // Black silk, knotted below the V.
  strap([[front-20,84],[front,101],[front+20,84]],0x1b1a20,11);
  strap([[front-3,104],[front-12,152]],0x1b1a20,12);strap([[front+3,104],[front+13,148]],0x1b1a20,12);
  c.fillStyle='#2a2932';c.beginPath();c.ellipse(front,103,10,8,0,0,7);c.fill();
  seam([[front+38,120],[front+78,120],[front+78,124]]);
  line([[0,waist-6],[558,waist-6]],'#0006',4)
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
 if(look.kind!=='pilot'&&!look.jumper){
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
  for(const [k,a] of [[0,.05],[.25,.02],[.55,.27],[.8,.16],[1,.05]])gradient.addColorStop(k,'rgba(20,12,6,'+a*.6+')');
  c.fillStyle=gradient;c.fillRect(x,328,328,end-334);
  if(look.check)for(let i=0;i<328;i+=17){c.fillStyle=hex(look.check)+'55';c.fillRect(x+i,328,7,end-340);if(i<end-340)c.fillRect(x,328+i,328,7)}
  line([[x,352],[x+328,352]],'#0002',2);
  if(look.rate){
   // Petty officer's crow and chevrons, facing out on each upper arm.
   const at=x+(x?82:246),y=404,ink=look.jumper?'#1f2f55':'#20304f',red='#c23a2a';
   c.fillStyle=ink;c.beginPath();c.moveTo(at-22,y-26);c.lineTo(at+22,y-26);c.lineTo(at+22,y+18);c.lineTo(at,y+31);c.lineTo(at-22,y+18);c.closePath();c.fill();
   c.fillStyle='#f4f0e2';c.beginPath();c.moveTo(at-18,y-20);c.quadraticCurveTo(at-6,y-20,at,y-13);c.quadraticCurveTo(at+6,y-20,at+18,y-20);c.quadraticCurveTo(at+12,y-8,at+3,y-7);c.lineTo(at,y-2);c.lineTo(at-3,y-7);c.quadraticCurveTo(at-12,y-8,at-18,y-20);c.fill();
   for(let i=0;i<look.rate;i++)line([[at-16,y+1+i*8],[at,y+10+i*8],[at+16,y+1+i*8]],red,4.5)
  }
  if(look.jumper&&long)for(const y of [598,610,622])line([[x,y],[x+328,y]],hex(look.jumper),4);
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
 const flesh=new T.Color([0xe5a478,0xecac7e,0xe8a473,0xf0b48a][id]).multiply(new T.Color(skin));
 const tone=k=>'#'+flesh.clone().multiplyScalar(k).getHexString();
 c.fillStyle=hex(hair);c.fillRect(372,680,652,344);
 c.save();c.filter='brightness(127%) saturate(86%)';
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
 // Soften painted age lines at atlas creation. Keep the brow, eye,
 // nostril and lip boundaries sharp so they still read at game scale.
 const wash=document.createElement('canvas');wash.width=38;wash.height=32;
 const brush=wash.getContext('2d');brush.imageSmoothingQuality='high';
 brush.drawImage(canvas,486,704,408,294,0,0,38,32);
 brush.globalCompositeOperation='source-atop';brush.fillStyle='#eaa77738';brush.fillRect(0,0,38,32);
 brush.globalCompositeOperation='destination-out';
 brush.scale(38/408,32/294);brush.translate(-486,-704);
 function keep(x,y,w,h){
  brush.save();brush.translate(x,y);brush.scale(w,h);
  const g=brush.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,'#000');g.addColorStop(.5,'#000');g.addColorStop(1,'#0000');
  brush.fillStyle=g;brush.fillRect(-1,-1,2,2);brush.restore()
 }
 for(const s of [-1,1])keep(690+s*103,796,91,31);
 keep(690,854,62,40);keep(690,910,114,25);
 c.save();c.globalAlpha=[.54,.72,.8,.83][id];c.drawImage(wash,486,704,408,294);c.restore();
 // The front view supplies very few pixels at grazing angles. Carry
 // a swatch from each cheek around the side, under the sideburns.
 for(const s of [-1,1]){
  c.save();c.filter='brightness(122%) saturate(87%)';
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
 c.save();c.filter='brightness(117%) saturate(88%)';
 c.drawImage(civilianFaces,ex,ey,ew,eh,382,909,36,92);c.restore();
 tint(382,909,36,92,skin);
 if(look.longBeard){
  // Feather the whiskers into the cheeks and keep the lips visible.
  wash.width=432;wash.height=160;
  brush.drawImage(civilianFaces,211,483,224,81,0,0,432,160);
  brush.fillStyle='#c8beab40';brush.fillRect(0,0,432,160);
  brush.globalCompositeOperation='destination-out';
  for(let x=-216;x<216;x++){
   const edge=74-76*(x/216)**2+3*Math.sin(x*2.6);
   const fade=brush.createLinearGradient(0,edge-23,0,edge+22);
   fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');
   brush.fillStyle=fade;brush.fillRect(x+216,0,1,160)
  }
  const sides=brush.createLinearGradient(0,0,432,0);
  for(const stop of [0,.11,.89,1])sides.addColorStop(stop,stop===0||stop===1?'#000':'#0000');
  brush.fillStyle=sides;brush.fillRect(0,0,432,160);
  c.drawImage(wash,474,858)
 }
 // Neutral fabric grain for the folded collar. Its vertex colors supply the dye.
 c.fillStyle='#ffffff';c.fillRect(904,0,116,180);
 c.save();c.globalAlpha=.34;c.drawImage(personFolds.soft,904,0,116,180);c.restore();
 // Use one continuous skin swatch, with only a little of the portrait grain.
 c.fillStyle=tone(.94);c.fillRect(566,185,450,107);
 c.save();c.globalAlpha=.27;
 c.drawImage(canvas,739,846,92,50,566,185,450,107);
 c.restore();
 const shadow=c.createLinearGradient(0,194,0,284);
 for(const [k,a] of [[0,.45],[.27,.31],[.47,.13],[.68,.06],[1,.28]])shadow.addColorStop(k,'rgba(47,15,6,'+a+')');
 c.fillStyle=shadow;c.fillRect(566,185,450,107);
 for(const s of [-1,1]){
  line([[683+s*79,208],[683+s*47,235],[683+s*17,265]],'#45170432',11);
  line([[683+s*75,208],[683+s*42,235],[683+s*13,265]],'#ffcf9326',7)
 }
 // Longitudinal hand UV strip. The back of each terminal joint
 // samples the nail, while the opposite side picks up the pad creases.
 c.fillStyle=tone(.97);c.fillRect(568,294,328,32);
 c.save();c.globalAlpha=.19;c.drawImage(civilianFaces,cx+86,eye+49,66,55,568,294,328,32);c.restore();
 const palm=c.createLinearGradient(0,294,0,326);
 palm.addColorStop(0,'#ffebd133');palm.addColorStop(.51,'#59260836');palm.addColorStop(1,'#ffceab33');
 c.fillStyle=palm;c.fillRect(568,294,328,32);
 for(const x of [604,793,836]){
  line([[x,314],[x+3,320],[x,323]],'#69311655',2);
  line([[x-4,296],[x,301],[x-2,305]],'#81391a44',2)
 }
 c.fillStyle='#fbe0c375';c.beginPath();c.ellipse(861,299,13,3.5,0,0,Math.PI*2);c.fill();
 if(look.sleeve!=='long'){
  c.fillStyle=tone(.97);c.fillRect(0,542,656,135);
  c.save();c.globalAlpha=.18;
  for(const x of [0,329])c.drawImage(civilianFaces,cx+86,eye+49,66,55,x,542,328,135);
  c.restore();
  for(const x of [0,329])line([[x,543],[x+326,543]],'#7b391d88',4)
 }
 // Bare wrist under a long cuff.
 else{c.fillStyle=tone(.86);c.fillRect(0,656,656,22)}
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
 const hair=look.hair,ranchHat=look.hat==='straw'||look.hat==='felt',b=ranchHat?.2:.222;
 // Tuck the hair under the hat, leaving the nape to the head mesh.
 turned([[.148,.08,.074,-.022],[.187,.092,.085,-.016],[b,.096,.096,-.008],[b+.02,.09,.089,-.004]],hair);
 if(ranchHat){
  const c=look.hatColor||0xe0b064,rim=dark(c,.62),felt=look.hat==='felt';
  turned([[b+.002,.079,.086],[b-.009,.094,.106,0,dark(c,.55)],[b-.004,.108,.119],[b-.012,.17,.176,0,dark(c,.8)],[b+.016,.213,.205,.004,rim],[b+.022,.213,.205,.004,rim],[b+.004,.168,.176,0,dark(c,.92)],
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
 }else if(look.hat==='dixie'){
  // White canvas cup, its brim turned straight up around the crown.
  const c=0xf4f1e6,shade=0xc9c6bb;
  const cup=turned([[b-.018,.108,.118,-.004,shade],[b-.022,.117,.128,-.004,0xdedbd0],[b+.006,.123,.135,-.004],[b+.036,.128,.140,-.004],[b+.040,.125,.137,-.004],[b+.037,.119,.130,-.004,shade],[b+.018,.110,.121,-.004,0xa7a49a],
   [b+.026,.108,.119,-.004,shade],[b+.050,.097,.108,-.004],[b+.062,.070,.080,-.004],[b+.066,.001,.001,-.004]],c,24);
  const rows=turned([[b+.012,.1255,.1375,-.004],[b+.0145,.1262,.1382,-.004]],shade,24);
  turned([[b+.024,.1275,.1395,-.004],[b+.0265,.128,.140,-.004]],shade,24);
  // Worn a little forward and to one side.
  for(const m of g.children)if(m!==g.children[0]){m.rotation.x=.10;m.rotation.z=-.08;m.position.set(.018,.003,-.020)}
 }else if(look.hat==='steel'){
  // Grey battle helmet with a rolled rim and chin strap.
  const c=look.hatColor,rim=dark(c,.6);
  const shell=turned([[b-.036,.118,.13,-.004,rim],[b-.040,.136,.155,.002,rim],[b-.034,.138,.158,.002],[b-.016,.127,.144,0],[b+.030,.122,.136,-.002],[b+.075,.103,.116,-.004],[b+.105,.066,.076,-.004],[b+.116,.001,.001,-.004]],c,24);
  const v=shell.geometry.attributes.position;
  for(let i=0;i<v.count;i++){const back=clamp((-v.getZ(i)-.02)/.12,0,1),low=clamp((b+.02-v.getY(i))/.05,0,1);v.setY(i,v.getY(i)-.020*back*low)}
  shell.geometry.computeVertexNormals();
  const web=sculpt(9);
  for(const s of [-1,1]){
   web.bar([s*.112,b-.03,.02],[s*.094,.075,.052],.010,0x5a4a30);web.bar([s*.094,.075,.052],[s*.05,.012,.088],.010,0x5a4a30);
   web.geo(sceneryBall,s*.112,b-.026,.022,.012,.012,.012,0xb8b09a)
  }
  web.bar([-.05,.012,.088],[.05,.012,.088],.010,0x5a4a30);
  web.mesh(g)
 }else if(look.hat==='flat'){
  const c=look.hatColor||0x6a5a48;
  turned([[b-.01,.109,.119],[b+.014,.113,.126,.002],[b+.04,.127,.15,.014],[b+.062,.118,.142,.016],[b+.076,.07,.09,.012],[b+.079,.001,.001,.01]],c,22);
  const peak=prop(0,.142,b+.004,.17,.1,.018,dark(c,.8),ball,g);peak.rotation.x=.22
 }
 if(!look.scarf){
  const pilot=look.kind==='pilot',cloth=pilot?0xf1eee1:look.jumper||look.shirt;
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
 if(look.kapok){
  // Padded life jacket: four stitched cells a side, tied at the front.
  const vest=sculpt(41),c=look.kapok,trim=dark(c,.7),quilt=[];
  // Full rows wrap the ribs. The two top rows leave the armholes open.
  for(let i=0;i<5;i++)for(const [f,out] of [[.04,-.012],[.25,.006],[.5,.012],[.75,.006],[.96,-.012]])quilt.push([.035+(i+f)*.055,.204-i*.004+out,.172+out-(i===4?.004:0),.006,f<.1||f>.9?trim:i%2?dark(c,.95):c]);
  turned([[.035,.18,.155,.006,trim],...quilt,[.31,.17,.142,.004,trim]],c,20,torso).name='Life jacket';
  for(const s of [-1,1]){
   for(const [y,z,w,h] of [[.335,.125,.10,.062],[.385,.098,.085,.056],[.335,-.128,.12,.062],[.385,-.108,.10,.056]])vest.box(s*(z>0?.092:.068),y,z,w,h,.044,y>.36?dark(c,.95):c,z>0?-.45:.32,s*.2);
   vest.box(s*.102,.424,-.005,.07,.036,.185,c,0,0,-s*.3)
  }
  vest.geo(sceneryBall,0,.437,-.098,.21,.066,.066,dark(c,.95));
  for(const y of [.09,.20,.30]){
   vest.box(0,y,.192,.07,.018,.012,0xe9e2cc);vest.geo(sceneryBall,0,y,.200,.024,.024,.016,0xe9e2cc);
   for(const s of [-1,1])vest.bar([0,y,.202],[s*.020,y-.042,.198],.007,0xe9e2cc)
  }
  vest.mesh(torso)
 }
 if(look.boards){
  // Officer's shoulder boards, collar pins and a row of ribbons.
  const rank=sculpt(59),gold=0xe8b64a;
  for(const s of [-1,1]){
   rank.box(s*.152,.418,.006,.112,.02,.066,0x1c2234,0,0,-s*.36);
   for(let i=0;i<look.boards;i++)rank.box(s*(.176-.016*i),.421+.006*i,.006,.009,.004,.066,gold,0,0,-s*.36)
  }
  for(let i=0;i<3;i++)rank.box(.062+i*.024,.262,.150-i*.006,.022,.013,.008,[0xc23a2a,0x2f58a0,0xe8b64a][i],0,.26);
  rank.mesh(torso).position.y=.008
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
// Civilians move on the infantry stride, and walk on its walking one. The step follows
// the ground they cover, so a planted shoe stays put. The hips turn, tip and slide over
// the standing leg, the shoulders turn the other way, and the knees are solved from
// where each ankle goes.
function personRun(p,dt){
 const {body,torso,head,arms,legs}=p,J=p.J,at=p.root.getWorldPosition(new T.Vector3());
 const speed=p.was&&dt?Math.min(6,Math.hypot(at.x-p.was.x,at.z-p.was.z)/dt):0;
 p.pace+=((speed>.4?speed:2.6)-p.pace)*Math.min(1,dt*8);
 const ease=smooth((2.1-p.pace)/.7),mix=(run,walk)=>run+(walk-run)*ease,stride=clamp(1.1+mix(.4,.26)*p.pace,1.2,2.6),reach=stride/2.5,lift=.4+.6*reach;
 p.step=(p.step+dt*p.pace/stride)%1;
 const w=(p.step+.04)*Math.PI*2,sway=Math.cos(w-mix(.95,1.95)),z=[];
 // The body joint sits on the ground, so turn it about the hips.
 const hips=new T.Vector3(mix(.016,.026)*sway,J.hip-mix(.05,.02)-mix(.026*lift,.016)*Math.cos(2*w-mix(1.9,0)),0);
 body.rotation.set(mix(.06,.02),-.21*mix(reach,.75)*Math.cos(w+.16),-mix(.045,.06)*sway);
 body.position.set(0,-J.hip,0).applyQuaternion(body.quaternion).add(hips);
 const square=body.quaternion.clone().invert();
 for(const [i,{thigh,knee,ankle}] of legs.entries()){
  const s=i?1:-1,phase=p.step+.04+(i?0:.5),[ahead,up,pitch]=strideAt(phase).map((v,k)=>ease?mix(v,strideAt(phase,walkKeys)[k]):v),a=J.thigh[1],b=J.shin;z.push(ahead);
  const to=new T.Vector3(s*(.8*Math.abs(thigh.position.x)+.077*Math.min(.3,up)),J.ankle+up*lift,ahead*reach).sub(hips).applyQuaternion(square);to.x-=thigh.position.x;
  const d=clamp(to.length(),.2,a+b-.004),front=Math.atan2(to.z,Math.hypot(to.x,to.y))+Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1)),bend=Math.PI-Math.acos(clamp((a*a+b*b-d*d)/(2*a*b),-1,1));
  thigh.rotation.set(-front,0,Math.atan2(to.x,-to.y),'YZX');knee.rotation.set(bend,0,0);
  ankle.quaternion.setFromEuler(new T.Euler(pitch*(.35+.65*reach),s*.05,0)).premultiply(body.quaternion.clone().multiply(thigh.quaternion).multiply(knee.quaternion).invert())
 }
 const twist=Math.cos(w-.18),lag=Math.sin(2*w-2.5),roll=Math.cos(w-1.1),lean=mix(.05+.02*p.pace,.02),turn=mix(reach,.7);
 torso.rotation.set(lean+.04*lag,.37*turn*twist,mix(.05,.075)*roll);
 head.rotation.set(-lean*.8-mix(.05,.02)-.035*lag,-.17*turn*twist,-.03*roll);
 for(const [i,{arm,elbow,hand}] of arms.entries()){
  const s=i?1:-1,k=z[1-i]*reach*mix(1.4,.95);
  arm.rotation.set(-k+mix(.12,.04)+.04*lag,0,s*.14);elbow.rotation.set(mix(-1.25,-.38)-mix(.45,.3)*k,0,-s*mix(.12,.04));hand.rotation.set(-.12,0,0)
 }
}
function personPose(p,t,moving,mood){
 const {body,torso,head,arms,legs}=p,J=p.J,parts=[body,torso,head,...arms.flatMap(a=>[a.arm,a.elbow,a.hand]),...legs.flatMap(l=>[l.thigh,l.knee,l.ankle])];
 const dt=clamp(t-(p.at??t),0,.07);p.at=t;p.step??=0;p.pace??=2.6;
 // Ease from the last pose into a new kind of pose.
 const kind=(moving?'run':'still')+(mood||'');
 if(p.kind!==undefined&&p.kind!==kind){p.from=parts.map(b=>b.quaternion.clone());p.fromAt=body.position.clone();p.ease=0}
 p.kind=kind;
 personStance(p,t,moving,mood,dt);
 p.was=p.root.getWorldPosition(p.was||new T.Vector3());
 if(p.from){
  p.ease+=dt/.22;const k=smooth(p.ease);
  parts.forEach((b,i)=>b.quaternion.copy(p.from[i].clone().slerp(b.quaternion,k)));body.position.lerpVectors(p.fromAt,body.position.clone(),k);
  if(p.ease>=1)p.from=null
 }
}
function personStance(p,t,moving,mood,dt){
 const {body,torso,head,arms,legs}=p,J=p.J;
 const seated=mood==='seat',afraid=mood==='fear',breath=Math.sin(t*3.3);
 if(moving)personRun(p,dt);
 else{
 torso.rotation.set(.012+.012*Math.sin(t*2),0,.018*Math.sin(t*1.7));
 head.rotation.set(-.02+.025*Math.sin(t*2),.16*Math.sin(t*1.2),0);
 let hip=0;body.position.set(0,0,0);body.rotation.set(0,0,0);
 for(const [i,{arm,elbow,hand}] of arms.entries()){
  const s=i?1:-1,wave=!!i;
  arm.rotation.set(wave?-1.05:.08,0,s*(wave?.96:.13));
  elbow.rotation.set(wave?-2.11+.24*Math.sin(t*5):-.26,0,wave?.73:0);
  hand.rotation.set(-.12,0,0);
  const {thigh,knee,ankle}=legs[i];
  const lean=afraid?.18:.05,stride=s*.07-lean;
  const bend=2*lean;
  const spread=.075;
  thigh.rotation.set(stride,s*.09,s*spread,'YZX');
  knee.rotation.set(bend,0,0);
  ankle.rotation.set(-stride-bend,s*.12,-s*spread);
  const height=(J.thigh[1]*Math.cos(stride)+J.shin*Math.cos(stride+bend))*Math.cos(spread);
  hip=Math.max(hip,height+J.ankle)
 }
 body.position.y=hip-J.hip
 }
 if(!mood)return;
 if(mood==='climb'){
  // Hand over hand, one foot per rung, timed by height.
  const w=p.root.position.y*Math.PI*2/.46;
  body.position.set(0,0,0);body.rotation.set(0,0,0);torso.rotation.set(.12,.08*Math.sin(w),0);head.rotation.set(-.35,0,0);
  for(const [i,{arm,elbow,hand}] of arms.entries()){
   const k=.5+.5*Math.sin(w+(i?0:Math.PI)),l=legs[i],o=1-k;
   arm.rotation.set(-1.7-.75*k,0,(i?1:-1)*.1);elbow.rotation.set(-1.15+.75*k,0,0);hand.rotation.set(-.2,0,0);
   l.thigh.rotation.set(-.35-.75*o,0,(i?1:-1)*.05,'YZX');l.knee.rotation.set(.5+.85*o,0,0);l.ankle.rotation.set(-.15-.1*o,0,0)
  }
  return
 }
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
 pilot:{model:'courier',kind:'pilot',shirt:0x2a3350,trim:0x232b45,pants:0x2a3350,build:'tidy',sleeve:'long',hat:'pilot',hatColor:0x2a3350,boots:0x4a4648},
 conductor:{model:'conductor',kind:'conductor',shirt:0xd9d3c2,waistcoat:0x2c3a55,pants:0x2f3646,sleeve:'long',hat:'conductor',hatColor:0x2c3a55,build:'portly',beard:.9,pockets:false,boots:0x6a5a54,buttons:0xe0b45c},
 hopper:{model:'hopper',kind:'hopper',shirt:0x71808a,check:0x33404a,pants:0x5a4b3b,sleeve:'long',hat:'knit',hatColor:0x51603f,scarf:0xa94127,beard:1,longBeard:true,boots:0xb49a80},
 driver:{model:'bus',kind:'driver',shirt:0x91a7ac,pants:0x4a4238,hat:'flat',hatColor:0x5d6870,build:'portly',beard:.85,waistcoat:0x6f5237}
};
// Ship's company. Dungarees and whites for the deck, a helmet and life jacket for
// the guns, khaki for the officer.
const navyLooks=[
 {model:'seaman',kind:'sailor',hat:'dixie',shirt:0x7f9dbb,pants:0x2c3a58,belt:0x23262c,build:'lean',hair:0x302523,boots:0x4c4a4c,buttons:0xe9e6db,under:0xf3f0e6,rate:1,portrait:3},
 {model:'signalman',kind:'whites',hat:'dixie',shirt:0xeeeade,pants:0xeeeade,jumper:0x27396b,sleeve:'long',build:'tidy',hair:0x574438,boots:0x3c3a3c,rate:2,portrait:1},
 {model:'guncrew',kind:'guncrew',hat:'steel',hatColor:0x6f7f8c,shirt:0x34476a,pants:0x2b3850,sleeve:'long',kapok:0xb5a67e,build:'lean',hair:0x241d1a,boots:0x4c4a4c,skin:0xb98a70,pockets:false,portrait:3},
 {model:'boatswain',kind:'sailor',hat:'dixie',shirt:0x7f9dbb,pants:0x2c3a58,belt:0x23262c,build:'stout',hair:0x7a5a3a,boots:0x4c4a4c,buttons:0xe9e6db,under:0xf3f0e6,rate:3,portrait:2},
 {model:'quartermaster',kind:'whites',hat:'dixie',shirt:0xeeeade,pants:0xeeeade,jumper:0x27396b,sleeve:'long',build:'tidy',hair:0x241d1a,skin:0x8f6d5a,boots:0x3c3a3c,rate:1,portrait:3},
 {model:'officer',kind:'officer',hat:'conductor',hatColor:0xb59a68,shirt:0xb59a68,pants:0xa88d5c,belt:0x1f1d1c,sleeve:'long',build:'portly',hair:0x9a948a,boots:0x4c3a30,buttons:0x6a5633,under:0x23222a,boards:3,portrait:1}
];
function sailor(x,z,i=0){return person(x,z,navyLooks[i%navyLooks.length])}
// Ranch hands differ in hat, build and whiskers as well as shirt color.
const ranchLooks=[
 {model:'ranch1',hat:'straw',braces:0x5a3524,beard:1,longBeard:true,pants:0x3f4e69},
 {model:'ranch2',hat:'felt',hatColor:0x6d4a31,check:0x2f4b63,pants:0x4d4438,scarf:0xb8402a,beard:.45},
 {model:'ranch3',hat:'straw',hatColor:0xd5a24e,braces:0x2f2a28,build:'stout',pants:0x4b5a70,beard:.8},
 {model:'ranch4',hat:'felt',hatColor:0xb39a72,pants:0x3c4860,scarf:0x3e6d78,skin:0xdbb39c}
];
function ranchHand(x,z,shirt,hair=0xd4cdc1,trade){
 const style=trade?0:hair===0x644436?1:hair===0x897566?2:hair===0x574438?3:0;
 const base=trade==='dock'?{model:hair===0x302523?'dock2':'dock1',kind:'dock',hat:'hard',vest:hair===0x302523?0xff681a:0xd8ea35,pants:0x454b52,sleeve:'long',build:hair===0x302523?'lean':'stout',beard:hair===0x302523?0:.28,skin:hair===0x302523?0xcba28c:0xffffff,boots:0xc9a884}:tradeLooks[trade]||{kind:'ranch',...ranchLooks[style]};
 return person(x,z,{shirt,...base,hair})
}
