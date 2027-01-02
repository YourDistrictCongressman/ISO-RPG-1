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
function courierPilot(x,z){
 const p=ranchHand(x,z,0x202538,0x533121,'pilot');
 p.root.name='Courier pilot';
 const pose=p.pose;
 p.pose=(t,moving,mood)=>{
  pose(t,moving,mood);if(mood)return;
  if(!moving)for(const [i,{arm,elbow}] of p.arms.entries()){
   const s=i?1:-1;
   arm.rotation.set(-.13,0,.09*s);
   elbow.rotation.set(-.98+.09*s,0,-.86*s)
  }
 };
 p.pose(0,false);return p
}
function ranchVisitors(x,z){
 const cow=ranchCow(x+.74,z,-.15,0x7c3520),hand=ranchHand(x-.8,z,0xebe4d4);
 let t=0;
 return dt=>{t+=dt;cow(t);hand.pose(t,false)}
}

// ---------------------------------------------------------------- Wheat
// One tuft is a handful of stalks one metre tall. Lit from above, whatever way
// a blade happens to face, so a whole field reads as one surface.
const wheatForms=new Map();
function wheatTuft(form,v){
 const key=form+v;if(wheatForms.has(key))return wheatForms.get(key);
 const s=sculpt(v*17+5),P=(x,y,z)=>new T.Vector3(x,y,z),ripe=[0xe9c468,0xdcb250,0xf0d283,0xcfa445],straw=[0xbf9a48,0xcba653,0xac8a40];
 for(let i=0;i<(form==='up'?7:form==='laid'?8:9);i++){
  const a=i*2.4+v,r=.05+.115*Math.sqrt(s.roll()),x=r*Math.sin(a),z=r*Math.cos(a),h=.82+.2*s.roll(),c=(form==='laid'?[0xf0d596,0xe6c883,0xf6e0a8]:straw)[i%3],e=form==='laid'?[0xf7e3a8,0xf2d892][i%2]:ripe[(i+v)%4];
  if(form==='cut'){
   const t=.1+.09*s.roll();s.tri(P(x-.016,0,z),P(x+.016,0,z),P(x+.012,t,z),c);s.tri(P(x,0,z-.016),P(x,0,z+.016),P(x,t,z+.01),c,.85);continue
  }
  // Along the stalk, then up. A laid stalk creases just above the root.
  const at=form==='up'?(k=>P(x+(.05+.13*s0)*k*k*Math.sin(a),h*k-.05*k*k*s0,z+(.05+.13*s0)*k*k*Math.cos(a))):(k=>P(x+(i-3)*.035*k,.012+.05*Math.sin(Math.PI*Math.min(1,k*1.4))+.012*i*k,z-.3+h*k)),s0=s.roll();
  const b=at(0),m=at(.5),n=at(.76),t=at(1),side=form==='up'?P(Math.cos(a),0,-Math.sin(a)):P(1,0,0),cross=form==='up'?P(Math.sin(a),0,Math.cos(a)):P(0,1,0),w=form==='up'?.011:.026;
  const off=(p,d,k)=>p.clone().addScaledVector(d,k);
  s.tri(off(b,side,-w),off(b,side,w),n,form==='up'?0x7f6a34:c);s.tri(off(m,side,-w),off(m,side,w),n,c);
  // The ear is a plump four-sided spindle with a tuft of beard.
  const f=n.clone().lerp(t,.42),ear=[off(f,side,.03),off(f,cross,.03),off(f,side,-.03),off(f,cross,-.03)];
  for(let j=0;j<4;j++){s.tri(n,ear[j],ear[(j+1)%4],e,.86);s.tri(ear[j],t,ear[(j+1)%4],e,1.04)}
  if(i%2){const d=at(.34),q=form==='up'?P(d.x+.2*Math.sin(a+1.3),d.y+.12,d.z+.2*Math.cos(a+1.3)):P(d.x+.09,.03,d.z+.2);s.tri(off(d,side,-.013),off(d,side,.013),q,i%3?0xb5a050:0xc9ab58)}
 }
 // Wind every face upward. A face seen from behind would be lit from below.
 const g=s.build(),n=g.attributes.normal,p=g.attributes.position.array;
 for(let i=0;i<n.count;i+=3)if(n.getY(i)<0)for(let j=0;j<3;j++){const a=i*3+3+j,b=a+3,t=p[a];p[a]=p[b];p[b]=t}
 for(let i=0;i<n.count;i++){const k=form==='laid'?.15:.45,q=P(n.getX(i)*k,1,n.getZ(i)*k).normalize();n.setXYZ(i,q.x,q.y,q.z)}
 wheatForms.set(key,g);return g
}
// Plants are [x, z, height, yaw, sunlight, lean].
function sow(form,list,parent){
 const o=new T.Object3D(),tint=new T.Color(),tilt=new T.Quaternion();plantPaint();o.rotation.order='YXZ';
 for(let v=0;v<3;v++){
  const mine=list.filter((_,i)=>i%3===v);if(!mine.length)continue;
  const m=new T.InstancedMesh(wheatTuft(form,v),sceneryPaint,mine.length);
  mine.forEach(([x,z,h,yaw,sun=0,lean=0],i)=>{
   o.position.set(x,heightAt(x,z),z);o.rotation.set(lean||(form==='up'?.09*Math.sin(yaw*3):0),yaw,form==='up'?.09*Math.cos(yaw*5):0);o.scale.set(1.12,h,form==='laid'?h:1.12);o.updateMatrix();m.setMatrixAt(i,o.matrix);
   const t=form==='laid'?1.0+.05*Math.sin(yaw*2):.9+.07*sun;m.setColorAt(i,tint.setRGB(t*1.02,t*(.98+.03*Math.sin(yaw)),t*(.9-.05*sun)))
  });
  m.name=v&&form==='up'?'Wheat extra':'Wheat';m.receiveShadow=true;parent.add(m);plotBatch(m,13)
 }
}
// The display never hurts anyone, and the bird never joins a combat roster. It
// can be shot on purpose or caught by a blast.
const aweboCalls=['audio/Awebo 01 Awebo.wav','audio/Awebo 02 App-app App-app.wav','audio/Awebo 03 Rapid barks.wav','audio/Awebo 04 Accelerating trill.wav','audio/Awebo 05 Ayo-WAY.wav','audio/Awebo 06 Double bark.wav'],arrivalCue='audio/Arrival.wav';
const awebos=[],roastHeal=35;
// Hit test and blast test for every bird on the map, pen included.
function aweboHit(t,p){return t.hp>0&&t.root.visible&&t.awebo.body.getWorldPosition(V(0,0)).distanceTo(p)<(t.size||.34)}
function blastAwebos(p,reach){for(const t of awebos){const radius=t.wild?reach*1.25:reach;if(t.hp&&D(t.p,p)<radius&&Math.abs(t.p.y-p.y)<radius&&(t.p.y>.5||clear(p,t.p,0,true)))t.awebo.kill(p,true)}}
// Long vanes rock from side to side as they sink.
let featherShape;
function feathers(p,n,power,brown){
 if(!featherShape){
  const s=sculpt(4),P=(x,y,z)=>new T.Vector3(x,y,z);
  for(const q of [-1,1]){s.quad(P(0,0,-.09),P(q*.026,.006,-.03),P(q*.03,.008,.03),P(0,0,.09),0xfffdf6);s.tri(P(0,0,-.09),P(q*.012,.004,-.075),P(q*.026,.006,-.03),0xe4e4ea)}
  s.bar([0,.002,-.13],[0,.002,.08],.007,0xd8cfb8);featherShape=s.build()
 }
 plantPaint();
 const m=new T.InstancedMesh(featherShape,sceneryPaint,n),o=new T.Object3D(),tint=new T.Color(),list=[];
 for(let i=0;i<n;i++){
  const a=i*2.4+Math.random(),s=power*(.35+Math.random());
  list.push({p:p.clone(),v:V(s*Math.sin(a),s*Math.cos(a),power*(.8+1.1*Math.random())),k:Math.random()*6.3,size:.65+.8*Math.random(),yaw:a,sink:.42+.4*Math.random()});
  m.setColorAt(i,brown&&i%3?tint.setRGB(.2,.165,.14):i%7===0?tint.setRGB(.42,.27,.19):tint.setRGB(1,1,1))
 }
 m.frustumCulled=false;m.castShadow=true;scene.add(m);
 effects.push({m,ttl:14,step(e,dt,done){
  if(done){scene.remove(m);m.dispose();return}
  list.forEach((f,i)=>{
   const floor=heightAt(f.p.x,f.p.z)+.02;
   if(f.p.y>floor){
    const drag=Math.exp(-3.4*dt);f.v.x*=drag;f.v.z*=drag;f.v.y=Math.max(-f.sink,f.v.y-dt*6.5);f.k+=dt*4.6;
    f.p.addScaledVector(f.v,dt);const sway=f.v.y<0?.55*dt*Math.cos(f.k):0;f.p.x+=sway*Math.cos(f.yaw);f.p.z-=sway*Math.sin(f.yaw);if(f.p.y<=floor){f.p.y=floor;f.down=true}
   }
   o.position.copy(f.p);o.rotation.set(f.down?.05:.5*Math.sin(f.k),f.yaw+f.k*.12,f.down?.08:.75*Math.cos(f.k));o.scale.setScalar(f.size*smooth(e.ttl/1.5));o.updateMatrix();m.setMatrixAt(i,o.matrix)
  });
  m.instanceMatrix.needsUpdate=true
 }})
}
// Sunday dinner. Cartoon physics: the bird goes up, a platter comes down.
function aweboRoast(){
 const g=new T.Group(),s=sculpt(9),golden=(p,n)=>n.y>.5?0xd98a35:n.y>-.1?0xc06f24:0x8f4a17,glaze=0xe29c42;
 s.turned(0,0,[[0,.2],[.018,.22],[.03,.31],[.05,.35,0xf7f4ea],[.055,.335,0xdfe6ea],[.04,.28,0x6f93b8],[.028,.21,0xfdfbf4],[.03,.001]],0xffffff,28);
 for(let i=0;i<15;i++){const a=i*.419,r=.235+.02*Math.sin(i*5);s.geo(sceneryBall,r*Math.sin(a),.055,r*Math.cos(a),.075,.024,.056,i%2?0x5d9a37:0x79b648,.35*Math.cos(a),a,-.35*Math.sin(a),.12)}
 for(const [a,c,r] of [[.6,0xe0b355,.052],[1.5,0xd9a84a,.058],[2.5,0xe0b355,.05],[3.6,0xd64530,.04],[4.3,0xe0b355,.055],[5.4,0xd64530,.042]])s.geo(sceneryBall,.24*Math.sin(a),.08,.24*Math.cos(a),r*.92,r*.8,r*.8,c,0,a,0,.05);
 s.geo(sceneryStone,0,.19,.01,.165,.135,.215,golden,-.12,0,0,.04);s.geo(sceneryStone,0,.21,.09,.138,.108,.125,golden,.1,0,0,.04);
 s.bar([0,.33,.17],[0,.345,-.05],.012,0xf0b75c);
 for(const q of [-1,1]){
  // Drumsticks point back and up with paper frills on the bones.
  s.geo(sceneryBall,q*.15,.19,-.1,.075,.075,.125,golden,.5,q*.35,0,.05);s.bar([q*.17,.225,-.18],[q*.13,.3,-.29],.055,0xb8682a);s.bar([q*.13,.3,-.29],[q*.12,.325,-.33],.03,0xf5ead2);
  for(let i=0;i<7;i++){const a=i*.9;s.geo(sceneryBall,q*.122+.03*Math.sin(a),.32+.03*Math.cos(a),-.322,.018,.018,.022,0xffffff)}
  s.geo(sceneryBall,q*.185,.2,.09,.045,.055,.1,golden,-.5,q*.3,0,.05);s.geo(sceneryBall,q*.2,.165,.02,.032,.035,.07,golden,.6,0,0,.05);
  s.geo(sceneryBall,q*.06,.33,.06,.045,.012,.06,glaze,0,0,-q*.35)
 }
 s.mesh(g);g.scale.setScalar(.95);g.name='Awebo roast';return g
}
const bead=new THREE.SphereGeometry(.5,8,6);
function ptarmigan(x,z,flock){
 const home=V(x,z),root=new T.Group(),body=new T.Group(),neck=new T.Group(),head=new T.Group(),legs=[],wings=[];
 const index=flock?flock.positions.push(root.position)-1:0;
 root.rotation.y=index*2.4;
 root.name='Willow ptarmigan';scene.add(root);root.position.copy(home);
 const shade=document.createElement('canvas');shade.width=shade.height=64;
 const paint=shade.getContext('2d'),fade=paint.createRadialGradient(32,32,0,32,32,32);
 fade.addColorStop(0,'#241701aa');fade.addColorStop(1,'#24170100');paint.fillStyle=fade;paint.fillRect(0,0,64,64);
 const shadow=new T.Mesh(new T.PlaneGeometry(.55,.74),new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),color:0,transparent:true,depthWrite:false}));
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.012;root.add(shadow);
 root.add(body);body.add(neck);neck.add(head);
 neck.position.set(0,.045,.103);head.position.set(0,.113,.045);
 const white=0xfffcf4,grey=0xdadbe1,black=0x191720;
 const oval=(parent,c,x,y,z,w,h,d)=>prop(x,z,y,w,d,h,c,Math.max(w,h,d)<.1?bead:ball,parent);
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
  weld(wing);weld(leg)
 }
 for(const group of [body,neck,head])weld(group);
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
  voice=new Audio(aweboCalls[n]);
  if(flock)flock.voices.push(voice);
  voice.volume=volume*(n?(flock?.defenders>1?.17:.29):.135)/(1+D(root.position,focus)/15);
  voice.play().catch(()=>{});return true
 }
 const target={p:root.position,root,hp:1,max:1,aimHeight:.24};awebos.push(target);
 let end=null;
 target.awebo={body,kill(from,blast){
  if(!target.hp)return;
  target.hp=0;if(visitor){if(visitor.perch?.bird===root)visitor.perch=null;if(flock)flock.defenders--;visitor=null}
  if(voice&&!voice.paused)voice.pause();
  if(volume&&typeof Audio!=='undefined'){voice=new Audio(aweboCalls[5]);voice.volume=volume*.3/(1+D(root.position,focus)/15);voice.playbackRate=1.25;voice.play().catch(()=>{})}
  const chest=body.getWorldPosition(V(0,0)),away=root.position.clone().sub(from||root.position);away.y=0;if(away.lengthSq()<.001)away.set(1,0,0);away.normalize();
  end={at:clock,y:body.position.y,roast:blast&&!kids,away,turn:Math.random()<.5?-1:1};
  feathers(chest,end.roast?70:34,end.roast?3.1:1.9);
  if(end.roast){for(const o of [body,shadow,...legs])o.visible=false;end.dish=aweboRoast();root.add(end.dish)}else if(!kids)spray(chest,false,.5,from)
 }};
 // Shot: knocked over backward, wings slack, feet in the air. Blown up: dinner.
 function finished(){
  const t=clock-end.at,fall=clamp(t/.55,0,1),land=t<.55?0:Math.exp(-7*(t-.55))*Math.sin(22*(t-.55));
  if(flock&&t>12){
   target.hp=1;if(end.dish)root.remove(end.dish);end=null;for(const o of [body,shadow,...legs])o.visible=true;body.rotation.set(0,0,0);legs.forEach((l,i)=>{l.rotation.set(0,0,0);l.position.set(.058*(i?1:-1),.137,0)});
   root.position.copy(home);begin('wait',1);return
  }
  if(end.eaten)return;
  if(end.dish){
   // The first hurt soldier to walk over it has dinner.
   const guest=t>1.05&&units.find(u=>alive(u)&&!u.tank&&!u.dummy&&u.hp<u.max&&D(u.p,root.position)<.62);
   if(guest){
    guest.hp=Math.min(guest.max,guest.hp+roastHeal);end.eaten=true;root.remove(end.dish);end.dish=null;
    billow(root.position.clone().add(V(0,0,.25)),V(0,0,.5),'dust',.3,.8,.35);sound(520,.05,.3);
    if(!guest.enemy){say('Awebo dinner • +'+roastHeal+' HP');speak(guest,['Tastes like chicken!','Best meal of the war.','Compliments to the chef!'][Math.floor(Math.random()*3)],2.6);refresh()}
    return
   }
   const k=clamp(t/.95,0,1);end.dish.position.y=.012+3.4*4*k*(1-k)*(1-.25*k)+.05*Math.abs(t>.95?Math.exp(-6*(t-.95))*Math.sin(17*(t-.95)):0);
   end.dish.rotation.set(k<1?end.turn*2*Math.PI*k:0,end.turn*9*k,0);
   if(t>1&&t<11&&clock>=(end.steam||0)){end.steam=clock+.5;billow(root.position.clone().add(V(.1*(Math.random()-.5),.1*(Math.random()-.5),.5)),V(.05,.02,.42),'dust',.34,1.5,.3)}
   if(t>.95&&!end.landed){end.landed=true;sound(1240,.07,.5)}
   return
  }
  if(t<.5)root.position.addScaledVector(end.away,(root.userData.dt||0)*1.5*(1-t/.5));
  body.position.y=end.y*(1-fall)**2+.115+.3*4*fall*(1-fall)*.5+.02*Math.abs(land);
  body.rotation.set(-2.85*smooth(fall),0,end.turn*(.28*fall+.12*land));neck.rotation.set(.75*fall+.2*land,end.turn*.6*fall,0);head.rotation.set(.5*fall,0,0);
  for(let i=0;i<2;i++){
   const q=i?1:-1;wings[i].rotation.z=q*(.95*fall+.35*land);
   legs[i].position.set(.058*q,.137+(.17-.137)*fall,.03*fall);legs[i].rotation.set(-2.6*fall-.25*land,0,q*.3*fall)
  }
  shadow.material.opacity=.7
 }
 let mode='wait',age=0,span=2+index*.21,step=0,goal=home,visitor=null,side=index%2?-1:1;
 function begin(action,duration){
  if(mode==='shoulder'&&visitor?.perch?.bird===root)visitor.perch=null;
  mode=action;age=0;span=duration*(flock ? .84+.32*Math.random() : 1);root.userData.action=action}
 function tick(dt,allies){
  root.userData.dt=dt;if(end)return finished();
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
     visitor.perch={start:p.clone(),phase:0,bird:root};visitor.nextPerch=clock+28
    }else begin('kick',.76)
   }
   // Several birds share one visitor, so only the one on the shoulder may end the perch.
   if(mode==='shoulder'&&visitor.perch?.bird!==root)begin('circle',1.6);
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
 // The barn and the windpump stand at opposite ends of the ranch road.
 const sites=[{x:-26,z:-11,name:'Barn'},{x:31,z:-9,name:'Windpump'}],workers=[],cows=[];
 const routes=[
  routeLine([[22,-118],[15,-86],[7,-62],[1,-44],[-1.5,-30],[0,-14],[0,2],[0,30],[-1,46],[-8,64],[-6,88],[-18,118]],6,'dirt'),
  routeLine([[-118,-12],[-84,2],[-60,-1],[-44,-6],[-28,-6.2],[-13,-3.6],[0,-3.5],[14,-5.6],[30,-6],[46,-10],[64,-5],[88,-12],[118,-2]],5,'dirt'),
  routeLine([[0,-13],[4,-14.6],[7.4,-16.4],[8.6,-19.4],[8.6,-22.4]],2.8,'dirt'),
  routeLine([[-39,-6],[-41,-13],[-36,-17]],2.6,'dirt')
 ];
 const amber=0xf3ab29,ink=0x302b29,cream=0xffecc7,pine=0x8a5432;
 const fields=[[23,-45,38,23],[-45,-45,39,23],[16,23],[25,0]];
 const inField=(x,z)=>fields.some(([a,b,w=20,d=21])=>x>=a-.6&&x<=a+w+.6&&z>=b-.6&&z<=b+d+.6);
 const circle={x:53.2,z:-37.2},pads=[[circle.x,circle.z,1.25]];
 const pattern=new T.Group(),standingWheat=new T.Group();
 pattern.name='Crop circle';standingWheat.name='Unflattened wheat';
 const holdSeconds=21;
 let discovered=false,lastWave=false;
 const wheels=[],clearing=[];
 let roof,gate;
 const barnView=roofView(-26,-12,8,6,[V(-26,-9.7,1.2)]);
 const penEntry=V(-11,12);
 function gateAt(x,y){
  if(!gate||driving||!inTeamSight(team(),penEntry))return false;
  return [penEntry,gate.panel.position].some(p=>{
   const [a,b]=at(p,.62);
   return Math.hypot(x-a,y-b)<Math.max(17,1.55*height/zoom)
  })
 }
 // He stands at the latch post, on whichever side he can reach.
 const latch=handyman([V(-10,10.4),V(-11.7,10.4)],p=>p.x>-10.85?-Math.PI/2:Math.PI/2,.35,swingGate);
 const gateSpot=()=>gate&&!driving?latch.spot():null;
 const tasks=()=>driving?[]:[...sites.filter(s=>!s.when).map(s=>({x:s.x,z:s.z,r:2.35,guarded:true,act:s===sites[0]?'free the ranch hands':'reach the ranch hand',who:()=>true})),
  pump.done&&!fueled&&!carrier&&{x:can.position.x,z:can.position.z,r:1.3,act:'pick up the fuel can',dock:groundV(can.position.x,can.position.z)},
  wave&&{x:busZone.position.x,z:busZone.position.z,r:3.1,act:'hold the bus',who:()=>true,hold:true}];
 function toggleGate(){
  if(gate.slide!==(gate.open?1:0))return;
  if(!latch.send())say('Nobody can reach the gate.')
 }
 function swingGate(){
  if(gate.slide!==(gate.open?1:0))return;
  if(gate.open&&units.some(u=>alive(u)&&Math.abs(u.p.x+11)<(u.tank?tkSide(1.4):.65)&&Math.abs(u.p.z-12)<2.5))return say('Move clear of the gate first.');
  gate.open=!gate.open;
  if(!gate.open){gate.block.destroyed=false;sceneryVersion++}
  report('gate',penEntry)
 }
 // SSF soldiers who have been in the fight and then see nobody for a while take it out on the
 // cattle. The moment they see a soldier again, or are hit, they drop it. Not in Kid's Mode.
 const beef=360,grudge=8;
 function rustle(allies){
  if(kids)return;
  for(const u of units){
   if(!u.enemy||u.tank||!alive(u))continue;
   const cow=u.forced?.livestock&&u.forced;
   const seen=allies.some(v=>D(v.p,u.p)<visionRange(u)&&canSee(u,sight(v),v));
   if(seen||clock-u.lastHit<1||clock-u.shotAt<1){
    u.sawFoe=clock;if(cow){u.forced=null;u.path=[]}
    continue
   }
   if(cow||u.sawFoe===undefined||clock-u.sawFoe<grudge||u.fleeing||u.react||u.toss||u.climb||u.tower||u.holdFire||u.calling||suppressed(u))continue;
   const mark=cows.filter(c=>c.hp&&D(c.p,u.p)<unitRange(u)-.6&&scoutLane(u,c,.93)).sort((a,b)=>D(a.p,u.p)-D(b.p,u.p))[0];
   if(mark){u.forced=mark;u.path=[]}
  }
  for(const c of cows){
   if(c.hp<(c.last??c.max)){
    if(c.hp&&units.some(u=>u.forced===c&&u.enemy)){
     if(!(clock-c.hitAt<12)){const v=allies.filter(u=>!u.tank).sort((a,b)=>D(a.p,c.p)-D(b.p,c.p))[0];say('The SSF are shooting at the cattle!',4);if(v)speak(v,'They are shooting the cows! Get over there!',3)}
     c.hitAt=clock
    }
   }
   c.last=c.hp
  }
 }
 const callTime=25;
 let caller,alarm=0,called;
 let glints,pump,can,fuelDoor,carrier,filler,fueled=false,herd,told=0;
 let bird,bus,leaves=[],busBlock,busZone,cache,rotating,evacuated=0,defence=0,wave=0,wing=0,driving=0;
 function build(){
  const land=new T.Group();scene.add(land,pattern,standingWheat);
  const put=(x,z,y,w,d,h,c,g=box)=>prop(x,z,y,w,d,h,c,g,land);
  const block=(x,z,w,d,h)=>blocks.push({x,z,w,d,h});
  // Paint wheel ruts and irrigated furrows directly onto the mission ground.
  dc.save();dc.scale(2048/groundSpan,2048/groundSpan);dc.translate(groundSpan/2,groundSpan/2);
  for(const [x,z,r,c] of [[-16.5,9,6,'#81602199'],[-26,-9,9,'#be9868ba'],[-13,-11,6,'#a5855699'],[31,-12,7,'#926336b3'],[14,-17,8,'#8d934b66'],[-37,37,8,'#7b5f35bb'],[12,15,8,'#5d832e91'],[-11,19,6,'#65762991']]){
   const spot=dc.createRadialGradient(x,z,.6,x,z,r);spot.addColorStop(0,c);spot.addColorStop(1,'#67421300');
   dc.fillStyle=spot;dc.fillRect(x-r,z-r,2*r,2*r)
  }
  for(let i=0;i<40;i++){
   const x=-16.5+4.3*Math.sin(i*6.8),z=9+3.85*Math.cos(i*8.41);
   dc.fillStyle='#613f2448';dc.fillRect(x,z,.13,.16);dc.fillRect(x+.2,z+.23,.12,.16)
  }
  // Pressed areas: a hub, a ring around it, and six hooked chains of circles.
  for(let arm=0;arm<6;arm++){
   let a=arm*Math.PI/3;
   for(const [r,size,turn] of [[3.55,.78,0],[4.72,.52,.13],[5.42,.36,.13],[5.86,.24,.1]]){a+=turn;pads.push([circle.x+r*Math.cos(a),circle.z+r*Math.sin(a),size])}
  }
  const pressed=(x,z)=>{
   const r=Math.hypot(x-circle.x,z-circle.z);
   return Math.min(r-pads[0][2],Math.abs(r-2.28)-.4,...pads.slice(1).map(([a,b,c])=>Math.hypot(x-a,z-b)-c))
  };
  const upright=[],hidden=[],laid=[],bent=[],stubble=[];
  for(const [x,z,w=20,d=21] of fields){
   const crop2=x===16?'corn':x===25?'sorghum':null;
   if(!crop2){
    // Broadcast wheat stands shoulder to shoulder, with a pair of tractor lines.
    // The painted ground stops at the edge of play, so the rest of the plot gets soil of its own.
    const rim=fieldLimit+.3;if(x+w>rim)put((rim+x+w)/2,z+d/2,.03,x+w-rim,d,.02,0x86722f);
    const step=x===23?.3:.36;
    dc.fillStyle='#7d692ce0';dc.fillRect(x,z,w,d);
    for(let i=0;i<w/step;i++)for(let j=0;j<d/step;j++){
     const k=Math.abs(Math.sin(i*12.9898+j*78.233)*43758.5453)%1,m=k*97%1,q=k*31%1;
     const a=x+(i+.5+.7*(k-.5))*step,b=z+(j+.5+.7*(m-.5))*step,lane=Math.abs((a-x)%11.4-5.2);
     if(Math.abs(lane-.72)<.17)continue;
     const sun=Math.sin(a*.66+b*.28)+.65*Math.cos(b*.7),h=.6+.05*sun+.09*q,near=Math.hypot(a+30,b+29);
     // The bird has scratched out a clearing and thinned the crop around it.
     if(near<2.1){if(q<.22)stubble.push([a,b,.8,k*40,sun]);continue}
     if(near<6&&q<.5-.07*near)continue;
     const edge=x===23?pressed(a,b):1,plant=[a,b,near<6?h*.7:h,k*40,sun];
     if(edge>.2){upright.push(plant);continue}
     hidden.push(plant);
     // Everything lies the same way around, as if the crop had been stirred.
     const flow=Math.atan2(a-circle.x,b-circle.z)+Math.PI/2;
     if(edge>0)bent.push([a,b,h,flow+.5*(k-.5),sun,.45+.55*(1-edge/.2)]);
     else{laid.push([a,b,.8+.25*q,flow+.5*(m-.5),sun]);if(q<.5)laid.push([a+.12*(m-.5),b+.12*(k-.5),.7+.3*k,flow+.7*(q-.5),sun]);if(m<.3)stubble.push([a,b,.7,k*40,sun])}
    }
    continue
   }
   dc.fillStyle='#706528aa';dc.fillRect(x,z,w,d);
   for(let i=0;i<Math.floor(w/.9);i++){
    const row=x+.52+.9*i;
    dc.fillStyle='#59452370';dc.fillRect(row-.24,z,.54,d);
    const gap=i%10===7;
    for(let j=0;j<Math.floor(d/.48);j++){
     const a=row+.1*Math.sin(j+i),b=z+.4+j*.48;
     const sun=Math.sin(a*.66+b*.28)+.65*Math.cos(b*.7);
     dc.fillStyle=gap?'#81613288':sun>.2?'#ddbf5470':'#90923280';
     dc.beginPath();dc.ellipse(a,b,.18,.32,.28*Math.sin(i*j),0,Math.PI*2);dc.fill();
     if(!gap&&(j+i)%2===0)plant(crop2,a,b,(crop2==='corn'?1.5:1.12)+.1*sun,1)
    }
   }
  }
  sow('up',upright,land);sow('up',hidden,standingWheat);
  sow('laid',laid,pattern);sow('up',bent,pattern);sow('cut',stubble.filter(p=>p[0]<0),land);sow('cut',stubble.filter(p=>p[0]>0),pattern);
  dc.restore();
  for(const [x,z] of [[-20,18],[-17,20],[-39,33],[-31,42],[-42,14],[7,-7.4],[4,-20],[25.4,-13],[25.2,-25.6],[5.4,-27.8],[17,-29],[-6,-17],[-18,-17.4],[14.6,15],[13,20],[21,18],[37,-14],[41,-19],[36,-20],[10,42],[12,34],[-7,37],[-6,27],[-46,-9],[-43,-3],[14,-38],[18,-43],[8,-45],[46,23],[41,22.4],[-19,-46],[46,-4]])if(!inField(x,z))fieldProp('tree',x,z);
  for(const [x,z] of [[-7,-9],[19,0],[6,14],[-20,-1],[-9,20],[-34,-3],[27.6,-16.6],[40,-4.2],[-16,31]])fieldProp('rock',x,z);
  outcrop(8.6,-39.4,3,5,1.8,0x9a8a70);outcrop(43,-15,5,3,1.8,0x9a8a70);
  // Sliding doors leave a continuous aisle from the road to the stalls.
  roof=new T.Group();scene.add(roof);roof.name='Barn roof';
  roof.position.set(-12,0,-2);
  const yard=put,solid=block;
  {const put=(x,z,...a)=>yard(x-12,z-2,...a),block=(x,z,...a)=>solid(x-12,z-2,...a);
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
  }
  homestead();
  // Split rail corral and cattle. Rails use the existing infantry step-over routes.
  function fence(x,z,w,d){
   const long=w>d,l=Math.max(w,d),n=Math.ceil(l/2.2),k=l/n,g=site(x,z);g.rotation.y=long?0:Math.PI/2;
   for(let i=0;i<n;i++){
    const o=(i+.5)*k-l/2,crush=fenceLength(g,o,k,1.1,part=>{
     for(const q of i===n-1?[-.5,.5]:[-.5])prop(q*k,0,.55,.16,.16,1.1,pine,box,part);
     for(const y of [.35,.84])prop(0,0,y,k,.13,.16,0xb88045,box,part)
    }),b={x:x+(long?o:0),z:z-(long?0:o),w:long?k:w,d:long?d:k,h:.95,rail:true,crush};
    crush.block=b;rails.push(b);blocks.push(b)
   }
  }
  fence(-44,24,.13,40);fence(-11,7,.13,6);fence(-11,29,.13,30);
  for(const z of [4,44])fence(-27.5,z,33,.13);
  const panel=site(-10.85,12);
  gate={open:false,slide:0,panel,block:{x:-10.85,z:12,w:.18,d:4,h:1.42,wire:true}};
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
  for(const cow of cows)Object.assign(cow,{livestock:true,civilian:true,p:cow.root.position,model:cow.root,aimHeight:1,hp:beef,max:beef});
  block(31,-14,2.2,2.2,5.6);blocks.at(-1).open=true;
  const mill=site(31,-14);mill.scale.setScalar(1.4);
  rotating=millWheel(mill);
  {const put=(x,z,...a)=>yard(x+17,z-4,...a),block=(x,z,...a)=>solid(x+17,z-4,...a);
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
  // A standpipe at the head of the trough with an old brass bib tap.
  const tap=sculpt(31),steel=0x8f9792,brass=0xc7983f;
  tap.box(32.5,.05,-13.4,.42,.1,.42,0x9d9585);tap.bar([32.5,0,-13.4],[32.5,1.3,-13.4],.075,steel);tap.rod(32.5,1.31,-13.4,.1,.07,0x747c78);
  tap.rod(32.5,.62,-13.4,.1,.06,0x747c78);tap.bar([32.5,.66,-13.4],[32.5,.66,-13.27],.03,0x747c78);
  tap.bar([32.5,1.2,-13.4],[32.63,1.2,-13.4],.07,brass);tap.rod(32.655,1.2,-13.4,.1,.05,0xdfb45c,0,0,Math.PI/2);
  tap.bar([32.66,1.2,-13.4],[32.86,1.2,-13.4],.075,brass);tap.bar([32.85,1.215,-13.4],[32.95,1.16,-13.4],.07,brass);tap.bar([32.94,1.175,-13.4],[32.965,1.05,-13.4],.062,brass);tap.rod(32.966,1.045,-13.4,.078,.03,0xdfb45c);
  tap.rod(32.77,1.27,-13.4,.055,.09,brass);tap.rod(32.77,1.32,-13.4,.028,.06,steel);tap.bar([32.77,1.35,-13.49],[32.77,1.35,-13.31],.03,0xa9382c);for(const q of [-1,1])tap.geo(sceneryBall,32.77,1.35,-13.4+q*.095,.024,.024,.024,0xa9382c);
  tap.bar([32.967,1.03,-13.4],[32.97,.79,-13.4],.014,0xc4dde0);tap.mesh(land);
  for(let i=0;i<9;i++)put(15.97+.1*Math.sin(i*.7),-9.4+.1*Math.cos(i*.7),.791,.05,.022,.005,0xd4e8ea).rotation.y=i*.7;
  for(let i=0;i<6;i++)put(16.6+i*.25,-9.45+.4*Math.sin(i*4),.792,.18,.026,.006,0xb7dbbe);
  }
  // Plow hitched behind the tractor at the headland, clear of the planted rows.
  fence(-41.2,-20,7.6,.14);fence(-21,-20,23,.14);
  const tractor=site(-33.9,-18.8,2.25,4.2,1.65);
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
  block(-35,-19.96,3.36,.65,.6);
  for(let i=-3;i<=3;i++)part(i*.45,-2.48,.28,.51,.51,.078,0x655a4d,wheelDisk).rotation.set(.32,.53,1.55);
  batchParts(tractor);
  // A fork and spade hanging on the barn's east wall.
  for(const z of [-11.4,-12.2]){
   put(-21.78,z,1.13,.075,.075,1.56,0xd3a569,pole);
   put(-21.78,z,.48,.08,.4,.07,ink);
   if(z===-11.4)put(-21.78,z,.3,.08,.34,.41,0x564f46,ball);
   else for(let j=-1;j<=1;j++)put(-21.78,z+.16*j,.29,.045,.045,.4,ink)
  }
  // Hay bales double as cover along both approaches.
  for(const [x,z,n] of [[-7,6,2],[-9,1,1],[6,6,2],[11,1,1],[8,-10,2],[-18,-2.6,1],[-31,-3.4,2],[-19.6,-9.4,1],[24,-9.6,2],[27,-3.2,1],[-6,-12,1],[16,10,2],[36,-10.6,1]]){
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
  fieldProp('sedan',-8,-3.4,1);fieldProp('pickup',20,-4.6);fieldProp('suv',8.4,-20.6,1);fieldProp('fuel',28,-15);fieldProp('drum',28.9,-15.4);fieldProp('fuel',-18.4,-13);
  fieldProp('sand',-5,1.3);fieldProp('sand',9.4,-.6);
  fieldProp('sand',-3,-9);fieldProp('sand',24.9,-7.6,1);lookout(7.6,18.4,'Hunting stand');radioPost(5.9,-13.8);fieldProp('sand',12.6,-4);fieldProp('sand',-15,-7.4);fieldProp('sand',16,-1.6);
  pump=holdSite(6.6,-31.4,2.2,'Fill the fuel can',false,'fill the fuel can');fuelStop(7,-34);
  pump.dock=V(6.35,-32.5);pump.yaw=Math.PI-.45;pump.grip=pump.crank;
  filler=holdSite(2.9,4.4,1.9,'Fuel the bus',false,'fuel the bus');Object.assign(filler,{who:u=>u===carrier,need:'the soldier with the fuel can',seconds:4,only:u=>u===carrier,dock:V(2.12,4.72),yaw:-Math.PI/2-.3});filler.circle.visible=false;
  cache=medicalSupplies(20,6.6,fieldProp('crate',20,6.6));
  for(const site of sites)site.zone=fieldZone(site.x,site.z,2.35);
  for(const [x,z,shirt,hair] of [[-27.4,-12.4,0xebe4d4,0xd4cdc1],[-24.6,-12.7,0x93acb4,0x644436],[-26,-13.85,0xb5bda4,0x897566]])
   workers.push({...ranchHand(x,z,shirt,hair),site:sites[0]});
  workers.push({...ranchHand(32.2,-11.8,0xc4b697,0x574438),site:sites[1]});
  for(const w of workers)Object.assign(w,{civilian:true,hp:100,max:100,p:w.root.position,model:w.root});
  batchParts(land);makeBus();bird=ptarmigan(-30,-29);glints=[glint(-30,.8,-29,6),glint(circle.x,1,circle.z,7)]
 }
 // A pressed steel jerrycan: an X in each face, three handles and a clamped spout.
 function jerrycan(s,x,y,z,color,turn=0){
  const dark=shadeHex(color,.74),lite=shadeHex(color,1.15),at=(a,b,c)=>[x+a*Math.cos(turn)+c*Math.sin(turn),y+b,z-a*Math.sin(turn)+c*Math.cos(turn)],slab=(a,b,c,w,h,d,t)=>{const p=at(a,b,c);s.box(...p,w,h,d,t,0,turn)},rail=(p,q,w,t)=>s.bar(at(...p),at(...q),w,t);
  slab(0,.23,0,.36,.42,.17,color);slab(0,.23,0,.33,.46,.15,color);slab(0,.23,0,.375,.4,.02,dark);
  for(const f of [-1,1]){rail([-.13,.08,f*.088],[.13,.38,f*.088],.025,lite);rail([.13,.08,f*.088],[-.13,.38,f*.088],.025,lite)}
  for(const c of [-.055,0,.055]){rail([-.13,.52,c],[.06,.52,c],.022,dark);rail([-.13,.45,c],[-.13,.52,c],.022,dark);rail([.06,.45,c],[.06,.52,c],.022,dark)}
  rail([.11,.44,0],[.17,.53,0],.075,dark);rail([.165,.52,0],[.185,.55,0],.09,0x2b2f30)
 }
 // Overhead diesel tank with a hand pump, north of the farmhouse.
 function fuelStop(x,z){
  const g=site(x,z,2.6,1.6,3.4);blocks.at(-1).open=true;const s=sculpt(27),steel=0x4b5559,red=0xb0392a;
  const V3=(x,y,z)=>new T.Vector3(x,y,z),white=0xd8d3c2,black=0x26292a,chrome=0xa9aca6,brass=0xb98d3c,rust=0x8a5a36;
  // Angle-iron legs on bolted feet, cross-braced, with saddles the tank rests in.
  for(const a of [-.9,.9])for(const b of [-.45,.45]){s.bar([a,.1,b],[a*.93,1.78,b*.9],.1,steel);s.box(a,.06,b,.36,.12,.36,0x9d9585);s.box(a,.13,b,.24,.03,.24,steel);for(const u of [-.08,.08])for(const v of [-.08,.08])s.rod(a+u,.16,b+v,.03,.04,chrome)}
  for(const a of [-.9,.9]){for(const q of [-1,1])s.bar([a,.3,q*.45],[a*.95,1.6,-q*.42],.045,steel);s.box(a*.97,.95,0,.07,.07,.1,steel);s.box(a*.93,1.74,0,.16,.1,1.06,steel);for(const q of [-1,1])s.box(a*.93,1.86,q*.42,.16,.22,.1,steel,q*.5)}
  for(const q of [-1,1]){s.bar([-.9,1.55,q*.43],[.9,1.55,q*.43],.05,steel);s.bar([-.88,.35,q*.45],[.84,1.5,q*.42],.035,steel)}
  // The tank: domed ends, weld seams, steel straps, a faded red band and some rust under the fittings.
  const rows=[[-1.47,.001],[-1.46,.16],[-1.42,.32],[-1.34,.46],[-1.25,.54],[-1.2,.56],[-1.06,.56],[-1.06,.575],[-.98,.575],[-.98,.56],[-.42,.56],[-.41,.568],[-.38,.568],[-.37,.56],[.37,.56],[.38,.568],[.41,.568],[.42,.56],[.98,.56],[.98,.575],[1.06,.575],[1.06,.56],[1.2,.56],[1.25,.54],[1.34,.46],[1.42,.32],[1.46,.16],[1.47,.001]],n=24;
  s.loft(rows.map(([x,r])=>Array.from({length:n},(_,j)=>{const a=j*2*Math.PI/n;return V3(x,2.3+r*Math.cos(a),r*Math.sin(a))})),(i,j)=>[7,8,19,20].includes(i)?red:i===11||i===12||i===15||i===16?0xb9b4a4:j>8&&j<15?0xc2bba6:white,false);
  for(const a of [-.84,.84]){for(let j=0;j<n;j++){const p=k=>[a,2.3+.57*Math.cos(k*2*Math.PI/n),.57*Math.sin(k*2*Math.PI/n)];s.bar(p(j),p(j+1),.045,steel)}}
  for(const [x,a,w,h] of [[.3,.5,.05,.24],[-.6,.55,.04,.3],[.62,-.6,.05,.2],[-.95,2.0,.16,.05],[1.12,1.9,.1,.06]])s.box(x,2.3+.562*Math.cos(a),.562*Math.sin(a),w,.008,h,rust,a);
  // Fill neck with a locking lid, a mushroom vent, a level gauge and a lifting eye.
  s.turned(.3,0,[[2.84,.19],[2.88,.19],[2.89,.13],[2.99,.13],[3.0,.16],[3.05,.16],[3.06,.001]],steel,14);for(let i=0;i<8;i++)s.rod(.3+.165*Math.sin(i*.785),2.895,.165*Math.cos(i*.785),.025,.03,chrome);s.bar([.2,3.08,0],[.4,3.08,0],.03,black);
  s.turned(-.6,0,[[2.84,.05],[3.2,.04],[3.2,.1],[3.26,.09],[3.3,.001]],steel,10);s.turned(.72,0,[[2.84,.06],[2.95,.06],[2.96,.09],[3.03,.09],[3.04,.001]],brass,10);for(const x of [-.2,1.0])s.bar([x,2.84,0],[x,2.94,0],.05,chrome);
  // A ladder hooked over the far end.
  for(const q of [-.16,.16])s.bar([1.62,0,q],[1.3,2.72,q],.045,steel);for(let i=0;i<9;i++)s.bar([1.59-i*.034,.28+i*.29,-.16],[1.59-i*.034,.28+i*.29,.16],.032,steel);
  // Outlet, filter and a valve with a red wheel, and the pipe down to the pump.
  s.bar([-.65,1.76,0],[-.65,1.62,.0],.09,black);s.bar([-.65,1.62,0],[-.65,1.62,.42],.07,black);s.rod(-.65,1.62,.24,.14,.2,0x6a7468);s.bar([-.65,1.62,.42],[-.65,1.36,.86],.07,black);s.geo(carWheel,-.65,1.72,.42,.5,.5,.5,red,Math.PI/2);s.bar([-.65,1.62,.42],[-.65,1.73,.42],.03,chrome);
  // The pump: a post on a plinth, a cast body, a faced dial, and a hose hung back to its nozzle.
  s.box(-.65,.05,.95,.46,.1,.46,0x9d9585);s.rod(-.65,.5,.95,.15,.84,steel);s.box(-.65,.9,.95,.26,.05,.26,black);s.box(-.65,1.12,.98,.34,.42,.3,red);s.box(-.65,1.345,.98,.38,.05,.34,shadeHex(red,.8));s.box(-.65,.925,.98,.36,.03,.32,shadeHex(red,.8));
  s.geo(sceneryRod,-.65,1.1,1.14,.27,.03,.27,chrome,Math.PI/2);s.geo(sceneryRod,-.65,1.1,1.152,.23,.03,.23,0xeee3c9,Math.PI/2);for(let i=0;i<8;i++){const a=i*.785;s.box(-.65+.09*Math.sin(a),1.1+.09*Math.cos(a),1.17,.012,.03,.004,black,0,0,-a)}
  {const line=[[-.83,1.02,.98],[-.96,1.0,1.02],[-1.08,.8,1.06],[-1.1,.5,1.1],[-1.02,.3,1.13],[-.93,.34,1.13],[-.88,.6,1.1],[-.86,.86,1.06]];for(let i=1;i<line.length;i++)s.bar(line[i-1],line[i],.05,0x1d2021);s.bar([-.86,.86,1.06],[-.84,1.06,1.04],.06,chrome);s.bar([-.84,1.06,1.04],[-.9,1.2,1.1],.035,chrome);s.box(-.84,.98,1.1,.04,.14,.05,black)}
  // A warning plate, a drip tray, and jerrycans waiting their turn.
  s.box(.5,1.28,.47,.4,.28,.02,0xe0b13a);s.box(.5,1.28,.482,.34,.22,.01,black);s.box(.5,1.28,.488,.26,.06,.01,0xe0b13a);s.box(-.95,.02,1.3,.5,.03,.34,0x3a3f40);s.box(-.95,.038,1.3,.42,.008,.27,0x1a1712);
  for(const [x,z,c,t] of [[1.02,1.05,0x47533e,.1],[1.1,1.42,red,-.15],[1.44,1.18,0x47533e,.3]])jerrycan(s,x,0,z,c,t);
  s.mesh(g);signBoard(g,'DIESEL',0,.59,2.3,1.3,'#7c2a20');
  const crank=new T.Group();g.add(crank);crank.position.set(-.65,1.12,1.18);prop(.12,.05,0,.3,.04,.05,0x2b2f30,box,crank);
  pump.crank=prop(.26,.1,0,.05,.05,.13,0xe5b04c,pole,crank);pump.crank.rotation.x=Math.PI/2;pump.arm=crank;
  can=new T.Group();can.name='Fuel can';scene.add(can);const c=sculpt(6);jerrycan(c,0,0,0,red);c.mesh(can);can.position.set(x-1.35,0,z+1.35)
 }
 function carry(dt,hostile,squad){
  if(fueled)return;
  if(!pump.done){
   pump.arm.rotation.z=-pump.elapsed*Math.PI*8;
   if(operatePanel(pump,dt)){
    carrier=pump.last;filler.circle.visible=true;
    say('Fuel can filled. Get it to the bus.');speak(carrier||ridge.hero,'Got the diesel. Cover me to the bus!',3);
    raidFrom(-1.5,-46,[[2,-24],[-2,-22]]);herd=clock;
    if(onHard())raidFrom(44,-.6,[[20,1],[17,3],[21,4]])
   }else pump.last=pump.worker||pump.last;
   if(!pump.done)return;
   lift()
  }
  if(carrier&&!alive(carrier)){scene.attach(can);can.position.set(carrier.p.x,0,carrier.p.z);can.rotation.set(0,1,0);carrier=null;say('Fuel can dropped. Send someone to pick it up.')}
  if(!carrier){carrier=squad.find(u=>!u.tank&&D(u.p,can.position)<1.3);if(carrier){lift();say('Fuel can recovered.')}else return}
  const hands=filler.worker,done=operatePanel(filler,dt);
  fuelDoor.rotation.y=2.25*(filler.worker?smooth(filler.elapsed*9)*(1-smooth((filler.elapsed-.9)*11)):0);
  if(!filler.worker&&can.parent===scene&&!done)lift();
  if(filler.worker&&!hands)report('valve',carrier.p);
  if(filler.worker&&filler.elapsed>.24&&filler.elapsed<.8&&clock>=(filler.glug||0)){filler.glug=clock+.42;report('splash',carrier.p,'',.3)}
  if(done){
   fueled=true;scene.attach(can);can.position.set(2.05,0,3.7);can.rotation.set(0,.5,0);
   report('valve',carrier.p);setTimeout(()=>report('bushorn'),600);driverSays('That did it! She is running. Get everybody aboard!')
  }
 }
 // Bring the can round to the front, tip the spout into the filler neck, let it
 // drain, then lower it. Both hands stay on it throughout.
 function fillPose(u,remember){
  const t=filler.elapsed,k=smooth(t*12)*(1-smooth((t-.93)*14)),tip=smooth((t-.1)*8)*(1-smooth((t-.82)*9)),lift=smooth((t-.02)*10)*(1-smooth((t-.87)*11));
  u.model.position.y=0;u.carbine.visible=k<.05;
  const bend=(b,a)=>swivel(remember(b),new T.Quaternion().setFromAxisAngle(X.clone().applyQuaternion(u.root.quaternion),a));
  bend(u.spine,.1*k);bend(u.bones.neck,.16*k);
  if(can.parent!==scene)scene.attach(can);
  const a=1.22*tip+.035*tip*Math.sin(clock*13),q=new T.Quaternion().setFromAxisAngle(Y,Math.PI).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-a));
  const spout=new T.Vector3(.23,.55,0).applyQuaternion(q),rest=V(1.72,4.74,.74),neck=V(1.25,4.72,1.17).sub(spout),low=V(1.76,4.78,.42);
  can.position.copy(low.lerp(rest,lift)).lerp(neck,tip);can.quaternion.copy(q);can.updateMatrixWorld(true);
  reachLeft(u,remember,can.localToWorld(new T.Vector3(-.02,.53,0)),k,V(-.7,-.2,-.8),'R');
  reachLeft(u,remember,can.localToWorld(new T.Vector3(-.16,.06,.04)),k,V(.7,-.2,-.8))
 }
 function lift(){
  if(!carrier)return;
  carrier.root.add(can);can.position.set(-.33*Math.sin(.59),.98,-.33*Math.cos(.59));can.rotation.set(0,.59,0)
 }
 function driverSays(text){
  const driver={p:V(.5,8),root:bus,model:{position:{y:1.3}},hp:1,max:1};operation.speaker=driver;speak(driver,text,6)
 }
 // Farmhouse, grain silos and a machine shed around the working yard.
 function homestead(){
  const solid=(x,z,w,d,h)=>blocks.push({x,z,w,d,h});
  cabin(14,-21.5,7.4,5,0xd9cfb4,'',0x5d4a43,1,'house');
  const s=sculpt(17),g=site(0,0);
  openCabin(-13,-13.6,6.4,4.4,0x8d9a91,'',0x7a4a37,'metal',{kind:'MACHINE SERVICE'});
  // Corrugated silos with ladders and a shared auger.
  for(const [x,z,r,top] of [[-33.2,-12.4,1.7,6.4],[-37.2,-11.4,1.5,5.4]]){
   solid(x,z,r*1.9,r*1.9,top+1);const rows=[[0,r+.16],[.3,r+.16,0x9f9786],[.3,r]];
   for(let y=.3;y<top;y+=.27)rows.push([y+.13,r+.035,0xc2c0b2],[y+.27,r,0xa3a397]);
   rows.push([top+.02,r+.14,0x7e7c72],[top+1.1,r*.32,0xb3b1a4],[top+1.25,r*.3,0x7e7c72],[top+1.42,.001,0x7e7c72]);s.turned(x,z,rows,0xb4b2a5,20);
   for(let i=0;i<8;i++){const a=i*.785;s.box(x+(r+.03)*Math.sin(a),top/2,z+(r+.03)*Math.cos(a),.07,top,.06,0x7e7c72,0,a,0)}
   // The ladder ends on a railed deck hung from the wall.
   const deck=top-.3,b=z+r+.55,f=b+.62,steel=0x5e5c55,put=(p,q,w=.05,c=steel)=>s.bar([x+p[0],p[1],p[2]],[x+q[0],q[1],q[2]],w,c);
   s.box(x,deck-.04,b,1.9,.08,1.2,0x8d8a7e);for(const q of [-.9,.9]){put([q,deck-.06,f-.1],[q*.6,deck-1.3,z+r-.1],.07);put([q,deck,b-.5],[q,deck+.95,b-.5]);put([q,deck,f],[q,deck+.95,f]);for(const y of [.5,.95]){put([q,deck+y,b-.5],[q,deck+y,f]);put([q,deck+y,f],[Math.sign(q)*.3,deck+y,f])}}
   for(const q of [-.27,.27])put([q,.1,f+.1],[q,deck+.95,f+.06]);for(let y=.3;y<deck;y+=.29)s.box(x,y,f+.1,.54,.04,.05,steel);
   addTower({name:'Silo deck',base:0,gap:.58,yaw:Math.PI,away:V(0,1),way:[{p:V(x,f+.62)},{p:V(x,f+.42,deck),ladder:true},{p:V(x,b,deck)}],spots:[V(x+.5,b,deck),V(x-.5,b,deck)],
    boxes:[new T.Box3(V(x-1,b-.6,deck-.3),V(x+1,f+.1,deck+1.5)),new T.Box3(V(x-.6,f-.1),V(x+.6,f+.6,deck))]})
  }
  s.bar([-39.4,.5,-7.8],[-33.4,7.9,-12.2],.24,0xb5552f);s.box(-39.5,.4,-7.7,.7,.7,.7,0x5e5c55);s.bar([-38,0,-8.9],[-36.6,3.9,-9.9],.09,0x5e5c55);
  // Propane tank, laundry line, porch path and vegetable beds beside the house.
  s.bar([19.6,.72,-23],[21.6,.72,-23],.95,0xe4e0d0);for(const x of [19.6,21.6])s.geo(ball,x,.72,-23,.96,.96,.96,0xe4e0d0);for(const x of [19.9,21.3])s.box(x,.2,-23,.16,.4,.8,0x6d6a60);solid(20.6,-23,3,1,1.2);
  for(const x of [8,11.6]){s.bar([x,0,-26.8],[x,2,-26.8],.1,0x7a5a3c);s.box(x,1.95,-26.8,.08,.08,1.2,0x7a5a3c)}
  for(const z of [-27.3,-26.3])s.bar([8,1.95,z],[11.6,1.95,z],.02,0xd8d2c0);
  for(const [x,w,c] of [[8.7,.8,0x9db4b8],[9.8,.9,0xd9cbb0],[10.8,.6,0x9a4c3a]])s.box(x,1.5,-27.3,w,.86,.03,c,.05);
  // Three framed beds stand in their own plot in front of the tank, a stride clear of the wall.
  for(let i=0;i<3;i++){
   const x=20.9,z=-20.6+i*1.45,w=3.4,d=.86;
   s.box(x,.14,z,w-.1,.24,d-.1,0x4f3826);for(const q of [-1,1]){s.box(x,.15,z+q*d/2,w+.08,.3,.07,q*i%2?0x8a6a47:0x7d5d3c);s.box(x+q*w/2,.15,z,.07,.3,d,0x83633f);for(const e of [-1,1])s.box(x+q*(w/2-.02),.19,z+e*(d/2-.02),.12,.38,.12,0x6b4e33)}
   for(let j=0;j<6;j++){
    const u=x-1.35+j*.54;s.geo(rock,u,.27,z,.4,.09,.44,0x5d432d,0,j);
    if(i===0){s.bar([u,.25,z],[u,1.2,z],.03,0xa88a5a);for(let k=0;k<7;k++){const a=k*2.4;s.geo(rock,u+.11*Math.sin(a),.42+k*.11,z+.11*Math.cos(a),.2,.13,.2,k%2?0x5b7a35:0x6d8b3e,a,a)}for(const [k,c] of [[1,0xc8402c],[3,0xd9572f],[4,0xb9b04a]])s.geo(sceneryBall,u+.15*Math.sin(k*2+j),.45+k*.12,z+.17,.095,.09,.095,c)}
    else if(i===1){for(let k=0;k<7;k++){const a=k*.9+j;s.geo(leaf,u+.1*Math.sin(a),.36,z+.1*Math.cos(a),.17,.05,.3,k%2?0x7fa050:0x94b35f,.75,a)}s.geo(sceneryBall,u,.39,z,.2,.17,.2,0xb4c987)}
    else for(let k=0;k<6;k++){const a=k*1.05+j;s.bar([u,.28,z],[u+.15*Math.sin(a),.62+.05*(k%3),z+.15*Math.cos(a)],.028,k%2?0x6f9440:0x587d37)}
   }
  }
  s.mesh(g)
 }

 // The bus's bodywork: a ribbed, crowned roof, a tapered hood between flat fenders, lamps, mirrors, the stop
 // arm, rivets, lettering and everything that hangs underneath. The front is +z and the door is on -x.
 function dressBus(root,paint){
  const s=sculpt(77),V3=(x,y,z)=>new T.Vector3(x,y,z),lite=shadeHex(paint,1.12),low=shadeHex(paint,.84),black=0x232325,chrome=0xbfc2bd,roof=0xffecc7,seam=0xd9ccac,lens=0xfff2c8,redLens=0xc92d1a,amberLens=0xf08a24;
  const crown=[[-1.24,2.8],[-1.26,2.88],[-1.17,2.97],[-.85,3.05],[-.4,3.09],[.4,3.09],[.85,3.05],[1.17,2.97],[1.26,2.88],[1.24,2.8]],at=(z,k=1,lift=0)=>crown.map(([x,y])=>V3(x*(.96+.04*k),2.8+(y-2.8)*k+lift,z));
  s.loft([at(-3.76,.35),at(-3.7,.8),at(-3.5),at(2.3),at(2.56,.85),at(2.64,.4)],(i,j)=>j===9?ink:j===0||j===8?seam:roof);
  for(let i=0;i<8;i++){const z=-3.3+i*.79;for(let j=1;j<8;j++)s.bar([crown[j][0],crown[j][1]+.006,z],[crown[j+1][0],crown[j+1][1]+.006,z],.035,seam)}
  for(const q of [-1,1])s.bar([q*1.27,2.83,-3.66],[q*1.27,2.83,2.5],.05,ink);
  // Two roof hatches with hinges and handles, and a strobe toward the back.
  for(const z of [-2.1,.66]){s.box(0,3.11,z,.86,.05,.66,ink);s.box(0,3.15,z,.8,.06,.6,0xeee0bd);s.box(0,3.185,z,.6,.02,.4,roof);for(const q of [-.25,.25])s.box(q,3.17,z-.32,.12,.04,.06,chrome);s.bar([-.1,3.2,z+.24],[.1,3.2,z+.24],.025,black)}
  s.rod(0,3.11,-3.06,.16,.06,black);s.geo(sceneryBall,0,3.17,-3.06,.07,.08,.07,0xeaf6f7);
  // Warning lamps in hooded black pods and a row of markers above each end.
  for(const [z,f] of [[2.54,1],[-3.68,-1]]){
   s.box(0,2.72,z-.03*f,2.3,.24,.07,paint);
   for(const q of [-1,1])for(const [x,c] of [[.98,redLens],[.73,amberLens]]){s.box(q*x,2.72,z+.01*f,.22,.22,.04,black);s.geo(sceneryRod,q*x,2.72,z+.04*f,.17,.03,.17,c,Math.PI/2);s.box(q*x,2.83,z+.07*f,.2,.018,.1,black)}
   for(const x of [-.24,0,.24])s.box(x,2.9,z+.02*f,.1,.04,.05,f>0?amberLens:redLens)
  }
  // Hood: tapered, with a raised center, side louvres, latches and a handle.
  s.loft([[2.4,1.0,1.6],[2.55,.98,1.58],[3.35,.84,1.47],[3.56,.8,1.4],[3.62,.78,1.3]].map(([z,w,y])=>[[-w,.72],[-w,y-.16],[-w+.07,y-.04],[-w+.24,y],[w-.24,y],[w-.07,y-.04],[w,y-.16],[w,.72]].map(([x,h])=>V3(x,h,z))),(i,j)=>j===3?lite:j===7?black:j===2||j===4?lite:paint);
  s.loft([[2.5,.34,1.61],[3.3,.27,1.505],[3.5,.24,1.45]].map(([z,w,y])=>[[-w,y-.05],[-w+.04,y+.015],[w-.04,y+.015],[w,y-.05]].map(([x,h])=>V3(x,h,z))),paint);s.box(0,1.47,3.52,.2,.03,.05,chrome);
  s.box(0,1.63,2.42,2.16,.05,.1,ink);
  for(const q of [-1,1]){
   for(let j=0;j<6;j++)s.box(q*(.985-j*.011),1.26,2.56+j*.1,.03,.2,.05,low,0,-q*.3);s.box(q*.9,1.34,3.16,.06,.13,.06,black);
   // Flat-topped fender rolled over the wheel, with an indicator and a round mirror for the crosswalk.
   const line=[[2.34,.86],[2.42,1.1],[2.6,1.2],[3.36,1.2],[3.52,1.14],[3.62,.98],[3.63,.72]];
   s.loft(line.map(([z,y])=>[[.74,y],[1.2,y],[1.25,y-.06],[1.22,y-.07],[.74,y-.05]].map(([x,h])=>V3(q*x,h,z))),(i,j)=>j===0?lite:j<3?paint:black);
   s.box(q*1.08,1.24,3.42,.1,.06,.16,black);s.box(q*1.08,1.24,3.5,.09,.05,.02,amberLens);
   s.bar([q*1.02,1.2,3.3],[q*1.16,1.62,3.5],.028,black);s.bar([q*.82,1.4,3.0],[q*1.16,1.62,3.5],.024,black);s.geo(sceneryBall,q*1.17,1.68,3.52,.12,.13,.07,black);s.geo(sceneryBall,q*1.17,1.68,3.55,.1,.11,.06,0xa9bfc4);
   // Headlamp in a bright bezel with its park lamp under it.
   s.box(q*.98,.98,3.64,.36,.34,.04,chrome);s.geo(sceneryRod,q*.98,1.0,3.665,.27,.04,.27,black,Math.PI/2);s.geo(sceneryRod,q*.98,1.0,3.68,.23,.04,.23,lens,Math.PI/2);s.box(q*.98,.81,3.67,.26,.05,.03,amberLens);
   // Wiper, and the upper body's front corner.
   s.bar([q*.18,1.63,2.5],[q*.62,1.98,2.52],.022,black);s.bar([q*.42,1.72,2.53],[q*.78,2.18,2.53],.018,black);
   // Rivets along the roof line and rub rails, reflectors, skirt seams and a mud flap.
   for(let i=0;i<20;i++){const z=-3.5+i*.3;if(q<0&&z>1.45)continue;s.box(q*1.205,2.76,z,.012,.025,.025,low);if(z<1.5)s.box(q*1.23,1.46,z,.012,.022,.022,0x4a4645)}
   for(const z of [-3.45,1.3])s.box(q*1.212,1.2,z,.015,.1,.1,z<0?redLens:amberLens);for(const z of [-1.62,-.8,.05,.9])s.box(q*1.203,1.18,z,.008,.5,.016,low);
   s.box(q*1.0,.42,-3.06,.44,.44,.025,black);s.box(q*1.0,.42,2.3,.4,.3,.025,black);
   // Under the floor: skirts, a battery box or the fuel tank in its cage.
   s.box(q*1.16,.68,-.5,.05,.2,2.1,low);s.box(q*.86,.44,-.35,.46,.3,q>0?1.25:.7,q>0?0x35383a:0x4a4540);for(const z of q>0?[-.8,-.35,.1]:[-.55,-.15])s.box(q*.86,.44,z,.5,.34,.05,black);
   s.box(q*.4,.5,-.1,.1,.18,6.6,0x2c2a29);s.box(q*1.24,.59,3.5,.1,.2,.3,0xb7b5a8);s.box(q*1.24,.59,-3.52,.1,.2,.3,0xb7b5a8);s.bar([q*.5,.5,3.78],[q*.5,.62,3.86],.05,black);
   s.box(q*.9,-3.67+4.79,-3.67,.2,.1,.05,amberLens);s.box(q*.9,1.27,-3.67,.18,.1,.05,0xe9e6dc)
  }
  for(const z of [-2.39,2.98])s.bar([-.95,.52,z],[.95,.52,z],.13,0x2c2a29);s.geo(sceneryBall,0,.52,-2.39,.2,.2,.22,0x2c2a29);s.bar([0,.55,-2.3],[0,.6,1.9],.09,0x6e6b66);
  s.bar([.3,.4,1.4],[.3,.4,-1.6],.1,0x77706a);s.bar([.3,.4,-1.6],[.55,.42,-3.82],.09,0x77706a);
  // Grille: bright frame, bars, an emblem; plates front and back, and a push bar on the bumper.
  s.box(0,1.03,3.62,1.5,.56,.05,black);for(const y of [.76,1.3])s.box(0,y,3.65,1.54,.05,.05,chrome);for(const q of [-1,1])s.box(q*.75,1.03,3.65,.05,.58,.05,chrome);for(let j=0;j<6;j++)s.box(0,.83+j*.08,3.655,1.44,.028,.035,j%2?chrome:seam);s.box(0,1.03,3.68,.22,.14,.02,redLens);
  s.box(0,.59,3.77,.4,.17,.02,0xf3ead0);s.box(0,.59,3.785,.28,.06,.01,0x27415a);s.box(-.62,1.2,-3.665,.36,.17,.02,0xf3ead0);s.box(-.62,1.2,-3.68,.24,.06,.01,0x27415a);
  // The stop arm folds flat behind the driver's window, on two hinges.
  const oct=(x,r,c)=>s.loft([[x,r],[x+.016,r]].map(([v,k])=>Array.from({length:8},(_,j)=>{const a=(j+.5)*Math.PI/4;return V3(v,1.19+k*Math.cos(a),1.94+k*Math.sin(a))})),c);
  s.box(1.235,1.19,1.56,.05,.3,.07,black);s.bar([1.26,1.19,1.56],[1.27,1.19,1.94],.04,chrome);oct(1.27,.26,0xf3ead6);oct(1.284,.235,0xb5281c);
  s.mesh(root).name='Bus bodywork';
  const sign=(text,x,y,z,turn,w,c='#f3ab29',k='#231f20')=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.y=turn;root.add(g);signBoard(g,text,0,0,0,w,c,k)};
  sign('SCHOOL BUS',0,2.73,2.553,0,1.16);sign('SCHOOL BUS',0,2.73,-3.693,Math.PI,1.16);
  sign('COUNTY SCHOOLS',1.212,1.18,.1,Math.PI/2,1.5);sign('COUNTY SCHOOLS',-1.212,1.18,.5,-Math.PI/2,1.5);sign('STOP',1.304,1.19,1.94,Math.PI/2,1.1,'transparent','#fff6e6')
 }
 function makeBus(display=false){
  bus=new T.Group();bus.name='County bus';scene.add(bus);bus.position.set(0,0,6);
  busBlock={x:0,z:6,w:2.5,d:7.4,h:2.89};if(!display)blocks.push(busBlock);
  const put=(x,z,y,w,d,h,c,g=box)=>prop(x,z,y,w,d,h,c,g,bus);
  // The floor is cut away behind the front door for the stairwell.
  for(const [x,z,w,d] of [[0,-1.045,2.27,5.15],[.33,1.98,1.61,.9],[0,3.025,2.27,1.19]])put(x,z,.74,w,d,.44,ink);
  put(0,-1.065,.98,2.39,5.16,.08,ink);put(.33,1.98,.98,1.73,.94,.08,ink);
  // Rear emergency exit with a recessed seal and release bar.
  for(const s of [-1,1]){
   put(.82*s,-3.59,1.94,.75,.11,1.88,amber);
   put(.43*s,-3.61,1.93,.055,.14,1.86,ink);
   if(s>0)for(const y of [1.18,2.43])put(.44,-3.66,y,.08,.08,.19,ink,pole);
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
  dressBus(bus,amber);
  vehicleGlass(put(0,2.45,2.07,2.24,.045,.96,0x345465));put(0,2.53,2.11,.045,.07,1,ink);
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
  // Three steps climb inside the body, from a sill flush with the flank. Ribbed
  // black treads, bright nosings and a grab rail on each side of the well.
  put(-.83,1.98,.33,.68,.9,.06,ink);put(-1.165,1.98,.37,.07,.9,.1,0x8d9092);
  for(const [j,x] of [-1.03,-.79,-.56].entries()){
   const y=.42+j*.27;put(x+.08,1.98,y-.1,.42-j*.03,.84,.2,0x4a4e50);put(x,1.98,y+.01,.26,.82,.024,0x202324);put(x-.125,1.98,y+.004,.022,.82,.045,0xd9b23c);
   for(let k=0;k<4;k++)put(x-.075+k*.055,1.98,y+.026,.012,.78,.01,0x3b3f41)
  }
  put(-.475,1.98,.7,.04,.86,.5,ink);
  for(const z of [1.545,2.415]){
   put(-.83,z,.74,.66,.035,.88,0xb98a2c);put(-1.13,z,1.76,.1,.07,1.6,amber);
   for(const [a,b] of [[[-.98,1.05],[-.56,1.62]],[[-.56,1.62],[-.56,2.2]]]){const l=Math.hypot(b[0]-a[0],b[1]-a[1]);put((a[0]+b[0])/2,z+(z<2?.07:-.07),(a[1]+b[1])/2,.034,.034,l,0xc9ccc9,pole).rotation.z=-Math.atan2(b[0]-a[0],b[1]-a[1])}
  }
  put(-1.15,1.98,2.56,.1,.9,.08,ink);
  // Fuel filler on the right flank: a dark pocket, an angled neck and a hinged door.
  {const s=sculpt(12),z=-1.28,y=1.17;s.box(1.215,y,z,.05,.34,.34,0x6b3f12);s.box(1.232,y,z,.03,.28,.28,0x17191b);
   s.bar([1.2,y-.004,z],[1.252,y+.004,z],.13,0x8e9694);s.bar([1.244,y,z],[1.258,y+.003,z],.155,0xb9c0bd);s.bar([1.254,y+.002,z],[1.262,y+.004,z],.1,0x0c0d0e);
   s.box(1.25,y-.2,z,.03,.05,.3,0x2b2520);s.mesh(bus);
   const label=new T.Group();label.position.set(1.225,y+.225,z);label.rotation.y=Math.PI/2;bus.add(label);signBoard(label,'DIESEL',0,0,0,.34,'#2b2520');
   fuelDoor=new T.Group();fuelDoor.position.set(1.28,y,z-.15);bus.add(fuelDoor);const d=sculpt(13);d.box(0,0,.15,.024,.3,.3,amber);d.box(.014,0,.15,.01,.23,.23,0xf7ba45);d.box(.022,0,.265,.02,.07,.025,0x2b2520);for(const q of [-.1,.1])d.rod(0,q,0,.035,.06,0x2b2520);d.mesh(fuelDoor)}
  // Two glazed leaves fold inward against the sides of the well.
  leaves=[1,-1].map(q=>{
   const leaf=new T.Group();leaf.name='Bus door';bus.add(leaf);leaf.position.set(-1.175,.38,q>0?1.57:2.39);
   prop(0,q*.205,.29,.045,.4,.56,amber,box,leaf);
   for(const z of [.02,.385])prop(0,q*z,1.07,.05,.045,2.12,ink,box,leaf);
   for(const y of [.04,.58,1.36,2.11])prop(0,q*.205,y,.05,.4,.05,ink,box,leaf);
   for(const [y,h] of [[.97,.72],[1.735,.7]])vehicleGlass(prop(0,q*.205,y,.024,.32,h,0x284452,box,leaf));
   prop(-.03,q*.385,1.07,.02,.03,2.1,0x15171a,box,leaf);
   return Object.assign(leaf,{way:q})
  });
  put(.56,2.28,1.89,1,1,1,ink,new T.TorusGeometry(.21,.024,5,22)).rotation.x=-.56;
  put(.56,2.3,1.77,.065,.065,.36,ink,pole).rotation.x=-.8;
  batchParts(bus);if(display)return bus;
  const driver=ranchHand(0,0,0x91a7ac,0x83736a,'driver');
  driver.root.name='Bus driver';bus.add(driver.root);driver.root.position.set(.56,.93,1.81);
  driver.pose(0,false,'seat');
  for(const {arm,elbow} of driver.arms){arm.rotation.set(-.85,0,0);elbow.rotation.set(-1.24,0,0)}
  busZone=fieldZone(-3.96,6,3.1);busZone.visible=false
 }
 function deploy(){
  fieldUnit('commander',-1.7,38);fieldUnit('rifle',-3.5,38);
  fieldUnit('rifle',-.2,38);fieldUnit('gunner',-2.95,40);fieldUnit('medic',-1.2,40);fieldUnit('scout',.6,40);
  for(const [x,z] of [[-29.4,-7.3],[9.4,-2.6],[-23.6,-7.6],[9.6,-30.4]]){
   const guard=fieldUnit('rifle',x,z,true);guard.post=true;
   if(Math.abs(x)>10)guard.watch=true
  }
  patrolUnit(fieldUnit('rifle',-1,-6,true),[[-4,-4],[5,-3],[1,-9]]);
  patrolUnit(fieldUnit('rifle',34,-6,true),[[23,-2],[24,-7],[35,-7]]);
  const mg=fieldUnit('gunner',-2.6,-13.9,true);mg.watch=mg.post=true;
  // Work for the Scout: a radio man beyond everyone else's reach, and a machine
  // gun that owns the open pasture in front of the windpump.
  caller=fieldUnit('rifle',4.8,-13.8,true);caller.post=true;caller.hp=caller.max=50;
  for(const [x,z] of [[35,13],[38,16]]){const u=fieldUnit('rifle',x,z,true,-1.2);u.post=u.watch=u.prone=true;lying.push(u)}
  const nest=fieldUnit('gunner',26.4,-7.6,true,-Math.PI/2);nest.watch=nest.post=true;
  speak(ridge.hero,'Let’s get these ranchers to safety!',4)
 }
 // A field set on two crates, its whip aerial lashed to a fence rail.
 function radioPost(x,z){
  const g=site(x,z,.9,.8,.9),s=sculpt(71),olive=0x4f5a3a;
  s.box(0,.22,0,.86,.44,.62,0x8c6a42);s.box(0,.45,0,.9,.05,.66,0xa47d50);s.box(0,.68,-.04,.62,.42,.36,olive);s.box(-.31,.68,-.04,.02,.34,.3,0x2b3127);
  for(const [a,b] of [[-.12,.1],[.06,.1],[-.12,-.12]])s.geo(sceneryRod,-.335,.68+b,a,.07,.03,.07,0xc9c3ae,0,0,Math.PI/2);s.box(-.335,.6,.1,.02,.12,.1,0xd7b04a);
  s.bar([.2,.85,-.1],[.42,3.5,-.2],.022,0x23271f);s.box(-.1,.93,-.04,.2,.06,.08,0x1f231c);s.bar([-.3,.5,.2],[-.52,.1,.3],.03,0x1f231c);s.mesh(g);g.name='Field radio'
 }
 // The first hit on the SSF sends the radio man to his set. Reach him in time and nobody
 // else is coming.
 // Two men lie in the eastern corn and let the squad come close before they fire.
 const lying=[];
 function call(allies){
  for(const u of lying)u.holdFire=u.hp===u.max&&!allies.some(v=>D(u.p,v.p)<10);
  if(called||!caller)return;
  if(!alive(caller)){called='cut';const u=allies.find(v=>v.role==='scout')||ridge.hero;speak(u,alarm?'Radio man is down. He never got the call out.':'Radio man is down. Nobody heard a thing.',4);return}
  if(!alarm&&units.some(u=>u.enemy&&!u.staged&&u.hp<u.max)){alarm=clock;caller.calling=true;say('Their radio man is calling for help! Drop him within '+callTime+' s.',4)}
  if(!alarm||clock-alarm<callTime)return;
  called='sent';report('signal',caller.p,'',.8);say('The call went out. Two more riflemen are coming down the north road.',5);
  for(const x of [-1.2,1.2])patrolUnit(fieldUnit('rifle',x,-46,true),[[x,-20],[x*2,-6],[x*2.4,2]],false)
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
   // Called in by the fight, so they count as having been in contact. From the west, the second
   // man cuts across the pasture and reaches the cattle before he can see the bus.
   const foe=fieldUnit('rifle',wing*42,z-3,true,-wing*Math.PI/2);foe.sawFoe=clock-3;
   patrolUnit(foe,[wing<0&&z>0?[-29,9]:[wing*24,-4],[wing*10,z],[wing*3,4]],false)
  }
  say('Second group on the '+(wing<0?'west':'east')+' flank!');wing=0
 }
 function syncSight(allies,dt){
  const spotted=allies.some(u=>{
   // Standing wheat hides the pattern until someone is close to it.
   const range=Math.min(visionRange(u),13);
   if(D(u.p,circle)>range+6.4)return false;
   return pads.some(([x,z,r])=>{
    const dist=Math.hypot(x-u.p.x,z-u.p.z);
    if(dist>=range+r)return false;
    const k=Math.min(1,r/(dist||1));
    return canSee(u,V(x+(u.p.x-x)*k,z+(u.p.z-z)*k))
   })
  });
  // Once found, the circle stays on the map like any other landmark.
  pattern.visible=clearFog||spotted||discovered;
  standingWheat.visible=!pattern.visible;
  if(spotted&&!discovered){
   discovered=true;say('Crop circles! Who parked a saucer in the wheat?');
   if(volume&&typeof Audio!=='undefined'){
    const cue=new Audio(arrivalCue);cue.volume=.28*volume;cue.play().catch(()=>{})
   }
  }
  bird.root.visible=inTeamSight(allies,bird.root.position);
  const inside=u=>alive(u)&&Math.abs(u.p.x+26)<4&&Math.abs(u.p.z+12)<3.5;
  const reveal=barnView(allies)||
   workers.some(w=>!w.seated&&inside(w)&&inTeamSight(allies,w.p));
  for(const {material:m} of roof.children){
   m.opacity+=((reveal?.12:1)-m.opacity)*Math.min(1,dt*16);
   m.depthWrite=!reveal
  }
 }
 // The windpump, the cattle and the crow carry on whatever else is happening.
 function life(dt){
  rotating.rotation.z+=dt*.64;
  for(const cow of cows){
   if(cow.hp)cow(clock);
   else if(!cow.torn)cow.fall(clock-cow.fell,cow.side)
  }
  bird(dt,ended||insert?[]:team())
 }
 // It pulls away, settles at road speed and follows the bends out of the county.
 function drive(dt){
  driving+=dt;
  const t=Math.max(0,driving-.72),z=6+(t<3.2?1.84*t*t:18.84+11.78*(t-3.2)),road=z=>{
   const l=routes[0].list;for(let i=1;i<l.length;i++)if(l[i].z>=z){const a=l[i-1],b=l[i];return a.x+(b.x-a.x)*clamp((z-a.z)/(b.z-a.z||1),0,1)}return l.at(-1).x
  },ease=smooth((z-30)/12),x=road(z)*ease;
  if(z>112){bus.visible=false;return}
  const y=horizon.outside(x,z)>0?horizon.surface(x,z)+.04:0,ahead=horizon.outside(x,z+3)>0?horizon.surface(x,z+3)+.04:0;
  bus.position.set(x,y,z);bus.rotation.y=Math.atan2(road(z+3)-road(z-3),6)*ease;
  for(const hub of wheels)hub.rotation.x=(z-6)/.517;
  bus.rotation.x=.012*Math.sin(driving*9)*Math.min(1,driving)-Math.atan2(ahead-y,3)*ease
 }
 let shown=false,late=0;
 function tick(dt){
  if(!shown){shown=true;if(sceneOn('scout'))return scoutScene(t=>{late=t;speak(ridge.hero,'Let’s get these ranchers to safety!',4)})}
  latch.step(dt);if(!driving)rustle(team());
  gate.slide=clamp(gate.slide+(gate.open?1:-1)*dt*1.35,0,1);
  gate.panel.position.z=12+4.2*smooth(gate.slide);
  if(gate.open&&gate.slide===1&&!gate.block.destroyed){gate.block.destroyed=true;sceneryVersion++}
  const allies=team(),hostile=units.filter(v=>v.enemy&&alive(v));
  life(dt);glints[0].visible&&=!bird.found&&awebos[0].hp>0;glints[1].visible&&=!discovered;
  cache();
  for(const s of sites)if(!s.when&&allies.some(v=>D(v.p,s)<2.35)&&!hostile.some(v=>D(v.p,s)<4)){
   s.when=clock;s.zone.visible=false;
   if(s===sites[0]){
    operation.speaker=workers[0];speak(operation.speaker,'Bless you! Lights came down over the northeast wheat last night. Go see for yourself.',6);
    say('Barn clear. Ranch hands headed to the bus.')
   }else{
    operation.speaker=workers[3];speak(operation.speaker,'Thank you! I will run for the bus.',4);
    say('Windpump secured. The ranch hand is headed to the bus.')
   }
  }
  if(!told&&clock>6+late){told=1;driverSays('I need fuel before we can go! There is a diesel tank up north, behind the farmhouse.')}
  call(allies);
  // The Scout speaks up once he is somewhere Z would really do it.
  if(told===1&&clock>13+late){const u=allies.find(v=>v.role==='scout');if(called||!u)told=2;else if(D(u.p,caller.p)<19&&sightline(u.p,caller.p,0)&&scoutLane(u,caller,.3)){told=2;speak(u,'Radio man by the farmhouse. Lay me down with Z and I can reach him before he calls.',6)}}
  carry(dt,hostile,allies);
  if(!wave&&fueled&&sites.every(s=>s.when)){wave=clock;busZone.visible=true;waveIn()}
  for(const [i,w] of workers.entries()){
   if(!w.hp||w.seated)continue;
   if(w.site.when&&clock-w.site.when>i*.65){
    const p=w.root.position;
    if(!w.path){
     w.seat=evacuated+workers.filter(v=>v.path&&!v.seated).length;
     const z=6-2.18+w.seat*.91;
     w.path=[...route(p,V(-2.1,7.98),.46),V(-1.5,7.98),V(-1.06,7.98,.43),V(-.8,7.98,.7),V(-.5,7.98,1),V(0,7.98,1),V(0,z,1),V(-.71,z,1)]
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
  const swing=1.5*smooth((clock-(Math.min(...sites.map(s=>s.when||clock))))*2)*(1-smooth(driving*2));for(const leaf of leaves)leaf.rotation.y=leaf.way*swing;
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
   report('bus');report('bushorn');
   rangeView(V(0,7,1.35),10,-1.21,23);
   driving=.001
  }
  if(!clearStripStep(clearing,dt))return;
  drive(dt);
  if(driving>1)focus.z=Math.min(24,bus.position.z+1);
  if(driving>3.95)fieldWin('Copper Ranch evacuated')
 }
 function goal(){
  if(driving&&clearing.some(v=>v.path.length))return 'Clearing the road for the bus.';
  if(driving)return 'All four aboard. The county road is open!';
  if(!wave){
   const left=sites.filter(s=>!s.when).map(s=>s===sites[0]?'free the three hands in the barn':'reach the hand at the windpump');
   if(!pump.done)left.push('fill the fuel can at the diesel tank (4 s)');else if(!fueled)left.push(carrier?'walk the fuel can to the bus (4 s)':'pick up the dropped fuel can');
   const text=left.join(', ');
   return text.charAt(0).toUpperCase()+text.slice(1)+'. Any order. '+evacuated+'/4 aboard.'
  }
  return 'Hold the gold ring by the bus. Keep the SSF outside. '+Math.min(holdSeconds,Math.floor(defence))+'/'+holdSeconds+' s  ·  '+evacuated+'/4 aboard.'
 }
 function objectives(){
  return {main:[['Free three ranch hands in the barn',sites[0].when],['Reach the ranch hand at the windpump',sites[1].when],
   ['Fill a fuel can at the diesel tank · 4 s',pump.done],['Fill the bus from the can · 4 s',fueled],['Board ranch hands · '+evacuated+'/4',evacuated===workers.length],
   wave&&['Hold the bus perimeter · '+holdSeconds+' s',defence>=holdSeconds]],
   optional:[['Collect county emergency stores',cache.collected],['Keep all three cattle alive',driving&&cows.every(c=>c.hp),cows.some(c=>!c.hp)],['Drop the radio man before he calls for help',called==='cut',called==='sent']]}
 }
 return {life,epilogue:dt=>{if(driving)drive(dt)},syncSight,gateAt,gateSpot,tasks,toggleGate,penEntry,shelf:(x,z,y)=>{const d=Math.hypot(Math.max(0,23-x,x-61),Math.max(0,-45-z,z+22));return .012+(y-.012)*smooth((d-5)/7)},gateLabel:()=>gate.open?'Right-click to close':'Right-click to open',get civilians(){return workers.concat(cows)},objectives,makeBus,inField,eggTotal:2,eggFound:()=>Number(!!bird.found)+Number(discovered),title:'Last Bus at Copper Ranch',brief:'The SSF took Copper Ranch this morning. Four ranch hands are still here and so is the last county bus, but it needs fuel. Free three hands from the barn to the west, reach the fourth at the windpump to the east, and fill a can at the diesel tank behind the farmhouse to the north. Do it in any order and carry the can back to the bus. Once it starts, the SSF will come for it, so hold the road for 21 seconds while everyone boards. Every ranch hand must survive.',work:workAtStation,workPose:(u,remember)=>(u.stationJob===filler?fillPose:panelPose)(u,remember),
  region:'farmland',routes,tree:['oak'],stone:0x9a8a70,ground:0x9b9b4f,edge:0x8a6343,clearEdge:(x,z)=>Math.abs(x)<5,build,deploy,tick,goal,
  markers:()=>driving?[]:[...cows.filter(c=>c.hp&&clock-c.hitAt<4).map(c=>[c.p.x,c.p.z,'Cattle under fire','#ff8a5c']),...wave?[[-4,6,'Hold the bus']]:[...sites.filter(s=>!s.when).map(s=>[s.x,s.z,s.name]),...(caller&&!called&&alive(caller)?[[caller.p.x,caller.p.z,alarm?'Radio call · '+Math.max(0,Math.ceil(callTime-clock+alarm))+' s':'Radio man','#ff8a5c']]:[]),...(pump.done?fueled?[]:carrier?[filler.marker()]:[[can.position.x,can.position.z,'Fuel can']]:[pump.marker()])]]}
}


