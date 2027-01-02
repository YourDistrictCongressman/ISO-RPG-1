'use strict';
// Dead Freight. The runners can work opposite sides of the yard at once.
function railMission(){
 const brass=0xd8992d,steel=0x323b3e,rust=0x97472e,cream=0xf2dcac,glass=0x234651;
 const jobs=[
  {x:15.8,z:-22.1,name:'SWITCH',time:0,seconds:2.9},
  {x:-26.6,z:1.6,name:'MANIFEST',time:0,seconds:2.6},
  {x:5,z:-21.7,name:'BOARD 404',time:0,seconds:.2}
 ];
 // The highway bends into the yard. A dirt service road crosses it.
 const routes=[
  routeLine([[-30,118],[-26,84],[-18,60],[-12,46],[-9,36],[-2,20],[0,7],[0,-12.5]],7,'asphalt'),
  routeLine([[-118,20],[-80,10],[-56,14],[-42,11],[-24,9],[-8,6.5],[10,7],[25,11],[42,7.5],[56,0],[82,5],[118,-4]],4.8,'dirt'),
  routeLine([[26,11],[31,4.4],[31.4,-2],[30,-8.6]],3.6,'dirt'),
  {...routeLine([[-120,-26],[120,-26]],3,'rail')},
  {...routeLine([[-120,-32],[-20,-32],[24,-32],[60,-37],[120,-58]],3,'rail')},
  {...routeLine([[-120,-6],[-84,2],[-64,17],[-50,23],[-42,23.5],[-28.6,23.5]],3,'rail')}
 ];
 // The dispatch desk stands in the open west of the yard road.
 const desk={x:-29.4,z:1.6};
 let train,light,arm,points,ledger,stash,startPoint,viewStart,door;
 let departure=0,raidAt=0,raidSide=0,platformRaid=0;
 const exhaust=[],axles=[],gap=[10.4,15.9],railTone=0x817e74;
 function axle(car,x,r){
  const group=new T.Group();group.name='Wheelset';group.position.set(x,.18+r,0);car.add(group);
  group.userData.radius=r;axles.push(group);
  for(const s of [-1,1]){
   const disk=(z,d,w,c)=>prop(0,z*s,0,d,d,w,c,wheelDisk,group).rotation.x=Math.PI/2;
   disk(.85,2*r,.27,0x1b2022);disk(1,r*1.67,.064,0x77736b);
   disk(1.05,r*1.35,.058,steel);disk(1.1,r*.62,.12,iron);
   for(let j=0;j<5;j++){
    const a=j*2*Math.PI/5;
    prop(.49*r*Math.cos(a),1.09*s,.49*r*Math.sin(a),.058,.045,.058,0xc8ae7e,box,group).rotation.z=a
   }
   prop(0,1.09*s,.48*r,.052,.022,.13,cream,box,group)
  }
  batchParts(group)
 }
 const plaque=(g,name,x,z,y,w,color='#263633',turn=0)=>{const b=signBoard(g,name,x,z,y,w,color);b.rotation.y=turn;return b};
 // Dispatch: a clapboard office with a glazed control room upstairs.
 function dispatchOffice(x,z){
  const w=9.4,d=5.2,g=site(x,z),wall=0x4b6f69,lite=0x5a8078,roof=0x3a4546,cx=2.7,cw=4,cd=4.4,top=3.1,{H,L,k,skin:s}=openShell('DISPATCH',x,z,w,d,{heights:[top,2.2],upper:{x:cx,z:0,w:cw,d:cd},outer:wall,inner:0xd3cbb4,upstairs:0xc9c3a8,doors:[{c:-.4,w:1.2,top:2.1,kind:'shop',color:0x7c4b2f}]});
  const U=H.levels[1],up=pieceTool(U.s.base,-cx,0,0,-top),out=L.s.base;
  s.box(0,.18,0,w+.1,.36,d+.1,0x746d62);s.box(0,1.6,0,w-.06,3,d-.06,wall);
  for(let y=.5;y<3.05;y+=.24)for(const f of [-1,1]){s.box(0,y,f*(d/2-.01),w,.2,.05,y*7%2<1?wall:lite,f*.08);s.box(f*(w/2-.01),y,0,.05,.2,d,y*7%2<1?wall:lite,0,0,-f*.08)}
  for(const a of [-1,1])for(const b of [-1,1])s.box(a*(w/2-.05),1.55,b*(d/2-.05),.24,2.9,.24,cream);
  // Lower roof, pitched to the back, then the control room at the east end.
  const lap=cx-cw/2+w/2+.35;up.box(-w/2-.35+lap/2,3.2,0,lap,.16,d+.7,roof,.07);for(let i=0;i<12;i++)up.box(-4.6+i*.46,3.31,0,.05,.06,d+.7,0x556263,.07);
  for(const f of [-1,1])up.box(cx,top+.04,f*(cd/2+.27),cw+.1,.1,.56,roof);
  U.holes={R:[{c:-1.5,w:1,top:2}]};U.shell(wall,0xc9c3a8,U.holes);U.door(false,cw/2-wallThick/2,-1.5,1,2,{kind:'room',color:0x7c4b2f,side:'R',way:-1});
  for(const side of 'FBLR')for(let y=.12;y<2.1;y+=.24)U.clad(side,0,side==='F'||side==='B'?cw:cd,y-.1,y+.1,.01,.04,y*7%2<1?wall:lite);
  const lights={frame:cream,bars:0,curtains:false};for(const f of 'FB')for(let i=0;i<4;i++)U.window(f,(i-1.5)*.94,1.53,.78,.94,lights);
  for(const q of [-1.3,0,1.3])U.window('L',q,1.53,.95,.94,lights);for(const q of [.1,1.35])U.window('R',q,1.53,.95,.94,lights);
  U.s.base.box(0,.01,0,cw-.1,.05,cd-.1,0x6e5338);U.floor([0x7a5a3a,0x84623f,0x705234],-cw/2+wallThick,cw/2-wallThick,-cd/2+wallThick,cd/2-wallThick,.3,1.7);
  k.box(cx,5.38,0,cw+.9,.16,cd+.9,roof);for(const [e,h,o] of [[.4,5.56,.9],[1,5.72,1.7],[1.7,5.86,2.6]])k.box(cx,h,0,cw+.9-o,.18,cd+.9-o,e>1?0x445152:roof);
  k.bar([cx+1.2,5.66,-1],[cx+1.2,7.9,-1],.06,0x777d78);for(const y of [6.7,7.2,7.6])k.bar([cx+.8,y,-1],[cx+1.6,y,-1],.03,0x777d78);
  // Front door under a porch and tall sash windows.
  s.box(-.4,.04,d/2+.7,3,.08,1.3,0x8a7a5e);
  s.box(-.4,2.72,d/2+.75,3.4,.1,1.6,roof,.14);for(const q of [-1,1])s.bar([-.4+q*1.4,.2,d/2+1.3],[-.4+q*1.4,2.6,d/2+1.3],.1,cream);
  for(const q of [-3.7,-2.4,2,3.6])windowUnit(s,q,1.65,d/2,.86,1.2,0,{bars:2});for(const q of [-3,0,3])windowUnit(s,q,1.65,-d/2,.86,1.1,Math.PI,{bars:2});
  for(const q of [-1.2,1.2])windowUnit(s,-w/2,1.65,q,.8,1.1,-Math.PI/2,{});
  up.box(-3.6,3.75,-.8,.6,1,.6,0x8c4a38);up.box(-3.6,4.28,-.8,.74,.12,.74,0x74402f);
  // The outside stair climbs the east end to the control room door.
  const sx=w/2+.53,z0=2.55,z1=-1,n=14;
  for(let i=0;i<n;i++)out.box(sx,top*(i+1)/(n+1)-.03,z0+(z1-z0)*(i+.5)/n,.9,.06,.32,i%2?0x6e5b43:0x79654b);
  for(const q of [-.45,.45]){out.bar([sx+q,.05,z0+.1],[sx+q,top-.12,z1],.1,0x59493a);out.bar([sx+.45,1,z0],[sx+.45,top+.95,z1],.05,0x59493a)}
  out.box(sx,top-.04,-1.65,.95,.08,1.3,0x6e5b43);for(const z of [-2.26,-1.05])out.bar([sx+.42,0,z],[sx+.42,top+.95,z],.09,0x59493a);out.bar([sx+.42,top+.95,-2.26],[sx+.42,top+.95,z1],.05,0x59493a);out.bar([sx-.45,top+.95,-2.26],[sx+.42,top+.95,-2.26],.05,0x59493a);
  for(let i=1;i<n;i+=3){const v=i/n,z=z0+(z1-z0)*v;out.bar([sx+.45,top*v,z],[sx+.45,top*v+.97,z],.035,0x59493a)}
  blocks.push({x:x+w/2+.53,z:z+.15,w:1,d:4.9,h:top});
  outsideStair(H,[[sx,0,3.05],[sx,.2,z0],[sx,top,z1],[sx,top,-1.5]],[cx+cw/2-.95,top,-1.5]);
  // Signal levers' worth of desks and boards upstairs, the clerks' office below.
  const P=furnish(U),room=P.room(-cw/2+wallThick,cw/2-wallThick,-cd/2+wallThick,cd/2-wallThick);P.keep(.2,cw/2,-2.1,-.9);
  P.line(room,'F',[['deskset',1.7]]);P.line(room,'L',[['deskset',1.3,0x5f6a62],['stand']]);P.line(room,'B',[['cabinet']]);P.at(room,'rug',.1,.1,0,1.4,1.1,0x7a2f22);
  furnishCabin(H,L,'DISPATCH',0xd3cbb4,'office',1.2);
  plaque(L.groups.F,'DISPATCH',-3.3,d/2+.4,2.74,2.3);plaque(U.groups.F,'YARD CONTROL',0,cd/2+.12,.5,3,'#8d3527');return finishHouse(H)
 }
 // Freight station: a timber shed on a raised platform that runs along the main line,
 // level with a boxcar floor. Stairs climb the west end and both ends of the truck side.
 const dock={x0:19.6,x1:39.9,z0:-24.3,z1:-12.4,h:1.12},shed={x:30,z:-17.2,w:15.2,d:6.2};
 // Each flight: the foot, the top and the two sides, along x or z.
 const flights=[{axis:'x',foot:17,top:dock.x0,a:-19.6,b:-17},{axis:'z',foot:-9.8,top:dock.z1,a:20,b:22.6},{axis:'z',foot:-9.8,top:dock.z1,a:36.9,b:39.5}];
 function dockHeight(x,z){
  if(x>=dock.x0&&x<=dock.x1&&z>=dock.z0&&z<=dock.z1)return dock.h;
  for(const {axis,foot,top,a,b} of flights){
   const [u,v]=axis==='x'?[x,z]:[z,x],k=(u-foot)/(top-foot);
   if(v>=a&&v<=b&&k>0&&k<=1)return dock.h*k
  }
  return 0
 }
 // A framed door with panels, a pane, hinges, a handle and a lamp. Faces +Z.
 function crewDoor(s,x,y,z,color,trim,w=1,h=2.1){
  const put=(u,v,o,a,b,c,k)=>s.box(x+u,y+v,z+o,a,b,c,k);
  if(!s.door){
  for(const q of [-1,1])put(q*(w/2+.07),h/2,.06,.14,h+.04,.16,trim);put(0,h+.09,.07,w+.42,.18,.2,trim);
  put(0,h/2,.03,w,h,.06,shadeHex(color,.62));
  for(const q of [-1,1])put(q*(w/2-.09),h/2,.075,.15,h-.04,.05,color);
  for(const v of [.12,h*.5,h-.09])put(0,v,.075,w-.06,v<.2?.2:.14,.05,color);
  for(const q of [-1,1])put(q*w*.17,h*.29,.07,w*.25,h*.3,.03,shadeHex(color,1.18));
  put(0,h*.74,.062,w*.66,h*.36,.02,glass);put(0,h*.74,.08,.035,h*.36,.02,color);put(-w*.13,h*.79,.075,w*.2,.03,.01,0x7ea0a4);
  for(const v of [.35,h-.35])put(-w/2+.03,v,.11,.05,.2,.04,0x2b2e2f);
  put(w*.36,h*.47,.115,.07,.2,.02,0x8e7443);s.geo(sceneryBall,x+w*.36,y+h*.48,z+.16,.08,.08,.08,0xd7a43a);
  put(0,.02,.12,w+.2,.05,.24,0x6f6a60)}
  put(0,h+.42,.13,.09,.09,.26,0x2b2e2f);s.geo(sceneryRod,x,y+h+.35,z+.27,.3,.12,.3,0x2f4d45);s.geo(sceneryBall,x,y+h+.28,z+.27,.12,.1,.12,0xffdf9c)
 }
 // A pair of shut sliding doors hung from a rail, braced like the real thing. Faces f along Z.
 // Given a pair of sculptures, each leaf goes in its own, so the two can part.
 function sliders(s,x,y,z,f,w,h,color,lite,pair=[s,s]){
  const rail=0x2a2e2f,put=(u,v,o,a,b,c,k,rz)=>s.box(x+u,y+v,z+f*o,a,b,c,k,0,0,rz);
  put(0,h+.13,.12,w*1.94,.1,.1,rail);
  for(const q of [-1,1]){
   const c=q*w/4,l=w/2-.03,s=pair[+(q>0)],put=(u,v,o,a,b,c,k,rz)=>s.box(x+u,y+v,z+f*o,a,b,c,k,0,0,rz);put(c,h/2,.07,l,h,.07,color);
   for(let i=1;i<6;i++)put(c-l/2+i*l/6,h/2,.108,.02,h-.1,.01,shadeHex(color,.7));
   for(const v of [.09,h*.5,h-.09])put(c,v,.125,l,.15,.04,lite);for(const e of [-1,1])put(c+e*(l/2-.07),h/2,.125,.14,h,.04,lite);
   const run=l-.28,rise=h*.5-.24;for(const e of [0,1])put(c,h*(.25+.5*e),.12,Math.hypot(run,rise),.1,.03,lite,(e?-1:1)*q*Math.atan2(rise,run));
   for(const e of [-1,1]){put(c+e*l*.32,h+.05,.13,.07,.24,.05,rail);s.geo(sceneryRod,x+c+e*l*.32,y+h+.18,z+f*.18,.15,.05,.15,0x4b5152,Math.PI/2)}
   put(q*.12,h*.46,.165,.05,.36,.05,0x1f2222)
  }
  put(0,.03,.1,w+.1,.06,.12,rail)
 }
 let station,stationFade=1;
 const slideDoor=(c,w,h,f,color,lite,side)=>({c,w,top:h,kind:'slide',side,draw:(s,pair)=>sliders(s,w/2,0,0,f,w,h,color,lite,pair)});
 function freightHouse(){
  const {x0,x1,z0,z1,h}=dock,{x,z,w,d}=shed,board=0x9c4a34,lite=0xad5940,dark=0x7d3a2a,roof=0x4b5150,plank=[0x8b6f4b,0x96784f,0x806543];
  const s=sculpt(62),g=site(0,0);
  // Concrete base, timber posts and planked deck with a nosing all round.
  s.box((x0+x1)/2,h/2-.09,(z0+z1)/2,x1-x0-.5,h-.18,z1-z0-.5,0x5c564c);
  for(let i=0;i<=11;i++)for(const q of [z0+.14,z1-.14])s.box(x0+.2+i*(x1-x0-.4)/11,h/2-.08,q,.34,h-.16,.28,0x8b8475);
  for(let i=1;i<6;i++)for(const q of [x0+.14,x1-.14])s.box(q,h/2-.08,z0+i*(z1-z0)/6,.28,h-.16,.34,0x8b8475);
  const n=Math.round((x1-x0)/.29);
  for(let i=0;i<n;i++){const u=x0+(i+.5)*(x1-x0)/n;for(const [a,b] of u>x-w/2+.1&&u<x+w/2-.1?[[z0,z-d/2+.1],[z+d/2-.1,z1]]:[[z0,-18.2],[-18.2,z1]])s.box(u,h-.05,(a+b)/2,(x1-x0)/n-.025,.1,b-a-.02,plank[Math.floor(s.roll()*3)])}
  for(const q of [z0,z1])s.box((x0+x1)/2,h-.17,q,x1-x0+.1,.26,.1,0x5d4a34);for(const q of [x0,x1])s.box(q,h-.17,(z0+z1)/2,.1,.26,z1-z0,0x5d4a34);
  // Warning stripe by the rails, rubber bumpers where trucks back in.
  s.box((x0+x1)/2,h+.006,z0+.62,x1-x0-.3,.014,.14,0xe2b23c);
  for(const u of [25.2,28.4,31.6,34.8])for(const q of [-.5,.5])s.box(u+q,h-.3,z1+.1,.24,.44,.12,0x24272a);
  // Stairs with stringers and handrails.
  for(const f of flights){
   const run=f.top-f.foot,k=7,at=(u,v)=>f.axis==='x'?[u,v]:[v,u];
   for(let i=0;i<k;i++){
    const [u,v]=at(f.foot+(i+.5)*run/k,(f.a+f.b)/2),t=Math.abs(run)/k,y=(i+1)*h/k;
    s.box(u,y-.035,v,...(f.axis==='x'?[t+.05,.07,f.b-f.a-.06]:[f.b-f.a-.06,.07,t+.05]),plank[i%3]);
    s.box(u,y/2-.03,v,...(f.axis==='x'?[t-.05,y-.06,f.b-f.a-.3]:[f.b-f.a-.3,y-.06,t-.05]),0x4d4337)
   }
   for(const q of [f.a,f.b]){
    const p=(u,y)=>{const [a,b]=at(u,q);return [a,y,b]};
    s.bar(p(f.foot+run*.03,.1),p(f.top,h-.04),.17,0x5d4a34);
    for(const e of [.04,.5,.97])s.bar(p(f.foot+run*e,h*e),p(f.foot+run*e,h*e+.92),.07,0x3a4446);
    for(const y of [.5,.92])s.bar(p(f.foot+run*.04,h*.04+y),p(f.foot+run*.97,h*.97+y),y>.6?.065:.045,y>.6?0xd6a63d:0x3a4446)
   }
  }
  // Rails close the sides that have no trucks, trains or stairs. The stairs keep their gaps.
  const fence=(ax,az,bx,bz)=>{const l=Math.hypot(bx-ax,bz-az),k=Math.max(1,Math.round(l/1.7));for(let i=0;i<=k;i++){const u=ax+(bx-ax)*i/k,v=az+(bz-az)*i/k;s.bar([u,h,v],[u,h+.95,v],.07,0x3a4446)}for(const y of [.5,.95])s.bar([ax,h+y,az],[bx,h+y,bz],y>.6?.065:.045,y>.6?0xd6a63d:0x3a4446)};
  fence(x0+.07,z0+.25,x0+.07,-19.6);fence(x0+.07,-17,x0+.07,z1-.07);fence(x1-.07,z0+.25,x1-.07,z1-.07);
  // Lamps along the track edge.
  for(const u of [21.2,38.6]){s.bar([u,h,z0+.35],[u,h+3.3,z0+.35],.1,0x2f3a3c);s.box(u,h+.12,z0+.35,.24,.24,.24,0x2f3a3c);s.bar([u,h+3.2,z0+.35],[u,h+3.4,z0+.95],.07,0x2f3a3c);s.geo(sceneryRod,u,h+3.32,z0+1,.46,.14,.46,0x2f4d45);s.geo(sceneryBall,u,h+3.24,z0+1,.2,.13,.2,0xffdf9c)}
  // Freight waiting for the next train: a hand truck, mail sacks, a platform scale and a bench.
  for(const q of [-.2,.2]){s.bar([25+q,h+.14,-20.72],[25+q,h+1.45,-20.5],.05,0xa33e2c);s.geo(wheelDisk,25+q*1.3,h+.14,-20.75,.27,.07,.27,0x24272a,0,0,Math.PI/2)}for(const y of [.4,.8,1.2])s.box(25,h+y,-20.72+.17*y,.44,.05,.04,0xa33e2c);s.box(25,h+.05,-20.9,.46,.03,.32,0xa33e2c);
  s.box(33.4,h+.09,-20.95,.9,.14,.7,0x59605e);s.box(33.4,h+.75,-20.64,.12,1.2,.1,0x3a4446);s.box(33.4,h+1.42,-20.68,.42,.36,.12,0xc9bca0);
  for(const [u,v,r] of [[36,-21,0],[36.5,-20.8,1],[36.2,-20.7,2]])s.geo(rock,u,h+.24+(r===2?.26:0),v,.62,.46,.5,r%2?0xb9a67e:0xa8946b,0,r);
  for(const y of [.46,.85])s.box(29.9,h+y,y<.6?-20.72:-20.5,1.9,.07,y<.6?.46:.06,0x7a5a3c);for(const q of [-.8,.8])s.box(29.9+q,h+.22,-20.7,.08,.44,.42,0x3a4446);
  s.mesh(g);
  // The shed itself is one group, so it can thin out while somebody stands behind it.
  const wall=3.3,eave=h+wall,F=[-1,1],open=openShell('FREIGHT STATION',x,z,w,d,{heights:[wall],base:h,outer:board,inner:0xa9875c,wx:x,wz:z,doors:[slideDoor(0,2.5,2.35,1,0x51645a,0x6f8276,'F'),slideDoor(0,2.5,2.35,-1,0x51645a,0x6f8276,'B'),{c:0,w:1.2,top:2.1,kind:'shop',color:0x7c4b2f,side:'L'}]}),{H,L,skin:b}=open;station=H;
  b.box(x,h+wall/2,z,w-.1,wall,d-.1,board);b.box(x,h+.16,z,w+.06,.32,d+.06,0x4a453d);
  for(let i=0;i<=56;i++)for(const f of F)b.box(x-w/2+.06+i*(w-.12)/56,h+wall/2,z+f*(d/2-.03),.2,wall,.06,i%4?board:lite);
  for(let i=0;i<=22;i++)for(const f of F)b.box(x+f*(w/2-.03),h+wall/2,z-d/2+.1+i*(d-.2)/22,.06,wall,.2,i%4?board:lite);
  for(const a of F)for(const f of F)b.box(x+a*(w/2-.02),h+wall/2,z+f*(d/2-.02),.28,wall,.28,cream);
  for(const f of F)b.box(x,eave-.1,z+f*(d/2+.01),w+.1,.2,.1,cream);
  for(const f of F){
   for(const q of [-5.1,5.1])sliders(b,x+q,h,z+f*d/2,f,2.5,2.35,0x51645a,0x6f8276);b.box(x,h+2.48,z+f*(d/2+.12),4.85,.1,.1,0x2a2e2f);
   for(const q of [-3.15,3.15])windowUnit(b,x+q,h+1.75,z+f*d/2,.95,1.2,f>0?0:Math.PI,{bars:2})
  }
  // Agent's door and windows face the open end of the platform.
  for(const q of [-1.9,1.9])windowUnit(b,x-w/2,h+1.6,z+q,.95,1.25,-Math.PI/2,{bars:2});
  for(const q of [-1.6,1.6])windowUnit(b,x+w/2,h+1.7,z+q,.95,1.2,Math.PI/2,{bars:2});
  // Broad roof on brackets, a clerestory and standing seams.
  const over=1.15,rise=1.5,run=d/2+over,slope=Math.atan2(rise,d/2),len=run/Math.cos(slope),top=eave+rise;
  for(const f of F){
   const mid=y=>[top-Math.sin(slope)*len/2+y,z+f*run/2];
   b.box(x,mid(.05)[0],mid(0)[1],w+1.5,.12,len,roof,f*slope);
   for(let i=0;i<=34;i++)b.box(x-(w+1.4)/2+i*(w+1.4)/34,mid(.13)[0],mid(0)[1],.06,.06,len,0x646c6a,f*slope);
   b.box(x,top-Math.tan(slope)*run+.02,z+f*run,w+1.5,.16,.09,cream);
   for(let i=0;i<8;i++){const u=x-w/2+.3+i*(w-.6)/7;b.bar([u,eave-1.05,z+f*(d/2+.03)],[u,eave-.56,z+f*(d/2+over*.8)],.09,cream);b.bar([u,eave-.54,z+f*(d/2-.05)],[u,eave-.56,z+f*(d/2+over*.85)],.09,cream)}
   // Gable ends with a louvred vent.
   const e=x+f*(w/2-.02),A=new T.Vector3(e,eave,z-d/2+.02),B=new T.Vector3(e,eave,z+d/2-.02),C=new T.Vector3(e,top,z);b.tri(A,B,C,board);
   b.box(e+f*.03,eave+.55,z,.06,.62,.8,0x4b463e);for(let i=0;i<5;i++)b.box(e+f*.07,eave+.33+i*.11,z,.04,.04,.76,cream);
   for(const q of F)b.box(e+f*.62,top-Math.sin(slope)*len/2+.02,z+q*run/2,.09,.2,len,cream,q*slope)
  }
  b.box(x,top+.05,z,w*.6,.8,1.6,cream);for(let i=0;i<9;i++)for(const f of F)b.box(x-4+i,top+.12,z+f*.81,.78,.42,.04,glass);
  b.box(x,top+.5,z,w*.64,.12,2.2,roof);for(const q of [-2.6,2.6])roofVent(b,x+q,top+.55,z,1);
  b.box(x+5.9,top+.35,z-.9,.6,1.7,.6,dark);b.box(x+5.9,top+1.24,z-.9,.76,.12,.76,0x74402f);
  // Meter and conduit lie flat against the east wall.
  b.box(x+w/2+.09,h+1.35,z+2.45,.16,.62,.44,0x7f897f);b.box(x+w/2+.18,h+1.42,z+2.45,.02,.2,.24,0xd9d2c0);b.bar([x+w/2+.07,h+1.66,z+2.45],[x+w/2+.07,eave,z+2.45],.05,0x7f897f);
  // Agent's office and washroom at the west end, freight floor in the rest.
  const X=w/2-wallThick,Z=d/2-wallThick,P=furnish(L),px=-3.45,pz=-1.02,paint=0xc3b18a;
  P.split(false,px,-Z,Z,paint,[{c:1.1,way:-1}]);P.split(true,pz,-X,px-.07,paint,[{c:-4.4,way:-1}]);
  L.floor([0x8f6a42,0x86623c,0x98734a],px,X,-Z,Z,.28,1.7);L.floor([0x9a7046,0x8f673f],-X,px,pz,Z,.3,1.5);L.floor([0xdfe6e0,0x8fb0ae],-X,px,-Z,pz,.4,.4);
  const office=P.room(-X,px-.07,pz+.07,Z),wash=P.room(-X,px-.07,-Z,pz-.07),hall=P.room(px+.07,X,-Z,Z);
  P.line(wash,'L',[['toilet']]);P.line(wash,'B',[['basin'],['lockers',2]]);
  P.line(office,'F',[['deskset',1.5],['safe']]);P.line(office,'R',[['cabinet'],['stand']]);
  P.line(hall,'R',[['shelf',1.9,1.5,[0x9a7448,0x8a6a42,0xb08a58]],['sacks',3,1]]);P.line(hall,'B',[['crates',2],['shelf',1.5,1.9,[0x9a7448,0x8a6a42,0xb08a58]],['crates',5,0xa8895e]]);P.at(hall,'sacks',-2.6,-.2,Math.PI/2,3,1.4);P.at(hall,'crates',4.6,2.3,Math.PI,5);P.at(hall,'crates',5,-2.45,0,4,0x8a6a42);P.at(hall,'crates',-2.3,2.4,Math.PI,2);
  P.at(hall,'crates',4.2,-.1,0,5,0x7a6248);P.at(hall,'barrels',2.3,2.55,Math.PI,2);
  const board2=(parent,text,q,y,o,l,c,turn=0)=>plaque(parent,text,q,o,y,l,c,turn);
  board2(H.roof,'FREIGHT',0,eave-.32,d/2+over+.1,4.6,'#7a2f22');board2(H.roof,'FREIGHT',0,eave-.32,-d/2-over-.1,4.6,'#7a2f22',Math.PI);
  board2(H.roof,'GULF JUNCTION',-w/2-.12,eave+.5,0,3.1,'#263633',-Math.PI/2);
  for(const [i,q] of [-5.1,0,5.1].entries())board2(L.groups.F,'DOCK '+(i+1),q,2.86,d/2+.2,1.15,'#263633');
  H.cache={x:6,z:.6,label:'Uncollected freight'};finishHouse(H);
  // Thin rims stop anyone stepping off the platform or through the side of a flight.
  const rim=(ax,az,bx,bz)=>blocks.push({x:(ax+bx)/2,z:(az+bz)/2,w:Math.abs(bx-ax)||.12,d:Math.abs(bz-az)||.12,h:.1,natural:true,rim:true});
  rim(x0,z0-.06,x1,z0-.06);rim(x1+.06,z0,x1+.06,z1);rim(x0-.06,z0,x0-.06,-19.6);rim(x0-.06,-17,x0-.06,z1);
  rim(x0,z1+.06,20,z1+.06);rim(22.6,z1+.06,36.9,z1+.06);rim(39.5,z1+.06,x1,z1+.06);
  for(const f of flights)for(const q of [f.a-.06,f.b+.06])f.axis==='x'?rim(f.foot,q,f.top,q):rim(q,f.foot,q,f.top)
 }
 // Behind the shed the default camera would lose a soldier, so it turns to glass while one is there.
 function stationView(squad,dt){
  const hid=squad.some(u=>alive(u)&&u.p.y>1&&Math.abs(u.p.x-shed.x)<shed.w/2+1&&(u.p.z-shed.z)*Math.cos(angle)+(u.p.x-shed.x)*Math.sin(angle)*.4<-2.6);
  const goal=hid?.28:1;if(stationFade===goal)return;
  stationFade=goal>stationFade?Math.min(goal,stationFade+dt*2.2):Math.max(goal,stationFade-dt*2.2);
  station.thin=stationFade
 }
 // Welding shop: a steel shed under a curved roof, its big doors open on the work.
 function weldingShop(x,z){
  const w=9.6,d=6.6,g=site(x,z),{H,L,k,skin:s}=openShell('WELDING',x,z,w,d,{heights:[3.25],outer:0x8f8a70,inner:0xa7a596,sill:2.3,doors:[slideDoor(-1.6,3.4,2.45,1,0x6b4a35,0x8a5f42),{c:3.45,w:1.2,top:2.1,color:0x4f6460}]}),tin=0x8f8a70,lite=0xa19b7d,rustic=0x8a5a3a;
  s.box(0,.15,0,w+.2,.3,d+.2,0x79736a);s.box(0,1.75,0,w-.1,3.1,d-.1,tin);
  for(let i=0;i<=32;i++)for(const f of [-1,1])s.box(-w/2+.1+i*(w-.2)/32,1.75,f*(d/2-.03),.13,3.1,.06,i%9===4?rustic:i%2?tin:lite);
  for(let i=0;i<=22;i++)for(const f of [-1,1])s.box(f*(w/2-.03),1.75,-d/2+.1+i*(d-.2)/22,.06,3.1,.13,i%8===5?rustic:i%2?tin:lite);
  // Barrel roof with a ridge vent.
  const arc=i=>{const a=(i/10-.5)*2.1;return [Math.sin(a)*(d/2+.35)/Math.sin(1.05),3.2+(Math.cos(a)-Math.cos(1.05))*(d/2+.35)/Math.sin(1.05)]};
  for(let i=0;i<10;i++){const [a,b]=arc(i),[c,e]=arc(i+1),l=Math.hypot(c-a,e-b);s.box(0,(b+e)/2,(a+c)/2,w+.5,.09,l+.04,i%4===1?0x7b5a44:0x6d7672,Math.atan2(b-e,c-a));for(const f of [-1,1])s.box(f*(w/2-.05),1.45+Math.min(b,e)/2,(a+c)/2,.08,Math.min(b,e)-2.9,Math.abs(c-a),tin)}
  for(let j=0;j<4;j++){s.box(-3.2+j*2.1,5.05,0,.9,.4,.8,0x59615e);s.box(-3.2+j*2.1,5.3,0,1.1,.08,1,0x454d4a)}
  // Shut sliding doors under a rain hood, with a crew door and a lamp beside them.
  s.box(-1.6,2.58,d/2+.12,6.6,.1,.1,0x2a2e2f);s.box(-1.6,3.07,d/2+.24,6.8,.07,.5,rustic,.16);
  crewDoor(s,3.45,0,d/2,0x4f6460,0x5b6260,.95,2);s.box(3.45,.03,d/2+.45,1.5,.06,.7,0x8b8475);s.box(-1.6,.03,d/2+.4,3.7,.06,.6,0x79736a);
  for(const q of [-3,0,3])windowUnit(s,q,2.3,-d/2,1.5,.8,Math.PI,{frame:0x5b6260,bars:3});
  // Bottles on a rack, scrap plate, a flue and a hand-lettered warning.
  for(let i=0;i<5;i++){const bx=w/2+.35,bz=-1.6+i*.36,c=[0x2e6d52,0xb0392b,0x2e6d52,0xd7a43a,0xb0392b][i];s.rod(bx,.75,bz,.26,1.3,c);s.geo(sceneryBall,bx,1.4,bz,.26,.2,.26,c);s.rod(bx,1.55,bz,.08,.16,0x9c9a8c)}s.bar([w/2+.5,1,-1.9],[w/2+.5,1,.2],.05,0x34383a);
  for(let i=0;i<5;i++)s.box(w/2+.3+i*.1,.75,1.7+i*.05,.05,1.2+.1*(i%3),1.4,i%2?0x7e5138:0x59605e,0,0,-.18);
  s.bar([3.6,3.4,-1.4],[3.6,6,-1.4],.28,0x54524c);s.rod(3.6,6.1,-1.4,.44,.12,0x3f3e3a);
  blocks.push({x:x+w/2+.4,z:z,w:.7,d:4.4,h:1.5});plaque(H.roof,'WELDING',-1.6,d/2+.52,3.36,3.2,'#4f4128');
  // One open floor, with a washroom in the back corner.
  const X=w/2-wallThick,Z=d/2-wallThick,P=furnish(L),px=2.05,pz=-.75,paint=0xa7a596;
  P.split(false,px,-Z,pz+.07,paint);P.split(true,pz,px+.07,X,paint,[{c:3.4,way:-1}]);
  L.floor([0x8b8a84,0x868580],-X,X,-Z,Z,1.6,1.6);L.floor([0xdfe6e0,0x8fb0ae],px,X,-Z,pz,.4,.4,.05);
  const shop=P.room(-X,px-.07,-Z,Z),wash=P.room(px+.07,X,-Z,pz-.07);
  P.line(wash,'B',[['toilet'],['basin']]);P.line(shop,'B',[['bench',2.6],['chest'],['bottles',3],['shelf',1.2,1.4,[0x59605f,0x7e5138,0xb0392b]]]);P.line(shop,'L',[['barrels',2,0x7e5138],['shelf',1.6,1.8,[0x59605f,0x7e5138,0x8d9290]]]);P.line(P.room(px+.07,X,pz+.07,Z),'R',[['lockers',3]]);
  P.at(shop,'weldtable',-1.6,-.5);return finishHouse(H)
 }
 // Stores: brick, two storeys, flat roof, loading hoist and a painted wall.
 function storesWarehouse(x,z){
  const w=10.4,d=6.4,g=site(x,z),{H,L,k,skin:s}=openShell('STORES',x,z,w,d,{heights:[2.95,2.6],outer:0x8f4c38,inner:0xb59c86,upstairs:0xc9b79a,doors:[{c:-3.36,w:2.44,top:2.5,kind:'roll'},{c:2.85,w:1.2,top:2.1,color:0x7a4a30}]}),brick=0x8f4c38,lite=0xa35b45,cap=0xc9bca0;
  s.box(0,.25,0,w+.12,.5,d+.12,0x837b6d);s.box(0,2.9,0,w-.06,5.3,d-.06,brick);
  for(let y=.62;y<5.4;y+=.26)for(const f of [-1,1]){s.box(0,y,f*(d/2-.02),w,.035,.05,0x74402f);s.box(f*(w/2-.02),y,0,.05,.035,d,0x74402f)}
  for(let i=0;i<70;i++){const f=s.roll()<.5?1:-1,y=.72+Math.floor(s.roll()*18)*.26;if(s.roll()<.6)s.box((s.roll()-.5)*w*.94,y,f*(d/2-.02),.42,.2,.05,s.roll()<.5?lite:0x7d3f2f);else s.box(f*(w/2-.02),y,(s.roll()-.5)*d*.9,.05,.2,.42,lite)}
  for(const a of [-1,-.34,.34,1])for(const f of [-1,1])s.box(a*(w/2-.18),2.9,f*d/2,.42,5.3,.16,lite);
  s.box(0,5.55,0,w-.3,.1,d-.3,0x5e5a52);for(const f of [-1,1]){s.box(0,5.72,f*(d/2-.1),w+.2,.42,.3,brick);s.box(0,5.96,f*(d/2-.1),w+.34,.1,.44,cap);s.box(f*(w/2-.1),5.72,0,.3,.42,d,brick);s.box(f*(w/2-.1),5.96,0,.44,.1,d+.2,cap)}
  // Loading door, crew door, steel sash above, iron stars where the tie rods end.
  const q0=-3.36;for(const q of [-1,1])s.box(q0+q*1.28,1.6,d/2+.08,.14,2.5,.18,0x39413e);s.box(q0,2.9,d/2+.13,2.8,.26,.28,0x39413e);
  s.box(q0,3.1,d/2+.08,2.95,.16,.2,cap);s.box(q0,.03,d/2+.3,2.7,.06,.6,0x8b8475);for(const q of [-1,1])s.rod(q0+q*1.42,.55,d/2+.42,.16,1.1,0xe0aa35);
  crewDoor(s,2.85,0,d/2,0x7a4a30,0xc9bca0,1,2.05);s.box(2.85,.03,d/2+.45,1.7,.06,.8,0x8b8475);
  for(const f of [0,Math.PI])for(const q of f?[-3.4,0,3.4]:[-.2,2.6,4])windowUnit(s,q,f?1.7:4.3,f?-d/2:d/2,1.1,1.25,f,{frame:0x39413e,bars:3});for(const q of [-3.4,0,3.4])windowUnit(s,q,4.1,-d/2,1.1,1.1,Math.PI,{frame:0x39413e,bars:3});
  for(const f of [-1,1])for(const q of [-1.6,1.6])windowUnit(s,f*w/2,3.9,q,1,1.2,f*Math.PI/2,{frame:0x39413e,bars:3});
  for(const q of [-5.02,-1.7,1.7,5.02])s.rod(q,3.3,d/2+.08,.26,.05,0x26292a,Math.PI/2);
  s.box(q0,4.3,d/2+.03,1.66,1.86,.1,0x39413e);for(const q of [-1,1]){s.box(q0+q*.38,4.28,d/2+.09,.72,1.7,.05,0x4f6b5b);for(const y of [-.68,.05,.68])s.box(q0+q*.38,4.28+y,d/2+.125,.72,.11,.03,0x5f7c6b);s.bar([q0+q*.68,3.7,d/2+.13],[q0+q*.08,4.25,d/2+.13],.06,0x5f7c6b);s.box(q0+q*.07,4.3,d/2+.15,.04,.24,.04,0x24262a)}
  s.box(q0,3.32,d/2+.12,1.8,.12,.3,cap);s.box(q0,5.52,d/2+.7,.24,.26,1.7,0x3b3f3d);s.bar([q0,5.42,d/2+1.3],[q0,3.75,d/2+1.3],.035,0x24262a);s.box(q0,3.65,d/2+1.3,.2,.24,.14,0xb5352a);
  rooftopUnit(s,2.6,5.6,-.8,1.1);roofVent(s,-1,5.6,-1.4,1);s.box(-3.6,5.95,-1.4,1.2,.8,1.4,0x7a766b);s.box(-3.6,6.4,-1.4,1.36,.1,1.56,0x59564e);
  s.bar([w/2+.06,.1,-2.6],[w/2+.06,5.7,-2.6],.1,0x4a4f4c);
  // Goods below with a washroom in the back corner, and a stock loft with the clerk's desk up the stair.
  const U=H.levels[1],X=w/2-wallThick,Z=d/2-wallThick,P=furnish(L),Q=furnish(U),paint=0xb59c86,boxes=[0x9a7448,0x8a6a42,0xb08a58,0x7a6248],px=1.72;
  plaque(U.groups.F,'STORES',3.36,d/2+.2,3.18-U.y,2.7,'#263633');plaque(U.groups.R,'GULF & RED LINE',w/2+.09,0,5.1-U.y,4.6,'#7a2f22',Math.PI/2);
  P.split(true,-.95,px-.07,3.62,paint,[{c:2.7,way:-1}]);P.split(false,px,-Z,-1.02,paint);
  L.floor([0x9c9484,0x948c7d],-X,X,-Z,Z,.8,.8);L.floor([0xdfe6e0,0x8fb0ae],px,X,-Z,-.95,.4,.4,.05);
  addStairs(H,4.42,1.9,-1.9,1.1);P.keep(3.8,X,-1.95,Z);
  P.line(P.room(px+.07,3.75,-Z,-1.02),'B',[['toilet'],['basin']]);
  const hall=P.room(-X,px-.07,-Z,Z);P.line(hall,'B',[['crates',5],['crates',3],['barrels',2]]);P.line(hall,'L',[['shelf',2,1.9,boxes],['sacks',3,1]]);P.at(hall,'shelf',-.2,.2,Math.PI/2,2,1.5,boxes,true);P.line(hall,'R',[['crates',2]]);
  upperFloor(U,{x0:3.82,x1:X,z0:-1.9,z1:1.9},[0x8f6a42,0x86623c,0x98734a]);Q.keep(3.6,X,-Z,Z);
  const loft=Q.room(-X,X,-Z,Z);Q.at(loft,'safe',1.72,.33-Z);stockSafe(H,x+1.72,z+.33-Z);Q.line(loft,'B',[['shelf',1.5,1.8,boxes],['crates',2],['shelf',1.6,1.8,boxes]]);Q.line(loft,'L',[['shelf',1.8,1.8,boxes]]);Q.line(loft,'F',[['crates',3],['deskset',1.5],['cabinet']]);Q.at(loft,'crates',-1.6,0,0,5,0x8a6a42);Q.at(loft,'rug',1.4,.4,0,1.8,1.3,0x7a2f22);
  return finishHouse(H)
 }
 function bunkhouse(x,z){
  openCabin(x,z,7.6,4.6,0xc3b58f,'',0x6b4437,'house',{kind:'BUNKHOUSE',more(p,H,L){
   p.box(0,.04,3.1,5,.08,1.5,0x8b6f4b);H.lid.box(0,2.45,3.1,5.4,.1,1.8,0x6b4437,.12);for(const q of [-2.4,0,2.4])if(q)p.bar([q,.08,3.7],[q,2.35,3.7],.1,0xd8cba8);p.box(-1.7,.45,2.9,1.2,.1,.4,0x7a5a3c);for(const q of [-.5,.5])p.box(-1.7+q,.25,2.9,.08,.34,.36,0x7a5a3c);
   plaque(H.roof,'CREW BUNKS',0,3.96,2.62,2)
  }})
 }
 // An outdoor clerk's desk: drawers, an inkwell, a lamp and loose waybills.
 function deskTable(){
  const g=site(desk.x,desk.z),s=sculpt(67),oak=0x6d4b30;
  s.box(0,.98,0,1.4,.08,.88,0x83603d);for(const q of [-.44,.44])s.box(q,.5,0,.42,.88,.76,oak);for(const q of [-.44,.44])for(let i=0;i<3;i++){s.box(q,.24+i*.27,.39,.36,.23,.03,0x7d5838);s.box(q,.24+i*.27,.415,.1,.03,.02,0xc8a35a);s.box(q+(q>0?.215:-.215),.24+i*.27,0,.01,.23,.7,0x7d5838)}
  s.box(-.42,1.03,.12,.3,.03,.4,0xd9cfae,0,.2);s.box(-.4,1.05,.1,.28,.02,.38,ivory,0,-.12);s.rod(-.1,1.07,-.28,.09,.1,0x1d2a33);s.bar([-.55,1.02,-.28],[-.55,1.4,-.28],.03,0x2b2e2f);s.geo(sceneryBall,-.47,1.42,-.22,.24,.14,.18,0x3d6b52);s.mesh(g)
 }
 function railcar(x,engine,parked=false){
  const car=new T.Group(),rolling=axles.length;if(train&&!parked)train.add(car);car.position.x=x;
  const put=(a,b,y,w,d,h,c,geo)=>prop(a,b,y,w,d,h,c,geo,car);
  if(!engine){
  put(0,0,.94,8,2.55,.38,steel);put(0,0,.76,8.58,.48,.29,iron);
   for(const bogie of [-2.49,2.49]){
    for(const side of [-1,1])put(bogie,side*.78,.69,2.13,.29,.31,iron);
    for(const wheel of [-.61,.61])axle(car,bogie+wheel,.415)
   }
  }
  if(engine){
   const yellow=0xe4a424,band=0xb73924,roof=0x565758;
   put(-.76,0,.94,11.72,2.72,.39,steel);
   put(-.76,0,1.21,11.74,2.8,.16,yellow);
   put(-.76,0,1.11,11.74,2.84,.073,band);
   put(-.71,0,.65,3.3,2.02,.71,iron);
   put(-3.32,0,2.31,6.17,1.93,2.09,yellow);
   for(const s of [-1,1])put(.35,s*.93,2.31,1.18,.08,2.09,yellow);
   put(.33,0,1.32,1.18,1.8,.06,steel);
   put(.32,0,3.54,1.2,1.89,.36,steel);
   put(-2.74,0,3.39,7.37,1.99,.081,band);
   put(-2.74,0,3.66,7.4,2.07,.49,roof);
   put(-1.65,0,4.03,.55,.45,.35,iron);
   for(const x of [-5.59,-4.42,-3.25]){
    put(x,0,3.95,1.04,1.04,.15,iron,pole);
    for(let i=-3;i<=3;i++)put(x+i*.12,0,4.04,.034,.85,.035,roof)
   }
   // Narrow cab door opens onto the steps, directly above the boarding point.
   put(3.19,0,2,.14,2.52,1.45,yellow);
   for(const s of [-1,1])put(.92,.89*s,2.48,.12,.74,2.42,yellow);
   put(.92,0,3.51,.12,1.05,.36,steel);
   put(.28,-.68,1.66,.84,.4,.62,0x684838);
   put(.28,-.68,2,.94,.45,.09,0x926647);
   put(.31,.74,2.24,.68,.28,1.84,steel);
   put(2.38,.65,1.71,.44,.42,.84,iron);
   put(2.38,.65,2.15,.61,.61,.12,0x584536);
   put(2.1,.65,2.46,.1,.62,.72,0x584536);
   const driver=ranchHand(0,0,0xd9d3c2,0x604537,'conductor');
   driver.root.name='Conductor';car.add(driver.root);driver.root.position.set(2.37,1.73,.65);
   driver.root.rotation.y=Math.PI/2;driver.pose(0,false,'seat');
   for(const {arm,elbow} of driver.arms){arm.rotation.x=-.85;elbow.rotation.x=-1.18}
   for(const s of [-1,1]){
    put(2.91,.62+s*.16,2.75,.04,.04,.28,iron,pole).rotation.z=.35;
    put(2.86,.62+s*.16,2.89,.08,.08,.08,red,ball)
   }
   put(2.94,0,2.57,.42,2.18,.16,steel);
   for(const x of [-4.58,3.36])for(const dx of [-1,0,1])axle(car,x+dx,.455);
   for(const z of [-1.18,0,1.18])put(3.226,z,3.19,.12,.079,1,roof);
   put(2.05,0,3.71,2.49,2.57,.085,band);
   put(2.05,0,3.84,2.65,2.8,.2,roof);
   put(2.05,0,4.09,2.65,2.06,.35,roof);
   const hood=box.clone(),pos=hood.attributes.position;
   for(let i=0;i<pos.count;i++)if(pos.getX(i)>0){
    if(pos.getY(i)>0)pos.setY(i,.24);
    pos.setZ(i,pos.getZ(i)*.84)
   }
   hood.computeVertexNormals();put(4,0,1.98,1.5,1.92,1.37,yellow,hood);
   put(4.81,0,1.05,.25,2.63,.89,steel);
   put(5.09,0,.78,.6,.43,.39,iron);
   for(const s of [-1,1]){
    put(2.05,1.12*s,4,2.65,.77,.17,roof).rotation.x=s*.58;
    vehicleGlass(put(3.25,.59*s,3.18,.036,1.13,.96,glass));
    put(3.323,.56*s,3.3,.05,.028,.72,iron).rotation.x=.48;
    put(2.49,s*1.19,2.02,1.53,.14,1.5,yellow);
    for(const x of [1.78,3.16])put(x,s*1.19,3.18,.16,.14,1,yellow);
    vehicleGlass(put(2.47,1.21*s,3.17,1.25,.035,1,glass));
    put(2.44,1.4*s,3.64,1.46,.53,.071,roof).rotation.x=s*.2;
    if(s<0)put(1.35,s*1.2,2.23,.8,.12,1.95,yellow);
    put(1.35,s*1.2,3.46,.81,.12,.46,yellow);
    for(const x of [.963,1.73]){
     put(x,s*1.47,.84,.065,.16,.94,steel);
     put(x,s*1.36,1.86,.054,.055,1.64,cream);
     for(const y of [1.2,2.65])put(x,s*1.29,y,.065,.26,.067,cream)
    }
    for(let i=0;i<3;i++)put(1.34,s*1.47,.44+i*.29,.82,.36,.086,steel);
    put(-2.71,s*1.36,1.74,.048,.048,.98,cream);
    for(let j=0;j<9;j++){
     put(-6.32+j*.86,s*1.36,1.78,.046,.046,.98,cream);
     put(-6.25+j*.81,s*.976,2.24,.028,.032,1.81,rust);
     put(-6.09+j*.81,s*1.001,2.94,.17,.045,.052,iron)
    }
    put(-2.85,1.36*s,2.27,7.02,.055,.06,cream);
    for(let j=0;j<3;j++){
     put(-5.52+j*1.47,s*1.04,3.59,1.37,.13,.57,iron);
     for(let k=-2;k<=2;k++)put(-5.52+j*1.47,s*1.119,3.58+k*.094,1.31,.03,.024,roof)
    }
    for(const x of [-4.58,3.36])put(x,s*.76,.69,3.09,.29,.27,steel);
    put(4.04,s*1.28,2.21,1.74,.06,.068,cream);
    for(const x of [3.35,4.82])put(x,s*1.28,1.75,.064,.064,.98,cream);
    put(4.79,s*.48,2.04,.43,.43,.12,iron,pole).rotation.z=Math.PI/2;
    put(4.86,s*.48,2.04,.31,.31,.09,0xfff1bc,pole).rotation.z=Math.PI/2;
    put(1.64,s*.45,4.37,.29,.29,.72,iron,pole).rotation.z=Math.PI/2;
    const number=signBoard(car,'404',3.39,s*.52,4.025,.77,'#151d25');
    number.rotation.y=Math.PI/2;number.scale.y=2
   }
   door=new T.Group();car.add(door);door.position.set(1.025,1.3,1.336);
   prop(.35,0,.62,.71,.07,1.24,yellow,box,door);
   for(const x of [.04,.66])prop(x,0,1.58,.082,.07,.72,yellow,box,door);
   prop(.35,0,1.91,.71,.08,.09,yellow,box,door);
   vehicleGlass(prop(.35,0,1.56,.56,.035,.63,glass,box,door));
   prop(.53,.075,.91,.058,.08,.23,iron,box,door);
   signBoard(car,'G U L F   •   4 0 4',-2.87,1.042,2.63,5.36,'#9b3323');
   signBoard(car,'404',2.46,1.295,2.25,.93,'#8d301c').scale.y=1.8;
   paintedMetal(car,new Map([[colors[yellow],7],[colors[roof],8],[colors[steel],8]]))
  }else{
   put(0,0,2.45,7.78,2.49,2.64,rust);put(0,0,3.85,7.94,2.63,.19,iron);
   for(const s of [-1,1]){
    for(let i=-7;i<=7;i++)put(i*.53,s*1.25,2.44,.065,.087,2.59,iron);
    put(0,s*1.33,2.43,2.43,.14,2.46,0x79351f);
    for(let i=0;i<8;i++)put(0,s*1.41,1.39+i*.3,2.33,.07,.069,iron);
    put(0,s*1.46,2.48,.12,.09,.83,cream)
   }
   for(let i=-7;i<=7;i++)put(i*.53,0,3.97,.08,2.57,.059,0x785645);
   signBoard(car,'RED LINE',-2.56,1.32,2.98,1.97,'#8d3527').scale.y=1.52
  }
  // Only the train's own wheels turn with it.
  if(parked)axles.length=rolling;
  batchParts(car);return car
 }
 // A retired boxcar on a short, disconnected siding.
 let hopper,woke,saluted,spark,code=false;
 // The clerk's safe in the loft over Stores. The man in the boxcar knows the numbers. A soldier
 // goes up, crouches and dials them, and the toy train inside is his.
 let safe;
 function stockSafe(H,x,z){
  const p=V(x,z,H.up.floor),g=new T.Group(),leaf=new T.Group(),dial=new T.Group(),s=sculpt(404),k=sculpt(405),back=new T.Mesh(box,new T.MeshStandardMaterial({color:0x0b0d0c,roughness:1}));
  g.name='Stores safe';g.position.copy(p);scene.add(g);g.add(back,leaf);leaf.add(dial);
  back.position.set(0,.47,.35);back.scale.set(.5,.68,.02);leaf.position.set(-.28,.47,.385);
  s.box(.28,0,0,.56,.74,.05,0x55695f);for(const y of [-.25,.25])s.rod(0,y,.01,.045,.12,0x8d989a);s.box(.13,0,.04,.05,.22,.04,0xb9c2c2);s.mesh(leaf);
  dial.position.set(.34,.03,.03);k.rod(0,0,0,.2,.03,0x23282a,Math.PI/2);k.rod(0,0,.02,.12,.04,0xb9c2c2,Math.PI/2);k.box(0,.07,.02,.012,.04,.012,0xf3efe0);k.mesh(dial);
  const toy=toyTrainModel();toy.visible=false;toy.position.set(-.02,.14,.4);g.add(toy);for(const c of toy.userData.cars.slice(1))c.visible=false;
  safe={H,p,g,leaf,dial,toy,open:0,opened:false,job:null,spot:V(x,z+.98,p.y)}
 }
 function safeTick(dt){
  safe.g.visible=!!safe.H.shown?.[1];
  safe.open=clamp(safe.open+(safe.opened?dt*1.1:0),0,1);safe.leaf.rotation.y=-1.9*smooth(safe.open);
  const j=safe.job;if(!j)return;
  const {u}=j,t=safe.H.up,there=u.tower?.t===t;
  if(j.at&&u.openCase===j.at)return;
  // Done with one thing. Behind an open door there is one more.
  if(j.at&&(!safe.opened||!safe.toy.visible)||!alive(u)||u.focus||u.forced||u.path.length&&there||!there&&u.mount!==t){safe.job=null;return}
  if(!there||u.tower.state!=='stay'||u.tower.goal||u.tower.walk?.length||safe.opened&&safe.open<1)return;
  if(D(u.p,safe.p)>1.5){safe.job=null;return}
  let turned=0;const hand=V(safe.p.x+.06,safe.p.z+.42,safe.p.y+.5);
  if(safe.opened)stoop(u,hand,()=>{safe.toy.visible=false;winTrain(u)});
  else stoop(u,hand,()=>{
   if(!code){report('knock',safe.p,'',.3);speak(u,'Locked. Somebody around here must know the numbers.',4.5);return}
   safe.opened=safe.toy.visible=true;report('lock',safe.p,'gunner',1.2);report('gate',safe.p,'',.5)
  },code?2.7:.9,left=>{
   const k=(code?3:1)-left/.9;safe.dial.rotation.z=2.5*Math.sin(k*Math.PI);
   if(Math.floor(k)>turned){turned=Math.floor(k);report('click',safe.p)}
  });
  j.at=u.openCase
 }
 function safeAt(x,y){
  if(safe.opened&&!safe.toy.visible||!safe.H.shown?.[1])return false;
  const [i,j]=at(safe.p,.5);return Math.hypot(x-i,y-j)<Math.max(15,.5*height/zoom)
 }
 const safeCrew=()=>{const d=u=>D(u.p,safe.p)+(u.tower?.t===safe.H.up?0:20),free=u=>alive(u)&&!u.tank&&!u.fleeing&&!u.toss&&!u.climb&&!u.stationJob&&!u.openCase&&(!u.tower||u.tower.t===safe.H.up)&&u.role!=='butler';return team().filter(free).sort((a,b)=>d(a)-d(b))[0]};
 function workSafe(){
  if(safe.job)return;
  const u=safeCrew();if(!u)return say('Nobody can reach the safe.');
  storeyOrder(safe.H.up,[u],false,{spot:safe.spot});
  if(u.tower?.t===safe.H.up||u.mount)safe.job={u}
 }
 function siding(){
  const car=site(-34,23.5,7.5,2.52,3.65);
  const put=(x,z,y,w,d,h,c,geo)=>prop(x,z,y,w,d,h,c,geo,car);
  for(let i=-7;i<=7;i++)put(i*.72,0,.05,.2,3,.1,iron);
  put(0,0,.86,7.5,2.55,.22,steel);
  put(0,-1.19,2.25,7.46,.12,2.62,rust);
  put(0,0,3.61,7.64,2.66,.16,iron);
  for(const s of [-1,1]){
   put(0,s*.84,.15,10.6,.1,.12,steel);
   put(s*3.68,0,2.25,.14,2.5,2.62,rust);
   put(s*2.54,1.19,2.25,2.36,.13,2.61,rust);
   for(let j=0;j<6;j++)put(s*(1.4+j*.45),1.27,2.26,.065,.08,2.63,iron);
   for(const x of [-3,-2,2,3]){
    put(x,s*.88,.54,.79,.79,.27,iron,wheelDisk).rotation.x=Math.PI/2;
    put(x,s*1.04,.54,.37,.37,.09,steel,wheelDisk).rotation.x=Math.PI/2
   }
  }
  put(-2.57,1.37,2.2,2.36,.12,2.44,0x714034);
  for(let i=0;i<10;i++)put(-2.57,1.45,1.16+i*.23,2.32,.06,.035,iron);
  put(-1,1.42,3.47,5.8,.1,.08,steel);
  put(0,.86,1.16,.81,.73,.43,0x715236);
  put(0,.86,1.4,.88,.73,.15,0x77734a,rock);
  put(.93,.43,1.22,.65,.6,.62,0xa33e2c,rock);
  put(.91,.45,1.68,.06,.06,1.49,0x916234,pole).rotation.z=-.49;
  put(1.08,.43,1.56,.16,.16,.13,cream,rock);
  paintedMetal(car,new Map([[colors[rust],8]]));batchParts(car);
  const man=ranchHand(-34,24.79,0x71808a,0xb3aba1,'hopper');
  man.root.name='Freight hopper';man.root.position.y=.97;
  hopper=operation.speaker={...man,p:man.root.position,model:man.body,hp:1};
  hopper.root.visible=false;spark=glint(-34,2.3,25.05,4)
 }
 // The hopper sits just inside the open door. A grazing view down the
 // outside of the car must not reveal him through the sliding panels, and
 // nobody makes him out from across the yard.
 function throughDoor(u,p){
  return u.p.z>p.z&&D(u.p,p)<18&&(D(u.p,p)<4.55||u.p.z-p.z>Math.abs(u.p.x-p.x)*.5)&&canSee(u,p)
 }
 function syncSight(squad){
  hopper.root.visible=clearFog||squad.some(u=>throughDoor(u,hopper.p));
 }
 function visit(squad){
  const {p,torso,arms,head,legs,body}=hopper;
  const nearby=squad.some(u=>D(u.p,p)<4.55&&throughDoor(u,p));
  if(woke===undefined&&nearby){
   woke=clock;spark.visible=false;speak(hopper,'All that racket for one train? I was asleep in here.',5.6)
  }
  const t=woke===undefined?0:clock-woke;
  // Up from his seat, a word, then a salute with the second line. No supplies:
  // he is only here to be found.
  const rise=smooth(t/1.1),salute=smooth((t-6)/.55)*(1-smooth((t-9.6)/.7));
  if(t>5.9&&!saluted){saluted=true;speak(hopper,'Give them hell, soldier. And you never saw me.',6)}
  if(t>12.2&&!code){code=true;speak(hopper,'Oh, and the safe upstairs at Stores? Four, zero, four, same as the train. I kept their books for years.',7)}
  hopper.pose(clock,false,'safe');
  const bend=1.5*(1-rise);
  for(const {thigh,knee,ankle} of legs){
   thigh.rotation.x=-bend;knee.rotation.x=bend;ankle.rotation.x=0
  }
  body.position.y=-personJoints.thigh[1]*(1-Math.cos(bend));
  torso.rotation.x+=.6*(1-rise);
  head.rotation.x+=.44*(1-rise)-.11*salute;
  head.rotation.y*=1-salute;
  for(const [i,{arm,elbow,hand}] of arms.entries()){
   const q=i?1:-1;
   // Seated hands rest on the knees. Standing, both arms hang loose at his sides.
   arm.rotation.set(-.41*(1-rise)+.03,0,q*.13);elbow.rotation.set(-.16-1.46*(1-rise),0,-q*.04);hand.rotation.set(-.06,0,0);
   if(!i&&salute){
    const down=V(0,0,-1),upper=new T.Quaternion().setFromUnitVectors(down,new T.Vector3(-.76,.4,.23).normalize());
    const lower=new T.Quaternion().setFromUnitVectors(down,new T.Vector3(.83,.55,.06).normalize());
    arm.quaternion.slerp(upper,salute);
    elbow.quaternion.slerp(upper.invert().multiply(lower),salute);
    hand.rotation.y=Math.PI*salute // Palm down, so the fingers curl the right way.
   }
  }
 }
 function industry(){
  // Boiler feed tower and insulated power lines continue beyond the fence.
  const tower=site(16.5,-37.5,4,4,8);blocks.at(-1).open=true;
  for(const x of [-1.3,1.3])for(const z of [-1.3,1.3]){
   prop(x,z,2.36,.27,.27,4.72,iron,box,tower);
   prop(x,0,2.4,.12,.17,4.76,rust,box,tower).rotation.x=x*.444;
   prop(0,z,2.4,.17,.12,4.76,rust,box,tower).rotation.z=z*.444
  }
  prop(0,0,4.62,3.98,3.98,.19,steel,box,tower);
  prop(0,0,6.38,3.8,3.8,3.4,teal,wheelDisk,tower);
  for(const h of [4.91,5.6,7.18,7.84,8.06])prop(0,0,h,3.91,3.91,.13,steel,wheelDisk,tower);
  prop(0,0,8.72,4.47,4.47,1.38,steel,new T.ConeGeometry(.5,1,28),tower);
  prop(0,0,6.33,3.84,3.84,.72,cream,wheelDisk,tower);
  const label=signBoard(tower,'WATER',0,0,6.33,2.45);
  label.geometry=new T.CylinderGeometry(1.94,1.94,.58,16,1,true,-.64,1.28);
  batchParts(tower);
  const yard=site(0,0);
  for(let i=-3;i<=3;i++){
   const x=13*i-3;
   prop(x,-29.1,2.98,.2,.2,5.96,iron,pole,yard);
   prop(x,-29,5.53,.19,2.84,.17,iron,box,yard);
   for(const s of [-1,1]){
    prop(x,-29+s,5.74,.16,.16,.32,cream,pole,yard);
    if(i<3)for(let j=0;j<6;j++){
     const y=k=>5.86-.73*Math.sin(k*Math.PI/6),a=y(j),b=y(j+1);
     prop(x+(j+.5)*13/6,-29+s,(a+b)/2,Math.hypot(13/6,b-a),.033,.033,steel,box,yard).rotation.z=Math.atan2(b-a,13/6)
    }
   }
  }
  // Keep scattered ballast, weeds and lumber out of the fighting lanes.
  for(let i=0;i<230;i++){
   const x=(i%2?1:-1)*(35+7*Math.abs(Math.sin(23.3*i))),z=39*Math.sin(i*43.5);if(x>34&&z<-7.8&&z>-24.4)continue;
   for(let k=0;k<3;k++)prop(x+.14*k,z,.12,.1,.1,.32+.14*Math.cos(i+k),k?0xa7a14e:0x7d7d3f,leaf,yard).rotation.z=(1-k)*.6;
   prop(x,z+.47,.07,.31,.26,.21,0x8e6943,rock,yard)
  }
  for(const [x,z] of [[-12.6,25],[19,-4],[11.5,-15.4],[-16,-15],[7.4,29.6],[38,-4],[-10,14.6],[25.4,30]])for(let j=0;j<5;j++){
   prop(x,z,.044+.074*j,1.94,.57,.071,j%2?0x96673d:0x70472e,box,yard).rotation.y=.074*Math.sin(j*46)
  }
  batchParts(yard,true)
 }
 // Coal heaps, a loader, fuel tanks and a crane over the main line.
 function coalYard(){
  const s=sculpt(31),g=site(0,0),coal=0x2b2a29;
  for(const [x,z,r,h] of [[-27,-37,3.4,2.4],[-21.5,-37.6,3,2],[-15.6,-37,2.6,1.6]]){
   s.turned(x,z,[[0,r],[h*.3,r*.78],[h*.66,r*.42],[h*.94,r*.14],[h,.001]],coal,15);
   for(let i=0;i<46;i++){const a=s.roll()*6.28,q=r*(.35+.75*s.roll()),y=Math.max(.06,h*(1-q/r));s.geo(rock,x+q*Math.sin(a),y,z+q*Math.cos(a),.18+.24*s.roll(),.16+.16*s.roll(),.2+.2*s.roll(),i%3?0x343230:0x3f3c39,a,a)}
  }
  for(const x of [-30.9,-24.3,-18.5,-12.6]){s.box(x,.75,-37.4,.24,1.5,5.2,0x8c8676);s.box(x,1.52,-37.4,.32,.08,5.3,0xa49d8c)}
  storageTank(s,1.5,-37.6,2.4,4.4,0xb9ad92,{band:0x9b3b27,stair:0});storageTank(s,7.6,-38,2.1,3.8,0xaca38c,{band:0x9b3b27,stair:.4});
  pipeRun(s,[[1.5,.55,-34.7],[7.6,.55,-34.7],[12.5,.55,-34.7],[12.5,2.9,-34.7],[12.5,2.9,-30.6]],.13,0x9a5a3a);
  // Travelling gantry with a chain hoist.
  const steel=0xb8862f,x=-13;
  for(const z of [-23.55,-29.4]){for(const q of [-1,1])s.bar([x+q*1.3,0,z],[x+q*.45,6.1,z],.24,steel);for(const y of [1.6,3.4])s.box(x,y,z,2.4-y*.26,.13,.13,steel);for(const q of [-1.3,1.3])s.box(x+q,.18,z,.7,.36,.5,0x35352f)}
  for(const q of [-.45,.45]){s.box(x+q,6.2,-26.5,.2,.44,7.3,steel);for(let i=0;i<9;i++)s.bar([x-.45,6.2,-29.6+i*.76],[x+.45,6.2,-29.2+i*.76],.07,0x8c6726)}
  s.box(x,6.55,-25.2,1.2,.5,1,0x4a5552);s.bar([x,6.3,-25.2],[x,4.9,-25.2],.05,0x2c2c29);s.box(x,4.8,-25.2,.3,.34,.2,0xb5352a);
  // Buffer stop, relay cabinets and stacked spare sleepers.
  for(const z of [22.75,24.25])s.bar([-28.2,0,z],[-28.2,1.1,z],.2,0x5a4c3c);s.box(-28.35,1,23.5,.28,.34,2.3,0x9b3323);
  for(const [a,b] of [[-34.5,-12]]){s.box(a,.75,b,1.1,1.5,.7,0x7f897f);s.box(a,1.54,b,1.2,.09,.8,0x5f685f);s.box(a,.8,b+.37,.02,1.3,.03,0x4c534d);for(let i=0;i<4;i++)s.box(a-.28,1.2+i*.06,b+.36,.36,.025,.03,0x4c534d)}
  blocks.push({x:-34.5,z:-12,w:1.2,d:.8,h:1.6});
  blocks.push({x:-21.7,z:-37.4,w:19,d:6,h:2},{x:4.4,z:-37.6,w:12,d:6,h:4});
  for(const q of [-1.3,1.3])blocks.push({x:x+q,z:-23.55,w:.6,d:.45,h:3});
  s.mesh(g);
  // Three stock cars wait on the back road.
  for(const at of [-3,24,-33]){const old=railcar(at,false,true);scene.add(old);old.position.set(at,0,-32)}
 }
 function build(){
  industry();
  // Cinder ballast, a loading apron and the scars of old sidings.
  onGround(()=>{
   const patch=(points,c)=>{dc.fillStyle=c;dc.beginPath();for(const [x,z] of points)dc.lineTo(x,z);dc.fill()};
   // Coal dust spreads from the heaps and the fuel stand, and thins out on its own.
   for(const [x,z,r,k] of [[-27,-37,8,.6],[-21,-37.6,8,.6],[-15,-37,7,.55],[-30,-34,6,.35],[-9,-36,6,.35],[4,-36,9,.4],[-18,-30,7,.3]]){
    const g=dc.createRadialGradient(x,z,.5,x,z,r);g.addColorStop(0,'rgba(68,63,54,'+k+')');g.addColorStop(.5,'rgba(76,70,58,'+k*.6+')');g.addColorStop(1,'rgba(90,80,62,0)');
    dc.fillStyle=g;dc.fillRect(x-r,z-r,2*r,2*r)
   }
   // One square-cornered yard slab with a gravel shoulder. The truck court in front of the
   // freight station is part of it, and both roads run into its edge.
   const slab=o=>[[-21-o,-23.7],[41+o,-23.7],[41+o,-8.4+o],[18-o,-8.4+o],[18-o,-11.4+o],[-21-o,-11.4+o]];
   patch(slab(.42),'#a28f70');patch(slab(0),'#706d61');
   dc.fillStyle='#5f5c5266';for(let x=-15;x<41;x+=6)dc.fillRect(x,-23.6,.07,x<18?12.2:15.2);dc.fillRect(-21,-17.6,62,.07);
   for(let i=0;i<330;i++){
    const x=43*Math.sin(11*i),z=-20+8*Math.cos(3*i);
    dc.fillStyle=i%2?'#79472222':'#b89b7226';dc.fillRect(x,z,.41+i%3,.26)
   }
   for(let i=0;i<22000;i++){
    dc.fillStyle=i%2?'#fff2bd26':'#1711122c';
    const z=i%4?rand()*34-28:i%8?rand()*4.6-28.3:rand()*15-43;
    dc.fillRect(rand()*92-46,z,.05+rand()*.18,.09)
   }
   dc.fillStyle='#e1c680';
   for(let i=-3;i<=5;i++)dc.fillRect(i*2.88+1,-15.6,.094,2.6);
   dc.fillRect(-15,-23.55,34,.15);
   dc.translate(1.5,-23.45);dc.transform(1,0,.65,1,0,0);
   for(let j=-17;j<18;j++)dc.fillRect(j*.9,0,.37,.57)
  });
  const track=new T.Group();scene.add(track);
  for(let i=-55;i<=55;i++)prop(i*.75,-26,.053,.22,3.08,.106,iron,box,track);
  // The main line is broken ahead of the engine by the switch.
  for(const side of [-1,1])for(const [a,b] of [[-44.2,gap[0]],[gap[1],44.2]])prop((a+b)/2,-26+side*.85,.128,b-a,.104,.11,railTone,box,track);
  batchParts(track);points=stubSwitch();blocks.push({x:0,z:-27.2,w:88,d:6.2,h:.3,rails:true});
  const spurs=sculpt(6);
  for(const line of routes.slice(-2))layRoute(spurs,{...line,list:line.list.filter(p=>Math.abs(p.x)<42.6)},()=>0);
  spurs.mesh();
  train=new T.Group();scene.add(train);train.position.set(3.66,0,-26);
  railcar(0,true);railcar(-10.93,false);railcar(-19.23,false);train.name="Freight 404";
  for(let i=0;i<12;i++){
   const puff=prop(0,0,0,1,1,1,steel,rock);
   puff.material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0x4d4945});
   puff.castShadow=false;exhaust.push(puff)
  }
  dispatchOffice(-28.5,-5.4);freightHouse();weldingShop(-20,20.4);storesWarehouse(16.5,23);bunkhouse(33.5,22.5);
  coalYard();
  // The signal beyond the switch drops its arm as the rails come across.
  const mast=site(18.3,-23.35),lattice=sculpt(23);
  lattice.box(0,.09,0,.62,.18,.62,0x8f897b);lattice.bar([0,.1,0],[0,4.2,0],.15,0xd9d2c0);lattice.box(0,.75,0,.2,1.1,.2,0x3a3f40);
  for(const q of [-1,1])lattice.bar([q*.15,.2,.16],[q*.15,3.5,.16],.03,0x3a3f40);
  for(let i=0;i<10;i++)lattice.box(0,.4+i*.32,.16,.3,.025,.025,0x3a3f40);
  lattice.geo(sceneryBall,0,4.3,0,.12,.14,.12,0xa8323a);lattice.box(.02,3.55,.16,.34,.3,.1,0x2b2e2f);lattice.mesh(mast);
  arm=new T.Group();arm.position.set(18.3,3.85,-23.2);scene.add(arm);
  const blade=sculpt(24);blade.box(.72,0,0,1.24,.24,.045,0xc63a2c);blade.box(1.08,0,.0,.14,.244,.05,0xf4ead2);blade.box(1.38,0,0,.1,.3,.045,0xc63a2c);blade.box(-.08,0,0,.3,.32,.06,0x2b2e2f);blade.mesh(arm);
  light=prop(18.3,-23.08,3.55,.19,.12,.19,red,ball);
  light.material=new T.MeshBasicMaterial({color:0xff310b});
  deskTable();
  ledger=site(desk.x+.39,desk.z);ledger.scale.setScalar(.72);ledger.position.y=1.07;ledger.rotation.y=.17;
  prop(0,0,0,.36,.46,.04,cream,box,ledger);
  signBoard(ledger,'MANIFEST',0,-.161,.022,.31).rotation.x=-Math.PI/2;
  for(let i=0;i<7;i++)prop(-.022,-.091+i*.039,.022,i%3?.24:.18,.01,.003,steel,box,ledger);
  prop(.112,.155,.024,.058,.05,.004,red,box,ledger);
  blocks.push({x:desk.x,z:desk.z,w:1.35,d:.85,h:1.04},{x:18.3,z:-23.35,w:.5,d:.5,h:4.2},{x:15.8,z:-23.4,w:2.5,d:.8,h:.4});
  for(const [x,z,turn] of [[-6,13,0],[-21,5.2,0],[15,3.4,0],[-6,-3.6,0],[6,-2.4,0],[0,-15.4,0],[12,-17.6,0],[-14,-18,0],[-17.4,-.4,1],[20.6,-4.4,1],[37,-7,0],[5.6,27.6,0],[-13.4,30.4,0],[25.6,-7.4,0],[-32,14,0],[9.6,14.6,1]])fieldProp('sand',x,z,turn);
  for(const [x,z,k] of [[-10.4,3.2,1],[8.4,10.6,1],[8,-9,1],[-10.6,-9,1],[36,14.4,0],[-34,6,0],[16,-13.6,0],[38.7,-22.7,1],[-1,30.4,0],[24,28.4,0],[-13.6,15,0]])fieldProp('crate',x,z,k);
  fieldProp('pickup',7.6,19.4,1);fieldProp('wreck',2.7,2.2);fieldProp('sedan',-18.4,-10,1);fieldProp('van',17.6,16);
  for(const [x,z] of [[-13.4,11],[13,-1.6],[-4.6,-13],[17.6,-10.2],[36.4,4.4],[-24.4,14.2]]){fieldProp('fuel',x,z);fieldProp('drum',x+.83,z)}
  for(const [x,z] of [[-39,4.6],[-38.6,16.4],[-36,35],[-26,36.4],[-20.6,31],[-31,39],[40,14.4],[27.4,16.4],[39.4,32],[27.6,36.6],[-39.4,-3.6],[-36,-16],[39.6,-4],[3.4,39],[14,35.4],[-14.6,38],[-40,28.4],[34,39],[-24.4,29.4],[7,34]])fieldProp('tree',x,z);
  for(const [x,z] of [[-36.4,.4],[38.6,12.8],[25,32],[-17,34.6],[9.6,31.6],[-39,-19],[-36,28.6],[-22,-16.4]])fieldProp('rock',x,z);
  outcrop(40.8,24,4,7,2.4,0x8d7558);outcrop(-41,33,3,5,2.2,0x8d7558);outcrop(20,40,7,3,2.3,0x8d7558);outcrop(-40.4,-10,3,4.4,2.3,0x8d7558);
  siding();stash=medicalSupplies(-31.5,-16.6)
 }

 // A stub switch. The running rails end short of the main line and slide between
 // it and a dead-end spur, pulled by a rod from the hand lever beside the track.
 function stubSwitch(){
  const [from,to]=gap,shift=1.72,n=7,step=(to-from)/n,still=sculpt(17),moving=[],g=new T.Group();scene.add(g);
  const dark=0x2c2f2f,red=0xa8323a,tip=0x34475f;
  // Greased plates under the sliding rails, longest where they travel furthest.
  for(let i=2;i<=n;i++){const x=from+i*step-.12,k=(i/n)**2*shift;for(const q of [-1,1])still.box(x,.112,-26+q*.85-k/2,.34,.012,.34+k,0x4d4a43)}
  // The spur: two short rails curving off to a buffer stop.
  const spur=(x,o)=>-26-shift-1.32*smooth((x-to)/5.4)+o;
  for(let i=0;i<9;i++){
   const a=to+i*.64,b=a+.64;
   for(const q of [-1,1])still.bar([a,.124,spur(a,q*.85)],[b,.124,spur(b,q*.85)],.104,0x77736a);
   still.box(a+.3,.05,spur(a,0),.22,.1,2.9,0x3b3631)
  }
  const end=to+5.6,mid=spur(end,0);
  for(const q of [-1,1]){still.bar([end-.5,.1,mid+q*.7],[end,1.05,mid+q*.7],.18,dark);still.box(end,.56,mid+q*.7,.2,1.1,.2,dark)}
  still.box(end-.04,.98,mid,.26,.36,2.3,0x9b3323);for(const q of [-.75,0,.75])still.box(end-.175,.98,mid+q,.012,.36,.3,0xf1e2bd);
  // Joint chairs hold the rail ends on both sides of the break.
  for(const q of [-1,1]){still.box(to+.13,.1,-26+q*.85,.3,.08,.34,dark);still.box(from-.1,.1,-26+q*.85,.36,.08,.3,dark)}
  // Lever frame: a long plate on a concrete pad, two cheeks and end straps.
  const px=to-.1,pz=-23.32;
  still.box(px,.045,pz,2.5,.09,.86,0x8f897b);still.box(px,.105,pz,2.25,.04,.6,red);
  for(const q of [-1,1]){still.box(px,.145,pz+q*.25,2.2,.05,.07,red);still.box(px,.3,pz+q*.13,.34,.36,.05,red);still.box(px,.5,pz+q*.13,.18,.1,.05,red);for(const e of [-1,1])still.geo(sceneryRod,px+e*.85,.16,pz+q*.19,.09,.07,.09,dark);still.box(px+q*.86,.22,pz,.2,.2,.24,red)}
  still.geo(sceneryRod,px,.42,pz,.1,.42,.1,dark,Math.PI/2);
  // Grating where the rod dips under the walkway edge.
  for(let i=0;i<9;i++)still.box(px-.32+i*.08,.1,-24.2,.025,.03,.62,dark);
  still.mesh(g);
  const lever=new T.Group();lever.name='Switch lever';lever.position.set(px,.42,pz);scene.add(lever);
  const l=sculpt(18);
  l.box(0,.08,0,.15,.26,.13,red);l.bar([0,.1,0],[0,.92,0],.062,red);l.bar([0,.9,0],[0,1.16,0],.07,tip);
  // The counterweight hangs off the far side and drops across dead center.
  l.bar([0,.06,.0],[-.44,.24,0],.075,red);l.geo(wheelDisk,-.5,.265,0,.36,.12,.36,red,Math.PI/2);l.geo(wheelDisk,-.5,.265,.063,.3,.012,.3,0xe9e2d2,Math.PI/2);l.bar([-.64,.33,0],[-.78,.39,0],.06,red);
  l.mesh(lever);
  const grip=prop(0,0,1.04,.05,.05,.2,tip,pole,lever);
  // Rails, tie bars and the pull rod all follow the same throw.
  for(const q of [-1,1])for(let i=0;i<n;i++){const m=prop(0,0,.128,step+.03,.104,.11,0xa39f93,box,scene);m.name='Switch rail';moving.push({m,i,o:q*.85})}
  const ties=[.55,.86].map(k=>{const m=prop(0,0,.075,.07,1.76,.05,red,box,scene);return {m,k}});
  const rod=prop(0,0,.09,.06,1,.05,red,box,scene),crank=prop(px,pz-.36,.2,.07,.3,.07,red,box,scene);
  const bend=k=>-shift*k*k;
  const set=t=>{
   points.t=t;const off=1-t;
   for(const {m,i,o} of moving){
    const a=bend(i/n)*off,b=bend((i+1)/n)*off;
    m.position.set(from+(i+.5)*step,.128,-26+o+(a+b)/2);m.rotation.y=Math.atan2(a-b,step)
   }
   for(const {m,k} of ties)m.position.set(from+k*(to-from),.075,-26+bend(k)*off);
   const near=-26+bend(.93)*off+.85,far=pz-.5+.2*(t-.5);
   rod.position.set(px-.28,.085,(near+far)/2);rod.scale.z=far-near;
   crank.position.set(px-.14,.17,pz-.42+.2*(t-.5));crank.rotation.y=.9-1.1*t;
   // Over from one stop to the other, through the vertical.
   lever.rotation.z=.62-1.24*t
  };
  points={set,grip,lever,t:0,x:px,z:pz};set(0);
  jobs[0].grip=grip;
  return points
 }
 // The sheet goes back on the desk if whoever took it is called away.
 function layLedger(){
  scene.add(ledger);ledger.position.set(desk.x+.39,1.07,desk.z);ledger.rotation.set(0,.17,0);ledger.scale.setScalar(.72);ledger.visible=true
 }
 function deploy(){
  for(const [role,x,z] of [['commander',-10.6,38.6],['gunner',-8.6,39.4],['medic',-13.4,40.8],['scout',-11.4,41],['rifle',-8.6,37.2],['rifle',-12.6,38.2]])fieldUnit(role,x,z);
  for(const [x,z] of [[-26,-1.4],[-20.4,-1],[21.4,-21.4],[33,-9.8],[-13,-20],[11,-20],[37,-9]])fieldUnit('rifle',x,z,true).post=true;
  const gun=fieldUnit('gunner',0,-16.7,true);gun.post=gun.watch=true;
  patrolUnit(fieldUnit('rifle',-7,-2,true),[[-21,1],[-10,-2.4],[.6,-1.6],[-7,-2]]);
  patrolUnit(fieldUnit('rifle',12,1,true),[[19,3],[29,8],[12,1]]);
  for(const x of [34,35.6])patrolUnit(fieldUnit('rifle',x,-5,true),[[x,-7],[x-2,5],[x-3,15]]);
  if(onHard()){dugIn(-35.4,-7.4,.5);for(const [x,z] of [[-34,-19.4],[-27,-19.8]])fieldUnit('rifle',x,z,true,.7).post=true}
  jobs.forEach((j,i)=>{j.zone=fieldZone(j.x,j.z,2);j.zone.visible=i<2});
  speak(ridge.hero,'They set the switch ahead of Train 404 for a dead-end spur. Throw it back, and get that manifest.',5)
 }
 function seize(j,u){
  j.done=true;j.zone.visible=false;sound(750,.055,.37);
  if(j===jobs[2]){
   departure=clock;operation.cinematic=true;
   startPoint=u.p.clone();viewStart={p:focus.clone(),angle,zoom,tilt:cameraRise};
   clearFog=true;viewMove=wheelGoal=null;
   takeControl(u);u.watch=false;u.slot=u.focus=u.aware=null;u.path=[];
   for(const v of units)v.circle.visible=false;
   return
  }
  if(j===jobs[1])ledger.parent?.remove(ledger);
  if(jobs[0].done&&jobs[1].done){
   jobs[2].zone.visible=true;
   platformRaid=clock+3;
   say('Incoming! SSF reinforcements from the '+(raidSide<0?'west':'east')+'!')
   speak(u,'Dispatch cleared us. Get the Commander to the cab!',5)
  }else{
   raidAt=clock+5;raidSide=Math.sign(j.x);
   speak(u,j===jobs[0]?'The line is open. We need the paperwork!':'Manifest secure. Now open the line!',4);
   say('Incoming! SSF patrol on the '+(raidSide<0?'west':'east')+' service road!')
  }
 }
 function boarding(dt,follow=true){
  const u=ridge.hero,t=clock-departure,roll=Math.max(0,t-2.45),travel=.87*roll*roll;
  const k=smooth(t/1.65),rise=smooth((t-1.32)/.86);
  door.rotation.y=-1.66*(smooth((t-.58)/.76)-smooth((t-2.83)/.57));
  const enter=smooth((t-2)/.93),turn=smooth((t-2.63)/.81);
  u.p.lerpVectors(startPoint,V(5,-24.35),k);
  u.p.y=rise*1.29;u.p.z-=rise*.47+enter*1.22;u.p.x+=travel-turn*.98;
  // They walk facing the way they go, then turn to the ladder at the door.
  const way=V(5,-24.35).sub(startPoint),far=Math.hypot(way.x,way.z),square=Math.max(smooth((t-1.15)/.45),1-smooth((far-.3)/.5)),climb=Math.PI-.59+turn*Math.PI/2,head=Math.atan2(way.x,way.z);
  u.root.rotation.y=head+wrap(climb-head)*square;u.step=(u.step+(t<1.65?(smooth(t/1.65)-smooth((t-dt)/1.65))*far/strideLength(u,far/1.1):dt*1.1))%1;
  pose(u,null,t<3.44,dt);u.carbine.visible=t<1.48;u.root.visible=true;
  if(t>=1.6&&t-dt<1.6)report('train');
  train.position.x=3.66+travel;
  if(!follow)return;
  const pan=smooth(t/1.6),wide=smooth(roll/4.7);
  focus.lerpVectors(viewStart.p,V(5+travel*.37,-25.42,1.51),pan);
  angle=goalAngle=viewStart.angle+wrap(.64-viewStart.angle)*pan-wide*.98;
  cameraRise=viewStart.tilt+(17-viewStart.tilt)*pan+9*wide;
  zoom=viewStart.zoom+(7.4-viewStart.zoom)*pan+8*wide;camera();
  if(t>=7.65)fieldWin('Freight 404 recovered')
 }
 // Break it loose, haul it up to the vertical, then the weight carries it over.
 const heave=t=>clamp(.12*smooth((t-.55)/.4)+.38*smooth((t-.9)/.75)+.5*clamp((t-1.6)/.6,0,1)**2,0,1);
 function diesel(time){
  for(const a of axles)a.rotation.z=-train.position.x/a.userData.radius;
  // Lever, rod, rails and signal share one throw. Let go early and it falls back.
  const j=jobs[0],goal=j.done?1:j.worker?heave(j.time):0;
  if(goal!==points.t){
   points.set(goal>points.t?goal:Math.max(goal,points.t-.05));
   arm.rotation.z=-.82*smooth((points.t-.35)/.65);light.material.color.setHex(points.t>.98?0x49ff63:0xff310b)
  }
  for(let i=0;i<exhaust.length;i++){
   const m=exhaust[i],t=(time*.55+i/exhaust.length)%1;
   m.position.set(train.position.x-1.65-t*(1.25+(departure?Math.max(0,clock-departure-2.45)*2.4:0)),4.09+2.73*t,-26+.22*Math.sin(4*t+i));
   m.scale.setScalar(.23+t*.97);m.material.opacity=.41*(1-t)
  }
 }
 function intro(){
  const stop=train.position.x;
  cutaway(5.4,(t,prev)=>{
   const remaining=Math.max(0,1-t/4.55);
   train.position.x=stop-42*remaining*remaining;
   diesel(t);
   focus.set(train.position.x+2.4-3.1*smooth(t/5),1.93,-25.8);
   angle=goalAngle=1.06-.61*smooth(t/5.4);cameraRise=14+8*smooth(t/5);
   zoom=8.7+3.4*smooth(t/5);
   if(prev<.45&&t>=.45)report('train')
  },()=>{
   train.position.x=stop;diesel(0);focus.copy(ridge.hero.p);angle=goalAngle=0;
   zoom=22;cameraRise=46;camera()
  })
 }
 function workPose(u,remember){
  const j=u.stationJob,t=j.time,axis=X.clone().applyQuaternion(u.root.quaternion);
  const lean=a=>swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(axis,a));
  u.model.position.y=0;
  if(j===jobs[0]){
   // Both hands on the lever, shoulders following it from one stop to the other.
   const k=smooth(t/.45)*(1-smooth((t-2.4)/.4)),side=1-2*points.t,effort=k*(1-Math.abs(side));
   u.carbine.visible=k<.05;
   lean(.3*k+.12*effort);
   swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(Y,.42*side*k));
   for(const q of ['L','R'])swivel(remember(u.bones['thigh.'+q]),new T.Quaternion().setFromAxisAngle(axis,-.1*k));
   u.model.position.x=0;
   const hand=worldPos(j.grip);
   reachLeft(u,remember,hand.clone().addScaledVector(Y,-.13),k,undefined,'L');
   reachLeft(u,remember,hand,k,V(-.8,0,-1),'R');return
  }
  // Lean in, pinch the sheet's near edge, bring it up to read, then slide it
  // into the chest pocket. The paper rides the hand from the first touch.
  const lift=smooth((t-.62)/.6),stow=smooth((t-1.5)/.55),done=smooth((t-2.2)/.4),k=smooth(t/.5)*(1-done);
  u.carbine.visible=t<.12;lean(.42*smooth(t/.5)*(1-lift)+.06*k);
  swivel(remember(u.bones.neck),new T.Quaternion().setFromAxisAngle(axis,.32*k*(1-.4*stow)));
  const side=V(1,0).applyQuaternion(u.root.quaternion),ahead=V(0,1).applyQuaternion(u.root.quaternion),spot=(s,a,h)=>u.p.clone().addScaledVector(side,s).addScaledVector(ahead,a).setY(u.p.y+h);
  const edge=V(desk.x+.39,desk.z,1.1).addScaledVector(ahead,-.13),read=spot(-.1,.4,1.32),pocket=spot(-.13,.2,1.24);
  reachLeft(u,remember,edge.lerp(read,lift).lerp(pocket,stow),k,V(-.8,0,-1),'R');
  const hand=remember(u.bones['hand.R']),roll=new T.Quaternion().setFromAxisAngle(axis,-.5*lift-.45*stow).multiply(new T.Quaternion().setFromAxisAngle(ahead,.35*lift));
  swivel(hand,roll);hand.updateMatrixWorld(true);
  if(t<.56||ledger.parent!==scene&&ledger.parent!==hand)return;
  if(ledger.parent===scene){hand.attach(ledger);ledger.fit=ledger.scale.x;ledger.from=ledger.position.clone();return}
  // Settle between thumb and fingers, then sink out of sight behind the flap.
  ledger.position.copy(ledger.from).multiplyScalar(1-.35*lift);
  ledger.visible=t<2.12;if(stow>.35)ledger.scale.setScalar(ledger.fit*(1-.55*smooth((stow-.35)/.65)))
 }
 function tick(dt){
  if(departure)boarding(dt);
  diesel(clock);
  if(departure)return;
  if(platformRaid&&clock>=platformRaid){
   platformRaid=0;
   raidFrom(raidSide<0?-41:41.4,raidSide<0?-21.4:-7.4,[[3,-21.2],[7,-21.4]])
  }
  if(raidAt&&clock>=raidAt){
   raidAt=0;
   for(let i=0;i<3;i++){
    const z=(raidSide<0?9.8:6.4)+i*1.2;
    const guard=fieldUnit('rifle',raidSide*41,z,true,-raidSide*Math.PI/2);
    patrolUnit(guard,[[raidSide*33,raidSide<0?9:6],[raidSide*25,raidSide<0?4:-8.4],[0,-5]],false)
   }
  }
  const squad=team();
  visit(squad);safeTick(dt);stash();stationView(squad,dt);
  for(const j of jobs){
   if(!j.zone.visible)continue;
   const contested=units.some(v=>v.enemy&&alive(v)&&D(v.p,j)<3);
   const eligible=v=>v.skipJob!==j&&alive(v)&&!v.tank&&!v.toss&&!v.climb&&!v.reload&&!v.fleeing&&D(v.p,j)<2;
   const board=j===jobs[2];
   for(const v of squad)if(v.skipJob===j&&(!busyElsewhere(v)||D(v.p,j)>2))v.skipJob=null;
   if(j.worker&&(!eligible(j.worker)||contested||busyElsewhere(j.worker))){
    if(busyElsewhere(j.worker))j.worker.skipJob=j;
    j.worker.carbine.visible=true;j.worker.stationJob=null;j.worker=null;j.time=0;
    j.heard=0;if(j===jobs[1]){layLedger()}
   }
   const u=j.worker||squad.find(v=>eligible(v)&&!v.focus&&!v.forced&&staysIn(v,j,2)&&(!board||v===ridge.hero));
   j.blocked=u&&contested;
   if(!u||contested)continue;
   if(!board){
    if(!j.worker){
     takeControl(u);u.slot=u.focus=null;u.path=[];u.watch=false;
     j.worker=u;u.stationJob=j;j.dock=j===jobs[0]?V(points.x,points.z+.72):V(desk.x+1.06,j.z);j.yaw=j===jobs[0]?Math.PI-.42:undefined
    }
    if(D(u.p,j.dock)>.04)continue;
    if(j===jobs[0]){
     if(Math.abs(wrap(u.root.rotation.y-j.yaw))>.12&&!j.time)continue;
     for(const [at,kind,gain] of [[.55,'latch',1],[1.05,'span',.8],[2.2,'gate',1.2]])if(j.time>=at&&!(j.heard>=at)){j.heard=at;report(kind==='latch'?'lock':kind,V(points.x,points.z),kind==='latch'?'gunner':'',gain)}
    }
   }
   j.time+=dt;
   if(j.time>=j.seconds){
    if(!board){u.carbine.visible=true;u.stationJob=null;j.worker=null}
    seize(j,u)
   }
  }
 }
 function goal(){
  if(departure)return 'Train 404 departing.';
  if(jobs[2].zone.visible)return 'The Commander can board Train 404 from the ring on the platform.';
  return (jobs[0].done?'Get the manifest from the dispatch desk in the west.':jobs[1].done?'Throw the switch ahead of the engine so Train 404 can leave.':'Throw the switch ahead of the engine and get the manifest from the dispatch desk, in either order.')+(raidAt?' Patrol inbound in '+Math.ceil(raidAt-clock)+' s.':'')
 }
 function markers(){
  const points=jobs.filter(j=>j.zone.visible).map(j=>[j.x,j.z,j.blocked?'CONTESTED':j.name+'']);
  if(raidAt)points.push([raidSide*41,8,'INCOMING  !','#ff4832',true]);
  if(platformRaid)points.push([raidSide*41,raidSide<0?-21:-7.4,'INCOMING  !','#ff4832',true]);
  return points
 }
 const deeds=['throw the switch','take the manifest','board Train 404'];
 const tasks=()=>departure?[]:jobs.filter(j=>j.zone?.visible).map(j=>({x:j.x,z:j.z,r:2,guarded:true,act:deeds[jobs.indexOf(j)],
  dock:j===jobs[0]?V(points.x,points.z+.72):j===jobs[1]?V(desk.x+1.06,j.z):null,...(j===jobs[2]&&{who:u=>u===ridge.hero,need:'the Commander'})}));
 function objectives(){
  return {main:[['Throw the switch ahead of Train 404',jobs[0].done],['Secure the manifest',jobs[1].done],
   jobs[0].done&&jobs[1].done&&['Board Train 404 with the Commander',jobs[2].done]],
   optional:[['Collect medical supplies by the west fence',stash.collected],code&&['Open the safe upstairs at Stores, 4-0-4',safe.opened]]}
 }
 return {epilogue:dt=>{if(!departure)return;if(train.position.x<150)boarding(dt,false);else train.visible=ridge.hero.root.visible=false;diesel(clock)},syncSight,eggFound:()=>Number(woke!==undefined)+Number(safe.opened),eggTotal:2,gateAt:safeAt,toggleGate:workSafe,gateSpot:()=>safe.spot,gateLabel:()=>(leftOrders?'Click':'Right-click')+' to '+(safe.opened?'take the train':code?'dial 4-0-4':'try the safe'),get penEntry(){return safe.p},work:workAtStation,workPose,objectives,tasks,railcar,title:'Dead Freight',brief:'The SSF loaded our stolen supplies onto Train 404. Take them back. Take both yard controls and escort the Commander to the cab.',ground:0x8c7d5d,edge:0x6f6250,region:'badlands',stone:0x8d7558,tree:['mesquite','oak'],routes,height:dockHeight,rise:dock.h,paved:(x,z)=>x>-21.6&&x<41.6&&z<(x>17.4?-7.8:-10.8)||z<-24,clearEdge:(x,z)=>Math.abs(z+26)<5,build,deploy,intro,tick,goal,markers}
}

