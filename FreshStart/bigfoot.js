'use strict';
// Bigfoot: one skinned coat over a jointed frame, a face with a jaw that opens, hands that close and eyes
// that can burn. `sasquatchModel` builds one, and every map with a Bigfoot uses it. A pose is a plain set
// of numbers, so any two can be blended: `m.apply(m.mix(m.run(phase,speed),m.roar(t),k))`.
//
// Hair: every strand lies along the limb, lifts off the skin and is light at the tip. It takes the bone
// weights of the skin it grows from, so it bends with it.
function furred(g,count,long,seed,flow,keep=()=>true){
 const roll=sceneryRandom(seed),A=g.attributes,n0=A.position.count,pos=[...A.position.array],nor=[...A.normal.array],rgb=[...A.color.array],ids=[...g.index.array];
 const bones=A.skinIndex&&[...A.skinIndex.array],loads=A.skinWeight&&[...A.skinWeight.array],n=new T.Vector3(),p=new T.Vector3(),d=new T.Vector3(),side=new T.Vector3(),q=new T.Vector3();
 for(let k=0;k<count;k++){
  const i=Math.floor(roll()*n0);p.fromBufferAttribute(A.position,i);n.fromBufferAttribute(A.normal,i);
  if(!keep(p.x,p.y,p.z))continue;
  // Neighbours lean the same way, which gathers the hair in locks.
  const curl=terrainNoise(p.x*9+4,p.z*9+p.y*7,1,6)-.5;
  d.copy(flow(p,n,i));d.x+=curl*.9;d.z+=(terrainNoise(p.x*8,p.y*9+p.z*6,1,2)-.5)*.7;d.addScaledVector(n,-d.dot(n));
  if(d.lengthSq()<.02)d.set(n.z*.3,-.2,-1).addScaledVector(n,-d.dot(n));d.normalize();
  const l=long*(.55+.9*roll()),w=l*(.13+.06*roll()),tone=.62+.5*roll(),at=pos.length/3;side.crossVectors(n,d).normalize();
  for(const [along,out,wide,shade] of [[-.06,-.1,1,.6],[-.06,-.1,-1,.6],[.5,.23,.72,1],[.5,.23,-.72,1],[1,.16+.16*roll(),0,1.45]]){
   q.copy(p).addScaledVector(d,l*along).addScaledVector(n,l*out).addScaledVector(side,w*wide);pos.push(q.x,q.y,q.z);
   nor.push(n.x+d.x*.25,n.y+d.y*.25,n.z+d.z*.25);const c=tone*shade;rgb.push(A.color.getX(i)*c,A.color.getY(i)*c,A.color.getZ(i)*c);
   if(bones)for(let b=0;b<4;b++){bones.push(A.skinIndex.array[i*4+b]);loads.push(A.skinWeight.array[i*4+b])}
  }
  ids.push(at,at+1,at+2,at+1,at+3,at+2,at+2,at+3,at+4)
 }
 const h=new T.BufferGeometry();for(const [name,list,size] of [['position',pos,3],['normal',nor,3],['color',rgb,3],...(bones?[['skinWeight',loads,4]]:[])])h.setAttribute(name,new T.Float32BufferAttribute(list,size));
 if(bones)h.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4));h.setIndex(ids);return h
}
// Share each point of a skin among the bones around it. A bone is a line with a thickness.
function weigh(g,lines){
 const P=g.attributes.position,bones=[],loads=[];
 for(let i=0;i<P.count;i++){
  const x=P.getX(i),y=P.getY(i),z=P.getZ(i);
  const near=lines.map(([a,b,r],k)=>{const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(y-a.y)*dy+(z-a.z)*dz)/(dx*dx+dy*dy+dz*dz),0,1);return [k,(Math.hypot(x-a.x-dx*t,y-a.y-dy*t,z-a.z-dz*t)/r+.12)**-7]}).sort((a,b)=>b[1]-a[1]).slice(0,4);
  const sum=near.reduce((s,v)=>s+v[1],0);for(let k=0;k<4;k++){bones.push(near[k]?.[0]??0);loads.push(near[k]?near[k][1]/sum:0)}
 }
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(loads,4));return g
}
let coatMaterial,emberMap;
function coatMesh(parent,g,bones){
 coatMaterial??=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide,skinning:true});
 const m=new T.SkinnedMesh(g,coatMaterial);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;parent.add(m);parent.updateWorldMatrix(true,true);m.bind(new T.Skeleton(bones));return m
}
// `silver` is an old one: grey across the back and shoulders.
function sasquatchModel(x,z,{silver=false}={}){
 const root=site(x,z),joint=(parent,x,y,z)=>{const b=new T.Bone();b.position.set(x,y,z);parent.add(b);return b};
 const fur=0x4b301d,dark=0x2b1a10,lite=0x6d4a2d,hide=0x5f4a40,deep=0x382721,lip=0x47302b;
 root.name='Sasquatch';
 const body=joint(root,0,0,0),chest=joint(body,0,.22,-.02),head=joint(chest,0,.79,.12),jaw=joint(head,0,.03,.02),arms=[],legs=[];
 for(const q of [-1,1]){
  const girdle=joint(chest,q*.13,.7,-.03),arm=joint(girdle,q*.33,-.08,.03),fore=joint(arm,q*.04,-.56,0),hand=joint(fore,0,-.49,.035),knuckle=joint(hand,0,-.13,0),tip=joint(knuckle,-q*.008,-.05,0),thumb=joint(hand,-q*.012,-.07,.055);
  arms.push({girdle,arm,fore,hand,knuckle,tip,thumb});
  const leg=joint(body,q*.18,-.06,-.02),shin=joint(leg,0,-.52,0),foot=joint(shin,0,-.43,0);foot.scale.setScalar(1.22);legs.push({leg,shin,foot})
 }
 const coat=(px,py,pz,up)=>{const n=terrainNoise(px*9+3,py*4+pz*7,1,5);return [n>.62?lite:n<.4||up<-.45?dark:fur,.9+.16*up]};
 // The coat is cut with the arms held out, so an arm never melts into the ribs.
 const spread=k=>{arms.forEach(({arm},i)=>arm.rotation.z=(i?1:-1)*.6*k);legs.forEach(({leg},i)=>leg.rotation.z=(i?1:-1)*.1*k);body.updateWorldMatrix(true,true)};
 const frame=[body,chest,...arms.flatMap(a=>[a.arm,a.fore]),...legs.flatMap(l=>[l.leg,l.shin]),...arms.map(a=>a.girdle)];
 spread(1);
 const inBody=(o,a,b,c)=>body.worldToLocal(o.localToWorld(new T.Vector3(a,b,c)));
 if(!skins.has('sasquatch')){
  // A limb is drawn along its own bone, then carried to where the bone is.
  const along=(o,list)=>list.map(([a,b,c,r,d,e,f,s,k])=>{const p=inBody(o,a,b,c),t=inBody(o,d,e,f);return ['c',p.x,p.y,p.z,r,t.x,t.y,t.z,s,k]});
  const g=skin('sasquatch bare',[
   ['e',0,-.01,-.02,.29,.24,.22,.12],['e',0,.28,.05,.32,.33,.255,.14],['e',0,.66,-.03,.42,.31,.28,.14],['e',0,.86,-.15,.33,.2,.2,.14],
   ...both([['e',.17,.72,.165,.19,.14,.11,.07],['e',.29,.56,-.1,.15,.28,.17,.12],['c',.09,1.03,-.07,.15,.4,.88,-.05,.13,.12],['e',.14,-.09,-.13,.165,.18,.15,.1]]),
   ...arms.flatMap(({arm,fore},i)=>{const q=i?1:-1;return [...along(arm,[[0,.0,0,.185,0,-.1,0,.165,.1],[q*.005,-.1,.02,.142,q*.03,-.34,.025,.118,.06],[q*.02,-.14,-.05,.1,q*.03,-.36,-.045,.085,.05],[q*.03,-.34,0,.108,q*.04,-.56,0,.084,.05]]),...along(fore,[[0,0,0,.09,0,-.1,.01,.12,.05],[0,-.1,.01,.12,0,-.24,.012,.104,.05],[0,-.24,.01,.1,0,-.48,.035,.062,.05]])]}),
   ...legs.flatMap(({leg,shin},i)=>[...along(leg,[[0,-.04,0,.19,0,-.2,.01,.175,.1],[0,-.2,.015,.172,0,-.52,.01,.112,.06],[(i?1:-1)*.03,-.16,.07,.1,0,-.42,.06,.08,.06]]),...along(shin,[[0,0,.01,.112,0,-.43,0,.074,.05],[0,-.08,-.05,.085,0,-.26,-.045,.085,.05]])])
  ],.034,coat,.012);
  const far=(o,a,b,c)=>inBody(o,a,b,c),lines=[[far(body,0,-.12,0),far(body,0,.2,0),.3],[far(chest,0,.12,0),far(chest,0,.66,-.05),.34],
   ...arms.flatMap(({arm,fore})=>[[far(arm,0,-.04,0),far(fore,0,0,0),.15],[far(fore,0,0,0),far(fore,0,-.5,.03),.11]]),...legs.flatMap(({leg,shin})=>[[far(leg,0,-.1,0),far(shin,0,0,0),.17],[far(shin,0,0,0),far(shin,0,-.45,0),.11]]),...arms.map(({girdle,arm})=>[far(girdle,0,0,0),far(arm,0,-.02,0),.2])];
  weigh(g,lines);
  const ways=lines.map(([a,b],i)=>i<2||i>9?new T.Vector3(0,-1,-.12):b.clone().sub(a).normalize());
  skins.set('sasquatch',furred(g,5200,.115,5,(p,n,i)=>{const w=g.attributes.skinIndex.array[i*4],v=ways[w].clone();if(n.y>.6)v.set(p.x*1.6,-.25,p.z<0?-1:.4);return v}))
 }
 let coatShape=skins.get('sasquatch');
 if(silver){
  if(!skins.has('sasquatch silver')){
   const g=coatShape.clone(),P=g.attributes.position,C=g.attributes.color,ash=new T.Color(0x8d8880).convertSRGBToLinear(),c=new T.Color();
   for(let i=0;i<P.count;i++){const k=.85*smooth((-P.getZ(i)+.06+.12*terrainNoise(P.getX(i)*7,P.getY(i)*7,1,3))/.16)*smooth((P.getY(i)+.05)/.3)*smooth((.75-Math.abs(P.getX(i)))/.2);c.fromBufferAttribute(C,i);const lum=(c.r+c.g+c.b)*5;c.lerp(ash.clone().multiplyScalar(Math.min(1.5,lum)),k);C.setXYZ(i,c.r,c.g,c.b)}
   skins.set('sasquatch silver',g)
  }
  coatShape=skins.get('sasquatch silver')
 }
 const pelt=coatMesh(root,coatShape,frame);pelt.name='Pelt';spread(0);
 // Face: a shelf of brow over sunken eyes, a flat broad nose, a long upper lip and a heavy jaw.
 const face=(a,b,c)=>c>.085&&b<.17&&Math.abs(a)<(b>.05?.112:.088)-.012*Math.sin(b*70);
 const mug=(a,b,c,up)=>{
  if(!face(a,b,c))return coat(a,b+2,c,up);
  const q=Math.abs(a),eye=Math.hypot((q-.052)*.85,(b-.122)*1.2);
  if(b<.004)return [lip,.9+.1*up];
  if(eye<.036)return [0x1d120f,.8+.2*eye/.036];
  const crease=Math.abs(q-.05-(.075-b)*.55)<.006&&b<.08||b>.148&&Math.sin(b*300+a*20)>.55||Math.abs(q-.012)<.003&&b>.09;
  return [hide,(crease?.6:1)*(.92+.18*up-.6*Math.max(0,q-.06))]
 };
 const back=(p,n)=>new T.Vector3(p.x*2.2,p.y>.22?-.35:-1,-.9+(p.z>.05?-.3:.4));
 if(!skins.has('sasquatch head')){
  const g=skin('sasquatch skull',[
   ['e',0,.15,-.015,.148,.165,.16,.06],['e',0,.3,-.075,.058,.12,.125,.09],['e',0,.0,-.11,.185,.2,.13,.1],
   ...both([['c',.096,.158,.13,.031,.02,.17,.166,.037,.028],['e',.09,.082,.12,.045,.034,.045,.03],['e',.145,.03,-.005,.05,.18,.095,.06]]),
   ['c',0,.15,.158,.02,0,.08,.174,.03,.024],['e',0,.026,.148,.088,.04,.064,.03],['c',-.05,.006,.182,.016,.05,.006,.182,.016,.018]],.0125,mug,.004);
  skins.set('sasquatch head',furred(g,1500,.075,6,back,(a,b,c)=>!face(a,b,c)&&!(c>.12&&b<.2)))
 }
 skinMesh(head,skins.get('sasquatch head'));
 // The nose is wide and flat, like a person's more than an ape's: a low bridge, a blunt tip and flared
 // wings folded over nostrils that open downward.
 if(!skins.has('sasquatch nose'))skin('sasquatch nose',[
  ['c',0,.142,.166,.017,0,.078,.186,.021,.014],['e',0,.06,.196,.021,.0165,.017,.014],...both([['e',.031,.0545,.183,.02,.0165,.02,.011],['e',.047,.05,.172,.011,.013,.017,.008]])],.0058,(a,b,c,up)=>{
   const q=Math.abs(a);
   if(up<-.12&&Math.hypot(q-.024,(c-.188)*.8)<.0145)return [0x120908,1];
   const wing=Math.abs(Math.hypot(q-.036,b-.053)-.0185)<.0028&&b>.052&&q>.02;
   return [hide,(wing?.62:1)*(.95+.2*up)]
  },.0015);
 skinMesh(head,skins.get('sasquatch nose'));
 if(!skins.has('sasquatch jaw')){
  const chop=(a,b,c,up)=>c>.075&&b>-.105&&Math.abs(a)<.085?[b>-.05?lip:hide,(b>-.05?1.05:.85)+.14*up]:coat(a,b+2,c,up);
  const g=skin('sasquatch chin',[['e',0,-.078,.108,.07,.036,.055,.03],['e',0,-.085,.03,.115,.05,.1,.05],['e',0,-.15,.055,.105,.1,.075,.07],['c',-.045,-.047,.152,.015,.045,-.047,.152,.015,.016]],.0125,chop,.003);
  skins.set('sasquatch jaw',furred(g,520,.095,16,()=>new T.Vector3(0,-1,-.1),(a,b,c)=>b<-.1||c<.07))
 }
 skinMesh(jaw,skins.get('sasquatch jaw'));
 // Behind the lips: gums, tongue and teeth with long canines.
 prop(0,.085,.0,.13,.13,.05,0x2c0b09,ball,head);prop(0,.075,-.055,.1,.12,.03,0x2c0b09,ball,jaw);prop(0,.09,-.042,.062,.12,.026,0x7c3733,ball,jaw);
 const upper=sculpt(3),lower=sculpt(4);
 for(let k=-4;k<=4;k++){const a=k*.27,X=.05*Math.sin(a),Z=.108+.056*Math.cos(a),fang=Math.abs(k)===2,l=fang?.028:.015;upper.geo(gem(),X,.0-l*.45,Z,.0085,l,.008,0xd8c9a0,0,a);lower.geo(gem(),X*.93,-.044+l*.35,Z-.026,.008,fang?.026:.014,.008,0xcdbd94,0,a)}
 upper.mesh(head);lower.mesh(jaw);
 // Eyes. They only show red while `ember` is above zero.
 const iris=new T.MeshStandardMaterial({color:new T.Color(0x7a4a1c).convertSRGBToLinear(),roughness:.3}),coals=new T.MeshBasicMaterial({color:0xff1808,transparent:true,opacity:0,depthWrite:false}),halos=[];
 if(!emberMap&&typeof Image!=='undefined'){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),f=g.createRadialGradient(32,32,0,32,32,32);f.addColorStop(0,'#ffd0a0');f.addColorStop(.12,'#ff3a18');f.addColorStop(.4,'#d4100855');f.addColorStop(1,'#a0000000');g.fillStyle=f;g.fillRect(0,0,64,64);emberMap=new T.CanvasTexture(c)}
 const glare=new T.SpriteMaterial({map:emberMap||null,color:0xff5030,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,fog:false});
 for(const q of [-1,1]){
  prop(q*.053,.15,.123,.038,.03,.026,0x8d7a5c,ball,head);const e=prop(q*.052,.163,.122,.024,.012,.024,0x8a4a16,ball,head);e.material=iris;prop(q*.052,.1685,.122,.012,.006,.013,0x0b0705,ball,head);prop(q*.052+.005,.171,.128,.004,.004,.004,0xfff4dc,ball,head);
  const coal=new T.Mesh(ball,coals);coal.scale.set(.036,.03,.02);coal.position.set(q*.052,.1225,.166);head.add(coal);
  const s=new T.Sprite(glare);s.position.set(q*.052,.122,.2);s.scale.setScalar(.001);head.add(s);halos.push(s)
 }
 // Shut, once it is dead.
 const lids=[-1,1].map(q=>{const l=prop(q*.0525,.158,.1235,.052,.042,.037,0x59453b,ball,head);prop(0,.42,-.2,.86,.2,.07,0x1d120f,ball,l);l.visible=false;return l});
 function ember(k){coals.opacity=k;glare.opacity=.95*k;for(const s of halos){s.visible=k>.01;s.scale.setScalar(.001+.23*k)}}ember(0);
 // Hands close at two knuckles and the thumb.
 for(const [i,q] of [-1,1].entries()){
  const {hand,knuckle,tip,thumb}=arms[i],key='sasquatch hand'+q;
  if(!skins.has(key+' done')){
   const digits=[[-.056,.235,.019],[-.019,.262,.021],[.019,.252,.0205],[.054,.21,.0175]],bones=[['e',0,-.02,0,.05,.055,.056,.03],['e',0,-.085,0,.038,.078,.076,.03],['e',-q*.012,-.1,.045,.028,.042,.028,.02]];
   for(const [w,l,r] of digits){
    const kz=-w,y0=-.13,a=l-.13,p1=[-q*.008,y0-a*.48,kz],p2=[-q*.026,y0-a*.8,kz*.98],p3=[-q*.05,y0-a*1.02,kz*.96];
    bones.push(['c',0,y0,kz,r*1.08,...p1,r,.008],['c',...p1,r*1.02,...p2,r*.94,.005],['c',...p2,r*.95,...p3,r*.7,.005])
   }
   bones.push(['c',-q*.012,-.06,.05,.028,-q*.024,-.115,.092,.023,.014],['c',-q*.024,-.115,.092,.023,-q*.04,-.165,.1,.0165,.006]);
   const g=skin(key,bones,.0095,(a,b,c,up,out)=>{
    if(b>-.03||out*q>.35&&b>-.1)return coat(a,b+4,c,up);
    const fold=out*q>.3&&(Math.abs(b+.132)<.01||Math.abs(b+.185)<.008);
    return [out*q>.2?deep:hide,(fold?1.3:1)*(.95+.12*up)]
   }),P=g.attributes.position,slot=[],load=[];
   for(let k=0;k<P.count;k++){
    const b=P.getY(k),c=P.getZ(k),t=smooth((c-.062)/.014)*smooth((.19+b)/.012+.5)*smooth((-.06-b)/.03),f=(1-t)*smooth((-.115-b)/.03),e=f*smooth((-.172-b)/.024);
    slot.push(0,1,2,3);load.push(1-t-f,f-e,e,t)
   }
   g.setAttribute('skinIndex',new T.Uint16BufferAttribute(slot,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(load,4));
   skins.set(key+' done',furred(g,240,.05,9,()=>new T.Vector3(0,-1,-.2),(a,b)=>b>-.075))
  }
  // The hand hangs straight from its bone while it is fitted.
  const m=new T.SkinnedMesh(skins.get(key+' done'),coatMaterial);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;hand.add(m);
  const lift=(x,y,z)=>new T.Matrix4().makeTranslation(-x,-y,-z);m.bindMode='attached';
  m.bind(new T.Skeleton([hand,knuckle,tip,thumb],[lift(0,0,0),lift(0,-.13,0),lift(-q*.008,-.18,0),lift(-q*.012,-.07,.055)]),new T.Matrix4());
  const {foot}=legs[i],sole='sasquatch foot'+q;
  if(!skins.has(sole+' done')){
   const pad=[['e',0,-.03,-.02,.08,.085,.092,.05],['e',0,-.075,.04,.086,.045,.15,.04],['e',0,-.082,.16,.094,.036,.08,.03],['e',0,-.08,-.075,.072,.04,.06,.03]];
   for(let k=0;k<5;k++)pad.push(['c',q*(-.066+k*.034),-.09,.2-k*k*.004,.017-.001*k,q*(-.074+k*.0385),-.092,.268-k*k*.0065-(k?0:.004),(k?.022:.03)-.0018*k,.006]);
   const g=skin(sole,pad,.0125,(a,b,c,up)=>c>.15||b<-.095?[up>.5&&c>.255?0x7a6355:hide,.88+.14*up]:coat(a,b,c,up),.002);
   skins.set(sole+' done',furred(g,330,.06,12,(p)=>new T.Vector3(0,-.6,.7),(a,b,c)=>c<.15&&b>-.075))
  }
  skinMesh(foot,skins.get(sole+' done'))
 }
 // Two bones from hip to ankle, in the plane it walks in.
 const THIGH=.52,CALF=.43,HEEL=.15;
 function stand(i,ankle,pitch,lean,height){
  const {leg,shin,foot}=legs[i],c=Math.cos(lean),n=Math.sin(lean),up=ankle.u-height,y=up*c+ankle.f*n+.06,f=-up*n+ankle.f*c+.02;
  const d=clamp(Math.hypot(y,f),.3,THIGH+CALF-.002),a=Math.atan2(f,-y),A=Math.acos((THIGH*THIGH+d*d-CALF*CALF)/(2*THIGH*d)),B=Math.acos((CALF*CALF+d*d-THIGH*THIGH)/(2*CALF*d));
  leg.rotation.x=-(a+A);shin.rotation.x=A+B;foot.rotation.x=pitch-lean-B+a
 }
 const close=(i,k)=>{const q=i?1:-1,{knuckle,tip,thumb}=arms[i];knuckle.rotation.z=-q*1.25*k;tip.rotation.z=-q*1.3*k;thumb.rotation.z=-q*.7*k;thumb.rotation.x=.5*k};
 // ---- Poses. Angles in radians. Arms are [shoulder x,y,z, elbow x,y,z, wrist x,y,z] and feet {f ahead, u up, p pitch}.
 const base=()=>({y:1.05,sx:0,sz:0,lean:.16,twist:0,roll:0,chest:[.12,0,0],head:[-.26,0,0],jaw:0,grip:[.3,.3],out:.05,shrug:[[0,0],[0,0]],arms:[-1,1].map(q=>[-.06,0,q*.12,-.32,0,0,.1,0,-q*.1]),feet:[0,1].map(()=>({f:0,u:HEEL,p:0}))});
 const reach=new T.Vector3();
 // The shoulder blade does part of the work: it rides up as the arm lifts and slides forward as it reaches.
 function shoulders(shrug){arms.forEach(({girdle,arm},i)=>{const q=i?1:-1;reach.set(0,-1,0).applyQuaternion(arm.quaternion);const up=(1+reach.y)/2;girdle.rotation.set(0,-q*(.42*reach.z+(shrug?.[i][1]||0)),q*(.62*up*up+.14*Math.max(0,q*reach.x)+(shrug?.[i][0]||0)))})}
 function apply(P){
  body.position.set(P.sx,P.y,P.sz);body.rotation.set(P.lean,P.twist,P.roll);chest.rotation.set(...P.chest);head.rotation.set(...P.head);jaw.rotation.x=P.jaw;
  arms.forEach(({arm,fore,hand},i)=>{const a=P.arms[i];arm.rotation.set(a[0],a[1],a[2]);
   fore.rotation.set(a[3],a[4],a[5]);hand.rotation.set(a[6],a[7],a[8]);close(i,P.grip[i])});shoulders(P.shrug);
  P.feet.forEach((f,i)=>{stand(i,f,f.p,P.lean,P.y);legs[i].leg.rotation.z=(i?1:-1)*P.out-P.roll})
 }
 const mix=(a,b,k)=>typeof a==='number'?a+(b-a)*k:Array.isArray(a)?a.map((v,i)=>mix(v,b[i],k)):Object.fromEntries(Object.keys(a).map(n=>[n,mix(a[n],b[n],k)]));
 // Metres covered by one full cycle, two steps, at a given speed. Add speed*dt/stride(speed) to the phase and the feet do not slide.
 const stride=v=>v<2?1.35+.35*v:Math.min(3.6,2.05+.3*(v-2));
 function run(phase,v){
  const P=base(),k=smooth((v-1.5)/3.2),go=smooth(v/.6),down=.6-.31*k,reach=down*stride(v)/2*go,w=2*Math.PI*phase;
  for(const i of [0,1]){
   const u=((phase+i*.5)%1+1)%1,s=u<down?0:(u-down)/(1-down),f=P.feet[i],c=Math.cos(w+i*Math.PI);
   f.f=(u<down?reach*(1-2*u/down):reach*(2*smooth(s)-1));f.u=HEEL+go*((.16+.34*k)*Math.sin(Math.PI*s)**1.2*(1-.35*s)+(u<down?.09*smooth((u/down-.65)/.35)*(1+k):.09*(1+k)*(1-smooth(s*3))));
   f.p=go*(u<down?.5*smooth((u/down-.6)/.4):(.5+.5*k)*(1-smooth(s*1.7))-.3*smooth((s-.6)/.4));
   // Each arm goes with the far leg. They swing low at a walk and pump at a run.
   const a=P.arms[i],q=i?1:-1,late=Math.cos(w+i*Math.PI-.75),last=Math.cos(w+i*Math.PI-1.35);
   // The upper arm leads, the forearm trails it and the hand trails that. The elbow swings out behind and in across the front.
   a[0]=go*(.4+.42*k)*c-.08-.12*k;a[1]=-q*go*(.16+.2*k)*c;a[2]=q*(.12+.1*k+go*(.05+.12*k)*c);a[3]=-.3-(.75*k+.22*go)*(1-.55*late)*go;a[5]=q*go*.14*k*(1-late);a[6]=.1+go*(.16+.2*k)*last;a[8]=-q*(.1+.1*k);P.grip[i]=.3+.25*k;
   P.shrug[i]=[go*(.05+.07*k)*Math.cos(2*w+.6)+.05*k,-go*(.05+.1*k)*late]
  }
  P.y=1.03-.1*k+go*(.022+.035*k)*Math.cos(2*w-(k*1.3+.4));P.lean=.16+.24*k;P.twist=-.1*go*Math.cos(w)*(1+k*.4);P.roll=go*.035*Math.sin(w);
  P.chest=[.12+.1*k,go*(.2+.12*k)*Math.cos(w),-go*.03*Math.sin(w)];P.head=[-.26-.24*k,-go*.09*Math.cos(w),0];P.jaw=.16*k;P.out=.02;return P
 }
 function idle(t){
  const P=base(),b=Math.sin(t*1.7),s=Math.sin(t*.5);P.y+=.01*b;P.chest[0]+=.03*b;P.sx=.045*s;P.roll=-.03*s;P.chest[2]=.04*s;P.head=[-.26-.02*b,.5*Math.sin(t*.43)*smooth(Math.abs(Math.sin(t*.215))*2-.4),0];
  P.arms.forEach((a,i)=>{a[0]+=.03*Math.sin(t*.8+i*2);a[2]+=(i?1:-1)*.02*b;a[3]-=.04*b;P.shrug[i]=[.05*b,.04*s]});P.grip=[.3+.12*Math.sin(t*.6),.3+.12*Math.sin(t*.7+1)];return P
 }
 // Leaning out from behind a trunk in front of it. `side` is 1 for its left, -1 for its right. The far hand holds the bark.
 function lean(k,side=1){
  const P=base(),far=side>0?0:1,near=1-far;P.sx=side*.3*k;P.roll=-side*.27*k;P.y-=.05*k;P.lean=.12;P.chest=[.1,-side*.1*k,-side*.2*k];P.head=[-.14,-side*.12*k,side*.3*k];
  P.arms[far]=[-1.25*k-.06*(1-k),0,-side*(.12-.05*k)*(1-k)+side*.4*k,-.75*k-.32*(1-k),0,0,-.25*k,0,side*.3*k];P.grip[far]=.3+.3*k;P.arms[near][2]=side*(.12+.1*k);P.arms[near][0]=.12*k;P.feet[near].f=-.06*k;P.feet[far].f=.05*k;return P
 }
 const span=(t,a,b)=>smooth((t-a)/(b-a));
 // Up on its toes, arms wide, mouth open. t is 0 to 1.
 function roar(t){
  const P=base(),k=span(t,0,.22)*(1-span(t,.82,1)),shake=k*Math.sin(t*95)*.018;P.y+=.03*k;P.lean=.16-.22*k;P.chest=[.12-.3*k,0,shake];P.head=[-.26-.3*k+shake,shake*2,shake];P.jaw=.72*k;P.out=.05+.1*k;
  P.arms=[-1,1].map((q,i)=>[-.06-.25*k,0,q*(.12+.75*k),-.32-.75*k,0,q*.1*k,-.2*k,0,-q*.1+shake]);P.shrug=[0,1].map(()=>[.2*k,-.25*k]);P.grip=[.3+.25*k,.3+.25*k];return P
 }
 // Upright, head back, fists drumming on the chest by turns. Four beats a second. t is 0 to 1 over `long` seconds.
 function beat(t,long=1.8){
  const P=base(),k=span(t,0,.16)*(1-span(t,.86,1)),w=2*Math.PI*2*t*long;P.y+=.04*k;P.lean=.16-.2*k;P.twist=.07*k*Math.sin(w);P.chest=[.12-.26*k,.16*k*Math.sin(w),0];P.head=[-.26-.24*k,-.14*k*Math.sin(w),0];P.jaw=.62*k;P.out=.05+.12*k;
  P.arms=[-1,1].map(q=>{const o=.5+.5*q*Math.sin(w);return [-.06-(.5+.1*o)*k,-q*.55*k,q*(.12+(.3+.4*o)*k),-.32-(1.75-.5*o)*k,0,0,.1-.2*k,0,-q*.1]});P.shrug=[-1,1].map(q=>[.12*k,(.12-.24*(.5+.5*q*Math.sin(w)))*k]);P.grip=[.3+.7*k,.3+.7*k];return P
 }
 // Low to the ground and slow, with its eyes on somebody off to one side. `look` is how far the head turns.
 function prowl(phase,v,look){
  const P=run(phase,v);P.y-=.13;P.lean+=.3;P.chest[0]+=.14;P.chest[1]+=.25*look;P.head=[-.62,clamp(.75*look,-1.1,1.1),0];P.jaw=.14;for(const [i,a] of P.arms.entries()){a[0]-=.2;a[2]+=(i?1:-1)*.12;P.shrug[i][0]+=.12}return P
 }
 // Giving ground with its face to them, and blowing hard.
 function huff(phase,v,t){
  const P=run(phase,v),b=Math.sin(t*9);P.y+=.02*b-.06;P.lean+=.12;P.chest[0]+=.1*b;P.head=[-.42-.08*b,.12*Math.sin(t*3),0];P.jaw=.2+.16*b;for(const i of [0,1]){P.arms[i][2]+=(i?1:-1)*.22;P.shrug[i]=[.12*b,.06*b]}return P
 }
 // Both fists come up over the head and down through whatever is in front. The blow lands at t = .5.
 function smash(t){
  const P=base(),up=span(t,0,.36)*(1-span(t,.4,.5)),hit=span(t,.4,.5)*(1-span(t,.66,1)),cock=span(t,.24,.4)*(1-span(t,.43,.5));P.y+=.05*up-.24*hit;P.lean=.16-.3*up+.42*hit;P.chest=[.12-.34*up+.42*hit,0,0];P.head=[-.26+.1*up-.5*hit,0,0];P.jaw=.3*up+.6*hit;P.out=.05+.12*(up+hit);
  P.arms=[-1,1].map(q=>[-.06-2.5*up-1.05*hit,-q*.3*up,q*(.12*(1-up)-.06*up-.14*hit),-.32-1.05*up-.4*cock+.1*hit,0,0,.1-.5*up-.3*cock+.25*hit,0,-q*.1]);P.shrug=[0,1].map(()=>[.28*up-.26*hit,.42*hit-.28*up]);P.chest[1]=.12*up-.1*hit;P.sz=-.08*up+.12*hit;P.grip=[.3+.7*Math.max(up,hit),.3+.7*Math.max(up,hit)];P.feet[1].f=.22*hit;P.feet[0].f=-.2*hit;return P
 }
 // One long backhand. It starts in the feet: the hips open and close, the chest follows, the shoulder is
 // thrown forward, and the elbow and the hand come last. Lands at t = .45.
 function swipe(t,side=1){
  const P=base(),i=side>0?1:0,back=span(t,0,.3)*(1-span(t,.32,.5)),out=span(t,.32,.5)*(1-span(t,.62,1)),hip=span(t,.25,.42)*(1-span(t,.6,1)),past=span(t,.46,.62)*(1-span(t,.68,1));
  P.lean=.16-.07*back+.2*out;P.twist=side*(.4*back-.5*hip);P.roll=side*(-.09*back+.1*out);P.sz=-.09*back+.17*hip;P.sx=side*(.07*back-.08*hip);P.y-=.1*back+.05*out;
  P.chest=[.16-.08*back+.1*out,side*(.8*back-.95*out-.16*past),side*(.17*back-.22*out)];P.head=[-.3,-side*(.85*back-.95*out),-side*.1*out];P.jaw=.2+.4*out;
  const whip=span(t,.4,.54)*(1-span(t,.62,1));P.arms[i]=[-.5-.55*back-.95*out,side*(.45*back-.4*out-.25*past),side*(.3+.72*back-.5*out),-.35-1.3*Math.max(back,out-whip)+.2*whip,0,0,-.4*Math.max(back,out-whip)+.35*whip,0,-side*.2];
  P.shrug[i]=[.2*back+.05*out,.62*out-.55*back];P.shrug[1-i]=[.1*back-.06*out,.3*back-.4*out];P.grip[i]=.45+.3*out;
  P.arms[1-i]=[-.35*back+.5*out,0,-side*(.2+.35*out),-.7-.4*back,0,0,.1,0,side*.1];P.out=.12+.05*back;P.feet[i].f=-.2*back+.3*hip;P.feet[i].p=.25*back*(1-hip);P.feet[1-i].f=.1*back-.2*hip;P.feet[1-i].p=.35*hip;return P
 }
 // Down on its haunches, up with both fists behind its head, and everything lands at once. In the air
 // from t = .28 to .8. Whoever moves it along carries it up and over.
 function leap(t){
  const P=base(),low=span(t,0,.2)*(1-span(t,.24,.34)),air=span(t,.26,.4)*(1-span(t,.76,.84)),up=span(t,.3,.55)*(1-span(t,.75,.83)),hit=span(t,.75,.83);
  P.y-=.34*low+.26*hit;P.lean=.16+.5*low+.22*air+.42*hit;P.chest=[.12+.25*low-.45*up+.42*hit,0,0];P.head=[-.26-.35*low-.15*air-.5*hit,0,0];P.jaw=.2*low+.75*air+.6*hit;P.out=.06+.16*(low+air+hit);
  P.arms=[-1,1].map(q=>[-.06+1*low-2.75*up-1.05*hit,-q*.3*up,q*(.12+.35*low-.1*up-.14*hit),-.32-.5*low-1.15*up+.1*hit,0,0,.1-.5*up+.25*hit,0,-q*.1]);P.shrug=[0,1].map(()=>[.32*up-.25*hit,-.3*low-.3*up+.45*hit]);P.grip=[.3+.7*Math.max(up,hit),.3+.7*Math.max(up,hit)];
  P.feet[0]={f:-.12*low-.5*air-.24*hit,u:HEEL+.34*air,p:.35*low+1.1*air};P.feet[1]={f:.1*low-.12*air+.24*hit,u:HEEL+.46*air,p:.3*low+.8*air};return P
 }
 // Holding somebody overhead by both ends. `part` pulls the ends apart. It is hard work: it rocks from foot
 // to foot, sinks and heaves, and when they give it all goes at once, through the back and the shoulders.
 function hold(k,part=0,t=0){
  const P=base(),low=1-k,pull=k*(1-part)*span(t,.45,1.3),strain=pull*Math.sin(t*38)*.02,rock=k*Math.sin(t*5.4),twist=k*Math.sin(t*4.1+.5),give=part*Math.exp(-2.6*Math.max(0,t-1.4)),snap=give*Math.sin(Math.max(0,t-1.36)*9);
  P.sx=.09*rock;P.sz=.05*k-.1*pull+.1*give;P.y+=.02*k-.1*low-.1*pull*(.7+.3*Math.sin(t*8.5))+.05*give;P.lean=.16+.3*low-.12*k-.12*pull+.2*give;P.roll=.1*rock*(1-.4*part);P.twist=.17*twist+.12*snap;
  P.chest=[.12+.3*low-.2*k-.24*pull+.3*snap,.2*twist*(1-part)+strain+.22*snap,-.17*rock+strain];P.head=[-.3-.18*k+.16*pull-.25*give,-.22*twist+.45*part*Math.sin(t*10)*Math.exp(-1.8*Math.max(0,t-1.5)),.14*rock+strain];P.jaw=.25*k+.25*pull+.5*part;P.out=.12+.07*pull;
  const tip=.16*Math.sin(t*4.7+.8)*k*(1-.5*part);
  P.arms=[-1,1].map(q=>[-.75*low-2.62*k+.1*part+q*tip+.14*pull,q*.1*pull,q*(.02+.52*k+.62*part+.12*snap)+strain+.5*tip,-.5*low-.42*k-.34*pull+.36*part+q*.5*tip,0,0,-.1-.2*pull+.25*part,0,-q*.15-tip]);P.grip=[.75,.75];
  P.shrug=[-1,1].map(q=>[.1*k+.14*pull-.12*part+q*.5*tip,.12*pull-.25*part]);P.feet[0].f=.17*k+.05*pull;P.feet[1].f=-.2*k-.06*pull;P.feet[1].p=.18*pull;return P
 }
 // Where the fists are, in the world.
 const fists=()=>arms.map(({hand})=>hand.localToWorld(new T.Vector3(0,-.12,.02)));
 // A hit throws the shoulders back for a moment.
 const flinch=(P,k,side=1)=>{P.chest[0]-=.22*k;P.chest[1]+=side*.3*k;P.head[1]-=side*.35*k;P.head[0]-=.1*k;P.jaw=Math.max(P.jaw,.4*k);P.y-=.04*k;return P};
 // How it goes down. `t` is in seconds and `from` is the pose it was in. Whatever the pose, the lowest part rests on the ground.
 const props=[[body,0,-.02,0,.24],[chest,0,.5,0,.27],[head,0,.14,.02,.15],...arms.flatMap(a=>[[a.arm,0,0,0,.16],[a.fore,0,0,0,.08],[a.hand,0,-.1,0,.05]]),...legs.flatMap(l=>[[l.shin,0,0,0,.1],[l.foot,0,-.02,0,.1]])],low=new T.Vector3();
 const deaths={
  // Over on its back like a felled tree.
  back(t,P){
   const e=span(t,0,.7),k=clamp((t-.3)/.85,0,1)**2,b=bump(t,1.15);
   P.y=1.05-.1*e*(1-k);P.lean=.16*(1-e);P.chest=[.1*e+.05*b,.12*e,0];P.head=[-.5*e*(1-k)+.12*k,.5*k,0];
   P.arms=[-1,1].map((q,i)=>[-1.1*e*(1-k)+.34*k,0,q*(.12+(i?1.35:.6)*e),-.5*e*(1-k)-(i?.12:.3)*k,0,0,-.2+.2*k,0,0]);P.feet=[{f:-.05*e*(1-k),u:HEEL-.08*k,p:.5*e},{f:.22*k,u:HEEL+.24*k,p:.2*e}];P.out=.05+.14*e;return [-(1.52*k-.05*b),0]
  },
  // Shot at a run: the legs go and it ploughs in on its face, one arm out in front.
  front(t,P){
   const e=span(t,0,.4),k=span(t,.08,.62),b=bump(t,.62);
   P.y=1.05-.25*e*(1-k);P.lean=.4*(1-k);P.chest=[.2*(1-k)-.12*k-.08*b,.18*k,0];P.head=[-.5*e+.05*k,.75*k,0];
   P.arms=[[-2.75*e,0,-(.12+.25*e),-.35,0,0,-.2,0,0],[-.12*k-.5*e*(1-k),0,.12+.3*k,-.5*e*(1-k)-.06,0,0,.1,0,0]];P.shrug=[[0,.1],[0,-.1]];P.feet=[{f:-.1*e*(1-k)-.02*k,u:HEEL-.09*k,p:1.1*k},{f:-.12*k,u:HEEL-.07*k,p:1.2*k}];P.out=.2*k+.03;return [1.52*k-.04*b,0]
  },
  // Down on both knees. It stays up for a breath, looks round, then goes over.
  knees(t,P){
   const e=span(t,0,.45),sway=e*Math.sin(t*3.2)*.05,k=clamp((t-1.55)/.6,0,1)**2,b=bump(t,2.15),jolt=bump(t,.45);
   P.y=1.05-.47*e;P.lean=.16*(1-k)+.12*e*(1-k)+sway;P.roll=sway*.8*(1-k);P.chest=[.12+.34*e*(1-k)+.12*jolt,-.1*k,sway];P.head=[-.26+.5*e*(1-k)-.45*span(t,.8,1.2)*(1-k),.3*Math.sin(t*2.4)*e*(1-k)-.8*k,0];
   P.arms=[-1,1].map((q,i)=>[-.05*e-(i?.35:.05)*k,0,q*(.1+(i?1.3:.3)*k),-.12-(i?.5:0)*k,0,0,.15,0,0]);P.shrug=[0,1].map(()=>[-.16*e,.18*e*(1-k)]);
   P.feet=[0,1].map(i=>({f:-.44*e*(1-k)-.05*i*k,u:HEEL*(1-e)+.11*e*(1-k)-.42*k,p:1.25*e*(1-k)+1.15*k}));P.out=.12*e+.06*k;return [1.52*k-.05*b,0]
  },
  // Spun round by the last hit. One leg folds and it curls up on its side.
  side(t,P){
   const e=span(t,0,.4),k=clamp((t-.35)/.75,0,1)**1.7,b=bump(t,1.1),curl=span(t,1.1,2.3);
   P.y=1.05-.22*e;P.twist=-.7*e*(1-.5*k);P.lean=.16+.1*e+.06*curl;P.chest=[.16+.14*curl,-.35*e*(1-k),-.12*e];P.head=[-.2+.3*curl,-.2*e,-.24*k];
   P.arms=[[-.95*e+.1*k,0,-.2*e*(1-k)+1.1*k,-.9*e+.45*k,0,0,-.2+.3*k,0,0],[-1.75*k,0,.1,-.6*e*(1-k)-.25*k,0,0,-.1,0,0]];P.shrug=[[.1*k,.2*e],[.12*k,.25*k]];
   P.feet=[{f:.22*e+.06*curl,u:HEEL+.14*e+.06*curl,p:.4*e},{f:-.12*e,u:HEEL-.04*k,p:.6*e}];P.out=.05;return [0,-(1.47*k-.04*b)]
  },
  // Its legs give way. It sits down hard, holds its chest, and lies back with one knee up.
  sit(t,P){
   const e=span(t,0,.5),jolt=bump(t,.5),k=span(t,1.5,2.5);
   P.y=1.05-.72*e;P.lean=.16*(1-e)-.12*e*(1-k);P.chest=[.12*(1-k)+.42*e*(1-k)+.15*jolt,.1*k,0];P.head=[-.26+.55*e*(1-k)+.2*k-.4*span(t,.7,1.1)*(1-k),.15*e-.6*k,0];
   P.arms=[[.45*e*(1-k)+.3*k,0,-(.12+.4*e+.6*k),-.3+.15*k,0,0,.2*(1-k),0,0],[-.75*e+1.02*k,0,.12-.25*e*(1-k)+.5*k,-1.5*e+1.3*k,0,0,-.2*(1-k),0,.2*e]];P.shrug=[[.14*e*(1-k),0],[0,.2*e]];
   P.feet=[{f:.72*e*(1-k)+.02*k,u:HEEL-.02*e-.76*k,p:-.5*e+.9*k},{f:.5*e*(1-k)+.26*k,u:HEEL-.5*k,p:-.1*e+.2*k}];P.out=.2*e;return [-1.5*k,0]
  },
  // Lifted off its feet by a blast, arms and legs trailing, then down hard on its back and up once more.
  blown(t,P){
   const s=clamp(t/.66,0,1),r=clamp((t-.66)/.3,0,1),fly=span(t,0,.12)*(1-span(t,.56,.74)),k=span(t,.04,.66),b=bump(t,.96),rest=span(t,.96,1.7);
   P.y=1.05;P.lean=.16*(1-k)+.42*fly;P.chest=[.42*fly-.05*rest,.2*fly-.16*rest,.12*fly];P.head=[.35*fly-.15*(1-fly)*k,.62*rest,0];
   P.arms=[-1,1].map((q,i)=>[-1.35*fly-(i?-.3:-.25)*rest,0,q*(.12+.75*fly+(i?1.15:.7)*rest),-.4*fly-(i?.35:.15)*rest,0,0,-.4*fly,0,0]);P.shrug=[0,1].map(()=>[.1*fly,.3*fly]);
   P.feet=[{f:.42*fly+.05*rest,u:HEEL+.2*fly-.05*rest,p:.7*fly+.3*rest},{f:.6*fly+.3*rest,u:HEEL+.42*fly+.24*rest,p:.5*fly+.1*rest}];P.out=.08+.22*Math.max(fly,rest);
   return [-(1.52*k-.05*b),.12*fly,1.15*4*s*(1-s)+.16*4*r*(1-r)]
  }
 };
 const bump=(t,at)=>t>at?Math.exp(-6*(t-at))*Math.abs(Math.sin(14*(t-at))):0;
 function die(t,kind='back',from){
  const P=base();P.jaw=.5*span(t,0,.3)-.2*span(t,1.8,2.8);P.grip=[.3+.4*span(t,0,.3)-.35*span(t,1.6,2.6),.25+.4*span(t,0,.3)-.3*span(t,1.9,2.9)];
  const [over,aside,up=0]=deaths[kind](t,P);root.rotation.order='YXZ';root.rotation.x=over;root.rotation.z=aside;
  apply(from&&t<.3?mix(from,P,smooth(t/.3)):P);for(const l of lids)l.visible=t>1.3;
  const floor=root.userData.floor||0;root.position.y=floor;root.updateMatrixWorld(true);let h=9;for(const [o,x,y,z,r] of props)h=Math.min(h,o.localToWorld(low.set(x,y,z)).y-r);root.position.y=2*floor-h+up
 }
 return {root,body,chest,head,jaw,arms,legs,pelt,frame,stand,HEEL,close,shoulders,ember,base,apply,mix,stride,run,idle,lean,roar,beat,prowl,huff,smash,swipe,leap,hold,fists,flinch,die,deaths:Object.keys(deaths).filter(k=>k!=='blown'),tear:(p,power=3.4)=>tearSasquatch({root,head,arms,legs,pelt,frame},p,power)}
}
// Blown apart at the joints. The pelt is posed first, then each region is cut clean where it meets the next.
function tearSasquatch({root,head,arms,legs,pelt,frame},p,power){
 root.updateMatrixWorld(true);
 const g=pelt.geometry,A=g.attributes,n=A.position.count,pose=poser(pelt),pts=Array.from({length:n},(_,i)=>pose(i,new T.Vector3())),ids=g.index.array,where=o=>o.getWorldPosition(new T.Vector3());
 const region=frame.map((_,i)=>i),lists=region.map(()=>[]);
 for(let i=0;i<ids.length;i+=3)lists[A.skinIndex.array[ids[i]*4]].push(ids[i],ids[i+1],ids[i+2]);
 const piece=(ks,cuts)=>{
  const pos=[],rgb=[];for(const k of ks)for(const i of lists[k]){pos.push(pts[i].x,pts[i].y,pts[i].z);rgb.push(A.color.getX(i),A.color.getY(i),A.color.getZ(i))}
  const s=new T.BufferGeometry();s.setAttribute('position',new T.Float32BufferAttribute(pos,3));s.setAttribute('color',new T.Float32BufferAttribute(rgb,3));s.computeVertexNormals();
  return [sliceSkin(s,cuts),new T.Matrix4(),hideMaterial]
 };
 const solid=o=>{const list=[];o.traverse(m=>{if(!m.isMesh||m.material.transparent)return;
  if(m.isSkinnedMesh){const w=poser(m),q=m.geometry.clone(),P=q.attributes.position,v=new T.Vector3();for(let i=0;i<P.count;i++){w(i,v);P.setXYZ(i,v.x,v.y,v.z)}q.computeVertexNormals();q.deleteAttribute('skinIndex');q.deleteAttribute('skinWeight');list.push([q,new T.Matrix4(),hideMaterial])}
  else list.push([m.geometry,m.matrixWorld,m.material])});return list};
 const toward=(a,b)=>b.clone().sub(a).normalize(),fling=(parts,k,name)=>{const m=flingPiece(parts,p,k,name);if(m)spray(m.position,false,.7,p)};
 const hips=where(frame[0]),ribs=where(frame[1]),neck=where(head),spine=toward(hips,ribs);
 const waist=ribs.clone().addScaledVector(spine,.08);
 fling([piece([0],[[waist,spine.clone().negate()],...legs.map(l=>[where(l.leg).addScaledVector(toward(where(l.leg),where(l.shin)),.1),toward(where(l.shin),where(l.leg))])])],power*.6,'rump');
 fling([piece([1,10,11],[[waist,spine],...arms.map(a=>{const s=where(a.arm);return [s,toward(s,ribs.clone().lerp(neck,.6))]})])],power*.6,'chest');
 fling(solid(head),power*1.1,'head');
 arms.forEach((a,i)=>{const s=where(a.arm),e=where(a.fore),d=toward(s,e);fling([piece([2+i*2],[[s,d]]),piece([3+i*2],[[e.clone().addScaledVector(d,-.2),d]]),...solid(a.hand)],power*1.2,'shin')});
 legs.forEach((l,i)=>{const s=where(l.leg),k=where(l.shin),d=toward(s,k);fling([piece([6+i*2],[[s.clone().addScaledVector(d,.1),d]])],power,'thigh');fling([piece([7+i*2],[[k,toward(k,where(l.foot))]]),...solid(l.foot)],power*1.2,'shin')});
 root.visible=false;spray(ribs,false,1.7,p)
}
