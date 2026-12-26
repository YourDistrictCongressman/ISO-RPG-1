'use strict';
// Neutral ranch actors stay outside the combat roster, including during a rescue.
// Cross sections along the animal's spine (or down a limb). The coat
// follows the skin, including the shoulders and the taper into the neck.
function animalForm(parent,rows,color,vertical=false,n=12){
 const positions=[],colors=[],uv=[],ids=[];
 for(const [i,[along,center,w,h,offset=0]] of rows.entries()){
  for(let j=0;j<=n;j++){
   const a=j*2*Math.PI/n,side=Math.sin(a),up=Math.cos(a);
   const x=offset+w*side,y=center+h*up;
   positions.push(x,vertical?along:y,vertical?y:along);
   uv.push(i/(rows.length-1),j/n);
   const c=typeof color==='function'?color(i,up,side):color;
   colors.push(...new T.Color(c).convertSRGBToLinear().toArray());
   if(i&&j){
    const k=i*(n+1)+j;
    ids.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(ids);g.computeVertexNormals();
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.95}));
 m.castShadow=m.receiveShadow=true;parent.add(m);return m
}
function cowCoat(hide){
 const c=document.createElement('canvas');c.width=512;c.height=256;
 const ctx=c.getContext('2d');
 ctx.fillStyle='#'+hide.toString(16).padStart(6,'0');ctx.fillRect(0,0,512,256);
 ctx.fillStyle='#f7e7c9';
 for(const [x,y,w,h] of [[134,76,65,38],[209,102,44,24],[329,121,48,83],[153,183,78,36],[289,177,48,25],[233,54,13,8]]){
  ctx.beginPath();
  for(let i=0;i<64;i++){
   const a=i*Math.PI/32,k=1+.09*Math.sin(a*5+x)+.044*Math.sin(11*a+y)+.024*Math.sin(17*a);
   ctx.lineTo(x+w*Math.cos(a)*k,y+h*Math.sin(a)*k)
  }
  ctx.fill()
 }
 const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;return map
}
// Taper both corners of the lids and recess the iris under the upper rim.
function animalEye(head,side,x,y,z,yaw,size,coat,bovine=false){
 const eye=new T.Group();head.add(eye);
 eye.position.set(side*x,y,z);eye.scale.setScalar(size);
 eye.rotation.order='YXZ';eye.rotation.set(-.29,side*yaw,side*.14);
 const points=[],colors=[],indices=[];
 const rings=[[0,0,.22,0x100e0e],[bovine?.56:.38,bovine?.19:.42,.208,0x100e0e],
  [.67,.49,.18,bovine?0x4a3022:0x633e24],[.92,.57,.12,0x221917],[1,.67,.1,0x171314],[1.32,.91,-.16,coat]];
 for(const [j,[w,h,d,tint]] of rings.entries()){
  const color=new T.Color(tint).convertSRGBToLinear();
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8,s=Math.sin(a),k=points.length/3;
   points.push(w*Math.cos(a),h*s*(j<3?1:.72+.28*Math.abs(s)),d);
   colors.push(...color.toArray());
   if(j){
    const l=i===15?k-15:k+1;
    indices.push(k-16,k,l,l,l-16,k-16)
   }
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
 const lid=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.58}));
 eye.add(lid);
 prop(-.22,.225,.24,.18,.064,.13,0xd9d3bb,ball,eye).castShadow=false
}
function ranchCow(x,z,yaw,hide){
 const cow=new T.Group(),head=new T.Group(),tail=new T.Group(),legs=[];
 scene.add(cow);cow.position.set(x,0,z);cow.rotation.y=yaw;
 cow.add(head,tail);head.position.set(0,1.13,.85);tail.position.set(0,1.24,-1.03);tail.rotation.x=.25;
 const cream=0xffedc3,hoof=0x372420;
 const coat=animalForm(cow,[[-1.115,1.08,0,0],[-1.03,1.035,.315,.369],[-.799,1.045,.461,.478],[-.53,1.007,.468,.472],[-.24,.962,.476,.475],[.1,.94,.472,.501],[.46,.992,.432,.51],[.681,1.024,.407,.482],[.835,1.087,.302,.401],[.983,1.162,.226,.278],[1.08,1.18,0,0]],0xffffff,false,20);
 coat.material.map=cowCoat(hide);
 // Taper from the poll to the muzzle, with a broken white blaze.
 prop(0,-.05,.09,.61,.84,.75,hide,ball,head);
 animalForm(head,[[.01,.054,.226,.226],[.21,.088,.271,.291],[.35,.073,.25,.297],[.47,.04,.206,.226],[.55,-.028,.166,.184],[.72,-.126,.172,.127],[.807,-.164,.133,.086]],(i,h,s)=>h>0&&Math.abs(s)<(i<3?.42:.3)?cream:hide,false,16);
 prop(0,.771,-.16,.402,.274,.242,0x594644,ball,head);
 prop(0,.736,-.256,.31,.207,.116,0x302524,ball,head);
 prop(0,-.54,.54,.48,.46,.34,0xc68f76,ball,cow);
 prop(0,0,-.28,.063,.063,.65,hide,pole,tail);
 prop(0,0,-.65,.14,.14,.29,hoof,leaf,tail);
 for(const side of [-1,1]){
  animalEye(head,side,.191,.112,.465,1.03,.045,hide,true);
  prop(side*.103,.888,-.14,.071,.045,.047,0x221d1c,ball,head);
  prop(side*.338,.23,.19,.327,.16,.151,hide,ball,head).rotation.z=side*.36;
  prop(side*.36,.286,.185,.207,.056,.084,0x94645a,ball,head).rotation.z=side*.36;
  prop(side*.183,.29,.329,.112,.114,.19,0xad906a,new T.CylinderGeometry(.33,.5,1,8),head).rotation.z=-side*.56;
  prop(side*.235,.3,.465,.076,.076,.15,cream,leaf,head).rotation.z=-side*.14;
  for(const front of [-1,1]){
   const leg=new T.Group();legs.push(leg);cow.add(leg);leg.position.set(side*.275,.87,front*.685);
   prop(0,0,-.19,.26,.33,.67,hide,ball,leg);
   prop(0,-front*.036,-.46,.191,.19,.192,hide,ball,leg);
   prop(0,0,-.62,.133,.15,.33,cream,pole,leg).rotation.x=-front*.2;
   for(const toe of [-1,1]){
    prop(.044*toe,.044,-.81,.085,.202,.119,hoof,new T.CylinderGeometry(.36,.5,1,8),leg).rotation.y=toe*.075;
    prop(.041*toe,.013,-.753,.092,.15,.064,0x554437,ball,leg)
   }
   batchParts(leg)
  }
 }
 batchParts(cow);batchParts(head);
 function tick(t){
  const pace=t*.57+yaw,step=.47*Math.sin(pace);
  cow.position.set(x+step*Math.sin(yaw),0,z+step*Math.cos(yaw));
  head.rotation.x=.52+.59*Math.sin(t*.81+x)+.05*Math.sin(t*6);
  head.rotation.y=.25*Math.sin(t*.69);
  tail.rotation.z=.45*Math.sin(3*t)*Math.cos(.68*t);
  legs.forEach((p,i)=>p.rotation.x=(i===0||i===3?1:-1)*.17*Math.cos(pace)*Math.sin(4*t))
 }
 tick.root=cow;return tick
}
// Each joint carries one mesh. Profiles run from the bottom up, facing +Z.
function ranchHand(x,z,shirt,hair=0xd4cdc1,traveler=false){
 const dock=traveler==='dock',vest=hair===0x302523?0xff681a:0xe0fb38;
 const pilot=traveler==='pilot',gold=0xffcd61;
 const root=new T.Group(),body=new T.Group(),legs=[],arms=[];root.add(body);
 root.name='Ranch hand';root.position.set(x,0,z);scene.add(root);
 const skin=0xc88358,cheek=0xb86644,sole=0x201c1b,boot=0x383633,pants=0x393843,strap=0x2e2624,metal=0xb59361;
 const mat=new T.MeshStandardMaterial({map:fieldAtlas(),flatShading:true,vertexColors:true,roughness:.91,side:T.DoubleSide});
 const straw=0xe6b663,edge=0xb27a37,face=0xffedda;
 const tiles=new Map([[face,0],[hair,1],[straw,3],[edge,3],[shirt,3],[pants,4],[boot,5],[skin,6]]);
 const palette=new Map();
 let pos=[],rgb=[],indices=[],uv=[];
 function vertex(p,c,u=.5,v=.5){
  const tile=tiles.get(c)??3;
  if(!palette.has(c)){
   const tint=pilot&&c===pants?0x676b80:[face,skin,pants,boot,straw].includes(c)?0xffffff:c;
   palette.set(c,new T.Color(tint).convertSRGBToLinear().toArray())
  }
  // Sample a quieter swatch for small parts so a fingertip doesn't repeat an entire sleeve.
  if(tile===6||tile===3||tile===4||tile===5){
   const span=tile===6?.16:tile===3?.34:.63;
   u=.5+(u-.5)*span;v=.5+(v-.5)*span
  }
  uv.push((tile%3+.04+.92*clamp(u,0,1))/3,1-(Math.floor(tile/3)+.04+.92*clamp(v,0,1))/3);
  pos.push(...p);rgb.push(...palette.get(c))
 }
 function part(parent,x,y,z){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));uv=[];g.setIndex(indices);g.computeVertexNormals();
  pos=[];rgb=[];indices=[];
  const m=new T.Mesh(g,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m
 }
 function profile(c,rows,n=12){
  for(const [i,[y,w,d,z=0,x=0,tint=c]] of rows.entries()){
   const k=pos.length/3;
   for(let j=0;j<n;j++){
    const a=j*2*Math.PI/n;
    const px=x+w*Math.sin(a),front=Math.cos(a),pz=z+d*front;
    if(c===face){
     const nose=.027*Math.max(0,1-Math.abs(y-.115)/.055)*Math.max(0,1-Math.abs(px)/.036);
     if(front<.08){vertex([px,y,pz],face,px<0?0:1,.18);continue}
     vertex([px,y,pz+nose],face,.5+Math.asin(Math.sin(a))*.52,(.233-y)/.204)
    }else{
     const h=rows.at(-1)[0]-rows[0][0];
     if(c===straw||c===edge){
      // Follow the weave around the crown, keeping the brim and top matte.
      const grain=.84+.055*Math.sin(j*7+i*13);
      vertex([px,y,pz],tint,(j%8)/8,.52);
      rgb.splice(-3,3,grain,grain*.84,grain*.58)
     }
     else vertex([px,y,pz],tint,.5+.5*Math.sin(a),1-(y-rows[0][0])/h)
    }
    if(i){
     const l=k+j,r=k+(j+1)%n;
     indices.push(l-n,r-n,l,l,r-n,r)
    }
   }
  }
 }
 function oval(c,x,y,z,w,h,d,n=8){
  profile(c,[-1,-.68,0,.68,1].map(t=>{
   const r=Math.sqrt(1-t*t);return [y+t*h,w*r,d*r,z,x]
  }),n)
 }
 function ribbon(c,w,points){
  for(const [i,[x,y,z]] of points.entries()){
   const k=pos.length/3;
   vertex([x-w,y,z],c);vertex([x+w,y,z],c);
   if(i)indices.push(k-2,k-1,k,k,k-1,k+1)
  }
 }
 if(dock){
  profile(pants,[[-.14,.21,.14],[.07,.207,.145]]);
  profile(shirt,[[0,.2,.147],[.3,.218,.148],[.42,.18,.116],[.46,.09,.09]]);
  profile(skin,[[.42,.083,.08],[.55,.078,.078,.016]]);
  profile(vest,[[-.047,.23,.168],[.01,.227,.165],[.13,.22,.16],[.31,.25,.179],[.393,.25,.15],[.445,.156,.11]]);
  for(const y of [.03,.095])profile(0xe3e6da,[[y,.229,.17],[y+.037,.227,.169]]);
  for(const s of [-1,1])ribbon(0xe3e6da,.024,[[s*.118,.127,.146],[s*.142,.31,.157],[s*.149,.403,.13],[s*.136,.45,.06],[s*.136,.45,-.06],[s*.142,.37,-.147],[s*.118,.12,-.146]]);
  ribbon(shirt,.014,[[0,-.042,.171],[0,.133,.167],[0,.31,.185],[0,.39,.157],[0,.446,.114]])
 }else if(pilot){
  profile(shirt,[[-.165,.216,.155],[-.135,.228,.164],[.09,.194,.146],[.31,.244,.17],[.394,.253,.141],[.444,.174,.119],[.457,.09,.094]]);
  profile(skin,[[.42,.082,.08],[.56,.078,.078,.016]]);
  profile(0xffffff,[[.401,.128,.125],[.485,.098,.097]]);
  for(let i=0;i<=8;i++){
   const t=i/8,w=.006+.113*t;
   const k=pos.length/3;
   for(const s of [-1,1])vertex([s*w,.228+.208*t,.182-.045*t*t],0xffffff);
   if(i)indices.push(k-2,k-1,k,k,k-1,k+1)
  }
  ribbon(0x263454,.024,[[0,.218,.188],[0,.362,.176],[0,.425,.153]]);
  oval(0x1a1f37,0,.422,.153,.032,.03,.026);
  for(const s of [-1,1]){
   ribbon(0x313346,.031,[[s*.012,.16,.162],[s*.093,.321,.17],[s*.16,.375,.129],[s*.118,.388,.145],[s*.14,.423,.093]]);
   for(const y of [-.061,.038,.147,.248])oval(gold,s*.108,y,y>.1?.155:.143,.015,.015,.01);
   oval(gold,s*.209,.395,0,.07,.014,.065)
  }
  ribbon(gold,.068,[[.138,.311,.151],[.138,.332,.15]]);
  oval(gold,.139,.323,.156,.022,.022,.013)
 }else{
 // Bloused linen, a high waistband and braces that cross at the back.
 profile(shirt,[[-.04,.18,.13],[.04,.197,.139],[.065,.21,.15],[.09,.194,.14],[.14,.205,.143],[.29,.233,.169],[.385,.239,.15],[.443,.177,.112],[.46,.085,.085]]);
 profile(pants,[[-.16,0,0],[-.1,.211,.141],[-.024,.223,.159],[.032,.21,.148],[.039,.209,.148,0,0,0x514d52]]);
 profile(skin,[[.42,.082,.08],[.56,.078,.078,.016]]);
 profile(shirt,[[.409,.119,.112],[.484,.094,.093],[.491,.089,.089,0,0,0xfff6df]]);
 ribbon(0xb5afa1,.009,[[0,.05,.149],[0,.29,.172],[0,.38,.155]]);
 for(let i=0;i<4;i++)oval(0xfaf5dc,0,.11+.071*i,.154+.006*i,.009,.009,.006);
 for(const s of [-1,1]){
  ribbon(strap,.018,[[s*.119,.005,.134],[s*.122,.075,.132],[s*.134,.16,.128],[s*.15,.3,.141],[s*.157,.398,.123],[s*.156,.456,.064],[s*.156,.456,-.064],[s*.14,.403,-.13],[s*.085,.31,-.17],[-s*.019,.18,-.16],[-s*.117,.031,-.132]]);
  oval(metal,s*.119,.025,.136,.012,.012,.007);
  ribbon(metal,.019,[[s*.142,.217,.14],[s*.143,.23,.141]])
 }
 }
 const torso=part(body,0,.995,0);
 // Bare upper lip, sunburned cheeks and a full chin beard.
 profile(face,[[.008,.057,.076,.037],[.045,.101,.115,.027],[.083,.116,.127,.02],
  [.112,.127,.134,.017],[.148,.136,.143,.012],[.17,.135,.139,.011],[.186,.139,.147,.01],
  [.221,.14,.139,.008],[.28,.137,.139],[.33,0,0]],28);
 oval(hair,0,.17,-.068,.157,.16,.12,16);
 for(const s of [-1,1]){
  oval(skin,s*.14,.136,.011,.028,.049,.028);
  oval(cheek,s*.156,.141,.024,.011,.028,.013);
  oval(hair,s*.134,.172,-.033,.024,.083,.068);
 }
 if(dock){
  const shell=vest===0xff681a?0xe44917:0xffbe28;
  profile(shell,[[.217,.179,.2],[.233,.214,.25,.029],[.25,.213,.25,.029],[.258,.184,.204],[.326,.174,.191],[.39,.125,.15],[.415,.073,.091],[.417,0,0]],18);
  oval(shell,0,.393,0,.043,.033,.134);
  profile(0x49392d,[[.205,.173,.185],[.217,.18,.192]]);
 }else if(pilot){
  for(const s of [-1,1]){
   oval(0x181b25,s*.071,.156,.155,.071,.047,.023,12);
   oval(0x545869,s*.069,.17,.175,.046,.007,.004);
   oval(0x161722,s*.14,.176,.061,.012,.008,.108)
  }
  oval(gold,0,.177,.174,.027,.006,.008);
  profile(shirt,[[.224,.167,.179],[.27,.179,.191],[.31,.208,.221,.016],[.356,.191,.204,.015],[.37,0,0]],20);
  profile(0x10121c,[[.23,.171,.187],[.274,.181,.197]],20);
  profile(gold,[[.243,.175,.195],[.254,.178,.197]],20);
  oval(0x13131b,0,.229,.167,.179,.016,.129,16);
  oval(gold,0,.294,.223,.031,.034,.009);
  oval(gold,0,.297,.222,.083,.011,.007)
 }else{
 // Wrap a single tapered beard around the jaw, leaving the upper lip exposed.
 for(let j=0;j<=20;j++){
  const a=(j-10)*.175,r=Math.abs(j-10)/10,k=pos.length/3;
  const top=.052+.132*r*r,bottom=-.092+.112*r*r+.008*Math.sin(j*4);
  for(const [t,w,d] of [[0,.141,.153],[.44,.148,.176],[.84,.12,.154],[1,.098,.119],[.76,.085,.044]]){
   vertex([w*Math.sin(a),top+(bottom-top)*t,.008+d*Math.cos(a)],hair,j/20,t);
   const l=pos.length/3-1;
   if(j&&l>k)indices.push(l-6,l-5,l,l-6,l,l-1)
  }
 }
 if(traveler){
  profile(0x404851,[[.225,.17,.18],[.254,.185,.19],[.288,.19,.19],[.339,.161,.17],[.368,0,0]],16);
  oval(0x292e34,0,.245,.17,.151,.024,.117,14)
 }else profile(straw,[[.229,0,0],[.23,.207,.204],[.246,.268,.254,0,0,edge],[.256,.268,.254],[.254,.255,.245],[.242,.199,.195],[.244,.179,.181],[.39,.162,.159],[.414,.15,.146],[.422,.124,.121],[.416,.111,.109,0,0,edge],[.412,0,0]],32);

 if(!traveler){
  profile(strap,[[.245,.183,.184],[.285,.18,.18]],32);
  for(let i=0;i<6;i++){
   const y=.296+i*.017,r=.177-(y-.244)*.116;
   profile(0xb99452,[[y,r,r+.001],[y+.003,r,r+.001]],32)
  }
 }
 }
 const head=part(torso,0,.478,.022);
 if(traveler)head.scale.set(.84,.85,.83);
 else{
  body.scale.set(.92,.94,.92);
  head.scale.set(.77,.8,.76);
  head.position.y-=.014
 }
 // Narrow the face and beard together, preserving the brim's overhang.
 const shape=head.geometry.attributes.position;
 for(let i=0;i<shape.count;i++){
  const y=shape.getY(i);
  if(y<.229)shape.setX(i,shape.getX(i)*(.82+.08*smooth((y+.02)/.23)))
 }
 head.geometry.computeVertexNormals();
 for(const s of [-1,1]){
  profile(shirt,[[-.304,.076,.081],[-.257,.092,.097],[-.236,.083,.09],[-.21,.09,.094],[-.14,.081,.091],[-.033,.095,.11],[.033,.08,.09],[.075,0,0]],12);
  if(dock)profile(0xe2e3cc,[[-.199,.094,.099],[-.151,.09,.099]]);
  const arm=part(torso,s*.236,.346,0);
  if(pilot||dock){
   profile(shirt,[[-.307,.064,.067],[-.19,.076,.078],[-.061,.089,.09],[.045,.074,.083],[.066,0,0]]);
   if(pilot)for(let j=0;j<4;j++){
    const y=-.283+j*.023,r=.07+.003*j;
    profile(gold,[[y,r,r+.004],[y+.012,r+.002,r+.005]])
   }
  }else{
  profile(skin,[[-.307,.039,.04],[-.22,.047,.053],[-.102,.069,.072],[0,.07,.072],[.044,.052,.058]]);
  profile(shirt,[[-.103,.078,.083,0,0,0xb9afa0],[-.094,.09,.1],[-.057,.087,.092],[-.051,.093,.096],[-.011,.089,.095],[.038,.084,.091],[.062,.055,.06]]);
  }
  // A broad knuckle line flows into four separately tapered, curled fingers.
  profile(skin,[[-.374,.018,.043],[-.359,.027,.052],[-.336,.033,.053],[-.301,.033,.041],[-.278,.037,.037]]);
  for(let i=0;i<4;i++){
   const z=(i-1.5)*.024,l=[.056,.072,.079,.068][i],curl=pilot?.043:.027;
   profile(skin,[[-.356-l,0,0,z*.88,-s*curl],[-.349-l,.01,.009,z*.92,-s*curl],
    [-.36-l*.5,.013,.011,z,-s*curl*.47],[-.357,.015,.013,z],[-.342,.013,.013,z]],7)
  }
  profile(skin,[[-.377,0,0,.032,-s*.043],[-.368,.012,.013,.036,-s*.042],
   [-.345,.016,.016,.045,-s*.033],[-.329,.021,.022,.03,-s*.024],[-.303,.016,.016,.017,-s*.017]],8);
  const elbow=part(arm,0,-.274,0);arms.push({arm,elbow});
  // Shift the front of the knee forward and carry the calf behind the shin.
  profile(pants,[[-.443,.049,.057,.01],[-.408,.077,.088,.014],[-.38,.084,.091,.016],
   [-.359,.089,.09,.012],[-.345,.081,.085,.01],[-.287,.09,.105,.004,s*.006],
   [-.185,.103,.126,0,s*.008],[-.088,.111,.137,-.011],[.008,.108,.127,-.012],[.077,.08,.101],[.095,0,0]],14);
  const thigh=part(body,s*.105,.873,0);
  if(pilot){
   profile(pants,[[-.365,.073,.09,.016],[-.348,.08,.091,.011],[-.315,.069,.077,.002],
    [-.257,.07,.077,-.008],[-.143,.081,.094,-.015],[-.075,.086,.093,-.011],
    [-.044,.077,.084],[-.023,.085,.09,.009],[.037,.072,.078,.01],[.059,0,0]]);
  }else{
   profile(pants,[[-.152,.061,.066],[-.131,.083,.085,-.007],[-.103,.09,.091,-.01],
    [-.086,.081,.083,-.012],[-.06,.089,.097,-.008],[-.042,.079,.084],[-.017,.086,.093,.012],[.04,.073,.076],[.06,0,0]]);
   profile(boot,[[-.348,.055,.068],[-.322,.061,.074],[-.295,.057,.066],[-.258,.061,.072,-.005],
    [-.181,.074,.084,-.012],[-.145,.078,.089,-.01],[-.139,.084,.091,-.01],[-.12,.084,.091,-.009]]);
  }
  const knee=part(thigh,0,-.397,0);
  // The sole and upper share a footprint. A narrow heel opens to a broader toe.
  const leather=pilot?0x282321:boot;
  profile(sole,[[-.11,0,0,.063],[-.109,.071,.15,.063],[-.083,.073,.153,.063],[-.078,.071,.15,.063]],16);
  profile(leather,[[-.084,.071,.151,.063],[-.066,.072,.151,.063],[-.041,.07,.144,.06],
   [-.032,.068,.126,.046],[-.015,.065,.097,.021],[.027,.061,.073,.001],
   [.066,.062,.068],[.074,.057,.065],[.076,0,0]],16);
  for(let i=0;i<pos.length;i+=3){
   const width=smooth((pos[i+2]+.02)/.124);
   pos[i]*=.83+.22*width
  }
  const ankle=part(knee,0,-.366,0);
  legs.push({thigh,knee,ankle})
 }
 return {root,body,torso,head,arms,legs,pose(t,moving,mood){
  const phase=t*10,swing=moving?.48*Math.sin(phase):0;
  torso.rotation.set(moving?.16:.026+.014*Math.sin(t*2),swing*.21,.02*Math.sin(t*1.7));
  head.rotation.set(moving?-.21:-.11+.025*Math.sin(t*2),.16*Math.sin(t*1.2),0);
  let hip=0;
  for(const [i,{arm,elbow}] of arms.entries()){
   const s=i?1:-1,step=s*swing,wave=!moving&&i;
   arm.rotation.set(wave?-1.05:-step+.15,0,s*(wave?.96:.145));
   elbow.rotation.set(wave?-2.11+.24*Math.sin(t*5):moving?-.89:-.29,0,wave?.73:0);
   const {thigh,knee,ankle}=legs[i];
   const lean=mood==='fear'?.18:pilot?.055:.095;
   const stride=moving?step-.09:s*.109-lean;
   const bend=moving?.17+.68*Math.max(0,-s*Math.cos(phase)):2*lean;
   const lift=moving?.42*Math.max(0,-s*Math.cos(phase)):0;
   const spread=moving?.043:pilot?.073:.118;
   thigh.rotation.set(stride,s*.09,s*spread,'YZX');
   knee.rotation.x=bend;
   ankle.rotation.set(lift-stride-bend,s*.071,-s*spread);
   const height=(.397*Math.cos(stride)+.366*Math.cos(stride+bend))*Math.cos(spread);
   hip=Math.max(hip,height+.109*Math.cos(lift)+.213*Math.sin(lift))
  }
  body.position.y=hip-.872;
  if(!mood)return;
  if(mood==='aisle'){torso.rotation.x+=.58;head.rotation.x+=.2;return}
  const seated=mood==='seat',afraid=mood==='fear',breath=Math.sin(t*3.3);
  torso.rotation.x+=afraid?.27+.026*breath:seated?.05:.09;
  head.rotation.x+=afraid?.21:.05;head.rotation.y+=.34*Math.sin(1.81*t);
  for(const [i,{arm,elbow}] of arms.entries()){
   const s=i?1:-1;
   if(seated){
    legs[i].thigh.rotation.set(-1.51,0,0);legs[i].knee.rotation.x=1.5;
    legs[i].ankle.rotation.set(.01,0,0);
    body.position.y=-.39
   }
   if(!moving||afraid){
    arm.rotation.set(afraid?-.56:seated?-.39:.06,0,s*(afraid?.45:.13));
    elbow.rotation.set(afraid?-2.18+.07*breath:seated?-1.05:-.48,0,-s*(afraid?.37:.12))
   }
  }
 }}
}
function courierPilot(x,z){
 const p=ranchHand(x,z,0x202538,0x533121,'pilot');
 p.root.name='Courier pilot';
 const pose=p.pose;
 p.pose=(t,moving,mood)=>{
  pose(t,moving,mood);if(mood)return;
  if(!moving)for(const [i,{arm,elbow}] of p.arms.entries()){
   const s=i?1:-1;
   arm.rotation.set(-.13,0,.09*s);
   elbow.rotation.set(-.88+.09*s,0,-.81*s)
  }
 };
 p.pose(0,false);return p
}
function ranchVisitors(x,z){
 const cow=ranchCow(x+.74,z,-.15,0x7c3520),hand=ranchHand(x-.8,z,0xebe4d4);
 let t=0;
 return dt=>{t+=dt;cow(t);hand.pose(t,false)}
}

// A territorial display has no combat target, collision body or damage event.
function ptarmigan(x,z,flock){
 const home=V(x,z),root=new T.Group(),body=new T.Group(),neck=new T.Group(),head=new T.Group(),legs=[],wings=[];
 const index=flock?flock.positions.push(root.position)-1:0;
 root.rotation.y=index*2.4;
 root.name='Willow ptarmigan';scene.add(root);root.position.copy(home);
 const shade=document.createElement('canvas');shade.width=shade.height=64;
 const paint=shade.getContext('2d'),fade=paint.createRadialGradient(32,32,0,32,32,32);
 fade.addColorStop(0,'#241701aa');fade.addColorStop(1,'#24170100');paint.fillStyle=fade;paint.fillRect(0,0,64,64);
 const shadow=new T.Mesh(new T.PlaneGeometry(.55,.74),new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false}));
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.012;root.add(shadow);
 root.add(body);body.add(neck);neck.add(head);
 neck.position.set(0,.045,.103);head.position.set(0,.113,.045);
 const white=0xfffcf4,grey=0xdadbe1,black=0x191720;
 const oval=(parent,c,x,y,z,w,h,d)=>prop(x,z,y,w,d,h,c,ball,parent);
 oval(body,white,0,0,0,.29,.268,.437).rotation.x=-.18;
 oval(body,white,0,.024,.108,.236,.26,.252);
 oval(neck,white,0,.063,.026,.16,.201,.154).rotation.x=.33;
 oval(head,white,0,.031,.024,.172,.162,.177);
 oval(head,black,0,.025,.125,.054,.04,.076).rotation.x=.13;
 oval(head,0x3f3833,0,.037,.116,.055,.03,.075);
 oval(head,black,0,.016,.156,.021,.039,.022).rotation.x=-.41;
 for(let i=-3;i<=3;i++){
  oval(neck,i%2?0x704331:0x4c2e23,i*.021,.078+Math.cos(i*4)*.012,.096-i*i*.0038,.034,.084+.016*Math.cos(i*5),.031).rotation.z=-i*.13;
  oval(body,i%2?white:grey,i*.023,-.024,-.206,.048,.035,.19-Math.abs(i)*.019).rotation.y=-i*.09
 }
 for(const s of [-1,1]){
  oval(head,black,s*.07,.047,.069,.031,.033,.032);
  oval(head,white,s*.082,.055,.077,.007,.007,.007);
  oval(head,0xf01b16,s*.063,.078,.055,.042,.039,.091).rotation.x=.19;
  const wing=new T.Group();body.add(wing);wings.push(wing);wing.position.set(s*.103,.056,.066);
  oval(wing,white,s*.036,-.049,-.086,.088,.166,.301).rotation.x=-.28;
  for(let j=0;j<7;j++){
   const feather=oval(wing,j%2?0xf4f3f0:grey,s*.047,-.119+j*.016,-.08-j*.022,.046,.052,.159);
   feather.rotation.x=-.61+j*.085
  }
  for(let j=0;j<5;j++){
   oval(wing,j%2?0xf9f8f5:white,s*.069,-.081+j*.022,-.114,.036,.043,.168).rotation.x=-.42+j*.09;
   oval(neck,j%2?0x9b775e:0x603b2a,s*(.02+j*.013),.046+j*.008,.107-j*.01,.013,.038,.013).rotation.z=s*.33
  }
  const leg=new T.Group();root.add(leg);legs.push(leg);leg.position.set(.058*s,.137,0);
  oval(leg,white,0,-.048,0,.067,.116,.071);
  oval(leg,grey,0,-.105,0,.039,.057,.043);
  for(let j=-1;j<=1;j++){
   oval(leg,white,j*.014,-.119,.019,.023,.026,.073).rotation.y=j*.47;
   oval(leg,black,j*.03,-.125,.053,.013,.012,.032).rotation.y=j*.47
  }
  batchParts(wing);batchParts(leg)
 }
 for(const group of [body,neck,head])batchParts(group);
 const calls=['audio/Awebo 01 Awebo.wav','audio/Awebo 02 App-app App-app.wav','audio/Awebo 03 Rapid barks.wav','audio/Awebo 04 Accelerating trill.wav','audio/Awebo 05 Ayo-WAY.wav','audio/Awebo 06 Double bark.wav'];
 let voice,nextCall=0,nextIdle=18+Math.random()*28,call=1+index%5;
 function sing(n){
  if(!volume||typeof Audio==='undefined'||voice&&!voice.ended&&!voice.paused)return;
  if(flock){
   const now=performance.now()/1000;
   if(now<flock.quietUntil)return;
   flock.voices=flock.voices.filter(a=>!a.ended&&!a.paused);
   if(flock.voices.length>=Math.min(3,1+Math.floor(flock.defenders/2)))return;
   flock.quietUntil=now+Math.max(.32,2.6/Math.max(1,flock.defenders))+.16*Math.random()
  }
  voice=new Audio(calls[n]);
  if(flock)flock.voices.push(voice);
  voice.volume=volume*(n?(flock?.defenders>1?.17:.29):.135)/(1+D(root.position,focus)/15);
  voice.play().catch(()=>{});return true
 }
 let mode='wait',age=0,span=2+index*.21,step=0,goal=home,visitor=null,side=index%2?-1:1;
 function begin(action,duration){
  if(mode==='shoulder'&&visitor)visitor.perch=null;
  mode=action;age=0;span=duration*(flock ? .84+.32*Math.random() : 1);root.userData.action=action}
 function tick(dt,allies){
  const p=root.position;
  let near=null,dist=12;
  for(const u of allies)if(!u.tank&&D(p,u.p)<dist){near=u;dist=D(p,u.p)}
  if(voice&&!voice.paused&&(!near||!volume))voice.pause();
  const inside=q=>!flock||Math.abs(q.x-flock.center.x)<4.7&&Math.abs(q.z-flock.center.z)<4.32;
  if(visitor&&(!inside(visitor.p)||!alive(visitor)||D(visitor.p,home)>5||D(visitor.p,p)>4.5||!clear(p,visitor.p,.08))){
   if(flock)flock.defenders--;
   begin('walk',10);visitor=null;goal=home
  }
  if(!visitor&&near&&inside(near.p)&&dist<3.65&&D(near.p,home)<4.65&&clear(p,near.p,.1)){
   visitor=near;tick.found=true;
   if(flock)flock.defenders++;
   if(flock&&index%3===1)begin('circle',1.6);
   else if(flock&&index%3===2)begin('dash',2.3);
   else begin('rush',1.25)
  }
  if(visitor&&clock>=nextCall){
   if(sing(call)||!flock){call=call%5+1;nextCall=clock+4+Math.random()*3}
   else nextCall=clock+.2+Math.random()*.3
  }else if(near&&!visitor&&clock>=nextIdle){
   sing(0);nextIdle=clock+32+Math.random()*46
  }
  age+=dt;
  if(visitor){
   const a=visitor.p,yaw=visitor.root.rotation.y+.59;
   if(mode==='rush'&&age>=index*.072&&D(p,a)<1.02){
    if(visitor.bones&&!visitor.perch&&clock>=(visitor.nextPerch||0)&&!visitor.reload&&!visitor.toss&&!visitor.aware&&!visitor.climb&&!visitor.aid&&!visitor.repairing&&Math.random()<.12){
     begin('shoulder',1.68);
     visitor.perch={start:p.clone(),phase:0};visitor.nextPerch=clock+28
    }else begin('kick',.76)
   }
   if(age>=span){
    if(mode==='kick'||mode==='shoulder')begin('circle',1.6);
    else if(mode==='circle')begin('peck',1.14);
    else if(mode==='peck')begin('dash',2.3);
    else begin('rush',1.2)
   }
   const u=age/span;
   let angle=yaw+index*2.4,range=.43+index%3*(mode==='circle'?.31:.13);
   if(mode==='circle')angle+=side*2*Math.PI*u;
   if(mode==='dash'){angle=yaw+1.12*Math.sin(4*Math.PI*u+index);range=.76+index%4*.32}
   if(mode==='kick'||mode==='rush'){
    angle=Math.atan2(p.x-a.x,p.z-a.z);range=mode==='kick'?.75-.39*Math.sin(Math.PI*u):.54
   }
   goal=V(a.x+range*Math.sin(angle),a.z+range*Math.cos(angle))
  }else if(age>=span||mode==='walk'&&D(p,goal)<.04){
   const roll=Math.random();
   if(mode!=='wait')begin('wait',1.2+Math.random()*4);
   else if(roll<.53){
    const a=6.28*Math.random();goal=V(x+1.52*Math.sin(a),z+1.52*Math.cos(a));begin('walk',6)
   }else{side=-side;if(roll<.78)begin('groom',2.25);else begin('flap',1.12)}
  }
  const k=clamp(age/span,0,1),arc=Math.sin(Math.PI*k),jump=mode==='kick'?arc:0;
  const perched=mode==='shoulder';
  let lift=0,flutter=0;
  if(perched){
   const perch=visitor.perch;perch.phase=k;
   const shoulder=worldPos(visitor.bones['upper_arm.R']);
   const out=shoulder.clone().sub(visitor.p);out.y=0;out.normalize();
   shoulder.addScaledVector(out,.055);
   const up=smooth(k/.31),off=smooth((k-.61)/.39);
   const land=shoulder.clone().addScaledVector(out,.88);
   if(!inside(land)||!clear(visitor.p,land,.17)||!clear(home,land,.17)||D(land,home)>5.9)land.copy(perch.start);
   p.copy(perch.start).lerp(shoulder,up).lerp(land,off);p.y=0;
   flutter=Math.sin(Math.PI*up)+Math.sin(Math.PI*off);
   lift=(shoulder.y+.065)*up*(1-off)+.26*flutter;
   goal=visitor.p
  }
  shadow.material.opacity=.83-.58*jump-.78*clamp(lift,0,1);
  const speed=perched?0:visitor?4.85:mode==='walk'?.65:0;
  const travel=Math.min(speed*dt,D(p,goal));
  const move=goal.clone().sub(p).normalize();
  const next=p.clone().addScaledVector(move,travel);
  if(flock){
   for(const other of flock.positions){
    const d=D(next,other);
    if(other!==p&&d<.38&&d>.0001)next.addScaledVector(next.clone().sub(other),Math.min(.38-d,dt*1.4)/d)
   }
   next.x=clamp(next.x,flock.center.x-4.7,flock.center.x+4.7);
   next.z=clamp(next.z,flock.center.z-4.32,flock.center.z+4.32)
  }
  if(!perched&&(travel||flock)&&clear(p,next,.17)&&D(next,home)<5.95&&clear(home,next,.17)){p.copy(next);step+=travel*20}
  const look=visitor&&['kick','peck'].includes(mode)?visitor.p:goal;
  if(D(look,p)>.025)root.rotation.y+=clamp(wrap(Math.atan2(look.x-p.x,look.z-p.z)-root.rotation.y),-dt*12,dt*12);
  const peck=mode==='peck'?arc*(.5-.5*Math.cos(6*Math.PI*k)):0;
  const groom=mode==='groom'?arc:0,flap=flutter||jump||(mode==='flap'?arc:0);
  body.position.y=.206+lift+.65*jump+.013*Math.abs(Math.sin(step))-.062*peck+.004*Math.sin(clock*4);
  body.rotation.x=-.31*flutter+.83*peck-.58*jump+.041*Math.sin(step);
  neck.rotation.x=1.18*peck+groom*(1.04+.21*Math.sin(age*15))+.08*Math.sin(clock*3);
  neck.rotation.y=groom*side*2.47+.32*Math.sin(clock*1.76);
  head.rotation.x=.08*Math.sin(clock*5)-jump*.3;
  for(let i=0;i<2;i++){
   const sign=i?1:-1;
   wings[i].rotation.z=sign*flap*(1.15+.98*Math.sin(age*35));
   legs[i].position.y=.137+lift+.65*jump+Math.max(0,sign*Math.sin(step))*(travel?.042:0);
   legs[i].rotation.x=-jump*(1.32+sign*.25)+(travel?sign*.51*Math.cos(step):0)
  }
 }
 tick.root=root;return tick
}
function ranchMission(){
 const sites=[{x:-14,z:-9,name:'Barn'},{x:14,z:-5,name:'Windpump'}],workers=[],cows=[];
 const amber=0xf3ab29,ink=0x302b29,cream=0xffecc7,pine=0x8a5432;
 const fields=[[23,-44],[-45,-45,39,23],[16,23],[25,0]];
 const inField=(x,z)=>fields.some(([a,b,w=20,d=21])=>x>=a-.6&&x<=a+w+.6&&z>=b-.6&&z<=b+d+.6);
 const circle={x:38,z:-38.75},pads=[[circle.x,circle.z,.69]];
 const pattern=new T.Group(),standingWheat=new T.Group();
 pattern.name='Crop circle';standingWheat.name='Unflattened wheat';
 const holdSeconds=21;
 let discovered=false,lastWave=false;
 const wheels=[],clearing=[];
 let roof,gate;
 const penEntry=V(-11,12);
 function gateAt(x,y){
  if(!gate||driving||!inTeamSight(team(),penEntry))return false;
  return [penEntry,gate.panel.position].some(p=>{
   const [a,b]=at(p,.62);
   return Math.hypot(x-a,y-b)<Math.max(17,1.55*height/zoom)
  })
 }
 function toggleGate(){
  if(gate.slide!==(gate.open?1:0))return;
  if(gate.open&&units.some(u=>alive(u)&&Math.abs(u.p.x+11)<(u.tank?1.4:.65)&&Math.abs(u.p.z-12)<2.5))return say('Move clear of the gate first.');
  gate.open=!gate.open;
  if(!gate.open){gate.block.destroyed=false;sceneryVersion++}
  report('rack',penEntry)
 }
 let bird,bus,door,busBlock,busZone,cache,rotating,evacuated=0,defence=0,wave=0,wing=0,driving=0;
 function build(){
  const land=new T.Group();scene.add(land,pattern,standingWheat);
  const put=(x,z,y,w,d,h,c,g=box)=>prop(x,z,y,w,d,h,c,g,land);
  const block=(x,z,w,d,h)=>blocks.push({x,z,w,d,h});
  // Paint wheel ruts and irrigated furrows directly onto the mission ground.
  dc.save();dc.scale(2048/groundSpan,2048/groundSpan);dc.translate(groundSpan/2,groundSpan/2);
  dc.fillStyle='#ba9259bf';dc.fillRect(-53,-6,106,5);dc.fillRect(-3,-53,6,106);
  for(const s of [-1,1]){
   dc.fillStyle='#91643f73';dc.fillRect(s*.86,-53,.35,106);dc.fillRect(-53,-3.6+s*.88,106,.23)
  }
  // Worn margins, wagon tracks and hoof prints keep the road from reading as a grid.
  for(let i=0;i<810;i++){
   const t=i*.13-53,side=i%2?1:-1;
   dc.fillStyle=i%3?'#95643765':'#e7c68166';
   dc.fillRect(side*3+.26*Math.sin(8*i),t,.23,.21);
   dc.fillRect(t,-3.5+side*2.42+.32*Math.cos(i),.27,.19)
  }
  for(const [x,z,r,c] of [[-16.5,9,6,'#81602199'],[-14,-8,8,'#be9868ba'],[14,-9,5,'#926336b3'],[12,15,8,'#5d832e91'],[-11,19,6,'#65762991']]){
   const spot=dc.createRadialGradient(x,z,.6,x,z,r);spot.addColorStop(0,c);spot.addColorStop(1,'#67421300');
   dc.fillStyle=spot;dc.fillRect(x-r,z-r,2*r,2*r)
  }
  for(let i=0;i<40;i++){
   const x=-16.5+4.3*Math.sin(i*6.8),z=9+3.85*Math.cos(i*8.41);
   dc.fillStyle='#613f2448';dc.fillRect(x,z,.13,.16);dc.fillRect(x+.2,z+.23,.12,.16)
  }
  // Six hooked chains of pressed wheat, with smaller satellite circles.
  for(let arm=0;arm<6;arm++)for(let i=0;i<11;i++){
   const a=arm*Math.PI/3+.21*i,r=1.34+.34*i,size=.206+.17*Math.sin(i*.36)-.004*i;
   for(const [offset,k] of [[0,1],[.53,.27]]){
    const x=circle.x+r*Math.cos(a+offset/r),z=circle.z+r*Math.sin(a+offset/r);
    pads.push([x,z,size*k])
   }
  }
  for(const [x,z,w=20,d=21] of fields){
   dc.fillStyle='#706528aa';dc.fillRect(x,z,w,d);
   for(let i=0;i<Math.floor(w/.9);i++){
    const row=x+.52+.9*i;
    dc.fillStyle='#59452370';dc.fillRect(row-.24,z,.54,d);
    const gap=i%10===7;
    for(let j=0;j<Math.floor(d/.48);j++){
     const a=row+.1*Math.sin(j+i),b=z+.4+j*.48;
     const crop=Math.abs(a-circle.x)<5.6&&Math.abs(b-circle.z)<5.6&&pads.some(([cx,cz,r])=>Math.hypot(a-cx,b-cz)<r+.16)?standingWheat:land;
     const sun=Math.sin(a*.66+b*.28)+.65*Math.cos(b*.7);
     dc.fillStyle=gap?'#81613288':sun>.2?'#ddbf5470':'#90923280';
     dc.beginPath();dc.ellipse(a,b,.18,.32,.28*Math.sin(i*j),0,Math.PI*2);dc.fill();
     if(gap||(j+i)%2)continue;
     const h=.52+.09*sun+.13*Math.cos(i*11+j);
     const stalk=prop(a,b,h*.46,.36,.34,h,sun>.75?0xdaba54:sun<-.6?0x93983d:0xbfac4d,leaf,crop);
     stalk.rotation.z=.18+.22*Math.cos(i*j);stalk.rotation.y=i+j;
     prop(a+.09,b,h*.83,.105,.11,.24,0xe6c469,leaf,crop).rotation.z=-.28
    }
   }
  }
  for(const [x,z,r] of pads){
   prop(x,z,.035,2*r,2*r,.046,0xf8df91,wheelDisk,pattern).castShadow=false;
   if(r>.24)for(let k=0;k<14;k++){
    const a=k*.449;
    prop(x+r*.72*Math.cos(a),z+r*.72*Math.sin(a),.065,r*.32,.047,.018,k%2?0xe9bf68:0xffedac,box,pattern).rotation.y=Math.PI/2-a
   }
  }
  dc.restore();
  for(const [x,z] of [[-21,-3],[-20,18],[-19,20],[-18,16],[21,-9],[19,-13],[4,-18],[-6,-17],[-20,-16],[8,15],[19,18],[36,-9],[23,16],[39,25],[-24,6],[-26,-11],[-31,-15],[9,-27],[-9,29],[13,29],[10,-36],[-38,-33],[-16,36],[40,38],[-41,-17]])if(!inField(x,z))fieldProp('tree',x,z);
  for(const [x,z] of [[-7,-9],[19,0],[6,14],[-20,0],[-9,20],[-16,-17],[16,-17]])fieldProp('rock',x,z);
  // Sliding doors leave a continuous aisle from the road to the stalls.
  roof=new T.Group();scene.add(roof);roof.name='Barn roof';
  const cap=(x,z,y,w,d,h,c)=>prop(x,z,y,w,d,h,c,box,roof);
  block(-14,-13,8,.22,3.4);put(-14,-13,1.7,8,.22,3.4,0x922f21);
  put(-14,-10,.014,7.9,5.9,.026,0xb08149);
  for(let i=0;i<20;i++)put(-17.8+i*.4,-10,.032,.023,5.9,.012,0x94613a);
  cap(-14,-10,4.86,.21,6.65,.19,0x493832);
  for(const z of [-13,-7]){
   const gable=new T.Shape();
   gable.moveTo(-4,0);gable.lineTo(4,0);gable.lineTo(0,1.44);gable.closePath();
   prop(-14,z,3.35,1,1,1,0x922f21,new T.ExtrudeGeometry(gable,{depth:.12,bevelEnabled:false}),roof)
  }
  for(const s of [-1,1]){
   const x=-14+s*3.96,doorX=-14+s*2.84;
   block(x,-10,.2,6,3.4);put(x,-10,1.7,.2,6,3.4,0x9f3625);
   block(doorX,-7,2.34,.38,3.4);put(doorX,-7,1.7,2.34,.22,3.4,0x9f3625);
   for(let j=0;j<15;j++)put(x+s*.11,-12.88+j*.41,1.69,.075,.055,3.36,0x812c21);
   for(const z of [-12.78,-10,-7.23]){
    put(x-s*.2,z,1.68,.21,.22,3.36,pine);
    cap(-14+s*1.9,z,3.76,4.2,.14,.17,pine).rotation.z=-s*.34
   }
   cap(-14+s*2,-10,4.05,4.6,6.55,.19,0x63544a).rotation.z=-s*.34;
   for(let i=0;i<11;i++)cap(-14+s*2,-13+i*.6,4.16,4.56,.062,.058,0x4d433f).rotation.z=-s*.34;

   put(x,-10,3.3,.19,6.6,.17,cream);
   put(x,-7,1.68,.2,.35,3.4,cream);
   put(doorX,-6.84,1.36,2.07,.14,2.72,0x79281c);
   for(const v of [-1,1]){
    put(doorX+v,-6.73,1.36,.11,.09,2.72,cream);
    put(doorX,-6.74,1.36,.105,.08,3.28,cream).rotation.z=v*.64;
    put(doorX,-6.72,1.36+v*1.3,2.07,.08,.1,cream)
   }
   put(doorX-s*.77,-6.68,1.26,.1,.1,.38,ink);
   // Tack benches, feed sacks and stall rails along the sides.
   const stall=-14+s*3.13;
   block(stall,-11,1.25,3,.91);
   put(stall,-11,.48,1.16,2.9,.91,pine);
   for(let j=0;j<3;j++){
    put(stall,-12+j,1.12,.89,.88,.47,0xd6b373,ball);
    put(stall-s*.58,-12+j,.6,.09,.14,1.2,cream)
   }
   put(stall-s*.59,-11,1.18,.12,2.92,.12,pine)
  }
  cap(-14,-6.86,3.06,8,.25,.67,0x922f21);
  cap(-14,-6.66,2.8,8.3,.12,.13,cream);
  cap(-14,-6.74,3.69,1.42,.12,1.07,cream);cap(-14,-6.66,3.69,1.22,.09,.91,ink);
  batchParts(roof);
  for(const m of roof.children){m.material=m.material.clone();m.material.transparent=true}
  block(-20,-10,2.8,2.8,6);put(-20,-10,2.8,2.8,2.8,5.6,0xb8b3a3,pole);
  for(let i=0;i<8;i++)put(-20,-10,i*.79,2.89,2.89,.08,0x6f6860,pole);
  put(-20,-10,5.63,2.94,2.94,1.53,0x92867a,ball);
  // Split rail corral and cattle. Rails use the existing infantry step-over routes.
  function fence(x,z,w,d){
   const b={x,z,w,d,h:.95,rail:true};rails.push(b);blocks.push(b);
   const n=Math.ceil(Math.max(w,d)/2.2);
   for(let i=0;i<=n;i++)put(x+(w>d?w*(i/n-.5):0),z+(d>w?d*(i/n-.5):0),.55,.16,.16,1.1,pine);
   for(const y of [.35,.84])put(x,z,y,w,d,.16,0xb88045)
  }
  fence(-44,24,.13,40);fence(-11,7,.13,6);fence(-11,29,.13,30);
  for(const z of [4,44])fence(-27.5,z,33,.13);
  const panel=site(-10.85,12);
  gate={open:false,slide:0,panel,block:{x:-10.85,z:12,w:.18,d:4,h:1.42}};
  blocks.push(gate.block);
  for(const z of [-2,2]){
   put(-11,12+z,.83,.25,.25,1.66,pine);
   put(-11,12+z,1.66,.28,.28,.092,cream);
   prop(0,z,.74,.11,.13,1.36,0x713822,box,panel)
  }
  for(const y of [.22,.76,1.33])prop(0,0,y,.12,4.12,.11,0xb55e35,box,panel);
  prop(.04,0,.76,.08,4.12,.09,cream,box,panel).rotation.x=.27;
  prop(.12,-1.78,.81,.12,.37,.14,ink,box,panel);
  batchParts(panel);
  for(let i=0;i<180;i++){
   const x=-42+30*(.5+.5*Math.sin(i*37.12)),z=6+36*(.5+.5*Math.sin(i*15.34));
   for(let k=0;k<3;k++)put(x+k*.12,z,.12,.078,.09,.34,0xb7b351,leaf).rotation.z=k-.9
  }
  for(const [x,z] of [[-18,6],[-15,9.2],[-14.8,6.2],[-20.4,10],[-13.2,11.6],[-18.3,12.4],[12,-10.4],[16,-6],[-9,-10]]){
   for(let k=0;k<7;k++)put(x+.18*Math.sin(k),z+.2*Math.cos(k),.13,.063,.06,.31+.15*Math.sin(3*k),k%2?0x786933:0xc7a339,leaf).rotation.z=Math.sin(k)*.78
  }
  cows.push(ranchCow(-34,31,.97,0x692d1a),ranchCow(-14,8,-.89,0x332a27),ranchCow(-23,18,2.67,0xa74d27));
  for(const cow of cows)Object.assign(cow,{livestock:true,civilian:true,p:cow.root.position,model:cow.root,aimHeight:1,hp:100,max:100});
  block(14,-10,2.2,2.2,5.6);
  const mill=site(14,-10);mill.scale.setScalar(1.4);
  rotating=millWheel(mill);
  block(17,-9.4,2.4,1.44,.94);
  // Galvanized trough, rolled rim, wooden sleepers and float valve.
  for(const s of [-1,1]){
   put(17+s*.8,-9.4,.09,.23,1.54,.18,pine);
   put(17,-9.4+s*.68,.54,2.4,.08,.72,0x817e71);
   put(17+s*1.16,-9.4,.54,.08,1.32,.72,0x797b72);
   put(17,-9.4+s*.68,.9,2.44,.11,.09,0xbbb8a4);
   put(17+s*1.16,-9.4,.9,.11,1.34,.09,0xbbb8a4);
   for(let i=-2;i<=2;i++)put(17+i*.51,-9.4+s*.72,.54,.052,.047,.67,0x555c58)
  }
  put(17,-9.4,.77,2.25,1.29,.035,0x5c9596);
  put(16.12,-10.16,.65,.1,.1,1.3,iron,pole);
  put(16.12,-9.94,1.26,.1,.51,.1,iron);
  put(16.12,-9.71,1.17,.1,.1,.22,iron,pole);
  put(16.32,-9.7,.81,.23,.18,.14,0xc18b42,ball);
  for(let i=0;i<6;i++)put(16.6+i*.25,-9.45+.4*Math.sin(i*4),.792,.18,.026,.006,0xb7dbbe);
  // Plow hitched behind the tractor at the headland, clear of the planted rows.
  fence(-33,-20,12,.14);fence(-16,-20,13,.14);
  const tractor=site(-25,-17.5,2.25,4.2,1.65);
  const part=(x,z,y,w,d,h,c,g=box)=>prop(x,z,y,w,d,h,c,g,tractor);
  const red=0xa63820;
  part(0,0,.58,1,3,.32,ink);part(0,.65,1,.94,1.78,.76,red);
  part(0,1.55,1,.82,.07,.62,ink);
  for(let j=-3;j<=3;j++)part(j*.11,1.6,1,.045,.05,.59,cream);
  part(.32,.59,1.88,.095,.095,1.02,ink,pole);
  part(0,-.76,1.02,.6,.68,.21,ink);part(0,-1.08,1.25,.63,.15,.57,ink);
  part(0,-.36,1.22,.08,.08,.62,ink,pole).rotation.x=-.4;
  part(0,-.47,1.51,1,1,1,ink,new T.TorusGeometry(.24,.035,6,16)).rotation.x=1.13;
  for(const s of [-1,1]){
   part(s*.8,-.88,1.64,.54,1.51,.11,red);
   part(s*.37,1.59,1.34,.19,.14,.19,cream,ball);
   for(const [z,r] of [[-.88,.77],[1.13,.44]]){
    part(.8*s,z,r,r*2,r*2,.43,ink,wheelDisk).rotation.z=Math.PI/2;
    part(1.02*s,z,r,r*1.24,r*1.24,.06,red,wheelDisk).rotation.z=Math.PI/2;
    part(1.06*s,z,r,.26,.26,.08,cream,wheelDisk).rotation.z=Math.PI/2;
    for(let j=0;j<14;j++){
     const a=j*Math.PI/7;
     part(.8*s,z+r*Math.sin(a),r+r*Math.cos(a),.45,.12,.07,0x201b19).rotation.x=a
    }
   }
  }
  part(0,-1.92,.41,.16,1.23,.17,ink);part(0,-2.46,.44,3.27,.14,.16,red);
  block(-25,-19.96,3.36,.65,.6);
  for(let i=-3;i<=3;i++)part(i*.45,-2.48,.28,.51,.51,.078,0x655a4d,wheelDisk).rotation.set(.32,.53,1.55);
  batchParts(tractor);
  // A fork and spade hanging on the barn's east wall.
  for(const z of [-9.4,-10.2]){
   put(-9.78,z,1.13,.075,.075,1.56,0xd3a569,pole);
   put(-9.78,z,.48,.08,.4,.07,ink);
   if(z===-9.4)put(-9.78,z,.3,.08,.34,.41,0x564f46,ball);
   else for(let j=-1;j<=1;j++)put(-9.78,z+.16*j,.29,.045,.045,.4,ink)
  }
  // Hay bales double as cover along both approaches.
  for(const [x,z,n] of [[-7,6,2],[-9,1,1],[6,6,2],[11,1,1],[8,-10,2],[-18,-2,1],[6,-16,1],[-6,-12,1],[16,10,2]]){
   const stack=site(x,z);
   blocks.push(destructible({x,z,w:2.69,d:1,h:n*.89},'hay',[stack]));
   for(let j=0;j<n;j++)for(const k of [-1,1]){
    const bale=new T.Group();stack.add(bale);bale.position.set(k*.67,.44+.89*j,0);bale.rotation.y=.043*k*(1-2*j);
    prop(0,0,0,1.32,1,.87,k===1?0xd6a045:0xe9b74e,box,bale);
    for(const s of [-1,1]){
     prop(s*.38,0,0,.04,1.04,.91,pine,box,bale);
     for(let i=0;i<22;i++){
      const c=[0xfcce63,0xd09939,0xf2ba4e][i%3];
      prop(.12*Math.cos(i*7),s*.502,(i-10)*.038,1.04,.026,.032,c,box,bale).rotation.z=.055*Math.sin(i);
      prop(.64*s,.44*Math.cos(i*9),.37*Math.sin(i*4),.21,.035,.045,c,box,bale).rotation.y=i;
      prop(.5*Math.sin(i),.38*Math.cos(i),.44,.27,.033,.023,c,box,bale).rotation.y=i*.28
     }
    }
    batchParts(bale)
   }
  }
  fieldProp('sedan',-7,-3,1);fieldProp('suv',14,3);fieldProp('fuel',12,-12);
  fieldProp('sand',-5,1.3);fieldProp('sand',5,.4);
  fieldProp('sand',-3,-9);fieldProp('sand',8,-4);
  cache=medicalSupplies(17,4.6,fieldProp('crate',17,4.6));
  for(const site of sites)site.zone=fieldZone(site.x,site.z,2.35);
  for(const [x,z,shirt,hair] of [[-15.4,-10.4,0xebe4d4,0xd4cdc1],[-12.6,-10.7,0x93acb4,0x644436],[-14,-11.85,0xb5bda4,0x897566]])
   workers.push({...ranchHand(x,z,shirt,hair),site:sites[0]});
  workers.push({...ranchHand(15.2,-7.8,0xc4b697,0x574438),site:sites[1]});
  for(const w of workers)Object.assign(w,{civilian:true,hp:100,max:100,p:w.root.position,model:w.root});
  batchParts(pattern);for(const m of pattern.children)m.userData.selfLitInSight=true;
  batchParts(standingWheat);batchParts(land);makeBus();bird=ptarmigan(-30,-29)
 }

 function makeBus(display=false){
  bus=new T.Group();bus.name='County bus';scene.add(bus);bus.position.set(0,0,6);
  busBlock={x:0,z:6,w:2.5,d:7.4,h:2.89};if(!display)blocks.push(busBlock);
  const put=(x,z,y,w,d,h,c,g=box)=>prop(x,z,y,w,d,h,c,g,bus);
  put(0,0,.74,2.27,7.24,.44,ink);put(0,-.6,.98,2.39,6.09,.08,ink);
  // Rear emergency exit with a recessed seal and release bar.
  for(const s of [-1,1]){
   put(.82*s,-3.59,1.94,.75,.11,1.88,amber);
   put(.43*s,-3.61,1.93,.055,.14,1.86,ink);
   if(s>0)for(const y of [1.18,2.43])put(.44,-3.66,y,.08,.08,.19,ink,pole);
   put(.87*s,-3.665,2.67,.16,.08,.16,0xb53220,ball)
  }
  put(0,-3.6,1.37,.82,.13,.73,amber);
  put(0,-3.6,2.73,.82,.13,.27,amber);
  vehicleGlass(put(0,-3.6,2.16,.8,.05,.88,0x405668));
  for(const y of [1.04,1.75,2.57])put(0,-3.62,y,.83,.14,.055,ink);
  put(-.19,-3.71,1.55,.32,.08,.06,ink);
  put(0,2.39,1.29,2.38,.12,.67,amber);
  for(const s of [-1,1]){
   put(1.15*s,-1.07,1.25,.1,5.12,.62,amber);
   put(1.15*s,-.58,2.69,.1,6.13,.33,amber);
   if(s>0)put(1.15,1.96,1.74,.1,.94,1.68,amber);
   for(let i=0;i<4;i++){
    const z=-2.18+i*.91;
    put(s*.71,z,1.22,.12,.18,.45,ink);
    put(s*.71,z,1.46,.78,.58,.12,0x564331);
    put(s*.71,z-.29,1.73,.78,.12,.62,0x564331).rotation.x=-.09;
    put(s*.71,z-.315,2.05,.8,.13,.05,cream)
   }
  }
  put(0,3,1.06,2.21,1.23,.91,amber);put(0,3.63,1.13,1.44,.06,.69,ink);
  for(let j=0;j<5;j++)put(0,3.68,.93+j*.106,1.26,.04,.024,cream);
  vehicleGlass(put(0,2.45,2.07,2.24,.045,.96,0x345465));put(0,2.53,2.11,.045,.07,1,ink);
  put(0,-.58,2.91,2.5,6.32,.15,cream);put(0,2.47,2.7,1.09,.08,.17,ink);
  for(let j=0;j<3;j++)put(0,-2.8+j*2.1,3.03,1,.7,.11,0xe5dbbc);
  put(.56,1.54,1.59,.68,.16,1.04,ink);
  put(.56,1.82,1.35,.68,.56,.14,ink);
  put(.56,2.24,1.62,.74,.38,.22,ink);
  for(const x of [-1.1,1.1])put(x,2.42,2.08,.11,.11,1.14,amber);
  for(const s of [-1,1]){
   put(1.33*s,2.44,2.29,.42,.056,.049,ink);
   put(1.52*s,2.44,2.16,.21,.092,.36,ink);
   put(1.52*s,2.39,2.16,.17,.047,.31,0x809c9d)
  }
  for(const [j,bits] of ['111101101101111','111001111001111'].entries())for(let k=0;k<bits.length;k++)if(bits[k]==='1'){
   put(-1.245,-.94+.33*j+(k%3)*.08,1.335-.076*Math.floor(k/3),.052,.081,.078,ink)
  }
  for(const s of [-1,1]){
   put(0,3.65*s,.59,2.5,.21,.22,0xb7b5a8);
   put(.94*s,3.61,1.27,.29,.14,.29,cream,ball);
   put(.94*s,2.49,2.7,.18,.1,.18,0xe63313,ball);
   put(.9*s,-3.67,.96,.28,.12,.27,0xc7371f);
   for(const y of [.89,1.46,2.55])put(1.2*s,-1.07,y,.054,5.12,.076,ink);
   for(let j=0;j<6;j++){
    const z=-3.1+j*.84;
    put(1.16*s,z-.42,2.04,.095,.085,1.03,amber);
    put(1.16*s,z+.42,2.04,.095,.085,1.03,amber);
    vehicleGlass(put(1.18*s,z,2.04,.032,.78,1,0x405668));
    put(1.27*s,z,2.17,.03,.741,.042,cream)
   }
   for(const z of [-2.39,2.98]){
    put(1.21*s,z,.52,1.18,1.18,.055,0x181718,wheelDisk).rotation.z=Math.PI/2;
    put(1.245*s,z,.52,1,1,1,amber,new T.TorusGeometry(.59,.056,6,24,Math.PI)).rotation.y=Math.PI/2;
    put(1.15*s,z,.517,1.03,1.03,.34,ink,wheelDisk).rotation.z=Math.PI/2;
    put(1.34*s,z,.517,.51,.51,.08,0xc1bdaf,wheelDisk).rotation.z=Math.PI/2;
    put(1.39*s,z,.517,.23,.23,.09,ink,wheelDisk).rotation.z=Math.PI/2;
    const hub=new T.Group();hub.position.set(s*1.39,.517,z);
    for(let j=0;j<5;j++)prop(0,.185*Math.sin(j*1.257),.185*Math.cos(j*1.257),.058,.052,.052,ink,ball,hub);
    batchParts(hub);bus.add(hub);wheels.push(hub)
   }
  }
  for(let j=0;j<3;j++)put(-1.24-.16*(2-j),1.99,.44+j*.26,.35,.79,.08,cream);
  for(const z of [1.58,2.39]){
   put(-1.37,z,.67,.54,.067,.64,ink);
   put(-1.24,z,1.76,.06,.058,1.63,cream)
  }
  door=new T.Group();bus.add(door);door.position.set(-1.34,1.53,1.55);
  for(const y of [1.2,1.86,2.4]){
   put(-1.277,1.53,y,.15,.105,.09,ink);
   put(-1.34,1.55,y,.085,.085,.21,0x898477,pole);
   prop(0,.095,y-1.53,.13,.18,.075,ink,box,door)
  }
  prop(0,.42,-.235,.095,.82,.55,amber,box,door);
  for(const z of [.04,.8])prop(0,z,.55,.095,.08,1.03,ink,box,door);
  vehicleGlass(prop(0,.42,.55,.041,.7,1,0x284452,box,door));
  prop(0,.42,1.05,.095,.84,.065,amber,box,door);
  prop(-.063,.7,-.12,.055,.14,.04,ink,box,door);
  put(.56,2.28,1.89,1,1,1,ink,new T.TorusGeometry(.21,.024,5,22)).rotation.x=-.56;
  put(.56,2.3,1.77,.065,.065,.36,ink,pole).rotation.x=-.8;
  batchParts(bus);if(display)return bus;
  const driver=ranchHand(0,0,0x91a7ac,0x83736a);
  driver.root.name='Bus driver';bus.add(driver.root);driver.root.position.set(.56,.93,1.81);
  driver.pose(0,false,'seat');
  for(const {arm,elbow} of driver.arms){arm.rotation.set(-.85,0,0);elbow.rotation.set(-1.24,0,0)}
  busZone=fieldZone(-3.96,6,3.1);busZone.visible=false
 }
 function deploy(){
  fieldUnit('commander',-3.2,17);fieldUnit('rifle',-5,17);
  fieldUnit('rifle',-1.7,17);fieldUnit('gunner',-4.45,19);fieldUnit('medic',-2.7,19);
  for(const [x,z] of [[-16.6,-5.35],[5,-.53],[-12,-5.6],[13,-7]]){
   const guard=fieldUnit('rifle',x,z,true);guard.post=true;
   if(Math.abs(x)>10)guard.watch=true
  }
  patrolUnit(fieldUnit('rifle',-1,-6,true),[[-4,-4],[5,-3],[1,-9]]);
  patrolUnit(fieldUnit('rifle',18,-3,true),[[18,2],[20,6],[19,-5]]);
  const mg=fieldUnit('gunner',-2.6,-13.9,true);mg.watch=mg.post=true;
  speak(ridge.hero,'Round up the ranch hands. We need that bus rolling south.',5)
 }
 function waveIn(){
  wing=sites[0].when<sites[1].when?-1:1;
  say('North road patrol closing fast! Get back to the bus.')
  for(const x of [-1.7,.15,1.9]){
   const foe=fieldUnit('rifle',x,-28,true);
   patrolUnit(foe,[[x,-6],[x*2,1.9],[x<0?-3:3,6]],false)
  }
 }
 function flank(){
  for(const z of [-2,1]){
   const foe=fieldUnit('rifle',wing*28,z,true,-wing*Math.PI/2);
   patrolUnit(foe,[[wing*10,z],[wing*3,4]],false)
  }
  say('Second group on the '+(wing<0?'west':'east')+' flank!');wing=0
 }
 function syncSight(allies,dt){
  const spotted=allies.some(u=>{
   const range=visionRange(u);
   if(D(u.p,circle)>range+5.4)return false;
   return pads.some(([x,z,r])=>{
    const dist=Math.hypot(x-u.p.x,z-u.p.z);
    if(dist>=range+r)return false;
    const k=Math.min(1,r/(dist||1));
    return canSee(u,V(x+(u.p.x-x)*k,z+(u.p.z-z)*k))
   })
  });
  pattern.visible=clearFog||spotted;
  standingWheat.visible=!pattern.visible;
  if(spotted&&!discovered){
   discovered=true;say('Crop circles! Who parked a saucer in the wheat?');
   if(volume&&typeof Audio!=='undefined'){
    const cue=new Audio('audio/Arrival.wav');cue.volume=.28*volume;cue.play().catch(()=>{})
   }
  }
  bird.root.visible=inTeamSight(allies,bird.root.position);
  const inside=u=>alive(u)&&Math.abs(u.p.x+14)<4&&Math.abs(u.p.z+10)<3.5;
  const reveal=units.some(u=>inside(u)&&(!u.enemy||inTeamSight(allies,sight(u))))||
   workers.some(w=>!w.seated&&inside(w)&&inTeamSight(allies,w.p));
  for(const {material:m} of roof.children){
   m.opacity+=((reveal?.12:1)-m.opacity)*Math.min(1,dt*16);
   m.depthWrite=!reveal
  }
 }
 function tick(dt){
  rotating.rotation.z+=dt*.64;
  gate.slide=clamp(gate.slide+(gate.open?1:-1)*dt*1.35,0,1);
  gate.panel.position.z=12+4.2*smooth(gate.slide);
  if(gate.open&&gate.slide===1&&!gate.block.destroyed){gate.block.destroyed=true;sceneryVersion++}
  for(const cow of cows){
   if(cow.hp)cow(clock);
   else{
    const k=smooth((clock-cow.fell)/.65);
    cow.root.rotation.z=k*Math.PI/2;cow.p.y=k*.49
   }
  }
  const allies=team(),hostile=units.filter(v=>v.enemy&&alive(v));
  bird(dt,allies);
  cache();
  for(const s of sites)if(!s.when&&allies.some(v=>D(v.p,s)<2.35)&&!hostile.some(v=>D(v.p,s)<4)){
   s.when=clock;s.zone.visible=false;
   if(s===sites[0]){
    operation.speaker=workers[0];speak(operation.speaker,'Thank you!',2.5);
    say('Barn clear. Ranch hands headed to the bus.')
   }else{
    operation.speaker=workers[3];speak(operation.speaker,'Thank you!',2.5);
    say('Windpump secured. The ranch hand is headed to the bus.')
   }
  }
  if(!wave&&sites.every(s=>s.when)){wave=clock;busZone.visible=true;waveIn()}
  for(const [i,w] of workers.entries()){
   if(!w.hp||w.seated)continue;
   if(w.site.when&&clock-w.site.when>i*.65){
    const p=w.root.position;
    if(!w.path){
     w.seat=evacuated+workers.filter(v=>v.path&&!v.seated).length;
     const z=6-2.18+w.seat*.91;
     w.path=[...route(p,V(-2.1,7.99),.46),V(-1.54,7.99,.45),V(-1.2,7.99,1),V(0,7.99,1),V(0,z,1),V(-.71,z,1)]
    }
    const target=w.path[0];
    if(!target){
     w.p=p.clone();bus.attach(w.root);w.root.rotation.set(0,0,0);w.seated=true;evacuated++;w.pose(clock,false,'seat');continue
    }
    const d=p.distanceTo(target);
    w.root.rotation.y=Math.atan2(target.x-p.x,target.z-p.z);
    p.lerp(target,Math.min(1,2.8*dt/(d||1)));
    if(d<=2.8*dt)w.path.shift()
   }
   w.pose(clock+i,!!w.path,w.p.y>.72?'aisle':!w.site.when||clock<w.flinch?'fear':'safe')
  }
  door.rotation.y=-1.51*smooth((clock-(Math.min(...sites.map(s=>s.when||clock))))*2)*(1-smooth(driving*2));
  if(!wave)return;
  if(!driving){
   if(allies.some(v=>D(v.p,busZone.position)<3.1)&&!hostile.some(v=>D(v.p,busZone.position)<4.5))defence+=dt;
   if(wing&&defence>=3)flank();
   if(!lastWave&&defence>=10){
    lastWave=true;
    for(const x of [-2,2])patrolUnit(fieldUnit('rifle',x,-21,true),[[x,-6],[x*1.6,6]],false);
    say('Last patrol on the north road! Hold the bus!')
   }
   if(defence<holdSeconds||evacuated<workers.length)return;
   clearStrip(clearing,2.15,8,fieldLimit);
   operation.cinematic=true;
   for(const u of units)u.circle.visible=false;
   for(const s of shots)s.m.visible=false;
   for(const e of effects)if(!e.rest&&!e.dry)e.m.visible=false;
   busZone.visible=false;busBlock.destroyed=true;sceneryVersion++;
   sound(312,.062,.45);sound(398,.06,.45);
   rangeView(V(0,7,1.35),10,-1.21,23);
   driving=.001
  }
  if(!clearStripStep(clearing,dt))return;
  driving+=dt;
  bus.position.z=6+1.84*Math.max(0,driving-.72)**2;
  for(const hub of wheels)hub.rotation.x=(bus.position.z-6)/.517;
  bus.rotation.x=.012*Math.sin(driving*9)*Math.min(1,driving);
  if(driving>1)focus.z=Math.min(24,bus.position.z+1);
  if(driving>3.95)fieldWin('Copper Ranch evacuated')
 }
 function goal(){
  if(driving&&clearing.some(v=>v.path.length))return 'Clearing the road for the bus.';
  if(driving)return 'All four aboard. The county road is open!';
  if(!wave){
   const next=sites.filter(s=>!s.when).map(s=>s.name).join(' and ');
   return 'Reach '+next+' and clear nearby guards. '+evacuated+'/4 aboard.'
  }
  return 'Hold the gold ring by the bus. Keep Blue outside. '+Math.min(holdSeconds,Math.floor(defence))+'/'+holdSeconds+' s  ·  '+evacuated+'/4 aboard.'
 }
 function objectives(){
  return {main:[...sites.map(s=>['Secure the '+s.name,s.when]),['Board ranch hands · '+evacuated+'/4',evacuated===workers.length],
   wave&&['Hold the bus perimeter · '+holdSeconds+' s',defence>=holdSeconds]],
   optional:[['Collect county emergency stores',cache.collected]]}
 }
 return {syncSight,gateAt,toggleGate,penEntry,gateLabel:()=>gate.open?'Right-click to close':'Right-click to open',get civilians(){return workers.concat(cows)},objectives,makeBus,inField,eggTotal:2,eggFound:()=>Number(!!bird.found)+Number(discovered),title:'Last Bus at Copper Ranch',brief:'The last county bus is waiting. Keep all four ranch hands alive. Enter the barn and secure the windpump, then defend the bus while the ranch hands board.',
  ground:0x9b9b4f,edge:0x8a6343,clearEdge:(x,z)=>Math.abs(x)<5,build,deploy,tick,goal,
  markers:()=>driving?[]:wave?[[-4,6,'Hold the bus']]:sites.filter(s=>!s.when).map(s=>[s.x,s.z,s.name])}
}


