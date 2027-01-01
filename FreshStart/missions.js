'use strict';
// Field scenery is authored in metres. Leave gate and bridge gaps in the collision map.
function site(x,z,w=0,d=0,h=0){
 const root=new T.Group();root.position.set(x,0,z);scene.add(root);
 if(w)blocks.push({x,z,w,d,h});
 return root
}
function stripe(x,z,w,d,c,y=.012){const m=prop(x,z,y,w,d,.012,c);m.castShadow=false;return m}
function road(x,z,width,length,horizontal=false,gravel=false){
 const paint=(a,b,w,d,c,y)=>horizontal?stripe(x+b,z+a,d,w,c,y):stripe(x+a,z+b,w,d,c,y);
 paint(0,0,width+.68,length,gravel?0xb58b59:0xa49273,.009);
 paint(0,0,width,length,gravel?0xab7952:0x595858,.018);
 for(let t=-length/2+1;t<length/2;t+=2.5){
  if(!gravel)paint(0,t,.088,1.26,0xeed888,.028);
  for(const side of [-1,1])paint(width*.28*side,t,.13,1.98,gravel?0x92633e:0x524e4a,.027)
 }
}
function signBoard(root,text,x,z,y,w,c='#304d50',ink=''){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle=c;ctx.fillRect(0,0,512,96);ctx.strokeStyle='#ffeec6';ctx.lineWidth=5;if(!ink)ctx.strokeRect(6,6,500,84);
 ctx.font='bold 60px Arial';ctx.fillStyle=ink||'#ffeec6';ctx.textAlign='center';ctx.fillText(text,256,69,476);
 const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;
 const m=new T.Mesh(new T.PlaneGeometry(w,w*96/512),new T.MeshStandardMaterial({map,roughness:.85,transparent:c==='transparent'}));
 m.position.set(x,y,z);root.add(m);return m
}
// Styles: house (boards and shingles), metal (ribbed shed) or office (flat roof).
// With a name on it, or as a cottage, soldiers can go in. The map editor's plain ones stay shut.
function cabin(x,z,w,d,c,label,roof=0x763f32,scale=1,style='office'){
 if(label||style==='house')return openCabin(x,z,w,d,c,label,roof,style);
 const g=site(x,z,w*scale,d*scale,2.82*scale);g.scale.setScalar(scale);
 const s=sculpt(x*3+z*11);buildingShell(s,w,d,c,roof,style,Math.abs(Math.round(x+z)));s.mesh(g);
 if(label&&style==='office')signBoard(g,label,0,d/2+.14,2.78,Math.min(w*.8,3.2));
 else if(label){
  // Pitched roofs carry the board on posts above the gutter, clear of the slope.
  const l=Math.min(w*.8,3.6),z=d/2+.34,p=sculpt(7),b=signBoard(g,label,0,z+.035,3.13,l);
  p.box(0,3.13,z,l+.1,l*96/512+.1,.05,0x4b463e);for(const q of [-1,1]){p.bar([q*l*.38,2.5,z-.05],[q*l*.38,3.3,z-.05],.07,0x4b463e);p.bar([q*l*.38,3.25,z-.05],[q*l*.38,2.95,z-.75],.05,0x4b463e)}
  p.mesh(g)
 }
 return g
}
function fieldCase(x,z,medical=true,small=false,paint){
 const g=site(x,z),body=paint??(medical?0x374932:0x175e59),edge=0x1c2525;
 if(small)g.scale.setScalar(.66);
 const contents=new T.Group();g.add(contents);g.userData.contents=contents;
 const lid=new T.Group();g.add(lid);lid.position.set(0,.28,-.26);g.userData.lid=lid;
 prop(0,0,.14,.84,.52,.28,body,box,g);
 prop(0,0,.275,.86,.55,.04,edge,box,g);
 prop(0,0,.297,.76,.46,.009,0x111414,box,g);
 prop(0,.26,.08,.85,.53,.14,body,box,lid);
 for(const s of [-1,1]){
  for(const z of [-.19,.19])prop(.42*s,z,.14,.05,.072,.28,edge,box,g);
  prop(.28*s,.275,.24,.1,.055,.14,0xb6b4a1,box,g);
  prop(.33*s,.26,.153,.05,.5,.031,edge,box,lid);
  prop(.12*s,.28,.13,.036,.06,.08,edge,box,g)
 }
 prop(0,.315,.13,.27,.04,.04,edge,box,g);
 if(medical){
  prop(0,.26,.156,.38,.38,.014,0xf9eacc,box,lid);
  for(const a of [0,Math.PI/2])prop(0,.26,.167,.32,.105,.015,0xc82922,box,lid).rotation.y=a;
  for(const a of [-.2,0,.2])prop(a,0,.304,.14,.38,.04,ivory,box,contents)
 }else{
  for(const s of [-1,1])prop(.13*s,.26,.16,.064,.53,.029,0xffce52,box,lid);
  for(const x of [-.24,-.08,.08,.24])prop(x,0,.32,.13,.34,.05,x<0?0x879251:ivory,box,contents)
 }
 weld(contents);weld(lid);weld(g);
 return g
}
function openSupply(g,progress){
 g.userData.lid.rotation.x=-1.88*smooth(progress);
 g.userData.contents.visible=progress<1
}
function medicalSupplies(x,z,platform,label,yaw=0){
 const emergency=!!platform||!!label,g=fieldCase(x,z,!emergency,false,emergency?0x101216:undefined),hint=fieldZone(x,z+(platform?1.4:0),platform?1.48:.96,0x88ffcd);
 g.rotation.y=yaw;g.position.copy(groundV(x,z));hint.position.y+=g.position.y;
 // On a bench the case sits near the front edge, within reach.
 const front=platform&&platform.z+platform.d/2;
 if(platform)g.position.set(x,platform.h,front-.33);
 const job={g,low:!platform},near=emergency?1.48:1.4;
 let worker;
 function collect(){
  if(collect.collected)return;
  if(platform?.destroyed){g.position.y=0;job.low=true}
  for(const u of team())if(u.skipJob===job&&(!busyElsewhere(u)||D(u.p,hint.position)>near))u.skipJob=null;
  // A new order calls him away. The path he came on does not count.
  const called=worker&&(worker.focus||worker.forced||worker.watch&&!job.watch||worker.path.length&&worker.path!==job.path);
  if(worker&&(!alive(worker)||worker.fleeing||worker.toss||called)){
   if(called)worker.skipJob=job;
   worker.openCase=null;if(alive(worker))worker.carbine.visible=!worker.toss;
   worker=null;g.userData.lid.rotation.x=0
  }
  if(!worker){
   worker=team().filter(u=>!u.tank&&!u.climb&&!u.tower&&!u.stationJob&&!u.toss&&!u.reload&&!u.fleeing&&!u.aid&&!u.focus&&!u.forced&&u.skipJob!==job&&D(u.p,hint.position)<near)
    .sort((a,b)=>D(a.p,g.position)-D(b.p,g.position))[0];
   if(!worker)return;
   job.start=job.way=job.dock=null;job.t=0;job.path=worker.path;job.watch=worker.watch;worker.openCase=job;clearHandset(worker);
   if(job.low)g.rotation.y=Math.atan2(worker.p.x-x,worker.p.z-z)
  }
  if(job.start===null){
   // Walk right up to it, around anything in the way, before a hand goes out.
   if(!job.way){
    const spot=job.low?worker.p.clone().sub(g.position).setY(0).setLength(.6).add(g.position):V(x,front+.33);spot.y=worker.p.y;
    job.way=D(worker.p,spot)<.05||clear(worker.p,spot)?[spot]:[...route(worker.p,spot),spot];job.until=clock+4
   }
   while(job.way.length&&D(worker.p,job.way[0])<.05)job.way.shift();
   if(job.way.length&&clock<job.until){job.dock=job.way[0];return}
   job.dock=job.way=null;job.start=clock
  }
  job.t=clock-job.start;
  openSupply(g,Math.min(.999,(job.t-.42)/.54));
  if(job.t<1.22)return;
  worker.openCase=null;worker.carbine.visible=true;
  collect.collected=true;hint.visible=false;openSupply(g,1);
  for(const u of team()){
   if(emergency)u.frags=fragLimit(u);
   u.hp=Math.min(u.max,u.hp+35)
  }
  sound(780,.06,.35);say(emergency?(label||'County emergency stores')+' • Squad healed and grenades replenished.':'Medical supplies • Squad healed up to 35 HP.');refresh()
 }
 taskSite({x:hint.position.x,z:hint.position.z,r:near,act:'open the '+(emergency?'supply case':'medical supplies'),open:()=>!collect.collected&&!worker&&hint.visible&&(clearFog||inTeamSight(team(),groundV(x,z)))});
 return collect
}
function fieldCache(x,z,label,display=false,yaw=0){
 if(display)return fieldCase(x,z,false,false,0x101216);
 return medicalSupplies(x,z,null,label,yaw)
}
function fieldSquad(x,z,roles=['commander','rifle','medic','engineer','scout','rifle']){
 return roles.map((role,i)=>fieldUnit(role,x+[0,-1.6,1.6,-3.2,3.2,0,-1.6,1.6][i],z+(i===2||i>=5?1.72:0)))
}
// Walk the last few steps to an exact spot the way any other move looks: face the
// way they go, gather pace, slow down and only then square up.
function stepTo(u,p,dt,yaw){
 const way=p.clone().sub(u.p),y=way.y;way.y=0;
 const d=way.length();
 if(d<=.035){u.pace=0;u.moving=false;face(u,yaw,dt);return true}
 const heading=Math.atan2(way.x,way.z),far=d>.3;
 face(u,far?heading:yaw,dt);
 u.pace=Math.min(infantrySpeed(u),.9+d*4,(u.pace||0)+dt*11);
 const move=Math.min(d,dt*u.pace*(far?clamp(Math.cos(wrap(u.root.rotation.y-heading)),.12,1):1));
 u.p.addScaledVector(way,move/d);u.p.y+=y*move/d;
 u.step=(u.step+move/strideLength(u,move/dt))%1;u.moving=true;
 return false
}
function workAtStation(u,dt){
 const j=u.stationJob;
 u.cd-=dt;stepTo(u,j.dock,dt,j.yaw??Math.sign(j.x)*Math.PI/2-.38);pose(u,null,u.moving,dt);
 u.circle.position.copy(u.p);u.circle.position.y+=.048;u.circle.visible=u.selected
}
// Troops ordered through a ring keep walking. Only one who has stopped there, or
// is on the way to a spot inside it, takes the job.
function staysIn(u,j,r){return !u.path.length||D(u.path.at(-1),j)<r}
// Somebody the player has given something else to do: a move, a target or Overwatch.
const busyElsewhere=u=>!!(u.path.length||u.focus||u.forced||u.watch);
// One operator at the controls. Any new order releases them immediately.
function operatePanel(j,dt,engineer=false){
 if(j.done)return false;
 const crew=team(),eligible=u=>alive(u)&&!u.tank&&(!engineer||u.role==='engineer')&&(!j.only||j.only(u))&&!u.toss&&!u.reload&&!u.climb&&!u.tower&&!u.fleeing&&!u.openCase&&D(u.p,j)<j.r;
 const contested=units.some(u=>u.enemy&&alive(u)&&D(u.p,j)<j.r+.7);
 for(const u of crew)if(u.skipJob===j&&(!busyElsewhere(u)||D(u.p,j)>j.r))u.skipJob=null;
 const release=u=>{u.carbine.visible=true;u.stationJob=j.worker=null;j.ready=false};
 if(j.worker&&(!eligible(j.worker)||contested||busyElsewhere(j.worker))){
  if(busyElsewhere(j.worker))j.worker.skipJob=j;
  release(j.worker)
 }
 if(contested)return false;
 if(!j.worker){
  const u=crew.filter(v=>eligible(v)&&staysIn(v,j,j.r)&&!v.stationJob&&!v.focus&&!v.forced&&v.skipJob!==j&&clear(v.p,j.dock)).sort((a,b)=>D(a.p,j.dock)-D(b.p,j.dock))[0];
  if(!u)return false;
  takeControl(u);u.slot=u.focus=null;u.watch=false;u.path=[];u.stationJob=j;j.worker=u
 }
 // Nothing starts until they stand square to the controls.
 j.ready=D(j.worker.p,j.dock)<=.04&&(j.yaw===undefined||Math.abs(wrap(j.worker.root.rotation.y-j.yaw))<.12);
 if(!j.ready||!j.update(dt,j.seconds||4,u=>u===j.worker))return false;
 release(j.worker);return true
}
function panelPose(u,remember){
 const j=u.stationJob,k=smooth(j.elapsed*10)*(1-smooth((j.elapsed-.92)*12.5));
 u.model.position.y=0;u.carbine.visible=k<.05;
 swivel(remember(u.spine),new T.Quaternion().setFromAxisAngle(X.clone().applyQuaternion(u.root.quaternion),.22*k));
 reachLeft(u,remember,worldPos(j.grip),k,V(-.8,0,-1),'R')
}
function holdSite(x,z,r,label,repair=false,act=label.toLowerCase()){
 const circle=fieldZone(x,z,r);
 return taskSite({x,z,r,label,act,circle,elapsed:0,done:false,open(){return !this.done&&circle.visible},
  marker(){return [x,z,this.elapsed?label+' '+Math.floor(this.elapsed*100)+'%':label]},
  update(dt,seconds,filter=u=>!u.tank){
   if(this.done)return false;
   const here=team().filter(u=>filter(u)&&D(u.p,this)<r);
   if(!here.length||units.some(u=>u.enemy&&alive(u)&&D(u.p,this)<r+.7))return false;
   this.elapsed+=dt*(repair&&here.some(u=>u.role==='engineer')?1.5:1)/seconds;
   circle.material.opacity=.68+.3*Math.cos(clock*6);circle.material.transparent=true;
   if(this.elapsed<1)return false;
   this.done=true;circle.visible=false;sound(740,.08,.36);return true
  }})
}
function sentries(points){
 return points.map(([x,z,role='rifle',route])=>{
  const u=fieldUnit(role,x,z,true);u.post=true;
  if(route)patrolUnit(u,route);
  return u
 })
}
function raidFrom(x,z,targets){
 for(const [i,[tx,tz,role='rifle']] of targets.entries()){
  const u=fieldUnit(role,x+i*1.55,z,true,Math.atan2(tx-x,tz-z));
  patrolUnit(u,[[tx,tz]],false)
 }
}
function water(x,z,w,d){
 const g=site(x,z,w,d,.08);
 prop(0,0,.018,w,d,.04,0x387885,box,g).castShadow=false;
 const ripple=new T.Group();g.add(ripple);
 for(let i=0;i<w*d*.33;i++)prop((rand()-.5)*(w-1.8),(rand()-.5)*(d-.35),.049,.33+rand()*.93,.044,.012,i%3?0x509695:0x90c4b5,box,ripple).castShadow=false;
 batchParts(ripple);return ()=>ripple.position.x=.29*Math.sin(clock*.96)
}
// Paint junctions on the terrain so the crossing roads share a single surface.
function mainStreet(crossings,gravel=false){
 dc.save();dc.scale(2048/groundSpan,2048/groundSpan);dc.translate(groundSpan/2,groundSpan/2);
 const road=(width,dirt)=>{
  dc.fillStyle='#ae9877';dc.fillRect(-width/2-.36,-38,width+.72,76);
  dc.fillStyle=dirt?'#ad7950':'#595857';dc.fillRect(-width/2,-38,width,76);
  for(const s of [-1,1]){
   dc.fillStyle=dirt?'#996746':'#514e4a';dc.fillRect(s*width*.29,-38,.17,76)
  }
 };
 for(const z of crossings){
  dc.save();dc.translate(0,z);dc.rotate(Math.PI/2);road(gravel?4:5,gravel);
  if(!gravel)for(let i=-37;i<=37;i+=2.5){dc.fillStyle='#efda92';dc.fillRect(0,i,.09,1.25)}
  dc.restore()
 }
 road(5.6,false);
 for(const z of crossings){
  dc.fillStyle=gravel?'#595857':'#585755';dc.fillRect(-3.19,z-(gravel?2:2.5),6.38,gravel?4:5)
 }
 dc.fillStyle='#efda92';
 for(let i=-37;i<=37;i+=2.5)if(crossings.every(z=>Math.abs(z-i-.6)>3.3))dc.fillRect(-.05,i,.1,1.22);
 dc.restore()
}
// Fences come in short lengths, so a tank only flattens what it drives over.
function fenceLength(parent,offset,w,h,build){
 const part=new T.Group();part.position.x=offset;parent.add(part);build(part);batchParts(part);
 return {fell(sign){
  this.block.destroyed=true;sceneryVersion++;
  const at=part.getWorldPosition(new T.Vector3()),turn=(Math.sin(at.x*7+at.z*3))*.16;
  effects.push({m:new T.Object3D(),ttl:.36,step(e,dt,done){const k=done?1:clamp(1-e.ttl/.36,0,1);part.rotation.set(sign*1.5*k*k,turn*k,turn*.4*k,'YXZ');part.position.y=.03*k}});
  at.y+=.5;sparks(at,9,0xe9dcc0);report('impact',at,'',1.7)
 }}
}
function picket(x,z,w,upright=false,whole=false){
 const g=site(x,z),n=whole?1:Math.max(1,Math.round(w/1.6)),l=w/n;g.rotation.y=upright?Math.PI/2:0;
 for(let k=0;k<n;k++){
  const o=(k+.5)*l-w/2,first=Math.ceil((k*l-.001)/.32),last=Math.ceil(((k+1)*l-.001)/.32);
  const crush=fenceLength(g,o,l,1.06,part=>{
   for(let i=first;i<last;i++)prop(-w*.5+i*.32-o,0,.53,.17,.12,1.06,ivory,box,part);
   for(const h of [.23,.79])prop(0,-.08,h,l,.11,.12,0xc69f66,box,part)
  });
  const rail={x:x+(upright?0:o),z:z-(upright?o:0),w:upright?.19:l,d:upright?l:.19,h:.91,rail:true,crush};
  crush.block=rail;blocks.push(rail);rails.push(rail)
 }
 return g
}
// A roof clears as soon as anyone on the squad can see in through a way in, stands close by,
// or spots an enemy inside. It closes a moment after the last look. `near` is how close to the walls
// counts as close by, and `reach` how far off a look through a doorway still opens the roof.
function roofView(x,z,w,d,ways,near=1.6,reach=Infinity){
 const inside=(p,r=0)=>Math.abs(p.x-x)<w/2+r&&Math.abs(p.z-z)<d/2+r;let until=-1;
 return allies=>{
  if(allies.some(u=>inside(u.p,near)||ways.some(p=>D(u.p,p)<reach&&canSee(u,p)))||units.some(u=>u.enemy&&alive(u)&&inside(u.p)&&inTeamSight(allies,sight(u))))until=clock+.8;
  return clock<until
 }
}
// A door that opens for anybody on foot who walks up to it, and shuts behind them. Its block carries
// `door`: shut, it stops sight and bullets but never feet, so every route runs straight through.
// The leaf reaches along +x from its hinge. `yaw` is shut and `swing` how far it turns to open.
function swingDoor(parent,a,b,w,yaw,swing,block){
 const leaf=new T.Group(),s=sculpt(17),p=groundV(block.x,block.z);let k=0,until=-1;
 leaf.name='Door';parent.add(leaf);leaf.position.set(a,0,b);leaf.rotation.y=yaw;
 s.box(w/2,1.17,0,w,2.3,.07,0x33525c);for(const f of [-1,1]){s.box(w/2,1.7,f*.04,w*.5,.5,.02,0x587687);s.geo(sceneryBall,w-.13,1.05,f*.09,.08,.08,.08,0xe4ab49)}
 s.mesh(leaf);block.door=true;
 return dt=>{
  if(units.some(u=>alive(u)&&!u.tank&&D(u.p,p)<(u.path.length?1.9:.8)))until=clock+.5;
  if(k===(k=clamp(k+(clock<until?dt:-dt)*3,0,1)))return;
  leaf.rotation.y=yaw+swing*smooth(k);
  if(block.destroyed!==k>.35){block.destroyed=k>.35;sceneryVersion++}
 }
}
// The Maple Street garage uses the same right-click interaction as the ranch gate.
function modelRailroad(x,z,lamps,powered,street){
 const shell=site(x,z),layout=new T.Group(),roof=new T.Group(),door=new T.Group();
 shell.name='Maple Street garage';layout.name='Model railroad';shell.add(layout,roof,door);
 const part=(parent,a,b,y,w,d,h,c,geo=box)=>prop(a,b,y,w,d,h,c,geo,parent);
 const fixed=(...args)=>part(shell,...args),mini=(...args)=>part(layout,...args);
 const wood=0x96623b,slate=0x39424b,siding=0xb98b5e,black=0x24282a,gold=0xf5b43e;
 function solid(a,b,w,d,h){
  const block={x:x+a,z:z+b,w,d,h};blocks.push(block);return block
 }
 // A covered breezeway joins the two-storey house to the workshop around the utility court.
 const hx=x+14.5,wall=0xb98b5e,roofColor=0x39424b,kx=9/10.2,kz=6.9/8,home=new T.Group();
 const {H,L,skin}=openShell('MAPLE HOUSE',hx,z,9,6.9,{heights:[3.05,2.95],outer:wall,inner:0xd9cdb0,upstairs:0xc9d2c4,doors:[{c:0,w:1.2,top:2.15,color:0x6e3424}]}),U=H.levels[1];
 home.scale.set(kx,1,kz);H.roof.add(home);
 const put=(a,b,y,w,d,h,c,pitch=0)=>skin.box(a*kx,y,b*kz,w*kx,h,d*kz,c,pitch);
 put(0,0,3.02,10.2,8,6.04,wall);
 put(0,0,.22,10.28,8.08,.44,0x847669);
 for(const side of 'FBLR')U.clad(side,0,side==='F'||side==='B'?9.1:7,-.14,.03,.03,.06,ivory);
 put(0,0,6.04,10.48,8.3,.2,ivory);
 for(const s of [-1,1]){
  part(home,0,s*2.12,6.84,10.94,4.58,.19,roofColor).rotation.x=s*.35;
  for(const a of [-4.98,4.98])put(a,s*4,3,.21,.2,5.94,ivory);
  const side=s>0?'F':'B';
  for(const M of H.levels)for(const a of [-2.99,0,2.99]){
   if(!a&&!M.i&&s===1)continue;
   M.window(side,s*a,1.6,1.36,1.1,{shutter:0x395651});M.clad(side,s*a,1.7,.78,.94,.06,.1,ivory)
  }
  for(let j=0;j<14;j++)put(s*5.1,0,6.14+j*.105,.08,8-j*.55,.11,wall);
  for(const a of [-1.8,1.8])U.window(s>0?'R':'L',a,1.6,1.1,1.05);
  skin.bar([s*1.8*kx,0,5.48*kz],[s*1.8*kx,2.72,5.48*kz],.17,ivory)
 }
 part(home,0,4.85,2.79,4.53,2.12,.18,roofColor).rotation.x=.18;
 put(0,4.86,.085,4.16,1.85,.17,0xa99f8a);
 put(3.52,-1.04,7.41,.91,.98,2.06,0x854737);put(3.52,-1.04,8.48,1.12,1.16,.18,slate);
 // Living room in front, kitchen and dining behind it, and the stair at the east end. Bedrooms,
 // a nursery and the bathroom are upstairs.
 {
  const X=4.5-wallThick,Z=3.45-wallThick,P=furnish(L),Q=furnish(U),sx=3.72,px=2.02;
  P.split(true,-.2,-X,1.5,0xd9cdb0,[{c:-2.9,bare:true}]);L.floor([0x9a7046,0x8f673f,0xa47a4e],-X,X,-.2,Z,.3,1.7);L.floor([0xd9d3c2,0xa9563f],-X,X,-Z,-.2,.5,.5);
  addStairs(H,sx,2.05,-1.75,1.1);P.keep(3.05,X,-2.7,Z);P.keep(1.5,3.1,-1,.6);
  const front=P.room(-X,X,-.13,Z),back=P.room(-X,X,-Z,-.27);
  P.line(back,'B',[['stove'],['units',2,true,false],['fridge',0xa9c2bc]]);P.at(back,'dining',-.1,-1.25,0,1.5,.85);P.line(back,'L',[['cabinet']]);
  P.line(front,'L',[['sofa',0x5f7d74]]);P.line(front,'B',[['television']]);P.line(front,'F',[['dresser',1.1,false],['stand']]);P.at(front,'rug',-2.3,1.5,0,2,1.4,0x8d3f2c);
  upperFloor(U,{x0:sx-.6,x1:X,z0:-1.75,z1:2.05},[0x8f6a42,0x86623c,0x98734a]);
  Q.keep(px,X,-Z,Z);Q.split(false,px,-Z,Z,0xc9d2c4,[{c:-1.9,way:-1},{c:1.5,way:-1}]);Q.split(true,-.2,-X,px-.07,0xc9d2c4,[{c:-1.3,way:-1}]);Q.split(false,-.55,-Z,-.27,0xc9d2c4);
  U.floor([0xdfe6e0,0x8fb0ae],-.5,px,-Z,-.2,.4,.4,.05);
  const bed=Q.room(-X,px-.07,-.13,Z),bath=Q.room(-.48,px-.07,-Z,-.27),den=Q.room(-X,-.62,-Z,-.27);
  Q.at(bed,'bed',-3.2,1,0,1.5,0x3f5f7a);Q.line(bed,'F',[['stand'],['dresser',1.2,false]]);Q.at(bed,'rug',-1.2,1.3,0,1.7,1.2,0x4b6a72);
  Q.line(bath,'B',[['toilet'],['basin']]);Q.line(bath,'L',[['tub',false]]);Q.at(den,'bed',-3.5,-1.36,Math.PI,.95,0xc8883c);Q.line(den,'B',[['stand'],['shelf',.8,.95,[0xb4442c,0xd9b23c,0x3f6f8a]]]);Q.at(den,'rug',-2.3,-1.4,0,1.3,1,0x5b7f4a);
  // The panes light up with the street, and make way when the player looks inside.
  const lit=new T.Group();H.doorway.add(lit);H.tick=()=>{lit.visible=!H.shown?.[0]&&!H.shown?.[1]};
  for(const M of H.levels)for(const o of M.panes){const v=o.q-o.out*.03,m=prop(o.alongX?o.c:v,o.alongX?v:o.c,M.y+(o.low+o.top)/2,o.alongX?o.w:.004,o.alongX?.004:o.w,o.top-o.low,ivory,box,lit);m.visible=m.castShadow=false;lamps.push({m,x:hx,z})}
 }
 frontWalk();driveway();
 shingleRoofs();
 fixed(7,-3.25,3.02,6.1,2.8,.12,ivory);
 fixed(7,-3.25,.04,6,2.88,.08,0xa99f8a);
 for(const front of [-2.03,-4.47]){
  fixed(7,front,2.87,6,.19,.34,ivory);
  for(const a of [4.15,9.85])fixed(a,front,1.42,.23,.23,2.84,ivory)
 }
 finishHouse(H);
 fixed(0,-.8,.028,8,9,.055,0x9c9687);
 fixed(0,-5.2,1.65,8,.2,3.3,siding);solid(0,-5.2,8,.2,3.3);
 for(const s of [-1,1]){
  fixed(s*3.9,-.8,1.65,.2,9,3.3,siding);solid(s*3.9,-.8,.2,9,3.3);
  fixed(s*3.4,3.6,1.65,1.2,.2,3.3,siding);solid(s*3.4,3.6,1.2,.2,3.3);
  fixed(s*2.82,3.73,1.56,.14,.13,3.12,ivory);
  for(let j=0;j<12;j++)fixed(s*3.4,3.71,.18+j*.26,1.16,.055,.045,wood);
  part(roof,s*2.05,-.8,3.86,4.34,9.54,.18,slate).rotation.z=-s*.265;
  for(let j=0;j<8;j++)part(roof,s*2.05,j*1.15-4.6,3.96,4.32,.05,.045,0x59616a).rotation.z=-s*.265;
 }
 for(let j=0;j<12;j++)part(roof,0,3.6,3.15+j*.11,8.06-j*.66,.2,.12,ivory);
 part(roof,0,-.8,4.44,.24,9.58,.13,black);
 const barrier=solid(0,3.6,5.6,.22,3.1);
 door.position.set(0,3.14,3.6);
 for(let j=0;j<6;j++){
  part(door,0,0,-.26-j*.51,5.54,.14,.50,0xd6d3bf);
  for(let i=-2;i<=2;i++)part(door,i*1.07,.08,-.26-j*.51,.93,.04,.33,j===1?0x405863:0xb8b6a9)
 }
 part(door,0,.15,-2.42,.56,.11,.075,black);
 const entry=V(x+3.36,z+3.87,1.42),spark=glint(x+3.36,1.9,z+4.1,5);
 fixed(3.36,3.78,1.42,.62,.14,.84,black);
 fixed(3.36,3.87,1.42,.52,.07,.73,gold);
 const button=fixed(3.36,3.96,1.42,.41,.41,.17,red,pole);button.rotation.x=Math.PI/2;
 // Dead and grey until the Maple substation feeds the street.
 button.material=new T.MeshStandardMaterial({color:0x6d706e,emissive:0x000000});let live=false;
 // Pegboard, bench, drawers and moving cartons.
 const bench=solid(0,-4.58,6.9,.98,1.06),stores=medicalSupplies(x-.6,z-5.02,bench,'Garage stores');
 fixed(0,-4.6,.49,6.9,.88,.91,slate);fixed(0,-4.6,1,7,1,.12,wood);
 fixed(0,-5.05,1.98,5.4,.09,1.61,0x765032);
 // A few hand tools on hooks, with cordless drills and a vise on the bench.
 const kit=sculpt(5),steelTool=0xc1c2b3;
 kit.box(-2.1,2.02,-4.98,.05,.56,.04,0x96623b);kit.box(-2.1,2.32,-4.97,.34,.12,.09,steelTool);
 kit.box(-1.3,2.05,-4.98,.6,.2,.02,steelTool,0,0,-.5);kit.box(-1.62,2.24,-4.97,.2,.18,.06,0x96623b,0,0,-.5);
 for(const q of [-1,1]){kit.box(1.2+q*.06,1.85,-4.98,.06,.34,.05,0xb5352a,0,0,q*.12);kit.box(1.2+q*.04,2.12,-4.98,.07,.22,.05,steelTool,0,0,-q*.2)}
 kit.box(2.1,2.08,-4.98,.07,.6,.03,steelTool);kit.box(2.1,2.4,-4.98,.2,.1,.03,steelTool);
 for(const [a,yaw,c] of [[-1.7,.5,0xe0aa35],[.35,-.7,0x2f7f86]]){
  const n=Math.sin(yaw),k=Math.cos(yaw);kit.bar([a-n*.16,1.36,-4.5-k*.16],[a+n*.16,1.36,-4.5+k*.16],.13,c);kit.bar([a+n*.16,1.36,-4.5+k*.16],[a+n*.26,1.36,-4.5+k*.26],.07,0x24282a);kit.bar([a+n*.26,1.36,-4.5+k*.26],[a+n*.42,1.36,-4.5+k*.42],.022,steelTool);
  kit.bar([a-n*.1,1.33,-4.5-k*.1],[a-n*.14,1.14,-4.5-k*.14],.085,0x24282a);kit.box(a-n*.13,1.11,-4.5-k*.13,.14,.08,.19,c,0,yaw)
 }
 kit.box(1.6,1.15,-4.35,.26,.18,.3,0x4a5b66);kit.box(1.6,1.28,-4.2,.3,.14,.08,0x4a5b66);kit.box(1.6,1.28,-4.36,.3,.14,.08,0x4a5b66);kit.bar([1.6,1.2,-4.2],[1.6,1.2,-3.98],.04,steelTool);
 for(let i=-3;i<=3;i++)for(const y of [.35,.72])kit.box(i*.92,y,-4.13,.8,.3,.05,0x4a555e),kit.box(i*.92,y+.06,-4.09,.26,.04,.04,ivory);
 // Rake and shovel lean flat on the side wall.
 for(const [b,c] of [[-2.3,0],[-1.7,1]]){
  kit.bar([-3.72,.5,b],[-3.77,2.2,b+.1],.05,0x96623b);
  if(c){kit.box(-3.7,.3,b-.02,.05,.44,.3,0x7d8486,0,0,-.06);kit.box(-3.77,2.24,b+.1,.05,.06,.2,0x24282a)}
  else{kit.box(-3.7,.46,b,.05,.05,.52,0x4b5254);for(let j=-4;j<=4;j++)kit.box(-3.69,.32,b+j*.06,.02,.28,.02,0x4b5254)}
 }
 kit.mesh(shell);
 for(const [a,b,y] of [[3.15,-1.9,.48],[3.13,-1,.48],[3.14,-1.86,1.31],[-2.81,-4.53,1.47]]){
  fixed(a,b,y,.89,.84,.82,0xc2935f);fixed(a,b,y,.14,.86,.835,0xe2b87e)
 }
 solid(3.15,-1.45,.91,1.8,1.7);
 solid(-3.11,1.37,1.22,1.87,1);
 fixed(-3.11,1.16,.33,.95,1.16,.19,red);
 fixed(-3.11,1.16,.57,.65,.68,.36,black,pole);
 fixed(-3.11,1.16,.77,.5,.5,.07,red,pole);
 for(const s of [-1,1]){
  for(const b of [.76,1.55])fixed(-3.11+s*.5,b,.24,.35,.35,.16,black,pole).rotation.z=Math.PI/2;
  fixed(-3.11+s*.36,2,.86,.055,.055,1.63,slate).rotation.x=.63
 }
 fixed(-3.11,2.48,1.51,.84,.08,.085,black);
 // Separate the moving stock from the static scenery and track batches.
 const scale=.88;
 layout.rotation.y=Math.PI/2;layout.scale.setScalar(scale);layout.position.z=-.43;
 solid(0,layout.position.z,3.18*scale,4.94*scale,1.29*scale);
 mini(0,0,.96,4.94,3.18,.19,wood);mini(0,0,1.07,4.85,3.09,.045,0x759349);
 for(const a of [-2.25,2.25])for(const b of [-1.3,1.3])mini(a,b,.49,.17,.17,.93,wood);
 const track=new T.CatmullRomCurve3(Array.from({length:32},(_,j)=>{
  const t=j*Math.PI/16;return V(2.04*Math.sin(t),1.2*Math.cos(t),1.13)
 }),true);
 function place(m,t){
  const dir=track.getTangentAt(t);
  m.position.copy(track.getPointAt(t));m.rotation.y=Math.atan2(dir.x,dir.z)
 }
 for(let i=0;i<80;i++){
  const t=i/80,tie=mini(0,0,0,.38,.079,.04,iron);place(tie,t);
  for(const s of [-1,1]){
   const rail=mini(0,0,0,.031,.17,.028,0xb1aaa0);place(rail,t);rail.translateX(s*.105);rail.position.y+=.03
  }
 }
 for(const [a,b,h] of [[-1.29,.34,.4],[-1.34,-.14,.57],[-1,-.43,.53],[1.35,.18,.53],[1.02,.52,.34],[.49,-.56,.39]]){
  mini(a,b,1.22,.05,.05,.26,wood,pole);
  for(let j=0;j<2;j++)mini(a,b,1.19+h*(.39+j*.29),.36-j*.09,.36-j*.09,h*.81,j?0x4c773f:0x315438,leaf);
  mini(a+.17,b,1.15,.18,.21,.15,0x998972,rock)
 }
 for(const [a,b,c] of [[-.52,.19,red],[.34,.1,0xe4bb6b],[.95,-.26,teal]]){
  mini(a,b,1.27,.53,.38,.36,c);
  for(const s of [-1,1]){
   mini(a,b+s*.105,1.5,.65,.29,.06,slate).rotation.x=s*.55;
   mini(a+.15*s,b+.2,1.31,.09,.025,.11,ivory)
  }
  mini(a,b+.2,1.2,.12,.03,.22,iron)
 }
 for(const a of [-1,0,1]){
  mini(a,-.73,1.35,.035,.035,.52,iron);mini(a,-.73,1.59,.04,.23,.04,iron);
  if(a<1)for(const s of [-1,1])mini(a+.5,-.73+s*.09,1.61,1.02,.015,.015,black)
 }
 batchParts(shell);batchParts(layout);batchParts(door);batchParts(roof);
 for(const m of roof.children){
  m.material=m.material.clone();m.material.transparent=true
 }
 const cars=[black,0xae5e32,teal,red].map((color,i)=>{
  const car=new T.Group();layout.add(car);
  part(car,0,0,.145,.29,.62,.09,black);
  for(const a of [-.14,.14])for(const b of [-.19,.19])part(car,a,b,.094,.13,.13,.05,slate,pole).rotation.z=Math.PI/2;
  if(!i){
   part(car,0,.09,.28,.25,.41,.25,black,pole).rotation.x=Math.PI/2;
   part(car,0,.31,.29,.095,.05,.095,gold);
   part(car,0,.19,.44,.102,.102,.19,black,pole)
  }
  if(i!==2){
   const b=i?0:-.19,d=i?.55:.23;
   part(car,0,b,.31,.29,d,.29,i?color:red);
   part(car,0,b,.37,.3,d*.64,.095,ivory);
   part(car,0,b,.47,.35,d+.06,.056,black)
  }else part(car,0,0,.33,.31,.55,.31,color,pole).rotation.x=Math.PI/2;
  batchParts(car);return car
 });
 const smoke=Array.from({length:4},()=>part(cars[0],0,0,0,.1,.1,.1,ivory,rock));
 // Paving stops at the back of the sidewalk. Only a dropped curb crosses to the
 // road, so nothing lies over the walk or the tarmac.
 function edgeAt(a,off){let z0=1e9;for(let i=1;i<street.list.length;i++){const p=street.list[i-1],q=street.list[i];if(a>=Math.min(p.x,q.x)&&a<=Math.max(p.x,q.x)){const k=(a-p.x)/(q.x-p.x||1);z0=p.z+(q.z-p.z)*k-off*Math.hypot(1,(q.z-p.z)/(q.x-p.x||1))}}return z0}
 function driveway(){
  const s=sculpt(31),half=street.width/2,walk=half+1.47,cols=[-2.8,-1.4,0,1.4,2.8],top=z+3.78,rows=5;
  const at=(a,k,y=.034)=>new T.Vector3(x+a,y,top+(edgeAt(x+a,walk)-top)*k),tones=[0xa9a18e,0xa39b88,0xaea693,0x9f9784];
  for(let i=0;i<rows;i++)for(let j=1;j<cols.length;j++){
   const g=.022,p=[at(cols[j-1]+g,i/rows+.006),at(cols[j-1]+g,(i+1)/rows-.006),at(cols[j]-g,(i+1)/rows-.006),at(cols[j]-g,i/rows+.006)];
   s.quad(...p,tones[(i*3+j*5)%4],.96+.08*s.roll())
  }
  // Dark joints show between the slabs, with a raised edging down each side.
  s.quad(at(-2.86,0,.026),at(-2.86,1,.026),at(2.86,1,.026),at(2.86,0,.026),0x6f685a);
  for(const q of [-1,1])for(let i=0;i<rows*2;i++){const a=at(q*2.95,i/rows/2,.05),b=at(q*2.95,(i+1)/rows/2-.008,.05);s.bar(a.toArray(),b.toArray(),.13,i%2?0x8d8573:0x958d7a)}
  // Tire tracks, an oil patch under the parking spot and a few cracks.
  for(const q of [-.85,.85])for(let i=0;i<14;i++){const k=i/14;s.quad(at(q-.13,k,.037),at(q-.13,k+.055,.037),at(q+.13,k+.055,.037),at(q+.13,k,.037),0x8b8474,.96+.08*s.roll())}
  for(const [a,k,r] of [[.2,.32,.34],[.42,.38,.2],[-.1,.27,.16]])for(let j=0;j<9;j++){const c=at(a,k,.04),v=n=>c.clone().add(new T.Vector3(r*(1+.16*Math.sin(n*2.3))*Math.sin(n*.698),0,.8*r*Math.cos(n*.698)));s.tri(c,v(j),v(j+1),0x5b564c)}
  for(const line of [[[-2.7,.24],[-2.1,.29],[-1.7,.27],[-1.3,.34]],[[2.75,.71],[2.2,.68],[1.9,.74],[1.3,.72]],[[-.9,.97],[-.6,.88],[-.7,.8]]])for(let i=1;i<line.length;i++)s.bar(at(...line[i-1],.038).toArray(),at(...line[i],.038).toArray(),.025,0x6d665a);
  // The curb drops to the road over the width of the drive and flares at each side.
  for(let i=0;i<10;i++){
   const e=n=>x-3.1+n*.62,f=n=>x-3.45+n*.69,v=(a,o,y)=>new T.Vector3(a,y,edgeAt(a,o));
   s.quad(v(e(i),half+.44,.034),v(f(i),half+.02,.03),v(f(i+1),half+.02,.03),v(e(i+1),half+.44,.034),i%2?0xb4aa94:0xada38d)
  }
  for(let i=0;i<12;i++){const q=i%2?1:-1,k=.12+.8*s.roll(),c=at(q*(3.15+.1*s.roll()),k,.05);s.geo(leaf,c.x,.1,c.z,.1,.16+.1*s.roll(),.1,i%3?0x6f8a3e:0x84983f,.3*(s.roll()-.5),s.roll()*3)}
  s.mesh().name='Driveway'
 }
 // Rows of single shingles, a ridge cap and white fascia, as on the rest of the street.
 function shingleRoofs(){
  const h=sculpt(37),tone=()=>shadeHex(roofColor,.78+.44*h.roll());
  // One slope: middle x, ridge line y and z, width, run down the slope and pitch.
  const slope=(m,cx,ry,rz,w,run,pitch,f)=>{
   const c=Math.cos(pitch),n=Math.sin(pitch),lay=(u,o,ww,hh,l,col,up=0)=>m.box(cx+u,ry-n*o+c*up,rz+f*(c*o+n*up),ww,hh,l,col,f*pitch);
   for(let o=.13,i=0;o<run;o+=.27,i++){
    lay(0,o,w,.08,.25,shadeHex(roofColor,i%2?.9:1.1),.05);
    for(let u=-w/2+(i%2?.14:.3);u<w/2-.2;u+=.34+.3*h.roll())lay(u,o+.02,.3,.06,.24,tone(),.085)
   }
   lay(0,run+.02,w+.06,.17,.08,ivory)
  };
  for(const f of [-1,1])slope(h,0,7.63,0,11,4.5,.35,f);
  h.box(0,7.72,0,11.05,.12,.34,shadeHex(roofColor,.78));
  for(let i=0;i<22;i++)h.box(-5.25+i*.5,7.79,0,.46,.05,.4,i%2?shadeHex(roofColor,1.12):shadeHex(roofColor,.92));
  slope(h,0,3.02,3.84,4.6,2.05,.18,1);
  h.mesh(home);
  const b=sculpt(39);
  for(const f of [-1,1]){slope(b,7,3.74,-3.25,6.1,1.72,.42,f);b.box(7,3.4,-3.25+f*.76,6,.07,1.62,0x6b5a46,f*.42)}
  b.box(7,3.82,-3.25,6.14,.1,.26,shadeHex(roofColor,.78));b.mesh(shell)
 }
 // Brick path from the porch step to the sidewalk, with soldier-course borders.
 function frontWalk(){
  const s=sculpt(23),cx=x+14.5,top=7.9,walk=street.width/2+1.47,w=.8,brick=[0xa5654a,0x9a5b43,0xb0725a,0x8f5540];
  const at=(a,k,y=.036)=>new T.Vector3(cx+a,y,top+(edgeAt(cx+a,walk)-top)*k),rows=Math.max(8,Math.round((edgeAt(cx,walk)-top)/.2));
  s.quad(at(-w-.14,0,.026),at(-w-.14,1,.026),at(w+.14,1,.026),at(w+.14,0,.026),0x8c7f69);
  for(let i=0;i<rows;i++){
   for(let j=0;j<5;j++){const o=(i%2?.16:0),a=Math.max(-w,-w+j*.4-o+(i%2?0:0)),b=Math.min(w,-w+(j+1)*.4-o);if(b-a<.06)continue;s.quad(at(a+.012,i/rows+.012),at(a+.012,(i+1)/rows-.012),at(b-.012,(i+1)/rows-.012),at(b-.012,i/rows+.012),brick[(i*5+j*3)%4],.93+.13*s.roll())}
   for(const q of [-1,1]){const p=at(q*(w+.08),(i+.5)/rows,.045);s.box(p.x,.04,p.z,.13,.06,.17,brick[(i*3+(q>0?1:2))%4])}
  }
  s.box(cx,.05,7.7,2.2,.1,.42,0x9d9380);
  for(const q of [-1,1]){const px=cx+q*1.4,pz=7.85;s.turned(px,pz,[[0,.17],[.3,.23],[.33,.25],[.36,.2],[.361,.001,0x3f3024]],0xa8583a,12);for(let i=0;i<9;i++){const a=i*2.4,r=.05+.13*((i*7)%5)/5;s.geo(ball,px+r*Math.sin(a),.44+.05*(i%3),pz+r*Math.cos(a),.13,.12,.13,i%3?0x5d7f3c:[0xd8536a,0xf0b84c][i%2])}}
  s.mesh().name='Front walk'
 }
 let opened=false,lift=0,travel=0;
 // The soldier who is sent stands on the drive and pushes the button.
 const presser=handyman([V(x+3.36,z+4.72)],()=>Math.PI,.55,()=>rail.press(),button);
 layout.visible=false;
 function whistle(){
  if(!ac||!volume)return;
  for(const delay of [0,.41])for(const hz of [525,654,785]){
   const wave=ac.createOscillator(),gain=ac.createGain(),t=ac.currentTime+delay,end=t+(delay?.54:.29);
   wave.frequency.setValueAtTime(hz*.9,t);wave.frequency.linearRampToValueAtTime(hz,t+.065);
   wave.frequency.linearRampToValueAtTime(hz*.96,end);
   gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.042*volume,t+.04);gain.gain.linearRampToValueAtTime(0,end);
   wave.connect(gain);gain.connect(ac.destination);wave.start(t);wave.stop(end)
  }
 }
 const rail={penEntry:entry,eggFound:()=>opened,gateLabel:()=>live?'Right-click to open garage':'No power. Restore the Maple substation',
  gateAt(px,py){
   if(opened||!inTeamSight(team(),entry))return false;
   const [a,b]=at(entry);return Math.hypot(px-a,py-b)<Math.max(15,.56*height/zoom)
  },
  gateSpot:()=>opened||!live?null:presser.spot(),
  toggleGate(){
   if(opened)return;
   if(!live)return say('No power to the garage door. Restore the Maple substation.');
   if(!presser.send())say('Nobody can reach the button.')
  },
  press(){
   if(opened)return;
   opened=true;spark.visible=false;button.material.color.setHex(0x75ff68);button.material.emissive.setHex(0x217622);
   report('gate',entry);say('All aboard! The Maple Street Limited.')
  },
  runGarage(dt){
   presser.step(dt);
   if(!live&&powered()){live=true;button.material.color.setHex(0xe84621);button.material.emissive.setHex(0x991600)}
   if(!opened)return;
   if(lift===1)stores();
   if(lift<1){
    lift=Math.min(1,lift+dt*.82);
    door.rotation.x=smooth(lift)*Math.PI/2;
    if(lift===1){barrier.destroyed=true;sceneryVersion++;whistle()}
   }
   const allies=team(),visible=inTeamSight(allies,entry)||allies.some(u=>Math.abs(u.p.x-x)<4&&Math.abs(u.p.z-z+.8)<4.5);
   layout.visible=visible;
   for(const m of roof.children){
    m.material.opacity=visible?1-.95*smooth(lift):1;m.material.depthWrite=!visible;m.castShadow=!visible
   }
   door.visible=!visible||lift<1;
   if(!visible)return;
   const last=travel;travel+=dt/8;
   if(Math.floor(last/2)!==Math.floor(travel/2))whistle();
   cars.forEach((car,i)=>place(car,(travel+1-i*.068)%1));
   smoke.forEach((m,i)=>{
    const t=(travel*11+i/4)%1;m.position.set(.055*Math.sin(7*t),.54+t*.61,.19-.61*t);
    m.scale.setScalar(.15*Math.sin(t*Math.PI))
   })
  }
 };
 return rail
}
// A play pit: uneven sand held in by timbers, scuffed hollows where children land, and
// the toys they left behind.
function sandPit(s,x,z,w,d){
 const nx=Math.round(w/.26),nz=Math.round(d/.26),dents=[[-2.8,.35,.8],[-.7,.35,.8],[3.4,2.15,.75]],tones=[0xceae77,0xcbaa73,0xd2b27c,0xc8a76f];
 const y=(i,j)=>{
  const a=(i/nx-.5)*w,b=(j/nz-.5)*d,edge=Math.min(i,j,nx-i,nz-j)/3;
  let h=.07+.09*terrainNoise(a,b,1.3,4)+.05*terrainNoise(a,b,.6,7);
  for(const [u,v,r] of dents)h-=.09*Math.max(0,1-Math.hypot(a-u,b-v)/r);
  return .03+Math.max(0,h)*Math.min(1,.4+edge*.6)
 };
 const at=(i,j)=>new T.Vector3(x+(i/nx-.5)*w,y(i,j),z+(j/nz-.5)*d);
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
  const a=((i+.5)/nx-.5)*w,b=((j+.5)/nz-.5)*d,worn=dents.some(([u,v,r])=>Math.hypot(a-u,b-v)<r*.8);
  s.quad(at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j),worn?0xb99863:tones[Math.floor(4*terrainNoise(a,b,.8,11))%4],.97+.05*s.roll())
 }
 for(let i=0;i<150;i++){const a=(s.roll()-.5)*(w-.5),b=(s.roll()-.5)*(d-.5),k=.03+.04*s.roll();s.box(x+a,.13,z+b,k,k*.7,k,i%3?0xa98853:0xe6cf9f,0,a*9)}
 // Rake marks curve round one end.
 for(let r=.7;r<2.1;r+=.22)for(let i=0;i<9;i++){const a=2.6+i*.17,b=a+.17,p=q=>[x+4.2+r*Math.sin(q),.135,z-1.9-r*Math.cos(q)];s.bar(p(a),p(b),.035,0xb8965f)}
 for(const f of [-1,1]){
  for(let i=0;i<4;i++)s.box(x-w/2+(i+.5)*w/4,.13,z+f*d/2,w/4-.03,.26,.2,i%2?0x7d5b3a:0x8a6642);
  for(let i=0;i<2;i++)s.box(x+f*w/2,.13,z-d/4+i*d/2,.2,.26,d/2-.03,i?0x7d5b3a:0x8a6642);
  for(const q of [-1,1])s.box(x+f*w/2,.18,z+q*d/2,.3,.36,.3,0x6a4c30)
 }
 // Castle, bucket and spade, and a dump truck.
 const c=[x+1.9,z+1.5];s.turned(...c,[[.1,.62],[.3,.5],[.31,.3],[.62,.24],[.66,.28],[.72,.28],[.721,.001]],0xdcc08b,12);
 for(const [a,b] of [[-.42,-.3],[.42,-.3],[-.42,.34],[.42,.34]])s.turned(c[0]+a,c[1]+b,[[.1,.2],[.38,.16],[.42,.19],[.48,.19],[.481,.001]],0xd2b27a,9);
 s.bar([c[0],.7,c[1]],[c[0],1.02,c[1]],.025,0x6b4933);s.box(c[0]+.11,.95,c[1],.2,.13,.02,0xb5352a);
 s.turned(c[0]+1.15,c[1]+.3,[[.1,.13],[.4,.19],[.43,.21],[.431,.17,0x8d2a22],[.2,.12,0x8d2a22],[.2,.001,0xcaa66b]],0xc8402f,12);
 s.bar([c[0]+.9,.16,c[1]+.75],[c[0]+1.35,.2,c[1]+.95],.04,0x2f7f86);s.box(c[0]+1.45,.19,c[1]+1,.2,.03,.16,0x2f7f86,0,.4);
 const [u,v]=[x-4.2,z+1.7];s.box(u,.3,v,.62,.1,.3,0x3a3f40);s.box(u-.1,.44,v,.4,.2,.32,0xe0a52f);s.box(u+.24,.42,v,.18,.24,.3,0xc8402f);for(const a of [-.2,.2])for(const b of [-.17,.17])s.bar([u+a,.2,v+b-.03],[u+a,.2,v+b+.03],.17,0x1d1f20)
}
// Two paramedics bring the injured mechanic out of the clinic on a stretcher, load
// him through the back doors and climb in after him. Times are seconds from `start`.
function clinicPickup(van,start,points){
 const walk=new T.CatmullRomCurve3(points.map(p=>V(...p)),false,'centripetal'),span=walk.getLength(),pace=2.35,there=span/pace,done=there+4;
 const cast=new T.Group(),cot=new T.Group();cast.name='Clinic pickup';cast.visible=false;scene.add(cast);cast.add(cot);
 const s=sculpt(23),steel=0xaab2b4;
 s.box(0,.7,0,.6,.06,1.94,steel);s.box(0,.78,0,.56,.12,1.86,0xe9e6da);s.box(0,.87,-.74,.46,.09,.34,0xf7f4ea);
 for(const q of [-1,1]){s.bar([q*.32,.7,-.95],[q*.32,.7,.95],.05,steel);s.bar([q*.33,.92,-.3],[q*.33,.92,.55],.035,steel);for(const v of [-.3,.12,.55])s.bar([q*.33,.7,v],[q*.33,.92,v],.03,steel)}
 s.bar([-.28,.98,-1.02],[.28,.98,-1.02],.045,0x2f3437);for(const q of [-.28,.28])s.bar([q,.7,-.95],[q,.98,-1.02],.04,steel);
 s.bar([.3,.7,-.6],[.3,1.72,-.6],.03,steel);s.box(.3,1.6,-.53,.13,.22,.05,0xdfeef0);s.bar([.3,1.5,-.53],[.12,.95,-.3],.012,0xdfeef0);
 // A blanket covers him to the chest: over both legs, up at the toes, down past the mattress.
 const ridge=[[-.3,1.09],[-.12,1.1],[.1,1.07],[.32,1.05],[.5,1.02],[.64,1.05],[.74,1.16],[.84,1.15],[.94,.93],[.97,.72]],drape=[[-.335,0],[-.31,.42],[-.23,.72],[-.12,1],[0,.86],[.12,1],[.23,.72],[.31,.42],[.335,0]];
 const cloth=(i,j)=>{const [z,top]=ridge[i],[x,k]=drape[j];return new T.Vector3(x,.72+(top-.72)*k+(k?.008*Math.sin(i*2.3+j*1.7):0),z)};
 for(let i=0;i<ridge.length-1;i++)for(let j=0;j<drape.length-1;j++)s.quad(cloth(i,j),cloth(i+1,j),cloth(i+1,j+1),cloth(i,j+1),i?0x9c3b32:0xe9e6da);
 s.mesh(cot);
 const under=new T.Group(),w=sculpt(24);cot.add(under);
 for(const v of [-.62,.62])for(const q of [-1,1]){w.bar([q*.26,.7,v],[q*.26,.14,-v*.86],.04,steel);w.rod(q*.26,.09,v*.94,.17,.06,0x24282a,Math.PI/2,Math.PI/2)}w.mesh(under);
 const hurt=person(0,0,{kind:'mechanic',shirt:0x56697a,pants:0x56697a,sleeve:'long',build:'lean',beard:.4,hair:0x5a4332,boots:0x4a4648});
 cot.add(hurt.root);hurt.root.position.set(0,.93,.8);hurt.root.rotation.x=-Math.PI/2;
 prop(0,.004,.155,.19,.21,.05,0xf4efe2,pole,hurt.head);
 const crew=[0,1].map(i=>{const p=person(0,0,{kind:'paramedic'+i,shirt:0xf1eee2,pants:0x2c3a55,sleeve:'short',build:i?'lean':'tidy',hair:i?0x3a2a20:0x7a5a3c,boots:0x33363a});cast.add(p.root);prop(0,.125,.24,.13,.02,.04,red,box,p.torso);prop(0,.125,.24,.04,.02,.13,red,box,p.torso);return p});
 // Hinged leaves over a dark doorway, at the clinic and on the ambulance.
 const inside=prop(points[0][0],-21.985,1.03,1.05,.02,2.04,0x171a1b,box),leaf=new T.Group();leaf.position.set(points[0][0]-.52,0,-21.96);scene.add(leaf);inside.visible=leaf.visible=false;
 prop(.52,0,1.03,1.04,.05,2.02,0x4b5f66,box,leaf);prop(.52,.03,1.56,.52,.03,.5,0x2f4750,box,leaf);prop(.92,.05,1,.06,.08,.06,0xe4ab49,box,leaf);
 const hold=prop(-2.375,0,1.27,.02,1.44,1.3,0x1a1d1f,box,van),doors=[-1,1].map(q=>{const g=new T.Group();van.add(g);g.position.set(-2.39,.0,q*.76);prop(0,-q*.38,1.27,.05,.74,1.32,0xe9e2cb,box,g);prop(-.03,-q*.38,1.62,.02,.46,.4,0x314558,box,g);prop(-.035,-q*.38,1.12,.015,.2,.06,red,box,g);return g});
 hold.visible=false;
 const lead=t=>walk.getPointAt(clamp(t*pace/span,0,1));
 return {span:done+.5,near:p=>{let d=99;for(let i=0;i<=30;i++)d=Math.min(d,D(p,walk.getPointAt(i/30)));return d},
  update(t){
   t-=start;const open=smooth((t+.5)/.45)*(1-smooth((t-2.2)/.6)),back=smooth((t-there+1.6)/.6)*(1-smooth((t-done+.5)/.45));
   inside.visible=leaf.visible=open>.001;leaf.rotation.y=-1.8*open;
   hold.visible=back>.001;doors.forEach((g,i)=>g.rotation.y=(i?1:-1)*1.95*back);
   cast.visible=t>0&&t<done;if(!cast.visible)return;
   const p=lead(t),q=lead(t+.3),r=lead(t-.3),yaw=t>there-.35?0:Math.atan2(q.x-r.x,q.z-r.z),push=smooth((t-there)/1.1),k=Math.min(1,.12+(t-(cot.at??t))*7);cot.at=t;
   cot.position.set(p.x,.12*push,p.z+2.3*push);cot.rotation.y+=wrap(yaw-cot.rotation.y)*k;
   under.scale.y=1-.8*push;under.position.y=.56*push;cot.visible=push<1;
   hurt.pose(clock*.6,false,'safe');for(const l of hurt.legs)for(const j of [l.thigh,l.knee,l.ankle])j.rotation.set(0,0,0);hurt.head.rotation.y=.25*Math.sin(clock*.7);for(const [i,{arm,elbow}] of hurt.arms.entries()){arm.rotation.set(.06,0,(i?1:-1)*.12);elbow.rotation.set(i?-1.25:-.12,0,i?-.5:0)}
   const c=Math.cos(cot.rotation.y),n=Math.sin(cot.rotation.y),put=(o,a)=>V(p.x+o*c+a*n,p.z-o*n+a*c);
   // One pushes at the head. The other walks beside the rail, then climbs in first.
   for(const [i,m] of crew.entries()){
    const board=smooth((t-there-(i?.9:1.7))/1.1),from=i?put(.78,.15-1.1*push):put(0,-1.52+.9*push),to=V(p.x,p.z+2.1);
    m.root.position.set(from.x+(to.x-from.x)*board,.62*smooth(board*1.6-.1),from.z+(to.z-from.z)*board);m.root.rotation.y=cot.rotation.y+(i&&!push?-.18:0);m.root.visible=board<.92;
    m.pose(clock,t<there||board>.02);
    for(const [j,{arm,elbow}] of m.arms.entries())if(!i&&push<.9){arm.rotation.set(-.62,0,(j?1:-1)*.02);elbow.rotation.set(-.62,0,0)}else if(i&&!j&&push<.2){arm.rotation.set(-.35,0,-.34);elbow.rotation.set(-.5,0,0)}
   }
  }}
}
function porchMission(){
 // Main stays straight for the ambulance. The side streets wander off it.
 const routes=[
  routeLine([[-10,-120],[-7,-90],[-1,-66],[0,-54],[0,-30],[0,0],[0,30],[0,54],[4,68],[-5,92],[4,120]],5.6,'asphalt'),
  // The ambulance runs Main from end to end, so no barriers stand across it.
  routeLine([[0,16],[-16,16],[-30,16.6],[-42,20.6],[-54,25],[-74,23],[-98,34],[-120,30]],5,'asphalt'),
  routeLine([[0,-10],[-16,-10.2],[-28,-12.6],[-40,-19],[-53,-30],[-70,-36],[-94,-30],[-120,-42]],5,'asphalt'),
  routeLine([[0,14],[16,14],[30,17],[42,20.6],[54,20],[74,26],[96,14],[120,20]],5,'asphalt'),
  routeLine([[0,-13],[16,-13.2],[30,-10.6],[42,-6.6],[54,-7],[74,-16],[96,-10],[120,-24]],5,'asphalt')
 ];
 routes[0].open=true;
 const main=z=>{const l=routes[0].list;for(let i=1;i<l.length;i++)if(l[i].z>=z){const a=l[i-1],b=l[i],k=clamp((z-a.z)/(b.z-a.z),0,1);return a.x+(b.x-a.x)*k}return l.at(-1).x};
 const lamps=[],relays=[],lit=new Set(),bystanders=[],decks=[],lots=[];
 const feeds=[],loafers=[];
 let runDog,aid,clinic,deadline,van,driver,departure,pickup;
 function park(z){
  const x=main(z)+1.2;van.position.set(x,horizon.outside(x,z)>0?horizon.surface(x,z)+.05:0,z);
  van.rotation.y=Math.atan2(main(z+1.5)-main(z-1.5),3)-Math.PI/2;van.visible=true
 }
 // Drive in from the edge of town at a steady speed, brake to a stop at the
 // clinic door, wait a moment, then pull away down Main and out of the map.
 const stop=-16.2,speed=15,brake=5,cruise=(76+stop-speed*speed/2/brake)/speed,pulled=cruise+speed/brake;
 // The way from the clinic door round to the back of the ambulance.
 const carry=[[9,-24.2],[9,-21.4],[6.6,-20.3],[4,-21],[2,-22.4],[1.2,-21.7],[1.2,-20.3]];let leaves=pulled+8;
 const vanAt=t=>{const b=clamp(t-cruise,0,speed/brake),u=Math.max(0,t-leaves);return -76+speed*Math.min(t,cruise)+speed*b-brake*b*b/2+(u<2.4?2.9*u*u:16.7+13.9*(u-2.4))};
 return {inField:(x,z)=>Math.abs(x+26)<4.3&&z>-3&&z<12||lots.some(l=>Math.abs(x-l.x)<l.w/2&&Math.abs(z-l.z)<l.d/2),
 // Porch decks stand a step above the lawn.
 rise:.22,height:(x,z)=>{for(const p of decks){const a=Math.abs(x-p.x),b=Math.abs(z-p.z);if(a<p.w/2+.5&&b<p.d/2+.5)return .22*clamp(2*Math.min(p.w/2+.5-a,p.d/2+.5-b),0,1)}return 0},title:'Porch Lights',ground:0x70834d,region:'suburb',routes,tree:['oak','oak','pine'],stone:0x8a8272,paved:(x,z)=>x>14&&x<22.4&&z>-29.4&&z<-17||x>-15.4&&x<-4&&z>-34&&z<-28.8,
 brief:'The neighborhood clinic has lost power. Send your engineer to any two substations. Protect him while he works or the clinic stays dark. Hold the clinic until the ambulance gets through. The third substation powers the warning lamps on the SSF’s approach.',
 soil(){
  const roll=sceneryRandom(44);
  for(let i=0;i<5600;i++){const x=(roll()-.5)*groundSpan,z=(roll()-.5)*groundSpan;dc.fillStyle=i%3?'#51663033':'#a3a45c22';dc.fillRect(x,z,.2,.2)}
 },
 life(dt){runDog(dt)},
 epilogue(){if(departure){park(Math.min(112,vanAt(clock-departure)));if(van.position.z>108)van.visible=false}},
 build(){
  sun.color.setHex(0xffb087);sun.intensity=.5;
  scene.children.find(o=>o.isHemisphereLight).color.setHex(0xa0b6ee);
  const s=sculpt(71),town=site(0,0),concrete=0xc4b295;
  // Walks follow every street. Crossings mark the corners along Main.
  onGround(()=>{
   const along=(r,o,w,c,skip)=>{dc.strokeStyle=c;dc.lineWidth=w;dc.beginPath();let on=false;r.list.forEach((p,i)=>{const a=r.list[Math.max(0,i-1)],b=r.list[Math.min(r.list.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,x=p.x+o*(b.z-a.z)/l,z=p.z-o*(b.x-a.x)/l;if(Math.max(Math.abs(p.x),Math.abs(p.z))>fieldLimit-1.3||routes.some(q=>q!==r&&nearRoute([q],x,z)<.7)){on=false;return}if(on)dc.lineTo(x,z);else dc.moveTo(x,z);on=true});dc.stroke()};
   for(const r of routes)for(const q of [-1,1]){along(r,q*(r.width/2+.95),1.02,'#b3a58c');along(r,q*(r.width/2+.95),.86,'#c4b7a0');along(r,q*(r.width/2+.3),.14,'#8f8674')}
   for(const r of routes)for(const q of [-1,1])for(let i=0;i<r.list.length;i++){const p=r.list[i];if(Math.max(Math.abs(p.x),Math.abs(p.z))>fieldLimit-1.3)continue;const a=r.list[Math.max(0,i-1)],b=r.list[Math.min(r.list.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,n=[(b.z-a.z)/l,-(b.x-a.x)/l],k=q*(r.width/2+.95);dc.strokeStyle='#9a8d78';dc.lineWidth=.05;dc.beginPath();dc.moveTo(p.x+n[0]*(k-.42),p.z+n[1]*(k-.42));dc.lineTo(p.x+n[0]*(k+.42),p.z+n[1]*(k+.42));dc.stroke()}
   // Round every corner: tarmac out to the bend, a curb, then the walk swinging from
   // one street into the other with its joints fanned out.
   for(const [z1,q] of [[16,-1],[-10,-1],[14,1],[-13,1]])for(const e of [-1,1]){
    // The side street has already begun to bend where the corner hands over to its walk.
    const z0=routes.slice(1).flatMap(r=>r.list).filter(p=>Math.abs(p.z-z1)<4&&p.x*q>0).reduce((a,b)=>Math.abs(b.x-q*6.05)<Math.abs(a.x-q*6.05)?b:a).z;
    const R=1.6,cx=q*(3.75+R),cz=z0+e*(3.45+R),a0=Math.atan2(0,-q),a1=Math.atan2(-e,0),swing=Math.atan2(Math.sin(a1-a0),Math.cos(a1-a0)),turn=swing<0;
    const arc=(r,w,c)=>{dc.strokeStyle=c;dc.lineWidth=w;dc.beginPath();dc.moveTo(cx-q*r,cz+e*1.6);dc.lineTo(cx-q*r,cz);dc.arc(cx,cz,r,a0,a1,turn);dc.lineTo(cx+q*.7,cz-e*r);dc.stroke()};
    dc.fillStyle='#595857';dc.beginPath();dc.moveTo(q*2.8,cz);dc.lineTo(q*2.8,z0+e*2.5);dc.lineTo(cx,z0+e*2.5);dc.arc(cx,cz,R+.95,a1,a0,!turn);dc.fill();
    arc(R+.77,.36,'#ae9877');arc(R,1.02,'#b3a58c');arc(R,.86,'#c4b7a0');arc(R+.65,.14,'#8f8674');
    dc.strokeStyle='#9a8d78';dc.lineWidth=.05;
    for(let i=0;i<=4;i++){const a=a0+swing*i/4;dc.beginPath();dc.moveTo(cx+(R-.42)*Math.cos(a),cz+(R-.42)*Math.sin(a));dc.lineTo(cx+(R+.42)*Math.cos(a),cz+(R+.42)*Math.sin(a));dc.stroke()}
   }
   dc.fillStyle='#e6dcc0';
   for(const [z,side] of [[16,-1],[-10,-1],[14,1],[-13,1]])for(let j=0;j<7;j++)dc.fillRect(side*3.94-.64,z-2.2+j*.7,1.28,.3);
   for(const z of [19.8,-16.8])for(let j=0;j<7;j++)dc.fillRect(-2.5+j*.78,z,.34,1.3);
   // Clinic and market parking.
   dc.fillStyle='#55534f';dc.fillRect(16.6,-20.2,3.2,3.3);dc.fillRect(-6.3,-32.9,2.1,3);
   for(const [x,z,w,d,n] of [[18.2,-24.6,8,9,4],[-10.6,-31.4,9,5,4]]){
    dc.fillStyle='#55534f';dc.fillRect(x-w/2,z-d/2,w,d);dc.fillStyle='#d9cfb4';
    for(let i=0;i<=n;i++)dc.fillRect(x-w/2+.2+i*(w-.4)/n,z-d/2+.3,.1,Math.min(4,d-.6))
   }
  });
  // Whole lots are laid out from the road inward. Every front door gets a walk to
  // the sidewalk, and every drive runs from the curb to a garage or a parking spot.
  const slabs=(at,a,b,from,width,colors,size=.82,lift=.034)=>{
   // Each edge finds the back of the sidewalk by itself, so the end follows the road.
   const edge=u=>{let v=from,n=0;while(n++<500&&nearRoute(routes,...at(u,v))>1.47)v+=.04;return v},cols=Math.max(1,Math.round((b-a)/width)),ends=Array.from({length:cols+1},(_,i)=>edge(a+(b-a)*i/cols));
   const rows=Math.max(1,Math.round((Math.max(...ends)-from)/size)),p=(i,k,y=lift)=>{const [x,z]=at(a+(b-a)*i/cols,from+(ends[Math.round(i)]??ends[Math.floor(i)])*k-from*k);return new T.Vector3(x,y,z)};
   for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const g=.03,q=(u,k)=>{const e=ends[i]+(ends[i+1]-ends[i])*u,[x,z]=at(a+(b-a)*(i+u)/cols,from+(e-from)*k);return new T.Vector3(x,lift,z)},u0=g*cols/(b-a),k0=(j+.03)/rows,k1=(j+.97)/rows;
    s.quad(q(u0,k0),q(u0,k1),q(1-u0,k1),q(1-u0,k0),colors[(i*3+j*5)%colors.length],.95+.09*s.roll())
   }
   return ends
  };
  // A single garage with a paneled door, its ridge running back from the drive.
  const garage=(at,yaw,u,v,color,roof)=>{
   const [x,z]=at(u,v-2.7),{H,L,skin:h}=openShell('GARAGE',x,z,3.7,5.4,{face:yaw,heights:[2.6],outer:color,inner:0xb3a68c,doors:[{c:0,w:2.7,top:2.24,kind:'roll'}]}),lite=shadeHex(color,1.12);
   h.box(0,1.3,0,3.6,2.6,5.3,color);h.box(0,.14,0,3.68,.28,5.38,0x70685c);
   for(let y=.4;y<2.6;y+=.24)for(const f of [-1,1])h.box(f*1.8,y,0,.05,.2,5.3,y*5%2<1?color:lite,0,0,-f*.07);
   for(const f of [-1,1])for(const e of [-1,1])h.box(f*1.76,1.3,e*2.62,.16,2.6,.16,ivory);
   h.box(0,1.12,2.66,2.7,2.24,.06,ivory);for(let i=0;i<4;i++)for(let j=0;j<3;j++)h.box(-.82+j*.82,.33+i*.54,2.7,.74,.44,.04,i===3?0x314558:0xd9d2be);h.box(0,.55,2.75,.24,.05,.05,0x4b463e);
   const rise=.95,slope=Math.atan2(rise,1.85),run=Math.hypot(rise,1.85)+.24;
   for(const f of [-1,1]){
    h.box(f*Math.cos(slope)*run/2,2.6+rise-Math.sin(slope)*run/2+.05,0,run,.1,5.8,roof,0,0,-f*slope);
    for(let o=.14;o<run;o+=.27)h.box(f*Math.cos(slope)*o,2.6+rise-Math.sin(slope)*o+.09,0,.14,.1,5.82,shadeHex(roof,o*9%2<1?.88:1.08),0,0,-f*slope);
    const a=new T.Vector3(-1.78,2.58,f*2.63),b=new T.Vector3(1.78,2.58,f*2.63),c=new T.Vector3(0,2.6+rise,f*2.63);f>0?h.tri(a,b,c,color):h.tri(b,a,c,color)
   }
   h.box(0,2.95,2.66,.5,.36,.05,0x4b463e);
   const F=furnish(L),room=F.room(-1.67,1.67,-2.52,2.52),n=Math.abs(Math.round(x+z))%3;L.floor([0x8b8a84,0x868580],-1.67,1.67,-2.52,2.52,1.7,1.7);
   F.line(room,'B',[['bench',n?1.8:2.2],['chest',[0xb8301f,0x3f5f7a,0x5b6a4a][n]]]);F.line(room,'L',[['shelf',1.6,1.7],['tires',3+n]]);F.line(room,'R',[n?['crates',3]:['barrels',2],['cabinet']]);
   finishHouse(H)
  };
  // Porch glow panels sit behind the window bars and stay dark until the power returns.
  const home=(x,z,face,w,d,color,roof,{porch=false,drive=0,shed=false,depth=5}={})=>{
   const k=1.42,q=face%2,g=site(x,z),h=sculpt(x*3+z*7),lid=sculpt(x+z),glow=sculpt(3),lit=new T.Group();
   g.scale.set(k,1.08,k);g.rotation.y=face*Math.PI/2;
   const at=(u,v)=>[x+u*Math.cos(face*Math.PI/2)+v*Math.sin(face*Math.PI/2),z-u*Math.sin(face*Math.PI/2)+v*Math.cos(face*Math.PI/2)],front=d*k/2,wide=w*k/2;
   const lot=(u0,u1,v0,v1,drive)=>{const [a,b]=at((u0+u1)/2,(v0+v1)/2),o=u1-u0,e=v1-v0;lots.push({x:a,z:b,w:q?e:o,d:q?o:e,drive})};
   // The porch roof goes with the roof of the house when the player looks in.
   if(porch){
    h.box(0,.1,d/2+.82,w*.6,.2,1.6,0x9a8767);for(let i=0;i<9;i++)h.box(-w*.27+i*w*.0675,.21,d/2+.82,w*.06,.03,1.58,i%2?0xa8946f:0x937f5f);
    lid.box(0,2.34,d/2+.85,w*.66,.09,1.8,roof,.16);lid.box(0,2.2,d/2+1.55,w*.62,.14,.1,ivory);
    for(const a of [-.28,.28]){h.box(a*w,.6,d/2+1.5,.11,.8,.11,ivory);lid.box(a*w,1.6,d/2+1.5,.11,1.2,.11,ivory);h.box(a*w,.28,d/2+1.5,.2,.16,.2,ivory)}
    for(const a of [-1,1]){h.box(a*w*.19,.95,d/2+1.5,w*.17,.06,.07,ivory);for(let i=0;i<5;i++)h.box(a*w*.19+(i-2)*w*.035,.58,d/2+1.5,.04,.7,.04,ivory);const [bx,bz]=at(a*w*.19*k,front+1.5*k),l=w*.17*k;blocks.push({x:bx,z:bz,w:q?.2:l,d:q?l:.2,h:1.35})}
    h.box(0,.07,d/2+1.78,w*.2,.14,.34,0xb5a389);
    h.box(-w*.2,.5,d/2+.6,.55,.08,.5,0x6b4933);h.box(-w*.2,.8,d/2+.38,.55,.6,.07,0x6b4933,-.15);
    const [px,pz]=at(0,front+.82*k);decks.push({x:px,z:pz,w:q?1.6*k:w*.6*k,d:q?w*.6*k:1.6*k})
   }
   if(porch)h.mesh(g);
   const H=openCabin(x,z,w*k,d*k,color,'',roof,'house',{face,more(p,H,L){
    if(porch){const top=new T.Group();top.scale.set(k,1.08,k);lid.mesh(top);H.roof.add(top)}
    for(const o of L.panes){const y=(o.low+o.top)/2,v=o.q-o.out*.03;glow.box(o.alongX?o.c:v,y,o.alongX?v:o.c,o.alongX?o.w:.004,o.top-o.low,o.alongX?.004:o.w,0xffffff)}
   }});
   // The lit panes make way when the player looks inside.
   H.doorway.add(lit);H.tick=()=>{lit.visible=!H.shown?.[0]};
   const m=glow.mesh(lit);m.castShadow=m.receiveShadow=m.visible=false;lamps.push({m,x,z});
   lot(-wide-1.3,wide+1.3,-front-1.3,front+(porch?2.6:1.3));
   const start=front+(porch?2.78:.35),ends=slabs(at,-.62,.62,start,1.24,[0xb5a389,0xa89880,0xaf9d84]);lot(-1,1,start,Math.max(...ends));
   // The mailbox stands beside the walk, just behind the sidewalk.
   let out=ends[0]+.6;while(nearRoute(routes,...at(1.2,out))<1.75)out-=.05;
   const post=at(1.2,out);s.box(post[0],.5,post[1],.1,1,.1,0x6b4933);s.box(post[0],1.06,post[1],.3,.28,.52,0x384457,0,face*Math.PI/2);s.box(...[at(1.37,out)].flatMap(p=>[p[0],1.24,p[1]]),.04,.26,.05,0xb5352a);
   if(drive){
    const u=drive*(wide+1.95),back=front-depth,far=slabs(at,u-1.3,u+1.3,back,1.3,[0xa9a18e,0xa39b88,0xaea693,0x9f9784],1.3,.03);
    lot(u-1.4,u+1.4,back,Math.max(...far)+3.2,true);
    // The curb drops where the drive meets the road.
    const curb=(a,lim)=>{let v=back,n=0;while(n++<700&&nearRoute(routes,...at(a,v))>lim)v+=.03;const [cx,cz]=at(a,v);return new T.Vector3(cx,.032,cz)};
    for(let i=0;i<4;i++){const a=u-1.45+i*.725,b=a+.725;s.quad(curb(a,.44),curb(a-.08,.02),curb(b+.08,.02),curb(b,.44),i%2?0xb4aa94:0xada38d)}
    // A short path links the drive to the front walk, clear of the flower beds.
    const v=front+(porch?3.2:1.75);if(Math.min(...ends)>v+.5&&Math.min(...far)>v+.5)for(let a=.75;a<Math.abs(u)-1.4;a+=.8){const [px,pz]=at(drive*(a+.36),v);s.box(px,.025,pz,q?.8:.7,.05,q?.7:.8,Math.round(a*9)%2?0xb5a389:0xa89880)}
    if(shed){garage(at,face,u,back+.1,shadeHex(color,.96),roof);lot(u-2.1,u+2.1,back-5.8,back)}
   }
   for(const a of [-1,1])for(let i=0;i<3;i++){const p=at(a*(w*k*.2+i*.85),front+.6);if(!porch||i>1)plant('bush',p[0],p[1],.68+.2*((i+x*x)%2),1)}
   for(let i=0;i<4;i++){const p=at((i-1.5)*w*k*.27,-front-.6);if((i+Math.round(Math.abs(x)))%3)plant('bush',p[0],p[1],.9,1)}
   // Bins and a gas meter on the side away from the drive.
   for(const o of [0,.8]){const p=at(-(drive||1)*(w*k/2+.55),-.6+o);s.rod(p[0],.45,p[1],.55,.86,o?0x4d5b4a:0x55585a);s.rod(p[0],.92,p[1],.62,.09,0x3b3e40)}
   return g
  };
  // Is this patch clear of buildings, walks, drives, sidewalks and props?
  const open=(x,z,r,w=0,d=0)=>nearRoute(routes,x,z)>1.6+r+Math.min(w,d)&&[-1,0,1].every(k=>nearRoute(routes,x+k*w,z+k*d)>1.6)&&!lots.some(b=>Math.abs(b.x-x)<b.w/2+r+w&&Math.abs(b.z-z)<b.d/2+r+d)&&!houses.some(H=>Math.abs(H.x-x)<H.w/2+r+w&&Math.abs(H.z-z)<H.d/2+r+d)&&!blocks.some(b=>Math.abs(b.x-x)<b.w/2+r+w&&Math.abs(b.z-z)<b.d/2+r+d);
  // Wooden poles carry three lines down each street, with a drop to every house and
  // a feeder to each substation. The wires sag between them.
  const powerLines=(s,feeds)=>{
   const wires=sculpt(19),wood=0x5f4632,top=6.5,line=(a,b,sag,thick=.03)=>{let last=a;const n=Math.max(5,Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])/2));for(let i=1;i<=n;i++){const k=i/n,p=[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k-4*sag*k*(1-k),a[2]+(b[2]-a[2])*k];wires.bar(last,p,thick,0x1f2325);last=p}};
   const runs=[
    [[-5.2,50],[-5.2,36.6],[-5.2,21.4],[-5.2,10.6],[-5.2,-4.9],[-5.2,-15.6],[-5.2,-28],[-5.2,-41],[-5.2,-51]],
    [[-5.2,21.4],[-16.4,21.4],[-29.2,22],[-42.6,26.9],[-51,30.2]],
    [[-5.2,10.6],[5.4,9.2],[21.4,9.7],[36.8,14],[50.6,14.8]],
    [[-5.2,-4.9],[-18.6,-5.2],[-31,-8.4],[-45.4,-16.6]],
    [[-5.2,-15.6],[5.4,-18],[23.4,-17.2],[37.6,-13.2],[50.8,-11.6]],
    [[-18.6,-5.2],[-22.4,-16.9]]
   ],poles=new Map();
   for(const run of runs)for(const [i,[x,z]] of run.entries()){
    const a=run[Math.max(0,i-1)],b=run[Math.min(run.length-1,i+1)],key=x+','+z;
    if(!poles.has(key))poles.set(key,{x,z,yaw:Math.atan2(b[0]-a[0],b[1]-a[1])})
   }
   const pin=(p,j)=>[p.x+j*.85*Math.cos(p.yaw),top+.24,p.z-j*.85*Math.sin(p.yaw)];
   for(const p of poles.values()){
    s.turned(p.x,p.z,[[0,.17],[.4,.15],[top+.7,.1],[top+.72,.001]],wood,9);s.box(p.x,top,p.z,2,.14,.14,wood,0,p.yaw);
    for(const q of [-1,1])s.bar([p.x+q*.6*Math.cos(p.yaw),top-.05,p.z-q*.6*Math.sin(p.yaw)],[p.x,top-.75,p.z],.05,0x4b5254);
    for(const j of [-1,0,1]){const [x,y,z]=pin(p,j);s.rod(x,j?y-.1:top+.76,z,.09,.18,ivory)}
   }
   const tip=(p,j)=>j?pin(p,j):[p.x,top+.86,p.z];
   for(const run of runs)for(let i=1;i<run.length;i++){
    const a=poles.get(run[i-1].join()),b=poles.get(run[i].join()),flip=Math.cos(a.yaw-b.yaw)<0?-1:1,l=Math.hypot(a.x-b.x,a.z-b.z);
    for(const j of [-1,0,1])line(tip(a,j),tip(b,j*flip),.03*l)
   }
   const nearest=(x,z)=>[...poles.values()].sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
   for(const [x,y,z] of feeds){const p=nearest(x,z);for(const j of [-1,0,1])line([p.x,top-.35-.12*j,p.z],[x+.7*j,y,z],.35)}
   for(const b of [...houses.filter(H=>/Cottage|MAPLE HOUSE/.test(H.name))]){
    const p=nearest(b.x,b.z),dx=p.x-b.x,dz=p.z-b.z,y=b.levels[1]?5.6:2.45,k=Math.min((b.w/2+.05)/Math.max(.01,Math.abs(dx)),(b.d/2+.05)/Math.max(.01,Math.abs(dz)));
    s.box(b.x+dx*k,y,b.z+dz*k,.16,.3,.16,0x7c8486);line([p.x,top-.5,p.z],[b.x+dx*k,y+.1,b.z+dz*k],.25,.035)
   }
   const m=wires.mesh(town);m.name='Power lines';m.receiveShadow=false
  };
  Object.assign(this,modelRailroad(-26,2.5,lamps,()=>relays[0]?.done,routes[1]));
  lots.push({x:-26,z:2,w:10,d:10},{x:-11.5,z:3.5,w:10.4,d:12},{x:-19,z:3,w:6,d:7},{x:-25,z:-36.4,w:12.5,d:8},{x:9,z:-22,w:10,d:9.5},{x:18.2,z:-22.6,w:8.6,d:14},{x:-11,z:-34.6,w:10,d:12},{x:-5,z:-31.4,w:3,d:4},{x:6,z:-19,w:5,d:5},{x:24.3,z:1,w:6,d:4.6},{x:-20.5,z:-21.5,w:6,d:4.6},{x:0,z:37,w:10,d:6});
  // Southwest street and the west side of Main.
  home(-12.4,27.5,1,6.2,4.6,0x7f9394,0x4a4644,{porch:true,drive:-1,shed:true,depth:5});
  home(-12.4,42.6,1,6,4.4,0xd8cfb8,0x5b4a3e,{drive:-1,depth:6});
  home(-24.4,27.4,2,6.4,4.4,0xc9b184,0x664439,{drive:-1,depth:6});
  home(-37.6,31.6,2,5.8,4.6,0xaa7458,0x434950,{porch:true,drive:-1,depth:6});
  // Southeast street and the far side of Main.
  home(11,25.4,2,6,4.6,0xb06a48,0x434950,{drive:-1,shed:true,depth:3.4});
  home(28.2,29.4,2,6.6,4.6,0x8d9c86,0x4a4644,{porch:true,drive:-1,depth:6});
  home(43,32.6,2,6,4.6,0xd8c9a4,0x664439,{drive:-1,depth:6});
  home(13,43.6,3,6,4.4,0x9fae9c,0x5b4a3e,{porch:true,drive:-1,depth:6});
  // Between the two eastern streets.
  home(11.6,.6,0,6.2,4.4,0xd9cba6,0x434950,{porch:true,drive:1,depth:6.4});
  home(33,5.4,0,6.4,4.6,0x9d5f48,0x4a4644,{drive:1,shed:true,depth:2.4});
  // Northeast and northwest streets.
  home(29,-23,0,6.2,4.6,0xe1c697,0x5b4a3e,{porch:true,drive:1,shed:true,depth:3});
  home(42.8,-17.4,0,5.6,4.4,0x7d8f9b,0x434950,{drive:1,depth:6});
  home(-12.4,-21.8,1,6.2,4.4,0xc4a983,0x664439,{porch:true});
  home(-30,-26.8,0,6.6,4.8,0x7f9394,0x434950,{drive:-1,shed:true,depth:3});
  home(-40.4,7.4,0,6,4.4,0xe1d6bb,0x664439,{drive:1,depth:6});
  home(-41.4,-5.4,2,6,4.4,0xb9927a,0x4a4644,{porch:true,drive:-1,depth:5});
  // The clinic and the market have front walks too.
  slabs((u,v)=>[9+u,-22+v],-.8,.8,.2,1.6,[0xb5a389,0xa89880,0xaf9d84]);
  slabs((u,v)=>[-17.45+u,-24+v],-1.3,1.3,0,1.3,[0xa9a18e,0xa39b88,0xaea693,0x9f9784],1.3,.03);lots.push({x:-17.45,z:-18.6,w:2.8,d:11,drive:true});
  // Street lights lean over the curb on both sides, spaced unevenly.
  const light=(x,z,yaw)=>{
   const n=Math.sin(yaw),c=Math.cos(yaw);
   s.turned(x,z,[[0,.2],[.3,.17],[.34,.08],[3.3,.055],[3.34,.001]],0x3c4247,10);s.bar([x,3.2,z],[x+n*1.05,3.42,z+c*1.05],.07,0x3c4247);s.box(x+n*1.15,3.4,z+c*1.15,.36,.12,.56,0x33383c,0,yaw);
   const m=prop(x+n*1.15,z+c*1.15,3.32,.28,.44,.05,iron,box);m.rotation.y=yaw;m.castShadow=false;lamps.push({m,x,z})
  };
  // Lamps alternate from curb to curb and keep out of the way of driveways.
  for(const [r,from,gap] of [[routes[0],7,17],[routes[1],15,14],[routes[2],14,14],[routes[3],14,14],[routes[4],15,14]]){
   let run=0,next=from,side=1;
   for(let i=1;i<r.list.length;i++){
    const a=r.list[i-1],b=r.list[i],l=D(a,b);
    if(Math.max(Math.abs(b.x),Math.abs(b.z))>fieldLimit-3||Math.abs(a.z)>fieldLimit)continue;
    run+=l;if(run<next)continue;
    const nx=(b.z-a.z)/l,nz=-(b.x-a.x)/l,o=r.width/2+1.62,x=b.x+side*nx*o,z=b.z+side*nz*o;
    if(lots.some(q=>q.drive&&Math.abs(x-q.x)<q.w/2+.7&&Math.abs(z-q.z)<q.d/2+1.6)||routes.some(q=>q!==r&&nearRoute([q],x,z)<2)){next=run+1.5;continue}
    light(x,z,Math.atan2(-side*nx,-side*nz));side=-side;next=run+gap
   }
  }
  // Three pad-mounted substations inside short fences.
  for(const [x,z,label] of [[-18.1,3,'Maple'],[24.3,1,'Oak'],[-20.5,-21.5,'Ash']]){
   const g=site(x-1.8,z,1.4,1.35,1.9),u=sculpt(x*2);
   u.box(0,.06,0,1.7,.12,1.6,0x9d9585);u.box(0,.98,0,1.3,1.76,1.2,0x536253);u.box(0,1.88,0,1.4,.08,1.3,0x43513f);
   for(let i=0;i<6;i++)u.box(0,.5+i*.117,.62,1,.05,.05,0x2f3632);for(let i=0;i<7;i++)u.box(-.7,.4+i*.18,0,.12,.07,1,0x43513f);
   for(const a of [-.4,0,.4]){u.turned(a,0,[[1.9,.05],[1.98,.11,0x8c5a42],[2.03,.05],[2.09,.11,0x8c5a42],[2.14,.05],[2.2,.1,0x8c5a42],[2.3,.04],[2.36,.001]],0x7b4c38,10);for(let i=0,last=[a,2.36,0];i<8;i++){const k=(i+1)/8,p=[a*(1+.75*k),2.36+1.98*k**1.5,-.75*k];u.bar(last,p,.032,0x24282a);last=p}}
   u.bar([0,0,-.75],[0,4.6,-.75],.17,0x5f4632);u.box(0,4.1,-.75,1.7,.13,.13,0x5f4632);for(const a of [-.7,0,.7])u.rod(a,4.26,-.75,.09,.2,ivory);u.rod(.34,3.2,-.52,.38,.7,0x7c8486);u.rod(.34,3.6,-.52,.1,.14,0x8c5a42);u.bar([.34,3.66,-.52],[.05,4.34,-.75],.03,0x24282a);
   feeds.push([x-1.8,4.38,z-.75]);
   u.mesh(g);signBoard(g,'HIGH VOLTS',0,.66,1.48,1.24,'#902f25');
   const c=holdSite(x,z,1.66,label,true,'restore the '+label+' substation');
   c.work=c.dock=V(x-.56,z);c.who=u=>u.role==='engineer';c.need='an engineer';
   prop(.67,0,.87,.06,.61,.48,iron,box,g);
   prop(.73,0,.87,.09,.09,.12,0xbbad89,pole,g).rotation.z=Math.PI/2;
   c.light=prop(0,.68,1.05,.25,.08,.09,red,box,g);
   const tool=c.tool=new T.Group();g.add(tool);tool.position.set(.81,.87,0);tool.visible=false;
   c.grip=prop(0,0,.18,.047,.052,.29,0x939da5,box,tool);
   for(const side of [-1,1])prop(0,.061*side,.01,.062,.045,.12,0xcad4dc,box,tool);
   prop(0,0,.067,.062,.16,.045,0xcad4dc,box,tool);
   relays.push(c)
  }
  powerLines(s,feeds);
  // Biscuit's back yard, with a gate in the south fence.
  const upright=(x,z,w)=>picket(x,z,w,true);
  upright(5.9,31.2,8);upright(16.1,33,4.3);picket(7.9,35.2,4.1);picket(14.1,35.2,4.1);
  picket(-24.5,33.6,9);picket(29,-28.6,8.4);
  const kennel=site(13.9,32.6,1.3,1.3,1.3),k=sculpt(6);
  k.box(0,.5,0,1.06,.96,1,0xa85937);for(let i=0;i<5;i++)k.box(0,.12+i*.2,.51,1.08,.03,.03,0x7d3f27);k.box(0,.42,.52,.52,.7,.06,0x1f1814);k.geo(ball,0,.77,.52,.52,.5,.06,0x1f1814);
  for(const a of [-1,1])for(let i=0;i<4;i++)k.box(.12*a+a*i*.17,1.26-i*.085,0,.2,.07,1.3,i%2?0x4a4644:0x5a5553,0,0,-a*.46);
  k.rod(1.1,.07,.5,.4,.12,0x5a7f9a);k.rod(1.1,.12,.5,.32,.05,0x7ab0c0);k.mesh(kennel);
  signBoard(kennel,'BISCUIT',0,.58,.98,.82);
  runDog=yardDog(9.6,32);aid=fieldCache(21.4,30.4,'Good neighbor');
  // Main Street clinic and the corner market.
  cabin(9,-24.6,9,5,0xabb9b8,'CLINIC',0x3a454f);
  s.box(10.52,1.62,-21.96,.2,.7,.1,0xb5352a);s.box(10.52,1.62,-21.96,.7,.2,.1,0xb5352a);
  cabin(-11,-38,8.4,5,0xb98a5c,'MAPLE MARKET',0x6b3a2e);
  s.box(-11,2.15,-34.6,8,.07,1.6,0xb5533c,.22);for(let i=0;i<10;i++)if(i%2)s.box(-14.6+i*.8,2.19,-34.6,.8,.06,1.62,ivory,.22);
  for(const [x,c] of [[-14.2,0xc5542f],[-13,0xd9a441],[-9,0x6f8f3f]]){s.box(x,.42,-34.6,1,.5,.7,0x8c6238);for(let i=0;i<9;i++)s.geo(ball,x-.36+i%3*.36,.72,-34.82+Math.floor(i/3)*.22,.24,.22,.24,c)}
  clinic=holdSite(6,-19,2.4,'Clinic',false,'secure the clinic');clinic.hold=true;clinic.circle.visible=false;
  // Playground behind the market.
  sandPit(s,-25,-36.4,11,6.4);
  for(const x of [-29,-24.4]){for(const q of [-1,1])s.bar([x,0,-36.4+q*1.1],[x,2.6,-36.4],.1,0xb5352a)}s.bar([-29,2.6,-36.4],[-24.4,2.6,-36.4],.1,0xb5352a);
  for(const x of [-27.8,-25.7]){for(const q of [-.25,.25])s.bar([x+q,2.55,-36.4],[x+q,.55,-36.2],.03,0x7d8486);s.box(x,.53,-36.2,.6,.06,.26,0x26292b)}
  s.box(-21.6,1.6,-37.6,1.2,.1,1.2,0x3f6d8a);for(const a of [-.5,.5])for(const b of [-.5,.5])s.bar([-21.6+a,0,-37.6+b],[-21.6+a,2.4,-37.6+b],.08,0xd6a63d);s.bar([-21.6,1.6,-37],[-21.6,.1,-34.4],.62,0xd6a63d);for(const a of [-.33,.33])s.bar([-21.6+a,1.8,-37],[-21.6+a,.3,-34.4],.09,0xb88a2c);
  blocks.push({x:-26.7,z:-36.4,w:5,d:.5,h:2.6},{x:-21.6,z:-36.6,w:1.3,d:3.4,h:1.8});
  for(const [x,z] of [[-18.2,-36],[-32,-36],[-17.4,-31.4]]){s.box(x,.44,z,1.7,.07,.5,0x8c6238);for(const [y,o] of [[.68,.24],[.88,.27],[1.05,.3]])s.box(x,y,z-o,1.7,.14,.05,y>.8&&y<1?0x9a6d3f:0x8c6238,-.14);for(const q of [-.66,.66]){s.box(x+q,.22,z,.08,.44,.44,0x3c4247);s.bar([x+q,.3,z-.2],[x+q,1.14,z-.34],.08,0x3c4247);s.bar([x+q,.44,z+.18],[x+q,.68,z+.16],.05,0x3c4247);s.bar([x+q,.68,z+.2],[x+q,.72,z-.27],.06,0x3c4247)}}
  // Hydrants, drains and yard clutter.
  for(const [x,z] of [[-4.7,11.3],[4.7,-8.2],[-4.7,-35]]){s.turned(x,z,[[0,.2],[.12,.2],[.14,.13],[.58,.13],[.62,.17],[.76,.1],[.84,.001]],0xb5352a,10);s.bar([x-.2,.44,z],[x+.2,.44,z],.12,0xb5352a)}
  for(const [x,z] of [[25,34],[-36,38],[33,-.8]]){s.box(x,.32,z,1.6,.07,.8,0x8c6238);s.box(x,.62,z,1.7,.06,1,0x9c7347);for(const q of [-.6,.6])s.bar([x+q,0,z-.4],[x+q,.62,z+.3],.08,0x6b4933)}
  s.mesh(town);
  // Hedges divide the lots.
  for(const [x,z,w,d] of [[-16.6,36.5,.9,6],[-46,9,.9,7],[18.6,34,.9,5],[44,8,.9,5.5],[23,-23,.9,6],[-23.4,-28,.9,5],[-33.4,37.6,5,.9],[36.9,-24,.9,5]])if(open(x,z,.3,w/2,d/2)){
   blocks.push({x,z,w,d,h:1.1});const n=Math.round(Math.max(w,d)/.55);for(let i=0;i<=n;i++)plant('bush',x+(w>d?(i/n-.5)*w:0),z+(d>w?(i/n-.5)*d:0),1.12,.92)
  }
  for(const [k,x,z,t] of [['suv',-31.6,28.4,1],['pickup',16.8,-24.4,1],['sedan',20.6,-25.8,1],['van',-8.4,-31.4,1],['sedan',34.7,28.6,1],['suv',18,3.4,1],['pickup',-34,7,1],['sedan',49,-16.4,1],['suv',-17.4,-19.6,1],['pickup',-18,26,1],['sedan',49.3,31,1]])fieldProp(k,x,z,t);
  for(const [x,z] of [[-31.6,10.4],[38.4,-21.4],[13.8,-29.4],[-17.2,-39.4]])fieldProp('fuel',x,z);
  // Trees go in last and only where nothing else stands.
  for(const [x,z] of [[-46,2],[-16.6,9.6],[-31.6,-2.4],[-48,14],[26.4,8.6],[42.6,11.4],[26,-19],[38.6,-30],[14.6,-35],[22,-38],[30,-36],[45,-28],[-22,-34],[-38,-31],[-32,-45],[-16,-47],[-49,-18],[-50,-2],[-19,35],[-31,40],[-22,46],[-6,34.6],[20,40],[30,40],[24,47],[39,41],[6,37],[-44,38],[-49,33],[-21,24],[48,4],[7,-44],[-40,-40],[8,-33],[36,3],[47,39],[-6.4,47.6],[34,48],[-37,47],[47,-38],[-45,-44],[20.6,-6.6],[-9.6,-46],[43,-1.4],[-41,16.8],[37,36],[-6.2,9.6]])if(open(x,z,.75))fieldProp('tree',x,z);
  van=site(1.2,-54);van.name='Ambulance';civilianVehicle(van,'van',4.96,0xfff7d6);
  van.rotation.y=-Math.PI/2;
  for(const a of [-1,1]){
   prop(-1.3,a*.952,1.62,.6,.03,.16,red,box,van);
   prop(-1.3,a*.952,1.62,.16,.03,.6,red,box,van);
   prop(-.2,a*.957,.915,3.9,.03,.13,red,box,van)
  }
  driver=prop(.9,0,2.2,.34,1.27,.17,red,box,van);
  driver.material=new T.MeshBasicMaterial({color:0xff3621});
  pickup=clinicPickup(van,pulled-1.6,carry);leaves=pulled-1.6+pickup.span;
  van.visible=false
 },
 deploy(){
  fieldSquad(-.58,37,['commander','engineer','medic','scout','rifle','gunner']);
  sentries([[-19.4,9.6],[20.6,10.8],[-22.6,-18.2],[15,-16.4,'rifle',[[15,-16.4],[2,-11.5],[-7,-11.5]]],[-2.4,-17,'gunner'],[10,-19.6],[-2,-25],[28,-3.4]]);
  // Two of them have made themselves at home on a porch and are not watching.
  for(const [x,yaw] of [[-38.9,2.2],[-36.6,-2.4]]){const u=fieldUnit('rifle',x,27.2,true,yaw);u.post=true;loafers.push(u)}
 },
 repairAt(p){
  return relays.find(c=>!c.done&&(D(p,c)<=c.r||D(p,V(c.x-1.8,c.z))<1))
 },
 tick(dt){
  runDog(dt);aid();this.runGarage(dt);
  for(const u of loafers)u.holdFire=u.hp===u.max&&clock-u.lastHit>1&&!team().some(v=>D(u.p,v.p)<10);
  const engineers=team().filter(u=>u.role==='engineer');
  for(const c of relays)if(c.worker){
   c.worker.repairing=null;c.worker.carbine.visible=true;c.worker=null;c.tool.visible=false
  }
  if(!engineers.length&&lit.size<2)return fieldLoss('All engineers lost. The clinic has no power.');
  if(departure){
   const t=clock-departure;
   for(const {u,goal} of bystanders){
    const delta=goal.clone().sub(u.p),move=Math.min(delta.length(),dt*3.8);
    if(move>.001){
     u.p.add(delta.setLength(move));face(u,Math.atan2(delta.x,delta.z),dt);
     u.step=(u.step+move/strideLength(u,move/dt))%1
    }else face(u,Math.atan2(van.position.x-u.p.x,van.position.z-u.p.z)-.59,dt);
    pose(u,null,move>.001,dt)
   }
   park(vanAt(t));
   // The camera waits at the clinic and only follows once the ambulance leaves.
   if(t>leaves)focus.z=Math.min(32,-20.5+van.position.z-stop);camera();pickup.update(t);
   driver.material.color.setHex(Math.floor(t*6)%2?0xff3427:0xfff8ec);
   // The report waits until the ambulance is out of frame.
   const [px,py]=at(van.position);
   if(t>leaves+12||t>leaves+1&&(px<-150||px>width+150||py<-150||py>height+150))fieldWin('Ambulance clear');
   return
  }
  for(const c of relays){
   if(c.done)continue;
   c.circle.visible=!!engineers.length;
   const worker=engineers.find(u=>D(u.p,c)<c.r&&!u.path.length&&!u.climb&&!u.tower&&!u.fleeing&&!u.reload&&!u.forced&&!u.focus&&!u.toss&&!u.watch&&!u.slot);
   if(!worker)continue;
   if(D(worker.p,c.work)>.18){worker.path=route(worker.p,c.work.clone(),.29);continue}
   const previous=c.elapsed;
   if(!c.update(dt,3,u=>u===worker)){
    if(previous===c.elapsed)continue;
    c.worker=worker;worker.repairing=c;worker.carbine.visible=false;
    c.tool.visible=worker.kneel>.55;c.tool.rotation.x=.9*Math.sin(12*clock);
    continue
   }
   c.light.material=new T.MeshBasicMaterial({color:0x73ff76});
   lit.add(c);
   for(const l of lamps)if(Math.hypot(l.x-c.x,l.z-c.z)<15||lit.size===3){l.m.material=new T.MeshBasicMaterial({color:0xffdf89});l.m.visible=true}
   if(lit.size===1){raidFrom(-1.6,-43,[[1,9],[-7,14]]);say('SSF patrol coming down Main!')}
   if(lit.size===2){clinic.circle.visible=true;say('Clinic online. Move north!');if(onHard())raidFrom(47,-6.4,[[27,-9],[14,-13],[5,-12]])}
   if(lit.size===3)say('Warning lights on. Watch the red markers.')
  }
  if(lit.size<2)return;
  if(!deadline&&clinic.update(dt,2)){
   deadline=clock+22;clinic.circle.visible=true;
   raidFrom(-46,-24,[[4,-19],[2,-19],[0,-20,'gunner']]);
   raidFrom(47,-6.4,[[4,-19],[6,-20]]);
   speak(ridge.hero,'Both sides! Keep them out of the clinic!',4)
  }
  if(!deadline)return;
  if(clock>=deadline-5&&!van.userData.called){van.userData.called=true;speak(ridge.hero,'I can hear the siren. Get the mechanic ready to move!',4)}
  if(clock>=deadline&&team().some(u=>D(u.p,clinic)<3.5)&&!units.some(u=>u.enemy&&alive(u)&&D(u.p,clinic)<6)){
   this.cinematic=true;departure=clock;park(vanAt(0));
   for(const u of units){
    if(!alive(u)||Math.abs(u.p.x)>2.85)continue;
    const side=u.p.x<0?-1:1;
    for(let i=0;i<2*fieldLimit;i++){
     const goal=V(2.85*side,u.p.z+(i%2?1:-1)*Math.ceil(i/2));
     if(Math.abs(goal.z)>fieldLimit||!clear(u.p,goal)||bystanders.some(b=>D(b.goal,goal)<.81)||
        units.some(v=>alive(v)&&Math.abs(v.p.x)>2.85&&D(v.p,goal)<.8))continue;
     bystanders.push({u,goal});break
    }
   }
   // The way to the clinic door has to be clear for the stretcher too.
   for(const u of units){
    if(!alive(u)||u.tank||bystanders.some(b=>b.u===u)||pickup.near(u.p)>1.5)continue;
    for(let i=1;i<160;i++){
     const goal=u.p.clone().add(V(Math.sin(i*2.4),Math.cos(i*2.4)).multiplyScalar(.34*Math.sqrt(i)));
     if(pickup.near(goal)<1.6||Math.abs(goal.x)<2.85||hit(goal.x,goal.z,.35)||!clear(u.p,goal)||bystanders.some(b=>D(b.goal,goal)<.81)||units.some(v=>v!==u&&alive(v)&&D(v.p,goal)<.8))continue;
     bystanders.push({u,goal});break
    }
   }
   rangeView(V(1.6,-20.5,1),15,-.28,43)
  }
 },
 objectives(){
  return {main:[['Engineer • Power any two substations · '+Math.min(2,lit.size)+'/2',lit.size>=2],
   ...Array.from(lit,c=>[c.label+' online',true]),
   lit.size>=2&&['Secure the clinic',deadline],deadline&&['Defend the Clinic',departure]],
   optional:[['Power the third substation',lit.size===3,!team().some(u=>u.role==='engineer')||!!departure]]}
 },
 goal(){
  if(departure)return 'Ambulance clear';
  if(lit.size<2)return 'Send an engineer to any two substations ('+lit.size+'/2). Keep enemies clear for 2 s.';
  if(!deadline&&lit.size===3)return 'All lights on. Reach the clinic.';
  if(!deadline)return team().some(u=>u.role==='engineer')?'Reach the clinic. A third substation reveals patrols.':'Reach the clinic. Warning lamps offline.';
  return clock<deadline?'Defend the clinic for '+Math.ceil(deadline-clock)+' s.':'Return to the clinic and clear the SSF within 6 m.'
 },
 markers(){
  const pins=relays.filter(c=>!c.done&&c.circle.visible).map(c=>units.some(u=>u.enemy&&alive(u)&&D(u.p,c)<c.r+.7)?[c.x,c.z,c.label+' • Clear enemies','#ff9970']:c.marker());
  if(lit.size>=2)pins.push([clinic.x,clinic.z,'Clinic']);
  if(lit.size===3&&deadline)for(const u of units)if(u.enemy&&alive(u)&&u.patrol)pins.push([u.p.x,u.p.z,'Patrol','#ff4848']);
  return pins
 }
 }
}
