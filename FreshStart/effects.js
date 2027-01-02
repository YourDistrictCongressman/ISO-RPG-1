'use strict';
// Stain centres live in bind space, so the original skin weights carry
// the texture through poses. Only wounded soldiers own material copies.
const wounded=new Set();
function stainedMaterial(source,marks,fragment=false){
 const mat=source.clone();
 if(!fragment)mat.userData.marks=marks;
 mat.customProgramCacheKey=()=>fragment?'torn-field':'hit-field';
 mat.onBeforeCompile=shader=>{
  shader.uniforms.hitMarks={value:marks};
  // Soldiers drawn together keep their wounds in front of their bones, in the same picture.
  shader.vertexShader='varying vec3 fabric;\n#ifdef USE_INSTANCING\nvarying float markStart;\n#endif\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n fabric=position;\n#if defined(USE_INSTANCING)&&defined(USE_SKINNING)\nmarkStart=boneStart;\n#endif');
  shader.fragmentShader=`
   varying vec3 fabric;
   #ifdef USE_INSTANCING
   varying float markStart;uniform highp sampler2D boneTexture;
   #else
   uniform vec4 hitMarks[6];
   #endif
   float grain(vec3 p){
    p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
   }
   float mottled(vec3 p){
    vec3 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    vec3 x=vec3(1,0,0),y=x.zxy,z=x.yzx;
    return mix(mix(mix(grain(a),grain(a+x),f.x),mix(grain(a+y),grain(a+x+y),f.x),f.y),
      mix(mix(grain(a+z),grain(a+x+z),f.x),mix(grain(a+y+z),grain(a+x+y+z),f.x),f.y),f.z);
   }
  `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float fleck=mottled(fabric*76.);
   float edge=.64+.55*mottled(fabric*29.)+.28*fleck;
   for(int j=0;j<6;j++){
    #ifdef USE_INSTANCING
    float at=floor(markStart+.5)+float(j);vec4 mark=texture2D(boneTexture,vec2((mod(at,${boneWide}.)+.5)/${boneWide}.,(floor(at/${boneWide}.)+.5)/${boneTall}.));
    #else
    vec4 mark=hitMarks[j];
    #endif
    if(mark.w==0.)continue;
    float d=length(fabric-mark.xyz)/${fragment?'0.19':'0.118'};
    float wet=clamp(mark.w*2.-1.,0.,1.);
    float stain=1.-smoothstep(edge-.31,edge,d);
    stain=max(stain,smoothstep(.76,.89,fleck)*(1.-smoothstep(1.,1.85,d)));
    vec3 ink=mix(vec3(.092,.013,.006),vec3(.38,.004,.007),wet);
    diffuseColor.rgb=mix(diffuseColor.rgb,ink*(.42+fleck),.94*stain*min(mark.w*2.,1.));
   }`);
 };
 return mat
}
function freshMarks(){return Array.from({length:6},()=>new T.Vector4(0,0,0,0))}
function clearStains(u){
 if(!wounded.delete(u))return;
 for(const [m,original] of u.fabrics){m.material.dispose();m.material=original}
 u.fabrics=null;u.stains=null;
 if(u.hp<=0&&!u.shattered)fogObject(u.root)
}
function fadeStains(u){
 if(u.stains)for(const hit of u.stains)hit.treated??=clock
}
function updateStains(){
 for(const u of wounded){
  if(kids||!u.root.parent||u.shattered){clearStains(u);continue}
  let active=false;
  for(const hit of u.stains){
   if(hit.time<0)continue;
   const age=clock-hit.time;
   hit.mark.w=Math.min(1-.5*smooth(age/6),hit.treated==null?1:1-smooth((clock-hit.treated)/1.25));
   if(hit.mark.w>0)active=true
  }
  if(!active)clearStains(u)
 }
}
// Poses vertices of a skinned mesh in world space. It works each bone's matrix out once, because
// three's boneTransform does it again for every vertex and stalled the first bullets that landed.
const posing=new THREE.Matrix4();
function poser(m){
 const {position,skinIndex,skinWeight}=m.geometry.attributes,out=new THREE.Matrix4().multiplyMatrices(m.matrixWorld,m.bindMatrixInverse);
 const bones=m.skeleton.bones.map((b,i)=>posing.multiplyMatrices(out,b.matrixWorld).multiply(m.skeleton.boneInverses[i]).multiply(m.bindMatrix).elements.slice());
 return (i,to)=>{
  const px=position.getX(i),py=position.getY(i),pz=position.getZ(i);let x=0,y=0,z=0;
  for(let k=0;k<4;k++){
   const w=skinWeight.array[i*4+k];if(!w)continue;
   const e=bones[skinIndex.array[i*4+k]];
   x+=w*(e[0]*px+e[4]*py+e[8]*pz+e[12]);y+=w*(e[1]*px+e[5]*py+e[9]*pz+e[13]);z+=w*(e[2]*px+e[6]*py+e[10]*pz+e[14])
  }
  return to.set(x,y,z)
 }
}
// Reuse transformed vertices while locating the closest triangle. The
// collision system returns a point on a simplified infantry hit volume.
const posedPoints=[],surfaceTriangle=new THREE.Triangle();
function markHit(u,impact){
 if(kids||u.dummy||u.tank)return;
 u.root.updateMatrixWorld(true);
 const p=V(0,0),bind=V(0,0);
 let best=Infinity;
 u.model.traverse(m=>{
  if(!m.isSkinnedMesh)return;
  const pos=m.geometry.attributes.position;
  const index=m.geometry.index;
  const pose=poser(m),far=(p,q,r,at,reach)=>Math.min(p,q,r)>at+reach||Math.max(p,q,r)<at-reach;
  for(let i=0;i<pos.count;i++)pose(i,posedPoints[i]??=V(0,0));
  const weights=V(0,0);
  for(let i=0;i<(index?index.count:pos.count);i+=3){
   const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2;
   const A=posedPoints[a],B=posedPoints[b],C=posedPoints[c],reach=Math.sqrt(best);
   if(far(A.x,B.x,C.x,impact.x,reach)||far(A.y,B.y,C.y,impact.y,reach)||far(A.z,B.z,C.z,impact.z,reach))continue;
   surfaceTriangle.a=A;surfaceTriangle.b=B;surfaceTriangle.c=C;
   surfaceTriangle.closestPointToPoint(impact,p);
   const d=p.distanceToSquared(impact);
   if(!(d<best))continue;
   surfaceTriangle.getBarycoord(p,weights);
   if(weights.x<-.001)continue;
   best=d;
   bind.fromBufferAttribute(pos,a).multiplyScalar(weights.x)
    .addScaledVector(p.fromBufferAttribute(pos,b),weights.y)
    .addScaledVector(p.fromBufferAttribute(pos,c),weights.z)
  }
 });
 if(!Number.isFinite(best))return;
 if(!u.stains){
  const marks=freshMarks();
  u.stains=marks.map(mark=>({mark,time:-100}));
  u.fabrics=new Map();wounded.add(u);
  u.model.traverse(m=>{
   if(!m.isSkinnedMesh)return;
   u.fabrics.set(m,m.material);m.material=stainedMaterial(m.material,marks)
  })
 }
 const hit=u.stains.shift();
 hit.mark.set(bind.x,bind.y,bind.z,1);hit.time=clock;hit.treated=null;u.stains.push(hit)
}
// Clip the frozen surface near the joint and close the new rim with a
// recessed, uneven fan. Adjacent triangles share the same rim displacement.
function trimJoint(tris,origin,axis,depth,marks){
 const outside=[],seam=[];
 const offset=p=>p.clone().sub(origin).dot(axis)-depth;
 const cut=(a,b,da,db)=>{
  const k=da/(da-db),p=a.p.clone().lerp(b.p,k);
  const ripple=.009*Math.sin(73*p.x+41*p.y)*Math.cos(58*p.z-23*p.y);
  p.addScaledVector(axis,ripple);
  return {p,uv:a.uv.clone().lerp(b.uv,k)}
 };
 for(let i=0;i<tris.length;i+=3){
  const polygon=[],ends=[];
  for(let j=0;j<3;j++){
   const a=tris[i+j],b=tris[i+(j+1)%3],da=offset(a.p),db=offset(b.p);
   if(da>=0)polygon.push(a);
   if((da>=0)!==(db>=0)){
    const q=cut(a,b,da,db);polygon.push(q);ends.push(q)
   }
  }
  if(ends.length===2)seam.push(...ends);
  for(let j=2;j<polygon.length;j++)outside.push(polygon[0],polygon[j-1],polygon[j])
 }
 if(!seam.length||!outside.length)return tris;
 const center=seam.reduce((sum,v)=>sum.add(v.p),V(0,0)).multiplyScalar(1/seam.length);
 marks.push(center.clone());
 const inset={p:center.addScaledVector(axis,.034),uv:seam[0].uv};
 for(let i=0;i<seam.length;i+=2)outside.push(seam[i+1],seam[i],inset);
 return outside
}
function tearRegion(u,key,tris,marks){
 const joint=name=>u.bones[name].getWorldPosition(V(0,0));
 if(key==='top'||key==='legs'){marks.push(joint('pelvis').lerp(joint('neck'),.22));return tris}
 if(key==='body'){
  for(const name of ['neck','upper_arm.L','upper_arm.R','thigh.L','thigh.R'])marks.push(joint(name));
  return tris
 }
 const side=key.slice(-1);
 const [start,end]=key==='head'?['neck','head']:key.startsWith('arm')?['upper_arm.'+side,'forearm.'+side]:
  key.startsWith('boot')?['shin.'+side,'foot.'+side]:['thigh.'+side,'shin.'+side];
 const a=joint(start),b=joint(end),axis=b.clone().sub(a).normalize();
 tris=trimJoint(tris,a,axis,key==='head'?.025:.054,marks);
 if(key.startsWith('thigh'))tris=trimJoint(tris,b,axis.negate(),.045,marks);
 if(!marks.length)marks.push(a);
 return tris
}
// Freeze the current skinned pose once, then detach rigid regions of the
// uniform. Each triangle keeps its original UVs and faction material.
// A high-and-tight cut in head-bone space. The low rear edge covers
// the original atlas where the helmet was painted into the scalp.
const scalpMaps=new WeakMap();
function uncoveredHead(source){
 if(!source?.image)return source;
 if(scalpMaps.has(source))return scalpMaps.get(source);
 const c=document.createElement('canvas');c.width=c.height=1024;
 const g=c.getContext('2d');g.drawImage(source.image,0,0);
 // Replace the helmet reflections and painted buckle on the face island.
 const brow=g.createLinearGradient(560,0,760,0);
 for(const [t,c] of [[0,'#a65128'],[.28,'#e27e40'],[.5,'#ffa761'],[.72,'#e27e40'],[1,'#a65128']])brow.addColorStop(t,c);
 g.fillStyle='#94603a';g.fillRect(560,0,396,72);
 g.fillStyle=brow;g.fillRect(571,0,178,42);
 g.fillStyle='#b75d2e';for(const x of [568,738])g.fillRect(x,40,16,57);
 // Restore the face below the brow, including the closed-eye variant.
 g.drawImage(source.image,584,42,154,57,584,42,154,57);
 // Blend the painted helmet shadow out of the exposed temples.
 for(const x of [584,738]){
  const fade=g.createLinearGradient(x,0,x+(x<660?30:-30),0);
  fade.addColorStop(0,'#b75d2e');fade.addColorStop(1,'#d77b4100');
  g.fillStyle=fade;g.fillRect(x<660?x:x-30,41,30,31)
 }
 g.fillStyle='#ae552d';g.fillRect(754,54,22,27);
 g.fillStyle='#a04b29';g.fillRect(830,252,17,36);
 const map=source.clone();map.image=c;map.needsUpdate=true;scalpMaps.set(source,map);return map
}
let crewGeometry,crewMaterial;
// The Rifleman's skull is narrower and sits higher than the shared one.
let rifleCrew;
function crewCut(rifle=false,capped=false){
 if(!crewGeometry){
  const p=[],c=[],uv=[],ids=[],n=48;
  // A field barber's cut: clipped close round the sides, short and choppy on top.
  const layers=[
   // half width, depth, back height, front height, colour (mm)
   [81,85,46,138,0x8a5233],[93,95,63,142,0x5a3726],
   [97.5,100,88,146,0x35211a],[100,104,111,150,0x291913],
   [99.5,106,133,158,0x261812],[95,102,153,174,0x261812],
   [85,93,170,187,0x2a1b14],[70,77,183,196,0x2c1d15],
   [48,54,191,200,0x2c1d15],[24,28,195,201,0x2c1d15],
   [0,0,197,199,0x2c1d15]
  ];
  // A point on the clipped hair, `r` rows up and `a` round from the brow.
  const at=(r,a,out)=>{
   const row=Math.min(layers.length-2,Math.floor(r)),k=r-row,[A,B]=[layers[row],layers[row+1]],m=q=>A[q]+(B[q]-A[q])*k,x=Math.sin(a),z=Math.cos(a);
   const rise=(q,b)=>q<5?smooth((z+.68)/1.43):(1+z)/2,y=q=>layers[q][2]+(layers[q][3]-layers[q][2])*rise(q);
   return out.set(x*m(0),y(row)+(y(row+1)-y(row))*k,z*m(1)+3)
  };
  const v=new T.Vector3(),col=new T.Color(),random=sceneryRandom(17);
  layers.forEach((layer,row)=>{
   for(let i=0;i<n;i++){
    const a=i*Math.PI*2/n;at(row,a,v);
    p.push(v.x*.001,v.y*.001,v.z*.001);
    col.setHex(layer[4]).convertSRGBToLinear().multiplyScalar(.93+.14*random());
    c.push(col.r,col.g,col.b);uv.push(i/n*3,row/5);
    const j=row*n+i,b=row*n+(i+1)%n;
    if(row)ids.push(j-n,b-n,j,j,b-n,b)
   }
  });
  // Short locks lie over the top. They fall forward from the crown, no two alike,
  // and break up the line at the brow. A cap covers these.
  const base=ids.length,tone=[0x2b1b13,0x3a271b,0x4a3122,0x33221a,0x553a27];
  const root=new T.Vector3(),tip=new T.Vector3(),mid=new T.Vector3(),up=new T.Vector3(),way=new T.Vector3(),side=new T.Vector3();
  const lock=(r,a,long,wide,lift,sweep,down)=>{
   at(r,a,root);at(Math.min(r+.35,9.9),a,up);
   up.set(root.x/95,(root.y-95)/95,root.z/100).normalize();
   // Hair turns about a whorl at the back of the crown and is brushed forward from there.
   way.set(root.x*.011+sweep,Math.min(0,(root.y-168)*.012),(root.z+42)*.012+.55);if(down)way.set(sweep,-1,-.55);
   way.addScaledVector(up,-up.dot(way)).normalize();side.crossVectors(up,way);
   root.addScaledVector(up,-2.5).addScaledVector(way,-long*.4);
   mid.copy(root).addScaledVector(way,long*.5).addScaledVector(up,lift);
   tip.copy(root).addScaledVector(way,long).addScaledVector(up,lift*.35);
   const from=p.length/3,shade=.86+.28*random();col.setHex(tone[Math.floor(random()*tone.length)]).convertSRGBToLinear();
   const add=(q,out,rise,k)=>{p.push((q.x+side.x*out+up.x*rise)*.001,(q.y+side.y*out+up.y*rise)*.001,(q.z+side.z*out+up.z*rise)*.001);c.push(col.r*k*shade,col.g*k*shade,col.b*k*shade);uv.push(q.x*.01,q.z*.01)};
   add(root,-wide*.7,0,.6);add(root,0,2.6,.8);add(root,wide*.7,0,.6);
   add(mid,-wide,-2.4,.78);add(mid,wide*.15,1.8,1.12);add(mid,wide,-2.4,.86);
   add(tip,0,-1.5,.98);
   for(const [x,y,z] of [[0,1,3],[3,1,4],[1,2,4],[4,2,5],[3,4,6],[4,5,6]])ids.push(from+x,from+y,from+z)
  };
  // Cropped sides for the men in caps.
  for(let k=0;k<110;k++){const a=1.02+(k*.61803%1)*4.24;lock(.5+3.9*((k+.5)/110),a,17+7*random(),3.6+1.6*random(),1.5+1.3*random(),.25*Math.sin(k*2.1),true)}
  const under=ids.length;
  for(let k=0;k<190;k++){
   // Spread evenly from the crown out to where the clipped sides begin.
   const t=Math.sqrt((k+.5)/190),a=k*2.39996,z=Math.cos(a);
   lock(9.7-5.9*t+.4*(random()-.5),a,31+13*random(),5.2+2.4*random(),(3.4+3.6*random())*(1-.35*t*(1-z)*.5),.22*Math.sin(k*1.7)+.10)
  }
  // The fringe: a ragged row, a finger's width long.
  for(let k=0;k<15;k++){const a=(k-7)*.125;lock(4.75+.35*random(),a,20+8*random(),6.6+2*random(),4.4+3*random(),.35*Math.sin(k*2.3)+.6*a)}
  const flat=new T.BufferGeometry();
  flat.setAttribute('position',new T.Float32BufferAttribute(p,3));flat.setAttribute('color',new T.Float32BufferAttribute(c,3));flat.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  flat.setIndex(ids);flat.computeVertexNormals();
  // A cap presses the front flat: no hair stands ahead of its band.
  const tucked=[];for(let i=0;i<under;i+=3){const z=Math.max(...[0,1,2].map(k=>p[ids[i+k]*3+2])),y=Math.max(...[0,1,2].map(k=>p[ids[i+k]*3+1]));if(z<.052&&y<(z>-.03?.118:.150))tucked.push(ids[i],ids[i+1],ids[i+2])}
  cappedCrew=flat.clone();cappedCrew.setIndex(tucked);
  crewGeometry=flat;flat.setIndex(ids.slice(0,base).concat(ids.slice(under)));
  // Clipped hair is stubble, not combed strands: fine flecks that hold no shine.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const g=canvas.getContext('2d');g.fillStyle='#d6d6d6';g.fillRect(0,0,256,256);
  for(let i=0;i<5200;i++){g.fillStyle=['#00000040','#ffffff4d','#2a180c55'][i%3];g.fillRect(256*random(),256*random(),1.3,2.2+3*random())}
  const map=new T.CanvasTexture(canvas);map.wrapS=map.wrapT=T.RepeatWrapping;
  crewMaterial=new T.MeshStandardMaterial({map,vertexColors:true,roughness:1,side:T.DoubleSide})
 }
 if(rifle&&!rifleCrew){
  rifleCrew=crewGeometry.clone().scale(.875,1.0,1.045).translate(0,.010,.007);
  // His painted sides are dark to the nape, so the clipped rows match them.
  const tint=rifleCrew.attributes.color,dark=new T.Color(0x20140e).convertSRGBToLinear();
  for(let i=0;i<48*4;i++)tint.setXYZ(i,dark.r,dark.g,dark.b)
 }
 const hair=new T.Mesh(capped?cappedCrew:rifle?rifleCrew:crewGeometry,crewMaterial);
 hair.name='Crew cut';hair.castShadow=true;return hair
}
let cappedCrew;
const detachHelmets=true;
const fixedHelmet=u=>u.federation||['scout','commander','instructor','butler','bazooka','pilot'].includes(u.role);
function flopStraps(e,dt){
 const inverse=e.m.quaternion.clone().invert();
 for(const strap of e.straps){
  // Rotate from the attachment point. Limit the free end to the ground plane.
  const pivot=strap.position.clone().applyQuaternion(e.m.quaternion).add(e.m.position);
  const dir=strap.userData.dir.clone().applyQuaternion(strap.quaternion).applyQuaternion(e.m.quaternion);
  const out=strap.position.clone().applyQuaternion(e.m.quaternion);
  out.y=0;dir.addScaledVector(out.normalize(),dt*2.2);
  const length=strap.userData.length;
  const limit=clamp((heightAt(pivot.x,pivot.z)+.012-pivot.y)/length,-1,1);
  dir.y-=dt*9;dir.normalize();
  if(dir.y<limit){
   dir.y=0;if(dir.lengthSq()<.001)dir.x=strap.userData.side;
   dir.setLength(Math.sqrt(1-limit*limit));dir.y=limit
  }
  strap.quaternion.setFromUnitVectors(strap.userData.dir,dir.applyQuaternion(inverse))
 }
}
// One mesh where it stands in the world, with every copy in a batch written out.
function unpacked(m){
 if(!m.isInstancedMesh)return m.geometry.clone().applyMatrix4(m.matrixWorld);
 const at=new T.Matrix4(),lists={position:[],normal:[],uv:[]},out=new T.BufferGeometry();
 for(let k=0;k<m.count;k++){m.getMatrixAt(k,at);const g=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(at.premultiply(m.matrixWorld));for(const n in lists)if(g.attributes[n])for(const v of g.attributes[n].array)lists[n].push(v)}
 for(const n in lists)if(lists[n].length)out.setAttribute(n,new T.Float32BufferAttribute(lists[n],n==='uv'?2:3));
 return out
}
// `torn` leaves two pieces, parted at the waist, instead of coming apart at every joint.
// What is inside a soldier pulled in two: a wall of flesh across each half, the end of the spine, the
// last ribs and a few loops of gut. `end` is 1 for the upper half, which opens downward, and -1 for the legs.
// The frame runs up the spine with the belly in front, and the waist is `wide` by `deep`.
function innards(end,wide,deep){
 const s=sculpt(end+7),meat=0x8e1c20,dark=0x4d0c12,fat=0xd98f70,bone=0xe9dcb8,gut=[0xc65a5c,0xb44650,0xd57a70],n=14,ring=(k,y)=>Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n;return new T.Vector3(k*wide*Math.sin(a),end*(y+(i%2?.012:-.008)),k*deep*Math.cos(a))});
 const rows=[[ring(1.02,0),fat],[ring(.86,.006),meat],[ring(.55,.03),dark],[ring(0,.045),dark]];
 for(let i=1;i<rows.length;i++)for(let j=0;j<n;j++){const k=(j+1)%n,a=rows[i-1][0],b=rows[i][0];s.quad(a[j],a[k],b[k],b[j],rows[i-1][1],j%2?1:.86)}
 // The spine, snapped, with marrow showing.
 for(let i=0;i<3;i++){const y=end*(.03-.042*i);s.geo(sceneryRod,0,y,-deep*.55,.05,.03,.046,bone,.05*i,.4*i,0);s.box(0,y,-deep*.55-.03,.018,.02,.04,bone)}
 s.geo(sceneryRod,0,-end*.078,-deep*.55,.026,.014,.026,0x9c2428);
 if(end>0)for(const q of [-1,1])for(let i=0;i<2;i++){const y=.02-.03*i,k=.8-.1*i;s.bar([q*wide*k,y,-deep*.25],[q*wide*(k-.06),y-.018,deep*.32],.022,bone);s.bar([q*wide*(k-.06),y-.018,deep*.32],[q*wide*(k-.3),y-.012,deep*.62],.018,bone)}
 // Loops hang out of the top half and lie heaped in the bottom one.
 const loop=(pts,w,c)=>{for(let i=1;i<pts.length;i++)s.bar(pts[i-1],pts[i],w,c)};
 if(end>0){loop([[-.06,.02,.02],[-.075,-.05,.05],[-.04,-.1,.06],[0,-.07,.055],[.015,.01,.03]],.042,gut[0]);loop([[.05,.02,.03],[.07,-.07,.02],[.055,-.15,.035],[.025,-.17,.05]],.036,gut[1]);loop([[-.01,.02,-.01],[.01,-.05,-.01],[.05,-.045,.05]],.04,gut[2])}
 else for(const [cx,cz,r,y,w,c,t,k] of [[-.3,.12,.46,.012,.05,0,0,9],[.34,-.05,.4,.02,.046,1,1.4,8],[.05,.38,.34,.045,.044,2,2.6,8],[-.08,-.1,.27,.06,.042,0,4,6]]){const p=[];for(let i=0;i<k;i++){const a=t+i*.74,q=r*(1+.24*Math.sin(i*2.3+t));p.push([wide*(cx+q*Math.sin(a)),y+.014*Math.sin(i*2.1+t),deep*(cz+q*Math.cos(a))])}loop(p,w,gut[c])}
 const m=s.mesh(new T.Group());m.name='Innards';return m
}
// A helmet and its straps are stiff, so every copy of one can share a shape and be drawn together.
// The piece sits in a holder, turned the way the bone was.
const stiffShapes=new WeakMap();
function stiffPiece(u,m,key,geo){
 const bone=m.skeleton.bones.find(b=>b.name===(key==='helmet'?'head':key)),source=sameShape(m.geometry);
 if(!bone||bone.matrixWorld.determinant()<=0)return null;
 let kinds=stiffShapes.get(source);if(!kinds)stiffShapes.set(source,kinds={});
 if(!kinds[key]){const g=kinds[key]=geo.clone().applyMatrix4(bone.matrixWorld.clone().invert());g.computeVertexNormals();g.computeBoundingSphere()}
 const mat=(u.fabrics?.get(m)||m.material).clone();
 const piece=new THREE.Mesh(kinds[key],mat),holder=new T.Group();
 bone.matrixWorld.decompose(piece.position,piece.quaternion,piece.scale);
 holder.add(piece);return holder
}
function shiftPiece(o,by){if(o.geometry)o.geometry.translate(-by.x,-by.y,-by.z);else o.children[0].position.sub(by)}
function breakApart(u,helmetOnly=false,grounded=false,torn=false){
 const separate=!torn&&detachHelmets&&!fixedHelmet(u);
 // However somebody dies, their eyes are shut and their hands are empty.
 if(!helmetOnly){closeEyes(u);relaxGrip(u)}
 if(separate&&!grounded)indexHelmet(u);
 u.root.updateMatrixWorld(true);
 const groups=new Map(),waist=[];
 u.model.traverse(m=>{
  if(!m.isSkinnedMesh)return;
  const g=m.geometry,{skinIndex,skinWeight,uv,position}=g.attributes;
  const helmet=separate&&helmetVertices.get(g);
  const labels=[],points=[],indices=new Map(),pose=poser(m),weight=skinWeight.array;
  const regions=m.skeleton.bones.map(({name})=>torn?/pelvis|thigh|shin|foot|toe/.test(name)?'legs':'top':/head|neck|strap/.test(name)?'head':/arm|hand/.test(name)?'arm'+name.slice(-1):/foot|shin/.test(name)?'boot'+name.slice(-1):/thigh/.test(name)?name:'body');
  for(let i=0;i<position.count;i++){
   // The helmet is an island of its own, so when only it comes off the rest can wait.
   if(helmetOnly&&!helmet?.[i]){labels.push('');points.push(null);continue}
   let slot=0;
   for(let k=1;k<4;k++)if(weight[i*4+k]>weight[i*4+slot])slot=k;
   const id=skinIndex.array[i*4+slot],name=m.skeleton.bones[id].name;
   labels.push(helmet?.[i]?(name.startsWith('strap')?name:'helmet'):regions[id]);
   points.push(pose(i,new T.Vector3()));if(torn&&/pelvis|spine/.test(name))waist.push(points[i])
  }
  for(let i=0;i<(g.index?g.index.count:position.count);i+=3){
   const a=g.index?g.index.getX(i):i,b=g.index?g.index.getX(i+1):i+1,c=g.index?g.index.getX(i+2):i+2;
   const key=labels[b]===labels[c]?labels[b]:labels[a];
   if(helmetOnly&&key!=='helmet'&&!key.startsWith('strap'))continue;
   if(!indices.has(key))indices.set(key,[]);
   indices.get(key).push(a,b,c)
  }
  for(const [key,list] of indices){
   const geo=new THREE.BufferGeometry(),xyz=[],coords=[];
   const cuts=[],made=[];
   const vertices=list.map(j=>made[j]??={p:points[j],uv:new T.Vector2().fromBufferAttribute(uv,j)});
   const tris=key==='helmet'||key.startsWith('strap')?vertices:tearRegion(u,key,vertices,cuts);
   for(const v of tris){
    xyz.push(v.p.x,v.p.y,v.p.z);coords.push(v.uv.x,v.uv.y)
   }
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
   geo.computeVertexNormals();
   const stiff=key==='helmet'||key.startsWith('strap')?stiffPiece(u,m,key,geo):null;
   const stains=freshMarks();
   cuts.forEach((p,i)=>stains[i].set(p.x,p.y,p.z,1));
   const mat=stiff?stiff.children[0].material:stainedMaterial(m.material,stains,true);mat.skinning=false;mat.side=T.DoubleSide;mat.emissive.setHex(0);
   if(key==='head'&&separate&&!grounded&&!u.body)mat.map=uncoveredHead(mat.map);
   const chunk=stiff||new THREE.Mesh(geo,mat);geo.computeBoundingSphere();(stiff?.children[0]||chunk).castShadow=geo.boundingSphere.radius>.1;
   if(!groups.has(key))groups.set(key,new T.Group());
   groups.get(key).add(chunk);
   chunk.userData.stains=stains;
   chunk.userData.contact=[...new Set(tris.map(v=>v.p))].map(p=>p.clone())
  }
 });
 if(torn&&waist.length){
  // Fitted to the skin around the waist, whatever he wears and however he is lying.
  const at=n=>u.bones[n].getWorldPosition(new T.Vector3()),low=at('pelvis'),up=at('chest').sub(low).normalize(),right=at('thigh.L').sub(at('thigh.R')),mid=at('spine');right.addScaledVector(up,-right.dot(up)).normalize();
  const front=right.clone().cross(up).normalize(),near=waist.map(p=>p.clone().sub(mid)).filter(p=>Math.abs(p.dot(up))<.1&&p.dot(front)>0),mean=v=>Math.min(.3,near.reduce((n,p)=>n+Math.abs(p.dot(v)),0)/Math.max(1,near.length)*1.5);
  for(const [key,end] of [['top',1],['legs',-1]])if(groups.has(key)){
   const m=innards(end,Math.max(.12,mean(right)),Math.max(.09,mean(front)));
   m.geometry.applyMatrix4(new T.Matrix4().makeBasis(right,up,front).setPosition(mid.clone().addScaledVector(up,end*.03)));
   const pos=m.geometry.attributes.position;m.castShadow=true;m.userData.stains=[];m.userData.contact=Array.from({length:pos.count},(_,i)=>new T.Vector3().fromBufferAttribute(pos,i));m.parent?.remove(m);groups.get(key).add(m)
  }
 }
 // Hats, hair, goggles and the butler's whole head hang on the head bone. They stay on it.
 if(!helmetOnly){
  const key=torn?'top':'head',worn=[];u.bones.head.traverseVisible(m=>{if(m.isMesh&&!m.isSkinnedMesh&&!m.material.transparent)worn.push(m)});
  if(worn.length&&!groups.has(key))groups.set(key,new T.Group());
  for(const m of worn){
   const geometry=unpacked(m),pos=geometry.attributes.position,chunk=new T.Mesh(geometry,m.material);chunk.castShadow=true;
   chunk.userData.stains=[];chunk.userData.contact=Array.from({length:pos.count},(_,i)=>new T.Vector3().fromBufferAttribute(pos,i));groups.get(key).add(chunk)
  }
 }
 if(separate){
  const own=u.slim,hair=crewCut(own);
  if(helmetOnly){
   u.bones.head.add(hair);
   for(const m of indexHelmet(u)){
    if(!u.fabrics?.has(m))m.material=m.material.clone();
    if(!own)m.material.map=uncoveredHead(m.material.map)
   }
  }
  else if(groups.has('head')){
   hair.geometry=hair.geometry.clone().applyMatrix4(u.bones.head.matrixWorld);
   const pos=hair.geometry.attributes.position;
   hair.userData.stains=[];
   hair.userData.contact=Array.from({length:pos.count},(_,i)=>new T.Vector3().fromBufferAttribute(pos,i));
   groups.get('head').add(hair)
  }
 }
 if(helmetOnly)removeHelmet(u);
 else{u.root.visible=false;u.shattered=true;u.settled=true}
 const straps=[];
 for(const [key,group] of groups)if(key.startsWith('strap')){
  groups.delete(key);
  for(const strap of [...group.children]){
   const pts=strap.userData.contact,top=pts.reduce((a,b)=>a.y>b.y?a:b),bottom=pts.reduce((a,b)=>a.y<b.y?a:b);
   const dir=bottom.clone().sub(top);
   shiftPiece(strap,top);
   strap.position.copy(top);strap.userData.length=Math.max(.01,dir.length());
   strap.userData.dir=dir.normalize();strap.userData.side=key.endsWith('L')?1:-1;
   delete strap.userData.contact;straps.push(strap)
  }
 }
 for(const [key,m] of groups){
  const bounds=new THREE.Box3(),contact=[];
  for(const child of m.children)for(const v of child.userData.contact)bounds.expandByPoint(v);
  const center=bounds.getCenter(V(0,0));
  for(const child of m.children){
   shiftPiece(child,center);
   for(const mark of child.userData.stains)if(mark.w){mark.x-=center.x;mark.y-=center.y;mark.z-=center.z}
   for(const v of child.userData.contact)contact.push(v.sub(center));
   delete child.userData.contact
  }
  if(key==='helmet')for(const strap of straps){strap.position.sub(center);m.add(strap)}
  m.position.copy(center);scene.add(m);fogObject(m);
  const a=Math.random()*6.28,s=helmetOnly?.95+Math.random()*.85:(key==='body'?1.1:2.1)+Math.random()*1.6;
  const hat=key==='helmet';
  effects.push({m,region:key,straps:hat?straps:null,v:V(Math.cos(a)*s*(grounded?.52:1),Math.sin(a)*s*(grounded?.52:1),grounded?.85+Math.random()*1.3:helmetOnly?.45+Math.random()*.65:(hat?4:2)+Math.random()*3),spin:V(4+Math.random()*6,Math.random()*8,Math.random()*8-4).multiplyScalar(grounded?.52:1),
   contact,debris:true,station:u.station,ttl:6+Math.random()*2})
 }
}
function breakSnake(s,fallen){
 s.group.visible=false;s.down.broken=true;
 const cuts=[0,9,20,33,43,s.rows];
 for(let i=1;i<cuts.length;i++){
  const lo=cuts[i-1],hi=cuts[i],m=new T.Group();
  const g=cutRings(s.body.geometry,s.n,lo,hi,0x9c3224);
  const skin=new T.Mesh(g,s.body.material);skin.castShadow=true;m.add(skin);
  if(!lo)m.add(s.head.clone());
  if(hi===s.rows)m.add(s.rattle.clone());
  const center=snakePoint(s,Math.floor((lo+hi)/2));
  m.position.copy(center);scene.add(m);fogObject(m);
  for(const child of m.children)child.position.sub(center);
  const contact=[];
  for(let j=lo*s.n;j<(hi+1)*s.n;j++)contact.push(new T.Vector3().fromBufferAttribute(s.pos,j).sub(center));
  if(!lo)contact.push(s.head.position.clone().sub(center).addScaledVector(Y,-.08));
  if(hi===s.rows)contact.push(localPoint(s.rattle,V(0,-.16)).sub(center));
  const a=i*2.4+s.start,speed=fallen?.83:1.68;
  effects.push({m,contact,debris:true,snakePiece:true,snakePen:!!s.pen,ttl:6,
   v:V(Math.sin(a)*speed,Math.cos(a)*speed,speed*(1+.27*(i%3))),spin:V(5,i*2,-6),region:'snake'});
  if(i<cuts.length-1)spray(snakePoint(s,hi),false,.28)
 }
}
function disposePiece(m){
 for(const child of m.children){child.geometry?.dispose();(child.material||child.children[0].material).dispose()}
}
// Find support on the actual rotated skin. A rotated local bounding box
// includes empty corners that can hold a limb visibly above the dirt.
function supportHeight(e,q){
 const {x,z}=e.m.position;
 const r=pieceRotation.makeRotationFromQuaternion(q).elements;
 const hillside=ambush&&z>-54&&z<-34;
 const floor=heightAt(x,z);
 let y=-Infinity;
 for(const p of e.contact){
  const h=hillside?heightAt(x+r[0]*p.x+r[4]*p.y+r[8]*p.z,z+r[2]*p.x+r[6]*p.y+r[10]*p.z):floor;
  y=Math.max(y,h-r[1]*p.x-r[5]*p.y-r[9]*p.z)
 }
 return y
}
const pieceRotation=new THREE.Matrix4();
function settlePiece(e,dt){
 const m=e.m,q=m.quaternion;
 // Roll downhill in small steps until the centre can no longer drop.
 const step=Math.min(e.roll,dt*5);
 let y=supportHeight(e,q),best=null;
 for(const axis of [X,V(0,1)])for(const sign of [-1,1]){
  const trial=new T.Quaternion().setFromAxisAngle(axis,sign*step).multiply(q);
  const h=supportHeight(e,trial);
  if(h<y-.00001){best=trial;y=h}
 }
 if(best)q.copy(best);
 else e.roll=step*.5;
 m.position.y=y;
 if(e.roll<.006)e.rest=true
}
function stepPiece(e,dt){
 const {m,v,spin}=e;
 if(!dt||e.held)return;
 for(const part of m.children)for(const mark of part.userData.stains||[])if(mark.w)mark.w=.5+.5*smooth((e.ttl-1)/5);
 if(e.rest){

  return
 }
 if(e.roll)return settlePiece(e,dt);
 v.y-=13*dt;
 const next=m.position.clone().addScaledVector(v,dt);
 const b=hit(next.x,next.z,.09);
 if(b&&next.y<heightAt(next.x,next.z)+b.h){v.x*=-.32;v.z*=-.32}
 m.position.addScaledVector(v,dt);
 m.rotation.x+=spin.x*dt;m.rotation.y+=spin.y*dt;m.rotation.z+=spin.z*dt;
 const floor=heightAt(m.position.x,m.position.z);
 if(m.position.y>floor+1&&!ambush)return;
 const y=supportHeight(e,m.quaternion);
 if(m.position.y<=y){
  m.position.y=y;v.multiplyScalar(.42);v.y=Math.abs(v.y)*.57;spin.multiplyScalar(.37);
  if(v.length()<.56)e.roll=.16
 }
}
let balloonBase;
function waterBalloon(shell){
 if(!balloonBase){
  const o=balloonBase=new THREE.Group();
  const latex=prop(0,0,0,.92,.92,1.08,0x00baf6,ball,o);
  latex.material=new THREE.MeshPhongMaterial({color:0x008be8,specular:0xd8ffff,shininess:48});
  prop(0,0,.51,.16,.16,.18,0x36dfff,ball,o);
  prop(0,0,.64,.27,.27,.19,0x31ddff,leaf,o).rotation.z=Math.PI;
  prop(-.21,.345,.22,.107,.081,.21,0xd9ffff,ball,o).rotation.z=.4;
  prop(-.09,.43,.14,.078,.077,.084,0xffffff,ball,o)
 }
 const m=balloonBase.clone();
 if(shell){const outer=new THREE.Group();outer.add(m);m.rotation.x=-Math.PI/2;return outer}
 m.scale.setScalar(.195);return m
}
const sprayMaterial=new THREE.MeshBasicMaterial({stencilWrite:true,stencilRef:1,stencilZPass:THREE.ReplaceStencilOp});
const dropShape=new THREE.SphereGeometry(.5,7,5);
function spray(p,water,size,source,station){
 const burst=size>1,n=Math.round((burst?(water?82:104):water?12:10)*smokeScale());
 const m=new THREE.InstancedMesh(dropShape,sprayMaterial,n),particles=[];
 const dir=source?p.clone().sub(source):V(0,0);dir.y=0;dir.normalize();
 const palette=water?[0xfffeef,0x47ddff,0xc6ffff,0x1686fa]:[0x731429,0x9e1c18,0xb12c22,0x5d1016];
 for(let i=0;i<n;i++){
  const a=i*2.4+Math.random()*.45,s=(.42+Math.random()*1.63)*size;
  const v=V(Math.sin(a)*s,Math.cos(a)*s,(burst?2.7+Math.random()*4.6:Math.random()*2.45)).addScaledVector(dir,1.5);
  particles.push({v,r:(.023+Math.random()**2*.057)*size});
  m.setColorAt(i,new T.Color(palette[i%4]).convertSRGBToLinear())
 }
 m.position.copy(p);m.frustumCulled=false;m.renderOrder=1;scene.add(m);
 const blood=!water,life=blood?7:burst?1.1:.44;
 const e={m,particles,blood,life,ttl:life,station};
 effects.push(e);stepSpray(e,0)
}
const droplet=new THREE.Object3D();
function stepSpray(e,dt){
 if(e.dry&&e.ttl>.7)return;
 const t=e.life-e.ttl+dt;
 e.particles.forEach((particle,i)=>{
  const {v,r}=particle;
  if(particle.mark){
   droplet.position.copy(particle.mark);
   droplet.scale.copy(particle.size).multiplyScalar(smooth(e.ttl/.7));
   droplet.quaternion.copy(particle.q);
   droplet.updateMatrix();e.m.setMatrixAt(i,droplet.matrix);return
  }
  const pos=droplet.position.copy(v).multiplyScalar(t);pos.y-=6.5*t*t;
  const h=heightAt(e.m.position.x+pos.x,e.m.position.z+pos.z)-e.m.position.y;
  const w=r*smooth(e.ttl/.25);
  droplet.scale.set(w,w*(1+2.6*Math.exp(-6*t)),w);
  if(pos.y<h)droplet.scale.setScalar(0);
  droplet.quaternion.setFromUnitVectors(Y,V(v.x,v.z,v.y-13*t).normalize());
  if(e.blood&&pos.y<=h){
   const x=e.m.position.x+pos.x,z=e.m.position.z+pos.z;
   const normal=V(heightAt(x-.05,z)-heightAt(x+.05,z),heightAt(x,z-.05)-heightAt(x,z+.05),.1).normalize();
   pos.y=h+.012;
   particle.mark=pos.clone();
   particle.q=droplet.quaternion.setFromUnitVectors(Y,normal).multiply(new T.Quaternion().setFromAxisAngle(Y,Math.atan2(v.x,v.z))).clone();
   particle.size=droplet.scale.set(r*1.3,.012,r*(1.5+Math.random()*1.6)).clone()
  }
  droplet.updateMatrix();e.m.setMatrixAt(i,droplet.matrix)
 });
 if(e.blood)e.dry=e.particles.every(p=>p.mark);
 e.m.instanceMatrix.needsUpdate=true;
 if(e.dry&&!practice)soakIn(e)
}
// Dried drops stay for the whole mission. They all share one batch, because a batch for
// every hit added a hundred draws by the end of a fight. The oldest make room when it is full.
let dried=null;
const washAway=()=>{if(dried)dried.count=dried.next=0};
function soakIn(e){
 if(!dried){
  dried=new THREE.InstancedMesh(dropShape,sprayMaterial,6000);dried.setColorAt(0,new T.Color());
  dried.count=dried.next=0;dried.frustumCulled=false;dried.renderOrder=1;scene.add(dried)
 }
 const {x,y,z}=e.m.position,from=e.m.instanceMatrix.array,size=dried.instanceMatrix.count;
 for(let i=0;i<e.m.count;i++){
  const k=dried.next++%size,to=dried.instanceMatrix.array;
  for(let j=0;j<16;j++)to[k*16+j]=from[i*16+j];
  to[k*16+12]+=x;to[k*16+13]+=y;to[k*16+14]+=z;
  for(let j=0;j<3;j++)dried.instanceColor.array[k*3+j]=e.m.instanceColor.array[i*3+j]
 }
 dried.count=Math.min(dried.next,size);dried.instanceMatrix.needsUpdate=dried.instanceColor.needsUpdate=true;e.ttl=0
}
function balloonBurst(p,station){
 spray(p,true,1.85,null,station);
 const n=112,verts=[],idx=[];
 for(let i=0;i<=n;i++){
  const a=i*2*Math.PI/n,x=Math.sin(a),z=Math.cos(a),r=1+.13*Math.sin(7*a);
  const y=.29+.28*(1+Math.cos(9*a))+.38*Math.pow(Math.abs(Math.sin(6*a)),4);
  verts.push(.47*x,0,.47*z,.62*x,.12*y,.62*z,.71*x,.57*y,.71*z,x*r,y,z*r);
  for(const j of [4*i,4*i+1,4*i+2])if(i<n)idx.push(j,j+1,j+4,j+4,j+1,j+5)
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();
 for(let i=0;i<4;i++){
  const m=new THREE.Mesh(i<2?g:shock,new T.MeshBasicMaterial({color:[0x14b6ff,0xb5faff,0xffffff,0x53dbff][i],transparent:true,depthWrite:false,side:T.DoubleSide}));
  m.position.copy(p);m.position.y+=.05+i*.009;
  if(i>=2)m.rotation.x=-Math.PI/2;else m.rotation.y=i*.36;
  m.scale.setScalar(.001);scene.add(m);
  const life=[.62,.52,.79,1.04][i];effects.push({m,ttl:life,life,water:i,station})
 }
 report('blast',p)
}
function stepWater(e,dt){
 const k=clamp(1-(e.ttl-dt)/e.life,0,1),i=e.water;
 const r=(1-(1-k)**3)*[1.65,1.28,3.3,2.55][i];
 if(i>=2)e.m.scale.setScalar(r);
 else e.m.scale.set(r,Math.sin(Math.PI*Math.sqrt(k))*(i?1.52:1.18),r);
 e.m.material.opacity=(i===0?.72:.58)*(1-k*k)
}
// Crossed flame sheets share their base at the bore. Local +Z is forward
// on the carbine, pistol, machine gun and both recoiling tank barrels.
const muzzlePool=[];
function newFlare(){
 if(!newFlare.mesh){
  const w=128,h=64,rgba=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const t=x/(w-1),v=2*y/(h-1)-1,i=(y*w+x)*4;
   const ripple=.08*Math.sin(t*27+v*9)+.05*Math.sin(t*53-v*19);
   const radius=.13+.8*Math.sin(Math.PI*t**.59)*(1-t)**1.3;
   const edge=Math.abs(v+.03*Math.sin(18*t))/(radius*(1+ripple));
   const heat=clamp(1-.64*edge-.77*t+ripple,0,1);
   const spikes=Math.max(0,1-16*Math.abs(Math.abs(v)-.88*t))*(1-smooth(t*1.65));
   const alpha=(1-smooth(edge*.73))*(1-smooth(t))+.84*spikes;
   rgba.set([255,95+160*smooth(heat*1.65),14+224*smooth((heat-.36)*1.72),255*clamp(alpha,0,1)],i)
  }
  const map=new T.DataTexture(rgba,w,h,T.RGBAFormat);
  map.magFilter=map.minFilter=T.LinearFilter;map.encoding=T.sRGBEncoding;map.needsUpdate=true;
  const p=[],uv=[];
  for(let i=0;i<3;i++){
   const a=i*Math.PI/3;
   for(const [z,r] of [[0,-1],[1,-1],[1,1],[0,-1],[1,1],[0,1]]){
    p.push(r*Math.sin(a),r*Math.cos(a),z*(1-.12*i));uv.push(z,(1+r)/2)
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  newFlare.mesh=new T.Mesh(g,new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  newFlare.mesh.renderOrder=4;newFlare.mesh.name='Muzzle flash'
 }
 const m=newFlare.mesh.clone();m.material=m.material.clone();return m
}
function muzzleFlash(u,tip){
 const m=muzzlePool.pop()||newFlare(),mg=machineGun(u);
 const length=(u.tank?tk(1.98)*(u.kind?.flash||1):mg?.57:sidearm(u)?.29:.44)*(.9+.23*Math.random());
 const radius=length*(u.tank?.26:.32);
 m.rotation.z=Math.random()*Math.PI;
 m.scale.set(radius,radius,length);m.material.opacity=.94;
 tip.add(m);
 const duration=u.tank?.113:mg?.058:.071;
 effects.push({m,station:u.station,flare:true,duration,ttl:duration,length,radius})
}
function fadeFlare(e){
 const k=clamp(e.ttl/e.duration,0,1);
 e.m.scale.set(e.radius*k,e.radius*k,e.length*(.42+.58*k));
 e.m.material.opacity=.94*smooth(k*1.55)
}
function retireEffect(e){
 if(e.step){e.step(e,0,true);return}
 if(e.spill){settleBags(e);return}
 if(e.flare){e.m.parent?.remove(e.m);muzzlePool.push(e.m);return}
 scene.remove(e.m);
 if(e.billow){burstPool.push(e.m);return}
 if(e.bits){e.m.dispose();return}
 if(e.snakePiece)e.m.children[0].geometry.dispose();
 else if(e.debris)disposePiece(e.m);
 if(e.particles)e.m.dispose();
 if(e.water===0)e.m.geometry.dispose();
 if(!e.particles&&(e.water!==undefined||e.life))e.m.material.dispose()
}

// Volumetric-looking bursts from layered, noise-textured billboards. Each
// billow moves in world space so camera rotation preserves the firing axis.
const burstPool=[];
let smokeCredit=0;
function billow(p,v,kind,size,life,opacity,station,delay=0,extra=false){
 // The quality setting thins these out or doubles some up.
 if(!extra){
  smokeCredit+=smokeScale();
  if(smokeCredit<1)return {};
  if(--smokeCredit>=1){smokeCredit--;billow(p.clone().addScalar((Math.random()-.5)*.3*size),v.clone().multiplyScalar(.8+.4*Math.random()),kind,size*.9,life*1.1,opacity*.6,station,delay,true)}
 }
 const m=burstPool.pop()||new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}));
 const hot=kind==='flame'||kind==='jet';
 m.material.map=wispMap(hot?3:2);m.material.rotation=kind==='dust'?(Math.random()-.5)*.29:Math.random()*6.28;
 m.material.opacity=0;m.renderOrder=hot?3:kind==='dust'?1:2;
 m.position.copy(p);m.scale.setScalar(.001);scene.add(m);
 effects.push({m,v,kind,station,size,life,opacity,ttl:life+delay,billow:true,spin:(Math.random()-.5)*(kind==='dust'?.25:2.3)})
 return effects.at(-1)
}
// Fire and smoke out of the squad's sight dim like the ground under them.
function stepBillow(e,dt){
 shapeBillow(e,dt);
 // A smoke screen hides its own middle, so it is never dimmed for being out of sight.
 if(e.kind==='screen'||clearFog||practice||insert||operation?.cinematic)return;
 if(!(clock<e.lookAt)){e.lookAt=clock+.35;e.unseen=!inTeamSight(team(),e.m.position)}
 if(e.unseen)e.m.material.color.multiplyScalar(e.kind==='flame'?.025:.27)
}
function shapeBillow(e,dt){
 const {m,kind,life,size}=e;
 const t=life-e.ttl+dt;
 if(t<=0)return;
 const k=clamp(t/life,0,1),hot=kind==='flame'||kind==='jet',dust=kind==='dust';
 if(kind==='screen'){
  const grow=smooth(t/Math.min(1.2,life*.4));
  m.position.addScaledVector(e.v,dt*Math.exp(-1.8*t));
  m.material.rotation+=dt*e.spin*.09;
  m.scale.setScalar(size*(.16+.84*grow+.05*Math.sin(t*.7+e.spin*3)));
  if(kids)m.material.color.setRGB(.55,.8,.95);else m.material.color.setScalar(e.shade??=.64+.1*Math.random());
  m.material.opacity=e.opacity*smooth(t*5)*smooth((life-t)/Math.min(3.6,life*.6));
  return
 }
 const rise=hot?0:dust?.16:.87;
 m.position.addScaledVector(e.v,dt*Math.exp(-(hot?14:4.2)*t));
 m.position.y+=rise*dt;
 if(hot&&e.wreck){
  m.position.addScaledVector(e.v,dt*(.55+.36*k));
  m.scale.set(size*(.79-.75*k),size*(.68+.58*k),1);
  m.material.rotation=.15*Math.sin(7*t+e.spin);
  m.material.color.setRGB(1.3,.86-.74*k,.29*(1-k)**3);
  m.material.opacity=e.opacity*(1-smooth((k-.3)/.7));
  return
 }
 if(e.wreck)m.position.x+=dt*k*(.83+.22*Math.sin(clock*1.4));
 m.material.rotation+=dt*e.spin;
 const span=size*(hot?.32+.84*(1-(1-k)**4):.20+.80*Math.pow(k,.38));
 m.scale.set(span,span*(dust?.37:hot?.94:1.1),1);
 const color=m.material.color;
 if(hot){
  const heat=kind==='jet'?k*.79:k;
  color.setRGB(kind==='jet'?1.45:1,kind==='jet'?1.3-.73*heat:.84-.8*heat,(kind==='jet'?.95:.42)*(1-heat)**3);
  m.material.opacity=e.opacity*(1-smooth((k-.24)/.76))
 }else{
  if(dust)color.setRGB(.72,.49,.28);
  else color.setRGB(.057+.18*k,.041+.16*k,.039+.15*k);
  m.material.opacity=e.opacity*smooth(k*13)*(1-smooth((k-.21)/.79))
 }
}
function cannonBlast(start,axis,station,scale=1){
 const lateral=Y.clone().cross(axis).normalize();
 for(let i=0;i<9;i++){
  const a=i*2.4,r=i?.32+Math.random()*.45:0;
  const origin=start.clone().addScaledVector(axis,.26+.157*i);
  const v=axis.clone().multiplyScalar(3+1.99*i).addScaledVector(lateral,16*r*Math.sin(a));
  v.y+=16*r*Math.cos(a);
  if(scale<1){origin.lerp(start,1-scale);v.multiplyScalar(scale)}
  billow(origin,v,'jet',scale*(.72+i*.185+Math.random()*.27),.19+Math.random()*.09,.97,station,i*.003)
 }
 const base=start.clone().addScaledVector(axis,1.42);
 base.y=heightAt(base.x,base.z)+.12;
 for(const sign of [-1,1]){
  billow(base,axis.clone().multiplyScalar(4).addScaledVector(lateral,sign*8),'dust',3.85*scale,1.14,.74,station,.04)
 }
}
// Burnt ground under each blast, and soot on a wall a tank shell bursts against. Every mark on the
// map is one instance of one flat square with one small picture, and the oldest gives way to the newest.
let blastMarks=null;
const burns=3;
function burnPicture(){
 // Two burns for the ground and a fainter one for walls, side by side. Everything runs outward
 // from the middle, so a mark can be turned any way round without looking wrong.
 const n=onPhone?256:512,c=document.createElement('canvas');c.width=burns*n;c.height=n;
 const g=c.getContext('2d');
 for(let v=0;v<burns;v++){
  const roll=sceneryRandom([23,91,57][v]),at=(r,a)=>[r*Math.cos(a),r*Math.sin(a)],spread=k=>(roll()-.5)*k,wall=v===2,ink=wall?.6:1;
  g.setTransform(n/256,0,0,n/256,n*(v+.5),n/2);
  g.save();g.beginPath();g.rect(-127,-127,254,254);g.clip();
  const blot=(x,y,r,color,a)=>{const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,`rgba(${color},${a*ink})`);f.addColorStop(.45,`rgba(${color},${a*.55*ink})`);f.addColorStop(1,`rgba(${color},0)`);g.fillStyle=f;g.fillRect(x-r,y-r,2*r,2*r)};
  const ray=(a,from,to,w,dark)=>{
   dark*=ink;
   const f=g.createRadialGradient(0,0,from,0,0,to);f.addColorStop(0,`rgba(12,10,9,${dark})`);f.addColorStop(.4,`rgba(16,13,11,${dark*.6})`);f.addColorStop(1,'rgba(24,18,14,0)');g.fillStyle=f;
   // Several slim layers make the sides of a streak fade as well as its end.
   for(const k of [1,.66,.36]){g.beginPath();g.moveTo(...at(from*.3,a));g.lineTo(...at(to,a-w*k));g.lineTo(...at(to*1.02,a));g.lineTo(...at(to,a+w*k));g.fill()}
  };
  // A thin haze, then soot thrown outward in streaks. They come in bunches, long ones and short ones.
  blot(0,0,78,'26,20,16',.42);
  for(let i=0;i<30;i++)ray(roll()*6.283,6,50+roll()*40,.05+roll()*.08,.12+roll()*.1);
  const bunches=9+v;
  for(let i=0;i<bunches;i++){
   const a=i/bunches*6.283+spread(.5),long=(60+roll()*62)*(.55+.45*Math.abs(Math.cos(a-.5-v)));
   for(let k=0;k<7;k++)ray(a+spread(.34),7,long*(.55+roll()*.5),.012+roll()*.035,.2+roll()*.3)
  }
  for(let i=0;i<44;i++)ray(i/44*6.283+spread(.2),5,20+roll()*26,.03+roll()*.05,.42);
  // The middle is burnt black, with no hard edge.
  blot(0,0,36,'8,6,5',.95);blot(spread(6),spread(6),20,'5,4,4',.95);
  g.restore()
 }
 return c
}
// One flat square for every mark of a kind, each showing one of the pictures that lie side by side.
function markSheet(name,picture,tiles,count){
 const map=new T.CanvasTexture(picture);map.encoding=T.sRGBEncoding;map.anisotropy=onPhone?1:4;
 const flat=new T.PlaneGeometry(1,1),{uv}=flat.attributes;flat.rotateX(-Math.PI/2);for(let i=0;i<4;i++)uv.setX(i,uv.getX(i)/tiles);
 flat.setAttribute('pick',new T.InstancedBufferAttribute(new Float32Array(count),1));
 const look=new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 look.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute float pick;').replace('#include <uv_vertex>','#include <uv_vertex>\nvUv.x+=pick;')};
 const m=new T.InstancedMesh(flat,look,count);
 m.name=name;m.userData.used=0;m.count=1;m.setMatrixAt(0,new T.Matrix4().makeScale(0,0,0));m.receiveShadow=true;m.frustumCulled=false;m.renderOrder=-1;scene.add(m);return m
}
function readyBlastMarks(){if(!blastMarks&&!kids)blastMarks=markSheet('Blast marks',burnPicture(),burns,onPhone?28:70)}
// Lays one mark flat against a surface. The next one always takes the oldest one's place.
function layMark(p,normal,size,wall){
 const m=blastMarks,i=m.userData.used++%m.instanceMatrix.count,{pick}=m.geometry.attributes;
 const turn=new T.Quaternion().setFromUnitVectors(Y,normal).multiply(new T.Quaternion().setFromAxisAngle(Y,Math.random()*6.283));
 pick.setX(i,(wall?2:i%2)/burns);pick.needsUpdate=true;
 m.setMatrixAt(i,new T.Matrix4().compose(p.clone().addScaledVector(normal,.024+.0006*(i%20)),turn,new T.Vector3(size*(.93+Math.random()*.14),1,size*(.93+Math.random()*.14))));
 m.count=Math.min(m.instanceMatrix.count,m.userData.used);m.instanceMatrix.needsUpdate=true
}
function markBlast(p,shell){
 readyBlastMarks();if(!blastMarks)return;
 const x=p.x,z=p.z,y=heightAt(x,z),r=(shell?.875:.625)*(.92+Math.random()*.16),b=hit(x,z,0);
 // Nothing on the water, up a tower, inside a building or on a cliff face.
 if(p.y-y>1.7||b&&!b.wire&&!b.destroyed&&b.h>1.7||operation?.wet?.(x,z))return;
 const e=.7*r,dx=(heightAt(x+e,z)-heightAt(x-e,z))/(2*e),dz=(heightAt(x,z+e)-heightAt(x,z-e))/(2*e);if(Math.hypot(dx,dz)>.75)return;
 // Broken ground would cut through the long streaks, so the mark draws in until it lies flat.
 let size=2.05*r;
 for(;size>1.1*r;size*=.84){let off=0;for(let k=0;k<8;k++){const a=k*.785,u=.8*size*Math.cos(a),w=.8*size*Math.sin(a);off=Math.max(off,Math.abs(heightAt(x+u,z+w)-y-u*dx-w*dz))}if(off<.07)break}
 layMark(new T.Vector3(x,y,z),new T.Vector3(-dx,1,-dz).normalize(),2*size)
}
// Soot on the buildings a tank shell bursts beside. Anything a shell can break is left out.
function charWall(p){
 readyBlastMarks();if(!blastMarks)return;
 const near=blocks.filter(b=>!b.destroyed&&!b.kind&&!b.car&&!b.wire&&!b.natural&&!b.tree&&b.h>1.7&&distanceFromProp(p,b)<1.7);if(!near.length)return;
 const skip=new Set([blastMarks,...units.map(u=>u.root),...shots.map(s=>s.m),...effects.map(e=>e.m)]),ray=new T.Raycaster(),done=[];ray.camera=cam;
 const solid=scene.children.filter(m=>m.visible&&!skip.has(m)),y=Math.max(p.y,heightAt(p.x,p.z)+.75);
 for(const b of near){
  if(done.length>1)break;
  // The collision box says which way the wall is. The mark goes on the wall that is drawn there.
  const from=new T.Vector3(p.x,y,p.z),way=V(clamp(p.x,b.x-b.w/2,b.x+b.w/2)-p.x,clamp(p.z,b.z-b.d/2,b.z+b.d/2)-p.z),gap=way.length();
  if(gap<.02)continue;
  ray.set(from,way.normalize());ray.far=gap+1.2;
  const seen=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
  const face=ray.intersectObjects(solid,true).find(h=>h.object.isMesh&&!h.object.isInstancedMesh&&!h.object.isSkinnedMesh&&h.face&&!h.object.material.transparent&&seen(h.object));if(!face)continue;
  const normal=face.face.normal.clone().transformDirection(face.object.matrixWorld);if(normal.dot(ray.ray.direction)>0)normal.negate();
  if(Math.abs(normal.y)>.3||normal.dot(ray.ray.direction)>-.5||done.some(q=>q.distanceTo(face.point)<1))continue;
  // Draw in from corners, doorways and eaves until the whole mark lies on this wall.
  const across=Y.clone().cross(normal).normalize(),up=normal.clone().cross(across),flat=(u,w)=>{
   const q=face.point.clone().addScaledVector(across,u).addScaledVector(up,w);if(q.y<heightAt(q.x,q.z)+.05)return true;
   // Trim may stick out over the mark, but it must not hang across a recess.
   ray.set(q.addScaledVector(normal,.4),normal.clone().negate());ray.far=.5;return ray.intersectObject(face.object).length>0
  };
  let size=2.2;while(size>.7&&![[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]].every(([u,w])=>flat(u*size*.4,w*size*.4)))size*=.84;
  if(size>.7){layMark(face.point,normal,size,true);done.push(face.point)}
 }
}
// ---- Bullet holes. Everything that doesn't bleed keeps them: armor, walls, crates, drums, cars, trees, the ground.
// They are one batch like the burns above. Each holds on to the part it hit, so it moves, hides and goes with it.
let bulletMarks=null,marksLeft=0;
const holes={metal:0,stone:1,wood:2,cloth:3,gouge:4};
function holePicture(){
 const n=onPhone?64:128,c=document.createElement('canvas');c.width=5*n;c.height=n;
 const g=c.getContext('2d');
 for(let v=0;v<5;v++){
  const roll=sceneryRandom(31+v*7);g.setTransform(n/128,0,0,n/128,n*(v+.5),n/2);
  const blot=(r,...stops)=>{const f=g.createRadialGradient(0,0,0,0,0,r);for(const [k,color] of stops)f.addColorStop(k,color);g.fillStyle=f;g.fillRect(-r,-r,2*r,2*r)};
  // A ragged patch where paint, plaster or bark has come away.
  const chip=(r,rough,color,points=17)=>{g.fillStyle=color;g.beginPath();for(let i=0;i<points;i++){const a=i/points*6.283,k=r*(1-rough*roll());g.lineTo(k*Math.cos(a),k*Math.sin(a))}g.fill()};
  if(v===0){blot(60,[0,'rgba(16,14,13,.75)'],[.6,'rgba(20,17,15,.45)'],[1,'rgba(20,17,15,0)']);chip(38,.25,'#b9b4a8');chip(31,.15,'#6b665f');chip(21,.15,'#0b0a0a')}
  if(v===1){blot(60,[0,'rgba(40,32,26,.5)'],[1,'rgba(40,32,26,0)']);chip(52,.45,'#d8cdb9',13);chip(37,.35,'#8d8070',11);chip(20,.25,'#14110f')}
  if(v===2){for(let i=0;i<15;i++){const a=i*.42+roll()*.3,r=30+28*roll();g.fillStyle=i%2?'#e3bd83':'#c4955a';g.beginPath();g.moveTo(r*Math.cos(a),r*Math.sin(a));g.lineTo(17*Math.cos(a+.3),17*Math.sin(a+.3));g.lineTo(17*Math.cos(a-.3),17*Math.sin(a-.3));g.fill()}chip(24,.2,'#5b3a20');chip(18,.2,'#120c08')}
  if(v===3){blot(56,[0,'rgba(20,14,8,.95)'],[.3,'rgba(30,21,13,.9)'],[.55,'rgba(52,38,24,.5)'],[1,'rgba(60,44,28,0)'])}
  if(v===4){
   blot(63,[0,'rgba(8,7,7,.95)'],[.5,'rgba(14,12,11,.75)'],[1,'rgba(20,17,15,0)']);
   for(let i=0;i<22;i++){const a=i*.2856+roll()*.2,r=36+24*roll();g.strokeStyle=i%3?'#8f8a80':'#d9d3c4';g.lineWidth=1.5+2*roll();g.beginPath();g.moveTo(17*Math.cos(a),17*Math.sin(a));g.lineTo(r*Math.cos(a),r*Math.sin(a));g.stroke()}
   chip(29,.3,'#c9c2b3');chip(23,.2,'#5d4a3c');chip(17,.2,'#060505')
  }
 }
 return c
}
function readyBulletMarks(){
 if(bulletMarks||kids)return;
 const count=onPhone?90:320;bulletMarks=markSheet('Bullet holes',holePicture(),5,count);bulletMarks.userData.list=[]
}
// Opaque things standing where a block is, for walls and buildings that don't keep a list of their own parts.
// Many walls are single planks of a small batch, so those come piece by piece, as in `instances`.
function partsAt(b){
 const y=heightAt(b.x,b.z),space=new T.Box3(new T.Vector3(b.x-b.w/2-.3,y,b.z-b.d/2-.3),new T.Vector3(b.x+b.w/2+.3,y+b.h,b.z+b.d/2+.3)),ball=new T.Sphere(),out=[],pieces=[],at=new T.Matrix4();
 const skip=new Set([...units.map(u=>u.root),...shots.map(s=>s.m),...effects.map(e=>e.m)]);
 const walk=o=>{
  if(skip.has(o)||o.userData.batch)return;
  if(o.isMesh&&!o.isSkinnedMesh&&!o.material.transparent&&(o.castShadow||o.receiveShadow)){
   const shape=o.isInstancedMesh?bareShape(o.geometry):o.geometry;if(!shape.boundingSphere)shape.computeBoundingSphere();
   if(o.isInstancedMesh){if(o.count<400)for(let i=0;i<o.count;i++){o.getMatrixAt(i,at);if(space.intersectsSphere(ball.copy(shape.boundingSphere).applyMatrix4(at).applyMatrix4(o.matrixWorld)))pieces.push({m:o,matrix:at.clone()})}}
   else if(space.intersectsSphere(ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld)))out.push(o)
  }
  for(const c of o.children)walk(c)
 };
 for(const o of scene.children)walk(o);return {out,pieces}
}
const markRay=new THREE.Raycaster(),markCopy=new THREE.Mesh(),markFit=new THREE.Matrix4(),markTurn=new THREE.Matrix3(),bareShapes=new WeakMap();
// A scenery batch's shape carries the bounds of the whole batch. One plant or stone needs its own.
function bareShape(g){
 let own=bareShapes.get(g);if(!own){own=new T.BufferGeometry();Object.assign(own.attributes,g.attributes);own.index=g.index;bareShapes.set(g,own)}
 return own
}
// The surface a round meets near p. `b` is the block or the tank it ran into.
function surfaceAt(p,dir,b,tank){
 const found=[],test=(m,on,own)=>{const n=found.length;hitArmor(markRay,m,found);for(const h of found.slice(n)){h.on=on;h.world=own||on.matrixWorld}};
 markRay.set(p.clone().addScaledVector(dir,-.8),dir);markRay.near=0;markRay.far=tank?2.6:2;markRay.camera=cam;
 const roots=tank?[tank.model]:b.worn?[b.worn]:b.meshes?.length?b.meshes:b.instances?.length?[]:(b.skins??=partsAt(b)).out;
 for(const {m,matrix} of roots===b?.skins?.out?b.skins.pieces:roots.length?[]:b?.instances||[])if(onStage(m)){markCopy.geometry=bareShape(m.geometry);markCopy.material=m.material;markCopy.matrixWorld.multiplyMatrices(m.matrixWorld,matrix);test(markCopy,m,markCopy.matrixWorld.clone())}
 // Wheels and tracks turn, so nothing stays on them.
 const walk=o=>{if(!o.visible)return;if(o.isMesh&&!o.isSkinnedMesh&&!o.material.transparent&&!(tank&&o.isInstancedMesh))test(o,o);for(const c of o.children)walk(c)};
 for(const o of roots)if(onStage(o))b?.skins?.out===roots?test(o,o):walk(o);
 let best=null;for(const h of found)if(h.face&&(!best||h.distance<best.distance))best=h;
 if(!best)return null;
 if(best.instanceId!=null){best.on.getMatrixAt(best.instanceId,markFit);best.world=markFit.premultiply(best.on.matrixWorld)}
 const normal=best.face.normal.clone().applyNormalMatrix(markTurn.getNormalMatrix(best.world)).normalize();if(normal.dot(dir)>0)normal.negate();
 return {on:best.on,point:best.point,normal}
}
function layHole({on,point,normal},look,size,b){
 const m=bulletMarks,{list}=m.userData,i=m.userData.used++%m.instanceMatrix.count,{pick}=m.geometry.attributes;
 // Its own dice, so the marks never change how a fight goes.
 const k=m.userData.used*.618%1,turn=new T.Quaternion().setFromUnitVectors(Y,normal).multiply(new T.Quaternion().setFromAxisAngle(Y,k*6.283));size*=.85+.3*k;
 const local=new T.Matrix4().compose(point.clone().addScaledVector(normal,.014+.0004*(i%20)),turn,new T.Vector3(size,1,size)).premultiply(new T.Matrix4().copy(on.matrixWorld).invert());
 list[i]={on,local,b,at:new T.Matrix4().makeScale(0,0,0),shown:false};
 pick.setX(i,holes[look]/5);pick.needsUpdate=true;m.count=Math.min(m.instanceMatrix.count,m.userData.used)
}
const holeLook={crate:'wood',tree:'wood',sand:'cloth',hay:'cloth',brush:'cloth',fixture:'metal',wreck:'metal',vat:'metal'};
// A round or a rocket that hit cover, a building, the ground or a tank. Finding the surface takes a moment,
// so a step leaves three marks at most, however many guns are firing.
function markRound(s,p,b,tank){
 if(kids||marksLeft<1)return;readyBulletMarks();
 const size=s.rocket?.55:s.pelletOrigin?.11:s.power?.24:.17,dir=s.v.clone().normalize();
 if(b||tank){
  b=b&&(b.owner||b.car||b);marksLeft--;const face=surfaceAt(p,dir,b,tank);
  if(face)layHole(face,tank?s.rocket?'gouge':'metal':holeLook[b.kind]||'stone',tank||!s.rocket?size:.3,b)
 }else if(!s.rocket){
  const e=.15,y=heightAt(p.x,p.z);layHole({on:bulletMarks,point:p.clone().setY(y),normal:new T.Vector3(heightAt(p.x-e,p.z)-heightAt(p.x+e,p.z),2*e,heightAt(p.x,p.z-e)-heightAt(p.x,p.z+e)).normalize()},'cloth',size)
 }
}
// A shell bursts at the end of its arc, on the tank it was fired at.
function markShell(s,p){
 const t=s.volley?.target;if(kids||!t?.tank||t.ground||D(p,t.p)>3)return;
 const dir=t.p.clone().addScaledVector(Y,t.aimHeight??tk(.92)).sub(s.origin).normalize(),a=p.clone().addScaledVector(dir,-3),hit=armorHit(a,p.clone().addScaledVector(dir,3),s.u);
 if(hit?.tank===t){readyBulletMarks();const face=surfaceAt(hit.point,dir,null,t);if(face)layHole(face,'gouge',.7)}
}
// Once a frame, after everything has moved.
function stickMarks(){
 const m=bulletMarks;if(!m)return;let moved=false;
 m.userData.list.forEach((k,i)=>{
  if(k.b?.destroyed)k.gone=true;
  const shown=!k.gone&&(k.on===m||onStage(k.on));if(shown===k.shown&&(!shown||k.at.equals(k.on.matrixWorld)))return;
  k.shown=shown;k.at.copy(k.on.matrixWorld);m.setMatrixAt(i,shown?markFit.multiplyMatrices(k.at,k.local):markFit.makeScale(0,0,0));moved=true
 });
 if(moved)m.instanceMatrix.needsUpdate=true
}
function explosion(p,shell,station){
 markBlast(p,shell);
 const strength=shell?1.24:1,base=groundV(p.x,p.z);
 base.y+=.1;
 const core=base.clone();core.y+=Math.max(.24,(p.y-base.y)*.68);
 for(let i=0;i<10;i++){
  const a=i*2.4,j=Math.sin(a),k=Math.cos(a);
  const lateral=strength*((i<5?5.9:2)+Math.random()*2.9);
  const soot=V(j*lateral,k*lateral,i<5?1.1+Math.random()*1.6:4.1+Math.random()*3);
  billow(base,soot,'soot',strength*(2.24+Math.random()*.9),1.07+Math.random()*.87,.98,station,.009*i);
  if(i<7){
   const v=V(j*6,k*6,3+i*2).multiplyScalar(strength);
   billow(core,v,'flame',strength*(1.06+Math.random()*.67),.28+Math.random()*.2,.86,station,.017*i);
   billow(base,V(j*10,k*10,.24),'dust',strength*2.9,.98+Math.random()*.29,.53,station,.017)
  }
 }
 // Ground ejecta follows independent ballistic arcs in one draw call.
 const n=Math.round((shell?57:38)*smokeScale()),m=new T.InstancedMesh(rock,gritMat,n),bits=[];
 m.position.copy(base);m.frustumCulled=false;scene.add(m);
 for(let i=0;i<n;i++){
  const angle=2.4*i,speed=(.9+Math.random()*4)*strength;
  bits.push({v:V(speed*Math.cos(angle),speed*Math.sin(angle),1+Math.random()*6.5),r:.027+Math.random()**2*.1});
  m.setColorAt(i,new T.Color(i%3?0x483324:0x94603b).convertSRGBToLinear())
 }
 effects.push({m,bits,station,ttl:1.3});
}
const gritMat=new THREE.MeshBasicMaterial();
function stepGrit(e,dt){
 const t=1.3-e.ttl+dt;
 e.bits.forEach(({v,r},i)=>{
  const p=droplet.position.copy(v).multiplyScalar(t);
  p.y-=7.5*t*t;
  const h=heightAt(p.x+e.m.position.x,p.z+e.m.position.z)-e.m.position.y;
  droplet.scale.set(r,.62*r,1.8*r);
  if(p.y<h)droplet.scale.setScalar(0);
  droplet.rotation.set(6*t+i,11*t,4*t+i);
  droplet.updateMatrix();e.m.setMatrixAt(i,droplet.matrix)
 });
 e.m.instanceMatrix.needsUpdate=true
}
// Whoever gives the signal puts up a red star.
let star=null;
function signalFlare(u){
 star={start:clock,x:u.p.x,z:u.p.z,trail:0,m:new T.Mesh(ball,new T.MeshBasicMaterial({color:0xff5a3c}))};star.m.scale.setScalar(.5);scene.add(star.m);
 report('grenade',u.p);face(u,0,1);sparks(V(u.p.x,u.p.z,1.7),14,0xff8a50)
}
function burnStar(){
 if(!star)return;
 const t=clock-star.start,y=1.8+21*(1-Math.exp(-t*1.5))-Math.max(0,t-1.6)*1.1,p=V(star.x+.35*t,star.z-2.2*(1-Math.exp(-t)),y);
 if(t>11||y<1){scene.remove(star.m);star=null;return}
 star.m.position.copy(p);star.m.scale.setScalar(.42+.12*Math.sin(clock*31));
 if(clock>star.trail){star.trail=clock+.09;illuminate(p,0xff4b2e,4.5,30,.2);if(!kids)billow(p,V(.4,0,.3),'soot',.8,1.7,.42)}
}
