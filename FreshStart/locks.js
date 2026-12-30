'use strict';
// Twin Falls. A lift bridge stands open over a bending canal. Its counterweights
// sit in flooded pits, a pair on each side. One pump drains each pair, and the
// span cannot come down until all four are dry.
function locksMission(){
 const spray=[],deck=1.5,bend=x=>x<0?-7*smooth((-x-7)/27):6*smooth((x-7)/26)+5*smooth((x-48)/20)-9*smooth((x-68)/24)+11*smooth((x-94)/24);
 const ramp=z=>deck*smooth((15.6-Math.abs(z))/9.4);
 const pumps=[{x:-19,z:bend(-19)+8.6},{x:25,z:bend(25)+8.6}];
 const north=routeLine([[0,-15],[0,-22],[3,-33],[7,-46],[10,-70],[-4,-95],[-8,-118]],6,'asphalt');north.open=true;
 const water=twinFallsWater(bend,[north]),routes=[
  routeLine([[8,118],[2,84],[-5,62],[-3,45],[0,32],[0,15]],6,'asphalt'),north,
  routeLine([[-19,4.4],[-19,8],[-18.7,11.6],[-15.6,15.4],[-9,18.4],[0,20.6],[13,21],[25,21.4],[34,27.6],[42,37],[52,50],[74,72],[112,98]],4.4,'gravel'),
  routeLine([[1,-24],[12,-21.6],[24,-19.6],[35,-20.6],[46,-24],[72,-18],[118,-26]],4.6,'gravel'),
  // Service road, with a yard at the office door.
  routeLine([[-2,-20.6],[-8,-21.4],[-13.6,-23.4],[-14.4,-27.4]],3.8,'gravel'),
  ...water.routes
 ];
 let controls,exit,cache,span,gate,escort,opened=0,passed=false,leaving=0,working=false,mended=false,puff=0;
 const valves=[],weights=[],cables=[],pits=[];
 function yards(){
  onGround(()=>{
   // Damp sand under the river's edge, for the map view.
   for(const [depth,color] of [[5.6,'#c9a870'],[3.8,'#438987'],[2.4,'#2b7280']]){
    dc.fillStyle=color;dc.beginPath();
    for(const q of [-1,1])for(let i=0;i<=184;i++){const x=q*(i*.5-46);dc.lineTo(x,bend(x)+q*depth*Math.hypot(1,bend(x+.5)-bend(x-.5)))}
    dc.closePath();dc.fill()
   }
   // Worn concrete around the pumps.
   for(const [x,z,w,d] of [[-19,pumps[0].z-2.4,9,5],[25,pumps[1].z-2.4,9,5]]){
    dc.fillStyle='#a29a86';dc.beginPath();dc.ellipse(x,z,w/2,d/2,0,0,7);dc.fill();
    for(let i=0;i<500;i++){dc.fillStyle=i%2?'#fff0c422':'#29221b26';dc.fillRect(x+(rand()-.5)*w*.8,z+(rand()-.5)*d*.8,.3*rand(),.09)}
   }
   // The service track turns in and stops at the concrete by the west pump.
   for(let i=0;i<600;i++){const a=rand()*7,k=Math.sqrt(rand());dc.fillStyle=i%2?'#ffe9c12c':'#3b281c30';dc.fillRect(-19+2.6*k*Math.cos(a),pumps[0].z+1.3+1.5*k*Math.sin(a),.08+.2*rand(),.07)}
   // Paved lot for the water office: a drive off the north road, a curb, five
   // bays facing the building and a walk to the door.
   const lot={x:15.4,z:-27.6,w:11,d:5.6},tar='#5b5a57';
   dc.fillStyle='#b3a58c';dc.fillRect(lot.x-lot.w/2-.25,lot.z-lot.d/2-.25,lot.w+.5,lot.d+.5);
   dc.fillStyle=tar;dc.fillRect(lot.x-lot.w/2,lot.z-lot.d/2,lot.w,lot.d);
   // The drive stops at the slanting edge of the gravel road.
   dc.beginPath();dc.moveTo(lot.x-1.9,lot.z+lot.d/2-.1);dc.lineTo(lot.x+1.9,lot.z+lot.d/2-.1);dc.lineTo(lot.x+1.9,-22.7);dc.lineTo(lot.x-1.9,-23.5);dc.fill();
   for(let i=0;i<900;i++){dc.fillStyle=i%2?'#ffffff12':'#1a181618';dc.fillRect(lot.x+(rand()-.5)*(lot.w-.3),lot.z+(rand()-.5)*(lot.d-.2),.06+.16*rand(),.06)}
   dc.fillStyle='#efe6cc';for(let i=0;i<=5;i++)dc.fillRect(lot.x-lot.w/2+.35+i*(lot.w-.8)/5,lot.z-lot.d/2+.2,.1,2.9);
   dc.fillStyle='#c4b7a0';dc.fillRect(lot.x-4.6,lot.z-lot.d/2-1.35,9.2,1.1);
   // Gravel apron with marked bays in front of the service office.
   dc.fillStyle='#b58b59';dc.beginPath();dc.roundRect?.(-19.2,-31.2,10,5.4,1);dc.fill();dc.fillStyle='#a8784f';dc.beginPath();dc.roundRect?.(-18.8,-30.9,9.2,4.8,.8);dc.fill();
   for(let i=0;i<900;i++){dc.fillStyle=i%2?'#ffe9c12c':'#3b281c30';dc.fillRect(-18.8+rand()*9,-30.9+rand()*4.6,.08+.2*rand(),.07)}
   dc.fillStyle='#efe6cc';for(let i=0;i<4;i++)dc.fillRect(-18.4+i*2.7,-30.8,.11,2.9)
  })
 }
 // Two braced towers carry the sheaves, cables and counterweights.
 function liftBridge(){
  const steel=0x56707a,dark=0x3d5159,pale=0x9d957f,s=sculpt(41),g=site(0,0);
  for(const f of [-1,1]){
   // Raised approach between retaining walls, with curbs and guard rails.
   for(let i=0;i<14;i++){
    const a=f*(5.5+i*.72),b=f*(5.5+(i+1)*.72),ya=ramp(a)+.01,yb=ramp(b)+.01,strip=(x0,x1,c,h=0)=>{const p=[new T.Vector3(x0,ya+h,a),new T.Vector3(x0,yb+h,b),new T.Vector3(x1,yb+h,b),new T.Vector3(x1,ya+h,a)];f>0?s.quad(...p,c):s.quad(...p.reverse(),c)};
    strip(-3.5,3.5,i%2?0x5b5a58:0x575654);if(i%3<2)strip(-.06,.06,0xefda92,.012);for(const q of [-1,1])strip(q*1.75-.1,q*1.75+.1,0x4f4c48,.008);
    for(const q of [-1,1]){
     const y=(ya+yb)/2;s.box(q*3.72,y/2+.06,(a+b)/2,.46,y+.32,.74,i%2?pale:0xa69e88);s.box(q*3.72,y+.25,(a+b)/2,.54,.08,.75,0xb9b19b);
     if(y>.35){if(i%2)s.box(q*3.72,y+.6,a,.09,.66,.09,dark);for(const h of [.62,.9])s.bar([q*3.72,ya+h,a],[q*3.72,yb+h,b],.06,0xd6a63d)}
    }
   }
   for(let i=0;i<5;i++){const z=f*(6.4+i*2);for(const q of [-1,1])blocks.push({x:q*3.8,z,w:.6,d:2,h:ramp(z)+.35})}
   s.box(0,.62,f*5.55,7.6,1.24,.5,pale);
   // Towers.
   const top=10.2;
   for(const q of [-1,1]){
    const legs=[f*5.95,f*8.05];blocks.push({x:q*4.5,z:f*7,w:.9,d:2.7,h:top});
    for(const z of legs){s.box(q*4.5,.35,z,.95,.7,.95,pale);s.box(q*4.5,top/2,z,.34,top,.34,steel);s.box(q*4.5+q*.2,top/2,z,.05,top,.44,dark)}
    for(let y=1.1;y<top-1;y+=1.8){s.bar([q*4.5,y,legs[0]],[q*4.5,y+1.8,legs[1]],.12,steel);s.bar([q*4.5,y,legs[1]],[q*4.5,y+1.8,legs[0]],.12,steel);s.box(q*4.5,y,f*7,.2,.16,2.1,dark)}
    // Outrigger and grooved sheave above each weight.
    s.box(q*5.5,top+.1,f*7,2.9,.26,.3,steel);s.bar([q*4.6,top-1.5,f*7],[q*6.6,top,f*7],.14,steel);
    for(const x of [4.35,6.35])for(const w of [[.72,.2,dark],[.88,.06,0x8a8f88]])for(const o of w[2]===dark?[0]:[-.13,.13])s.rod(q*x,top+.55,f*7+o,w[0]*1.1,w[1],w[2],Math.PI/2);
    for(let y=.6;y<top;y+=.42)s.box(q*4.5,y,f*8.3,.42,.045,.05,0xd6a63d);for(const x of [-.22,.22])s.bar([q*4.5+x,.3,f*8.3],[q*4.5+x,top+.7,f*8.3],.05,0xd6a63d);
    // A concrete counterweight pit, with its level showing against the rim.
    const px=q*6.35,pz=f*7;blocks.push({x:px,z:pz,w:2.5,d:2.5,h:.95});
    for(const [a,b,w,d] of [[0,1.15,2.5,.24],[0,-1.15,2.5,.24],[1.13,0,.24,2.1],[-1.13,0,.24,2.1]]){s.box(px+a,.47,pz+b,w,.94,d,pale);s.box(px+a,.97,pz+b,w+.06,.07,d+.06,0xb9b19b)}
    const pool=prop(px,pz,.8,2.05,2.05,.03,0x35838b,box);pool.material=new T.MeshStandardMaterial({color:0x35838b,roughness:.35});pool.castShadow=false;pits.push(pool);
    const mass=site(px,pz),m=sculpt(5);m.box(0,.9,0,1.5,1.8,1.5,0x8a8475);for(const y of [.25,.9,1.55])m.box(0,y,0,1.58,.1,1.58,dark);for(const z of [-.4,.4])m.box(0,1.9,z,.12,.3,.12,dark);m.mesh(mass);weights.push(mass);
    for(const x of [4.35,6.35]){const rope=prop(q*(x+(x>5?.33:-.33)*0),f*7,1,.05,.05,1,0x24282a,box);cables.push({rope,weight:x>5})}
   }
   for(const y of [top-.3,top+.25])for(const z of [5.95,8.05])s.box(0,y,f*z,9.3,.22,.26,steel);
   for(let i=0;i<6;i++){const x=-4.5+i*1.5;s.bar([x,top-.3,f*8.05],[x+1.5,top+.25,f*8.05],.1,dark);s.bar([x,top+.25,f*5.95],[x+1.5,top+.25,f*8.05],.08,dark)}
   for(const q of [-1,1]){s.bar([q*4.4,top-1.7,f*5.95],[q*2.9,top-.35,f*5.95],.16,steel);s.box(q*4.5,top+1.05,f*8.05,.16,.22,.16,0xb5352a)}
  }
  // Winch cabin on the south tower.
  s.box(0,top0()+.25,7,3.4,.16,2.6,dark);s.box(0,top0()+1.1,7,2.8,1.6,2.1,0xb9ad8d);s.box(0,top0()+2,7,3.1,.16,2.5,0x5d4a43);
  for(const x of [-.8,0,.8])s.box(x,top0()+1.25,8.07,.6,.7,.05,0x2f4650);for(const z of [-.5,.5])for(const q of [-1,1])s.box(q*1.42,top0()+1.25,7+z,.05,.7,.7,0x2f4650);
  s.mesh(g);
  function top0(){return 10.2}
  // The moving span: a pony truss with stringers and a timber deck.
  span=site(0,0);const t=sculpt(43),L=5.35;
  t.box(0,-.16,0,7,.2,L*2,0x3a3f40);for(let i=0;i<34;i++)t.box(0,-.03,-L+.16+i*.315,6.9,.08,.3,[0x8a6847,0x7a5a3c,0x937050][i%3]);
  for(let i=0;i<=6;i++)t.box(0,-.42,-L+i*L/3,7.5,.34,.2,steel);for(const x of [-2,0,2])t.box(x,-.36,0,.2,.24,L*2,dark);
  for(const q of [-1,1]){
   const x=q*3.72,n=6,at=i=>-L+i*2*L/n,h=1.9;
   t.box(x,-.1,0,.3,.36,L*2+.1,steel);t.box(x,h,0,.28,.26,at(5)-at(1)+.3,steel);
   t.bar([x,0,at(0)],[x,h,at(1)],.26,steel);t.bar([x,0,at(6)],[x,h,at(5)],.26,steel);
   for(let i=1;i<6;i++){t.box(x,h/2,at(i),.18,h,.2,steel);if(i<5)t.bar(i<3?[x,h,at(i)]:[x,0,at(i)],i<3?[x,0,at(i+1)]:[x,h,at(i+1)],.13,steel);t.box(x-q*.12,.02,at(i),.06,.5,.6,dark);t.box(x-q*.12,h-.02,at(i),.06,.42,.5,dark)}
   for(const y of [.45,.85])t.box(x-q*.2,y,0,.06,.07,L*2,0xd6a63d);
   for(let i=0;i<12;i++)t.box(q*3.36,.03,-L+.45+i*.89,.16,.09,.44,i%2?0xd6a63d:0x23282a);
   for(const f of [-1,1])t.box(x+q*.5,.2,f*5.1,1.2,.3,.5,dark)
  }
  for(const f of [-1,1])for(let i=0;i<9;i++)t.box(-3.2+i*.8,-.12,f*(L+.03),.4,.24,.05,i%2?0xe2aa34:0x23282a);
  t.mesh(span);
  gate={x:0,z:0,w:7.4,d:10.8,h:.1};blocks.push(gate)
 }
 function setSpan(k){
  const lift=6.3*(1-k);span.position.y=deck-.02+lift;
  for(const m of weights)m.position.y=.12+6.3*k;
  for(const {rope,weight} of cables){
   const low=weight?2+6.3*k:deck+lift+.3,high=10.8;
   rope.scale.y=high-low;rope.position.y=(high+low)/2
  }
 }
 function pumpHouse({x,z},label,yaw,color){
  const g=site(x,z-2.5,4,2.1,2.1),s=sculpt(x*3);
  s.box(0,.06,0,5,.12,3,0x9d9585);pumpSet(s,-.95,-.45,0,color,.82);pumpSet(s,1.05,.35,Math.PI,color,.82);
  // Suction and discharge pipes run over the quay to the water.
  for(const u of [-1.6,0,1.6])pipeRun(s,[[u,1.05,-.4],[u,1.05,-1.7],[u,.78,-2.9],[u,.78,-4.1],[u,.42,-4.6]],.16,0x8c4a34);
  for(const u of [-2.3,2.3]){s.box(u,1.15,-1.2,.1,2.3,.1,0x5a5850);s.box(u,1.15,1.1,.1,2.3,.1,0x5a5850)}
  s.box(0,2.36,-.05,5.1,.1,2.9,0x5c6a66,-.07);for(let i=0;i<11;i++)s.box(-2.45+i*.49,2.43,-.05,.06,.06,2.9,0x6c7a75,-.07);
  s.box(0,1.15,1.2,.9,1.1,.3,0x4d5553);for(let i=0;i<3;i++)s.box(-.25+i*.25,1.45,1.37,.13,.13,.04,[0xf2ead2,0xf2ead2,0x5ea06a][i]);
  s.bar([0,1.14,1.3],[0,1.14,1.5],.08,0x5a5850);
  s.mesh(g);
  // The valve is its own part, so the operator can haul it round.
  const valve=new T.Group(),w=sculpt(2);valve.position.set(0,1.14,1.5);g.add(valve);handwheel(w,0,0,0,.3,0xb5352a);w.bar([0,0,0],[0,0,.05],.09,0xe2aa34);w.mesh(valve);
  valves.push(valve);signBoard(g,label,0,1.44,2.24,2.5);
  for(const u of [-1.6,0,1.6])for(let k=0;k<7;k++){
   const m=prop(0,0,0,.14,.32,.055,k%3?0x94d1cb:0xc8efe1,rock);
   m.castShadow=false;spray.push({m,k,x:x+u,z:z-7.1,on:x<0?0:1})
  }
 }
 // Open settling basins with a slow rake bridge.
 function clarifier(x,z,r,yaw){
  const g=site(x,z,r*1.72,r*1.72,1.3),s=sculpt(r*7);
  s.turned(0,0,[[0,r],[1.05,r,0xa69e8b],[1.12,r+.05,0xb9b19b],[1.12,r-.28,0xb9b19b],[.7,r-.3,0x7f796a]],0xa69e8b,28);
  s.turned(0,0,[[.72,r-.26],[.721,r*.7,0x4f8f86],[.722,.001,0x5d9c8c]],0x46817c,28);
  s.turned(0,0,[[.86,r-.75],[.92,r-.7],[.86,r-.62]],0xc3bba4,28);s.turned(0,0,[[.4,.55],[1.5,.55],[1.6,.4],[1.9,.4],[1.95,.001]],0x8f8a7b,14);
  const c=Math.cos(yaw),n=Math.sin(yaw);for(const o of [-.35,.35])s.bar([o*n,1.42,o*c],[r*c+o*n,1.25,-r*n+o*c],.09,0x5b6f74);
  for(let i=0;i<=7;i++){const k=i/7,p=o=>[r*k*c+o*n,1.42-.17*k,-r*k*n+o*c];s.bar(p(-.35),p(.35),.12,0x7c8a88);for(const o of [-.35,.35]){const a=p(o);s.bar(a,[a[0],a[1]+.75,a[2]],.04,0xd6a63d)}}
  for(const o of [-.35,.35])s.bar([o*n,2.17,o*c],[r*c+o*n,2,-r*n+o*c],.04,0xd6a63d);
  s.mesh(g)
 }
 return {title:'Twin Falls',ambience:[
  {clip:'falls',level:bedLevels.falls,reach:13,near:p=>Math.hypot(p.x+45.6,p.z+7)},
  {clip:'river',level:bedLevels.river,reach:9,near:p=>Math.max(0,Math.abs(p.z-(p.x>-45?bend(p.x):-7))-4)}
 ],brief:'Get our Behemoth across the canal and out by the north road. The lift bridge is stuck open because its counterweight pits are flooded. The west pump drains the west pair and the east pump drains the east pair. Run both and the span will come down. Expect SSF armor from the east.',ground:0x8a974a,
 region:'bluffs',routes,shelf:water.shelf,wet:water.wet,eggFound:()=>!!water.fishing?.found(),work:workAtStation,workPose:(u,r)=>u.stationJob.pose(u,r),tree:['oak','oak','pine'],stone:0xa8875f,country:{limitZ:42.4},
 height:(x,z)=>Math.abs(x)<3.72?ramp(z):0,rise:deck,
 paved:(x,z)=>Math.abs(x-15.4)<6&&z>-31.8&&z<-22||(x+23.4)**2+2*(z-12.4)**2<20||Math.abs(z-bend(x))<6||x>-20&&x<-9&&z<-25&&z>-32||Math.abs(x)<8&&Math.abs(z)<9,
 build(){
  yards();water.build();liftBridge();setSpan(0);
  pumpHouse(pumps[0],'PUMP A',0,0x3f7f84);pumpHouse(pumps[1],'PUMP B',0,0x5a7f4a);
  cabin(-17,-15.5,6.4,4.2,0xb79a72,'FILTER 01',0x5b6357);
  cabin(18,-9.6,6,4,0xc28b59,'FILTER 02',0x5b6357);
  cabin(15.4,-33.8,6.6,3.8,0xc2ad83,'TWIN FALLS',0x4d5a5c);
  cabin(-14.5,-34,8,4.4,0x8d9a91,'CANAL SERVICE',0x7a4a37,1,'metal');
  clarifier(-31,-25,4.6,.8);clarifier(-30.5,-35.6,3.7,2.4);
  const s=sculpt(51),g=site(0,0);
  storageTank(s,24.8,-31.6,2.6,4.6,0xb7ad95,{band:0x4d7f86,stair:.4});storageTank(s,30.4,-34,2.2,3.6,0xa8a793,{band:0x4d7f86,stair:5});
  pipeRun(s,[[24.8,.5,-28.8],[24.8,.5,-27.4],[30.4,.5,-27.4],[30.4,.5,-31.7]],.15,0x4d7f86);
  s.mesh(g);blocks.push({x:24.8,z:-31.6,w:4.8,d:4.8,h:4.6},{x:30.4,z:-34,w:4,d:4,h:3.6},{x:27.6,z:-27.4,w:6,d:.5,h:.7});
  for(const [x,z,turn] of [[-10,9.6,0],[-24.6,9.8,0],[16,15,0],[31,19.4,0],[-4.8,-17.4,0],[8.4,-15,0],[-10,-12.6,1],[13.6,-15.4,1],[5.8,-20.4,0],[-3.4,-28.4,0],[20.6,-23.4,0],[5.6,27,0],[-6.6,33,0],[-33,1.8,0]])fieldProp('sand',x,z,turn);
  fieldProp('wreck',-9.4,-17.2);fieldProp('van',10.6,24.8);fieldProp('van',-11.3,-29,1);fieldProp('van',-10,25,1);fieldProp('suv',17.7,-28.8,1);
  for(const [x,z] of [[-12.4,-15],[13.5,-7],[10.8,-34.6],[19,18.4],[-22,-19]]){fieldProp('fuel',x,z);fieldProp('drum',x-.86,z+.2)}
  for(const [x,z] of [[-9,-34.6],[-20.8,-11.6],[20.4,-35.6],[-14.6,6.4],[27.6,-15.6]])fieldProp('crate',x,z);
  for(const [x,z] of [[-30,11.2],[-25,22],[-32.6,28],[-22,30],[-28,37],[-14,31],[-15,38],[-38,11],[-38,34],[13,30],[20,27],[17,36],[24,33],[29,37],[26.5,28.6],[33,39],[9,39],[37,18],[-38,-14],[-37,-20],[-22.6,-29],[-5.6,-38],[21,-37],[23,-14],[27.6,-9],[34.6,-13.4],[40.4,-28.6],[30,-40],[12.6,-38.6],[-23,-40],[-10,21.6],[32.6,-29]])fieldProp('tree',x,z);
  for(const [x,z] of [[-20,24],[23,24],[-34,8],[8.4,-37.4],[29,-24.4],[-37,-29],[7,34],[-22.6,-14.4]])fieldProp('rock',x,z);
  outcrop(-38.6,26.5,3,5,2.6,0xa8875f);outcrop(-24,40,7,3,2.4,0xa8875f);outcrop(39.4,18,3.4,4,2.6,0xa8875f);
  cache=fieldCache(-27,-15,'Service locker');
  controls=pumps.map((p,i)=>Object.assign(holdSite(p.x,p.z,2.15,i?'East pump':'West pump',true,'turn the '+(i?'east':'west')+' pump valve'),{dock:V(p.x,p.z-.48),yaw:Math.PI,seconds:4,valve:valves[i],pose:turnValve}));
  exit=holdSite(3.6,-34.6,1.9,'Tank exit',false,'drive the Behemoth out');Object.assign(exit,{calm:true,who:u=>u===escort,need:'the Behemoth'});exit.circle.visible=false
 },
 deploy(){
  fieldSquad(0,35);escort=fieldUnit('tank',0,31);
  // It comes in hurt, so the Engineer has something to mend before anyone moves out.
  escort.hp=.8*escort.max;
  sentries([[-24,4],[22.4,15.6],[-5.6,-20.2],[8.4,-16.6,'gunner'],[13,-13,'rifle',[[8,-12],[-8,-14]]],[-13,-19.4],[15,-17.6],[-4.4,-31.6],[6,-25,'gunner'],[13.6,-28.4,'rifle',[[14,-23],[4,-21]]],[28.6,-17.4]]);
  for(const x of [-33,-35])patrolUnit(fieldUnit('rifle',x,13.4,true),[[x,14],[x+12,12.6]]);
  dugIn(24.6,-6.4)
 },
 tick(dt){
  if(!alive(escort)){fieldLoss('Behemoth destroyed');return}
  water.tick(dt);cache();
  // A thin trail of smoke until the hull is whole, once.
  if(escort.hp>=escort.max)mended=true;
  if(!mended&&clock>=puff){puff=clock+.16;billow(localPoint(escort.body,V(.26,-1.65,1.48)),V(.4,.1,2),'soot',1.8,3.4,.8)}
  if(leaving)return depart(dt);
  for(const {m,k,x,z,on} of spray){
   const running=controls[on].done;
   m.visible=running;if(!running)continue;
   const t=(clock*1.45+k/7)%1;
   m.position.set(x+.12*Math.sin(k*12+clock*6),.46-.4*t*t,z-t*1.3);
   m.scale.x=.14+.18*t;m.scale.y=.08*(1-t)+.02
  }
  for(const [i,c] of controls.entries())if(operatePanel(c,dt)){
   c.drained=clock;report('surge',V(i?6.35:-6.35,7));
   if(controls.every(o=>o.done)){
    opened=clock;say('All four pits are draining. The bridge is on its way down.');speak(ridge.hero,'Counterweights are clear. Bring that span down!',3)
   }else{
    const side=i?'East':'West',other=i?'west':'east';
    say(side+' pits are draining. The '+other+' pair is still flooded.');speak(ridge.hero,'One side is dry. Get the '+other+' pump running!',3)
   }
  }
  // Hands take hold of the rim first. Only then does the wheel move, and it
  // stops before they let go.
  for(const c of controls){
   const hold=c.ready&&c.elapsed<.9;c.hands=clamp((c.hands||0)+(hold?dt:-dt)*2.6,0,1);
   if(!c.worker)c.hands=0;
   if(!hold||c.hands<1)continue;
   const spin=c.spin||0;c.spin=spin+dt*.95;
   if(!spin||Math.floor(c.spin)>Math.floor(spin))report('valve',c);
   c.valve.rotation.z=-1.25*(Math.floor(c.spin)+smooth(c.spin%1/.62))
  }
  for(const [i,p] of pits.entries())p.position.y=.8-.66*smooth((clock-(controls[i%2].drained??1e9))/2.2);
  if(!opened)return;
  const t=clamp((clock-opened-1.6)/3,0,1);
  setSpan(smooth(t));
  if(!gate.destroyed&&t>=1){
   gate.destroyed=true;sceneryVersion++;exit.circle.visible=true;report('span',exit);
   raidFrom(-9,-22.6,[[-13,9],[3,7]])
  }
  if(!passed&&team().some(u=>u.p.z< -8)){
   passed=true;raidFrom(40.4,-21.6,[[5,-14.5,'tank']]);say('SSF armor is coming down the east road!')
  }
 },
 // Said once, as the wrench comes out.
 repairing(u,v){if(v===escort&&!mended&&!working){working=true;speak(u,'Doing some quick engine repairs.',3)}},
 repaired:v=>v===escort&&!mended&&'Armor is holding. Now let’s get her over that bridge and out the north road!',
 life(dt){water.tick(dt)},
 epilogue(dt){if(leaving&&escort.root.visible)roll(dt)},
 afterMove(){
  if(!leaving&&gate.destroyed&&alive(ridge.hero)&&alive(escort)&&D(escort.p,exit)<=exit.r){
   exit.done=true;exit.circle.visible=false;
   operation.cinematic=true;leaving=.001;clearFog=true;
   takeControl(escort);escort.path=[];
   report('gate',escort.p);rangeView(V(escort.p.x+2,escort.p.z-4,1),15,-.5,27)
  }
 },
 objectives(){
  return {main:[['Drain the west pits with the west pump',controls[0].done],['Drain the east pits with the east pump',controls[1].done],opened&&['Cross the canal',passed],['Get the Behemoth to the north road exit',exit.done]],optional:[]}
 },
 goal(){
  if(leaving)return 'The Behemoth is through. North road open.';
  const wet=controls.filter(c=>!c.done);
  return wet.length===2?'The bridge counterweights are under water. Turn the valve at both pumps to drain the pits. Engineers work faster.':wet.length?'One side is dry. Turn the valve at the '+wet[0].label.toLowerCase()+' to drain the other.':!gate.destroyed?'Pits draining. The span is coming down…':!passed?'Drive the Behemoth across the bridge. Watch the east road for SSF armor.':'Drive the Behemoth into the gold ring on the north road.'
 },
 markers(){return leaving?[]:[...controls.filter(c=>!c.done),...(exit.circle.visible?[exit]:[])].map(c=>c.marker?.()||c)}
 };
 // Hand over hand: haul the rim down, slip back up, haul again.
 function turnValve(u,remember){
  const j=u.stationJob,t=(j.spin||0)%1,pull=smooth(t/.62),slip=smooth((t-.62)/.38),k=smooth(j.hands||0),a=1.25*(pull-slip)-.6;
  u.model.position.y=0;u.carbine.visible=k<.1;
  const turn=(axis,r)=>swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(axis.applyQuaternion(u.root.quaternion),r));
  turn(X.clone(),.14*k+.06*pull*(1-slip));turn(new T.Vector3(0,0,1),.16*a*k);
  const c=worldPos(j.valve),rim=(q,r)=>c.clone().add(new T.Vector3(r*Math.cos(q),r*Math.sin(q),.03+.07*Math.sin(Math.PI*slip)));
  reachLeft(u,remember,rim(-a,.29),k,V(-.8,0,-1),'R');reachLeft(u,remember,rim(Math.PI-a,.29),k,V(.8,0,-1),'L')
 }
 // The tank follows the road out of the map while the squad waves it on. The
 // camera lets it go, and it keeps rolling behind the mission report.
 function roll(dt){
  leaving+=dt;
  const next=north.list.find(p=>p.z<escort.p.z-1.6);
  if(!next||!escort.root.visible){escort.root.visible=false;return}
  const step=dt*Math.min(5.2,1.2+leaving*1.6),dir=next.clone().sub(escort.p).setY(0).normalize();
  escort.p.addScaledVector(dir,step);escort.p.y=horizon.surface(escort.p.x,escort.p.z)+(horizon.outside(escort.p.x,escort.p.z)>0?.08:0);face(escort,Math.atan2(dir.x,dir.z),dt);driveTank(escort,dt,step);escort.circle.position.copy(escort.p);
  return dir
 }
 function depart(dt){
  const dir=roll(dt);
  for(const u of team())if(u!==escort&&D(u.p,escort.p)<2.5){const side=Math.sign((u.p.x-escort.p.x)*dir.z-(u.p.z-escort.p.z)*dir.x)||1;stepTo(u,u.p.clone().add(V(side*dir.z*1.4,-side*dir.x*1.4)),dt);pose(u,null,true,dt)}
  if(leaving<3)focus.lerp(V(escort.p.x*.7+1,escort.p.z+1.5,1),Math.min(1,dt*1.8));
  zoom+=(19-zoom)*Math.min(1,dt*.4);camera();
  if(leaving>4.6)fieldWin('Canal secured')
 }
}
