'use strict';
// Last Tide. Port Isabel at the end of the road: tank farm, container lots, a
// working quay on the Gulf, and the relief fleet standing in from the horizon.
function harborMission(){
 const workers=[],batteries=[],waves=[],supplies=[],raiders=[],emplacements=[[-1,-60,-73],[1,52,-71]];
 let volley=0,wave=0,step=0,quiet=0,last=0,crews=[],rescued=false,aid,quay,arrival=0,launch=0,warning,next=0,cleared=false,total=0;
 function cutter(x,z){
  const g=site(x,z);
  const part=(a,b,y,w,d,h,c,geo=box)=>prop(a,b,y,w,d,h,c,geo,g);
  part(0,0,.27,3.4,8,.75,0x263940);
  part(0,0,.72,3.55,8.1,.17,ivory);
  for(let i=0;i<5;i++){
   part(0,4.22+i*.39,.47,3.34-i*.61,.41,.64,0x364953);
   part(0,4.22+i*.39,.81,3.34-i*.61,.41,.1,ivory)
  }
  part(0,.6,1.47,2.52,2.8,1.36,0xbfc9c0);
  part(0,.6,1.95,2.56,2.86,.61,0x203845);
  for(const s of [-1,1]){
   part(.54*s,2.04,1.93,.077,.07,.62,ivory);
   part(1.28*s,.68,1.93,.07,.1,.62,ivory);
   part(1.33*s,.72,2.45,.21,.21,.18,s===1?red:0x2de090,pole);
   part(.72*s,-2,1.38,.61,.61,1.34,iron,pole);
   part(.72*s,-2,1.85,.65,.65,.24,red,pole);
   for(let i=-3;i<4;i++)part(1.62*s,i,1.1,.06,.06,.67,ivory);
   part(1.62*s,0,1.42,.06,6,.06,ivory)
  }
  part(0,.6,2.31,2.88,3.13,.14,ivory);
  part(0,0,3.37,.11,.11,2.23,iron,pole);
  part(.62,0,4.08,1.14,.06,.65,red);
  part(0,0,3.53,2,.09,.09,iron);
  part(0,3.1,1.11,1.29,1.01,.46,0xb69a69);
  for(const a of [-.36,.36])part(a,3.1,1.12,.098,1.04,.48,0x795337);
  for(const a of [-1,1]){
   part(1.18*a,3.54,1.11,.08,.08,.64,iron,pole);
   part(1.18*a,3.54,1.45,.38,.12,.08,iron);
   for(let j=0;j<3;j++)part(1.77*a,j-1,.68,.14,.68,.68,0x22282a,pole).rotation.z=Math.PI/2
  }
  batchParts(g);
  const ramp=new T.Group();g.add(ramp);ramp.position.set(0,.88,5.85);
  prop(0,.84,0,.9,1.7,.09,0x867656,box,ramp);
  for(let j=0;j<6;j++)prop(0,.12+j*.28,.058,.88,.073,.044,0x544538,box,ramp);
  batchParts(ramp);g.userData.ramp=ramp;
  return g
 }
 // A mobile gun on its jacks. The hull stays put when the magazine goes up.
 function battery(s,display=false){
  const [,x,z]=emplacements.find(v=>v[0]===s),b=howitzer(s<0?'Б • 07':'Б • 12');
  if(display)return b.g;
  b.g.position.set(x,0,z);blocks.push({x,z:z-.3,w:6.3,d:7.1,h:2.9});
  const drums=[0,-2.3,2.3].map(a=>fieldProp('fuel',x+a,z+4.4));
  batteries.push(Object.assign(b,{block:blocks.find(v=>v.x===x&&v.w===6.3),drums,s,active:true,stage:0,mount:b.turret.position.clone()}))
 }
 // Port security files out of its office one at a time, then joins the squad.
 const leaving=[];let office,knocks=0;
 // Port Security: three guards wait behind a real door, in a room with a roof that clears once it opens.
 function securityOffice(x,z){
  const w=10.4,d=7,h=2.72,c=0xb08a59,trim=0x7c3b2c,g=site(x,z),roof=site(x,z),s=sculpt(311),lid=sculpt(312),lite=shadeHex(c,1.1);
  g.name='Port Security';roof.name='Port Security roof';
  const solid=(a,b,p,q,t)=>{const o={x:x+a,z:z+b,w:p,d:q,h:t,house:g};blocks.push(o);return o};
  const wall=(a,b,l,k)=>{
   solid(a,b,l,k,h+.2);s.box(a,h/2,b,l,h,k,c);s.box(a,.17,b,l+.05,.34,k+.05,0x70685c);
   for(let y=.5;y<h-.1;y+=.22)for(const f of [-1,1])s.box(a+(l>k?0:f*l/2),y,b+(l>k?f*k/2:0),l>k?l:.03,.03,l>k?.03:k,lite)
  };
  s.box(0,.02,0,w,.06,d,0x7d7a70);for(let i=-5;i<=5;i++)s.box(i*.95,.052,0,.02,.01,d-.2,0x67645b);for(let i=-3;i<=3;i++)s.box(0,.052,i*.95,w-.2,.01,.02,0x67645b);
  wall(0,-d/2,w,.18);wall(-w/2,0,.18,d);wall(w/2,0,.18,d);for(const q of [-1,1])wall(q*3.06,d/2,4.28,.18);
  for(const q of [-1,1])s.box(q*.88,1.16,d/2,.12,2.32,.32,ivory);s.box(0,2.54,d/2,1.86,.4,.18,c);s.box(0,2.36,d/2,1.88,.12,.32,ivory);
  s.box(0,2.72,d/2+.6,2.5,.1,1.1,trim,.12);for(const q of [-1,1])s.bar([q*1.1,2.2,d/2+.1],[q*1.1,2.66,d/2+.95],.06,0x4b463e);s.box(0,.05,d/2+.6,2.4,.1,1.1,0x9b9384);
  for(const q of [-3.1,3.1])windowUnit(s,q,1.6,d/2+.09,1.7,.86,0,{});for(const q of [-3,0,3])windowUnit(s,q,1.7,-d/2-.09,1.1,.64,Math.PI,{bars:3});for(const f of [-1,1])windowUnit(s,f*(w/2+.09),1.6,-.2,1.4,.86,f*Math.PI/2,{});
  // Duty desk with a radio and a lamp, gun rack, lockers, the port chart and a bench.
  s.box(2.7,.5,-.5,2.6,.96,.8,0x6d4b30);s.box(2.7,1,-.5,2.75,.07,.95,0x8a633f);for(let i=0;i<3;i++)s.box(1.85+i*.85,.52,-.08,.72,.74,.03,0x7d5838);solid(2.7,-.5,2.75,.95,1.05);
  s.box(3.45,1.2,-.6,.7,.36,.4,0x47533e);for(let i=0;i<3;i++)s.rod(3.24+i*.2,1.18,-.39,.09,.04,0xd9cfb4,Math.PI/2);s.bar([3.72,1.34,-.7],[3.86,2.25,-.75],.02,0x22282a);s.box(2.5,1.05,-.45,.46,.03,.34,0xeee3c9);
  s.rod(1.75,1.07,-.68,.2,.06,0x2f3a3c);s.bar([1.75,1.07,-.68],[1.83,1.42,-.58],.03,0x2f3a3c);s.geo(sceneryBall,1.88,1.44,-.52,.22,.14,.22,0x3f6b52);
  s.box(2.7,.5,-1.6,.52,.07,.52,0x5b6260);s.box(2.7,.84,-1.84,.5,.6,.06,0x5b6260);s.rod(2.7,.25,-1.6,.09,.5,0x33393b);
  s.box(-4.2,1.1,-3.32,1.5,.1,.16,0x5e4630);s.box(-4.2,.4,-3.3,1.5,.12,.24,0x5e4630);for(let i=0;i<4;i++){const a=-4.75+i*.37;
   // A carbine standing on its butt: stock, receiver, magazine, handguard, barrel and sights.
   const y0=.46,z=-3.2,steel=0x2b2e2f,walnut=i%2?0x7d4a28:0x8a5530;
   s.box(a,y0+.02,z,.06,.03,.17,steel);s.box(a,y0+.15,z,.055,.25,.15,walnut,-.04);s.box(a,y0+.33,z-.015,.05,.16,.09,walnut,-.16);
   s.box(a,y0+.5,z-.03,.06,.22,.085,steel);s.box(a,y0+.51,z+.07,.04,.075,.16,steel,.12);s.bar([a,y0+.41,z+.03],[a,y0+.44,z+.08],.018,steel);s.bar([a+.03,y0+.55,z-.03],[a+.075,y0+.55,z-.03],.02,0x8b8d88);
   s.box(a,y0+.75,z-.03,.055,.3,.075,walnut);s.box(a,y0+.87,z-.03,.062,.025,.082,steel);s.bar([a,y0+.88,z-.035],[a,y0+1.24,z-.035],.032,steel);s.bar([a,y0+1.2,z-.035],[a,y0+1.27,z-.035],.045,steel);
   s.box(a,y0+1.14,z+.005,.014,.05,.05,steel);s.box(a,y0+.6,z+.03,.04,.03,.03,steel)}
  for(let i=0;i<4;i++){s.box(-2.5+i*.62,1,-3.12,.58,1.9,.5,i%2?0x5d6f68:0x66776f);for(let k=0;k<3;k++)s.box(-2.5+i*.62,1.62-k*.07,-2.86,.34,.025,.02,0x36423f);s.box(-2.3+i*.62,1.05,-2.85,.04,.14,.03,0xc7bf9f)}solid(-1.57,-3.12,2.5,.5,2);
  s.box(2.9,1.68,-3.38,2.1,1.2,.05,0x6d4b30);s.box(2.9,1.68,-3.35,1.96,1.06,.03,0x7fa8a4);s.box(2.7,1.42,-3.33,1.5,.42,.02,0xd9c792);s.box(3.1,1.7,-3.325,.12,.7,.02,0x5f8a90);for(const [a,b] of [[2.4,1.5],[3.4,1.52],[3.1,2]])s.box(a,b,-3.31,.07,.07,.02,0xd62f22);
  s.box(-4.75,.44,.9,.5,.08,2.2,0x8a633f);for(const b of [.1,1.7])s.box(-4.75,.2,b,.44,.4,.08,0x5e4630);solid(-4.75,.9,.5,2.2,.5);
  s.box(4.75,.42,2.5,.6,.84,.8,0x4b5559);s.rod(4.7,1,2.4,.2,.3,0x2b2e2f);s.rod(4.75,.9,2.72,.09,.12,ivory);solid(4.75,2.5,.6,.8,1);
  s.mesh(g);
  lid.box(0,h+.12,0,w+.4,.2,d+.4,0x8d8576);for(const f of [-1,1]){lid.box(0,h+.34,f*(d/2+.12),w+.5,.44,.2,trim);lid.box(f*(w/2+.12),h+.34,0,.2,.44,d+.4,trim)}
  rooftopUnit(lid,-2.4,h+.22,-1,1);roofVent(lid,2.4,h+.22,-.8,1);roofVent(lid,3.4,h+.22,1,.9);lid.mesh(roof);signBoard(roof,'PORT SECURITY',0,d/2+.25,h+.36,3.6);
  const leaf=new T.Group(),k=sculpt(313);leaf.name='Port Security door';g.add(leaf);leaf.position.set(-.8,0,d/2);
  k.box(.8,1.16,0,1.58,2.26,.08,0x3c4b50);k.box(.8,1.66,.05,.8,.5,.02,0x587687);k.box(.8,.6,.05,1.1,.7,.02,0x33424a);for(const q of [-1,1])k.geo(sceneryBall,1.45,1.05,q*.09,.08,.08,.08,0xe4ab49);k.mesh(leaf);
  const shut=solid(0,d/2,1.6,.18,2.3),skins=[];roof.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.transparent=true;skins.push(m)}});
  const view=roofView(x,z,w,d,[V(x,z+d/2-.4,1.2)]);
  return {x,z:z+d/2,leaf,open(){shut.destroyed=true;sceneryVersion++},sync(allies,dt){
   const see=shut.destroyed&&view(allies);
   for(const m of skins){m.material.opacity+=((see?.07:1)-m.material.opacity)*Math.min(1,dt*10);m.material.depthWrite=!see;m.castShadow=!see}
  }}
 }
 // Three raps with the free hand.
 function knock(u,remember){
  const e=u.stationJob.elapsed,t=e*2.1,k=smooth(t/.4)*smooth((2.1-t)/.3),raps=[.62,.86,1.1],near=Math.max(...raps.map(r=>1-Math.abs(t-r)/.11),0);
  const p=V(office.x+.16,office.z+.17+.14*(1-smooth(near)),1.5);
  reachLeft(u,remember,p,k,V(.8,.2,-1))
 }
 function sally(){
  const from=clock;office.open();report('gate',V(office.x,office.z));
  [['gunner',31.6,39.4,-1.2,-1.2],['medic',28,39.8,.2,-.6],['bazooka',26.6,38.2,-2.9,.4]].forEach(([role,x,z,a,b],i)=>{
   const u=fieldUnit(role,office.x+a,office.z+b-.9),way=[V(office.x,office.z-.8),V(office.x,office.z+1.2),V(x,z)];
   u.p.set(office.x+a,0,office.z+b-.9);u.actor=true;u.root.rotation.y=0;
   leaving.push(dt=>{
    if(!way.length)return;
    if(!alive(u)){way.length=0;return}
    if(clock>from+.7+i*.9&&(stepTo(u,way[0],dt,0)||way.length>1&&D(u.p,way[0])<.35))way.shift();else if(clock<=from+.7+i*.9)u.moving=false;
    pose(u,null,u.moving,dt);u.circle.position.copy(u.p);u.circle.position.y+=.048;
    if(!way.length)u.actor=false
   })
  });
  refresh();
  leaving.push(()=>{office.leaf.rotation.y=2.05*smooth((clock-from)/.55)})
 }
 function cookoff(b){
  const {g,block,turret,tube,shields,s,mount}=b,p=g.position;
  if(b.active){
   if(!b.drums.some(d=>d.destroyed))return;
   b.active=false;b.start=clock;b.ember=0;
   say('Fuel ignited! Stand back from the gun!')
  }
  const t=clock-b.start;
  if(t>36)return;
  if(t>.54&&b.stage===0){
   b.stage=1;
   for(const d of b.drums)if(!d.destroyed)setBroken(d,true);
   detonate(p.clone().add(V(0,2,1.4)),null,true)
  }
  if(t>1.24&&b.stage===1){
   b.stage=2;block.h=1.28;sceneryVersion++;
   b.label.visible=false;
   g.traverse(m=>{if(m.isMesh)m.material=char(m.material)});b.lift=tube.rotation.x;b.yaw=turret.rotation.y;
   detonate(p.clone().add(V(0,0,2.9)),{enemy:false},true);
   illuminate(p.clone().add(V(0,0,4)),0xff9825,24,15,.52);
   sparks(p.clone().add(V(0,0,3)),38,0xffae41);
   if(!kids)for(let j=0;j<9;j++){
    const a=j*2.4;
    billow(p.clone().add(V(0,0,2)),V(Math.sin(a)*4,Math.cos(a)*4,4+j*.88),'flame',4+j*.35,1.22,.96,null,j*.035)
   }
  }
  if(b.stage>=2){
   const u=Math.min(1,(t-1.24)/1.6);
   turret.position.set(s*3.4*u,mount.y+19*u*(1-u)-(mount.y-.55)*u,mount.z-4.6*u);
   turret.rotation.set(-.41*u,b.yaw+2.54*s*u,1.07*s*u);
   tube.rotation.x=b.lift+(.06-b.lift)*u;
   for(const [i,plate] of shields.entries()){
    const a=i?1:-1;
    if(plate.parent===turret)g.attach(plate);
    plate.position.set(a*(1.16+4.4*u),2.2+11*u*(1-u)-2.05*u,1.2+1.8*u);
    plate.rotation.set(3*u,a*4*u,a*7.85*u)
   }
   if(u===1&&b.stage===2){
    b.stage=3;detonate(p.clone().add(turret.position),null,true);
    say('Battery destroyed. '+(batteries.some(v=>v.active)?'One gun left.':'Signal the fleet at the pier.'))
   }
  }
  if(!kids&&clock>=b.ember){
   b.ember=clock+(t<8?.1:.38);
   const q=p.clone().add(V(Math.sin(t*4),.8*Math.cos(t*5),1.32));
   if(t<12)billow(q,V(.3,0,3.3),'flame',2.6,.84,.95);
   billow(q,V(1.6,.32,3.8),'soot',t<10?5:3,3.2,t<10?.87:.5)
  }
 }
 // Corrugated steel box with castings, lock rods and a stencilled number.
 function container(x,z,c,stack=1,turn=0){
  const g=site(x,z,turn?2.6:6.1,turn?6.1:2.6,2.56*stack),s=sculpt(x*3+z*7+stack);
  if(turn)g.rotation.y=Math.PI/2;
  const tones=[c,0x48677a,0x966333,0x6d7a52,0xa1452f];
  for(let i=0;i<stack;i++){
   const y=2.56*i,k=i?tones[1+Math.floor(s.roll()*4)]:c,dark=shadeHex(k,.74),lite=shadeHex(k,1.14),o=i?(s.roll()-.5)*.14:0;
   s.box(o,y+1.28,0,5.9,2.4,2.4,k);s.box(o,y+2.5,0,5.84,.06,2.4,lite);
   for(let j=0;j<17;j++)for(const f of [-1,1])s.box(o-2.74+j*.343,y+1.29,f*1.225,.17,2.2,.07,j%2?k:lite);
   for(let j=0;j<12;j++)s.box(o-2.6+j*.47,y+2.545,0,.2,.035,2.3,j%2?k:dark);
   for(const f of [-1,1]){
    for(const v of [.09,2.47])s.box(o,y+v,f*1.24,6.02,.17,.12,dark);
    for(const e of [-1,1]){
     s.box(o+e*2.98,y+1.28,f*1.22,.13,2.5,.15,dark);
     for(const v of [.09,2.48])s.box(o+e*2.97,y+v,f*1.21,.2,.18,.2,0x5b5c58)
    }
   }
   // Doors at one end, ribs at the other.
   for(const f of [-1,1]){s.box(o+3.01,y+1.28,f*.58,.06,2.2,1.1,k);for(const u of [.3,.82]){s.bar([o+3.08,y+.22,f*u],[o+3.08,y+2.36,f*u],.05,0xb9b6a7);s.box(o+3.1,y+1.02,f*u-.1*f,.04,.05,.26,0x8d8b80)}for(const v of [.5,1.3,2.1])s.box(o+3.03,y+v,f*1.13,.08,.12,.1,0x5b5c58)}
   for(let j=0;j<7;j++)s.box(o-3.01,y+1.28,-1.02+j*.34,.06,2.2,.16,j%2?dark:lite);
   for(const f of [-1,1]){s.box(o+1.6*f,y+1.86,f*1.27,1.5,.34,.02,ivory);s.box(o+1.6*f,y+1.86,f*1.282,1.3,.12,.01,dark);s.box(o-2*f,y+2.1,f*1.27,.7,.1,.02,ivory);s.box(o-2*f,y+1.92,f*1.27,.5,.07,.02,ivory)}
   for(let j=0;j<5;j++)s.box(o+(s.roll()-.5)*5.2,y+.3+s.roll()*.7,(j%2?1:-1)*1.268,.08+.2*s.roll(),.2+.4*s.roll(),.012,0x7a4126)
  }
  s.mesh(g);return g
 }
 function loadingBay(x,z,color){
  // An open box being unloaded. Its doors are folded back along the sides.
  const g=site(x,z,6.1,2.6,2.56),s=sculpt(x+z*5),dark=shadeHex(color,.74),lite=shadeHex(color,1.14);
  s.box(-2.95,1.3,0,.1,2.4,2.4,color);s.box(0,.1,0,5.95,.18,2.45,0x654631);s.box(0,2.49,0,5.95,.12,2.45,lite);
  for(const f of [-1,1]){
   s.box(0,1.3,f*1.2,5.9,2.3,.07,color);for(let j=0;j<17;j++)s.box(-2.74+j*.343,1.29,f*1.245,.17,2.2,.06,j%2?color:lite);
   for(const v of [.09,2.47])s.box(0,v,f*1.25,6.02,.17,.12,dark);s.box(2.97,1.28,f*1.2,.13,2.5,.15,dark);
   s.box(2.4,1.28,f*1.35,1.12,2.2,.06,lite);for(const u of [2.1,2.65])s.bar([u,.22,f*1.41],[u,2.36,f*1.41],.05,0xb9b6a7);
   for(const a of [-2,-.75,.5]){s.box(a,.62,f*.56,1.1,.84,1,0xb57e48);s.box(a,1.5,f*.56,1.04,.8,.96,0xa87343);for(const v of [.4,.84,1.3,1.7])s.box(a,v,f*.56,1.13,.05,1.03,0x8c5d35)}
  }
  s.mesh(g);fieldProp('forklift',x+5.55,z,1);fieldProp('crate',x+6.4,z+2.38);fieldProp('crate',x+8.1,z+2.38)
 }
 // ----------------------------------------------------------- The port
 const coast=x=>x>90?-86-8*smooth((x-90)/16)+34*smooth((x-112)/40)+3*Math.sin(x*.19):-86+30*smooth((-90-x)/34)+4*Math.sin(x*.16)*smooth((-90-x)/8);
 const slip={x:-32,z:-78.5,w:12,d:15};
 const routes=[
  routeLine([[3,62],[-18,59],[-40,64],[-62,57],[-90,62],[-124,56]],4.6,'dirt'),
  routeLine([[20,124],[14,104],[8,84],[3,62],[1,46],[2,26],[-3,8],[-5,-10],[0,-28],[2,-46]],8,'asphalt'),
  routeLine([[-124,40],[-92,33],[-66,24],[-38,27],[-14,29],[2,25],[24,20],[48,24],[72,18],[92,20],[124,10]],6.6,'asphalt'),
  routeLine([[-50,25],[-53,10],[-48,-8],[-50,-26],[-53,-46]],5.6,'asphalt'),
  routeLine([[44,23],[41,8],[47,-10],[44,-28],[47,-46]],5.6,'asphalt'),
  routeLine([[4,64],[26,57],[48,60],[74,55],[92,58],[124,68]],4.6,'asphalt')
 ];
 const paved=(x,z)=>x>23.6&&x<34.8&&z>27.6&&z<36.4||x>56.8&&x<62.2&&z>56&&z<82.6||x>56.8&&x<84.8&&z>71&&z<82.6||z<apronEdge(x)+.3;
 function paintPort(){
  onGround(()=>{
   // Poured apron with a worn landward edge, joints, stains and traffic marks.
   dc.fillStyle='#8f897b';dc.beginPath();dc.moveTo(-98,-97);for(const [x,z] of apronLine)dc.lineTo(x,z);dc.lineTo(98,-97);dc.closePath();dc.fill();
   for(let i=0;i<360;i++){const x=(rand()-.5)*190,z=-44-rand()*42;dc.fillStyle=['#a49d8c44','#77716544','#5e595044'][i%3];dc.fillRect(Math.round(x/5)*5,Math.round(z/5)*5,5,5)}
   dc.fillStyle='#6d685d';for(let x=-95;x<96;x+=5)dc.fillRect(x,-90,.09,90+apronEdge(x));for(let z=-85;z<-43;z+=5)dc.fillRect(-97,z,194,.09);
   for(let i=0;i<130;i++){const x=(rand()-.5)*180,z=-46-rand()*38,r=.3+rand()*1.6;dc.fillStyle='#29231c22';dc.beginPath();dc.ellipse(x,z,r,r*.6,rand()*3,0,7);dc.fill()}
   // Steel covers mark the buried lines from the farm to the slip.
   for(let z=-41;z>-67;z-=1.6){dc.fillStyle='#57534a';dc.fillRect(-30,z-1.5,2,1.5);dc.fillStyle=((z/1.6|0)%2)?'#77725f':'#7e7966';dc.fillRect(-29.93,z-1.44,1.86,1.38)}
   dc.strokeStyle='#2b272322';dc.lineWidth=.3;for(let i=0;i<34;i++){const x=(rand()-.5)*170,z=-50-rand()*28;dc.beginPath();dc.arc(x,z,4+rand()*7,rand()*6,rand()*6+1);dc.stroke()}
   // Crane rails and the painted quay lane.
   for(const z of [-83.6,-76.4]){dc.fillStyle='#4d4a45';dc.fillRect(6,z-.35,86,.7);dc.fillStyle='#a9a598';dc.fillRect(6,z-.08,86,.16)}
   dc.fillStyle='#e9b949';for(let x=-90;x<90;x+=2.4)if(x<-39||x>-26)dc.fillRect(x,-85.3,1.3,.24);
   dc.strokeStyle='#ece2c6';dc.lineWidth=.16;for(const [x,z,n] of [[9,-69,4],[60,-66,5],[-88,-66,3]])for(let i=0;i<=n;i++){dc.beginPath();dc.moveTo(x+i*3.2,z);dc.lineTo(x+i*3.2,z+6.6);dc.stroke()}
   // The boat slip.
   dc.fillStyle='#6f695d';dc.fillRect(slip.x-slip.w/2-.9,-97,slip.w+1.8,97+slip.z+slip.d/2+.9);
   // Yard surfaces, oil-dark ground under the tanks and the lighthouse green.
   const patch=(x,z,w,d,c,n=5)=>{for(let i=0;i<n;i++){dc.fillStyle=c;dc.beginPath();dc.ellipse(x+(rand()-.5)*2,z+(rand()-.5)*2,w*(1-.09*i),d*(1-.09*i),.06*i,0,7);dc.fill()}};
   patch(-29,-8,17,27,'#6b5c4630');patch(27,-8,15,25,'#77695530');patch(-73,-10,16,24,'#7c6e5930');patch(71,-12,17,24,'#7c6e5930');
   patch(27,75,9,9,'#76803f55');patch(-56,76,24,7,'#8a7a4c30');
   dc.fillStyle='#cdbb92';dc.beginPath();dc.arc(27,75,4.6,0,7);dc.fill();dc.lineWidth=1.4;dc.strokeStyle='#cdbb92';dc.beginPath();dc.moveTo(27,75);dc.quadraticCurveTo(24.4,68,24.8,(()=>{const p=routes[5].list.reduce((a,b)=>Math.abs(a.x-24.8)<Math.abs(b.x-24.8)?a:b);return p.z+routes[5].width/2+.5})());dc.stroke();
   // Staff parking: a drive off the county road, a square lot with an aisle, and a walk to the door.
   const mouth=routes[5].list.reduce((a,b)=>Math.abs(a.x-59.7)<Math.abs(b.x-59.7)?a:b).z+1.4;
   for(const [o,c] of [[.4,'#ae9877'],[0,'#5f5d59']]){dc.fillStyle=c;dc.fillRect(57.6-o,mouth,4.2+2*o,75-mouth);dc.fillRect(57.6-o,72.6-o,26.6+2*o,9.4+2*o)}
   for(let i=0;i<1500;i++){dc.fillStyle=i%2?'#ffffff12':'#1a181620';const side=i%4>2;dc.fillRect(57.7+rand()*(side?3.9:26.2),side?mouth+rand()*(74-mouth):72.7+rand()*9.1,.1+.3*rand(),.08)}
   dc.fillStyle='#c4b7a0';dc.fillRect(64,71.3,18,1.1);
   dc.strokeStyle='#ece2c6';dc.lineWidth=.12;for(let i=0;i<8;i++){dc.beginPath();dc.moveTo(63+i*3,73);dc.lineTo(63+i*3,78);dc.stroke()}
  })
 }
 function seaAndShore(){
  // One sheet of water, shallow and pale at the beach and deep in the channel.
  const pos=[],rgb=[],shore=new T.Color(0x86b79c).convertSRGBToLinear(),deep=new T.Color(0x225a69).convertSRGBToLinear(),mid=new T.Color();
  const tone=(x,z)=>{
   const quay=smooth((96-Math.abs(x))/10),k=clamp(smooth((coast(x)-z+quay*24)/42)*.93+.14*(terrainNoise(x,z,15,3)-.4),0,1);
   return mid.copy(shore).lerp(deep,k)
  };
  const X=[-226,-190,-165,-150,-138,-128,-119,-112,-106,-101,-97,-93,-90],Z=[-40,-46,-52,-58,-64,-70,-76,-81,-86,-91,-97,-103,-110,-118,-128,-145,-170,-205];
  for(let x=-80;x<=80;x+=10)X.push(x);X.push(90,93,97,101,106,112,119,128,138,150,165,190,226);
  for(let i=1;i<X.length;i++)for(let j=1;j<Z.length;j++){
   const [x0,x1,z0,z1]=[X[i-1],X[i],Z[j-1],Z[j]];if(x0>=-90&&x1<=90&&z0>-86)continue;
   for(const [x,z] of [[x0,z0],[x1,z0],[x1,z1],[x0,z0],[x1,z1],[x0,z1]]){const c=tone(x,z);pos.push(x,-.14,z);rgb.push(c.r,c.g,c.b)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
  const sea=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.55,side:T.DoubleSide}));sea.receiveShadow=true;sea.name='Gulf';scene.add(sea);
  // The same water fills the boat slip, a hand's width above the painted floor.
  const basin=new T.BufferGeometry(),bp=[],bc=[],x0=slip.x-slip.w/2,x1=slip.x+slip.w/2,z1=slip.z+slip.d/2;
  for(const [x,z] of [[x0,z1],[x1,-86.4],[x0,-86.4],[x0,z1],[x1,z1],[x1,-86.4]]){const c=tone(x,-87);bp.push(x,.022,z);bc.push(c.r,c.g,c.b)}
  basin.setAttribute('position',new T.Float32BufferAttribute(bp,3));basin.setAttribute('color',new T.Float32BufferAttribute(bc,3));basin.computeVertexNormals();
  const inlet=new T.Mesh(basin,sea.material);inlet.receiveShadow=true;inlet.name='Boat slip';scene.add(inlet);
  // Swell lines drift toward the shore.
  const n=650,swell=new T.InstancedMesh(box,new T.MeshStandardMaterial({color:tint(0x7fb4b4),roughness:.5}),n),o=new T.Object3D(),spots=[],roll=sceneryRandom(5);
  while(spots.length<30)spots.push([slip.x+(roll()-.5)*(slip.w-2.4),slip.z+.4+(roll()-.5)*(slip.d-1.6),.3+roll()*1.1,roll()*6,.16]);
  while(spots.length<n){const x=(roll()-.5)*300,z=-87-roll()*80;if(z<coast(x)-1)spots.push([x,z,.5+roll()*2.2,roll()*6])}
  swell.frustumCulled=false;scene.add(swell);
  waves.push(()=>{spots.forEach(([x,z,w,a,up=0],i)=>{const k=.5+.5*Math.sin(clock*.9+a);o.position.set(x+.5*Math.sin(clock*.4+a),-.12+up+.02*k,z+.35*Math.sin(clock*.7+a));o.scale.set(w*(.35+.65*k),.012,.05+.05*k);o.updateMatrix();swell.setMatrixAt(i,o.matrix)});swell.instanceMatrix.needsUpdate=true});
  // Sheet piling, cap, fenders, ladders and bollards.
  const q=sculpt(41),wall=site(0,0);
  for(let x=-90;x<90;x+=2){
   if(x>=-39&&x<-26)continue;
   q.box(x+1,-.16,-86.1,2,.42,.5,x%4?0x9b9483:0xa29b89);q.box(x+1,-.5,-86.36,1.9,.9,.2,x%4?0x6b5647:0x75604f);
   if(x%6===0){q.bar([x+1,-.5,-86.55],[x+1,.02,-86.55],.55,0x26282a);q.box(x+1,.09,-86.06,1.1,.08,.4,0xe9b949)}
   if(x%10===0){q.turned(x+1,-85.6,[[0,.34],[.1,.34],[.12,.19],[.42,.17],[.46,.3],[.58,.3],[.62,.001]],0x34383a,10)}
  }
  for(const f of [-1,1]){q.box(slip.x+f*(slip.w/2+.3),.06,slip.z,.6,.2,slip.d,0xa29b89);for(let i=0;i<4;i++)q.turned(slip.x+f*(slip.w/2+.45),slip.z-5+i*3.4,[[.1,.24],[.18,.16],[.42,.15],[.46,.25],[.56,.001]],0x34383a,8)}
  q.box(slip.x,.06,slip.z+slip.d/2+.3,slip.w+1.2,.2,.6,0xa29b89);
  blocks.push({x:slip.x,z:slip.z,w:slip.w+1.2,d:slip.d+1,h:.2});q.mesh(wall);
  // Two rubble breakwaters frame the channel. A beacon stands on each head.
  const r=sculpt(77),arm=(list,color)=>{
   const line=routeLine(list,1).list;line.forEach((p,i)=>{for(let j=0;j<3;j++)stone(r,p.x+(r.roll()-.5)*3,-.1+.5*r.roll(),p.z+(r.roll()-.5)*3.4,1.6+r.roll()*1.6,1.3+r.roll(),1.6+r.roll()*1.5,j%2?0x8f8675:0x7d7567)});
   const e=line.at(-1);r.turned(e.x,e.z,[[0,1.9],[1.3,1.7],[1.3,.8],[5,.55],[5,.95],[5.2,.95],[5.2,.5],[6.2,.5],[6.8,.001]],(ivory),12);r.turned(e.x,e.z,[[2.3,.76],[3.6,.66]],color,12);r.turned(e.x,e.z,[[5.25,.42],[6.15,.42]],0xffe6a0,8)
  };
  arm([[-113,-66],[-115,-86],[-107,-104]],0x3f8a5c);arm([[112,-96],[116,-106],[107,-115]],0xb7412c);r.mesh().name='Breakwaters'
 }
 // Shrimp boat with outriggers, drying nets and a white wheelhouse aft.
 function trawler(x,z,color,yaw=0,k=1){
  const g=new T.Group();g.position.set(x,0,z);g.rotation.y=yaw;g.scale.setScalar(k);scene.add(g);
  const s=sculpt(x+z),V3=(a,b,c)=>new T.Vector3(a,b,c),rows=[[-6,1.5,1.25],[-5.6,1.9,1.2],[-2,2.1,1.1],[2,2.05,1.25],[4.4,1.5,1.7],[6,.7,2.2],[6.9,.06,2.6]];
  s.loft(rows.map(([u,w,h])=>[V3(-w*.72,-.4,u),V3(-w*.95,.4,u),V3(-w,h-.3,u),V3(-w*.99,h,u),V3(w*.99,h,u),V3(w,h-.3,u),V3(w*.95,.4,u),V3(w*.72,-.4,u)]),(i,j)=>j===0||j===6?0x7a3a2b:j===2||j===4?ivory:j===3?0x9b7a52:j===7?0x4a3a30:color);
  for(let i=1;i<rows.length;i++)for(const f of [-1,1])s.bar([f*rows[i-1][1]*.96,rows[i-1][2]+.42,rows[i-1][0]],[f*rows[i][1]*.96,rows[i][2]+.42,rows[i][0]],.07,ivory);
  s.box(0,2.1,-3.2,2.5,2,3,0xe9e2cd);s.box(0,3.14,-3.2,2.9,.12,3.5,color);s.box(0,2.45,-1.68,2.2,.7,.06,0x2b4552);for(const f of [-1,1]){s.box(f*1.27,2.45,-2.9,.06,.7,1.8,0x2b4552);s.box(f*.4,2.45,-1.63,.07,.74,.05,ivory)}
  s.bar([0,1.2,-.6],[0,8.2,-.6],.2,0xc08a45);for(const f of [-1,1]){s.bar([f*.4,1.8,-.6],[f*3.6,8.4,-.4],.12,0xd8ceb2);s.bar([0,8,-.6],[f*3.6,8.4,-.4],.03,0x4b463e);s.bar([0,8,-.6],[f*1.7,1.4,-5],.03,0x4b463e);
   for(let i=0;i<9;i++)s.bar([f*(1+.28*i),3.1+.6*i,-.5],[f*(.7+.1*i),1.6+.05*i,.6+.1*Math.sin(i*3)],.05,i%2?0x3f7f6a:0x336957);s.box(f*1.1,1.6,1.1,.16,.8,1.2,0x7a5436)}
  s.bar([0,8,-.6],[0,2.7,6.4],.03,0x4b463e);s.box(0,1.45,1,1.5,.5,1.1,0x9b7a52);s.bar([-.7,1.8,.1],[.7,1.8,.1],.7,0x6b6961);for(let i=0;i<5;i++)s.box(-1+.5*i,1.5,2.6+.3*(i%2),.44,.4,.5,i%2?0xc9b072:0xb0522f);
  s.turned(.6,-3.9,[[3.2,.1],[4.4,.1]],0x38352f,8);s.bar([0,3.2,-3],[0,5,-3],.05,0x4b463e);
  s.mesh(g);waves.push(()=>{g.position.y=.05*Math.sin(clock*1.1+x);g.rotation.z=.02*Math.sin(clock*.8+z)});return g
 }
 // Ship-to-shore crane. It rides rails and reaches out over the water.
 function gantry(x,color,boom=0){
  const g=site(x,-80),s=sculpt(x),dark=shadeHex(color,.76),h=11;
  for(const u of [-4,4])for(const v of [-3.6,3.6]){
   s.box(u,h/2+.6,v,.62,h-.6,.62,color);s.box(u,.52,v,2.1,.5,.8,dark);for(const o of [-.7,-.24,.24,.7])s.rod(u+o,.24,v,.44,.5,0x26282a,Math.PI/2);
   blocks.push({x:x+u,z:v-80,w:2.1,d:.86,h:1.2})
  }
  for(const v of [-3.6,3.6]){s.box(0,2.9,v,8,.5,.5,color);s.box(0,h,v,8.6,.7,.7,color);s.bar([-4,3,v],[4,h-.4,v],.2,dark);s.bar([4,3,v],[-4,h-.4,v],.2,dark)}
  for(const u of [-4,4]){s.box(u,h,0,.6,.7,7.4,color);s.box(u,5.6,0,.42,.42,7.2,color);s.bar([u,5.6,-3.6],[u,h-.3,3.6],.18,dark)}
  // Twin girders, trolley, cab, machinery house and stays.
  const tip=boom?V(0,-14,h+10):V(0,-21,h+.7);
  for(const u of [-1.3,1.3]){s.box(u,h+.7,1.6,.44,.9,13,color);s.bar([u,h+.7,-4.6],[u,tip.y,tip.z],.62,color);s.bar([u,h+.4,3.6],[u*.6,h+6,-1.4],.32,color);s.bar([u,h+.4,-3.6],[u*.6,h+6,-1.4],.32,color);s.bar([u*.6,h+6,-1.4],[u,tip.y-.2,tip.z*.94],.09,dark);s.bar([u*.6,h+6,-1.4],[u,h+1,7.6],.09,dark)}
  s.box(0,h+6,-1.4,1.9,.4,.5,color);for(let i=0;i<8;i++){const k=i/7;s.box(0,h+.7+(tip.y-h-.7)*k,-4.6+(tip.z+4.6)*k,2.7,.16,.2,dark)}
  s.box(0,h+1.9,5.2,3.4,1.7,3.4,0xd9d2bd);s.box(0,h+2.8,5.2,3.7,.14,3.7,dark);for(let i=0;i<5;i++)s.box(-1.2+i*.6,h+1.9,6.92,.34,.6,.04,0x3a3c3a);
  s.box(0,h+.1,.6,2,.4,1.8,dark);s.box(1.5,h-.9,-.8,1.2,1.5,1.4,0xd9d2bd);s.box(1.5,h-.9,-1.52,1,.9,.05,0x2b4552);s.box(1.5,h-.9,.9-1.7,1.24,.7,1.1,0x2b4552);
  for(const u of [-1,1])for(const v of [-.1,1.3])s.bar([u*.8,h,v],[u*1.6,5.4,v],.04,0x3a3c3a);s.box(0,5.3,.6,5.8,.3,1.7,0xe0aa35);
  // A caged ladder up the outside of the portal, and a railed walkway along its top beam.
  const deck=h+.42,rail=0xe0aa35;s.box(-4,deck-.04,0,1.3,.08,7.6,0x6d6a60);for(const v of [2.68,3.12])s.bar([-4.85,.1,v],[-4.85,deck+1,v],.06,rail);
  for(let y=.4;y<deck;y+=.52)s.bar([-4.85,y,2.68],[-4.85,y,3.12],.04,rail);for(const y of [1.6,4,6.4,8.8])s.bar([-4.85,y,3.12],[-4.3,y,3.4],.06,0x3a3c3a);
  for(let y=2.6;y<deck;y+=1.4){s.bar([-4.85,y,2.6],[-5.55,y,2.6],.03,rail);s.bar([-5.55,y,2.6],[-5.55,y,3.2],.03,rail);s.bar([-5.55,y,3.2],[-4.85,y,3.2],.03,rail)}
  for(const y of [.5,1]){s.bar([-4.62,deck+y,2.6],[-4.62,deck+y,-3.8],.045,rail);s.bar([-4.62,deck+y,3.2],[-4.62,deck+y,3.8],.045,rail);s.bar([-3.38,deck+y,-3.8],[-3.38,deck+y,3.8],.045,rail);for(const v of [-3.8,3.8])s.bar([-4.62,deck+y,v],[-3.38,deck+y,v],.045,rail)}
  for(const u of [-4.62,-3.38])for(const v of [-3.8,-1.9,0,1.9,3.8])s.bar([u,deck,v],[u,deck+1,v],.05,rail);
  const at=(a,b,y=0)=>V(x+a,b-80,y);
  addTower({name:'Crane walkway',base:0,yaw:Math.PI/2,away:V(-1,0),way:[{p:at(-5.6,2.9)},{p:at(-5.25,2.9,deck),ladder:true},{p:at(-4,2.9,deck)}],spots:[1.4,-.6,-2.6].map(b=>at(-4,b,deck)),
   boxes:[new T.Box3(at(-5.6,2.6),at(-4.6,3.2,deck)),new T.Box3(at(-4.7,-3.8,deck-.6),at(-3.3,3.8,deck+1.2))]});
  s.mesh(g);return g
 }
 function lighthouse(x,z){
  // The old county light watches over the squad's landing.
  const g=site(x,z,4.3,4.3,14),s=sculpt(9),rows=[];
  for(let i=0;i<=14;i++)rows.push([.5+i*.82,2.05-.062*i,i%2?0xe6dfca:0xf1ead6]);
  s.turned(0,0,[[0,2.5],[.5,2.4],[.5,2]],0xa39b8b,20);s.turned(0,0,rows,ivory,20);
  s.turned(0,0,[[11.9,1.2],[12.1,1.9],[12.3,1.9],[12.3,1]],0x3a3f40,20);s.turned(0,0,[[12.3,1.02],[14,1.02]],0x9fc3c4,10);
  for(let i=0;i<10;i++){const a=i*.628;s.bar([1.04*Math.sin(a),12.3,1.04*Math.cos(a)],[1.04*Math.sin(a),14,1.04*Math.cos(a)],.06,0x2f3436);s.bar([1.8*Math.sin(a),12.3,1.8*Math.cos(a)],[1.8*Math.sin(a),13.1,1.8*Math.cos(a)],.04,0x2f3436);s.bar([1.8*Math.sin(a),13.1,1.8*Math.cos(a)],[1.8*Math.sin(a+.628),13.1,1.8*Math.cos(a+.628)],.04,0x2f3436)}
  s.turned(0,0,[[14,1.3],[14.2,1.3],[15,.4],[15.3,.3],[15.6,.12],[16.6,.03]],0x7c3528,14);s.turned(0,0,[[12.7,.35],[13.7,.35],[13.71,.01]],0xffe6a0,10);
  for(const [a,y] of [[0,5],[1.3,8.4],[-1.2,7],[.2,10.4],[3,4.6]]){const r=2.05-.075*y;s.box(r*Math.sin(a),y,r*Math.cos(a),.5,.9,.14,0x2b4552,0,a);s.box(r*Math.sin(a),y+.5,r*Math.cos(a),.7,.12,.2,0xb9b09a,0,a)}
  // The door at the foot leads up inside to the lamp room and its gallery.
  s.box(0,1.5,2.02,1.1,2.1,.3,0x14100d);s.box(0,2.65,2.06,1.4,.2,.4,0xb9b09a);s.box(0,.25,2.6,1.5,.3,.7,0xa39b8b);for(const q of [-1,1])s.box(q*.6,1.5,2.08,.12,2.1,.36,0xb9b09a);
  s.box(0,13.1,1.03,.62,1.6,.06,0x5b3c2a);s.box(.2,13.1,1.07,.05,.14,.04,0xe4ab49);
  const door=new T.Group(),k=sculpt(12);door.name='Lighthouse door';g.add(door);door.position.set(-.54,.42,2.2);
  k.box(.54,1.06,0,1.06,2.08,.08,0x5b3c2a);for(let i=0;i<4;i++)k.box(.15+i*.26,1.06,.045,.2,2,.02,0x6b4833);for(const y of [.4,1.7])k.box(.5,y,.06,.94,.08,.02,0x2f3436);k.geo(sceneryBall,.95,1,.09,.06,.06,.06,0xe4ab49);k.mesh(door);
  const at=(a,b,y=0)=>V(x+a,z+b,y),top=12.32,ring=a=>at(1.42*Math.sin(a),1.42*Math.cos(a),top);
  addTower({name:'Lighthouse gallery',base:0,yaw:Math.PI,away:V(0,1),swing:door,way:[{p:at(0,3.2)},{p:at(0,2.3,.4)},{p:at(0,.7,.4)},{p:at(0,.7,top),ladder:true},{p:at(0,1.42,top)}],spots:[ring(0),ring(1),ring(-1)],
   boxes:[new T.Box3(at(-.75,1.9),at(.75,2.9,2.7)),new T.Box3(at(-1.9,-1.9,11.9),at(1.9,1.9,14.6))]});
  s.mesh(g);signBoard(g,'PORT ISABEL  •  1852',0,2.4,3.05,2.2)
 }
 // A stair winds up to the shoulder of a gas sphere, then climbs straight over the crown to a railed deck.
 function sphereStair(s,x,z,r,y){
  const steel=0x6d6a60,rail=0xd6a63d,start=-1.1,turn=8.6/r,high=y+r*.68,top=y+r+.1,pt=(a,k,h)=>V(x+k*Math.sin(a),z+k*Math.cos(a),h);
  const out=h=>h<y?r:Math.sqrt(Math.max(0,r*r-(h-y)**2)),way=[],end=start+turn,n=Math.round(high/.24),line=[];
  for(let i=0;i<=n;i++){const h=.12+i*(high-.12)/n,a=start+turn*i/n,k=out(h)+.42;s.box(x+k*Math.sin(a),h,z+k*Math.cos(a),.42,.05,.8,steel,0,a+Math.PI/2);if(i%4===0||i===n)way.push({p:pt(a,k,h+.03)});if(i%3===0)line.push(pt(a,k+.38,h))}
  // Over the crown the steps run along the meridian.
  const from=out(high)+.42,m=8;for(let i=1;i<=m;i++){const k=from+(1-from)*i/m,h=Math.max(high+(top-high)*i/m,y+Math.sqrt(Math.max(0,(r+.12)**2-k*k)));s.box(x+k*Math.sin(end),h,z+k*Math.cos(end),.8,.05,.36,steel,0,end);if(i%2===0)way.push({p:pt(end,k,h+.03)})}
  for(const e of [-1,1]){const side=(k,h)=>pt(end,k,h).add(V(e*.4*Math.cos(end),-e*.4*Math.sin(end)));let last;for(const w of way.slice(-m/2)){const k=Math.hypot(w.p.x-x,w.p.z-z),q=side(k,w.p.y);s.bar([q.x,q.y,q.z],[q.x,q.y+.9,q.z],.04,rail);if(last)s.bar([last.x,last.y+.9,last.z],[q.x,q.y+.9,q.z],.04,rail);last=q}}
  line.forEach((p,i)=>{s.bar([p.x,p.y,p.z],[p.x,p.y+.95,p.z],.04,rail);const q=line[i+1];if(q)s.bar([p.x,p.y+.95,p.z],[q.x,q.y+.95,q.z],.04,rail)});
  s.turned(x,z,[[top-.2,1.15],[top,1.15],[top,.001]],steel,16);
  for(let i=0;i<8;i++){const a=i=>end+.5+i*(2*Math.PI-1)/7,p=pt(a(i),1.1,top),q=pt(a(i+1),1.1,top);s.bar([p.x,p.y,p.z],[p.x,p.y+.9,p.z],.04,rail);if(i<7)s.bar([p.x,p.y+.9,p.z],[q.x,q.y+.9,q.z],.04,rail)}
  let reach=r+.42;const foot=()=>pt(start-.8/r,reach,0);
  climbTanks.push(()=>{while(hit(foot().x,foot().z,.3)&&reach<r+3)reach+=.2;const p=foot();
   addTower({name:'Gas sphere',base:0,away:V(Math.sin(start),Math.cos(start)),way:[{p},...way],spots:[2.1,-2.1,Math.PI].map(a=>pt(end+a,.6,top)),boxes:[new T.Box3(V(p.x-.7,p.z-.7,0),V(p.x+.7,p.z+.7,1.6)),new T.Box3(V(x-r*.7,z-r*.7,y),V(x+r*.7,z+r*.7,top+1))]})})
 }
 function tankFarm(){
  const s=sculpt(51),g=site(0,0),steel=0x6d6a60;
  // Branch lines leave each tank overhead, so people can walk under them.
  const rack=-29,orange=0xb4762f,green=0x7d8f86;
  const branch={'GULF 4':[-10.6,-.45,green],'5':[-9.4,.45,green],'GULF 6':[-19,-.45,green],'GULF 7':[-26,0,orange]};
  for(const [x,z,r,h,c,stair,name] of [[-37,13,4.3,6.8,0xd3cab2,.4,'GULF 1'],[-25,15.4,5,5.6,0xc7bea6,1.3],[-15,3,3.6,7.4,0xd9d1ba,.5,'GULF 3'],[-35,-3.4,5.1,6,0xcbc2aa,2,'GULF 4'],[-20.6,-9.4,4.2,6.8,0xd3cab2,.2,'5'],[-37.4,-19,4.4,7.2,0xd9d1ba,1,'GULF 6'],[-22.4,-24.6,5.2,5.6,0xcbc2aa,.5,'GULF 7'],[-11.6,-28.6,3,5.2,0xb9b09a,5.6],[15,-29,4.4,6.4,0xd3cab2,.4,'BRINE'],[37,-3.6,3,5.6,0xb9c0b4,.6]]){
   const b=branch[name];
   const tank=vat(x,z,r,h,c,{band:x<0?0xa9502f:0x3f7f84,stair,name:name?.length>1?name:'',water:name==='BRINE',extra:b&&(s=>{
    const [tz,o,color]=b,end=[rack+o-x,tz-z],a=Math.atan2(end[0],end[1]),wall=[(r-.1)*Math.sin(a),(r-.1)*Math.cos(a)];
    pipeRun(s,[[wall[0],2.7,wall[1]],[end[0],2.7,end[1]],[end[0],.6,end[1]]],.12,color);
    s.bar([wall[0]*1.02,2.7,wall[1]*1.02],[wall[0]*1.1,2.7,wall[1]*1.1],.5,0x6d6a60);
    const k=[end[0]*.5+wall[0]*.5,end[1]*.5+wall[1]*.5];handwheel(s,k[0],3.18,k[1],.22,0xb5352a,a);s.bar([k[0],2.7,k[1]],[k[0],3.18,k[1]],.07,0x6d6a60)
   })});
   climbTanks.push([tank,stair])
  }
  // The rack runs from a valve manifold to a pit at the curb, then goes under
  // the apron to the loading arms at the boat slip.
  for(const o of [-.45,0,.45]){
   const c=o?green:orange,y=.52+.12*(o===0);
   pipeRun(s,[[rack+o,y,-9.4],[rack+o,y,-38.4],[rack+o,.02,-38.4]],.12,c);
   s.bar([rack+o,y,-9.5],[rack+o,y,-9.3],.42,steel);
   for(const z of [-12.6,-36.6]){s.bar([rack+o,y,z-.2],[rack+o,y,z+.2],.36,shadeHex(c,.7));s.bar([rack+o,y,z],[rack+o,y+.42,z],.06,steel);handwheel(s,rack+o,y+.46,z+.02,.17,o?0xb5352a:0xe2aa34)}
  }
  for(const z of [-10,-15,-20,-25,-30,-35])s.box(rack,.2,z,1.7,.4,.3,0x9d9585);
  s.box(rack,.1,-38.4,2.3,.2,1.7,0x9d9585);s.box(rack,.21,-38.4,1.9,.03,1.3,0x3a3833);for(let i=0;i<9;i++)s.box(rack-.84+i*.21,.235,-38.4,.05,.02,1.3,0x6d6a60);
  blocks.push({x:rack,z:-23.8,w:1.8,d:30.4,h:.8});
  loadingArms(s,rack);
  for(const [x,z,w,d] of [[-26,21.4,20,.4],[-43.4,2,.4,15],[-16,-17.4,10,.4]]){s.box(x,.3,z,w,.6,d,0xa39b88);s.box(x,.62,z,w+.1,.07,d+.12,0xb6ae9a);blocks.push({x,z,w,d,h:.65})}
  // Gas plant: two spheres, a column, its exchangers and a flare.
  for(const [x,z,r] of [[16,9.6,3.4],[27.4,12,3.8]]){
   const y=r+1.5,b=new T.SphereGeometry(1,24,16);s.geo(b,x,y,z,r,r,r,(p,n)=>Math.abs(n.y)<.5?0xe2dbc6:0xd6ceb8,0,0,0,.015);
   s.turned(x,z,[[y-.2,r*1.004],[y+.2,r*1.004]],0x3f7f84,24);
   for(let i=0;i<8;i++){const a=i*Math.PI/4+.2;s.bar([x+r*.96*Math.sin(a),0,z+r*.96*Math.cos(a)],[x+r*.96*Math.sin(a),y,z+r*.96*Math.cos(a)],.26,0xcfc6ae);s.bar([x+r*.96*Math.sin(a),.4,z+r*.96*Math.cos(a)],[x+r*.96*Math.sin(a+.785),y-.7,z+r*.96*Math.cos(a+.785)],.06,steel)}
   sphereStair(s,x,z,r,y);
   blocks.push({x,z,w:r*1.9,d:r*1.9,h:y+r})
  }
  for(const [x,z,r,h] of [[17,-5,.95,11],[20.4,-7.4,.7,8.4]]){
   s.turned(x,z,[[0,r+.35],[.5,r+.35],[.5,r],[h,r],[h+.5,r*.6],[h+.6,.001]],0xc9c8bc,16);
   for(let y=2.6;y<h;y+=2.4){s.turned(x,z,[[y,r],[y,r+.62],[y+.1,r+.62],[y+.1,r]],steel,14);for(let i=0;i<9;i++){const a=i*.7;s.bar([x+(r+.58)*Math.sin(a),y,z+(r+.58)*Math.cos(a)],[x+(r+.58)*Math.sin(a),y+.8,z+(r+.58)*Math.cos(a)],.035,0xd6a63d)}s.turned(x,z,[[y+.78,r+.6],[y+.83,r+.6]],0xd6a63d,14)}
   s.bar([x+r+.2,.3,z],[x+r+.2,h,z],.2,0xb4762f);s.bar([x+r+.2,h-.1,z],[x,h+.4,z],.2,0xb4762f);blocks.push({x,z,w:r*2+.6,d:r*2+.6,h})
  }
  for(const [x,z] of [[24.6,-5.6],[24.6,-7.6]]){s.bar([x-1.9,1,z],[x+1.9,1,z],1.05,0xa7a99c);for(const f of [-1.9,1.9])s.bar([x+f-.06,1,z],[x+f+.06,1,z],1.24,steel);for(const f of [-1.2,1.2])s.box(x+f,.3,z,.3,.6,.9,0x9d9585)}
  blocks.push({x:24.6,z:-6.6,w:4.2,d:3.2,h:1.6});pipeRun(s,[[22.7,1,-5.6],[21.7,1,-5.6],[21.7,.4,-5.6],[17.2,.4,-5.6]],.11,orange);
  // Product runs from the spheres through the pumps to the columns. Spare gas
  // leaves the short column and burns at the flare.
  pipeRun(s,[[22.7,1,-7.6],[21.9,1,-7.6],[21.9,1.6,-7.6],[20.6,1.6,-7.5]],.09,orange);
  overheadLine(s,[[16,1.7,9.6],[16,.5,9.6],[16,.5,5.6],[16,2.8,5.6],[22.4,2.8,1.6],[22.4,1,1.5]],.12,green,[[18.6,3.4,2.8]]);
  overheadLine(s,[[27.4,1.9,12],[27.4,.5,12],[27.4,.5,7.6],[27.4,2.8,7.6],[27.4,2.8,4],[27.4,1.2,3.5]],.12,green,[[27.4,5.6,2.8]]);
  overheadLine(s,[[23.8,1.7,1.5],[23.8,3,1.5],[23.8,3,-2.6],[17.4,3,-4.2]],.1,orange,[[23.8,-1.6,3],[20,-3.5,3]]);
  overheadLine(s,[[28.4,1.7,3],[28.4,3.3,3],[29,3.3,-3.6],[26.3,3.3,-6.6],[26.3,1.1,-6.8]],.1,orange,[[29,-2.6,3.3]]);
  overheadLine(s,[[20.4,7.6,-7.4],[22.2,7.6,-9.6],[22.2,4.6,-9.6],[22.2,4.6,-31.4],[34,4.6,-33]],.1,0xc9c8bc,[[22.2,-12.6,4.6],[22.2,-19.6,4.6],[22.2,-26.6,4.6],[25.4,-31.8,4.6]]);
  pumpSet(s,27.6,3.2,.3,0x3f7f84,1.05);pumpSet(s,23,1.4,.1,0x9a5a3a,1.05);blocks.push({x:27.6,z:3.2,w:3,d:2.1,h:1.6},{x:23,z:1.4,w:2.9,d:1.5,h:1.6});
  s.bar([34,0,-33],[34,14,-33],.42,steel);for(let i=0;i<3;i++)s.bar([34,11,-33],[34+4.4*Math.sin(i*2.1),0,-33+4.4*Math.cos(i*2.1)],.04,0x4b463e);s.turned(34,-33,[[14,.2],[14.2,.4],[14.8,.36]],0x34383a,10);blocks.push({x:34,z:-33,w:.9,d:.9,h:8});
  s.mesh(g);
  let puff=0;waves.push(()=>{if(clock<puff||kids)return;puff=clock+.16;const p=V(34,-33,14.8);if(D(focus,p)<zoom*1.5)billow(p,V(.7,-.1,2.2),'flame',1.5+.5*Math.sin(clock*9),.62,.8)});
  cabin(28,-19,8,5,0x9aa39a,'PUMP HOUSE',0x5b6462,1,'metal')
 }
 // Swivelling arms fill tankers from the pipes that surface beside the slip.
 function loadingArms(s,x){
  const z=-68.4,dark=0x3a4246;
  s.box(x-3,.1,z,7.2,.2,1.5,0x9d9585);blocks.push({x:x-3,z,w:7.2,d:1.5,h:1.4});
  for(const [i,o] of [-5.4,-3,-.6].entries()){
   const u=x+o,c=i===1?0xb4762f:0x7d8f86;
   s.turned(u,z,[[.2,.42],[.3,.42],[.3,.2],[2.6,.2],[2.6,.3],[2.8,.3],[2.8,.001]],c,12);
   s.bar([u,2.7,z],[u,5.2,z-.9+.5*i],.26,c);s.bar([u,5.2,z-.9+.5*i],[u,2.6,z-2.9],.2,c);s.bar([u,2.6,z-2.9],[u,2.1,z-2.9],.34,dark);s.geo(sceneryBall,u,5.2,z-.9+.5*i,.24,.24,.24,dark);
   s.bar([u,5.2,z-.9+.5*i],[u,5.6,z+.8],.14,dark);s.box(u,5.5,z+.95,.5,.6,.5,0xe2aa34);handwheel(s,u,1.3,z+.36,.24,0xb5352a);s.bar([u,1.3,z],[u,1.3,z+.36],.07,dark)
  }
  for(let k=0;k<5;k++)s.turned(x-6.4+k*1.7,z+1.2,[[0,.09],[.9,.09],[.95,.001]],0xe2b13c,8)
 }
 function yards(){
  const rust=0x994426,ochre=0xb88335,blue=0x395c75,green=0x4f6f4e,sand=0xa9a183;
  // East export lot in blocks that turn with the road. An aisle runs down x 66.
  for(const [x,z,c,h,t] of [[55,-36,teal,2],[55,-33.2,rust,3],[55,-30.4,blue,1],[62,-34,ochre,1,1],[73,-37,blue,2,1],[76,-37,teal,3,1],[79,-37,rust,1,1],[86,-34,ochre,2,1],[86,-27,blue,1,1],
   [77,-27,green,2],[77,-24.2,rust,1],[58,-20,sand,2],[58,-17.2,teal,1],[78,-13,blue,3],[78,-10.2,ochre,2],[85,-6,rust,1],[56,-4,rust,2,1],[59,-4,teal,3,1],[62,-4,blue,1,1],[86,3,teal,2,1],[74,2,sand,1]])container(x,z,c,h,t);
  loadingBay(57,8,teal);loadingBay(72,-18.6,rust);
  // West lot. Refrigerated stacks along the fence, loose boxes near the road.
  for(const [x,z,c,h,t] of [[-87,-34,sand,3,1],[-84,-34,ivory,2,1],[-87,-27,ivory,2,1],[-87,-20,sand,3,1],[-74,-36,rust,2],[-74,-33.2,blue,1],[-65,-37,teal,2,1],[-62,-37,rust,3,1],[-65,-23,ochre,1],[-65,-20.2,blue,2],[-60,-16.4,rust,1],
   [-78,-13,teal,2],[-78,-10.2,green,3],[-78,-7.4,rust,1],[-87,-6,blue,2,1],[-63,-3,sand,2,1],[-66,-3,teal,1,1],[-83,5,rust,2],[-83,7.8,ochre,1],[-70,11,blue,1],[-86,15,green,2,1]])container(x,z,c,h,t);
  loadingBay(-79,-26,green);
  // The quay. Staging blocks leave both gun approaches and the pier open.
  for(const [x,z,c,h,t] of [[-87,-61,ochre,1,1],[-84,-61,teal,3,1],[-81,-61,rust,2,1],[-88,-74,blue,2,1],[-85,-74,sand,1,1],[-70,-60,blue,1],[-67,-49,rust,2],[-67,-46.2,teal,1],[-47,-61,teal,2,1],[-44,-61,ochre,1,1],[-41,-56,rust,1],[-22,-69,blue,2],[-22,-66.2,rust,1],
   [10,-64,rust,1,1],[13.2,-64,blue,3,1],[16.4,-64,teal,2,1],[19.6,-66,ochre,1,1],[27,-68,sand,2],[27,-65.2,blue,3],[27,-62.4,rust,1],[36,-61,teal,1,1],[39,-61,ochre,2,1],
   [62.5,-61,teal,3,1],[65.7,-61,blue,2,1],[68.9,-61,rust,3,1],[72.1,-61,sand,1,1],[75.3,-61,ochre,2,1],[86,-65,blue,1,1],[84,-50,rust,2],[84,-47.2,teal,1],[60,-48,ochre,1],[88,-76,green,2,1]])container(x,z,c,h,t);
  loadingBay(-61,-55,rust);loadingBay(21,-56,blue);loadingBay(67,-50,ochre);
  for(const [x,z] of [[-75,-66],[-73,-66],[-75,-68.4],[-51,-50],[-49,-50],[-20,-76],[-18,-76],[-19,-78],[-11,-68],[8,-74],[10,-74],[41,-54],[43,-54],[61,-72],[63,-72],[62,-74],[82,-58],[-78,-79],[-6,-49],[29,-79],
   [-25.4,3],[-13,12],[-12,14.4],[12,2],[13,-14],[13,-16.4],[33,17],[37,-14.6],[-43,-28],[-58,-10],[-58,2],[-60,12],[51,-24],[66,12],[-32,-28]])fieldProp('crate',x,z);
  for(const [x,z] of [[-70,-55],[-48,-55],[-15,-49],[14,-53],[33,-52],[59,-56],[78,-54],[-13,-14],[-44,6],[-31,-14.4],[11,-21],[33,-8],[50,-12],[-57,-28],[-69,-13],[8,18],[52,16]])fieldProp('fuel',x,z);
  for(const [x,z] of [[-16,-15],[-15,-16],[-27,8.6],[32,-26],[33,-26],[20,-13],[-42,-10],[-70,-28],[80,8]])fieldProp('drum',x,z);
  for(const [x,z,k=0] of [[-10.6,18],[8.6,15],[-12,-6],[4.8,-3,1],[-12,-20],[7,-20],[-7,-37],[9,-38],[-44,-16],[-57.6,-6,1],[-44,16],[-58,-36],[38,-19],[53,-10,1],[37.6,-28.4],[53,-28],[36.6,14],[51.6,4],
   [-80,-81],[-70,-77],[-48,-74,1],[-16,-81],[-9,-75],[8,-79],[17,-73],[43.4,-73,1],[62,-79],[70,-73],[-54,-65],[-35,-65],[0,-66],[4,-58],[47,-62],[46,-52],[-46,-48],[80,-70],
   [-14,36],[12,33],[-32,29.6+3],[21,28],[-50,34],[50,31],[78,27],[-74,36],[12,52],[-9,50],[34,64],[-30,55]])fieldProp('sand',x,z,k);
  for(const [k,x,z,t=0] of [['wreck',12,24],['wreck',-3,34],['wreck',34,-14.6+3],['sedan',-57.4,18,1],['pickup',-60,-26,1],['truck',10,-9,0],['truck',-16.8,-35.9,2],['forklift',-24,-1.2],['van',50.4,-19,1],['pickup',36,6.4,1],['suv',-41,-44],['truck',30,-46,2],['pickup',-22,-48,1],['wreck',-80,29],['wreck',61,20]])fieldProp(k,x,z,t);
  gantry(37,0x3f7f8a,1);gantry(74,0xc8752c);
  cabin(-76,-52,10,7,0x976454,'BONDED WAREHOUSE',0x455561,1,'metal');cabin(-17,-58,14,8,0x7f9196,'TRANSIT SHED 2',0x4c5a5e,1,'metal');
  cabin(12,-46,6,4.4,0x998971,'CUSTOMS');cabin(-14,-43.6,5,3.8,0xb8a988,'PILOTS',0x3f5a5f);supplies.push(fieldCache(13,-42.4,'Customs locker'));
  controlTower(39,-46,'PORT CONTROL');
  supplies.push(fieldCache(5.4,-77.4,'Pier stores'));
  chainlink([[-90,-41],[-79,-41]]);chainlink([[-70,-41],[-57,-41]]);chainlink([[52,-41],[63,-41]]);chainlink([[70,-41],[90,-41]]);chainlink([[10,-34],[10,-24]]);
  trawler(slip.x-1.4,-80.2,0x3c6f7c,.02);trawler(-88,-103,0x8c3f30,1.9,1.15);trawler(-78,-96,0x4d6b4a,-1.2,1.1)
 }
 function town(){
  // Shrimpers' cottages wander along the gravel. No two lots line up.
  const paint=[0xd9c79a,0x9fb6ad,0xc98f6a,0xb8c08c,0xd6b9a0,0xa9b7c2,0xe0d6bb];
  for(const [i,[x,z,w,d,r]] of [[-24,71,7.4,5.6,0x6a4a3a],[-36,74,6.6,5.2,0x4b5a5e],[-49,72,7.6,5.8,0x7a4436],[-63,68,6.8,5.4,0x59604a],[-77,72,7.2,5.6,0x6a4a3a],[-30,47,6.4,5,0x4b5a5e],[-46,51,7,5.4,0x74503a],[-70,46,7.4,5.6,0x5a5148],[-84,48,6.2,5,0x7a4436],[-13,79,6.4,5.2,0x59604a]].entries())cabin(x,z,w,d,paint[i%7],i===2?'BAIT  •  ICE':i===7?'LAGUNA SHRIMP CO.':'',r,1,'house');
  // Shrimp shed and drying racks.
  cabin(-60,38,11,6.4,0xaab7b2,'NET LOFT',0x7a4436,1,'metal');
  const s=sculpt(88),g=site(0,0);
  for(const [x,z] of [[-80,38.6],[-56,79.6],[-41,40]]){for(const f of [-2.2,0,2.2]){s.bar([x+f,0,z],[x+f,1.9,z],.12,0x7a5c3f);s.bar([x+f,0,z+.7],[x+f,1.7,z],.08,0x7a5c3f)}s.bar([x-2.5,1.8,z],[x+2.5,1.8,z],.09,0x7a5c3f);for(let i=0;i<24;i++){const u=-2.2+i*.19;s.bar([x+u,1.8,z],[x+u+.3*Math.sin(i*3),.4+.3*Math.abs(Math.sin(i)),z+.34],.05,i%3?0x4c8069:0x376353);if(i%4===0)s.geo(sceneryBall,x+u,1.72,z+.08,.1,.1,.1,0xd9702c)}blocks.push({x,z:z+.2,w:5.2,d:.9,h:1.3})}
  // Skiffs hauled out for paint.
  for(const [x,z,c] of [[-42,82,0x3f7f84],[-68,81,0xb5462e],[-18,41,0xd8c07a]]){const V3=(a,b,k)=>new T.Vector3(x+a,b,z+k);s.loft([[-2.4,.75,.95],[-.8,.9,.9],[1.2,.8,1],[2.5,.06,1.3]].map(([u,w,h])=>[V3(u,.35,-w*.5),V3(u,h,-w),V3(u,h,w),V3(u,.35,w*.5)]),(i,j)=>j===1?0x9b7a52:j===3?shadeHex(c,.6):c);for(const u of [-1.5,1])s.box(x+u,.17,z,.3,.34,1.6,0x7a5c3f);for(const u of [-1.4,.2])s.box(x+u,.98,z,.3,.06,1.5,0xc7b48a);blocks.push({x,z,w:5,d:1.9,h:1.05})}
  // Benches and flower beds around the light.
  for(const [x,z] of [[22.4,79],[31.6,71]]){s.box(x,.45,z,1.6,.07,.5,0x8a6242);s.box(x,.78,z-.24,1.6,.4,.07,0x8a6242);for(const f of [-.65,.65])s.box(x+f,.22,z,.1,.44,.46,0x34383a);blocks.push({x,z,w:1.6,d:.6,h:.9})}
  s.mesh(g);lighthouse(27,75);
  for(const [x,z] of [[20,73],[33,78],[23,83],[34,69],[19,80],[50,66],[56,82],[85,82],[-30,79],[-43,77],[-58.6,72.6],[-70,76],[-86,79],[-20,65],[-38,56],[-54,45],[-77,52],[-16,48],[14,42],[36,47],[54,48],[88,46],[-88,24.4],[61,30],[45,38],[82,34],[-24,84],[46,84]])plantCover('palm',x,z,5.4+1.8*Math.abs(Math.sin(x)),1.1,.55,.55,2.4);
  for(const [x,z] of [[-28,66],[-42,68],[-55,66.6],[-71,65],[-83,67],[-35,51],[-52,55],[-64,50],[24,71],[30,80],[64.6,61.4],[79,61]])plantCover('bush',x,z,1.1,1.1,1.2,1.2,.8);
  cabin(-23,35.2,6.4,4.4,0xc7b394,'FIRST AID',0x7a4436);supplies.push(fieldCache(-23,39.2,'Clinic supplies'));
  office=securityOffice(29.2,31.5);cabin(20,43,7,4.6,0xc2a578,'GULF FREIGHT',0x536367);cabin(44,46,8,5,0x8fa0a0,'CHANDLERY',0x4c5a5e,1,'metal');cabin(66,42,9,5.6,0xba9564,'CANNERY',0x6b4a3a,1,'metal');
  cabin(72,67,13,6.4,0xdac091,'PORT ADMINISTRATION',0x374d62);
  for(const [k,x,z,t] of [['sedan',64.5,75.6,1],['suv',67.5,75.6,1],['pickup',73.5,75.6,1],['van',82.5,75.6,1],['pickup',-31,70.4+13,0],['suv',-56,62.4+10,1],['sedan',-20.4,53.6,0],['pickup',-78,42,0],['truck',56,38,1],['van',35.6,40.8,1],['truck',82,40,0],['suv',14.8,60.4+8,1],['sedan',40,69,0]])fieldProp(k,x,z,t);
  for(const [x,z,c,h,t] of [[54,72,0x8a4931,1,1],[-86,41,0x766744,2,1],[74,48.4,0x48677a,1],[86,70,0x966333,2,1]])container(x,z,c,h,t);
  for(const [x,z] of [[-52,38],[-64.6,45],[36.4,30],[59,44],[24,47],[49,51],[-36,43],[60,52],[-10,42],[16,36]])fieldProp('crate',x,z);
  for(const [x,z] of [[13,48],[-12,56],[40,41],[73,37],[-49,46]])fieldProp('fuel',x,z);
  for(const [i,[x,z]] of [[69,71.6],[70.3,72.1],[-73,-47],[-74.7,-47.1]].entries()){
   const w=ranchHand(x,z,0x374459,i%2?0x302523:0x655239,'dock');
   w.root.name='Dock worker';w.root.rotation.y=i%2?-.65:.57;w.pose(i,false,'fear');workers.push(w)
  }
 }
 // ------------------------------------------------------- The relief fleet
 // Bow toward -X, waterline at y 0. A destroyer, or a smaller frigate.
 function warship(kind,number){
  const big=kind==='destroyer',L=big?52:38,B=big?3.3:2.5,g=new T.Group();scene.add(g);g.name=kind;
  const s=sculpt(number),V3=(x,y,z)=>new T.Vector3(x,y,z),grey=0x8d989c,lite=0xa7b0b2,dark=0x6c777b,deck=0x5c6467,ink=0x24292b,glass=0x22343d;
  const D0=big?2.3:1.9,shape=[[.5,.86,.98],[.44,.95,1],[.2,1,1],[-.1,1,1.02],[-.28,.86,1.12],[-.4,.5,1.32],[-.47,.2,1.5],[-.515,.02,1.64]];
  s.loft(shape.map(([k,w,h])=>{const x=k*L,b=w*B,y=D0*h,rake=(1-w)*1.6;return [V3(x+rake,-.5,-b*.62),V3(x+rake*.8,.24,-b*.72),V3(x,y,-b),V3(x,y,b),V3(x+rake*.8,.24,b*.72),V3(x+rake,-.5,b*.62)]}),(i,j)=>j===2?deck:j===0||j===4?0x2a2c2d:j===5?0x5a2a24:grey);
  const at=x=>{const k=x/L;let i=1;while(i<shape.length-1&&shape[i][0]>k)i++;const a=shape[i-1],b=shape[i],t=clamp((a[0]-k)/(a[0]-b[0]),0,1);return [B*(a[1]+(b[1]-a[1])*t),D0*(a[2]+(b[2]-a[2])*t)]};
  // Lifelines all round, hull number forward.
  for(const f of [-1,1])for(let x=L*.49;x>-L*.48;x-=1.3){const a=at(x),b=at(x-1.3);s.bar([x,a[1],f*a[0]*.97],[x,a[1]+.72,f*a[0]*.97],.035,lite);for(const y of [.38,.72])s.bar([x,a[1]+y,f*a[0]*.97],[x-1.3,b[1]+y,f*b[0]*.97],.022,lite)}
  // Sloped houses: base rectangle, height, inward lean.
  const house=(x,w,d,y,h,lean=.3,c=lite,top=deck)=>{const p=(k,yy)=>[V3(x-w/2+k,yy,-d/2+k),V3(x+w/2-k,yy,-d/2+k),V3(x+w/2-k,yy,d/2-k),V3(x-w/2+k,yy,d/2-k)];const a=p(0,y),b=p(lean,y+h);for(let i=0;i<4;i++){const j=(i+1)%4;s.quad(a[i],b[i],b[j],a[j],i%2?c:shadeHex(c,.93))}s.quad(b[0],b[3],b[2],b[1],top);
   for(const f of [-1,1])for(let i=0;i<w/2.6;i++){const u=x-w/2+1.1+i*2.4;if(u<x+w/2-.7){s.box(u,y+.72,f*(d/2-lean*.36+.02),.5,1.1,.06,dark,f*-.1);s.geo(sceneryRod,u+1.1,y+h*.62,f*(d/2-lean*.6+.03),.26,.05,.26,ink,Math.PI/2)}}};
  const y0=D0,z0=B*1.62;
  if(big){
   house(-7.6,9,z0,y0,2.5);house(-8,7.4,z0*.94,y0+2.5,2.2,.42);house(-8.2,5.4,z0*.8,y0+4.7,1.5,.2);
   for(let i=0;i<9;i++)s.box(-10.86,y0+5.5,-2+i*.5,.07,.55,.4,glass);for(const f of [-1,1])for(let i=0;i<7;i++)s.box(-10.3+i*.62,y0+5.5,f*(z0*.4-.08),.46,.5,.07,glass);
   // The flat eight-sided radar faces.
   for(const f of [-1,1])for(const [u,yaw] of [[-11.3,-.78],[-4.7,.78]])s.geo(sceneryRod,u+.5,y0+3.7,f*2.05,1.75,.12,1.75,0xb7b29c,Math.PI/2,0,f*yaw*-1);
   house(1.6,5,z0*.8,y0,2.3);house(9.4,9.4,z0*.94,y0,2.4);house(9.6,5.2,z0*.7,y0+2.4,1.6,.24)
  }else{house(-5,8,z0*.92,y0,2.3);house(-5.6,5,z0*.86,y0+2.3,1.8,.3);for(let i=0;i<7;i++)s.box(-8,y0+3.3,-1.5+i*.5,.07,.5,.4,glass);for(const f of [-1,1])for(let i=0;i<6;i++)s.box(-7.5+i*.62,y0+3.3,f*(z0*.43-.14),.46,.46,.07,glass);house(4.4,8.6,z0*.9,y0,2.5)}
  // Raked funnels, soot caps and intakes.
  for(const [x,y] of big?[[1.4,2.3],[8.6,4]]:[[3.4,2.5]]){
   const p=(k,h,o)=>[V3(x-1.3+k+o,y0+y+h,-1.05+k*.5),V3(x+1.3-k+o,y0+y+h,-1.05+k*.5),V3(x+1.3-k+o,y0+y+h,1.05-k*.5),V3(x-1.3+k+o,y0+y+h,1.05-k*.5)];
   s.loft([p(0,0,0),p(.3,2,.4),p(.34,2.04,.4),p(.36,2.5,.46)],i=>i===3?ink:lite);for(const f of [-.45,.45])s.bar([x+.5+f,y0+y+2.4,0],[x+.56+f,y0+y+2.9,0],.62,0x1b1e1f);
   for(const f of [-1,1])for(let i=0;i<4;i++)s.box(x+.1,y0+y+.4+i*.22,f*(1.02-.03*i),1.5,.08,.05,ink)
  }
  // Raked mast with yards, radomes and a turning radar.
  const mx=big?-4.6:-2.6,my=y0+(big?6.2:4.1),mt=my+(big?6.4:5);
  s.bar([mx-.4,my-1.4,0],[mx+1.2,mt,0],.34,dark);for(const f of [-1,1])s.bar([mx+1.4,my-2,f*.9],[mx+.9,my+3.2,0],.2,dark);
  for(const [h,w] of [[2,4.4],[3.5,3.2],[4.8,1.9]]){const k=h/6.4*(mt-my)/6.4*6.4;s.box(mx+.1+h*.18,my+k,0,.16,.14,w,dark);for(const f of [-1,1])s.turned(mx+.1+h*.18,f*w*.46,[[my+k,.12],[my+k+.32,.2],[my+k+.5,.13],[my+k+.56,.001]],0xe5e2d4,8)}
  s.turned(mx+1.2,0,[[mt,.1],[mt+.2,.42],[mt+.6,.42],[mt+.8,.001]],0xe5e2d4,10);s.bar([mx+1.2,mt,0],[mx+1.2,mt+1.8,0],.05,dark);
  // Forward gun, launch cells, close-in gun, boats, davits and stowed torpedoes.
  const gx=-L*.345,gy=at(gx)[1];s.turned(gx,0,[[gy,1.2],[gy+.1,1.2],[gy+.1,1.08],[gy+.24,1.08],[gy+.24,.9]],dark,20);
  for(let i=0;i<16;i++){const a=i*Math.PI/8;s.rod(gx+1.14*Math.sin(a),gy+.12,1.14*Math.cos(a),.07,.05,grey)}
  {
   // The gunhouse: a shell with cut corners, then its slot, barrel, sight, hatch, door and vents.
   const shell=(y,f,b,w,c)=>[[f+c,-w],[b-c*.6,-w],[b,-w+c*.6],[b,w-c*.6],[b-c*.6,w],[f+c,w],[f,w-c],[f,-w+c]].map(([x,z])=>V3(gx+x,gy+y,z)),along=(t,h=0)=>[gx-.7-3.5*t,gy+.86+.58*t+h,0];
   s.loft([shell(.22,-1.12,1.2,.86,.3),shell(.34,-1.16,1.24,.9,.32),shell(.86,-1.02,1.2,.86,.36),shell(1.42,-.6,1.02,.62,.26),shell(1.52,-.44,.9,.5,.2)],(i,j)=>i===1?dark:i===4?grey:j===7?grey:lite);
   s.box(gx-.86,gy+.98,0,.5,.66,.36,ink,0,0,-.5);s.bar(along(0),along(.2),.46,dark);s.bar(along(.18),along(.24),.52,grey);
   s.bar(along(.2),along(.52),.27,grey);s.bar(along(.5),along(.97),.2,grey);for(const t of [.34,.5])s.bar(along(t),along(t+.02),.32,dark);s.bar(along(.94),along(1.02),.27,dark);s.bar(along(1.015),along(1.025),.14,0x0c0e0f);
   s.box(gx+.45,gy+1.56,.2,.44,.07,.44,dark);s.bar([gx+.25,gy+1.62,.2],[gx+.65,gy+1.62,.2],.035,ink);s.box(gx-.1,gy+1.6,-.26,.26,.2,.2,dark);s.box(gx-.24,gy+1.62,-.26,.03,.11,.13,glass);
   s.box(gx+1.225,gy+.72,0,.05,.74,.46,dark);s.box(gx+1.26,gy+.74,.14,.03,.05,.12,ink);
   for(const f of [-1,1]){for(let i=0;i<4;i++)s.box(gx+.55,gy+.5+i*.1,f*.9,.46,.035,.04,ink);for(let i=0;i<4;i++)s.bar([gx-.3,gy+.42+i*.24,f*(.93-.035*i)],[gx,gy+.42+i*.24,f*(.93-.035*i)],.03,ink)}
  }
  const cells=(x,n,m)=>{const y=at(x)[1];s.box(x,y+.12,0,n*.62+.3,.24,m*.62+.3,dark);for(let i=0;i<n;i++)for(let j=0;j<m;j++)s.box(x+(i-(n-1)/2)*.62,y+.26,(j-(m-1)/2)*.62,.52,.05,.52,(i+j)%2?lite:grey)};
  cells(-L*.27,big?4:3,big?5:4);if(big)cells(15.8,5,5);
  for(const [x,y] of big?[[-12.6,2.6],[13,2.5]]:[[7.6,2.6]]){
   // Close-in gun: yoke on a turntable, ammunition drum, six clamped barrels and the radar dome on top.
   const e=x<0?-1:1,h=y0+y,ivory2=0xe5e2d4,along=(t,a=0,k=0)=>[x+e*(.3+t),h+.8+.12*t+k*Math.cos(a),k*Math.sin(a)];
   s.turned(x,0,[[h-.2,.62],[h-.02,.62],[h+.02,.54],[h+.16,.54],[h+.18,.3]],grey,18);for(let i=0;i<10;i++){const a=i*Math.PI/5;s.rod(x+.57*Math.sin(a),h+.005,.57*Math.cos(a),.05,.05,dark)}
   for(const f of [-1,1]){s.box(x,h+.6,f*.38,.5,.96,.09,ivory2);s.box(x-e*.1,h+.3,f*.4,.62,.34,.1,ivory2);s.bar([x,h+.82,f*.4],[x,h+.82,f*.47],.26,grey);s.box(x-e*.18,h+.52,f*.435,.14,.2,.03,dark)}
   s.bar([x-e*.04,h+.44,-.33],[x-e*.04,h+.44,.33],.5,grey);for(const f of [-.33,0,.33])s.bar([x-e*.04,h+.44,f-.015],[x-e*.04,h+.44,f+.015],.54,dark);s.bar([x+e*.18,h+.5,.16],[x+e*.3,h+.74,.12],.13,dark);
   s.box(x,h+.82,0,.72,.32,.4,ivory2);s.bar(along(0),along(.24),.34,dark);
   for(let i=0;i<6;i++){const a=i*Math.PI/3;s.bar(along(.2,a,.085),along(1.42,a,.085),.052,ink)}for(const t of [.5,.92,1.3])s.bar(along(t),along(t+.05),.26,dark);s.bar(along(.24),along(1.3),.07,grey);
   s.turned(x,0,[[h+1,.24],[h+1.06,.37],[h+1.16,.4],[h+1.72,.4],[h+1.95,.34],[h+2.1,.2],[h+2.16,.001]],ivory2,18);s.turned(x,0,[[h+1.16,.405],[h+1.2,.412],[h+1.24,.405]],dark,18)
  }
  for(const f of [-1,1]){
   const x=big?4.8:-.2,z=f*B*.72;s.loft([[-1.7,.3,.5],[1,.42,.5],[2,.05,.62]].map(([u,w,h])=>[V3(x-u,y0+.7,z-w*.6),V3(x-u,y0+.8+h,z-w),V3(x-u,y0+.8+h,z+w),V3(x-u,y0+.7,z+w*.6)]),(i,j)=>j===1?0x3a4144:0xd9682a);for(const u of [-1.2,1])s.bar([x+u,y0,z+f*.5],[x+u,y0+2.2,z],.12,dark);
   for(let i=0;i<4;i++){const u=(big?-6:-7)+i*1.1;s.bar([u,y0+(big?2.7:2.5),f*(z0/2+.12)],[u+.8,y0+(big?2.7:2.5),f*(z0/2+.12)],.5,0xeae6d8)}
   for(let i=0;i<3;i++)s.bar([(big?11:6)+i*.05,y0+.9+i*.34,f*(z0*.5+.2)],[(big?13.4:8.2),y0+.9+i*.34,f*(z0*.5+.2)],.3,dark)
  }
  // Flight deck markings, anchor, windlass and mooring bitts.
  const fx=L*(big?.415:.4),fy=at(fx)[1]+.02;for(let i=0;i<20;i++){const a=i*Math.PI/10;s.box(fx+2*Math.sin(a),fy,2*Math.cos(a),.56,.02,.12,ivory,0,a)}s.box(fx,fy,0,8,.02,.12,ivory);for(const f of [-1,1])s.box(fx,fy,f*(B-.5),8,.02,.1,ivory);s.box(fx,fy+.01,0,.3,.02,1.6,ivory);
  for(const f of [-1,1]){const a=at(-L*.43);s.box(-L*.43,a[1]*.72,f*a[0]*.98,.5,.7,.16,ink);s.box(-L*.43,a[1]*.55,f*a[0]*.94,.9,.18,.16,ink);for(const x of [-L*.4,-L*.2,L*.1,L*.46]){const q=at(x);for(const o of [-.22,.22])s.rod(x+o,q[1]+.2,f*q[0]*.86,.18,.4,ink)}}
  s.turned(-L*.4,0,[[at(-L*.4)[1],.4],[at(-L*.4)[1]+.5,.3],[at(-L*.4)[1]+.6,.4],[at(-L*.4)[1]+.7,.001]],dark,10);
  s.mesh(g);
  const sign=signText(number);for(const f of [-1,1]){const x=-L*.325,a=at(x),b=at(x-2.4),m=new T.Mesh(new T.PlaneGeometry(big?4.4:3.4,big?1.5:1.2),sign);m.position.set(x,a[1]*.6,f*(a[0]*.88+.17));m.rotation.set(0,(f>0?0:Math.PI)-f*Math.atan2(a[0]-b[0],2.4)*.8,0,'YXZ');m.rotateX(.3);g.add(m)}
  // Turning radar, colors on the staff and the brow.
  const radar=prop(mx+.35,0,my+.9,.16,2.6,.62,dark,box,g);
  const flag=ensign();flag.position.set(L*.48,at(L*.48)[1],0);g.add(flag);
  const brow=new T.Group();brow.position.set(6.5,D0+.05,B*.95);g.add(brow);
  if(big){const w=sculpt(6);w.box(0,0,2.7,1.2,.1,5.4,0x9b9484);for(let i=0;i<12;i++)w.box(0,.07,.3+i*.44,1.1,.05,.07,0x5b5e5a);for(const f of [-.6,.6]){for(let i=0;i<6;i++)w.bar([f,0,.2+i],[f,.9,.2+i],.05,0xd6d2c4);w.bar([f,.9,.1],[f,.9,5.3],.05,0xd6d2c4);w.box(f,.3,2.7,.04,.5,5.2,0xeae6d8)}w.mesh(brow)}
  // Line handlers forward and aft, deck hands at their jobs, a few waving in.
  const spot=(x,z,yaw,job,reach)=>[x,at(x)[1]+.02,z,yaw,job,reach],P=Math.PI;
  const crew=deckCrew(g,big?[spot(-20.2,1.25,.4,'haul'),spot(-21.4,-.5,1.9,'stand'),spot(-19.1,-1.3,-2.5,'haul'),spot(-9.6,2.98,0,'wave'),spot(-2.1,1.7,-.6,'stand'),spot(-1.7,2.95,.3,'wave'),spot(5.5,2.95,.5,'stand'),spot(7.7,2.98,-.3,'wave'),spot(-6,-2.95,P/2,'walk',3),
   spot(18.4,2.3,0,'wave'),spot(20.2,-1.2,2.2,'stand'),spot(21,-.5,-1.2,'stand'),spot(22.6,2.2,.2,'haul'),spot(24.4,.8,-.8,'stand'),spot(21.6,1.2,P/2,'walk',2.2)]
   :[spot(-14.6,.7,.7,'haul'),spot(-15.4,-.6,2.6,'stand'),spot(-13.6,-1,P,'wave'),spot(-3.4,2.12,.2,'stand'),spot(-3.2,-2.12,P,'wave'),spot(2.6,-2.14,-P/2,'walk',2),spot(13.2,-1.4,P-.4,'wave'),spot(14.6,.6,.9,'stand'),spot(16.2,1.3,.1,'haul'),spot(15.6,-1.3,P,'stand')]);
  Object.assign(g.userData,{radar,flag,brow,crew,length:L,beam:B,half:x=>at(clamp(x,-L*.5,L*.5))[0]*.86});g.visible=false;return g
 }
 function signText(n){
  const c=document.createElement('canvas');c.width=192;c.height=72;const x=c.getContext('2d');x.font='900 70px Arial';x.textAlign='center';x.fillStyle='#1f2426';x.fillText(n,99,63);x.fillStyle='#f2efe4';x.fillText(n,95,60);
  const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;return new T.MeshBasicMaterial({map,transparent:true})
 }
 function ensign(){
  const c=document.createElement('canvas');c.width=190;c.height=100;const x=c.getContext('2d');
  for(let i=0;i<13;i++){x.fillStyle=i%2?'#f1ece0':'#a8232c';x.fillRect(0,i*7.7,190,7.8)}x.fillStyle='#27355c';x.fillRect(0,0,76,54);x.fillStyle='#fff';for(let j=0;j<9;j++)for(let i=0;i<(j%2?5:6);i++)x.fillRect(4+i*12.6+(j%2?6.3:0),3+j*5.7,3,3);
  const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;const g=new T.Group(),cloth=new T.Mesh(new T.PlaneGeometry(3.4,1.8,12,1),new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:1}));
  prop(0,0,2,.08,.08,4,ivory,pole,g);cloth.position.set(1.72,3.05,0);cloth.name='Cloth';g.add(cloth);return g
 }
 // Courses begin out of sight and round up gently alongside, or on station off
 // the pier. They are in sight the moment the shooting stops: `near` is the
 // share of the course already run by then.
 const convoy=[
  {kind:'destroyer',number:'118',near:.6,time:19,path:[[168,-131],[120,-128],[76,-118],[42,-103],[22,-94.2],[4,-91.4]]},
  {kind:'frigate',number:'62',near:.67,time:21,path:[[-172,-137],[-126,-134],[-86,-127],[-54,-121],[-27,-120]]},
  {kind:'frigate',number:'66',near:.68,time:20,path:[[186,-146],[140,-142],[100,-133],[70,-126.5],[43,-125.5]]}
 ];
 function launchFleet(){
  for(const v of convoy){
   v.g=warship(v.kind,v.number);
   v.curve=new T.CatmullRomCurve3(v.path.map(([x,z])=>new T.Vector3(x,0,z)),false,'centripetal');v.run=v.curve.getLength();
   const u=v.g.userData;
   v.at=t=>{const e=progress(v,t),b=.05,p=v.curve.getPointAt(e),d=v.curve.getTangentAt(e);return {x:p.x,z:p.z,dx:d.x,dz:d.z,speed:(progress(v,t+b)-progress(v,t-b))*v.run/(2*b)}};
   v.wake=shipWake(u.length,u.beam,v.at,x=>u.half(-x),(x,z)=>z>coast(x)-.25);v.wake.show(false)
  }
 }
 // The view takes its time, holds on open water, and only then a bow comes in.
 const sweep=3.6,reveal=6.5;let hailed=false;
 // Steaming in at speed, with the way coming off her toward the berth.
 function progress(v,t){
  const k=(t-launch-reveal)/v.time,n=1.9;
  return k<0?Math.max(0,v.near+(1-v.near)*n*k):v.near+(1-v.near)*(1-(1-Math.min(1,k))**n)
 }
 function sail(){
  const t=clock;
  for(const v of convoy){
   const g=v.g,q=v.at(t),u=g.userData;
   if(!g.visible){g.visible=true;v.wake.show(true)}
   g.position.set(q.x,.05*Math.sin(clock*.9+v.near*9),q.z);g.rotation.y=Math.atan2(q.dz,-q.dx);
   g.rotation.x=.012*Math.sin(clock*.8+v.near*7);g.rotation.z=.006*Math.sin(clock*.6+v.near*5);
   v.wake.update(t);u.crew.update();u.radar.rotation.y=clock*1.7;
   u.brow.rotation.x=v.kind==='destroyer'?-1.35+1.75*smooth((t-launch-reveal-v.time)/1.3):-1.35;
   const cloth=u.flag.getObjectByName('Cloth').geometry.attributes.position;for(let i=0;i<cloth.count;i++)cloth.setZ(i,.16*(cloth.getX(i)+1.7)*Math.sin(cloth.getX(i)*2.2-clock*6));cloth.needsUpdate=true
  }
 }
 // The counterattack. The squad gets time to dig in, then three assaults, each
 // heavier than the last. A wave steps off early when the one before is beaten.
 const setup=28,assaults=[
  {after:0,text:'Here they come! Infantry along the quay!',units:[['west','rifle'],['west','rifle'],['east','rifle'],['east','rifle']]},
  {after:34,text:'Second wave! They’re coming down the dock road!',units:[['south','rifle'],['south','gunner'],['south','rifle'],['east','rifle'],['west','gunner']]},
  {after:38,text:'Armor! Everything they have left! Hold this pier!',units:[['south','tank'],['west','tank'],['west','rifle'],['west','rifle'],['east','gunner'],['east','rifle'],['south','gunner']]}
 ];
 // Each side steps off from whichever of its lanes is farthest from the squad.
 const lanes={west:[[-40,-71.5],[-38,-76.4],[-62,-78.5]],east:[[33,-75.6],[44,-77],[58,-76]],south:[[1,-46],[1,-34],[2,-25]]};
 // The nearest open ground to a point, clear of cargo and of other arrivals.
 function openSpot(x,z,r){
  for(let i=0;i<220;i++){
   const d=.42*Math.sqrt(i),a=i*2.4,p=[x+d*Math.sin(a),z+d*Math.cos(a)];
   if(!hit(...p,r)&&!hit(...p,.4)&&p[1]>coast(p[0])+2&&!units.some(u=>alive(u)&&D(u.p,V(...p))<r+(u.tank?tkSide(1.7):.6)))return p
  }
  return [x,z]
 }
 const attackers=()=>raiders.filter(alive);
 function assault(){
  const w=assaults[wave++];
  for(const side of ['west','east','south']){
   const list=w.units.filter(u=>u[0]===side);if(!list.length)continue;
   const [x,z]=lanes[side].map(p=>[p,Math.min(...team().map(u=>D(u.p,V(...p))))]).sort((a,b)=>(b[1]>19)-(a[1]>19)||a[1]-b[1]).map(v=>v[0])[0],before=units.length;
   const tanks=list.filter(u=>u[1]==='tank'),foot=list.filter(u=>u[1]!=='tank');
   const goal=(i)=>[clamp((side==='west'?-4.5:side==='east'?4.5:0)+(i%3-1)*2,-6,6),-79.6+(i%2)*2];
   for(const [i,[,role]] of [...tanks,...foot].entries()){
    const out=side==='south'?[x+(i%3-1)*1.9,z+Math.floor(i/3)*2.2]:[x+(side==='west'?-1:1)*Math.floor(i/2)*2.2,z+(i%2)*1.9];
    const [gx,gz]=goal(i);
    // Two sides share the pier, so a tank stops short of where the riflemen go.
    raidFrom(...openSpot(...out,role==='tank'?tkSide(1.7):.5),[[gx,role==='tank'?gz+5:gz,role]])
   }
   for(const u of units.slice(before)){u.scan=1;raiders.push(u)}
  }
  report('boat');say('WAVE '+wave+' OF 3 • '+w.text);speak(ridge.hero,w.text,3.6)
 }
 function defend(){
  const left=attackers().length;
  if(left)quiet=0;else if(!quiet)quiet=clock;
  if(wave<assaults.length){
   // A beaten wave buys at least ten seconds to heal and move.
   if(wave&&!left)step=Math.min(step,Math.max(quiet+10,clock));
   if(clock>=step){assault();step=clock+(assaults[wave]?.after||0);if(wave===assaults.length){last=clock}}
   return
  }
  // The guns fall silent and the fleet is there. Stragglers cannot stall it.
  if(!launch&&clock>last+14&&(!left||clock>last+80&&!attackers().some(u=>D(u.p,quay)<9)))relieve()
 }
 function relieve(){
  operation.cinematic=true;launch=clock;rangeView(V(4,-101),46,.26,24,sweep)
 }
 // The last few sentries quit their corners and come looking for the squad.
 let hunting=0,nextHunt=0;
 function lastFew(){
  if(clock<nextHunt)return;nextHunt=clock+1.5;
  const left=units.filter(u=>u.enemy&&alive(u));if(!left.length||left.length>5)return;
  if(!hunting){hunting=1;speak(ridge.hero,'Only a few of them left. They’re coming to us!',4)}
  for(const u of left){
   if(u.tank||u.path.length||u.aware||u.react||u.contact||u.investigate||u.fleeing||u.reload)continue;
   const near=team().sort((a,b)=>D(a.p,u.p)-D(b.p,u.p))[0];
   if(near&&D(near.p,u.p)>14)patrolUnit(u,[[near.p.x,near.p.z]],false)
  }
 }

 return {battery,cutter,container,wet:(x,z)=>z<coast(x)+1.6||Math.abs(x-slip.x)<slip.w/2+1&&Math.abs(z-slip.z)<slip.d/2+1,title:'Last Tide',work:workAtStation,workPose:(u,r)=>(u.stationJob.pose||panelPose)(u,r),impact:()=>warning.visible,brief:'Port Isabel, Texas. The SSF has two mobile guns covering the Gulf channel. Fight past the tank farm to the docks. Right-click any red drum at each gun to ignite its magazine. Move your troops OUT of red circles before shells land. Then fire the signal flare from the pier, dig in, and hold it through three assaults until the Navy arrives.',ground:0xa3955c,region:'coast',routes,tree:['palm','palm','mesquite'],stone:0xa08c6c,paved,
 country:{limitX:90.4,limitZ:88.4,where:(x,z)=>z>coast(x)+4},coast,
 build(){
  paintPort();seaAndShore();
  tankFarm();yards();town();
  apronCurb([[2,4.6],[-53,3.3],[46.4,3.3]]);
  for(const s of [-1,1])battery(s);
  launchFleet();
  // Two hands hide by the port offices and two at the western gate.
  crews=[dockCrew(workers.slice(0,2),[[89,56.4],[106,61.5]],'God bless you. We’re gone!','Then we stay put. They still hold the road east of here.'),
   dockCrew(workers.slice(2),[[-89,32.6],[-108,37]],'About time. Good luck out there!','No chance. They’re still in the lots between us and the road.')];
  aid=Object.assign(holdSite(office.x,office.z+1.5,1.7,'Port security',false,'knock for port security'),{dock:V(office.x+.1,office.z+.62),yaw:Math.PI,seconds:2.1,pose:knock});
  quay=holdSite(0,-82,2.3,'Signal pier',false,'fire the signal flare');quay.circle.visible=false;
  warning=fieldZone(0,0,weapons.shellRadius,0xff2929);warning.visible=false;
  coastGrass(routes,apronEdge);
  // Pelicans and crabs. Diving stops once the ships are on their way in.
  const inSlip=(x,z)=>Math.abs(x-slip.x)<slip.w/2&&z<slip.z+slip.d/2;
  this.shore=shoreLife({wet:(x,z)=>z<coast(x)||inSlip(x,z),surface:(x,z)=>inSlip(x,z)&&z>-86.4?.022:-.14,busy:()=>launch>0});paintBurrows(this.shore.spots[1]);
  const disc=new T.Mesh(new T.CircleGeometry(weapons.shellRadius,48),new T.MeshBasicMaterial({color:0xff2412,transparent:true,depthWrite:false}));
  warning.add(disc)
 },
 deploy(){
  fieldSquad(12,84,['commander','rifle','medic','engineer','scout','gunner','rifle']);fieldUnit('tank',6,85);
  sentries([
   // The road in and the freight offices.
   [-6,48],[14,50,'rifle',[[14,50],[24,38.6]]],[9,30.8],[-15,33.6],[38,29,'rifle',[[38,29],[56,27]]],[-34,34.6,'rifle',[[-34,34.6],[-50,31]]],[70,51],[60,63,'rifle',[[60,63],[72,62]]],[-66,33,'gunner'],[-58,48],
   // Tank farm and gas plant.
   [-9,14.6,'rifle',[[-9,14],[-9.6,-3]]],[9,11.6],[-31,8.6],[-43,-13,'rifle',[[-43,-13],[-42,7.4]]],[-15,-22],[12.6,-20,'gunner'],[36,-22,'rifle',[[37,-21],[38,3]]],[21,-13.6],[31,-24],
   // Export lots.
   [52.6,-13,'gunner'],[66,6,'rifle',[[66,6],[67,-34]]],[70,-22],[73,-8],[-57,-8.6,'gunner'],[-70,-7,'rifle',[[-70,-5],[-70.6,-30]]],[-71,2],[-55,-34],
   // The quay.
   [-10,-37.6],[8.6,-40],[-8,-48],[3,-60,'gunner'],[-49,-46],[-46,-66,'gunner'],[-66,-68,'rifle',[[-65,-67],[-62,-79]]],[-69,-72],[-57,-61,'rifle'],[-18,-73,'rifle',[[-20,-73],[-4,-73]]],[-10,-81],
   [32,-72,'rifle',[[32,-72],[14,-71]]],[44,-66],[59,-68,'gunner'],[17,-81],[68,-66],[56,-57,'rifle',[[56,-57],[56,-44]]],[65,-79],
   [1,-14,'tank'],[2,-75,'gunner']]);
  total=units.filter(u=>u.enemy).length
 },
 life(dt){for(const c of crews)c.tick(dt);this.shore.tick(dt);waves.forEach(f=>f());burnStar();vatTick()},
 epilogue(){if(launch)sail()},
 tick(dt){
  this.life(dt);
  if(!cleared&&!arrival&&!units.some(u=>u.enemy&&alive(u))){cleared=true;say('Port Isabel is clear. Not one of them left between here and the water.')}
  office.sync(team(),dt);supplies.forEach(f=>f());if(!arrival)lastFew();
  if(!rescued){
   const before=aid.elapsed*2.1,host=aid.worker,open=operatePanel(aid,dt);
   if([.62,.86,1.1].some(r=>before<r&&aid.elapsed*2.1>=r))report('impact',V(office.x,office.z,1.4),'',2.6);
   if(open){
    rescued=true;sally();
    // Whoever knocked steps back from the doorway.
    if(host&&!host.path.length)host.path=route(host.p,V(office.x+2.3,office.z+1.5));
    say('Port security reporting for duty!')}
  }
  for(const f of leaving)f(dt);
  for(const b of batteries){if(b.stage<2)gunTick(b,dt);cookoff(b)}
  const guns=batteries.filter(b=>b.active);
  if(warning.visible){
   warning.children[0].material.opacity=.22+.14*Math.sin(clock*12);
   if(clock>=next){
    warning.visible=false;detonate(warning.position.clone(),{enemy:true,floor:35});next=clock+(guns.length?6:1e9)
   }
  }else if(guns.length){
   if(!next&&team().some(u=>u.p.z<16))next=clock+5;
   if(next&&clock>=next){
    const v=team().sort((a,b)=>a.p.z-b.p.z)[0];
    // The guns take turns while both are working.
    const gun=guns[volley++%guns.length];aimGun(gun,v.p,clock+1.5);incomingShell(groundV(v.p.x,v.p.z),gun.g.position,clock+4);
    warning.position.set(v.p.x,.062,v.p.z);warning.visible=true;
    next=clock+4;horn([366,440],.14,.5,1.18);say('ARTILLERY! Move your troops OUT of the red circle!')
   }
  }
  if(guns.length||batteries.some(b=>b.stage<3)||warning.visible)return;
  if(!arrival){
   quay.circle.visible=true;
   if(!quay.update(dt,2))return;
   signalFlare(team().filter(u=>!u.tank).sort((a,b)=>D(a.p,quay)-D(b.p,quay))[0]);
   arrival=clock;step=clock+setup;speak(ridge.hero,'They saw that too. Dig in! We have half a minute!',5);
   say('ENEMY COUNTERATTACK IN '+setup+' SECONDS • Take cover around the pier. Heal and restock.')
  }
  defend();
  if(launch)sail();
  if(launch&&!hailed&&clock>launch+reveal+1.5){hailed=true;report('boat');speak(ridge.hero,'There they are. Look at that.',5)}
  if(launch&&clock-launch>reveal+22.5)fieldWin('Fleet ashore • Campaign complete')
 },
 objectives(){
  return {main:[...batteries.map(b=>['Disable the '+(b.s<0?'west':'east')+' gun',!b.active]),
   (quay.circle.visible||arrival)&&['Fire the signal flare from the pier',arrival],arrival&&['Hold the pier through three assaults'+(wave&&!launch?' ('+wave+'/3)':''),launch]],
   optional:[['Rally port security',rescued],['Get the dock workers out ('+crews.reduce((n,c)=>n+c.safe,0)+'/4)',crews.every(c=>c.state==='gone')],[`Clear every enemy from the port before the signal (${total-units.filter(u=>u.enemy&&alive(u)).length}/${total})`,cleared]].slice(0,arrival&&!cleared?2:3)}
 },
 goal(){
  if(launch)return 'Fleet approaching';
  const n=batteries.filter(b=>b.active).length;
  if(warning.visible)return 'ARTILLERY • Move OUT of the red circle! Impact in '+Math.ceil(next-clock)+' s';
  return n?'Port Isabel • Right-click a red drum at each mobile gun. '+(2-n)+'/2 disabled':batteries.some(b=>b.stage<3)?'Magazine exploding • Stand back!':!arrival?'Take the pier and fire the signal flare.':!wave?'Counterattack in '+Math.max(0,Math.ceil(step-clock))+' s • Dig in around the pier and heal up':attackers().length?'WAVE '+wave+' OF 3 • '+attackers().length+' left • Hold the pier':wave<3?'Wave '+(wave+1)+' of 3 in '+Math.max(0,Math.ceil(step-clock))+' s • Heal and reposition':'Ships on the horizon. Hold on.'
 },
 markers(){
  const pins=batteries.filter(b=>b.active).map(b=>[b.drums[0].x,b.drums[0].z,b.s<0?'West gun • Fuel':'East gun • Fuel','#ff7355']);
  if(warning.visible)pins.unshift([warning.position.x,warning.position.z,'MOVE OUT • '+Math.ceil(next-clock)+' s','#ff6555']);
  if(!pins.length)pins.push(quay.marker());
  if(!rescued&&!arrival)pins.push([aid.x,aid.z,'Port security','#92ffbf']);
  return pins
 }
 }
}
