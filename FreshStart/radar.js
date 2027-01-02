'use strict';
// The P-80 of Air Control, nose toward -z. The Big Battle airstrike flies it too.
function jetFighter(){
 const alloy=0xd3d9d9,night=0x202c40;
 const jet=new T.Group();jet.name='P-80';
 const add=(x,z,y,w,d,h,c,g)=>prop(x,z,y,w,d,h,c,g,jet);
 const fuselage=new T.LatheGeometry([[0,-3.64],[.12,-3.58],[.26,-3.32],[.39,-2.78],[.46,-1.6],[.49,-.45],[.45,.68],[.32,2.26],[.25,3.34],[0,3.34]].map(([r,z])=>new T.Vector2(r,z)),20);
 add(0,0,0,1,1,1,alloy,fuselage).rotation.x=Math.PI/2;
 add(0,-3.604,0,.17,.11,.17,night,ball);
 add(0,-1.4,.37,.65,1.49,.63,0x213844,ball);
 add(0,-1.71,.383,.627,.043,.60,alloy,ball).rotation.x=.32;
 add(0,-1.97,.545,.027,.46,.028,alloy).rotation.x=-.47;
 add(0,3.34,0,.47,.47,.11,iron,pole).rotation.x=Math.PI/2;
 add(0,3.41,0,.35,.05,.35,0xff923b,ball);
 function foil(points,depth){
  const shape=new T.Shape(points.map(([x,z])=>new T.Vector2(x,z)));
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelSegments:2,bevelSize:.032,bevelThickness:.036});
  geo.translate(0,0,-depth/2);return geo
 }
 const fin=foil([[.09,1.54],[1.28,2.66],[1.36,2.94],[1.31,3.08],[.09,3.25]],.05);
 add(0,0,0,1,1,1,alloy,fin).rotation.set(Math.PI/2,Math.PI/2,0);
 for(const s of [-1,1]){
  const wing=foil([[.28,-.91],[3.48,-.28],[3.57,.41],[.28,.87]].map(([x,z])=>[x*s,z]),.064);
  add(0,0,-.14,1,1,1,alloy,wing).rotation.x=Math.PI/2;
  const tail=foil([[.12,2.08],[1.47,2.82],[1.39,3.04],[.1,3.02]].map(([x,z])=>[x*s,z]),.036);
  add(0,0,.16,1,1,1,alloy,tail).rotation.x=Math.PI/2;
  add(.468*s,-.49,-.056,.49,1.96,.52,alloy,ball);
  add(.517*s,-1.36,-.06,.328,.16,.368,night,ball).rotation.y=-s*.33;
  add(3.51*s,-.06,-.22,.42,1.69,.45,alloy,ball);
  add(2.74*s,.44,-.066,1.31,.02,.012,0x798584).rotation.y=s*.14;
  add(.34*s,1.98,.02,.035,.93,.154,night);
  add(.345*s,1.98,.02,.065,.463,.46,night,ball)
 }
 add(2.27,0,-.061,1.22,.194,.018,night);
 add(2.27,0,-.049,.68,.68,.018,night,pole);
 const star=new T.Shape(Array.from({length:10},(_,i)=>{
  const r=i%2?.126:.307;return new T.Vector2(r*Math.sin(i*Math.PI/5),r*Math.cos(i*Math.PI/5))
 }));
 const badge=new T.ShapeGeometry(star);
 add(2.27,0,-.036,1,1,1,ivory,badge).rotation.x=-Math.PI/2;
 for(const s of [-1,1]){
  add(s*.383,1.98,.02,.68,.68,.68,ivory,badge).rotation.y=s*Math.PI/2;
  add(2.27+s*.452,0,-.043,.245,.126,.012,ivory)
 }
 batchParts(jet);
 // Life size next to the troops: eleven metres long.
 jet.scale.setScalar(1.75);return jet
}
// Filtered noise that swells as the jets close and drops in pitch as they leave.
function jetRoar(){
 if(!ac||!volume)return;
 const n=ac.sampleRate*7,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);let v=0;
 for(let i=0;i<n;i++){v=v*.86+(Math.random()*2-1)*.14;d[i]=v*3}
 const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;
 s.buffer=b;f.type='lowpass';f.frequency.setValueAtTime(260,t);f.frequency.exponentialRampToValueAtTime(2600,t+1.9);f.frequency.exponentialRampToValueAtTime(520,t+3.2);f.frequency.exponentialRampToValueAtTime(140,t+6.8);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.42*volume,t+1.9);g.gain.exponentialRampToValueAtTime(.12*volume,t+3.6);g.gain.exponentialRampToValueAtTime(.0001,t+6.8);
 s.connect(f);f.connect(g);g.connect(limiter);s.start(t);s.stop(t+7)
}
// A polished disc on jacks, half hidden under a tarp. The metal fakes a studio reflection in view space.
function sportModel(parent){
 const g=new T.Group(),R=3.3,lathe=(rows,n=72)=>new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r,y)),n);
 g.name='Sport Model';parent.add(g);
 const metal=new T.MeshStandardMaterial({color:new T.Color(0xc3cbd2).convertSRGBToLinear(),roughness:.34,metalness:.2,side:T.DoubleSide});
 metal.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  float sky=smoothstep(-.35,.95,normal.y),key=pow(max(0.,dot(normal,normalize(vec3(-.5,.62,.6)))),22.),edge=1.-abs(normal.z);
  diffuseColor.rgb*=.34+.52*sky+1.3*key+.5*edge*edge+.22*smoothstep(.16,.0,abs(normal.x-.42));`)};
 const add=(geo,m)=>{const o=new T.Mesh(geo,m);o.castShadow=o.receiveShadow=true;g.add(o);return o};
 // Belly, disc with its knife edge, stepped rings and the cabin.
 add(lathe([[.3,.001],[.3,.9],[.33,1],[.4,1.06],[.43,1.08],[.43,1.5],[.47,1.62],[.56,1.74],[.58,1.76]]),metal);
 add(lathe([[.62,1.78],[.7,2.02],[.88,2.6],[1.08,3.1],[1.19,R-.03],[1.215,R]]),metal);
 add(lathe([[1.215,R],[1.25,R-.03],[1.36,3.1],[1.56,2.6],[1.72,2.05],[1.8,1.72]]),metal);
 add(lathe([[1.79,1.74],[1.85,1.73],[1.92,1.66],[1.955,1.56],[1.96,1.54],[2.01,1.53],[2.06,1.48],[2.085,1.4]]),metal);
 add(lathe([[2.14,1.33],[2.2,1.3],[2.56,.99],[2.62,.93],[2.65,.84],[2.655,.001]]),metal);
 const s=sculpt(51),dark=0x14181a;
 s.turned(0,0,[[2.07,1.36],[2.15,1.33]],dark,48);s.turned(0,0,[[.55,1.76],[.63,1.79]],dark,48);
 for(let i=0;i<9;i++){
  const a=i/9*Math.PI*2+.35,p=(o,k)=>{const y=2.25+.26*k,r=1.27-.86*(y-2.2)+.012,q=a+o*(.17-.035*k)/1.05;return new T.Vector3(r*Math.sin(q),y,r*Math.cos(q))};
  s.quad(p(-1,0),p(1,0),p(1,1),p(-1,1),0x0b0f11)
 }
 s.rod(0,2.67,0,.2,.03,0x9aa2a8);s.rod(0,2.8,0,.03,.26,0xc3cbd2);
 // Screw jacks on timber blocks.
 for(let i=0;i<4;i++){const a=Math.PI*(i/2+.25),x=2.1*Math.sin(a),z=2.1*Math.cos(a);s.box(x,.1,z,.52,.2,.52,0x80603e,0,a);s.rod(x,.36,z,.24,.34,0xb3392a);s.rod(x,.6,z,.1,.24,0x8b9294);s.rod(x,.73,z,.26,.05,0x4b5357)}
 // Canvas pulled tight from the cabin roof to the rim, then hanging to the floor in pleats.
 const cloth=[0x7c7a55,0x737150,0x85825c],n=64,rows=[];
 const top=r=>r<.88?2.71:Math.max(2.71-(r-.88)*(1.44/(R-.88))-.1*Math.sin(Math.PI*(r-.88)/(R-.88)),r>1.7?1.86-(r-1.72)*.34:0)+.02;
 for(let i=0;i<=12;i++)rows.push([R*1.01*i/12,0]);for(let i=1;i<=6;i++)rows.push([R*1.01,i/6]);
 const at=(i,j)=>{
  const [r,k]=rows[i],wander=.1*Math.sin(r*2.6)+.07*Math.sin(r*5.1+1)+.14*k*Math.sin(k*4),q=j/n;
  const a=Math.PI*(1+q)-.12+wander*(1-2*q)*Math.min(1,1.4/(r+.3)),fold=Math.sin(a*17)+.5*Math.sin(a*29+1);
  const out=r+k*(.1+.13*fold+.16*k),y=k?top(r)*(1-k)+(.05+.07*(1+Math.sin(a*6)))*k:top(r)+.022*fold*r/R*(r>1?1:0);
  return new T.Vector3(out*Math.sin(a),y,out*Math.cos(a))
 };
 const t=sculpt(52);
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<n;j++){
  const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),d=at(i,j+1),tone=i===rows.length-2||j<1||j>n-2?0x5d5c40:cloth[Math.floor(j/8+i/5)%3];
  t.quad(a,b,c,d,tone,.97+.05*t.roll());
  const lift=.012;for(const v of [a,b,c,d])v.y-=lift;t.quad(d,c,b,a,0x4c4b36)
 }
 // Ropes and sandbags keep the hem down.
 for(const q of [.12,.36,.64,.88]){const p=at(rows.length-2,Math.round(q*n)),o=new T.Vector3(p.x*1.13,.12,p.z*1.13);t.bar([p.x,p.y+.2,p.z],[o.x,o.y,o.z],.03,0xcbb98d);t.geo(sceneryBall,o.x,.12,o.z,.3,.13,.2,0xa68c5f,0,Math.atan2(p.x,p.z))}
 s.mesh(g);t.mesh(g).receiveShadow=false;return g
}
// A hangar nobody mentions. Its doors and their button face north, away from the usual view.
function quietHangar(x,z){
 const w=10.4,d=9,eave=2.6,rise=2.5,gap=2.6,tall=3.2,wall=0x8b9388,lite=0x99a196,frame=0x4b5559,n=16;
 const g=site(x,z),lid=new T.Group(),s=sculpt(71),r=sculpt(72);g.name='Hangar S-4';g.rotation.y=Math.PI;g.add(lid);
 const solid=(a,b,p,q,h)=>{const o={x:x-a,z:z-b,w:p,d:q,h};blocks.push(o);return o};
 for(const f of [-1,1]){
  solid(f*(w/2-.1),0,.2,d,eave);s.box(f*(w/2-.1),eave/2,0,.2,eave,d,wall);for(let i=0;i<=20;i++)s.box(f*w/2,eave/2,(i/20-.5)*(d-.2),.08,eave,.12,i%2?lite:wall);
  solid(f*(w/2+gap)/2,d/2-.1,w/2-gap,.2,eave);s.box(f*(w/2+gap)/2,eave/2,d/2-.1,w/2-gap,eave,.2,wall);for(let i=0;i<=5;i++)s.box(f*(gap+.1+i*(w/2-gap-.2)/5),eave/2,d/2,.12,eave,.06,i%2?lite:wall);
  s.box(f*(gap+.09),tall/2,d/2-.1,.18,tall,.3,frame)
 }
 solid(0,-d/2+.1,w,.2,eave);s.box(0,eave/2,-d/2+.1,w,eave,.2,wall);for(let i=0;i<=22;i++)s.box((i/22-.5)*(w-.2),eave/2,-d/2,.12,eave,.08,i%2?lite:wall);
 s.box(0,.03,0,w+.1,.06,d+.1,0x918b7c);for(let i=-2;i<=2;i++)s.box(i*2,.064,0,.03,.01,d-.3,0x777163);
 s.box(0,.066,d/2+.7,gap*2,.012,1.2,0x8a8474);
 // Bench, tool chest, lamps and drums against the walls.
 s.box(-4.55,.86,-1.9,.8,.08,2.6,0x7f5c3a);for(const b of [-3,-.8])s.box(-4.55,.42,b,.7,.84,.1,0x5e4630);s.box(-4.5,.98,-2.6,.5,.18,.4,0xb3392a);s.box(-4.55,.93,-1.5,.42,.03,.6,0xe9e2cc);s.rod(-4.5,1,-2.05,.12,.2,0x9fb0b4);
 for(const b of [-2.9,-2.4,-1.9,-1.4])s.box(-w/2+.23,1.6,b,.04,.4,.07,0x59636a);
 for(const [a,b] of [[4.5,-3.7],[4.6,3.5]]){s.rod(a,.45,b,.56,.9,0x46603f);s.rod(a,.92,b,.58,.05,0x2d3b2c)}
 for(const q of [-1,1]){const a=q*3.9,b=-3.75;for(let i=0;i<3;i++)s.bar([a,1.1,b],[a+.4*Math.sin(i*2.1),.06,b+.4*Math.cos(i*2.1)],.04,0x2b3032);s.bar([a,1.1,b],[a,2,b],.05,0x2b3032);s.box(a,2.05,b+.05,.6,.34,.16,0x2b3032,-.25);s.box(a,2.04,b+.14,.5,.24,.02,0xfff0bf,-.25)}
 solid(-4.55,-1.9,.8,2.6,1);
 s.mesh(g);
 // Roof and both gables fade together.
 const arc=(t,k=1)=>{const a=Math.PI*t;return [-Math.cos(a)*w/2*k,eave+Math.sin(a)*rise*k]},P=(v,b)=>new T.Vector3(v[0],v[1],b);
 for(let i=0;i<n;i++){
  const a=arc(i/n),b=arc((i+1)/n);
  r.quad(P(a,d/2),P(b,d/2),P(b,-d/2),P(a,-d/2),i%2?0x747f7b:0x7d8883);
  for(let j=0;j<=6;j++)r.bar([a[0]*1.004,a[1]+.02,(j/6-.5)*d],[b[0]*1.004,b[1]+.02,(j/6-.5)*d],.09,0x657069);
  for(const f of [-1,1]){
   const o=f*(d/2-.05),base=v=>f>0&&Math.abs(v)<gap+.01?tall:eave,A=new T.Vector3(a[0],Math.min(a[1],base(a[0])),o),B=new T.Vector3(b[0],Math.min(b[1],base(b[0])),o),c=i%2?lite:wall;
   f>0?r.quad(A,B,P(b,o),P(a,o),c):r.quad(B,A,P(a,o),P(b,o),c);r.bar([a[0],a[1],f*(d/2+.02)],[b[0],b[1],f*(d/2+.02)],.2,0xe6dfcb)
  }
 }
 r.box(0,tall+.1,d/2+.1,gap*4+.1,.18,.24,frame);r.box(0,4.45,d/2+.04,.34,.3,.16,frame);r.box(0,4.4,d/2+.14,.26,.2,.03,0xffd98a);
 for(const v of [-.25,.25])roofVent(r,0,eave+rise-.02,v*d,1.2);
 r.mesh(lid);signBoard(lid,'S-4',0,d/2+.12,3.85,1.7,'#30373a');
 const skins=[];lid.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.transparent=true;skins.push(m)}});
 // Two leaves meet in the middle and slide back along the inside of the wall, clear of the button.
 const leaves=[-1,1].map(f=>{
  const leaf=new T.Group(),k=sculpt(73+f);g.add(leaf);leaf.position.set(f*gap/2,0,d/2-.38);
  k.box(0,tall/2+.03,0,gap,tall-.06,.08,0xa6a595);for(let j=0;j<=8;j++)k.box((j/8-.5)*(gap-.1),tall/2+.03,.05,.07,tall-.1,.04,j%2?0x9a9988:0xb2b1a1);
  k.box(0,.42,.075,gap,.34,.02,0xd6a63d);for(let j=0;j<6;j++)k.box((j/6-.42)*gap,.42,.088,.2,.34,.01,0x2b2f30,0,0,.5);k.box(-f*(gap/2-.2),1.35,.09,.08,.5,.06,0x3a4144);k.mesh(leaf);return leaf
 });
 const barrier=solid(0,d/2,gap*2,.24,tall);
 const saucer=sportModel(g);saucer.position.z=-.25;saucer.visible=false;
 for(const [p,q] of [[4.7,4.7],[6.2,2.4],[2.4,6.2]])solid(0,-.25,p,q,1.3);
 // The button sits in a hooded box beside the doors.
 const a=gap+1.55,b=d/2,box1=prop(a,b+.1,1.4,.5,.2,.66,frame,box,g);prop(a,b+.24,1.77,.58,.36,.05,0x30373a,box,g);
 const button=prop(a,b+.24,1.4,.32,.32,.12,red,pole,g);button.rotation.x=Math.PI/2;button.material=button.material.clone();
 button.material.color.setHex(0xe84621);button.material.emissive.setHex(0x991600);
 const entry=V(x-a,z-b-.3,1.4),spark=glint(x,5.45,z-d/2+.2,2),doorway=V(x,z-d/2+.5,1.2),view=roofView(x,z,w,d,[doorway]);
 let opened=false,lift=0,seen=false;
 const presser=handyman([V(x-a,z-b-1.05)],()=>0,.55,()=>{
  if(opened)return;
  opened=true;spark.visible=false;button.material.color.setHex(0x75ff68);button.material.emissive.setHex(0x217622);report('gate',entry)
 },button);
 return {penEntry:entry,eggFound:()=>seen,gateLabel:()=>'Right-click to open hangar',
  // The wall has to face the camera before anyone can point at its button.
  gateAt(px,py){
   if(opened||Math.cos(angle)>-.2||!inTeamSight(team(),entry))return false;
   const [i,j]=at(entry);return Math.hypot(px-i,py-j)<Math.max(15,.56*height/zoom)
  },
  gateSpot:()=>opened?null:presser.spot(),
  toggleGate(){if(!opened&&!presser.send())say('Nobody can reach the button.')},
  runHangar(dt,allies){
   presser.step(dt);
   if(opened&&lift<1){
    lift=Math.min(1,lift+dt*.42);leaves.forEach((m,i)=>m.position.x=(i*2-1)*(gap/2+(gap-.24)*smooth(lift)));
    if(lift>.5&&!barrier.destroyed){barrier.destroyed=true;sceneryVersion++}
   }
   const open=barrier.destroyed&&view(allies);
   saucer.visible=opened&&(open||lift<1);
   for(const m of skins){m.material.opacity+=((open?.07:1)-m.material.opacity)*Math.min(1,dt*10);m.material.depthWrite=!open;m.castShadow=!open}
   if(!seen&&open&&allies.some(u=>canSee(u,doorway))){
    seen=true;
    const finder=allies.filter(u=>canSee(u,doorway)).reduce((a,b)=>D(a.p,doorway)<=D(b.p,doorway)?a:b);
    speak(finder,'Probably shouldn’t mention this in the debrief.',5);
    if(volume&&typeof Audio!=='undefined'){const cue=new Audio(arrivalCue);cue.volume=.28*volume;cue.play().catch(()=>{})}
   }
  }}
}
// Quarters with the roof off once the squad looks in: bunks, lockers, a card table and the arcade cabinet.
function openBarracks(x,z){
 const w=14,d=7.6,h=2.72,c=0xccbe98,trim=0x4d5a3c,g=site(x,z),roof=site(x,z),s=sculpt(41),lid=sculpt(42),lite=shadeHex(c,1.08);
 g.name='Barracks';roof.name='Barracks roof';
 const solid=(a,b,p,q,t)=>blocks.push({x:x+a,z:z+b,w:p,d:q,h:t});
 const wall=(a,b,l,k)=>{
  solid(a,b,l,k,h+.2);s.box(a,h/2,b,l,h,k,c);s.box(a,.16,b,l+.05,.32,k+.05,0x70685c);
  for(let y=.5;y<h-.1;y+=.24)for(const f of [-1,1])s.box(a+(l>k?0:f*l/2),y,b+(l>k?f*k/2:0),l>k?l:.03,.03,l>k?.03:k,lite)
 };
 s.box(0,.02,0,w,.06,d,0x8f7350);for(let i=-9;i<=9;i++)s.box(0,.052,i*.4,w-.2,.01,.025,0x6f5638);
 // Doorways are a man wide, a touch over the doors on the other buildings: one in front, one at the east end.
 wall(0,-d/2,w,.18);wall(-w/2,0,.18,d);wall(w/2,-1.585,.18,4.43);wall(w/2,2.835,.18,1.93);wall(-3.81,d/2,6.38,.18);wall(3.81,d/2,6.38,.18);
 for(const q of [-.62,.62])s.box(q,1.07,d/2,.1,2.14,.3,trim);s.box(0,2.43,d/2,1.24,.58,.18,c);s.box(0,2.16,d/2,1.34,.1,.3,trim);
 for(const q of [.63,1.87])s.box(w/2,1.07,q,.3,2.14,.1,trim);s.box(w/2,2.43,1.25,.18,.58,1.24,c);s.box(w/2,2.16,1.25,.3,.1,1.34,trim);
 s.box(-1.25,1.06,d/2+.15,1.12,2.06,.08,0x33525c);s.box(-1.25,1.55,d/2+.2,.56,.46,.02,0x587687);s.geo(sceneryBall,-1.7,1.02,d/2+.24,.08,.08,.08,0xe4ab49);
 s.box(0,.05,d/2+.5,1.7,.1,.9,0x9b9384);s.box(w/2+.5,.05,1.25,.9,.1,1.6,0x9b9384);
 for(const q of [-5,4.2])windowUnit(s,q,1.6,d/2+.09,1.7,.86,0,{frame:trim});for(const q of [-5.2,-1.8,1.8,5.2])windowUnit(s,q,1.7,-d/2-.09,1.2,.7,Math.PI,{frame:trim});windowUnit(s,-w/2-.09,1.6,.4,1.4,.86,-Math.PI/2,{frame:trim});
 // Double bunks stand head to the north wall with a foot locker each.
 for(const [i,a] of [-6.1,-4.4,-2.7,-1].entries()){
  const b=-2.6;solid(a,b,1,2.1,1.6);
  for(const q of [-.46,.46])for(const r of [-1,1])s.box(a+q,.85,b+r,.06,1.7,.06,0x4b5559);
  for(const y of [.42,1.34]){s.box(a,y,b,.94,.06,2,0x4b5559);s.box(a,y+.1,b,.88,.14,1.94,0xd8d2bd);s.box(a,y+.115,b+.28,.92,.15,1.36,[0x66704c,0x5b6b78][(i+(y>1))%2]);s.box(a,y+.21,b-.74,.62,.12,.34,ivory)}
  for(const y of [.7,1])s.box(a+.5,y,b+.8,.04,.04,.36,0x6a757a);
  s.box(a,.2,b+1.38,.8,.36,.44,0x5e6a4a);s.box(a,.4,b+1.38,.84,.05,.48,0x47533a);s.box(a,.3,b+1.61,.1,.08,.02,0xc7bf9f)
 }
 // Lockers, a card table with a hand left on it, a radio, a rug and a dartboard.
 for(let i=0;i<4;i++){s.box(1+i*.62,1,-3.42,.58,1.9,.5,i%2?0x66776f:0x5d6f68);for(let k=0;k<3;k++)s.box(1+i*.62,1.62-k*.07,-3.16,.34,.025,.02,0x36423f);s.box(1.2+i*.62,1.05,-3.15,.04,.14,.03,0xc7bf9f)}solid(1.93,-3.42,2.5,.5,2);
 s.box(-4,.055,0.5,3.6,.012,2.3,0x7a3b2c);s.box(-4,.06,0.5,3.2,.012,1.9,0xa85a3a);s.rod(-4,.4,.5,.12,.72,0x4b3a2a);s.rod(-4,.79,.5,1.3,.07,0x8a633f);solid(-4,.5,1.1,1.1,.85);
 for(let i=0;i<9;i++)s.box(-4+.4*Math.cos(i*2.1),.835,.5+.4*Math.sin(i*2.1),.1,.008,.15,i%4?0xf5efdd:0xb5352a,0,i*1.3);s.rod(-3.72,.88,.7,.09,.12,0xc9d2cc);s.rod(-4.2,.85,.25,.16,.05,0x3b4042);
 for(let i=0;i<3;i++){const q=i*2.1+.5,a=-4+1.05*Math.cos(q),b=.5+1.05*Math.sin(q);s.rod(a,.24,b,.4,.44,0x5e4630);s.rod(a,.48,b,.44,.06,0x8c5f38)}
 s.box(-6.55,.5,2.9,.6,.96,1.3,0x7a5637);s.box(-6.55,1.16,2.9,.34,.36,.62,0x6b4a30);s.rod(-6.37,1.2,2.75,.18,.02,0xe8dfc4,0,Math.PI/2);solid(-6.55,2.9,.6,1.3,1.3);
 s.rod(-.1,1.75,-d/2+.11,.56,.05,0x2b2a26,Math.PI/2);s.rod(-.1,1.75,-d/2+.14,.46,.05,0xd8cba0,Math.PI/2);s.rod(-.1,1.75,-d/2+.17,.24,.04,0xb5352a,Math.PI/2);s.rod(-.1,1.75,-d/2+.19,.08,.04,0x3f6b52,Math.PI/2);
 for(const [a,k] of [[3.9,0xf2e8cf],[4.35,0xe3c56a]])s.box(a,1.7,-d/2+.12,.36,.5,.02,k);
 s.box(6.45,.4,3.1,.7,.8,.7,0xb3392a);s.box(6.45,.82,3.1,.74,.08,.74,0xeee3c9);solid(6.45,3.1,.7,.7,.9);
 s.mesh(g);
 lid.box(0,h+.12,0,w+.6,.2,d+.7,trim);for(let i=0;i<=30;i++)lid.box((i/30-.5)*(w+.5),h+.25,0,.07,.08,d+.7,0x626f4d);
 for(const f of [-1,1]){lid.box(0,h+.12,f*(d/2+.37),w+.66,.26,.07,ivory);lid.box(f*(w/2+.32),h+.12,0,.07,.26,d+.76,ivory)}
 rooftopUnit(lid,3.4,h+.22,-1.4,.9);roofVent(lid,-3.6,h+.22,.6,1.2);lid.mesh(roof);signBoard(roof,'BARRACKS',0,d/2+.42,h+.36,3.4);
 const skins=[];roof.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.transparent=true;skins.push(m)}});
 const view=roofView(x,z,w,d,[V(x,z+d/2-.5,1.2),V(x+w/2-.5,z+1.25,1.2)],.4,7);
 let open=false;const game=creekCabinet(x+5.5,z-3.1,()=>open);solid(5.5,-3.1,.84,.95,1.9);
 return {game,sync(allies,dt){
  open=view(allies);
  for(const m of skins){m.material.opacity+=((open?.07:1)-m.material.opacity)*Math.min(1,dt*12);m.material.depthWrite=!open;m.castShadow=!open}
  game.tick(dt)
 }}
}
function radarMission(){
 // The receivers sit in separate compounds. The flight line keeps the east side.
 const plan={LARK:{x:-24,z:-17,room:[-37,-1],turned:true},KITE:{x:14,z:-22,room:[23,-7],turned:false}};
 const routes=[
  routeLine([[8,118],[3,88],[-5,70],[-1,54],[0,40],[0,8],[0,-10],[-3,-24],[-3.6,-37]],5.4,'asphalt'),
  routeLine([[-118,20],[-88,28],[-64,16],[-46,12.6],[-24,14],[0,12]],5.2,'asphalt'),
  routeLine([[0,12],[14,11.4],[26,14],[35,15]],5.2,'asphalt'),
  routeLine([[49,-121],[49,121]],14,'runway'),
  routeLine([[43,-46],[37,-44],[35,-36],[35,0],[35,30],[37.4,40],[43,42]],6,'taxi'),
  routeLine([[-3.4,-27.6],[-10,-30],[-18,-32.8],[-29,-33],[-43,-37],[-64,-52],[-84,-48],[-118,-66]],4,'gravel')
 ];
 const dishes=[],caches=[],fort={x:-33.5,z:-50.6};let bunks,bay,norther,taken=false,jam;
 let uplink,alarm=false,quiet;
 function flyover(){
  const flight=site(0,0);
  const jet=jetFighter();
  jet.position.set(-6.5,0,-5);flight.add(jet);
  const wingman=jet.clone();wingman.position.set(6.5,.9,5);flight.add(wingman);
  jets={flight,t:0};jetRoar();
  cutaway(4,()=>{},()=>fieldWin('Air corridor open'),true)
 }
 // Up the road from the south, low over Air Control and away to the north. The
 // same path runs on behind the mission report until both jets are long gone.
 let jets;
 function flyJets(dt,titles){
  if(!jets)return;
  const last=jets.t,t=jets.t+=dt,{flight}=jets,away=Math.max(0,t-3.4),climb=Math.max(0,t-2),y=19+2.6*climb*climb;
  flight.visible=t<9;
  flight.position.set(-1+5*away*away*.5,y,96-44*t-3*away*away);
  // The nose follows the climb, which starts over the base so that both are well above the hills.
  flight.rotation.set(Math.atan2(5.2*climb,44+6*away),-.16*away,.1*Math.sin(1.7*t)*(1-smooth(away))-.34*smooth(away/1.2),'YXZ');
  if(titles&&t>7)return;
  if(!last){jets.from={p:focus.clone(),angle,zoom,rise:cameraRise}}
  const k=smooth(t/1.1),turn=smooth((t-.5)/3.2);
  focus.lerpVectors(jets.from.p,V(-3,34-128*smooth(t/5.2),4+22*smooth((t-1.5)/3.2)),k);
  angle=goalAngle=T.MathUtils.lerp(jets.from.angle,2.5-1.95*turn,k);zoom=T.MathUtils.lerp(jets.from.zoom,30+13*turn,k);cameraRise=T.MathUtils.lerp(jets.from.rise,30,k);camera()
 }
 function controlRoom(name,target,status,turned){
  const {x,z}=target;
  const obstacle=(a,b,w,d,h)=>{const o=turned?{x:x+b,z:z-a,w:d,d:w,h}:{x:x+a,z:z+b,w,d,h};blocks.push(o);return o};
  const room=site(x,z),roof=site(x,z),dark=0x26323b,trim=0x52656b;
  if(turned)room.rotation.y=roof.rotation.y=Math.PI/2;
  target.work=target.dock=localPoint(room,V(0,-.32));target.yaw=Math.PI-.48+room.rotation.y;
  roof.name=name+' roof';
  const part=(a,b,y,w,d,h,c,g)=>prop(a,b,y,w,d,h,c,g,room);
  function wall(a,b,w,d){
   obstacle(a,b,w,d,3);
   part(a,b,1.52,w,d,3,0xcabfa4);
   part(a,b,.32,w+.04,d+.04,.6,trim)
  }
  part(0,0,.01,11,8,.048,0x958f80);
  wall(0,-3.9,11,.2);
  for(const s of [-1,1]){
   wall(3.22*s,3.9,4.56,.2);
   // One side has a door as well. Both doorways fit a soldier, not a tank.
   if(s<0)wall(5.4*s,0,.2,7.8);
   else{
    wall(5.4*s,-1.4,.2,5);wall(5.4*s,3.35,.2,1.3);part(5.4*s,1.9,2.72,.2,1.62,.6,0xcabfa4);
    for(const b of [1.13,2.67])part(5.4*s,b,1.2,.3,.1,2.4,trim);part(5.4*s,1.9,2.45,.3,1.64,.12,trim)
   }
   part(3.68*s,4.02,1.82,2.8,.08,1.1,dark);
   for(let i=-1;i<=1;i++)part(3.68*s+i*.9,4.07,1.82,.82,.04,.94,0x587687);
   part(.98*s,3.94,1.2,.12,.34,2.4,trim);
   part(1.3*s,4.04,2.5,.2,.2,.25,ivory).material=status;
   part(4.64*s,-2.46,1.21,1,1.7,2.42,trim);
   for(let k=0;k<9;k++)part(4.64*s,-1.59,.32+k*.23,.85,.07,.15,dark)
  }
  part(0,3.9,2.72,1.9,.2,.6,0xcabfa4);part(0,3.94,2.45,2.06,.34,.12,trim);
  part(0,4.4,.05,2.4,.8,.08,0x9b9384);
  signBoard(roof,name+'  /  RADAR',0,4.28,3.12,2.69);
  prop(0,0,3.15,11.53,8.49,.27,trim,box,roof);
  for(let i=-10;i<=10;i++)prop(i*.53,0,3.31,.06,8.48,.07,0x758381,box,roof);
  batchParts(roof);
  for(const m of roof.children){m.material=m.material.clone();m.material.transparent=true}
  obstacle(0,-2.51,10.2,2.98,2.2);
  const face=document.createElement('canvas');face.width=face.height=256;
  const ctx=face.getContext('2d');ctx.fillStyle='#091829';ctx.fillRect(0,0,256,256);
  ctx.translate(128,128);ctx.strokeStyle='#478da8';ctx.lineWidth=2;
  for(let i=1;i<=6;i++){ctx.beginPath();ctx.arc(0,0,i*20,0,Math.PI*2);ctx.stroke()}
  for(let i=0;i<12;i++){ctx.rotate(Math.PI/6);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,118);ctx.stroke()}
  ctx.fillStyle='#4cc4e477';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,118,-1,-.48);ctx.fill();
  ctx.fillStyle='#ffdc81';for(const [a,b] of [[38,16],[-20,-71],[75,-46],[-88,56]])ctx.fillRect(a,b,8,5);
  const display=new T.MeshBasicMaterial({map:new T.CanvasTexture(face)});
  part(0,-2.28,1.15,8,1.4,2.3,dark);
  part(0,-1.42,.93,8,.88,.12,trim);
  part(0,-1.52,2.31,8,.55,.27,trim).rotation.x=.23;
  for(let i=-2;i<=2;i++){
   const a=i*1.57;
   part(a,-1.51,1.52,1.05,.34,1,trim).rotation.x=-.18;
   const screen=part(a,-1.325,1.52,.89,.025,.84,dark);
   screen.rotation.x=-.18;screen.material=display;
   part(a,-1.16,1.01,.86,.32,.045,ivory);
   for(let j=0;j<3;j++)part(a,-1.27+j*.1,1.04,.78,.032,.014,trim);
   for(let k=0;k<6;k++)part(a+.64,-1.545,1.16+k*.13,.21,.085,.072,k===0?red:ivory)
   part(a,-1.54,2.11,.89,.1,.08,ivory).material=status;
   if(!i)continue;
   obstacle(a,-.47,.64,.8,1);
   part(a,-.47,.27,.11,.11,.54,iron,pole);
   part(a,-.47,.53,.57,.55,.13,trim);
   part(a,-.19,.85,.54,.11,.58,trim).rotation.x=.16;
   for(const yaw of [0,Math.PI/2])part(a,-.47,.09,.68,.08,.09,iron).rotation.y=yaw
  }
  batchParts(room);
  target.grip=part(.14,-1,1.07,.16,.12,.09,red);
  const doors=[swingDoor(room,-.92,3.98,1.84,0,-2.6,obstacle(0,3.9,1.84,.14,2.4)),swingDoor(room,5.45,1.18,1.44,-Math.PI/2,2.6,obstacle(5.4,1.9,.14,1.48,2.4))];
  return {roof,doors}
 }
 function station(side,name){
  const {x,z,room,turned}=plan[name],base=site(x,z,5,5,4),steel=0x849194,cream=0xe5e2ce;
  const add=(z,y,r,h,c)=>prop(0,z,y,r,r,h,c,pole,base);
  add(0,.21,5.7,.42,steel);add(0,1.15,5,1.5,cream);add(0,2,5.25,.25,steel);
  add(0,2.6,3.7,1,ivory);add(0,3.15,4.25,.24,iron);add(0,3.4,4.5,.32,cream);
  for(let j=0;j<16;j++){
   const a=Math.PI*j/8;
   prop(Math.sin(a)*2.46,Math.cos(a)*2.46,1.32,.71,.14,.58,0x345160,box,base).rotation.y=a
  }
  batchParts(base);
  const rotor=new T.Group(),pan=new T.Group();
  base.add(rotor);rotor.position.y=3.55;rotor.add(pan);pan.position.y=3.13;
  function brace(parent,a,b,w,c){
   const mid=a.clone().lerp(b,.5);
   prop(mid.x,mid.z,mid.y,w,w,a.distanceTo(b),c,box,parent).quaternion.setFromUnitVectors(V(0,0,1),b.sub(a).normalize())
  }
  for(const s of [-1,1]){
   for(const k of [-1,1])brace(rotor,V(s*1.28,k*1.36),V(s*1.28,0,2.26),.32,cream);
   prop(s*1.28,0,2.21,.79,.79,.6,steel,pole,rotor).rotation.z=Math.PI/2
  }
  prop(0,0,2.21,.53,.53,3.42,iron,pole,rotor).rotation.z=Math.PI/2;
  batchParts(rotor);
  pan.rotation.x=.74;
  const dish=new T.Mesh(new T.LatheGeometry(Array.from({length:10},(_,i)=>new T.Vector2(i*.5,i*i*.019)),36),
   new T.MeshStandardMaterial({color:cream,side:T.DoubleSide,flatShading:true}));
  pan.add(dish);dish.castShadow=true;
  for(const [r,h] of [[4.5,1.54],[4.5,1.21],[3,.31],[1.5,-.34]]){
   const rim=new T.Mesh(new T.TorusGeometry(r,.052,5,36),colors[steel]);
   rim.position.y=h;rim.rotation.x=Math.PI/2;pan.add(rim)
  }
  for(let j=0;j<18;j++){
   const point=(r,h,i=j)=>V(r*Math.cos(i*Math.PI/9),r*Math.sin(i*Math.PI/9),h);
   for(const [r,h,t] of [[1.5,-.34,.17],[3,.31,.68],[4.5,1.21,1.54]]){
    brace(pan,point(r,h),point(r,t-.065),.06,steel);
    brace(pan,point(r,h),point(r,t-.065,j+1),.045,steel);
    if(r>1.5)brace(pan,point(r,h),point(r-1.5,r===3?-.34:.31),.075,steel)
   }
   if(j%6===0)brace(pan,point(3.73,1.04),point(.22,3.43),.082,steel)
  }
  prop(0,0,-.26,2.94,2.94,.55,steel,pole,pan);
  prop(0,0,.53,.38,.38,1.12,ivory,pole,pan);
  prop(0,0,3.14,.8,.8,.23,iron,pole,pan);
  prop(0,0,3.46,.58,.58,.55,cream,pole,pan);
  batchParts(pan);
  const lamp=prop(0,0,3.82,.29,.29,.32,ivory,ball,pan);
  lamp.material=new T.MeshBasicMaterial({color:0xff4f20});
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   prop(2.11*Math.cos(a),2.11*Math.sin(a),3.62,.2,.2,.23,ivory,ball,base).material=lamp.material
  }
  const target=holdSite(room[0],room[1],1.68,name+' • Engineer',false,'reclaim '+name),fuel=fieldProp('fuel',x+4*side,z+3);
  target.who=u=>u.role==='engineer';target.need='an engineer';
  target.prompt='Send an engineer inside to reclaim this radar.';
  const {roof,doors}=controlRoom(name,target,lamp.material,turned);
  const room3=new T.Object3D();room3.position.set(room[0],0,room[1]);room3.rotation.y=turned?Math.PI/2:0;room3.updateMatrixWorld();
  const ways=[[0,3.5],[5,1.9]].map(([a,b])=>localPoint(room3,V(a,b,1.2)));
  dishes.push({x,side,name,target,fuel,rotor,lamp,roof,doors,view:roofView(room[0],room[1],turned?8:11,turned?11:8,ways,0,7)})
 }
 // The SSF strongpoint northwest of Air Control: earth-filled baskets with sandbagged gaps, and a jammer in the middle.
 function strongpoint(){
  const {x,z}=fort,s=sculpt(63),g=site(0,0),cloth=[0xb39a6b,0xa88f61,0xbca476],wire=0x6f6a58;
  onGround(()=>{dc.fillStyle='#7d6a4a66';dc.fillRect(x-11.5,z-8.4,23,16.8);for(let i=0;i<900;i++){dc.fillStyle=i%2?'#e2cb9d33':'#4a392833';dc.fillRect(x+(rand()-.5)*22.6,z+(rand()-.5)*16.4,.3,.12)}});
  // One block for each run of baskets, from a to b along one side.
  const baskets=(a,b,c,across)=>{
   const l=b-a,n=Math.max(1,Math.round(l/1.25)),k=l/n;blocks.push(across?{x:(a+b)/2,z:c,w:l,d:1.2,h:1.75}:{x:c,z:(a+b)/2,w:1.2,d:l,h:1.75});
   for(let i=0;i<n;i++){
    const o=a+(i+.5)*k,p=across?o:c,q=across?c:o,w=across?k:1.2,d=across?1.2:k;
    s.box(p,.84,q,w-.05,1.68,d-.05,cloth[Math.abs(i+Math.round(c))%3]);s.geo(sceneryBall,p,1.66,q,w*.48,.15,d*.48,0x8d7248);
    for(const y of [.06,.58,1.12,1.66])for(const f of [-1,1])across?s.box(p,y,q+f*.59,w,.03,.03,wire):s.box(p+f*.59,y,q,.03,.03,d,wire);
    for(let j=0;j<4;j++)for(const f of [-1,1]){const v=(j/3-.5)*(k-.04);across?s.box(p+v,.86,q+f*.59,.028,1.64,.03,wire):s.box(p+f*.59,.86,q+v,.03,1.64,.028,wire)}
   }
  };
  const W=x-11.4,E=x+11.4,N=z-8.2,S=z+8.2;
  baskets(W,E,N,true);baskets(N+.6,S-.6,W,false);
  // Two gun gaps to the south. The gate to the east is wide enough for a truck, or for a Norther.
  baskets(W,W+6.4,S,true);baskets(W+9.6,W+13.8,S,true);baskets(W+17,E,S,true);
  baskets(N+.6,z-3.4,E,false);baskets(z+3.4,S-.6,E,false);
  chainlink([[E+4.6,N],[E+4.6,z-2.2]]);chainlink([[E+4.6,z+2.2],[E+4.6,S+.4]]);
  // The jammer: a trailer with a cabinet, and a mast whose head turns while it works.
  const a=x-1.6,b=z,olive=0x56624a,dark=0x2b3032,low=shadeHex(olive,.8);blocks.push({x:a,z:b,w:2.2,d:3.6,h:2.6});
  s.box(a,.55,b,1.9,.18,3.6,dark);for(const q of [-1,1])for(const o of [-.75,.75]){s.rod(a+q*.98,.42,b+o,.8,.26,0x1d2021,0,0,Math.PI/2);s.rod(a+q*1.06,.42,b+o,.34,.14,0x6a7468,0,0,Math.PI/2)}
  s.box(a,1.55,b-.2,1.9,1.8,2.7,olive);s.box(a,2.5,b-.2,2.02,.12,2.84,low);s.box(a,.95,b+1.45,1.5,.7,.6,0x6a7468);s.rod(a+.5,1.6,b+1.5,.1,.7,dark);
  for(let i=0;i<7;i++)s.box(a-.96,1+i*.17,b-.6,.03,.08,1.2,dark);for(let i=0;i<5;i++)s.box(a,.8+i*.1,b+1.76,1.2,.05,.03,dark);
  s.box(a+.97,1.55,b-.1,.06,1.2,1.7,dark);s.box(a+1.01,1.75,b-.45,.03,.5,.62,0x4cc4e4);for(let i=0;i<6;i++)s.box(a+1.01,1.9-(i%3)*.16,b+.15+(i>2)*.22,.03,.09,.14,[0xe0b13a,ivory,0xb3392a][i%3]);
  for(const [p,q] of [[-1.5,-1.9],[1.5,-1.9],[-1.5,1.9],[1.5,1.9]]){s.bar([a+p*.6,.6,b+q*.8],[a+p,.1,b+q],.1,low);s.box(a+p,.05,b+q,.4,.1,.4,dark)}
  for(const [p,q] of [[-.3,-.3],[.3,-.3],[0,.32]])s.bar([a+p,2.5,b-.6+q],[a+p*.5,7.6,b-.6+q*.5],.07,0xc9c2b0);
  for(let i=0;i<8;i++){const y=2.6+i*.62,k=1-.06*i,c=[[-.3,-.3],[.3,-.3],[0,.32]];for(let j=0;j<3;j++){const [p,q]=c[j],[m,o]=c[(j+1)%3];s.bar([a+p*k,y,b-.6+q*k],[a+m*k,y+.5,b-.6+o*k],.035,i%2?0xc75a38:0xf0e6c8)}}
  for(const [p,q] of [[-6,-4.6],[6.4,-4.8],[-4.6,5.4]])s.bar([a,7,b-.6],[a+p,.05,b+q],.025,dark);
  const head=new T.Group(),h=sculpt(64);head.name='Jammer head';head.position.set(a,7.6,b-.6);g.add(head);h.rod(0,.1,0,.34,.24,dark);h.rod(0,.7,0,.09,1.1,0xc9c2b0);
  for(let i=0;i<4;i++){const t=i*Math.PI/2,c=Math.cos(t),n=Math.sin(t);h.bar([0,.5,0],[n*.9,.5,c*.9],.06,dark);h.box(n*.95,.5,c*.95,.62,1.1,.09,i%2?0xd9cdb0:0xc75a38,0,t);for(let j=0;j<3;j++)h.box(n*1.01,.16+j*.34,c*1.01,.5,.05,.05,dark,0,t)}
  h.mesh(head);
  // Cable drums, ammunition and a fuel point nobody should stand beside.
  for(const [p,q] of [[x+5,z-5.6],[x+6.2,z-5.9]]){const r=sculpt(66),d=site(p,q);for(const y of [.06,.74])r.rod(0,y,0,1,.1,0x86683f);r.rod(0,.4,0,.6,.6,0x24282a);r.mesh(d);blocks.push(destructible({x:p,z:q,w:.9,d:.9,h:.8},'crate',[d]))}
  s.mesh(g);
  for(const [t,p,q,v] of [['crate',x-8.6,z-6],['crate',x-7.2,z-6.2],['crate',x+9,z+6.4],['fuel',x-8.8,z+5.6],['fuel',x-8,z+6],['sand',x+6.6,z+3.6,1],['sand',x+6.4,z-3.2,1],['sand',x-5.8,z+2.4]])fieldProp(t,p,q,v);
  jam=Object.assign(holdSite(a+2.3,b,2.1,'Shut down the jammer',false,'shut down the jammer'),{dock:V(a+1.62,b),yaw:-Math.PI/2,head});jam.circle.visible=false;jam.prompt='Send a soldier to shut down the jammer.';
  jam.grip=prop(a+1.1,b+.1,1.22,.1,.1,.16,red);jam.lamp=prop(a,b-.6,8.95,.24,.24,.26,ivory,ball);jam.lamp.material=new T.MeshBasicMaterial({color:0xff4f20})
 }
 // Gunners hold the gaps and the gate. Riflemen stand behind the baskets. One rocket takes a quarter of
 // the Norther, so only Hard has a launcher, and it waits at the back.
 function garrison(){
  const {x,z}=fort;
  dugIn(x+8.4,z+1.6,Math.PI/2);dugIn(x-3.4,z+7.1,0);if(difficulty){dugIn(x+8.4,z-1.6,Math.PI/2);dugIn(x+4,z+7.1,0)}
  sentries([[x+9.6,z+4.2],[x+9.4,z-5],[x+1,z+4.4],[x-7,z+3.4],[x+3,z-4],[x-5.6,z-4.4],...[[x+3.2,z+1.4],[x-6,z-1.5,'bazooka']].slice(0,difficulty)])
 }
 // Air Control's field set: a transmitter on a trestle with a whip aerial.
 function transmitter(){
  const g=site(-7,-38.3,1.5,.6,1.1),s=sculpt(19),olive=0x4d5a3c,dark=0x23292a;
  for(const q of [-1,1])for(const z of [-.2,.2])s.bar([q*.62,0,z*1.3],[q*.54,.78,z],.07,0x6b5237);
  s.box(0,.81,0,1.5,.06,.58,0x86694a);
  s.box(-.2,1.03,-.04,.72,.38,.4,olive);s.box(-.2,1.03,.17,.66,.32,.03,0x353f2b);
  for(let i=0;i<3;i++)s.rod(-.42+i*.17,.95,.2,.09,.04,dark,Math.PI/2);
  s.box(-.27,1.12,.19,.34,.11,.02,0xffd98a);for(let i=0;i<5;i++)s.box(-.4+i*.065,1.12,.203,.008,.08,.01,dark);
  s.box(.4,.96,0,.3,.24,.36,0x3a4630);for(let i=0;i<4;i++)s.box(.4,.89+i*.05,.19,.22,.016,.02,dark);
  s.bar([-.5,1.2,-.16],[-.62,3.1,-.3],.02,0xc9c2b0);s.bar([.1,.86,.1],[.24,.9,.12],.02,dark);
  s.bar([.5,.85,-.24],[.9,.04,-.7],.03,dark);s.bar([.9,.04,-.7],[1.1,.04,-1.95],.03,dark);
  s.mesh(g);
  uplink.lamp=prop(.07,.205,1.15,.045,.03,.045,0xff5a2a,ball,g);uplink.lamp.material=new T.MeshBasicMaterial({color:0xff5a2a});
  uplink.grip=prop(-.08,.24,.95,.07,.05,.07,dark,pole,g);uplink.grip.rotation.x=Math.PI/2
 }
 // The engineer tunes the set, calls it in on their handset and listens for the reply.
 function transmit(u,remember){
  if(kids)return panelPose(u,remember);
  if(!u.handset){u.handset=fieldHandset(u);u.handset.call(0,b=>b)}
  u.model.position.y=0;u.returnCall=false;u.callTime=clamp(uplink.elapsed*12.3,.001,12.3);
  u.handset.call(u.callTime,remember)
 }
 function restore(d){
  d.lamp.material.color.setHex(0x5aff9a);
  if(dishes.every(e=>e.target.done)){
   jam.circle.visible=!jam.done;bay.locked=false;
   raidFrom(-8,-58,[[-4,-38,'gunner'],[-9,-35],[1,-36]]);
   speak(ridge.hero,'Both radars are ours, but a jammer northwest of Air Control is drowning us out. There is a top secret prototype in Hangar 1, the Norther. It is still in testing, but the SSF attacked first. Put somebody in it and flatten that strongpoint!',9)
  }else{
   raidFrom(-16,-42,[[d.target.x+(d.side<0?7:-7),8],[d.target.x*.5,5,'gunner'],[d.target.x+(d.side<0?8:-8),-4]]);
   speak(ridge.hero,d.name+' back online! Patrol incoming from the north.',4)
  }
 }
 return {
  title:'Dead Air',brief:'The SSF hacked our coastal radar. Send an engineer inside LARK and KITE to lock them out. Keep the red drums intact to avoid alerting armor. That opens Hangar 1, where the Norther, a top secret mech still in testing, is waiting. Walk it into the strongpoint to the northwest and shut down the jammer, then have an engineer radio the all-clear from Air Control.',
  ground:0xbb966b,region:'desert',routes,tree:['mesquite'],stone:0xa9693f,paved:(x,z)=>x>18&&x<33&&z>-50&&z<-32||x>29&&x<43&&z<-46||x<-43.4&&x>-61&&z>-32.6&&z<7.2,work:workAtStation,workPose:(u,r)=>(u.stationJob.pose||panelPose)(u,r),
  repairAt(p){return dishes.find(d=>!d.target.done&&D(p,d.target)<=d.target.r)?.target},
  build(){
   const chalk='#f7e9ce',s=sculpt(81),yard=site(0,0);
   slab([[16,-52],[31.2,-52],[31.2,-30],[16,-30]]);slab([[-61,-32.6],[-43.4,-32.6],[-43.4,7.2],[-61,7.2]],'#a8977a',4);
   slab([[-10,-39.6],[3,-39.6],[3,-34],[-10,-34]],'#9c9482',2.6);
   // Gravel fills each receiver compound and stops at its fence.
   for(const [x,z,w,d] of [[-31,-7.5,24,35],[19.6,-13.7,20.4,28.6]])onGround(()=>{dc.fillStyle='#8d7a5c55';dc.fillRect(x-w/2,z-d/2,w,d);for(let i=0;i<900;i++){dc.fillStyle=i%2?'#e2cb9d33':'#4a392833';dc.fillRect(x+(rand()-.5)*(w-.4),z+(rand()-.5)*(d-.2),.3,.12)}});
   onGround(()=>{
    dc.fillStyle=chalk;
    for(const [z,k] of [[-52,1],[52,-1]]){for(const q of [-1,1])for(let j=1;j<=5;j++)dc.fillRect(49+q*j*1.12-.33,z-2.3,.66,4.6)}
    for(const z of [-38,-30,30,38])for(const q of [-1,1])dc.fillRect(49+q*4-.6,z-2.4,1.2,4.8);
    for(const [z,l,a] of [[45.6,'36',0],[-45.6,'18',Math.PI]]){dc.save();dc.translate(49,z);dc.rotate(a);dc.font='bold 3.6px Arial';dc.textAlign='center';dc.textBaseline='middle';dc.fillText(l,0,0);dc.restore()}
    for(let i=0;i<240;i++){dc.fillStyle='#1b191814';dc.fillRect(49+(i%2?1:-1)*(1.7+.6*Math.sin(i*7))-.2,(i%4<2?1:-1)*(20+20*Math.abs(Math.sin(i*3.7))),.34,3+3*Math.sin(i))}
    // The access road runs into the taxiway without a shoulder across its mouth.
    dc.fillStyle='#5b5a57';dc.fillRect(31.1,12.1,.8,5);
    // Hold-short bars and parking tees on the flight line.
    dc.fillStyle='#e8b53f';for(const z of [-44.6,41])for(const o of [0,.34])dc.fillRect(40.6+o,z-3,.14,6);
    dc.fillStyle='#e6dcc0';
    // Crosswalks at the main junction lie square to the road they cross.
    for(const [road,at] of [[1,-5.2],[2,5.2],[0,17],[0,6.6]]){
     const l=routes[road].list,far=p=>road?Math.abs(p.x-at):Math.abs(p.z-at),i=l.reduce((b,p,i)=>far(p)<far(l[b])?i:b,1),a=l[Math.max(0,i-1)],b=l[Math.min(l.length-1,i+1)],w=routes[road].width-.7;
     dc.save();dc.translate(l[i].x,l[i].z);dc.rotate(Math.atan2(b.z-a.z,b.x-a.x));for(let j=0;j<7;j++)dc.fillRect(-.7,(j/6-.5)*w-.17,1.4,.34);dc.restore()
    }
    for(let i=0;i<4;i++)dc.fillRect(-60.2+i*3,1.4,.1,5)
   });
   for(const q of [-1,1])for(let z=-94;z<=94;z+=4)prop(49+q*7.5,z,Math.abs(z)>62?.24:.1,.23,.23,.2,0xffc84f,pole);
   for(const side of [-1,1])station(side,side<0?'LARK':'KITE');
   caches.push(medicalSupplies(-40.6,-19.6),medicalSupplies(27,-26));
   // Two receiver compounds, the motor pool and the flight line are each fenced.
   chainlink([[-29,10],[-19,10],[-19,2]]);chainlink([[-19,-5],[-19,-25],[-43,-25]]);chainlink([[-43,7.6],[-43,10],[-36.4,10]]);
   chainlink([[9.4,-10],[9.4,-28],[29.8,-28],[29.8,-12]]);chainlink([[29.8,-5],[29.8,.6],[26.8,.6]]);chainlink([[18.8,.6],[9.4,.6],[9.4,-3]]);
   // Quarters share LARK's west fence. Gates open on the road, on the north track and into LARK.
   chainlink([[-43.6,-33],[-43,-33],[-43,-14.6]]);chainlink([[-43,-9.6],[-43,7.6],[-44.4,7.6]]);chainlink([[-49.8,7.6],[-61.4,7.6],[-61.4,-33],[-49.4,-33]]);
   for(const [x,z] of [[-44.4,7.6],[-49.8,7.6],[-44,-33],[-49.4,-33]])s.box(x,1.1,z,.34,2.2,.34,0xd6a63d);
   chainlink([[39.6,-34],[39.6,-10]]);chainlink([[39.6,-2],[39.6,8]]);chainlink([[39.6,22],[39.6,36]]);
   // Quarters and mess to the west, hangars facing the taxiway.
   bunks=openBarracks(-53.6,-26.6);
   cabin(-55.4,-14.6,9.4,6,0xbfae88,'BARRACKS B',0x626c5a,1,'metal');
   cabin(-55,-3.4,10.4,6.4,0xbda482,'MESS HALL',0x854b35);
   {const g=site(-52.2,-8.8,2.2,1.6,.8),k=sculpt(27);k.box(0,.78,0,2.1,.08,.8,0x8a633f);for(const q of [-1,1]){k.box(0,.46,q*.72,2.1,.07,.3,0x7a5636);for(const a of [-.8,.8]){k.bar([a,0,q*.7],[a,.76,q*.2],.08,0x5e4630);k.box(a,.42,q*.4,.08,.07,.8,0x5e4630)}}k.rod(.4,.88,.1,.1,.14,0xc9d2cc);k.box(-.4,.83,-.1,.3,.02,.22,0xf2e8cf);k.mesh(g)}
   hangar(22,-46,11,9,1,'MAINTENANCE',0xbfb9a3,({L,t,line,solid})=>{
    // A jet engine on its cradle, and the hoist that lifted it out.
    const s=L.s.in,ring=(z,r,y=1.15)=>Array.from({length:16},(_,j)=>{const a=j*Math.PI/8;return new T.Vector3(z,y+r*Math.cos(a),-.4+r*Math.sin(a))});
    s.loft([[-1.9,.4],[-1.5,.5],[-.9,.5],[-.86,.56],[-.3,.56],[-.26,.44],[.5,.4],[.9,.46],[1.5,.36],[1.75,.3]].map(([z,r])=>ring(z,r)),i=>[0x5b6260,0x9aa3a3,0x9aa3a3,0xb7bdb8,0xb7bdb8,0x8a6a4a,0x7d8584,0x8e9492,0x4b5152,0x33393b][i]);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;s.bar([-.8,1.15+.6*Math.cos(a),-.4+.6*Math.sin(a)],[.8,1.15+.5*Math.cos(a),-.4+.5*Math.sin(a)],.035,i%2?0xc8a35a:0x4b5152)}
    for(const x of [-1.1,.9]){for(const q of [-1,1])s.bar([x,.12,-.4+q*.62],[x,.95,-.4+q*.36],.09,0xd6a63d);s.bar([x,.14,-1.05],[x,.14,.25],.1,0xd6a63d)}for(const q of [-.62,.62])s.bar([-1.5,.14,-.4+q],[1.4,.14,-.4+q],.08,0xd6a63d);
    L.solid(-.1,-.4,3.8,1.4,1.8);
    line(2,[['bench',2.4],['chest'],['rack'],['lockers',3]]);line(1,[['shelf',1.8,1.8],['tires',5],['barrels',2]]);line(3,[['shelf',2,1.8],['crates',5]])});
   // Raised and lengthened for the Norther, which stands on the marked square facing the doors.
   bay=hangar(22,-35.4,9.6,11,1,'HANGAR 1',undefined,({L,line,keep,t})=>{
    for(const [side,text,x,z,y,w] of [['R','RESTRICTED',5.62,3.85,2.2,1.5],['L','TOP SECRET  •  PROTOTYPE',-5.2,0,3.3,3.6]])signBoard(L.groups[side],text,x,z,y,w,'#8c2f27').rotation.y=Math.PI/2;
    for(const q of [-1,1]){t.box(q*2.2,.045,-.5,.12,.02,4.4,0xd6a63d);t.box(0,.045,-.5+q*2.2,4.4,.02,.12,0xd6a63d)}keep(-2.3,2.3,-2.8,4);
    line(2,[['bench',1.8],['chest',0x5b6a4a],['rack']]);line(1,[['barrels',3,0x5b6a4a],['cabinet']]);line(3,[['crates',4,0x6a6a4a],['cabinet']])},5.2).doors[0];
   bay.locked='Top secret. Hangar 1 stays locked until both radars are ours.';strongpoint();
   // Air Control clears the road. A second tower watches the runway.
   cabin(-8.6,-42.4,6.9,4,0xc9bd9e,'AIR CONTROL',0x384b51);
   const main=controlTower(.4,-43.6,'AIR CONTROL'),east=controlTower(24.6,-57.2,'NORTH TOWER');for(const c of [main,east])c.beacon.material=new T.MeshBasicMaterial({color:0xffb44a});
   slab([[30,-62],[41.4,-62],[41.4,-48],[30,-48]],'#a39c8a',2.8);
   // Two things on this map are worked by hand. The one under the pointer answers for both.
   const hangar4=quietHangar(35.6,-53.3),gates=[hangar4,bunks.game];let gate=hangar4;
   Object.assign(this,hangar4,{gateAt:(px,py)=>{const g=gates.find(g=>g.gateAt(px,py));if(g)gate=g;return !!g},gateSpot:()=>gate.gateSpot(),gateLabel:()=>gate.gateLabel(),toggleGate:()=>gate.toggleGate()});
   Object.defineProperty(this,'penEntry',{get:()=>gate.penEntry});
   cabin(26,24.6,7.4,4.6,0xa6a184,'FIRE CREW',0x7c3528,1,'metal');
   windsock(39.8,46);windsock(58.6,-20);
   storageTank(s,23,38,2.3,3.6,0xd9cdb0,{band:0x3b5a66,stair:1});storageTank(s,28.6,38.6,2,3.2,0xd9cdb0,{band:0x3b5a66,stair:2});climbTanks.push([{x:23,z:38,r:2.3,h:3.6},1],[{x:28.6,z:38.6,r:2,h:3.2},2]);pipeRun(s,[[23,.4,35.6],[28.6,.4,35.6],[33,.4,35.6]],.13,0xd6a63d);
   blocks.push({x:23,z:38,w:4.2,d:4.2,h:3.6},{x:28.6,z:38.6,w:3.7,d:3.7,h:3.2});
   // Gatehouse with a raised boom, radar masts and trailer generators.
   s.box(5.4,.06,44,2.6,.12,2.6,0x9d9585);s.box(5.4,1.25,44,2,2.3,2,0xb9ad8d);s.box(5.4,2.5,44,2.6,.16,2.6,0x384b51);for(const q of [-1,1]){s.box(5.4+q*1.01,1.55,44,.04,.8,1.4,0x2f4650);s.box(5.4,1.55,44+q*1.01,1.4,.8,.04,0x2f4650)}
   s.box(3.8,.55,42.4,.4,1.1,.4,0x4b5559);for(let i=0;i<9;i++)s.bar([3.7-i*.1,1.05+i*.55,42.4],[3.6-i*.1,1.6+i*.55,42.4],.13,i%2?0xd4482f:0xf0e6c8);blocks.push({x:5.4,z:44,w:2,d:2,h:2.5});
   for(const [x,z,h] of [[-41,-22.6,7],[20.6,-26.6,6],[-13.4,-46,8]]){for(const [a,b] of [[-.4,-.35],[.4,-.35],[0,.45]])s.bar([x+a,0,z+b],[x+a*.3,h,z+b*.3],.07,0xc75a38);for(let y=.6;y<h;y+=.7){const k=1-.7*y/h;for(const [a,b,c,d] of [[-.4,-.35,.4,-.35],[.4,-.35,0,.45],[0,.45,-.4,-.35]])s.bar([x+a*k,y,z+b*k],[x+c*k,y+.4,z+d*k],.035,y%1.4<.7?0xf0e6c8:0xc75a38)}s.bar([x,h,z],[x,h+1.4,z],.04,0x3a4347);s.box(x+.3,h-.6,z,.5,.5,.06,0xcfcab6,0,.6)}
   for(const [x,z] of [[-30,-20.6],[25.4,-23]]){s.box(x,.85,z,2.4,1.1,1.2,0x5e6a4a);s.box(x,1.44,z,2.5,.1,1.3,0x4a553c);for(let i=0;i<8;i++)s.box(x-.8+i*.2,.9,z+.61,.1,.7,.03,0x3c4530);for(const a of [-.7,.7])s.rod(x+a,.32,z+.62,.6,.2,0x24282a,Math.PI/2);s.bar([x+.8,1.4,z],[x+.8,2,z],.12,0x3a3a36);blocks.push({x,z,w:2.5,d:1.3,h:1.5});s.bar([x-1.2,.1,z],[x-4,.1,z+2],.09,0x24282a)}
   s.mesh(yard);
   for(const [x,z] of [[-5.4,-28],[5,20],[-5,30],[32,-26],[39.4,14]]){const g=site(x,z,.3,.3,3),l=sculpt(3),steel=0x4b5356,dark=0x2f3638;
    // A bolted, tapered pole with a fuse box and conduit, step pegs, and two hooded lamps with ribbed backs.
    l.turned(0,0,[[0,.27],[.12,.27],[.13,.001]],0x8f8a7c,12);l.box(0,.145,0,.34,.03,.34,dark);for(const a of [-.13,.13])for(const b of [-.13,.13])l.rod(a,.18,b,.035,.06,0xa39d8d);
    l.turned(0,0,[[.15,.095],[.5,.085],[.52,.075],[4.5,.045],[4.52,.001]],steel,10);for(const y of [.9,2.6])l.turned(0,0,[[y,.085],[y+.06,.085]],dark,10);
    l.box(0,1.2,.12,.24,.36,.14,0x6a7468);l.box(0,1.2,.195,.19,.3,.012,0x7b8577);l.box(.06,1.2,.206,.025,.06,.012,dark);l.box(-.03,1.28,.204,.08,.06,.006,0xe0b13a);l.bar([.05,1.38,.1],[.04,4.2,.055],.025,dark);
    for(let i=0;i<7;i++)l.bar([0,1.75+i*.34,0],[i%2?.2:-.2,1.77+i*.34,0],.022,dark);
    l.box(0,4.36,0,1.7,.07,.09,steel);for(const q of [-1,1])l.bar([q*.05,3.95,0],[q*.5,4.34,0],.035,steel);
    for(const q of [-.56,.56]){for(const e of [-.27,.27])l.bar([q+e,4.38,0],[q+e,4.66,.05],.03,dark);l.box(q,4.38,0,.56,.025,.05,dark);l.box(q,4.66,.06,.5,.36,.16,0x39413f,.08);for(let i=0;i<5;i++)l.box(q-.18+i*.09,4.69,-.05,.02,.3,.07,dark,.08);l.box(q,4.66,.146,.43,.29,.02,0xffdf9f,.08);for(const k of [-.07,.07])l.box(q+k,4.66,.158,.012,.29,.012,dark,.08);l.box(q,4.855,.1,.54,.02,.26,0x39413f,.1);l.bar([q,4.52,-.02],[q*.3,4.3,-.05],.018,dark)}
    l.mesh(g)}
   for(const [type,x,z,q] of [
    ['sand',5.4,5,1],['sand',14,5.6],['sand',9,17],['sand',-9,7.4],['sand',-14,18.6],['sand',-13,-8,1],['sand',-10,-21],['sand',5.6,-18,1],['sand',4,-32],['sand',-12.4,-33],['sand',26,-1.6],['sand',-39.6,13.6],['sand',38.4,-15,1],
    ['crate',27,-4.6],['crate',-23,6],['crate',-21.4,5],['crate',30.6,-30.6],['crate',29,-41],['crate',-59.6,-20.4],['crate',-48.6,-15.4],
    ['drum',31.4,-39],['drum',31.4,-40],['drum',-44.3,5.8],['drum',19.6,-29.4],
    ['suv',6.6,26],['wreck',-8,17.6],['pickup',-55.7,3.9,1],['sedan',-51,14.6],['van',18.8,-52.8],['pickup',19.6,18.6],['suv',-58.7,3.9,1],['van',-22,-28.6],
    ['tree',-28,24],['tree',-42,22],['tree',-56,20],['tree',-50,34],['tree',-34,40],['tree',-18,46],['tree',-15,-52],['tree',-52,-40],['tree',12,30],['tree',14,50],['tree',30,52],['tree',10,-36],['tree',12,-55],['tree',-58,50],['tree',58,8],['tree',59.4,-44],['tree',58.4,40],['tree',-6,-56],['tree',18,29],
    ['rock',-16,27],['rock',-23,36],['rock',9,38],['rock',-44,46],['rock',6,-50],['rock',58,24],['rock',-14,-27],['cactus',-19,22],['cactus',-37,31],['cactus',18,46],['cactus',-9,40],['cactus',-50,-57],['cactus',7.4,33],['cactus',57,-6],['cactus',-12,53]
   ])fieldProp(type,x,z,q);
   outcrop(-46,54,9,5,3.2,0xa9693f);outcrop(-58,-37,4,5,3,0xa9693f);outcrop(-28,53,5,4,2.4,0xa9693f);outcrop(20,56.6,7,4,2.6,0xa9693f);outcrop(-58,31,4,5,2.6,0xa9693f);
   uplink=Object.assign(holdSite(-7,-37,2.3,'Transmit • Engineer',false,'radio the all-clear'),{dock:V(-7,-37.42),yaw:Math.PI,seconds:7,pose:transmit,who:u=>u.role==='engineer',need:'an engineer'});uplink.circle.visible=false;uplink.prompt='Send an engineer to transmit the all-clear.';transmitter()
  },
  deploy(){
   fieldSquad(0,46,['commander','rifle','medic','engineer','scout','gunner','rifle','bazooka']);
   fieldUnit('tank',-6,43);
   for(const x of [42,44])patrolUnit(fieldUnit('rifle',x,34,true),[[x,36],[x,-22]],true,true);
   dugIn(3.6,1);garrison();
   conceptTanks=makeConceptTanks();norther=conceptTanks.buildMech({...conceptTanks.mechs.find(k=>k.mech==='norther'&&k.enter),hp:600},21.5,-35.4);
   norther.dummy=true;norther.root.rotation.y=norther.was.yaw=Math.PI/2;
   sentries([[-22,8],[-30,12.4],[17,9],[28.6,3.6],[-20.6,-1.6],[16,-6.6],[-1,-36,'gunner'],[-9,-34],[-3,-29],[-46,-12.6],[29.4,-33],
    [-7,-2,'rifle',[[7,-2],[-7,-2]]],[7,-14,'rifle',[[-14,-16],[7,-14]]],[33.6,-20,'rifle',[[33.6,-34],[33.6,4]]],
    // The quarters hold one man on Easy, two on Medium and three on Hard.
    ...[[-51.4,-25.4],[-57,-10],[-46,2.6]].slice(0,difficulty+1)])
  },
  syncSight(allies,dt){
   this.runHangar(dt,allies);bunks.sync(allies,dt);
   for(const d of dishes){
    for(const door of d.doors)door(dt);
    const reveal=d.view(allies);
    for(const {material:m} of d.roof.children){
     m.opacity+=((reveal?.09:1)-m.opacity)*Math.min(1,dt*16);
     m.depthWrite=!reveal
    }
   }
  },
  life(dt){for(const d of dishes)d.rotor.rotation.y=clock*.39+d.side;flyJets(dt,ended)},
  tick(dt){
   for(const cache of caches)cache();
   conceptTanks.live(dt);taken||=!norther.dummy;
   if(!uplink.done&&!team().some(u=>u.role==='engineer')&&norther.driver?.role!=='engineer')return fieldLoss(dishes.every(d=>d.target.done)?'Engineer lost. Nobody can send the all-clear.':'Engineer lost. Radar control cannot be restored.');
   for(const d of dishes){
    d.rotor.rotation.y=clock*.39+d.side;
    if(d.target.done)continue;
    d.lamp.material.color.setHex(clock%1<.25?0xff9462:0xe34012);
    if(!alarm&&d.fuel.destroyed){
     alarm=true;raidFrom(6,-46,[[d.side<0?-18:8,6,'tank']]);say('Blast detected! SSF armor incoming.')
    }
    d.target.grip.position.z=-1+.05*Math.sin(80*d.target.elapsed);
    if(operatePanel(d.target,dt,true))restore(d)
   }
   if(!jam.done){
    jam.head.rotation.y=clock*2.2;jam.lamp.material.color.setHex(clock%.8<.3?0xff9462:0xe34012);
    jam.grip.position.y=1.22-.16*smooth(jam.elapsed);
    if(jam.circle.visible&&operatePanel(jam,dt)){jam.lamp.material.color.setHex(0x2b3032);uplink.circle.visible=true;speak(ridge.hero,'The channel is clear. Get our Engineer to the radio at Air Control!',5)}
   }
   if(!uplink.circle.visible)return;
   const before=uplink.elapsed,sent=operatePanel(uplink,dt,true),passed=t=>before<t&&uplink.elapsed>=t;
   uplink.lamp.material.color.setHex(uplink.elapsed>.33?clock%.4<.2?0x8dffa0:0x2f8a4a:0xff5a2a);
   if(passed(.3))report('click',uplink.dock);
   if(passed(.36)){report('signal',uplink.dock,'',.8);speak(uplink.worker,'All stations, this is Air Control. The sky belongs to Texas.',4)}
   if(sent)flyover()
  },
  markers(){return uplink.circle.visible?[uplink.marker()]:jam.circle.visible?[...taken||norther.hp<=0?[]:[[norther.p.x,norther.p.z,'Norther • Any soldier']],jam.marker()]:dishes.filter(d=>!d.target.done).map(d=>d.target.marker())},
  objectives(){
   const restored=dishes.every(d=>d.target.done);
   return {main:[...dishes.map(d=>['Engineer • Reclaim '+d.name+' · 4 s',d.target.done]),restored&&['Any soldier • Take the Norther from Hangar 1',taken||jam.done],restored&&['Any soldier • Shut down the jammer in the strongpoint',jam.done],jam.done&&['Engineer • Radio the all-clear at Air Control',uplink.done]],
    optional:[['Reclaim both radars without detonating nearby fuel drums',restored&&!alarm,alarm]]}
  },
  goal(){return uplink.done?'Air corridor open.':uplink.circle.visible?'Engineer • Radio the all-clear at Air Control.':jam.circle.visible?(taken||norther.hp<=0?'':'Any soldier • Open Hangar 1 and take the Norther. ')+'Clear the strongpoint and shut down the jammer.':'Engineer • Use each radar terminal (4 s). '+(alarm?'Alarm raised.':'Fuel blasts alert armor.')}
 }
}

