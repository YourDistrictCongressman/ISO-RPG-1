'use strict';
// Menu photography map. The five actors come straight from the range roster.
async function convoyMap(){
 const yieldMenu=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 const live=options.has('live');
 for(const m of [...scene.children])if(!m.isLight&&m!==ground&&!trainees.slice(0,5).some(u=>u.root===m))scene.remove(m);
 document.querySelectorAll('body > :not(#world)').forEach(el=>el.style.display='none');
 scene.background=new T.Color(0xffc98e);scene.fog=new T.FogExp2(0xffaf87,.020);
 sun.position.set(-11,9,-1);sun.intensity=1.65;sun.color.setHex(0xffc080);
 const rim=new T.DirectionalLight(0xff9b47,.69);rim.position.set(-7,4,-14);scene.add(rim);
 Object.assign(sun.shadow.camera,{left:-10,right:10,bottom:-12,top:12});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.setScalar(live?2048:4096);
 const [rifle,mg,doc,co,tank]=trainees;
 tank.p.set(.19,0,-1.74);tank.root.rotation.y=-.87;tank.turret.rotation.y= -.095;
 for(const [u,x,z,yaw,step] of [[rifle,-2.21,3.26,-.21,.1],[mg,1.04,3.29,-.89,.55],[doc,2.5,2.48,-.97,.28],[co,-.68,4.54,.26,.48]]){
  u.root.visible=true;u.p.set(x,0,z);u.root.rotation.y=yaw;u.step=step;
  pose(u,null,true,.016);clock+=.25;pose(u,null,true,.016);
  if(live){
   const ready=snapshot(u);
   u.mixer.setTime(.28);
   for(const [b,q] of ready.joints)if(!/^(pelvis|thigh|shin|foot)/.test(b.name))b.quaternion.copy(q);
   u.bones.pelvis.rotateY([.1,-.18,.19,-.12][[rifle,mg,doc,co].indexOf(u)])
  }
  u.bones.head.rotateX(-.22);u.bones.head.rotateY(u===co?-.73:.16)
 }
 co.recovery={};equipCigar(co);co.recovery.lighter.visible=false;co.recovery.ember.visible=true;
 co.recovery.stick.rotation.set(-.04,-.86,0);
 // Paint the insignia in upper-arm bind coordinates, so it deforms with the sleeve.
 const shirt=doc.model.getObjectByName('Infantry_1');
 const arm=doc.bones['upper_arm.L'],index=shirt.skeleton.bones.indexOf(arm);
 const toArm=shirt.skeleton.boneInverses[index].clone().multiply(shirt.bindMatrix);
 const g=shirt.geometry=shirt.geometry.clone(),pos=g.attributes.position;
 const patch=new T.BufferAttribute(new Float32Array(pos.count*3),3);
 const p=V(0,0);
 for(let i=0;i<pos.count;i++){
  p.fromBufferAttribute(pos,i).applyMatrix4(toArm);
  // Only cloth that moves with the arm takes the band, so none of it lands on his ribs.
  let hold=0;for(const k of ['X','Y','Z','W'])if(shirt.skeleton.bones[g.attributes.skinIndex['get'+k](i)].name.endsWith('L'))hold+=g.attributes.skinWeight['get'+k](i);
  patch.setXYZ(i,p.x,p.y-(hold>.25?.155:1.155),p.z)
 }
 g.setAttribute('sleevePoint',patch);
 shirt.material=shirt.material.clone();
 shirt.material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec3 sleevePoint; varying vec3 band;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n band=sleevePoint;');
  shader.fragmentShader='varying vec3 band;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   if(abs(band.y)<.048 && length(band.xz)<.132){
    vec2 xy=abs(band.zy);
    bool crossMark=band.x>.025 && max(xy.x,xy.y)<.044 && min(xy.x,xy.y)<.014;
    diffuseColor.rgb=(crossMark?vec3(.69,.02,.009):vec3(.96,.84,.61))*(.78+.38*diffuseColor.r);
   }`)
 };
 await yieldMenu();
 // Only the portrait map instantiates these high-detail props.
 let state=271;
 const rng=()=>((state=state*16807%2147483647)/2147483647);
 const cream=0xffe4ae,red=0xc53018,teal=0x20968e,glass=0x233447,iron=0x433133,brass=0xe39946;
 const group=(x,z,y=0,parent=scene)=>{
  const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o
 };
 const painted=new Map();
 function canvasMap(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=8;return t
 }
 const patina=canvasMap(256,256,c=>{
  c.fillStyle='#f8ecdc';c.fillRect(0,0,256,256);
  for(let i=0;i<6700;i++){
   const x=rng()*256,y=rng()*256;
   c.fillStyle=i%2?'#805c4036':'#ffffffad';c.fillRect(x,y,rng()*3,.3+rng()*2);
   if(i<160){c.fillStyle='#4c261c35';c.fillRect(x,y,rng()*2,rng()*29)}
  }
 });
 patina.wrapS=patina.wrapT=T.RepeatWrapping;
 function part(parent,x,z,y,w,d,h,color,geo=box){
  const m=prop(x,z,y,w,d,h,color,geo,parent);
  if(!painted.has(color)){
   const mat=m.material.clone();mat.map=patina;mat.roughness=.58;painted.set(color,mat)
  }
  m.material=painted.get(color);return m
 }
 function pipe(parent,pts,r,col){
  const path=new T.CatmullRomCurve3(pts.map(p=>V(...p)));
  return part(parent,0,0,0,1,1,1,col,new T.TubeGeometry(path,pts.length*5,r,8,false))
 }
 function beam(o,a,b,r,c){
  const p=V(...a),q=V(...b),mid=p.clone().lerp(q,.5);
  const m=part(o,mid.x,mid.z,mid.y,r,r,p.distanceTo(q),c);
  m.quaternion.setFromUnitVectors(Y,q.sub(p).normalize());return m
 }
 function rounded(o,x,z,y,w,d,h,r,c){
  const s=new T.Shape();s.moveTo(-w/2+r,-d/2);
  for(const [u,v] of [[1,-1],[1,1],[-1,1],[-1,-1]]){
   const a=u*w/2,b=v*d/2;
   s.lineTo(a-(u!==v?u*r:0),b-(u===v?v*r:0));
   s.quadraticCurveTo(a,b,a-(u===v?u*r:0),b-(u!==v?v*r:0))
  }
  const m=part(o,x,z,y-h/2,1,1,1,c,new T.ExtrudeGeometry(s,{depth:h,bevelSize:.015,bevelThickness:.015,bevelSegments:2}));
  m.rotation.x=-Math.PI/2;return m
 }
 function decal(o,x,z,y,w,h,map){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true}));
  m.position.set(x,y,z);o.add(m);return m
 }
 const badge=canvasMap(256,256,c=>{
  c.fillStyle='#ed3816';c.beginPath();c.arc(128,128,122,0,7);c.fill();
  c.strokeStyle='#ffde89';c.lineWidth=12;c.stroke();
  c.fillStyle='#fff8c8';c.beginPath();
  for(let i=0;i<10;i++){const a=.2*Math.PI*i,r=i%2?44:97;c.lineTo(128+r*Math.sin(a),128-r*Math.cos(a))}c.fill()
 });
 const meter=canvasMap(384,288,c=>{
  c.fillStyle='#fff4c8';c.fillRect(0,0,384,288);c.fillStyle='#2b2423';
  c.font='bold 36px Georgia';c.textAlign='center';c.fillText('REGULAR',192,50);
  c.fillRect(20,68,344,90);c.font='bold 64px monospace';c.fillStyle='#ffefce';c.fillText('0 3 . 7 5',192,136);
  c.fillStyle='#311b10';c.font='bold 30px sans-serif';c.fillText('GALLONS',192,204);
  for(let i=0;i<26;i++)c.fillRect(28+13*i,222,4,i%5?17:38)
 });
 const station=group(2.02,-12.7);station.scale.setScalar(.73);station.rotation.y=-.23;
 const block=(...args)=>part(station,...args);
 rounded(station,0,2,.02,11.8,9.9,.12,.56,0xb7a089);
 for(let i=-5;i<=5;i++)block(i,2,.085,.017,9,.01,0x735346);
 rounded(station,0,0,1.54,10,4,3,.55,teal);
 rounded(station,2.7,0,3.45,4.5,4,1.36,.62,teal);
 for(const [x,y,w] of [[0,3,10],[2.7,4.12,4.5],[-2,2.88,6.5]]){
  const z=x===-2?3.95:0;
  for(const [dy,col,b,h] of [[-.14,cream,.34,.13],[0,red,.42,.105],[.13,cream,.4,.12],[.22,teal,.24,.046]])
   rounded(station,x,z,y+dy,w+b,4+b,h,.55,col)
 }
 // Sunset reflections over recessed window bays.
 const windows=canvasMap(512,384,c=>{
  const g=c.createLinearGradient(0,0,0,384);
  ['#112030','#20414d','#9b5844','#ffc76d','#3e2025'].forEach((v,i)=>g.addColorStop([0,.44,.67,.78,1][i],v));
  c.fillStyle=g;c.fillRect(0,0,512,384);
  c.fillStyle='#221e1f';for(let i=0;i<90;i++)c.fillRect(i*6,268+rng()*29,7,128);
  for(let i=0;i<4;i++){
   c.fillStyle='#ffc35b';c.fillRect(66+i*126,0,3,97);c.fillRect(45+i*126,95,46,11);
   c.fillStyle='#ffe6a8';c.fillRect(50+i*126,105,36,6)
  }
 });
 for(const x of [-2.47,2.52]){
  decal(station,x,2.04,1.58,3.95,1.66,windows);
  for(let j=-2;j<=2;j++)block(x+j*.98,2.09,1.58,.061,.09,1.71,cream);
  for(const y of [.73,1.95,2.41])block(x,2.1,y,4.02,.13,.074,cream);
  block(x,2.16,.63,4.06,.24,.12,red);
  for(let j=-5;j<=5;j++)block(x+j*.36,2.02,.35,.018,.06,.47,0x175c5b)
 }
 block(0,2.08,1.21,.95,.18,2.42,iron);block(0,2.2,1.44,.78,.06,1.45,glass);
 block(.31,2.27,1,.056,.08,.44,brass);decal(station,0,2.25,1.68,.51,.51,badge);
 const sign=canvasMap(896,180,c=>{
  c.font='italic 900 142px Georgia';c.textAlign='center';c.fillStyle='#81301f';c.fillText('Dry Creek',454,145);
  c.fillStyle='#fff1ae';c.fillText('Dry Creek',448,136)
 });
 decal(station,2.7,2.05,3.55,3.54,.73,sign);
 for(const x of [-4.84,.84]){
  block(x,5.45,1.28,.109,.109,2.56,cream,pole);
  for(const y of [.31,2.45])block(x,5.45,y,.22,.22,.31,red,pole)
 }
 rounded(station,-2,5.3,.14,6.24,1.32,.16,.45,cream);
 for(const x of [-3.87,-2,-.13]){
  const o=group(x,5.33,.23,station);
  const p=(...a)=>part(o,...a);
  for(const [y,w,h,c] of [[.08,.87,.14,iron],[.51,.71,.84,red],[.94,.76,.07,cream],[1.28,.79,.64,red],[1.63,.76,.09,cream],[1.71,.64,.075,red]])
   rounded(o,0,0,y,w,w*.78,h,.14,c);
  p(0,.323,1.28,.68,.06,.53,iron);decal(o,0,.358,1.28,.61,.47,meter);
  for(const s of [-1,1])p(.255*s,.277,.55,.029,.04,.72,cream);
  p(0,0,1.85,.15,.15,.27,iron,pole);p(0,0,2.08,.54,.19,.54,cream,ball);
  decal(o,0,.102,2.08,.49,.49,badge);decal(o,0,.29,.56,.38,.38,badge);
  pipe(o,[[.35,.01,1.48],[.59,.07,1.28],[.65,.1,.26],[.53,.16,.16],[.44,.19,.76]],.035,0x221917);
  beam(o,[.45,.19,.68],[.48,.19,1.01],.085,iron);beam(o,[.48,.19,1.01],[.36,.19,1.1],.045,cream)
 }
 for(const x of [-3.9,-1.16])block(x,0,3.5,.16,.76,.64,iron);
 block(-2.54,0,3.91,1.11,1.11,3.17,0x877063,pole).rotation.z=1.57;
 for(const x of [-4.11,-3.34,-1.74,-.97])block(x,0,3.91,1.17,1.17,.067,iron,pole).rotation.z=1.57;
 for(const x of [1.22,4.78,5.49]){
  block(x,2.63,.58,.69,.69,.97,x>5?red:0x894d2c,pole);
  for(const y of [.14,.42,.85,1.07])block(x,2.63,y,.72,.72,.055,iron,pole)
 }
 // Timber braces and the galvanized windpump.
 const mill=group(-4.12,-6.2);mill.rotation.y=.41;
 const wheel=windPump(mill,part,beam,iron,red,cream,brass);
 const tankStand=group(-3.42,-15.9);latticeTower(tankStand,2.42,.78,.67,part,beam,iron);
 for(const [y,r,h,c] of [[2.44,2.24,.14,iron],[3.16,1.8,1.4,0xad6635]])part(tankStand,0,0,y,r,r,h,c,pole);
 for(let i=0;i<32;i++){
  const a=i*Math.PI/16;
  part(tankStand,.9*Math.sin(a),.9*Math.cos(a),3.15,.18,.07,1.37,i%3?0x995930:0xcd8645).rotation.y=a
 }
 for(const y of [2.54,2.84,3.49,3.8])part(tankStand,0,0,y,1.94,1.94,.07,iron,new T.CylinderGeometry(.5,.5,1,32));
 part(tankStand,0,0,4.09,2.25,2.25,.55,0x693a27,new T.ConeGeometry(.5,1,16));
 pipe(tankStand,[[0,.7,3.22],[.84,1,2.95],[.96,.96,1.7],[.96,.96,0]],.057,iron);
 await yieldMenu();
 // A painted sky behind three bands of fully modelled sandstone cliffs.
 scene.background=canvasMap(1536,1536,c=>{
  const sky=c.createLinearGradient(0,0,0,370);
  ['#474c9f','#bc7593','#ff9660','#ffe09c'].forEach((v,i)=>sky.addColorStop(i/3,v));
  c.fillStyle=sky;c.fillRect(0,0,1536,1536);
  // Turbulent cloud edges and backlit undersides.
  const noise=Float32Array.from({length:65536},rng);
  function field(x,y){
   const u=Math.floor(x),v=Math.floor(y),a=smooth(x-u),b=smooth(y-v);
   const row=k=>noise[(u+k*256)&65535]*(1-a)+noise[(u+1+k*256)&65535]*a;
   return row(v)*(1-b)+row(v+1)*b
  }
  function clouds(x,y){
   let sum=0;
   for(let k=1;k<64;k*=2)sum+=field(x*k/172,y*k/53)/k;
   return sum
  }
  const img=c.getImageData(0,0,1536,330);
  for(let y=0;y<330;y++)for(let x=0;x<1536;x++){
   const d=clouds(x,y+x*.056),alpha=smooth((d-1.02)*4)*.76;
   const lit=smooth((1.3-clouds(x-7,y+9+x*.056))*3);
   const i=4*(1536*y+x);
   img.data[i]+=alpha*(218+lit*37-img.data[i]);
   img.data[i+1]+=alpha*(98+lit*99-img.data[i+1]);
   img.data[i+2]+=alpha*(122+lit*15-img.data[i+2])
  }
  c.putImageData(img,0,0);
  const bloom=c.createRadialGradient(53,131,24,53,131,475);
  ['#fffdec','#ffdd85ec','#ff984800'].forEach((v,i)=>bloom.addColorStop([0,.17,1][i],v));
  c.fillStyle=bloom;c.fillRect(0,0,1536,1536)
 });
 // The upper ledge overhangs narrow vertical flutes and broken talus.
 function mesa(x,z,r,h,layer){
  const o=group(x,z),n=26;
  const shades=[[0x8c5466,0xac6974,0x734965],[0xbe563b,0xe98949,0x983e37],[0xc45c2d,0xff9b52,0x9d3922]][layer];
  const shape=Array.from({length:n},(_,i)=>{
   const a=i*Math.PI*2/n,f=.82+rng()*.24;
   return [Math.cos(a)*f,Math.sin(a)*f,(rng()-.5)*.04]
  });
  let last;
  for(const [v,s,k] of [[-.1,1.74,2],[.32,1.2,0],[.4,1.19,1],[.51,.91,0],[.55,.93,2],[.77,.88,0],[.81,.94,1],[.89,.9,2],[.93,1,0],[1,.96,1]]){
   const ring=shape.map(([a,b,j])=>[r*a*s,h*(v+j),r*b*s*.58]);
   if(last){
    const pos=[];
    for(let i=0;i<n;i++){
     const j=(i+1)%n;
     pos.push(...last[i],...ring[i],...ring[j],...last[i],...ring[j],...last[j])
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();
    part(o,0,0,0,1,1,1,shades[k],g)
   }
   last=ring
  }
  for(let i=0;i<19;i++){
   const a=rng()*Math.PI,w=r*(.04+.105*rng()),y=h*(.49+.49*rng());
   part(o,.8*r*Math.cos(a),.51*r*Math.sin(a),y*.46,w*1.2,w,y,shades[i%3],new T.CylinderGeometry(.44,.84,1,5))
  }
 }
 for(let i=-6;i<=6;i++)mesa(i*5,-48,4+2*rng(),1.1+2.8*rng(),0);
 for(const spec of [[-12,-28,4,4.48],[-6,-31,1.9,2.88],[-3,-33,1.46,4.95],[-.56,-30,1.28,5.95],[3.4,-32,1.1,3.74],[9.8,-31,3.2,5.6]])mesa(...spec,1);
 for(const x of [-9,-5,2,8])mesa(x,-22,3.3,1.3+rng(),2);
 // Carry the road shoulders out past the widest menu framing.
 for(const side of [-1,1]){
  mesa(side*17,-27,4.9,side<0?3.25:4.25,1);
  mesa(side*14,-19,3.45,1.48,2);
  mesa(side*23,-30,3.8,5.08,0);
  for(let i=0;i<13;i++){
   const x=side*(4.3+i*1.45),z=-10.8-i*.34,h=.94+.12*rng();
   part(scene,x,z,h/2,.126,.128,h,0x72442d).rotation.z=(rng()-.5)*.12;
   for(const y of [.36,.71])if(i!==4||y<.5)beam(scene,[x,z,y],[x+side*1.45,z-.34,y-.033],.081,0xa66a42)
  }
 }
 // Old telephone line following the cut to the west.
 for(let i=0;i<5;i++){
  const x=-6.3-i*3.35,z=-8-i*3.05;
  part(scene,x,z,1.97,.14,.14,3.94,0x5c372a,pole);
  part(scene,x,z,3.6,1.36,.085,.092,0x73422c);
  for(const dx of [-.48,.48]){
   part(scene,x+dx,z,3.72,.088,.088,.17,0x507475,pole);
   if(i<4)pipe(scene,[[x+dx,z,3.8],[x+dx-1.67,z-1.52,3.29],[x+dx-3.35,z-3.05,3.8]],.014,iron)
  }
 }
 const motel=group(6.64,-8.65);motel.rotation.y=-.38;
 for(const x of [-.78,.78])part(motel,x,0,1.16,.117,.13,2.32,0x754835);
 part(motel,0,0,2.09,2.55,.15,1.19,teal);
 decal(motel,0,.079,2.09,2.48,1.13,canvasMap(640,288,c=>{
  c.fillStyle='#214e50';c.fillRect(0,0,640,288);
  c.strokeStyle='#ffd68d';c.lineWidth=8;c.strokeRect(9,9,622,270);
  c.fillStyle='#ffdba1';c.textAlign='center';c.font='italic bold 63px Georgia';c.fillText('Coyote',320,78);
  c.fillStyle='#ff7245';c.font='bold 121px Impact';c.fillText('M O T E L',320,205);
  c.fillStyle='#ffecb2';c.font='bold 41px Arial';c.fillText('2 MILES   ➜',320,257)
 }));
 await yieldMenu();
 // Close-range sand. Darken the ground beneath each object, then add two
 // sets of tread impressions, scattered shale, seeds and windblown sand.
 const sand=canvasMap(3072,3072,c=>{
  c.fillStyle='#bb6c43';c.fillRect(0,0,3072,3072);
  c.translate(1536,1536);c.scale(96,96);
  function shade(x,z,w,h,col){
   c.save();c.translate(x,z);c.scale(w,h);
   const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,'#75391b00');
   c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
  }
  for(let i=0;i<4700;i++){
   const x=rng()*24-12,z=rng()*24-16,s=.05+rng()**4*1.85;
   shade(x,z,s,s*.69,i%2?'#ffe4a365':'#63261e52')
  }
  c.save();c.translate(.27,-1.4);c.rotate(-.87);
  for(const side of [-1,1]){
   for(let i=-64;i<53;i++){
    const z=i*.154,x=side*1.13+.007*z*z;
    c.fillStyle='#60342038';c.fillRect(x-.31,z,.62,.155);
    c.fillStyle='#582d2079';c.fillRect(x-.28,z,.56,.085);
    c.fillStyle='#ffc57f94';c.fillRect(x-.28,z+.086,.56,.022);
    c.fillStyle='#5d2f2077';c.fillRect(x-.034,z,.068,.13)
   }
  }
  c.restore();
  for(let i=0;i<265000;i++){
   const x=rng()*17-8.5,z=rng()*22-14;
   c.fillStyle=i%2?'#ffebaa7f':'#52221c68';c.fillRect(x,z,.01+rng()**6*.084,.006+rng()*.018)
  }
  for(const side of [-1,1])for(let i=0;i<14;i++)shade(side*(3.4+rng()),6-i,2.7,1.7,'#58172587');
  for(const u of [co,rifle,mg,doc]){
   for(const foot of ['foot.R','foot.L']){
    const p=u.bones[foot].getWorldPosition(V(0,0));
    shade(p.x,p.z+.05,.47,.6,'#44192b9a');shade(p.x,p.z+.05,.23,.34,'#270f18a8')
   }
  }
  shade(.24,-1.4,3.2,2.54,'#381628fc');shade(.3,-1.4,2.55,1.86,'#290e18ff');
  shade(-4.1,-6.2,1.74,1.39,'#441725c0');shade(1,-9,6,3,'#471422f6')
 });
 ground.geometry=new T.PlaneGeometry(32,32);
 ground.material=new T.MeshStandardMaterial({map:sand,roughness:1,bumpMap:sand,bumpScale:.026});
 part(scene,0,0,-.084,105,105,.1,0xb5673a);
 await yieldMenu();
 // Batch the desert vegetation by mesh type.
 dressRange(({add,roll,cactus})=>{
  const disc=new T.SphereGeometry(.5,14,10),bud=new T.SphereGeometry(.5,6,4);
  const stalk=new T.CylinderGeometry(.43,.5,1,16);
  function bloom(x,z,y,size,pink){
   for(let i=0;i<7;i++){
    const a=i*.898;
    add(bud,pink?(i%2?0xff2163:0xd50544):i%2?0xffda36:0xff940e,x+size*.27*Math.sin(a),z+size*.27*Math.cos(a),y,size*.37,size*.36,size*.8,.84*Math.cos(a),0,-.84*Math.sin(a))
   }
   add(bud,0xffce29,x,z,y+size*.18,size*.43,size*.43,size*.4)
  }
  function pear(x,z,s){
   for(let i=-2;i<=2;i++){
    let a=x+i*.13*s,b=z+roll()*.3*s,y=.02,angle=i*.37;
    const n=i?2:3;
    for(let j=0;j<n;j++){
     const len=s*(.32+roll()*.23),w=len*.62;
     const xx=a+Math.sin(angle)*len*.4,yy=y+Math.cos(angle)*len*.4;
     add(disc,[0x3f732e,0x68943a,0x98ab37][j],xx,b,yy,w,w*.44,len,0,0,-angle);
     for(let k=0;k<22;k++){
      const u=roll()-.5,v=roll()-.5,d=1-4*(u*u+v*v);if(d<=0)continue;
      add(leaf,0xffdd86,xx+u*w*Math.cos(angle)+v*len*Math.sin(angle),b+.22*w*Math.sqrt(d),yy+v*len*Math.cos(angle)-u*w*Math.sin(angle),.014,.014,.038,1.12,0,angle)
     }
     a=xx+Math.sin(angle)*len*.41;y=yy+Math.cos(angle)*len*.41;angle+=roll()-.5;
     if(j===n-1)bloom(a,b,y+.034,s*.114,true)
    }
   }
  }
  function rubble(x,z,s){
   for(let j=0;j<15;j++){
    const r=j?s*(.09+roll()*.4):s;
    add(rock,[0x9e5135,0xbf6945,0xe5985c,0x773828][j%4],x+(j?roll()-.5:0)*s*1.6,z+(roll()-.5)*s,r*.21,r*1.32,r,r*.8,roll()*.28,roll()*5,roll()*.25)
   }
  }
  for(const side of [-1,1]){
   for(let i=0;i<24;i++){
    const z=6-i*.8;
    rubble(side*(3.45+roll()*2.4),z,.31+roll()*.9);
    if(i%3===0)pear(side*(3.46+roll()*.87),z,.62+roll()*.62)
   }
   for(let i=0;i<1350;i++){
    const z=7-roll()*21,x=side*(2.81+roll()*3.86-.29*Math.max(0,z-3.7)),s=.052+roll()**3*.31;
    for(let j=0;j<9;j++){
     const a=roll()*6.28,r=.24+roll()*.97;
     add(leaf,[0x987329,0xdf942f,0xfcc556,0x737327][j%4],x+s*.25*Math.sin(a),z+s*.25*Math.cos(a),s*.3,.024,.022,s*(.47+roll()),r*Math.cos(a),0,-r*Math.sin(a))
    }
    if(i%5===0)bloom(x,z,s*.77,.063+roll()*.061,false)
   }
  }
  for(const [x,z,h] of [[-3.77,1.1,2.18],[3.95,-1.9,2.7],[-3.76,-9,2],[5.23,-6,1.8],[-6.32,-14,3]])cactus(x,z,h);
  rubble(-2.14,5.65,.64);rubble(2.19,5.6,.59);
  pear(2.09,5.18,.88);pear(-2.26,5.32,.86);pear(3.14,-1,1.18);
  for(const side of [-1,1])for(let j=0;j<32;j++){
   const x=side*(1.54+.85*roll()),z=5.82+roll()*.29,h=.18+roll()*.14;
   add(stalk,0x576219,x,z,h/2,.014,.014,h);
   for(let k=0;k<8;k++)add(leaf,k%2?0xa9a22a:0x778321,x+.063*Math.sin(k),z+.063*Math.cos(k),.081,.036,.037,.31,.88*Math.cos(k),0,-.88*Math.sin(k));
   bloom(x,z,h,.094+roll()*.051,j%5===0)
  }
  // Keep the foreground's authored planting and use lighter meshes in the distance.
  for(const side of [-1,1]){
   for(let i=0;i<82;i++){
    const z=4-roll()*24,x=side*(5.65+roll()*(4.8-.38*z));
    rubble(x,z,.27+roll()**2*1.18);
    if(i%9===0)pear(x+.63,z+.48,.57+roll()*.44)
   }
   for(let i=0;i<625;i++){
    const z=5-roll()*25,x=side*(5+roll()*(5.2-.4*z)),h=.12+roll()**3*.46;
    for(let j=0;j<6;j++){
     const a=2.4*j;
     add(leaf,[0x8c702b,0x97762a,0xd8972c,0x636832][j%4],x+.15*h*Math.cos(a),z+.15*h*Math.sin(a),h*.31,.075,.056,h,.91*Math.cos(a),0,.91*Math.sin(a))
    }
   }
   for(const [x,z,h] of [[5.87,-3.65,1.85],[8.42,-9.84,2.43],[10.75,-15.6,1.63],[7.5,-5.6,1.27],[12.86,-13,2.25]])cactus(side*x,z+side*.58,h)
  }
  for(let i=0;i<3800;i++){
   const s=.013+.089*roll()**6;
   add(rock,[0x803b2a,0xf0b775,0x9a4f2d,0x773421][i%4],roll()*11-5.5,roll()*17-10,.006,s*1.4,s,s*.7,0,roll()*3)
  }
 });
 const tip=co.recovery.ember.getWorldPosition(V(0,0));
 if(!live)for(let i=0;i<3;i++){
  const smoke=new T.Sprite(new T.SpriteMaterial({map:wispMap(0),transparent:true,depthWrite:false,opacity:.65-i*.13,rotation:.18}));
  smoke.position.copy(tip).add(V(-.08*i,.03,.145+.209*i));smoke.scale.setScalar(.42+i*.11);scene.add(smoke)
 }
 rangeSnake=makeRattler();
 const snake=rangeSnake.group;
 snake.visible=true;rangeSnake.side=-1;rangeSnake.start=clock-4.84;rangeSnake.next=0;
 snake.scale.setScalar(.6);snake.position.set(12.05,0,.90);
 crawl(0);
 const lens=new T.PerspectiveCamera(30,1,.1,90);
 let initialized=false;
 onresize=()=>{
  if(live)renderer.setPixelRatio(Math.min(devicePixelRatio,1440/Math.max(innerWidth,innerHeight)));
  renderer.setSize(innerWidth,innerHeight);lens.aspect=innerWidth/innerHeight;
  lens.fov=live?2*Math.atan(Math.tan(15.7*Math.PI/180)/Math.min(1,lens.aspect))*180/Math.PI:30/Math.min(1,lens.aspect);lens.updateProjectionMatrix();
  lens.position.set(0,4.51,15);lens.lookAt(0,live?1.87:1.96,1.7);if(!live||initialized)renderer.render(scene,lens)
 };onresize();initialized=true
 // The menu can replay just the foreground strip without loading WebGL.
 function crawl(t){
  rangeSnake.start=clock-4.84-t;
  // Bend the entire trail around the planted boot, including the tail.
  rangeWildlife((local,z)=>{
   const x=snake.position.x+.6*local;
   return z+(4.85-z)*smooth((.15-x)*1.72)*smooth((x+1.12)*2.35)
  })
 }
 if(options.has('strip')){
  const size=1024,h=size*3/16;
  renderer.setSize(size,h);
  lens.aspect=1;lens.fov=30;lens.setViewOffset(size,size,0,size-h,size,h);
  const sheet=document.createElement('canvas');sheet.width=size*4;sheet.height=h*16;
  const c=sheet.getContext('2d');
  renderer.shadowMap.autoUpdate=false;
  for(let i=0;i<64;i++){
   crawl((i-20)*.084);
   renderer.render(scene,lens);
   c.drawImage(canvas,(i%4)*size,Math.floor(i/4)*h)
  }
  document.body.replaceChildren(sheet);return
 }
 await yieldMenu();
 if(live)animateConvoy([rifle,mg,doc,co],tank,wheel,lens)
}

// Use the posed animation frames as a base, keeping the feet in their marks.
function animateConvoy(actors,tank,wheel,lens){
 const [rifle,mg,doc,co]=actors,base=actors.map(snapshot);
 // He already carries a radio from his first pose. A second one would stay in its holder.
 const {call,ready}=doc.handset??=fieldHandset(doc);
 const noStore=b=>b;
 const pulse=(x,start,end,fade)=>smooth((x-start)/fade)*smooth((end-x)/fade);
 const drops=[];
 function spit(u,t){
  const wind=pulse(t,0,1.86,.63);
  if(!wind)return;
  const side=u===mg?1:-1;
  u.bones.neck.rotateY(side*.52*wind);
  u.bones.head.rotateX(.32*wind-.15*pulse(t,.55,.99,.19));
  u.spine.rotateX(.12*wind);
  if(t<.75||clock-u.lastSpit<2)return;
  u.lastSpit=clock;
  const mouth=localPoint(u.bones.head,V(0,.107,.033));
  for(let j=0;j<4;j++){
   const m=prop(mouth.x,mouth.z,mouth.y,.013-j*.002,.028,.013-j*.002,0xf5dbb4,ball);
   m.castShadow=false;
   drops.push({m,v:V(side*(1.48-j*.13),.68+.15*j,-.49+j*.06)})
  }
 }
 let nextBreak=25,nextSmoker=rifle;
 const smokingWrist=(take,snap)=>new T.Quaternion().setFromEuler(
  new T.Euler(.12+.34*take,-.05+.49*snap,1.06-.56*take-.48*snap,'YXZ'));
 const filter=V(.021,.089,.036),stickAngle=new T.Quaternion().setFromEuler(new T.Euler(.2,.46,0));
 const pinch=V(.006,-.012,.136),heldAngle=smokingWrist(0,0).invert().multiply(stickAngle);
 function smoke(u,t){
  const boss=u===co;
  const age=(t+4)%58;
  if(boss){
   const c=co.recovery;
   // Start with a lit cigar, then draw a fresh one after a short break.
   const cycle=age;
   c.start=clock-cycle;c.struck=true;
   if(c.stick.visible&&cycle>=12){
    const spent=c.stick.clone();spent.children.at(-1).visible=false;
    c.stick.parent.add(spent);scene.attach(spent);
    butts.push({m:spent,cigar:true,vy:0,until:clock+12})
   }
   c.stick.visible=cycle<12;c.ember.visible=cycle>1&&cycle<12;
   c.stick.scale.setScalar(Math.max(.001,smooth(cycle/.28)));
   cigarPose(co,noStore);
   if(cycle>=12||cycle<=1)return;
   const puff=pulse(cycle%4,.28,2,.67);
   c.stick.rotation.x=-.05+.15*puff;
   if(clock>=(c.next||0)){
    c.next=clock+.125;
    wisp(worldPos(c.ember),V(-.085,.04,.235),0,.38,1.65,.67);
    if(puff>.65)wisp(localPoint(co.bones.head,V(.005,.13,.046)),V(-.48,.17,.27),1,.49,1.53,.48)
   }
   return
  }
  // One start event per break, independent of the lifetime of a dropped cigarette.
  if(t>=nextBreak&&u===nextSmoker&&!u.smoke){
   lightUp(u);u.smoke.next=clock+.85;nextSmoker=u===rifle?mg:rifle;nextBreak+=58
  }
  if(!u.smoke&&!(clock<u.flickEnd))return;
  const c=u.smoke,ageSmoke=c?clock-c.lit:7.15+clock-u.flickEnd;
  const step=(a,b)=>smooth((ageSmoke-a)/(b-a));
  const grip=step(0,.84)-step(1.69,2.5)+step(4.21,5.04)-step(6.37,7.15);
  const take=step(5.39,6.22),snap=step(6.03,6.34);
  u.bones.head.rotateX(-.085*grip+.12*take*grip);
  const head=u.bones.head,hand=u.bones['hand.L'];
  // Solve in the unscaled rig so the gunner’s wider build scales hand and mouth together.
  const build=u.model.scale.clone();u.model.scale.setScalar(1);
  const turn=head.getWorldQuaternion(new T.Quaternion());
  const wrist=turn.clone().multiply(smokingWrist(take,snap));
  // The sculpted fingers share one bone. Aim the gap between index and middle at the filter.
  const lip=localPoint(head,filter.clone().add(V(0,.026,0).applyQuaternion(stickAngle)));
  const target=lip.sub(pinch.clone().multiply(hand.getWorldScale(V(0,0))).applyQuaternion(wrist));
  target.add(V(.16*take+.13*snap,.13*take,-.16*take-.095*snap).applyQuaternion(turn));
  reachLeft(u,noStore,target,grip,V(.74,.41,-1));
  hand.quaternion.slerp(hand.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(wrist),grip);
  u.model.scale.copy(build);
  if(!c)return;
  if(ageSmoke<.84||ageSmoke>=5.39){
   if(c.stick.parent!==hand){
    hand.add(c.stick);
    c.stick.quaternion.copy(heldAngle);
    c.stick.position.copy(pinch).sub(V(0,.026,0).applyQuaternion(c.stick.quaternion))
   }
   c.stick.scale.setScalar(.001+.999*step(.13,.36))
  }else if(c.stick.parent!==head){
   head.add(c.stick);c.stick.position.copy(filter);c.stick.quaternion.copy(stickAngle);
   c.stick.scale.setScalar(1)
  }
  if(ageSmoke>=6.27){
   c.until=clock;u.flickEnd=c.lit+7.15;
   c.flick=V(.94,.59,.28).applyQuaternion(u.root.quaternion)
  }
  cigarette(u,true)
 }
 const s=rangeSnake;
 // Local coordinates are scaled with the actual articulated range snake.
 s.group.position.set(0,0,0);
 shelterShadows([-3.7,3.7].map(x=>({x,z:9,w:1.45,d:1})));
 function trail(side){
  const length=7.4;
  s.start=clock;s.arrival=null;s.restFor=4+Math.random()*6;
  s.group.visible=true;s.next=0;
  s.track={length,a:{x:side*3.7,z:9},b:{x:-side*3.7,z:9,w:1.45,d:1},
   path(a){
    const x=side*(3.7-a),bend=smooth((a-.12)/1.55)*smooth((length-a-.12)/1.55);
    return [x,9.04+bend*(.12+.18*Math.sin(a*4.7)-.32*smooth((.28-x)*1.1)*smooth((x+1.91)*1.7))]
   }};
  s.side=side
 }
 trail(1);s.start-=1.55;
 let nextTrail=0;
 function update(t,dt){
  clock+=dt;
  actors.forEach((u,i)=>{
   blend(u,base[i],0);
   const q=t+i*4.75,breath=Math.sin(t*(1.61+i*.14)+i*2.44);
   const scan=pulse(q%12,1,6.5,1.46)*Math.cos(Math.floor(q/12)*2.75+i);
   u.spine.rotateZ(.028*Math.sin(q*.89));u.spine.rotateY(.061*scan);
   u.bones.chest.rotateX(.024*breath);
   u.bones.neck.rotateY(.12*scan);u.bones.head.rotateY(.28*scan+.059*Math.sin(q*.7));
   u.bones.head.rotateX(.032*Math.sin(q*1.2)-.018*breath);
   if(u===doc){
    // The same steps as in a mission: both hands on the pistol, then the call.
    ready();pistolGrip(u,noStore);call(Math.max(0,(t+31)%37-1),noStore);u.hands()
   }
   else smoke(u,t);
   if(!u.smoke&&!(clock<u.flickEnd)&&(u===rifle||u===mg))spit(u,u===mg?(t+54)%61:(t+21)%54)
  });
  for(let i=drops.length-1;i>=0;i--){
   const {m,v}=drops[i];v.y-=9.81*dt;m.position.addScaledVector(v,dt);m.lookAt(m.position.clone().add(v));
   if(m.position.y<=0){scene.remove(m);drops.splice(i,1)}
  }
  litter(dt);
  for(let i=effects.length-1;i>=0;i--){
   const e=effects[i];if(!e.wisp)continue;
   drift(e,dt);if((e.ttl-=dt)<=0){retireEffect(e);effects.splice(i,1)}
  }
  if(!s.group.visible&&clock>=nextTrail)trail(-s.side);
  if(s.group.visible){
   rangeWildlife();
   if(!s.group.visible)nextTrail=clock+6+Math.random()*8
  }
  wheel.rotation.z=t*.49;
  tank.body.rotation.x=.0012*Math.sin(t*23);
 }
 let previous=0,elapsed=0;
 function play(now){
  requestAnimationFrame(play);
  if(document.hidden){previous=0;return}
  if(previous&&now-previous<1000/30-1)return;
  const dt=previous?Math.min((now-previous)/1000,.2):0;
  previous=now;elapsed+=dt;
  update(elapsed,dt);
  if(Math.floor(elapsed*7)!==Math.floor((elapsed-dt)*7))renderer.shadowMap.needsUpdate=true;
  renderer.render(scene,lens)
 }
 document.addEventListener('visibilitychange',()=>previous=0);
 // Reuse the sun shadow map between updates on this fixed camera.
 renderer.shadowMap.autoUpdate=false;
 canvas.addEventListener('webglcontextlost',()=>parent.postMessage('convoy-lost','*'));
 canvas.addEventListener('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;parent.postMessage('convoy-ready','*')});
 update(0,0);renderer.shadowMap.needsUpdate=true;renderer.render(scene,lens);
 parent.postMessage('convoy-ready','*');
 if(!options.has('freeze'))requestAnimationFrame(play)
}
